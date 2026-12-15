// A low-resolution, wide-angle view of the far side of each internal
// connection. Extract the perspective from the actual floor mesh. Panes
// are omitted during capture, so the atlas is never an input to itself.
import { launch, testSite } from './browser.mjs'
import { writeFileSync } from 'node:fs'
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 466, height: 466 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(testSite + '&hallViews=1')
  await page.waitForFunction(() => window.ready)
  const { data, count } = await page.evaluate(async () => {
    const { passages } = await import('/src/passages.js')
    const atlas = document.createElement('canvas')
    const n = 256,
      across = 8
    atlas.width = n * across
    atlas.height = n * Math.ceil(passages.length / across)
    const ctx = atlas.getContext('2d')
    const source = window.qa.renderer.domElement
    const order = [...passages].sort((p, q) => p.peer.level.localeCompare(q.peer.level))
    let plan
    for (const { id, peer } of order) {
      if (plan !== peer.level) {
        plan = peer.level
        window.room(plan, 'hall')
      }
      const x = peer.x + peer.s * 0.39,
        z = peer.z + peer.c * 0.39
      window.shot(x, 1.425, z, x + peer.s, 1.425, z + peer.c, 1, 105)
      ctx.drawImage(source, (id % across) * n, Math.floor(id / across) * n, n, n)
    }
    return { data: atlas.toDataURL('image/webp', 0.782).split(',')[1], count: order.length }
  })
  if (errors.length) throw Error(errors.join(', '))
  const bytes = Buffer.from(data, 'base64')
  if (bytes.toString('ascii', 8, 12) !== 'WEBP') throw Error('Image could not be encoded as WebP')
  writeFileSync('public/passages.webp', bytes)
  console.log(count, 'interior views,', bytes.length, 'bytes')
} finally {
  await browser.close()
}
