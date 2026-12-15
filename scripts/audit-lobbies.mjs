import { launch, site } from './browser.mjs'
import fs from 'node:fs'
const b = await launch()
const folder = 'ref/lobbies'
fs.mkdirSync(folder, { recursive: true })
try {
  const [width, height] = (process.env.SIZE || '420x244').split('x').map(Number)
  const p = await b.newPage({ viewport: { width, height } })
  p.on('pageerror', (e) => console.log(e.stack))
  await p.goto(site)
  await p.waitForFunction(() => window.ready)
  await p.locator('[data-act=start]').first().click()
  await p.keyboard.press('h')
  const list = await p.evaluate(() => window.qa.atlas.levels.map((s) => s.level))
  const selected = process.argv.slice(2)
  const checks = []
  for (let key of list) {
    if (selected.length && !selected.some((s) => key.startsWith(s))) continue
    const [info, url] = await p.evaluate(async (key) => {
      const { game, atlas, update, renderer, space } = window.qa
      let item = atlas.index.get('floor/' + key)
      const t = performance.now()
      game.go(item)
      update(0.032)
      const { p } = game
      const info = {
        key,
        x: p.x,
        z: p.z,
        yaw: p.yaw,
        calls: renderer.info.render.calls,
        t: Math.round(performance.now() - t),
        textures: renderer.info.memory.textures,
        geometries: renderer.info.memory.geometries,
      }
      const img = document.querySelector('canvas').toDataURL('image/jpeg', 0.88)
      return [info, img]
    }, key)
    fs.writeFileSync(folder + '/' + key + '.jpg', Buffer.from(url.split(',')[1], 'base64'))
    checks.push(info)
  }
  fs.writeFileSync('ref/lobbies.json', JSON.stringify(checks, null, 1))
  console.log(
    'Lobbies',
    checks.length,
    'slowest',
    checks
      .sort((a, b) => b.t - a.t)
      .slice(0, 3)
      .map((k) => [k.key, k.t]),
    'maximum textures',
    Math.max(...checks.map((k) => k.textures)),
  )
} finally {
  await b.close()
}
