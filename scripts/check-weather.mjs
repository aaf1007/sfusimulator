import assert from 'node:assert/strict'
import { launch, testSite } from './browser.mjs'

const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 752, height: 446 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 204))
  })
  await page.goto(testSite)
  await page.waitForFunction(() => window.ready)
  const result = await page.evaluate(() => {
    const { scene, time, renderer } = window.qa
    time.value = 5.34
    const particles = scene.getObjectByName('Precipitation')
    const canvas = document.createElement('canvas'),
      source = renderer.domElement
    canvas.width = source.width
    canvas.height = source.height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    function photo(on, view) {
      if (on) particles.layers.enable(0)
      else particles.layers.disable(0)
      window.shot(...view)
      ctx.drawImage(source, 0, 0)
      return ctx.getImageData(0, 0, canvas.width, canvas.height).data
    }
    function changed(a, b) {
      let n = 0
      for (let i = 0; i < a.length; i += 4)
        if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 22)
          n++
      return n
    }
    const amount = (view) => changed(photo(false, view), photo(true, view))
    const pond = [-20.3, 1.83, 17, -42.4, 4, -41.8, 0.39, 55]
    const snow = amount([...pond, 3])
    const rain = amount([-104, -4.1, 3, -162, -2.4, 0, 2, 69, 2])
    const sheltered = amount([-58, 3.59, -12, -59.8, 4, -23.2, 0.39, 54, 3])
    const mall = amount([-166, -3.37, 0, -174, -3.421, 0, 0.39, 53, 3])
    const clear = amount([...pond, 0])
    const fog = changed(photo(true, [...pond, 0]), photo(true, [...pond, 1]))
    return { snow, rain, sheltered, mall, clear, fog }
  })
  console.log('Changed pixels', result)
  assert.deepEqual(errors, [])
  assert.ok(result.snow > 400 && result.rain > 400 && result.fog > 18000)
  assert.ok(result.mall < result.snow * 0.19)
  assert.ok(result.sheltered < result.snow * 0.19 && result.clear === 0)
} finally {
  await browser.close()
}
