// Follow camera at posts and piers: turning while sprinting sideways,
// uneven mouse turns, standing still and the framing of a meeting.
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
  const { sprints, meetings, issues } = await page.evaluate(async () => {
    const { studentInView } = await import('/src/player-view.js')
    const { tagHeight } = await import('/src/student.js')
    const { game, space, camera } = window.qa
    window.qa.manual = true
    const { p } = game
    const issues = []
    const lens = () => {
      const c = camera.position
      return space.solid(c.x, c.y - 0.08, c.z, 0.083, 0.16, c.y)
    }
    const step = (dt, x = 0, z = 0, fast = false) => game.update(dt, 0, { x, z, rise: 0, fast })
    const place = (x, y, z, yaw, zoom) => {
      p.groundView = 'third'
      game.go({ x, y, z, yaw, pitch: -0.17 })
      p.pitch = -0.17
      p.zoom = zoom
      for (let i = 0; i < 45; i++) step(1 / 30)
    }
    // Posts and piers within a stride of the player.
    const spots = [
      ['balcony', -163, 13.6, Math.PI, -2.688],
      ['Blusson', 259, -70, Math.PI, 3.12],
      ['SECB', 346.8, 132, Math.PI / 2, -7.32],
      ['SUB bridge', -96.79, 65.598, 0, 2.23],
      ['red gallery', -6.31, -99.7, 0, -6.33],
      ['blue gallery', -13, -99.62, 0, -3.51],
    ]
    // Turn while sprinting sideways. A pillar passed mid-turn must not
    // throw the arm back out, and once the sprint is under way the
    // arm must not jump in either. A sprint started from rest right
    // beside a post, or stopped dead by a wall, can still need a cut.
    let sprints = 0
    for (const [name, x, z, yaw, y] of spots)
      for (const hz of [20, 24, 60])
        for (const zoom of [4.21, 7.76])
          for (const turn of [-Math.PI, -Math.PI / 2, Math.PI / 2, Math.PI])
            for (const side of [-1, 1]) {
              place(x, y, z, yaw, zoom)
              const dt = 1 / hz
              const frames = []
              for (let i = 0; i < hz * 3; i++) {
                const previous = p.distance
                p.yaw += turn * dt
                step(dt, side, 0, true)
                frames.push({ change: p.distance - previous, speed: Math.hypot(p.vx, p.vz) })
                if (lens()) issues.push({ cause: 'lens in wall', name, hz, zoom, turn, side, i })
              }
              // Frames near a sudden stop against a wall are exempt.
              const span = Math.ceil(0.25 * hz)
              const stopped = frames.map((f, i) =>
                frames.slice(Math.max(0, i - span), i).some((g) => f.speed < 0.5 * g.speed),
              )
              const nearStop = (i) => stopped.slice(Math.max(0, i - span), i + span + 1).some(Boolean)
              for (const [i, { change }] of frames.entries()) {
                const where = { name, hz, zoom, turn, side, i, change }
                if (change > 1) issues.push({ cause: 'arm released too fast', ...where })
                if (-change > 1 && i * dt >= 0.2 && !nearStop(i))
                  issues.push({ cause: 'arm pulled in too fast', ...where })
              }
              sprints++
            }
    // Hold still after uneven mouse turns and a flick. The arm settles
    // and then stays put, without breathing in and out.
    for (const [name, x, z, yaw, y] of spots)
      for (const hz of [24, 60])
        for (const zoom of [4.21, 7.76])
          for (const look of ['jitter', 'flick']) {
            place(x, y, z, yaw, zoom)
            const dt = 1 / hz
            for (let i = 0; i < hz; i++) {
              p.yaw += look === 'flick' ? (i === 3 ? 0.4 : 0) : (i % 2) * 2.4 * dt
              step(dt)
            }
            for (let i = 0; i < hz; i++) step(dt)
            const rest = p.distance
            let drift = 0
            for (let i = 0; i < hz; i++) {
              step(dt)
              drift = Math.max(drift, Math.abs(p.distance - rest))
            }
            if (drift > 0.002)
              issues.push({ cause: 'arm moves while standing', name, hz, zoom, look, drift })
          }
    // A meeting chooses its view with a settled camera. The same view
    // must hold, with face and name on screen, once the frames resume.
    const V = camera.position.constructor
    const screen = new V()
    let meetings = 0
    for (const [name, x, z, , y] of [
      ...spots,
      ['SECB east', 346.17, 142.27, 0, undefined],
      ['SECB west', 306.51, 142.27, 0, undefined],
    ]) {
      const fy = space.footing(x, z, y)
      const friend = { x, z, y: fy, a: 0, mode: 0 }
      const head = new V(x, fy + 1.55, z)
      const tag = new V(x, tagHeight(friend, x, fy, z), z)
      for (const slot of [1, 3, 5]) {
        game.meet(friend, slot, [friend])
        step(1 / 30)
        const framed = camera.position.clone()
        for (let i = 0; i < 8; i++) step(1 / 30)
        camera.updateMatrixWorld()
        const moved = framed.distanceTo(camera.position)
        const visible = studentInView(camera, head, screen, 0.16) && studentInView(camera, tag, screen)
        if (moved > 0.01 || !visible)
          issues.push({ cause: 'meeting view drifts', name, slot, moved, visible })
        meetings++
      }
    }
    return { sprints, meetings, issues }
  })
  console.log({ sprints, meetings, failures: issues.length })
  assert.equal(sprints, 288)
  assert.equal(meetings, 24)
  assert.deepEqual(errors, [])
  assert.deepEqual(issues.slice(0, 6), [])
} finally {
  await browser.close()
}
