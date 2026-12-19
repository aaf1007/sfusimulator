// Two guest browsers using the published UI, plus an independent bystander.
// Only the game server's messages are observed. No QA hooks exist in this build.
import assert from 'node:assert/strict'
import { launch } from './browser.mjs'
import { unpackPose, readFrame } from '../src/pose-stream.mjs'
import { Player, site } from './online-client.mjs'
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

try {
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
  await b.see('.match-banner', 'invited')
  await b.click('.match-banner')
  await b.button('Accept')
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
  await a.see('.match-banner', 'invited')
  await a.click('.match-banner')
  await a.button('Accept')
  await b.el('body.seeking').waitFor()
  await b.wait(() => net.frames.at(-1)?.peers.length === 1)
  assert.ok(await b.el('#world').isHidden())
  assert.equal(await a.el('#world').isVisible(), true)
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
