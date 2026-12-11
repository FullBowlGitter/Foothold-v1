// js/engine/rng.js
// Deterministic seeded PRNG (Mulberry32) so replays and headless runs are reproducible.

export function hashSeed(input) {
  if (typeof input === 'number' && Number.isFinite(input)) {
    return input >>> 0;
  }
  const str = String(input ?? 'foothold');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class RNG {
  /** @param {number|string} [seed] */
  constructor(seed = 1337) {
    this.seed = hashSeed(seed);
    this._state = this.seed || 1;
  }

  /** Float in [0, 1) */
  next() {
    let t = (this._state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(min, max) {
    return min + this.next() * (max - min);
  }

  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  pick(list) {
    if (!list || list.length === 0) return undefined;
    return list[Math.floor(this.next() * list.length)];
  }

  fork(salt) {
    return new RNG(hashSeed(`${this.seed}:${salt}`));
  }
}
