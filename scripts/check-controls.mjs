// Inject Gamepad samples at the browser boundary. Keep the real input,
// menus and player update, including frames where the map owns focus.
import assert from 'node:assert/strict'
import { launch, site } from './browser.mjs'

const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 830, height: 560 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(site)
  await page.waitForFunction(() => window.qa?.game, null, { timeout: 90000 })
  const result = await page.evaluate(() => {
    const { game, ui, update } = window.qa
    window.qa.manual = true
    const { p } = game
    const pad = {
      index: 1,
      connected: true,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
    }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [null, pad.connected ? pad : null] })
    const tick = (button, pressed = true) => {
      if (button !== undefined) pad.buttons[button].pressed = pressed
      update(1 / 30)
    }
    const checks = []
    function check(ok, label) {
      if (!ok) throw Error('Controller failed at ' + label)
      checks.push(label)
    }
    tick(0)
    tick()
    check(ui.active() && p.grounded, 'play from slot 1 without jumping')
    tick(0, false)
    tick(9)
    tick()
    check(ui.paused() && document.querySelector('#finder'), 'Start opens the map once')
    const start = [p.x, p.z, p.yaw]
    pad.axes = [0, -1, 1, 0]
    tick(9, false)
    tick()
    check(
      [p.x, p.z, p.yaw].every((v, i) => v === start[i]),
      'no motion in menus',
    )
    pad.axes.fill(0)
    tick(9)
    tick()
    check(ui.active() && !document.querySelector('#finder'), 'Start closes the map once')
    tick(9, false)
    tick(9)
    tick(9, false)
    tick(1)
    check(ui.active(), 'B closes the map')
    tick(1, false)
    ui.act('back')
    tick(1)
    check(ui.active(), 'B resumes from pause')
    tick(1, false)
    const view = p.mode
    tick(3)
    tick()
    check(p.mode !== view, 'held camera button changes view once')
    pad.connected = false
    tick()
    pad.connected = true
    tick()
    check(p.mode === view, 'fresh button press on reconnect')
    tick(3, false)
    const yaw = p.yaw
    pad.axes = [0, 0, 0.1, 0.1]
    tick()
    check(p.yaw === yaw, 'ignore stick drift')
    pad.axes = [0, -1, 0.14, 0.14]
    tick()
    check(p.yaw !== yaw && Math.hypot(p.x - start[0], p.z - start[1]) > 0, 'diagonal look and walk')
    pad.axes.fill(0)
    tick(0)
    check(!p.grounded, 'jump')
    return checks
  })
  console.log(result)
  await page.close()
  const phone = await browser.newPage({
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
  })
  phone.on('pageerror', (e) => errors.push(e.message))
  await phone.goto(site)
  await phone.waitForFunction(() => window.qa?.game, null, { timeout: 90000 })
  await phone.locator('[data-act=start]').first().tap()
  await phone.locator('#stick').waitFor()
  const cdp = await phone.context().newCDPSession(phone)
  const dispatch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const center = async (selector, id) => {
    const button = phone.locator(selector).first()
    await button.waitFor({ state: 'visible', timeout: 3000 })
    const { x, y, width, height } = await button.boundingBox()
    return { x: x + width / 2, y: y + height / 2, id }
  }
  for (const [width, height] of [
    [360, 740],
    [740, 360],
  ]) {
    await phone.setViewportSize({ width, height })
    await phone.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    const stick = await center('#stick', 1)
    const held = { ...stick, y: stick.y - 70 }
    const tap = async (selector) => {
      const finger = await center(selector, 2)
      await dispatch('touchStart', [held, finger])
      await dispatch('touchEnd', [finger])
    }
    const sprint = (value) =>
      phone.waitForFunction((on) => document.body.classList.contains('sprinting') === on, value, {
        timeout: 3000,
      })
    await dispatch('touchStart', [stick])
    await dispatch('touchMove', [held])
    await sprint(true)
    await tap('.open-menu')
    await sprint(false)
    await tap('.resume')
    await phone.waitForFunction(() => qa.ui.active(), null, { timeout: 3000 })
    assert.equal(await phone.locator('#stick i').evaluate((el) => el.style.transform), '')
    await dispatch('touchMove', [{ ...held, x: held.x + 16 }])
    await sprint(true)
    await dispatch('touchEnd', [])
    await sprint(false)
  }
  console.log('Second-finger pause and joystick recovery passed in portrait and landscape')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
