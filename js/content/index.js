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
import flameProjector from './towers/flame-projector.js';
import railgunSpire from './towers/railgun-spire.js';
import seismicPulser from './towers/seismic-pulser.js';
import toxinSprayer from './towers/toxin-sprayer.js';
import sensorMast from './towers/sensor-mast.js';
import harpoonBattery from './towers/harpoon-battery.js';
import siphonSpire from './towers/siphon-spire.js';
import cauteriserBeacon from './towers/cauteriser-beacon.js';
import faradayPylon from './towers/faraday-pylon.js';
import frostAnchor from './towers/frost-anchor.js';
import prismFocuser from './towers/prism-focuser.js';

// Enemies
import skitterling from './enemies/skitterling.js';
import thornback from './enemies/thornback.js';
import sporeDrifter from './enemies/spore-drifter.js';
import mireColossus from './enemies/mire-colossus.js';
import magmaCrawler from './enemies/magma-crawler.js';
import slagBrute from './enemies/slag-brute.js';
import slagling from './enemies/slagling.js';
import ashWraith from './enemies/ash-wraith.js';
import frostmite from './enemies/frostmite.js';
import glacierShell from './enemies/glacier-shell.js';
import auroraJelly from './enemies/aurora-jelly.js';
import sandBurrower from './enemies/sand-burrower.js';
import dustSkimmer from './enemies/dust-skimmer.js';
import duneWurm from './enemies/dune-wurm.js';
import glassSprite from './enemies/glass-sprite.js';
import phaseStalker from './enemies/phase-stalker.js';
import warden from './enemies/warden.js';

import reefSkimmer from './enemies/reef-skimmer.js';
import coralHulker from './enemies/coral-hulker.js';
import pearlRaider from './enemies/pearl-raider.js';
import abyssalLeviathan from './enemies/abyssal-leviathan.js';
import sporelingPod from './enemies/sporeling-pod.js';
import blightLeech from './enemies/blight-leech.js';
import capGoliath from './enemies/cap-goliath.js';
import mycelialOvermind from './enemies/mycelial-overmind.js';
import scrapMite from './enemies/scrap-mite.js';
import voltHauler from './enemies/volt-hauler.js';
import empWalker from './enemies/emp-walker.js';
import foundryDreadnought from './enemies/foundry-dreadnought.js';
import galeDart from './enemies/gale-dart.js';
import cloudDiver from './enemies/cloud-diver.js';
import tempestCarrier from './enemies/tempest-carrier.js';
import zephyrSovereign from './enemies/zephyr-sovereign.js';
import hardlightSentinel from './enemies/hardlight-sentinel.js';
import nullWeaver from './enemies/null-weaver.js';
import conduitGolem from './enemies/conduit-golem.js';
import theArchitect from './enemies/the-architect.js';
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
import pelagos from './planets/pelagos/planet.js';
import mycelia from './planets/mycelia/planet.js';
import ferrum from './planets/ferrum/planet.js';
import aeolus from './planets/aeolus/planet.js';
import aethelgard from './planets/aethelgard/planet.js';

// Sectors (Kepler's Rest complete 5-sector campaign)
import krLandingZone from './planets/keplers-rest/sectors/landing-zone.js';
import krRiverCrossing from './planets/keplers-rest/sectors/river-crossing.js';
import krCanopyRidge from './planets/keplers-rest/sectors/canopy-ridge.js';
import krVeinBasin from './planets/keplers-rest/sectors/vein-basin.js';
import krMireHeart from './planets/keplers-rest/sectors/mire-heart.js';
import cinderEmberfall from './planets/cinder/sectors/emberfall-basin.js';
import cinderAshSkyway from './planets/cinder/sectors/ash-skyway.js';
import cinderCaldera from './planets/cinder/sectors/caldera-divide.js';
import cinderForge from './planets/cinder/sectors/forge-road.js';
import cinderHeart from './planets/cinder/sectors/cinder-heart.js';
import hoarfrostBitterReach from './planets/hoarfrost/sectors/bitter-reach.js';
import hoarfrostAuroraPass from './planets/hoarfrost/sectors/aurora-pass.js';
import hoarfrostShatterfjord from './planets/hoarfrost/sectors/shatterfjord.js';
import hoarfrostNightglass from './planets/hoarfrost/sectors/nightglass-ridge.js';
import hoarfrostWhiteCrown from './planets/hoarfrost/sectors/white-crown.js';
import siroccoDunes from './planets/sirocco/sectors/dune-approach.js';
import siroccoGlass from './planets/sirocco/sectors/glass-flats.js';
import siroccoCanyon from './planets/sirocco/sectors/canyon-crossing.js';
import siroccoSunscar from './planets/sirocco/sectors/sunscar-basin.js';
import siroccoTemple from './planets/sirocco/sectors/wurm-temple.js';
import gloamVerge from './planets/gloam/sectors/shattered-verge.js';
import gloamConduit from './planets/gloam/sectors/prism-conduit.js';
import gloamGallery from './planets/gloam/sectors/echoing-gallery.js';
import gloamVault from './planets/gloam/sectors/umbra-vault.js';
import gloamWarden from './planets/gloam/sectors/warden-core.js';

import pelagosAtollFoothold from './planets/pelagos/sectors/atoll-foothold.js';
import pelagosSunkenCauseway from './planets/pelagos/sectors/sunken-causeway.js';
import pelagosPearlBasin from './planets/pelagos/sectors/pearl-basin.js';
import pelagosTrenchArch from './planets/pelagos/sectors/trench-arch.js';
import pelagosLeviathanRift from './planets/pelagos/sectors/leviathan-rift.js';
import myceliaVelvetClearing from './planets/mycelia/sectors/velvet-clearing.js';
import myceliaParasiteBloom from './planets/mycelia/sectors/parasite-bloom.js';
import myceliaHyphaeLabyrinth from './planets/mycelia/sectors/hyphae-labyrinth.js';
import myceliaRotReservoir from './planets/mycelia/sectors/rot-reservoir.js';
import myceliaOvermindHeart from './planets/mycelia/sectors/overmind-heart.js';
import ferrumSlagYard from './planets/ferrum/sectors/slag-yard.js';
import ferrumRelayTrench from './planets/ferrum/sectors/relay-trench.js';
import ferrumVaultConveyor from './planets/ferrum/sectors/vault-conveyor.js';
import ferrumFurnaceGrid from './planets/ferrum/sectors/furnace-grid.js';
import ferrumSmelterCore from './planets/ferrum/sectors/smelter-core.js';
import aeolusWindVaneDeck from './planets/aeolus/sectors/wind-vane-deck.js';
import aeolusSkybridgeSpan from './planets/aeolus/sectors/skybridge-span.js';
import aeolusCumulusArray from './planets/aeolus/sectors/cumulus-array.js';
import aeolusEyeOfTheSquall from './planets/aeolus/sectors/eye-of-the-squall.js';
import aeolusSovereignSpire from './planets/aeolus/sectors/sovereign-spire.js';
import aethelgardThresholdGate from './planets/aethelgard/sectors/threshold-gate.js';
import aethelgardPrismGallery from './planets/aethelgard/sectors/prism-gallery.js';
import aethelgardCloisterOfEchoes from './planets/aethelgard/sectors/cloister-of-echoes.js';
import aethelgardConduitNexus from './planets/aethelgard/sectors/conduit-nexus.js';
import aethelgardObeliskArray from './planets/aethelgard/sectors/obelisk-array.js';
import aethelgardTheArchitectsCore from './planets/aethelgard/sectors/the-architects-core.js';

export const manifest = {
  schemaVersion: 2,
  towers: [
    pulseTurret, arcCoil, mortarBattery, cryoEmitter, flakArray, fabricator,
    flameProjector, railgunSpire, seismicPulser, toxinSprayer, sensorMast,
    harpoonBattery, siphonSpire, cauteriserBeacon, faradayPylon, frostAnchor, prismFocuser,
  ],
  enemies: [
    skitterling, thornback, sporeDrifter, mireColossus,
    magmaCrawler, slagBrute, slagling, ashWraith,
    frostmite, glacierShell, auroraJelly,
    sandBurrower, dustSkimmer, duneWurm,
    glassSprite, phaseStalker, warden,
    reefSkimmer, coralHulker, pearlRaider, abyssalLeviathan,
    sporelingPod, blightLeech, capGoliath, mycelialOvermind,
    scrapMite, voltHauler, empWalker, foundryDreadnought,
    galeDart, cloudDiver, tempestCarrier, zephyrSovereign,
    hardlightSentinel, nullWeaver, conduitGolem, theArchitect,
  ],
  projectiles,
  statuses,
  abilities,
  tech: techNodes,
  modifiers,
  planets: [keplersRest, cinder, hoarfrost, sirocco, gloam, pelagos, mycelia, ferrum, aeolus, aethelgard],
  sectors: [
    krLandingZone, krRiverCrossing, krCanopyRidge, krVeinBasin, krMireHeart,
    cinderEmberfall, cinderAshSkyway, cinderCaldera, cinderForge, cinderHeart,
    hoarfrostBitterReach, hoarfrostAuroraPass, hoarfrostShatterfjord,
    hoarfrostNightglass, hoarfrostWhiteCrown,
    siroccoDunes, siroccoGlass, siroccoCanyon, siroccoSunscar, siroccoTemple,
    gloamVerge, gloamConduit, gloamGallery, gloamVault, gloamWarden,
    pelagosAtollFoothold ,pelagosSunkenCauseway ,pelagosPearlBasin ,pelagosTrenchArch ,pelagosLeviathanRift ,myceliaVelvetClearing ,myceliaParasiteBloom ,myceliaHyphaeLabyrinth ,myceliaRotReservoir ,myceliaOvermindHeart ,ferrumSlagYard ,ferrumRelayTrench ,ferrumVaultConveyor ,ferrumFurnaceGrid ,ferrumSmelterCore ,aeolusWindVaneDeck ,aeolusSkybridgeSpan ,aeolusCumulusArray ,aeolusEyeOfTheSquall ,aeolusSovereignSpire ,aethelgardThresholdGate ,aethelgardPrismGallery ,aethelgardCloisterOfEchoes ,aethelgardConduitNexus ,aethelgardObeliskArray ,aethelgardTheArchitectsCore,
  ],
};

function toMap(list) {
  const m = new Map();
  for (const item of list) {
    if (item && typeof item === 'object' && typeof item.id === 'string') m.set(item.id, item);
  }
  return m;
}

/**
 * Validates all registered content and builds lookup tables.
 * Returns { ok, errors, registry }.
 */
export function buildRegistry(customManifest = manifest) {
  const errors = validateContent(customManifest);
  const normalized = { ...customManifest };
  for (const key of ['towers', 'enemies', 'projectiles', 'statuses', 'abilities', 'tech', 'modifiers', 'planets', 'sectors']) {
    normalized[key] = Array.isArray(customManifest?.[key]) ? customManifest[key] : [];
  }
  const hazards = new Map();
  for (const p of normalized.planets) {
    for (const [hid, hdef] of Object.entries(p?.hazardDefs || {})) {
      hazards.set(hid, hdef);
    }
  }

  const registry = {
    manifest: normalized,
    towers: toMap(normalized.towers),
    enemies: toMap(normalized.enemies),
    projectiles: toMap(normalized.projectiles),
    statuses: toMap(normalized.statuses),
    abilities: toMap(normalized.abilities),
    tech: toMap(normalized.tech),
    modifiers: toMap(normalized.modifiers),
    planets: toMap(normalized.planets),
    sectors: toMap(normalized.sectors),
    hazards,
    sectorsByPlanet(planetId) {
      return normalized.sectors.filter((s) => s?.planet === planetId);
    },
  };

  return { ok: errors.length === 0, errors, registry };
}
