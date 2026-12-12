// js/game/entities.js
// Plain entity factories, object pools (avoid GC stutter), and spatial hash for fast range queries.

let nextEntityId = 1;

export function resetEntityIds() {
  nextEntityId = 1;
}

export function allocId() {
  return nextEntityId++;
}

export class ObjectPool {
  constructor(factory, initialSize = 64) {
    this._factory = factory;
    this.free = [];
    this.active = [];
    for (let i = 0; i < initialSize; i++) {
      this.free.push(factory());
    }
  }

  acquire() {
    const obj = this.free.length > 0 ? this.free.pop() : this._factory();
    obj.active = true;
    this.active.push(obj);
    return obj;
  }

  releaseAt(index) {
    const obj = this.active[index];
    obj.active = false;
    const last = this.active.pop();
    if (index < this.active.length) {
      this.active[index] = last;
    }
    this.free.push(obj);
  }

  clear() {
    while (this.active.length > 0) {
      const obj = this.active.pop();
      obj.active = false;
      this.free.push(obj);
    }
  }
}

export class SpatialHash {
  constructor(cellSize = 2) {
    this.cellSize = cellSize;
    this._cells = new Map();
    this._queryBuf = [];
  }

  clear() {
    for (const bucket of this._cells.values()) {
      bucket.length = 0;
    }
  }

  remove(entity) {
    if (!entity) return false;
    const cx = Math.floor(entity.x / this.cellSize);
    const cy = Math.floor(entity.y / this.cellSize);
    const key = ((cx + 512) << 12) | (cy + 512);
    const bucket = this._cells.get(key);
    if (!bucket) return false;
    const index = bucket.indexOf(entity);
    if (index < 0) return false;
    bucket.splice(index, 1);
    return true;
  }

  insert(entity) {
    const cx = Math.floor(entity.x / this.cellSize);
    const cy = Math.floor(entity.y / this.cellSize);
    const key = ((cx + 512) << 12) | (cy + 512);
    let bucket = this._cells.get(key);
    if (!bucket) {
      bucket = [];
      this._cells.set(key, bucket);
    }
    bucket.push(entity);
  }

  queryCircle(x, y, radius, out = []) {
    out.length = 0;
    const cs = this.cellSize;
    const minX = Math.floor((x - radius) / cs);
    const maxX = Math.floor((x + radius) / cs);
    const minY = Math.floor((y - radius) / cs);
    const maxY = Math.floor((y + radius) / cs);
    const r2 = radius * radius;

    for (let cy = minY; cy <= maxY; cy++) {
      for (let cx = minX; cx <= maxX; cx++) {
        const bucket = this._cells.get(((cx + 512) << 12) | (cy + 512));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const e = bucket[i];
          if (!e.alive) continue;
          const dx = e.x - x;
          const dy = e.y - y;
          if (dx * dx + dy * dy <= r2) {
            out.push(e);
          }
        }
      }
    }
    return out;
  }
}

export const HIGH_GROUND_RANGE_MULT = 1.15;

/** @param {{stats?: {range?: number}}|null} def @param {Record<string, number>|null} statsOverride */
export function computeTowerEffectiveRange(def, tileChar, techBonuses = {}, rangeBuff = 1, statsOverride = null) {
  const baseRange = statsOverride?.range ?? def?.stats?.range ?? 0;
  const highGroundMult = techBonuses.highGroundRangeMult || HIGH_GROUND_RANGE_MULT;
  return baseRange * (tileChar === '^' ? highGroundMult : 1) * rangeBuff;
}

export function createOutpost(spec) {
  return {
    id: spec.id,
    x: spec.pos[0],
    y: spec.pos[1],
    integrity: spec.integrity,
    maxIntegrity: spec.integrity,
    critical: Boolean(spec.critical),
    incomeBonus: Number(spec.incomeBonus || 0),
  };
}

export function createTower(def, gx, gy, tileChar, techBonuses = {}) {
  const [w, h] = def.size || [1, 1];
  const stats = { ...def.stats };
  const isHighGround = tileChar === '^';
  const isVein = tileChar === '*';

  // Apply persistent tech bonuses
  if (techBonuses.kineticExplosiveDamageMult && (stats.damageType === 'kinetic' || stats.damageType === 'explosive')) {
    stats.damage = Math.round(stats.damage * techBonuses.kineticExplosiveDamageMult * 10) / 10;
  }
  if (techBonuses.energyCryoRangeMult && (stats.damageType === 'energy' || stats.damageType === 'cryo')) {
    stats.range = Math.round(stats.range * techBonuses.energyCryoRangeMult * 100) / 100;
  }

  return {
    id: allocId(),
    defId: def.id,
    def,
    x: gx,
    y: gy,
    w,
    h,
    cx: gx + w * 0.5,
    cy: gy + h * 0.5,
    tileChar,
    isHighGround,
    isVein,
    tier: 1,
    branchName: null,
    specializationId: null,
    specializationName: null,
    visual: { tier: 1, branchIndex: null, branchKey: null, upgradeKey: null },
    totalSpent: def.cost,
    stats,
    attack: { ...def.attack },
    targets: [...(def.targets || [])],
    detects: [...(def.detects || [])],
    targetingMode: def.attack?.type === 'economy' || def.attack?.type === 'none' ? null : 'first',
    effectiveRange: computeTowerEffectiveRange(def, tileChar, techBonuses, 1),
    rangeBuff: 1,
    rateBuff: 1,
    cooldown: 0,
    shotsFired: 0,
    kills: 0,
    totalDamage: 0,
    creditsEarned: 0,
    angle: 0,
    flash: 0,
    disabledTimer: 0,
    debuffTimer: 0,
    debuffRateMult: 1,
    state: {},
  };
}

export function createEnemy(def, routeId, route, hpMult = 1, speedMult = 1, extraArmour = 0, bountyMult = 1) {
  const start = route.waypoints[0];
  const maxHp = Math.max(1, Math.round(def.hp * hpMult));
  const maxShield = def.shield ? Math.round(def.shield * hpMult) : 0;
  return {
    id: allocId(),
    defId: def.id,
    def,
    layer: def.layer || 'ground',
    routeId,
    x: start[0] + 0.5,
    y: start[1] + 0.5,
    prevX: start[0] + 0.5,
    prevY: start[1] + 0.5,
    angle: 0,
    distance: 0,
    progress: 0,
    hp: maxHp,
    maxHp,
    shield: maxShield,
    maxShield,
    shieldResist: { ...(def.shieldResist || {}) },
    shieldRegenDelay: def.shieldRegenDelay ?? 4,
    shieldRegenRate: def.shieldRegenRate ?? Math.round(maxShield * 0.12),
    sinceLastHit: 99,
    speed: def.speed * speedMult,
    armour: (def.armour || 0) + extraArmour,
    resist: { ...(def.resist || {}) },
    statusResist: { ...(def.statusResist || {}) },
    threat: def.threat,
    bounty: Math.max(1, Math.round(def.bounty * bountyMult)),
    traits: [...(def.traits || [])],
    statuses: new Map(),
    cloaked: (def.traits || []).includes('cloaked'),
    burrowed: false,
    phase: 1,
    hitFlash: 0,
    alive: true,
    reachedOutpost: false,
    state: {},
  };
}
