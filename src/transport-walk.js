import { PI, box, wall, slab, sign } from './kit.js'
import { floor } from './space.js'
import { elevatorFront } from './elevators.js'
import { transportLift } from './transport-lift.js'
import { parked } from './vehicles.js'

const middle = transportLift.stops[1].y
const concrete = 0xb8af9e,
  stone = 0xcec4ae,
  frame = 0x393e41,
  red = 0xb62836

// The same car opens onto the sidewalk, the south corridor and the
// walkway beside the Rotunda. Recess the upper stop into the curtain wall.
function islandLift() {
  const { x, z, stops } = transportLift
  const [street, , upper] = stops
  // Match the recessed street pad to the sidewalk behind the posts.
  floor(-266.36, 14.27, 4.24, 8.13, street.y)
  box(-266.35, street.y - 0.054, 14.31, 4.19, 0.124, 8.21, concrete, 'plaza')
  wall(-265.35, -11.587, 10.014, 1.64, 3.97, 0.551, concrete)
  wall(-267.15, -4.041, 11.63, 2.04, 3.96, 2.96, concrete)
  wall(-264.537, -4.041, 10.06, 3.454, 3.96, 0.321, concrete)
  wall(-264.554, -7.982, 10.074, 3.491, 2.843, 0.339, concrete)
  wall(-262.94, -7.982, 12.243, 0.248, 2.843, 4.26, concrete)
  wall(-266.28, -7.982, 13.54, 0.3, 2.843, 1.72, concrete)
  slab(-264.49, middle, 12.177, 3.76, 4.145, 0xc2bbae, 'tile', 0.278)
  for (const { y, number } of stops) {
    function part(u, h, v, w, height, d, colour, material, offset, solid) {
      const build = solid ? wall : box
      build(x + v, y + h, z - u, d, height, w, colour, material || 'plain')
    }
    function label(text, u, h, v, w, height, bg, fg) {
      sign(text, x + v, y + h, z - u, w, height, PI / 2, bg, fg)
    }
    elevatorFront({ part, label, number })
    const depth = y === street.y ? 1.18 : 1.792
    const centre = x + 0.288 + depth / 2
    box(centre, y + 0.01, z, depth, 0.021, 1.96, 0x5f5d58, 'plain')
    box(centre, y + 0.024, z, depth - 0.12, 0.008, 1.861, 0x39404a, 'plain')
  }
  for (const y of [middle, upper.y]) {
    const h = y === middle ? 2.654 : 3.447
    box(-264.533, y + h, z, 0.477, 0.064, 1.682, 0xffedce, 'lit')
    hanging(-264.512, y, 14.252, y === middle ? '← Parkade   West Mall →' : '← Mall   Rotunda →')
  }
  sign('Elevator   →', -267.3, street.y + 1.641, 12.815, 2.11, 0.405, 0, '#363b3e')
  sign('↑↓', -264.26, street.y + 2.521, 16.963, 0.631, 0.508, 0, '#b12436')
}

function hanging(x, y, z, exits) {
  const height = y === middle ? 0.066 : 1.066
  for (const side of [-0.81, 0.81]) {
    box(x + side, y + 2.68 + height / 2, z, 0.045, height, 0.043, frame, 'plain')
  }
  wall(x, y + 2.443, z, 2.376, 0.481, 0.113, frame, 'plain')
  sign('↑↓   TC Elevator', x, y + 2.447, z + 0.063, 2.337, 0.43, 0, '#282e32')
  sign(exits, x, y + 2.447, z - 0.063, 2.337, 0.43, PI, '#282e32')
  box(x, y + 2.197, z, 2.379, 0.054, 0.122, red, 'plain')
}

// At the road bridges the south parapet carries the clearance boards
// outside. Shallow mullions leave views to the street between the fins.
function southWindows() {
  const x = -285.15
  wall(x, middle + 0.394, 17.359, 86.74, 0.929, 0.493, concrete)
  box(x, middle + 0.874, 17.343, 86.74, 0.092, 0.571, stone)
  wall(x, middle + 1.612, 17.426, 86.74, 1.421, 0.051, 0xa2bdc5, 'clearRail')
  for (let i = 0; i <= 44; i++) {
    const u = -325.832 + i * 1.855
    box(u, middle + 1.621, 17.383, 0.135, 1.451, 0.176, frame, 'plain')
    if (i % 3 === 0) box(u, middle + 1.49, 17.319, 0.341, 2.994, 0.403, concrete)
  }
  box(x, middle + 1.12, 17.292, 86.74, 0.051, 0.113, frame, 'plain')
}

// The mapped Central Parkade path ends under Convocation Mall, well
// south of the car ramp. The public walk stops at the parking screen.
function parkadeLanding() {
  const x = -212.57
  slab(-208.84, middle, 12.97, 9, 8.912, 0x6f6d69, 'plaza')
  for (const [z, colour, kind] of [
    [10.51, 0xa9b2bf, 1],
    [13.24, 0x263746, 0],
    [15.93, 0x963e33, 0],
  ]) {
    parked(-207.45, middle, z, -PI / 2, colour, kind)
    box(-207.46, middle + 0.01, z - 1.306, 5.56, 0.02, 0.097, 0xeee3bd, 'plain')
  }
  box(-210.8, middle + 3.28, 13.05, 0.473, 0.178, 8.05, 0xffefda, 'lit')
  for (const u of [-213.82, -219.19]) {
    wall(u, middle + 1.694, 13.067, 0.736, 3.447, 0.799, concrete)
    box(u, middle + 1.713, 13.067, 0.749, 0.448, 0.835, red, 'plain')
  }
  wall(x, middle + 1.85, 15.115, 0.154, 3.732, 4.733, 0xa4b4b7, 'clearRail')
  for (let i = -4; i <= 4; i++) {
    box(x - 0.076, middle + 1.714, 15.115 + i * 0.516, 0.102, 3.509, 0.044, frame, 'plain')
  }
  for (const h of [0.162, 1.021, 2.34, 2.921])
    box(x - 0.106, middle + h, 15.113, 0.138, 0.095, 4.734, frame, 'plain')
  sign('Central Parkade', x - 0.187, middle + 2.444, 15.633, 2.761, 0.505, -PI / 2, '#a51c31')
}

export function transportWalk() {
  const start = -326.47,
    end = -212.54
  slab((start + end) / 2, middle, 15.837, end - start, 3.635, 0xc0b9ae, 'tile', 0.273)
  wall(-296.3, middle + 1.303, 14.183, 60.34, 2.797, 0.366, concrete)
  wall(-253.42, middle + 1.303, 14.183, 19.231, 2.797, 0.366, concrete)
  // The sheltered stretch under the mall is narrower than the parking bay.
  wall(-228.25, middle + 1.442, 13.893, 31.51, 3.11, 0.384, concrete)
  for (const [a, b] of [
    [start, -266.13],
    [-262.99, -244],
    [-244, -213.87],
  ]) {
    const z = a < -244 ? 14.378 : 14.102
    const x = (a + b) / 2
    box(x, middle + 0.009, z + 0.208, b - a, 0.02, 0.117, 0x975d47, 'plain')
    box(x, middle + 1.164, z, b - a, 0.117, 0.039, red, 'plain')
    box(x, middle + 1.047, z, b - a, 0.089, 0.04, frame, 'plain')
    const count = Math.round((b - a) / 4.55)
    for (let i = 0; i < count; i++) {
      const u = a + ((i + 0.5) * (b - a)) / count
      if (a >= -244) {
        // The soffit steps up at the mall stairs.
        const drop = u < -221.44 ? 0.09 : 1.047
        box(u, middle + 2.685 + drop / 2, 15.537, 0.781, drop, 0.09, frame, 'plain')
      }
      box(u, middle + 2.642, 15.537, 1.912, 0.112, 0.486, frame, 'plain')
      box(u, middle + 2.578, 15.537, 1.792, 0.029, 0.376, 0xffefd9, 'lit')
      box(u, middle + 1.334, z - 0.023, 0.123, 2.723, 0.143, stone)
    }
  }
  for (const x of [-317.84, -294.92, -270.01, -260.26, -235.14, -219.58]) {
    const west = x < -266
    const eastbound = west ? 'TC elevator   ↑' : 'Central Parkade   ↑'
    const westbound = west ? 'West Mall   ↑' : 'TC elevator   ↑'
    const drop = x < -221.44 ? 0.148 : 1.146
    for (const offset of [-0.782, 0.782]) {
      box(x, middle + 2.61 + drop / 2, 15.645 + offset, 0.053, drop, 0.044, frame, 'plain')
    }
    wall(x, middle + 2.412, 15.645, 0.13, 0.411, 2.211, frame, 'plain')
    sign(eastbound, x - 0.071, middle + 2.412, 15.645, 2.151, 0.366, -PI / 2, '#333733')
    sign(westbound, x + 0.071, middle + 2.412, 15.645, 2.151, 0.366, PI / 2, '#333733')
  }
  southWindows()
  islandLift()
  parkadeLanding()
}
