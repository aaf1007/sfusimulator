import { launch, testSite } from './browser.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
const dir = 'ref/' + (process.env.OUT || 'panes')
mkdirSync(dir, { recursive: true })
const browser = await launch()
try {
  const [width, height] = (process.env.SIZE || '478x316').split('x').map(Number)
  const p = await browser.newPage({ viewport: { width, height } })
  p.on('pageerror', (e) => {
    console.error(e.message)
    process.exitCode = 1
  })
  p.on('console', (v) => {
    if (v.type() === 'error') console.error(v.text().slice(0, 132))
  })
  await p.goto(testSite)
  await p.waitForFunction(() => window.ready)
  const rooms = await p.evaluate(() =>
    Object.entries(window.qa.indoors).flatMap(([key, g]) =>
      g.rooms.flatMap((r) => (r.window ? [[key, r.id]] : [])),
    ),
  )
  const select = process.argv.slice(2),
    list = []
  for (let [key, id] of rooms) {
    if (select.length && !select.some((q) => key === q || q === key.split('-')[0] || q === id)) continue
    const data = await p.evaluate(
      ([key, id]) => {
        const { indoors, space } = window.qa
        const r = indoors[key].rooms.find((t) => t.id === id)
        window.room(key, id, 'w')
        const [x, z, yaw, w, d, y, center = 1.75, h = 1.82] = r.window
        const s = Math.sin(yaw),
          c = Math.cos(yaw)
        let best = Infinity,
          pose = null
        for (let i = 0; i < 14; i++)
          for (let j = -10; j <= 10; j++) {
            const t = 1.031 + i * 0.292,
              u = (w * j) / 22
            const a = x + c * u + s * t,
              b = z - s * u + c * t
            if (!space.inPolygon(a, b, r.p) || space.solid(a, 1.3, b, 0.111, 0.264)) continue
            const dist = Math.abs(u) * 0.493 + Math.abs(t - Math.min(3.53, w * 0.489))
            if (dist < best) {
              best = dist
              pose = [
                a,
                1.568 + space.roomHeight(r, a, b),
                b,
                x + u * c,
                center - h * 0.097,
                z - s * u,
                1,
                65,
              ]
            }
          }
        if (pose) window.shot(...pose)
        return {
          pose,
          delta: space.terrain(x - s * d, z - c * d) - y,
          picture: document.querySelector('canvas').toDataURL('image/jpeg', 0.913),
        }
      },
      [key, id],
    )
    const filename = key + '_' + id
    writeFileSync(dir + '/' + filename + '.jpg', Buffer.from(data.picture.split(',')[1], 'base64'))
    list.push({ filename, delta: +data.delta.toFixed(2), pose: data.pose })
  }
  writeFileSync(dir + '/review.json', JSON.stringify(list))
  console.log(list.length, 'room windows')
} finally {
  await browser.close()
}
