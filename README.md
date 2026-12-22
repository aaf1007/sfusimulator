# <img src="public/peak.svg" alt="" width="32" height="32"> SFU Simulator

Explore Simon Fraser University’s Burnaby campus in a 3D browser game built with Three.js. Walk from the reflecting pond to Convocation Mall, find a classroom by number, or fly over the Academic Quadrangle at sunset.

**[Play the public beta](https://sfusimulator.ca/)** · [Give feedback](https://sfusimulator.ca/feedback)

[Quick start](#quick-start) · [Controls](#controls) · [Campus games](docs/games.md) · [Online play](docs/online.md) · [LAN walks](FRIENDS.md) · [Campus data](DATA.md) · [Developer guide](docs/development.md)

![SFU Simulator poster showing an avatar in a red jacket beside the reflecting pond in the Academic Quadrangle](docs/images/sfu-simulator-poster.webp)

## Quick start

Use Node.js 22.19 or newer, npm, and a browser with WebGL 2 and hardware acceleration enabled. Clone this repository, then run these commands from its folder:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite and choose **Play**. Drag to look around and use **W A S D** to walk. Press **M** to search for a room or landmark, such as **Terry Fox Statue**. First-time players get a three-step tutorial for these controls on a keyboard, touch screen or controller. Skip it at any time or replay it from **Controls**.

For public or invite-only multiplayer, use `npm run online` and visit `http://localhost:8792/`. Vite starts the solo edition. [GitHub Actions](docs/online.md#automatic-deployment) tests pull requests and deploys the public beta when changes reach `main`.

On the hosted site, phones start with smaller textures in **Performance** mode. You can search the whole campus immediately. The game downloads interiors as you approach or select buildings. **Balanced** and **High** restore full-resolution textures. The [standalone HTML](docs/development.md#package-a-build) includes every building for offline play.

For a guided visit, choose **Campus tour** on the title screen. Use the arrow keys to move between 21 stops, press **Space** to pause, or choose **Walk here** to take over.

## Campus games

Pick **Campus games** from the title screen or press **I** while walking. Race from the bus loop to a lecture, hunt for raccoons, spot a mystery location on the map or jump across Convocation Mall as the floor turns to lava. All [ten campus challenges](docs/games.md) work offline and save personal bests on this device.

Borrow a bike at a rack, ride a skateboard, shoot hoops in a gym or start a snowball fight. In the online edition, open **Campus** to invite a nearby player to tag or hide-and-seek in the AQ garden.

| Pick a campus challenge | Meet a friend at the Reflecting Pond |
| :--- | :--- |
| ![Campus games menu showing ten challenges and free play](docs/images/campus-games.jpg) | ![A player waves to a friend beside the pond in the Academic Quadrangle](docs/images/campus-walk.jpg) |

## Try the demo route

1. Search for **AQ 3182**, one of 349 room entries on the map. Select the flag to follow a walking route and press **E** at the door, or press **Enter** in search to jump straight to the lecture theatre.
2. Press **J** and select a seat to see the stage from that spot. Compare the front and back rows, then choose **Sit here**.
3. Press **E** to stand up. Use **K** to write or draw on the board, then choose **Done**. Your marks stay in the current tab until you reload or close it.

| Find AQ 3182 on the floor plan | See the room from the back row |
| :--- | :--- |
| ![Campus map highlighting AQ 3182 and its 253 simulated seats](docs/images/aq-3182-map.jpg) | ![Seat picker with a back-row seat selected and a view of the projector screen](docs/images/aq-3182-seats.jpg) |

For a longer walk, start in **AQ 3149** and pin **BLU 10031**. Follow the dots through Saywell Hall and take the stairs to Blusson Hall. Teal arrows on the map connect adjoining floor plans.

To return through the door you came in, tap **Go outside** near the entrance. If another action appears there, or you're elsewhere in the building, choose **Go outside** from the game menu or press <kbd>X</kbd>.

At an elevator, press <kbd>E</kbd> or tap **Elevator** to see the floors it serves. The guide highlights **Destination** for a direct ride or **Change here** when you need a second elevator. Follow the guide to the next car after you step out. Inside a building, select **All floors** or press <kbd>Q</kbd> to switch wings or choose any floor.

At the Transportation Centre, search for **TC Elevator** or tap its map pin to choose the bus island (1000), the south corridor to West Mall and Central Parkade (2000), or the upper walk to Convocation Mall (3000). **Exit here** marks the stop where you continue on foot. **Central Parkade** takes you to the vehicle gate on Gaglardi Way.

For the SFU Bookstore and MBC Food Court, follow **Central Parkade Walk** past the parked cars and enter Maggie Benston Centre on Level 2000. Search **MBC 2000 entrance** to go straight to the doors. The entrance on Convocation Mall opens onto Level 3000.

## Controls

| Activity | Keyboard and mouse |
| --- | --- |
| Move | <kbd>W A S D</kbd> walk · Hold <kbd>Shift</kbd> to run · <kbd>Space</kbd> jump |
| Look around | Drag or use the arrow keys · Scroll to zoom in third person |
| Games | <kbd>I</kbd> challenges, rides, sports and gestures · <kbd>N</kbd> wave · <kbd>U</kbd> nearby chat online |
| Bicycle or skateboard | <kbd>W</kbd> accelerate · <kbd>A D</kbd> steer · <kbd>S</kbd> brake · Hold <kbd>S</kbd> from rest to reverse |
| Camera | <kbd>V</kbd> switch first and third person · <kbd>L</kbd> lock the pointer |
| Interact | <kbd>E</kbd> use a door, sit, stand, or follow a nearby prompt |
| Navigate | <kbd>M</kbd> map · <kbd>G</kbd> clear pin · <kbd>Q</kbd> choose floor · <kbd>X</kbd> exit building |
| Classroom | <kbd>J</kbd> choose a seat · <kbd>K</kbd> open the board |
| Fly outdoors | <kbd>F</kbd> fly or land · <kbd>Space</kbd> ascend · <kbd>Z</kbd> descend |
| Environment | <kbd>T</kbd> time of day · <kbd>Y</kbd> weather · <kbd>B</kbd> sound |
| Appearance | <kbd>C</kbd> customize character · <kbd>P</kbd> photo mode · <kbd>H</kbd> hide interface |
| Shortcuts | <kbd>R</kbd> return to pond · <kbd>?</kbd> controls · <kbd>Esc</kbd> pause or go back |

**Touch** · Move with the left stick, swipe to look, and pinch to zoom. Tap the minimap to search or open the upper-right menu for more actions.

**Controller** · Press **A** to play. Move and look with the sticks. Hold the right trigger to run. **A** jumps, **X** interacts, and **Y** switches views or lands you in flight. **Start** toggles the map and **B** closes menus.

## Play offline or with friends

```sh
npm run build
```

**Offline** · Open `SFU-Simulator.html` directly in a desktop browser. The build bundles the campus, maps, fonts, and sound into one file. You can copy it to another computer and play without a server or internet connection.

**Online** · Choose **Play online** to join a public campus, browse available servers or create a private party for up to eight players. Guests can play without registering. Use a passkey profile for friends, moderated nearby chat and editing opt-in classroom boards. When online play is full or paused, choose **Try again** or **Continue solo**. The hosted site also accepts optional feedback through **Give feedback** in the game menu or at `/feedback`. [Online guide](docs/online.md)

**LAN walk** · After building, run `npm run friends -- --lan` on one computer. Share the full invite link with up to seven friends on the same trusted network. Use **Meet** to find each other and **N** to wave. See the [hosting guide](FRIENDS.md) for setup and troubleshooting.

## How the campus is modeled

One world unit represents one metre. The model combines 177 building outlines, 91 indoor plans, and a rooftop terrace. The floor map and seat picker use the same chair positions, so you can preview the sightline from a seat before sitting down.

Some doors, stairs, furnishings, and connections are estimates. See the [coverage and source notes](DATA.md) and [room-by-room measurements](Room-footprints.csv) for what was modeled and how it was checked. For an actual visit, use [SFU’s campus maps](https://www.sfu.ca/fs/campus-maps.html).

**Found a mismatch?** Open the game menu and choose **Copy location**. Paste the result into a new issue in this repository with a screenshot and a description of what you expected to see.

## Development

Run `npm test` to build the game and run the browser checks. Use `npm run test:online` for an isolated local Cloudflare Worker, `npm run test:capacity` and `npm run test:feedback` for admission limits and the feedback form, and `npm run test:load` for 1,000 simulated connections with raised test limits. The [developer guide](docs/development.md) covers targeted tests, the offline room guide, recording the campus tour, and rebuilding navigation and lighting. The [launch plan](docs/launch.md) lists the release gates and a supervised student playtest.

---

SFU Simulator is an independent project unaffiliated with Simon Fraser University. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). See [software and font licences](public/licenses.txt) or open **Credits** in the game.
