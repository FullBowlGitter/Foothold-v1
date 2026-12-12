// js/game/validator.js
// Boot-time content validator (Section 11.1 & 11.6).
// Collects every validation error at once, naming file, field, and expected value.

import { isSafeContentId } from '../engine/content-id.js';
import { attackBehaviours } from './behaviours/attacks.js';
import { traitBehaviours } from './behaviours/traits.js';
import { sampleSegmentTiles } from './pathing.js';

const VALID_TILES = new Set(['.', '#', '~', '^', '*']);
const VALID_LAYERS = new Set(['ground', 'air']);
const VALID_DMG_TYPES = new Set(['kinetic', 'energy', 'thermal', 'cryo', 'explosive', 'toxic', 'none']);
const VALID_ATTACK_TYPES = new Set(Object.keys(attackBehaviours));
const VALID_TRAITS = new Set(Object.keys(traitBehaviours));
const VALID_TARGETING = new Set(['instant', 'point']);
const VALID_DIFFICULTIES = new Set(['settler', 'pioneer', 'veteran']);

const isRecord = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const asArray = (value) => Array.isArray(value) ? value : [];
const finiteNumber = (value) => typeof value === 'number' && Number.isFinite(value);
const positiveStats = ['coneAngle', 'beamWidth', 'cloudRadius', 'auraRadius', 'burnDps', 'burnDuration', 'auraRangeBuff', 'auraRateBuff'];

export function validateContent(manifest) {
  const errors = [];
  const push = (file, field, expected) => errors.push({ file, field, expected });

  const manifests = isRecord(manifest) ? manifest : {};
  if (manifests.schemaVersion !== undefined
    && (!Number.isInteger(manifests.schemaVersion) || manifests.schemaVersion < 1)) {
    push('manifest', 'schemaVersion', 'positive integer');
  }
  const collections = {};
  for (const key of ['towers', 'enemies', 'projectiles', 'statuses', 'tech', 'abilities', 'planets', 'sectors', 'modifiers']) {
    if (Array.isArray(manifests[key])) collections[key] = manifests[key];
    else {
      push('manifest', key, 'array of registered content definitions');
      collections[key] = [];
    }
  }
  const towerIds = new Set();
  const enemyIds = new Set();
  const planetIds = new Set();
  const sectorIds = new Set();
  const techIds = new Set();
  const abilityIds = new Set();
  const projectileIds = new Set(collections.projectiles.map((p) => p?.id).filter(Boolean));
  const statusIds = new Set(collections.statuses.map((s) => s?.id).filter(Boolean));
  const modifierIds = new Set(collections.modifiers.map((m) => m?.id).filter(Boolean));
  void modifierIds;

  const towerMap = new Map();
  const enemyMap = new Map();
  const hazardIds = new Set();
  const validateUniqueStringId = (item, ids, map, file, field = 'id') => {
    if (!isSafeContentId(item?.id)) {
      push(file, field, 'lowercase kebab-case string that is not reserved');
      return null;
    }
    if (ids.has(item.id)) {
      push(file, field, `unique id (duplicate "${item.id}")`);
      return null;
    }
    ids.add(item.id);
    map?.set(item.id, item);
    return item.id;
  };

  for (const t of collections.towers) {
    const file = `js/content/towers/${t?.id || 'unknown'}.js`;
    if (!isRecord(t)) {
      push(file, 'default', 'tower definition object');
      continue;
    }
    validateUniqueStringId(t, towerIds, towerMap, file);
    if (!t.name || typeof t.name !== 'string') push(file, 'name', 'non-empty string');
    if (!finiteNumber(t.cost) || t.cost < 0) push(file, 'cost', 'finite number >= 0');
    const allowsNoTargets = t.attack?.type === 'economy' || t.attack?.type === 'none';
    if (!Array.isArray(t.targets)
      || (!allowsNoTargets && t.targets.length === 0)
      || t.targets.some((layer) => !VALID_LAYERS.has(layer))) {
      push(file, 'targets', allowsNoTargets
        ? 'array containing only "ground" and/or "air"'
        : 'non-empty array containing only "ground" and/or "air"');
    }
    if (t.size !== undefined && (!Array.isArray(t.size) || t.size.length !== 2 || t.size.some((v) => !Number.isInteger(v) || v <= 0))) {
      push(file, 'size', '[width, height] with positive integers');
    }
    if (t.detects !== undefined && (!Array.isArray(t.detects) || t.detects.some((v) => !['cloaked', 'burrowed'].includes(v)))) {
      push(file, 'detects', 'array containing only "cloaked" and/or "burrowed"');
    }
    if (!isRecord(t.stats)) {
      push(file, 'stats', 'stats object');
    } else {
      for (const field of ['range', 'damage', 'rate']) {
        if (!finiteNumber(t.stats[field]) || t.stats[field] < 0) push(file, `stats.${field}`, 'finite number >= 0');
      }
      if (!VALID_DMG_TYPES.has(t.stats.damageType)) push(file, 'stats.damageType', `one of ${[...VALID_DMG_TYPES].join(', ')}`);
      for (const field of positiveStats) {
        if (t.stats[field] !== undefined && (!finiteNumber(t.stats[field]) || t.stats[field] <= 0)) {
          push(file, `stats.${field}`, 'finite number > 0');
        }
      }
    }
    if (!isRecord(t.attack) || !VALID_ATTACK_TYPES.has(t.attack.type)) {
      push(file, 'attack.type', `registered attack type (${[...VALID_ATTACK_TYPES].join(', ')})`);
    } else {
      if (['projectile', 'mortar'].includes(t.attack.type) && !projectileIds.has(t.attack.projectile)) {
        push(file, 'attack.projectile', `registered projectile id (unknown "${t.attack.projectile}")`);
      }
      if (t.attack.status && !statusIds.has(t.attack.status)) {
        push(file, 'attack.status', `registered status id (unknown "${t.attack.status}")`);
      }
      if (t.attack.speed !== undefined && (!finiteNumber(t.attack.speed) || t.attack.speed <= 0)) {
        push(file, 'attack.speed', 'finite number > 0');
      }
    }
    if (typeof t.draw !== 'function') push(file, 'draw', 'function(ctx, tower, time)');
    if (t.visual !== undefined) {
      if (!isRecord(t.visual)) push(file, 'visual', 'object or undefined');
      else {
        for (const field of ['basePalette', 'material']) {
          if (t.visual[field] !== undefined && typeof t.visual[field] !== 'string') push(file, `visual.${field}`, 'string or undefined');
        }
        if (t.visual.tiers !== undefined && (!Array.isArray(t.visual.tiers) || t.visual.tiers.length > 5)) push(file, 'visual.tiers', 'array of tier variants (maximum 5)');
      }
    }
    if (t.hooks !== undefined && !isRecord(t.hooks)) push(file, 'hooks', 'object or undefined');
    if (isRecord(t.upgrades)) {
      const upgradeKeys = Object.keys(t.upgrades);
      for (const required of ['tier2', 'tier3', 'tier4', 'tier5']) {
        if (!Object.prototype.hasOwnProperty.call(t.upgrades, required)) {
          push(file, `upgrades.${required}`, 'required upgrade tier');
        }
      }
      for (const tier of upgradeKeys) {
        if (!['tier2', 'tier3', 'tier4', 'tier5'].includes(tier)) {
          push(file, `upgrades.${tier}`, 'unknown upgrade tier');
        }
      }
      if (!isRecord(t.upgrades.tier2)) push(file, 'upgrades.tier2', 'object');
      for (const tier of ['tier3', 'tier4', 'tier5']) {
        if (!Array.isArray(t.upgrades[tier]) || t.upgrades[tier].length !== 2) {
          push(file, `upgrades.${tier}`, 'array of exactly two upgrade objects');
        }
      }
      for (const [tier, upgrades] of Object.entries(t.upgrades)) {
        const list = Array.isArray(upgrades) ? upgrades : upgrades ? [upgrades] : [];
        for (let i = 0; i < list.length; i++) {
          const upgrade = list[i];
          const path = Array.isArray(upgrades) ? `upgrades.${tier}[${i}]` : `upgrades.${tier}`;
          if (!isRecord(upgrade) || !upgrade.name || typeof upgrade.name !== 'string') push(file, `${path}.name`, 'non-empty string');
          if (!upgrade || !finiteNumber(upgrade.cost) || upgrade.cost < 0) push(file, `${path}.cost`, 'finite number >= 0');
          if (upgrade && !isRecord(upgrade.stats)) push(file, `${path}.stats`, 'stats object');
          if (isRecord(upgrade?.stats)) {
            for (const field of ['range', 'damage', 'rate']) {
              if (upgrade.stats[field] !== undefined && (!finiteNumber(upgrade.stats[field]) || upgrade.stats[field] < 0)) {
                push(file, `${path}.stats.${field}`, 'finite number >= 0');
              }
            }
            for (const field of positiveStats) {
              if (upgrade.stats[field] !== undefined && (!finiteNumber(upgrade.stats[field]) || upgrade.stats[field] <= 0)) {
                push(file, `${path}.stats.${field}`, 'finite number > 0');
              }
            }
          }
        }
      }
    }
  }

  for (const e of collections.enemies) {
    const file = `js/content/enemies/${e?.id || 'unknown'}.js`;
    if (!isRecord(e)) {
      push(file, 'default', 'enemy definition object');
      continue;
    }
    validateUniqueStringId(e, enemyIds, enemyMap, file);
    if (!e.name || typeof e.name !== 'string') push(file, 'name', 'non-empty string');
    if (!VALID_LAYERS.has(e.layer)) push(file, 'layer', '"ground" or "air"');
    for (const field of ['hp', 'speed']) {
      if (!finiteNumber(e[field]) || e[field] <= 0) push(file, field, 'finite number > 0');
    }
    for (const field of ['threat', 'bounty', 'armour', 'shield', 'regenRate']) {
      if (e[field] !== undefined && (!finiteNumber(e[field]) || e[field] < 0)) push(file, field, 'finite number >= 0');
    }
    if (e.traits !== undefined && !Array.isArray(e.traits)) push(file, 'traits', 'array of behaviour names');
    else for (const trait of asArray(e.traits)) {
      if (!VALID_TRAITS.has(trait)) push(file, 'traits', `registered trait (unknown "${trait}")`);
    }
    const isSplitter = asArray(e.traits).includes('splitter');
    if (isSplitter && (!e.splitInto || typeof e.splitInto !== 'string')) {
      push(file, 'splitInto', 'registered child enemy id for splitter trait');
    } else if (e.splitInto !== undefined && typeof e.splitInto !== 'string') {
      push(file, 'splitInto', 'enemy id string');
    }
    if (e.splitCount !== undefined && (!Number.isInteger(e.splitCount) || e.splitCount <= 0)) {
      push(file, 'splitCount', 'positive integer');
    }
    if (e.spawnIds !== undefined && (!Array.isArray(e.spawnIds) || e.spawnIds.some((id) => typeof id !== 'string' || !id))) {
      push(file, 'spawnIds', 'array of non-empty enemy id strings or undefined');
    }
    if (e.resist !== undefined && !isRecord(e.resist)) push(file, 'resist', 'damage resistance object');
    if (e.statusResist !== undefined && !isRecord(e.statusResist)) push(file, 'statusResist', 'status resistance object');
    if (typeof e.draw !== 'function') push(file, 'draw', 'function(ctx, enemy, time)');
    if (e.visual !== undefined) {
      if (!isRecord(e.visual)) push(file, 'visual', 'object or undefined');
      else {
        for (const field of ['sizeClass', 'bodyProfile', 'animationProfile']) {
          if (e.visual[field] !== undefined && typeof e.visual[field] !== 'string') push(file, `visual.${field}`, 'string or undefined');
        }
      }
    }
    if (e.hooks !== undefined && !isRecord(e.hooks)) push(file, 'hooks', 'object or undefined');
  }

  for (const e of collections.enemies) {
    const file = `js/content/enemies/${e?.id || 'unknown'}.js`;
    if (typeof e?.splitInto === 'string' && !enemyIds.has(e.splitInto)) {
      push(file, 'splitInto', `registered enemy id (unknown "${e.splitInto}")`);
    }
    for (const spawnId of asArray(e?.spawnIds)) {
      if (!enemyIds.has(spawnId)) push(file, 'spawnIds', `registered enemy id (unknown "${spawnId}")`);
    }
  }

  for (const n of collections.tech) {
    const file = 'js/content/tech/index.js';
    validateUniqueStringId(n, techIds, null, file);
    if (!n?.name || typeof n.name !== 'string') push(file, `${n?.id}.name`, 'non-empty string');
    if (!finiteNumber(n?.cost) || n.cost < 0) push(file, `${n?.id}.cost`, 'finite number >= 0');
    if (n?.requires !== undefined && !Array.isArray(n.requires)) push(file, `${n?.id}.requires`, 'array of tech ids');
    if (n?.effects !== undefined && !isRecord(n.effects)) {
      push(file, `${n?.id}.effects`, 'effects object or undefined');
    } else if (isRecord(n?.effects)) {
      for (const [key, value] of Object.entries(n.effects)) {
        if (!finiteNumber(value)) push(file, `${n.id}.effects.${key}`, 'finite number');
      }
    }
  }
  for (const n of collections.tech) {
    for (const req of asArray(n?.requires)) if (!techIds.has(req)) push('js/content/tech/index.js', `${n?.id}.requires`, `existing tech id (unknown "${req}")`);
  }

  for (const t of collections.towers) {
    if (t?.unlock && t.unlock !== 'start' && !techIds.has(t.unlock)) {
      push(`js/content/towers/${t.id || 'unknown'}.js`, 'unlock', `existing tech id or "start" (unknown "${t.unlock}")`);
    }
  }

  for (const a of collections.abilities) {
    const file = 'js/content/abilities/index.js';
    validateUniqueStringId(a, abilityIds, null, file);
    if (!a?.name || typeof a.name !== 'string') push(file, `${a?.id}.name`, 'non-empty string');
    if (!finiteNumber(a?.cooldown) || a.cooldown <= 0) push(file, `${a?.id}.cooldown`, 'finite number > 0');
    if (!VALID_TARGETING.has(a?.targeting)) push(file, `${a?.id}.targeting`, '"instant" or "point"');
    if (a?.targeting === 'point' && (!finiteNumber(a.radius) || a.radius <= 0)) push(file, `${a?.id}.radius`, 'finite number > 0');
    if (!isRecord(a?.hooks) || typeof a.hooks.onActivate !== 'function') push(file, `${a?.id}.hooks.onActivate`, 'activation function');
    if (a?.unlock && a.unlock !== 'start' && !techIds.has(a.unlock)) push(file, `${a?.id}.unlock`, `existing tech id or "start" (unknown "${a.unlock}")`);
  }

  for (const p of collections.planets) {
    const file = `js/content/planets/${p?.id || 'unknown'}/planet.js`;
    if (!isRecord(p)) {
      push(file, 'default', 'planet definition object');
      continue;
    }
    validateUniqueStringId(p, planetIds, null, file);
    if (!p.name || typeof p.name !== 'string') push(file, 'name', 'non-empty string');
    if (p.unlock && p.unlock !== 'start' && !techIds.has(p.unlock)) {
      push(file, 'unlock', `existing tech id or "start" (unknown "${p.unlock}")`);
    }
    if (!p.blurb || typeof p.blurb !== 'string') push(file, 'blurb', 'non-empty string');
    if (!isRecord(p.palette) || ['ground', 'path', 'accent', 'sky'].some((key) => !p.palette[key])) {
      push(file, 'palette', 'object with ground, path, accent and sky colours');
    }
    if (!Array.isArray(p.enemies)) push(file, 'enemies', 'array of enemy ids');
    else for (const eid of p.enemies) if (!enemyIds.has(eid)) push(file, 'enemies', `registered enemy id (unknown "${eid}")`);
    if (!Array.isArray(p.hazards)) push(file, 'hazards', 'array of hazard ids');
    if (!isRecord(p.orbit)) push(file, 'orbit', 'orbit object');
    if (isRecord(p.hazardDefs)) {
      for (const [id, def] of Object.entries(p.hazardDefs)) {
        hazardIds.add(id);
        if (!def?.name || typeof def.name !== 'string' || typeof def.onUpdate !== 'function') push(file, `hazardDefs.${id}`, 'hazard with name and onUpdate function');
        if (def?.canTarget !== undefined && typeof def.canTarget !== 'function') {
          push(file, `hazardDefs.${id}.canTarget`, 'function(hazard, tower, enemy) or undefined');
        }
      }
    }
    if (p.drawTerrain !== undefined && typeof p.drawTerrain !== 'function') push(file, 'drawTerrain', 'function(ctx, grid, palette, rng)');
    if (p.visual !== undefined) {
      if (!isRecord(p.visual)) push(file, 'visual', 'object or undefined');
      else {
        for (const field of ['motif', 'terrainProfile']) {
          if (p.visual[field] !== undefined && typeof p.visual[field] !== 'string') push(file, `visual.${field}`, 'string or undefined');
        }
        if (p.visual.decorationDensity !== undefined && (!finiteNumber(p.visual.decorationDensity) || p.visual.decorationDensity < 0 || p.visual.decorationDensity > 1)) push(file, 'visual.decorationDensity', 'number from 0 to 1');
      }
    }
  }

  for (const s of collections.sectors) {
    const file = `js/content/planets/${s?.planet || 'unknown'}/sectors/${s?.id || 'unknown'}.js`;
    if (!isRecord(s)) {
      push(file, 'default', 'sector definition object');
      continue;
    }
    validateUniqueStringId(s, sectorIds, null, file);
    if (!planetIds.has(s.planet)) push(file, 'planet', `existing planet id (unknown "${s.planet}")`);
    if (!s.name || typeof s.name !== 'string') push(file, 'name', 'non-empty string');
    if (!Array.isArray(s.mapPos) || s.mapPos.length !== 2 || s.mapPos.some((v) => !finiteNumber(v) || v < 0 || v > 1)) push(file, 'mapPos', '[x, y] normalised to 0..1');
    if (!finiteNumber(s.startingCredits) || s.startingCredits < 0) push(file, 'startingCredits', 'finite number >= 0');
    if (s.researchReward !== undefined && (!finiteNumber(s.researchReward) || s.researchReward < 0)) push(file, 'researchReward', 'finite number >= 0');
    if (s.prepTime !== undefined && (!finiteNumber(s.prepTime) || s.prepTime < 0)) push(file, 'prepTime', 'finite number >= 0');
    if (!Array.isArray(s.grid) || s.grid.length < 4 || s.grid.some((row) => typeof row !== 'string')) {
      push(file, 'grid', 'array of row strings (height >= 4)');
      continue;
    }

    const rows = s.grid.length;
    const cols = s.grid[0].length;
    if (cols === 0) push(file, 'grid', 'row width > 0');
    for (let y = 0; y < rows; y++) {
      if (s.grid[y].length !== cols) push(file, `grid[${y}]`, `row length ${cols} (got ${s.grid[y].length})`);
      for (let x = 0; x < s.grid[y].length; x++) if (!VALID_TILES.has(s.grid[y][x])) push(file, `grid[${y}][${x}]`, `valid tile char, got "${s.grid[y][x]}"`);
    }

    const inBounds = (point) => Array.isArray(point) && point.length === 2 && Number.isInteger(point[0]) && Number.isInteger(point[1]) && point[0] >= 0 && point[0] < cols && point[1] >= 0 && point[1] < rows;
    if (!Array.isArray(s.spawns) || s.spawns.length === 0) push(file, 'spawns', 'non-empty spawn array');
    if (!Array.isArray(s.outposts) || s.outposts.length === 0) push(file, 'outposts', 'non-empty outpost array');
    if (!Array.isArray(s.paths) || s.paths.length === 0) push(file, 'paths', 'non-empty path array');

    const spawnIds = new Set();
    for (const sp of asArray(s.spawns)) {
      if (!sp?.id || typeof sp.id !== 'string') push(file, 'spawns.id', 'non-empty string');
      else if (spawnIds.has(sp.id)) push(file, 'spawns', `unique spawn id (duplicate "${sp.id}")`);
      else spawnIds.add(sp.id);
      if (!inBounds(sp?.pos)) push(file, `spawns.${sp?.id || 'unknown'}.pos`, `coordinates inside ${cols}x${rows} grid`);
    }

    const outpostIds = new Set();
    let hasCritical = false;
    for (const op of asArray(s.outposts)) {
      if (!op?.id || typeof op.id !== 'string') push(file, 'outposts.id', 'non-empty string');
      else if (outpostIds.has(op.id)) push(file, 'outposts', `unique outpost id (duplicate "${op.id}")`);
      else outpostIds.add(op.id);
      if (!inBounds(op?.pos)) push(file, `outposts.${op?.id || 'unknown'}.pos`, `coordinates inside ${cols}x${rows} grid`);
      if (!finiteNumber(op?.integrity) || op.integrity <= 0) push(file, `outposts.${op?.id || 'unknown'}.integrity`, 'finite number > 0');
      if (op?.incomeBonus !== undefined && (!finiteNumber(op.incomeBonus) || op.incomeBonus < 0)) push(file, `outposts.${op?.id || 'unknown'}.incomeBonus`, 'finite number >= 0');
      if (op?.critical === true) hasCritical = true;
    }
    if (!hasCritical) push(file, 'outposts', 'at least one outpost with critical: true');

    const pathIds = new Set();
    for (const p of asArray(s.paths)) {
      if (!p?.id || typeof p.id !== 'string') push(file, 'paths.id', 'non-empty string');
      else if (pathIds.has(p.id)) push(file, 'paths', `unique path id (duplicate "${p.id}")`);
      else pathIds.add(p.id);
      if (!spawnIds.has(p?.from)) push(file, `paths.${p?.id || 'unknown'}.from`, `existing spawn id (unknown "${p?.from}")`);
      if (!outpostIds.has(p?.to)) push(file, `paths.${p?.id || 'unknown'}.to`, `existing outpost id (unknown "${p?.to}")`);
      if (!Array.isArray(p?.waypoints) || p.waypoints.length < 2) {
        push(file, `paths.${p?.id || 'unknown'}.waypoints`, 'array of >= 2 [x, y] waypoints');
        continue;
      }
      for (let i = 0; i < p.waypoints.length; i++) {
        const point = p.waypoints[i];
        if (!inBounds(point)) push(file, `paths.${p.id}.waypoints[${i}]`, `point inside ${cols}x${rows} grid`);
      }
      if (!p.airOnly) {
        for (let i = 0; i < p.waypoints.length - 1; i++) {
          const a = p.waypoints[i];
          const b = p.waypoints[i + 1];
          if (!inBounds(a) || !inBounds(b)) continue;
          for (const [x, y] of sampleSegmentTiles(a, b)) {
            const tile = s.grid[y][x];
            if (['#', '~'].includes(tile)) push(file, `paths.${p.id}.segments[${i}].tile[${x},${y}]`, `walkable tile (got "${tile}")`);
          }
        }
      }
    }

    if (!Array.isArray(s.towers)) push(file, 'towers', 'array of tower ids');
    const availableTowers = [];
    for (const towerId of asArray(s.towers)) {
      if (!towerIds.has(towerId)) push(file, 'towers', `registered tower id (unknown "${towerId}")`);
      else availableTowers.push(towerMap.get(towerId));
    }
    for (const hazardId of asArray(s.hazards)) {
      const planet = collections.planets.find((p) => p?.id === s.planet);
      if (!planet?.hazards?.includes(hazardId) || !hazardIds.has(hazardId)) push(file, 'hazards', `hazard registered by planet "${s.planet}" (unknown "${hazardId}")`);
    }

    const canHitAir = availableTowers.some((t) => t?.targets?.includes('air'));
    const canDetectCloak = availableTowers.some((t) => asArray(t?.detects).includes('cloaked'));
    const canDetectBurrow = availableTowers.some((t) => asArray(t?.detects).includes('burrowed'));
    if (!Array.isArray(s.waves) || s.waves.length === 0) push(file, 'waves', 'non-empty wave array');
    else s.waves.forEach((wave, waveIndex) => {
      if (!isRecord(wave) || !Array.isArray(wave.groups) || wave.groups.length === 0) {
        push(file, `waves[${waveIndex}].groups`, 'non-empty group array');
        return;
      }
      if (wave.delay !== undefined && (!finiteNumber(wave.delay) || wave.delay < 0)) push(file, `waves[${waveIndex}].delay`, 'finite number >= 0');
      wave.groups.forEach((group, groupIndex) => {
        const groupPath = `waves[${waveIndex}].groups[${groupIndex}]`;
        if (!enemyIds.has(group?.enemy)) push(file, `${groupPath}.enemy`, `registered enemy id (unknown "${group?.enemy}")`);
        if (!Number.isInteger(group?.count) || group.count <= 0) push(file, `${groupPath}.count`, 'integer > 0');
        if (group?.interval !== undefined && (!finiteNumber(group.interval) || group.interval < 0.05)) push(file, `${groupPath}.interval`, 'finite number >= 0.05');
        if (group?.startDelay !== undefined && (!finiteNumber(group.startDelay) || group.startDelay < 0)) push(file, `${groupPath}.startDelay`, 'finite number >= 0');
        if (!pathIds.has(group?.path)) push(file, `${groupPath}.path`, `sector path id (unknown "${group?.path}")`);
        const enemy = enemyMap.get(group?.enemy);
        if (enemy?.layer === 'air' && !canHitAir) push(file, groupPath, `fair-counter rule: air enemy "${enemy.id}" requires an anti-air tower`);
        if (enemy?.traits?.includes('cloaked') && !canDetectCloak) push(file, groupPath, `fair-counter rule: cloaked enemy "${enemy.id}" requires cloak detection`);
        if (enemy?.traits?.includes('burrowed') && !canDetectBurrow) push(file, groupPath, `fair-counter rule: burrowed enemy "${enemy.id}" requires burrow detection`);
      });
    });
  }

  const techMap = new Map(collections.tech.filter((n) => isRecord(n)).map((n) => [n.id, n]));
  const visitPrerequisites = (id, stack, visited) => {
    if (stack.has(id)) return true;
    if (visited.has(id)) return false;
    const node = techMap.get(id);
    if (!node) return false;
    stack.add(id);
    for (const requiredId of asArray(node.requires)) {
      if (visitPrerequisites(requiredId, stack, visited)) return true;
    }
    stack.delete(id);
    visited.add(id);
    return false;
  };
  for (const node of collections.tech) {
    if (isRecord(node) && visitPrerequisites(node.id, new Set(), new Set())) {
      push('js/content/tech/index.js', `${node.id}.requires`, 'prerequisite graph with no cycles');
    }
  }

  const sectorMap = new Map(collections.sectors.filter((s) => isRecord(s)).map((s) => [s.id, s]));
  const visitSectorPrerequisites = (id, stack, visited) => {
    if (stack.has(id)) return true;
    if (visited.has(id)) return false;
    const sector = sectorMap.get(id);
    if (!sector) return false;
    stack.add(id);
    for (const requiredId of asArray(sector.requires)) {
      if (visitSectorPrerequisites(requiredId, stack, visited)) return true;
    }
    stack.delete(id);
    visited.add(id);
    return false;
  };
  for (const s of collections.sectors) {
    const file = `js/content/planets/${s?.planet || 'unknown'}/sectors/${s?.id || 'unknown'}.js`;
    if (s?.requires !== undefined && !Array.isArray(s.requires)) push(file, 'requires', 'array of sector ids');
    for (const requiredId of asArray(s?.requires)) {
      if (!sectorIds.has(requiredId)) push(file, 'requires', `existing sector id (unknown "${requiredId}")`);
      else if (requiredId === s.id) push(file, 'requires', 'different sector id (self-reference not allowed)');
    }
    if (isRecord(s) && visitSectorPrerequisites(s.id, new Set(), new Set())) {
      push(file, 'requires', 'prerequisite graph with no cycles');
    }
  }

  void VALID_DIFFICULTIES;
  return errors;
}
