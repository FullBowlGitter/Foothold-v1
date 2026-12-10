import { buildRegistry } from './content/index.js';
import { createEventBus } from './engine/events.js';
import { loadSave, writeSave } from './engine/storage.js';
import { createAudio } from './engine/audio.js';
import { createGameLoop } from './engine/loop.js';
import { createInputHandler } from './engine/input.js';
import { createRenderer } from './engine/renderer.js';
import { createWorld } from './game/world.js';
import { createCampaignUI } from './ui/campaignmap.js';
import { createMenusUI } from './ui/menus.js';
import { renderBuildPalette } from './ui/buildpanel.js';
import { renderInfoPanel } from './ui/infopanel.js';
import { updateHud } from './ui/hud.js';

const { registry, errors } = buildRegistry();
if (errors.length > 0) {
  const errScreen = document.getElementById('error-screen');
  const errList = document.getElementById('error-list');
  errScreen.classList.remove('hidden');
  for (const msg of errors) {
    const li = document.createElement('li');
    li.textContent = msg;
    errList.appendChild(li);
  }
  throw new Error('Content validation failed');
}

let save = loadSave();
const audio = createAudio();
audio.setEnabled(save.settings.audio);

const screens = {
  title: document.getElementById('screen-title'),
  orbit: document.getElementById('screen-orbit'),
  planet: document.getElementById('screen-planet'),
  tech: document.getElementById('screen-tech'),
  settings: document.getElementById('screen-settings'),
  game: document.getElementById('screen-game'),
};

let currentScreen = 'title';
let previousScreen = 'orbit';

function showScreen(name) {
  previousScreen = currentScreen;
  currentScreen = name;
  for (const [key, el] of Object.entries(screens)) {
    el.classList.toggle('hidden', key !== name);
  }
}

function saveAndRefresh() {
  writeSave(save);
  audio.setEnabled(save.settings.audio);
}

const menusUI = createMenusUI({
  registry,
  getSave: () => save,
  replaceSave: (next) => {
    save = next;
    saveAndRefresh();
  },
  saveAndRefresh,
  onBackFromSubscreen: () => {
    const target = previousScreen === 'game' ? 'planet' : previousScreen;
    showScreen(target);
    if (target === 'orbit') campaignUI.renderOrbit();
    if (target === 'planet') campaignUI.openPlanetMap(save.selectedPlanet);
  },
});
menusUI.syncSettingsUI();

const campaignUI = createCampaignUI({
  registry,
  getSave: () => save,
  saveAndRefresh,
  onLaunchSector: (sector, opts) => startSector(sector, opts),
  onOpenTech: () => {
    showScreen('tech');
    menusUI.renderTechTree();
  },
  onOpenSettings: () => {
    showScreen('settings');
    menusUI.syncSettingsUI();
  },
  onOpenTitle: () => showScreen('title'),
});

// Tactical Game State
const gameCanvas = document.getElementById('game-canvas');
const renderer = createRenderer(gameCanvas);
let activeWorld = null;
let activeLaunchOpts = null;
let availableTowers = [];

const uiState = {
  pendingBuild: null,
  hoverTile: null,
  selectedTower: null,
  canPlaceAt: (tx, ty) => activeWorld?.canPlaceTower(tx, ty) ?? false,
};

const loop = createGameLoop({
  step: (dt) => {
    if (!activeWorld) return;
    activeWorld.step(dt);
    updateHud(activeWorld);
  },
  render: () => {
    if (!activeWorld) return;
    renderer.render(activeWorld, uiState);
  },
});

function refreshPalette() {
  if (!activeWorld) return;
  renderBuildPalette({
    container: document.getElementById('build-palette'),
    towers: availableTowers,
    credits: activeWorld.credits,
    selectedTowerId: uiState.pendingBuild?.id || null,
    onSelect: (def) => {
      uiState.selectedTower = null;
      renderInfoPanel({ world: activeWorld, tower: null });
      uiState.pendingBuild = uiState.pendingBuild?.id === def.id ? null : def;
      document.getElementById('placement-bar').classList.toggle('hidden', !uiState.pendingBuild);
      document.getElementById('placement-label').textContent = uiState.pendingBuild ? def.name : '';
      refreshPalette();
    },
  });
}

function selectPlacedTower(tower) {
  uiState.pendingBuild = null;
  document.getElementById('placement-bar').classList.add('hidden');
  uiState.selectedTower = tower;
  refreshPalette();

  renderInfoPanel({
    world: activeWorld,
    tower,
    onUpgrade: (t, branchIdx) => {
      if (activeWorld.upgradeTower(t, branchIdx)) {
        audio.playBuild();
        refreshPalette();
        selectPlacedTower(t);
      }
    },
    onSell: (t) => {
      if (activeWorld.sellTower(t)) {
        selectPlacedTower(null);
        refreshPalette();
      }
    },
    onChangeTargeting: (t, mode) => {
      t.targeting = mode;
      selectPlacedTower(t);
    },
    onClose: () => selectPlacedTower(null),
  });
}

function startSector(sector, opts) {
  activeLaunchOpts = opts;
  const planet = registry.planets.get(sector.planet);
  const events = createEventBus();

  events.on('tower:fired', ({ tower }) => audio.playShoot(tower.stats.damageType));
  events.on('wave:started', () => audio.playWave());
  events.on('economy:income', () => refreshPalette());
  events.on('enemy:died', () => refreshPalette());

  events.on('sector:won', ({ stars }) => {
    loop.setPaused(true);
    audio.playVictory();
    const prev = save.sectors[sector.id] || { stars: 0, bestScore: 0 };
    const reward = prev.stars === 0 ? (sector.researchReward || 15) : Math.floor((sector.researchReward || 15) * 0.25);
    const modBonus = opts.modifier === 'lean-colony' ? 1.2 : 1.0;
    const totalRd = Math.round(reward * modBonus);

    save.researchData += totalRd;
    save.sectors[sector.id] = {
      stars: Math.max(prev.stars, stars),
      bestScore: Math.max(prev.bestScore, activeWorld.score),
    };
    saveAndRefresh();

    openSectorModal({
      title: 'Sector Secured',
      body: `${sector.name} outpost perimeter stabilised.`,
      stars,
      rd: totalRd,
      canResume: false,
    });
  });

  events.on('sector:lost', () => {
    loop.setPaused(true);
    audio.playDefeat();
    openSectorModal({
      title: 'Outpost Lost',
      body: 'Critical outpost integrity fell to zero.',
      stars: 0,
      rd: 0,
      canResume: false,
    });
  });

  activeWorld = createWorld({
    sector,
    planet,
    registry,
    events,
    options: {
      ...opts,
      waitBetweenWaves: save.settings.waitBetweenWaves,
    },
  });

  availableTowers = sector.towers
    .map((id) => registry.towers.get(id))
    .filter((t) => t && (!t.unlock || t.unlock === 'start' || save.unlockedTech.includes(t.unlock)));

  uiState.pendingBuild = null;
  uiState.hoverTile = null;
  uiState.selectedTower = null;
  document.getElementById('sector-modal').classList.add('hidden');
  document.getElementById('placement-bar').classList.add('hidden');
  renderInfoPanel({ world: activeWorld, tower: null });

  renderer.resetCamera();
  renderer.bakeTerrain(activeWorld);
  showScreen('game');
  updateHud(activeWorld);
  refreshPalette();

  loop.setSpeed(1);
  document.getElementById('btn-speed').textContent = '1×';
  loop.setPaused(false);
  loop.start();
}

function openSectorModal({ title, body, stars, rd, canResume }) {
  const modal = document.getElementById('sector-modal');
  modal.classList.remove('hidden');
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').textContent = body;

  const starEl = document.getElementById('modal-stars');
  const rewardEl = document.getElementById('modal-rewards');
  if (stars > 0) {
    starEl.classList.remove('hidden');
    starEl.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    rewardEl.classList.remove('hidden');
    document.getElementById('modal-rd').textContent = `+${rd} RD`;
  } else {
    starEl.classList.add('hidden');
    rewardEl.classList.add('hidden');
  }
  document.getElementById('btn-modal-resume').classList.toggle('hidden', !canResume);
}

createInputHandler(gameCanvas, {
  getViewTransform: () => renderer.getViewTransform(),
  onFirstGesture: () => audio.unlock(),
  onHover: (pos, isTouch) => {
    if (!uiState.pendingBuild) return;
    // Offset one tile above finger on touch so the finger never obscures placement
    uiState.hoverTile = { tx: pos.tx, ty: isTouch ? Math.max(0, pos.ty - 1) : pos.ty };
  },
  onTap: (pos, isTouch) => {
    if (!activeWorld) return;
    if (uiState.pendingBuild) {
      const targetTy = isTouch ? Math.max(0, pos.ty - 1) : pos.ty;
      uiState.hoverTile = { tx: pos.tx, ty: targetTy };
      if (!isTouch && activeWorld.canPlaceTower(pos.tx, targetTy)) {
        const built = activeWorld.buildTower(uiState.pendingBuild.id, pos.tx, targetTy);
        if (built) {
          audio.playBuild();
          uiState.pendingBuild = null;
          document.getElementById('placement-bar').classList.add('hidden');
          refreshPalette();
        }
      }
      return;
    }

    const hitTower = activeWorld.towers.find((t) => t.tx === pos.tx && t.ty === pos.ty);
    selectPlacedTower(hitTower || null);
  },
  onPanZoom: (delta) => renderer.panZoom(delta),
});

document.getElementById('btn-confirm-build').onclick = () => {
  if (!activeWorld || !uiState.pendingBuild || !uiState.hoverTile) return;
  const { tx, ty } = uiState.hoverTile;
  const built = activeWorld.buildTower(uiState.pendingBuild.id, tx, ty);
  if (built) {
    audio.playBuild();
    uiState.pendingBuild = null;
    document.getElementById('placement-bar').classList.add('hidden');
    refreshPalette();
  }
};

document.getElementById('btn-cancel-build').onclick = () => {
  uiState.pendingBuild = null;
  document.getElementById('placement-bar').classList.add('hidden');
  refreshPalette();
};

document.getElementById('btn-call-wave').onclick = () => {
  if (activeWorld?.callWave()) refreshPalette();
};

document.getElementById('btn-speed').onclick = (e) => {
  const next = loop.getSpeed() === 1 ? 2 : loop.getSpeed() === 2 ? 3 : 1;
  loop.setSpeed(next);
  e.target.textContent = `${next}×`;
};

document.getElementById('btn-game-menu').onclick = () => {
  loop.setPaused(true);
  openSectorModal({
    title: 'Simulation Paused',
    body: 'Outpost systems on standby.',
    stars: 0,
    rd: 0,
    canResume: true,
  });
};

document.getElementById('btn-modal-resume').onclick = () => {
  document.getElementById('sector-modal').classList.add('hidden');
  loop.setPaused(false);
};

document.getElementById('btn-modal-retry').onclick = () => {
  if (activeWorld) startSector(activeWorld.sector, activeLaunchOpts);
};

document.getElementById('btn-modal-abort').onclick = () => {
  loop.stop();
  const planetId = activeWorld?.sector.planet || save.selectedPlanet;
  activeWorld = null;
  showScreen('planet');
  campaignUI.openPlanetMap(planetId);
};

// Title navigation
document.getElementById('btn-continue').onclick = () => {
  audio.unlock();
  showScreen('orbit');
  campaignUI.renderOrbit();
};

document.getElementById('btn-settings-title').onclick = () => {
  showScreen('settings');
  menusUI.syncSettingsUI();
};

// Auto-pause when tab loses visibility
document.addEventListener('visibilitychange', () => {
  if (document.hidden && currentScreen === 'game' && activeWorld?.status === 'playing') {
    loop.setPaused(true);
    openSectorModal({
      title: 'Paused',
      body: 'Auto-paused while inactive.',
      stars: 0,
      rd: 0,
      canResume: true,
    });
  }
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (currentScreen !== 'game' || !activeWorld) return;
  if (e.code === 'Space') {
    e.preventDefault();
    activeWorld.callWave();
  } else if (e.key === 'f' || e.key === 'F') {
    document.getElementById('btn-speed').click();
  } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
    document.getElementById('btn-game-menu').click();
  } else if ((e.key === 'u' || e.key === 'U') && uiState.selectedTower) {
    if (activeWorld.upgradeTower(uiState.selectedTower, 0)) selectPlacedTower(uiState.selectedTower);
  } else if ((e.key === 's' || e.key === 'S') && uiState.selectedTower) {
    if (activeWorld.sellTower(uiState.selectedTower)) selectPlacedTower(null);
  } else if (e.key >= '1' && e.key <= '9') {
    const def = availableTowers[Number(e.key) - 1];
    if (def) {
      uiState.pendingBuild = def;
      refreshPalette();
    }
  }
});

// Optional ?debug query parameter
if (new URLSearchParams(window.location.search).has('debug')) {
  document.getElementById('btn-debug-toggle').classList.remove('hidden');
  document.getElementById('btn-debug-toggle').onclick = () => {
    document.getElementById('debug-panel').classList.toggle('hidden');
  };
  document.getElementById('dbg-credits').onclick = () => {
    if (activeWorld) {
      activeWorld.credits += 500;
      refreshPalette();
    }
  };
  document.getElementById('dbg-skip').onclick = () => {
    if (activeWorld) {
      activeWorld.enemies.forEach((e) => (e.alive = false));
      activeWorld.waves.active = false;
      activeWorld.waves.index++;
    }
  };
  document.getElementById('dbg-god').onclick = (e) => {
    if (activeWorld) {
      activeWorld.invincible = !activeWorld.invincible;
      e.target.textContent = `Invincible: ${activeWorld.invincible ? 'ON' : 'OFF'}`;
    }
  };
}