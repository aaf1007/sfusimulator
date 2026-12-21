import { PI, box, wall, cyl, sign, slab, stair, beam, handrail, seedFor } from './kit.js'
import { entry } from './mall.js'
import { terrain } from './space.js'
import { wallPart, ramp } from './science-fabric.js'
import { roofVent } from './north.js'
import { bench, bin, lamp } from './garden.js'

const floor = -6.334,
  roof = -2.696,
  mid = 142.27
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
    xb = 344.482,
    za = 128.27,
    zb = 156.32
  const x = (xa + xb) * 0.5,
    z = (za + zb) * 0.5,
    w = xb - xa,
    d = zb - za
  const base = floor - 1.24
  wall(x, (base + roof) / 2, z, w, roof - base, d, side, 'siding')
  box(x, floor - 0.583, z, w + 0.069, 1.307, d + 0.069, 0x808585, 'aggregate')
  box(x, roof - 0.097, z, w + 0.439, 0.303, d + 0.394, chalk, 'plain')
  for (let i = 0; i <= 10; i++) {
    const u = xa + 0.25 + ((w - 0.5) * i) / 10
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
      const u = 317.29 + 10.54 * i
      for (let k = -1; k <= 1; k++) {
        const offset = u + 3.636 * k
        shade(offset, v + q * 0.052, a)
        box(offset + 1.494, floor + 2.498, v + q * 0.127, 0.152, 0.15, 0.24, 0xd1d1c7, 'plain', a)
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
    for (let v of [130.45, 134.1, 137.75, 147.25, 150.89, 154.53]) {
      shade(u + s * 0.061, v, a)
    }
    const p = wallPart(u, mid, a)
    p(0, roof - 0.139, 1.049, 5.049, 0.255, 2.412, silver)
    p(0, roof - 0.285, 2.22, 5.173, 0.128, 0.189, grey)
    p(0, roof - 0.339, 0.864, 0.842, 0.062, 0.226, 0xffeacc, 'lit')
    for (let q of [-1, 1]) {
      const post = s > 0 ? 346.66 : 306.15
      wall(post, floor + 1.623, mid + q * 2.027, 0.134, 3.83, 0.143, silver, 'plain')
      p(q * 1.998, floor + 2.08, 0.107, 0.584, 1.083, 0.226, metal)
      wall(u + s * 0.259, floor + 2.08, mid - s * q * 1.998, 0.454, 0.973, 0.11, 0x41545c, 'glass', a)
    }
  }
  // The two ends of the teaching corridor are in the plan frame.
  // Find the street landings from their own surveyed porch edges.
  const east = entry('SECB-100', 'SECB  /  East', 344.69, floor, mid, PI / 2, 1)
  east.landing = [344.13, 144.27, PI / 2]
  east.foyer = { x: 345.29, z: 144.27, label: 'East Lot' }
  east.guideName = 'SECB east'
  east.subtitle = 'East Lot · South East Classroom Block'
  east.onLanding = ({ x, y, z }) => x < 346.74 && z >= 140 && z <= 144.6 && Math.abs(y - floor) < 0.18
  east.exitYaw = PI
}

export function classroomWest() {
  const west = entry('SECB-100', 'SECB  /  West', 307.992, floor, mid, -PI / 2, 1)
  west.landing = [311.22, 144.21, -PI / 2]
  west.foyer = { x: 310.02, z: 144.21, label: 'Science Road' }
  west.guideName = 'SECB west'
  west.subtitle = 'Science Road · South East Classroom Block'
  west.onLanding = ({ x, y, z }) => x > 304.45 && z < 144.09 && Math.abs(y - floor) < 0.18
  west.exitYaw = 0
}

function guard(x, z, u, v, y = floor, end = y) {
  const n = Math.ceil(Math.hypot(u - x, v - z) / 1.45)
  for (let i = 0; i <= n; i++) {
    const t = i / n
    cyl(x + (u - x) * t, y + (end - y) * t + 0.52, z + (v - z) * t, 0.033, 0.033, 1.08, silver)
  }
  handrail([x, y + 1.06, z], [u, end + 1.06, v], 0.04, metal)
  for (const rise of [0.19, 0.48, 0.77]) beam([x, y + rise, z], [u, end + rise, v], 0.024, silver)
}

function eastLanding() {
  // The lot is a metre below the middle of the porch. Approach
  // parallel to the wall, up the north incline or the south steps.
  const x = 345.62,
    width = 2.28,
    north = -7.205,
    south = -7.34
  slab(x, floor, 142.3, width, 4.6, pave, 'tile', 1.17)
  ramp(x, 137.66, width, 4.68, north, floor)
  stair(x, 145.46, floor, south, 1.72, width, 'z', 6, pave, 'aggregate')
  box(346.74, floor - 0.548, 142.3, 0.17, 1.27, 4.6, grey, 'aggregate')
  guard(346.74, 140, 346.74, 144.6)
  guard(346.74, 135.32, 346.74, 140, north, floor)
  guard(346.74, 144.6, 346.74, 146.32, floor, south)
  guard(344.83, 135.32, 344.83, 140, north, floor)
  guard(344.83, 144.6, 344.83, 146.32, floor, south)
  lamp(347.186, terrain(347.186, 131.37), 131.37, 4.484)
  lamp(348.892, terrain(348.892, 155.321), 155.321, 4.429)
}

function westLanding() {
  // The road meets the side of the landing, north of the double doors.
  slab(306.43, floor, 140.105, 3.96, 7.97, pave, 'tile', 1.04)
  ramp(302.22, 137.92, 4.46, 3.32, -6.41, floor, true)
  box(302.22, floor - 0.65, 137.92, 4.44, 0.72, 3.31, grey, 'aggregate')
  stair(306.9, 135.44, -7.04, floor, 1.36, 1.92, 'z', 5, pave, 'aggregate')
  guard(304.45, 136.12, 305.94, 136.12)
  guard(302.1, 136.26, 304.45, 136.26, -6.41, floor)
  guard(302.1, 139.58, 304.45, 139.58, -6.41, floor)
  guard(304.45, 139.58, 304.45, 144.09)
  guard(304.45, 144.09, 308.35, 144.09)
  for (const x of [305.94, 307.86]) guard(x, 134.76, x, 136.12, -7.04, floor)
  box(306.095, roof - 0.245, mid, 0.128, 0.54, 5.141, grey, 'plain')
  sign('South East Classroom Block', 306.02, roof - 0.245, mid, 4.98, 0.383, -PI / 2, '#3f4a51')
  slab(306.67, -7.111, 150.3, 3.47, 11.91, pave, 'tile')
  bench(307.411, -7.111, 151.09, -PI / 2, 3.406, true)
  bin(307.392, -7.111, 153.76)
}

export function southeast() {
  seedFor('South East Classroom Block')
  classrooms()
  eastLanding()
  westLanding()
}
