import * as T from 'three'
import { PI, box, shape, wall, slab, beam, spot, cyl, sign } from './kit.js'
import { block, floor } from './space.js'
import { parked } from './vehicles.js'
import { fixture } from './lamps.js'

// The two short elevations have six full bays below the overhanging
// seventh floor. The mall columns repeat the same 4 ft 6 in module.
const cx = -175.173,
  cz = -37.626,
  unit = 1.3716,
  long = 38 * unit,
  short = 12 * unit
const concrete = 0xbab5a8,
  edge = 0xddd9cc,
  stone = 0xa9a394,
  weathered = 0x938e83
const frame = 0x353839,
  alloy = 0xa3a4a1,
  dark = 0x313339,
  glass = 0x516474

// Formwork with straight hips. Each slope is planar across its full width.
// x and z define the span of the eave in metres at the bottom of the cap.
function hip(x, y, z, w, h, d, dx, dz, colour, material = 'aggregate', yaw = 0) {
  const g = new T.BoxGeometry(1, 1, 1)
  const attr = g.attributes.position
  for (let j = 0; j < attr.count; j++) {
    if (attr.getY(j) < 0) continue
    attr.setX(j, attr.getX(j) * (1 - (2 * dx) / w))
    attr.setZ(j, attr.getZ(j) * (1 - (2 * dz) / d))
  }
  g.computeVertexNormals()
  shape(g, x, y + h * 0.5, z, w, h, d, colour, material, yaw)
}

function elevation(angle, n, offset, mall = false) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const pt = (u, v) => [cx + c * u + s * (v + offset), cz - s * u + c * (v + offset)]
  const put = (u, y, v, w, h, d, col = concrete, mat = 'aggregate', pitch = 0) => {
    const [x, z] = pt(u, v)
    box(x, y, z, w, h, d, col, mat, angle, pitch)
  }
  const width = n * unit
  // Services at grade and the continuous lip below the first reading floor.
  put(0, -13.433, -0.14, width + 0.61, 7.412, 0.602, 0x898578)
  const [lipX, lipZ] = pt(0, 0.444)
  wall(lipX, -9.62, lipZ, width + 1.47, 0.71, 1.157, stone, 'aggregate', angle)
  put(0, -9.249, 0.452, width + 1.48, 0.067, 1.21, edge)
  if (!mall) {
    for (let j = 0; j < Math.floor(n / 8); j++) {
      const u = (j + 0.5) * unit * 8 - width / 2
      if (j % 3 === 0 || j === 1 || j === 5 || j === 8 || n < 32) {
        put(u, -11.318, 0.2, 4.66, 0.543, 0.134, frame, 'plain')
        for (let k = -2; k <= 2; k++)
          put(u, -11.313 + 0.094 * k, 0.277, 4.61, 0.048, 0.06, 0x737471, 'plain')
      } else {
        put(u, -12.351, 0.236, 2.683, 2.869, 0.175, 0x504e49, 'plain')
        for (const k of [-1, 1]) {
          put(u + k * 0.621, -12.387, 0.349, 1.194, 2.578, 0.088, 0x737575, 'plain')
          put(u + k * 0.621, -13.515, 0.398, 1.194, 0.267, 0.021, alloy, 'plain')
          put(u + k * 0.252, -12.226, 0.403, 0.264, 0.677, 0.023, dark, 'plain')
          put(u + k * 0.252, -12.226, 0.422, 0.195, 0.61, 0.023, 0x6a777b, 'doorGlass')
          put(u + k * 0.135, -12.734, 0.469, 0.04, 0.328, 0.119, alloy, 'trim')
        }
        put(u, -10.708, 0.54, 3.23, 0.145, 1.34, stone)
        put(u, -10.819, 0.872, 0.832, 0.127, 0.252, 0xffdfb9, 'lit')
        put(u + 1.735, -12.278, 0.221, 0.327, 0.501, 0.327, frame, 'plain')
        put(u + 1.735, -12.269, 0.389, 0.29, 0.442, 0.043, 0xaaa8a2, 'plain')
      }
    }
  }
  // Bands of windows behind the full-height blade walls. At the terrace
  // the fins stop at the lintel so the entrance remains open to the mall.
  for (let j = 0; j < 3; j++) {
    const y = -9.269 + j * 3.831
    put(0, y + 1.589, 0.089, width, 3.227, 0.279, glass, 'glass')
    put(0, y + 3.428, 0.231, width + 0.45, 0.819, 0.501, edge)
    put(0, y + 0.129, 0.237, width, 0.119, 0.502, weathered)
    put(0, y + 2.288, 0.263, width, 0.083, 0.092, frame, 'plain')
    put(0, y + 3.009, 0.292, width, 0.101, 0.189, dark, 'plain')
    put(0, y + 0.475, 0.3, width, 0.591, 0.282, 0xaaa596)
  }
  for (let i = 0; i <= n; i++) {
    const u = (i - n * 0.5) * unit
    const large = i % 4 === 0,
      end = i === 0 || i === n
    const cap = large ? 0.341 : 0.138
    const notch = mall && Math.abs(u) < 45.79
    const low = notch ? -2.93 : -9.399
    const high = large ? 2.597 : 1.908
    const [finX, finZ] = pt(u, 0.949)
    wall(
      finX,
      (low + high) * 0.5,
      finZ,
      cap,
      high - low,
      1.978,
      end ? stone : concrete,
      'aggregate',
      angle,
    )
    put(u, (low + high) * 0.5, 1.947, cap + 0.006, high - low, 0.041, 0xc2bcb1, 'plain')
    put(u, -3.584, 0.281, 0.074, 10.818, 0.152, frame, 'plain')
    for (let k of [0, 1, 2]) {
      const y = -8.921 + 3.831 * k
      if (low > y || large) continue
      put(u, y, 1.202, 0.193, 0.419, 1.368, edge, 'aggregate', -0.218)
    }
    if (!notch && !end && i % 2 === 1) {
      put(u, -0.043, 1.768, 0.219, 1.056, 0.406, stone)
      put(u, -0.472, 1.885, 0.242, 0.299, 0.481, stone, 'aggregate', -0.531)
    }
    if (!large) continue
    // Solid square spandrels project beyond the continuous fifth floor.
    put(u, 3.701, 1.671, unit * 2.021, 2.534, 2.147, concrete)
    put(u, 3.721, 2.755, unit * 2, 0.068, 0.038, stone)
    put(u, 3.021, 2.754, unit * 2, 0.027, 0.025, 0x999282)
    put(u, 3.692, 2.773, 0.016, 2.451, 0.028, stone)
    put(u, 2.17, 1.601, unit * 1.721, 0.29, 1.859, 0x8e897d, 'aggregate', -0.142)
    put(u, 2.265, 1.943, unit * 1.895, 0.587, 1.634, stone, 'aggregate', 0.291)
  }
  put(0, 3.795, 0.189, width + 1.63, 3.028, 1.43, stone)
  put(0, 5.758, 0.712, width + 1.916, 1.154, 1.503, concrete)
  put(0, 6.497, 1.965, width + 4.99, 1.522, 1.827, 0x918d85, 'aggregate', -0.793)
  put(0, 7.07, 2.257, width + 5.384, 0.436, 1.032, 0x77766f)
  // Tall upper windows divided in thirds. The inclined head meets the
  // roof apron, leaving a triangular reveal at every projecting fin.
  put(0, 9.536, 0.905, width + 3.8, 5.012, 0.533, glass, 'glass')
  put(0, 7.352, 1.45, width + 3.94, 0.191, 0.629, 0x686961, 'plain')
  put(0, 10.852, 1.292, width + 3.94, 0.135, 0.274, frame, 'plain')
  const pitch = unit * 2
  for (let j = 0; j <= n / 2; j++) {
    const u = (j - n / 4) * pitch
    put(u, 9.088, 2.053, 0.338, 3.768, 1.798, 0xa9a296)
    put(u, 9.1, 2.967, 0.347, 3.772, 0.062, concrete)
    put(u, 11.908, 2.025, 0.355, 2.93, 0.328, stone, 'aggregate', -0.654)
    put(u, 10.876, 2.019, pitch + 0.046, 0.209, 1.879, 0x8b867b)
    put(u, 10.907, 2.959, pitch + 0.041, 0.068, 0.043, 0xb3aea4, 'plain')
    put(u, 12.879, 1.377, 0.334, 0.424, 0.401, concrete)
    if (j === n / 2) continue
    for (const q of [1, 2]) put(u + (q * pitch) / 3, 9.62, 1.178, 0.059, 4.758, 0.085, frame, 'plain')
    put(u + unit, 12.311, 1.453, 0.583, 0.103, 0.665, dark, 'plain')
    put(u + unit, 12.816, 1.558, 0.082, 0.657, 0.092, 0x686966, 'plain')
  }
  for (const k of [-1, 1]) {
    // Inset louvres and clear wrap-around glazing mark the corner service cores.
    const u = k * (width * 0.5 + 1.277)
    put(u, 6.944, 1.463, 2.84, 1.82, 2.906, concrete)
    put(u, 8.918, 2.413, 2.683, 2.524, 0.642, 0x464643, 'plain')
    for (let j = 0; j < 22; j++)
      put(u, 7.714 + j * 0.113, 2.785, 2.666, 0.052, 0.113, 0x797b78, 'plain', -0.326)
    put(u, 10.182, 2.325, 2.768, 0.178, 1.229, weathered)
    put(u, 11.239, 2.625, 2.724, 2.021, 0.201, 0x52687c, 'glass')
    for (let j = -1; j <= 1; j++) put(u + j * 0.902, 11.236, 2.761, 0.076, 2.067, 0.071, frame, 'plain')
    put(u, 12.151, 2.777, 2.733, 0.132, 0.161, 0x514e4a, 'plain')
  }
}

function rooftop() {
  // Raised mechanical enclosures. Main deck at 13.5 and high ridges
  // close to 18.9 metres in the city surface raster.
  const w = long * 2 + 5.64,
    d = short * 2 + 5.65
  hip(cx, 11.986, cz, w, 1.506, d, 2.074, 2.088, 0xaba799)
  box(cx, 13.518, cz, w - 3.971, 0.146, d - 4.008, 0xb9b6a6, 'aggregate')
  box(cx, 13.568, cz, w - 4.503, 0.068, d - 4.571, 0x898375, 'granite')
  for (const q of [-1, 1]) {
    const x = cx + q * 17.557,
      z = -38.211
    hip(x, 13.591, z, 12.188, 5.22, 16.197, 3.342, 3.296, 0xd1cfc5)
    box(x, 18.859, z, 5.606, 0.136, 9.719, edge)
    box(x, 18.928, z, 5.242, 0.043, 9.15, dark, 'plain')
    for (let j = 0; j < 2; j++) {
      const uz = z - 2.331 + j * 4.427
      cyl(x, 19.122, uz, 1.776, 1.842, 0.422, 0x989991, 'plain', 20)
      cyl(x, 19.37, uz, 1.567, 1.599, 0.111, 0x3e3c3b, 'plain', 20)
      cyl(x, 19.411, uz, 0.422, 0.51, 0.115, alloy, 'plain', 12)
      for (let k = 0; k < 4; k++) box(x, 19.467, uz, 3.24, 0.068, 0.046, alloy, 'plain', (k * PI) / 4)
    }
    const side = cx + q * 27.871
    hip(side, 13.59, -40.715, 6.43, q === 1 ? 1.793 : 2.138, 19.634, 1.814, 1.535, edge)
    box(side, q === 1 ? 15.418 : 15.746, -40.715, 2.902, 0.184, 16.792, 0x8e8c86)
    for (const m of [-1, 1]) {
      box(side, 14.735, -40.715 + m * 4.965, 2.92, 1.606, 5.431, stone)
      box(side, 15.685, -40.715 + m * 4.965, 3.015, 0.193, 5.5, 0xd4d4cc, 'plain')
      for (let j = -4; j <= 4; j++)
        box(side, 15.791, -40.715 + m * 4.965 + j * 0.548, 2.842, 0.047, 0.031, alloy, 'plain')
    }
    if (q < 0) hip(side, 15.73, -36.961, 3.056, 1.775, 7.013, 0.402, 0.9, 0xb5b3ac)
    for (let i = -17; i <= 17; i++) {
      const x = cx + i * 2 * unit
      box(x, 12.779, cz + q * 17.536, 0.619, 0.669, 1.103, 0x8a857e, 'aggregate', 0, -q * 0.72)
      box(x, 13.034, cz + q * 17.753, 0.486, 0.104, 0.838, 0x484744, 'plain', 0, -q * 0.72)
    }
    for (let i = -5; i <= 5; i++) {
      box(
        cx + q * 53.334,
        12.851,
        cz + i * unit * 2,
        1.12,
        0.601,
        0.683,
        0xa19c92,
        'aggregate',
        0,
        0,
        q * 0.656,
      )
    }
  }
  hip(cx, 13.512, -42.419, 6.272, 1.796, 16.721, 1.214, 1.389, edge)
  box(cx, 15.324, -42.419, 3.691, 0.105, 14, 0x75756a)
  for (let j of [-1, 1]) {
    box(cx + 4.53 + j * 1.82, 14.151, -32.094, 0.966, 1.246, 8.357, 0xb5b3a9, 'plain')
    box(cx - 38.524, 14.262, -39 + j * 4.439, 2.272, 1.421, 3.761, 0x817d75)
    box(cx - 38.524, 14.981, -39 + j * 4.439, 2.317, 0.116, 3.901, edge)
  }
  box(cx + 4.06, 14.257, -35.39, 6.269, 1.237, 1.337, 0xc4c1b9)
  for (let q of [-1, 1]) {
    const x = cx + q * 23.457
    cyl(x, 18.888, -38.115, 0.039, 0.083, 10.771, alloy, 'plain', 7)
    for (let y of [20.267, 20.611, 21.624, 22.598])
      box(x, y, -38.115, 0.04, 0.038, 1.474, alloy, 'plain')
    for (let k of [-1, 1]) beam([x, 22.395, -38.115], [x, 13.572, -38.115 + k * 4.37], 0.009, 0xb5b7b9)
  }
}

function entrance(entrances) {
  const ground = -5.08,
    z = -15.301
  const ink = 0x303237,
    reverse = 0x282a2c,
    anodized = 0xb5b5b3
  function at(x, y, d, w, h, depth, col, material = 'plain') {
    box(cx + x, ground + y, z + d, w, h, depth, col, material)
  }
  // Glazing behind the colonnade, including the deep mullion at each
  // pair of bays. At the ends this turns the corner toward the upper walk.
  at(0, 2.02, -4.428, 104.246, 4.21, 0.331, glass, 'glass')
  for (let i = -38; i <= 38; i++) {
    const u = i * unit
    if (Math.abs(i) < 3) continue
    at(u, 1.934, -4.235, 0.069, 3.956, 0.172, frame)
    at(u, 0.464, -4.138, 1.37, 0.902, 0.177, edge, 'aggregate')
    at(u, 1.057, -4.067, 1.39, 0.386, 0.349, 0x777370)
    for (let t = 0; t < 5; t++) at(u, 0.931 + t * 0.065, -3.879, 1.344, 0.032, 0.066, 0x363435)
    at(u, 2.244, -4.125, 1.43, 0.064, 0.11, frame)
    at(u, 3.267, -4.144, 1.38, 0.083, 0.111, alloy)
    if (i % 3 === 0) {
      at(u, 2.039, -4.116, 0.364, 4.116, 0.502, concrete, 'aggregate')
      at(u, 0.113, -4.074, 0.396, 0.223, 0.567, weathered)
    }
  }
  block(cx, ground + 1.951, z - 4.267, 104.179, 3.959, 0.51)
  // The canopy stops short of the upper walks at both corners.
  at(0, 4.446, -3.63, 88.02, 0.967, 5.721, concrete, 'aggregate')
  at(0, 3.899, -2.376, 86.04, 0.166, 4.689, 0x938c80, 'soffit')
  for (let j = -15; j <= 15; j++) {
    const u = j * unit * 2
    for (let k = -1; k <= 1; k += 2) {
      const v = u + k * 0.5 * unit
      at(v, 3.513, -2.617, 0.145, 0.847, 3.991, concrete, 'aggregate')
      at(v, 3.184, -3.469, 0.169, 0.136, 2.195, stone, 'aggregate')
    }
    at(u, 3.75, -3.151, 1.533, 0.059, 0.416, 0x706c67)
    if (j % 2 === 0) at(u, 3.705, -3.156, 1.426, 0.047, 0.288, 0xffe9bf, 'lit')
  }
  // The slim fascia sits on the projecting vestibule, making a very
  // shallow threshold across all three pairs of glazed entrance leaves.
  at(0, 2.787, -1.996, 8.067, 0.401, 4.455, metalCase)
  at(0, 2.79, 0.211, 8.192, 0.394, 0.125, 0xaaa9a5, 'aggregate')
  sign('W.A.C. Bennett Library', cx, ground + 2.797, z + 0.28, 4.304, 0.324, 0, null, '#192128', '600')
  wall(cx, ground + 1.342, z - 1.876, 7.99, 2.669, 3.712, glass, 'glass')
  at(0, 2.541, 0.027, 8.018, 0.105, 0.23, reverse)
  at(0, 0.061, 0.011, 8.074, 0.107, 0.225, alloy)
  for (let j = -4; j <= 4; j++) {
    const x = j * 0.987
    at(x, 1.292, 0.093, 0.082, 2.537, 0.144, ink)
    if (j === 4) continue
    const u = x + 0.493
    at(u, 1.256, 0.064, 0.905, 2.365, 0.084, 0x455662, 'glass')
    at(u, 1.198, 0.176, 0.886, 0.061, 0.052, ink)
    at(u, 0.158, 0.124, 0.899, 0.203, 0.072, 0x626563)
    if (j === -4 || j === 3) continue
    const dx = j % 2 === 0 ? 0.354 : -0.354
    at(u + dx, 1.181, 0.238, 0.038, 0.514, 0.062, anodized)
    for (const k of [-1, 1]) at(u + dx, 1.181 + k * 0.238, 0.189, 0.038, 0.042, 0.148, alloy)
    at(u, 1.086, 0.131, 0.898, 0.044, 0.031, j % 2 === 0 ? 0xa52735 : 0x756f67)
    if (j === -2 || j === 1) {
      at(u - 0.231, 1.592, 0.134, 0.198, 0.294, 0.019, 0xe0d9c3)
      at(u - 0.231, 1.683, 0.145, 0.192, 0.093, 0.016, 0xb9233b)
      for (let m = 0; m < 4; m++)
        at(u - 0.238, 1.598 - 0.037 * m, 0.146, m === 3 ? 0.076 : 0.154, 0.013, 0.018, 0x585c5e)
    }
  }
  for (let side of [-1, 1]) {
    at(side * 4.021, 1.304, -1.911, 0.114, 2.63, 4.123, glass, 'glass')
    at(side * 4.05, 2.82, -1.934, 0.142, 0.379, 4.373, 0xb3b2af)
    sign(
      'Library',
      cx + side * 4.14,
      ground + 2.796,
      z - 1.237,
      1.263,
      0.324,
      (side * PI) / 2,
      null,
      '#1c2429',
      '600',
    )
    for (let j = 0; j < 4; j++) at(side * 4.094, 1.311, -j * 1.25, 0.092, 2.577, 0.139, ink)
    block(cx + side * 4.015, ground + 1.42, z - 2, 0.162, 2.871, 4.21)
    wall(cx + side * 4.474, ground + 1.301, z - 0.436, 0.112, 2.602, 0.249, anodized, 'plain')
    at(side * 4.474, 1.026, -0.291, 0.22, 0.273, 0.073, 0x414953)
    at(side * 4.474, 1.049, -0.25, 0.161, 0.136, 0.039, 0x3f87ab)
  }
  at(0, 0.012, 0.362, 7.58, 0.022, 1.17, 0x3d4345)
  for (let j = -30; j <= 30; j++) at(j * 0.121, 0.024, 0.373, 0.014, 0.005, 1.142, 0x73797b)
  block(cx, ground + 1.43, z - 0.07, 8.165, 2.917, 0.24)
  entrances.push({
    x: cx,
    y: ground,
    z: -14.266,
    yaw: 0,
    title: 'W.A.C. Bennett Library',
    level: 'LIB-03',
  })
  fixture(cx, ground + 2.54, z + 0.33, 6.34, 0.92, false)
  // Return slot, information display, recycling bin and pull handle.
  const bx = -5.58
  at(bx, 0.733, -2.21, 1.64, 1.46, 0.773, 0x898991)
  at(bx, 1.51, -2.269, 1.726, 0.162, 0.951, 0xa9aba6)
  at(bx, 1.29, -1.807, 0.919, 0.166, 0.102, reverse)
  at(bx, 1.225, -1.717, 0.928, 0.031, 0.18, anodized)
  at(bx, 1.851, -2.568, 1.483, 0.686, 0.097, 0x403f3f)
  sign('Book return', cx + bx, ground + 1.923, z - 2.508, 1.432, 0.286, 0, '#373839')
  sign(
    'Dépôt de livres',
    cx + bx,
    ground + 1.692,
    z - 2.505,
    1.263,
    0.142,
    0,
    '#373839',
    '#d7d3cb',
    '500',
  )
  block(cx + bx, ground + 0.77, z - 2.202, 1.71, 1.535, 0.878)
  for (let i = 0; i < 2; i++) {
    const x = 5.278 + i * 0.68,
      colour = i ? 0x235290 : 0x494a49
    at(x, 0.443, -1.833, 0.597, 0.862, 0.656, colour)
    at(x, 0.936, -1.83, 0.642, 0.129, 0.693, i ? 0x457bbb : 0x747673)
    at(x, 1.008, -1.827, 0.37, 0.026, 0.356, ink)
    at(x, 0.701, -1.491, 0.304, 0.183, 0.018, 0xe0e2d8)
    block(cx + x, ground + 0.5, z - 1.843, 0.609, 1.007, 0.664)
    spot(cx + x, ground, z - 1.844, 1.19, 1.178)
  }
}
const metalCase = 0x4c5054

export function bennett(entrances) {
  wall(cx, -3.992, cz, long * 2, 23.778, short * 2, 0x736e68)
  block(cx, -0.734, cz, long * 2 + 1.11, 23.49, short * 2 + 1.23)
  box(cx, 9.841, cz, long * 2 + 1.816, 4.804, short * 2 + 1.861, glass, 'glass')
  elevation(0, 76, short, true)
  elevation(PI, 76, short)
  for (let q of [-1, 1]) elevation((q * PI) / 2, 24, long)
  rooftop()
  entrance(entrances)
  serviceCourt()
}

// The short access road off University Drive North ends in a two-row
// court. A retaining wall separates the sloping lane from the footpath.
function serviceCourt() {
  const high = -13.996,
    low = -15.209,
    grade = -13.646,
    road = 0x656463,
    paint = 0xe2daca
  slab(-154.521, high, -81.159, 26.81, 18.318, road, 'aggregate', 0.332)
  slab(-143.967, low, -56.822, 5.697, 6.404, road, 'aggregate')
  const slope = (low - high) / 12,
    angle = Math.atan(-slope)
  box(-143.967, (low + high) * 0.5 - 0.128, -66, 5.697, 0.254, 12.127, road, 'aggregate', 0, angle)
  floor(-143.967, -66, 5.697, 12, (low + high) * 0.5, 0, slope)
  for (const [a, b] of [
    [-227.7, -146.813],
    [-141.121, -122.52],
  ]) {
    const w = b - a,
      x = (a + b) / 2
    slab(x, grade, -55.736, w, 3.72, 0xaaa59c, 'tile', 1.53)
    wall(x, grade - 0.028, -57.63, w, 0.143, 0.203, edge)
    box(x, grade + 0.006, -54.557, w, 0.014, 0.119, 0x5c5853, 'plain')
    for (let i = a + 1.4; i < b - 0.46; i += 3.886) {
      box(i, -12.008, -54.286, 0.028, 3.782, 0.024, 0x6d675b, 'plain')
      if (i < b - 1.56) box(i, grade + 0.006, -57.251, 0.596, 0.016, 0.207, frame, 'trim')
    }
  }
  for (let q of [-1, 1]) {
    const x = -143.967 + q * 2.93
    slab(x + q * 0.571, grade, -64.74, 1.273, 14.27, concrete, 'tile', 1.97)
    wall(x, grade - 0.94, -64.729, 0.22, 2.13, 14.453, weathered)
    box(x, grade + 0.178, -64.74, 0.274, 0.105, 14.43, edge)
    for (let z of [-69.2, -66.4, -63.6, -60.8, -58.1, -55.2]) {
      cyl(x, grade + 0.626, z, 0.035, 0.041, 1.25, frame)
      block(x, grade + 0.656, z, 0.126, 1.26, 2.91)
    }
    for (let h of [0.51, 1.13]) box(x, grade + h, -62.24, 0.078, 0.083, 14.31, frame, 'plain')
    for (let u of [0.233, 0.512, 0.791]) {
      box(x + q * u, grade + 0.014, -69.94, 0.147, 0.027, 2.49, 0xb7a060, 'trim')
    }
  }
  // Recessed receiving door, rub strips and friction barrier.
  wall(-143.952, -12.888, -54.47, 5.311, 4.84, 0.31, frame, 'plain')
  for (let j = 0; j < 21; j++)
    box(-143.952, -14.933 + j * 0.188, -54.673, 4.721, 0.173, 0.073, 0x81837f, 'plain')
  for (let q of [-1, 1]) {
    const x = -143.962 + q * 2.623
    wall(x, -12.983, -54.8, 0.26, 4.436, 1.142, concrete)
    box(x, -14.384, -55.397, 0.338, 1.499, 0.178, frame, 'plain')
    cyl(x, low + 0.56, -56.713, 0.137, 0.148, 1.12, 0xe1ae37)
    block(x, low + 0.56, -56.713, 0.33, 1.12, 0.33)
  }
  box(-143.962, -10.406, -55.018, 5.914, 0.309, 2.39, stone)
  box(-143.962, -10.697, -55.617, 2.078, 0.075, 0.255, 0xfde1b1, 'lit')
  box(-143.962, low + 0.009, -59.26, 5.43, 0.022, 0.309, frame, 'plain')
  for (let i = 0; i <= 45; i++)
    box(-146.604 + 0.116 * i, low + 0.027, -59.26, 0.043, 0.024, 0.304, metalCase, 'trim')
  const west = -167.798,
    pitch = 2.648
  for (let q of [-1, 1]) {
    const z = -81.15 + q * 6.618
    for (let j = 0; j < 9; j++)
      box(west + j * pitch, high + 0.009, z, 0.096, 0.018, 5.231, paint, 'plain')
    for (let j = 0; j < 8; j++)
      box(west + (j + 0.5) * pitch, high + 0.059, z + q * 2.098, 1.77, 0.118, 0.187, 0xbdb8a9)
    slab(west + pitch * 4, high + 0.1415, z + q * 2.636, pitch * 8, 0.241, edge, 'stone', 0.155)
  }
  for (const [j, q, color, kind, flip] of [
    [0, -1, 0x393e42, 0, 0],
    [1, -1, 0xe3e2de, 1, 0],
    [2, -1, 0xe2dfd6, 2, 1],
    [4, -1, 0x953c35, 1, 0],
    [5, -1, 0x282933, 0, 1],
    [7, -1, 0xb9bec0, 0, 1],
    [0, 1, 0x5c6f82, 0, 0],
    [1, 1, 0x27282c, 1, 1],
    [2, 1, 0xa8a19b, 1, 1],
    [3, 1, 0x354657, 0, 0],
    [5, 1, 0xa4b2c0, 0, 0],
  ]) {
    const x = west + (j + 0.5) * pitch
    parked(
      x,
      high,
      -81.144 + q * (kind === 2 ? 6.176 : 6.416),
      (flip ? PI : 0) + 0.024 * Math.sin(21 * j + q),
      color,
      kind,
    )
  }
  for (let j = 0; j < 7; j++) {
    box(west + 7 * pitch, high + 0.008, -76.925 + 0.778 * j, 2.545, 0.021, 0.102, paint, 'plain', 0.446)
  }
  for (const [x, z] of [
    [-140.463, -86.758],
    [-168.482, -78.938],
  ]) {
    const y = high - 0.114
    cyl(x, y + 2.86, z, 0.078, 0.114, 6.77, frame)
    cyl(x, y + 0.161, z, 0.211, 0.251, 1.414, weathered)
    box(x, y + 6.236, z, 0.321, 0.148, 1.384, frame, 'plain')
    box(x, y + 6.156, z, 0.306, 0.044, 1.294, 0xffdfb5, 'lit')
    block(x, y + 1.53, z, 0.404, 4.31, 0.413)
  }
}
