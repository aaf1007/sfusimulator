import { transportCourt } from './rotunda.js'
import { westCentre } from './west-mall.js'
import { grandstand } from './grandstand.js'
import {
  box,
  slab,
  wall,
  stair,
  sign,
  PI,
  TAU,
  cyl,
  beam,
  stone,
  lightStone,
  metal,
  glass,
  tint,
  pick,
  spot,
  layer,
  polygon,
} from './kit.js'
import { block, floor, terrain } from './space.js'
import { flowers, bench, bin, lamp, deciduous } from './garden.js'
import { entry, flag } from './mall.js'
const grey = 0xb7ad9a,
  pale = 0xd2c9b8,
  dark = 0x504741,
  red = 0xc20c31
function westMall() {
  westCentre()
  // West Parkade and the covered route to residence.
  wall(-522, -10.37, 0, 107, 8.61, 36, 0x464847, 'plain')
  for (let i = 0; i < 3; i++) {
    wall(-522, -6.1 - i * 3.47, 0, 108.36, 0.39, 36.9, stone)
    for (let s of [-1, 1]) wall(-522, -6 - i * 3.47, s * 18.11, 108.31, 1.51, 0.48, grey)
  }
  for (let i = 0; i < 17; i++)
    for (let s of [-1, 1]) wall(-470.71 - i * 6.42, -10.35, s * 18, 0.61, 8.56, 0.89, grey)
  // The tiled approach overlaps the edge beam, allowing the first step
  // up from West Mall before the player's feet meet the concrete lip.
  slab(-521.1, -5.865, 0, 107.4, 33.85, 0xa8a499, 'tile')
  box(-522, -2.38, 0, 110, 0.42, 6.22, grey)
  for (let s of [-1, 1])
    for (let i = 0; i < 15; i++) wall(-471.66 - i * 7.33, -4.1, s * 2.86, 0.36, 3.5, 0.36, stone)
  for (let s of [-1, 1])
    for (let i = 0; i < 27; i++) {
      const x = -470 - 3.88 * i
      box(x, -5.84, 10 * s, 0.135, 0.015, 6, 0xebe4cb, 'plain')
      if (i % 4 === 1) continue
      const c = pick([0x583d42, 0xc2cdca, 0x27425e, 0x313a43, 0xb33722, 0xa2a59f])
      box(x + 1.9, -5.21, s * 10.71, 2, 0.88, 4.44, c, 'plain')
      box(x + 1.9, -4.6, s * 10.77, 1.8, 0.59, 2.51, 0x344856, 'glass')
      box(x + 1.9, -4.27, s * 10.77, 1.77, 0.08, 2.38, c, 'plain')
      block(x + 1.9, -5.12, s * 10.71, 2, 1.5, 4.5)
      for (let u of [-1, 1])
        for (let v of [-1, 1])
          cyl(
            x + 1.9 + u,
            -5.53,
            s * 10.71 + v * 1.42,
            0.37,
            0.37,
            0.18,
            0x2e3035,
            'plain',
            10,
            0,
            0,
            PI / 2,
          )
    }
}
function sport() {
  const y = -19.38
  // Concrete frame of the Lorne Davies Complex. The south wall steps
  // toward the track around the west gym and fitness terraces.
  wall(-392.85, -8.87, 38.86, 128.3, 18.13, 41.88, grey)
  wall(-484.57, -8.87, 43.69, 55.31, 18.03, 45.07, grey)
  for (let s of [-1, 1]) {
    const z = s > 0 ? 60.03 : 17.83
    wall(-392.8, -6.353, z, 128, 12.446, 0.24, 0x545859, 'glass')
    for (let j = 0; j < 44; j++) {
      let x = -456.85 + j * 2.981
      // The north entrance occupies two bays beneath a transfer beam.
      if (s < 0 && j === 29) {
        box(x, -1.174, z + s * 0.46, 0.495, 2.981, 1.374, 0xbfb39c)
        box(x, -2.537, z + s * 0.62, 5.86, 0.31, 1.383, 0xc6bda9)
        continue
      }
      wall(x, -6.858, z + s * 0.56, 0.493, 14.418, 1.38, 0xbfb39c)
      wall(x, -5.359, z + s * 0.477, 0.514, 10.47, 1.79, 0xd4c5ac)
      if (j === 43) break
      for (let q of [1, 2, 3]) box(x + q * 0.742, -4.83, z + s * 0.181, 0.05, 8.81, 0.1, metal, 'plain')
    }
    for (let j = 0; j < 12; j++)
      box(-392.68, -0.77 - j * 0.686, z + s * 0.187, 127.84, 0.061, 0.129, metal, 'plain')
    wall(-392.68, -8.817, z + s * 0.274, 128, 0.52, 1.47, stone)
    box(-392.68, -0.115, z + s * 0.687, 128.29, 0.49, 1.38, lightStone)
  }
  box(-392.75, 0.47, 38.97, 129.36, 0.69, 43.77, lightStone)
  box(-392.79, 0.876, 38.97, 127.91, 0.193, 42.22, 0x8c8982)
  box(-484.41, 0.351, 43.73, 55.24, 0.79, 45.24, stone)
  box(-484.04, 0.869, 43, 39.2, 0.72, 32.8, 0x9b9c94)
  wall(-445.1, -15.293, 66.307, 45.08, 5.97, 12.19, 0x888679)
  wall(-445.1, -11.267, 66.3, 45.13, 1.889, 12.27, 0x303d41, 'glass')
  wall(-445.1, -10.197, 66.3, 45.79, 0.39, 12.79, stone)
  for (let j = 0; j < 19; j++)
    box(-466.45 + j * 2.429, -11.338, 72.512, 0.073, 1.96, 0.106, metal, 'plain')
  for (let j = 0; j < 9; j++) box(-375 + 3.19 * j, 1.49, 45, 2.72, 1.6, 13.31, 0xc6cecc)
  entry('LDC-04', 'Lorne Davies Complex', -370.56, -6.03, 17.362, PI)
  // The running track and turf share a measured centre, with semicircular ends.
  function track(r, y, c, m) {
    const pts = []
    for (let s of [1, -1])
      for (let j = 0; j <= 54; j++) {
        const a = (j / 54 - 0.5) * PI
        pts.push([-395 + s * (42 + Math.cos(a) * r), 130 + r * s * Math.sin(a)])
      }
    polygon([pts], y, c, m)
  }
  track(47, y, 0xb25243, 'plain')
  for (let k = 0; k < 9; k++) {
    let r = 36.8 + k * 1.19
    for (let j = 0; j < 2; j++) {
      const s = j ? 1 : -1
      box(-395, y + 0.012, 130 + s * r, 84, 0.023, 0.07, 0xefd8c4, 'plain')
      for (let i = 0; i < 40; i++) {
        const a = (i / 40 - 0.5 + 0.0125) * PI
        box(
          -395 + s * (42 + r * Math.cos(a)),
          y + 0.012,
          130 + r * Math.sin(a),
          0.082,
          0.016,
          (PI * r) / 40 + 0.04,
          0xf8e6d4,
          'plain',
          -s * a,
        )
      }
    }
  }
  track(36.7, y + 0.032, 0x4e8056, 'lawn')
  floor(-395, 130, 177, 94, y + 0.046)
  slab(-397.5, y + 0.07, 130, 111, 50, 0x468254, 'lawn', 0.03)
  for (let s of [-1, 1]) {
    box(-397.5, y + 0.087, 130 + s * 24.6, 111, 0.03, 0.16, 0xeeeecc, 'plain')
    box(-397.5 + s * 55.45, y + 0.087, 130, 0.16, 0.03, 49.37, 0xeeeccf, 'plain')
    let x = -397.5 + s * 55.1
    cyl(x, y + 1.6, 130, 0.11, 0.14, 3.1, 0xf0c52e)
    block(x, y + 1.6, 130, 0.28, 3.1, 0.28)
    box(x, y + 3.18, 130, 0.16, 0.16, 5.61, 0xf0c52e, 'plain')
    for (let k of [-1, 1]) cyl(x, y + 6.31, 130 + 2.76 * k, 0.076, 0.082, 6.4, 0xfbdd56)
  }
  for (let i = -10; i <= 10; i++) {
    let x = -397.5 + i * 4.57
    box(x, y + 0.095, 130, 0.107, 0.022, 49.3, 0xece9c9, 'plain')
    for (let q of [-1, 1])
      for (let j = 1; j <= 4; j++)
        box(x + 0.914 * j, y + 0.104, 130 + q * 5.61, 0.111, 0.028, 0.68, 0xf5edda, 'plain')
    if (i % 2 === 0 && Math.abs(i) < 10)
      for (let s of [-1, 1]) {
        const m = sign(
          '' + (50 - Math.abs(i) * 5),
          x,
          y + 0.12,
          130 + s * 18.65,
          3.77,
          2.74,
          0,
          null,
          'white',
        )
        m.rotation.x = -PI / 2
        if (s < 0) m.rotateZ(PI)
      }
  }
  const logo = sign('SFU', -397.5, y + 0.13, 130, 10.55, 7.02, 0, '#b70932')
  logo.rotation.x = -PI / 2
  grandstand()
  for (let x of [-457, -335])
    for (let z of [80, 179]) {
      cyl(x, y + 11, z, 0.21, 0.29, 22, metal)
      block(x, y + 11, z, 0.58, 22, 0.58)
      box(x, y + 22, z, 6.42, 2, 0.68, metal, 'plain')
      for (let i = -3; i <= 3; i++)
        box(x + i * 0.88, y + 22, z + (z === 80 ? 0.4 : -0.4), 0.66, 1.61, 0.16, 0xf6f0d7, 'lit')
    }
}
export function west() {
  layer('out')
  transportCourt()
  westMall()
  sport()
}
