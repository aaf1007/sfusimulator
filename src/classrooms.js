import { westPhoto, westFinish } from './west-rooms.js'
import { seminarFinish } from './seminar-wing.js'
import { writingSurface } from './boards.js'
import * as T from 'three'
import { addMesh, group, metal, PI, TAU, canvasMap, cyl, beam, box } from './kit.js'
import { inPolygon } from './space.js'
import { addLight } from './illumination.js'
const black = 0x252a2f,
  silver = 0xb2b3ad,
  porcelain = 0xe6e5de
const red = 0x9b2636
const tabletAQ = ['5005', '5006', '5007', '5008', '5016', '5018', '5030', '5037']
export function treatment(room) {
  const {
    b,
    id,
    type,
    fit: [, , , w, d],
  } = room
  const lab = type === 'lab' || (b === 'EDB' && id === '8504')
  const education = b === 'EDB',
    west = b === 'WMC',
    aq = b === 'AQ'
  const upper = aq && id.startsWith('5')
  const tablets = upper && tabletAQ.includes(id)
  const small = type === 'seminar' || w < 4.62 || d < 3
  const tv = education && ['7505', '8502', '7509', '7610', '8620.1', '8620.2'].includes(id)
  const hub = education && id.startsWith('8620')
  const concrete = education && !hub && !small
  const polished = room.desks && ['SECB', 'BLU', 'SWH'].includes(b)
  const white =
    b === 'TASC2' ||
    b === 'SWH' ||
    education ||
    lab ||
    (b === 'BLU' && id === '11901') ||
    b === 'SECB' ||
    (aq && (!upper || !tablets))
  const board = white ? 0xf0efea : b === 'BLU' ? 0x2d2e2e : west ? 0x393d3c : 0x304842
  const paint = education ? 0xd7d5c8 : upper ? 0xdedbc9 : west ? 0xe3dfd1 : lab ? 0xd2cabe : 0xd4cabe
  const carpet = hub || small || b === 'BLU' || (lab && !aq)
  const floor = polished
    ? b === 'SECB'
      ? 0x9d9b95
      : 0xa7997f
    : education
      ? hub
        ? 0x8e8380
        : 0x726d67
      : upper
        ? 0xb4b3ac
        : west
          ? id === '2230'
            ? 0x855e61
            : 0xabaeae
          : lab
            ? 0x96897c
            : b === 'BLU'
              ? 0x717c84
              : 0xb0a698
  const display = tv
    ? 'TV'
    : small
      ? 'none'
      : lab || education || d > 9.9 || b === 'SWH' || b === 'BLU'
        ? 'projector'
        : 'none'
  const look = {
    education,
    west,
    aq,
    polished,
    upper,
    tablets,
    lab,
    small,
    hub,
    concrete,
    white,
    board,
    paint,
    floor,
    carpet,
    display,
  }
  if (education && ['8504', '7509', '7505', '7506'].includes(id))
    Object.assign(look, { polished: true, floor: 0x827e77, paint: 0xebe9e1 })
  if (education && ['7608', '7600', '7610'].includes(id))
    Object.assign(look, { floor: 0xaba9a4, paint: 0xeceae3 })
  if (education && id === '8504') Object.assign(look, { display: 'TV' })
  if (aq && id.startsWith('41'))
    Object.assign(look, { floor: 0xc2c1bb, paint: 0xe6e2d9, polished: true })
  if (aq && id.startsWith('3148.'))
    Object.assign(look, {
      floor: id === '3148.1' ? 0x797379 : 0xae9f8e,
      carpet: id === '3148.1',
      paint: 0xe6dcce,
    })
  if (aq && id === '2120') Object.assign(look, { floor: 0xa9543b, paint: 0xe0dccf })
  if (westPhoto(room)) Object.assign(look, westFinish(room))
  if (room.desks && (west || b === 'RCB')) Object.assign(look, seminarFinish(room))
  return look
}
const clockFace = canvasMap(192, 192, (c, w, h) => {
  c.translate(96, 96)
  c.beginPath()
  c.arc(0, 0, 95, 0, TAU)
  c.fillStyle = '#353637'
  c.fill()
  c.beginPath()
  c.arc(0, 0, 89, 0, TAU)
  c.fillStyle = '#f8f8f2'
  c.fill()
  c.lineCap = 'round'
  c.strokeStyle = '#272a2c'
  for (let j = 0; j < 60; j++) {
    c.beginPath()
    c.lineWidth = j % 5 ? 1.8 : 3.7
    c.moveTo(0, -84)
    c.lineTo(0, j % 5 ? -80 : -75)
    c.stroke()
    c.rotate(PI / 30)
  }
  c.fillStyle = '#1e2424'
  c.font = 'bold 15px Arial'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (let j = 1; j <= 12; j++) c.fillText(j, 63 * Math.sin((j * PI) / 6), -63 * Math.cos((j * PI) / 6))
  for (let [angle, l, t] of [
    [-0.93, 39, 6],
    [1.047, 54, 4.5],
    [2.59, 64, 1.8],
  ]) {
    c.save()
    c.rotate(angle)
    c.beginPath()
    c.moveTo(0, 6)
    c.lineTo(0, -l)
    c.lineWidth = t
    c.strokeStyle = t < 2 ? '#c33135' : '#262b2b'
    c.stroke()
    c.restore()
  }
})
const dial = new T.MeshBasicMaterial({ map: clockFace, transparent: true, alphaTest: 0.34 })
dial.userData.shared = true
export function clockAt(F, x, y, v, yaw, r = 0.163) {
  const [u, z] = F.point(x, v)
  const face = addMesh(new T.PlaneGeometry(r * 2, r * 2), dial, group('indoors'), false, false)
  face.position.set(u, y, z)
  face.rotation.y = yaw
}
export function roomGarnish(r, F, high, look) {
  const { part, point } = F
  const [ux, uz, a, w, d] = r.fit
  const { board, small, upper, education, white, display, west } = look
  const doors = r.doors || [r.door]
  let width = Math.min(small ? 2.66 : 8.88, w * 0.844)
  for (const [x, z, yaw, half] of doors) {
    const offset = (x - ux) * Math.cos(a) - (z - uz) * Math.sin(a)
    const depth = (x - ux) * Math.sin(a) + (z - uz) * Math.cos(a)
    if (Math.abs(depth) < 0.65 && Math.abs(Math.cos(a - yaw)) > 0.855)
      width = Math.min(width, Math.max(1.42, 2 * (Math.abs(offset) - half - 0.259)))
  }
  const hasSpace = (u, v = 0.263) => {
    const [x, z] = point(u, v)
    return inPolygon(x, z, r.p) && doors.every(([dx, dz, , w]) => Math.hypot(x - dx, z - dz) > w + 0.38)
  }
  const position = Math.min(w * 0.369, 4.21)
  if (w > 3.83 && hasSpace(position)) clockAt(F, position, high - 0.438, 0.112, a, small ? 0.134 : 0.167)
  if (board && !['TV'].includes(display)) {
    const h = small ? 1.04 : 1.316,
      y = 1.565
    part(0, y, 0.107, width + 0.099, h + 0.094, 0.085, 0x717377)
    part(0, y, 0.158, width, h, 0.05, board, white ? 'boardEnamel' : 'chalk')
    writingSurface(r, F, width - 0.049, h - 0.098, y + 0.022, 0.191, white)
    part(0, y - h / 2 - 0.023, 0.212, width + 0.068, 0.042, 0.219, silver)
    for (let side of [-1, 1]) {
      part(0, y + side * (h * 0.5 + 0.018), 0.191, width + 0.099, 0.035, 0.056, 0xbaaca1)
      part(side * (width * 0.5 + 0.016), y, 0.195, 0.03, h + 0.06, 0.055, silver)
      if (width > 5.22) part(side * width * 0.266, y, 0.194, 0.025, h, 0.024, 0x767470)
    }
    const shelf = y - h * 0.5 + 0.018
    part(-width * 0.327, shelf + 0.016, 0.243, 0.157, 0.054, 0.085, 0x2f363b)
    for (let j = 0; j < 4; j++) {
      let u = width * 0.36 - j * 0.165
      part(u, shelf + 0.009, 0.25, 0.115, 0.022, 0.024, 0xe5e4d9)
      part(
        u - 0.059,
        shelf + 0.01,
        0.25,
        0.025,
        0.025,
        0.027,
        white ? [black, red, 0x277269, 0x23568c][j] : porcelain,
      )
    }
    if (look.west || look.upper || r.b === 'BLU') {
      for (let j of [-1, 1]) part(j * width * 0.25, 2.49, 0.17, width * 0.455, 0.09, 0.098, silver)
    }
  }
  if (!small && w > 4.23) {
    for (let q of [-1, 1]) {
      const u = q * (w / 2 - 0.354)
      if (!hasSpace(u)) continue
      part(u, high - 0.44, 0.23, 0.209, 0.316, 0.222, black, 'fabric', 0, false, 0.171)
      part(u, high - 0.45, 0.353, 0.177, 0.262, 0.038, 0x34373c, 'fabric', 0, false, 0.171)
      part(u, 0.334, 0.11, 0.132, 0.165, 0.026, 0x918980)
      for (let j of [-1, 1]) part(u, 0.333 + j * 0.034, 0.124, 0.031, 0.031, 0.023, 0x555353)
    }
    if (hasSpace(-position)) {
      part(-position, 2.41, 0.135, 0.16, 0.112, 0.072, 0x963435)
      part(-position, 2.407, 0.174, 0.139, 0.042, 0.019, 0xe1ccbf)
    }
  }
  if (d > 5.2 && w > 3.6) {
    const rdepth = d - 0.31
    // Marker rails, acoustic lining and tack strips run along the exterior wall of the older AQ rooms.
    const center = point(0, rdepth),
      occupied = Math.hypot(center[0] - r.door[0], center[1] - r.door[1])
    if (occupied > 2.4 && hasSpace(0, rdepth) && !r.window && d < 14) {
      const u = point(0, rdepth + 0.23)
      if (inPolygon(...u, r.p))
        part(0, 2.26, rdepth + 0.17, Math.min(3.2, w * 0.5), 0.092, 0.053, 0xa9a090)
    }
  }
}
export function services(r, F, high, look) {
  const { part, point } = F
  const [x, z, a, w, d] = r.fit
  const usable = r.usable
  let W = w,
    D = d,
    cx = 0,
    cz = d / 2
  if (usable) {
    const [u, v, dx, dz] = usable
    cx = (u - x) * Math.cos(a) - (v - z) * Math.sin(a)
    cz = (u - x) * Math.sin(a) + (v - z) * Math.cos(a)
    W = Math.abs(Math.cos(a)) > 0.72 ? dx : dz
    D = Math.abs(Math.cos(a)) > 0.72 ? dz : dx
  }
  const contains = (u, v) => inPolygon(...point(u, v), r.p)
  const { education, concrete, hub, small } = look
  const count = Math.max(1, Math.floor(W / (small ? 2.34 : 2.73) + 0.37))
  const n = Math.max(1, Math.floor(D / 2.74 + 0.37))
  if (concrete || hub || r.b === 'BLU') {
    const y = high - 0.179,
      paint = 0xc2c0b6
    for (let i of [-1, 1]) {
      const u = cx + i * W * 0.32
      const [p, q] = point(u, cz - D * 0.486),
        [s, t] = point(u, cz + D * 0.486)
      beam([p, y, q], [s, y, t], 0.153, paint, 'inside', 0.153, 12)
      for (let j = 0; j < n; j++) {
        const v = cz + D * ((j + 0.5) / n - 0.5)
        part(u, y, v, 0.335, 0.335, 0.042, 0xa6a69e, 'inside')
        part(u, y - 0.16, v, 0.22, 0.043, 0.56, 0x676c6c)
        for (let k = -3; k <= 3; k++) part(u, y - 0.188, v + k * 0.064, 0.198, 0.02, 0.024, silver)
      }
      part(cx + i * W * 0.45, y + 0.088, cz, 0.106, 0.158, D * 0.99, 0xb5b4a9)
    }
    part(cx, high - 0.073, cz, W, 0.131, 0.16, 0xc6c4b5)
  }
  for (let i = 0; i < count; i++) {
    let U = cx + ((i + 0.5) / count - 0.5) * W
    for (let j = 0; j < n; j++) {
      const V = cz + D * ((j + 0.5) / n - 0.5)
      if (!contains(U, V)) continue
      const scale = Math.min(1.28, (D / n) * 0.74)
      if (hub) {
        const [x, z] = point(U, V)
        cyl(x, high - 0.346, z, 0.468, 0.468, 0.124, 0xb9b8b0, 'inside', 16)
        cyl(x, high - 0.427, z, 0.441, 0.441, 0.028, 0xfff0da, 'lit', 16)
        cyl(x, high - 0.148, z, 0.018, 0.018, 0.31, black, 'inside', 6)
      } else if (concrete) {
        part(U, high - 0.447, V, 0.133, 0.111, scale * 1.32, 0xbfc0bb)
        part(U, high - 0.509, V, 0.117, 0.032, scale * 1.31, 0xfff6ee, 'lit')
        for (let k of [-1, 1]) part(U, high - 0.217, V + scale * k * 0.53, 0.012, 0.43, 0.012, metal)
      } else {
        const t = 0.505
        part(U, high - 0.049, V, t + 0.081, 0.098, scale + 0.084, 0x878784)
        part(U, high - 0.105, V, t, 0.036, scale, 0xfff5e4, 'lit')
        for (let k of [-1, 1]) part(U + k * t * 0.31, high - 0.127, V, 0.013, 0.016, scale, 0xdfd9cf)
        if ((i + j) % 2 === 0 && W > 2.97) {
          const u = U + 0.77
          if (contains(u + 0.32, V)) {
            part(u, high - 0.035, V, 0.552, 0.072, 0.457, 0x626669)
            for (let k = -3; k <= 3; k++)
              part(u, high - 0.079, V + k * 0.06, 0.512, 0.015, 0.032, 0xc1bfb1)
          }
        }
      }
    }
  }
}
export function devices(F, x, z, y = 0.778, kind = 'desktop') {
  const { part } = F
  if (kind === 'desktop') {
    part(x, y + 0.021, z, 0.228, 0.036, 0.193, black)
    part(x, y + 0.172, z, 0.06, 0.315, 0.076, black)
    part(x, y + 0.352, z, 0.539, 0.346, 0.05, black)
    part(x, y + 0.36, z + 0.028, 0.497, 0.286, 0.012, 0xffffff, 'display')
    part(x + 0.209, y + 0.199, z + 0.029, 0.031, 0.006, 0.007, 0xa2d477)
    part(x, y + 0.018, z + 0.226, 0.37, 0.023, 0.137, 0x222629)
    for (let i = 0; i < 4; i++) part(x, y + 0.031, z + 0.196 + i * 0.025, 0.339, 0.008, 0.017, 0x494c51)
    part(x + 0.253, y + 0.022, z + 0.214, 0.061, 0.038, 0.101, 0x2d3034)
  } else if (kind === 'book') {
    part(x, y + 0.019, z, 0.18, 0.038, 0.24, 0x953846)
    part(x, y + 0.019, z, 0.176, 0.026, 0.243, 0xf5eddd)
    part(x + 0.039, y + 0.054, z + 0.007, 0.009, 0.012, 0.157, 0x32465c, 'inside', 0, false, 0, 0.35)
  } else {
    part(x, y + 0.012, z, 0.331, 0.023, 0.229, 0x5a6066)
    part(x, y + 0.119, z - 0.101, 0.327, 0.207, 0.019, 0x42474d, 'inside', 0, false, -0.16)
    part(x, y + 0.119, z - 0.089, 0.309, 0.186, 0.008, 0xffffff, 'display', 0, false, -0.16)
    part(x, y + 0.026, z - 0.008, 0.288, 0.008, 0.102, 0x1e2227)
  }
}
