import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { publishAssets, smallerDaylight, splitInteriors } from '../scripts/campus-assets.mjs'
import { packHeights, unpackHeights, elevationWidths } from '../src/elevation-codec.mjs'
import { buildingStore, attachInteriors } from '../src/interiors.js'
import { flights } from '../src/flights.js'
import { probeLayout } from '../src/probe-layout.js'

const read = (name) => readFileSync('public/' + name)
const json = (name) => JSON.parse(read(name + '.json'))
const serialized = (value) => JSON.parse(JSON.stringify(value))

for (const [name, width] of Object.entries(elevationWidths)) {
  test(name + ' preserves every surveyed height', () => {
    const original = read(name)
    const samples = new Int16Array(original.buffer, original.byteOffset, original.length / 2)
    const unpacked = unpackHeights(packHeights(samples, width), width)
    assert.deepEqual(Buffer.from(unpacked), original)
  })
}

test('elevation residuals wrap without losing signed extremes and reject truncated rows', () => {
  const heights = Int16Array.of(-32768, 32767, 0, 1, -32768, 32767)
  const bytes = packHeights(heights, 2)
  assert.deepEqual(new Int16Array(unpackHeights(bytes, 2)), heights)
  for (const n of [0, 1, 2, 11]) assert.throws(() => unpackHeights(bytes.slice(0, n), 2), /dimensions/)
})

test('smaller daylight preserves the height layers and the mean of each group of four probes', () => {
  const full = read('daylight.bin')
  const coarse = gunzipSync(smallerDaylight(full))
  const raw = gunzipSync(full)
  assert.equal(raw.length, coarse.length * 4)
  let p = 0,
    q = 0,
    maxError = 0
  for (const {
    size: [w, h, d],
  } of probeLayout) {
    for (let y = 0; y < h; y++) {
      for (let j = w; j < w * d; j++) raw[p + j] += raw[p + j - w]
      for (let j = w / 2; j < (w * d) / 4; j++) coarse[q + j] += coarse[q + j - w / 2]
      for (let z = 0; z < d; z += 2)
        for (let x = 0; x < w; x += 2) {
          const i = p + z * w + x
          const average = Math.round((raw[i] + raw[i + 1] + raw[i + w] + raw[i + w + 1]) / 4)
          maxError = Math.max(maxError, Math.abs(coarse[q++] - average))
        }
      p += w * d
    }
  }
  assert.equal(q, coarse.length)
  assert.ok(maxError <= 2)
})

test('all buildings reassemble exactly without replacing pinned rooms or floors', () => {
  const plans = json('indoors'),
    chairs = json('chairs'),
    directions = json('directions')
  const { index, buildings } = serialized(splitInteriors(plans, chairs, directions))
  assert.equal(Object.keys(buildings).length, 28)
  // Walking across a stair landing must never require a second fetch.
  for (const { bottom, top } of flights) {
    const code = index[bottom].code
    assert.ok(buildings[code][bottom] && buildings[code][top])
  }
  const floor = index['AQ-03']
  const pinned = floor.rooms.find((r) => r.id === '3182')
  assert.ok(pinned)
  assert.equal(pinned.seating, undefined)
  assert.equal(floor.walls, undefined)
  for (const details of Object.values(buildings)) attachInteriors(index, details)
  assert.equal(index['AQ-03'], floor)
  assert.equal(
    floor.rooms.find((r) => r.id === '3182'),
    pinned,
  )
  assert.ok(pinned.seating.seats.length)
  for (const [key, plan] of Object.entries(plans)) {
    plan.directions = directions[key]
    for (const room of plan.rooms) room.seating = chairs[key + '/' + room.id]
  }
  assert.deepEqual(index, serialized(plans))
})

test('doorway, map and entry share a download, a preview backs off, and manual retry is immediate', async () => {
  let attempts = 0,
    prepared = 0,
    loaded = 0
  const plans = {
    'TC-RF': { code: 'TC', outdoor: true },
    'TC-01': { code: 'TC', rooms: [{ id: '100' }] },
    'TC-02': { code: 'TC', rooms: [{ id: '200' }] },
  }
  const details = {
    'TC-01': { walls: [1], rooms: [{ id: '100', entry: [0, 1] }] },
    'TC-02': { walls: [2], rooms: [{ id: '200', entry: [0, 2] }] },
  }
  const store = buildingStore({
    plans,
    clock: () => 10,
    read: async (code) => {
      assert.equal(code, 'TC')
      attempts++
      if (attempts === 1) throw Error('Network issue')
      if (attempts === 2) return { 'TC-01': details['TC-01'] }
      if (attempts === 3) return { ...details, 'TC-02': { rooms: [{ id: '201' }] } }
      return details
    },
    prepare: () => prepared++,
    loaded: () => loaded++,
  })
  await store.load('TC-RF')
  assert.equal(attempts, 0)
  assert.ok(store.ready(null))
  await assert.rejects(store.load('UNKNOWN'), /Unknown/)
  store.warm('TC-02')
  const first = store.load('TC-01')
  assert.equal(first, store.load('TC-02'))
  await assert.rejects(first, /Network/)
  store.warm('TC-01')
  assert.equal(attempts, 1)
  const retry = store.load('TC-01')
  assert.equal(store.warm('TC-02'), retry)
  await assert.rejects(retry, /Incomplete/)
  await assert.rejects(store.load('TC-02'), /match/)
  assert.equal(plans['TC-01'].walls, undefined)
  assert.equal(loaded, 0)
  assert.equal(store.ready('TC-02'), false)
  await store.load('TC-01')
  assert.equal(store.ready('TC-02'), true)
  await store.load('TC-02')
  assert.deepEqual(plans['TC-01'].rooms[0].entry, [0, 1])
  assert.equal(loaded, 1)
  assert.equal(attempts, 4)
  assert.equal(prepared, 4)
})

test('changing one building only invalidates that building in the hosted cache', () => {
  function publish(aq) {
    const common = {
      'rooms-AQ.gz': Buffer.from(aq),
      'rooms-SUB.gz': Buffer.from('union'),
      'campus.json': Buffer.from('{}'),
      'ground.webp': Buffer.from('full'),
    }
    const performance = { 'ground.webp': Buffer.from('small') }
    const files = new Map()
    const manifest = publishAssets({ common, performance }, (name, bytes) =>
      files.set('./' + name, bytes),
    )
    const index = JSON.parse(manifest)
    for (const [profile, assets] of Object.entries({ common, performance })) {
      for (const [key, bytes] of Object.entries(assets)) {
        const file = index[profile][key]
        assert.equal(files.get(file), bytes)
        if (key === 'campus.json') assert.equal(file, './campus.json')
        else assert.match(file, /^\.\/assets\/[\w-]+-[a-f0-9]{16}\.(bin|webp)$/)
      }
    }
    assert.notEqual(index.common['ground.webp'], index.performance['ground.webp'])
    return index
  }
  const before = publish('previous')
  const after = publish('updated')
  assert.notEqual(before.common['rooms-AQ.gz'], after.common['rooms-AQ.gz'])
  assert.equal(before.common['rooms-SUB.gz'], after.common['rooms-SUB.gz'])
  assert.deepEqual(before.performance, after.performance)
})
