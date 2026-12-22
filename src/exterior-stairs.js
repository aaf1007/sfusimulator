import { stair, stone, box, metal, beam } from './kit.js'
import { railBarrier, slopedBlock } from './space.js'

export function staircase(x, start, end, y1, y2, width) {
  const run = Math.abs(end - start)
  if (end < start) return staircase(x, end, start, y2, y1, width)
  const n = Math.ceil(Math.abs(y1 - y2) / 0.155)
  stair(x, (end + start) / 2, y1, y2, run, width, 'z', n)
  for (let q of [-1, 1]) {
    let px = x + q * (width / 2 - 0.21)
    const a = [px, y1 + 0.84, start],
      b = [px, y2 + 0.84, end]
    beam(a, b, 0.046, metal)
    railBarrier(a, b, 0.092)
    for (let j = 0; j <= 6; j++) {
      let z = start + (run * j) / 6,
        h = y1 + ((y2 - y1) * j) / 6
      beam([px, h, z], [px, h + 0.84, z], 0.035, metal)
    }
    const theta = -Math.atan((y2 - y1) / run)
    const edge = px + q * 0.29
    slopedBlock([edge, y1 - 0.18, start], [edge, y2 - 0.18, end], 0.23, 0.78 / Math.cos(theta))
    box(
      edge,
      (y1 + y2) / 2 - 0.18,
      (end + start) / 2,
      0.23,
      0.78,
      Math.hypot(run, y1 - y2),
      stone,
      'stone',
      0,
      theta,
    )
  }
}
