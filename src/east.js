import { eastPaving, eastWalkHeight, strand } from './strand.js'
import * as T from 'three'
import {
  layer,
  box,
  wall,
  beam, handrail,
  slab,
  incline,
  stair,
  sign,
  cyl,
  PI,
  TAU,
  metal,
  stone,
  lightStone,
  glass,
  tint,
  rand,
  pick,
  shape,
  spot,
  group,
  polygon,
  blob,
} from './kit.js'
import { block, floor, terrain } from './space.js'
import { deciduous, flowers, lamp, bench, bin, hedge } from './garden.js'
import { entry, flag } from './mall.js'

const red = 0xb80b2f,
  grey = 0xb9b2a4,
  pale = 0xd6cebb,
  black = 0x252e35
function local(x, y, z, a = 0) {
  const c = Math.cos(a),
    s = Math.sin(a)
  return (u, h, v, w, k, d, color, m = 'plain', offset = 0, pitch = 0, roll = 0) =>
    box(x + c * u + s * v, y + h, z - s * u + c * v, w, k, d, color, m, a + offset, pitch, roll)
}
function observatory() {
  const x = 123.88,
    z = 23.55,
    y = 2.973
  slab(120.1, y, 23.6, 25.4, 17.4, 0xbdbbb5, 'tile', 0.2)
  incline(91.95, 94, 14.64, 2.19, 2.19, 4.64, 0xc6c4be, 'tile')
  incline(94, 107.4, 14.64, 2.19, y, 4.64, 0xc6c4be, 'tile')
  slab(112.73, y, 13.61, 10.66, 2.58, 0xc6c4be, 'tile')
  wall(116.04, y + 1.89, 24.73, 7.08, 3.9, 4.64, 0xa9a29a)
  box(116, y + 3.72, 24.66, 7.52, 0.38, 5, 0xd9d8d2)
  box(116, y + 3.96, 24.7, 7.1, 0.075, 4.66, 0x706f66)
  box(116, y + 1.8, 22.36, 6.75, 3.15, 0.12, 0x1e343b, 'glass')
  for (let i = 0; i <= 6; i++)
    wall(112.83 + i * 1.06, y + 1.8, 22.16, 0.12, 3.6, 0.35, 0x4b555e, 'plain')
  cyl(x, y + 1.91, z, 3.2, 3.23, 3.79, 0x9c9a96, 'stone', 36)
  cyl(x, y + 3.84, z, 3.43, 3.43, 0.34, 0xbdbfbe, 'plain', 36)
  cyl(x, y + 4.07, z, 3.27, 3.27, 0.19, 0x444c57, 'plain', 36)
  for (let j = 0; j < 32; j++) {
    const a = (j / 32) * TAU,
      s = Math.sin(a),
      c = Math.cos(a)
    box(x + 3.25 * s, y + 1.86, z + 3.25 * c, 0.53, 3.69, 0.072, j % 2 ? 0x787f85 : 0x4a5057, 'plain', a)
    box(x + 3.29 * s, y + 1.85, z + 3.29 * c, 0.052, 3.7, 0.22, 0xd8d9d7, 'plain', a)
    if (j % 4 === 0) block(x + s * 3.08, y + 1.84, z + c * 3.08, 2.55, 3.71, 0.44, a)
  }
  for (let i = 0; i < 4; i++) block(x, y + 1.5, z, 5.63, 3, 2.35, (PI * i) / 4)
  const g = new T.SphereGeometry(1, 40, 14, 0, TAU, 0, PI / 2)
  shape(g, x, y + 4.16, z, 3.22, 3.25, 3.22, 0xe1e4e1)
  // Panel seams and paired raised shutter rails on the rotating cap.
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * TAU
    function p(j) {
      const b = ((PI / 2) * j) / 9
      return [
        x + 3.238 * Math.sin(a) * Math.cos(b),
        y + 4.15 + 3.25 * Math.sin(b),
        z + 3.238 * Math.cos(a) * Math.cos(b),
      ]
    }
    for (let j = 0; j < 9; j++) beam(p(j), p(j + 1), 0.025, 0x999da1, 'plain', 0.025, 5)
  }
  for (let q of [-1, 1])
    for (let j = 0; j < 19; j++) {
      const angle = ((j + 0.5) * PI) / 19
      box(
        x + q * 0.91,
        y + 4.15 + Math.sin(angle) * 3.19,
        z + Math.cos(angle) * 3.19,
        0.17,
        0.23,
        0.57,
        0xe5e5df,
        'plain',
        0,
        angle - PI / 2,
      )
    }
  box(116, y + 3.08, 21.958, 5.758, 0.636, 0.092, 0x30363d, 'plain')
  sign('Trottier Observatory', 116, y + 3.08, 21.902, 5.7, 0.58, PI, '#30363d')
  // Solar system markers embedded along the public plaza.
  box(121, y + 0.033, 17.72, 20.7, 0.035, 0.26, 0x575455, 'plain')
  for (let i = 0; i < 9; i++) {
    const u = 112 + Math.pow(i / 8, 1.28) * 18.5,
      r = [0.6, 0.087, 0.104, 0.19, 0.12, 0.36, 0.29, 0.145, 0.12][i]
    cyl(
      u,
      y + 0.07,
      17.72,
      r,
      r,
      0.066,
      [0xdda246, 0x8f8472, 0xc39c55, 0x598ea5, 0x9c3d29, 0xcfb576, 0xc89e63, 0x819b9b, 0x4b6a9e][i],
      'plain',
      28,
    )
  }
  for (let q of [-1, 1]) {
    wall(120.76, y + 0.31, 23.25 + 7.17 * q, 5.62, 0.62, 0.85, grey)
    spot(120.7, y, 23.25 + 7.17 * q, 7.4, 1.4)
    bench(132.06, y, 21 + q * 3, PI / 2, 4)
  }
  for (let [u, v, h] of [
    [101, 25, 11],
    [95, 35, 14],
    [109, 39, 8.6],
    [113, 54, 13],
    [121.43, 39.2, 8.334],
    [139, 28, 9.7],
    [148, 15, 11],
    [141, 39, 15],
  ])
    deciduous(u, terrain(u, v), v, h)
}
function eastWalk() {
  // The east side of the raised garden opens to a paved walk at Strand Hall.
  const a = 68.39,
    b = 102,
    y = 2.08,
    r = 2.19 - y,
    width = 21.86
  const slope = r / (b - a),
    theta = Math.atan(slope)
  box(
    (a + b) / 2,
    y + r / 2 - 0.126,
    0,
    Math.hypot(b - a, r),
    0.245,
    width,
    0xc9c0af,
    'tile',
    0,
    0,
    theta,
  )
  floor((a + b) / 2, 0, b - a, width, y + r / 2, slope)
  for (let q of [-1, 1]) {
    box(
      (a + b) / 2,
      y + r / 2 - 0.057,
      q * 7.64,
      Math.hypot(b - a, r),
      0.14,
      1.3,
      0x93877d,
      'tile',
      0,
      0,
      theta,
    )
    box((a + b) / 2, y + r / 2 - 2.5, q * 10.88, b - a, 5, 0.3, stone, 'stone', 0, 0, theta)
    block((a + b) / 2, y - 2.5, q * 10.88, b - a, 5, 0.3)
    for (let x of [71, 76, 81, 86, 91]) {
      const h = 2.08 + (x - a) * slope
      wall(x, h + 0.26, q * 10.46, 4.99, 0.52, 0.8, 0xc7bdaa)
      box(x, h + 0.53, q * 10.46, 5.04, 0.13, 0.87, 0xdfd6c8)
    }
  }
  eastPaving(102, 156.16, -1.5, 24.88, 0xb6b3a8)
  // Finish at the kerb, before the diagonal crossing to Bay 2.
  eastPaving(156.16, 264, -3.51, 11.29, 0xc1bcb0)
  incline(264, 265.15, -3.51, eastWalkHeight(264), terrain(265.15, -3.51) + 0.014, 11.29, 0xc1bcb0, 'tile')
  strand()
  for (let i = 0; i < 10; i++) {
    const x = 98 + i * 16.55
    for (let s of [-1, 1]) {
      const z = -3.6 + 4.3 * s,
        y = eastWalkHeight(x)
      if (!(s === -1 && x < 164 && x > 122)) {
        cyl(x, y + 2.51, z, 0.064, 0.1, 5.1, metal)
        cyl(x, y + 5.1, z, 0.4, 0.2, 0.47, 0xf5e8d3, 'lit')
        cyl(x, y + 5.42, z, 0.2, 0.46, 0.26, 0x363839)
        block(x, y + 1.06, z, 0.24, 2, 0.24)
        if (!(i % 2)) {
          box(x + 0.48, y + 3.43, z, 0.83, 1.76, 0.032, red, 'plain')
          for (let a of [0, PI])
            sign('SFU', x + 0.48, y + 3.72, z + Math.cos(a) * 0.025, 0.75, 0.48, a, '#bf0729')
        }
      }
    }
  }
  for (let [x, s] of [
    [118.23, -1],
    [137.38, -1],
    [167, -1],
    [177.251, -1],
    [200, 1],
    [239, 1],
    [253, -1],
  ]) {
    const z = s > 0 ? 1.05 : -7.7
    // A level concrete base supports both ends on the uphill stretches.
    const y = eastWalkHeight(x)
    if (eastWalkHeight(x - 2.4) !== eastWalkHeight(x + 2.4))
      box(x, y - 0.086, z, 4.735, 0.203, 0.626, grey, 'aggregate')
    bench(x, y, z, s > 0 ? PI : 0, 4.8, true)
    bin(x + 3.17, eastWalkHeight(x + 3.17), z + 0.207)
  }
  for (let [x, z] of [
    [179, -22],
    [174, -57],
    [195, -54],
    [212, 10],
    [227, 11],
    [240, 14],
    [254, 16],
    [202, 43],
    [218, 39],
    [241, 33],
    [86, -24],
    [132.7, -61.54],
  ])
    deciduous(x, terrain(x, z), z, rand(7.7, 12.8))
}
function gatheringHouse() {
  const x = 174.28,
    z = 21.54,
    a = 0.224,
    p = local(x, 4.13, z, a)
  // Timber-clad hall set obliquely to the mall. The large roof pitches to the west.
  wall(x, 8.5, z, 26.88, 8.92, 24.11, 0xa0663b, 'plain', a)
  wall(175.35, 6.88, 38.73, 28.6, 6.25, 12.05, 0x9b5225, 'plain', a)
  box(175.35, 10.26, 38.73, 29.38, 0.64, 12.92, 0x453f40, 'plain', a)
  p(0, 9.7, 11.51, 26.81, 3.1, 0.45, 0x935323)
  p(0, 10.89, 0, 31.2, 0.78, 29.3, 0x444651, 'plain', 0, 0, -0.084)
  p(0, 10.48, 0, 31.02, 0.13, 29.12, 0xbd723a, 'plain', 0, 0, -0.084)
  p(0, 11.31, 0, 31.12, 0.124, 29.27, 0xd5d9d7, 'plain', 0, 0, -0.084)
  // The vertical timber screens stand in front of the recessed glazing.
  block(x - 12.4 * Math.sin(a), 9.6, z - 12.4 * Math.cos(a), 26.72, 11, 0.8, a)
  p(0, 5.89, -12.16, 26.72, 11.2, 0.34, 0x254055, 'glass')
  for (let i = 0; i < 20; i++) {
    let u = -13.02 + i * 1.37,
      h = 10.26 - u * 0.084
    p(u, h / 2, -12.43, 0.11, h, 0.23, black)
    if (i > 2 && i < 16) {
      p(u, h / 2, -12.54, 1.299, h, 0.21, 0xbb6830)
      for (let j = 0; j * 0.48 < h - 0.35; j++)
        p(
          u,
          j * 0.48 + 0.2,
          -12.68,
          1.345,
          0.428,
          0.17,
          pick([0xc97b39, 0xa75c2f, 0xba6328, 0xb7682e, 0xb6642c]),
        )
    }
  }
  // The timber panels and fins project past the hall on both sides.
  const first = -12.06,
    pitch = 1.3,
    span = 19 * pitch
  for (const q of [-1, 1]) {
    const u = 13.51 * q,
      mid = first + span / 2
    block(
      x + u * Math.cos(a) + mid * Math.sin(a),
      9.05,
      z - u * Math.sin(a) + mid * Math.cos(a),
      0.5,
      9.6,
      span + 1.23,
      a,
    )
    for (let i = 0; i <= 19; i++) {
      const v = first + i * pitch
      p(
        13.42 * q,
        4.83,
        v,
        0.32,
        9.38,
        1.23,
        i < 4 ? glass : pick([0xa8622f, 0xb76931, 0xb57042]),
        i < 4 ? 'glass' : 'plain',
      )
      p(13.65 * q, 4.92, v, 0.21, 9.6, 0.071, black)
    }
  }
  wall(x - 12.9 * Math.sin(a), 4.38, z - 12.9 * Math.cos(a), 26.96, 0.52, 0.73, grey, 'stone', a)
  slab(174.1, 4.19, 4, 33.31, 5.22, 0xbbad9a)
  for (let q of [1, -1])
    for (let j = 0; j < 6; j++)
      blob(
        174 + q * (q < 0 ? rand(6, 12) : rand(12, 15)),
        4.66,
        5 + j * 0.53,
        0.74,
        0.7,
        0.69,
        0x607932,
        'leaf',
        1,
        j,
      )
}
function gibson() {
  // Staggered galleries face the pedestrian promenade.
  for (let [u, v, d, w, a] of [
    [198.5, -24.07, 17.61, 6.7, 0],
    [218.61, -16.21, 17.2, 9.2, -0.555],
    [233.48, -15.33, 16.98, 9.05, 0.41],
    [248.08, -18.61, 14.12, 6.3, 0],
  ]) {
    const p = local(u, 4.6, v, a)
    block(
      u + 0.225 * Math.sin(a),
      4.6 + w * 0.45,
      v + 0.225 * Math.cos(a),
      d + 0.13,
      w * 0.923,
      0.94,
      a,
    )
    p(0, w * 0.45, 0, d, w * 0.923, 0.49, 0x324954, 'glass')
    p(0, w - 0.4, 0, d + 0.51, 1.37, 1.91, 0xc9c6bb, 'stone')
    p(0, w - 1.15, 0, d + 0.3, 0.16, 2.02, 0xb68047)
    for (let j = 0; j < Math.floor(d / 0.29); j++) {
      const t = 0.29 * j - d / 2
      p(t, w * 0.41, 0.28, 0.071, w * 0.828, 0.32, 0xa67844)
    }
    for (let j = 0; j < d; j += 2) p(j - d / 2, w * 0.43, 0.32, 0.124, w * 0.871, 0.75, 0x8e8b81)
  }
  slab(225.3, 4.625, -13.21, 64.7, 11.2, 0xc9bfb0)
  wall(234.5, 5.43, -10.14, 9.51, 1.71, 0.33, grey)
  sign('Gibson Art Museum', 234.5, 5.58, -9.96, 8.62, 0.83, 0, null, '#26292e', '500')
}
// The glass roof over the bus loop entrance is carried by two piers.
// Its timber screen hangs below the glazing, open along the front edge.
function blussonCanopy() {
  const x = 268.08,
    z = -72.835
  box(x, 11.17, z, 19.44, 0.074, 8.85, 0x91a5aa, 'skylight')
  for (const side of [-1, 1]) {
    box(x + side * 9.79, 10.97, z, 0.471, 1.047, 9.716, pale, 'aggregate')
    box(x, 10.97, z + side * 4.613, 19.25, 1.047, 0.491, pale, 'aggregate')
  }
  for (let i = -5; i <= 5; i++) {
    box(x + i * 1.733, 11.106, z, 0.069, 0.193, 8.827, metal, 'plain')
  }
  for (let i = -2; i <= 2; i++) {
    box(x, 11.11, z + i * 1.696, 19.157, 0.206, 0.064, metal, 'plain')
  }
  for (const u of [263.86, 273.78]) {
    wall(u, 6.81, -69.04, 0.626, 7.38, 1.19, pale, 'aggregate')
    box(u, 10.531, z, 0.64, 0.503, 9.184, pale, 'aggregate')
  }
  for (const v of [-69.18, -72.52, -75.91]) {
    box(x, 10.672, v, 19.521, 0.34, 0.148, metal, 'plain')
    for (let i = -4; i <= 4; i++) {
      box(x + i * 2.137, 10.932, v, 0.041, 0.318, 0.08, metal, 'plain')
    }
  }
  for (let i = -39; i <= 39; i++) {
    box(x + i * 0.236, 10.379, -72.628, 0.087, 0.258, 7.502, 0xb77e46, 'cedar')
  }
  box(256.462, 10.985, -74.062, 3.582, 0.91, 6.488, pale, 'soffit')
}
function blusson() {
  slab(258.75, 3.12, -73.03, 39.2, 10.39, 0xcfcbbe, 'tile', 1.105)
  blussonCanopy()
  entry('BLU-200', 'Blusson Hall', 263.5, 3.12, -77.22, 0, 3)
  // The usual door approach overlaps the glass rail on this narrow walk.
  const saywell = entry('SWH-200', 'Saywell Hall', 141.3, 3.215, -67.64, 0, 2)
  saywell.z = -66.974
  // The sign sits on the low garden wall east of the crossing.
  wall(266.46, 3.47, -65.42, 6.244, 0.773, 0.526, grey, 'aggregate')
  for (const u of [263.83, 266.83]) box(u, 4.175, -65.42, 0.103, 0.836, 0.093, metal, 'plain')
  wall(265.33, 4.426, -65.42, 3.51, 0.844, 0.125, 0xd7dee0, 'plain')
  sign('Blusson Hall', 265.33, 4.45, -65.348, 3.186, 0.627, 0, null, '#16405a', 'bold')
  for (let j = 0; j < 4; j++) {
    const u = 156 + j * 8
    deciduous(u, terrain(u, -60), -60, 8, pick([0xae311b, 0xcf461e, 0xe85e2c]))
    // Face the lawn, clear of the mulch and the cut for the clinic stairs.
    bench(u, terrain(u, -58.84), -58.84, 0, 3.9)
  }
}
export function east() {
  layer('out')
  eastWalk()
  observatory()
  gatheringHouse()
  gibson()
  blusson()
  lightCourt()
}

// This light well is five metres below Strand Hall's west landing. Its
// stepped section is read from the municipal half-metre surface model.
function lightCourt() {
  const y = -2.851,
    h = 2.121
  slab(82.135, y, -49.53, 20.78, 34.29, 0xb2ab9d, 'tile', 0.451)
  slab(70.1, 2.08, -40.048, 4.45, 57.071, 0xb6ac9b, 'tile', 0.31)
  wall(71.973, -0.97, -49.038, 0.319, 4.095, 35.48, 0x8f877c)
  box(72.16, -1.139, -50.14, 0.19, 3.32, 30.129, 0x32414a, 'glass')
  for (let j = 0; j <= 20; j++) {
    const z = -65.17 + j * 1.504
    box(72.29, -1.116, z, 0.086, 3.42, 0.074, metal, 'plain')
    if (j % 4 === 0) wall(72.326, -0.924, z, 0.203, 3.9, 0.285, grey)
  }
  box(72.286, -0.192, -50.145, 0.085, 0.071, 30.1, metal, 'plain')
  wall(72.045, 1.449, -50.28, 0.472, 1.291, 34.38, grey)
  box(72.047, 2.123, -50.28, 0.563, 0.092, 34.47, pale)
  // The planted strip along the east gallery ends before the turn
  // toward Saywell. Its rim and hedge share one continuous footprint.
  const planter = -49.64
  box(71.753, 2.294, planter, 1.062, 0.44, 32.32, grey)
  box(71.753, 2.511, planter, 1.115, 0.088, 32.35, pale)
  block(71.753, 2.592, planter, 1.115, 1.045, 32.35)
  hedge(71.753, planter, 0.966, 32.16, 0.589, 2.526, 0x566433)
  // Retaining edges around the sunken court.
  for (let [x, z, w, d, hgt] of [
    // Leave the return into the west vestibule and the path through
    // the east retaining wall to Strand Hall's service drive open.
    [85.358, -66.621, 13.764, 0.396, 1.74],
    [92.107, -61.005, 0.44, 11.75, 1.74],
    [92.107, -41.91, 0.44, 19.12, h],
    [82.034, -33.518, 20.66, 0.376, h],
  ]) {
    wall(x, (hgt + y) / 2, z, w, hgt - y, d, 0xb1aca1)
    box(x, hgt - 0.208, z, w + 0.086, 0.482, d + 0.085, grey)
  }
  for (let z of [-48.276, -44.561, -41, -37.314, -33.52]) {
    wall(91.747, -0.37, z, 0.45, 4.888, 0.374, 0x9f998d)
    if (z < -34) box(91.835, -0.951, z + 1.56, 0.19, 3.41, 2.997, 0x34505b, 'glass')
  }
  // Landing, stairs and the upper connecting walk.
  const bottom = -51.673,
    top = -42.285,
    mid = (bottom + top) * 0.5,
    len = top - bottom
  stair(80.629, mid, y, h, len, 4.434, 'z', 32, grey)
  slab(85.431, h, -40.804, 14.068, 3.057, 0xb5ada1, 'tile', 0.337)
  slab(86.193, h, -36.407, 3.248, 6.024, 0xb5ada1, 'tile', 0.334)
  for (let x of [78.616, 80.63, 82.644]) {
    handrail([x, y + 0.947, bottom], [x, h + 0.947, top], 0.045, metal)
    for (let j = 0; j <= 7; j++) {
      let z = bottom + (len * j) / 7,
        H = y + ((h - y) * j) / 7
      beam([x, H, z], [x, H + 0.962, z], 0.032, metal)
    }
    if (x !== 80.63) {
      const a = x + (x > 80.63 ? 0.266 : -0.266)
      box(
        a,
        (h + y) * 0.5 + 0.037,
        mid,
        0.187,
        0.614,
        Math.hypot(len, h - y),
        pale,
        'stone',
        0,
        -Math.atan2(h - y, len),
      )
      block(a, 0.28, mid, 0.138, 8, len)
    }
  }
  function parapet(x, z, w, d) {
    // The coping and handrail form one barrier above the sunken court.
    block(x, h + 0.49, z, w + 0.042, 1.014, d + 0.042)
    box(x, h + 0.364, z, w, 0.731, d, 0xa8a193)
    box(x, h + 0.76, z, w + 0.042, 0.092, d + 0.042, pale)
    const n = Math.ceil(Math.max(w, d) / 1.9)
    beam(
      [x - (w > d ? w * 0.5 : 0), h + 0.975, z - (w > d ? 0 : d * 0.5)],
      [x + (w > d ? w * 0.5 : 0), h + 0.975, z + (w > d ? 0 : d * 0.5)],
      0.044,
      metal,
    )
    for (let j = 0; j <= n; j++) {
      const t = j / n - 0.5
      cyl(x + (w > d ? w * t : 0), h + 0.864, z + (w > d ? 0 : d * t), 0.019, 0.023, 0.224, metal)
    }
  }
  for (let entry of [
    [78.395, -40.815, 0.229, 3.27],
    [81.459, -39.286, 6.343, 0.216],
    [84.61, -36.328, 0.221, 6.03],
    [87.815, -36.324, 0.236, 6.06],
    [89.979, -39.295, 4.332, 0.221],
    [87.34, -42.357, 9.05, 0.222],
    // Line up with the retaining wall below, on both sides of the opening.
    [78.339, -33.518, 12.615, 0.376],
    [89.896, -33.518, 4.17, 0.376],
  ])
    parapet(...entry)
  // Raised landscape above the southern face of the court.
  slab(82.06, h, -26.213, 20.47, 14.648, 0x808f40, 'lawn', 0.672)
  slab(86.16, h + 0.025, -25.994, 3.359, 15.033, 0xbeb4a3, 'tile', 0.2)
  slab(82.02, h, -16.582, 20.09, 4.683, 0x7b8a46, 'lawn', 0.393)
  slab(86.16, h + 0.019, -16.585, 3.359, 4.738, 0xbeb4a3, 'tile', 0.229)
  for (let z of [-60.99, -45.53, -35.11]) {
    let x = z === -60.99 ? 83.122 : 88.956
    wall(x, y + 0.325, z, z === -60.99 ? 9.489 : 4.461, 0.61, 2.224, grey)
    flowers(x, y + 0.623, z, z === -60.99 ? 9.348 : 4.316, 2.104, 81)
  }
  for (let [x, z, r] of [
    [75, -47, 1.22],
    [76, -46.6, 0.56],
    [75.69, -46.134, 0.77],
  ]) {
    blob(x, y + r * 0.57, z, r * 0.758, r * 0.836, r * 0.62, 0x383b3d, 'stone', 1, x, 0.65)
  }
  bench(74.39, y, -57.84, PI / 2, 3.48)
  bench(86.94, y, -59.33, 0, 4.49)
  lamp(85.07, y, -54.61)
  // Upper walk toward the rest of East Campus.
  slab(70.157, h, -27.802, 4.259, 3.43, grey)
  slab(70.143, h, -20.878, 4.285, 10.441, 0xbbb1a5, 'tile', 0.28)
  slab(70.157, h, -13.614, 4.281, 4.172, grey)
}
