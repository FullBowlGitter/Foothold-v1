# Foothold Content Schema

Every registered definition is validated at boot by `js/game/validator.js`. Invalid content halts boot and lists every offending file and field on screen. The current manifest schema is version `2`; schema versions must be positive integers.

## Tower (`js/content/towers/<id>.js`)

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | `string` | Yes | Unique kebab-case identifier |
| `name` | `string` | Yes | Display name |
| `description` | `string` | No | Shown in tooltips & inspector |
| `cost` | `number >= 0` | Yes | Build cost in credits |
| `size` | `[w, h]` | No | Tile footprint, default `[1, 1]` |
| `targets` | `string[]` | Yes | Subset of `['ground', 'air']` |
| `detects` | `string[]` | No | Subset of `['cloaked', 'burrowed']` |
| `stats` | `object` | Yes | `range >= 0`, `damage >= 0`, `rate >= 0`, `damageType` (`kinetic`, `energy`, `thermal`, `cryo`, `explosive`, `toxic`, `none`), plus optional finite positive `coneAngle`, `beamWidth`, `cloudRadius`, `auraRadius`, `auraRateBuff`, `auraRangeBuff`, `burnDps`, `burnDuration`, `critChance`, `chainRange`, `stunDuration`, `flashFreezeEvery`, `auraRadius`, `auraRateBuff`, `auraRangeBuff`, and `appliesCorrode`; other supported fields include `minRange`, `splashRadius`, `piercing`, `chains`, `slowStrength`, `incomeAmount`, and `incomeInterval` |
| `attack` | `object` | Yes | `{ type: 'projectile' | 'mortar' | 'chain' | 'area-pulse' | 'cone' | 'line' | 'cloud' | 'economy' | 'none', speed?, projectile? }` |
| `upgrades` | `object` | No | `{ tier2: { name, cost, stats }, tier3: [branchA, branchB], tier4: [branchA, branchB], tier5: [branchA, branchB] }` |
| `unlock` | `string` | No | `'start'` or a tech node id |
| `hooks` | `object` | No | `onBeforeHit(tower, target, api, dmg) => number`, `onShoot`, `onHit(tower, target, api, dealtDamage)`, `onUpdate`, `onUpgrade` |
| `draw` | `function` | Yes | `draw(ctx, tower, time)` in centred 40×40 tile coordinates |
| `visual` | `object` | No | Optional `{ basePalette, material, tiers }` metadata; legacy draws remain valid |

## Act II Statuses, Traits, and Attacks
- Status IDs may include `grounded`, `marked`, and `emp-jammed`.
- Enemy traits may include `thief`, `parasite`, `spore-carrier`, `adaptive`, `swooper`, and `shield-aura`.
- Tower attack type `beam` supports continuous locking, ramped damage, and optional adaptive target resist selection.

## Enemy (`js/content/enemies/<id>.js`)

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | `string` | Yes | Unique kebab-case identifier |
| `name` | `string` | Yes | Display name |
| `layer` | `'ground' | 'air'` | Yes | Movement & targeting layer |
| `hp` | `number > 0` | Yes | Base hit points |
| `speed` | `number > 0` | Yes | Tiles per second |
| `armour` | `number >= 0` | No | Flat damage reduction (default `0`) |
| `shield` | `number >= 0` | No | Optional regenerating shield pool | `shieldResist`, `shieldRegenDelay`, `shieldRegenRate` |
| `resist` | `Record<type, number>` | No | `1.0` = immune, negative = weakness (e.g. `-0.25`) |
| `statusResist` | `Record<status, number>` | No | `0..1` duration/strength reduction |
| `threat` | `number >= 0` | Yes | Integrity removed on reaching an outpost |
| `bounty` | `number >= 0` | Yes | Credits earned on death |
| `traits` | `string[]` | No | Behaviour module names (`swarm`, `armoured`, `regenerating`, `shielded`, `healer`, `splitter`, `burrowed`, `phasing`, `boss`) |
| `splitInto` | `string` | Splitters | Registered enemy id spawned on death |
| `splitCount` | `number` | No | Positive integer number of children spawned by a splitter (default `2`) |
| `spawnIds` | `string[]` | No | Registered enemy ids that a boss hook may spawn; keeps hook dependencies schema-visible |
| `hooks` | `object` | No | `onSpawn`, `onUpdate`, `onDamaged`, `onDeath`, `onReachOutpost` |
| `draw` | `function` | Yes | `draw(ctx, enemy, time)` in centred 40×40 tile coordinates |
| `visual` | `object` | No | Optional `{ sizeClass, bodyProfile, animationProfile }` metadata |

## Tech Node (`js/content/tech/index.js`)

Requires unique `id`, `name`, `cost >= 0`, and `requires: string[]`. The optional `effects` object supports numeric keys such as `startingCreditsFlat`, `sellRefundBonus`, `tier3CostMult`, `highGroundRangeMult`, `unlocksAbility`, and type-specific `damageMultByType` / `rangeMultByType` maps. Optional `effects` values are finite numeric bonuses: keys ending in `Mult` or `Discount` multiply, keys ending in `Flat` add, and all other effect keys replace the default rate. Tower and ability definitions reference tech IDs through `unlock`; validation rejects unknown unlocks and the runtime enforces them in both UI and simulation.

## Sector (`js/content/planets/<planet>/sectors/<id>.js`)

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | `string` | Yes | Unique sector id |
| `planet` | `string` | Yes | Registered planet id |
| `name` | `string` | Yes | Sector name |
| `requires` | `string[]` | No | Prerequisite sector ids |
| `mapPos` | `[x, y]` | Yes | Normalised `0..1` position on planet map |
| `grid` | `string[]` | Yes | Equal-length rows of `.` `#` `~` `^` `*` |
| `spawns` | `{ id, pos: [x,y] }[]` | Yes | Must lie within grid bounds |
| `outposts` | `{ id, pos: [x,y], integrity, critical, incomeBonus? }[]` | Yes | At least one must have `critical: true` |
| `paths` | `{ id, from, to, airOnly?, waypoints: [x,y][] }[]` | Yes | Ground waypoints must not sit on `#` or `~` |
| `startingCredits` | `number` | Yes | Base credits before difficulty multiplier |
| `towers` | `string[]` | Yes | Must obey the **fair-counter rule** for every wave enemy |
| `hazards` | `string[]` | No | Planet hazard ids active in this sector |
| `waves` | `{ delay?, groups: [{ enemy, count, interval, startDelay?, path }] }[]` | Yes | Non-empty handwritten wave list |

## Planet (`js/content/planets/<id>/planet.js`)

Requires `id`, `name`, `blurb`, `palette: { ground, path, accent, sky, water? }`, `enemies`, `hazards`, and `orbit: { index, distance, angle, size, colour }`. Use `unlock: 'start'` for an immediately available planet, or a registered Navigation tech id for gated travel. `unlockedByDefault: true` is an explicit alternate for the starting world. Optional `hazardDefs`, `drawTerrain(ctx, grid, palette, rng)`, and `visual: { motif, terrainProfile, decorationDensity }`. See `docs/ART_STYLE.md` for shared art rules.

Hazard definitions provide `name`, `onUpdate(hazard, dt, api)`, and may provide `canTarget(hazard, tower, enemy)` to impose weather-based visibility rules through the authoritative targeting query.
