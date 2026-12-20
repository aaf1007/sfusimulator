import assert from 'node:assert/strict'
import { launch, site } from './browser.mjs'
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 1210, height: 732 } })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 354))
  })
  await page.goto(site)
  await page.waitForFunction(() => window.ready)
  await page.locator('[data-act=start]').click()
  const { count, issues } = await page.evaluate(async () => {
    const { passages } = await import('/src/passages.js')
    const { validSpot } = await import('/src/inside.js')
    const { game, space, atlas, update, scene } = window.qa
    const issues = [],
      { p } = game
    for (const [query, id] of [
      ['CW', '4110'],
      ['ACW', '4135'],
      ['AW', '4145'],
      ['MATH151', '4110'],
      ['Math 154', '4135'],
      ['macm201', '4145'],
    ]) {
      const item = atlas.search(query)[0]
      if (item?.room?.id !== id) issues.push([query, 'expected workshop', id, item?.title])
    }
    for (const [query, level] of [
      ['AQ 3000', 'AQ-03'],
      ['Library floor 5', 'LIB-05'],
      ['RCB blue', 'RCB-08'],
      ['RCB red', 'RCB-07'],
      ['AQ 2000 level', 'AQ-02'],
    ]) {
      const best = atlas.search(query)[0]
      if (best?.kind !== 'floor' || best.level !== level) issues.push('Wrong floor for ' + query)
    }
    const idle = { x: 0, z: 0, fast: false, rise: 0 }
    // The surveyed covered walk joins SUB 4000 to AQ 3000. The open
    // bridge above belongs to the ballroom level and has no passage.
    const crossing = passages.find((g) => g.level === 'SUB-4000' && g.peer.level === 'AQ-03')
    if (!crossing) issues.push('Missing covered bridge')
    for (const g of passages) {
      const check = (good, label) => {
        if (!good) issues.push(g.level + ' to ' + g.peer.level + ' ' + label)
      }
      check(g.peer.peer === g && g.peer.level !== g.level, 'endpoints')
      game.go(atlas.index.get('floor/' + g.level))
      Object.assign(p, {
        x: g.x + g.s * 1.57,
        z: g.z + g.c * 1.57,
        yaw: g.yaw,
        pitch: 0,
        mode: 'first',
        arrival: 0,
      })
      game.update(0.018, 0, idle)
      check(!p.room && validSpot(p.x, p.z, 0.277), 'unsafe approach')
      check(p.hint?.type === 'passage' && p.hint.target === g, 'missing prompt')
      if (g.peer.level === 'AQ-03') {
        const shrum = g.code === 'TASC2' || g.code === 'ASB'
        check(g.peer.code === 'AQ', 'wrong shared plan')
        check(g.peer.label === (shrum ? 'SSC' : 'AQ'), 'wrong map arrow')
        const name = shrum ? 'Shrum Science Centre' : 'Academic Quadrangle'
        check(p.hint?.text === 'Continue to ' + name, 'wrong corridor name')
      }
      let glass
      scene.traverse((o) => {
        if (
          o.material?.uniforms?.atlas &&
          o.material.uniforms.tile?.value.x === g.id % 8 &&
          Math.hypot(o.position.x - g.x, o.position.z - g.z) < 0.35
        )
          glass = o
      })
      const img = glass?.material.uniforms.atlas.value.image
      check(
        img?.width === 2048 && img?.height === 256 * Math.ceil(passages.length / 8),
        'missing corridor view',
      )
      if (g.id < 2) update(1 / 60)
      game.act()
      game.update(0.018, 0.018, idle)
      check(p.level === g.peer.level, 'wrong floor')
      check(!p.room && validSpot(p.x, p.z, 0.283) && !space.solid(p.x, p.y, p.z, 0.254), 'bad landing')
      check(Math.cos(p.yaw - g.peer.yaw) < -0.97, 'wrong orientation')
      check(p.hint?.type !== 'passage', 'immediate reverse prompt')
      const { x, z } = p
      for (let j = 0; j < 20; j++) game.update(1 / 60, 0.1 + j / 60, { ...idle, z: 1 })
      check(Math.hypot(p.x - x, p.z - z) > 0.43, 'blocked after crossing')
    }
    game.go(atlas.index.get('floor/AQ-02'))
    return { count: passages.length, issues }
  })
  assert(count >= 48)
  assert.deepEqual(issues, [])
  // Check the painted arrow in the floor overview and after zooming
  // around it. Only a physical doorway should change the player's floor.
  const arrow = (east = false) =>
    page.locator('#map-view').evaluate((canvas, east) => {
      const { width: w, height: h } = canvas
      const data = canvas.getContext('2d').getImageData(0, 0, w, h).data
      const rect = canvas.getBoundingClientRect()
      for (let y = 16; y < h - 20; y++)
        for (let x = east ? Math.floor(w / 2) : 5; x < w - 5; x++) {
          const j = 4 * (y * w + x)
          if (data[j] === 23 && data[j + 1] === 94 && data[j + 2] === 99)
            return [rect.left + ((x + 1) * rect.width) / w, rect.top + ((y + 3) * rect.height) / h]
        }
    }, east)
  for (const zoom of [false, true]) {
    await page.setViewportSize(zoom ? { width: 1210, height: 732 } : { width: 568, height: 320 })
    await page.keyboard.press('m')
    await page.locator('#map-view').waitFor()
    await page.waitForTimeout(390)
    if (zoom) {
      const point = await arrow()
      assert(point, 'No passage to zoom in on')
      await page.mouse.move(...point)
      for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -250)
      await page.waitForFunction(() => parseInt(document.querySelector('#scale span').textContent) <= 10)
    }
    const marker = await arrow()
    assert(marker, 'No passage drawn')
    await page.mouse.click(...marker)
    await page.waitForFunction(() => document.querySelector('.map-name')?.textContent === 'RCB', null, {
      timeout: 4200,
    })
    assert.equal(await page.evaluate(() => window.qa.game.p.level), 'AQ-02')
    assert.equal(
      await page.evaluate(() => document.querySelector('.selected-place span')?.textContent),
      'Via Robert C. Brown Hall',
    )
    if (!zoom) {
      // The card covered both return arrows after rotating to portrait.
      await page.setViewportSize({ width: 320, height: 568 })
      await page.waitForTimeout(390)
      const back = await arrow()
      assert(back, 'Missing return arrow after rotation')
      const card = await page.locator('.selected-place').boundingBox()
      assert(back[1] + 17 < card.y, 'Destination card covers return arrow')
      await page.mouse.click(back[0], back[1] + 7)
      assert.equal(await page.locator('.map-name').textContent(), 'AQ')
      assert.equal(await page.evaluate(() => window.qa.game.p.level), 'AQ-02')
    }
    await page.keyboard.press('Escape')
  }
  await page.evaluate(async () => {
    const { passages } = await import('/src/passages.js')
    const { p } = window.qa.game
    const g = passages[0]
    Object.assign(p, { x: g.x + g.s * 1.32, z: g.z + g.c * 1.32, yaw: g.yaw, arrival: 0 })
  })
  await page.waitForFunction(() => window.qa.game.p.hint?.type === 'passage')
  await page.keyboard.press('e')
  await page.waitForFunction(() => window.qa.game.p.level === 'RCB-07')
  // On a small screen the eastward link used to sit behind Zoom out.
  await page.setViewportSize({ width: 320, height: 568 })
  await page.evaluate(() => qa.game.go(qa.atlas.index.get('floor/SWH-100')))
  await page.keyboard.press('m')
  await page.locator('#map-view').waitFor()
  await page.waitForTimeout(390)
  const east = await arrow(true)
  assert(east, 'Missing Blusson arrow')
  await page.mouse.click(...east)
  assert.equal(await page.locator('.map-name').textContent(), 'BLU')
  assert.equal(await page.evaluate(() => qa.game.p.level), 'SWH-100')
  assert.deepEqual(errors, [])
  console.log(count, 'passage directions, entry glazing, map navigation and interaction passed')
} finally {
  await browser.close()
}
