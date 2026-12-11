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
];
