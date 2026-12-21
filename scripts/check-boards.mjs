import { launch, site } from './browser.mjs'
import { strict as assert } from 'node:assert'
const b = await launch()
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 750 }, hasTouch: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 150))
  })
  await p.goto(site)
  await p.waitForFunction(() => window.ready)
  await p.locator('[data-act=start]').click()
  const goto = async (name) => {
    await p.evaluate((s) => window.qa.game.go(window.qa.atlas.search(s)[0]), name)
    await p.waitForFunction(
      () => window.qa.game.p.room && document.querySelector('#hud.indoors'),
      null,
      { timeout: 5000 },
    )
  }
  const snapshot = async (label) => {
    if (process.env.CAPTURE)
      await p.screenshot({ path: 'ref/' + process.env.CAPTURE + label + '.jpg', quality: 93 })
  }
  const read = () =>
    p.evaluate(async () => {
      const target = (await import('/src/boards.js')).boardIn(window.qa.game.p.room)
      const { notes, surface } = target
      return {
        id: target.room.id,
        strokes: notes.strokes.length,
        raised: notes.raised,
        t: target.t,
        visible: !!surface.plane?.visible,
        display: surface.display,
        text: notes.strokes.find((s) => s.text)?.text,
      }
    })
  const ink = '.board-editor canvas',
    apply = '.apply-marks'
  const control = (s) => p.locator(s)
  const waitStable = () =>
    p.waitForFunction(() =>
      document
        .querySelector('#panel')
        ?.getAnimations()
        .every((a) => a.playState !== 'running'),
    )
  const undoDuringStroke = async (key) => {
    const canvas = control(ink)
    const picture = () =>
      canvas.evaluate(async (c) => {
        await new Promise(requestAnimationFrame)
        return c.toDataURL()
      })
    await canvas.waitFor()
    await waitStable()
    const { x, y, width, height } = await canvas.boundingBox()
    const before = await picture()
    await p.mouse.move(x + width * 0.2, y + height * 0.68)
    await p.mouse.down()
    await p.mouse.move(x + width * 0.38, y + height * 0.77)
    assert.ok((await picture()) !== before, 'The new stroke should be visible')
    await p.keyboard.press(key)
    await p.mouse.move(x + width * 0.61, y + height * 0.73, { steps: 4 })
    await p.mouse.up()
    assert.ok((await picture()) === before, 'Undo must restore exactly the previous marks')
    assert.deepEqual(errors, [])
  }
  await goto('AQ 3182')
  await p.keyboard.press('k')
  await undoDuringStroke('Control+z')
  await control('[data-tool=type]').click()
  await control('.type-box input').fill('MATH 151    /    Calculus I')
  await p.keyboard.press('Enter')
  await control('[data-pen="1"]').click()
  await control('.type-box input').fill('f(x) = sin x')
  await control('.type-box button').click()
  await control('[data-tool=pen]').click()
  await control('[data-pen="2"]').click()
  await waitStable()
  const { x, y, width: w, height: h } = await control(ink).boundingBox()
  for (let i = 0; i <= 36; i++) {
    await p.mouse.move(x + (0.43 + i / 80) * w, y + (0.51 - 0.292 * Math.sin(i * 0.192)) * h)
    if (i === 0) await p.mouse.down()
  }
  await p.mouse.up()
  await undoDuringStroke('Meta+z')
  await control('[data-tool=erase]').click()
  await p.mouse.click(x + w * 0.51, y + h * 0.22)
  await control('.undo-stroke').click()
  await control('.clear-text').click()
  await control('.undo-stroke').click()
  await snapshot(0)
  await control(apply).click()
  await p.waitForTimeout(1600)
  let status = await read()
  console.log(status)
  assert.equal(status.text, 'MATH 151    /    Calculus I')
  assert.ok(status.strokes === 3 && status.t === 1 && status.visible)
  await snapshot(1)
  await goto('AQ 3159')
  assert.equal((await read()).strokes, 0)
  await goto('RCB 7200')
  await p.keyboard.press('k')
  await control('[data-tool=type]').click()
  await control('.type-box input').fill('Lecture 1   /   Welcome')
  await control(apply).click()
  assert.equal((await read()).text, 'Lecture 1   /   Welcome')
  await p.waitForTimeout(350)
  await snapshot(2)
  await goto('AQ 3182')
  assert.equal((await read()).strokes, 3)
  await p.setViewportSize({ width: 390, height: 844 })
  await control('.open-menu').tap()
  await control('[data-act=board]').tap()
  await control('[data-tool=type]').tap()
  await waitStable()
  for (const [width, height] of [[320, 568], [480, 320], [568, 320], [390, 844]]) {
    await p.setViewportSize({ width, height })
    const fits = await control('#panel').evaluate((panel) => {
      const box = panel.getBoundingClientRect()
      return (
        box.left >= 0 &&
        box.right <= innerWidth &&
        panel.scrollWidth === panel.clientWidth &&
        panel.scrollHeight === panel.clientHeight
      )
    })
    assert.ok(fits, `The board editor should fit at ${width} by ${height}`)
  }
  await control('.clear-text').tap()
  await control('[data-act=close]:visible').tap()
  assert.equal((await read()).strokes, 3)
  await p.keyboard.press('k')
  await control('.lift').tap()
  await control(apply).tap()
  await p.waitForTimeout(1610)
  assert.equal((await read()).t, 0)
  await p.setViewportSize({ width: 844, height: 390 })
  await control('.open-menu').tap()
  await control('[data-act=board]').tap()
  await control(ink).tap()
  await snapshot(3)
  await control(apply).tap()
  assert.equal((await read()).strokes, 4)
  assert.ok((await read()).raised)
  await goto('RCB 7200')
  assert.equal((await read()).strokes, 1)
  for (const id of ['10041', '10081']) {
    await goto('SWH ' + id)
    await p.keyboard.press('k')
    await control('.lift').tap()
    await control(apply).tap()
    await p.waitForFunction(
      async () => {
        const { boardIn } = await import('/src/boards.js')
        const b = boardIn(window.qa.game.p.room)
        return (
          b.t === 1 &&
          b.extra?.length === 1 &&
          b.extra[0].t === 1 &&
          !b.sheet.visible &&
          !b.extra[0].sheet.visible
        )
      },
      null,
      { timeout: 4200 },
    )
    await snapshot(id)
  }
  await p.setViewportSize({ width: 320, height: 640 })
  await goto('ASB 9838')
  await p.waitForTimeout(390)
  await control('.open-menu').tap()
  await waitStable()
  assert.equal(await control('.floor-actions button:visible').count(), 4)
  for (const btn of await control('.floor-actions button:visible').all()) {
    const { x, width } = await btn.boundingBox()
    assert.ok(x > 1 && x + width <= 319, 'out of bounds ' + (await btn.textContent()))
  }
  await snapshot('narrow')
  await control('[data-act=board]').tap()
  await control('[data-tool=type]').tap()
  await control('.type-box input').fill('CSIL    /    Lab 1')
  await control(apply).tap()
  const mirrored = () =>
    p.evaluate(async () => {
      const { boardIn } = await import('/src/boards.js')
      const b = boardIn(window.qa.game.p.room)
      const other = b.extra?.[0]?.overlay
      return other?.visible && b.surface.plane.material.map === other.material.map
    })
  assert.ok(await mirrored())
  await goto('AQ 3182')
  await goto('ASB 9838')
  assert.ok(await mirrored())
  await p.setViewportSize({ width: 1280, height: 750 })
  await p.waitForTimeout(635)
  await snapshot('labs')

  // Fill a whole board with typed lines, then reopen and try adding one more.
  await goto('RCB 7200')
  await p.keyboard.press('k')
  await control('.clear-text').click()
  await control('[data-tool=type]').click()
  const box = control('.type-box input')
  for (let i = 1; i <= 8; i++) {
    await box.fill('Line ' + i)
    if (i < 8) await box.press('Enter')
    else await control('[data-tool=pen]').click()
  }
  await control(apply).click()
  const lines = await p.evaluate(async () => {
    const { boardIn } = await import('/src/boards.js')
    return boardIn(qa.game.p.room).notes.strokes
  })
  assert.equal(lines.length, 8)
  for (const [i, line] of lines.entries()) {
    assert.equal(line.text, 'Line ' + (i + 1))
    if (i) assert.ok(line.points[1] - lines[i - 1].points[1] > line.size)
  }
  await p.keyboard.press('k')
  await control('[data-tool=type]').click()
  await box.fill('Overflow')
  await box.press('Enter')
  assert.equal(await box.inputValue(), 'Overflow')
  assert.ok(await box.evaluate((el) => el.validationMessage.length > 0))
  await control('.undo-stroke').click()
  await box.press('Enter')
  assert.equal(await box.inputValue(), '')
  await control(apply).click()
  assert.equal((await read()).strokes, 8)
  const { issues, totals } = await p.evaluate(async () => {
    const { boardIn } = await import('/src/boards.js')
    const { loadFloor } = await import('/src/inside.js')
    const { inPolygon } = await import('/src/space.js')
    const issues = [],
      totals = { boards: 0, projectors: 0, screens: 0, leaks: 0 }
    for (const plan of Object.values(await (await fetch('/indoors.json')).json())) {
      loadFloor(plan)
      for (const r of plan.rooms) {
        const b = boardIn(r)
        if (!b) continue
        const { width, height, x, z, yaw } = b.surface
        if (width < 0.3 || height < 0.16 || !Number.isFinite(x + z + width + height + yaw))
          issues.push(r.id)
        for (let i = -8; i <= 8; i++) {
          const u = (i * width) / 16
          if (!inPolygon(x + u * Math.cos(yaw), z - u * Math.sin(yaw), r.p)) {
            issues.push([plan.key, r.id, 'edge', i, width])
            totals.leaks++
            break
          }
        }
        totals.boards++
        if (b.roll) totals.projectors += 1 + (b.extra?.length || 0)
        if (b.canRaise) totals.screens += 1 + (b.extra?.length || 0)
      }
    }
    return { issues, totals }
  })
  console.log(totals, issues)
  assert.equal(issues.length, 0)
  assert.equal(totals.leaks, 0)
  assert.ok(totals.boards > 180 && totals.screens > 20)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
