import { onFlight, saywell } from './flights.js'
import { atElevator } from './elevators.js'
import { passagesAt } from './passages.js'
import { mountPassages, mountExit } from './passage-doors.js'
import { shaftsAt } from './stair-map.js'
import { atriumCeiling, atriumEdge } from './blusson.js'
import { cutLibrary } from './library-stairs.js'
import { PI, TAU, box, cyl, polygon, metal, beam, blob, spot, rand } from './kit.js'
import { inPolygon } from './space.js'
import { commonWindow } from './windows.js'
import { addLight } from './illumination.js'
import { bulletin, campusBanner, floorPlate } from './notices.js'

const ash = 0x3b3936,
  steel = 0x57585a,
  brass = 0xb7ab8b,
  cream = 0xe7d8bb
export function ceilingHeight(p) {
  if (p.key === 'TC-03') return 3.72
  if (p.key === 'DC-200') return 7.932
  if (p.key === 'LDC-01' || p.key === 'LDC-00') return 10.86
  if (p.key === 'LDC-02') return 6.998
  if (p.areas.some((q) => q.type === 'Gymnasium' || q.type.startsWith('Swimming'))) return 7.45
  if (p.code === 'GAM') return 4.36
  if (['BLU', 'SWH', 'DC', 'FPGH'].includes(p.code)) return 3.93
  if (p.code === 'SUB' || p.key === 'AQ-03') return 3.56
  return 3.15
}
function spec(p) {
  const { code, key } = p
  const aq = code === 'AQ',
    mall = code === 'WMC',
    library = code === 'LIB'
  const classic = aq || code === 'RCB' || ['SCK', 'SCC', 'SCP', 'SCB', 'SH'].includes(code)
  const west = mall || code === 'MBC' || code === 'TC' || code === 'LDC'
  const newHall = ['BLU', 'SWH', 'GAM', 'FPGH', 'DC', 'SUB', 'DAC'].includes(code)
  const student = code === 'SUB'
  let trim = 0x4d4e4d,
    paint = 0xddd7cb,
    graphic = '#a82734',
    base = 0xb3aca0,
    floor = 'terrazzo'
  if (code === 'HAL') {
    base = 0x767471
    paint = 0xf0ece0
    trim = 0x786552
    floor = 'carpet'
  }
  if (library) {
    base = 0x8b877e
    floor = 'carpet'
    trim = 0x5a4637
    graphic = '#24675f'
  }
  if (classic) {
    base = 0xba6c4b
    floor = 'quarry'
    trim = 0x473729
    paint = 0xd5c8ac
  }
  if (key === 'AQ-03') {
    base = 0xb56244
    floor = 'aqTile'
  }
  if (key === 'RCB-07') {
    trim = 0x96232a
    graphic = '#972334'
  }
  if (key === 'RCB-08') {
    trim = 0x265774
    graphic = '#245374'
    base = 0x8e867b
  }
  if (code === 'EDB') {
    base = 0x85877c
    floor = 'carpet'
    trim = 0x356362
    graphic = '#265958'
  }
  if (west) {
    base = 0xb1a393
    trim = 0x474c4e
    paint = 0xd5cbbb
  }
  if (mall) {
    graphic = '#692337'
    base = 0xa89b8b
  }
  if (student) {
    base = key === 'SUB-1000' ? 0x827e79 : 0x474649
    trim = 0x393b3b
    paint = 0xf2f0ec
    graphic = '#16616f'
  }
  if (['SWH', 'BLU'].includes(code)) {
    base = 0xa7a59e
    paint = 0xe0d7c4
    trim = 0x989184
  }
  if (code === 'ASB' || code.startsWith('TASC')) {
    base = 0x9d9a8e
    trim = 0x384f58
    graphic = '#266377'
  }
  if (code === 'DAC' || code === 'FPGH') {
    base = 0xa77a4b
    floor = 'parquet'
    trim = 0x5c4435
  }
  if (code === 'DFA') {
    base = 0x70414a
    floor = 'carpet'
    trim = 0x473430
  }
  return {
    code,
    key,
    aq,
    classic,
    west,
    mall,
    library,
    newHall,
    student,
    trim,
    paint,
    graphic,
    base,
    floor,
    high: ceilingHeight(p),
  }
}
function stretches(chain) {
  const out = []
  for (let i = 1; i < chain.length; i++) {
    let [x, z] = chain[i - 1],
      [u, v] = chain[i]
    let len = Math.hypot(u - x, v - z)
    if (len > 0.01) out.push([(x + u) / 2, (z + v) / 2, len, Math.atan2(z - v, u - x)])
  }
  return out
}
const clear = (plan, x, z) => plan.halls.some((p) => inPolygon(x, z, p))

function fixture(x, z, S, angle) {
  const { high: h, classic, library, newHall, key, student } = S
  if (student) {
    cyl(x, h - 0.095, z, 0.289, 0.295, 0.153, steel, 'inside', 18)
    cyl(x, h - 0.183, z, 0.265, 0.272, 0.026, 0xfff5e2, 'lit', 18)
    addLight(x, z, 3.956, 3.956, 0.8)
  } else if (library) {
    box(x, h - 0.079, z, 2.474, 0.156, 0.324, 0x645f56, 'inside', angle)
    box(x, h - 0.143, z, 2.34, 0.092, 0.25, 0xfff3d7, 'lit', angle)
    box(x, h - 0.196, z, 2.37, 0.012, 0.019, 0xceccb3, 'inside', angle)
  } else if (newHall) {
    box(x, h - 0.096, z, 3.535, 0.191, 0.129, 0x6f6d68, 'inside', angle)
    box(x, h - 0.201, z, 3.445, 0.028, 0.092, 0xfff5d9, 'lit', angle)
    addLight(x, z, 3.87, 3.42, 1.12)
  } else if (classic || S.west) {
    const wide = key === 'AQ-03' ? 1.112 : 0.51
    box(x, h - 0.053, z, 1.289, 0.101, wide + 0.096, 0x68675d, 'inside', angle)
    box(x, h - 0.118, z, 1.208, 0.043, wide, 0xffedc7, 'lit', angle)
    for (let q of [-1, 1])
      box(
        x + q * wide * 0.299 * Math.sin(angle),
        h - 0.145,
        z + q * wide * 0.299 * Math.cos(angle),
        1.219,
        0.014,
        0.027,
        0xd9d2bc,
        'inside',
        angle,
      )
  } else {
    box(x, h - 0.044, z, 1.227, 0.094, 0.62, 0x797568, 'inside', angle)
    box(x, h - 0.096, z, 1.16, 0.025, 0.578, 0xfff6e6, 'lit', angle)
  }
}
// The original AQ has transverse concrete bays and two rows of light
// against the walls. Follow the changes of width at the lecture theatres.
function quadGalleries(p, h) {
  const runs = [
    [-67.92, -64.5, 64.62, true],
    [66.58, -64.5, 62.5, true],
    [-56.217, -49.1, 55.6, false],
    [-66.23, -61.62, 63.8, false],
    [66.639, -64.2, 63.5, false],
    [77.741, 65.37, 140.16, true],
  ]
  for (let [axis, lo, hi, across] of runs) {
    const yaw = across ? 0 : PI / 2
    for (let j = lo; j <= hi; j += 3.045) {
      const point = (u, v) => (across ? [u, axis + v] : [axis + v, u])
      if (!clear(p, ...point(j, 0))) continue
      function width(dir) {
        let t = 0
        while (t < 8.3 && clear(p, ...point(j, (t + 0.16) * dir))) t += 0.16
        return t
      }
      const a = width(-1),
        b = width(1),
        widthM = a + b
      if (widthM < 1.11) continue
      const [x, z] = point(j, (b - a) / 2)
      box(x, h - 0.207, z, 0.386, 0.414, widthM + 0.136, 0xa69b89, 'cast', yaw)
      box(x, h - 0.416, z, 0.315, 0.024, widthM - 0.01, 0x81796a, 'cast', yaw)
      const rails = widthM < 3.82 ? [(b - a) * 0.5] : [-a + 0.533, b - 0.533]
      for (let t of rails) {
        const [u, v] = point(j + 1.522, t)
        if (!clear(p, u, v)) continue
        box(u, h - 0.179, v, 3.123, 0.391, 0.318, 0x704d36, 'veneer', yaw)
        box(u, h - 0.388, v, 2.87, 0.109, 0.144, 0x4c443d, 'inside', yaw)
        box(u, h - 0.444, v, 2.721, 0.046, 0.123, 0xffdc9e, 'lit', yaw)
        addLight(u, v, 4.618, 3.2, 1.03, yaw)
      }
    }
  }
  return (x, z) =>
    runs.some(([q, a, b, across]) => {
      const u = across ? x : z,
        v = across ? z : x
      return u >= a && u <= b && Math.abs(v - q) < 4.237
    })
}
function covering(p, S) {
  const { base, floor, high, classic, newHall, library } = S
  const custom = S.key === 'AQ-03' ? quadGalleries(p, high) : null
  let spacing = library ? 3.33 : newHall ? 3.512 : 3.67
  const openings = shaftsAt(p.key)
  function cut(poly, ceiling = false) {
    if (library) return cutLibrary(poly)
    if (p.code === 'BLU' && ceiling) poly = atriumCeiling(poly)
    if (!openings.length) return poly
    const holes = openings
      .filter((f) => f.corners.every(([x, z]) => inPolygon(x, z, poly)))
      .map((f) => f.corners)
    if (p.key === (ceiling ? saywell.bottom : saywell.top)) {
      const { x, z, endX, width } = saywell,
        side = width / 2 + 0.048
      const ring = [
        [x, z - side],
        [endX, z - side],
        [endX, z + side],
        [x, z + side],
      ]
      if (ring.every(([u, v]) => inPolygon(u, v, poly))) holes.push(ring)
    }
    return [...poly, ...holes]
  }
  for (const poly of p.section?.floor || p.halls) polygon(cut(poly), -0.011, base, floor)
  for (let poly of p.section?.ceiling || p.halls) {
    const rotunda = p.key === 'TC-03'
    const skylight = () =>
      Array.from({ length: 64 }, (_, i) => [
        -278.25 + 5.057 * Math.sin((i * TAU) / 64),
        -0.311 + 5.057 * Math.cos((i * TAU) / 64),
      ])
    const lid = rotunda ? [poly[0], skylight()] : cut(poly, true)
    polygon(
      lid,
      high,
      classic ? 0xbcb39f : newHall ? 0xb3aea5 : 0xe1ded3,
      classic || newHall ? 'cast' : 'plaster',
    )
    const xs = poly[0].map((v) => v[0]),
      zs = poly[0].map((v) => v[1])
    const x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      z0 = Math.min(...zs),
      z1 = Math.max(...zs)
    for (let x = x0 + 1.754; x < x1; x += spacing)
      for (let z = z0 + 1.683; z < z1; z += spacing) {
        if (
          !inPolygon(x, z, lid) ||
          custom?.(x, z) ||
          (rotunda && Math.hypot(x + 278.25, z + 0.311) < 6.56)
        )
          continue
        if (p.key === 'WMC-02' && x > -327 && (z > 10.38 || x > -263)) continue
        if (p.code === 'SWH' && Math.abs(x - 85.12) < 7.13 && Math.abs(z + 69.676) < 1.981) continue
        if (
          (p.code === 'LDC' || p.code === 'EDB' || p.key === 'WMC-02') &&
          p.areas.some((a) => a.label && inPolygon(x, z, a.p))
        )
          continue
        let a = 0
        if (!inPolygon(x + 0.99, z, poly) || !inPolygon(x - 0.99, z, poly)) a = PI / 2
        fixture(x, z, S, a)
      }
  }
}
function frosted(F, w, h = 2.56, offset = 0.21, timber = false) {
  const { part, point } = F,
    post = timber ? 0x986746 : 0x4a5153,
    m = timber ? 'veneer' : 'inside'
  const count = Math.ceil(w / 1.546),
    axis = offset + h / 2
  part(0, axis, 0.09, w, h, 0.038, 0xa8b7b3, 'frosted')
  for (let v of [offset, offset + h, offset + h * 0.832])
    part(0, v, 0.133, w + 0.04, 0.059, 0.079, post, m)
  for (let i = 0; i <= count; i++) {
    const dx = (i / count - 0.5) * w
    part(dx, axis, 0.136, 0.064, h + 0.086, 0.107, post, m)
    if (i % 3 === 0) {
      const [x, z] = point(dx, 0.15)
      addLight(x, z, 3.11, 3.15, 0.52, 0, 2)
    }
  }
  if (offset > 0.38) part(0, offset - 0.088, 0.181, w + 0.067, 0.134, 0.352, 0xcac3b4, 'cast')
}
function closedDoor(F, w, S) {
  const { part } = F,
    frame = S.classic ? 0x5f4836 : S.trim
  const finish = S.newHall ? 0xc8905d : S.library ? 0x945f3b : 0xae774b
  part(0, 1.168, 0.111, 1.213, 2.336, 0.124, frame)
  part(0, 1.121, 0.174, 1.044, 2.241, 0.031, finish, 'veneer')
  part(0.292, 1.478, 0.193, 0.201, 0.929, 0.019, 0x46453d)
  part(0.292, 1.478, 0.207, 0.153, 0.866, 0.024, 0x72858b, 'frosted')
  part(0.39, 0.974, 0.214, 0.088, 0.227, 0.045, brass)
  part(0.32, 0.993, 0.271, 0.193, 0.036, 0.031, 0xc3c0af)
  part(0, 0.115, 0.196, 1.046, 0.218, 0.03, 0x948e7f)
  part(0.877, 1.511, 0.121, 0.379, 0.198, 0.056, 0x292d2e)
  part(0.877, 1.547, 0.155, 0.302, 0.079, 0.015, 0xcabca5)
  for (let j = 0; j < 3; j++) part(0.841, 1.485 - j * 0.021, 0.154, 0.23, 0.008, 0.011, 0xddd8cb)
}
function lockers(F, w, S) {
  const { part } = F
  const count = Math.max(4, Math.floor((w - 0.34) / 0.34))
  for (let i = 0; i < count; i++) {
    const v = (i - (count - 1) / 2) * 0.34
    const c = [0x685353, 0x515b60, 0xaf9a72, 0x748789][(i % 2) + (S.classic ? 0 : 2)]
    part(v, 0.976, 0.134, 0.338, 1.95, 0.152, c)
    for (let j = 0; j < 2; j++) {
      let y = 0.55 + j * 0.914
      part(v, y, 0.218, 0.32, 0.892, 0.035, c, 'cast')
      part(v - 0.107, y + 0.035, 0.246, 0.047, 0.139, 0.025, ash)
      part(v, y + 0.396, 0.246, 0.097, 0.052, 0.026, 0xc1bca8)
      for (let n = 0; n < 3; n++) part(v, y + 0.247 + n * 0.027, 0.241, 0.168, 0.012, 0.015, steel)
    }
  }
  part(0, 0.043, 0.134, count * 0.34, 0.086, 0.198, ash)
}
function clockBay(F, S, len) {
  const { part } = F
  part(0, 1.527, 0.093, len - 0.097, 2.979, 0.061, S.classic ? 0xbb8a5e : 0xd5aa7a, 'veneer')
  part(0, 2.928, 0.197, len - 0.105, 0.165, 0.279, ash)
  part(0, 2.838, 0.238, len * 0.91, 0.029, 0.108, 0xffd894, 'lit')
  for (let q of [-1, 1]) part(q * (len / 2 - 0.15), 1.585, 0.182, 0.125, 3.15, 0.245, 0xa19382, 'cast')
}
function inset(p, S, x, z, len, a) {
  let q = null
  if (S.key === 'AQ-03') {
    if (Math.abs(x + 54.643) < 0.146 && len > 13 && z < 45 && Math.sin(a) < -0.99)
      q = [0.153, 2.541, 1.629, 2.586]
    if (Math.abs(x - 71.86) < 0.15 && z < -28 && len > 30 && Math.sin(a) < -0.99)
      q = [-2.843, 0.781, 1.61, 2.817]
    if (Math.abs(z + 64.27) < 0.25 && Math.cos(a) < -0.98 && len > 8.01) q = [0.224, 6.6, 1.6, 2.619]
  }
  if (S.key === 'RCB-07' && Math.abs(x + 20.98) < 0.059 && len > 9 && Math.sin(a) < -0.98)
    q = [-6.739, 0.621, 1.575, 2.496]
  if (S.library && z < -53.91 && Math.cos(a) > 0.962 && len > 10 && p.key >= 'LIB-03') {
    const n = Number(p.key.split('-')[1])
    q = [-5.08 + (n - 3) * 3.91, 3.32, 1.63, 1.89]
  }
  if (S.library && z > -27 && Math.cos(a) < -0.96 && len > 10) {
    const n = Number(p.key.split('-')[1])
    if (n >= 3) q = [-5.08 + (n - 3) * 3.91, 7.92, 1.66, n > 3 ? 1.854 : 2.445]
  }
  if (S.code === 'HAL' && x < -103.48 && len > 4.244) q = [-8.839, 1.971, 1.515, 2.723]
  if (S.key === 'TC-03' && len > 10 && Math.abs(Math.sin(a)) > 0.981) {
    const west = x < -280
    return [-6.01, west ? 9.027 : 15.943, 1.808, 2.498]
  }
  if (S.key === 'SUB-3000' && z < 31.32 && Math.cos(a) > 0.93 && len > 8) q = [-6, 7.68, 3.868, 7.382]
  if (S.key === 'SUB-3000' && z > 82 && Math.cos(a) < -0.94 && len > 12) q = [-6, 3.2, 1.72, 2.72]
  if (S.key === 'SUB-5000' && x < -122 && Math.sin(a) > 0.96 && len > 6) q = [2.28, 3.55, 1.77, 2.41]
  if (S.key === 'WMC-03' && Math.abs(z + 15.54) < 0.49 && len > 10.5 && Math.cos(a) < -0.95)
    q = [-6.1, 2.92, 1.68, 2.13]
  if ((S.code === 'BLU' || S.code === 'SWH') && z > -71 && len > 8 && Math.cos(a) < -0.96)
    q = [S.key.endsWith('200') ? 3.33 : -0.41, 3.956, 1.772, 2.972]
  if (S.code === 'DC' && len > 14 && x < -624 && Math.sin(a) > 0.982) q = [-9.41, 4.89, 1.763, 2.95]
  return q
}
function keyOpen(key, x, z) {
  return (
    (key === 'LDC-00' && x < -424 && x > -467.64 && z > 63.61) ||
    (key === 'LDC-01' && x >= -509 && x < -470 && z > 31.5 && z < 61) ||
    (key === 'LDC-02' && x > -363.81 && z > 22 && z < 55)
  )
}
export function corridors(p, coordinates) {
  const S = spec(p),
    { classic, high, west, code, newHall, paint, trim } = S
  if (p.atrium) return S
  covering(p, S)
  if (p.key === 'RCB-07') {
    // The pond gallery has a charcoal walking strip, a light stone
    // reveal and a dropped light cove between the transverse beams.
    const span = 11.713
    const { part, label } = coordinates(-22.841, -89.212, -PI / 2)
    part(0, 0.001, 0, span, 0.023, 3.717, 0xb1a792, 'terrazzo')
    part(0, 0.008, 0.437, span - 0.017, 0.019, 1.959, 0x515253, 'vinyl')
    for (const s of [-1, 1]) part(0, 0.016, 0.437 + s * 0.993, span - 0.047, 0.009, 0.034, 0x86847b)
    part(0, high - 0.215, 0.312, span + 0.064, 0.377, 4.298, 0x968a76, 'cast')
    part(0, high - 0.417, -1.242, span, 0.094, 0.227, 0xb5ac93, 'cast')
    part(0, high - 0.463, -1.26, span - 0.318, 0.051, 0.079, 0xffeca9, 'lit')
    for (let i = 0; i <= 4; i++) {
      const u = 2.908 * (i - 2)
      part(u, high - 0.495, 0.305, 0.271, 0.295, 4.266, 0xada393, 'cast')
      if (!i || i === 4) continue
      part(u, 1.382, 1.739, 0.232, 2.826, 0.311, 0xbcb4a2, 'cast', 0, true)
      part(u, 0.229, 1.744, 0.264, 0.462, 0.34, 0x736f64)
      part(u, 1.417, 1.546, 0.068, 2.789, 0.078, 0x855f39, 'oak')
    }
    for (const u of [-4.322, 1.434]) {
      part(u, 1.344, 1.784, 2.667, 2.679, 0.151, 0x705237, 'veneer', 0, true)
      part(u, 0.244, 1.722, 2.672, 0.504, 0.187, 0x9e9680, 'cast')
      for (let i = -9; i <= 9; i++)
        part(u + 0.133 * i, 1.562, 1.681, 0.019, 1.981, 0.054, 0x3e3025, 'oak')
    }
    part(4.315, 2.251, 1.635, 2.398, 0.425, 0.083, 0x51473d)
    label('Images Theatre', 4.315, 2.258, 1.571, 2.283, 0.397, '#4c4237', '#fff', PI)
  }
  const passages = passagesAt(p.key)
  const doorways = p.exits ? passages.concat(p.exits) : passages
  const gallery = p.key === 'AQ-04' ? shaftsAt(p.key).map((q) => q.gallery) : []
  function opening(F, length) {
    // Keep trim, notice boards and decorative doors out of stair enclosures.
    for (let i = -2; i <= 2; i++) {
      const [x, z] = F.point(i * length * 0.221, 0.245)
      if (onFlight(p.key, x, z, 0.244) || gallery.some((g) => Math.hypot(g.x - x, g.z - z) < 2.54))
        return true
    }
    return false
  }
  let index = 0,
    maps = 0,
    banners = 0
  const maxMaps = S.key === 'AQ-03' ? 6 : 3
  const panels = []
  for (let chain of p.section?.walls || p.walls)
    for (let [x, z, len, a] of stretches(chain)) {
      if (p.key === 'TC-03' && Math.hypot(x + 278.25, z + 0.311) < 3.176) continue
      if (code === 'BLU' && atriumEdge(x, z)) continue
      if (p.section && p.key === 'SUB-1000' && x > -105 && z > 89.51) {
        const along = Math.sin(a)
        if (Math.abs(along) < 0.61 && z < 98.53) continue
        if (x < -102 && x > -104 && z < 93.94) continue
      }
      if (!clear(p, x + 0.22 * Math.sin(a), z + 0.22 * Math.cos(a))) a += PI
      const F = coordinates(x, z, a),
        { part, point } = F
      if (keyOpen(p.key, x, z)) {
        part(0, 0.124, 0, len + 0.022, 0.248, 0.136, trim, 'inside', 0, true)
        part(0, 0.583, 0, len + 0.015, 0.881, 0.042, 0x7ca2a7, 'clearRail', 0, true)
        part(0, 1.026, 0, len + 0.038, 0.063, 0.081, metal)
        const posts = Math.ceil(len / 1.525)
        for (let j = 0; j <= posts; j++)
          part(len * (j / posts - 0.5), 0.551, 0, 0.049, 0.939, 0.058, metal)
        continue
      }
      const concrete = west || S.aq || newHall
      const pier = classic ? 0xaaa08b : 0xb4ad9f
      const bay = S.key === 'AQ-03' && Math.max(Math.abs(x), Math.abs(z)) < 81
      const side = S.code === 'BLU' || S.code === 'SWH'
      const wallFinish = bay && len > 3.12 ? 'veneer' : concrete ? 'cast' : 'plaster'
      part(
        0,
        high / 2,
        0,
        len + 0.055,
        high + 0.17,
        0.129,
        wallFinish === 'veneer' ? 0xb9885b : paint,
        wallFinish,
        0,
        true,
      )
      // The SUB bridge has its own glazed bays and signs.
      if (p.key === 'SUB-4000' && x > -94) continue
      if (p.key === 'WMC-02' && x > -327.1 && z > -14) continue
      if (p.code === 'SWH' && Math.abs(z + 69.676) < 1.746 && Math.abs(x - 85.12) < 6.026) continue
      if (
        doorways.some(
          (g) =>
            Math.abs((g.x - x) * Math.sin(a) + (g.z - z) * Math.cos(a)) < 0.194 &&
            Math.abs((g.x - x) * Math.cos(a) - (g.z - z) * Math.sin(a)) < len / 2 + g.radius,
        )
      )
        continue
      if (
        len < 0.315 ||
        (p.code === 'LDC' &&
          p.areas.some((q) => q.label && inPolygon(x + 0.51 * Math.sin(a), z + 0.51 * Math.cos(a), q.p)))
      )
        continue
      part(0, 0.077, 0, len, 0.154, 0.189, bay ? 0x554c41 : 0x6b6660)
      part(0, high - 0.116, 0.07, len, 0.225, 0.14, trim, classic ? 'veneer' : 'inside')
      if (code === 'RCB' || S.library) part(0, high - 0.328, 0.08, len, 0.091, 0.117, trim)
      if (S.key === 'SUB-1000' && x > -105 && z > 89.49) continue
      if (S.key === 'SUB-3000' && x > -107.675 && z > 77.2) continue
      if (len < 1.539 || (len < 8.31 && opening(F, len))) continue
      const lift = atElevator(p.key, x, z, a, len)
      const q = !lift && inset(p, S, x, z, len, a)
      if (q) {
        const [y, c, v, h] = q
        const glassLen = Math.min(len - 0.481, 23.75)
        commonWindow(F, x, z, a, glassLen, c, y, v, h, side ? 0x956842 : 0x484847)
        if (S.key === 'RCB-07') {
          // The stone sill doubles as a continuous convector cover.
          part(0, 0.187, 0.262, glassLen + 0.082, 0.378, 0.426, 0x80766b, 'cast')
          for (let k = 0; k < 5; k++)
            part(0, 0.384, 0.216 + 0.051 * k, glassLen - 0.053, 0.027, 0.021, 0x46423b)
          part(0, 0.398, 0.471, glassLen + 0.092, 0.065, 0.089, 0x987052, 'oak')
          part(0, high - 0.399, 0.568, len, 0.084, 0.093, 0xfff2d2, 'lit')
        }
        if (len > glassLen + 2) {
          for (let j of [-1, 1])
            panels.push([point(j * (glassLen + len) * 0.25, 0), a, (len - glassLen) * 0.5])
        }
        continue
      }
      if (S.code === 'HAL' && z < -60.124 && z > -67.141) continue
      if (len < 3.04) {
        if (!lift && len > 2.32 && index % 4 === 3) closedDoor(F, len, S)
        continue
      }
      const count = Math.max(1, Math.round(len / (S.classic ? 5.818 : 5.265)))
      const d = len / count
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) * d - len / 2
        const u = t - d * 0.5
        if ((i || bay) && !(lift && atElevator(p.key, ...point(u, 0), a, 0.33))) {
          part(u, high * 0.5, 0.103, 0.327, high, 0.398, pier, 'cast')
          part(u, 0.079, 0.099, 0.355, 0.155, 0.432, 0x635e54)
          part(u - 0.08, 1.431, 0.293, 0.017, 2.76, 0.031, 0x8e8374)
        }
        panels.push([point(t, 0), a, d])
      }
    }
  const boardPts = []
  for (let [[x, z], yaw, len] of panels) {
    let F = coordinates(x, z, yaw),
      n = ++index
    const [u, v] = F.point(0, 0.719)
    if (!clear(p, u, v) || opening(F, len) || atElevator(p.key, x, z, yaw, len)) continue
    let door = p.rooms.some((r) => Math.hypot(x - r.door[0], z - r.door[1]) < 2.21)
    if (door) continue
    const spaced = boardPts.every((item) => Math.hypot(x - item[0], z - item[1]) > 19)
    if (maps < maxMaps && spaced && (n === 2 || n % 12 === 3)) {
      floorPlate(F, yaw, p, code)
      maps++
      boardPts.push([x, z])
    } else if (n % 19 === 5 && banners < 3) {
      campusBanner(F, yaw, code, p, S.graphic)
      banners++
    } else if (n % 5 === 1 && len > 3.12) {
      bulletin(F, yaw, (n + code.length) % 6)
    } else if (n % 7 === 2 && len > 3 && S.classic && S.key !== 'AQ-03' && !S.aq) {
      lockers(F, Math.min(len - 0.435, 4.33), S)
    } else if (
      ((n % 3 === 0 && newHall) || (n % 5 === 2 && !S.classic) || (n % 8 === 0 && S.aq)) &&
      len > 2.662
    ) {
      const highGlass = newHall || S.key === 'AQ-03'
      frosted(F, len - 0.49, highGlass ? 2.515 : 1.551, highGlass ? 0.274 : 0.868, newHall)
    } else if (n % 2 === 0 && !S.library) closedDoor(F, len, S)
    else if (n % 4 === 3 && (classic || newHall || S.mall) && len > 3.03) clockBay(F, S, len - 0.282)
    if (len > 4.62 && classic && n % 2)
      F.part(0, high - 0.209, 0.216, len - 0.4, 0.069, 0.144, 0xffdeab, 'lit')
  }
  mountPassages(passages, coordinates)
  for (const exit of p.exits || []) mountExit(exit, coordinates)
  return S
}
