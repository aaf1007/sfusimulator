import { BoxGeometry } from 'three'
import { box, wall, slab, incline, shape, beam, stair, sign, spot, metal, stone, PI, tint } from './kit.js'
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
  const apron = main ? 63.18 : 72.4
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
    // Recess the eastern end cheek into its aisle to allow the turn
    // from the track steps onto the front walk.
    const inset = x > centre && side > 0 ? 0.11 : 0
    const u = x + side * (width * 0.5 + 0.025 - inset)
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
      [u, first - 0.618, startZ + pitch / 2 - 0.102],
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
  // A timber soffit spans the through walk behind the booth.
  wall(centre, y + 1.47, 64.735, 17.89, 3.12, 2.43, 0x393b42, 'plain')
  box(centre, y + 3.04, 61.925, 17.89, 0.237, 3.79, 0xbe804c, 'soffit')
  for (let i = -3; i <= 3; i++) {
    const x = centre + i * 2.52
    box(x, y + 2.9, 62.11, 0.66, 0.046, 0.27, trim, 'plain')
    box(x, y + 2.87, 62.11, 0.578, 0.028, 0.203, 0xffe3a6, 'lit')
    box(x, y + 1.5, 63.485, 0.048, 2.88, 0.07, metal, 'plain')
  }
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
      box(centre + u * s, height, 69.2, 0.833, 0.075, 22.063, i % 3 ? 0xd49a5e : 0xce9056, 'soffit', 0, 0, a)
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
// Long treads connect the residence road to the long-jump runway. Fit
// the landings to the change in slope, keeping a clear turn at the foot.
function fieldSteps() {
  const x = -532.27,
    z = 126.27,
    dx = 23.77,
    dz = 12.03
  const run = Math.hypot(dx, dz)
  const yaw = Math.atan2(dx, dz)
  function point(t, y, r = 0) {
    return [x + (dx * t - dz * r) / run, y, z + (dz * t + dx * r) / run]
  }
  // Distance along the flight, elevation and tread count. The flat
  // landings are single treads at the preceding elevation.
  const stops = [
    [0, -14.205],
    [5.18, -15.105, 6],
    [6.27, -15.105, 1],
    [13.18, -17.025, 12],
    [14.36, -17.025, 1],
    [21.24, -18.695, 10],
    [22.37, -18.695, 1],
    [run, -19.47, 5],
  ]
  for (let i = 1; i < stops.length; i++) {
    const [a, hi] = stops[i - 1],
      [b, lo, n] = stops[i]
    const [u, y, v] = point((a + b) / 2, (hi + lo) / 2)
    stair(u, v, hi, lo, b - a, 2.28, 'z', n, concrete, 'stone', yaw)
    for (const s of [-1, 1]) {
      const edge = 1.135 * s,
        inset = 1.036 * s
      const [cx, cy, cz] = point((a + b) / 2, y - 0.28, edge)
      const pitch = Math.atan2(hi - lo, b - a)
      const length = Math.hypot(b - a, hi - lo)
      box(cx, cy, cz, 0.16, 0.89 * Math.cos(pitch), length, stone, 'stone', yaw, pitch)
      slopedBlock(point(a, hi - 0.28, edge), point(b, lo - 0.28, edge), 0.16, 0.89)
      handrail(point(a, hi + 1, inset), point(b, lo + 1, inset), 0.049)
      const posts = Math.ceil((b - a) / 1.75)
      for (let k = 0; k < posts; k++) {
        const f = k / posts
        const [px, h, pz] = point(a + (b - a) * f, hi + (lo - hi) * f, inset)
        box(px, h + 0.49, pz, 0.045, 1.052, 0.045, trim, 'plain', yaw)
      }
      if (i === stops.length - 1) box(...point(b, lo + 0.49, inset), 0.045, 1.052, 0.045, trim, 'plain', yaw)
    }
  }
}

// Recess the field stairs between the seating banks. The strip between
// the concrete and lane eight remains open for the length of the track.
function fieldGate(left, right, x, width, { front = edge, west = front } = {}) {
  const top = 78.39,
    foot = front - 0.072,
    back = 76.7
  const h = landing - turf
  const plinth = (a, b, z1, z2) => {
    slab((a + b) / 2, landing, (z1 + z2) / 2, b - a, z2 - z1, concrete, 'tile', h + 0.12)
    // Stop the wall below the top tread. A player's toes touch this
    // face just before their centre reaches that tread.
    const base = h - 0.22
    block((a + b) / 2, turf + base / 2, (z1 + z2) / 2, b - a, base, z2 - z1)
  }
  plinth(left, right, back, top)
  plinth(left, x - width / 2, top, west)
  plinth(x + width / 2, right, top, front)
  stair(x, (top + foot) / 2, landing, turf, foot - top, width, 'z', 9)
  for (const s of [-1, 1]) {
    const u = x + s * (width / 2 - 0.053)
    handrail([u, landing + 0.94, top + 0.035], [u, turf + 0.94, foot - 0.035], 0.049)
    for (let i = 0; i <= 3; i++) {
      const t = 0.025 + (0.95 * i) / 3
      box(u, landing - h * t + 0.44, top + (foot - top) * t, 0.045, 1.066, 0.045, trim, 'plain')
    }
  }
}

function sideStair(x, width, upper) {
  const top = 73.36,
    foot = 76.715
  stair(x, (top + foot) / 2, upper, landing, foot - top, width, 'z', 15)
  slab(x, upper, 72.88, width, 0.96, concrete)
  // The other rail follows the retaining wall at the end of the stand.
  const u = x - Math.sign(x - centre) * (width / 2 - 0.12)
  handrail([u, upper + 1, top], [u, landing + 1, foot], 0.055)
  for (let j = 0; j <= 4; j++) {
    const t = j / 4
    box(u, upper + (landing - upper) * t + 0.44, top + (foot - top) * t, 0.052, 1.13, 0.052, trim, 'plain')
  }
}

// Retain the open ends of each seating bank down to the field. The
// sloping wall follows the stair, leaving both turning landings clear.
function wingEdge(x, upper, front = edge) {
  const profile = [
    [72.4, upper],
    [73.36, upper],
    [76.715, landing],
    [front - 0.136, landing],
  ]
  for (let i = 1; i < profile.length; i++) {
    const [z1, y1] = profile[i - 1],
      [z2, y2] = profile[i]
    const top1 = [x, y1 + 0.197, z1],
      top2 = [x, y2 + 0.197, z2]
    // Match the top to the slope without tilting the ends or leaving
    // a triangular opening beneath the stair on the field side.
    const panel = new BoxGeometry(0.17, 1, z2 - z1)
    const positions = panel.attributes.position
    for (let j = 0; j < positions.count; j++) {
      const top = positions.getZ(j) < 0 ? y1 : y2
      positions.setY(j, positions.getY(j) < 0 ? -0.05 : top + 0.16 - turf)
    }
    panel.computeVertexNormals()
    const z = (z1 + z2) / 2
    shape(panel, x, turf, z, 1, 1, 1, stone, 'stone')
    const base = Math.min(y1, y2) - turf
    block(x, turf + base / 2, z, 0.17, base, z2 - z1)
    const depth = Math.abs(y1 - y2) + 0.32
    slopedBlock([x, y1 + 0.16 - depth / 2, z1], [x, y2 + 0.16 - depth / 2, z2], 0.17, depth)
    beam(top1, top2, 0.076, concrete)
    handrail([x, y1 + 1.06, z1], [x, y2 + 1.06, z2], 0.055)
    const posts = Math.ceil((z2 - z1) / 1.32)
    for (let k = 0; k < posts; k++) {
      const t = k / posts
      box(x, y1 + (y2 - y1) * t + 0.57, z1 + (z2 - z1) * t, 0.043, 1.02, 0.041, trim, 'plain')
    }
  }
  box(x, landing + 0.57, front - 0.136, 0.043, 1.02, 0.041, trim, 'plain')
}

// The four runs reverse at the ends of the east terrace. Use the same
// plane for the walking surface and the visible concrete on each run.
function eastTerrace(upper, lower) {
  const left = -369,
    right = -344.4,
    turn = 2.96
  const run = right - left,
    x = (left + right) / 2
  const width = 2.41,
    back = 60.51
  const fall = (upper - lower) / 4
  for (let i = 0; i < 4; i++) {
    const east = i % 2 === 0
    const y = upper - (i + 0.5) * fall,
      z = back + (i + 0.5) * width
    const slope = (east ? -fall : fall) / run
    const y1 = y - (slope * run) / 2,
      y2 = y + (slope * run) / 2
    incline(left, right, z, y1, y2, width, concrete)
    const h = upper - (i + 1) * fall
    const end = east ? right + turn / 2 : left - turn / 2
    slab(end, h, z + (i === 3 ? 0 : width / 2), turn, i === 3 ? width : 2 * width, concrete)
    if (i === 3) continue
    // The high side of each divider makes a continuous concrete seat.
    // Its open end is the full width of the landing.
    const divider = east ? left - turn / 2 : right + turn / 2
    const edge = z + width / 2
    const depth = 2 * fall + 0.57
    box(
      x,
      y + 0.38 - depth / 2,
      edge,
      Math.hypot(run, fall),
      depth,
      0.32,
      stone,
      'stone',
      0,
      0,
      Math.atan(slope),
    )
    slopedBlock([left, y1 + 0.38 - depth / 2, edge], [right, y2 + 0.38 - depth / 2, edge], 0.32, depth)
    wall(divider, Math.max(y1, y2) + 0.38 - depth / 2, edge, turn, depth, 0.32, stone)
    box(x, y + 0.4, edge, Math.hypot(run, fall), 0.048, 0.35, concrete, 'stone', 0, 0, Math.atan(slope))
  }
  slab(left - turn / 2, upper, back + width / 2, turn, width, concrete)

  // Low edge along the last run. The opening connects the lower landing
  // to the transverse aisle behind the east seating bank.
  const edge = back + 4 * width
  slab(x, lower, (72.44 + edge) / 2, run + 2 * turn, 72.44 - edge, concrete)
  wall(x, lower + 0.22, edge, run, 1.2, 0.23, concrete)
  wall(right + turn / 2, lower + 0.22, edge, turn, 1.2, 0.23, concrete)
  // The upper landing joins the path along Lorne Davies. Below it
  // the switchback ends are raised above the grass bank.
  const front = back + width
  const east = right + turn
  // Continue the first landing down to the path around the building.
  // Stopping at the retaining wall leaves a half-metre drop to the lawn.
  incline(east, -328, back + width / 2, upper - fall, -13.5, width, concrete)
  for (const [a, b, h] of [
    [front, front + width, upper - fall],
    [front + width, edge, upper - 3 * fall],
    [edge, 72.46, lower],
  ]) {
    wall(east - 0.079, (h + turf) / 2, (a + b) / 2, 0.174, h - turf + 0.28, b - a, stone)
    handrail([east - 0.079, h + 1.07, a], [east - 0.079, h + 1.07, b], 0.056)
    const n = Math.ceil((b - a) / 1.38)
    for (let i = 0; i <= n; i++)
      box(east - 0.079, h + 0.57, a + ((b - a) * i) / n, 0.058, 1.05, 0.058, trim, 'plain')
  }
  const eastStair = -340.58
  wall((east + eastStair) / 2, (lower + turf) / 2, 72.38, eastStair - east, lower - turf + 0.24, 0.177, stone)
  handrail([east - 0.08, lower + 1.07, 72.38], [eastStair, lower + 1.07, 72.38], 0.056)
  for (const [z1, z2, h] of [
    [back + width, back + 3 * width, upper],
    [back + 3 * width, edge, upper - 2 * fall],
  ]) {
    wall(left - turn + 0.21, (h + turf) / 2, (z1 + z2) / 2, 0.196, h - turf + 0.31, z2 - z1, stone)
    handrail([left - turn + 0.21, h + 1, z1], [left - turn + 0.21, h + 1, z2], 0.052)
    const n = Math.ceil((z2 - z1) / 1.38)
    for (let i = 0; i <= n; i++)
      box(left - turn + 0.21, h + 0.56, z1 + ((z2 - z1) * i) / n, 0.05, 1.05, 0.05, trim, 'plain')
  }
}

function concourse(upper, lower) {
  // The west wing roof and the walkway behind the press box are one
  // surface. The field access below it ends at the base of the wall.
  slab(-445.1, upper, 66.307, 45.08, 12.19, concrete, 'tile', 0.38)
  wall(-445.1, (turf + upper - 0.38) / 2, 66.307, 45.08, upper - 0.38 - turf, 12.19, 0x888679)
  const left = -422.56,
    right = -371.96
  slab((left + right) / 2, upper, 61.85, right - left, 3.04, concrete, 'tile', 0.38)
  for (const [x1, z1, x2, z2] of [
    [-467.49, 66.17, -467.49, 72.25],
    [-467.49, 72.25, -422.72, 72.25],
    [-422.72, 72.25, -422.72, 66.72],
  ]) {
    const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 2.35)
    const angle = Math.atan2(z1 - z2, x2 - x1)
    const width = Math.hypot(x2 - x1, z2 - z1) / n
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      box(
        x1 + (x2 - x1) * t,
        upper + 0.54,
        z1 + (z2 - z1) * t,
        width - 0.018,
        1.04,
        0.06,
        0x839797,
        'glass',
        angle,
      )
      box(x1 + ((x2 - x1) * i) / n, upper + 0.55, z1 + ((z2 - z1) * i) / n, 0.059, 1.09, 0.059, trim, 'plain')
    }
    box((x1 + x2) / 2, upper + 1.09, (z1 + z2) / 2, width * n, 0.065, 0.089, trim, 'plain', angle)
    block((x1 + x2) / 2, upper + 0.5, (z1 + z2) / 2, width * n, 1.25, 0.11, angle).glassTop = () =>
      upper + 1.13
  }
  // Close the retaining face below the upper concourse. The plaza
  // at field level continues past the west end of the bleachers.
  slab(-462.25, turf + 0.012, 77.884, 10.52, 10.94, concrete, 'tile')
  slab(-408.51, turf + 0.02, 82.065, 177.4, 2.29, concrete, 'tile')
  for (let i = 0; i < 5; i++) {
    const x = -465.64 + i * 2.29
    box(x, turf + 1.51, 72.42, 2.22, 3.02, 0.16, 0x505359, 'plain')
    box(x, turf + 2.65, 72.533, 2.03, 0.65, 0.082, 0x66858a, 'glass')
    for (const s of [-1, 1]) {
      box(x + s * 0.034, turf + 1.45, 72.511, 0.041, 2.83, 0.11, metal, 'plain')
      box(x + s * 0.152, turf + 1.12, 72.61, 0.038, 0.453, 0.075, metal, 'plain')
    }
  }
  box(-461.27, turf + 3.19, 72.71, 11.73, 0.2, 1.1, stone)
  eastTerrace(upper, lower)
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
  // The transverse path wraps behind each stair mouth.
  for (const [x, w] of [
    [centre, 41.6],
    [-437.73, 30.22],
    [-358.27, 26.8],
  ])
    slab(x, landing, edge - 0.437, w, 0.874, concrete, 'stone', 0.37)
  const top = section(centre, 41.6, 3, 16, 24)
  const wing = section(-437.73, 30.22, 2, 8, 21) + 0.075
  section(-358.27, 26.8, 2, 8, 21)
  fieldGate(-456.99, -452.84, -454.99, 2.1)
  fieldGate(-422.62, -416.8, -419.73, 2.95)
  fieldGate(-375.2, -371.67, -373.435, 1.48)
  // The path bends inwards at the east end before it meets the track.
  const eastFront = 80.52
  fieldGate(-344.87, -340.49, -342.8, 2.12, { front: eastFront, west: 80.61 })
  sideStair(-454.915, 4.15, wing)
  sideStair(-342.68, 4.38, wing)
  wingEdge(-456.9, wing)
  wingEdge(-340.58, wing, eastFront)
  fieldSteps()
  for (let [x, w] of [
    [-419.71, 5.82],
    [-373.435, 3.53],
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
  concourse(top + 0.075, wing)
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
