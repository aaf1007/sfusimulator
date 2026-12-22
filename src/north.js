// Robert C. Brown Hall and the Education Building step down towards
// University Drive. Each wing is referenced to a roof datum in metres.
// Much of the exposed roof of one range is a terrace of the next.
import { PI, box, wall, slab, cyl, beam, sign, spot, stair } from './kit.js'
import { block, terrain, railBarrier } from './space.js'
import { deciduous, bench, bin, flowers, lamp } from './garden.js'
import { entry } from './mall.js'
import { gardenWater } from './garden-water.js'
import { racks } from './street.js'

const cream = 0xc9c0ae,
  cast = 0xb4ad9f,
  edge = 0xd8d2bd,
  shade = 0x897f73
const stone = 0xb2aba1,
  black = 0x333737,
  steel = 0x717578,
  metal = 0x9d9e99,
  ash = 0x4e5154
const dark = 0x65635c,
  gravel = 0xa5a092
const pitch = 3.486
function wing(left, right, back, front, top, count = 2, finish = 'concrete', faces = 'nesw') {
  const x = (left + right) / 2,
    z = (back + front) / 2,
    w = right - left,
    d = front - back
  const modern = finish === 'panel',
    sub = finish === 'low'
  const low = top - count * pitch,
    fascia = modern ? ash : sub ? 0x9e968b : cast
  const m = modern ? 'plain' : 'aggregate'
  const reveal = modern ? 0.118 : 0.249
  const inset = sub ? 0.407 : 0.608
  // Set the bottom storey back under the floor slab.
  const step = low - 3.314
  wall(x, (step - 18) * 0.5, z, w - inset * 2, 18 + step, d - inset * 2, shade)
  wall(x, low - 1.66, z, w - inset * 2, 3.331, d - inset * 2, modern ? 0x364041 : 0x37474a, 'glass')
  wall(
    x,
    top - count * pitch * 0.5 - 0.102,
    z,
    w - reveal * 2,
    count * pitch - 0.31,
    d - reveal * 2,
    0x4a5d61,
    'glass',
  )
  wall(x, low - 0.196, z, w + 0.013, 0.425, d + 0.013, 0xb4ada2, 'soffit')
  // The hillside rises to eye level at the edge of the projecting roof.
  wall(x, top - 0.313, z, w, 0.343, d, gravel, 'aggregate')
  // Forked posts and the concrete belt read continuously round the corners.
  for (const [side, axis, dir, mid, u, v] of [
    ['s', false, 1, front, x, w],
    ['n', false, -1, back, x, w],
    ['e', true, 1, right, z, d],
    ['w', true, -1, left, z, d],
  ]) {
    if (!faces.includes(side)) continue
    // The belt and window sills project from the recessed glazing.
    const centre = (low + top) / 2
    if (axis) block(mid - dir * 0.13, centre, u, 0.39, top - low, v)
    else block(u, centre, mid - dir * 0.13, v, top - low, 0.39)
    const put = (a, y, b, width, height, depth, c = fascia, mat = m) => {
      if (axis) box(mid + dir * b, y, a, depth, height, width, c, mat)
      else box(a, y, mid + dir * b, width, height, depth, c, mat)
    }
    const bays = Math.max(1, Math.round(v / 6.095)),
      bay = v / bays
    for (let k = 0; k <= bays; k++) {
      const a = u + (k - bays / 2) * bay
      const cap = k === 0 ? 0.174 : k === bays ? -0.174 : 0
      const b = mid + dir * (-inset + 0.169)
      if (axis) wall(b, low - 1.832, a + cap, 0.49, 3.244, 0.349, cast, 'aggregate')
      else wall(a + cap, low - 1.832, b, 0.349, 3.244, 0.49, cast, 'aggregate')
      if (k < bays) {
        put(a + bay * 0.5, low - 2.947, -inset + 0.019, bay, 1.68, 0.088, 0x6c6860, 'aggregate')
        for (let j = 1; j < 4; j++)
          put(a + (bay * j) / 4, low - 1.491, -inset + 0.039, 0.048, 2.196, 0.095, steel, 'trim')
      }
    }
    for (let j = 0; j < count; j++) {
      const h = top - j * pitch
      const cap = modern ? 0.903 : 0.827
      put(u, h - cap / 2, -0.121, v, cap, 0.313)
      put(u, h - 0.036, 0.022, v + 0.026, 0.071, 0.098, modern ? 0x737575 : cream, 'plain')
      put(u, h - cap + 0.019, -0.059, v, 0.074, 0.204, modern ? 0x292d30 : shade, 'plain')
      put(u, h - pitch + 0.383, -0.139, v, 0.881, 0.338)
      put(u, h - pitch + 0.802, -0.134, v, 0.085, 0.379, modern ? 0x717679 : edge, 'plain')
      put(u, h - pitch + 0.892, -reveal + 0.024, v, 0.088, 0.069, modern ? 0x313034 : metal, 'plain')
      for (let k = 0; k <= bays * 4; k++) {
        const a = u + (k * 0.25 - bays / 2) * bay
        const main = k % 4 === 0,
          ending = k === 0 || k === bays * 4
        const wide = main ? 0.102 : 0.048
        const end = k === 0 ? reveal : k === bays * 4 ? -reveal : 0
        put(
          a + end,
          h - 1.755,
          -reveal + 0.027,
          wide,
          1.822,
          0.112,
          modern ? black : steel,
          ending ? 'plain' : 'trim',
        )
        if (main && k < bays * 4) {
          put(a + bay / 2, h - 1.785, -reveal + 0.036, bay - 0.046, 0.043, 0.074, steel, 'trim')
          if (!modern) put(a + end, h - 1.786, -reveal + 0.069, 0.068, 2.189, 0.155, metal, 'plain')
        }
        if (!ending && (modern || main)) {
          const a1 = h - pitch + 0.386
          put(a, h - cap / 2, 0.04, 0.02, cap - 0.084, 0.017, modern ? black : 0x867e75, 'trim')
          put(a, a1, 0.032, 0.02, 0.792, 0.012, modern ? black : 0x817d76, 'trim')
        }
      }
    }
    put(u, low - 0.245, -0.108, v + 0.018, 0.226, 0.342, modern ? black : stone)
  }
}
export function roofVent(x, base, z, w, d, a = 0) {
  box(x, base + 0.14, z, w + 0.481, 0.594, d + 0.372, shade, 'aggregate', a)
  box(x, base + 0.518, z, w, 0.825, d, 0x9e9c92, 'plain', a)
  box(x, base + 0.958, z, w + 0.111, 0.164, d + 0.119, edge, 'plain', a)
  const n = Math.max(1, Math.floor(w / 1.227))
  for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) / 2) * (w / n)
    cyl(x + Math.cos(a) * u, base + 1.067, z - Math.sin(a) * u, 0.402, 0.386, 0.096, black, 'trim', 12)
    cyl(x + Math.cos(a) * u, base + 1.136, z - Math.sin(a) * u, 0.117, 0.134, 0.061, steel, 'trim', 10)
  }
}
export function roofLight(x, y, z, w, d) {
  box(x, y + 0.134, z, w + 0.321, 0.675, d + 0.263, cream, 'aggregate')
  box(x, y + 0.49, z, w, 0.062, d, 0x3f5b62, 'skylight')
  const n = Math.max(2, Math.round(w / 0.935)),
    q = Math.max(2, Math.round(d / 1.585))
  for (let j = 0; j <= n; j++)
    box(x + w * (j / n - 0.5), y + 0.558, z, 0.057, 0.096, d + 0.064, metal, 'plain')
  for (let k = 0; k <= q; k++)
    box(x, y + 0.539, z + d * (k / q - 0.5), w + 0.072, 0.064, 0.067, metal, 'plain')
}
function core(x, y, z) {
  box(x, y + 0.262, z, 5.139, 0.929, 4.213, shade, 'aggregate')
  roofLight(x, y + 0.511, z, 3.128, 3.688)
  for (let s of [-1, 1]) {
    box(x + 2.167 * s, y + 0.449, z, 0.931, 1.363, 4.624, cast, 'aggregate')
    box(x + 2.183 * s, y + 1.167, z, 0.942, 0.094, 4.671, edge, 'plain')
    box(x + 2.2 * s, y + 0.678, z + 2.262, 0.682, 0.715, 0.125, frame, 'plain')
  }
}
const frame = 0x383f41
function brown() {
  // North mechanical and service ranges below the 5000 level.
  wing(-64.521, -15.537, -183.484, -171.763, -7.02, 1, 'low')
  wing(-45.78, -16.223, -189.444, -182.219, -10.147, 1, 'low')
  wing(-30.75, -16.39, -195.74, -187.797, -10.074, 1, 'low')
  for (let x of [-26.64, -22.14, -19.21]) roofVent(x, -10.002, -192.7, 1.76, 1.912)
  wing(-82.713, -15.416, -171.74, -156.56, -7.815, 1, 'low')
  wing(-76.411, -15.524, -149.66, -132.03, -5.237, 1, 'low')
  wing(-76.696, -8.76, -125.371, -107.327, -2.677, 1, 'low')
  wing(-72.119, -23.559, -100.604, -81.714, -0.032, 1, 'low')
  roofLight(-66.063, -7.791, -168.339, 3.117, 9.181)
  roofLight(-22.637, -0.278, -89.862, 2.517, 12.776)
  // The orthophoto resolves three parallel east-west bands, each with
  // a pair of short returns at the ends of the two circulation spines.
  const runs = [
    [-89.027, -15.571, -159.034, -149.729, -4.383, -173.683],
    [-85.872, -15.518, -134.573, -125.31, -1.846, -149.39],
    [-82.821, -9.272, -110.223, -100.688, 0.744, -125.219],
  ]
  for (let [j, [a, b, z1, z2, y, back]] of runs.entries()) {
    const x = (a + b) * 0.5,
      w = b - a
    wing(a, b, z1, z2, y, 2, 'concrete', 'nesw')
    for (let u of [-59.78, -26.262]) {
      wing(u - 4.633, u + 4.625, back, z1 + 0.24, y + 0.028, 1, 'concrete', 'new')
      if (j !== 2) core(u, y + 0.015, z2 - 1.17)
      if (!j) core(u, y - 2.557, back - 1.665)
    }
    // The low glazed strip follows the inner edge of the projecting beam.
    box(x, y - 0.377, z2 + 0.364, w, 0.409, 0.932, 0x4d5e5b, 'glass', 0, -0.254)
    for (let k = a + 0.091; k < b; k += 2.119)
      box(k, y - 0.346, z2 + 0.418, 0.066, 0.128, 1.09, metal, 'plain', 0, -0.254)
    if (j < 2) roofLight(-14.157, y - 2.73, (back + z1) * 0.5, 2.155, z1 - back - 0.572)
  }
  wing(-70.659, -27.296, -85.891, -76.685, 3.306, 2)
  wing(-47.733, -38.309, -100.84, -85.638, 3.323, 1, 'concrete', 'new')
  core(-43.016, 0.771, -101.182)
  core(-43.016, 3.311, -78.84)
  roofVent(-43.09, 4.075, -79.769, 2.904, 1.65)
  roofLight(-49.118, 1.991, -74.951, 43.111, 3.291)
  wall(-49.69, -3.517, -74.715, 44.846, 10.822, 4.389, 0xb4a99c, 'aggregate')
  upperTerrace()
}

// The path from the AQ crosses above the Halpern entrance. A short
// flight descends onto the roof of the next wing, beside corridor 911.
function upperTerrace() {
  const walk = 0.809,
    roof = -0.032
  deck(-75.59, -72.76, -78.34, -73.456, walk, 0.471, 'walkStone')
  for (const x of [-75.48, -72.87]) {
    guard(x, -78.34, x, -73.372, walk)
    // Continue the level top bar above the descending grip. A jump
    // from the upper landing can otherwise clear the sloping rail.
    beam([x, walk + 1.087, -78.34], [x, walk + 1.087, -80.435], 0.035, black)
    cyl(x, walk + 0.67, -80.435, 0.035, 0.035, 0.84, black)
    box(x, walk - 0.08, -75.894, 0.223, 0.423, 4.932, cast, 'aggregate')
  }
  steps('z', -74.175, -80.33, -78.34, roof, walk, 2.83)
  deck(-77.12, -70.659, -86.49, -80.33, roof, 0.763, 'walkStone')
  wall(-74.028, -5.417, -83.552, 5.912, 9.344, 5.861, cast, 'aggregate')
  guard(-77.012, -80.435, -75.48, -80.435, roof)
  guard(-72.87, -80.435, -70.688, -80.435, roof)
  guard(-77.012, -86.385, -77.012, -80.435, roof)
  guard(-77.012, -86.385, -72.011, -86.385, roof)
  // The west side of the glazed wing opens onto a continuous terrace.
  deck(-72.119, -47.711, -100.604, -86.49, roof, 0.141, 'walkStone')
  deck(-70.659, -47.711, -86.49, -85.891, roof, 0.141, 'walkStone')
  // The sloping glazed strip and its mullions at the foot of the next
  // band project to z -99.73. Stand the rail just inside them.
  const rail = -99.66
  guard(-72.011, rail, -72.011, -86.385, roof)
  guard(-72.011, rail, -47.673, rail, roof)

  const door = entry('RCB-09', 'RCB  /  9000', -70.852, roof, -82.149, -PI / 2, 1)
  door.landing = [-67.31, -81.927, -PI / 2]
  door.guideName = 'RCB terrace'
  door.foyer = { x: -68.36, z: -81.927, label: 'Terrace', width: 1.59 }
  door.subtitle = 'Robert C. Brown Hall · Upper Level'
}
function education() {
  // North Addition and the lower garden-facing classrooms.
  wing(12.974, 63.312, -196.388, -187.024, -5.042, 1, 'low')
  wing(13.19, 32.39, -188.36, -181.964, -5.039, 1, 'low')
  wing(22.39, 32.411, -183.016, -171.817, -4.999, 1, 'low')
  wing(50.262, 57.883, -186.122, -171.629, -5.021, 1, 'low')
  roofLight(22.18, -5.023, -185.11, 4.52, 4.099)
  wing(37.75, 45.803, -190.719, -181.156, -1.882, 2, 'panel')
  roofLight(41.721, -1.85, -188.223, 4.422, 3.618)
  wing(5.507, 86.23, -168.564, -155.619, -1.862, 2, 'panel')
  wing(34.792, 50.425, -182.414, -168.283, -1.569, 2, 'panel', 'new')
  wing(37.88, 45.379, -172.115, -145.051, -1.517, 2, 'panel', 'esw')
  wing(24.086, 59.512, -146.301, -132.208, -4.002, 1, 'low')
  wing(31.964, 50.384, -146.102, -131.625, -0.269, 2, 'panel', 'new')
  wing(5.663, 96.031, -131.977, -120.579, -0.272, 2, 'panel')
  wing(37.705, 45.682, -124.01, -117.15, 0, 2, 'panel')
  roofLight(41.754, -0.28, -138.037, 4.726, 3.299)
  roofLight(41.428, -1.502, -168.257, 4.416, 3.416)
  core(41.451, -1.425, -157.914)
  core(41.555, -0.131, -125.085)
  wing(9.336, 74.653, -120.612, -108.473, -0.251, 2, 'low')
  wing(9.641, 17.591, -109.462, -107.217, -0.199, 1, 'low')
  wing(33.108, 50.266, -118.695, -101.625, 3.392, 1, 'panel', 'new')
  wing(18.171, 111.247, -103.843, -92.875, 3.393, 2, 'panel')
  wing(14.977, 67.913, -92.868, -77.388, 2.24, 2, 'low')
  wing(69.065, 106.393, -92.517, -73.207, 7.421, 3, 'panel')
  box(87.749, 7.42, -82.891, 36.031, 0.106, 18.061, 0x858051, 'lawn')
  roofLight(77.414, 7.427, -83.104, 9.879, 11.945)
  for (let x of [79.77, 85.55, 91.373, 95.385]) roofVent(x, 3.403, -98.117, 1.587, 2.032)
  roofLight(41.751, 3.401, -110.996, 4.829, 3.477)
  for (let [y, z] of [
    [-1.54, -173.104],
    [-0.267, -136.134],
    [3.425, -104.963],
  ]) {
    for (let q of [-1, 1]) {
      const x = 41.622 + q * 6.82
      box(x, y + 0.13, z, 3.199, 0.75, 2.743, cast, 'aggregate')
      box(x, y + 0.544, z, 2.673, 0.18, 1.986, 0x344453, 'skylight')
    }
  }
  core(41.21, 3.395, -94.656)
  roofVent(41.21, 4.281, -94.187, 3.37, 2.879)
  // Strip windows light the covered gallery alongside the AQ.
  wall(40.565, -2.736, -74.518, 54.008, 9.575, 6.319, 0x605f55, 'aggregate')
  roofLight(41.714, 1.831, -74.251, 50.451, 5.223)
}

export function northCampus() {
  brown()
  education()
  courts()
  classroomApproaches()
}

// Retaining edges and freestanding rails follow the stair runs exactly.
function guard(x1, z1, x2, z2, y1, y2 = y1) {
  const dx = x2 - x1,
    dz = z2 - z1,
    span = Math.hypot(dx, dz),
    n = Math.ceil(span / 1.77)
  for (let i = 0; i <= n; i++) {
    const t = i / n
    cyl(x1 + dx * t, y1 + (y2 - y1) * t + 0.544, z1 + dz * t, 0.035, 0.04, 1.109, black, 'plain', 8)
  }
  for (const h of [0.245, 0.674, 1.087])
    beam([x1, y1 + h, z1], [x2, y2 + h, z2], 0.035, black)
  block(
    (x1 + x2) / 2,
    (y1 + y2) / 2 + 0.507,
    (z1 + z2) / 2,
    Math.max(0.104, Math.abs(dx)),
    Math.abs(y1 - y2) + 1.23,
    Math.max(0.104, Math.abs(dz)),
  )
}
function steps(axis, fixed, a, b, y1, y2, width) {
  const along = axis === 'x',
    middle = (a + b) * 0.5
  const x = along ? middle : fixed,
    z = along ? fixed : middle
  const n = Math.ceil(Math.abs(y1 - y2) / 0.155)
  stair(x, z, y1, y2, b - a, width, axis, n, cream, 'aggregate')
  const angle = Math.atan2(y2 - y1, b - a),
    len = Math.hypot(b - a, y2 - y1)
  const point = (u, v) => (along ? [u, fixed + v] : [fixed + v, u])
  const base = (y1 + y2) * 0.5
  box(
    x,
    base - 0.532,
    z,
    along ? len : width,
    1.035,
    along ? width : len,
    shade,
    'aggregate',
    0,
    along ? 0 : -angle,
    along ? angle : 0,
  )
  for (const s of [-1, 1]) {
    const v = s * (width / 2 - 0.11)
    guard(...point(a, v), ...point(b, v), y1, y2)
    const [px, pz] = point(middle, (s * width) / 2)
    box(
      px,
      base - 0.245,
      pz,
      along ? len : 0.172,
      0.921,
      along ? 0.172 : len,
      cast,
      'aggregate',
      0,
      along ? 0 : -angle,
      along ? angle : 0,
    )
  }
}
function deck(a, b, c, d, y, thick = 0.871, material = 'tile') {
  slab(
    (a + b) * 0.5,
    y,
    (c + d) * 0.5,
    b - a,
    d - c,
    material === 'lawn' ? 0x738641 : 0xb7b1a3,
    material,
    thick,
  )
  if (thick > 1.2) block((a + b) * 0.5, y - thick * 0.5 - 0.054, (c + d) * 0.5, b - a, thick, d - c)
}
function bower(x, y, z, w, d, h) {
  wall(x, y + 0.227, z, w, 0.447, d, cast, 'aggregate')
  box(x, y + 0.433, z, w + 0.077, 0.099, d + 0.077, cream)
  box(x, y + 0.496, z, w - 0.232, 0.029, d - 0.231, 0x645038, 'plain')
  flowers(x, y + 0.5, z, w - 0.338, d - 0.338, Math.ceil(w * d * 3))
  deciduous(x, y + 0.502, z, h)
}
// Red-level paving continues below the blue gallery. Keep the lower lane
// on the walking grid, including underneath the short flight at its east end.
function theatreGallery(high, low) {
  const blue = -3.51
  const span = (left, right, y) =>
    slab((left + right) / 2, y, -99.644, right - left, 2.208, 0xb9b6aa, 'tile', 0.265, {
      secondary: true,
    })
  span(-21.06, -10.48, blue)
  for (let i = 0; i < 5; i++) {
    const x = -10.48 + i * 0.42
    const y = blue + ((high - blue) * (i + 1)) / 5
    span(x, x + 0.42, y)
    box(x, y - 0.039, -99.644, 0.012, 0.042, 2.208, shade, 'plain')
  }
  guard(-20.92, -98.618, -10.48, -98.618, blue)
  guard(-10.48, -98.618, -8.38, -98.618, blue, high)
  guard(-10.48, -100.655, -8.38, -100.655, blue, high)
  guard(-8.38, -98.618, -6.52, -98.618, high)
  guard(-20.92, -100.658, -20.92, -98.61, blue)
  for (const x of [-18.06, -12.68, -7.69]) {
    const top = x < -10 ? blue - 0.253 : high - 0.319
    wall(x, (low + top) / 2, -98.672, 0.251, top - low, 0.265, cast, 'aggregate')
  }
  for (const x of [-18.12, -14.16, -10.23]) {
    box(x, blue - 0.298, -99.748, 1.164, 0.056, 0.192, 0xffebbd, 'lit')
  }
  // The projecting bed forms the ceiling over the turn at the bottom.
  deck(-8.386, -1.076, -101.52, -100.714, high, 4.64)
  slab(-4.73, high, -99.6, 7.31, 2.237, cast, 'aggregate', 0.327, { secondary: true })
  wall(-3.781, high + 0.151, -99.958, 5.498, 0.534, 3.036, cast, 'aggregate')
  box(-3.781, high + 0.417, -99.958, 5.54, 0.087, 3.079, cream)
  box(-3.781, high + 0.468, -99.958, 5.23, 0.051, 2.763, 0x776449, 'plain')
  flowers(-3.781, high + 0.49, -99.958, 5.048, 2.65, 48)
  wall(-4.747, (low + high) / 2, -99.57, 0.284, high - low, 2.41, shade, 'aggregate')
  wall(-7.115, (low + high) / 2, -100.763, 4.83, high - low, 0.173, shade, 'aggregate')
}

function theatrePond(low) {
  const water = -6.827
  deck(-21.5, -7.66, -100.819, -79.42, water - 0.384, 0.671)
  deck(-21.18, -4.76, -100.821, -98.396, low, 0.703)
  deck(-21.16, -18.04, -98.419, -79.431, low, 0.75)
  deck(-18.055, -10.854, -98.411, -95.63, low, 0.749)
  deck(-10.87, -7.662, -98.411, -95.63, low - 0.021, 0.762, 'lawn')
  guard(-18.173, -95.652, -18.173, -79.477, low)
  guard(-18.165, -95.716, -10.915, -95.716, low)
  guard(-10.923, -95.716, -10.923, -98.59, low)
  bench(-15.204, low, -97.702, PI, 3.097, true)
  deciduous(-9.49, low - 0.021, -96.19, 8.31, 0x6b803b, true)

  // Each turn in the pond edging backs onto a planted terrace.
  const shore = [
    [-18.04, -95.63],
    [-7.68, -95.63],
  ]
  let east = -7.68
  for (const [north, west] of [
    [-91.12, -8.71],
    [-89.56, -9.72],
    [-88.76, -10.62],
    [-87.91, -11.49],
    [-87.06, -12.33],
    [-86.18, -13.18],
    [-85.31, -14.02],
    [-84.46, -14.84],
    [-83.57, -15.65],
    [-82.61, -16.61],
    [-81.55, -18.04],
  ]) {
    shore.push([east, north], [west, north])
    deck(west, east, north, -79.41, low - 0.022, 0.723, 'lawn')
    east = west
  }
  gardenWater([[shore]], -13.446, water, -88.361)
}

function theatreSteps(high, low) {
  const landing = -4.64
  // The narrow run goes south from the shaded lane, then turns east.
  steps('z', -6.29, -98.404, -94.964, low, landing, 2.78)
  deck(-7.68, -4.895, -94.973, -90.398, landing, 2.814)
  steps('x', -92.682, -4.9, -1.08, landing, high, 4.572)
  guard(-7.568, -94.965, -7.568, -90.426, landing)
  guard(-7.566, -90.496, -4.898, -90.496, landing)
  wall(-7.717, -5.86, -92.676, 0.156, 2.616, 4.605, stone, 'aggregate')
  // Retain the bed beside the narrow flight with a concrete face.
  wall(-2.99, high - 2.342, -96.713, 3.82, 4.554, 3.494, cast, 'aggregate')
  deck(-4.9, -1.08, -98.46, -94.966, high, 0.118, 'lawn')
  guard(-4.811, -98.47, -4.811, -94.979, high)
  guard(-4.858, -95.057, -1.063, -95.057, high)
  flowers(-2.943, high, -96.724, 3.341, 3.057, 34)
  deck(-7.681, -1.075, -90.405, -89.625, high, 4.645)
  guard(-7.613, -90.31, -1.093, -90.31, high)
  guard(-7.598, -90.36, -7.598, -89.57, high)
  guard(-7.612, -89.582, -8.301, -89.582, high)
  guard(-8.313, -89.618, -8.313, -83.934, high)
  wall(-8.406, -4.849, -86.748, 0.203, 4.39, 5.735, stone, 'aggregate')
  box(-8.426, -2.658, -86.748, 0.274, 0.08, 5.735, cream)
}

// Education 9000 sits between the AQ and the north court. Its west
// walk runs along the roof of the 8504 computer lab.
function educationWalk(court, terrace) {
  const foot = 2.76,
    head = 7.64,
    end = -85.22,
    front = -97.48,
    back = -93.05
  const count = 16,
    run = (head - foot) / count
  // The north stringer cuts diagonally across the flight, so the
  // treads get shorter towards the top.
  for (let i = 0; i < count; i++) {
    const start = front + ((back - front) * i) / count
    const height = court + ((terrace - court) * (i + 1)) / count
    const x = foot + (i + 0.5) * run
    slab(x, height, (start + end) / 2, run, end - start, cream, 'aggregate', height - court + 0.265)
    box(x - run / 2, height - 0.044, (start + end) / 2, 0.013, 0.039, end - start, shade, 'plain')
  }
  for (const [start, finish] of [
    [front, back],
    [end, end],
  ]) {
    const dx = head - foot,
      dz = finish - start
    const angle = -Math.atan2(dz, dx)
    const width = Math.hypot(dx, dz)
    const centre = [(head + foot) / 2, (start + finish) / 2]
    const rise = terrace - court
    for (let i = 0; i <= 8; i++) {
      const t = i / 8
      cyl(
        foot + t * dx,
        court + t * rise + 0.521,
        start + t * dz,
        0.038,
        0.042,
        1.085,
        black,
        'plain',
        8,
      )
    }
    for (const h of [0.34, 0.719, 1.044])
      beam([foot, court + h, start], [head, terrace + h, finish], 0.035, black)
    // The concrete stringer extends a few centimetres past the posts.
    // Treat them as one barrier so a jump cannot snag that narrow lip.
    railBarrier([foot, court + 1.044, start], [head, terrace + 1.044, finish], 0.092, 0.208)
    box(
      centre[0],
      court + rise / 2,
      centre[1],
      Math.hypot(width, rise),
      0.452,
      0.201,
      cast,
      'aggregate',
      angle,
      0,
      Math.atan2(rise, width),
    )
  }
  deck(head, 15.127, -92.868, -78.892, terrace, 5.031)
  deck(8.08, 18.385, -107.357, -92.868, terrace, 6.739)
  deck(head, 8.08, back, -92.868, terrace, 5.031)
  // The high windows face the lower court along the lab’s west wall.
  wall(8.047, court + 1.142, -100.042, 0.169, 2.286, 14.44, cast, 'aggregate')
  box(7.948, court + 1.733, -100.03, 0.045, 0.901, 14.371, 0x46545b, 'glass')
  for (let i = 0; i <= 12; i++)
    box(7.912, court + 1.741, -107.193 + i * 1.19, 0.045, 0.996, 0.062, metal, 'plain')
  box(8.017, terrace - 0.117, -100.021, 0.54, 0.245, 14.436, cream)
  // The roof behind the terrace looks flush from the stairs, but it
  // borders a deep light well just north of the door.
  guard(18.28, -103.84, 18.28, -107.113, terrace)
  guard(18.28, -107.113, 8.139, -107.113, terrace)
  guard(8.139, -107.113, 8.139, back, terrace)
  guard(head, back, 8.139, back, terrace)
  guard(7.755, end, 7.755, -78.931, terrace)
  guard(7.755, -78.931, 8.352, -78.931, terrace)
  bower(9.05, terrace, -82.274, 1.765, 3.54, 8.73)
  bench(10.356, terrace, -82.312, -PI / 2, 2.736, true)
  lamp(8.722, terrace, -96.719, 3.76)
  // A second stair climbs south to a separate opening in the AQ parapet.
  steps('z', 10.757, -78.903, -74.14, terrace, 2.08, 5.03)
  deck(8.195, 13.335, -74.147, -68.364, 2.08, 5.756)
  guard(8.29, -74.149, 8.29, -68.441, 2.08)
  guard(13.233, -74.149, 13.233, -68.181, 2.08)
  guard(13.162, -78.974, 15.026, -78.974, terrace)
}

function courts() {
  const high = -2.69,
    terrace = -0.27,
    low = -6.33,
    mid = -4.065,
    below = -7.701
  // Leave the west edge of the plaza open for the two garden flights.
  deck(-8.382, 9.764, -109.714, -101.487, high, 4.768)
  deck(-1.081, 9.764, -101.5, -89.619, high, 4.768)
  deck(-8.382, 9.764, -89.631, -83.89, high, 4.768)
  educationWalk(high, terrace)
  deck(-8.951, -8.357, -110.361, -100.706, high - 0.001, 4.231)
  deck(-9.529, 2.336, -119.84, -109.696, high, 5.812)
  deck(-16.332, -9.514, -119.84, -110.156, high, 5.252)
  deck(5.332, 9.569, -112.492, -109.708, high, 5.612)
  deck(2.33, 9.764, -123.613, -112.443, mid, 4.226)
  steps('z', 3.835, -112.471, -109.712, mid, high, 3)
  guard(2.366, -119.838, 2.366, -112.47, high)
  guard(5.301, -112.51, 9.298, -112.51, high)
  deck(-15.567, 5.63, -127.521, -122.999, mid, 4.413)
  deck(-15.568, 2.327, -123.293, -119.846, mid, 4.413)
  steps('z', 4.081, -135.536, -127.521, below, mid, 2.981)
  deck(-8.418, 5.684, -146.555, -127.989, below, 0.459)
  guard(-12.801, -127.448, 2.578, -127.448, mid)
  guard(-8.021, -119.84, 2.31, -119.84, high)
  guard(-8.222, -146.301, -8.222, -128.115, below)
  wall(-6.19, mid + 0.291, -121.379, 16.571, 0.587, 2.654, stone, 'aggregate')
  box(-6.18, mid + 0.632, -121.379, 16.61, 0.121, 2.69, edge)
  flowers(-6.11, mid + 0.696, -121.362, 16.181, 2.497, 164)
  theatrePond(low)
  theatreSteps(high, low)
  theatreGallery(high, low)
  // The stepped gallery leading to Images Theatre has separate red
  // and blue level entrances, on opposite sides of the planted slope.
  wall(-21.666, -6.837, -89.126, 1.357, 12.206, 19.576, 0x475356, 'doorGlass')
  box(-21.223, -3.572, -89.443, 1.928, 0.383, 19.788, cast, 'aggregate')
  box(-21.607, -1.812, -89.748, 1.744, 3.472, 19.154, 0x4c5c63, 'glass')
  for (let i = 0; i <= 10; i++) {
    const v = -94.879 + i * 1.164
    box(-20.915, -5.08, v, 0.228, 2.952, 0.076, black, 'plain')
    box(-20.557, -1.815, v, 0.167, 3.191, 0.062, metal, 'plain')
  }
  box(-20.857, -6.535, -89.156, 0.256, 0.477, 11.722, cream, 'aggregate')
  box(-20.847, -3.923, -89.156, 0.264, 0.303, 11.719, cream, 'aggregate')
  entry('RCB-07', 'Images Theatre', -20.806, low, -97.216, PI / 2, 1)
  box(-20.121, -3.037, -97.213, 1.958, 0.219, 3.191, cast, 'aggregate')
  for (const [x, s, z, y, length, colour] of [
    [-8.88, 1, -106.302, high, 7.26, cast],
    [18.151, -1, -97.924, terrace, 10.048, ash],
  ]) {
    box(x + s * 0.212, y + 3.813, z, 0.832, 0.691, length, colour, 'aggregate')
    box(x + s * 0.433, y + 3.491, z, 0.804, 0.118, length, shade, 'plain')
    for (let j = -4; j <= 4; j++) {
      const v = z + (length * j) / 8
      if (Math.abs(v - z) > 2.34)
        wall(x + s * 0.114, y + 1.745, v, 0.19, 3.513, 0.074, steel, 'plain')
    }
    for (let q of [-1, 1]) {
      const v = z + q * 3.187
      wall(x + s * 0.592, y + 1.73, v, 0.573, 3.501, 0.412, cast, 'aggregate')
      box(x + s * 0.592, y + 0.164, v, 0.629, 0.331, 0.477, stone)
    }
    box(x + s * 0.714, y + 3.729, z, 2.04, 0.288, 7.118, colour, 'aggregate')
    box(x + s * 1.398, y + 3.563, z, 0.173, 0.052, 3.945, 0xffe8be, 'lit')
  }
  for (let [x, z, h] of [
    [-10.11, -82.61, 8.49],
    [-12.962, -80.222, 10.61],
    [-16.98, -78.06, 9.98],
  ]) {
    deciduous(x, low - 0.022, z, h, x < -13 ? 0x889634 : 0xe09b39)
    if (z > -79.5) wall(x, low - 0.221, z, 3.96, 0.398, 4.27, 0x81934a, 'lawn')
    spot(x, low - 0.022, z, 4.19, 4.569)
  }
  bower(-5.912, high, -87.221, 2.841, 4.891, 8.949)
  bench(-4.136, high, -87.256, PI / 2, 3.14, true)
  bin(-4.343, high, -89.425)
  lamp(-0.45, high, -97.789, 3.78)
  lamp(6.331, high, -103.68, 3.78)
  racks(-3.79, high, -102.478, 0, 4)
  lamp(-4.55, mid, -126.418, 3.46)
}

// The two lower RCB classroom wings are reached along the west lawn.
// Their entrances sit at different grades even though both use one plan.
function classroomApproaches() {
  const ranges = [
    [-90.908, -154.17, -11.598, -89.02, 'RCB-06', 'RCB  /  5100', ['5100']],
    [-83.125, -120.27, -8.475, -76.703, 'RCB-06', 'RCB  /  6100', ['6100', '6101']],
    [-83.235, -100.299, -7.236, -73.092, 'RCB-07', 'Robert C. Brown Hall'],
  ]
  for (const [x, z, y, end, key, title, ids] of ranges) {
    const left = x - 2.987,
      right = end + 1.006
    deck(left, x + 0.47, z - 3.307, z + 3.307, y, 0.582)
    const rear = (x + end) * 0.5
    wall(rear + 0.031, y + 1.678, z, end - x - 0.315, 3.646, 7.517, 0x45504e, 'doorGlass')
    wall(rear - 0.573, y + 3.424, z, end - x + 2.814, 0.702, 8.773, cast, 'aggregate')
    box(rear - 0.574, y + 3.802, z, end - x + 2.825, 0.059, 8.783, cream, 'plain')
    wall(x - 1.003, y + 3.064, z, 2.36, 0.183, 8.529, stone, 'soffit')
    box(x - 1.443, y + 2.943, z, 0.204, 0.052, 2.193, 0xffeabd, 'lit')
    for (const a of [-1, 1]) {
      wall(x - 1.559, y + 1.474, z + a * 3.28, 0.56, 3.082, 0.539, cast, 'aggregate')
      box(rear, y - 0.659, z + a * 3.502, end - x, 0.466, 0.669, stone, 'aggregate')
      box(rear, y + 0.272, z + a * 3.73, end - x, 0.61, 0.137, shade, 'aggregate')
      for (let u = x + 0.36; u < right - 0.73; u += 1.567)
        box(u, y + 1.581, z + a * 3.784, 0.083, 2.872, 0.102, steel, 'plain')
    }
    const door = entry(key, title, x, y, z, -PI / 2)
    if (ids) door.wingRooms = ids
  }
  deck(-91.986, -89.346, -151, -148.143, -11.6, 0.704)
  const a = -92.347,
    y = terrain(a, -149.065)
  for (const u of [-1, 1]) wall(a, y + 0.821, -149.065 + u * 1.398, 0.089, 1.653, 0.117, black, 'plain')
  wall(a, y + 1.144, -149.065, 0.13, 1.016, 2.864, frame, 'plain')
  sign('Robert C. Brown Hall', a - 0.072, y + 1.359, -149.065, 2.746, 0.363, -PI / 2, '#353939')
  sign('Classroom Complex', a - 0.072, y + 0.947, -149.065, 2.724, 0.357, -PI / 2, '#353939')
  // Western concrete steps follow the alternating classroom ranges.
  steps('z', -88.334, -144.095, -137.447, -11.598, -9.142, 2.986)
  deck(-89.81, -86.836, -150.865, -144.088, -11.598, 0.71)
  deck(-90.98, -85.491, -137.45, -130.229, -9.142, 0.809)
  // Extend the 6100 landing across the whole bottom tread. Its west
  // corner otherwise opens directly onto the lower lawn beside the riser.
  deck(-86.966, -86.112, -118.85, -116.963, -8.475, 0.582)
  steps('z', -85.549, -116.979, -112.912, -8.475, -7.23, 2.795)
  deck(-86.966, -84.139, -112.913, -103.586, -7.23, 1.282)
  for (let [x, z, a, b, lower] of [
    [-86.714, -141, -148.632, -134.641, -11.74],
    [-84.317, -117, -116.216, -109.942, -8.81],
  ]) {
    box(x, lower - 0.178, z, 0.233, 0.328, b - a, stone, 'aggregate')
  }
  // North and east doors on the Education wings.
  deck(45.643, 55.865, -156.229, -147.769, -7.702, 0.781)
  deck(50.371, 54.547, -148.124, -131.894, -7.702, 0.714)
  wall(55.927, -7.545, -151.568, 0.269, 0.411, 7.804, cast, 'aggregate')
  lamp(54.964, -7.702, -148.767, 3.688)
  wall(26.213, -6.606, -150.871, 6.068, 2.335, 2.98, cast, 'aggregate')
  roofLight(26.213, -5.621, -150.871, 5.711, 2.899)
  for (let q of [-1, 1]) {
    const x = 48.009 + q * 2.721
    wall(x, -6.041, -154.746, 0.364, 3.327, 0.517, cream, 'aggregate')
    box(x, -7.62, -154.74, 0.406, 0.24, 0.602, shade)
    box(x, -5.747, -154.452, 0.209, 0.236, 0.107, black, 'plain')
  }
  box(47.952, -4.018, -155.109, 6.219, 0.33, 2.167, ash, 'plain')
  box(47.952, -4.217, -154.363, 2.387, 0.066, 0.295, 0xffecc3, 'lit')
  box(74.611, -0.322, -116.777, 2.21, 0.43, 7.842, ash, 'plain')
  box(75.414, -0.559, -116.778, 0.178, 0.065, 2.763, 0xffe6bf, 'lit')
  deck(74.548, 79.933, -120.415, -112.976, -4.038, 0.963)
  entry('EDB-01', 'Education  /  7000', 47.987, -7.702, -155.299, 0)
  entry('EDB-02', 'Education  /  8000', 75.031, -4.038, -116.772, PI / 2)
}
