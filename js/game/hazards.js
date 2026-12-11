// js/game/hazards.js
// Planet hazards runner (timed or ambient sector modifiers using the hook API).

export class HazardManager {
  constructor(sector, planet, registry) {
    this.active = [];
    const hazardIds = sector.hazards || [];
    for (const id of hazardIds) {
      const def = planet.hazardDefs?.[id] || registry.hazards?.get(id);
      if (def) {
        this.active.push({
          id,
          def,
          state: { timer: def.initialDelay ?? 18 },
        });
      }
    }
  }

  update(dt, api) {
    for (const h of this.active) {
      h.def.onUpdate?.(h, dt, api);
    }
  }

  canTarget(tower, enemy) {
    for (const hazard of this.active) {
      if (hazard.def.canTarget && !hazard.def.canTarget(hazard, tower, enemy)) return false;
    }
    return true;
  }
}
