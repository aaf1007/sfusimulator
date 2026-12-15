// Render the room guide with the actual game cameras. This deliberately
// leaves the rooms empty of moving avatars so the layouts are easy to see.
import { launch, testSite } from './browser.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = 'ref/room-guide'
mkdirSync(dir, { recursive: true })
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 600 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 180))
  })
  await page.goto(testSite)
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  const rooms = await page.evaluate(async () => {
    const { roomTypes } = await import('/src/atlas.js')
    return Object.entries(window.qa.indoors).flatMap(([key, p]) =>
      p.rooms.map((r) => [key, r.id, r.feature || roomTypes[r.type]]),
    )
  })
  const subset = process.argv.slice(2)
  for (const [i, [key, id]] of rooms.entries()) {
    if (subset.length && !subset.includes(id)) continue
    const img = await page.evaluate(
      ([key, id]) => {
        window.room(key, id)
        return window.qa.renderer.domElement.toDataURL('image/webp', 0.866)
      },
      [key, id],
    )
    assert(img.startsWith('data:image/webp;base64,'))
    assert.deepEqual(errors, [])
    writeFileSync(dir + '/' + key + '_' + id + '.webp', Buffer.from(img.split(',')[1], 'base64'))
    if ((i + 1) % 50 === 0) console.log(i + 1, 'rooms rendered')
  }
  writeFileSync(dir + '/titles.json', JSON.stringify(rooms))
  console.log(rooms.length, 'room titles')
} finally {
  await browser.close()
}
