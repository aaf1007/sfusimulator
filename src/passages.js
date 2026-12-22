// Facing vectors point back into each plan. Neighbouring outlines can
// overlap (or have a narrow gap), so the two ends are anchored separately.
// Coordinates were fitted to the circulation boundaries at the same SFU
// reference level. The widths and door treatments are estimates.
const names = {
  AQ: 'Academic Quadrangle',
  RCB: 'Robert C. Brown Hall',
  EDB: 'Education',
  ASB: 'Applied Sciences',
  SWH: 'Saywell Hall',
  BLU: 'Blusson Hall',
  SCK: 'Kinesiology',
  SCP: 'Physics',
  SCB: 'Biology',
  SCC: 'Chemistry',
  SSB: 'South Sciences',
  TASC2: 'TASC 2',
  SUB: 'Student Union',
  MBC: 'MBC Food Court',
}
// The south corridor on the shared AQ 3000 plan serves Shrum 9000.
// The room codes take precedence at the junction by the AQ theatres.
export const shrumConcourse = (level, z, room) =>
  level === 'AQ-03' && (room ? room.sims[0].startsWith('SSC') : z >= 65)

// Project the glass from the interaction point out front. This is
// also the near edge of the view back out to the street.
export function streetGlass({ x, z, yaw }) {
  return { x: x - 1.317 * Math.sin(yaw), z: z - 1.317 * Math.cos(yaw) }
}

// An indoor wall and the corresponding street facade use different
// survey frames. The two panes face in opposite directions.
export function linkExits(plans, entrances) {
  for (const door of entrances) {
    if (!door.foyer) continue
    const { x, z, label, width = door.width } = door.foyer
    const plan = plans[door.level]
    if (!plan.exits) plan.exits = []
    plan.exits.push({
      x,
      z,
      label,
      door,
      yaw: door.yaw + Math.PI,
      radius: width / 2,
      outside: streetGlass(door),
    })
  }
}

export const passages = []
const sides = new Map()
function side([level, x, z, yaw], radius) {
  const code = level.split('-')[0],
    s = Math.sin(yaw),
    c = Math.cos(yaw)
  const id = passages.length
  const point = { x: x + s * 0.831, z: z + c * 0.831, level }
  // Keep AQ for the floor plan lookup, even when the far side opens into Shrum.
  const shrum = shrumConcourse(level, z)
  const name = shrum ? 'Shrum Science Centre' : names[code]
  const label = shrum ? 'SSC' : code
  const door = { id, level, code, name, label, x, z, yaw, s, c, radius, point }
  if (!sides.has(level)) sides.set(level, [])
  sides.get(level).push(door)
  passages.push(door)
  return door
}
function pair(a, b, radius) {
  const p = side(a, radius),
    q = side(b, radius)
  p.peer = q
  q.peer = p
}
export const passagesAt = (key) => sides.get(key) || []
export function nearPassage(p) {
  for (const g of passagesAt(p.level)) {
    const dx = p.x - g.x,
      dz = p.z - g.z
    const depth = dx * g.s + dz * g.c,
      edge = dx * g.c - dz * g.s
    if (depth < 0 || depth > 1.83 || Math.abs(edge) > g.radius + 0.26) continue
    // When arriving from the opposite side leave the view clear.
    if (depth > 0.875 && Math.cos(p.yaw - g.yaw) < -0.32) continue
    return g
  }
}

// Academic Quadrangle and the east and north galleries.
pair(['AQ-02', -28.3, -76.74, 0.0], ['RCB-07', -28.3, -76.92, 3.1416], 1.061)
pair(['AQ-02', -56.7, -76.732, -0.0011], ['RCB-07', -56.7, -76.904, 3.1385], 1.061)
pair(['AQ-03', -59.7, -72.75, 0.0], ['RCB-08', -59.7, -72.93, 3.1416], 1.061)
pair(['AQ-03', 41.0, -73.92, 0.0], ['EDB-02', 41.0, -74.7, 3.1416], 1.061)
pair(['AQ-03', 71.859, -70.0, -1.571], ['SWH-100', 71.85, -70.0, 1.5708], 1.061)
pair(['AQ-03', 144.46, 77.0, -1.5708], ['ASB-09', 141.87, 77.0, 1.5708], 1.061)
pair(['SWH-100', 202.04, -71.7, -1.5708], ['BLU-100', 202.25, -71.58, 1.5708], 0.898)
pair(['SWH-200', 202.07, -70.4, -1.5708], ['BLU-200', 202.335, -70.393, 1.5486], 1.061)
pair(['AQ-03', 60.1, 159.01, 3.1416], ['TASC2-9000', 60.1, 159.44, 0.0], 1.061)
pair(['AQ-03', 121.15, 163.15, 3.1416], ['TASC2-9000', 120.99, 163.55, 0.0], 0.898)

// The Shrum cross-corridors, the south wing and TASC 2.
pair(['SCK-03', 99.116, 75.602, 1.551], ['SCP-03', 99.15, 75.6, -1.5708], 1.061)
pair(['SCB-03', -24.43, 101.2, 1.5708], ['SCC-03', -24.43, 101.2, -1.5708], 0.798)
pair(['SCB-03', 24.03, 101.205, -1.5708], ['SCP-03', 24.03, 101.205, 1.5708], 0.798)
pair(['SCP-03', 19.94, 154.305, 1.5708], ['SCB-03', 19.94, 154.305, -1.5708], 0.798)
pair(['SCC-03', -60.4, 164.68, 3.1416], ['SSB-04', -60.4, 165.19, 0.0], 1.061)
pair(['SSB-04', 5.42, 207.84, -1.5708], ['TASC2-8000', 5.065, 207.835, 1.4978], 0.898)
pair(['SCB-02', -36.4, 118.9, 1.5708], ['SCC-02', -36.54, 118.9, -1.5708], 1.048)
pair(['SCB-02', 35.24, 119.1, -1.5708], ['SCP-02', 35.45, 119.1, 1.5708], 0.898)
pair(['SCK-02', 77.228, 119.195, 1.5908], ['SCP-02', 76.9, 119.2, -1.5708], 0.998)
pair(['SCK-03', 80.54, 155.96, 1.5708], ['SCP-03', 79.96, 154.395, -1.62], 0.698)
pair(['SCC-02', -60.4, 164.68, 3.1416], ['SSB-03', -60.4, 165.22, 0.0], 1.061)
pair(['SCB-03', -39.43, 154.465, 1.5708], ['SCC-03', -39.43, 154.505, -1.5708], 0.798)

// Dining level between Maggie Benston Centre and the Student Union.
pair(['MBC-02', -138.85, 80.64, -1.5708], ['SUB-2000', -137.324, 80.64, 1.5715], 1.061)

// The covered walk belongs to SUB 4000 up to the west doors of AQ 3000.
pair(['SUB-4000', -70.64, 63.24, -1.5708], ['AQ-03', -70.64, 63.24, 1.5708], 1.061)
