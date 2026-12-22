// The older laboratories have deep cast-in-place spandrels. The east
// addition has metal frames, a continuous sill and projecting sunshades.
import { PI, box, wall, stair, cyl, beam, rand } from './kit.js'
import { block, floor } from './space.js'
const white = 0xcfcabc,
  sand = 0xb1ab9e,
  steel = 0x595e5c,
  silver = 0xb5bbb8
const neutral = 0xb5b4ac,
  shadow = 0x5f625b,
  pane = 0x3e4c51,
  ink = 0x252d2e

export function wallPart(x, z, angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return (u, y, v, w, h, d, col, m = 'plain', tilt = 0) =>
    box(x + c * u + s * v, y, z - s * u + c * v, w, h, d, col, m, angle, tilt)
}

function windows(x, z, a, w, base, rise, modern, level) {
  const top = base + rise,
    center = base + rise * 0.5
  const part = wallPart(x, z, a)
  // One continuous face includes the projecting sill, mullions and lintel.
  block(x + Math.sin(a) * 0.086, center, z + Math.cos(a) * 0.086, w + 0.201, rise, 0.597, a)
  const sill = base + (modern ? 0.922 : 0.826),
    header = top - (modern ? 0.746 : 0.874)
  const column = modern ? 0.066 : 0.083
  const color = modern ? neutral : sand,
    metal = modern ? silver : steel
  const n = Math.round(w / (modern ? 1.412 : 1.523)),
    tile = w / n
  part(0, (header + sill) / 2, -0.136, w + 0.02, header - sill + 0.082, 0.168, pane, 'glass')
  part(0, (base + sill) / 2, 0.032, w + 0.101, sill - base, 0.481, color, 'aggregate')
  part(0, (top + header) / 2, 0.086, w + 0.201, top - header + 0.038, 0.597, color, 'aggregate')
  part(0, sill - 0.037, 0.073, w + 0.17, 0.096, 0.471, white)
  part(0, base + 0.064, 0.247, w + 0.099, 0.13, 0.085, shadow)
  part(0, top - 0.01, 0.214, w + 0.137, 0.115, 0.274, white)
  part(0, header + 0.006, 0.028, w + 0.14, 0.151, 0.435, ink)
  if (modern) {
    part(0, header - 0.528, 0.046, w, 0.062, 0.191, metal)
    wall(
      x + Math.sin(a) * 0.529,
      top - 0.185,
      z + Math.cos(a) * 0.529,
      w + 0.535,
      0.145,
      1.238,
      silver,
      'plain',
      a,
    )
    wall(
      x + Math.sin(a) * 1.165,
      top - 0.235,
      z + Math.cos(a) * 1.165,
      w + 0.419,
      0.197,
      0.119,
      steel,
      'plain',
      a,
    )
    part(0, sill - 0.188, 0.344, w + 0.194, 0.059, 0.102, silver)
    part(0, base + 0.321, 0.332, w + 0.238, 0.041, 0.14, steel)
  } else {
    part(0, sill + 0.349, 0.018, w, 0.061, 0.159, steel)
    part(0, sill - 0.278, 0.277, w, 0.034, 0.027, shadow, 'trim')
  }
  for (let k = 0; k <= n; k++) {
    const u = w * (k / n - 0.5)
    part(u, (sill + header) * 0.5, -0.012, column, header - sill + 0.028, 0.153, metal)
    if (k % 2 === 0) {
      part(u, sill - 0.447, 0.269, 0.027, 0.722, 0.019, shadow, 'trim')
      part(u, header + 0.446, 0.392, 0.029, top - header - 0.145, 0.023, shadow, 'trim')
    }
    if (k % 5 === 0) {
      const b = level % 3 === 1 ? 0x9c9b94 : color
      part(u, center, 0.035, modern ? 0.176 : 0.286, rise - 0.079, 0.418, b, 'aggregate')
      if (modern) {
        part(u, top - 0.412, 0.636, 0.098, 0.191, 1.124, steel, 'trim', 0.156)
        const c = Math.cos(a), s = Math.sin(a)
        block(x + c * u + s * 0.636, top - 0.412, z - s * u + c * 0.636, 0.098, 0.36, 1.124, a)
      }
    }
    if (k < n && rand(0, 1) < 0.231) {
      const h = rand(0.173, 0.654)
      part(u + tile / 2, header - h / 2, -0.034, tile - 0.081, h, 0.01, 0x838579, 'trim')
    }
  }
}
export function floorBand(x, z, angle, length, bottom, height, modern = false) {
  windows(x, z, angle, length, bottom, height, modern, 0)
}

export function structure(l, r, n, s, roof, stories, facades, options = {}) {
  const {
    modern = false,
    rise = modern ? 4.2 : 3.71,
    bridge = false,
    finish = modern ? 0xacaea9 : sand,
  } = options
  const w = r - l,
    d = s - n,
    x = (l + r) / 2,
    z = (s + n) / 2
  const base = roof - rise * stories,
    low = bridge ? base - 0.237 : Math.min(-20.3, base - 0.14)
  wall(x, (roof + low) / 2 - 0.1, z, w - 0.332, roof - low - 0.21, d - 0.332, finish, 'aggregate')
  box(x, roof - 0.263, z, w, 0.482, d, modern ? 0xa09e91 : 0x9b9280, 'aggregate')
  if (bridge) {
    box(x, base - 0.194, z, w + 0.128, 0.464, d + 0.128, sand, 'aggregate')
    box(x, base - 0.445, z, w - 0.099, 0.069, d - 0.201, 0x969180, 'soffit')
  }
  for (const face of facades) {
    const key = face.toLowerCase()
    const [a, b, rot, len] = {
      n: [x, n, PI, w],
      s: [x, s, 0, w],
      w: [l, z, -PI / 2, d],
      e: [r, z, PI / 2, d],
    }[key]
    const p = wallPart(a, b, rot)
    p(0, roof + 0.034, 0.066, len + 0.285, 0.251, 0.283, white, 'aggregate')
    p(0, roof + 0.151, 0.062, len + 0.35, 0.062, 0.325, modern ? silver : white)
    if (face === key) {
      for (let i = 0; i < stories; i++) windows(a, b, rot, len, base + rise * i, rise, modern, i)
    } else {
      const h = stories * rise
      wall(
        a - Math.sin(rot) * 0.019,
        roof - h * 0.5,
        b - Math.cos(rot) * 0.019,
        len + 0.138,
        h,
        0.38,
        finish,
        'aggregate',
        rot,
      )
      const m = Math.round(len / 3.041)
      for (let i = 0; i < m; i++)
        p((i / m - 0.5) * len, roof - h * 0.5, 0.182, 0.037, h, 0.036, shadow, 'trim')
      for (let i = 0; i < stories; i++) {
        p(0, base + rise * i + 0.11, 0.18, len, 0.044, 0.056, shadow, 'trim')
        p(0, base + rise * i + 0.25, 0.23, len, 0.074, 0.139, white, 'trim')
      }
    }
  }
}

// A covered walk or stair in metres along local Z, with a level rail
// that follows the actual change of grade at the center of each tread.
export function stairway(x, back, front, start, end, width, options = {}) {
  const run = front - back,
    mid = (front + back) * 0.5,
    h = (start + end) * 0.5,
    rise = end - start
  const n = options.count || Math.ceil(Math.abs(rise) / 0.159)
  const r = run / n,
    dy = rise / n
  stair(x, mid, start, end, run, width, 'z', n, 0xbab4a6, 'aggregate')
  const span = Math.hypot(run, rise),
    angle = -Math.atan2(rise, run)
  box(x, h - 0.749, mid, width, 1.075, span + 0.121, sand, 'aggregate', 0, angle)
  for (let s of [-1, 1]) {
    const u = x + s * (width / 2 - 0.078)
    box(u, h + 0.06, mid, 0.294, 0.619, span + 0.141, white, 'aggregate', 0, angle)
    block(u, h, mid, 0.201, Math.abs(rise) + 2.115, run - 0.03)
    for (let d of [0.479, 0.97]) beam([u, start + d, back], [u, end + d, front], 0.039, steel)
    const k = Math.max(2, Math.round(run / 1.316))
    for (let i = 0; i <= k; i++) {
      const t = i / k
      cyl(u, start + rise * t + 0.571, back + t * run, 0.041, 0.044, 0.847, steel)
    }
    for (let i = 0; i < n; i++) {
      const v = back + (i + 0.5) * r,
        y = start + dy * i + Math.max(0, dy)
      box(x + s * (width * 0.5 - 0.437), y + 0.006, v, 0.361, 0.013, r * 0.414, 0xd2be76)
    }
  }
}
export function ramp(x, z, w, d, low, high, across = false, color = 0xb9b5ae) {
  const h = (low + high) / 2,
    r = high - low,
    s = across ? w : d
  const a = Math.atan2(r, s),
    span = Math.hypot(s, r)
  box(
    x,
    h - 0.167,
    z,
    across ? span : w,
    0.334,
    across ? d : span,
    color,
    'tile',
    0,
    across ? 0 : -a,
    across ? a : 0,
  )
  floor(x, z, w, d, h, across ? r / s : 0, across ? 0 : r / s)
}
export function passage(x, back, front, base, h, w) {
  const z = (back + front) * 0.5,
    d = front - back
  const top = base + h
  wall(x, base + h * 0.5, z, w - 0.21, h - 0.054, d, pane, 'glass')
  wall(x, base - 0.204, z, w + 0.234, 0.414, d + 0.163, sand, 'aggregate')
  box(x, top - 0.012, z, w + 0.309, 0.321, d + 0.316, white, 'aggregate')
  for (let s of [-1, 1]) {
    const u = x + s * (w * 0.5 - 0.074)
    box(u, base + 0.339, z, 0.244, 0.724, d, silver)
    box(u, base + 0.841, z, 0.12, 0.108, d, steel)
    box(u, top - 0.483, z, 0.238, 0.881, d, neutral, 'aggregate')
    const n = Math.round(d / 1.518)
    for (let i = 0; i <= n; i++) {
      const v = back + (d * i) / n
      box(u, base + h * 0.5, v, 0.135, h - 0.174, 0.086, silver)
      if (i % 3 === 0) box(u, base + 0.388, v, 0.252, 0.714, 0.061, steel, 'trim')
    }
  }
}
