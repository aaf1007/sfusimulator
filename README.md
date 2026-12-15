# SFU Simulator

Walk through Simon Fraser University on Burnaby Mountain, from the pond in the Academic Quadrangle to the back row of a lecture theatre.

## Run locally

With a current Node.js release and npm installed, run these commands in the project folder.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Choose **Play** and press **M** to search for **Terry Fox Statue**, **AQ 3182** or **Images Theatre**. Press **Enter** to jump there.

For an offline copy or to host a shared walk, run `npm run build` first. The repository includes the game assets. The standalone files, room guide and tour video are generated separately. See [Building from source](#building-from-source) for details.

## Play offline

Open **SFU-Simulator.html** in a current desktop browser with WebGL 2 and hardware acceleration. Chrome was used for testing. The entire game runs from the one file, including the terrain, maps, sky, sound and fonts. No account or server is needed. A file viewer that blocks JavaScript may show only the loading screen. Open the file directly in the browser.

Choose **Play** to start by the reflecting pond. Drag to look around, then use **W A S D** to walk. On a touch screen, move with the left stick and swipe to look. On a controller, use the two sticks to move and look. Use the settings button to try High graphics, switch on sound or reduce camera motion.

During play, click the minimap or press **M** to search for any room or landmark. Try **Terry Fox Statue** to visit the bronze in the AQ Garden. The upper-right menu (**Esc**) has camera controls and settings. Inside a building, it also shows the available floor, seat, board and exit actions. The keyboard tips fade after a few seconds. Nearby objects show one action at a time.

To flag something during a walkthrough, open the menu and choose **Copy location**. Paste that line alongside a screenshot and a description of what looks wrong. It records only the simulated place, floor, coordinates, camera mode and angles. If clipboard access is unavailable, copy the selected text from the field. Nothing is submitted automatically.

Choose **Campus tour** on the title screen for a guided view of 21 places. Use the arrows to move between stops, Space to pause and **Walk here** to enter the current location. Escape closes the tour. With reduced motion enabled, the tour starts paused.

For a **shared walk**, see [Walk together](FRIENDS.md). One computer with Node.js 22 or newer can host up to eight players on a trusted home network. Use **Meet** to jump to a friend’s location and **N** to wave. The standalone file stays offline.

## Room guide

Open **SFU-Rooms.html** to compare the in-game view and floor plan of any of the 349 room entries. Press **/** to search, **Enter** to open a match and the left or right arrow to browse results. On a phone, tap **Find a room**. The address ends with the selected floor and room code, so you can bookmark a room.

Switch on **2024 outline** for the source boundary, hide **Furniture** to inspect the walls, or choose **Measure** and tap two points or drag between them. Measurements are in game metres. Use the expand button for a larger view. The guide runs offline. Links to the original SFU photographs, drawings and reference pages need an internet connection.

## A first walk

1. Face the water. Look for the koi beneath the footbridge. Walk west to the concrete stairs overlooking Convocation Mall.
2. Press **M**, type **AQ 3182** and use the flag to pin the room. Follow the trail and press **E** at the indicated door. The map shows the in-game seat count and seating arrangement when you select a room. To skip the walk, search and press Enter.
3. Press **J** to see the seating plan. Choose a seat, then try the same room from the back row. Press **K** to draw on the board or type a line. **Done** applies your marks to the room. Drawings last until the tab is reloaded or closed.
4. Search for **Images Theatre**, **C9001**, **WMX 3520**, **CSIL 9700** or **SUB**. Try **Math West** for the glass-walled study area and **WMC 2820** for the [Statistics Workshop](https://www.sfu.ca/stat-actsci/undergraduate/current-students/workshop.html). Search **MATH 151**, **MATH 154** or **MACM 201** to visit the [AQ drop-in workshops](https://www.sfu.ca/math/undergraduate/current-students/workshops.html). Explore the social steps in the student union, a reading desk in the library or the running track at Terry Fox Field. For smaller teaching spaces, compare the corner windows in **AQ 5118**, the red chairs around the six-seat tables in **RCB 6125** and the horseshoe layout in **WMC 3253**.
5. Search for **AQ 3149**, enter the room and pin **BLU 10031**. Follow the dots to the Saywell connection. Press **E** at the glass doors, climb the long stair and keep going to Blusson. Teal arrows on floor maps open the adjoining plan. Try **RCB red**, **AQ 3000** or **Library floor 5** to view a whole floor.
6. Return outside, press **F** to fly, then **Space** to climb. Change the light with **T** and use **P** for a photo. Try golden hour over the mall or snow at twilight.

## Controls

| Action | Keyboard or mouse |
| --- | --- |
| Walk, run, jump | W A S D, hold Shift, Space |
| Look, adjust camera distance | Drag or arrow keys, scroll in third person |
| First or third person, lock mouse | V, L |
| Enter, sit, stand or use the nearest prompt | E |
| Campus map, remove pin | M, G |
| Floor selection, go outside | Q, X |
| Seat selection, classroom board | J, K |
| Fly or land outdoors, rise, descend | F, Space, Z |
| Time, weather, sound | T, Y, B |
| Customize, photo mode, hide the interface | C, P, H |
| Return to pond, controls, back or pause | R, ?, Esc |

Touch controls include pinch to zoom, the minimap and a nearby action button. Tap the menu in the upper right to reach the rest. On a controller, the right trigger runs, A jumps, X interacts and Y changes the view. Settings, appearance and visited destinations are stored locally when browser storage is available. The default experience is single-player.

## Scope

One world unit is a metre. The campus, room boundaries and floor plans are based on published spatial data. Some entrances and stairs are inferred. Furnishings and finishes come from a mix of photographs, diagrams and estimates. Interiors concentrate on public, student and teaching spaces. Entry may load a separate floor. See [the coverage and source notes](DATA.md) for dated references, gaps and the difference between the scale and the accuracy of a reconstruction. Use [SFU's maps](https://www.sfu.ca/fs/campus-maps.html) for actual visits.

## Building from source

The source package contains the game, production data, tests and build scripts. It excludes the ready-to-play HTML and raw research files. Use a recent version of Node.js with npm. Development and tests used Node 26 and Chrome on macOS.

```sh
npm ci
npm run dev -- --port 5188 --strictPort
```

For a standalone release, run `npm run build`. It produces `SFU-Simulator.html` and an identical `dist/index.html`. The runtime reads the prepared assets in `public`. No GIS tools, API keys or remote assets are required for a normal build.

`npm test` builds a fresh release and runs the browser checks. It starts and closes its own loopback server. Install a Playwright browser with `npx playwright install chromium` if Chrome is unavailable. For software rendering set `SOFTWARE=1`. To run specific checks, use a command such as `node scripts/test.mjs check-levels check-routes check-boards`.

## Checking room outlines

Open [Room-footprints.csv](Room-footprints.csv) to see each room's simulated seat count and the overlap of its plan with the published room boundary. [Scale, coverage and sources](DATA.md#how-closely-do-the-room-outlines-match) explains the four special cases and the limits of this comparison.

To repeat this optional check with Python 3, Requests and Shapely 2, run `python3 scripts/sfu.py` and then `python3 scripts/compare-plans.py --output ref/comparison.csv`. The first step downloads the SFU Room 2024 source layer. Its contents may change. The game runs offline without this step.

## Building the room guide

To rebuild the optional guide from source, leave the development server running on port 5188. In a second terminal, run the following from the project root. The first step requires Python 3 with Requests. Skip it if you already downloaded the room data in the previous section. The capture step uses the same browser as the game tests.

```sh
python3 scripts/sfu.py
node scripts/guide-capture.mjs
python3 scripts/room-guide.py
node scripts/check-guide.mjs
```

The guide uses the included Room-footprints.csv comparison. If you change the rooms or update the source layer, regenerate that file with `python3 scripts/compare-plans.py --output Room-footprints.csv` before building the guide.

## Recording the tour

The optional recording scripts use the running development server on port 5188. Run `node scripts/film.mjs --stills` for one frame per stop. Run `node scripts/film.mjs` for the one-minute silent film, `python3 scripts/score.py` to synthesize the score and sound effects and `node scripts/finish-film.mjs` to combine them as SFU-Simulator-Tour.mp4. These steps require Playwright, FFmpeg with libx264, NumPy and SciPy. The video uses a fixed time step at 60 fps and a different pace from the live tour.

## Updating geometry

Keep the dev server above running while regenerating the optional derived files. After changing outdoor architecture, run `npm run bake:paths` followed by `npm run bake:light`. The sky and daylight generators use C++17. After changing indoor circulation, room furniture or boards, run `node scripts/wayfinding.mjs` followed by `node scripts/passage-views.mjs` to refresh the overhead signs, map diagrams and glass views. Use `NO_HMR=1 npm run dev -- --port 5188 --strictPort` when preparing these assets to keep dynamic test imports in sync with the page. Rebuild and test before distributing a new file. The Python preparation scripts are a record of the survey processing steps and require separate source data. See [DATA.md](DATA.md).

An independent project. Simon Fraser University has no affiliation with this game. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Data and software acknowledgements are available under About in the game and in the source package.
