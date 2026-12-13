// js/engine/storage.js
// Namespaced, versioned persistence under localStorage key `foothold.save`.

import { isSafeContentId } from './content-id.js';

export const SAVE_KEY = 'foothold.save';
export const SAVE_RECOVERY_KEY = 'foothold.save.recovery';
export const CURRENT_SCHEMA_VERSION = 5;

const VALID_DIFFICULTIES = new Set(['settler', 'pioneer', 'veteran']);

function finiteTimestamp(value) {
  const numeric = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : 0;
}

function finiteNonnegativeInteger(value) {
  const numeric = (typeof value === 'number' || typeof value === 'string') ? Number(value) : NaN;
  return Number.isFinite(numeric) ? Math.max(0, Math.floor(numeric)) : 0;
}

function sanitizeSectors(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};

  const clean = {};
  for (const [sectorId, record] of Object.entries(value)) {
    if (!isSafeContentId(sectorId) || !record || typeof record !== 'object' || Array.isArray(record)) continue;
    clean[sectorId] = {
      stars: Math.min(3, finiteNonnegativeInteger(record.stars)),
      bestScore: finiteNonnegativeInteger(record.bestScore),
      bestDifficulty: VALID_DIFFICULTIES.has(record.bestDifficulty) ? record.bestDifficulty : 'pioneer',
    };
  }
  return clean;
}

function sanitizeSettings(value) {
  const defaults = createDefaultSave().settings;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return defaults;

  return {
    waitBetweenWaves: typeof value.waitBetweenWaves === 'boolean'
      ? value.waitBetweenWaves
      : defaults.waitBetweenWaves,
    colorblind: typeof value.colorblind === 'boolean' ? value.colorblind : defaults.colorblind,
    reducedMotion: typeof value.reducedMotion === 'boolean' ? value.reducedMotion : defaults.reducedMotion,
    largeText: typeof value.largeText === 'boolean' ? value.largeText : defaults.largeText,
    sound: typeof value.sound === 'boolean' ? value.sound : defaults.sound,
    tutorials: typeof value.tutorials === 'boolean' ? value.tutorials : defaults.tutorials,
    difficulty: VALID_DIFFICULTIES.has(value.difficulty) ? value.difficulty : defaults.difficulty,
    tursoEnabled: typeof value.tursoEnabled === 'boolean' ? value.tursoEnabled : defaults.tursoEnabled,
    tursoUrl: typeof value.tursoUrl === 'string' ? value.tursoUrl.trim().slice(0, 500) : '',
    towerPaletteOrder: Array.isArray(value.towerPaletteOrder)
      ? [...new Set(value.towerPaletteOrder.filter(isSafeContentId))].slice(0, 100)
      : defaults.towerPaletteOrder,
    towerPaletteHidden: Array.isArray(value.towerPaletteHidden)
      ? [...new Set(value.towerPaletteHidden.filter(isSafeContentId))].slice(0, 100)
      : defaults.towerPaletteHidden,
  };
}

export function createDefaultSave() {
  return {
    version: CURRENT_SCHEMA_VERSION,
    updatedAt: 0,
    researchData: 0,
    unlockedTech: [],
    lastPlanetId: 'keplers-rest',
    lastSectorId: 'keplers-rest-1',
    sectors: {}, // { [sectorId]: { stars: number, bestScore: number, bestDifficulty: string } }
    settings: {
      waitBetweenWaves: false,
      colorblind: false,
      reducedMotion: false,
      largeText: false,
      sound: true,
      tutorials: true,
      difficulty: 'pioneer',
      tursoEnabled: false,
      tursoUrl: '',
      towerPaletteOrder: [],
      towerPaletteHidden: [],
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
  1(raw) {
    return {
      ...createDefaultSave(),
      ...raw,
      version: 2,
      lastPlanetId: raw.lastPlanetId || 'keplers-rest',
      lastSectorId: raw.lastSectorId || 'keplers-rest-1',
    };
  },
  2(raw) {
    const base = createDefaultSave();
    return {
      ...base,
      ...raw,
      version: 3,
      updatedAt: finiteTimestamp(raw.updatedAt),
      settings: {
        ...base.settings,
        ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}),
        tursoEnabled: false,
        tursoUrl: '',
      },
    };
  },
  3(raw) {
    return {
      ...createDefaultSave(),
      ...raw,
      version: 4,
      updatedAt: finiteTimestamp(raw.updatedAt),
    };
  },
  4(raw) {
    const base = createDefaultSave();
    return {
      ...base,
      ...raw,
      version: 5,
      updatedAt: finiteTimestamp(raw.updatedAt),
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
  if (ver > CURRENT_SCHEMA_VERSION) {
    throw new UnsupportedSaveVersionError(ver);
  }

  while (ver < CURRENT_SCHEMA_VERSION) {
    const fn = MIGRATIONS[ver];
    if (!fn) {
      return createDefaultSave();
    }
    data = fn(data);
    ver = data.version;
  }

  return {
    version: CURRENT_SCHEMA_VERSION,
    updatedAt: finiteTimestamp(data.updatedAt),
    researchData: finiteNonnegativeInteger(data.researchData),
    unlockedTech: Array.isArray(data.unlockedTech)
      ? [...new Set(data.unlockedTech.filter(isSafeContentId))]
      : [],
    lastPlanetId: isSafeContentId(data.lastPlanetId) ? data.lastPlanetId : 'keplers-rest',
    lastSectorId: isSafeContentId(data.lastSectorId) ? data.lastSectorId : 'keplers-rest-1',
    sectors: sanitizeSectors(data.sectors),
    settings: sanitizeSettings(data.settings),
  };
}

export class UnsupportedSaveVersionError extends Error {
  constructor(foundVersion) {
    super(`Save version ${foundVersion} is newer than this Foothold build supports.`);
    this.name = 'UnsupportedSaveVersionError';
    this.foundVersion = foundVersion;
  }
}

export class CorruptSaveError extends Error {
  constructor(raw) {
    super('The browser save could not be parsed or migrated. It has been preserved for recovery.');
    this.name = 'CorruptSaveError';
    this.raw = raw;
  }
}

export function loadSave(storage = globalThis.localStorage) {
  const raw = storage?.getItem(SAVE_KEY);
  if (!raw) return createDefaultSave();
  try {
    return migrateSave(JSON.parse(raw));
  } catch (error) {
    if (error instanceof UnsupportedSaveVersionError) throw error;
    try {
      storage?.setItem(SAVE_RECOVERY_KEY, raw);
    } catch {
      // Recovery storage is best-effort; the original SAVE_KEY remains untouched.
    }
    throw new CorruptSaveError(raw);
  }
}

export function getSaveRecoveryRaw(storage = globalThis.localStorage) {
  return storage?.getItem(SAVE_RECOVERY_KEY) || storage?.getItem(SAVE_KEY) || '';
}

export function resetSaveRecovery(storage = globalThis.localStorage) {
  try {
    storage?.removeItem(SAVE_KEY);
    storage?.removeItem(SAVE_RECOVERY_KEY);
    return true;
  } catch {
    return false;
  }
}

export function writeSave(save, storage = globalThis.localStorage) {
  try {
    const existingRaw = storage?.getItem(SAVE_KEY);
    let existingSave = null;

    if (existingRaw) {
      let existing;
      try {
        existing = JSON.parse(existingRaw);
      } catch {
        return { status: 'corrupt', save: null, existingSave: null };
      }
      if (Number.isInteger(existing?.version) && existing.version > CURRENT_SCHEMA_VERSION) {
        return { status: 'unsupported', save: null, existingSave: null };
      }
      try {
        existingSave = migrateSave(existing);
      } catch {
        return { status: 'corrupt', save: null, existingSave: null };
      }
    }

    const clean = migrateSave(save);
    if (existingSave
      && finiteTimestamp(clean.updatedAt) < finiteTimestamp(existingSave.updatedAt)) {
      return { status: 'conflict', save: clean, existingSave };
    }

    storage?.setItem(SAVE_KEY, JSON.stringify(clean));
    return { status: 'saved', save: clean, existingSave };
  } catch {
    return { status: 'unavailable', save: null, existingSave: null };
  }
}

export async function writeSaveLocked(save, storage = globalThis.localStorage) {
  const locks = globalThis.navigator?.locks;
  if (locks && typeof locks.request === 'function') {
    try {
      return await locks.request('foothold-save-write', { mode: 'exclusive' }, () => writeSave(save, storage));
    } catch {
      return { status: 'unavailable', save: null, existingSave: null };
    }
  }
  return writeSave(save, storage);
}

export function createCredentialFreeSave(save) {
  const clean = migrateSave(save);
  const safe = JSON.parse(JSON.stringify(clean));
  if (safe.settings) {
    delete safe.settings.tursoEnabled;
    delete safe.settings.tursoUrl;
    delete safe.settings.tursoToken;
  }
  return safe;
}

function bytesToBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, Math.min(i + chunkSize, bytes.length)));
  }
  return btoa(binary);
}

function base64ToBytes(payload) {
  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function exportSaveString(save) {
  const json = JSON.stringify(createCredentialFreeSave(save));
  if (typeof btoa === 'function' && typeof TextEncoder === 'function') {
    return 'FOOTHOLD1:' + bytesToBase64(new TextEncoder().encode(json));
  }
  return json;
}

export function importSaveString(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) throw new Error('Save text is empty.');
  let json = trimmed;
  if (trimmed.startsWith('FOOTHOLD1:')) {
    const payload = trimmed.slice('FOOTHOLD1:'.length);
    if (typeof atob !== 'function' || typeof TextDecoder !== 'function') throw new Error('Base64 save import is unavailable.');
    json = new TextDecoder('utf-8', { fatal: true }).decode(base64ToBytes(payload));
  }
  const parsed = JSON.parse(json);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid save structure.');
  }
  return migrateSave(parsed);
}
