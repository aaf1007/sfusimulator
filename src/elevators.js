import { inPolygon } from './space.js'

// Passenger banks from SFU's 2025 elevator service list, registered to
// the indoor plans. A shaft is usually drawn on just its lowest floor in
// Room 2024. Only include stops that open into a playable public wing.
const north = Math.PI,
  east = Math.PI / 2,
  south = 0,
  west = -east
const byLevel = new Map()
function bank(code, x, z, facing, floors, spacing = 0) {
  const levels = floors.split(' ').map((n) => code + '-' + n)
  const lift = { x, z, levels, spacing }
  for (const [i, level] of levels.entries()) {
    const side = Array.isArray(facing) ? facing[i] : facing
    const door = typeof side === 'number' ? { yaw: side } : side
    if (!byLevel.has(level)) byLevel.set(level, [])
    byLevel.get(level).push({ lift, x, z, ...door })
  }
}

export function elevatorsAt(level) {
  return byLevel.get(level) || []
}

// The east and west cars in Lorne Davies share two floors. Both the
// walking guide and the car buttons should show the same connecting stop.
export function elevatorStop(lift, from, to) {
  if (!to || from === to) return
  if (lift.levels.includes(to)) return to
  const onward = elevatorsAt(to)
  const connects = (level) => onward.some((door) => door.lift.levels.includes(level))
  if (connects(from)) return
  const start = lift.levels.indexOf(from)
  let stop,
    best = Infinity
  for (const [i, level] of lift.levels.entries()) {
    const distance = Math.abs(i - start)
    if (distance >= best || !connects(level)) continue
    best = distance
    stop = level
  }
  return stop
}

// The 4000 level has separate garden towers. The teaching corridor
// connects to the south lift, away from the isolated gallery landings.
bank('AQ', -60.97, -22.26, west, '03 05 06')
bank('AQ', -60.95, 20.97, west, '02 03 05 06')
bank('AQ', -22.16, 60.29, south, '03 04 05 06')
// On 3000 the cladding steps around the north stair.
bank('AQ', -21.49, -61.76, [north, { yaw: north, x: -20.36, z: -63.22 }, north, north], '02 03 05 06')
bank('AQ', 60.35, 21.16, east, '03 05 06')
bank('AQ', 61.11, -22.73, east, '03 05 06')
bank('ASB', 196.42, 122.33, east, '08 09 10')
bank('BLU', 241.66, -74.51, east, '100 200 300')
bank('DC', -629.06, 13.22, south, '1000 200')
bank('EDB', 45.36, -121.56, west, '01 02 03')
bank('LDC', -455.59, 51.02, west, '0 00 01')
bank('LDC', -367.52, 23.3, south, '00 01 02 03 04')
// On 4000 the door opens onto the opposite side of a narrow east-west passage.
bank('MBC', -188.33, 36.9, [north, { yaw: south, x: -189.41, z: 35.14 }], '03 04')
bank('MBC', -184.92, 53.2, -Math.PI / 4, '00B 01 02 03')
bank('MBC', -181.18, 56.94, -Math.PI / 4, '00B 01 02 03')
bank('MBC', -172.79, 50.2, east, '00B 01 02 03')
bank('SWH', 87.29, -74.15, south, '100 200')
bank('SWH', 136.26, -126.49, east, '100 200')
bank('SCB', -3.57, 146.73, east, '01 02 03')
bank('SCC', -64.25, 146.31, [south, east, east], '01 02 03')
bank('SCK', 127.45, 153.3, south, '02 03')
bank('SCK', 127.55, 118.83, west, '02 03')
bank('SCP', 56.71, 146.73, east, '01 02 03')
bank('SSB', -57.3, 195.15, [west, south, south, south], '01 02 03 04')
bank('SH', 100.72, -21.09, north, '01 02 03')
bank('TASC1', 207.45, 193.77, [west, east, south], '7000 8000 9000')
bank('TASC2', 54.49, 204.6, [south, east, east], '6000 7000 8000')
bank('TASC2', 118.38, 194.83, [west, north, north, east], '6000 7000 8000 9000')
bank('WMC', -434, -23.74, west, '01 02 03 04 05')
bank('WMC', -352.1, -23.23, west, '01 02 03 04')

// The north-east library car ends at level six. The paired cars across
// the stairwell continue to seven and share a call button.
bank('LIB', -192.86, -37.07, south, '01 02 03 04 05 06 07', 2.75)
bank('LIB', -191.43, -44.39, north, '01 02 03 04 05 06 07')
bank('LIB', -157.89, -36.85, south, '01 02 03 04 05 06 07', 2.52)
bank('LIB', -159.1, -44.19, north, '01 02 03 04 05 06')

// SFSS's two passenger cars serve all five storeys. The Gathering House
// connection is inferred from its two public plans and single shaft.
bank('SUB', -111.4, 61.2, south, '1000 2000 3000 4000 5000', 3.42)
bank('FPGH', 180.35, 37.32, [west, north + 0.227], '100 1000')

// Leave the shaft wall free of generated windows, notices and office doors.
export function atElevator(level, x, z, yaw, width) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  return elevatorsAt(level).some((door) => {
    const dx = door.x - x,
      dz = door.z - z
    return (
      Math.abs(dx * s + dz * c) < 2.55 && Math.abs(dx * c - dz * s) < width / 2 + 1.08 + door.lift.spacing / 2
    )
  })
}

export function elevatorDoors(plan, coordinates, high) {
  for (const { lift, x, z, yaw } of elevatorsAt(plan.key)) {
    const { part, point, label } = coordinates(x, z, yaw)
    const hall = (u, v) => plan.halls.some((ring) => inPolygon(...point(u, v), ring))
    // On the base floor the plan includes the cab. Above it the shaft can
    // sit behind a pier. Bring the full frame out to the corridor face.
    const offsets = lift.spacing ? [-lift.spacing / 2, lift.spacing / 2] : [0]
    let front = 0.86
    for (const offset of offsets) {
      for (const across of [-0.68, 0, 0.68]) {
        let v = 0.86
        while (v < 2.34 && !hall(offset + across, v)) v += 0.04
        front = Math.max(front, v)
      }
    }
    const width = 2.05 + lift.spacing
    const back = offsets.some((u) => hall(u, 0)) ? -0.8 : front - 0.42
    part(0, high / 2, (front + back) / 2, width, high, front - back + 0.16, 0xb3afa5, 'cast', 0, true)
    for (const u of offsets) elevatorFront({ part, label, u, front, number: plan.level.replace(' Level', '') })
  }
}

export function elevatorFront({ part, label, number, u = 0, front = 0 }) {
  part(u, 1.14, front + 0.087, 1.82, 2.28, 0.089, 0x393f45, 'inside', 0, true)
  for (const side of [-1, 1]) {
    part(u + side * 0.348, 1.061, front + 0.139, 0.682, 2.12, 0.026, 0xa3a8aa)
    part(u + side * 0.749, 1.136, front + 0.144, 0.097, 2.28, 0.093, 0x737a7d)
  }
  part(u, 0.015, front + 0.174, 1.39, 0.028, 0.094, 0x676d71)
  part(u + 0.856, 1.122, front + 0.148, 0.086, 0.312, 0.047, 0x151d23)
  for (const j of [-1, 1])
    part(u + 0.856, 1.122 + j * 0.071, front + 0.177, 0.046, 0.037, 0.016, 0xffdf95, 'lit')
  label(number, u, 2.205, front + 0.136, 0.47, 0.139, '#151d23', '#ffd17b')
  part(u, 2.511, front + 0.122, 1.54, 0.36, 0.101, 0x222f34)
  part(u, 2.337, front + 0.13, 1.54, 0.035, 0.106, 0xc7223c)
  label('↑↓   Elevator', u, 2.517, front + 0.177, 1.52, 0.31, '#233137', '#fcf6e9')
}
