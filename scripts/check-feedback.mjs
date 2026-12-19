import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import assert from 'node:assert/strict'
import { site } from './online-client.mjs'
import { launch } from './browser.mjs'

const invoke = promisify(execFile)
async function review(...args) {
  const { stdout } = await invoke(process.execPath, ['scripts/moderate.mjs', ...args])
  return JSON.parse(stdout)
}
const browser = await launch()
const errors = []
try {
  // A player without a usable GPU should still be able to report it.
  const noGpu = await browser.newPage()
  await noGpu.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      if (kind.startsWith('webgl')) return null
      return context.call(this, kind, ...args)
    }
  })
  await noGpu.goto(site, { waitUntil: 'domcontentloaded' })
  await noGpu.getByRole('link', { name: 'Report a loading problem' }).click()
  await noGpu.getByRole('heading', { name: 'How was your visit?' }).waitFor()
  await noGpu.close()
  const page = await browser.newPage({
    viewport: { width: 360, height: 692 },
    hasTouch: true,
    isMobile: true,
  })
  const sent = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (r) => sent.push(new URL(r.url()).pathname))
  await page.context().addCookies([{ url: site, name: 'sfu', value: 'f'.repeat(32) }])
  const post = (path, body, origin = site) =>
    page.request.post(site + '/api/' + path, { headers: { Origin: origin }, data: body })
  assert.equal((await post('feedback', { rating: 5 }, 'https://example.com')).status(), 403)
  assert.equal((await post('review', { action: 'feedback' })).status(), 403)
  assert.equal((await post('feedback', { rating: 1, room: 'private' })).status(), 400)
  assert.equal((await post('feedback', { rating: 5, note: 'me@example.com' })).status(), 400)
  await page.goto(site + '/feedback')
  const rating = page.getByRole('radio', { name: /4 out of 5/ })
  await rating.check()
  await page.selectOption('[name=topic]', 'speed')
  await page.selectOption('[name=device]', 'phone')
  const note = page.locator('textarea')
  await note.fill('Map took a while to open on my phone.')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  assert.ok(!sent.some((url) => /three-|main-|\.bin|^\/api/.test(url)))
  await page.route('**/api/feedback', (r) => r.abort(), { times: 1 })
  await page.getByRole('button', { name: 'Send feedback' }).click()
  await page.getByRole('alert').waitFor()
  assert.equal(await note.inputValue(), 'Map took a while to open on my phone.')
  const request = page.waitForRequest((r) => r.url().endsWith('/api/feedback'))
  await page.getByRole('button', { name: 'Try again' }).click()
  const headers = await (await request).allHeaders()
  assert.ok(!headers.cookie && !headers.authorization)
  await page.getByRole('status').waitFor()
  assert.ok(!(await page.locator('textarea').count()))
  const feedback = await review('feedback')
  assert.equal(feedback.rows.length, 1)
  const entry = feedback.rows[0]
  assert.deepEqual(Object.keys(entry).sort(), ['created', 'device', 'id', 'note', 'rating', 'topic'])
  assert.equal(entry.rating, 4)
  assert.equal(entry.topic, 'speed')
  assert.equal(entry.device, 'phone')
  assert.equal(entry.note, 'Map took a while to open on my phone.')
  assert.ok((await review('remove-feedback', String(entry.id))).ok)
  assert.deepEqual((await review('feedback')).rows, [])
  await page.close()
  const game = await browser.newPage({ viewport: { width: 1000, height: 720 } })
  game.on('pageerror', (e) => errors.push(e.message))
  await game.goto(site)
  await game.locator('[data-act=start]').first().click()
  await game.locator('#spot').filter({ hasText: 'Reflecting Pond' }).waitFor()
  await game.keyboard.press('Escape')
  await game.getByRole('button', { name: 'Give feedback' }).click()
  await game.locator('textarea').fill('Classroom at AQ 3182')
  await game.keyboard.press('m')
  assert.equal(await game.locator('textarea').inputValue(), 'Classroom at AQ 3182m')
  await game.getByRole('radio', { name: /5 out of 5/ }).check()
  await game.getByRole('button', { name: 'Send feedback' }).click()
  await game.getByRole('button', { name: 'Resume game' }).click()
  await game.locator('.scrim').waitFor({ state: 'hidden' })
  assert.equal((await review('feedback')).rows[0].rating, 5)
  assert.equal((await review('capacity')).rows[0].players, 0)
  assert.deepEqual(errors, [])
  console.log(
    'Standalone mobile feedback, privacy, validation, retry, moderator access, removal and pause menu passed',
  )
} finally {
  await browser.close()
}
