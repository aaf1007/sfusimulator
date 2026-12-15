import { PI, box, beam, cyl } from './kit.js'
import { block, inPolygon } from './space.js'
import { libraryCores, levelsAt } from './flights.js'
import { addLight } from './illumination.js'

const wall = 0xc0b7a7,
  plaster = 0xe6ddcd,
  iron = 0x3b3a39,
  trim = 0x91724f,
  step = 0xa79884
const colors = [0, 0x995a3a, 0xbc822e, 0x246e69, 0x974339, 0x4b697f, 0x845164, 0x30504e]
export function cutLibrary(poly) {
  const holes = []
  for (const [x, z] of libraryCores) {
    const ring = [
      [x, z - 1.867],
      [x - 4.49, z - 1.867],
      [x - 4.49, z + 1.867],
      [x, z + 1.867],
    ]
    if (ring.every(([u, v]) => inPolygon(u, v, poly))) holes.push(ring)
  }
  return [...poly, ...holes]
}
function treads(f, y, side) {
  const { turn: t, width: w } = f
  const length = t / (f.count * 0.5),
    rise = f.height / f.count
  const z = f.z + side * w * 0.25,
    x = f.x
  for (let j = 0; j < f.count / 2; j++) {
    const u = x - (j + 0.5) * length,
      h = y + side * (j + 1) * rise
    box(u, h - 0.108, z, length + 0.004, 0.216, w * 0.5 - 0.021, step, 'cast')
    box(u, h - 0.015, z, length + 0.008, 0.032, w * 0.5 - 0.018, 0xd3be9b, 'terrazzo')
    box(u + side * (length * 0.5 - 0.029), h + 0.002, z, 0.042, 0.009, w * 0.5 - 0.114, iron, 'inside')
    if (j % 3 === 1) {
      box(u, h + 0.18, f.z + side * (w * 0.5 - 0.041), 0.124, 0.071, 0.038, 0x433933, 'inside')
      box(u, h + 0.189, f.z + side * (w * 0.5 - 0.064), 0.098, 0.019, 0.013, 0xffeac6, 'lit')
    }
  }
  const riseAll = f.height / 2,
    dist = Math.hypot(t, riseAll),
    slope = -side * Math.atan2(riseAll, t)
  box(
    x - t / 2,
    y + (side * riseAll) / 2 - 0.212,
    z,
    dist + 0.12,
    0.15,
    w * 0.5 + 0.012,
    0x9f9487,
    'cast',
    0,
    0,
    slope,
  )
  for (let hand of [f.z + side * 0.107, f.z + side * (w * 0.5 - 0.123)]) {
    beam([x, y + 1.022, hand], [x - t, y + 1.022 + side * riseAll, hand], 0.031, trim, 'oak', 0.031, 10)
    beam(
      [x - t, y + 1.022 + side * riseAll, hand],
      [x - t - 1.228, y + 1.022 + side * riseAll, hand],
      0.031,
      trim,
      'oak',
    )
    for (let i = 0; i <= 4; i++)
      cyl(
        x - (t * (i + 0.05)) / 4.1,
        y + (side * riseAll * (i + 0.05)) / 4.1 + 0.462,
        hand,
        0.018,
        0.018,
        1.069,
        iron,
        'inside',
        7,
      )
  }
}
function floorSign(F, num, h, front = false) {
  const { part, label } = F
  const color = colors[num]
  part(0, h + 1.52, 0, 0.964, 1.407, 0.068, color)
  label('LIBRARY', 0, h + 2.031, 0.039, 0.67, 0.182, '#' + color.toString(16), '#ffffff')
  label('' + num, 0, h + 1.526, 0.04, 0.577, 0.766, '#' + color.toString(16), '#ffffff')
  label(
    front ? 'B E N N E T T' : 'L E V E L',
    0,
    h + 0.988,
    0.04,
    0.613,
    0.135,
    '#' + color.toString(16),
    '#f1e2ca',
  )
}
function lobbyView(x, z, y, n, coordinates) {
  const F = coordinates(x + 3.861, z, -PI / 2)
  F.part(0, y + 1.664, 0, 4.228, 3.604, 0.191, wall, 'cast')
  F.part(0, y + 1.394, 0.136, 3.047, 2.437, 0.116, 0x9a9785)
  for (let i of [-1, 1]) {
    F.part(i * 0.663, y + 1.405, 0.19, 1.266, 2.217, 0.053, 0x74918a, 'frosted')
    F.part(i * 1.866, y + 1.59, 1.84, 0.264, 3.388, 3.976, plaster, 'plaster')
  }
  box(x + 2, y - 0.134, z, 4, 0.268, 4.339, 0x7b7364, 'carpet')
  box(x + 2, y + 3.178, z, 4, 0.216, 4.339, plaster, 'plaster')
  box(x + 1.594, y + 2.998, z, 0.178, 0.067, 2.74, 0xffefcd, 'lit')
  floorSign(coordinates(x + 3.54, z, -PI / 2), n, y)
}
export function librarySteps(plan, coordinates) {
  const all = levelsAt(plan.key),
    num = Number(plan.key.slice(-1))
  for (const [x, z] of libraryCores) {
    const up = all.find((f) => f.x === x && f.bottom === plan.key)
    const down = all.find((f) => f.x === x && f.top === plan.key)
    const f = up || down,
      w = f.width,
      turn = f.turn
    const low = down ? -down.height : -0.154,
      high = up ? up.height + 3.15 : 3.15
    const cy = (high + low) * 0.5,
      allH = high - low
    const side = (a, b, c, d, e, g, k, m = 'cast') => {
      box(a, b, c, d, e, g, k, m)
      block(a, b, c, d, e, g)
    }
    for (let sign of [-1, 1]) {
      const v = z + sign * (w * 0.5 + 0.033)
      side(x - 2.244, cy, v, 4.544, allH, 0.109, wall)
      for (let h of [low, 0, high - 3.15]) {
        box(x - 2.226, h + 2.398, v - sign * 0.064, 4.462, 0.168, 0.038, colors[num], 'inside')
      }
      const post = coordinates(x + 0.009, v, PI / 2)
      post.part(0, 1.575, -0.068, 0.257, 3.151, 0.185, iron)
    }
    side(x - 4.535, cy, z, 0.13, allH, w + 0.194, 0xafa594)
    side(x - turn * 0.5 + 0.026, cy, z, turn + 0.126, allH, 0.089, 0xc9bead)
    for (const a of [up, down]) {
      if (!a) continue
      const direction = a === up ? 1 : -1,
        H = a.height * direction
      const ceiling = direction > 0 ? 3.15 : H + 3.15
      box(
        x + 0.091,
        ceiling + (a.height - 3.15) * 0.5,
        z,
        0.232,
        a.height - 3.15 + 0.051,
        w + 0.219,
        wall,
        'cast',
      )
      treads(a, 0, direction)
      treads(a, H, -direction)
      const d = a.run - a.turn
      box(x - a.turn - d * 0.5, H * 0.5 - 0.102, z, d + 0.008, 0.203, w + 0.071, step, 'terrazzo')
      box(x - a.turn - d * 0.5, H * 0.5 + 1.033, z, 0.162, 0.157, 0.067, iron, 'inside')
      beam(
        [x - a.run + 0.159, H * 0.5 + 1.021, z - w * 0.5 + 0.094],
        [x - a.run + 0.159, H * 0.5 + 1.021, z + w * 0.5 - 0.094],
        0.029,
        trim,
        'oak',
      )
      box(x - 3.977, H * 0.5 + 2.98, z, 0.214, 0.094, 2.343, 0x544c3e, 'inside')
      box(x - 3.977, H * 0.5 + 2.931, z, 0.192, 0.039, 2.159, 0xffedcf, 'lit')
      floorSign(coordinates(x - 4.4, z + 0.797 * direction, PI * 0.5), num + direction, H * 0.5)
      lobbyView(x, z, H, num + direction, coordinates)
    }
    if (!up || !down) {
      const s = up ? -1 : 1
      side(x - 0.039, 1.566, z + s * w * 0.25, 0.112, 3.142, w * 0.5, colors[num], 'plaster')
      floorSign(coordinates(x + 0.054, z + s * w * 0.25, PI * 0.5), num, 0)
    }
    box(x - 2.238, high + 0.094, z, 4.55, 0.198, w + 0.184, plaster, 'plaster')
    box(x - 2.238, low - 0.116, z, 4.551, 0.226, w + 0.188, wall, 'cast')
    box(x - 0.104, -0.156, z, 0.211, 0.303, w, step, 'cast')
    box(x + 0.622, 2.964, z, 0.189, 0.074, 2.672, 0xffecd2, 'lit')
    const F = coordinates(x + 0.062, z, PI / 2)
    F.part(0, 2.867, -0.062, w + 0.293, 0.588, 0.242, 0x716652, 'cast')
    F.part(0, 2.768, 0.11, 3.524, 0.399, 0.164, iron)
    F.part(0, 2.562, 0.134, 3.523, 0.047, 0.11, colors[num])
    for (const [s, text] of [
      [-1, up ? 'UP   /   ' + (num + 1) : 'LEVEL   7'],
      [1, down ? 'DOWN   /   ' + (num - 1) : 'LEVEL   1'],
    ]) {
      F.label(text, 0.876 * s, 2.778, 0.21, 1.239, 0.247, '#373532', '#f9eddb')
      F.part(s * 0.924, 0.014, 0.178, 1.616, 0.028, 0.318, 0xae9677, 'terrazzo')
      for (let j = 0; j < 16; j++)
        F.part(0.876 * s + (j - 7.5) * 0.092, 0.034, 0.161, 0.052, 0.009, 0.241, 0x797160)
    }
    addLight(x - 3.633, z, 4.23, 2.863, 1.066)
    addLight(x + 0.747, z, 3.663, 3.923, 1.266)
  }
}
