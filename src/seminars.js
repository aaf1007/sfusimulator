import * as T from 'three'
import { PI, shape, spot } from './kit.js'
import { solid, inPolygon, block } from './space.js'
import { devices } from './classrooms.js'

const chrome = 0xb0b4b4,
  steel = 0x393a39,
  silver = 0xb0b1ab,
  ash = 0x5e5f61
// Pressed plastic on bent tubular frames in the older seminar rooms.
function mould(upright) {
  const g = new T.BoxGeometry(1, 1, 1, 6, upright ? 4 : 1, upright ? 1 : 5)
  const attr = g.attributes.position
  for (let i = 0; i < attr.count; i++) {
    let x = attr.getX(i),
      y = attr.getY(i),
      z = attr.getZ(i)
    const t = upright ? y : z
    if (Math.abs(x) > 0.48 && Math.abs(t) > 0.47) {
      x *= 0.883
      if (upright) y *= 0.856
      else z *= 0.85
    }
    if (upright) {
      z -= 3.19 * x * x + 0.78 * y * y
      x *= 1 + 0.197 * y
    } else y += 2.36 * x * x + 0.51 * z * z
    attr.setXYZ(i, x, y, z)
  }
  g.computeVertexNormals()
  return g
}
const seat = mould(false),
  back = mould(true)
function rounded(F, angle) {
  return (geo, u, y, v, w, h, d, col, m, pitch = 0) => {
    const [x, z] = F.point(u, v)
    shape(geo, x, y, z, w, h, d, col, m, angle, pitch)
  }
}
export function stackChair(F, angle, paint) {
  const { part } = F,
    form = rounded(F, angle)
  form(seat, 0, 0.433, 0.0, 0.413, 0.036, 0.407, paint, 'polymer', -0.048)
  form(back, 0, 0.732, 0.21, 0.423, 0.274, 0.041, paint, 'polymer', 0.157)
  for (const q of [-1, 1]) {
    part(q * 0.184, 0.054, 0.036, 0.021, 0.023, 0.461, chrome)
    part(q * 0.184, 0.234, -0.184, 0.021, 0.384, 0.021, chrome, 'inside', 0, false, 0.077)
    part(q * 0.184, 0.241, 0.228, 0.021, 0.401, 0.022, chrome, 'inside', 0, false, -0.148)
    part(q * 0.184, 0.412, 0.023, 0.024, 0.022, 0.383, chrome)
    part(q * 0.162, 0.593, 0.192, 0.019, 0.361, 0.021, silver, 'inside', 0, false, 0.146)
    for (let t of [-1, 1]) part(q * 0.18, 0.027, t * 0.142 + 0.034, 0.044, 0.045, 0.06, ash)
  }
  for (let v of [-0.117, 0.135]) part(0, 0.408, v, 0.388, 0.028, 0.029, chrome)
}

export function tablet(F, angle) {
  const { part } = F,
    form = rounded(F, angle)
  const edge = 0xe1ded4,
    cloth = 0x838788
  form(back, 0, 0.724, 0.2, 0.48, 0.499, 0.098, edge, 'shell', 0.113)
  form(back, 0, 0.721, 0.149, 0.449, 0.467, 0.086, cloth, 'upholstery', 0.113)
  form(back, 0, 0.719, 0.227, 0.411, 0.409, 0.067, 0xa8adac, 'shell', 0.113)
  form(seat, 0, 0.44, -0.017, 0.473, 0.081, 0.439, cloth, 'upholstery', -0.061)
  part(0, 0.384, 0, 0.476, 0.054, 0.411, edge, 'polymer')
  part(0, 0.235, 0.011, 0.074, 0.413, 0.124, steel)
  part(0, 0.295, 0.031, 0.605, 0.066, 0.098, steel)
  part(0, 0.063, 0.016, 0.111, 0.061, 0.42, steel)
  for (const q of [-1, 1]) {
    part(q * 0.247, 0.486, 0.031, 0.034, 0.301, 0.114, steel)
    part(q * 0.274, 0.638, -0.022, 0.067, 0.051, 0.367, 0xe7c492, 'birch', 0, false, 0.107)
    part(q * 0.256, 0.498, 0.143, 0.042, 0.334, 0.036, steel, 'inside', 0, false, -0.108)
  }
  // The writing leaf is stowed vertically by the arm when the seat is empty.
  part(0.29, 0.436, -0.083, 0.025, 0.354, 0.315, 0xe9e7dc, 'shell', 0, false, 0.144)
  part(0.276, 0.581, -0.074, 0.052, 0.068, 0.084, ash)
}
const warm = 0xe6c775
function swatch(r, idx) {
  if (r.b === 'AQ') return r.id.startsWith('5') ? warm : 0x373b3e
  if (r.b === 'WMC') {
    if (['2260', '2268', '2501'].includes(r.id)) return 0xb62b36
    if (['2521', '2523', '2530', '2531', '2532', '2507', '2220', '2202'].includes(r.id)) return 0x20508a
    if (['3251', '3253'].includes(r.id)) return 0x777967
    if (['3517', '3513', '3515', '3535'].includes(r.id)) return warm
    return [0x87263e, 0x395878, 0xe7b951, 0x32496d][(idx + Math.floor(idx / 6)) % 4]
  }
  if (r.b === 'RCB') return 0xac2738
  if (r.b === 'BLU' || r.b === 'SWH') return 0xb32c2f
  if (r.b === 'SECB') return 0x304159
  return 0x4d5966
}
// Each RCB island is a pair of folding tables pushed together along
// their wide edges. Three inset bars approximate the hexagonal collision.
const halfHex = new T.BoxGeometry(1, 1, 1)
const positions = halfHex.attributes.position
for (let i = 0; i < positions.count; i++) {
  if (positions.getZ(i) > 0) positions.setX(i, positions.getX(i) * 0.5)
}
halfHex.computeVertexNormals()
function groupTables(room, coordinates, seats) {
  for (const [x, z, yaw, r] of room.pods) {
    const t = r * Math.sqrt(3) * 0.5
    spot(x, 0, z, 2.92 * r, 2.7 * r, yaw)
    for (const a of [yaw, yaw + PI]) {
      const { part, point } = coordinates(x, z, a)
      const [cx, cz] = point(0, t * 0.5)
      shape(halfHex, cx, 0.731, cz, r * 2, 0.056, t - 0.004, 0x956747, 'oak', a)
      shape(halfHex, cx, 0.76, cz, r * 2 - 0.011, 0.014, t - 0.013, 0xebe2c6, 'inside', a)
      for (const v of [0.117, t - 0.109]) {
        const span = r * (v > 0.12 ? 0.479 : 0.754)
        for (const q of [-1, 1]) {
          part(q * span, 0.366, v, 0.042, 0.685, 0.042, chrome)
          part(q * span, 0.038, v, 0.052, 0.048, 0.055, steel)
        }
        part(0, 0.658, v, span * 2 + 0.03, 0.067, 0.034, ash)
      }
    }
    for (let i = 0; i < 6; i++) {
      const angle = yaw + (i * PI) / 3
      if (i < 3) block(x, 0.45, z, r * 0.986, 0.646, r * 1.708, angle)
      const cx = x + Math.sin(angle) * (t + 0.227),
        cz = z + Math.cos(angle) * (t + 0.227)
      seats.push({ x: cx, y: 1.176, z: cz, angle, room, desk: true })
    }
  }
}
export function drawnDesks(room, coordinates, chairs) {
  const doors = room.doors || [room.door]
  const seats = []
  const aq = room.b === 'AQ',
    rcb = room.b === 'RCB'
  const top = aq
    ? 0xe5ddca
    : rcb
      ? 0xf1ead8
      : room.b === 'WMC'
        ? 0xf3eedd
        : room.b === 'SECB'
          ? 0xe8d2aa
          : 0xe4e1d7
  const trim = aq ? 0x9a633e : rcb || room.b === 'WMC' ? 0xad7850 : 0x8c8880
  const frame = aq || rcb ? chrome : steel
  if (room.pods) groupTables(room, coordinates, seats)
  if (room.piers)
    for (const [x, z] of room.piers) {
      const { part } = coordinates(x, z, 0.004)
      part(0, 1.596, 0, 0.29, 3.192, 0.29, 0xe3dfcd, 'inside', 0, true)
      part(0, 0.075, 0, 0.306, 0.15, 0.306, 0x8a8982)
    }
  const tables = room.desks
  for (const [i, [x, z, yaw, length, depth, count, teaching]] of tables.entries()) {
    const F = coordinates(x, z, yaw),
      { part, point } = F
    if (
      ![-1, 1].every((u) =>
        [-1, 1].every((v) => inPolygon(...point(u * length * 0.5, v * depth * 0.5), room.p)),
      )
    )
      continue
    const l = length - 0.011,
      d = depth - 0.008
    part(0, 0.74, 0, l, 0.044, d, trim, aq ? 'oak' : 'inside', 0, true)
    part(0, 0.764, 0, l - 0.008, 0.014, d - 0.006, top, rcb ? 'birch' : 'inside')
    part(0, 0.699, 0, l - 0.062, 0.044, 0.061, ash)
    for (const q of [-1, 1]) {
      const u = q * (length * 0.5 - 0.103)
      if (aq || rcb) {
        for (const k of [-1, 1]) part(u, 0.377, k * (depth * 0.5 - 0.073), 0.029, 0.683, 0.029, frame)
        part(u, 0.071, 0, 0.039, 0.038, d - 0.063, frame)
        for (const k of [-1, 1]) part(u, 0.031, k * (depth * 0.5 - 0.063), 0.043, 0.055, 0.049, steel)
      } else {
        const leg = room.b === 'BLU' || room.b === 'SWH' ? 0x8f9290 : steel
        part(u, 0.378, 0, 0.062, 0.68, 0.153, leg)
        part(u, 0.064, 0, 0.069, 0.067, d - 0.014, leg)
        part(u, 0.706, 0.005, 0.076, 0.037, d - 0.027, ash)
      }
    }
    spot(x, 0, z, l * 1.17, d * 1.625, yaw)
    if (teaching && rcb) part(0, 0.498, -depth * 0.5 + 0.074, l - 0.11, 0.41, 0.044, 0x6d4d40, 'oak')
    if (i === 1 && !teaching && length > 1.51) devices(F, 0.308, 0.013, 0.778, 'book')
    if (teaching && length > 1.47 && room.id !== '5004') devices(F, 0.278, 0.013, 0.779, 'laptop')
    for (let j = 0; j < count; j++) {
      const u = length * ((j + 0.5) / count - 0.5)
      const [cx, cz] = point(u, d * 0.5 + 0.236)
      if (doors.some(([x, z]) => Math.hypot(x - cx, z - cz) < 0.794) || !inPolygon(cx, cz, room.p))
        continue
      if (seats.some((p) => (p.x - cx) ** 2 + (p.z - cz) ** 2 < 0.407 ** 2)) continue
      seats.push({ x: cx, y: 1.176, z: cz, angle: yaw, room, desk: true })
    }
  }
  let i = 0
  for (const s of seats) {
    const { x, z, angle } = s
    if (solid(x, 0, z, 0.152)) continue
    stackChair(coordinates(x, z, angle), angle, swatch(room, i++))
    chairs.push(s)
  }
  return true
}

// The 5030 and 5037 diagrams show alternating banks of tablet seats,
// an open space at the end of the front row and three places at the desk.
// Positions are relative to the teaching wall. The two diagrams face in
// opposite directions, with the table beside the window in both rooms.
export const aqTabletPlans = {
  5030: {
    table: [-1.903, 1.647, 1.879],
    first: 3.098,
    spacing: 1.203,
    left: -2.512,
    pitch: 0.616,
    rows: 4,
  },
  5037: {
    table: [-2.297, 1.234, 1.824],
    first: 2.496,
    spacing: 1.123,
    left: -2.076,
    pitch: 0.603,
    rows: 7,
  },
}
export function tabletRows(room, coordinates, chairs) {
  const doors = room.doors || [room.door]
  const [ox, oz, a, w, d] = room.fit,
    fx = coordinates(ox, oz, a)
  const [cx, cz] = room.usable
  const center = (cx - ox) * Math.cos(a) - (cz - oz) * Math.sin(a)
  const short = ['5005', '5008'].includes(room.id),
    medium = ['5006', '5007'].includes(room.id)
  const plan = aqTabletPlans[room.id]
  if (plan) {
    const [u, v, width] = plan.table
    for (let k = -1; k <= 1; k++) {
      const [x, z] = fx.point(u + (k * width) / 3, v - 0.541)
      stackChair(coordinates(x, z, a + PI), a + PI, 0x757e7c)
      chairs.push({ x, y: 1.181, z, angle: a + PI, room, desk: true })
    }
  }
  const rows = plan?.rows ?? (short ? 3 : medium ? 4 : 7)
  const count = short || medium ? 7 : 9
  const start = plan?.first ?? (short ? 1.956 : medium ? 2.105 : 2.427)
  const step = plan?.spacing ?? Math.min(1.059, (d - start - 0.684) / (rows - 1))
  const pitch = plan?.pitch ?? 0.623
  for (let j = 0; j < rows; j++) {
    const v = start + j * step
    const cut = j === 0 && !!plan
    const n = cut ? count - 2 : count
    for (let k = 0; k < n; k++) {
      const u = plan ? plan.left + (k - (j % 2) * 0.5) * pitch : center + (k - (count - 1) * 0.5) * pitch
      const [x, z] = fx.point(u, v)
      if (doors.some(([dx, dz]) => Math.hypot(dx - x, dz - z) < 0.889)) continue
      if (!inPolygon(x, z, room.p) || solid(x, 0, z, 0.22)) continue
      tablet(coordinates(x, z, a), a)
      chairs.push({ x, y: 1.181, z, angle: a, room, desk: true })
    }
  }
  return true
}
