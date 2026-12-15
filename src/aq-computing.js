// The teaching rooms on either side of the AQ 3148 printing area.
// Furniture is fitted to the measured walls from historic front and rear views.
import { PI, cyl, spot } from './kit.js'
import { writingSurface } from './boards.js'

const divider = 0xbc9083,
  leg = 0x8d4053,
  edge = 0x543e38,
  tube = 0xb0afac
const black = 0x1b1d21,
  green = 0x215048,
  orange = 0xc9631c

function machine(F, u, z, base = 0.773) {
  const { part } = F
  const dx = u - 0.1
  part(dx, base + 0.018, z - 0.086, 0.249, 0.03, 0.216, black)
  part(dx, base + 0.178, z - 0.115, 0.075, 0.313, 0.059, 0x464747)
  part(dx, base + 0.356, z - 0.085, 0.487, 0.309, 0.058, black)
  part(dx, base + 0.365, z - 0.052, 0.456, 0.271, 0.013, 0xffffff, 'display')
  part(dx + 0.19, base + 0.211, z - 0.053, 0.021, 0.007, 0.011, 0x9fd0c6, 'lit')
  part(dx, base + 0.366, z - 0.129, 0.319, 0.211, 0.047, 0x303139)
  for (let n = 0; n < 8; n++)
    part(dx - 0.111 + 0.031 * n, base + 0.438, z - 0.154, 0.015, 0.044, 0.008, black)
  part(dx, base + 0.033, z + 0.178, 0.392, 0.026, 0.136, black)
  for (let j = 0; j < 4; j++)
    part(dx - 0.006, base + 0.048, z + 0.134 + j * 0.026, 0.357, 0.011, 0.02, 0x38393b)
  part(dx + 0.26, base + 0.04, z + 0.184, 0.069, 0.041, 0.112, black)
  const x = u + 0.257
  part(x, base + 0.182, z - 0.088, 0.148, 0.358, 0.382, black)
  part(x, base + 0.307, z + 0.108, 0.124, 0.026, 0.014, 0x555458)
  part(x + 0.042, base + 0.262, z + 0.11, 0.022, 0.011, 0.012, 0x7cce95, 'lit')
  for (let j = 0; j < 6; j++) part(x, base + 0.073 + j * 0.018, z + 0.105, 0.113, 0.009, 0.012, 0x3d4147)
  for (let side of [-1, 1])
    part(
      x + side * 0.024,
      base + 0.108,
      z - 0.284,
      0.017,
      0.042,
      0.013,
      side === 1 ? 0x456d9e : 0xe8d9c3,
    )
}
function chair(F, x, z, color, room, seats) {
  const { part, point } = F
  for (let s of [-1, 1]) {
    part(x + s * 0.211, 0.033, z, 0.021, 0.023, 0.43, tube)
    for (let end of [-1, 1]) {
      part(
        x + s * 0.211,
        0.229,
        z + end * 0.186,
        0.021,
        0.398,
        0.021,
        tube,
        'inside',
        0,
        false,
        -end * 0.088,
      )
      part(x + s * 0.211, 0.018, z + end * 0.179, 0.028, 0.031, 0.068, black)
    }
    part(x + s * 0.215, 0.648, z + 0.193, 0.022, 0.506, 0.022, tube, 'inside', 0, false, 0.147)
    part(x + s * 0.174, 0.785, z + 0.241, 0.029, 0.019, 0.043, tube)
  }
  part(x, 0.434, z, 0.429, 0.058, 0.421, color)
  part(x, 0.671, z + 0.217, 0.448, 0.224, 0.048, color, 'inside', 0, false, 0.127)
  part(x, 0.823, z + 0.237, 0.427, 0.094, 0.057, color, 'inside', 0, false, 0.153)
  part(x, 0.861, z + 0.242, 0.373, 0.05, 0.056, color, 'inside', 0, false, 0.17)
  const [px, pz] = point(x, z)
  spot(px, 0, pz, 0.721, 0.61, room.fit[2])
  seats.push({ x: px, y: 1.166, z: pz, angle: room.fit[2], room, desk: true })
}
function bank(room, F, seats, x, z, count, pitch, first, row) {
  const { part } = F
  const width = count * pitch
  part(x, 0.736, z, width, 0.066, 0.693, divider, 'inside', 0, true)
  part(x, 0.703, z, width + 0.008, 0.029, 0.706, edge)
  part(x, 0.716, z - 0.354, width, 0.596, 0.034, divider)
  part(x, 1.014, z - 0.354, width, 0.012, 0.038, edge)
  for (let s of [-1, 1]) {
    const end = x + s * width * 0.5
    part(end, 0.717, z, 0.034, 0.592, 0.699, divider)
    part(end, 1.014, z, 0.036, 0.012, 0.699, edge)
    part(end, 0.712, z + 0.347, 0.036, 0.581, 0.017, edge)
    part(end - s * 0.079, 0.329, z - 0.212, 0.051, 0.601, 0.081, leg)
    part(end - s * 0.079, 0.058, z, 0.053, 0.093, 0.67, leg)
  }
  for (let i = 0; i < count; i++) {
    const u = x + (i + 0.5 - count * 0.5) * pitch
    machine(F, u, z)
    const color = first
      ? row === 1 && i === 0
        ? 0x28446e
        : green
      : x > 0 && i === 1 && row === 2
        ? 0x805550
        : orange
    chair(F, u, z + 0.591, color, room, seats)
  }
}

function front(room, F, high, coordinates, projection, first) {
  const { part, point } = F
  const w = first ? 5.17 : 3.294,
    u = first ? 0.567 : 0,
    h = 1.385,
    v = 1.648
  const local = (x) => coordinates(...point(x, 0), room.fit[2])
  part(u, v, 0.098, w + 0.078, h + 0.081, 0.078, 0x858482)
  part(u, v, 0.144, w, h, 0.045, 0xf4f1eb, 'boardEnamel')
  if (first) part(u - 0.274, v, 0.177, 0.023, h, 0.025, 0xb2ada8)
  part(u, 0.932, 0.173, w + 0.05, 0.035, 0.186, 0x989691)
  part(u - 0.99, 0.977, 0.208, 0.147, 0.039, 0.054, black)
  writingSurface(room, local(u), w - 0.041, h - 0.044, v, 0.191, true)
  projection(room, local(first ? 0.328 : 0.73), 2.791, 1.57, 1.059, 0.299, high)
  // Instructor's high workstation and a low demonstration table.
  const x = first ? -3.324 : -3.33
  part(x, 0.567, 1.514, 1.261, 1.116, 0.672, 0xbea57e, 'oak', 0, true)
  part(x, 1.14, 1.514, 1.432, 0.079, 0.754, 0xb97536, 'oak')
  machine(local(x), 0, 1.514, 1.181)
  if (first) {
    part(-2.798, 1.071, 0.079, 1.039, 2.176, 0.122, 0x434147)
    part(-2.798, 1.066, 0.146, 0.932, 2.092, 0.064, 0x8a311d, 'oak')
    part(-2.405, 0.954, 0.233, 0.077, 0.075, 0.126, tube)
    part(-0.026, 0.798, 0.624, 2.204, 0.174, 0.691, 0xdad1bf, 'inside', 0, true)
    part(-0.026, 0.881, 0.624, 2.216, 0.022, 0.703, 0xe9dbc8)
    for (let s of [-1, 1])
      for (let a of [-1, 1]) part(s * 0.958, 0.347, 0.624 + a * 0.268, 0.046, 0.715, 0.041, tube)
  }
}
function back(F, room, high, first) {
  const { part, point } = F
  const [, , a, w, d] = room.fit
  const track = (depth) => {
    part(0, high - 0.084, depth, w - 0.26, 0.076, 0.061, 0xd3ccb8)
    for (let i of [-3, -1, 1, 3]) {
      const [x, z] = point(i * 0.944, depth)
      cyl(x, high - 0.211, z, 0.078, 0.078, 0.179, 0xb6b0a8, 'inside', 12, a)
      cyl(x, high - 0.305, z, 0.062, 0.062, 0.016, 0xfff8f0, 'lit', 12, a)
    }
  }
  part(0, high - 0.188, d - 2.66, w - 0.153, 0.375, 0.639, 0xdcd3bd)
  track(d - 1.313)
  if (first) {
    const at = d - 0.148,
      x = 0.874
    part(x, 1.494, at, 4.201, 1.778, 0.058, 0x272729)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) {
        const u = x + (i - 1.5) * 1.036,
          z = at - 0.033
        part(u, 1.064 + j * 0.867, z, 0.943, 0.779, 0.037, i < 2 ? 0x9d9687 : 0x736b58, 'inside')
        part(u + 0.406, 1.064 + j * 0.867, z - 0.023, 0.019, 0.761, 0.013, 0xded3c5)
        if (j) part(u - 0.128, 1.515, z - 0.022, 0.529, 0.02, 0.024, 0xbeb5a5)
        if (j && i % 3 === 0) {
          part(u, 1.556, z - 0.033, 0.361, 0.446, 0.025, 0xf4e9d5)
          part(u, 1.707, z - 0.053, 0.342, 0.088, 0.015, 0x932c2a)
        }
      }
    for (let i = 0; i < 4; i++) {
      const z = 1.955 + i * 1.685
      part(w / 2 - 0.091, 1.624, z, 0.025, 0.42, 0.294, 0xece8d8)
      part(w / 2 - 0.107, 1.682, z, 0.017, 0.177, 0.242, i % 2 ? 0x445760 : 0x975447)
      for (let k = 0; k < 3; k++) part(w / 2 - 0.108, 1.543 - k * 0.03, z, 0.018, 0.012, 0.217, 0x494743)
    }
  } else {
    const z = d - 0.128
    part(-1.81, 1.667, z, 0.467, 1.06, 0.114, 0x666c6a)
    for (let k = 0; k < 4; k++) part(-1.936 + k * 0.081, 2.685, z, 0.033, 1.019, 0.039, 0x979791)
    const [x, depth] = point(1.061, z)
    cyl(x, 2.528, depth, 0.132, 0.132, 0.102, 0xa73920, 'inside', 16, a, PI * 0.5)
  }
}

export function aqComputing(room, F, seats, high, coordinates, projection) {
  const first = room.id === '3148.1'
  front(room, F, high, coordinates, projection, first)
  back(F, room, high, first)
  const rows = first ? 4 : 3
  for (let j = 0; j < rows; j++) {
    const z = first ? 2.532 + j * 1.492 : 1.977 + j * 1.473
    for (const side of [-1, 1]) {
      const count = j === 0 && side === -1 ? 2 : 3
      const pitch = first ? 0.968 : 0.933
      bank(room, F, seats, side * (0.677 + (pitch * count) / 2), z, count, pitch, first, j)
    }
  }
}
