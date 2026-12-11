# Foothold — Planetary Tower Defence

Foothold is a single-player, touch-first browser tower defence game built with vanilla HTML, CSS, and JavaScript. It has no runtime framework or build step and can be hosted directly on GitHub Pages.

## Play the Game

Serve the project folder locally:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/` in a browser.

## About Foothold

Defend colony outposts across five hostile planets using the eleven-tower starting roster, abilities, upgrades, sectors, hazards, and tech-gated campaign progression. The game includes responsive touch controls, deterministic combat, accessibility settings, versioned save export/import, and offline play after the first successful load. On supported devices, it can also be installed as a PWA.

## Extend and Customise

The playable game is organised around `js/content/` definitions and native ES modules:

- [`docs/EXTENDING.md`](./docs/EXTENDING.md) explains how to add towers, enemies, planets, sectors, and abilities.
- [`docs/CONTENT_SCHEMA.md`](./docs/CONTENT_SCHEMA.md) documents the content fields and relationships.
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) describes the runtime systems and extension points.

Visual appearance can be customised in [`css/`](./css/), while campaign, tower, enemy, status, ability, and sector definitions live in [`js/content/`](./js/content/).
