# Foothold Visual Art Style

## Core visual pillars

### Frontier Exploration & Cosmic Mystery

Foothold combines human expeditionary engineering with the wonder and unease of uncharted worlds. Player technology is clean, purposeful, and readable at gameplay distance, while planets and anomalies suggest a larger, mostly unexplored frontier.

- **Starfleet-inspired expeditionary tech:** use chamfered hull plating, recessed sensor slits, warm-white or cool-cyan instrument pips, and glowing plasma or deflector conduits. Avoid generic grey cubes and decorative clutter that obscures the silhouette.
- **Atmospheric alien mystery:** use layered haze, bioluminescent or crystalline anomalies, subtle telemetry scanlines, and strong light-to-shadow falloff. Preserve a coherent high-contrast focal point in every view.

## Readability and lighting

- Draw entities in a 40 × 40 Canvas unit footprint and preserve the world tile footprint.
- Use 1.5–2 px equivalent outlines at normal scale. Major silhouettes must remain visible under health bars, selection states, and placement effects.
- Communicate damage and status with shape and animation as well as colour. `DAMAGE_COLORS` and `DAMAGE_COLORS_CB` remain the source of damage palette truth.
- Gameplay cues (paths, spawn/outpost, selection, range, and health) must render above decorative terrain.
- Use upper-left key lighting, opaque dark ground shadows, and neutral rim highlights. Avoid coloured under-shadows that reduce contrast.
- Keep reduced-motion output deterministic and static: no pulsing, scanner rotation, recoil, particles, or shake when `reducedMotion` is enabled.

## Material colour ramps

Every procedural material needs a highlight, midtone, core shadow, and rim-light offset. The shared art helpers define the implementation baseline:

- **Brushed hull alloy:** highlight `#eaf4f8`, midtone `#94a3b8`, shadow `#1b2c36`, rim `#38d9f5`.
- **Dark ceramic chassis:** highlight `#274458`, midtone `#12202b`, shadow `#091117`, rim `#7dd3fc`.
- **Anodized trim:** highlight `#dbeafe`, midtone from the faction/planet accent, shadow `#274458`, rim `#ffffff`.
- **Ionized energy core:** outer `#38d9f5`, midtone `#7dd3fc`, hot core `#ffffff`, dark containment `#12202b`.
- **Alien chitin:** highlight `#b7c7a8`, midtone `#52634f`, shadow `#182016`, rim `#9be564`.
- **Crystalline mineral:** highlight `#ffffff`, midtone `#7dd3fc`, shadow `#1e3a57`, rim `#a3e635`.

## Four-pass entity draw order

Within the 40 × 40 unit space, draw each detailed entity in this order:

1. Ambient contact shadow and surface decal.
2. Structural baseplate and chassis under-layer.
3. Articulated turret, emitter, limbs, tier hardware, or branch modules.
4. Emissive cores, lenses, telemetry marks, and reactive details.

Every rendered entity should contain at least three distinct geometric sub-shapes, two surface seams or bevels, and one animated or reactive element where motion is meaningful.

## Shared planet and terrain cartography

Planet metadata may specify atmospheric rim colour, surface band style, ring systems, anomaly phenomena, and expeditionary chart markers. Compatible styles include cloud belts, tectonic rifts, ocean glints, ring systems, ion storms, derelicts, subspace rifts, and sensor brackets.

Solar-system views use:
- vector orbital arcs rather than painted tracks;
- telemetry tick marks and faint sensor-sweep grids;
- crisp, high-contrast target brackets;
- subdued parallax star fields and varied spectral magnitudes;
- soft nebula volume without obscuring navigation controls.

## Tower tier progression contract

1. **Tier 1 — Field Deployed:** compact expeditionary chassis, one primary emitter/barrel, grounded anchor pads, and one status light.
2. **Tier 2 — Reinforced Frame:** bolted ablative hull plates, heat-sink vents, secondary cabling, and wider stabilizer struts.
3. **Tier 3 — Branch Specialisation:** a permanent asymmetric pod: branch 0 mounts left hardware, branch 1 mounts right hardware. The silhouette must change significantly.
4. **Tier 4 — Advanced Array:** twin harmonic coils or equivalent paired hardware, capacitor fins, multi-layered turret housing, and conduits linking base to weapon head.
5. **Tier 5 — Flagship / Ascendant:** commanding crown or fin geometry, floating or rotating field rings, intense core luminescence, and distinct firing/charge states.

## Entity families

- Insect/swarm: forward head, paired legs, high-frequency small motion.
- Crawler/beast: low broad body, asymmetric ground plates, visible limbs.
- Walker/humanoid: vertical stance and shoulder/leg silhouette.
- Construct/vehicle: hard chassis, wheels/tracks, mechanical lights.
- Organic flyer: asymmetric wings/tendons and a soft altitude shadow.
- Mechanical flyer: paired fins/rotors and rigid hard-surface geometry.
- Shielded/phase: visible ring, split edges or phase notches.
- Boss/sovereign: largest footprint, phase ring and layered armour.

## Optional content metadata

Tower definitions may provide `visual: { basePalette, material, tiers }`. Enemy definitions may provide `visual: { sizeClass, bodyProfile, animationProfile }`. Planet definitions may provide `visual: { motif, terrainProfile, decorationDensity, atmosphere, bands, anomaly }`.

All visual fields are optional and legacy draw routines remain valid. Runtime tower upgrades persist `visual.tier`, `visual.branchIndex`, `visual.branchKey`, and `visual.upgradeKey`.

## Interface and feedback requirements

- Use chamfered command surfaces, recessed telemetry wells, material highlights and short standard motion timing; flat utility cards are not sufficient for active gameplay controls.
- Colour is always paired with text, geometry or pattern: active states use a border and telemetry marker, locked states use a pad-lock-like shape or explicit label, and damage uses both shape and damage-type symbols.
- The HUD is an instrument cluster: integrity and resources remain readable, wave state has a timeline, and speed/pause/audio are consistently reachable.
- The build palette shows role, cost and a quick capability icon or label; the inspector defaults to compact core stats and upgrade/sell actions, with targeting and telemetry in an expandable section.
- Placement is an explicit preview-confirm-cancel flow on touch and fast click-build on mouse. Invalid tiles show a reason and coverage/range remain visible.
- Mobile inspectors may occupy no more than roughly one-third of a phone's viewport. Combat and map controls must remain interactive around the sheet.
- Contextual field guidance is dismissible and replayable. It explains tower placement, terrain/range and incoming wave threats without blocking the battlefield.
- Preserve at least 44px touch targets, visible keyboard focus, reduced-motion/static alternatives and the two-times DPR rendering ceiling.

## Visual acceptance criteria

- Passes a silhouette test at 50% zoom: the tower or enemy remains identifiable without seeing health bars or effects.
- Passes colour-blind verification using `DAMAGE_COLORS_CB` and the existing shape-based damage language.
- No flat single-polygon bodies: structural surfaces contain seams, bevels, recesses, or separate subassemblies.
- No animation or glow relies on colour alone to communicate an attack, charge, shield, or danger state.
- Upper-left key lighting is consistent across the tower and terrain vertical slices.
- Terrain caches rebuild when DPR or significant zoom changes occur; renderer frame work remains compatible with 60 FPS gameplay.

## Anti-patterns

- Generic grey boxes with no bevels, seams, vents, cabling, or emissive detail.
- Tier dots, standalone rings, or upgrade indicators replacing integrated hull hardware.
- Heavy bloom or blur that obscures targets, routes, or damage readings.
- Randomised per-frame art that makes deterministic combat or reduced-motion output nondeterministic.
- Flat planets with no atmospheric rim, surface bands, shadows, moons, or anomaly markers.
- Replacing silhouettes with UI icons instead of drawing faction and family-specific geometry.
