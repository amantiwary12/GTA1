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

### On a phone or tablet

Open the same link and hold it sideways. The left thumb walks and steers, dragging anywhere else looks round, and the buttons change with what you are doing (⚙️ explains them). *Add to Home Screen* gives it an icon and the whole screen. The first loading takes a while; a phone with 6 GB of memory or more is best.

### Graphics

The menu's 🎨 row sets the level (Auto picks one for your device and keeps adjusting it). From Medium up you get soft shadows that blur with distance, darker corners where things meet, light shafts in the haze, glowing lamps and lanterns, and water that mirrors the world, with ripples and foam that follow the current. Low and Ultra Low switch all of that off for slower devices.

## Team play (online, up to 15 players)

One player makes a team and gets a 6-letter **team code**; friends join with it and you all play in the same world. You see each other as your own characters with name tags, coloured markers on both maps, arrows at the screen's edge and outlines through walls, can drive, fly and ride together (G rides in a teammate's car), and talk in **team chat** (Enter or T) or by **voice** (hold V, or 🎙️ on a phone; the key can be changed in Settings). Friendly fire is on at half damage.

Team play needs the small server in `server/` (Node 20.19+). It serves the game too, so everyone just opens its address:

```
cd server
npm install
copy .env.example .env      # then put your MongoDB connection string in MONGO_URL (optional)
npm start                   # http://localhost:8080/
```

- **Friends on the same Wi-Fi:** open `http://<this PC's IP>:8080/`.
- **Friends anywhere:** host the server online. With [Render](https://render.com): *New → Blueprint →* this repo (`render.yaml`), then set `MONGO_URL` under *Environment*. Share the address it gives you. This game's own server is <https://hilltop-factory.onrender.com> (free plan: the first visit after a quiet spell takes about a minute). The GitHub Pages copy uses it through `NET_DEFAULT` in the page; change that if you host your own.
- **MongoDB** (optional) keeps a running game and its chat, so it survives a server restart. When the game ends, or everybody leaves, the messages are deleted. Give the server its own database user that may only use `hilltop_game`. Without it everything lives in memory. On MongoDB Atlas, allow the server's IP under *Network Access*.
- Settings (`server/.env`): `TEAM_MAX` (players per team, default 15), `FRIENDLY_FIRE` (0 = off, 1 = full damage; default 0.5), `KEEP_DAYS`, `ALLOWED_ORIGINS`.
- Never commit `server/.env`: it's in `.gitignore`.

## The Great Goose Chase

40 silly clues spread over the whole map. Alone you solve them one by one; a team gets one open clue per living player and shares them all. Every solved clue is announced to the whole team, by voice too. **In a team nobody gets up again:** if you go down, you watch your teammates until the game ends. Spoilers: `HUNT-GUIDE.md`.

**Hold Q** (or the middle mouse button) for the weapon wheel. Everybody starts with a pistol. Every key can be changed under ⚙️ *Settings* (O); the *Guide* (F1) explains everything.

## Controls (main ones)

| Key | Action |
| --- | --- |
| W A S D | Move / drive |
| Shift | Run (M toggles always-run) |
| V | Hold to talk to your team |
| F | Get in or out, use, talk |
| G | Ride as passenger |
| C | Cockpit / in-cab view |
| L | Lights |
| H | Horn |
| 1–8, mouse | Weapons, aim and fire |
| Tab | Big map (click to set a waypoint) |
| J | Adventure journal |
| K | Call the police |
| Enter / T | Team chat (in a team) |
| V (hold) | Talk to your team |
| M | Always run on / off |
| Esc / P | Pause menu |

Also on foot: **C** switches on the body camera, **B** throws the drone (W flies it where you look, fire sets it off). **F** beside a ship at Meridian Port takes the helm. In a team, the team panel (👥) starts a deathmatch, everyone for themselves or blue against red.

**Eight rivers** run from the hills to every coast, with 23 road bridges over them and boats at their banks. The **Island Expressway**, three lanes each way, crosses the whole island on flyovers and bridges, with ramps to the ring highway, Maplewood and the Frontier Road. There are cars on every main road, and the police follow you everywhere: by car into the desert, on foot where no car can go.

The **Maplewood Bus Stand** (Downtown Maplewood; the phone's cab goes there) has ten buses that travel over the whole map: the towns, the cities, both big airports, the desert, the mountains and the Coast Road. **G** at an open bus door gets you on for $2, **G** again gets you off, and **F** at the driver's door takes the wheel.

**F** at a lift takes you to any floor you choose, in about 940 buildings: offices, hotel rooms, flats, restaurants, shops, gyms and airport lounges (houses have stairs). **F** in a city shop or café, without a gun out, buys something.

## Project layout

| Path | What it is |
| --- | --- |
| `factory3d.html` | The whole game |
| `index.html` | Redirects to `factory3d.html` (for GitHub Pages) |
| `assets/` | Player and NPC character models (`.glb`, plus `.glb.js` copies for `file://`) |
| `tools/` | Model packing, vehicle and aircraft sources, the adventure's clues and engine, and one folder per part of the game (graphics, water, cities, guns, voice, menus…), each with its own `install.mjs` that puts it into the page |
| `server/` | The online team server (team codes, chat, friendly fire; also serves the game) |
| `render.yaml` | Hosting the server on Render |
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
- Icons: [Material Design Icons](https://pictogrammers.com/library/mdi/) by Pictogrammers, Apache 2.0 (see `tools/ui/LICENSE.txt`).
- `assets/Soldier.glb`: from the three.js examples.
