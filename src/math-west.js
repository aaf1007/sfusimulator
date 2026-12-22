// West Mall 2800. The department plan locates the classroom doors,
// counters, computer banks and bench wall along the two study zones.
// All three rooms share glass, so their contents remain visible together.
import * as T from 'three'
import { PI, addMesh, group, canvasMap, spot, cyl, polygon } from './kit.js'
import { cart, wheelChair } from './education.js'
import { devices } from './classrooms.js'
import { commonWindow } from './windows.js'
import { writingSurface } from './boards.js'
import { addLight } from './illumination.js'

const origin = [-320.72, -1.61],
  rot = -0.00613
const ink = 0x28292f,
  birch = 0xbd926a,
  paper = 0xe7e5df,
  silver = 0x9b9e9f
const olive = 0x637254,
  pebble = 0x5d6362,
  white = 0xfaf4ea

function at(coordinates) {
  const { point } = coordinates(...origin, rot)
  return (x, z, a = 0) => coordinates(...point(x, z), rot + a)
}

// The band across the glass is perforated by a repeating projected lattice.
// Keep the open gaps transparent so that people and furniture are visible.
function transfer(F, q, w, name) {
  const map = canvasMap(Math.ceil(w * 221), 552, (ctx, width, height) => {
    ctx.scale(width / w, height / 2.51)
    const h = 0.176,
      sy = Math.sqrt(3) * h
    function tile(...points) {
      ctx.beginPath()
      for (const [u, v] of points) ctx.lineTo(u, v)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }
    ctx.fillStyle = 'rgba(244,245,239,.56)'
    ctx.strokeStyle = 'rgba(238,241,235,.63)'
    ctx.lineWidth = 0.0045
    for (let j = 0; j < 3; j++)
      for (let k = -1; k <= w / (h * 3) + 1; k++) {
        const x = k * h * 3 + (j % 2) * 1.5 * h,
          y = 0.721 + j * sy * 0.5
        ctx.save()
        ctx.translate(x, y)
        for (let i = 0; i < 3; i++) {
          ctx.rotate((Math.PI * 2) / 3)
          tile(
            [0.008, 0.007],
            [h - 0.007, 0.007],
            [h * 1.48, sy * 0.5 - 0.006],
            [0.504 * h, sy * 0.5 - 0.006],
          )
        }
        ctx.restore()
      }
    if (name) {
      ctx.fillStyle = '#f6f5ef'
      const words = name.toLowerCase().split(' ')
      ctx.scale(0.001, 0.001)
      ctx.font = '570 158px Manrope, sans-serif'
      words.forEach((word, i) => ctx.fillText(word, 133, 1912 + i * 204, Math.min(1490, 1000 * w - 232)))
    }
  })
  const plane = addMesh(
    new T.PlaneGeometry(w, 2.51),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      alphaTest: 0.026,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    group('indoors'),
    false,
    false,
  )
  const [x, z] = F.point(q, 0.046)
  plane.position.set(x, 1.322, z)
  plane.rotation.y = rot - PI / 2
  plane.renderOrder = 2
}

export function mathPartition(r, coordinates, x, z, w, angle, h) {
  const c = Math.cos(rot),
    s = Math.sin(rot)
  const u = (x - origin[0]) * c - (z - origin[1]) * s
  const v = (x - origin[0]) * s + (z - origin[1]) * c
  const west = Math.abs(u) < 0.075 && Math.abs(Math.sin(angle)) > 0.999
  const through =
    Math.abs(Math.cos(angle)) > 0.999 &&
    w > 4.2 &&
    (Math.abs(v + 4.55) < 0.09 || Math.abs(v - 4.38) < 0.09)
  // 2830 opens onto the covered south walk. Look through its glass,
  // across the passage, then out through the shared facade windows.
  if (r.id === '2830' && v > 13.43 && w > 7) {
    const { part } = coordinates(x, z, rot)
    part(0, 0.248, 0, w, 0.498, 0.173, paper)
    part(0, 2.738, 0, w, 0.334, 0.174, paper)
    part(0, 1.518, 0, w, 2.091, 0.014, 0xaebcbb, 'clearRail')
    for (const j of [-1, 1]) part(0, 1.524 + j * 1.023, 0, w, 0.075, 0.177, ink)
    for (let j = 0; j <= 5; j++) part(w * (j / 5 - 0.5), 1.526, 0, 0.064, 2.065, 0.147, ink)
    return true
  }
  if (!west && !through) return false
  const F = coordinates(x, z, rot + (west ? -PI / 2 : 0))
  const { part } = F
  if (west) {
    const top = 2.63
    part(0, (h + top) / 2, 0, w + 0.03, h - top, 0.215, birch, 'oak')
    for (const y of [0.05, top]) part(0, y, 0, w + 0.02, 0.097, 0.131, ink)
    const n = Math.max(1, Math.round(w / 1.462))
    for (let j = 0; j <= n; j++) {
      const edge = j === 0 || j === n
      part(w * (j / n - 0.5), 1.333, 0, edge ? 0.071 : 0.011, 2.606, 0.074, edge ? ink : silver)
    }
    part(0, 1.322, 0, w, 2.537, 0.019, 0xb2c0bc, 'clearRail')
    if (w > 0.53) transfer(F, 0, w, w > 1.768 ? r.feature : null)
    return true
  }
  // A single pane spans the paired wall outlines. Each shell provides
  // its own sill, header and casework, with matching openings.
  const [l, b] = v < 0 ? [2.356, 6.317] : [2.453, 8.463]
  for (const [a, e] of [
    [u - w / 2, l],
    [b, u + w / 2],
  ])
    if (e > a) {
      part((a + e) / 2 - u, h / 2, 0, e - a, h, 0.158, paper, 'plaster')
    }
  const x0 = (l + b) / 2 - u,
    span = b - l
  part(x0, 0.478, 0, span, 0.956, 0.162, paper, 'plaster')
  part(x0, (h + 2.381) / 2, 0, span, h - 2.381, 0.175, paper, 'plaster')
  for (const y of [0.954, 2.39]) part(x0, y, 0, span, 0.064, 0.174, ink)
  for (const a of [l, b]) part(a - u, 1.67, 0, 0.062, 1.498, 0.176, ink)
  if (r.id === '2820') {
    part(x0, 1.674, 0, span, 1.37, 0.021, 0x97aaa8, 'clearRail')
    for (let k = 1; k < 4; k++) part(l - u + (span * k) / 4, 1.668, 0, 0.012, 1.38, 0.051, silver)
  }
  return true
}

function chair(F, room, seats, a, shade = olive, casters = true) {
  const { point, part } = F
  part(0, 0.457, 0, 0.451, 0.061, 0.449, shade, 'fabric')
  part(0, 0.415, 0.02, 0.43, 0.028, 0.331, ink)
  part(0, 0.703, 0.232, 0.46, 0.388, 0.044, shade, 'inside', 0, false, 0.086)
  part(0, 0.905, 0.253, 0.464, 0.043, 0.053, shade)
  part(0, 0.881, 0.221, 0.187, 0.019, 0.012, ink)
  for (let j of [-1, 1]) {
    part(j * 0.198, 0.438, 0.066, 0.027, 0.027, 0.37, silver)
    part(j * 0.204, 0.562, 0.218, 0.027, 0.256, 0.032, silver, 'inside', 0, false, 0.107)
    for (const k of [-1, 1]) {
      part(j * 0.203, 0.237, k * 0.188, 0.025, 0.41, 0.026, silver, 'inside', 0, false, -k * 0.163)
      part(j * 0.207, 0.042, k * 0.222, 0.049, 0.079, 0.067, ink)
      if (casters) part(j * 0.207, 0.086, k * 0.215, 0.031, 0.061, 0.043, silver)
    }
  }
  const [x, z] = point(0, 0)
  spot(x, 0, z, 0.732, 0.686, a)
  seats.push({ x, y: 1.187, z, angle: a, desk: true, public: !room, room })
}
function screen(F, width, y, off = false) {
  const [w, h] = [width, width * 0.56]
  F.part(0, y, 0.11, w + 0.083, h + 0.084, 0.113, ink)
  F.part(0, y, 0.177, w, h, 0.023, off ? 0x1c2024 : 0xffffff, off ? 'inside' : 'display')
  F.part(0.426 * w, y - 0.5 * h - 0.021, 0.169, 0.014, 0.006, 0.013, 0x80df95)
}
function board(room, F, w, h) {
  F.part(0, 1.46, 0.109, w + 0.073, h + 0.072, 0.087, silver)
  F.part(0, 1.46, 0.162, w, h, 0.034, 0xf4f4f0, 'inside')
  writingSurface(room, F, w - 0.043, h - 0.042, 1.46, 0.187, true)
  const tray = 1.434 - h * 0.5
  F.part(0, tray, 0.229, w, 0.039, 0.121, silver)
  for (let i = 0; i < 3; i++)
    F.part((i - 1) * 0.174, tray + 0.028, 0.226, 0.142, 0.023, 0.019, [0x1543b7, 0xb02c30, ink][i])
}
function ceiling(at, u, v, w, d, rows) {
  const { part, point } = at(u, v)
  const n = Math.max(2, Math.round(d / 1.273))
  for (let i = 1; i < n; i++) part(0, 2.883, (i / n - 0.5) * d, w, 0.012, 0.013, 0xa3a4a2)
  for (let k = 0; k < rows; k++) {
    const z = d * ((k + 0.5) / rows - 0.5)
    for (const j of [-1, 1]) {
      const x = j * w * 0.229
      part(x, 2.877, z, w * 0.433, 0.053, 0.163, 0x999994)
      part(x, 2.83, z, w * 0.423, 0.055, 0.105, 0xfffcf5, 'lit')
      if (k === 1 || k === rows - 2)
        for (const side of [-1, 1])
          part(x, 2.871, z + 0.38 + side * 0.037, 1.039, 0.023, 0.023, 0x4b5253)
    }
    const [x, y] = point(0, z)
    cyl(x, 2.853, y, 0.117, 0.117, 0.033, 0xd3d1c7, 'inside', 12)
    addLight(x, y, 3.25, 1.81, 0.642)
  }
}

function social(r, at, F, seats) {
  ceiling(at, 5.716, -9.288, 7.389, 8.241, 4)
  // There are six tables, each with three chairs on each long side.
  // The north room's full-width writing surface faces the glazed entrance.
  board(r, F, 7.932, 2.563)
  for (let j of [-1, 1]) screen(at(9.298, -9.3 + j * 3.141, -PI / 2), 0.987, 2.125, true)
  for (const u of [2.539, 5.131, 7.716])
    for (const v of [-10.884, -7.651]) {
      const T = at(u, v, -PI / 2)
      cart(T, 0, 0, 2.285, 1.054, paper)
      for (const i of [-1, 0, 1])
        for (const s of [-1, 1]) {
          const yaw = (s * PI) / 2
          chair(at(u + s * 0.811, v + i * 0.718, yaw), r, seats, rot + yaw)
        }
    }
  // Low storage is visible across the communicating window.
  const rail = at(4.321, -4.796, PI)
  rail.part(0, 0.411, 0.168, 4.351, 0.822, 0.511, 0xe2e0da, 'inside', 0, true)
  rail.part(0, 0.839, 0.168, 4.37, 0.037, 0.586, paper)
  for (let k = -3; k <= 3; k++) {
    rail.part(k * 0.612, 0.437, 0.441, 0.598, 0.74, 0.038, paper)
    rail.part(k * 0.612, 0.648, 0.468, 0.194, 0.023, 0.016, silver)
  }
}
function computing(r, at, F, seats) {
  ceiling(at, 5.636, -2.288, 7.127, 4.239, 2)
  ceiling(at, 5.46, 2.462, 7.944, 3.642, 2)
  // The two facing U-shaped banks meet at the deep nib in the east wall.
  // Each monitor belongs to a three-person station.
  function bank(u, v, yaw, count, pitch) {
    const row = at(u, v, yaw)
    const w = count * pitch
    row.part(0, 0.739, 0, w, 0.072, 0.645, paper, 'inside', 0, true)
    row.part(0, 0.671, -0.196, w, 0.052, 0.064, silver)
    for (let j = 0; j <= count; j++)
      row.part((j - count * 0.5) * pitch, 0.37, -0.14, 0.081, 0.713, 0.332, silver)
    for (let j = 0; j < count; j++) {
      const q = (j - (count - 1) * 0.5) * pitch
      devices(row, q, -0.089)
      for (let i = -1; i <= 1; i++)
        wheelChair(row, q + (i * pitch) / 3, 0.645, pebble, r, seats, rot + yaw)
    }
  }
  bank(5.321, -4.035, 0, 3, 1.945)
  bank(8.935, -2.244, -PI / 2, 1, 1.886)
  bank(6.347, -0.525, PI, 2, 1.924)
  bank(5.45, 0.554, 0, 1, 1.906)
  bank(9.125, 2.466, -PI / 2, 1, 1.931)
  bank(5.408, 3.873, PI, 3, 2.042)
  F.part(0, 1.751, 0.145, 1.69, 0.986, 0.135, ink)
  writingSurface(r, F, 1.588, 0.894, 1.751, 0.219, false, true)
  for (let j = 0; j < 2; j++) {
    const v = j === 0 ? -2.244 : 2.37
    const storage = at(9.31, v, -PI / 2)
    storage.part(0, 0.434, 0, 3.594, 0.819, 0.08, 0x8e8c82)
    for (let d of [-1.29, 1.29]) storage.part(d, 0.706, 0.168, 0.778, 0.065, 0.379, paper)
  }
}
function advanced(r, at, F, seats) {
  ceiling(at, 5.731, 8.955, 7.541, 8.58, 4)
  board(r, F, 5, 1.342)
  screen(at(9.331, 5.746, -PI / 2), 1.613, 1.822, true)
  const lectern = at(8.383, 5.739, PI / 2)
  cart(lectern, 0, 0, 1.374, 0.641)
  devices(lectern, 0, -0.097, 0.76, 'laptop')
  // Four full rows and a shorter row between the two rear doors.
  for (const [j, u] of [6.856, 5.504, 4.152, 2.8, 1.455].entries()) {
    const rear = j === 4
    const v = rear ? 8.54 : 9.017
    for (const s of [-1, 1]) {
      const n = rear ? 3 : 4
      const span = n * 0.775
      const z = v + s * (0.548 + span * 0.5)
      const D = at(u, z, -PI / 2)
      if (n === 4) {
        for (const t of [-1, 1]) cart(D, t * span * 0.25, 0, span * 0.5 - 0.009, 0.558, paper)
      } else cart(D, 0, 0, span, 0.558, paper)
      for (let i = 0; i < n; i++)
        chair(at(u - 0.53, z + (i - (n - 1) * 0.5) * 0.775, -PI / 2), r, seats, rot - PI / 2)
    }
  }
}
export function mathRoom(r, coordinates, chairs) {
  const F = coordinates(...r.fit.slice(0, 3))
  const atFloor = at(coordinates)
  if (r.id === '2810') social(r, atFloor, F, chairs)
  else if (r.id === '2820') computing(r, atFloor, F, chairs)
  else advanced(r, atFloor, F, chairs)
  // The two short projecting piers at the ends of the entry glazing
  // use the same maple finish as the community zone.
  const v = r.id === '2810' ? -8.53 : r.id === '2820' ? 2.771 : 8.44
  const D = atFloor(1.024, v)
  for (const end of [-1, 1]) {
    const z = (r.id === '2820' ? 1.934 : 3.354) * end
    if (!(r.id === '2820' && end > 0)) D.part(0, 1.428, z, 1.864, 2.852, 0.068, birch, 'oak')
  }
  for (const j of [-1, 1])
    D.part(j * 0.414, 2.84, 0, 0.069, 0.065, r.id === '2820' ? 3.56 : 6.28, 0xfffaf2, 'lit')
}

export function communityZone(area, coordinates, seats) {
  southWalk(coordinates)
  const place = at(coordinates)
  const F = place(0, 0),
    { part } = F
  polygon(area.p, 0.007, 0xcdc8bc, 'screed')
  polygon(area.p, 3.044, 0x323230, 'cast')
  part(-4.975, 1.416, 0, 0.294, 2.832, 19.924, birch, 'oak')
  for (let k = -102; k <= 102; k++) {
    const z = k * 0.094
    part(-4.799, 2.096, z, 0.027, 1.205, 0.018, 0x694a30, 'oak')
  }
  part(-5.077, 2.731, 0, 2.77, 0.244, 20.425, white, 'plaster')
  part(-4.873, 0.084, 0, 0.209, 0.156, 20.163, ink)
  for (let k = -5; k <= 5; k++) {
    const z = k * 2.157
    part(-2.454, 3.001, z, 4.822, 0.088, 0.153, ink)
    part(-1.985, 2.864, z, 2.784, 0.082, 0.127, silver)
    part(-1.985, 2.803, z, 2.736, 0.041, 0.097, 0xfff5de, 'lit')
    for (const x of [-2.951, -1.032]) part(x, 2.961, z, 0.016, 0.203, 0.019, ink)
  }
  for (let side of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      // Group the tables in pairs so each booth opens onto an aisle.
      const cushion = side * (3.091 + j * 1.093)
      const z = side * (3.35 + Math.floor(j / 2) * 2.25 + (j % 2) * 0.742)
      const { part } = place(-3.926, z)
      part(0, 0.734, 0, 0.734, 0.06, 0.716, paper, 'inside', 0, true)
      part(0, 0.394, 0, 0.099, 0.659, 0.099, silver)
      part(0, 0.038, 0, 0.507, 0.073, 0.534, 0x7b7f80)
      part(-0.618, 0.219, cushion - z, 0.479, 0.409, 1.093, birch, 'oak', 0, true)
      part(-0.618, 0.444, cushion - z, 0.497, 0.083, 1.084, pebble, 'fabric')
      const [x, pz] = F.point(-4.537, z)
      seats.push({ x, y: 1.191, z: pz, angle: rot - PI / 2, public: true, desk: true })
      chair(place(-3.286, z, PI / 2), undefined, seats, rot + PI / 2, 0x4f545a, false)
    }
    const ta = place(-3.971, 1.393 * side, -PI / 2)
    cart(ta, 0, 0, 1.591, 0.729)
    devices(ta, 0, -0.079, 0.762, 'laptop')
    wheelChair(ta, 0, 0.62, pebble, undefined, seats, rot - PI / 2)
    screen(place(-4.917, 2.389 * side, PI / 2), 1.126, 1.831)
  }
  // Mathematical Expressions. Paired benches face the presentation wall.
  const niche = place(1.198, -2.167, -PI / 2)
  niche.part(0, 1.427, -0.044, 5.443, 2.88, 0.225, paper)
  niche.part(0, 1.584, 0.094, 5.157, 2.182, 0.064, 0xf8f8f7)
  screen(place(1.007, -2.169, -PI / 2), 1.325, 1.889, true)
  niche.part(0, 2.81, 0.664, 5.483, 0.24, 1.869, birch, 'oak')
  for (let k of [-1, 1]) {
    niche.part(k * 2.631, 1.422, 0.604, 0.173, 2.829, 1.972, birch, 'oak')
    niche.part(k * 1.258, 2.658, 1.397, 1.608, 0.039, 0.155, 0xfff4de, 'lit')
    niche.part(k * 1.394, 0.203, 1.658, 1.976, 0.387, 0.491, birch, 'oak', 0, true)
    niche.part(k * 1.394, 0.445, 1.658, 2.017, 0.094, 0.522, pebble, 'fabric')
    for (const j of [-1, 0, 1]) {
      const [x, z] = niche.point(k * 1.394 + j * 0.607, 1.658)
      seats.push({ x, y: 1.194, z, angle: rot - PI / 2, public: true })
    }
  }
}

// The student directions show one turn toward the south, then the
// long covered walk west to the inset entrance. Reconstruct the visible
// concrete beam bays and the dark metal shopfront from the approach photo.
function southWalk(coordinates) {
  const grey = 0x9e9b93,
    concrete = 0xb5b3ad,
    black = 0x20232a
  const F = coordinates(-292.25, 14.09, 0),
    { part } = F
  part(0, -0.036, 0, 69.11, 0.068, 4.107, 0x85867f, 'cast')
  part(32.82, -0.035, -4.904, 3.44, 0.067, 5.998, 0x8a8a86, 'cast')
  part(0, 3.086, 0, 69.11, 0.088, 4.065, 0x8e8b82, 'cast')
  for (let k = 0; k < 4; k++) part(0, 2.913, (k - 1.5) * 1.108, 69.06, 0.306, 0.145, grey, 'cast')
  const width = 68.893 / 11
  for (let i = 0; i <= 11; i++) {
    const x = i * width - 34.448
    part(x, 2.86, 0, 0.284, 0.444, 4.066, concrete, 'cast')
    part(x, 1.449, 1.85, 0.389, 2.898, 0.426, concrete, 'cast', 0, true)
    if (!i) continue
    part(x - width * 0.5, 2.963, -0.978, 2.193, 0.089, 0.226, silver)
    part(x - width * 0.5, 2.907, -0.978, 2.121, 0.038, 0.194, 0xfff6e3, 'lit')
    part(x - width * 0.5, 0.002, 0.499, 0.019, 0.015, 3.247, 0x686963)
  }
  // The south light reaches 2830 through these windows. The separate
  // spans share a pier at their join and use the real scene outside.
  for (let x of [-309.484, -275.034]) {
    const side = coordinates(x, 16.065, PI)
    commonWindow(side, x, 16.065, PI, 34.107, 4.88, -9.35, 1.614, 2.242, 0x393b40, 22)
    side.part(0, 0.21, 0.144, 34.433, 0.425, 0.266, 0x8d8d83, 'cast')
  }
  for (let x of [-301.84, -295.5, -289.16, -282.82, -276.48, -270.14, -263.8]) {
    const { part } = coordinates(x, 12.109, 0)
    part(0, 1.517, 0.012, 6.311, 3.017, 0.147, grey, 'cast')
    for (let i = 0; i < 6; i++) part(0, 0.282 + i * 0.505, 0.091, 6.289, 0.016, 0.016, 0x716f68)
    part(0, 0.163, 0.107, 6.309, 0.289, 0.077, 0x575d5b, 'cast')
    part(2.92, 1.358, 0.124, 0.41, 2.84, 0.375, concrete, 'cast')
    const hatch = x === -289.16 || x === -301.84
    if (hatch) {
      part(0, 1.14, 0.145, 2.119, 2.266, 0.162, ink)
      for (let h of [-1, 1]) {
        part(h * 0.487, 1.105, 0.231, 0.946, 2.155, 0.054, 0x4b4a4b)
        part(h * 0.104, 1.021, 0.273, 0.029, 0.508, 0.076, silver)
      }
    } else {
      part(0, 1.603, 0.135, 5.378, 1.596, 0.163, ink)
      part(0, 1.594, 0.226, 5.207, 1.469, 0.031, 0x767f7b, 'frosted')
      for (let k of [-1, 1]) part(0.889 * k, 1.604, 0.267, 0.061, 1.546, 0.076, black)
    }
  }
  const route = coordinates(-259.431, 15.64, PI)
  route.part(0, 2.486, 0, 3.028, 0.441, 0.097, black)
  route.label('Math West    /    2800    →', 0, 2.492, 0.061, 2.864, 0.33, '#262b31', '#fff')
  for (let x of [-263.4, -299.331]) {
    const { part, label } = coordinates(x, 14.031, PI / 2)
    part(0, 2.471, 0, 2.454, 0.371, 0.075, ink)
    label('Math West     ↑', 0, 2.478, 0.052, 2.242, 0.252, '#262b31', '#fff')
    const east = x < -278 ? 'Rotunda    /    AQ     ↑' : 'Convocation Mall    /    AQ     ↑'
    label(east, 0, 2.478, -0.052, 2.253, 0.277, '#262b31', '#fff', PI)
    for (let s of [-1, 1]) part(s * 0.817, 2.788, 0, 0.019, 0.412, 0.023, silver)
  }
  const turn = coordinates(-259.431, 9.197, 0)
  for (let z of [-1.239, 1.261]) {
    turn.part(0, 2.831, z, 3.423, 0.362, 0.311, grey, 'cast')
    turn.part(0, 2.606, z, 1.311, 0.064, 0.15, 0xfff8e4, 'lit')
  }
  turn.part(0, 1.173, -2.86, 2.242, 2.341, 0.149, ink)
  for (let i of [-1, 1]) {
    turn.part(i * 0.523, 1.085, -2.738, 0.963, 2.102, 0.077, 0x627a80, 'frosted')
    turn.part(i * 0.113, 1.096, -2.691, 0.049, 0.57, 0.04, metallic)
  }
  turn.label('Rotunda', 0, 2.488, -2.733, 2.22, 0.314, '#263034', '#fff')
  const entry = coordinates(-322.661, 10.51, 0)
  for (let s of [-1, 1]) {
    entry.part(s * 2.231, 1.484, 0, 2.748, 2.968, 0.115, 0x91a4a9, 'clearRail', 0, true)
    for (let x of [0.861, 2.048, 3.1]) entry.part(x * s, 1.488, 0, 0.064, 2.962, 0.168, black)
    entry.part(s * 2.162, 0.083, 0, 2.692, 0.154, 0.199, black)
    entry.part(s * 3.612, 1.488, 0.012, 1.085, 2.976, 0.321, black)
    entry.part(s * 0.926, 1.105, -0.478, 0.085, 2.166, 0.976, 0x9baba8, 'clearRail')
    entry.part(s * 0.926, 1.111, -0.939, 0.101, 2.218, 0.068, black)
    for (let h of [0.117, 1.087, 2.16]) entry.part(s * 0.926, h, -0.48, 0.12, 0.076, 0.928, black)
  }
  entry.part(0, 2.874, 0, 8.219, 0.487, 0.336, black)
  entry.part(0, 2.259, 0, 6.271, 0.107, 0.133, black)
  entry.label('[ m a t h ]', 3.58, 1.773, 0.187, 0.879, 0.284, '#222630', '#e3e4dd')
  entry.label('[ w e s t ]', 3.58, 1.548, 0.188, 0.879, 0.284, '#222630', '#e3e4dd')
  entry.label('WMC  2800', 3.58, 1.277, 0.193, 0.692, 0.164, '#222630', '#e3e4dd')
  entry.label('Department of Mathematics', 0, 2.444, 0.107, 2.65, 0.214, '#2c2e34', '#f6f5ee')
  entry.label('South walk   /   Rotunda', 0, 2.444, -0.107, 2.657, 0.218, '#2c2e34', '#eeeeeb', PI)
  const far = coordinates(-322.41, -13.525, 0)
  far.part(0, 1.338, 0, 4.019, 2.677, 0.113, ink)
  for (let x of [-1.44, -0.48, 0.48, 1.44]) {
    far.part(x, 1.247, 0.112, 0.883, 2.229, 0.07, 0xa9afa8, 'frosted')
    far.part(x, 0.993, 0.161, 0.917, 0.061, 0.058, ink)
  }
  far.label('[ math west ]', 0, 2.486, 0.11, 1.727, 0.245, '#252731', '#fff')
}
const metallic = 0xa9abad
