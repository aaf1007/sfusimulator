// The south science blocks run downhill in four long fingers. At the
// bottom of the slope, service roads continue *under* several links.
import { PI, box, wall, slab, cyl, beam, handrail, seedFor, rand } from './kit.js'
import { entry } from './mall.js'
import { roofLight, roofVent } from './north.js'
import { structure, passage, stairway, ramp } from './science-fabric.js'
import { scienceGardens } from './science-gardens.js'

const grey = 0xaba69a,
  cream = 0xcec8b9,
  steel = 0x535f5e,
  trim = 0x88857d
const classic = { rise: 3.725 },
  raised = { bridge: true, rise: 3.728 },
  green = { finish: 0x848e8c, rise: 3.705 }
function exhaust(x, z, base, w, d, height, n) {
  box(x, base + height / 2 - 0.11, z, w, height + 0.198, d, trim, 'aggregate')
  box(x, base + height, z, w + 0.193, 0.251, d + 0.197, cream, 'aggregate')
  for (let q of [-1, 1]) {
    const a = x + q * (w * 0.5 - 0.047)
    box(a, base + height / 2, z, 0.374, height * 0.732, d * 0.828, 0x404744)
    for (let j = 0; j <= 5; j++)
      box(a + q * 0.195, base + height * (0.17 + 0.13 * j), z, 0.165, 0.099, d * 0.851, grey, 'plain')
  }
  for (let k = 0; k < n; k++) {
    const a = x + w * ((k + 0.5) / n - 0.5) * 0.832
    const h = rand(1.673, 2.591)
    cyl(a, base + height * 0.99 + h * 0.5, z, 0.255, 0.297, h, 0xb9c0bb, 'plain', 10)
    cyl(a, base + height + h, z, 0.319, 0.335, 0.126, steel, 'plain', 10)
  }
}
function roofDuct(x, z, y, w, d) {
  box(x, y + 0.539, z, w, 0.756, d, 0xaba8a4)
  const n = Math.ceil(Math.max(w, d) / 2.695)
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n - 0.5
    const a = x + (w > d ? t * w : 0),
      b = z + (w > d ? 0 : t * d)
    box(a, y + 0.214, b, w > d ? 0.294 : w + 0.144, 0.362, w > d ? d + 0.144 : 0.287, grey, 'aggregate')
    box(a, y + 0.547, b, w > d ? 0.068 : w + 0.055, 0.833, w > d ? d + 0.055 : 0.069, steel, 'trim')
  }
}
function chemistry() {
  // Tall blank walls enclose the chemistry lecture theatres.
  structure(-71.382, -33.568, 69.641, 97.046, 3.274, 2, 'NWES', green)
  structure(-78.048, -71.211, 73.491, 99.679, -1.666, 2, 'nws', classic)
  structure(-77.964, -35.976, 97.001, 104.239, 2.043, 3, 'wE', classic)
  structure(-78.029, -35.996, 103.877, 118.688, 1.094, 3, 'we', classic)
  structure(-85.537, -35.895, 118.523, 127.892, 0.829, 3, 'nws', classic)
  structure(-39.484, -35.912, 119.095, 128.874, 0.873, 3, '')
  structure(-79.231, -39.32, 127.698, 152.342, -2.607, 2, 'wE', classic)
  structure(-67.172, -57.181, 127.644, 147.531, 0.884, 2, 'we', classic)
  structure(-81.347, -78.94, 146.696, 152.137, -2.513, 2, 'Wn')
  structure(-90.351, -39.284, 152.102, 161.679, -2.811, 3, 'nwes')
  structure(-86.31, -39.302, 161.471, 165.022, -2.84, 3, 'wes')
  // Laboratories and mechanical towers behind the lecture block.
  exhaust(-59.637, 121.478, 0.889, 8.892, 12.548, 4.086, 6)
  exhaust(-57.076, 148.856, -2.391, 14.456, 10.881, 3.427, 5)
  roofDuct(-53.32, 140.174, -2.628, 2.31, 11.067)
  roofDuct(-65.224, 139.028, 0.872, 1.337, 19.381)
  for (let i = 0; i < 5; i++) {
    const x = -75.717 + i * 7.709
    roofVent(x, 1.211, 111.276, 2.34, 2.423)
    roofVent(x, -2.47, 158.265, 3.157, 3.861)
  }
  for (let x of [-64.65, -44.955]) roofLight(x, 3.287, 79.047, 2.424, 2.21)
  // Exposed aluminium cladding on the upper housing.
  for (let s of [-1, 1])
    for (let i = 0; i < 22; i++) {
      box(-52.475 + s * 18.982, 0.427, 70.22 + i * 1.203, 0.062, 5.356, 0.041, steel, 'trim')
    }
}
function biology() {
  structure(-33.576, 35.397, 67.265, 75.477, 5.632, 2, 'eSW', classic)
  structure(-18.798, 19.47, 67.227, 74.756, 9.318, 1, 'NESW', { finish: 0xbdb6a6 })
  structure(-21.946, 19.936, 75.321, 97.153, 3.186, 2, 'WE', green)
  structure(-24.133, 22.256, 96.816, 103.892, 2.566, 2, 'wes', classic)
  structure(-23.395, 23.779, 103.8, 119.229, 1.991, 3, 'we', classic)
  structure(-35.93, 36.226, 118.824, 124.178, 1.702, 3, 'ns', classic)
  structure(-35.936, 19.165, 123.93, 128.776, 1.669, 3, 's', classic)
  structure(-17.101, 18.922, 128.654, 154.994, -1.694, 3, 'we', classic)
  structure(-4.431, 3.834, 128.595, 153.975, 1.642, 1, 'we', classic)
  structure(-39.441, 18.966, 154.777, 164.889, -3.211, 3, 'ns', classic)
  structure(-15.922, 19.08, 163.743, 182.558, -1.893, 2, 'we', raised)
  structure(-15.93, 19.117, 182.445, 190.823, -1.93, 4, 'wes', classic)
  // Parallel ducts rise from the line of benches on the spine roof.
  roofDuct(-1.123, 142.558, 1.651, 1.276, 20.784)
  roofDuct(7.375, 145.091, -1.592, 2.174, 20.617)
  exhaust(3.795, 148.783, -1.574, 4.559, 7.669, 3.463, 3)
  for (let s of [-1, 1]) {
    roofVent(11.544 * s, 2.055, 108.947, 4.324, 3.367)
    roofVent(21.641 * s, 5.64, 72.942, 2.119, 1.124)
    for (let k = 0; k < 2; k++) roofLight(s * 13, 3.213, 81.214 + k * 10.111, 1.629, 2.413)
    for (let x of [-12.345, 8.511])
      wall(x, -12.148, 171.217 + 6.831 * s, 0.721, 6.199, 0.93, grey, 'aggregate')
  }
  // Vertical outer fins at the ends of the lecture concourse.
  for (let s of [-1, 1]) {
    for (let i = 0; i <= 10; i++)
      box(s * (10.716 + i * 2.236), 3.71, 67.289, 0.147, 3.914, 0.195, cream, 'aggregate')
  }
  entry('AQ-03', 'Biology  /  9000', 35.88, 2.08, 70.694, PI / 2, 2).guideName = 'Biology 9000'
}
function physics() {
  structure(43.129, 86.218, 74.737, 86.435, 5.968, 3, 'nws', classic)
  structure(45.966, 77.464, 86.347, 95.795, 2.036, 2, 'we', classic)
  structure(38.041, 82.053, 95.637, 104.962, 2.618, 2, 'nwes', classic)
  structure(36.197, 76.603, 104.715, 119.604, 2.04, 3, 'we', classic)
  structure(36.26, 78.124, 119.391, 129.396, 1.982, 3, 'ws', classic)
  structure(43.351, 77.112, 129.293, 141.298, -1.679, 2, 'we', classic)
  structure(39.765, 77.062, 140.781, 154.745, -1.623, 3, 'wes', classic)
  structure(56.235, 64.314, 129.12, 153.857, 1.679, 1, 'we', classic)
  structure(18.979, 80.91, 154.563, 162.273, -4.48, 3, 'nwes', classic)
  structure(62.809, 75.414, 162.036, 166.532, -4.1, 3, 'wes', classic)
  // The footpath to the east of Physics crosses underneath both links.
  structure(77.045, 90.197, 119.468, 129.213, 1.839, 1, 'ns', raised)
  structure(76.914, 89.109, 154.445, 158.846, -2.036, 1, 'ns', raised)
  passage(60.89, 162.136, 180.709, -6.04, 4.053, 3.912)
  for (let x of [53.578, 67.084]) roofLight(x, 2.648, 100.48, 3.126, 3.813)
  for (let z of [81.831, 108.533, 120.65]) roofVent(57.794, z < 90 ? 5.982 : 2.079, z, 3.823, 2.94)
  exhaust(56.595, 147.38, -1.546, 7.22, 10.693, 3.947, 4)
  roofDuct(61.133, 138.333, 1.698, 1.633, 15.065)
  roofDuct(64.89, 153.469, -1.496, 17.758, 1.065)
}
function kin() {
  structure(86.126, 105.263, 74.377, 86.251, 5.99, 3, 'ns', classic)
  structure(105.106, 145.247, 65.546, 75.179, 2.037, 2, 'nwe', classic)
  structure(105.071, 145.332, 74.913, 86.076, 5.944, 2, 'nse', classic)
  structure(145.263, 175.786, 75.228, 85.773, 6.55, 3, 'ns', classic)
  structure(105.013, 141.937, 85.952, 119.035, 2.032, 2, 'we', classic)
  structure(89.971, 142.224, 115.948, 129.847, 2.064, 3, 'nws', classic)
  structure(142.013, 157.992, 118.691, 129.663, 2.021, 2, 'ns', classic)
  structure(157.793, 170.371, 122.284, 129.538, 2.054, 1, 'ns', raised)
  structure(117.025, 129.347, 129.626, 152.873, 1.974, 2, 'we', classic)
  structure(96.447, 117.172, 147.262, 152.902, -3.198, 2, 'nw', classic)
  structure(88.707, 155.829, 152.732, 156.724, 2.064, 3, 'nwe', classic)
  structure(90.013, 154.035, 156.419, 165.866, 2.062, 3, 'wes', classic)
  structure(129.266, 148.122, 151.464, 152.88, 1.978, 2, 'n', classic)
  passage(122.596, 165.75, 180.827, -5.562, 3.89, 3.892)
  roofLight(122.864, 2.128, 160.628, 8.617, 7.495)
  for (let x of [98.33, 109.444, 133.558, 147.47]) roofVent(x, 2.112, 154.711, 2.897, 1.774)
  for (let x of [94.132, 120.153, 133.983, 158.51])
    roofVent(x, x > 145 ? 6.581 : 5.943, 82.592, 3.752, 1.92)
  for (let x of [109.998, 134.848]) roofLight(x, 2.095, 103.127, 3.268, 3.273)
  for (let z of [121.531, 137.286, 147.676]) roofVent(123.421, 2.118, z, 2.043, 3.15)
  entry('SCK-03', 'Kinesiology', 161.453, -1.76, 74.688, PI, 2)
  slab(161.597, -1.759, 73.214, 5.656, 3.954, concrete, 'tile')
  entry('SCK-03', 'Kinesiology', 162.673, -2.537, 86.258, 0, 2)
  slab(162.628, -2.539, 87.946, 6.721, 4.088, concrete, 'tile')
  entry('SCK-03', 'Kinesiology', 146.235, -5.46, 86.337, 0, 1)
  slab(146.239, -5.459, 87.73, 4.235, 3.386, concrete, 'tile')
  entry('SCK-03', 'Kinesiology', 142.399, -5.456, 113.171, PI / 2, 2)
  slab(145.082, -5.457, 113.113, 5.881, 4.615, concrete, 'tile')
  entry('SCP-03', 'Shrum • Physics', 98.547, -5.43, 86.717, 0, 2)
  slab(98.559, -5.43, 88.808, 5.99, 4.971, concrete, 'tile')
}
const concrete = 0xbdb8a9

// The west walk climbs in short flights. Leave the full width of each
// landing open across the slope while protecting the drop above the road.
function southSciencesWalk() {
  const lower = -17.53,
    middle = -16.87,
    upper = -16.22,
    porch = -14.39
  ramp(-126.55, 227.35, 3.2, 4.3, -19.48, -19.77)
  stairway(-126.55, 221.1, 225.2, lower, -19.48, 3.29, { count: 13 })
  slab(-124.77, lower, 219.98, 6.91, 2.24, concrete, 'tile', 1.4)
  stairway(-123, 217.65, 218.86, middle, lower, 3.26, { count: 4 })
  slab(-121.55, middle, 216.475, 6.25, 2.35, concrete, 'tile', 0.94)
  stairway(-120.1, 214, 215.3, upper, middle, 3.26, { count: 4 })
  slab(-118.52, upper, 212.875, 6.52, 2.25, concrete, 'tile', 0.74)
  // The last flight climbs the bank beside the building. The pavement
  // levels off before turning east under the projecting canopy.
  stairway(-116.97, 208.04, 211.75, porch, upper, 3.26, { count: 12 })
  slab(-117, porch, 207.77, 3.45, 0.54, concrete)
  ramp(-117.04, 205.38, 3.39, 4.24, porch - 0.026, porch, true)
  slab(-114.1, porch, 205.38, 2.5, 4.24, concrete)

  // Return the handrails along the high side of the first landing.
  for (const [x, z, u, v] of [
    [-128.12, 221.1, -128.12, 218.79],
    [-128.12, 218.79, -124.55, 218.79],
    [-124.98, 221.01, -121.42, 221.01],
  ]) {
    handrail([x, lower + 0.97, z], [u, lower + 0.97, v], 0.039, steel)
    beam([x, lower + 0.48, z], [u, lower + 0.48, v], 0.039, steel)
    cyl((x + u) / 2, lower + 0.49, (z + v) / 2, 0.041, 0.044, 0.98, steel)
  }
  for (const [x, z] of [
    [-128.12, 218.79],
    [-121.42, 221.01],
  ])
    cyl(x, lower + 0.49, z, 0.041, 0.044, 0.98, steel)

  // Double doors below the projecting roof at the west end of the 6000 corridor.
  wall(-113.19, -12.65, 205.36, 0.58, 3.78, 4.16, concrete, 'aggregate')
  box(-114.57, -10.55, 205.36, 3.52, 0.39, 4.33, concrete, 'aggregate')
  box(-114.57, -10.773, 205.36, 3.43, 0.09, 4.24, 0xa6a09a, 'soffit')
  for (const z of [203.48, 207.24]) {
    box(-114.58, -11.014, z, 3.42, 0.484, 0.236, concrete, 'aggregate')
    box(-113.51, -12.81, z, 0.18, 3.41, 0.27, 0x8d8983, 'aggregate')
  }
  box(-114.68, -10.84, 205.36, 0.256, 0.06, 1.69, 0xfff4ce, 'lit')
  const door = entry('SSB-02', 'South Sciences  /  6000', -113.57, porch, 205.36, -PI / 2, 1)
  door.landing = [-111.5, 205, -PI / 2]
  door.guideName = 'South Sciences west'
  door.foyer = { x: -112.72, z: 205.29, label: 'West steps' }
  door.subtitle = 'West stairs · South Sciences Building'
}

function south() {
  southSciencesWalk()
  const top = -2.256,
    h = { rise: 3.738 }
  structure(-109.983, -4.218, 191.086, 213.18, top, 4, 'nwes', h)
  structure(-112.913, -109.799, 197.028, 207.348, top - 0.058, 4, 'nws', h)
  structure(-100.211, -15.045, 213.009, 223.915, top - 0.027, 4, 'wes', h)
  structure(-65.935, -52.825, 165.021, 190.992, top - 0.067, 2, 'we', raised)
  structure(-65.966, -52.874, 183.291, 191.147, top - 0.06, 4, 'nwe', classic)
  box(-59.443, -0.311, 195.251, 14.249, 4.287, 18.345, grey, 'aggregate')
  for (let x of [-82.772, -36.503]) {
    box(x, -0.109, 204.742, 30.781, 4.487, 10.995, 0x908b7e, 'aggregate')
    roofDuct(x, 204.01, 2.18, 27.818, 2.517)
    for (let z of [200.427, 207.981]) {
      for (let i = 0; i < 6; i++) roofVent(x + (i - 2.5) * 4.963, 2.161, z, 3.112, 2.447)
    }
  }
  roofLight(-59.481, 1.931, 189.773, 12.771, 6.48)
  for (let x of [-101.98, -15.41]) roofVent(x, top, 193.738, 7.57, 3.323)
  for (let z of [167.88, 173.42, 178.221])
    for (let x of [-59.36, -8.311, 6.647]) {
      box(x, x < -35 ? -10.316 : -9.963, z, 2.225, 0.069, 0.46, 0xfff4c8, 'lit')
    }
}
export function shrum() {
  seedFor('Shrum Science Centre')
  chemistry()
  biology()
  physics()
  kin()
  south()
  scienceGardens()
}
