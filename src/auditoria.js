import { plasticSeat, caseDesk, managementWalls, managementStage } from './management.js'
import { timberWalls, timberStage, floorVent } from './timber-theatres.js'
import { vaultStage, studioStage, foldedCeiling } from './science-theatres.js'
import { writingSurface } from './boards.js'
import { flatTheatre, writingStand, theatreRafts, tierStage } from './aq-theatres.js'
import * as T from 'three'
import { consoleDesk, imagesCeiling, imagesStage } from './presentation.js'
import { PI, TAU, shape, metal, cyl, beam, spot, tint, box } from './kit.js'
import { inPolygon, block, arcDepth } from './space.js'
import { addLight } from './illumination.js'

const ink = 0x303337,
  black = 0x1a2025,
  wine = 0x78334a,
  oak = 0xb98550,
  white = 0xf0ece2,
  cream = 0xe4d5bd
export function theatreLook(r) {
  const { b, id } = r
  const preset =
    b === 'AQ'
      ? ['panel', id === '3003' || id === '3005' ? 0x754a4f : 0x694353, 0xd6d0bf, 0xb6aca0, 3.95]
      : b === 'ETA' && id === 'K9500'
        ? ['coffer', 0x60333e, 0xbab5a7, 0xe7cf92, 4.03]
        : b === 'ETA'
          ? [
              'ribbon',
              id === '3182' ? 0x859099 : 0x683b46,
              0xcec7b2,
              id === '3182' ? 0xd7cdb8 : 0xefe2b7,
              4.09,
            ]
          : b === 'SWH' || b === 'BLU'
            ? [
                'timber',
                b === 'BLU' ? 0x233048 : 0x292c39,
                0xc9c0ae,
                0xc7ac82,
                b === 'BLU' ? 4.206 : 4.344,
              ]
            : b === 'SCB' || id === 'C9001'
              ? ['vault', 0x2c2f3a, 0x53585a, 0x302b2a, 4.82]
              : b === 'SCC'
                ? ['studio', id === 'C9000' ? 0x46423e : 0x643740, 0x797876, 0x412e29, 3.786]
                : b === 'DFA'
                  ? ['stage', 0x77354d, 0x33313a, 0x27242d, 4.14]
                  : b === 'RCB' && id === '7200'
                    ? ['images', 0x3b536d, 0x9c8e7c, 0x817360, 4.55]
                    : b === 'RCB'
                      ? ['benches', 0x78393c, 0xb97764, 0xbbb9b3, 3.44]
                      : b === 'WMC' && ['3210', '3220', '3250', '3510'].includes(id)
                        ? [
                            'horseshoe',
                            id === '3210' ? 0x96404b : 0x2e3339,
                            0x777373,
                            id === '3210' ? 0xb48f6e : 0x737574,
                            3.82,
                          ]
                        : b === 'WMC'
                          ? ['business', 0x373d42, 0xbfb5a6, 0x727777, 4.27]
                          : b === 'EDB'
                            ? ['concrete', 0x394047, 0xa49b91, 0xe0dcd3, 3.741]
                            : ['concrete', 0x373c41, 0x9a9692, 0xbfb9ac, 4.06]
  const [kind, fabric, floor, wall, high] = preset
  return { kind, fabric, floor, wall, high }
}
export function wallTreatment(r, F, mid, width, low, high, heading) {
  const { kind } = theatreLook(r),
    { part, point, label } = F,
    h = high - low
  const [x, z] = point(mid, 0),
    [, , a] = r.fit
  const dir = inPolygon(...point(mid, 0.17), r.p) ? 1 : -1
  const normal = dir === 1 ? 0 : PI
  const localX = (x - r.fit[0]) * Math.cos(a) - (z - r.fit[1]) * Math.sin(a)
  const rear = (x - r.fit[0]) * Math.sin(a) + (z - r.fit[1]) * Math.cos(a) > r.fit[4] * 0.78
  const end = Math.abs(Math.cos(a - heading)) > 0.73
  const skin = (u, y, depth, w, height, thick, c, m = 'inside') =>
    part(u, y, depth * dir, w, height, thick, c, m)
  if (kind === 'business' || kind === 'horseshoe')
    return managementWalls(r, F, mid, width, h, low, dir, end, rear)
  if (kind === 'panel') {
    const n = Math.max(1, Math.round(width / 1.88))
    for (let i = 0; i < n; i++) {
      const q = mid + width * ((i + 0.5) / n - 0.5)
      skin(q, low + h * 0.584, 0.078, width / n - 0.058, h * 0.746, 0.033, 0xe0d8cd, 'plaster')
      skin(q - (width / n) * 0.5, low + h * 0.594, 0.091, 0.041, h * 0.779, 0.037, 0x885232, 'oak')
    }
    skin(mid, low + 0.486, 0.083, width, 0.872, 0.051, 0xb48354, 'oak')
    skin(mid, low + 0.957, 0.12, width, 0.086, 0.113, 0xa97040, 'oak')
    skin(mid, low + 0.802, 0.12, width, 0.034, 0.043, 0x73482e)
  } else if (kind === 'timber') {
    return timberWalls(r, F, mid, width, heading, low, high, dir, rear, end)
  } else if (kind === 'stage') {
    skin(mid, low + h * 0.5, 0.097, width, h - 0.11, 0.088, end && rear ? 0x333347 : 0x211d2c, 'curtain')
  } else if (kind === 'images') {
    if (rear) {
      skin(mid, low + h * 0.482, 0.094, width - 0.013, h * 0.925, 0.089, 0x806952, 'acoustic')
      skin(mid, 1.384, 0.18, width - 0.021, 0.091, 0.19, 0x574e41, 'oak')
    } else {
      const n = Math.max(1, Math.round(width / 1.58))
      for (let i = 0; i < n; i++) {
        const u = mid + width * ((i + 0.5) / n - 0.5)
        skin(u, low + h * 0.482, 0.104, width / n - 0.048, h * 0.922, 0.079, 0x958671, 'acoustic')
        skin(u - (width / n) * 0.5, low + h * 0.499, 0.12, 0.079, h * 0.981, 0.12, 0x534637, 'oak')
      }
    }
    skin(mid, high - 0.316, 0.133, width, 0.407, 0.147, 0x504134, 'oak')
  } else if (kind === 'studio' || kind === 'vault') {
    const dark =
      kind === 'studio' ||
      rear ||
      (!end && (x - r.fit[0]) * Math.sin(a) + (z - r.fit[1]) * Math.cos(a) > r.fit[4] * 0.393)
    const height = dark ? h - (kind === 'vault' ? 0.81 : 0.759) : Math.min(h - 0.18, 2.67)
    skin(
      mid,
      low + h * 0.5,
      0.078,
      width + 0.019,
      h - 0.03,
      0.027,
      dark ? 0xd8d4c2 : 0xf2ecdf,
      'plaster',
    )
    if (dark) skin(mid, low + height + 0.205, 0.16, width - 0.025, 0.216, 0.05, 0xfff5dd, 'lit')
    skin(
      mid,
      low + height * 0.5 + 0.07,
      0.095,
      width - 0.022,
      height,
      0.076,
      dark ? 0x342d28 : 0x443a31,
      'fabric',
    )
    const n = Math.ceil(width / 0.119)
    for (let i = 0; i < n; i++)
      skin(
        mid + ((i + 0.5) / n - 0.5) * width,
        low + height * 0.5 + 0.07,
        0.139,
        0.05,
        height,
        0.044,
        dark ? 0x725741 : 0x73523d,
        'oak',
      )
    if (!dark || rear) {
      skin(mid, low + height + 0.107, 0.096, width, 0.077, 0.169, 0xd7b98b, 'oak')
    }
  } else if (kind === 'ribbon') {
    const blue = r.id === '3182'
    if (rear && end) {
      const front = Math.abs(localX) < 1.31
      skin(mid, 1.668, 0.087, width - 0.03, 3.273, 0.091, front ? 0xd1c7b7 : 0xa09180, 'plaster')
      skin(mid, 0.558, 0.173, width, 0.091, 0.08, 0xa87f4c, 'oak')
      skin(mid, 0.246, 0.137, width, 0.482, 0.099, 0xc4a473, 'oak')
      for (let j = 1; j < Math.ceil(width / 1.164); j++) {
        skin(
          mid + width * (j / Math.ceil(width / 1.164) - 0.5),
          1.867,
          0.152,
          0.015,
          2.488,
          0.024,
          0xa39685,
        )
      }
    } else if (!end) {
      skin(
        mid,
        low + h * 0.493,
        0.097,
        width - 0.022,
        h * 0.977,
        0.089,
        blue ? 0xbdb29b : 0xe5d19b,
        'plaster',
      )
      // The side-wall fins slope away from the seating and meet the cove above it.
      if (width > 1.97) {
        const slant = Math.sign(Math.sin(heading - a)) * 0.308
        part(
          mid + width * 0.287 * Math.sign(slant),
          low + h * 0.49,
          0.172 * dir,
          0.047,
          h * 0.987,
          0.184,
          blue ? 0xa39780 : 0xc8ac75,
          'plaster',
          0,
          false,
          0,
          slant,
        )
        part(
          mid + width * 0.287 * Math.sign(slant),
          low + h * 0.49,
          0.271 * dir,
          0.034,
          h * 0.978,
          0.041,
          0x605440,
          'inside',
          0,
          false,
          0,
          slant,
        )
        skin(mid, low + h * 0.513, 0.221, 0.129, 0.215, 0.177, 0xe5e4de)
        skin(mid, low + h * 0.513, 0.317, 0.091, 0.178, 0.024, 0xbcbab1)
      }
    }
  } else if (kind === 'coffer') {
    const n = Math.ceil(width / 1.65)
    for (let j = 0; j < n; j++) {
      const q = mid + width * ((j + 0.5) / n - 0.5)
      const [px, pz] = point(q, 0)
      const v = (px - r.fit[0]) * Math.sin(a) + (pz - r.fit[1]) * Math.cos(a)
      if (v > 1.81 && v < 11.96)
        skin(
          q,
          low + 1.864 + 0.199 * Math.max(0, v - 4.1),
          0.114,
          Math.min(1.142, width / n - 0.138),
          1.168,
          0.13,
          white,
          'acoustic',
        )
      if (rear) skin(q, (low + high) / 2, 0.098, width / n - 0.041, h - 0.18, 0.073, 0xe6decd, 'plaster')
    }
    skin(mid, low + 0.08, 0.111, width, 0.15, 0.13, 0x865548)
  } else if (kind === 'benches') {
    if (rear && end) {
      skin(mid, 1.651, 0.133, width - 0.036, 3.286, 0.104, 0x3e332d)
      const n = Math.floor(width / 0.097)
      for (let j = 0; j < n; j++)
        skin(mid + ((j + 0.5) / n - 0.5) * width, 1.648, 0.193, 0.039, 3.214, 0.073, 0xac8962, 'oak')
      skin(mid, 1.969, 0.248, Math.min(width * 0.45, 1.124), 0.643, 0.082, 0x2d3032)
    } else {
      skin(mid, 0.139, 0.087, width, 0.187, 0.083, 0x565453)
      skin(mid, 2.283, 0.106, width, 0.038, 0.079, 0x78726c)
    }
    return
  } else if (kind === 'concrete') {
    const n = Math.ceil(width / 1.63)
    for (let j = 0; j < n; j++) {
      const q = mid + width * ((j + 0.5) / n - 0.5)
      skin(q, low + h * 0.558, 0.119, width / n - 0.046, h * 0.356, 0.113, 0x828282, 'acoustic')
    }
    if (r.id !== '7618') skin(mid, low + 0.765, 0.094, width, 1.39, 0.065, 0x9f927d, 'oak')
  } else {
    skin(mid, low + 0.075, 0.105, width, 0.15, 0.069, 0x3d4040)
    const n = Math.max(1, Math.round(width / 2.78))
    for (let i = 0; i < n; i++) {
      const q = mid + width * ((i + 0.5) / n - 0.5)
      const [px, pz] = point(q, 0.35 * dir)
      addLight(px, pz, 1.3, 1.23, 2)
      skin(q, high - 0.19, 0.172, 0.214, 0.33, 0.215, ink)
      skin(q, high - 0.356, 0.172, 0.185, 0.032, 0.208, 0xffefd3, 'lit')
    }
  }
  if (rear && end && Math.abs(localX) < 2.79 && width > 2.622 && kind !== 'panel' && kind !== 'stage') {
    if (r.id === '7618') {
      skin(mid, 2.408, 0.158, 1.469, 1.134, 0.11, 0x292a2b)
      skin(mid, 2.408, 0.236, 1.289, 1.077, 0.087, 0x373737)
      return
    }
    if (kind === 'studio') {
      skin(mid, high - 1.186, 0.222, Math.min(2.263, width - 0.24), 0.482, 0.103, 0x252428)
      for (let j = 0; j < 6; j++)
        skin(mid, high - 1.322 + j * 0.062, 0.276, Math.min(2, width - 0.32), 0.017, 0.027, 0x524a46)
      return
    }
    if (kind === 'vault') {
      const y = r.offset
      skin(mid, y + 1.164, 0.177, width - 0.174, 2.312, 0.128, 0x263345, 'fabric')
      skin(mid, y + 2.912, 0.183, width - 0.148, 1.132, 0.132, 0x353535)
      skin(mid, y + 3.009, 0.244, width - 0.431, 0.681, 0.058, 0x293441)
      return
    }
    const w = Math.min(width * 0.57, 2.64)
    skin(mid, 1.94, 0.186, w + 0.19, 1.51, 0.198, 0xc5b7a5)
    skin(mid, 1.97, 0.306, w, 1.27, 0.073, 0x26343e)
    skin(mid, 1.74, 0.348, w * 0.986, 0.732, 0.027, 0x3a4d56)
    skin(mid, 1.299, 0.356, w + 0.22, 0.09, 0.24, 0xd3c3a8)
    skin(mid, 1.96, 0.375, 0.057, 1.34, 0.068, metal)
  }
}
function downlight(F, x, y, z, r = 0.112, warm = 0xffefd7) {
  const [u, v] = F.point(x, z)
  cyl(u, y - 0.029, v, r * 1.21, r * 1.16, 0.068, 0x786b60, 'inside', 12)
  cyl(u, y - 0.068, v, r, r, 0.021, warm, 'lit', 12)
}
function tierCeiling(r, F, high, kind) {
  const { part, point } = F
  if (kind === 'ribbon') return theatreRafts(r, F, high)
  foldedCeiling(r, F, high, kind === 'studio')
  if (kind === 'studio') {
    const compact = r.id === 'C9000',
      w = compact ? 8.2 : 11.74,
      m = compact ? 0 : 0.785
    const h = high - 0.721,
      half = w * 0.281
    // Curved reflectors over the splayed returns at either side of the stage.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const a = 0.197 + i * 0.187
        const x = m + side * (half + 1.514 * Math.sin(a))
        const y = h - 1.533 * (1 - Math.cos(a))
        const z = compact ? 4.94 : 5.452,
          d = compact ? 4.534 : 7.102
        part(x, y, z, 0.363, 0.116, d, 0xe2ded2, 'plaster', 0, false, 0, -side * a)
        if (i === 4)
          part(x + side * 0.181, y - 0.238, z, 0.241, 0.128, d, 0xfff5e2, 'lit', 0, false, 0, -side * a)
      }
    }
    return
  }
  const large = r.id === 'C9001'
  // Curved proscenium transitioning to the lower side soffits.
  for (let q of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const a = (j + 0.5) * 0.166
      const x = q * ((large ? 4.766 : 4.273) + 2.413 * Math.sin(a)),
        y = high - 0.63 - 2.426 * (1 - Math.cos(a))
      part(x, y, 5.44, 0.446, 0.202, 8.197, 0xe9decb, 'plaster', 0, false, 0, -q * a)
    }
    part(q * (large ? 4.798 : 4.325), high - 0.72, 5.44, 0.162, 0.055, 8.197, 0xc9c2b6)
    part(q * (large ? 7.046 : 6.572), high - 2.263, 5.44, 0.271, 0.145, 8.197, 0xfff3d5, 'lit')
    for (let j = 0; j < 3; j++) {
      const z = 6.448 + j * 3.05,
        u = large ? 8.41 : 7.386
      if (!inPolygon(...point(q * u, z), r.p)) continue
      part(q * u, high - 1.339, z, 2.412, 0.465, 3.028, 0xece3d8, 'plaster', 0, false, 0, -q * 0.264)
      part(q * u, high - 1.641, z - 0.204, 1.316, 0.089, 0.231, 0xfff0dd, 'lit', 0, false, 0, -q * 0.264)
    }
  }
}
function coffer(F, x, z, y, w, d) {
  const { part } = F
  part(x, y - 0.062, z, w, 0.293, d, 0x413630, 'oak')
  part(x, y - 0.182, z, w - 0.73, 0.11, d - 0.73, 0xbfae98, 'acoustic')
  for (let i of [-1, 1]) {
    part(x + i * (w / 2 - 0.375), y - 0.237, z, 0.131, 0.062, d - 0.622, 0xffedce, 'lit')
    part(x, y - 0.237, z + i * (d / 2 - 0.375), w - 0.622, 0.062, 0.131, 0xffedce, 'lit')
  }
  downlight(F, x, y - 0.254, z, 0.049)
}
function ceiling(r, F, high, kind) {
  const [, , , w, d, rise, rows] = r.fit,
    { part, point } = F
  if (kind === 'stage') {
    part(0, high - 0.02, d * 0.5, 22.4, 0.106, d - 0.25, 0x171822, 'inside')
    for (let j = 0; j < 6; j++) {
      const z = 3 + j * 4
      part(0, high - 0.55, z, 20.5, 0.089, 0.098, 0x5d5758)
      for (let i = -4; i <= 4; i++) {
        const x = i * 2.21
        part(x, high - 0.31, z, 0.041, 0.59, 0.04, 0x858780)
        part(x, high - 0.79, z, 0.29, 0.43, 0.286, 0x333039, 'inside', 0, false, 0.38)
        part(
          x,
          high - 0.996,
          z - 0.085,
          0.236,
          0.052,
          0.22,
          j < 4 ? 0xc9c7ff : 0xffd285,
          'lit',
          0,
          false,
          0.38,
        )
      }
    }
    return
  }
  if (kind === 'panel') return flatTheatre(r, F, high)
  if (kind === 'coffer') {
    for (let j = 0; j < 4; j++)
      for (let i = -2; i <= 2; i++) {
        const z = 1.751 + 3.382 * j
        if (!inPolygon(...point(i * 3.145 + 0.58 * Math.sign(i), z), r.p)) continue
        coffer(F, i * 3.145, z, high - 0.15, 3.139, 3.373)
      }
    return
  }
  if (kind === 'ribbon' || kind === 'studio' || kind === 'vault') return tierCeiling(r, F, high, kind)
  if (kind === 'images') return imagesCeiling(r, F, high)
  if (kind === 'benches' || kind === 'concrete') {
    for (let j = 0; j < rows.length; j += 2) {
      const [v, l, h] = rows[j],
        span = h - l - 0.55
      part((l + h) / 2, high - 0.109, v, span, 0.206, 1.797, 0xe2ded6, 'acoustic')
      part((l + h) / 2, high - 0.233, v - 0.71, span * 0.817, 0.068, 0.21, 0xfff3df, 'lit')
      if (j % 4 === 0) part((l + h) / 2, high - 0.19, v + 0.85, span, 0.371, 0.21, 0x80786d, 'inside')
    }
    return
  }
  for (let i = 0; i < rows.length; i += kind === 'panel' ? 3 : 2) {
    const [v, l, h] = rows[i]
    const count = Math.max(4, Math.floor((h - l) / 2.35))
    for (let j = 0; j < count; j++) {
      const x = l + ((h - l) * (j + 0.5)) / count
      downlight(F, x, high, v - 0.62, kind === 'panel' ? 0.103 : 0.086)
      if (kind === 'business' && j % 3 === 1)
        part(x, high - 0.035, v + 0.14, 0.31, 0.073, 0.298, 0x7a7b7c)
    }
  }
}
function board(F, w, y, v, green = false) {
  const { part } = F
  part(0, y, v, w + 0.089, 1.64, 0.097, 0x825d40, 'oak')
  part(0, y, v + 0.058, w, 1.53, 0.06, green ? 0x335048 : 0x22282a, 'chalk')
  part(0, y - 0.793, v + 0.126, w + 0.15, 0.056, 0.183, 0xb1b1ac)
  for (let k of [-1, 1]) part(k * w * 0.167, y, v + 0.092, 0.039, 1.534, 0.028, 0x949a9b)
  part(w * 0.34, y - 0.727, v + 0.156, 0.147, 0.078, 0.054, 0x47594b)
  part(-w * 0.2, y - 0.742, v + 0.19, 0.105, 0.013, 0.016, white)
}
function screenSize(F, poly, v, maximum) {
  let w = 0.5
  while (
    w < maximum &&
    inPolygon(...F.point(w * 0.5, v), poly) &&
    inPolygon(...F.point(-w * 0.5, v), poly)
  )
    w += 0.095
  return Math.max(0.8, Math.min(maximum, w - 0.38))
}
function auxiliaryDisplay(F, x, y, z, angle = 0) {
  F.part(x, y, z, 1.43, 0.834, 0.106, black, 'inside', angle)
  F.part(x, y, z + 0.056, 1.336, 0.74, 0.022, 0x365a6e, 'inside', angle)
  F.part(x, y, z + 0.069, 1.22, 0.034, 0.009, 0xb2e3eb, 'lit', angle)
}
export function platform(r, F, high, low, projection, lectern) {
  const { kind } = theatreLook(r),
    [, , , w, d, rise, rows] = r.fit,
    { part, point } = F
  if (kind === 'timber') return timberStage(r, F, low, high, projection)
  ceiling(r, F, high, kind)
  if (kind === 'business' || kind === 'horseshoe') return managementStage(r, F, high, low, projection)
  if (kind === 'stage') {
    const z = 8.33
    part(0, low + 0.014, 7.35, 20.62, 0.037, 14.45, 0x34313d, 'fabric')
    part(0, low + 3.19, z, 18.8, 6.04, 0.18, 0x222332, 'curtain')
    for (let q of [-1, 1]) {
      part(q * 9.72, low + 2.87, z, 2.7, 5.84, 1.12, 0x242557, 'curtain')
      part(q * 8.71, low + 2.87, z + 0.655, 1.55, 5.84, 0.41, 0x3c416e, 'curtain')
      part(q * 11.02, low + 2.82, 11.1, 0.62, 5.86, 5.55, 0x1c1b26, 'curtain')
      for (let k = 0; k < 4; k++)
        part(
          q * 7.43,
          high - 0.96 - k * 0.35,
          z + 1,
          0.57,
          0.33,
          0.47,
          ink,
          'inside',
          0,
          false,
          -k * 0.067,
        )
    }
    part(0, high - 0.44, z + 0.26, 20.1, 0.71, 0.74, 0x2b2c58, 'curtain')
    const width = 8.79
    projection(r, F, width, width * 0.5625, low + 0.87, z + 0.18, high)
    lectern(F, -5.911, low, 12.13, 1.03)
    for (let i = -3; i <= 3; i++) addLight(...point(i * 2.64, 11.77), 3.43, 3.17, 3, 0, 2)
    return
  }
  if (kind === 'images') return imagesStage(r, F, low, high, projection)
  if (kind === 'vault') return vaultStage(r, F, low, high, projection)
  if (kind === 'studio') return studioStage(r, F, low, high, projection)
  const fixed = kind === 'panel',
    tier = kind === 'ribbon' || kind === 'coffer'
  const education = r.id === '7618'
  const ribbon = kind === 'ribbon',
    v = tier ? 0.422 : 0.33
  let max = fixed ? 4.547 : education ? 4.968 : ribbon ? 5.579 : tier ? 5.793 : 6.92
  const width = Math.min((high - low - (fixed ? 1.411 : 1.51)) * 1.777, screenSize(F, r.p, v, max))
  const bottom = low + (ribbon ? 1.932 : tier ? 1.725 : education ? 1.496 : fixed ? 0.946 : 1.08)
  const screenH = Math.min(width * 0.5625, high - bottom - 0.33)
  let extent = Math.min(w - 0.184, screenSize(F, r.p, 0.132, w))
  if (fixed) {
    part(0, (low + high) * 0.5, 0.061, extent * 0.705, high - low - 0.08, 0.148, 0x644d3e, 'fabric')
    part(0, low + 1.54, 0.142, extent * 0.616, 2.921, 0.141, 0x282828)
    part(0, low + 1.736, 0.207, extent * 0.602, 1.533, 0.047, 0x323332, 'chalk')
    part(0, low + 0.917, 0.239, extent * 0.634, 0.068, 0.159, 0xb68854, 'oak')
    writingSurface(r, F, extent * 0.59, 1.446, low + 1.735, 0.241)
    part(0, low + 3.231, 0.213, extent * 0.712, 0.264, 0.255, 0x8e6d4b, 'oak')
    for (let q of [-1, 1]) {
      part(q * extent * 0.409, low + 1.895, 0.164, extent * 0.126, 2.392, 0.146, 0xf1ece3, 'plaster')
      part(q * extent * 0.335, low + 1.716, 0.184, 0.211, 3.091, 0.121, 0x7f6047, 'oak')
    }
  } else if (tier) {
    tierStage(r, F, low, high)
    writingSurface(r, F, 6.343, 1.379, low + 1.717, 0.307)
  } else if (kind === 'concrete' || kind === 'benches') {
    const width = Math.min(extent - 0.15, 9.43)
    part(0, (low + high) / 2, 0.055, extent, high - low - 0.13, 0.15, 0xdcd6c8, 'plaster')
    board(F, width, low + 1.661, 0.152, kind === 'concrete')
    writingSurface(r, F, width * 0.963, 1.401, low + 1.661, 0.253)
    if (education || kind === 'benches') {
      for (const q of [-1, 1]) {
        const x = q * (education ? 4.652 : 3.129),
          z = education ? 10.769 : 9.786
        part(x, high - 0.523, z, 0.043, 0.961, 0.047, 0x232327)
        auxiliaryDisplay(F, x, high - 1.002, z, 0.017 * q)
        part(x, high - 1.002, z - 0.081, 1.379, 0.716, 0.023, 0x2c3139, 'shell')
      }
    }
  } else {
    part(0, low + 1.682, 0.155, extent, 3.34, 0.16, 0x493e3c, 'curtain')
    board(F, extent * 0.864, low + 1.637, 0.234, true)
    writingSurface(r, F, extent * 0.838, 1.413, low + 1.637, 0.332)
  }
  for (const q of [-1, 1]) {
    const u = q * (fixed ? extent * 0.409 : extent * 0.5 - 0.26)
    part(u, high - 0.474, 0.295, 0.381, 0.58, 0.36, 0x222325, 'fabric')
    part(u, high - 0.477, 0.486, 0.302, 0.505, 0.033, 0x353437, 'fabric')
    part(u, high - 0.145, 0.295, 0.05, 0.21, 0.047, ink)
  }
  const depth = rise ? rows[0][0] - 0.51 : Math.max(1.65, rows[0][0] - 0.48)
  const deck = education ? 0x858480 : 0x68635e
  if (rise && !tier)
    part(0, low + 0.001, depth * 0.5, Math.max(0.85, extent - 0.26), 0.032, depth, deck, 'carpet')
  projection(r, F, width, screenH, bottom, v, high)
  const podiumW = rise ? 2.56 : fixed ? 1.1 : 1.24
  const podiumX = rise ? -0.16 : fixed ? -w * 0.264 : -Math.min(w * 0.244, 2.2)
  const podiumZ = ribbon ? 2.232 : rise ? 1.977 : 1.08
  if (tier || education || kind === 'benches')
    consoleDesk(
      F,
      education || kind === 'benches' ? 0 : podiumX,
      low,
      kind === 'benches' ? 1.468 : podiumZ,
      ribbon ? 3.63 : tier ? 3.071 : 2.755,
      r.id,
    )
  else if (fixed) writingStand(r, F)
  else lectern(F, podiumX, low, podiumZ, podiumW)
}

// Rounded, slightly concave seat shell with a pitched upholstered back.
function backrest() {
  const f = new T.Shape()
  f.moveTo(-0.4, -0.5)
  f.lineTo(0.4, -0.5)
  f.lineTo(0.49, -0.425)
  f.lineTo(0.49, 0.355)
  f.quadraticCurveTo(0.488, 0.489, 0.32, 0.5)
  f.lineTo(-0.32, 0.5)
  f.quadraticCurveTo(-0.488, 0.489, -0.49, 0.355)
  f.lineTo(-0.49, -0.425)
  f.closePath()
  const geometry = new T.ExtrudeGeometry(f, {
    depth: 0.81,
    bevelSegments: 1,
    bevelSize: 0.026,
    bevelThickness: 0.074,
    curveSegments: 2,
  })
  const p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 0.38 - 0.76 * p.getX(i) ** 2)
  geometry.computeVertexNormals()
  return geometry
}
const cushion = backrest()
function chair(F, r, field, x, y, z, angle, w, fabric, fixed = true, armrests = true) {
  const [cx, cz] = F.point(x, z),
    yaw = r.fit[2] + angle
  const { part } = F
  const s = Math.sin(angle),
    c = Math.cos(angle)
  const piece = (u, h, v, width, height, depth, col, mat = 'inside', pitch = 0) =>
    part(
      x + u * c + v * s,
      y + h,
      z - u * s + v * c,
      width,
      height,
      depth,
      col,
      mat,
      angle,
      false,
      pitch,
    )
  const timber = r.id === '7200',
    pale = r.b === 'BLU' || r.b === 'SWH',
    flat = r.b === 'AQ',
    eta = r.b === 'ETA'
  const ash = r.b === 'WMC' ? 0x66605a : 0x353635
  const back = fixed ? 0.67 : 0.658
  if (flat || pale) {
    piece(0, 0.726, 0.166, w - 0.089, 0.463, 0.095, fabric, 'upholstery', 0.157)
    piece(0, 0.718, 0.224, w - 0.102, 0.423, 0.047, pale ? 0x242935 : 0x6c4b50, 'shell', 0.157)
    piece(0, 0.729, 0.259, w - 0.146, 0.349, 0.026, pale ? 0x252c39 : 0x5f484b, 'shell', 0.157)
    piece(0, 0.923, 0.259, w - 0.14, 0.019, 0.023, pale ? 0x363d48 : 0x8b6667, 'shell', 0.157)
  } else {
    shape(
      cushion,
      cx + 0.183 * Math.sin(yaw),
      y + back,
      cz + 0.183 * Math.cos(yaw),
      w - 0.053,
      fixed ? 0.503 : 0.402,
      fixed ? 0.127 : 0.087,
      fabric,
      eta || r.b === 'SCC' || r.passage ? 'upholstery' : 'fabric',
      yaw,
      0.132,
    )
    shape(
      cushion,
      cx + 0.249 * Math.sin(yaw),
      y + back,
      cz + 0.249 * Math.cos(yaw),
      w - 0.101,
      fixed ? 0.379 : 0.311,
      0.039,
      timber ? 0x383c3c : eta ? (r.id === '3182' ? 0x444f58 : 0x513b42) : tint(fabric, 0.55),
      eta ? 'shell' : 'fabric',
      yaw,
      0.132,
    )
  }
  if (flat || pale || eta || r.passage || r.b === 'SCC') {
    piece(0, 0.558, -0.085, w - 0.092, 0.097, 0.383, fabric, 'upholstery', 1.174)
    piece(
      0,
      0.551,
      -0.144,
      w - 0.114,
      0.047,
      0.361,
      flat
        ? 0x604447
        : pale
          ? 0x262834
          : r.passage
            ? 0x242737
            : r.id === 'C9000'
              ? 0x353234
              : eta && r.id === '3182'
                ? 0x54626e
                : 0x55373c,
      'shell',
      1.174,
    )
    spot(cx, y, cz, w * 1.38, 0.746, yaw)
  } else {
    piece(0, 0.445, -0.036, w - 0.065, 0.082, 0.409, fabric, 'fabric')
    piece(0, 0.386, -0.009, w - 0.101, 0.049, 0.376, ash)
  }
  if (fixed) {
    piece(-w * 0.497, 0.321, 0.03, 0.049, 0.59, 0.131, ash)
    piece(-w * 0.497, 0.041, 0, 0.071, 0.052, 0.35, metal)
    if (armrests) {
      piece(-w * 0.496, 0.658, -0.036, 0.065, 0.058, 0.366, timber || r.passage ? 0xd1a16a : 0x40383a)
      piece(-w * 0.496, 0.719, 0.099, 0.042, 0.15, 0.065, ash)
      if (r.passage) {
        piece(-w * 0.464, 0.444, -0.055, 0.037, 0.395, 0.372, 0xb0a79b, 'shell', 0.132)
        piece(-w * 0.482, 0.662, -0.152, 0.053, 0.085, 0.136, 0xd5a16c, 'oak')
        piece(-w * 0.437, 0.578, -0.263, 0.032, 0.334, 0.077, 0x807970, 'shell', -0.071)
        if (Math.cos(x * 8 + z * 22) > 0.462 || Math.abs(x) < 0.208) {
          piece(-w * 0.202, 0.724, -0.284, 0.32, 0.027, 0.269, 0xd7d2c4, 'shell')
          piece(-w * 0.406, 0.716, -0.195, 0.135, 0.033, 0.237, 0xd7d2c4, 'shell')
        }
      }
      if (r.id === '7618') {
        piece(-w * 0.494, 0.378, 0, 0.061, 0.529, 0.269, 0xb6a174, 'birch')
        piece(-w * 0.493, 0.663, -0.062, 0.066, 0.052, 0.392, 0x292d31)
        piece(-w * 0.46, 0.614, 0.135, 0.012, 0.113, 0.074, 0xacb3bb)
      }
      if (pale) {
        piece(
          -w * 0.488,
          0.664,
          -0.074,
          0.063,
          0.041,
          0.394,
          r.b === 'BLU' ? 0xddbf81 : 0x3c3732,
          'inside',
        )
        piece(-w * 0.485, 0.491, -0.081, 0.034, 0.359, 0.374, 0xb48751, 'oak')
        piece(-w * 0.513, 0.482, -0.084, 0.033, 0.338, 0.362, 0x454446, 'shell')
        piece(-w * 0.489, 0.294, 0.046, 0.056, 0.491, 0.082, 0x323132)
      }
      if (flat || eta) {
        piece(
          -w * 0.499,
          0.393,
          -0.058,
          0.027,
          0.417,
          0.343,
          eta ? tint(fabric, 0.503) : 0x332e32,
          'fabric',
        )
        piece(
          -w * 0.495,
          0.663,
          -0.077,
          0.078,
          0.036,
          0.413,
          flat ? 0x754d34 : 0x363639,
          flat ? 'oak' : 'inside',
        )
        piece(-w * 0.505, 0.593, -0.191, 0.052, 0.139, 0.102, 0x505356)
        piece(-w * 0.505, 0.204, -0.182, 0.046, 0.441, 0.186, flat ? 0x37383a : 0x4a4947)
      }
    }
  } else {
    piece(0, 0.224, -0.01, 0.081, 0.401, 0.08, metal)
    piece(0, 0.061, -0.01, w - 0.098, 0.066, 0.315, ash)
  }
  const [px, pz] = F.point(x - s * 0.031, z - c * 0.031)
  field.push({ x: px, y: y + 1.18, z: pz, angle: yaw, room: r })
}
// The seminar desks at West Mall have continuous, elliptical worktops.
// Each bay shares its end vertices with the next. Preserve hard top edges.
const curves = new Map()
function bent(radius, fall, count, index, end, phi, offset, depth) {
  const key = [radius, fall, count, index, end, phi, offset, depth].join(':')
  if (curves.has(key)) return curves.get(key)
  const g = new T.BoxGeometry(1, 1, 1, 6 * (end - index), 1, 1)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = phi * ((2 * (index + (p.getX(i) + 0.5) * (end - index))) / count - 1),
      s = Math.sin(t),
      c = Math.cos(t)
    const ds = (offset + p.getZ(i) * depth) / Math.hypot(c, s * fall)
    p.setXYZ(i, radius * s + ds * s * fall, p.getY(i), radius * fall * c + ds * c)
  }
  g.computeVertexNormals()
  curves.set(key, g)
  return g
}
function horseshoe(r, F, field, fabric) {
  const [, , a, , d] = r.fit,
    { point, part } = F
  const broad = r.id === '3210',
    n = broad ? 4 : 3,
    wood = broad ? 0xbd8a5b : 0xd9cdb7
  const start = broad ? 2.15 : 1.903
  for (let row = 0; row < n; row++) {
    const radius = broad ? 1.48 + row : 1.816 + row * 1.169
    const fall = broad ? 1.32 : 0.914
    const phi = broad ? 1.438 : 1.464
    const bays = Math.round((2 * phi * (radius + 0.49)) / 0.685)
    const level = row * (broad ? 0.109 : 0.074)
    const u = (q) => radius * Math.sin(q),
      v = (q) => start + radius * fall * Math.cos(q)
    const runs = []
    for (let j = 0; j < bays; j++) {
      const left = -phi + j * ((2 * phi) / bays),
        right = left + (2 * phi) / bays,
        theta = (left + right) * 0.5
      if (row === n - 1 && Math.abs(theta) > (broad ? 1.01 : 1.145)) continue
      if (broad && row === 2 && Math.abs(theta) > 1.275) continue
      const angle = Math.atan2(v(left) - v(right), u(right) - u(left))
      const x = u(theta),
        z = v(theta),
        w = Math.hypot(u(left) - u(right), v(left) - v(right))
      const s = Math.sin(angle),
        c = Math.cos(angle)
      const [px, pz] = point(x, z)
      if (!inPolygon(px, pz, r.p) || Math.hypot(px - r.door[0], pz - r.door[1]) < 1.06) continue
      if (runs.at(-1)?.[1] === j) runs.at(-1)[1]++
      else runs.push([j, j + 1])
      block(px, 0.771 + level, pz, w + 0.077, 0.063, 0.472, a + angle)
      if (j === 0 || j === bays - 1)
        part(x, 0.387 + level * 0.5, z, 0.085, 0.72 + level, 0.49, oak, 'oak', angle)
      const tx = x + 0.489 * s,
        tz = z + 0.489 * c
      const [xx, zz] = point(tx, tz)
      if (!inPolygon(xx, zz, r.p) || Math.hypot(xx - r.door[0], zz - r.door[1]) < 0.91) continue
      if (level > 0) part(tx, level * 0.5, tz, w + 0.231, level, 0.71, 0x605b57, 'fabric', angle)
      chair(F, r, field, tx, level, tz, angle, 0.516, fabric, false)
    }
    const [cx, cz] = point(0, start)
    for (const [first, end] of runs) {
      const span = (width, thick, depth, height, shade, material) => {
        const form = bent(radius, fall, bays, first, end, phi, depth, width)
        shape(form, cx, height, cz, 1, thick, 1, shade, material, a)
      }
      span(0.492, 0.059, 0, 0.771 + level, wood, broad ? 'oak' : 'inside')
      span(
        0.096,
        0.712 + level,
        -0.196,
        0.368 + level * 0.5,
        broad ? 0x986437 : 0xc9c4bd,
        broad ? 'oak' : 'inside',
      )
      span(0.026, 0.056, -0.244, 0.758 + level, broad ? 0x986437 : 0xc49158, 'oak')
    }
  }
}
function fanSeating(r, F, low, field, fabric) {
  const [, , rot, , , rise] = r.fit,
    { part, point } = F
  for (const [j, row] of r.arcs.entries()) {
    const y = low + j * rise,
      banks = row[2]
    for (const [lo, hi, count] of banks) {
      // Space the uprights by arc length, including the last seat on each run.
      const positions = [lo],
        length = [0]
      let previous = arcDepth(row, lo)
      for (let t = 1; t <= 48; t++) {
        const x = lo + ((hi - lo) * t) / 48,
          z = arcDepth(row, x)
        positions.push(x)
        length.push(length[t - 1] + Math.hypot(x - positions[t - 1], z - previous))
        previous = z
      }
      const pitch = count === 1 ? 0.56 : length[48] / (count - 1)
      let k = 1
      for (let i = 0; i < count; i++) {
        const target = i * pitch
        while (k < 48 && length[k] < target) k++
        const f = (target - length[k - 1]) / (length[k] - length[k - 1] || 1)
        const x = positions[k - 1] + f * (positions[k] - positions[k - 1])
        const z = arcDepth(row, x)
        const a = Math.atan2(arcDepth(row, x - 0.042) - arcDepth(row, x + 0.042), 0.084)
        const [px, pz] = point(x, z)
        block(px, y + 0.468, pz, pitch - 0.025, 0.936, 0.521, rot + a)
        part(x, y + 0.266, z, pitch + 0.012, 0.079, 0.11, black, 'inside', a)
        if (r.b === 'WMC') {
          const place = r.id === '3210' ? caseDesk : plasticSeat
          place(r, F, field, x, y, z, a, Math.min(0.84, pitch), i === count - 1)
          continue
        }
        chair(F, r, field, x, y, z, a, Math.min(0.651, pitch), fabric, true, true)
        if (r.id === '7200' && (i === 0 || i === count - 1)) {
          const shift = (i === 0 ? -1 : 1) * pitch * 0.494
          part(
            x + shift * Math.cos(a),
            y + 0.506,
            z - shift * Math.sin(a) - 0.034,
            0.052,
            0.336,
            0.415,
            0xb7783f,
            'oak',
            a,
          )
        }
        if (i === count - 1) {
          const xx = x + pitch * 0.497 * Math.cos(a),
            zz = z - pitch * 0.497 * Math.sin(a)
          part(xx, y + 0.324, zz, 0.049, 0.65, 0.15, ink, 'inside', a)
          part(xx, y + 0.666, zz - 0.04, 0.061, 0.056, 0.373, black, 'inside', a)
        }
      }
    }
    if (!j) continue
    const prior = r.arcs[j - 1]
    const threshold = (x) => (arcDepth(prior, x) + arcDepth(row, x)) * 0.5
    const aisles =
      r.id === '7200'
        ? [-4.415, 4.415]
        : r.id === '3520'
          ? [-4.691, 4.691]
          : r.id === '3210'
            ? [0]
            : banks.slice(1).map(([x], i) => (banks[i][1] + x) * 0.5)
    for (const x of aisles) {
      const front = threshold(x),
        a = Math.atan2(threshold(x - 0.23) - threshold(x + 0.23), 0.46)
      const s = Math.sin(a),
        c = Math.cos(a)
      const tread = (v, h, w, b, d, color, m) =>
        part(x + s * v, y + h, front + c * v, w, b, d, color, m, a)
      if (r.id === '7200') {
        const d = arcDepth(row, x) - front
        tread(d, 0.001, 1.156, 0.011, Math.max(0.12, 1.84 * d), 0x854742, 'carpet')
        if (j === 1) tread(-d, -rise + 0.001, 1.156, 0.01, 1.84 * d, 0x854742, 'carpet')
      }
      if (r.b === 'WMC') {
        const d = (arcDepth(row, x) - front) * Math.cos(a)
        tread(d, 0.002, 1.026, 0.012, Math.max(0.1, d * 1.985), 0x636165, 'carpet')
        tread(0.034, 0.011, 1.049, 0.022, 0.061, 0xe2dfd8, 'inside')
        tread(-0.021, -rise * 0.493, 0.193, 0.081, 0.045, 0x605c55, 'inside')
        tread(-0.048, -rise * 0.495, 0.127, 0.066, 0.02, 0xffead1, 'lit')
        continue
      }
      if (r.passage) {
        tread(0.017, 0.009, 0.763, 0.018, 0.066, 0xe3dccc, 'inside')
        tread(-0.005, -0.032, 0.757, 0.071, 0.019, 0xe7e0d0, 'inside')
        continue
      }
      if (r.b === 'ETA') {
        tread(0.045, 0.008, 1.039, 0.017, 0.088, 0xab9b85, 'vinyl')
        tread(0.034, 0.017, 1.021, 0.005, 0.014, 0x837764, 'inside')
        tread(0.02, -rise * 0.48, 1.012, rise * 0.936, 0.032, 0xb2a48a, 'inside')
      } else tread(0.047, 0.006, r.id === '7200' ? 1.173 : 0.896, 0.012, 0.064, 0xc3b29a, 'inside')
      tread(-0.028, -rise * 0.5, 0.163, 0.105, 0.055, ink, 'inside')
      tread(-0.062, -rise * 0.5, 0.078, 0.054, 0.021, 0xffcb84, 'lit')
    }
  }
}
export function seating(r, F, low, field) {
  const [, , rot, , , rise, rows] = r.fit,
    { fabric, kind } = theatreLook(r),
    { part, point } = F
  if (r.arcs) return fanSeating(r, F, low, field, fabric)
  if (kind === 'horseshoe') return horseshoe(r, F, field, fabric)
  const widths = rows.map(([, l, h]) => h - l).sort((a, b) => a - b)
  const median = widths[Math.floor(widths.length / 2)]
  const blond = kind === 'timber',
    blu = r.b === 'BLU'
  const wide = blond || median > 12.86 || r.id === 'C9002'
  const split = blu
    ? 4.086
    : r.id === '10081'
      ? 5.327
      : r.id === '10041'
        ? 4.933
        : Math.min(5.14, median * 0.225)
  for (let [j, [z, l, h]] of rows.entries()) {
    const y = low + j * rise
    const margin = blond ? (blu ? 0.54 : 1.134) : rise ? 1.19 : 1.075
    const sections = wide
      ? [
          [l + margin, -split - 0.55],
          [Math.max(l + margin, -split + 0.55), Math.min(h - margin, split - 0.55)],
          [split + 0.55, h - margin],
        ]
      : [[l + margin, h - margin]]
    for (let [bank, [a, b]] of sections.entries()) {
      let n = Math.floor((b - a) / 0.545)
      if (r.id === '7618') n = 16
      if (kind === 'benches') n = 10
      if (blond) {
        if (bank === 1) n = blu ? 12 : r.id === '10081' ? 17 : 15
        else {
          n = Math.floor((b - a) / 0.556)
          if (bank === 0) a = b - n * 0.567
          else b = a + n * 0.567
        }
      }
      if (r.b === 'DFA') {
        const outer = [6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 6][j]
        n = bank === 1 ? (j >= 2 && j <= 9 ? 16 : 15) : outer
        if (bank === 0) a = b - 0.553 * n
        if (bank === 2) b = a + 0.553 * n
      }
      if (n < 1) continue
      const gap = (b - a) / n,
        m = (a + b) / 2,
        [px, pz] = point(m, z)
      part(m, y + 0.256, z, b - a, 0.075, 0.108, black)
      block(px, y + 0.48, pz, b - a, 0.96, 0.57, rot)
      if (kind === 'benches') {
        part(m, y + 0.753, z - 0.336, b - a, 0.054, 0.427, 0xe3dfd3)
        part(m, y + 0.53, z - 0.529, b - a, 0.35, 0.049, 0xbcbab0)
      }
      for (let k = 0; k < n; k++) {
        const x = a + (k + 0.5) * gap
        chair(
          F,
          r,
          field,
          x,
          y,
          z,
          0,
          kind === 'benches' ? Math.min(gap, 0.531) : gap,
          fabric,
          true,
          kind !== 'benches',
        )
        if (blond && ((k + j) % 3 === 0 || k === n - 1)) floorVent(F, x + gap * 0.433, y, z + 0.222, 0)
        if (k === n - 1 && kind !== 'benches') {
          part(x + gap * 0.5, y + 0.324, z, 0.041, 0.65, 0.15, ink)
          part(x + gap * 0.5, y + 0.666, z - 0.052, 0.061, 0.056, 0.373, black)
        }
      }
    }
    if (rise) {
      const aisles = wide ? [-split, split] : [l + 0.56, h - 0.56]
      for (const side of aisles) {
        if (side < l + 0.35 || side > h - 0.35) continue
        const yy = j ? (rows[j][0] + rows[j - 1][0]) * 0.5 : z - 0.48
        if (blond) {
          if (j)
            for (let k = 0; k < 3; k++)
              part(side, y + 0.006, z - 0.488 + k * 0.017, 0.976, 0.012, 0.009, 0x91887c)
          continue
        }
        part(side, y + 0.005, yy + 0.007, 0.942, 0.013, 0.087, 0xc3b29a)
        if (j) {
          part(side, y - 0.106, yy - 0.025, 0.19, 0.112, 0.046, ink)
          part(side, y - 0.105, yy - 0.054, 0.099, 0.061, 0.022, 0xffcb84, 'lit')
        }
      }
    }
  }
}
