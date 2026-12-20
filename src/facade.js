import { box, wall, beam, sign } from './kit.js'
import { slopedBlock } from './space.js'

export const ink = 0x222d34,
  windowBlue = 0x38566b

// Local coordinates along a facade. Positive depth faces the forecourt.
export function face(x, y, z, angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const at = (u, h, v) => [x + c * u + s * v, y + h, z - s * u + c * v]
  const part = (u, h, v, w, t, d, color, m = 'stone') => box(...at(u, h, v), w, t, d, color, m, angle)
  const name = (caption, u, h, v, w, t, bg = null, col = '#ecf0ed', font = 'bold') =>
    sign(caption, ...at(u, h, v), w, t, angle, bg, col, font)
  const solid = (u, h, v, w, t, d, color, m = 'stone') => wall(...at(u, h, v), w, t, d, color, m, angle)
  const tube = (a, b, r, col) => beam(at(...a), at(...b), r, col)
  const brace = (a, b, r, col) => {
    tube(a, b, r, col)
    slopedBlock(at(...a), at(...b), 2 * r)
  }
  const light = (u, h, v, w = 1) => part(u, h, v, w, 0.058, 0.23, 0xffe3a8, 'lit')
  return { at, part, name, solid, tube, brace, light }
}
export function ribbon(f, a, b, base, high, pitch, trim = ink) {
  const n = Math.round((b - a) / pitch),
    step = (b - a) / n
  f.solid((a + b) / 2, base + high / 2, 0.12, b - a, high, 0.14, windowBlue, 'glass')
  for (let i = 0; i <= n; i++) {
    f.part(a + i * step, base + high * 0.5, 0.23, 0.072, high, 0.157, trim, 'plain')
  }
  for (let j of [0, 0.68, 1])
    f.part((a + b) / 2, base + high * j, 0.22, b - a, 0.076, 0.15, trim, 'plain')
}
