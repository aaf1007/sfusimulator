// West stair, looking uphill from Freedom Square. X is the long axis of
// the mall. The bearings of the landing strips come from the orthophoto.
import { PI, box, wall, slab, stair, sign, seedFor, spot, beam, handrail } from './kit.js'
import { block, floor, outdoorRadius } from './space.js'
import {
  balconyLevel,
  galleryCentre,
  galleryEnd,
  galleryRail,
  galleryStart,
  galleryWidth,
} from './underpasses.js'
import { deciduous } from './garden.js'
import { planter } from './mall-court.js'

const axis = -0.553,
  stone = 0xbbb6ac,
  edge = 0xd2cdc3,
  trim = 0x88857f,
  bed = 0xb7ada1
const first = -4.864,
  terrace = -2.762,
  middle = -0.615,
  gallery = 2.08,
  balcony = 0.809,
  stairOffset = 17.587,
  stairDepth = 4.838,
  stairEnd = -72.904
function cover(x1, x2, z1, z2, h, c = 0xcfcac1, m = 'deckTile', thick = 0.346) {
  slab((x1 + x2) / 2, h, (z1 + z2) / 2, x2 - x1, z2 - z1, c, m, thick)
}
function run(a, b, y1, y2, n, radius, returns = 0) {
  const width = radius * 2,
    step = (b - a) / n,
    rise = (y2 - y1) / n
  const spacing = width / Math.round(width / 2.7)
  for (let j = 0; j < n; j++) {
    const x = a + (j + 0.5) * step,
      h = y1 + (j + 1) * rise
    // Extend each tread up to its matching return. Filling this triangle
    // with the bottom landing creates a cliff along the diagonal.
    const span = returns ? width + 2 * (n - j - 1) * step : width
    slab(x, h, axis, step + 0.0015, span, 0xc9c2b8, 'stepStone', 0.372)
    box(x - step / 2, h - 0.043, axis, 0.016, 0.029, span, 0x8c857d, 'plain')
    box(x - step / 2 + 0.026, h + 0.002, axis, 0.049, 0.007, span, edge, 'aggregate')
    for (let v = spacing; v < width - 0.04; v += spacing) {
      box(x, h + 0.003, axis - radius + v, step, 0.009, 0.018, trim, 'plain')
      box(x - step * 0.5 - 0.005, h - rise * 0.56, axis - radius + v, 0.013, rise, 0.018, trim, 'plain')
    }
    if (!returns) continue
    // At each edge the same treads turn a corner up to a square planter.
    for (let s of [-1, 1]) {
      const z = axis + s * (radius + (n - j - 0.5) * step),
        end = returns
      const w = end - (x - step * 0.5)
      slab(end - w * 0.5, h, z, w, 0.001 + step, 0xc9c2b8, 'stepStone', 0.383)
      box(end - w * 0.5, h - 0.042, z + s * step * 0.5, w, 0.036, 0.016, 0x827e75, 'plain')
    }
  }
}
function grate(x, y, radius) {
  box(x, y + 0.004, axis, 0.177, 0.019, radius * 2, trim, 'plain')
  for (let j = -2; j <= 2; j++)
    box(x + j * 0.031, y + 0.017, axis, 0.018, 0.009, radius * 2, 0x3d403c, 'plain')
}
function parapet(x, z, w, d, y, h) {
  wall(x, y + h * 0.5, z, w, h, d, bed, 'aggregate')
  box(x, y + h - 0.042, z, w + 0.047, 0.099, d + 0.058, edge, 'aggregate')
  box(x, y + h - 0.127, z, w + 0.022, 0.023, d + 0.03, trim, 'plain')
}
// The SFU route from Halpern ends at the 2000 corridor under the
// landing. The open walk above continues to Brown Hall's upper terrace.
function northLanding(entry) {
  const z = -69.395
  cover(-76.5, -70.39, -71.6, -67.19, -6, stone, 'walkStone')
  wall(-73.45, -5.72, -71.589, 6.06, 12.9, 0.341, bed, 'aggregate')
  wall(-69.553, -5.72, z, 2.109, 12.9, 4.568, 0x374e50, 'glass')
  wall(-73.504, -1.914, z, 5.772, 0.328, 4.19, 0xc0bfb5, 'soffit')
  box(-76.346, -0.812, z, 0.192, 2.868, 4.319, bed, 'aggregate')
  box(-76.404, -2.19, z, 0.215, 0.118, 4.372, trim, 'plain')
  for (const side of [-1, 1]) {
    const jamb = z + side * 2.008
    box(-73.492, -4.196, jamb, 5.753, 3.642, 0.147, 0xb9b4ab, 'aggregate')
    box(-73.491, -5.838, jamb, 5.774, 0.332, 0.171, trim, 'aggregate')
    box(-73.501, -2.203, z + side * 1.215, 4.328, 0.069, 0.169, 0xffefce, 'lit')
  }
  const door = entry('AQ-02', 'AQ  /  2000', -70.752, -6, z, -PI / 2, 1)
  door.landing = [-69.23, -68.72, -PI / 2]
  door.guideName = 'AQ Halpern'
  door.foyer = { x: -70.61, z: -68.61, label: 'Halpern', width: 1.01 }
  door.subtitle = 'Halpern Centre path · AQ 2000'

  cover(-76.385, -70.357, -73.456, -68.514, balcony, 0xbbb7b0, 'walkStone', 0.467)
  stair(-69.35, -70.519, balcony, gallery, 2.015, 4.012, 'x', 7, stone, 'stepStone')
  cover(-68.394, -67.864, -72.525, -68.514, gallery, 0xbbb7b0, 'walkStone')
  parapet(-76.32, -70.981, 0.24, 4.954, balcony, 1.035)
  parapet(-75.858, -73.331, 0.69, 0.241, balcony, 1.035)
  parapet(-72.519, -73.331, 0.858, 0.241, balcony, 1.035)
  parapet(-72.192, -72.884, 0.217, 0.739, balcony, 1.035)
  parapet(-70.016, -72.425, 4.478, 0.25, balcony, gallery - balcony + 1.035)
  parapet(-67.979, -70.201, 0.444, 4.388, gallery, 1.035)
}

function sideGallery(s, entry) {
  const z = galleryCentre(s)
  // Recess the 2000-level doors under the two side walks. Only the
  // exposed upper terrace and the lower approach use the same plan.
  cover(-95, -89.031, axis + s * 13.83 - 2.981, axis + s * 13.83 + 2.981, -6)
  const portal = axis + s * 13.488
  wall(-88.861, -4.669, axis + s * 14.684, 0.34, 3.536, 7.451, 0x475159, 'glass')
  entry('AQ-02', 'AQ   /   2000', -89.122, -6, portal, -PI / 2, 1)
  const start = galleryStart,
    end = galleryEnd,
    len = end - start
  // Walkers use the whole slab. Keep only the clear strip between the
  // parapets on the upper grid, so the narrow path under the north rail
  // still reaches the two western openings beside the Library.
  const mid = (start + end) / 2
  slab(mid, balconyLevel, z, len, galleryWidth, 0xbdb9b2, 'deckTile', 0.464, { secondary: true })
  const halfRail = 0.125
  floor(mid, z, len, 2 * (galleryRail - halfRail - outdoorRadius), balconyLevel)
  box((start + end) * 0.5, -3.069, z, len, 0.178, galleryWidth - 0.033, 0xded8cd, 'soffit')
  for (const q of [z - galleryRail, z + galleryRail]) {
    box((start + end) * 0.5, -2.899, q, len, 0.658, 0.294, stone, 'aggregate')
    box((start + end) * 0.5, -2.504, q, len, 0.131, 0.36, edge, 'aggregate')
    // Keep the cap above a full jump, including the motor's toe clearance.
    parapet(mid, q, len, 2 * halfRail, -2.63, 0.9)
  }
  for (let j = 0; j < 11; j++) {
    const x = start + ((j + 0.115) * len) / 10.85
    // The last support belongs on the outer edge to clear the AQ doors.
    const column = axis + s * (j === 10 ? 17.02 : 13.839)
    wall(x, -4.561, column, 0.494, 2.876, 1.212, 0xbab3a6, 'aggregate')
    box(x - 0.242, -4.532, column - s * 0.016, 0.048, 2.732, 1.093, 0xa39c92, 'aggregate')
    box(x, -3.38, column - s * 0.006, 0.613, 0.338, 1.477, 0xaba99f, 'aggregate')
    box(x, -5.945, column + s * 0.012, 0.58, 0.12, 1.24, trim, 'aggregate')
    if (j % 2 === 0) {
      box(x + 1.14, -3.189, z, 1.583, 0.084, 0.374, 0x62605d, 'plain')
      box(x + 1.14, -3.241, z, 1.447, 0.024, 0.172, 0xfff0d2, 'lit')
    }
    box(x, -2.219, z - s * (galleryRail + 0.134), 0.025, 0.701, 0.034, 0x958e81, 'plain')
  }
  // The north walk ends at the Library overlook. Its opposite number
  // continues west along the viewing balcony.
  if (s < 0) parapet(start + 0.11, z, 0.25, galleryWidth, -2.63, 0.9)
  // The raised walk beside the court is a storey lower than the
  // top of the return stairs. Seven risers take it up into the AQ.
  const wing = axis + s * 43.981
  // End the plinth at the south jamb of the Halpern approach.
  const cut = s < 0 ? 1.22 : 0
  wall(-72.367, -5.562, wing + cut / 2, 8.028, 12.184, 47.949 - cut, 0xb6ad9c, 'aggregate')
  slab(-73.371, balcony, wing, 6.028, 47.96, 0xbbb7b0, 'walkStone', 0.467)
  stair(-69.35, wing, balcony, gallery, 2.015, 47.959, 'x', 7, stone, 'stepStone')
  slab(-68.129, gallery, wing, 0.53, 47.96, 0xbbb7b0, 'walkStone', 0.346)
  for (let i = 0; i < 6; i++) {
    const inset = i === 5 ? cut : 0
    const z = axis + s * (24.013 + i * 7.99) + inset / 2
    box(-76.4, -3.359, z, 0.103, 7.848, 7.927 - inset, i % 2 ? 0xa99f91 : 0xb8ad9b, 'aggregate')
    box(-76.423, -2.992, z, 0.197, 0.278, 7.982 - inset, 0x948b7e, 'aggregate')
    box(-76.409, -2.833, z, 0.203, 0.033, 7.982 - inset, trim, 'plain')
  }
  for (let i = 0; i <= 6; i++) {
    const z = axis + s * (20.018 + i * 7.95) + (i === 6 ? cut : 0)
    wall(-76.547, -3.5, z, 0.519, 8.332, 0.41, bed, 'aggregate')
    if (s < 0 || i !== 6) wall(-76.543, 0.863, z, 0.601, 0.472, 0.594, bed, 'aggregate')
  }
  if (s < 0) {
    parapet(-76.32, wing, 0.24, 47.946, balcony, 1.035)
    northLanding(entry)
  } else {
    parapet(-76.32, 40.572, 0.24, 41.998, balcony, 1.035)
    parapet(-76.32, 67.024, 0.24, 0.798, balcony, 1.035)
    // Turn the wall back up the south end of the steps. Start the rise
    // on the landing so a diagonal jump from the gallery stays inside.
    let left = -76.2
    for (const [right, rise] of [[-74.3, 0], [-73.2, 1], [-72.1, 2], [-68.26, 3]]) {
      const height = 1.035 + (gallery - balcony) * rise / 3
      parapet((left + right) / 2, 67.284, right - left, 0.24, balcony, height)
      left = right
    }
  }
  // The last 1.27 m of the transverse stair descends to the balcony.
  for (let i = 0; i < 7; i++) {
    const v = axis + s * (20.009 + (i + 0.5) * 0.294)
    slab(-74.61, gallery - ((gallery - balcony) * i) / 7, v, 3.362, 0.298, stone, 'stepStone', 0.379)
  }
  const a = -81.127,
    b = stairEnd
  const face = axis + s * stairOffset
  wall(-84.973, -8.352, axis + s * 16.877, 8.157, 10.853, 6.289, 0xa89f91, 'aggregate')
  cover(-89.032, a + 0.018, face - 2.442, face + 2.442, terrace, stone, 'deckTile', 0.553)
  cover(-89.032, a + 0.018, z - galleryWidth / 2, z + galleryWidth / 2, terrace, stone, 'deckTile', 0.518)
  wall(-87.341, -4.482, axis + s * 18.885, 3.299, 3.058, 2.574, 0xaaa095, 'aggregate')
  parapet(-85.021, axis + s * 19.886, 8.034, 0.237, terrace, 0.945)
  // These steps rest on solid concrete all the way to the lower court.
  block((a + b) / 2, (terrace - 7) / 2, face, b - a, terrace + 7, stairDepth)
  for (let i = 0; i < 28; i++) {
    const h = terrace + ((gallery - terrace) * (i + 1)) / 28
    const x = a + ((i + 0.5) * (b - a)) / 28
    slab(x, h, face, (b - a) / 28 + 0.003, stairDepth, 0xc5bfb5, 'stepStone', h + 7)
    box(x - 0.144, h - 0.04, face, 0.012, 0.035, stairDepth, 0x8c857d, 'plain')
    box(x, h + 0.007, axis + s * 19.892, (b - a) / 28 + 0.003, 0.206, 0.239, bed, 'aggregate')
    if (i < 16) box(x, -4.641, axis + s * 19.892, (b - a) / 28 + 0.003, 3.935, 0.221, bed, 'aggregate')
  }
  const line = axis + s * 19.852
  handrail([a, terrace + 1.04, line], [b, gallery + 1.04, line], 0.036, 0x4e5354)
  for (let i = 0; i <= 7; i++) {
    let x = a + ((b - a) * i) / 7,
      h = terrace + ((gallery - terrace) * i) / 7
    wall(x, h + 0.562, line, 0.046, 0.972, 0.046, 0x52585b, 'plain')
    if (i < 7) {
      const l = (b - a) / 7,
        d = (gallery - terrace) / 7
      beam([x, h + 0.576, line], [x + l, h + 0.576 + d, line], 0.022, 0x828385)
    }
  }
  cover(b, -68.353, axis + s * 17.44 - 2.611, axis + s * 17.44 + 2.611, gallery, stone, 'walkStone')
  wall(-70.629, -5.714, axis + s * 16.704, 4.568, 15.137, 6.627, stone, 'aggregate')
  // Finish the inside corner underneath the turning treads.
  cover(-78.823, -72.889, axis + s * 11.679 - 3.491, axis + s * 11.679 + 3.491, terrace)
  wall(-73.342, -5.163, axis + s * 13.277, 6.748, 4.464, 12.154, bed, 'aggregate')
}
export function westStair(entry) {
  seedFor('West quadrangle stair')
  cover(-95, -94.431, -13.98, 13.56, -6)
  run(-94.432, -91.691, -6, first, 8, 8.221, -89.058)
  cover(-91.692, -89.057, axis - 8.221, axis + 8.221, first)
  run(-89.058, -83.898, first, terrace, 15, 8.221)
  // Meet the inner edge of both side stairs, including the first riser.
  const radius = stairOffset - stairDepth / 2
  cover(-83.899, -76.677, axis - radius, axis + radius, terrace)
  // 2021 plan shows a return on both sides of each set of risers.
  run(-76.679, -72.892, terrace, -1.411, 9, 9.276, -72.81)
  run(-72.892, -71.378, -1.411, middle, 5, 7.992)
  cover(-71.378, -69.487, axis - 7.992, axis + 7.992, middle)
  run(-69.488, -65.455, middle, gallery, 16, 7.992)
  for (let s of [-1, 1]) {
    sideGallery(s, entry)
    const z = axis + s * 10.818
    planter(-86.477, z, 5.162, 5.182, -6, -2.262)
    for (let j of [-1, 1])
      for (let k of [-1, 1]) {
        const u = -86.477 + j * 1.104,
          v = z + k * 1.051
        deciduous(u, -2.225, v, 2.378 + 0.246 * (j + k), s < 0 ? 0x9f9c3d : 0x738c3b, true)
      }
    wall(-86.462, -5.902, z, 5.211, 0.225, 5.222, 0x858179, 'aggregate')
    // Planting beds in front of the open western arcade.
    const v = axis + s * 12.174
    planter(-71.896, v, 2.197, 6.023, -2.817, 1.328)
    for (let j of [-1, 1]) {
      deciduous(-71.867, 1.355, v + j * 1.372, 3.086, j < 0 ? 0x82904b : 0x698637, true)
    }
    const stop = axis + s * 8.814
    wall(-71.962, -1.052, stop, 2.34, 3.057, 1.658, 0xb3aa9f, 'aggregate')
    parapet(-71.927, axis + s * 8.133, 2.577, 0.224, 0.416, 0.89)
    wall(-74.869, -0.433, axis + s * 13.871, 3.761, 5.028, 2.517, 0xada797, 'aggregate')
    cover(
      -76.747,
      stairEnd,
      axis + s * 14.027 - 1.173,
      axis + s * 14.027 + 1.173,
      gallery,
      stone,
      'walkStone',
    )
    wall(-69.542, -0.104, axis + s * 11.614, 2.677, 4.346, 7.217, 0xa99e8e, 'aggregate')
    cover(
      -70.829,
      -68.326,
      axis + s * 11.62 - 3.56,
      axis + s * 11.62 + 3.56,
      gallery,
      stone,
      'walkStone',
    )
    parapet(-68.236, axis + s * 9.849, 4.858, 0.347, middle, 1.573)
    for (const x of [-82.752, -78.743]) {
      box(x, terrace + 0.007, axis, 0.653, 0.017, 28.794, 0xbab5a8, 'tile')
    }
    spot(-86.286, first, z, 6.112, 6.11)
  }
  for (let [x, y, r] of [
    [-94.604, -6, 8.19],
    [-89.391, first, 8.17],
    [-77.018, terrace, 9.184],
    [-69.727, middle, 7.904],
  ])
    grate(x, y, r)
}
