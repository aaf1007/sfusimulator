// Faculty room photographs and published capacities. Positions of moveable
// partitions, wall outlets, computer banks and desks are reconstructed.
import { PI, cyl, spot } from './kit.js'
import { writingSurface } from './boards.js'
import { devices } from './classrooms.js'
const ink = 0x24262a,
  screen = 0x16191c,
  silver = 0xababaa,
  offWhite = 0xe7e7e0,
  birch = 0xb58759
const seats = [0xe6492e, 0x76ad2c, 0x53a5cc, 0xeca82b, 0xf06726]
const paired = (id) => id === '7509' || id === '7610'
export function educationPanel(r, F, high) {
  if (!['7600', '7608', '7610', '8620.1', '8620.2'].includes(r.id)) return
  const w = r.fit[3] - 0.194
  const n = Math.ceil(w / 2.512)
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w
    F.part(x, high * 0.5, 0.042, w / n - 0.011, high - 0.091, 0.064, birch, 'oak')
    for (let j = 0; j < 4; j++) F.part(x, 0.54 + j * 0.629, 0.077, w / n - 0.012, 0.009, 0.009, 0x866746)
  }
  F.part(0, 0.079, 0.091, w, 0.143, 0.042, 0x524636)
}
function display(F, x, y, w, active = true) {
  const h = w * 0.5625
  F.part(x, y, 0.182, w + 0.071, h + 0.074, 0.119, screen)
  F.part(x, y, 0.248, w, h, 0.021, active ? 0xffffff : 0x272a2b, active ? 'display' : 'inside')
  F.part(x, y - h * 0.5 - 0.015, 0.244, 0.091, 0.014, 0.016, silver)
  F.part(x + w * 0.444, y - h * 0.5 - 0.021, 0.246, 0.017, 0.009, 0.013, 0xb4efdd, 'lit')
  F.part(x, 0.46, 0.132, 0.029, 0.754, 0.025, 0x999793)
  F.part(x, 0.393, 0.143, 0.26, 0.156, 0.047, 0x494948)
}
function surface(F, x, y, w, h) {
  F.part(x, y, 0.108, w + 0.063, h + 0.063, 0.067, silver)
  F.part(x, y, 0.147, w, h, 0.036, 0xf4f2ec, 'boardEnamel')
  F.part(x, y - h * 0.5 - 0.026, 0.177, w + 0.069, 0.033, 0.143, silver)
  F.part(x + w * 0.22, y - h * 0.5 + 0.018, 0.193, 0.138, 0.042, 0.057, ink)
}
export function educationAV(r, F, coordinates) {
  const { part, point } = F
  if (!paired(r.id)) return false
  const isWest = r.id === '7509',
    w = isWest ? 2.034 : 1.956
  const x = isWest ? 1.087 : 2.823
  display(F, x, 1.645, w)
  display(F, -x, 1.645, w, false)
  writingSurface(r, coordinates(...point(x, 0), 0), w, w * 0.5625, 1.645, 0.268, false, true)
  if (isWest) {
    surface(F, 4.471, 1.633, 3.629, 1.204)
    part(-3.237, 1.618, 0.171, 0.383, 0.982, 0.185, ink, 'fabric')
    part(0, 0.697, 0.973, 0.811, 0.054, 0.514, 0x282628, 'inside', 0, true)
    part(0, 0.347, 0.973, 0.111, 0.718, 0.079, silver)
    part(0, 0.034, 0.973, 0.693, 0.059, 0.486, 0x393938)
    devices(F, 0, 0.963, 0.731, 'laptop')
  } else {
    surface(F, 0, 1.614, 3.131, 1.13)
    for (let j of [-1, 1]) part(j * 4.667, 1.516, 0.156, 0.173, 0.302, 0.049, ink)
  }
  return true
}
export function wheelChair(F, u, v, shade, room, seatsOut, a) {
  const { point, part } = F
  part(u, 0.447, v, 0.451, 0.074, 0.441, shade, 'fabric')
  part(u, 0.69, v + 0.222, 0.457, 0.373, 0.051, shade, 'inside', 0, false, 0.148)
  part(u, 0.813, v + 0.253, 0.434, 0.157, 0.053, shade, 'inside', 0, false, 0.145)
  part(u, 0.242, v, 0.064, 0.397, 0.061, 0x4a4a4c)
  for (let i = 0; i < 5; i++) {
    const b = PI * i * 0.4,
      s = Math.sin(b),
      c = Math.cos(b)
    part(u + s * 0.135, 0.11, v + c * 0.135, 0.053, 0.052, 0.284, ink, 'inside', b)
    part(u + s * 0.247, 0.048, v + c * 0.247, 0.069, 0.08, 0.071, ink, 'inside', b)
  }
  const [x, z] = point(u, v)
  spot(x, 0, z, 0.728, 0.667, a)
  seatsOut.push({ x, y: 1.178, z, angle: a, desk: true, room, public: !room })
}
export function cart(F, x, z, width, depth, shade = 0x554b44) {
  const { part } = F
  part(x, 0.73, z, width, 0.058, depth, shade, 'inside', 0, true)
  for (let s of [-1, 1]) {
    const u = x + s * (width / 2 - 0.093)
    part(u, 0.391, z, 0.056, 0.678, 0.076, silver)
    part(u, 0.083, z, 0.064, 0.067, depth - 0.052, 0x606262)
    for (let end of [-1, 1]) part(u, 0.037, z + end * (depth * 0.5 - 0.083), 0.067, 0.062, 0.069, ink)
  }
}
function desktop(F, x) {
  const { part } = F
  part(x, 0.781, -0.03, 0.201, 0.033, 0.18, silver)
  part(x, 0.939, -0.097, 0.101, 0.32, 0.043, silver, 'inside', 0, false, -0.121)
  part(x, 1.134, -0.101, 0.618, 0.405, 0.051, 0x393a3c)
  part(x, 1.16, -0.069, 0.585, 0.333, 0.019, 0xffffff, 'display')
  part(x, 0.948, -0.068, 0.618, 0.046, 0.019, 0xc3c4c7)
  part(x, 0.947, -0.054, 0.012, 0.012, 0.012, 0x5e6062)
  part(x - 0.066, 0.774, 0.165, 0.364, 0.022, 0.148, offWhite)
  for (let i = 0; i < 5; i++) part(x - 0.065, 0.787, 0.109 + i * 0.024, 0.322, 0.008, 0.015, 0xc8c9c5)
  part(x + 0.209, 0.785, 0.165, 0.064, 0.031, 0.109, offWhite)
}
export function educationComputers(room, F, coordinates, chairs) {
  // The L has three wall lengths on its south and west edges.
  function bank(x, z, a, count, pitch) {
    const frame = coordinates(x, z, a)
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5 - count * 0.5) * pitch
      cart(frame, u, 0, pitch - 0.012, 0.727)
      desktop(frame, u)
      wheelChair(frame, u, 0.664, ink, room, chairs, a)
    }
  }
  bank(15.531, -101.217, 0, 7, 1.123)
  bank(9.881, -98.08, PI / 2, 5, 0.983)
  bank(12.986, -93.454, PI, 4, 1.027)
  bank(15.998, -91.681, PI / 2, 2, 0.878)
  // Leave space to turn between the last two workstations at the corner.
  bank(20.773, -95.59, -PI / 2, 9, 0.86)
  bank(18.733, -90.409, PI, 5, 0.867)
  const work = coordinates(15.134, -97.383, 0),
    { part } = work
  for (const s of [-1, 1]) {
    cart(work, s * 1.233, 0.379, 2.431, 0.719, 0xe3e2dc)
    part(s * 1.233, 0.763, 0.379, 0.184, 0.016, 0.079, 0x5f5851)
  }
  part(2.526, 1.608, -1.009, 0.434, 3.216, 0.464, 0xe0ded4, 'inside', 0, true)
  const x = 0.978,
    w = 2.18
  display(F, x, 2.044, w)
  writingSurface(room, coordinates(...F.point(x, 0), 0), w, w * 0.5625, 2.044, 0.268, false, true)
  // A shallower white soffit covers the narrow wing at the entrance.
  const ceiling = coordinates(18.394, -91.432, 0)
  ceiling.part(0, 3.018, 0, 5.749, 0.313, 3.028, 0xe8e8e3)
  for (let i of [-1.5, 0, 1.5]) ceiling.part(i, 2.845, 0, 0.094, 0.047, 1.738, 0xfff9e7, 'lit')
}
export function educationMeeting(r, F, coordinates, chairs) {
  const { part, point } = F
  const yaw = r.fit[2]
  display(F, 0, 1.683, 1.569)
  part(0, 2.202, 0.252, 0.3, 0.09, 0.108, ink)
  part(0, 2.203, 0.317, 0.062, 0.057, 0.034, silver)
  const u0 = -0.174
  part(u0, 0.728, 2.894, 1.278, 0.072, 3.266, 0xcfbfa7, 'oak', 0, true)
  for (let s of [-1, 1]) {
    part(u0, 0.366, 2.894 + s * 1.171, 1.053, 0.711, 0.086, 0x414244)
    const [x, z] = point(u0, 2.894 + s * 1.903)
    const a = s === 1 ? yaw : yaw + PI
    wheelChair(coordinates(x, z, a), 0, 0, ink, r, chairs, a)
    for (let j = 0; j < 4; j++) {
      const [x, z] = point(u0 + s * 0.922, 1.741 + j * 0.768)
      const a = yaw + (s * PI) / 2
      wheelChair(coordinates(x, z, a), 0, 0, ink, r, chairs, a)
    }
  }
  // Closed blinds run almost the full length of the north wall.
  part(1.76, 1.649, 2.887, 0.073, 1.804, 4.934, silver)
  for (let i = 0; i < 4; i++) {
    part(1.704, 1.699, 1.063 + i * 1.218, 0.043, 1.68, 1.129, 0xece7dc)
    part(1.659, 0.851, 1.063 + i * 1.218, 0.065, 0.063, 1.129, 0xc5c5bd)
  }
  part(1.625, 0.779, 2.89, 0.286, 0.063, 4.985, 0xe9ddc8)
  for (let i = 0; i < 62; i++) part(1.726, 0.388, 0.562 + i * 0.076, 0.086, 0.653, 0.045, 0xb8b8b1)
}

function hubChair(f, a, colour, chairs) {
  const { point, part } = f
  part(0, 0.446, 0, 0.458, 0.052, 0.448, colour)
  part(0, 0.505, 0.163, 0.443, 0.078, 0.136, colour, 'inside', 0, false, 0.221)
  part(0, 0.664, 0.232, 0.463, 0.334, 0.042, colour, 'inside', 0, false, 0.224)
  part(0, 0.858, 0.274, 0.428, 0.082, 0.051, colour, 'inside', 0, false, 0.217)
  for (let s of [-1, 1]) {
    part(s * 0.213, 0.034, 0, 0.036, 0.036, 0.522, 0x797d7d)
    part(s * 0.213, 0.227, 0.066, 0.031, 0.461, 0.048, silver, 'inside', 0, false, -0.573)
    part(s * 0.213, 0.35, 0.068, 0.031, 0.251, 0.039, silver, 'inside', 0, false, 0.808)
  }
  const [x, z] = point(0, 0)
  spot(x, 0, z, 0.644, 0.697, a)
  chairs.push({ x, y: 1.168, z, angle: a, public: true, desk: true })
}
export function educationHub(area, coordinates, chairs) {
  const learning = area.id === '8620'
  let serial = 0
  function chair(x, z, a) {
    const f = coordinates(x, z, a)
    if (learning) hubChair(f, a, seats[serial++ % 5], chairs)
    else wheelChair(f, 0, 0, serial++ % 5 === 4 ? 0xa9a79a : ink, undefined, chairs, a)
  }
  function table(x, z, a, n) {
    const f = coordinates(x, z, a),
      width = n * 0.779
    for (const side of [-1, 1]) {
      cart(f, 0, side * 0.354, width, 0.689, offWhite)
      f.part(0, 0.761, side * 0.217, 0.193, 0.019, 0.087, 0x7b7164)
      for (let i = 0; i < n; i++)
        chair(...f.point((i + 0.5 - n / 2) * 0.773, side * 0.978), a + (side < 0 ? PI : 0))
    }
    if (serial % 3 === 0) devices(f, 0.364, 0.326, 0.771, serial % 4 ? 'laptop' : 'book')
  }
  function bench(x, z, a, n) {
    const f = coordinates(x, z, a)
    cart(f, 0, 0, n * 0.843, 0.564, learning ? 0xe0b77c : offWhite)
    for (let i = 0; i < n; i++) chair(...f.point((i + 0.5 - n / 2) * 0.842, 0.554), a)
  }
  function mobile(x, z, a) {
    const f = coordinates(x, z, a)
    for (let s of [-1, 1]) {
      f.part(s * 0.401, 1.033, 0, 0.041, 2.018, 0.049, silver)
      f.part(s * 0.401, 0.11, 0, 0.059, 0.061, 0.6, silver)
      for (let p of [-1, 1]) f.part(s * 0.401, 0.052, p * 0.244, 0.067, 0.083, 0.063, ink)
    }
    f.part(0, 0.807, 0.049, 1.238, 0.071, 0.459, 0xc4c0ba, 'inside', 0, true)
    f.part(0, 1.616, 0.033, 1.71, 1.021, 0.104, 0x555554)
    display(f, 0, 1.614, 1.645, false)
    devices(f, 0, 0.087, 0.854, 'laptop')
  }
  if (learning) {
    for (let i = 0; i < 7; i++)
      coordinates(47.505 + i * 2.011, -119.873, 0).part(0, 1.51, 0, 2.006, 3.012, 0.103, birch, 'oak')
    const wall = coordinates(53.677, -119.892, 0)
    display(wall, -2.486, 1.629, 2.175)
    wall.part(0.697, 2.053, 0.102, 2.339, 0.33, 0.081, 0x313332)
    wall.label('Learning Hub', 0.697, 2.053, 0.152, 2.261, 0.298, '#283134')
    bench(57.724, -119.17, 0, 4)
    bench(59.821, -110.261, -PI / 2, 4)
    for (let x of [51.258, 56.711])
      for (let z of [-115.694, -110.67]) {
        table(x, z, x > 54 ? PI / 2 : 0, 3)
      }
    mobile(53.6, -108.609, PI)
    for (let x of [48.938, 52.359, 55.78, 59.201])
      for (let z of [-117.679, -113.26, -108.841]) {
        cyl(x, 3.011, z, 0.012, 0.012, 0.292, ink, 'inside', 8)
        cyl(x, 2.848, z, 0.504, 0.504, 0.103, 0xb1b1b0, 'inside', 20)
        cyl(x, 2.787, z, 0.468, 0.468, 0.024, 0xfff3d7, 'lit', 20)
      }
  } else {
    const f = coordinates(27.41, -110.795, 0)
    f.part(0, 3.088, 0, 11.928, 0.109, 10.8, 0x493629)
    for (let i = 0; i < 67; i++) f.part((i - 33) * 0.177, 3.007, 0, 0.127, 0.134, 10.8, 0x936f50, 'oak')
    for (let i of [-3.562, 0, 3.562])
      for (let j of [-3.351, 0, 3.351]) {
        f.part(i, 2.904, j, 0.137, 0.071, 1.847, silver)
        f.part(i, 2.864, j, 0.112, 0.031, 1.783, 0xfff1d3, 'lit')
      }
    table(24.068, -113.54, PI / 2, 3)
    table(27.75, -113.54, PI / 2, 3)
    table(24.068, -109.5, PI / 2, 3)
    table(27.75, -109.5, PI / 2, 2)
    table(31.548, -110.177, PI / 2, 2)
    bench(27.326, -105.854, PI, 4)
    mobile(31.152, -115.496, -0.277)
    const wall = coordinates(21.562, -111.735, PI / 2)
    surface(wall, 0, 1.52, 3.531, 1.261)
    wall.label('Education Hub', 0, 2.433, 0.184, 2.157, 0.308, '#275753')
    wall.part(0, 2.438, 0.12, 2.221, 0.348, 0.069, 0x183d3c)
    for (let j of [-1.466, -0.733, 0, 0.733, 1.466]) {
      wall.part(j, 1.634, 0.193, 0.322, 0.464, 0.022, 0xf5f1ea)
      wall.part(j, 1.706, 0.211, 0.297, 0.211, 0.021, j === 0 ? 0x376d64 : 0x964054)
      for (let i = 0; i < 4; i++) wall.part(j, 1.544 - i * 0.024, 0.214, 0.251, 0.008, 0.013, ink)
    }
  }
}
