// js/content/modifiers/index.js
// Sector replay modifiers unlocked upon achieving 3 stars (Section 8).

export const modifiers = [
  {
    id: 'swift-swarm',
    name: 'Swift Swarm',
    description: 'Enemies 30% faster, kill bounties +25%, Research Data +30%.',
    effects: { enemySpeedMult: 1.3, bountyMult: 1.25, rdMult: 1.3 },
  },
  {
    id: 'lean-colony',
    name: 'Lean Colony',
    description: 'No selling towers, starting credits +20%, Research Data +35%.',
    effects: { noSell: true, startingCreditsMult: 1.2, rdMult: 1.35 },
  },
  {
    id: 'armoured-tide',
    name: 'Armoured Tide',
    description: 'All enemies gain +2 armour and +20% HP, Research Data +40%.',
    effects: { extraArmour: 2, enemyHpMult: 1.2, rdMult: 1.4 },
  },

  { id: 'rising-tide', name: 'Volatile World', description: 'Planet hazards trigger 40% more frequently, Research Data +35%.', effects: { hazardFrequencyMult: 1.4, rdMult: 1.35 } },
  { id: 'adaptive-evolution', name: 'Adaptive Evolution', description: 'Non-boss enemies gain adaptive resistance, Research Data +50%.', effects: { adaptiveEvolution: true, rdMult: 1.50 } },
  { id: 'contested-skies', name: 'Contested Skies', description: 'Air enemies gain 25% HP and 15% speed; applicable towers cost 15% less, Research Data +30%.', effects: { airHpMult: 1.25, airSpeedMult: 1.15, airTowerCostMult: 0.85, rdMult: 1.30 } },
  { id: 'glass-perimeter', name: 'Glass Perimeter', description: 'All towers deal 30% more damage, but outposts start at 50% integrity, Research Data +40%.', effects: { towerDamageMult: 1.30, integrityMult: 0.50, rdMult: 1.40 } },
  { id: 'salvage-rush', name: 'Salvage Rush', description: 'Starting credits 25% lower and kill bounties 50% higher, Research Data +35%.', effects: { startingCreditsMult: 0.75, bountyMult: 1.50, rdMult: 1.35 } },
];
