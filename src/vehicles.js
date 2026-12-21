import { shape, geometry, box, beam, cyl, spot, PI } from './kit.js'
import { block } from './space.js'

// Rings follow the wheel track and cut back at the four corners.
// Reuse the body panels, glazing and tyres across the campus lots.
function panel(rings) {
  const points = [],
    indices = []
  for (let [i, [y, w, a, b, r]] of rings.entries()) {
    points.push(
      -w,
      y,
      a + r,
      -w + r,
      y,
      a,
      w - r,
      y,
      a,
      w,
      y,
      a + r,
      w,
      y,
      b - r,
      w - r,
      y,
      b,
      -w + r,
      y,
      b,
      -w,
      y,
      b - r,
    )
    if (!i) continue
    for (let j = 0; j < 8; j++) {
      const x = (i - 1) * 8 + j,
        z = (i - 1) * 8 + ((j + 1) % 8)
      indices.push(x, x + 8, z, z, x + 8, z + 8)
    }
  }
  const n = rings.length * 8 - 8
  for (let i = 1; i < 7; i++) indices.push(0, i, i + 1, n, n + i + 1, n + i)
  return geometry(points, indices)
}
const chassis = panel([
  [0.218, 0.818, -2.076, 2.071, 0.228],
  [0.351, 0.914, -2.239, 2.254, 0.181],
  [0.635, 0.912, -2.23, 2.23, 0.179],
  [0.812, 0.883, -2.19, 2.179, 0.186],
  [0.89, 0.843, -2.069, 2.005, 0.195],
  [0.955, 0.834, -1.824, 1.438, 0.213],
])
const windows = panel([
  [0.933, 0.836, -1.858, 1.446, 0.207],
  [1.423, 0.687, -1.212, 0.611, 0.183],
])
const roof = panel([
  [1.411, 0.712, -1.242, 0.659, 0.156],
  [1.472, 0.651, -1.142, 0.53, 0.161],
  [1.496, 0.477, -0.961, 0.364, 0.106],
])
const van = panel([
  [0.927, 0.886, -2.173, 1.829, 0.154],
  [1.803, 0.847, -2.168, 1.083, 0.208],
  [1.98, 0.812, -2.102, 0.932, 0.169],
])
const canopy = panel([
  [1.019, 0.896, -0.102, 1.791, 0.117],
  [1.781, 0.853, -0.074, 1.136, 0.191],
])
const rubber = 0x222327,
  silver = 0xbfc2c2,
  glass = 0x303c46,
  red = 0xb61b25
export function parked(x, y, z, yaw, col, kind = 0, { bank = 0, pitch = 0 } = {}) {
  const cargo = kind === 2,
    scale = cargo ? 1.14 : kind === 1 ? 0.947 : 1,
    h = cargo ? 1.026 : kind === 1 ? 0.984 : 1
  const s = Math.sin(yaw),
    c = Math.cos(yaw)
  // Tilt the body, trim and wheel centres together on sloped parking bays.
  const cos = Math.cos(bank),
    sin = Math.sin(bank),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch)
  function point(u, k, v) {
    // Match the YXZ order used by the mesh instances in kit.js.
    const lateral = cos * u - sin * h * k
    const top = sin * u + cos * h * k
    const along = cp * v * scale + sp * top
    return [x + c * lateral + s * along, y + cp * top - sp * v * scale, z - s * lateral + c * along]
  }
  function part(u, k, v, w, t, d, tone, material = 'trim') {
    box(...point(u, k, v), w, t * h, d * scale, tone, material, yaw, pitch, bank)
  }
  block(x, y + (cargo ? 1 : 0.78), z, 1.86, cargo ? 2 : 1.56, 4.405 * scale, yaw)
  spot(x, y, z, 3.67, 7.526 * scale, yaw, pitch, bank)
  shape(chassis, x, y, z, 1, h, scale, col, 'auto', yaw, pitch, bank)
  if (cargo) {
    shape(van, x, y, z, 1, h, scale, col, 'auto', yaw, pitch, bank)
    shape(canopy, x, y, z, 1, h, scale, glass, 'auto', yaw, pitch, bank)
    part(0, 1.48, -2.176, 1.396, 0.584, 0.036, glass, 'auto')
    part(0, 1.472, -2.211, 0.043, 0.848, 0.038, col)
    part(0, 0.613, -2.235, 0.019, 0.632, 0.046, rubber)
  } else {
    shape(windows, x, y, z, 1, h, scale, glass, 'auto', yaw, pitch, bank)
    shape(roof, x, y, z, 1, h, scale, col, 'auto', yaw, pitch, bank)
  }
  for (let d of [-1, 1]) {
    part(0, 0.377, d * 2.231, 1.369, 0.085, 0.052, rubber)
    part(0, 0.52, d * 2.254, 0.379, 0.179, 0.02, 0xcfd7d9)
    part(0.694 * d, 0.685, 2.227, 0.316, 0.145, 0.06, 0xe4edf2, 'auto')
    part(0.709 * d, 0.699, -2.213, 0.361, 0.154, 0.065, red, 'auto')
    part(0.86 * d, 1.013, 0.781, 0.262, 0.102, 0.185, col)
    part(0.931 * d, 1.029, 0.711, 0.151, 0.084, 0.036, glass)
    part(0.909 * d, 0.368, 0, 0.033, 0.104, 2.149, rubber)
    if (!cargo) {
      for (const [a, b] of [
        [1.316, 0.528],
        [-1.696, -1.101],
        [-0.219, -0.25],
      ]) {
        beam(
          point(0.827 * d, 0.938, a),
          point(0.69 * d, 1.431, b),
          0.041,
          a < 0 && a > -1 ? rubber : col,
          'trim',
          0.042,
          5,
        )
      }
      for (const v of [-0.209, -1.179]) part(0.897 * d, 0.787, v, 0.036, 0.038, 0.224, silver)
    } else {
      part(0.876 * d, 1.346, -0.121, 0.054, 0.701, 0.035, rubber)
      part(0.881 * d, 1.057, -1.087, 0.032, 0.051, 1.714, glass)
    }
    for (let f of [-1, 1]) {
      const v = f < 0 ? -1.449 : 1.441
      cyl(...point(d * 0.824, 0.343, v), 0.34, 0.34, 0.223, rubber, 'plain', 12, yaw, pitch, bank + PI / 2)
      cyl(...point(d * 0.944, 0.343, v), 0.239, 0.239, 0.035, silver, 'trim', 12, yaw, pitch, bank + PI / 2)
      cyl(...point(d * 0.966, 0.343, v), 0.169, 0.169, 0.021, 0x47494b, 'trim', 10, yaw, pitch, bank + PI / 2)
      for (let i = 0; i < 3; i++)
        box(...point(d * 0.984, 0.343, v), 0.014, 0.35, 0.043, silver, 'trim', yaw, pitch + (i * PI) / 3, bank)
    }
  }
  part(0, 0.698, 2.23, 0.897, 0.129, 0.063, rubber)
  part(0, 0.694, 2.265, 0.79, 0.016, 0.021, silver)
}
