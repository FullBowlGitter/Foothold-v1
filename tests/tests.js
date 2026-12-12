// tests/tests.js
// Minimal ~30-line assertion helper + unit tests + headless 10-wave simulation runner.

import { buildRegistry, manifest } from '../js/content/index.js';
import { validateContent } from '../js/game/validator.js';
import { resolveDamage } from '../js/game/combat.js';
import { applyStatus, getSpeedMultiplier, getCorrodeModifiers } from '../js/game/status.js';
import { WaveManager } from '../js/game/waves.js';
import { traitBehaviours } from '../js/game/behaviours/traits.js';
import { CURRENT_SCHEMA_VERSION, migrateSave, exportSaveString, importSaveString } from '../js/engine/storage.js';
import { World } from '../js/game/world.js';
import { enemyFamily, drawTowerTierFrame, drawBevelledHullPlate, drawRecessedVent, drawGlowingLens, drawSensorArc, drawEnemyStateOverlay } from '../js/engine/art.js';

const results = [];
function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'Assertion failed');
}
function assertEqual(actual, expected, msg) {
  if (actual !== expected) throw new Error(`${msg || 'Not equal'}: expected ${expected}, got ${actual}`);
}
function assertNear(actual, expected, eps = 0.01, msg) {
  if (Math.abs(actual - expected) > eps) throw new Error(`${msg || 'Not near'}: expected ~${expected}, got ${actual}`);
}
/** @template T @param {T|null|undefined} value @param {string} [message] @returns {T} */
function assertPresent(value, message = 'Required value is missing') {
  if (value === null || value === undefined) throw new Error(message);
  return value;
}
function test(name, fn) {
  try {
    fn();
    results.push({ name, pass: true });
  } catch (err) {
    results.push({ name, pass: false, error: err.message });
  }
}

// 1. Damage resolution tests (Section 4.5)
test('Damage: resist, weakness, armour, piercing, and 20% floor', () => {
  const enemy = { hp: 100, shield: 0, armour: 3, resist: { kinetic: 0.2, thermal: -0.3, cryo: 1.0 }, statuses: new Map() };
  // Kinetic 10 -> afterResist 8 -> afterArmour 5
  assertNear(resolveDamage(10, 'kinetic', enemy).hpDamage, 5.0, 0.001, 'kinetic vs armour');
  // Piercing skips armour -> 8
  assertNear(resolveDamage(10, 'kinetic', enemy, { piercing: true }).hpDamage, 8.0, 0.001, 'piercing');
  // Thermal weakness (-0.3): 10 * 1.3 - 3 = 10
  assertNear(resolveDamage(10, 'thermal', enemy).hpDamage, 10.0, 0.001, 'thermal weakness');
  // 20% floor: raw 4 kinetic -> 4*0.8 - 3 = 0.2, floor is 4*0.2 = 0.8
  assertNear(resolveDamage(4, 'kinetic', enemy).hpDamage, 0.8, 0.001, '20% floor');
  // Full immunity (1.0) deals 0
  const imm = resolveDamage(50, 'cryo', enemy);
  assertEqual(imm.hpDamage, 0, 'immunity damage');
  assertEqual(imm.immune, true, 'immunity flag');
});

test('Damage: shields absorb damage first with own resist table', () => {
  const enemy = { hp: 100, shield: 50, armour: 0, resist: {}, shieldResist: { kinetic: 0.5 }, statuses: new Map() };
  // 40 raw kinetic vs 50% shield resist = 20 shield dmg, 0 hp dmg
  const hit1 = resolveDamage(40, 'kinetic', enemy);
  assertNear(hit1.shieldDamage, 20, 0.01, 'shield absorb');
  assertNear(hit1.hpDamage, 0, 0.01, 'no bleed through');
});

// 2. Status stacking tests (Section 4.6)
test('Status stacking: slow strongest wins, corrode stacks to cap, boss shortens stun', () => {
  const target = { alive: true, traits: [], statusResist: {}, statuses: new Map() };
  applyStatus(target, 'slow', { strength: 0.4, duration: 3 });
  applyStatus(target, 'slow', { strength: 0.25, duration: 5 }); // weaker must not overwrite
  assertNear(getSpeedMultiplier(target), 0.6, 0.001, 'strongest slow wins');

  for (let i = 0; i < 8; i++) applyStatus(target, 'corrode', { duration: 4, maxStacks: 5 });
  assertEqual(target.statuses.get('corrode').stacks, 5, 'corrode cap at 5');
  assert(getCorrodeModifiers(target).armourDelta > 0, 'corrode lowers armour');

  const boss = { alive: true, traits: ['boss'], statusResist: {}, statuses: new Map() };
  applyStatus(boss, 'stun', { duration: 2.0 });
  assertNear(boss.statuses.get('stun').remaining, 0.7, 0.01, 'boss shortens stun');
});

// 3. Wave scheduling & early-call bonus
test('Waves: countdown and early-call bonus calculation', () => {
  const { registry } = buildRegistry();
  const sector = assertPresent(registry.sectors.get('keplers-rest-1'));
  const wm = new WaveManager(sector, { waitBetweenWaves: false });
  wm.currentWaveIndex = 0;
  wm.state = 'prep';
  wm.countdown = 12;
  assertEqual(wm.getEarlyBonus(), 6, '12s * 0.5 earlyBonusRate = 6');
});

test('Waves: clearing requires natural reward finalization before next wave', () => {
  const { registry } = buildRegistry();
  const sector = assertPresent(registry.sectors.get('keplers-rest-1'));
  const planet = assertPresent(registry.planets.get('keplers-rest'));
  const world = new World({ sector, planet, registry, seed: 'early-clear-regression' });
  world.waves.currentWaveIndex = 0;
  world.waves.state = 'clearing';
  world.waves.countdown = 16;
  world.getAliveEnemyCount = () => 1;
  const before = world.economy.credits;
  const expectedBonus = 20 + world.outposts.reduce((sum, op) => sum + (op.integrity > 0 ? op.incomeBonus : 0), 0);
  let clearEvents = 0;
  world.bus.on('wave:cleared', () => { clearEvents++; });

  assertEqual(world.waves.canCallEarly(world), false, 'clearing state cannot call early');
  world.waves.update(0.01, world);

  assertEqual(clearEvents, 0, 'clearing reward waits for final enemy/normal update');
  assertEqual(world.waves.currentWaveIndex, 0, 'next wave cannot advance from clearing');
  void before;
  void expectedBonus;
});

test('Runtime: status death skips enemy update hooks and preserves death handling', () => {
  const { registry } = buildRegistry();
  const sector = assertPresent(registry.sectors.get('keplers-rest-5'));
  const planet = assertPresent(registry.planets.get('keplers-rest'));
  const world = new World({ sector, planet, registry, seed: 'status-death-regression' });
  const enemy = assertPresent(world.spawnEnemy('mire-colossus', sector.paths[0].id, 0, 1));
  enemy.hp = 1;
  enemy.shield = 0;
  applyStatus(enemy, 'burn', { duration: 1, dps: 2 });
  enemy.statuses.get('burn').tickAccum = 0.5;

  let traitUpdates = 0;
  let hookUpdates = 0;
  let deaths = 0;
  const originalTraitUpdate = traitBehaviours.regenerating.onUpdate;
  traitBehaviours.regenerating.onUpdate = () => { traitUpdates++; };
  enemy.def = {
    ...enemy.def,
    hooks: {
      ...enemy.def.hooks,
      onUpdate() { hookUpdates++; },
      onDeath() { deaths++; },
    },
  };

  try {
    world.step(0.01);
  } finally {
    traitBehaviours.regenerating.onUpdate = originalTraitUpdate;
  }

  assertEqual(traitUpdates, 0, 'trait updates skipped after status death');
  assertEqual(hookUpdates, 0, 'enemy hook updates skipped after status death');
  assertEqual(deaths, 1, 'death hook runs once');
  assertEqual(world.enemiesKilled, 1, 'one-time death handling still runs');
  assertEqual(world.enemies.length, 0, 'dead enemy removed');
});

// 4. Visual metadata and upgrade state
test('Visual: tower upgrade state persists branch/upgrade identity', () => {
  const { registry } = buildRegistry();
  const sector = assertPresent(registry.sectors.get('keplers-rest-1'));
  const planet = assertPresent(registry.planets.get('keplers-rest'));
  const world = new World({ sector, planet, registry, seed: 'visual-state' });
  world.economy.credits = 1000;
  const tower = assertPresent(world.placeTower('pulse-turret', 1, 1));
  assertPresent(tower, 'tower placed');
  assertEqual(tower.visual.tier, 1, 'initial visual tier');
  assert(world.upgradeTower(tower, 0), 'tier 2 upgrade');
  assertEqual(tower.visual.tier, 2, 'tier 2 visual persisted');
  assert(world.upgradeTower(tower, 1), 'tier 3 branch upgrade');
  assertEqual(tower.visual.branchIndex, 1, 'tier 3 branch persisted');
  assertEqual(tower.specializationName, tower.visual.branchKey, 'branch key matches runtime name');
  assert(world.upgradeTower(tower, 0), 'tier 4 upgrade');
  assertEqual(tower.visual.tier, 4, 'tier 4 visual persisted');
  assert(world.upgradeTower(tower, 1), 'tier 5 upgrade');
  assertEqual(tower.visual.tier, 5, 'tier 5 visual persisted');
});

test('Visual: every ability has a distinct expeditionary visual treatment', () => {
  const { registry } = buildRegistry();
  for (const ability of registry.manifest.abilities) {
    assertPresent(ability.visual, `${ability.id} visual metadata`);
    assertPresent(ability.visual.motif, `${ability.id} visual motif`);
    assertPresent(ability.visual.color, `${ability.id} visual color`);
  }
});

test('Visual: every planet has expeditionary visual metadata', () => {
  const { registry } = buildRegistry();
  for (const planet of registry.manifest.planets) {
    const visual = planet.visual;
    assertPresent(visual, `${planet.id} visual metadata`);
    assertPresent(visual.motif, `${planet.id} motif`);
  }
});

test('Visual: shared enemy family and tower tier helpers are available', () => {
  assertEqual(enemyFamily({ traits: ['swarm'] }, { traits: ['swarm'] }), 'insect', 'swarm family');
  assertEqual(enemyFamily({ layer: 'air', traits: ['mechanical'] }, { traits: ['mechanical'] }), 'mechanical-flyer', 'air construct family');
  assertEqual(typeof drawTowerTierFrame, 'function', 'tower tier renderer exported');
  assertEqual(typeof drawBevelledHullPlate, 'function', 'bevelled hull helper exported');
  assertEqual(typeof drawRecessedVent, 'function', 'recessed vent helper exported');
  assertEqual(typeof drawGlowingLens, 'function', 'glowing lens helper exported');
  assertEqual(typeof drawSensorArc, 'function', 'sensor arc helper exported');
  assertEqual(typeof drawEnemyStateOverlay, 'function', 'enemy state overlay helper exported');
});

// 5. Save migration & export/import
test('Save: v0 migration and export/import round-trip', () => {
  const migrated = migrateSave({ version: 0, rd: 45, unlockedTech: ['colony-logistics'], sectors: { 'keplers-rest-1': { stars: 3, bestScore: 1200 } } });
  assertEqual(migrated.version, CURRENT_SCHEMA_VERSION, 'migrated to current schema');
  assertEqual(migrated.researchData, 45, 'rd migrated');
  const text = exportSaveString(migrated);
  const restored = importSaveString(text);
  assertEqual(restored.researchData, 45, 'round-trip rd');
  assertEqual(restored.sectors['keplers-rest-1'].stars, 3, 'round-trip stars');
});

// 5. Content validation (live registry + deliberate mistakes)
test('Validator: live content manifest passes with zero errors', () => {
  const { ok, errors } = buildRegistry();
  assert(ok, `Expected 0 errors, got: ${errors.map((e) => e.field + ':' + e.expected).join('; ')}`);
});

test('Validator: catches deliberate bad tower, missing ref, and fair-counter violation', () => {
  const broken = {
    ...manifest,
    towers: [...manifest.towers, { id: 'bad-tower', name: '', cost: -10, targets: ['ground'], stats: { damageType: 'invalid' }, attack: {}, draw: null }],
    sectors: [
      {
        id: 'bad-sector',
        planet: 'nonexistent-planet',
        name: 'Broken',
        grid: ['....', '.##.', '....', '....'],
        spawns: [{ id: 's1', pos: [0, 0] }],
        outposts: [{ id: 'o1', pos: [3, 0], integrity: 10, critical: true }],
        paths: [{ id: 'p1', from: 's1', to: 'o1', waypoints: [[0, 0], [1, 1], [3, 0]] }], // [1,1] is blocked '#'
        startingCredits: 100,
        towers: ['mortar-battery'], // ground-only!
        waves: [{ groups: [{ enemy: 'spore-drifter', count: 3, interval: 1, path: 'p1' }] }], // air enemy without anti-air!
      },
    ],
  };
  const errs = validateContent(broken);
  assert(errs.some((e) => e.file.includes('bad-tower') && e.field === 'cost'), 'caught negative tower cost');
  assert(errs.some((e) => e.file.includes('bad-sector') && e.expected.includes('walkable tile')), 'caught waypoint on blocked tile');
  assert(errs.some((e) => e.file.includes('bad-sector') && e.expected.includes('fair-counter rule')), 'caught fair-counter violation');
});

// 6. Headless 10-wave simulation runner (Acceptance criterion: completes in < 1 second)
let balanceReport = '';
test('Headless sim: 10-wave Mire Heart run completes in under 1 second', () => {
  const { registry } = buildRegistry();
  const sector = assertPresent(registry.sectors.get('keplers-rest-5'));
  const planet = assertPresent(registry.planets.get('keplers-rest'));
  const world = new World({
    sector,
    planet,
    registry,
    difficulty: 'pioneer',
    unlockedTech: ['colony-logistics', 'kinetic-overclock'],
    seed: 'balance-check-1',
  });
  world.economy.credits = 2000;

  // Scripted initial build
  world.placeTower('pulse-turret', 5, 2);
  world.placeTower('mortar-battery', 9, 4);
  world.placeTower('cryo-emitter', 7, 4);

  const t0 = performance.now();
  const dt = 1 / 60;
  let steps = 0;
  const maxSteps = 60 * 600; // up to 10 sim minutes

  while (world.status === 'playing' && steps < maxSteps) {
    // Call waves immediately for fast headless simulation & spend credits greedily
    if (world.waves.state === 'prep') {
      world.waves.callNextWave(world);
    }
    if (steps % 90 === 0) {
      if (world.economy.canAfford(110) && world.towers.length < 24) {
        const spots = [
          ['flak-array', 11, 2], ['arc-coil', 7, 7], ['pulse-turret', 13, 4],
          ['flak-array', 15, 2], ['mortar-battery', 10, 7], ['arc-coil', 13, 7],
          ['pulse-turret', 15, 6], ['cryo-emitter', 12, 4],
          ['railgun-spire', 10, 3], ['toxin-sprayer', 8, 6], ['cryo-emitter', 12, 6],
          ['flame-projector', 6, 5], ['mortar-battery', 14, 3], ['pulse-turret', 9, 8],
          ['arc-coil', 12, 8], ['flak-array', 14, 5], ['cryo-emitter', 10, 5],
          ['railgun-spire', 13, 2], ['toxin-sprayer', 11, 7], ['mortar-battery', 8, 3],
        ];
        for (const [id, x, y] of spots) {
          if (world.towers.length >= 24) break;
          world.placeTower(id, x, y);
        }
      } else {
        for (const t of world.towers) {
          const opts = world.getUpgradeOptions(t);
          if (opts.length && world.economy.canAfford(opts[0].cost)) {
            world.upgradeTower(t, 0);
          }
        }
      }
    }
    world.step(dt);
    steps++;
  }

  const elapsedMs = performance.now() - t0;
  balanceReport = [
    `Sector: ${sector.name} (${sector.waves.length} waves)`,
    `Outcome: ${world.status.toUpperCase()}`,
    `Sim time: ${world.time.toFixed(1)}s (${steps} fixed ticks)`,
    `Real elapsed: ${elapsedMs.toFixed(1)} ms`,
    `Enemies killed: ${world.enemiesKilled}`,
    `Outpost integrity: ${world.getCriticalIntegrity()}/${world.getMaxCriticalIntegrity()}`,
    `Towers built: ${world.towers.length} | Final credits: ${world.economy.credits}`,
  ].join('\n');

  assert(elapsedMs < 1000, `Expected < 1000ms, took ${elapsedMs.toFixed(1)}ms`);
  assertEqual(world.status, 'won', 'Mire Heart balance scenario should win');
  assertEqual(world.waves.currentWaveIndex, 9, 'Mire Heart should complete all 10 waves');
  assert(world.enemiesKilled > 150, `Expected >150 kills, got ${world.enemiesKilled}`);
});

// Render results
const passed = results.filter((r) => r.pass).length;
const sumEl = assertPresent(document.getElementById('summary'));
sumEl.textContent = `${passed} / ${results.length} tests passed`;
sumEl.className = `summary ${passed === results.length ? 'pass' : 'fail'}`;

const listEl = assertPresent(document.getElementById('results'));
for (const r of results) {
  const li = document.createElement('li');
  li.className = r.pass ? 'pass' : 'fail';
  li.textContent = r.pass ? `✓ ${r.name}` : `✗ ${r.name} — ${r.error}`;
  listEl.appendChild(li);
}
assertPresent(document.getElementById('balance-out')).textContent = balanceReport;
