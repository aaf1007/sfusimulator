// The two complexes step in opposite directions down the south slope.
// Surveyed footprints and surface heights fix the volumes here. The
// fins and brise-soleils follow the elevations in the building directory.
import { box, wall, cyl, slab, stair, handrail, sign, PI, seedFor, rand, surfaceMesh } from './kit.js'
import { wallPart, structure, stairway, ramp } from './science-fabric.js'
import { roofVent, roofLight } from './north.js'
import { entry } from './mall.js'
import { deciduous, hedge, bench, lamp, bin } from './garden.js'
import { mix, terrain, walkSurface } from './space.js'
import { racks } from './street.js'

const white = 0xdeddd4,
  ash = 0xbdbbb1,
  stone = 0xc7c1ae,
  metal = 0x666d6c
const tin = 0xbcbfba,
  black = 0x303939,
  bronze = 0x846344,
  glass = 0x3e555a
const one = { modern: true, rise: 3.57, finish: stone },
  two = { modern: true, rise: 3.41, finish: ash }

function plantRoom(x, z, w, d, roof, base) {
  const h = roof - base + 0.07
  box(x, roof - h / 2, z, w, h, d, 0x9e9e96, 'siding')
  box(x, roof - 0.044, z, w + 0.311, 0.196, d + 0.262, tin)
  for (let s of [-1, 1]) {
    box(x + s * (w / 2 - 0.388), roof - h * 0.5, z, 0.956, h - 0.039, d + 0.13, ash, 'aggregate')
    box(x, roof - h * 0.492, z + s * d * 0.5, w * 0.722, h * 0.684, 0.136, black)
    for (let k = 0; k < 9; k++) {
      box(
        x,
        roof - h * (0.172 + k * 0.077),
        z + s * (d * 0.5 + 0.089),
        w * 0.737,
        0.105,
        0.21,
        metal,
        'trim',
        s * 0.45,
      )
    }
  }
  for (let i = 0; i < Math.floor(w / 3.61); i++) {
    const a = x - w * 0.5 + 1.45 + 3.61 * i
    box(a, roof + 0.079, z, 0.965, 0.231, d * 0.543, metal)
    for (let s of [-1, 1]) cyl(a, roof + 0.211, z + s * d * 0.13, 0.371, 0.395, 0.118, black, 'trim', 12)
  }
}
function screenTower(x, z, roof, base, width) {
  const h = roof - base,
    mid = base + 0.5 * h
  const p = wallPart(x, z, 0)
  p(0, mid, 0.063, width, h, 0.297, glass, 'glass')
  for (let side of [-1, 1]) {
    p(side * (width * 0.5 - 0.842), mid, 0.061, 1.876, h + 0.116, 1.315, stone, 'aggregate')
    p(side * (width * 0.5 - 1.764), mid, 0.568, 0.16, h + 0.167, 0.423, white, 'aggregate')
  }
  const span = width - 3.72
  for (let i = 0; i <= 4; i++) {
    p(span * (i / 4 - 0.5), mid, 0.276, 0.118, h, 0.179, tin)
    p(span * (i / 4 - 0.5), mid + 0.38, 1.087, 0.064, h - 0.77, 0.083, metal)
  }
  for (let y = base + 0.45; y < roof; y += 3.59) {
    p(0, y, 0.496, span, 0.192, 0.838, black)
    p(0, y, 0.993, span + 0.559, 0.084, 0.915, ash)
    for (let i = -2; i <= 2; i++) p(span * i * 0.25, y - 0.088, 0.741, 0.064, 0.228, 1.191, metal)
  }
  const n = Math.floor((h - 0.767) / 0.192)
  for (let i = 0; i <= n; i++)
    p(0, base + 0.7 + i * 0.192, 0.986, span - 0.13, 0.084, 0.187, bronze, 'plain', 0.325)
  p(0, roof + 0.204, 1.094, width - 1.302, 0.247, 4.623, metal)
  p(0, roof + 0.055, 1.118, width - 1.417, 0.108, 4.414, 0x965f34, 'cedar')
  p(0, roof + 0.344, 1.11, width - 1.139, 0.061, 4.693, tin)
}
function tascOne() {
  structure(155.02, 198.1, 188.167, 199.213, 1.429, 3, 'nw', one)
  structure(160.54, 198.585, 198.873, 204.214, 1.43, 3, 'W', one)
  structure(157.175, 198.609, 203.947, 213.799, 0.887, 3, 'sw', one)
  structure(155.196, 157.748, 204.04, 207.496, 0.939, 3, 'W', one)
  structure(198, 207.8, 185.33, 212.727, 3.309, 3, 'N', one)
  structure(207.68, 244.131, 185.836, 210.97, 1.39, 3, 'ns', one)
  structure(244.069, 253.6, 182.507, 210.376, 3.266, 3, 'N', one)
  structure(253.43, 284.58, 183.21, 208.625, 1.403, 3, 'nse', one)
  structure(284.368, 287.625, 193.834, 208.704, 1.404, 3, 'E', one)
  structure(287.286, 289.253, 198.897, 202.509, 1.593, 3, 'e', one)
  // Service towers and the three volumes on the centre line of the roof.
  for (let [x, z, w, d, t, b] of [
    [181.286, 201.13, 21.704, 5.976, 4.56, 1.07],
    [225.722, 195.637, 27.513, 6.791, 4.471, 1.38],
    [271.83, 194.83, 19.77, 5.912, 4.38, 1.39],
  ])
    plantRoom(x, z, w, d, t, b)
  for (let x of [161.438, 193.056, 212.045, 239.053, 256.41, 282.04])
    roofVent(x, 1.334, x < 201 ? 192.387 : 187.536, 3.79, 2.466)
  roofLight(203.142, 3.28, 198.02, 4.648, 14.861)
  roofLight(248.988, 3.235, 196.31, 4.542, 17.093)
  screenTower(203.041, 212.691, 3.318, -8.37, 9.526)
  screenTower(248.835, 210.376, 3.292, -8.299, 9.373)
  // Door at the west end of the lower corridor and south tower door.
  slab(158.078, -11.225, 201.685, 5.218, 4.69, ash, 'tile', 0.43)
  box(157.992, -7.667, 201.723, 5.374, 0.218, 4.933, white, 'aggregate')
  box(157.623, -7.805, 201.702, 4.603, 0.095, 4.681, bronze, 'cedar')
  entry('TASC1-7000', 'TASC 1', 160.239, -11.225, 201.74, -PI / 2, 1)
  const y = -11.884
  slab(203.018, y, 214.218, 9.29, 3.675, ash, 'tile', 0.537)
  ramp(203.063, 218.372, 4.268, 4.732, y, -12.814)
  box(203.034, y + 3.706, 214.082, 7.416, 0.278, 4.31, metal)
  box(203.034, y + 3.538, 214.082, 7.291, 0.094, 4.16, 0x925d38, 'cedar')
  for (let s of [-1, 1]) {
    wall(203.025 + 3.216 * s, y + 1.627, 213.592, 0.482, 4.028, 2.374, stone, 'aggregate')
    box(203.025 + 3.219 * s, y + 3.597, 214.83, 0.143, 0.219, 2.914, metal)
  }
  entry('TASC1-7000', 'TASC 1', 202.99, y, 212.738, 0, 2)
  for (let [x, z, w] of [
    [193.084, 215.793, 10.072],
    [215.396, 213.33, 13.013],
    [251.362, 213.068, 9.528],
  ]) {
    hedge(x, z, w, 2.417, 1.173, terrain(x, z) - 0.089, 0x485f37)
  }
  for (let [x, z] of [
    [181.474, 218.238],
    [191.537, 219.338],
    [212.71, 216.84],
    [232.821, 215.52],
    [247.246, 215.767],
    [256.83, 214.332],
    [270.036, 213.35],
  ]) {
    deciduous(
      x,
      terrain(x, z) - 0.11,
      z,
      rand(6.273, 9.661),
      rand(0, 1) < 0.4 ? 0xa94920 : 0x9c8629,
      true,
    )
  }
  lamp(206.931, -12.345, 217.96, 3.881)
  slab(217.804, -9.155, 184.482, 8.27, 4.118, ash, 'tile', 0.388)
  racks(225.853, terrain(225.853, 182.343), 182.343, PI, 4, 2)
}

// The two banks meet at the south-west corner. The horizontal shades
// project well in front of the windows and turn around the corner.
function glassCorner(x, z, a, w, bottom, top) {
  const p = wallPart(x, z, a),
    h = top - bottom,
    y = (top + bottom) * 0.5
  p(0, y, 0.058, w, h, 0.274, glass, 'glass')
  for (let i = 0; i <= 6; i++) {
    p((i / 6 - 0.5) * w, y, 0.222, 0.083, h, 0.166, metal)
    if (i % 2 === 0) p((i / 6 - 0.5) * w, y, 0.839, 0.094, h + 0.143, 0.093, white)
  }
  for (let y = bottom + 0.44; y < top; y += 1.118) {
    p(0, y, 0.633, w + 0.537, 0.124, 1.146, white)
    p(0, y - 0.009, 1.175, w + 0.614, 0.154, 0.075, ash)
    for (let i of [-1, 1]) p(i * w * 0.42, y - 0.127, 0.556, 0.087, 0.152, 0.761, metal, 'trim', 0.182)
  }
  for (let y = bottom; y <= top; y += 3.413) p(0, y, 0.234, w, 0.419, 0.191, tin)
}
function entryTwo() {
  const y = -14.336
  slab(3.207, y, 215.981, 7.662, 8.353, ash, 'tile', 0.474)
  ramp(2.279, 222.151, 4.931, 4.142, y, -14.959)
  wall(3.132, y + 3.578, 210.46, 5.668, 7.434, 4.311, ash, 'aggregate')
  box(3.138, y + 7.323, 210.743, 6.089, 0.209, 4.654, white, 'aggregate')
  for (let q of [-1, 1]) {
    wall(3.13 + q * 2.667, y + 2.174, 214.159, 0.436, 4.628, 3.643, white, 'aggregate')
    wall(3.136 + q * 2.665, y + 2.148, 216.015, 0.473, 4.655, 0.568, white, 'aggregate')
    box(3.142 + q * 2.668, y + 4.491, 214.623, 0.562, 0.578, 4.22, ash, 'aggregate')
    box(3.155 + q * 1.542, y + 5.88, 212.667, 1.067, 2.059, 0.154, glass, 'glass')
    box(3.151 + q * 1.542, y + 5.883, 212.766, 1.01, 0.054, 0.098, tin)
    box(3.151 + q * 1.542, y + 4.811, 212.769, 1.211, 0.081, 0.267, white)
    for (let x of [-0.54, 0.54]) box(3.151 + q * 1.542 + x, y + 5.88, 212.76, 0.071, 2.117, 0.076, metal)
  }
  box(3.142, y + 4.417, 216.187, 5.858, 0.824, 0.784, white, 'aggregate')
  sign(
    'Technology and Science Complex 2',
    3.142,
    y + 4.41,
    216.606,
    5.362,
    0.505,
    0,
    '#dcd9d0',
    '#243039',
    'bold',
    false,
  )
  box(3.151, y + 3.774, 214.052, 5.367, 0.108, 3.736, 0x8b9e9f, 'skylight')
  for (let q = -2; q <= 2; q++) box(3.15 + q * 1.067, y + 3.697, 214.017, 0.076, 0.169, 3.907, metal)
  entry('TASC2-6000', 'TASC 2', 3.15, y, 212.758, 0, 2)
  // The western walk is paved to a row of planting beds.
  slab(-2.465, y - 0.032, 212.582, 5.461, 6.753, ash, 'tile', 0.519)
  slab(-7.836, y - 0.079, 214.269, 5.425, 3.134, ash, 'tile', 0.469)
  bench(-3.491, y - 0.031, 215.06, PI, 2.722, true)
  bin(-1.541, y - 0.019, 214.935)
  lamp(-0.214, y, 218.321, 3.762)
  for (let [x, z] of [
    [-5.69, 211.46],
    [-2.941, 218.516],
    [7.894, 222.362],
    [14.25, 235.405],
    [26.287, 235.246],
    [39.72, 235.433],
  ]) {
    const h = terrain(x, z)
    deciduous(x, h - 0.136, z, rand(4.471, 6.277), rand(0, 1) < 0.36 ? 0xbd662c : 0xbda144, true)
    for (let i = 0; i < 6; i++) {
      const u = x + rand(-1.49, 1.797),
        v = z + rand(-1.258, 0.826)
      if ((u > 0.003 && u < 6.029) || (u < -4.61 && v > 212.5)) continue
      const r = rand(0.334, 0.621)
      cyl(
        u,
        terrain(u, v) + 0.069,
        v,
        r * 0.696,
        r,
        rand(0.413, 0.844),
        i % 2 ? 0xa69985 : 0x928d7e,
        'aggregate',
        6,
        rand(0, PI),
        0.117,
      )
    }
  }
}
function tascTwo() {
  structure(-3.82, 8.189, 194.338, 208.723, -1.173, 4, 'nws', two)
  structure(8.107, 55.588, 195.361, 219.846, -1.186, 4, 'n', two)
  structure(5.991, 12.956, 208.395, 219.992, -1.167, 4, '', two)
  structure(7.456, 56.836, 219.567, 231.842, -5.369, 3, 'swe', two)
  structure(11.966, 51.213, 230.847, 233.017, -5.351, 3, 's', two)
  structure(55.336, 67.092, 180.667, 226.297, 2.913, 5, 'nse', two)
  structure(46.38, 56.388, 195.862, 219.851, 2.22, 5, 'nw', two)
  structure(67.013, 116.731, 179.474, 208.036, -1.234, 3, 'ns', two)
  structure(71.313, 109.445, 207.583, 209.335, -1.219, 3, 's', two)
  structure(116.672, 141.812, 180.704, 208.044, 1.972, 4, 'nes', two)
  structure(116.741, 122.338, 207.696, 213.277, 1.97, 4, 'swe', two)
  // Square return tower at the head of the pedestrian path.
  glassCorner(5.971, 214.643, -PI / 2, 10.449, -9.456, -1.397)
  glassCorner(10.811, 219.969, 0, 9.672, -9.456, -1.394)
  box(10.814, -1.111, 214.702, 13.782, 0.338, 14.831, white, 'aggregate')
  box(10.874, -1.324, 214.753, 13.541, 0.127, 14.473, 0x8b8b80, 'soffit')
  for (let x of [18.662, 25.343, 32.024, 38.705, 45.386, 52.067]) {
    const p = wallPart(x, 219.902, 0)
    for (let y of [-5.216, -1.821]) {
      p(0, y - 1.37, 0.019, 4.737, 2.622, 0.158, glass, 'glass')
      for (let i = -2; i <= 2; i++) p(i * 1.169, y - 1.375, 0.116, 0.087, 2.758, 0.195, ash)
      for (let i = 0; i < 3; i++) p(0, y - 0.637 - i * 0.884, 0.373, 4.817, 0.129, 0.729, white)
    }
    p(3.241, -3.297, 0.02, 1.577, 4.253, 0.49, ash, 'aggregate')
  }
  plantRoom(30.229, 207.336, 10.319, 7.396, 2.915, -1.235)
  plantRoom(89.707, 193.761, 23.74, 7.741, -0.294, -1.253)
  plantRoom(125.693, 194.862, 11.03, 8.183, 2.733, 1.946)
  roofLight(60.963, 2.906, 201.97, 4.523, 32.197)
  for (let x of [18.084, 40.765, 77.259, 97.236, 108.287, 132.908]) {
    roofVent(x, x > 115 ? 1.942 : -1.222, x < 51 ? 200.07 : 185.196, 3.226, 2.369)
  }
  for (let x of [14.771, 28.23, 42.697]) roofLight(x, -5.423, 226.413, 5.241, 2.562)
  slab(108.219, -10.705, 177.926, 8.266, 4.363, ash, 'tile', 0.399)
  entryTwo()
}

// The stair head is level, but the sidewalk beside it falls to the south.
// Blend the last rows of paving into the grade along the road.
function eastLanding(top, y) {
  const start = 296,
    north = 192.93,
    depth = 5.302
  const z = north + depth / 2
  slab((top + start) / 2, y, z, start - top, depth, ash, 'tile', 0.72)
  // The kerb runs southwest, parallel to Science Road.
  const kerb = (v) => 299.29 - (v - north) * (2.6 / 10.9)
  const width = kerb(north) - start
  const height = (u, v) => {
    const end = kerb(v)
    if (u > end + 0.001) return -Infinity
    const grade = mix(y, terrain(end, v) + 0.015, (u - start) / (end - start))
    return Math.max(grade, terrain(u, v) + 0.015)
  }
  walkSurface(start + width / 2, z, width, depth, height)
  const points = [],
    faces = []
  const columns = 8,
    rows = 16
  for (let j = 0; j <= rows; j++) {
    const v = north + (j * depth) / rows
    for (let i = 0; i <= columns; i++) {
      const u = mix(start, kerb(v), i / columns)
      const k = points.length / 3
      points.push(u, height(u, v), v)
      if (!i || !j) continue
      const above = k - columns - 1
      faces.push(above - 1, k - 1, above, above, k - 1, k)
    }
  }
  // Close the exposed edges above the grass.
  for (const v of [north, north + depth]) {
    const k = points.length / 3
    for (const u of [start, kerb(v)]) {
      const h = height(u, v)
      points.push(u, h, v, u, h - 0.36, v)
    }
    faces.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  surfaceMesh(points, faces, ash, 'tile')
}

// Science Road runs above the east doors. The stairs climb to the
// sidewalk while the driveway continues south at the lower level.
function eastCourt() {
  const court = -11.835,
    sidewalk = -10.43,
    foot = 292.14,
    top = 294.7,
    z = 195.71
  const railStart = 292.5
  const railBase = (x) => court + ((sidewalk - court) * (x - foot)) / (top - foot)
  slab((284.55 + foot) / 2, court, 195.71, foot - 284.55, 5.032, ash, 'tile', 0.618)
  slab(290.793, court, 200.805, 3.374, 5.158, ash, 'aggregate', 0.31)
  eastLanding(top, sidewalk)
  stair((foot + top) / 2, z, court, sidewalk, top - foot, 5.032, 'x', 9, ash, 'aggregate')
  for (const side of [-1, 1]) {
    const edge = z + side * 2.411
    // Start the rails in line with the cheek wall, clear of the turn
    // into the driveway. Seat the posts in the treads below the rail.
    handrail([railStart, railBase(railStart) + 1.014, edge], [top, sidewalk + 1.014, edge], 0.036, metal)
    for (let i = 0; i < 4; i++) {
      const x = mix(railStart, top, i / 3)
      cyl(x, railBase(x) + 0.504, edge, 0.034, 0.034, 1.024, metal)
    }
  }
  wall(290.521, -11.183, 192.932, 11.318, 2.11, 0.476, stone, 'aggregate')
  hedge(290.336, 192.414, 11.628, 1.394, 1.275, -10.265, 0x546338)
  wall(294.57, -11.283, 198.433, 4.14, 1.866, 0.355, stone, 'aggregate')
  hedge(294.58, 199.212, 3.55, 1.251, 1.142, -11.41, 0x637440)
  const door = entry('TASC1-7000', 'TASC 1  /  7000', 287.96, court, 195.44, PI / 2, 1)
  door.landing = [283.83, 196.45, PI / 2]
  door.guideName = 'TASC 1 east'
  door.foyer = { x: 285.53, z: 196.64, label: 'East steps' }
  door.subtitle = 'East court · Technology and Science Complex 1'
}

// The east end of the TASC 2 corridor projects towards the curved
// walk between the buildings. Its glass roof sits below the sunshades.
function eastVestibule() {
  const y = -9.77,
    z = 191.39
  const door = entry('TASC2-7000', 'TASC 2  /  7000', 143.63, y, z, PI / 2, 1)
  door.landing = [139.96, 192.29, PI / 2]
  door.guideName = 'TASC 2 east'
  door.foyer = { x: 141.73, z: 192.3, label: 'East walk' }
  door.subtitle = 'East walk · Technology and Science Complex 2'

  slab(142.835, y, z, 2.495, 4.99, ash, 'tile', 0.39)
  wall(142.57, y + 1.818, z, 1.61, 3.654, 4.61, glass, 'glass')
  for (const side of [-1, 1]) {
    const end = z + side * 2.362
    wall(143.56, y + 1.72, z + side * 1.774, 0.135, 3.48, 1.19, glass, 'glass')
    wall(142.7, y + 1.72, end, 1.886, 3.48, 0.149, glass, 'glass')
    for (const x of [142.642, 143.624]) {
      box(x, y + 1.731, end, 0.144, 3.556, 0.179, metal)
    }
    for (const h of [0.16, 2.327, 3.491]) {
      box(143.62, y + h, z + side * 1.752, 0.164, 0.123, 1.242, metal)
      box(142.706, y + h, end, 1.937, 0.125, 0.189, metal)
    }
  }
  box(142.904, y + 3.672, z, 2.76, 0.099, 5.133, 0x829a9d, 'skylight')
  for (const x of [141.931, 143.01, 144.244])
    box(x, y + 3.689, z, 0.109, 0.176, 5.247, white)
  for (let i = -2; i <= 2; i++)
    box(142.904, y + 3.683, z + i * 1.272, 2.754, 0.153, 0.103, white)
}

// The glass roof marks the lower south entrance. The approach from
// the east curves around the stair, keeping both routes open.
function southCourt() {
  const court = -14.56,
    middle = -15.18,
    sidewalk = -15.745
  slab(61.19, court, 230.145, 8.956, 7.57, ash, 'tile', 0.357)
  slab(59.728, court, 234.845, 11.88, 1.83, ash, 'tile', 0.395)
  stairway(57.37, 235.76, 237.36, court, middle, 6.67, { count: 4 })
  slab(56.048, middle, 238.22, 9.314, 1.72, ash, 'tile', 0.74)
  stairway(55.73, 239.08, 240.68, middle, sidewalk, 8.54, { count: 4 })
  slab(55.694, sidewalk, 242.34, 8.668, 3.32, ash, 'tile', 0.31)
  // Folded metal fascia and two skylights between the concrete walls.
  const roof = court + 3.59
  for (const x of [57.115, 64.823]) {
    for (const z of [226.98, 232.337]) wall(x, court + 1.794, z, 0.293, 3.61, 0.353, white, 'aggregate')
    box(x, roof - 0.11, 229.742, 0.342, 0.444, 6.811, white, 'aggregate')
  }
  for (const z of [226.775, 229.688, 232.767])
    box(60.962, roof - 0.04, z, 7.828, 0.274, 0.695, white, 'aggregate')
  for (const z of [228.231, 231.184]) {
    box(60.967, roof, z, 7.583, 0.086, 2.46, 0x9fbcbd, 'skylight')
    for (let i = -3; i <= 3; i++) box(60.967 + i * 0.944, roof - 0.027, z, 0.084, 0.157, 2.506, tin)
  }
  const door = entry('TASC2-6000', 'TASC 2  /  6000', 63.18, court, 226.901, 0, 1)
  door.landing = [60.58, 221.45, 0]
  door.guideName = 'TASC 2 south'
  door.foyer = { x: 60.58, z: 223.3, label: 'South walk' }
  door.subtitle = 'South walk · Technology and Science Complex 2'
}

export function technology() {
  seedFor('Technology and Science Complex')
  tascOne()
  tascTwo()
  eastCourt()
  southCourt()
  eastVestibule()
}
