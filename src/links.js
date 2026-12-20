import { cores } from './arcades.js'
import {
  PI,
  box,
  wall,
  slab,
  stair,
  beam,
  cyl,
  sign,
  stone,
  metal,
  glass,
  lightStone,
  layer,
} from './kit.js'
import { block, railBarrier, terrain, slopedBlock } from './space.js'
import { entry, entrances } from './mall.js'
import { deciduous, bench, bin, flowers, lamp } from './garden.js'

function address(key, name, x, z, a = PI, count = 2, y = terrain(x, z)) {
  const s = Math.sin(a),
    c = Math.cos(a)
  const w = count * 2 + 3.24
  box(x, y + 3.72, z, w, 0.265, 3.4, 0xc5bca7, 'stone', a)
  box(x, y + 3.5, z, w - 0.24, 0.07, 3.07, 0x8b857e, 'plain', a)
  box(x, y + 3.44, z, w * 0.6, 0.033, 0.33, 0xffe5bf, 'lit', a)
  for (let q of [-1, 1]) {
    const u = (w * 0.5 - 0.19) * q
    wall(x + u * c + s, y + 1.7, z - u * s + c, 0.295, 3.49, 0.37, stone, 'stone', a)
  }
  entry(key, name, x, y, z, a, count)
}
function staircase(x, start, end, y1, y2, width) {
  const run = Math.abs(end - start)
  if (end < start) return staircase(x, end, start, y2, y1, width)
  const n = Math.ceil(Math.abs(y1 - y2) / 0.155)
  stair(x, (end + start) / 2, y1, y2, run, width, 'z', n)
  for (let q of [-1, 1]) {
    let px = x + q * (width / 2 - 0.21)
    const a = [px, y1 + 0.84, start],
      b = [px, y2 + 0.84, end]
    beam(a, b, 0.046, metal)
    railBarrier(a, b, 0.092)
    for (let j = 0; j <= 6; j++) {
      let z = start + (run * j) / 6,
        h = y1 + ((y2 - y1) * j) / 6
      beam([px, h, z], [px, h + 0.84, z], 0.035, metal)
    }
    const theta = -Math.atan((y2 - y1) / run)
    const edge = px + q * 0.29
    slopedBlock([edge, y1 - 0.18, start], [edge, y2 - 0.18, end], 0.23, 0.78 / Math.cos(theta))
    box(
      edge,
      (y1 + y2) / 2 - 0.18,
      (end + start) / 2,
      0.23,
      0.78,
      Math.hypot(run, y1 - y2),
      stone,
      'stone',
      0,
      theta,
    )
  }
}
function concourse() {
  // The garden and four outside galleries sit on the lower storeys of the AQ.
  wall(0, -4.14, 0, 134.63, 7.66, 134.6, 0x8d8375)
  for (let q of [-1, 1]) {
    box(0, 0.63, q * 66.7, 134.55, 2.61, 2.3, 0xa59885)
    if (q === 1) box(q * 66.7, 0.63, 0, 2.3, 2.61, 134.5, 0xa59885)
    else for (const s of [-1, 1]) box(-66.7, 0.63, s * 38.001, 2.3, 2.61, 58.474, 0xa59885)
  }
  for (const { x, z, yaw, level, gallery } of cores) {
    entry(
      level,
      'Academic Quadrangle  /  4000',
      x + Math.sin(yaw) * 2.747,
      2.08,
      z + Math.cos(yaw) * 2.747,
      yaw,
      2,
    )
    entrances.at(-1).gallery = gallery
  }
  // South lecture concourse under the connecting Shrum wing.
  wall(0, 3.34, 67.75, 20.91, 5.09, 1.3, 0x505963, 'glass')
  box(0, 5.69, 66.73, 21.37, 0.72, 3.86, stone)
  for (let u of [-9.9, -3.7, 3.7, 9.9]) wall(u, 3.28, 66.93, 0.65, 4.64, 0.67, lightStone)
  entry('AQ-03', 'Shrum Science Centre   /   9000', 0, 2.08, 66.69, PI, 3).guideName = 'Shrum 9000'
  entry('SCC-03', 'Chemistry  /  8000', -7.02, 2.08, 66.61, PI, 1)
  // Stair down to the north court between RCB and Education.
  staircase(0, -68.39, -83.9, 2.08, -2.69, 16.46)
  entry('RCB-08', 'Robert C. Brown Hall', -8.656, -2.686, -106.302, PI / 2)
  entry('EDB-02', 'Education Building', 17.945, -2.69, -97.924, -PI / 2)
  for (let q of [-1, 1]) wall(q * 12.35, -0.9, -70.97, 7.74, 3.5, 0.54, stone)
  // Retaining plinth around the upper deck.
  for (let [x, z, w, d, h] of [
    [-175.776, 0, 91.337, 38, -5.09],
    [-233.4425, 0, 21.11, 36.3, -6.05],
    [-112.55, 0, 34.87, 37.21, -6.05],
  ]) {
    wall(x, h - 4.91, z, w, 9.72, d, 0x998e7e)
  }
  staircase(-236.5, 18.49, 34.05, -6, terrain(-236.5, 34.05), 6.3)
  staircase(-236.5, -18.49, -34.05, -6, terrain(-236.5, -34.05), 6.3)
  staircase(-477, -16.91, -34, -5.865, terrain(-477, -34), 5.8)
  // West end of the parkade connects directly to Dining Commons.
  slab(-575.97, -5.865, 0, 3.71, 10.8, stone)
  entry('DC-3000', 'Dining Commons', -577.71, -5.865, 0, PI / 2, 2)
}
function departments() {
  entry('ASB-09', 'Applied Sciences Building', 201.64, -1.761, 73.73, PI, 3)
  entry('SCK-03', 'Shrum • Kinesiology', 123.65, -5.314, 65.029, PI, 2)
  entry('SCP-03', 'Shrum • Physics', 68.19, 2.08, 73.96, PI, 2)
  entry('SCB-03', 'Biology  /  8000', 7.02, 2.08, 66.61, PI, 1)
  address('SCC-02', 'Shrum • Chemistry', -78.8, 110.4, -PI / 2)
  entry('SECB-100', 'SECB', 307.992, -6.433, 144.204, -PI / 2, 1)
  address('SSB-03', 'South Sciences Building', -58.7, 224.86, 0)
  address('TASC1-7000', 'Technology and Science  1', 218.1, 184.574, PI, 2, -9.155)
  address('TASC2-7000', 'Technology and Science  2', 108.22, 178.918, PI, 2, -10.705)
  address('DIS1-2000', 'Discovery 1', 434, 469.13, PI)
  address('DAC-100', 'Diamond Alumni Centre', -60.94, -212.06, 0.33, 2, terrain(-60.46, -210.66))
  entry('FPGH-1000', 'First Peoples’ Gathering House', 182.56, 2.18, 6.65, PI + 0.224, 2)
  entry('GAM-1000', 'Gibson Art Museum', 202.16, 2.17, -23.1, 0, 2)
}
export function links(indoors) {
  layer('out')
  concourse()
  departments()
  for (const door of entrances) if (!indoors[door.level]) throw Error('Unknown floor ' + door.level)
}
