import * as T from 'three'
import { cyl, shape, spot, beam, PI } from './kit.js'
import { block, arcDepth, inPolygon } from './space.js'
import { consoleDesk } from './presentation.js'
import { writingSurface } from './boards.js'
import { addLight } from './illumination.js'

const shell = 0x303035,
  ash = 0x404142,
  metal = 0x5b5c59,
  oak = 0xb28052,
  ivory = 0xf3ede4,
  ink = 0x202328
// The moulded lecture chair has a curved back with a handhold at its base.
function chairBack() {
  const path = new T.Shape()
  path.moveTo(-0.48, -0.46)
  path.lineTo(-0.496, 0.279)
  path.quadraticCurveTo(-0.48, 0.501, -0.27, 0.497)
  path.lineTo(0.27, 0.497)
  path.quadraticCurveTo(0.48, 0.501, 0.496, 0.279)
  path.lineTo(0.48, -0.46)
  path.closePath()
  const opening = new T.Path()
  opening.moveTo(-0.393, -0.102)
  opening.quadraticCurveTo(0, -0.289, 0.393, -0.102)
  opening.lineTo(0.396, -0.247)
  opening.quadraticCurveTo(0, -0.414, -0.396, -0.247)
  opening.closePath()
  path.holes.push(opening)
  const geometry = new T.ExtrudeGeometry(path, {
    depth: 0.46,
    bevelSegments: 2,
    bevelSize: 0.018,
    bevelThickness: 0.118,
    curveSegments: 5,
  })
  const pts = geometry.attributes.position
  for (let i = 0; i < pts.count; i++) {
    const x = pts.getX(i),
      y = pts.getY(i)
    pts.setZ(i, pts.getZ(i) - 0.18 - 2.64 * x * x - 0.476 * (y - 0.228) ** 2)
  }
  geometry.computeVertexNormals()
  return geometry
}
const back = chairBack()
const pad = new T.SphereGeometry(0.5, 12, 7)
export function plasticSeat(r, F, field, x, y, z, angle, w, last) {
  const yaw = r.fit[2] + angle,
    c = Math.cos(angle),
    s = Math.sin(angle)
  const [px, pz] = F.point(x, z)
  const piece = (u, h, v, width, height, depth, col, m = 'inside', pitch = 0) =>
    F.part(
      x + c * u + s * v,
      y + h,
      z - s * u + c * v,
      width,
      height,
      depth,
      col,
      m,
      angle,
      false,
      pitch,
    )
  const n = Math.min(0.503, w - 0.074)
  shape(
    back,
    px + Math.sin(yaw) * 0.177,
    y + 0.696,
    pz + Math.cos(yaw) * 0.177,
    n,
    0.481,
    0.091,
    shell,
    'polymer',
    yaw,
    0.116,
  )
  shape(
    pad,
    px - Math.sin(yaw) * 0.015,
    y + 0.462,
    pz - Math.cos(yaw) * 0.015,
    n,
    0.117,
    0.489,
    shell,
    'polymer',
    yaw,
    -0.092,
  )
  piece(0, 0.367, 0.025, n * 0.769, 0.096, 0.312, ash)
  piece(0, 0.216, 0.069, 0.106, 0.443, 0.107, 0x25272b)
  piece(0, 0.043, 0.056, 0.253, 0.066, 0.31, ash)
  piece(0, 0.302, 0.138, 0.073, 0.294, 0.077, metal)
  for (const sign of last ? [-1, 1] : [-1]) {
    const u = sign * w * 0.49
    piece(u, 0.427, -0.053, 0.053, 0.461, 0.324, oak, 'oak')
    piece(u + sign * 0.026, 0.433, -0.043, 0.042, 0.41, 0.319, 0x28282c, 'polymer')
    piece(u, 0.658, -0.062, 0.062, 0.051, 0.361, shell, 'polymer')
    piece(u, 0.348, 0.013, 0.049, 0.12, 0.288, ash)
  }
  spot(px, y, pz, w * 1.126, 0.648, yaw)
  field.push({ x: px, y: y + 1.177, z: pz, angle: yaw, room: r })
}
export function caseDesk(r, F, field, x, y, z, angle, w, last) {
  const yaw = r.fit[2] + angle,
    c = Math.cos(angle),
    s = Math.sin(angle)
  const [px, pz] = F.point(x, z)
  const piece = (u, h, v, width, height, depth, col, m = 'inside', pitch = 0) =>
    F.part(
      x + c * u + s * v,
      y + h,
      z - s * u + c * v,
      width,
      height,
      depth,
      col,
      m,
      angle,
      false,
      pitch,
    )
  const centre = -0.572
  piece(0, 0.761, centre, w + 0.12, 0.069, 0.449, 0xe1ba8a, 'birch')
  piece(0, 0.442, centre - 0.206, w + 0.052, 0.591, 0.075, 0xbc8954, 'oak')
  piece(0, 0.711, centre - 0.231, w + 0.091, 0.056, 0.063, 0x985f31, 'oak')
  const [dx, dz] = F.point(x + s * centre, z + c * centre)
  block(dx, y + 0.382, dz, w + 0.018, 0.764, 0.412, yaw)
  const [ox, oz] = F.point(x + s * (centre - 0.074), z + c * (centre - 0.074))
  cyl(ox, y + 0.801, oz, 0.037, 0.037, 0.011, ash, 'inside', 9)
  if (last || Math.abs(x) < 1.306) piece(0, 0.418, centre, 0.041, 0.728, 0.397, 0x9e723e, 'oak')
  piece(0, 0.465, 0, 0.447, 0.099, 0.43, 0x9f383f, 'upholstery')
  piece(0, 0.708, 0.161, 0.467, 0.426, 0.098, 0xa6393c, 'upholstery', 0.127)
  piece(0, 0.212, 0, 0.079, 0.373, 0.082, 0x303337)
  piece(0, 0.057, 0, 0.424, 0.06, 0.343, metal)
  field.push({ x: px, y: y + 1.176, z: pz, angle: yaw, room: r, desk: true })
}
function viewer(F, x, y, z, yaw = 0, back = false) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw)
  const face = (v, w, h, col, m, dy = 0) =>
    F.part(x + s * v, y + dy, z + c * v, w, h, 0.049, col, m, yaw)
  face(0, 1.396, 0.821, 0x1f2025)
  face(0.037, 1.305, 0.726, back ? 0x202431 : 0x3d627b, back ? 'inside' : 'lit')
  if (!back) {
    face(0.068, 1.237, 0.024, 0x88b6d4, 'lit', -0.284)
    face(0.068, 0.2, 0.117, 0xb21d37, 'lit', 0.129)
  }
}
export function managementWalls(r, F, mid, w, h, low, dir, end, rear) {
  const { part, point } = F
  const wood = r.id === '3210',
    business = r.id === '3260' || r.id === '3520'
  const n = Math.max(1, Math.round(w / (wood ? 2.017 : 2.545)))
  const col = wood ? 0xc9ab87 : business ? 0x7c8080 : 0x929898
  const h0 = h + low
  for (let i = 0; i < n; i++) {
    const x = mid + w * ((i + 0.5) / n - 0.5)
    part(x, low + h * 0.5, 0.092 * dir, w / n - 0.016, h - 0.093, 0.038, col, 'washWall')
    if (w / n < 1.49) continue
    const [px, pz] = point(x, dir * 0.411)
    addLight(px, pz, 1.075, 1.21, 1.375)
    part(x, h0 - 0.154, 0.257 * dir, 0.128, 0.245, 0.121, 0x434547)
    part(x, h0 - 0.281, 0.273 * dir, 0.116, 0.027, 0.108, 0xfff4dc, 'lit')
  }
  part(mid, low + 0.114, 0.131 * dir, w, 0.173, 0.092, 0x565755)
  if (rear && end && w > 2.78) {
    const size = Math.min(2.379, w * 0.49)
    part(mid, 2.232, 0.138 * dir, size + 0.125, 1.287, 0.11, 0x454643)
    part(mid, 2.232, 0.216 * dir, size, 1.19, 0.061, 0x7c8074, 'shell')
    part(mid, 2.093, 0.263 * dir, size * 0.96, 0.748, 0.032, 0x929587, 'shell')
    part(mid, 1.61, 0.257 * dir, size + 0.179, 0.058, 0.162, ivory)
    if (w > 5.4) viewer(F, mid - w * 0.395, 2.429, 0.221 * dir, dir === 1 ? 0 : PI)
  }
}
function safetyRail(F, low, r) {
  const row = r.arcs[1],
    { point, part } = F
  const y = low + r.fit[5] * 1.38
  const path = []
  for (let j = -5; j <= 5; j++) {
    const x = j * 0.815,
      z = arcDepth(row, x) - 0.018
    path.push([x, z])
    part(x, y + 0.484, z, 0.04, 1.236, 0.04, ivory)
  }
  path.unshift([-4.075, 5.31])
  path.push([4.075, 5.31])
  for (let i = 1; i < path.length; i++) {
    const a = point(...path[i - 1]),
      b = point(...path[i])
    beam([a[0], y + 1.082, a[1]], [b[0], y + 1.082, b[1]], 0.027, ivory, 'inside')
    const x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2
    block(
      x,
      y + 0.481,
      z,
      Math.hypot(b[0] - a[0], b[1] - a[1]),
      1.171,
      0.072,
      Math.atan2(a[1] - b[1], b[0] - a[0]),
    )
  }
  for (const q of [-1, 1]) part(q * 4.075, y + 0.612, 5.31, 0.042, 0.975, 0.042, ivory)
}
export function managementStage(r, F, high, low, projection) {
  const { point, part } = F,
    wide = r.id === '3520',
    large = wide || r.id === '3260',
    split = r.id === '3210'
  const width = r.fit[3],
    length = r.fit[4]
  const b = Math.min(width * 0.883, wide ? 7.632 : large ? 6.152 : split ? 4.512 : 5.37)
  const height = high - low
  const screen = Math.min(b + 0.284, wide ? 6.348 : large ? 5.34 : split ? 4.214 : 3.661)
  const sh = Math.min(screen * 0.5625, height - 1.269)
  const centre = low + 1.657
  part(0, low + height * 0.5, 0.103, b + 0.476, height - 0.057, 0.173, 0x8a908f, 'plaster')
  part(0, centre, 0.214, b + 0.119, 1.544, 0.074, 0xbdbdb8)
  part(0, centre, 0.27, b, 1.457, 0.044, 0x2a2e32, 'chalk')
  part(0, low + 0.879, 0.348, b + 0.127, 0.073, 0.21, 0xb3b5af)
  for (let i = -3; i <= 3; i++) {
    part(i * b * 0.124, low + 0.453, 0.202, 0.11, 0.144, 0.048, 0x6f6c65)
    for (const s of [-1, 1]) part(i * b * 0.124 + s * 0.018, low + 0.47, 0.233, 0.011, 0.036, 0.02, ink)
  }
  writingSurface(r, F, b - 0.063, 1.396, centre, 0.306)
  projection(r, F, screen, sh, high - sh - (large ? 0.771 : 0.452), 0.381, high)
  const z = wide ? 2.574 : large ? 2.189 : split ? 1.816 : 1.382
  const desk = wide ? 2.704 : large ? 2.573 : split ? 2.095 : 1.754
  consoleDesk(F, large ? -0.114 : 0, low, z, desk, r.id)
  if (split) {
    viewer(F, -2.574, 2.464, 9.745, PI - 0.46, true)
    viewer(F, 3.592, 2.282, 10.657, PI + 0.282)
  }
  if (r.id === '3260') {
    const angle = PI + 0.112
    viewer(F, 2.611, 2.503, 12.071, angle)
    const v = 11.766
    part(-2.32, 2.521, v, 2.235, 1.396, 0.106, ash, 'inside', -0.244)
    part(-2.305, 2.521, v - 0.075, 2.138, 1.267, 0.041, 0x777e70, 'shell', -0.244)
  }
  if (wide) {
    safetyRail(F, low, r)
    for (const q of [-1, 1]) {
      viewer(F, q * 7.023, 2.494, 14.392, PI + q * 0.192, true)
      for (let i = 0; i < 3; i++) {
        const [x, pz] = point(q * 5.137, 16.306 + i * 1.113)
        cyl(x, 2.623, pz, 0.094, 0.094, 0.057, 0xfff1dd, 'lit', 12)
      }
      part(q * 5.143, 2.92, 17.601, 1.843, 0.526, 4.47, 0x9e9b8b, 'plaster')
      F.label('EXIT', q * 5.137, 2.936, 15.101, 0.562, 0.206, '#973a37', '#fff', PI)
    }
  }
  const [fx, fz] = point(0, z)
  addLight(fx, fz, 3.173, 2.76, 1.356)
  for (let i = 1; i <= 7; i++) {
    const v = (length * i) / 8
    for (const j of [-2, -1, 0, 1, 2]) {
      const x = j * (large ? 2.863 : 1.596)
      const [px, pz] = point(x, v)
      if (i % 3 !== 2 || Math.abs(j) > 1 || !inPolygon(px, pz, r.p)) continue
      cyl(px, high - 0.024, pz, 0.181, 0.181, 0.038, 0x7c7d7b, 'inside', 14)
      cyl(px, high - 0.056, pz, 0.139, 0.139, 0.044, 0xb1afa7, 'inside', 14)
      cyl(px, high - 0.076, pz, 0.08, 0.08, 0.035, 0x777777, 'inside', 14)
    }
  }
}
