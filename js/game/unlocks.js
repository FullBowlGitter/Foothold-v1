export function isDefinitionUnlocked(definition, unlockedTech) {
  if (!definition?.unlock || definition.unlock === 'start') return true;
  return isTechUnlocked(definition.unlock, unlockedTech);
}

export function isTechUnlocked(techId, unlockedTech) {
  return unlockedTech instanceof Set
    ? unlockedTech.has(techId)
    : unlockedTech?.includes?.(techId) === true;
}

export function isPlanetUnlocked(planet, unlockedTech) {
  return Boolean(planet?.unlockedByDefault) || isDefinitionUnlocked(planet, unlockedTech);
}
