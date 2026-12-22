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
    const other = {
      ...pad,
      index: 2,
      axes: [...pad.axes],
      buttons: pad.buttons.map(() => ({ pressed: false })),
    }
    Object.defineProperty(navigator, 'getGamepads', {
      value: () => [null, pad.connected ? pad : null, other.connected ? other : null],
    })
    const tick = (button, pressed = true) => {
      if (button !== undefined) pad.buttons[button].pressed = pressed
      update(1 / 30)
    }
    const checks = []
    function check(ok, label) {
      if (!ok) throw Error('Controller failed at ' + label)
      checks.push(label)
    }
    tick()
    other.buttons[0].pressed = true
    tick()
    tick()
    check(ui.active() && p.grounded, 'play from slot 2 with an idle pad in slot 1 without jumping')
    const key = () => document.querySelector('.interact kbd').innerText
    const help = document.querySelector('.instructions')
    check(help.innerText.toLowerCase().includes('left stick'), 'controller hints from the first button')
    check(key() === 'X', 'interact key after controller start')
    other.connected = false
    tick()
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
    check(p.mode !== view, 'held camera button survives reconnect without toggling')
    tick(3, false)
    tick(3)
    check(p.mode === view, 'fresh camera press after reconnect')
    tick(3, false)
    other.buttons[0].pressed = true
    other.connected = true
    pad.connected = false
    tick()
    check(p.grounded, 'no phantom jump when a second controller takes over')
    other.buttons[0].pressed = false
    tick()
    pad.connected = true
    tick()
    // Both connected. The last deliberate movement owns the camera.
    const original = p.yaw
    other.axes[2] = 0.63
    tick()
    const turn = p.yaw
    check(turn !== original, 'second controller turns while first is idle')
    pad.axes[2] = -0.63
    tick()
    check(Math.abs(p.yaw - original) < 1e-6, 'opposite turn takes over without adding both sticks')
    pad.axes.fill(0)
    tick()
    check(Math.abs(p.yaw - original) < 1e-6, 'held stick cannot recapture a released camera')
    pad.connected = false
    tick()
    tick()
    check(Math.abs(p.yaw - original) < 1e-6, 'disconnect does not wake another held stick')
    other.axes.fill(0)
    tick()
    other.axes[2] = 0.63
    tick()
    check(p.yaw !== original, 'fresh movement takes over after disconnect')
    other.axes.fill(0)
    pad.connected = true
    tick()
    other.buttons[9].pressed = true
    tick()
    check(ui.paused(), 'second controller opens the map')
    tick(1)
    tick(1, false)
    check(ui.active(), 'first controller closes it while the other still holds Start')
    other.buttons[9].pressed = false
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
    tick(0, false)
    // A controller can be moving on one stick when the other pad
    // takes over. A new input on the unused stick should take it back.
    game.go({ x: -132, z: 0, yaw: 0 })
    pad.axes[0] = -0.8
    tick()
    other.axes[0] = 0.8
    tick()
    const straight = p.yaw
    pad.axes[2] = 0.7
    tick()
    check(p.yaw < straight, 'fresh camera input while the same pad is already walking')
    pad.axes[2] = 0
    tick()
    const directionKey = (type, code) =>
      document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }))
    directionKey('keydown', 'KeyD')
    for (let i = 0; i < 6; i++) tick()
    check(p.vx > 2 && key() === 'E', 'WASD overrides contrary stick movement')
    directionKey('keyup', 'KeyD')
    for (let i = 0; i < 6; i++) tick()
    check(p.vx < -1.5 && key() === 'X', 'releasing the keyboard returns control to the stick')
    pad.connected = false
    tick()
    pad.axes[2] = 0.7
    pad.connected = true
    const still = p.yaw
    for (let i = 0; i < 14; i++) tick()
    check(p.yaw === still && Math.abs(p.vx) < 0.05, 'reconnecting with both sticks held stays still')
    pad.axes[2] = 0
    tick()
    pad.axes[2] = 0.7
    tick()
    check(p.yaw < still && Math.abs(p.vx) < 0.05, 'one stick can resume while the other stays disarmed')
    const turned = p.yaw
    directionKey('keydown', 'ArrowLeft')
    tick()
    check(p.yaw > turned, 'arrow keys override the camera stick')
    directionKey('keyup', 'ArrowLeft')
    const keyed = p.yaw
    tick()
    check(key() === 'X' && p.yaw < keyed, 'camera stick resumes on key release')
    pad.axes.fill(0)
    other.axes.fill(0)
    tick()
    game.go({ x: 154.8, z: -57.94, yaw: -Math.PI / 2 })
    tick()
    tick()
    const keyboard = () => {
      const key = { code: 'ArrowRight', bubbles: true }
      document.body.dispatchEvent(new KeyboardEvent('keydown', key))
      document.body.dispatchEvent(new KeyboardEvent('keyup', key))
    }
    check(!document.querySelector('.interact').hidden && key() === 'X', 'controller bench prompt')
    keyboard()
    pad.axes[0] = 0.1
    tick()
    check(key() === 'E', 'keyboard takes over despite idle stick drift')
    pad.axes[0] = 0
    tick(3)
    tick(3, false)
    check(key() === 'X', 'controller button restores the same prompt')
    pad.connected = false
    tick()
    check(key() === 'X', 'second connected controller keeps the prompt')
    other.connected = false
    tick()
    check(key() === 'E', 'disconnect restores keyboard help')
    pad.connected = true
    tick()
    check(key() === 'E', 'idle reconnect does not take over')
    pad.axes[2] = 0.4
    tick()
    pad.axes[2] = 0
    check(key() === 'X', 'right stick restores controller help')
    for (const alreadyMoving of [true, false]) {
      tick()
      check(p.hint?.type === 'seat', 'maple bench in reach')
      pad.axes[1] = -0.5
      if (alreadyMoving) tick()
      const seat = p.hint.target
      tick(2)
      tick(2, false)
      check(p.seat === seat, 'sit while the left stick is tilted')
      pad.axes[1] = 0
      tick()
      check(p.seat === seat, 'stay seated on release')
      pad.axes[1] = -0.5
      tick()
      check(!p.seat, 'stand on the next push')
      pad.axes[1] = 0
    }
    ui.act('fly')
    for (const [button, code, sign] of [
      [0, 'KeyZ', 1],
      [1, 'Space', -1],
    ]) {
      tick(button)
      directionKey('keydown', code)
      for (let i = 0; i < 8; i++) tick()
      check(p.mode === 'fly' && sign * p.vy < -1, code + ' overrides a held flight button')
      directionKey('keyup', code)
      for (let i = 0; i < 8; i++) tick()
      check(sign * p.vy > 1, 'controller altitude resumes after releasing ' + code)
      tick(button, false)
    }
    ui.act('fly')
    // Start the keyboard checks at rest, after the controller checks.
    game.go(qa.atlas.scenes[0])
    return checks
  })
  console.log(result)
  // Keep the opening shortcut out of the field it just focused. Repeats
  // of a freshly typed letter still belong to the search input.
  const search = page.locator('#finder')
  await page.keyboard.down('KeyW')
  await page.keyboard.down('KeyM')
  await search.focus()
  for (let i = 0; i < 4; i++) {
    await page.keyboard.down('KeyM')
    await page.keyboard.down('KeyW')
  }
  await page.keyboard.up('KeyM')
  assert.equal(await search.inputValue(), '')
  for (let i = 0; i < 3; i++) await page.keyboard.down('KeyM')
  await page.keyboard.up('KeyM')
  assert.equal(await search.inputValue(), 'mmm')
  await page.keyboard.press('Escape')
  assert.equal(await search.inputValue(), '')
  const distance = () =>
    page.evaluate(() => {
      const { p } = qa.game
      const { x, z } = p
      for (let i = 0; i < 9; i++) qa.update(1 / 30)
      return Math.hypot(p.x - x, p.z - z)
    })
  assert.equal(await distance(), 0)
  await page.keyboard.press('Escape')
  assert.ok((await distance()) > 0.2, 'still holding W after closing map')
  await page.keyboard.press('KeyM')
  await page.keyboard.up('KeyW')
  await page.keyboard.press('Escape')
  await distance()
  assert.ok((await distance()) < 0.02, 'W released in a menu stays released')
  await page.keyboard.down('KeyW')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  assert.ok((await distance()) < 0.02, 'blur drops movement')
  await page.keyboard.up('KeyW')
  console.log('Map shortcut, search and held movement passed')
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

    // A player can still be holding the stick when choosing an action in the pause menu.
    await dispatch('touchStart', [stick])
    await dispatch('touchMove', [held])
    await sprint(true)
    await tap('.open-menu')
    await tap('#panel.pause [data-act=map]')
    await tap('#panel.directory .dismiss:visible')
    await dispatch('touchEnd', [])
    await phone.waitForFunction(() => qa.ui.active(), null, { timeout: 3000 })
    await sprint(false)

    // Each thumb can release independently, including a second touch on the same control.
    const other = { ...stick, x: stick.x + 4, id: 2 }
    for (const first of [held, other]) {
      await dispatch('touchStart', [stick])
      await dispatch('touchMove', [held])
      await sprint(true)
      await dispatch('touchStart', [held, other])
      const next = { ...other, y: held.y }
      await dispatch('touchMove', [held, next])
      await dispatch('touchEnd', [first === held ? held : next])
      await sprint(true)
      await dispatch('touchEnd', [])
      await sprint(false)
    }

    await phone.keyboard.press('KeyF')
    const up = await center('[data-vertical="1"]', 1)
    const down = await center('[data-vertical="-1"]', 2)
    const climb = (sign) =>
      phone.waitForFunction(
        (s) => (s ? qa.game.p.vy * s > 2 : Math.abs(qa.game.p.vy) < 0.25),
        sign,
        { timeout: 3000 },
      )
    for (const second of [down, { ...up, id: 2, x: up.x + 5 }]) {
      for (const first of [up, second]) {
        await dispatch('touchStart', [up])
        await climb(1)
        await dispatch('touchStart', [up, second])
        await climb(second === down ? 0 : 1)
        await dispatch('touchEnd', [first])
        await climb(first === up && second === down ? -1 : 1)
        await dispatch('touchEnd', [])
        await climb(0)
      }
    }
    await phone.keyboard.press('KeyF')
    await phone.waitForFunction(() => qa.game.p.mode !== 'fly')

    // Lift the action thumb before the stick. Chromium can omit the
    // compatibility click when the action was the first finger down.
    await phone.evaluate(() => {
      const door = qa.entrances.find((d) => d.level === 'SECB-100' && d.x > 340)
      qa.game.go({ x: door.x, y: door.y, z: door.z, yaw: door.yaw })
    })
    for (const firstAction of [true, false]) {
      await phone.waitForFunction(
        (type) => qa.ui.active() && qa.game.p.hint?.type === type && !document.querySelector('.interact').hidden,
        firstAction ? 'door' : 'exit',
        { timeout: 5000 },
      )
      const action = await center('.interact', 2)
      if (firstAction) {
        await dispatch('touchStart', [action])
        await dispatch('touchMove', [{ ...action, x: width / 2, y: height / 2 }])
        await dispatch('touchEnd', [])
        await dispatch('touchStart', [action])
        await dispatch('touchCancel', [])
        assert.equal(await phone.evaluate(() => qa.ui.active() && !qa.game.p.level), true)
      }
      await dispatch('touchStart', [firstAction ? action : stick])
      await dispatch('touchStart', [stick, action])
      await dispatch('touchEnd', [action])
      await phone.waitForFunction(
        (level) => qa.ui.active() && qa.game.p.level === level,
        firstAction ? 'SECB-100' : null,
        { timeout: 5000 },
      )
      await dispatch('touchEnd', [])
    }

    // Releasing the action thumb while walking must leave the player seated.
    await phone.evaluate(() => qa.game.go({ x: 154.8, z: -57.94, yaw: -Math.PI / 2 }))
    const walk = { ...stick, y: stick.y - 22 }
    await dispatch('touchStart', [stick])
    await dispatch('touchMove', [walk])
    await phone.waitForFunction(() => qa.game.p.speed > 0.1 && qa.game.p.hint?.type === 'seat')
    const takeSeat = await center('.interact', 2)
    await dispatch('touchStart', [walk, takeSeat])
    await dispatch('touchEnd', [takeSeat])
    await phone.waitForFunction(() => qa.game.p.hint?.type === 'stand', null, { timeout: 3000 })
    await dispatch('touchEnd', [])
    await phone.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    assert.equal(await phone.evaluate(() => !!qa.game.p.seat), true)
    await dispatch('touchStart', [stick])
    await dispatch('touchMove', [walk])
    await phone.waitForFunction(() => !qa.game.p.seat && qa.game.p.speed > 0.1, null, { timeout: 3000 })
    await dispatch('touchEnd', [])
  }
  console.log('Two-thumb seating, entry, exit, pause, stick handoff and flight passed in both orientations')

  await phone.locator('.locator[data-act=map]').tap()
  for (const [width, height] of [
    [320, 568],
    [568, 320],
  ]) {
    await phone.setViewportSize({ width, height })
    for (const address of ['9388 Tower Road', '8761 University Crescent']) {
      await phone.locator('#finder').fill(address)
      const card = phone.locator('.selected-place')
      await card.waitFor({ state: 'visible' })
      assert.ok((await card.innerText()).includes(address), address)
      const readable = await card.evaluate((el) => {
        // Fractional line heights can round up by one pixel in scrollHeight.
        const fits = (node) =>
          node.scrollWidth <= node.clientWidth && node.scrollHeight <= node.clientHeight + 1
        const tappable = (node) => {
          const { x, y, width, height } = node.getBoundingClientRect()
          return node.contains(document.elementFromPoint(x + width / 2, y + height / 2))
        }
        return (
          [...el.querySelectorAll('b, span')].every(fits) &&
          [...el.querySelectorAll('button')].every(tappable)
        )
      })
      assert.ok(readable, width + 'px destination card for ' + address)
    }
  }
  console.log('Full addresses and map actions fit on small phones')
  await phone.locator('#here').tap()
  const canvas = await phone.locator('#map-view').boundingBox()
  const scale = () =>
    phone.locator('#scale').evaluate(async (el) => {
      // Locate Me and pinches both schedule the scale bar for the next paint.
      await new Promise((resolve) => requestAnimationFrame(resolve))
      const pixels = parseFloat(el.querySelector('i').style.width)
      return pixels / parseFloat(el.querySelector('span').textContent)
    })
  const startScale = await scale()
  const point = (id, u) => ({
    id,
    x: canvas.x + u * canvas.width,
    y: canvas.y + canvas.height / 2,
  })
  await dispatch('touchStart', [point(1, 0.4)])
  await dispatch('touchStart', [point(1, 0.4), point(2, 0.6)])
  await dispatch('touchMove', [point(1, 0.3), point(2, 0.7)])
  await dispatch('touchEnd', [point(1, 0.3)])
  await dispatch('touchEnd', [])
  assert.ok(Math.abs((await scale()) / startScale - 2) < 0.05, 'Two-finger zoom')
  assert.equal(await phone.locator('.selected-place:visible').count(), 0)
  // Reopening indoors must restore the pinned target, even on another
  // floor or outside the building the player is currently visiting.
  await phone.locator('#finder').fill('AQ 3182')
  await phone.locator('#map-go').tap()
  await phone.waitForFunction(() => qa.game.p.level === 'AQ-03' && qa.ui.active())
  await phone.locator('.locator[data-act=map]').tap()
  for (const [query, expected] of [
    ['9388 Tower Rd', '9388 Tower Road'],
    ['WMC 2830', '2830'],
  ]) {
    await phone.locator('#finder').fill(query)
    await phone.locator('#mark').tap()
    await phone.waitForFunction(() => qa.ui.active())
    await phone.locator('.locator[data-act=map]').tap()
    assert.equal(await phone.locator('#mark').getAttribute('aria-label'), 'Remove destination')
    assert.ok((await phone.locator('.selected-place').innerText()).includes(expected), query)
  }
  await phone.locator('#map-go').tap()
  await phone.waitForFunction(() => qa.game.p.level === 'WMC-02' && qa.ui.active())
  console.log('Indoor map reopens on outdoor and cross-building destinations')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
