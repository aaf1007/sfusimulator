// Compare the terrain with all triangles rendered against the same view
// using sector culling, including the secondary camera at the pond.
import { launch, testSite } from './browser.mjs'
import assert from 'node:assert/strict'

const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 544, height: 312 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(testSite)
  await page.waitForFunction(() => window.ready)
  const results = await page.evaluate(() => {
    const { scene, renderer } = window.qa
    const terrain = scene.getObjectByName('Lower Mainland')
    const gl = renderer.getContext(),
      w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight
    const base = new Uint8Array(w * h * 4),
      actual = new Uint8Array(w * h * 4)
    const report = []
    function render(p, cull, pixels) {
      terrain.userData.cull = cull
      window.shot(-29, 10, -5, -30, -1, -2, 3, 88)
      window.shot(...p)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      return terrain.geometry.drawRange.count
    }
    const poses = [
      [-12, 2.1, 5, -36, 1.2, -2, 1, 60],
      [-19, 3.7, 15, -37, 0, 9, 1, 61, 2],
      [-45, 1.1, 15, -24, 2, -10, 3, 64],
      [-48, 4, -34, -20, 1, 7, 3, 89],
      [-30, 0.248, -32, -32, 0.22, -3, 2, 79, 2],
      [-31, 63, 0, -31, 1, -2, 1, 54],
      [-21, 0.624, 3, -23, 1, 18, 2, 71, 2],
      [-18, 1.6, 0, -18, 1.4, -70, 1, 56],
      [16, 82, 45, 12, 140, 45, 1, 55],
    ]
    const places = [
      [15, 84, 65],
      [-60, 159, 150],
      [800, 137, -353],
      [-1195, 191, -360],
      [305, 134, 612],
      [-900, 195, 648],
    ]
    for (let i = 0; i < 24; i++) {
      const [x, y, z] = places[i % places.length],
        a = i * 2.4
      poses.push([
        x,
        y,
        z,
        x + Math.sin(a) * 134,
        y + ((i % 5) - 2) * 30,
        z + Math.cos(a) * 134,
        i % 5,
        42 + (i % 4) * 17,
      ])
    }
    for (const [i, p] of poses.entries()) {
      const total = render(p, false, base)
      const fraction = render(p, true, actual) / total
      let different = 0
      for (let j = 0; j < actual.length; j += 4) {
        const delta =
          Math.abs(actual[j] - base[j]) +
          Math.abs(actual[j + 1] - base[j + 1]) +
          Math.abs(actual[j + 2] - base[j + 2])
        if (delta > 12) different++
      }
      report.push({ i, different, fraction })
    }
    return report
  })
  const ratio = results.reduce((s, v) => s + v.fraction, 0) / results.length
  console.log(
    results.length,
    'regional views,',
    results.reduce((s, v) => s + v.different, 0),
    'changed pixels,',
    Math.round((1 - ratio) * 100) + '% skipped',
  )
  assert.deepEqual(errors, [])
  assert.deepEqual(
    results.filter((r) => r.different > 2),
    [],
  )
  assert.ok(ratio > 0 && ratio < 0.7)
} finally {
  await browser.close()
}
