// js/game/abilities.js
// Orbital abilities unlocked through the tech tree. Data + hook pattern.

import { isDefinitionUnlocked } from './unlocks.js';

export class AbilityManager {
  constructor(registry, unlockedTechIds = []) {
    this.unlocked = [];
    this.cooldowns = new Map();
    const techSet = new Set(unlockedTechIds);

    for (const ab of registry.abilities.values()) {
      if (isDefinitionUnlocked(ab, techSet)) {
        this.unlocked.push(ab);
        this.cooldowns.set(ab.id, 0);
      }
    }
  }

  update(dt) {
    for (const [id, cd] of this.cooldowns.entries()) {
      if (cd > 0) {
        this.cooldowns.set(id, Math.max(0, cd - dt));
      }
    }
  }

  isReady(id) {
    return (this.cooldowns.get(id) ?? Infinity) <= 0;
  }

  getCooldown(id) {
    return this.cooldowns.get(id) || 0;
  }

  activate(id, targetPos, api) {
    const ab = this.unlocked.find((a) => a.id === id);
    if (!ab || !this.isReady(id)) return false;
    this.cooldowns.set(id, ab.cooldown);
    ab.hooks?.onActivate?.(ab, targetPos, api);
    api.emit('ability:used', { ability: ab, targetPos });
    return true;
  }
}
