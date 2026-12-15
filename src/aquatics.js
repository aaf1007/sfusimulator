import * as T from 'three'
import { PI, box, beam, cyl, sign, group, addMesh, polygon } from './kit.js'
import { canada } from './mall.js'
import { block } from './space.js'
import { addLight } from './illumination.js'
import { surface } from './athletic-surfaces.js'
import { glazing, truss } from './gym.js'

const steel = 0x888b89,
  frame = 0x393b3c,
  white = 0xebe8dd,
  red = 0xa71830,
  blue = 0x244c5b
function ladder(x, z, h, water, vertical = false) {
  const c = vertical ? 0 : 1,
    s = 1 - c
  for (let i of [-1, 1]) {
    const u = x + c * 0.256 * i,
      v = z + s * 0.256 * i
    beam([u, h - 0.061, v], [u, h + 0.689, v], 0.032, steel, 'inside')
    beam([u, h + 0.689, v], [u + s * 0.537, h + 0.689, v + c * 0.537], 0.035, steel, 'inside')
    beam(
      [u + s * 0.537, h + 0.689, v + c * 0.537],
      [u + s * 0.537, water - 0.021, v + c * 0.537],
      0.035,
      steel,
      'inside',
    )
  }
  for (let y = water + 0.184; y < h + 0.035; y += 0.224)
    box(x + s * 0.537, y, z + c * 0.537, c * 0.467 + 0.047, 0.045, s * 0.467 + 0.048, steel, 'inside')
}
function racing(x, y, z, w, d) {
  const lane = w / 6
  for (let i = 0; i <= 6; i++) {
    const u = x - w / 2 + lane * i
    if (i > 0 && i < 6) {
      for (let k = 0; k < 50; k++) {
        const t = z - d / 2 + (d * (k + 0.5)) / 50
        const colour = k < 10 || k >= 40 ? red : k % 2 ? 0x304850 : 0xf7f4e6
        cyl(u, y + 0.045, t, 0.058, 0.058, d / 50 - 0.006, colour, 'inside', 7, 0, PI / 2)
      }
    }
    if (i < 6) {
      const a = u + lane / 2,
        b = z + d / 2 + 0.326
      box(a, y + 0.081, b, 0.728, 0.091, 0.791, steel, 'inside')
      box(a, y + 0.352, b, 0.346, 0.569, 0.374, white, 'inside')
      box(a, y + 0.631, b, 0.61, 0.094, 0.683, white, 'inside')
      box(a, y + 0.679, b, 0.579, 0.02, 0.643, blue, 'inside')
      block(a, y + 0.326, b, 0.665, 0.674, 0.71)
      sign(String(i + 1), a, y + 0.384, b - 0.196, 0.283, 0.279, PI, '#f0ede4', '#1a343e')
      for (let j of [-1, 1])
        box(a + j * 0.198, y + 0.424, b - 0.347, 0.036, 0.427, 0.047, steel, 'inside')
      box(a, y + 0.227, b - 0.347, 0.599, 0.044, 0.054, steel, 'inside')
    }
  }
  for (let i of [-1, 1]) {
    const t = z + i * (d / 2 - 5)
    for (let j of [-1, 1]) {
      const u = x + j * (w / 2 + 0.29)
      cyl(u, y + 1.14, t, 0.031, 0.034, 2.28, steel, 'inside')
      cyl(u, y + 0.066, t, 0.076, 0.094, 0.122, frame, 'inside')
    }
    for (let j = 0; j < 30; j++) {
      let u = x + ((j - 14.5) * (w + 0.58)) / 30
      const h = y + 2.169 - 0.216 * Math.cos(((j - 14.5) * PI) / 30)
      box(u, h, t, (w + 0.58) / 30 + 0.008, 0.016, 0.014, frame, 'inside')
      const flag = j % 2 ? white : blue
      for (let k = 0; k < 4; k++)
        box(u, h - 0.042 - 0.077 * k, t, 0.295 - 0.071 * k, 0.081, 0.019, flag, 'fabric')
    }
  }
  for (let q of [-1, 1]) ladder(x + q * (w / 2 - 0.85), z - d * 0.5 - 0.279, y + 0.031, y)
}
function diving(x, y, z) {
  // Two boards at the south end. The fixed platforms share a mast.
  for (let i of [-1, 1]) {
    const u = x + i * 1.54,
      h = i < 0 ? 1 : 3,
      v = z + 7.17
    box(u, y + h * 0.5, v + 0.77, 0.82, h, 1.046, 0xd4cfc5, 'cast')
    block(u, y + h * 0.5, v + 0.77, 0.87, h, 1.14)
    box(u, y + h - 0.052, v - 0.48, 0.559, 0.094, 4.321, 0x74afa5, 'inside')
    for (let s of [-1, 1]) {
      box(u + 0.367 * s, y + h + 0.519, v + 0.98, 0.041, 1.049, 0.052, steel, 'inside')
      box(u + 0.367 * s, y + h + 1.038, v + 0.489, 0.039, 0.039, 1.038, steel, 'inside')
    }
    ladder(u, v + 1.28, y + h, y)
  }
  const t = z - 8.152
  box(x, y + 3.469, t, 1.416, 6.94, 1.592, 0xe5e2da, 'cast')
  block(x, y + 3.469, t, 1.592, 6.94, 1.681)
  for (let i of [-1, 1]) {
    const h = i < 0 ? 5 : 7,
      u = x + 1.04 * i
    box(u, y + h - 0.139, t + 0.676, 2.17, 0.267, 5.038, 0xe4ded1, 'cast')
    box(u, y + h + 0.009, t + 0.82, 2.036, 0.036, 4.656, 0x588980, 'inside')
    for (let s of [-1, 1]) {
      const a = u + s * 0.981
      for (let j = 0; j < 5; j++)
        cyl(a, y + h + 0.56, t - 1.679 + j * 0.855, 0.033, 0.033, 1.119, frame, 'inside')
      for (let j = 1; j <= 3; j++)
        box(a, y + h + 0.373 * j, t + 0.023, 0.043, 0.045, 3.54, frame, 'inside')
      beam(
        [x + i * 0.562, y + h - 2.581, t],
        [u + 0.802 * s, y + h - 0.199, t + 1.566],
        0.107,
        steel,
        'inside',
      )
    }
    ladder(u, t - 1.85, y + h, y)
  }
  block(x, y + 0.628, t - 1.39, 3.681, 1.31, 1.327)
}
function poolHall(base, coordinates, upper) {
  const cx = -348.36,
    cz = 39.16
  for (const s of [-1, 1]) {
    const a = s < 0 ? 0 : PI
    const t = cz + s * 16.16
    const F = coordinates(cx, t, a)
    glazing(F, 29.29, base + 2.807, 7.509, 12)
    F.part(0, base + 2.753, 0.104, 29.53, 0.57, 0.632, 0xe5e0d2, 'cast')
    for (let j = -6; j <= 6; j++) {
      F.part(j * 2.243, base + 1.237, 0, 2.216, 2.496, 0.118, s > 0 ? 0x97b2b1 : 0x527476, 'frosted')
      F.part(j * 2.243 + 1.114, base + 1.24, 0.073, 0.053, 2.495, 0.092, frame)
      for (let h of [0.221, 1.803]) F.part(j * 2.243, base + h, 0.11, 2.248, 0.05, 0.081, frame)
    }
    if (s > 0) {
      const flag = addMesh(
        new T.PlaneGeometry(3.644, 1.822),
        new T.MeshLambertMaterial({ map: canada }),
        group('indoors'),
        false,
        false,
      )
      flag.rotation.y = a
      flag.position.set(cx, base + 6.857, t - 0.64)
      for (let q of [-1, 1]) {
        const u = q * 6.882
        F.part(u, base + 6.366, 0.563, 3.793, 4.133, 0.123, red, 'fabric')
        for (let j = 0; j < 2; j++)
          F.part(u, base + 4.482 + j * 3.788, 0.641, 3.673, 0.049, 0.056, white)
        F.label('SIMON FRASER', u, base + 7.793, 0.643, 3.632, 0.562, '#9f142d')
        F.label('SWIMMING', u, base + 6.56, 0.656, 3.426, 0.762, '#9f142d')
        F.label(q > 0 ? 'W O M E N' : 'M E N', u, base + 5.417, 0.651, 2.773, 0.554, '#9f142d')
      }
    }
  }
  const F = coordinates(-333.837, cz, -PI / 2)
  glazing(F, 32.479, base + 2.822, 7.534, 13)
  F.part(0, base + 2.662, 0.11, 32.621, 0.573, 0.58, white, 'cast')
  for (let i = -6; i <= 6; i++) {
    F.part(i * 2.497, base + 1.181, 0, 2.46, 2.369, 0.13, 0x8aabab, 'frosted')
    F.part(i * 2.497 + 1.231, base + 1.243, 0.146, 0.089, 2.495, 0.132, frame)
    F.part(i * 2.497, base + 0.873, 0.106, 2.496, 0.07, 0.097, frame)
    addLight(-336.843, cz + i * 2.497, 7.494, 4.437, 0.91, 0, 2)
  }
  const edge = coordinates(-363.295, cz, PI / 2)
  edge.part(0, base + 3.426, -0.824, 30.971, 0.538, 2.199, 0xdddac9, 'cast')
  edge.part(0, base + 3.223, 0.237, 30.974, 0.063, 0.083, frame)
  for (let i = -5; i <= 5; i++)
    if (i !== 0)
      edge.part(i * 2.631, base + 1.592, -0.038, 0.238, 3.167, 0.26, 0xd2cdbc, 'cast', 0, !upper)
  if (!upper) {
    edge.part(0, base + 6.701, -1.483, 32.78, 6.851, 0.36, 0xcac3ba, 'cast')
    for (let j = -10; j <= 10; j++) edge.part(j * 1.391, base + 4.271, 0.088, 0.049, 1.11, 0.045, steel)
    edge.part(0, base + 4.824, 0.089, 29.604, 0.053, 0.061, steel)
  } else {
    for (let i of [-1, 1]) {
      box(-365.626, 0.211, cz + i * 8.235, 0.54, 0.442, 11.276, 0x878789, 'cast')
      box(-365.626, 0.467, cz + i * 8.235, 0.561, 0.085, 11.311, 0xbca072, 'oak')
      block(-365.626, 0.244, cz + i * 8.235, 0.543, 0.536, 11.295)
    }
  }
  const roof = coordinates(cx, cz, 0)
  roof.part(0, base + 10.488, 0, 30.65, 0.218, 33.525, 0x464340)
  for (let i = -4; i <= 4; i++) {
    truss(roof, 29.583, i * 3.769, base + 9.249, 0.937, false)
    for (let j = -2; j <= 2; j++) {
      roof.part(j * 5.81, base + 9.154, i * 3.769, 2.928, 0.105, 0.374, 0xfff6d7, 'lit')
      addLight(cx + j * 5.81, cz + i * 3.769, 4.875, 5.341, 0.561)
    }
  }
}
export function aquaticCentre(q, coordinates) {
  const upper = q.label === 'Pool balcony',
    y = upper ? -3.701 : 0
  poolHall(y, coordinates, upper)
  if (upper) box(-348.283, y - 0.15, 39.176, 30.28, 0.26, 33.789, 0xe2d8c8, 'quarry')
  else polygon(q.p, 0.006, 0xe5d9c6, 'quarry')
  for (const [key, [ring]] of q.tanks) {
    const X = ring.map((p) => p[0]),
      Z = ring.map((p) => p[1])
    const x = (Math.min(...X) + Math.max(...X)) / 2,
      z = (Math.min(...Z) + Math.max(...Z)) / 2
    const distance = (i, j) => Math.hypot(X[i] - X[j], Z[i] - Z[j])
    const a = distance(0, 1),
      b = distance(1, 2),
      w = Math.min(a, b),
      main = key === 'POOL1',
      d = main ? 25 : Math.max(a, b)
    surface(x, y + 0.029, z, w, d, null, main ? 6 : 0)
    block(x, y + 0.112, z, w, 0.302, d)
    for (let s of [-1, 1]) {
      box(x + (s * (w + 0.179)) / 2, y + 0.036, z, 0.197, 0.058, d + 0.27, white, 'inside')
      box(x, y + 0.036, z + (s * (d + 0.202)) / 2, w + 0.38, 0.058, 0.207, white, 'inside')
      box(x + (s * (w + 0.537)) / 2, y + 0.014, z, 0.069, 0.018, d + 0.27, 0x989382, 'inside')
    }
    if (main) racing(x, y, z, w, d)
    else diving(x, y, z)
  }
}
