// The court is an inhabited roof. Its pond, grove and three terraces sit
// at different elevations. Values here are relative to the pond coping.
import { addMesh, geometry, mat, group, slab, stair, box, wall, stone, metal, beam } from './kit.js'
import { clamp, floor, walkSurface } from './space.js'

export const galleryHeight = 2.08
// Keep the grove on the map aligned with the trunks in the courtyard.
// Leave the south approach to the sculpture clear of the centre tree.
export const groveTrees = []
for (const side of [-1, 1]) {
  for (let i = -3; i <= 3; i++) {
    const x = side === 1 && i === 0 ? 27.48 : 28.7 + i * 3.72
    const angle = i * 2.4 + side * 1.1
    groveTrees.push([x, -30 + side * 10.69, angle])
    if (Math.abs(i) < 3) groveTrees.push([28.7 + side * 11.38, -30 + i * 3.6, angle])
  }
}
const turf = 0x728e50
const ramp = (x, start, end) => clamp((x - start) / (end - start))
const top = 5.59,
  lower = 2.077,
  middle = 3.807
const knollStairs = [
  [19.731, 21.14, top + 0.047, middle + 0.052, 4.522, 1.61, 'x'],
  [15.87, 27.529, top + 0.047, middle + 0.052, 4.34, 1.44, 'z'],
  [27.085, 11.831, middle + 0.061, lower + 0.047, 3.837, 1.415, 'x'],
  [24.12, 35.144, middle + 0.04, lower + 0.052, 3.885, 1.662, 'z'],
]
const terraceRadius = (x, z) => Math.max(Math.abs(x - 14.26), Math.abs(z - 22.31))
const strip = (x, z, x1, x2, z1, z2) => x >= x1 && x <= x2 && z >= z1 && z <= z2

// Section reconstructed from the City of Burnaby 0.5 m surface model.
// The grass breaks are ~3.6 m apart in rise/run, separated by level benches.
export function courtGround(x, z) {
  const west = ramp(x, -40.41, -49.82)
  const east = ramp(x, -21.47, -16.39)
  const ends = ramp(Math.abs(z + 0.59), 37.08, 47.44)
  const lawn = 0.807 * Math.max(west, east, ends)
  const approach =
    0.807 +
    (galleryHeight - 0.807) *
      ramp(x, 16.46, 26.94) *
      Math.min(ramp(z, -15.1, -9.526), ramp(z, 14.24, 9.526))
  const d = terraceRadius(x, z)
  let mound =
    0.807 +
    (lower - 0.807) * ramp(d, 21.43, 18.87) +
    (middle - lower) * ramp(d, 14.63, 10.92) +
    (top - middle) * ramp(d, 7.32, 3.68)
  // Follow the same grade as each flight, just below the nosings. Leave
  // half a metre for the lawn mesh to meet the steps on both sides.
  for (const [cx, cz, high, low, length, width, axis] of knollStairs) {
    const along = axis === 'x' ? x - cx : z - cz
    const across = axis === 'x' ? z - cz : x - cx
    const edge = Math.max(Math.abs(along) - length / 2, Math.abs(across) - width / 2)
    if (edge > 1) continue
    const grade = high - 0.042 - (high - low) * clamp(along / length + 0.5)
    mound += (grade - mound) * (1 - ramp(edge, 0.5, 1))
  }
  return Math.max(lawn, x < -8.24 ? 0 : Math.max(approach, mound))
}

function mesh(positions, indices, color, material) {
  const m = mat(material).clone(),
    base = mat(material)
  m.onBeforeCompile = base.onBeforeCompile
  m.customProgramCacheKey = base.customProgramCacheKey
  m.color.setHex(color)
  addMesh(geometry(positions, indices), m, group('quad'), false, true)
}

// Slice the irregular mapped stone paths across their survey vertices and
// drape the strips over the same slopes the character and students walk on.
function path(ring) {
  const knots = new Set(ring.map((q) => q[0]))
  const left = Math.min(...knots),
    right = Math.max(...knots)
  for (let x = left; x < right; x += 0.46) knots.add(x)
  const cuts = Array.from(knots).sort((a, b) => a - b)
  const points = [],
    indices = []
  for (let i = 1; i < cuts.length; i++) {
    const x0 = cuts[i - 1],
      x1 = cuts[i],
      u = (x0 + x1) / 2,
      hits = []
    if (x1 - x0 < 0.0001) continue
    for (let k = 0; k < ring.length; k++) {
      const [x, z] = ring[k],
        [a, b] = ring[(k + 1) % ring.length]
      if (x > u === a > u) continue
      const at = (t) => z + ((b - z) * (t - x)) / (a - x)
      hits.push([at(x0), at(x1)])
    }
    hits.sort((a, b) => a[0] + a[1] - b[0] - b[1])
    for (let j = 1; j < hits.length; j += 2) {
      const [a, b] = hits[j - 1],
        [c, d] = hits[j]
      const n = Math.max(1, Math.ceil(Math.max(c - a, d - b) / 0.52))
      const offset = points.length
      for (let k = 0; k <= n; k++) {
        const z0 = a + (c - a) * (k / n),
          z1 = b + (d - b) * (k / n),
          p = points.length / 3
        points.push(x0, courtGround(x0, z0) + 0.046, z0, x1, courtGround(x1, z1) + 0.046, z1)
        if (k) indices.push(p - 2, p, p - 1, p - 1, p, p + 1)
      }
      // The paving sits above the soil. Follow each sloped triangle so
      // shoes, ground shadows and leaves all meet the visible surface.
      const lo = Math.min(a, b),
        hi = Math.max(c, d)
      walkSurface(u, (lo + hi) / 2, x1 - x0, hi - lo, (x, z) => {
        const t = clamp((x - x0) / (x1 - x0)),
          begin = a + (b - a) * t,
          end = c + (d - c) * t
        if (z < begin || z > end || end - begin < 1e-7) return -Infinity
        const f = ((z - begin) / (end - begin)) * n,
          k = Math.min(n - 1, Math.floor(f))
        const p = offset + k * 6 + 1,
          h = (f - k) * (end - begin)
        if (h <= (1 - t) * (c - a) && c - a > 1e-7)
          return points[p] * (1 - t) + points[p + 3] * t + ((points[p + 6] - points[p]) * h) / (c - a)
        return (
          points[p + 6] * (1 - t) +
          points[p + 9] * t +
          ((points[p + 3] - points[p + 9]) * (end - begin - h)) / Math.max(1e-7, d - b)
        )
      })
    }
  }
  mesh(points, indices, 0xd0ccc0, 'walkStone')
}
function lawn() {
  const positions = [],
    indices = []
  // Continue the sloping lawn below the east treads. At the landing
  // the grade meets the upper gallery halfway along some of the steps.
  const step = 0.5,
    cols = 206,
    rows = 190
  const startX = -50,
    startZ = -47.5
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const x = startX + i * step,
        z = startZ + j * step
      const y = courtGround(x, z) - 0.038 * ramp(x, 49.5, 50.5)
      const p = positions.length / 3
      positions.push(x, y, z)
      if (i === cols || j === rows) continue
      if (strip(x + 0.25, z + 0.25, -39.81, -21.49, -37.02, 35.819)) continue
      indices.push(p, p + cols + 1, p + 1, p + 1, p + cols + 1, p + cols + 2)
    }
  const stride = cols + 1
  walkSurface(1.5, 0, 103, 95, (x, z) => {
    const u = clamp((x - startX) / step, 0, cols - 0.0001),
      v = clamp((z - startZ) / step, 0, rows - 0.0001)
    const p = stride * (v | 0) + (u | 0),
      a = u % 1,
      b = v % 1
    const h = (k) => positions[(p + k) * 3 + 1]
    return a + b < 1
      ? h(0) * (1 - a - b) + h(1) * a + h(stride) * b
      : h(stride + 1) * (a + b - 1) + h(1) * (1 - b) + h(stride) * (1 - a)
  })
  mesh(positions, indices, turf, 'lawn')
}
function summit() {
  const chalk = 0xcbbfa8
  const landing = (x, z, y, w, d) => slab(x, y + 0.047, z, w, d, chalk, 'tile', 0.197)
  // Follow the orthophoto's paths, including the turn off the diagonal walk.
  landing(14.42, 22.292, top, 6.153, 6.182)
  stair(...knollStairs[0], 11, chalk)
  landing(23.218, 21.14, middle, 2.526, 1.61)
  landing(24.13, 21.121, middle, 1.12, 21.329)
  landing(20.323, 31.356, middle, 8.57, 1.081)
  landing(16.566, 30.292, middle, 2.592, 1.26)
  stair(...knollStairs[1], 11, chalk)
  landing(24.46, 12.031, middle, 1.626, 1.758)
  stair(...knollStairs[2], 11, chalk)
  landing(29.422, 11.827, lower, 1.192, 1.482)
  landing(29.689, 9.853, lower, 1.186, 4.755)
  for (let i = 0; i < 6; i++) landing(29.87 + i * 0.392, 7.665 - i * 0.43, lower, 1.16, 1.276)
  landing(31.797, 3.075, lower, 1.183, 4.797)
  landing(24.122, 32.188, middle, 1.867, 2.09)
  stair(...knollStairs[3], 11, chalk)
  landing(24.098, 37.574, lower, 2.51, 1.1)
  // Terrace edges have short basalt benches with flush stone caps.
  for (const side of [-1, 1]) {
    const x = 14.44 + side * 2.479
    wall(x, top + 0.262, 22.3, 0.428, 0.41, 3.612, 0xa89f92)
    box(x, top + 0.51, 22.3, 0.496, 0.098, 3.68, 0xeee6d8, 'stone')
  }
  wall(14.38, top + 0.27, 19.994, 3.63, 0.41, 0.436, stone)
  box(14.38, top + 0.51, 19.994, 3.72, 0.098, 0.508, 0xe0d8c9, 'stone')
}
function upperWalks() {
  const h = galleryHeight
  // Stone walk from the north grove to the concourse.
  path([
    [16.573, -15.427],
    [29.724, -15.427],
    [29.724, -13.754],
    [16.573, -13.754],
  ])
  slab(29.02, 0.862, -18.73, 1.384, 7.311, 0xc6baa8, 'tile', 0.16)
  slab(17.237, 0.954, -11.781, 1.298, 4.485, 0xc6baa8, 'tile')
  slab(16.635, 0.866, -7.53, 1.38, 4.41, 0xc8baa0, 'tile', 0.123)
  for (const side of [-1, 1]) {
    // Thin earth apron under the stair nosings and the gallery.
    slab(0, 0.79, side * 49.88, 106, 4.85, 0xa39989, 'stone', 0.32)
    stair(
      0,
      side * 49.84,
      side === 1 ? 0.807 : h,
      side === 1 ? h : 0.807,
      4.72,
      106,
      'z',
      8,
      0xc3bdb2,
      'stepStone',
    )
  }
  stair(-51.5, 0, h, 0.807, 3, 95.04, 'x', 8, 0xc3bdb2, 'stepStone')
  for (const side of [-1, 1]) {
    stair(51.5, side * 28.43, 0.807, h, 3, 38.19, 'x', 8, 0xc3bdb2, 'stepStone')
    slab(51.5, 0.812, side * 28.43, 3, 38.19, 0xc4baa6, 'stone', 0.35)
  }
  slab(51.5, h, 0, 3, 18.743, 0xc2b8a8, 'tile')
}
export function terraces(data) {
  lawn()
  path(data[737392382][0])
  path(data[737392383][0])
  summit()
  upperWalks()
}
