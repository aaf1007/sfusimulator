import assert from 'node:assert/strict'
import { launch, testSite } from './browser.mjs'
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 280 } })
  await page.goto(testSite)
  await page.waitForFunction(() => window.ready)
  const report = await page.evaluate(async () => {
    const { benches } = await import('/src/garden.js')
    const { outdoorInteraction } = await import('/src/explore.js')
    const { space } = window.qa
    let desks = 0,
      stadium = 0
    const bad = []
    for (const [i, b] of benches.entries()) {
      const { x, y, z, angle } = b
      if (b.desk) desks++
      if (b.stadium) stadium++
      const floor = y - 1.18
      let approach
      if (!Number.isFinite(x + y + z + angle)) {
        bad.push([i, 'invalid', b])
        continue
      }
      if (space.solid(x, y - 0.1, z, 0.096, 0.242)) bad.push([i, 'head', x, y, z])
      for (let r = 0.036; !approach && r < 1.478; r += 0.081) {
        for (let t = 0; t < 35; t++) {
          const a = angle + (2 * Math.PI * t) / 35
          const u = x - r * Math.sin(a),
            v = z - r * Math.cos(a),
            level = space.floorAt(u, v)
          if (Math.abs(level - floor) > 0.415 || space.solid(u, level, v, 0.272)) continue
          if (outdoorInteraction({ x: u, y: level, z: v })?.target !== b) continue
          approach = [u, v]
          break
        }
      }
      if (!approach) bad.push([i, 'approach', x, y, z])
    }
    return { seats: benches.length, desks, stadium, bad }
  })
  const { bad, ...info } = report
  console.log(
    info,
    'Issues',
    bad.length,
    Object.fromEntries(
      ['invalid', 'head', 'approach'].map((t) => [t, bad.filter((r) => r[1] === t).length]),
    ),
  )
  if (bad.length) console.log(bad.slice(0, 13))
  assert.ok(info.seats > 690 && info.stadium >= 160 && info.desks > 70)
  assert.deepEqual(bad.slice(0, 2), [])
} finally {
  await browser.close()
}
