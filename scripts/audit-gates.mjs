import { launch, testSite } from './browser.mjs'
import fs from 'node:fs'
const b = await launch()
const folder = 'ref/gates'
fs.mkdirSync(folder, { recursive: true })
try {
  const [width, height] = (process.env.SIZE || '508x293').split('x').map(Number)
  const page = await b.newPage({ viewport: { width, height } })
  page.on('pageerror', (e) => console.log('ERROR', e.stack))
  await page.goto(testSite)
  await page.waitForFunction(() => window.ready)
  const doors = await page.evaluate(() => window.qa.entrances)
  const selected = process.argv.slice(2)
  for (const [i, d] of doors.entries()) {
    if (selected.length && !selected.some((s) => d.level.startsWith(s))) continue
    const key = String(i).padStart(2, '0') + '-' + d.level
    const img = await page.evaluate(async (i) => {
      const { entrances, space } = window.qa
      const { x, z, y, yaw } = entrances[i]
      let r = 1
      for (; r < 7; r += 0.34) {
        let u = x + r * Math.sin(yaw),
          v = z + r * Math.cos(yaw)
        if (space.solid(u, y + 1.25, v, 0.17, 0.45)) break
      }
      const u = x + r * Math.sin(yaw),
        v = z + r * Math.cos(yaw)
      window.shot(u, y + 1.875, v, x, y + 1.858, z, 0.39, 59)
      return document.querySelector('canvas').toDataURL('image/jpeg', 0.92)
    }, i)
    fs.writeFileSync(folder + '/' + key + '.jpg', Buffer.from(img.split(',')[1], 'base64'))
  }
} finally {
  await b.close()
}
