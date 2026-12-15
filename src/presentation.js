// Instructor consoles are modelled from the publicly posted lectern views.
import { PI, beam, cyl, spot } from './kit.js'
import { addLight } from './illumination.js'

const brown = 0x916342,
  ash = 0x242529,
  charcoal = 0x494d4d
const maple = 0xd4a667,
  paper = 0xf7ead4

export function consoleDesk(F, x, y, z, width, style) {
  // The instructor stands on the screen side, looking toward the students.
  const point = (u, v) => F.point(2 * x - u, 2 * z - v)
  const part = (u, h, v, w, t, d, c, m, a = 0, ...args) =>
    F.part(2 * x - u, h, 2 * z - v, w, t, d, c, m, PI + a, ...args)
  const accessible = style === 'C9002',
    blue = style === '3182',
    campus = blue || style === '3181' || style === 'K9500'
  const low = accessible ? 0.814 : campus ? 0.857 : 0.912
  const cabinet = campus ? (blue ? 0x48577b : 0x783142) : 0xc6975e
  const deck = campus ? cabinet : accessible ? 0xe7c691 : 0xe0b581
  const wood = accessible ? 0xe7c389 : maple
  const depth = accessible ? 0.725 : 0.817
  const half = width / 2,
    edge = depth / 2
  const body = (u, h, v, w, t, d, c, m = 'inside', collide = false, pitch = 0, a = 0) =>
    part(x + u, y + h, z + v, w, t, d, c, m, a, collide, pitch)
  const line = (u, h, v, s, t, d, r, c) => {
    const [x1, z1] = point(x + u, z + v),
      [x2, z2] = point(x + s, z + d)
    beam([x1, y + h, z1], [x2, y + t, z2], r, c, 'inside', r, 8)
  }
  const face = -edge + 0.028
  body(0, low, 0, width, 0.058, depth, deck, 'oak', true)
  body(0, low - 0.067, face, width - 0.022, 0.464, 0.066, wood, 'oak')
  body(0, low + 0.146, face, width - 0.014, 0.048, 0.082, brown, 'oak')
  if (!accessible) {
    body(0, low * 0.48, -0.074, width - 0.103, low * 0.925, depth - 0.228, 0x403632)
    body(0, low * 0.48, face - 0.04, width - 0.103, low * 0.87, 0.038, cabinet, 'oak')
    if (
      style === 'B9200' ||
      style === 'B9201' ||
      style === 'C9001' ||
      ['3520', '3260', '3210', '3220', '3510', '3250', '7618', '8100', '10041', '10081'].includes(style)
    ) {
      body(0, low * 0.472, face - 0.081, width - 0.064, low * 0.881, 0.042, ash)
      for (let i = 0; i < 15; i++)
        body(0, 0.084 + i * 0.0536, face - 0.108, width - 0.06, 0.029, 0.046, maple, 'oak')
    }
    if (['3520', '3260', '3210', '3220', '3510', '3250', '7618', '8100'].includes(style)) {
      body(
        0,
        0.49,
        face - 0.148,
        width * 0.353,
        0.81,
        0.045,
        ['7618', '8100'].includes(style) ? 0xd0ac7f : 0x858786,
      )
      for (const i of [-1, 1])
        body(i * width * 0.172, 0.483, face - 0.175, 0.019, 0.796, 0.019, 0x454647)
    }
    const size = (width - 0.12) / 4
    for (let i = 0; i < 4; i++) {
      const px = (i - 1.5) * size
      if (i !== 0) {
        body(px, low * 0.492, edge - 0.086, size - 0.016, low - 0.101, 0.042, cabinet, 'oak')
        body(px + size * 0.39, low - 0.115, edge - 0.042, 0.051, 0.03, 0.042, 0xdaad69)
      } else {
        for (let j = 0; j < 4; j++) {
          body(px, 0.12 + 0.139 * j, edge - 0.123, size - 0.101, 0.12, 0.204, ash)
          body(px + size * 0.316, 0.11 + 0.139 * j, edge - 0.017, 0.018, 0.016, 0.012, 0x9cfec4, 'lit')
        }
      }
      body(px + size * 0.5, low * 0.474, edge - 0.112, 0.033, low - 0.047, 0.215, wood, 'oak')
    }
  } else {
    for (const s of [-1, 1]) {
      body(s * (half - 0.233), low * 0.491, -0.026, 0.075, low - 0.012, 0.117, ash)
      body(s * (half - 0.233), 0.065, 0, 0.075, 0.073, depth - 0.037, ash)
    }
    body(-0.804, low + 0.007, 0, 0.02, 0.067, depth + 0.004, brown)
    body(0.797, low + 0.007, 0, 0.02, 0.067, depth + 0.004, brown)
  }
  for (const s of [-1, 1]) {
    if (!accessible) {
      body(s * (half - 0.047), low * 0.48, 0, 0.064, low - 0.028, depth - 0.041, ash)
      for (let i = 0; i < 14; i++)
        body(
          s * (half - 0.017),
          0.098 + (i * (low - 0.164)) / 13,
          0,
          0.051,
          0.039,
          depth - 0.041,
          wood,
          'oak',
        )
    }
    body(s * (half - 0.024), low + 0.104, -0.248, 0.049, 0.166, 0.222, wood, 'oak')
    const xx = s * half * 0.529
    body(xx, low + 0.087, face + 0.04, 0.344, 0.098, 0.018, paper)
    for (let i = 0; i < 4; i++) {
      body(xx - 0.128 + i * 0.084, low + 0.087, face + 0.053, 0.051, 0.072, 0.01, 0xcec5ad)
      for (let k = 0; k < 2; k++)
        body(xx - 0.137 + k * 0.018 + i * 0.084, low + 0.091, face + 0.061, 0.004, 0.014, 0.009, ash)
    }
  }
  const display = -half * 0.43
  body(display, low + 0.046, -0.113, 0.313, 0.021, 0.214, charcoal)
  body(display, low + 0.19, -0.152, 0.047, 0.289, 0.049, ash)
  body(display, low + 0.323, -0.091, 0.532, 0.329, 0.049, ash, 'inside', false, -0.163)
  body(display, low + 0.323, -0.062, 0.501, 0.284, 0.016, 0x426d95, 'lit', false, -0.163)
  body(display, low + 0.288, -0.044, 0.489, 0.011, 0.009, 0x5585ad, 'lit')
  body(display, low + 0.055, 0.141, 0.399, 0.022, 0.135, ash)
  for (let j = -5; j <= 5; j++)
    body(display + j * 0.0322, low + 0.068, 0.137, 0.026, 0.008, 0.112, charcoal)
  body(display + 0.276, low + 0.061, 0.133, 0.065, 0.039, 0.099, ash)
  line(-0.09, low + 0.024, -0.26, -0.079, low + 0.232, -0.204, 0.011, ash)
  line(-0.079, low + 0.232, -0.204, -0.113, low + 0.373, 0.016, 0.009, ash)
  line(-0.113, low + 0.373, 0.016, -0.123, low + 0.397, 0.048, 0.022, ash)
  body(0.193, low + 0.057, -0.142, 0.232, 0.052, 0.189, ash, 'inside', false, 0.156)
  body(0.193, low + 0.082, -0.142, 0.199, 0.018, 0.158, 0x5d8198, 'lit', false, 0.156)
  body(half * 0.556, low + 0.047, -0.003, 0.288, 0.044, 0.329, paper)
  line(half * 0.65, low + 0.071, -0.113, half * 0.706, low + 0.386, -0.13, 0.02, paper)
  line(half * 0.706, low + 0.386, -0.13, half * 0.546, low + 0.366, 0.009, 0.019, paper)
  body(half * 0.546, low + 0.355, 0.017, 0.067, 0.047, 0.112, 0xeae2d6)
  body(half * 0.546, low + 0.331, 0.017, 0.042, 0.019, 0.05, ash)
  if (accessible) return
  const [px, pz] = point(x + 0.342, z + 0.937)
  spot(px, y, pz, 0.833, 0.8)
  cyl(px, y + 0.486, pz, 0.236, 0.222, 0.092, ash, 'fabric', 14)
  cyl(px, y + 0.26, pz, 0.039, 0.062, 0.401, charcoal, 'inside', 8)
  for (let i = 0; i < 5; i++) {
    const a = i * PI * 0.4
    line(
      0.342,
      0.108,
      0.937,
      0.342 + Math.sin(a) * 0.28,
      0.056,
      0.937 + Math.cos(a) * 0.28,
      0.024,
      charcoal,
    )
    body(0.342 + Math.sin(a) * 0.28, 0.043, 0.937 + Math.cos(a) * 0.28, 0.067, 0.072, 0.066, ash)
  }
  body(0.342, 0.757, 1.109, 0.093, 0.498, 0.048, charcoal)
  body(0.342, 0.818, 1.125, 0.406, 0.403, 0.103, ash, 'fabric', false, -0.118)
}

export function imagesCeiling(r, F, high) {
  const { part, point } = F
  // The projected ceiling grid is trimmed for the splayed walls at both ends.
  const pitch = 2.834,
    beam = 0xa69779
  for (let row = 0; row < 7; row++) {
    const z = 1.663 + row * 2.901
    const n = row === 0 ? 5 : row === 1 || row === 6 ? 7 : 8
    const span = n * pitch
    part(0, high - 0.124, z, span + 0.038, 0.19, 0.155, beam)
    for (let col = 0; col < n; col++) {
      const x = (col + 0.5 - n * 0.5) * pitch
      part(x, high - 0.053, z, pitch - 0.045, 0.058, 2.875, 0x514c43, 'acoustic')
      for (const s of [-1, 1]) {
        part(x + s * pitch * 0.5, high - 0.127, z, 0.108, 0.214, 2.916, beam)
        part(x, high - 0.144, z + s * 1.45, pitch, 0.184, 0.124, beam)
        for (const v of [-1, 1]) downlamp(F, x + s * 0.702, z + v * 0.733, high - 0.089, 0.082)
      }
      if ((row + col) % 3 === 1) addLight(...point(x, z), 1.97, 2.53, 1.12)
    }
  }
  // Fixed bars of warm stage lights.
  for (const z of [4.45, 7.28]) {
    part(0, high - 0.41, z, 13.61, 0.057, 0.077, ash)
    for (let j = -3; j <= 3; j++) {
      const x = j * 2.15
      part(x, high - 0.283, z, 0.029, 0.288, 0.032, charcoal)
      part(x, high - 0.603, z, 0.217, 0.223, 0.335, ash, 'inside', 0, false, -0.51)
      part(x, high - 0.698, z - 0.153, 0.163, 0.141, 0.019, 0xffe5b8, 'lit', 0, false, -0.51)
    }
  }
}
function downlamp(F, x, z, y, r) {
  const [xx, zz] = F.point(x, z)
  cyl(xx, y - 0.017, zz, r * 1.32, r * 1.46, 0.047, 0x282726, 'inside', 10)
  cyl(xx, y - 0.046, zz, r, r, 0.016, 0xffe0ae, 'lit', 10)
}
export function imagesStage(r, F, low, high, projection) {
  const { part, point } = F
  for (const s of [-1, 1]) {
    part(s * 6.39, (high + low) * 0.5, 0.472, 1.726, high - low - 0.109, 0.635, 0x422627, 'curtain')
    part(s * 5.074, high - 0.44, 1.292, 1.312, 0.655, 1.25, ash, 'fabric')
    part(s * 5.084, low + 0.32, 0.93, 0.837, 0.631, 0.515, 0x242628, 'fabric')
    part(s * 6.632, low + 1.126, 1.244, 1.026, 2.237, 0.093, 0x3a322e, 'oak')
    part(s * 6.631, low + 2.395, 1.286, 0.357, 0.126, 0.079, 0xda4050, 'lit')
  }
  part(0, (high + low) * 0.5, 0.116, 11.879, high - low - 0.067, 0.212, 0x322b2a, 'curtain')
  part(0, low + 3.968, 0.256, 10.723, 6.347, 0.083, 0x998975, 'plaster')
  part(0, high - 0.354, 0.412, 12.23, 0.582, 0.734, 0x453032, 'curtain')
  projection(r, F, 7.784, 4.378, low + 1.834, 0.397, high)
  consoleDesk(F, -0.172, low, 3.008, 3.19, '7200')
  for (let i = -2; i <= 2; i++) addLight(...point(i * 2.141, 3.34), 2.1, 2.927, 2.321)
}
