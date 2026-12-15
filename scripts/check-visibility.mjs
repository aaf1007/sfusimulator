// Ensure room visibility produces the same image as drawing the whole floor.
// Use fixed daylight and capture both frames before animation advances.
import { launch, testSite } from './browser.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const b = await launch()
try {
  const page = await b.newPage({ viewport: { width: 338, height: 206 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 250))
  })
  await page.goto(testSite)
  await page.waitForFunction(() => window.ready)
  const list = await page.evaluate(() =>
    Object.values(window.qa.indoors)
      .filter((p) => p.rooms.some((r) => ['theatre', 'class', 'lab', 'seminar'].includes(r.type)))
      .map((p) => p.key),
  )
  const report = []
  for (let key of list) {
    if (process.argv.length > 2 && !process.argv.includes(key)) continue
    const rows = await page.evaluate(
      ({ key, full }) => {
        const { indoors, renderer, space } = window.qa
        const gl = renderer.getContext(),
          w = gl.drawingBufferWidth,
          h = gl.drawingBufferHeight
        const a = new Uint8Array(w * h * 4),
          b = new Uint8Array(w * h * 4)
        const values = []
        function check(id, draw) {
          window.qa.allRooms = false
          draw()
          const t1 = renderer.info.render.triangles
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a)
          window.qa.allRooms = true
          draw()
          const t2 = renderer.info.render.triangles
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b)
          let diff = 0,
            sum = 0
          for (let i = 0; i < a.length; i += 4) {
            const d =
              Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])
            if (d > 45) {
              diff++
              sum += d
            }
          }
          values.push({ key, id, diff, change: sum / (w * h * 3), t1, t2 })
        }
        const rooms = indoors[key].rooms.filter((r) =>
          ['class', 'lab', 'theatre', 'seminar'].includes(r.type),
        )
        for (const r of rooms) {
          if (!full && r.type !== 'theatre' && r !== rooms[0]) continue
          check(r.id, () => window.room(key, r.id))
          for (let [j, [x, z, yaw]] of (r.doors || [r.door]).entries()) {
            const s = Math.sin(yaw),
              c = Math.cos(yaw)
            check(r.id + ' door ' + j, () =>
              window.shot(x + s * 1.403, 1.626, z + c * 1.403, x - s * 4, 1.371, z - c * 4, 1, 83),
            )
            if (full)
              for (let side of [-1, 1]) {
                const u = x + c * side * 4.16 + s * 1.271,
                  v = z - s * side * 4.16 + c * 1.271
                if (!space.insidePlanBounds(u, v) || space.solid(u, 0, v, 0.244)) continue
                check(r.id + ' oblique ' + j + '/' + side, () =>
                  window.shot(u, 1.627, v, x, 1.365, z, 1, 79),
                )
              }
          }
        }
        return values
      },
      { key, full: !!process.env.ALL_ROOMS },
    )
    report.push(...rows)
  }
  const hits = report.filter((r) => r.diff > 25 && r.change > 0.046)
  const total = report.reduce((p, r) => p + r.t2, 0),
    shown = report.reduce((p, r) => p + r.t1, 0)
  console.log(
    report.length,
    'sight lines,',
    Math.round(100 * (1 - shown / total)) + '% fewer triangles,',
    hits.length,
    'issues',
  )
  if (hits.length) console.log(hits.slice(0, 10))
  writeFileSync('ref/sight-lines.json', JSON.stringify(report))
  assert.deepEqual(errors, [])
  assert.equal(hits.length, 0)
  assert.ok(total > 0)
} finally {
  await b.close()
}
