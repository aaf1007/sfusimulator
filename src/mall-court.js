// East and west approaches to Convocation Mall. Coordinates refer to the
// paving and planting beds visible on the 2021 fall orthophoto.
import {
  PI,
  TAU,
  box,
  beam,
  wall,
  slab,
  cyl,
  stair,
  spot,
  metal,
  blob,
  rand,
  leaves,
  tint,
  seedFor,
} from './kit.js'
import { block } from './space.js'
import { benches, deciduous } from './garden.js'

const steel = 0xb6b6ae,
  trim = 0x817e78,
  concrete = 0xb9b6ac
const stage = -5.08,
  square = -6
function sit(x, y, z, angle, desk = false) {
  benches.push({ x, y: y + 1.181, z, angle, outdoor: true, desk })
}

// Powder-coated folding chairs with a curved slatted back, angled braces
// and two continuous bent-tube skids. The legs cross at the pivot.
function chair(x, y, z, a, paint) {
  const s = Math.sin(a),
    c = Math.cos(a)
  const point = (u, h, v) => [x + u * c + v * s, y + h, z - u * s + v * c]
  const bar = (p, q, r = 0.012, col = paint) => beam(point(...p), point(...q), r, col, 'plain', r, 5)
  for (let i = 0; i < 5; i++) {
    box(...point(0, 0.449, 0.082 * i - 0.154), 0.431, 0.029, 0.075, paint, 'plain', a)
  }
  for (let k of [-1, 1]) {
    const u = k * 0.203
    bar([u, 0.021, -0.253], [u, 0.45, 0.18])
    bar([u, 0.021, 0.217], [u, 0.443, -0.179])
    bar([u, 0.437, 0.091], [u, 0.847, 0.249])
    bar([u, 0.018, -0.253], [u, 0.017, 0.217])
    bar([u, 0.229, -0.032], [u * 1.084, 0.229, -0.032], 0.019, steel)
    for (let j = 0; j < 2; j++) {
      const h = 0.717 + 0.092 * j
      box(
        ...point(0.105 * k, h, 0.198 + 0.035 * j),
        0.219,
        0.077,
        0.026,
        paint,
        'plain',
        a + 0.099 * k,
        0.314,
      )
    }
  }
  bar([-0.203, 0.358, -0.089], [0.203, 0.358, -0.089])
  spot(x, y, z, 1.055, 0.91, a)
  block(x, y + 0.407, z, 0.438, 0.814, 0.486, a)
  sit(x, y, z, a, true)
}
function bistro(x, z, a, n = 3) {
  const y = stage
  cyl(x, y + 0.043, z, 0.2, 0.213, 0.07, 0x4b5453, 'plain', 10)
  cyl(x, y + 0.379, z, 0.046, 0.048, 0.721, 0x575557, 'plain', 8)
  cyl(x, y + 0.711, z, 0.366, 0.337, 0.029, 0x6a6862, 'plain', 18)
  cyl(x, y + 0.745, z, 0.371, 0.373, 0.042, 0xd2d1c6, 'plain', 24)
  block(x, y + 0.412, z, 0.601, 0.825, 0.601)
  for (let i = 0; i < n; i++) {
    const b = a + (TAU * i) / n,
      d = 0.578 + i * 0.032
    chair(
      x + d * Math.sin(b),
      y,
      z + d * Math.cos(b),
      b + rand(-0.21, 0.21),
      i % 2 ? 0xea3541 : 0xffbc1f,
    )
  }
  spot(x, y, z, 1.972, 1.978)
}
function booth(x) {
  const z = -11.528,
    y = stage
  for (let side of [-1, 1]) {
    const u = x + 1.728 * side
    wall(u, y + 0.219, z, 2.866, 0.362, 0.762, 0x574f49, 'plain')
    wall(u, y + 0.985, z - 0.364, 2.894, 1.329, 0.101, 0x564539, 'plain')
    for (let j = 0; j < 12; j++) {
      const col = j % 3 ? 0xc18450 : 0xe39855
      box(u, y + 0.489 + j * 0.102, z - 0.185 - j * 0.006, 2.876, 0.098, 0.144, col, 'cedar', 0, -0.057)
    }
    for (let j = 0; j < 6; j++)
      box(
        u,
        y + 0.451,
        z - 0.061 + j * 0.093,
        2.919,
        0.067,
        0.086,
        j === 1 ? 0xc68b4e : 0xb5763e,
        'cedar',
      )
    for (let j = 0; j < 3; j++)
      box(u, y + 0.197 + j * 0.091, z + 0.396, 2.918, 0.088, 0.036, 0xb77943, 'cedar')
    for (let k of [-1, 1])
      box(u + k * 1.474, y + 0.894, z - 0.296, 0.039, 1.561, 0.124, 0x353634, 'plain')
    for (let i = -1; i <= 1; i++) sit(u + i * 0.863, y, z + 0.177, PI)
    spot(u, y, z, 4.357, 1.756)
  }
}

// Separate the pale granite cap and exposed aggregate walls. Plant groups
// have a dense core with individual leaves and a few taller shoots.
export function planter(x, z, w, d, base, top, shrubs = true) {
  const h = top - base
  // At the stair landings the rim projects over the path at eye level.
  const rim = h > 1.68 ? 0.046 : 0
  box(x, base + h / 2, z, w, h, d, concrete, 'aggregate')
  block(x, base + h / 2, z, w + rim, h, d + rim)
  box(x, base + 0.121, z, w + 0.029, 0.19, d + 0.028, trim)
  box(x, top - 0.067, z, w + 0.046, 0.149, d + 0.046, 0xccc8c1, 'aggregate')
  box(x, top + 0.014, z, w - 0.232, 0.029, d - 0.231, 0x42382a, 'plain')
  if (!shrubs) return
  const nx = Math.ceil((w - 0.293) / 0.719),
    nz = Math.ceil((d - 0.293) / 0.719)
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const u = x + ((i + 0.5 - nx * 0.5) * (w - 0.337)) / nx,
        v = z + ((j + 0.5 - nz * 0.5) * (d - 0.337)) / nz
      const radius = rand(0.348, 0.572),
        height = rand(0.178, 0.487)
      const color = [0x656f36, 0x43552a, 0x648334, 0x788a40, 0x4a652e][(i + j * 2) % 5]
      blob(
        u,
        top + height * 0.503,
        v,
        radius,
        height * 0.784,
        radius * 0.945,
        color,
        'shrub',
        1,
        i,
        0.083,
      )
      for (let k = 0; k < 7; k++) {
        const a = k * 2.399963
        const r = rand(0.161, 0.421)
        leaves(
          u + r * Math.sin(a),
          top + height * 0.74,
          v + r * Math.cos(a),
          rand(0.423, 0.768),
          height * 2,
          tint(color, rand(1.091, 1.97)),
          a,
          -0.62,
          rand(-0.88, 0.88),
        )
      }
    }
}
export function plinth(x, z, length, side, dir) {
  // Each slatted platform has a planting pocket at one end, on alternate sides.
  const y = square,
    depth = 2.593,
    planterX = x + dir * (length * 0.5 - 1.278)
  wall(x, y + 0.174, z, length - 0.29, 0.348, depth - 0.139, 0x777674)
  for (let s of [-1, 1])
    box(x + s * (length * 0.5 - 0.09), y + 0.202, z, 0.16, 0.404, depth, concrete, 'stone')
  for (let i = 0; i < 24; i++) {
    const pocket = i > 5 && i < 21
    const v = z + side * (i - 11.5) * 0.106
    const d = pocket ? 2.439 : 0
    box(
      x - dir * d * 0.5,
      y + 0.414,
      v,
      length - d,
      0.092,
      0.099,
      i % 3 === 1 ? 0xb6865b : 0xc59766,
      'cedar',
    )
  }
  wall(x, y + 0.316, z, length, 0.272, depth, 0x9c7551, 'cedar')
  planter(planterX, z + side * 0.141, 2.402, 1.616, y + 0.33, y + 0.883)
  const seatCount = Math.floor((length - 0.027) / 0.876)
  for (let i = 0; i < seatCount; i++) {
    const p = x + (i + 0.5 - seatCount / 2) * 0.876
    sit(p, y, z - side * 1.029, side < 0 ? PI : 0)
    if (Math.abs(p - planterX) > 1.6) sit(p, y, z + side * 1.029, side > 0 ? PI : 0)
  }
  spot(x, y, z, length * 1.286, depth * 1.55)
}

function rail(x1, x2, z) {
  const y1 = square + 0.943,
    y2 = stage + 0.943
  const p = [x1, y1, z],
    q = [x2, y2, z]
  beam(p, q, 0.033, steel)
  for (let k of [0, 1]) {
    const dir = k === 0 ? -1 : 1,
      point = k === 0 ? p : q
    const [x, y] = point
    beam(point, [x + dir * 0.379, y, z], 0.033, steel)
    beam([x + dir * 0.379, y, z], [x + dir * 0.379, y - 0.142, z], 0.033, steel)
    beam([x, y, z], [x, y - 1.067, z], 0.028, steel)
  }
  block((x1 + x2) / 2, stage - 0.043, z, x2 - x1 + 0.706, 1.86, 0.049)
}
function west() {
  slab(-233.4425, square, 0, 21.115, 37, 0xc9c6be, 'deckTile', 0.53)
  stair(-222.1675, 0, square, stage, 1.435, 37, 'x', 5, 0xc9c8c0)
  for (let s of [-1, 1]) {
    const z = s * 6.787 - 0.361
    planter(-222.126, z, 3.052, 2.806, square, stage + 0.034)
    deciduous(-222.032, stage + 0.069, z, 3.161, 0x799647, true)
    rail(-222.885, -221.45, s * 5.134 - 0.361)
    planter(-216.551, s * 11.547 - 0.44, 9.914, 5.731, square, -3.341)
    deciduous(-219.677, -3.322, s * 10.391 - 0.43, 3.477, s < 0 ? 0xa19d42 : 0xc3762e)
    deciduous(-214.793, -3.322, s * 10.812 - 0.437, 4.238, 0x658343, true)
    box(-233.145, -5.989, s * 4.299 - 0.48, 20.026, 0.016, 0.427, 0xccc3af, 'tile')
  }
  for (let x of [-237.404, -229.081]) box(x, -5.987, -0.32, 0.806, 0.019, 30.575, 0xe3d8c8, 'tile')
}
function east() {
  const ax = -124.407,
    bx = -122.605,
    back = -130.102,
    depth = 8.242,
    offset = -0.567
  const landingX = (back + ax) / 2,
    span = ax - back
  slab(landingX, stage, offset, span, depth * 2, 0xb2a19c, 'mallPavers', 1.15)
  stair((ax + bx) / 2, offset, stage, square, bx - ax, depth * 2, 'x', 6, 0xc2c0b8)
  slab((bx - 95) / 2, square, 0, -95 - bx, 38, 0xd4d1c8, 'deckTile', 0.504)
  for (let s of [-1, 1]) {
    // Turns at both ends of the stair continue across the width of the
    // little landing. Each return tread widens by one going.
    for (let k = 0; k < 6; k++) {
      const top = stage - ((stage - square) * k) / 6
      const h = (bx - ax) / 6
      const w = span + (k + 1) * h
      const z = offset + s * (depth + (k + 0.5) * h)
      slab(back + w * 0.5, top, z, w, h + 0.001, 0xbcbab3, 'stone', 1.116)
      box(back + w * 0.5, top - 0.04, z + h * 0.499 * s, w, 0.038, 0.013, 0x6b6965, 'plain')
      // Continue each east-facing tread around the corner until it
      // meets the matching return. A flat infill left a drop up to 77 cm.
      if (k > 0) {
        const end = offset + s * (depth + k * h * 0.5)
        slab(back + w - h / 2, top, end, h, k * h, 0xbcbab3, 'stone', 1.116)
      }
    }
    const start = depth + bx - ax,
      mid = (19 + start) / 2
    slab((back + bx) / 2, square, mid * s + offset, bx - back, 19 - start, 0xd4d1c8, 'deckTile', 0.494)
    planter(-135.212, offset + s * 11.695, 10.431, 6.861, square, -3.351)
    deciduous(-131.732, -3.333, offset + s * 9.923, 3.829, 0x809473, true)
    deciduous(-137.59, -3.333, offset + s * 10.421, 3.876, 0x9ba54b)
    plinth(-116.432, -0.609 + s * 8.056, 4.961, s, -s)
    plinth(-101.292, -0.609 + s * 8.056, 7.411, s, -s)
    box(-110.385, -5.986, s * 11.491 - 0.359, 30.88, 0.018, 0.24, 0x888680, 'plain')
  }
  for (let t of [-122.108, -113.565, -105.404, -97.149]) {
    box(t, -5.987, -0.4, 0.709, 0.018, 22.402, 0xb6aa96, 'tile')
  }
  box(-109.134, -5.99, -4.563, 26.095, 0.017, 0.613, 0xb9ac9f, 'tile')
  box(-109.134, -5.99, 3.59, 26.095, 0.017, 0.613, 0xb9ac9f, 'tile')
}
export function mallCourt() {
  seedFor('Convocation Mall')
  slab(-175.776, stage, 0, 91.348, 39.4, 0xb2a19c, 'mallPavers', 1.15)
  west()
  east()
  for (const x of [-187.5174, -162.8286]) booth(x)
  for (const spec of [
    [-205.441, -2.83, 0.821, 4],
    [-201.776, -4.932, 0.345],
    [-199.94, -2.517, -0.426, 2],
    [-193.126, 3.56, -0.31],
    [-188.26, 4.414, 0.312, 4],
    [-189.706, 7.914, 1.228],
    [-171.653, 5.809, 1.583, 2],
    [-168.911, 3.778, 0.279],
    [-161.557, -5.929, 1.181, 4],
    [-158.961, -8.254, -0.41],
    [-156.736, -5.166, 0.19],
    [-151.224, 4.515, 0.614, 2],
  ])
    bistro(...spec)
}
