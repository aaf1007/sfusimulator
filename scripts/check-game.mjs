import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import { launch, site } from './browser.mjs'

const file = pathToFileURL(resolve('SFU-Simulator.html')).toString()
const browser = await launch(),
  errors = [],
  network = []
async function open(touch = false, release = true) {
  const context = await browser.newContext({
    viewport: touch ? { width: 390, height: 844 } : { width: 1220, height: 752 },
    isMobile: touch,
    hasTouch: touch,
    offline: release,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(process.env.SOFTWARE ? 45000 : 12000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 280))
  })
  if (release)
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) network.push(r.url().slice(0, 300))
    })
  await page.goto(release ? file : site, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  await page.locator('[data-act=start]').waitFor({ state: 'visible' })
  const el = (s) => page.locator(s)
  const click = (s) => (touch ? el(s).first().tap() : el(s).first().click())
  const act = (k) => click('[data-act="' + k + '"]:visible')
  const key = (k) => page.keyboard.press(k)
  const at = (q, s = '#spot') =>
    page.waitForFunction(([q, s]) => document.querySelector(s)?.textContent.includes(q), [q, s])
  async function find(name) {
    await act('map')
    await el('#finder').fill(name)
    await el('[data-pick="0"]').waitFor()
  }
  async function go(name, expected = name) {
    await find(name)
    if (touch) await click('[data-jump="0"]')
    else await el('#finder').press('Enter')
    await at(expected)
    await el('.scrim').waitFor({ state: 'hidden' })
  }
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('burnaby.v1')))
  return { page, context, click, act, key, el, at, find, go, save }
}
async function desktop() {
  const { page, context, click, act, key, el, at, find, go, save } = await open()
  assert(
    await page.evaluate(
      () => window.qa === undefined && window.__CAMPUS__?.['walking.bin']?.startsWith('data:'),
    ),
  )
  assert.equal(await el('.online-start,.campus-panel').count(), 0)
  await click('.home-games')
  assert.equal(await el('.course-card').count(), 14)
  assert.ok(
    await el('.course-cover')
      .first()
      .evaluate((q) => getComputedStyle(q).backgroundImage.includes('data:image/webp;base64,')),
  )
  await click('[data-game=run]')
  await click('.start-course')
  await el('.course-hud').waitFor()
  await key('Escape')
  await click('[data-act=endGame]')
  await key('Escape')
  await click('[data-act=home]')
  await act('closet')
  await click('[data-pref=hoodie][data-n="2"]')
  await click('#save-look')
  assert.equal((await save()).outfit.hoodie, 2)
  await act('start')
  await at('Reflecting Pond')
  await key('b')
  assert.equal((await save()).settings.sound, true)
  await key('t')
  assert.equal((await save()).settings.day, 1)
  for (const weather of ['Mountain mist', 'Rain', 'Snow', 'Clear']) {
    await key('y')
    assert.equal((await save()).settings.weather, weather)
  }
  await go('AQ 3148')
  await go('AQ 2113.1', 'AQ 2113')
  await go('LIB 2114')
  await go('LIB 5053')
  await key('j')
  await el('.seat-plot canvas').waitFor()
  await key('Enter')
  await at('Stand up', '.interact')
  await key('e')
  await go('SFU Bookstore')
  await key('e')
  await at('Spirit Shop', '#panel-title')
  await key('Escape')
  await go('MBC Food Court')
  await go('Rooftop terrace')
  await key('q')
  await el('[data-level]').filter({ hasText: '3000' }).first().click()
  await at('3000', '#level')
  await key('x')
  await el('.interact:has-text("Enter")').waitFor()
  await key('e')
  await at('3000', '#level')
  await key('r')
  await at('Reflecting Pond')
  await key('v')
  await el('#hud[data-mode=first]').waitFor()
  await key('v')
  await key('f')
  await el('#hud[data-mode=fly]').waitFor()
  await key('f')
  await el('#hud[data-mode=third]').waitFor()
  await find('AQ 3182')
  await click('#mark')
  await el('#pointer').waitFor()
  assert.match(await el('#pointer').innerText(), /AQ entrance.*m/)
  await key('g')
  await el('#pointer').waitFor({ state: 'hidden' })
  await go('AQ 3182')
  await el('.interact:has-text("Take a seat")').waitFor()
  await key('e')
  await at('Stand up', '.interact')
  await key('e')
  await at('Take a seat', '.interact')
  await key('q')
  assert.equal(await el('[data-level]').count(), 5)
  await el('[data-level]').filter({ hasText: '5000' }).first().click()
  await at('5000', '#level')
  await go('B9200', 'SSCB 9200')
  await key('j')
  await el('.seat-plot canvas').waitFor()
  await key('ArrowUp')
  await key('ArrowLeft')
  await key('Enter')
  await at('Stand up', '.interact')
  await key('j')
  await el('.seat-plot canvas').waitFor()
  await key('Escape')
  await at('Stand up', '.interact')
  await key('e')
  await go('ASB 9700')
  await act('back')
  await act('seats')
  await click('.seat-plot canvas')
  await click('.sit-here')
  await at('Stand up', '.interact')
  await go('WMX3250', 'WMC 3250')
  await go('SUB 2400')
  await key('p')
  const photo = page.waitForEvent('download')
  await act('snap')
  const saved = await photo,
    buffer = readFileSync(await saved.path())
  assert.match(saved.suggestedFilename(), /SFU SUB 2400.*\.png$/)
  assert.equal(buffer.readUInt32BE(0), 0x89504e47)
  assert.ok(buffer.length > 50000)
  await act('closePhoto')
  await key('x')
  await el('#hud:not(.indoors)').waitFor()
  await el('.interact:has-text("Enter")').waitFor()
  await key('e')
  await el('#hud.indoors').waitFor()
  await key('Escape')
  await el('.resume').waitFor()
  await click('.resume')
  await key('r')
  await at('Reflecting Pond')
  await page.reload()
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  assert.equal((await save()).outfit.hoodie, 2)
  assert.equal((await save()).settings.day, 1)
  assert.ok((await save()).visits.includes('AQ 3182'))
  await context.close()
  console.log(
    'Offline desktop, appearance, sound, flight, directions, search, seating, floor transfer, photo, exit, persistence passed',
  )
}
async function mobile() {
  const { page, context, act, el, go, find } = await open(true)
  const session = await context.newCDPSession(page)
  await act('start')
  await el('#stick').waitFor()
  const stick = await el('#stick').boundingBox()
  const x = stick.x + stick.width / 2,
    y = stick.y + stick.height / 2
  const dispatch = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  await dispatch('touchStart', [{ x, y }])
  await dispatch('touchMove', [{ x, y: y - 80 }])
  await page.waitForFunction(() => document.body.classList.contains('sprinting'))
  await page.waitForTimeout(350)
  await dispatch('touchEnd', [])
  await page.waitForFunction(() => !document.body.classList.contains('sprinting'))
  await go('AQ 3182')
  await act('back')
  await act('seats')
  await el('.seat-plot canvas').first().tap()
  await el('.sit-here').tap()
  await el('.interact:has-text("Stand up")').waitFor()
  await act('interact')
  await act('back')
  await act('levels')
  await el('.landing-list').waitFor()
  await act('close')
  await page.setViewportSize({ width: 844, height: 390 })
  await act('back')
  await act('exit')
  await el('#hud:not(.indoors)').waitFor()
  await find('AQ 3182')
  await el('.selected-place span:has-text("253 seats in game")').waitFor()
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [390, 844],
    [568, 320],
    [640, 360],
    [844, 390],
    [936, 437],
  ]) {
    await page.setViewportSize({ width, height })
    const issues = await page.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      const get = (s) => document.querySelector(s).getBoundingClientRect()
      const areas = [
        '.selected-place>div',
        '#mark',
        '#map-go',
        '#unselect',
        '.map-title',
        '.carto-actions',
      ]
      const bounds = get('.stage'),
        errors = []
      for (const [i, a] of areas.entries()) {
        const rect = get(a)
        if (
          rect.left < bounds.left - 1 ||
          rect.right > bounds.right + 1 ||
          rect.top < bounds.top - 1 ||
          rect.bottom > bounds.bottom + 1
        )
          errors.push(a + ' clipped')
        if (a === '.selected-place>div' && rect.width < 82) errors.push('no space for destination')
        for (const b of areas.slice(i + 1)) {
          const m = get(b)
          if (
            Math.min(rect.right, m.right) - Math.max(rect.left, m.left) > 0.5 &&
            Math.min(rect.bottom, m.bottom) - Math.max(rect.top, m.top) > 0.5
          )
            errors.push(a + ' overlaps ' + b)
        }
      }
      return errors
    })
    assert.deepEqual(issues, [], 'Map controls at ' + width + '×' + height + ' ' + issues.join(', '))
  }
  // Measure pixels per metre. A spread can shorten the scale bar when the
  // map switches its label from 20 m to 10 m.
  const mapScale = () =>
    page.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      return (
        parseFloat(document.querySelector('#scale i').style.width) /
        parseFloat(document.querySelector('#scale span').textContent)
      )
    })
  for (const [width, height, level] of [
    [360, 740, '04'],
    [740, 360, '02'],
  ]) {
    await page.setViewportSize({ width, height })
    const initial = await mapScale()
    const rect = await el('#map-view').boundingBox()
    const fingers = (gap) =>
      [-1, 1].map((sign, id) => ({
        id,
        x: rect.x + rect.width * 0.44 + sign * gap,
        y: rect.y + rect.height / 2,
      }))
    await dispatch('touchStart', fingers(26))
    for (const gap of [35, 44, 53, 62]) await dispatch('touchMove', fingers(gap))
    const spread = await mapScale()
    for (const gap of [53, 44, 35, 26]) await dispatch('touchMove', fingers(gap))
    await dispatch('touchEnd', [])
    const pinched = await mapScale()
    assert.ok(
      spread > initial * 1.8 && Math.abs(pinched / initial - 1) < 0.05,
      'Pinch zoom at ' + width + '×' + height + ': ' + [initial, spread, pinched],
    )
    assert.equal(await el('#floor-choice').inputValue(), 'AQ-03')
    assert.equal(await el('.selected-place b').textContent(), 'AQ 3182')
    await el('#floor-choice').selectOption('AQ-' + level)
    assert.equal(await el('#finder').inputValue(), '')
    await el('#map-go').tap()
    await page.waitForFunction(
      (n) => document.querySelector('#level').textContent.includes(n + '000'),
      Number(level),
    )
    await el('.scrim').waitFor({ state: 'hidden' })
    await find('AQ 3182')
  }
  await el('[data-act=close]:visible').first().tap()
  await go('B9200', 'SSCB 9200')
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await context.close()
  console.log('Offline touch joystick, pinch zoom and floor travel passed in both orientations')
}
async function graphicsRecovery(page) {
  // Losing the context must stop the simulation, including held inputs.
  await page.evaluate(() => {
    const { renderer } = window.qa
    const canvas = renderer.domElement
    canvas.addEventListener(
      'webglcontextlost',
      () => {
        window.frozenFrame = window.qa.frames
      },
      { once: true },
    )
    renderer.forceContextLoss()
  })
  await page.waitForFunction(() => window.frozenFrame !== undefined)
  await page.keyboard.down('w')
  await page.waitForTimeout(250)
  const stopped = await page.evaluate(() => {
    const { frames, renderer } = window.qa
    renderer.forceContextRestore()
    return frames === window.frozenFrame
  })
  await page.waitForFunction(() => window.qa.frames >= window.frozenFrame + 4)
  const speed = await page.evaluate(() => window.qa.game.p.speed)
  await page.keyboard.up('w')
  assert.ok(stopped, 'Player simulation ran with the graphics context lost')
  assert.ok(speed < 0.02, 'A stale input survived graphics recovery')
}
async function motion() {
  const { page, context, act, key } = await open(false, false)
  await act('start')
  const pos = () =>
    page.evaluate(() => {
      const { x, y, z, yaw } = window.qa.game.p
      return { x, y, z, yaw }
    })
  const a = await pos()
  await page.keyboard.down('w')
  await page.waitForFunction(
    (a) => Math.hypot(window.qa.game.p.x - a.x, window.qa.game.p.z - a.z) > 0.84,
    a,
  )
  await page.keyboard.up('w')
  await key('Space')
  await page.waitForFunction((y) => window.qa.game.p.y > y + 0.22, a.y)
  await page.waitForFunction(() => window.qa.game.p.grounded)
  await page.mouse.move(511, 430)
  await page.mouse.down()
  await page.mouse.move(675, 393, { steps: 5 })
  await page.mouse.up()
  assert.ok(Math.abs((await pos()).yaw - a.yaw) > 0.23)
  await key('f')
  const b = await pos()
  await page.keyboard.down('Space')
  await page.waitForFunction((b) => window.qa.game.p.y > b.y + 2, b)
  await page.keyboard.up('Space')
  await key('f')
  assert.equal(await page.evaluate(() => window.qa.game.p.mode), 'third')
  await graphicsRecovery(page)
  await context.close()
  console.log('Walk, jump, drag look, ascend, land and graphics recovery passed')
}
try {
  await desktop()
  await mobile()
  await motion()
  assert.deepEqual(network, [])
  assert.deepEqual(errors, [])
  console.log('No external resources or browser errors')
} finally {
  if (errors.length) console.error(errors.slice(0, 4))
  await browser.close()
}
