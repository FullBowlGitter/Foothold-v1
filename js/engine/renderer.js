// js/engine/renderer.js
// Three-layer Canvas 2D renderer: pre-rendered terrain layer, entity layer, overlay layer.
// Uses DPR capped at 2 and cached offscreen glow sprites for 60 FPS on iPhone/iPad.

import { RNG } from './rng.js';
import { getRequiredContext } from './dom.js';
import { isEnemyVisible } from '../game/combat.js';
import { drawGroundShadow, drawTowerTierFrame, drawEnemyFamilyMarks, drawEnemyStateOverlay, drawPlanetTerrainKit } from './art.js';
import { computeTowerEffectiveRange } from '../game/entities.js';

if (typeof CanvasRenderingContext2D !== 'undefined' && typeof CanvasRenderingContext2D.prototype.roundRect !== 'function') {
  CanvasRenderingContext2D.prototype.roundRect = function roundRectFallback(x, y, w, h, radii) {
    const r = typeof radii === 'number' ? radii : (Array.isArray(radii) ? radii[0] : 0);
    const radius = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
    this.beginPath();
    this.moveTo(x + radius, y);
    this.lineTo(x + w - radius, y);
    this.quadraticCurveTo(x + w, y, x + w, y + radius);
    this.lineTo(x + w, y + h - radius);
    this.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    this.lineTo(x + radius, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - radius);
    this.lineTo(x, y + radius);
    this.quadraticCurveTo(x, y, x + radius, y);
    this.closePath();
  };
}

const alphaCache = new Map();
export function withAlpha(color, alpha) {
  const key = `${color}:${alpha}`;
  if (alphaCache.has(key)) return alphaCache.get(key);
  let rgba = color;
  if (typeof color === 'string') {
    if (/^#[0-9a-f]{3}$/i.test(color)) {
      const chars = color.slice(1).split('').map((c) => c + c).join('');
      rgba = `rgba(${parseInt(chars.slice(0, 2), 16)},${parseInt(chars.slice(2, 4), 16)},${parseInt(chars.slice(4, 6), 16)},${alpha})`;
    } else if (/^#[0-9a-f]{6}$/i.test(color)) {
      rgba = `rgba(${parseInt(color.slice(1, 3), 16)},${parseInt(color.slice(3, 5), 16)},${parseInt(color.slice(5, 7), 16)},${alpha})`;
    } else if (/^rgba?\(/i.test(color)) {
      const values = color.match(/[\d.]+/g);
      if (values && values.length >= 3) rgba = `rgba(${values[0]},${values[1]},${values[2]},${alpha})`;
    }
  }
  alphaCache.set(key, rgba);
  return rgba;
}

export const DAMAGE_COLORS = {
  kinetic: '#e2e8f0',
  energy: '#38d9f5',
  thermal: '#ff7a3d',
  cryo: '#7dd3fc',
  explosive: '#facc15',
  toxic: '#a3e635',
  none: '#9be564',
};

export const DAMAGE_COLORS_CB = {
  kinetic: '#ffffff',
  energy: '#56b4e9',
  thermal: '#d55e00',
  cryo: '#0072b2',
  explosive: '#f0e442',
  toxic: '#cc79a7',
  none: '#56b4e9',
};

export function getDamageColor(type, colorblind = false) {
  const map = colorblind ? DAMAGE_COLORS_CB : DAMAGE_COLORS;
  return map[type] || map.kinetic;
}

/**
 * Distinct vector shape per damage type (accessibility requirement 10.2).
 */
export function drawDamageShape(ctx, type, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.beginPath();
  switch (type) {
    case 'kinetic': // diamond
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.75, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.75, 0);
      ctx.closePath();
      ctx.fill();
      break;
    case 'energy': // 4-point star
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : r * 0.35;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case 'thermal': // flame triangle
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.85, r * 0.75);
      ctx.lineTo(-r * 0.85, r * 0.75);
      ctx.closePath();
      ctx.fill();
      break;
    case 'cryo': // hexagon
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case 'explosive': // 8-point burst
      for (let i = 0; i < 16; i++) {
        const rad = i % 2 === 0 ? r : r * 0.5;
        const a = (i * Math.PI) / 8;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case 'toxic': // hollow ring + dot
      ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(1.5, r * 0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      break;
    default:
      ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
  }
  ctx.restore();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = getRequiredContext(canvas);
    this.dpr = 1;
    this.viewW = 640;
    this.viewH = 360;

    // Layer 1: Pre-rendered static terrain
    this.terrainCanvas = document.createElement('canvas');
    this.terrainCtx = getRequiredContext(this.terrainCanvas);
    this._terrainDirty = true;

    // Cached offscreen glow sprites keyed by `${color}:${bucketRadius}`
    this._glowCache = new Map();

    // Camera state
    this.camera = {
      tileSize: 36,
      offsetX: 0,
      offsetY: 0,
      zoom: 1,
      panX: 0,
      panY: 0,
      canPan: false,
    };

    // Visual preferences & FX
    this.colorblind = false;
    this.reducedMotion = false;
    this.debug = false;
    this.shakeTime = 0;
    this.shakeDuration = 0.2;
    this.shakeMag = 0;
  }

  setPreferences({ colorblind, reducedMotion }) {
    if (typeof colorblind === 'boolean') this.colorblind = colorblind;
    if (typeof reducedMotion === 'boolean') this.reducedMotion = reducedMotion;
  }

  triggerShake(magnitude = 5, duration = 0.2) {
    if (this.reducedMotion) return;
    this.shakeMag = Math.max(this.shakeMag, magnitude);
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeDuration = Math.max(0.05, duration);
  }

  invalidateTerrain() {
    this._terrainDirty = true;
  }

  resize(world) {
    const rect = this.canvas.getBoundingClientRect();
    this.viewW = Math.max(1, Math.floor(rect.width));
    this.viewH = Math.max(1, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.viewW * this.dpr);
    this.canvas.height = Math.floor(this.viewH * this.dpr);

    if (world) {
      this._fitCamera(world);
      this._terrainDirty = true;
    }
  }

  _fitCamera(world) {
    const pad = 10;
    const availW = Math.max(100, this.viewW - pad * 2);
    const availH = Math.max(100, this.viewH - pad * 2);
    const baseTile = Math.min(availW / world.cols, availH / world.rows);

    this.camera.canPan = Boolean(world.sector.panCamera) || baseTile < 28;
    this.camera.tileSize = this.camera.canPan ? Math.max(baseTile, 28) : baseTile;
    this.camera.zoom = 1;
    this.camera.panX = 0;
    this.camera.panY = 0;
    this._updateOffsets(world);
  }

  _updateOffsets(world) {
    const ts = this.camera.tileSize * this.camera.zoom;
    const mapW = world.cols * ts;
    const mapH = world.rows * ts;
    const baseOffsetX = (this.viewW - mapW) * 0.5;
    const baseOffsetY = (this.viewH - mapH) * 0.5;

    if (this.camera.canPan) {
      const maxPanX = Math.max(0, (mapW - this.viewW) * 0.5 + 24);
      const maxPanY = Math.max(0, (mapH - this.viewH) * 0.5 + 24);
      this.camera.panX = Math.max(-maxPanX, Math.min(maxPanX, this.camera.panX));
      this.camera.panY = Math.max(-maxPanY, Math.min(maxPanY, this.camera.panY));
    } else {
      this.camera.panX = 0;
      this.camera.panY = 0;
    }

    this.camera.offsetX = baseOffsetX + this.camera.panX;
    this.camera.offsetY = baseOffsetY + this.camera.panY;
  }

  panBy(dx, dy, world) {
    if (!this.camera.canPan) return;
    this.camera.panX += dx;
    this.camera.panY += dy;
    this._updateOffsets(world);
  }

  zoomBy(factor, world) {
    if (!this.camera.canPan) return;
    const nextZoom = Math.max(1, Math.min(2.5, this.camera.zoom * factor));
    if (Math.abs(nextZoom - this.camera.zoom) > 0.02) this.invalidateTerrain();
    this.camera.zoom = nextZoom;
    this._updateOffsets(world);
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const ts = this.camera.tileSize * this.camera.zoom;
    return {
      wx: (sx - this.camera.offsetX) / ts,
      wy: (sy - this.camera.offsetY) / ts,
      sx,
      sy,
    };
  }

  worldToScreen(wx, wy) {
    const ts = this.camera.tileSize * this.camera.zoom;
    return {
      x: this.camera.offsetX + wx * ts,
      y: this.camera.offsetY + wy * ts,
    };
  }

  getGlowSprite(color, radius) {
    const bucket = Math.max(12, Math.round(radius / 4) * 4);
    const key = `${color}:${bucket}`;
    let sprite = this._glowCache.get(key);
    if (sprite) return sprite;

    const size = bucket * 2;
    sprite = document.createElement('canvas');
    sprite.width = size;
    sprite.height = size;
    const gctx = getRequiredContext(sprite);
    const grad = gctx.createRadialGradient(bucket, bucket, 1, bucket, bucket, bucket);
    grad.addColorStop(0, color);
    grad.addColorStop(0.35, withAlpha(color, 0.53));
    grad.addColorStop(1, withAlpha(color, 0));
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, size, size);
    this._glowCache.set(key, sprite);
    return sprite;
  }

  drawGlow(ctx, x, y, radius, color, alpha = 0.6) {
    const sprite = this.getGlowSprite(color, radius);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  _buildTerrainLayer(world) {
    const ts = Math.ceil(this.camera.tileSize * this.dpr);
    this.terrainCanvas.width = world.cols * ts;
    this.terrainCanvas.height = world.rows * ts;
    const ctx = this.terrainCtx;
    const pal = world.planet.palette;
    const rng = new RNG(world.sector.id);

    ctx.save();
    ctx.scale(ts, ts);

    // Base ground fill
    ctx.fillStyle = pal.ground;
    ctx.fillRect(0, 0, world.cols, world.rows);

    // Shared authored terrain motifs add a coherent visual kit to every planet.
    drawPlanetTerrainKit(ctx, world.grid, pal, rng, world.planet.id);

    // Optional planet procedural terrain routine
    if (typeof world.planet.drawTerrain === 'function') {
      world.planet.drawTerrain(ctx, world.grid, pal, rng);
    }

    // Tile features
    for (let y = 0; y < world.rows; y++) {
      for (let x = 0; x < world.cols; x++) {
        const ch = world.grid[y][x];
        // Subtle grid line
        ctx.strokeStyle = 'rgba(255,255,255,0.055)';
        ctx.lineWidth = 0.03;
        ctx.strokeRect(x, y, 1, 1);

        if (ch === '#') {
          ctx.fillStyle = 'rgba(8, 16, 12, 0.65)';
          ctx.fillRect(x + 0.06, y + 0.06, 0.88, 0.88);
          ctx.fillStyle = 'rgba(255,255,255,0.10)';
          ctx.beginPath();
          ctx.moveTo(x + 0.13, y + 0.72);
          ctx.lineTo(x + 0.5, y + 0.18);
          ctx.lineTo(x + 0.87, y + 0.72);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(8,16,12,0.72)';
          ctx.lineWidth = 0.035;
          ctx.beginPath(); ctx.moveTo(x + 0.24, y + 0.58); ctx.lineTo(x + 0.5, y + 0.31); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x + 0.5, y + 0.31); ctx.lineTo(x + 0.76, y + 0.58); ctx.stroke();
        } else if (ch === '~') {
          ctx.fillStyle = pal.water || '#153b4f';
          ctx.fillRect(x, y, 1, 1);
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(x + 0.06, y + 0.06, 0.88, 0.12);
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
          ctx.lineWidth = 0.04;
          ctx.beginPath();
          ctx.moveTo(x + 0.15, y + 0.4);
          ctx.quadraticCurveTo(x + 0.5, y + 0.28, x + 0.85, y + 0.4);
          ctx.moveTo(x + 0.15, y + 0.72);
          ctx.quadraticCurveTo(x + 0.5, y + 0.6, x + 0.85, y + 0.72);
          ctx.stroke();
        } else if (ch === '^') {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
          ctx.fillRect(x + 0.04, y + 0.04, 0.92, 0.92);
          ctx.strokeStyle = withAlpha(pal.accent, 0.4);
          ctx.lineWidth = 0.045;
          ctx.strokeRect(x + 0.08, y + 0.08, 0.84, 0.84);
          // Upward chevron marker for high ground (+15% range)
          ctx.beginPath();
          ctx.moveTo(x + 0.34, y + 0.58);
          ctx.lineTo(x + 0.5, y + 0.38);
          ctx.lineTo(x + 0.66, y + 0.58);
          ctx.stroke();
        } else if (ch === '*') {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.12)';
          ctx.fillRect(x + 0.04, y + 0.04, 0.92, 0.92);
          ctx.strokeStyle = '#facc1588';
          ctx.lineWidth = 0.045;
          ctx.beginPath();
          ctx.moveTo(x + 0.5, y + 0.22);
          ctx.lineTo(x + 0.72, y + 0.5);
          ctx.lineTo(x + 0.5, y + 0.78);
          ctx.lineTo(x + 0.28, y + 0.5);
          ctx.closePath();
          ctx.stroke();
        }
      }
    }

    // Draw authored paths
    for (const route of world.routes.values()) {
      const pts = route.waypoints;
      if (pts.length < 2) continue;

      if (route.airOnly) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 217, 245, 0.22)';
        ctx.setLineDash([0.25, 0.25]);
        ctx.lineWidth = 0.12;
        ctx.beginPath();
        ctx.moveTo(pts[0][0] + 0.5, pts[0][1] + 0.5);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i][0] + 0.5, pts[i][1] + 0.5);
        }
        ctx.stroke();
        ctx.restore();
        continue;
      }

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,0.32)';
      ctx.lineWidth = 0.76;
      ctx.beginPath();
      ctx.moveTo(pts[0][0] + 0.5, pts[0][1] + 0.5);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i][0] + 0.5, pts[i][1] + 0.5);
      }
      ctx.stroke();

      ctx.strokeStyle = pal.path;
      ctx.lineWidth = 0.62;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 0.055;
      ctx.setLineDash([]);
      ctx.stroke();

      // Directional flow chevrons keep the route readable at 50% zoom.
      ctx.strokeStyle = 'rgba(234,244,248,0.28)';
      ctx.lineWidth = 0.05;
      ctx.setLineDash([]);
      for (let i = 1; i < pts.length; i++) {
        const px = (pts[i - 1][0] + pts[i][0]) * 0.5 + 0.5;
        const py = (pts[i - 1][1] + pts[i][1]) * 0.5 + 0.5;
        ctx.beginPath();
        ctx.moveTo(px - 0.12, py - 0.12);
        ctx.lineTo(px, py);
        ctx.lineTo(px - 0.12, py + 0.12);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Distinct expedition spawn gates and approach telemetry.
    for (const sp of world.sector.spawns) {
      const sx = sp.pos[0] + 0.5;
      const sy = sp.pos[1] + 0.5;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = 'rgba(255, 92, 108, 0.30)';
      ctx.strokeStyle = '#ff5c6c';
      ctx.lineWidth = 0.055;
      ctx.beginPath(); ctx.moveTo(-0.46, -0.34); ctx.lineTo(-0.46, 0.34); ctx.lineTo(-0.18, 0.46); ctx.lineTo(0.18, 0.46); ctx.lineTo(0.46, 0.34); ctx.lineTo(0.46, -0.34); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(9,17,23,0.82)';
      ctx.fillRect(-0.28, -0.24, 0.56, 0.48);
      ctx.strokeStyle = '#eaf4f8';
      ctx.lineWidth = 0.035;
      ctx.beginPath(); ctx.moveTo(-0.18, -0.12); ctx.lineTo(0.18, 0); ctx.lineTo(-0.18, 0.12); ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    this._terrainDirty = false;
  }

  render(world, uiState, alpha, frameMs) {
    const ctx = this.ctx;
    const dpr = this.dpr;

    if (this._terrainDirty) {
      this._buildTerrainLayer(world);
    }

    // Decay screen shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - Math.min(0.05, (frameMs || 16.6) / 1000));
      const amt = this.shakeMag * (this.shakeTime / this.shakeDuration);
      const shakePhase = this.shakeTime * 54;
      shakeX = Math.sin(shakePhase) * amt;
      shakeY = Math.cos(shakePhase * 1.37) * amt;
      if (this.shakeTime <= 0) this.shakeMag = 0;
    }

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background sky
    ctx.fillStyle = world.planet.palette.sky || '#091117';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    const ts = this.camera.tileSize * this.camera.zoom;
    const ox = this.camera.offsetX + shakeX;
    const oy = this.camera.offsetY + shakeY;

    // Layer 1: Pre-rendered terrain blit
    ctx.drawImage(this.terrainCanvas, ox, oy, world.cols * ts, world.rows * ts);

    const time = world.time;

    // Planet horizon and restrained biome atmosphere frame the battlefield.
    const horizonY = oy + ts * 0.42;
    const horizon = ctx.createLinearGradient(0, horizonY - ts * 0.8, 0, horizonY + ts * 0.8);
    horizon.addColorStop(0, withAlpha(world.planet.palette.accent, 0));
    horizon.addColorStop(0.5, withAlpha(world.planet.palette.atmosphere || world.planet.palette.accent, 0.16));
    horizon.addColorStop(1, withAlpha(world.planet.palette.accent, 0));
    ctx.fillStyle = horizon;
    ctx.fillRect(ox, horizonY - ts * 0.8, world.cols * ts, ts * 1.6);
    this._drawAmbientField(ctx, world, ox, oy, ts, time);

    // Dynamic blocked hazard tiles (e.g., Kepler's Rest overgrowth)
    for (const { x: tx, y: ty } of world.blockedDynamicTiles.values()) {
      const px = ox + tx * ts;
      const py = oy + ty * ts;
      ctx.fillStyle = 'rgba(46, 125, 50, 0.72)';
      ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
      ctx.strokeStyle = world.planet.palette.accent;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 3, py + 3, ts - 6, ts - 6);
    }

    // Layer 2: Entities (outposts, towers, enemies, projectiles, effects)

    // Outposts (live glow allowed for few key structures)
    for (const op of world.outposts) {
      const cx = ox + (op.x + 0.5) * ts;
      const cy = oy + (op.y + 0.5) * ts;
      const alive = op.integrity > 0;
      const color = !alive ? '#55606e' : op.critical ? world.planet.palette.accent : '#38d9f5';

      ctx.save();
      ctx.translate(cx, cy);
      if (alive) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 14;
      }
      const r = ts * 0.42;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = '#112229';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = color;
      ctx.stroke();

      // Integrity text
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${Math.max(10, Math.floor(ts * 0.3))}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(Math.max(0, Math.ceil(op.integrity))), 0, 1);

      if (alive) {
        ctx.strokeStyle = withAlpha(color, 0.68);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-r * 1.12, r * 0.58); ctx.lineTo(-r * 1.12, r * 0.82); ctx.lineTo(-r * 0.82, r * 0.82);
        ctx.moveTo(r * 1.12, r * 0.58); ctx.lineTo(r * 1.12, r * 0.82); ctx.lineTo(r * 0.82, r * 0.82);
        ctx.stroke();
        ctx.fillStyle = '#eaf4f8';
        ctx.fillRect(-1.2, -r * 1.18, 2.4, r * 0.34);
      }
      ctx.restore();
    }

    // Towers
    for (const tower of world.towers) {
      const cx = ox + (tower.x + tower.w * 0.5) * ts;
      const cy = oy + (tower.y + tower.h * 0.5) * ts;
      const dmgColor = getDamageColor(tower.stats.damageType, this.colorblind);

      // Cached glow sprite
      this.drawGlow(ctx, cx, cy, ts * 0.62, dmgColor, tower.flash > 0 ? 0.8 : 0.35);

      drawGroundShadow(ctx, cx, cy + ts * 0.28, ts * 0.29, ts * 0.11);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(ts / 40, ts / 40);
      if (!this.reducedMotion && tower.flash > 0) ctx.translate(-1.8, 0.6);
      tower.def.draw(ctx, tower, this.reducedMotion ? 0 : time);
      drawTowerTierFrame(ctx, tower, dmgColor, this.reducedMotion ? 0 : time);

      if (!this.reducedMotion && tower.cooldown > 0) {
        const rate = Math.max(0.05, tower.stats.rate || 1);
        const charge = Math.max(0, Math.min(1, 1 - tower.cooldown * rate));
        ctx.save();
        ctx.strokeStyle = withAlpha(dmgColor, 0.42 + charge * 0.48);
        ctx.lineWidth = 1.4;
        ctx.setLineDash([3, 2]);
        ctx.beginPath();
        ctx.arc(0, 0, 18 + charge * 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * charge);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      if (tower.disabledTimer > 0) {
        ctx.strokeStyle = '#ffb84d';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([3, 2]);
        ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();

    }

    // Enemies (interpolated between fixed sim steps)
    for (const enemy of world.enemies) {
      if (!enemy.alive) continue;
      const ix = enemy.prevX + (enemy.x - enemy.prevX) * alpha;
      const iy = enemy.prevY + (enemy.y - enemy.prevY) * alpha;
      const cx = ox + ix * ts;
      const cy = oy + iy * ts;
      const isBoss = enemy.traits.includes('boss');
      const isUndetected = !isEnemyVisible(enemy, world);

      // Air shadow
      if (enemy.layer === 'air') {
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + ts * 0.28, ts * 0.24, ts * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (enemy.layer !== 'air') {
        drawGroundShadow(ctx, cx, cy + ts * 0.24, ts * (isBoss ? 0.34 : 0.23), ts * (isBoss ? 0.15 : 0.09));
      }

      // Status aura glow
      if (!isUndetected && enemy.statuses.has('slow')) {
        this.drawGlow(ctx, cx, cy, ts * 0.46, getDamageColor('cryo', this.colorblind), 0.55);
      }
      if (!isUndetected && enemy.statuses.has('burn')) {
        this.drawGlow(ctx, cx, cy, ts * 0.46, getDamageColor('thermal', this.colorblind), 0.55);
      }

      ctx.save();
      ctx.translate(cx, cy);
      if (isBoss) {
        ctx.shadowColor = enemy.phase >= 2 ? '#ff5c6c' : '#9be564';
        ctx.shadowBlur = 16;
      }
      if (isUndetected) {
        ctx.globalAlpha = 0.12;
      } else if (enemy.hitFlash > 0) {
        ctx.globalAlpha = 0.85;
      }
      ctx.scale(ts / 40, ts / 40);
      enemy.def.draw(ctx, enemy, this.reducedMotion ? 0 : time);
      drawEnemyFamilyMarks(ctx, enemy.def, enemy, this.reducedMotion);
      drawEnemyStateOverlay(ctx, enemy.def, enemy, this.reducedMotion);
      ctx.restore();
      if (isUndetected) continue;

      // Shield ring
      if (enemy.shield > 0) {
        ctx.strokeStyle = getDamageColor('energy', this.colorblind);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, ts * (isBoss ? 0.52 : 0.34), 0, Math.PI * 2);
        ctx.stroke();
      }

      if (!this.reducedMotion && enemy.maxShield > 0 && enemy.shield <= 0 && enemy.sinceLastHit < 0.45) {
        ctx.save();
        ctx.globalAlpha = 1 - enemy.sinceLastHit / 0.45;
        ctx.strokeStyle = getDamageColor('energy', this.colorblind);
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(cx, cy, ts * (isBoss ? 0.58 : 0.39), 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      if (!isUndetected && enemy.statuses.size > 0) {
        ctx.save();
        ctx.font = `700 ${Math.max(8, Math.floor(ts * 0.22))}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        const symbols = [];
        if (enemy.statuses.has('burn')) symbols.push('!');
        if (enemy.statuses.has('slow')) symbols.push('▼');
        if (enemy.statuses.has('stun')) symbols.push('×');
        if (enemy.statuses.has('corrode')) symbols.push('◇');
        if (enemy.statuses.has('reveal')) symbols.push('◎');
        ctx.fillStyle = 'rgba(9,17,23,0.82)';
        const statusY = cy - ts * (isBoss ? 0.78 : 0.58);
        ctx.fillRect(cx - ts * 0.22, statusY - ts * 0.12, ts * 0.44, ts * 0.16);
        ctx.fillStyle = '#eaf4f8';
        ctx.fillText(symbols.join(' '), cx, statusY);
        ctx.restore();
      }

      // Health & Shield bar
      const bw = isBoss ? ts * 1.1 : ts * 0.64;
      const bh = isBoss ? 6 : 4;
      const bx = cx - bw * 0.5;
      const by = cy - ts * (isBoss ? 0.62 : 0.42);
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      const hpFrac = Math.max(0, enemy.hp / enemy.maxHp);
      ctx.fillStyle = hpFrac > 0.5 ? '#9be564' : hpFrac > 0.25 ? '#ffb84d' : '#ff5c6c';
      ctx.fillRect(bx, by, bw * hpFrac, bh);
      if (enemy.maxShield > 0 && enemy.shield > 0) {
        ctx.fillStyle = getDamageColor('energy', this.colorblind);
        ctx.fillRect(bx, by - 3, bw * Math.max(0, enemy.shield / enemy.maxShield), 2);
      }
    }

    // Projectiles
    for (const p of world.projectiles.active) {
      const ix = p.prevX + (p.x - p.prevX) * alpha;
      const iy = p.prevY + (p.y - p.prevY) * alpha;
      const cx = ox + ix * ts;
      const cy = oy + iy * ts;
      const col = getDamageColor(p.damageType, this.colorblind);
      const pcx = ox + p.prevX * ts;
      const pcy = oy + p.prevY * ts;
      ctx.save();
      ctx.strokeStyle = withAlpha(col, 0.48);
      ctx.lineWidth = Math.max(1.2, ts * 0.035);
      ctx.beginPath(); ctx.moveTo(pcx, pcy); ctx.lineTo(cx, cy); ctx.stroke();
      ctx.restore();
      this.drawGlow(ctx, cx, cy, ts * 0.28, col, 0.7);
      drawDamageShape(ctx, p.damageType, cx, cy, Math.max(3.5, ts * (p.radius || 0.13)), col);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx, cy, Math.max(1.2, ts * 0.035), 0, Math.PI * 2); ctx.fill();
    }

    // Transient visual effects (chain arcs, rings, explosions, orbital beams)
    for (const fx of world.effects) {
      const frac = Math.max(0, fx.ttl / fx.maxTtl);
      const col = fx.color || getDamageColor(fx.damageType, this.colorblind);
      ctx.save();
      ctx.globalAlpha = frac;
      if (fx.kind === 'lightning' && fx.points && fx.points.length >= 2) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(ox + fx.points[0].x * ts, oy + fx.points[0].y * ts);
        for (let i = 1; i < fx.points.length; i++) {
          ctx.lineTo(ox + fx.points[i].x * ts, oy + fx.points[i].y * ts);
        }
        ctx.stroke();
      } else if (fx.kind === 'cone') {
        ctx.fillStyle = col;
        ctx.globalAlpha = frac * 0.32;
        ctx.beginPath();
        ctx.moveTo(ox + fx.x * ts, oy + fx.y * ts);
        ctx.arc(
          ox + fx.x * ts,
          oy + fx.y * ts,
          fx.radius * ts,
          fx.angle - fx.spread / 2,
          fx.angle + fx.spread / 2
        );
        ctx.closePath();
        ctx.fill();
      } else if (fx.kind === 'beam') {
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = col;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(ox + fx.x1 * ts, oy + fx.y1 * ts);
        ctx.lineTo(ox + fx.x2 * ts, oy + fx.y2 * ts);
        ctx.stroke();
      } else if (fx.kind === 'ring') {
        const cx = ox + fx.x * ts;
        const cy = oy + fx.y * ts;
        const r = fx.radius * (1 - frac * 0.45) * ts;
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(cx, cy, Math.max(2, r), 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = frac * 0.45;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx, cy, Math.max(2, r * 0.68), 0, Math.PI * 2); ctx.stroke();
      } else if (fx.kind === 'blast') {
        const cx = ox + fx.x * ts;
        const cy = oy + fx.y * ts;
        const r = fx.radius * ts;
        this.drawGlow(ctx, cx, cy, r * 1.15, col, frac * 0.85);
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, r * (1.15 - frac * 0.4), 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = frac * 0.72;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(cx, cy, Math.max(1.5, r * 0.12 * frac), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Particles
    if (!this.reducedMotion) {
      for (const pt of world.particles.active) {
        const frac = Math.max(0, pt.ttl / pt.maxTtl);
        ctx.globalAlpha = frac;
        ctx.fillStyle = pt.color;
        ctx.fillRect(ox + pt.x * ts - pt.size * 0.5, oy + pt.y * ts - pt.size * 0.5, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;
    }

    // Floating text
    for (const ft of world.floatingTexts.active) {
      const frac = Math.max(0, ft.ttl / ft.maxTtl);
      ctx.save();
      ctx.globalAlpha = frac;
      ctx.font = `700 ${Math.max(11, Math.floor(ts * 0.3))}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ox + ft.x * ts, oy + ft.y * ts);
      ctx.restore();
    }

    // Layer 3: Interactive overlays (selection ring, placement ghost, ability reticle, keyboard cursor, debug)
    if (uiState.selectedTower) {
      const t = uiState.selectedTower;
      const cx = ox + (t.x + t.w * 0.5) * ts;
      const cy = oy + (t.y + t.h * 0.5) * ts;
      this._drawRangeRing(ctx, cx, cy, t.effectiveRange * ts, t.stats.minRange ? t.stats.minRange * ts : 0, '#38d9f5');
    }

    if (uiState.selectedEnemy && uiState.selectedEnemy.alive) {
      const e = uiState.selectedEnemy;
      const cx = ox + e.x * ts;
      const cy = oy + e.y * ts;
      ctx.strokeStyle = '#ff5c6c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, ts * 0.45, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Placement ghost
    if (uiState.placingTower && uiState.ghostTile) {
      const def = uiState.placingTower;
      const { x: gx, y: gy } = uiState.ghostTile;
      const [tw, th] = def.size || [1, 1];
      const valid = world.canPlaceTower(def, gx, gy);
      const cx = ox + (gx + tw * 0.5) * ts;
      const cy = oy + (gy + th * 0.5) * ts;
      const tint = valid ? '#9be564' : '#ff5c6c';

      const tileChar = world.grid[gy]?.[gx];
      const range = computeTowerEffectiveRange(def, tileChar, world.techBonuses, 1);
      if (range > 0) {
        this._drawRangeRing(ctx, cx, cy, range * ts, (def.stats.minRange || 0) * ts, tint);
      }

      ctx.save();
      ctx.fillStyle = valid ? 'rgba(155, 229, 100, 0.28)' : 'rgba(255, 92, 108, 0.3)';
      ctx.strokeStyle = tint;
      ctx.lineWidth = 2;
      ctx.fillRect(ox + gx * ts, oy + gy * ts, tw * ts, th * ts);
      ctx.strokeRect(ox + gx * ts, oy + gy * ts, tw * ts, th * ts);

      ctx.translate(cx, cy);
      ctx.globalAlpha = 0.78;
      ctx.scale(ts / 40, ts / 40);
      const ghostTower = { angle: 0, tier: 1, flash: 0, stats: def.stats, visual: { tier: 1, branchIndex: null } };
      def.draw(ctx, ghostTower, time);
      drawTowerTierFrame(ctx, ghostTower, getDamageColor(def.stats.damageType, this.colorblind), this.reducedMotion ? 0 : time);
      ctx.restore();
    }

    // Orbital ability reticle
    if (uiState.targetingAbility && uiState.abilityCursor) {
      const ab = uiState.targetingAbility;
      const cx = ox + uiState.abilityCursor.x * ts;
      const cy = oy + uiState.abilityCursor.y * ts;
      const color = ab.visual?.color || '#ff7a3d';
      const radius = (ab.radius || 2.5) * ts;
      this._drawRangeRing(ctx, cx, cy, radius, 0, color);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.reducedMotion ? 0 : time * 0.45);
      ctx.strokeStyle = '#eaf4f8';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(0, 0, radius * 0.86, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * radius * 0.82, Math.sin(a) * radius * 0.82);
        ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 0, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Keyboard navigation cursor
    if (uiState.keyboardCursor) {
      const { x, y } = uiState.keyboardCursor;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(ox + x * ts + 2, oy + y * ts + 2, ts - 4, ts - 4);
      ctx.setLineDash([]);
    }

    // Debug overlay (?debug)
    if (this.debug) {
      this._renderDebug(ctx, world, ox, oy, ts, frameMs);
    }

    ctx.restore();
  }

  _drawAmbientField(ctx, world, ox, oy, ts, time) {
    if (this.reducedMotion) return;
    const motif = world.planet.visual?.motif || 'terrain';
    const count = motif === 'jungle' || motif === 'fungus' ? 18 : motif === 'cloud' || motif === 'mist' ? 10 : 14;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < count; i++) {
      const spanX = world.cols * ts;
      const spanY = world.rows * ts;
      const x = ((i * 83.17 + time * (motif === 'ash' ? 7 : 3)) % 101) / 101;
      let y = ((i * 47.31 + time * (motif === 'heat' ? 1.8 : 0.6)) % 97) / 97;
      if (motif === 'ash') y = ((i * 47.31 - time * 4.2) % 97 + 97) % 97 / 97;
      if (motif === 'heat') y = (y + Math.sin(time * 2 + i) * 0.012) % 1;
      const px = ox + x * spanX;
      const py = oy + y * spanY;
      if (motif === 'jungle' || motif === 'fungus') {
        ctx.fillStyle = withAlpha(world.planet.palette.accent, 0.32);
        ctx.beginPath(); ctx.arc(px, py, Math.max(1, ts * 0.025), 0, Math.PI * 2); ctx.fill();
      } else if (motif === 'ice') {
        ctx.fillStyle = 'rgba(125,211,252,0.38)';
        ctx.fillRect(px, py, Math.max(1, ts * 0.025), Math.max(1, ts * 0.025));
      } else if (motif === 'reef' || motif === 'water') {
        ctx.strokeStyle = 'rgba(125,211,252,0.30)';
        ctx.beginPath(); ctx.moveTo(px - ts * 0.05, py); ctx.lineTo(px + ts * 0.05, py); ctx.stroke();
      } else {
        ctx.fillStyle = withAlpha(world.planet.palette.atmosphere || world.planet.palette.accent, 0.24);
        ctx.beginPath(); ctx.arc(px, py, Math.max(0.8, ts * (motif === 'cloud' ? 0.07 : 0.018)), 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawRangeRing(ctx, cx, cy, radiusPx, minRadiusPx, color) {
    ctx.save();
    ctx.fillStyle = withAlpha(color, 0.1);
    ctx.strokeStyle = withAlpha(color, 0.73);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, radiusPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (minRadiusPx > 0) {
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#ff5c6caa';
      ctx.beginPath();
      ctx.arc(cx, cy, minRadiusPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  _renderDebug(ctx, world, ox, oy, ts, _frameMs) {
    ctx.save();
    // Draw exact waypoint lines and nodes
    for (const route of world.routes.values()) {
      ctx.strokeStyle = '#ffb84d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      route.waypoints.forEach((pt, idx) => {
        const px = ox + (pt[0] + 0.5) * ts;
        const py = oy + (pt[1] + 0.5) * ts;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }
    // Tower ranges
    for (const t of world.towers) {
      if (t.effectiveRange > 0) {
        ctx.strokeStyle = 'rgba(255, 184, 77, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(ox + (t.x + 0.5) * ts, oy + (t.y + 0.5) * ts, t.effectiveRange * ts, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
