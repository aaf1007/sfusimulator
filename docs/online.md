# SFU Simulator online

The online build serves the game and its WebSocket endpoint on the same origin. Choosing **Play solo** does not open a chat or multiplayer connection. **Play online** opens public matchmaking, the server list, private parties and optional sign-in. Solo challenges, local best times and customization also work in the [standalone game](../FRIENDS.md).

## Play with friends

1. Choose **Play online** → **Create private party** → **Copy link**. Send the whole link privately. It works across networks. The room code stays in the URL fragment until a player explicitly joins.
2. On another device, open the link and choose **Join friends**. An invitation works for 24 hours from room creation. Each room holds eight players, including its creator. A full or expired party offers a way back to solo play.
3. Select the player count to open **Campus**. Pick a player and choose **Meet** to arrive nearby on their floor. Try AQ 3182 and sit in different seats. The tags above nearby players use their campus names. Ambient students have no tags.
4. Use **Leave** to stay in the game on your own. Leaving removes your avatar and clears the conversation on that device. Closing the last connection clears the shared drawings.

**Join public campus** assigns an available seat. The directory fills an existing room before opening another. **Servers** lists only public rooms, with occupancy and a manual refresh. A joining player can reserve space for 20 seconds. Only connected players count toward the public total. If another player takes the last seat, choose **Join next available**. A dropped socket retries the same room up to four times with increasing delays. Retries pause while the page is hidden. Walking remains available throughout. Use **Leave online campus** from the game menu to take a challenge solo without losing your progress.

A guest can explore, meet players, use gestures, race, play tag and view a shared board. To send text, share drawings or add friends, go to **Friends** and create a username with a device passkey. Use a current browser with passkey support on HTTPS or localhost. Sign-in requires the same domain and access to the saved passkey. There is no password reset or email recovery. Choose a pseudonym and keep the passkey available.

Add someone from the same campus. They accept in **Friends**. While in a private party, **Invite** makes a join button available to that friend for ten minutes, bounded by the party expiry. Use **Refresh** to check invitations. Removing a friend clears that relationship and its invitations. Anyone who already copied a party link can use it until the party expires. Create a new party to change the link.

### Shared activities

- **Chat** or **U** opens nearby text. A message reaches players in the same server and virtual room on the same floor within 18 metres. Outdoors, the same distance applies. Closing chat returns to the game. **Mute** hides a sender’s chat for this page session. **Block** hides both players from one another in the room, cancels a chase and removes the friendship. Manage blocks under **Friends**.
- For **Tag** or **Hide & seek**, both players stand on foot in the AQ garden, within 25 m. Select a player to invite them. A three-second countdown starts on acceptance. In tag, the runner gets four seconds before a 45-second chase. In hide-and-seek, the seeker waits 15 seconds and has a minute to find the hider. Stay inside the gold boundary. The server checks separation, height and garden obstacles. Leaving the arena, changing travel mode or disconnecting ends the round without a winner. Open the result for a rematch.
- In a classroom, choose **Campus** → **View shared board**. Open **Edit board** or press **K** to share a drawing. Sharing replaces the room’s current drawing. A stale edit is rejected if someone else has already shared changes. Leave the shared board or walk out of the classroom to restore your own drawing.
- **Campus games** contains the ten challenges, rides, gestures, basketball and snowballs. Players see each other’s rides and throws, while weather, challenge objects, scores, photos and records are personal. See the [game guide](games.md).

## Run locally

Install Node.js 22.19 or later, npm and Chrome or Playwright Chromium. From the repository root, run the following commands.

```sh
npm ci
npm run online
```

Open `http://localhost:8792/`. Use separate browser profiles for separate players. Two tabs sharing a session cookie represent the same identity. The second connection to a room replaces the first. Wrangler stores local data under `.wrangler/`. This development server listens on loopback. Keep it private. The [LAN host](../FRIENDS.md) uses a separate local protocol.

### Deploy a permanent site

Use a Cloudflare account with a workers.dev subdomain. The project uses SQLite-backed Durable Objects and does not require a billing upgrade. Check existing deployments before choosing the Worker name. The default in `wrangler.jsonc` is `sfu-simulator`. Keep the name and public hostname stable once people register passkeys.

```sh
npx wrangler login
npx wrangler whoami
npm run build
npx wrangler deploy --dry-run
npm run deploy
```

For unattended deployments, supply `CLOUDFLARE_ACCOUNT_ID` and an account-scoped `CLOUDFLARE_API_TOKEN` with Workers Scripts edit access through the environment. Do not add credentials to the repository. The deployment command builds `dist-online/`, uploads its assets and applies the Durable Object migrations. A generic static host can serve `dist/index.html` for offline-style play. The online assets alone require their Worker.

Before opening the site to the public, store a long, random operator secret using `npx wrangler secret put MODERATOR_KEY` and keep it in the operator’s password manager. Do not reuse an account or deployment token. The review endpoint denies every request when the operator secret is unset.

To check the release, set `CAMPUS_SITE` to your deployed HTTPS origin without a trailing slash, then run `node scripts/check-friends.mjs --online`. This opens a private party for two guests, limits the simulated phone's network speed, checks waving, seating and **Meet** in AQ 3182, then replaces a connection by opening the invite in a second tab. Both guests leave afterward. This check uses normal guest session storage and skips analytics. It never joins a public room.

Also try a phone on cellular and a laptop on Wi-Fi. Verify that **Meet** changes floors, leaving removes the avatar and reconnecting restores one player. Test a report and inspect the moderation queue before sharing the URL.

### Moderation

The server supplies sender names, filters contact details and abusive text, rejects markup, caps messages at 140 characters, and limits sends to one per 1.2 seconds. It suppresses repeats for ten seconds. Automated filters have false positives and miss some abuse. Freehand marks are visible only to people who opt into the board. Review reports regularly while the site is public.

Choose a player under **Campus**, select a reason and press **Report**. Reports can include up to four messages that the reporter received from that player in the preceding five minutes. An inappropriate-board report may include the drawing being viewed. The report does not include a walk history. Blocking is independent of reporting.

On a trusted machine set `CAMPUS_SITE` to the exact HTTPS origin and load `MODERATOR_KEY` into the terminal environment from the password manager. The operator commands use a bearer header and will not follow redirects. Keep the results private.

```sh
npm run moderate -- reports
npm run moderate -- board 12
npm run moderate -- suspend 12
npm run moderate -- restore 12
npm run moderate -- dismiss 12
npm run moderate -- metrics
```

The number is a report ID. Check the subject, time and evidence before acting. For a report with a drawing, `board 12` uses the game's drawing code and local Chrome or Playwright Chromium to render the marks on light and dark backgrounds. It prints the path to a private PNG in the system temporary directory. Delete that copy after review. Dismissing or expiring a server report cannot delete a local export. Suspending a profile disconnects it and prevents rejoining for seven days. Restore reverses the suspension. Dismiss permanently removes that report, so keep the report available if you may need to restore the profile. Guest identity is tied to a browser cookie. A new guest session can receive a different identity.

### Storage and diagnostics

| Information | Where it lives and when it expires |
| --- | --- |
| Preferences, outfits, visited places and personal bests | Browser local storage until the player clears site data. Photos leave the game only when saved by the player. |
| Room occupancy and game position | The directory holds short leases. Movement and games live in the active room’s memory. No coordinate history is recorded. |
| Chat and drawings | Each connected player has a short rolling message buffer. A room retains the latest drawing for up to 32 classrooms, for 15 minutes or until the room empties. Reports are the exception. |
| Session | A seven-day HTTP-only, same-site cookie. Production uses a secure host-only cookie. Guest records expire with the session unless suspended. |
| Profile and relationships | Persistent username, credential ID, public key, passkey counter, last sign-in, friends and blocks. The private key remains with the authenticator. |
| Reports | Reporter and subject identifiers, time, reason and limited evidence, removed after 14 days or on dismissal. |
| Activity counts | The Worker accepts only fixed event categories, including startup, play, connection recovery and browser errors. Counts are grouped by UTC day and kept for about 30 days. The event request omits cookies. No stack trace, URL, typed message or position is included. |

Several events can come from the same player. Repeated events can be combined in one browser batch. Do Not Track or Global Privacy Control disables event submission. The standalone file and LAN build have no telemetry. The Cloudflare rate limiters use the request IP as a transient key. The game does not store it in the profile or metrics tables.

### Capacity and cost

Static assets are served directly. Only `/api/*` is routed to the Worker first. Cloudflare documents [free static asset delivery](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) and [separate Worker request limits](https://developers.cloudflare.com/workers/platform/pricing/). A backend outage or quota error can prevent online play while the same page can still load and play solo.

The [Durable Objects free allowance](https://developers.cloudflare.com/durable-objects/platform/pricing/) includes 100,000 daily compute requests and 13,000 GB-seconds per day. Twenty incoming WebSocket messages count as one compute request for billing. Connections, directory calls and alarms also consume requests. SQLite has separate daily allowances of five million rows read and 100,000 rows written. For example, refreshing a seat lease updates storage, while individual movement packets stay in memory. The room uses an active socket timer, so duration runs while a room is occupied. The Worker has separate per-IP limits of 120 sign-in or join attempts and 240 other API requests per ten seconds. Many people using one campus Wi-Fi address can share those limits. Daily limits and account usage are shared with other workloads.

At 1,000 continuously moving players sending ten messages per second, movement alone uses roughly 500 compute requests per second. At that rate, even a fresh daily request allowance covers at most 200 seconds. Public rooms pack players into groups of eight to reduce the number of active objects. The client sends straight-line walking updates at most about three times per second and sends faster updates during turns and chases. A stationary player or someone waiting alone sends an update about every 5.5 seconds. The first peer to arrive gets a fresh position immediately. These savings depend on actual play.

For a five-minute session with 1,000 online players averaging three updates a second, movement alone would consume about 45,000 requests. With everyone grouped in 125 full rooms, the rooms would run for a combined 37,500 seconds. At 128 MB per room that uses roughly 4,800 GB-seconds. The same players split across 500 private pairs would consume four times that duration and exceed the free daily allowance. These estimates exclude the directory, sign-ins, storage, joins and other activity.

For a public launch, keep solo play available and check account usage before sharing the URL and during the initial rush. Players who stay solo use static assets and a few anonymous event requests unless they opt out. A thousand visits can fit very different patterns of play. The application never enables a paid plan.

### Verification

All the following test commands own their Worker, create isolated temporary SQLite storage on loopback and shut it down when finished. The load tool refuses a public destination.

| Command | What it checks |
| --- | --- |
| `npm run test:online` | Real Worker requests and WebSockets, moderation, two isolated browsers, virtual passkeys, private and public rooms, friends, boards, games, reconnect and solo fallback. |
| `node scripts/test-online.mjs --invite` | Runs the private guest deployment check against an isolated local Worker after `npm run build`. |
| `npm run test:https` | Secure host-only cookies, WSS, virtual passkeys, friend invitations and moderated classroom activity over Wrangler’s local TLS endpoint. |
| `npm run test:webkit` | WebKit with a phone viewport, the standalone file, private rooms, Meet, leaving and classroom search. Install the browser with `npx playwright install webkit`. |
| `npm run test:load` | Ramps 1,000 separate sessions in groups of ten, checks 125 eight-player rooms, then sends 200,000 movement packets at 10 Hz for 20 seconds. Drops one socket in each of 100 rooms and checks that all of them can reclaim their seats. Set `CAMPUS_LOAD_SECONDS=120` to repeat the two-minute movement test below. Saves local measurements in `ref/load-1000.json`. |
| `npm run test:performance` | Samples the rendered frames of an eight-player room on a phone-sized touch viewport and a CPU-throttled laptop viewport. Saves `ref/performance.json`. |

### Local test results

On December 18, 2026, a local Wrangler run filled 125 rooms with 1,000 independent WebSocket clients. The 95th percentile join took 72 ms over loopback. All sockets stayed connected for 120 seconds of movement at 10 Hz, sending 1,200,000 updates. The median client received 1,164 room snapshots and the minimum was 1,156. After the movement test, 100 sockets were deliberately closed and all 100 reclaimed their seats with their original identities. The 95th percentile rejoin took 549 ms. The final directory count was 1,000.

In a separate Chrome run, a guest with one other player in the room sent four position updates in 22 seconds while idle. Holding **W** in Convocation Mall sent 36 updates over 12.5 seconds of walking (36 metres). Holding **W** and the right arrow together sent 171 updates over 20 seconds of continuous turning. These counts came from outgoing WebSocket frames in the packaged game. The load test deliberately sends faster updates than ordinary walking.

### Local rendering sample

On an Apple M3 Pro, Chrome rendered 60 fps in a 390 × 844 touch viewport at device scale 3, and 46.8 fps at 1366 × 768 with 4× CPU throttling. The 95th percentile frame intervals were 17 ms and 33 ms respectively. Both used the Performance setting and had seven other players in the room. The test turns the camera for 9.5 seconds and counts frames drawn on the WebGL canvas.

The load test checks the server with simulated players. The rendering sample uses one browser and seven simulated peers. Neither test measures internet latency, real phone temperature, the capacity of an account or a published site.
