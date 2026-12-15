import { commonWindow } from './windows.js'
// The transfer takes place in the centre of a half landing, so the first
// and last treads remain in their own corridor's coordinate system.
import { PI, beam, cyl } from './kit.js'
import { addLight } from './illumination.js'
import { ceilingHeight } from './hallways.js'

const iron = 0x393e41,
  concrete = 0xc0b8a7,
  cream = 0xf0ead8
const engineering = new Set(['DIS1', 'SH', 'ASB', 'BLU', 'SWH'])
const plaque = (level) => {
  const [code, key] = level.split('-'),
    i = Number(key)
  if (code === 'EDB') return String(6000 + i * 1000)
  if (code === 'BLU' || code === 'SWH') return String(8000 + i * 10)
  if (code === 'DIS1') return key
  if (code === 'MBC' && key === '00A') return '00'
  if (code === 'MBC' && key === '00B') return '100'
  if (['SCB', 'SCC', 'SSB', 'SCK'].includes(code)) return String((i + (code === 'SSB' ? 4 : 5)) * 1000)
  return String(i * 1000)
}
const tone = (code) =>
  ({
    EDB: 0x27605c,
    RCB: 0x315979,
    WMC: 0x793c4f,
    MBC: 0x35595a,
    BLU: 0x356274,
    SWH: 0x376d70,
    ASB: 0x31576d,
    DIS1: 0x374565,
    SCC: 0x235851,
    SCB: 0x696445,
    SCK: 0x424f6e,
    SH: 0x5a5946,
    SSB: 0x4c625d,
  })[code] ?? 0x992732
const css = (color) => '#' + color.toString(16).padStart(6, '0')

export function switchbacks(plan, coordinates, flights) {
  const high = ceilingHeight(plan)
  const key = plan.key,
    color = tone(plan.code),
    accent = css(color),
    newer = engineering.has(plan.code)
  const sideWall = newer ? 0xe8e3d9 : 0xc4bdaf,
    cap = newer ? 0xc6beb1 : 0xb8ab99
  const rail = newer ? 0x83878a : iron
  for (const f of flights) {
    if (flights.some((a) => a.core === f.core && a.bottom === key) && f.bottom !== key) continue
    const up = flights.find((a) => a.core === f.core && a.bottom === key)
    const down = flights.find((a) => a.core === f.core && a.top === key)
    const { run: r, width: w, turn } = f
    const { point, part, label } = coordinates(f.x, f.z, f.angle)
    const side = w * 0.5,
      lane = side * 0.5
    const low = down ? -down.height : -0.078,
      top = up ? up.height + high : high
    const mid = (low + top) * 0.5,
      height = top - low
    const wall = (t, d, len, width, c) =>
      part(t, mid, d, len, height, width, c, newer ? 'plaster' : 'cast', 0, true)
    const pole = (t, y, d, h, c, diameter = 0.036) => {
      const [x, z] = point(t, d)
      cyl(x, y, z, diameter * 0.5, diameter * 0.5, h, c, 'inside', 8)
    }
    const line = (a, y, d, b, v, e, thick = 0.029) => {
      const [x, z] = point(a, d),
        [u, k] = point(b, e)
      beam([x, y, z], [u, v, k], thick, rail, 'inside', thick, 10)
    }
    const sign = (words, x, y, z, width, height, bg = accent, angle = -PI / 2) =>
      label(words, x, y, z, width, height, bg, '#fffdf5', angle)
    wall(r + 0.018, 0, 0.124, w + 0.18, concrete)
    wall(turn * 0.5 - 0.024, 0, turn + 0.068, 0.098, sideWall)
    // Each enclosure is a separate volume, including the low ceiling
    // below the following landing and the full rise above the current one.
    for (let s of [-1, 1]) {
      wall(r * 0.5, s * (side + 0.018), r + 0.138, 0.115, sideWall)
      for (const y of [low, 0, top - high]) {
        part(r * 0.5, y + 2.421, s * (side - 0.045), r, 0.078, 0.027, color)
        part(r * 0.5, y + 0.102, s * (side - 0.052), r, 0.212, 0.042, 0x777976, 'cast')
      }
      part(0.002, 1.336, s * side, 0.144, 2.714, 0.073, iron)
    }
    part(r / 2, top + 0.093, 0, r + 0.112, 0.195, w + 0.142, cream, 'plaster')
    part(r / 2, low - 0.134, 0, r + 0.112, 0.269, w + 0.142, cap, 'cast')
    part(0, 2.71, 0, 0.185, 0.374, w + 0.099, iron)
    part(0, (high + 2.896) / 2, 0, 0.131, Math.max(0.077, high - 2.89), w + 0.066, sideWall, 'cast')
    part(-0.103, 2.528, 0, 0.022, 0.048, w + 0.116, color)
    part(-0.143, 2.491, 0, 0.132, 0.034, w * 0.872, 0xffe7bc, 'lit')
    // The right lane rises, the left lane descends in the local view.
    for (const s of [-1, 1]) {
      const current = s < 0 ? up : down,
        dir = s < 0 ? 1 : -1
      const text = current
        ? (s < 0 ? 'UP   ' : 'DOWN   ') + plaque(s < 0 ? current.top : current.bottom)
        : plan.code + '   ' + plaque(key)
      sign(text, -0.101, 2.724, s * lane, side - 0.094, 0.253, '#383f40')
      if (!current) {
        part(0.016, 1.276, s * lane, 0.122, 2.555, side, sideWall, 'cast', 0, true)
        part(-0.065, 1.476, s * lane, 0.062, 1.15, side * 0.731, color)
        sign(plan.code, -0.098, 1.731, s * lane, side * 0.54, 0.193)
        sign(plaque(key), -0.099, 1.375, s * lane, side * 0.661, 0.324)
        continue
      }
      const { height: rise, count } = current,
        length = (turn * 2) / count,
        step = rise / count
      const dest = dir * rise
      for (const forward of [1, -1]) {
        const local = forward === 1 ? 0 : dest,
          track = s * forward,
          across = track * lane
        for (let j = 0; j < count / 2; j++) {
          const t = (j + 0.5) * length,
            y = local - track * (j + 1) * step
          part(t, y - 0.132, across, length + 0.009, 0.238, side - 0.021, concrete, 'cast')
          part(t, y - 0.022, across, length + 0.011, 0.044, side - 0.023, cap, 'terrazzo')
          part(
            t + track * (length * 0.5 - 0.025),
            y + 0.003,
            across,
            0.041,
            0.007,
            side - 0.064,
            0x57574f,
            'inside',
          )
          if (j % 4 === 2) {
            part(t, y + 0.276, track * (side - 0.056), 0.164, 0.068, 0.036, iron)
            part(t, y + 0.277, track * (side - 0.078), 0.135, 0.031, 0.015, 0xffe8c8, 'lit')
          }
        }
        const slope = Math.atan2(-track * rise * 0.5, turn)
        part(
          turn / 2,
          local - track * rise * 0.25 - 0.347,
          across,
          Math.hypot(turn, rise * 0.5) + 0.139,
          0.216,
          side + 0.04,
          0xa79d8a,
          'cast',
          0,
          false,
          0,
          slope,
        )
        for (const u of [0.128, side - 0.119]) {
          const v = u * track
          line(0, local + 0.964, v, turn, dest * 0.5 + 0.964, v)
          for (let i = 0; i <= 4; i++) {
            const k = (i + 0.13) / 4.26
            pole(turn * k, local - track * rise * 0.5 * k + 0.454, v, 1.025, rail)
          }
          if (u > 0.23) line(turn, dest * 0.5 + 0.964, v, r - 0.157, dest * 0.5 + 0.964, v)
        }
        part(-0.118, local - 0.092, across, 0.256, 0.179, side, cap, 'terrazzo')
      }
      const half = dest * 0.5,
        breadth = r - turn
      part(turn + breadth * 0.5, half - 0.106, 0, breadth + 0.025, 0.211, w, cap, 'terrazzo')
      line(r - 0.157, half + 0.964, 0.5 * w - 0.119, r - 0.157, half + 0.964, -0.5 * w + 0.119)
      part(turn + breadth * 0.5, half + 2.956, 0, 0.192, 0.114, w * 0.774, iron)
      part(turn + breadth * 0.5, half + 2.897, 0, 0.176, 0.035, w * 0.725, 0xffecc2, 'lit')
      const target = plaque(s < 0 ? current.top : current.bottom)
      const face = r - 0.102
      part(face + 0.014, half + 1.477, 0, 0.057, 1.241, w * 0.591, color)
      sign(plan.code, face - 0.018, half + 1.838, 0, 0.736, 0.196)
      sign(target, face - 0.019, half + 1.462, 0, Math.min(w * 0.541, 1.42), 0.457)
      sign(dir > 0 ? 'UP  ↑' : 'DOWN  ↓', face - 0.02, half + 1.056, 0, 0.732, 0.193)
      // A glimpse of the adjacent hall remains visible before the
      // midpoint transfer. Stop the vestibule short of the real corridor.
      const head = dir > 0 ? high : dest + high
      if (rise > high)
        part(
          -0.003,
          head + (rise - high) * 0.5,
          0,
          0.187,
          rise - high + 0.068,
          w + 0.17,
          sideWall,
          'cast',
        )
      const width = side - 0.031,
        across = -s * lane
      const levelH = Math.min(high, rise - 0.135)
      // If the floor-to-floor rise is less than the hall ceiling, keep the
      // preview of the other storey entirely outside the playable one.
      const previewTop = dir > 0 ? Math.max(dest, high + 0.246) : dest
      part(-0.727, previewTop - 0.118, across, 1.584, 0.226, width + 0.086, 0x9c9286, 'terrazzo')
      part(-0.727, previewTop + levelH + 0.059, across, 1.61, 0.111, width, sideWall, 'cast')
      if (previewTop > dest)
        part(
          0.031,
          (dest + previewTop) / 2,
          across,
          0.089,
          previewTop - dest + 0.023,
          width,
          sideWall,
          'cast',
        )
      part(-1.465, previewTop + levelH * 0.5, across, 0.132, levelH, width + 0.197, sideWall, 'cast')
      for (let a of [-1, 1])
        part(
          -0.716,
          previewTop + levelH * 0.5,
          across + a * width * 0.5,
          1.554,
          levelH,
          0.076,
          sideWall,
          'cast',
        )
      part(-1.36, previewTop + 1.42, across, 0.116, 2.234, width * 0.79, 0x75939a, 'frosted')
      part(-0.674, previewTop + levelH - 0.028, across, 0.377, 0.057, width * 0.68, 0xffefda, 'lit')
      sign(target, -1.272, previewTop + 1.551, across, width * 0.67, 0.332, accent, PI / 2)
    }
    if (key === 'AQ-04') {
      const { doorX: x, doorZ: z, yaw, width } = f.core.gallery
      const F = coordinates(x, z, yaw)
      const w = width - 0.107,
        n = w > 1.36 ? 2 : 1
      const clearance = Math.max(Math.abs(x), Math.abs(z)) - 55.664
      commonWindow(F, x, z, yaw, w, clearance, 2.08, 1.298, 2.399, iron, n)
      F.part(0, 0.159, 0.186, w + 0.134, 0.246, 0.144, iron)
      F.part(0, 0.937, 0.193, w, 0.064, 0.07, iron)
      for (let i = 0; i < n; i++) {
        const u = w * ((i + 0.5) / n - 0.5)
        F.part(u, 1.048, 0.244, w / n - 0.16, 0.082, 0.049, iron)
        for (let v of [-1, 1])
          F.part(u + v * ((w / n) * 0.5 - 0.118), 1.047, 0.204, 0.035, 0.124, 0.067, iron)
      }
      F.part(0, 2.68, 0.142, 1.101, 0.243, 0.153, 0x363e3c)
      F.label('EXIT   /   AQ', 0, 2.68, 0.224, 1.048, 0.203, '#166c48', '#fcfefa')
    }
    const [x, z] = point(turn + 0.43, 0)
    addLight(x, z, 3.726, 3.046, 0.934, f.angle)
    addLight(f.x, f.z, 3.843, 2.646, 0.867, f.angle)
  }
}
