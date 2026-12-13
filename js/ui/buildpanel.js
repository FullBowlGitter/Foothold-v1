// js/ui/buildpanel.js
// Touch-first tower build palette and floating Confirm/Cancel placement bar.

import { getRequiredContext, getRequiredElement } from '../engine/dom.js';
import { drawTowerTierFrame } from '../engine/art.js';
import { getDamageColor } from '../engine/renderer.js';

function worldTileFree(world, x, y) {
  return !world.occupiedTiles.has(`${x},${y}`)
    && !world.blockedDynamicTiles.has(`${x},${y}`);
}
export class BuildPanel {
  constructor(world, callbacks, paletteSettings = {}) {
    this.world = world;
    this.cb = callbacks;
    this.elPalette = getRequiredElement('build-palette');
    this.elPlacementBar = getRequiredElement('placement-bar');
    this.elPlacementStatus = getRequiredElement('placement-status');
    this.btnConfirm = getRequiredElement('btn-confirm-build', HTMLButtonElement);
    this.btnCancel = getRequiredElement('btn-cancel-build', HTMLButtonElement);

    this._baseTowerDefs = (world.sector.towers || [])
      .map((id) => world.registry.towers.get(id))
      .filter((def) => def && world.isTowerUnlocked(def));
    this._paletteSettings = paletteSettings;
    this.towerDefs = [];

    this._cards = new Map();
    this._unsubs = [];

    this._onConfirm = () => this.cb.onConfirmPlacement();
    this._onCancel = () => this.cb.onCancelPlacement();
    this.btnConfirm.addEventListener('click', this._onConfirm);
    this.btnCancel.addEventListener('click', this._onCancel);

    this.applyPaletteSettings(paletteSettings);
    this._unsubs.push(world.bus.on('credits:changed', () => this.syncAffordability()));
    this.syncAffordability();
  }

  applyPaletteSettings(settings = {}) {
    this._paletteSettings = settings;
    const hidden = new Set(Array.isArray(settings.towerPaletteHidden) ? settings.towerPaletteHidden : []);
    const preferred = Array.isArray(settings.towerPaletteOrder) ? settings.towerPaletteOrder : [];
    const byId = new Map(this._baseTowerDefs.map((def) => [def.id, def]));
    const ordered = [];

    for (const id of preferred) {
      const def = byId.get(id);
      if (def) ordered.push(def);
    }
    for (const def of this._baseTowerDefs) {
      if (!preferred.includes(def.id)) ordered.push(def);
    }

    this.towerDefs = ordered.filter((def) => !hidden.has(def.id));
    this._renderPalette();
    this.syncAffordability();
  }

  _renderPalette() {
    this.elPalette.innerHTML = '';
    this._cards.clear();

    this.towerDefs.forEach((def, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tower-card';
      btn.dataset.towerId = def.id;
      btn.setAttribute('aria-pressed', 'false');
      btn.title = `${def.name} (${def.cost} CR) — ${def.description}`;

      const keySpan = document.createElement('span');
      keySpan.className = 'tower-card-key';
      keySpan.textContent = String(idx + 1);

      const icon = document.createElement('canvas');
      icon.width = 68;
      icon.height = 68;
      const ictx = getRequiredContext(icon);
      ictx.save();
      ictx.translate(34, 34);
      ictx.scale(1.45, 1.45);
      const iconTower = { angle: -Math.PI / 4, tier: 1, flash: 0, stats: def.stats, visual: { tier: 1, branchIndex: null } };
      def.draw(ictx, iconTower, 0);
      drawTowerTierFrame(ictx, iconTower, getDamageColor(def.stats.damageType, false), 0);
      ictx.restore();

      const nameEl = document.createElement('span');
      nameEl.className = 'tower-card-name';
      nameEl.textContent = def.name;

      const costEl = document.createElement('span');
      costEl.className = 'tower-card-cost';
      costEl.textContent = `${def.cost} CR`;

      const roleEl = document.createElement('span');
      roleEl.className = 'tower-card-role';
      const role = def.attack?.type === 'economy'
        ? 'ECONOMY'
        : def.attack?.splashRadius || def.attack?.splash
          ? 'AREA'
          : def.stats?.rate >= 2
            ? 'RAPID'
            : def.stats?.damage >= 30
              ? 'HEAVY'
              : 'RANGED';
      roleEl.textContent = role;

      btn.append(keySpan, icon, nameEl, roleEl, costEl);

      // Mouse and pen select immediately (including drag-placement). Touch taps select on click,
      // while pan-y lets the palette scroll instead of beginning placement on a swipe.
      let mouseActivated = false;
      btn.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch') {
          mouseActivated = false;
          return;
        }
        mouseActivated = true;
        this.cb.onSelectTowerDef(def, e);
      });
      btn.addEventListener('pointercancel', () => {
        mouseActivated = false;
      });
      btn.addEventListener('click', (e) => {
        if (e.detail === 0 || !mouseActivated) {
          this.cb.onSelectTowerDef(def);
        }
        mouseActivated = false;
      });

      this.elPalette.appendChild(btn);
      this._cards.set(def.id, btn);
    });
  }

  getDefByIndex(index) {
    return this.towerDefs[index] || null;
  }

  syncSelection(activeDefId) {
    for (const [id, btn] of this._cards.entries()) {
      const selected = id === activeDefId;
      btn.classList.toggle('selected', selected);
      btn.setAttribute('aria-pressed', String(selected));
    }
  }

  syncAffordability() {
    const cr = this.world.economy.credits;
    const nextWave = this.world.waves.getNextWaveDef();
    const incoming = new Set();
    for (const group of nextWave?.groups || []) {
      const enemy = this.world.registry.enemies.get(group.enemy);
      if (!enemy) continue;
      incoming.add(enemy.layer || 'ground');
      if ((enemy.traits || []).includes('boss')) incoming.add('boss');
    }

    for (const def of this.towerDefs) {
      const btn = this._cards.get(def.id);
      if (!btn) continue;
      btn.classList.toggle('unaffordable', cr < def.cost);
      const targetsAir = (def.targets || []).includes('air');
      const heavy = (def.stats?.damage || 0) >= 18 || incoming.has('boss');
      const recommended = (incoming.has('air') && targetsAir)
        || (incoming.has('ground') && !targetsAir)
        || heavy;
      btn.classList.toggle('recommended', Boolean(recommended));
      btn.title = `${def.name} (${def.cost} CR) — ${def.description}${recommended ? ' — Recommended against incoming wave' : ''}`;
    }
  }

  syncPlacementBar(placingDef, ghostTile, valid) {
    if (!placingDef) {
      this.elPlacementBar.classList.add('hidden');
      return;
    }
    this.elPlacementBar.classList.remove('hidden');
    if (!ghostTile) {
      this.elPlacementStatus.textContent = `${placingDef.name} (${placingDef.cost} CR) — Tap a tile`;
      this.btnConfirm.disabled = true;
    } else if (valid) {
      const ch = this.world.grid[ghostTile.y]?.[ghostTile.x];
      const bonusNote = ch === '^'
        ? ' (+15% range)'
        : ch === '*' && placingDef.attack?.type === 'economy'
          ? ' (2× income!)'
          : '';
      this.elPlacementStatus.textContent = `${placingDef.name}${bonusNote}`;
      this.elPlacementStatus.title = ch === '^'
        ? 'High ground: +15% effective tower range'
        : ch === '*'
          ? 'Resource vein: economy towers earn double income'
          : 'Valid terrain: confirm to build';
      this.btnConfirm.disabled = false;
    } else {
      let reason = 'Invalid tile';
      if (!this.world.economy.canAfford(placingDef.cost)) reason = 'Insufficient credits';
      else if (!worldTileFree(this.world, ghostTile.x, ghostTile.y)) reason = 'Tile occupied or blocked';
      else if (this.world.grid[ghostTile.y]?.[ghostTile.x] === '#') reason = 'Cliff terrain blocks placement';
      else if (this.world.grid[ghostTile.y]?.[ghostTile.x] === '~') reason = 'Water tile blocks placement';
      else if (this.world.pathTiles?.has(`${ghostTile.x},${ghostTile.y}`)) reason = 'Enemy route is blocked';
      this.elPlacementStatus.textContent = `${placingDef.name} — ${reason}`;
      this.btnConfirm.disabled = true;
    }
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs.length = 0;
    this.btnConfirm.removeEventListener('click', this._onConfirm);
    this.btnCancel.removeEventListener('click', this._onCancel);
    this.elPalette.innerHTML = '';
    this.elPlacementBar.classList.add('hidden');
  }
}
