import { box, wall, slab, beam, stair, sign, spot, metal, stone, PI, tint } from './kit.js'
import { block, floor, railBarrier, slopedBlock } from './space.js'
import { benches } from './garden.js'

const turf = -19.38,
  first = turf + 1.52,
  rise = 0.362,
  pitch = 0.812
const centre = -396,
  startZ = 79.68
const landing = first + 0.047,
  edge = 80.891
const concrete = 0xbcb6ab,
  trim = 0x343741
function handrail(start, end, diameter) {
  beam(start, end, diameter, trim)
  railBarrier(start, end, diameter)
}
function row(x, y, z, n, width, colour, j) {
  const spacing = width / n
  // The end chairs can be used from the stair aisle.
  for (let k = 0; k < n; k++) {
    const u = x + spacing * (k + 0.5 - n * 0.5)
    const c = tint(colour, 0.878 + ((k * 173 + j * 71) % 11) * 0.019)
    box(u, y + 0.439, z, 0.464, 0.085, 0.386, c, 'seat', 0, -0.061)
    box(u, y + 0.688, z - 0.207, 0.464, 0.467, 0.085, c, 'seat', 0, -0.15)
    box(u, y + 0.919, z - 0.243, 0.418, 0.046, 0.078, c, 'seat', 0, -0.19)
    box(u - spacing * 0.5, y + 0.63, z - 0.032, 0.057, 0.06, 0.392, trim, 'seat')
    box(u - spacing * 0.5, y + 0.313, z - 0.104, 0.041, 0.588, 0.115, trim, 'seat')
    if (k === 0 || k === n - 1)
      benches.push({ x: u, z, angle: PI, y: y + 1.178, outdoor: true, stadium: true })
  }
  box(x + width * 0.5, y + 0.624, z - 0.033, 0.057, 0.059, 0.392, trim, 'seat')
  box(x, y + 0.3, z - 0.091, width, 0.117, 0.174, trim, 'plain')
  block(x, y + 0.465, z, width, 0.934, 0.45)
}
function section(x, width, banks, rows, count) {
  const main = banks === 3,
    gap = main ? 1.42 : 1.569,
    outside = 1.16,
    span = width / banks
  const len = rows * pitch,
    top = first + (rows - 1) * rise
  const back = startZ + 0.5 * pitch - len
  const apron = main ? 63.18 : x < centre ? 72.25 : 69.46
  const front = startZ + pitch * 0.5 + 0.355
  box(x, turf + 0.523, startZ - 0.147, width, 1.34, 1.21, 0x7f7f79)
  box(x, turf + 1.172, front - 0.21, width + 0.12, 0.728, 0.437, concrete)
  box(x, turf + 1.515, front - 0.212, width + 0.11, 0.05, 0.442, 0xe1dccd)
  block(x, turf + 0.602, front - 0.78, width, 1.54, 1.523)
  for (let j = 0; j < rows; j++) {
    const z = startZ - j * pitch,
      y = first + rise * j
    box(x, y - 0.386, z, width, 0.774, pitch + 0.013, concrete)
    floor(x, z, width, pitch, y)
    for (let i = 0; i < banks; i++) {
      const u = x + (i - (banks - 1) / 2) * span
      const cut = !main && x > centre && i === 1 && j === rows - 1
      const left = i === 0 ? outside : gap / 2
      const right = (i === banks - 1 ? outside : gap / 2) + (cut ? 0.54 : 0)
      row(
        u + (left - right) / 2,
        y,
        z,
        count - Number(cut),
        span - left - right,
        j < 8 ? 0xc22537 : 0x494c56,
        j,
      )
    }
  }
  for (let k = 0; k <= banks; k++) {
    const offset = k === 0 ? outside / 2 : k === banks ? -outside / 2 : 0
    // The first tread sits on the row slab. The second is half a row
    // higher. A smaller rise here gets buried under the solid seating rake.
    stair(
      x + (k - banks * 0.5) * span + offset,
      startZ - ((rows - 1) * pitch) / 2,
      top + rise / 2,
      first - rise / 2,
      len,
      offset ? outside : gap,
      'z',
      rows * 2,
      0xd4cdc3,
    )
  }
  const depth = Math.max(0.4, back - apron)
  slab(x, top + 0.075, back - depth * 0.5, width, depth, concrete, 'tile', 0.396)
  box(x, turf + (top - turf) * 0.5, back - depth * 0.5, width, top - turf - 0.02, depth, 0x8a8d86)
  // Sides of the cast-in-place rake, and the steel guard rail above.
  for (let side of [-1, 1]) {
    const u = x + side * (width * 0.5 + 0.025)
    const angle = Math.atan(rise / pitch)
    const mid = (back + startZ + 0.5 * pitch) * 0.5
    box(
      u,
      (top + first) * 0.5 - 0.618,
      mid,
      0.204,
      1.283,
      Math.hypot(len, rows * rise),
      concrete,
      'stone',
      0,
      angle,
    )
    slopedBlock(
      [u, top - 0.618, back],
      [u, first - 0.618, startZ + pitch / 2],
      0.204,
      1.283 / Math.cos(angle),
    )
    handrail([u, top + 1, back], [u, first + 1, startZ + pitch / 2], 0.052)
    for (let i = 0; i < rows; i++) {
      let v = startZ - i * pitch
      box(u, first + rise * i + 0.531, v, 0.052, 0.996, 0.049, trim, 'plain')
    }
  }
  return top
}
function pressBox(y) {
  wall(centre, y + 1.47, 62.98, 17.89, 3.12, 5.94, 0x393b42, 'plain')
  box(centre, y + 1.467, 65.98, 17.68, 2.685, 0.183, 0x29384a, 'glass')
  for (let j = -6; j <= 6; j++)
    box(centre + 1.412 * j, y + 1.478, 66.084, 0.062, 2.805, 0.067, 0x232731, 'plain')
  for (let h of [0.26, 1.579, 2.756]) box(centre, y + h, 66.084, 17.84, 0.048, 0.073, trim, 'plain')
  for (let s of [-1, 1]) {
    let x = centre + s * 14.9
    wall(x, -10.49, 63.53, 0.583, 5.18, 0.734, trim, 'plain')
    for (let i = 0; i < 7; i++)
      box(x - s * (1.74 - i * 0.56), y + 0.534, 65.87, 0.042, 1.041, 0.046, metal, 'plain')
    wall(x, y + 1.054, 65.87, 3.61, 0.05, 0.057, metal, 'plain')
  }
}
function canopy() {
  // The cantilever projects over the centre bank. A shallow double slope
  // drains toward the two gutters alongside the press booth.
  for (let s of [-1, 1]) {
    const x = centre + 10.525 * s,
      a = 0.035 * s
    box(x, -7.522, 69.19, 21.09, 0.348, 22.1, 0x796b5d, 'plain', 0, 0, a)
    box(x, -7.326, 69.19, 21.09, 0.051, 22.09, 0xadb2b0, 'plain', 0, 0, a)
    box(x, -7.554, 80.256, 21.09, 0.274, 0.073, trim, 'plain', 0, 0, a)
    for (let i = 0; i < 25; i++) {
      let u = (i + 0.5) * 0.84,
        height = -8.08 + u * 0.035
      box(
        centre + u * s,
        height,
        69.2,
        0.833,
        0.075,
        22.063,
        i % 3 ? 0xd49a5e : 0xce9056,
        'soffit',
        0,
        0,
        a,
      )
    }
    for (let i = 0; i < 4; i++) {
      const u = (i + 0.5) * 5.05
      for (let j = 0; j < 5; j++) {
        const z = 60.58 + j * 4.204,
          h = -8.16 + u * 0.035
        box(centre + u * s, h, z, 0.295, 0.081, 0.31, trim, 'plain')
        box(centre + u * s, h - 0.047, z, 0.204, 0.023, 0.214, 0xffd09b, 'lit')
      }
    }
  }
  for (let z of [63.12, 68.14, 73.16, 78.18])
    for (let s of [-1, 1])
      box(centre + s * 10.534, -7.936, z, 21.04, 0.038, 0.023, 0x826448, 'plain', 0, 0, 0.035 * s)
}
function access(x, width) {
  // Fit the entire flight between the front landing and lane eight.
  const foot = 82.974
  const length = foot - edge
  slab(x, turf + 0.014, (edge + 83) / 2, width, 83 - edge, concrete, 'tile')
  stair(x, (edge + foot) / 2, landing, turf, length, width, 'z', 8)
  for (const s of [-1, 1]) {
    const u = x + s * width * 0.44
    handrail([u, landing + 1, edge], [u, turf + 1, foot], 0.047)
    for (let j = 0; j <= 3; j++) {
      const h = landing + ((turf - landing) * j) / 3
      box(u, h + 0.45, edge + (length * j) / 3, 0.044, 1.1, 0.047, trim, 'plain')
    }
  }
}
function scoreboard() {
  const z = 129,
    x = -477.66
  for (let q of [-1, 1]) wall(x, turf + 3.07, z + q * 3, 0.28, 6.13, 0.46, trim, 'plain')
  box(x, turf + 6.296, z, 0.388, 5.246, 10.42, 0x191f2a, 'plain')
  sign('SFU    /    TERRY FOX FIELD', x + 0.201, turf + 8.335, z, 10.36, 1.058, PI / 2, '#aa1835')
  for (let s of [-1, 1]) {
    sign(s > 0 ? 'HOME' : 'GUEST', x + 0.205, turf + 7.13, z + s * 3.49, 2.51, 0.72, PI / 2, '#1c2228')
    sign('00', x + 0.205, turf + 5.565, z + s * 3.49, 2.31, 1.939, PI / 2, '#1c2228', '#ff5a32')
  }
  sign('00:00', x + 0.205, turf + 6.114, z, 3.94, 1.88, PI / 2, '#1c2228', '#ffb843')
}
export function grandstand() {
  // The front path bridges all four entries and the three seating banks.
  slab(-398.708, landing, edge - 0.437, 116.724, 0.874, concrete, 'stone', 0.37)
  const top = section(centre, 41.6, 3, 16, 24)
  section(-437.73, 30.22, 2, 8, 21)
  section(-358.27, 27.8, 2, 8, 21)
  for (const x of [-419.73, -373.697, -342.29, -454.99]) access(x, 2.946)
  for (const [x, w] of [
    [-419.73, 5.71],
    [-373.697, 2.97],
    [-342.29, 3.89],
    [-454.99, 4.16],
  ]) {
    slab(x, first + 0.026, 78.469, w + 0.23, 3.484, concrete, 'tile')
  }
  for (const [x, w] of [
    [-458.18, 5.75],
    [-336.86, 6.45],
  ]) {
    slab(x, first - 0.036, 78.71, w, 3.18, concrete, 'tile')
  }
  for (let [x, w] of [
    [-419.73, 5.71],
    [-373.697, 2.97],
  ]) {
    stair(x, 71.832, top + 0.063, first, 9.84, w - 0.041, 'z', 33)
    for (let s of [-1, 1]) {
      const u = x + s * (w * 0.5 - 0.195)
      handrail([u, top + 1.008, 66.912], [u, first + 0.946, 76.752], 0.061)
      for (let j = 0; j < 8; j++)
        box(
          u,
          first + 0.389 + (rise * 15 * j) / 7,
          76.75 - (j * 9.84) / 7,
          0.046,
          1.087,
          0.061,
          trim,
          'plain',
        )
    }
    slab(x, top + 0.074, 63.61, w, 6.647, concrete, 'tile')
  }
  pressBox(top + 0.075)
  canopy()
  scoreboard()
  // The single runway sits west of the double runway and sand pits.
  slab(-501.39, turf + 0.075, 123.16, 1.6, 48.58, 0xae493b, 'plain')
  for (const side of [-1, 1]) {
    box(-501.39 + side * 0.745, turf + 0.091, 123.16, 0.054, 0.029, 48.49, 0xeae5cf, 'plain')
  }
  for (const z of [92.42, 155.1]) slab(-493.625, turf + 0.081, z, 4.62, 9.75, 0xcaba92, 'tile')
  slab(-493.805, turf + 0.075, 123.77, 2.69, 53.1, 0xae493b, 'plain')
  for (let i = -1; i <= 1; i++)
    box(-493.805 + i * 1.29, turf + 0.091, 123.77, 0.071, 0.029, 52.9, 0xeae5cf, 'plain')
}
