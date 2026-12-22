# SFU Simulator online

The online build serves the game and its WebSocket endpoint on the same origin. Choosing **Play solo** does not open a chat or multiplayer connection. **Play online** opens public matchmaking, the server list, private parties and optional sign-in. Solo challenges, local best times and customization also work in the [standalone game](../FRIENDS.md).

## Play with friends

1. Choose **Play online** → **Create private party** → **Copy link**. Send the whole link privately. It works across networks. The room code stays in the URL fragment until a player explicitly joins.
2. On another device, open the link and choose **Join friends**. An invitation works for 24 hours from room creation. Each room holds eight players, including its creator. A full party offers **Try again** and **Continue solo**. An expired invitation offers a way back to solo play.
3. Select the player count to open **Campus**. Pick a player and choose **Meet** to arrive nearby on their floor. Try AQ 3182 and sit in different seats. The tags above nearby players use their campus names. Ambient students have no tags.
4. Use **Leave** to stay in the game on your own. Leaving removes your avatar and clears the conversation on that device. Closing the last connection clears the shared drawings.

**Join public campus** assigns an available seat. The directory fills an existing room before opening another. **Servers** lists only public rooms, with occupancy and a manual refresh. A joining player can reserve space for 20 seconds. Only connected players count toward the public total. If the room is full or the site reaches its [capacity limits](#capacity-limits), the game explains why and offers **Continue solo**, **Try again** or **Other options**. It never repeats a refused join on its own, and **Try again** keeps a pasted invitation. A dropped socket retries the same room up to four times with increasing delays. Retries pause while the page is hidden. If the site refuses a reconnect because it is full, you stay solo until you try again. Walking remains available throughout. Use **Leave online campus** from the game menu to take a challenge solo without losing your progress.

A guest can explore, meet players, use gestures, race, play tag and view a shared board. To send text, share drawings or add friends, go to **Friends** and create a username with a device passkey. Use a current browser with passkey support on HTTPS or localhost. Sign-in requires the same domain and access to the saved passkey. There is no password reset or email recovery. Choose a pseudonym and keep the passkey available.

Add someone from the same campus. They accept in **Friends**. While in a private party, **Invite** makes a join button available to that friend for ten minutes, bounded by the party expiry. Use **Refresh** to check invitations. Removing a friend clears that relationship and its invitations. Anyone who already copied a party link can use it until the party expires. Create a new party to change the link.

### Shared activities

- **Chat** or **U** opens nearby text. A message reaches players in the same server and virtual room on the same floor within 18 metres. Outdoors, the same distance applies. Closing chat returns to the game. **Mute** hides a sender’s chat for this page session. **Block** hides both players from one another in the room, cancels a chase and removes the friendship. Manage blocks under **Friends**.
- For **Tag** or **Hide & seek**, both players stand on foot in the AQ garden, within 25 m. Select a player to invite them. You can have one pending challenge at a time. Tap **Waiting for…** to withdraw it. The other player can accept or decline within 15 seconds. Each reply applies only to that invitation. An old End round button cannot cancel a rematch. If an older copy of the game asks you to reload, refresh the page and ask for a new invitation. A three-second countdown starts on acceptance. In tag, the runner gets four seconds before a 45-second chase. In hide-and-seek, the seeker waits 15 seconds and has a minute to find the hider. During the countdown and head start, the seeker can see the hider’s name in Campus, but their position and throws stay hidden. If you fast travel, meet someone or start a ride before the countdown arrives, the invitation is cancelled. Stay inside the gold boundary. You can still browse the map and pin a route. To sit, travel, reset or fly, open the match banner and select **End round** first. The server checks separation, height and garden obstacles. Leaving the arena, changing travel mode or disconnecting ends the round without a winner. Open the result for a rematch.
- In a classroom, choose **Campus** → **View shared board**. Open **Edit board** or press **K** to share a drawing. Sharing replaces the room’s current drawing. If someone shares first, the editor previews your new marks on top of the latest drawing. The preview keeps the latest screen position. Undo and Clear carry over when the original marks are still in place. They leave any newer additions alone. Review the result and press **Share** again to send it. Rejected drawings stay open for correction. Closing the editor discards unsent changes. If either player blocks the other, the shared drawing disappears for that viewer and their personal board returns. This also closes any open copy in the shared editor. Other classmates keep their access. Leave the shared board or walk out of the classroom to restore your own drawing.
- **Campus games** contains the ten challenges, rides, gestures, basketball and snowballs. Players see each other’s rides and throws, while weather, challenge objects, scores, photos and records are personal. See the [game guide](games.md).

## Run locally

Install Node.js 22.19 or later, npm and Chrome or Playwright Chromium. From the repository root, run the following commands.

```sh
npm ci
npm run online
```

Open `http://localhost:8792/`. Use separate browser profiles for separate players. Two tabs sharing a session cookie represent the same identity. The second connection to a room replaces the first. Wrangler stores local data under `.wrangler/`. This development server listens on loopback. Keep it private. The [LAN host](../FRIENDS.md) uses a separate local protocol.

### Automatic deployment

The GitHub Actions deployment workflow, `.github/workflows/deploy.yml` in the repository, checks pull requests targeting `main` without access to the production credentials. It installs the locked dependencies, runs the server tests, builds both editions, checks a temporary local Worker and runs a Wrangler dry run. The downloadable packages leave this workflow out.

Each push to `main` in the upstream repository named in the workflow, including a merge, repeats those checks on the actual commit. Deployments run one at a time. Before publishing, the job checks that the commit is still the tip of `main`. It uploads the tested build to the existing `sfu-simulator` Worker and records the commit SHA in Cloudflare. It then checks that the game and feedback page serve the expected HTML and JavaScript and that the public room directory works.

If a run fails before upload, the existing site stays live. A failed check **after** upload can mean the new version is already serving players. Inspect the Actions log and Cloudflare deployment history. Retry a transient failure on the current commit, or revert the faulty change on `main` to publish a fix. A code revert does not restore previous Durable Object data.

The GitHub `production` environment allows only the `main` branch. The publish step uses two environment secrets, `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. To rotate the token, open Cloudflare **Manage account → Account API tokens**, create a [token for specified Workers](https://developers.cloudflare.com/changelog/post/2026-09-15-granular-worker-permissions/), select only `sfu-simulator` and grant **Editor**. Replace the token under GitHub **Settings → Environments → production**. Verify a deployment before revoking the previous token. Keep `MODERATOR_KEY` in Cloudflare. The workflow does not need that key.

### Production domain

[sfusimulator.ca](https://sfusimulator.ca/) is the public address. The domain is attached to the existing `sfu-simulator` Worker in Cloudflare. The HTTP and `www` addresses redirect to the HTTPS root domain and preserve the path and query string. The [feedback form](https://sfusimulator.ca/feedback) works even on devices that cannot load the game.

Players with a passkey or saved progress on the Worker's original workers.dev address can keep using that address. Both addresses reach the same rooms. The game uses the hostname for passkeys, and the browser keeps cookies and local progress separate. Share one consistent address for new invitations.

### Set up another hostname

1. Choose an unused hostname on an active domain in the same Cloudflare account. Check for existing DNS records first. Avoid replacing a site that already uses that hostname.
2. Open **Workers & Pages → sfu-simulator → Domains → Add Domain**. Select the zone, leave the subdomain empty for the root domain and choose **Production**. Some dashboards show this under **Settings → Domains & Routes**. [Cloudflare configures DNS and HTTPS](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/). Keep the existing Worker name and leave the workers.dev address enabled.
3. In the zone, choose **Speed → Real user monitoring → Disable completely**. Cloudflare's optional analytics script conflicts with the game's same-origin script policy. The release check requests HTML as a browser would and compares it with the build to catch injected scripts.
4. On the new address, check solo play, a private party and `/feedback`. Update the public links, QR codes and the workflow's `CAMPUS_SITE` once the new address works. Managing the domain in the dashboard keeps DNS permissions out of GitHub.

### First deployment or manual recovery

Use a Cloudflare account with a workers.dev subdomain. The project uses SQLite-backed Durable Objects and does not require a billing upgrade. Check existing deployments before choosing the Worker name. The default in `wrangler.jsonc` is `sfu-simulator`. Keep the name and public hostname stable once people register passkeys.

```sh
npx wrangler login
npx wrangler whoami
npm run build
npx wrangler deploy --dry-run
npm run deploy
```

For unattended deployments, supply `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` through the environment. Scope a short-lived token to the target account. Cloudflare requires [Workers product-level Admin](https://developers.cloudflare.com/workers/authorization/workers/) to create a new Worker. To update this existing workers.dev deployment, select **Editor** for just that Worker. Revoke a temporary deployment token after verification. Keep credentials out of the repository.

The deployment command builds `dist-online/`, uploads its assets and applies the Durable Object migrations. A generic static host can serve `dist/index.html` for offline-style play. The online assets alone require their Worker.

Before opening the site to the public, store a long, random operator secret using `npx wrangler secret put MODERATOR_KEY` and keep it in the operator’s password manager. Do not reuse an account or deployment token. The review endpoint denies every request when the operator secret is unset.

To check the release, set `CAMPUS_SITE` to your deployed HTTPS origin without a trailing slash, then run `node scripts/check-friends.mjs --online`. This opens a private party for two guests, limits the simulated phone's network speed, checks waving, seating and **Meet** in AQ 3182, then replaces a connection by opening the invite in a second tab. Both guests leave afterward. This check uses normal guest session storage and skips analytics. It never joins a public room.

Also try a phone on cellular and a laptop on Wi-Fi. Verify that **Meet** changes floors, leaving removes the avatar and reconnecting restores one player. Test a report and inspect the moderation queue before sharing the URL. The [launch plan](launch.md) lists the release gates and a supervised playtest with students.

### Moderation

The server supplies sender names, filters contact details and abusive text, rejects markup, caps messages at 140 characters, and limits sends to one per 1.2 seconds. It suppresses repeats for ten seconds. The room keeps this limit through reconnects, even if a busy chat has pushed the original message out of the report history. The limit ends when the room closes. Automated filters have false positives and miss some abuse. Freehand marks are visible only to people who opt into the board. Review reports regularly while the site is public.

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

### Feedback

The hosted edition has a short feedback form. Players choose **Give feedback** in the game menu, opened with **Esc** or the upper-right menu button on a touch screen, or visit `/feedback`, a lightweight page that loads no 3D scene. If the game can't start WebGL, the loading screen links to the same page with **Report a loading problem**. The standalone file and LAN walks have no feedback form.

A response is a required rating from 1 to 5, plus an optional topic, device type and note of up to 280 characters. The server rejects any other field. It also rejects notes containing links, email addresses, numbers of seven or more digits or markup. The form sends no cookie and the Worker ignores sessions for this route, so each stored response holds only an ID, the time received and the volunteered fields. No account, IP address, room, browser details, URL or position is attached. Each IP address can send 30 responses a minute, and the site accepts 1,500 a day (UTC). A failed send keeps the draft on screen for another try.

```sh
npm run moderate -- feedback
npm run moderate -- feedback 220
npm run moderate -- remove-feedback 215
```

`feedback` prints the newest 100 responses and a `nextBefore` value. Pass that number to read the next page. `null` means there are no older responses. `remove-feedback` deletes one response by ID, such as a note that names someone. Other responses are deleted about 14 days after they arrive.

### Storage and diagnostics

| Information | Where it lives and when it expires |
| --- | --- |
| Preferences, outfits, visited places and personal bests | Browser local storage until the player clears site data. Photos leave the game only when saved by the player. |
| Room occupancy and game position | The directory holds short leases. Movement and games live in the active room’s memory. No coordinate history is recorded. |
| Chat and drawings | The room keeps each connected player's last 24 messages from other players as report evidence. Replacing a live connection keeps recent evidence without replaying chat. Leaving clears that player's buffer. A room retains the latest drawing for up to 32 classrooms, for 15 minutes or until the room empties. Reports are the exception. |
| Session | A seven-day HTTP-only, same-site cookie. Production uses a secure host-only cookie. Guest records expire with the session unless suspended. A join refused for capacity creates no guest record. |
| Profile and relationships | Persistent username, credential ID, public key, passkey counter, last sign-in, friends and blocks. The private key remains with the authenticator. |
| Reports | Reporter and subject identifiers, time, reason and limited evidence, removed after 14 days or on dismissal. |
| Feedback | Rating, optional topic, device type and note, with the time received. No session or player identifier. Removed after about 14 days or with `remove-feedback`. A count of the current UTC day’s responses enforces the daily limit and is cleared the next day. |
| Activity counts | The Worker accepts only fixed event categories, including startup, play, connection recovery and browser errors. Counts are grouped by UTC day and kept for about 30 days. The event request omits cookies. No stack trace, URL, typed message or position is included. |

Several events can come from the same player. Repeated events can be combined in one browser batch. Do Not Track or Global Privacy Control disables event submission. The standalone file and LAN build have no telemetry. The Cloudflare rate limiters use the request IP as a transient key. The game does not store it in the profile or metrics tables.

### Capacity limits

Two Worker variables in `wrangler.jsonc` limit online play. Both count seats rather than people. Public and private rooms share the budget, a player who is still connecting holds a seat, and one player in two rooms uses two seats.

| Variable | Default | What it limits |
| --- | ---: | --- |
| `MAX_ONLINE_PLAYERS` | 128 | Seats across all rooms, up to 2,048 |
| `MAX_ACTIVE_ROOMS` | 32 | Rooms with at least one seat, up to 256 |

An empty party link holds no room, but reopening it needs a free room. Setting either value to `"0"` pauses new joins. A missing, blank, misspelt, fractional or out-of-range value also pauses them, so a typo can't silently remove a limit. Players who already hold a seat keep it while joins are paused and can reconnect to it.

A refused join shows one of these messages with **Continue solo**, **Try again** and **Other options**. The visitor receives no guest session.

| Situation | Message |
| --- | --- |
| Joins paused | Online joins are paused. You can still explore solo. |
| Every seat taken | Online play is full. You can still explore solo. |
| Every room in use | All campuses are in use. Try an open room or explore solo. |
| Chosen room full | Campus full. Try another campus or play solo. |
| Join rate limit reached | Too many players are joining. Try again shortly or explore solo. |

To change a limit, edit `wrangler.jsonc` and merge the change into `main`. Wait for the deployment to finish. A [code update](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/#code-updates) can restart active rooms, so connected players may need to reconnect. Then check the result.

```sh
npm run moderate -- capacity
```

The command prints connected `players`, `joining` reservations, active `rooms`, both limits and whether new joins are `paused`. A player whose connection drops abruptly can stay counted for up to about 90 seconds.

### Capacity and cost

Static assets are served directly. Only `/api/*` is routed to the Worker first. Cloudflare documents [free static asset delivery](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) and [separate Worker request limits](https://developers.cloudflare.com/workers/platform/pricing/). A backend outage or quota error can prevent online play while the same page can still load and play solo.

The [Durable Objects free allowance](https://developers.cloudflare.com/durable-objects/platform/pricing/) includes 100,000 daily compute requests and 13,000 GB-seconds per day. Twenty incoming WebSocket messages count as one compute request for billing. Connections, directory calls and alarms also consume requests. SQLite has separate daily allowances of five million rows read and 100,000 rows written. For example, refreshing a seat lease updates storage, while individual movement packets stay in memory. The room uses an active socket timer, so duration runs while a room is occupied. The Worker has separate per-IP limits of 120 sign-in or join attempts and 240 other API requests per ten seconds, plus 30 feedback responses a minute. Many people using one campus Wi-Fi address can share those limits. Daily limits and account usage are shared with other workloads.

At 1,000 continuously moving players sending ten messages per second, movement alone uses roughly 500 compute requests per second. At that rate, even a fresh daily request allowance covers at most 200 seconds. Public rooms pack players into groups of eight to reduce the number of active objects. The client sends straight-line walking updates at most about three times per second and sends faster updates during turns and chases. Outside a chase, a stationary player or someone waiting alone sends a position about every eight seconds. Changes of room and the arrival of the first peer prompt a fresh position. These savings depend on actual play.

The browser sends a complete position and outfit in a compact array. The room validates the fields and returns updates only for players who changed. When just the motion changed, it omits the unchanged outfit, location labels and gestures. A reconnect, a new occupant in the same slot or the end of a hiding period starts with a complete update. An eight-bit mask tells each browser which players remain visible. Older tabs can continue using full snapshots. The LAN host uses the same format and resends a complete snapshot after a missed reply.

Smaller messages reduce bandwidth. Only reducing the number of incoming messages saves compute requests under the WebSocket billing rule above. In `tests/pose-stream.test.mjs`, eight players sent an initial position and then moved for 100 ticks at 10 Hz. The combined position and room update payloads fell from 1,431,680 to 338,048 bytes (76% less). With just one of the eight moving, they fell from 1,267,418 to 51,786 bytes (96% less). These counts exclude control messages and transport overhead.

For a five-minute session with 1,000 online players averaging three updates a second, movement alone would consume about 45,000 requests. With everyone grouped in 125 full rooms, the rooms would run for a combined 37,500 seconds. At 128 MB per room that uses roughly 4,800 GB-seconds. The same players split across 500 private pairs would consume four times that duration and exceed the free daily allowance. These estimates exclude the directory, sign-ins, storage, joins and other activity.

The default [capacity limits](#capacity-limits) admit far fewer players. Daily usage still accumulates across sessions. By the same method, 32 occupied rooms would use the daily 13,000 GB-seconds in under an hour. At three updates a second, 128 players would use the daily 100,000 requests in about 90 minutes.

For a public launch, keep solo play available and check account usage before sharing the URL and during the initial rush. Players who stay solo use static assets and a few anonymous event requests unless they opt out. A thousand visits can fit very different patterns of play. The application never enables a paid plan. The [launch plan](launch.md#if-a-post-draws-a-crowd) lists the steps for a rush.

### Verification

All the following test commands own their Worker, create isolated temporary SQLite storage on loopback and shut it down when finished. The load tool refuses a public destination.

| Command | What it checks |
| --- | --- |
| `node scripts/test-online.mjs --smoke` | After `npm run build`, checks the game and feedback entry scripts against the build and reads the room directory on an isolated local Worker. No browser download is required. |
| `npm run test:online` | Real Worker requests and WebSockets, moderation, two isolated browsers, virtual passkeys, private and public rooms, friends, boards, games, reconnect, feedback and solo fallback. |
| `npm run test:capacity` | Limits the fixture to four players and two rooms. Races public and private joins for the last seats, then checks that refused visitors get no guest session and that a player can replace their own connection at capacity. On a touch phone, checks **Try again** and **Continue solo**, that nothing retries on its own and that a pasted invitation survives a rate-limited retry. |
| `npm run test:feedback` | Opens `/feedback` on a phone-sized page. Checks that it loads no 3D assets, keeps the draft after a failed send, sends no cookie and stores only the volunteered fields. Also checks origin and validation errors, operator listing and removal, **Give feedback** in the pause menu and **Report a loading problem** without WebGL. |
| `node scripts/test-online.mjs --invite` | Runs the private guest deployment check against an isolated local Worker after `npm run build`. |
| `npm run test:https` | Secure host-only cookies, WSS, virtual passkeys, friend invitations and moderated classroom activity over Wrangler’s local TLS endpoint. |
| `npm run test:webkit` | WebKit with a phone viewport, the standalone file, private rooms, Meet, leaving and classroom search. Install the browser with `npx playwright install webkit`. |
| `npm run test:load` | Raises the fixture’s limits to 1,000 players and 125 rooms. Ramps 1,000 separate sessions in groups of ten, checks 125 eight-player rooms, then sends 200,000 movement packets at 10 Hz for 20 seconds. Drops one socket in each of 100 rooms and checks that all of them can reclaim their seats. Set `CAMPUS_LOAD_SECONDS=120` to repeat the two-minute movement test below. Saves local measurements in `ref/load-1000.json`. |
| `npm run test:streaming` | Checks the initial asset budget on desktop and touch devices, on-demand building interiors, retries, graphics upgrades, a classroom challenge and the tour. |
| `npm run test:performance` | Measures cold startup under an emulated 12 Mbps connection with 80 ms of latency. Then removes network throttling and samples rendered frames in an eight-player room on a phone-sized touch viewport and a CPU-throttled laptop viewport. Saves `ref/performance.json`. |

### Local test results

On December 19, 2026, a local Wrangler run filled 125 rooms with 1,000 independent WebSocket clients. The 95th percentile join took 77 ms over loopback. All clients stayed connected through 120 seconds of movement at 10 Hz. They sent 1,200,000 position updates (92.9 MB) and received 419.7 MB of room updates. These figures exclude WebSocket headers and control messages. The median client received 1,159 updates and the minimum was 1,152.

After the movement test, 100 sockets were deliberately closed in different rooms. All 100 rejoined their rooms with their original identities. The 95th percentile rejoin took 603 ms. The final directory count was 1,000. A deployed site admits far fewer players under its default [capacity limits](#capacity-limits).

In a separate Chrome run with one stationary guest in the room, the packaged game sent two updates in 22 seconds while idle. Holding **W** in Convocation Mall sent 35 updates over 12.5 seconds of walking (35 metres). Holding **W** and the right arrow together sent 166 updates over 20 seconds of continuous turning (58 metres).

| Action | Previous uploads | Optimized uploads | Previous payload | Optimized payload |
| --- | ---: | ---: | ---: | ---: |
| Idle | 4 | 2 | 780 B | 148 B |
| Walking | 34 | 35 | 7,056 B | 3,029 B |
| Walking and turning | 167 | 166 | 36,739 B | 16,429 B |

The table counts outgoing position messages and their payloads only. We kept the higher update frequency for turns and cut how many bytes each message carries. The server sent no movement frames back while the other guest stood still. A separate heartbeat keeps the connection alive.

### Local rendering sample

These are the medians of three paired Chrome runs on an Apple M3 Pro on December 19, 2026. The baseline is commit `4ed3da9`. Each startup used a fresh browser context at 12 Mbps with 80 ms of emulated latency. Bytes include the document and encoded resources loaded by the time the game was ready, excluding API calls. The initial quality setting was Performance on touch and Balanced on desktop. In a separate return visit using the same browser cache, both profiles reused all 22 startup files under `/assets/` without fetching them again. The HTML document and API calls are separate.

| Test | Before | After |
| --- | ---: | ---: |
| Phone startup data | 6.76 MB | 3.70 MB |
| Phone time to ready | 6.28 s | 3.93 s |
| Laptop startup data | 6.76 MB | 5.84 MB |
| Laptop time to ready | 6.29 s | 5.66 s |
| Phone frame rate | 60 fps | 60 fps |
| Laptop frame rate | 43.9 fps | 59.2 fps |
| Laptop 95th percentile frame interval | 33 ms | 17 ms |

After startup, the test removes network throttling, sets both clients to **Performance** and turns the camera for 9.5 seconds with seven moving peers. It counts frames drawn on the WebGL canvas. The phone viewport was 390 × 844 at device scale 3. The laptop viewport was 1366 × 768 with 4× CPU throttling during the frame test. The phone’s 95th percentile frame interval stayed at 17 ms. See [rendering measurements](development.md#rendering-measurements) for seven camera views.

These are local simulations. They do not measure sustained performance on physical phones, real internet latency, the capacity of a Cloudflare account or a published site.
