import pulseTurret from './towers/pulse-turret.js';
import arcCoil from './towers/arc-coil.js';
import mortarBattery from './towers/mortar-battery.js';
import cryoEmitter from './towers/cryo-emitter.js';
import flakArray from './towers/flak-array.js';
import fabricator from './towers/fabricator.js';

import skitterling from './enemies/skitterling.js';
import thornback from './enemies/thornback.js';
import sporeDrifter from './enemies/spore-drifter.js';
import mireColossus from './enemies/mire-colossus.js';

import techNodes from './tech/nodes.js';

import keplersRest from './planets/keplers-rest/planet.js';
import kepler1 from './planets/keplers-rest/sectors/sector-1.js';
import kepler2 from './planets/keplers-rest/sectors/sector-2.js';
import kepler3 from './planets/keplers-rest/sectors/sector-3.js';

import cinder from './planets/cinder/planet.js';
import cinder1 from './planets/cinder/sectors/sector-1.js';

export const manifest = {
  towers: [pulseTurret, arcCoil, mortarBattery, cryoEmitter, flakArray, fabricator],
  enemies: [skitterling, thornback, sporeDrifter, mireColossus],
  tech: techNodes,
  planets: [keplersRest, cinder],
  sectors: [kepler1, kepler2, kepler3, cinder1],
};

export function buildRegistry(data = manifest) {
  const errors = [];
  const registry = {
    towers: new Map(),
    enemies: new Map(),
    tech: new Map(),
    planets: new Map(),
    sectors: new Map(),
  };

  function registerAll(list, map, label) {
    for (const item of list) {
      if (!item || !item.id) {
        errors.push(`${label}: missing required field 'id'`);
        continue;
      }
      if (map.has(item.id)) {
        errors.push(`${label} (${item.id}): duplicate id`);
      }
      map.set(item.id, item);
    }
  }

  registerAll(data.towers, registry.towers, 'towers');
  registerAll(data.enemies, registry.enemies, 'enemies');
  registerAll(data.tech, registry.tech, 'tech');
  registerAll(data.planets, registry.planets, 'planets');
  registerAll(data.sectors, registry.sectors, 'sectors');

  // Cross-reference validation
  for (const sector of registry.sectors.values()) {
    if (!registry.planets.has(sector.planet)) {
      errors.push(`sectors/${sector.id}.js: field 'planet' references unknown planet '${sector.planet}'`);
    }
    for (const tid of sector.towers || []) {
      if (!registry.towers.has(tid)) {
        errors.push(`sectors/${sector.id}.js: field 'towers' references unknown tower '${tid}'`);
      }
    }
    for (const wave of sector.waves || []) {
      for (const group of wave.groups || []) {
        if (!registry.enemies.has(group.enemy)) {
          errors.push(`sectors/${sector.id}.js: wave group references unknown enemy '${group.enemy}'`);
        }
      }
    }
  }

  return { registry, errors };
}