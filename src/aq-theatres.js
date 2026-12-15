// The flat lecture rooms have side aisles, two sets of folding panels
// across the back, a deep ventilation beam and a mobile A/V cart.
import { cyl, metal, beam } from './kit.js'
import { addLight } from './illumination.js'

const oak = 0xb98243,
  steel = 0x5f5d58,
  black = 0x242325,
  ivory = 0xece5d9
function spot(F, x, y, z, small = false) {
  const [u, v] = F.point(x, z),
    r = small ? 0.061 : 0.079
  cyl(u, y - 0.006, v, r + 0.013, r + 0.012, 0.037, 0x958c81, 'inside', 12)
  cyl(u, y - 0.029, v, r, r, 0.017, 0xfff5e3, 'lit', 12)
}
export function flatTheatre(r, F, high) {
  const { part } = F,
    [, , , w, d] = r.fit
  const z = d - 1.067
  part(0, high - 0.28, z, w - 0.112, 0.541, 0.415, 0x65554b, 'inside')
  part(0, high - 0.281, z - 0.213, w - 0.135, 0.362, 0.067, 0xd7d1c7, 'plaster')
  part(0, high - 0.52, z - 0.025, w - 0.135, 0.096, 0.508, 0x463b36)
  for (let i = -2; i <= 2; i++) {
    const u = (i * (w - 0.37)) / 5
    part(u, high - 0.261, z - 0.26, 0.782, 0.312, 0.042, 0x2a2928)
    for (let k = 0; k < 6; k++) part(u, high - 0.389 + k * 0.052, z - 0.284, 0.762, 0.012, 0.024, steel)
    spot(F, u, high - 0.58, d - 0.685, true)
  }
  const barrier = Math.min(2.73, w * 0.241)
  for (let side of [-1, 1]) {
    const x = side * (0.933 + barrier * 0.5),
      v = d - 0.895
    part(x, 1.43, v, barrier, 2.858, 0.082, 0x413934, 'inside', 0, true)
    part(x, 2.931, v, barrier + 0.11, 0.161, 0.233, 0x433734)
    part(x, 3.184, v, 0.036, 0.379, 0.034, steel)
    const count = Math.ceil(barrier / 0.095)
    for (let j = 0; j < count; j++) {
      const x0 = x + ((j + 0.5) / count - 0.5) * barrier
      part(x0, 1.457, v - 0.081, 0.042, 2.785, 0.104, 0x645348, 'oak', 0.277 * side)
      part(x0 - side * 0.021, 1.487, v - 0.141, 0.019, 2.701, 0.016, 0x786454)
    }
    const aisle = side * (w * 0.5 - 0.586)
    part(aisle, 0.002, 5.933, 1.013, 0.012, 10.205, 0x777676, 'carpet')
    part(aisle - side * 0.505, 0.012, 5.933, 0.023, 0.008, 10.205, 0xb6b5b2)
  }
  // Lower part of the centre divider, millwork cap and booth window.
  part(0, 0.63, d - 0.845, 1.943, 1.256, 0.299, 0xb18454, 'oak', 0, true)
  part(0, 1.292, d - 0.865, 2, 0.085, 0.374, 0x815f42, 'oak')
  for (let i = -3; i <= 3; i++) part(i * 0.234, 0.636, d - 1.001, 0.014, 1.21, 0.015, 0x83623f)
  part(0, 1.902, d - 0.538, 1.953, 1.255, 0.146, 0x655949)
  part(0, 1.913, d - 0.622, 1.806, 1.083, 0.029, 0x676a67)
  part(0, 1.917, d - 0.642, 0.041, 1.111, 0.034, 0x928778)
  for (let i = 0; i < 4; i++) {
    const v = 1.452 + i * 2.591
    for (let j = -2; j <= 2; j++) spot(F, j * w * 0.193, high, v + (Math.abs(j) === 2 ? 0.41 : 0))
  }
  for (let i = -2; i <= 2; i++) {
    const u = i * 1.021
    part(u, high - 0.055, 2.81, 0.039, 0.098, 0.037, steel)
    part(u, high - 0.132, 2.75, 0.104, 0.101, 0.168, 0xc9c3be, 'inside', 0, false, -0.543)
    part(u, high - 0.174, 2.676, 0.089, 0.091, 0.019, 0xfff2e4, 'lit', 0, false, -0.543)
  }
  part(0, high - 0.039, 2.806, 4.49, 0.037, 0.049, 0xb8afa3)
  part(0, high - 0.198, 1.29, w * 0.726, 0.386, 2.467, 0xd8d3ca, 'plaster')
  part(0, high - 0.395, 2.461, w * 0.726, 0.04, 0.231, 0xc7b59f)
}

function cart(F, x, z) {
  const { part, point } = F
  part(x, 0.844, z, 0.622, 0.284, 0.449, ivory, 'inside', 0, true)
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      part(x + s * 0.284, 0.414, z + t * 0.208, 0.03, 0.681, 0.031, 0xc2bfab)
      part(x + s * 0.284, 0.049, z + t * 0.208, 0.075, 0.084, 0.049, black)
    }
    part(x + s * 0.295, 0.777, z, 0.026, 0.41, 0.45, ivory)
  }
  part(x, 0.927, z - 0.236, 0.558, 0.088, 0.031, black)
  part(x, 0.178, z, 0.628, 0.041, 0.453, ivory)
  part(x, 0.985, z, 0.618, 0.036, 0.454, 0x373a38)
  const [a, b] = point(x - 0.193, z + 0.185),
    [c, d] = point(x - 0.203, z - 0.09)
  beam([a, 1, b], [a, 1.357, b], 0.018, black)
  beam([a, 1.357, b], [c, 1.431, d], 0.019, black)
  part(x - 0.205, 1.423, z - 0.109, 0.126, 0.088, 0.179, steel)
}
export function writingStand(r, F) {
  const right = r.id === '3003'
  const s = right ? 1 : -1,
    x = s * (r.fit[3] * 0.5 - 1.537),
    z = 1.331
  const { part } = F
  part(x, 0.48, z, 1.217, 0.961, 0.581, 0xa37a46, 'oak', 0, true)
  part(x, 0.987, z, 1.322, 0.059, 0.658, 0xd1a265, 'oak')
  part(x, 0.082, z, 1.255, 0.124, 0.611, 0x594435)
  part(x, 0.947, z + 0.307, 1.292, 0.137, 0.068, 0x965e30, 'oak')
  part(x, 0.541, z - 0.299, 0.982, 0.772, 0.036, 0x795434, 'oak')
  part(x - 0.055, 1.166, z + 0.123, 0.068, 0.339, 0.058, black)
  part(x - 0.055, 1.321, z + 0.092, 0.519, 0.316, 0.051, black, 'inside', 0, false, -0.174)
  part(x - 0.055, 1.327, z + 0.064, 0.484, 0.272, 0.019, 0x355e87, 'lit', 0, false, -0.174)
  part(x - 0.055, 1.035, z - 0.173, 0.439, 0.024, 0.16, 0xece8db)
  part(x + 0.237, 1.041, z - 0.16, 0.064, 0.039, 0.103, ivory)
  part(x + 0.466, 1.091, z + 0.082, 0.068, 0.172, 0.138, oak, 'oak')
  part(x + 0.47, 1.185, z + 0.031, 0.307, 0.041, 0.32, 0xd5ab7b, 'oak')
  part(x + 0.47, 1.298, z + 0.154, 0.32, 0.233, 0.052, black, 'inside', 0, false, -0.159)
  part(x + 0.47, 1.301, z + 0.124, 0.296, 0.204, 0.017, 0xd8c7a7, 'inside', 0, false, -0.159)
  cart(F, x - s * 1.061, z - 0.015)
  const u = -s * (r.fit[3] / 2 - 1.052)
  part(u, 0.737, 0.714, 1.232, 0.046, 0.595, 0xd9c1a1, 'oak', 0, true)
  for (let j of [-1, 1])
    for (let k of [-1, 1]) {
      part(
        u + j * 0.483,
        0.36,
        0.714 + k * 0.207,
        0.026,
        0.713,
        0.026,
        steel,
        'inside',
        0,
        false,
        -k * 0.223,
      )
    }
  part(0.471, 0.784, 0.958, 1.842, 0.05, 0.673, 0xb5a691, 'inside', 0, true)
  for (let j of [-1, 1]) {
    part(0.471 + 0.796 * j, 0.372, 0.958, 0.047, 0.729, 0.132, steel)
    part(0.471 + 0.796 * j, 0.054, 0.958, 0.064, 0.052, 0.61, metal)
  }
}

// In the two fan-shaped AQ rooms the indirect lights run inside dark slots
// between the suspended plaster rafts. Lay out the slots by their chords.
export function theatreRafts(r, F, high) {
  const { part } = F
  const ceiling = high - 0.22
  const curves = [
    [-0.25, 12.79, 0.02],
    [4.27, 15.1, 0.88],
    [7.69, 18.31, 1.24],
    [11.51, 21.03, 1.63],
    [15.267, 22.36, 1.92],
  ]
  const count = 26
  const shape = (v, position) => v[0] - v[2] * ((position * 2) / v[1]) ** 2
  for (let j = 1; j < curves.length; j++) {
    const curve = curves[j],
      prev = curves[j - 1],
      pitch = curve[1] / count
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5 - count * 0.5) * pitch
      const end = shape(curve, x),
        front = shape(prev, x),
        angle = Math.atan2(8 * x * curve[2], curve[1] ** 2)
      const c = Math.cos(angle),
        s = Math.sin(angle)
      const w = pitch / c
      const piece = (z, y, width, h, d, color, m = 'inside', tilt = 0) => {
        const v = end + z * c
        if (v > r.fit[4] - 0.126) return
        part(x + z * s, ceiling + y, v, width, h, d, color, m, angle, false, tilt)
      }
      // Use varying lengths on the splayed edges to keep both transverse reveals continuous.
      const height = ceiling - 0.161 - (j > 2 ? 0.117 : 0)
      const depth = end - front - 0.16
      part(x, height, (front + end) * 0.5, pitch + 0.009, 0.19, depth, 0xd2cbc1, 'plaster')
      if (j === 4) continue
      piece(-0.194, -0.255, w + 0.052, 0.204, 0.267, j === 1 ? 0xc3b9ac : 0xbeb5a7, 'inside')
      piece(-0.013, -0.312, w + 0.046, 0.18, 0.268, 0x4c4742)
      piece(-0.162, -0.377, w + 0.031, 0.061, 0.153, 0xfff9eb, 'lit')
      piece(0.186, -0.392, w + 0.049, 0.065, 0.216, 0xfff8e9, 'lit')
      piece(0.397, -0.256, w + 0.055, 0.236, 0.188, 0xc6bcad, 'plaster')
      piece(-0.039, -0.423, w + 0.033, 0.056, 0.084, 0x5a5146)
      if (i % 3 === 1 && j < 3) spot(F, x, height - 0.095, (end + front) * 0.5, true)
      if (j === 3) {
        piece(-0.746, -0.409, w + 0.069, 0.042, 0.048, 0xa8957d)
        piece(-0.746, -0.313, 0.024, 0.22, 0.025, steel)
        if (Math.abs(x) > 1.38 && i % 6 !== 0) {
          // White track spots tilt towards the instructor.
          const u = x - 0.77 * s,
            z = end - 0.77 * c
          const [px, pz] = F.point(u, z)
          const angleY = r.fit[2] + angle
          const fixture = (offset, height, radius, h, col, mat) => {
            const dy = -offset * 0.655,
              dz = -offset * 0.755
            cyl(
              px + Math.sin(angleY) * dz,
              ceiling + height + dy,
              pz + Math.cos(angleY) * dz,
              radius,
              radius,
              h,
              col,
              mat,
              10,
              angleY,
              0.857,
            )
          }
          piece(-0.756, -0.485, 0.048, 0.17, 0.049, ivory)
          fixture(0.043, -0.554, 0.084, 0.225, 0xcabeb1, 'inside')
          fixture(0.158, -0.554, 0.072, 0.017, 0xfff1db, 'lit')
        }
      }
    }
  }
  // Rear soffits over each entry, stopped short of the glazed booth.
  for (const s of [-1, 1]) {
    const tilt = s * 0.194
    part(5.681 * s, high - 0.562, 12.424, 6.674, 0.546, 1.443, 0xd1c9bb, 'plaster', tilt)
    part(5.633 * s, high - 0.821, 12.205, 6.733, 0.104, 0.147, 0xfff5e5, 'lit', tilt)
    for (let i = 0; i < 3; i++) {
      const x = 3.657 + i * 1.66
      spot(F, s * x, high - 0.857, 12.721 - (x - 5.681) * 0.194, true)
    }
  }
  for (const s of [-1, 1])
    for (let k = 0; k < 2; k++) {
      const x = s * (1.012 + k * 0.315)
      part(x, high - 0.263, 1.131, 0.033, 0.415, 0.036, 0x8f8479)
    }
  part(0, high - 0.493, 1.064, 3.224, 0.176, 0.817, 0xc8c0b5, 'inside')
  part(0, high - 0.581, 1.064, 3.219, 0.034, 0.79, 0xe2dcd1, 'inside')
}

export function tierStage(r, F, low, high) {
  const { part, point } = F,
    h = high - low,
    blue = r.id === '3182'
  const finish = blue ? 0xbcae95 : 0xd4bd8c
  part(0, low + h * 0.5, 0.071, 9.107, h - 0.09, 0.227, 0xb5b0aa, 'plaster')
  part(0, low + 1.677, 0.19, 8.898, 1.618, 0.095, 0xeeeae1, 'inside')
  part(0, low + 0.499, 0.163, 9.006, 0.928, 0.126, finish, 'inside')
  part(0, low + h * 0.733, 0.161, 8.946, h * 0.507, 0.138, 0xe1ded5, 'plaster')
  for (const s of [-1, 1]) {
    const x = s * 3.818
    part(x, low + h * 0.738, 0.222, 1.335, h * 0.505, 0.141, 0xdee0db, 'acoustic')
    for (let j = 0; j < 5; j++) part(x, low + 2.747 + j * 0.627, 0.308, 1.326, 0.023, 0.015, 0xbeb9b1)
  }
  for (let j = -1; j <= 1; j++) {
    part(j * 2.131, low + 1.698, 0.252, 2.112, 1.425, 0.065, 0x27282a, 'chalk')
    part(j * 2.131 - 1.064, low + 1.69, 0.28, 0.022, 1.46, 0.035, 0xa8a8a7)
  }
  part(0, low + 0.943, 0.267, 9.028, 0.069, 0.193, 0xb78747, 'oak')
  part(0, low + 2.476, 0.286, 9.078, 0.073, 0.18, 0xbf8a48, 'oak')
  part(-0.557, low + 0.991, 0.321, 0.138, 0.07, 0.053, steel)
  part(-0.739, low + 0.991, 0.335, 0.102, 0.014, 0.014, ivory)
  for (let k = 0; k < 4; k++)
    part(
      -4.188 + 0.15 * k,
      low + 2.31,
      0.25,
      0.091,
      0.096,
      0.015,
      [0x985652, 0x4c7b56, 0x425077, 0xf4eedc][k],
    )
  const ax = blue ? 5.459 : -5.459
  const yaw = blue ? -0.28 : 0.28
  part(ax, 0.767 + low, 2.041, 1.782, 0.075, 0.658, 0xe0b474, 'oak', yaw, true)
  for (const s of [-1, 1]) {
    const x = ax + s * 0.682 * Math.cos(yaw),
      z = 2.041 - s * 0.682 * Math.sin(yaw)
    part(x, 0.369 + low, z, 0.046, 0.744, 0.103, steel, 'inside', yaw)
    part(x, 0.054 + low, z, 0.048, 0.068, 0.514, steel, 'inside', yaw)
  }
  for (let s of [-1, 1]) addLight(...point(s * 3.584, 0.479), 2.253, 2.149, 1.156)
}
