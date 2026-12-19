# Developing SFU Simulator

[Back to the README](../README.md) · [Campus data and sources](../DATA.md) · [LAN walks](../FRIENDS.md) · [Cloudflare](online.md) · [Games](games.md)

The game uses Three.js and Vite. The [prepared assets](../public/) ship with the source, so you can build and test the game without downloading survey data or setting up API keys. Run the commands below from the repository root.

## Build and test

Use Node.js 22.19 or newer and npm. Install dependencies once, then start Vite.

```sh
npm ci
npm run dev
```

Run `npm run build` to produce two identical, self-contained files and a separate `dist-online/` directory for Cloudflare. Open `SFU-Simulator.html` locally or serve `dist/index.html` from a static host. If a file preview only shows the loading screen, open the HTML directly in a desktop browser with WebGL 2 enabled.

`npm test` builds a fresh copy and runs the [browser checks](../scripts/test.mjs). The test runner starts and stops its own local server. It uses Chrome if available. To install Chromium for Playwright, run `npx playwright install chromium`. If the machine has no usable GPU, try `SOFTWARE=1 npm test`.

To run a subset, build first and pass the check names to the runner.

```sh
npm run build
node scripts/test.mjs check-levels check-routes check-boards
```

## Multiplayer and game checks

- `npm run test:server` runs Node tests for room leasing, player state, moderation, collision checks, game rules and adaptive rendering.
- `npm run test:online` starts an isolated local Worker, tests session recovery, public and private play, passkeys, shared boards and moderation, and removes the temporary storage. `npm run test:performance` and `npm run test:load` use the same fixture. See [capacity and cost](online.md#capacity-and-cost).
- `npm run test:https` exercises passkey registration, secure host-only cookies, friend invitations and private WebSockets on a local HTTPS origin. The test browser accepts Wrangler’s self-signed certificate only in the loopback fixture.
- To check a second browser engine, install `npx playwright install webkit` and run `npm run test:webkit`. It simulates a phone viewport and checks both editions.
- `node scripts/test.mjs check-courses check-activities` runs the ten challenges, gestures, all bicycle racks, downhill braking, skateboards, timed shots and touch layouts. The route tests advance the actual movement simulation at a fixed time step. They check both the keyboard and touch stick on the AQ Speedrun.
- `npm run bake:games` captures the game cards from the Vite scene. `npm run bake:paths` also refreshes the server’s half-metre AQ obstacle grid from `public/walking.bin`. Regenerate that grid with `node scripts/arena.mjs` if you replace the path file separately.

## Package a build

After a successful build, run `python3 scripts/archive.py` to create two ZIP files.

| Archive | Contents |
| --- | --- |
| `SFU-Simulator-Source.zip` | Source, prepared assets, documentation, tests, and build scripts. Run `npm ci` after extracting. |
| `SFU-Simulator-Friends.zip` | Standalone game, local multiplayer host, and [hosting instructions](../FRIENDS.md). The host needs Node.js. |

## Compare room outlines

[Room-footprints.csv](../Room-footprints.csv) lists simulated seat counts and the overlap between each game floor plan and its published room boundary. This checks the transfer of a drawing into the game. It cannot establish current building dimensions or furniture placement. See [how the comparison works](../DATA.md#how-closely-do-the-room-outlines-match) for exceptions.

To repeat the comparison, install Requests and Shapely 2 in a Python 3 environment. The first script downloads the public SFU Room 2024 layer into `ref/`. The upstream data can change, so write the results to a separate file for review.

```sh
python3 -m pip install requests 'shapely>=2,<3'
python3 scripts/sfu.py
python3 scripts/compare-plans.py --output ref/comparison.csv
```

When updating the published measurements, rerun the comparison with `--output Room-footprints.csv` before rebuilding the room guide.

## Capture and asset generation

The following workflows use a running development server. Start it in one terminal and leave it running while you work in a second terminal. Disabling hot reload keeps the scene stable as scripts write files.

```sh
NO_HMR=1 npm run dev -- --port 5188 --strictPort
```

### Build the offline room guide

Download the room data with `python3 scripts/sfu.py` as described above if you haven't already. The capture script uses the same browser as the tests. The guide combines those views with the floor plans, source outlines, and measurements in `Room-footprints.csv`.

```sh
node scripts/guide-capture.mjs
python3 scripts/room-guide.py
node scripts/check-guide.mjs
```

Open `SFU-Rooms.html` and press **/** to search or tap **Find a room** on a phone. Press **Enter** to open a match and use the left and right arrows to browse. Bookmark the page to save the selected room.

Turn on **2024 outline** to compare boundaries. Hide **Furniture** to inspect the walls, or choose **Measure** and select two points for the distance in game metres. The guide works offline. Links to SFU reference photos and drawings require internet access.

### Record the campus tour

These scripts render a one-minute version of the 21-stop tour at 60 fps. The 36-second [README demo](https://github.com/aaf1007/sfusimulator#readme) is a separate edit. Recording requires Playwright, FFmpeg with libx264, NumPy, and SciPy.

```sh
node scripts/film.mjs --stills
node scripts/film.mjs
python3 scripts/score.py
node scripts/finish-film.mjs
```

The first command captures a still from each stop for review. The remaining commands render the silent tour at a fixed time step, synthesize the score and effects, and combine them in `SFU-Simulator-Tour.mp4`.

### Refresh the campus assets

| Change | Commands in order |
| --- | --- |
| Outdoor architecture | `npm run bake:paths` then `npm run bake:light` |
| Indoor circulation, furniture, or boards | `node scripts/wayfinding.mjs` then `node scripts/passage-views.mjs` |
| Procedural sky | `npm run bake:sky` |

The daylight and sky generators need a C++17 compiler. The indoor scripts refresh overhead signs, map diagrams, and views through glass. Run `npm test` after regenerating assets. The original survey preparation scripts require separate [source datasets](../DATA.md#geography).
