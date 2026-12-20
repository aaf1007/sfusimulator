// Collect the actual static scene used for walking. Only needed after
// architecture changes. The standalone HTML ships the baked light fields.
import { launch, testSite } from './browser.mjs'
import { execFileSync } from 'node:child_process'
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { probeLayout } from '../src/probe-layout.js'

mkdirSync('ref', { recursive: true })
const geometry = 'ref/static-geometry.bin'
async function capture() {
  const browser = await launch()
  try {
    const page = await browser.newPage({ viewport: { width: 400, height: 260 } })
    page.on('pageerror', (e) => console.error(e))
    await page.goto(testSite + '&baking=1')
    await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
    const count = await page.evaluate(async () => {
      const { scene, space } = window.qa
      const out = []
      let boxes = 0,
        triangles = 0
      const skip = new Set([
        'spray',
        'petal',
        'shade',
        'drift',
        'lit',
        'inside',
        'clearRail',
        'bark',
        'display',
      ])
      const vec = (e, i, s = 1) => [e[i] * s, e[i + 1] * s, e[i + 2] * s]
      const dot = (v) => Math.hypot(...v)
      function prism(coverage, p, u, v, w) {
        const extent = [dot(u), dot(v), dot(w)].sort((a, b) => b - a)
        if (extent[0] < 0.302 || extent[1] < 0.109 || extent[0] * extent[1] < 0.146) return
        if (
          p[0] + extent[0] < -735 ||
          p[0] - extent[0] > 425 ||
          p[2] + extent[0] < -200 ||
          p[2] - extent[0] > 290
        )
          return
        out.push(coverage, ...p, ...u, ...v, ...w)
        boxes++
      }
      scene.updateMatrixWorld(true)
      scene.traverse((m) => {
        if (
          !m.isMesh ||
          m.isReflector ||
          m.material?.isShaderMaterial ||
          m.material?.isMeshBasicMaterial
        )
          return
        const g = m.geometry,
          mat = m.material?.name
        if (!mat || skip.has(mat)) return
        if (m.isInstancedMesh) {
          const a = m.instanceMatrix.array
          const ball = g.type === 'IcosahedronGeometry',
            cyl = g.type === 'CylinderGeometry'
          const opacity =
            mat === 'mallGlass'
              ? 0.132
              : mat === 'skylight'
                ? 0.19
                : mat === 'leaf'
                  ? 0.227
                  : mat === 'shrub'
                    ? 0.558
                    : 1
          for (let j = 0; j < m.count; j++) {
            const i = 16 * j,
              d = ball ? 1.612 : cyl ? 1.763 : 1
            prism(opacity, vec(a, i + 12), vec(a, i, d), vec(a, i + 4, ball ? d : 1), vec(a, i + 8, d))
          }
        } else if (g.type === 'BufferGeometry') {
          const p = g.attributes.position.array,
            indices = g.index?.array,
            t = m.matrixWorld.elements
          const vertex = (k) => {
            const i = indices ? indices[k] * 3 : k * 3
            return [0, 1, 2].map(
              (j) => t[j] * p[i] + t[j + 4] * p[i + 1] + t[j + 8] * p[i + 2] + t[j + 12],
            )
          }
          for (let k = 0; k < (indices ? indices.length : p.length / 3); k += 3) {
            const vertices = [vertex(k), vertex(k + 1), vertex(k + 2)]
            if (vertices.every(([x, y, z]) => x < -745 || x > 433 || z < -205 || z > 292)) continue
            out.push(-1, ...vertices.flat(), 0, 0, 0)
            triangles++
          }
        }
      })
      const trees = await (await fetch('/trees.json')).json()
      const { treeSize } = await import('/src/canopy.js')
      for (const [x, z, height, pine] of trees) {
        const [h, width] = treeSize(x, z, height)
        if (!width) continue
        const d = width * (pine ? 0.215 : 0.436)
        prism(0.113, [x, space.terrain(x, z) + 0.629 * h, z], [d, 0, 0], [0, h * 0.549, 0], [0, 0, d])
      }
      window.skyGeometry = new Uint8Array(new Float32Array(out).buffer)
      return { boxes, triangles, bytes: window.skyGeometry.byteLength }
    })
    console.log('Light field input', count)
    if (count.boxes < 5000 || count.triangles < 500) throw Error('Incomplete exterior capture')
    const blocks = []
    for (let start = 0; start < count.bytes; start += 900000) {
      const encoded = await page.evaluate((i) => {
        let raw = ''
        for (let k = i; k < i + 900000; k += 30000)
          raw += String.fromCharCode(...window.skyGeometry.subarray(k, k + 30000))
        return btoa(raw)
      }, start)
      blocks.push(Buffer.from(encoded, 'base64'))
    }
    writeFileSync(geometry, Buffer.concat(blocks))
  } finally {
    await browser.close()
  }
}

if (!process.argv.includes('--reuse')) await capture()
if (!process.argv.includes('--capture')) {
  execFileSync(
    process.env.CXX || 'c++',
    ['-O3', '-std=c++17', '-pthread', 'scripts/skyfield.cpp', '-o', 'ref/skyfield'],
    { stdio: 'inherit' },
  )
  const fields = []
  for (const { name, size, origin, step } of probeLayout) {
    const output = 'ref/' + name + '-light.bin'
    execFileSync(
      './ref/skyfield',
      [geometry, output, ...size, ...origin, ...step, process.env.RAYS || 116].map(String),
      { stdio: 'inherit' },
    )
    const data = readFileSync(output)
    if (data.byteLength !== size.reduce((a, b) => a * b)) throw Error('Light volume dimensions changed')
    // A horizontal slice generally varies less than a vertical one.
    // Difference successive rows to preserve every byte through gzip.
    const [w, h, d] = size,
      delta = Buffer.allocUnsafe(data.length)
    let i = 0
    for (let y = 0; y < h; y++)
      for (let z = 0; z < d; z++) {
        const at = (z * h + y) * w
        for (let x = 0; x < w; x++) delta[i++] = data[at + x] - (z ? data[at + x - h * w] : 0)
      }
    fields.push(delta)
  }
  const light = gzipSync(Buffer.concat(fields), { level: 9 })
  writeFileSync('public/daylight.bin', light)
  console.log('Daylight', light.length)
}
