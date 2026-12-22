import { box, wall, sign, cyl, beam, PI, stone, metal, glass, blob, spot, rand, pick } from './kit.js'
import { flag } from './mall.js'
import { flowers } from './garden.js'
import { floor, terrain } from './space.js'
const concrete = 0xaba28f,
  stoneCap = 0xc7beaa,
  black = 0x24282a

function underpass(x) {
  // The road continues below both the upper deck and the lower Rotunda
  // stair landings. Keep the existing terrain and asphalt visible here.
  floor(x, 0, 11.77, 39, -13.4)
  box(x, -9.333, 0, 8.26, 0.212, 20.18, 0x938f83, 'soffit')
  for (const side of [-1, 1]) {
    const edge = x + side * 5.894
    wall(edge, -12.068, 0, 0.32, 3.874, 20.64, concrete, 'aggregate')
    if (x < -280 || side < 0)
      box(edge - side * 0.174, -13.115, 0, 0.062, 0.754, 20.64, 0x787366)
    // Drop the outer edges of the soffit below the stair treads.
    box(x + side * 4.995, -9.771, 0, 2.037, 0.21, 20.21, concrete, 'soffit', 0, 0, -side * 0.45)
    for (const z of [-7.2, -2.4, 2.4, 7.2])
      box(x + side * 2.676, -9.459, z, 1.633, 0.051, 0.211, 0xffedc8, 'lit')
  }
  for (let d of [-1, 1]) {
    // Recess the south lights into the 2000-level slab. Pendant
    // fittings here would hang below the roof of a campus bus.
    const south = d > 0
    const drop = south ? 0.98 : 0
    const rail = south ? -9.47 : -8.577
    box(x, south ? -9.434 : -8.39, d * 14.193, 11.51, south ? 0.15 : 0.28, 8.264, 0x726e61)
    for (let j = 0; j < 3; j++) {
      // Both north crosswalks are recessed into the portals.
      const z = d * (10.686 + j * (d < 0 ? 1.774 : 2.912))
      box(x, rail, z, 11.49, 0.113, 0.194, 0x5c5853)
      for (let q of [-1, 1]) {
        box(x + q * 2.653, rail - (south ? 0.018 : 0.069), z, 1.833, 0.091, 0.226, 0xffd478, 'lit')
        wall(x + q * 5.17, -10.921 - drop / 2, z, 0.677, 5.49 - drop, 0.89, concrete)
        wall(x + q * 4.761, -12.427, z, 0.135, 1.697, 0.898, 0xe8ae27, 'plain')
      }
    }
    box(x, -8.012 - drop, d * 17.59, 11.84, 1.053, 0.52, concrete)
    box(x, -8.143 - drop, d * 17.89, 3.644, 0.558, 0.189, 0xe8b621, 'plain')
    const a = d === 1 ? 0 : PI
    sign('↓      ↓      ↓', x, -8.089 - drop, d * 17.998, 3.53, 0.52, a, '#f8c534', '#242316')
    for (let side of [-1, 1]) {
      box(x + side * 3.199, -8.142 - drop, 17.863 * d, 2.63, 0.55, 0.072, 0xe4af22, 'plain')
      for (let j = -2; j <= 2; j++)
        box(
          x + side * 3.199 + j * 0.487,
          -8.146 - drop,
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
// The service spur in the east tunnel ends at the vehicle entrance. The
// grille stands just in front of the retaining wall.
function centralParkade() {
  const x = -253.39,
    z = 1.395,
    y = terrain(x, z)
  const facingRoad = -PI / 2
  wall(x, y + 1.16, z, 0.098, 2.52, 4.63, 0x1d2327, 'plain')
  for (let i = 0; i < 17; i++)
    box(x - 0.057, y + 0.12 + i * 0.135, z, 0.026, 0.078, 4.48, 0x485052, 'plain')
  for (const side of [-1, 1]) {
    box(x - 0.089, y + 1.12, z + side * 2.27, 0.186, 2.55, 0.177, metal, 'plain')
    box(x - 0.048, y + 1.12, z + side * 0.83, 0.062, 2.47, 0.045, metal, 'plain')
  }
  const bar = -254.1,
    height = terrain(bar, z) + 1.95
  // Hang the two signs together in front of the sloping soffit.
  box(bar, height + 0.581, z, 0.233, 0.579, 4.73, black, 'plain')
  sign('P', bar - 0.126, height + 0.581, z - 2.038, 0.51, 0.51, facingRoad, '#185290')
  sign('Central Parkade', bar - 0.126, height + 0.581, z + 0.29, 4.02, 0.51, facingRoad, '#aa1831')
  for (const side of [-1, 1])
    box(bar, (height - 9.44) / 2, z + side * 1.69, 0.021, -9.44 - height, 0.021, black, 'plain')
  wall(bar, height + 0.094, z, 0.086, 0.188, 4.064, 0xf9bc29, 'plain')
  for (let j = -5; j <= 5; j++)
    if (Math.abs(j) > 1)
      box(bar - 0.051, height + 0.094, z + j * 0.362, 0.023, 0.19, 0.166, black, 'plain', 0, 0.39)
  sign('1.95 m', bar - 0.058, height + 0.094, z, 1.048, 0.183, facingRoad, '#f7c54c', '#171715')
}
export function gateway() {
  underpass(-299.46)
  underpass(-259.1)
  centralParkade()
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
