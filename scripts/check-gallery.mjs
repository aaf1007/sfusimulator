import { launch, site } from './browser.mjs'
const b = await launch()
try {
  const page = await b.newPage({ viewport: { width: 895, height: 532 } })
  page.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  await page.goto(site)
  await page.waitForFunction(() => window.ready)
  await page.locator('[data-act=start]').click()
  await page.keyboard.press('h')
  const capture = process.env.CAPTURE
  const ids = await page.evaluate(() =>
    window.qa.atlas.byCode.AQ.doors.flatMap((d, i) => (d.gallery ? [i] : [])),
  )
  if (ids.length !== 8) throw Error('Expected eight garden entrances')
  for (let id of ids) {
    const result = await page.evaluate(async (id) => {
      const { game, atlas, space } = window.qa
      const { p } = game,
        door = atlas.byCode.AQ.doors[id]
      const { guidance } = await import('/src/guide.js')
      const guide = guidance(game, atlas, null)
      const update = () => game.update(0.016, 0, { x: 0, z: 0, fast: false, rise: 0 })
      const issues = []
      for (const dest of ['AQ-05', 'AQ-03']) {
        const pin = atlas.index.get('floor/' + dest)
        game.go({ x: door.x, z: door.z, yaw: door.yaw })
        update()
        if (p.hint?.target !== door) issues.push('other door')
        game.act(pin)
        update()
        if (p.level !== 'AQ-04' || Math.abs(p.y) > 0.001 || space.solid(p.x, p.y, p.z, 0.238))
          issues.push('landing')
        const info = guide.run(pin)
        if (info.act || !p.path?.length) issues.push('missing ' + dest + ' path')
        if (p.hint?.type !== 'exit' || p.hint?.target !== door) issues.push('no way out')
        game.act()
        update()
        if (p.level || Math.hypot(door.x - p.x, door.z - p.z) > 0.4) issues.push('other exit')
      }
      game.go(atlas.index.get('floor/AQ-04'), door)
      update()
      return { x: p.x, z: p.z, issues }
    }, id)
    if (result.issues.length) {
      console.log(id, result)
      process.exitCode = 1
    }
    if (capture) {
      for (let i = 0; i < 3; i++) {
        if (i !== 0)
          await page.evaluate(
            ({ id, i }) => {
              const { game, atlas } = window.qa
              const g = atlas.byCode.AQ.doors[id].gallery
              game.p.yaw = i === 1 ? g.yaw : g.face
              game.p.pitch = i === 1 ? -0.053 : 0.067
              if (i === 1) {
                game.p.x = g.x + 0.454 * Math.sin(g.yaw)
                game.p.z = g.z + 0.454 * Math.cos(g.yaw)
              } else {
                game.p.x = g.x
                game.p.z = g.z
              }
              game.update(0, 0, { x: 0, z: 0, rise: 0, fast: false })
            },
            { id, i },
          )
        await page.waitForTimeout(183)
        await page.screenshot({ path: 'ref/' + capture + id + '-' + i + '.jpg', quality: 94 })
      }
    }
    await page.evaluate(() => window.qa.game.exit())
  }
  console.log(ids.length + ' AQ garden doors, two route directions and round trips')
} finally {
  await b.close()
}
