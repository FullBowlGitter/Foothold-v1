# Extending Foothold

You can add towers, enemies, sectors, planets, tech nodes, abilities, and modifiers without modifying any code under `js/engine/`, `js/game/`, or `js/ui/`.

## 1. Add a Tower (Under 15 Minutes)

1. Copy `js/content/_templates/tower.js` to `js/content/towers/flame-projector.js`.
2. Edit the definition:

```js
export default {
  id: 'flame-projector',
  name: 'Flame Projector',
  description: 'Short-range thermal cone that ignites enemies.',
  cost: 90,
  size: [1, 1],
  targets: ['ground'],
  detects: [],
  stats: { range: 1.9, damage: 14, rate: 1.4, damageType: 'thermal' },
  attack: { type: 'area-pulse' },
  upgrades: {
    tier2: { name: 'Flame Projector Mk II', cost: 75, stats: { damage: 22 } },
    tier3: [
      { name: 'Napalm Jet', cost: 150, stats: { damage: 34, range: 2.3 } },
      { name: 'Incinerator', cost: 150, stats: { damage: 26, rate: 2.2 } },
    ],
  },
  unlock: 'start',
  hooks: {
    onHit(tower, target, api) {
      api.applyStatus(target, 'burn', { duration: 3.0, dps: 8 });
    },
  },
  draw(ctx) {
    ctx.fillStyle = '#2d1a14';
    ctx.strokeStyle = '#ff7a3d';
    ctx.lineWidth = 2;
    ctx.fillRect(-13, -13, 26, 26);
    ctx.strokeRect(-13, -13, 26, 26);
  },
};
```

3. Register it in `js/content/index.js`:

```js
import flameProjector from './towers/flame-projector.js';
// Inside manifest.towers:
towers: [pulseTurret, arcCoil, mortarBattery, cryoEmitter, flakArray, fabricator, flameProjector],
```

4. Add `'flame-projector'` to any sector's `towers` array and reload with `?debug`.

Registered attack behaviours include projectile, mortar, chain, radial pulse, directional cone, line beam, toxic cloud, economy, and support-only none. **New attack type?** Add a module entry to `attackBehaviours` in `js/game/behaviours/attacks.js` exporting `fire(tower, target, api)` (and optional `tick(tower, dt, api)`).

## 2. Add an Enemy with a Custom Hook

1. Copy `js/content/_templates/enemy.js` to `js/content/enemies/magma-crawler.js`.
2. Set `resist: { thermal: 1.0, cryo: -0.5 }`, choose reusable `traits`, and optionally add `hooks.onDamaged(enemy, amount, type, api)` or `hooks.onUpdate(enemy, dt, api)`.
3. Import and add it to `manifest.enemies` in `js/content/index.js`.
4. List its `id` in its planet's `enemies` array and use it inside a sector's `waves`.

## 3. Add a Sector

1. Copy `js/content/_templates/sector.js` into `js/content/planets/<planet-id>/sectors/<sector-id>.js`.
2. Author the ASCII `grid` (16×10 to 20×12 recommended; set `panCamera: true` for larger maps up to 28×16).
3. Define `spawns`, `outposts` (at least one `critical: true`), `paths`, `towers`, and `waves`.
4. Register it in `manifest.sectors` in `js/content/index.js`.
5. Open `./tests/` or reload the game — `validator.js` automatically verifies bounds, blocked tiles, IDs, and the fair-counter rule.

## 4. Add a Planet

1. Copy `js/content/_templates/planet.js` to `js/content/planets/<planet-id>/planet.js`.
2. Define its `palette`, `orbit`, `enemies`, and any `hazardDefs`.
3. Add sectors under `js/content/planets/<planet-id>/sectors/`.
4. Register the planet and its sectors in `js/content/index.js`. Remove `comingSoon: true` to make it playable in Orbit View. Add a Navigation tech node and set the planet’s `unlock` to that node when travel should be gated; `unlockedByDefault: true` makes a starting planet immediately available.

## 5. Status Effects, Abilities, Tech Nodes & Modifiers

- **Status:** Add an entry to `js/content/statuses/index.js` (template in `_templates/status.js`).
- **Orbital Ability:** Add an object with `cooldown`, `targeting` (`'point'` or `'instant'`), `unlock`, and `hooks.onActivate(ability, targetPos, api)` to `js/content/abilities/index.js`.
- **Tech Node:** Add an object to `js/content/tech/index.js` (template in `_templates/tech.js`). Put gameplay bonuses in its `effects` object; numeric `*Mult`/`*Discount` values multiply, `*Flat` values add, and other rates replace their default value. Tower and ability `unlock` fields are enforced by both the UI and simulation.
- **Sector Modifier:** Add an entry with an `effects` object to `js/content/modifiers/index.js`.
