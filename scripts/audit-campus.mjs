import { launch, site } from './browser.mjs'
import fs from 'node:fs'
const b = await launch()
const out = 'ref'
fs.mkdirSync(out, { recursive: true })
try {
  const [width, height] = (process.env.SIZE || '940x554').split('x').map(Number)
  const p = await b.newPage({ viewport: { width, height } })
  p.on('pageerror', (e) => console.log(e.stack))
  await p.goto(process.env.URL || site)
  await p.waitForFunction(() => window.ready)
  await p.locator('[data-act=start]').first().click()
  if (!process.env.HUD) await p.keyboard.press('h')
  const list = await p.evaluate(() => window.qa.atlas.scenes.map((s) => s.key))
  if (process.env.DAY) await p.evaluate((day) => (window.qa.settings.day = +day), process.env.DAY)
  await p.waitForTimeout(1050)
  for (let key of list) {
    const path = out + '/' + (process.env.PRE || 'site') + key + '.jpg'
    if (process.argv.length > 2 && !process.argv.slice(2).includes(key)) continue
    await p.evaluate((key) => {
      let { game, atlas } = window.qa
      game.go(atlas.index.get('point/' + key))
    }, key)
    await p.waitForTimeout(300)
    const info = await p.evaluate(() => {
      let {
        game: { p },
        atlas,
        renderer: r,
        space,
      } = window.qa
      return [
        atlas.place(p.x, p.z)[0],
        p.x,
        p.z,
        p.y.toFixed(2),
        space.solid(p.x, p.y, p.z),
        r.info.render.calls,
        Math.round(r.info.render.triangles / 1e3),
      ].join(' ')
    })
    console.log(key, info)
    await p.screenshot({ path, quality: 95 })
  }
} finally {
  await b.close()
}
