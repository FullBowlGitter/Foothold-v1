# Plan 002 — Enemy, Map, and Tower Visual Upgrade

## Goal

Raise the visual quality of Foothold while preserving the current zero-dependency Canvas 2D architecture, deterministic simulation, touch performance, colour-blind support, and reduced-motion behaviour.

The work should make:

- every enemy species visually identifiable at gameplay scale;
- every planet and map feel distinct, layered, and inhabited;
- every tower clearly change shape as it advances from Tier 1 through Tier 5;
- tower specialisation branches have recognisable silhouettes rather than only different statistics and names;
- all upgraded visuals remain consistent in the build palette, placement preview, battlefield, and inspector.

## Current State

- The renderer already separates static terrain, dynamic entities, and interactive overlays.
- Terrain is cached in an offscreen canvas and planets can provide `drawTerrain`.
- Towers and enemies draw themselves through 40×40 Canvas routines in content definitions.
- The battlefield currently applies the same glow and tier pips to all tower upgrades.
- Tower definitions can react to `tier` and the selected Tier 3 specialisation, but late upgrade choices are not persisted as a dedicated visual identity.
- There are 17 towers, 37 enemies, and 10 planets to bring to a shared quality standard.
- The project already caps DPR at 2, pools transient effects, and uses a reduced-motion option; these constraints must be retained.

## Visual Direction

Adopt a readable “field-equipment / alien ecosystem” style:

- strong silhouettes that remain readable at small mobile tile sizes;
- limited detail visible at 1×, with secondary detail revealed by zoom;
- hard-surface construction for Foothold towers and softer, asymmetric forms for native enemies;
- planet-specific materials and environmental motifs;
- damage types communicated by colour, shape, and animation rather than colour alone;
- bosses and elite variants receive a larger visual footprint, layered armour, and phase feedback;
- no visual decoration may obscure paths, placement tiles, hit feedback, health bars, or selection states.

Create a small visual-style guide before production art begins. It should define:

- line weight and silhouette rules;
- shared light direction and shadow treatment;
- terrain, faction, damage-type, and UI colour roles;
- minimum contrast and detail sizes at common tile sizes;
- Tier 1–5 scale and complexity progression;
- motion limits for normal and reduced-motion modes.

## Proposed Technical Approach

### 1. Add a shared Canvas art toolkit

Create renderer-side or content-side drawing helpers for repeated, tested primitives such as:

- rounded armour panels and chamfered polygons;
- layered bases, feet, rails, barrels, fins, and antennae;
- outlines with consistent light/shadow edges;
- deterministic surface speckles and scratches;
- glow, energy core, shield arc, muzzle flash, and damage-state effects;
- organic limbs, plates, tendrils, wings, eyes, and shell segments;
- map edge blending, terrain stamps, rocks, foliage, ice, water, ash, and cloud motifs.

The helpers must remain pure Canvas operations and accept only explicit drawing state. They must not read the DOM or alter simulation data. Avoid a large sprite system until a measured performance problem requires it.

### 2. Formalise render metadata

Keep `draw` functions backward compatible, but extend the optional content schema with visual metadata:

- tower base palette and material;
- tower tier silhouettes or visual variants;
- enemy size class, body profile, and animation profile;
- terrain decoration density and planet visual motif;
- optional projectile/effect variants.

For tower upgrade branches, store an explicit visual path in runtime state, for example:

```text
visual: {
  tier,
  branchIndex,
  branchKey,
  upgradeKey
}
```

This should record both the Tier 3 specialisation and later Tier 4/5 choices. The simulation should continue using `tier`, stats, and upgrade rules; rendering should not infer a late-branch appearance from a display name.

Validate optional visual fields in the content validator, but default missing metadata to the existing behaviour so migration can happen incrementally.

### 3. Split artwork from stat definitions where useful

For complex definitions, move rendering into nearby files while keeping registration data readable:

```text
js/content/towers/<id>.js
js/content/towers/art/<id>.js
js/content/enemies/art/<id>.js
js/content/planets/<planet>/terrain.js
```

Use the current inline draw functions for simple content. This is an organisation guideline, not a requirement to convert every definition immediately.

### 4. Improve the layered renderer

Add visual-quality features without mixing them into `js/game/`:

- deterministic ambient decoration for cached terrain;
- map-edge shading and tile transitions around water, obstacles, high ground, and resource veins;
- distinct ground shadows for towers and grounded enemies;
- air-unit altitude bob and shadow offset;
- low-cost idle animation for towers and enemy movement parts;
- more noticeable recoil, muzzle flash, armour damage, shields, statuses, and boss phases;
- terrain and enemy details selected by view scale/zoom to avoid overdraw;
- reusable entity-level offscreen caches where profiling shows benefit.

Simulation state remains authoritative. Renderer-only effects must not change combat, targeting, pathing, or enemy visibility.

## Tower Upgrade Visual System

Design five clear construction stages for each tower:

1. **Tier 1 — Installed:** compact base and recognisable primary weapon.
2. **Tier 2 — Reinforced:** enlarged base, visible armour, improved mount, extra indicators.
3. **Tier 3 — Specialised:** one of two distinct silhouettes matching the chosen branch.
4. **Tier 4 — Advanced:** branch-specific module, extra barrel/support/core geometry, stronger energy effect.
5. **Tier 5 — Signature:** largest safe silhouette, crown/array/finishing structure, unmistakable branch identity.

Rules:

- Keep the tower footprint unchanged unless placement rules are intentionally updated; designs must fit the existing tile size.
- Tier 2 must still be recognisable as the original tower.
- Tier 3 branches must differ from at least two angles, not only by colour.
- Tier 4 and Tier 5 choices must append to the selected Tier 3 visual path rather than replace its identity.
- Idle, aiming, firing, disabled, and damaged states must be visible for every tier.
- Tier pips can remain as an accessibility/status cue, but must no longer carry the main visual distinction.

Update the battlefield, build panel, placement preview, and inspector upgrade cards to use the same tower art state. Where useful, show compact preview thumbnails for each upgrade choice.

## Enemy Visual System

Group the 37 enemies by art family, then produce a shared language within each family:

- insect / swarm;
- crawler / beast;
- humanoid / walker;
- vehicle / construct;
- organic flyer;
- mechanical flyer;
- shielded or phase-altered enemy;
- boss / sovereign.

For every enemy:

- define a silhouette and two or three signature details;
- add orientation-readable head/front details;
- animate only a small number of body parts;
- add ground/air treatment and a distinct shadow;
- represent armour, shield, burrow, cloak, status, hit flash, and death clearly;
- ensure the health bar does not cover the main silhouette;
- provide special boss phase geometry where the current hooks already support phases.

Use reduced animation when `reducedMotion` is enabled. Critical gameplay readability must not depend on animation.

## Map Visual System

### Shared terrain rendering

Improve the cached terrain pass with:

- authored base texture per planet;
- deterministic noise and small object stamps;
- neighbour-aware transitions at tile boundaries;
- raised or recessed edges for high ground and obstacles;
- animated water/weather only as a light dynamic overlay, not by rebuilding terrain each frame;
- clearer path entry, exit, outpost, and route identity;
- decoration exclusion zones around buildable tiles, paths, and outposts.

### Planet-specific treatments

Each of the 10 planets should receive a coherent visual kit rather than a few isolated random marks. Suggested motifs include:

- rock strata and settlement fragments for dry/industrial worlds;
- coral, reefs, and shallow-water highlights for aquatic worlds;
- ice cracks, frost shelves, and drifting particles for frozen worlds;
- ash ridges, heat shimmer, embers, and cooled lava plates for volcanic worlds;
- fungal growth, spores, and luminous veins for overgrown worlds;
- cloud layers, suspended platforms, and storm streaks for aerial worlds.

These motifs are examples, not a requirement to change current lore. Final kits should be derived from each planet’s blurb, palette, hazards, and enemy roster.

### Sector readability checks

Review every sector grid to ensure decorations do not imply incorrect mechanics:

- buildable terrain looks buildable;
- blocked tiles, water, high ground, and resource veins remain distinct;
- paths remain immediately traceable at phone scale;
- spawn and outpost zones are visible under dense decoration;
- dynamic hazard overlays remain understandable above the terrain layer.

## Effects and Feedback

Upgrade visual effects alongside the art refresh, but retain damage-type shapes for accessibility:

- projectile trails and impact particles based on damage type;
- more readable muzzle recoil and muzzle flash;
- branch-specific tower firing cues;
- layered explosions, beams, cones, and chain arcs;
- shield fracture and regeneration cues;
- status indicators with both colour and shape;
- enemy death/breach feedback;
- environment-specific ambient particles at a capped quantity.

All effects should use the existing pools where possible and have strict per-frame/per-map budgets.

## Delivery Phases

### Phase 1 — Visual specification and baseline

- Audit all existing tower, enemy, and planet draw routines.
- Capture representative desktop, tablet, and phone screenshots.
- Write the visual style guide and colour/material tokens.
- Establish performance baselines for frame time, draw calls, memory, and terrain rebuild time.
- Decide which primitives and caches are needed from the audit rather than adding them speculatively.

**Exit criteria:** a documented art language, approved reference targets, and measurable before/after baselines.

### Phase 2 — Shared rendering foundation

- Add the Canvas helper toolkit.
- Add optional visual schema fields and backward-compatible validation.
- Persist tower upgrade visual state at runtime.
- Improve lighting, shadows, scale-aware detail, and shared tower/enemy feedback.
- Add a small visual regression harness or development gallery for renderable definitions.

**Exit criteria:** the game still passes current checks and a test tower/enemy can use the new system without changing gameplay.

### Phase 3 — One vertical slice

Complete one planet, its regular enemies and boss, and the towers used in its sectors.

The vertical slice should validate:

- detailed map decoration and readable paths;
- enemy family differentiation;
- all five tower tiers and both Tier 3 branches;
- palette, inspector, placement, and battlefield consistency;
- phone/tablet performance and reduced-motion behaviour.

**Exit criteria:** the full slice is visually approved before mass conversion begins.

### Phase 4 — Terrain rollout

- Create a terrain kit for each remaining planet.
- Improve shared obstacle, water, high-ground, vein, route, spawn, and outpost drawing.
- Review every sector at target viewport sizes.
- Tune deterministic decoration density and ambient animation.

**Exit criteria:** each planet is visually distinct and every map mechanic remains clear without text labels.

### Phase 5 — Tower rollout

- Redraw all towers using the shared toolkit.
- Define Tier 1–5 silhouettes and branch-specific visuals for each tower.
- Add consistent idle/aim/fire/disabled states.
- Update the palette, placement preview, inspector cards, and upgrade previews.

Order the rollout by the towers available in the starting planet, followed by the remaining planets and late-game content.

**Exit criteria:** every tower has visible changes at each tier and both Tier 3 branches are visually distinguishable.

### Phase 6 — Enemy rollout

- Redraw regular enemies by family.
- Apply family-specific locomotion and status visuals.
- Add boss-scale detail, phase changes, shields, and signature effects.
- Verify silhouettes in normal play, zoom, cloak/burrow states, and large waves.

**Exit criteria:** every enemy has a clear silhouette, distinct family identity, and readable status feedback.

### Phase 7 — Effects polish and optimisation

- Upgrade projectile, hit, death, breach, status, and environmental effects.
- Profile high-density waves and Tier 5 late-game maps.
- Cache static artwork or atlas-like offscreen draws only where measurements show a benefit.
- Tune particle counts, glow usage, and decoration density for mobile devices.
- Remove obsolete drawing code and one-off visual patterns.

**Exit criteria:** graphics improvements meet the agreed performance budget and do not regress accessibility.

### Phase 8 — Acceptance and documentation

- Run lint, type checks, content validation, balance checks, unit tests, and Playwright tests.
- Complete phone, tablet, and desktop visual review for all planets.
- Test normal, colour-blind, and reduced-motion modes.
- Update content-schema and extension documentation for new visual metadata/helpers.
- Capture final reference screenshots for future content work.

## Testing Strategy

Add targeted visual tooling rather than relying only on manual play:

- development gallery route/page that renders every tower at every tier/branch;
- gallery states for enemies: normal, air, cloaked, shielded, status-affected, damaged, boss phase;
- deterministic screenshot tests for representative sectors and content families;
- tests confirming optional visual metadata validates and legacy definitions still render;
- tests that upgrading persists the selected visual path;
- Playwright checks for desktop, tablet, and phone layout;
- high-density e2e scenario for frame-time regression;
- reduced-motion assertions that ambient and idle motion is suppressed where required;
- accessibility review of colour contrast and non-colour damage/status cues.

Do not use screenshot equality as the only test. Dynamic effects and device rendering differences should be covered by semantic assertions and manual review as well.

## Performance Budgets

Final budgets should be measured during Phase 1, but initial targets are:

- keep the current fixed 60 Hz simulation cadence stable;
- target 60 rendered FPS on the supported iPhone/iPad class, with no sustained simulation drops;
- retain DPR cap at 2 unless device profiling supports another value;
- keep terrain static and cached except for deliberate invalidations;
- cap ambient decoration and live particles by device/view size;
- avoid per-frame object allocation inside draw loops where practical;
- avoid new network-loaded assets or runtime dependencies.

If a visual feature misses the budget, reduce effect count or cache the artwork before reducing gameplay readability.

## Risks and Mitigations

| Risk | Mitigation |
| --- | --- |
| More detail makes units hard to read on phones | Test at real tile sizes; enforce silhouette and contrast rules; use scale-aware detail |
| Distinct upgrade branches are difficult to infer from existing state | Persist explicit branch/upgrade visual state and validate it |
| Terrain decoration hides legal/illegal placement | Reserve clear zones and draw gameplay cues after terrain detail |
| Too many glows, particles, or shadows harm mobile performance | Use strict budgets, cached effects, profiling, and reduced-detail fallbacks |
| Art work causes gameplay-changing edits | Keep render changes under `js/engine` and content draw/terrain files; add no mechanics to visual helpers |
| Inconsistent quality across 64+ entity definitions | Use family templates, shared primitives, the visual gallery, and a staged rollout |
| Large refactor disrupts future content authoring | Keep legacy `draw` functions valid and document optional metadata as additive |

## Suggested Work Order

1. Foundation and shared drawing rules.
2. One tower family through all tiers and branches.
3. One enemy family plus a boss.
4. One complete planet/sector vertical slice.
5. Remaining maps.
6. Remaining towers.
7. Remaining enemies.
8. Effects, optimisation, and regression sign-off.

## Definition of Done

The visual upgrade is complete when:

- all 17 towers show meaningful Tier 1–5 and branch-specific design changes;
- all 37 enemies have an identifiable, polished silhouette and state feedback;
- all 10 planets have distinct terrain kits and reviewed sector decoration;
- build palette, previews, battlefield art, and inspector previews are consistent;
- gameplay readability and accessibility are maintained;
- no simulation rules depend on visual code;
- performance budgets pass on supported mobile and desktop targets;
- current validation, linting, type checking, tests, and Playwright checks remain green;
- documentation explains how future authors add detailed, tier-aware visual content.
