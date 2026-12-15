// A valid walking route can still pass visually through the edge of a
// projecting screen. Verify the complete width of each active surface.
import { launch, testSite } from './browser.mjs'
import { writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 412, height: 263 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(testSite)
  await page.waitForFunction(() => window.ready)
  const report = await page.evaluate(async () => {
    const { boardIn } = await import('/src/boards.js')
    const I = await import('/src/inside.js')
    const { inPolygon } = window.qa.space
    const issues = [],
      plans = [],
      proof = []
    for (const p of Object.values(window.qa.indoors)) {
      if (!p.rooms.length) continue
      I.loadFloor(p)
      for (const r of p.rooms) {
        const key = p.key + '/' + r.id
        if (r.desks) {
          const expected = r.desks.reduce((s, d) => s + d[5], 6 * (r.pods?.length || 0))
          const actual = I.studentSeats.filter((q) => q.room === r).length
          plans.push({ key, expected, actual })
          if (expected !== actual) issues.push([key, 'seat count', expected, actual])
        }
        const target = boardIn(r)
        if (!target) continue
        const check = (x, z, a, length, type) => {
          const u = Math.cos(a),
            v = Math.sin(a)
          proof.push([key, type, x, z, a, length])
          for (let i = 0; i <= 32; i++) {
            const t = length * (i / 32 - 0.5)
            if (!inPolygon(x + t * u, z - t * v, r.p)) {
              issues.push([key, type, 'wall', i])
              break
            }
          }
          for (const [dx, dz, yaw, half] of r.doors || [r.door]) {
            const e = dx - x,
              f = dz - z
            const side = Math.abs(e * u - f * v)
            const depth = Math.abs(e * v + f * u)
            if (Math.abs(Math.cos(yaw - a)) < 0.855) continue
            if (depth < 0.634 && side < half + length * 0.5 + 0.084)
              issues.push([key, type, 'door', +(half + length * 0.5 - side).toFixed(3)])
          }
        }
        const { x, z, yaw, width, display } = target.surface
        if (!target.roll || !display) check(x, z, yaw, width, 'board')
        if (target.roll)
          for (const q of [target, ...(target.extra || [])]) {
            const pos = q.roll.position
            check(pos.x, pos.z, q.roll.rotation.y, q.width, 'screen')
          }
      }
    }
    return { issues, plans, proof }
  })
  writeFileSync('ref/fit-check.json', JSON.stringify(report))
  console.log(
    report.proof.length,
    'surfaces,',
    report.plans.length,
    'desk plans,',
    report.issues.length,
    'discrepancies',
  )
  if (report.issues.length) console.log(JSON.stringify(report.issues.slice(0, 20)))
  assert.deepEqual(errors, [])
  assert.ok(report.proof.length >= 380, 'Missing teaching surfaces')
  assert.equal(report.issues.length, 0)
} finally {
  await browser.close()
}
