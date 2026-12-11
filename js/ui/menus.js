// js/ui/menus.js
// Tech Tree screen, Settings & Save Export/Import modal, Pause/End modals, Title summary.

import { createDefaultSave, exportSaveString, importSaveString } from '../engine/storage.js';

export class TechTreeView {
  constructor(registry, getSave, callbacks) {
    this.registry = registry;
    this.getSave = getSave;
    this.cb = callbacks;

    this.elGrid = document.getElementById('tech-grid');
    this.elRd = document.getElementById('tech-rd-count');
    this.elName = document.getElementById('tech-node-name');
    this.elDesc = document.getElementById('tech-node-desc');
    this.elMeta = document.getElementById('tech-node-meta');
    this.btnBuy = document.getElementById('btn-tech-buy');

    this.selected = registry.manifest.tech[0] || null;
    this.btnBuy.addEventListener('click', () => {
      if (!this.selected) return;
      if (this.cb.onPurchaseTech(this.selected)) {
        this.render();
      }
    });
  }

  show() {
    this.render();
  }

  render() {
    const save = this.getSave();
    const unlocked = new Set(save.unlockedTech);
    this.elRd.textContent = String(save.researchData);
    this.elGrid.innerHTML = '';

    for (const node of this.registry.manifest.tech) {
      const isUnlocked = unlocked.has(node.id);
      const prereqsMet = (node.requires || []).every((r) => unlocked.has(r));

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `tech-node-card ${isUnlocked ? 'unlocked' : prereqsMet ? '' : 'locked'} ${this.selected?.id === node.id ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="tech-node-top">
          <span class="muted">${node.category || 'Tech'}</span>
          <span>${isUnlocked ? 'UNLOCKED' : `${node.cost} RD`}</span>
        </div>
        <div class="tech-node-title">${node.name}</div>
        <div class="small muted">${node.description}</div>
      `;
      card.addEventListener('click', () => {
        this.selected = node;
        this.render();
      });
      this.elGrid.appendChild(card);
    }

    this._syncDetail(save, unlocked);
  }

  _syncDetail(save, unlocked) {
    const n = this.selected;
    if (!n) return;
    const isUnlocked = unlocked.has(n.id);
    const prereqsMet = (n.requires || []).every((r) => unlocked.has(r));
    const canAfford = save.researchData >= n.cost;

    this.elName.textContent = n.name;
    this.elDesc.textContent = n.description;

    const reqNames = (n.requires || []).map((id) => this.registry.tech.get(id)?.name || id);
    this.elMeta.innerHTML = `
      <span class="stat-chip">Cost: ${n.cost} RD</span>
      <span class="stat-chip">${isUnlocked ? 'Status: Active' : prereqsMet ? 'Status: Available' : 'Status: Locked'}</span>
      ${reqNames.length ? `<span class="stat-chip">Requires: ${reqNames.join(', ')}</span>` : ''}
    `;

    if (isUnlocked) {
      this.btnBuy.classList.add('hidden');
    } else {
      this.btnBuy.classList.remove('hidden');
      this.btnBuy.disabled = !prereqsMet || !canAfford;
      this.btnBuy.textContent = !prereqsMet
        ? 'Prerequisites Required'
        : !canAfford
          ? `Need ${n.cost} RD`
          : `Research (${n.cost} RD)`;
    }
  }
}

export class SettingsModal {
  constructor(getSave, callbacks) {
    this.getSave = getSave;
    this.cb = callbacks;

    this.el = document.getElementById('modal-settings');
    this.chkWait = document.getElementById('set-wait-waves');
    this.chkColorblind = document.getElementById('set-colorblind');
    this.chkReduced = document.getElementById('set-reduced-motion');
    this.chkLargeText = document.getElementById('set-large-text');
    this.chkSound = document.getElementById('set-sound');
    this.txtIo = document.getElementById('save-io-text');
    this.elMsg = document.getElementById('save-io-msg');

    document.getElementById('btn-settings-close').addEventListener('click', () => this.close());

    const bindSetting = (el, key) => {
      el.addEventListener('change', () => {
        this.cb.onUpdateSetting(key, el.checked);
      });
    };
    bindSetting(this.chkWait, 'waitBetweenWaves');
    bindSetting(this.chkColorblind, 'colorblind');
    bindSetting(this.chkReduced, 'reducedMotion');
    bindSetting(this.chkLargeText, 'largeText');
    bindSetting(this.chkSound, 'sound');

    document.getElementById('btn-export-save').addEventListener('click', () => {
      const str = exportSaveString(this.getSave());
      this.txtIo.value = str;
      this.txtIo.select();
      navigator.clipboard?.writeText(str).catch(() => {});
      this.elMsg.textContent = 'Save exported to box (and copied if permitted).';
    });

    document.getElementById('btn-import-save').addEventListener('click', () => {
      try {
        const imported = importSaveString(this.txtIo.value);
        this.cb.onReplaceSave(imported);
        this._syncInputs();
        this.elMsg.textContent = 'Save imported successfully!';
      } catch (err) {
        this.elMsg.textContent = `Import failed: ${err.message}`;
      }
    });

    document.getElementById('btn-reset-save').addEventListener('click', () => {
      if (this._confirmReset) {
        this._confirmReset = false;
        this.cb.onReplaceSave(createDefaultSave());
        this._syncInputs();
        this.elMsg.textContent = 'Campaign progress reset.';
      } else {
        this._confirmReset = true;
        this.elMsg.textContent = 'Tap "Reset Progress" again to confirm wiping all save data.';
        setTimeout(() => { this._confirmReset = false; }, 4000);
      }
    });
  }

  open() {
    this._confirmReset = false;
    this.elMsg.textContent = '';
    this._syncInputs();
    this.el.classList.remove('hidden');
  }

  close() {
    this.el.classList.add('hidden');
  }

  _syncInputs() {
    const s = this.getSave().settings;
    this.chkWait.checked = Boolean(s.waitBetweenWaves);
    this.chkColorblind.checked = Boolean(s.colorblind);
    this.chkReduced.checked = Boolean(s.reducedMotion);
    this.chkLargeText.checked = Boolean(s.largeText);
    this.chkSound.checked = Boolean(s.sound);
  }
}
