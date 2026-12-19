// The default checks use the LAN edition. --online checks a private guest
// walk on the selected Worker without joining a public lobby or signing up.
import { strict as assert } from 'node:assert'
import { packPose, readFrame, unpackPose } from '../src/pose-stream.mjs'
import { startWalk } from './friends.mjs'
import { launch } from './browser.mjs'

const online = process.argv.includes('--online')
const host = online ? null : await startWalk({ timeout: 12000 })
const origin = online ? process.env.CAMPUS_SITE || 'http://127.0.0.1:8792' : host.origin
const site = new URL(origin)
if (
  site.origin !== origin ||
  (site.protocol !== 'https:' &&
    !(site.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(site.hostname)))
)
  throw Error('Set CAMPUS_SITE to the exact HTTPS origin without a trailing slash.')
const invite = host?.invite
const errors = [],
  requests = []
let browser
const timeout = process.env.SOFTWARE ? 90000 : 17000
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function protocol() {
  const key = invite.split('=')[1]
  const pose = {
    x: 1,
    y: 2,
    z: 3,
    a: 0,
    look: 0,
    speed: 1,
    air: 0,
    tilt: 0,
    stride: 0.6,
    level: 'AQ-03',
    room: '3182',
    mode: 0,
    wear: [0, 0, 0, 0, 0, 0],
    wave: 0,
  }
  const post = (n, v = pose, token = key, where = origin, ack) =>
    fetch(origin + '/walk', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-sfu-walk': token, origin: where },
      body: JSON.stringify({ id: String(n).padStart(32, '0'), pose: v, ack, exit: !v }),
    })
  assert.equal((await post(1, pose, 'bad')).status, 403)
  assert.equal((await post(1, pose, key, 'https://example.com')).status, 403)
  assert.equal((await post(1, { ...pose, x: null })).status, 400)
  assert.equal((await post(1, { ...pose, wear: [0, 1, 2, 3, 4] })).status, 400)
  assert.equal((await post(1, { ...pose, level: '<img>' })).status, 400)
  assert.equal((await fetch(origin + '/package.json')).status, 404)
  for (let i = 0; i < 8; i++) {
    const res = await post(i, { ...pose, discard: 'test' })
    assert.equal(res.status, 200)
    const result = await res.json()
    assert.equal(result.slot, i)
    assert.equal(result.peers.length, i)
    assert(result.peers.every((v) => !Object.hasOwn(v.pose, 'discard')))
  }
  assert.equal((await post(8)).status, 409)
  const poll = async (ack) => (await post(0, packPose(pose), key, origin, ack)).json()
  const first = await poll()
  assert.equal(readFrame(new Map(), first.frame).peers.length, 7)
  const idle = await poll(first.ack)
  assert.equal(idle.frame, null)
  // Simulate a lost HTTP response, then another poll with the old receipt.
  assert.equal((await post(1, { ...pose, x: 2 })).status, 200)
  const lost = await poll(idle.ack)
  assert.equal(lost.frame.length, 3)
  assert.equal(lost.frame[2][3].length, 9)
  const retry = await poll(idle.ack)
  const restored = readFrame(new Map(), retry.frame)
  assert.equal(restored.peers.length, 7)
  assert.equal(restored.peers.find((p) => p.slot === 1).pose.x, 2)
  assert.equal((await post(0, packPose(pose).slice(0, 9))).status, 400)
  console.log('Compact LAN snapshots, idle polling and lost reply recovery passed')
  const status = await Promise.all([...Array(8).keys()].map((i) => post(i, null)))
  assert(status.every((s) => s.status === 204))
  console.log('Invite, roster limit, packet checks and leave passed')
}
async function visit(touch, { url = invite, reuse } = {}) {
  const context =
    reuse ||
    (await browser.newContext({
      viewport: touch ? { width: 390, height: 844 } : { width: 1088, height: 646 },
      isMobile: touch,
      hasTouch: touch,
    }))
  const page = await context.newPage()
  page.setDefaultTimeout(online ? Math.max(30000, timeout) : timeout)
  if (online) {
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }),
    )
    if (touch) {
      const network = await context.newCDPSession(page)
      await network.send('Network.enable')
      await network.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 140,
        downloadThroughput: 1200000,
        uploadThroughput: 280000,
      })
    }
  }
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log('error', e.message.slice(0, 180))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 220))
      console.log('console', errors.at(-1))
    }
  })
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) {
      assert.equal(new URL(r.url()).origin, origin)
      if (online && r.url().endsWith('/api/events')) errors.push('Diagnostics sent despite opt-out')
      if (!online && r.method() === 'POST') {
        const packet = r.postDataJSON()
        if (Array.isArray(packet.pose)) packet.pose = unpackPose(packet.pose)
        requests.push([touch, packet])
      }
    }
  })
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.ready, null, { timeout: 65000 })
  await page.locator('#loading').waitFor({ state: 'hidden' })
  const el = (s) => page.locator(s)
  const hit = (s) => (touch ? el(s).first().tap() : el(s).first().click())
  const act = (s) => hit('[data-act="' + s + '"]:visible')
  const expect = (s, text) => el(s).filter({ hasText: text }).first().waitFor({ state: 'visible' })
  const shot = (name) => page.screenshot({ path: 'ref/party-' + name + '.jpg', quality: 91 })
  const button = (name) => {
    const target = page.getByRole('button', { name, exact: true }).first()
    return touch ? target.tap() : target.click()
  }
  return { context, page, hit, act, el, expect, shot, button, key: (s) => page.keyboard.press(s) }
}
async function classroom(a) {
  await a.act('map')
  await a.el('#finder').fill('AQ 3182')
  await a.el('[data-pick="0"]').waitFor()
  await a.el('#finder').press('Enter')
  await a.expect('#spot', 'AQ 3182')
  await a.key('j')
  await a.el('.seat-plot canvas').waitFor()
  await a.key('Enter')
  await a.expect('.interact', 'Stand up')
}
async function checkOnline() {
  const a = await visit(false, { url: origin })
  await a.hit('.online-start')
  await a.button('Create private party')
  await a.expect('.cloud-party', '1 / 8')
  await a.hit('.cloud-party')
  const url = await a.el('input[readonly]').inputValue()
  assert.ok(url.startsWith(origin + '/#room=') && /^#room=[0-9a-f]{32}$/.test(new URL(url).hash))
  await a.hit('.dismiss')
  const join = async (reuse) => {
    const guest = await visit(true, { url, reuse })
    await guest.hit('.online-start')
    await guest.button('Join friends')
    await guest.expect('.cloud-party', '2 / 8')
    await a.expect('.cloud-party', '2 / 8')
    return guest
  }
  const b = await join()
  await b.el('.companion').waitFor()
  await a.key('n')
  await b.el('.companion.waved').waitFor()
  await classroom(a)
  await b.hit('.cloud-party')
  await b.expect('.campus-person', '3182')
  await b.hit('.campus-person')
  await b.button('Meet')
  await b.expect('#spot', 'AQ 3182')
  // Opening the same invitation in a second tab transfers one seat. This
  // exercises cookie and upgrade handling through the deployed origin.
  const second = await join(b.context)
  await b.expect('.cloud-party', 'Online')
  await b.el('.companion').waitFor({ state: 'detached' })
  await second.hit('.cloud-party')
  await second.expect('.campus-person', '3182')
  assert.equal(await second.el('.campus-person').count(), 1)
  await second.button('Leave')
  await second.button('Continue solo')
  await second.expect('.cloud-party', 'Online')
  await a.expect('.cloud-party', '1 / 8')
  await a.hit('.cloud-party')
  await a.button('Leave')
  await a.button('Continue solo')
  await a.expect('.cloud-party', 'Online')
  console.log('Private guest invite, wave, mobile Meet, second-tab rejoin and departure passed')
}
async function checkLan() {
  const a = await visit(false)
  await a.expect('.play', 'Join walk')
  await a.shot('home')
  assert.equal(requests.length, 0)
  await a.act('friends')
  assert.equal(await a.el('.walk-invite input').inputValue(), invite)
  await a.hit('.walk-choice')
  await a.expect('.play', 'Play')
  await a.act('start')
  await a.expect('#spot', 'Reflecting Pond')
  await pause(350)
  assert.equal(requests.length, 0)
  await a.act('friends')
  await a.hit('.walk-choice')
  await a.expect('.walk-party', '1 / 8')
  console.log('Opt-in and solo mode passed')
  const b = await visit(true)
  await b.shot('mobile-home')
  await b.act('start')
  await b.expect('.walk-party', '2 / 8')
  await a.expect('.walk-party', '2 / 8')
  await a.el('.companion').first().waitFor({ state: 'attached' })
  await b.shot('mobile')
  await a.shot('pair')
  await a.key('c')
  await a.hit('[data-pref=hoodie][data-n="2"]')
  await a.hit('#save-look')
  await b.page.waitForFunction(
    () => document.querySelector('.companion')?.style.getPropertyValue('--outfit') === '#5c7364',
  )
  await a.key('n')
  console.log('Outfit updated on the other player’s screen')
  await b.page.waitForFunction(() => document.querySelector('.companion.waved'))
  await b.shot('wave')
  await classroom(a)
  await b.act('friends')
  await b.expect('.walk-roster', '3182')
  assert(requests.some(([phone, v]) => !phone && v.pose?.mode === 2))
  await pause(450)
  // Keep screenshots free of invitation links.
  await b.page.screenshot({
    path: 'ref/party-panel.jpg',
    quality: 92,
    mask: [b.el('.walk-invite input')],
  })
  await b.hit('.walk-roster button')
  await b.expect('#spot', 'AQ 3182')
  await b.el('.companion').first().waitFor({ state: 'attached' })
  await pause(510)
  await b.shot('class')
  const originalSize = b.page.viewportSize()
  for (const size of [
    originalSize,
    { width: 320, height: 568 },
    { width: 360, height: 720 },
    { width: 568, height: 320 },
    { width: 844, height: 390 },
  ]) {
    await b.page.setViewportSize(size)
    await pause(320)
    if (size !== originalSize) await b.shot('class' + size.width)
    const covered = await b.page.evaluate(() => {
      const tags = [...document.querySelectorAll('.walk-party,.companion:not([hidden])')].map((el) =>
        el.getBoundingClientRect(),
      )
      return [...document.querySelectorAll('#hud button,#stick,.tools button')]
        .filter((el) => {
          const r = el.getBoundingClientRect()
          return (
            r.width &&
            r.height &&
            tags.some(
              (group) =>
                r.right > group.left &&
                r.left < group.right &&
                r.bottom > group.top &&
                r.top < group.bottom,
            )
          )
        })
        .map((el) => el.id || el.textContent.trim() || el.dataset.act)
    })
    assert.deepEqual(
      covered,
      [],
      'Group control overlap at ' + size.width + 'px with ' + covered.join(', '),
    )
  }
  await b.page.setViewportSize(originalSize)
  assert(requests.some(([phone, v]) => phone && v.pose?.room === '3182' && v.pose.mode === 0))
  const last = (phone) => requests.findLast(([t, q]) => t === phone && q.pose)?.[1]?.pose
  const main = last(false),
    guest = last(true)
  const d = Math.hypot(main.x - guest.x, main.z - guest.z)
  assert(d > 0.53 && d < 5.9, 'Meet distance ' + d)
  await a.key('e')
  await a.key('x')
  await a.el('.interact:has-text("Enter")').waitFor()
  await b.act('friends')
  await b.expect('.walk-roster', 'Outdoors')
  await b.hit('.walk-roster button')
  await b.el('#hud:not(.indoors)').waitFor()
  await b.act('friends')
  await b.hit('.walk-choice')
  await a.expect('.walk-party', '1 / 8')
  await b.expect('.walk-party', 'Solo')
  await a.el('.companion').waitFor({ state: 'detached' })
  console.log('Two players, outfit, wave, indoor and outdoor Meet, seat and departure passed')
  await b.context.close()
  await a.context.close()
}
try {
  if (!online) await protocol()
  browser = await launch()
  if (online) await checkOnline()
  else await checkLan()
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await host?.close()
}
