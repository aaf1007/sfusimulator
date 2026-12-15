import { launch, testSite } from './browser.mjs'
import { writeFileSync } from 'node:fs'
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 400, height: 267 } })
  await page.goto(testSite)
  await page.waitForFunction(() => window.ready)
  const ids = process.argv.slice(2)
  const result = await page.evaluate(async (ids) => {
    const I = await import('/src/inside.js')
    const { sample, component } = await import('/src/navigation.js')
    const { roomAt, roomHeight } = window.qa.space
    const result = []
    for (const p of Object.values(window.qa.indoors)) {
      const rooms = p.rooms.filter((q) => ids.includes(q.id))
      if (!rooms.length) continue
      I.loadFloor(p)
      const g = I.walkGrid
      for (const r of rooms) {
        const [x, z, a, , d] = r.fit
        const [u, v, da] = r.door
        const n = component(g, u + 0.63 * Math.sin(da), v + 0.63 * Math.cos(da))
        const f = document.createElement('canvas')
        const s = 16
        f.width = 28 * s
        f.height = Math.ceil((d + 2) * s)
        const ctx = f.getContext('2d')
        for (let i = 0; i < f.width; i++)
          for (let j = 0; j < f.height; j++) {
            const l = i / s - 14,
              o = j / s - 1
            const xx = x + l * Math.cos(a) + o * Math.sin(a),
              zz = z - l * Math.sin(a) + o * Math.cos(a)
            const k = sample(g, xx, zz)
            ctx.fillStyle =
              roomAt(xx, zz) !== r
                ? '#302932'
                : !g.data[k]
                  ? '#caf4fa'
                  : g.parts[k] === n
                    ? '#3c736e'
                    : '#c96569'
            ctx.fillRect(i, j, 1, 1)
          }
        const bad = []
        for (let c of I.studentSeats)
          if (c.room === r) {
            const i = (14 + (c.x - x) * Math.cos(a) - (c.z - z) * Math.sin(a)) * s
            const j = (1 + (c.x - x) * Math.sin(a) + (c.z - z) * Math.cos(a)) * s
            const mismatch = Math.abs(roomHeight(r, c.x, c.z) + 1.18 - c.y) > 0.015
            ctx.fillStyle = mismatch ? '#e11914' : '#295daa'
            if (mismatch) bad.push([i, j, c.y])
            ctx.fillRect(i - 2, j - 2, 4, 4)
          }
        result.push([r.id, f.toDataURL('image/jpeg', 0.94), bad.length])
      }
    }
    return result
  }, ids)
  for (const [name, img, bad] of result) {
    writeFileSync('ref/aisle' + name + '.jpg', Buffer.from(img.split(',')[1], 'base64'))
    console.log(name, bad)
  }
} finally {
  await browser.close()
}
