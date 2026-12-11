// tests/tests.js
// Minimal ~30-line assertion helper + unit tests + headless 10-wave simulation runner.

import { buildRegistry, manifest } from '../js/content/index.js';
import { validateContent } from '../js/game/validator.js';
import { resolveDamage } from '../js/game/combat.js';
import { applyStatus, getSpeedMultiplier, getCorrodeModifiers } from '../js/game/status.js';
import { WaveManager } from '../js/game/waves.js';
import { migrateSave, exportSaveString, importSaveString } from '../js/engine/storage.js';
import { World } from '../js/game/world.js';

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
  const sector = registry.sectors.get('keplers-rest-1');
  const wm = new WaveManager(sector, { waitBetweenWaves: false });
  wm.currentWaveIndex = 0;
  wm.state = 'prep';
  wm.countdown = 12;
  assertEqual(wm.getEarlyBonus(), 6, '12s * 0.5 earlyBonusRate = 6');
});

// 4. Save migration & export/import
test('Save: v0 migration and export/import round-trip', () => {
  const migrated = migrateSave({ version: 0, rd: 45, unlockedTech: ['colony-logistics'], sectors: { 'keplers-rest-1': { stars: 3, bestScore: 1200 } } });
  assertEqual(migrated.version, 1, 'migrated to v1');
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
  const sector = registry.sectors.get('keplers-rest-5');
  const planet = registry.planets.get('keplers-rest');
  const world = new World({
    sector,
    planet,
    registry,
    difficulty: 'pioneer',
    unlockedTech: ['colony-logistics', 'kinetic-overclock'],
    seed: 'balance-check-1',
  });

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
      if (world.economy.canAfford(110) && world.towers.length < 14) {
        const spots = [
          ['flak-array', 11, 2],
          ['arc-coil', 7, 7],
          ['pulse-turret', 13, 4],
          ['flak-array', 15, 2],
          ['mortar-battery', 10, 7],
          ['arc-coil', 13, 7],
          ['pulse-turret', 15, 6],
          ['cryo-emitter', 12, 4],
        ];
        for (const [id, x, y] of spots) {
          if (world.placeTower(id, x, y)) break;
        }
      } else {
        for (const t of world.towers) {
          const opts = world.getUpgradeOptions(t);
          if (opts.length && world.economy.canAfford(opts[0].cost)) {
            world.upgradeTower(t, 0);
            break;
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
  ].join('
');

  assert(elapsedMs < 1000, `Expected < 1000ms, took ${elapsedMs.toFixed(1)}ms`);
  assert(world.status === 'won' || world.status === 'lost', 'Simulation must reach a terminal state');
});

// Render results
const passed = results.filter((r) => r.pass).length;
const sumEl = document.getElementById('summary');
sumEl.textContent = `${passed} / ${results.length} tests passed`;
sumEl.className = `summary ${passed === results.length ? 'pass' : 'fail'}`;

const listEl = document.getElementById('results');
for (const r of results) {
  const li = document.createElement('li');
  li.className = r.pass ? 'pass' : 'fail';
  li.textContent = r.pass ? `✓ ${r.name}` : `✗ ${r.name} — ${r.error}`;
  listEl.appendChild(li);
}
document.getElementById('balance-out').textContent = balanceReport;
