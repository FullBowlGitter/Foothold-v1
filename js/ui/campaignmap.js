// js/ui/campaignmap.js
// M3 Campaign Layer: Orbit View (5 planets) and Planet Map (sector nodes, stars, difficulty, 3-star modifiers).

import { getRequiredContext, getRequiredElement } from '../engine/dom.js';
import { isPlanetUnlocked } from '../game/unlocks.js';
import { formatStars } from './dom.js';
import { withAlpha } from '../engine/renderer.js';
function appendStatChip(container, text) {
  const chip = document.createElement('span');
  chip.className = 'stat-chip';
  chip.textContent = text;
  container.appendChild(chip);
}

export function drawSectorGridPreview(ctx, sector, planet, cx, cy, radius, state) {
  const palette = planet.palette;
  const motif = planet.visual?.motif || 'terrain';
  const grid = sector.grid || [];
  const rows = grid.length;
  const cols = grid[0]?.length || 1;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx + radius * 0.866, cy - radius * 0.5);
  ctx.lineTo(cx + radius * 0.866, cy + radius * 0.5);
  ctx.lineTo(cx, cy + radius);
  ctx.lineTo(cx - radius * 0.866, cy + radius * 0.5);
  ctx.lineTo(cx - radius * 0.866, cy - radius * 0.5);
  ctx.closePath();
  ctx.clip();

  const ground = ctx.createRadialGradient(cx - radius * 0.28, cy - radius * 0.32, 1, cx, cy, radius);
  ground.addColorStop(0, state.locked ? '#1b2c36' : palette.ground);
  ground.addColorStop(0.75, state.locked ? '#101820' : withAlpha(palette.accent, 0.48));
  ground.addColorStop(1, palette.sky);
  ctx.fillStyle = ground;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  const tileW = (radius * 1.72) / cols;
  const tileH = (radius * 1.72) / rows;
  const left = cx - radius * 0.86;
  const top = cy - radius * 0.86;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const ch = grid[y]?.[x] || '.';
      const tx = left + x * tileW;
      const ty = top + y * tileH;
      if (ch === '#') {
        ctx.fillStyle = 'rgba(5,10,14,0.82)';
        ctx.fillRect(tx, ty, tileW + 0.5, tileH + 0.5);
        ctx.strokeStyle = withAlpha(planet.visual?.atmosphere || palette.accent, 0.32);
        ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(tx + 1, ty + tileH * 0.7); ctx.lineTo(tx + tileW * 0.5, ty + tileH * 0.18); ctx.lineTo(tx + tileW - 1, ty + tileH * 0.7); ctx.stroke();
      } else if (ch === '~') {
        ctx.fillStyle = palette.water || '#153b4f';
        ctx.fillRect(tx, ty, tileW + 0.5, tileH + 0.5);
        ctx.strokeStyle = 'rgba(125,211,252,0.52)';
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(tx, ty + tileH * 0.55); ctx.quadraticCurveTo(tx + tileW * 0.5, ty + tileH * 0.25, tx + tileW, ty + tileH * 0.55); ctx.stroke();
      } else if (ch === '^') {
        ctx.fillStyle = 'rgba(234,244,248,0.10)';
        ctx.fillRect(tx, ty, tileW + 0.5, tileH + 0.5);
        ctx.strokeStyle = withAlpha(palette.accent, 0.78);
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(tx + tileW * 0.5, ty + 1); ctx.lineTo(tx + tileW - 1, ty + tileH - 1); ctx.lineTo(tx + 1, ty + tileH - 1); ctx.closePath(); ctx.stroke();
      } else if (ch === '*') {
        ctx.fillStyle = 'rgba(250,204,21,0.18)';
        ctx.fillRect(tx, ty, tileW + 0.5, tileH + 0.5);
        ctx.strokeStyle = '#facc15';
        ctx.beginPath(); ctx.moveTo(tx + tileW * 0.5, ty + 1); ctx.lineTo(tx + tileW - 1, ty + tileH * 0.5); ctx.lineTo(tx + tileW * 0.5, ty + tileH - 1); ctx.lineTo(tx + 1, ty + tileH * 0.5); ctx.closePath(); ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(234,244,248,0.018)';
        ctx.fillRect(tx, ty, tileW + 0.5, tileH + 0.5);
      }

      if ((x + y) % 5 === 0) {
        ctx.fillStyle = withAlpha(planet.visual?.atmosphere || palette.accent, 0.22);
        ctx.beginPath(); ctx.arc(tx + tileW * 0.5, ty + tileH * 0.5, Math.max(0.5, tileW * 0.09), 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  ctx.globalAlpha = 0.42;
  ctx.strokeStyle = planet.visual?.atmosphere || palette.accent;
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 5; i++) {
    const yy = cy - radius * 0.62 + i * radius * 0.31;
    ctx.beginPath();
    if (motif === 'crystal' || motif === 'glass' || motif === 'industrial') {
      ctx.moveTo(cx - radius, yy); ctx.lineTo(cx + radius, yy);
      ctx.moveTo(cx - radius * 0.6, yy - radius * 0.18); ctx.lineTo(cx - radius * 0.3, yy + radius * 0.18);
    } else if (motif === 'cloud' || motif === 'jungle') {
      ctx.moveTo(cx - radius, yy); ctx.bezierCurveTo(cx - radius * 0.3, yy - radius * 0.24, cx + radius * 0.3, yy + radius * 0.24, cx + radius, yy);
    } else if (motif === 'reef' || motif === 'fungus') {
      ctx.moveTo(cx - radius, yy); ctx.quadraticCurveTo(cx - radius * 0.25, yy - radius * 0.34, cx, yy); ctx.quadraticCurveTo(cx + radius * 0.35, yy + radius * 0.24, cx + radius, yy);
    } else {
      ctx.moveTo(cx - radius, yy); ctx.quadraticCurveTo(cx, yy - radius * 0.28, cx + radius, yy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  for (const route of sector.paths || []) {
    const points = route.waypoints || [];
    if (points.length < 2) continue;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(2,6,10,0.92)';
    ctx.lineWidth = Math.max(2.2, radius * 0.09);
    ctx.beginPath();
    points.forEach((point, index) => {
      const px = left + ((point[0] + 0.5) / cols) * radius * 1.72;
      const py = top + ((point[1] + 0.5) / rows) * radius * 1.72;
      if (index === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.strokeStyle = state.locked ? '#64748b' : palette.accent;
    ctx.lineWidth = Math.max(0.9, radius * 0.035);
    ctx.setLineDash([radius * 0.12, radius * 0.09]);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const ax = left + ((a[0] + 0.5) / cols) * radius * 1.72;
      const ay = top + ((a[1] + 0.5) / rows) * radius * 1.72;
      const bx = left + ((b[0] + 0.5) / cols) * radius * 1.72;
      const by = top + ((b[1] + 0.5) / rows) * radius * 1.72;
      const mx = (ax + bx) * 0.5;
      const my = (ay + by) * 0.5;
      const angle = Math.atan2(by - ay, bx - ax);
      ctx.save(); ctx.translate(mx, my); ctx.rotate(angle);
      ctx.fillStyle = state.locked ? '#64748b' : '#eaf4f8';
      ctx.beginPath(); ctx.moveTo(radius * 0.06, 0); ctx.lineTo(-radius * 0.035, radius * 0.035); ctx.lineTo(-radius * 0.035, -radius * 0.035); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  for (const spawn of sector.spawns || []) {
    const px = left + ((spawn.pos[0] + 0.5) / cols) * radius * 1.72;
    const py = top + ((spawn.pos[1] + 0.5) / rows) * radius * 1.72;
    ctx.fillStyle = '#ff5c6c';
    ctx.strokeStyle = '#091117';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(px, py - radius * 0.1); ctx.lineTo(px + radius * 0.09, py); ctx.lineTo(px, py + radius * 0.1); ctx.lineTo(px - radius * 0.09, py); ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  for (const outpost of sector.outposts || []) {
    const px = left + ((outpost.pos[0] + 0.5) / cols) * radius * 1.72;
    const py = top + ((outpost.pos[1] + 0.5) / rows) * radius * 1.72;
    ctx.fillStyle = outpost.critical ? '#38d9f5' : palette.accent;
    ctx.strokeStyle = '#eaf4f8';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.rect(px - radius * 0.09, py - radius * 0.09, radius * 0.18, radius * 0.18); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = withAlpha(palette.accent, 0.7);
    ctx.beginPath(); ctx.arc(px, py, radius * 0.15, 0, Math.PI * 2); ctx.stroke();
  }

  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx + radius * 0.866, cy - radius * 0.5);
  ctx.lineTo(cx + radius * 0.866, cy + radius * 0.5);
  ctx.lineTo(cx, cy + radius);
  ctx.lineTo(cx - radius * 0.866, cy + radius * 0.5);
  ctx.lineTo(cx - radius * 0.866, cy - radius * 0.5);
  ctx.closePath();
  ctx.strokeStyle = state.selected ? '#38d9f5' : state.locked ? '#475569' : palette.accent;
  ctx.lineWidth = state.selected ? 2.4 : 1.4;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(234,244,248,0.88)';
  ctx.lineWidth = 0.9;
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * radius * 0.78, cy - radius * 0.74);
    ctx.lineTo(cx + sx * radius * 0.92, cy - radius * 0.74);
    ctx.lineTo(cx + sx * radius * 0.92, cy - radius * 0.58);
    ctx.stroke();
  }
  ctx.restore();
}

export function isSectorUnlocked(sector, save) {
  if (!sector.requires || sector.requires.length === 0) return true;
  return sector.requires.every((reqId) => (save.sectors[reqId]?.stars || 0) >= 1);
}

export class OrbitView {
  constructor(registry, getSave, callbacks) {
    this.registry = registry;
    this.getSave = getSave;
    this.cb = callbacks;
    this.canvas = getRequiredElement('orbit-canvas', HTMLCanvasElement);
    this.ctx = getRequiredContext(this.canvas);
    this.w = 1;
    this.h = 1;
    this.dpr = 1;
    this.elRd = getRequiredElement('orbit-rd-count');
    this.elName = getRequiredElement('orbit-planet-name');
    this.elBlurb = getRequiredElement('orbit-planet-blurb');
    this.elStats = getRequiredElement('orbit-planet-stats');
    this.btnLand = getRequiredElement('btn-orbit-land', HTMLButtonElement);
    this.heroCanvas = getRequiredElement('orbit-selected-canvas', HTMLCanvasElement);
    this.heroCtx = getRequiredContext(this.heroCanvas);

    this.selectedPlanet = registry.manifest.planets.find((planet) => !planet.comingSoon)
      ? registry.planets.get(registry.manifest.planets.find((planet) => !planet.comingSoon).id)
      : registry.manifest.planets[0];
    this._nodeHits = [];
    this._raf = null;
    this._time = 0;
    this._resizeObserver = null;

    this._onClickCanvas = this._onClickCanvas.bind(this);
    this._onKeyDownCanvas = this._onKeyDownCanvas.bind(this);
    this._onResize = this._onResize.bind(this);
    this._renderFrame = this._renderFrame.bind(this);

    this.canvas.addEventListener('pointerdown', this._onClickCanvas);
    this.canvas.addEventListener('keydown', this._onKeyDownCanvas);
    this.btnLand.addEventListener('click', () => {
      if (this.selectedPlanet && isPlanetUnlocked(this.selectedPlanet, this.getSave().unlockedTech)
        && !this.selectedPlanet.comingSoon) {
        this.cb.onEnterPlanet(this.selectedPlanet.id);
      }
    });
  }

  show() {
    this.elRd.textContent = String(this.getSave().researchData);
    this._syncCard();
    this._onResize();
    window.addEventListener('resize', this._onResize);
    if ('ResizeObserver' in window) {
      this._resizeObserver = new window.ResizeObserver(this._onResize);
      this._resizeObserver.observe(this.canvas);
    }
    this._raf = requestAnimationFrame(this._renderFrame);
  }

  hide() {
    this._resizeObserver?.disconnect();
    this._resizeObserver = null;
    window.removeEventListener('resize', this._onResize);
    if (this._raf !== null) {
      cancelAnimationFrame(this._raf);
      this._raf = null;
    }
  }

  _onResize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, Math.floor(rect.width));
    this.h = Math.max(1, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.dpr = dpr;
    if (this.selectedPlanet) this._drawSelectedPlanet(this.selectedPlanet);
  }

  _syncCard() {
    const p = this.selectedPlanet;
    const save = this.getSave();
    const sectors = this.registry.sectorsByPlanet(p.id);
    const secured = sectors.filter((s) => (save.sectors[s.id]?.stars || 0) >= 1).length;
    const totalStars = sectors.reduce((sum, s) => sum + (save.sectors[s.id]?.stars || 0), 0);

    this.elName.textContent = p.name;
    this.elBlurb.textContent = p.blurb;
    this.elStats.replaceChildren();
    const unlocked = isPlanetUnlocked(p, save.unlockedTech);
    if (p.comingSoon) {
      appendStatChip(this.elStats, 'Status: Orbital Survey Pending');
    } else if (!unlocked) {
      const gate = this.registry.tech.get(p.unlock);
      appendStatChip(this.elStats, `Requires: ${gate?.name || p.unlock}`);
    } else {
      appendStatChip(this.elStats, `Sectors: ${secured}/${sectors.length}`);
      appendStatChip(this.elStats, `Stars: ${totalStars}/${sectors.length * 3} ★`);
    }

    this.btnLand.disabled = Boolean(p.comingSoon) || !unlocked;
    this.btnLand.textContent = p.comingSoon
      ? 'Coming in M4 / M5'
      : unlocked ? `Open ${p.name} Map` : 'Planet Locked';

    const card = /** @type {HTMLElement|null} */ (this.elName.closest('.side-card'));
    if (card) {
      card.dataset.planetState = p.comingSoon ? 'survey' : unlocked ? 'charted' : 'locked';
      card.classList.remove('planet-chart-transition');
      void card.offsetWidth;
      card.classList.add('planet-chart-transition');
    }

    this._drawSelectedPlanet(p);
  }

  _drawSelectedPlanet(p) {
    const rect = this.heroCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(rect.width || 260));
    const h = Math.max(1, Math.floor(rect.height || 118));
    this.heroCanvas.width = Math.floor(w * dpr);
    this.heroCanvas.height = Math.floor(h * dpr);
    const ctx = this.heroCtx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const atmosphere = p.visual?.atmosphere || p.palette?.accent || '#38d9f5';
    const cx = w * 0.68;
    const cy = h * 0.5;
    const radius = Math.min(w, h) * 0.34;
    ctx.fillStyle = '#070e14';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = withAlpha(atmosphere, 0.38);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(cx, cy, radius * 1.55, radius * 0.42, -0.18, 0, Math.PI * 2); ctx.stroke();

    const planet = ctx.createRadialGradient(cx - radius * 0.35, cy - radius * 0.38, 1, cx, cy, radius);
    planet.addColorStop(0, '#eaf4f8');
    planet.addColorStop(0.16, p.palette?.ground || atmosphere);
    planet.addColorStop(0.72, p.palette?.accent || '#274458');
    planet.addColorStop(1, '#091117');
    ctx.fillStyle = planet;
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, radius - 1, 0, Math.PI * 2); ctx.clip();
    const motif = p.visual?.motif || 'terrain';
    ctx.strokeStyle = withAlpha(atmosphere, 0.62);
    ctx.lineWidth = 1.2;
    for (let i = -1; i <= 1; i++) {
      const yy = cy + i * radius * 0.42;
      ctx.beginPath();
      if (motif === 'crystal' || motif === 'industrial') {
        ctx.moveTo(cx - radius, yy); ctx.lineTo(cx + radius, yy);
      } else {
        ctx.moveTo(cx - radius, yy); ctx.bezierCurveTo(cx - radius * 0.25, yy - radius * 0.3, cx + radius * 0.25, yy + radius * 0.3, cx + radius, yy);
      }
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = atmosphere;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, radius + 3, 0, Math.PI * 1.8); ctx.stroke();

    ctx.fillStyle = '#eaf4f8';
    ctx.font = '700 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SELECTED FRONTIER', 12, 18);
    ctx.fillStyle = atmosphere;
    ctx.font = '600 9px monospace';
    ctx.fillText(p.visual?.terrainProfile || p.visual?.motif || 'CHARTED TERRAIN', 12, 34);

    ctx.strokeStyle = withAlpha(atmosphere, 0.55);
    ctx.beginPath(); ctx.moveTo(12, 44); ctx.lineTo(w * 0.38, 44); ctx.stroke();
    ctx.strokeRect(12, h - 28, w * 0.30, 14);
    ctx.fillStyle = atmosphere;
    ctx.fillRect(14, h - 26, w * 0.18, 10);
  }

  _onKeyDownCanvas(e) {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const planets = this.registry.manifest.planets;
    const index = planets.findIndex((p) => p.id === this.selectedPlanet?.id);
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
    const next = planets[(index + delta + planets.length) % planets.length];
    if (!next) return;
    this.selectedPlanet = this.registry.planets.get(next.id) || next;
    this._syncCard();
    this.cb.onUiClick?.();
  }

  _onClickCanvas(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    for (const hit of this._nodeHits) {
      if (Math.hypot(x - hit.x, y - hit.y) <= hit.r + 18) {
        this.selectedPlanet = hit.planet;
        this._syncCard();
        this.cb.onUiClick?.();
        return;
      }
    }
  }

  _renderFrame(now) {
    this._raf = requestAnimationFrame(this._renderFrame);
    this._time = now * 0.001;
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = Math.min(w, h) * 0.44;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#070e14';
    ctx.fillRect(0, 0, w, h);

    // Parallax starfield, nebula volume, and astrometric telemetry grid.
    ctx.save();
    const nebula = ctx.createRadialGradient(cx - w * 0.18, cy - h * 0.12, 0, cx - w * 0.18, cy - h * 0.12, maxR);
    nebula.addColorStop(0, 'rgba(56,217,245,0.12)');
    nebula.addColorStop(0.45, 'rgba(155,229,100,0.04)');
    nebula.addColorStop(1, 'rgba(7,14,20,0)');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(125,211,252,0.055)';
    ctx.lineWidth = 1;
    const grid = Math.max(32, maxR * 0.18);
    for (let gx = cx % grid; gx < w; gx += grid) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    }
    for (let gy = cy % grid; gy < h; gy += grid) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }

    for (let i = 0; i < 90; i++) {
      const sx = ((i * 197.3 + i * i * 0.17) % 997) / 997 * w;
      const sy = ((i * 313.7 + i * 1.31) % 991) / 991 * h;
      const magnitude = i % 11 === 0 ? 2 : i % 4 === 0 ? 1.4 : 0.8;
      ctx.fillStyle = i % 7 === 0 ? 'rgba(125,211,252,0.65)' : 'rgba(234,244,248,0.42)';
      ctx.fillRect(sx, sy, magnitude, magnitude);
    }
    ctx.restore();

    // Central star
    ctx.save();
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(12, maxR * 0.09), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    this._nodeHits.length = 0;
    const planets = this.registry.manifest.planets;

    for (const p of planets) {
      const orb = p.orbit || { distance: 0.3, angle: 0, size: 1, colour: '#9be564' };
      const rOrbit = maxR * orb.distance;
      const unlocked = isPlanetUnlocked(p, this.getSave().unlockedTech);
      ctx.strokeStyle = p.comingSoon || !unlocked ? 'rgba(142, 169, 184, 0.14)' : 'rgba(155, 229, 100, 0.3)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, rOrbit, 0, Math.PI * 2);
      ctx.stroke();

      const ang = orb.angle + this._time * (0.04 / (orb.distance + 0.2));
      const px = cx + Math.cos(ang) * rOrbit;
      const py = cy + Math.sin(ang) * rOrbit;
      const pr = Math.max(11, maxR * 0.068 * orb.size);
      const isSelected = this.selectedPlanet?.id === p.id;

      if (isSelected) {
        ctx.strokeStyle = '#38d9f5';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(px, py, pr + 7, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.save();
      ctx.globalAlpha = p.comingSoon || !unlocked ? 0.48 : 1;
      if (!p.comingSoon && unlocked) {
        ctx.shadowColor = p.visual?.atmosphere || orb.colour;
        ctx.shadowBlur = 14;
      }
      ctx.fillStyle = orb.colour;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;

      ctx.save();
      ctx.beginPath(); ctx.arc(px, py, pr - 1, 0, Math.PI * 2); ctx.clip();
      const bandCount = p.id === 'keplers-rest' ? 4 : 3;
      for (let b = 0; b < bandCount; b++) {
        ctx.fillStyle = b % 2 === 0 ? 'rgba(234,244,248,0.12)' : 'rgba(8,17,23,0.16)';
        ctx.beginPath(); ctx.ellipse(px - pr * 0.15, py + pr * (b - 1.2) * 0.34, pr * 1.1, pr * 0.16, -0.12, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(6,12,18,0.48)';
      ctx.beginPath(); ctx.ellipse(px + pr * 0.45, py, pr * 0.72, pr * 1.05, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      ctx.strokeStyle = p.visual?.atmosphere || 'rgba(234,244,248,0.7)';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(px, py, pr + 1.5, -1.2, 1.2); ctx.stroke();

      if (p.visual?.anomaly) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(px - pr * 0.35, py - pr * 0.15, 1.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = p.visual.atmosphere || orb.colour;
        ctx.beginPath(); ctx.moveTo(px - pr * 0.35, py - pr * 0.15); ctx.lineTo(px - pr * 0.55, py - pr * 0.32); ctx.stroke();
      }
      if (['pelagos','sirocco','gloam','aethelgard','ferrum'].includes(p.id)) {
        ctx.strokeStyle = 'rgba(234,244,248,0.62)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(px, py, pr * 1.48, pr * 0.42, -0.28, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = withAlpha(p.visual?.atmosphere || orb.colour, 0.38);
        ctx.beginPath(); ctx.ellipse(px, py, pr * 1.65, pr * 0.54, -0.28, 0, Math.PI * 2); ctx.stroke();
      }

      const moonCount = p.id === 'keplers-rest' ? 2 : p.id === 'aeolus' || p.id === 'aethelgard' ? 1 : 0;
      for (let m = 0; m < moonCount; m++) {
        const moonAngle = ang + 1.8 + m * 2.7;
        const moonR = pr * (1.65 + m * 0.35);
        const mx = px + Math.cos(moonAngle) * moonR;
        const my = py + Math.sin(moonAngle) * moonR;
        ctx.fillStyle = 'rgba(234,244,248,0.75)';
        ctx.beginPath(); ctx.arc(mx, my, Math.max(1.8, pr * 0.12), 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(125,211,252,0.22)';
        ctx.beginPath(); ctx.arc(px, py, moonR, moonAngle - 0.35, moonAngle + 0.35); ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = p.comingSoon ? '#8ea9b8' : '#eaf4f8';
      ctx.font = '600 12px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.name, px, py + pr + 16);

      this._nodeHits.push({ planet: p, x: px, y: py, r: pr });
    }

    ctx.restore();
  }
}

export class PlanetMapView {
  constructor(registry, getSave, callbacks) {
    this.registry = registry;
    this.getSave = getSave;
    this.cb = callbacks;

    this.canvas = getRequiredElement('planet-canvas', HTMLCanvasElement);
    this.ctx = getRequiredContext(this.canvas);
    this.w = 1;
    this.h = 1;
    this.dpr = 1;
    this.elHeader = getRequiredElement('planet-header-name');
    this.elRd = getRequiredElement('planet-rd-count');
    this.elName = getRequiredElement('briefing-name');
    this.elStars = getRequiredElement('briefing-stars');
    this.elDesc = getRequiredElement('briefing-desc');
    this.elMeta = getRequiredElement('briefing-meta');
    this.elDiffPicker = getRequiredElement('difficulty-picker');
    this.elModGroup = getRequiredElement('modifiers-group');
    this.elModList = getRequiredElement('modifiers-list');
    this.btnLaunch = getRequiredElement('btn-launch-sector', HTMLButtonElement);

    this.planet = null;
    this.sectors = [];
    this.selectedSector = null;
    this.selectedDifficulty = 'pioneer';
    this.selectedModifiers = new Set();
    this._nodeHits = [];
    this._resizeObserver = null;

    this._onClickCanvas = this._onClickCanvas.bind(this);
    this._onKeyDownCanvas = this._onKeyDownCanvas.bind(this);
    this._onResize = this._onResize.bind(this);

    this.canvas.addEventListener('pointerdown', this._onClickCanvas);
    this.canvas.addEventListener('keydown', this._onKeyDownCanvas);
    this.elDiffPicker.addEventListener('click', (e) => {
      if (!(e.target instanceof Element)) return;
      const btn = /** @type {HTMLButtonElement|null} */ (
        e.target.closest('button[data-diff]')
      );
      const difficulty = btn?.dataset.diff;
      if (!difficulty) return;
      this.selectedDifficulty = difficulty;
      this.cb.onDifficultyChange?.(this.selectedDifficulty);
      this._syncDifficultyButtons();
    });
    this.btnLaunch.addEventListener('click', () => {
      if (!this.selectedSector) return;
      if (!isSectorUnlocked(this.selectedSector, this.getSave())) return;
      this.cb.onLaunchSector({
        sectorId: this.selectedSector.id,
        difficulty: this.selectedDifficulty,
        modifiers: [...this.selectedModifiers],
      });
    });
  }

  show(planetId) {
    const save = this.getSave();
    this.planet = this.registry.planets.get(planetId);
    this.sectors = this.registry.sectorsByPlanet(planetId);
    this.selectedDifficulty = save.settings.difficulty || 'pioneer';
    this.selectedModifiers.clear();

    // Pick first unlocked uncompleted sector, else last unlocked
    const unlocked = this.sectors.filter((s) => isSectorUnlocked(s, save));
    this.selectedSector = unlocked.find((s) => !(save.sectors[s.id]?.stars)) || unlocked[unlocked.length - 1] || this.sectors[0];

    this.elHeader.textContent = this.planet.name.toUpperCase();
    this.elRd.textContent = String(save.researchData);
    this._syncDifficultyButtons();
    this._syncBriefing();

    this._onResize();
    window.addEventListener('resize', this._onResize);
    if ('ResizeObserver' in window) {
      this._resizeObserver = new window.ResizeObserver(this._onResize);
      this._resizeObserver.observe(this.canvas);
    }
  }

  hide() {
    this._resizeObserver?.disconnect();
    this._resizeObserver = null;
    window.removeEventListener('resize', this._onResize);
  }

  _syncDifficultyButtons() {
    const buttons = /** @type {NodeListOf<HTMLButtonElement>} */ (
      this.elDiffPicker.querySelectorAll('.seg-btn')
    );
    for (const btn of buttons) {
      btn.classList.toggle('active', btn.dataset.diff === this.selectedDifficulty);
    }
  }

  _syncBriefing() {
    const s = this.selectedSector;
    if (!s) return;
    const save = this.getSave();
    const record = save.sectors[s.id];
    const stars = record?.stars || 0;
    const unlocked = isSectorUnlocked(s, save);

    this.elName.textContent = s.name;
    this.elStars.textContent = formatStars(stars);
    this.elDesc.textContent = unlocked
      ? s.description
      : `Locked — secure ${s.requires.map((r) => this.registry.sectors.get(r)?.name || r).join(' & ')} first.`;

    this.elMeta.replaceChildren();
    appendStatChip(this.elMeta, `${s.waves.length} Waves`);
    appendStatChip(this.elMeta, this.planet.visual?.terrainProfile || 'Charted terrain');
    if (this.planet.visual?.anomaly) appendStatChip(this.elMeta, `Anomaly: ${this.planet.visual.anomaly}`);
    appendStatChip(this.elMeta, `${s.startingCredits} CR`);
    appendStatChip(this.elMeta, `+${s.researchReward || 20} RD`);
    if (s.hazards?.length) appendStatChip(this.elMeta, `Hazard: ${s.hazards.join(', ')}`);

    const threats = new Set();
    for (const wave of s.waves || []) {
      for (const group of wave.groups || []) {
        const enemy = this.registry.enemies.get(group.enemy);
        if (!enemy) continue;
        if (enemy.traits?.includes('boss')) threats.add('Boss');
        threats.add(enemy.layer === 'air' ? 'Air' : 'Ground');
        for (const [damageType, value] of Object.entries(enemy.resist || {})) {
          if (value < 0) threats.add(`${damageType} weak`);
          if (value >= 1) threats.add(`${damageType} immune`);
        }
      }
    }
    if (threats.size) appendStatChip(this.elMeta, `Threat: ${[...threats].slice(0, 5).join(' · ')}`);
    const recommended = threats.has('Air')
      ? 'Recommended: Anti-air + armour'
      : threats.has('Boss')
        ? 'Recommended: Heavy + rapid fire'
        : 'Recommended: Balanced coverage';
    appendStatChip(this.elMeta, recommended);
    if (record?.bestScore > 0) appendStatChip(this.elMeta, `Best: ${record.bestScore}`);

    // 3-star replay modifiers
    if (stars >= 3) {
      this.elModGroup.classList.remove('hidden');
      this.elModList.innerHTML = '';
      for (const m of this.registry.manifest.modifiers) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `mod-toggle ${this.selectedModifiers.has(m.id) ? 'active' : ''}`;
        const name = document.createElement('strong');
        name.textContent = m.name;
        const description = document.createElement('div');
        description.className = 'small muted';
        description.textContent = m.description;
        btn.replaceChildren(name, description);
        btn.addEventListener('click', () => {
          if (this.selectedModifiers.has(m.id)) this.selectedModifiers.delete(m.id);
          else this.selectedModifiers.add(m.id);
          btn.classList.toggle('active', this.selectedModifiers.has(m.id));
        });
        this.elModList.appendChild(btn);
      }
    } else {
      this.elModGroup.classList.add('hidden');
      this.selectedModifiers.clear();
    }

    this.btnLaunch.disabled = !unlocked;
    this.btnLaunch.textContent = unlocked ? 'Deploy Outpost' : 'Sector Locked';
  }

  _onResize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, Math.floor(rect.width));
    this.h = Math.max(1, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.dpr = dpr;
    this.draw();
  }

  _onKeyDownCanvas(e) {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    if (!this.sectors.length) return;
    const index = this.sectors.findIndex((s) => s.id === this.selectedSector?.id);
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
    this.selectedSector = this.sectors[(index + delta + this.sectors.length) % this.sectors.length];
    this.selectedModifiers.clear();
    this._syncBriefing();
    this.draw();
    this.cb.onUiClick?.();
  }

  _onClickCanvas(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    for (const hit of this._nodeHits) {
      if (Math.hypot(x - hit.x, y - hit.y) <= 34) {
        this.selectedSector = hit.sector;
        this.selectedModifiers.clear();
        this._syncBriefing();
        this.draw();
        this.cb.onUiClick?.();
        return;
      }
    }
  }

  draw() {
    if (!this.planet) return;
    const ctx = this.ctx;
    const save = this.getSave();
    const pal = this.planet.palette;
    const w = this.w;
    const h = this.h;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Stylized planet backdrop
    ctx.fillStyle = pal.sky;
    ctx.fillRect(0, 0, w, h);

    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.55);
    grad.addColorStop(0, pal.ground);
    grad.addColorStop(0.72, withAlpha(pal.accent, 0.34));
    grad.addColorStop(1, pal.sky);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Procedural terrain noise and alien surface formations.
    ctx.save();
    ctx.globalAlpha = 0.18;
    const motif = this.planet.visual?.motif;
    for (let i = 0; i < 54; i++) {
      const x = (i * 83 + 37) % w;
      const y = (i * 137 + 19) % h;
      const size = 10 + (i * 7 % 24);
      ctx.strokeStyle = i % 3 === 0 ? (this.planet.visual?.atmosphere || pal.accent) : withAlpha(pal.path, 0.9);
      ctx.lineWidth = i % 5 === 0 ? 2 : 1;
      ctx.beginPath();
      if (motif === 'cloud') {
        ctx.ellipse(x, y, size * 1.4, size * 0.28, (i * 0.19) % 1, 0, Math.PI * 2);
      } else if (motif === 'crystal' || motif === 'glass') {
        ctx.moveTo(x, y - size * 0.55); ctx.lineTo(x + size * 0.42, y + size * 0.35); ctx.lineTo(x - size * 0.35, y + size * 0.25); ctx.closePath();
      } else if (motif === 'industrial') {
        ctx.rect(x - size * 0.35, y - size * 0.28, size * 0.7, size * 0.56); ctx.moveTo(x - size * 0.35, y); ctx.lineTo(x + size * 0.35, y);
      } else if (motif === 'reef') {
        ctx.moveTo(x - size * 0.4, y + size * 0.35); ctx.lineTo(x - size * 0.2, y - size * 0.35); ctx.lineTo(x, y); ctx.lineTo(x + size * 0.25, y - size * 0.45);
      } else {
        ctx.moveTo(x - size * 0.5, y); ctx.quadraticCurveTo(x, y - size * 0.7, x + size * 0.5, y);
      }
      ctx.stroke();
    }

    for (let i = 0; i < 22; i++) {
      const x = (i * 113 + 71) % w;
      const y = (i * 91 + 43) % h;
      ctx.fillStyle = i % 4 === 0 ? '#eaf4f8' : this.planet.visual?.atmosphere || pal.accent;
      ctx.globalAlpha = i % 4 === 0 ? 0.32 : 0.18;
      ctx.beginPath(); ctx.arc(x, y, i % 6 === 0 ? 1.8 : 0.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Tactical grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let gx = 40; gx < w; gx += 48) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    }
    for (let gy = 40; gy < h; gy += 48) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }

    // Procedural chart markings reflect the selected planet's visual profile.
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = this.planet.visual?.atmosphere || pal.accent;
    ctx.lineWidth = 1;
    const chartMotif = this.planet.visual?.motif;
    for (let i = 0; i < 8; i++) {
      const y = 70 + i * ((h - 140) / 7);
      ctx.beginPath();
      if (chartMotif === 'cloud' || chartMotif === 'jungle') {
        ctx.moveTo(20, y); ctx.bezierCurveTo(w * 0.25, y - 28, w * 0.7, y + 28, w - 20, y);
      } else if (chartMotif === 'crystal' || chartMotif === 'glass' || chartMotif === 'industrial') {
        ctx.moveTo(24, y); ctx.lineTo(w - 24, y); ctx.moveTo(w * 0.5 - 18, y - 18); ctx.lineTo(w * 0.5 + 18, y + 18);
      } else {
        ctx.moveTo(24, y); ctx.quadraticCurveTo(w * 0.5, y - 24, w - 24, y);
      }
      ctx.stroke();
    }
    ctx.restore();

    const posOf = (s) => ({
      x: 48 + s.mapPos[0] * (w - 96),
      y: 48 + s.mapPos[1] * (h - 96),
    });

    // Draw prerequisite connections
    for (const s of this.sectors) {
      const dst = posOf(s);
      const unlocked = isSectorUnlocked(s, save);
      for (const reqId of s.requires || []) {
        const req = this.registry.sectors.get(reqId);
        if (!req) continue;
        const src = posOf(req);
        ctx.strokeStyle = unlocked ? 'rgba(9,17,23,0.95)' : 'rgba(71,85,105,0.24)';
        ctx.lineWidth = unlocked ? 7 : 4;
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(src.x, src.y); ctx.lineTo(dst.x, dst.y); ctx.stroke();
        ctx.strokeStyle = unlocked ? withAlpha(pal.accent, 0.82) : 'rgba(142,169,184,0.28)';
        ctx.lineWidth = unlocked ? 2 : 1;
        ctx.setLineDash(unlocked ? [8, 5] : [5, 7]);
        ctx.beginPath(); ctx.moveTo(src.x, src.y); ctx.lineTo(dst.x, dst.y); ctx.stroke();
        ctx.setLineDash([]);
        if (unlocked) {
          const mx = (src.x + dst.x) * 0.5;
          const my = (src.y + dst.y) * 0.5;
          ctx.fillStyle = pal.accent;
          ctx.beginPath(); ctx.arc(mx, my, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Draw sector nodes
    this._nodeHits.length = 0;
    for (const s of this.sectors) {
      const { x, y } = posOf(s);
      const unlocked = isSectorUnlocked(s, save);
      const stars = save.sectors[s.id]?.stars || 0;
      const isSelected = this.selectedSector?.id === s.id;

      if (isSelected) {
        ctx.strokeStyle = '#38d9f5';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#eaf4f8';
        ctx.lineWidth = 1.2;
        for (const sx of [-1, 1]) {
          for (const sy of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(x + sx * 29, y + sy * 18);
            ctx.lineTo(x + sx * 29, y + sy * 29);
            ctx.lineTo(x + sx * 18, y + sy * 29);
            ctx.stroke();
          }
        }
      }

      const previewRadius = isSelected ? 43 : 34;
      drawSectorGridPreview(ctx, s, this.planet, x, y, previewRadius, {
        selected: isSelected,
        locked: !unlocked,
      });

      ctx.save();
      ctx.fillStyle = 'rgba(5,10,14,0.82)';
      ctx.strokeStyle = unlocked ? pal.accent : '#475569';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.rect(x - 16, y + previewRadius - 8, 32, 13);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = unlocked ? '#eaf4f8' : '#64748b';
      ctx.font = '700 9px monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(this.sectors.indexOf(s) + 1).padStart(2, '0'), x, y + previewRadius - 1);
      ctx.restore();

      if (s.hazards?.length) {
        ctx.fillStyle = '#ffb84d';
        ctx.strokeStyle = '#091117';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 13, y - 16); ctx.lineTo(x + 22, y - 16); ctx.lineTo(x + 18, y - 7); ctx.closePath(); ctx.fill(); ctx.stroke();
      }

      ctx.fillStyle = unlocked ? '#eaf4f8' : '#64748b';
      ctx.font = '600 13px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.name, x, y + previewRadius + 14);

      if (stars > 0) {
        ctx.fillStyle = '#ffb84d';
        ctx.font = '12px sans-serif';
        ctx.fillText(formatStars(stars), x, y - previewRadius - 8);
      }

      this._nodeHits.push({ sector: s, x, y });
    }

    ctx.restore();
  }
}
