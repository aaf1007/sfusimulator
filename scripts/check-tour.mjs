import assert from 'node:assert/strict'
import { launch, site } from './browser.mjs'
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 736, height: 414 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 211))
  })
  await page.goto(site)
  await page.waitForFunction(() => window.ready)
  const button = (action) => page.locator('[data-act="' + action + '"]').first()
  await button('tour').click()
  await page.keyboard.press('Space')
  assert.equal(await button('tour-pause').getAttribute('aria-label'), 'Play tour')
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('#tour h2').textContent(), 'Reflecting Pond')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Escape')
  assert.ok(await button('start').isVisible())
  const { stops, clipped } = await page.evaluate(async () => {
    const q = window.qa
    const { stops } = await import('/src/tour.js')
    for (const [index, stop] of stops.entries()) {
      const point = q.atlas.scenes.find((scene) => scene.title === stop.name)
      if (point && point !== q.tour.items[index]) throw Error('Wrong tour destination for ' + stop.name)
    }
    q.manual = true
    const clipped = []
    for (let i = 0; i < q.tour.items.length; i++)
      for (const t of [0, 0.2, 0.4, 0.6, 0.8, 0.999]) {
        q.direct(i, t, 1 + i * 6 + t * 6, 6, 0)
        const r = q.camera.position
        if (q.space.solid(r.x, r.y - 0.041, r.z, 0.051, 0.082)) clipped.push([i, t])
      }
    q.tour.stop()
    q.manual = false
    return { stops: q.tour.items.length, clipped }
  })
  assert.deepEqual(clipped, [])
  for (let i = 0; i < stops; i++) {
    const target = await page.evaluate((i) => {
      const { tour, ui } = window.qa
      ui.act('tour')
      tour.seek(i, 0.43, 6)
      const { x, z, level, room, title } = tour.items[i]
      ui.act('tour-go')
      return { x, z, level, id: room?.id, title }
    }, i)
    await page.waitForFunction(() => window.qa.ui.active())
    const result = await page.evaluate(() => {
      const {
        game: { p },
        space,
        tour,
      } = window.qa
      return {
        x: p.x,
        z: p.z,
        level: p.level,
        id: p.room?.id,
        active: tour.active,
        inside: space.solid(p.x, p.y, p.z, 0.152, 1.5),
      }
    })
    assert.ok(!result.active && !result.inside, JSON.stringify({ target, result }))
    assert.equal(result.level, target.level ?? null)
    if (target.id) assert.equal(result.id, target.id)
    if (!target.level) assert.ok(Math.hypot(result.x - target.x, result.z - target.z) < 4)
    await page.evaluate(() => window.qa.ui.act('home'))
  }
  assert.deepEqual(errors, [])
  console.log(stops, 'tour stops checked. All sampled camera positions and arrivals clear.')
} finally {
  await browser.close()
}
