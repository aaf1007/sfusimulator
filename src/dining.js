import { PI, TAU, box, beam, cyl, blob, rand, pick, polygon } from './kit.js'
import { block } from './space.js'
import { art } from './notices.js'
import { addLight } from './illumination.js'
import { commonWindow } from './windows.js'
import { plant } from './commons.js'

const wood = 0xbb7647,
  alder = 0xca925e,
  red = 0x9a1a33,
  black = 0x25252a,
  bronze = 0x87462e,
  steel = 0x888b8a,
  white = 0xeae6de,
  cream = 0xd4bf96
const height = 3.841
function globe(x, y, z, drop, hue = 0xffde97, r = 0.144) {
  cyl(x, y + drop / 2, z, 0.009, 0.009, drop, black, 'inside', 5)
  cyl(x, y + 0.147, z, 0.038, 0.042, 0.144, bronze, 'inside')
  blob(x, y, z, r, r, r, 0xffdda3, 'clearRail', 1)
  blob(x, y, z, r * 0.446, r * 0.644, r * 0.448, hue, 'lit', 1)
  addLight(x, z, 2.26, 2.34, 0.823)
}
function chandelier(x, y, z, n) {
  box(x, y + 7.422, z, 1.214, 0.199, 1.989, black, 'inside')
  for (let i = 0; i < n; i++) {
    const t = i * 2.4,
      r = 0.86 * Math.sqrt(i / n)
    const v = z + Math.cos(t) * r * 1.28,
      u = x + Math.sin(t) * r
    const h = 2.76 + (i % 6) * 0.642 + Math.sin(i) * 0.17
    globe(u, y + h, v, 7.45 - h, i % 3 === 0 ? 0xffefbb : 0xffc578, 0.094)
  }
}
function overhead(F, y, w, h = 2.622) {
  const { part, point } = F
  part(0, y + h, 0, w, 0.056, 0.074, black)
  for (let s of [-1, 1]) part(s * (w / 2 - 0.03), y + (h + 1.08) / 2, 0, 0.052, h - 1.07, 0.071, black)
  const n = Math.max(2, Math.floor(w / 0.87))
  for (let i = 0; i < n; i++) {
    const [u, v] = point(w * ((i + 0.5) / n - 0.5), 0)
    globe(u, y + h - 0.435, v, 0.436)
  }
}
function table(F, seats, y, angle, n, tall = false, booth = 0) {
  const { part, point } = F
  const h = tall ? 1.059 : 0.751,
    seatHeight = h - 0.309,
    w = n * 0.781,
    d = tall ? 1.073 : 0.849
  const timber = tall ? wood : pick([0xaf653e, 0xae6747, 0xb4774d, 0x9d5839])
  part(0, y + h - 0.032, 0, w, 0.068, d, timber, 'oak', 0, true)
  for (let q of [-1, 1]) {
    const dx = (w * 0.5 - 0.113) * q
    part(dx, y + h / 2, 0, 0.068, h - 0.027, d * 0.726, black)
    part(dx, y + 0.054, 0, 0.129, 0.073, d * 0.87, black)
    if (tall) part(0, y + 0.216, q * 0.295, w - 0.159, 0.043, 0.05, black)
    const z = q * (d / 2 + 0.282)
    if (booth === q) {
      part(0, y + 0.182, z, w, 0.361, 0.624, black)
      part(0, y + 0.416, z, w, 0.143, 0.612, 0x656064, 'fabric', 0, true)
      part(0, y + 0.754, z + 0.271 * q, w, 0.786, 0.167, 0x802639, 'fabric', 0, true)
      for (let j = 0; j < n; j++)
        part(((j + 0.5) / n - 0.5) * w, y + 0.792, z + 0.181 * q, 0.018, 0.658, 0.028, 0x4e3341)
    }
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * w
      if (booth !== q) {
        part(u, y + seatHeight, z, 0.424, 0.068, 0.409, tall ? 0x8b5c40 : 0x434145, 'inside')
        part(
          u,
          y + seatHeight + 0.253,
          z + 0.197 * q,
          0.438,
          0.354,
          0.054,
          0x2b292a,
          'inside',
          0,
          false,
          q * 0.091,
        )
        for (let s of [-1, 1]) {
          const a = u + 0.172 * s
          part(
            a,
            y + seatHeight * 0.521,
            z - 0.148 * q,
            0.033,
            seatHeight,
            0.035,
            black,
            'inside',
            0,
            false,
            q * 0.077,
          )
          part(a, y + seatHeight * 0.639, z + 0.161 * q, 0.033, seatHeight * 1.304, 0.037, black)
          part(a, y + 0.157, z, 0.024, 0.029, 0.336, black)
        }
        part(u, y + 0.154, z - 0.142 * q, 0.379, 0.032, 0.032, black)
      }
      const [x, v] = point(u, z)
      if (seats)
        seats.push({
          x,
          y: y + seatHeight + 0.737,
          z: v,
          angle: q === 1 ? angle : angle + PI,
          desk: true,
          public: true,
        })
      if ((i + q + n * 2) % 6 === 0) {
        const [u1, v1] = point(u, 0.216 * q)
        cyl(u1, y + h + 0.013, v1, 0.139, 0.109, 0.023, white, 'inside', 12)
        const [u2, v2] = point(u + 0.181, 0.132 * q)
        cyl(u2, y + h + 0.082, v2, 0.043, 0.034, 0.161, cream, 'inside')
        cyl(u2, y + h + 0.169, v2, 0.047, 0.047, 0.018, black, 'inside')
      }
    }
  }
  if (tall) overhead(F, y, w - 0.291)
}
function menu(F, a, x, y, z, text, sub) {
  F.part(x, y, z, 1.61, 0.968, 0.119, black)
  art(
    F,
    a,
    x,
    y,
    z + 0.067,
    1.54,
    0.871,
    512,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, w, h)
      grad.addColorStop(0, '#142530')
      grad.addColorStop(1, '#354444')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#b51f35'
      c.fillRect(29, 28, 81, 39)
      c.fillStyle = 'white'
      c.font = 'bold 26px Arial'
      c.fillText('SFU', 42, 56)
      c.fillStyle = '#f4e7c9'
      c.font = 'bold 15px Arial'
      c.fillText('D I N I N G    C O M M O N S', 126, 56)
      c.font = 'bold 57px Arial'
      c.fillStyle = '#fff4df'
      c.fillText(text, 28, 152, 292)
      c.font = '21px Arial'
      c.fillStyle = '#e5d6bd'
      c.fillText(sub, 31, 201, 241)
      c.fillStyle = '#ffd38a'
      c.fillRect(32, 228, 82, 4)
      function dot(x, y, r, colour) {
        c.beginPath()
        c.arc(x, y, r, 0, TAU)
        c.fillStyle = colour
        c.fill()
      }
      dot(443, 202, 139, '#b99062')
      dot(443, 197, 133, '#fff1d7')
      dot(443, 197, 110, '#c7b394')
      for (let i = 0; i < 290; i++) {
        let t = i * 2.396,
          r = 6 + Math.sqrt(i / 290) * 87
        dot(
          445 + Math.sin(t) * r,
          196 + Math.cos(t) * r,
          6 + 4 * Math.cos(i * 0.568),
          pick(['#c8732e', '#98a96a', '#708243', '#c84c32', '#d69546', '#e8bf7e']),
        )
      }
    },
    'menu-' + text,
  )
}
function station(F, a, y, w, title, detail) {
  const { part, point } = F
  part(0, y + 0.471, 0, w, 0.949, 1.107, wood, 'veneer', 0, true)
  part(0, y + 0.054, 0, w + 0.01, 0.108, 1.12, black)
  part(0, y + 0.949, 0, w + 0.043, 0.084, 1.196, 0xe5e1d8)
  part(0, y + 0.986, -0.061, w - 0.178, 0.044, 0.766, steel)
  part(0, y + 1.519, 0.415, w - 0.061, 0.597, 0.031, 0x8ea3a7, 'clearRail')
  part(0, y + 1.829, 0.208, w + 0.04, 0.066, 0.458, steel)
  part(0, y + 1.793, 0.149, w - 0.05, 0.038, 0.096, 0xffdf94, 'lit')
  const n = Math.round(w / 0.702)
  for (let i = 0; i < n; i++) {
    const u = w * ((i + 0.5) / n - 0.5)
    const food = pick([0x7d9440, 0xbd7e2c, 0x984627, 0xefe1a6, 0xaa462c, 0xc28e36])
    part(u, y + 1.012, -0.029, 0.581, 0.083, 0.593, 0xbabbaf)
    part(u, y + 1.051, -0.029, 0.53, 0.036, 0.542, 0x4d4f4a)
    part(u, y + 1.067, -0.029, 0.49, 0.027, 0.486, food, 'fabric')
    for (let j = 0; j < 13; j++) {
      const [x, z] = point(u + rand(-0.201, 0.201), rand(-0.236, 0.173))
      blob(x, y + 1.097, z, 0.055, 0.041, 0.053, food, 'inside', 0, j)
    }
    part(u + 0.148, y + 1.141, 0.216, 0.028, 0.029, 0.351, steel, 'inside', 0.286, false, -0.281)
    part(u, y + 0.831, 0.564, 0.237, 0.095, 0.039, 0xe8d6ae)
  }
  for (let i = 0; i < 8; i++)
    part(0, y + 0.133 + 0.083 * i, 0.571, w - 0.208, 0.034, 0.054, 0xd09a67, 'oak')
  for (let i = -1; i <= 1; i++) part(i * (w / 2 - 0.054), y + 1.349, 0.413, 0.046, 0.888, 0.045, steel)
  for (let q of [-1, 1]) part(q * 0.476, y + 2.971, -0.081, 0.037, 1.234, 0.043, black)
  menu(F, a, 0, y + 2.521, 0.018, title, detail)
}
function servingIsland(x, y, z, coordinates) {
  const w = 10.126,
    d = 5.982
  box(x, y + 0.506, z, w, 1.012, d, 0x623725, 'veneer')
  block(x, y + 0.617, z, w, 1.233, d)
  box(x, y + 0.992, z, w + 0.04, 0.093, d + 0.044, steel, 'inside')
  box(x, y + 4.824, z, 3.512, 5.749, 2.856, bronze, 'veneer')
  box(x, y + 3.344, z, 6.823, 1.191, 4.616, 0x854831, 'veneer')
  box(x, y + 2.746, z, 6.899, 0.092, 4.727, steel, 'inside')
  for (let i = -8; i <= 8; i++) box(x + i * 0.395, y + 2.672, z, 0.119, 0.072, 4.331, black, 'inside')
  for (let q of [-1, 1]) {
    const turn = q === 1 ? 0 : PI
    for (let j of [-1, 1]) {
      const m =
        q > 0
          ? j > 0
            ? ['Sizzle', 'From the grill']
            : ['Wok', 'Tossed to order']
          : j > 0
            ? ['Create', 'Build your own']
            : ['Sprout', 'Plant-based plates']
      station(coordinates(x + 2.467 * j, z + q * (d * 0.5 - 0.51), turn), turn, y, 4.711, ...m)
    }
    const F = coordinates(x + q * (w * 0.5 - 0.452), z, (q * PI) / 2)
    station(
      F,
      (q * PI) / 2,
      y,
      3.691,
      q > 0 ? 'Greens' : 'Bakes',
      q > 0 ? 'Fresh salads' : 'From the oven',
    )
    for (let i = -2; i <= 2; i++) {
      const [u, v] = F.point(i * 0.459, -1.02)
      cyl(u, y + 1.174, v, 0.188, 0.175, 0.344, white, 'inside', 14)
      for (let k = 0; k < 6; k++)
        cyl(u, y + 1.044 + 0.057 * k, v, 0.199, 0.201, 0.021, 0xd9d4c9, 'inside', 12)
    }
  }
}
function roof(base) {
  const h = base + 7.643
  box(-611.928, h + 0.182, 4.437, 45.227, 0.346, 26.973, 0x272321, 'inside')
  for (let i = 0; i < 170; i++) {
    let x = -634.304 + 0.266 * i
    let length = x < -619.654 || x > -607.204 ? 26.672 : 10.625
    box(x, h - 0.106, length * 0.5 - 8.879, 0.091, 0.226, length, 0xb47743, 'oak')
    if (length < 15) box(x, h - 0.106, 15.034, 0.091, 0.226, 5.531, 0xb47743, 'oak')
  }
  for (let j = 0; j < 15; j++)
    box(-613.538, h - 0.218, 1.96 + j * 0.724, 12.331, 0.172, 0.087, black, 'inside')
  for (let i = 0; i < 9; i++)
    box(-619.52 + i * 1.483, h - 0.164, 7.054, 0.074, 0.074, 10.257, steel, 'inside')
  for (let x of [-630.535, -620.068, -606.825, -597.776]) {
    box(x, h - 0.234, 3.995, 0.091, 0.051, 25.326, 0xffebbe, 'lit')
    for (let i = -1; i <= 2; i++) addLight(x, i * 5.641, 4.394, 5.477, 0.634)
  }
  box(-600.84, h - 0.228, 6.597, 2.533, 0.101, 3.126, 0x73604d, 'inside')
  box(-600.84, h - 0.298, 6.597, 2.379, 0.067, 2.951, 0xe7f5ff, 'lit')
  for (let i = -3; i <= 3; i++)
    for (let j = -1; j <= 2; j++) {
      const x = -613.26 + i * 5.646,
        z = 3.4 + j * 4.829
      if (x > -620 && x < -607 && z > 1) continue
      cyl(x, h - 0.236, z, 0.118, 0.128, 0.07, 0xffedbe, 'lit', 9)
      addLight(x, z, 6.353, 5.996, 0.819)
    }
  for (let x of [-625.122, -601.152]) chandelier(x, base, 5.231, 21)
}
const angle = -Math.atan2(3.43, 27.93)
function overlook(y, coordinates) {
  const F = coordinates(-608.825, -1.595, angle),
    { part, point } = F
  const w = 28.131
  part(0, y + height - 0.29, -0.655, w, 0.583, 1.296, 0xebe6e1, 'plaster')
  part(0, y + height - 0.008, 0.019, w, 0.093, 0.058, steel)
  part(0, y + 1.695, -1.437, w, 3.39, 0.224, 0xede5d6, 'plaster')
  for (let i = -7; i <= 7; i++) {
    const [u, v] = point(i * 1.886, -0.982)
    part(i * 1.886, y + 1.843, -1.216, 0.18, 2.765, 0.154, 0xdcd4c4, 'cast')
    for (let k = 0; k < 2; k++)
      part(i * 1.886, y + 1.278 + k * 0.533, -0.976, 1.756, 0.067, 0.579, 0xc6baad)
    part(i * 1.886, y + 2.889, -0.177, 0.051, 0.717, 0.093, black)
    part(i * 1.886, y + 2.736, 0.115, 0.058, 0.063, 0.624, black)
    globe(u + 0.121, y + 2.451, v + 1.364, 0.331, 0xffffd8, 0.131)
    if (i % 3 === 1 || i % 3 === -1) {
      for (let j = -2; j <= 2; j++)
        for (let k = 0; k < 2; k++) {
          const [x, z] = point(i * 1.886 + 0.309 * j, -0.968)
          cyl(x, y + 1.415 + 0.533 * k, z, 0.121, 0.101, 0.189, 0xe8e8e0, 'inside')
        }
    }
  }
  part(0, y + 0.453, -0.922, w, 0.888, 1.177, 0xe5ddcb, 'veneer', 0, true)
  part(0, y + 0.924, -0.851, w + 0.023, 0.085, 1.32, white)
  part(0, y + height + 0.599, 0, w, 1.13, 0.041, 0x83aeb2, 'clearRail')
  part(0, y + height + 1.174, 0.011, w, 0.049, 0.078, black)
  for (let i = -8; i <= 8; i++)
    part((w * i) / 16, y + height + 0.583, -0.006, 0.033, 1.147, 0.042, steel)
}
function mainDining(y, coordinates, seats) {
  roof(y)
  // Split levels share one visible atrium. Only furniture at the
  // player's level can be used, including the bar stools at the rail.
  overlook(y, coordinates)
  servingIsland(-613.531, y, 6.669, coordinates)
  const south = coordinates(-612.659, 14.713, PI)
  south.part(0, y + 3.454, 0, 12.644, 6.981, 0.243, 0xad162f, 'inside', 0, true)
  south.part(0, y + 1.386, 0.137, 12.647, 2.747, 0.044, 0x913144, 'veneer')
  south.part(0, y + 4.245, 0.193, 12.756, 1.089, 0.373, 0xb99264, 'oak')
  south.label('D I N I N G   C O M M O N S', 0, y + 4.27, 0.393, 9.58, 0.561, '#a51a30')
  for (let j = -3; j <= 3; j++) {
    south.part(j * 1.691, y + 1.018, 0.592, 1.596, 2.035, 0.766, black, 'inside', 0, true)
    south.part(j * 1.691, y + 1.337, 0.993, 1.417, 1.08, 0.067, 0x59858d, 'frosted')
    south.part(j * 1.691, y + 1.916, 1.021, 1.445, 0.046, 0.091, 0xffedcc, 'lit')
  }
  for (let j of [-11.885, 9.245]) {
    const x = -613.28 + j
    const [u, v] = [x, 13.432]
    box(u, y + 3.718, v, 0.356, 7.51, 0.36, 0x64574e, 'cast')
    block(u, y + 1.701, v, 0.39, 3.473, 0.381)
    for (let s of [-1, 1])
      beam([u, y + 3.721, v], [u + s * 1.492, y + 7.364, v], 0.146, 0x605c5a, 'inside', 0.149, 4)
  }
  for (let j = -1; j <= 1; j++) {
    table(coordinates(-629.413, -5.593 + j * 2.889, 0), seats, y, 0, 8, false, j === -1 ? -1 : 0)
  }
  for (let i = 0; i < 2; i++) {
    const z = 1.972 + i * 3.645
    table(coordinates(-630.429, z, 0), seats, y, 0, 7, true)
    table(coordinates(-623.797, z, 0), seats, y, 0, 5, false, i === 1 ? 1 : 0)
  }
  for (let i = 0; i < 3; i++) {
    const x = -607.153 + i * 3.448
    const t = i === 0
    table(coordinates(x, 6.367, PI / 2), seats, y, PI / 2, t ? 7 : 8, t, i === 2 ? 1 : 0)
  }
  for (let i of [-1, 1]) table(coordinates(-601.589 + i * 1.935, 12.862, 0), seats, y, 0, 4)
  table(coordinates(-614.91, 11.873, 0), seats, y, 0, 9, true)
}
function mezzanine(coordinates, seats, y) {
  const F = coordinates(-608.825, -1.595, angle)
  for (let i = -2; i <= 2; i++) {
    const [x, z] = F.point(4.421 * i, -1.214)
    table(coordinates(x, z, angle), seats, y, angle, 4)
  }
  for (let i = -1; i <= 1; i++) table(coordinates(-605.263 + 5.285 * i, -6.837, 0), seats, y, 0, 5, true)
  for (let i of [-1, 1]) {
    const x = -587.411 + 2.327 * i
    table(coordinates(x, -3.714, 0), seats, y, 0, 4)
    box(x, y + 3.707, -2.988, 3.342, 0.078, 0.134, 0xffebc2, 'lit')
    plant(x, -0.709, 1.55, 0x99968f, y)
  }
  for (let i = -4; i <= 4; i++)
    box(-590.145, y + 3.636, i * 0.75 - 3.566, 19.331, 0.184, 0.171, 0xae8059, 'oak')
}
function southDining(coordinates, seats, y) {
  const [x, z] = [-601.611, 29.634]
  box(x, y + 4.021, z, 34.213, 0.264, 13.343, white, 'cast')
  commonWindow(coordinates(x, 36.091, PI), x, 36.091, PI, 33.357, 3.87, -9.412 - y, 1.899 + y, 3.541)
  for (let j = -1; j <= 1; j++) {
    for (let i = -2; i <= 2; i++) {
      const a = x + 6.288 * i,
        t = z + j * 3.651
      if (i === -2 && j === 0) continue
      table(coordinates(a, t, 0), seats, y, 0, 6, false, j === -1 ? -1 : 0)
      box(a, y + 3.721, t, 5.732, 0.194, 0.562, 0x615343, 'inside')
      box(a, y + 3.615, t, 5.488, 0.042, 0.368, 0xffefc9, 'lit')
      addLight(a, t, 5.323, 4.48, 1.173)
    }
  }
  for (let i of [-1, 1]) {
    const v = x + i * 10.714
    box(v, y + 1.828, z, 0.286, 3.789, 0.297, 0xaaa8a1, 'cast')
    block(v, y + 1.782, z, 0.334, 3.554, 0.333)
  }
  for (let x of [-615.221, -606.251, -599.367, -590.787]) plant(x, 24.077, 1.38, 0x99968f, y)
  for (let i = 0; i < 3; i++) {
    const z = 25.63 + i * 3.784
    station(
      coordinates(-627.789, z, PI / 2),
      PI / 2,
      y,
      3.69,
      ['Salads', 'My Pantry', 'Coffee'][i],
      ['Fresh ingredients', 'Cook your own', 'Freshly brewed'][i],
    )
    box(-624.43, y + 3.56, z, 4.824, 0.173, 0.427, 0xfff2dd, 'lit')
  }
  box(-624.287, y + 4.023, 29.129, 12.401, 0.245, 15.242, 0xe3dbcf, 'cast')
}
function details(ring, draw) {
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i],
      [u, v] = ring[(i + 1) % ring.length]
    const d = Math.hypot(u - x, v - z)
    draw((x + u) / 2, (z + v) / 2, d, Math.atan2(z - v, u - x), i)
  }
}
function shell(zone, coordinates, y) {
  const { ground, loft, shell } = zone.atrium
  const h = y + height,
    storey = 7.902 - height
  polygon(ground, y - 0.01, 0x97918a, 'terrazzo')
  polygon(loft, h - 0.01, 0xa29d94, 'terrazzo', 0.283)
  polygon(loft, h - 0.292, 0xe5ded0, 'plaster')
  polygon(shell, y + 7.922, 0xbdb2a5, 'cast')
  for (let ring of ground)
    details(ring, (x, z, d, a) => {
      const F = coordinates(x, z, a)
      F.part(0, y + height / 2, 0, d + 0.064, height, 0.13, 0xe0d9cc, 'plaster', 0, y === 0)
      F.part(0, y + 0.063, 0, d + 0.036, 0.128, 0.146, 0x675b53)
      if (x > -595 && x < -591 && z > 0 && z < 10 && d > 5) {
        F.part(0, y + 1.858, 0, d + 0.066, 3.743, 0.189, 0xb21734)
        for (let j of [-1, 1])
          F.label(
            'DINING COMMONS',
            0,
            y + 2.06,
            j * 0.11,
            2.744,
            0.343,
            '#ae1832',
            '#fff',
            j > 0 ? 0 : PI,
          )
      }
    })
  for (let ring of shell)
    details(ring, (x, z, d, a) => {
      const F = coordinates(x, z, a)
      F.part(0, h + storey / 2, 0, d + 0.062, storey + 0.016, 0.129, white, 'plaster', 0, true)
      if (z < -8.888 && d > 8) {
        const f = coordinates(x, z, 0)
        commonWindow(f, x, z, 0, d - 0.213, 4.92, -9.41 - y, h + 1.94, 3.589, black)
      }
    })
  // Continuous glazing climbs through both floors on the west side.
  commonWindow(
    coordinates(-634.409, 1.98, PI / 2),
    -634.409,
    1.98,
    PI / 2,
    21.472,
    5.17,
    -9.41 - y,
    y + 3.871,
    7.224,
    black,
  )
  details(loft[0], (x, z, d, a, i) => {
    if (i === 2) return // stair landing
    const F = coordinates(x, z, a)
    if (i === 0) {
      block(x, h + 0.54, z, d, 1.137, 0.063, a)
      return
    }
    if (i === 1 || i === 3 || (x < -622.41 && z > -7.7)) {
      F.part(0, h + 0.582, 0, d, 0.996, 0.049, 0x74a5ac, 'clearRail', 0, true)
      F.part(0, h + 1.109, 0, d, 0.054, 0.061, black)
      F.part(0, h + 0.099, 0, d, 0.17, 0.114, 0x898580, 'inside', 0, true)
      const n = Math.ceil(d / 1.692)
      for (let j = 0; j <= n; j++) F.part(d * (j / n - 0.5), h + 0.57, 0, 0.045, 1.023, 0.049, steel)
    }
  })
  // An upper entrance to the west parkade and a strip of oak panelling.
  const F = coordinates(-579.667, -3.117, -PI / 2)
  for (let j = -2; j <= 2; j++) {
    F.part(j * 1.179, h + 1.497, 0, 1.172, 2.987, 0.1, 0x87acb1, 'frosted')
    F.part(j * 1.179 + 0.578, h + 1.476, 0.066, 0.082, 3.065, 0.113, black)
    F.part(j * 1.179, h + 1.145, 0.092, 1.083, 0.048, 0.097, black)
  }
  F.label('EXIT', 0, h + 3.062, 0.141, 0.558, 0.228, '#177448')
  box(-588.298, y + 7.575, 4.289, 7.642, 0.219, 4.522, 0x817566, 'inside')
  box(-588.298, y + 7.429, 4.289, 7.356, 0.092, 4.289, 0xe3f1fb, 'lit')
  for (let j = -2; j <= 2; j++)
    box(-588.298 + 1.456 * j, y + 7.337, 4.289, 0.086, 0.167, 4.389, 0xd0cbc5, 'inside')
  for (let s of [-1, 1])
    box(-588.298, y + 7.337, 4.289 + s * 1.258, 7.466, 0.164, 0.098, 0xe1d8ce, 'inside')
  box(-588.229, h + 1.966, -6.207, 10.612, 3.938, 0.19, 0xbe7e48, 'veneer')
  for (let j of [-1, 1])
    box(-587.424 + j * 3.459, h + 2.063, -6.078, 0.021, 3.842, 0.075, black, 'inside')
}
export const diningGuests = new WeakMap()
export function diningCommons(zone, coordinates, seats) {
  const upper = zone.key === 'DC-3000',
    y = upper ? -height : 0
  shell(zone, coordinates, y)
  const lower = [],
    higher = []
  mainDining(y, coordinates, lower)
  mezzanine(coordinates, higher, y + height)
  southDining(coordinates, lower, y)
  seats.push(...(upper ? higher : lower))
  diningGuests.set(zone, [...lower, ...higher])
}
