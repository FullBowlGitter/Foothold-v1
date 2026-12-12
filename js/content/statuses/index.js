// js/content/statuses/index.js
export const statuses = [
  { id: 'slow', name: 'Slow', stacking: 'strongest', defaultDuration: 2.2, defaultStrength: 0.35, speedSlow: 0.35 },
  { id: 'burn', name: 'Burn', stacking: 'refresh', defaultDuration: 3.0, defaultDps: 8, dotDamageType: 'thermal' },
  { id: 'corrode', name: 'Corrode', stacking: 'stack', defaultDuration: 4.0, maxStacks: 5, armourDeltaPerStack: 1.5, resistDeltaPerStack: 0.08 },
  { id: 'stun', name: 'Stun', stacking: 'refresh', defaultDuration: 0.8 },
  { id: 'reveal', name: 'Reveal', stacking: 'refresh', defaultDuration: 4.0 },
  { id: 'grounded', name: 'Grounded', stacking: 'refresh', defaultDuration: 3.5 },
  { id: 'marked', name: 'Marked', stacking: 'refresh', defaultDuration: 12.0 },
  { id: 'emp-jammed', name: 'EMP Jammed', stacking: 'refresh', defaultDuration: 3.5 },
];
