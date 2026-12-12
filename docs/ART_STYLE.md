# Foothold Visual Art Style

## Readability rules

- Draw at 40 × 40 Canvas units; preserve the tile footprint.
- Use a 1.5–2 px equivalent outline at normal scale and keep major silhouettes free of health bars and placement states.
- Communicate damage and status with shape and animation as well as colour.
- Draw gameplay cues (paths, spawn/outpost, selection, range, health) above decorative terrain.
- Use the upper-left light direction and opaque dark under-shadows. Avoid coloured shadows that reduce contrast.

## Palette roles

- `ground`: local base material.
- `path`: route/travel surface.
- `water`: deep water and wet terrain.
- `accent`: faction/planet highlights.
- Damage colours remain in `DAMAGE_COLORS` and their colour-blind variants.

## Entity families

- Insect/swarm: forward head, paired legs, high-frequency small motion.
- Crawler/beast: low broad body, asymmetric ground plates, visible limbs.
- Walker/humanoid: vertical stance and shoulder/leg silhouette.
- Construct/vehicle: hard chassis, wheels/tracks, mechanical lights.
- Organic flyer: asymmetric wings/tendons and a soft altitude shadow.
- Mechanical flyer: paired fins/rotors and rigid hard-surface geometry.
- Shielded/phase: visible ring, split edges or phase notches.
- Boss/sovereign: largest footprint, phase ring and layered armour.

## Tower tier progression

1. Compact installed chassis and primary weapon.
2. Reinforced base and armour ring.
3. Permanent branch silhouette; branch 0 is left-mounted, branch 1 is right-mounted.
4. Branch module plus crown geometry.
5. Signature fin/crown and strongest energy accents.

## Optional content metadata

Tower definitions may provide `visual: { basePalette, material, tiers }`.
Enemy definitions may provide `visual: { sizeClass, bodyProfile, animationProfile }`.
Planet definitions may provide `visual: { motif, terrainProfile, decorationDensity }`.
All visual fields are optional and legacy draw routines remain valid.

Runtime tower upgrades persist `visual.tier`, `visual.branchIndex`, `visual.branchKey`, and `visual.upgradeKey`.
