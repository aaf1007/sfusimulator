import { blussonStairs } from './flights.js'
import { PI, beam, box, cyl, polygon, sign } from './kit.js'
import { block } from './space.js'
import { commonWindow } from './windows.js'
import { addLight } from './illumination.js'

const concrete = 0xbab5ab,
  oak = 0xb88757,
  steel = 0x665f55,
  glass = 0x91b7b6
const [lower, upper] = blussonStairs

// The west sides of the three corridor outlines follow the open edges of
// the landings. They need glass guards and a shared roof, not full walls.
export function atriumEdge(x, z) {
  return x >= 239.2 && x <= 244.8 && z > -118.35 && z < -85.56
}

export function atriumCeiling(poly) {
  const [ring, ...holes] = poly
  const start = ring.findIndex(([x, z]) => atriumEdge(x, z))
  if (start < 0) return poly
  const end = ring.findLastIndex(([x, z]) => atriumEdge(x, z))
  const soffit = [
    ...ring.slice(0, start + 1),
    [247.59, ring[start][1]],
    [247.59, ring[end][1]],
    ...ring.slice(end),
  ]
  return [soffit, ...holes]
}

function guard(x, z, u, v, y) {
  const cx = (x + u) / 2,
    cz = (z + v) / 2,
    w = Math.abs(u - x),
    d = Math.abs(v - z)
  box(cx, y + 0.524, cz, w + 0.031, 1.074, d + 0.031, glass, 'clearRail')
  block(cx, y + 0.51, cz, w + 0.082, 1.225, d + 0.082).glassTop = () => y + 1.103
  box(cx, y + 0.041, cz, w + 0.073, 0.098, d + 0.073, steel, 'inside')
  box(cx, y + 1.069, cz, w + 0.086, 0.067, d + 0.086, oak, 'oak')
  const n = Math.ceil((w + d) / 1.55)
  for (let j = 0; j <= n; j++)
    box(x + ((u - x) * j) / n, y + 0.546, z + ((v - z) * j) / n, 0.022, 1.021, 0.022, 0x71827f, 'inside')
}

function flight(f, y) {
  const { x, z, endZ, height, run, width, count } = f
  const pitch = Math.atan2(height, run),
    span = Math.hypot(height, run)
  const tread = run / count,
    rise = height / count
  for (let j = 0; j < count; j++) {
    const centre = z - (j + 0.5) * tread,
      top = y + (j + 1) * rise
    box(x, top - 0.104, centre, width, 0.207, tread + 0.004, concrete, 'cast')
    box(x, top + 0.002, centre + tread / 2 - 0.037, width - 0.042, 0.011, 0.049, steel, 'inside')
  }
  const mid = (z + endZ) / 2,
    half = y + height / 2
  box(x, half - 0.134, mid, width, 0.17, span, 0xa29888, 'cast', 0, pitch)
  const cap = (_, v) => y + 1.183 + Math.max(0, Math.min(height, ((z - v) * height) / run))
  for (const sign of [-1, 1]) {
    const edge = x + (sign * width) / 2
    box(edge, half - 0.041, mid, 0.083, 0.296, span, steel, 'inside', 0, pitch)
    box(edge, half + 0.594, mid, 0.034, 0.963, span, glass, 'clearRail', 0, pitch)
    beam([edge, y + 1.142, z], [edge, y + height + 1.142, endZ], 0.041, oak, 'oak')
    for (let i = 0; i <= count; i += 4)
      box(edge, y + i * rise + 0.554, z - i * tread, 0.039, 1.151, 0.034, steel, 'inside')
    // The landings also border the space under the rising stair. Keep
    // the side closed all the way to the lower floor.
    for (let j = 0; j < count; j++) {
      const h = rise * (j + 1) + 1.184
      block(edge, y + h / 2, z - (j + 0.5) * tread, 0.08, h, tread + 0.002).glassTop = cap
    }
  }
  block(x, half - 0.12, endZ, width, height - 0.24, 0.086)
}

function galleries(y0, y1, y2) {
  // The same gallery is visible across both floor changes. The active
  // plan supplies its walking surface just above these slab tops.
  function slab(y, x0, x1, z0, z1) {
    box((x0 + x1) / 2, y - 0.166, (z0 + z1) / 2, x1 - x0, 0.286, z1 - z0, 0xbdb7aa, 'cast')
  }
  slab(y0, 239.57, 248.86, -117.93, -86.06)
  slab(y1, 244.72, 247.72, -118.34, -85.65)
  slab(y1, 239.73, 244.72, -105.51, lower.endZ)
  slab(y2, 244.69, 247.72, -118.36, -85.56)
  slab(y2, 239.73, 244.69, -105.51, -98.43)
  slab(y2, 242.28, 244.69, -118.26, upper.endZ)
  const firstEdge = lower.x - lower.width / 2,
    secondEdge = upper.x - upper.width / 2
  guard(244.75, -85.71, 244.75, lower.endZ, y1)
  guard(242.73, -85.71, 244.75, -85.71, y1)
  guard(239.77, lower.endZ, firstEdge, lower.endZ, y1)
  guard(239.77, -105.51, secondEdge, -105.51, y1)
  guard(244.71, upper.endZ, 244.71, -118.26, y1)
  guard(242.72, -118.32, 244.71, -118.32, y1)
  guard(244.71, -85.57, 244.71, -98.91, y2)
  guard(242.73, -85.57, 244.71, -85.57, y2)
  guard(239.77, -98.91, 244.71, -98.91, y2)
  const upperGuard = -105.05
  guard(239.77, upperGuard, 244.66, upperGuard, y2)
  guard(244.66, upperGuard, 244.66, upper.endZ, y2)
  guard(242.28, upper.endZ, secondEdge, upper.endZ, y2)
  guard(242.28, upper.endZ, 242.28, -118.26, y2)
}

// The photo taken from the Blusson entrance shows a round timber
// ceiling over a horseshoe bench, open toward the garden stairs.
function liftLobby(seats) {
  const x = 248.22,
    z = -73.5,
    radius = 2.08,
    depth = 0.58
  const angle = (i) => (i * PI) / 36
  const point = (r, i) => [x + r * Math.cos(angle(i)), z + r * Math.sin(angle(i))]
  function arc(start, end, inner, outer, top, height, colour, material) {
    const ring = []
    for (let i = start; i <= end; i++) ring.push(point(outer, i))
    for (let i = end; i >= start; i--) ring.push(point(inner, i))
    polygon([ring], top, colour, material, height)
  }
  const inner = radius - depth / 2,
    outer = radius + depth / 2
  arc(1, 57, inner + 0.055, outer - 0.055, 0.118, 0.118, steel, 'inside')
  arc(1, 57, inner, outer, 0.411, 0.327, concrete, 'cast')
  arc(1, 57, inner + 0.017, outer - 0.017, 0.424, 0.016, steel, 'inside')
  for (let i = 0; i < 4; i++) {
    const r = inner + 0.016 + 0.137 * i
    arc(1, 57, r, r + 0.133, 0.459, 0.038, i % 2 ? 0xc69861 : 0xcda271, 'oak')
  }
  for (let i = 2; i < 57; i += 2) {
    const [u, v] = point(radius, i)
    block(u, 0.226, v, 0.418, 0.452, depth, PI / 2 - angle(i))
  }
  const [postX, postZ] = point(radius, 23)
  box(postX, 1.68, postZ, 0.443, 3.36, 0.458, 0xa6a49b, 'cast')
  block(postX, 1.68, postZ, 0.443, 3.36, 0.458)
  sign('Blusson Hall', postX + 0.225, 1.69, postZ, 0.415, 0.119, PI / 2, '#152942')
  sign('10000', postX + 0.225, 1.507, postZ, 0.415, 0.248, PI / 2, '#152942')
  for (const i of [3, 8, 13, 18, 28, 33, 38, 43, 48, 53]) {
    const [u, v] = point(radius, i)
    seats.push({ x: u, y: 1.18, z: v, angle: PI / 2 - angle(i), public: true })
  }

  const canopy = 2.69
  cyl(x, 3.258, z, canopy, canopy, 0.139, 0xc39968, 'oak', 72)
  cyl(x, 3.181, z, canopy - 0.048, canopy - 0.048, 0.018, 0x523926, 'inside', 72)
  for (let i = -21; i <= 21; i++) {
    const dz = 0.122 * i
    const length = 2 * Math.sqrt((canopy - 0.045) ** 2 - dz ** 2)
    box(x, 3.154, z + dz, length, 0.043, 0.109, i % 3 ? 0xbe9063 : 0xb5895a, 'oak')
  }
  for (const [dx, dz] of [
    [-1.58, 1.02],
    [0, 1.72],
    [1.58, 1.02],
    [-1.58, -1.02],
    [0, -1.72],
    [1.58, -1.02],
    [0.57, 0],
    [-0.57, 0],
  ]) {
    cyl(x + dx, 3.13, z + dz, 0.092, 0.092, 0.021, steel, 'inside', 16)
    cyl(x + dx, 3.116, z + dz, 0.066, 0.066, 0.011, 0xffefd6, 'lit', 16)
  }
  addLight(x, z, 3.56, 3.56, 1.36)
}

export function gardenAtrium(plan, coordinates, seats) {
  if (plan.key === lower.top) liftLobby(seats)
  const y1 = plan.key === lower.bottom ? lower.height : plan.key === upper.top ? -upper.height : 0
  const y0 = y1 - lower.height,
    y2 = y1 + upper.height
  const top = y2 + 3.85,
    high = top - y0
  galleries(y0, y1, y2)
  flight(lower, y0)
  flight(upper, y1)
  const west = coordinates(239.61, -101.98, PI / 2)
  const centre = y0 + high / 2
  west.part(0, centre, 0, 31.62, high, 0.127, concrete, 'cast', 0, true)
  const doors = (plan.exits || []).filter((d) => d.door.foyer.glazed)
  commonWindow(
    west,
    239.61,
    -101.98,
    PI / 2,
    31.13,
    doors.length ? 0.31 : 3.44,
    -0.886 - y0,
    centre,
    high - 0.33,
    0x845939,
    18,
    doors,
  )
  box(243.61, top + 0.056, -101.98, 8.17, 0.18, 32.99, concrete, 'cast')
  for (const z of [-117.78, -86.18]) {
    box(241.09, centre, z, 3.27, high, 0.18, concrete, 'cast')
    block(241.09, centre, z, 3.27, high, 0.18)
  }
  for (let i = 0; i <= 6; i++) {
    const z = -86.41 - i * 5.19
    box(239.98, centre, z, 0.307, high, 0.242, oak, 'oak')
    block(239.98, centre, z, 0.307, high, 0.242)
    box(243.79, top - 0.21, z, 7.79, 0.438, 0.276, concrete, 'cast')
  }
  for (const y of [y0, y1, y2]) {
    const ceiling = y + (y === y0 ? lower.height : y === y1 ? upper.height : 3.85) - 0.31
    // Inactive floors need a back wall and a short continuation of the
    // walk at each end. The active one has the actual rooms and corridor.
    if (y !== 0) {
      box(247.73, (ceiling + y) / 2, -102, 0.13, ceiling - y, 32.9, 0xd2ccc1, 'cast')
      for (const z of [-118.3, -85.66])
        box(245.2, (ceiling + y) / 2, z, 5.1, ceiling - y, 0.12, 0xb5aea1, 'cast')
    }
    box(246.19, ceiling - 0.124, -102, 1.81, 0.244, 32.54, 0xe4dfd1, 'inside')
    for (const edge of [245.05, 247.36]) {
      box(edge, ceiling - 0.052, -102, 0.48, 0.105, 32.54, oak, 'oak')
      box(edge, ceiling - 0.112, -102, 0.063, 0.027, 32.54, 0xffdfa3, 'lit')
    }
    for (let j = 0; j < 12; j++) {
      const z = -87.06 - 2.718 * j
      cyl(246.21, ceiling - 0.254, z, 0.156, 0.156, 0.025, 0xfff4d6, 'lit', 14)
      if (y === 0) addLight(246.21, z, 2.77, 3.15, 1.33)
    }
  }
}
