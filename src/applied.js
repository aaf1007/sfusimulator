// Applied Sciences. The long skylight sits on the centre line between
// the two teaching wings. The southern half surrounds a small light well.
import { box, wall, slab, cyl, PI, sign, seedFor, beam, rand } from './kit.js'
import { terrain } from './space.js'
import { structure, stairway, passage, ramp } from './science-fabric.js'
import { entry } from './mall.js'
import { roofVent, roofLight } from './north.js'
import { hedge, deciduous, bench, lamp, bin } from './garden.js'
import { racks } from './street.js'

const silver = 0xbec0ba,
  black = 0x2f393b,
  egg = 0xd7d4c5,
  grey = 0xaaa8a2,
  steel = 0x536063
const roof = 6.691,
  rise = 4.221,
  level = roof - rise * 2,
  modern = { modern: true, rise }
function mainVolume() {
  structure(175.604, 229.876, 74.233, 97.968, roof, 2, 'nwe', modern)
  structure(170.281, 233.316, 97.811, 126.92, roof - 0.011, 3, 'nwe', modern)
  structure(170.319, 235.975, 126.789, 130.692, roof + 0.032, 3, 'we', modern)
  structure(168.989, 236.017, 130.581, 138.441, roof - 0.022, 3, 'we', modern)
  structure(168.971, 212.543, 138.355, 149.268, roof + 0.022, 3, 'we', modern)
  structure(222.686, 236.049, 138.284, 149.296, roof - 0.034, 3, 'we', modern)
  structure(169.008, 236.016, 149.153, 162.279, roof + 0.039, 3, 'wes', modern)
  // Short return faces inside the small courtyard.
  for (let z of [138.286, 149.191]) {
    wall(217.529, 0.24, z, 10.119, 12.32, 0.214, 0x47575b, 'glass')
    for (let j = 0; j <= 6; j++) wall(212.64 + 1.635 * j, 0.244, z, 0.102, 12.371, 0.316, silver)
    for (let j = 0; j < 4; j++)
      box(217.52, roof - rise * j - 0.221, z, 10.324, 0.744, 0.603, silver, 'aggregate')
  }
  slab(217.577, level - rise, 143.727, 10.48, 11.144, 0x877d64, 'tile')
  deciduous(218.946, level - rise, 143.375, 8.972, 0x8d4332)
  for (let x of [214.254, 220.509]) hedge(x, 143.867, 1.648, 6.981, 1.013, level - rise, 0x6c783a)
}
function penthouses() {
  for (const [x, z, w, d, top] of [
    [185.959, 108.697, 13.467, 12.992, 8.97],
    [187.914, 143.179, 32.876, 13.053, 9.02],
    [227.592, 142.453, 5.231, 10.712, 9.497],
    [200.487, 78.273, 12.719, 7.383, 11.85],
  ]) {
    box(x, (top + roof) / 2 - 0.065, z, w, top - roof + 0.116, d, 0x938d83, 'aggregate')
    box(x, top, z, w + 0.189, 0.17, d + 0.207, silver, 'aggregate')
    const n = Math.max(1, Math.floor(w / 5.152))
    for (let i = 0; i < n; i++) {
      const a = x + ((i - (n - 1) * 0.5) * w) / n
      roofVent(
        a,
        top + 0.097,
        z + ((i % 2) - 0.5) * d * 0.313,
        Math.min(w - 0.96, (w / n) * 0.827),
        2.619,
      )
      if (d > 11)
        roofVent(a, top + 0.106, z - ((i % 2) - 0.5) * d * 0.577, Math.min(4.113, w * 0.29), 1.89)
    }
    for (let u = 0; u < 7; u++)
      box(x, roof + 0.276 + u * 0.187, z + d * 0.5 + 0.04, w - 0.578, 0.102, 0.231, steel, 'plain')
  }
  const u = 201.482
  // Shallow gabled lantern. The off-white outer roof stops at the
  // shorter glazed head of the atrium on its northern end.
  box(u, 7.43, 102.837, 13.149, 1.833, 42.553, grey, 'aggregate')
  for (const q of [-1, 1]) {
    const x = u + q * 3.311
    for (const [z, d, material] of [
      [86.457, 9.802, 'skylight'],
      [107.711, 32.69, 'aggregate'],
    ]) {
      box(
        x,
        8.754,
        z,
        6.767,
        0.187,
        d,
        material === 'skylight' ? 0x6a8b95 : egg,
        material,
        0,
        0,
        -q * 0.119,
      )
      for (let k = 0; k <= d / 0.989; k++)
        box(x, 8.874, z - d / 2 + k * 0.981, 6.754, 0.131, 0.068, silver, 'trim', 0, 0, -q * 0.119)
    }
    box(u + q * 6.609, 8.177, 102.839, 0.247, 0.311, 42.622, steel, 'plain')
  }
  box(u, 9.285, 102.85, 0.267, 0.192, 42.571, silver)
  roofLight(229.29, roof, 113.608, 3.139, 18.714)
  roofLight(201.952, roof, 155.645, 5.71, 5.55)
  for (let i = 0; i < 32; i++) {
    const x = i % 2 ? rand(179.55, 192.115) : rand(211.623, 225.641)
    const z = rand(76.841, 96.852)
    cyl(x, roof + 0.273, z, 0.115, 0.126, 0.574, steel, 'plain', 8)
    cyl(x, roof + 0.599, z, 0.215, 0.215, 0.11, silver, 'plain', 8)
  }
}
function north() {
  const x = 201.64
  const low = level - 0.01,
    high = 2.133
  // Steps down from the planted upper walk to the north doors.
  slab(x, high, 60.375, 5.01, 3.619, 0xafa99c, 'tile', 0.477)
  stairway(x, 62.139, 70.518, high, low, 3.956, { count: 25 })
  slab(198.134, low, 72.423, 74.342, 3.852, 0xbdb6aa, 'tile', 0.264)
  slab(x, low + 0.018, 72.111, 8.861, 4.107, 0xc8c2ab, 'tile', 0.25)
  for (let q of [-1, 1]) {
    const u = x + q * 2.093
    wall(u, 1.749, 61.119, 0.294, 1.879, 2.306, grey, 'aggregate')
    beam([u, 3.099, 60.301], [u, 3.099, 62.27], 0.042, steel)
    for (let k = 0; k < 3; k++) cyl(u, 2.882, 60.342 + k * 0.92, 0.031, 0.031, 0.469, steel)
    wall(x + q * 4.864, level + 2.741, 73.174, 0.618, 5.711, 2.444, 0xb8b8af, 'aggregate')
    wall(x + q * 4.913, level + 1.895, 72.137, 0.397, 3.981, 0.395, black, 'plain')
    box(x + q * 4.861, level + 3.241, 72.157, 0.447, 0.248, 0.447, silver)
  }
  box(x, level + 4.361, 73.791, 10.727, 2.062, 0.634, 0xb6b4ac, 'aggregate')
  box(x, level + 3.783, 72.752, 10.73, 0.444, 3.37, egg, 'aggregate')
  box(x, level + 3.493, 72.051, 4.536, 0.083, 0.212, 0xfff0c7, 'lit')
  box(x, level + 5.077, 73.211, 10.125, 1.606, 0.281, silver, 'aggregate')
  sign('ASB', x, level + 5.077, 73.052, 3.179, 1.05, PI, null, '#394045', '700')
  // The landing and the hedges flank the stair without blocking it.
  for (let t of [-1, 1]) {
    const u = x + 6.643 * t
    wall(u, low + 0.586, 69.667, 8.581, 1.191, 0.427, grey, 'aggregate')
    hedge(u, 68.729, 8.124, 1.434, 0.711, terrain(u, 68.729), 0x575f32)
    lamp(x + t * 3.985, high, 60.882, 3.444)
    lamp(x + t * 12.72, low, 70.997, 3.824)
  }
  for (const [u, z, h] of [
    [181.159, 65.274, 10.53],
    [188.241, 64.264, 9.731],
    [196.237, 63.457, 8.346],
    [212.812, 65.147, 10.88],
    [221.732, 64.733, 10.18],
    [227.832, 61.852, 9.058],
  ]) {
    deciduous(u, terrain(u, z), z, h)
  }
  slab(192.313, 2.13, 59.351, 6.429, 2.759, 0xbeb4ac, 'tile', 0.347)
  bench(192.417, 2.13, 59.48, PI, 4, true)
  bin(189.814, 2.13, 59.479)
  slab(213.729, 2.131, 58.638, 6.37, 3.998, grey, 'tile', 0.17)
  racks(213.55, 2.131, 58.466, 0, 4)
}
function east() {
  slab(231.533, level, 86.111, 3.889, 24.322, grey, 'tile')
  // Meet the East Lot footpath before it forks. A raised slab across
  // the junction left a 16 cm lip on the path and caught both wheels.
  ramp(235.133, 86.59, 3.384, 3.361, level, -1.919, true, 0xb3ae9e)
  box(231.51, 6.592, 86.109, 3.537, 0.344, 24.371, silver, 'aggregate')
  for (let j = 0; j < 12; j++)
    box(231.524, 6.748, 75.161 + 1.965 * j, 2.74, 0.063, 1.645, 0x678087, 'skylight')
  box(233.175, 6.268, 86.151, 0.438, 0.663, 24.413, grey, 'aggregate')
  for (let k = 0; k <= 6; k++) {
    const z = 74.491 + 3.886 * k
    if (Math.abs(z - 86.69) > 1.96) {
      wall(233.053, 2.264, z, 0.484, 8.348, 0.521, grey, 'aggregate')
      box(233.059, level + 0.597, z, 0.612, 1.298, 0.662, silver, 'aggregate')
    }
    box(231.698, 6.199, z, 3.165, 0.405, 0.158, steel)
  }
  // The first bay has a vestibule. Start past its inner doors in corridor 970.
  const vestibule = entry('ASB-09', 'ASB  /  9000', 230.318, level, 75.64, PI / 2, 1)
  vestibule.landing = [225, 77.25, PI / 2]
  vestibule.guideName = 'ASB northeast'
  vestibule.foyer = { x: 229.49, z: 76.67, label: 'East walk' }
  vestibule.subtitle = 'Northeast doors · Applied Sciences Building'
  box(231.616, 1.955, 86.685, 3.97, 0.209, 6.786, 0x516369, 'skylight')
  for (let s of [-1, 1]) {
    box(231.624, 1.835, 86.679 + s * 3.15, 4.084, 0.254, 0.106, steel)
    wall(233.372, 0.088, 86.683 + s * 3.18, 0.114, 3.877, 0.117, steel, 'plain')
  }
  entry('ASB-09', 'Applied Sciences Building', 230.318, level, 86.69, PI / 2, 3)
}
function west() {
  const z = 94.884
  slab(172.377, level, z, 6.812, 5.818, 0xbab3a1, 'tile', 0.297)
  slab(173.541, level, 90.509, 4.329, 2.979, 0xbab3a1, 'tile', 0.311)
  ramp(166.497, 90.223, 10.527, 2.436, -2.534, level, true)
  wall(175.66, -2.487, 96.738, 0.628, 5.358, 2.882, silver, 'aggregate')
  box(175.921, level + 1.455, 94.947, 0.451, 3.283, 5.131, 0x374e56, 'glass')
  entry('ASB-09', 'Applied Sciences Building', 175.269, level, 94.91, -PI / 2, 2)
}
export function applied() {
  seedFor('Applied Sciences Building')
  mainVolume()
  penthouses()
  north()
  east()
  west()
  passage(202.624, 162.216, 185.282, -5.949, 3.902, 4.486)
}
