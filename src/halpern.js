// Halpern sits below Freedom Square. Its curved façade looks across the
// service lane beside the library, one level below the garden path.
import {
  box,
  wall,
  slab,
  stair,
  polygon,
  PI,
  beam, handrail,
  cyl,
  sign,
  layer,
  leaves,
  seedFor,
  rand,
  spot,
} from './kit.js'
import { block } from './space.js'
import { deciduous, flowers, bench } from './garden.js'
import { planter } from './mall-court.js'
import { fixture } from './lamps.js'

const approach = -6,
  level = -8.839,
  axis = -63.518
const steel = 0x999f9f,
  pale = 0xc6c4ba,
  charcoal = 0x474a4d,
  grey = 0xb3ae9f
const garden = 0x789249
const X = -95.735,
  Z = -70.187
function curve(radius) {
  return Array.from({ length: 18 }, (_, i) => {
    const t = (PI * 0.5 * i) / 17
    return [X - radius * Math.cos(t), Z - radius * Math.sin(t)]
  })
}
function crown(x, z, r, y) {
  const rim = [[X - r, z], ...curve(r), [x, Z - r], [x, z]]
  polygon([rim], y, 0xa3998d, 'aggregate', 0.215)
  for (let i = 0; i < rim.length; i++) {
    const [u, v] = rim[i],
      [k, l] = rim[(i + 1) % rim.length]
    const angle = Math.atan2(v - l, k - u)
    const width = Math.hypot(k - u, l - v)
    box((u + k) / 2, y + 0.038, (v + l) / 2, width + 0.028, 0.299, 0.197, pale, 'aggregate', angle)
    box((u + k) / 2, y + 0.201, (v + l) / 2, width + 0.059, 0.073, 0.286, 0xe1ded1, 'plain', angle)
  }
}
function clerestory(x, z, length, y) {
  const n = Math.ceil(length / 0.867)
  for (let s of [-1, 1]) {
    box(x + s * 0.337, y + 0.223, z, 0.866, 0.056, length, 0x447d91, 'glass', 0, 0, -s * 0.667)
    for (let j = 0; j <= n; j++) {
      const v = z + (j / n - 0.5) * length
      box(x + s * 0.337, y + 0.265, v, 0.929, 0.067, 0.058, steel, 'plain', 0, 0, -s * 0.667)
    }
    box(x + 0.7 * s, y + 0.047, z, 0.116, 0.091, length, steel, 'plain')
  }
  box(x, y + 0.535, z, 0.095, 0.067, length, steel, 'plain')
}
function shell() {
  layer('halpern')
  const skin = [[-89.642, -40.574], [-103.96, -40.574], ...curve(8.233), [-89.642, Z - 8.233]]
  polygon([skin], -5.568, 0x555b5c, 'plain', 3.565)
  polygon([skin], -9.066, 0x999283, 'aggregate', 5.528)
  for (let i = 0; i < skin.length; i++) {
    const [x, z] = skin[i],
      [u, v] = skin[(i + 1) % skin.length]
    const a = Math.atan2(z - v, u - x),
      c = Math.cos(a),
      s = Math.sin(a),
      w = Math.hypot(x - u, z - v)
    const mx = (x + u) * 0.5,
      mz = (z + v) * 0.5
    wall(mx, level + 1.486, mz, w + 0.011, 3.336, 0.221, 0x395755, 'glass', a)
    const count = Math.max(1, Math.round(w / 1.732))
    box(mx, level + 0.114, mz, w, 0.204, 0.29, steel, 'plain', a)
    box(mx, level + 1.709, mz, w, 0.059, 0.28, steel, 'plain', a)
    box(mx, level + 2.565, mz, w, 0.063, 0.285, charcoal, 'plain', a)
    for (let j = 0; j < count; j++) {
      const d = w * (j / count - 0.5)
      box(mx + d * c, level + 1.442, mz - d * s, 0.064, 2.911, 0.302, 0x617574, 'plain', a)
    }
  }
  const roof = [[-88.014, -39.806], [-105.616, -39.806], ...curve(9.881), [-88.014, -80.068]]
  polygon([roof], -5.497, 0xb6ac98, 'aggregate', 0.403)
  crown(-88.014, -39.806, 9.881, -5.456)
  polygon(
    [[[-94.184, -42.233], [-103.838, -42.233], ...curve(8.11), [-94.184, -78.297]]],
    -4.795,
    0xa9a195,
    'aggregate',
    0.721,
  )
  crown(-94.184, -42.233, 8.11, -4.778)
  clerestory(-93.461, -62.28, 17.895, -5.426)
  clerestory(-88.84, axis, 4.687, -5.413)
  for (let s of [-1, 1]) {
    box(-88.654, -5.361, axis + s * 7.717, 1.115, 0.112, 9.824, 0x515449, 'plain')
    for (let j = 0; j < 3; j++)
      box(-88.647, -5.24, axis + s * (2.84 + 4.802 * j), 1.337, 0.284, 0.135, pale, 'aggregate')
  }
  layer('mall')
}

function vines() {
  for (let i = 0; i < 117; i++) {
    const z = rand(-76, -46.36)
    if (Math.abs(z - axis) < 1.761) continue
    let fall = rand(0.055, 0.53)
    if (Math.abs(Math.abs(z - axis) - 2.325) < 0.5) fall = rand(1.641, 2.811)
    for (let t = 0; t < fall; t += 0.11) {
      const u = z + Math.sin(t * 3.546 + i) * 0.089
      const col = t < 0.115 ? 0xa9b637 : i % 3 ? 0x809436 : 0x567832
      leaves(
        -87.91,
        -5.21 - t,
        u,
        rand(0.211, 0.472),
        rand(0.213, 0.52),
        col,
        PI / 2,
        rand(-0.61, 0.118),
        rand(-1.78, 1.623),
      )
    }
  }
}
function gardenEntrance() {
  // Low, exposed-concrete fascia and recessed timber-framed door.
  const x = -88.021
  for (let s of [-1, 1]) {
    wall(x - 0.804, level + 1.546, axis + s * 2.233, 1.409, 3.127, 0.35, 0xb2a699, 'aggregate')
    wall(x - 0.418, level + 1.421, axis + s * 1.849, 1.311, 2.901, 0.467, 0xbc824b, 'cedar')
    for (let k = 0; k < 5; k++)
      box(
        x + 0.214,
        level + 1.435,
        axis + s * (1.675 + k * 0.081),
        0.061,
        2.857,
        0.069,
        0xe5a657,
        'cedar',
      )
    wall(x - 0.34, level + 1.373, axis + s * 0.769, 0.232, 2.753, 1.583, 0x415b5c, 'glass')
    box(x - 0.176, level + 1.444, axis + s * 0.107, 0.079, 2.814, 0.071, steel, 'plain')
    box(x - 0.051, level + 1.114, axis + s * 0.256, 0.087, 0.782, 0.031, 0xe3e2dc, 'plain')
  }
  wall(x - 0.569, level + 1.403, axis, 0.217, 2.846, 3.228, 0x444b49, 'plain')
  box(x - 0.165, level + 2.758, axis, 0.44, 0.186, 3.482, charcoal, 'plain')
  box(x - 0.063, level + 2.798, axis, 0.146, 0.083, 2.906, 0xffeac1, 'lit')
  box(x + 0.712, level + 0.015, axis, 1.361, 0.028, 2.907, 0x313031, 'plain')
  box(x, -5.642, axis, 0.201, 0.799, 10.391, 0xb8aa9b, 'aggregate')
  sign('Halpern Centre', x + 0.113, -5.586, axis, 3.282, 0.482, PI / 2, null, '#293237', 'bold', false)
  sign(
    'Halpern Centre',
    x + 0.141,
    -5.559,
    axis - 0.013,
    3.282,
    0.482,
    PI / 2,
    null,
    '#454a46',
    'bold',
    false,
  )
  wall(x + 0.345, level + 0.415, axis + 2.413, 0.646, 0.829, 0.651, 0xa79e90, 'aggregate')
  box(x + 0.345, level + 0.84, axis + 2.413, 0.607, 0.033, 0.612, 0xbec0bf, 'plain')
  cyl(x + 0.331, level + 0.859, axis + 2.391, 0.162, 0.162, 0.014, charcoal)
  fixture(x + 0.36, level + 2.761, axis, 2.401, 1.03, false)
  vines()
}
function grounds() {
  // Low court and the recessed roof garden framed by the library drive.
  slab(-91.093, approach, -24.727, 29.739, 12.784, 0xc9c6be, 'deckTile', 0.534)
  wall(-91.093, -9.805, -24.727, 29.742, 6.878, 12.785, 0xaa9f91, 'aggregate')
  slab(-112.251, approach, -19.731, 16.704, 2.541, 0xc6c2b8, 'deckTile', 0.59)
  wall(-112.25, -9.707, -19.728, 16.69, 6.832, 2.506, 0xaaa392, 'aggregate')
  wall(-113.209, -5.498, -20.893, 15.208, 1.003, 0.288, 0xaba297, 'aggregate')
  wall(-105.852, -5.497, -26.163, 0.246, 1.004, 10.749, grey, 'aggregate')
  for (let x of [-102.122, -91.098]) {
    planter(x, -30.025, 5.91, 2.081, -6, -5.469)
    deciduous(x, -5.437, -30.11, 3.426, 0xb4a141, true)
  }
  bench(-96.351, -6, -30.059, 0, 4.695, true)
  box(-96.172, -5.998, -31.683, 19.702, 0.039, 1.049, 0x88786e, 'aggregate')
  wall(-95.531, -9.719, -35.917, 21.338, 7.291, 9.857, 0x958c7c, 'aggregate')
  box(-95.531, -6.081, -35.916, 21.33, 0.159, 9.838, garden, 'shrub')
  planter(-95.512, -32.416, 17.701, 1.363, -6.057, -5.818)
  deciduous(-102.579, -6, -36.362, 8.269, 0x7e953b)
  deciduous(-99.381, -6, -35.992, 6.261, 0xc26d35)
  deciduous(-89.615, -6, -36.782, 5.943, 0xad8934, true)
  // An open north-south walk connects the passage and Halpern steps.
  slab(-78.717, -6, -51.715, 5.042, 41.83, 0xc4bdb2, 'walkStone', 0.396)
  wall(-78.717, -9.745, -51.715, 5.045, 7.013, 41.83, 0xada59a, 'aggregate')
  for (const [u, v] of [
    [-43.29, 46.321],
    // Leave the AQ 2000 doorway and the line from Halpern clear.
    [-66.815, 0.962],
    [-71.921, 1.182],
  ])
    planter(-77.325, u, 1.589, v, -6, -5.47)
  for (let j = 0; j < 8; j++) {
    const v = -23.652 - j * 6.144
    if (Math.abs(v - axis) > 3.911)
      deciduous(-77.655, -5.433, v, 5.338 + 1.472 * (j % 3), j % 2 ? 0x6d8439 : 0xb56231, true)
  }
  box(-79.769, -5.973, -71.188, 2.683, 0.064, 0.553, 0xb0a99d, 'deckTile')
  planter(-79.753, -71.921, 2.767, 0.98, -6, -5.663)
  // Buffer of greenery between the high path and the sunken windows.
  slab(-85.558, level, -59.273, 7.988, 42.097, 0xb2ada3, 'walkStone', 0.582)
  wall(-85.561, -11.114, -59.275, 7.988, 4.315, 42.099, 0xb1ab9e, 'aggregate')
  for (let [a, b] of [
    [-80.596, axis - 2.275],
    [axis + 2.275, -31.09],
  ]) {
    const z = (a + b) / 2,
      d = b - a
    planter(-83.273, z, 4.272, d, -9.357, -6.417)
    if (z < -58) planter(-88.908, z, 1.108, d, -8.881, -8.388)
    else planter(-88.908, -52.145, 1.108, 16.882, -8.881, -8.388)
  }
  flowers(-88.908, -8.388, -52.319, 0.876, 15.819, 46)
  flowers(-88.908, -8.388, -71.691, 0.876, 10.823, 32)
  for (let z of [-72.342, -46.591]) deciduous(-83.853, -6.313, z, 4.773, 0x87a237, true)
  const a = -86.316,
    b = -81.13,
    d = b - a
  stair((a + b) * 0.5, axis, level, -6, d, 4.593, 'x', 16, 0xbfb8af, 'stepStone')
  for (const s of [-1, 1]) {
    const z = axis + s * 2.171
    handrail([a, level + 0.983, z], [b, -6 + 0.983, z], 0.033, steel)
    beam([a, level + 0.56, z], [b, -6 + 0.56, z], 0.033, steel)
    for (let j = 0; j <= 4; j++) {
      const x = a + (d * j) / 4,
        h = level + ((-6 - level) * j) / 4
      wall(x, h + 0.463, z, 0.042, 1.054, 0.052, steel, 'plain')
    }
  }
  // Narrow terrace on the west side. Plane through the windows allows
  // the actual library façade to be seen from the event rooms.
  wall(-107.191, -11.194, -60.132, 6.367, 4.244, 39.091, 0xb2a997, 'aggregate')
  slab(-107.196, -9.021, -60.132, 6.363, 39.102, 0xc8c2b6, 'walkStone', 0.339)
  for (const [z, d] of [
    [-49.162, 15.489],
    [-75.823, 6.086],
  ])
    planter(-108.366, z, 3.914, d, -9.127, -8.572)
  for (let i = 0; i < 4; i++) deciduous(-109.271, -8.49, -44.391 - 4.781 * i, 4.159, 0x7b8633, true)
  wall(-109.842, -8.777, -64.586, 0.383, 0.874, 15.451, 0xb0aa9e, 'aggregate')
  for (let j = 0; j < 8; j++)
    box(-109.837, -7.908, -57.275 - 2.05 * j, 0.044, 1.178, 0.042, charcoal, 'plain')
  box(-109.816, -7.321, -64.555, 0.052, 0.046, 14.528, charcoal, 'plain')
  layer('halpern')
  for (const [x, z] of [
    [-88.227, -55.507],
    [-88.227, -69.449],
    [-88.227, -76.125],
  ])
    wall(x, -7.358, z, 0.195, 3.122, 0.28, grey, 'aggregate')
  layer('mall')
}
export function halpern(entrances) {
  seedFor('Halpern Centre')
  shell()
  grounds()
  gardenEntrance()
  entrances.push({
    level: 'HAL-01',
    x: -86.861,
    z: axis,
    y: level,
    yaw: PI / 2,
    title: 'Halpern Centre',
  })
}
