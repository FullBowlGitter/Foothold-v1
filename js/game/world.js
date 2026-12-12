// js/game/world.js
// Pure simulation container (ZERO DOM/Canvas dependencies).
// Runs systems in fixed spec order (Section 11.5) and supports deterministic headless runs.

import { EventBus } from '../engine/events.js';
import { RNG } from '../engine/rng.js';
import { ObjectPool, SpatialHash, computeTowerEffectiveRange, createEnemy, createOutpost, createTower, resetEntityIds } from './entities.js';
import { buildRoutes, getRoute, sampleRoute } from './pathing.js';
import { canTowerAffect, resolveDamage, selectTarget } from './combat.js';
import { applyStatus, getSpeedMultiplier, tickStatuses } from './status.js';
import { attackBehaviours, traitBehaviours } from './behaviours/index.js';
import { WaveManager } from './waves.js';
import { EconomyManager } from './economy.js';
import { AbilityManager } from './abilities.js';
import { HazardManager } from './hazards.js';
import { isDefinitionUnlocked } from './unlocks.js';

export const DIFFICULTIES = {
  settler: { label: 'Settler', hpMult: 0.8, creditsMult: 1.25, rdMult: 0.85 },
  pioneer: { label: 'Pioneer', hpMult: 1.0, creditsMult: 1.0, rdMult: 1.0 },
  veteran: { label: 'Veteran', hpMult: 1.3, creditsMult: 0.9, rdMult: 1.35 },
};

export class World {
  constructor({
    sector,
    planet,
    registry,
    difficulty = 'pioneer',
    modifiers = [],
    unlockedTech = /** @type {string[]} */ ([]),
    waitBetweenWaves = false,
    seed = /** @type {number|string|null} */ (null),
    bus = null,
  }) {
    resetEntityIds();
    this.sector = sector;
    this.planet = planet;
    this.registry = registry;
    this.bus = bus || new EventBus();
    this.rng = new RNG(seed ?? `${sector.id}:${difficulty}`);

    this.difficultyKey = DIFFICULTIES[difficulty] ? difficulty : 'pioneer';
    this.difficulty = DIFFICULTIES[this.difficultyKey];
    this.modifiers = modifiers.map((id) => registry.modifiers.get(id)).filter(Boolean);
    this.unlockedTech = new Set(unlockedTech);

    /** @type {Record<string, number>} */
    this.techBonuses = {
      startingCreditsFlat: 0,
      sellRefundRate: 0.75,
      kineticExplosiveDamageMult: 1,
      energyCryoRangeMult: 1,
      tier3Discount: 1,
    };
    this.damageTypeMultipliers = {};
    for (const techId of this.unlockedTech) {
      const effects = registry.tech.get(techId)?.effects;
      if (!effects) continue;
      for (const [key, value] of Object.entries(effects)) {
        if (!Number.isFinite(value)) continue;
        if (key.endsWith('Mult') || key.endsWith('Discount')) {
          this.techBonuses[key] = (this.techBonuses[key] ?? 1) * value;
        } else if (key.endsWith('Flat')) {
          this.techBonuses[key] = (this.techBonuses[key] ?? 0) + value;
        } else {
          this.techBonuses[key] = value;
        }
      }
    }

    // Aggregate sector modifier effects
    let modHpMult = 1;
    let modSpeedMult = 1;
    let modBountyMult = 1;
    let modCreditsMult = 1;
    let modExtraArmour = 0;
    let allowSell = true;
    let modRdMult = 1;
    let modTowerDamageMult = 1;
    let modIntegrityMult = 1;
    let modAirHpMult = 1;
    let modAirSpeedMult = 1;

    for (const m of this.modifiers) {
      if (m.effects.enemyHpMult) modHpMult *= m.effects.enemyHpMult;
      if (m.effects.enemySpeedMult) modSpeedMult *= m.effects.enemySpeedMult;
      if (m.effects.bountyMult) modBountyMult *= m.effects.bountyMult;
      if (m.effects.startingCreditsMult) modCreditsMult *= m.effects.startingCreditsMult;
      if (m.effects.extraArmour) modExtraArmour += m.effects.extraArmour;
      if (m.effects.noSell) allowSell = false;
      if (m.effects.rdMult) modRdMult *= m.effects.rdMult;
      if (m.effects.towerDamageMult) modTowerDamageMult *= m.effects.towerDamageMult;
      if (m.effects.integrityMult) modIntegrityMult *= m.effects.integrityMult;
      if (m.effects.airHpMult) modAirHpMult *= m.effects.airHpMult;
      if (m.effects.airSpeedMult) modAirSpeedMult *= m.effects.airSpeedMult;

    }

    this.enemyHpMult = this.difficulty.hpMult * modHpMult;
    this.enemySpeedMult = modSpeedMult;
    this.bountyMult = modBountyMult;
    this.enemyExtraArmour = modExtraArmour;
    this.rdMultiplier = this.difficulty.rdMult * modRdMult;
    this.towerDamageMult = modTowerDamageMult;
    this.adaptiveEvolution = this.modifiers.some((m) => m.effects.adaptiveEvolution);
    this.modAirHpMult = modAirHpMult;
    this.modAirSpeedMult = modAirSpeedMult;

    // Grid & Routes
    this.grid = sector.grid;
    this.rows = sector.grid.length;
    this.cols = sector.grid[0].length;
    const built = buildRoutes(sector);
    this.routes = built.routes;
    this.pathTiles = built.pathTiles;
    this.occupiedTiles = new Map();       // "x,y" -> tower
    this.blockedDynamicTiles = new Map(); // hazard foliage, etc.

    // Entities & Pools
    this.outposts = sector.outposts.map(createOutpost);
    if (modIntegrityMult !== 1) {
      for (const op of this.outposts) {
        op.integrity = Math.max(1, Math.round(op.integrity * modIntegrityMult));
        op.maxIntegrity = op.integrity;
      }
    }
    if (this.techBonuses.criticalIntegrityFlat) {
      for (const op of this.outposts) {
        if (!op.critical) continue;
        op.integrity += this.techBonuses.criticalIntegrityFlat;
        op.maxIntegrity = op.integrity;
      }
    }
    this.towers = [];
    this.enemies = [];
    this.effects = [];
    this.salvageZones = [];
    this.spatialHash = new SpatialHash(2);
    this._queryBuf = [];

    this.projectiles = new ObjectPool(() => ({
      active: false,
      x: 0, y: 0, prevX: 0, prevY: 0,
      target: null, targetX: 0, targetY: 0,
      speed: 10, damage: 5, damageType: 'kinetic', radius: 0.12,
      piercing: false, splashRadius: 0, status: null, homing: true,
      tower: null,
    }), 128);

    this.particles = new ObjectPool(() => ({
      active: false,
      x: 0, y: 0, vx: 0, vy: 0,
      size: 3, color: '#ffffff', ttl: 0, maxTtl: 0.3,
    }), 160);

    this.floatingTexts = new ObjectPool(() => ({
      active: false,
      x: 0, y: 0, vy: -0.9,
      text: '', color: '#9be564', ttl: 0, maxTtl: 0.7,
    }), 48);

    // Managers
    const startCreds = Math.round(sector.startingCredits * this.difficulty.creditsMult * modCreditsMult) + this.techBonuses.startingCreditsFlat;
    this.economy = new EconomyManager({
      startingCredits: startCreds,
      sellRefundRate: this.techBonuses.sellRefundRate,
      allowSell,
    });
    this.waves = new WaveManager(sector, { waitBetweenWaves });
    this.abilities = new AbilityManager(registry, [...this.unlockedTech]);
    this.hazards = new HazardManager(sector, planet, registry);

    // Simulation state
    this.time = 0;
    this.stateDamageMods = {};
    this.status = 'playing'; // playing | won | lost
    this.godMode = false;
    this.enemiesKilled = 0;
    this.totalIntegrityLost = 0;
    this.score = 0;

    this._api = this._createHookApi();
  }

  emit(event, payload) {
    this.bus.emit(event, payload);
  }

  getCriticalIntegrity() {
    return this.outposts.filter((o) => o.critical).reduce((s, o) => s + Math.max(0, o.integrity), 0);
  }

  getMaxCriticalIntegrity() {
    return this.outposts.filter((o) => o.critical).reduce((s, o) => s + o.maxIntegrity, 0);
  }

  getTotalIntegrity() {
    return this.outposts.reduce((s, o) => s + Math.max(0, o.integrity), 0);
  }

  getAliveEnemyCount() {
    let n = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      if (this.enemies[i].alive) n++;
    }
    return n;
  }

  isDetectedAt(x, y, trait) {
    for (let i = 0; i < this.towers.length; i++) {
      const t = this.towers[i];
      if (t.disabledTimer > 0 || !t.detects.includes(trait)) continue;
      const dx = x - t.cx;
      const dy = y - t.cy;
      if (dx * dx + dy * dy <= t.effectiveRange * t.effectiveRange) return true;
    }
    return false;
  }

  isTowerUnlocked(defOrId) {
    const def = typeof defOrId === 'string' ? this.registry.towers.get(defOrId) : defOrId;
    return Boolean(def) && isDefinitionUnlocked(def, this.unlockedTech);
  }

  activateAbility(abilityId, targetPos) {
    return this.abilities.activate(abilityId, targetPos, this._api);
  }

  setTargetingMode(tower, mode) {
    const allowed = ['first', 'last', 'strongest', 'weakest', 'closest'];
    if (!tower || !allowed.includes(mode)) return false;
    tower.targetingMode = mode;
    return true;
  }

  setWaitBetweenWaves(enabled) {
    this.waves.waitBetweenWaves = Boolean(enabled);
  }

  debugGrantCredits(amount) {
    const credits = Math.max(0, Math.floor(Number(amount) || 0));
    if (credits <= 0) return 0;
    this.economy.addCredits(credits);
    this.emit('credits:changed', { credits: this.economy.credits, delta: credits });
    return credits;
  }

  debugSkipWave() {
    for (const enemy of this.enemies) enemy.alive = false;
    this.enemies.length = 0;
    this.waves.activeGroups = [];
    if (this.waves.canCallEarly(this)) this.waves.callNextWave(this);
  }

  debugToggleGodMode() {
    this.godMode = !this.godMode;
    return this.godMode;
  }

  canPlaceTower(def, gx, gy) {
    if (!def || !this.isTowerUnlocked(def) || !this.economy.canAfford(def.cost)) return false;
    const [w, h] = def.size || [1, 1];
    if (gx < 0 || gy < 0 || gx + w > this.cols || gy + h > this.rows) return false;
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const tx = gx + dx;
        const ty = gy + dy;
        const ch = this.grid[ty][tx];
        if (ch !== '.' && ch !== '^' && ch !== '*') return false;
        const key = `${tx},${ty}`;
        if (this.pathTiles.has(key)) return false;
        if (this.occupiedTiles.has(key)) return false;
        if (this.blockedDynamicTiles.has(key)) return false;
      }
    }
    return true;
  }

  placeTower(defId, gx, gy) {
    const def = this.registry.towers.get(defId);
    if (!def || !this.canPlaceTower(def, gx, gy)) return null;
    if (!this.economy.spend(def.cost)) return null;

    const tileChar = this.grid[gy][gx];
    const tower = createTower(def, gx, gy, tileChar, this.techBonuses);
    this.towers.push(tower);
    for (let dy = 0; dy < tower.h; dy++) {
      for (let dx = 0; dx < tower.w; dx++) {
        this.occupiedTiles.set(`${gx + dx},${gy + dy}`, tower);
      }
    }
    this._recomputeAuraBuffs();
    this.emit('tower:built', { tower });
    this.emit('credits:changed', { credits: this.economy.credits, delta: -def.cost });
    return tower;
  }

  getUpgradeOptions(tower) {
    if (!tower || tower.tier >= 5) return [];
    const upg = tower.def.upgrades;
    if (!upg) return [];
    if (tower.tier === 1 && upg.tier2) {
      return [{ index: 0, tier: 2, name: upg.tier2.name || `${tower.def.name} Mk II`, ...upg.tier2 }];
    }
    if (tower.tier === 2 && Array.isArray(upg.tier3)) {
      return upg.tier3.map((b, idx) => ({
        index: idx,
        tier: 3,
        ...b,
        cost: Math.round(b.cost * this.techBonuses.tier3Discount),
      }));
    }
    for (const tier of [4, 5]) {
      if (tower.tier === tier - 1 && Array.isArray(upg[`tier${tier}`])) {
        return upg[`tier${tier}`].map((b, idx) => ({ index: idx, tier, ...b }));
      }
    }
    return [];
  }

  upgradeTower(tower, branchIndex = 0) {
    const options = this.getUpgradeOptions(tower);
    const chosen = options[branchIndex];
    if (!chosen || !this.economy.canAfford(chosen.cost)) return false;

    this.economy.spend(chosen.cost);
    tower.totalSpent += chosen.cost;
    tower.tier = chosen.tier;
    tower.visual.tier = chosen.tier;
    tower.visual.upgradeKey = chosen.name;
    if (chosen.tier === 2) tower.visual.branchKey = chosen.name;
    if (chosen.tier === 3) {
      tower.specializationId = chosen.index;
      tower.specializationName = chosen.name;
      tower.visual.branchIndex = chosen.index;
      tower.visual.branchKey = chosen.name;
    } else if (chosen.tier >= 4) {
      tower.visual.branchIndex = tower.specializationId ?? tower.visual.branchIndex ?? 0;
    }
    if (chosen.tier >= 3) {
      tower.branchName = tower.specializationName || chosen.name;
    }

    if (chosen.stats) {
      if (chosen.tier >= 4) {
        const progressed = {};
        for (const [field, value] of Object.entries(chosen.stats)) {
          if (typeof value !== 'number') {
            progressed[field] = value;
            continue;
          }
          const current = tower.stats[field];
          if (typeof current !== 'number') {
            progressed[field] = value;
          } else if (field === 'incomeInterval') {
            progressed[field] = Math.min(current, value);
          } else {
            // Tier 4/5 content is authored as branch snapshots. Preserve the
            // selected Tier 3 path and ensure late-tier purchases improve it.
            progressed[field] = Math.max(value, current * 1.08);
            if (!Number.isInteger(current) || !Number.isInteger(value)) {
              progressed[field] = Math.round(progressed[field] * 100) / 100;
            }
          }
        }
        Object.assign(tower.stats, progressed);
      } else {
        Object.assign(tower.stats, chosen.stats);
      }
      // Re-apply tech damage/range multipliers gently to upgraded stats
      if (chosen.stats.damage && this.techBonuses.kineticExplosiveDamageMult !== 1 &&
          (tower.stats.damageType === 'kinetic' || tower.stats.damageType === 'explosive')) {
        tower.stats.damage = Math.round(tower.stats.damage * this.techBonuses.kineticExplosiveDamageMult * 10) / 10;
      }
      if (chosen.stats.range && this.techBonuses.energyCryoRangeMult !== 1 &&
          (tower.stats.damageType === 'energy' || tower.stats.damageType === 'cryo')) {
        tower.stats.range = Math.round(tower.stats.range * this.techBonuses.energyCryoRangeMult * 100) / 100;
      }
    }
    if (chosen.attack) {
      Object.assign(tower.attack, chosen.attack);
    }

    this._recomputeAuraBuffs();
    tower.def.hooks?.onUpgrade?.(tower, chosen, this._api);
    this.emit('tower:upgraded', { tower, upgrade: chosen });
    this.emit('credits:changed', { credits: this.economy.credits, delta: -chosen.cost });
    return true;
  }

  sellTower(tower) {
    if (!tower || !this.economy.allowSell) return 0;
    const idx = this.towers.indexOf(tower);
    if (idx === -1) return 0;

    const refund = this.economy.getSellRefund(tower);
    this.towers.splice(idx, 1);
    for (let dy = 0; dy < tower.h; dy++) {
      for (let dx = 0; dx < tower.w; dx++) {
        this.occupiedTiles.delete(`${tower.x + dx},${tower.y + dy}`);
      }
    }
    this.economy.addCredits(refund);
    this._recomputeAuraBuffs();
    this.spawnFloatingText(tower.cx, tower.cy, `+${refund}`, '#facc15');
    this.emit('tower:sold', { tower, refund });
    this.emit('credits:changed', { credits: this.economy.credits, delta: refund });
    return refund;
  }

  _recomputeAuraBuffs() {
    for (const t of this.towers) {
      t.rangeBuff = 1;
      t.rateBuff = 1;
    }
    for (const src of this.towers) {
      if (src.stats.auraRateBuff || src.stats.auraRangeBuff) {
        const rad = src.stats.auraRadius || 2.2;
        for (const dst of this.towers) {
          if (dst === src) continue;
          const d = Math.hypot(dst.cx - src.cx, dst.cy - src.cy);
          if (d <= rad) {
            if (src.stats.auraRateBuff) dst.rateBuff = Math.max(dst.rateBuff, src.stats.auraRateBuff);
            if (src.stats.auraRangeBuff) dst.rangeBuff = Math.max(dst.rangeBuff, src.stats.auraRangeBuff);
          }
        }
      }
    }
    for (const t of this.towers) {
      t.effectiveRange = computeTowerEffectiveRange(t.def, t.tileChar, this.techBonuses, t.rangeBuff, t.stats);
    }
  }

  spawnEnemy(enemyId, pathId, atProgress = 0, waveHpMult = 1) {
    const def = this.registry.enemies.get(enemyId);
    if (!def) return null;
    const route = this.routes.get(pathId) || this.routes.values().next().value;
    const adaptiveEvolution = this.adaptiveEvolution && def.traits && !def.traits.includes('boss');
    const enemyHpMult = def.layer === 'air' ? waveHpMult * this.enemyHpMult * this.modAirHpMult : waveHpMult * this.enemyHpMult;
    const enemySpeedMult = def.layer === 'air' ? this.enemySpeedMult * this.modAirSpeedMult : this.enemySpeedMult;
    const enemy = createEnemy(
      def,
      route.id,
      route,
      enemyHpMult,
      enemySpeedMult,
      this.enemyExtraArmour,
      this.bountyMult
    );
    if (atProgress > 0) {
      enemy.distance = route.totalLength * Math.min(0.95, atProgress);
      const s = sampleRoute(route, enemy.distance);
      enemy.x = enemy.prevX = s.x;
      enemy.y = enemy.prevY = s.y;
      enemy.progress = s.progress;
    }
    if (adaptiveEvolution && !enemy.traits.includes('adaptive')) enemy.traits.push('adaptive');
    this.enemies.push(enemy);
    def.hooks?.onSpawn?.(enemy, this._api);
    this.emit('enemy:spawned', { enemy });
    return enemy;
  }

  spawnFloatingText(x, y, text, color = '#9be564') {
    const ft = this.floatingTexts.acquire();
    ft.x = x;
    ft.y = y;
    ft.vy = -0.85;
    ft.text = text;
    ft.color = color;
    ft.ttl = 0.75;
    ft.maxTtl = 0.75;
  }

  spawnBurst(x, y, color, count = 6) {
    for (let i = 0; i < count; i++) {
      const pt = this.particles.acquire();
      const a = this.rng.next() * Math.PI * 2;
      const spd = this.rng.range(0.8, 3.2);
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(a) * spd;
      pt.vy = Math.sin(a) * spd;
      pt.size = this.rng.range(2.5, 4.5);
      pt.color = color;
      pt.ttl = this.rng.range(0.2, 0.42);
      pt.maxTtl = pt.ttl;
    }
  }

  _createHookApi() {
    const world = this;
    const readOnlyWorld = {
      get cols() { return world.cols; },
      get rows() { return world.rows; },
      get grid() { return world.grid; },
      get outposts() { return world.outposts; },
      get salvageZones() { return world.salvageZones; },
      get hazards() { return world.hazards; },
      get techBonuses() { return world.techBonuses; },
      get towers() { return world.towers; },
      get enemies() { return world.enemies; },
      get projectiles() { return world.registry.projectiles; },
      enemiesInRadius(x, y, r) {
        return world.spatialHash.queryCircle(x, y, r, world._queryBuf);
      },
      isDetectedAt(x, y, trait) {
        return world.isDetectedAt(x, y, trait);
      },
      isTileFreeForHazard(x, y) {
        const ch = world.grid[y]?.[x];
        const key = `${x},${y}`;
        return ch === '.' && !world.pathTiles.has(key) && !world.occupiedTiles.has(key) && !world.blockedDynamicTiles.has(key);
      },
    };

    return {
      world: readOnlyWorld,
      get time() { return world.time; },
      rng: () => world.rng.next(),
      emit: (event, data) => world.emit(event, data),
      setDamageTypeMultiplier: (type, multiplier) => {
        if (typeof multiplier === 'number' && Number.isFinite(multiplier) && multiplier > 0) {
          world.damageTypeMultipliers[type] = multiplier;
        }
      },
      damage: (target, amount, type, opts = {}) => world.applyDamage(target, amount, type, opts),
      towerHit: (tower, target, rawDamage, opts = {}) => world.resolveTowerHit(tower, target, rawDamage, opts),
      teleportAlongRoute: (enemy, deltaDistance) => {
        if (!enemy) return false;
        world.spatialHash.remove(enemy);
        enemy.distance = Math.max(0, enemy.distance + deltaDistance);
        const route = getRoute(world, enemy);
        const sample = sampleRoute(route, enemy.distance);
        enemy.x = sample.x;
        enemy.y = sample.y;
        enemy.angle = sample.angle;
        enemy.progress = sample.progress;
        enemy.prevX = enemy.x;
        enemy.prevY = enemy.y;
        world.spatialHash.insert(enemy);
        return !sample.finished;
      },
      applyStatus: (target, id, opts = {}) => {
        const adjusted = /** @type {Record<string, any>} */ ({ ...opts });
        if (typeof adjusted.duration === 'number') {
          if (id === 'burn') adjusted.duration *= world.techBonuses.burnDurationMult || 1;
          if (id === 'corrode') adjusted.duration *= world.techBonuses.corrodeDurationMult || 1;
          if (id === 'grounded') adjusted.duration += world.techBonuses.groundedDurationFlat || 0;
        }
        return applyStatus(target, id, adjusted, world.registry.statuses);
      },
      spawn: (enemyId, pathId, atProgress = 0) => world.spawnEnemy(enemyId, pathId, atProgress, world.waves.getWaveHpMultiplier(world.waves.currentWaveIndex)),
      addCredits: (amount, x, y) => {
        const gained = world.economy.addCredits(amount);
        if (x !== undefined && y !== undefined) {
          world.spawnFloatingText(x, y, `+${gained}`, '#facc15');
        }
        world.emit('credits:changed', { credits: world.economy.credits, delta: gained });
      },
      healOutposts: (amount) => {
        for (const op of world.outposts) {
          if (op.integrity > 0) {
            op.integrity = Math.min(op.maxIntegrity, op.integrity + amount);
            world.spawnFloatingText(op.x + 0.5, op.y + 0.3, `+${amount}`, '#9be564');
          }
        }
        world.emit('outpost:healed', { integrity: world.getTotalIntegrity() });
      },
      addEffect: (fx) => world.effects.push(fx),
      spawnBurst: (x, y, color, count) => world.spawnBurst(x, y, color, count),
      spawnProjectile: (cfg) => {
        const p = world.projectiles.acquire();
        p.x = p.prevX = cfg.x;
        p.y = p.prevY = cfg.y;
        p.target = cfg.target || null;
        p.targetX = cfg.target ? cfg.target.x : cfg.targetX;
        p.targetY = cfg.target ? cfg.target.y : cfg.targetY;
        p.speed = cfg.speed;
        p.radius = cfg.radius || 0.12;
        p.damage = cfg.damage;
        p.damageType = cfg.damageType;
        p.piercing = Boolean(cfg.piercing);
        p.splashRadius = cfg.splashRadius || 0;
        p.status = cfg.status || null;
        p.homing = Boolean(cfg.homing);
        p.tower = cfg.tower || null;
        return p;
      },
      disableTower: (tower, durationSec) => {
        if (!tower) return false;
        for (const pylon of world.towers) {
          if (pylon.defId !== 'faraday-pylon' || pylon.disabledTimer > 0) continue;
          const d = Math.hypot(pylon.cx - tower.cx, pylon.cy - tower.cy);
          if (d <= (pylon.effectiveRange || 3)) {
            pylon.state.overcharge = 4;
            tower.rateBuff = Math.max(tower.rateBuff, 1.25);
            return true;
          }
        }
        const adjustedDuration = durationSec * (world.techBonuses.towerDisableDurationMult || 1);
        tower.disabledTimer = Math.max(tower.disabledTimer, adjustedDuration);
        return false;
      },
      debuffTowerRate: (tower, mult, durationSec) => {
        tower.debuffTimer = Math.max(tower.debuffTimer || 0, durationSec);
        tower.debuffRateMult = Math.min(tower.debuffRateMult || 1, mult);
        tower.rateBuff = (tower.rateBuff || 1) * mult;
      },
      clearDynamicBlocksInRadius: (x, y, radius) => {
        for (const [key, tile] of [...world.blockedDynamicTiles.entries()]) {
          if (Math.hypot(tile.x - x, tile.y - y) <= radius) world.blockedDynamicTiles.delete(key);
        }
      },
      stealCredits: (amount) => {
        const stolen = Math.min(world.economy.credits, Math.max(0, Math.round(amount)));
        world.economy.spend(stolen);
        world.emit('credits:changed', { credits: world.economy.credits, delta: -stolen });
        return stolen;
      },
      setGlobalDamageMod: (damageType, mult, ttl) => {
        world.damageTypeMultipliers[damageType] = mult;
        world.stateDamageMods = world.stateDamageMods || {};
        world.stateDamageMods[damageType] = ttl;
      },
      shiftRouteLayer: (enemy, layer) => {
        if (enemy && ['ground','air'].includes(layer)) enemy.layer = layer;
      },
      toggleDynamicBlock: (x, y, blocked) => {
        const key = `${x},${y}`;
        if (blocked) world.blockedDynamicTiles.set(key, { x, y });
        else world.blockedDynamicTiles.delete(key);
      },
    };
  }

  resolveTowerHit(tower, target, rawDamage, opts = {}) {
    if (!tower || !target || !target.alive) return 0;
    let damage = rawDamage;
    const before = tower.def.hooks?.onBeforeHit;
    if (typeof before === 'function') {
      const modified = before(tower, target, this._api, damage);
      if (typeof modified === 'number' && Number.isFinite(modified)) damage = modified;
    }
    if (target.layer === 'air' && tower.targets?.includes('air') && this.techBonuses.airDamageMult) {
      damage *= this.techBonuses.airDamageMult;
    }
    const hitOpts = {
      ...opts,
      source: tower,
      markedResistDelta: this.techBonuses.markedResistDelta,
    };
    const dealt = this.applyDamage(target, damage, opts.damageType || tower.stats.damageType, hitOpts);
    tower.def.hooks?.onHit?.(tower, target, this._api, dealt);
    return dealt;
  }

  applyDamage(enemy, raw, type, opts = {}) {
    if (!enemy || !enemy.alive) return 0;
    const multiplier = this.damageTypeMultipliers[type] ?? 1;
    const towerDamageMult = opts.source ? this.towerDamageMult : 1;
    const res = resolveDamage(raw * multiplier * towerDamageMult, type, enemy, opts);
    if (res.immune) {
      if (!opts.isDot) this.spawnFloatingText(enemy.x, enemy.y - 0.3, 'IMMUNE', '#94a3b8');
      return 0;
    }

    enemy.sinceLastHit = 0;
    enemy.hitFlash = 0.08;
    const shieldBefore = enemy.shield;
    enemy.shield = Math.max(0, enemy.shield - res.shieldDamage);
    enemy.hp -= res.hpDamage;

    if (!opts.isDot) {
      if (shieldBefore > 0 && enemy.shield === 0) {
        this.spawnFloatingText(enemy.x, enemy.y - 0.45, 'SHIELD BREAK', '#7dd3fc');
      }
      if (res.totalDamage > 0) {
        const damageColors = {
          kinetic: '#e2e8f0', energy: '#38d9f5', thermal: '#ff7a3d',
          cryo: '#7dd3fc', explosive: '#facc15', toxic: '#a3e635',
        };
        this.spawnFloatingText(enemy.x, enemy.y - 0.18,
          `${Math.max(1, Math.round(res.totalDamage))}`, damageColors[type] || '#eaf4f8');
      }
    }

    if (opts.source) {
      opts.source.totalDamage += res.totalDamage;
    }

    for (const traitName of enemy.traits) {
      traitBehaviours[traitName]?.onDamaged?.(enemy, res.totalDamage, type, this._api);
    }
    enemy.def.hooks?.onDamaged?.(enemy, res.totalDamage, type, this._api);

    if (enemy.hp <= 0 && enemy.alive) {
      enemy.alive = false;
      enemy.killedBy = opts.source || null;
    }
    return res.totalDamage;
  }

  /**
   * Fixed-timestep update running systems in exact Section 11.5 order:
   * waves -> hazards -> enemy movement -> status effects -> tower targeting & firing
   * -> projectiles -> deaths -> economy -> win/loss checks.
   */
  step(dt) {
    if (this.status !== 'playing') return;
    this.time += dt;
    for (const zone of this.salvageZones) zone.remaining -= dt;
    this.salvageZones = this.salvageZones.filter((zone) => zone.remaining > 0);

    // 1. Waves
    this.waves.update(dt, this);

    // 2. Hazards
    this.hazards.update(dt, this._api);

    // 3. Enemy movement & spatial hash rebuild
    this.spatialHash.clear();
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.alive) continue;

      e.prevX = e.x;
      e.prevY = e.y;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      const route = getRoute(this, e);
      const spdMult = getSpeedMultiplier(e);
      e.distance += e.speed * spdMult * dt;

      const sample = sampleRoute(route, e.distance);
      e.x = sample.x;
      e.y = sample.y;
      e.angle = sample.angle;
      e.progress = sample.progress;

      if (sample.finished) {
        if (e.state.retreating) {
          e.alive = false;
          e.reachedOutpost = false;
          continue;
        }
        e.alive = false;
        e.reachedOutpost = true;
        this._handleOutpostBreach(e, route.to);
        continue;
      }

      this.spatialHash.insert(e);
    }

    // 4. Status effects + enemy traits & hooks
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.alive) continue;
      tickStatuses(e, dt, this._api);
      if (!e.alive) continue;
      const empSilenced = e.statuses.has('emp-jammed');
      for (const traitName of e.traits) {
        if (empSilenced && ['healer','phasing','shield-aura','parasite','boss'].includes(traitName)) continue;
        traitBehaviours[traitName]?.onUpdate?.(e, dt, this._api);
        if (!e.alive) break;
      }
      if (!e.alive) continue;
      if (!empSilenced || !e.traits.includes('boss')) e.def.hooks?.onUpdate?.(e, dt, this._api);
    }

    // 5. Tower targeting & firing
    for (let i = 0; i < this.towers.length; i++) {
      const t = this.towers[i];
      if (t.flash > 0) t.flash = Math.max(0, t.flash - dt);
      if (t.debuffTimer > 0) {
        t.debuffTimer = Math.max(0, t.debuffTimer - dt);
        if (t.debuffTimer === 0) {
          t.debuffRateMult = 1;
          t.rateBuff = 1;
          this._recomputeAuraBuffs();
        }
      }
      if (t.disabledTimer > 0) {
        t.disabledTimer = Math.max(0, t.disabledTimer - dt);
        continue;
      }

      const behaviour = attackBehaviours[t.attack.type];
      if (behaviour?.tick) {
        behaviour.tick(t, dt, this._api);
      }
      t.def.hooks?.onUpdate?.(t, dt, this._api);

      if (!behaviour?.fire) continue;

      t.cooldown -= dt;
      if (t.cooldown > 0) continue;

      const nearby = this.spatialHash.queryCircle(t.cx, t.cy, t.effectiveRange, this._queryBuf);
      const target = selectTarget(t, nearby, this);
      if (target) {
        const rate = Math.max(0.1, (t.stats.rate || 1) * t.rateBuff);
        t.cooldown = 1 / rate;
        t.flash = 0.1;
        t.shotsFired++;
        behaviour.fire(t, target, this._api);
        t.def.hooks?.onShoot?.(t, target, this._api);
      }
    }

    // 6. Projectiles, effects, particles, floating texts
    this._updateProjectiles(dt);
    this._updateVisuals(dt);

    // 7. Deaths & bounties
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.alive) continue;

      if (!e.reachedOutpost) {
        this.enemiesKilled++;
        this.score += e.bounty * 10;
        const markedBonus = e.statuses.has('marked') ? 1.25 : 1;
        const inSalvageZone = this.salvageZones?.some((zone) => Math.hypot(e.x - zone.x, e.y - zone.y) <= zone.radius);
        const bounty = Math.round(e.bounty * markedBonus + (inSalvageZone ? 6 : 0));
        e.bounty = bounty;
        this.economy.addCredits(bounty);
        if (e.killedBy) e.killedBy.kills++;

        for (const traitName of e.traits) {
          traitBehaviours[traitName]?.onDeath?.(e, this._api);
        }
        e.def.hooks?.onDeath?.(e, this._api);

        this.spawnBurst(e.x, e.y, this.planet.palette.accent, e.traits.includes('boss') ? 18 : 6);
        this.spawnFloatingText(e.x, e.y, `+${e.bounty}`, '#9be564');
        this.emit('enemy:died', { enemy: e });
        this.emit('credits:changed', { credits: this.economy.credits, delta: e.bounty });
      }
      this.enemies.splice(i, 1);
    }

    // 8. Economy & ability cooldowns
    this.abilities.update(dt);

    // 9. Win / loss checks
    this._checkOutcome();
  }

  _handleOutpostBreach(enemy, outpostId) {
    const outpost = this.outposts.find((o) => o.id === outpostId) || this.outposts[0];
    if (!outpost) return;

    for (const traitName of enemy.traits) {
      traitBehaviours[traitName]?.onReachOutpost?.(enemy, outpost, this._api);
      if (enemy.state.retreating) return;
    }
    enemy.def.hooks?.onReachOutpost?.(enemy, outpost, this._api);
    if (!this.godMode) {
      const dmg = enemy.threat;
      outpost.integrity = Math.max(0, outpost.integrity - dmg);
      this.totalIntegrityLost += dmg;
    }
    this.spawnFloatingText(outpost.x + 0.5, outpost.y + 0.2, `-${enemy.threat}`, '#ff5c6c');
    this.emit('outpost:damaged', {
      outpost,
      damage: enemy.threat,
      remaining: outpost.integrity,
      totalIntegrity: this.getTotalIntegrity(),
    });
  }

  _updateProjectiles(dt) {
    const active = this.projectiles.active;
    for (let i = active.length - 1; i >= 0; i--) {
      const p = active[i];
      p.prevX = p.x;
      p.prevY = p.y;

      if (p.homing && p.target && p.target.alive) {
        p.targetX = p.target.x;
        p.targetY = p.target.y;
      }

      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      const dist = Math.hypot(dx, dy);
      const stepDist = p.speed * dt;

      if (dist <= stepDist + 0.08) {
        p.x = p.targetX;
        p.y = p.targetY;
        this._detonateProjectile(p);
        this.projectiles.releaseAt(i);
      } else {
        p.x += (dx / dist) * stepDist;
        p.y += (dy / dist) * stepDist;
      }
    }
  }

  _detonateProjectile(p) {
    if (p.splashRadius > 0) {
      const hits = this.spatialHash.queryCircle(p.x, p.y, p.splashRadius, this._queryBuf);
      for (const e of hits) {
        if (p.tower && !canTowerAffect(p.tower, e, this)) continue;
        if (p.tower) {
          this.resolveTowerHit(p.tower, e, p.damage, { piercing: p.piercing });
        } else {
          this.applyDamage(e, p.damage, p.damageType, { piercing: p.piercing });
        }
        if (p.status) applyStatus(e, p.status.id, p.status, this.registry.statuses);
      }
      this.effects.push({
        kind: 'blast',
        x: p.x,
        y: p.y,
        radius: p.splashRadius,
        damageType: p.damageType,
        ttl: 0.24,
        maxTtl: 0.24,
      });
    } else if (p.target && p.target.alive) {
      if (p.tower) {
        this.resolveTowerHit(p.tower, p.target, p.damage, { piercing: p.piercing });
      } else {
        this.applyDamage(p.target, p.damage, p.damageType, { piercing: p.piercing });
      }
      if (p.status) applyStatus(p.target, p.status.id, p.status, this.registry.statuses);
    }
  }

  _updateVisuals(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      this.effects[i].ttl -= dt;
      if (this.effects[i].ttl <= 0) this.effects.splice(i, 1);
    }

    const pts = this.particles.active;
    for (let i = pts.length - 1; i >= 0; i--) {
      const pt = pts[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.ttl -= dt;
      if (pt.ttl <= 0) this.particles.releaseAt(i);
    }

    const fts = this.floatingTexts.active;
    for (let i = fts.length - 1; i >= 0; i--) {
      const ft = fts[i];
      ft.y += ft.vy * dt;
      ft.ttl -= dt;
      if (ft.ttl <= 0) this.floatingTexts.releaseAt(i);
    }
  }

  _checkOutcome() {
    // Loss: any critical outpost reaches 0 integrity
    const criticalFallen = this.outposts.some((o) => o.critical && o.integrity <= 0);
    if (criticalFallen) {
      this.status = 'lost';
      this.emit('sector:lost', {
        wave: this.waves.getWaveNumber(),
        score: this.score,
      });
      return;
    }

    // Win: all waves completed and zero live enemies
    if (this.waves.state === 'complete' && this.getAliveEnemyCount() === 0) {
      this.status = 'won';
      const critNow = this.getCriticalIntegrity();
      const critMax = this.getMaxCriticalIntegrity();
      const allOutpostsIntact = this.totalIntegrityLost === 0;

      let stars = 1;
      if (critNow >= critMax * 0.5) stars = 2;
      if (allOutpostsIntact) stars = 3;

      const baseRd = this.sector.researchReward ?? 20;
      const rdEarned = Math.round((baseRd + stars * 8) * this.rdMultiplier);
      const finalScore = this.score + this.economy.credits * 2 + Math.round(critNow * 50);

      this.emit('sector:won', {
        stars,
        rdEarned,
        score: finalScore,
        difficulty: this.difficultyKey,
        integrityRemaining: critNow,
        integrityMax: critMax,
      });
    }
  }
}
