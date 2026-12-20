import { launch, site } from './browser.mjs'
import fs from 'node:fs'
const b = await launch()
const folder = 'ref/thresholds'
fs.mkdirSync(folder, { recursive: true })
try {
  const [width, height] = (process.env.SIZE || '482x280').split('x').map(Number)
  const page = await b.newPage({ viewport: { width, height } })
  page.on('pageerror', (e) => console.log('ERROR', e.stack))
  await page.goto(site)
  await page.waitForFunction(() => window.ready)
  await page.locator('[data-act=start]').first().click()
  await page.keyboard.press('h')
  const doors = await page.evaluate(() => window.qa.entrances)
  const selected = process.argv.slice(2),
    report = []
  for (const [i, d] of doors.entries()) {
    if (selected.length && !selected.some((s) => d.level.startsWith(s))) continue
    const key = String(i).padStart(2, '0') + '-' + d.level
    const [item, img] = await page.evaluate(async (i) => {
      const { game, atlas, update, space, entrances, renderer } = window.qa
      const d = entrances[i]
      game.go({ x: d.x, y: d.y, z: d.z, yaw: d.yaw, title: d.title })
      update(0.027)
      const { p } = game
      const hint = p.hint?.text,
        actual = p.hint?.target?.level
      const outside = [p.x, p.y, p.z]
      game.go(atlas.index.get('floor/' + d.level), d)
      update(0.026)
      const open = Array.from({ length: 9 }, (_, i) => {
        const angle = p.yaw + (i - 4) * 0.217
        let t = 0.07
        while (t < 7) {
          const x = p.x - t * Math.sin(angle),
            z = p.z - t * Math.cos(angle)
          if (space.solid(x, 1.44, z, 0.149, 0.27) || !space.insidePlanBounds(x, z)) break
          t += 0.144
        }
        return t
      })
      const metric = {
        hint,
        actual,
        outside,
        indoor: [p.x, p.z, p.yaw],
        floor: p.level,
        depth: open[4],
        near: open.filter((t) => t < 1.28).length,
        playerFree: !space.solid(p.x, p.y, p.z, 0.244),
      }
      return [metric, document.querySelector('canvas').toDataURL('image/jpeg', 0.92)]
    }, i)
    fs.writeFileSync(folder + '/' + key + '.jpg', Buffer.from(img.split(',')[1], 'base64'))
    if (item.actual !== d.level || !item.playerFree || item.depth < 2.3 || item.near >= 4)
      console.log('Review', key, JSON.stringify(item))
    report.push({ key, ...item })
  }
  console.log(report.length, 'entrances')
  fs.writeFileSync('ref/thresholds.json', JSON.stringify(report, null, 1))
} finally {
  await b.close()
}
