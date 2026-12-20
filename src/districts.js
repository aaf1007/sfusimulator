import {
  PI,
  box,
  wall,
  beam,
  cyl,
  sign,
  spot,
  lightStone,
  stone,
  metal,
  tint,
  layer,
  rand,
  slab,
  pick,
} from './kit.js'
import { floorAt, terrain, block } from './space.js'
import { deciduous, bench, bin, flowers, hedge, lamp } from './garden.js'
import { racks } from './street.js'
import { fixture } from './lamps.js'

const ink = 0x222d34,
  grey = 0xb5afa6,
  windowBlue = 0x38566b,
  aluminum = 0xa9b3b6
// Local coordinates along a facade. Positive depth faces the forecourt.
function face(x, y, z, angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const at = (u, h, v) => [x + c * u + s * v, y + h, z - s * u + c * v]
  const part = (u, h, v, w, t, d, color, m = 'stone') => box(...at(u, h, v), w, t, d, color, m, angle)
  const name = (caption, u, h, v, w, t, bg = null, col = '#ecf0ed', font = 'bold') =>
    sign(caption, ...at(u, h, v), w, t, angle, bg, col, font)
  const column = (u, h, v, w, t, d, color) => wall(...at(u, h, v), w, t, d, color, 'stone', angle)
  const tube = (a, b, r, col) => beam(at(...a), at(...b), r, col)
  const light = (u, h, v, w = 1) => part(u, h, v, w, 0.058, 0.23, 0xffe3a8, 'lit')
  return { at, part, name, column, tube, light }
}
function ribbon(f, a, b, base, high, pitch, trim = ink) {
  const n = Math.round((b - a) / pitch),
    step = (b - a) / n
  f.part((a + b) / 2, base + high / 2, 0.12, b - a, high, 0.14, windowBlue, 'glass')
  for (let i = 0; i <= n; i++) {
    f.part(a + i * step, base + high * 0.5, 0.23, 0.072, high, 0.157, trim, 'plain')
  }
  for (let j of [0, 0.68, 1])
    f.part((a + b) / 2, base + high * j, 0.22, b - a, 0.076, 0.15, trim, 'plain')
}
function courtyard() {
  // The long south slab and the lower north wing step into the grade.
  const south = face(-513.19, -13.27, -35.01, 0.008)
  const lower = face(-556.87, -10.64, -38.23, -0.004)
  const east = face(-488.86, -13.27, -43.69, PI / 2 + 0.014)
  const tail = face(-497.37, -15.25, -58.18, PI / 2 + 0.008)
  const north = face(-518.27, -16.98, -80.34, PI - 0.012)
  const cladding = [0xc9bbac, 0xb4a89e, 0xc0b6ad, 0xd7cec8, 0x998e81]
  function tower(f, w, floors) {
    const bay = w / Math.max(3, Math.round(w / 3.02)),
      last = 4.44 + floors * 3.01
    ribbon(f, -w / 2, w / 2, -0.7, 5.18, 1.35)
    f.part(0, 4.48, 0.23, w, 0.41, 1.25, 0xa29584)
    f.part(0, last + 0.22, 0.09, w, 0.48, 0.87, 0xd8cebb)
    for (let i = 0; i < Math.round(w / bay); i++) {
      const u = (i + 0.5) * bay - w / 2
      const corner = i === Math.round(w / bay) - 1
      f.part(u, 4.48 + floors * 1.505, 0.145, bay - 0.024, floors * 3.01, 0.57, pick(cladding))
      f.part(u - bay / 2, 4.48 + floors * 1.505, 0.436, 0.061, 3.01 * floors, 0.22, 0x5c5550, 'plain')
      // The two canopy posts frame the entrance. Leave the doorway and sign clear.
      const entrance = f === south && Math.abs(u - 14.8) < 4.7
      if (i % 3 === 0 && !entrance) f.column(u, 1.55, 0.42, 0.46, 5.82, 0.65, 0xc4b4a7)
      for (let j = 0; j < floors; j++) {
        const v = 4.48 + 3.01 * (j + 0.5)
        const tilt = j % 3 === 1 && i % 3 === 1
        const ox = u + (tilt ? -0.47 : 0.36)
        f.part(u, v - 1.48, 0.448, bay, 0.041, 0.055, 0x514943, 'plain')
        if (corner) {
          f.part(u, v, 0.509, bay - 0.03, 2.98, 0.12, windowBlue, 'glass')
          f.part(u, v - 1.36, 0.56, bay, 0.143, 0.13, ink, 'plain')
          f.part(u, v, 0.62, 0.075, 3.02, 0.14, ink, 'plain')
        } else {
          f.part(ox, v, 0.463, 1.29, 2.75, 0.118, ink, 'plain')
          f.part(ox, v + 0.11, 0.539, 1.139, 2.15, 0.068, windowBlue, 'glass')
          f.part(ox, v - 0.42, 0.585, 1.18, 0.073, 0.08, ink, 'plain')
          f.part(ox, v - 1.16, 0.562, 1.18, 0.32, 0.109, (i + j) % 4 ? 0xaf8e70 : 0xd6a55b, 'cedar')
          f.part(ox - 0.655, v, 0.57, 0.091, 2.98, 0.28, 0xa79985, 'plain')
        }
      }
    }
  }
  tower(south, 48.58, 10)
  tower(east, 16.61, 10)
  tower(lower, 39.32, 9)
  tower(north, 48.04, 5)
  tower(tail, 11.85, 4)
  south.part(14.8, 3.89, 1.09, 12.79, 0.48, 4.17, 0xbfb1a0)
  south.part(14.8, 3.64, 1.09, 12.69, 0.117, 3.97, 0xb28a57, 'cedar')
  south.part(14.8, 3.08, 0.468, 9.4, 0.83, 0.24, ink, 'plain')
  south.name('COURTYARD RESIDENCE', 14.8, 3.09, 0.64, 8.21, 0.68)
  south.part(14.8, 1.29, 0.503, 4.29, 2.76, 0.24, windowBlue, 'glass')
  for (let side of [-1, 1]) {
    south.column(14.8 + side * 5.61, 1.39, 2.69, 0.59, 4.59, 0.63, 0xd6ccc3)
    south.part(14.8 + side * 0.102, 1.22, 0.69, 0.055, 0.66, 0.09, lightStone)
    south.light(14.8 + side * 2, 3.52, 2.47, 2.17)
  }
  // Low-scale landscape elements stand off the glazing.
  for (let i = 0; i < 9; i++) {
    const x = -534 + i * 0.745,
      z = -31.07 + 0.21 * Math.cos(i * 0.73)
    const h = terrain(x, z)
    cyl(x, h + 1.05, z, 0.087, 0.087, 2.52, 0xa62232, 'plain', 8)
    block(x, h + 1, z, 0.14, 2, 0.14)
  }
  for (let [x, z] of [
    [-506, -30.8],
    [-515, -31],
    [-525, -31],
    [-476, -48],
    [-529, -58],
  ]) {
    let y = terrain(x, z)
    wall(x, y + 0.19, z, 5.2, 0.64, 2.68, 0xb8b0a5)
    flowers(x, y + 0.56, z, 4.65, 2.16, 61)
    deciduous(x, y + 0.5, z, 7.4, pick([0xc5481f, 0xe79832, 0x858439]))
    bench(x, terrain(x, z + 1.91), z + 1.91, 0, 3.8)
  }
  for (let x of [-511, -526, -540]) lamp(x, terrain(x, -23.5), -23.5)
  racks(-487.7, terrain(-487.7, -31), -31, 0, 4)
}
function cornerstone() {
  // Storefronts below a projecting residential bay on University High Street.
  const stops = [
    [319.45, 9.18, 'COFFEE', 0x184e46],
    [328.09, 7.88, 'JAPARRITO', 0xb34a34],
    [336.91, 9.08, 'SUBWAY', 0x34513f],
    [345.6, 7.96, 'MARKET', 0xb37c42],
    [353.59, 7.91, 'XO   NAIL LOUNGE', 0x715684],
    [360.63, 6.12, 'PRINTING', 0x345871],
    [375.42, 8.88, 'PHARMACY', 0xad4940],
    [384.28, 8.71, 'UNIVERCITY', 0x34444d],
    [394.82, 12.16, 'LE DOUX CIEL', 0x4d4446],
    [408.16, 14.24, 'BC LIQUOR', 0x5c2445],
    [418, 4.95, '', 0x2f3940],
  ]
  for (let j = 0; j < stops.length; j++) {
    const [x, w, caption, color] = stops[j],
      z = 10.96 + (x - 314.61) * 0.00853,
      y = terrain(x, z) - 0.08
    const f = face(x, y, z, PI - 0.0085)
    f.part(0, 1.59, 0.035, w + 0.17, 4.6, 0.18, ink, 'plain')
    ribbon(f, -w * 0.5, w * 0.5, -0.38, 3.51, 1.62)
    f.part(0, 3.61, 0.95, w, 0.21, 2.52, ink, 'plain')
    for (let r of [-1, 1]) {
      f.part(r * (w * 0.5 - 0.18), 1.64, 0.22, 0.38, 4.65, 0.63, grey)
      f.tube([r * (w * 0.5 - 0.58), 4.36, 0.17], [r * (w * 0.5 - 0.58), 3.65, 2.09], 0.034, metal)
    }
    f.part(0, 3.16, 0.365, w - 0.56, 0.62, 0.23, color, 'plain')
    if (caption) f.name(caption, 0, 3.16, 0.492, Math.min(5.2, w * 0.72), 0.53)
    f.part(0.41, 1.34, 0.341, 2.06, 2.86, 0.18, ink, 'plain')
    for (let d of [-0.5, 0.5]) {
      f.part(0.41 + d, 1.43, 0.451, 0.903, 2.46, 0.1, 0x294351, 'glass')
      f.part(0.41 + d * 0.28, 1.3, 0.56, 0.026, 0.53, 0.043, 0xeee6d8)
    }
    for (let d of [-1, 1]) if (w > 7.38) f.light(d * w * 0.31, 3.43, 1.32, 1.52)
    const top = 17.42 - y
    for (let k = 0; k < 3; k++) {
      const h = 4.18 + (k * (top - 4.18)) / 3,
        H = (top - 4.18) / 3
      f.part(0, h + H * 0.5, 0.237, w + 0.074, H, 0.74, k === 0 ? 0xa79f95 : 0xc9c3b9)
      const width = (w - 1.02) / (w > 10 ? 3 : 2)
      for (let i = 0; i < (w > 10 ? 3 : 2); i++) {
        let u = -w * 0.5 + 0.51 + (i + 0.5) * width
        f.part(u, h + H * 0.52, 0.654, width - 0.29, H - 0.54, 0.18, 0x43525c, 'plain')
        f.part(u, h + H * 0.53, 0.776, width - 0.42, H - 0.66, 0.097, windowBlue, 'glass')
        f.part(u, h + H * 0.52, 0.872, 0.07, H - 0.61, 0.107, ink, 'plain')
        f.part(u, h + H * 0.716, 0.872, width - 0.39, 0.084, 0.09, ink, 'plain')
      }
      if (k === 0 || j % 3 !== 1) f.part(0, h, 0.74, w + 0.11, 0.185, 0.54, 0xdad4c9)
    }
    f.part(0, top + 0.17, 0.481, w + 0.168, 0.34, 1.44, 0xd0c9bd)
    if (j % 2 === 0) {
      let z1 = z - 4.48,
        y1 = terrain(x, z1)
      lamp(x, y1, z1, 5.14)
      bin(x + 1.03, y1, z1)
    }
  }
  // Wrap the corner toward the bus exchange.
  const end = face(314.3, 3.93, 24.97, -PI / 2 + 0.009)
  for (let j = 0; j < 4; j++) {
    ribbon(end, -13.78, 13.8, j * 3.31, 3.18, 1.53)
    end.part(0, j * 3.31 + 3.25, 0.28, 27.58, 0.49, j === 0 ? 2.04 : 0.83, 0xd2ccc1)
    for (let u = -13.56; u < 14; u += 4.58) end.part(u, j * 3.31 + 1.6, 0.34, 0.35, 3.5, 0.53, grey)
  }
  end.name('CORNERSTONE', -8.5, 3.31, 1.33, 7.82, 0.59, '#34383b')
  for (let [x, z] of [
    [327, 4.81],
    [347, 4.91],
    [375, 5.42],
    [397, 5.09],
  ]) {
    const y = terrain(x, z)
    bench(x, y, z, PI, 3.1, true)
    wall(x, y + 0.2, z + 1.14, 4.87, 0.44, 1.38, grey)
    flowers(x, y + 0.47, z + 1.14, 4.42, 1.14, 36)
  }
}
function discovery() {
  const y = terrain(434, 469.1)
  const f = face(435.81, y, 469.29, PI)
  for (let j = 0; j < 3; j++) {
    const spans = j
      ? [[0, 40.45]]
      : [
          [-10.445, 19.56],
          [12.29, 15.87],
        ]
    for (const [x, w] of spans) {
      f.part(x, 3.14 + j * 3.91, 0.23, w, 1.99, 0.66, 0xd1d2cf)
      f.part(x, 2.134 + j * 3.91, 0.45, w + 0.04, 0.16, 0.76, 0x555251)
    }
    if (!j) f.part(1.845, 3.833, 0.23, 5.02, 0.617, 0.66, 0xd1d2cf)
    for (let d of [-1, 1]) {
      let center = 1.84 + d * (d > 0 ? 11.59 : 13.34)
      ribbon(f, center - 7.55, center + 7.55, 0.22 + j * 3.91, 1.94, 2.66)
      for (let q of [-7.6, 0, 7.63]) f.part(center + q, 5.35, 0.58, 0.63, 12.55, 0.89, 0xcccac3)
    }
  }
  f.part(1.84, 7.91, 0.83, 8.11, 7.87, 1.88, 0xada38c)
  f.part(1.84, 8.22, 1.79, 8.22, 0.09, 0.07, 0x726b5f)
  f.part(1.84, 5.22, 1.88, 5.61, 0.62, 0.24, ink)
  f.name('DISCOVERY  1', 1.84, 5.24, 2.02, 5.21, 0.61)
  for (let x of [421, 429, 442, 449]) hedge(x, 466.32, 5.8, 1.71, 1.17, terrain(x, 466.32))
  for (let [x, z] of [
    [417, 462],
    [425, 464],
    [448, 463],
    [455, 465],
    [444, 452],
  ])
    deciduous(x, terrain(x, z), z, 11)
  racks(442, terrain(442, 463), 463, 0, 4)
  for (let x of [431.27, 436.07]) lamp(x, terrain(x, 463.9), 463.9, 3.18)
}
function dining() {
  const f = face(-578.02, -5.865, 5.45, PI / 2)
  f.part(0, 1.8, -0.05, 26.25, 4.59, 0.42, 0x5c6f69, 'glass')
  for (let a = -12.76; a < 13.05; a += 1.456)
    f.part(a, 1.99, 0.19, 0.087, 4.71, 0.127, 0x969c96, 'plain')
  f.part(0, 4.41, 0.34, 26.49, 1.05, 1.57, 0xbcb4a9)
  f.part(0, 5.46, -0.36, 26.62, 0.29, 2.54, lightStone)
  for (let s of [-1, 1]) {
    f.part(5.45 + 4.21 * s, 1.82, 0.54, 1.61, 4.04, 1.33, 0xada59a)
    f.light(5.45 + 3.47 * s, 3.47, 1.47, 1.04)
  }
  f.part(5.45, 4.27, 1.13, 5.78, 0.85, 0.075, 0xbd1432, 'plain')
  f.name('SFU   DINING', 5.45, 4.26, 1.196, 5.54, 0.743)
  for (let s of [-1, 1]) {
    const z = s * 6.44
    wall(-571.53, -5.636, z, 6.62, 0.51, 3.23, stone)
    flowers(-571.53, -5.34, z, 6.21, 3.02, 94)
    deciduous(-571.53, -5.35, z, 6.14)
    bench(-567.55, -5.865, z, PI / 2, 3.91)
  }
}
function alumni() {
  const angle = 0.329,
    y = terrain(-60.46, -210.66)
  const f = face(-60.94, y, -212.06, angle)
  f.part(0, 3.36, 3.79, 7.18, 0.095, 8.71, 0xb9e5d3, 'skylight')
  for (let side of [-1, 1]) {
    f.part(side * 2.91, 3.2, 3.84, 0.22, 0.271, 8.84, 0x958069, 'cedar')
    for (let z of [1.22, 4.55, 7.57]) {
      const [x, , v] = f.at(2.87 * side, 0, z),
        g = terrain(x, v)
      wall(x, (g + y + 3.13) / 2 - 0.29, v, 0.27, y + 3.71 - g, 0.28, 0x9b846b, 'cedar', angle)
      f.tube([side * 2.87, 2.34, z], [side * 1.88, 3.2, z], 0.119, 0x9b846b)
    }
    for (let h of [0.41, 0.79]) {
      f.tube([side * 2.74, h, 1.3], [side * 2.74, h, 7.47], 0.047, aluminum)
    }
    for (let z of [1.3, 2.84, 4.38, 5.92, 7.46])
      f.tube([side * 2.74, -0.18, z], [side * 2.74, 0.82, z], 0.046, aluminum)
  }
  for (let i = 0; i < 8; i++) {
    f.part(0, 3.38, 0.478 + i * 1.045, 7.41, 0.345, 0.181, 0xaa9476, 'cedar')
    if (i % 2) f.light(0, 3.14, 0.478 + i * 1.045, 0.85)
  }
  for (let [x, z] of [
    [-69, -206],
    [-76, -201],
    [-49, -210],
    [-53, -205],
  ])
    deciduous(x, terrain(x, z), z, 11)
}
export function districts() {
  layer('out')
  courtyard()
  cornerstone()
  discovery()
  dining()
  alumni()
}
