# AGENTS.md

Single-file Three.js app: everything lives in `factory3d.html` (one `<script type="module">`). No build, package manager, linter, or tests.

## Run / verify

- Serve over HTTP (ES modules fail on `file://`): `npx serve .` or `python -m http.server 8000`, then open `http://localhost:8000/factory3d.html`.
- Needs internet (Three.js r0.160.0 from jsDelivr) and `assets/Soldier.glb`.
- No automated tests. Verify by loading the page and checking the browser console.

## Gotchas

- `box`/`cyl` take **y = bottom**, not centre.
- `mergeStatic(root)` bakes all meshes under `root` into one mesh per material. Flag anything that must move with `dynamic(obj)` **before** merging, or it gets baked in.
- `terrainHeight(x, z)` is the single source of truth for ground height; sample it for anything placed off the flat pad (road strip, barriers, trees, vehicles via `groundY`).
- Deep architecture, camera/vehicle/walker rules, and conventions are documented in `CLAUDE.md` — read it before non-trivial changes.
