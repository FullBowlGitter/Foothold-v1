// js/engine/storage.js
// Namespaced, versioned persistence under localStorage key `foothold.save`.

export const SAVE_KEY = 'foothold.save';
export const CURRENT_SCHEMA_VERSION = 1;

export function createDefaultSave() {
  return {
    version: CURRENT_SCHEMA_VERSION,
    researchData: 0,
    unlockedTech: [],
    sectors: {}, // { [sectorId]: { stars: number, bestScore: number, bestDifficulty: string } }
    settings: {
      waitBetweenWaves: false,
      colorblind: false,
      reducedMotion: false,
      largeText: false,
      sound: true,
      difficulty: 'pioneer',
    },
  };
}

/**
 * Migration table keyed by source schema version.
 * Each migrator transforms version N -> N+1.
 */
export const MIGRATIONS = {
  0(raw) {
    const base = createDefaultSave();
    return {
      ...base,
      version: 1,
      researchData: Number(raw.researchData ?? raw.rd ?? 0) || 0,
      unlockedTech: Array.isArray(raw.unlockedTech) ? [...raw.unlockedTech] : [],
      sectors: raw.sectors && typeof raw.sectors === 'object' ? { ...raw.sectors } : {},
      settings: {
        ...base.settings,
        ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}),
      },
    };
  },
};

export function migrateSave(raw) {
  if (!raw || typeof raw !== 'object') return createDefaultSave();
  let data = { ...raw };
  let ver = Number.isInteger(data.version) ? data.version : 0;

  while (ver < CURRENT_SCHEMA_VERSION) {
    const fn = MIGRATIONS[ver];
    if (!fn) {
      return createDefaultSave();
    }
    data = fn(data);
    ver = data.version;
  }

  const defaults = createDefaultSave();
  return {
    version: CURRENT_SCHEMA_VERSION,
    researchData: Math.max(0, Math.floor(Number(data.researchData) || 0)),
    unlockedTech: Array.isArray(data.unlockedTech) ? [...new Set(data.unlockedTech.map(String))] : [],
    sectors: data.sectors && typeof data.sectors === 'object' ? { ...data.sectors } : {},
    settings: {
      ...defaults.settings,
      ...(data.settings && typeof data.settings === 'object' ? data.settings : {}),
    },
  };
}

export function loadSave(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    return migrateSave(JSON.parse(raw));
  } catch {
    return createDefaultSave();
  }
}

export function writeSave(save, storage = globalThis.localStorage) {
  try {
    const clean = migrateSave(save);
    storage?.setItem(SAVE_KEY, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}

export function exportSaveString(save) {
  const clean = migrateSave(save);
  const json = JSON.stringify(clean);
  if (typeof btoa === 'function') {
    return 'FOOTHOLD1:' + btoa(unescape(encodeURIComponent(json)));
  }
  return json;
}

export function importSaveString(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) throw new Error('Save text is empty.');
  let json = trimmed;
  if (trimmed.startsWith('FOOTHOLD1:')) {
    const payload = trimmed.slice('FOOTHOLD1:'.length);
    json = decodeURIComponent(escape(atob(payload)));
  }
  const parsed = JSON.parse(json);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid save structure.');
  }
  return migrateSave(parsed);
}
