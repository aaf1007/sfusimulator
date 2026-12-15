// Benchmark a full pan with moving reflections. Use the unthrottled dev build.
import { launch, site } from './browser.mjs'
const browser = await launch()
try {
  const [width, height] = (process.env.SIZE || '1440x900').split('x').map(Number)
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: Number(process.env.DPR || 1),
  })
  await page.goto(site)
  await page.waitForFunction(() => window.ready)
  await page.locator('[data-act=start]').click()
  await page.keyboard.press('h')
  const places = process.argv.slice(2)
  for (const spot of places.length ? places : ['pond', 'mall', 'rotunda']) {
    const q = await page.evaluate(
      async ({ spot, quality, period }) => {
        const { game, settings, atlas, renderer } = window.qa
        settings.quality = quality
        window.dispatchEvent(new Event('resize'))
        game.go(atlas.scenes.find((q) => q.key === spot) || atlas.search(spot)[0])
        const start = game.p.yaw
        const frame = () => new Promise((r) => requestAnimationFrame(r))
        for (let i = 0; i < 26; i++) {
          game.p.yaw = start + (i * 2 * Math.PI) / 26
          await frame()
        }
        game.p.yaw = start
        await new Promise((r) => setTimeout(r, 350))
        const times = []
        let tris = 0,
          calls = 0,
          first = await frame(),
          last = first
        while (last - first < period) {
          game.p.yaw = start + ((last - first) / period) * 2 * Math.PI
          const now = await frame()
          times.push(now - last)
          last = now
          calls += renderer.info.render.calls
          tris += renderer.info.render.triangles
        }
        times.sort((a, b) => a - b)
        return {
          fps: +((1000 * times.length) / (last - first)).toFixed(1),
          p95: Math.round(times[Math.floor(0.95 * times.length)]),
          calls: Math.round(calls / times.length),
          triangles: Math.round(tris / times.length),
        }
      },
      { spot, quality: process.env.QUALITY || 'Balanced', period: Number(process.env.MS || 2400) },
    )
    console.log(spot, JSON.stringify(q))
  }
} finally {
  await browser.close()
}
