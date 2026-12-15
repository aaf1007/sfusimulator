// Capacities and AV configurations are published by Geography and SFU
// Computing Science. The desk banks are fitted to the surveyed polygons.
import { PI, spot } from './kit.js'
import { clockAt, devices } from './classrooms.js'
const black = 0x212429,
  dark = 0x393c40,
  metal = 0x888784,
  tan = 0xc2a780,
  red = 0x983140
const banks = {
  'ASB 9700': {
    start: 2.671,
    spacing: 1.727,
    rows: Array(5).fill([5, 5, 5, 5]),
    pitch: 1.006,
    gap: 1.319,
    screens: [-5.221, 5.221],
    station: -1.051,
    tvs: true,
  },
  'ASB 9838': {
    start: 2.472,
    spacing: 1.854,
    rows: [[6, 6], ...Array(4).fill([5, 5, 5])],
    centres: [-0.831, -2.007, -2.007, -2.007, -2.007],
    pitch: 0.936,
    gap: 1.134,
    screens: [-3.324, 0.024],
    station: -0.927,
  },
  'ASB 9804': {
    start: 2.194,
    spacing: 1.479,
    rows: Array(5).fill([3, 3]),
    pitch: 0.978,
    gap: 1.207,
    station: -2.867,
  },
  'ASB 9840': {
    start: 2.225,
    spacing: 1.639,
    rows: [
      [3, 4],
      [4, 4],
      [3, 4],
      [4, 4],
      [3, 4],
    ],
    pitch: 0.886,
    gap: 1.143,
    center: 0.469,
    station: 2.628,
  },
  'ASB 9820': { start: 1.145, spacing: 1.366, rows: Array(5).fill([3]), pitch: 0.912, center: -0.434 },
  'AQ 2109': {
    start: 1.878,
    spacing: 1.425,
    rows: [
      [4, 3],
      [4, 3],
      [4, 3],
      [3, 3],
    ],
    pitch: 1.072,
    gap: 1.193,
    screens: [-1.828, 1.828],
    dual: true,
  },
  'AQ 2111': { start: 1.378, spacing: 1.377, rows: Array(3).fill([4, 4]), pitch: 0.852, gap: 1.122 },
  'AQ 2113': {
    start: 1.593,
    spacing: 1.476,
    rows: [
      [2, 2],
      [2, 3],
      [2, 3],
    ],
    pitch: 0.884,
    gap: 1.13,
  },
}
export function computer(F, u, v, pitch, dual, style) {
  const { part } = F
  const width = dual ? 0.472 : style ? 0.601 : 0.51
  for (let j of dual ? [-1, 1] : [0]) {
    const x = u + j * 0.242,
      z = v - 0.134
    part(x, 0.788, z, 0.218, 0.033, 0.174, black)
    part(x, 0.928, z - 0.024, 0.052, 0.314, 0.056, dark)
    part(x, 1.109, z, width, 0.043 + width * 0.561, 0.043, black, 'inside', -0.114 * j)
    part(
      x - 0.003 * j,
      1.116,
      z + 0.026,
      width - 0.019,
      width * 0.567,
      0.014,
      0xffffff,
      'display',
      -0.114 * j,
    )
    part(x + width * 0.404, 0.937, z + 0.029, 0.024, 0.009, 0.008, 0xa3e169, 'lit')
  }
  part(u - 0.049, 0.787, v + 0.134, 0.397, 0.025, 0.146, black)
  part(u + 0.232, 0.789, v + 0.134, 0.131, 0.009, 0.191, dark)
  part(u + 0.231, 0.804, v + 0.13, 0.061, 0.037, 0.107, black)
  for (let j = 0; j < 4; j++)
    part(u - 0.058, 0.803, v + 0.092 + j * 0.028, 0.325, 0.009, 0.021, 0x555655)
  const x = u + pitch * 0.363
  part(x, 0.426, v - 0.084, 0.157, 0.473, 0.397, black)
  part(x, 0.643, v + 0.117, 0.126, 0.036, 0.019, 0x515556)
  part(x + 0.045, 0.616, v + 0.123, 0.016, 0.013, 0.012, 0x9aefe7, 'lit')
  for (let k = 0; k < 6; k++) part(x, 0.328 + k * 0.033, v + 0.116, 0.115, 0.012, 0.017, 0x454448)
}
export function taskChair(F, u, v, colour) {
  const { part, point } = F
  part(u, 0.437, v, 0.484, 0.078, 0.432, colour, 'fabric')
  part(u, 0.707, v + 0.198, 0.454, 0.434, 0.057, colour, 'fabric', 0, false, 0.106)
  part(u, 0.68, v + 0.237, 0.117, 0.467, 0.039, black, 'inside', 0, false, 0.106)
  part(u, 0.224, v, 0.076, 0.439, 0.073, black)
  for (let s of [-1, 1]) {
    part(u + s * 0.219, 0.529, v + 0.044, 0.037, 0.231, 0.044, dark)
    part(u + s * 0.217, 0.65, v + 0.044, 0.061, 0.047, 0.232, black)
  }
  for (let j = 0; j < 3; j++) part(u, 0.094, v, 0.514, 0.058, 0.042, dark, 'inside', (j * PI) / 3)
  const [x, z] = point(u, v)
  spot(x, 0, z, 0.781, 0.669)
}
export function teachingLab(room, F, coordinates, seats, high, projection, lectern) {
  const bank = banks[room.b + ' ' + room.id]
  if (!bank) return false
  const { part, point, label } = F
  const a = room.fit[2],
    science = room.b === 'ASB',
    w = room.fit[3]
  const screens = bank.screens || [0],
    width = Math.min(w * 0.467, screens.length > 1 && w < 12 ? 2.91 : 3.486)
  const desktop = room.id === '9700' ? 0xdfd8c6 : science ? 0xb9a690 : 0xb78d65
  const chair = room.id === '9700' ? 0x48494c : science ? 0x38505f : red
  for (const u of screens) {
    const [x, z] = point(u, 0)
    projection(
      room,
      coordinates(x, z, a),
      width,
      width * 0.5625,
      Math.max(0.814, high - width * 0.5625 - 0.324),
      0.237,
      high,
    )
  }
  if (bank.tvs) {
    for (let q of [-1, 1]) {
      const u = q * 8.349
      part(u, 2.044, 0.183, 2.048, 1.194, 0.151, black)
      part(u, 2.044, 0.269, 1.991, 1.123, 0.031, 0xffffff, 'display')
      part(u, 2.041, 0.091, 0.831, 0.581, 0.132, metal)
      part(q * 7.074, 1.584, 0.127, 0.144, 2.893, 0.103, black)
      part(q * 7.074, 1.587, 0.186, 0.148, 2.759, 0.041, 0x44454a, 'fabric')
    }
    part(0, 2.495, 0.12, 3.739, 0.579, 0.081, 0x9d2339)
    label('COMPUTING SCIENCE', 0, 2.495, 0.175, 3.698, 0.554, '#9e1735')
  }
  if (science) {
    if (room.id === '9838') {
      part(-1.441, 1.449, 0.114, 6.641, 1.411, 0.078, 0xebece4)
      part(-1.441, 0.811, 0.184, 6.688, 0.061, 0.148, metal)
      clockAt(F, -4.488, 2.64, 0.174, a)
    }
    if (bank.station !== undefined) {
      lectern(F, bank.station, 0, 0.844, 1.311)
      part(bank.station + 0.414, 0.42, 0.984, 0.17, 0.495, 0.323, black)
    }
  }
  for (let [i, row] of bank.rows.entries()) {
    const v = bank.start + i * bank.spacing
    const span = row.reduce((n, k) => n + k * bank.pitch, 0) + (row.length - 1) * (bank.gap || 0)
    let u = (bank.centres?.[i] ?? bank.center ?? 0) - span / 2
    for (let [j, n] of row.entries()) {
      const width = bank.pitch * n
      part(u + width / 2, 0.735, v, width, 0.069, 0.668, desktop, science ? 'inside' : 'oak', 0, true)
      part(u + width / 2, 0.609, v - 0.25, width - 0.097, 0.184, 0.065, metal)
      for (const x of [u + 0.06, u + width - 0.06]) part(x, 0.345, v, 0.076, 0.71, 0.582, metal)
      if (science && n > 3) {
        const x = u + (j % 2 ? width - 0.05 : 0.05)
        part(x, high * 0.5, v - 0.244, 0.073, high, 0.085, 0xaaa99d)
        part(x, 1.007, v - 0.182, 0.077, 0.285, 0.042, dark)
        for (let s of [-1, 1]) part(x, 1.007 + s * 0.065, v - 0.154, 0.051, 0.047, 0.014, 0xded6c3)
      }
      for (let k = 0; k < n; k++) {
        const px = u + (k + 0.5) * bank.pitch
        computer(F, px, v, bank.pitch, bank.dual, science)
        taskChair(F, px, v + 0.559, chair)
        const [x, z] = point(px, v + 0.546)
        seats.push({ x, y: 1.174, z, angle: a, room, desk: true })
      }
      u += width + (bank.gap || 0)
    }
  }
  return true
}
