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

export function drawTowerDirectArt(ctx, tower, time = 0, accent = '#38d9f5') {
  const tier = Math.max(1, Math.min(5, Number(tower.tier) || 1));
  const branch = Number(tower.visual?.branchIndex ?? tower.specializationId ?? 0);
  const flash = tower.flash > 0;
  const pulse = time === 0 ? 0 : Math.sin(time * 5.5);
  ctx.save();

  ctx.strokeStyle = 'rgba(234,244,248,0.22)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-16, -11); ctx.lineTo(-12, -15); ctx.lineTo(-7, -13);
  ctx.moveTo(16, -11); ctx.lineTo(12, -15); ctx.lineTo(7, -13);
  ctx.stroke();

  ctx.fillStyle = '#091117';
  ctx.beginPath(); ctx.arc(-12, 12, 2.1, 0, Math.PI * 2); ctx.arc(12, 12, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.beginPath(); ctx.moveTo(-12, 10); ctx.lineTo(-12, 14); ctx.moveTo(12, 10); ctx.lineTo(12, 14); ctx.stroke();

  if (tier >= 2) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-14, 6); ctx.lineTo(-18, 9); ctx.moveTo(14, 6); ctx.lineTo(18, 9); ctx.stroke();
  }

  if (tier >= 3) {
    const side = branch === 1 ? 1 : -1;
    ctx.fillStyle = flash ? '#ffffff' : '#274458';
    ctx.strokeStyle = accent;
    ctx.beginPath();
    ctx.moveTo(side * 13, -5); ctx.lineTo(side * 20, -8); ctx.lineTo(side * 22, -2); ctx.lineTo(side * 19, 5); ctx.lineTo(side * 13, 3); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  if (tier >= 4) {
    ctx.strokeStyle = '#dbeafe';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(-7, -12); ctx.quadraticCurveTo(-14, -18, -5, -20); ctx.moveTo(7, -12); ctx.quadraticCurveTo(14, -18, 5, -20); ctx.stroke();
  }

  if (tier >= 5) {
    ctx.save();
    ctx.rotate(time * 0.75);
    ctx.setLineDash([2.5, 2]);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(0, 0, 20.5 + pulse * 0.35, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  } else if (tier >= 2) {
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.38 + (pulse + 1) * 0.16;
    ctx.beginPath(); ctx.arc(0, -15, 1.5, 0, Math.PI * 2); ctx.fill();
  }

  ctx.restore();
}

export function drawEnemyDirectArt(ctx, enemy, time = 0) {
  const traits = enemy?.traits || [];
  const boss = traits.includes('boss') || traits.includes('sovereign');
  const insect = traits.includes('swarm') || traits.includes('insect');
  const crawler = traits.includes('crawler') || traits.includes('beast');
  const flyer = enemy.layer === 'air';
  const pulse = time === 0 ? 0 : Math.sin(time * 6);
  ctx.save();

  ctx.strokeStyle = boss ? '#facc15' : 'rgba(226,232,240,0.72)';
  ctx.lineWidth = boss ? 1.8 : 1;
  if (insect) {
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(-5, side * 5); ctx.lineTo(-11, side * 9); ctx.lineTo(-14, side * 7); ctx.moveTo(4, side * 5); ctx.lineTo(10, side * 10); ctx.lineTo(13, side * 8); ctx.stroke();
    }
  } else if (crawler) {
    ctx.fillStyle = 'rgba(39,68,88,0.26)';
    ctx.beginPath(); ctx.ellipse(0, 8, boss ? 15 : 10, boss ? 5 : 3.5, 0, 0, Math.PI * 2); ctx.fill();
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(-7, side * 4); ctx.lineTo(-13, side * 11); ctx.lineTo(-10, side * 14); ctx.moveTo(6, side * 4); ctx.lineTo(12, side * 11); ctx.lineTo(9, side * 14); ctx.stroke();
    }
  } else if (flyer) {
    ctx.fillStyle = 'rgba(56,217,245,0.10)';
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(side * 11, -9 - pulse, side * 17, -3); ctx.quadraticCurveTo(side * 12, 5, side * 6, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else {
    ctx.strokeRect(-10, -9, 20, 18);
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.moveTo(0, -9); ctx.lineTo(0, 9); ctx.stroke();
  }

  ctx.fillStyle = enemy.hitFlash > 0 ? '#ffffff' : (boss ? '#facc15' : '#38d9f5');
  ctx.beginPath(); ctx.arc(boss ? 6 : 4, 0, boss ? 2.8 : 1.6 + pulse * 0.08, 0, Math.PI * 2); ctx.fill();

  if (enemy.shield > 0) {
    ctx.strokeStyle = '#56b4e9';
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.arc(0, 0, boss ? 21 : 14, time * 0.25, time * 0.25 + Math.PI * 1.7); ctx.stroke();
    ctx.setLineDash([]);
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

export function drawTowerTierFrame(ctx, tower, accent, time = 0) {
  const tier = Math.max(1, Math.min(5, Number(tower.tier) || 1));
  const idle = time === 0 ? 0 : Math.sin(time * 2.4) * 0.8;
  ctx.save();

  ctx.fillStyle = '#091117';
  ctx.fillRect(-15, 12, 30, 3);
  ctx.fillStyle = '#274458';
  ctx.fillRect(-13, 13, 26, 1.2);
  ctx.strokeStyle = '#dbeafe';
  ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(-11, 10); ctx.lineTo(-11, 15); ctx.moveTo(11, 10); ctx.lineTo(11, 15); ctx.stroke();
  drawGlowingLens(ctx, -11, 12.8, 1.2, tower.flash > 0 ? '#ffffff' : accent, false);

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
    ctx.save();
    ctx.rotate(time * 0.65);
    ctx.setLineDash([3, 2]);
    ctx.beginPath(); ctx.arc(0, 0, 19 + idle * 0.12, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();
}

export function drawEnemyStateOverlay(ctx, def, enemy, reducedMotion = false) {
  const time = reducedMotion ? 0 : (enemy.age || 0);
  const traits = enemy?.traits || def?.traits || [];
  const pulse = reducedMotion ? 0 : Math.sin(time * 5) * 1.2;
  ctx.save();

  if (enemy.burrowed || traits.includes('burrowed')) {
    ctx.fillStyle = 'rgba(9,17,23,0.88)';
    ctx.beginPath(); ctx.ellipse(0, 8, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 2]);
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#dbeafe';
    ctx.beginPath(); ctx.moveTo(-8, 10); ctx.quadraticCurveTo(-12, 2, -8, -3); ctx.moveTo(8, 10); ctx.quadraticCurveTo(12, 2, 8, -3); ctx.stroke();
  }

  if (enemy.cloaked) {
    ctx.strokeStyle = 'rgba(125,211,252,0.58)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.arc(0, 0, 14 + pulse * 0.18, time * 0.7, time * 0.7 + Math.PI * 1.5); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(234,244,248,0.12)';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
  }

  if (enemy.hitFlash > 0) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -10); ctx.lineTo(-6, -13); ctx.moveTo(10, -10); ctx.lineTo(13, -6); ctx.moveTo(-10, 10); ctx.lineTo(-6, 13);
    ctx.stroke();
  }

  if (traits.includes('regenerating')) {
    ctx.strokeStyle = '#a3e635';
    ctx.fillStyle = 'rgba(163,230,53,0.12)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, 11, 5 + pulse * 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-3, 11); ctx.lineTo(3, 11); ctx.moveTo(0, 8); ctx.lineTo(0, 14); ctx.stroke();
  }

  if (traits.includes('boss') || traits.includes('sovereign')) {
    const phase = enemy.phase >= 2 ? '#ff5c6c' : '#facc15';
    ctx.strokeStyle = phase;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, 0, 14 + pulse * 0.45, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([5, 3]);
    ctx.beginPath(); ctx.arc(0, 0, 18 + pulse * 0.2, time * 0.35, time * 0.35 + Math.PI * 1.4); ctx.stroke();
    ctx.setLineDash([]);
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
  const pulse = reducedMotion ? 0 : Math.sin(time * 7) * 0.8;
  ctx.save();
  ctx.rotate(enemy.angle || 0);
  ctx.lineWidth = 1;

  if (family === 'insect') {
    ctx.strokeStyle = 'rgba(217,249,157,0.88)';
    ctx.fillStyle = 'rgba(155,229,100,0.16)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-2, side * 3);
      ctx.quadraticCurveTo(-10, side * (9 + pulse), -13, side * 5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(3, side * 4);
      ctx.quadraticCurveTo(-2, side * (12 - pulse), -6, side * 10);
      ctx.stroke();
    }
    ctx.strokeRect(-7, -5, 14, 10);
    ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.stroke();
  } else if (family === 'crawler') {
    ctx.strokeStyle = 'rgba(226,232,240,0.82)';
    ctx.fillStyle = 'rgba(100,116,139,0.28)';
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(-7, side * 5); ctx.lineTo(-13, side * 9); ctx.lineTo(-10, side * 13); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(5, side * 6); ctx.lineTo(11, side * 11); ctx.lineTo(8, side * 14); ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-3, -7); ctx.lineTo(-1, 7); ctx.moveTo(4, -6); ctx.lineTo(3, 6); ctx.stroke();
  } else if (family === 'construct' || family === 'walker') {
    ctx.strokeStyle = 'rgba(125,211,252,0.78)';
    ctx.fillStyle = 'rgba(39,68,88,0.68)';
    ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(9, -9); ctx.lineTo(12, -4); ctx.lineTo(12, 9); ctx.lineTo(-12, 9); ctx.lineTo(-12, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#eaf4f8';
    ctx.beginPath(); ctx.moveTo(-8, -5); ctx.lineTo(8, -5); ctx.moveTo(-8, 5); ctx.lineTo(8, 5); ctx.stroke();
    ctx.fillStyle = '#38d9f5';
    ctx.beginPath(); ctx.arc(0, -9, 2.2 + pulse * 0.12, 0, Math.PI * 2); ctx.fill();
  } else if (family === 'organic-flyer' || family === 'mechanical-flyer') {
    ctx.strokeStyle = 'rgba(226,232,240,0.82)';
    ctx.fillStyle = 'rgba(56,217,245,0.12)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(side * 9, -10 + pulse, side * 16, -7); ctx.quadraticCurveTo(side * 13, 1, side * 8, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(side * 5, -3); ctx.lineTo(side * 12, -7); ctx.moveTo(side * 7, 1); ctx.lineTo(side * 13, 3); ctx.stroke();
    }
  } else if (family === 'shielded') {
    ctx.strokeStyle = '#38d9f5';
    ctx.fillStyle = 'rgba(56,217,245,0.08)';
    ctx.beginPath(); ctx.arc(0, 0, 12 + pulse * 0.25, -0.85, 0.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 12 + pulse * 0.25, Math.PI - 0.85, Math.PI + 0.85); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-9, -8); ctx.lineTo(-5, -12); ctx.lineTo(0, -9); ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(155,229,100,0.72)';
    ctx.fillStyle = 'rgba(155,229,100,0.12)';
    ctx.beginPath(); ctx.moveTo(-9, -5); ctx.quadraticCurveTo(0, -13 + pulse, 9, -5); ctx.quadraticCurveTo(12, 5, 4, 9); ctx.quadraticCurveTo(-7, 12, -10, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, -7); ctx.lineTo(-2, 7); ctx.moveTo(4, -6); ctx.lineTo(3, 8); ctx.stroke();
  }

  if (family === 'boss') {
    ctx.strokeStyle = enemy.phase >= 2 ? '#ff5c6c' : '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 16 + pulse * 0.35, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(0, 0, 19 - pulse * 0.2, time * 0.22, time * 0.22 + Math.PI * 1.6); ctx.stroke();
    ctx.setLineDash([]);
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
