// A seat change must show the correct parallax immediately, even when the
// previous image is too recent for the normal refresh schedule.
import assert from 'node:assert/strict'
import { launch, testSite } from './browser.mjs'

const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 322, height: 194 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(testSite)
  await page.waitForFunction(() => window.ready)
  const result = await page.evaluate(async () => {
    const { aqMullions } = await import('/src/windows.js')
    const { indoors, space, renderer } = window.qa
    const gl = renderer.getContext(),
      w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight
    const first = new Uint8Array(w * h * 4),
      fresh = new Uint8Array(w * h * 4)
    const issues = [],
      skipped = []
    let strips = 0,
      posts = 0
    for (const r of indoors['AQ-05'].rooms)
      for (const view of [r.window, r.corner]) {
        if (!view) continue
        const bars = aqMullions(r, view)
        if (!bars.length || bars.some((q, i) => i > 0 && Math.abs(q - bars[i - 1] - 1.524) > 0.005))
          issues.push([r.id, 'mullion grid'])
        strips++
        posts += bars.length
      }
    let now = performance.now(),
      count = 0
    Object.defineProperty(performance, 'now', { value: () => now, configurable: true })
    let corners = 0
    function checkFrame(to, name) {
      now += 5
      window.shot(...to)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, first)
      now += 1000
      window.shot(...to)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, fresh)
      let diff = 0
      for (let i = 0; i < first.length; i += 4) {
        const error =
          Math.abs(first[i] - fresh[i]) +
          Math.abs(first[i + 1] - fresh[i + 1]) +
          Math.abs(first[i + 2] - fresh[i + 2])
        if (error > 12) diff++
      }
      if (diff > 4) issues.push([name, diff])
      count++
    }
    try {
      for (const [level, plan] of Object.entries(indoors))
        for (const r of plan.rooms) {
          if (!r.window) continue
          const name = level + '/' + r.id
          const [x, z, yaw, , , , y = 1.73] = r.window
          const [cx, cz] = r.mid
          let to = null
          for (const d of [0.886, -0.886, 0.624, -0.624]) {
            const px = cx + d * Math.cos(yaw),
              pz = cz - d * Math.sin(yaw)
            if (!space.inPolygon(px, pz, r.p)) continue
            to = [px, 1.63, pz, x, y, z, 1, 68]
            break
          }
          if (!to) {
            skipped.push(name)
            continue
          }
          now += 1000
          window.room(level, r.id, 'w')
          checkFrame(to, name)
          if (r.corner) {
            // A short move can change the view through both sides of a
            // corner room before the second pane's next scheduled refresh.
            const u = to[0] - 0.25 * Math.cos(yaw),
              v = to[2] + 0.25 * Math.sin(yaw)
            if (space.inPolygon(u, v, r.p)) {
              checkFrame([u, 1.63, v, x, y, z, 1, 68], name + ' corner')
              corners++
            }
          }
        }
    } finally {
      delete performance.now
    }
    return { count, skipped, issues, strips, posts, corners }
  })
  console.log(
    result.count,
    'window jumps,',
    result.issues.length,
    'stale views. Skipped',
    result.skipped,
  )
  if (result.issues.length) console.log(result.issues.slice(0, 20))
  assert.deepEqual(errors, [])
  console.log(result.posts, 'AQ window posts along', result.strips, 'glazed walls')
  assert.equal(result.strips, 36)
  assert.ok(result.corners >= 3)
  assert.ok(result.count >= 147)
  assert.equal(result.issues.length, 0)
} finally {
  await browser.close()
}
