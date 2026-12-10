const DAMAGE_COLOURS = {
  kinetic: '#38bdf8',
  energy: '#a855f7',
  thermal: '#f97316',
  cryo: '#22d3ee',
  explosive: '#eab308',
  toxic: '#84cc16',
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const terrainCanvas = document.createElement('canvas');
  const terrainCtx = terrainCanvas.getContext('2d');
  const glowCache = new Map();

  let view = {
    tileSize: 44,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    panX: 0,
    panY: 0,
    zoom: 1,
  };

  function getGlowSprite(colour, radius) {
    const key = `${colour}:${Math.round(radius)}`;
    if (glowCache.has(key)) return glowCache.get(key);
    const size = Math.ceil(radius * 4);
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const octx = off.getContext('2d');
    const c = size / 2;
    const grad = octx.createRadialGradient(c, c, 1, c, c, radius * 1.8);
    grad.addColorStop(0, colour);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = grad;
    octx.fillRect(0, 0, size, size);
    glowCache.set(key, off);
    return off;
  }

  function bakeTerrain(world) {
    const ts = view.tileSize;
    terrainCanvas.width = world.cols * ts;
    terrainCanvas.height = world.rows * ts;
    const pal = world.planet.palette;

    terrainCtx.fillStyle = pal.ground;
    terrainCtx.fillRect(0, 0, terrainCanvas.width, terrainCanvas.height);

    for (let y = 0; y < world.rows; y++) {
      for (let x = 0; x < world.cols; x++) {
        const ch = world.grid[y][x];
        const px = x * ts;
        const py = y * ts;
        if (ch === '#') {
          terrainCtx.fillStyle = '#141d17';
          terrainCtx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
        } else if (ch === '~') {
          terrainCtx.fillStyle = '#1b4965';
          terrainCtx.fillRect(px, py, ts, ts);
        } else if (ch === '^') {
          terrainCtx.fillStyle = 'rgba(255,255,255,0.12)';
          terrainCtx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
        } else if (ch === '*') {
          terrainCtx.fillStyle = 'rgba(250, 204, 21, 0.25)';
          terrainCtx.beginPath();
          terrainCtx.arc(px + ts / 2, py + ts / 2, ts * 0.28, 0, Math.PI * 2);
          terrainCtx.fill();
        }
        terrainCtx.strokeStyle = 'rgba(255,255,255,0.06)';
        terrainCtx.strokeRect(px, py, ts, ts);
      }
    }

    // Draw authored paths
    terrainCtx.lineCap = 'round';
    terrainCtx.lineJoin = 'round';
    terrainCtx.strokeStyle = pal.path;
    terrainCtx.lineWidth = ts * 0.56;
    for (const path of world.sector.paths) {
      terrainCtx.beginPath();
      path.waypoints.forEach(([wx, wy], idx) => {
        const cx = (wx + 0.5) * ts;
        const cy = (wy + 0.5) * ts;
        if (idx === 0) terrainCtx.moveTo(cx, cy);
        else terrainCtx.lineTo(cx, cy);
      });
      terrainCtx.stroke();
    }
  }

  function resize(world) {
    const parent = canvas.parentElement;
    if (!parent || !world) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const mapW = world.cols * view.tileSize;
    const mapH = world.rows * view.tileSize;
    const baseScale = Math.min(w / mapW, h / mapH);
    view.scale = baseScale * view.zoom;
    view.offsetX = (w - mapW * view.scale) / 2 + view.panX;
    view.offsetY = (h - mapH * view.scale) / 2 + view.panY;
  }

  function render(world, uiState) {
    if (!world) return;
    resize(world);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ts = view.tileSize;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = world.planet.palette.sky || '#070b11';
    ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);

    ctx.translate(view.offsetX, view.offsetY);
    ctx.scale(view.scale, view.scale);

    // Layer 1: Cached terrain
    ctx.drawImage(terrainCanvas, 0, 0);

    // Outposts
    for (const op of world.outposts) {
      const cx = (op.pos[0] + 0.5) * ts;
      const cy = (op.pos[1] + 0.5) * ts;
      ctx.save();
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(cx, cy, ts * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    // Layer 2: Towers & Enemies
    for (const tower of world.towers) {
      const cx = (tower.tx + 0.5) * ts;
      const cy = (tower.ty + 0.5) * ts;
      const col = DAMAGE_COLOURS[tower.stats.damageType] || '#9be564';
      const glow = getGlowSprite(col, ts * 0.45);
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(glow, cx - glow.width / 2, cy - glow.height / 2);
      ctx.globalCompositeOperation = 'source-over';

      ctx.save();
      ctx.translate(cx, cy);
      tower.def.draw(ctx, tower, world.time, ts);
      ctx.restore();
    }

    for (const enemy of world.enemies) {
      if (!enemy.alive) continue;
      const cx = (enemy.x + 0.5) * ts;
      const cy = (enemy.y + 0.5) * ts;
      ctx.save();
      ctx.translate(cx, cy);
      enemy.def.draw(ctx, enemy, world.time, ts);
      ctx.restore();

      // HP bar
      const bw = ts * 0.65;
      const ratio = Math.max(0, enemy.hp / enemy.maxHp);
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(cx - bw / 2, cy - ts * 0.46, bw, 4);
      ctx.fillStyle = enemy.statuses.cryo ? '#22d3ee' : '#9be564';
      ctx.fillRect(cx - bw / 2, cy - ts * 0.46, bw * ratio, 4);
    }

    // Projectiles
    for (const p of world.projectiles) {
      if (!p.active) continue;
      const cx = (p.x + 0.5) * ts;
      const cy = (p.y + 0.5) * ts;
      ctx.fillStyle = DAMAGE_COLOURS[p.damageType] || '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layer 3: Placement preview & selection overlays
    if (uiState.selectedTower) {
      const t = uiState.selectedTower;
      const cx = (t.tx + 0.5) * ts;
      const cy = (t.ty + 0.5) * ts;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, t.effectiveRange * ts, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (uiState.pendingBuild && uiState.hoverTile) {
      const { tx, ty } = uiState.hoverTile;
      const valid = uiState.canPlaceAt(tx, ty);
      const cx = (tx + 0.5) * ts;
      const cy = (ty + 0.5) * ts;
      ctx.fillStyle = valid ? 'rgba(155, 229, 100, 0.35)' : 'rgba(239, 68, 68, 0.38)';
      ctx.fillRect(tx * ts, ty * ts, ts, ts);
      ctx.strokeStyle = valid ? '#9be564' : '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, uiState.pendingBuild.stats.range * ts, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  return {
    bakeTerrain,
    render,
    getViewTransform() {
      return view;
    },
    resetCamera() {
      view.panX = 0;
      view.panY = 0;
      view.zoom = 1;
    },
    panZoom({ dx, dy, zoomRatio }) {
      view.panX += dx;
      view.panY += dy;
      view.zoom = Math.max(0.85, Math.min(2.4, view.zoom * zoomRatio));
    },
  };
}