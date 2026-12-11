export function isDefinitionUnlocked(definition, unlockedTech) {
  if (!definition?.unlock || definition.unlock === 'start') return true;
  return unlockedTech instanceof Set
    ? unlockedTech.has(definition.unlock)
    : unlockedTech?.includes?.(definition.unlock) === true;
}
