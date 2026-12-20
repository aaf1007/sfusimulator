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
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
