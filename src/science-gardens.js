// The science gardens occupy different levels. Cut a recessed entry
// into the east end of the AQ and follow the change in grade to K block.
import { box, wall, slab, cyl, sign, PI, beam, stair, seedFor } from './kit.js'
import { block, terrain } from './space.js'
import { stairway, ramp, floorBand } from './science-fabric.js'
import { bench, deciduous, flowers, bin, hedge, lamp } from './garden.js'
import { entry } from './mall.js'
const steel = 0x535b5e,
  concrete = 0xaba79c,
  edge = 0xcecab7,
  brick = 0x9d9183,
  white = 0xe5dfce,
  ink = 0x363e40
function fence(x, z, w, d, y) {
  const along = w > d
  const len = Math.max(w, d)
  // Keep the handrail and its concrete base a single obstacle.
  block(x, y + 0.49, z, w + 0.06, 1.02, d + 0.06)
  box(x, y + 0.308, z, w, 0.614, d, concrete, 'aggregate')
  box(x, y + 0.622, z, w + 0.06, 0.108, d + 0.06, edge, 'aggregate')
  box(x, y + 0.964, z, along ? w : 0.068, 0.071, along ? 0.068 : d, steel, 'plain')
  const n = Math.ceil(len / 1.411)
  for (let i = 0; i <= n; i++) {
    const offset = (i / n - 0.5) * len
    cyl(x + (along ? offset : 0), y + 0.815, z + (along ? 0 : offset), 0.027, 0.028, 0.376, steel)
  }
}
function eastStair() {
  const high = 2.08,
    low = -1.787,
    x = 80.637,
    z = 62.712,
    run = 8.33,
    rise = high - low,
    width = 3.159
  stair(x, z, low, high, run, width, 'x', 24, concrete, 'aggregate')
  const h = (high + low) / 2,
    span = Math.hypot(rise, run),
    angle = Math.atan2(rise, run)
  box(x, h - 0.699, z, span, 1.047, width, concrete, 'aggregate', 0, 0, angle)
  for (let s of [-1, 1]) {
    const u = z + s * (width * 0.5 - 0.073)
    box(x, h + 0.064, u, span + 0.171, 0.512, 0.211, edge, 'aggregate', 0, 0, angle)
    block(x, h, u, run, 7, 0.156)
    for (let b of [0.533, 1.036])
      beam([x - run * 0.5, low + b, u], [x + run * 0.5, high + b, u], 0.037, steel)
    for (let j = 0; j <= 7; j++) {
      cyl(x + run * (j / 7 - 0.5), low + (j * rise) / 7 + 0.602, u, 0.03, 0.03, 1.015, steel)
    }
  }
  slab(74.552, low, z, 3.853, 6.471, 0xb8afa2, 'tile', 0.379)
  // Roof garden, raised walk and a narrow planter behind the parapet.
  slab(70.285, high + 0.015, 42.86, 4.632, 63.91, 0xc4bbae, 'walkStone', 0.557)
  slab(88.616, high + 0.027, 51.096, 32.82, 3.563, 0xc6beaf, 'walkStone', 0.284)
  slab(88.374, high + 0.013, 57.129, 3.491, 9.052, 0xc3bbae, 'walkStone', 0.324)
  slab(94.919, high - 0.061, 66.687, 20.46, 15.948, 0x878e42, 'lawn', 0.461)
  slab(87.507, high + 0.013, 62.723, 5.544, 3.431, 0xb6ad9f, 'tile', 0.355)
  slab(54.043, high + 0.028, 71.459, 37.039, 6.412, 0xb4a894, 'walkStone', 0.571)
  // Treads face the actual east-facing AQ door on the level underneath.
  wall(72.081, -1.024, 62.891, 1.033, 6.124, 23.492, 0xaeaca0, 'aggregate')
  wall(78.589, -0.739, 58.988, 13.024, 5.641, 0.603, 0xb5ada3, 'aggregate')
  wall(84.648, -0.997, 66.589, 0.326, 5.341, 15.819, 0xbdb5a3, 'aggregate')
  box(72.948, 0.042, z, 2.082, 3.633, 5.061, 0x3e484f, 'glass')
  wall(73.231, 0.05, z, 1.228, 3.929, 5.163, 0x444f51, 'glass')
  for (const u of [-1, 1]) wall(74.02, 0.06, z + u * 2.483, 0.517, 4.316, 0.365, concrete, 'aggregate')
  entry('AQ-03', 'Academic Quadrangle', 74.126, low, z, PI / 2, 1)
  box(75.043, 1.896, z, 4.75, 0.398, 5.342, edge, 'aggregate')
  for (const args of [
    [72.433, 64.998, 0.203, 18.987],
    [78.518, 59.115, 12.21, 0.239],
    [84.839, 66.917, 0.186, 4.981],
    [84.832, 60.034, 0.182, 1.843],
    [39.232, 74.381, 7.412, 0.212],
  ])
    fence(...args, high)
  box(88.235, 5.163, z, 6.632, 0.157, 5.42, 0x789197, 'skylight')
  for (let k = 0; k < 8; k++) box(85.114 + k * 0.884, 5.212, z, 0.066, 0.139, 5.471, silver, 'plain')
  for (let s of [-1, 1]) {
    box(88.221, 5.004, z + s * 2.591, 6.711, 0.304, 0.233, steel, 'plain')
    wall(89.957, 3.598, z + s * 2.577, 0.165, 3.314, 0.157, steel, 'plain')
  }
  for (let x of [75.817, 83.282, 95.25, 100.28]) {
    const v = 55.678
    slab(x, high, v, 4.74, 4.875, 0x7d8b3f, 'lawn')
    hedge(x, v, 4.11, 3.841, 0.568, high, 0x567036)
  }
  for (let [x, v] of [
    [78.182, 41.151],
    [85.48, 42.578],
    [98.241, 36.008],
    [93.455, 65.816],
  ]) {
    deciduous(x, terrain(x, v), v, 7.306)
  }
  wall(78.717, low - 0.303, 70.836, 12.111, 0.56, 6.846, 0x718341, 'lawn')
  slab(78.588, low, 66.979, 12.037, 1.648, 0xbeb6a4, 'tile')
  hedge(79.182, 72.993, 9.122, 1.366, 0.725, low, 0x557535)
  floorBand(78.615, 74.457, PI, 12.11, low, 3.85)
  lamp(86.069, high, 53.669, 3.521)
  bench(78.723, high, 53.635, PI, 3.728, true)
}
const silver = 0x9b9d9a
function kine() {
  // Three short runs separated by two broad cross-landings.
  const x = 123.607
  const top = 2.141,
    level = -0.479,
    mid = -2.713,
    base = -5.314
  slab(127.034, top, 38.767, 3.718, 3.818, 0xbcb5a7, 'tile')
  stairway(127.035, 40.661, 47.291, top, level, 3.263, { count: 17 })
  slab(125.621, level, 48.972, 7.381, 3.417, 0xc1b7a7, 'tile', 0.349)
  stairway(x, 50.663, 55.907, level, mid, 3.428, { count: 15 })
  slab(123.633, mid, 57.179, 4.058, 2.613, 0xbeb6a4, 'tile', 0.298)
  stairway(x, 58.451, 63.07, mid, base, 3.599, { count: 17 })
  slab(x, base, 64.323, 5.135, 2.638, brick, 'tile', 0.337)
  slab(125.115, mid - 0.023, 57.214, 39.622, 1.914, 0xaca395, 'tile', 0.285)
  for (let s of [-1, 1]) {
    const u = x + s * 9.997
    wall(u, -4.317, 63.785, 16.129, 0.895, 3.254, 0x657e35, 'lawn')
    hedge(u, 63.808, 15.242, 1.888, 0.586, -3.894, 0x547431)
    wall(u, -3.431, 61.817, 16.129, 1.331, 0.28, concrete, 'aggregate')
    wall(x + s * 2.124, -4.529, 63.431, 0.311, 2.536, 4.478, concrete, 'aggregate')
    fence(u, 61.317, 16.087, 0.211, mid)
    lamp(s < 0 ? 122.395 : 128.811, level, 49.872, 3.063)
    cyl(x + s * 1.891, 1.155, 65.951, 0.283, 0.283, 8.9, edge, 'aggregate')
  }
  // The exit tower protrudes through the otherwise low flat roof.
  wall(x, 3.506, 70.313, 3.703, 3.832, 8.812, concrete, 'aggregate')
  for (let i = -1; i <= 1; i++) box(x + i, 3.354, 65.873, 0.947, 2.563, 0.157, 0x425864, 'glass')
  box(x, 5.488, 70.347, 3.993, 0.367, 9.397, edge, 'aggregate')
  cyl(x, 5.476, 65.771, 1.991, 1.991, 0.368, edge, 'aggregate', 24)
  for (let x of [111.327, 118.112, 136.31, 142.115]) {
    const z = 46.223
    deciduous(x, terrain(x, z), z, 6.47)
  }
}
function lowerCourt() {
  const mid = -2.539,
    lower = -5.459
  slab(161.181, mid, 90.495, 3.32, 8.931, 0xc4b7a2, 'tile')
  stairway(161.162, 94.931, 102.193, mid, lower, 3.212, { count: 19 })
  slab(145.892, lower + 0.023, 90.648, 2.719, 10.275, 0xbeb7aa, 'tile')
  slab(147.918, lower + 0.012, 104.887, 2.847, 24.33, 0xbeb7aa, 'tile')
  slab(151.861, lower, 93.324, 12.064, 2.905, 0xbeb7aa, 'tile')
  slab(153.328, lower + 0.027, 116.18, 20.673, 3.011, 0xbeb7aa, 'tile')
  slab(161.136, lower, 109.642, 3.512, 14.964, 0xbeb7aa, 'tile')
  for (let q of [-1, 1]) {
    const z = 104.82 + q * 6.94,
      x = 153.972
    wall(x, lower + 0.214, z, 7.689, 0.493, 3.119, concrete, 'aggregate')
    wall(x, lower + 0.467, z, 7.302, 0.224, 2.713, 0x658636, 'lawn')
    flowers(x, lower + 0.557, z, 6.939, 2.36, 130)
    const u = x + q * 2.24
    deciduous(u, lower + 0.578, z, 6.542)
  }
  for (let z of [98.46, 107.312]) {
    bench(149.654, lower, z, PI / 2, 3.798, true)
    bin(149.752, lower, z + 2.782)
  }
  // The loading lane runs under the east link. Keep its full headroom.
  ramp(161.78, 124.213, 4.665, 13.342, lower, -6.244)
  for (let i = 0; i < 3; i++)
    box(161.773, -2.258, 121.338 + 3.061 * i, 1.514, 0.057, 0.213, 0xffedbb, 'lit')
}
export function scienceGardens() {
  seedFor('Science gardens')
  eastStair()
  kine()
  lowerCourt()
}
