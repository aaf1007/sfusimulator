import { launch } from './browser.mjs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const file = pathToFileURL(resolve('SFU-Rooms.html')).href
const browser = await launch()
const sizes = [
  [1440, 876],
  [390, 844],
  [1060, 725],
  [810, 698],
  [320, 634],
]

async function allRooms(page) {
  const summary = await page.evaluate(async () => {
    const failures = []
    let refs = 0,
      schematics = 0
    const pct = document.querySelector('#comparison')
    const img = document.querySelector('#photo')
    for (const r of rooms) {
      choose(r)
      await img.decode()
      const reason = []
      if (img.naturalWidth !== 1024 || img.naturalHeight !== 600 || !img.alt.includes(r.code))
        reason.push('view')
      if (el('code').textContent !== r.code || !nodes.get(r).hasAttribute('aria-current'))
        reason.push('selection')
      if (!el('drawing').getAttribute('aria-label').startsWith(r.code) || !(transform.scale > 0))
        reason.push('plan')
      const ratio = Number.parseFloat(pct.querySelector('b').textContent)
      if (!(ratio > 0 && ratio < 100 && Math.abs(ratio - r.iou) <= 0.00051)) reason.push('percentage')
      if (el('links').children.length !== Object.keys(r.links).length + 1) reason.push('links')
      if (el('links').children.length > 1) refs++
      if ('Seating diagram' in r.links) schematics++
      if (document.body.scrollWidth > innerWidth) reason.push('overflow')
      if (reason.length) failures.push([r.key, ...reason])
    }
    return {
      failures,
      codes: new Set(rooms.map((r) => r.code)).size,
      keys: new Set(rooms.map((r) => r.key)).size,
      refs,
      schematics,
    }
  })
  assert.deepEqual(summary, { failures: [], codes: 349, keys: 349, refs: 154, schematics: 69 })
  console.log('All 349 views, floor plans, percentages and reference lists passed')
}

async function check(width, height) {
  const page = await browser.newPage({ viewport: { width, height } })
  const issues = []
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('request', (request) => {
    if (/^https?:/.test(request.url())) issues.push(request.url())
  })
  page.on('console', (c) => {
    if (c.type() === 'error') issues.push(c.text().slice(0, 160))
  })
  await page.goto(file)
  await page.evaluate(() => document.fonts.ready)
  const code = page.locator('#code')
  const plan = page.locator('#drawing')
  assert.equal(await code.innerText(), 'AQ 3182')
  assert.equal(await page.locator('#items button').count(), 349)
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  await page.locator('#boundary').check()
  await page.locator('#furnished').uncheck()
  await page.locator('#measure').click()
  const scale = await page.evaluate(() => transform.scale)
  await plan.click({ position: { x: 80, y: 68 } })
  await plan.click({ position: { x: 179, y: 125 } })
  const value = await page.locator('#result').textContent()
  assert.match(value, /^\d+[.]\d\d m$/)
  assert(
    Math.abs(parseFloat(value) - Math.hypot(99, 57) / scale) < 0.01,
    'Incorrect scale for ' + width + 'px: ' + value,
  )
  await page.locator('#plan .zoom').click()
  await page.locator('#focus[open] canvas').waitFor()
  assert.equal(await page.locator('#result').textContent(), value)
  await page.keyboard.press('Escape')
  await page.locator('.views #drawing').waitFor()
  await page.locator('#measure').click()
  if (width <= 795) {
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
    assert.equal((await page.locator('.head').boundingBox()).y, 0)
    await page.locator('#browse').click()
  }
  const query = page.locator('#query')
  await query.fill('ASB 9700')
  await query.press('Enter')
  await page.waitForFunction(() => document.querySelector('h1').textContent === 'ASB 9700')
  if (width <= 795) await page.waitForFunction(() => scrollY === 0)
  assert(page.url().endsWith('/9700'))
  await page.locator('#render .zoom').click()
  await page.locator('#focus[open] img').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.views #photo').waitFor()
  await page.keyboard.press('/')
  await query.fill('WMX 2830')
  await query.press('Enter')
  assert.equal(await code.innerText(), 'WMC 2830')
  await page.goBack()
  await page.waitForFunction(() => document.querySelector('h1').textContent === 'ASB 9700')
  await page.keyboard.press('ArrowLeft')
  assert.notEqual(await code.innerText(), 'ASB 9700')
  if (width === 1440) {
    await page.locator('#furnished').check()
    await allRooms(page)
  }
  assert.deepEqual(issues, [])
  await page.close()
  console.log(width + '×' + height + ' offline search, navigation, measurement and enlargement passed')
}
try {
  for (const [width, height] of sizes) await check(width, height)
} finally {
  await browser.close()
}
