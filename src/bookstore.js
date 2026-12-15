import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { PI, shape, spot, box, beam, blob, cyl, sign, rand, pick, tint, metal, polygon } from './kit.js'
import { outfits } from './student.js'
import { block } from './space.js'

// The bookstore, Spirit Shop, and showcase occupy different floors of
// Maggie Benston Centre. The display fixtures are illustrative.
const cotton = [0xb90c2f, 0x2f3040, 0x1e344e, 0xeae7df, 0x656667, 0x9e1127, 0x181e29]
const red = 0xbd1032,
  ink = 0x242329,
  silver = 0x9a9894,
  white = 0xeee9df,
  wood = 0xc39460
const soft = new RoundedBoxGeometry(1, 1, 1, 1, 0.15)
function sweatshirt() {
  const f = new T.Shape()
  f.moveTo(-0.098, 0.319)
  f.quadraticCurveTo(0, 0.224, 0.098, 0.319)
  f.lineTo(0.222, 0.277)
  f.lineTo(0.371, -0.19)
  f.lineTo(0.284, -0.213)
  f.lineTo(0.187, 0.086)
  f.lineTo(0.205, -0.314)
  f.lineTo(-0.205, -0.314)
  f.lineTo(-0.187, 0.086)
  f.lineTo(-0.284, -0.213)
  f.lineTo(-0.371, -0.19)
  f.lineTo(-0.222, 0.277)
  f.closePath()
  const g = new T.ExtrudeGeometry(f, {
    depth: 0.047,
    bevelSize: 0.013,
    bevelThickness: 0.021,
    bevelSegments: 2,
    curveSegments: 5,
  })
  g.translate(0, 0, -0.0235)
  return g
}
const garment = sweatshirt()
function hanging(F, u, v, h, a, colour, print = true) {
  const [x, z] = F.point(u, v)
  shape(garment, x, h, z, 1, 1, 1, colour, 'fabric', a)
  const c = Math.cos(a),
    s = Math.sin(a)
  const pt = (u, y, v) => [x + c * u + s * v, h + y, z + c * v - s * u]
  box(...pt(0, -0.293, 0), 0.412, 0.053, 0.094, tint(colour, 0.71), 'fabric', a)
  for (let q of [-1, 1]) {
    beam(pt(q * 0.209, 0.27, 0), pt(0, 0.36, 0), 0.012, wood, 'oak')
    beam(pt(q * 0.051, 0.252, 0.056), pt(q * 0.036, 0.14, 0.056), 0.003, white, 'inside', 0.004, 4)
  }
  beam(pt(0, 0.355, 0), pt(0, 0.435, 0), 0.007, silver, 'inside')
  blob(...pt(0, 0.297, -0.039), 0.114, 0.064, 0.074, colour, 'fabric', 1, a, 0.312)
  if (print) {
    shape(soft, ...pt(0, -0.117, 0.043), 0.25, 0.14, 0.029, tint(colour, 0.874), 'fabric', a)
    sign(
      'SFU',
      ...pt(0, 0.066, 0.051),
      0.217,
      0.113,
      a,
      null,
      colour === 0xeae7df ? '#a41530' : '#f1eee9',
      'bold',
      false,
    )
  }
}
function rack(coordinates, x, z, yaw, n = 8, palette = cotton) {
  const F = coordinates(x, z, yaw),
    { part } = F
  const w = n * 0.119 + 0.384
  part(0, 0.097, 0, w, 0.093, 0.752, ink, 'inside', 0, true)
  for (const s of [-1, 1]) {
    part(s * w * 0.451, 0.817, 0, 0.031, 1.457, 0.035, silver)
    for (const j of [-1, 1]) part(s * w * 0.42, 0.05, j * 0.341, 0.045, 0.093, 0.05, ink)
  }
  part(0, 1.556, 0, w, 0.036, 0.046, silver)
  block(x, 0.925, z, w - 0.12, 1.18, 0.59, yaw)
  for (let i = 0; i < n; i++) {
    const a = yaw + ((i >= n / 2 ? 1 : -1) * PI) / 2
    hanging(
      F,
      (i + 0.5 - n / 2) * 0.13,
      0,
      1.134,
      a,
      palette[Math.floor(i / 3) % palette.length],
      i === 0 || i === n - 1,
    )
  }
  spot(x, 0, z, w + 0.49, 1.283, yaw)
}
function featureWall(coordinates, x, z, a, name, offset = 0) {
  const F = coordinates(x, z, a),
    { part, label } = F
  part(0, 1.356, 0, 3.719, 2.613, 0.124, 0x935236, 'oak', 0, true)
  for (let i = 0; i < 20; i++) part(0, 0.53 + i * 0.107, 0.067, 3.659, 0.012, 0.022, 0x65422a)
  part(0, 1.989, 0.225, 3.605, 0.063, 0.383, ink)
  part(0, 1.94, 0.385, 3.524, 0.031, 0.037, 0xfff5d1, 'lit')
  part(0, 0.347, 0.294, 3.644, 0.667, 0.48, ink, 'inside', 0, true)
  part(0, 0.662, 0.302, 3.681, 0.069, 0.546, wood, 'oak')
  for (let i = -1; i <= 1; i++) {
    const col = cotton[(i + 1 + offset) % cotton.length]
    part(i * 1.148, 1.77, 0.167, 0.035, 0.045, 0.294, silver)
    hanging(F, i * 1.148, 0.281, 1.34, a, col)
    for (let j = 0; j < 4; j++) {
      const [x, z] = F.point(i * 1.148, 0.283 + j * 0.009)
      shape(soft, x, 0.729 + j * 0.068, z, 0.493, 0.069, 0.334, col, 'fabric', a + rand(-0.041, 0.041))
    }
  }
  part(0, 2.368, 0.103, 3.404, 0.484, 0.101, 0xb20d2d)
  label(name, 0, 2.366, 0.168, 3.389, 0.441, '#ad0e2a', '#fff')
}
function displayTable(coordinates, x, z, a = 0, palette = cotton, books = false) {
  const { part, point } = coordinates(x, z, a)
  part(0, 0.887, 0, 2.396, 0.071, 0.991, wood, 'oak', 0, true)
  part(0, 0.255, 0, 2.213, 0.047, 0.899, wood, 'oak')
  part(0, 1.304, 0, 1.573, 0.047, 0.423, wood, 'oak')
  for (let s of [-1, 1]) {
    part(0.642 * s, 1.102, 0, 0.032, 0.36, 0.377, ink)
    for (let q of [-1, 1]) part(1.057 * s, 0.438, 0.415 * q, 0.061, 0.85, 0.064, ink)
  }
  for (let i = -2; i <= 2; i++)
    for (let j of [-1, 1]) {
      const [u, v] = point(i * 0.438, j * 0.257)
      const colour = palette[(i + 2 + (j === -1 ? 2 : 0)) % palette.length]
      for (let k = 0, n = 2 + ((i + 3 * j + 6) % 3); k < n; k++) {
        const rot = a + rand(-0.038, 0.038)
        if (books) {
          box(u, 0.951 + 0.066 * k, v, 0.31, 0.064, 0.393, colour, 'inside', rot)
          box(u, 0.95 + 0.066 * k, v, 0.303, 0.046, 0.395, white, 'inside', rot)
        } else shape(soft, u, 0.958 + 0.069 * k, v, 0.392, 0.073, 0.311, colour, 'fabric', rot)
      }
    }
  for (let i = -3; i <= 3; i++) {
    const [u, v] = point(i * 0.195, 0)
    const col = palette[(3 + i) % palette.length]
    cyl(u, 1.449, v, 0.043, 0.044, 0.236, col, 'inside')
    cyl(u, 1.586, v, 0.028, 0.042, 0.043, silver, 'inside')
    cyl(u, 1.618, v, 0.031, 0.031, 0.034, ink, 'inside')
  }
  spot(x, 0, z, 3.09, 1.719, a)
}
function till(coordinates, x, z, yaw, title = 'CHECKOUT') {
  const { part, label } = coordinates(x, z, yaw)
  part(0, 0.468, 0, 3.123, 0.935, 0.791, ink, 'inside', 0, true)
  for (let k = -16; k <= 16; k++) part(k * 0.093, 0.512, 0.402, 0.082, 0.789, 0.045, wood, 'oak')
  part(0, 0.948, 0, 3.258, 0.092, 0.884, 0x343436)
  for (const u of [-0.87, 0.927]) {
    part(u, 1.039, 0, 0.37, 0.074, 0.342, ink)
    part(u, 1.148, 0, 0.079, 0.264, 0.077, metal)
    part(u, 1.295, 0, 0.462, 0.274, 0.069, ink, 'inside', 0, false, 0.241)
    part(u, 1.295, 0.053, 0.426, 0.231, 0.023, 0xffffff, 'display', 0, false, 0.241)
    part(u + 0.27, 1.054, 0.237, 0.122, 0.078, 0.184, ink, 'inside', 0, false, 0.253)
    part(u + 0.271, 1.084, 0.258, 0.096, 0.034, 0.112, silver, 'inside', 0, false, 0.253)
    part(u, 2.849, 0, 0.012, 0.6, 0.012, ink)
  }
  part(0, 2.508, 0, 2.22, 0.363, 0.094, ink)
  label(title, 0, 2.51, 0.051, 2.138, 0.318, '#242933', '#fff')
  label('SFU', 0, 0.586, 0.446, 0.655, 0.383, '#af1031', '#fff')
}
function lower(coordinates, bookcase) {
  const subjects = [
    'SCIENCE',
    'ENGINEERING',
    'MATHEMATICS',
    'BUSINESS',
    'ARTS & SOCIAL SCIENCES',
    'EDUCATION',
  ]
  for (let j = 0; j < 6; j++) {
    const z = 46.88 + j * 2.238
    for (let k = 0; k < 6; k++) {
      const x = -232.555 + 2.56 * k + (k > 2 ? 1.038 : 0)
      bookcase(coordinates(x, z, 0), 2.51, true)
    }
    const x = -217.361
    box(x, 1.507, z, 0.041, 0.403, 0.724, red, 'inside')
    sign(subjects[j], x + 0.024, 1.511, z, 0.712, 0.238, PI / 2, '#a31831', '#fff')
  }
  for (let i = 0; i < 4; i++) {
    bookcase(coordinates(-212.297 + i * 2.51, 47.911, 0), 2.418, true)
    bookcase(coordinates(-212.297 + i * 2.51, 57.829, 0), 2.418, true)
  }
  till(coordinates, -203.915, 45.318, 0, 'COURSE MATERIALS')
  displayTable(coordinates, -209.588, 50.088, 0, [0x97233b, 0x345776, 0x327069, 0xe4ae51], true)
  const F = coordinates(-234.492, 52.449, PI / 2)
  F.part(0, 2.381, 0.19, 6.197, 0.612, 0.22, red)
  F.label('SFU    /    TEXTBOOKS', 0, 2.383, 0.319, 5.998, 0.538, '#ac1131', '#fff')
  for (let i of [-1, 1]) F.part(i * 2.79, 2.9, 0.204, 0.026, 0.521, 0.026, ink)
}
function main(coordinates, bookcase) {
  // Maintain the through aisle from the curved south-east edge to the
  // stairs, and a second aisle to the north display wall.
  for (let j = 0; j < 4; j++) {
    featureWall(
      coordinates,
      -219.312 + 3.986 * j,
      27.543,
      0,
      ['SIMON FRASER', 'CAMPUS COLLECTION', 'SFU', 'BURNABY'][j],
      j,
    )
  }
  for (let i = 0; i < 3; i++) {
    featureWall(
      coordinates,
      -221.099,
      30.133 + i * 5.314,
      PI / 2,
      ['HOODIES', 'CREWNECKS', 'T-SHIRTS'][i],
      i + 3,
    )
    rack(coordinates, -218.751, 31.691 + i * 3.422, 0, 9)
    rack(coordinates, -211.586, 31.33 + i * 3.735, 0, 10, [cotton[4], red, 0x303144])
    rack(coordinates, -209.325, 31.876 + i * 3.735, PI / 2, 9, [cotton[3], red, cotton[2]])
  }
  for (let j = 0; j < 2; j++) displayTable(coordinates, -215.199, 31.614 + j * 5.576)
  displayTable(coordinates, -216.119, 40.659, 0, outfits.hoodie)
  featureWall(coordinates, -214.648, 43.383, PI, 'SPIRIT SHOP', 2)
  for (let j = 0; j < 2; j++) {
    bookcase(coordinates(-222.88 + j * 2.48, 48.416, 0), 2.329, true)
    bookcase(coordinates(-222.88 + j * 2.48, 51.707, 0), 2.329, true)
    rack(coordinates, -207.685 + 2.471 * j, 42.726, 0, 9)
  }
  displayTable(coordinates, -209.175, 47.613)
  rack(coordinates, -204.116, 47.824, 0)
  featureWall(coordinates, -210.327, 54.024, PI, 'SFU   /   1965', 1)
  featureWall(coordinates, -199.122, 41.629, 0, 'SPIRIT SHOP')
  till(coordinates, -200.945, 48.66, PI)
  for (let i = -1; i <= 1; i++) rack(coordinates, -210.105 + 2.593 * i, 51.318, PI / 2, 10)
  const F = coordinates(-214.712, 46.189, 0)
  F.part(0, 2.186, 0, 3.876, 0.684, 0.14, red)
  F.label('SFU   /   BOOKSTORE', 0, 2.176, 0.084, 3.841, 0.582, '#ba1032', '#fff')
}
function showcase(coordinates) {
  featureWall(coordinates, -185.351, 17.021, 0, 'SFU SPIRIT SHOP')
  featureWall(coordinates, -187.647, 20.878, PI / 2, 'SIMON FRASER', 3)
  featureWall(coordinates, -187.647, 25.504, PI / 2, 'BURNABY', 1)
  displayTable(coordinates, -185.903, 21.953, PI / 2, [red, ink, white])
  rack(coordinates, -184.086, 24.163, PI / 2, 12)
  rack(coordinates, -184.189, 19.588, PI / 2, 9, [red, white, ink])
  till(coordinates, -186.804, 27.426, PI / 2, 'SHOWCASE')
}
export function bookstore(zone, area, coordinates, bookcase) {
  if (area.type !== 'Bookstore' && !(zone.key === 'MBC-03' && area.id === '3900')) return false
  // Warm maple flooring within the surveyed retail boundary.
  polygon(area.p, 0.012, 0xb89069, 'parquet')
  if (area.id === '2100') main(coordinates, bookcase)
  else if (area.id === '3900') showcase(coordinates)
  else lower(coordinates, bookcase)
  return true
}
