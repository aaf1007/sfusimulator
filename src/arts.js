// The Arts and Social Sciences Complex wraps one landscaped court.
// Saywell is two storeys. Blusson rises one storey higher to the east.
import { PI, box, wall, cyl, slab, sign, blob, stair, seedFor, rand, pick, tint } from './kit.js'
import { block } from './space.js'
import { bench, lamp, hedge, bin } from './garden.js'
import { gardenWater } from './garden-water.js'
import { entry } from './mall.js'
import { ramp } from './science-fabric.js'
import { roofLight, roofVent } from './north.js'

const offWhite = 0xd5d1c3,
  concrete = 0xb8b4a8,
  sand = 0xafa79c,
  soot = 0x504d43
const bronze = 0x554836,
  cedar = 0xa47546,
  wood = 0xb98558,
  steel = 0x545e5c,
  frame = 0x343b3c,
  silver = 0xb7b6ac
const darkGlass = 0x344a50,
  lowest = -0.886,
  lobby = 3.124
const floorBand = [lowest, lobby, 7.163, 11.208]
function skin(x, z, angle, length, start, levels, court, overhang = false) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const part = (u, y, v, w, h, d, color, m = 'plain', pitch = 0) => {
    box(x + u * c + v * s, y, z - u * s + v * c, w, h, d, color, m, angle, pitch)
  }
  // The curtain wall extends beyond the structural shell on both sides
  // of the courtyard, including the exposed ends of its timber posts.
  block(
    x + s * 0.05,
    (floorBand[start] + floorBand[levels]) / 2,
    z + c * 0.05,
    length + 0.22,
    floorBand[levels] - floorBand[start],
    0.7,
    angle,
  )
  const frontGallery = angle === 0 && z > -69 && z < -67 && x < 193
  const n = Math.round(length / 1.517),
    pitch = length / n
  for (let j = start; j < levels; j++) {
    const low = floorBand[j],
      high = floorBand[j + 1]
    const h = high - low,
      mid = (high + low) * 0.5
    const cap = j === levels - 1 ? 0.769 : 0.457
    part(0, mid, -0.167, length - 0.035, h - 0.174, 0.229, darkGlass, 'glass')
    part(0, low - 0.08, 0.016, length + 0.017, 0.514, 0.613, concrete, 'aggregate')
    part(0, low + 0.213, 0.099, length, 0.064, 0.447, offWhite)
    part(0, high - 0.513, 0.15, length + 0.01, 0.114, 0.435, soot)
    part(0, high - 0.206, 0.037, length + 0.046, cap, 0.72, offWhite, 'aggregate')
    part(0, high - 0.077, 0.404, length + 0.04, 0.08, 0.071, silver)
    part(0, high - 1.296, 0.018, length, 0.061, 0.138, steel)
    part(0, low + 0.396, 0.058, length, 0.068, 0.09, steel)
    if (court && j === 0) part(0, low + 0.61, 0.009, length, 0.042, 0.153, frame)
    for (let k = 0; k <= n; k++) {
      const u = (k - 0.5 * n) * pitch
      // Broad laminated posts sit behind slim metal pressure plates.
      part(u, mid, -0.011, 0.104, h - 0.529, 0.192, court ? wood : steel)
      part(u, mid, 0.096, 0.058, h - 0.549, 0.051, frame, 'trim')
      if (k % 4 === 0) {
        part(u, high - 0.234, 0.402, 0.022, cap - 0.107, 0.018, 0x878378, 'trim')
        if (court) {
          part(u, mid, -0.031, 0.216, h, 0.347, cedar)
          part(u, mid, 0.143, 0.126, h - 0.465, 0.045, bronze, 'trim')
        }
      }
    }
    if (!overhang || (frontGallery && j === 0)) continue
    const capY = high - 0.866
    // The sun screen along the south gallery is an open bank of
    // aluminium blades. The bright strips are visible from the AQ.
    if (frontGallery) {
      for (let i = 0; i < 10; i++) {
        const v = 0.158 + i * 0.197
        part(0, capY - 0.069 * v + 0.046, v, length + 0.037, 0.051, 0.143, silver, 'plain', 0.169)
      }
    } else part(0, capY, 0.935, length + 0.223, 0.076, 2.064, 0x6c7e81, 'skylight', 0.044)
    for (const v of [0.122, 0.847, 1.961])
      part(0, capY - 0.069 * v, v, length + 0.019, 0.077, 0.089, steel)
    for (let k = 0; k <= n; k++) {
      const u = pitch * (k - n * 0.5)
      part(u, capY - 0.098, 1.112, 0.057, 0.134, 2.064, steel, 'trim', 0.052)
      if (k % 2 === 0) {
        part(u, capY - 0.187, 1.106, 0.084, 0.122, 2.293, steel)
        part(u, capY + 0.08, 1.139, 0.035, 0.057, 1.814, silver, 'trim', 0.298)
      }
    }
  }
}
function greenRoof(x, z, w, d, top) {
  const a = w - 1.784,
    b = d - 1.654
  box(x, top - 0.368, z, w, 0.496, d, 0x9b9588, 'aggregate')
  box(x, top - 0.191, z, a, 0.373, b, 0x867950, 'sedum')
  for (let s of [-1, 1]) {
    box(x + s * (w / 2 - 0.102), top + 0.083, z, 0.223, 0.381, d + 0.009, concrete, 'aggregate')
    box(x + s * (w / 2 - 0.102), top + 0.31, z, 0.251, 0.082, d + 0.014, offWhite)
    box(x, top + 0.086, z + s * (d / 2 - 0.101), w, 0.39, 0.227, concrete, 'aggregate')
    box(x, top + 0.311, z + s * (d / 2 - 0.101), w, 0.084, 0.252, offWhite)
  }
  for (let i = 0; i < Math.floor(w * d * 0.127); i++) {
    const u = x + rand(-0.471, 0.471) * a,
      v = z + rand(-0.464, 0.464) * b
    if (i % 31 === 1) {
      cyl(u, top + 0.13, v, 0.13, 0.165, 0.311, silver, 'plain', 8)
      cyl(u, top + 0.314, v, 0.211, 0.211, 0.084, soot, 'trim', 8)
    } else {
      const r = rand(0.119, 0.639)
      blob(
        u,
        top - 0.01,
        v,
        r,
        rand(0.077, 0.201),
        r * 0.727,
        pick([0x8f8343, 0x7c7934, 0x9a784c, 0x8e664a, 0x664d37, 0x77804c]),
        'leaf',
        0,
        rand(0, 6),
      )
    }
  }
}
function range(left, right, back, front, levels, roof, facades, green = true) {
  const w = right - left,
    d = front - back,
    x = (left + right) / 2,
    z = (back + front) / 2
  wall(x, (roof - 8) * 0.5 - 0.322, z, w - 0.551, roof + 7.327, d - 0.551, 0x6f7872, 'aggregate')
  for (const key of facades) {
    const sign = key === key.toUpperCase()
    const o = key.toLowerCase()
    const [u, v, angle, span] = {
      e: [right, z, PI / 2, d],
      w: [left, z, -PI / 2, d],
      s: [x, front, 0, w],
      n: [x, back, PI, w],
    }[o]
    skin(u, v, angle, span, 0, levels, sign, o === 's' && front > -87)
  }
  if (green) greenRoof(x, z, w, d, roof)
  else {
    box(x, roof - 0.268, z, w, 0.545, d, 0x938b81, 'aggregate')
    for (let t of [-1, 1]) {
      box(x + t * (w / 2 - 0.074), roof + 0.066, z, 0.171, 0.236, d, offWhite)
      box(x, roof + 0.067, z + t * (d / 2 - 0.075), w, 0.201, 0.168, offWhite)
    }
  }
}
// Bridge linking the library side of the AQ to the covered gallery.
function lowerWing() {
  // Lounge 9080 fills the west bays under the glazed bridge. Only the
  // narrow corridor on its north side continues past the light well.
  wall(82.384, -0.899, -70.594, 19.036, 6.962, 4.861, darkGlass, 'glass')
  wall(85.311, -0.813, -67.428, 13.241, 5.093, 1.55, concrete, 'aggregate')
  wall(99.464, -0.899, -72.29, 15.164, 6.962, 1.379, darkGlass, 'glass')
  // The grade drops toward the loading lane. Return the concrete
  // sill around the corner and keep the glazing above it.
  wall(91.952, -2.817, -69.276, 0.41, 3.87, 4.938, concrete, 'aggregate')
  wall(99.591, -2.817, -72.191, 15.297, 3.87, 1.602, concrete, 'aggregate')
  for (const y of [-0.886, 1.776, 2.506]) {
    box(91.928, y, -69.843, 0.174, 0.117, 3.525, silver, 'plain')
    box(99.449, y, -71.56, 15.225, 0.117, 0.153, silver, 'plain')
  }
  for (let i = 0; i <= 10; i++)
    box(91.946 + i * 1.506, 0.844, -71.553, 0.073, 3.412, 0.159, frame, 'plain')
  for (let i = 0; i < 3; i++)
    box(91.945, 0.844, -68.195 - i * 1.133, 0.161, 3.412, 0.073, frame, 'plain')
}

function bridge() {
  lowerWing()
  const left = 73.173,
    right = 124.07,
    x = (left + right) / 2,
    w = right - left,
    z = -70.438
  wall(x, 5.198, z, w, 4.21, 4.76, darkGlass, 'glass')
  wall(x, 2.923, z, w + 0.139, 0.566, 5.182, offWhite, 'aggregate')
  wall(x, 2.617, z, w, 0.089, 4.993, 0x8c7c67, 'soffit')
  for (let s of [-1, 1]) skin(x, z + 2.435 * s, s > 0 ? 0 : PI, w, 1, 2, true, s > 0)
  greenRoof(x, z, w, 5.33, 7.512)
  for (let k = 0; k < 7; k++) {
    const u = 75.142 + k * 7.62
    wall(u, -0.241, z, 0.76, 5.805, 3.264, concrete, 'aggregate')
    wall(u, 2.44, z, 1.269, 0.441, 5.27, concrete, 'aggregate')
    box(u + 2.365, 2.561, z, 0.228, 0.107, 2.297, 0xffefbd, 'lit')
  }
  box(197.411, 7.67, -70.373, 10.014, 0.383, 5.327, concrete, 'aggregate')
  // Narrow enclosed crossover on the University Drive side.
  wall(197.658, 4.158, -125.941, 9.461, 3.609, 3.448, darkGlass, 'glass')
  box(197.658, 2.199, -125.941, 9.595, 0.29, 3.589, concrete, 'stone')
  box(197.658, 6.212, -125.941, 9.642, 0.431, 3.784, offWhite, 'aggregate')
  for (let i = -3; i <= 3; i++)
    for (let s of [-1, 1])
      box(197.658 + i * 1.412, 4.167, -125.94 + s * 1.74, 0.084, 3.572, 0.122, steel, 'plain')
}
function terraces() {
  const x = 197.66
  slab(x, lobby, -75.473, 9.85, 23.811, 0xb0aca4, 'tile', 4.407)
  block(x, 0.769, -75.473, 9.85, 3.888, 23.811)
  for (const q of [-1, 1]) {
    const u = x + q * 3.368
    wall(u, lobby + 1.789, -70.427, 3.079, 3.756, 5.179, 0x52676d, 'glass')
    for (let s of [-1, 1]) {
      const z = -70.431 + 2.701 * s
      for (let k = -1; k <= 1; k++) box(u + k * 1.504, 4.986, z, 0.078, 3.727, 0.112, black, 'plain')
      box(u, 5.807, z, 3.191, 0.078, 0.161, black, 'plain')
      box(u, 4.137, z, 3.115, 0.063, 0.107, silver, 'plain')
    }
    wall(x + q * 1.739, 4.719, -70.402, 0.233, 3.194, 5.238, wood, 'cedar')
  }
  box(x, 6.694, -70.427, 9.792, 1.113, 5.249, concrete, 'aggregate')
  for (let q of [-1, 1]) {
    const z = -70.396 + q * 2.69
    box(x, 6.56, z, 3.612, 0.678, 0.095, frame, 'plain')
    sign(
      q === 1 ? 'Courtyard' : 'East Mall',
      x,
      6.56,
      z + q * 0.062,
      3.316,
      0.574,
      q === 1 ? 0 : PI,
      '#343534',
    )
    box(x, 6.092, z - q * 0.55, 2.27, 0.048, 0.162, 0xffe6bb, 'lit')
  }
  const start = -97.677,
    end = -87.298,
    mid = (start + end) / 2,
    run = end - start,
    width = 3.841
  stair(x, mid, lowest, lobby, run, width, 'z', 27, 0xb5afa2, 'aggregate')
  const h = (lowest + lobby) * 0.5,
    span = Math.hypot(run, lobby - lowest),
    angle = -Math.atan2(lobby - lowest, run)
  for (let q of [-1, 1]) {
    const u = x + q * (width / 2 - 0.088)
    const v = mid + 5.231
    wall(x + q * 3.481, 1.017, v, 2.979, 4.281, 0.253, concrete, 'aggregate')
    wall(x + q * 4.807, 3.512, -85.8, 0.207, 1.104, 3.29, concrete, 'aggregate')
    for (let k of [0.206, 0.617, 1.083])
      wall(x + q * 3.445, lobby + k, v + 0.075, 2.884, 0.064, 0.069, steel, 'plain')
    for (let i = -1; i <= 1; i++)
      cyl(x + q * 3.497 + i * 1.34, lobby + 0.505, v + 0.095, 0.041, 0.042, 1.177, steel)
    box(u, h - 0.239, mid, 0.248, 0.667, span + 0.25, offWhite, 'aggregate', 0, angle)
    box(u, h + 0.946, mid, 0.066, 0.08, span + 0.027, steel, 'plain', 0, angle)
    box(u, h + 0.476, mid, 0.057, 0.055, span + 0.022, steel, 'plain', 0, angle)
    block(u, h, mid, 0.161, 7.26, run)
    for (let k = 0; k <= 7; k++) {
      const t = k / 7
      cyl(u, lowest + (lobby - lowest) * t + 0.481, start + t * run, 0.033, 0.039, 0.998, steel)
    }
  }
  box(x, h - 0.63, mid, width, 1.127, span + 0.12, concrete, 'aggregate', 0, angle)
  slab(x, lowest, -100.579, 3.858, 5.852, concrete, 'tile', 0.187)
}
// The three garden entrances sit between four columns. The eave is
// cantilevered over the path, with no posts at the corners of the glass.
const gardenFacade = 237.42
function gardenCanopy() {
  const west = 227.16,
    north = -115.43,
    south = -90.45
  const width = gardenFacade - west,
    depth = south - north
  const x = (west + gardenFacade) / 2,
    z = (north + south) / 2
  const white = 0xe2e4df,
    edge = 0xbac3c2
  const column = 230.88,
    top = 9.984
  for (const v of [-112.7, -106.06, -99.5, -92.98]) {
    const y = (lowest + top) / 2,
      height = top - lowest
    cyl(column, y, v, 0.148, 0.148, height, white, 'plain', 12)
    block(column, y, v, 0.296, height, 0.296)
    cyl(column, lowest + 0.058, v, 0.175, 0.175, 0.116, edge)
    cyl(column, top - 0.07, v, 0.191, 0.191, 0.14, edge)
    box(x, top + 0.168, v, width, 0.336, 0.168, white, 'plain')
  }
  // Angled metal sunshades run in rows under the transparent panels.
  // The north bank has a raised section above the continuous front beam.
  const pitch = depth / 23
  for (let i = 0; i <= 23; i++) {
    const v = north + pitch * i
    box(x, 10.338, v, width, 0.152, 0.055, edge, 'plain')
    if (i < 23) box(x, 10.159, v + pitch / 2, width, 0.048, 0.636, white, 'plain', 0, 0.424)
  }
  const rails = [west + 0.095, column, 234.12, gardenFacade - 0.09]
  for (const u of rails) {
    box(u, 10.456, z, 0.185, 0.306, depth + 0.082, white, 'plain')
    box(u, 10.626, z, 0.198, 0.043, depth + 0.093, edge, 'plain')
  }
  const joint = north + 9 * pitch
  box(x, 10.448, (joint + south) / 2, width, 0.038, south - joint, 0x98bbc6, 'skylight')
  box(x, 10.958, (north + joint) / 2, width, 0.038, joint - north, 0x98bbc6, 'skylight')
  for (const v of [north, joint]) box(x, 10.741, v, width, 0.502, 0.094, white, 'plain')
  for (let i = 0; i <= 9; i++) {
    box(x, 10.891, north + pitch * i, width, 0.126, 0.065, silver, 'plain')
  }
  for (const u of rails) {
    box(u, 10.798, (north + joint) / 2, 0.115, 0.374, joint - north, edge, 'plain')
  }
}
const black = 0x363d40
function courtyard(water) {
  terraces()
  // The east end of the rain garden has two separate reflecting pools.
  const pools = water.filter(([[[x, z]]]) => x > 209 && x < 225 && z < -86)
  gardenWater(pools, 218, -0.957, -103)
  for (const [x, z] of [
    [213.335, -112.62],
    [213.39, -107.89],
  ]) {
    wall(x, -0.992, z, 1.719, 0.659, 1.476, 0x85806d, 'aggregate')
    box(x, -0.673, z, 1.682, 0.218, 1.32, 0x566539, 'lawn')
    for (let k = 0; k < 26; k++) {
      const a = rand(-0.713, 0.713),
        b = rand(-0.539, 0.539)
      blob(
        x + a,
        -0.532,
        z + b,
        0.182,
        rand(0.209, 0.713),
        0.18,
        pick([0x6b7b32, 0x6f732c, 0x9b9a42]),
        'leaf',
        0,
        a,
        0.37 * b,
        -0.39 * a,
      )
    }
  }
  // West edge planted in two rows. Keep the curving public path and
  // all woody plants in the positions supplied by the landscape grid.
  for (let i = 0; i < 10; i++) {
    const x = 146.7 + i * 6.483
    hedge(x, -115.717, 5.81, 1.574, 0.84, -1.025, i % 3 ? 0x587438 : 0x637a43)
    if (i % 2 === 0) lamp(x, -1.012, -113.611, 3.68)
  }
  for (let [x, z] of [
    [188.417, -99.363],
    [181.872, -113.129],
    [154.873, -90.19],
    [168.737, -88.224],
    [210.286, -92.719],
    [202.378, -112.332],
  ]) {
    for (let i = 0; i < 28; i++) {
      const a = x + rand(-2.16, 2.16),
        b = z + rand(-1.011, 1.011)
      const r = rand(0.316, 0.723)
      blob(
        a,
        -0.776,
        b,
        r,
        rand(0.2, 0.711),
        r,
        pick([0x678448, 0x778d3b, 0x9c5532, 0x53743e]),
        'leaf',
        1,
        rand(-2, 2),
      )
    }
  }
  slab(144.417, lowest, -109.594, 4.19, 4.524, concrete, 'tile', 0.218)
  slab(231.454, lowest, -102.923, 11.94, 22.12, concrete, 'tile', 0.224)
  slab(222.604, lowest, -103.125, 6.072, 2.024, concrete, 'tile', 0.222)
  gardenCanopy()
  // The staggered terraces along the south edge double as places to sit.
  for (const [x, z] of [
    [151.74, -86.796],
    [165.74, -86.749],
    [207.88, -87.467],
    [219.425, -87.664],
  ]) {
    slab(x, lowest, z, 6.684, 2.241, concrete, 'tile')
    bench(x, lowest, z, PI, 3.013, true)
    bin(x + 2.489, lowest, z)
  }
  for (let z of [-99.462, -106.764]) lamp(226.276, lowest, z, 4.371)
}
function livingWall() {
  wall(246.476, 7.231, -67.687, 14.911, 7.843, 0.749, 0x445831, 'aggregate')
  for (let i = 0; i < 39; i++)
    for (let k = 0; k < 21; k++) {
      const x = 239.192 + i * 0.385,
        y = 3.499 + k * 0.369
      const t = x - 239.192 + (y - 3.385) * 0.764 + rand(-0.241, 0.241)
      const tone =
        t < 2.81
          ? 0x446135
          : t < 5.04
            ? 0x849949
            : t < 6.581
              ? 0x4c7327
              : t < 8.929
                ? 0x9aa447
                : t < 13.166
                  ? 0x425f2c
                  : t < 14.951
                    ? 0x61402c
                    : 0x3d562b
      blob(
        x,
        y,
        -67.198 + rand(0, 0.121),
        rand(0.304, 0.473),
        0.365,
        0.328,
        tint(tone, rand(0.602, 1.291)),
        'leaf',
        1,
        i,
        k,
      )
    }
  wall(246.461, 3.29, -66.831, 14.889, 0.344, 1.034, sand, 'aggregate')
  hedge(246.444, -66.043, 13.891, 1.879, 0.528, lobby, 0x547137)
}

function equipment() {
  // The plant enclosure is set back from the two green wings.
  box(251.896, 12.531, -102.603, 16.017, 2.585, 30.821, 0x9c958b, 'aggregate')
  for (let s of [-1, 1]) {
    box(251.92, 13.902, -102.671 + s * 15.346, 16.082, 0.22, 0.165, offWhite)
    box(251.896 + s * 7.961, 13.911, -102.595, 0.16, 0.221, 30.86, offWhite)
    box(260.02, 12.614, -102.674 + s * 7.241, 0.206, 1.757, 12.294, frame, 'plain')
    for (let i = 0; i < 9; i++)
      box(260.178, 11.877 + i * 0.185, -102.674 + s * 7.241, 0.202, 0.104, 12.335, steel, 'plain')
  }
  for (let z of [-115.655, -91.114]) {
    box(253.176, 14.029, z, 14.72, 0.536, 5.019, silver, 'plain')
    for (let k = -1; k <= 1; k++) roofVent(253.066 + 4.928 * k, 14.249, z, 4.187, 3.654)
  }
  for (let z of [-109.883, -102.834, -95.793]) {
    roofVent(256.311, 13.884, z, 4.682, 4.177)
    roofLight(246.323, 13.855, z, 2.737, 4.572)
  }
  roofLight(133.563, 7.494, -127.585, 4.173, 7.132)
  roofVent(200.174, 6.287, -125.92, 2.1, 1.964)
}
function approach() {
  slab(220.793, lobby, -65.573, 36.703, 5.182, concrete, 'tile', 0.592)
  // SFU's North Parking Lot route meets the 9000 hall at the north facade.
  // Join the sidewalk to the entrance without a step up to the lobby.
  slab(139.7, lowest, -136.93, 6.36, 2.18, concrete, 'tile')
  ramp(139.7, -139.18, 6.36, 2.32, -1.062, lowest, false, concrete)
  slab(242.23, lowest, -138.001, 8.881, 4.283, concrete, 'tile', 0.295)
  lamp(135.26, 3.215, -65.902, 3.896)
  lamp(192.404, lobby, -61.827, 3.896)
  for (const x of [210.143, 224.427]) lamp(x, lobby, -63.365, 3.896)
}
export function arts(water) {
  seedFor('Arts and Social Sciences')
  range(121.075, 193.07, -135.78, -118.894, 2, 7.478, 'nSew')
  range(124.04, 142.48, -118.99, -83.896, 2, 7.063, 'Ew', false)
  range(124.04, 173.409, -83.998, -67.947, 2, 7.534, 'NSw')
  range(173.3, 192.676, -86.161, -67.942, 2, 7.883, 'NSe')
  range(202.238, 275.716, -135.986, -118.939, 3, 11.524, 'nSew')
  range(gardenFacade, 271.128, -119.046, -85.756, 3, 11.438, 'We', false)
  range(202.37, 254.58, -86.09, -68.021, 3, 11.578, 'NSew')
  range(254.503, 278.12, -86.769, -77.72, 3, 11.47, 'NSe', false)
  equipment()
  bridge()
  approach()
  courtyard(water)
  livingWall()
  // The glazing turns the corner beside the living wall, then steps
  // back to the west lobby doors. Keep the full width of the recess.
  skin(256.31, -68.021, 0, 3.46, 1, 3, false)
  skin(258.04, -69.45, PI / 2, 2.86, 1, 3, false)
  skin(256.31, -70.88, PI, 3.46, 1, 3, false)
  box(256.31, 11.287, -69.45, 3.55, 0.393, 2.95, concrete, 'aggregate')
  entry('SWH-200', 'Saywell Hall', 193.246, lobby, -77.82, PI / 2, 2)
  entry('SWH-100', 'Saywell Hall', 142.886, lowest, -109.62, PI / 2, 2)
  entry('BLU-200', 'Blusson Hall', 254.991, lobby, -73.31, PI / 2, 2)
  // The centre pair lines up with survey door 139 in the atrium plan.
  // Fit the other two pairs between the timber posts on that same wall.
  for (const [z, insideZ] of [
    [-103.26, -104.43],
    [-110.57, -110.93],
    [-97.02, -98.19],
  ]) {
    const door = entry('BLU-100', 'Blusson Hall', gardenFacade - 0.489, lowest, z, -PI / 2, 1)
    door.foyer = { x: 239.71, z: insideZ, label: 'Rain garden', glazed: true }
    door.landing = [241.15, insideZ, -PI / 2]
  }
  entry('BLU-100', 'Blusson Hall', 242.39, lowest, -136.531, PI, 2)
  const northDoor = entry('SWH-100', 'Saywell Hall  /  North', 139.7, lowest, -136.32, PI, 2)
  northDoor.guideName = 'Saywell north'
  northDoor.subtitle = 'North Parking Lot · SWH 9000'
}
