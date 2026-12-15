// Academic Quadrangle teaching rooms. The corridor wall often carries a
// second set of marker boards between the two leaves. On the other side a
// shallow wood enclosure conceals the rollers above the strip of glazing.
import { PI, cyl, spot } from './kit.js'
import { writingSurface } from './boards.js'
import { aqTabletPlans } from './seminars.js'
import { inPolygon } from './space.js'
import { devices } from './classrooms.js'
import { addLight } from './illumination.js'

const rail = 0x855531,
  alum = 0xb5b2a6,
  black = 0x2a2a28,
  cream = 0xf7f3e6,
  grey = 0x797e7e
export function strip(F, u, v, w, height, colour, frame, white, n = 2) {
  const { part } = F
  const h = height,
    y = 1.594
  part(u, y, v, w + 0.083, h + 0.072, 0.068, frame)
  part(u, y, v + 0.042, w, h, 0.039, colour, white ? 'boardEnamel' : 'chalk')
  for (let j = 1; j < n; j++) part(u + w * (j / n - 0.5), y, v + 0.069, 0.029, h + 0.036, 0.021, alum)
  part(u, y - h / 2 - 0.054, v + 0.011, w + 0.085, 0.117, 0.092, rail, 'oak')
  part(u, y - h / 2 + 0.008, v + 0.088, w + 0.051, 0.034, 0.146, alum)
  for (let j = 0; j < 3; j++)
    part(
      u - w * 0.285 + 0.146 * j,
      y - h * 0.5 + 0.044,
      v + 0.112,
      0.123,
      0.023,
      0.021,
      white ? [0x2d3647, 0x242424, 0xbf2d27][j] : cream,
    )
  part(u + w * 0.33, y - h * 0.5 + 0.063, v + 0.109, 0.13, 0.063, 0.074, 0x757771)
}

function ceiling(room, F, high) {
  const { part, point } = F
  const [x, z, a, , d] = room.fit
  const [u, v, w, l] = room.usable
  const across = Math.abs(Math.sin(a)) > 0.74
  const dx = across ? l : w,
    dz = across ? w : l
  const cx = (u - x) * Math.cos(a) - (v - z) * Math.sin(a)
  const cz = (u - x) * Math.sin(a) + (v - z) * Math.cos(a)
  const cols = Math.max(2, Math.round(dx / 2.382)),
    rows = Math.max(2, Math.round(dz / 2.195))
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const xx = cx + dx * ((i + 0.5) / cols - 0.5),
        zz = cz + dz * ((j + 0.5) / rows - 0.5)
      if (Math.abs(xx) < 0.558 && Math.abs(zz - 0.58 * d) < 0.679) continue
      part(xx, high - 0.026, zz, 0.632, 0.04, 0.632, alum)
      part(xx, high - 0.047, zz, 0.579, 0.012, 0.576, 0xfff8e6, 'lit')
      for (const t of [-1, 1]) part(xx + t * 0.186, high - 0.056, zz, 0.006, 0.004, 0.569, 0xe2ded2)
      if (i === 1 && !(j % 2)) {
        const [ox, oz] = point(xx + 0.815, zz + 0.179)
        cyl(ox, high - 0.027, oz, 0.193, 0.161, 0.045, 0x646663, 'inside', 16)
        for (let k = 0; k < 3; k++)
          cyl(
            ox,
            high - 0.048 - k * 0.012,
            oz,
            0.126 - 0.038 * k,
            0.152 - k * 0.035,
            0.028,
            0xd1cec2,
            'inside',
            16,
          )
      }
    }
}

function overhead(F, u, v) {
  const { part, point } = F
  for (const h of [0.115, 0.433, 0.817]) part(u, h, v, 0.582, 0.047, 0.47, black)
  for (const q of [-1, 1]) {
    for (const t of [-1, 1]) {
      part(u + 0.258 * q, 0.459, v + 0.198 * t, 0.029, 0.774, 0.031, black)
      part(u + 0.258 * q, 0.063, v + 0.198 * t, 0.059, 0.085, 0.076, 0x3a3938)
    }
    part(u + q * 0.265, 0.518, v, 0.018, 0.031, 0.43, grey)
  }
  part(u, 0.951, v, 0.459, 0.231, 0.405, 0xc3c0b5)
  part(u, 1.082, v, 0.406, 0.032, 0.381, 0x353637)
  part(u, 1.104, v, 0.333, 0.018, 0.326, 0xf0f0e6, 'polymer')
  part(u + 0.221, 1.305, v + 0.091, 0.042, 0.622, 0.033, black)
  part(u + 0.108, 1.581, v + 0.049, 0.25, 0.039, 0.036, black)
  part(u, 1.578, v, 0.183, 0.136, 0.114, black, 'inside', 0, false, 0.257)
  const [x, z] = point(u, v)
  cyl(x, 1.491, z, 0.055, 0.045, 0.052, 0x4b5759, 'shell')
  spot(x, 0, z, 0.807, 0.664)
}

const faculty = new Set(['5005', '5006', '5007', '5008', '5016', '5018', '5030', '5037'])
function station(r, F) {
  const { part, point } = F
  const [, , angle, w, d] = r.fit
  const plan = aqTabletPlans[r.id]
  const [x, v, size] = plan?.table ?? [
    r.id === '5018' ? -0.829 : Math.min(0.264, w * 0.04),
    d < 4.65 ? 0.822 : d < 7 ? 1.082 : 1.252,
    d > 6.4 ? 1.945 : 1.58,
  ]
  part(x, 0.735, v, size, 0.058, 0.654, 0x9e6848, 'oak', 0, true)
  part(x, 0.767, v, size - 0.012, 0.013, 0.648, 0xe1dcca)
  if (d < 6.4) {
    for (let k of [-1, 1]) {
      part(x + k * size * 0.415, 0.374, v, 0.054, 0.702, 0.093, 0x535555)
      part(x + k * size * 0.415, 0.057, v, 0.069, 0.058, 0.659, 0x37393a)
    }
  } else
    for (let k of [-1, 1])
      for (let t of [-1, 1])
        part(x + k * (size * 0.5 - 0.064), 0.375, v + t * 0.278, 0.056, 0.738, 0.064, 0x4b4c4d)
  if (plan) devices(F, x + 0.193, v, 0.777, 'book')
  else devices(F, x - 0.125, v, 0.778, 'laptop')
  const [u, z] = point(x, v)
  spot(u, 0, z, size * 1.1, 0.91, angle)
  const x0 = plan ? x + 1.58 : Math.max(-w / 2 + 0.55, x - 2.085)
  if (inPolygon(...point(x0, v), r.p)) overhead(F, x0, v)
}

function longSides(r, coordinates, high) {
  const [x, z, a, w, d] = r.fit,
    windows = r.window
  for (let side of [-1, 1]) {
    const vx = x + Math.cos(a) * side * w * 0.5,
      vz = z - Math.sin(a) * side * w * 0.5
    const align = a - (side * PI) / 2,
      dx = Math.sin(a),
      dz = Math.cos(a)
    const wall = coordinates(vx, vz, align)
    if (
      (windows && Math.cos(windows[2] - align) > 0.817) ||
      (r.corner && Math.cos(r.corner[2] - align) > 0.817)
    )
      continue
    let first = 0.113,
      last = d - 0.214
    for (const [u, v, yaw, h] of r.doors || [r.door]) {
      if (Math.cos(align - yaw) > -0.946) continue
      const depth = (u - x) * dx + (v - z) * dz
      if (depth < d * 0.5) first = Math.max(first, depth + h + 0.117)
      else last = Math.min(last, depth - h - 0.118)
    }
    let len = last - first
    if (len < 1.161 || r.id === '5018' || r.id === '5039' || (r.id === '5017' && side < 0)) continue
    const mid = (first + last) * 0.5 * side
    if (![mid - len * 0.49, mid + len * 0.49].every((u) => inPolygon(...wall.point(u, 0.141), r.p)))
      continue
    const { part } = wall
    part(mid, high - 1.305, 0.088, len, high - 2.586, 0.022, 0xdfce99, 'plaster')
    const track = faculty.has(r.id) || r.id === '5039'
    if (track) {
      part(mid, 1.721, 0.106, len, 0.118, 0.056, rail, 'oak')
      const n = Math.max(3, Math.floor(len / 0.428))
      for (let j = 0; j < n; j++) {
        const t = mid + len * ((j + 0.5) / n - 0.5)
        part(t, 1.738, 0.157, 0.025, 0.041, 0.079, 0x5d5141)
        part(t, 1.766, 0.193, 0.032, 0.067, 0.025, 0x60574b)
      }
    } else strip(wall, mid, 0.117, len - 0.184, 1.184, 0xe3e0d8, alum, true, len > 3.9 ? 2 : 1)
    for (let j of [-1, 1]) {
      const p = mid + len * j * 0.261,
        b = Math.min(len * 0.331, 1.434)
      part(p, 2.614, 0.104, b, 0.141, 0.043, 0x73726c)
      for (let k = 0; k < 4; k++) part(p, 2.564 + k * 0.036, 0.142, b, 0.011, 0.058, alum)
    }
  }
}

export function quadRoom(r, F, high, coordinates, projection) {
  const { id } = r,
    { point, part } = F
  const [x, z, a, w, d] = r.fit
  const fixed = faculty.has(id)
  const middle = id.startsWith('41')
  const green = middle || id === '2122' || id === '2120'
  const white = !green && !['5005', '5006', '5008', '5016', '5018'].includes(id)
  const ink = green ? 0x426d58 : 0x282b2b
  const tone = white ? 0xe6e3db : ink
  let left = -w * 0.5 + 0.279,
    right = w * 0.5 - 0.279
  for (const [u, v, rot, half] of r.doors || [r.door]) {
    const pos = (u - x) * Math.cos(a) - (v - z) * Math.sin(a)
    if (Math.cos(rot - a) > -0.974) continue
    if (pos < 0) left = Math.max(left, pos + half + 0.269)
    else right = Math.min(right, pos - half - 0.269)
  }
  const center = (left + right) * 0.5,
    width = Math.min(right - left, 6.789)
  const [xx, zz] = point(center, 0),
    local = coordinates(xx, zz, a)
  const h = green ? 0.998 : 1.17
  strip(local, 0, 0.119, width, h, tone, alum, white, width > 5.28 ? 3 : 2)
  writingSurface(r, local, width - 0.048, h - 0.048, 1.594, 0.193, white)
  for (let i of [-1, 1]) {
    const u = center + i * width * 0.241
    part(u, high - 0.471, 0.088, width * 0.392, 0.134, 0.037, 0x797670)
    for (let j = 0; j < 4; j++)
      part(u, high - 0.513 + j * 0.031, 0.124, width * 0.392, 0.015, 0.056, alum)
    part(u, 0.522, 0.107, 0.111, 0.136, 0.048, 0xadaba1)
    for (let j of [-1, 1]) part(u, 0.517 + 0.018 * j, 0.136, 0.03, 0.012, 0.01, black)
  }
  if (id === '4125') {
    part(0, high - 0.389, 0.261, 2.13, 0.042, 0.046, alum)
    part(0, high - 0.131, 0.245, 2.22, 0.169, 0.142, cream)
  } else {
    const sw = Math.min(middle ? 2.628 : fixed ? 2.326 : 2.068, width * 0.728)
    projection(r, local, sw, sw * 0.672, high - sw * 0.672 - 0.274, 0.317, high)
    part(center, high - 0.103, 0.304, sw + 0.324, 0.149, 0.186, cream)
  }
  const [px, pz] = point(center, 1.271)
  addLight(px, pz, 3.45, 2.28, 0.638, a)
  if (id.startsWith('5')) longSides(r, coordinates, high)
  if (middle) southCeiling(r, F, high, coordinates)
  else ceiling(r, F, high)
  if (id === '2120') lowerSeminar(r, F, coordinates)
  if (fixed) station(r, F)
}

// The south row of 4000-level classrooms faces along the gallery. A
// continuous band of daylight sits above the desks opposite the doors.
export function southCeiling(room, F, high, coordinates) {
  const [x, z, a, w, d] = room.fit,
    [cx, cz, sx, sz] = room.usable
  const { part, point } = coordinates(cx, cz, 0)
  const n = Math.max(2, Math.round(sx / 2.587)),
    step = sx / n
  const bay = room.id === '4115' || room.id === '4125'
  const north = !bay
  for (let j = 0; j <= n; j++) {
    const dx = step * (j - 0.5 * n)
    part(dx, high - 0.118, 0, 0.185, 0.238, sz + 0.155, 0xe1dfd4, 'plaster')
    part(dx, high - 0.216, 0, 0.193, 0.078, sz + 0.172, 0xd6d2c7)
    if (j === n) continue
    part(dx + 0.5 * step, high - 0.006, 0, step - 0.063, 0.042, sz, 0xdad8ce, 'plaster')
    for (let k = -2; k <= 2; k++) {
      const u = dx + step * 0.5 + (k * step) / 6
      part(u, high - 0.04, 0, 0.026, 0.032, sz, 0xbdbbb2)
    }
    for (let s of [-1, 1]) {
      const q = dx + 0.5 * step,
        p = s * sz * 0.258
      part(q, high - 0.069, p, step * 0.613, 0.097, 0.372, alum)
      part(q, high - 0.126, p, step * 0.592, 0.036, 0.326, 0xfff9e8, 'lit')
      const [u, v] = point(q, p)
      addLight(u, v, 2.74, 2.47, 1.198)
    }
    const u = dx + step * 0.38
    part(u, high - 0.069, 0, 0.534, 0.102, 0.503, alum)
    part(u, high - 0.133, 0, 0.432, 0.024, 0.422, 0x767975)
    for (let i = -2; i <= 2; i++) part(u + 0.074 * i, high - 0.163, 0, 0.041, 0.03, 0.397, 0xb6b8b2)
  }
  if (room.type === 'workshop') return
  if (north) {
    // Recessed chalkboard on the corridor side. End the writing rail
    // before the door return, even in the narrow bay of AQ 4140.
    const [doorX] = room.door
    const start = Math.min(...room.p[0].filter((q) => q[1] < 65).map((q) => q[0])) + 0.13
    const length = doorX - start - 1.053
    if (length > 1.796) {
      const P = coordinates(start + length * 0.5, 64.774, 0)
      strip(P, 0, 0.14, length, 1.174, 0x3c6656, alum, false, 2)
    }
    // A slim, white raceway at the outer sill.
    const [wx, wz, rot, len] = room.window
    const W = coordinates(wx, wz, rot)
    W.part(0, 0.539, 0.158, len, 0.098, 0.093, 0xddd9ca)
    for (let j = -1; j <= 1; j++) W.part(j * len * 0.333, 0.539, 0.213, 0.154, 0.087, 0.033, alum)
    for (let q of [-1, 1]) {
      const u = q * sz * 0.5
      part(0, high - 0.089, u, sx + 0.21, 0.169, 0.267, 0xebe8db)
    }
  } else if (room.id === '4115') {
    const W = coordinates(18.056, 58.024, -PI / 2)
    strip(W, 0, 0.123, 3.834, 1.085, 0x3b6653, alum, false)
    W.part(0, 1.397, -0.033, 4.393, 2.794, 0.19, 0xe3e1d8, 'plaster')
    part(2.357, 1.543, -2.811, 0.493, 3.173, 0.594, 0xaea999, 'aggregate')
  }
  if (room.id !== '4125') {
    const u = (room.id === '4150' ? -1 : 1) * Math.min(w * 0.331, 1.814)
    if (inPolygon(...F.point(u, 0.921), room.p)) overhead(F, u, 0.921)
  }
}

function lowerSeminar(room, F, coordinates) {
  const left = coordinates(-15.334, -69.783, -Math.PI / 2)
  for (let q of [-1, 1]) left.part(q * 3.122, 1.576, 0.063, 0.31, 3.091, 0.149, 0xb5b0a2, 'aggregate')
  const far = coordinates(-21.17, -68.761, Math.PI / 2)
  strip(far, 0, 0.136, 3.51, 1.177, 0x333d3b, alum, false)
  const side = coordinates(-18.217, -66.34, Math.PI)
  strip(side, 0, 0.123, 4.589, 1.191, 0x3a614a, alum, false)
  overhead(F, -1.689, 0.903)
}
