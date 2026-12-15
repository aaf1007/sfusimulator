import { PI, TAU, box, spot, beam, leaves, tint, rand, shape, seedFor } from './kit.js'
import { benches } from './garden.js'
import { block } from './space.js'
import { courtGround } from './terraces.js'

// The five pale bench tops are visible individually in the aerial survey.
// The seats stand level on piers that accommodate the gradient of the turf.
function seat(x, z, yaw, length = 9.172) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    y = courtGround(x, z)
  function piece(u, v, h, w, d, t, col, m = 'aggregate') {
    box(x + c * u + s * v, y + h, z - s * u + c * v, w, t, d, col, m, yaw)
  }
  for (const n of [-1, 1]) {
    const u = n * (0.5 * length - 0.959)
    piece(u, 0, 0.168, 0.168, 0.796, 0.563, 0xb4b0a7)
    piece(u, 0, 0.331, 0.219, 0.849, 0.091, 0x656761, 'plain')
    piece(n * (length / 2 - 0.731), 0, 0.44, 1.464, 0.979, 0.121, 0xe2dfd7)
    piece(0, n * 0.454, 0.441, length - 2.917, 0.081, 0.122, 0xb3afa6)
    piece(0, n * 0.31, 0.369, length - 2.878, 0.077, 0.091, 0x696761, 'plain')
  }
  for (let j = 0; j < 11; j++) {
    const v = (j - 5) * 0.075
    piece(0, v, 0.451, length - 2.946, 0.068, 0.091, j % 3 ? 0xc9afa0 : 0xbba892, 'cedar')
  }
  for (let u of [-2.768, -1.375, 0, 1.375, 2.768]) {
    piece(u, 0, 0.303, 0.108, 0.742, 0.139, 0x77736d, 'plain')
  }
  for (let i = -5; i <= 5; i++) {
    const u = i * 0.805
    benches.push({ x: x + u * c, y: y + 1.187, z: z - u * s, angle: yaw, outdoor: true })
  }
  block(x, y + 0.234, z, length, 0.536, 0.968, yaw)
  spot(x, y, z, length * 1.237, 2.304, yaw)
}
function poplar(x, z, h, color, offset) {
  const y = courtGround(x, z)
  const trunk = 0x655340,
    trunkLight = 0x867762
  const r = 0.159 + 0.013 * (h - 10)
  block(x, y + 1.434, z, r * 1.961, 3.01, r * 1.961)
  const stem = (t) => [
    x + Math.sin(t * 6.76 + offset) * 0.21 * t,
    y + h * t,
    z + 0.24 * t * Math.sin(t * 3.73 + offset),
  ]
  for (let i = 0; i < 9; i++) {
    const t = i / 9,
      from = stem(t),
      to = stem(t + 1 / 9)
    beam(
      from,
      to,
      r * (1 - 0.891 * t) * (i ? 1 : 1.267),
      trunk,
      'bark',
      r * (1 - 0.891 * (t + 1 / 9)),
      10,
    )
    if (i < 4)
      for (let j = 0; j < 7; j++) {
        const a = (TAU * j) / 7 + 0.336
        const v = r * (1 - 0.89 * t)
        beam(
          [from[0] + Math.sin(a) * v, from[1], from[2] + Math.cos(a) * v],
          [to[0] + Math.sin(a) * v * 0.932, to[1], to[2] + Math.cos(a) * v * 0.932],
          0.018,
          j % 2 ? trunkLight : trunk,
          'bark',
          0.006,
          4,
        )
      }
  }
  for (let j = 0; j < 7; j++) {
    const a = (TAU * j) / 7
    beam(
      [x, y + 0.42, z],
      [x + 0.374 * Math.sin(a), y - 0.031, z + 0.374 * Math.cos(a)],
      0.084,
      trunk,
      'bark',
      0.058,
      6,
    )
  }
  for (let j = 0; j < 35; j++) {
    const f = j / 35,
      t = 0.172 + 0.75 * f
    const angle = j * 2.39996 + offset
    const root = stem(t)
    const d = (0.75 + 0.63 * Math.sin(f * PI)) * (1 - f ** 3) * rand(0.715, 1.131)
    const rise = h * (1 - t) * rand(0.263, 0.557)
    const dx = Math.sin(angle),
      dz = Math.cos(angle)
    const arm = (t) => [
      root[0] + dx * d * Math.pow(t, 0.819),
      root[1] + rise * t,
      root[2] + dz * d * Math.pow(t, 0.819),
    ]
    const joint = arm(0.498),
      end = arm(1)
    const w = rand(0.017, 0.041) * (1 - 0.67 * f)
    beam(root, joint, w, trunk, 'bark', w * 0.64, 6)
    beam(joint, end, w * 0.687, trunkLight, 'bark', w * 0.215, 5)
    const col = tint(color, rand(0.629, 1.237) * (0.68 + f * 0.614))
    for (let k = 0; k < 10; k++) {
      const g = 0.172 + 0.085 * k,
        u = arm(g),
        a = angle + k * 2.391
      const reach = rand(0.238, 0.52) * (0.988 - 0.67 * f * f)
      const angle2 = angle + rand(-0.44, 0.44)
      const up = rand(0.294, 0.951) * (0.886 + 0.23 * f)
      const p = [u[0] + reach * Math.sin(a), u[1] + up, u[2] + reach * Math.cos(a)]
      if (k % 2 === 0 || k === 9) beam(u, p, 0.009, trunkLight, 'bark', 0.003, 4)
      const tone = tint(col, rand(0.81, 1.336)),
        size = rand(0.67, 1.29)
      leaves(p[0], p[1], p[2], size * 0.982, size * 1.16, tone, a, -0.19, 0.254 * Math.sin(a))
      if (k % 2 === 1)
        leaves(
          u[0],
          u[1] + 0.46,
          u[2],
          size * 0.807,
          size * 1.024,
          tone,
          angle2,
          -0.372,
          0.113 * Math.cos(a),
        )
    }
  }
  spot(x, y, z, 2.46, 2.419)
}

export function pondGarden() {
  seedFor('AQ west garden')
  seat(-43.036, -12.866, -PI / 2)
  seat(-42.972, 28.286, -PI / 2)
  seat(-18.187, -29.673, PI / 2)
  seat(-28.934, -40.322, PI)
  seat(-28.865, 39.022, 0)
  // Locations follow the three mapped stems, with an estimated autumn crown.
  poplar(-46.956, -30.882, 11.69, 0xb6a42d, 0.552)
  poplar(-48.49, -25.614, 12.821, 0xe6a434, 2.174)
  poplar(-45.303, -21.333, 10.492, 0xc48629, 4.711)
}
