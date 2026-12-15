import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { PI, TAU, metal, box, beam, cyl, group, sign, spot, mat } from './kit.js'
import { devices, services, treatment, clockAt } from './classrooms.js'
import { glazing } from './windows.js'
import { addLight } from './illumination.js'
import { block, inPolygon, solid } from './space.js'

const charcoal = 0x2c3035,
  sand = 0xe7d7bf,
  steel = 0x9a9d9c,
  red = 0xb82443
export const specialTypes = ['gaming', 'dance', 'ballroom', 'music', 'group', 'meeting']
export function roomFinish(r) {
  if (r.b === 'LIB' && r.id === '2106') return [3.12, 0xd6bd78, 0xe8d6bc, 'vinyl']
  if (r.type === 'gaming') return [3.27, 0x484953, 0x413d45, 'carpet']
  if (r.type === 'dance') return [3.64, 0xd1ccc2, 0xd3aa78, 'parquet']
  if (r.type === 'ballroom') return [5.57, 0xc5c3ba, 0xbe915e, 'parquet']
  if (r.type === 'music') return [3.01, 0xcac7c0, 0x5c5c5b, 'carpet']
  return [3.12, 0xd2cbc0, 0x847f7a, 'carpet']
}
function chair(r, chairs, coordinates, x, z, a, palette = charcoal, kind = 'meeting') {
  if (!inPolygon(x, z, r.p) || Math.hypot(x - r.door[0], z - r.door[1]) < 0.865 || solid(x, 0, z, 0.143))
    return
  const { part } = coordinates(x, z, a)
  const game = kind === 'gaming',
    event = kind === 'ballroom'
  chairs.push({ x, y: 1.174, z, angle: a, room: r, desk: !event })
  part(0, 0.443, 0, 0.444, 0.084, 0.419, palette, 'fabric')
  part(0, 0.692, 0.196, 0.438, 0.397, 0.065, palette, 'fabric', 0, false, 0.103)
  if (game) {
    part(0, 1.002, 0.244, 0.42, 0.332, 0.064, 0x24262e, 'fabric', 0, false, 0.147)
    part(0, 1.132, 0.246, 0.32, 0.134, 0.072, palette, 'fabric')
    for (let s of [-1, 1]) {
      part(0.218 * s, 0.847, 0.173, 0.046, 0.61, 0.096, 0xab1d3e, 'fabric', 0, false, 0.129)
      part(0.243 * s, 0.556, 0.05, 0.038, 0.176, 0.041, metal)
      part(0.243 * s, 0.646, 0, 0.054, 0.05, 0.29, 0x484851)
    }
  }
  if (event) {
    for (let i of [-1, 1]) {
      part(0.179 * i, 0.214, 0.164, 0.026, 0.44, 0.036, steel)
      part(0.179 * i, 0.214, -0.162, 0.026, 0.44, 0.036, steel)
    }
  } else {
    part(0, 0.236, 0, 0.086, 0.42, 0.078, metal)
    for (let i = 0; i < 5; i++) {
      const angle = (i * TAU) / 5
      part(
        0.116 * Math.sin(angle),
        0.058,
        0.116 * Math.cos(angle),
        0.042,
        0.061,
        0.275,
        metal,
        'inside',
        angle,
      )
    }
  }
}

function gaming(r, F, coordinates, chairs) {
  const { part, point, label } = F
  // Two eight-station banks and two console displays, facing a common centre aisle.
  for (let s of [-1, 1]) {
    const a = r.fit[2] - (s * PI) / 2
    const desk = coordinates(...point(s * 3.648, 6.429), a)
    desk.part(0, 0.727, 0, 8.38, 0.087, 0.778, 0x505255, 'inside', 0, true)
    desk.part(0, 0.654, -0.291, 8.28, 0.107, 0.11, 0xbc2144)
    desk.part(0, 0.19, 0.308, 8.37, 0.061, 0.059, 0x393e47)
    for (let j = 0; j < 8; j++) {
      let u = (j - 3.5) * 1.043
      const seat = desk.point(u, 0.67)
      chair(r, chairs, coordinates, ...seat, a, 0x252430, 'gaming')
      devices(desk, u - 0.059, -0.05, 0.775)
      desk.part(u + 0.411, 0.334, 0, 0.175, 0.514, 0.45, 0x171b21)
      desk.part(u + 0.411, 0.365, 0.236, 0.124, 0.27, 0.014, j % 3 ? 0x39addc : 0xb52991, 'lit')
      desk.part(u - 0.489, 0.345, -0.032, 0.051, 0.689, 0.61, 0xb3b4ab)
      desk.part(u + 0.347, 0.817, 0.172, 0.067, 0.092, 0.039, 0xc91e44)
      for (let k of [-1, 1])
        desk.part(u - 0.063 + 0.306 * k, 1.053, -0.05, 0.063, 0.088, 0.125, 0x191821)
    }
    desk.part(0, 1.975, -0.523, 8.61, 1.493, 0.084, 0x373846, 'fabric')
    for (let k = -4; k <= 4; k++)
      desk.part(k * 0.99, 1.911, -0.463, 0.048, 1.271, 0.058, k % 2 ? 0x648490 : 0x8b444e)
    desk.part(0, 2.73, -0.376, 8.62, 0.051, 0.088, s > 0 ? 0x61aec8 : 0xb64975, 'lit')
    part(s * 1.944, 1.651, 0.121, 2.59, 1.543, 0.182, 0x1c1d21)
    part(s * 1.944, 1.651, 0.219, 2.46, 1.384, 0.019, 0xffffff, 'display')
    part(s * 1.945, 0.41, 0.417, 2.71, 0.42, 0.439, 0x544743, 'oak', 0, true)
    part(s * 1.932, 0.651, 0.441, 0.42, 0.083, 0.31, 0x1a2229)
    part(s * 1.68, 0.275, 2.43, 1.78, 0.486, 0.8, 0x762c4c, 'fabric', 0, true)
    part(s * 1.68, 0.617, 2.756, 1.78, 0.513, 0.164, 0x983553, 'fabric')
    for (let k = 0; k < 5; k++) {
      const v = 1.4 + k * 2.214
      part(s * 1.941, 3.162, v, 1.295, 0.052, 0.136, 0xfff0e3, 'lit')
    }
  }
  label('GAMERS’ LOUNGE', 0, 2.748, 0.188, 4.27, 0.396, '#252932', '#f7f5f0')
  for (let i = 0; i < 7; i++) part(0, 3.136, 1.79 + i * 1.398, 8.47, 0.114, 0.074, 0x2d2733)
}
function ballroom(r, F, coordinates, chairs, projection) {
  const { part, point } = F
  part(0, 0.205, 1.85, 10.29, 0.412, 3.33, 0x464146, 'fabric', 0, true)
  part(0, 0.411, 1.85, 10.36, 0.025, 3.34, 0x2e3035, 'fabric')
  part(0, 2.628, 0.111, 13.67, 5.31, 0.164, 0x30323a, 'curtain')
  for (let s of [-1, 1]) {
    part(4.833 * s, 2.498, 0.266, 3.42, 4.842, 0.237, 0x50263c, 'curtain')
    part(4.86 * s, 4.27, 0.86, 0.62, 0.944, 0.426, 0x211f26, 'fabric')
    part(4.86 * s, 4.986, 0.86, 0.057, 1.06, 0.069, metal)
    part(6.849 * s, 5.264, 13.676, 0.417, 0.405, 26.92, 0x918675)
  }
  projection(r, F, 6.09, 3.426, 0.994, 0.596, 5.57)
  // Theatre layout within the 220-person capacity. Keep the central and outside aisles open.
  for (let j = 0; j < 11; j++)
    for (let s of [-1, 1]) {
      let v = 6.04 + 1.294 * j
      const center = 3.317 * s
      for (let i = 0; i < 10; i++)
        chair(
          r,
          chairs,
          coordinates,
          ...point(s * (0.975 + i * 0.522), v + 0.151),
          r.fit[2],
          0x533843,
          'ballroom',
        )
      part(center, 0.317, v + 0.118, 5.17, 0.186, 0.27, 0x403934, 'fabric', 0, true)
    }
  for (let j = 0; j < 15; j++) part(0, 5.469, 1.06 + j * 1.839, 14.18, 0.162, 0.122, 0xae8b6d, 'oak')
  for (let j = 0; j < 6; j++) {
    const v = 2.92 + 4.38 * j
    for (let u of [-4.61, 0, 4.61]) {
      const [x, z] = point(u, v)
      cyl(x, 5.264, z, 0.477, 0.477, 0.091, 0x6a635d, 'inside', 16)
      cyl(x, 5.192, z, 0.448, 0.45, 0.083, 0xfff1d6, 'lit', 16)
      addLight(x, z, 4.96, 5.7, 0.76)
    }
  }
  for (let i = 0; i < 29; i++) part(0, 5.39, 2.2 + i * 0.81, 11.85, 0.019, 0.023, 0x847469)
  for (let u of [-5.4, -2.7, 2.7, 5.4]) {
    const [x, z] = point(u, 23.77)
    cyl(x, 1.032, z, 0.596, 0.606, 0.084, 0xe3d5c4, 'inside', 20)
    cyl(x, 0.509, z, 0.08, 0.08, 1.01, metal, 'inside')
    cyl(x, 0.066, z, 0.341, 0.356, 0.055, metal, 'inside')
    block(x, 0.53, z, 1, 1.12, 1)
  }
  for (let i = 0; i < 11; i++) part(-0.01, 5.32, 1.7 + i * 2.4, 14.09, 0.098, 0.074, 0x797068)
}
function dance(r) {
  // The studio faces the adjoining lounge. Reflect the room from its long side.
  const x = -103.08,
    z = 71.058
  const mirror = new Reflector(new T.PlaneGeometry(8.776, 2.06), {
    color: 0xd7e5ea,
    textureWidth: 768,
    textureHeight: 384,
    clipBias: 0.0007,
    multisample: 0,
  })
  mirror.position.set(x, 1.279, z)
  mirror.rotation.y = PI / 2
  mirror.userData.release = () => mirror.dispose()
  group('indoors').add(mirror)
  for (let i = 0; i < 7; i++)
    box(x + 0.012, 1.289, 66.67 + i * 1.463, 0.039, 2.132, 0.039, steel, 'inside')
  for (let h of [0.208, 2.324]) box(x + 0.014, h, z, 0.085, 0.082, 8.815, steel, 'inside')
  for (let i = 0; i < 4; i++) {
    const z = 68.41 + i * 3.051
    box(-98.9, 3.415, z, 7.41, 0.134, 0.122, 0x8c8986, 'inside')
    for (let u of [-1, 1]) box(-99 + u * 1.97, 3.32, z, 1.72, 0.062, 0.23, 0xfff7ed, 'lit')
    box(-94.5, 2.83, z, 0.26, 0.488, 0.337, 0x21242a, 'fabric')
    box(-94.61, 0.82, z, 0.358, 0.086, 0.075, steel, 'inside')
  }
  beam([-94.83, 0.9, 66.29], [-94.83, 0.9, 78.64], 0.047, 0xb17b43, 'oak')
  for (let i = 0; i < 8; i++)
    box(-95.1, 2.33, 66.61 + i * 1.6, 0.157, 1.33, 0.71, i % 2 ? 0xb9a291 : 0x88473a, 'fabric')
}
function music(r, F, coordinates, chairs) {
  const { part, point } = F
  part(0, 0.677, 0.478, 1.51, 1.226, 0.486, 0x352b2b, 'oak', 0, true)
  part(0, 0.749, 0.812, 1.492, 0.102, 0.373, 0x1c1b22, 'fabric')
  for (let j = 0; j < 52; j++) {
    const u = (j - 25.5) * 0.0255
    part(u, 0.812, 0.852, 0.023, 0.046, 0.228, 0xe9e2d3)
    if ([0, 2, 3, 5, 6].includes(j % 7)) part(u + 0.011, 0.854, 0.804, 0.016, 0.046, 0.142, 0x1c1a1c)
  }
  for (let i = -1; i <= 1; i++) part(i * 0.074, 0.109, 0.809, 0.053, 0.025, 0.139, 0xd19c56)
  part(0, 1.121, 0.759, 0.749, 0.402, 0.043, 0x302c2d, 'inside', 0, false, -0.24)
  for (let q of [-1, 1])
    part(q * 0.217, 1.175, 0.797, 0.429, 0.382, 0.022, 0xe9e7dc, 'inside', 0, false, -0.24)
  part(0, 0.47, 1.273, 0.793, 0.116, 0.42, charcoal, 'fabric')
  for (let q of [-1, 1]) part(q * 0.286, 0.224, 1.273, 0.073, 0.448, 0.369, 0x322824, 'oak')
  const [x, z] = point(0, 1.273)
  chairs.push({ x, z, y: 1.197, angle: r.fit[2], desk: true, room: r })
  for (let u = -1; u < 2; u++)
    part(u * 0.82, 1.92, 0.114, 0.707, 1.22, 0.086, u === 0 ? 0x7f6655 : 0x52636a, 'fabric')
  part(0, 2.913, 1.648, 1.422, 0.065, 0.407, 0xffeece, 'lit')
}
function meeting(r, F, coordinates, chairs) {
  const [x, z, w, d] = r.usable
  const boardroom = r.id === '4200',
    group = r.type === 'group'
  const a = w > d ? 0 : PI / 2
  const width = Math.max(w, d),
    depth = Math.min(w, d)
  const digital = r.b === 'LIB' && r.id === '2103'
  const capacity = digital
    ? 8
    : boardroom
      ? 26
      : r.id === '2120'
        ? 16
        : ['2420', '2440'].includes(r.id)
          ? 18
          : group
            ? 6
            : 8
  const count = Math.min(capacity / 2, Math.max(1, Math.floor((width - 1.1) / 0.67)))
  const size = Math.max(0.67, Math.min(width - 1.542, 0.693 * count + 0.26))
  const dx = r.door[0] - x,
    dz = r.door[1] - z,
    entrance = dx * Math.cos(a) - dz * Math.sin(a)
  const shift =
    Math.abs(entrance) > width * 0.345
      ? -Math.sign(entrance) * Math.min(0.37, width * 0.5 - size * 0.5 - 0.24)
      : 0
  const A = coordinates(x + shift * Math.cos(a), z - shift * Math.sin(a), a)
  const extent = Math.max(0.55, Math.min(depth - 1.385, boardroom ? 2.1 : 1.164))
  A.part(
    0,
    0.725,
    0,
    size,
    0.072,
    extent,
    group ? 0xc79f72 : 0xe1dcd3,
    group ? 'oak' : 'inside',
    0,
    true,
  )
  for (let q of [-1, 1]) {
    A.part(q * (size * 0.39), 0.351, 0, 0.069, 0.699, extent * 0.878, metal)
    for (let i = 0; i < count; i++) {
      const u = size * ((i + 0.5) / count - 0.5)
      chair(
        r,
        chairs,
        coordinates,
        ...A.point(u, q * (extent * 0.5 + 0.267)),
        a + (q === 1 ? 0 : PI),
        group ? 0x3a4852 : 0x7f2a3e,
      )
    }
  }
  if (width > 3.15) devices(A, 0.212, 0.04, 0.773, group ? 'book' : 'laptop')
  if (digital) {
    const D = coordinates(...F.point(-1.987, 1.756), r.fit[2] + PI / 2)
    D.part(0, 1.567, 0.128, 1.518, 0.887, 0.086, 0x1d242b)
    D.part(0, 1.571, 0.178, 1.462, 0.822, 0.022, 0xffffff, 'display')
    D.part(0, 1.113, 0.163, 0.067, 0.022, 0.039, steel)
    D.part(0, 0.562, 0.083, 0.049, 1.113, 0.044, 0xbdb6af)
    A.part(-0.332, 0.767, 0, 0.249, 0.02, 0.159, 0x303337)
    for (let s of [-1, 1]) A.part(-0.332 + 0.052 * s, 0.779, 0, 0.046, 0.009, 0.035, 0xa5a69e)
  }
  const w1 = Math.min(2.32, r.fit[3] - 0.46)
  F.part(0, 1.58, 0.125, w1 + 0.096, 1.155, 0.119, 0x797b7a)
  F.part(0, 1.58, 0.201, w1, 1.078, 0.044, group ? 0xe7e4dd : 0xffffff, group ? 'inside' : 'display')
  if (!group) F.part(0, 2.26, 0.19, 0.169, 0.063, 0.122, 0x202332)
  F.part(0, 0.996, 0.204, w1, 0.035, 0.137, steel)
  services(r, F, 3.12, treatment(r))
}
export function unionRoom(r, F, coordinates, chairs, projection) {
  const fn = { music, ballroom, dance, gaming, meeting, group: meeting }[r.type]
  fn(r, F, coordinates, chairs, projection)
  glazing(r, coordinates)
}
