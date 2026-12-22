import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { extname, basename } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'
import sharp from 'sharp'
import { packHeights, elevationWidths } from '../src/elevation-codec.mjs'
import { probeLayout } from '../src/probe-layout.js'

export const mimeTypes = {
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.json': 'application/json',
  '.bin': 'application/octet-stream',
  '.gz': 'application/octet-stream',
  '.txt': 'text/plain;charset=utf-8',
}
const hash = (data) => createHash('sha256').update(data).digest('hex').slice(0, 16)
const zip = (data) => gzipSync(data, { level: 9 })
const json = (data) => zip(JSON.stringify(data))
const source = (name) => readFileSync('public/' + name)
const cache = 'node_modules/.cache/sfu-assets'

// Only the map outlines, search terms and route data are needed outdoors.
// Floors connected by stairs share one file, making the stair transfer
// synchronous even when the network goes away. The roof is outdoor scenery.
export function splitInteriors(indoors, chairs, directions) {
  const index = {},
    buildings = {}
  for (const [key, plan] of Object.entries(indoors)) {
    if (plan.outdoor) {
      index[key] = { ...plan, directions: directions[key] }
      continue
    }
    const { key: levelKey, code, name, level, spawn, halls, areas, rooms, ...floor } = plan
    const outline = { key: levelKey, code, name, level, spawn, halls, areas, rooms: [] }
    index[key] = outline
    const details = (buildings[code] ??= {})
    details[key] = {
      ...floor,
      directions: directions[key],
      rooms: rooms.map((r) => {
        const { id, b, sims, type, feature, annex, mid, p, door, doors, fit, ...contents } = r
        const seating = chairs[key + '/' + id]
        outline.rooms.push({ id, b, sims, type, feature, annex, mid, p, door, doors, fit })
        return { id, ...contents, seating }
      }),
    }
  }
  return { index, buildings }
}

// The low setting averages the four neighbouring light probes on a floor,
// preserving the vertical separation between underground corridors and roofs.
export function smallerDaylight(source) {
  const original = gunzipSync(source)
  const output = Buffer.alloc(original.length / 4)
  let start = 0,
    offset = 0
  for (const {
    size: [w, h, d],
  } of probeLayout) {
    for (let y = 0; y < h; y++) {
      for (let i = start + w; i < start + w * d; i++) original[i] += original[i - w]
      for (let z = 0; z < d; z += 2)
        for (let x = 0; x < w; x += 2) {
          const i = start + z * w + x
          const value = (original[i] + original[i + 1] + original[i + w] + original[i + w + 1] + 2) >> 2
          // Preserve both endpoints and stay within two brightness steps.
          output[offset++] = Math.round(value / 5) * 5
        }
      for (let i = offset - 1; i >= offset - (w * d) / 4 + w / 2; i--) output[i] -= output[i - w / 2]
      start += w * d
    }
  }
  if (start !== original.length) throw Error('Unexpected daylight grid')
  return zip(output)
}

async function cached(data, version, encode) {
  mkdirSync(cache, { recursive: true })
  const file = cache + '/' + hash(data) + '-' + version
  if (existsSync(file)) return readFileSync(file)
  const result = await encode()
  writeFileSync(file, result)
  return result
}
async function webp(data, width, options) {
  const config = { effort: 5, ...options }
  const key = hash(JSON.stringify([sharp.versions, width, config]))
  return cached(data, key, () => sharp(data).resize({ width }).webp(config).toBuffer())
}

export async function packageAssets() {
  const files = readdirSync('public').filter((file) => !file.startsWith('.'))
  const common = {},
    performance = {}
  const read = (name) => JSON.parse(source(name + '.json'))
  const { index, buildings } = splitInteriors(read('indoors'), read('chairs'), read('directions'))
  common['directory.gz'] = json(index)
  for (const [code, building] of Object.entries(buildings))
    common['rooms-' + code + '.gz'] = json(building)
  for (const file of files) {
    if (['indoors.json', 'chairs.json', 'directions.json'].includes(file)) continue
    const data = source(file)
    if (file in elevationWidths) {
      const samples = new Int16Array(data.buffer, data.byteOffset, data.length / 2)
      common[file + '.gz'] = zip(packHeights(samples, elevationWidths[file]))
    } else if (file.endsWith('.json') && file !== 'campus.json') common[file + '.gz'] = zip(data)
    else common[file] = data
  }
  performance['daylight.bin'] = await cached(common['daylight.bin'], 'light-2', () =>
    smallerDaylight(common['daylight.bin']),
  )
  // Keep signed road distances lossless. Cloud channels are lighting samples,
  // so use high quality at the reduced resolution. Preserve full-size assets
  // for Balanced, High and the portable file.
  for (const file of ['ground.webp', 'streets.webp', 'sky-ambient.webp', 'sky-sun.webp']) {
    const width = file.startsWith('sky-') ? 2048 : 2680
    performance[file] = await webp(
      common[file],
      width,
      file === 'streets.webp' ? { lossless: true } : { quality: 90 },
    )
  }
  for (const name of ['games.webp', 'passages.webp']) {
    const data = common[name]
    const compressed = await webp(data, name === 'games.webp' ? 1408 : 2048, { quality: 84 })
    if (compressed.length < data.length) common[name] = compressed
  }
  return { common, performance }
}

// Only hashed files live under the immutable cache policy. The credits,
// data download, favicon and game cards keep stable public URLs.
export function publishAssets({ common, performance }, write) {
  function publish(items) {
    const index = {}
    for (const [file, bytes] of Object.entries(items)) {
      const suffix = extname(file)
      const path = ['licenses.txt', 'campus.json', 'peak.svg', 'games.webp'].includes(file)
        ? file
        : 'assets/' + basename(file, suffix) + '-' + hash(bytes) + (suffix === '.gz' ? '.bin' : suffix)
      write(path, bytes)
      index[file] = './' + path
    }
    return index
  }
  const mapping = { common: publish(common), performance: publish(performance) }
  return JSON.stringify(mapping).replaceAll('<', '\\u003c')
}
