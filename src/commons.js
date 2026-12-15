import { unionLobby } from './union-lobby.js'
import { PI, TAU, box, cyl, beam, blob, spot, metal, sign, rand, pick } from './kit.js'
import { block, inPolygon, solid } from './space.js'
import { addLight } from './illumination.js'
import { devices, clockAt } from './classrooms.js'
import { art } from './notices.js'

const ink = 0x262a2f,
  pearl = 0xe3ded2,
  oak = 0xbb8551,
  grey = 0x898b87,
  bordeaux = 0xa1313e
const colours = [0x945348, 0x607578, 0xc2863b, 0x8b2a3e, 0x627563]

function seat(F, seats, x, z, yaw, y = 1.178) {
  const [u, v] = F.point(x, z)
  seats.push({ x: u, y, z: v, angle: yaw, desk: true, public: true })
}
export function softSeat(F, yaw, seats, colour = 0x933b38, n = 3) {
  const { part } = F
  const w = n * 0.661 + 0.192
  part(0, 0.113, 0, w - 0.15, 0.19, 0.71, ink)
  part(0, 0.246, 0, w, 0.241, 0.781, colour, 'fabric', 0, true)
  part(0, 0.625, 0.318, w, 0.572, 0.226, colour, 'fabric', 0, false, 0.087)
  for (let s of [-1, 1]) part((w / 2 - 0.053) * s, 0.478, 0.019, 0.105, 0.446, 0.722, colour, 'fabric')
  for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) / 2) * 0.658
    part(u, 0.401, -0.088, 0.646, 0.159, 0.565, colour, 'fabric')
    part(u, 0.68, 0.189, 0.641, 0.442, 0.13, colour, 'fabric', 0, false, 0.084)
    seat(F, seats, u, -0.041, yaw, 1.174)
  }
}
export function plant(x, z, h = 1.282, pot = 0x99968f, offset = 0) {
  const base = h * 0.373
  block(x, offset + base * 0.48, z, h * 0.39, base, h * 0.39)
  cyl(x, offset + base * 0.466, z, h * 0.181, h * 0.136, base * 0.92, pot, 'cast', 14)
  cyl(x, offset + base * 0.962, z, h * 0.188, h * 0.187, 0.064, pot, 'inside', 14)
  cyl(x, offset + base + 0.004, z, h * 0.17, h * 0.17, 0.026, 0x56432e, 'inside', 14)
  for (let i = 0; i < 17; i++) {
    let angle = i * 2.399,
      s = Math.sin(angle),
      c = Math.cos(angle)
    let k = (i % 5) / 4,
      tip = h * (0.18 + k * 0.33),
      reach = h * (0.23 - k * 0.12),
      u = x + s * reach,
      v = z + c * reach
    beam([x, offset + base, z], [u, offset + base + tip, v], 0.0093, 0x4b6334, 'inside', 0.005, 4)
    const leaf = pick([0x365733, 0x617834, 0x689047, 0x526f35, 0x38593a])
    blob(
      u,
      offset + base + tip,
      v,
      0.045 * h,
      0.079 * h,
      0.167 * h,
      leaf,
      'fabric',
      0,
      angle,
      -0.55 * k - 0.16,
      angle * 0.228,
    )
    blob(
      u + s * 0.051,
      offset + base + tip + 0.006,
      v + c * 0.051,
      0.049 * h,
      0.013 * h,
      0.131 * h,
      leaf,
      'inside',
      0,
      angle,
      -0.55 * k - 0.16,
    )
  }
}
function coffeeTable(x, z) {
  cyl(x, 0.428, z, 0.51, 0.51, 0.058, 0xcc9d63, 'oak', 24)
  block(x, 0.411, z, 0.83, 0.39, 0.82)
  cyl(x, 0.217, z, 0.089, 0.136, 0.414, ink, 'inside')
  cyl(x, 0.049, z, 0.325, 0.325, 0.068, ink, 'inside', 16)
  cyl(x - 0.131, 0.564, z - 0.091, 0.046, 0.033, 0.166, 0xece3d0, 'inside', 12)
  cyl(x - 0.131, 0.656, z - 0.091, 0.049, 0.049, 0.019, 0x3e3730, 'inside', 12)
  box(x + 0.153, 0.476, z + 0.04, 0.17, 0.043, 0.23, bordeaux, 'inside', 0.21)
  box(x + 0.153, 0.477, z + 0.04, 0.181, 0.029, 0.235, pearl, 'inside', 0.21)
}
function lampShade(x, z, h, accent = 0x52514c) {
  cyl(x, h - 0.261, z, 0.009, 0.009, 0.496, ink, 'inside', 6)
  cyl(x, h - 0.559, z, 0.056, 0.061, 0.115, accent, 'inside', 8)
  cyl(x, h - 0.691, z, 0.154, 0.334, 0.157, accent, 'inside', 16)
  cyl(x, h - 0.778, z, 0.301, 0.297, 0.024, 0xffe4af, 'lit', 16)
  addLight(x, z, 2.22, 2.21, 1.85)
}
function taskSeat(F, yaw, seats, colour = 0x484746) {
  const { part } = F
  part(0, 0.434, 0, 0.472, 0.084, 0.453, colour, 'fabric')
  part(0, 0.71, 0.211, 0.472, 0.431, 0.082, colour, 'fabric', 0, false, 0.129)
  part(0, 0.21, 0, 0.079, 0.421, 0.077, ink)
  part(0, 0.21, 0.17, 0.064, 0.429, 0.043, ink)
  for (let i of [0, 1, 2]) part(0, 0.063, 0, 0.49, 0.06, 0.052, metal, 'inside', (i * PI) / 3)
  seat(F, seats, 0, 0, yaw)
}
export function workbench(coordinates, seats, x, z, yaw, w = 4.2, pcs = true) {
  const F = coordinates(x, z, yaw),
    { part, point } = F
  part(0, 0.735, 0, w, 0.069, 1.416, 0xd8b17b, 'oak', 0, true)
  part(0, 0.371, 0, w - 0.141, 0.738, 0.1, 0xb2ab97)
  for (let i of [-1, 1]) part(i * (w / 2 - 0.132), 0.357, 0, 0.083, 0.72, 1.17, ink)
  part(0, 0.857, 0, w - 0.041, 0.174, 0.141, metal)
  const count = Math.floor(w / 1.17)
  for (let i = 0; i < count; i++) {
    const u = (i - (count - 1) * 0.5) * (w / count)
    for (let q of [-1, 1]) {
      const rot = q > 0 ? yaw : yaw + PI
      const frame = coordinates(...point(u, q * 0.213), rot)
      if (pcs) devices(frame, 0, 0, 0.778)
      else if (i * q >= 0) devices(frame, -0.17, 0.17, 0.778, (i + q) % 2 ? 'book' : 'laptop')
      taskSeat(coordinates(...point(u, q * 0.973), rot), rot, seats, pcs ? 0x4b585c : 0x773841)
    }
  }
}
export function readingArea(coordinates, seats, x, z, yaw, n, shade = 0) {
  const F = coordinates(x, z, yaw),
    { point } = F
  for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) / 2) * 3.698
    const [px, pz] = point(u, 0)
    coffeeTable(px, pz)
    for (let k of [-1, 1]) {
      const a = yaw + (k > 0 ? 0 : PI)
      softSeat(coordinates(...point(u, k * 1.307), a), a, seats, colours[(shade + i) % colours.length])
    }
    if (!(-122.7 < px && px < -107.7 && pz < 40 && pz > 31)) lampShade(px, pz, 3.15)
  }
}
function glassCase(F, w, h = 2.601) {
  const { part } = F
  part(0, 1.27, 0, w, 2.539, 0.061, 0x7f989e, 'frosted', 0, true)
  part(0, 0.17, 0, w, 0.344, 0.109, 0x91623d, 'veneer')
  part(0, h - 0.039, 0, w, 0.163, 0.141, ink)
  for (let j = 0; j <= 4; j++) part((j - 2) * w * 0.25, h / 2, 0, 0.054, h, 0.109, metal)
  part(0, 1.379, 0, w, 0.035, 0.094, 0xc2bbae)
}
function serviceDesk(coordinates, seats, bookcase) {
  // Front and side radii of LIB 3001 follow the outline of the service
  // and reserves area. The northern cut-outs leave entry to the stacks.
  const x = -175.088,
    z = -40.58,
    rx = 7.97,
    rz = 6.726
  const arc = (i, depth = 0) => [x + (rx + depth) * Math.sin(i), z + (rz + depth) * Math.cos(i)]
  const n = 64
  for (let i = -31; i <= 32; i++) {
    let theta = (i * TAU) / n,
      [a, b] = arc(theta)
    const F = coordinates(a, b, theta),
      { part } = F
    const wide = 0.856
    part(0, 2.89, -0.192, wide, 0.492, 0.884, 0x8b633b, 'veneer')
    part(0, 2.926, 0.296, wide, 0.362, 0.101, 0xb55c29, 'veneer')
    part(0, 2.701, 0.289, wide, 0.092, 0.074, 0x523626)
    part(0, 2.633, 0.172, wide, 0.026, 0.098, 0xffd58f, 'lit')
    if (i % 2 === 0) {
      let [u, v] = arc(theta, 1.2)
      addLight(u, v, 2.6, 2.6, 1.82)
    }
    const front = Math.abs(i) <= 4,
      side = Math.abs(Math.abs(i) - 16) <= 5,
      back = Math.abs(i) >= 25
    if (!front && !side && !back) continue
    const height = front ? 0.963 : back ? 1.03 : 0.927
    part(0, height / 2, -0.361, wide, height, 0.659, 0x976135, 'veneer', 0, true)
    part(0, height + 0.039, -0.309, wide, 0.083, 0.913, 0xf0e6d4)
    part(0, 0.076, -0.037, wide, 0.17, 0.059, 0x414443)
    part(0, height - 0.061, -0.016, wide, 0.041, 0.069, 0x5b4031)
    if (side || back) {
      part(0, 1.799, -0.249, 0.763, 1.395, 0.106, 0x79959a, 'frosted')
      part(0.388, 1.803, -0.256, 0.043, 1.63, 0.183, 0x677170)
      part(0, 1.491, -0.167, wide, 0.076, 0.069, 0xaab2b0)
    }
    if (front && i % 2 === 0) {
      devices(coordinates(...F.point(-0.15, -0.142), theta + PI), 0, 0, height + 0.084)
      part(0.255, height + 0.196, -0.162, 0.22, 0.214, 0.037, 0x222328)
      part(0.255, height + 0.193, -0.132, 0.171, 0.141, 0.027, 0xffffff, 'display')
      const stool = coordinates(...F.point(0, -1.35), theta + PI)
      taskSeat(stool, theta + PI, seats)
    }
  }
  const F = coordinates(x, z + rz, 0),
    { label, part } = F
  part(0, 2.865, 0.367, 4.318, 0.407, 0.081, 0x343434)
  label('Library Services', 0, 2.867, 0.412, 4.259, 0.398, '#323333', '#fff')
  part(0, 0.644, 0.076, 2.543, 0.474, 0.09, bordeaux)
  label('SFU    LIBRARY', 0, 0.636, 0.126, 2.531, 0.456, '#a61935', '#fff')
  for (let sign of [-1, 1]) {
    const rot = (PI / 2) * sign
    coordinates(...arc(rot, 0.439), rot).label(
      'COURSE  RESERVES',
      0,
      2.914,
      0,
      2.994,
      0.346,
      '#342f2d',
      '#faf3e9',
    )
    for (let row = 0; row < 3; row++)
      bookcase(coordinates(x + sign * 3.446, z - 3.211 + row * 1.624, 0), 2.892, false)
    for (let i = 0; i < 2; i++) {
      const u = x + sign * (5.792 + 1.333 * i),
        v = -32.94
      const G = coordinates(u, v, -sign * 0.13)
      G.part(0, 0.512, 0, 0.79, 1.026, 0.513, 0xad7a46, 'veneer', 0, true)
      G.part(0, 1.047, 0, 0.864, 0.073, 0.698, 0xe1dacb)
      G.part(0, 1.263, -0.074, 0.481, 0.349, 0.083, ink, 'inside', 0, false, -0.327)
      G.part(0, 1.269, -0.03, 0.44, 0.299, 0.026, 0xffffff, 'display', 0, false, -0.327)
      G.part(0, 0.815, 0.269, 0.59, 0.068, 0.031, ink)
      G.label(sign > 0 ? 'Self checkout' : 'Returns', 0, 0.538, 0.261, 0.67, 0.156, '#7b2635', '#fff')
    }
    plant(x + sign * 4.716, -33.445, 1.576)
  }
  for (let i = 0; i < 3; i++) bookcase(coordinates(x + (i - 1) * 2.77, z - 4.686, 0), 2.514)
  // Entry gates, return slots, workstations and upholstered window seats.
  for (let i of [-3, -1, 1, 3]) {
    let u = x + i * 0.784
    box(u, 0.657, -26.171, 0.109, 1.317, 0.676, 0xc2c3ba, 'inside')
    box(u, 0.702, -26.17, 0.116, 1.033, 0.522, 0xa2acae, 'frosted')
    box(u, 1.33, -26.17, 0.128, 0.036, 0.67, 0x53615d, 'inside')
    box(u, 1.355, -25.967, 0.106, 0.018, 0.11, 0x69df8e, 'lit')
    block(u, 0.671, -26.174, 0.13, 1.33, 0.63)
  }
  for (let q of [-1, 1]) {
    const u = x + q * 6.38
    glassCase(coordinates(u, -25.706, 0), 6.42, 2.981)
    for (let j = 0; j < 2; j++) {
      const v = x + q * (11.065 + j * 8.336)
      box(v, 1.569, z, 0.539, 3.138, 0.653, 0xc3b9a7, 'cast')
      block(v, 1.569, z, 0.539, 3.138, 0.653)
      box(v, 1.591, z, 0.576, 0.541, 0.685, 0xa27857, 'veneer')
      clockAt(coordinates(v, z, 0), 0, 2.25, 0.359, 0, 0.227)
    }
  }
  readingArea(coordinates, seats, -153.64, -29.61, 0, 4, 1)
  readingArea(coordinates, seats, -194.67, -29.744, 0, 3, 0)
  for (let [u, v, n] of [
    [-192.53, -51.579, 3],
    [-160.289, -51.217, 2],
    [-148.505, -51.217, 1],
  ])
    for (let j = 0; j < n; j++)
      workbench(coordinates, seats, u + (j - (n - 1) / 2) * 5.421, v, 0, 4.08, true)
  for (let i = 0; i < 3; i++)
    workbench(coordinates, seats, -210.83 - i * 4.123, -32.09, PI / 2, 4.73, i !== 1)
  for (let i = 0; i < 2; i++)
    workbench(coordinates, seats, -211.317 - i * 5.443, -49.047, 0, 4.687, false)
  for (let i = 0; i < 2; i++) workbench(coordinates, seats, -133.017, -51.84 + i * 4.39, 0, 6.441, false)
  for (let n = 0; n < 2; n++)
    for (let j = 0; j < 3; j++) bookcase(coordinates(-210.05 - j * 3.211, -38.01 - 3.18 * n, 0), 2.215)
  const v = coordinates(-137.51, -45.22, 0)
  v.part(0, 2.838, 0, 5.26, 0.476, 0.226, 0x3b3a35)
  v.label('Learning & Events', 0, 2.842, 0.127, 4.835, 0.469, '#3b3a35', '#eee8dc')
  for (let [x, z] of [
    [-184, -30],
    [-165, -29],
    [-163, -47.22],
    [-188, -47.28],
  ])
    plant(x, z, 1.871, 0xb2aea8)
}
export function sharedSpaces(p, coordinates, seats, bookcase) {
  if (p.key === 'SUB-3000') union(coordinates, seats)
  if (p.key === 'LIB-03') serviceDesk(coordinates, seats, bookcase)
}

const menuInk = '#273533',
  sand = '#e3d8bf'
export function cafe(F, yaw, w = 4.21) {
  const { part, label, point } = F
  part(0, 0.498, 0, w, 0.996, 0.715, 0xb7824d, 'veneer', 0, true)
  part(0, 0.085, 0, w + 0.041, 0.137, 0.766, 0x4f4a42)
  part(0, 1.022, 0, w + 0.111, 0.083, 0.903, 0x484543)
  part(0, 0.921, 0.384, w, 0.029, 0.04, 0xffecb8, 'lit')
  for (let j = 0; j < w / 0.109; j++)
    part(-w / 2 + j * 0.109, 0.54, 0.366, 0.02, 0.689, 0.019, 0x734f30, 'oak')
  // Counter equipment and rows of takeaway cups.
  const m = w * -0.235
  part(m, 1.272, -0.026, 0.819, 0.416, 0.522, 0x5b5957)
  part(m, 1.464, 0.062, 0.862, 0.222, 0.449, 0x9c9a91)
  part(m, 1.271, 0.251, 0.735, 0.161, 0.095, 0x333439)
  for (let k of [-1, 1]) {
    part(m + k * 0.18, 1.274, 0.361, 0.052, 0.066, 0.211, 0x282c2e)
    part(m + k * 0.18, 1.179, 0.306, 0.077, 0.116, 0.101, 0xb3b7b3)
  }
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 6 - i; j++) {
      const [x, z] = point(0.074 + i * 0.136, 0.233)
      cyl(x, 1.113 + j * 0.033, z, 0.056, 0.04, 0.129, i % 2 ? 0xe5dec9 : 0xaf895a, 'inside', 9)
      cyl(x, 1.178 + j * 0.033, z, 0.061, 0.061, 0.011, pearl, 'inside', 9)
    }
  part(w * 0.291, 1.161, 0.022, 0.067, 0.204, 0.144, metal)
  part(w * 0.291, 1.321, 0.022, 0.472, 0.267, 0.046, ink, 'inside', 0, false, -0.163)
  part(w * 0.291, 1.321, 0.048, 0.444, 0.222, 0.021, 0xffffff, 'display', 0, false, -0.163)
  label('COFFEE', 0, 0.56, 0.394, Math.min(w * 0.49, 1.397), 0.358, null, '#fff8e9')
  for (let k of [-1, 1]) {
    let [x, z] = point(k * w * 0.313, 0)
    lampShade(x, z, 3.19, 0x31514c)
  }
  part(0, 2.245, -1.46, w + 0.068, 0.923, 0.084, 0x78664f)
  art(
    F,
    yaw,
    0,
    2.245,
    -1.411,
    w,
    0.868,
    824,
    (ctx, a, b) => {
      ctx.fillStyle = menuInk
      ctx.fillRect(0, 0, a, b)
      const items = [
        ['ESPRESSO', 'Espresso', 'Cappuccino', 'Americano'],
        ['WARM', 'Chai latte', 'London fog', 'Hot chocolate'],
        ['BAKERY', 'Croissant', 'Banana bread', 'Muffins'],
      ]
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = sand
        ctx.font = 'bold 24px Arial'
        ctx.fillText(items[i][0], 29 + (a * i) / 3, 39)
        ctx.fillRect(29 + (a * i) / 3, 53, 209, 1)
        ctx.fillStyle = '#edeadf'
        ctx.font = '20px Arial'
        for (let j = 1; j <= 3; j++) ctx.fillText(items[i][j], 29 + (a * i) / 3, 56 + j * 28)
      }
    },
    'coffeeMenu',
  )
  for (let i of [-1, 1]) part(i * w * 0.465, 1.147, -1.491, 0.064, 2.21, 0.069, ink)
}
function union(coordinates, seats) {
  unionLobby(coordinates, seats)
  cafe(coordinates(-99.24, 32.911, -PI / 2), -PI / 2, 5.766)
  plant(-101.805, 36.843, 1.66)
  plant(-121.826, 32.477, 1.76)
  plant(-111.575, 37.38, 1.64)
  // Window lounge and the shared study space beside the GO desk.
  for (let [x, z, a] of [
    [-121.574, 42.548, 0],
    [-121.574, 46.916, 0],
    [-121.574, 51.263, 0],
    [-115.822, 51.263, 0],
  ])
    workbench(coordinates, seats, x, z, a, 4.864, false)
  readingArea(coordinates, seats, -115.332, 44.341, PI / 2, 2, 1)
  for (let q of [-1, 1]) {
    box(-120.064 + q * 4.933, 3.277, 47.024, 5.993, 0.071, 11.86, 0x8e5f3d, 'veneer')
    for (let i = 0; i < 36; i++)
      box(
        -120.064 + q * 4.933 + (i - 17.5) * 0.165,
        3.189,
        47.024,
        0.111,
        0.159,
        11.863,
        0xdcab6f,
        'oak',
      )
  }
  for (let i = 0; i < 4; i++)
    for (let j of [0, 1])
      box(-123.6 + i * 3.476, 3.051, 43.834 + j * 5.818, 0.111, 0.091, 3.427, 0xffeac8, 'lit')
}

// Internal study spaces are fitted to their surveyed perimeters. The
// subdivisions, display furniture and seat runs are interpretive.
function quietStudy(coordinates, seats) {
  const x = -141.012,
    z = -40.352
  for (let s of [-1, 1]) {
    const angle = (-s * PI) / 2
    const F = coordinates(x + s * 2.415, z, angle),
      { part, point } = F
    // The two rows face away from the central aisle.
    part(0, 1.563, 0, 9.148, 3.134, 0.086, 0xdbd8cd, 'plaster', 0, true)
    part(0, 0.755, 0.423, 8.187, 0.067, 0.749, 0xd5bb8c, 'oak', 0, true)
    part(0, 0.718, 0.787, 8.245, 0.043, 0.019, 0x6d5139)
    for (let i = 0; i <= 6; i++) {
      const b = (i - 3) * 1.36
      part(b, 0.774, 0.433, 0.042, 1.536, 0.788, 0xc59869, 'oak', 0, true)
      part(b, 1.52, 0.43, 0.046, 0.027, 0.824, 0x754932)
      if (i === 6) continue
      const u = b + 0.68
      part(u, 1.192, 0.069, 1.3, 0.764, 0.065, 0xb9ac8c, 'fabric')
      part(u, 1.524, 0.243, 1.351, 0.061, 0.446, 0xd3be98, 'oak')
      part(u, 1.462, 0.385, 1.114, 0.05, 0.079, 0x53504c)
      part(u, 1.431, 0.385, 1.063, 0.025, 0.068, 0xffe8be, 'lit')
      part(u - 0.374, 0.913, 0.119, 0.172, 0.084, 0.037, 0x635d52)
      const [a, bz] = point(u, 0.436)
      addLight(a, bz, 1.48, 1.103, 0.756, angle)
      if (i % 3 !== 0)
        devices(F, u + 0.13, 0.475, 0.793, i === 4 || (s < 0 && i === 1) ? 'laptop' : 'book')
      taskSeat(coordinates(...point(u, 1.084), angle), angle, seats, 0x446567)
    }
    const door = coordinates(x, z + s * 4.627, s === 1 ? 0 : PI)
    for (let t of [-1, 1]) {
      const u = t * 1.625
      door.part(u, 1.566, 0, 1.583, 3.127, 0.129, 0xdcd4c3, 'inside', 0, true)
      door.part(u, 1.516, 0.087, 1.154, 1.132, 0.061, 0x423930)
      door.part(u, 1.517, 0.126, 1.081, 1.042, 0.039, 0x9cb5b9, 'frosted')
      door.part(t * 0.824, 1.142, 0, 0.102, 2.288, 0.209, 0x494c47)
    }
    door.part(0, 2.703, 0, 1.748, 0.865, 0.165, 0x514a43)
    door.label('5102    /    Silent study', 0, 2.674, 0.088, 1.634, 0.306, '#1b5259', '#fff')
    door.label('SILENT STUDY', 0, 2.648, -0.092, 1.48, 0.316, '#1b5259', '#fff', PI)
  }
}

function specialCollections(coordinates, seats, bookcase) {
  const x = -190.276,
    z = -27.182
  // Reading tables and low, glazed display cases with facsimile volumes.
  for (let side of [-1, 1]) {
    const px = x + side * 2.818
    workbench(coordinates, seats, px, z + 1.393, 0, 3.488, false)
    lampShade(px, z + 1.344, 3.118, 0x82603c)
    const D = coordinates(px, z - 1.768, 0)
    D.part(0, 0.362, 0, 2.989, 0.714, 0.92, 0x97643f, 'veneer', 0, true)
    D.part(0, 0.725, 0, 3.081, 0.038, 0.967, 0x412a1d)
    D.part(0, 0.761, 0, 2.921, 0.027, 0.89, 0xbbb39e)
    for (let i = -1; i <= 1; i++) {
      D.part(
        i * 0.881,
        0.807,
        0.044,
        0.522,
        0.062,
        0.382,
        i === 0 ? 0xa14d36 : 0x425248,
        'inside',
        i * 0.16,
      )
      D.part(i * 0.881, 0.847, 0.044, 0.49, 0.024, 0.355, 0xf3e4b7, 'inside', i * 0.16)
      D.part(i * 0.88, 0.901, 0.46, 0.542, 0.159, 0.035, 0xf2ead8, 'inside', 0, false, -0.41)
      D.part(i * 0.88, 0.928, 0.471, 0.332, 0.019, 0.014, 0x615745, 'inside', 0, false, -0.41)
    }
    for (let s of [-1, 1]) {
      for (let t of [-1, 1]) D.part(s * 1.494, 0.974, t * 0.457, 0.034, 0.489, 0.032, metal)
      D.part(0, 1.193, 0.457 * s, 3.035, 0.047, 0.048, metal)
      D.part(s * 1.493, 1.193, 0, 0.042, 0.047, 0.928, metal)
    }
    D.part(0, 1.189, 0, 2.976, 0.019, 0.899, 0x93b7c2, 'frosted')
    plant(x + side * 4.602, z - 2.837, 1.652, 0xb8a085)
  }
  const signF = coordinates(x, -24.061, PI)
  signF.part(0, 2.691, 0, 5.463, 0.482, 0.142, ink)
  signF.label(
    'SPECIAL COLLECTIONS   /   RARE BOOKS',
    0,
    2.692,
    0.078,
    5.264,
    0.403,
    '#43312b',
    '#fff5e0',
  )
  for (let i of [-1, 1]) bookcase(coordinates(x + i * 4.031, -24.003, 0), 1.635, true)
}
function graduateCommons(coordinates, seats) {
  for (let x of [-135.697, -129.637]) {
    workbench(coordinates, seats, x, -31.206, 0, 4.865, true)
    workbench(coordinates, seats, x, -25.681, 0, 4.865, false)
    for (let p of [-1, 1]) lampShade(x + p * 1.34, -25.726, 3.149, p === 1 ? 0x753943 : 0x4e6f70)
  }
  readingArea(coordinates, seats, -124.96, -28.391, PI / 2, 2, 3)
  for (let [x, z] of [
    [-139.749, -32],
    [-139.722, -24.239],
    [-123.401, -24.348],
    [-131.856, -27.412],
  ])
    plant(x, z, 1.651)
  const front = coordinates(-123.096, -28.254, -PI / 2)
  front.part(0, 2.691, 0, 4.312, 0.49, 0.134, ink)
  front.label('RESEARCH COMMONS', 0, 2.697, 0.074, 4.127, 0.47, '#8d2033', '#fff')
  const hall = coordinates(-133.039, -33.146, PI)
  hall.part(0, 2.63, 0, 5.46, 0.531, 0.142, ink)
  hall.label('LIBRARY    /    RESEARCH COMMONS', 0, 2.634, 0.085, 5.319, 0.445, '#2e3636', '#fff')
}
export function libraryRoom(q, coordinates, seats, bookcase) {
  if (q.id === '5102') quietStudy(coordinates, seats)
  else if (q.id === '7100') specialCollections(coordinates, seats, bookcase)
  else if (q.id === '7030') graduateCommons(coordinates, seats)
  else return false
  return true
}
