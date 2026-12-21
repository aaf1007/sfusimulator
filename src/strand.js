import { PI, box, wall, slab, incline, cyl, sign, seedFor, rand } from './kit.js'
import grade from './east-walk.json' with { type: 'json' }
import { entry } from './mall.js'
import { block } from './space.js'
import { roofLight, roofVent } from './north.js'

const beige = 0xb7b3a3,
  cream = 0xd0cbb7,
  pale = 0xd9d5bf,
  glass = 0x394e55
const rail = 0x384345,
  dark = 0x333637,
  black = 0x292f31,
  frame = 0x838886
const top = 13.039

// East Walk heights are keyed by distance from the AQ. The baked
// ground follows this same profile a few centimetres below the paving.
export function eastWalkHeight(x) {
  const i = grade.findIndex(([end]) => end >= x)
  if (i === 0) return grade[0][1]
  if (i < 0) return grade.at(-1)[1]
  const [a, low] = grade[i - 1],
    [b, high] = grade[i]
  return low + ((x - a) * (high - low)) / (b - a)
}

export function eastPaving(left, right, z, depth, color) {
  for (const [x] of grade) {
    if (x <= left || x >= right) continue
    incline(left, x, z, eastWalkHeight(left), eastWalkHeight(x), depth, color, 'tile')
    left = x
  }
  incline(left, right, z, eastWalkHeight(left), eastWalkHeight(right), depth, color, 'tile')
}

// A deep cut under the upper storey forms the covered walk on the
// south elevation. Its windows are recessed behind the slab edge.
function ribbon(x, z, yaw, w, bottom, cap, roofBand = 0, spacing = 1.52) {
  const low = bottom + 0.144,
    high = cap - roofBand - 0.204
  const h = high - low,
    mid = (high + low) * 0.5
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  function part(a, y, b, len, height, d, color, m = 'plain') {
    box(x + a * c + b * s, y, z - a * s + b * c, len, height, d, color, m, yaw)
  }
  block(x, (bottom + high - 0.18) / 2, z, w + 0.177, high - bottom + 0.18, 0.536, yaw)
  part(0, mid, -0.19, w, h, 0.282, glass, 'glass')
  part(0, bottom - 0.018, 0.047, w + 0.177, 0.323, 0.437, cream, 'aggregate')
  part(0, low + 0.067, 0.102, w, 0.141, 0.237, rail)
  part(0, high + 0.043, 0.014, w, 0.128, 0.343, black)
  for (const y of [low + h * 0.147, low + h * 0.721]) {
    part(0, y, 0.023, w, 0.078, 0.171, rail)
    part(0, y + 0.04, 0.117, w, 0.032, 0.047, frame, 'trim')
  }
  if (roofBand) {
    part(0, cap - roofBand / 2 - 0.053, 0.222, w + 0.516, roofBand + 0.119, 0.991, beige, 'aggregate')
    part(0, cap - 0.096, 0.653, w + 0.622, 0.192, 0.208, cream, 'aggregate')
    part(0, high + 0.142, 0.208, w + 0.632, 0.143, 1.123, dark)
  }
  const n = Math.round(w / spacing),
    pitch = w / n
  for (let i = 0; i <= n; i++) {
    const a = (i - 0.5 * n) * pitch
    const post = i % 4 === 0 ? 0.136 : 0.069
    part(a, mid, 0.021, post, h, 0.196, rail)
    part(a, mid, 0.115, post * 0.457, h - 0.027, 0.037, frame, 'trim')
    if (i === n) continue
    if (roofBand && i % 2 === 0)
      part(a, cap - roofBand / 2 - 0.063, 0.721, 0.028, roofBand - 0.221, 0.013, 0x777870, 'trim')
    if (rand(0, 1) < 0.237) {
      const shade = h * rand(0.088, 0.692)
      part(a + pitch * 0.5, high - shade / 2, -0.031, pitch - 0.095, shade, 0.022, 0xa0a297, 'plain')
      part(a + pitch * 0.5, high - shade, -0.028, pitch - 0.108, 0.047, 0.031, 0x686f6d, 'trim')
    }
  }
}
function colonnade() {
  // Square capitals and downstand beams visible beyond the upper ribbon.
  for (const x of [101.593, 109.183, 116.787, 124.371, 131.974, 139.565, 155.171, 162.752, 168.329]) {
    const foot = eastWalkHeight(x) - 0.142
    wall(x, (foot + 8) / 2, -15.633, 0.742, 8 - foot, 1.506, beige, 'aggregate')
    box(x, 7.395, -15.821, 1.051, 0.792, 2.168, cream, 'aggregate')
    box(x, 7.617, -15.499, 1.082, 0.455, 5.193, beige, 'aggregate')
    box(x, 7.576, -12.921, 0.793, 0.208, 0.123, pale)
    if (x < 160) {
      box(x + 3.05, 7.783, -14.586, 1.38, 0.072, 0.609, black, 'plain')
      box(x + 3.05, 7.741, -14.586, 1.161, 0.038, 0.424, 0xffebba, 'lit')
    }
  }
  eastPaving(97.08, 156.16, -16.145, 4.41, 0xbcb4a2)
  eastPaving(156.16, 170.089, -13.752, 9.195, 0xbcb4a2)
  eastPaving(97.08, 107.365, -18.971, 1.249, 0xbcb4a2)
  box(133.86, 7.991, -15.739, 60.809, 0.359, 5.693, beige, 'soffit')
  box(133.86, 8.287, -13.644, 61.298, 0.918, 1.716, cream, 'aggregate')
  box(133.86, 8.713, -12.795, 61.359, 0.141, 0.183, pale)
  box(133.86, 8.001, -12.772, 61.331, 0.044, 0.072, 0x706c61, 'trim')
  for (let x = 104.36; x < 164; x += 3.046) {
    box(x, 8.221, -12.778, 0.026, 0.819, 0.063, 0x918575, 'trim')
    box(x, 8.241, -12.754, 0.007, 0.758, 0.028, 0x55564d, 'trim')
  }
  for (let s of [-1, 1]) {
    box(133.86 + s * 30.206, 8.313, -15.63, 1.006, 0.811, 5.483, cream, 'aggregate')
    box(133.86 + s * 30.193, 11.934, -15.621, 1.126, 2.188, 5.459, beige, 'aggregate')
  }
}
function roof() {
  box(133.85, 12.727, -36.393, 83.107, 0.646, 27.072, 0xa7a294, 'aggregate')
  box(133.98, 12.691, -21.738, 72.364, 0.706, 9.112, 0xa49d8b, 'aggregate')
  box(133.852, 12.705, -15.413, 60.449, 0.66, 3.536, 0xaaa596, 'aggregate')
  // Raised clerestory along the mechanical strip with a gap at mid-span.
  for (let [a, b] of [
    [97.927, 134.918],
    [136.278, 169.36],
  ]) {
    const x = (a + b) / 2,
      w = b - a
    box(x, 13.691, -28.991, w, 1.621, 3.94, beige, 'aggregate')
    box(x, 14.583, -28.99, w + 0.239, 0.19, 4.115, pale, 'aggregate')
    box(x, 13.89, -31.045, w, 0.998, 0.265, 0x293335, 'plain')
    const n = Math.ceil(w / 0.894)
    for (let i = 0; i <= n; i++)
      box(a + (i * w) / n, 13.865, -31.204, 0.052, 1.113, 0.077, frame, 'plain')
    for (let h of [13.425, 13.779, 14.126]) box(x, h, -31.19, w, 0.038, 0.1, dark, 'trim')
  }
  for (let x of [101.156, 166.624]) {
    box(x, 13.747, -22.076, 5.777, 1.524, 8.207, 0x9f9789, 'aggregate')
    box(x, 14.562, -22.048, 5.989, 0.151, 8.364, pale)
    roofLight(x, 14.736, -22.047, 4.217, 4.528)
  }
  roofVent(133.863, top, -36.195, 3.175, 2.16)
  for (const x of [110.917, 114.938, 124.551, 154.174, 158.16]) roofVent(x, top, -20.358, 2.783, 2.831)
  for (let i = 0; i < 13; i++) cyl(108.29 + 4.197 * i, top + 0.219, -15.925, 0.131, 0.188, 0.612, frame)
}
function frontEntry() {
  // The glass bay projects to the edge of the covered walk.
  const x = 147.722,
    z = -13.746
  wall(x, 5.966, -15.856, 7.491, 3.653, 3.812, glass, 'glass')
  for (let s of [-1, 1]) {
    const u = x + 3.629 * s
    wall(u, 6.003, z, 0.386, 3.89, 0.657, beige, 'aggregate')
    box(u, 7.519, z, 0.674, 0.536, 1.083, cream, 'aggregate')
    for (let k = 0; k <= 4; k++)
      box(u + 0.163 * s, 5.798, z - k * 0.974, 0.159, 3.284, 0.061, rail, 'plain')
    box(u + 0.171 * s, 6.543, z - 2.04, 0.16, 0.08, 4.103, dark, 'plain')
  }
  box(x, 7.746, -13.118, 8.063, 0.322, 2.121, cream, 'aggregate')
  box(x, 7.619, -12.016, 8.16, 0.141, 0.281, rail, 'plain')
  // The main vestibule opens into corridor 200 by the public lounge.
  const door = entry('SH-02', 'Strand Hall  /  2000', x, eastWalkHeight(x), z + 0.074, 0, 3)
  door.landing = [147.49, -20.23, 0]
  door.guideName = 'Strand Hall south'
  door.foyer = { x: 147.49, z: -18.51, label: 'East walk', width: 2.73 }
  door.subtitle = 'South doors · East walk'
}
export function strand() {
  seedFor('Strand Hall')
  wall(133.851, 4.244, -36.202, 82.706, 16.629, 26.439, 0x716e61, 'aggregate')
  wall(133.94, 7.219, -20.171, 71.927, 10.663, 4.986, 0x737872, 'aggregate')
  wall(133.861, 10.057, -15.658, 60.011, 4.735, 3.493, 0x606960, 'aggregate')
  // The west end steps down toward the AQ court. Keep its bands
  // above the west landing and turn them round the recessed corner.
  const platform = [
    [0.071, 4.191, 0.517],
    [4.191, 8.078, 0.691],
    [8.078, 13.058, 1.05],
  ]
  const court = [
    [2.114, 5.973, 0.517],
    [5.973, 9.489, 0.691],
    [9.489, 13.058, 1.05],
  ]
  for (const [bottom, high, roofBand] of platform)
    ribbon(133.855, -49.906, PI, 83.261, bottom, high, roofBand)
  for (const side of [-1, 1]) {
    for (const [bottom, high, roofBand] of side < 0 ? court : platform) {
      const yaw = (side * PI) / 2
      ribbon(133.834 + side * 41.642, -36.303, yaw, 27.208, bottom, high, roofBand)
      ribbon(133.85 + side * 38.798, -22.829, 0, 5.698, bottom, high, roofBand)
      ribbon(133.956 + side * 36.164, -20.13, yaw, 5.544, bottom, high, roofBand)
    }
  }
  ribbon(133.913, -17.493, 0, 72.293, 2.111, 7.991)
  ribbon(133.878, -13.74, 0, 60.521, 8.515, 13.088, 2.138)
  for (let s of [-1, 1]) {
    ribbon(133.955 + s * 33.121, -17.262, 0, 6.331, 8.021, 13.041, 2.07)
    ribbon(133.854 + s * 30.205, -15.497, (s * PI) / 2, 3.489, 8.352, 13.063, 2.093)
  }
  colonnade()
  roof()
  frontEntry()
  slab(146.353, 4.27, -52.219, 7.368, 5.189, beige, 'tile', 0.368)
  box(146.353, 7.885, -51.159, 6.369, 0.304, 3.17, cream, 'aggregate')
  for (let x of [143.373, 149.326]) {
    wall(x, 5.977, -52.083, 0.363, 3.842, 0.386, beige, 'aggregate')
    box(x, 7.643, -51.337, 0.485, 0.42, 2.71, beige, 'aggregate')
  }
  sign('STRAND HALL', 140.223, 5.711, -50.22, 3.702, 0.673, PI, '#413e36')
}
// Register the north entry after the original university-wide directory.
export function strandNorth() {
  // Corridor 1049 turns immediately behind the north doors.
  const door = entry('SH-01', 'Strand Hall  /  1000', 146.35, 4.27, -50.381, PI, 2)
  door.landing = [145.12, -49.07, PI - 0.071]
  door.guideName = 'Strand Hall north'
  door.foyer = { x: 145.93, z: -49.83, label: 'Saywell walk', width: 2.73 }
  door.subtitle = 'North doors · Saywell walk'
}
