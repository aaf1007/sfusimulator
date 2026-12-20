// Richard Bolton Park sits between the water tower and the school playing
// field. Equipment is grouped within the two mapped play areas.
import { PI, TAU, box, wall, beam, cyl, spot } from './kit.js'
import { terrain, block } from './space.js'
import { benches } from './garden.js'
import { face } from './facade.js'

const red = 0xc0262f,
  navy = 0x263d6d,
  gold = 0xf6b42a,
  steel = 0x434b50,
  cream = 0xf5edda

function post(x, z, top, r, colour) {
  const bottom = terrain(x, z) - 0.12
  cyl(x, (top + bottom) / 2, z, r, r, top - bottom, colour)
  block(x, (top + bottom) / 2, z, 2 * r, top - bottom, 2 * r)
}
function slide(x, z) {
  const y = terrain(x, z)
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) post(x + s * 0.74, z + t * 0.67, y + 2.48, 0.071, steel)
    wall(x + s * 0.74, y + 1.89, z, 0.1, 1.13, 1.38, s > 0 ? red : navy, 'plain')
    for (const v of [-0.38, 0, 0.38])
      cyl(x + s * 0.8, y + 2.14, z + v, 0.092, 0.092, 0.06, gold, 'plain', 8, 0, 0, PI / 2)
    box(x + s * 0.6, y + 1.88, z + 0.69, 0.27, 1.09, 0.12, navy, 'plain')
  }
  wall(x, y + 1.31, z, 1.58, 0.137, 1.48, navy, 'plain')
  for (let i = 1; i < 5; i++)
    beam([x - 0.69, y + i * 0.278, z - 0.67], [x + 0.69, y + i * 0.278, z - 0.67], 0.047, cream)
  block(x, y + 0.66, z - 0.67, 1.42, 1.32, 0.08)
  // The chute curves from a level platform into a flat runout.
  const end = terrain(x, z + 3.28) + 0.28
  const level = (t) => y + 1.382 + (end - y - 1.382) * t * t * (3 - 2 * t)
  for (let i = 0; i < 10; i++) {
    const a = level(i / 10),
      b = level((i + 1) / 10)
    const depth = Math.hypot(0.26, a - b),
      slope = Math.atan2(a - b, 0.26)
    const v = z + 0.81 + i * 0.26,
      h = (a + b) / 2
    box(x, h, v, 0.928, 0.072, depth + 0.017, gold, 'plain', 0, slope)
    for (const side of [-1, 1])
      box(x + side * 0.45, h + 0.086, v, 0.096, 0.22, depth + 0.056, gold, 'plain', 0, slope)
    block(x, h + 0.034, v, 1, 0.28 + Math.abs(a - b), 0.26)
  }
  for (const s of [-1, 1]) post(x + s * 0.36, z + 3.12, end, 0.05, steel)
  spot(x, y, z + 1, 2.6, 5.23)
}
function rocker(x, z) {
  const y = terrain(x, z)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      cyl(x + s * 0.73, y + i * 0.094, z, 0.142, 0.142, 0.061, navy)
    }
    for (const v of [-0.49, 0.49]) {
      cyl(x + s * 1.03, y + 0.586, z + v, 0.326, 0.326, 0.078, red, 'plain', 16, 0, PI / 2)
      cyl(x + s * 1.03, y + 0.724, z + v, 0.067, 0.067, 0.087, steel, 'plain', 8, 0, PI / 2)
    }
    box(x + s * 1.02, y + 0.49, z, 0.39, 0.087, 0.937, red, 'plain')
    beam([x + s * 1.03, y + 0.724, z - 0.49], [x + s * 1.03, y + 0.724, z + 0.49], 0.031, steel)
    block(x + s * 1.03, y + 0.58, z, 0.66, 0.67, 1.06)
  }
  wall(x, y + 0.37, z, 2.54, 0.154, 1.03, 0x555750, 'plain')
}
function swings(x, z) {
  const y = terrain(x, z)
  for (const s of [-1, 1]) {
    const a = x + s * 2.34
    for (const v of [-1, 1]) {
      const b = z + v * 1.28
      const foot = terrain(a, b) - 0.12
      beam([a, foot, b], [a, y + 2.71, z], 0.074, red)
      // Follow each inclined leg so the gap below the frame stays open.
      const rise = (y + 2.71 - foot) / 8
      const run = (z - b) / 8
      for (let t = 0.5; t < 8; t++)
        block(a, foot + t * rise, b + t * run, 0.148, rise + 0.06, Math.abs(run) + 0.14)
    }
    const u = x + s * 1.04
    wall(u, y + 0.47, z, 0.61, 0.11, 0.297, navy, 'plain')
    for (const edge of [-1, 1]) {
      beam([u + edge * 0.28, y + 0.47, z], [u + edge * 0.41, y + 2.68, z], 0.018, steel)
      block(u + edge * 0.345, y + 1.575, z, 0.166, 2.21, 0.036)
    }
  }
  wall(x, y + 2.69, z, 4.96, 0.18, 0.17, gold, 'plain')
}
function table(x, z) {
  const y = terrain(x, z)
  for (const s of [-1, 1]) {
    const u = x + s * 0.706
    for (const k of [-1, 1])
      beam([u, y - 0.162, z + k * 0.82], [u, y + 0.68, z + k * 0.23], 0.064, steel)
    box(u, y + 0.346, z, 0.104, 0.124, 2.04, steel, 'plain')
    wall(x, y + 0.426, z + s * 0.833, 2.12, 0.12, 0.39, 0x986537, 'cedar')
    for (const k of [-1, 1])
      benches.push({
        x: x + k * 0.464,
        z: z + s * 0.833,
        y: y + 1.18,
        angle: s > 0 ? 0 : PI,
        outdoor: true,
        desk: true,
      })
  }
  wall(x, y + 0.767, z, 2.24, 0.13, 0.84, 0xb98046, 'cedar')
  spot(x, y, z, 2.64, 2.34)
}

export const park = {
  x: 572.11,
  z: -154.34,
  yaw: 1.49,
  length: 11.64,
  width: 10.57,
  name: 'Richard Bolton Park',
}
export const school = {
  x: 580.6,
  z: -109.66,
  yaw: 0.017,
  length: 18.97,
  width: 10.94,
  name: 'University Highlands',
}
export const outdoorCourts = [park, school]
export function onCourt({ x, z }, court) {
  const dx = x - court.x,
    dz = z - court.z
  const c = Math.cos(court.yaw),
    s = Math.sin(court.yaw)
  return Math.abs(dx * c - dz * s) < court.width / 2 && Math.abs(dx * s + dz * c) < court.length / 2
}
// The backboards and the playable rims use the same offsets from the baseline.
export function basketballCourt(site) {
  const { x, z, yaw, length } = site
  const hoops = [-1, 1].map((sign) => {
    const nx = sign * Math.sin(yaw),
      nz = sign * Math.cos(yaw)
    const range = length / 2 - 1.55
    const a = x + nx * range,
      b = z + nz * range
    return { x: a, z: b, y: terrain(a, b) + 3.05, nx, nz }
  })
  return { ...site, hoops, level: null }
}
function backboard({ x, y, z, nx, nz }) {
  const f = face(x, y, z, Math.atan2(nx, nz))
  post(x + 1.4 * nx, z + 1.4 * nz, y + 0.56, 0.099, steel)
  f.part(0, 0.44, 0.92, 0.155, 0.16, 1.11, steel, 'plain')
  f.solid(0, 0.445, 0.411, 1.81, 1.14, 0.083, cream, 'plain')
  for (const s of [-1, 1]) {
    f.part(s * 0.31, 0.25, 0.363, 0.05, 0.47, 0.02, red, 'plain')
    f.part(0, 0.25 + s * 0.21, 0.363, 0.62, 0.05, 0.02, red, 'plain')
  }
  f.part(0, -0.018, 0.281, 0.14, 0.084, 0.18, red, 'plain')
  const ring = (a, r, h) => [x + r * Math.sin(a), y + h, z + r * Math.cos(a)]
  for (let i = 0; i < 16; i++) {
    const t = (TAU * i) / 16
    beam(ring(t, 0.229, 0), ring(t + TAU / 16, 0.229, 0), 0.018, 0xe15d25)
    beam(ring(t, 0.229, 0), ring(t + TAU / 8, 0.144, -0.374), 0.011, cream, 'plain', 0.011, 4)
  }
}
export function richardBoltonPark() {
  slide(613.1, -155.3)
  rocker(618.28, -152.51)
  swings(560, -156.3)
  rocker(560.5, -152)
  for (const [x, z] of [
    [550.2, -157.2],
    [560.5, -145],
    [577.9, -169.9],
    [624.8, -169.3],
  ])
    table(x, z)
  for (const site of outdoorCourts) for (const hoop of basketballCourt(site).hoops) backboard(hoop)
}
