// Fixed bronze in the AQ garden. Work in centimetres with +Z towards the
// pond and +X towards the south. Bake all the relief into a single mesh.
import * as T from 'three'
import { geometry, TAU } from './kit.js'

const { sin, cos, abs, pow, max, exp } = Math
const vec = (p) => new T.Vector3(...p)
const bell = (v) => exp(-v * v)
const ripple = (a, b) => sin(a * 3.41 + b * 1.25) * sin(b * 1.09 - a * 0.75)

export function statueGeometry() {
  const pos = [],
    faces = [],
    tones = []
  function point(x, y, z, t) {
    const shade = t * (1 + 0.056 * ripple(x + z, y))
    pos.push(x * 0.01, y * 0.01, z * 0.01)
    tones.push(shade, shade, shade)
  }
  function ring(n) {
    const base = pos.length / 3 - n
    for (let i = 0; i < n; i++) {
      const a = base + i,
        b = base + ((i + 1) % n)
      faces.push(a - n, b - n, a, a, b - n, b)
    }
  }
  // Horizontal sections, ordered from foot to head: elevation, X, Z, radii.
  function loft(rows, n = 24, sculpt = null, tone = 1, steps = 2) {
    const count = (rows.length - 1) * steps
    for (let i = 0; i <= count; i++) {
      const k = Math.floor(i / steps),
        f = i / steps - k
      const [y, x, z, w, d] = rows[k].map((b, j) => {
        if (!f) return b
        const a = rows[max(k - 1, 0)][j],
          c = rows[k + 1][j],
          e = (rows[k + 2] || rows[k + 1])[j]
        return b + f * 0.5 * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a)))
      })
      for (let j = 0; j < n; j++) {
        const a = (TAU * j) / n
        let p = [x + w * sin(a), y, z + d * cos(a), tone]
        if (sculpt) sculpt(p, a, i / count, x, z)
        point(...p)
      }
      if (i) ring(n)
      if (i === count || i === 0) {
        const start = pos.length / 3 - n
        for (let j = 1; j < n - 1; j++) {
          if (i) faces.push(start, start + j, start + j + 1)
          else faces.push(start, start + j + 1, start + j)
        }
      }
    }
  }
  // Swept sections for the sleeves, limbs, hair and seams. Taper in both axes.
  function sweep(rows, tone = 1, n = 10, steps = 2, sculpt = null) {
    const path = new T.CatmullRomCurve3(rows.map((r) => vec(r.slice(0, 3))))
    const count = (rows.length - 1) * steps
    const dir = path.getTangent(0)
    let u = abs(dir.x) > 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0)
    for (let k = 0; k <= count; k++) {
      const t = k / count,
        c = path.getPoint(t),
        v = path.getTangent(t)
      const d = u.clone().cross(v).normalize()
      u = v.clone().cross(d).normalize()
      const i = Math.min(rows.length - 2, Math.floor(k / steps)),
        f = k / steps - i
      const radius = (r, j) => r[j] ?? r[3]
      const interp = (j) => radius(rows[i], j) * (1 - f) + radius(rows[i + 1], j) * f
      const w = interp(3),
        h = interp(4)
      for (let j = 0; j < n; j++) {
        const a = (TAU * j) / n,
          s = sculpt ? sculpt(a, t) : 1
        const p = c
          .clone()
          .addScaledVector(u, w * sin(a) * s)
          .addScaledVector(d, h * cos(a) * s)
        point(p.x, p.y, p.z, tone)
      }
      if (k) ring(n)
      if (k === count || k === 0) {
        const start = pos.length / 3 - n
        for (let j = 1; j < n - 1; j++)
          faces.push(start, start + j + (k ? 0 : 1), start + j + (k ? 1 : 0))
      }
    }
  }
  function bead(x, y, z, w, h, d, tone = 1, lean = 0, n = 12) {
    const rows = []
    for (let i = -4; i <= 4; i++) {
      const angle = i * 0.385
      rows.push([y + h * sin(angle), x + lean * sin(angle), z, w * cos(angle), d * cos(angle)])
    }
    loft(rows, n, null, tone, 1)
  }
  function seam(points, r, tone = 1) {
    sweep(
      points.map((p, i) => [...p, i && i < points.length - 1 ? r : r * 0.32]),
      tone,
      7,
      3,
    )
  }
  function shoe(side) {
    // The rear shoe pivots on the toe of the prosthesis.
    const rear = side === -1
    const angle = rear ? 0.68 : 0.019,
      yaw = rear ? -0.145 : 0.075
    function transform(x, y, z) {
      const f = z * cos(angle) + y * sin(angle)
      return [
        (rear ? -10 : 10) + x * cos(yaw) + f * sin(yaw),
        y * cos(angle) - z * sin(angle) + (rear ? 13.87 : 0.5),
        (rear ? -53 : 24) + f * cos(yaw) - x * sin(yaw),
      ]
    }
    const rows = [
      [-16, 3, 11],
      [-14, 6, 17],
      [-10, 7.5, 19],
      [-4, 7.35, 18],
      [3, 7.1, 16],
      [10, 8.1, 12],
      [16, 8.5, 9.6],
      [21, 7, 8.6],
      [24, 4, 7.5],
      [25, 0.6, 6],
    ]
    const base = pos.length / 3
    for (const [z, w, top] of rows) {
      const lift = 2.3 * pow(max(0, (z - 15) / 10), 2)
      const layers = [
        [-0.93, 0, 0.59],
        [-1, 0.8, 0.72],
        [-1, 3, 0.82],
        [-0.95, 3.6, 1.24],
        [-0.97, 4.1, 0.72],
        [-0.92, 5, 0.94],
        [-0.83, top * 0.79],
        [-0.5, top * 0.96],
        [0, top],
        [0.5, top * 0.96],
        [0.83, top * 0.79],
        [0.92, 5],
        [0.97, 4.1, 0.72],
        [0.95, 3.6, 1.24],
        [1, 3, 0.82],
        [1, 0.8, 0.72],
        [0.93, 0, 0.59],
      ]
      for (const [x, y, t = 1] of layers) point(...transform(x * w, lift + y, z), t)
      if (z !== rows[0][0]) ring(layers.length)
    }
    for (let j = 1; j < 16; j++)
      faces.push(base, base + j + 1, base + j, base + 153, base + 153 + j, base + 154 + j)
    for (let i = 0; i < 5; i++) {
      const z = 4 + i * 2.4,
        y = 16.35 - i * 1.19
      for (const s of [-1, 1])
        seam(
          [
            transform(s * 4, y - 1, z),
            transform(0, y + 0.4, z + 0.65),
            transform(-s * 4, y - 1.65, z + 1.6),
          ],
          0.45,
          1.18,
        )
    }
    for (const s of [-1, 1]) {
      seam(
        [
          [-13, 6],
          [-6, 9],
          [4, 8],
          [11, 6],
          [18, 6],
        ].map(([z, y]) => transform(s * 7, y, z)),
        0.38,
        1.15,
      )
      seam(
        [
          [0, 17, 3],
          [5, 19, 2],
          [8, 18, 6],
          [6, 16, 7],
          [0, 17, 3],
          [6, 15, 8],
          [8, 8, 9],
        ].map(([x, y, z]) => transform(s * x, y, z)),
        0.41,
        1.18,
      )
    }
    if (rear)
      for (let z = -12; z < 21; z += 3)
        seam([transform(-6, 0, z), transform(0, 0, z + 1), transform(6, 0, z)], 0.45, 0.8)
  }
  shoe(1)
  shoe(-1)
  // Left leg planted, knee slightly flexed, rolled sock above the ankle.
  loft(
    [
      [9, 10, 21, 6, 7],
      [18, 10, 21, 6.2, 6.5],
      [31, 10, 21, 6.7, 7],
      [43, 10, 20, 7.1, 7.6],
      [59, 10.6, 19, 9.6, 11.1],
      [68, 10, 21, 10.5, 11.7],
      [78, 9, 25, 9.4, 10.7],
      [87, 8.5, 29, 10.4, 10.6],
      [94, 8.5, 30, 11.5, 12.9],
      [102, 9, 28, 11.8, 13.5],
      [115, 10, 22, 13.4, 15.8],
      [133, 13, 14, 15.5, 17.8],
      [149, 14, 9, 15.8, 18.4],
      [159, 14, 6, 12, 14],
    ],
    30,
    (p, a, t) => {
      p[2] += 0.9 * cos(3 * a + t) * bell((t - 0.64) * 4) + 0.56 * cos(2 * a) * bell((t - 0.31) * 9)
      p[0] += 0.42 * sin(4 * a + p[1] * 0.053)
    },
  )
  function sock(rows) {
    loft(
      rows,
      24,
      (p, a, t, x, z) => {
        const f = 1 + 0.047 * sin(p[1] * 1.04 + 1.4 * sin(a) + sin(3 * a)) + 0.016 * sin(a * 16)
        p[0] = x + (p[0] - x) * f
        p[2] = z + (p[2] - z) * f
        p[1] += 0.39 * sin(4 * a + t * 3)
        p[3] *= 0.96 + 0.13 * sin(1.04 * p[1] + sin(a))
      },
      0.96,
      6,
    )
  }
  sock([
    [12, 10, 21, 6.3, 7.9],
    [18, 10, 21, 7.6, 8.3],
    [25, 10, 21, 7.9, 8.5],
    [32, 10, 20.6, 7.6, 8],
    [34, 10, 20.6, 6, 7],
  ])
  // Socket, articulated right knee, strut and the parallel return mechanism.
  loft(
    [
      [79, -13, -25, 6, 7],
      [87, -13, -23, 8, 8.8],
      [96, -13, -21, 9.4, 10],
      [120, -13, -14, 12, 13],
      [143, -13, -7, 14.9, 16.7],
      [154, -13, -4, 14, 16],
    ],
    24,
    null,
    0.92,
  )
  sweep(
    [
      [-13, 89, -23, 9],
      [-13, 92, -22, 9.8],
      [-13, 94, -21, 9.4],
    ],
    0.75,
    18,
  )
  bead(-13, 83, -25, 7, 8.2, 7, 0.8)
  sweep(
    [
      [-13, 83, -25, 5.2],
      [-13, 77, -28, 5.3],
      [-12, 74, -29, 3.6],
      [-11, 35, -45, 3.3],
      [-10, 30, -47, 5.5],
    ],
    1,
    18,
  )
  for (const s of [-1, 1]) {
    bead(-13 + s * 6.7, 83, -25, 1.3, 3.4, 3.4, 1.18)
    seam(
      [
        [-13 + s * 7, 84, -24],
        [-13 + s * 5, 75, -25],
        [-11 + s * 3.7, 54, -34],
        [-11 + s * 3.6, 38, -42],
      ],
      0.78,
      0.92,
    )
  }
  for (const h of [73, 69, 46, 42]) {
    const z = -29 + (h - 74) * 0.413
    sweep(
      [
        [-12 + (74 - h) * 0.032, h, z, 4],
        [-12 + (74 - h) * 0.032, h + 1.42, z + 0.61, 4.05],
      ],
      1.25,
      16,
    )
  }
  sock([
    [24, -10, -49, 5.9, 7],
    [30, -10, -47, 7, 7.5],
    [38, -11, -44, 6, 6],
    [43, -11, -42, 5.2, 4.9],
    [44, -11, -42, 4, 4],
  ])
  // Seams and the asymmetric hems follow the two thighs.
  for (const s of [-1, 1]) {
    const z = s === 1 ? 11 : -10
    loft(
      [
        [136, s * 13, z, 15.4, 17.4],
        [137, s * 13, z, 17, 19.5],
        [139, s * 13, z, 16.9, 19.8],
        [141, s * 13, z, 16.2, 19.2],
        [150, s * 13, z * 0.67, 16.1, 20.3],
        [162, s * 12, z * 0.4, 15, 18],
        [171, s * 11, z * 0.33, 13, 16],
      ],
      34,
      (p, a, t, x, c) => {
        const wave = sin(4 * a + 12 * t + s) + 0.6 * sin(3 * a + 16 * t + 0.6)
        p[1] += (s === 1 ? 3.5 : 1.3) * cos(a) * (1 - t) + 1.8 * cos(2 * a) * (1 - t)
        p[0] += 0.61 * sin(a) * wave
        p[2] += 0.81 * cos(a) * wave
        p[3] *= 0.9 + 0.084 * wave
      },
      1,
      5,
    )
  }
  loft(
    [
      [141, 0, 0, 7, 8],
      [146, 0, 0, 19, 11],
      [151, 0, 0, 24, 14],
      [161, 0, 1, 26.6, 16.3],
      [174, 0, 1, 24, 16],
    ],
    36,
    (p, a, t) => {
      const v = sin(a * 6 + 15 * t) + 0.65 * sin(a * 10 + 11 * t)
      p[2] += v * cos(a)
      p[3] *= 0.91 + 0.115 * v
    },
    1,
    5,
  )
  const collar = []
  // A diagonal pull in the fabric runs from the right shoulder to the left hip.
  loft(
    [
      [162, 0, 1, 23, 17],
      [163, 0, 1, 27.9, 21.2],
      [165, 0, 1, 28.5, 21.8],
      [168, 0, 2, 27.6, 21.6],
      [176, 0, 3, 27, 21],
      [191, 0, 7, 27.6, 20.5],
      [205, 0, 10, 30.4, 20.2],
      [215, 0, 12, 33.2, 21.1],
      [226, 0, 14, 39, 19.8],
      [232, 0, 15, 36.9, 17.9],
      [237, 0, 16, 28, 15.8],
      [242, 0, 16, 13, 12.7],
      [243, 0, 16, 9, 10],
    ],
    72,
    (p, a, t) => {
      const y = p[1],
        low = bell((y - 175) / 24),
        drift = cos(a) * (y - 162) * 0.119
      const folds =
        sin(8 * a + drift * 2) +
        0.52 * sin(14 * a + drift * 3.2) +
        0.42 * sin(19 * a + 0.56 * y) +
        0.34 * sin(25 * a + y * 0.155)
      const v = folds * (0.63 + low * 1.03) + 0.61 * sin(15 * a + 0.117 * y)
      p[1] += (1 - t) * (-2.4 * sin(a) + 0.64 * sin(6 * a))
      p[0] += v * sin(a)
      p[2] += v * cos(a)
      p[3] *= 0.97 + 0.077 * v
      // Follow the surface of each vertical fold for a continuous neckline.
      const i = Math.round((72 * a) / TAU),
        delta = Math.abs(y - (240.7 - 5.7 * pow(max(0, cos(a)), 5)))
      if (!collar[i] || delta < collar[i].distance) collar[i] = { distance: delta, xyz: p.slice(0, 3) }
    },
    1,
    6,
  )
  // Sleeves, elbows, wrists and closed hands.
  for (const s of [-1, 1]) {
    const dz = s < 0 ? 5 : -5
    sweep(
      [
        [s * 45, 196, 4 + dz, 8.3],
        [s * 42, 205, 7 + dz, 10],
        [s * 37, 219, 10 + dz, 11.4],
        [s * 33, 227, 12 + dz, 10.3],
        [s * 29, 232, 14 + dz, 6],
      ],
      1,
      24,
    )
    sweep(
      [
        [s * 44, 199, 5 + dz, 9.7],
        [s * 44, 200, 5 + dz, 11],
        [s * 43.5, 202, 6 + dz, 11.2],
        [s * 43, 203, 6.6 + dz, 10.3],
        [s * 38, 218, 10 + dz, 12.2],
        [s * 34, 228, 12 + dz, 10.65],
        [s * 30, 233, 13 + dz, 6.7],
        [s * 26, 235, 14 + dz, 4.2],
      ],
      1,
      30,
      4,
      (a, t) => 1 + 0.046 * sin(a * 7 + 3 * t) + 0.04 * cos(a * 5 - 5 * t) + 0.02 * sin(a * 12),
    )
    const h = s === -1 ? 183 : 170
    const hand = [s * 22, h, 39 + dz]
    sweep(
      [
        [s * 44, 204, 7 + dz, 8.2],
        [s * 46, 193, 4 + dz, 8.3],
        [s * 46, 189, 5 + dz, 7.3],
        [s * 43, 186, 11 + dz, 7.6],
        [s * 39, h + 6, 20 + dz, 8.1],
        [s * 33, h + 2, 29 + dz, 6],
        [s * 28, h + 1, 35 + dz, 5.2],
        hand.concat(5.6),
      ],
      1,
      24,
      3,
      (a, t) => 1 + 0.044 * sin(a * 3 + t * 6),
    )
    bead(...hand, 6.2, 7.2, 6.7, 1, s * 1.7)
    for (let i = 0; i < 4; i++) {
      const y = h + 3.8 - i * 2.96,
        x = 21.3 - i * 0.82,
        z = 42.4 + dz - Math.abs(i - 1) * 0.7
      sweep(
        [
          [s * (x + 5), y + 2, z - 3, 1.2],
          [s * (x + 2), y + 0.7, z + 1, 1.96],
          [s * (x - 1), y, z + 2.8, 1.89],
          [s * (x - 5), y - 0.1, z + 2, 1.7],
          [s * (x - 6), y + 0.2, z - 0.7, 1.3],
        ],
        1.06,
        10,
      )
    }
    sweep(
      [
        [s * 25, h + 4, 36 + dz, 2],
        [s * 21, h + 6, 39 + dz, 2.8],
        [s * 17, h + 5, 40 + dz, 2.23],
        [s * 15, h + 3.2, 40 + dz, 1.7],
      ],
      1.12,
    )
  }
  // Shirt collar and the tendons of the neck.
  loft(
    [
      [232, 0, 17, 10, 10],
      [237, 0, 18, 12.2, 12.5],
      [242, 0, 19, 10.8, 10.8],
      [249, 0, 20, 9.6, 11],
      [257, 0, 21, 11, 12],
      [265, 0, 22, 12, 12],
    ],
    32,
    (p, a) => {
      p[2] += 0.57 * cos(a * 7 + p[1] * 0.092)
    },
    0.91,
  )
  const rim = collar.map(({ xyz }, i) =>
    xyz.map((v, k) => (2 * v + collar[(i + 71) % 72].xyz[k] + collar[(i + 1) % 72].xyz[k]) / 4),
  )
  seam([...rim, rim[0], rim[1]], 1.12, 1.18)
  // Head. Each slice varies from the back of the skull to the jaw, brow
  // and cheekbones. Recess the eye sockets directly into the cast surface.
  loft(
    [
      [245.7, 0, 33, 2, 2],
      [246.8, 0, 32, 5, 5],
      [249, 0, 28.5, 8.4, 9.4],
      [252, 0, 24, 11.4, 13.3],
      [257, 0, 23, 12.35, 14.8],
      [261, 0, 22.7, 13.7, 15.1],
      [264, 0, 22.6, 14.1, 15.3],
      [267, 0, 22.3, 14, 15.5],
      [270.5, 0, 22.4, 13.7, 16.1],
      [274, 0, 22, 13.9, 15.8],
      [279, 0, 21.7, 13.7, 15.2],
      [283, 0, 21.5, 11, 13],
      [286, 0, 21.5, 6.4, 7],
      [287, 0, 21.5, 1, 1],
    ],
    58,
    (p, a) => {
      const [x, y] = p,
        u = abs(x)
      if (cos(a) < 0) return
      const orbit = bell((u - 6.2) / 4.47) * bell((y - 266.2) / 2.15)
      const brow = bell((u - 5.8) / 5.58) * bell((y - 268.35 - u * 0.12) / 1.17)
      const hollow = bell((u - 8.6) / 2.66) * bell((y - 256.4) / 4.47)
      const cheek = bell((u - 8) / 3.68) * bell((y - 262.3) / 2.15)
      const lip = bell(u / 5.2) * bell((y - 254.27) / 1.42)
      p[2] +=
        1.05 * brow -
        1.78 * orbit +
        0.81 * cheek -
        0.79 * hollow -
        1.15 * lip +
        0.74 * bell(u / 5) * bell((y - 248.1) / 1.89)
      p[3] *= 1 - 0.44 * orbit - 0.25 * hollow - 0.3 * lip + 0.084 * cheek
    },
    1,
    5,
  )
  loft(
    [
      [258.4, 0, 37, 1.4, 1],
      [259.8, 0, 38.5, 3.7, 2.2],
      [261.15, 0, 39.6, 2.9, 2.7],
      [264.3, 0, 38, 2.25, 2.25],
      [268, 0, 37.5, 1.86, 1.68],
      [271, 0, 36, 2, 2],
    ],
    22,
  )
  for (const s of [-1, 1]) {
    bead(s * 2.88, 260.03, 38, 1.96, 1.42, 1.84, 1.05)
    bead(s * 2.32, 259.41, 39.42, 1, 0.55, 0.62, 0.24)
    bead(s * 6, 266, 34.54, 3.63, 1.46, 1.61, 0.92)
    bead(s * 5.73, 265.97, 36, 1.08, 1.1, 0.34, 0.45)
    seam(
      [
        [s * 2.72, 265.9, 36.53],
        [s * 5, 267.01, 36.53],
        [s * 7.4, 266.94, 35.17],
        [s * 9.6, 266.34, 33.6],
      ],
      0.6,
      1.14,
    )
    seam(
      [
        [s * 3.7, 265.28, 36.42],
        [s * 6.36, 264.82, 35.49],
        [s * 9.6, 266, 33.48],
      ],
      0.46,
      1,
    )
    seam(
      [
        [s * 1.77, 268.74, 39.2],
        [s * 5.78, 269.67, 38.04],
        [s * 8, 269.86, 36.13],
        [s * 11.6, 268.53, 31.34],
      ],
      0.79,
      0.74,
    )
    bead(s * 13.54, 262.45, 22.9, 2.45, 5.03, 3.17, 0.89, s * 1.36)
    bead(s * 15.53, 262.9, 23, 0.53, 2.96, 1.98, 0.48, s * 1.12)
    seam(
      [
        [s * 13.5, 258.9, 23.62],
        [s * 15, 260, 21],
        [s * 16.1, 265.1, 20.7],
        [s * 15.35, 267.28, 23.75],
        [s * 14.4, 265.48, 25.2],
      ],
      0.77,
      1.08,
    )
  }
  bead(0, 254.22, 36.93, 5.16, 1.43, 1.07, 0.27)
  seam(
    [
      [-5.7, 253.88, 36.26],
      [-3.9, 255.13, 37.74],
      [-1.4, 255.94, 38.29],
      [0, 255.64, 38.23],
      [1.4, 255.94, 38.29],
      [3.9, 255.13, 37.74],
      [5.7, 253.88, 36.26],
    ],
    0.67,
    1.05,
  )
  seam(
    [
      [-5.56, 253.69, 36.4],
      [-3.8, 253.39, 37.33],
      [0, 252.94, 37.92],
      [3.8, 253.39, 37.33],
      [5.56, 253.69, 36.4],
    ],
    0.79,
    1.11,
  )
  // Cluster curls around an uneven hairline, lower over the nape.
  const curl = (a, t) => {
    const hairline = 1.87 - 0.85 * cos(a) + 0.081 * sin(5 * a) + 0.137 * cos(9 * a)
    const b = t * hairline
    return [14.18 * sin(a) * sin(b), 268.6 + 17.57 * cos(b), 21 + 16.27 * cos(a) * sin(b)]
  }
  for (let i = 0; i <= 6; i++) {
    const n = 4 + i * 3
    for (let j = 0; j < n; j++) {
      const a = ((j + 0.43 * (i % 2) + 0.24 * sin(j * 7.4 + i * 11.4)) * TAU) / n
      const t = (i + 0.32 * sin(j * 51.3 + i * 12)) / 6
      const [x, y, z] = curl(a, t)
      const r = 3.19 + 0.77 * cos(j * 8.5 + i * 4.1) - 0.66 * t
      bead(
        x,
        y,
        z,
        r,
        r * (1.1 + 0.53 * t),
        r * 1.04,
        0.84 + 0.08 * sin(i * 21 + j),
        1.21 * sin(a * 4 + i),
        9,
      )
      const flank = sin(a),
        front = cos(a)
      const lock = []
      for (let k = 0; k < 7; k++) {
        const b = k * 0.74 + a * 3 + i * 2.7
        const side = r * 0.74 * cos(b)
        lock.push([
          x + flank * r * 0.76 + front * side,
          y + sin(b) * r * (0.8 + 0.36 * t),
          z + front * r * 0.76 - flank * side,
        ])
      }
      sweep(
        lock.map((p, i) => p.concat(i === 0 || i === 6 ? 0.25 : 0.62)),
        1.02,
        6,
        1,
      )
    }
  }
  // Normalise to the published nine-and-a-half-foot height.
  for (let i = 0; i < pos.length; i += 3) {
    let y = pos[i + 1],
      z = pos[i + 2]
    // Lean forward from the hips and lower the gaze.
    pos[i + 2] += 0.101 * max(0, y - 1.48)
    if (y > 2.41) {
      const a = 0.106 * Math.min(1, (y - 2.41) / 0.07)
      pos[i + 1] = 2.63 + (y - 2.63) * cos(a) - (z - 0.22) * sin(a)
      pos[i + 2] += (y - 2.63) * sin(a) + (z - 0.22) * (cos(a) - 1)
    }
  }
  const g = geometry(pos, faces, tones)
  g.computeBoundingBox()
  const { min, max: high } = g.boundingBox
  const scale = 2.8956 / (high.y - min.y)
  g.translate(0, -min.y, 0)
  g.scale(scale, scale, scale)
  return g
}
