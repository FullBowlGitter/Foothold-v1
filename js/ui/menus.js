// js/ui/menus.js
// Tech Tree screen, Settings & Save Export/Import modal, Pause/End modals, Title summary.

import { createDefaultSave, exportSaveString, importSaveString } from '../engine/storage.js';

import { getRequiredElement } from '../engine/dom.js';
import { escapeHtml } from './dom.js';
export class TechTreeView {
  constructor(registry, getSave, callbacks) {
    this.registry = registry;
    this.getSave = getSave;
    this.cb = callbacks;

    this.elGrid = getRequiredElement('tech-grid');
    this.elRd = getRequiredElement('tech-rd-count');
    this.elName = getRequiredElement('tech-node-name');
    this.elDesc = getRequiredElement('tech-node-desc');
    this.elMeta = getRequiredElement('tech-node-meta');
    this.btnBuy = getRequiredElement('btn-tech-buy', HTMLButtonElement);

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
          <span class="muted">${escapeHtml(node.category || 'Tech')}</span>
          <span>${isUnlocked ? 'UNLOCKED' : `${Number(node.cost) || 0} RD`}</span>
        </div>
        <div class="tech-node-title">${escapeHtml(node.name)}</div>
        <div class="small muted">${escapeHtml(node.description)}</div>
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
      ${reqNames.length ? `<span class="stat-chip">Requires: ${escapeHtml(reqNames.join(', '))}</span>` : ''}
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

    this.el = getRequiredElement('modal-settings');
    this.chkWait = getRequiredElement('set-wait-waves', HTMLInputElement);
    this.chkColorblind = getRequiredElement('set-colorblind', HTMLInputElement);
    this.chkReduced = getRequiredElement('set-reduced-motion', HTMLInputElement);
    this.chkLargeText = getRequiredElement('set-large-text', HTMLInputElement);
    this.chkSound = getRequiredElement('set-sound', HTMLInputElement);
    this.chkTutorials = getRequiredElement('set-tutorials', HTMLInputElement);
    this.chkTurso = getRequiredElement('set-turso-enabled', HTMLInputElement);
    this.txtTursoUrl = getRequiredElement('set-turso-url', HTMLInputElement);
    this.txtTursoToken = getRequiredElement('set-turso-token', HTMLInputElement);
    this.tursoMsg = getRequiredElement('turso-connection-msg');
    this.txtIo = getRequiredElement('save-io-text', HTMLTextAreaElement);
    this.elMsg = getRequiredElement('save-io-msg');

    this.closeButton = getRequiredElement('btn-settings-close', HTMLButtonElement);
    this.closeButton.addEventListener('click', () => this.close());
    this.el.addEventListener('keydown', (event) => this._onKeyDown(event));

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
    bindSetting(this.chkTutorials, 'tutorials');

    getRequiredElement('btn-replay-tutorial').addEventListener('click', () => {
      this.close();
      this.cb.onReplayTutorial?.();
    });

    getRequiredElement('btn-turso-connect').addEventListener('click', async () => {
      this.tursoMsg.textContent = 'Connecting...';
      try {
        const result = await this.cb.onConfigureTurso?.({
          enabled: this.chkTurso.checked,
          url: this.txtTursoUrl.value,
          token: this.txtTursoToken.value,
        });
        this.tursoMsg.textContent = result?.message || 'Turso settings saved.';
      } catch (err) {
        this.tursoMsg.textContent = `Turso connection failed: ${err.message}`;
      }
    });

    getRequiredElement('btn-turso-disconnect').addEventListener('click', () => {
      this.chkTurso.checked = false;
      this.txtTursoUrl.value = '';
      this.txtTursoToken.value = '';
      this.cb.onConfigureTurso?.({ enabled: false, url: '', token: '' });
      this.tursoMsg.textContent = 'Cloud sync disconnected; local saves remain active.';
    });

    getRequiredElement('btn-export-save').addEventListener('click', () => {
      const str = exportSaveString(this.getSave());
      this.txtIo.value = str;
      this.txtIo.select();
      navigator.clipboard?.writeText(str).catch(() => {});
      this.elMsg.textContent = 'Save exported to box (and copied if permitted).';
    });

    getRequiredElement('btn-import-save').addEventListener('click', () => {
      try {
        const imported = importSaveString(this.txtIo.value);
        this.cb.onReplaceSave(imported);
        this._syncInputs();
        this.elMsg.textContent = 'Save imported successfully!';
      } catch (err) {
        this.elMsg.textContent = `Import failed: ${err.message}`;
      }
    });

    getRequiredElement('btn-reset-save').addEventListener('click', () => {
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
    if (!this.el.classList.contains('hidden')) return;
    this._confirmReset = false;
    this._opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.elMsg.textContent = '';
    this.tursoMsg.textContent = '';
    this._syncInputs();
    this.el.classList.remove('hidden');

    const parent = this.el.parentElement;
    /** @type {{ element: HTMLElement, wasInert: boolean }[]} */
    this._inertSiblings = [];
    for (const element of parent?.children || []) {
      if (!(element instanceof HTMLElement) || element === this.el) continue;
      this._inertSiblings.push({ element, wasInert: Boolean(element.inert) });
      element.inert = true;
    }
    this.closeButton.focus();
  }

  close() {
    if (this.el.classList.contains('hidden')) return;
    this.el.classList.add('hidden');
    for (const { element, wasInert } of this._inertSiblings || []) element.inert = wasInert;
    this._inertSiblings = [];
    this._opener?.focus();
    this._opener = null;
  }

  sync() {
    this._syncInputs();
  }

  _onKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }
    if (event.key !== 'Tab') return;

    /** @type {HTMLElement[]} */
    const focusable = [];
    for (const element of this.el.querySelectorAll('button, input, textarea, select, a[href], [tabindex]:not([tabindex="-1"])')) {
      if (element instanceof HTMLElement && !element.matches(':disabled') && !element.closest('.hidden')) {
        focusable.push(element);
      }
    }
    if (!focusable.length) {
      event.preventDefault();
      return;
    }

    const first = focusable[0];
    const last = /** @type {HTMLElement} */ (focusable[focusable.length - 1]);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  _syncInputs() {
    const s = this.getSave().settings;
    this.chkWait.checked = Boolean(s.waitBetweenWaves);
    this.chkColorblind.checked = Boolean(s.colorblind);
    this.chkReduced.checked = Boolean(s.reducedMotion);
    this.chkLargeText.checked = Boolean(s.largeText);
    this.chkSound.checked = Boolean(s.sound);
    this.chkTutorials.checked = s.tutorials !== false;
    this.chkTurso.checked = Boolean(s.tursoEnabled);
    this.txtTursoUrl.value = s.tursoUrl || '';
    this.txtTursoToken.value = globalThis.sessionStorage?.getItem('foothold.tursoToken') || '';
  }
}
