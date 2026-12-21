# Hilltop Factory – 3D Open World

An open-world sandbox game that runs in the browser, built with [Three.js](https://threejs.org/) (r0.160). Everything (HTML, CSS and JavaScript) is in one file, `factory3d.html`. There's no build step.

Walk, run and drive around a hilltop factory site, a village, three towns, a prison island, military bases, airports, caves with a secret lab, a river and the sea. Fly helicopters and jets, and play the adventure, **The Heart of Ember**.

## Play

**▶ Play online: https://amantiwary12.github.io/GTA1/**

Works in any desktop browser with WebGL (Chrome, Edge or Firefox). The first load downloads about 35 MB and takes up to a minute.

**Locally:** serve the folder over HTTP and open the page:

```
npx serve .
# or
python -m http.server 8000
# then open http://localhost:8000/factory3d.html
```

Double-clicking `factory3d.html` (`file://`) works too: the characters then load from the `.glb.js` files next to each `.glb`.

You need an internet connection: Three.js loads from jsDelivr.

## Controls (main ones)

| Key | Action |
| --- | --- |
| W A S D | Move / drive |
| Shift | Run (V toggles always-run) |
| F | Get in or out, use, talk |
| G | Ride as passenger |
| C | Cockpit / in-cab view |
| L | Lights |
| H | Horn |
| 1–8, mouse | Weapons, aim and fire |
| Tab | Big map (click to set a waypoint) |
| J | Adventure journal |
| K | Call the police |
| Esc / P | Pause menu |

## Project layout

| Path | What it is |
| --- | --- |
| `factory3d.html` | The whole game |
| `index.html` | Redirects to `factory3d.html` (for GitHub Pages) |
| `assets/` | Player and NPC character models (`.glb`, plus `.glb.js` copies for `file://`) |
| `tools/` | Model packing, vehicle and aircraft sources, the adventure's clues and engine |
| `test/` | Headless test that runs the page's script in Node |
| `ADVENTURE-GUIDE.md` | Every solution to the adventure (spoilers!) |
| `CLAUDE.md` | Detailed architecture notes |

## Tests

```
cd test
npm install
node run-test.mjs
```

A full run takes over 10 minutes. `node quest-only.mjs` checks only the adventure (about 2 minutes), and `node run-part.mjs "<section title>"` runs one section.

## Rebuilding assets

- `node tools/pack-models.mjs` after changing or adding a `.glb` (rebuilds the `.glb.js` copies).
- `node tools/make-far-people.mjs` (needs Python with Pillow) rebuilds `assets/people/npc/far.glb`; run `pack-models.mjs` after it.
- `node tools/quest/build.mjs` rebuilds the adventure block in the page and `ADVENTURE-GUIDE.md`.

## Credits

- Characters: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatars, MIT licence (see `assets/people/LICENSE.txt`).
- `assets/Soldier.glb`: from the three.js examples.
