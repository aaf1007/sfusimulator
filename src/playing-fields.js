// The levels are cut into the terrain in bake.py. A pitch's markings,
// equipment and collision shapes all use the same local axes.
import * as T from 'three'
import { PI, TAU, addMesh, box, canvasMap, geometry, group, sign } from './kit.js'
import { face } from './facade.js'
import { benches } from './garden.js'
import { terrain, block, floor, overhang } from './space.js'
import { outdoorCourts } from './bolton.js'

const paint = 0xfff9e8,
  frame = 0x394449,
  steel = 0xb6bbc0
function surface(x, z, yaw = 0) {
  return face(x, terrain(x, z), z, yaw)
}
function stripe(f, x, z, u, v, width = 0.093, color = paint) {
  const [a, y, b] = f.at(x, 0, z),
    [c, , d] = f.at(u, 0, v)
  box(
    (a + c) / 2,
    y + 0.023,
    (b + d) / 2,
    Math.hypot(u - x, v - z) + 0.016,
    0.012,
    width,
    color,
    'plain',
    Math.atan2(b - d, c - a),
  )
}
function lines(f, points, width, color) {
  for (let i = 1; i < points.length; i++) stripe(f, ...points[i - 1], ...points[i], width, color)
}
function outline(f, x, z, w, d, width, color) {
  lines(
    f,
    [
      [x, z],
      [x + w, z],
      [x + w, z + d],
      [x, z + d],
      [x, z],
    ],
    width,
    color,
  )
}
function arc(f, x, z, r, start = 0, end = TAU, width) {
  const n = Math.ceil((end - start) * Math.max(r, 4))
  const points = Array.from({ length: n + 1 }, (_, i) => {
    const a = start + ((end - start) * i) / n
    return [x + Math.cos(a) * r, z + Math.sin(a) * r]
  })
  lines(f, points, width)
}

// One repeating open mesh per group of nets. The uprights and borders
// remain solid and visible from beyond the range of the fine strands.
function netting(color) {
  const map = canvasMap(64, 64, (ctx) => {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, 4, 64)
    ctx.fillRect(0, 0, 64, 4)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  const material = new T.MeshLambertMaterial({ color, map, alphaTest: 0.18, side: T.DoubleSide })
  return function section() {
    const vertices = [],
      uv = [],
      indices = []
    function span([x, y, z], [u, , v], left, right = left) {
      const length = Math.hypot(u - x, v - z)
      const n = vertices.length / 3
      vertices.push(x, y, z, u, y, v, u, y + right, v, x, y + left, z)
      uv.push(0, 0, length * 13, 0, length * 13, right * 13, 0, left * 13)
      indices.push(n, n + 1, n + 2, n, n + 2, n + 3)
      const h = (left + right) / 2
      block((x + u) / 2, y + h / 2, (z + v) / 2, length, h, 0.066, Math.atan2(z - v, u - x))
    }
    function fence(f, points, h) {
      for (let i = 1; i < points.length; i++) {
        const [x, z] = points[i - 1],
          [u, v] = points[i]
        const n = Math.ceil(Math.hypot(u - x, v - z) / 3.8)
        span(f.at(x, 0, z), f.at(u, 0, v), h)
        f.tube([x, h, z], [u, h, v], 0.029, frame)
        for (let j = i === 1 ? 0 : 1; j <= n; j++) {
          const a = x + ((u - x) * j) / n,
            b = z + ((v - z) * j) / n
          f.tube([a, 0, b], [a, h + 0.043, b], 0.047, frame)
        }
      }
    }
    function finish() {
      addMesh(geometry(vertices, indices, null, uv), material, group('out'), false, true)
    }
    return { span, fence, finish }
  }
}

function tennis(mesh) {
  const centre = surface(-441.45, 226.55, 0.018)
  // Two paths from the north connect to the aisles between courts.
  mesh.fence(
    centre,
    [
      [-17.4, -19],
      [-31.85, -19],
      [-31.85, 19],
      [31.85, 19],
      [31.85, -19],
      [17.4, -19],
    ],
    3.05,
  )
  mesh.fence(
    centre,
    [
      [-13.5, -19],
      [13.5, -19],
    ],
    3.05,
  )
  centre.name('TENNIS COURTS', 0, 2.44, -18.93, 4.12, 0.62, '#183d44')
  sign('TENNIS COURTS', ...centre.at(0, 2.44, -19.07), 4.12, 0.62, PI + 0.018, '#183d44')
  for (const [x, yaw] of [
    [-464.08, 0.023],
    [-449.22, 0.004],
    [-433.98, 0],
    [-418.54, 0.009],
  ]) {
    const f = surface(x, 226.48, yaw)
    outline(f, -5.485, -11.885, 10.97, 23.77, 0.065)
    for (const side of [-1, 1]) {
      stripe(f, 4.115 * side, -11.885, 4.115 * side, 11.885, 0.058)
      stripe(f, -4.115, 6.4 * side, 4.115, 6.4 * side, 0.058)
      f.solid(6.39 * side, 0.55, 0, 0.105, 1.1, 0.105, frame, 'plain')
      mesh.span(f.at(0, 0, 0), f.at(side * 6.39, 0, 0), 0.914, 1.07)
      f.tube([0, 0.914, 0], [side * 6.39, 1.07, 0], 0.035, paint)
    }
    stripe(f, 0, -6.4, 0, 6.4, 0.058)
    f.part(0, 0.46, 0, 0.057, 0.92, 0.064, paint, 'plain')
  }
  mesh.finish()
}

function goal(mesh, x, z, yaw, small) {
  const f = surface(x, z, yaw)
  const w = small ? 2.76 : 3.66,
    h = small ? 2.01 : 2.44,
    d = small ? 1.19 : 1.83
  for (const s of [-1, 1]) {
    const a = w * s
    f.tube([a, 0, 0], [a, h, 0], 0.062, paint)
    f.tube([a, 0, d], [a, h, d], 0.035, steel)
    f.tube([a, h, 0], [a, h, d], 0.035, steel)
    f.tube([a, 0.041, 0], [a, 0.041, d], 0.035, steel)
    mesh.span(f.at(a, 0, 0), f.at(a, 0, d), h)
  }
  f.tube([-w, h, 0], [w, h, 0], 0.062, paint)
  f.tube([-w, h, d], [w, h, d], 0.035, steel)
  mesh.span(f.at(-w, 0, d), f.at(w, 0, d), h)
  overhang(...f.at(0, h, d / 2), 2 * w + 0.12, 0.12, d + 0.12, yaw)
}

function soccer(mesh, x, z, yaw, turf) {
  const f = surface(x, z, yaw)
  const r = turf ? 49.9 : 48,
    d = turf ? 32.22 : 30.5
  const color = turf ? paint : 0xd1d8bb
  outline(f, -r, -d, 2 * r, 2 * d, 0.12, color)
  stripe(f, 0, -d, 0, d, 0.12, color)
  arc(f, 0, 0, 9.15, 0, TAU, 0.12)
  for (const s of [-1, 1]) {
    const [u, , v] = f.at(s * r, 0, 0)
    goal(mesh, u, v, yaw + (s * PI) / 2, false)
    for (const [depth, half] of [
      [16.5, 20.16],
      [5.5, 9.16],
    ]) {
      const a = (r - depth) * s
      lines(
        f,
        [
          [s * r, -half],
          [a, -half],
          [a, half],
          [s * r, half],
        ],
        0.12,
        color,
      )
    }
    f.part((r - 11) * s, 0.026, 0, 0.26, 0.013, 0.26, color, 'plain')
    const mid = s === 1 ? PI : 0,
      sweep = Math.acos(5.5 / 9.15)
    arc(f, (r - 11) * s, 0, 9.15, mid - sweep, mid + sweep, 0.12)
  }
  mesh.finish()
}

function softball(mesh) {
  const f = surface(-705.4, 147.8, -0.012)
  const side = 18.29
  for (const s of [0, side])
    for (const v of [0, side]) {
      f.part(s, 0.055, v, 0.381, 0.096, 0.381, paint, 'plain')
    }
  f.part(9.25, 0.044, 9.25, 0.64, 0.058, 0.153, paint, 'plain')
  arc(f, 9.25, 9.25, 2.44)
  stripe(f, 0, 0, 60.5, 0)
  stripe(f, 0, 0, 0, 59.7)
  for (const s of [-1, 1]) outline(f, s * 1.46, -0.86, -s * 0.89, 1.99, 0.068)
  // The backstop leaves openings at both dugouts. Foul poles stand
  // at the two ends of the curved warning track.
  const field = surface(-700, 160)
  mesh.fence(
    field,
    [
      [4, -18.4],
      [-8.7, -18.4],
      [-12.75, -14.7],
      [-12.75, -3.3],
    ],
    4.72,
  )
  mesh.fence(
    field,
    [
      [23, -18.4],
      [55, -18.4],
      [54.6, 2.3],
      [51.2, 16.2],
      [46.1, 28.2],
      [42.1, 33.4],
      [32, 40.9],
      [19, 45.7],
      [3, 48.1],
      [-12.9, 48.1],
      [-12.9, 16.2],
    ],
    1.98,
  )
  for (const [u, v] of [
    [55, -11.5],
    [-6.1, 48.1],
  ])
    field.solid(u, 3.58, v, 0.152, 7.16, 0.152, 0xeead2c, 'plain')
  for (const [x, z, yaw] of [
    [-703.3, 139.15, 0],
    [-715.56, 151.13, PI / 2],
  ]) {
    const stand = surface(x, z, yaw)
    for (let n = 0; n < 4; n++) {
      const y = 0.13 + n * 0.221,
        v = 1.22 - 0.72 * n
      // Leave a stepped aisle at each end of the bleachers.
      const [a, h, b] = stand.at(0, y, v)
      stand.part(0, y / 2, v, 10.34, y, 0.72, steel, 'plain')
      floor(a, b, yaw ? 0.72 : 10.34, yaw ? 10.34 : 0.72, h)
      stand.solid(0, y + 0.43, v, 7.6, 0.093, 0.395, paint, 'plain')
      for (const u of [-3.39, 0, 3.39]) stand.part(u, y + 0.21, v, 0.143, 0.42, 0.314, frame, 'plain')
      for (const u of [-3.47, 3.47]) {
        const [x, eye, z] = stand.at(u, y + 1.18, v)
        benches.push({ x, z, y: eye, angle: yaw + PI, outdoor: true, stadium: true })
      }
    }
  }
  field.solid(31, 2.54, 41.15, 6.33, 1.75, 0.25, frame, 'plain')
  for (const u of [28.7, 33.3]) field.solid(u, 1.11, 41.15, 0.22, 2.22, 0.22, steel, 'plain')
  sign('BEEDIE FIELD', -669, terrain(-669, 201.15) + 2.55, 201, 5.9, 1.37, PI, '#95243b')
  mesh.finish()
}

function eastCourts() {
  for (const { x, z, yaw, width, length } of outdoorCourts) {
    const f = surface(x, z, yaw)
    const a = width / 2 - 0.26,
      b = length / 2 - 0.27
    outline(f, -a, -b, 2 * a, 2 * b)
    stripe(f, -a, 0, a, 0)
    arc(f, 0, 0, 1.07)
    if (length > 15)
      for (const s of [-1, 1]) {
        outline(f, -1.8, b * s, 3.6, -s * 5.72)
        arc(f, 0, (b - 5.72) * s, 1.8)
      }
  }
  const f = surface(755.59, 93.66, -0.219)
  outline(f, -13.86, -6.84, 27.72, 13.68, 0.137)
  stripe(f, 0, -6.84, 0, 6.84)
  arc(f, 0, 0, 1.38)
  for (const s of [-1, 1]) outline(f, s * 13.86, -1.36, -s * 2.32, 2.72)
}
export function playingFields() {
  const wire = netting(0x354047),
    white = netting(paint)
  tennis(wire())
  softball(wire())
  soccer(white(), -800.68, 140.1, 0.0026, true)
  soccer(white(), -576.18, 189.04, -0.0162, false)
  const goals = white()
  const ground = surface(635.81, -112.08, 0.235)
  // Two games run across the gravel at University Highlands. The four
  // goals sit in pairs along the long sides of the field.
  for (const u of [-19.4, 26]) {
    for (const s of [-1, 1]) {
      const [x, , z] = ground.at(u, 0, 24.65 * s)
      goal(goals, x, z, 0.235 + (s > 0 ? 0 : PI), true)
    }
  }
  goals.finish()
  eastCourts()
}
