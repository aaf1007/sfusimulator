// The two-storey concourse on the SUB's 3000 level, looking south from
// the doors to the SFSS desk. Coordinates follow the SFSS and SFU plans.
import { PI, box, cyl, metal, beam } from './kit.js'
import { block } from './space.js'
import { art } from './notices.js'
import { addLight } from './illumination.js'
import { devices } from './classrooms.js'

const chalk = 0xebe9df,
  ash = 0x4a4846,
  post = 0x94918b,
  maple = 0xb47947
const shell = 0x424349,
  scarlet = 0xa72c35,
  red = 0x9a222b

function goDesk(coordinates) {
  const { part, point, label } = coordinates(-109.338, 42.987, PI)
  const trim = 0x8b2229
  part(0, 0.002, 0, 3.101, 0.019, 6.273, trim, 'vinyl')
  part(1.457, 1.678, 0, 0.129, 3.362, 6.264, 0x7c2932, 'inside', 0, true)
  part(0, 1.668, -3.058, 3.086, 3.337, 0.14, trim, 'inside', 0, true)
  part(0, 3.166, 0, 3.068, 0.574, 6.274, red, 'inside')
  part(0, 2.849, 0, 0.074, 0.032, 5.205, 0xffe4cd, 'lit')
  part(-1.414, 1.751, 0.04, 0.143, 3.462, 0.144, red)
  // Lower, accessible worktop and the short return counter.
  for (let i = 0; i < 2; i++) {
    const height = i === 0 ? 0.821 : 1.072
    part(0.019, height / 2, 2.842, 2.989, height, 0.425, red, 'inside', 0, true)
    part(0.026, height, 2.799, 3.004, 0.067, 0.555, 0x87222c)
    part(-1.319, height / 2, 0.017, 0.378, height, 5.78, red, 'inside', 0, true)
    part(-1.296, height, 0.017, 0.491, 0.058, 5.782, trim)
  }
  part(0, 0.066, 3.066, 3.013, 0.132, 0.079, 0x382930)
  part(-1.302, 0.057, -0.02, 0.464, 0.114, 5.967, 0x3c2c31)
  part(0, 2.992, 3.158, 3.029, 0.379, 0.169, trim)
  label('SFSS   /   GO DESK', 0, 2.997, 3.256, 2.648, 0.277, '#a51827', '#ffffff')
  label('GO DESK', -1.555, 2.797, -1.457, 1.591, 0.312, '#b11827', '#ffffff', -PI / 2)
  part(1.26, 1.183, 1.438, 0.415, 0.94, 2.176, 0x9b1724)
  for (let i = 0; i < 5; i++) {
    part(1.209, 1.067 + 0.312 * i, 1.425, 0.406, 0.026, 2.102, 0xd64a3f)
    for (let j = 0; j < 7; j++)
      part(
        1.116,
        1.196 + 0.312 * i,
        0.626 + j * 0.261,
        0.164,
        0.222,
        0.134,
        [chalk, trim, ash, 0xd99c4d][(i + j) % 4],
      )
  }
  for (let i = 0; i < 2; i++) {
    const k = -1.465 + i * 3.111
    devices(coordinates(...point(-0.991, k), -PI / 2), 0, 0, 1.088)
    part(-0.26, 0.451, k, 0.489, 0.093, 0.45, ash, 'fabric')
    part(-0.033, 0.699, k, 0.092, 0.465, 0.503, ash, 'fabric')
    part(-0.241, 0.217, k, 0.072, 0.418, 0.077, metal)
    part(-1.242, 2.761, k, 1.676, 0.101, 0.141, 0x812127, 'inside', PI / 2)
  }
  for (let u of [-1.389, 1.377]) part(u, 1.968, 3.037, 0.081, 1.867, 0.063, trim)
  part(0.92, 1.24, 3.022, 0.218, 0.322, 0.017, chalk)
  part(0.92, 1.306, 3.04, 0.171, 0.042, 0.009, red)
  addLight(-109.327, 41.637, 2.319, 3.144, 0.726)
}

function niches(coordinates, seats) {
  // Deep lined reading recesses run along the west wall opposite the
  // three meeting rooms. The taller recess has a splayed top corner.
  const { part, point } = coordinates(-107.741, 49.55, PI / 2)
  const felt = 0x4c484b
  part(0, 1.71, -1.426, 6.751, 3.57, 1.121, maple, 'veneer', 0, true)
  part(0, 0.228, -0.475, 6.82, 0.456, 1.061, maple, 'veneer', 0, true)
  part(0, 0.054, 0.091, 6.86, 0.108, 0.08, ash)
  part(0, 3.134, -0.422, 6.82, 0.932, 0.991, maple, 'veneer')
  part(0, 3.866, -0.447, 6.812, 0.627, 1.018, maple, 'veneer')
  for (const [u, w] of [
    [-3.238, 0.311],
    [0.449, 0.407],
    [3.238, 0.317],
  ]) {
    part(u, 1.541, -0.407, w, 2.44, 1.019, maple, 'veneer', 0, true)
  }
  for (const [u, w, top] of [
    [-1.419, 3.338, 1.924],
    [1.871, 2.46, 2.428],
  ]) {
    part(u, (top + 0.455) / 2, -0.843, w, top - 0.426, 0.123, felt, 'fabric')
    part(u, (2.804 + top) / 2, -0.416, w, 2.823 - top, 1.004, maple, 'veneer')
    part(u, top - 0.037, -0.403, w, 0.071, 0.924, ash)
    part(u, top - 0.091, -0.624, w - 0.186, 0.023, 0.062, 0xffedd3, 'lit')
    for (let side of [-1, 1])
      part(
        u + side * (w / 2 - 0.036),
        (top + 0.447) / 2,
        -0.404,
        0.061,
        top - 0.427,
        0.934,
        felt,
        'fabric',
      )
    const n = w > 3 ? 4 : 3
    for (let j = 0; j < n; j++) {
      const dx = u + ((j - (n - 1) * 0.5) * (w - 0.159)) / n
      part(dx, 0.48, -0.287, (w - 0.16) / n - 0.019, 0.083, 0.769, 0x675864, 'fabric')
      const [x, z] = point(dx, -0.252)
      seats.push({ x, z, angle: -PI / 2, y: 1.217, public: true, desk: true })
    }
    addLight(...point(u, 0.56), 2.15, 2.216, 0.553)
    part(u + w / 2 - 0.121, 1.076, -0.379, 0.067, 0.188, 0.102, 0x8b8b87)
  }
  part(0.809, 2.312, -0.411, 0.443, 0.193, 1.002, maple, 'veneer', 0, false, 0, 0.731)
  for (let k = -4; k <= 4; k++) part(k * 0.751, 2.86, 0.103, 0.011, 1.256, 0.013, 0x72513d)
}

function lowChair(coordinates, seats, x, z, yaw) {
  cyl(x, 0.244, z, 0.386, 0.348, 0.356, scarlet, 'fabric', 20)
  cyl(x, 0.069, z, 0.309, 0.277, 0.109, ash, 'inside', 16)
  cyl(x, 0.434, z, 0.353, 0.346, 0.109, 0xb82735, 'fabric', 20)
  block(x, 0.309, z, 0.656, 0.44, 0.635, yaw)
  // Curved, upholstered back and arms with a low return at the front.
  for (let i = -9; i <= 9; i++) {
    const a = yaw + i * 0.222,
      off = 0.389,
      k = i / 9
    const u = x + off * Math.sin(a),
      v = z + off * Math.cos(a),
      h = 0.688 - 0.221 * k * k
    box(u, 0.215 + h * 0.5, v, 0.104, h, 0.103, scarlet, 'fabric', a, -0.045)
    box(u, 0.204 + h, v, 0.105, 0.038, 0.088, 0xb82f36, 'fabric', a)
  }
  seats.push({ x, z, y: 1.183, angle: yaw, desk: true, public: true })
}
function table(coordinates, seats, x, z) {
  box(x, 0.729, z, 1.514, 0.066, 3.38, 0xc8ae89, 'oak')
  box(x, 0.699, z, 1.525, 0.021, 3.388, 0x805d42, 'veneer')
  block(x, 0.41, z, 1.389, 0.702, 3.241)
  for (let side of [-1, 1]) {
    for (let end of [-1, 1]) {
      const u = x + side * 0.569,
        v = z + end * 1.391
      beam([u, 0.69, v], [u + side * 0.121, 0.028, v + 0.068 * end], 0.029, metal, 'inside')
      box(u + side * 0.12, 0.019, v + 0.069 * end, 0.081, 0.038, 0.086, ash, 'inside')
    }
    for (let j = -1; j <= 1; j++) {
      const u = x + side * (1.049 + 0.062 * Math.cos(j + x)),
        v = z + j * 0.856
      const yaw = (side * PI) / 2 + Math.sin(j * 2.387 + x) * 0.095
      const { part } = coordinates(u, v, yaw)
      part(0, 0.445, 0, 0.481, 0.058, 0.468, shell, 'inside')
      part(0, 0.663, 0.227, 0.485, 0.43, 0.064, shell, 'inside', 0, false, 0.139)
      part(0, 0.827, 0.18, 0.146, 0.036, 0.05, 0x302f2c)
      for (let q of [-1, 1]) {
        part(0.234 * q, 0.217, 0.161, 0.019, 0.417, 0.021, metal, 'inside', 0, false, -0.274)
        part(0.234 * q, 0.031, 0, 0.021, 0.018, 0.539, metal)
        part(0.234 * q, 0.231, -0.209, 0.021, 0.414, 0.02, metal, 'inside', 0, false, 0.09)
      }
      seats.push({ x: u, z: v, angle: yaw, y: 1.18, desk: true, public: true })
    }
  }
}

function atrium(coordinates) {
  const x = -115.235,
    z = 35.426,
    w = 14.73,
    d = 8.47
  box(x, 7.742, z, w + 0.15, 0.213, d + 0.147, 0x878077, 'cast')
  for (let i = -7; i <= 7; i++) {
    const u = x + i * 0.979
    for (let j = -4; j <= 4; j++) box(u, 7.575, z + j * 0.938, 0.963, 0.093, 0.922, 0xd0cbc3, 'acoustic')
    if (i % 3 === 1 || i % 3 === -2) box(u, 7.492, z, 0.037, 0.074, d - 0.677, 0xfff4db, 'lit')
  }
  for (let j of [-1, 1]) {
    let D = coordinates(x + j * w * 0.5, z, -PI * 0.5 * j)
    D.part(0, 5.586, 0, d + 0.416, 4.207, 0.257, chalk, 'plaster')
    D.part(0, 5.537, 0.141, d - 0.33, 2.543, 0.062, 0x76919e, 'frosted')
    D.part(0, 4.016, 0.171, d + 0.148, 0.579, 0.249, 0xd8cdc0, 'cast')
    for (let i = 0; i <= 5; i++) D.part((i - 2.5) * 1.605, 5.571, 0.169, 0.079, 2.623, 0.09, post)
  }
  const F = coordinates(x, z + d * 0.5, PI),
    { part } = F
  // Upper corridor, continuous dark pickets and the glazed study room.
  part(0, 5.611, -2.614, w + 0.259, 4.286, 0.341, 0xc6bbaa, 'plaster')
  part(0, 3.743, -1.324, w + 0.608, 0.612, 3.158, chalk, 'plaster')
  part(0, 7.312, -1.286, w + 0.31, 0.572, 3.485, 0xdcd7cf, 'plaster')
  part(0, 4.968, 0.093, w + 0.12, 0.062, 0.122, 0x2f3031)
  for (let j = 0; j <= 118; j++) part((j - 59) * 0.124, 4.485, 0.083, 0.024, 0.966, 0.041, 0x282e34)
  for (let j = -2; j <= 2; j++) {
    part(j * 2.839, 6.871, -1.421, 1.832, 0.071, 0.059, 0xfff1d1, 'lit')
    const u = j * 2.879
    part(u, 5.234, -2.404, 1.372, 2.397, 0.211, 0x5d493c)
    part(
      u,
      5.185,
      -2.254,
      1.212,
      2.367,
      0.104,
      j % 3 ? 0x536064 : 0xae7645,
      j % 3 ? 'frosted' : 'veneer',
    )
    part(u + (j % 2 ? 0.842 : -0.842), 5.381, -2.291, 0.192, 0.306, 0.09, ash)
  }
  for (let x of [-121.45, -115.46, -107.776]) {
    box(x, 3.808, 39.7, 0.331, 7.622, 0.33, 0xb4ac9c, 'cast')
    block(x, 1.747, 39.7, 0.321, 3.503, 0.321)
  }
  const south = coordinates(-118.462, 39.73, PI)
  south.part(0, 3.126, 0, 6.057, 0.884, 0.173, chalk, 'plaster', 0, true)
  south.part(0, 1.356, 0, 5.79, 2.727, 0.037, 0x5e7271, 'clearRail', 0, true)
  for (let i = -3; i <= 3; i++) south.part(0.951 * i, 1.363, 0.023, 0.054, 2.716, 0.085, ash)
  for (let i of [0.058, 0.902, 2.665]) south.part(0, i, 0.023, 5.82, 0.064, 0.095, ash)
  const monitor = coordinates(-112.985, 39.745, PI)
  monitor.part(0, 1.832, 0, 4.334, 3.717, 0.185, chalk, 'plaster', 0, true)
  monitor.part(0, 1.813, 0.116, 1.484, 0.908, 0.153, 0x27292a)
  art(
    monitor,
    PI,
    0,
    1.817,
    0.204,
    1.415,
    0.827,
    768,
    (ctx, w, h) => {
      ctx.fillStyle = '#902436'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#fff9ee'
      ctx.font = 'bold 30px Arial'
      ctx.fillText('SFSS   /   STUDENT UNION BUILDING', 39, 63)
      ctx.font = 'bold 49px Arial'
      ctx.fillText('Level 3000', 39, 145)
      ctx.font = '34px Arial'
      for (let [i, text] of [
        'GO Desk   ·   3100',
        'Student Lounge   ·   3110',
        'Meeting rooms   ·   3210 – 3230',
        'Group Lounge   ·   3400',
      ].entries())
        ctx.fillText(text, 39, 211 + i * 54)
    },
    'SUB-3000-info',
  )
}
export function unionLobby(coordinates, seats) {
  atrium(coordinates)
  goDesk(coordinates)
  niches(coordinates, seats)
  for (let x of [-119.311, -114.748]) table(coordinates, seats, x, 35.424)
  for (let [x, z, yaw] of [
    [-121.483, 37.232, -0.645],
    [-119.192, 38.551, 0.34],
    [-117.363, 38.472, -0.15],
    [-115.094, 38.533, 0.074],
    [-113.013, 38.512, 0.573],
    [-117.783, 32.282, 3.577],
    [-115.973, 32.34, 2.91],
    [-113.757, 32.73, 2.235],
  ]) {
    lowChair(coordinates, seats, x, z, yaw)
  }
}
