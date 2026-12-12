# Foothold Development Instructions

## Start Every Task

1. Read [`.github/LESSONS_LEARNED.md`](./LESSONS_LEARNED.md) and apply any reusable guidance relevant to the task. Add a lesson only when work reveals advice that is broadly useful, actionable, and not already covered here or in project documentation; merge or remove weaker or obsolete lessons instead of accumulating task history, and keep the active list to at most eight one-sentence items.
2. Inspect `git status --short` and the relevant tracked diff before editing; preserve unrelated working-tree changes. For an explicitly scoped ignored or untracked file, read it directly and compare it with an available baseline because it will not appear in a normal diff.
3. Identify whether the task affects simulation, UI, content, persistence, offline behaviour, or public documentation.
4. Read the narrowest relevant source-of-truth documentation:
   - [`docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md) for runtime boundaries, system order, events, and hook APIs.
   - [`docs/CONTENT_SCHEMA.md`](../docs/CONTENT_SCHEMA.md) for definition fields and validation rules.
   - [`docs/EXTENDING.md`](../docs/EXTENDING.md) for adding or registering playable content.
5. Prefer surgical changes that fit existing modules. Do not refactor unrelated code or weaken checks to obtain a pass.

## Architecture Constraints

- Foothold is a zero-build, zero-runtime-framework browser app using native ES modules and GitHub Pages. Use explicit `.js` extensions and relative static-hosting paths; do not add bundlers, frameworks, CDNs, remote runtime assets, external requests, or root-relative asset URLs. Keep the deployable initial-load footprint within 2 MB.
- Keep the simulation under `js/game/` deterministic and independent of the DOM, Canvas, UI, renderer, input, and audio. World internals use methods such as `world.rng.next()`; content hooks use `api.rng()`. Never use `Math.random()` in simulation code, and preserve the 60 Hz fixed-timestep system order unless the task requires a change.
- Keep rendering and browser concerns in `js/engine/renderer.js`, other engine adapters, or `js/ui/`. Cross-system coordination should normally use `EventBus` events rather than direct coupling.
- Content is data-driven under `js/content/`. Register new definitions in `js/content/index.js`, follow the templates in `js/content/_templates/`, and update `docs/CONTENT_SCHEMA.md` or `docs/EXTENDING.md` when a schema or extension point changes.
- Treat the boot-time content validator as authoritative. Do not silently normalise or bypass invalid content in ways that hide authoring errors.
- Add newly deployed runtime files to `service-worker.js` when they must be available offline. Bump `CACHE_VERSION` when cached runtime behaviour or assets must be invalidated; do not leave stale app shells behind.
- Changes to persisted data must update the versioned migrations in `js/engine/storage.js` and remain compatible with existing saves or reject unsupported versions clearly.

## Public and Development Files

- The public GitHub Pages surface is `index.html`, `manifest.webmanifest`, `icons/`, `css/`, `js/`, `docs/`, `README.md`, and `service-worker.js`.
- `.github/copilot-instructions.md` and `.github/LESSONS_LEARNED.md` are shared development guidance and intentionally tracked. Other `.github/` files, `tests/`, `scripts/`, `audits/`, `00_projectDocs/`, `node_modules/`, Playwright output, `package.json`, `package-lock.json`, and local tooling configuration are development-only and must remain ignored. Treat `.gitignore` as the source of truth for every path's publication status.
- Never force-add ignored files. Before finishing, inspect `git status --short` and ensure only intended public runtime, documentation, or shared guidance files are candidates for publication.
- Keep `README.md` user-facing: gameplay, local serving, and customisation links only. Put implementation and development detail in agent guidance or the files under `docs/` instead.

## Validation

Use the smallest checks that cover the change, then broaden them for cross-system work. Local development dependencies may be installed with `npm install`, but do not commit dependency or tooling artifacts.

| Change scope | Relevant checks |
| --- | --- |
| JavaScript, architecture, or content | `npm run lint`, `npm run typecheck`, `npm run check:spec` |
| Combat, content balance, or campaign data | `npm test`, `npm run check:balance` |
| UI, CSS, HTML, or public assets | `npm run lint:css`, `npm run lint:html`, `npm run check:spec`, then `npm run test:e2e` for layout/device behaviour |
| Persistence or save migrations | `npm test` plus targeted migration coverage in the existing tests |
| Broad or release-level changes | `npm run check` |

Report unavailable tooling, baseline warnings, and failures accurately. Do not delete, skip, or weaken guards and tests merely to make a check green.

Before finishing a significant cross-file change, run the local **Foothold Audit** agent in `.github/agents/foothold-audit.agent.md` against the diff or a scoped file set. Do not consider the change ready while it reports a confirmed blocker.

## Language and Commits

- Use Australian English in player-facing text, documentation, reports, plans, release notes, and commit messages. Preserve official identifiers, filenames, APIs, and code symbols exactly.
- Commit each major, independently useful change after its relevant checks pass; do not wait for the user to request or approve a commit. Keep commits focused, preserve unrelated work, stage only files belonging to the completed change, and never force-add ignored files.
- Use a short, specific commit message and append:

  `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`
