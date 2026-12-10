import { createRng } from './rng.js';
import { buildPathLookup, samplePath, getBlockedPathTiles } from './pathing.js';
import { applyDamage } from './combat.js';
import { applyStatus, updateStatuses } from './status.js';
import { createWaveState, updateWaves, callNextWave } from './waves.js';

const DIFFICULTY_TABLE = {
  settler: { hp: 0.8, credits: 1.25 },
  pioneer: { hp: 1.0, credits: 1.0 },
  veteran: { hp: 1.3, credits: 0.9 },
};

export function createWorld({ sector, planet, registry, events, options = {} }) {
  const diff = DIFFICULTY_TABLE[options.difficulty || 'pioneer'] || DIFFICULTY_TABLE.pioneer;
  const modifier = options.modifier || 'none';
  const rows = sector.grid.length;
  const cols = sector.grid[0].length;
  const pathTiles = getBlockedPathTiles(sector);
  const paths = buildPathLookup(sector);
  const rng = createRng(options.seed || 42);

  const outposts = sector.outposts.map((o) => ({
    ...o,
    maxIntegrity: o.integrity,
  }));

  const world = {
    sector,
    planet,
    registry,
    events,
    rng,
    rows,
    cols,
    grid: sector.grid,
    pathTiles,
    paths,
    outposts,
    towers: [],
    enemies: [],
    projectiles: [],
    credits: Math.round(sector.startingCredits * diff.credits),
    score: 0,
    time: 0,
    status: 'playing', // playing | won | lost
    invincible: false,
    modifier,
    waitBetweenWaves: Boolean(options.waitBetweenWaves),
    waves: createWaveState(sector, diff.hp),

    canPlaceTower(tx, ty) {
      if (tx < 0 || ty < 0 || tx >= cols || ty >= rows) return false;
      const tile = sector.grid[ty][tx];
      if (tile !== '.' && tile !== '^' && tile !== '*') return false;
      if (pathTiles.has(`${tx},${ty}`)) return false;
      if (world.towers.some((t) => t.tx === tx && t.ty === ty)) return false;
      return true;
    },

    buildTower(towerId, tx, ty) {
      const def = registry.towers.get(towerId);
      if (!def || !world.canPlaceTower(tx, ty) || world.credits < def.cost) return null;
      world.credits -= def.cost;
      const tile = sector.grid[ty][tx];
      const rangeMult = tile === '^' ? 1.15 : 1.0;
      const incomeMult = tile === '*' ? 2.0 : 1.0;
      const tower = {
        id: `${towerId}-${world.towers.length + 1}`,
        def,
        tx,
        ty,
        tile,
        tier: 1,
        branchIndex: -1,
        totalSpent: def.cost,
        targeting: 'first',
        cooldown: 0,
        stats: { ...def.stats },
        effectiveRange: (def.stats.range || 0) * rangeMult,
        incomeMult,
      };
      world.towers.push(tower);
      events.emit('tower:built', { tower });
      return tower;
    },

    upgradeTower(tower, branchIndex = 0) {
      if (!tower) return false;
      if (tower.tier === 1 && tower.def.upgrades?.tier2) {
        const up = tower.def.upgrades.tier2;
        if (world.credits < up.cost) return false;
        world.credits -= up.cost;
        tower.totalSpent += up.cost;
        tower.tier = 2;
        Object.assign(tower.stats, up.stats);
        const rangeMult = tower.tile === '^' ? 1.15 : 1.0;
        tower.effectiveRange = (tower.stats.range || 0) * rangeMult;
        events.emit('tower:upgraded', { tower });
        return true;
      }
      if (tower.tier === 2 && tower.def.upgrades?.tier3?.[branchIndex]) {
        const up = tower.def.upgrades.tier3[branchIndex];
        if (world.credits < up.cost) return false;
        world.credits -= up.cost;
        tower.totalSpent += up.cost;
        tower.tier = 3;
        tower.branchIndex = branchIndex;
        Object.assign(tower.stats, up.stats);
        const rangeMult = tower.tile === '^' ? 1.15 : 1.0;
        tower.effectiveRange = (tower.stats.range || 0) * rangeMult;
        events.emit('tower:upgraded', { tower });
        return true;
      }
      return false;
    },

    sellTower(tower) {
      if (!tower || world.modifier === 'lean-colony') return false;
      const idx = world.towers.indexOf(tower);
      if (idx === -1) return false;
      const refund = Math.floor(tower.totalSpent * 0.75);
      world.credits += refund;
      world.towers.splice(idx, 1);
      events.emit('tower:sold', { tower, refund });
      return true;
    },

    spawnEnemy(enemyId, pathId, hpScale = 1) {
      const def = registry.enemies.get(enemyId);
      const pathData = paths.get(pathId);
      if (!def || !pathData) return null;
      const start = samplePath(pathData, 0);
      const speedMult = world.modifier === 'swift-swarm' ? 1.3 : 1.0;
      const bountyMult = world.modifier === 'swift-swarm' ? 1.25 : 1.0;
      const enemy = {
        def,
        pathId,
        distance: 0,
        progress: 0,
        x: start.x,
        y: start.y,
        hp: Math.round(def.hp * hpScale),
        maxHp: Math.round(def.hp * hpScale),
        speed: def.speed * speedMult,
        armour: def.armour || 0,
        resist: def.resist || {},
        statusResist: def.statusResist || {},
        threat: def.threat || 1,
        bounty: Math.round((def.bounty || 1) * bountyMult),
        layer: def.layer || 'ground',
        statuses: {},
        alive: true,
      };
      world.enemies.push(enemy);
      return enemy;
    },

    callWave() {
      return callNextWave(world);
    },

    step(dt) {
      if (world.status !== 'playing') return;
      world.time += dt;

      updateWaves(world, dt, world.waitBetweenWaves);

      // Move enemies & tick statuses
      for (const enemy of world.enemies) {
        if (!enemy.alive) continue;
        updateStatuses(enemy, dt);
        const slowFactor = enemy.statuses.slow ? (1 - enemy.statuses.slow.potency) : 1;
        enemy.distance += enemy.speed * slowFactor * dt;
        const pathData = paths.get(enemy.pathId);
        const sample = samplePath(pathData, enemy.distance);
        enemy.x = sample.x;
        enemy.y = sample.y;
        enemy.progress = sample.progress;

        if (sample.done) {
          enemy.alive = false;
          const outpost = world.outposts.find((o) => o.id === pathData.to) || world.outposts[0];
          if (outpost && !world.invincible) {
            outpost.integrity = Math.max(0, outpost.integrity - enemy.threat);
          }
          events.emit('outpost:hit', { enemy, outpost });
        }
      }

      // Tower updates & firing
      for (const tower of world.towers) {
        if (tower.def.attack?.type === 'economy') {
          tower.cooldown -= dt;
          if (tower.cooldown <= 0) {
            tower.cooldown = tower.stats.interval || 10;
            const income = Math.round((tower.stats.income || 12) * tower.incomeMult);
            world.credits += income;
            events.emit('economy:income', { tower, income });
          }
          continue;
        }

        tower.cooldown = Math.max(0, tower.cooldown - dt);
        if (tower.cooldown > 0) continue;

        const target = selectTarget(world, tower);
        if (!target) continue;

        tower.cooldown = 1 / (tower.stats.rate || 1);
        fireTower(world, tower, target);
      }

      // Projectiles
      for (const proj of world.projectiles) {
        if (!proj.active) continue;
        if (!proj.target || !proj.target.alive) {
          proj.active = false;
          continue;
        }
        const dx = proj.target.x - proj.x;
        const dy = proj.target.y - proj.y;
        const dist = Math.hypot(dx, dy);
        const move = proj.speed * dt;
        if (dist <= move) {
          proj.active = false;
          resolveHit(world, proj);
        } else {
          proj.x += (dx / dist) * move;
          proj.y += (dy / dist) * move;
        }
      }

      world.enemies = world.enemies.filter((e) => e.alive);
      world.projectiles = world.projectiles.filter((p) => p.active);

      // Win / Loss check
      const criticalDead = world.outposts.some((o) => o.critical && o.integrity <= 0);
      if (criticalDead) {
        world.status = 'lost';
        events.emit('sector:lost', { world });
      } else if (world.waves.index >= world.waves.total && world.enemies.length === 0) {
        world.status = 'won';
        const stars = computeStars(world);
        events.emit('sector:won', { world, stars });
      }
    },
  };

  return world;
}

function selectTarget(world, tower) {
  const valid = world.enemies.filter((e) => {
    if (!e.alive) return false;
    if (!tower.def.targets.includes(e.layer)) return false;
    const dist = Math.hypot(e.x - tower.tx, e.y - tower.ty);
    if (dist > tower.effectiveRange) return false;
    if (tower.stats.minRange && dist < tower.stats.minRange) return false;
    return true;
  });
  if (valid.length === 0) return null;

  if (tower.targeting === 'strongest') {
    return valid.reduce((a, b) => (b.hp > a.hp ? b : a));
  }
  if (tower.targeting === 'weakest') {
    return valid.reduce((a, b) => (b.hp < a.hp ? b : a));
  }
  if (tower.targeting === 'closest') {
    return valid.reduce((a, b) =>
      Math.hypot(b.x - tower.tx, b.y - tower.ty) < Math.hypot(a.x - tower.tx, a.y - tower.ty) ? b : a
    );
  }
  return valid.reduce((a, b) => (b.progress > a.progress ? b : a));
}

function fireTower(world, tower, target) {
  world.events.emit('tower:fired', { tower, target });
  world.projectiles.push({
    active: true,
    x: tower.tx,
    y: tower.ty,
    target,
    speed: tower.def.attack?.speed || 11,
    damage: tower.stats.damage || 5,
    damageType: tower.stats.damageType || 'kinetic',
    splashRadius: tower.stats.splashRadius || 0,
    slow: tower.stats.slow || 0,
    chains: tower.stats.chains || 0,
  });
}

function resolveHit(world, proj) {
  if (proj.splashRadius > 0) {
    for (const enemy of world.enemies) {
      if (!enemy.alive || enemy.layer !== 'ground') continue;
      if (Math.hypot(enemy.x - proj.target.x, enemy.y - proj.target.y) <= proj.splashRadius) {
        applyDamage(world, enemy, proj.damage, proj.damageType);
      }
    }
    return;
  }

  applyDamage(world, proj.target, proj.damage, proj.damageType);
  if (proj.slow > 0) {
    applyStatus(proj.target, 'slow', { potency: proj.slow, duration: 2.5 });
  }
  if (proj.chains > 0) {
    let bounced = 0;
    for (const other of world.enemies) {
      if (other === proj.target || !other.alive) continue;
      if (Math.hypot(other.x - proj.target.x, other.y - proj.target.y) <= 2.2) {
        applyDamage(world, other, proj.damage * 0.75, proj.damageType);
        bounced++;
        if (bounced >= proj.chains) break;
      }
    }
  }
}

export function computeStars(world) {
  const crits = world.outposts.filter((o) => o.critical);
  const totalMax = crits.reduce((s, o) => s + o.maxIntegrity, 0);
  const totalCur = crits.reduce((s, o) => s + o.integrity, 0);
  if (totalCur >= totalMax) return 3;
  if (totalCur >= totalMax * 0.5) return 2;
  return 1;
}