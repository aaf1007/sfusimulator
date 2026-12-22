import { flightHeight, onFlight } from './flights.js'
// Site coordinates in metres. X follows the long axis east along the mall, Z runs south.
export let elevations
export function setTerrain(buffer) {
  elevations = new Int16Array(buffer)
}
export const clamp = (x, l = 0, h = 1) => Math.max(l, Math.min(h, x))
export const mix = (a, b, t) => a + (b - a) * t
export function terrain(x, z) {
  const u = clamp((x + 1500) / 4, 0, 669.999),
    v = clamp((z + 640) / 4, 0, 399.999)
  const i = (v | 0) * 671 + (u | 0),
    a = u % 1,
    b = v % 1
  // Same diagonal as the rendered terrain.
  const e = elevations
  return (
    (a + b < 1
      ? e[i] * (1 - a - b) + e[i + 1] * a + e[i + 671] * b
      : e[i + 672] * (a + b - 1) + e[i + 1] * (1 - b) + e[i + 671] * (1 - a)) * 0.01
  )
}

const exterior = new Map()
let cells = exterior
export const indoorBlocks = []
const key = (x, z) => Math.floor(x / 10) + Math.floor(z / 10) * 1024
function put(x, z, w, d, shape, kind = 'floors') {
  for (let u = Math.floor((x - w / 2 - 1) / 10); u <= Math.floor((x + w / 2 + 1) / 10); u++)
    for (let v = Math.floor((z - d / 2 - 1) / 10); v <= Math.floor((z + d / 2 + 1) / 10); v++) {
      const k = u + v * 1024
      if (!cells.has(k)) cells.set(k, { walls: [], floors: [], ceilings: [] })
      cells.get(k)[kind].push(shape)
    }
}
function registerBox(x, y, z, w, h, d, rot, kind) {
  const c = Math.cos(rot),
    s = Math.sin(rot)
  const shape = { x, z, c, s, w: w / 2, d: d / 2, min: y - h / 2, max: y + h / 2 }
  put(x, z, Math.abs(w * c) + Math.abs(d * s), Math.abs(d * c) + Math.abs(w * s), shape, kind)
  return shape
}
export function block(x, y, z, w, h, d, rot = 0) {
  const shape = registerBox(x, y, z, w, h, d, rot, 'walls')
  if (insidePlan) indoorBlocks.push(shape)
  return shape
}
// Exterior soffits limit headroom without adding an upper walking surface.
export function overhang(x, y, z, w, h, d, yaw = 0) {
  if (!insidePlan) return registerBox(x, y, z, w, h, d, yaw, 'ceilings')
}
// A jumper can approach low treads and eaves from the side with their
// head already above the underside. Check these on horizontal steps too.
export function lowCeiling(x, y, z, w, h, d, yaw = 0) {
  const ceiling = overhang(x, y, z, w, h, d, yaw)
  if (ceiling) ceiling.solidSides = true
}
// Follow an inclined member in short rises. One bounding box for the
// full span would block the space under the high end of a stair.
export function slopedBlock([x, y, z], [endX, endY, endZ], width, height = width) {
  const dx = endX - x,
    dy = endY - y,
    dz = endZ - z
  const count = Math.max(1, Math.ceil(Math.abs(dy) / 0.15))
  const length = Math.hypot(dx, dz) / count
  const angle = Math.atan2(dx, dz)
  const span = height + Math.abs(dy) / count
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count
    block(x + dx * t, y + dy * t, z + dz * t, width, span, length + width, angle)
  }
}
export function railBarrier(a, b, diameter, width = diameter) {
  const height = 1.33
  const centre = ([x, y, z]) => [x, y + (diameter - height) / 2, z]
  slopedBlock(centre(a), centre(b), width, height)
}
export function floor(x, z, w, d, y, dx = 0, dz = 0, thickness = 0, { secondary = false } = {}) {
  put(x, z, w, d, { x, z, w: w / 2, d: d / 2, y, dx, dz, thickness, secondary })
}
export function walkSurface(x, z, w, d, height) {
  put(x, z, w, d, { x, z, w: w / 2, d: d / 2, height })
}
// A walking height is constrained by the level the actor occupies. A
// second deck overhead must not teleport a walker to the upper surface.
// The default remains the highest deck, used when landing from flight.
export function footing(x, z, feet) {
  return floorAt(x, z, Number.isFinite(feet) ? feet + 2.1 : Infinity, true)
}
export function floorAt(x, z, limit = Infinity, walking = false) {
  if (insidePlan) return roomHeight(roomAt(x, z), x, z) + flightHeight(insidePlan.key, x, z)
  return exteriorFloor(x, z, limit, walking)
}
// Pinning an outdoor path from a classroom still needs the outdoor grid's height.
export function exteriorFloor(x, z, limit = Infinity, walking = false) {
  let best = -Infinity,
    upper = -Infinity
  const arr = exterior.get(key(x, z))?.floors
  if (arr)
    for (const q of arr) {
      const a = x - q.x,
        b = z - q.z
      // At Convocation Mall the grid follows the doors under the viewing
      // balcony. Players, cameras and explicit links use the actual decks.
      if (q.secondary && !walking && limit === Infinity) continue
      if (Math.abs(a) > q.w + 0.001 || Math.abs(b) > q.d + 0.001) continue
      const t = q.height ? q.height(x, z) : q.y + a * q.dx + b * q.dz
      if (t <= limit && t > best) best = t
      else if (walking && t > upper) upper = t
    }
  // Only step under a walkable slab where a lower deck has also
  // been specified. Solid plinths have no lower footpath.
  // At the uphill end of a paved walk the grass can cover the last
  // part of the slab. Keep feet and wheels on the exposed surface.
  return Math.max(terrain(x, z), best !== -Infinity ? best : upper)
}
function overlaps(q, x, z, radius) {
  const a = x - q.x,
    b = z - q.z
  return Math.abs(a * q.c - b * q.s) < q.w + radius && Math.abs(a * q.s + b * q.c) < q.d + radius
}
export const outdoorRadius = 0.264
const footClearance = 0.06
const heelReach = 0.04
export const groundSnap = 0.31
const maxStepDown = 1.61
const bodyHeight = 1.68
export const headHeight = 1.8
// Projecting ledges should stop a walking player at the same height as
// a jump. Indoor arches use the clearance of the room plans.
const standingHeight = () => (insidePlan ? bodyHeight : headHeight)
export function solid(x, y, z, r = 0.28, h = standingHeight(), lensY) {
  const cell = cells.get(key(x, z))
  if (!cell) return false
  if (h >= bodyHeight) {
    for (const q of cell.ceilings) {
      if (!q.solidSides) continue
      const gap = q.min - y
      if (gap > 0 && gap < headHeight - 1e-6 && overlaps(q, x, z, r)) return true
    }
  }
  for (const q of cell.walls) {
    if (y + footClearance >= q.max || y + h <= q.min) continue
    if (!overlaps(q, x, z, r)) continue
    // The strip below a camera ray can see through clear glass. The
    // lens itself must still clear the cap, including on sloping walks.
    if (q.glassTop) {
      const bottom = lensY === undefined ? y + footClearance : lensY - 0.08
      if (bottom >= q.glassTop(x, z)) continue
    }
    return true
  }
  return false
}
// A point probe can skip the tip of a wall even on a short diagonal.
// In wall coordinates the separating axes are the two sides of the box
// and the normal to the segment. Use the same clearance as solid().
export function crossesBox(q, midX, midZ, dx, dz, radius) {
  const a = midX - q.x,
    b = midZ - q.z
  const u = a * q.c - b * q.s,
    v = a * q.s + b * q.c
  const du = dx * q.c - dz * q.s,
    dv = dx * q.s + dz * q.c
  const w = q.w + radius,
    d = q.d + radius
  if (Math.abs(u) >= w + Math.abs(du) / 2 || Math.abs(v) >= d + Math.abs(dv) / 2) return false
  return (!dx && !dz) || Math.abs(u * dv - v * du) < w * Math.abs(dv) + d * Math.abs(du)
}
export function crossesWall({ x, y, z }, endX, endZ, radius) {
  const dx = endX - x,
    dz = endZ - z
  if (!dx && !dz) return solid(x, y, z, radius)
  const head = y + standingHeight()
  const midX = x + dx / 2,
    midZ = z + dz / 2
  // Walls are indexed with a metre of padding. Sample the buckets along
  // longer detours, testing the complete segment against each candidate.
  const count = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)))
  let previous
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count
    const bucket = key(x + dx * t, z + dz * t)
    if (bucket === previous) continue
    previous = bucket
    const walls = cells.get(bucket)?.walls
    if (!walls) continue
    for (const q of walls) {
      if (y + footClearance >= q.max || head <= q.min) continue
      if (crossesBox(q, midX, midZ, dx, dz, radius)) return true
    }
  }
  return false
}
// The guide and walking motor must agree on which ledges the player can cross.
export function canStep(p, x, z, floor, radius) {
  const step = floor - p.y
  // While rising, feet have to clear the front of the next tread.
  // Applying the walking allowance here lets a jump pass through its underside.
  if (!p.grounded && p.vy > 0 && step > footClearance) return false
  if (step > 0.274) return false
  if (p.grounded && step < -maxStepDown) {
    // Keep the drop guard when leaving a path. A jump can already have
    // landed on a planter above that drop. Let the player retrace it
    // while each step still has support within the motor's snap range.
    if (p.y - footing(p.x, p.z, p.y) <= maxStepDown) return false
    // A glancing landing can catch the edge of the body. Allow steps
    // back onto the ledge, but never move farther out over the drop.
    const reach = ledgeContact(p, radius)?.reach ?? heelReach
    if (supportHeight(x, z, p.y, reach) <= p.y - groundSnap) return false
  }
  return !solid(x, Math.max(floor, p.y), z, radius)
}
export function stepHeight(p, x, z, floor, radius) {
  if (canStep(p, x, z, floor, radius)) return p.y
  // A jump can land in the rain garden. Step up onto the low coping
  // from the water side only. The dry path still stops at the edge.
  if (!p.grounded || p.plan || p.ride) return
  const walls = cells.get(key(x, z))?.walls
  if (!walls) return
  for (const edge of walls) {
    if (!edge.basin || edge.max <= p.y || edge.max - p.y > 0.3) continue
    if (!overlaps(edge, x, z, radius) || !inPolygon(p.x, p.z, edge.basin)) continue
    if (!solid(x, edge.max, z, radius)) return edge.max
  }
}
// A jump can clear the side of a bench or planter. Its top must then
// support the same footprint until the player walks off the edge.
export function supportHeight(x, z, feet, radius) {
  let height = footing(x, z, feet)
  const walls = cells.get(key(x, z))?.walls
  if (walls)
    for (const q of walls) {
      if (q.max <= height || q.max > feet + footClearance) continue
      if (overlaps(q, x, z, radius)) height = q.max
    }
  return height
}
// The body is wider than a shoe. Measure the shortest step from its
// centre to the top actually supporting the player, in the wall's axes.
function ledgeContact({ x, z, y }, radius) {
  const walls = cells.get(key(x, z))?.walls
  if (!walls) return
  let best
  for (const q of walls) {
    if (q.max !== y || !overlaps(q, x, z, radius)) continue
    const u = (x - q.x) * q.c - (z - q.z) * q.s
    const v = (x - q.x) * q.s + (z - q.z) * q.c
    const a = clamp(u, -q.w, q.w) - u
    const b = clamp(v, -q.d, q.d) - v
    const gap = Math.max(Math.abs(a), Math.abs(b))
    if (gap < heelReach) return
    if (best && gap >= best.reach) continue
    // overlaps() excludes exact tangents. Allow walking parallel to the edge.
    best = { dx: a * q.c + b * q.s, dz: b * q.c - a * q.s, reach: Math.min(radius, gap + 1e-7) }
  }
  return best
}
// Settle a glancing landing at walking speed. The motor checks the step
// against the surrounding walls, just as it does for a manual step.
export function ledgeStep(p, radius, dt) {
  const drop = p.y - footing(p.x, p.z, p.y)
  // Walking off a low wall is allowed. Only pull the heels onto its
  // edge after the player stops, so a running jump can still clear it.
  if (drop <= footClearance || (drop <= maxStepDown && (p.vx || p.vz))) return
  const edge = ledgeContact(p, radius)
  if (!edge) return
  const scale = Math.min(1, (dt * 2) / Math.hypot(edge.dx, edge.dz))
  return { x: p.x + scale * edge.dx, z: p.z + scale * edge.dz }
}
// A jump needs the next underside overhead. A camera can also approach
// through a slab's edge, with its lens already above the underside.
function ceilingAt(x, z, from, radius = 0, includeSides = false) {
  let ceiling = Infinity
  const cell = cells.get(key(x, z))
  if (!cell) return ceiling
  for (const q of cell.floors) {
    if (!q.thickness || Math.abs(x - q.x) > q.w + radius || Math.abs(z - q.z) > q.d + radius) continue
    const top = q.y + (x - q.x) * q.dx + (z - q.z) * q.dz
    const bottom = top - q.thickness
    if (bottom < ceiling && (includeSides ? top : bottom) > from) ceiling = bottom
  }
  for (const q of cell.ceilings) {
    if (q.min < ceiling && (includeSides ? q.max : q.min) > from && overlaps(q, x, z, radius))
      ceiling = q.min
  }
  return ceiling
}
export const defaultCameraDistance = 4.21
// A player jumping under a deck and the trailing camera both need to
// respect the bottom of the structure, including non-walkable canopies.
export function overheadHeight(x, feet, z, radius) {
  const head = feet + 1.6
  let ceiling = ceilingAt(x, z, head, radius)
  const walls = cells.get(key(x, z))?.walls
  if (walls)
    for (const q of walls) {
      if (q.min > head && q.min < ceiling && overlaps(q, x, z, radius)) ceiling = q.min
    }
  return ceiling
}
// In a tight turn a column can cut across a long camera arm in one
// frame. Shorten the arm progressively as its sightline approaches a wall.
// Keep the hard limit for the lens and for line-of-sight tests.
const cameraReachPerMetre = 3.2
const pullInSpeed = 20
// Whether a velocity carries a sample away from the faces it lies outside.
const recedes = (q, u, v, side, end, vx, vz) =>
  (side > 0 && u * (vx * q.c - vz * q.s) > 0) || (end > 0 && v * (vx * q.s + vz * q.c) > 0)
// A sidestep carries each sample of the arm straight across it. Find how
// far a point moving that way travels, either way, before it meets a wall
// widened by a radius.
function crossing(q, a, b, ax, az, radius) {
  const u = a * q.c - b * q.s,
    v = a * q.s + b * q.c
  let near = -Infinity,
    far = Infinity
  for (const [at, step, half] of [
    [u, -az * q.c - ax * q.s, q.w + radius],
    [v, ax * q.c - az * q.s, q.d + radius],
  ]) {
    if (Math.abs(step) < 1e-9) {
      if (Math.abs(at) >= half) return [Infinity, Infinity]
      continue
    }
    const lo = (-half - at) / step,
      hi = (half - at) / step
    near = Math.max(near, Math.min(lo, hi))
    far = Math.min(far, Math.max(lo, hi))
  }
  if (near >= far) return [Infinity, Infinity]
  return [near >= 0 ? near : far > 0 ? 0 : Infinity, far <= 0 ? -far : near < 0 ? 0 : Infinity]
}
// Return how much of a sample's clearance from a wall a sidestep leaves
// once the body stands against it, less what a slight turn sweeps there,
// or -1 if the sidestep carries the sample to the wall first.
function sidestepRoom(q, x, z, clearance, { actor, ax, az, station }) {
  const [ahead, behind] = crossing(q, x - q.x, z - q.z, ax, az, 0.13)
  if (ahead < Infinity || behind < Infinity) {
    if (actor.y + footClearance >= q.max || actor.y + headHeight <= q.min) return -1
    const [stop, retreat] = crossing(q, actor.x - q.x, actor.z - q.z, ax, az, outdoorRadius)
    if (stop > ahead || retreat > behind) return -1
  }
  const a = actor.x - q.x,
    b = actor.z - q.z
  const side = Math.abs(a * q.c - b * q.s) - q.w - outdoorRadius,
    end = Math.abs(a * q.s + b * q.c) - q.d - outdoorRadius
  const free = side > 0 && end > 0 ? Math.sqrt(side * side + end * end) : Math.max(0, side, end)
  return clearance - free - 0.2 * station
}
function wallClearance(x, y, z, below, gap, riding, sweep = null) {
  // Over low walls the top edge matters more than the sides. Keep
  // the vertical margin short even at the far end of the camera arm.
  const spread = sweep?.spread ?? 0
  const verticalScale = riding ? 12 : spread ? 14 * spread : 1
  // Cell lists already extend a metre past every wall. A zoomed-out
  // turn can bring a more distant post into view from the next cell.
  const pad = Math.max(0, (gap + 0.13) * Math.SQRT2 - 1)
  for (let i = Math.floor((x - pad) / 10); i <= Math.floor((x + pad) / 10); i++) {
    for (let j = Math.floor((z - pad) / 10); j <= Math.floor((z + pad) / 10); j++) {
      const walls = cells.get(i + j * 1024)?.walls
      if (!walls) continue
      for (const q of walls) {
        let rise = Math.max(y - below + footClearance - q.max, q.min - y - 0.12) * verticalScale
        if (rise >= gap) continue
        const a = x - q.x,
          b = z - q.z
        const u = a * q.c - b * q.s
        const side = Math.abs(u) - q.w - 0.13
        if (side >= gap) continue
        const v = a * q.s + b * q.c
        const end = Math.abs(v) - q.d - 0.13
        if (end >= gap) continue
        if (q.glassTop) {
          // A clear view over the cap of a glass railing needs no extra margin.
          const above = y - 0.08 - q.glassTop(x, z)
          if (riding || spread) {
            if (above >= 0) continue
          } else rise = Math.max(rise, above)
        }
        // Outside a corner, measure to the corner itself. Extending both
        // faces of a post would pull the camera in on a clear diagonal.
        const horizontal =
          spread && side > 0 && end > 0 ? Math.sqrt(side * side + end * end) : Math.max(side, end)
        // A sidestep cannot carry the camera into a face we are
        // already moving away from. Keep the margin for turning.
        let edge = Math.max(rise, horizontal)
        if (sweep && spread > sweep.turn && horizontal > 0 && edge < gap) {
          const receding =
            recedes(q, u, v, side, end, sweep.actor.vx, sweep.actor.vz) &&
            recedes(q, u, v, side, end, sweep.vx, sweep.vz)
          if (receding) edge = Math.max(rise, horizontal * (spread / sweep.turn))
          else if (spread > sweep.motion) {
            // Near the player a sidestep either passes the wall or stops the
            // body against it first. In the room that leaves, keep only the
            // margins for motion and turning, never less than a reachable wall.
            const room = sidestepRoom(q, x, z, horizontal, sweep)
            if (room > 0) {
              sweep.held = Math.min(sweep.held, edge)
              edge = Math.max(edge, room * (spread / sweep.motion))
            }
          }
        }
        if (edge <= 0) return 0
        if (edge < gap) gap = edge
      }
    }
  }
  return gap
}

// How soon a point moving at (vx, vz) meets a wall that would stop the
// lens, if it does so within the horizon.
function contactTime(x, y, z, below, vx, vz, horizon) {
  const speed = Math.hypot(vx, vz)
  let travel = speed * horizon
  if (!(travel > 0)) return Infinity
  const pad = Math.max(0, travel + 0.13 - 1)
  let met = false
  for (let i = Math.floor((x - pad) / 10); i <= Math.floor((x + pad) / 10); i++) {
    for (let j = Math.floor((z - pad) / 10); j <= Math.floor((z + pad) / 10); j++) {
      const walls = cells.get(i + j * 1024)?.walls
      if (!walls) continue
      for (const q of walls) {
        if (y - below + footClearance > q.max || q.min > y + 0.12) continue
        if (q.glassTop && y - 0.08 >= q.glassTop(x, z)) continue
        const [ahead] = crossing(q, x - q.x, z - q.z, vz / speed, -vx / speed, 0.13)
        if (ahead < travel) {
          travel = ahead
          met = true
        }
      }
    }
  }
  return met ? travel / speed : Infinity
}

export function cameraDistance(
  origin,
  dir,
  length,
  belowLimit = 0.44,
  { riding = false, stairs = 0, following = null, dt = 0, turn = 0, spin = 0 } = {},
) {
  const level = Math.hypot(dir.x, dir.z) || 1
  const sweep = following && {
    actor: following,
    ax: dir.x / level,
    az: dir.z / level,
    vx: 0,
    vz: 0,
    turn: 0,
    station: 0,
    motion: 0,
    spread: 0,
    held: Infinity,
  }
  let strafe = 0
  let shortest = 0.05
  if (following) {
    // On the first frames of a sprint, velocity leads smoothed ground
    // speed. Start pulling in early, but ignore a stick held into a wall.
    const side = dir.z * following.vx - dir.x * following.vz
    const ahead = Math.max(0, Math.abs(side) - following.speed)
    strafe = Math.sign(side) * Math.min(following.speed * 5, Math.abs(side) + ahead)
    if (dt) shortest = Math.max(shortest, following.distance - pullInSpeed * dt)
  }
  let limit = length
  const steps = Math.ceil(length / 0.12)
  for (let i = 1; i <= steps; i++) {
    const t = Math.min(length, i * 0.12)
    const x = origin.x + dir.x * t,
      y = origin.y + dir.y * t,
      z = origin.z + dir.z * t
    // Keep a strip below the sightline clear of planter rims and rails.
    // Narrow it near the player so a low wall behind them still allows a view.
    const below = Math.min(belowLimit, 0.12 + t * 0.17)
    if (following) {
      const end = t - 0.22
      if (end >= limit) return limit
      // Turns sweep the far end faster. Also leave room for an abrupt
      // sidestep beside a post near the player, even from rest.
      sweep.turn = t / (length + 2.6)
      // A turn swings each sample across at its own speed. The turn may
      // stop at any moment, so also keep the margin for the sidestep alone.
      const swing = turn * t
      const across = strafe + swing * (dir.x * dir.x + dir.z * dir.z)
      const lateral = Math.max(Math.abs(strafe), Math.abs(across))
      sweep.vx = following.vx + dir.z * swing
      sweep.vz = following.vz - dir.x * swing
      const motion = Math.max(sweep.turn, lateral / pullInSpeed)
      sweep.station = t
      sweep.motion = motion
      sweep.held = Infinity
      // A sprint from rest is still gaining speed while a short arm pulls
      // in, so it needs less room there. A long arm needs room for about
      // sprinting speed against the pull-in speed.
      sweep.spread = Math.max(motion, Math.min(t / 1.2, 0.4, 0.15 * (limit - end)))
      const width = (limit - end) * sweep.spread
      const gap = wallClearance(x, y, z, below, width, false, sweep)
      // Only rate-limit the approach. Actual obstructions always stop
      // the lens immediately, including floors and ceilings below.
      if (gap === 0) return Math.max(0.05, end)
      if (gap < width) {
        // Room for a sidestep from rest can bring the camera in, but never
        // into a close-up. Settled and steady frames keep the same room,
        // so a view chosen with a settled camera holds once frames resume.
        // Standing still keeps a little more of the view. Walls the body
        // shields from a sidestep keep their full margins for motion.
        const closest = following.vx || following.vz ? 1.3 : 1.6
        const approach = Math.max(closest, end + gap / sweep.spread)
        const reach = Math.min(approach, end + Math.min(gap, sweep.held) / motion)
        limit = Math.min(limit, Math.max(shortest, reach))
      }
      // A quick turn can swing part of the arm into a post sooner than the
      // usual pull-in brings the lens past it. If this frame's swing gets
      // there first, share the pull over the frames left before contact,
      // up to a step the eye can follow.
      if (spin && dt) {
        const lose = following.distance - end
        const horizon = lose / pullInSpeed - dt
        if (horizon > 0) {
          const spun = spin * t
          const meet = contactTime(x, y, z, below, dir.z * spun, -dir.x * spun, horizon)
          const share = lose / (Math.max(1, Math.ceil(meet / dt)) + 1)
          if (share > pullInSpeed * dt)
            limit = Math.min(limit, following.distance - Math.min(0.6, share))
        }
      }
    } else if (riding || stairs) {
      const remaining = (limit - t + 0.22) / cameraReachPerMetre
      if (remaining <= 0) return limit
      const gap = wallClearance(x, y, z, below, remaining, riding)
      if (gap < remaining) {
        const reach = t - 0.22 + gap * cameraReachPerMetre
        // Blend out on the landing. The hard test below still stops the lens at the wall.
        limit = riding
          ? Math.max(0.05, reach)
          : Math.min(limit, Math.max(0.84, reach + (1 - stairs) * length))
      }
    }
    if (
      (!following && !riding && solid(x, y - below, z, 0.13, below + 0.12, y)) ||
      y < floorAt(x, z, origin.y + 0.25) + 0.14 ||
      y + 0.14 >= ceilingAt(x, z, y - 0.14, 0.09, true)
    )
      return Math.min(limit, Math.max(0.05, t - (stairs ? 0.12 : 0.22)))
  }
  return limit
}

// Plans are immutable. Bin long perimeter rings into two-metre strips,
// then apply the same even-odd test to just the candidate edges. Keeping
// both endpoints preserves the boundary convention at exact vertices.
const strips = new WeakMap()
function indexRing(p) {
  const rows = new Map()
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i],
      b = p[j]
    if (a[1] === b[1]) continue
    const first = Math.floor(Math.min(a[1], b[1]) * 0.5),
      end = Math.ceil(Math.max(a[1], b[1]) * 0.5)
    for (let k = first; k < end; k++) {
      if (!rows.has(k)) rows.set(k, [])
      rows.get(k).push(a, b)
    }
  }
  strips.set(p, rows)
  return rows
}
function crosses(x, z, p, q) {
  const b = p[1],
    d = q[1]
  return b > z !== d > z && x < p[0] + ((z - b) * (q[0] - p[0])) / (d - b)
}
export function inPolygon(x, z, rings) {
  let inside = false
  for (const p of rings) {
    if (p.length >= 32) {
      const edges = (strips.get(p) || indexRing(p)).get(Math.floor(z * 0.5))
      if (edges)
        for (let i = 0; i < edges.length; i += 2) {
          if (crosses(x, z, edges[i], edges[i + 1])) inside = !inside
        }
    } else
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        if (crosses(x, z, p[i], p[j])) inside = !inside
      }
  }
  return inside
}
let insidePlan = null
export function setInside(zone) {
  indoorBlocks.length = 0
  insidePlan = zone
  cells = zone ? new Map() : exterior
}
// A floor viewed through an exterior window keeps its spatial index
// parked until the player enters. Outdoor collision remains authoritative.
export function suspendInside() {
  const plan = insidePlan,
    indoor = cells
  insidePlan = null
  cells = exterior
  return () => {
    insidePlan = plan
    cells = indoor
  }
}
export function roomAt(x, z, zone = insidePlan) {
  return zone?.rooms.find(
    (r) => Math.abs(x - r.mid[0]) < 42 && Math.abs(z - r.mid[1]) < 42 && inPolygon(x, z, r.p),
  )
}
export function insidePlanBounds(x, z, zone = insidePlan) {
  return (
    !zone ||
    onFlight(zone.key, x, z) ||
    roomAt(x, z, zone) ||
    zone.halls.some((h) => inPolygon(x, z, h)) ||
    zone.rooms.some((r) =>
      (r.doors || [r.door]).some(([dx, dz, a, w]) => {
        const u = x - dx,
          v = z - dz
        return (
          Math.abs(u * Math.sin(a) + v * Math.cos(a)) < 0.24 &&
          Math.abs(u * Math.cos(a) - v * Math.sin(a)) < w
        )
      }),
    )
  )
}
// The stepped floor uses the same individual arcs as the seats. In Images
// Theatre the side banks have a tighter radius, joined across each aisle.
export function arcDepth([z, k], x) {
  if (k.length === 1) return z - k[0] * x * x
  const [centre, side, advance] = k
  x = Math.abs(x)
  if (x <= 3.6) return z - centre * x * x
  if (x >= 5.15) return z + advance - side * x * x
  return z + mix(-centre * 3.6 ** 2, advance - side * 5.15 ** 2, (x - 3.6) / 1.55)
}
export function roomHeight(room, x, z) {
  if (!room) return insidePlan?.deck || 0
  if (!room.fit[5]) return 0
  const [ox, oz, r, , , rise, rows] = room.fit
  const d = (x - ox) * Math.sin(r) + (z - oz) * Math.cos(r)
  let h = room.offset || 0
  if (room.arcs) {
    const u = (x - ox) * Math.cos(r) - (z - oz) * Math.sin(r)
    if (room.passage && Math.abs(u) >= room.passage[0] && d >= room.passage[1]) return 0
    let next = arcDepth(room.arcs[room.arcs.length - 1], u)
    for (let i = room.arcs.length - 2; i >= 0; i--) {
      const row = arcDepth(room.arcs[i], u)
      if (d >= (row + next) * 0.5) break
      h -= rise
      next = row
    }
    return h
  }
  for (let i = 1; i < rows.length; i++) if (d < rows[i][0] - 0.51) h -= rise
  return h
}
