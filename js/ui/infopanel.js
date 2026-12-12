// js/ui/infopanel.js
// Inspector bottom-sheet / side panel for selected towers (stats, targeting, Tier 2/3 upgrades, sell) and enemies.

import { getRequiredElement } from '../engine/dom.js';
import { escapeHtml } from './dom.js';
const TARGET_MODES = [
  { id: 'first', label: 'First' },
  { id: 'last', label: 'Last' },
  { id: 'strongest', label: 'Strong' },
  { id: 'weakest', label: 'Weak' },
  { id: 'closest', label: 'Close' },
];

export class InfoPanel {
  constructor(world, callbacks) {
    this.world = world;
    this.cb = callbacks;
    this.el = getRequiredElement('info-panel');
    this.mode = null; // 'tower' | 'enemy' | null
    this.target = null;

    this._onClick = this._onClick.bind(this);
    this.el.addEventListener('click', this._onClick);

    this._unsubs = [
      world.bus.on('credits:changed', () => {
        if (this.mode === 'tower' && this.target) this.renderTower(this.target);
      }),
      world.bus.on('tower:upgraded', ({ tower }) => {
        if (this.mode === 'tower' && this.target === tower) this.renderTower(tower);
      }),
    ];
  }

  hide() {
    this.mode = null;
    this.target = null;
    this.el.classList.add('hidden');
    this.el.innerHTML = '';
  }

  showTower(tower) {
    this.mode = 'tower';
    this.target = tower;
    this.el.classList.remove('hidden');
    this.renderTower(tower);
  }

  showEnemy(enemy) {
    this.mode = 'enemy';
    this.target = enemy;
    this.el.classList.remove('hidden');
    this.renderEnemy(enemy);
  }

  refreshLive() {
    if (this.mode === 'enemy') {
      if (!this.target || !this.target.alive) {
        this.hide();
        this.cb.onClearSelection?.();
      } else {
        const hpEl = this.el.querySelector('[data-live-hp]');
        if (hpEl) hpEl.textContent = `${Math.ceil(this.target.hp)} / ${this.target.maxHp}`;
        const stEl = this.el.querySelector('[data-live-statuses]');
        if (stEl) {
          const active = [...this.target.statuses.keys()];
          stEl.textContent = active.length ? active.join(', ') : 'None';
        }
      }
    }
  }

  renderTower(t) {
    const title = t.branchName ? `${t.branchName} (T${t.tier})` : `${t.def.name} (T${t.tier})`;
    const upgrades = this.world.getUpgradeOptions(t);
    const refund = this.world.economy.getSellRefund(t);
    const canSell = this.world.economy.allowSell;

    const stat1 = t.attack.type === 'economy'
      ? `<span>Income</span><strong>+${t.stats.incomeAmount * (t.isVein ? 2 : 1)} / ${t.stats.incomeInterval}s</strong>`
      : `<span>Damage</span><strong>${t.stats.damage} (${t.stats.damageType})</strong>`;
    const stat2 = t.attack.type === 'economy'
      ? `<span>Earned</span><strong>${t.creditsEarned} CR</strong>`
      : `<span>Fire Rate</span><strong>${(t.stats.rate * t.rateBuff).toFixed(2)}/s</strong>`;
    const stat3 = t.effectiveRange > 0
      ? `<span>Range</span><strong>${t.effectiveRange.toFixed(1)}${t.isHighGround ? ' ▲' : ''}</strong>`
      : `<span>Tile</span><strong>${t.isVein ? 'Resource Vein' : 'Standard'}</strong>`;

    let targetHtml = '';
    if (t.targetingMode) {
      targetHtml = `
        <div class="info-section-label">Targeting Mode</div>
        <div class="target-modes">
          ${TARGET_MODES.map((m) => `
            <button class="btn ${t.targetingMode === m.id ? 'active' : ''}" data-action="target-mode" data-mode="${m.id}">
              ${m.label}
            </button>
          `).join('')}
        </div>
      `;
    }

    let upgradeHtml;
    if (upgrades.length > 0) {
      upgradeHtml = `
        <div class="info-section-label">${t.tier === 2 ? 'Choose Tier 3 Specialisation (Permanent)' : t.tier === 3 ? 'Choose Tier 4 Advancement' : t.tier === 4 ? 'Choose Tier 5 Advancement' : 'Upgrade'}</div>
        <div class="upgrade-choices">
          ${upgrades.map((u) => {
            const affordable = this.world.economy.canAfford(u.cost);
            return `
              <button class="btn ${affordable ? 'btn-primary' : 'btn-secondary'}"
                data-action="upgrade" data-branch="${u.index}" ${affordable ? '' : 'disabled'}>
                <strong>${escapeHtml(u.name)}</strong>
                <span class="small">${u.cost} CR</span>
                ${u.description ? `<span class="small" style="font-weight:400;opacity:0.88">${escapeHtml(u.description)}</span>` : ''}
              </button>
            `;
          }).join('')}
        </div>
      `;
    } else {
      upgradeHtml = `<div class="info-section-label">Maximum Tier Reached</div>`;
    }

    this.el.innerHTML = `
      <div class="info-head">
        <div>
          <h3>${escapeHtml(title)}</h3>
          <div class="small muted">${escapeHtml(t.def.description)}</div>
        </div>
        <button class="btn btn-ghost" data-action="close" aria-label="Close">CLOSE</button>
      </div>
      <div class="info-stats-grid">
        <div class="info-stat">${stat1}</div>
        <div class="info-stat">${stat2}</div>
        <div class="info-stat">${stat3}</div>
      </div>
      ${upgradeHtml}
      <button class="info-details-toggle btn btn-ghost" data-action="toggle-details" aria-expanded="false">Advanced details</button>
      <div class="info-advanced">
        ${targetHtml}
        <div class="info-section-label">Tower telemetry</div>
        <div class="small muted">Kills: ${t.kills} · Level: ${t.tier}/5</div>
      </div>
      <div class="info-footer">
        <span class="small muted" style="align-self:center">Kills: ${t.kills}</span>
        ${canSell
          ? `<button class="btn btn-danger" data-action="sell">Sell (+${refund} CR)</button>`
          : `<span class="small muted">Lean Colony: Selling disabled</span>`}
      </div>
    `;
  }

  renderEnemy(e) {
    const resists = Object.entries(e.resist || {}).filter(([, v]) => v !== 0);
    const resistHtml = resists.length
      ? resists.map(([k, v]) => {
          const pct = Math.round(v * 100);
          const cls = v < 0 ? 'weak' : 'strong';
          const label = v >= 1 ? `${k}: IMMUNE` : `${k}: ${pct > 0 ? '+' : ''}${pct}%`;
          return `<span class="resist-tag ${cls}">${label}</span>`;
        }).join('')
      : `<span class="small muted">No elemental resistances</span>`;

    const traitsHtml = e.traits.length
      ? e.traits.map((tr) => `<span class="resist-tag">${escapeHtml(tr)}</span>`).join('')
      : '';

    this.el.innerHTML = `
      <div class="info-head">
        <div>
          <h3>${escapeHtml(e.def.name)} <span class="small muted">(${escapeHtml(e.layer)})</span></h3>
          <div class="small muted">Threat: ${e.threat} · Bounty: ${e.bounty} CR</div>
        </div>
        <button class="btn btn-ghost" data-action="close" aria-label="Close">CLOSE</button>
      </div>
      <div class="info-stats-grid">
        <div class="info-stat"><span>HP</span><strong data-live-hp>${Math.ceil(e.hp)} / ${e.maxHp}</strong></div>
        <div class="info-stat"><span>Armour</span><strong>${e.armour}</strong></div>
        <div class="info-stat"><span>Speed</span><strong>${e.speed.toFixed(2)} t/s</strong></div>
      </div>
      <div class="info-section-label">Resistances &amp; Weaknesses</div>
      <div class="resist-tags">${resistHtml}</div>
      ${traitsHtml ? `<div class="info-section-label">Traits</div><div class="resist-tags">${traitsHtml}</div>` : ''}
      <div class="info-section-label">Active Statuses</div>
      <div class="small" data-live-statuses>${e.statuses.size ? [...e.statuses.keys()].join(', ') : 'None'}</div>
    `;
  }

  _onClick(e) {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;

    if (action === 'close') {
      this.hide();
      this.cb.onClearSelection?.();
    } else if (action === 'toggle-details') {
      const expanded = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(expanded));
      btn.textContent = expanded ? 'Hide advanced details' : 'Advanced details';
      this.el.classList.toggle('details-open', expanded);
    } else if (action === 'target-mode' && this.mode === 'tower' && this.target) {
      this.world.setTargetingMode(this.target, btn.dataset.mode);
      this.renderTower(this.target);
      this.cb.onUiClick?.();
    } else if (action === 'upgrade' && this.mode === 'tower' && this.target) {
      this.cb.onUpgrade(this.target, Number(btn.dataset.branch));
    } else if (action === 'sell' && this.mode === 'tower' && this.target) {
      this.cb.onSell(this.target);
    }
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs.length = 0;
    this.el.removeEventListener('click', this._onClick);
    this.hide();
  }
}
