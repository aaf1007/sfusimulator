// Bake a walkable half-metre grid from the live geometry. High bits encode blocked
// edges at cliffs and retaining walls. Low bits are the routing preference.
import { walkingGrid } from '../src/walking-grid.mjs'
import { launch, testSite } from './browser.mjs'
import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 240 } })
  page.on('pageerror', (e) => console.error(e.stack))
  await page.goto(testSite)
  await page.waitForFunction(() => window.ready)
  const res = await page.evaluate(async ({ x: x0, z: z0, width, height, step }) => {
    const { floorAt, solid, terrain } = window.qa.space
    const { paths } = await (await fetch('/campus.json')).json()
    const length = width * height
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const c = canvas.getContext('2d', { willReadFrequently: true })
    c.scale(1 / step, 1 / step)
    c.translate(-x0 + 0.25, -z0 + 0.25)
    c.lineCap = 'round'
    c.lineJoin = 'round'
    for (let j of [1, 0])
      for (let [t, w, n] of paths) {
        if (+(t > 0) !== j) continue
        c.strokeStyle = t > 0 ? '#f00000' : '#00ff00'
        c.lineWidth = Math.max(1.2, w - 0.21)
        c.beginPath()
        for (const [x, z] of n) c.lineTo(x, z)
        c.stroke()
      }
    const map = c.getImageData(0, 0, width, height).data
    const data = new Uint8Array(length),
      values = new Float32Array(length)
    function cliff(u, v, y, t, dx, dz) {
      if (Math.abs(t - y) < 0.265) return false
      const mid = floorAt(u + dx, v + dz)
      return Math.max(Math.abs(mid - y), Math.abs(t - mid)) > 0.265
    }
    for (let j = 1; j < height - 1; j++) {
      let z = z0 + step * j
      for (let i = 1; i < width - 1; i++) {
        const t = j * width + i,
          x = x0 + i * step,
          y = floorAt(x, z)
        if (solid(x, y, z, 0.318)) continue
        let cost = map[t * 4 + 1] > 97 ? 1 : map[t * 4] > 185 ? 4 : 3
        const paved =
          (Math.abs(z) < 16 && x < -55 && x > -579) ||
          (Math.abs(z) < 6 && x > 52 && x < 264) ||
          (Math.abs(z) < 67 && Math.abs(x) < 67 && Math.max(Math.abs(z), Math.abs(x)) > 49) ||
          (x < -21 && x > -41 && Math.abs(z) < 38) ||
          (Math.abs(z) < 2.3 && x < 50 && x > -51)
        if (paved) cost = 1
        else if (y > terrain(x, z) + 0.1) cost = 2
        if (cost === 3 && (z > 254 || z < -171 || x < -694 || x > 456)) cost = 5
        data[t] = cost
        values[t] = y
        if (data[t - 1] && cliff(x, z, y, values[t - 1], -0.25, 0)) {
          data[t] |= 64
          data[t - 1] |= 16
        }
        if (data[t - width] && cliff(x, z, y, values[t - width], 0, -0.25)) {
          data[t] |= 128
          data[t - width] |= 32
        }
      }
    }
    const { bridgeCells } = await import('/src/underpasses.js')
    const bridges = bridgeCells(
      (u, v) => Math.round((u - x0) / step) + Math.round((v - z0) / step) * width,
    )
    const q = new Uint32Array(length),
      seen = new Uint8Array(length)
    q[0] = Math.round((-20.8 - x0) / step) + Math.round((11 - z0) / step) * width
    seen[q[0]] = 1
    let cursor = 0,
      end = 1
    const moves = [1, width, -1, -width]
    while (cursor < end) {
      const idx = q[cursor++]
      const other = bridges.get(idx)
      if (other && data[other] && !seen[other]) {
        q[end++] = other
        seen[other] = 1
      }
      for (let k = 0; k < 4; k++) {
        if (data[idx] & (16 << k)) continue
        const j = idx + moves[k]
        if (data[j] && !seen[j]) {
          q[end++] = j
          seen[j] = 1
        }
      }
    }
    for (let i = 0; i < length; i++) if (!seen[i]) data[i] = 0
    for (const door of window.qa.entrances) {
      const k = Math.round((door.x - x0) / step) + Math.round((door.z - z0) / step) * width
      if (!data[k]) console.log('Snap', door.level, door.x, door.z)
    }
    window.navBytes = data
    return { length, end }
  }, walkingGrid)
  console.log('Connected square metres', res.end / 4)
  const arrays = []
  for (let start = 0; start < res.length; start += 1000000) {
    const chunk = await page.evaluate((i) => {
      let out = ''
      for (let j = i; j < i + 1000000; j += 25000)
        out += String.fromCharCode(...window.navBytes.subarray(j, j + 25000))
      return btoa(out)
    }, start)
    arrays.push(Buffer.from(chunk, 'base64'))
  }
  const data = Buffer.concat(arrays)
  if (data.length !== res.length || res.end < 4500000) throw Error('Map coverage changed')
  const buffer = gzipSync(data, { level: 9 })
  writeFileSync('public/walking.bin', buffer)
  console.log(data.length, buffer.length)
} finally {
  await browser.close()
}
