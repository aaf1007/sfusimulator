// The SUB's open south stair, from the lower lounge up to the ballroom
// prefunction area. Adjacent flights use the same coordinates on both decks.
import { cascade } from './flights.js'
import { PI, box, cyl, beam, polygon } from './kit.js'
import { block } from './space.js'
import { addLight } from './illumination.js'
import { commonWindow } from './windows.js'

const heights = [0, 0, 3.85, 7.7, 11.7, 15.97]
const maple = 0xb07547,
  oak = 0x98623b,
  white = 0xe9e7e1,
  grey = 0xc6c2b7,
  chrome = 0x9a9892,
  ink = 0x37383a,
  black = 0x4a4846
let plans
export function linkCascade(indoors) {
  plans = Object.values(indoors)
    .filter((p) => p.section)
    .sort((a, b) => a.key.localeCompare(b.key))
}
function adjacent(plan, offset) {
  // Keep a lightweight shell on adjacent levels, including the real cuts
  // for the stairs. Only the current storey needs interactive classrooms.
  for (const [index, p] of plans.entries()) {
    if (p === plan) continue
    const y = offset(index + 1),
      high = 3.56
    for (const surface of p.section.floor)
      polygon(surface, y - 0.011, index === 2 ? 0x56575b : 0xabab9e, 'terrazzo', 0.217)
    for (const surface of p.section.ceiling) polygon(surface, y + high, 0xb9b1a3, 'cast')
    function panels(chain, closed = false) {
      for (let i = 0; i < chain.length - (closed ? 0 : 1); i++) {
        const [a, b] = chain[i],
          [c, d] = chain[(i + 1) % chain.length]
        if (Math.max(a, c) < -113 || Math.max(b, d) < 38) continue
        const w = Math.hypot(a - c, b - d),
          u = (a + c) / 2,
          v = (b + d) / 2
        if (w < 0.03) continue
        if (index === 3 && u < -107.511 && v < 41.1) continue
        const yaw = Math.atan2(b - d, c - a)
        box(u, y + 1.89, v, w + 0.006, 4.12, 0.137, white, 'plaster', yaw)
        if (w > 2.33) {
          box(u, y + 0.126, v, w, 0.215, 0.154, ink, 'inside', yaw)
          box(u, y + 2.897, v, w, 0.27, 0.166, oak, 'veneer', yaw)
          if (w > 4.1) box(u, y + 1.643, v, w - 0.756, 1.953, 0.167, 0x8fa2a1, 'frosted', yaw)
        }
      }
    }
    for (const chain of p.section.walls) panels(chain)
    for (const r of p.rooms) if (!r.bulkhead) panels(r.p[0], true)
    if (index === 1) wall(-99.008, y + 1.065, 80.399, 8.676, 2.131, 0.143, white, 'plaster')
  }
}

function wall(x, y, z, w, h, d, c, m = 'inside', solid = false) {
  box(x, y, z, w, h, d, c, m)
  if (solid) block(x, y, z, w, h, d)
}
function flight(f, y, active) {
  const { x, z, pieces, width: w, height, count } = f
  const rise = height / count
  for (const [a, b, step] of pieces) {
    const top = y + step,
      v = z - (a + b) / 2,
      d = b - a
    wall(x, top - 0.121, v, w + 0.071, 0.238, d + 0.008, 0xc1bbae, 'cast')
    wall(x, top - 0.026, v, w + 0.073, 0.055, d + 0.002, 0xded8ca, 'terrazzo')
    if (d < 1) {
      wall(x, top + 0.003, z - a - 0.023, w - 0.101, 0.012, 0.035, 0x615e57)
      wall(x, top - 0.056, z - a + 0.009, w - 0.075, 0.035, 0.019, 0xb5ad9f)
    }
    const gap = f.cascade === 2 && d > 1
    if (active && !gap) block(x, top + 0.482, v, 0.039, 0.962, d + 0.002)
    for (const s of [-1, 1]) {
      const u = x + (s * w) / 2
      if (active && !gap) block(u, top + 0.36, v, 0.071, 1.47, d + 0.007)
      if (f.cascade === 4 || f.cascade === 1) {
        wall(u, top + 0.202, v, 0.136, 1.183, d + 0.004, maple, 'veneer')
        wall(u - s * 0.073, top + 0.018, v, 0.028, 0.11, d + 0.009, ink)
      } else if (f.cascade === 3 && s === 1) {
        wall(u, top + 0.253, v, 0.062, 0.719, d + 0.001, oak, 'veneer')
      }
    }
  }
  let start = 0,
    t0 = 0
  for (let j = 0; j < pieces.length; j++) {
    const [, b, r] = pieces[j]
    if (j === pieces.length - 1 || r === pieces[j + 1][2] || (j > 0 && r === pieces[j - 1][2])) {
      const angle = Math.atan2(r - t0, b - start),
        len = Math.hypot(r - t0, b - start)
      const mid = z - (start + b) / 2,
        m = y + (r + t0) / 2
      box(x, m - 0.192, mid, w + 0.182, 0.223, len + 0.04, 0xaa9f92, 'cast', 0, angle)
      if (f.cascade === 2 && r === t0) {
        start = b
        t0 = r
        continue
      }
      for (let s of [-1, 1]) {
        const side = x + w * 0.5 * s,
          full = f.cascade === 1 || f.cascade === 4
        box(side, m - 0.077, mid, 0.157, 0.306, len + 0.054, 0x9f7a57, 'veneer', 0, angle)
        if (full || (f.cascade === 3 && s === 1)) {
          const cap = full ? 1.014 : 0.81
          box(side, m + cap - 0.132, mid, 0.137, 0.326, len + 0.041, maple, 'veneer', 0, angle)
          box(side, m + cap + 0.011, mid, 0.171, 0.097, len + 0.061, oak, 'oak', 0, angle)
        }
        const u = side - s * 0.129
        beam([u, y + t0 + 0.928, z - start], [u, y + r + 0.928, z - b], 0.023, chrome, 'inside')
        const n = Math.max(1, Math.round((b - start) / 1.21))
        for (let k = 0; k <= n; k++) {
          const h = y + 0.915 + t0 + ((r - t0) * k) / n,
            v = z - start - ((b - start) * k) / n
          if (full) beam([u, h - 0.088, v], [side, h - 0.088, v], 0.013, chrome, 'inside')
          else cyl(u, h - 0.455, v, 0.018, 0.018, 0.913, chrome, 'inside', 8)
        }
      }
      if (w > 2.85) {
        beam([x, y + t0 + 0.976, z - start], [x, y + r + 0.976, z - b], 0.021, chrome, 'inside')
        const n = Math.max(1, Math.round((b - start) / 1.42))
        for (let k = 0; k <= n; k++)
          cyl(
            x,
            y + t0 + 0.476 + ((r - t0) * k) / n,
            z - start - ((b - start) * k) / n,
            0.021,
            0.021,
            1.016,
            chrome,
            'inside',
            7,
          )
      }
      start = b
      t0 = r
    }
  }
  // Small recessed stair lights in the risers.
  for (let j = 1; j < pieces.length; j += 3)
    for (const side of [-1, 1]) {
      const [a, , h] = pieces[j]
      box(
        x + side * (w * 0.5 - 0.349),
        y + h - rise * 0.533,
        z - a + 0.014,
        0.104,
        0.033,
        0.019,
        0xffe7c3,
        'lit',
      )
    }
}
function bleachers(f, y, left, right, start, end, lo, hi, n) {
  const x = (left + right) / 2,
    w = right - left,
    d = (start - end) / n,
    r = (hi - lo) / n
  for (let j = 0; j < n; j++) {
    const top = y + lo + r * (j + 1),
      z = start - d * (j + 0.5)
    wall(x, top - r * 0.5 - 0.122, z, w, r + 0.244, d + 0.01, oak, 'veneer', true)
    for (let k = -2; k <= 2; k++)
      box(
        x,
        top - 0.029,
        z + (d * k) / 5,
        w + 0.016,
        0.059,
        d * 0.199,
        [0xc5966d, 0xb0784e, 0xb88156, 0xc78f69, 0xb88357][(k + 2 + j * 2) % 5],
        'oak',
      )
    wall(x, top - 0.019, z + d / 2, w + 0.014, 0.062, 0.049, maple, 'oak')
    const m = Math.round(w / 2.2)
    for (let u = 0; u < m; u++) {
      const dx = left + ((u + 0.5) * w) / m
      box(dx, top - 0.17, z + d * 0.504, 0.135, 0.089, 0.019, ink, 'inside')
      box(dx, top - 0.158, z + d * 0.515, 0.092, 0.038, 0.018, 0xffe4ab, 'lit')
    }
  }
}

// Three café tables face the south windows from the foot of a raised
// study lounge. Both the half landing and the edge of the deck are usable.
function socialLounge(f, y, level, coordinates, seats) {
  const active = level === 2 || level === 3
  const mid = y + f.height / 2,
    top = y + f.height
  const z0 = 80.69,
    z1 = 83.2,
    flat = (z0 + z1) * 0.5
  const edge = -100.383,
    east = -91.383
  // Lower flight, broad landing and the left bank of timber tiers.
  for (let [left, right] of [
    [-107.69, -104.697],
    [edge, -92.828],
  ]) {
    bleachers(f, y, left, right, 86.56, z1, 0, f.height * 0.5, 4)
  }
  for (let [left, right] of [
    [-107.69, -104.697],
    [edge, east],
  ]) {
    const x = (left + right) / 2
    wall(x, mid - 0.133, flat, right - left, 0.265, z1 - z0 + 0.031, 0x494649, 'terrazzo')
    wall(x, mid - 0.012, z1 - 0.235, right - left, 0.036, 0.472, 0xbdb9af, 'terrazzo')
    for (let i = 0; i < 7; i++)
      wall(x, mid + 0.009, z1 - 0.036 - 0.062 * i, right - left, 0.008, 0.015, 0x8b857b)
  }
  bleachers(f, y, -107.69, -104.697, z0, 77.3, f.height * 0.5, f.height, 4)
  // A second, narrow stair in the last bay reaches the same landing.
  const side = -92.103
  for (const [a, b, rise] of f.pieces.slice(0, 11)) {
    const z = f.z - (a + b) * 0.5,
      h = y + rise
    wall(side, h - 0.123, z, 1.417, 0.224, b - a + 0.016, grey, 'cast')
    wall(side, h - 0.02, z, 1.397, 0.043, b - a + 0.018, 0xd5cfc2, 'terrazzo')
    wall(side, h + 0.007, f.z - a - 0.021, 1.321, 0.012, 0.037, 0x696662)
    if (active) block(-92.839, h + 0.073, z, 0.057, 0.633, b - a + 0.009)
  }
  for (let x of [-92.76, -91.489]) {
    beam([x, y + 0.896, 86.56], [x, mid + 0.896, 83.2], 0.024, chrome)
    for (let i = 0; i < 4; i++)
      cyl(
        x,
        y + 0.47 + ((mid - y) * i) / 3,
        86.56 - (3.36 * i) / 3,
        0.02,
        0.02,
        1.025,
        chrome,
        'inside',
        8,
      )
  }
  // The upper study deck projects over the dance studio.
  wall(-95.888, mid + (top - mid) * 0.5, 80.642, 9.06, top - mid, 0.143, 0x985e35, 'veneer', active)
  wall(-95.888, top - 0.159, 78.939, 9.044, 0.306, 3.484, grey, 'cast')
  if (level !== 3) wall(-95.888, top - 0.015, 78.939, 9.037, 0.029, 3.484, 0x454343, 'terrazzo')
  pickets(edge, 80.605, east, 80.605, top, active)
  pickets(edge, 77.344, edge, 80.606, top, active)
  wall(-95.907, mid + 0.321, 80.989, 8.925, 0.334, 0.537, 0x825134, 'oak', active)
  const sit = (x, z, h, a) => {
    if (level === 3) seats.push({ x, z, y: h + 1.177, angle: a, desk: true, public: true })
  }
  // Use the cushions facing the gaps between tables. The chairs intercept
  // every approach to a bench spot directly behind a table.
  for (let i = 0; i < 11; i++) {
    const x = -99.984 + 0.817 * i
    wall(x, mid + 0.481, 81.005, 0.801, 0.077, 0.561, 0x464043, 'fabric')
    if ([0, 3, 7, 10].includes(i)) sit(x, 81.005, mid, PI)
  }
  const chair = (x, z, h, a) => {
    const F = coordinates(x, z, a),
      { part } = F
    const colour = 0x444950
    part(0, h + 0.45, 0, 0.459, 0.048, 0.437, colour, 'inside')
    part(0, h + 0.618, 0.207, 0.451, 0.331, 0.042, colour, 'inside', 0, false, 0.216)
    part(0, h + 0.79, 0.244, 0.442, 0.058, 0.047, colour)
    for (let s of [-1, 1]) {
      part(s * 0.24, h + 0.222, 0, 0.016, 0.425, 0.018, chrome, 'inside', 0, false, 0.021, -s * 0.11)
      part(s * 0.247, h + 0.013, 0, 0.018, 0.018, 0.505, chrome)
      part(
        s * 0.226,
        h + 0.201,
        0.212,
        0.019,
        0.417,
        0.018,
        chrome,
        'inside',
        0,
        false,
        -0.136,
        -s * 0.098,
      )
    }
    sit(x, z, h, a)
  }
  for (let j = 0; j < 3; j++) {
    const x = -98.657 + j * 2.741
    cyl(x, mid + 0.745, 81.631, 0.432, 0.432, 0.052, 0xd9b990, 'oak', 26)
    cyl(x, mid + 0.378, 81.631, 0.044, 0.044, 0.698, ink, 'inside', 9)
    cyl(x, mid + 0.035, 81.631, 0.188, 0.26, 0.047, ink, 'inside', 12)
    if (active) block(x, mid + 0.427, 81.631, 0.692, 0.678, 0.645)
    for (let s of [-1, 1]) chair(x + s * 0.548, 81.957, mid, s * 1.095)
  }
  // Leaning counter directly behind the upper balustrade.
  const length = 7.71
  wall(-95.961, top + 0.965, 80.277, length, 0.088, 0.556, 0xc59764, 'oak', level === 3)
  for (let j = -3; j <= 3; j++) {
    const x = -95.963 + 1.14 * j
    wall(x, top + 0.467, 80.345, 0.055, 0.916, 0.088, ink)
    wall(x, top + 0.047, 80.308, 0.313, 0.088, 0.317, ink)
    const z = 79.626
    cyl(x, top + 0.628, z, 0.236, 0.236, 0.077, 0x383f45, 'fabric', 14)
    cyl(x, top + 0.318, z, 0.033, 0.033, 0.614, chrome, 'inside', 8)
    cyl(x, top + 0.029, z, 0.202, 0.227, 0.051, ink, 'inside', 12)
    wall(x, top + 0.913, z - 0.241, 0.422, 0.272, 0.047, black, 'inside')
    for (let s of [-1, 1]) wall(x + 0.173 * s, top + 0.779, z - 0.208, 0.021, 0.351, 0.021, chrome)
    sit(x, z, top + 0.163, PI)
  }
  addLight(-95.435, 82, 6, 3.8, 0.848)
}

function pickets(x0, z0, x1, z1, y, solid = true) {
  const w = Math.hypot(x1 - x0, z1 - z0),
    count = Math.round(w / 0.125),
    a = Math.atan2(z0 - z1, x1 - x0),
    x = (x0 + x1) / 2,
    z = (z0 + z1) / 2
  box(x, y + 0.044, z, w + 0.04, 0.083, 0.069, ink, 'inside', a)
  box(x, y + 1.075, z, w + 0.057, 0.069, 0.081, ink, 'inside', a)
  if (solid) block(x, y + 0.55, z, w, 1.139, 0.068, a)
  for (let j = 0; j <= count; j++)
    box(
      x0 + ((x1 - x0) * j) / count,
      y + 0.549,
      z0 + ((z1 - z0) * j) / count,
      0.022,
      1.042,
      0.027,
      black,
      'inside',
      a,
    )
}
function soffit(left, right, north, south, y) {
  const w = right - left,
    d = south - north,
    x = (left + right) / 2,
    z = (north + south) / 2
  wall(x, y + 0.086, z, w, 0.178, d + 0.041, 0xb6ab9a, 'cast')
  const n = Math.max(1, Math.floor(d / 0.42)),
    bays = Math.max(1, Math.round(w / 4.73)),
    span = w / bays
  for (let j = 0; j < n; j++) {
    const v = north + ((j + 0.5) * d) / n
    for (let i = 0; i < bays; i++)
      wall(left + (i + 0.5) * span, y - 0.105, v, span - 0.225, 0.239, 0.058, white, 'plaster')
    if (j % 3 === 1) wall(x, y - 0.04, v - 0.158, w - 0.37, 0.047, 0.038, 0xfff3d8, 'lit')
  }
  for (let j = 0; j <= bays; j++) wall(left + j * span, y - 0.075, z, 0.189, 0.311, d, grey, 'cast')
}
function midLanding(x, z, y, w, d, active) {
  wall(x, y - 0.224, z, w, 0.394, d, 0xb5ada1, 'cast')
  if (!active) wall(x, y - 0.017, z, w, 0.032, d, 0x514e4d, 'terrazzo')
}
function sideWindow(coordinates, x, z, y, w, h, angle, elev, clearance) {
  const F = coordinates(x, z, angle)
  F.part(0, y + h / 2, -0.034, w, h + 0.178, 0.134, white, 'plaster')
  commonWindow(F, x, z, angle, w - 0.206, clearance, elev, y + h / 2, h - 0.19, 0x918d83)
}
function upperWell(coordinates, level, offset, altitude) {
  const b = offset(3),
    m = offset(4),
    y = offset(5),
    top = y + 5.563
  const west = -107.8,
    east = -103.436,
    north = 46.04,
    south = 62.771
  const edge = (x, z, u, v, h, deep = 0.488) => {
    pickets(x, z, u, v, h)
    const angle = Math.atan2(z - v, u - x),
      length = Math.hypot(x - u, z - v)
    const a = (x + u) / 2,
      c = (z + v) / 2
    box(a, h - deep * 0.51, c, length + 0.034, deep, 0.218, grey, 'cast', angle)
    box(a, h - 0.127, c, length + 0.036, 0.232, 0.267, white, 'plaster', angle)
  }
  for (let h of [m, y]) {
    edge(west, north, east, north, h)
    edge(west, north, west, h === y ? 59.51 : 54.82, h)
    edge(east, north, east, h === y ? 50.71 : 51.93, h)
    edge(west, south, east, south, h)
  }
  edge(east, 57.541, east, south, m)
  edge(-100.45, 57.57, -100.45, south, y)
  edge(east, south, -100.45, south, y)
  wall(west - 0.075, m + 1.864, 58.77, 0.242, 4.492, 7.878, maple, 'veneer')
  wall(west - 0.021, m + 1.912, 58.71, 0.155, 2.943, 6.534, 0x986544, 'oak')
  for (const z of [56.907, 60.235]) {
    wall(west + 0.054, m + 1.376, z, 0.226, 1.732, 2.716, ink, 'fabric')
    wall(west + 0.115, m + 1.437, z, 0.163, 1.528, 2.514, 0x594954, 'fabric')
    wall(west + 0.176, m + 0.568, z, 0.18, 0.112, 2.625, 0xb28b72, 'fabric')
    wall(west + 0.207, m + 2.152, z, 0.04, 0.037, 2.24, 0xffd099, 'lit')
  }
  const x = -105.643,
    z = 54.412
  wall(x, top + 0.156, z, 5.242, 0.328, 17.503, 0xaca598, 'plaster')
  const cap = (a, c, d, angle, n) => {
    const F = coordinates(a, c, angle)
    F.part(0, y + 3.357, 0, d + 0.29, 0.633, 0.249, maple, 'veneer')
    F.part(0, y + 4.594, -0.075, d, 1.889, 0.14, 0xf1f4eb, 'lit')
    F.part(0, y + 4.792, 0.027, d, 1.432, 0.063, 0x9baead, 'frosted')
    F.part(0, y + 3.746, 0.122, d, 0.089, 0.136, 0xffead6, 'lit')
    F.part(0, y + 5.362, 0.116, d, 0.1, 0.162, white)
    for (let j = 0; j <= n; j++) {
      const u = (j / n - 0.5) * d
      F.part(u, y + 4.694, 0.119, 0.077, 1.852, 0.141, ink)
      if (j % 3 === 0) F.part(u, y + 2.719, 0.022, 0.118, 5.58, 0.129, ink)
    }
  }
  for (const s of [-1, 1]) {
    cap(x + s * 2.196, z, 16.928, -PI * 0.5 * s, 12)
    cap(x, z + s * 8.441, 4.534, s > 0 ? PI : 0, 4)
    for (let j = 0; j < 10; j++) {
      const v = z + (j - 4.5) * 1.691
      wall(x + s * 1.843, top - 0.011, v, 0.392, 0.034, 1.611, white, 'plaster')
    }
    for (const d of [-1, 1])
      wall(x + s * 2.139, b + 3.88, z + 8.362 * d, 0.164, 8.268, 0.164, 0x666866, 'cast')
  }
  for (let i = 0; i < 4; i++) {
    const v = 47.51 + i * 4.026
    addLight(x, v, 4.282, 5.684, 1.38, 0, 2)
    addLight(x, v, 4.179, 5.119, 0.75)
  }
  // Glazing of the prefunction gallery, looking east over the terraces.
  if (level >= 3)
    sideWindow(coordinates, -97.696, 53.162, y + 0.188, 12.999, 3.289, -PI / 2, altitude, 6.697)
}

// The fourth-floor passage runs under the open ballroom bridge. The
// outer part looks onto the court. Its last bays sit inside the AQ plinth.
function coveredWalk(coordinates, altitude) {
  for (const side of [-1, 1]) {
    const z = 63.8 + side * 1.93,
      yaw = side > 0 ? PI : 0,
      F = coordinates(-85.48, z, yaw)
    commonWindow(F, -85.48, z, yaw, 16.94, 0.88, altitude, 1.38, 2.23, ink, 11)
    F.part(0, 0.921, 0.228, 17.19, 0.074, 0.085, chrome)
    F.part(0, 2.651, 0.167, 17.31, 0.249, 0.209, oak, 'veneer')
    F.part(0, 0.005, 0.361, 17.24, 0.01, 0.139, 0x6b6c6e, 'terrazzo')
    const end = coordinates(-73.69, z, yaw)
    end.part(0, 1.47, 0.081, 5.94, 2.94, 0.103, 0xaca59a, 'cast')
    end.part(0, 0.102, 0.15, 5.94, 0.2, 0.064, ink)
  }
  for (let i = 0; i <= 4; i++) {
    const x = -94.278 + i * 4.391
    wall(x, 2.977, 63.8, 0.148, 1.165, 3.85, chrome)
    for (const z of [62.045, 65.555])
      wall(x, 1.249, z, 0.131, 2.501, 0.311, chrome)
    if (i === 0 || i === 4) continue
    wall(x, 2.383, 63.8, 0.101, 0.03, 2.341, 0xfdf2d9, 'lit')
  }
  const door = coordinates(-94.278, 63.8, PI / 2)
  door.part(0, 2.705, 0, 2.883, 0.502, 0.215, ink)
  door.label('Academic Quadrangle  /  3000', 0, 2.71, -0.116, 2.78, 0.4, '#303838', '#fff', PI)
  door.label('Student Union Building  /  4000', 0, 2.71, 0.116, 2.78, 0.4, '#303838', '#fff')
}

export function socialStair(plan, coordinates, seats) {
  const level = Number(plan.key[4]),
    origin = heights[level]
  const offset = (i) => heights[i] - origin
  adjacent(plan, offset)
  const altitude = origin - 13.7
  if (level === 4) coveredWalk(coordinates, altitude)
  if (level >= 2) upperWell(coordinates, level, offset, altitude)
  for (const f of cascade) {
    const i = f.cascade,
      y = offset(i)
    if (i > level + 2 || i < level - 3) continue
    flight(f, y, level === i || level === i + 1)
    addLight(f.x, (f.z + f.endZ) / 2, 6.52, 7.86, 1.632)
    if (i === 2) socialLounge(f, y, level, coordinates, seats)
    if (i === 3) {
      const a = f.pieces[11][2]
      bleachers(f, y, -100.356, -95.865, 75.16, 71.22, 0, a, 5)
      wall(-97.96, y + a - 0.068, 70.302, 4.8, 0.136, 1.872, black, 'terrazzo')
      wall(-97.461, y + 1.704, 69.396, 5.804, 4.476, 0.221, maple, 'veneer', true)
      pickets(-100.36, 69.244, -94.35, 69.244, offset(4))
      wall(-97.428, offset(4) - 0.179, 69.104, 5.907, 0.345, 0.42, grey, 'cast')
      pickets(-95.817, 69.481, -95.817, 71.248, y + a)
      wall(-95.785, y + 0.945, 70.341, 0.147, 2.039, 1.894, maple, 'veneer', true)
    }
  }
  const lower = offset(1),
    second = offset(2),
    third = offset(3),
    fourth = offset(4),
    upper = offset(5)
  if (level <= 4) {
    midLanding(-104.043, 96.04, lower, 7.313, 5.334, level === 1)
    midLanding(-99.627, 88.133, second, 16.081, 3.132, level === 2)
    wall(-101.937, lower + 1.834, 98.731, 11.983, 3.953, 0.184, grey, 'cast')
    wall(-101.877, second + 1.895, 98.718, 11.704, 4.16, 0.156, white, 'plaster')
    wall(-100.278, lower + 1.857, 94.34, 0.135, 4.52, 8.899, maple, 'veneer')
    wall(-103.58, lower + 2.06, 91.245, 0.239, 4.68, 4.894, maple, 'veneer')
    soffit(-107.733, -100.135, 89.44, 98.715, second + 3.56)
    wall(-101.923, second + 3.679, 88.101, 16.38, 0.309, 3.11, white, 'plaster')
    wall(-100.236, lower + 1.88, 95.511, 0.122, 4.025, 6.418, grey, 'cast')
    wall(-102.09, second + 3.905, 86.644, 22.216, 0.744, 0.24, grey, 'cast')
    wall(-101.9, second + 3.622, 89.735, 3.09, 0.394, 0.357, grey, 'cast')
    if (level <= 3) sideWindow(coordinates, -101.93, 98.564, lower + 0.313, 3, 2.785, PI, altitude, 3.47)
    if (level <= 4) {
      sideWindow(coordinates, -99.15, 86.614, second + 3.977, 15.49, 3.58, PI, altitude, 7.44)
    }
  }
  if (level <= 5) {
    midLanding(-99.51, 76.23, third, 16.29, 2.14, level === 3)

    wall(-99.494, fourth - 0.103, 75.211, 16.4, 0.996, 0.143, grey, 'cast')

    soffit(-107.69, -91.31, 75.115, 86.669, third + 3.561)
    wall(-107.73, third - 0.329, 81.99, 0.183, 7.986, 9.92, 0x9c6b43, 'veneer')
    wall(-91.25, third - 0.158, 81.939, 0.194, 7.793, 9.746, white, 'plaster')
    if (level === 2 || level === 3)
      sideWindow(coordinates, -91.382, 81.769, third + 0.35, 9.638, 2.955, -PI / 2, altitude, 6.7)
    for (let x of [-107.46, -91.535])
      for (let z of [77.417, 86.354]) wall(x, third - 0.14, z, 0.424, 7.75, 0.43, grey, 'cast')
  }
  if (level >= 1) {
    midLanding(-101.912, 62.931, fourth, 3.174, 5.542, level === 4)
    soffit(-103.533, -94.148, 65.637, 75.24, fourth + 3.554)
    wall(-103.597, third + 3.677, 70.477, 0.247, 7.77, 9.688, maple, 'veneer')
    wall(-94.265, fourth - 0.104, 70.229, 0.257, 7.651, 10.683, white, 'plaster')
    if (level <= 5)
      sideWindow(coordinates, -99.12, 75.209, fourth + 0.325, 9.339, 2.99, PI, altitude, 6.94)
    wall(-99.094, upper - 0.219, 65.674, 9.168, 1.38, 0.164, grey, 'cast')
    wall(-104.058, fourth + 1.786, 68.353, 0.922, 4.226, 6.439, oak, 'veneer')
    for (let j = 0; j < 4; j++) {
      const v = 67.229 + j * 1.893
      wall(-103.45, fourth + 1.646, v, 0.087, 2.896, 1.881, 0xd9ac7e, 'oak')
      wall(-103.403, fourth + 1.661, v + 0.922, 0.032, 2.902, 0.031, oak)
    }
  }
  if (level >= 2) {
    if (level !== 5) wall(-102.12, upper + 1.683, 40.186, 10.596, 4.134, 0.174, maple, 'veneer')
    wall(-103.529, upper - 3.514, 55.253, 0.218, 1.658, 7.146, maple, 'veneer')
    wall(-100.331, upper - 1.918, 54.218, 0.159, 4.31, 7.729, maple, 'veneer')
    pickets(-100.319, 50.692, -100.319, 57.619, upper)
    pickets(-103.451, 50.722, -103.451, 57.572, upper)
    if (level !== 5) midLanding(-101.94, 46.433, upper, 3.06, 8.554, false)
    if (level !== 4) midLanding(-98.821, 56.424, fourth, 3.54, 9.276, false)
    soffit(-103.495, -97.526, 46.231, 65.61, upper + 3.576)
    for (let j of [-1, 1]) {
      const x = -101.95 + 2.188 * j
      wall(x, upper + 2.972, 54.863, 0.094, 1.26, 18.722, 0xae7b54, 'veneer')
      wall(x - j * 0.059, upper + 2.975, 54.816, 0.047, 1.028, 18.53, 0xfff1cf, 'lit')
    }

    if (level >= 3)
      sideWindow(coordinates, -102.822, 66.43, upper + 0.159, 9.716, 3.261, PI, altitude, 4.813)
  }
}
