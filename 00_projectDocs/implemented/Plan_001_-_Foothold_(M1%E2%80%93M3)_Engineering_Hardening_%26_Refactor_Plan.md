# Foothold (M1–M3) Engineering Hardening & Refactor Plan

This plan covers the required fixes, architectural cleanups, mobile Safari compatibility updates, performance optimizations, and test/documentation improvements for the **Foothold** vanilla HTML5/CSS3/ES6+ tower defence codebase prior to adding M4–M5 content (Cinder, Hoarfrost, Sirocco, and Gloam).

All work must preserve the project's core constraints: zero external dependencies or CDNs, zero build step, strictly relative `./` paths for GitHub Pages subpath hosting, `< 2 MB` total load footprint, 60 FPS on iPhone 12 / 9th-generation iPad Safari, and headless simulation compatibility.

## Execution Sequence

| Phase | Objective | Depends On | Exit Gate |
| --- | --- | --- | --- |
| **Phase 1** | Fix simulation correctness bugs & close boot-time validation gaps | None | No early-call credit loss or spawn infinite loops; `validator.js` catches segment, registry, cycle, and interval errors |
| **Phase 2** | Harden save persistence & eliminate unsanitized DOM HTML sinks | None | Malformed save imports clamp cleanly without throwing; zero raw `innerHTML` interpolation of untrusted or content strings |
| **Phase 3** | Restore data-driven contracts & simulation encapsulation | Phase 1 | Zero hardcoded content IDs in `js/game/` or `js/ui/`; private `_rawWorld`/`_api` backdoors removed; unified hit-hook pipeline |
| **Phase 4** | Fix iOS Safari 15 rendering, touch drag UX & renderer edge cases | Phase 3 | Drag-from-palette works on touch; Safari 15 renders cleanly; 120 Hz screen shake matches 60 Hz duration |
| **Phase 5** | Eliminate hot-loop GC pressure & split oversized modules | Phases 2–4 | 60 FPS stress test passes (300 enemies / 60 towers / 500 projectiles); runtime footprint stays `< 2 MB` |
| **Phase 6** | Expand regression test coverage & sync docs/templates | Phases 1–5 | All unit tests and a winning 10-wave headless simulation pass in `tests/index.html`; docs and `_templates/` match live schema 1:1 |

---

## Phase 1: Simulation Correctness & Boot-Time Validation

Lock down core gameplay invariants and boot-time validation first so all subsequent refactors execute behind reliable guards.

### 1.1 Fix Early-Call Wave Bonus Loss & Zero-Credit Calculation
* **Files:** `js/game/waves.js`, `js/ui/hud.js`
* **Problem:** `WaveManager.canCallEarly()` currently returns `true` during `state === 'clearing'`. Calling the next wave during `clearing` advances `currentWaveIndex` and switches to `'spawning'` before the wave-clear check (`state === 'clearing' && aliveCount === 0`) runs, permanently forfeiting that wave's clear bonus and non-critical outpost income (e.g., Vein Basin's `+20 CR` Relay). Additionally, because `countdown` is `0` during `clearing`, `getEarlyBonus()` pays `0` credits whenever `waitBetweenWaves` is `false`.
* **Actions:**
  1. Enforce one canonical early-call behaviour in `js/game/waves.js`:
     * **Option A (strict, recommended):** Restrict `canCallEarly()` to `this.state === 'prep' && this.currentWaveIndex + 1 < this.totalWaves` so every wave's clear reward and outpost income always pay out before the next wave can be called.
     * **Option B (overlapping waves):** Decouple wave-clear payouts from `this.state` by tagging spawned enemies with their `waveIndex`, tracking remaining enemies per launched wave, paying `15 + (waveIndex + 1) * 5 + outpostIncome` when that wave's last enemy dies, and awarding a fixed early-call credit bonus when called during `clearing`.
  2. Update `HudController.updateDynamic()` in `js/ui/hud.js` so the Call Wave button label and disabled state reflect `wm.canCallEarly()` and `wm.getEarlyBonus()` accurately without ever displaying `+0` as a bonus.
* **Verification:** Call waves early across Waves 1–4 in `Landing Zone` and `Vein Basin`; confirm earned credits equal `startingCredits + kill bounties + all wave clear bonuses + active outpost income + early-call bonuses`.

### 1.2 Guard Wave Spawn Intervals Against Infinite Loops
* **Files:** `js/game/waves.js`, `js/game/validator.js`
* **Problem:** `WaveManager.update()` runs a `while (g.remaining > 0 && this.waveTime >= g.nextSpawnAt)` loop advancing `nextSpawnAt += g.interval`, while `validator.js` does not validate `g.count` or `g.interval`. A malformed `interval <= 0` or invalid `count` can freeze the browser tab or dump an entire wave on one tick.
* **Actions:**
  1. In `js/game/waves.js` (`_startNextWave`), defensively clamp every group:
     * `interval: Math.max(0.05, Number(g.interval ?? 0.9) || 0.9)`
     * `remaining: Math.max(0, Math.floor(Number(g.count) || 0))`
  2. In `js/game/validator.js`, require for every wave group:
     * `Number.isInteger(g.count) && g.count > 0`
     * `g.interval === undefined || (typeof g.interval === 'number' && Number.isFinite(g.interval) && g.interval >= 0.05)`
     * `g.startDelay === undefined || (typeof g.startDelay === 'number' && Number.isFinite(g.startDelay) && g.startDelay >= 0)`
* **Verification:** Pass sectors with `interval: 0`, `interval: -1`, and `count: 0` to `validateContent()` and confirm each returns a specific file/field error.

### 1.3 Fix `phasing` Enemy Blink Coordinate Desync
* **Files:** `js/game/behaviours/traits.js`, `js/game/world.js`, `js/game/pathing.js`
* **Problem:** `traitBehaviours.phasing.onUpdate()` increments `enemy.distance += 3.0` during Step 4 (after Step 3 movement and `SpatialHash.insert()` already ran). For one tick, towers target the enemy at its pre-blink coordinates and `prevX/prevY` interpolation streaks smoothly across 3 tiles instead of blinking instantaneously.
* **Actions:**
  1. Add `api.teleportAlongRoute(enemy, deltaDistance)` to the hook API in `js/game/world.js`, using `getRoute()` and `sampleRoute()` to advance `enemy.distance`, immediately update `x`, `y`, `angle`, `progress`, set `prevX = x` and `prevY = y`, and refresh `SpatialHash` placement.
  2. Update `traitBehaviours.phasing.onUpdate()` in `js/game/behaviours/traits.js` to call `api.teleportAlongRoute(enemy, 3.0)`.
* **Verification:** Confirm a phasing enemy snaps cleanly with no visual interpolation streak and is immediately targetable at its post-blink position on the same simulation tick.

### 1.4 Expand Boot-Time Content Validator Coverage
* **Files:** `js/game/validator.js`, `js/game/pathing.js`, `js/content/index.js`
* **Problem:** `validator.js` currently checks waypoint endpoints but ignores intermediate tiles along path segments, does not verify `attack.type`, `traits`, `hazards`, `unlock`, or `upgrades`, and does not detect prerequisite cycles.
* **Actions:**
  1. Extract the stepped tile sampler from `buildRoutes()` (`js/game/pathing.js`) into an exported pure helper `sampleSegmentTiles(a, b)` and call it from `validator.js` to reject any non-`airOnly` path segment passing over `#` or `~` tiles.
  2. Pass known behaviour keys (`Object.keys(attackBehaviours)`, `Object.keys(traitBehaviours)`) into `validateContent(manifest, capabilities)` and validate:
     * `tower.attack.type` exists in `attackBehaviours`.
     * `tower.unlock` is `'start'`, omitted, or an existing tech node ID.
     * `tower.upgrades.tier2` and `tier3[]` entries have numeric `cost >= 0` and valid `stats`.
     * Every entry in `enemy.traits` exists in `traitBehaviours`.
     * Every entry in `sector.hazards` exists in the sector's planet `hazardDefs` or registry hazards.
  3. Add DFS cycle detection on `tech[].requires` and `sector[].requires` so circular prerequisites fail loudly on the boot error screen.
* **Verification:** Run negative validation tests for each new rule and confirm every violation lists the exact file, field, and expected value.

---

## Phase 2: Client-Side Security, Persistence & DOM Hardening

Secure every boundary where persisted data, imported save text, or content strings reach state or the DOM.

### 2.1 Harden Save Migration & Replace Deprecated Base64 Encoding
* **Files:** `js/engine/storage.js`, `js/ui/campaignmap.js`, `js/main.js`
* **Problem:** `migrateSave()` spreads `raw.sectors` without filtering prototype-pollution keys or clamping `stars` to `0..3` (an imported `stars: 4` causes `'☆'.repeat(-1)` to throw an uncaught `RangeError` on the Planet Map), allows `researchData: Infinity`, accepts arbitrary `settings.difficulty` strings, and uses deprecated `escape()` / `unescape()` for UTF-8 Base64 encoding.
* **Actions:**
  1. In `js/engine/storage.js`:
     * Replace `btoa(unescape(encodeURIComponent(json)))` and `decodeURIComponent(escape(atob(payload)))` with `TextEncoder` / `TextDecoder` byte-to-Base64 helpers.
     * Reject arrays and non-plain objects in `migrateSave(raw)`.
     * Validate `researchData`: `Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0`.
     * Rebuild `sectors` from `Object.entries(raw.sectors)` skipping `'__proto__'`, `'constructor'`, and `'prototype'`, clamping each entry's `stars` to integer `0..3`, `bestScore` to finite integer `>= 0`, and `bestDifficulty` to `['settler', 'pioneer', 'veteran']`.
     * Coerce all boolean settings explicitly via `Boolean(...)` and allow-list `settings.difficulty` against `['settler', 'pioneer', 'veteran']`.
  2. Add a defensive `formatStars(n)` helper (`const s = Math.max(0, Math.min(3, Math.floor(n || 0))); return '★'.repeat(s) + '☆'.repeat(3 - s);`) and use it everywhere stars are rendered in `js/ui/campaignmap.js` and `js/main.js`.
* **Verification:** Import a payload containing `{"sectors":{"__proto__":{"polluted":true},"keplers-rest-1":{"stars":99}},"researchData":"Infinity","settings":{"difficulty":"<script>"}}`; confirm zero prototype pollution, `stars === 3`, `researchData === 0`, `difficulty === 'pioneer'`, and clean Planet Map rendering.

### 2.2 Eliminate Unsanitized `innerHTML` Interpolation
* **Files:** New `js/ui/dom.js`; update `js/main.js`, `js/ui/infopanel.js`, `js/ui/campaignmap.js`, `js/ui/menus.js`, `js/ui/hud.js`
* **Problem:** UI views and the boot validation error screen interpolate content strings, validation messages, and save fields directly into `.innerHTML` without HTML escaping.
* **Actions:**
  1. Create `js/ui/dom.js` exporting `escapeHtml(value)` (escaping `&`, `<`, `>`, `"`, `'`) and optionally a safe DOM element builder (`el(tag, attrs, ...children)` using `textContent`).
  2. Escape all dynamic interpolations (or convert to DOM node creation) in:
     * `js/main.js` (`_showValidationErrors`, `_onVictory`, `_onDefeat`)
     * `js/ui/infopanel.js` (`renderTower`, `renderEnemy`)
     * `js/ui/campaignmap.js` (`_syncCard`, `_syncBriefing`)
     * `js/ui/menus.js` (`render`, `_syncDetail`)
     * `js/ui/hud.js` (`_renderAbilities`)
* **Verification:** Test injecting `<img src=x onerror=alert(1)>` into a mock sector name, validation error message, and difficulty string; confirm literal text renders with zero HTML execution.

### 2.3 Surface `localStorage` Write Failures
* **Files:** `js/main.js`, `js/ui/hud.js`
* **Problem:** `writeSave()` returns `false` on `QuotaExceededError` or Safari Private Browsing restrictions, but `FootholdApp.persistSave()` ignores the return value, leaving players unaware progress is not saving.
* **Actions:**
  1. Track `this._storageWarningShown = false` on `FootholdApp`.
  2. In `persistSave()`, if `!writeSave(this.save)` and `!this._storageWarningShown`, set the flag and display a clear non-blocking warning advising the player to use **Settings → Export Save** or install to the Home Screen.
* **Verification:** Stub `localStorage.setItem` to throw `QuotaExceededError` and confirm the warning appears once without interrupting play.

---

## Phase 3: Data-Driven Contracts & Simulation Encapsulation

Remove hardcoded content IDs and private simulation backdoors so new planets, towers, enemies, statuses, and tech nodes work without modifying engine or UI code.

### 3.1 Make Tech Bonuses, Status Stacking, Economy Checks & Boss Events Data-Driven
* **Files:** `js/content/tech/index.js`, `js/game/world.js`, `js/game/status.js`, `js/ui/hud.js`, `js/ui/buildpanel.js`, `js/main.js`
* **Problem:** Several engine and UI files hardcode specific M1–M3 IDs (`colony-logistics`, `salvage-protocols`, `kinetic-overclock`, `cryo-capacitors`, `tier3-mastery`, `'slow'`, `'corrode'`, `'fabricator'`, `'keplers-rest'`, `'skitterling'`, `'Mire Colossus'`), while `statuses/index.js`'s `stacking` field is ignored and `cinder-transit` has no effect.
* **Actions:**
  1. **Tech Tree (`js/content/tech/index.js` & `js/game/world.js`):**
     * Add an `effects` object to every tech node (e.g., `{ startingCreditsFlat: 35 }`, `{ sellRefundBonus: 0.10 }`, `{ damageMultByType: { kinetic: 1.1, explosive: 1.1 } }`, `{ rangeMultByType: { energy: 1.15, cryo: 1.15 } }`, `{ tier3CostMult: 0.85 }`, `{ unlocksAbility: 'orbital-strike' }`, `{ unlocksPlanet: 'cinder' }`).
     * Replace hardcoded tech ID checks in `World`'s constructor with a generic loop aggregating `registry.tech.get(id)?.effects`.
     * Clearly label `cinder-transit` in Orbit View / Tech Tree as preparing transfer orbit for Cinder (and wire planet unlock checks to `planet.unlockTech` when M4 planets become playable).
  2. **Statuses (`js/game/status.js` & `js/content/statuses/index.js`):**
     * Read `def?.stacking` (`'strongest' | 'stack' | 'refresh'`) from `statusRegistry` instead of branching on hardcoded status IDs.
     * Drive slow, DoT, and armour/resist reduction behaviour from status definition fields (`speedSlow`, `dotDamageType`, `armourDeltaPerStack`, `resistDeltaPerStack`).
  3. **UI Content-Agnostic References:**
     * `js/ui/hud.js`: Replace hardcoded boss toast string with `` `WARNING: ${enemy.def.name} entered Phase ${phase}!` ``.
     * `js/ui/buildpanel.js`: Replace `placingDef.id === 'fabricator'` with `placingDef.attack?.type === 'economy'`.
     * `js/main.js`: Compute `_updateTitleSummary()` across all playable planets (`!p.comingSoon`), and select the debug spawn enemy from `this.sector.waves[0]?.groups[0]?.enemy` instead of `'skitterling'`.
* **Verification:** Register a temporary test tech node and economy tower in unit tests without modifying `js/game/` or `js/ui/` and verify both work end-to-end.

### 3.2 Standardize Tower Hit-Hook Pipeline Across All Attack Types
* **Files:** `js/game/world.js`, `js/game/behaviours/attacks.js`, `js/content/towers/pulse-turret.js`
* **Problem:** Single-target projectiles invoke `onHit(tower, target, api, dmg)` *before* `applyDamage()` and use its numeric return value to modify damage, whereas splash projectiles, `chain`, and `area-pulse` invoke `onHit(tower, e, api)` *after* `applyDamage()` and discard return values.
* **Actions:**
  1. Introduce a single `World.resolveTowerHit(tower, target, rawDamage, opts)` method (exposed via `api.towerHit(...)`):
     * Step 1: Call `onBeforeHit(tower, target, api, rawDamage)` if present; if it returns a finite number, use it as the modified damage.
     * Step 2: Call `applyDamage(target, rawDamage, tower.stats.damageType, { source: tower, ...opts })`.
     * Step 3: Call `onHit(tower, target, api, dealtDamage)` if present (for status procs, bursts, secondary triggers).
  2. Route `world._detonateProjectile()` (single and splash), `attackBehaviours.chain`, and `attackBehaviours['area-pulse']` through `resolveTowerHit()`.
  3. Move Pulse Turret's Marksman crit multiplier in `js/content/towers/pulse-turret.js` to `hooks.onBeforeHit`.
* **Verification:** Unit-test an `onBeforeHit` crit hook on both `projectile` and `chain` towers and an `onHit` status hook on an `area-pulse` tower.

### 3.3 Remove Private Simulation Backdoors & Direct UI Mutations
* **Files:** `js/game/world.js`, `js/game/behaviours/attacks.js`, `js/game/combat.js`, `js/ui/infopanel.js`, `js/main.js`
* **Problem:** `World._createHookApi()` exposes `_rawWorld`, `main.js` passes `this.world._api` into `abilities.activate()` and directly mutates `world.enemies.length`, `world.waves.activeGroups`, and `world.godMode`, and `infopanel.js` mutates `tower.targetingMode` directly.
* **Actions:**
  1. Remove `_rawWorld` from `_createHookApi()`. Add `isDetectedAt(x, y, trait)` to the read-only `api.world` facade and update `canTowerTarget()` to rely solely on read-only methods.
  2. Add public command methods to `World`:
     * `activateAbility(abilityId, targetPos)`
     * `setTargetingMode(tower, mode)` (validating against `['first', 'last', 'strongest', 'weakest', 'closest']`)
     * `setWaitBetweenWaves(enabled)`
     * `debugGrantCredits(amount)`, `debugSkipWave()`, `debugToggleGodMode()`
  3. Update `js/ui/infopanel.js` and `js/main.js` to call only these public `World` methods.
* **Verification:** Verify zero occurrences of `_rawWorld` or `world._` anywhere in `js/ui/`, `js/main.js`, or `js/game/behaviours/`.

### 3.4 Wire Unused Projectile & Tower Unlock Metadata and Centralize Range Math
* **Files:** `js/content/projectiles/index.js`, `js/game/entities.js`, `js/game/world.js`, `js/game/behaviours/attacks.js`, `js/ui/buildpanel.js`, `js/engine/renderer.js`, `js/game/validator.js`
* **Problem:** `registry.projectiles` and `tower.unlock` are registered in content files but never read by gameplay systems, and the high-ground `+15%` range multiplier (`1.15`) is duplicated independently across `entities.js`, `world.js`, and `renderer.js` (where placement ghosts also omit tech range bonuses).
* **Actions:**
  1. In `attacks.js`, resolve default projectile `speed` (and optional visual `radius`) from `registry.projectiles.get(tower.attack.projectile)`, allowing `tower.attack.speed` as an override, and validate referenced projectile IDs in `validator.js`.
  2. In `BuildPanel` and `World.placeTower()`, enforce `tower.unlock === 'start' || !tower.unlock || world.unlockedTech.has(tower.unlock)`.
  3. Export `HIGH_GROUND_RANGE_MULT = 1.15` and `computeTowerEffectiveRange(def, tileChar, techBonuses, rangeBuff = 1)` from `js/game/entities.js` and use it in `createTower()`, `World._recomputeAuraBuffs()`, and `Renderer` ghost previews.
* **Verification:** Confirm a tech-locked tower stays hidden/unbuildable until researched, and verify a ghost preview ring on a `^` high-ground tile matches the placed tower's range ring identically.

---

## Phase 4: iOS Safari Compatibility, Touch UX & Renderer Resilience

Fix mobile Safari 15–18 compatibility, touch drag-to-place interactions, and ProMotion 120 Hz timing.

### 4.1 Add `CanvasRenderingContext2D.prototype.roundRect` Fallback for Safari 15
* **Files:** `js/engine/renderer.js`, `js/main.js`
* **Problem:** Four tower `draw()` routines call `ctx.roundRect()`, which was added in Safari 16.0 and throws `TypeError` on iOS/iPadOS Safari 15.x.
* **Actions:**
  1. Add a small guarded polyfill (using `moveTo` and `quadraticCurveTo`) on `CanvasRenderingContext2D.prototype.roundRect` in `js/engine/renderer.js` (imported at boot in `js/main.js`) so all current and future tower draw routines work across Safari 15+.
* **Verification:** Delete `CanvasRenderingContext2D.prototype.roundRect` prior to boot in DevTools and verify all palette icons and placed towers render cleanly.

### 4.2 Fix Touch Drag-From-Palette & Pointer-Capture Off-Canvas Releases
* **Files:** `js/engine/input.js`, `js/ui/buildpanel.js`, `js/main.js`
* **Problem:** `InputController` ignores touch `pointermove`/`pointerup` events unless `pointerdown` originated on `#game-canvas`, silently breaking touch drag-from-palette. Additionally, `canvas.setPointerCapture()` redirects off-canvas drag releases back onto the canvas as unintended edge taps.
* **Actions:**
  1. In `js/engine/input.js`:
     * Add `beginExternalDrag(pointerEvent)` to register a palette-initiated `pointerId` in `this._pointers` (without calling `canvas.setPointerCapture`) and immediately fire `onPointerHover`.
     * In `_onPointerUp(e)`, check whether `(e.clientX, e.clientY)` lies inside `this.canvas.getBoundingClientRect()` before calling `onTap()`, and wrap `releasePointerCapture` in a `try/catch`.
  2. In `js/main.js` (`_beginPlacingTower(def, pointerEvent)`):
     * Forward `pointerEvent` into `this.input.beginExternalDrag(pointerEvent)` when present, keeping touch placement confirmation gated on the floating **Build / Cancel** bar once released over a valid tile.
* **Verification:** Test both tap-then-tap and drag-from-palette under touch emulation and on physical iPhone/iPad Safari; drag off-canvas onto the Cancel button and confirm no tower is placed on the map edge.

### 4.3 Replace 8-Digit Hex String Concatenation & Fix 120 Hz Screen Shake
* **Files:** `js/engine/renderer.js`, `js/ui/campaignmap.js`
* **Problem:** Concatenating hex alpha suffixes (`color + '88'`, `pal.accent + '66'`, `color + '1a'`) silently breaks any 3-digit `#rgb`, `rgb(...)`, or named CSS colour. In `Renderer.render()`, `this.shakeTime -= 1 / 60` runs twice as fast on 120 Hz ProMotion iPhones/iPads.
* **Actions:**
  1. Implement a cached `withAlpha(color, alpha)` helper in `js/engine/renderer.js` converting `#RGB`, `#RRGGBB`, and `rgb(...)` into `rgba(r, g, b, alpha)`, and replace all hex-suffix concatenations in `renderer.js` and `campaignmap.js`.
  2. Track `this.shakeDuration` alongside `this.shakeTime` in `Renderer`, and decrement `this.shakeTime` by `Math.min(0.05, (frameMs || 16.6) / 1000)` per render frame.
* **Verification:** Test a `#0f0` palette accent on a test planet and verify glow sprites render properly; verify screen shake duration is identical at 60 Hz and 120 Hz.

### 4.4 Clean Up Portrait Phone Rotate + Pause Layering
* **Files:** `js/main.js`, `css/main.css`
* **Problem:** Rotating a phone to portrait triggers both `#rotate-overlay` and `#modal-pause` simultaneously underneath it.
* **Actions:**
  1. Track `this._autoPausedForPortrait` in `FootholdApp` so rotating to portrait pauses the loop without displaying `#modal-pause` behind `#rotate-overlay`, and cleanly presents `#modal-pause` (or resumes cleanly via tap) upon rotating back to landscape.
* **Verification:** Rotate a phone viewport from landscape → portrait → landscape during active gameplay and verify clean pause/resume with no stacked modals.

---

## Phase 5: Performance & Module Decomposition

Eliminate per-tick heap churn for the 300-enemy / 60-tower / 500-projectile target and split multi-responsibility files to keep M4/M5 additions maintainable.

### 5.1 Zero-Allocation Hot Loops
* **Files:** `js/game/entities.js`, `js/game/world.js`, `js/engine/events.js`, `js/engine/renderer.js`
* **Actions:**
  1. **`SpatialHash` (`js/game/entities.js`):** Replace string keys `` `${cx},${cy}` `` with packed 32-bit integer keys `((cx + 512) << 12) | (cy + 512)` to remove ~20,000+ string allocations/sec under load.
  2. **Scratch Query Buffer (`js/game/world.js`):** Reuse a scratch buffer (or two alternating buffers for safe nested queries) inside `api.world.enemiesInRadius()` instead of allocating a fresh `[]` per call.
  3. **Pool Visual Effects (`js/game/world.js` / `js/engine/vfx.js`):** Replace `effects.push()` / `effects.splice()` with an `ObjectPool` matching projectiles, particles, and floating text.
  4. **Dynamic Hazard Tiles (`js/game/world.js`, `js/engine/renderer.js`):** Store `blockedDynamicTiles` as a `Map<string, { x, y }>` so `renderer.js` iterates `.values()` directly without per-frame `key.split(',').map(Number)`.
  5. **`EventBus.emit()` (`js/engine/events.js`):** Avoid copying `[...set]` on every event by tracking an `_emitting` depth counter and deferring listener additions/removals only when re-entrant mutation occurs.
* **Verification:** Add a headless stress benchmark in `tests/tests.js` simulating 300 enemies, 60 towers, and 500 projectiles for 600 fixed steps and verify frame step time stays well under the 16.6 ms budget.

### 5.2 Decompose Oversized Modules
* **Files:** Split `js/main.js` → `js/main.js` + `js/ui/session.js` + `js/ui/menus.js`; extract VFX from `js/game/world.js` → `js/engine/vfx.js`
* **Actions:**
  1. Move `GameSession` out of `js/main.js` into `js/ui/session.js`, keeping `js/main.js` focused on boot, validation display, screen routing, and save lifecycle.
  2. Move `_drawTitleBackground()` from `js/main.js` into `js/ui/menus.js`.
  3. Extract `particles`, `floatingTexts`, and transient `effects` out of `js/game/world.js` into `js/engine/vfx.js` subscribing to `world.bus` events (`enemy:died`, `tower:fired`, `vfx:effect`, `vfx:burst`, `vfx:text`), leaving `World` 100% pure simulation with zero presentation overhead during headless runs.
  4. Audit total runtime bundle size after splitting to confirm comfortable headroom under 2 MB.
* **Verification:** Complete a full manual play cycle (Title → Orbit → Planet → Sector → Victory → Next Sector → Restart → Tech Tree → Settings) and verify zero leaked listeners or broken module imports.

---

## Phase 6: Regression Test Suite & Documentation Parity

Lock every fix into automated browser tests and bring all docs and templates into exact parity with the code.

### 6.1 Strengthen Headless Balance Test & Expand Unit Coverage
* **Files:** `tests/tests.js`
* **Actions:**
  1. **Tighten the 10-wave balance run:** Tune the scripted `Mire Heart` defense build and replace `assert(world.status === 'won' || world.status === 'lost')` with strict assertions: `world.status === 'won'`, `world.waves.currentWaveIndex === 9`, `world.enemiesKilled > 150`, and `elapsedMs < 1000`.
  2. **Use canonical factories in unit tests:** Construct enemy fixtures via `createEnemy()` rather than ad-hoc plain object literals so factory drift is caught automatically.
  3. **Add unit tests for previously uncovered systems:**
     * `waves.js`: Early-call bonus rules, wave-clear + outpost income preservation, and `interval <= 0` handling.
     * `pathing.js`: `sampleRoute()` bounds, `sampleSegmentTiles()`, and `airOnly` routing.
     * `combat.js`: All 5 targeting modes (`first`, `last`, `strongest`, `weakest`, `closest`), `minRange` exclusion, and `cloaked`/`burrowed` detection.
     * `behaviours/attacks.js`: Consistent `onBeforeHit` / `onHit` execution across `projectile`, `mortar`, `chain`, and `area-pulse`.
     * `abilities.js` & `hazards.js`: Cooldown ticking, instant vs. point activation, and `overgrowth` dynamic tile blocking.
     * `storage.js`: Malicious/corrupt save import sanitization (`stars: 99`, `stars: -3`, `__proto__`, `Infinity`, invalid difficulty) and UTF-8 `TextEncoder`/`TextDecoder` round-trip.
     * `validator.js`: Intermediate path segment collision, unknown `attack.type`/`trait`/`hazard`/`projectile`, `requires` cycle detection, and `interval <= 0`.
* **Verification:** Open `./tests/` over a local HTTP server and confirm 100% passing tests with the 10-wave headless simulation winning in under 1 second.

### 6.2 Align Docs & Content Templates
* **Files:** `docs/CONTENT_SCHEMA.md`, `docs/ARCHITECTURE.md`, `docs/EXTENDING.md`, `js/content/_templates/tower.js`, `js/content/_templates/enemy.js`, `js/content/_templates/tech.js`
* **Actions:**
  1. Document all supported optional fields in `docs/CONTENT_SCHEMA.md` and `_templates/`:
     * **Towers:** `critChance`, `chainRange`, `stunDuration`, `appliesCorrode`, `flashFreezeEvery`, `auraRadius`, `auraRateBuff`, `auraRangeBuff`.
     * **Enemies:** `regenRate`, `shield`, `shieldResist`, `shieldRegenDelay`, `shieldRegenRate`, `healRadius`, `healAmount`, `splitInto`, `splitCount`.
     * **Tech nodes:** Full `effects` object schema.
     * **Hooks:** `onBeforeHit(tower, target, api, dmg) => number` and `onHit(tower, target, api, dealtDamage)` signatures plus `api.teleportAlongRoute` and `api.towerHit`.
  2. Fix the root-relative link `/tests/` to `./tests/` in `docs/EXTENDING.md` so documentation matches GitHub Pages subpath hosting.
  3. Verify every file in `js/content/_templates/` passes `validateContent()` unmodified.

---

## Suggested Pull Request Cadence

1. **PR 1 (Phases 1 & 2):** Wave/interval/phasing fixes, validator expansion, XSS escaping (`js/ui/dom.js`), and safe save persistence/encoding.
2. **PR 2 (Phase 3):** Data-driven tech/status/projectile/unlock contracts, unified `resolveTowerHit()` pipeline, `World` encapsulation, and shared range math.
3. **PR 3 (Phase 4):** Safari 15 `roundRect` fallback, touch drag-from-palette, pointer-capture fix, `withAlpha()`, `dt`-based shake, and portrait rotate polish.
4. **PR 4 (Phases 5 & 6):** Zero-allocation hot loops, `GameSession`/`VfxLayer` extraction, expanded unit + winning headless tests, and doc/template parity.