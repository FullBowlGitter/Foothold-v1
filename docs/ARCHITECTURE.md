# Foothold Architecture

## Persistence

Campaign and settings saves use a versioned `localStorage` payload. A newer cross-tab save is adopted immediately by `updatedAt`; active gameplay pauses for review while its ephemeral `World` remains intact, and subsequent persistence merges sector results into the adopted campaign rather than restoring a stale tab copy. The Turso auth token is held in `sessionStorage` rather than the campaign export or cloud payload. When Turso sync is enabled in Settings, the save is also written to a `foothold_saves` table in the configured libSQL database and the cloud save is reconciled by `updatedAt` on boot and before writes. Turso access uses the database's native `/v2/pipeline` HTTPS endpoint. If Turso is unavailable, local saves continue to work.

## Core Principles

1. **Zero dependencies & relative paths:** All scripts load as native ES modules (`<script type="module">`) with explicit `.js` extensions and relative paths (`./`, `../`).
2. **Simulation / Render split:** Nothing under `js/game/` touches the DOM or Canvas. The simulation (`World`) can be stepped headlessly at thousands of frames per second in `tests/index.html`.
3. **Data-driven content:** Engine code never hardcodes specific towers, enemies, or planets. Everything registers via `js/content/index.js` and is validated before the title screen opens.

## Game Loop (`js/engine/loop.js`)

- Runs at a fixed simulation step `FIXED_DT = 1 / 60`.
- Real frame deltas are clamped to `0.05s` so tab-switching never causes runaway physics.
- Speed multipliers (`1×`, `2×`, `3×`) execute 1, 2, or 3 identical `FIXED_DT` steps per accumulator tick to keep combat deterministic.
- `render(alpha, frameMs)` interpolates enemy and projectile coordinates using `prevX/prevY`.

## System Order (`World.step(dt)`)

Every simulation tick executes systems in this exact sequence:

1. **Waves** (`waves.js`) — prep countdown, group spawns, wave-clear bonuses.
2. **Hazards** (`hazards.js`) — timed/ambient planet modifiers.
3. **Enemy Movement** (`pathing.js`) — advances along `getRoute(world, enemy)`, checks outpost breaches, rebuilds `SpatialHash`.
4. **Status Effects & Traits** (`status.js`, `behaviours/traits.js`) — burn DoTs, status expiry, enemy trait `onUpdate` and custom `hooks.onUpdate`.
5. **Tower Targeting & Firing** (`combat.js`, `behaviours/attacks.js`) — cooldown ticks, economy/aura ticks, spatial range query, target selection, attack execution.
6. **Projectiles & Visuals** — pooled projectile flight, detonation/splash, pooled particles and floating texts.
7. **Deaths & Bounties** — kill accounting, `onDeath` traits/hooks, credit bounties.
8. **Economy & Abilities** — ability cooldown ticks.
9. **Win / Loss Checks** — critical outpost integrity check, final wave completion, star & Research Data calculation.

## Event Bus (`js/engine/events.js`)

Key simulation events emitted on `world.bus`:

| Event | Payload |
| --- | --- |
| `credits:changed` | `{ credits, delta }` |
| `tower:built` | `{ tower }` |
| `tower:upgraded` | `{ tower, upgrade }` |
| `tower:sold` | `{ tower, refund }` |
| `tower:fired` | `{ tower, damageType, projectile? }` |
| `enemy:spawned` | `{ enemy }` |
| `enemy:died` | `{ enemy }` |
| `boss:phase` | `{ enemy, phase }` |
| `wave:start` | `{ waveIndex, waveNumber, totalWaves }` |
| `wave:cleared` | `{ waveIndex, waveNumber, bonus }` |
| `outpost:damaged` | `{ outpost, damage, remaining, totalIntegrity }` |
| `outpost:healed` | `{ integrity }` |
| `ability:used` | `{ ability, targetPos }` |
| `hazard:triggered` | `{ name, message }` |
| `sector:won` | `{ stars, rdEarned, score, difficulty, integrityRemaining, integrityMax }` |
| `sector:lost` | `{ wave, score }` |

## Hook API (`(self, ..., api)`)

Content hooks interact with the simulation exclusively through `api`:

- `api.world` — read-only queries (`cols`, `rows`, `grid`, `outposts`, `towers`, `enemiesInRadius(x, y, r)`, `isDetectedAt(x, y, trait)`, `isTileFreeForHazard(x, y)`).
- `api.damage(target, amount, type, opts)` — resolves resist, armour, piercing, shields, and damage hooks.
- `api.towerHit(tower, target, rawDamage, opts)` — runs `onBeforeHit`, authoritative damage, then `onHit` in one pipeline.
- `api.teleportAlongRoute(enemy, deltaDistance)` — snaps phasing enemies to route coordinates and refreshes spatial queries.
- `api.applyStatus(target, id, opts)` — applies `slow`, `burn`, `corrode`, `stun`, or `reveal`.
- `api.spawn(enemyId, pathId, atProgress)` — spawns a new enemy along a route.
- `api.addCredits(amount, x, y)` — grants credits and spawns optional floating text.
- `api.healOutposts(amount)` — restores integrity to active outposts.
- `api.addEffect(fx)` / `api.spawnBurst(x, y, color, count)` — pushes transient visual effects.
- `api.toggleDynamicBlock(x, y, blocked)` — toggles temporary hazard tile obstruction.
- `api.emit(event, data)`, `api.rng()`, `api.time`.

## Shared Canvas Visual Foundation

`js/engine/art.js` provides pure Canvas 2D primitives, deterministic planet terrain kits, tower tier/branch frames, and enemy family marks. Renderer-only effects use cached terrain and capped DPR/glow. `tests/art-gallery.html` renders every registered tower across T1–T5 and both Tier 3 branches, and every enemy across common visual states; it is a development acceptance route and not a gameplay dependency.
