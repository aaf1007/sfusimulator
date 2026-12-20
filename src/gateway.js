import { box, wall, sign, cyl, beam, PI, stone, metal, glass, blob, spot, rand, pick } from './kit.js'
import { flag } from './mall.js'
import { flowers } from './garden.js'
import { terrain } from './space.js'
const concrete = 0xaba28f,
  stoneCap = 0xc7beaa,
  black = 0x24282a

function underpass(x) {
  // Gaglardi Way passes under the pedestrian deck in two separate bores.
  for (let d of [-1, 1]) {
    box(x, -8.39, d * 14.193, 11.51, 0.28, 8.264, 0x726e61)
    for (let j = 0; j < 3; j++) {
      const z = d * (10.686 + j * 2.912)
      box(x, -8.577, z, 11.49, 0.113, 0.194, 0x5c5853)
      for (let q of [-1, 1]) {
        box(x + q * 2.653, -8.646, z, 1.833, 0.091, 0.226, 0xffd478, 'lit')
        box(x + q * 5.17, -10.921, z, 0.677, 5.49, 0.89, concrete)
        box(x + q * 4.761, -12.427, z, 0.135, 1.697, 0.898, 0xe8ae27, 'plain')
      }
    }
    box(x, -8.012, d * 17.59, 11.84, 1.053, 0.52, concrete)
    box(x, -8.143, d * 17.89, 3.644, 0.558, 0.189, 0xe8b621, 'plain')
    const a = d === 1 ? 0 : PI
    sign('↓      ↓      ↓', x, -8.089, d * 17.998, 3.53, 0.52, a, '#f8c534', '#242316')
    for (let side of [-1, 1]) {
      box(x + side * 3.199, -8.142, 17.863 * d, 2.63, 0.55, 0.072, 0xe4af22, 'plain')
      for (let j = -2; j <= 2; j++)
        box(
          x + side * 3.199 + j * 0.487,
          -8.146,
          17.919 * d,
          0.237,
          0.62,
          0.044,
          black,
          'plain',
          0,
          0,
          0.47,
        )
    }
  }
}
export function gateway() {
  underpass(-299.46)
  underpass(-259.1)
  const x = -278.32
  // A deep header with recessed glazing below the university name.
  wall(x, -12.443, 24.48, 17.98, 3.089, 6.07, glass, 'glass')
  wall(x, -10.054, 24.91, 20.15, 2.197, 6.36, stone)
  box(x, -8.897, 24.9, 20.32, 0.165, 6.459, stoneCap)
  wall(x, -11.22, 25.11, 20.16, 0.191, 6.312, 0x635e56)
  for (let i = -6; i <= 6; i++) {
    const u = x + i * 1.47
    box(u, -12.216, 27.548, 0.069, 1.945, 0.104, black, 'plain')
    if (i % 3 === 0) box(u, -11.391, 27.813, 0.566, 0.087, 0.206, 0xffe1ac, 'lit')
  }
  box(x, -12.939, 27.607, 17.714, 0.416, 0.24, 0x504e45)
  for (let s of [-1, 1]) {
    const u = x + s * 8.446
    wall(u, -12.388, 27.21, 0.705, 3.059, 1.39, concrete)
    box(u, -11.301, 27.931, 0.795, 0.095, 0.058, metal, 'plain')
    wall(x + s * 7.011, -10.481, 20.088, 1.431, 6.667, 5.311, concrete)
    for (let j = 0; j < 10; j++)
      box(x + s * (9.75 + j * 0.385), -6.974, 17.611, 0.071, 1.288, 0.069, metal, 'plain')
  }
  sign(
    'S I M O N   F R A S E R   U N I V E R S I T Y',
    x + 1.893,
    -10.157,
    28.099,
    15.699,
    0.898,
    0,
    null,
    '#262522',
    'bold',
    false,
  )
  box(x - 8.081, -9.726, 28.25, 4.04, 2.888, 0.446, 0xac172d, 'plain')
  sign('SFU', x - 8.081, -9.676, 28.483, 4.03, 2.883, 0, '#be1530')
  for (let i = -1; i <= 1; i++)
    flag(x + i * 3.604, -8.846, 25.098, i === 0 ? 8.867 : 7.517, 0.528, i === 0 ? 'Canada' : 'SFU')
  // Tier the beds down the changing road grade. Keep the retaining walls
  // below ground at both ends so no daylight leaks beneath the planters.
  for (const [z, w, d, top] of [
    [30.27, 11.1, 3.711, -12.97],
    [34.514, 8.31, 4.756, -13.378],
    [38.614, 7.647, 3.58, -13.967],
  ]) {
    wall(x, top - 1.669, z, w, 3.327, d, concrete)
    box(x, top, z, w + 0.152, 0.149, d + 0.132, stoneCap)
    box(x, top + 0.081, z, w - 0.368, 0.053, d - 0.363, 0x372b22, 'soil')
    const n = Math.ceil(w / 1.29)
    for (let j = 0; j < n; j++) {
      const u = x + (j + 0.5 - n * 0.5) * 1.146,
        v = z + 0.063 * d * Math.sin(2.06 * j)
      const r = rand(0.591, 0.834)
      blob(
        u,
        top + 0.337,
        v,
        r,
        rand(0.41, 0.753),
        r,
        pick([0x648042, 0x8e9d60, 0x6f873c, 0x93734a, 0x48713d]),
        'leaf',
        1,
        1.46 * j,
      )
      spot(u, top + 0.123, v, 1.543, 1.51)
    }
    flowers(x, top + 0.109, z + d * 0.338, w - 0.57, 0.797, Math.ceil(w * 4))
  }
  for (let s of [-1, 1]) {
    const u = x + s * 3.15,
      z = 39.14
    cyl(u, -13.267, z, 0.077, 0.107, 1.709, black)
    box(u, -12.378, z, 0.789, 0.173, 0.577, metal, 'plain', 0, 0.18)
    box(u, -12.429, z - 0.286, 0.687, 0.084, 0.046, 0xffddaf, 'lit')
    for (let j = 0; j < 7; j++) {
      const a = x + s * (4.311 + 0.68 * j),
        b = 44.436 - j * 2.044
      const y = terrain(a, b)
      box(a, y + 0.083, b, 0.281, 0.299, 2.27, stone, 'stone', -s * 0.319, 0.114)
    }
  }
}
