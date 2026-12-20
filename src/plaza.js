// The west Convocation Mall fountain and the public roof seating use the
// same loose café furniture. This deck shares world coordinates and daylight
// with the exterior, while having its own walk grid above the lower court.
import { PI, TAU, box, beam, cyl, sign, spot, stone, metal, polygon } from './kit.js'
import { block } from './space.js'
import { benches } from './garden.js'

const steel = 0x3b4245,
  slate = 0x323437,
  pale = 0xd6d0c7,
  top = -1.796
const deckObstacles = [],
  deckSeats = []
function obstruction(...args) {
  deckObstacles.push(args)
}
function sit(x, y, z, angle, deck) {
  if (deck) deckSeats.push({ x, y: y + 1.178, z, angle, public: true, desk: true })
  else benches.push({ x, y: y + 1.178, z, angle, outdoor: true, desk: true })
}
function cafeSet(x, y, z, r, angle, n = 4, deck = false) {
  const fixed = deck ? obstruction : block
  const a = y + 2.471,
    edge = y + 2.093
  const colour = 0xb51931
  cyl(x, y + 0.047, z, 0.279, 0.299, 0.08, slate, 'plain', 16)
  cyl(x, y + 1.211, z, 0.026, 0.028, 2.398, 0x9c9589)
  cyl(x, y + 0.69, z, 0.056, 0.069, 0.171, steel)
  cyl(x, y + 0.753, z, 0.673, 0.68, 0.051, 0x4d4c47, 'plain', 28)
  cyl(x, y + 0.406, z, 0.069, 0.105, 0.66, steel, 'plain', 10)
  fixed(x, y + 0.498, z, 1.223, 1.028, 1.241)
  cyl(x, (a + edge) * 0.5, z, 0.12, r, a - edge, colour, 'plain', 8, angle)
  cyl(x, edge - 0.014, z, r, r - 0.008, 0.044, 0x89132a, 'plain', 8, angle)
  cyl(x, a + 0.055, z, 0.043, 0.276, 0.108, 0xca1c35, 'plain', 8, angle)
  cyl(x, a + 0.157, z, 0.032, 0.04, 0.114, steel)
  for (let k = 0; k < 8; k++) {
    const b = angle + (TAU * k) / 8,
      dx = Math.sin(b),
      dz = Math.cos(b)
    beam([x, y + 2.444, z], [x + dx * r, edge - 0.014, z + dz * r], 0.016, 0xded9ce)
    beam([x, y + 1.818, z], [x + dx * r * 0.5, edge + 0.159, z + dz * r * 0.5], 0.012, 0xc1b9af)
    beam(
      [x + 0.158 * dx, a - 0.009, z + 0.158 * dz],
      [x + dx * r, edge + 0.006, z + dz * r],
      0.009,
      0xe05462,
    )
  }
  for (let i = 0; i < n; i++) {
    const b = angle + (TAU * i) / n,
      c = Math.cos(b),
      s = Math.sin(b)
    const u = x + 0.881 * s,
      v = z + 0.881 * c
    const part = (l, h, d, w, t, g, k) =>
      box(u + l * c + d * s, y + h, v - l * s + d * c, w, t, g, k, 'plain', b)
    part(0, 0.454, 0, 0.468, 0.066, 0.422, slate)
    part(0, 0.742, 0.214, 0.471, 0.349, 0.041, steel)
    for (let k = -3; k <= 3; k++) part(k * 0.056, 0.751, 0.238, 0.042, 0.291, 0.013, 0x161e21)
    for (let side of [-1, 1]) {
      for (let t of [-1, 1]) {
        const p = side * 0.184,
          h = t * 0.176
        beam(
          [u + p * c + h * s, y + 0.423, v - p * s + h * c],
          [u + (p * c + h * s) * 1.128, y + 0.021, v + (-p * s + h * c) * 1.128],
          0.014,
          metal,
        )
      }
      part(side * 0.218, 0.576, 0.191, 0.033, 0.314, 0.034, metal)
    }
    fixed(u, y + 0.457, v, 0.468, 0.914, 0.46, b)
    sit(u, y, v, b, deck)
    spot(u, y, v, 0.952, 0.78, b)
  }
  spot(x, y, z, 2.181, 2.181)
}
function rail(a, b) {
  const [x, z] = a,
    [u, v] = b,
    angle = Math.atan2(z - v, u - x)
  const len = Math.hypot(u - x, v - z),
    count = Math.ceil(len / 1.444)
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count,
      px = x + (u - x) * t,
      pz = z + (v - z) * t
    box(px, top + 0.573, pz, len / count - 0.012, 1.115, 0.037, 0x8ba3b3, 'clearRail', angle)
    box(
      x + ((u - x) * i) / count,
      top + 0.598,
      z + ((v - z) * i) / count,
      0.018,
      1.149,
      0.023,
      0x82969c,
      'plain',
      angle,
    )
  }
  box((x + u) / 2, top + 0.073, (z + v) / 2, len, 0.146, 0.119, 0x999386, 'plain', angle)
  box((x + u) / 2, top + 1.166, (z + v) / 2, len, 0.044, 0.049, steel, 'plain', angle)
  obstruction((x + u) / 2, top + 0.62, (z + v) / 2, len, 1.21, 0.137, angle)
}
export function roofTerrace(roof) {
  const [outline] = roof.halls[0]
  polygon(roof.halls[0], top, 0xe2ded2, 'deckTile', 0.135)
  for (let i = 0; i < outline.length; i++) rail(outline[i], outline[(i + 1) % outline.length])
  const [cx, cz] = [-278.25, -0.311]
  for (let i = 0; i < 48; i++) {
    const a = (TAU * i) / 48,
      x = cx + 5.432 * Math.sin(a),
      z = cz + 5.432 * Math.cos(a)
    box(x, top + 0.024, z, 0.73, 0.127, 0.363, 0x746856, 'stone', a)
    box(x, top + 0.098, z, 0.717, 0.039, 0.163, 0xa39687, 'plain', a)
    obstruction(x, top + 0.28, z, 0.769, 1.02, 0.27, a)
  }
  const benchX = -282.813,
    benchZ = 7.661
  // The long bench has a slatted back and a pair of concrete end cheeks.
  for (let s of [-1, 1]) {
    const x = benchX + 3.765 * s
    box(x, top + 0.537, benchZ, 0.287, 1.097, 0.962, stone, 'stone')
    box(x, top + 0.251, benchZ + 0.721, 0.289, 0.522, 0.495, stone, 'stone')
  }
  for (let i = 0; i < 8; i++) {
    box(
      benchX,
      top + 0.462 + i * 0.093,
      benchZ + 0.51 - i * 0.029,
      7.379,
      0.088,
      0.126,
      i % 3 ? 0xb48150 : 0xcd9157,
      'cedar',
    )
    box(benchX, top + 0.456, benchZ + 0.638 + i * 0.089, 7.382, 0.094, 0.081, 0xc59762, 'cedar')
  }
  for (let i = -3; i <= 3; i++) {
    box(benchX + 1.092 * i, top + 0.228, benchZ + 0.724, 0.07, 0.446, 0.99, steel)
    sit(benchX + i * 0.984, top, benchZ + 0.973, PI, true)
  }
  obstruction(benchX, top + 0.397, benchZ + 0.691, 7.793, 1.142, 1.315)
  for (let [x, z, a] of [
    [-274.996, 10.101, 0.32],
    [-271.384, 10.073, 0.712],
    [-272.622, 14.697, -0.65],
    [-268.632, 14.577, 0.094],
  ]) {
    cafeSet(x, top, z, 1.453, a, 4, true)
  }
  // At the north edge a low service volume rises above the balustrade.
  box(-279.138, top + 1.291, -15.48, 18.213, 2.583, 3.423, 0xc7baa5, 'stone')
  box(-279.138, top + 2.621, -15.48, 18.422, 0.184, 3.645, 0xaba699)
  obstruction(-279.138, top + 1.327, -15.48, 18.421, 2.693, 3.634)
  for (let i = 0; i < 29; i++)
    box(-287.872 + i * 0.626, top + 1.213, -13.741, 0.017, 2.227, 0.034, 0x796959, 'plain')
  for (let s of [-1, 1]) {
    box(-278.694 + s * 6.435, top + 1.181, -13.652, 2.352, 1.902, 0.133, 0x646360, 'plain')
    for (let j = 0; j < 16; j++)
      box(
        -278.694 + s * 6.435,
        top + 0.346 + j * 0.109,
        -13.567,
        2.347,
        0.052,
        0.108,
        0x9d9a90,
        'plain',
        0,
        0.327,
      )
  }
  for (let i = -3; i <= 3; i++) {
    const x = -278.787 + i * 1.132
    box(x, top + 0.572, -13.516, 0.184, 1.179, 0.174, steel)
    box(x, top + 1.101, -13.412, 0.145, 0.106, 0.083, 0xffebc4, 'lit')
  }
  const u = -278.617
  box(u, top + 1.191, -13.48, 2.428, 2.377, 0.569, 0x6a6660, 'plain')
  for (let s of [-1, 1]) box(u + 0.473 * s, top + 1.128, -13.182, 0.924, 2.211, 0.032, 0xa3a3a0, 'plain')
  box(u, top + 2.354, -13.139, 2.16, 0.359, 0.137, 0x353435, 'plain')
  sign('Rotunda    /    3000', u, top + 2.356, -13.061, 2.092, 0.347, 0, '#2a3339')
  obstruction(u, top + 1.2, -13.384, 2.457, 2.393, 0.874)
  for (let s of [-1, 1])
    for (let z of [-10.717, -2.96, 6.7, 15.158]) {
      const x = cx + s * 11.216
      box(x, top + 0.487, z, 0.174, 0.954, 0.154, 0x434241, 'plain')
      box(x, top + 0.879, z, 0.168, 0.058, 0.161, 0xffeec3, 'lit')
      obstruction(x, top + 0.49, z, 0.179, 0.955, 0.159)
    }
}

export function activateTerrace(seats) {
  for (const obstacle of deckObstacles) block(...obstacle)
  seats.push(...deckSeats)
}

export function westPlaza() {
  for (let [x, z, a] of [
    [-236.274, -8.386, 0.31],
    [-231.118, -7.472, -0.63],
    [-234.826, 7.743, -0.231],
    [-231.291, 9.363, 0.608],
  ]) {
    cafeSet(x, -6, z, 1.394, a)
  }
  for (let [x, z, a] of [
    [-118.286, -4.662, 0.48],
    [-115.231, -2.674, -0.28],
    [-116.05, 0.426, 0.619],
    [-118.228, 2.369, -0.832],
    [-102.049, -1.478, 0.37],
    [-101.784, 2.454, -0.127],
  ])
    cafeSet(x, -6, z, 1.282, a)
}
