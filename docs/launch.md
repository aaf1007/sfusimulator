# Launch plan

[Back to the README](../README.md) · [Online play](online.md) · [Developer guide](development.md)

**[Play the public beta](https://sfusimulator.ca/)** · [Give feedback](https://sfusimulator.ca/feedback)

On December 19, 2026, the HTTPS release of `deacffd` passed checks for both pages and 58 hosted files. Two guests tested a private party, a wave, **Meet** across floors, rejoining and leaving. Separate checks confirmed feedback, report review and blocking. The test entries were removed. On the same live site, Firefox 162 ran the solo game, skipped the tutorial, opened AQ 3182 and displayed the feedback form at a width of 320 pixels. These checks ran on a Mac, including WebKit with a phone viewport.

The next step is a supervised playtest with 10–20 students at SFU Burnaby on physical devices. The student scorecard is blank. No Reddit post has been made.

## What players should know

- SFU Simulator is an unofficial game. It is not affiliated with Simon Fraser University.
- Each online room holds eight players, including the person who opened it. Solo play needs no account and never joins a room.
- When online play is full or paused, the game says so and offers **Try again** or **Continue solo**.
- Feedback is a voluntary 1–5 rating with an optional topic, device and note of up to 280 characters. It isn't linked to a session or account, and it is deleted after about 14 days.

## Release gates

Use checks 1–6 to prepare for the private test. Use the playtest results and check 8 to decide when to share the game more widely. Repeat the relevant checks after a release change.

| Gate | How to check | Passes when |
| --- | --- | --- |
| 1. Tests | `npm test`, `npm run test:online`, `npm run test:capacity`, `npm run test:https` and `npm run test:webkit` | Every command finishes without a failure on the release commit. `test:online` includes the feedback check. |
| 2. Deployment | For a new release, merge into `main` and check the [automatic deployment](online.md#automatic-deployment). Open the live site. | The live URL shows the title screen over HTTPS on a phone using cellular data and on a laptop using Wi-Fi. |
| 3. Feedback | Run `npm run test:feedback` locally. Open `/feedback` on a phone. | The form sends a response. With WebGL disabled in the test browser, **Report a loading problem** opens the same form. A note containing a link is refused with an explanation. |
| 4. Limits | `npm run moderate -- capacity` | `maxPlayers` is 128, `maxRooms` is 32 and `paused` is false. |
| 5. Private party | `CAMPUS_SITE=https://sfusimulator.ca node scripts/check-friends.mjs --online` | The check passes. It uses two guests in a private party and never joins a public room. |
| 6. Moderation | From two of your own browsers in one room, report one guest. Send one feedback response. | Both appear under `reports` and `feedback`. `dismiss` and `remove-feedback` clear them. |
| 7. Playtest | The [scorecard](#scorecard) | Every required check passes on the applicable networks and no blocker is open. |
| 8. Wording | The drafts below, **Credits** and the `/feedback` footer | Each says the game is unofficial and matches the facts above. |

## Playtest with 10–20 students

### People and preparation

- The **facilitator** runs the agenda and fills in the scorecard.
- The **operator** keeps a trusted laptop ready for the moderation commands, watches capacity and handles reports. With ten students, one person can do both jobs. Never show the key or that terminal on a shared screen.
- **Two volunteers** agree in advance to test reporting and blocking together. Never test reporting on anyone else.

| When | Do this |
| --- | --- |
| A week before | Pass gates 1–6. Book a room with power, SFU Wi-Fi and cellular reception. Send the [private invitation](#private-invitation). |
| Two days before | Rehearse the agenda with two or three of your own devices, at least one on cellular data. |
| The day before | Note the deployed commit. Remove only your rehearsal entries. Keep player reports and feedback for separate review. Send the link to the people who accepted. |
| 30 minutes before | Check account usage in the Cloudflare dashboard. Load `/` and `/feedback` on a phone using cellular data. Have a QR code or short link ready. |

### Devices and networks

Welcome every device, and try to cover iPhone Safari, Android Chrome, a tablet, laptops running Chrome, Safari and Firefox, and one older phone. The repeatable browser suites cover Chromium and WebKit, including simulated phones. The Firefox check was a separate desktop run. Check physical devices and assistive technology in person. Record only the device family and browser.

Split the group in two. One half starts on SFU Wi-Fi and the other on cellular data, then the halves swap. Players on campus Wi-Fi may share one public IP address. They then share its limits of 120 joins every ten seconds and 30 feedback responses a minute. Twenty students fit in three rooms, far below the default limits of 128 players and 32 rooms.

### Agenda (50 minutes)

Run each block together. Collect results by a show of hands and write down only counts and device notes.

| Minutes | Block | What happens |
| ---: | --- | --- |
| 0–5 | Welcome | Explain that the game is unofficial, the notes record no names, feedback is optional and anyone can stop at any time. Share the link. |
| 5–15 | Solo | Load the site and choose **Play solo**. Follow or skip the tutorial. Search for **AQ 3182** on the map and take a seat. Volunteers try the accessibility rows of the scorecard. |
| 15–25 | Public rooms | Choose **Play online** → **Join public campus**. Starting with an empty directory, eight players should fill one room and the ninth should start another. Account for any rooms already in use. Use **Meet**, then wave with **N** or from the **Campus games** list. |
| 25–30 | Swap networks | Switch between Wi-Fi and cellular data without closing the game. Each player should return to the same room or see a clear message. |
| 30–40 | Private parties | Form groups of up to eight. One person in each group creates a party and shares the link in a group chat. A ninth person opens a full party's link and should see **Private party unavailable** with **Try again** and **Continue solo**. Groups that finish early try tag or hide-and-seek in the AQ garden. |
| 40–45 | Safety | One volunteer reports the other, then blocks them. Both check that the other disappears. The operator dismisses only the agreed test report. Everyone chooses **Leave** and checks that the game keeps running solo. |
| 45–50 | Feedback | Anyone who wants to can choose **Give feedback** in the game menu (**Esc**, or the upper-right menu button on a phone) or open `/feedback`. Ask what confused people and what broke. |

## Scorecard

Make a private copy of the [blank scorecard](playtest.csv) for each session. Keep completed copies outside the repository. For each row, count the players who passed and who hit a problem on each network, set `result` to pass, fail or not tried, and note the device family and browser for each problem. The file has no column for names. Gate rows decide the release.

| ID | Check | Passes when | Gate |
| --- | --- | --- | :---: |
| L1 | Loading | The title screen appears without a reload on Wi-Fi and on cellular data. | Yes |
| L2 | Tutorial | The steps match the device's controls. **Skip** works, and the tutorial stays off after a reload. | Yes |
| L3 | Solo route | Searching for **AQ 3182**, following the route and taking a seat all work. | Yes |
| L4 | No WebGL | In the local test before the session, a browser without WebGL 2 opens **Report a loading problem** and the form works. | Yes |
| O1 | Public room | Players see each other, and the ninth player lands in a new room. | Yes |
| O2 | Meet and wave | **Meet** arrives beside the player, including on another floor. Others see the wave. | No |
| O3 | Network swap | The player returns to the same room or sees a clear message, without a reload. | Yes |
| O4 | Leave | **Leave** keeps the game running solo and removes the avatar for others. | Yes |
| P1 | Party link | A link shared in a messaging app joins on both networks. | Yes |
| P2 | Full party | The ninth player sees **Try again** and **Continue solo**, and nothing retries on its own. | Yes |
| P3 | Activities | Tag or hide-and-seek starts and ends cleanly. | No |
| S1 | Report | The report reaches `reports` with the chosen reason and can be dismissed. | Yes |
| S2 | Block | Blocked players disappear for each other. | Yes |
| A1 | Keyboard | **Skip**, the menus and the feedback form work with Tab, Enter and Esc, with visible focus. | Yes |
| A2 | Touch targets | **Skip**, **Try again** and **Continue solo** are easy to tap on the smallest phone. | Yes |
| A3 | Screen reader | VoiceOver or TalkBack reads each tutorial step and the full-room message. | No |
| A4 | Zoom and motion | Panels fit at 200% zoom. With reduced motion on, nothing slides or flashes. | No |
| F1 | In-game feedback | **Give feedback** in the game menu sends on touch and keyboard, and **Resume game** returns to play. | Yes |
| F2 | Feedback page | `/feedback` sends on cellular data. A note with a link or phone number is refused with an explanation. | Yes |
| F3 | Operator view | `feedback` lists the responses, with no names or contact details. | Yes |

### After the session

- **Ready to post** when all required checks pass and no blocker is open. Use both networks for the student checks and the isolated browser for L4. A required row marked not tried stays open until the facilitator runs it.
- **Fix and retest** when a gate row fails. Fix it, redeploy and repeat the failed rows with at least five people.
- **Hold** if anyone sees personal information that isn't theirs, or if a player can't escape harassment with **Block**, **Leave** or **Continue solo**.

A blocker stops someone from playing solo, exposes personal information or leaves harassment unchecked. A major problem breaks online play for one network or device family. Everything else is minor.

## Operator runbook

Share [sfusimulator.ca](https://sfusimulator.ca/) with players. Run the private moderation commands against the Worker's own workers.dev HTTPS address so they remain available during custom domain changes. Copy that address from **Workers & Pages → sfu-simulator → Domains** in Cloudflare. On a trusted machine, paste it at the first prompt, then paste `MODERATOR_KEY` at the hidden prompt to keep it out of shell history.

```sh
read -r CAMPUS_SITE && export CAMPUS_SITE
read -rs MODERATOR_KEY && export MODERATOR_KEY
```

| Command | What it does |
| --- | --- |
| `npm run moderate -- capacity` | Shows connected `players`, `joining` reservations, active `rooms`, both limits and whether new joins are `paused`. |
| `npm run moderate -- reports` | Lists open reports with their IDs. Act on one with `board`, `suspend`, `restore` or `dismiss`, as described in [moderation](online.md#moderation). |
| `npm run moderate -- feedback` | Lists the newest 100 responses. If `nextBefore` isn't null, run `feedback` with that number for the next page. |
| `npm run moderate -- remove-feedback 7` | Deletes response 7, such as a rehearsal entry or a note with personal details. |
| `npm run moderate -- metrics` | Shows daily event counts, including `fallback`, `reconnect` and `webgl`. A rising `fallback` count includes players turned away by the limits. Browsers with Do Not Track or Global Privacy Control send none. |

During the playtest, run `capacity` and `reports` every ten minutes. A player whose connection drops abruptly can stay counted for up to about 90 seconds. Afterwards, copy counts and anonymized notes into the scorecard, remove rehearsal feedback and dismiss test reports. Keep the terminal output private.

To pause or resize online play, edit the limits in `wrangler.jsonc` and merge into `main`. A value of `"0"` pauses new joins, while players who hold a seat can reconnect to it. A [code update](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/#code-updates) can restart active rooms, so connected players may need to reconnect. Run `capacity` after deployment, because an invalid value also pauses online play. See [capacity limits](online.md#capacity-limits).

### If a post draws a crowd

The limits control simultaneous play. Daily usage still accumulates across visits. Using the estimates in [capacity and cost](online.md#capacity-and-cost), 32 occupied rooms at 128 MB each would use the 13,000 GB-second daily allowance in under an hour. At three updates a second, 128 players would use the 100,000 daily requests in about 90 minutes. Joins, sign-ins and storage can consume additional quota. Lowering or pausing a limit stops only new joins. Seated players keep their rooms and can reconnect, so usage continues until those rooms empty.

These are suggested thresholds for a first launch. Use the dashboard totals for the whole account and leave room for other Workers.

1. Post when the dashboard shows little usage for the day. Keep the operator terminal open for the first two hours.
2. Every 15 minutes, run `capacity` and check Workers and Durable Objects usage in the dashboard.
3. If `players` stays at `maxPlayers` or a daily allowance is half used, lower both limits, such as 8 rooms and 64 players, and deploy.
4. If an allowance is three-quarters used, set `MAX_ONLINE_PLAYERS` to `"0"` and deploy. Static files don't go through the Worker, so the page still loads for solo play. Add a comment to the post saying that online rooms are paused for the day and solo play still works.
5. Restore the limits after the dashboard confirms the daily quotas have reset. The game never enables a paid plan. Upgrading is a separate decision.
6. While the post is active, check `reports` at least every 30 minutes and `feedback` once a day. Reply in the thread, and never ask anyone for personal details.

## Drafts

Finalize these after the playtest. Remove any line the test didn't confirm, read the subreddit's rules on self-promotion and keep the unofficial notice. Fill in the time and room before sending any invitations.

### Reddit post

**I made an unofficial SFU campus game you can play in your browser**

> Hi! I made SFU Simulator, an unofficial 3D game of the Burnaby campus that runs in your browser. It isn't affiliated with SFU.
>
> You can walk from the Reflecting Pond to Convocation Mall, search for a room like AQ 3182 and check the view from a seat, or try ten short challenges such as Late for Class, Catch the 145 and The Floor Is Lava.
>
> Online rooms hold eight people. Join a public campus or create a private party link for friends. You don't need an account, and if online play is full you can keep exploring solo.
>
> [Play in your browser](https://sfusimulator.ca/) · [Leave a rating or an optional note](https://sfusimulator.ca/feedback)
>
> Some doors, stairs and furniture are my best guesses, so let me know if something looks off. Thanks for trying it!

### Private invitation

> Hey! I made an unofficial SFU campus game that runs in a browser, and I'm running a small playtest before I share it more widely. Want to help?
>
> We’ll meet in [room] on [day and time] for about 50 minutes. Bring a charged phone or laptop. We'll try both SFU Wi-Fi and cellular, so it will use some mobile data.
>
> You won't need an account. My notes won't include names, feedback is optional and isn't linked to you, and you can leave at any time. Rooms hold eight people, so we'll play in small groups.
>
> I'll send the link the day before, once I've checked that it works. Let me know if you're in and what kind of device you'll bring!
