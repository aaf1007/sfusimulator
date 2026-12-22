import { PI, box, sign, slab, wall } from './kit.js'
import { fixture } from './lamps.js'
import { parkadeBay } from './underpasses.js'
import { transportLift } from './transport-lift.js'
import { parked } from './vehicles.js'

const level = transportLift.stops[1].y
const concrete = 0xb4ac9e,
  red = 0xb62836,
  frame = 0x353a3e,
  paint = 0xf0e8c8,
  blue = 0x296691

function payStation(x, z) {
  wall(x, level + 1.025, z, 0.809, 2.05, 0.48, frame, 'plain')
  box(x, level + 1.641, z + 0.245, 0.764, 0.753, 0.032, 0xa4a8ab, 'plain')
  box(x, level + 1.515, z + 0.27, 0.48, 0.312, 0.027, 0x213944, 'plain')
  sign('P', x, level + 1.516, z + 0.289, 0.256, 0.244, 0, '#213944', '#b3dcf5')
  box(x - 0.139, level + 1.183, z + 0.278, 0.205, 0.136, 0.107, 0x848a8f, 'plain')
  box(x - 0.139, level + 1.19, z + 0.333, 0.159, 0.019, 0.012, 0x12161c, 'plain')
  for (let i = 0; i < 12; i++)
    box(
      x + 0.069 + (i % 3) * 0.064,
      level + 1.271 - Math.floor(i / 3) * 0.052,
      z + 0.272,
      0.053,
      0.041,
      0.064,
      i === 11 ? 0x2da578 : 0xb9bec3,
      'plain',
    )
  box(x, level + 0.963, z + 0.271, 0.434, 0.063, 0.096, 0x161818, 'plain')
  sign('Pay parking', x, level + 1.891, z + 0.266, 0.763, 0.184, 0, '#22578b')
}

// Spaces 337 and 338 flank a striped aisle by the south entrance.
// Keep the aisle and the walk along the noses of the cars unobstructed.
function visitorSpaces() {
  for (const [x, number] of [
    [-197.52, '337'],
    [-193.04, '338'],
  ]) {
    box(x, level + 0.008, 11.26, 2.89, 0.014, 5.14, blue, 'plain')
    box(x, level + 1.475, 8.684, 1.086, 0.815, 0.09, frame, 'plain')
    sign('♿  ' + number, x, level + 1.49, 8.738, 1.021, 0.756, 0, '#235f98')
    for (const side of [-1, 1])
      box(x + side * 1.472, level + 0.012, 11.27, 0.079, 0.018, 5.226, paint, 'plain')
    box(x, level + 0.012, 13.847, 2.945, 0.02, 0.079, paint, 'plain')
  }
  for (let j = 0; j < 9; j++)
    box(-195.28, level + 0.014, 9.125 + 0.526 * j, 1.545, 0.018, 0.107, paint, 'plain', -0.436)
  for (let i = 0; i < 6; i++)
    box(-195.28, level + 0.012, 14.175 + i * 0.493, 1.495, 0.021, 0.243, paint, 'plain')
}

// Only the pedestrian connection between the TC gallery and MBC is
// modelled. The vehicle entrance on Gaglardi Way is one storey below.
export function centralParkade(entry) {
  const { west, east, north, south } = parkadeBay
  slab((west + east) / 2, level, (north + south) / 2, east - west, south - north, 0x726e68, 'plaza')
  box((west + east) / 2, level + 0.006, 15.93, east - west, 0.009, 3.812, 0xb8b1a6, 'plaza')
  box((west + east) / 2, level + 0.013, 14.007, east - west, 0.015, 0.12, 0xe8b22d, 'plain')
  for (const [i, colour] of [0xa9b2bf, 0x263746, 0x963e33, 0xd8d5c9, 0x475157].entries()) {
    const x = -211.642 + 2.789 * i
    parked(x, level, 11.012, 0, colour, i % 2)
    box(x - 1.392, level + 0.01, 11.26, 0.099, 0.018, 5.14, paint, 'plain')
  }
  visitorSpaces()
  payStation(-189.91, north + 0.24)
  for (const x of [-213.82, -219.19]) {
    wall(x, level + 1.694, 13.067, 0.736, 3.447, 0.799, concrete)
    box(x, level + 1.713, 13.067, 0.749, 0.448, 0.835, red, 'plain')
  }
  // The pavers of Convocation Mall end 3.12 m above this floor.
  // Finish the exposed underside and mount the strips below it.
  const soffit = level + 3.07
  box(
    (west + east) / 2,
    soffit + 0.03,
    (north + south) / 2,
    east - west,
    0.06,
    south - north,
    concrete,
    'soffit',
  )
  for (const z of [10.77, 15.745]) {
    box((west + east) / 2, soffit - 0.024, z, east - west, 0.05, 0.075, frame, 'plain')
    for (const x of [-211.75, -206.17, -200.59, -195.01, -189.43]) {
      box(x, soffit - 0.064, z, 0.431, 0.136, 2.047, frame, 'plain')
      box(x, soffit - 0.144, z, 0.356, 0.036, 1.94, 0xffefda, 'lit')
      fixture(x, soffit - 0.17, z, 2, 0.64, false)
    }
  }
  for (const z of [north + 0.016, south - 0.016]) {
    box((west + east) / 2, level + 0.296, z, east - west, 0.608, 0.04, 0x716d65, 'plain')
    box((west + east) / 2, level + 0.653, z, east - west, 0.092, 0.043, red, 'plain')
  }
  for (const x of [-209.26, -203.68, -198.1]) {
    box(x, level + 1.534, south - 0.027, 0.235, 3.071, 0.069, concrete, 'aggregate')
    box(x, level + 0.38, south - 0.069, 0.242, 0.758, 0.053, frame, 'plain')
  }
  sign('Central Parkade', -206.47, level + 1.85, south - 0.048, 3.24, 0.535, PI, '#a51c31')
  sign('↑↓   TC elevator   →', -206.47, level + 1.379, south - 0.048, 3.24, 0.393, PI, '#343536')
  // Hang directions just below the soffit, clear of the corner column.
  // At the Bookstore the sign at the far end of the aisle is 20 m away.
  const centre = level + 2.716
  for (const [x, text] of [
    [west + 0.84, 'Central Parkade'],
    [-197.8, 'MBC 2000   ↑'],
  ]) {
    for (const side of [-1, 1])
      box(x, level + 3.007, 15.61 + side * 1.096, 0.046, 0.165, 0.041, frame, 'plain')
    wall(x, centre, 15.61, 0.161, 0.517, 2.98, frame, 'plain')
    sign(text, x - 0.089, centre, 15.61, 2.91, 0.464, -PI / 2, '#a51c31')
    sign('↑↓   TC elevator   ↑', x + 0.089, centre, 15.61, 2.91, 0.464, PI / 2, '#343536')
  }
  sign('MBC   →', east - 0.018, level + 1.929, 15.34, 2.49, 0.579, -PI / 2, '#343536')
  const door = entry('MBC-02', 'Maggie Benston Centre   /   2000', -192.74, level, 17.96, PI, 2)
  door.guideName = 'MBC 2000'
  door.foyer = { x: -193.89, z: 20.44, label: 'Central Parkade' }
  door.subtitle = 'Central Parkade · Bookstore'
  door.landing = [-194.16, 21.63, PI]
}
