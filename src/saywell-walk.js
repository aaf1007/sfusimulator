// The outdoor path beside the glazed AQ–Saywell link passes over
// the 9000 entrance at the west end and beside the clinic at the east.
import { PI, beam, box, cyl, handrail, incline, sign, slab, stair, wall } from './kit.js'
import { floor, slopedBlock, terrain } from './space.js'
import { entry } from './mall.js'
import { hedge } from './garden.js'

const concrete = 0xbab7ad,
  pale = 0xd3d0c5,
  steel = 0x858c8a,
  dark = 0x3d4a4b
const west = 2.13,
  court = -2.851,
  garden = -0.886,
  east = 3.124

// The top rail, glass and shoe share the same slope as the walk.
function glazing(left, right, z, y, end = y) {
  const width = right - left,
    slope = Math.atan2(end - y, width),
    span = Math.hypot(width, end - y)
  const x = (left + right) / 2,
    h = (y + end) / 2
  const bays = Math.ceil(width / 1.51)
  box(x, h + 0.072, z, span, 0.144, 0.151, steel, 'plain', 0, 0, slope)
  box(x, h + 0.577, z, span, 0.972, 0.029, 0x96bcb9, 'clearRail', 0, 0, slope)
  box(x, h + 1.073, z, span, 0.045, 0.052, dark, 'plain', 0, 0, slope)
  beam([left, y + 0.971, z - 0.085], [right, end + 0.971, z - 0.085], 0.032, steel)
  for (let i = 0; i <= bays; i++) {
    const u = left + (i * width) / bays,
      v = y + (i * (end - y)) / bays
    box(u, v + 0.584, z, 0.023, 0.984, 0.052, steel, 'trim')
    box(u, v + 0.954, z - 0.05, 0.045, 0.056, 0.115, dark, 'trim')
  }
  slopedBlock([left, y + 0.516, z], [right, end + 0.516, z], 0.16, 1.16)
}

function upperWalk() {
  // Join the AQ paving without filling the light well underneath.
  incline(72.305, 124.04, -66.974, 2.08, west, 2.39, pale)
  glazing(72.24, 124.129, -65.868, 2.08, west)
  wall(72.59, 2.528, -68.08, 1.17, 1.084, 0.18, concrete, 'aggregate')
  wall(124.138, 2.593, -64.493, 0.186, 1.197, 2.947, concrete, 'aggregate')
  // At the Saywell entrance the walk widens into the plaza that leads
  // across to Strand Hall. The rail resumes where the stairs open up.
  slab(136.475, west, -65.573, 24.922, 5.182, concrete, 'tile', 0.54)
  glazing(124.14, 131.82, -63.095, west)
  // Carry the corner of the plaza out to the lawn. The terrain grid
  // starts descending into the sunken garden before the retaining wall.
  slab(146.417, west, -61.483, 5.054, 3.004, concrete, 'tile', 0.484)
  wall(148.825, 0.436, -62.293, 0.323, 5.526, 1.567, concrete, 'aggregate')
  wall(146.394, 0.169, -61.495, 4.962, 3.572, 3.09, concrete, 'aggregate')
  slab(154.458, west, -67.016, 11.12, 2.296, pale, 'tile', 0.382)
  incline(160, 186.46, -67.016, west, east, 2.296, pale)
  glazing(148.912, 160, -65.94, west)
  glazing(160, 186.46, -65.94, west, east)
  slab(189.596, east, -64.836, 6.278, 6.656, concrete, 'tile', 0.449)
  slab(197.66, east, -63.274, 9.85, 0.585, concrete, 'tile', 0.449)
}

function westDoor() {
  // SFU door 91 and entrance 149 are the same single leaf, surveyed
  // in two layers. The interior corridor uses the floor plan's frame.
  slab(75.456, court, -67.353, 6.623, 1.673, 0xb2ab9d, 'tile', 0.353)
  wall(75.446, -0.608, -68.103, 6.659, 4.755, 0.147, 0x34494e, 'glass')
  wall(72.222, -0.65, -67.395, 0.265, 4.748, 1.64, concrete, 'aggregate')
  wall(78.61, -0.65, -67.279, 0.246, 4.748, 1.744, concrete, 'aggregate')
  for (const x of [72.45, 73.61, 74.925, 76.112, 77.412, 78.477])
    box(x, -0.563, -67.986, 0.071, 4.637, 0.169, steel, 'plain')
  for (const y of [-2.657, -0.508, 0.29, 1.698])
    box(75.454, y, -67.985, 6.217, 0.084, 0.172, steel, 'plain')
  const door = entry('SWH-100', 'SWH  /  9000', 75.52, court, -67.93, 0, 'single')
  door.landing = [74.651, -69.52, 0]
  door.guideName = 'Saywell west'
  door.foyer = { x: 74.65, z: -67.66, label: 'West court' }
  door.subtitle = 'Strand Hall court · Saywell Hall'
  box(74.427, court + 1.003, -67.866, 0.155, 0.229, 0.082, steel, 'plain')
  cyl(74.427, court + 1.003, -67.812, 0.068, 0.068, 0.034, 0x24669e, 'plain', 14, 0, PI / 2)
  // Keep feet at service level below the overhang. Terrain rises
  // gently east from the court towards the asphalt service lane.
  floor(108.29, -66.97, 32.76, 2.609, -3.61)
  incline(83.91, 96.14, -53.206, court, -2.272, 3.09, concrete)
}

// A stair at the east end leads down to the Clinical Psychology Centre.
// Its waiting room isn't in the public floor plans. Keep the marker
// on the landing in front of the glass.
function clinicSteps() {
  const low = 178.18,
    high = 186.46,
    mid = (high + low) / 2,
    z = -64.842
  slab(163.52, garden, -65.93, 29.364, 4.6, concrete, 'tile', 0.295)
  wall(148.912, 0.464, z, 0.224, 3.594, 2.554, concrete, 'aggregate')
  wall(148.912, 2.675, -64.463, 0.224, 1.113, 3.084, pale, 'aggregate')
  for (const x of [152.4, 159.67, 166.94, 174.21, 178.18]) {
    const top = west + Math.max(0, (x - 160) / (high - 160)) * (east - west) - 0.223
    wall(x, (top + garden) / 2, -66.078, 0.284, top - garden, 0.319, concrete, 'aggregate')
  }
  stair(mid, z, garden, east, high - low, 2.184, 'x', 24, concrete)
  for (const side of [-1, 1]) {
    const edge = z + side * 1.106
    const angle = Math.atan2(east - garden, high - low)
    const length = Math.hypot(high - low, east - garden)
    box(mid, (garden + east) / 2 + 0.401, edge, length, 1.024, 0.242, pale, 'aggregate', 0, 0, angle)
    slopedBlock([low, garden + 0.481, edge], [high, east + 0.481, edge], 0.25, 1.202)
    const railZ = edge - side * 0.193
    handrail([low, garden + 1.06, railZ], [high, east + 1.06, railZ], 0.035, steel)
    for (let j = 0; j <= 5; j++) {
      const x = low + (j * (high - low)) / 5
      const y = garden + (j * (east - garden)) / 5
      beam([x, y + 0.83, edge], [x, y + 1.06, railZ], 0.023, steel)
    }
  }
  // Stepped concrete planters separate the stair from the trees.
  wall(164.769, -0.241, -63.721, 31.604, 2.098, 0.252, concrete, 'aggregate')
  box(164.769, 0.836, -63.721, 31.685, 0.078, 0.321, pale, 'stone')
  wall(165.435, -0.365, -62.799, 32.92, 1.89, 1.68, 0x51463a, 'stone')
  hedge(165.435, -62.953, 32.731, 1.165, 0.687, 0.518, 0x647736)
  // Return the planter to the stair cheek at the upper landing. A
  // short open corner here lets walkers drop into the planting bed.
  wall(167.488, 0.864, -61.688, 37.702, 4.801, 0.37, concrete, 'aggregate')
  box(167.488, 3.274, -61.688, 37.737, 0.122, 0.418, pale, 'stone')
  wall(186.468, 1.64, -62.774, 0.342, 4.903, 2.231, concrete, 'aggregate')
  box(186.468, 4.106, -62.774, 0.393, 0.105, 2.28, pale, 'stone')
  for (let i = 0; i < 3; i++) {
    const x = 182.544 + i * 1.451,
      y = 1.326 + i * 0.741
    wall(x, y - 1.31, -62.795, 1.454, 2.62, 1.723, concrete, 'aggregate')
    hedge(x - i * 0.038, -62.919, 1.379, 1.246, 0.681, y, 0x647736)
  }
  // The lawn behind the wall reaches its back face at full height.
  // Follow the terrain vertices so the mulch bed meets the grass.
  for (let x = 148; x < 188; x += 4) {
    const a = Math.max(x, 148.79),
      b = Math.min(x + 4, 186.46)
    incline(a, b, -60.772, terrain(a, -60) + 0.025, terrain(b, -60) + 0.025, 1.577, 0x695743)
  }
  // Face the stair sign towards Blusson and the room number towards the landing.
  cyl(186.283, east + 1.341, -65.904, 0.043, 0.043, 1.04, steel)
  box(186.285, east + 1.852, -65.904, 0.085, 0.969, 1.11, pale, 'plain')
  sign('Clinical Psychology', 186.34, east + 2.08, -65.904, 1.067, 0.232, PI / 2, '#e9e8df', '#283643')
  sign('Centre', 186.34, east + 1.876, -65.904, 0.93, 0.223, PI / 2, '#e9e8df', '#283643')
  sign('↙', 186.34, east + 1.584, -65.904, 0.339, 0.339, PI / 2, '#e9e8df', '#b10f29')
  const door = 176.79
  wall(door, garden + 1.33, -67.529, 2.122, 2.671, 0.182, dark, 'plain')
  for (const side of [-1, 1]) {
    box(door + side * 0.501, garden + 1.13, -67.425, 0.915, 2.115, 0.07, 0x395967, 'glass')
    box(door + side * 0.112, garden + 1.09, -67.35, 0.037, 0.583, 0.095, pale, 'plain')
  }
  sign('SWH 9044', door, garden + 2.423, -67.409, 1.623, 0.328, 0, '#26313a', '#eeeee7')
}

export function saywellWalk() {
  upperWalk()
  westDoor()
  clinicSteps()
}
