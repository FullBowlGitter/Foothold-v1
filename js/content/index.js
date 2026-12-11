// js/content/index.js
// Central content manifests (Section 11.6).
// Adding a tower, enemy, planet, or sector requires one import and one array entry below.

import { validateContent } from '../game/validator.js';

// Towers
import pulseTurret from './towers/pulse-turret.js';
import arcCoil from './towers/arc-coil.js';
import mortarBattery from './towers/mortar-battery.js';
import cryoEmitter from './towers/cryo-emitter.js';
import flakArray from './towers/flak-array.js';
import fabricator from './towers/fabricator.js';

// Enemies
import skitterling from './enemies/skitterling.js';
import thornback from './enemies/thornback.js';
import sporeDrifter from './enemies/spore-drifter.js';
import mireColossus from './enemies/mire-colossus.js';

// Shared data lists
import { projectiles } from './projectiles/index.js';
import { statuses } from './statuses/index.js';
import { abilities } from './abilities/index.js';
import { techNodes } from './tech/index.js';
import { modifiers } from './modifiers/index.js';

// Planets
import keplersRest from './planets/keplers-rest/planet.js';
import cinder from './planets/cinder/planet.js';
import hoarfrost from './planets/hoarfrost/planet.js';
import sirocco from './planets/sirocco/planet.js';
import gloam from './planets/gloam/planet.js';

// Sectors (Kepler's Rest complete 5-sector campaign)
import krLandingZone from './planets/keplers-rest/sectors/landing-zone.js';
import krRiverCrossing from './planets/keplers-rest/sectors/river-crossing.js';
import krCanopyRidge from './planets/keplers-rest/sectors/canopy-ridge.js';
import krVeinBasin from './planets/keplers-rest/sectors/vein-basin.js';
import krMireHeart from './planets/keplers-rest/sectors/mire-heart.js';

export const manifest = {
  towers: [pulseTurret, arcCoil, mortarBattery, cryoEmitter, flakArray, fabricator],
  enemies: [skitterling, thornback, sporeDrifter, mireColossus],
  projectiles,
  statuses,
  abilities,
  tech: techNodes,
  modifiers,
  planets: [keplersRest, cinder, hoarfrost, sirocco, gloam],
  sectors: [krLandingZone, krRiverCrossing, krCanopyRidge, krVeinBasin, krMireHeart],
};

function toMap(list) {
  const m = new Map();
  for (const item of list) m.set(item.id, item);
  return m;
}

/**
 * Validates all registered content and builds lookup tables.
 * Returns { ok, errors, registry }.
 */
export function buildRegistry(customManifest = manifest) {
  const errors = validateContent(customManifest);
  const hazards = new Map();
  for (const p of customManifest.planets || []) {
    for (const [hid, hdef] of Object.entries(p.hazardDefs || {})) {
      hazards.set(hid, hdef);
    }
  }

  const registry = {
    manifest: customManifest,
    towers: toMap(customManifest.towers || []),
    enemies: toMap(customManifest.enemies || []),
    projectiles: toMap(customManifest.projectiles || []),
    statuses: toMap(customManifest.statuses || []),
    abilities: toMap(customManifest.abilities || []),
    tech: toMap(customManifest.tech || []),
    modifiers: toMap(customManifest.modifiers || []),
    planets: toMap(customManifest.planets || []),
    sectors: toMap(customManifest.sectors || []),
    hazards,
    sectorsByPlanet(planetId) {
      return (customManifest.sectors || []).filter((s) => s.planet === planetId);
    },
  };

  return { ok: errors.length === 0, errors, registry };
}
