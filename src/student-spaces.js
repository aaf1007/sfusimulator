// Public room photographs inform colours and fixtures. The layout outside
// the camera's field of view is fitted to the corresponding floor polygon.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { cyl, PI, shape, spot } from './kit.js'
import { block } from './space.js'
import { computer, taskChair } from './labs.js'

const blue = 0x344768,
  berry = 0x8a3e43,
  red = 0xb50c27,
  chrome = 0xa3a7a8,
  birch = 0xe6c28e
const white = 0xf2f2ee,
  ink = 0x202329
const cushions = new RoundedBoxGeometry(1, 1, 1, 1, 0.14)
function screen(F, w = 1.73) {
  F.part(0, 1.95, 0.147, w + 0.066, w * 0.563 + 0.066, 0.104, ink)
  F.part(0, 1.95, 0.205, w, w * 0.563, 0.022, 0x151f2e)
  F.part(0, 1.93 - w * 0.282, 0.212, 0.059, 0.012, 0.013, chrome)
}
function workstation(F, seats, r, a, n, pitch) {
  const { part, point } = F
  part(0, 0.737, 0, n * pitch, 0.064, 0.694, birch, 'oak', 0, true)
  for (let j of [-1, 1]) part(j * ((n * pitch) / 2 - 0.043), 0.361, 0, 0.056, 0.721, 0.661, birch, 'oak')
  for (let j = 0; j < n; j++) {
    const u = (j + 0.5 - n / 2) * pitch
    computer(F, u, 0, pitch, false, false)
    taskChair(F, u, 0.623, ink)
    const [x, z] = point(u, 0.623)
    seats.push({ x, y: 1.174, z, angle: a, room: r, public: !r, desk: true })
  }
}
function seminar(coordinates, seats, r, x, z, w, n) {
  const { part, point } = coordinates(x, z, 0)
  part(0, 0.729, 0, w, 0.064, 1.135, 0xc9beaa, 'inside', 0, true)
  part(0, 0.697, 0, w + 0.014, 0.03, 1.155, ink)
  for (let j of [-1, 1]) {
    part(j * w * 0.22, 0.764, 0, 0.163, 0.016, 0.213, 0x33343a)
    for (let k of [-1, 1]) part(j * (w * 0.5 - 0.209), 0.335, k * 0.411, 0.057, 0.67, 0.053, ink)
    for (let i = 0; i < n; i++) chair((i + 0.5 - n / 2) * (w / n), j * 0.795, j === 1 ? 0 : PI)
    chair(j * (w * 0.5 + 0.252), 0, (j * PI) / 2)
  }
  function chair(u, v, a) {
    const [px, pz] = point(u, v),
      { part } = coordinates(px, pz, a)
    seats.push({ x: px, y: 1.174, z: pz, angle: a, room: r, desk: true })
    part(0, 0.436, 0, 0.453, 0.077, 0.449, 0x353534, 'fabric')
    part(0, 0.697, 0.213, 0.421, 0.365, 0.061, ink, 'fabric', 0, true, 0.1)
    for (let s of [-1, 1]) {
      part(s * 0.206, 0.469, 0.231, 0.028, 0.922, 0.028, chrome)
      part(s * 0.204, 0.212, -0.192, 0.028, 0.425, 0.028, chrome)
    }
    part(0, 0.93, 0.231, 0.418, 0.029, 0.026, chrome)
    spot(px, 0, pz, 0.68, 0.736, a)
  }
}
function kitchenette(coordinates) {
  const { part } = coordinates(55.484, -53.32, 0)
  part(0, 2.965, 0.397, 4.02, 0.43, 0.768, 0x932437, 'inside', 0, true)
  part(0, 2.7, 0.395, 4.01, 0.126, 0.767, ink)
  part(-0.433, 0.446, 0.34, 3.138, 0.859, 0.652, birch, 'oak', 0, true)
  part(-0.43, 0.912, 0.351, 3.17, 0.079, 0.706, white)
  part(-0.431, 1.165, 0.026, 3.17, 0.447, 0.056, 0xddd9ce)
  part(-0.433, 2.051, 0.235, 3.137, 0.868, 0.448, birch, 'oak', 0, true)
  part(-0.43, 1.601, 0.251, 3.061, 0.028, 0.298, 0xfff2df, 'lit')
  for (let i = 0; i < 6; i++) {
    const u = -1.732 + i * 0.52
    part(u, 0.475, 0.677, 0.505, 0.787, 0.029, 0xf0ce9d, 'oak')
    part(u + 0.13 * (1 - (i % 2) * 2), 0.728, 0.704, 0.031, 0.151, 0.039, chrome)
    part(u, 2.061, 0.469, 0.489, 0.825, 0.039, 0xf2d7b4, 'oak')
    part(u, 2.061, 0.499, 0.399, 0.667, 0.028, i === 5 ? ink : 0x676a61)
    if (i < 5) part(u, 2.01, 0.516, 0.411, 0.026, 0.013, 0xcbae83)
  }
  part(0.859, 1.922, 0.538, 0.412, 0.219, 0.094, ink)
  part(-0.267, 1.204, 0.033, 0.111, 0.14, 0.028, chrome)
  part(-0.696, 0.961, 0.339, 0.642, 0.026, 0.429, chrome)
  part(-0.696, 0.977, 0.343, 0.571, 0.014, 0.357, 0x586266)
  part(-0.699, 1.157, 0.127, 0.039, 0.393, 0.042, chrome)
  part(-0.699, 1.354, 0.22, 0.04, 0.038, 0.22, chrome)
  part(-0.699, 1.316, 0.321, 0.04, 0.09, 0.038, chrome)
  part(1.56, 1.221, 0.403, 0.846, 2.44, 0.734, 0xe1ded9, 'inside', 0, true)
  for (let j of [0, 1]) {
    part(1.559, 0.796 + 1.197 * j, 0.811, 0.835, j ? 0.769 : 1.586, 0.091, white)
    part(1.29, 0.942 + 0.967 * j, 0.88, 0.031, 0.392, 0.046, chrome)
  }
  part(-1.637, 1.116, 0.366, 0.415, 0.315, 0.371, ink)
  part(-1.637, 1.124, 0.556, 0.287, 0.196, 0.02, 0x363940)
  for (let j = 0; j < 4; j++)
    cyl(55.94 + j * 0.116, 1.027, -52.88, 0.044, 0.04, 0.15, j % 2 ? red : white, 'inside')
}
function commons(coordinates, seats, r) {
  const { part } = coordinates(0, 0, 0)
  for (let x of [51.66, 54.01, 56.38, 58.72, 61.12])
    for (let z of [-51.86, -49.13, -45.49]) {
      if ((z === -49.13 && x >= 58) || (z === -45.49 && x !== 56.38)) continue
      light(part, x, z)
    }
  const cx = 52.801,
    cz = -50.361
  screen(coordinates(51.95, -53.406, 0), 1.72)
  for (let j = 0; j < 6; j++) {
    const a = -1.477 - j * 0.332
    const x = cx + 2.002 * Math.sin(a),
      z = cz + 2.002 * Math.cos(a)
    couch(x, z, a, 0.695, blue, berry, false)
  }
  function couch(x, z, a, w, colour, back, sides) {
    const { part, point } = coordinates(x, z, a)
    part(0, 0.223, 0, w - 0.008, 0.291, 0.699, colour, 'fabric', 0, true)
    shape(cushions, x, 0.386, z, w, 0.195, 0.667, colour, 'fabric', a)
    const [u, v] = point(0, 0.329)
    shape(cushions, u, 0.61, v, w + 0.042, 0.665, 0.166, back, 'fabric', a, 0.096)
    for (let i of [-1, 1]) {
      if (sides) {
        const [tx, tz] = point(i * w * 0.445, 0)
        shape(cushions, tx, 0.483, tz, 0.108, 0.462, 0.684, back, 'fabric', a)
      }
      for (let j of [-1, 1]) part(i * w * 0.407, 0.073, 0.27 * j, 0.056, 0.122, 0.048, ink)
    }
    seats.push({ x, y: 1.174, z, angle: a, room: r })
    spot(x, 0, z, w * 1.49, 1.148, a)
  }
  for (let a of [-0.567, 0.347, 1.248])
    couch(cx + 1.448 * Math.sin(a), cz + 1.448 * Math.cos(a), a, 0.777, red, red, true)
  cyl(cx, 0.362, cz, 0.56, 0.56, 0.241, white, 'inside', 28)
  for (let i of [-1, 1])
    for (let j of [-1, 1]) part(cx + i * 0.339, 0.134, cz + j * 0.285, 0.032, 0.253, 0.032, chrome)
  block(cx, 0.234, cz, 0.935, 0.436, 0.935, 0)
  spot(cx, 0, cz, 1.63, 1.63)
  kitchenette(coordinates)
  // Keep the aisle between the high table and the seminar room open.
  const counterX = 56.109
  part(counterX, 1.024, -50.325, 0.802, 0.094, 2.505, birch, 'oak', 0, true)
  for (let j of [-1, 1]) {
    cyl(counterX, 0.49, -50.325 + j * 0.827, 0.063, 0.063, 0.98, chrome, 'inside')
    cyl(counterX, 0.036, -50.325 + j * 0.827, 0.261, 0.264, 0.052, chrome, 'inside', 18)
  }
  for (let j of [-1, 0, 1]) {
    const x = counterX - 0.719,
      z = -50.325 + j * 0.803
    cyl(x, 0.69, z, 0.214, 0.218, 0.049, birch, 'oak', 18)
    cyl(x, 0.344, z, 0.033, 0.044, 0.665, chrome, 'inside')
    cyl(x, 0.021, z, 0.231, 0.238, 0.042, chrome, 'inside', 16)
    cyl(x, 0.236, z, 0.146, 0.147, 0.024, chrome, 'inside', 12)
    part(x - 0.211, 0.813, z, 0.052, 0.273, 0.387, birch, 'oak', 0, false, 0, 0.137)
    seats.push({ x, y: 1.402, z, angle: -PI / 2, room: r, desk: true })
  }
  workstation(coordinates(55.997, -43.92, PI), seats, r, PI, 3, 0.94)
  seminar(coordinates, seats, r, 59.79, -51.52, 2.22, 3)
  screen(coordinates(62.265, -51.862, -PI / 2), 1.28)
  part(57.533, 1.595, -52.255, 0.082, 3.191, 2.27, 0xeee8db, 'plaster', 0, true)
  part(57.533, 2.787, -50.461, 0.1, 0.808, 1.413, 0xeee8db)
}
function light(part, x, z) {
  part(x, 3.159, z, 0.664, 0.068, 1.276, 0xa3a2a0)
  part(x, 3.11, z, 0.591, 0.036, 1.195, 0xfff8ef, 'lit')
  part(x, 3.082, z, 0.016, 0.028, 1.196, 0xc8c8c8)
}
export function studentSpace(r, coordinates, seats) {
  if (r.b === 'AQ') return commons(coordinates, seats, r)
  const { part } = coordinates(0, 0, 0)
  for (let x of [-156.36, -153.802]) for (let z of [-30.586, -32.556]) light(part, x, z)
  screen(coordinates(-157.66, -31.493, PI / 2), 1.506)
  part(-155.042, 1.584, -29.578, 3.322, 1.206, 0.118, chrome)
  part(-155.042, 1.585, -29.644, 3.26, 1.137, 0.036, white)
  part(-155.042, 0.993, -29.7, 3.316, 0.048, 0.214, chrome)
  for (let i = 0; i < 3; i++)
    part(-155.93 + 0.191 * i, 1.028, -29.748, 0.134, 0.022, 0.024, [ink, red, blue][i])
  seminar(coordinates, seats, r, -155.034, -31.48, 3.128, 4)
}
function printer(F, colour) {
  const { part, label } = F
  part(0, 0.542, 0, 0.718, 1.054, 0.65, 0xd3d1ca, 'inside', 0, true)
  for (let i = 0; i < 3; i++) {
    part(0, 0.16 + i * 0.182, 0.327, 0.695, 0.167, 0.024, white)
    part(0, 0.185 + i * 0.182, 0.346, 0.24, 0.034, 0.023, chrome)
  }
  part(0, 0.722, 0.31, 0.611, 0.198, 0.048, 0x313338)
  part(0, 0.66, 0.352, 0.36, 0.035, 0.18, white)
  part(0, 1.082, -0.024, 0.782, 0.083, 0.661, ink)
  part(0.12, 1.177, 0.001, 0.495, 0.123, 0.471, white)
  part(0.181, 1.239, 0.009, 0.311, 0.033, 0.348, ink)
  part(-0.267, 1.054, 0.383, 0.246, 0.175, 0.047, ink, 'inside', 0, false, -0.639)
  part(-0.267, 1.066, 0.404, 0.202, 0.14, 0.036, 0x6ca7c9, 'lit', 0, false, -0.639)
  label(
    colour ? 'COLOUR' : 'BLACK & WHITE',
    0,
    1.844,
    -0.32,
    0.746,
    0.193,
    colour ? '#a6192e' : '#353738',
    '#fff',
  )
}
export function printLab(coordinates, seats) {
  const F = coordinates(52.041, -18.878, 0)
  F.label('AQ 3148    /    Computing & printing', 2.578, 2.266, 0, 3.233, 0.31, '#892034', '#fff')
  for (let i = 0; i < 2; i++) printer(coordinates(53.872 + 1.039 * i, -18.55, 0), !!i)
  const { part, label } = coordinates(56.151, -18.704, 0)
  part(0, 0.873, 0, 0.607, 1.744, 0.451, 0x404343, 'inside', 0, true)
  part(0, 1.373, 0.239, 0.439, 0.281, 0.042, 0x6491a8, 'display')
  part(0, 1.028, 0.261, 0.383, 0.049, 0.076, ink)
  label('CARD LOADING', 0, 1.631, 0.247, 0.501, 0.116, '#941d31', '#fff')
  for (let j of [-1, 1])
    workstation(
      coordinates(52.099 + j * 1.385, -11.689, (j * PI) / 2),
      seats,
      null,
      (j * PI) / 2,
      8,
      0.958,
    )
}

// These are small single-occupant rooms. Keep the desk against the exterior
// wall, with enough clearance behind the seat to walk in through the door.
export function readingRoom(r, F, seats, coordinates) {
  const { part, point } = F
  const [, , yaw, width, d] = r.fit,
    corner = r.id === '5046'
  const size = corner ? 1.157 : Math.min(1.638, width - 0.569)
  const center = corner ? 0.21 : 0
  part(center, 0.735, 0.262, size, 0.056, 0.674, 0xd8c09c, 'oak', 0, true)
  part(center, 0.701, 0.266, size + 0.006, 0.017, 0.675, 0x625247)
  for (let s of [-1, 1]) {
    const u = center + s * (size * 0.5 - 0.079)
    part(u, 0.344, 0.239, 0.047, 0.677, 0.558, 0x756b61)
    for (let t of [-1, 1]) part(u, 0.046, 0.256 + t * 0.247, 0.052, 0.092, 0.052, ink)
  }
  const [u, v] = point(center, 0.298)
  spot(u, 0, v, size + 0.216, 1.317, yaw)
  // The window bay in 5046 is too shallow for a chair behind the
  // desk. Sit around the end, in the wider part of the room.
  const seatU = corner ? 1.2 : center,
    seatV = corner ? 0.6 : 0.876
  const [x, z] = point(seatU, seatV)
  const angle = yaw + Math.atan2(seatU - center, seatV - 0.262)
  taskChair(coordinates(x, z, angle), 0, 0, 0x475762)
  seats.push({ x, y: 1.174, z, angle, room: r, desk: true })
  part(center + 0.118, 0.775, 0.374, 0.38, 0.023, 0.254, ink)
  for (let s of [-1, 1]) {
    part(center + 0.118 + s * 0.093, 0.788, 0.375, 0.181, 0.009, 0.249, 0xfffcf1)
    for (let j = 0; j < 8; j++)
      part(
        center + 0.117 + s * 0.093,
        0.793,
        0.321 + j * 0.018,
        0.138 - 0.041 * (j === 7),
        0.002,
        0.003,
        0x9faaa8,
      )
  }
  part(center + 0.359, 0.775, 0.394, 0.013, 0.014, 0.184, 0xa93428, 'inside', -0.159)
  const c = center - size * 0.344
  for (let i = 0; i < 3; i++) {
    const hue = [0xa86046, 0x3d565a, 0xaf954f][i]
    part(c, 0.784 + i * 0.044, 0.221, 0.2, 0.042, 0.251, hue, 'inside', i * 0.089)
    part(c + 0.002, 0.784 + i * 0.044, 0.221, 0.185, 0.032, 0.252, 0xf5ebd9, 'inside', i * 0.089)
  }
  // A shaded task lamp, service strip, and a flush light above the desk.
  const base = point(center + size * 0.363, 0.174)
  cyl(base[0], 0.779, base[1], 0.076, 0.092, 0.031, ink, 'inside', 18)
  part(center + size * 0.363, 0.972, 0.174, 0.027, 0.381, 0.027, ink)
  part(center + size * 0.363 - 0.109, 1.149, 0.199, 0.26, 0.034, 0.047, ink, 'inside', 0.191)
  part(center + size * 0.363 - 0.173, 1.126, 0.209, 0.146, 0.017, 0.034, 0xffe5a6, 'lit', 0.191)
  part(center, 0.871, -0.066, 0.209, 0.072, 0.031, 0x958878)
  for (let sign of [-1, 1]) part(center + 0.041 * sign, 0.871, -0.045, 0.052, 0.048, 0.018, 0xe8dfc7)
  if (!r.window) {
    part(0, 1.614, -0.061, size, 1.024, 0.067, 0x615651)
    part(0, 1.614, -0.023, size - 0.056, 0.962, 0.017, 0xf4f0e9)
    part(0, 1.085, 0.039, size, 0.026, 0.132, 0x868380)
  }
  part(center, 2.939, d * 0.465, 0.52, 0.082, 1.086, white)
  part(center, 2.891, d * 0.465, 0.459, 0.023, 1.016, 0xfff1d1, 'lit')
}
