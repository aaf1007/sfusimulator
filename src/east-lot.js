import * as T from 'three'
import { addMesh, box, canvasMap, cyl, geometry, group, pick, PI, random, seedFor, sign } from './kit.js'
import { block, mix, solid, terrain } from './space.js'
import { parked } from './vehicles.js'
import parking from './east-lot.json' with { type: 'json' }

const paint = new T.Color(0xece5cd)
const yellow = new T.Color(0xf1c655)
const fleet = [
  0xf1eee3, 0xd0d2d3, 0x7e8990, 0x32383b, 0x454850, 0x1f282b, 0xc7c5c0, 0x334960, 0xf4f2ed, 0x954140,
  0x8d999d,
]

// Divider coordinates run west to east. Interpolate the north and south
// ends independently where the two aisles bend around the islands.
function* dividers(row) {
  yield row[0].slice(1)
  for (let k = 1; k < row.length; k++) {
    const [start, x, z, u, v] = row[k - 1]
    const [end, a, b, c, d] = row[k]
    for (let i = start + 1; i <= end; i++) {
      const t = (i - start) / (end - start)
      yield [mix(x, a, t), mix(z, b, t), mix(u, c, t), mix(v, d, t)]
    }
  }
}

function markings() {
  const points = [],
    indices = [],
    colors = []
  function line(x, z, u, v, tone = paint, width = 0.089) {
    const dx = u - x,
      dz = v - z
    const w = width / (2 * Math.hypot(dx, dz))
    // Split at the 4 m terrain grid and its triangle diagonals. A single
    // quad can disappear into the steeper parts of the southern rows.
    const cuts = [0, 1]
    for (const [a, b] of [
      [x, u],
      [z, v],
      [x + z, u + v],
    ]) {
      const min = Math.min(a, b),
        max = Math.max(a, b)
      for (let t = Math.floor(min / 4) * 4 + 4; t < max; t += 4) cuts.push((t - a) / (b - a))
    }
    cuts.sort((a, b) => a - b)
    for (const t of cuts) {
      const i = points.length / 3
      for (const side of [-w, w]) {
        const p = x + t * dx - side * dz,
          q = z + t * dz + side * dx
        points.push(p, terrain(p, q) + 0.023, q)
        colors.push(tone.r, tone.g, tone.b)
      }
      if (t > 0) indices.push(i - 2, i - 1, i, i, i - 1, i + 1)
    }
  }
  function hatch(x, z, u, v) {
    line(x, z, x, v, yellow)
    line(u, z, u, v, yellow)
    line(x, v, u, v, yellow)
    line(x, z, u, z, yellow)
    for (let a = x - (v - z) + 1.3; a < u; a += 1.28) {
      const from = Math.max(a, x),
        to = Math.min(a + v - z, u)
      line(from, v - (from - a), to, v - (to - a), yellow, 0.105)
    }
  }
  function draw() {
    const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    addMesh(geometry(points, indices, colors), mat, group('out'), false, true)
  }
  return { line, hatch, draw }
}

function baySymbols() {
  // The two icons share one atlas and are drawn flush with the tarmac.
  const map = canvasMap(512, 256, (ctx) => {
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.fillStyle = '#215586'
    ctx.fillRect(0, 0, 256, 256)
    ctx.fillStyle = '#34795e'
    ctx.fillRect(256, 0, 256, 256)
    ctx.fillStyle = ctx.strokeStyle = '#fffde9'
    ctx.beginPath()
    ctx.arc(106, 51, 18, 0, 2 * PI)
    ctx.fill()
    ctx.lineWidth = 16
    ctx.beginPath()
    ctx.arc(105, 158, 53, 0.18, PI * 1.37)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(106, 84)
    ctx.lineTo(117, 134)
    ctx.lineTo(163, 134)
    ctx.lineTo(187, 186)
    ctx.lineTo(207, 178)
    ctx.moveTo(111, 102)
    ctx.lineTo(152, 102)
    ctx.stroke()
    ctx.font = 'bold 114px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('EV', 384, 169)
  })
  const p = [],
    idx = [],
    uv = []
  function badge(x, z, side, ev) {
    const base = p.length / 3
    for (let k = 0; k <= 4; k++)
      for (let j = 0; j <= 4; j++) {
        const a = x + side * (j - 2) * 0.384,
          b = z + side * (k - 2) * 0.384
        p.push(a, terrain(a, b) + 0.022, b)
        uv.push((j / 4 + Number(ev)) / 2, 1 - k / 4)
        if (j && k) {
          const i = base + k * 5 + j
          idx.push(i - 6, i - 1, i, i - 6, i, i - 5)
        }
      }
  }
  function draw() {
    addMesh(geometry(p, idx, null, uv), new T.MeshLambertMaterial({ map }), group('out'), false, true)
  }
  return { badge, draw }
}

function car(x, z, depth) {
  const facing = random() < 0.45 ? 1 : -1
  const kind = random() < 0.5 ? 0 : 1
  const half = kind ? 1.372 : 1.445
  if (depth < 4.55 || solid(x, terrain(x, z), z, 1.23)) return
  // Fit the contact plane to the four tyres. Leave bays empty when the
  // asphalt folds sharply or a lamp post occupies part of the space.
  const h = []
  for (const dx of [-0.824, 0.824])
    for (const dz of [-half, half]) {
      const y = terrain(x + dx, z + dz)
      if (solid(x + dx, y, z + dz, 0.95)) return
      h.push(y)
    }
  const [a, b, c, d] = h
  if (Math.abs(a + d - b - c) > 0.095) return
  const sx = (c + d - a - b) / (4 * 0.824),
    sz = (b + d - a - c) / (4 * half)
  if (Math.hypot(sx, sz) > 0.21) return
  const pitch = -Math.atan(sz * facing)
  parked(x, (a + b + c + d) / 4, z, facing > 0 ? 0 : PI, pick(fleet), kind, {
    pitch,
    bank: Math.atan(sx * facing * Math.cos(pitch)),
  })
}

function chargePoint(x) {
  const z = 56.48,
    y = terrain(x, z)
  block(x, y + 0.7, z, 0.4, 1.4, 0.33)
  cyl(x, y + 0.46, z, 0.12, 0.15, 0.92, 0x3c4748)
  box(x, y + 1.18, z, 0.44, 0.78, 0.29, 0xdadcda, 'plain')
  box(x, y + 1.186, z + 0.15, 0.334, 0.482, 0.026, 0x2d393e)
  box(x, y + 1.28, z + 0.17, 0.25, 0.153, 0.022, 0x58b593, 'lit')
  box(x, y + 1.578, z, 0.47, 0.08, 0.339, 0x469679)
  for (const q of [-1, 1]) {
    cyl(x + q * 0.25, y + 0.866, z, 0.026, 0.026, 0.75, 0x2f343a)
    box(x + q * 0.155, y + 0.49, z, 0.232, 0.052, 0.052, 0x252c30)
  }
}
function directory(x, z, face, text) {
  const y = terrain(x, z)
  // The panel overhangs the walk beside the post. Keep its lower edge
  // 2.03 m above the sloping lot at either end, clear of passing heads.
  const panel = y + 2.52
  block(x, y + 1.405, z, 0.147, 2.81, 0.15)
  cyl(x, y + 1.325, z, 0.057, 0.081, 2.65, 0x505457)
  box(x, panel, z, 2.06, 0.85, 0.091, 0x39464c, 'plain', face)
  for (const angle of [face, face + PI]) {
    const a = x + 0.05 * Math.sin(angle),
      b = z + 0.05 * Math.cos(angle)
    sign('EAST LOT', a, panel + 0.15, b, 2.012, 0.47, angle, '#9c1f37')
    sign(text, a, panel - 0.252, b, 2.012, 0.33, angle, '#384750')
  }
}

export function eastLot(trees) {
  seedFor('East Lot')
  const stripes = markings(),
    symbols = baySymbols()
  const islands = trees.filter(([x, z]) => x > 300 && x < 540 && z > 51 && z < 214)
  for (const lot of Object.values(parking)) {
    const visitor = lot === parking.visitor
    for (const [row, span] of lot.rows.entries()) {
      const bounds = [...dividers(span)]
      const accessible = visitor ? row === 1 : row === 1 || row === 3
      for (const [i, line] of bounds.entries()) {
        stripes.line(...line, accessible && (!visitor || i <= 2) ? yellow : paint)
        if (!i) continue
        const [a, b, c, d] = bounds[i - 1]
        const [e, f, g, h] = line
        const x = (a + c + e + g) / 4,
          z = (b + d + f + h) / 4
        const ev = visitor && row === 0 && i >= 2 && i <= 5
        if (ev || (accessible && (!visitor || i <= 2))) {
          symbols.badge(x, z, ev || row === 3 ? 1 : -1, ev)
          continue
        }
        if (random() > (x < 390 ? 0.25 : 0.083)) continue
        if (!visitor && ((row === 8 && x < 375) || (row === 9 && x < 356) || (row === 15 && i < 3)))
          continue
        if (islands.some(([u, v]) => Math.abs(u - x) < 1.55 && Math.abs(v - z) < 2.91)) continue
        car(x, z, (d + h - b - f) / 2)
      }
    }
  }
  // Yellow cross-hatching by the two projecting classroom doors and
  // at the gap between the visitor rows.
  stripes.hatch(346.98, 129.24, 351.41, 135.74)
  stripes.hatch(354.86, 137, 363.03, 147.91)
  stripes.hatch(430.23, 74.55, 435.69, 84.1)
  stripes.draw()
  symbols.draw()
  for (const x of [330.74, 335.63]) chargePoint(x)
  directory(321.09, 60.48, -PI / 2, 'VISITOR PARKING')
  directory(310.42, 93.68, -PI / 2, 'PERMIT PARKING')
  directory(532.59, 79.34, PI / 2, 'VISITOR PARKING')
  directory(530.96, 112.43, PI / 2, 'PERMIT PARKING')
}
