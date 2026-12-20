// Exercise the player motor as well as the static walking grid. A clear
// path under a bridge is only useful if the player stays on the lower path.
import assert from 'node:assert/strict'
import { launch, site } from './browser.mjs'

const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 480 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(site)
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  await page.locator('[data-act=start]').click()
  const result = await page.evaluate(async () => {
    const { underpasses } = await import('/src/underpasses.js')
    const { game, space, camera } = window.qa
    window.qa.manual = true
    const { p } = game
    const issues = []
    const tick = (z, fast = false, dt = 1 / 60) => {
      game.update(dt, 0, { x: 0, z, rise: 0, fast })
    }
    const blocked = () => space.solid(p.x, p.y, p.z, 0.264)
    let crossings = 0,
      meetings = 0
    for (const { start, end, xs, ceiling } of underpasses) {
      for (const x of xs) {
        const middle = (start + end) / 2,
          deck = space.floorAt(x, middle, ceiling)
        for (let slot = 0; slot < 4; slot++) {
          game.meet({ x, y: deck, z: middle, a: Math.PI / 2, mode: 0 }, slot)
          tick(0)
          if (p.y >= ceiling || Math.abs(p.y - deck) > 1 || blocked())
            issues.push({ cause: 'meeting on wrong deck', x, middle, slot, at: [p.x, p.y, p.z] })
          meetings++
        }
        for (const [z, goal] of [
          [start, end],
          [end, start],
        ]) {
          for (const fast of [false, true]) {
            const dt = fast ? 1 / 24 : 1 / 60
            const direction = Math.sign(goal - z)
            game.go({ x, z, yaw: direction > 0 ? Math.PI : 0 })
            let cause
            if (Math.hypot(p.x - x, p.z - z) > 0.01) cause = 'wrong start'
            for (let i = 0; !cause && i < 6 / dt && (goal - p.z) * direction > 0.05; i++) {
              const y = p.y
              tick(1, fast, dt)
              if (p.y >= ceiling || Math.abs(p.y - y) > 0.35) cause = 'changed deck'
              else if (blocked()) cause = 'inside wall'
            }
            if (!cause && (goal - p.z) * direction > 0.05) cause = 'stuck'
            if (cause) issues.push({ cause, x, z, goal, fast, at: [p.x, p.y, p.z] })
            crossings++
          }
        }
      }
    }

    // Approach the lower AQ doors from under the walkways. Returning
    // through an entrance must restore the level as well as the map point.
    for (const side of [-1, 1]) {
      game.go({ x: -90.56, z: -0.553 + side * 12.4, yaw: side > 0 ? Math.PI : 0 })
      for (let i = 0; i < 95; i++) tick(i < 60 ? 1 : 0)
      const { x, y, z } = p
      if (p.hint?.type !== 'door' || !game.act() || p.level !== 'AQ-02')
        issues.push({ cause: 'lower AQ entrance', side })
      game.exit()
      tick(0)
      if (Math.hypot(p.x - x, p.y - y, p.z - z) > 0.01 || blocked())
        issues.push({ cause: 'lower AQ exit', side, at: [p.x, p.y, p.z] })
    }

    // Looking down while walking below the south gallery must not put
    // the camera on top of the concrete, looking through the pavement.
    game.go({ x: -115.5, z: 12, yaw: Math.PI })
    for (let i = 0; i < 67; i++) tick(1)
    p.yaw = -Math.PI / 2
    p.pitch = -0.94
    for (let i = 0; i < 30; i++) tick(0)
    if (p.y !== -6 || camera.position.y > -3.16)
      issues.push({ cause: 'underpass camera', feet: p.y, camera: camera.position.y })

    // Walk the gallery itself and lean against both parapets.
    for (const side of [-1, 1]) {
      const z = -0.553 + side * 15.694
      game.go({ x: -113, z, yaw: -Math.PI / 2 })
      for (let i = 0; i < 120; i++) tick(1, true)
      if (p.x < -101 || Math.abs(p.y + 2.688) > 0.001) issues.push({ cause: 'gallery', side })
      for (const yaw of [0, Math.PI]) {
        p.yaw = yaw
        for (let i = 0; i < 120; i++) tick(1)
        if (blocked() || Math.abs(p.z - z) > 1.8 || Math.abs(p.y + 2.688) > 0.001)
          issues.push({ cause: 'parapet', side, yaw, at: [p.x, p.y, p.z] })
      }
    }

    const obstacles = [
      [-115, 5, Math.PI],
      [-101, 5, Math.PI],
      [-90, 30, Math.PI / 2],
      [-83, 38, Math.PI / 2],
    ]
    for (const [x, z, yaw] of obstacles) {
      game.go({ x, z, yaw })
      const base = p.y
      for (let i = 0; i < 100; i++) {
        if (i === 10) game.jump()
        tick(i < 38 ? 1 : 0)
      }
      if (!p.grounded || blocked() || p.y < base + 0.3)
        issues.push({ cause: 'jump landing', x, z, at: [p.x, p.y, p.z] })
      for (let i = 0; i < 55; i++) tick(-1)
      if (!p.grounded || blocked() || p.y !== base || Math.hypot(p.x - x, p.z - z) > 1)
        issues.push({ cause: 'cannot step off', x, z, at: [p.x, p.y, p.z] })
    }
    // Math West's public benches have no lecture room or seating plan.
    const inside = await import('/src/inside.js')
    const { position, nearest } = await import('/src/navigation.js')
    game.go(window.qa.atlas.index.get('floor/WMC-02'))
    const benches = inside.studentSeats.filter((seat) => seat.public && !seat.desk)
    for (const seat of benches) {
      const grid = inside.walkGrid
      const [x, z] = position(grid, nearest(grid, seat.x, seat.z, 1.05))
      Object.assign(p, { x, z })
      tick(0)
      if (p.hint?.target !== seat || !game.act() || p.seat !== seat || !Number.isFinite(p.yaw + p.pitch))
        issues.push({ cause: 'public bench', x, z })
      tick(0)
      if (!game.act() || p.seat || Math.hypot(p.x - x, p.z - z) > 0.01)
        issues.push({ cause: 'stand from bench', x, z })
    }
    return { crossings, meetings, jumps: obstacles.length, benches: benches.length, issues }
  })
  const { crossings, meetings, jumps, benches, issues } = result
  console.log({ crossings, meetings, jumps, benches, failures: issues.length })
  assert.equal(benches, 6)
  assert.ok(crossings >= 100)
  assert.deepEqual(errors, [])
  assert.deepEqual(issues.slice(0, 6), [])
} finally {
  await browser.close()
}
