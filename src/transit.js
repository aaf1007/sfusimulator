import { PI, box, wall, cyl, sign, beam, spot, metal, glass, stone, slab, layer } from './kit.js'
import { block, terrain } from './space.js'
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
function bay(x, z, number, route, yaw, link) {
  const y = terrain(x, z),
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
  block(x, y + 1, z, 0.19, 2, 0.19)
  if (link) stops.push({ x, y, z, yaw, link })
}
export function transit() {
  layer('out')
  bus(267, -26.74, 0.005)
  bus(277.55, -31.55, 0.012, true)
  bay(263.5, -20.5, 1, '145', 0, 'west')
  bay(274.2, -24.1, 2, 'R5  N35', 0, 'west')
  bay(282.28, -17.62, 3, '143', 0, 'west')
  bay(366.42, 7.58, 4, '144', 0, 'west')
  // Only the uphill platform takes riders back to the main exchange.
  bay(-280, -49.6, 1, 'OUTBOUND', PI / 2)
  bay(-263.4, -47.9, 2, 'SFU EXCHANGE', -PI / 2, 'east')
  for (const [x, z] of [
    [273.72, -27.72],
    [281.6, -22.55],
    [289.41, -21.83],
    [262, -28],
  ]) {
    const y = terrain(x, z)
    bench(x, y, z, -PI / 2, 3.38, true)
    bin(x, y, z + 2.21)
    for (let j of [-1, 1]) {
      wall(x + 0.72, y + 1.53, z + 2.52 * j, 0.12, 3.07, 0.12, metal)
      box(x + 0.69, y + 1.82, z + 2.56 * j, 1.55, 1.62, 0.07, 0x44626e, 'glass')
    }
    box(x, y + 3.06, z, 2.34, 0.22, 6.05, 0x353e48, 'plain')
    box(x, y + 2.94, z, 0.38, 0.065, 4.31, 0xffedc4, 'lit')
  }
  for (let i = 0; i < 4; i++) lamp(296.18, terrain(296.18, -48 + i * 12), -48 + i * 12, 6.32)
  for (let i = 0; i < 10; i++) {
    let x = 300 + i * 0.94
    box(x, terrain(x, -18) + 0.045, -18, 0.58, 0.074, 4.02, 0xe5e3cf, 'plain')
  }
}
