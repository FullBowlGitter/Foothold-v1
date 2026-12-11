// js/game/validator.js
// Boot-time content validator (Section 11.1 & 11.6).
// Collects EVERY validation error at once, naming file, field, and expected value.

const VALID_TILES = new Set(['.', '#', '~', '^', '*']);
const VALID_LAYERS = new Set(['ground', 'air']);
const VALID_DMG_TYPES = new Set(['kinetic', 'energy', 'thermal', 'cryo', 'explosive', 'toxic', 'none']);

export function validateContent(manifest) {
  const errors = [];
  const push = (file, field, expected) => errors.push({ file, field, expected });

  const towerIds = new Set();
  const enemyIds = new Set();
  const planetIds = new Set();
  const sectorIds = new Set();
  const techIds = new Set();
  const abilityIds = new Set();

  // 1. Towers
  const towerMap = new Map();
  for (const t of manifest.towers || []) {
    const file = `js/content/towers/${t?.id || 'unknown'}.js`;
    if (!t || typeof t !== 'object') {
      push(file, 'default', 'tower definition object');
      continue;
    }
    if (!t.id || typeof t.id !== 'string') push(file, 'id', 'non-empty string');
    else if (towerIds.has(t.id)) push(file, 'id', `unique id (duplicate "${t.id}")`);
    else {
      towerIds.add(t.id);
      towerMap.set(t.id, t);
    }
    if (!t.name || typeof t.name !== 'string') push(file, 'name', 'non-empty string');
    if (typeof t.cost !== 'number' || t.cost < 0) push(file, 'cost', 'number >= 0');
    if (!Array.isArray(t.targets)) push(file, 'targets', 'array of layers');
    if (!t.stats || typeof t.stats !== 'object') push(file, 'stats', 'stats object');
    else if (t.stats.damageType && !VALID_DMG_TYPES.has(t.stats.damageType)) {
      push(file, 'stats.damageType', `one of ${[...VALID_DMG_TYPES].join(', ')}`);
    }
    if (!t.attack || typeof t.attack.type !== 'string') push(file, 'attack.type', 'valid attack behaviour name');
    if (typeof t.draw !== 'function') push(file, 'draw', 'function(ctx, tower, time)');
  }

  // 2. Enemies
  const enemyMap = new Map();
  for (const e of manifest.enemies || []) {
    const file = `js/content/enemies/${e?.id || 'unknown'}.js`;
    if (!e || typeof e !== 'object') {
      push(file, 'default', 'enemy definition object');
      continue;
    }
    if (!e.id || typeof e.id !== 'string') push(file, 'id', 'non-empty string');
    else if (enemyIds.has(e.id)) push(file, 'id', `unique id (duplicate "${e.id}")`);
    else {
      enemyIds.add(e.id);
      enemyMap.set(e.id, e);
    }
    if (!e.name || typeof e.name !== 'string') push(file, 'name', 'non-empty string');
    if (!VALID_LAYERS.has(e.layer)) push(file, 'layer', '"ground" or "air"');
    if (typeof e.hp !== 'number' || e.hp <= 0) push(file, 'hp', 'number > 0');
    if (typeof e.speed !== 'number' || e.speed <= 0) push(file, 'speed', 'number > 0');
    if (typeof e.threat !== 'number' || e.threat < 0) push(file, 'threat', 'number >= 0');
    if (typeof e.bounty !== 'number' || e.bounty < 0) push(file, 'bounty', 'number >= 0');
    if (typeof e.draw !== 'function') push(file, 'draw', 'function(ctx, enemy, time)');
  }

  // 3. Tech nodes
  for (const n of manifest.tech || []) {
    const file = 'js/content/tech/index.js';
    if (!n?.id) push(file, 'id', 'non-empty string');
    else if (techIds.has(n.id)) push(file, 'id', `unique tech id (duplicate "${n.id}")`);
    else techIds.add(n.id);
    if (typeof n?.cost !== 'number' || n.cost < 0) push(file, `${n?.id}.cost`, 'number >= 0');
  }
  for (const n of manifest.tech || []) {
    for (const req of n.requires || []) {
      if (!techIds.has(req)) {
        push('js/content/tech/index.js', `${n.id}.requires`, `existing tech id (unknown "${req}")`);
      }
    }
  }

  // 4. Abilities
  for (const a of manifest.abilities || []) {
    const file = 'js/content/abilities/index.js';
    if (!a?.id) push(file, 'id', 'non-empty string');
    else abilityIds.add(a.id);
    if (typeof a?.cooldown !== 'number' || a.cooldown <= 0) push(file, `${a?.id}.cooldown`, 'number > 0');
    if (a?.unlock && a.unlock !== 'start' && !techIds.has(a.unlock)) {
      push(file, `${a.id}.unlock`, `existing tech id or "start" (unknown "${a.unlock}")`);
    }
  }

  // 5. Planets
  for (const p of manifest.planets || []) {
    const file = `js/content/planets/${p?.id || 'unknown'}/planet.js`;
    if (!p?.id) push(file, 'id', 'non-empty string');
    else if (planetIds.has(p.id)) push(file, 'id', `unique id (duplicate "${p.id}")`);
    else planetIds.add(p.id);
    if (!p?.palette?.ground || !p?.palette?.path || !p?.palette?.accent) {
      push(file, 'palette', 'object with ground, path, accent colours');
    }
    for (const eid of p?.enemies || []) {
      if (!enemyIds.has(eid)) {
        push(file, 'enemies', `registered enemy id (unknown "${eid}")`);
      }
    }
  }

  // 6. Sectors (including grid, path bounds, blocked-tile checks, and fair-counter rule)
  for (const s of manifest.sectors || []) {
    const file = `js/content/planets/${s?.planet || 'unknown'}/sectors/${s?.id || 'unknown'}.js`;
    if (!s?.id) push(file, 'id', 'non-empty string');
    else if (sectorIds.has(s.id)) push(file, 'id', `unique id (duplicate "${s.id}")`);
    else sectorIds.add(s.id);

    if (!planetIds.has(s?.planet)) push(file, 'planet', `existing planet id (unknown "${s?.planet}")`);
    if (!Array.isArray(s?.grid) || s.grid.length < 4) {
      push(file, 'grid', 'array of row strings (height >= 4)');
      continue;
    }

    const rows = s.grid.length;
    const cols = s.grid[0].length;
    for (let y = 0; y < rows; y++) {
      if (s.grid[y].length !== cols) {
        push(file, `grid[${y}]`, `row length ${cols} (got ${s.grid[y].length})`);
      }
      for (let x = 0; x < s.grid[y].length; x++) {
        if (!VALID_TILES.has(s.grid[y][x])) {
          push(file, `grid[${y}][${x}]`, `valid tile char (. # ~ ^ *), got "${s.grid[y][x]}"`);
        }
      }
    }

    const inBounds = ([x, y]) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < cols && y >= 0 && y < rows;

    const spawnIds = new Set();
    for (const sp of s.spawns || []) {
      spawnIds.add(sp.id);
      if (!inBounds(sp.pos)) push(file, `spawns.${sp.id}.pos`, `coordinates inside ${cols}x${rows} grid`);
    }

    const outpostIds = new Set();
    let hasCritical = false;
    for (const op of s.outposts || []) {
      outpostIds.add(op.id);
      if (op.critical) hasCritical = true;
      if (!inBounds(op.pos)) push(file, `outposts.${op.id}.pos`, `coordinates inside ${cols}x${rows} grid`);
    }
    if (!hasCritical) push(file, 'outposts', 'at least one outpost with critical: true');

    const pathIds = new Set();
    for (const p of s.paths || []) {
      pathIds.add(p.id);
      if (!spawnIds.has(p.from)) push(file, `paths.${p.id}.from`, `existing spawn id (unknown "${p.from}")`);
      if (!outpostIds.has(p.to)) push(file, `paths.${p.id}.to`, `existing outpost id (unknown "${p.to}")`);
      if (!Array.isArray(p.waypoints) || p.waypoints.length < 2) {
        push(file, `paths.${p.id}.waypoints`, 'array of >= 2 [x, y] waypoints');
        continue;
      }
      for (let i = 0; i < p.waypoints.length; i++) {
        const pt = p.waypoints[i];
        if (!inBounds(pt)) {
          push(file, `paths.${p.id}.waypoints[${i}]`, `point inside ${cols}x${rows} grid`);
        } else if (!p.airOnly) {
          const ch = s.grid[pt[1]][pt[0]];
          if (ch === '#' || ch === '~') {
            push(file, `paths.${p.id}.waypoints[${i}]`, `walkable tile (waypoint [${pt[0]},${pt[1]}] sits on "${ch}")`);
          }
        }
      }
    }

    // Tower list & fair-counter capabilities
    const availableTowers = [];
    for (const tid of s.towers || []) {
      if (!towerIds.has(tid)) push(file, 'towers', `registered tower id (unknown "${tid}")`);
      else availableTowers.push(towerMap.get(tid));
    }

    const canHitAir = availableTowers.some((t) => t.targets.includes('air'));
    const canDetectCloak = availableTowers.some((t) => (t.detects || []).includes('cloaked'));
    const canDetectBurrow = availableTowers.some((t) => (t.detects || []).includes('burrowed'));

    // Waves & fair-counter rule (Section 4.7)
    if (!Array.isArray(s.waves) || s.waves.length === 0) {
      push(file, 'waves', 'non-empty wave array');
    } else {
      s.waves.forEach((w, wi) => {
        for (const g of w.groups || []) {
          if (!enemyIds.has(g.enemy)) {
            push(file, `waves[${wi}].enemy`, `registered enemy id (unknown "${g.enemy}")`);
            continue;
          }
          if (g.path && !pathIds.has(g.path)) {
            push(file, `waves[${wi}].path`, `sector path id (unknown "${g.path}")`);
          }
          const eDef = enemyMap.get(g.enemy);
          if (eDef.layer === 'air' && !canHitAir) {
            push(file, `waves[${wi}]`, `fair-counter rule: air enemy "${eDef.id}" requires an anti-air tower in sector.towers`);
          }
          if ((eDef.traits || []).includes('cloaked') && !canDetectCloak) {
            push(file, `waves[${wi}]`, `fair-counter rule: cloaked enemy "${eDef.id}" requires a cloak-detecting tower`);
          }
          if ((eDef.traits || []).includes('burrowed') && !canDetectBurrow) {
            push(file, `waves[${wi}]`, `fair-counter rule: burrowed enemy "${eDef.id}" requires a burrow-detecting tower`);
          }
        }
      });
    }
  }

  // Verify sector.requires references
  for (const s of manifest.sectors || []) {
    const file = `js/content/planets/${s?.planet || 'unknown'}/sectors/${s?.id || 'unknown'}.js`;
    for (const req of s.requires || []) {
      if (!sectorIds.has(req)) {
        push(file, 'requires', `existing sector id (unknown "${req}")`);
      }
    }
  }

  return errors;
}
