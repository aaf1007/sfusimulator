import { blussonRises, shafts } from './stair-map.js'
import { passagesAt } from './passages.js'
// Only join levels where the public plans identify both ends of an open
// flight and there is space to model the atrium on both levels.
export const flights = []
const forLevel = new Map()
function add(bottom, top, x, z, endX, endZ, width, height, count) {
  const run = Math.hypot(endX - x, endZ - z)
  const c = (endX - x) / run,
    s = (z - endZ) / run
  const f = { bottom, top, x, z, endX, endZ, c, s, run, angle: Math.atan2(s, c), width, height, count }
  flights.push(f)
  for (const key of [bottom, top]) {
    if (!forLevel.has(key)) forLevel.set(key, [])
    forLevel.get(key).push(f)
  }
}
add('DC-200', 'DC-3000', -596.315, 9.45, -591.3, 6.785, 1.593, 3.841, 22)

// South to north through the Student Union Building. The middle landing
// coincides with the change of plan, which is off centre on two flights.
const sub = (level, x, z, end, width, height, lower, upper, south, north) => {
  add('SUB-' + level + '000', 'SUB-' + (level + 1) + '000', x, z, x, end, width, height, lower + upper)
  const f = flights.at(-1)
  const a = z - south,
    b = z - north
  f.split = (a + b) / 2
  f.cascade = level
  f.pieces = []
  for (let i = 0; i < lower; i++)
    f.pieces.push([(a * i) / lower, (a * (i + 1)) / lower, ((i + 1) * height) / f.count])
  f.pieces.push([a, b, (lower * height) / f.count])
  for (let i = 0; i < upper; i++)
    f.pieces.push([
      b + ((f.run - b) * i) / upper,
      b + ((f.run - b) * (i + 1)) / upper,
      ((lower + i + 1) * height) / f.count,
    ])
}
sub(1, -101.93, 97.11, 89.7, 2.961, 3.85, 11, 11, 94.07, 93.047)
sub(2, -102.54, 86.56, 77.3, 4.214, 3.85, 11, 11, 83.2, 80.69)
export const social = flights.at(-1)
social.split = social.z - 82.743
export const socialLanding = { west: -100.335, north: 80.817, east: -91.67, south: 83.089 }
export function onSocialLanding(level, x, z) {
  const { west, north, east, south } = socialLanding
  if (level !== social.top && level !== social.bottom) return false
  if (x < west || x > east || z < north || z > south) return false
  // The two plans overlap. Keep enough room to idle on the same one.
  return !crossFlight(level, x, z, x, z)
}
// Across the half-landing the floor continues past the central flight, all
// the way to the narrow stair at the east end of the social steps.
export function onSocial(x, z, margin = 0) {
  return (
    x >= -107.61 - margin &&
    x <= -91.398 + margin &&
    z >= 80.69 - margin &&
    (z <= 83.2 + margin || (x >= -92.818 - margin && z <= 86.56 + margin))
  )
}
sub(3, -101.915, 75.16, 65.7, 3.024, 4, 12, 12, 71.22, 69.38)
sub(4, -101.94, 60.16, 50.71, 2.914, 4.27, 10, 15, 57.32, 55.458)
export const cascade = flights.filter((f) => f.cascade)

// Two dogleg stairwells at Bennett Library. The landing widths use the
// intersection shared by all seven plans. Rises and treads are estimates.
export const libraryCores = [
  [-190.112, -40.777],
  [-146.267, -40.472],
]
for (let i = 1; i <= 6; i++) {
  for (const [x, z] of libraryCores) {
    add('LIB-0' + i, 'LIB-0' + (i + 1), x, z, x - 4.49, z, 3.695, i === 2 ? 3.82 : 3.547, 22)
    const f = flights.at(-1)
    f.turn = f.run - 1.407
  }
}
for (const core of shafts) {
  const { keys, x, z, dx, dz, run, width, turn, rises } = core
  for (let i = 0; i < keys.length - 1; i++) {
    const height = rises[i]
    const count = Math.ceil(height / 0.378) * 2
    add(keys[i], keys[i + 1], x, z, x + dx * run, z + dz * run, width, height, count)
    Object.assign(flights.at(-1), { turn, core, approach: 0.713 })
  }
}
// The west Saywell stair is a straight run, separate from the two
// returning stairs in the north wing. The long landing splits the rise.
add('SWH-100', 'SWH-200', 79.88, -69.676, 90.36, -69.676, 1.812, 3.76, 22)
export const saywell = flights.at(-1)
{
  const f = saywell,
    n = f.count / 2,
    flight = 4.039
  f.split = f.run / 2
  f.pieces = []
  for (let i = 0; i < n; i++)
    f.pieces.push([(flight * i) / n, (flight * (i + 1)) / n, ((i + 1) * f.height) / f.count])
  f.pieces.push([flight, f.run - flight, f.height / 2])
  for (let i = 0; i < n; i++)
    f.pieces.push([
      f.run - flight + (flight * i) / n,
      f.run - flight + (flight * (i + 1)) / n,
      ((n + i + 1) * f.height) / f.count,
    ])
}

// The two long stair polygons (9600.3 and 10600.1) line up with the
// openings in the floor above. Both climb north past the garden.
add('BLU-100', 'BLU-200', 243.72, -91.17, 243.72, -98.46, 1.7, blussonRises[0], 22)
add('BLU-200', 'BLU-300', 243.73, -104.18, 243.73, -111.66, 1.84, blussonRises[1], 22)
export const blussonStairs = flights.slice(-2)

function inLane(f, level, d) {
  return !f.turn || d < 0 === (f.bottom === level)
}

export function levelsAt(key) {
  return forLevel.get(key)
}
export function coordinatesOn(f, x, z) {
  return [(x - f.x) * f.c - (z - f.z) * f.s, (x - f.x) * f.s + (z - f.z) * f.c]
}
export function flightHeight(level, x, z) {
  const all = forLevel.get(level)
  if (!all) return 0
  for (const f of all) {
    const [t, d] = coordinatesOn(f, x, z)
    if (t < 0 || t > f.run) continue
    if (Math.abs(d) > f.width * 0.5 + 0.036) {
      if (f !== social || !onSocial(x, z, 0.024)) continue
    }
    if (f === social && z < 83.2 && onSocial(x, z)) return f.height * (level === f.top ? -0.5 : 0.5)
    if (f.turn) {
      if (!inLane(f, level, d)) continue
      const i = Math.min(f.count / 2, Math.floor((t / f.turn) * (f.count / 2)) + 1)
      return ((level === f.bottom ? 1 : -1) * f.height * i) / f.count
    }
    if (f.pieces) {
      const section = f.pieces.find((v) => v[1] >= t) ?? f.pieces.at(-1)
      return section[2] - (level === f.top ? f.height : 0)
    }
    const i = Math.min(f.count, Math.floor((t / f.run) * f.count) + 1)
    return f.height * (i / f.count - (level === f.top ? 1 : 0))
  }
  return 0
}
export function handoff(f, up) {
  if (f.split) return f.split + (up ? 0.16 : -0.16)
  return f.run * (up ? 0.66 : 0.57)
}

for (const f of flights) {
  if (f.turn) continue
  // Exclude flat landings from the pitch of the flight.
  const depth = f.pieces ? Math.min(...f.pieces.map(([a, b]) => b - a)) : f.run / f.count
  f.grade = f.height / (f.count * depth)
}

export function crossFlight(level, x, z, oldX, oldZ) {
  const all = forLevel.get(level)
  if (!all) return
  for (const f of all) {
    const [t, d] = coordinatesOn(f, x, z)
    if (t <= 0 || t >= f.run || (Math.abs(d) > f.width * 0.5 && !(f === social && onSocial(x, z))))
      continue
    if (f.turn) {
      if (t < f.turn) continue
      const [, prior] = coordinatesOn(f, oldX, oldZ)
      if (level === f.bottom && prior < 0 && d >= 0)
        return { to: f.top, shift: -f.height, landing: f.height * 0.5 }
      if (level === f.top && prior >= 0 && d < 0)
        return { to: f.bottom, shift: f.height, landing: -f.height * 0.5 }
      continue
    }
    if (level === f.bottom && t > handoff(f, true))
      return { to: f.top, shift: -f.height }
    if (level === f.top && t < handoff(f, false))
      return { to: f.bottom, shift: f.height }
  }
}
export function onFlight(level, x, z, extend = 0) {
  return forLevel.get(level)?.some((f) => {
    const [t, d] = coordinatesOn(f, x, z)
    return (
      (f === social && onSocial(x, z, extend)) ||
      (t >= -extend && t <= f.run + extend && Math.abs(d) <= f.width * 0.5 + extend)
    )
  })
}
// A node is a stair arrival, not an entire storey. In the AQ, for example,
// six fourth-floor landings can only reach the south wing via another floor.
// Retain the first flight on the least-cost path to the destination hall.
export function towardLevel(from, goal, p, pin, hall) {
  const current = currentFlight(p)
  const start = current ? stairPoint(current, from, p) : p
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  const best = new Map(),
    todo = [{ level: from, point: start, cost: 0 }]
  let result,
    limit = Infinity
  while (todo.length) {
    todo.sort((a, b) => b.cost - a.cost)
    const { level, point, cost, first, via } = todo.pop()
    if (cost >= limit) break
    const island = hall(level, point)
    if (level === goal && island === hall(goal, pin)) {
      const total = cost + dist(point, pin)
      if (total < limit) {
        result = first
        limit = total
      }
      continue
    }
    // A pair of thresholds joins two separately loaded building plans.
    // Walking to a neighbouring building may also require changing floors
    // to cross a split wing. Keep same-building routes on their own stairs.
    if (from.split('-')[0] !== goal.split('-')[0]) {
      for (const door of passagesAt(level)) {
        if (door.peer === via || hall(level, door.point) !== island) continue
        const arrival = cost + dist(point, door.point) + dist(door.point, door.peer.point) + 4
        if (arrival >= limit || arrival >= (best.get(door) ?? Infinity)) continue
        best.set(door, arrival)
        todo.push({
          level: door.peer.level,
          point: door.peer.point,
          cost: arrival,
          first: first || door,
          via: door,
        })
      }
    }
    for (const f of levelsAt(level) || []) {
      if (f === via) continue
      const near = stairPoint(f, level, point)
      if (hall(level, near) !== island) continue
      const next = level === f.bottom ? f.top : f.bottom
      const walk = dist(point, near)
      const transfer = via && walk > 2.7 ? 8 : 0
      const arrival = cost + walk + transfer + f.run * (f.turn ? 2 : 1) + f.height
      const id = 2 * flights.indexOf(f) + (level === f.bottom ? 1 : 0)
      if (arrival >= limit || arrival >= (best.get(id) ?? Infinity)) continue
      best.set(id, arrival)
      todo.push({
        level: next,
        point: stairPoint(f, next, point),
        cost: arrival,
        first: first || f,
        via: f,
      })
    }
  }
  return result
}
export function stairPoint(f, level, player, exit = false) {
  const [t, d] = coordinatesOn(f, player.x, player.z)
  const up = f.bottom === level
  const lane = f.turn
    ? (up ? -1 : 1) * f.width * 0.25
    : f.cascade
      ? (t > -0.43 &&
        t < f.run + 0.43 &&
        (Math.abs(d) < f.width * 0.5 || (f === social && onSocial(player.x, player.z)))
          ? Math.sign(d || 1)
          : up
            ? 1
            : -1) *
        f.width *
        0.23
      : 0
  const along = f.turn
    ? exit
      ? (f.turn + f.run) / 2
      : -(f.approach || 0.827)
    : exit
      ? up
        ? f.run - 0.23
        : 0.23
      : up
        ? -0.68
        : f.run + 0.68
  return { x: f.x + along * f.c + lane * f.s, z: f.z - along * f.s + lane * f.c }
}
export function currentFlight(p) {
  return levelsAt(p.level)?.find((f) => {
    const [t, d] = coordinatesOn(f, p.x, p.z)
    return (
      (f === social && onSocial(p.x, p.z)) ||
      (t >= 0 && t <= f.run && Math.abs(d) < f.width * 0.5 && inLane(f, p.level, d))
    )
  })
}

export function onTurn(f, player) {
  if (!f.turn) return false
  return coordinatesOn(f, player.x, player.z)[0] > f.turn + 0.383
}
