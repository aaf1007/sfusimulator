// Compare the same spot across rooms, using the front wall and lectern floor as origin.
// name:roomID,eyeRight,eyeHeight,eyeDepth,lookRight,lookHeight,lookDepth,fov[,level]
import { launch, testSite } from './browser.mjs'
const browser = await launch()
try {
  const [width, height] = (process.env.SIZE || '850x552').split('x').map(Number)
  const page = await browser.newPage({ viewport: { width, height } })
  page.on('pageerror', (e) => {
    console.log(e.stack)
    process.exitCode = 1
  })
  await page.goto(testSite)
  await page.waitForFunction(() => window.ready)
  for (const arg of process.argv.slice(2)) {
    const [name, params] = arg.split(':')
    const photo = await page.evaluate((str) => {
      const [id, ...p] = str.split(',')
      const level =
        p[7] ||
        Object.keys(window.qa.indoors).find((k) => window.qa.indoors[k].rooms.some((r) => r.id === id))
      window.room(level, id)
      const room = window.qa.indoors[level].rooms.find((r) => r.id === id)
      const [fx, fz, a, w, d, rise, rows] = room.fit,
        c = Math.cos(a),
        s = Math.sin(a)
      const low = (room.offset || 0) - rise * (rows.length - 1)
      const point = (x, y, z) => [fx + c * x + s * z, low + y, fz - s * x + c * z]
      const [x, y, z, u, v, t, fov] = p.map(Number)
      window.shot(...point(x, y, z), ...point(u, v, t), 1, fov || 66)
      return document.querySelector('canvas').toDataURL('image/jpeg', 0.94)
    }, params)
    const { writeFileSync } = await import('node:fs')
    writeFileSync('ref/' + name + '.jpg', Buffer.from(photo.split(',')[1], 'base64'))
  }
} finally {
  await browser.close()
}
