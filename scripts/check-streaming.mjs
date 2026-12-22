// Exercise actual production bundles. The Vite geometry tools intentionally
// read the complete source layers and cannot catch errors at this boundary.
import assert from 'node:assert/strict'
import { launch } from './browser.mjs'
import { site } from './online-client.mjs'

const browser = await launch()
const errors = []
async function open(mobile) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 760 },
    hasTouch: mobile,
    isMobile: mobile,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(20000)
  const paths = []
  page.on('request', (r) => paths.push(new URL(r.url()).pathname))
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  const el = (s) => page.locator(s)
  const click = (s) => el(s).first().click()
  const key = (k) => page.keyboard.press(k)
  const see = (s, hasText) => el(s).filter({ hasText }).first().waitFor()
  await page.goto(site)
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  await el('#loading').waitFor({ state: 'hidden' })
  const assets = await el('#campus-assets').evaluate((e) => JSON.parse(e.textContent))
  const path = (file) => new URL(file, site).pathname
  const requested = (file) => paths.includes(path(file))
  const requests = (file) => paths.filter((p) => p === path(file)).length
  assert.equal(
    paths.some((p) => /\/(rooms-|passages-|indoors\.|chairs\.|directions\.)/.test(p)),
    false,
  )
  for (const [name, file] of Object.entries(assets.performance)) {
    assert.equal(requested(file), mobile, name)
    assert.equal(requested(assets.common[name]), !mobile, name)
  }
  const bytes = await page.evaluate(() =>
    performance.getEntriesByType('resource').reduce((n, r) => n + r.encodedBodySize, 0),
  )
  assert.ok(bytes > 0 && bytes < (mobile ? 4250000 : 6200000), 'Startup over budget: ' + bytes)
  console.log(mobile ? 'Touch' : 'Desktop', bytes, 'encoded resource bytes, no interiors on startup')
  // Before request interception disables Chrome's HTTP cache, open a new
  // tab on the same device. Hashed assets should need no revalidation.
  const revisit = await context.newPage()
  revisit.on('pageerror', (e) => errors.push(e.message))
  await revisit.goto(site, { waitUntil: 'domcontentloaded' })
  await revisit.waitForFunction(() => window.ready, null, { timeout: 90000 })
  const cached = await revisit.evaluate(() => {
    const entries = performance
      .getEntriesByType('resource')
      .filter((entry) => new URL(entry.name).pathname.startsWith('/assets/'))
    return {
      assets: entries.length,
      transfers: entries.filter((entry) => entry.transferSize > 0).map((entry) => entry.name),
    }
  })
  assert.ok(cached.assets > 0)
  assert.deepEqual(cached.transfers, [])
  await revisit.close()
  console.log('Return visit reused all', cached.assets, 'hashed startup assets')
  return { page, el, click, key, see, assets, requested, requests }
}
try {
  const {
    page,
    el,
    click,
    key,
    see,
    assets: { common },
    requests,
  } = await open(false)
  const release = Promise.withResolvers()
  const block = common['rooms-AQ.gz']
  const glass = common['passages.webp']
  const releaseGlass = Promise.withResolvers()
  await page.route(
    new URL(glass, site).href,
    async (route) => {
      await releaseGlass.promise
      await route.fulfill({ status: 503, body: 'Offline' })
    },
    { times: 1 },
  )
  await page.route(new URL(block, site).href, async (route) => {
    await release.promise
    await route.continue()
  })
  await click('[data-act=start]')
  await see('#spot', 'Reflecting Pond')
  await click('.locator')
  const arrived = page.waitForRequest(new URL(block, site).href)
  await el('#finder').evaluate((input) => {
    for (const value of ['LIB 5053', 'AQ 3182']) {
      input.value = value
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }
  })
  await see('.selected-place', 'AQ 3182')
  await el('#finder').press('Enter')
  await el('.building-wait').waitFor()
  await arrived
  assert.equal(requests(block), 1)
  await key('Escape')
  await el('.building-wait').waitFor({ state: 'detached' })
  release.resolve()
  await see('.selected-place', 'seats in game')
  assert.ok(await el('#finder').isVisible())
  assert.ok((await el('#spot').textContent()).includes('Reflecting Pond'))
  await click('#map-go')
  await see('#spot', 'AQ 3182')
  assert.equal(requests(glass), 1)
  const failedGlass = page.waitForResponse(new URL(glass, site).href)
  releaseGlass.resolve()
  assert.equal((await failedGlass).status(), 503)
  await see('.interact', 'Take a seat')
  await key('e')
  await see('.interact', 'Stand up')
  await key('e')
  await see('.interact', 'Take a seat')
  await key('q')
  await el('[data-level]').filter({ hasText: '5000' }).first().click()
  await see('#level', '5000')
  assert.equal(requests(block), 1)
  assert.equal(requests(glass), 1)
  console.log('A delayed, unavailable passage view did not block entry or repeat the room download')
  assert.equal(requests(common['rooms-LIB.gz']), 0)
  await key('r')
  await see('#spot', 'Reflecting Pond')
  const recovered = page.waitForResponse(new URL(glass, site).href)
  await click('.locator')
  await el('#finder').fill('BLU 10031')
  await see('.selected-place', 'BLU 10031')
  await el('#finder').press('Enter')
  await see('#spot', 'BLU 10031')
  assert.ok((await recovered).ok())
  assert.equal(requests(glass), 2)
  assert.equal(requests(block), 1)
  await key('r')
  await see('#spot', 'Reflecting Pond')
  const gym = common['rooms-LDC.gz']
  await page.route(new URL(gym, site).href, (route) => route.fulfill({ status: 503, body: 'Offline' }), {
    times: 1,
  })
  await key('i')
  await click('[data-game=ball]')
  await see('.building-wait [role=status]', 'couldn’t load')
  assert.equal(requests(gym), 1)
  assert.ok((await el('#spot').textContent()).includes('Reflecting Pond'))
  await page.getByRole('button', { name: 'Retry' }).click()
  await see('.interact', 'Shoot')
  assert.equal(requests(gym), 2)
  console.log(
    'Shared room downloads, cancel, delayed preview, seats, floor transfer and failed entry retry passed',
  )
  await page.context().close()

  const phone = await open(true)
  await phone.click('[data-act=start]')
  await phone.see('#spot', 'Reflecting Pond')
  await phone.key('Escape')
  await phone.click('.pause [data-act=settings]')
  await phone.el('[data-setting=quality]').selectOption('High')
  const originals = Object.keys(phone.assets.performance).map(
    (name) => new URL(phone.assets.common[name], site).href,
  )
  await phone.page.waitForFunction(
    (files) =>
      files.every((url) => performance.getEntriesByName(url).some((r) => r.decodedBodySize > 0)),
    originals,
  )
  await phone.key('Escape')
  await phone.key('i')
  await phone.click('[data-game=exam]')
  await phone.click('.start-course')
  await phone.el('.course-hud').waitFor()
  assert.ok(phone.requested(phone.assets.common['rooms-AQ.gz']))
  await phone.key('Escape')
  await phone.click('[data-act=endGame]')
  await phone.key('Escape')
  await phone.click('[data-act=home]')
  await phone.click('[data-act=tour]')
  await phone.el('.tour-number').waitFor()
  for (const code of ['SUB', 'RCB', 'AQ'])
    assert.equal(phone.requests(phone.assets.common['rooms-' + code + '.gz']), 1)
  assert.equal(phone.requests(phone.assets.common['passages.webp']), 1)
  assert.deepEqual(errors, [])
  console.log('Touch quality upgrade, classroom challenge and campus tour passed')
} finally {
  await browser.close()
}
