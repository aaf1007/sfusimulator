import { PI, beam } from './kit.js'
import { addLight } from './illumination.js'

// West passage by the gallery. The long slot in the upper plan sets
// the width of both flights. Keep one copy of the same stair on each
// floor and swap origins on the flat landing between them.
export function westStair(plan, coordinates, f) {
  const { part, point, label } = coordinates(f.x, f.z, 0)
  const { width: w, run: r, height: h, pieces } = f
  const lower = plan.key === f.bottom
  const y = lower ? 0 : -h
  const ink = 0x364246,
    steel = 0x838887,
    edge = 0x343a39
  const ceiling = y + h + 3.93,
    side = w / 2
  // Show the continuation of the landing while on the other floor.
  for (let i of [-1, 1]) {
    const end = i < 0 ? 0 : r,
      d = i < 0 ? y : y + h
    if (i > 0 === lower) {
      // The upper landing opens onto the long east corridor. The
      // shorter one below ends at the glazed connection to the AQ.
      const length = lower ? 55.091 : 8.03
      const x = end + i * length * 0.5
      const near = lower ? -3.243 : -2.891,
        far = lower ? 1.724 : 1.991
      const z = (near + far) * 0.5
      part(x, d - 0.104, z, length + 0.014, 0.196, far - near + 0.142, 0xaba69b, 'terrazzo')
      part(x, d + 3.949, z, length + 0.044, 0.076, far - near + 0.264, 0xb3aea5, 'cast')
      for (let side of [near, far]) {
        part(x, d + 1.98, side, length + 0.03, 4.08, 0.142, 0xe0d7c4, 'cast')
        part(x, d + 0.079, side, length + 0.031, 0.161, 0.185, ink)
      }
      part(end + i * length, d + 1.937, z, 0.135, 4.12, far - near + 0.19, 0xb6ae9d, 'cast')
      for (let j = 0; j < length - 1; j += 3.51) {
        const u = end + i * (j + 1.688)
        part(u, d + 3.826, z, 3.51, 0.18, 0.132, ink)
        part(u, d + 3.726, z, 3.437, 0.024, 0.116, 0xfff9ec, 'lit')
        if (lower) {
          part(u, d + 1.226, near + 0.104, 3.46, 2.426, 0.127, 0xbfcac8, 'frosted')
          for (let left of [-1.703, 0.046])
            part(u + left, d + 1.226, near + 0.175, 0.068, 2.48, 0.115, 0x754429, 'oak')
        }
      }
      if (lower) {
        part(end + 3.036, d + 2.879, -1.545, 0.114, 0.397, 1.76, ink)
        part(end + 3.036, d + 2.683, -1.545, 0.118, 0.044, 1.76, 0x961f35)
      } else {
        part(-7.926, d + 1.195, 0, 0.172, 2.372, 1.97, ink)
        for (let j of [-1, 1])
          part(-7.812, d + 1.189, j * 0.466, 0.094, 2.23, 0.889, 0x9faeb1, 'frosted')
      }
    }
    if (i < 0) part(-0.05, y + h + 1.941, 0, 0.134, 4.106, w + 0.216, 0xd7ccb7, 'cast')
    else part(r + 0.08, y + h / 2 - 0.045, 0, 0.173, h - 0.066, w + 0.23, 0x9a9384, 'cast')
    const v = i < 0 ? 0 : r
    part(v, d + 2.805, 0, 0.231, 0.4, w - 0.071, ink)
    for (let outward of [-1, 1]) {
      const legend = outward < 0 ? '10000    /    Saywell Hall' : '9000    /    AQ'
      label(
        legend,
        v + outward * 0.121,
        d + 2.797,
        0,
        w - 0.083,
        0.339,
        '#254c57',
        '#fff',
        (outward * PI) / 2,
      )
    }
  }
  // The exterior glazing has a diffuse finish, with a timber-lined
  // wall and a continuous stainless handrail on the opposite side.
  const height = h + 3.966
  part(r * 0.5, ceiling + 0.046, 0, r + 0.052, 0.096, w + 0.231, 0xc4bcaf, 'cast')
  for (let k of [-1, 1]) {
    part(
      r * 0.5,
      y + height / 2 - 0.035,
      k * (side + 0.027),
      r + 0.021,
      height + 0.12,
      0.13,
      k < 0 ? 0xc19a76 : 0xaebfbd,
      k < 0 ? 'oak' : 'frosted',
      0,
      true,
    )
    for (let i = 0; i <= 8; i++) {
      const x = (r * i) / 8
      part(
        x,
        y + height / 2,
        k * (side - 0.056),
        k < 0 ? 0.017 : 0.062,
        height,
        0.067,
        k < 0 ? 0x71492e : steel,
      )
    }
  }
  for (let yy of [1.41, 3.026, 4.784, 6.327]) part(r * 0.5, y + yy, side - 0.057, r, 0.069, 0.071, steel)
  const rise = h / f.count
  for (let [a, b, level] of pieces) {
    const u = (a + b) * 0.5,
      v = y + level,
      depth = b - a
    part(u, v - 0.145, 0, depth + 0.003, 0.277, w - 0.045, 0x988e81, 'cast')
    part(u, v - 0.022, 0, depth + 0.009, 0.049, w - 0.047, 0xd7d3c6, 'terrazzo')
    if (depth < 1) part(a + 0.038, v + 0.004, 0, 0.043, 0.009, w - 0.095, edge)
  }
  for (let k of [-1, 1]) {
    const z = k * (side - 0.134)
    const draw = (a, b, va, vb) => {
      for (const dist of [0.874, 0.998]) {
        beam(
          [f.x + a, y + va + dist, f.z + z],
          [f.x + b, y + vb + dist, f.z + z],
          dist < 0.9 ? 0.022 : 0.032,
          steel,
          'inside',
        )
      }
      const n = Math.ceil((b - a) / 1.32)
      for (let j = 0; j < n; j++) {
        const x = a + ((b - a) * j) / n,
          top = y + va + ((vb - va) * j) / n
        part(x, top + 0.799, z + k * 0.064, 0.037, 0.033, 0.159, ink)
        part(x, top + 0.912, z, 0.038, 0.219, 0.037, ink)
        if (k < 0) part(x + 0.233, top + 0.409, z - 0.078, 0.146, 0.078, 0.044, 0xffebc1, 'lit')
      }
    }
    const mid = pieces[f.count / 2]
    draw(-0.193, mid[0], 0, h / 2 + rise * 0.5)
    draw(mid[0], mid[1], h / 2 + rise * 0.5, h / 2 + rise * 0.5)
    draw(mid[1], r + 0.145, h / 2 + rise * 0.5, h + rise * 0.33)
  }
  for (let i = 0; i < 3; i++) {
    const u = ((i + 0.5) * r) / 3
    part(u, ceiling - 0.118, 0, 3.23, 0.133, 0.16, ink)
    part(u, ceiling - 0.201, 0, 3.143, 0.053, 0.137, 0xfff5db, 'lit')
    const [x, z] = point(u, 0.21)
    addLight(x, z, 3.29, 2.338, 1.03)
  }
}
