import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

import { buildRegistry, manifest } from '../js/content/index.js';
import { loadSave, migrateSave, SAVE_KEY, UnsupportedSaveVersionError, writeSave, exportSaveString } from '../js/engine/storage.js';
import { WaveManager } from '../js/game/waves.js';
import { World } from '../js/game/world.js';
import { sampleSegmentTiles } from '../js/game/pathing.js';
import { applyStatus, getMarkedResistDelta } from '../js/game/status.js';
import { SpatialHash } from '../js/game/entities.js';
import { canTowerAffect, canTowerTarget, isEnemyVisible } from '../js/game/combat.js';
import { traitBehaviours } from '../js/game/behaviours/index.js';
import { AudioEngine } from '../js/engine/audio.js';
import { isDefinitionUnlocked, isPlanetUnlocked } from '../js/game/unlocks.js';
import { validateContent } from '../js/game/validator.js';
import { loadTursoSave, normaliseTursoUrl, testTursoConnection, writeTursoSave } from '../js/engine/turso.js';
import { enemyFamily, drawTowerTierFrame, drawTowerDirectArt, drawEnemyDirectArt } from '../js/engine/art.js';
import { drawSectorGridPreview } from '../js/ui/campaignmap.js';

test('save migration sanitizes imported progress and settings', () => {
  const save = migrateSave({
    version: 1,
    researchData: '<img src=x onerror=alert(1)>',
    unlockedTech: ['colony-logistics', 'future-tech', '<script>'],
    sectors: {
      'keplers-rest-1': { stars: 99, bestScore: '<img src=x onerror=alert(1)>', bestDifficulty: 'invalid' },
      'future-sector-2': { stars: 2, bestScore: 125, bestDifficulty: 'veteran' },
      '../../index': { stars: 3, bestScore: 999 },
    },
    settings: { difficulty: 'invalid', sound: 'false', colorblind: true },
  });

  assert.equal(save.version, 5);
  assert.equal(save.researchData, 0);
  assert.equal(save.lastPlanetId, 'keplers-rest');
  assert.equal(save.lastSectorId, 'keplers-rest-1');
  assert.deepEqual(save.unlockedTech, ['colony-logistics', 'future-tech']);
  assert.deepEqual(save.sectors, {
    'keplers-rest-1': { stars: 3, bestScore: 0, bestDifficulty: 'pioneer' },
    'future-sector-2': { stars: 2, bestScore: 125, bestDifficulty: 'veteran' },
  });
  assert.equal(save.settings.sound, true);
  assert.equal(save.settings.tutorials, true);
  assert.equal(save.settings.colorblind, true);
  assert.equal(save.settings.tursoEnabled, false);
  assert.equal(save.settings.tursoUrl, '');
  assert.equal(Object.prototype.hasOwnProperty.call(save.settings, 'tursoToken'), false);
  assert.throws(() => migrateSave({ version: 6, researchData: 999 }), /newer than/);
});

test('future saves remain untouched by an older build', () => {
  const raw = JSON.stringify({ version: 6, researchData: 999, marker: 'keep-me' });
  const storage = {
    value: raw,
    getItem(key) { return key === SAVE_KEY ? this.value : null; },
    setItem(key, value) { if (key === SAVE_KEY) this.value = value; },
  };

  assert.throws(() => loadSave(storage), UnsupportedSaveVersionError);
  assert.equal(writeSave({ version: 2, researchData: 0 }, storage), false);
  assert.equal(storage.value, raw);
});

test('secondary effects keep hazard rules without tower-origin range', () => {
  const tower = {
    targets: ['ground'], detects: [], cx: 0, cy: 0,
    effectiveRange: 3, stats: {},
  };
  const enemy = {
    alive: true, layer: 'ground', x: 4, y: 0, cloaked: false,
    burrowed: false, statuses: new Map(),
  };
  const world = { hazards: { canTarget: () => true }, isDetectedAt: () => false };
  assert.equal(canTowerTarget(tower, enemy, world), false);
  assert.equal(canTowerAffect(tower, enemy, world), true);
  world.hazards.canTarget = () => false;
  assert.equal(canTowerAffect(tower, enemy, world), false);
});

test('content validation rejects runtime-breaking schema omissions', () => {
  const towers = manifest.towers.map((tower) => ({ ...tower }));
  const sectors = manifest.sectors.map((sector) => ({ ...sector }));
  towers[0] = { ...towers[0], targets: ['invalid'], attack: { ...towers[0].attack, type: 'invalid' } };
  sectors[0] = { ...sectors[0], startingCredits: undefined, mapPos: undefined };

  const { errors } = buildRegistry({ ...manifest, towers, sectors });
  assert(errors.some(({ field }) => field === 'startingCredits'));
  assert(errors.some(({ field }) => field === 'mapPos'));
  assert(errors.some(({ field }) => field === 'targets'));
  assert(errors.some(({ field }) => field === 'attack.type'));

  const malformed = buildRegistry({ ...manifest, towers: {} });
  assert.equal(malformed.ok, false);
  assert(malformed.errors.some(({ field }) => field === 'towers'));
  assert.equal(malformed.registry.towers.size, 0);
  const malformedItem = buildRegistry({ ...manifest, towers: [null], planets: [null] });
  assert.equal(malformedItem.ok, false);
  assert.equal(malformedItem.registry.towers.size, 0);

  for (const field of ['spawns', 'outposts', 'paths', 'towers', 'hazards', 'waves']) {
    const malformedSector = { ...manifest.sectors[0], [field]: {} };
    assert.doesNotThrow(() => buildRegistry({ ...manifest, sectors: [malformedSector] }));
  }
  const malformedRequires = manifest.tech.map((node, index) => index === 0 ? { ...node, requires: {} } : node);
  assert.doesNotThrow(() => buildRegistry({ ...manifest, tech: malformedRequires }));

  const invalidId = { ...manifest.tech[0], id: 'future_tech' };
  const invalidIdResult = buildRegistry({ ...manifest, tech: [invalidId] });
  assert.equal(invalidIdResult.ok, false);
  assert(invalidIdResult.errors.some(({ field }) => field === 'id'));
});

test('Turso settings normalise database URLs and use the HTTP pipeline', async () => {
  assert.equal(normaliseTursoUrl('libsql://example.turso.io'), 'https://example.turso.io/v2/pipeline');
  assert.equal(normaliseTursoUrl('https://example.turso.io/v2/pipeline'), 'https://example.turso.io/v2/pipeline');
  assert.throws(() => normaliseTursoUrl('http://example.turso.io'), /https:\/\/ or libsql:/);

  const originalFetch = globalThis.fetch;
  let auth = '';
  let calls = 0;
  const requestBodies = [];
  globalThis.fetch = async (url, options) => {
    calls++;
    auth = options.headers.Authorization;
    requestBodies.push(JSON.parse(options.body));
    return new Response(JSON.stringify({ results: [{ type: 'ok', response: { type: 'execute', result: { rows: [] } } }] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  try {
    assert.equal(await testTursoConnection('libsql://example.turso.io', 'secret'), true);
    assert.equal(calls, 1);
    assert.equal(auth, 'Bearer secret');

    const cloudSave = migrateSave({ version: 4, settings: { tursoEnabled: true, tursoUrl: 'libsql://private', tursoToken: 'secret-token' } });
    assert.equal(await writeTursoSave('libsql://example.turso.io', 'secret', cloudSave), true);
    assert.equal(await loadTursoSave('libsql://example.turso.io', 'secret'), null);
    const serialisedRequests = JSON.stringify(requestBodies);
    assert(!serialisedRequests.includes('secret-token'));
    assert(!serialisedRequests.includes('libsql://private'));
  } finally {
    globalThis.fetch = originalFetch;
  }

  const migrated = migrateSave({ version: 2, settings: { tursoEnabled: true, tursoUrl: 'libsql://old', tursoToken: 'token' } });
  assert.equal(migrated.version, 5);
  assert.equal(migrated.settings.tursoEnabled, false);
  assert.equal(migrated.settings.tursoUrl, '');

  const exported = exportSaveString({
    ...migrated,
    settings: { ...migrated.settings, tursoEnabled: true, tursoUrl: 'libsql://private', tursoToken: 'secret-token' },
  });
  assert(!exported.includes('secret-token'));
  assert(!exported.includes('libsql://private'));
});

test('early calls are restricted to prep and natural clear rewards remain intact', () => {
  const waves = new WaveManager({
    waves: [{ groups: [{ enemy: 'a', count: 1 }] }, { groups: [{ enemy: 'a', count: 1 }] }],
    paths: [{ id: 'main' }],
    prepTime: 10,
  });
  waves.currentWaveIndex = 0;
  waves.state = 'prep';
  waves.countdown = 10;
  const events = [];
  let credits = 0;
  const world = {
    economy: { addCredits(amount) { credits += amount; } },
    outposts: [{ integrity: 10, incomeBonus: 3 }],
    getAliveEnemyCount: () => 0,
    emit(event, payload) { events.push({ event, payload }); },
    spawnEnemy() {},
  };

  waves.callNextWave(world);
  waves.update(0.01, world);

  assert.equal(waves.currentWaveIndex, 1);
  assert.equal(events.filter(({ event }) => event === 'wave:cleared').length, 0);
  assert.equal(credits, 5);

  waves.currentWaveIndex = 0;
  waves.state = 'clearing';
  waves.activeGroups = [];
  const creditsBeforeBlockedCall = credits;
  world.getAliveEnemyCount = () => 1;
  assert.equal(waves.canCallEarly(world), false);
  assert.equal(waves.callNextWave(world), 0);
  assert.equal(waves.currentWaveIndex, 0);
  assert.equal(credits, creditsBeforeBlockedCall);
});

test('next wave countdown starts when the final enemy is spawned', () => {
  const waves = new WaveManager({
    prepTime: 10,
    waves: [
      { groups: [{ enemy: 'a', count: 1, interval: 1 }] },
      { delay: 8, groups: [{ enemy: 'a', count: 1, interval: 1 }] },
    ],
    paths: [{ id: 'main' }],
  }, { waitBetweenWaves: false });
  let alive = 1;
  const world = {
    economy: { addCredits() {}, credits: 0 },
    outposts: [],
    getAliveEnemyCount: () => alive,
    emit() {},
    spawnEnemy() {},
  };

  waves.countdown = 0;
  waves.update(0.01, world);
  waves.update(1, world);
  assert.equal(waves.state, 'clearing');
  assert.equal(waves.countdown, 8);

  alive = 0;
  waves.update(0.01, world);
  assert.equal(waves.state, 'prep');
  assert(waves.countdown > 0 && waves.countdown < 8);
});

test('next wave starts automatically when clearing countdown expires', () => {
  const waves = new WaveManager({
    prepTime: 10,
    waves: [
      { groups: [{ enemy: 'a', count: 1, interval: 1 }] },
      { delay: 8, groups: [{ enemy: 'a', count: 1, interval: 1 }] },
    ],
    paths: [{ id: 'main' }],
  }, { waitBetweenWaves: false });
  waves.currentWaveIndex = 0;
  waves.state = 'clearing';
  waves.countdown = 0.01;
  const liveEnemies = 1;
  let clearEvents = 0;
  let started = 0;
  const world = {
    economy: { addCredits() {}, credits: 0 },
    outposts: [],
    getAliveEnemyCount: () => liveEnemies,
    emit(event) {
      if (event === 'wave:cleared') clearEvents++;
      if (event === 'wave:start') started++;
    },
    spawnEnemy() {},
  };

  waves.update(0.02, world);

  assert.equal(waves.state, 'spawning');
  assert.equal(waves.currentWaveIndex, 1);
  assert.equal(clearEvents, 1);
  assert.equal(started, 1);
  assert.equal(liveEnemies, 1, 'existing enemies need not reach zero before the timer expires');
});

test('status death skips later update hooks and still runs death handling', () => {
  const { registry } = buildRegistry();
  const sector = registry.sectors.get('keplers-rest-5');
  const planet = registry.planets.get('keplers-rest');
  assert(sector && planet);
  const world = new World({ sector, planet, registry, seed: 'status-death-regression' });
  const enemy = world.spawnEnemy('mire-colossus', sector.paths[0].id, 0, 1);
  assert(enemy);
  enemy.hp = 1;
  enemy.shield = 0;
  applyStatus(enemy, 'burn', { duration: 1, dps: 2 });
  enemy.statuses.get('burn').tickAccum = 0.5;

  let updates = 0;
  let deaths = 0;
  const originalTraitUpdate = traitBehaviours.regenerating.onUpdate;
  traitBehaviours.regenerating.onUpdate = () => { updates++; };
  enemy.def = {
    ...enemy.def,
    hooks: {
      ...enemy.def.hooks,
      onUpdate() { updates++; },
      onDeath() { deaths++; },
    },
  };

  try {
    world.step(0.01);
  } finally {
    traitBehaviours.regenerating.onUpdate = originalTraitUpdate;
  }

  assert.equal(updates, 0);
  assert.equal(deaths, 1);
});

test('death inside a trait skips later traits and custom updates', () => {
  const { registry } = buildRegistry();
  const sector = registry.sectors.get('keplers-rest-5');
  const planet = registry.planets.get('keplers-rest');
  assert(sector && planet);
  const world = new World({ sector, planet, registry, seed: 'trait-death-regression' });
  const enemy = world.spawnEnemy('mire-colossus', sector.paths[0].id, 0, 1);
  assert(enemy);
  const originalBossUpdate = traitBehaviours.boss.onUpdate;
  const originalRegeneratingUpdate = traitBehaviours.regenerating.onUpdate;
  let laterUpdates = 0;
  traitBehaviours.boss.onUpdate = (target) => { target.alive = false; };
  traitBehaviours.regenerating.onUpdate = () => { laterUpdates++; };
  enemy.def = { ...enemy.def, hooks: { ...enemy.def.hooks, onUpdate() { laterUpdates++; } } };

  try {
    world.step(0.01);
  } finally {
    traitBehaviours.boss.onUpdate = originalBossUpdate;
    traitBehaviours.regenerating.onUpdate = originalRegeneratingUpdate;
  }

  assert.equal(laterUpdates, 0);
});

test('tower unlock checks and tech effects use registered definitions', () => {
  const { registry } = buildRegistry();
  const tower = { unlock: 'future-tech' };
  assert.equal(isDefinitionUnlocked(tower, new Set(['future-tech'])), true);
  assert.equal(isDefinitionUnlocked(tower, new Set()), false);
  assert.equal(isPlanetUnlocked(registry.planets.get('cinder'), new Set()), false);
  assert.equal(isPlanetUnlocked(registry.planets.get('cinder'), new Set(['cinder-transit'])), true);
  assert.equal(registry.towers.size, 17);
  assert.equal(registry.planets.size, 10);
  assert.equal(registry.sectors.size, 51);

  const sector = registry.sectors.get('keplers-rest-1');
  const planet = registry.planets.get('keplers-rest');
  assert(sector && planet);
  const world = new World({
    sector,
    planet,
    registry,
    unlockedTech: ['colony-logistics', 'kinetic-overclock'],
  });
  assert.equal(world.techBonuses.startingCreditsFlat, 35);
  assert.equal(world.techBonuses.kineticExplosiveDamageMult, 1.1);

  registry.tech.set('future-tech', {
    id: 'future-tech',
    effects: { futureDamageMult: 1.2, futureCostFlat: 3 },
  });
  const extendedWorld = new World({ sector, planet, registry, unlockedTech: ['future-tech'] });
  assert.equal(extendedWorld.techBonuses.futureDamageMult, 1.2);
  assert.equal(extendedWorld.techBonuses.futureCostFlat, 3);

  const lockedTower = { ...registry.towers.get('pulse-turret'), id: 'locked-tower', unlock: 'future-tech' };
  registry.towers.set(lockedTower.id, lockedTower);
  assert.equal(world.canPlaceTower(lockedTower, 1, 1), false);
  assert.equal(extendedWorld.canPlaceTower(lockedTower, 1, 1), true);
});

test('burrowed visibility is shared by targeting, rendering, and inspection', () => {
  const enemy = {
    alive: true,
    layer: 'ground',
    x: 2,
    y: 3,
    cloaked: false,
    burrowed: true,
    statuses: new Map(),
  };
  let detected = false;
  const world = { isDetectedAt: () => detected, hazards: null };
  const tower = { targets: ['ground'], detects: [] };
  assert.equal(isEnemyVisible(enemy, world), false);
  assert.equal(canTowerAffect(tower, enemy, world), false);
  detected = true;
  assert.equal(isEnemyVisible(enemy, world), true);
  assert.equal(canTowerAffect(tower, enemy, world), true);
  detected = false;
  assert.equal(isEnemyVisible(enemy, world, ['burrowed']), true);
});

test('thermal and toxic firing events have synthesised audio', () => {
  const audio = new AudioEngine();
  audio.ctx = { currentTime: 0, state: 'running' };
  const tones = [];
  audio._tone = (...args) => tones.push(args);
  audio._lastPlayed.set('shoot:thermal', -Infinity);
  audio._lastPlayed.set('shoot:toxic', -Infinity);
  audio.play('shoot:thermal');
  audio.play('shoot:toxic');
  assert.equal(tones.length, 2);
});

test('content validation verifies splitter and boss spawn dependencies', () => {
  const splitter = manifest.enemies.find((enemy) => enemy.traits?.includes('splitter'));
  const enemies = [
    ...manifest.enemies.filter((enemy) => enemy.id !== splitter.id),
    { ...splitter, splitInto: 'missing-child', splitCount: 0, spawnIds: ['missing-boss-child'] },
  ];
  const { errors } = buildRegistry({ ...manifest, enemies });
  assert(errors.some(({ field, expected }) => field === 'splitInto' && expected.includes('missing-child')));
  assert(errors.some(({ field }) => field === 'splitCount'));
  assert(errors.some(({ field, expected }) => field === 'spawnIds' && expected.includes('missing-boss-child')));
});

test('every sector and active hazard executes in a local world', () => {
  const { registry } = buildRegistry();
  assert.equal(registry.sectors.size, 51);
  for (const sector of registry.sectors.values()) {
    const planet = registry.planets.get(sector.planet);
    assert(planet, sector.id);
    const world = new World({ sector, planet, registry, seed: `hazard:${sector.id}` });
    assert.doesNotThrow(() => world.step(0.01), sector.id);
    for (const hazard of world.hazards.active) {
      hazard.state.timer = 0;
      assert.doesNotThrow(() => hazard.def.onUpdate(hazard, 0.01, world._api), `${sector.id}/${hazard.id}`);
    }
  }
});

test('all boss hooks and splitter death behaviour execute declarative spawns', () => {
  const { registry } = buildRegistry();
  for (const boss of registry.enemies.values()) {
    if (!boss.traits.includes('boss')) continue;
    const sector = [...registry.sectors.values()].find((candidate) =>
      candidate.waves.some((wave) => wave.groups.some((group) => group.enemy === boss.id)));
    assert(sector, boss.id);
    const planet = registry.planets.get(sector.planet);
    const world = new World({ sector, planet, registry, seed: `boss:${boss.id}` });
    const enemy = world.spawnEnemy(boss.id, sector.paths[0].id, 0, 1);
    assert(enemy, boss.id);
    enemy.def.hooks?.onSpawn?.(enemy, world._api);
    enemy.hp = enemy.maxHp * 0.49;
    for (const key of ['spawnTimer', 'broodTimer', 'fractureTimer']) enemy.state[key] = 0;
    assert.doesNotThrow(() => enemy.def.hooks?.onUpdate?.(enemy, 0.1, world._api), boss.id);
    enemy.alive = false;
    assert.doesNotThrow(() => traitBehaviours.splitter.onDeath(enemy, world._api), `${boss.id}/splitter`);
  }
});

test('new tower definitions execute through simulation', () => {
  const { registry } = buildRegistry();
  const sector = registry.sectors.get('keplers-rest-1');
  const planet = registry.planets.get(sector.planet);
  const newTowerIds = ['flame-projector', 'railgun-spire', 'seismic-pulser', 'sensor-mast', 'toxin-sprayer'];
  for (const towerId of newTowerIds) {
    const world = new World({ sector, planet, registry, seed: `tower:${towerId}` });
    world.economy.credits = 10000;
    let tower = null;
    for (let y = 0; y < world.rows && !tower; y++) {
      for (let x = 0; x < world.cols && !tower; x++) {
        if (world.canPlaceTower(registry.towers.get(towerId), x, y)) tower = world.placeTower(towerId, x, y);
      }
    }
    assert(tower, towerId);
    const enemy = world.spawnEnemy('thornback', sector.paths[0].id, 0, 1);
    assert(enemy, towerId);
    enemy.x = tower.cx;
    enemy.y = tower.cy;
    enemy.prevX = enemy.x;
    enemy.prevY = enemy.y;
    tower.effectiveRange = 10;
    assert.doesNotThrow(() => world.step(0.01), towerId);
  }
});

const sectorRouteCases = manifest.sectors.map((sector) => ({
  id: sector.id,
  check() {
    const blockedTiles = [];
    for (const path of sector.paths) {
      if (path.airOnly) continue;
      for (let index = 0; index < path.waypoints.length - 1; index++) {
        const a = path.waypoints[index];
        const b = path.waypoints[index + 1];
        for (const [x, y] of sampleSegmentTiles(a, b)) {
          const tile = sector.grid[y][x];
          if (tile === '#' || tile === '~') blockedTiles.push(`${path.id}:${index}:${x},${y}:${tile}`);
        }
      }
    }
    return blockedTiles;
  },
}));

for (const sectorCase of sectorRouteCases) {
  test(`ground routes avoid blocked tiles: ${sectorCase.id}`, () => {
    assert.deepEqual(sectorCase.check(), []);
  });
}

test('validator rejects blocked tiles between valid ground-route waypoints', () => {
  const sector = {
    ...manifest.sectors[0],
    id: 'sampled-segment-regression',
    grid: ['....', '.#..', '....', '....'],
    spawns: [{ id: 'start', pos: [0, 0] }],
    outposts: [{ id: 'finish', pos: [3, 0], integrity: 10, critical: true }],
    paths: [{ id: 'main', from: 'start', to: 'finish', waypoints: [[0, 0], [2, 2]] }],
    waves: [{ groups: [{ enemy: 'skitterling', count: 1, path: 'main' }] }],
  };

  const result = buildRegistry({ ...manifest, sectors: [sector] });
  assert(result.errors.some(({ field, expected }) => field.includes('segments[0]') && expected.includes('walkable tile')));
});

test('Act II boss sector completes deterministic headless regression under 1 second', () => {
  const { registry } = buildRegistry();
  const sector = registry.sectors.get('aethelgard-6');
  const planet = registry.planets.get('aethelgard');
  assert(sector && planet);

  const run = () => {
    const world = new World({ sector, planet, registry, seed: 'act-ii-boss-regression', waitBetweenWaves: false, unlockedTech: ['outer-relay-jump','solar-flare-unlock','magneto-pulse-unlock','anti-air-telemetry','prism-harmonics'] });
    for (let y = 0; y < world.rows && world.towers.length < 12; y++) {
      for (let x = 0; x < world.cols && world.towers.length < 12; x++) {
        if (world.canPlaceTower(registry.towers.get('prism-focuser'), x, y)) world.placeTower('prism-focuser', x, y);
      }
    }
    for (let i = 0; i < 12000 && world.status === 'playing'; i++) world.step(1 / 60);
    return { status: world.status, enemiesKilled: world.enemiesKilled, score: world.score };
  };

  const started = performance.now();
  const first = run();
  const elapsed = performance.now() - started;
  const second = run();
  assert(['won', 'lost'].includes(first.status));
  assert.deepEqual(first, second);
  assert(elapsed < 1000, `Act II boss regression took ${elapsed.toFixed(1)} ms`);
});

test('upgrade content requires the complete tier 2 through tier 5 schema', () => {
  const malformed = {
    ...manifest,
    towers: manifest.towers.map((entry) => entry.id === 'pulse-turret'
      ? {
          ...entry,
          upgrades: {
            ...entry.upgrades,
            tier4: [{ name: 'Invalid', cost: 100, stats: { damage: 12 } }],
            extraTier: { name: 'Invalid', cost: 100, stats: { damage: 12 } },
          },
        }
      : entry),
  };
  const result = validateContent(malformed);
  assert(result.some((error) => error.field === 'upgrades.tier4'));
  assert(result.some((error) => error.field === 'upgrades.extraTier'));

  const missing = {
    ...manifest,
    towers: manifest.towers.map((entry) => {
      if (entry.id !== 'pulse-turret') return entry;
      const upgrades = { ...entry.upgrades };
      delete upgrades.tier5;
      return { ...entry, upgrades };
    }),
  };
  assert(validateContent(missing).some((error) => error.field === 'upgrades.tier5'));
});

test('tower upgrades progress through tier 5 with two-branch choices', () => {
  const { registry } = buildRegistry();
  const sector = registry.sectors.get('keplers-rest-1');
  const planet = registry.planets.get('keplers-rest');
  assert(sector && planet);
  const world = new World({ sector, planet, registry, seed: 'tier-five-regression' });

  let tower = null;
  world.economy.addCredits(5000);
  for (let y = 0; y < world.rows && !tower; y++) {
    for (let x = 0; x < world.cols && !tower; x++) {
      tower = world.placeTower('pulse-turret', x, y);
    }
  }
  assert(tower);

  assert.equal(world.getUpgradeOptions(tower).length, 1);
  assert.equal(world.upgradeTower(tower, 0), true);
  assert.equal(tower.tier, 2);

  const tier3 = world.getUpgradeOptions(tower);
  assert.equal(tier3.length, 2);
  assert.equal(world.upgradeTower(tower, 0), true);
  assert.equal(tower.tier, 3);
  assert.equal(tower.specializationName, 'Twin Pulse');
  const twinStats = { ...tower.stats };

  const tier4 = world.getUpgradeOptions(tower);
  assert.equal(tier4.length, 2);
  assert.equal(world.upgradeTower(tower, 1), true);
  assert.equal(tower.tier, 4);
  assert.equal(tower.specializationName, 'Twin Pulse');
  for (const field of ['damage', 'range', 'rate', 'auraRadius', 'incomeAmount']) {
    if (typeof twinStats[field] === 'number') {
      assert(tower.stats[field] >= twinStats[field], `${field} regressed at Tier 4`);
    }
  }

  const tier5 = world.getUpgradeOptions(tower);
  assert.equal(tier5.length, 2);
  const tier4Stats = { ...tower.stats };
  assert.equal(world.upgradeTower(tower, 0), true);
  assert.equal(tower.tier, 5);
  assert.equal(tower.specializationName, 'Twin Pulse');
  for (const field of ['damage', 'range', 'rate', 'auraRadius', 'incomeAmount']) {
    if (typeof tier4Stats[field] === 'number') {
      assert(tower.stats[field] >= tier4Stats[field], `${field} regressed at Tier 5`);
    }
  }
  assert.equal(world.getUpgradeOptions(tower).length, 0);
});

test('visual rollout coverage includes every tower, enemy, and planet', () => {
  const { ok, registry } = buildRegistry();
  assert.equal(ok, true);
  assert.equal(registry.manifest.towers.length, 17);
  assert.equal(registry.manifest.enemies.length, 37);
  assert.equal(registry.manifest.planets.length, 10);
  for (const planet of registry.manifest.planets) {
    assert.ok(planet.visual?.motif, `planet ${planet.id} has terrain visual motif`);
  }
});

test('every sector has detailed chart-grid inputs', () => {
  const { ok, registry } = buildRegistry();
  assert.equal(ok, true);
  for (const sector of registry.manifest.sectors) {
    assert.ok(Array.isArray(sector.grid) && sector.grid.length >= 6, `sector ${sector.id} has terrain grid`);
    assert.ok(sector.mapPos?.length === 2, `sector ${sector.id} has map position`);
    assert.ok(Array.isArray(sector.spawns) && sector.spawns.length > 0, `sector ${sector.id} has spawn marker`);
    assert.ok(Array.isArray(sector.outposts) && sector.outposts.length > 0, `sector ${sector.id} has outpost marker`);
  }
  assert.equal(typeof drawSectorGridPreview, 'function');
});

test('every tower and enemy source invokes direct graphical art', () => {
  const towerFiles = readdirSync(new URL('../js/content/towers/', import.meta.url));
  const enemyFiles = readdirSync(new URL('../js/content/enemies/', import.meta.url));
  for (const file of towerFiles.filter((name) => name.endsWith('.js'))) {
    const source = readFileSync(new URL(`../js/content/towers/${file}`, import.meta.url), 'utf8');
    assert.match(source, /drawTowerDirectArt\s*\(/, `tower ${file} invokes direct art`);
  }
  for (const file of enemyFiles.filter((name) => name.endsWith('.js'))) {
    const source = readFileSync(new URL(`../js/content/enemies/${file}`, import.meta.url), 'utf8');
    assert.match(source, /drawEnemyDirectArt\s*\(/, `enemy ${file} invokes direct art`);
  }
  assert.equal(typeof drawTowerDirectArt, 'function');
  assert.equal(typeof drawEnemyDirectArt, 'function');
});

test('visual upgrade state and shared art helpers', () => {
  const { registry } = buildRegistry();
  const sector = registry.sectors.get('keplers-rest-1');
  const planet = registry.planets.get('keplers-rest');
  const world = new World({ sector, planet, registry, seed: 'visual-state' });
  world.economy.credits = 1000;
  const tower = world.placeTower('pulse-turret', 1, 1);
  assert.ok(tower);
  assert.equal(tower.visual.tier, 1);
  assert.equal(world.upgradeTower(tower, 0), true);
  assert.equal(tower.visual.tier, 2);
  assert.equal(world.upgradeTower(tower, 1), true);
  assert.equal(tower.visual.tier, 3);
  assert.equal(tower.visual.branchIndex, 1);
  assert.equal(tower.specializationName, tower.visual.branchKey);
  assert.equal(enemyFamily({ traits: ['swarm'] }, { traits: ['swarm'] }), 'insect');
  assert.equal(enemyFamily({ layer: 'air', traits: ['mechanical'] }, { traits: ['mechanical'] }), 'mechanical-flyer');
  assert.equal(typeof drawTowerTierFrame, 'function');
});

test('spatial hash remove prevents duplicate teleport queries', () => {
  const hash = new SpatialHash(2);
  const enemy = { x: 3, y: 3, alive: true };
  hash.insert(enemy);
  assert.equal(hash.remove(enemy), true);
  assert.deepEqual(hash.queryCircle(3, 3, 1), []);
});

test('late combat tech effects and critical integrity flat bonus apply', () => {
  const { registry } = buildRegistry();
  const sector = registry.sectors.get('keplers-rest-5');
  const planet = registry.planets.get('keplers-rest');
  const world = new World({ sector, planet, registry, seed: 'late-tech-effects', unlockedTech: ['thermal-toxic-catalysts', 'meridian-aegis'] });
  const critical = world.outposts.find((op) => op.critical);
  assert.ok(critical);
  assert.equal(world.techBonuses.burnDurationMult, 1.25);
  assert.equal(world.techBonuses.corrodeDurationMult, 1.25);
  assert.ok(critical.integrity > critical.maxIntegrity - 5);
});

test('damage feedback creates readable floating damage and shield-break text', () => {
  const { registry } = buildRegistry();
  const sector = registry.sectors.get('keplers-rest-1');
  const planet = registry.planets.get('keplers-rest');
  const world = new World({ sector, planet, registry, seed: 'damage-feedback' });
  const enemy = world.spawnEnemy(registry.manifest.enemies[0].id, sector.paths[0].id, 0, 1);
  enemy.shield = 10;
  enemy.maxShield = 10;
  world.applyDamage(enemy, 12, 'energy', { source: null });
  const text = world.floatingTexts.active.map((ft) => ft.text);
  assert.ok(text.includes('SHIELD BREAK'));
  assert.ok(text.some((value) => /^\d+$/.test(value)));
});

test('slow stacking uses strongest effective strength and marked resistance override', () => {
  const target = { alive: true, statusResist: {}, statuses: new Map(), traits: [], state: {}, def: { layer: 'ground' } };
  const freshTarget = { alive: true, statusResist: {}, statuses: new Map(), traits: [], state: {}, def: { layer: 'ground' } };
  applyStatus(freshTarget, 'slow', { strength: 0.45 }, new Map([['slow', { stacking: 'strongest', speedSlow: 0.35, defaultDuration: 2 }]]));
  assert.equal(freshTarget.statuses.get('slow').speedSlow, 0.45);
  applyStatus(target, 'slow', { strength: 0.35 }, new Map([['slow', { stacking: 'strongest', speedSlow: 0.35, defaultDuration: 2 }]]));
  applyStatus(target, 'slow', { strength: 0.45 }, new Map([['slow', { stacking: 'strongest', speedSlow: 0.45, defaultDuration: 2 }]]));
  assert.equal(target.statuses.get('slow').speedSlow, 0.45);
  target.statuses.set('marked', { remaining: 1 });
  assert.equal(getMarkedResistDelta(target, -0.20), 0.35);
});
