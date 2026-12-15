// Photograph rooms from near the rear centre, looking toward the board.
// Used to compare the effect of lighting, furniture and board changes.
import { launch, testSite } from './browser.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
const dir = 'ref/' + (process.env.OUT || 'teaching')
mkdirSync(dir, { recursive: true })
const b = await launch()
try {
  const [width, height] = (process.env.SIZE || '636x399').split('x').map(Number)
  const p = await b.newPage({ viewport: { width, height } })
  p.on('pageerror', (e) => {
    console.log(e.message)
    process.exitCode = 1
  })
  await p.goto(testSite)
  await p.waitForFunction(() => window.ready)
  const list = await p.evaluate(() =>
    Object.entries(window.qa.indoors).flatMap(([key, v]) =>
      v.rooms.map((r) => [key, r.id, r.sims, r.type]),
    ),
  )
  const names = process.argv.slice(2)
  const items = []
  for (let [key, id, sims, type] of list) {
    if (
      names.length &&
      !names.some((a) => a === id || a === type || a === key || a === key.split('-')[0])
    )
      continue
    const { photo, pose } = await p.evaluate(
      ([key, id]) => {
        const { indoors, space } = window.qa
        const room = indoors[key].rooms.find((r) => r.id === id)
        const [fx, fz, rot, width, depth, rise, rows] = room.fit
        const c = Math.cos(rot),
          s = Math.sin(rot)
        let ox = fx,
          oz = fz
        if (room.usable && !rise) {
          const [u, v] = room.usable
          const side = (u - fx) * c - (v - fz) * s
          ox += side * c
          oz -= side * s
        }
        window.room(key, id)
        const aims = [Math.min(0.8 * depth, 11.8)]
        const rear = Math.max(depth - 0.971, rows.at(-1)[0] + 0.279)
        let score = Infinity,
          pose
        for (let i = 0; i < 21; i++)
          for (let j = -12; j < 13; j++) {
            const u = j * 0.237,
              v = rear - i * 0.254
            if (v < 1.51) continue
            const x = ox + c * u + s * v,
              z = oz - s * u + c * v
            if (!space.inPolygon(x, z, room.p)) continue
            const y = space.roomHeight(room, x, z) + 1.61
            if (space.solid(x, y - 0.214, z, 0.21, 0.532)) continue
            const d = Math.abs(u) + Math.abs(v - Math.max(...aims)) * 0.438
            if (d < score) {
              score = d
              pose = [x, y, z, fx, 1.549 + (room.offset || 0) + rise * (1 - rows.length), fz, 1, 62]
            }
          }
        if (pose) window.shot(...pose)
        return { photo: document.querySelector('canvas').toDataURL('image/jpeg', 0.93), pose }
      },
      [key, id],
    )
    const label = key + '_' + id
    writeFileSync(dir + '/' + label + '.jpg', Buffer.from(photo.split(',')[1], 'base64'))
    items.push({ key, id, type, label, sims, pose })
  }
  writeFileSync(dir + '/views.json', JSON.stringify(items, null, 1))
  console.log(items.length, 'rear views')
} finally {
  await b.close()
}
