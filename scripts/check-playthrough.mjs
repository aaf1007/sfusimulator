// Walk the clean HUD and test the statue from an actual map arrival.
import assert from 'node:assert/strict'
import { launch, site } from './browser.mjs'

const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 1250, height: 776 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 190))
  })
  // Don't touch the system clipboard when exercising Copy location.
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text) => {
          window.copied = text
        },
      },
    }),
  )
  await page.goto(site)
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  page.setDefaultTimeout(8000)
  const el = (s) => page.locator(s)
  const action = (k) =>
    el('[data-act="' + k + '"]:visible')
      .first()
      .click()
  const hit = (k) => page.keyboard.press(k)
  const search = async (name) => {
    await action('map')
    await el('#finder').fill(name)
    await el('[data-pick="0"]').waitFor()
    await el('#finder').press('Enter')
    await page.waitForFunction(
      () =>
        window.qa.ui.active() && document.querySelector('#hud').dataset.mode === window.qa.game.p.mode,
    )
  }
  await action('start')
  await el('.instructions').waitFor()
  await el('.instructions').waitFor({ state: 'hidden', timeout: 10500 })
  const buttons = await page
    .locator('#hud button:visible,.tools button:visible')
    .evaluateAll((items) => items.map((i) => i.dataset.act))
  assert.deepEqual(buttons, ['map', 'back'])
  await search('Terry Fox')
  assert.equal(await el('#spot').textContent(), 'Terry Fox Statue')
  const cast = await page.evaluate(() => {
    const { scene, space, atlas } = window.qa
    const statue = scene.getObjectByName('Terry Fox Statue')
    const geo = statue.geometry
    geo.computeBoundingBox()
    const { min, max } = geo.boundingBox
    const { x, y, z } = statue.position
    const foot = [Infinity, Infinity]
    const pos = geo.getAttribute('position')
    for (let j = 0; j < pos.count; j++) {
      const side = pos.getZ(j) > 0 ? 1 : 0
      foot[side] = Math.min(
        foot[side],
        y + pos.getY(j) - space.floorAt(x - pos.getZ(j), z + pos.getX(j)),
      )
    }
    return {
      height: max.y - min.y,
      foot,
      solid: space.solid(x, y + 0.35, z, 0.07, 0.1),
      field: atlas.search('Terry Fox Field')[0].title,
      aliases: ['Marathon of Hope', 'Terry Fox Memorial', 'Terry Fox Statue'].map(
        (q) => atlas.search(q)[0].key,
      ),
    }
  })
  assert.ok(Math.abs(cast.height - 2.8956) < 0.001, JSON.stringify(cast))
  assert.ok(
    cast.foot.every((v) => Math.abs(v) < 0.012),
    JSON.stringify(cast),
  )
  assert.ok(cast.solid)
  assert.equal(cast.field, 'Terry Fox Field')
  assert.deepEqual(cast.aliases, ['memorial', 'memorial', 'memorial'])
  const projected = async () => {
    // Travel can finish before the renderer updates the camera's world matrix.
    const previousFrame = await page.evaluate(() => window.qa.frames)
    await page.waitForFunction(
      (frame) => window.qa.frames > frame && window.qa.camera.aspect === innerWidth / innerHeight,
      previousFrame,
    )
    return page.evaluate(() => {
      const { scene, camera } = window.qa
      const cast = scene.getObjectByName('Terry Fox Statue')
      const vertices = cast.geometry.getAttribute('position')
      const v = camera.position.clone()
      const ext = [Infinity, -Infinity, Infinity, -Infinity]
      for (let i = 0; i < vertices.count; i++) {
        v.fromBufferAttribute(vertices, i).applyMatrix4(cast.matrixWorld).project(camera)
        ext[0] = Math.min(ext[0], v.x)
        ext[1] = Math.max(ext[1], v.x)
        ext[2] = Math.min(ext[2], v.y)
        ext[3] = Math.max(ext[3], v.y)
      }
      return ext
    })
  }
  for (const [width, height] of [
    [1250, 776],
    [390, 844],
    [320, 650],
  ]) {
    await page.setViewportSize({ width, height })
    const frame = await projected()
    assert.ok(frame.every((x) => Math.abs(x) < 1) && frame[1] < -0.036, JSON.stringify({ width, frame }))
  }
  await page.setViewportSize({ width: 1250, height: 776 })
  await action('back')
  await el('.copy-place').click()
  assert.match(
    await page.evaluate(() => window.copied),
    /^Terry Fox Statue · AQ Gardens · Outdoors · .*third · yaw .* · pitch /,
  )
  await action('view')
  await search('Terry Fox Statue')
  const first = await projected()
  assert.ok(first.every((x) => Math.abs(x) < 1) && first[0] < 0 && first[1] > 0, JSON.stringify(first))
  console.log('Statue height, ground contact, search, framing, location copy and quiet HUD passed')
  await action('back')
  await action('fly')
  await el('#hud[data-mode="fly"]').waitFor()
  await action('back')
  await action('fly')
  await el('#hud[data-mode="first"]').waitFor()
  await search('AQ 3182')
  await action('back')
  assert.equal(await el('.floor-actions button').count(), 4)
  await el('.copy-place').click()
  assert.match(await page.evaluate(() => window.copied), /^AQ 3182 .*AQ-03 · .* · first · yaw /)
  await action('close')
  await page.evaluate(async () => {
    const { game, space } = window.qa
    const { boardIn } = await import('/src/boards.js')
    const board = boardIn(game.p.room).surface
    const { p } = game
    const x = board.x + Math.sin(board.yaw) * 1.06,
      z = board.z + Math.cos(board.yaw) * 1.06
    p.x = x
    p.z = z
    p.y = space.floorAt(x, z)
    p.yaw = board.yaw
  })
  await page.waitForFunction(() => window.qa.game.p.hint?.type === 'board')
  await hit('e')
  await el('.board-editor').waitFor()
  await hit('Escape')
  await hit('Escape')
  await action('exit')
  await el('#hud:not(.indoors)').waitFor()
  assert.deepEqual(errors, [])
  console.log('Flight, room tools, board proximity and exit passed')
} finally {
  await browser.close()
}
