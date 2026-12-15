import { westPhoto, returnPanel } from './west-rooms.js'
import { inPolygon } from './space.js'
import { addLight } from './illumination.js'

const metal = 0xb9b7ad,
  cream = 0xe6e0d2,
  dark = 0x4e5154
const redTile = new Set(['5118', '5120', '6122', '7100'])
const returnBoard = new Set([
  '5120',
  '6101',
  '6122',
  '7100',
  '8104',
  '8105',
  '8106',
  '7105',
  '6136',
  '5125',
])
const projectorRoom = new Set([
  '2260',
  '2268',
  '2501',
  '2521',
  '2523',
  '2531',
  '2532',
  '3251',
  '3253',
  '3517',
  '3535',
  '5100',
  '5118',
  '5120',
  '5125',
  '6100',
  '6101',
  '6122',
  '6125',
  '6136',
  '7100',
  '7101',
  '7102',
  '7105',
])
export function seminarFinish(r) {
  const west = r.b === 'WMC'
  return {
    paint: west ? 0xeee6cd : 0xe5e0d5,
    board: west ? 0x383738 : 0x363637,
    floor: west ? 0xb6aa98 : redTile.has(r.id) ? 0xad573c : 0xb7b3a9,
    polished: true,
    display: projectorRoom.has(r.id) ? 'projector' : 'none',
    suite: true,
  }
}

// The secondary boards in these rooms are separate from the one used
// by the writing tool. Restrict them to solid uninterrupted wall bays.
export function wallBay(r, coordinates, x, z, angle, w) {
  if (w < 2.47) return
  const west = r.b === 'WMC',
    a = r.fit[2]
  const yaw = inPolygon(x + 0.128 * Math.sin(angle), z + 0.128 * Math.cos(angle), r.p)
    ? angle
    : angle + Math.PI
  const side = Math.cos(yaw - a)
  if (side > 0.77 || (r.window && Math.cos(yaw - r.window[2]) > 0.8)) return
  const { part } = coordinates(x, z, yaw)
  if (!west && (r.id === '5118' || r.id === '6136') && side > -0.6 && Math.cos(yaw) < -0.707) {
    for (let i = 0; i < Math.floor(w / 2.7); i++) {
      const u = (i + 0.5) * 2.7 - w / 2
      part(u, 1.57, 0.097, 2.16, 1.162, 0.05, metal)
      part(u, 1.57, 0.123, 2.073, 1.078, 0.02, 0xa47550, 'fabric')
    }
    return
  }
  if (westPhoto(r)) {
    if (!returnPanel(r, side, w)) return
  } else if (west) {
    if (
      w < 2.93 ||
      (side > -0.71 && (!['2531', '2532', '3253', '2523', '2260', '2268'].includes(r.id) || w < 4.55))
    )
      return
    if (['2530'].includes(r.id) || (r.id === '2523' && side < -0.7)) return
  } else {
    if (!returnBoard.has(r.id) || w < 3.16 || (side < -0.6 && r.id !== '7105')) return
    if (['5120', '7105', '6101', '6136', '7100', '8104', '8105', '8106'].includes(r.id) && w < 4.183)
      return
    if (r.id === '7105' && side < -0.71) return
  }
  const width = Math.min(w - 0.757, 8.73),
    n = Math.max(1, Math.round(width / 2.7))
  const h = 1.27,
    y = 1.583
  part(0, y, 0.096, width + 0.064, h + 0.081, 0.078, metal)
  for (let j = 0; j < n; j++) {
    const u = width * ((j + 0.5) / n - 0.5)
    part(u, y, 0.143, width / n - 0.022, h, 0.022, west ? 0x3c3a38 : 0x39383a, 'chalk')
  }
  part(0, y - h * 0.5 - 0.027, 0.168, width + 0.11, 0.055, 0.177, metal)
  if (west) part(0, 2.479, 0.127, width, 0.071, 0.094, cream)
  const c = width * 0.232
  part(c, y - h * 0.5 + 0.021, 0.211, 0.157, 0.036, 0.054, dark)
  for (let j = 0; j < 3; j++)
    part(c + 0.213 + j * 0.12, y - h * 0.5 + 0.012, 0.211, 0.088, 0.016, 0.018, cream)
}

export function seminarCeiling(r, coordinates, high) {
  const west = r.b === 'WMC'
  const [x, z, w, d] = r.usable
  const yaw = west ? -0.0062 : 0
  const { part, point } = coordinates(x, z, yaw)
  // 2 x 4 foot suspended acoustic grid. Light troffers are inset into
  // the grid and have two diffuser blades on the deep West Mall units.
  const tw = 0.6096,
    td = 1.2192
  const cols = Math.max(2, Math.floor((w + 0.05) / tw)),
    rows = Math.max(2, Math.floor((d + 0.05) / td))
  const span = tw * cols,
    depth = td * rows,
    shade = west ? 0xb4ae9f : 0xc6c3b9
  for (let j = 0; j <= cols; j++)
    part((j - cols / 2) * tw, high - 0.011, 0, 0.016, 0.019, d + 0.079, shade)
  for (let j = 0; j <= rows; j++)
    part(0, high - 0.011, (j - rows / 2) * td, w + 0.08, 0.019, 0.019, shade)
  const count = Math.min(5, Math.max(2, Math.round(span / 2.47)))
  for (let j = 0; j < rows; j++) {
    if (j % 2 !== (rows % 4 === 0 ? 0 : 1) && rows > 3) continue
    for (let i = 0; i < count; i++) {
      const k = Math.floor(((i + 0.5) * cols) / count)
      const u = (k + 0.5 - cols * 0.5) * tw,
        v = (j + 0.5 - rows * 0.5) * td
      const [a, b] = point(u, v)
      addLight(a, b, 2.35, 2.38, 1.32)
      part(u, high - 0.018, v, tw - 0.015, 0.041, td - 0.016, west ? 0x918f82 : 0xbbbab5)
      part(u, high - 0.045, v, tw - 0.092, 0.019, td - 0.073, 0xfffaed, 'lit')
      if (west) {
        for (const s of [-1, 1]) {
          part(u + tw * 0.19 * s, high - 0.081, v, 0.031, 0.074, td - 0.054, 0xa2a296)
          part(u + tw * 0.33 * s, high - 0.087, v, 0.053, 0.046, td - 0.061, 0xc4beb0)
        }
        for (let f = -4; f <= 4; f++)
          part(u, high - 0.093, v + f * 0.126, tw - 0.119, 0.063, 0.014, 0xa4a297)
      }
      if (i === count - 1 || i % 2 !== j % 2 || k + 1 >= cols) continue
      const offset = u + tw
      part(offset, high - 0.033, v + 0.301, tw - 0.011, 0.047, tw - 0.022, 0xbebdb3)
      part(offset, high - 0.058, v + 0.301, tw - 0.091, 0.033, tw - 0.122, 0x686762)
      for (let t = 0; t < 6; t++)
        part(offset, high - 0.084, v + 0.115 + t * 0.071, tw - 0.117, 0.028, 0.032, metal)
    }
  }
  if (!west && !redTile.has(r.id) && r.id !== '6136') {
    // Red border runs behind the outside seats, with a pale tile edge.
    const W = w - 0.49,
      D = d - 0.491
    for (const q of [-1, 1]) {
      part(0, 0.004, (q * D) / 2, W + 0.29, 0.006, 0.287, 0xa94436, 'vinyl')
      part((q * W) / 2, 0.004, 0, 0.289, 0.006, D - 0.286, 0xa94436, 'vinyl')
    }
  }
  if (!west && r.id === '6136') {
    for (let i of [-1, 1]) part(0, high - 0.16, i * 1.468, w, 0.294, 0.298, cream, 'plaster')
  }
}
