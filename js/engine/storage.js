const STORAGE_KEY = 'foothold.save';
export const CURRENT_SAVE_VERSION = 3;

export function defaultSave() {
  return {
    version: CURRENT_SAVE_VERSION,
    researchData: 15,
    unlockedTech: ['tech-pulse', 'tech-cryo', 'tech-mortar'],
    sectors: {}, // { [sectorId]: { stars: 1..3, bestScore: number } }
    selectedPlanet: 'keplers-rest',
    difficulty: 'pioneer',
    settings: {
      waitBetweenWaves: false,
      audio: true,
      colourblind: false,
      reducedMotion: false,
      textScale: 1,
    },
  };
}

const MIGRATIONS = {
  1: (data) => ({
    ...data,
    version: 2,
    unlockedTech: data.unlockedTech || ['tech-pulse', 'tech-cryo', 'tech-mortar'],
    difficulty: 'pioneer',
  }),
  2: (data) => ({
    ...data,
    version: 3,
    selectedPlanet: data.selectedPlanet || 'keplers-rest',
    settings: {
      waitBetweenWaves: false,
      audio: true,
      colourblind: false,
      reducedMotion: false,
      textScale: 1,
      ...(data.settings || {}),
    },
  }),
};

export function migrateSave(raw) {
  if (!raw || typeof raw !== 'object') return defaultSave();
  let save = { ...defaultSave(), ...raw };
  let ver = Number(save.version) || 1;
  while (ver < CURRENT_SAVE_VERSION && MIGRATIONS[ver]) {
    save = MIGRATIONS[ver](save);
    ver = save.version;
  }
  save.version = CURRENT_SAVE_VERSION;
  return save;
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSave();
    return migrateSave(JSON.parse(raw));
  } catch {
    return defaultSave();
  }
}

export function writeSave(save) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function exportSaveString(save) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(save))));
}

export function importSaveString(text) {
  const cleaned = text.trim();
  const json = decodeURIComponent(escape(atob(cleaned)));
  const parsed = JSON.parse(json);
  if (typeof parsed !== 'object' || parsed === null || !('sectors' in parsed)) {
    throw new Error('Invalid save payload.');
  }
  return migrateSave(parsed);
}

export function totalStars(save) {
  return Object.values(save.sectors || {}).reduce((sum, s) => sum + (s.stars || 0), 0);
}