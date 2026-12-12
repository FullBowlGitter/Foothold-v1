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

export function drawBevelledHullPlate(ctx, x, y, w, h, cut, fill, stroke = '#94a3b8') {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawRecessedVent(ctx, x, y, w, h, count = 3) {
  ctx.save();
  ctx.fillStyle = '#091117';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#274458';
  ctx.lineWidth = 0.8;
  for (let i = 1; i <= count; i++) {
    const px = x + (w * i) / (count + 1);
    ctx.beginPath();
    ctx.moveTo(px - 0.8, y + 1);
    ctx.lineTo(px - 0.8, y + h - 1);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGlowingLens(ctx, x, y, r, color, hotCore = true) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = r * 1.2;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  if (hotCore) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.25, Math.max(0.8, r * 0.28), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawSensorArc(ctx, cx, cy, r, angle, color, width = 1.5) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(cx, cy, r, angle - 0.58, angle + 0.58);
  ctx.stroke();
  ctx.restore();
}

export function drawTowerTierFrame(ctx, tower, accent) {
  const tier = Math.max(1, Math.min(5, Number(tower.tier) || 1));
  ctx.save();

  if (tier >= 2) {
    drawRecessedVent(ctx, -10, 12, 20, 4, 3);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-14, 10); ctx.lineTo(-14, 14); ctx.lineTo(-8, 16);
    ctx.moveTo(14, 10); ctx.lineTo(14, 14); ctx.lineTo(8, 16);
    ctx.stroke();
  }

  if (tier >= 3) {
    const branch = Number(tower.visual?.branchIndex ?? tower.specializationId ?? 0);
    const side = branch === 1 ? 1 : -1;
    drawBevelledHullPlate(ctx, side * 10 - (side > 0 ? 0 : 8), -8, 8, 16, 2, '#192d3c', '#dbeafe');
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(side * 12, -4); ctx.lineTo(side * 17, 0); ctx.lineTo(side * 12, 4);
    ctx.stroke();
  }

  if (tier >= 4) {
    ctx.strokeStyle = '#dbeafe';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-8, 8); ctx.quadraticCurveTo(-12, -9, -5, -16);
    ctx.moveTo(8, 8); ctx.quadraticCurveTo(12, -9, 5, -16);
    ctx.stroke();
    drawGlowingLens(ctx, -5, -15, 1.8, accent, false);
    drawGlowingLens(ctx, 5, -15, 1.8, accent, false);
  }

  if (tier >= 5) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-7, -17); ctx.lineTo(-3, -23); ctx.lineTo(0, -18); ctx.lineTo(3, -23); ctx.lineTo(7, -17);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawEnemyStateOverlay(ctx, def, enemy, reducedMotion = false) {
  const time = reducedMotion ? 0 : (enemy.age || 0);
  const traits = enemy?.traits || def?.traits || [];
  ctx.save();

  if (enemy.burrowed || traits.includes('burrowed')) {
    ctx.fillStyle = 'rgba(9,17,23,0.82)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.setLineDash([2, 2]);
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }

  if (enemy.cloaked) {
    ctx.strokeStyle = 'rgba(125,211,252,0.48)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.arc(0, 0, 14, time, time + Math.PI * 1.5); ctx.stroke();
    ctx.setLineDash([]);
  }

  if (traits.includes('regenerating')) {
    ctx.strokeStyle = '#a3e635';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-7, 9); ctx.lineTo(-3, 6); ctx.lineTo(0, 9); ctx.lineTo(4, 6); ctx.lineTo(8, 9);
    ctx.stroke();
  }

  if (traits.includes('boss') || traits.includes('sovereign')) {
    const pulse = reducedMotion ? 10 : 10 + Math.sin(time * 3) * 1.2;
    ctx.strokeStyle = enemy.phase >= 2 ? '#ff5c6c' : '#facc15';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, 14 + pulse * 0.15, 0, Math.PI * 2); ctx.stroke();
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
