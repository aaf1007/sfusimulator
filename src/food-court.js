// The MBC has a grid of cast mushroom capitals. The public food-court
// photograph shows wood counters beneath a perforated metal soffit.
import { PI, TAU, box, beam, spot, cyl, sign, metal, pick, rand, polygon, tint } from './kit.js'
import { addLight } from './illumination.js'
import { block } from './space.js'
const ink = 0x2c2b2c,
  grey = 0xaca9a3,
  white = 0xf0ece5,
  brass = 0xc6aa72
function capital(x, z) {
  cyl(x, 1.186, z, 0.346, 0.346, 2.375, 0xbfb9ae, 'cast', 24)
  block(x, 1.13, z, 0.617, 2.26, 0.617)
  for (let i = 0; i < 3; i++)
    cyl(x, 2.315 + i * 0.056, z, 0.471 + i * 0.046, 0.47 + i * 0.046, 0.044, 0x706f6b, 'inside', 24)
  cyl(x, 2.377, z, 0.481, 0.481, 0.038, 0xffc670, 'lit', 24)
  cyl(x, 2.696, z, 2.105, 0.543, 0.469, 0xe3ded2, 'cast', 32)
  cyl(x, 2.936, z, 2.106, 2.106, 0.056, 0xbab4a9, 'inside', 32)
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16,
      u = Math.sin(a),
      v = Math.cos(a)
    beam(
      [x + u * 0.582, 2.465, z + v * 0.582],
      [x + u * 2.112, 2.905, z + v * 2.112],
      0.006,
      0x957961,
      'inside',
      0.01,
      4,
    )
  }
  spot(x, 0, z, 2.051, 2.051)
  addLight(x, z, 3.994, 3.994, 0.816, 0, 1.22)
}
function ceiling() {
  const a = -160.959,
    b = 67.222,
    s = 2.037
  box(-150.21, 3.016, 73.281, 22.152, 0.063, 12.164, 0x77756e, 'cast')
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 6; j++) {
      const x = a + s * (i + 0.5),
        z = b + s * (j + 0.5)
      box(
        x,
        2.968,
        z,
        s - 0.013,
        0.076,
        s - 0.014,
        pick([0x696765, 0x727376, 0x706e6e, 0x676562]),
        'inside',
      )
      box(x, 2.921, z, s, 0.029, 0.029, ink)
      box(x, 2.921, z, 0.028, 0.025, s, ink)
      box(
        x,
        2.92,
        z,
        s * Math.SQRT2,
        0.031,
        0.043,
        ink,
        'inside',
        i % 2 === j % 2 ? PI * 0.25 : -PI * 0.25,
      )
      if ((i + j) % 2) continue
      box(x, 2.874, z, 0.221, 0.118, 0.229, ink)
      cyl(x, 2.813, z, 0.07, 0.071, 0.016, 0xffe4b3, 'lit', 10)
    }
}
function counter(F, width, name, brand, letters, cladding) {
  const { part, label, point } = F
  part(0, 1.62, -1.116, width + 0.191, 3.11, 0.164, cladding, 'inside', 0, true)
  part(0, 0.987, -0.756, width, 0.529, 0.586, 0x72757a)
  part(0, 1.876, -0.907, width * 0.963, 1.24, 0.149, 0xddc5a6)
  part(0, 1.98, -0.803, width * 0.988, 0.886, 0.072, 0xbda796, 'quarry')
  part(0, 0.552, 0.15, width, 1.076, 0.732, 0x815139, 'oak', 0, true)
  part(0, 0.087, 0.49, width, 0.149, 0.062, ink)
  part(0, 0.773, 0.532, width, 0.237, 0.021, tint(cladding, 0.87))
  part(0, 1.113, 0.157, width + 0.03, 0.087, 0.914, 0xe3d8c3)
  for (let signX of [-1, 1])
    part(signX * (width * 0.5 - 0.093), 1.52, 0, 0.192, 3.01, 1.03, cladding, 'oak', 0, true)
  part(0, 2.711, 0, width, 0.74, 1.061, cladding, 'inside', 0, true)
  part(0, 2.323, 0.029, width - 0.259, 0.036, 0.432, 0xffe8bd, 'lit')
  const span = Math.min(width - 0.267, name.length * 0.191 + 1.27)
  part(0, 2.595, 0.563, span + 0.109, 0.568, 0.172, ink)
  label(name, 0, 2.606, 0.674, span, 0.514, brand, letters)
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.715 - width * 0.108
    part(x, 2.016, -0.514, 0.732, 0.492, 0.071, ink)
    part(x, 2.016, -0.471, 0.701, 0.463, 0.019, 0xe9e7e4, 'lit')
    for (let k = 0; k < 3; k++) {
      const u = x - 0.216 + 0.208 * k
      part(
        u,
        2.103,
        -0.455,
        0.162,
        0.161,
        0.014,
        pick([0xb26430, 0xad3919, 0x8d5439, 0xbd9e6c, 0xb64744]),
      )
      for (let l = 0; l < 3; l++)
        part(u, 1.961 - 0.043 * l, -0.451, 0.163 - l * 0.016, 0.028, 0.013, 0x33466b)
    }
    const u = x + 0.072
    part(u, 1.194, 0.153, 0.624, 0.071, 0.356, 0x8f8b7b)
    for (let j = 0; j < 5; j++) {
      const [a, b] = point(u + (j - 2) * 0.098, 0.131)
      cyl(a, 1.254, b, 0.062, 0.04, 0.085, pick([0xca7734, 0xc89452, 0xbd613e, 0x8f913d]), 'inside', 8)
    }
  }
  part(-0.472, 1.47, 0.469, 2.331, 0.546, 0.021, 0xc6d4d7, 'clearRail')
  part(-0.472, 1.761, 0.321, 2.43, 0.058, 0.409, silver)
  for (let i of [-1, 1]) part(-0.472 + 1.168 * i, 1.438, 0.449, 0.037, 0.587, 0.047, silver)
  const px = width * 0.5 - 0.841
  part(px, 1.646, -0.505, 0.726, 1.196, 0.647, ink)
  part(px, 1.697, -0.156, 0.62, 0.932, 0.079, 0x68696e)
  for (let k = 0; k < 3; k++) {
    part(px, 1.274 + k * 0.283, -0.067, 0.661, 0.044, 0.249, white)
    for (let j = 0; j < 5; j++) {
      const [a, b] = point(px - 0.227 + j * 0.115, -0.063)
      cyl(a, 1.393 + k * 0.283, b, 0.041, 0.044, 0.184, [0xb23138, 0x284d77, 0x478369][k], 'inside', 8)
      cyl(a, 1.494 + k * 0.283, b, 0.031, 0.031, 0.013, white, 'inside', 8)
    }
  }
  part(0.046 + width * 0.248, 1.237, 0.337, 0.274, 0.167, 0.056, ink)
  part(0.057 + width * 0.25, 1.247, 0.431, 0.212, 0.115, 0.041, 0xa8d9e2, 'display')
}
const silver = 0x8c9093
function table(x, z, n, yaw, coordinates, seats) {
  const r = n === 3 ? 0.51 : 0.589
  cyl(x, 0.752, z, r, r, 0.051, pick([0xc5b299, 0xddd9d0, 0xb2aeab]), 'inside', 24)
  cyl(x, 0.378, z, 0.062, 0.075, 0.699, silver, 'inside')
  cyl(x, 0.05, z, 0.253, 0.293, 0.066, ink, 'inside', 18)
  block(x, 0.395, z, r * 1.532, 0.765, r * 1.532)
  spot(x, 0, z, 1.92, 1.92)
  if (Math.abs(Math.floor(x + z)) % 3 === 1) {
    cyl(x + 0.041, 0.899, z, 0.061, 0.043, 0.23, 0xeee8db, 'inside')
    cyl(x + 0.041, 1.019, z, 0.062, 0.061, 0.021, 0xa66c56, 'inside')
    box(x + 0.043, 1.067, z, 0.013, 0.136, 0.013, 0xa35431, 'inside', 0, 0.267)
    box(x - 0.227, 0.808, z - 0.07, 0.242, 0.046, 0.195, 0x324556, 'inside', 0.433)
    box(x - 0.227, 0.81, z - 0.07, 0.248, 0.021, 0.201, 0xf4eee4, 'inside', 0.433)
  }
  for (let j = 0; j < n; j++) {
    const a = yaw + (j * TAU) / n,
      u = x + Math.sin(a) * (r + 0.24),
      v = z + Math.cos(a) * (r + 0.24)
    const { part } = coordinates(u, v, a)
    const color = pick([0xc8c6bc, 0xd9d5cc, 0xd9d5cc, 0x45474a])
    part(0, 0.45, 0, 0.443, 0.061, 0.427, color, 'inside', 0, true)
    part(0, 0.675, 0.205, 0.433, 0.348, 0.051, color, 'inside', 0, true, 0.102)
    for (let k = 0; k < 11; k++)
      part(
        -0.16 + k * 0.032,
        0.736,
        0.231,
        0.013,
        0.127,
        0.014,
        tint(color, 0.427),
        'inside',
        0,
        false,
        0.102,
      )
    for (let s of [-1, 1]) {
      part(s * 0.189, 0.214, 0.003, 0.02, 0.032, 0.451, silver)
      for (let k of [-1, 1])
        part(s * 0.196, 0.219, k * 0.177, 0.023, 0.451, 0.024, silver, 'inside', 0, false, k * 0.113)
    }
    spot(u, 0, v, 0.769, 0.722, a)
    seats.push({ x: u, y: 1.177, z: v, angle: a, desk: true, public: true })
  }
}
export function foodCourt(q, coordinates, seats) {
  ceiling()
  for (let x of [-155.68, -147.45]) for (let z of [69.734, 77.314]) capital(x, z)
  polygon(q.p, 0.016, 0xb4a395, 'terrazzo')
  counter(coordinates(-157.591, 66.767, 0), 6.323, 'BIG HOT', '#ca1422', '#fff', 0x673e30)
  counter(coordinates(-151.138, 66.767, 0), 6.408, 'Mad Chicken', '#405344', '#fff8c4', 0x7d5943)
  counter(coordinates(-142.403, 66.767, 0), 5.851, 'GRILL MASTER', '#f2f1ed', '#281d1a', 0x4d352a)
  const F = coordinates(-146.415, 67.033, 0)
  F.part(0, 1.471, 0, 2.748, 2.935, 0.392, 0xbfb292)
  F.label('CoCo   /   Bubble Tea', 0, 2.349, 0.217, 2.411, 0.356, '#da771a', '#fff')
  F.part(0, 1.446, 0.235, 1.416, 1.252, 0.074, 0xb1672b)
  F.label('COMING SOON', 0, 1.397, 0.288, 1.31, 0.283, '#b1672b', '#fff')
  for (let z of [71.168, 74.124, 77.198]) {
    const xs =
      z > 76
        ? [-157.446, -153.943, -150.771, -144.117, -141.343]
        : [-159.37, -156.476, -153.251, -149.682, -146.194, -143.357, -140.667]
    for (const x of xs)
      table(x, z, z > 76 || rand(0, 1) < 0.37 ? 3 : 4, rand(-0.24, 0.24), coordinates, seats)
  }
}
