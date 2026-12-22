import { ExtrudeGeometry, Shape } from 'three'
import { box, slab, wall, stair, sign, PI, beam, metal, glass, polygon, shape } from './kit.js'
import { block, inPolygon, lowCeiling, overhang, railBarrier, terrain, walkSurface } from './space.js'
import { bench, bin, deciduous, flowers, hedge } from './garden.js'
import { entry } from './mall.js'

const frame = 0x454545,
  concrete = 0xbbb39e,
  coping = 0xd8d0ba,
  shade = 0x888172
const lower = -9.35,
  main = -6.03

// The upper hall is to the north of the lecture theatres. The outdoor
// walkway between Athletics and West Mall is on their south side.
function glazedWing(x1, x2, z1, z2, base, height, levels) {
  const x = (x1 + x2) * 0.5,
    z = (z1 + z2) * 0.5,
    w = x2 - x1,
    d = z2 - z1
  const top = base + levels * height
  wall(x, 0.5 * (base + top), z, w, top - base, d, 0x425263, 'glass')
  for (let i = 0; i <= levels; i++) {
    const h = base + i * height
    // The foundation projects beyond the glazing, from ankle height in
    // the arcade to above head height on the downhill side.
    const band = i === 0 ? wall : box
    band(x, h + 0.176, z, w + 0.704, 0.642, d + 0.636, concrete)
    band(x, h - 0.199, z, w + 0.59, 0.109, d + 0.535, shade)
    band(x, h + 0.486, z, w + 0.748, 0.071, d + 0.675, coping)
    if (i === levels) continue
    for (let s of [-1, 1]) {
      box(x, h + height - 0.694, z + s * (d / 2 + 0.04), w, 0.086, 0.129, frame, 'plain')
      box(x + s * (w * 0.5 + 0.04), h + height - 0.694, z, 0.129, 0.086, d, frame, 'plain')
    }
  }
  for (const axis of [0, 1]) {
    const length = axis ? d : w,
      n = Math.max(1, Math.round(length / 1.538))
    for (let j = 0; j <= n; j++) {
      const t = (j / n - 0.5) * length
      for (let s of [-1, 1]) {
        const a = axis ? s * (w / 2 + 0.073) : t,
          b = axis ? t : s * (d / 2 + 0.073)
        box(
          x + a,
          (base + top) / 2,
          z + b,
          axis ? 0.15 : 0.066,
          top - base,
          axis ? 0.066 : 0.15,
          frame,
          'plain',
        )
        if (j % 4 === 0 || j === n)
          wall(
            x + a * 1.001,
            (base + top) / 2,
            z + b * 1.002,
            0.413,
            top - base + 0.246,
            0.437,
            concrete,
          )
      }
    }
  }
  box(x, top + 0.529, z, w - 0.58, 0.082, d - 0.58, shade, 'plain')
}
function skylight(x, z, w, d, sill, peak) {
  const length = Math.hypot(d * 0.5, peak - sill)
  const angle = Math.atan2(peak - sill, d * 0.5)
  wall(x, sill - 0.568, z, w + 0.11, 1.191, d + 0.1, 0x837e75)
  box(x, sill - 0.03, z, w + 0.341, 0.144, d + 0.34, coping)
  for (let s of [-1, 1]) {
    const h = (sill + peak) * 0.5
    box(x, h, z + s * d * 0.25, w, 0.079, length, 0x6a8a96, 'glass', 0, s * angle)
    for (let j = 0; j <= 9; j++) {
      const u = x + (j / 9 - 0.5) * w
      beam([u, peak + 0.045, z], [u, sill + 0.07, z + s * d * 0.5], 0.054, frame)
    }
    for (let q of [0.333, 0.666, 1])
      box(
        x,
        peak + 0.038 - (peak - sill) * q,
        z + s * d * q * 0.5,
        w + 0.044,
        0.067,
        0.071,
        metal,
        'plain',
      )
    for (let i = 0; i < 19; i++) {
      const dz = ((i - 9) * d) / 19
      const height = (peak - sill) * (1 - (2 * Math.abs(dz)) / d) + 0.015
      box(
        x + s * (w * 0.5 - 0.041),
        sill + height * 0.5,
        z + dz,
        0.078,
        height,
        d / 19 + 0.008,
        0x445e67,
        'glass',
      )
    }
  }
  box(x, peak + 0.058, z, w + 0.14, 0.133, 0.169, metal, 'plain')
}
function guard(x, z, w, d) {
  const long = w > d
  // Keep the cap and its narrower handrail one obstacle. Separate
  // colliders let the player's feet catch on a sliver of the cap.
  block(x, main + 0.512, z, w, 1.174, d)
  box(x, main + 0.315, z, w, 0.78, d, concrete)
  box(x, main + 0.718, z, w + 0.05, 0.079, d + 0.05, coping)
  box(x, main + 1.055, z, long ? w : 0.091, 0.088, long ? 0.091 : d, metal, 'plain')
  const len = Math.max(w, d),
    n = Math.ceil(len / 1.45)
  for (let i = 0; i <= n; i++) {
    const u = len * (i / n - 0.5)
    box(x + (long ? u : 0), main + 0.863, z + (long ? 0 : u), 0.044, 0.367, 0.044, metal, 'plain')
  }
}
// The southeast stair curves out from the upper walk towards the south
// corridor. One radial slice forms each tread, including the lowest one.
function courtyardSteps() {
  const cx = -395.48,
    cz = 2.62
  const inner = 10.14,
    outer = 12.57
  const start = 0.277,
    end = 0.94
  const steps = 21,
    angle = (end - start) / steps,
    rise = (main - lower) / steps
  function point(radius, i) {
    const a = start + i * angle
    return [cx + radius * Math.sin(a), cz + radius * Math.cos(a)]
  }

  // A narrow rectangular tread leaves cracks on the outer curve.
  // Reuse one wedge and turn it about the centre of the flight.
  const outline = new Shape()
  outline.moveTo(0, -inner)
  outline.lineTo(0, -outer)
  for (const r of [outer, inner]) outline.lineTo(r * Math.sin(angle), -r * Math.cos(angle))
  outline.closePath()
  const wedge = new ExtrudeGeometry(outline, { depth: 1, bevelEnabled: false })
  wedge.rotateX(-PI / 2)
  for (let i = 0; i < steps; i++) {
    const a = start + i * angle,
      top = lower + rise * (i + 1)
    shape(wedge, cx, lower - 0.03, cz, 1, top - lower + 0.03, 1, concrete, 'stone', a)
    const [x, z] = point((inner + outer) / 2, i)
    box(x, top - 0.043, z, 0.017, 0.048, outer - inner, 0x776b5f, 'plain', a)
  }

  const north = [point(inner, steps), [-386.41, 7.2], [-380.99, 7.2]]
  const south = [point(outer, steps), [-384.54, 10.59], [-380.99, 10.59]]
  const landing = [[...north, ...south.slice().reverse()]]
  polygon(landing, main, concrete, 'stone', main - lower + 0.03)
  walkSurface(-387.25, 11, 12.64, 8.1, (x, z) => {
    const dx = x - cx,
      dz = z - cz
    const a = Math.atan2(dx, dz)
    if (a > end) return inPolygon(x, z, landing) ? main : -Infinity
    const r = Math.hypot(dx, dz)
    if (a < start || r < inner || r > outer) return -Infinity
    return lower + Math.min(steps, 1 + Math.floor((a - start) / angle)) * rise
  })

  // Continue the cheek walls up to the handrails so neither a pedestrian
  // nor a camera on the lower path can enter the solid stair foundation.
  function edge([x, z], [u, v], y, h, post) {
    const length = Math.hypot(u - x, v - z)
    const mid = (y + h) / 2
    const heading = Math.atan2(u - x, v - z)
    block(
      (x + u) / 2,
      (lower + mid + 1) / 2,
      (z + v) / 2,
      0.144,
      mid + 1.06 - lower,
      length + 0.02,
      heading,
    )
    box(
      (x + u) / 2,
      mid + 0.081,
      (z + v) / 2,
      0.172,
      0.42,
      Math.hypot(length, h - y) + 0.025,
      coping,
      'stone',
      heading,
      -Math.atan2(h - y, length),
    )
    for (const offset of [0.62, 0.99])
      beam([x, y + offset, z], [u, h + offset, v], offset === 0.99 ? 0.049 : 0.022, metal)
    if (post) beam([x, y + 0.25, z], [x, y + 1, z], 0.034, frame)
  }
  for (const [radius, side] of [
    [inner, north],
    [outer, south],
  ]) {
    for (let i = 0; i < steps; i++) {
      const y = lower + i * rise
      edge(point(radius, i), point(radius, i + 1), y, y + rise, i % 3 === 0)
    }
    for (let i = 1; i < side.length; i++) {
      const [x, z] = side[i - 1],
        [u, v] = side[i]
      const count = Math.ceil(Math.hypot(u - x, v - z) / 1.44)
      const at = (j) => [x + ((u - x) * j) / count, z + ((v - z) * j) / count]
      for (let j = 0; j < count; j++) edge(at(j), at(j + 1), main, main, true)
    }
  }
}
// Both sides of the open courtyard continue under the upper arcade.
// Leave the walk clear between the glazing and the concrete gym fins.
function corridorBays(west, east) {
  const length = east - west,
    centre = (west + east) / 2
  slab(centre, lower, 16.05, length, 3.7, 0xb6b0a3, 'tile')
  wall(centre, lower + 1.39, 14.15, length, 2.82, 0.64, shade)
  box(centre, lower + 0.187, 14.49, length, 0.374, 0.056, concrete)
  box(centre, lower + 2.49, 14.51, length, 0.592, 0.09, concrete)
  box(centre, lower + 0.004, 14.775, length, 0.009, 0.191, 0x8f5c46, 'plain')
  for (let i = 0; i < 9; i++) {
    const x = west + ((i + 0.5) * length) / 9
    box(x, lower + 1.29, 14.487, 5.86, 1.76, 0.042, 0x46565b, 'glass')
    for (let j = -2; j <= 2; j++)
      box(x + j * 1.47, lower + 1.29, 14.52, 0.062, 1.79, 0.052, frame, 'plain')
    box(x, lower + 2.717, 15.52, 1.83, 0.106, 0.37, frame, 'plain')
    box(x, lower + 2.65, 15.52, 1.72, 0.041, 0.29, 0xfff0c9, 'lit')
  }
}

function southCorridor() {
  const west = -462.06
  corridorBays(west, -405.81)
  corridorBays(-380.99, -326.47)
  wall(west + 0.165, lower + 1.39, 16.05, 0.33, 2.82, 3.7, concrete)
  sign('←   Parkade', west + 0.338, lower + 1.644, 15.55, 1.98, 0.386, PI / 2, '#303536')
  sign('Courtyard   →', -459.39, lower + 1.643, 14.566, 2.29, 0.386, 0, '#303536')
  wall(-457.118, lower + 1.39, 17.19, 1.41, 2.82, 1.47, concrete)
  for (const x of [-457.26, -406.54, -379.8, -349.5, -328.4]) {
    wall(x, lower + 2.527, 15.52, 0.117, 0.506, 2.11, frame, 'plain')
    const east = x < -405 ? 'Courtyard   ↑' : 'TC elevator   ↑'
    const westbound = x < -450 ? '←   Parkade' : x < -405 ? 'Parkade   ↑' : 'Courtyard   ↑'
    sign(east, x - 0.064, lower + 2.504, 15.52, 1.94, 0.312, -PI / 2, '#303536')
    sign(westbound, x + 0.064, lower + 2.504, 15.52, 1.94, 0.312, PI / 2, '#303536')
  }
}
// The spring aerial shows the paving and benches. In the autumn flight
// a pitched white cover spans this square. The court stays open below it.
function courtShelter() {
  const cx = -394.58,
    cz = 0.207,
    span = 9.25
  const eave = lower + 2.75,
    ridge = lower + 4.58
  const pitch = Math.atan2(ridge - eave, span / 2)
  const slope = Math.hypot(span / 2, ridge - eave)
  const aluminium = 0xabaaa3
  for (const side of [-1, 1]) {
    const z = cz + (side * span) / 2
    box(
      cx,
      (eave + ridge) / 2,
      (cz + z) / 2,
      span + 0.17,
      0.071,
      slope + 0.08,
      0xe6e3d9,
      'plain',
      0,
      side * pitch,
    )
    box(cx, eave - 0.116, z, span + 0.163, 0.251, 0.098, 0xe5dfcf, 'plain')
    box(cx, eave - 0.232, z, span + 0.167, 0.041, 0.107, 0x9c4434, 'plain')
    for (let i = 0; i <= 3; i++) {
      const x = cx + (i / 3 - 0.5) * span
      wall(x, (lower + eave) / 2, z, 0.098, eave - lower, 0.098, aluminium, 'plain')
      wall(x, lower + 0.114, z, 0.294, 0.228, 0.32, frame, 'plain')
      beam([x, eave - 0.03, z], [x, ridge - 0.08, cz], 0.077, aluminium)
      const brace = eave - 0.49
      beam([x, brace, z], [x, brace + 0.86, z - side * 1.19], 0.039, frame)
      // Follow the brace up from the post. A full-length box would
      // block jumps where the diagonal is well above head height.
      for (let j = 0; j < 6; j++) {
        const t = (j + 0.5) / 6
        lowCeiling(x, brace + t * 0.86, z - side * t * 1.19, 0.078, 0.86 / 6 + 0.078, 1.19 / 6 + 0.078)
      }
    }
    // Subdivide the sloping underside for the trailing camera.
    for (let i = 0; i < 10; i++) {
      const h = eave + ((ridge - eave) * i) / 10
      overhang(cx, h - 0.027, z - (side * (i + 0.5) * span) / 20, span + 0.17, 0.115, span / 20)
    }
    lowCeiling(cx, eave - 0.12, z, span + 0.17, 0.265, 0.107)
    bench(cx + side * 1.94, lower, cz - side * 1.31, (-side * PI) / 2, 3.77, true)
  }
  box(cx, ridge, cz, span + 0.18, 0.106, 0.139, 0xe9e3d7, 'plain')
}

// A low brick seat wall curves around the planting at the foot of the stair.
function courtBed() {
  const rim = [
    [-397.61, 12.35],
    [-396.99, 11.16],
    [-396.12, 10.04],
    [-395, 9.06],
    [-393.72, 8.2],
    [-392.31, 7.53],
    [-390.77, 7.08],
    [-389.12, 6.84],
    [-387.78, 6.77],
    [-387.7, 8.05],
    [-388.44, 9.29],
    [-389.49, 10.34],
    [-390.7, 11.23],
    [-392.07, 11.95],
    [-393.64, 12.46],
    [-395.14, 12.68],
    [-396.47, 12.56],
  ]
  const height = lower + 0.478
  const base = [rim]
  polygon(base, height, 0xac674a, 'plain', 0.495)
  walkSurface(-392.64, 9.73, 10.26, 6.15, (x, z) => (inPolygon(x, z, base) ? height : -Infinity))
  const soil = [
    [-396.86, 12.39],
    [-394.97, 10.99],
    [-393.4, 10.63],
    [-392.14, 10.1],
    [-390.9, 9.23],
    [-390.03, 8.2],
    [-389.44, 6.9],
    ...rim.slice(8),
  ]
  polygon([soil], height + 0.021, 0x493526, 'soil')
  for (let i = 0; i < rim.length; i++) {
    const [x, z] = rim[i],
      [u, v] = rim[(i + 1) % rim.length]
    const a = Math.atan2(u - x, v - z)
    const length = Math.hypot(u - x, v - z)
    wall((x + u) / 2, height - 0.231, (z + v) / 2, 0.172, 0.532, length + 0.057, 0x8c5140, 'plain', a)
    box((x + u) / 2, height + 0.022, (z + v) / 2, 0.237, 0.081, length + 0.066, coping, 'stone', a)
  }
  for (const [x, z] of [
    [-394.61, 11.8],
    [-393.31, 11.49],
    [-391.98, 10.97],
    [-390.79, 10.19],
    [-389.79, 9.25],
    [-388.96, 8.17],
  ]) {
    flowers(x, height - 0.108, z, 1.15, 1.04, 8)
  }
}
function courtyard() {
  // The 25 by 28 metre paved area lies one storey below the arcade.
  slab(-393.4, lower, 4, 24.82, 27.81, 0xc3bcae, 'tile')
  for (let s of [-1, 1]) {
    const east = s === 1,
      x = east ? -381 : -405.8
    wall(x + s * 0.587, lower + 1.52, 2.2825, 1.18, 3.221, 24.375, concrete)
    if (east) {
      courtyardSteps()
      guard(-380.88, -1.375, 0.38, 17.15)
      guard(-380.89, 14.248, 0.38, 7.315)
    } else guard(-405.92, 3.95, 0.38, 27.8)
    for (let i = 0; i < (east ? 2 : 4); i++) {
      const x = east ? -386.67 : -400.78,
        z = -4.14 + i * 5.57
      wall(x, lower + 0.228, z, 2.07, 0.469, 2.07, concrete)
      box(x, lower + 0.472, z, 2.16, 0.077, 2.16, coping)
      flowers(x, lower + 0.506, z, 1.876, 1.876, 18)
      deciduous(x, lower + 0.534, z, 3.77 + i * 0.203, [0xd46526, 0xad3925, 0xd19c30, 0x93642e][i])
    }
    for (let j = 0; j < 3; j++) {
      const z = -5.56 + j * 5.953
      box(x - s * 0.062, lower + 1.684, z, 0.131, 2.46, 5.43, glass, 'glass')
      for (let offset of [-1.829, 0, 1.829])
        box(x - s * 0.148, lower + 1.669, z + offset, 0.077, 2.55, 0.069, frame, 'plain')
    }
  }
  guard(-393.4, -10.158, 24.993, 0.366)
  courtShelter()
  courtBed()
  bench(-402.27, lower, -1.91, PI / 2, 2.17, true)
  bench(-401.85, lower, 10.24, PI / 2, 2.05, true)
  wall(-393.4, lower + 1.493, -10.09, 24.9, 3.179, 0.41, 0x304552, 'glass')
  for (let i = -7; i <= 7; i++)
    box(-393.4 + i * 1.702, lower + 1.43, -9.816, 0.085, 2.939, 0.131, frame, 'plain')
  entry('WMC-02', 'West Mall Centre   /   2000', -394.49, lower, -9.61, 0, 2)
  bin(-384.78, lower, -8.72)
  // Bands of red brick subdivide the paving on the lower level.
  for (let i = 0; i < 9; i++) {
    const x = -404.72 + i * 2.812
    box(x, lower + 0.003, 1.66, 0.242, 0.008, 22.41, 0x9a5d48, 'plain')
    box(-393.39, lower + 0.004, -8.41 + i * 2.779, 24.56, 0.009, 0.235, 0x9a5d48, 'plain')
  }
}
function arcade(x1, x2, z, depth, s) {
  const w = x2 - x1,
    x = (x1 + x2) * 0.5
  box(x, -2.571, z, w, 0.522, depth, concrete)
  box(x, -2.899, z, w - 0.03, 0.158, depth - 0.06, 0xa49f92)
  const n = Math.max(1, Math.round(w / 6.3))
  for (let j = 0; j < n; j++) {
    const u = x1 + ((j + 0.5) * w) / n
    box(u, -3.01, z, 1.778, 0.088, 0.358, 0xffe6b6, 'lit')
    box(u, -2.956, z, 1.95, 0.09, 0.502, frame, 'plain')
    box(u, -3.012, z + s * (depth * 0.5 - 0.344), w / n, 0.466, 0.522, concrete)
    wall(u, -4.452, z + s * (depth * 0.5 - 0.344), 0.4, 3.155, 0.38, concrete)
    box(u, -5.851, z + s * (depth * 0.5 - 0.344), 0.469, 0.383, 0.457, shade)
    if (j % 4 === 1) {
      // The gym's concrete fins project into the south arcade.
      const row = s > 0 ? z + 0.26 : z - depth / 2 + 0.624
      bench(u + 1.942, main, row, s > 0 ? PI : 0, 2.612, true)
      bin(u - 0.638, main, row + s * 0.036)
    }
  }
}
function north() {
  // The office blocks step back twice toward the north road.
  for (const s of [-1, 1]) {
    const lo = s === -1 ? -455.65 : -379.73,
      hi = s === -1 ? -407.26 : -329.47,
      x = (lo + hi) * 0.5
    glazedWing(lo - 5.58, hi + 3.71, -35.08, -24.47, -13.74, 3.786, 4)
    glazedWing(lo - 2.71, hi + 1.18, -43.62, -34.87, -13.74, 3.786, 4)
    for (let u of [lo + 5.91, hi - 6.27]) {
      glazedWing(u - 6.19, u + 6.19, -52.17, -42.719, -13.74, 3.786, 3)
      glazedWing(u - 5.34, u + 5.34, -43.12, -34.59, -2.33, 3.73, 1)
    }
    glazedWing(lo + 2.06, hi - 2.148, -34.721, -25.351, 1.45, 3.77, 1)
    glazedWing(x - 4.931, x + 4.931, -25.86, -19.97, -10.06, 3.823, 4)
    for (let i = 0; i < 4; i++) box(x - 11.24 + i * 6.56, 5.92, -30.769, 4.533, 0.664, 3.827, shade)
  }
  glazedWing(-407.55, -379.391, -48.98, -20.66, -13.7, 3.75, 3)
  glazedWing(-406.99, -380.13, -34.991, -20.64, -2.384, 3.735, 1)
  // Breaks and lower ribbon windows along the central hall.
  wall(-393.26, -4.281, -10.22, 25.57, 2.638, 0.28, glass, 'glass')
  for (let i = -7; i <= 7; i++)
    box(-393.4 + 1.69 * i, -4.185, -10.06, 0.067, 2.857, 0.106, frame, 'plain')
  box(-393.4, -2.482, -10.019, 25.731, 0.55, 0.918, concrete)
  const at = -393.45,
    z = -58.22,
    run = 12.72
  const y = terrain(at, z - run / 2)
  stair(at, z, y, lower, run, 5.34, 'z', 43)
  slab(at, lower, -50.34, 5.624, 3.068, concrete)
  for (let side of [-1, 1]) {
    const x = at + side * 2.475
    const start = [x, y + 0.95, z - run / 2],
      end = [x, lower + 0.95, z + run / 2]
    beam(start, end, 0.044, metal)
    railBarrier(start, end, 0.088)
    for (let i = 0; i <= 9; i++)
      box(
        x,
        y + 0.414 + ((lower - y) * i) / 9,
        z - run / 2 + (i * run) / 9,
        0.046,
        1.052,
        0.046,
        metal,
        'plain',
      )
    for (let i = 0; i < 7; i++) {
      let h = lower - i * 1.033,
        v = -50.207 - i * 2.01
      const offset = side * (5.43 + 0.35 * i)
      wall(at + offset, h - 3.7, v, 5.57 + i * 0.7, 7.27, 2.04, concrete)
      hedge(at + offset, v, 5.29 + i * 0.7, 1.99, 0.715, h - 0.071, 0x55713e)
    }
    const a = Math.atan2(lower - y, run)
    box(
      x + side * 0.28,
      (y + lower) / 2 - 0.114,
      z,
      0.289,
      0.728,
      Math.hypot(run, lower - y),
      coping,
      'stone',
      0,
      -a,
    )
  }
  entry('WMC-02', 'West Mall Centre   /   2000', at, lower, -49.636, PI, 2)
  for (let i = -4; i < 4; i++) {
    const a = i * 0.198 + 0.099
    box(
      at + 3.615 * Math.sin(a),
      -8.98 + 3.523 * Math.cos(a),
      -50.658,
      0.718,
      0.082,
      3.46,
      0x52788d,
      'glass',
      0,
      0,
      -a,
    )
    box(
      at + 3.615 * Math.sin(a - 0.099),
      -8.948 + 3.523 * Math.cos(a - 0.099),
      -50.658,
      0.049,
      0.067,
      3.464,
      frame,
      'plain',
      0,
      0,
      -a,
    )
  }
}
export function westCentre() {
  const west = -405.8,
    east = -381
  // Two exterior stairs at the west portal descend to the parkade walks.
  for (const [left, right, depth = 35.8] of [
    [-468.23, -465.46],
    [-465.46, -462.06, 19.2],
    [-462.06, -458.51],
    [-458.51, west, 36.86],
    [east, -326.15, 36.86],
  ]) {
    const x = (left + right) / 2
    slab(x, main, 0, right - left, depth, concrete, 'tile', 0.54)
    const south = left >= -462.06 ? 14.2 : depth / 2 - 0.08
    const north = -depth / 2 + 0.08
    box(x, main - 4.913, (north + south) / 2, right - left, 9.42, south - north, shade)
  }
  southCorridor()
  slab(-393.4, main, -14.164, 24.81, 8.392, concrete, 'tile')
  slab(-393.4, lower, -10.655, 24.81, 2.165, concrete, 'tile')
  for (const [start, end] of [
    [-458.51, -409.263],
    // Leave the return walk around the columns clear at the Rotunda.
    [-377.148, -328.56],
  ]) {
    const x = (start + end) * 0.5
    glazedWing(start, end, -12.433, 12.742, main - 0.232, 3.65, 1)
    glazedWing(x - 12.51, x + 12.51, -12.34, 12.279, -2.833, 3.63, 1)
    skylight(x, 0.136, 9.85, 10.003, 2.15, 5.714)
    box(x, 1.318, 0.126, 10.003, 0.447, 10.158, shade)
    arcade(start - 0.817, end + 0.803, 15.646, 5.265, 1)
    for (let side of [-1, 1]) {
      const u = side === 1 ? end + 0.035 : start - 0.035
      for (let z of [-8.93, -2.42, 4.04, 10.48]) box(u, -4.202, z, 0.486, 3.563, 0.472, concrete)
      box(u + side * 0.242, -2.555, 0, 0.734, 0.25, 25.112, coping)
    }
    const face = start < -400 ? end + 0.333 : start - 0.333,
      a = start < -400 ? PI / 2 : -PI / 2
    box(face, -3.255, -1.261, 0.208, 0.794, 8.366, frame, 'plain')
    sign(
      'BEEDIE   /   School of Business',
      face + Math.sin(a) * 0.112,
      -3.247,
      -1.261,
      8.08,
      0.664,
      a,
      '#363c3c',
    )
  }
  north()
  // Protect the exposed edge behind the arcade columns. The courtyard
  // interrupts the wings, but its north walk continues at the same level.
  guard(-392.33, -18.495, 132.36, 0.34)
  guard(-458.42, -18.16, 0.19, 0.77)
  guard(-458.42, 18.05, 0.19, 0.55)
  guard(-457.77, 18.27, 1.52, 0.19)
  arcade(-459.8, -326.19, -15.76, 5.69, -1)
  for (let x of [-451.25, -438.3, -352.79, -339.21]) {
    const west = x < -400
    if (x === -438.3 || x === -339.21)
      entry('WMC-03', 'West Mall Centre   /   3000', x, main, -12.848, PI, 2)
    else {
      wall(x, -3.941, -12.741, 5.11, 2.67, 0.276, 0x353c43, 'plain')
      sign('WEST MALL CENTRE', x, -3.668, -12.917, 4.95, 0.747, PI, '#2f3639')
      sign(
        west ? '←   3500     •     WEST' : 'EAST     •     3200   →',
        x,
        -4.483,
        -12.917,
        4.492,
        0.446,
        PI,
        '#2f3639',
      )
    }
  }
  for (let q of [-1, 1]) {
    const x = q === 1 ? -322.347 : -463.76
    // Both end signs span the covered pedestrian route. Keep the bottom
    // above a walker's head and let the crossbar stop a jump.
    const board = main + 2.95
    wall(x, board, 0.143, 0.217, 1.231, 5.817, frame, 'plain')
    const a = (q * PI) / 2
    sign('West Mall Centre', x + 0.124 * q, board + 0.241, 0.143, 5.57, 0.531, a, '#313d40')
    // Both levels open to the north, on opposite sides of the reader at each end.
    const levels = q > 0 ? '3000    /    2000    ↗' : '↖    3000    /    2000'
    sign(levels, x + 0.125 * q, board - 0.291, 0.143, 4.437, 0.395, a, '#313d40')
    for (let i of [-1, 1]) wall(x, main + 1.475, 0.143 + 2.75 * i, 0.134, 2.95, 0.144, metal, 'plain')
  }
  courtyard()
}
