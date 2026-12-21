// Follow the same directions a player sees. Tracing the centres of grid
// cells alone misses early turns, acceleration and off-grid starting points.
import assert from 'node:assert/strict'
import { launch, site } from './browser.mjs'

const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 540, height: 320 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(site)
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  await page.locator('[data-act=start]').click()
  const result = await page.evaluate(async () => {
    const { guidance } = await import('/src/guide.js')
    const { transportLift, transportStopAt } = await import('/src/transport-lift.js')
    const { atlas, game, space, walking, entrances } = window.qa
    window.qa.manual = true
    const { p } = game
    p.groundView = 'first'
    let now = 1000
    Object.defineProperty(performance, 'now', { value: () => now })
    const guide = guidance(game, atlas, walking)
    const scenes = (key) => atlas.index.get('point/' + key)
    const doors = entrances.map(({ x, y, z, level }, i) => ({
      x,
      y,
      z,
      title: level + ' entrance ' + i,
    }))
    const failures = []
    let walks = 0,
      rides = 0,
      metres = 0
    function walk(start, target, fast, hz = 30) {
      const updates = Math.ceil(hz * 0.046)
      game.go(start)
      guide.reset()
      walks++
      let rode = false,
        lastX = p.x,
        lastZ = p.z
      const fail = (reason) =>
        failures.push({
          from: start.title,
          to: target.title,
          fast,
          hz,
          reason,
          at: [p.x, p.y, p.z],
          next: p.path?.[1],
        })
      for (let frame = 0; frame < 24000; frame++) {
        now += 1000 / hz
        if (frame % updates === 0) {
          const step = guide.run(target)
          if (step.arrived) return
          // An elevator prompt replaces the walking ribbon at the bus island.
          if (step.act === 'interact' && p.hint?.target?.lift === transportLift) {
            const next = guide.recommendedStop()
            if (!next || next === transportStopAt(p) || step.title !== 'Elevator to Level ' + next.number)
              return fail('wrong elevator directions')
            if (rode) return fail('repeated elevator ride')
            guide.reset()
            game.go(next, null, target)
            if (transportStopAt(p) !== next) return fail('wrong landing')
            rides++
            rode = true
            lastX = p.x
            lastZ = p.z
            continue
          }
          if (!p.path?.[1]) return fail('no trail')
          const [x, z] = p.path[1]
          p.yaw = Math.atan2(p.x - x, p.z - z)
        }
        const ox = p.x,
          oy = p.y,
          oz = p.z
        game.update(1 / hz, frame / hz, { x: 0, z: 1, rise: 0, fast })
        metres += Math.hypot(p.x - ox, p.z - oz)
        if (Math.abs(p.y - oy) > 0.55 || space.solid(p.x, p.y, p.z, 0.264)) return fail('collision')
        if (frame % 60 === 59) {
          if (Math.hypot(p.x - lastX, p.z - lastZ) < 0.08) return fail('stuck')
          lastX = p.x
          lastZ = p.z
        }
      }
      fail('timeout')
    }
    const pond = scenes('pond')
    for (const target of [...atlas.places.slice(1), ...doors]) walk(pond, target, false)
    for (const target of [
      scenes('north'),
      scenes('sub'),
      scenes('library'),
      scenes('halpern'),
      scenes('west'),
      scenes('residence'),
      scenes('transit'),
      scenes('science'),
      scenes('bay-4'),
    ]) {
      walk(scenes('square'), target, true)
      walk(target, pond, true)
    }
    for (const door of doors.filter((d) => d.title.startsWith('SUB-1000'))) walk(door, pond, false)
    for (const d of doors) {
      if (d.title.startsWith('SECB-100')) walk(pond, d, true, 24)
      if (d.title.startsWith('WMC-02')) walk(scenes('mall'), d, true, 24)
    }
    // A sprint can carry the player past a turn between HUD updates.
    for (const [start, end] of [
      ['alcan', 'pond'],
      ['alumni', 'security'],
      ['mctaggart', 'kelowna'],
      ['kitimat', 'qualicum'],
      ['discovery-2', 'qualicum'],
      ['peak', 'symposia'],
    ]) {
      for (const hz of [24, 30, 60]) walk(scenes(start), scenes(end), true, hz)
    }
    return { walks, rides, metres: Math.round(metres), failures }
  })
  console.log(result)
  assert.deepEqual(errors, [])
  assert.ok(result.walks > 120)
  assert.ok(result.rides > 0)
  assert.deepEqual(result.failures.slice(0, 5), [])
} finally {
  await browser.close()
}
