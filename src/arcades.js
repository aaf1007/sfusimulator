import { shaftsAt } from './stair-map.js'
// The paired columns support the inner and outer longitudinal beams.
// Courses of fifth-floor glazing follow the 5-foot teaching-room module.
import { PI, box, wall, metal, stone, lightStone, spot, pick, sign } from './kit.js'
import { bin } from './garden.js'
import { galleryHeight as H } from './terraces.js'
import { tilePanel } from './aq-art.js'

const limestone = 0xc7bfb2,
  concrete = 0xbbb7ac,
  aluminium = 0x93948f,
  dark = 0x252d31
function elevation(side) {
  const flip = side % 2 === 1,
    s = side < 2 ? 1 : -1
  function part(u, v, y, w, d, h, c = limestone, m = 'aggregate', solid = false) {
    const arg = flip ? [s * v, y, u, d, h, w] : [u, y, s * v, w, h, d]
    ;(solid ? wall : box)(...arg, c, m)
  }
  const span = flip ? 106.7 : 133.92,
    mid = 60.11
  part(0, mid, 6.511, span, 13.78, 1.382, concrete)
  part(0, mid, 8.43, span, 11.767, 2.47, 0x27363e, 'glass')
  part(0, mid, 10.197, span, 13.756, 1.39, 0xb2ad9f)
  part(0, mid, 11.91, span, 11.912, 2.088, 0x374c5e, 'glass')
  part(0, mid, 13.409, span, 13.684, 1.069, concrete)
  part(0, mid, 13.963, span, 13.731, 0.063, 0xe2ded1)
  part(0, mid, 14.039, span - 1.507, 11.731, 0.12, 0x878480)
  for (const j of [-1, 1]) {
    const v = mid + j * 3.85
    part(0, v, 5.647, span, 1.327, 0.429, 0xa69e91)
    part(0, v, 5.436, span, 1.287, 0.044, 0x887f72)
    // Panel joints in the exposed soffit between the concrete beams.
    for (let i = -17; i <= 17; i++) {
      const u = i * 3.048
      part(u, mid + j * 3.4, 5.811, 0.022, 6.812, 0.02, 0x6e695d, 'plain')
      if (i % 2 !== 1 && i % 2 !== -1) continue
      part(u, mid + j * 5.74, 5.797, 0.398, 0.391, 0.059, dark, 'plain')
      part(u, mid + j * 5.74, 5.76, 0.241, 0.243, 0.037, 0xffe4b7, 'lit')
    }
  }
  for (let i = -5; i <= 5; i++) {
    if (flip && Math.abs(i) === 5) continue
    const u = i * 12.016
    part(u, mid, 5.707, 1.12, 8.69, 0.26, 0x989384)
    for (let j of [-1, 1]) {
      const v = mid + j * 3.85
      // The Shrum concourse has its own columns flanking the centre doors.
      if (Math.abs(i) === 2 || (side === 0 && i === 0 && j === 1)) continue
      for (let k of [-1, 1])
        part(u, v + 0.496 * k, 3.743, 1.043, 0.918, 3.41, limestone, 'aggregate', true)
      part(u, v, 3.749, 0.911, 0.128, 3.38, 0x656155)
      part(u, v, H + 0.039, 1.087, 1.952, 0.088, 0x8e897e)
      const [x, z] = flip ? [s * v, u] : [u, s * v]
      spot(x, H, z, 3.4, 4.27, flip ? PI / 2 : 0)
    }
  }
  for (const face of [-1, 1]) {
    const inside = face < 0,
      count = inside ? 70 : 88,
      step = 1.524,
      length = count * step
    const line = mid + face * 6.87
    const band = (offset, y, d, h, c, m = 'plain') =>
      part(0, line + offset * face, y, length, d, h, c, m)
    band(-0.326, 7.212, 0.808, 0.084, 0x777267)
    band(-0.203, 9.418, 1.266, 0.19, 0xe6e3d7, 'aggregate')
    band(-0.21, 9.322, 1.16, 0.048, 0x8c877e)
    band(-0.62, 10.921, 0.249, 0.077, 0x79766c)
    band(-0.622, 12.809, 0.309, 0.143, dark)
    band(-0.366, 11.493, 0.084, 0.079, aluminium)
    band(-0.355, 11.571, 0.102, 0.062, 0xddd8c6)
    band(-0.361, 11.281, 0.068, 0.039, 0x72716d)
    band(-0.035, 5.852, 0.116, 0.064, 0x716c64)
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) * step - length / 2,
        r = u - step * 0.5
      const panel = pick([0x394b53, 0x454341, 0x505e62, 0x687873, 0x293640, 0x38424e])
      // Deep reveals, slender centre mullion, and the light painted edge of the fin.
      part(u, line - 0.746 * face, 8.336, step - 0.05, 0.182, 2.163, panel, 'ribbon')
      part(u, line - 0.621 * face, 8.348, 0.049, 0.071, 2.177, dark, 'plain')
      part(r, line - 0.32 * face, 8.052, 0.219, 1.363, 3.461, 0xbfbcb1)
      part(r, line + 0.367 * face, 8.068, 0.207, 0.044, 3.398, 0xe8e7e4, 'plain')
      part(r, line + 0.387 * face, 6.418, 0.176, 0.089, 0.057, 0x88857c, 'plain')
      // Upper ribbon windows sit behind a continuous two-rail kerb.
      part(u, line - 0.794 * face, 11.869, step - 0.047, 0.188, 1.922, panel, 'ribbon')
      part(r, line - 0.638 * face, 11.859, 0.097, 0.164, 1.949, aluminium, 'plain')
      part(u, line - 0.61 * face, 11.83, 0.046, 0.076, 1.907, 0x373c3d, 'plain')
      part(r, line - 0.415 * face, 11.233, 0.117, 0.134, 0.673, limestone)
      if (i % 4 === 0) {
        part(r, line - 0.018 * face, 13.393, 0.02, 0.043, 1.031, 0x777167, 'plain')
        part(r, line + 0.004 * face, 10.209, 0.018, 0.046, 1.263, 0x777167, 'plain')
      }
    }
  }
}

// Along all four sides the stair enclosures align to the public
// fourth-level stair cores, with a larger casing on the two lift sides.
export const cores = []
for (const lateral of [false, true])
  for (const side of [-1, 1])
    for (const i of [-1, 1]) {
      const u = (lateral ? -0.667 : 0.151) + 26.696 * i
      const v = (lateral ? 0.151 : -0.667) + 60.193 * side
      const x = lateral ? v : u,
        z = lateral ? u : v
      const yaw = lateral ? (-side * PI) / 2 : side > 0 ? PI : 0
      const match = shaftsAt('AQ-04').find((q) => Math.hypot(q.x - x, q.z - z) < 4.512)
      cores.push({ x, z, yaw, i, side, lateral, level: 'AQ-04', gallery: match.gallery })
    }

function stairTower({ x, z, i, side, lateral, yaw }) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const W = 7.516,
    D = 4.941
  function part(u, v, y, w, d, h, col, m = 'aggregate', solid = false) {
    const px = x + u * c + v * s,
      pz = z + v * c - u * s
    ;(solid ? wall : box)(px, y, pz, w, h, d, col, m, yaw)
  }
  part(0, 0, 3.913, W, D, 3.704, 0x807f76, 'aggregate', true)
  for (let j of [-1, 1]) {
    part(0, j * 2.532, 3.923, W - 0.31, 0.136, 3.614, 0x354751, 'glass')
    for (let k = -3; k <= 3; k++) part(1.095 * k, j * 2.63, 3.926, 0.079, 0.061, 3.557, dark, 'plain')
    part(0, j * 2.632, 4.454, W - 0.53, 0.098, 0.074, dark, 'plain')
    part(j * 3.729, 0, 3.923, 0.389, 5.518, 3.786, stone, 'aggregate', true)
    part(j * 3.446, -2.694, 3.934, 0.208, 0.607, 3.736, 0xd2ccbc, 'aggregate', true)
    if (lateral && side === -1 && j === i) {
      // Both original Venetian tile panels are in the west arcade.
      const v = 3.943 * j
      part(v, 0.019, 3.934, 0.085, 2.727, 3.758, 0x5b534a)
      tilePanel(x, z - v - 0.051 * j, i)
    }
  }
  part(0, 2.702, 5.584, 6.877, 0.731, 0.371, 0xaba597)
  part(0, -2.644, 5.674, W, 0.699, 0.251, lightStone)
  for (let k of [-1, 1]) {
    part(k * 3.287, 2.553, 3.943, 0.33, 0.813, 3.79, 0xdad6cb, 'aggregate', true)
    part(k * 2.724, 2.708, 3.938, 0.192, 0.438, 3.723, 0xcac7ba, 'aggregate', true)
    part(k * 3.016, 2.484, 2.21, 0.91, 0.67, 0.25, 0x8d8277)
  }
  sign(
    '4',
    x - 2.453 * c + 2.833 * s,
    3.914,
    z + 2.453 * s + 2.833 * c,
    0.527,
    0.597,
    yaw,
    '#b71632',
    '#fcf7ec',
  )
  if (lateral) bin(x + 2.376 * c + 3.718 * s, H, z - 2.376 * s + 3.718 * c)
}
export function arcades() {
  for (let i = 0; i < 4; i++) elevation(i)
  for (const q of cores) stairTower(q)
  gardenClassrooms()
}

// The garden frontage for AQ 4115, 4125, 4135 and 4145 shares one plane.
// Concrete returns between bays mask the partitions in the interior view.
function gardenClassrooms() {
  for (const x of [-12.165, 0.151, 12.467]) classroomBay(x)
  for (const x of [-6.007, 6.309]) {
    wall(x, H + 1.818, 58.205, 1.073, 3.635, 7.155, limestone, 'aggregate')
    box(x, H + 1.817, 54.539, 1.098, 3.636, 0.236, limestone, 'aggregate')
    for (const dir of [-1, 1])
      box(x + dir * 0.444, H + 1.819, 54.404, 0.071, 3.637, 0.039, 0x9c988f, 'aggregate')
  }
}
function classroomBay(x) {
  const z = 54.701,
    edge = x - 5.471,
    w = 10.942
  wall(x, H + 1.823, 58.277, 11.376, 3.655, 7.021, 0xafa998, 'aggregate')
  box(x, H + 1.621, z, w, 2.568, 0.085, 0x32464e, 'glass')
  wall(x, H + 0.195, z, w + 0.205, 0.388, 0.474, limestone, 'aggregate')
  box(x, H + 2.905, z, w + 0.158, 0.219, 0.511, 0x9b998e, 'aggregate')
  box(x, H + 3.278, z, w + 0.173, 0.537, 0.149, dark)
  for (let i = 0; i < 8; i++) box(x, H + 3.05 + i * 0.068, z - 0.101, w + 0.131, 0.039, 0.161, aluminium)
  for (let u of [x - 5.443, x - 0.02, x + 5.461]) {
    wall(u, H + 1.835, z + 0.082, 0.376, 3.682, 0.753, limestone, 'aggregate')
    box(u, H + 1.835, z - 0.297, 0.319, 3.682, 0.019, 0xd9d2bd, 'aggregate')
  }
  for (let j of [0, 1]) {
    const mid = x - 2.731 + 5.461 * j
    for (let k = 0; k <= 4; k++) {
      const u = edge + 0.206 + j * 5.455 + k * 1.268
      box(u, H + 1.603, z - 0.061, 0.087, 2.528, 0.173, dark)
      box(u + 0.017, H + 1.602, z - 0.143, 0.024, 2.531, 0.019, aluminium)
    }
    box(mid, H + 2.821, z - 0.057, 5.214, 0.074, 0.223, dark)
    box(mid, H + 0.402, z - 0.051, 5.211, 0.079, 0.182, dark)
    box(mid, H + 0.355, z - 0.07, 5.235, 0.038, 0.431, aluminium)
    spot(mid, H, z - 0.178, 5.523, 0.688)
  }
  for (let u of [x - 5.733, x + 5.74]) {
    box(u, H + 1.819, 58.285, 0.242, 3.648, 7.106, limestone, 'aggregate')
    for (let k = 0; k <= 5; k++)
      box(u, H + 1.824, 54.757 + k * 1.39, 0.257, 3.639, 0.023, 0x615f57, 'trim')
    for (let k = 0; k < 6; k++) box(u, H + 2.897 + 0.074 * k, 58.307, 0.263, 0.039, 6.761, 0x575958)
  }
  for (let u of [x - 2.711, x + 2.722]) {
    box(u, H + 1.657, 61.806, 5.391, 3.296, 0.146, 0xb7af99, 'aggregate')
    box(u, H + 1.684, 61.889, 5.358, 0.114, 0.074, aluminium)
  }
}
