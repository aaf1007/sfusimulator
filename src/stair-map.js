// These are the shared parts of overlapping SFU stair polygons. The first
// three entries locate the open end of the core and its direction of ascent.
// Individual runs, landings, material choices and risers are estimates.
const rows = []
function core(code, levels, rises, openings) {
  const keys = levels.split(' ').map((key) => code + '-' + key)
  for (let [x, z, d, run, width] of openings) {
    const [dx, dz] = { e: [1, 0], w: [-1, 0], n: [0, -1], s: [0, 1] }[d]
    const depth = Math.min(1.437, run * 0.318)
    const corners = [
      [0, -1],
      [run, -1],
      [run, 1],
      [0, 1],
    ].map(([t, q]) => [x + dx * t - dz * q * width * 0.5, z + dz * t + dx * q * width * 0.5])
    rows.push({ x, z, dx, dz, run, width, turn: run - depth, keys, rises, corners })
  }
}
core(
  'AQ',
  '02 03 04 05 06',
  [3.95, 4.13, 4.69, 3.58],
  [
    [-24.56, -61.137, 'w', 4.235, 1.968],
    [-60.032, -25.702, 'n', 4.72, 2.814],
    [-60.058, 24.926, 's', 4.443, 2.794],
  ],
)
core(
  'AQ',
  '03 04 05 06',
  [4.13, 4.69, 3.58],
  [
    [-25.152, 59.542, 'w', 4.72, 2.8],
    [28.002, -61.052, 'w', 4.443, 2.607],
    [60.422, 27.55, 'n', 4.443, 2.567],
    [25.42, 59.541, 'e', 3.716, 2.603],
    [60.455, -26.48, 'n', 4.168, 2.647],
  ],
)
core('AQ', '02 03', [3.95], [[-57.179, 59.549, 'w', 3.937, 2.887]])
core(
  'WMC',
  '01 02 03 04',
  [3.18, 3.32, 3.32],
  [
    [-340.96, -36.763, 'n', 3.131, 2.162],
    [-445.032, -39.368, 's', 3.645, 2.107],
  ],
)
core('WMC', '01 02 03', [3.18, 3.32], [[-368.258, -38.855, 's', 3.645, 1.994]])
core(
  'MBC',
  '00A 00B 01 02 03 04',
  [3.291, 3.393, 3.683, 3.494, 3.573],
  [[-199.905, 36.818, 'w', 4.417, 2.099]],
)
core('MBC', '00B 01 02 03 04', [3.393, 3.683, 3.494, 3.573], [[-167.942, 59.245, 'n', 3.94, 2.188]])
core('ASB', '08 09 10', [3.37, 3.54], [[172.618, 123.744, 's', 3.93, 2.197]])
export const blussonRises = [3.65, 3.62]
core(
  'BLU',
  '100 200 300',
  blussonRises,
  [
    [204.029, -128.376, 'n', 4.72, 2.487],
    [263.758, -132.828, 'w', 4.443, 2.937],
  ],
)
core(
  'BLU',
  '200 300',
  blussonRises.slice(1),
  [
    [277.702, -79.108, 'n', 4.72, 2.52],
    [203.534, -77.844, 's', 4.443, 1.916],
  ],
)
core(
  'SWH',
  '100 200',
  [3.76],
  [
    [195.115, -123.796, 's', 4.72, 2.66],
    [136.282, -133.338, 's', 3.645, 3.167],
  ],
)
core('SCB', '01 02 03', [3.71, 3.71], [[0.064, 190.937, 'w', 4.72, 2.16]])
core(
  'SCB',
  '02 03',
  [3.71],
  [
    [-3.434, 152.962, 'n', 4.72, 2.657],
    [5.625, 122.172, 'w', 4.167, 3.327],
    [-2.098, 122.172, 'w', 4.297, 3.327],
  ],
)
core('SCC', '01 02 03', [3.71, 3.71], [[-63.827, 153.152, 'n', 4.152, 2.517]])
core(
  'SCC',
  '02 03',
  [3.71],
  [
    [-62.202, 122.135, 'w', 4.447, 3.277],
    [-58.828, 122.164, 'e', 4.447, 3.267],
  ],
)
core('SCK', '02 03', [3.71], [[121.964, 119.241, 'w', 4.72, 2.417]])
core(
  'SSB',
  '01 02 03 04',
  [3.71, 3.71, 3.71],
  [
    [-112.607, 201.304, 'n', 4.627, 2.087],
    [-72.807, 196.623, 'n', 4.437, 2.087],
    [-43.694, 196.623, 'n', 4.437, 2.19],
    [-0.884, 203.378, 'n', 4.72, 2.677],
  ],
)
core('SSB', '03 04', [3.71], [[-58.004, 202.042, 'e', 4.72, 3.35]])
core('SCK', '01 02 03', [3.71, 3.71], [[93.07, 152.904, 'w', 4.72, 2.327]])
core(
  'SCP',
  '02 03',
  [3.71],
  [
    [56.846, 152.912, 'n', 4.72, 2.667],
    [58.213, 122.222, 'w', 4.277, 3.307],
    [61.842, 122.204, 'e', 4.387, 3.307],
  ],
)
core('TASC1', '7000 8000 9000', [3.57, 3.57], [[284.165, 199.213, 'e', 3.89, 2.087]])
core('TASC1', '8000 9000', [3.57], [[160.134, 203.997, 'w', 4.72, 2.157]])
core(
  'TASC2',
  '6000 7000 8000 9000',
  [3.561, 3.58, 3.61],
  [
    // 6170.1 meets the back of 6107.7 on Level 6000. Leave the south
    // side of the stairwell open so walkers can reach the first tread.
    [53.588, 196.161, 'w', 4.443, 1.968],
    [118.319, 205.172, 's', 4.72, 2.86],
  ],
)
core('SH', '01 02 03', [3.54, 3.54], [[97.958, -21.95, 's', 3.811, 2.119]])
core('SH', '02 03', [3.54], [[143.875, -22.845, 's', 4.72, 3.207]])
core(
  'DIS1',
  '2000 3000',
  [3.71],
  [
    [477.499, 486.789, 'n', 3.811, 2.026],
    [452.338, 482.608, 's', 4.72, 2.092],
    [418.918, 483.501, 'w', 3.811, 2.026],
  ],
)
// The terraced wings label the two half-flights and the landings
// separately. Fit each pair to the circulation space shared by both floors.
core('EDB', '01 02', [3.664], [[42.867, -149.053, 'n', 3.343, 2.057]])
core(
  'RCB',
  '07 08',
  [3.38],
  [
    [-27.263, -129.543, 's', 3.343, 2.317],
    [-25.903, -153.853, 's', 3.343, 2.057],
    [-25.053, -178.313, 's', 3.343, 2.057],
    [-58.658, -154.931, 's', 3.343, 2.057],
    [-58.553, -178.223, 's', 3.343, 2.057],
  ],
)
export const shafts = rows
export const shaftsAt = (level) => rows.filter((q) => q.keys.includes(level))

// At the garden elevation the north, east and west stair towers are
// separate rooms. Match each outer door to the landing in its own tower.
for (const core of shaftsAt('AQ-04')) {
  const { x, z, dx, dz } = core
  const lateral = Math.abs(x) > Math.abs(z)
  const side = Math.sign(lateral ? x : z)
  const wall = lateral ? (side < 0 ? -58.37 : 58.67) : side < 0 ? -59.19 : 57.85
  const end = lateral
    ? z < 0
      ? -23.88
      : dz < 0
        ? 29.51
        : 22.55
    : x < 0
      ? -23.06
      : dx < 0
        ? 30.33
        : 23.37
  const lateralEdge = lateral ? z : x
  const mid = (lateralEdge + end) * 0.5
  const yaw = lateral ? (side * Math.PI) / 2 : side === 1 ? 0 : Math.PI
  core.gallery = {
    x: lateral ? x : mid,
    z: lateral ? mid : z,
    doorX: lateral ? wall : mid,
    doorZ: lateral ? mid : wall,
    width: Math.min(2.16, Math.abs(end - lateralEdge) - 0.263),
    yaw,
    face: Math.atan2(-dx, -dz),
    dx,
    dz,
    south: !lateral && side === 1,
  }
}
