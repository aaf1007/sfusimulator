// Meeting and Event Services photographs show several arrangements of
// 126. This uses the hollow square, leaving an aisle at the west windows.
import * as T from 'three'
import { box, wall, cyl, beam, PI, sign, addMesh, group, canvasMap } from './kit.js'
import { inPolygon, block } from './space.js'
import { addLight } from './illumination.js'

const grey = 0x444647,
  steel = 0x969491,
  charcoal = 0x222628,
  cream = 0xf7eddb,
  cloth = 0x3a4854
const white = 0xf3ede4
function seat(r, chairs, coordinates, x, z, a) {
  const { point, part } = coordinates(x, z, a)
  function line(u, y, v, i, h, j, t, c = steel) {
    const [p, q] = point(u, v),
      [k, l] = point(i, j)
    beam([p, y, q], [k, h, l], t, c, 'inside', t, 6)
  }
  for (let s of [-1, 1]) {
    line(s * 0.242, 0.036, -0.203, s * 0.207, 0.458, -0.139, 0.019)
    line(s * 0.237, 0.036, 0.197, s * 0.207, 0.463, 0.159, 0.019)
    line(s * 0.236, 0.023, -0.203, s * 0.236, 0.023, -0.177, 0.026, charcoal)
    line(s * 0.235, 0.023, 0.197, s * 0.235, 0.023, 0.163, 0.026, charcoal)
    line(s * 0.209, 0.428, 0.151, s * 0.214, 0.797, 0.235, 0.018)
    if (r.id === '114' || r.id === '126') {
      line(s * 0.237, 0.368, -0.137, s * 0.247, 0.575, -0.114, 0.014, charcoal)
      line(s * 0.247, 0.575, -0.114, s * 0.247, 0.613, -0.072, 0.017, charcoal)
      part(s * 0.247, 0.618, 0.059, 0.048, 0.035, 0.301, 0x262928)
    }
    part(s * 0.102, 0.733, 0.217, 0.221, 0.328, 0.043, cloth, 'fabric', s * 0.133, false, 0.177)
    part(s * 0.102, 0.883, 0.243, 0.225, 0.067, 0.047, cloth, 'fabric', s * 0.14, false, 0.138)
  }
  part(0, 0.399, 0.011, 0.43, 0.071, 0.409, charcoal)
  part(0, 0.45, 0.004, 0.449, 0.085, 0.418, 0x615f59, 'fabric')
  part(0, 0.539, 0.169, 0.406, 0.139, 0.083, charcoal)
  chairs.push({ x, y: 1.197, z, angle: a, desk: true, room: r })
}

function conferenceTable(coordinates, x, z, width, a) {
  const { part } = coordinates(x, z, a)
  part(0, 0.732, 0, width, 0.054, 0.769, 0xd8ccbe, 'inside', 0, true)
  part(0, 0.706, 0, width + 0.006, 0.011, 0.773, 0x625e5d)
  part(0, 0.662, 0, width - 0.159, 0.079, 0.148, steel)
  for (let s of [-1, 1]) {
    const end = s * (width * 0.5 - 0.27)
    part(end, 0.351, 0, 0.061, 0.692, 0.058, steel)
    part(end, 0.035, 0, 0.059, 0.056, 0.639, steel)
    for (let k of [-1, 1]) {
      part(end, 0.671, 0.194 * k, 0.042, 0.047, 0.373, steel)
      part(end, 0.044, 0.297 * k, 0.074, 0.066, 0.041, grey)
    }
  }
}
function screen(text, x, z, y, a, w, asleep = false) {
  const h = (w * 9) / 16,
    c = Math.cos(a),
    s = Math.sin(a)
  box(x, y, z, w + 0.059, h + 0.062, 0.067, 0x161a19, 'inside', a)
  if (asleep) {
    box(x + s * 0.044, y, z + c * 0.044, w, h, 0.024, 0x23272a, 'inside', a)
  } else {
    const map = canvasMap(768, 432, (ctx, u, v) => {
      const grad = ctx.createLinearGradient(0, 0, u, v)
      grad.addColorStop(0, '#a9022a')
      grad.addColorStop(0.47, '#d92148')
      grad.addColorStop(1, '#e43857')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, u, v)
      ctx.beginPath()
      ctx.moveTo(423, 0)
      ctx.lineTo(u, 0)
      ctx.lineTo(u, v)
      ctx.lineTo(651, v)
      ctx.closePath()
      ctx.save()
      ctx.clip()
      ctx.fillStyle = '#83b9d0'
      ctx.fillRect(0, 0, u, v)
      ctx.fillStyle = '#314657'
      ctx.fillRect(420, 177, 400, 255)
      for (let i = 0; i < 6; i++) {
        const b = 399 + i * 72
        ctx.fillStyle = '#c8b598'
        ctx.fillRect(b, 172, 16, 213)
        ctx.fillStyle = '#e6d7bb'
        ctx.fillRect(b + 1, 161, 35, 83)
        ctx.fillStyle = '#fcf1db'
        ctx.fillRect(b + 3, 302, 72, 10)
      }
      ctx.fillStyle = '#d4c8b3'
      ctx.fillRect(410, 349, 400, 83)
      ctx.fillStyle = '#407a8d'
      ctx.fillRect(420, 387, 400, 65)
      ctx.restore()
      ctx.strokeStyle = '#ffffff99'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(422, 0)
      ctx.lineTo(650, v)
      ctx.stroke()
      ctx.fillStyle = '#fff'
      ctx.font = 'bold 34px Arial'
      ctx.fillText('SFU', 33, 54)
      ctx.font = 'bold 57px Arial'
      ctx.fillText(text, 46, 219)
      ctx.font = '29px Arial'
      ctx.fillText('Halpern Centre', 48, 265)
    })
    const m = new T.MeshBasicMaterial({ map })
    m.userData.ownsMap = true
    const panel = addMesh(new T.PlaneGeometry(w, h), m, group('indoors'), false, false)
    panel.position.set(x + s * 0.039, y, z + c * 0.039)
    panel.rotation.y = a
    addLight(x, z, w * 0.93, 3.031, 0.524, a, 2)
  }
  box(x, y - h * 0.5 - 0.056, z, 0.379, 0.045, 0.081, grey, 'inside', a)
}
function boardroom(r, chairs, coordinates) {
  const x = r.id === '111' ? -91.305 : -91.958,
    z = r.id === '111' ? -72.381 : -50.267
  const w = r.id === '111' ? 3.37 : 4.619,
    north = z - 1.923
  const top = 0xc08149
  // Capsule-shaped veneer table and cylindrical steel pedestals.
  wall(x, 0.74, z, 1.104, 0.069, 1.166, top, 'oak')
  for (let s of [-1, 1]) {
    cyl(x, 0.74, z + s * 0.583, 0.553, 0.553, 0.068, top, 'oak', 32)
    cyl(x, 0.379, z + s * 0.584, 0.112, 0.124, 0.711, grey, 'inside', 12)
    cyl(x, 0.033, z + s * 0.584, 0.349, 0.366, 0.064, charcoal, 'inside', 16)
    block(x, 0.398, z + s * 0.694, 0.911, 0.752, 0.678)
    seat(r, chairs, coordinates, x, z + s * 1.412, s === 1 ? 0 : PI)
    for (let j = -1; j <= 1; j++)
      seat(r, chairs, coordinates, x + s * 0.888, z + j * 0.733, (s * PI) / 2)
  }
  box(x, 0.787, z, 0.239, 0.025, 0.468, charcoal, 'inside')
  box(x, 0.803, z, 0.189, 0.014, 0.39, grey, 'inside')
  box(x - 0.212, 0.791, z + 0.477, 0.262, 0.034, 0.195, 0xfafaf5, 'inside', -0.058)
  for (let i = 0; i < 3; i++)
    box(x - 0.22, 0.811, z + 0.424 + i * 0.036, 0.165, 0.006, 0.009, grey, 'inside', -0.058)
  cyl(x + 0.112, 0.835, z - 0.357, 0.064, 0.159, 0.097, charcoal, 'inside', 8)
  screen('', x, z + 1.876, 1.674, PI, 1.671, true)
  box(x, 1.124, z + 1.824, 0.562, 0.099, 0.109, grey, 'inside')
  box(x + 0.923, 1.114, z + 1.616, 0.705, 1.595, 0.045, 0xaeb4ae, 'inside', -0.188)
  box(x + 0.939, 1.114, z + 1.585, 0.667, 1.533, 0.043, 0xf0edea, 'inside', -0.188)
  if (r.id === '123') {
    wall(-94.093, 0.715, -49.454, 0.439, 0.073, 2.34, 0xbe8449, 'oak')
    for (let s of [-1, 1]) box(-94.06, 0.367, -49.455 + 0.944 * s, 0.347, 0.695, 0.046, grey, 'inside')
  }
  for (let k = -2; k <= 2; k++) {
    box(x + (k * w) / 5, 2.761, z, 0.021, 0.039, 4.059, 0xada797, 'inside')
    box(x, 2.761, z + k * 0.823, w, 0.039, 0.022, 0xada797, 'inside')
  }
  for (let s of [-1, 1]) {
    box(x, 2.734, z + 0.857 * s, 0.528, 0.049, 1.064, 0xfff1d2, 'lit')
    box(x - 0.006, 2.731, z + s * 0.856, 0.042, 0.056, 1.082, white)
  }
}

function roundRoom(r, chairs, coordinates) {
  // A stepped, curved ceiling band follows the outside arc.
  for (let i = 0; i < r.curve.length - 1; i++) {
    const [x, z] = r.curve[i],
      [a, b] = r.curve[i + 1]
    const yaw = Math.atan2(b - z, x - a),
      w = Math.hypot(a - x, b - z)
    const { part, point } = coordinates((x + a) * 0.5, (z + b) * 0.5, yaw)
    for (let k = 0; k < 3; k++)
      part(
        0,
        3.205 + 0.081 * k,
        1.162 + 0.379 * k,
        w * (1 - (k - 1) * 0.044) + 0.08,
        0.309,
        2.339 + 0.805 * k,
        0xeaded0,
        'plaster',
      )
    const [lx, lz] = point(0, 0.961)
    cyl(lx, 3.047, lz, 0.113, 0.113, 0.038, 0xad9c7f, 'inside')
    cyl(lx, 3.025, lz, 0.081, 0.084, 0.029, 0xffdeb3, 'lit')
    if (i === 1 || i === 5) {
      const [u, v] = point(w * 0.47, 0.317)
      cyl(u, 1.542, v, 0.137, 0.137, 3.099, 0xb7ab96, 'cast', 16)
      block(u, 1.509, v, 0.274, 3.026, 0.295)
    }
    if (i === 2 || i === 3 || i === 4 || i === 5) {
      for (let k of [-1, 1]) seat(r, chairs, coordinates, ...point(k * 0.291, 0.673), yaw + PI)
    }
  }
  const x = -97.985,
    z = -72.756
  for (let s of [-1, 1]) {
    for (let j of [-1, 1]) {
      conferenceTable(coordinates, x + j * 0.918, z + s * 1.774, 1.834, 0)
      for (let k of [-1, 1])
        seat(r, chairs, coordinates, x + j * 0.918 + k * 0.403, z + s * 2.415, s > 0 ? 0 : PI)
    }
    conferenceTable(coordinates, x - 2.179, z + s * 0.694, 1.389, PI / 2)
    for (let k of [-1, 1]) seat(r, chairs, coordinates, x - 2.872, z + s * 0.694 + k * 0.374, -PI / 2)
  }
  screen('', -94.88, -72.782, 1.717, -PI / 2, 1.917, true)
  box(-94.925, 1.119, -72.775, 0.114, 0.086, 0.707, grey, 'inside')
  box(-95.157, 1.258, -70.506, 0.498, 2.335, 0.746, 0xdbd8ce, 'plaster')
  box(-95.435, 1.593, -70.506, 0.054, 0.757, 0.62, 0x424649, 'inside')
  box(-95.469, 1.61, -70.503, 0.037, 0.098, 0.491, white)
  for (let i = 0; i < 3; i++)
    box(-97.752, 3.378, -70.665 - i * 1.947, 3.301, 0.044, 0.069, 0xffedd5, 'lit')
}
function longRoom(r, chairs, coordinates) {
  const x = -99.294,
    z = -49.493,
    width = 9.224,
    depth = 17.075
  for (let i = -7; i <= 7; i++) {
    const a = x + i * 0.61
    box(a, 3.293, z, 0.014, 0.043, depth, 0xaaa39c, 'inside')
  }
  for (let j = -7; j <= 7; j++) box(x, 3.294, z + j * 1.179, width, 0.044, 0.019, 0xaaa39c, 'inside')
  for (let i = 0; i < 3; i++)
    for (let j = -3; j <= 3; j++) {
      const u = x + (i - 1) * 2.437,
        v = z + 2.358 * j
      box(u, 3.329, v, 0.61, 0.095, 1.201, 0xb8b1a4)
      if ((j + 8) % 3 === 1 && i === 1) {
        for (let k = -3; k <= 3; k++) box(u + k * 0.067, 3.263, v, 0.033, 0.049, 0.578, grey, 'inside')
      } else {
        box(u, 3.255, v, 0.569, 0.036, 1.132, 0xffebc8, 'lit')
        for (let k of [-1, 1]) box(u + k * 0.199, 3.226, v, 0.041, 0.067, 1.133, 0xf8edd6)
      }
    }
  for (let s of [-1, 1]) {
    box(x + s * 3.629, 3.136, z, 0.469, 0.541, depth, 0xe8e1d4, 'plaster')
    box(x + s * 3.558, 2.891, z, 0.647, 0.129, depth, white, 'plaster')
    for (let k = 0; k < 4; k++)
      cyl(x + s * 3.601, 2.794, z + (k - 1.5) * 3.934, 0.082, 0.08, 0.083, 0xffefcc, 'lit')
    const u = x + s * 2.684
    for (let i = 0; i < 6; i++) {
      conferenceTable(coordinates, u, -54.007 + i * 1.804, 1.801, PI / 2)
      for (let k of [-1, 1])
        seat(r, chairs, coordinates, u + s * 0.676, -54.007 + i * 1.804 + k * 0.397, (s * PI) / 2)
    }
    for (let i = -1; i <= 1; i++) {
      conferenceTable(coordinates, x + i * 1.535, z + s * 5.406, 1.532, 0)
      for (let k of [-1, 1])
        seat(r, chairs, coordinates, x + i * 1.535 + k * 0.378, z + s * 6.038, s > 0 ? 0 : PI)
    }
  }
  // Mirrored repeater displays let both sides see the presentation.
  box(x, 3.098, z, 7.359, 0.627, 0.621, white, 'plaster')
  for (let s of [-1, 1]) {
    const a = x + s * 1.76
    box(a, 2.812, z, 0.077, 0.613, 0.087, grey, 'inside')
    for (let k of [-1, 1]) screen('HAL 126', a, z + k * 0.112, 2.514, k < 0 ? PI : 0, 1.417)
  }
  for (let i = 0; i < 4; i++) {
    const a = -45.233 - i * 2.848
    if (i === 1) continue
    screen('HAL 126', -94.893, a, 1.897, -PI * 0.5, 1.806)
  }
  for (const [v, w] of [
    [-47.369, 1.794],
    [-54.106, 1.128],
  ]) {
    box(-94.767, 1.612, v, 0.067, 1.281, w, grey, 'inside')
    box(-94.821, 1.612, v, 0.062, 1.219, w - 0.079, white, 'inside')
  }
  for (let j = 0; j < 4; j++) {
    const v = z + (j - 1.5) * 4.158
    cyl(-103.531, 1.527, v, 0.134, 0.134, 3.082, 0xb1aa9a, 'cast', 12)
    block(-103.53, 1.552, v, 0.226, 3.11, 0.232)
  }
  screen('HAL 126', x, -40.989, 1.831, PI, 3.447)
  box(x, 2.851, -40.972, 3.689, 0.157, 0.177, 0x504e4a, 'inside')
  box(x, 2.921, -44.989, 0.075, 0.743, 0.088, steel, 'inside')
  box(x, 2.655, -44.99, 0.562, 0.196, 0.53, 0xcac7c3, 'inside')
  box(x - 0.166, 2.647, -44.71, 0.128, 0.117, 0.028, 0xc6ecf2, 'lit')
}
export function halpernRoom(r, chairs, coordinates) {
  if (r.id === '126') longRoom(r, chairs, coordinates)
  else if (r.id === '114') roundRoom(r, chairs, coordinates)
  else boardroom(r, chairs, coordinates)
}

export function halpernLobby(coordinates) {
  // Keep the long west view and both diagonal door approaches clear.
  for (const side of [-1, 1]) {
    const z = -63.535 + side * 2.687,
      a = side === 1 ? PI : 0
    const { part, label } = coordinates(-96.376, z, a)
    part(0, 1.468, 0, 3.769, 2.823, 0.099, 0x986338, 'veneer')
    for (let i = -15; i <= 15; i++)
      part(i * 0.121, 1.488, 0.083, 0.097, 2.767, 0.122, i % 3 === 0 ? 0xc4925c : 0xb27a43, 'veneer')
    if (side < 0) {
      part(0, 1.887, 0.157, 2.898, 0.643, 0.041, 0x463837)
      label('Halpern Centre', 0, 1.907, 0.187, 2.637, 0.466, null, '#fff5dd')
      part(0, 0.579, 0.631, 3.147, 1.122, 0.687, 0x7d5541, 'veneer', 0, true)
      part(0, 1.132, 0.663, 3.224, 0.089, 0.85, 0xddd7c8, 'cast')
      for (let k = 0; k < 9; k++)
        part(0, 0.371 + k * 0.081, 0.998, 3.078, 0.039, 0.068, 0xb28a66, 'veneer')
      part(0.311, 1.198, 0.6, 0.496, 0.047, 0.376, grey)
      part(0.311, 1.339, 0.507, 0.068, 0.256, 0.05, grey)
      part(0.311, 1.498, 0.568, 0.661, 0.36, 0.056, charcoal)
      part(-0.692, 1.21, 0.517, 0.388, 0.066, 0.521, 0xf2eee7)
      part(-0.819, 1.245, 0.517, 0.121, 0.018, 0.507, 0xb8123d)
    } else {
      part(0, 1.788, 0.209, 2.059, 1.091, 0.111, 0xe7ddcf)
      label('SFU', 0, 1.863, 0.277, 0.705, 0.419, '#bf1233', '#fff')
      label('Meeting, Event and Conference Services', 0, 1.47, 0.28, 1.924, 0.178, null, '#373938')
    }
    part(0, 2.913, 0.48, 3.955, 0.443, 1.277, 0xe6e1da, 'plaster')
    for (let x of [-1.342, 0, 1.342]) {
      const [u, v] = coordinates(-96.376, z, a).point(x, 0.699)
      cyl(u, 2.686, v, 0.09, 0.093, 0.037, 0xffebc8, 'lit', 12)
    }
  }
  const x = -89.826
  for (let s of [-1, 1]) {
    const v = -63.548 + s * 0.81
    box(x, 1.376, v, 0.069, 2.736, 1.59, 0x94a8a5, 'frosted')
    for (let k of [-1, 1]) box(x - 0.021, 1.402, v + k * 0.824, 0.139, 2.821, 0.103, 0xac824e, 'oak')
    box(x - 0.038, 0.171, v, 0.086, 0.242, 1.56, steel)
    box(x - 0.092, 1.166, v - s * 0.638, 0.067, 0.719, 0.043, grey)
  }
  box(x, 2.303, -63.548, 0.133, 0.142, 3.269, grey)
  sign('EXIT', x - 0.095, 2.531, -63.548, 0.662, 0.234, -PI / 2, '#277556')
  box(-90.798, 0.009, -63.548, 1.964, 0.027, 3.268, 0x4c4b46, 'carpet')
  for (let i = -4; i <= 4; i++) {
    const z = -63.557 + i * 0.261
    box(-101.34, 2.9, z, 4.591, 0.134, 0.239, 0xbf8759, 'veneer')
    if (i % 3 === 0) box(-101.34, 2.818, z, 4.387, 0.059, 0.072, 0xffe3b9, 'lit')
  }
}
