// The timber ceiling and the long open-centred run of folding tables
// are visible in both SFU views of EDB 9651. End at the diagonal wall.
import { PI } from './kit.js'
import { writingSurface } from './boards.js'
import { stackChair } from './seminars.js'
import { addLight } from './illumination.js'

const wood = 0xb48250,
  oak = 0x835339,
  metal = 0x707173,
  cream = 0xeae3d2,
  dark = 0x343332
function ceiling(C, h) {
  const { part } = C(47.3, -115.569, 0)
  part(0, h - 0.036, 0, 5.75, 0.081, 9.047, 0x906a47, 'veneer')
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.381
    part(x, h - 0.097, 0, 0.041, 0.098, 8.946, 0xa47d4d, 'oak')
  }
  for (let i = 0; i < 6; i++) {
    const v = 4.449 - 1.778 * i
    part(0, h - 0.215, v, 5.78, 0.372, 0.205, wood, 'oak')
    part(0, h - 0.397, v, 5.78, 0.051, 0.208, 0xc38e53, 'oak')
    part(0, h - 0.42, v + 0.14, 5.726, 0.049, 0.058, 0xebe1cb)
    for (let q of [-1, 1]) {
      const x = 2.747 * q
      part(x, h - 0.238, v, 0.157, 0.402, 0.303, 0x937957)
      for (let j of [-0.089, 0.089]) part(x - q * 0.083, h - 0.232 + j, v, 0.026, 0.055, 0.055, metal)
    }
    if (i === 5) continue
    for (let s of [-1, 1]) {
      const x = s * 1.579
      part(x, h - 0.209, v - 0.852, 0.226, 0.143, 1.461, 0xc7c1b0)
      part(x, h - 0.301, v - 0.852, 0.208, 0.073, 1.409, 0xfff4dc, 'lit')
      part(x, h - 0.351, v - 0.852, 0.023, 0.038, 1.43, 0xeee5d6)
      addLight(47.3 + x, -115.569 + v - 0.852, 2.197, 2.815, 1.47)
    }
  }
  for (let q of [-1, 1]) part(q * 2.78, h - 0.211, 0, 0.173, 0.451, 9.077, wood, 'oak')
  const end = C(45.901, -109.63, 0)
  end.part(0, h - 0.061, 0, 2.895, 0.123, 3.004, 0x93653f, 'oak')
  for (let s of [-1, 1]) end.part(0, h - 0.206, s * 0.748, 2.971, 0.389, 0.193, wood, 'oak')
  end.part(0, h - 0.301, 0, 1.86, 0.134, 0.24, 0xfff1da, 'lit')
}
function upright(C) {
  const { part } = C(44.51, -110.013, PI / 2)
  part(0, 0.607, 0.231, 1.538, 1.197, 0.451, 0x493025, 'oak', 0, true)
  part(0, 1.234, 0.25, 1.579, 0.083, 0.498, 0x322823, 'oak')
  part(0, 0.736, 0.588, 1.547, 0.087, 0.341, oak, 'oak')
  part(0, 0.993, 0.483, 0.989, 0.287, 0.033, 0x5e402a, 'oak', 0, false, -0.112)
  for (let i = 0; i < 52; i++) {
    const x = (i - 25.5) * 0.0266
    part(x, 0.797, 0.615, 0.025, 0.037, 0.201, 0xf0e7d4)
    if (i < 51 && ![1, 4].includes(i % 7)) part(x + 0.013, 0.831, 0.571, 0.015, 0.037, 0.117, 0x211f1c)
  }
  for (let s of [-1, 1]) part(s * 0.719, 0.385, 0.668, 0.073, 0.694, 0.073, oak, 'oak')
  part(0, 0.482, 0.968, 0.866, 0.091, 0.377, 0x564235, 'fabric', 0, true)
  for (let s of [-1, 1])
    for (let q of [-1, 1]) part(s * 0.364, 0.231, 0.967 + q * 0.126, 0.048, 0.45, 0.048, 0x40322d, 'oak')
}
export function seminar9651(r, F, C, seats, h, projection) {
  ceiling(C, h)
  upright(C)
  const { part } = F
  part(0, 1.592, 0.108, 2.845, 1.279, 0.068, metal)
  part(0, 1.592, 0.156, 2.777, 1.216, 0.033, 0xe7e7db, 'boardEnamel')
  part(0, 0.924, 0.203, 2.868, 0.052, 0.217, metal)
  writingSurface(r, F, 2.724, 1.186, 1.585, 0.187, true)
  projection(r, F, 2.672, 1.687, h - 2.128, 0.312, h)
  const wall = C(44.462, -113.546, PI / 2)
  wall.part(0, 1.593, 0.082, 3.042, 1.297, 0.071, metal)
  wall.part(0, 1.594, 0.138, 2.97, 1.232, 0.042, 0xe8e6de, 'boardEnamel')
  wall.part(0, 0.916, 0.157, 3.079, 0.071, 0.187, metal)
  const back = C(47.351, -119.937, 0)
  back.part(-0.331, 1.689, 0.06, 2.166, 1.32, 0.055, 0xd2cfbf)
  back.part(-0.331, 1.692, 0.096, 2.091, 1.266, 0.034, 0xedece5, 'boardEnamel')
  for (let s of [-1, 1]) {
    const side = C(44.549, -116.854 + s * 0.262, PI / 2)
    side.part(0, 1.31, 0.033, 0.505, 2.667, 0.054, 0xc9b7a0, 'birch')
    side.part(-0.25, 1.318, 0.061, 0.032, 2.665, 0.026, metal)
  }
  function table(x, z, yaw, w, count, color = cream) {
    const { part, point } = C(x, z, yaw)
    part(0, 0.739, 0, w, 0.056, 0.567, color, color === oak ? 'oak' : 'inside', 0, true)
    part(0, 0.713, 0, w + 0.005, 0.029, 0.578, 0x70604f)
    for (let s of [-1, 1]) {
      const u = s * (w / 2 - 0.156)
      for (let v of [-0.214, 0.214]) part(u, 0.36, v, 0.029, 0.698, 0.039, metal)
      part(u, 0.039, 0, 0.039, 0.041, 0.455, dark)
      part(u, 0.419, 0, 0.025, 0.029, 0.47, metal)
    }
    for (let i = 0; i < count; i++) {
      const [a, b] = point(w * ((i + 0.5) / count - 0.5), 0.541)
      seats.push({ x: a, y: 1.174, z: b, angle: yaw, room: r, desk: true })
      stackChair(C(a, b, yaw), yaw, i === 2 && x < 46 ? 0x5e717d : 0xb3ac96)
    }
  }
  for (let side of [-1, 1])
    for (let i = 0; i < 3; i++)
      table(47.395 + 1.546 * side, -112.713 - 2.065 * i, (side * PI) / 2, 2.047, 3)
  table(47.386, -118.166, PI, 2.851, 4)
  table(47.02, -111.298, 0, 2.637, 3, oak)
  const station = C(45.279, -111.409, PI)
  station.part(0, 0.834, 0, 0.637, 0.042, 0.526, metal, 'inside', 0, true)
  for (let s of [-1, 1])
    for (let v of [-1, 1]) station.part(s * 0.269, 0.41, v * 0.217, 0.028, 0.823, 0.027, metal)
  station.part(0, 0.951, 0, 0.551, 0.163, 0.476, dark)
  station.part(0.199, 1.324, 0.196, 0.039, 0.653, 0.046, dark)
  station.part(0.086, 1.611, 0.099, 0.264, 0.039, 0.047, dark)
  station.part(0, 1.59, 0.042, 0.171, 0.134, 0.179, dark)
}
