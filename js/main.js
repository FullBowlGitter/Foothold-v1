// js/main.js
// Application bootstrap, content validation, screen routing, save persistence, and Gameplay Session lifecycle.

import { buildRegistry } from './content/index.js';
import { GameLoop } from './engine/loop.js';
import { Renderer } from './engine/renderer.js';
import { InputController } from './engine/input.js';
import { AudioEngine } from './engine/audio.js';
import {
  SAVE_KEY,
  CorruptSaveError,
  createDefaultSave,
  getSaveRecoveryRaw,
  loadSave,
  migrateSave,
  resetSaveRecovery,
  UnsupportedSaveVersionError,
  writeSaveLocked,
} from './engine/storage.js';
import { loadTursoSave, testTursoConnection, writeTursoSave } from './engine/turso.js';
import { World } from './game/world.js';
import { HudController } from './ui/hud.js';
import { BuildPanel } from './ui/buildpanel.js';
import { InfoPanel } from './ui/infopanel.js';
import { OrbitView, PlanetMapView, isSectorUnlocked } from './ui/campaignmap.js';
import { isPlanetUnlocked } from './game/unlocks.js';
import { isEnemyVisible } from './game/combat.js';
import { TechTreeView, SettingsModal } from './ui/menus.js';

import { getRequiredContext, getRequiredElement } from './engine/dom.js';
import { escapeHtml, formatStars } from './ui/dom.js';

/** @typedef {typeof import('./content/towers/pulse-turret.js').default} TowerDefinition */
/** @typedef {ReturnType<typeof import('./game/entities.js').createTower>} TowerEntity */
/** @typedef {ReturnType<typeof import('./game/entities.js').createEnemy>} EnemyEntity */
/** @typedef {typeof import('./content/abilities/index.js').abilities[number]} AbilityDefinition */

const DEBUG_MODE = new URLSearchParams(window.location.search).has('debug');

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('./service-worker.js', {
    scope: './',
    updateViaCache: 'none',
  }).catch(() => {
    // Offline support must never prevent the game from starting.
  });
}

window.addEventListener('load', registerServiceWorker, { once: true });

class FootholdApp {
  constructor() {
    this.saveLoadError = null;
    try {
      this.save = loadSave();
    } catch (error) {
      this.save = createDefaultSave();
      this.saveLoadError = error instanceof UnsupportedSaveVersionError || error instanceof CorruptSaveError
        ? error
        : null;
    }
    this.audio = new AudioEngine();
    this.audio.setMuted(!this.save.settings.sound);
    this.currentScreen = null;
    this.prevScreenForTech = 'orbit';
    this.activePlanetId = this.save.lastPlanetId;
    this.session = null;
    this._storageWarningShown = false;
    this._autoPausedForPortrait = false;
    /** @type {Promise<unknown>} */
    this.tursoSaveQueue = Promise.resolve();
    this._titleRaf = null;
  }

  async boot() {
    if (this.saveLoadError) {
      if (this.saveLoadError instanceof CorruptSaveError) {
        this._showSaveRecoveryError();
      } else {
        this._showValidationErrors([{
          file: 'Browser save',
          field: 'version',
          expected: `a save supported by this build; ${this.saveLoadError.message}`,
        }]);
      }
      return;
    }

    const turso = this.save.settings;
    const tursoToken = globalThis.sessionStorage?.getItem('foothold.tursoToken') || '';
    if (turso.tursoEnabled && turso.tursoUrl && tursoToken) {
      try {
        const remoteSave = await loadTursoSave(turso.tursoUrl, tursoToken);
        if (remoteSave && Number(remoteSave.updatedAt || 0) >= Number(this.save.updatedAt || 0)) {
          const localCredentials = this.save.settings;
          this.save = remoteSave;
          this.save.settings.tursoEnabled = true;
          this.save.settings.tursoUrl = localCredentials.tursoUrl;
          await writeSaveLocked(this.save);
        } else if (!remoteSave || Number(remoteSave.updatedAt || 0) < Number(this.save.updatedAt || 0)) {
          await writeTursoSave(turso.tursoUrl, tursoToken, this.save);
        }
      } catch {
        // Local save remains usable if Turso is temporarily unavailable.
      }
    }

    // 1. Build and validate all content manifests
    const { ok, errors, registry } = buildRegistry();
    this.registry = registry;

    if (!ok) {
      this._showValidationErrors(errors);
      return;
    }

    this._applySettingsToDom();
    this._initViews();
    this._bindGlobalControls();
    this.showScreen('title');
  }

  _showValidationErrors(errors) {
    const screen = getRequiredElement('screen-error');
    const title = getRequiredElement('error-title');
    const description = getRequiredElement('error-description');
    const list = getRequiredElement('error-list');
    const recovery = getRequiredElement('save-recovery-actions');
    title.textContent = 'Content Validation Failed';
    description.textContent = 'Fix the content definitions listed below and reload.';
    recovery.classList.add('hidden');
    list.innerHTML = errors
      .map((err) => `<li><strong>${escapeHtml(err.file)}</strong> → <code>${escapeHtml(err.field)}</code>: expected ${escapeHtml(err.expected)}</li>`)
      .join('');
    screen.classList.remove('hidden');
  }

  _showSaveRecoveryError() {
    const screen = getRequiredElement('screen-error');
    const title = getRequiredElement('error-title');
    const description = getRequiredElement('error-description');
    const list = getRequiredElement('error-list');
    const recovery = getRequiredElement('save-recovery-actions');
    const raw = getSaveRecoveryRaw();

    title.textContent = 'Save Could Not Be Loaded';
    description.textContent = 'The original browser save was preserved and automatic writes are disabled. Export it for recovery or reset to start a new campaign.';
    list.innerHTML = `<li>${escapeHtml(this.saveLoadError?.message || 'The browser save could not be loaded.')}</li>`;
    recovery.classList.remove('hidden');

    const textarea = getRequiredElement('recovery-save-text', HTMLTextAreaElement);
    textarea.value = raw;

    getRequiredElement('btn-export-recovery').addEventListener('click', () => {
      textarea.select();
      navigator.clipboard?.writeText(raw).catch(() => {});
      description.textContent = 'Recovered save data is selected and copied if permitted.';
    }, { once: true });

    getRequiredElement('btn-reset-recovery').addEventListener('click', () => {
      if (this._confirmSaveReset) {
        if (resetSaveRecovery()) window.location.reload();
      } else {
        this._confirmSaveReset = true;
        description.textContent = 'Tap “Reset & Start New” again to confirm permanent removal of the recovered data.';
      }
    }, { once: false });

    screen.classList.remove('hidden');
  }

  _applySettingsToDom() {
    const s = this.save.settings;
    document.documentElement.dataset.colorblind = String(Boolean(s.colorblind));
    document.documentElement.dataset.reducedMotion = String(Boolean(s.reducedMotion));
    document.documentElement.dataset.textScale = s.largeText ? 'large' : 'normal';
    this.audio.setMuted(!s.sound);

    const muteBtn = getRequiredElement('btn-title-mute');
    if (muteBtn) muteBtn.textContent = s.sound ? 'Sound: On' : 'Sound: Off';

    if (this.session) {
      this.session.applySettings(s);
    }
  }

  async persistSave() {
    if (this.saveLoadError) return { status: 'blocked', save: null, existingSave: null };
    const now = Date.now();
    this.save.updatedAt = Math.max(now, Number(this.save.updatedAt || 0) + 1);
    const result = await writeSaveLocked(this.save);

    if (result.status === 'conflict' && result.existingSave) {
      this._adoptExternalSave(result.existingSave, true);
    } else if (result.status === 'corrupt' || result.status === 'unsupported' || result.status === 'unavailable') {
      if (!this._storageWarningShown) {
        this._storageWarningShown = true;
        const warning = result.status === 'corrupt'
          ? 'The browser save is corrupt. Automatic writes are blocked to protect it.'
          : result.status === 'unsupported'
            ? 'The browser save uses a newer unsupported version.'
            : 'Save storage is unavailable. Progress may not persist; use Settings → Export Save or install Foothold to your Home Screen.';
        if (this.session?.hud) this.session.hud.showToast(warning);
        else document.documentElement.dataset.storageWarning = warning;
      }
    } else if (result.status === 'saved') {
      const turso = this.save.settings;
      const tursoToken = globalThis.sessionStorage?.getItem('foothold.tursoToken') || '';
      if (turso.tursoEnabled && turso.tursoUrl && tursoToken) {
        this.tursoSaveQueue = this.tursoSaveQueue
          .catch(() => {})
          .then(() => writeTursoSave(turso.tursoUrl, tursoToken, result.save))
          .catch(() => false);
      }
    }
    return result;
  }

  _adoptExternalSave(latest, pauseSession = false) {
    if (Number(latest.updatedAt || 0) <= Number(this.save.updatedAt || 0)) return false;

    this.save = latest;
    this._applySettingsToDom();
    this._refreshSaveViews();
    this.settingsModal?.sync();

    if (pauseSession && this.session?.world.status === 'playing') {
      this.session.setPaused(true, true);
    }
    this._showSaveConflictWarning();
    return true;
  }

  _refreshSaveViews() {
    this._updateTitleSummary();
    if (this.currentScreen === 'orbit') this.orbitView?.show();
    if (this.currentScreen === 'planet') this.planetView?.show(this.activePlanetId);
    if (this.currentScreen === 'tech') this.techView?.render();
  }

  _showSaveConflictWarning() {
    const warning = 'A newer save was found in another tab. The latest campaign and settings have been restored. Any active sector is preserved in memory and can be resumed safely.';
    if (this.session?.hud) this.session.hud.showToast(warning);
    else document.documentElement.dataset.storageWarning = warning;
  }

  _initViews() {
    this.settingsModal = new SettingsModal(this.registry, () => this.save, {
      onUpdateSetting: (key, val) => {
        this.save.settings[key] = val;
        this.persistSave();
        this._applySettingsToDom();
        if (key === 'tutorials' && val === false) this._dismissTutorial();
      },
      onUpdateTowerPalette: (order, hidden) => {
        this.save.settings.towerPaletteOrder = order;
        this.save.settings.towerPaletteHidden = hidden;
        this.persistSave();
        this._applySettingsToDom();
      },
      onReplayTutorial: () => {
        this.save.settings.tutorials = true;
        this.persistSave();
        this._startTutorial(0);
      },
      onConfigureTurso: async (config) => {
        if (!config.enabled) {
          this.save.settings.tursoEnabled = false;
          this.save.settings.tursoUrl = '';
          globalThis.sessionStorage?.removeItem('foothold.tursoToken');
          this.persistSave();
          this._applySettingsToDom();
          return { message: 'Cloud sync disconnected; local saves remain active.' };
        }

        const candidateUrl = String(config.url || '').trim();
        const candidateToken = String(config.token || '').trim();
        await testTursoConnection(candidateUrl, candidateToken);

        const remoteSave = await loadTursoSave(candidateUrl, candidateToken);
        const localTimestamp = Number(this.save.updatedAt || 0);
        const remoteTimestamp = Number(remoteSave?.updatedAt || 0);
        const remoteWins = Boolean(remoteSave && remoteTimestamp >= localTimestamp);
        const restoredRemote = Boolean(remoteSave && remoteTimestamp > localTimestamp);
        const candidateSave = remoteWins && remoteSave
          ? migrateSave(remoteSave)
          : migrateSave(this.save);
        candidateSave.settings.tursoEnabled = true;
        candidateSave.settings.tursoUrl = candidateUrl;

        if (!remoteWins) {
          const wrote = await writeTursoSave(candidateUrl, candidateToken, candidateSave);
          if (!wrote) throw new Error('Turso save changed before the connection could finish.');
        }
        globalThis.sessionStorage?.setItem('foothold.tursoToken', candidateToken);
        this.save = candidateSave;
        this.persistSave();
        this._applySettingsToDom();
        return restoredRemote
          ? { message: 'Connected. The newer Turso save was restored.' }
          : { message: 'Connected. Progress is now saved to Turso.' };
      },
      onReplaceSave: (nextSave) => {
        this.save = nextSave;
        this.persistSave();
        this._applySettingsToDom();
        this._updateTitleSummary();
        if (this.currentScreen === 'orbit') this.orbitView?.show();
        if (this.currentScreen === 'planet') this.planetView?.show(this.activePlanetId);
        if (this.currentScreen === 'tech') this.techView?.render();
      },
    });

    this.orbitView = new OrbitView(this.registry, () => this.save, {
      onUiClick: () => { this.audio.unlock(); this.audio.play('ui:click'); },
      onEnterPlanet: (planetId) => {
        this.audio.unlock();
        this.audio.play('ui:click');
        this.activePlanetId = planetId;
        this.showScreen('planet');
      },
    });

    this.planetView = new PlanetMapView(this.registry, () => this.save, {
      onUiClick: () => { this.audio.unlock(); this.audio.play('ui:click'); },
      onDifficultyChange: (diff) => {
        this.save.settings.difficulty = diff;
        this.persistSave();
      },
      onLaunchSector: (launchCfg) => {
        this.audio.unlock();
        this.audio.play('ui:click');
        this.startSector(launchCfg);
      },
    });

    this.techView = new TechTreeView(this.registry, () => this.save, {
      onPurchaseTech: (node) => {
        if (this.save.unlockedTech.includes(node.id)) return false;
        if (this.save.researchData < node.cost) return false;
        const prereqsMet = (node.requires || []).every((r) => this.save.unlockedTech.includes(r));
        if (!prereqsMet) return false;
        this.save.researchData -= node.cost;
        this.save.unlockedTech.push(node.id);
        this.persistSave();
        this.audio.unlock();
        this.audio.play('tower:upgraded');
        return true;
      },
    });
  }

  _bindGlobalControls() {
    window.addEventListener('storage', (event) => {
      if (event.key !== SAVE_KEY || !event.newValue) return;
      try {
        this._adoptExternalSave(loadSave(), true);
      } catch {
        // Corrupt external writes are left untouched and shown only if the app becomes blocked.
      }
    });

    // Unlock Web Audio on first gesture anywhere
    const unlockOnce = () => {
      this.audio.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce);
    window.addEventListener('keydown', unlockOnce);

    getRequiredElement('btn-tutorial-dismiss').addEventListener('click', () => this._dismissTutorial());
    getRequiredElement('btn-tutorial-next').addEventListener('click', () => {
      if ((this._tutorialStep ?? 0) >= 2) this._dismissTutorial();
      else this._startTutorial((this._tutorialStep ?? 0) + 1);
    });

    // Title buttons
    getRequiredElement('btn-play').addEventListener('click', () => {
      this.audio.unlock();
      this.audio.play('ui:click');
      this.showScreen('orbit');
    });
    getRequiredElement('btn-title-tech').addEventListener('click', () => {
      this.prevScreenForTech = 'title';
      this.showScreen('tech');
    });
    getRequiredElement('btn-title-settings').addEventListener('click', () => this.settingsModal?.open());
    getRequiredElement('btn-title-mute').addEventListener('click', () => {
      this.save.settings.sound = !this.save.settings.sound;
      this.persistSave();
      this._applySettingsToDom();
      this.audio.unlock();
      this.audio.play('ui:click');
    });

    // Orbit topbar
    getRequiredElement('btn-orbit-title').addEventListener('click', () => this.showScreen('title'));
    getRequiredElement('btn-orbit-tech').addEventListener('click', () => {
      this.prevScreenForTech = 'orbit';
      this.showScreen('tech');
    });
    getRequiredElement('btn-orbit-settings').addEventListener('click', () => this.settingsModal?.open());

    // Planet topbar
    getRequiredElement('btn-planet-orbit').addEventListener('click', () => this.showScreen('orbit'));
    getRequiredElement('btn-planet-tech').addEventListener('click', () => {
      this.prevScreenForTech = 'planet';
      this.showScreen('tech');
    });
    getRequiredElement('btn-planet-settings').addEventListener('click', () => this.settingsModal?.open());

    // Tech topbar
    getRequiredElement('btn-tech-back').addEventListener('click', () => this.showScreen(this.prevScreenForTech));

    // Auto-pause when tab loses visibility or portrait phone triggers rotate prompt
    document.addEventListener('visibilitychange', () => {
      this.audio.setBackgrounded(document.hidden);
      if (document.hidden && this.session && !this.session.paused && this.session.world.status === 'playing') {
        this.session.setPaused(true, true);
      }
    });
    window.addEventListener('resize', () => {
      const portraitPhone = window.innerWidth <= 560 && window.innerHeight > window.innerWidth;
      if (portraitPhone && this.session && !this.session.paused && this.session.world.status === 'playing') {
        this._autoPausedForPortrait = true;
        this.session.setPaused(true, true);
      } else if (!portraitPhone && this._autoPausedForPortrait) {
        this._autoPausedForPortrait = false;
        if (this.session?.world.status === 'playing') this.session.openPauseModalForRotate();
      }
    });
  }

  _updateTitleSummary() {
    const el = getRequiredElement('title-progress-summary');
    const registry = this.registry;
    if (!registry) return;
    const playablePlanets = registry.manifest.planets.filter((planet) => !planet.comingSoon);
    const sectors = /** @type {Array<{id: string}>} */ (playablePlanets.flatMap((planet) => registry.sectorsByPlanet(planet.id)));
    const sectorRecords = /** @type {Record<string, {stars?: number}>} */ (this.save.sectors || {});
    const getStars = (sectorId) => {
      const record = sectorRecords[sectorId];
      return record ? (record.stars || 0) : 0;
    };
    const secured = sectors.filter((s) => getStars(s.id) >= 1).length;
    const stars = sectors.reduce((sum, s) => sum + getStars(s.id), 0);
    if (secured > 0 || this.save.researchData > 0) {
      el.textContent = `Campaign: ${secured}/${sectors.length} sectors · ${stars} ★ · ${this.save.researchData} RD`;
    } else {
      el.textContent = 'New Colony Deployment Ready';
    }
  }

  _startTutorial(step = 0) {
    if (this.save.settings.tutorials === false) return;
    const steps = [
      ['Place a tower', 'Choose a tower from the palette, preview a tile, then confirm the build. High ground adds range; resource veins favour economy towers.'],
      ['Read range and terrain', 'Tap a tower to inspect its range, targeting mode and upgrade options. High ground adds range, resource veins increase economy output, and status symbols mean burn, slow, stun, corrosion or reveal.'],
      ['Prepare for a wave', 'Read the incoming enemy tags and resistances before calling a wave. Speed, pause and audio controls stay in the top instrument cluster.'],
    ];
    this._tutorialStep = Math.max(0, Math.min(step, steps.length - 1));
    const card = getRequiredElement('tutorial-card');
    getRequiredElement('tutorial-step').textContent = `${this._tutorialStep + 1} / ${steps.length}`;
    getRequiredElement('tutorial-title').textContent = steps[this._tutorialStep][0];
    getRequiredElement('tutorial-copy').textContent = steps[this._tutorialStep][1];
    card.classList.remove('hidden');
  }

  _dismissTutorial() {
    getRequiredElement('tutorial-card').classList.add('hidden');
  }

  showScreen(name) {
    if (name !== 'title' && this._titleRaf) {
      cancelAnimationFrame(this._titleRaf);
      this._titleRaf = null;
    }
    if (this.currentScreen === 'orbit') this.orbitView?.hide();
    if (this.currentScreen === 'planet') this.planetView?.hide();
    if (this.currentScreen === 'game' && name !== 'game' && this.session) {
      this.session.destroy();
      this.session = null;
    }

    const ids = ['title', 'orbit', 'planet', 'tech', 'game'];
    for (const id of ids) {
      getRequiredElement(`screen-${id}`).classList.toggle('hidden', id !== name);
    }
    document.body.classList.toggle('in-gameplay', name === 'game');
    this.currentScreen = name;
    this.audio.setAmbientProfile(name === 'game' ? 'game' : 'menu');

    if (name === 'title') {
      this._updateTitleSummary();
      this._drawTitleBackground();
    } else if (name === 'orbit') {
      this.orbitView?.show();
    } else if (name === 'planet') {
      this.planetView?.show(this.activePlanetId);
    } else if (name === 'tech') {
      this.techView?.show();
    }
  }

  _drawTitleBackground(time = 0) {
    const c = getRequiredElement('title-bg-canvas', HTMLCanvasElement);
    const rect = c.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.max(1, Math.floor(rect.width * dpr));
    c.height = Math.max(1, Math.floor(rect.height * dpr));
    const ctx = getRequiredContext(c);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = rect.width;
    const h = rect.height;

    const grad = ctx.createRadialGradient(w * 0.5, h * 0.35, 30, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
    grad.addColorStop(0, '#132a23');
    grad.addColorStop(0.55, '#0b1720');
    grad.addColorStop(1, '#060c11');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Kepler-style atmospheric foreground: stars, planet rim, orbital debris and Meridian.
    const rng = ((Math.floor(w) * 73856093) ^ (Math.floor(h) * 19349663)) >>> 0;
    let seed = rng || 1;
    const next = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 90; i++) {
      const sx = next() * w;
      const sy = (next() * h + time * (i % 3 === 0 ? 3 : 1)) % h;
      const sr = next() > 0.92 ? 1.4 : 0.55;
      ctx.fillStyle = `rgba(234,244,248,${0.25 + next() * 0.55})`;
      ctx.fillRect(sx, sy, sr, sr);
    }

    const px = w * 0.78;
    const py = h * 0.30;
    const pr = Math.min(w, h) * 0.18;
    const planet = ctx.createRadialGradient(px - pr * 0.35, py - pr * 0.35, pr * 0.08, px, py, pr);
    planet.addColorStop(0, '#d8f3b0');
    planet.addColorStop(0.16, '#82b96a');
    planet.addColorStop(0.58, '#274b3c');
    planet.addColorStop(1, '#091117');
    ctx.fillStyle = planet;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(155,229,100,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, pr + 3, Math.PI * 0.95, Math.PI * 1.82);
    ctx.stroke();

    ctx.save();
    ctx.translate(w * 0.62 + Math.sin(time * 0.22) * 8, h * 0.56 + Math.cos(time * 0.18) * 3);
    ctx.rotate(-0.12);
    ctx.fillStyle = 'rgba(234,244,248,0.92)';
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(-10, -9);
    ctx.lineTo(34, -3);
    ctx.lineTo(18, 7);
    ctx.lineTo(-10, 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#38d9f5';
    ctx.strokeRect(-16, -6, 20, 12);
    ctx.restore();

    ctx.strokeStyle = 'rgba(56,217,245,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(w * 0.78, h * 0.30, pr * 1.55, pr * 0.48, -0.28, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(234,244,248,0.28)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const angle = time * (0.08 + i * 0.012) + i * 1.25;
      const dx = px + Math.cos(angle) * pr * (1.15 + i * 0.12);
      const dy = py + Math.sin(angle) * pr * (1.15 + i * 0.12);
      ctx.strokeRect(dx - 2, dy - 1, 4, 2);
    }

    ctx.fillStyle = 'rgba(234,244,248,0.66)';
    ctx.font = '10px monospace';
    ctx.fillText(`MERIDIAN // ORBIT ${String(Math.floor(w)).padStart(4, '0')}`, 18, h - 18);

    if (!this.save.settings.reducedMotion && this.currentScreen === 'title') {
      this._titleRaf = requestAnimationFrame((now) => this._drawTitleBackground(now / 1000));
    }
  }

  startSector(launchCfg) {
    const sector = this.registry?.sectors.get(launchCfg.sectorId);
    const planet = sector ? this.registry?.planets.get(sector.planet) : null;
    if (!sector || !planet || !isSectorUnlocked(sector, this.save)
      || !isPlanetUnlocked(planet, this.save.unlockedTech)) return;
    this.save.lastPlanetId = planet.id;
    this.save.lastSectorId = sector.id;
    this.persistSave();
    if (this.session) {
      this.session.destroy();
      this.session = null;
    }
    this.showScreen('game');
    this.session = new GameSession(this, launchCfg);
    this.session.start();
  }
}

class GameSession {
  constructor(app, { sectorId, difficulty, modifiers }) {
    this.app = app;
    this.launchCfg = { sectorId, difficulty, modifiers };
    if (!app.registry) throw new Error('Cannot start a sector before the registry is ready.');
    const sector = app.registry.sectors.get(sectorId);
    if (!sector) throw new Error(`Unknown sector: ${sectorId}`);
    const planet = app.registry.planets.get(sector.planet);
    if (!planet) throw new Error(`Unknown planet: ${sector.planet}`);
    this.sector = sector;
    this.planet = planet;
    this.paused = false;
    this._unsubs = [];

    this.world = new World({
      sector: this.sector,
      planet: this.planet,
      registry: app.registry,
      difficulty,
      modifiers,
      unlockedTech: app.save.unlockedTech,
      waitBetweenWaves: app.save.settings.waitBetweenWaves,
    });

    this.canvas = getRequiredElement('game-canvas', HTMLCanvasElement);
    this.renderer = new Renderer(this.canvas);
    this.renderer.debug = DEBUG_MODE;
    this.renderer.setPreferences({
      colorblind: app.save.settings.colorblind,
      reducedMotion: app.save.settings.reducedMotion,
    });

    /**
     * @type {{
     *   placingTower: TowerDefinition|null,
     *   ghostTile: {x:number, y:number}|null,
     *   selectedTower: TowerEntity|null,
     *   selectedEnemy: EnemyEntity|null,
     *   targetingAbility: AbilityDefinition|null,
     *   abilityCursor: {x:number, y:number}|null,
     *   keyboardCursor: {x:number, y:number}|null,
     * }}
     */
    this.uiState = {
      placingTower: null,
      ghostTile: null,
      selectedTower: null,
      selectedEnemy: null,
      targetingAbility: null,
      abilityCursor: null,
      keyboardCursor: null,
    };

    this.modalPause = getRequiredElement('modal-pause');
    this.modalEnd = getRequiredElement('modal-end');

    this.hud = new HudController(this.world, {
      onCallWave: () => this._callWave(),
      onCycleSpeed: () => this._cycleSpeed(),
      onToggleMute: () => this._toggleMute(),
      onTogglePause: () => this.setPaused(!this.paused, true),
      onSelectAbility: (ab) => this._selectAbility(ab),
      onDebugAction: (act, btn) => this._handleDebugAction(act, btn),
    });
    this.hud.setDebugVisible(DEBUG_MODE);
    this.hud.syncMute(app.audio.muted);

    this.buildPanel = new BuildPanel(this.world, {
      onSelectTowerDef: (def, pointerEvent) => this._beginPlacingTower(def, pointerEvent),
      onConfirmPlacement: () => this._confirmPlacement(),
      onCancelPlacement: () => this._cancelPlacement(),
    }, app.save.settings);

    this.infoPanel = new InfoPanel(this.world, {
      onClearSelection: () => {
        this.uiState.selectedTower = null;
        this.uiState.selectedEnemy = null;
      },
      onUiClick: () => app.audio.play('ui:click'),
      onUpgrade: (tower, branchIdx) => {
        if (this.world.upgradeTower(tower, branchIdx)) {
          app.audio.play('tower:upgraded');
        }
      },
      onSell: (tower) => {
        if (this.world.sellTower(tower) > 0) {
          app.audio.play('tower:sold');
          this.uiState.selectedTower = null;
          this.infoPanel.hide();
        }
      },
    });

    this.input = new InputController(this.canvas, this.renderer, {
      onFirstGesture: () => app.audio.unlock(),
      isPlacing: () => Boolean(this.uiState.placingTower || this.uiState.targetingAbility),
      onPointerHover: (wx, wy) => this._handlePointerHover(wx, wy),
      onTap: (wx, wy, pointerType, wasDrag) => this._handleTap(wx, wy, pointerType, wasDrag),
      onLongPress: (wx, wy) => this._inspectAt(wx, wy),
      onPan: (dx, dy) => this.renderer.panBy(dx, dy, this.world),
      onZoom: (factor) => this.renderer.zoomBy(factor, this.world),
      onCancel: () => this._cancelPlacement(),
      onSelectPaletteIndex: (idx) => {
        const def = this.buildPanel.getDefByIndex(idx);
        if (def) this._beginPlacingTower(def);
      },
      onCallWave: () => this._callWave(),
      onTogglePause: () => this.setPaused(!this.paused, true),
      onEscape: () => {
        if (this.uiState.placingTower || this.uiState.targetingAbility) {
          this._cancelPlacement();
        } else if (this.uiState.selectedTower || this.uiState.selectedEnemy) {
          this.uiState.selectedTower = null;
          this.uiState.selectedEnemy = null;
          this.infoPanel.hide();
        } else {
          this.setPaused(!this.paused, true);
        }
      },
      onCycleSpeed: () => this._cycleSpeed(),
      onUpgradeSelected: () => {
        if (this.uiState.selectedTower && this.uiState.selectedTower.tier === 1) {
          if (this.world.upgradeTower(this.uiState.selectedTower, 0)) {
            app.audio.play('tower:upgraded');
          }
        }
      },
      onSellSelected: () => {
        if (this.uiState.selectedTower && this.world.sellTower(this.uiState.selectedTower) > 0) {
          app.audio.play('tower:sold');
          this.uiState.selectedTower = null;
          this.infoPanel.hide();
        }
      },
      onToggleMute: () => this._toggleMute(),
      onMoveCursor: (dx, dy) => this._moveKeyboardCursor(dx, dy),
      onCursorConfirm: () => this._confirmKeyboardCursor(),
    });

    this.loop = new GameLoop({
      step: (dt) => this.world.step(dt),
      render: (alpha, frameMs) => {
        this.renderer.render(this.world, this.uiState, alpha, frameMs);
        this.hud.updateDynamic(this.uiState.targetingAbility?.id || null, DEBUG_MODE, frameMs);
        this.infoPanel.refreshLive();
      },
    });
    this.hud.syncSpeed(this.loop.speed);

    this._wireAudioAndEvents();
    this._wireModals();
    this._onResize = () => this.renderer.resize(this.world);
    this._resizeObserver = null;
  }

  start() {
    this.renderer.resize(this.world);
    window.addEventListener('resize', this._onResize);
    if ('ResizeObserver' in window) {
      this._resizeObserver = new window.ResizeObserver(this._onResize);
      this._resizeObserver.observe(this.canvas);
    }
    this.input.attach();
    this.loop.start();
    this.app._startTutorial(0);
  }

  applySettings(settings) {
    this.world.setWaitBetweenWaves(settings.waitBetweenWaves);
    this.buildPanel.applyPaletteSettings(settings);
    this.renderer.setPreferences({
      colorblind: settings.colorblind,
      reducedMotion: settings.reducedMotion,
    });
    this.hud.syncMute(!settings.sound);
  }

  _wireAudioAndEvents() {
    const bus = this.world.bus;
    const audio = this.app.audio;
    this._unsubs.push(
      bus.on('tower:fired', ({ damageType }) => audio.play(`shoot:${damageType}`)),
      bus.on('enemy:died', () => audio.play('enemy:died')),
      bus.on('tower:built', () => audio.play('tower:built')),
      bus.on('wave:start', () => audio.play('wave:start')),
      bus.on('wave:cleared', () => audio.play('wave:cleared')),
      bus.on('ability:used', () => {
        audio.play('ability:used');
        this.renderer.triggerShake(6, 0.25);
      }),
      bus.on('outpost:damaged', () => {
        audio.play('outpost:damaged');
        this.renderer.triggerShake(7, 0.22);
      }),
      bus.on('sector:won', (res) => this._onVictory(res)),
      bus.on('sector:lost', (res) => this._onDefeat(res))
    );
  }

  _wireModals() {
    this._onResume = () => this.setPaused(false, false);
    this._onRestart = () => this.app.startSector(this.launchCfg);
    this._onPauseSettings = () => this.app.settingsModal.open();
    this._onQuit = () => this.app.showScreen('planet');
    this._onEndNext = () => {
      const sectors = this.app.registry.sectorsByPlanet(this.planet.id);
      const idx = sectors.findIndex((s) => s.id === this.sector.id);
      const next = sectors[idx + 1];
      if (next && isSectorUnlocked(next, this.app.save)) {
        this.app.startSector({ sectorId: next.id, difficulty: this.launchCfg.difficulty, modifiers: [] });
      } else {
        this.app.showScreen('planet');
      }
    };

    getRequiredElement('btn-resume').addEventListener('click', this._onResume);
    getRequiredElement('btn-restart').addEventListener('click', this._onRestart);
    getRequiredElement('btn-pause-settings').addEventListener('click', this._onPauseSettings);
    getRequiredElement('btn-quit-sector').addEventListener('click', this._onQuit);
    getRequiredElement('btn-end-next').addEventListener('click', this._onEndNext);
    getRequiredElement('btn-end-retry').addEventListener('click', this._onRestart);
    getRequiredElement('btn-end-map').addEventListener('click', this._onQuit);
  }

  setPaused(paused, showModal = true) {
    this.paused = paused;
    this.loop.setPaused(paused);
    getRequiredElement('pause-sector-label').textContent = `${this.planet.name} — ${this.sector.name}`;
    this.modalPause.classList.toggle('hidden', !(paused && showModal));
  }

  openPauseModalForRotate() {
    this.paused = true;
    this.loop.setPaused(true);
    getRequiredElement('pause-sector-label').textContent = `${this.planet.name} — ${this.sector.name}`;
    this.modalPause.classList.remove('hidden');
  }

  _callWave() {
    if (this.paused || this.world.status !== 'playing') return;
    const beforeIndex = this.world.waves.currentWaveIndex;
    const bonus = this.world.waves.callNextWave(this.world);
    if (this.world.waves.currentWaveIndex !== beforeIndex) {
      this.hud.syncResources();
      this.hud.updateDynamic(this.uiState.targetingAbility?.id || null, DEBUG_MODE, 16);
    } else if (bonus === 0) {
      this.hud.updateDynamic(this.uiState.targetingAbility?.id || null, DEBUG_MODE, 16);
    }
  }

  _cycleSpeed() {
    const spd = this.loop.cycleSpeed();
    this.hud.syncSpeed(spd);
    this.app.audio.play('ui:click');
  }

  _toggleMute() {
    this.app.save.settings.sound = !this.app.save.settings.sound;
    this.app.persistSave();
    this.app._applySettingsToDom();
  }

  _selectAbility(ab) {
    if (!this.world.abilities.isReady(ab.id)) return;
    this._cancelPlacement();
    if (ab.targeting === 'instant') {
      this.world.activateAbility(ab.id, null);
      this.hud.showToast(`${ab.name} deployed!`);
    } else {
      this.uiState.targetingAbility = ab;
      this.hud.showToast(`Tap target area for ${ab.name}`);
    }
  }

  /** @param {PointerEvent|null} pointerEvent */
  _beginPlacingTower(def, pointerEvent = null) {
    this.uiState.targetingAbility = null;
    this.uiState.selectedTower = null;
    this.uiState.selectedEnemy = null;
    this.infoPanel.hide();

    if (this.uiState.placingTower?.id === def.id) {
      this._cancelPlacement();
      return;
    }
    this.uiState.placingTower = def;
    this.uiState.ghostTile = null;
    this.buildPanel.syncSelection(def.id);
    this.buildPanel.syncPlacementBar(def, null, false);
    if (pointerEvent?.pointerId !== undefined) this.input.beginExternalDrag(pointerEvent);
    this.app.audio.play('ui:click');
  }

  _cancelPlacement(silent = false) {
    const cancelled = Boolean(this.uiState.placingTower || this.uiState.targetingAbility);
    this.uiState.placingTower = null;
    this.uiState.ghostTile = null;
    this.uiState.targetingAbility = null;
    this.uiState.abilityCursor = null;
    this.buildPanel.syncSelection(null);
    this.buildPanel.syncPlacementBar(null, null, false);
    if (cancelled && !silent) this.hud.showToast('Placement cancelled');
  }

  _snapToNearestValidTile(def, wx, wy) {
    const gx = Math.floor(wx);
    const gy = Math.floor(wy);
    if (this.world.canPlaceTower(def, gx, gy)) {
      return { x: gx, y: gy, valid: true };
    }
    // Touch forgiveness: snap to nearest valid tile within 0.5-tile tolerance
    let best = null;
    let bestDist = 0.85;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = gx + dx;
        const ty = gy + dy;
        if (!this.world.canPlaceTower(def, tx, ty)) continue;
        const d = Math.hypot(wx - (tx + 0.5), wy - (ty + 0.5));
        if (d < bestDist) {
          bestDist = d;
          best = { x: tx, y: ty, valid: true };
        }
      }
    }
    return best || { x: Math.max(0, Math.min(this.world.cols - 1, gx)), y: Math.max(0, Math.min(this.world.rows - 1, gy)), valid: false };
  }

  _handlePointerHover(wx, wy) {
    if (this.uiState.targetingAbility) {
      this.uiState.abilityCursor = { x: wx, y: wy };
      return;
    }
    if (this.uiState.placingTower) {
      const snapped = this._snapToNearestValidTile(this.uiState.placingTower, wx, wy);
      this.uiState.ghostTile = { x: snapped.x, y: snapped.y };
      this.buildPanel.syncPlacementBar(this.uiState.placingTower, this.uiState.ghostTile, snapped.valid);
    }
  }

  _handleTap(wx, wy, pointerType, _wasDrag = false) {
    if (this.paused || this.world.status !== 'playing') return;

    // 1. Orbital ability targeting
    if (this.uiState.targetingAbility) {
      const ab = this.uiState.targetingAbility;
      this.world.activateAbility(ab.id, { x: wx, y: wy });
      this.uiState.targetingAbility = null;
      this.uiState.abilityCursor = null;
      return;
    }

    // 2. Tower placement
    if (this.uiState.placingTower) {
      const snapped = this._snapToNearestValidTile(this.uiState.placingTower, wx, wy);
      this.uiState.ghostTile = { x: snapped.x, y: snapped.y };
      this.buildPanel.syncPlacementBar(this.uiState.placingTower, this.uiState.ghostTile, snapped.valid);
      // On desktop mouse, clicking a valid tile places immediately; on touch, Confirm button commits
      if (pointerType !== 'touch' && snapped.valid) {
        this._confirmPlacement();
      }
      return;
    }

    // 3. Inspect tower or enemy
    this._inspectAt(wx, wy);
  }

  _confirmPlacement() {
    const def = this.uiState.placingTower;
    const tile = this.uiState.ghostTile;
    if (!def || !tile) return;
    const built = this.world.placeTower(def.id, tile.x, tile.y);
    if (built) {
      this._cancelPlacement(true);
      this.hud.showToast(`${def.name} built`);
      this.uiState.selectedTower = built;
      this.infoPanel.showTower(built);
    }
  }

  _inspectAt(wx, wy) {
    const gx = Math.floor(wx);
    const gy = Math.floor(wy);
    const tower = this.world.occupiedTiles.get(`${gx},${gy}`);
    if (tower) {
      this.uiState.selectedTower = tower;
      this.uiState.selectedEnemy = null;
      this.infoPanel.showTower(tower);
      this.app.audio.play('ui:click');
      return;
    }

    // Find closest enemy within 0.75 tiles
    let closest = null;
    let bestD = 0.75;
    for (const e of this.world.enemies) {
      if (!e.alive || !isEnemyVisible(e, this.world)) continue;
      const d = Math.hypot(e.x - wx, e.y - wy);
      if (d < bestD) {
        bestD = d;
        closest = e;
      }
    }
    if (closest) {
      this.uiState.selectedEnemy = closest;
      this.uiState.selectedTower = null;
      this.infoPanel.showEnemy(closest);
      this.app.audio.play('ui:click');
      return;
    }

    this.uiState.selectedTower = null;
    this.uiState.selectedEnemy = null;
    this.infoPanel.hide();
  }

  _moveKeyboardCursor(dx, dy) {
    if (!this.uiState.keyboardCursor) {
      this.uiState.keyboardCursor = { x: Math.floor(this.world.cols / 2), y: Math.floor(this.world.rows / 2) };
    } else {
      this.uiState.keyboardCursor.x = Math.max(0, Math.min(this.world.cols - 1, this.uiState.keyboardCursor.x + dx));
      this.uiState.keyboardCursor.y = Math.max(0, Math.min(this.world.rows - 1, this.uiState.keyboardCursor.y + dy));
    }
    if (this.uiState.placingTower) {
      const c = this.uiState.keyboardCursor;
      const valid = this.world.canPlaceTower(this.uiState.placingTower, c.x, c.y);
      this.uiState.ghostTile = { x: c.x, y: c.y };
      this.buildPanel.syncPlacementBar(this.uiState.placingTower, this.uiState.ghostTile, valid);
    }
  }

  _confirmKeyboardCursor() {
    const c = this.uiState.keyboardCursor;
    if (!c) return;
    if (this.uiState.placingTower) {
      this.uiState.ghostTile = { x: c.x, y: c.y };
      this._confirmPlacement();
    } else {
      this._inspectAt(c.x + 0.5, c.y + 0.5);
    }
  }

  _handleDebugAction(act, btn) {
    if (act === 'credits') {
      this.world.debugGrantCredits(500);
    } else if (act === 'skip') {
      this.world.debugSkipWave();
    } else if (act === 'spawn') {
      const firstPath = this.sector.paths[0].id;
      const enemyId = this.sector.waves[0]?.groups[0]?.enemy || this.planet.enemies[0];
      if (enemyId) this.world.spawnEnemy(enemyId, firstPath, 0, 1);
    } else if (act === 'god') {
      const enabled = this.world.debugToggleGodMode();
      btn.textContent = `God: ${enabled ? 'On' : 'Off'}`;
    }
  }

  _onVictory(res) {
    this.loop.setPaused(true);
    this.app.audio.play('victory');

    // Persist best stars, score, and Research Data
    const save = this.app.save;
    const prev = save.sectors[this.sector.id] || { stars: 0, bestScore: 0 };
    const isFirstClear = prev.stars === 0;
    const rdAward = isFirstClear ? res.rdEarned : Math.max(5, Math.round(res.rdEarned * 0.35));

    save.researchData += rdAward;
    save.sectors[this.sector.id] = {
      stars: Math.max(prev.stars, res.stars),
      bestScore: Math.max(prev.bestScore, res.score),
      bestDifficulty: res.difficulty,
    };
    this.app.persistSave();

    getRequiredElement('end-title').textContent = 'Sector Secured!';
    getRequiredElement('end-stars').textContent = formatStars(res.stars);
    getRequiredElement('end-subtitle').textContent = `${this.sector.name} holds against the native threat.`;
    getRequiredElement('end-stats').innerHTML = `
      <div class="info-stat"><span>Integrity</span><strong>${res.integrityRemaining}/${res.integrityMax}</strong></div>
      <div class="info-stat"><span>Score</span><strong>${res.score}</strong></div>
      <div class="info-stat"><span>Research Data</span><strong>+${rdAward} RD</strong></div>
      <div class="info-stat"><span>Difficulty</span><strong>${escapeHtml(res.difficulty)}</strong></div>
    `;

    const sectors = this.app.registry.sectorsByPlanet(this.planet.id);
    const idx = sectors.findIndex((s) => s.id === this.sector.id);
    const hasNext = Boolean(sectors[idx + 1] && isSectorUnlocked(sectors[idx + 1], save));
    getRequiredElement('btn-end-next').classList.toggle('hidden', !hasNext);
    this.modalEnd.classList.remove('hidden');
  }

  _onDefeat(res) {
    this.loop.setPaused(true);
    this.app.audio.play('defeat');
    getRequiredElement('end-title').textContent = 'Outpost Overrun';
    getRequiredElement('end-stars').textContent = formatStars(0);
    getRequiredElement('end-subtitle').textContent = `Perimeter breached on Wave ${res.wave}. Adjust tower mix or invest Research Data.`;
    getRequiredElement('end-stats').innerHTML = `
      <div class="info-stat"><span>Reached Wave</span><strong>${res.wave}/${this.world.waves.totalWaves}</strong></div>
      <div class="info-stat"><span>Kills</span><strong>${this.world.enemiesKilled}</strong></div>
    `;
    getRequiredElement('btn-end-next').classList.add('hidden');
    this.modalEnd.classList.remove('hidden');
  }

  destroy() {
    this.loop.stop();
    this.input.destroy();
    this.hud.destroy();
    this.buildPanel.destroy();
    this.infoPanel.destroy();
    this._resizeObserver?.disconnect();
    this._resizeObserver = null;
    window.removeEventListener('resize', this._onResize);
    for (const unsub of this._unsubs) unsub();
    this._unsubs.length = 0;

    if (this._onResume) getRequiredElement('btn-resume').removeEventListener('click', this._onResume);
    if (this._onRestart) getRequiredElement('btn-restart').removeEventListener('click', this._onRestart);
    if (this._onPauseSettings) getRequiredElement('btn-pause-settings').removeEventListener('click', this._onPauseSettings);
    if (this._onQuit) getRequiredElement('btn-quit-sector').removeEventListener('click', this._onQuit);
    if (this._onEndNext) getRequiredElement('btn-end-next').removeEventListener('click', this._onEndNext);
    if (this._onRestart) getRequiredElement('btn-end-retry').removeEventListener('click', this._onRestart);
    if (this._onQuit) getRequiredElement('btn-end-map').removeEventListener('click', this._onQuit);

    this.modalPause.classList.add('hidden');
    this.modalEnd.classList.add('hidden');
  }
}

const app = new FootholdApp();
await app.boot();
