// An elevator trip stays at the same bank, even if another car is closer
// to the floor's main landing or to the destination the player has pinned.
import assert from 'node:assert/strict'
import { launch, site } from './browser.mjs'

const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(site)
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  await page.locator('[data-act=start]').tap()
  await page.waitForFunction(() => window.qa.game.p.ready)
  const coverage = await page.evaluate(async () => {
    const { game, atlas, space } = window.qa
    const { p } = game
    const { onFlight } = await import('/src/flights.js')
    const { elevatorsAt } = await import('/src/elevators.js')
    const { guidance } = await import('/src/guide.js')
    const guide = guidance(game, atlas, window.qa.walking)
    const banks = new Set()
    let stops = 0,
      directions = 0,
      approaches = 0
    window.qa.manual = true
    function advance(frames, z) {
      for (let i = 0; i < frames; i++) game.update(1 / 60, i / 60, { x: 0, z, rise: 0, fast: false })
    }
    for (const building of Object.values(atlas.byCode)) {
      for (const floor of building.levels) {
        for (const { lift, x, z, yaw } of elevatorsAt(floor.level)) {
          const name = floor.level + ' elevator at ' + x + ', ' + z
          banks.add(lift)
          stops++
          game.go({ ...floor, lift })
          advance(10, 0)
          if (p.level !== floor.level || p.hint?.target?.lift !== lift)
            throw Error(name + ' lost its return trip')
          if (
            Math.hypot(p.x - x, p.z - z) > 4 ||
            onFlight(p.level, p.x, p.z, 0.36) ||
            space.solid(p.x, p.y, p.z, 0.28)
          )
            throw Error(name + ' has an unsafe landing')
          // With the call button in reach, a direct ride should take
          // precedence over walking to a stairwell on the same floor.
          for (const level of lift.levels) {
            if (level === floor.level) continue
            const pin = atlas.index.get('floor/' + level)
            const step = guide.run(pin)
            if (step.act !== 'interact' || step.title !== 'Elevator to ' + pin.title)
              throw Error(name + ' to ' + level + ' suggests ' + step.title)
            directions++
          }
          guide.reset()
          const start = { x: p.x, z: p.z }
          advance(63, 1)
          if (p.level !== floor.level || Math.hypot(p.x - start.x, p.z - start.z) < 1)
            throw Error(name + ' faces a wall')
          // Start directions away from the car, then walk back to it with
          // the same pin. The original route may have led to stairs.
          advance(23, 1)
          advance(26, 0)
          if (p.level !== floor.level || p.hint?.target?.lift)
            throw Error(name + ' could not walk clear of the call button')
          const level = lift.levels.find((key) => key !== floor.level)
          const pin = atlas.index.get('floor/' + level)
          guide.run(pin)
          for (let i = 0; i < 180 && Math.hypot(p.x - start.x, p.z - start.z) > 0.18; i++) {
            p.yaw = Math.atan2(p.x - start.x, p.z - start.z)
            advance(1, 1)
            guide.run(pin)
          }
          advance(28, 0)
          const step = guide.run(pin)
          if (p.hint?.target?.lift !== lift || step.act !== 'interact' || step.title !== 'Elevator to ' + pin.title)
            throw Error(name + ' on approach suggests ' + step.title)
          approaches++
          guide.reset()
          // Walkers at either car of a paired bank should get the same call button.
          for (const side of lift.spacing ? [-1, 1] : [0]) {
            const u = (side * lift.spacing) / 2
            let found = false
            for (let v = 1; v < 4; v += 0.1) {
              const a = x + Math.sin(yaw) * v + Math.cos(yaw) * u
              const b = z + Math.cos(yaw) * v - Math.sin(yaw) * u
              if (space.solid(a, 0, b, 0.28) || !space.insidePlanBounds(a, b) || space.roomAt(a, b)) continue
              Object.assign(p, { x: a, y: 0, z: b, vx: 0, vz: 0 })
              advance(1, 0)
              if (p.hint?.target?.lift === lift && !space.crossesWall(p, start.x, start.z, 0.06)) {
                found = true
                break
              }
            }
            if (!found) throw Error(name + ' cannot be called at the door')
          }
        }
      }
    }
    window.qa.manual = false
    return { banks: banks.size, stops, directions, approaches }
  })
  assert.deepEqual(coverage, { banks: 36, stops: 131, directions: 416, approaches: 131 })

  // The three TC stops share one marker. Picking another level should
  // preview it, and the flat map must never claim a zero-distance arrival.
  await page.evaluate(() => {
    const { game, atlas } = window.qa
    game.go(atlas.index.get('point/tc-lift-1000'))
  })
  const rows = page.locator('#panel .landing')
  const atIsland = async (y) => {
    await page.waitForFunction((height) => {
      const { game, ui } = window.qa
      const { p } = game
      return ui.active() && !p.plan && Math.abs(p.y - height) < 0.01 && p.hint?.type === 'levels'
    }, y)
  }
  await atIsland(-13.4)
  await page.locator('.locator[data-act=map]').tap()
  await page.locator('#here').tap()
  await page.locator('#map-view').tap()
  const results = page.locator('.map-row .pick b')
  assert.deepEqual(await results.allTextContents(), ['TC Elevator · 1000', 'TC Elevator · 2000', 'TC Elevator · 3000'])
  await results.last().tap()
  assert.match(await page.locator('.selected-place').textContent(), /Via elevator · Level 3000/)
  await page.locator('#mark').tap()
  await atIsland(-13.4)
  const pointer = page.locator('#pointer')
  await pointer.filter({ hasText: 'Elevator to Level 3000' }).tap()
  await rows.first().waitFor()
  assert.equal(await rows.count(), 3)
  assert.match(await page.locator('.landing[aria-current]').textContent(), /Level 1000/)
  const target = page.locator('.landing.pinned')
  assert.match(await target.textContent(), /Level 3000.*Destination/)
  await target.tap()
  await atIsland(-6.01)
  await pointer.waitFor({ state: 'hidden' })

  await page.locator('.locator[data-act=map]').tap()
  await page.locator('#finder').fill('Central Parkade Walk')
  await page.locator('#mark').tap()
  await atIsland(-6.01)
  await page.locator('.interact').tap()
  assert.match(await target.textContent(), /Level 2000.*Exit here/)
  await target.tap()
  await atIsland(-9.35)
  await pointer.filter({ hasText: 'Central Parkade Walk' }).waitFor()
  await page.keyboard.press('KeyG')
  await pointer.waitFor({ state: 'hidden' })

  // Switching wings can put the player directly at the destination.
  // The arrival message should survive the floor selector closing.
  await page.evaluate(() => {
    const { game, atlas } = window.qa
    game.go(atlas.index.get('area/WMC-02/2400'))
  })
  for (const [query, title] of [
    ['WMC 2800', 'Math West'],
    ['WMC 2400', 'Dining'],
  ]) {
    await page.locator('.locator[data-act=map]').tap()
    await page.locator('#finder').fill(query)
    await page.locator('#mark').tap()
    await pointer.filter({ hasText: 'Switch to' }).tap()
    await target.tap()
    await pointer.waitFor({ state: 'hidden' })
    assert.equal(await page.locator('#message.visible').textContent(), 'Arrived · ' + title)
  }

  // The north-east Library elevator ends at six. Q and All floors still offer seven.
  await page.evaluate(async () => {
    const { elevatorsAt } = await import('/src/elevators.js')
    const { game, atlas } = window.qa
    const { lift } = elevatorsAt('LIB-01').find((q) => !q.lift.levels.includes('LIB-07'))
    game.go({ ...atlas.index.get('floor/LIB-01'), lift })
  })
  const call = async (level) => {
    await page.waitForFunction((key) => {
      const { game, ui } = window.qa
      return ui.active() && game.p.level === key && game.p.hint?.target?.lift
    }, level)
    await page.locator('.interact').tap()
    await rows.first().waitFor()
    assert.equal(await rows.count(), 6)
    assert.equal(await rows.filter({ hasText: 'Level 7000' }).count(), 0)
    assert.ok(await page.locator('#panel .scrollbody').evaluate((el) => el.scrollWidth === el.clientWidth))
  }
  await call('LIB-01')
  await rows.filter({ hasText: 'Level 6000' }).tap()
  await call('LIB-06')
  await rows.filter({ hasText: 'Level 1000' }).tap()
  await call('LIB-01')
  await page.locator('.all-floors').tap()
  await rows.filter({ hasText: 'Level 7000' }).first().waitFor()
  assert.deepEqual(errors, [])
  console.log('Elevators', coverage, 'TC transfer, Library round trip and full directory passed')
} finally {
  await browser.close()
}
