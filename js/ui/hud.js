// js/ui/hud.js
// Gameplay HUD subscribing to EventBus events. Never mutates simulation directly.

import { getRequiredElement } from '../engine/dom.js';
export class HudController {
  constructor(world, callbacks) {
    this.world = world;
    this.cb = callbacks;
    this._unsubs = [];
    /** @type {number|undefined} */
    this._toastTimer = undefined;

    this.elCredits = getRequiredElement('hud-credits');
    this.elIntegrity = getRequiredElement('hud-integrity');
    this.elIntegrityPill = this.elIntegrity.closest('.hud-pill');
    if (!this.elIntegrityPill) throw new Error('HUD integrity pill is required.');
    this.elWave = getRequiredElement('hud-wave');
    this.btnCallWave = getRequiredElement('btn-call-wave', HTMLButtonElement);
    this.elCallWaveText = getRequiredElement('call-wave-text');
    this.elWavePreview = getRequiredElement('wave-preview-icons');
    this.elWaveTimeline = getRequiredElement('hud-wave-timeline');
    this.elWaveComposition = getRequiredElement('hud-wave-composition');
    this.btnSpeed = getRequiredElement('btn-speed', HTMLButtonElement);
    this.btnMute = getRequiredElement('btn-mute', HTMLButtonElement);
    this.btnPause = getRequiredElement('btn-pause', HTMLButtonElement);
    this.elAbilities = getRequiredElement('abilities-bar');
    this.elToast = getRequiredElement('game-toast');
    this.elDebug = getRequiredElement('debug-panel');
    this.elDebugMetrics = getRequiredElement('debug-metrics');

    this._onCallWave = () => this.cb.onCallWave();
    this._onSpeed = () => this.cb.onCycleSpeed();
    this._onMute = () => this.cb.onToggleMute();
    this._onPause = () => this.cb.onTogglePause();
    this._onDebugClick = (e) => {
      if (!(e.target instanceof Element)) return;
      const btn = e.target.closest('button[data-dbg]');
      if (!btn) return;
      this.cb.onDebugAction?.(btn.dataset.dbg, btn);
    };

    this.btnCallWave.addEventListener('click', this._onCallWave);
    this.btnSpeed.addEventListener('click', this._onSpeed);
    this.btnMute.addEventListener('click', this._onMute);
    this.btnPause.addEventListener('click', this._onPause);
    this.elDebug.addEventListener('click', this._onDebugClick);

    // Subscribe to simulation events
    const bus = world.bus;
    this._unsubs.push(
      bus.on('credits:changed', () => this.syncResources()),
      bus.on('outpost:damaged', () => this.syncResources()),
      bus.on('outpost:healed', () => this.syncResources()),
      bus.on('wave:start', ({ waveNumber, totalWaves }) => {
        this.syncResources();
        this.showToast(`Wave ${waveNumber} / ${totalWaves}`);
      }),
      bus.on('wave:cleared', ({ waveNumber, bonus }) => {
        this.syncResources();
        this.showToast(`Wave ${waveNumber} cleared (+${bonus} CR)`);
      }),
      bus.on('boss:phase', ({ enemy, phase }) => {
        this.showToast(`WARNING: ${enemy?.def?.name || 'Sovereign'} entered Phase ${phase}!`);
      }),
      bus.on('hazard:triggered', ({ message }) => {
        this.showToast(message);
      })
    );

    this._renderAbilities();
    this.syncResources();
  }

  setDebugVisible(visible) {
    this.elDebug.classList.toggle('hidden', !visible);
  }

  syncSpeed(speed) {
    this.btnSpeed.textContent = `${speed}×`;
  }

  syncMute(muted) {
    this.btnMute.textContent = muted ? 'MUTE' : 'SND';
    this.btnMute.setAttribute('aria-pressed', String(muted));
  }

  syncResources() {
    this.elCredits.textContent = String(Math.floor(this.world.economy.credits));
    const crit = Math.ceil(this.world.getCriticalIntegrity());
    const maxCrit = this.world.getMaxCriticalIntegrity();
    this.elIntegrity.textContent = `${crit}/${maxCrit}`;
    this.elIntegrityPill.classList.toggle('low', crit <= maxCrit * 0.35);

    const wNum = this.world.waves.currentWaveIndex < 0 ? 0 : this.world.waves.getWaveNumber();
    this.elWave.textContent = `${wNum}/${this.world.waves.totalWaves}`;
  }

  updateDynamic(targetingAbilityId, debugVisible, frameMs) {
    const wm = this.world.waves;
    this._syncWaveTimeline(wm);
    const canCall = wm.canCallEarly(this.world);
    this.btnCallWave.disabled = !canCall;

    if (canCall) {
      const bonus = wm.getEarlyBonus(this.world);
      if (wm.currentWaveIndex < 0) {
        const sec = Math.ceil(wm.countdown);
        this.elCallWaveText.textContent = wm.waitBetweenWaves ? 'Start Wave 1' : `Start (${sec}s)`;
      } else if (wm.state === 'prep') {
        const sec = Math.ceil(wm.countdown);
        this.elCallWaveText.textContent = wm.waitBetweenWaves
          ? 'Next Wave'
          : `Call (${sec}s) +${bonus}`;
      } else {
        this.elCallWaveText.textContent = `Call Early +${bonus}`;
      }
      this._syncNextWavePreview(wm.getNextWaveDef());
    } else if (wm.state === 'complete') {
      this.elCallWaveText.textContent = 'Final Wave';
      this.elWavePreview.textContent = '';
    } else if (wm.state === 'clearing' && !wm.waitBetweenWaves) {
      const sec = Math.ceil(Math.max(0, wm.countdown));
      this.elCallWaveText.textContent = `Next (${sec}s)`;
      this.elWavePreview.textContent = '';
    } else {
      this.elCallWaveText.textContent = 'Spawning...';
      this.elWavePreview.textContent = '';
    }

    // Update ability cooldown badges
    const abilityButtons = /** @type {NodeListOf<HTMLButtonElement>} */ (
      this.elAbilities.querySelectorAll('.ability-btn')
    );
    for (const btn of abilityButtons) {
      const id = btn.dataset.ability;
      const cd = this.world.abilities.getCooldown(id);
      const ready = cd <= 0;
      btn.disabled = !ready;
      btn.classList.toggle('active', targetingAbilityId === id);
      const cdEl = btn.querySelector('.ab-cd');
      if (cdEl) cdEl.textContent = ready ? 'READY' : `${Math.ceil(cd)}s`;
    }

    if (debugVisible) {
      const fps = frameMs > 0 ? Math.round(1000 / frameMs) : 60;
      this.elDebugMetrics.textContent =
        `FPS:${fps} (${frameMs.toFixed(1)}ms) | E:${this.world.enemies.length} T:${this.world.towers.length} P:${this.world.projectiles.active.length}`;
    }
  }

  _syncWaveTimeline(wm) {
    const activeIndex = wm.currentWaveIndex;
    const steps = [];
    for (let index = 0; index < wm.totalWaves; index++) {
      const step = document.createElement('span');
      step.className = 'wave-step';
      step.textContent = String(index + 1);
      if (index < activeIndex) step.classList.add('cleared');
      if (index === activeIndex && wm.state !== 'complete') step.classList.add('current');
      step.setAttribute('aria-label', `Wave ${index + 1}${index < activeIndex ? ', cleared' : index === activeIndex ? ', active' : ', upcoming'}`);
      steps.push(step);
    }
    this.elWaveTimeline.replaceChildren(...steps);
  }

  _syncNextWavePreview(nextWave) {
    if (!nextWave) {
      this.elWavePreview.textContent = '';
      this.elWaveComposition.textContent = 'FINAL WAVE';
      return;
    }
    let hasGround = false;
    let hasAir = false;
    let hasBoss = false;
    for (const g of nextWave.groups) {
      const def = this.world.registry.enemies.get(g.enemy);
      if (!def) continue;
      if (def.layer === 'air') hasAir = true;
      else hasGround = true;
      if ((def.traits || []).includes('boss')) hasBoss = true;
    }
    let groundCount = 0;
    let airCount = 0;
    let bossCount = 0;
    for (const g of nextWave.groups) {
      const def = this.world.registry.enemies.get(g.enemy);
      if (!def) continue;
      const count = Math.max(0, Number(g.count) || 0);
      if (def.layer === 'air') airCount += count;
      else groundCount += count;
      if ((def.traits || []).includes('boss')) bossCount += count;
    }
    const tags = [];
    if (hasGround) tags.push(`GND ${groundCount}`);
    if (hasAir) tags.push(`AIR ${airCount}`);
    if (hasBoss) tags.push(`BOSS ${bossCount}`);
    this.elWavePreview.textContent = tags.join(' · ');
    this.elWaveComposition.textContent = `${tags.join(' · ')}${this.world.waves.waitBetweenWaves ? ' · HOLD' : ''}`;
  }

  _renderAbilities() {
    this.elAbilities.innerHTML = '';
    const unlocked = this.world.abilities.unlocked;
    if (unlocked.length === 0) {
      this.elAbilities.classList.add('hidden');
      return;
    }
    this.elAbilities.classList.remove('hidden');
    for (const ab of unlocked) {
      const btn = document.createElement('button');
      btn.className = 'ability-btn';
      btn.dataset.ability = ab.id;
      btn.dataset.motif = ab.visual?.motif || ab.id;
      btn.style.setProperty('--ability-color', ab.visual?.color || '#38d9f5');
      btn.title = ab.description;
      const label = document.createElement('strong');
      label.textContent = ab.shortName || ab.name;
      const cooldown = document.createElement('span');
      cooldown.className = 'ab-cd small';
      cooldown.textContent = 'READY';
      btn.replaceChildren(label, cooldown);
      btn.addEventListener('click', () => this.cb.onSelectAbility(ab));
      this.elAbilities.appendChild(btn);
    }
  }

  showToast(msg) {
    this.elToast.textContent = msg;
    this.elToast.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.elToast.classList.add('hidden');
    }, 2400);
  }

  destroy() {
    clearTimeout(this._toastTimer);
    for (const unsub of this._unsubs) unsub();
    this._unsubs.length = 0;
    this.btnCallWave.removeEventListener('click', this._onCallWave);
    this.btnSpeed.removeEventListener('click', this._onSpeed);
    this.btnMute.removeEventListener('click', this._onMute);
    this.btnPause.removeEventListener('click', this._onPause);
    this.elDebug.removeEventListener('click', this._onDebugClick);
    this.elAbilities.innerHTML = '';
    this.elToast.classList.add('hidden');
  }
}
