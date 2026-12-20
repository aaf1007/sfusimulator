import { beam, box, stair, pick, PI, sign, slab, wall } from './kit.js'
import { parked } from './vehicles.js'
import { floor, railBarrier, slopedBlock, terrain, walkSurface } from './space.js'
import { staircase } from './exterior-stairs.js'

// The mall and Dining Commons meet on the upper level. The walkways
// along either side of the car park cross the drive a storey lower.
const upper = -5.865,
  landing = -9.35,
  west = -8.48,
  mall = -6.03
const concrete = 0xbeb9ad,
  fascia = 0x918c7f,
  asphalt = 0x858481,
  enamel = 0xe5e9ea,
  steel = 0x536367,
  silver = 0xbec7c7
const slope = (landing - upper) / 71
const rampHeight = (x) => upper + slope * (x + 562)

function guard(x1, z1, x2, z2, y1, y2 = y1) {
  const dx = x2 - x1,
    dz = z2 - z1,
    length = Math.hypot(dx, dz),
    count = Math.ceil(length / 2.5)
  const top = [x1, y1 + 1.12, z1],
    end = [x2, y2 + 1.12, z2]
  railBarrier(top, end, 0.1)
  beam(top, end, 0.05, silver)
  beam([x1, y1 + 0.68, z1], [x2, y2 + 0.68, z2], 0.025, steel)
  box(
    (x1 + x2) / 2,
    (y1 + y2) / 2 + 0.155,
    (z1 + z2) / 2,
    0.16,
    0.42,
    Math.hypot(length, y2 - y1),
    concrete,
    'stone',
    Math.atan2(dx, dz),
    -Math.atan2(y2 - y1, length),
  )
  for (let i = 0; i <= count; i++) {
    const t = i / count
    box(x1 + dx * t, y1 + (y2 - y1) * t + 0.57, z1 + dz * t, 0.065, 1.1, 0.065, steel, 'plain')
  }
}

function incline(x1, x2, z, y1, y2, depth, color) {
  const x = (x1 + x2) / 2,
    w = x2 - x1,
    y = (y1 + y2) / 2,
    angle = Math.atan2(y2 - y1, w)
  floor(x, z, w, depth, y, (y2 - y1) / w, 0, 0.26)
  box(x, y - 0.13, z, w / Math.cos(angle), 0.26, depth, color, 'stone', 0, 0, angle)
}

function parkingRows() {
  // Four strips of stalls leave the central walk and both aisles open.
  for (const side of [-1, 1]) {
    for (const [row, occupied] of [
      [4.55, [1, 3, 4, 7, 11, 14, 16, 21, 25, 29]],
      [14.46, [0, 2, 6, 9, 10, 15, 16, 20, 24, 28]],
    ]) {
      const z = row * side
      for (let i = 0; i < 32; i++) {
        const x = -560.7 + i * 2.67
        if (side < 0 && Math.abs(x + 491) < 2.8) continue
        if (side > 0 && row > 10 && Math.abs(x + 513.1) < 3) continue
        const grade = side < 0 && x < -491 ? slope : 0
        const y = grade ? rampHeight(x) : upper
        for (const u of [-1, 1]) {
          if (u < 0 && i) continue
          box(
            x + 1.335 * u,
            y + 1.335 * u * grade + 0.015,
            z,
            0.083,
            0.02,
            5.24,
            enamel,
            'plain',
            0,
            0,
            Math.atan(grade),
          )
        }
        if (occupied.includes(i)) {
          const color = pick([0x583d42, 0xc2cdca, 0x27425e, 0x313a43, 0xb33722, 0xa2a59f])
          const facing = (i % 3 ? side : -side) * (row > 10 ? -1 : 1)
          parked(x, y, z, facing > 0 ? 0 : PI, color, i % 7 === 3 ? 2 : i % 2, facing * Math.atan(grade))
        }
      }
    }
  }
}

function upperDeck() {
  // The north aisle descends to the middle deck. The central spine
  // stays level from West Mall Centre to the dining entrance.
  slab(-522.2, upper, 4.6, 108, 11.2, asphalt, 'stone')
  slab(-569.1, upper, -6.1, 14.2, 10.2, asphalt, 'stone')
  slab(-571.8, upper, -14.55, 8.8, 6.7, asphalt, 'stone')
  slab(-563, upper, -14.55, 2, 6.7, asphalt, 'stone')
  incline(-562, -491, -9.45, upper, landing, 16.9, asphalt)
  slab(-479.6, upper, -9.45, 22.8, 16.9, asphalt, 'stone')
  slab(-545.5, upper, 14.05, 61.4, 7.7, asphalt, 'stone')
  slab(-489.8, upper, 14.05, 43.2, 7.7, asphalt, 'stone')
  box(-522.2, upper + 0.012, 0.435, 108, 0.018, 2.64, 0xbcb5a7, 'tile')
  for (const z of [-0.88, 1.75]) box(-522.2, upper + 0.025, z, 108, 0.019, 0.08, 0xe5bc51, 'plain')
  guard(-562, -1.03, -491, -1.03, upper)
  guard(-491, -1.03, -491, -17.82, upper)
  guard(-576.09, -17.82, -576.09, -5.31, upper)
  guard(-576.09, 5.31, -576.09, 17.82, upper)
  for (const s of [-1, 1]) guard(-577.8, s * 5.31, -576.09, s * 5.31, upper)
  guard(-576.09, -17.82, -567.4, -17.82, upper)
  guard(-564, -17.82, -562, -17.82, upper)
  guard(-562, -17.82, -491, -17.82, upper, landing)
  guard(-491, -17.82, -465.45, -17.82, upper)
  guard(-576.09, 17.82, -514.8, 17.82, upper)
  guard(-511.4, 17.82, -465.45, 17.82, upper)
  parkingRows()
}

// The entrance is on the north service road, behind and below the
// pedestrian bridge. Keep a floor at road level under the deck.
function visitorEntrance() {
  const x = -477.76
  walkSurface(x, -18.5, 13.6, 9, terrain)
  wall(x, -11.62, -14.68, 11.9, 4.35, 0.28, 0x2b3030, 'plain')
  for (let i = 0; i < 19; i++) box(x, -13.47 + 0.19 * i, -14.852, 11.3, 0.057, 0.076, 0x505552, 'plain')
  for (const s of [-1, 1]) {
    wall(x + s * 5.72, -11.52, -16.41, 0.49, 4.06, 3.17, fascia)
    wall(x + s * 5.72, -11.59, -20.07, 0.61, 4.41, 0.64, concrete)
    wall(x + s * 5.14, -12.1, -21.09, 0.19, 3.13, 0.19, enamel, 'plain')
    box(x + s * 5.14, -12.56, -21.09, 0.2, 0.47, 0.2, 0xc63618, 'plain')
  }
  wall(x, -10.58, -21.09, 10.45, 0.187, 0.19, enamel, 'plain')
  sign('DO NOT ENTER', x + 2.61, -10.585, -21.191, 2.27, 0.285, PI, '#ffc33c', '#3c2e1c')
  sign('ENTRANCE   ↑', x - 2.61, -10.585, -21.191, 2.27, 0.285, PI, '#235549')
  box(x, -8.13, -20.75, 8.61, 1.2, 0.102, 0x46525a, 'plain')
  sign('VISITOR PARKADE', x + 0.506, -8.13, -20.806, 7.34, 0.964, PI, '#f2f4f4', '#213954')
  sign('P', x - 3.71, -8.13, -20.806, 0.978, 0.964, PI, '#326cab')
}

// Lightweight glazed covers over the walkways, with posts on the
// outside edge. Keep the stair mouths and the junctions free of posts.
function cover(x1, x2, side) {
  const z = side * 19.29,
    count = Math.ceil((x2 - x1) / 3.15),
    bay = (x2 - x1) / count
  for (let i = 0; i < count; i++) {
    const x = x1 + (i + 0.5) * bay
    const y = sidewalkHeight(x)
    box(x, y + 2.8, z, bay, 0.079, 2.85, 0x8ca9ad, 'glass')
    box(x, y + 2.66, z + side * 1.36, bay, 0.266, 0.146, silver, 'plain')
    box(x, y + 2.71, z - side * 1.32, bay, 0.16, 0.106, silver, 'plain')
    box(x, y + 2.798, z, 0.063, 0.103, 2.88, enamel, 'plain')
    const post = x - bay / 2
    box(post, y + 2.673, z, 0.128, 0.203, 2.87, silver, 'plain')
    if (side === -1 ? Math.abs(post + 486.9) < 1.62 : Math.abs(post + 525.45) < 1.62) continue
    wall(post, y + 1.32, z + side * 1.3, 0.107, 2.725, 0.107, silver, 'plain')
  }
}

function sidewalkHeight(x) {
  if (x <= -576) return west
  if (x >= -552) return landing
  return west + ((landing - west) * (x + 576)) / 24
}

function walks() {
  // At Dining Commons a second walk runs underneath the upper entrance.
  slab(-577.4, west, 0, 2.8, 38.56, concrete)
  for (const s of [-1, 1]) {
    const z = s * 19.29
    slab(-577.4, west, z, 2.8, 2.78, concrete)
    incline(-576, -552, z, west, landing, 2.78, concrete)
    slab(-504.84, landing, z, 94.32, 2.78, concrete)
    guard(-554, s * 20.61, -552, s * 20.61, sidewalkHeight(-554), landing)
    guard(-552, s * 20.61, s === 1 ? -526.9 : -488.22, s * 20.61, landing)
    guard(s === 1 ? -524 : -485.58, s * 20.61, -457.76, s * 20.61, landing)
    guard(-457.76, s * 20.61, -457.76, s * 17.86, landing)
    cover(s > 0 ? -570.6 : -528, -457.8, s)
    for (let x = -549; x < -458; x += 6.44) {
      if (s === -1 && x > -490 && x < -470) continue
      if (s === 1 && Math.abs(x + 525.45) < 2) continue
      wall(x, -12.87, s * 20.15, 0.334, 6.52, 0.429, fascia)
    }
  }
  visitorEntrance()
}

function deckStairs() {
  for (const [x, side, top, y] of [
    [-565.7, -1, 11.2, upper],
    [-513.1, 1, 10.2, upper],
    [-463.76, -1, 9.6, mall],
    [-463.76, 1, 9.6, mall],
  ]) {
    const bottom = sidewalkHeight(x)
    staircase(x, top * side, 17.9 * side, y, bottom, 3.4)
    for (const s of [-1, 1]) {
      const edge = x + 1.7 * s
      guard(edge, top * side, edge, 17.9 * side, y)
      wall(edge, (y + bottom) / 2, ((17.9 + top) / 2) * side, 0.13, y - bottom, 17.9 - top, concrete)
    }
  }
  for (const side of [-1, 1]) guard(-462.06, side * 17.82, -458.43, side * 17.82, mall)
}

// Screen the lower bays behind the piers. Follow the ramp so the
// infill never protrudes into the parking stalls or closes a stair mouth.
function bays(x1, x2, side, y1 = upper, y2 = y1) {
  const x = (x1 + x2) / 2,
    z = side * 17.59
  const top = (y1 + y2) / 2,
    depth = 3.62
  const length = Math.hypot(x2 - x1, y2 - y1),
    bank = Math.atan2(y2 - y1, x2 - x1)
  const inset = depth / 2 + 0.13
  slopedBlock([x1, y1 - inset, z], [x2, y2 - inset, z], 0.23, depth)
  box(x, top - inset, z, length, depth, 0.23, 0x41494a, 'plain', 0, 0, bank)
  box(x, top - 0.32, side * 17.76, length, 0.46, 0.26, fascia, 'stone', 0, 0, bank)
  for (let i = 0; i < 13; i++) {
    const height = top - 0.74 - 0.198 * i
    box(x, height, side * 17.765, length, 0.065, 0.161, steel, 'plain', 0, 0, bank)
  }
}

function frame() {
  // Recess the three-storey facade behind the exposed concrete bands.
  wall(-522.2, -13.27, 1.65, 108, 7.24, 32.45, 0x434543, 'plain')
  wall(-529.15, -13.27, -16.13, 94.1, 7.24, 3.33, 0x434543, 'plain')
  wall(-470.05, -13.27, -16.13, 3.7, 7.24, 3.33, 0x434543, 'plain')
  bays(-576.2, -567.4, -1)
  bays(-564, -562, -1)
  bays(-562, -491, -1, upper, landing)
  bays(-491, -468.2, -1)
  bays(-576.2, -514.8, 1)
  bays(-511.4, -468.2, 1)
  wall(-575.98, -7.82, 0, 0.36, 3.86, 35.4, fascia)
  for (const s of [-1, 1]) {
    for (const y of [landing, -13.13]) box(-522.2, y - 0.19, s * 17.91, 108, 0.38, 0.47, concrete)
    for (let i = 0; i < 17; i++) {
      const x = -470.71 - i * 6.42
      if (s < 0 ? Math.abs(x + 565.7) < 2 : Math.abs(x + 513.1) < 2) continue
      const bottom = s < 0 && Math.abs(x + 477.76) < 5.94 ? landing : -15.9
      const top = s < 0 && x >= -562 && x < -491 ? rampHeight(x) - 0.18 : upper - 0.18
      wall(x, (top + bottom) / 2, s * 17.78, 0.45, top - bottom, 0.46, concrete)
    }
  }
  // Close the vertical changes at the central spine and ramp end.
  wall(-526.5, -7.89, -0.94, 71.03, 3.84, 0.22, fascia)
  wall(-490.89, -7.89, -9.4, 0.21, 3.84, 17.01, fascia)
}

// The service drive and the footbridge follow different axes. Leave the
// driving lane on the outdoor grid and join the walkway at its south end.
function courtyardBridge() {
  const x = -486.9
  walkSurface(x, -35.98, 3.4, 31.4, terrain)
  slab(x, landing, -35.98, 2.64, 30.6, concrete, 'tile', 0.26, { secondary: true })
  guard(x - 1.26, -51.2, x + 1.26, -51.2, landing)
  for (const side of [-1, 1]) {
    const edge = x + side * 1.26
    guard(edge, -20.61, edge, -51.2, landing)
    box(edge, landing + 2.66, -35.96, 0.135, 0.295, 30.7, silver, 'plain')
    for (let i = 0; i <= 10; i++)
      box(edge, landing + 1.85, -20.69 - 3.04 * i, 0.1, 1.91, 0.115, silver, 'plain')
  }
  for (let i = 0; i < 10; i++) {
    box(x, landing + 2.78, -22.21 - 3.04 * i, 2.83, 0.086, 3.04, 0x8ca9ad, 'glass')
    box(x, landing + 2.73, -20.69 - 3.04 * i, 2.82, 0.142, 0.097, silver, 'plain')
  }
  for (const z of [-21.6, -38.93, -49.85]) wall(x, -12.69, z, 1.06, 6.15, 0.53, fascia)
  // The residence path continues west alongside the building at grade.
  stair(-488.895, -33.74, -12.54, -13.62, 2.43, 1.92, 'x', 7, concrete)
  slab(-491.1, -12.54, -33.74, 2, 1.92, concrete)
}

// Retain exposed edges down to the bank. Trim the end cap at the head
// of a flight so it does not obstruct the turn toward Shell House.
function retainingRail([x, y, z], [u, h, v], cutback) {
  guard(x, z, u, v, y, h)
  const dx = u - x,
    dz = v - z
  const run = Math.hypot(dx, dz)
  const pitch = Math.atan2(y - h, run)
  const trim = cutback / run
  slopedBlock([x + dx * trim, y - 0.84, z + dz * trim], [u, h - 0.84, v], 0.23, 1.82)
  box(
    (x + u) / 2,
    (y + h) / 2 - 0.84,
    (z + v) / 2,
    0.23,
    1.82 * Math.cos(pitch),
    Math.hypot(run, y - h),
    concrete,
    'stone',
    Math.atan2(dx, dz),
    pitch,
  )
}

// A landing is one flat tread, with the same rotation and footprint
// checks as a flight. The rails turn at the north and south junctions.
function diagonal([x, y, z], [u, h, v], count, opening) {
  const dx = u - x,
    dz = v - z,
    length = Math.hypot(dx, dz)
  stair((x + u) / 2, (z + v) / 2, y, h, length, 2.52, 'x', count, concrete, 'stone', -Math.atan2(dz, dx))
  const offsetX = (-dz * 1.19) / length,
    offsetZ = (dx * 1.19) / length
  const trim = count > 1 ? 0.15 : 0
  const north = opening === 'north'
  retainingRail(
    north ? [-524.07, y, 29.95] : [x - offsetX, y, z - offsetZ],
    [u - offsetX, h, v - offsetZ],
    trim,
  )
  if (opening !== 'south')
    retainingRail([x + offsetX, y, north ? 32.59 : z + offsetZ], [u + offsetX, h, v + offsetZ], trim)
}

// Three public stair runs follow the diagonal footpath between the
// parkade and West Gym. The second landing opens south to Shell House.
function gymSteps() {
  const bend = -11.46,
    shell = -12.43,
    gym = -15.28
  const x = -525.45
  slab(x, landing, 22.645, 2.9, 3.93, concrete)
  stair(x, 27.28, landing, bend, 5.34, 2.9, 'z', 13, concrete)
  slab(x, bend, 31.295, 2.9, 2.69, concrete)
  for (const side of [-1, 1]) {
    const u = x + side * 1.38
    guard(u, 20.61, u, 24.61, landing)
    guard(u, 24.61, u, 29.95, landing, bend)
  }
  guard(-526.83, 29.95, -526.83, 32.59, bend)
  guard(-526.83, 32.59, -525.74, 32.59, bend)
  const turns = [
    [-525.28, bend, 31],
    [-522.75, bend, 32.05],
    [-520.11, shell, 33.13],
    [-519.04, shell, 33.57],
    [-515.07, gym, 35.22],
  ]
  diagonal(turns[0], turns[1], 1, 'north')
  diagonal(turns[1], turns[2], 6)
  diagonal(turns[2], turns[3], 1, 'south')
  diagonal(turns[3], turns[4], 19)
  guard(-519.5, 34.67, -519.5, 36.05, shell)
  wall(-519.5, shell - 0.62, 35.36, 0.18, 1.27, 1.45, concrete)
  slab(-520.28, shell, 35.12, 1.68, 1.86, concrete)
  slab(-513.73, gym, 36.13, 3.55, 3.12, concrete)
}

export function visitorParkade() {
  frame()
  upperDeck()
  deckStairs()
  walks()
  courtyardBridge()
  gymSteps()
}
