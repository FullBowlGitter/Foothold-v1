import { buildRegistry } from '../js/content/index.js';
import { drawTowerTierFrame, drawEnemyFamilyMarks, drawEnemyStateOverlay } from '../js/engine/art.js';
import { getDamageColor } from '../js/engine/renderer.js';

const { registry } = buildRegistry();
const towerGrid = document.querySelector('#towers');
const enemyGrid = document.querySelector('#enemies');
if (!towerGrid || !enemyGrid) throw new Error('Visual gallery mounts are missing');

function makeCanvas(title) {
  const card = document.createElement('article');
  card.className = 'card';
  const heading = document.createElement('h3');
  heading.textContent = title;
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  card.append(heading, canvas);
  return { card, canvas };
}

for (const def of registry.manifest.towers) {
  for (const tier of [1, 2, 3, 4, 5]) {
    for (const branchIndex of (tier >= 3 ? [0, 1] : [null])) {
      const label = branchIndex === null ? `T${tier}` : `T${tier} / Branch ${branchIndex + 1}`;
      const { card, canvas } = makeCanvas(`${def.name} — ${label}`);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Visual gallery canvas context unavailable');
      ctx.clearRect(0, 0, 160, 160);
      ctx.save();
      ctx.translate(80, 80);
      ctx.scale(2.8, 2.8);
      const tower = {
        tier,
        visual: { tier, branchIndex, branchKey: branchIndex === null ? null : `Branch ${branchIndex + 1}`, upgradeKey: null },
        specializationId: branchIndex,
        angle: -Math.PI / 4,
        flash: 0,
        disabledTimer: 0,
        stats: def.stats,
      };
      def.draw(ctx, tower, 0);
      drawTowerTierFrame(ctx, tower, getDamageColor(def.stats.damageType, false));
      ctx.restore();
      towerGrid.append(card);
    }
  }
}

for (const def of registry.manifest.enemies) {
  const states = ['normal', 'damaged', 'shielded', 'cloaked', 'burrowed', 'boss'];
  for (const state of states) {
    const { card, canvas } = makeCanvas(`${def.name} — ${state}`);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Visual gallery canvas context unavailable');
    ctx.clearRect(0, 0, 160, 160);
    ctx.save();
    ctx.translate(80, 80);
    ctx.scale(2.8, 2.8);
    const enemy = {
      age: 0,
      angle: 0,
      layer: def.layer,
      traits: state === 'boss' ? [...(def.traits || []), 'boss'] : (def.traits || []),
      statuses: new Map(state === 'shielded' ? [['slow', {}]] : []),
      shield: state === 'shielded' ? 10 : 0,
      cloaked: state === 'cloaked',
      burrowed: state === 'burrowed',
      hitFlash: state === 'damaged' ? 1 : 0,
      phase: 2,
      hp: state === 'damaged' ? 20 : 100,
      maxHp: 100,
    };
    def.draw(ctx, enemy, 0);
    drawEnemyFamilyMarks(ctx, def, enemy, true);
    drawEnemyStateOverlay(ctx, def, enemy, true);
    ctx.restore();
    enemyGrid.append(card);
  }
}
