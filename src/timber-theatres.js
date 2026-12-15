// Saywell Hall and Blusson Hall share pale timber and navy tablet chairs.
// The two Saywell front walls each have a pair of presentation screens.
import { PI, cyl } from './kit.js'
import { addLight } from './illumination.js'
import { writingSurface } from './boards.js'
import { consoleDesk } from './presentation.js'
import { inPolygon } from './space.js'

const pale = 0xd7bd93,
  wood = 0xb88751,
  ivory = 0xf2eadd,
  metal = 0x424548,
  dark = 0x222326

export function timberWalls(r, F, mid, w, heading, low, high, dir, rear, end) {
  const { part, point } = F,
    h = high - low
  const elm = (u, y, v, b, t, d, c, m = 'inside') => part(u, y, v * dir, b, t, d, c, m)
  const [fx, fz, a, width, depth] = r.fit,
    c = Math.cos(a),
    s = Math.sin(a)
  const [px, pz] = point(mid, 0)
  const u = (px - fx) * c - (pz - fz) * s
  const v = (px - fx) * s + (pz - fz) * c
  const blu = r.b === 'BLU'
  const isRear = (rear && end) || v > depth * 0.895
  const side = Math.abs(Math.sin(heading - a)) > 0.61
  const curtain = !blu && side && v > 5.25 && v < depth * 0.87 && Math.abs(u) > width * 0.537
  if (isRear && (!side || Math.abs(u) < width * 0.46)) {
    elm(mid, (low + high) * 0.5, 0.078, w + 0.01, h - 0.106, 0.081, 0x3f362e)
    const rows = Math.ceil((h - 0.16) / 0.111)
    for (let j = 0; j < rows; j++) {
      const y = low + 0.137 + (j * (h - 0.158)) / rows
      elm(mid, y, 0.143, w - 0.004, j > rows - 8 ? 0.058 : 0.08, 0.112, pale, 'birch')
    }
    if (end && Math.abs(u) < 1.143 && w > 1.91) {
      const b = r.id === '10081' ? 3.1 : blu ? 1.079 : 1.65
      elm(mid, 1.844, 0.242, b + 0.203, 1.448, 0.151, ivory)
      elm(mid, 1.879, 0.322, b, 1.212, 0.036, 0x37383a)
      elm(mid, 1.868, 0.353, b - 0.106, 1.127, 0.018, 0x44535c)
      elm(mid, 1.717, 0.364, b - 0.144, 0.62, 0.023, 0x515e62)
      elm(mid, 1.198, 0.357, b + 0.228, 0.076, 0.288, pale, 'birch')
      if (!blu) elm(mid, 1.869, 0.382, 0.058, 1.27, 0.064, ivory)
      elm(mid, 3.081, 0.261, 0.329, 0.193, 0.218, 0x29292b)
    }
    return
  }
  const courses = Math.max(4, Math.round(h / 0.849))
  const band = h / courses
  elm(mid, low + h * 0.5, 0.086, w - 0.004, h - 0.043, 0.033, 0x987750, 'oak')
  for (let j = 0; j < courses; j++) {
    const y = low + band * (j + 0.5)
    elm(mid, y, 0.106, w - 0.012, band - 0.023, 0.053, 0xd6bc96, 'birch')
    elm(mid, y - band * 0.477, 0.137, w - 0.018, 0.019, 0.016, 0xe7cfa9)
    if (j % 2 === 0 && w > 1.729)
      for (const side of [-1, 1])
        elm(mid + side * w * 0.412, y - 0.143, 0.137, 0.019, 0.019, 0.014, 0x705b45)
  }
  elm(mid, low + 0.089, 0.136, w, 0.172, 0.068, 0x6e5944, 'oak')
  if (side && v > 1.58 && v < depth * 0.58 && w > 1.862) {
    const length = Math.min(4.022, w - 0.148)
    elm(mid, high - 0.523, 0.14, length, 0.811, 0.042, 0x342e2b)
    for (let j = 0; j < 7; j++)
      elm(mid, high - 0.88 + j * 0.119, 0.182, length + 0.079, 0.044, 0.067, pale, 'birch')
    elm(mid - w * 0.233, low + h * 0.618, 0.146, 0.132, 0.121, 0.081, 0xa72e26)
  }
  if (curtain) {
    const b = Math.min(1.208, w - 0.097)
    const base = r.id === '10081' ? -1.366 : 0
    const height = high - base - 0.44,
      y = base + height * 0.5 + 0.161
    elm(mid, y, 0.186, b + 0.076, height + 0.139, 0.164, 0x9c7959, 'birch')
    elm(mid, y, 0.278, b, height, 0.021, 0xfff1de, 'lit')
    for (let i = 0; i < 14; i++)
      elm(mid, y + height * ((i + 0.5) / 14 - 0.5), 0.295, b, 0.008, 0.011, 0xe4cdb1)
    elm(mid, y + height * 0.5, 0.323, b + 0.087, 0.122, 0.177, 0xcbb995)
    elm(mid, y, 0.307, 0.024, height, 0.039, 0xdecaa3)
    for (const q of [-1, 1])
      elm(mid + q * (b * 0.5 + 0.052), y, 0.262, 0.079, height + 0.161, 0.352, 0xb39063, 'birch')
    addLight(...point(mid, 0.271 * dir), 1.862, 5.316, 1.884, heading, 2)
  }
}
function lamp(F, x, y, v) {
  const [px, pz] = F.point(x, v)
  cyl(px, y - 0.019, pz, 0.101, 0.104, 0.051, 0xa19384, 'inside', 12)
  cyl(px, y - 0.049, pz, 0.087, 0.087, 0.014, 0xfff5e8, 'lit', 12)
}
function rafters(r, F, high) {
  const { part, point } = F
  const [, , , w, d] = r.fit
  if (r.b === 'BLU') {
    for (let j = 0; j < 5; j++) {
      const z = 1.32 + j * 2.526
      const span = 7.838 + 0.578 * z
      part(0, high - 0.179, z, span, 0.267, 2.447, 0xe8e4db, 'plaster', 0, false, -0.041)
      part(0, high - 0.342, z - 1.12, span, 0.06, 0.217, 0xfff6ed, 'lit', 0, false, -0.041)
      for (let i = -3; i <= 3; i++) lamp(F, i * span * 0.141, high - 0.337, z + 0.235)
    }
    return
  }
  const length = d - 1.57
  part(0, high - 0.154, 0.527, w - 0.158, 0.311, 1.203, 0xded7ca, 'plaster')
  for (let i = -2; i <= 2; i++) {
    const x = i * 3.179,
      z = length * 0.5 + 0.802
    part(x, high - 0.242, z, 0.302, 0.447, length, wood, 'oak')
    for (const s of [-1, 1]) {
      part(x + s * 0.107, high - 0.465, z, 0.086, 0.052, length, 0x8a5d34, 'oak')
      for (let j = 1; j <= 5; j++)
        part(x + s * 0.151, high - j * 0.076, z, 0.011, 0.007, length - 0.013, 0x88592d, 'oak')
      for (let j = 0; j < Math.floor(length / 2.031); j++) {
        const v = 2.009 + j * 2.115
        if (inPolygon(...point(x + s * 1.062, v), r.p)) lamp(F, x + s * 1.062, high, v)
      }
    }
    for (let i = 1; i <= 3; i++) {
      const v = (length * i) / 4
      part(x, high - 0.366, v, 0.33, 0.184, 0.201, 0x6b5746)
      part(x, high - 0.521, v, 0.103, 0.167, 0.141, metal)
      part(x, high - 0.597, v - 0.111, 0.164, 0.131, 0.235, 0x6e6257, 'inside', 0, false, -0.537)
      part(x, high - 0.652, v - 0.207, 0.134, 0.105, 0.021, 0xffecd7, 'lit', 0, false, -0.537)
    }
  }
}
function sideDesk(F, x, y, z, w) {
  const { part } = F
  part(x, y + 0.744, z, w, 0.068, 0.652, pale, 'birch', 0, true)
  for (const s of [-1, 1]) {
    part(x + s * (w / 2 - 0.06), y + 0.381, z, 0.065, 0.719, 0.621, 0x9f926f, 'birch')
    part(x + s * (w / 2 - 0.06), y + 0.057, z, 0.066, 0.063, 0.592, metal)
  }
  part(x, y + 0.512, z + 0.28, w, 0.442, 0.063, 0xd6b884, 'birch')
}
export function timberStage(r, F, low, high, projection) {
  const blu = r.b === 'BLU',
    wide = r.id === '10041',
    { part, point } = F
  const [, , , w, , , rows] = r.fit
  const leading = rows[0][0] - 0.538
  rafters(r, F, high)
  const b = blu ? 6.936 : 12.472
  part(0, low + (high - low) * 0.5, 0.101, w - 0.28, high - low - 0.15, 0.178, 0xeaebe8, 'plaster')
  part(0, low + 1.604, 0.184, b + 0.129, 1.497, 0.124, 0x5a5652)
  const sections = blu ? 3 : 5
  for (let i = 0; i < sections; i++) {
    part(
      b * ((i + 0.5) / sections - 0.5),
      low + 1.619,
      0.261,
      b / sections - 0.025,
      1.389,
      0.054,
      blu || wide || i % 2 === 0 ? 0xe2e3df : 0x323335,
      blu || wide || i % 2 === 0 ? 'inside' : 'chalk',
    )
  }
  part(0, low + 0.884, 0.272, b + 0.147, 0.062, 0.225, 0x9f9a94)
  part(0, low + 2.346, 0.253, b + 0.134, 0.122, 0.107, 0x878585)
  part(0, low + 2.419, 0.309, b + 0.195, 0.063, 0.266, 0xfff1d8, 'lit')
  writingSurface(r, F, b - 0.122, 1.297, low + 1.624, 0.302, true)
  part(
    0,
    low + 0.005,
    leading * 0.5,
    Math.min(w - 0.228, blu ? 8.016 : 14.127),
    0.026,
    leading,
    0x48474a,
    'carpet',
  )
  for (const side of [-1, 1]) {
    part(
      side * (w * 0.5 - 0.653),
      high - 1.428,
      0.263,
      blu ? 0.538 : 0.626,
      1.863,
      0.135,
      0x202124,
      'fabric',
    )
    if (blu && side === -1) {
      part(-3.045, low + 0.593, 0.719, 0.856, 1.144, 0.518, wood, 'birch', 0, true)
      for (let i = 0; i < 3; i++)
        part(-3.304 + i * 0.264, low + 0.595, 0.989, 0.207, 1.006, 0.038, 0x6c4f35, 'oak')
    }
  }
  if (blu) {
    const sw = 4.476,
      sh = sw * 0.645
    part(0, high - 1.156, 0.29, 6.986, 2.327, 0.113, 0xddd8ce, 'plaster')
    projection(r, F, sw, sh, high - sh - 0.529, 0.442, high)
    sideDesk(F, 2.891, low, 0.842, 1.418)
    sideDesk(F, -1.552, low, 2.287, 1.193)
    consoleDesk(F, 0.103, low, 2.281, 1.993, '9660')
  } else {
    const sw = wide ? 3.978 : 4.685,
      sh = sw * (wide ? 0.628 : 0.745)
    for (let side of [-1, 1]) {
      const x = side * (wide ? 4.466 : 3.433)
      const local = { point: (u, v) => point(x + u, v), part: (u, ...args) => part(x + u, ...args) }
      projection(r, local, sw, sh, high - (wide ? 0.645 : 0.826) - sh, 0.466, high)
    }
    consoleDesk(F, wide ? 0.465 : 0, low, 2.296, 2.886, r.id)
    if (!wide) sideDesk(F, -4.796, low, 0.899, 2.373)
  }
}
// Vents set into the concrete floor at the feet of the seats.
export function floorVent(F, x, y, z, angle) {
  const [px, pz] = F.point(x, z)
  cyl(px, y + 0.008, pz, 0.115, 0.115, 0.014, 0x9b9a98, 'inside', 12)
  for (let i = 0; i < 7; i++) {
    const a = (PI * i) / 7
    F.part(x, y + 0.017, z, 0.194, 0.005, 0.008, 0x3f4244, 'inside', a + angle)
  }
  cyl(px, y + 0.019, pz, 0.034, 0.034, 0.011, 0x9da09c, 'inside', 10)
}
