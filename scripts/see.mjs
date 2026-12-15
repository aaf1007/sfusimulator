import { launch, testSite } from './browser.mjs'
const browser = await launch()
try {
  const [width, height] = (process.env.SIZE || '1120x650').split('x').map(Number)
  const page = await browser.newPage({ viewport: { width, height } })
  page.on('console', (msg) => {
    if (!msg.text().includes('ReadPixels')) console.log(msg.type(), msg.text().slice(0, 1600))
  })
  page.on('pageerror', (e) => console.log('ERROR', e.stack))
  await page.goto(testSite, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  console.log(
    await page.evaluate(() => {
      let gl = document.querySelector('canvas').getContext('webgl2')
      return gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }),
  )
  for (const arg of process.argv.slice(2)) {
    let [name, nums] = arg.split(':')
    if (nums?.startsWith('h,'))
      console.log(
        name,
        await page.evaluate((args) => window.hero(...args), nums.slice(2).split(',').map(Number)),
      )
    else if (nums?.startsWith('s,'))
      console.log(
        name,
        await page.evaluate((args) => window.student(...args), nums.slice(2).split(',').map(Number)),
      )
    else if (nums?.includes('@'))
      console.log(name, await page.evaluate((args) => window.room(...args), nums.split('@')))
    else if (nums)
      console.log(name, await page.evaluate((args) => window.shot(...args), nums.split(',').map(Number)))
    await page.waitForTimeout(220)
    await page.screenshot({ path: 'ref/' + name + '.jpg', quality: 92, timeout: 90000 })
  }
} finally {
  await browser.close()
}
