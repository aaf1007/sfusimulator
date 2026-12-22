// The viewing balcony above the south doors connects Freedom Square to
// the fountain. On the Library side the walk ends above the fountain.
import { beam, box, slab, wall, sign, PI } from './kit.js'
import { block, railBarrier } from './space.js'
import { mallWalks, balconyLevel } from './underpasses.js'

const axis = -0.311,
  base = -6.01,
  landing = -4.63,
  stone = 0xbdb6a9,
  cap = 0xd8d1c3,
  shade = 0x968c7f,
  steel = 0x605c57

function parapet(x, z, w, d) {
  wall(x, balconyLevel + 0.473, z, w, 0.96, d, stone, 'aggregate')
  box(x, balconyLevel + 0.917, z, w + 0.04, 0.108, d + 0.04, cap, 'aggregate')
  box(x, balconyLevel + 0.84, z, w + 0.018, 0.033, d + 0.018, shade, 'plain')
}

// The stair flights bear on the Rotunda. Leave room for the toes to
// project over the next riser.
function plinth(x, z, w, d, y) {
  const height = y - base + 0.1
  slab(x, y, z, w, d, 0xc6bfb4, 'stepStone', height)
  if (height > 0.42) block(x, y - (height + 0.42) / 2, z, w, height - 0.42, d)
}

function handrail(a, b) {
  const [x, y, z] = a
  const dx = b[0] - x,
    dy = b[1] - y,
    dz = b[2] - z
  const n = Math.ceil(Math.hypot(dx, dz) / 1.21)
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      u = x + t * dx,
      h = y + t * dy,
      v = z + t * dz
    beam([u, h - 1.13, v], [u, h, v], 0.03, steel)
  }
  beam(a, b, 0.036, steel)
  railBarrier(a, b, 0.072)
}

function stairs(side) {
  const z = (v) => axis + v * side
  const x = -249.67,
    turn = 8.38,
    rise = 1.04
  plinth(x, z(turn), 3.16, 2.34, landing)
  const lower = 2.406 / 8
  for (let i = 0; i < 8; i++) {
    const u = -253.656 + (i + 0.5) * lower
    const y = base + ((landing - base) * (i + 1)) / 8
    plinth(u, z(turn), lower, 2.34, y)
    box(u - lower / 2, y - 0.04, z(turn), 0.009, 0.044, 2.32, steel)
  }
  const upper = 3.21 / 11
  for (let i = 0; i < 11; i++) {
    const v = 9.55 + (i + 0.5) * upper
    const y = landing + ((balconyLevel - landing) * (i + 1)) / 11
    plinth(x, z(v), 3.16, upper, y)
    box(x, y - 0.04, z(v - upper / 2), 3.13, 0.044, 0.009, steel)
  }
  for (const s of [-1, 1]) {
    const u = x + 1.48 * s,
      v = z(turn + 1.076 * s)
    handrail([-253.656, base + rise, v], [-251.25, landing + rise, v])
    handrail([u, landing + rise, z(9.55)], [u, balconyLevel + rise, z(12.76)])
  }
  handrail([-251.25, landing + rise, z(7.304)], [-248.19, landing + rise, z(7.304)])
  handrail([-248.19, landing + rise, z(7.304)], [-248.19, landing + rise, z(9.55)])
  handrail([-251.25, landing + rise, z(9.456)], [-251.15, landing + rise, z(9.55)])
}

// A pair of automatic doors, shown open between the first two piers.
// The TC 3000 walk passes under the stair return towards the fountain.
function mallEntrance(z) {
  const x = -246.52
  for (const side of [-1, 1]) {
    const h = z + side * 1.332
    wall(x, base + 1.153, h, 0.092, 2.306, 0.594, 0x91acba, 'clearRail')
    for (const v of [-0.288, 0.288])
      box(x, base + 1.153, h + v, 0.103, 2.306, 0.043, steel, 'plain')
    for (const y of [0.084, 1.071, 2.298])
      box(x, base + y, h, 0.106, y === 0.084 ? 0.168 : 0.062, 0.588, steel, 'plain')
  }
  wall(x, base + 2.595, z, 0.329, 0.694, 3.29, 0x3d4141, 'plain')
  box(x, base + 2.329, z, 0.355, 0.06, 3.27, 0xb72835, 'plain')
  sign('Convocation Mall   ↑', x - 0.171, base + 2.607, z + 0.211, 2.617, 0.433, -PI / 2, '#33373a')
  sign('↑↓   TC elevator   ↑', x + 0.171, base + 2.607, z, 3.21, 0.433, PI / 2, '#33373a')
}

function gallerySection({ start, end, centre, width, offset }, previous) {
  const mid = (start + end) / 2,
    length = end - start
  slab(mid, balconyLevel, centre, length, width, 0xbdb9b2, 'deckTile', 0.389, { secondary: true })
  box(mid, balconyLevel - 0.39, centre, length, 0.026, width - 0.026, 0xb4ada4, 'soffit')
  for (const side of [-1, 1]) {
    const z = centre + side * offset
    box(mid, balconyLevel - 0.151, z, length, 0.519, 0.278, stone, 'aggregate')
    box(mid, balconyLevel - 0.297, z, length, 0.043, 0.305, shade, 'aggregate')
    parapet(mid, z, length, 0.22)
    // Turn the parapet back to the adjoining wall at each setback.
    if (previous) {
      const join = previous.centre + side * previous.offset
      parapet(start, (z + join) / 2, 0.22, Math.abs(z - join) + 0.22)
    }
  }
}

export function mallBalcony() {
  for (const { side, west, sections } of mallWalks) {
    const { centre: z, offset, width } = sections[0]
    const inner = z - offset * side,
      outer = z + offset * side
    stairs(side)
    if (side > 0) {
      plinth(-249.65, z - 1.52, 4.3, 1.06, balconyLevel)
      slab(-249.65, balconyLevel, z + 0.53, 4.3, 3.04, 0xbdb9b2, 'deckTile', 0.389, { secondary: true })
      box(-249.65, balconyLevel - 0.39, z + 0.53, 4.3, 0.026, 3.04, 0xb4ada4, 'soffit')
      box(-249.65, -4.84, z - 0.975, 4.25, 0.104, 0.045, 0xaa212f, 'plain')
      wall(-251.56, -4.573, outer - 0.18, 0.404, 2.953, 0.562, stone, 'aggregate')
      mallEntrance(z)
    } else plinth((-251.8 + west) / 2, z, west + 251.8, 4.1, balconyLevel)
    for (const [index, section] of sections.entries()) gallerySection(section, sections[index - 1])
    // Both sides of the exposed end have the same closely spaced piers.
    for (let i = 0; i < 4; i++) {
      const x = -246.52 + i * 6.72
      for (const v of [inner + side * 0.177, outer - side * 0.177]) {
        wall(x, -4.573, v, 0.404, 2.953, 0.562, stone, 'aggregate')
        box(x, -3.232, v, 0.638, 0.304, 0.712, 0xaca18e, 'aggregate')
        box(x, -5.918, v, 0.46, 0.168, 0.618, shade, 'aggregate')
      }
      box(x + 2.33, -3.112, z, 1.631, 0.06, 0.244, steel)
      box(x + 2.33, -3.148, z, 1.462, 0.032, 0.173, 0xffecd0, 'lit')
    }
    parapet(-251.69, z, 0.22, width)
    parapet(-251.475, inner, 0.65, 0.22)
    parapet(-247.845, inner, 0.69, 0.22)
    parapet(-249.65, outer, 4.3, 0.22)
    if (side < 0) {
      const last = sections.at(-1)
      parapet(last.end - 0.111, last.centre, 0.222, last.width)
    }
  }
}
