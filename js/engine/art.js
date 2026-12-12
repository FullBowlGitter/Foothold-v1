// Shared Canvas primitives for content art. All functions are renderer-only and deterministic.

export function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function drawOutlinePolygon(ctx, points, fill, stroke = '#94a3b8', lineWidth = 1.5) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  points.forEach((point, i) => {
    if (i === 0) ctx.moveTo(point[0], point[1]);
    else ctx.lineTo(point[0], point[1]);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function drawGroundShadow(ctx, x, y, rx, ry, alpha = 0.35) {
  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawTowerTierFrame(ctx, tower, accent) {
  const tier = Math.max(1, Math.min(5, Number(tower.tier) || 1));
  if (tier < 2) return;

  ctx.save();
  ctx.translate(0, 0);
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = tier >= 4 ? 2 : 1.5;

  const radius = 14 + tier * 0.7;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  if (tier >= 3) {
    const branch = tower.visual?.branchIndex ?? tower.specializationId ?? 0;
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const active = branch === i;
      ctx.fillStyle = active ? accent : '#64748b';
      ctx.strokeStyle = '#dbeafe';
      ctx.beginPath();
      ctx.moveTo(side * 13, -13);
      ctx.lineTo(side * (17 + tier), -7);
      ctx.lineTo(side * (14 + tier * 0.5), 13);
      ctx.lineTo(side * 9, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  if (tier >= 4) {
    ctx.strokeStyle = '#dbeafe';
    ctx.beginPath();
    ctx.moveTo(-5, -15 - (tier - 3) * 2);
    ctx.lineTo(0, -19 - (tier - 3) * 2);
    ctx.lineTo(5, -15 - (tier - 3) * 2);
    ctx.stroke();
  }

  if (tier >= 5) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-8, -18);
    ctx.lineTo(0, -24);
    ctx.lineTo(8, -18);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function enemyFamily(def, enemy) {
  const traits = enemy?.traits || def?.traits || [];
  if (traits.includes('boss') || traits.includes('sovereign')) return 'boss';
  if (def?.layer === 'air') {
    return traits.includes('construct') || traits.includes('mechanical') ? 'mechanical-flyer' : 'organic-flyer';
  }
  if (traits.includes('vehicle') || traits.includes('construct') || traits.includes('mechanical')) return 'construct';
  if (traits.includes('swarm') || traits.includes('insect')) return 'insect';
  if (traits.includes('walker') || traits.includes('humanoid')) return 'walker';
  if (traits.includes('crawler') || traits.includes('beast')) return 'crawler';
  if (traits.includes('shield') || traits.includes('phase')) return 'shielded';
  return 'organic';
}

export function drawEnemyFamilyMarks(ctx, def, enemy, reducedMotion = false) {
  const family = enemyFamily(def, enemy);
  const time = reducedMotion ? 0 : (enemy.age || 0);
  ctx.save();
  ctx.rotate(enemy.angle || 0);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(226,232,240,0.78)';
  ctx.fillStyle = 'rgba(226,232,240,0.18)';

  if (family === 'insect') {
    const bob = reducedMotion ? 0 : Math.sin(time * 14) * 0.7;
    ctx.beginPath(); ctx.moveTo(-4, -4 + bob); ctx.lineTo(-11, -8); ctx.moveTo(-4, 4 - bob); ctx.lineTo(-11, 8); ctx.stroke();
  } else if (family === 'crawler') {
    ctx.beginPath(); ctx.moveTo(-8, 7); ctx.lineTo(-12, 11); ctx.moveTo(4, 7); ctx.lineTo(7, 11); ctx.stroke();
  } else if (family === 'construct' || family === 'walker') {
    ctx.strokeRect(-9, -9, 18, 18);
  } else if (family === 'organic-flyer' || family === 'mechanical-flyer') {
    ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(-12, -8); ctx.lineTo(-8, 0); ctx.lineTo(-12, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (family === 'shielded') {
    ctx.beginPath(); ctx.arc(0, 0, 11, -0.8, 0.8); ctx.stroke();
  } else if (family === 'boss') {
    ctx.strokeStyle = enemy.phase >= 2 ? '#ff5c6c' : '#facc15';
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

const PLANET_MOTIFS = {
  'keplers-rest': 'jungle', cinder: 'ash', hoarfrost: 'ice', sirocco: 'dune',
  gloam: 'glass', pelagos: 'reef', mycelia: 'fungus', ferrum: 'industrial',
  aeolus: 'cloud', aethelgard: 'crystal',
};

export function drawPlanetTerrainKit(ctx, grid, palette, rng, planetId) {
  const motif = PLANET_MOTIFS[planetId];
  if (!motif) return;
  const cols = grid[0]?.length || 0;
  const rows = grid.length;

  for (let i = 0, count = Math.min(32, cols * rows / 6); i < count; i++) {
    const x = rng.range(0, cols);
    const y = rng.range(0, rows);
    ctx.save();
    ctx.translate(x, y);

    if (motif === 'jungle') {
      ctx.strokeStyle = 'rgba(155,229,100,0.12)'; ctx.lineWidth = 0.035;
      ctx.beginPath(); ctx.moveTo(-0.15, 0.15); ctx.quadraticCurveTo(0, -0.12, 0.16, 0.12); ctx.stroke();
    } else if (motif === 'ash') {
      ctx.fillStyle = 'rgba(250,204,21,0.12)'; ctx.beginPath(); ctx.arc(0, 0, rng.range(0.025, 0.07), 0, Math.PI * 2); ctx.fill();
    } else if (motif === 'ice') {
      ctx.strokeStyle = 'rgba(125,211,252,0.20)'; ctx.lineWidth = 0.025;
      ctx.beginPath(); ctx.moveTo(-0.12, -0.12); ctx.lineTo(0.12, 0.12); ctx.moveTo(0.12, -0.12); ctx.lineTo(-0.12, 0.12); ctx.stroke();
    } else if (motif === 'dune') {
      ctx.strokeStyle = 'rgba(250,204,21,0.10)'; ctx.lineWidth = 0.03;
      ctx.beginPath(); ctx.arc(0, 0, 0.18, 0.2, 2.6); ctx.stroke();
    } else if (motif === 'glass' || motif === 'crystal') {
      ctx.fillStyle = 'rgba(226,232,240,0.10)'; ctx.beginPath(); ctx.moveTo(-0.06, 0.12); ctx.lineTo(0, -0.14); ctx.lineTo(0.08, 0.12); ctx.closePath(); ctx.fill();
    } else if (motif === 'reef') {
      ctx.strokeStyle = 'rgba(56,217,245,0.16)'; ctx.lineWidth = 0.03;
      ctx.beginPath(); ctx.moveTo(-0.12, 0.12); ctx.lineTo(-0.12, -0.08); ctx.lineTo(0, 0.04); ctx.lineTo(0.12, -0.12); ctx.stroke();
    } else if (motif === 'fungus') {
      ctx.fillStyle = 'rgba(192,132,252,0.13)'; ctx.beginPath(); ctx.arc(0, 0, 0.12, Math.PI, 0); ctx.fill();
    } else if (motif === 'industrial') {
      ctx.fillStyle = 'rgba(226,232,240,0.10)'; ctx.fillRect(-0.12, -0.12, 0.24, 0.24);
    } else if (motif === 'cloud') {
      ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.ellipse(0, 0, 0.18, 0.07, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}
