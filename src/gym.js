import { box, beam, PI } from './kit.js'
import { block } from './space.js'
import { addLight } from './illumination.js'
import { courtImage, surface } from './athletic-surfaces.js'

const white = 0xf0ede5,
  dark = 0x262b30,
  red = 0xac2034,
  steel = 0x666b71,
  wood = 0xbd8c5a
const wFloor = { x: -490.82, z: 46.42, w: 39.06, d: 31.37 }
export const venues = {
  'West Gym': { ...wFloor, west: true, pitches: [[0, 0, PI / 2, 28.65, 15.24]] },
  'East Gym': { x: -393.96, z: 38.96, w: 25.52, d: 32.463, pitches: [[0, 0, 0, 28, 15]] },
  'Central Gym': {
    x: -433.41,
    z: 38.64,
    w: 39.99,
    d: 32.34,
    pitches: [
      [-13.196, 0, 0, 27.33, 12.18],
      [0, 0, 0, 27.33, 12.18],
      [13.196, 0, 0, 27.33, 12.18],
    ],
  },
}
function hoop(F, s, len, base, ceiling) {
  const { part, point } = F,
    v = s * (len * 0.5 - 1.211)
  const h = base + 3.05
  part(0, h + 0.402, v, 1.806, 1.062, 0.047, 0xb6c0c4, 'frosted')
  for (let q of [-1, 1]) {
    part(q * 0.903, h + 0.399, v, 0.061, 1.093, 0.102, white)
    part(0, h + 0.398 + q * 0.523, v, 1.86, 0.055, 0.099, white)
    part(0.299 * q, h + 0.216, v - 0.04 * s, 0.041, 0.459, 0.032, 0x982033)
    part(0, h + 0.231 + 0.228 * q, v - 0.04 * s, 0.633, 0.042, 0.032, 0x982033)
    const [u, w] = point(q * 0.679, v + 0.118 * s),
      [a, b] = point(0, v + 0.842 * s)
    beam([u, h + 0.744, w], [a, h + 1.782, b], 0.052, dark, 'inside')
    beam([u, h + 0.171, w], [a, h + 1.782, b], 0.052, dark, 'inside')
    const [ex, ez] = point(q * 1.236, v + s * 1.445)
    beam([a, h + 1.289, b], [ex, ceiling - 0.24, ez], 0.049, steel, 'inside')
  }
  const fan = ceiling - h - 1.44
  part(0, h + 1.42 + fan * 0.5, v + s * 0.842, 0.144, fan, 0.176, dark)
  part(0, h + 0.269, v + s * 0.164, 0.579, 0.821, 0.232, dark)
  part(0, h - 0.052, v - s * 0.148, 0.17, 0.097, 0.295, 0xa33d1f)
  const [x, z] = point(0, v - s * 0.378)
  const circle = (t, y, r) => [x + Math.sin(t) * r, y, z + Math.cos(t) * r]
  for (let i = 0; i < 24; i++) {
    const a = (PI * i) / 12
    beam(circle(a, h, 0.229), circle(a + PI / 12, h, 0.229), 0.0117, 0xd94b1d, 'inside')
    if (i % 2) continue
    for (let j = 0; j < 4; j++) {
      const u = a + ((j % 2) * PI) / 12,
        r = j === 0 ? 0.218 : j === 1 ? 0.164 : j === 2 ? 0.123 : 0.142
      const r2 = j === 0 ? 0.164 : j === 1 ? 0.123 : j === 2 ? 0.142 : 0.135
      for (let delta of [-1, 1])
        beam(
          circle(u, h - j * 0.104 - 0.012, r),
          circle(u + (delta * PI) / 12, h - (j + 1) * 0.104 - 0.012, r2),
          0.0062,
          white,
          'inside',
          0.0062,
          4,
        )
    }
  }
}
export function glazing(F, width, base, h, posts = 10, braces = false) {
  const { part, point } = F
  part(0, base + h / 2, 0, width, h, 0.071, 0xf0e5c8, 'blocks')
  for (let i = 0; i <= posts; i++) {
    const x = width * (i / posts - 0.5)
    part(x, base + h / 2, 0.072, 0.126, h + 0.036, 0.149, steel)
    if (i % 2 === 0) part(x, base + h / 2, 0.143, 0.267, h + 0.013, 0.312, 0xaaa393, 'cast')
    if (braces && i < posts) {
      const [u, v] = point(x, 0.233),
        [a, b] = point(x + width / posts, 0.233)
      beam([u, base + (i % 2 ? h : 0), v], [a, base + (i % 2 ? 0 : h), b], 0.053, steel, 'inside')
    }
  }
  for (let i = 0; i <= 3; i++) part(0, base + (i * h) / 3, 0.069, width, 0.059, 0.107, frameColour(i))
  function frameColour(i) {
    return i === 1 ? 0x767267 : steel
  }
}
export function truss(F, width, z, y, size, wooden) {
  const { part, point } = F,
    c = wooden ? wood : steel
  for (let h of [y, y + size]) part(0, h, z, width, 0.138, 0.263, c, wooden ? 'oak' : 'inside')
  const n = Math.ceil(width / 2.118)
  for (let j = 0; j < n; j++) {
    let [x, t] = point(width * (j / n - 0.5), z),
      [u, v] = point(width * ((j + 1) / n - 0.5), z)
    beam(
      [x, y + size * (j % 2), t],
      [u, y + size * (1 - (j % 2)), v],
      0.084,
      c,
      wooden ? 'oak' : 'inside',
      0.084,
      4,
    )
  }
}
function press(F, base, ceiling) {
  const { part, label } = F
  part(0, base + 5.476, 0, 6.689, 3.236, 0.486, 0x151824)
  label('SIMON FRASER', 0, base + 6.536, 0.251, 6.48, 0.87, '#a2142c')
  for (let q of [-1, 1]) {
    label(q < 0 ? 'SFU' : 'GUEST', q * 2.245, base + 5.629, 0.252, 1.895, 0.541, '#141824')
    label('00', q * 2.245, base + 4.714, 0.255, 1.718, 0.973, '#141824', '#ff733d')
    part(q * 2.143, (ceiling + base + 7.031) * 0.5, 0, 0.046, ceiling - base - 6.873, 0.045, steel)
  }
  label('20:00', 0, base + 5.297, 0.254, 2.546, 1.05, '#141824', '#ffd188')
}
// The upper concourse is a separate walkable floor in the survey.
// Reuse the court beneath it, with the end entry open at floor level.
function westGym(coordinates, base, ceiling, upper) {
  const { x, z } = wFloor
  for (let s of [-1, 1]) {
    const a = s > 0 ? PI : 0
    const { part, label } = coordinates(x, z + s * 15.836, a)
    part(0, base + 2.06, 0, 39.31, 4.16, 0.272, 0xdad6ce, 'plaster', 0, !upper)
    part(0, base + 3.987, 0.914, 39.441, 0.818, 2.083, 0xb5b6b1, 'cast')
    for (let i = -8; i <= 8; i++) {
      if (Math.abs(i) > 5 || s < 0) {
        part(2.254 * i, base + 2.046, 0.159, 2.221, 2.479, 0.041, 0x76a3ac, 'frosted')
        part(2.254 * i + 1.116, base + 2.046, 0.215, 0.067, 2.488, 0.093, dark)
        part(2.254 * i, base + 2.446, 0.245, 2.243, 0.056, 0.074, steel)
      }
      part(2.254 * i, base + 3.412, 0.343, 2.248, 0.117, 0.638, 0x7a7874, 'cast')
    }
    if (s > 0) glazing(coordinates(x, z + s * 15.725, a), 39.13, base + 4.94, 5.295, 12)
    else {
      // North side opens onto the entrance concourse.
      if (!upper) part(0, base + 5.851, -0.364, 39.666, 3.195, 0.223, 0x8e9da5, 'frosted')
      part(0, base + 9.787, -0.286, 39.861, 1.292, 0.572, 0xd1c6b6, 'cast')
      for (let i = -6; i <= 6; i++) part(3.121 * i, base + 6.961, -0.329, 0.134, 5.807, 0.273, steel)
    }
    for (let j of [-1, 0, 1]) {
      // Folded bleachers leave both long sides of the floor clear.
      part(j * 10.445, base + 0.455, 0.451, 9.736, 0.918, 0.62, 0x4c5254, 'inside', 0, !upper)
      for (let k = 0; k < 6; k++)
        part(j * 10.445, base + 0.157 * k + 0.111, 0.757, 9.742, 0.083, 0.069, 0x2e3034)
    }
    for (let i = -12; i <= 12; i++) part(i * 1.529, base + 4.911, 1.899, 0.048, 1.136, 0.062, steel)
    part(0, base + 5.474, 1.912, 37.039, 0.057, 0.076, steel)
    label(
      'S I M O N   F R A S E R   U N I V E R S I T Y',
      0,
      base + 3.968,
      1.969,
      14.83,
      0.531,
      '#a71833',
    )
    const side = coordinates(x + s * 19.419, z, -PI * 0.5 * s)
    if (s < 0) side.part(0, base + 2.199, 0, 31.687, 4.41, 0.317, white, 'plaster', 0, !upper)
    else {
      side.part(-10.445, base + 2.199, 0, 10.89, 4.41, 0.317, white, 'plaster', 0, !upper)
      side.part(10.445, base + 2.199, 0, 10.89, 4.41, 0.317, white, 'plaster', 0, !upper)
      side.part(0, base + 3.575, 0, 10.43, 1.69, 0.317, white, 'plaster')
      side.label('WEST GYM', 0, base + 3.31, 0.179, 3.167, 0.42, '#9a1931')
    }
    for (let q of [-1, 1]) side.part(q * 6.767, base + 1.068, 0.252, 2.43, 2.136, 0.142, 0xad7e57, 'oak')
    side.part(0, base + 4.176, 1.123, 31.78, 0.458, 2.397, 0xd2cfc5, 'cast')
    glazing(side, 31.82, base + 5.532, 4.611, 13)
    if (s < 0) press(coordinates(x - 18.931, z, PI / 2), base, ceiling)
  }
}
export function gymFloor(name, coordinates, base = 0, upper = false) {
  const { x, z, w, d, pitches, west } = venues[name],
    middle = name === 'Central Gym',
    high = base + 10.45
  const F = coordinates(x, z, 0)
  // One sheet of varnished maple for all three central courts.
  surface(x, base + 0.012, z, w, d, courtImage(w, d, pitches, west))
  for (let [u, v, a, len] of pitches) {
    for (let s of [-1, 1]) hoop(coordinates(x + u, z + v, a), s, len, base, high)
  }
  const depth = d - 1.68
  for (let i = -4; i <= 4; i++) {
    truss(F, w, (i * depth) / 8, high - 1.281, 1.034, true)
    if (i === 4) continue
    for (let j = -2; j <= 2; j++) {
      const left = x + j * 0.18 * w,
        b = z + ((i + 0.5) * depth) / 8
      box(left, high - 1.276, b, w * 0.131, 0.142, 0.49, steel, 'inside')
      box(left, high - 1.364, b, w * 0.128, 0.09, 0.462, 0xfff3cf, 'lit')
      addLight(left, b, 6.26, 5.195, 0.792)
    }
  }
  for (let i = -10; i <= 10; i++) F.part((i * w) / 21, high - 0.138, 0, 0.109, 0.296, d, 0x956340, 'oak')
  F.part(0, high + 0.041, 0, w, 0.094, d, 0x62584b, 'inside')
  if (west) westGym(coordinates, base, high, upper)
  else {
    glazing(coordinates(x, z + d * 0.5 - 0.28, PI), w - 0.53, 2.817, 6.992, middle ? 16 : 10, true)
    F.part(0, 1.366, d * 0.5 - 0.28, w, 2.736, 0.257, 0xe2dbce, 'cast', 0, true)
    for (let j = 0; j < 10; j++) {
      const pos = ((j - 4.5) * w) / 10
      F.part(
        pos,
        1.186,
        d * 0.5 - 0.446,
        w / 10 - 0.17,
        2.416,
        0.27,
        j % 2 ? 0x8a162a : 0x253649,
        'fabric',
        0,
        true,
      )
      if (j % 2 === 0)
        F.label('SFU', pos, 1.314, d * 0.5 - 0.607, w / 10 - 0.41, 0.853, '#2a3949', '#ffffff', PI)
    }
    if (middle) {
      for (let i of [-1, 1]) {
        const u = x + i * 6.611
        box(u, 8.887, z, 0.134, 1.965, d - 0.25, 0xafa991, 'curtain')
        box(u, 7.905, z, 0.165, 0.121, d, steel, 'inside')
      }
      for (let j of [-1, 0, 1]) {
        const R = coordinates(x + j * 12.641, z - d * 0.5 + 0.317, 0)
        R.part(0, 2.122, 0, 11.997, 4.253, 0.378, 0xb57947, 'oak', 0, true)
        for (let k = 0; k < 15; k++) R.part(0, 0.31 * k + 0.116, 0.228, 11.99, 0.036, 0.092, 0x88532f)
      }
    } else {
      // Retracted wall seating at the east end.
      for (let i = -1; i <= 1; i++) {
        const R = coordinates(x + w * 0.5 - 0.29, z + i * 7.729, -PI / 2)
        R.part(0, 2.162, 0, 7.329, 4.295, 0.281, 0xc1925b, 'oak', 0, true)
        for (let j = 0; j <= 12; j++) R.part(0, j * 0.346 + 0.115, 0.179, 7.249, 0.048, 0.118, 0x6f4a33)
      }
      press(coordinates(x, z - d * 0.5 + 0.476, 0), 0.876, high)
    }
  }
}
