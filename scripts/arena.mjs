// Publish only the AQ obstacle grid with the Worker. The rest of campus is
// needed for navigation in the browser but never read during a chase.
import { gunzipSync } from 'node:zlib'
import { readFileSync, writeFileSync } from 'node:fs'
import { gardenLimit } from '../src/party-protocol.mjs'
import { walkingGrid } from '../src/walking-grid.mjs'
const data = gunzipSync(readFileSync('public/walking.bin'))
const { x, z, step, width, height } = walkingGrid
if (data.length !== width * height) throw Error('Unexpected walking grid size')
const border = Math.ceil(gardenLimit / step) + 2
const rows = []
for (let i = -border; i <= border; i++) {
  const start = (i - z / step) * width - x / step - border
  rows.push(data.subarray(start, start + border * 2 + 1).toString('base64'))
}
writeFileSync('server/arena.json', JSON.stringify(rows, null, 2) + '\n')
