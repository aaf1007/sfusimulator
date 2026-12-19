// Run in a fresh loopback Worker with at most four seats and two rooms.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import { launch } from './browser.mjs'
import { Player, site } from './online-client.mjs'

const players = Array.from({ length: 14 }, () => new Player())
const [host, party, ...visitors] = players
const browser = await launch()
const ping = setInterval(() => {
  for (const player of players) if (player.socket) player.send({ type: 'ping' })
}, 6000)

async function capacity(players, joining, rooms) {
  const response = await fetch(site + '/api/review', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + process.env.MODERATOR_KEY,
    },
    body: JSON.stringify({ action: 'capacity' }),
    signal: AbortSignal.timeout(10000),
  })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), {
    rows: [{ players, joining, rooms, maxPlayers: 4, maxRooms: 2, paused: false }],
  })
}
function refused(visitor, grant) {
  assert.equal(grant.status, 503)
  assert.equal(grant.code, 'online_capacity')
  assert.equal(visitor.cookie, '', 'Refused visitors should not receive guest accounts')
  assert.equal(grant.room, undefined)
  assert.equal(grant.lease, undefined)
}

try {
  assert.equal((await host.post('review', { action: 'capacity' })).status, 403)
  await capacity(0, 0, 0)
  const campus = await host.enter({ mode: 'public' })
  const { room } = await party.enter({ mode: 'create' })
  await capacity(2, 0, 2)
  refused(visitors[0], await visitors[0].post('join', { mode: 'create' }))

  // Race public and private reservations for the last two slots, before
  // any of these clients has upgraded its connection to a WebSocket.
  const results = await Promise.all(
    visitors.map(async (visitor, i) => {
      const request = i % 2 ? { mode: 'private', room } : { mode: 'public' }
      return { visitor, request, grant: await visitor.post('join', request) }
    }),
  )
  const accepted = results.filter(({ grant }) => grant.status === 200)
  assert.equal(accepted.length, 2)
  for (const { visitor, grant } of results) if (grant.status !== 200) refused(visitor, grant)
  await capacity(2, 2, 2)
  await Promise.all(accepted.map(({ visitor, request }) => visitor.enter(request)))
  await capacity(4, 0, 2)
  const id = host.identity.id
  const previous = once(host.socket, 'close', { signal: AbortSignal.timeout(10000) })
  const replacement = await host.enter({ mode: 'public', room: campus.room })
  assert.equal(host.identity.id, id)
  assert.notEqual(replacement.lease, campus.lease)
  assert.equal(replacement.room, campus.room)
  const listed = await host.post('rooms')
  assert.equal(listed.rooms.length, 1)
  assert.equal(listed.rooms[0].id, campus.room)
  assert.ok(!JSON.stringify(listed).includes(room))
  assert.equal(listed.maxPlayers, undefined)
  assert.equal(listed.maxRooms, undefined)
  await capacity(4, 0, 2)
  const [closed] = await previous
  assert.equal(closed, 4001)
  console.log(
    'Atomic public and private joins, room limit, guest isolation and replacement at capacity passed',
  )

  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(16000)
  const errors = [],
    joins = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === '/api/join') joins.push(request.postDataJSON())
  })
  const panel = page.locator('.campus-panel')
  const tap = (name) => panel.getByRole('button', { name, exact: true }).tap()
  const partyButton = page.locator('.cloud-party')
  const full = async () => {
    await panel.getByText('Online play is full.', { exact: false }).waitFor()
    for (const name of ['Try again', 'Continue solo']) {
      const box = await panel.getByRole('button', { name, exact: true }).boundingBox()
      assert.ok(box && box.x >= 0 && box.x + box.width <= 390 && box.y >= 0 && box.y + box.height <= 844)
    }
  }
  await page.goto(site)
  await page.locator('#loading').waitFor({ state: 'hidden' })
  await page.locator('.online-start').tap()
  await tap('Join public campus')
  await full()
  await tap('Continue solo')
  await page.locator('.locator').tap()
  await page.locator('#finder').fill('AQ 3182')
  await page.locator('[data-pick="0"]').waitFor()
  await page.getByRole('button', { name: 'Close map', exact: true }).tap()
  // Longer than the first reconnect delay. The server explicitly refused
  // the request, so clients must wait for the player to choose a retry.
  await delay(1450)
  assert.deepEqual(joins, [{ mode: 'public' }])
  await partyButton.tap()
  await tap('Other options')
  await panel.getByPlaceholder('Paste invite link or code').fill(room)
  await tap('Join')
  await full()
  const oldCount = listed.total
  host.leave()
  for (let attempt = 0; attempt < 30; attempt++) {
    if ((await party.post('rooms')).total < oldCount) break
    await delay(70)
  }
  await page.route('**/api/join', (route) => route.fulfill({ status: 429, body: 'Busy' }), { times: 1 })
  await tap('Try again')
  await panel.getByText('Too many players are joining.', { exact: false }).waitFor()
  await tap('Try again')
  await partyButton.filter({ hasText: '/ 8' }).waitFor()
  await partyButton.tap()
  const link = await panel.getByLabel('Private invitation link').inputValue()
  assert.ok(link.endsWith('#room=' + room))
  assert.deepEqual(joins.slice(1), Array(3).fill({ mode: 'private', room }))
  await tap('Leave')
  assert.deepEqual(errors, [])
  console.log('Touch solo fallback, no retry loop, pasted invitation and explicit rejoin passed')
} finally {
  clearInterval(ping)
  for (const player of players) player.leave()
  await browser.close()
}
