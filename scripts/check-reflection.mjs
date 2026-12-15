// Compare cropped reflections with complete renders from both sides of
// the pond, near the surface, in flight, and with rain disturbing the water.
import { launch, testSite } from './browser.mjs'
import assert from 'node:assert/strict'
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 512, height: 318 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(testSite)
  await page.waitForFunction(() => window.ready)
  const results = await page.evaluate(() => {
    const { renderer, water } = window.qa
    const gl = renderer.getContext(),
      w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight
    const first = new Uint8Array(w * h * 4),
      second = new Uint8Array(w * h * 4)
    const target = water.getRenderTarget()
    const report = []
    const render = (data, p) => {
      window.shot(...p)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data)
    }
    const poses = [
      [-12, 2.1, 5, -36, 1.2, -2, 1, 60],
      [-19, 3.7, 15, -37, 0, 9, 1, 61, 2],
      [-45, 1.1, 15, -24, 2, -10, 3, 64],
      [-37, 6, 12, -41, 0, 11, 1, 59],
      [-48, 4, -34, -20, 1, 7, 3, 89],
      [5, 25, -3, -37, 0, -17, 2, 62],
      [-18, 1.6, 0, -18, 1.4, -70, 1, 56],
      [-20, 12, 36, -26, 3, 0, 4, 56],
      [-30, 0.248, -32, -32, 0.22, -3, 2, 79, 2],
      [-30, 4, 0, -25, 1, -14, 3, 100],
      [-31, 63, 0, -31, 1, -2, 1, 54],
      [-21, 0.624, 3, -23, 1, 18, 2, 71, 2],
    ]
    for (let i = 0; i < poses.length; i++) {
      const p = poses[i]
      const away = [-29, 10, -5, -30, -1, -2, 3, 88]
      water.userData.crop = true
      window.shot(...away)
      render(first, p)
      const area = (target.scissor.z * target.scissor.w) / (target.width * target.height)
      water.userData.crop = false
      window.shot(...away)
      render(second, p)
      let different = 0
      for (let j = 0; j < first.length; j += 4) {
        const delta =
          Math.abs(first[j] - second[j]) +
          Math.abs(first[j + 1] - second[j + 1]) +
          Math.abs(first[j + 2] - second[j + 2])
        if (delta > 30) different++
      }
      report.push({ i, different, area })
    }
    return report
  })
  console.log(
    results.length,
    'pond views,',
    results.reduce((s, v) => s + v.different, 0),
    'changed pixels',
  )
  assert.deepEqual(errors, [])
  assert.ok(results.some((r) => r.area > 0 && r.area < 0.5))
  assert.deepEqual(
    results.filter((r) => r.different > 12),
    [],
  )
} finally {
  await browser.close()
}
