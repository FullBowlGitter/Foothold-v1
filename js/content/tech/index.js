// js/content/tech/index.js
// Data-driven tech tree spent with Research Data (Section 9).

export const techNodes = [
  {
    id: 'colony-logistics',
    name: 'Colony Logistics',
    category: 'Economy',
    cost: 20,
    requires: [],
    effects: { startingCreditsFlat: 35 },
    description: '+35 starting credits at the beginning of every sector.',
  },
  {
    id: 'orbital-strike-unlock',
    name: 'Orbital Strike',
    category: 'Orbital',
    cost: 25,
    requires: [],
    description: 'Unlocks the Orbital Strike ability (140 piercing blast damage).',
  },
  {
    id: 'kinetic-overclock',
    name: 'Kinetic & Ordnance Overclock',
    category: 'Combat',
    cost: 35,
    requires: [],
    effects: { kineticExplosiveDamageMult: 1.1 },
    description: '+10% base damage for Kinetic and Explosive towers.',
  },
  {
    id: 'salvage-protocols',
    name: 'Salvage Protocols',
    category: 'Economy',
    cost: 30,
    requires: ['colony-logistics'],
    effects: { sellRefundRate: 0.85 },
    description: 'Increases tower sell refund from 75% to 85%.'
  },
  {
    id: 'supply-drop-unlock',
    name: 'Orbital Supply Drop',
    category: 'Orbital',
    cost: 30,
    requires: ['colony-logistics'],
    description: 'Unlocks Supply Drop ability (+120 instant credits on cooldown).',
  },
  {
    id: 'repair-drones-unlock',
    name: 'Repair Drones',
    category: 'Orbital',
    cost: 35,
    requires: ['colony-logistics'],
    description: 'Unlocks Repair Drones ability (+5 outpost integrity on cooldown).',
  },
  {
    id: 'stasis-field-unlock',
    name: 'Stasis Field',
    category: 'Orbital',
    cost: 40,
    requires: ['orbital-strike-unlock'],
    description: 'Unlocks Stasis Field ability (freezes enemies in target circle).',
  },
  {
    id: 'cryo-capacitors',
    name: 'Field Capacitors',
    category: 'Combat',
    cost: 40,
    requires: ['kinetic-overclock'],
    effects: { energyCryoRangeMult: 1.15 },
    description: '+15% range for Energy and Cryo towers.'
  },
  {
    id: 'tier3-mastery',
    name: 'Specialisation Blueprints',
    category: 'Combat',
    cost: 50,
    requires: ['kinetic-overclock', 'salvage-protocols'],
    effects: { tier3Discount: 0.85 },
    description: 'Reduces Tier 3 branching upgrade costs by 15%.'
  },
  {
    id: 'cinder-transit',
    name: 'Cinder Orbital Burn',
    category: 'Navigation',
    cost: 80,
    requires: ['tier3-mastery'],
    description: 'Plots the Meridian’s transfer orbit to Cinder (ready for M4).',
  },
];
