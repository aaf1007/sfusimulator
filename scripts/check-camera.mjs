// Follow camera at posts and piers: sprinting or walking sideways from
// rest while turning, a quick glance back while walking, uneven mouse
// turns, standing still, arrivals and the framing of a meeting.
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
  const { sprints, looks, meetings, issues } = await page.evaluate(async () => {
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
    // Sprint or walk sideways from rest, turning or not, at steady and
    // uneven frame rates. A pillar passed mid-turn must not throw the arm
    // back out, and no frame may jump it in either: not the first steps
    // beside a post, nor a dead stop against a wall.
    let sprints = 0
    for (const fast of [true, false])
      for (const [name, x, z, yaw, y] of spots)
        for (const hz of [20, 24, 60, 0])
          for (const zoom of [4.21, 7.76])
            for (const turn of [-Math.PI, -Math.PI / 2, 0, Math.PI / 2, Math.PI])
              for (const side of [-1, 1]) {
                place(x, y, z, yaw, zoom)
                let t = 0
                for (let i = 0; t < 3 - 1e-8; i++) {
                  const dt = 1 / (hz || [60, 30, 20, 24][i % 4])
                  const previous = p.distance
                  p.yaw += turn * dt
                  step(dt, side, 0, fast)
                  const change = p.distance - previous
                  const where = { name, fast, hz, zoom, turn, side, i, change }
                  if (lens()) issues.push({ cause: 'lens in wall', ...where })
                  if (change > 1) issues.push({ cause: 'arm released too fast', ...where })
                  if (-change > 1) issues.push({ cause: 'arm pulled in too fast', ...where })
                  t += dt
                }
                sprints++
              }
    // Walk on, glance aside and back, as a mouse drag delivers it at 60 Hz
    // over five frames each way. The look back past a post must not jump
    // the arm in either.
    let looks = 0
    for (const [name, x, z, yaw, y] of spots)
      for (const zoom of [4.21, 7.76])
        for (const side of [-1, 1]) {
          place(x, y, z, yaw, zoom)
          for (let i = 0; i < 120; i++) {
            if (i >= 15 && i < 20) p.yaw += (side * 0.4) / 5
            if (i >= 50 && i < 55) p.yaw -= (side * 0.4) / 5
            const previous = p.distance
            step(1 / 60, 0, 1)
            const change = p.distance - previous
            const where = { name, zoom, side, i, change }
            if (lens()) issues.push({ cause: 'lens in wall on a glance', ...where })
            if (-change > 1) issues.push({ cause: 'arm pulled in on a glance back', ...where })
          }
          looks++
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
    // An arrival settles the camera. It must not move once frames resume.
    for (const [name, x, z, yaw, y] of spots)
      for (const zoom of [4.21, 7.76]) {
        p.groundView = 'third'
        p.zoom = zoom
        game.go({ x, y, z, yaw, pitch: -0.17 })
        const settled = p.distance
        let drift = 0
        for (let i = 0; i < 60; i++) {
          step(1 / 60)
          drift = Math.max(drift, Math.abs(p.distance - settled))
        }
        if (drift > 0.01) issues.push({ cause: 'arrival view drifts', name, zoom, settled, drift })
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
    return { sprints, looks, meetings, issues }
  })
  console.log({ sprints, looks, meetings, failures: issues.length })
  assert.equal(sprints, 960)
  assert.equal(looks, 24)
  assert.equal(meetings, 24)
  assert.deepEqual(errors, [])
  assert.deepEqual(issues.slice(0, 6), [])
} finally {
  await browser.close()
}
