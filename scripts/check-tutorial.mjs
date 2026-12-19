import assert from 'node:assert/strict'
import { devSite, launch } from './browser.mjs'

const browser = await launch()
const errors = []
async function open(touch = false) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1120, height: 720 },
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: 'reduce',
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(12000)
  await page.goto(devSite, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  const el = (selector) => page.locator(selector)
  const click = (selector) => (touch ? el(selector).tap() : el(selector).click())
  const step = async (id, cue) => {
    const prompt = el('.instructions[data-step="' + id + '"]')
    // The parent HUD and its text can become visible on different frames.
    await prompt.locator('.lesson').filter({ hasText: cue }).waitFor()
    await prompt.locator('.lesson span').waitFor()
  }
  await click('[data-act=start]')
  return { page, el, step, click }
}

async function checkLayout(page) {
  const issues = await page.evaluate(async () => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    const get = (s) => document.querySelector(s).getBoundingClientRect()
    const box = get('.instructions')
    const issues = []
    if (box.x < 0 || box.right > innerWidth || box.y < 0 || box.bottom > innerHeight)
      issues.push('clipped')
    if (get('[data-act=skipTutorial]').height < 44) issues.push('small touch target')
    for (const selector of ['.locator', '.tools', '#stick', '.movement']) {
      const rect = get(selector)
      if (
        rect.width &&
        box.left < rect.right &&
        box.right > rect.left &&
        box.top < rect.bottom &&
        box.bottom > rect.top
      )
        issues.push(selector)
    }
    return issues
  })
  assert.deepEqual(issues, [], JSON.stringify(page.viewportSize()))
}
try {
  const { page, el, step, click } = await open()
  const press = (key) => page.keyboard.press(key)
  const reload = async () => {
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
    await click('[data-act=start]')
    await el('#spot').waitFor()
    assert.ok(await el('.instructions').isHidden())
    assert.equal(await page.evaluate(() => qa.settings.tutorial), false)
  }
  const replay = async () => {
    await press('Escape')
    await click('.pause [data-act=help]')
    await click('[data-act=tutorial]')
    await step('move', /W A S D/)
  }
  await step('move', /W A S D/)
  await checkLayout(page)
  await press('p')
  await el('#photo').waitFor()
  assert.ok(await el('.instructions').isHidden())
  await press('p')
  await click('[data-act=skipTutorial]')
  await reload()
  await replay()
  // The camera can turn before the player walks. Repeating an action
  // should not count twice, and jumping to the pond teaches no movement.
  await page.keyboard.down('ArrowRight')
  await step('move', /2 \/ 3/)
  await page.keyboard.up('ArrowRight')
  await press('r')
  await step('move', /2 \/ 3/)
  await page.keyboard.down('w')
  await step('map', /AQ 3182/)
  await page.keyboard.up('w')
  await press('m')
  await el('#finder').waitFor()
  await press('Escape')
  await step('done', /Ready to explore/)
  await reload()
  console.log('Tutorial skip, replay, out-of-order input and completed reload passed')

  await replay()
  await page.evaluate(() => {
    const pad = { axes: [0, 0, 0, 0], buttons: [{}, { pressed: true }] }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] })
  })
  await el('.instructions').waitFor({ state: 'hidden' })
  assert.equal(await page.evaluate(() => qa.settings.tutorial), false)
  await replay()
  await page.evaluate(() => {
    const pad = navigator.getGamepads()[0]
    pad.buttons[1].pressed = false
    pad.axes[1] = -1
  })
  await step('look', /right stick/)
  await page.evaluate(() => (navigator.getGamepads()[0].axes = [0, 0, 1, 0]))
  await step('map', /Menu button/)
  await page.evaluate(() => (navigator.getGamepads()[0].buttons[9] = { pressed: true }))
  await el('#finder').waitFor()
  assert.equal(await page.evaluate(() => qa.settings.tutorial), false)
  console.log('Controller skip, sticks and map button passed')
  await page.close()

  const phone = await open(true)
  await phone.step('move', /left stick/)
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [844, 390],
    [390, 844],
  ]) {
    await phone.page.setViewportSize({ width, height })
    await checkLayout(phone.page)
  }
  const session = await phone.page.context().newCDPSession(phone.page)
  const touch = (type, x, y) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    })
  const stick = await phone.el('#stick').boundingBox()
  const x = stick.x + stick.width / 2,
    y = stick.y + stick.height / 2
  await touch('touchStart', x, y)
  await touch('touchMove', x, y - 40)
  await phone.step('look', /Swipe/)
  await touch('touchEnd')
  await touch('touchStart', 206, 385)
  await touch('touchMove', 355, 385)
  await touch('touchEnd')
  await phone.step('map', /top left/)
  await checkLayout(phone.page)
  await phone.click('.locator')
  await phone.el('#finder').fill('AQ 3182')
  await phone.click('#map-go')
  await phone.el('.interact').filter({ hasText: 'Take a seat' }).waitFor()
  assert.ok(await phone.el('.instructions').isHidden())
  assert.equal(await phone.page.evaluate(() => qa.settings.tutorial), false)
  assert.deepEqual(errors, [])
  console.log('Touch HUD spacing, stick, swipe, map and classroom interaction passed')
} finally {
  await browser.close()
}
