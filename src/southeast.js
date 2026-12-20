import { PI, box, wall, cyl, sign, slab, seedFor, pick, rand } from './kit.js'
import { entry } from './mall.js'
import { block } from './space.js'
import { parked } from './vehicles.js'
import { wallPart, ramp } from './science-fabric.js'
import { roofVent } from './north.js'
import { bench, bin, lamp } from './garden.js'

const floor = -6.433,
  roof = -2.696,
  mid = 144.204
const metal = 0x475357,
  silver = 0xbbc2c6,
  grey = 0x9b9e9d
const chalk = 0xe0ddcc,
  pave = 0xbeb6a7,
  side = 0xb0b8bd
function shade(x, z, a, w = 2.657) {
  const part = wallPart(x, z, a)
  part(0, floor + 1.93, 0, w, 1.58, 0.157, metal)
  part(0, floor + 1.944, 0.095, w - 0.127, 1.473, 0.073, 0x3e5158, 'glass')
  part(0, floor + 1.614, 0.143, w, 0.07, 0.084, metal)
  for (let i = -1; i <= 1; i++)
    part(i * (w / 2 - 0.035), floor + 1.946, 0.122, 0.071, 1.574, 0.171, metal)
  part(0, floor + 1.14, 0.125, w + 0.059, 0.117, 0.228, silver)
  part(0, floor + 3.047, 0.408, w + 0.31, 0.095, 1.037, silver, 'plain', 0.47)
  part(0, floor + 2.819, 0.839, w + 0.397, 0.162, 0.123, grey)
  for (let s of [-1, 1])
    part(s * w * 0.443, floor + 2.663, 0.41, 0.051, 0.057, 0.971, metal, 'trim', -0.368)
}
function classrooms() {
  const xa = 308.38,
    xb = 345.498,
    za = 129.329,
    zb = 157.264
  const x = (xa + xb) * 0.5,
    z = (za + zb) * 0.5,
    w = xb - xa,
    d = zb - za
  wall(x, (floor + roof) / 2 - 0.083, z, w, roof - floor + 0.135, d, side, 'siding')
  wall(x, floor - 0.393, z, w + 0.069, 0.927, d + 0.069, 0x808585, 'aggregate')
  box(x, roof - 0.097, z, w + 0.439, 0.303, d + 0.394, chalk, 'plain')
  for (let i = 0; i <= 10; i++) {
    const u = 308.884 + 3.632 * i
    box(u, roof - 0.021, z, 0.065, 0.259, d + 0.319, grey, 'trim')
    if (i >= 9) continue
    box(u, roof - 0.666, za - 0.084, 0.091, 1.093, 0.124, silver, 'trim')
    for (let q of [-1, 1]) {
      const c = z + q * 2.65
      if ((i + (q === 1 ? 1 : 0)) % 3 === 2) roofVent(u + 1.869, roof + 0.128, c, 1.611, 1.543)
      cyl(u + 0.279, roof + 0.226, c, 0.119, 0.147, 0.427, metal, 'plain', 8)
    }
  }
  for (let q of [-1, 1]) {
    const v = q > 0 ? zb : za,
      a = q > 0 ? 0 : PI
    for (let i = 0; i < 3; i++) {
      if (q > 0 && i === 0) continue
      const u = 317.945 + 10.98 * i
      for (let k = -1; k <= 1; k++) {
        const offset = u + 3.636 * k
        shade(offset, v + q * 0.052, a)
        box(offset + 1.717, floor + 2.498, v + q * 0.127, 0.152, 0.15, 0.24, 0xd1d1c7, 'plain', a)
      }
      box(u - 5.47, floor + 1.8, v + q * 0.066, 0.172, 3.427, 0.118, silver, 'plain')
    }
    box(x, roof - 0.259, v + q * 0.113, w + 0.328, 0.091, 0.269, grey)
    box(x, floor + 0.65, v + q * 0.037, w + 0.12, 0.065, 0.101, grey)
  }
  for (let [u, s] of [
    [xa, -1],
    [xb, 1],
  ]) {
    const a = (s * PI) / 2
    for (let v of [131.71, 135.397, 139.036, 149.545, 153.194]) {
      shade(u + s * 0.061, v, a)
    }
    const p = wallPart(u, mid, a)
    p(0, roof - 0.139, 0.833, 5.049, 0.255, 2.094, silver)
    p(0, roof - 0.285, 1.86, 5.173, 0.128, 0.189, grey)
    p(0, roof - 0.339, 0.864, 0.842, 0.062, 0.226, 0xffeacc, 'lit')
    for (let q of [-1, 1]) {
      wall(u + s * 1.477, floor + 1.724, mid + q * 2.341, 0.134, 3.669, 0.143, silver, 'plain')
      p(q * 1.998, floor + 2.08, 0.107, 0.584, 1.083, 0.226, metal)
      wall(u + s * 0.259, floor + 2.08, mid - s * q * 1.998, 0.454, 0.973, 0.11, 0x41545c, 'glass', a)
    }
  }
  slab(306.244, floor, mid, 4.547, 5.166, pave, 'tile', 0.313)
  slab(347.316, floor, mid, 3.887, 5.126, pave, 'tile', 0.333)
  ramp(301.776, 144.216, 4.439, 2.314, -6.789, floor, true)
  box(306.486, roof - 0.187, mid, 0.092, 0.448, 5.141, grey, 'plain')
  sign('South East Classroom Block', 306.423, roof - 0.183, mid, 4.98, 0.383, -PI / 2, '#3f4a51')
  entry('SECB-100', 'SECB', 345.916, floor, mid, PI / 2, 1)
}
function lot() {
  // Accessible bay off the east approach, and the short line of cars
  // perpendicular to the classrooms along the Upper Bus Loop side.
  const carColors = [0x303637, 0xe2e0cf, 0xa9b0af, 0x7f3132, 0x283945, 0x213239]
  slab(352.657, -6.545, 141.865, 14.736, 30.678, 0x75726e, 'aggregate', 0.21)
  for (let i = 0; i < 11; i++) {
    const z = 127.836 + i * 2.794
    box(349.978, -6.533, z, 5.333, 0.013, 0.081, chalk)
    if (i === 10 || i === 3 || i === 5 || i === 6 || i === 9) continue
    parked(350.155, -6.537, z + 1.403, PI * 0.5 + rand(-0.025, 0.019), pick(carColors), i % 3)
  }
  for (let z of [142.481, 146.131]) {
    box(350.834, -6.519, z, 7.641, 0.018, 0.115, 0xd9bf56)
    cyl(347.931, -6.051, z, 0.084, 0.086, 0.849, 0xcbad54)
    block(347.931, -6.051, z, 0.172, 0.849, 0.172)
  }
  lamp(347.186, -6.501, 131.37, 4.484)
  lamp(348.892, -6.543, 155.321, 4.429)
  // Small concrete retaining walls along the west pavement.
  for (let z of [134.05, 151.715]) {
    slab(306.846, -6.531, z, 3.747, 9.655, 0xbfb9af, 'tile', 0.378)
    wall(305.041, -6.292, z, 0.39, 0.887, 8.725, grey, 'aggregate')
    box(305.04, -5.809, z, 0.429, 0.088, 8.77, chalk, 'aggregate')
  }
  bench(307.411, -6.528, 151.09, -PI / 2, 3.406, true)
  bin(307.392, -6.526, 153.76)
}
export function southeast() {
  seedFor('South East Classroom Block')
  classrooms()
  lot()
}
