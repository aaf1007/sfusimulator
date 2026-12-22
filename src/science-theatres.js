// Front teaching bays, suspended lights and entry passages in Shrum Science.
// Local z grows from the front wall towards the upper rows.
import * as T from 'three'
import { PI, cyl, spot, addMesh, group } from './kit.js'
import { consoleDesk } from './presentation.js'
import { addLight } from './illumination.js'
import { writingSurface } from './boards.js'
import { inPolygon } from './space.js'

const wood = 0xd5aa71,
  laminate = 0x393534,
  ink = 0x181b20,
  blue = 0x262c37
const ivory = 0xf3eddf
function counter(F, x, y, z, w, d, yaw = 0) {
  const { part, point } = F
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const piece = (u, h, v, width, t, depth, col, m = 'inside', solid = false) =>
    part(x + c * u + s * v, y + h, z - s * u + c * v, width, t, depth, col, m, yaw, solid)
  piece(0, 0.412, 0, w - 0.039, 0.812, d - 0.045, ink, 'inside', true)
  piece(0, 0.817, 0, w + 0.025, 0.033, d + 0.026, wood, 'oak')
  piece(0, 0.858, 0, w + 0.036, 0.054, d + 0.034, laminate)
  for (let i = 0; i < 14; i++) {
    const h = i * 0.051 + 0.098
    piece(0, h, d * 0.5 - 0.002, w, 0.032, 0.048, wood, 'oak')
    for (let k of [-1, 1]) piece(k * (w * 0.5 - 0.011), h, -0.02, 0.04, 0.032, d - 0.02, wood, 'oak')
  }
  const [px, pz] = point(x, z)
  spot(px, y, pz, w * 1.254, d * 1.425, yaw)
}
function vent(F, x, y, z, w, h) {
  const { part } = F
  part(x, y, z, w, h, 0.053, 0xcfc3ad, 'acoustic')
  for (let i = 1; i < 23; i++)
    part(x, y - h * 0.48 + (i * h) / 24, z + 0.028, w - 0.043, 0.012, 0.014, 0x978e7f)
  for (const k of [-1, 1]) part(x + w * 0.508 * k, y, z + 0.023, 0.024, h + 0.023, 0.043, ivory)
}
function passageLights(F, x, y, z) {
  const [px, pz] = F.point(x, z)
  cyl(px, y - 0.017, pz, 0.124, 0.124, 0.033, 0x625b52, 'inside', 12)
  cyl(px, y - 0.038, pz, 0.084, 0.089, 0.014, 0xfff0da, 'lit', 12)
}
function houseEntry(r, F, high) {
  const large = r.id === 'C9001',
    { point, part } = F
  const [limit, first] = r.passage
  const back = large ? 24.44 : 21.54
  const mid = large ? 10.996 : 8.846
  const top = 2.671
  for (const s of [-1, 1]) {
    const x = s * mid,
      z = first + 0.034,
      end = back - 0.05
    part(x, top + 0.233, (z + end) * 0.5, 2.188, 0.458, end - z, 0x3b332f, 'plaster')
    part(x, top + (high - top) * 0.494, z, 2.203, high - top, 0.204, 0x6d5440, 'oak')
    part(x, 2.603, z, 2.15, 0.147, 0.243, 0x342827, 'oak')
    for (let i = 0; i < 4; i++) passageLights(F, x, top, z + 0.657 + (i * (end - z - 1.163)) / 3)
    const face = first - 0.114
    part(x, 2.414, face, 0.671, 0.239, 0.113, ink)
    F.label('EXIT', x, 2.414, face - 0.061, 0.58, 0.193, '#b43136', '#fff', PI)
    // Confidence monitors face the presentation bench from the two side aisles.
    const u = s * (limit + 0.788),
      y = 3.018
    const angle = PI + s * 0.37
    part(u, y + 0.645, face - 0.19, 0.037, 1.233, 0.041, ink)
    part(u, y, face - 0.234, 1.592, 0.931, 0.101, ink, 'inside', angle)
    part(
      u + Math.sin(angle) * 0.054,
      y,
      face - 0.234 + Math.cos(angle) * 0.054,
      1.511,
      0.853,
      0.018,
      0x35404c,
      'inside',
      angle,
    )
    // Joint between the timber edge of the tunnel and the auditorium wall.
    for (let i = 0; i < 17; i++)
      part(
        x + (i - 8) * 0.121,
        (high + top) * 0.5,
        face + 0.007,
        0.063,
        high - top - 0.04,
        0.057,
        0x896042,
        'oak',
      )
    const [px, pz] = point(x, z + 0.462)
    addLight(px, pz, 1.532, 1.521, 0.637)
  }
}
export function vaultStage(r, F, low, high, projection) {
  const large = r.id === 'C9001',
    { part, point } = F
  const span = large ? 13.96 : 12.46,
    width = large ? 11.577 : 10.066,
    d = large ? 1.646 : 1.579
  const h = high - low
  const front = (x, y, z, ...rest) => part(x, low + y, z, ...rest)
  // The projection surface hangs in front of the angled wall returns.
  front(0, h * 0.5, d - 0.281, span, h - 0.065, 0.183, ivory, 'plaster')
  front(0, 1.131, d - 0.125, span, 2.217, 0.133, blue, 'inside')
  front(0, 1.622, d - 0.018, width + 0.419, 1.974, 0.137, 0x363638, 'chalk')
  front(0, 0.537, d + 0.049, width + 0.427, 1.039, 0.167, 0x473427)
  for (let i = 0; i < 19; i++)
    front(0, 0.087 + 0.049 * i, d + 0.144, width + 0.385, 0.035, 0.03, wood, 'oak')
  front(0, 1.03, d + 0.145, width + 0.533, 0.053, 0.11, wood, 'oak')
  for (let i = -2; i <= 2; i++) {
    front(i * 2.091, 0.83, d + 0.168, 0.138, 0.183, 0.057, ink)
    front(i * 2.091, 0.831, d + 0.201, 0.047, 0.066, 0.04, ivory)
  }
  for (let q of [-1, 1]) {
    vent(F, q * (width * 0.5 + 0.562), low + 3.207, d - 0.162, 0.66, 0.788)
    front(q * (width * 0.5 + 0.051), 1.647, d, 0.163, 1.173, 0.196, wood, 'oak')
    front(q * (width * 0.5 + 0.581), 1.348, d - 0.006, 0.203, 0.475, 0.112, 0x812f2d)
  }
  const v = d + 0.318
  const size = Math.min(width * 0.5625, h - 2.359)
  const base = low + 1.482
  projection(r, F, width, size, base, v, high)
  part(0, base + size + 0.347, v + 0.062, width + 0.957, 0.489, 0.761, 0xbeb5a6, 'plaster')
  for (let i = -3; i <= 3; i++)
    passageLights(F, (i * (width - 0.514)) / 6, base + size + 0.102, v + 0.291)
  // Two mobile counters, one L-shaped demonstration station and one front bench.
  counter(F, -2.287, low, 2.515, 0.593, 1.403)
  counter(F, -1.139, low, 2.618, 1.566, 0.721)
  counter(F, 3.057, low, 2.495, 1.908, 0.737, 0.333)
  consoleDesk(F, -0.058, low, 3.749, 3.278, r.id)
  front(-0.081, 0.46, 4.243, 1.004, 0.816, 0.073, 0xb9ab84)
  front(-0.081, 0.079, 4.249, 1.006, 0.119, 0.078, 0x493b32)
  for (let i = -2; i <= 2; i++) addLight(...point(i * 2.529, 3.024), 2.573, 2.115, 1.144)
  houseEntry(r, F, high)
}
function offset(F, x) {
  return { point: (u, v) => F.point(x + u, v), part: (u, ...args) => F.part(x + u, ...args) }
}
export function studioStage(r, base, low, high, projection) {
  const compact = r.id === 'C9000'
  const { part, point } = offset(base, compact ? 0 : 0.785)
  const F = { part, point },
    w = compact ? 6.618 : 9.85,
    screen = compact ? 4.336 : 5.119
  part(0, (low + high) * 0.5, 0.087, w + 0.232, high - low - 0.05, 0.201, ivory, 'plaster')
  part(0, low + 1.36, 0.21, w, 2.698, 0.172, 0x464039, 'oak')
  part(0, low + 1.486, 0.308, w - 0.114, 1.807, 0.072, 0x282627, 'chalk')
  for (let j = -2; j <= 2; j++) part((j * w) / 5, low + 1.459, 0.352, 0.024, 1.737, 0.032, 0x514e49)
  part(0, low + 0.584, 0.324, w, 0.084, 0.273, wood, 'oak')
  part(0, low + 2.407, 0.311, w, 0.129, 0.119, wood, 'oak')
  part(0, low + 0.255, 0.29, w, 0.482, 0.167, compact ? blue : wood, compact ? 'inside' : 'oak')
  for (const q of [-1, 1]) {
    if (!compact) vent(F, q * 3.721, low + 3.48, 0.216, 0.562, 0.775)
    part(
      q * screen * 0.562,
      high - 0.835,
      0.868,
      0.298,
      0.598,
      0.315,
      ivory,
      'inside',
      q * 0.19,
      false,
      -0.276,
    )
    part(q * screen * 0.562, high - 0.411, 0.853, 0.036, 0.633, 0.037, 0x424546)
    part(q * w * 0.503, low + 2.257, 0.41, 0.124, 4.446, 0.253, 0x4e3930, 'oak')
  }
  const height = 0.5625 * screen
  const bottom = high - (compact ? 0.691 : 0.746) - height
  part(0, high - 0.27, 0.683, screen + 1.004, 0.459, 1.317, 0xb0a797, 'plaster')
  writingSurface(r, F, w - 0.207, 1.635, low + 1.481, 0.386)
  projection(r, F, screen, height, bottom, 0.449, high)
  consoleDesk(F, compact ? -0.44 : 0, low, compact ? 1.832 : 2.217, compact ? 1.846 : 2.355, r.id)
  // Two side doors lead onto the middle landing. The rear wall is continuous.
  for (const q of [-1, 1]) {
    const u = q * (compact ? 5.857 : 6.62),
      z = compact ? 6.559 : 9.834
    if (!inPolygon(...point(u, z), r.p)) continue
    const [x, v] = point(u, z)
    addLight(x, v, 1.56, 1.84, 0.732)
    part(u, 2.685, z, compact ? 1.751 : 1.992, 0.25, compact ? 1.111 : 1.385, 0x48362e, 'oak')
    passageLights(F, u, 2.563, z)
  }
}

const ceilingFinish = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
ceilingFinish.userData.shared = true

// Build a single set of curved surfaces per room. Each fold has a recessed
// rear edge and a lip towards the lecturer. The gradient approximates the
// reflected light from the continuous strip concealed above the next lip.
export function foldedCeiling(r, F, high, studio) {
  const { part, point } = F
  const large = r.id === 'C9001',
    compact = r.id === 'C9000'
  const halfWidth = large ? 11.17 : studio ? (compact ? 4.715 : 6.377) : 9.1
  const count = large ? 8 : studio ? (compact ? 4 : 5) : 7
  const end = large ? 25.04 : studio ? (compact ? 11.62 : 15.716) : 22.412
  const offset = studio ? 0.64 : 1.424
  const mid = studio && !compact ? 0.785 : 0
  const interval = (end - offset) / count
  const vertices = [],
    indices = [],
    colors = []
  const section = [
    [0, -0.053, 0.216],
    [0.013, -0.154, 0.341],
    [0.061, -0.152, 0.507],
    [0.423, -0.126, 0.715],
    [0.722, -0.063, 1.053],
    [0.913, 0.048, 1.928],
    [0.981, 0.135, 3.545],
    [1.005, 0.188, 4.191],
  ]
  const falloff = studio ? 0.051 : 0.087
  const beam = (x, i) => {
    const z = offset + i * interval
    const bow = Math.min(1, z / 9.5) * (studio ? 0.989 : 2.025)
    return z - bow * (x / halfWidth) ** 2
  }
  const level = (x, j) => high - 0.347 - falloff * j - 0.365 * (x / halfWidth) ** 2
  for (let j = 0; j < count; j++) {
    const h = studio
      ? j === 0
        ? compact
          ? 3.372
          : 5.112
        : halfWidth
      : j < 3
        ? large
          ? 4.889
          : 4.327
        : j === count - 1
          ? halfWidth - 0.429
          : halfWidth
    const pieces = 40
    const start = vertices.length / 3
    const cols = section.length
    for (let i = 0; i <= pieces; i++) {
      const x = h * ((2 * i) / pieces - 1),
        before = beam(x, j),
        after = beam(x, j + 1)
      for (const [k, [alpha, dy, energy]] of section.entries()) {
        const [px, pz] = point(mid + x, before * (1 - alpha) + after * alpha)
        const brightness = energy * (0.957 - 0.148 * (x / halfWidth) ** 2)
        vertices.push(px, level(x, j) + dy, pz)
        colors.push(brightness, brightness * 0.907, brightness * 0.762)
        if (i && k) {
          const b = start + i * cols + k
          indices.push(b - cols - 1, b - cols, b, b - cols - 1, b, b - 1)
        }
      }
    }
    const n = Math.ceil(h * 0.909)
    for (let i = -n; i <= n; i++) {
      const x = (h * i) / (n + 0.68),
        z = beam(x, j) + 0.721,
        y = level(x, j) - 0.182
      if (!inPolygon(...point(mid + x, z), r.p)) continue
      const [px, pz] = point(mid + x, z)
      if (i % 3 === 0) addLight(px, pz, 1.67, 2.823, 0.475)
      const track = j === 2 || j === 4 || j === 6
      if (track && i % 2 === 0) {
        part(mid + x, y - 0.164, z, 0.034, 0.464, 0.036, 0x5b554d)
        part(mid + x, y - 0.394, z - 0.012, 0.187, 0.207, 0.271, 0xe8ddca, 'inside', 0, false, -0.685)
        part(mid + x, y - 0.473, z - 0.119, 0.159, 0.161, 0.064, 0xffedcf, 'lit', 0, false, -0.685)
      } else {
        cyl(px, y + 0.015, pz, 0.082, 0.082, 0.061, 0x665f57, 'inside', 12)
        cyl(px, y - 0.017, pz, 0.066, 0.066, 0.009, 0xfff2da, 'lit', 12)
      }
    }
  }
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  mesh.setIndex(indices)
  addMesh(mesh, ceilingFinish, group('indoors'), false, false)
}
