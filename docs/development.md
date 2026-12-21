# Developing SFU Simulator

[Back to the README](../README.md) · [Campus data and sources](../DATA.md) · [LAN walks](../FRIENDS.md) · [Cloudflare](online.md) · [Games](games.md) · [Launch plan](launch.md)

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

## Campus loading and rendering

The development server and the Cloudflare build use the same compressed survey layers. A small directory keeps room names, outlines and entrances searchable at startup. Opening a floor plan, approaching an entrance or choosing a destination fetches the building’s interior. All floors linked by stairs travel together. Concurrent requests share one download. The offline HTML embeds the same compressed data and decodes each building as needed. The indoor geometry still uses the existing one-floor cache.

The Performance preset starts with smaller WebP ground, road and sky textures and a coarser horizontal daylight grid. Balanced and High use the original resolution. Changing to either setting in a Performance session fetches the missing full-resolution layers in the background. The standalone HTML keeps one full-resolution set to avoid duplicating files. Terrain heights are losslessly encoded on every setting.

The two 5360 × 3200 ground and street images shrink to 2680 × 1600. Both 3584 × 896 sky layers shrink to 2048 × 512. Counting four bytes per pixel and the decompressed daylight volume, those five layers take about 49 MB in Performance and 190 MB at full size. This estimate excludes mipmaps, driver allocations and the rest of the scene.

The first build after `npm ci` prepares image variants with Sharp and caches them under `node_modules/.cache/sfu-assets`. Edit the originals in `public/`. Use `?source=1` to inspect those layers directly. The geometry checks and capture scripts select the originals automatically. Only files with content hashes receive long-lived immutable caching in the hosted edition.

Distant buildings keep their shells while the renderer reduces the number of trim instances in each block. Trees switch from branches to simpler crowns and then to relit cutouts as the camera moves away or climbs. These changes affect drawing only. Reflections have a small extra border for camera turns, and a cached view is discarded if it no longer covers the visible surface. The shadow map refreshes immediately when the sun, shadow tile or graphics setting changes. A third-person turn around a fixed player can reuse the pond reflection for longer than a sidestep. The flags at Convocation Mall use one instanced mesh, with the same wind motion in the scene and its shadow pass.

- `npm run test:streaming` checks startup transfer budgets, repeat visits with a warm browser cache, map previews, cancelled trips, retry after a failed transfer, graphics upgrades, classroom challenges and the guided tour in the packaged game.
- `node scripts/test.mjs check-development check-render-budget check-reflection check-region` checks Vite downloads, visits all 349 rooms offline in the same session, counts rendering passes and compares pixels for reflections and regional geometry.

### Rendering measurements

The December 19, 2026 check compared the optimized game with `4ed3da9` on an Apple M3 Pro. Each row averages a 24-frame camera sweep at 920 × 588 using **Performance**. The game clock advances at 60 Hz so the number of frames between shadow and reflection updates stays repeatable. The test counts work submitted to Three.js across passes. See the [online tests](online.md#local-rendering-sample) for measured frame rates.

| View | Draw calls before | Draw calls after | Triangles before | Triangles after |
| --- | ---: | ---: | ---: | ---: |
| Reflecting Pond | 912 | 534 | 3,456,289 | 1,732,550 |
| Quadrangle | 646 | 537 | 2,008,505 | 1,514,552 |
| Convocation Mall | 446 | 340 | 1,230,052 | 917,840 |
| Campus flyover | 590 | 462 | 1,788,686 | 1,131,673 |
| Mountain | 957 | 700 | 1,975,672 | 1,307,197 |
| Forest | 94 | 91 | 530,697 | 385,975 |
| North campus | 248 | 233 | 860,113 | 645,452 |

The pond sweep used six reflected views and two shadow updates, down from 23 and four. In a separate 80-frame third-person turn at 30 Hz, the renderer refreshed the reflections 40 times at 704 × 396 and 44 times at 350 × 682. `check-render-budget` also compares the water to a fresh render and checks that a low flyover restores nearby leaves. The full offline file shrank from 12.38 MB to 9.77 MB.

## Multiplayer and game checks

- `npm run test:server` runs Node tests for survey data round trips, room leasing, admission limits, feedback validation and expiry, movement payloads, moderation, collision checks, game rules and adaptive rendering.
- `npm run test:online` starts an isolated local Worker, tests session recovery, public and private play, passkeys, shared boards, moderation and feedback, and removes the temporary storage. `npm run test:performance` and `npm run test:load` use the same fixture. See [capacity and cost](online.md#capacity-and-cost).
- `npm run test:capacity` limits its fixture to four players and two rooms and checks refused joins, explicit retries and the solo fallback on a touch phone. `npm run test:feedback` checks the `/feedback` page, the pause-menu form and the operator commands. Both are described under [verification](online.md#verification).
- `node scripts/test.mjs check-tutorial` covers the beginner tutorial. It checks skipping, replaying from **Controls**, steps completed in any order, a controller, touch input and the prompt's spacing on four phone viewports. `npm test` includes it.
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

Neither archive includes the repository's `.github/` folder, so the [deployment workflow](online.md#automatic-deployment) stays with the upstream repository. You can run the script again from an extracted Source archive after building.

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

### Record the launch trailer

Use Chrome or Playwright Chromium and FFmpeg with libx264 and AAC. After `npm ci` and `npm run build`, run the following from the project root.

```sh
node scripts/launch-media.mjs --proof
node scripts/launch-media.mjs
```

Inspect `ref/launch/work/proof.jpg` before the full capture. The second command records 36 seconds of gameplay at 1080p and 60 fps, adds an original score and writes the MP4 and six 2560 × 1440 screenshots to `ref/launch/media/`. The group scene uses three local browser sessions in a LAN walk. It doesn't join a public room.

Use `node scripts/launch-media.mjs --stills` for screenshots alone. If `ref/launch/work/game.mp4` is still available, `node scripts/launch-score.mjs` rebuilds the soundtrack and final video without recording again. Copy any files you want to keep before rerunning a capture.

### Record the campus tour

These scripts render a one-minute version of the 21-stop tour at 60 fps. The poster at the top of the [README](../README.md) is a separate still image. Recording requires Playwright, FFmpeg with libx264, NumPy, and SciPy.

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
