import { PI, box, cyl, beam, polygon, addMesh, group } from './kit.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { PlaneGeometry } from 'three'
import { addLight } from './illumination.js'
import { block } from './space.js'
import { glazing } from './gym.js'

const rubber = 0x22252a,
  steel = 0x969e9d,
  red = 0x98202d,
  silver = 0xc7cbbe,
  ash = 0x434448,
  cherry = 0xa9283d
const pipe = (x, y, z, a, b, c, r = 0.024, metal = steel) =>
  beam([x, y, z], [a, b, c], r, metal, 'inside')
function plate(x, y, z, w, r) {
  cyl(x, y, z, r, r, w, rubber, 'inside', 12, 0, 0, PI / 2)
  for (let s of [-1, 1])
    cyl(x + s * w * 0.502, y, z, r * 0.28, r * 0.28, 0.025, steel, 'inside', 9, 0, 0, PI / 2)
}
function pressRack(x, base, z) {
  for (let s of [-1, 1]) {
    const u = x + s * 0.597
    box(u, base + 0.053, z, 0.09, 0.099, 1.351, ash, 'inside')
    box(u, base + 1.12, z + 0.151, 0.08, 2.195, 0.093, steel, 'inside')
    for (let k = 0; k < 9; k++)
      box(u, base + 0.72 + k * 0.14, z + 0.097, 0.052, 0.049, 0.056, rubber, 'inside')
    box(u, base + 0.751, z - 0.225, 0.097, 0.088, 0.749, ash, 'inside')
    pipe(u, base + 2.17, z + 0.167, u, base + 0.02, z + 0.571, 0.044, ash)
    for (let j = 0; j < 3; j++) {
      let y = base + 0.372 + 0.503 * j
      plate(x + s * 0.765, y, z + 0.477, 0.181, 0.223 - 0.041 * j)
    }
  }
  box(x, base + 2.151, z + 0.137, 1.279, 0.079, 0.084, ash, 'inside')
  pipe(x - 1.146, base + 1.281, z + 0.039, x + 1.146, base + 1.281, z + 0.039, 0.023, silver)
  for (let s of [-1, 1]) {
    for (let i = 0; i < 2; i++) plate(x + s * (0.783 + i * 0.069), base + 1.281, z + 0.039, 0.061, 0.191)
  }
  block(x, base + 0.99, z, 1.931, 1.989, 1.389)
}
function weights(x, y, z, n = 9) {
  const w = 0.493 * n + 0.18
  for (let k = 0; k < 2; k++) {
    const t = y + 0.376 + 0.432 * k
    box(x, t, z, w, 0.089, 0.446, ash, 'inside')
    for (let i = 0; i < n; i++) {
      let u = x + (i - (n - 1) * 0.5) * 0.493
      const r = 0.114 - 0.041 * k
      pipe(u - 0.169, t + r, z, u + 0.169, t + r, z, 0.021, silver)
      for (let s of [-1, 1]) plate(u + s * 0.114, t + r + 0.041, z, 0.093, r)
    }
  }
  for (let s of [-1, 1])
    box(x + s * (w * 0.5 - 0.169), y + 0.392, z, 0.073, 0.767, 0.389, steel, 'inside')
  block(x, y + 0.526, z, w, 1.035, 0.57)
}
function bench(x, y, z) {
  box(x, y + 0.498, z, 0.416, 0.104, 1.065, red, 'fabric')
  box(x, y + 0.481, z - 0.736, 0.384, 0.123, 0.362, rubber, 'fabric')
  for (let s of [-1, 1]) {
    box(x, y + 0.242, z + 0.39 * s, 0.112, 0.437, 0.136, steel, 'inside')
    box(x, y + 0.046, z + 0.39 * s, 0.67, 0.091, 0.165, ash, 'inside')
  }
  block(x, y + 0.255, z - 0.181, 0.491, 0.54, 1.471)
}
function machine(x, y, z, elliptical) {
  box(x, y + 0.096, z, 0.908, 0.127, 1.828, ash, 'inside')
  box(x, y + 0.176, z, 0.683, 0.051, 1.798, rubber, 'inside')
  box(x, y + 0.261, z + 0.787, 0.907, 0.266, 0.396, steel, 'inside')
  for (let s of [-1, 1]) {
    let u = x + s * 0.415
    pipe(u, y + 0.163, z + 0.765, u, y + 1.27, z + 0.422, 0.049, steel)
    pipe(u, y + 1.248, z + 0.423, u, y + 1.04, z - 0.224, 0.034, rubber)
    if (elliptical) {
      box(x + s * 0.221, y + 0.257, z + s * 0.224, 0.239, 0.09, 0.442, rubber, 'inside')
      pipe(x + s * 0.266, y + 0.234, z + 0.241, x + s * 0.321, y + 1.592, z + 0.285, 0.026, ash)
    }
  }
  box(x, y + 1.29, z + 0.429, 0.817, 0.155, 0.251, ash, 'inside')
  box(x, y + 1.462, z + 0.43, 0.489, 0.368, 0.084, rubber, 'inside', 0, -0.18)
  box(x, y + 1.474, z + 0.382, 0.411, 0.288, 0.017, 0x30516a, 'lit', 0, -0.18)
  box(x, y + 1.249, z + 0.297, 0.106, 0.051, 0.044, red, 'inside')
  block(x, y + 0.73, z, 0.91, 1.471, 1.869)
}
function rower(x, y, z) {
  box(x, y + 0.21, z, 0.14, 0.115, 2.041, steel, 'inside')
  box(x, y + 0.299, z + 0.297, 0.351, 0.122, 0.27, rubber, 'inside')
  plate(x, y + 0.359, z - 0.897, 0.242, 0.244)
  pipe(x, y + 0.365, z - 0.886, x, y + 0.818, z - 0.723, 0.032)
  box(x, y + 0.843, z - 0.694, 0.182, 0.141, 0.069, rubber, 'inside')
  for (let s of [-1, 1]) box(x, y + 0.09, z + s * 0.865, 0.59, 0.147, 0.186, rubber, 'inside')
  block(x, y + 0.237, z - 0.089, 0.61, 0.48, 2.081)
}
function cable(x, y, z) {
  for (let s of [-1, 1]) {
    const u = x + s * 0.942
    for (let t of [-1, 1]) {
      pipe(u, y, z + 0.292 * t, u, y + 2.124, z + t * 0.29, 0.044)
      pipe(u + 0.135 * t, y + 0.142, z, u + 0.135 * t, y + 2.147, z, 0.022)
    }
    box(u, y + 0.045, z, 0.616, 0.089, 0.94, steel, 'inside')
    box(u, y + 2.15, z, 0.448, 0.12, 0.815, ash, 'inside')
    for (let i = 0; i < 13; i++) box(u, y + 0.19 + i * 0.052, z, 0.322, 0.046, 0.363, rubber, 'inside')
    pipe(u, y + 0.686, z + 0.166, u, y + 2.118, z + 0.138, 0.009, rubber)
    pipe(u, y + 2.118, z + 0.138, u, y + 1.334, z + 0.392, 0.009, rubber)
    box(u, y + 1.315, z + 0.392, 0.297, 0.045, 0.048, ash, 'inside')
    block(u, y + 1.041, z, 0.588, 2.153, 0.832)
  }
  box(x, y + 2.104, z, 1.871, 0.136, 0.135, steel, 'inside')
}
function gymMirror(x, y, z, w, h, a) {
  const mirror = new Reflector(new PlaneGeometry(w, h), {
    color: 0xbed3df,
    textureWidth: 768,
    textureHeight: 384,
    clipBias: 0.0008,
    multisample: 0,
  })
  mirror.position.set(x, y, z)
  mirror.rotation.y = a
  mirror.userData.release = () => mirror.dispose()
  mirror.userData.range = 32
  group('indoors').add(mirror)
}
function centre(q, coordinates, upper) {
  const b = upper ? -3.538 : 0,
    m = b + 3.538
  if (!upper) {
    polygon(q.p, 0.003, 0x85847f, 'carpet')
    box(-445.721, m - 0.227, 60.312, 43.687, 0.452, 7.309, 0xe5e3de, 'cast')
    box(-445.721, m + 0.542, 63.934, 43.687, 0.944, 0.035, 0x9bb2b3, 'clearRail')
    box(-445.721, m + 1.027, 63.934, 43.687, 0.058, 0.077, steel, 'inside')
    for (let j = -6; j <= 6; j++)
      box(-445.54 + j * 3.438, m + 0.48, 63.951, 0.058, 1.028, 0.08, steel, 'inside')
  } else {
    polygon(q.p, 0.003, 0x787773, 'carpet')
    box(-443.287, b - 0.094, 63.382, 48.81, 0.19, 13.479, 0x83827d, 'carpet')
    box(-445.604, m - 0.226, 63.799, 43.732, 0.456, 0.228, 0xe8e3dc, 'cast')
    box(-445.604, b + 1.737, 56.942, 43.732, 3.671, 0.167, 0xede5d1, 'cast')
  }
  // Two storeys of south glazing and the north mezzanine run the length of the room.
  const side = coordinates(-443.358, 69.741, PI)
  glazing(side, 48.016, b + 0.39, 6.641, 17)
  side.part(0, b + 2.893, 0.16, 47.993, 0.241, 0.311, 0xb42433)
  side.part(0, b + 0.186, 0.088, 48.027, 0.39, 0.161, 0x6f6354)
  if (!upper) block(-443.38, b + 0.893, 69.82, 48.027, 1.84, 0.361)
  const end = coordinates(-467.327, 63.312, PI / 2)
  end.part(0, b + 3.627, 0, 13.262, 7.287, 0.214, cherry, 'inside')
  end.label('SFU   /   FITNESS', 0.273, b + 5.323, 0.114, 5.384, 0.898, '#b31f32')
  gymMirror(-467.18, b + 1.789, 63.341, 11.598, 2.49, PI / 2)
  box(-443.363, b + 7.253, 63.723, 48.333, 0.262, 13.111, 0xd2cbbf, 'cast')
  for (let i = -4; i <= 4; i++) {
    const x = -445.426 + 4.828 * i
    box(x, b + 6.934, 63.408, 0.271, 0.389, 13.277, 0xc8bfac, 'cast')
    box(x, b + 1.601, 62.314, 0.428, 3.647, 0.606, 0xd1c7b6, 'cast', 0, 0.307)
    if (!upper) block(x, b + 1.6, 62.273, 0.495, 3.363, 1.296)
    box(x, b + 5.222, 62.271, 0.338, 3.732, 0.356, 0xe1e0d9, 'cast')
    if (upper) block(x, 0.937, 62.269, 0.363, 1.891, 0.362)
    for (let v of [58.335, 61.173, 66.531]) {
      box(x, b + 6.816, v, 2.937, 0.19, 0.394, v === 66.531 ? red : steel, 'inside')
      box(x, b + 6.698, v, 2.823, 0.061, 0.344, 0xffebd6, 'lit')
      if (v < 62) box(x, m - 0.517, v, 2.686, 0.134, 0.33, 0xffeecf, 'lit')
    }
    addLight(x, 67.332, 5.898, 5.79, 1.252, 0, 2)
  }
  for (let i = 0; i < 9; i++) {
    const x = -429.152 - i * 3.834
    pressRack(x, b, 68.131)
    if (i % 2 === 0) bench(x, b, 65.999)
  }
  for (let i = 0; i < 6; i++) {
    rower(-433.74 + i * 1.405, b, 58.543)
    if (i < 4) cable(-438.427 - i * 4.911, b, 58.04)
  }
  for (let i = 0; i < 4; i++) weights(-461.87, b, 59.223 + i * 2.821, 8)
  for (let i = 0; i < 24; i++) machine(-464.46 + i * 1.661, m, 61.077, i >= 12)
}
function highPerformance(q) {
  polygon(q.p, 0.004, 0xc09b66, 'parquet')
  gymMirror(-434.981, 1.558, 24.469, 10.884, 2.712, 0)
  for (let i = -3; i <= 3; i++)
    box(-434.981 + i * 1.72, 1.555, 24.477, 0.026, 2.757, 0.042, steel, 'inside')
  for (let i = -2; i <= 2; i++) {
    const z = 32.825 + i * 3.396
    box(-434.784, 3.969, z, 11.229, 0.253, 0.463, 0xaaa59b, 'cast')
    for (let j of [-1, 1]) box(-434.784 + 2.782 * j, 3.808, z, 3.129, 0.076, 0.321, 0xffeecd, 'lit')
    if (Math.abs(i) <= 1)
      for (const side of [-1, 1])
        box(-434.818 + side * 1.53, 0.021, z, 0.79, 0.026, 1.973, side > 0 ? 0x326b70 : 0x505f87, 'fabric')
  }
  // Keep a clear centre aisle from the south end to the mirrored wall.
  for (const side of [-1, 1]) {
    const x = -434.91 + side * 3.92
    for (const z of [28.7, 34.64]) {
      box(x, 0.017, z - 0.7, 2.73, 0.03, 3.53, rubber, 'inside')
      pressRack(x, 0.03, z)
      bench(x, 0.03, z - 1.45)
    }
    weights(x - side * 0.41, 0, 40.19, 6)
  }
  box(-434.889, 4.212, 32.772, 12.061, 0.314, 17.019, 0xe0dbcd, 'plaster')
}
export function fitness(q, coordinates) {
  switch (q.label) {
    case 'Fitness Centre':
    case 'Fitness Centre · Weights':
      centre(q, coordinates, q.id === '088')
      break
    case 'High Performance Centre':
      highPerformance(q)
      break
    default: {
      const [x, z, w, d] = q.box
      polygon(q.p, 0.001, 0x716f69, 'carpet')
      weights(x, 0, z + d * 0.32, 8)
      for (let i of [-1, 1]) bench(x + i * (w / 2 - 0.87), 0, z + 1.653)
      for (let i of [-1, 0, 1]) box(x, 3.719, z + i * d * 0.308, 3.015, 0.128, 0.447, 0xfff2d7, 'lit')
      box(x, 3.967, z, w + 0.22, 0.19, d + 0.33, 0xdcd9ce, 'plaster')
    }
  }
}

// EDB 7550 has a hardwood floor, wall bars and acoustic baffles.
export function wellnessHub(q, coordinates, seats) {
  const [x, z] = q.mid
  const oak = 0xbf8851
  polygon(q.p, 0.004, 0xd7af78, 'parquet')
  box(x, 6.957, z, 24.4, 0.217, 12.27, 0x493828, 'inside')
  for (let i = -4; i <= 4; i++) {
    const u = x + i * 2.653
    box(u, 6.572, z, 0.278, 0.614, 11.999, 0x594128, 'oak')
    box(u, 6.188, z, 0.219, 0.092, 10.828, 0xfff4d9, 'lit')
    if (i % 2 === 0) {
      for (let t of [-1, 1])
        cyl(u + 0.61, 6.412, z + t * 2.531, 0.179, 0.336, 0.243, 0xa49778, 'inside', 12)
    }
  }
  for (let s of [-1, 1]) {
    const a = s > 0 ? PI : 0,
      side = coordinates(x, z + s * 5.874, a)
    side.part(0, 4.361, 0, 23.879, 3.938, 0.104, 0xebe2d4, 'plaster')
    for (let i = -8; i <= 8; i++)
      side.part(i * 1.416, 4.627, 0.086, 0.713, 2.975, 0.128, 0xbcae9a, 'fabric')
    // Leave the short northeast entrance clear.
    const offset = s > 0 ? 0 : -0.578
    side.part(offset, 1.363, 0.059, 23.72 + offset * 2, 2.728, 0.154, oak, 'veneer')
    side.part(offset, 2.694, 0.158, 23.725 + offset * 2, 0.173, 0.165, oak, 'oak')
    side.part(0, 0.019, 1.524, 21.38, 0.011, 0.065, 0x315f54)
    if (s > 0) {
      for (let i = -3; i < 4; i++) {
        side.part(i * 0.888, 1.445, 0.185, 0.081, 2.378, 0.163, 0xa47344, 'oak')
        if (i < 3)
          for (let j = 0; j < 12; j++)
            side.part(i * 0.888 + 0.444, 0.336 + j * 0.2, 0.224, 0.856, 0.042, 0.051, oak, 'oak')
      }
    } else {
      for (let d of [-1, 1]) {
        for (let i of [-1, 1])
          side.part(d * 4.742 + i * 1.469, 0.206, 0.608, 0.081, 0.41, 0.463, 0x343131)
        side.part(d * 4.742, 0.458, 0.591, 4.111, 0.122, 0.438, 0xbe8f54, 'oak', 0, true)
        for (let i = -2; i <= 2; i++) {
          const [u, v] = side.point(d * 4.742 + 0.767 * i, 0.592)
          seats.push({ x: u, y: 1.18, z: v, angle: a + PI, desk: true, public: true })
        }
      }
    }
    const end = coordinates(x + s * 11.817, z, (-PI / 2) * s)
    end.part(0, 4.382, 0, 11.799, 4.028, 0.179, 0xe7e0d4, 'plaster')
    for (let i = -4; i <= 4; i++)
      end.part(i * 1.307, 4.627, 0.138, 0.721, 2.756, 0.101, 0xb6a994, 'fabric')
    end.part(s > 0 ? 0.627 : 0, 1.37, 0.01, s > 0 ? 10.417 : 11.747, 2.736, 0.19, oak, 'veneer')
    end.part(0, 0.019, 1.151, 8.749, 0.012, 0.064, 0x315f54)
    if (s < 0) {
      for (let i = -2; i <= 2; i++) {
        end.part(i * 0.921, 1.341, 0.187, 0.912, 2.593, 0.072, 0x8bafb6, 'frosted')
        end.part(i * 0.921 + 0.457, 1.342, 0.248, 0.052, 2.638, 0.096, steel)
        end.part(i * 0.921, 0.957, 0.238, 0.921, 0.071, 0.106, steel)
      }
      end.label('EXIT', 0, 2.937, 0.265, 0.718, 0.278, '#1c7557')
    }
    const t = x + s * 8.44
    for (let i = -3; i <= 3; i++) {
      pipe(t + i * 0.197, 6.435, z - 4.662, t + 0.677, 1.373, z - 5.5, 0.022, 0x73634f)
    }
  }
}
