// js/content/_templates/tech.js
// Add new tech tree nodes to js/content/tech/index.js.

export default {
  id: 'template-tech',
  name: 'Template Research',
  category: 'Combat',                     // Economy | Combat | Orbital | Navigation
  cost: 30,                               // Cost in Research Data
  requires: [],                           // Array of prerequisite tech node ids
  effects: {                              // Optional numeric bonuses; keys ending Flat/Mult/Discount are aggregated
    startingCreditsFlat: 0,
  },
  description: 'Describes the persistent campaign bonus unlocked.',
};
