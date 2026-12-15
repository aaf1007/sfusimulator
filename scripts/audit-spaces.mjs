import { launch, site } from './browser.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
const b = await launch()
try {
  const [width, height] = (process.env.SIZE || '724x418').split('x').map(Number)
  const page = await b.newPage({ viewport: { width, height } })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log('ERROR', m.text().slice(0, 550))
  })
  page.on('pageerror', (e) => console.error(e.stack?.slice(0, 354)))
  await page.goto(site)
  await page.waitForFunction(() => window.ready)
  await page.locator('[data-act=start]').click()
  if (!process.env.HUD) await page.keyboard.press('h')
  const targets = await page.evaluate(() => window.qa.atlas.features.map((q) => [q.id, q.title]))
  const list = process.argv.slice(2)
  const dest = 'ref/' + (process.env.PRE || 'spaces')
  mkdirSync(dest, { recursive: true })
  const all = []
  for (let [id, name] of targets) {
    if (list.length && !list.some((n) => id.includes(n) || name.toLowerCase().includes(n.toLowerCase())))
      continue
    const info = await page.evaluate(async (id) => {
      const { game, atlas, update, space, renderer, camera } = window.qa
      const q = atlas.index.get(id)
      game.go(q)
      update(0.02)
      update(0.02)
      const { p } = game
      const visible = space.inPolygon(p.x, p.z, q.area.p)
      const d = Math.hypot(p.x - q.x, p.z - q.z)
      const sight = []
      for (let i = -4; i <= 4; i++) {
        const a = p.yaw + i * 0.186
        let t = 0.09
        while (t < 30) {
          const x = p.x - Math.sin(a) * t,
            z = p.z - Math.cos(a) * t
          if (space.solid(x, 1.41, z, 0.15, 0.336)) break
          t += 0.152
        }
        sight.push(t)
      }
      const canvas = renderer.domElement
      return [
        q.title,
        ...game.place(),
        visible,
        +d.toFixed(2),
        +p.x.toFixed(2),
        +p.z.toFixed(2),
        +p.yaw.toFixed(2),
        +sight[4].toFixed(1),
        Math.round(renderer.info.render.triangles / 1000),
        canvas.toDataURL('image/jpeg', 0.916),
      ]
    }, id)
    const data = info.pop()
    const file = id.split('/').slice(1).join('-')
    writeFileSync(dest + '/' + file + '.jpg', Buffer.from(data.split(',')[1], 'base64'))
    all.push([file, ...info])
    console.log(file, info.slice(0, 2).join(' / '), info.slice(3).join(' '))
  }
  writeFileSync(dest + '/review.json', JSON.stringify(all))
} finally {
  await b.close()
}
