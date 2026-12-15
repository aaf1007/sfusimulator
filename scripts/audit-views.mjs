import { launch, testSite } from './browser.mjs'
import fs from 'node:fs'
const b = await launch()
const out = 'ref/views'
fs.mkdirSync(out, { recursive: true })
try {
  const p = await b.newPage({ viewport: { width: 292, height: 168 } })
  p.on('pageerror', (e) => console.log(e.stack))
  await p.goto(testSite)
  await p.waitForFunction(() => window.ready)
  let count = 0
  const list = await p.evaluate(() =>
    Object.entries(window.qa.indoors).flatMap(([level, v]) => v.rooms.map((r) => [level, r.id, r.type])),
  )
  for (let [level, id, type] of list) {
    const path = out + '/' + type + '_' + level + '_' + id + '.jpg'
    if (process.argv.length > 2 && !process.argv.slice(2).includes(id)) continue
    const url = await p.evaluate(
      ([key, no]) => {
        window.room(key, no)
        return document.querySelector('canvas').toDataURL('image/jpeg', 0.81)
      },
      [level, id],
    )
    count++
    fs.writeFileSync(path, Buffer.from(url.split(',')[1], 'base64'))
  }
  console.log('Rendered test views for ' + count + ' rooms')
} finally {
  await b.close()
}
