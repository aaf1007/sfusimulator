# Walk together on Burnaby Mountain

This guide covers the local network edition. The [online edition](docs/online.md) supports public campuses, private parties across different networks, tag, hide-and-seek, friends, shared boards and proximity chat.

Open **SFU-Simulator.html** directly for the offline game. To share a walk with friends, one computer runs a small host. Each person needs a WebGL 2 browser. Only the host computer needs Node.js. The Friends download includes the built game and host. If you cloned the repository, run `npm ci` and `npm run build` first.

## Host a walk

1. Extract the Friends package or open the project folder on the host computer.
2. On a trusted home network, open a terminal in the extracted folder. With Node.js 22 or newer, run the following command.

   ```sh
   node scripts/friends.mjs --lan
   ```

3. The terminal prints a link. Open the **complete** link, including its `#walk=` ending, on this computer. Give the same link to the other players on your network. Choose **Join walk**. The **Shared walk** button also has a **Copy link** option.
4. Leave the terminal running while you play. Press **Control+C** to stop hosting. Each new session generates a different link.

For a same-computer walk in two browser windows, omit `--lan`. A link containing 127.0.0.1 works on the host computer only. With multiple active network adapters, choose the appropriate private IPv4 address using `--lan --address=192.168.1.20`, substituting the computer's local address. To request a particular port, add `--port=8080`. Some guest and campus Wi-Fi networks isolate devices. If that happens, try a trusted private network.

## Find each other

Use **W A S D** or the touch controls to walk. Use **M** to search the campus. Select the group button near the top of the screen to see each player's assigned name and location. **Meet** takes you near a player outdoors or onto their floor or into their room. Choose **Wave** there or press **N**. Try looking for **AQ 3182** and choosing different seats with **J**. Use **C** to change your outfit, **V** for first person and **X** to exit a building.

Press **I** for campus games, gestures and rides. Bicycles, skateboards and gestures are visible to others. Challenges and sports are local in this edition.

The walk supports eight players, including the host. Friends can see your avatar, virtual location, seat and movement. The host assigns names such as Maple and Cedar. The game sends no physical location, microphone, camera, board drawings or typed chat. Weather, lighting, ambient students, seat choices and classroom boards are local to each player. Players can overlap if they pick the same seat.

The host serves the game and exchanges pose updates over local HTTP. Use it only on a trusted private network. Keep the link within the group and avoid exposing this port to the public internet. The roster lives in memory. A player who stops sending updates disappears after roughly 12 seconds. To leave while keeping the game open, choose **Leave group**. To keep exploring without an active host, open the standalone file.

See **Credits** in the game for map, software and data acknowledgements. This is an independent project, unaffiliated with Simon Fraser University.
