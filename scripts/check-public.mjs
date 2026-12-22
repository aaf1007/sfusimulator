// Two guest browsers using the published UI, plus an independent bystander.
// Only the game server's messages are observed. No QA hooks exist in this build.
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import { launch } from './browser.mjs'
import { unpackPose, readFrame } from '../src/pose-stream.mjs'
import { Player, pond, site } from './online-client.mjs'
const browser = await launch()
const bystander = new Player()
const errors = []
async function visitor(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 920, height: 590 },
    isMobile: touch,
    hasTouch: touch,
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname
    if (!path.startsWith('/api/') && response.status() >= 400) errors.push([path, response.status()])
  })
  const eventRequests = []
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === '/api/events') eventRequests.push(request)
  })
  await page.addInitScript((optOut) => {
    Object.defineProperties(navigator, {
      globalPrivacyControl: { value: optOut },
      doNotTrack: { value: null },
    })
  }, touch)
  await page.addInitScript({
    content: `const unpackPose = ${unpackPose}; window.decodeFrame = ${readFrame};`,
  })
  await page.addInitScript(() => {
    const Native = window.WebSocket
    window.net = { welcomes: [], frames: [], results: [], rounds: [], throws: [], roster: [] }
    window.WebSocket = class extends Native {
      constructor(...args) {
        super(...args)
        if (!this.url.endsWith('/api/socket')) return
        net.socket = this
        const received = new Map()
        this.addEventListener('message', (e) => {
          const packet = window.decodeFrame(received, JSON.parse(e.data))
          if (packet.type === 'frame' && net.delayed) {
            net.delayed.push(e)
            e.stopImmediatePropagation()
            return
          }
          if (packet.type === 'roster') net.roster = packet.players
          else net[packet.type + 's']?.push(packet)
        })
      }
    }
  })
  page.setDefaultTimeout(20000)
  const el = (s) => page.locator(s)
  const hit = (locator) => (touch ? locator.tap() : locator.click())
  const click = (s) => hit(el(s).first())
  const button = (name) => hit(page.getByRole('button', { name, exact: true }).first())
  const see = (s, text) => el(s).filter({ hasText: text }).first().waitFor()
  const wait = (fn, data) => page.waitForFunction(fn, data)
  const game = async (id) => {
    await page.keyboard.press('i')
    await click('[data-game="' + id + '"]')
  }
  const choose = async (name) => {
    await click('.cloud-party')
    await see('.campus-person', name)
    await hit(el('.campus-person').filter({ hasText: name }))
  }
  await page.goto(site)
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  await el('#loading').waitFor({ state: 'hidden' })
  assert.ok(await page.evaluate(() => !window.qa))
  return { page, el, click, button, see, wait, choose, game, eventRequests }
}

async function acceptInvitation(player) {
  for (let i = 0; i < 100; i++) {
    const offer = player.messages.findLast((m) => m.type === 'challenge')
    if (offer) {
      player.send({ type: 'answer', invitation: offer.invitation, accept: true })
      return
    }
    await delay(60)
  }
  throw Error('No invitation delivered to ' + player.identity.name)
}

// A public player can move, leave, or accept a Tag invitation while a
// building is loading. Delay the actual room download across each event.
async function delayedMeet(event) {
  const user = await visitor(false)
  const { page, click, button, see, el, wait, choose } = user
  const peer = new Player()
  const racer = new Player()
  let updates
  const release = Promise.withResolvers()
  try {
    await click('.online-start')
    await button('Join public campus')
    await see('.cloud-party', '1 / 8')
    const { common } = await el('#campus-assets').evaluate((e) => JSON.parse(e.textContent))
    const url = new URL(common['rooms-AQ.gz'], site).href
    await page.route(url, async (route) => {
      await release.promise
      await route.continue()
    })
    await click('.locator')
    await el('#finder').fill('Terry Fox Field')
    await click('#mark')
    await el('#pointer').waitFor()
    await peer.enter({ mode: 'public' })
    await see('.cloud-party', '2 / 8')
    const room = { ...pond, level: 'AQ-03', room: '3182', x: 82.98, z: 50.86 }
    let pose = room
    updates = setInterval(() => peer.send({ type: 'pose', pose }), 140)
    await wait(() => net.frames.at(-1)?.peers[0]?.pose.room === '3182')
    if (event === 'round') {
      await racer.enter({ mode: 'public' })
      await wait(() => net.frames.at(-1)?.peers.length === 2)
      await choose(racer.identity.name)
      await button('Tag')
      await see('#message', 'Challenge sent')
    }
    await choose(peer.identity.name)
    await Promise.all([page.waitForRequest(url), button('Meet')])
    const dialog = el('.building-wait')
    await dialog.waitFor()
    if (event === 'move') {
      pose = { ...room, room: '3149', x: 56.41, z: -0.67 }
      await wait(() => net.frames.at(-1)?.peers[0]?.pose.room === '3149')
    } else if (event === 'leave') {
      peer.leave()
      await wait(() => !net.roster.length && net.frames.at(-1)?.peers.length === 0)
    } else if (event === 'change floor') {
      pose = pond
      await wait(() => net.frames.at(-1)?.peers[0]?.pose.level === '')
    } else {
      await acceptInvitation(racer)
      await wait(() => net.rounds.length === 1)
      await dialog.waitFor({ state: 'detached' })
    }
    release.resolve()
    await dialog.waitFor({ state: 'detached' })
    if (event === 'move') {
      await see('#spot', 'AQ 3149')
      assert.ok(await el('#pointer').isHidden())
    } else {
      if (event === 'round') {
        await el('.match-banner').waitFor()
        // Map browsing is still available. Neither a travel shortcut
        // nor a selected destination should end the other player's game.
        await click('.locator')
        await el('#finder').fill('AQ 3182')
        await el('[data-pick="0"]').waitFor()
        await page.keyboard.press('Enter')
        await see('#message.visible', 'End round')
        await button('Close map')
        for (const key of ['r', 'f']) {
          await page.keyboard.press(key)
          await see('#message.visible', 'End round')
        }
        assert.equal(await page.evaluate(() => net.results.length), 0)
        await click('.match-banner')
        await button('End round')
        await wait(() => net.results.length === 1)
        assert.equal(await page.evaluate(() => net.results[0].reason), 'Round cancelled')
      } else {
        await el('.campus-panel h2').waitFor()
        await button('Close')
      }
      await see('#spot', 'Reflecting Pond')
      await el('#pointer').waitFor()
    }
  } finally {
    release.resolve()
    clearInterval(updates)
    racer.leave()
    peer.leave()
    await page.context().close()
  }
}

// Hold the actual socket messages in order, starting at either the end
// of the offer or the start of the countdown. The observer still sees both.
async function delayCountdown(page, firstPacket) {
  await page.evaluate((type) => {
    const { socket } = net
    const receive = socket.onmessage
    const pending = []
    socket.onmessage = (event) => {
      if (!pending.length && JSON.parse(event.data).type !== type) return receive.call(socket, event)
      pending.push(event)
    }
    net.resume = () => {
      socket.onmessage = receive
      for (const event of pending) socket.onmessage(event)
    }
  }, firstPacket)
}

// The player accepts and then changes location before seeing a countdown.
// A new starting position in the same garden must also cancel the game.
async function travelAfterAccept(destination, firstPacket) {
  const { page, click, button, el, see, wait } = await visitor(false)
  const host = new Player()
  const holds = []
  try {
    page.on('websocket', (socket) => {
      socket.on('framesent', ({ payload }) => {
        const message = JSON.parse(payload)
        if (message.type === 'hold') holds.push(message)
      })
    })
    await click('.online-start')
    await button('Join public campus')
    await see('.cloud-party', '1 / 8')
    await host.enter({ mode: 'public' })
    const peer = await page.evaluate(() => net.welcomes[0].id)
    host.send({ type: 'challenge', kind: 'hide', peer })
    await see('.match-banner', 'invited')
    await click('.match-banner')
    await delayCountdown(page, firstPacket)
    await button('Accept')
    await wait(() => net.rounds.length === 1)
    if (firstPacket === 'challengeEnded') await see('.match-banner', 'Joining')
    await click('.locator')
    await el('#finder').fill(destination)
    await el('[data-pick="0"]').waitFor()
    await page.keyboard.press('Enter')
    await see('#spot', destination)
    await page.evaluate(() => net.resume())
    await see('#message.visible', 'Hide & seek with ' + host.identity.name + ' cancelled.')
    await wait(() => net.results.length === 1)
    assert.deepEqual(await page.evaluate(() => net.results.map((m) => m.reason)), ['Round cancelled'])
    assert.deepEqual(holds, [])
    await el('.match-banner').waitFor({ state: 'hidden' })
    await see('#spot', destination)
  } finally {
    host.leave()
    await page.context().close()
  }
}

async function rideDuringAcceptance() {
  const { page, click, button, see, el, wait, choose, game } = await visitor(false)
  const runner = new Player()
  try {
    await click('.online-start')
    await button('Join public campus')
    await see('.cloud-party', '1 / 8')
    await runner.enter({ mode: 'public' })
    await choose(runner.identity.name)
    await button('Tag')
    await see('.match-banner', 'Waiting')
    await delayCountdown(page, 'challengeEnded')
    await acceptInvitation(runner)
    await wait(() => net.rounds.length === 1)
    await game('skate')
    await see('.interact', 'Step off board')
    await wait(() => net.results.length === 1)
    assert.equal(await page.evaluate(() => net.results[0].reason), 'Round cancelled')
    await el('.match-banner').waitFor({ state: 'hidden' })
    await page.evaluate(() => net.resume())
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    assert.ok(await el('.match-banner').isHidden(), 'A withdrawn challenge reappeared')
    await see('.interact', 'Step off board')
  } finally {
    runner.leave()
    await page.context().close()
  }
}

// The roster can announce a player before the first 100 ms pose update.
// Deliver the invitation first, then the frame that would usually move a
// new arrival away from the other guest at the pond.
async function invitedAtSpawn() {
  const { page, click, button, see, wait } = await visitor(true)
  const host = new Player()
  try {
    await host.enter({ mode: 'public' })
    const hold = Promise.withResolvers()
    page.on('websocket', (socket) => {
      socket.on('framesent', ({ payload }) => {
        const message = JSON.parse(payload)
        if (message.type === 'hold') hold.resolve(message.pose)
      })
    })
    await page.evaluate(() => {
      net.delayed = []
    })
    await click('.online-start')
    await button('Join public campus')
    await wait(() => net.delayed.length > 0)
    const id = await page.evaluate(() => net.welcomes[0].id)
    host.send({ type: 'challenge', kind: 'tag', peer: id })
    await see('.match-banner', 'invited')
    await page.evaluate(() => {
      for (const event of net.delayed) net.socket.onmessage(event)
      delete net.delayed
    })
    await click('.match-banner')
    await button('Accept')
    await wait(() => net.rounds.length || net.results.length)
    const position = await Promise.race([hold.promise, delay(2000)])
    assert.ok(position, 'Missing starting position')
    assert.ok(Math.hypot(position.x - pond.x, position.z - pond.z) < 0.1, 'Moved after invitation')
    assert.deepEqual(await page.evaluate(() => net.results), [])
  } finally {
    host.leave()
    await page.context().close()
  }
}

// A camera can see the avatar while its name is behind the controls
// or inside a low ceiling. Test the actual tag on the visitor's screen.
async function meetUnderCover() {
  const { page, click, button, see, wait, choose } = await visitor(true)
  const friend = new Player()
  let updates
  try {
    await page.setViewportSize({ width: 320, height: 710 })
    await click('.online-start')
    await button('Join public campus')
    await see('.cloud-party', '1 / 8')
    await friend.enter({ mode: 'public' })
    let pose
    updates = setInterval(() => friend.send({ type: 'pose', pose }), 180)
    for (const [x, y, z] of [
      [-145.17, -5.08, 16.66],
      [-259.431, -8.577, 4.751],
      [345.8, -6.502, 145.05],
    ]) {
      pose = { ...pond, x, y, z }
      await wait((x) => Math.abs(net.frames.at(-1)?.peers[0]?.pose.x - x) < 0.01, x)
      await choose(friend.identity.name)
      await button('Meet')
      const arrived = () => friend.peers.some(({ pose }) => Math.hypot(x - pose.x, z - pose.z) < 3)
      for (let i = 0; i < 80 && !arrived(); i++) await delay(60)
      assert.ok(arrived(), 'The visitor should be beside the friend')
      await see('.companion', friend.identity.name)
      const rect = await page.locator('.companion').boundingBox()
      assert.ok(
        rect && rect.x >= 0 && rect.x + rect.width <= 320 && rect.y >= 0 && rect.y + rect.height <= 710,
      )
    }
  } finally {
    clearInterval(updates)
    friend.leave()
    await page.context().close()
  }
}

// The first guest meets the runner on the garden walk by the west
// bench of the Blue Pyramid. A stale sit action would cancel the chase.
async function gardenBench() {
  const { page, click, button, see, el, wait, choose } = await visitor(false)
  const runner = new Player()
  let updates
  try {
    await click('.online-start')
    await button('Join public campus')
    await see('.cloud-party', '1 / 8')
    await runner.enter({ mode: 'public' })
    const pose = { ...pond, x: 22.35, y: 0.882, z: -32.09 }
    updates = setInterval(() => runner.send({ type: 'pose', pose }), 180)
    await wait(() => Math.abs(net.frames.at(-1)?.peers[0]?.pose.x - 22.35) < 0.01)
    await choose(runner.identity.name)
    await button('Meet')
    await see('.interact', 'Sit on bench')
    await choose(runner.identity.name)
    await button('Tag')
    await see('.match-banner', 'Waiting')
    await acceptInvitation(runner)
    await wait(() => net.rounds.length === 1)
    await page.keyboard.press('e')
    await el('.interact').waitFor({ state: 'hidden' })
    await click('.match-banner')
    await button('End round')
    await wait(() => net.results.length === 1)
    assert.equal(await page.evaluate(() => net.results[0].reason), 'Round cancelled')
    await see('.interact', 'Sit on bench')
    await page.keyboard.press('e')
    await see('.interact', 'Stand up')
  } finally {
    clearInterval(updates)
    runner.leave()
    await page.context().close()
  }
}

try {
  await invitedAtSpawn()
  await rideDuringAcceptance()
  await travelAfterAccept('AQ 3182', 'challengeEnded')
  await travelAfterAccept('Blue Pyramid', 'round')
  await gardenBench()
  await meetUnderCover()
  for (const event of ['move', 'leave', 'change floor', 'round']) await delayedMeet(event)
  console.log('Delayed Meet follows room changes and preserves routes. Active rounds block fast travel')
  const a = await visitor(false),
    b = await visitor(true)
  // A browser error should increase a category without sending its text.
  await a.page.evaluate(() =>
    window.dispatchEvent(new ErrorEvent('error', { message: 'Private browser error details' })),
  )
  await a.click('.online-start')
  await a.button('Join public campus')
  await a.see('.cloud-party', '1 / 8')
  await b.click('.online-start')
  await b.button('Servers')
  await b.see('.campus-row', '1 playing in public')
  await b.button('Join')
  for (const user of [a, b]) {
    await user.see('.cloud-party', '2 / 8')
    await user.wait(() => net.frames.at(-1)?.peers.length === 1)
  }
  const name = async (user) => user.page.evaluate(() => net.welcomes.at(-1).name)
  const aa = await name(a),
    bb = await name(b)
  assert.notEqual(aa, bb)
  await b.see('.companion', aa)
  await bystander.enter({ mode: 'public' })
  await b.see('.cloud-party', '3 / 8')
  await a.choose(bb)
  await a.button('Tag')
  await a.see('.match-banner', 'Waiting for ' + bb)
  await a.click('.match-banner')
  await a.see('.campus-match', 'Withdraw challenge')
  await b.see('.match-banner', 'invited')
  await b.click('.match-banner')
  await b.el('.campus-person').filter({ hasText: aa }).tap()
  assert.equal(await b.el('.campus-actions').getByText('Hide & seek', { exact: true }).count(), 0)
  await b.button('Accept')
  await a.see('#message', bb + ' gets a 4-second head start.')
  await b.see('#message', 'You get a 4-second head start.')
  await b.see('.match-banner', 'Run')
  await b.page.keyboard.down('w')
  await b.page.waitForTimeout(450)
  await b.page.keyboard.up('w')
  await a.wait(() => net.results.length === 1)
  await b.wait(() => net.results.length === 1)
  const results = await Promise.all([a, b].map((user) => user.page.evaluate(() => net.results[0])))
  assert.deepEqual(results[0], results[1])
  assert.equal(results[0].name, aa)
  assert.equal(results[0].reason, 'Tagged')
  await a.click('.match-banner')
  await a.see('.campus-match', 'Rematch')
  await a.click('.dismiss')
  await b.choose(aa)
  await b.button('Hide & seek')
  // The round can arrive before the first frame that omits the hider.
  await b.page.evaluate(() => {
    net.delayed = []
  })
  await a.see('.match-banner', 'invited')
  await a.click('.match-banner')
  await a.button('Accept')
  await b.el('body.seeking').waitFor()
  await b.wait(() => net.delayed.length > 0)
  assert.ok(await b.el('#world').isHidden())
  assert.equal(await a.el('#world').isVisible(), true)
  await b.click('.match-banner')
  const hider = b.el('.campus-person').filter({ hasText: aa })
  await hider.getByText('Hiding', { exact: true }).waitFor({ timeout: 3000 })
  await b.page.evaluate(() => {
    for (const event of net.delayed) net.socket.onmessage(event)
    delete net.delayed
  })
  await b.page.waitForFunction(
    () => document.querySelectorAll('.companion').length === 1,
    null,
    { timeout: 3000 },
  )
  await hider.getByText('Hiding', { exact: true }).waitFor()
  await b.click('.dismiss')
  assert.equal(bystander.roster.length, 2)
  assert.ok(!bystander.messages.some((m) => m.type === 'round' || m.type === 'result'))
  // Close only the socket while its owner is hiding. The hosted client
  // should release the seeker and rejoin with the original identity.
  await a.page.evaluate(() => net.socket.close())
  await b.wait(() => net.results.length === 2)
  await b.el('body.seeking').waitFor({ state: 'detached' })
  await a.wait(() => net.welcomes.length === 2)
  await b.see('.cloud-party', '3 / 8')
  assert.ok(await a.page.evaluate(() => net.welcomes[0].id === net.welcomes[1].id))
  assert.ok(
    await b.page.evaluate(
      () => net.results.at(-1).winner === null && new Set(net.roster.map((p) => p.id)).size === 2,
    ),
  )
  bystander.leave()
  await a.see('.cloud-party', '2 / 8')
  console.log(
    'Public server browser, nametags, tag, hide & seek, bystander isolation and automatic reconnect passed',
  )

  await a.page.keyboard.press('c')
  await a.button('Next scarf')
  await a.button('Appearance')
  await a.button('Next headphones')
  await a.click('#save-look')
  await b.wait(() => net.frames.at(-1)?.peers[0]?.pose.wear.slice(8).join(',') === '1,1')
  const covers = a.page.waitForResponse((r) => r.url().endsWith('/games.webp'))
  await a.page.keyboard.press('i')
  assert.ok((await covers).ok(), 'The hosted game cards should load their screenshots')
  await a.click('[data-gesture="2"]')
  await b.wait(() => net.frames.at(-1)?.peers[0]?.pose.emote === 2)
  await a.game('bike')
  await b.wait(() => net.frames.at(-1)?.peers[0]?.pose.ride === 1)
  await b.choose(aa)
  await b.button('Meet')
  await b.see('.companion', aa)
  await a.page.keyboard.down('w')
  await b.wait(() => net.frames.at(-1)?.peers[0]?.pose.speed > 1.5)
  await a.page.keyboard.up('w')
  await a.page.keyboard.press('e')
  await b.wait(() => net.frames.at(-1)?.peers[0]?.pose.ride === 0)
  await a.game('skate')
  await b.wait(() => net.frames.at(-1)?.peers[0]?.pose.ride === 2)
  await a.game('snowball')
  await a.see('.interact', 'Throw snowball')
  await a.page.keyboard.press('e')
  await b.wait(() => net.throws.some((q) => q.kind === 'snow'))
  await a.game('ball')
  await b.game('ball')
  await a.wait(() => net.frames.at(-1)?.peers[0]?.pose.level === 'LDC-01')
  await b.wait(() => net.frames.at(-1)?.peers[0]?.pose.level === 'LDC-01')
  await a.see('.interact', 'Shoot')
  await a.click('.interact')
  await a.see('.interact', 'Release')
  await a.click('.interact')
  await b.wait(() => net.throws.some((q) => q.kind === 'ball'))
  await b.choose(aa)
  await b.button('Report')
  await b.see('.campus-note', 'Report sent')
  await b.button('Block')
  await b.see('.campus-note', 'Player blocked')
  await a.wait(() => net.roster.length === 0)
  assert.equal(await b.el('.campus-person').count(), 0)
  await a.el('.companion').waitFor({ state: 'detached' })
  await b.button('Leave')
  await b.click('.dismiss')
  await a.see('.cloud-party', '1 / 8')
  await b.click('.cloud-party')
  await b.el('input[placeholder*=invite]').fill('0'.repeat(32))
  await b.button('Join')
  await b.see('.campus-note', 'expired')
  await b.button('Continue solo')
  await b.see('.cloud-party', 'Online')
  await b.el('.locator').waitFor()
  await a.game('run')
  await a.button('Start challenge')
  await a.el('.course-hud').waitFor()
  await a.page.keyboard.press('Escape')
  await a.button('Leave online campus')
  await a.el('.course-hud').waitFor()
  await a.page.keyboard.press('Escape')
  await a.button('End challenge')
  await a.see('.cloud-party', 'Online')
  console.log(
    'Peer rides, snowballs, basketball, reports, blocks, in-game departure and expired-invite recovery passed',
  )

  let attempts = 0
  await b.page.route('**/api/join', (route) => {
    attempts++
    return route.fulfill({ status: 503, json: { error: 'Offline' } })
  })
  await b.click('.cloud-party')
  await b.button('Join public campus')
  await b.see('.cloud-party', 'Reconnecting')
  await b.click('.locator')
  await b.el('#finder').fill('Library')
  await b.el('[data-pick="0"]').waitFor()
  await b.button('Close map')
  await b.see('.cloud-party', 'Online')
  assert.equal(attempts, 5)
  assert.equal(await b.el('.companion').count(), 0)
  await b.el('.locator').waitFor()
  assert.ok(a.eventRequests.length > 0)
  assert.equal(b.eventRequests.length, 0)
  const observed = new Set()
  for (const request of a.eventRequests) {
    assert.equal(await request.headerValue('cookie'), null)
    const payload = request.postDataJSON()
    assert.deepEqual(Object.keys(payload), ['events'])
    assert.ok(!request.postData().includes('Private browser error details'))
    for (const event of payload.events) observed.add(event)
  }
  for (const event of ['load', 'ready', 'public', 'challenge', 'reconnect', 'runtime'])
    assert.ok(observed.has(event), event)
  assert.deepEqual(errors, [])
  console.log(
    'Solo exploration during an outage, bounded retries, anonymous diagnostics and privacy opt-out passed',
  )
} catch (error) {
  for (const [i, page] of browser
    .contexts()
    .flatMap((c) => c.pages())
    .entries()) {
    console.log('Player', i, (await page.locator('body').innerText()).slice(-440), errors)
    console.log(
      await page.evaluate(() => ({
        welcomes: net.welcomes.map((q) => q.name),
        frames: net.frames.length,
        results: net.results.map((m) => m.reason),
        rounds: net.rounds.map((m) => m.kind),
        positions: net.frames.at(-1)?.peers.map(({ pose: q }) => [q.x, q.y, q.z]),
      })),
    )
    await page.screenshot({ path: `ref/public-error-${i}.jpg`, mask: [page.locator('input')] })
  }
  throw error
} finally {
  bystander.leave()
  await browser.close()
}
