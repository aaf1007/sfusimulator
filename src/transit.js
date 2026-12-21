import { PI, box, wall, cyl, sign, spot, metal, layer, slab, polygon, guardrail } from './kit.js'
import { ramp } from './science-fabric.js'
import { busBays } from './bus-bays.js'
import { block, floorAt, terrain, inPolygon, walkSurface } from './space.js'
import { bench, bin, lamp } from './garden.js'

const ink = 0x19242e,
  slate = 0x324754,
  blue = 0x1762a0,
  green = 0x9dc936,
  grey = 0xbec5c5
export const stops = []
function bus(x, z, yaw, rapid = false) {
  const y = terrain(x, z)
  const s = Math.sin(yaw),
    c = Math.cos(yaw)
  function point(u, v) {
    return [x + c * u + s * v, z + c * v - s * u]
  }
  const part = (u, h, v, w, height, d, color = grey, mat = 'plain') => {
    const [a, b] = point(u, v)
    box(a, y + h, b, w, height, d, color, mat, yaw)
  }
  const tyre = (u, h, v, r, t, color) => {
    const [a, b] = point(u, v)
    cyl(a, y + h, b, r, r, t, color, 'plain', 16, yaw, 0, PI / 2)
  }
  const length = rapid ? 18.1 : 12.36,
    half = length / 2,
    front = half - 0.32,
    paint = rapid ? 0x134844 : 0x37517a
  block(x, y + 1.67, z, 2.59, 3.35, length, yaw)
  spot(
    x,
    y,
    z,
    Math.abs(c) * 3.76 + Math.abs(s) * (length + 1.56),
    Math.abs(c) * (length + 1.56) + Math.abs(s) * 3.76,
  )
  part(0, 1.73, 0, 2.49, 2.65, length - 0.11, 0xc5cbce)
  part(0, 2.19, 0, 2.51, 1.52, length, 0x243444, 'glass')
  part(0, 2.92, 0, 2.56, 0.42, length, ink)
  part(0, 3.18, 0, 2.48, 0.22, length - 0.085, grey)
  part(0, 3.49, -half * 0.54, 2.21, 0.48, 4.2, 0x869295)
  for (let i = -2; i <= 2; i++) part(0, 3.74, -half * 0.54 + i * 0.69, 1.98, 0.047, 0.55, 0x445458)
  part(0, 0.74, 0, 2.55, 0.56, length, paint)
  part(0, 0.48, half, 2.56, 0.23, 0.16, 0x30353b)
  part(0, 0.83, half, 2.48, 0.37, 0.17, rapid ? green : grey)
  part(0, 1.21, half, 2.51, 0.23, 0.14, paint)
  part(0, 1.48, half, 2.54, 0.31, 0.16, ink)
  part(0, 2.03, half + 0.025, 0.058, 1.3, 0.075, ink)
  const [tx, tz] = point(0, half + 0.099)
  sign(
    rapid ? 'R5   DOWNTOWN' : '145   PRODUCTION WAY',
    tx,
    y + 2.94,
    tz,
    2.42,
    0.346,
    yaw,
    '#151817',
    '#ffb746',
  )
  for (let d of [-1, 1]) {
    part(d * 0.985, 0.96, half + 0.095, 0.369, 0.137, 0.075, 0xffedb0, 'lit')
    part(d * 1.35, 2.46, half - 0.24, 0.28, 0.08, 0.16, ink)
    part(d * 1.477, 2.28, half - 0.24, 0.14, 0.36, 0.16, ink)
    part(d * 1.263, 1.35, 0, 0.028, 0.118, length, rapid ? green : 0xe8b637)
    part(d * 1.273, 1.09, 0, 0.046, 0.347, length, rapid ? paint : blue)
    for (let j = 0; j < length / 1.62; j++) {
      const v = front - j * 1.62
      part(d * 1.267, 2.12, v, 0.055, 1.29, 0.078, ink)
      part(d * 1.266, 2.48, v - 0.79, 0.062, 0.05, 1.56, metal)
    }
    for (let v of [front - 2.71, 1.83 - half, ...(rapid ? [0.57] : [])]) {
      tyre(d * 1.18, 0.525, v, 0.527, 0.28, 0x222527)
      tyre(d * 1.33, 0.525, v, 0.298, 0.052, 0x97a2a9)
      tyre(d * 1.373, 0.525, v, 0.133, 0.062, 0x37444e)
    }
    if (rapid)
      for (let j = 0; j < 11; j++)
        part(d * 1.298, 1.8, -1.67 + j * 0.105, 0.084, 2.66, 0.088, j % 2 ? 0x505251 : 0x333537)
  }
  for (let v of [front - 0.59, front - 6.59, ...(rapid ? [-3.53] : [])]) {
    part(-1.292, 1.49, v, 0.086, 2.28, 1.32, ink)
    for (let q of [-1, 1]) part(-1.34, 1.52, v + q * 0.313, 0.043, 2.08, 0.56, 0x305063, 'glass')
    part(-1.32, 0.379, v, 0.165, 0.142, 1.36, 0xe9b335)
  }
}
function bay({ key, pole: [x, z], approach, number, route, stop, link }) {
  const yaw = Math.atan2(approach[0] - x, approach[1] - z)
  const y = floorAt(x, z),
    s = Math.sin(yaw),
    c = Math.cos(yaw),
    name = 'BAY  ' + number,
    width = Math.max(0.81, route.length * 0.143)
  // The pole stops at the two-sided board so it cannot cover the route number.
  cyl(x, y + 1.26, z, 0.047, 0.072, 2.52, metal)
  box(x, y + 2.94, z, width, 0.87, 0.064, ink, 'plain', yaw)
  for (let q of [1, -1]) {
    const a = q === 1 ? yaw : yaw + PI
    sign(name, x + q * s * 0.036, y + 3.18, z + q * c * 0.036, width - 0.015, 0.43, a, '#1e5e97')
    sign(
      route,
      x + q * s * 0.037,
      y + 2.768,
      z + q * c * 0.037,
      width - 0.013,
      0.361,
      a,
      '#f5f4f1',
      '#183045',
    )
  }
  // The stop code faces both directions along the platform.
  box(x, y + 2.305, z, 0.56, 0.227, 0.104, ink, 'plain', yaw)
  for (const side of [-1, 1])
    sign(
      stop,
      x + s * side * 0.056,
      y + 2.305,
      z + c * side * 0.056,
      0.54,
      0.213,
      side > 0 ? yaw : yaw + PI,
      '#173654',
    )
  block(x, y + 1, z, 0.19, 2, 0.19)
  if (link) stops.push({ x, y, z, yaw, link, key })
}
// The 4 m terrain grid carries the road under the wheels. Each island
// sits one kerb above it and drops to the crossings at both ends.
function loadingIsland(x, width, y) {
  const north = -38.4,
    south = -16.6,
    run = 2,
    concrete = 0xcac5bc
  const length = south - north
  const centre = (north + south) / 2
  slab(x, y, centre, width, length, concrete)
  ramp(x, north - run / 2, width, run, terrain(x, north - run), y, false, concrete)
  ramp(x, south + run / 2, width, run, y, terrain(x, south + run), false, concrete)
  for (const side of [-1, 1])
    box(x + side * (width / 2 - 0.075), y, centre, 0.15, 0.018, length, 0xaca69b, 'stone')
  box(x + width / 2 - 0.21, y + 0.004, centre, 0.087, 0.01, length, 0xe2b657, 'plain')
}
function shelter(x, z) {
  const y = floorAt(x, z)
  bench(x, y, z, PI / 2, 3.38, true)
  bin(x, floorAt(x, z - 3.61), z - 3.61)
  const glass = 0x8da9b5
  for (const side of [-1, 1]) {
    const edge = z + side * 2.55
    wall(x - 0.63, y + 1.48, edge, 0.115, 2.96, 0.12, metal)
    wall(x + 0.68, y + 1.49, edge, 0.1, 2.98, 0.12, metal)
    wall(x + 0.03, y + 1.42, edge, 1.25, 2.42, 0.048, glass, 'clearRail')
    for (const h of [0.21, 1.21, 2.64]) box(x + 0.03, y + h, edge, 1.36, 0.06, 0.084, metal, 'plain')
  }
  const rear = x - 0.63
  wall(rear, y + 1.45, z, 0.051, 2.4, 5.07, glass, 'clearRail')
  for (const h of [0.24, 1.22, 2.64]) box(rear, y + h, z, 0.084, 0.056, 5.1, metal, 'plain')
  for (const d of [-0.85, 0.85]) box(rear, y + 1.49, z + d, 0.083, 2.93, 0.073, metal, 'plain')
  box(x + 0.09, y + 3.01, z, 2.01, 0.19, 5.78, ink, 'plain')
  box(x + 0.09, y + 2.9, z, 0.33, 0.062, 4.31, 0xffedc4, 'lit')
}
// The walk from Bay 1 turns along the top of the low retaining wall.
// Leave the crossing to Blusson open immediately west of the bend.
function exchangeWalk() {
  const road = [
    [260.64, -54.9],
    [285.22, -67.07],
    [289.92, -68.97],
  ]
  const bays = [
    [267.09, -56.06],
    [264.24, -54.42],
    [262.84, -52.83],
    [262.22, -50.66],
    [261.9, -48.28],
    [262.11, -45.97],
    [262.78, -43.18],
  ]
  const walk = [
    [
      ...road,
      [290.52, -67.3],
      [286.18, -65.22],
      ...bays,
      [260.4, -43.18],
      [259.86, -48.28],
      [260.38, -53.1],
    ],
  ]
  const top = (x, z) => 4.1 - (x - 264.5) * 0.027 - (z + 56.9) * 0.006
  polygon(walk, top, 0xd2cabc, 'tile', 0.62)
  walkSurface(275, -56, 32, 27, (x, z) => (inPolygon(x, z, walk) ? top(x, z) : -Infinity))
  const post = ([x, z]) => [x, top(x, z), z]
  guardrail(road.map(post), slate, ink)
  guardrail(bays.map(post), slate, ink)

  // The opposite rail follows the service lane around the portico.
  const north = [
    [263.58, -63.33],
    [266.91, -63.39],
    [282.09, -70.81],
    [283.27, -72.52],
    [286.45, -73.93],
    [292.9, -80.59],
    [293.94, -85.02],
  ]
  guardrail(
    north.map(([x, z]) => [x, floorAt(x, z), z]),
    slate,
    ink,
  )
}
export function transit() {
  layer('out')
  exchangeWalk()
  bus(267, -26.74, 0.005)
  bus(277.55, -31.55, 0.012, true)
  loadingIsland(262.5, 4.95, 4.15)
  loadingIsland(274.38, 2.84, 4.08)
  loadingIsland(282.37, 2.88, 4.08)
  loadingIsland(290.39, 2.83, 4.07)
  for (const platform of busBays) bay(platform)
  // Leave a continuous path along the kerb from either end of each island.
  shelter(261.95, -28.03)
  shelter(273.68, -27.72)
  shelter(281.65, -22.55)
  shelter(289.7, -21.83)
  for (let i = 0; i < 4; i++) lamp(296.18, terrain(296.18, -48 + i * 12), -48 + i * 12, 6.32)
}
