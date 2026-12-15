import { launch, site } from './browser.mjs'
import { mkdirSync } from 'node:fs'
let browser = await launch()
try {
  const [width, height] = (process.env.SIZE || '1280x745').split('x').map(Number)
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: !!process.env.TOUCH,
    hasTouch: !!process.env.TOUCH,
  })
  page.on('console', (msg) => {
    if (['warning', 'error'].includes(msg.type())) console.log(msg.type(), msg.text().slice(0, 1260))
  })
  page.on('pageerror', (e) => console.log('ERROR', e.stack))
  const start = Date.now()
  await page.goto(process.env.URL || site, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.ready, null, { timeout: 20000 })
  console.log('ready', Date.now() - start)
  const wait = (ms) => page.waitForTimeout(+ms)
  await wait(800)
  mkdirSync('ref', { recursive: true })
  for (let a of process.argv.slice(2)) {
    if (a.startsWith('+')) await page.keyboard.down(a.slice(1))
    else if (a.startsWith('-')) await page.keyboard.up(a.slice(1))
    else if (a.startsWith('!')) await page.keyboard.press(a.slice(1))
    else if (a.startsWith('~')) await wait(a.slice(1))
    else if (a.startsWith('#')) await page.locator(a.slice(1)).first().click({ timeout: 4000 })
    else if (a.startsWith('@')) console.log(await page.evaluate(a.slice(1)))
    else if (a.startsWith('=')) await page.keyboard.type(a.slice(1))
    else if (a.startsWith('.'))
      await page
        .locator('[data-act="' + a.slice(1) + '"]:visible')
        .first()
        .click({ timeout: 4000 })
    else if (a === 'fps')
      console.log(
        await page.evaluate(async () => {
          const t = performance.now(),
            frames = window.qa.frames
          await new Promise((r) => setTimeout(r, 2500))
          return {
            fps: (window.qa.frames - frames) / ((performance.now() - t) * 0.001),
            stats: window.qa.renderer.info.render,
          }
        }),
      )
    else await page.screenshot({ path: 'ref/' + a + '.jpg', quality: 94, timeout: 20000 })
  }
} finally {
  await browser.close()
}
