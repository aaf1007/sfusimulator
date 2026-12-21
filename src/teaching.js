import { drawnDesks, tabletRows, stackChair } from './seminars.js'
import { devices, treatment } from './classrooms.js'
import { PI, metal, box, cyl, sign, beam, spot, pick, tint } from './kit.js'
import { clamp, inPolygon, solid } from './space.js'

// Furnishing estimates for the rooms with photographs but no measured
// furniture drawing. Rooms with their own diagrams use drawnDesks.
const plans = {}
function register(code, numbers, ...layout) {
  for (const n of numbers.split(' ')) plans[code + ' ' + n] = layout
}
register('WMC', '2507', 'rows', 4, 9, 0)
register('WMC', '2503', 'rows', 5, 9, 0)
register('AQ', '2120 5029 5046', 'u', 6, 5, 0)
register('AQ', '5020', 'u', 6, 7, 2, 3)
register('AQ', '5048', 'u', 6, 5, 1, 3)
register('AQ', '4115', 'rows', 3, 4, 0)
register('AQ', '4120 4140', 'rows', 6, 6, 0)
register('AQ', '4130', 'rows', 7, 6, 0)
register('AQ', '4150', 'rows', 8, 6, 0)
register('EDB', '7505 8502', 'groups', 5, 2, 4)
register('EDB', '7506', 'groups', 7, 3, 5)
register('EDB', '7610', 'groups', 7, 4, 5)
register('EDB', '7608', 'groups', 8, 3, 5, 'round')
register('EDB', '7600', 'groups', 8, 2, 5)
register('EDB', '7509', 'groups', 8, 4, 5)
register('EDB', '8620.1 8620.2', 'groups', 8, 2, 4)
register('WMC', '2200 2202', 'rows', 5, 8, 2)
register('WMC', '2220', 'rows', 7, 5, 2)
register('WMC', '2230', 'rows', 7, 9, 2)
register('WMC', '2533 3513 3515', 'u', 6, 6, 1, 3)
register('WMC', '3255 3511 3533', 'u', 7, 6, 2, 3)
register('WMC', '3531', 'u', 6, 6, 0)
register('BLU', '9655', 'rows', 4, 6, 0)
const dark = 0x3c4244,
  steel = 0x8e918f
export function furniture(room, coordinates, chairs) {
  if (room.desks) return drawnDesks(room, coordinates, chairs)
  if (treatment(room).tablets) return tabletRows(room, coordinates, chairs)
  let layout = plans[room.b + ' ' + room.id]
  if (!room.usable) return false
  const [x, z, width, depth] = room.usable,
    a = room.fit[2],
    c = Math.cos(a),
    s = Math.sin(a)
  const w = (Math.abs(c) > 0.7 ? width : depth) + 0.22,
    d = (Math.abs(c) > 0.7 ? depth : width) + 0.22
  const { part, point } = coordinates(x, z, a)
  const style = treatment(room)
  const wood = (room.b === 'EDB' && room.id === '7608') || room.b === 'RCB' || room.type === 'seminar'
  if (!layout) {
    if (room.type === 'seminar')
      layout = ['conference', Math.max(2, Math.min(7, Math.floor((d - 2.31) / 0.68))), w > 4.63 ? 2 : 1]
    else return false
  }
  const top = wood
    ? 0xc99868
    : room.b === 'AQ'
      ? 0xe1d7c0
      : style.west
        ? 0xeee7d5
        : room.b === 'EDB' && room.id === '7506'
          ? 0x7a7066
          : 0xd9dbd4
  let serial = 0
  const rainbow = [0x962f34, 0x276584, 0xe2bd47, 0xbd2a3f, 0x305877, 0xe9c747, 0x305880]
  const school = [0x7eb32f, 0xfbb52c, 0xdf372e, 0x598399, 0xe6652e]
  const chairColor = () => {
    const i = serial++
    if (style.upper) return 0xd6b658
    if (style.hub || (style.education && ['7505', '8502', '7610'].includes(room.id)))
      return school[i % 5]
    if (style.education) return 0x232e35
    if (style.west) {
      if (room.id === '3515' || room.id === '3517') return 0xe7d098
      if (['3513', '2202', '2220'].includes(room.id)) return 0x43474b
      if (room.id === '2507') return i % 8 === 5 ? 0x928080 : 0x2a5d89
      return rainbow[(i * 3 + Math.floor(i / 7)) % rainbow.length]
    }
    return room.b === 'AQ'
      ? 0x3b3f39
      : room.b === 'BLU'
        ? 0x214c62
        : room.b === 'SWH'
          ? 0x304353
          : 0x495765
  }
  const [family, count, side, extra, island] = layout
  const [dx, dz] = room.door
  const localSeats = []
  function seat(X, Z, angle) {
    const F = coordinates(X, Z, angle),
      { part } = F
    if (Math.hypot(dx - X, dz - Z) < 0.93 || !inPolygon(X, Z, room.p) || solid(X, 0, Z, 0.16)) return
    if (localSeats.some((q) => (q.x - X) ** 2 + (q.z - Z) ** 2 < 0.446 ** 2)) return
    localSeats.push({ x: X, z: Z })
    const chair = chairColor()
    chairs.push({ x: X, y: 1.176, z: Z, angle, room, desk: true })
    if (style.aq || style.west || room.b === 'RCB' || (room.b === 'BLU' && room.id === '9655')) {
      stackChair(F, angle, room.b === 'RCB' ? 0xad2e3e : chair)
      return true
    }
    part(0, 0.444, 0, 0.43, 0.077, 0.424, chair, 'fabric')
    part(0, 0.692, 0.205, 0.421, 0.394, 0.056, chair, 'fabric', 0, false, 0.13)
    part(0, 0.498, 0.185, 0.37, 0.102, 0.055, tint(chair, 0.84), 'fabric')
    if (style.education) {
      part(0, 0.238, 0, 0.066, 0.401, 0.064, steel)
      for (let j = 0; j < 5; j++) {
        const a = (2 * PI * j) / 5
        part(0.124 * Math.sin(a), 0.087, 0.124 * Math.cos(a), 0.043, 0.048, 0.272, dark, 'inside', a)
        part(0.234 * Math.sin(a), 0.043, 0.234 * Math.cos(a), 0.057, 0.072, 0.061, dark, 'inside', a)
      }
      return true
    }
    for (let q of [-1, 1]) {
      part(q * 0.18, 0.406, 0.174, 0.025, 0.742, 0.035, dark, 'inside', 0, false, 0.054)
      part(q * 0.18, 0.204, -0.169, 0.026, 0.41, 0.024, dark)
      part(q * 0.18, 0.03, 0, 0.037, 0.04, 0.429, dark)
    }
  }
  let total = 0
  function table(u, v, rot, n, length, back = 1, size = 0.56) {
    const [X, Z] = point(u, v),
      b = a + rot,
      F = coordinates(X, Z, b),
      part = F.part
    if (
      ![-1, 1].every((i) =>
        [-1, 1].every((j) => inPolygon(...F.point(i * length * 0.51, j * size * 0.53), room.p)),
      )
    )
      return
    const [ux, uz] = [dx - X, dz - Z]
    if (
      Math.abs(ux * Math.cos(b) - uz * Math.sin(b)) < length * 0.5 + 0.49 &&
      Math.abs(ux * Math.sin(b) + uz * Math.cos(b)) < size * 0.5 + 0.7
    )
      return
    part(0, 0.741, 0, length, 0.055, size, top, wood ? 'oak' : 'inside', 0, true)
    part(0, 0.697, 0, length - 0.04, 0.045, size * 0.93, 0x56575a)
    if (style.west) {
      for (let q of [-1, 1]) part(0, 0.732, q * size * 0.5, length, 0.037, 0.012, 0x9a734b)
    }
    for (let i of [-1, 1]) {
      const U = (length * 0.5 - 0.087) * i
      part(U, 0.371, 0, 0.043, 0.68, 0.074, metal)
      part(U, 0.058, 0, 0.053, 0.087, size - 0.032, metal)
      part(U, 0.39, 0, 0.036, 0.58, 0.067, steel)
    }
    if (style.west && ['2202', '2507'].includes(room.id))
      part(0, 0.487, -size * 0.477, length - 0.04, 0.432, 0.047, 0xb1b2aa)
    if (n && total % 7 === 3 && length > 1.29)
      devices(F, length * 0.186, 0.01, 0.774, total % 2 ? 'book' : 'laptop')
    if (n) {
      for (let j = 0; j < n; j++) {
        const pos = ((j + 0.5) / n - 0.5) * length
        if (back >= 0) seat(...F.point(pos, size * 0.5 + 0.224), b)
        if (back <= 0) seat(...F.point(pos, -size * 0.5 - 0.224), b + PI)
      }
    }
    total++
  }
  if (family === 'groups') {
    const rows = Math.ceil(count / side),
      step = (d - 1.244) / rows,
      span = (w - 0.79) / side
    const rad = Math.min(0.87, span * 0.288, step * 0.251)
    for (let i = 0; i < count; i++) {
      const m = Math.floor(i / side),
        j = i % side,
        cols = Math.min(side, count - m * side)
      const u = (j - (cols - 1) * 0.5) * span,
        v =
          (m - (rows - 1) * 0.5) * step +
          (style.hub ? -0.243 : room.b === 'EDB' && room.id === '7505' ? 0.467 : 0.18)
      const [px, pz] = point(u, v)
      if (Math.hypot(px - dx, pz - dz) < rad + 1.075 || !inPolygon(px, pz, room.p)) continue
      const round = island === 'round',
        F = coordinates(px, pz, a)
      if (round) {
        cyl(px, 0.734, pz, rad, rad, 0.056, top, 'oak', 18, a)
        cyl(px, 0.365, pz, 0.064, 0.096, 0.72, steel, 'inside', 8)
        cyl(px, 0.04, pz, 0.346, 0.363, 0.061, dark, 'inside', 10)
        blockTable(px, pz, rad)
        for (let q = 0; q < extra; q++) {
          let b = a + (2 * PI * (q + 0.48)) / extra
          seat(px + Math.sin(b) * (rad + 0.241), pz + Math.cos(b) * (rad + 0.241), b)
        }
      } else {
        const depth = Math.min(1.19, rad * 1.62)
        table(u, v, 0, 2, rad * 2, 0, depth)
        if (extra === 5)
          seat(...F.point((j % 2 ? 1 : -1) * (rad + 0.226), 0), a + (j % 2 ? PI / 2 : -PI / 2))
      }
      total++
    }
  } else if (family === 'rows') {
    const banks = extra || 1
    const columns = Array(banks).fill(side)
    const places = columns.reduce((a, b) => a + b)
    const gap = banks === 2 ? Math.min(0.98, w * 0.129) : 0
    const pitch = Math.min(
      0.662,
      (w - gap - Math.min(1.236, Math.max(0.68, w - 0.535 * places - gap))) / places,
    )
    const step = Math.min(1.55, (d - 2.11) / Math.max(1, count - 1))
    for (let j = 0; j < count; j++) {
      const v = d * 0.5 - 1.14 - (count - 1 - j) * step
      let left = -(places * pitch + gap) * 0.5
      for (let i = 0; i < banks; i++) {
        const n = columns[i],
          tables = Math.ceil(n / 3)
        for (let k = 0; k < tables; k++) {
          const seats = Math.round(((k + 1) * n) / tables) - Math.round((k * n) / tables)
          table(left + seats * pitch * 0.5, v, 0, seats, seats * pitch - 0.014)
          left += seats * pitch
        }
        left += gap
      }
    }
  } else if (family === 'u') {
    const deep = room.b === 'AQ' && room.id === '5020'
    // The end rooms in West Mall have a narrow bay beside the board.
    // Centre the horseshoe on the walls and leave an aisle on both sides.
    const narrow = room.b === 'WMC' && (room.id === '2533' || room.id === '3531')
    const centre = narrow ? -0.12 : 0
    const depth = narrow ? 0.5 : 0.56
    const span = narrow ? 4.04 : Math.min(w - 1.427, count * 0.67 + 1.1)
    const back = d * 0.5 - (deep ? 1.286 : 0.972)
    const width = Math.min(Math.max(d - 2.33, Math.min(0.513 * side, d - 1.572)), side * 0.66)
    const half = Math.max(0.6, (span - 0.51) * 0.5)
    const sideCentre = back - depth / 2 - 0.007 - width * 0.5
    table(centre, back, 0, count, span, 1, depth)
    for (const q of [-1, 1])
      table(centre + q * half, sideCentre, (q * PI) / 2, side, width - 0.016, 1, depth)
    for (let k = 0; k < extra; k++) {
      const v = back - 1.28 - (k + 0.29) * Math.min(1.21, width / (extra + 0.31))
      const length = narrow ? 1.66 : Math.min(island * 0.618, Math.max(1.48, span - 1.825))
      if (v >= -d / 2 + 1.22) table(centre, v, 0, island, length, 1, depth)
    }
  } else if (family === 'conference') {
    const length = Math.min(d - 2.16, count * 0.68),
      span = Math.min(w - 1.92, side * 0.52),
      v = 0.18
    if (span > 1.35 && length > 1) {
      for (let q of [-1, 1]) {
        table(q * (span * 0.5 - 0.304), v, (q * PI) / 2, count, length)
        table(0, v + q * (length * 0.5 + 0.273), q === -1 ? PI : 0, side, span)
      }
    } else if (length > 0.76) table(0, v, PI / 2, count, length, 0, 0.95)
  }
  return total > 0
}
import { block } from './space.js'
function blockTable(x, z, r) {
  block(x, 0.462, z, 1.56 * r, 0.79, 1.56 * r).tableRadius = r
}
