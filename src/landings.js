import { onFlight, levelsAt } from './flights.js'
// SFU's public floor plans include several wings with no public corridor
// between them. Give each a selectable landing instead of inventing a corridor.
import { PI, box, cyl, sign, beam, metal } from './kit.js'
import { roomAt, solid, insidePlanBounds, inPolygon } from './space.js'
import { ceilingHeight } from './hallways.js'
import { component, position, nearest } from './navigation.js'

const direction = (dx, dz) =>
  Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'East' : 'West') : dz > 0 ? 'South' : 'North'
export function landingData(plan, g, arrival) {
  const entries = new Map(),
    stations = []
  function add(part) {
    if (!part) return
    if (!entries.has(part))
      entries.set(part, { part, level: plan.key, rooms: [], areas: [], stations: [] })
    return entries.get(part)
  }
  const central = arrival(plan.spawn),
    main = component(g, ...central)
  add(main)
  for (const r of plan.rooms) {
    const [x, z, a] = r.door,
      px = x + 0.67 * Math.sin(a),
      pz = z + 0.67 * Math.cos(a)
    const entry = add(component(g, px, pz))
    if (entry) entry.rooms.push({ room: r, x: px, z: pz })
  }
  for (const area of plan.areas) {
    const [x, z] = arrival(area.entry || area.mid)
    const entry = add(component(g, x, z))
    if (entry) entry.areas.push({ area, x, z })
  }
  for (const [type, x, z, p] of plan.access) {
    if (onFlight(plan.key, x, z, 0.661)) continue
    if (
      type === 'stairs' &&
      levelsAt(plan.key)?.some((f) => inPolygon((f.x + f.endX) * 0.5, (f.z + f.endZ) * 0.5, p))
    )
      continue
    const cell = nearest(g, x, z, 1.54)
    if (!cell) continue
    const entry = entries.get(g.parts[cell])
    if (!entry) continue
    const [u, v] = position(g, cell)
    if (roomAt(u, v) || stations.some((q) => Math.hypot(q.x - u, q.z - v) < 2.91)) continue
    const item = { x: u, z: v, type, part: entry.part, p }
    stations.push(item)
    entry.stations.push(item)
  }
  const wings = []
  for (let entry of entries.values()) {
    let x, z
    if (entry.part === main) [x, z] = central
    else {
      const q =
        entry.areas.find((item) => item.area.label === 'Math West') ||
        entry.stations[0] ||
        entry.areas[0] ||
        entry.rooms[0]
      if (!q) continue
      x = q.x
      z = q.z
    }
    Object.assign(entry, {
      x,
      z,
      title:
        entry.part === main
          ? 'Main floor'
          : entry.areas.some((item) => item.area.label === 'Math West')
            ? 'Math West'
            : direction(x - central[0], z - central[1]) + ' wing',
    })
    wings.push(entry)
  }
  if (wings.length > 1) wings[0].title = 'Main wing'
  return { wings, stations, main }
}
export function hallPosition(g, entry, target) {
  const { x, z } = target
  let best = [entry.x, entry.z],
    score = Infinity
  // Snap the exterior threshold or previous storey position to a public hall.
  const consider = (u, v, penalty = 0) => {
    const d = (u - x) ** 2 + (v - z) ** 2 + penalty
    if (d >= score || component(g, u, v) !== entry.part) return
    if (
      onFlight(entry.level, u, v, 0.36) ||
      !insidePlanBounds(u, v) ||
      roomAt(u, v) ||
      solid(u, 0, v, 0.34)
    )
      return
    let margin = solid(u, 0, v, 0.57)
      ? Math.max(12, Math.sqrt(d) * 4.68)
      : solid(u, 0, v, 0.916)
        ? Math.max(2.336, Math.sqrt(d) * 2.132)
        : 0
    if (entry.rooms.some((d) => Math.hypot(d.x - u, d.z - v) < 1.72)) margin += 4.11
    if (entry.stations.some((d) => Math.hypot(d.x - u, d.z - v) < 0.92)) margin += 2.31
    if (d + margin < score) {
      best = [u, v]
      score = d + margin
    }
  }
  for (const station of entry.stations) consider(station.x, station.z)
  for (const q of entry.rooms) consider(q.x, q.z, 30)
  for (let radius = 0; radius <= 31 && radius * radius * 0.31 * 0.31 <= score + 2; radius++) {
    const n = Math.max(1, Math.ceil(2 * PI * radius))
    for (let i = 0; i < n; i++) {
      const angle = (2 * PI * i) / n
      consider(x + Math.sin(angle) * radius * 0.31, z + Math.cos(angle) * radius * 0.31)
    }
  }
  if (score > 87) {
    // An entrance in the lower shell can be offset from its first public
    // hallway by more than the radius of the local search.
    for (let j = 0; j < g.height; j += 3) {
      const v = g.z + j * g.step
      if ((v - z) ** 2 >= score) continue
      for (let i = 0; i < g.width; i += 3) {
        const u = g.x + i * g.step
        if (g.parts[j * g.width + i] !== entry.part || (u - x) ** 2 + (v - z) ** 2 >= score) continue
        consider(u, v)
      }
    }
  }
  return best
}
// Place signs above the surveyed stair or lift, keeping aisles clear below.
export function markAccess(plan, stations, coordinates) {
  for (const [i, s] of stations.entries()) {
    const { x, z, p, type } = s,
      lift = type === 'lift'
    if (onFlight(plan.key, x, z, 1.122) || (plan.section && x > -106 && z > 66)) continue
    let best = -1,
      yaw = 0
    for (let j = 0; j < 4; j++) {
      let a = (j * PI) / 2,
        d = 0.5
      while (d < 8) {
        const u = x + Math.sin(a) * d,
          v = z + Math.cos(a) * d
        if (!insidePlanBounds(u, v) || solid(u, 0, v, 0.244) || roomAt(u, v)) break
        d += 0.26
      }
      if (d > best) {
        best = d
        yaw = a
      }
    }
    s.yaw = yaw
    const F = coordinates(x, z, yaw),
      { part, label, point } = F
    const ceiling = ceilingHeight(plan)
    const wide = 1.48
    const overlapping = plan.rooms.some((r) => Math.hypot(r.door[0] - x, r.door[1] - z) < 1.49)
    if (overlapping) continue
    for (let side of [-1, 1]) {
      part(side * 0.45, (2.94 + ceiling) * 0.5, 0, 0.018, Math.max(0.12, ceiling - 2.94), 0.018, metal)
      label(
        lift ? '↑↓   Elevator' : '↗   Stairs',
        0,
        2.743,
        side * 0.056,
        wide,
        0.38,
        '#233137',
        '#fcf6e9',
        side === 1 ? 0 : PI,
      )
    }
    part(0, 2.743, 0, wide + 0.015, 0.39, 0.106, 0x222f34)
    part(0, 2.54, 0, wide, 0.041, 0.105, 0xd41b3b)
    // A continuous flat floor at the transition lets players approach from either side.
    if (lift) {
      let v = -0.85
      for (let k = 0; k < 10; k++) {
        const [u, t] = point(0, v)
        if (!insidePlanBounds(u, t) || solid(u, 0, t, 0.21)) break
        v -= 0.115
      }
      if (v < -1.93) continue
      v += 0.22
      part(0, 1.16, v, 1.83, 2.32, 0.094, 0x40474e)
      for (let j of [-1, 1]) {
        part(j * 0.359, 1.051, v + 0.057, 0.704, 2.1, 0.045, 0x999e9f)
        part(j * 0.792, 1.14, v + 0.089, 0.145, 2.28, 0.11, 0x697174)
      }
      part(0, 2.18, v + 0.066, 0.39, 0.123, 0.066, metal)
      part(0.039, 2.18, v + 0.109, 0.062, 0.042, 0.02, 0xffcb63, 'lit')
      part(0.813, 1.145, v + 0.162, 0.099, 0.315, 0.058, metal)
      for (let q of [-1, 1])
        part(0.813, 1.145 + q * 0.07, v + 0.202, 0.054, 0.047, 0.024, 0xffdfa3, 'lit')
    } else {
      // Distinctive tread nosings stop at the interactive stair transition.
      for (let j = 0; j < 7; j++) {
        const v = 0.88 - j * 0.28
        if (![-1, 1].every((q) => inPolygon(...point(q * 0.57, v), p))) continue
        part(0, 0.006, v, 1.11, 0.024, 0.263, 0x98958c, 'inside')
        part(0, 0.021, v + 0.093, 1.11, 0.008, 0.045, 0xf1ddb3)
      }
    }
  }
}
