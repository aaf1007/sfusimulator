import assert from 'node:assert/strict'
import { launch, devSite, site, testSite } from './browser.mjs'

const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 840, height: 620 } })
  const errors = [],
    requests = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (r) => requests.push(new URL(r.url()).pathname))
  for (const url of [site, testSite]) {
    const source = await page.request.get(url)
    assert.ok(source.ok())
    assert.ok(
      !(await source.text()).includes('id="campus-assets"'),
      'Source and baking URLs must use the editable survey layers',
    )
  }
  await page.goto(devSite, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  const rooms = () => requests.filter((path) => path.startsWith('/assets/rooms-'))
  assert.equal(rooms().length, 0)
  assert.equal(await page.locator('#campus-assets').count(), 1)
  assert.ok(!requests.includes('/chairs.json') && !requests.includes('/indoors.json'))
  const result = await page.evaluate(async () => {
    qa.manual = true
    const { interiors, indoors } = qa.atlas
    const levels = Object.keys(indoors)
    const readyBefore = levels.filter(interiors.ready)
    await Promise.all(levels.map(interiors.load))
    return {
      readyBefore,
      missing: levels.filter((key) => !interiors.ready(key)),
      buildings: new Set(levels.filter((key) => !indoors[key].outdoor).map((key) => indoors[key].code))
        .size,
      seats: qa.atlas.rooms.find((q) => q.title === 'AQ 3182').room.seating.seats.length / 3,
    }
  })
  assert.deepEqual(result.readyBefore, ['TC-RF'])
  assert.deepEqual(result.missing, [])
  assert.equal(result.seats, 253)
  // Traverse the hydrated map with the network disabled. Each destination
  // must still reference the same room that was indexed before streaming.
  await page.context().setOffline(true)
  const visits = await page.evaluate(async () => {
    const { atlas, game, update } = qa
    game.start()
    let count = 0
    const failures = []
    for (const level of Object.keys(atlas.indoors)) {
      await atlas.interiors.load(level)
      game.go(atlas.index.get('floor/' + level))
      update(1 / 60)
      if (game.p.level !== level) failures.push(level)
      for (const destination of atlas.rooms.filter((entry) => entry.level === level)) {
        game.go(destination)
        count++
        if (game.p.room !== destination.room) failures.push(destination.title)
      }
    }
    return { count, failures }
  })
  assert.deepEqual(visits.failures, [])
  assert.equal(visits.count, 349)
  assert.equal(rooms().length, result.buildings)
  assert.equal(new Set(rooms()).size, result.buildings)
  assert.equal(requests.filter((path) => path.startsWith('/assets/passages-')).length, 1)
  assert.deepEqual(errors, [])
  console.log(
    'Vite loaded',
    result.buildings,
    'building bundles on demand and revisited',
    visits.count,
    'rooms offline',
  )
} finally {
  await browser.close()
}
