# Foothold — Planetary Tower Defence

Foothold is a single-player, touch-first browser tower defence game built with **vanilla HTML5, CSS3, and native ES6+ JavaScript modules** — zero frameworks, zero bundlers, zero external requests, ready for GitHub Pages.

## Running Locally

Native ES modules require an HTTP server rather than `file://`. From the project root:

```bash
python3 -m http.server 8000
```

Then open:
- Game: `http://localhost:8000/`
- Debug mode (paths, ranges, entity metrics, debug commands): `http://localhost:8000/?debug`
- Unit tests & headless 10-wave balance runner: `http://localhost:8000/tests/`

To deploy on GitHub Pages, push this folder directly to your repository root (or `docs/`) and enable Pages — every path is relative (`./`), so sub-path hosting works out of the box.

## Included Scope (Milestones M1–M3)

- **M1 Vertical Slice:** 60 Hz fixed-timestep simulation (`loop.js`), deterministic seeded RNG (`rng.js`), three-layer Canvas 2D renderer with DPR capped at 2 and cached glow sprites (`renderer.js`), touch-first Pointer Events + keyboard shortcuts (`input.js`), boot-time content validator with full error screen (`validator.js`), and in-browser unit + headless tests (`tests/`).
- **M2 Kepler’s Rest:** Six towers (Pulse Turret, Arc Coil, Mortar Battery, Cryo Emitter, Flak Array, Fabricator) with Tier 2 and branching Tier 3 specialisations, four enemies (Skitterling, Thornback, Spore Drifter, Mire Colossus boss with phase change & spawn hook), status effects, planet overgrowth hazard, five handwritten sectors, Web Audio procedural SFX, and responsive HUD/inspector panels.
- **M3 Campaign Layer:** Five-planet Meridian Orbit View, interactive Kepler’s Rest Planet Map with star ratings and 3-star replay modifiers, Research Data Tech Tree with four unlockable Orbital Abilities, difficulty modes (Settler / Pioneer / Veteran), versioned `localStorage` persistence (`foothold.save`), save export/import, and accessibility settings (colour-blind palette, reduced motion, large UI text, wait-between-waves).

## Folder Map

```
index.html              App shell & responsive screens
manifest.webmanifest    iOS / PWA Home Screen install manifest
icons/                  Generated 192px & 512px icons
css/                    themes.css, main.css, hud.css, menus.css
js/
  main.js               Boot, validation gate, screen router, session lifecycle
  engine/               loop, input, renderer, audio, events, rng, storage
  game/                 world, entities, pathing, waves, combat, status,
                        economy, abilities, hazards, validator, behaviours/
  ui/                   hud, buildpanel, infopanel, campaignmap, menus
  content/              index.js manifest, _templates/, towers/, enemies/,
                        projectiles/, statuses/, abilities/, tech/, modifiers/, planets/
docs/                   Architecture, content schema, and extension guides
tests/                  In-browser test runner and headless 10-wave sim
```

## Documentation

- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — Fixed-timestep loop, system order, event bus, and hook API.
- [`docs/CONTENT_SCHEMA.md`](./docs/CONTENT_SCHEMA.md) — Field-by-field schema for every content type.
- [`docs/EXTENDING.md`](./docs/EXTENDING.md) — Worked examples for adding towers, enemies, sectors, planets, and more without reading engine internals.
