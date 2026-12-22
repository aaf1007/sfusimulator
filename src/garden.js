import { skylineTrees, treeSize } from './canopy.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import {
  leaves,
  shape,
  scene,
  mat,
  group,
  rand,
  pick,
  random,
  box,
  spot,
  cyl,
  blob,
  beam,
  PI,
  TAU,
  tint,
  metal,
  timber,
  geometry,
  addMesh,
  C,
  sign,
  canvasMap,
} from './kit.js'
import { block, terrain } from './space.js'

const maples = [
  0xbd3725, 0xd04b1f, 0xf08a29, 0xdca92c, 0xb33528, 0xd85419, 0xf6ad35, 0xb94b28, 0x869333, 0x86973c,
]
export function deciduous(x, y, z, h = 9, color = pick(maples), slim = false) {
  const trunk = slim ? 0xa59979 : 0x584238,
    r = h * (slim ? 0.012 : 0.024),
    w = slim ? 0.105 : 0.38,
    clearance = Math.min(2.16, h * 0.56)
  block(x, y + 1, z, r * 1.6, 2, r * 1.6)
  beam([x, y, z], [x + 0.04 * h, y + 0.73 * h, z], r, trunk, 'bark', 0.24 * r, 9)
  for (let k = 0; k < 11; k++) {
    const a = k * 2.4,
      level = k / 11,
      rise = h * (0.42 + 0.51 * level + rand(-0.045, 0.045))
    const reach = h * w * (0.77 - 0.45 * level) * rand(0.66, 1)
    const s = h * w * (1 - 0.42 * level) * rand(0.44, 0.74)
    const b = Math.max(Math.min(2.4, h * 0.79), rise, clearance + s * 0.75)
    const dx = reach * Math.sin(a),
      dz = reach * Math.cos(a)
    const branch = [x + dx, y + b, z + dz]
    // Keep the low forks of the small courtyard maples above the path.
    const fork = Math.min(h * 0.68, Math.max(2.03, b * 0.47))
    beam([x + (0.04 * fork) / 0.73, y + fork, z], branch, 0.39 * r, trunk, 'bark', r * 0.13, 6)
    if (!slim)
      blob(
        ...branch,
        s * 0.75,
        s * 0.62,
        s * 0.73,
        tint(color, 0.56 + level * 0.42),
        'leaf',
        1,
        a,
        0.12 * k,
      )
    for (let j = 0; j < (slim ? 23 : 26); j++) {
      const a2 = rand(0, TAU),
        d = rand(0.18, 1.03) * s,
        scale = rand(0.72, 1.44) * s
      const endX = x + dx + d * Math.sin(a2),
        tip = b + rand(-0.65, 0.66) * s,
        endZ = z + dz + d * Math.cos(a2)
      // Leaf sprays rotate. Allow for their lowest corner, not just
      // the twig tip, especially above benches and stair landings.
      const width = scale * (slim ? 1.46 : 1.22)
      const height = slim ? h * rand(0.1, 0.2) : scale * 1.4
      const radius = Math.hypot(width, height) / 2
      const trim = Math.min(1, Math.max(0.5, (tip + radius - clearance) / (2 * radius)))
      const endY = y + Math.max(tip, clearance + radius * trim)
      if (j % 4 === 0) beam(branch, [endX, endY, endZ], 0.022, trunk, 'bark', 0.009, 4)
      leaves(
        endX,
        endY,
        endZ,
        width * trim,
        height * trim,
        tint(color, rand(0.71, 1.56) + level * 0.23),
        a2,
        rand(-0.86, 0.86),
        rand(-1.05, 1.05),
      )
    }
  }
  spot(x, y, z, h * w * 2.3, h * w * 2.3)
}
// Clipped shrubs have a dark continuous interior and separate sprays around
// the edges. Keep the visual overhang out of the walking and camera bounds.
const crownShape = new RoundedBoxGeometry(1, 1, 1, 2, 0.14)
export function hedge(x, z, w, d, height = 1.6, y = 0, color = 0x567538) {
  const along = w > d,
    length = Math.max(w, d),
    width = Math.min(w, d),
    axis = along ? 0 : PI / 2
  block(x, y + height / 2, z, w, height, d)
  shape(
    crownShape,
    x,
    y + height * 0.414,
    z,
    w - 0.092,
    height * 1.132,
    d - 0.092,
    tint(color, 0.751),
    'shrub',
  )
  spot(x, y, z, w * 1.35, d * 1.23)
  const step = 0.54,
    rows = Math.ceil(length / step),
    columns = Math.ceil(width / step)
  function tuft(u, h, v, a, t = 0) {
    const px = x + (along ? u : v) + rand(-0.075, 0.075),
      pz = z + (along ? v : u) + rand(-0.069, 0.069)
    const bright = rand(0.86, 1.343) * (0.691 + (0.484 * h) / height)
    const c = tint(color, bright)
    const s = rand(0.789, 1.172)
    blob(px, y + h, pz, 0.298 * s, 0.256 * s, 0.296 * s, c, 'shrub', 1, u * 0.711 + v, 0.079 * s)
    const ny = t < 0 ? 0.244 : 0,
      over = ny ? 0 : 0.314
    const dx = over * Math.sin(a + axis),
      dz = over * Math.cos(a + axis) * (along ? 1 : -1)
    leaves(
      px + dx,
      y + h + ny,
      pz + dz,
      0.721 * s,
      0.749 * s,
      tint(c, 1.198),
      a + axis + rand(-0.62, 0.62),
      t + rand(-0.488, 0.371),
      rand(-2, 2),
    )
  }
  for (let i = 0; i < rows; i++) {
    const u = ((i + 0.5 - rows / 2) * length) / rows
    for (let j = 0; j < columns; j++) {
      const v = ((j + 0.5 - columns / 2) * width) / columns
      tuft(u, height - rand(0.137, 0.28), v, 0, -PI / 2)
    }
    for (let side of [-1, 1])
      for (let j = 0; j < Math.ceil(height / 0.592); j++) {
        const h = rand(0.147, 0.423) + 0.553 * j
        if (h > height - 0.11) continue
        tuft(u + rand(-0.1, 0.1), h, side * (width * 0.5 - 0.265), side === 1 ? 0 : PI)
      }
  }
  for (let side of [-1, 1])
    for (let j = 0; j < columns; j++) {
      const v = ((j + 0.5 - columns / 2) * width) / columns
      for (let k = 0.324; k < height - 0.118; k += 0.56)
        tuft(side * (length / 2 - 0.221), k, v, (side * PI) / 2)
    }
}
export const benches = []
export function bench(x, y, z, yaw = 0, length = 3, back = false) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  function part(u, v, h, w, d, t, col) {
    box(x + c * u + s * v, y + h, z - s * u + c * v, w, t, d, col, 'plain', yaw)
  }
  for (const a of [-1, 1]) part(length * 0.38 * a, 0, 0.21, 0.13, 0.53, 0.42, 0x837d73)
  for (let i = -2; i <= 2; i++)
    part(0, i * 0.137, 0.44, length, 0.124, 0.083, i % 2 ? 0xa76b3d : 0xb77b48)
  if (back) {
    for (let a of [-1, 1]) part(length * 0.38 * a, -0.28, 0.67, 0.06, 0.08, 0.51, metal)
    for (let i = 0; i < 3; i++) part(0, -0.28, 0.68 + i * 0.12, length, 0.07, 0.1, timber)
  }
  const count = Math.max(2, Math.floor(length / 0.8))
  for (let i = 0; i < count; i++) {
    const offset = (i + 0.5 - count / 2) * 0.802
    const toward = (x + 30.64) * s + z * c
    const angle = back
      ? yaw + PI
      : Math.abs(x) < 58
        ? yaw + (toward > 0 ? 0 : PI)
        : yaw + (z * c > 0 ? 0 : PI)
    benches.push({ x: x + c * offset, y: y + 1.18, z: z - s * offset, angle, outdoor: true })
  }
  block(x, y + 0.26, z, length, 0.52, 0.68, yaw)
  spot(x, y, z, (Math.abs(c) * length + 0.8) * 1.18, (Math.abs(s) * length + 0.8) * 1.18)
}
export function bin(x, y, z) {
  cyl(x, y + 0.45, z, 0.31, 0.29, 0.9, 0x32434b, 'plain', 10)
  cyl(x, y + 0.91, z, 0.32, 0.33, 0.12, 0x66767a)
  cyl(x, y + 0.974, z, 0.23, 0.23, 0.02, 0x161816)
  block(x, y + 0.46, z, 0.56, 0.93, 0.56)
  spot(x, y, z, 1.35, 1.35)
}
export function lamp(x, y, z, h = 4.2) {
  cyl(x, y + h / 2, z, 0.052, 0.082, h, metal)
  cyl(x, y + h, z, 0.34, 0.15, 0.22, 0xffe5aa, 'lit')
  cyl(x, y + h + 0.17, z, 0.14, 0.4, 0.17, metal)
  block(x, y + 1, z, 0.17, 2, 0.17)
}
export { planting as flowers } from './botany.js'
// Every tree is placed once in the survey grid. The camera repacks only the nearby
// grid cells into three levels of detail, keeping the draw count nearly constant.
const firs = [0x447358, 0x416c55, 0x386159, 0x578063, 0x577353, 0x64774f]
const mixed = [0x7a8d3c, 0x617f4b, 0x597638, 0x8e934a, 0x977640, 0x7a884b, 0xb69b41, 0xad6d38, 0x547e4e]
function forestModel(pine, lod) {
  const p = [],
    rgb = [],
    leaves = [],
    colors = [],
    uv = []
  function face(a, b, c, color, bark) {
    p.push(...a, ...b, ...c)
    for (let j = 0; j < 3; j++) rgb.push(color, bark ? -1 : color, color)
  }
  function branch(a, b, r, s, n, color = 0.9) {
    const d = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const u = new T.Vector3(0, 0, 1).cross(d).normalize(),
      v = d.clone().cross(u).normalize()
    const point = (p, k, r) =>
      p.map(
        (x, i) =>
          x +
          r *
            (u.getComponent(i) * Math.cos((TAU * k) / n) + v.getComponent(i) * Math.sin((TAU * k) / n)),
      )
    for (let k = 0; k < n; k++) {
      let f = color * rand(0.72, 1.07)
      const l = point(a, k, r),
        h = point(b, k, s),
        j = point(a, k + 1, r)
      face(l, j, h, f, true)
      if (s) face(j, point(b, k + 1, s), h, f, true)
    }
  }
  function crown(x, y, z, r, h, n, rot, col) {
    const a = [x, y - h * 0.85, z],
      b = [x, y + h, z],
      low = [],
      high = []
    for (let k = 0; k < n; k++) {
      let u = rot + (k * TAU) / n,
        v = u + (0.4 * TAU) / n
      let w = r * rand(0.8, 1.2)
      low.push([x + Math.sin(u) * w, y + rand(-0.36, 0) * h, z + Math.cos(u) * w])
      high.push([x + Math.sin(v) * w * 0.72, y + rand(0.38, 0.74) * h, z + Math.cos(v) * w * 0.72])
    }
    for (let k = 0; k < n; k++) {
      let i = (k + 1) % n,
        base = rand(0.8, 1.1) * col
      face(a, low[i], low[k], 0.56 * base)
      face(low[k], low[i], high[k], base * 0.81)
      face(high[k], low[i], high[i], base * 0.98)
      face(high[k], high[i], b, base * 1.15)
    }
  }
  function spray(x, y, z, w, h, a, pitch, roll, c) {
    const e = new T.Euler(pitch, a, roll, 'YXZ'),
      center = new T.Vector3(x, y, z)
    const q = (i, j) => new T.Vector3(i * w * 0.5, j * h * 0.5, 0).applyEuler(e).add(center).toArray()
    const l = q(-1, -1),
      b = q(1, -1),
      r = q(1, 1),
      t = q(-1, 1)
    leaves.push(...l, ...b, ...r, ...l, ...r, ...t)
    for (let i = 0; i < 6; i++) colors.push(c, c, c)
    uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1)
  }
  const near = lod === 2
  branch([0, -0.02, 0], [0.012, pine ? 0.97 : 0.74, 0.015], pine ? 0.015 : 0.021, 0.003, near ? 7 : 5)
  if (pine) {
    const tiers = near ? 14 : 9
    for (let u = 0; u < tiers; u++) {
      const f = u / tiers,
        h = 0.15 + 0.8 * f,
        r = (0.207 - 0.162 * f) * (0.88 + 0.16 * Math.sin(u * 2))
      const n = near ? 9 : 6
      for (let i = 0; i < n; i++) {
        let a = u * 2.4 + (i * TAU) / n
        let point = (a, r, h) => [Math.sin(a) * r, h, Math.cos(a) * r]
        const rad = r * rand(0.77, 1.17),
          v = h + rand(-0.054, 0.047)
        const bot = point(a, rad * 0.781, v),
          end = point(a + TAU / n, r * 0.842, h)
        const top = [0.013, Math.min(1.04, h + 0.139 + 0.123 * (1 - f)), 0.01]
        face(bot, end, top, rand(0.57, 0.95) + 0.27 * f)
        if (near || i % 2 === 0) {
          if (near && i % 3 === 0) branch([0, h + 0.05, 0], bot, 0.0033, 0, 3)
          for (let j = 0; j < (near ? 2 : 1); j++) {
            const q = a + (TAU / n) * j * 0.54
            const pos = point(q, rad * (j ? 0.87 : 0.71), v + (j ? 0.007 : 0.051))
            spray(
              ...pos,
              rad * 1.278,
              rad * 1.516,
              q,
              rand(0.67, 1.36),
              rand(-0.32, 0.32),
              rand(0.68, 1.22) + 0.37 * f,
            )
          }
        }
      }
    }
  } else {
    crown(0.02, 0.694, 0, 0.237, 0.275, 7, 0, 1.04)
    const n = near ? 12 : 8
    for (let i = 0; i < n; i++) {
      const a = i * 2.393,
        f = i / n,
        s = Math.sin(a),
        c = Math.cos(a),
        d = rand(0.155, 0.233) * (1.04 - f * 0.44)
      const x = s * d,
        z = c * d,
        y = 0.476 + f * 0.32 + rand(-0.049, 0.058),
        r = rand(0.141, 0.209) * (1.1 - f * 0.33)
      if (near || i % 2 === 0) branch([0, 0.243 + 0.22 * f, 0], [x, y, z], 0.0095, 0.002, near ? 4 : 3)
      crown(x, y, z, r * 0.896, r * 0.947, near ? 6 : 5, a, 0.58 + 0.479 * f)
      for (let j = 0; j < (near ? 18 : 8); j++) {
        const u = j * 2.425,
          dist = r * rand(0.6, 1.28),
          h = rand(-0.83, 0.87) * r
        const e = x + dist * Math.sin(u),
          b = y + h,
          v = z + dist * Math.cos(u)
        if (near && j % 6 === 0) branch([x, y, z], [e, b, v], 0.0023, 0, 3)
        spray(
          e,
          b,
          v,
          r * rand(1.13, 1.76),
          r * rand(1.28, 2.16),
          u,
          rand(-1.03, 1.03),
          rand(-1.11, 1.11),
          rand(0.9, 1.55) + 0.46 * f,
        )
      }
    }
  }
  return [geometry(p, null, rgb), geometry(leaves, null, colors, uv)]
}
function needleMap() {
  return canvasMap(256, 256, (ctx) => {
    function stem(a, b, u, v, n, w) {
      ctx.beginPath()
      ctx.moveTo(a, b)
      ctx.lineTo(u, v)
      ctx.strokeStyle = n === 0 ? '#c5ccbb' : '#a59f8d'
      ctx.lineWidth = w
      ctx.lineCap = 'round'
      ctx.stroke()
      if (!n) return
      for (let i = 0; i < 12; i++)
        for (let q of [-1, 1]) {
          const t = i / 12,
            dx = u - a,
            dy = v - b,
            x = a + t * dx,
            y = b + t * dy,
            d = rand(0.13, 0.36) * (1 - t * 0.55)
          stem(x, y, x + d * (dx * 0.91 + q * dy), y + d * (dy * 0.91 - q * dx), n - 1, w * 0.66)
        }
    }
    for (let q = -1; q <= 1; q++) stem(128, 2, 128 + q * 70, 240 - 32 * Math.abs(q), 2, 4.8)
  })
}
export function forest(data, atlas, stands) {
  const tiles = new Map(),
    obj = new T.Object3D()
  const root = group('forest')
  const solid = mat('leaf').clone()
  solid.vertexColors = true
  solid.onBeforeCompile = (shader) => {
    mat('leaf').onBeforeCompile(shader)
    shader.vertexShader = shader.vertexShader.replace(
      '#include <color_vertex>',
      '#include <color_vertex>\nif(color.g<0.0)vColor.rgb=vec3(.146,.092,.061)*color.r;',
    )
  }
  solid.customProgramCacheKey = () => 'canopy'
  const details = [0, 1].map((pine) => {
    const m = mat('spray').clone()
    m.onBeforeCompile = mat('spray').onBeforeCompile
    m.customProgramCacheKey = () => 'distantLeaf'
    m.vertexColors = true
    if (pine) m.map = needleMap()
    return m
  })
  const collections = []
  for (let lod = 1; lod < 3; lod++)
    for (let pine = 0; pine < 2; pine++) {
      const pair = forestModel(pine, lod),
        cap = lod === 2 ? 890 : 4200
      const meshes = pair
        .map((g, j) => {
          if (!g) return
          const m = new T.InstancedMesh(g, j ? details[pine] : solid, cap)
          m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3 * cap), 3)
          m.instanceMatrix.setUsage(T.DynamicDrawUsage)
          m.instanceColor.setUsage(T.DynamicDrawUsage)
          m.frustumCulled = false
          m.count = 0
          m.castShadow = lod > 0 && !j
          m.receiveShadow = lod > 0
          root.add(m)
          return m
        })
        .filter(Boolean)
      collections.push({ meshes, cap, i: 0 })
    }
  for (const [x, z, height, pine] of data) {
    const key = Math.floor(x / 78) + Math.floor(z / 78) * 1024
    if (!tiles.has(key))
      tiles.set(key, { x: Math.floor(x / 78) * 78 + 39, z: Math.floor(z / 78) * 78 + 39, points: [] })
    const [h, crown] = treeSize(x, z, height)
    const width = rand(0.81, 1.21) * crown,
      y = terrain(x, z),
      angle = rand(0, TAU)
    obj.position.set(x, y - 0.12, z)
    obj.scale.set(width, h, width)
    obj.rotation.y = angle
    obj.updateMatrix()
    const color = C(pick(pine ? firs : h > 13 ? mixed : [...mixed, ...maples]))
    // Keep the random sequence stable when a point is excluded.
    if (!h) continue
    stands.push([x, y - 0.12, z, h, width, 4 * pine + Math.floor((angle * 4) / TAU), color])
    const transform = new Float32Array(obj.matrix.elements)
    // Preserve nearby leaves on a low flyover. Tall trees still fill a
    // sizable part of the screen across a road, so keep them detailed longer.
    const detailScale = Math.max(1, Math.min(1.48, h / 14))
    tiles.get(key).points.push({ x, y: y - 0.12 + h / 2, z, pine, transform, color, detailScale })
    if (x > -1200 && x < 960 && z > -441 && z < 736) block(x, y + 1, z, h * 0.031, 2, h * 0.031)
  }
  const outline = skylineTrees(root, atlas, stands)
  let lastX = Infinity,
    lastY = Infinity,
    lastZ = Infinity,
    lastQuality
  return (x, y, z, quality) => {
    if ((lastX - x) ** 2 + (lastY - y) ** 2 + (lastZ - z) ** 2 < 36 && quality === lastQuality) return
    lastX = x
    lastY = y
    lastZ = z
    lastQuality = quality
    // Both passes measure the same 3D distance to the middle of each tree.
    // A flyover can thus use the canopy atlas even directly above a stand.
    const limit = quality === 'Performance' ? 99 : quality === 'High' ? 222 : 149
    const near = quality === 'Performance' ? 41 : quality === 'High' ? 100 : 64
    outline(x, y, z, limit)
    for (let values of collections) values.i = 0
    for (const tile of tiles.values()) {
      if ((tile.x - x) ** 2 + (tile.z - z) ** 2 > (limit + 64) ** 2) continue
      for (let point of tile.points) {
        const d = (point.x - x) ** 2 + (point.y - y) ** 2 + (point.z - z) ** 2
        if (d >= limit * limit) continue
        const close = collections[2 + point.pine]
        const full = d < (near * point.detailScale) ** 2 && close.i < close.cap
        const batch = full ? close : collections[point.pine]
        if (batch.i >= batch.cap) continue
        for (let m of batch.meshes) {
          m.instanceMatrix.array.set(point.transform, batch.i * 16)
          m.setColorAt(batch.i, point.color)
        }
        batch.i++
      }
    }
    for (const { i, meshes } of collections)
      for (const m of meshes) {
        m.count = i
        for (const [a, n] of [
          [m.instanceMatrix, 16],
          [m.instanceColor, 3],
        ]) {
          a.clearUpdateRanges()
          if (i) {
            a.addUpdateRange(0, i * n)
            a.needsUpdate = true
          }
        }
      }
  }
}
