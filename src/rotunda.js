// Arrival court and study lounge. Coordinates retain the offsets between the
// east and west stair flights, the road bores and the centre of the oculus.
import {
  PI,
  TAU,
  box,
  wall,
  slab,
  stair,
  beam,
  sign,
  cyl,
  polygon,
  metal,
  glass,
  stone,
  lightStone,
  spot,
  blob,
  leaves,
  tint,
} from './kit.js'
import * as T from 'three'
import { group, canvasMap, addMesh } from './kit.js'
import { block, railBarrier, floor, slopedBlock } from './space.js'
import { bench, benches, bin, flowers, deciduous } from './garden.js'
import { entry, entrances } from './mall.js'
import { taskChair } from './labs.js'
import { devices } from './classrooms.js'
import { workbench, readingArea, plant } from './commons.js'
import { addLight } from './illumination.js'
import { gateway } from './gateway.js'
import { transportWalk } from './transport-walk.js'

const X = -278.25,
  Z = -0.311,
  top = -6.01,
  low = -11.758,
  concrete = 0xbab09e,
  cap = 0xd3c9b7
const frame = 0x443f39,
  rail = 0x9f9c97,
  dark = 0x242c30
const point = (r, a) => [X + Math.sin(a) * r, Z + Math.cos(a) * r]
const circle = (r, n = 64) => Array.from({ length: n }, (_, i) => point(r, (i * TAU) / n))
const rectangle = (a, b, c, d) => [
  [a, b],
  [c, b],
  [c, d],
  [a, d],
]
function rim(radius, y, h, w, colour, material, n = 48) {
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n,
      [x, z] = point(radius, a)
    box(x, y, z, 2 * radius * Math.tan(PI / n) + 0.008, h, w, colour, material, a)
  }
}
function oculus(y, inside = false) {
  const finish = inside ? 'cast' : 'stone'
  const metalFinish = inside ? 'inside' : 'plain'
  const bars = 36
  rim(3.068, y - 0.146, 0.278, 0.168, 0xa49e8f, finish)
  rim(3.038, y - 0.246, 0.107, 0.271, 0x47413a, metalFinish)
  rim(3.177, y + 0.139, 0.32, 0.42, 0x958e81, finish)
  rim(3.216, y + 0.323, 0.094, 0.554, cap, finish)
  rim(3.073, y + 3.329, 0.222, 0.209, frame, metalFinish)
  rim(3.18, y + 3.772, 0.55, 0.536, concrete, finish)
  rim(2.969, y + 1.375, 0.066, 0.08, frame, metalFinish)
  rim(2.963, y + 0.341, 0.126, 0.116, dark, metalFinish)
  for (let i = 0; i < bars; i++) {
    const a = (i * TAU) / bars
    const [x, z] = point(3.096, a)
    const [u, v] = point(2.847, a)
    box(x, y + 1.665, z, 0.543, 2.964, 0.025, 0xadc4ca, 'clearRail', a)
    box(x, y + 1.828, z, 0.045, 3.071, 0.071, metal, metalFinish, a)
    // Dropped radial fins continue through the opening in the concrete soffit.
    box(u, y + 1.044, v, 0.087, 4.563, 0.368, 0xe4e4de, finish, a)
    const [p, q] = point(2.714, a)
    box(p, y - 0.561, q, 0.091, 1.328, 0.138, 0xdedad0, finish, a)
    box(p, y - 1.195, q, 0.093, 0.094, 0.246, 0xbcb7ad, finish, a)
    const [a1, b1] = point(4.926, a),
      [a2, b2] = point(0.47, a)
    beam([a1, y + 3.977, b1], [a2, y + 5.883, b2], 0.075, 0xd0c9b7, metalFinish, 0.041, 7)
    if (i % 2 === 0) beam([u, y + 3.265, v], [a2, y + 5.799, b2], 0.063, 0xd8d0bc, finish, 0.049, 6)
  }
  // The tall central lantern sits above a square opening in a flat roof.
  rim(5.177, y + 3.844, 0.486, 0.617, 0x837764, finish)
  rim(5.391, y + 4.083, 0.126, 0.289, cap, finish)
  rim(4.941, y + 4.094, 0.295, 0.122, dark, metalFinish)
  rim(3.649, y + 4.543, 0.073, 0.075, 0x8e8b84, metalFinish)
  rim(2.305, y + 5.116, 0.066, 0.078, 0xb9b7ae, metalFinish)
  cyl(X, y + 4.928, Z, 0.51, 4.866, 1.878, 0xc6e5ec, inside ? 'frosted' : 'skylight', bars)
  cyl(X, y + 5.929, Z, 0.561, 0.61, 0.198, 0x4d5355, metalFinish, 32)
  cyl(X, y + 6.038, Z, 0.387, 0.546, 0.081, metal, metalFinish, 32)
}

// The small panels beside the openings use an original, abstract mosaic.
function artwork(side) {
  const map = canvasMap(450, 312, (ctx, w, h) => {
    const colors =
      side > 0
        ? ['#22295b', '#22546a', '#36968a', '#78af97', '#f7cf7e', '#db6e4f']
        : ['#171b43', '#29507e', '#6486be', '#945987', '#efbd9a', '#dfecf0']
    ctx.fillStyle = '#263832'
    ctx.fillRect(0, 0, w, h)
    let seed = side * 1027
    const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    for (let y = 0; y < h + 5; y += 4)
      for (let x = 0; x < w + 5; x += 4) {
        const u = x / w,
          v = y / h
        const a =
          0.731 * Math.sin(9 * u + v * 4.035) +
          0.594 * Math.cos(7 * v - 2 * u) +
          0.473 * Math.sin(u * 17.3 + v * 9.19)
        const index = Math.max(0, Math.min(5, Math.floor(2.31 + a + r() * 2.266 - 1)))
        ctx.fillStyle = colors[index]
        ctx.globalAlpha = 0.65 + 0.35 * r()
        ctx.fillRect(x + r(), y + 0.61 * r(), 3.6 + r(), 3.7 + r())
      }
  })
  return new T.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0x777777 })
}
function handrail(x1, y1, z1, x2, y2, z2) {
  const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 1.52)
  const a = [x1, y1 + 0.941, z1],
    b = [x2, y2 + 0.941, z2]
  beam(a, b, 0.034, rail, 'plain', 0.034, 8)
  railBarrier(a, b, 0.068)
  for (let j = 0; j <= n; j++) {
    const t = j / n,
      x = x1 + (x2 - x1) * t,
      y = y1 + (y2 - y1) * t,
      z = z1 + (z2 - z1) * t
    beam([x, y - 0.109, z], [x, y + 0.941, z], 0.023, rail)
  }
}
function staircase(xa, xb, ya, yb, n, centre) {
  const w = 13.306,
    run = xb - xa
  const rise = yb - ya,
    xc = (xa + xb) / 2,
    yc = (ya + yb) / 2
  stair(xc, Z, ya, yb, run, w, 'x', n, 0xc1bcb5)
  const a = Math.atan2(rise, run)
  box(xc, yc - 0.359, Z, Math.hypot(run, rise) + 0.13, 0.402, w + 0.18, concrete, 'stone', 0, 0, a)
  for (let s of [-1, 1]) {
    const z = Z + s * 6.421
    handrail(xa, ya, z, xb, yb, z)
    box(xc, yc - 0.019, Z + s * 6.665, Math.hypot(run, rise), 0.529, 0.18, cap, 'stone', 0, 0, a)
  }
  if (centre) {
    handrail(xa, ya, Z, xb, yb, Z)
    for (let s of [-1, 1])
      box(
        rise > 0 ? xb - 0.15 : xa + 0.15,
        Math.max(ya, yb) + 0.007,
        Z + s * 3.247,
        0.257,
        0.011,
        6.016,
        0xc2a054,
        'plain',
      )
  }
  for (let j = 0; j < n; j++) {
    const x = xa + ((j + 0.5) * run) / n,
      y = ya + (j * rise) / n + Math.max(0, rise / n)
    const side = rise > 0 ? -1 : 1
    for (let k = -2; k <= 2; k++) {
      // Darker granite nosings break the light treads into bays.
      const z = Z + k * 2.511
      box(
        x + side * ((run / n) * 0.5 - 0.055),
        y + 0.003,
        z,
        0.081,
        0.008,
        2.498,
        (Math.floor(j / 4) + k) % 4 ? 0x918c85 : 0xb9b0a6,
        'plain',
      )
    }
  }
}
// Below the Rotunda the east landing has just over two metres of
// clearance. A low pair of glazed doors leads to the covered south walk.
function southWalk(y) {
  const x = -259.431,
    z = 6.231
  box(x, y + 1.023, z, 2.1, 2.047, 0.139, 0x343a40, 'plain')
  for (const side of [-1, 1]) {
    const u = x + side * 0.484
    box(u, y + 0.989, z - 0.115, 0.908, 1.873, 0.051, glass, 'doorGlass')
    box(u, y + 0.129, z - 0.166, 0.921, 0.163, 0.074, rail, 'plain')
    box(u, y + 0.924, z - 0.191, 0.89, 0.062, 0.079, frame, 'plain')
    box(x + side * 0.128, y + 0.981, z - 0.245, 0.038, 0.46, 0.066, cap, 'plain')
    box(x + side * 1.057, y + 1.032, z - 0.064, 0.107, 2.066, 0.198, frame, 'plain')
  }
  box(x, y + 1.974, z - 0.074, 2.132, 0.129, 0.207, frame, 'plain')
  block(x, y + 1, z, 2.197, 2.09, 0.218)
  box(x + 2.416, y + 1.313, z + 0.031, 2.181, 0.82, 0.155, inkPlate, 'plain')
  sign('[ math west ]', x + 2.416, y + 1.445, z - 0.068, 1.858, 0.446, PI, '#26292e', '#ffffff')
  sign('WMC     /     2800', x + 2.416, y + 1.112, z - 0.071, 1.729, 0.221, PI, '#26292e', '#ffffff')
  const door = {
    level: 'WMC-02',
    title: 'Math West   /   South walk',
    x,
    z: z - 1.48,
    y,
    yaw: PI,
    width: 1.946,
    wingRooms: ['2200', '2202', '2810', '2820', '2830'],
    wingArea: '2800',
    landing: [x, 7.176, PI],
    low: true,
  }
  entrances.push(door)
}
const inkPlate = 0x26292e
function flight(s) {
  // Calibrate the transfer landing to the break in the surface model
  // above each traffic underpass. The lower flights continue under the
  // occupied level, making the whole length walkable in one scene.
  const east = s > 0
  const [start, split, first, landing, end, outside] = east
    ? [-271.35, -267.89, -266.916, -262.86, -253.95, -245.714]
    : [-286.73, -290.197, -291.25, -295.196, -302, -313.104]
  const mid = -10.167,
    high = east ? -8.577 : -8.856
  const steps = (a, b, y1, y2, n, centre = false) =>
    s > 0 ? staircase(a, b, y1, y2, n, centre) : staircase(b, a, y2, y1, n, centre)
  const level = (a, b, y) =>
    slab((a + b) / 2, y, Z, Math.abs(b - a), 13.325, 0xb9b7b2, 'deckTile', 0.362)
  steps(start, split, low, mid, 10)
  level(split, first, mid)
  steps(first, landing, mid, high, 10)
  level(landing, end, high)
  steps(end, outside, high, top, east ? 16 : 18, true)
  for (let t of [-1, 1]) {
    const z = Z + t * 6.421
    handrail(split, mid, z, first, mid, z)
    if (east && t === 1) southWalk(high)
    else handrail(landing, high, z, end, high, z)
    // Concrete cheeks under the narrow bypass and soffit beams over
    // the two landings. Each opening faces the lower court.
    const depth = Math.abs(landing - start),
      x = (start + landing) * 0.5
    // The outer end of each cheek rests on the tunnel ceiling. Only the
    // inner section beside the Rotunda can extend down to the low court.
    const side = east ? -265.07 : -293.54
    wall((start + side) / 2, -9.12, Z + t * 7.965, Math.abs(side - start), 5.505, 2.646, 0xbfb8ac, 'aggregate')
    wall((landing + side) / 2, -7.878, Z + t * 7.965, Math.abs(landing - side), 3.02, 2.646, 0xbfb8ac, 'aggregate')
    wall(
      (landing + end) / 2,
      -7.566,
      Z + t * 7.944,
      Math.abs(end - landing),
      2.563,
      2.58,
      0xb5afa4,
      'aggregate',
    )
    if (!(east && t === 1))
      box(
        (landing + end) / 2,
        high + 0.142,
        Z + t * 6.673,
        Math.abs(end - landing),
        0.415,
        0.131,
        cap,
        'aggregate',
      )
    box(x, -6.954, Z + t * 6.533, depth, 0.961, 0.228, lightStone, 'aggregate')
    const u = start - 0.047 * s,
      v = Z + 7.976 * t
    box(u, low + 0.501, v, 0.191, 1.018, 2.552, 0xb5ada2, 'aggregate')
    box(u, low + 1.011, v, 0.316, 0.114, 2.613, cap, 'aggregate')
    box(u, low + 3.961, v, 0.13, 2.816, 2.559, concrete, 'aggregate')
    const panel = addMesh(new T.PlaneGeometry(2.45, 1.563), artwork(s * t), group('out'), false, true)
    panel.position.set(u - s * 0.062, low + 1.825, v)
    panel.rotation.y = (-s * PI) / 2
  }
  for (let k = -6; k <= 6; k++) {
    const z = Z + k * 1.029
    box(
      (landing + end) / 2,
      top - 0.219,
      z,
      Math.abs(end - landing) + 0.034,
      0.367,
      0.182,
      0xd7d1c8,
      'aggregate',
    )
    if (k % 3 === 0) box((landing + end) / 2, top - 0.417, z, 2.793, 0.029, 0.096, 0xffeccb, 'lit')
  }
}

function transverseStairs(s) {
  const a = Z + 9.364 * s,
    end = Z + 18.638 * s,
    portal = Z + (s > 0 ? 13.728 : 11.192) * s
  const approach = s > 0 ? -13.386 : -12.414,
    y2 = -13.394
  const length = Math.abs(end - portal),
    fall = y2 - approach
  stair(
    X,
    (a + portal) / 2,
    s < 0 ? approach : low,
    s < 0 ? low : approach,
    Math.abs(portal - a),
    10.647,
    'z',
    s < 0 ? 4 : 11,
    concrete,
  )
  box(
    X,
    (approach + y2) * 0.5 - 0.188,
    (portal + end) / 2,
    10.647,
    0.369,
    Math.hypot(length, fall),
    0xb9b5ae,
    'deckTile',
    0,
    -s * Math.atan2(fall, length),
  )
  floor(X, (portal + end) / 2, 10.647, length, 0.5 * (approach + y2), 0, (s * fall) / length)
  for (let t of [-1, 1]) {
    const x = X + t * 5.193
    handrail(x, low, a, x, approach, portal)
    const back = x + t * 0.516
    if (s > 0) {
      wall(back, -10.367, 11.55, 0.67, 6.22, 5.2, concrete)
      wall(back, -11.56, 16.24, 0.67, 3.87, 4.24, concrete)
    } else wall(back, -10.367, (a + end) / 2, 0.67, 6.22, 9.371, concrete)
    for (let j = 0; j < 5; j++) {
      const v = a + (j + 0.44) * 1.879 * s
      box(x + t * 0.146, v > 13.5 ? -9.68 : -9.102, v, 0.143, 0.147, 1.193, 0xfff0c6, 'lit')
    }
    // Splayed abutments frame the north and south openings.
    wall(X + t * 6.56, -9.755, Z + s * 9.403, 1.554, 4.171, 0.561, 0xbeb8b0, 'aggregate')
    const foot = X + t * 5.374,
      z = Z + s * 9.43
    box(foot, -10.27, z, 0.694, 3.719, 0.561, 0xd5cdbd, 'aggregate', 0, 0, -t * 0.31)
    slopedBlock([foot - t * 0.567, -12.041, z], [foot + t * 0.567, -8.499, z], 0.561, 0.69)
    box(X + t * 5.32, -7.332, Z + s * 10.411, 1.083, 1.376, 3.328, concrete)
  }
  box(X, -8.355, Z + 9.414 * s, 13.419, 1.537, 1.015, 0xbeb8ac, 'aggregate')
  box(X, -9.134, Z + 9.379 * s, 12.453, 0.114, 1.143, 0xb2ac9d, 'aggregate')
}

function glazedRoof(x) {
  // Two long curb-mounted roof lights above the east and west approaches.
  box(x, -2.214, Z, 2.441, 0.456, 27.083, concrete)
  box(x, -1.967, Z, 2.287, 0.139, 22.698, 0x5c6441, 'soil')
  for (let t of [-1, 1]) {
    box(x, -2.244, Z + t * 12.321, 11.874, 0.524, 2.32, concrete)
    box(x, -2.643, Z + t * 11.246, 11.964, 0.582, 0.45, concrete)
    box(x, -2.68, Z + t * 7.411, 11.766, 0.682, 0.39, concrete)
  }
  for (let s of [-1, 1]) {
    const u = x + s * 2.646
    box(x + s * 5.034, -2.26, Z, 1.892, 0.497, 27.106, concrete)
    box(x + s * 4.177, -2.549, Z, 0.452, 0.714, 22.89, concrete)
    for (let j = -6; j <= 6; j++) {
      const z = Z + j * 1.703
      box(u, -2.098, z, 2.684, 0.087, 1.636, 0x7798a6, 'skylight')
      box(u, -2.184, z + 0.849, 2.877, 0.282, 0.078, 0x46423d, 'plain')
      box(u, -2.008, z + 0.849, 2.814, 0.078, 0.101, rail)
    }
    for (let t of [-1, 1]) box(u + t * 1.42, -2.048, Z, 0.16, 0.381, 22.391, cap)
    box(x + s * 0.93, -2.158, Z, 0.254, 0.055, 22.458, 0x443f3b)
  }
}
function wing(s) {
  const z = Z + s * 14.026
  slab(-285.17, top, z, 82.6, 8.537, 0xc8bfb0, 'tile', 0.63)
  for (let [a, b] of [
    [-326.47, -301.82],
    [-257.04, -243.87],
  ]) {
    slab((a + b) * 0.5, top, Z + 8.306 * s, b - a, 3.013, 0x958875, 'plaza', 0.497)
    const length = b - a
    wall((a + b) * 0.5, top - 1.726, Z + 6.922 * s, length, 3.275, 0.45, concrete)
    wall((a + b) * 0.5, top + 0.319, Z + 6.949 * s, length, 0.732, 0.398, concrete)
    box((a + b) * 0.5, top + 0.701, Z + 6.942 * s, length + 0.066, 0.089, 0.454, cap)
    handrail(a, top + 0.07, Z + 6.927 * s, b, top + 0.07, Z + 6.927 * s)
  }
  // Long perimeter beams and the closely spaced projecting concrete fins
  // visible above the road from Gaglardi Way.
  const out = Z + 17.875 * s
  wall(-285.112, top + 1.823, out, 82.21, 3.774, 0.227, glass, 'glass')
  box(-285.112, -1.979, out, 82.417, 0.459, 1.977, cap)
  wall(-285.112, -5.468, out + s * 0.23, 82.34, 1.075, 1.128, concrete)
  box(-285.112, -6.594, out, 82.34, 1.114, 1.212, concrete)
  // Leave the open landing and two stair flights beside the fountain clear.
  box(-289.064, -2.123, Z + 15.791 * s, 74.486, 0.411, 5.767, concrete)
  for (let i = 0; i <= 44; i++) {
    const x = -325.832 + i * 1.855
    box(x, -3.821, out + s * 0.318, 0.356, 3.595, 1.41, concrete)
    box(x, -5.612, out + s * 0.555, 0.414, 0.549, 1.033, 0xaba08c)
    box(x, -4.176, out + s * 0.117, 0.059, 2.88, 0.46, frame, 'plain')
    if (i < 44) {
      box(x + 0.918, -4.145, out + 0.14 * s, 1.592, 0.087, 0.126, rail, 'plain')
      box(x + 0.918, -3.497, out - 0.147 * s, 1.556, 0.045, 0.066, rail, 'plain')
    }
  }
  for (let x = -323.812; x < -254; x += 6.153) {
    wall(x, -4.137, Z + s * 17.519, 0.493, 3.834, 0.724, concrete)
    box(x + 1.675, -2.362, Z + s * 15.245, 2.94, 0.069, 0.211, 0xffebc7, 'lit')
    box(x, -2.44, Z + s * 15.427, 0.248, 0.279, 4.689, 0x9a8c78)
  }
  for (let [a, b] of [
    [-326.34, -305.29],
    [-293.63, -284.016],
    [-272.55, -264.958],
    [-253.197, -244.016],
  ]) {
    if (s < 0) {
      wall((a + b) / 2, -10.334, Z + s * 14.121, b - a, 6.992, 8.21, 0xa09887)
    } else if (a === -272.55) {
      // On the island the shaft stands in the last pier. Keep its east
      // face open to the sidewalk behind the row of yellow columns.
      wall(-269.34, -10.334, 11.254, 6.42, 6.992, 3.098, concrete)
      wall(-270.49, -10.334, 13.496, 4.12, 6.992, 1.391, concrete)
      wall(-270.49, -11.69, 16.08, 4.12, 4.28, 3.7, 0xa09887)
    } else {
      wall((a + b) / 2, -10.334, 11.952, b - a, 6.992, 4.494, 0xa09887)
      wall((a + b) / 2, -11.69, 15.975, b - a, 4.28, 3.6, 0xa09887)
    }
  }
  const pane = Z + 13.361 * s
  const east = s < 0 ? -262.743 : -267.038
  wall((-294.741 + east) / 2, -4.106, pane, east + 294.741, 3.816, 0.235, glass, 'glass')
  for (let j = -10; j <= 10; j++) {
    const x = -278.742 + j * 1.548
    if (x > east) break
    box(x, -4.105, pane + s * 0.17, 0.087, 3.603, 0.191, frame, 'plain')
    box(x, -3.118, pane + s * 0.17, 1.51, 0.088, 0.181, frame, 'plain')
  }
  for (let x of [-294.738, -290.214, -267.038, -262.803]) {
    wall(x, -4.067, Z + s * 13.456, 0.698, 3.916, 0.507, concrete)
    box(x, -2.468, Z + s * 13.447, 1.814, 0.467, 0.532, cap)
  }
  wall(-311.696, -4.023, Z + s * 13.333, 0.593, 3.99, 0.54, concrete)
  box(-311.696, -2.481, Z + s * 13.336, 1.462, 0.522, 0.526, concrete)
  for (let x of [-305.136, -253.434]) {
    wall(x, -4.006, Z + s * 12.576, 0.524, 4.026, 0.724, concrete)
    box(x, -2.351, Z + s * 12.268, 1.035, 0.573, 1.465, concrete)
  }
  const beamX = -279.051
  box(beamX, -6.997, Z + s * 9.431, 15.717, 1.278, 0.138, 0x22303c, 'glass')
  box(beamX, -7.659, Z + s * 9.271, 15.697, 0.137, 0.579, concrete, 'aggregate')
  for (let j = -7; j <= 7; j++)
    box(beamX + j * 1.038, -6.961, Z + s * 9.316, 0.067, 1.19, 0.142, metal, 'plain')
  transverseStairs(s)
}

function centralDeck() {
  const west = -295.341,
    east = -262.613,
    half = 9.606,
    opening = 3.107
  const plate = rectangle(west, Z - half, east, Z + half)
  // The concourse overhead has a real opening. Keep the camera below the
  // plate on the stairs and leave the skylight clear at the centre.
  const soffit = (a, b, c, d) => block((a + b) / 2, top - 0.253, (c + d) / 2, b - a, 0.506, d - c)
  soffit(west, X - opening, Z - half, Z + half)
  soffit(X + opening, east, Z - half, Z + half)
  soffit(X - opening, X + opening, Z - half, Z - opening)
  soffit(X - opening, X + opening, Z + opening, Z + half)
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) * PI) / 2
    const [x, z] = point(opening + 0.7, a)
    block(x, top - 0.253, z, 2 * opening, 0.506, 1.4, a)
  }
  const octagon = (r) => Array.from({ length: 8 }, (_, i) => point(r, ((i + 0.5) * PI) / 4))
  polygon([plate, circle(opening)], top, concrete, 'aggregate', 0.189)
  polygon([plate, octagon(3.799)], top - 0.188, 0xb8bfc5, 'aggregate', 0.32)
  polygon([plate, octagon(3.798)], top - 0.506, 0xbac3ca, 'aggregate')
  polygon([octagon(3.814), circle(3.109)], top - 0.19, 0x756f69, 'aggregate')
  // Reveal around the lantern, tied to the eight soffit panels.
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4,
      [x, z] = point(3.469, a)
    box(x, top - 0.233, z, 2.916, 0.122, 0.147, 0x463f37, 'plain', a)
    for (let j of [-1, 1]) {
      const u = x + j * 0.996 * Math.cos(a),
        v = z - j * 0.996 * Math.sin(a)
      cyl(u, top - 0.319, v, 0.056, 0.053, 0.107, 0x45413d, 'plain')
      cyl(u, top - 0.374, v, 0.046, 0.046, 0.013, 0xffedcb, 'lit')
    }
  }
  const roof = rectangle(-295.59, Z - 13.697, -261.702, Z + 13.697)
  polygon([roof, circle(5.116)], -1.865, 0xbdb7a8, 'stone', 0.342)
  polygon([roof, circle(5.116)], -2.198, 0xb9b3a5, 'stone')
  oculus(top)
  for (let s of [-1, 1]) {
    const x = s < 0 ? -295.214 : -262.731
    const edge = s < 0 ? -302.046 : -254.039
    const e = (x + edge) / 2
    wall(x, -4.043, Z, 0.153, 4.063, 26.671, glass, 'glass')
    for (let i = -9; i <= 9; i++) {
      box(x + 0.121 * s, -4.126, Z + i * 1.447, 0.118, 3.992, 0.092, frame, 'plain')
      box(x + 0.127 * s, -3.272, Z + i * 1.447, 0.143, 0.061, 1.461, rail, 'plain')
    }
    wall(x + 0.211 * s, -5.57, Z, 0.613, 0.869, 26.865, concrete)
    box(x + 0.183 * s, -2.23, Z, 1.314, 0.519, 27.255, concrete)
    // On the east side the flower bed ends at the stair landing. Keep
    // the soffit clear of the flight rising towards the viewing balcony.
    const bedEnd = s > 0 ? -256.71 : edge
    const bed = (x + bedEnd) / 2,
      length = Math.abs(x - bedEnd)
    const inset = s > 0 ? 1.15 : 0
    for (let t of [-1, 1]) {
      box(
        e - inset,
        -2.306,
        Z + t * 11.671,
        Math.abs(x - edge) + 8.954 - inset * 2,
        0.621,
        4.767,
        concrete,
      )
      slab(e, top, Z + t * 9.832, Math.abs(x - edge), 0.699, concrete)
      wall(bed, -4.656, Z + t * 8.701, length + 0.15, 2.718, 2.331, concrete)
      box(bed, -3.236, Z + t * 8.702, length + 0.315, 0.215, 2.557, lightStone)
      flowers(bed, -3.08, Z + t * 8.61, length - 0.211, 1.967, 29)
      box(edge, -6.913, Z + t * 8.679, 0.668, 1.289, 2.55, concrete)
    }
    wall(e, -6.404, Z, Math.abs(edge - x) + 0.081, 0.286, 18.64, 0xb9b6af)
    for (let i = -3; i <= 3; i++) {
      const h = Z + 2.056 * i
      box(edge, -6.456, h, 0.423, 0.269, 1.938, 0x554e46, 'plain')
      box(edge - 0.11 * s, -6.601, h, 0.142, 0.044, 1.174, 0xffe9bd, 'lit')
    }
    // An overlook between the glazed roof and the face of the lounge.
    block(edge, top + 0.408, Z, 0.491, 1.266, 14.955)
    box(edge, -5.71, Z, 0.483, 0.859, 14.921, concrete)
    for (let t of [-1, 1]) {
      wall(edge, -4.071, Z + t * 7.174, 0.506, 3.893, 0.587, concrete)
      wall(x, -3.991, Z + t * 7.174, 0.532, 3.863, 0.567, concrete)
    }
    box(edge, -5.261, Z, 0.491, 0.093, 14.955, cap)
    handrail(edge, top + 0.066, Z - 7.291, edge, top + 0.066, Z + 7.291)
    for (let u of [-1, 1]) {
      box(e, -6.363, Z + u * 4.939, Math.abs(edge - x) + 0.011, 0.234, 0.251, 0xa1988c)
      box(x - 0.596 * s, -6.641, Z + u * 5.877, 0.216, 0.101, 4.622, 0x645d55)
      box(x - 0.596 * s, -6.696, Z + u * 5.877, 0.153, 0.062, 4.557, 0xffe4af, 'lit')
    }
    glazedRoof(s < 0 ? -299.533 : -258.951)
    // The fascia identifies both the lower route and the upper bypass.
    const title = s > 0 ? 'WEST MALL CENTRE' : 'CONVOCATION MALL'
    wall(edge + 0.287 * s, -6.038, Z, 0.221, 0.674, 8.739, dark, 'plain')
    sign(title, edge + 0.407 * s, -6.037, Z, 8.366, 0.623, (s * PI) / 2, '#282f2f')
  }
  for (let i = -4; i <= 4; i++) {
    const x = X + i * 3.022
    for (let q of [-1, 1]) {
      const d = Math.abs(i) > 1 ? 9.491 : 6.117
      box(x, -6.519, Z + q * (9.479 - d * 0.5), 0.013, 0.012, d, 0x5e5751, 'plain')
    }
  }
  for (const q of [-1, 1]) {
    box(X - 0.54, -6.519, Z + q * 4.397, 31.38, 0.012, 0.014, 0x5e5751, 'plain')
    for (let i of [-0.5, 0.5])
      box(X + i * 18.328, -6.527, Z + q * 4.397, 1.921, 0.027, 0.113, 0xfff4da, 'lit')
  }
}

export function transportCourt() {
  for (let [a, b] of [
    [-326.473, -313.101],
    [-245.714, -243.838],
  ]) {
    slab((a + b) / 2, top, Z, b - a, 13.773, concrete, 'tile', 0.739)
    wall((a + b) / 2, top - 4.125, Z, b - a, 8.022, 14.035, 0x9f9789)
  }
  flight(-1)
  flight(1)
  slab(-279.04, low, Z, 15.39, 18.744, 0xb9bbba, 'deckTile', 0.513)
  for (let j of [-1, 1]) box(-279.04, low + 0.005, Z + j * 5.803, 15.38, 0.009, 0.836, 0xb8b9b6, 'tile')
  for (let s of [-1, 1]) {
    wing(s)
    slab(-279.412, top, Z + 10.14 * s, 44.955, 0.918, cap, 'plaza', 0.512)
    for (let j of [-1, 1]) {
      const p = j === 1 ? -255.816 : -302.959
      wall(p - j * 1.213, -7.834, Z + s * 8.079, 0.353, 3.088, 2.887, 0xb3a792)
      wall(p, top - 1.688, Z + 8.241 * s, 2.56, 3.356, 2.933, 0xb5a995)
      box(p, top - 0.018, Z + 8.241 * s, 2.726, 0.173, 3.029, cap)
      if (j < 0) flowers(p, top + 0.106, Z + 8.357 * s, 2.421, 2.327, 34)
    }
  }
  centralDeck()
  entry('TC-03', 'Rotunda', -278.338, top, 13.284, 0, 1)
  entry('TC-03', 'Rotunda', -278.477, top, -13.863, PI, 1)
  gateway()
  transportWalk()
  for (let s of [-1, 1]) {
    const z = Z + s * 12.416
    wall(-318.981, -5.624, z, 4.114, 0.79, 2.641, concrete)
    flowers(-318.981, -5.181, z, 3.86, 2.44, 52)
    deciduous(-318.981, -5.22, z, 6.471, s === 1 ? 0xda5123 : 0xbc3624)
    bench(-318.982, top, z - s * 1.928, 0, 3.857)
    bench(-240.698, -6, s * 10.189, s === 1 ? PI : 0, 3.783, true)
    bin(-243.331, -6, s * 10.297)
  }
}

export function rotundaStudy(coordinates, seats) {
  // The void in the floor is retained from TC 3000's survey ring.
  // Continue the lantern through it to the court 5.748 m below.
  oculus(0, true)
  cyl(X, low - top - 0.04, Z, 12.394, 12.394, 0.088, 0x9a9186, 'terrazzo', 64)
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24
    const [x, z] = point(3.238, a)
    block(x, 1.752, z, 0.893, 3.51, 0.509, a)
    const [u, v] = point(4.096, a)
    if (i % 2 === 0) addLight(u, v, 3.739, 3.725, 1.42, a, 2)
    // Short runs of writing ledge around the circular opening, with
    // gaps at the principal approaches from the north and south doors.
    if (i % 12 === 0 || i % 12 === 1 || i % 12 === 11) continue
    const F = coordinates(u, v, a)
    F.part(0, 0.74, -0.314, 0.976, 0.067, 0.577, 0xcca076, 'oak', 0, true)
    F.part(0, 0.705, -0.009, 1.033, 0.061, 0.048, 0x71543e)
    F.part(0, 0.357, -0.501, 0.046, 0.693, 0.271, 0x655e56)
    F.part(0, 0.974, -0.583, 0.959, 0.127, 0.092, 0x665b54)
    F.part(0, 0.909, -0.529, 0.796, 0.019, 0.062, 0xffeabb, 'lit')
    if (i % 4 === 1 || i % 7 === 0) devices(F, 0.043, -0.272, 0.779, i % 4 ? 'book' : 'laptop')
    taskChair(F, 0, 0.268, i % 3 ? 0x5b6e6a : 0x89353e)
    const [px, pz] = F.point(0, 0.268)
    seats.push({ x: px, y: 1.174, z: pz, angle: a, desk: true, public: true })
  }
  // West glass wall and the paired lounge polygons TC 3013 / TC 3014.
  for (let q of [-1, 1]) {
    const z = Z + q * 4.092
    workbench(coordinates, seats, -291.674, z, PI / 2, 4.916, false)
    for (let s of [-1, 1]) {
      const x = -286.596,
        u = z + 2.941 * s
      cyl(x, 1.847, u, 0.267, 0.291, 3.728, 0xc3b9a8, 'cast', 12)
      cyl(x, 3.491, u, 0.501, 0.266, 0.384, 0xafa28e, 'cast', 12)
      spot(x, 0.001, u, 1.249, 1.291)
    }
    plant(-293.414, z + 3.062 * q, 1.725, 0x8c847a)
    plant(-271.794, z + 2.755 * q, 1.376)
  }
  readingArea(coordinates, seats, -284.376, -7.417, PI / 2, 1, 3)
  for (let s of [-1, 1]) {
    const [x, z] = [X, Z + s * 6.416]
    const F = coordinates(x, z, s === 1 ? 0 : PI)
    F.part(0, 3.016, 0, 3.992, 0.437, 0.162, 0x282e35)
    F.label('ROTUNDA    /    3000', 0, 3.016, 0.088, 3.654, 0.422, '#292f35', '#fcf3e6')
    for (let q of [-1, 1]) F.part(1.757 * q, 3.484, 0, 0.031, 0.507, 0.037, frame)
  }
}
