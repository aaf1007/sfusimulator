import { social, onSocial, towardLevel, currentFlight, stairPoint, onTurn } from './flights.js'
import * as T from 'three'
import { scene, canvasMap, PI } from './kit.js'
import {
  floorAt,
  footing,
  stepHeight,
  supportHeight,
  clamp,
  inPolygon,
  crossesWall,
  insidePlanBounds,
  outdoorRadius,
} from './space.js'
import { walkGrid, wingAt, wingFor } from './inside.js'
import { elevatorStop } from './elevators.js'
import { inPassage } from './underpasses.js'
import { canUseTransportLift, transportLift, transportStopAt } from './transport-lift.js'
import { nearest, position as gridPoint, route, routeToDoor, sample } from './navigation.js'

const rejoinDistance = 2.53
const liftCost = 12
const levelTolerance = 1.84
const distance = ([x, z], [u, v]) => Math.hypot(x - u, z - v)
function pathLength(points) {
  let metres = 0
  for (let i = 1; i < points.length; i++) metres += distance(points[i - 1], points[i])
  return metres
}
function trail() {
  const marks = new T.Group()
  scene.add(marks)
  const dots = new T.InstancedMesh(
    new T.CircleGeometry(1, 16),
    new T.MeshBasicMaterial({ color: 0xfff4ed, depthWrite: false, transparent: false }),
    72,
  )
  dots.frustumCulled = false
  const centers = new T.InstancedMesh(
    dots.geometry,
    new T.MeshBasicMaterial({ color: 0xc30025, depthWrite: false }),
    72,
  )
  centers.frustumCulled = false
  centers.renderOrder = 4
  const map = canvasMap(160, 184, (ctx) => {
    ctx.fillStyle = '#b81131'
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.arc(80, 72, 60, 0.83, PI - 0.83, true)
    ctx.lineTo(80, 170)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(80, 72, 19, 0, 2 * PI)
    ctx.fillStyle = 'white'
    ctx.fill()
  })
  const flag = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }))
  flag.name = 'Walking destination'
  flag.center.set(0.5, 0)
  marks.add(dots, centers, flag)
  marks.visible = false
  const t = new T.Object3D()
  function draw(points, indoor, remaining, level, door, destinationY) {
    if (points.length < 2) {
      marks.visible = false
      return
    }
    marks.visible = true
    const spacing = indoor ? 0.51 : 1.25,
      size = indoor ? 0.069 : 0.13
    let count = 0,
      current = 0,
      next = spacing * 1.08
    for (let i = 1; i < points.length && current < (indoor ? 15 : 47); i++) {
      const [u, v] = points[i - 1],
        [x, z] = points[i]
      const d = distance(points[i - 1], points[i])
      while (next <= current + d && count < 72) {
        const q = (next - current) / d,
          px = u + (x - u) * q,
          pz = v + (z - v) * q
        level = footing(px, pz, level)
        const y = level + 0.069
        t.position.set(px, y, pz)
        t.rotation.set(-PI / 2, 0, 0)
        t.scale.setScalar(size)
        t.updateMatrix()
        dots.setMatrixAt(count, t.matrix)
        t.scale.multiplyScalar(0.64)
        t.position.y += 0.009
        t.updateMatrix()
        centers.setMatrixAt(count, t.matrix)
        next += spacing
        count++
      }
      current += d
    }
    dots.count = centers.count = count
    dots.instanceMatrix.needsUpdate = centers.instanceMatrix.needsUpdate = true
    const [x, z] = points.at(-1),
      factor = clamp(remaining * 0.037, indoor ? 0.36 : 0.56, 2.2)
    flag.visible = remaining < 95
    // Anchor an entrance pin to the door, below the lettering on the transom.
    const height = door ? door.y + 1.08 : (destinationY ?? floorAt(x, z)) + (indoor ? 1.31 : 1.95)
    flag.position.set(x, height, z)
    flag.scale.set(factor, factor * 1.15, 1)
  }
  return {
    draw,
    hide: () => {
      marks.visible = false
    },
  }
}
// A sprint can cross a turn between HUD updates. Test the short segment
// just walked, so the arrow doesn't lead the player back to the same dot.
function crossed(p, [x, z], radius) {
  if (!p.path) return false
  const [a, b] = p.path[0]
  const dx = p.x - a,
    dz = p.z - b
  const length2 = dx * dx + dz * dz
  if (length2 < radius * radius || length2 > 1) return false
  const t = ((x - a) * dx + (z - b) * dz) / length2
  return t > 0 && t < 1 && Math.hypot(a + t * dx - x, b + t * dz - z) < radius
}

function advance(p, path) {
  const pos = [p.x, p.z]
  let min = Infinity,
    first = 1,
    via = 0
  for (let k = 1; k < Math.min(p.plan ? 2 : 9, path.length); k++) {
    // Rejoin a nearby turn, but never skip the entire return staircase
    // where the viewing balcony is directly over the lower arcade.
    if (k > 1) {
      via += distance(k === 2 ? pos : path[k - 2], path[k - 1])
      if (via > rejoinDistance) break
    }
    const [u, v] = path[k - 1],
      [a, b] = path[k],
      x = a - u,
      z = b - v,
      len = x * x + z * z
    const dot = clamp(((p.x - u) * x + (p.z - v) * z) / (len || 1))
    const d = Math.hypot(p.x - u - x * dot, p.z - v - z * dot)
    if (d < min) {
      min = d
      first = k
    }
  }
  // Keep a full indoor cell of tolerance while braking at a tight turn.
  // Shrinking it mid-turn can send the player back across the doorway.
  const range = p.plan ? 0.16 : clamp(p.speed * 0.04, 0.14, 0.26)
  while (
    first < path.length - 1 &&
    (distance(pos, path[first]) < range || (first === 1 && crossed(p, path[first], range)))
  ) {
    if (blockedAhead(p, path[first + 1])) break
    first++
  }
  if (first > 1) path.splice(0, first - 1)
  return min
}
// A small sideways drift can leave a table or door jamb between the
// player and the next dot even when they are still very close to the line.
function blockedAhead(p, [x, z], limit = 0.15) {
  const d = Math.hypot(x - p.x, z - p.z)
  if (d < 0.001) return false
  if (p.plan) {
    const t = Math.min(1, limit / d)
    if (crossesWall(p, p.x + (x - p.x) * t, p.z + (z - p.z) * t, 0.244)) return true
  }
  // A longer trip back to the path can include stepping onto a low rim
  // and coming down on the far side. Keep its simulated feet off the player.
  const walker =
    p.plan || limit <= 0.15
      ? p
      : { x: p.x, z: p.z, y: p.y, grounded: p.grounded, ride: p.ride }
  for (let step = 0.01; step < limit; step += 0.04) {
    const t = Math.min(1, step / d)
    const u = p.x + (x - p.x) * t,
      v = p.z + (z - p.z) * t
    if (p.plan) {
      if (!insidePlanBounds(u, v)) return true
    } else {
      const y = footing(u, v, walker.y)
      const feet = stepHeight(walker, u, v, y, outdoorRadius)
      if (feet === undefined) return true
      if (walker !== p) {
        walker.x = u
        walker.z = v
        walker.y = supportHeight(u, v, feet, outdoorRadius)
      }
    }
    if (t === 1) break
  }
  return false
}
// When a tight turn lines up with a door jamb, the next long segment can
// be blocked from either side of the opening. Aim just inside the doorway
// so a sprint doesn't bounce back and forth across its centre.
function leadTurn(p, points) {
  const [start, turn, end] = points
  if (!end || distance(start, turn) > 0.27 || !blockedAhead(p, end)) return
  const length = distance(turn, end)
  for (let step = Math.min(0.16, length); step >= 0.04; step *= 0.5) {
    const t = step / length
    const aim = [turn[0] + (end[0] - turn[0]) * t, turn[1] + (end[1] - turn[1]) * t]
    if (!blockedAhead(p, aim, 0.48)) {
      points[1] = aim
      return
    }
  }
}
// The ribbon normally starts at the player and skips the centre of the
// first grid cell. Keep that cell when it takes us clear of a corner.
function fromPlayer(g, p, target, line = route(g, p, target)) {
  // A jump can leave the player outside the walk grid. A route from
  // the nearest cell is no help if that cell is across a wall or railing.
  if (
    !p.plan &&
    p.grounded &&
    !g.data[sample(g, p.x, p.z)] &&
    (!line.length || blockedAhead(p, line[0], 2.5))
  ) {
    const start = nearest(g, p.x, p.z, 8, 0, (i) => !blockedAhead(p, gridPoint(g, i), 12))
    if (start) {
      const [x, z] = gridPoint(g, start)
      const detour = route(g, { x, y: floorAt(x, z), z }, target)
      if (detour.length) return [[p.x, p.z], ...detour]
    }
  }
  if (line.length < 2 || !blockedAhead(p, line[1])) return line
  // At an angled corner even the nearest cell can be behind the wall.
  // Rejoin the grid on the player's side before following the next segment.
  if (blockedAhead(p, line[0])) {
    const part = g.parts?.[sample(g, ...line[0])]
    const start = nearest(g, p.x, p.z, 1.5, part, (i) => !blockedAhead(p, gridPoint(g, i), 1.51))
    if (start) {
      const [x, z] = gridPoint(g, start)
      const detour = route(g, { x, y: p.y, z }, target)
      if (detour.length) line = detour
    }
  }
  line.unshift([p.x, p.z])
  return line
}
function connectedPath(g, p, target, stairs) {
  const current = currentFlight(p)
  const line = !current
    ? fromPlayer(g, p, target)
    : current === stairs
      ? [[p.x, p.z]]
      : route(g, stairPoint(current, p.level, p), target)
  if (current && current !== stairs && line.length) {
    if (current.turn && onTurn(current, p)) {
      const back = stairPoint(current, p.level, p, true)
      line.unshift([back.x, back.z])
    }
    line.unshift([p.x, p.z])
  }
  if (stairs && line.length) {
    const out = stairPoint(stairs, p.level, p, true)
    if (current !== stairs) line.push([target.x, target.z])
    if (!stairs.turn || current !== stairs || !onTurn(stairs, p)) line.push([out.x, out.z])
    if (stairs.turn) {
      const far = stairPoint(stairs, p.level === stairs.bottom ? stairs.top : stairs.bottom, p, true)
      line.push([far.x, far.z])
    }
  }
  if (
    current === social &&
    onSocial(p.x, p.z) &&
    Math.abs(p.x - social.x) > social.width * 0.49 &&
    line.length > 1
  ) {
    const x = social.x + Math.sign(p.x - social.x) * social.width * 0.243
    line.splice(1, 0, [x, 82.442])
    if (p.z > 83 && p.x > -93) line.splice(1, 0, [-92.11, 82.479])
    else if (p.z < 82.197) line.splice(1, 0, [p.x, 82.442])
  }
  return line
}

// Compare both walks to the lift with the continuous route. Its three
// stops share a map coordinate, but are on separate pedestrian networks.
// Keep this out of route(): riders and background walkers need a path
// they can traverse without opening a floor chooser.
function liftTrip(g, p, target, walk) {
  if (!g?.bridges || !canUseTransportLift(p)) return
  const stops = transportLift.stops
  const across = (a) => Math.hypot(a.x - stops[0].x, a.z - stops[0].z)
  // Avoid extra searches unless the lift could save at least a few
  // seconds, even with an unobstructed path to and from the car.
  const limit = walk.length ? pathLength(walk) - liftCost : Infinity
  if (across(p) + across(target) >= limit) return

  function shortest(point, routeFor, budget) {
    let best
    const lowerBound = across(point)
    if (lowerBound >= budget) return
    const here = transportStopAt(point)
    const candidates = here ? [here, ...stops.filter((stop) => stop !== here)] : stops
    for (const stop of candidates) {
      if (stop === here && lowerBound < stop.arrivalRadius)
        return { stop, line: [[point.x, point.z], [stop.x, stop.z]], metres: lowerBound }
      const line = routeFor(stop)
      if (line.length < 2) continue
      const metres = pathLength(line)
      if (metres >= budget) continue
      best = { stop, line, metres }
      if (metres <= lowerBound + 0.75) break
      budget = metres
    }
    return best
  }
  const board = shortest(p, (stop) => fromPlayer(g, p, stop), limit - across(target))
  if (!board) return
  const leave = shortest(target, (stop) => route(g, stop, target), limit - board.metres)
  if (!leave || board.stop === leave.stop) return
  return { from: board.stop, to: leave.stop, path: board.line, metres: board.metres + leave.metres }
}

// A player in the corridor or on the other side of a partition can be
// within a step of the pin. Service desks use a stop on the visitor side.
function reachedArea(p, { area, x, z }) {
  if (inPolygon(x, z, area.p) && !inPolygon(p.x, p.z, area.p)) return false
  return !crossesWall(p, x, z, 0.06)
}

export function guidance(game, atlas, outside) {
  const { p } = game,
    markers = trail()
  let active,
    activeLevel,
    wasFlying,
    liftAvailable,
    transfer,
    activeDoor,
    entrances,
    selectedLeg,
    path = [],
    recheck = 0
  // Use the connected hall outlines for unloaded floors. Rooms and labels
  // outside the corridor polygon belong to the main landing by default.
  function hall(level, point) {
    const plan = atlas.indoors[level],
      polys = plan.halls
    if (polys.length < 2) return polys[0]
    if (point.room) {
      const [x, z, a] = point.room.door
      point = { x: x + Math.sin(a) * 0.61, z: z + Math.cos(a) * 0.61 }
    }
    return (
      polys.find((q) => inPolygon(point.x, point.z, q)) ||
      polys.find((q) => inPolygon(...plan.spawn, q)) ||
      polys[0]
    )
  }
  function nextLeg(pin) {
    const stations = p.plan.code === pin.code && p.level !== pin.level ? wingAt(p.x, p.z).stations : []
    const distance = (s) => Math.hypot(p.x - s.x, p.z - s.z)
    const here = stations.find(
      (s) => s.lift?.levels.includes(pin.level) && (p.hint?.target === s || distance(s) < 0.36),
    )
    if (here) return { station: here, stop: pin.level }

    const walk = towardLevel(p.level, pin.level, p, pin, hall)
    if (walk) return walk
    // On a floor with no continuous stair route, lead the player to a
    // working chooser in their wing. Prefer a direct car, then a connection.
    const choices = [...stations].sort((a, b) => distance(a) - distance(b))
    let connection
    for (const station of choices) {
      if (!station.lift) continue
      const stop = elevatorStop(station.lift, p.level, pin.level)
      if (stop === pin.level) return { station, stop }
      if (stop) connection ??= { station, stop }
    }
    if (connection) return connection
    const station = choices.find((s) => !s.lift)
    return station ? { station, stop: pin.level } : false
  }
  function reset() {
    markers.hide()
    active = activeDoor = selectedLeg = transfer = null
    p.path = null
    path = []
    recheck = 0
  }
  // A pin directly below a deck can still be a long walk away.
  // Only trace short, vertically separated previews while someone types.
  // Previewing a route must leave the active pin and ribbon alone.
  function outdoorDistance(pin) {
    const across = Math.hypot(pin.x - p.x, pin.z - p.z)
    const rise = (pin.y ?? floorAt(pin.x, pin.z)) - p.y
    if (outside && p.mode !== 'fly' && across <= 50 && Math.abs(rise) >= levelTolerance) {
      const points = fromPlayer(outside, p, pin)
      if (points.length > 1) {
        points[0] = [p.x, p.z]
        const ride = liftTrip(outside, p, pin, points)
        if (ride) return { metres: Math.ceil(ride.metres), elevator: ride.to.number }
        const metres = Math.ceil(pathLength(points))
        if (metres > across && metres >= Math.abs(rise)) return { metres, walk: true }
      }
    }
    return { metres: Math.hypot(across, rise), walk: false }
  }
  // A multi-source grid search cannot distinguish an entrance in the
  // parkade from one on the plaza above it. Compare the actual approaches,
  // including the two walking legs of a ride on the bus island lift.
  function stackedApproach() {
    let best
    for (const { door, inside } of entrances) {
      const line = fromPlayer(outside, p, door)
      const ride = liftTrip(outside, p, door, line)
      if (!ride && !line.length) continue
      const metres = ride ? ride.metres + liftCost : pathLength(line)
      const cost = metres + inside - (door === activeDoor ? rejoinDistance : 0)
      if (!best || cost < best.cost) best = { door, line, ride, cost }
    }
    return best
  }
  // On a detour, keep the current door if the walks are nearly tied.
  // Only trace the previous route if even the straight line could win.
  function retainDoor({ door, line }) {
    const current = { door, line: fromPlayer(outside, p, door, line) }
    if (!activeDoor || activeDoor === door) return current
    const limit = pathLength(current.line) + rejoinDistance
    if (Math.hypot(activeDoor.x - p.x, activeDoor.z - p.z) > limit) return current
    const previous = fromPlayer(outside, p, activeDoor)
    if (!previous.length || pathLength(previous) > limit) return current
    return { door: activeDoor, line: previous }
  }
  function approach(pin) {
    const fallback = () => ({ door: activeDoor ?? atlas.closestDoor(pin.level, p.x, p.z, pin) })
    if (entrances.length === 1) return { door: entrances[0].door }
    if (!outside || p.mode === 'fly' || !entrances.length) return fallback()
    if (entrances.some(({ door }) => inPassage(door))) return stackedApproach() ?? fallback()
    const plan = routeToDoor(outside, p, entrances)
    if (!plan) return fallback()

    const { door, line } = retainDoor(plan)
    return { door, line, ride: line.length ? liftTrip(outside, p, door, line) : null }
  }
  function deviation() {
    return path.length > 1 ? advance(p, path) : Infinity
  }
  function run(pin) {
    if (!pin) {
      if (active) reset()
      return null
    }
    const flying = p.mode === 'fly'
    const walking = canUseTransportLift(p)
    const atCar = p.hint?.target?.lift === transportLift && transportStopAt(p)
    if (
      active !== pin || activeLevel !== p.level || wasFlying !== flying || liftAvailable !== walking ||
      (transfer && atCar && transfer.from !== atCar)
    ) {
      reset()
      active = pin
      activeLevel = p.level
      wasFlying = flying
      liftAvailable = walking
      entrances = !p.plan && pin.level ? atlas.doorsFor(pin.level, pin) : []
    }
    function prompt(title, act) {
      p.path = null
      markers.hide()
      return { title, act }
    }
    function changeFloor() {
      if (pin.code !== p.plan.code) return prompt('Go outside', 'exit')
      return prompt('Switch to ' + atlas.index.get('floor/' + pin.level).title, 'levels')
    }
    let heading = pin.title,
      target = pin,
      stairs
    // Two parts of the same floor can connect only via another level.
    // Reaching the intervening stairs is still part of the walk.
    const split = p.level === 'AQ-04' || p.level === 'SWH-100' || p.level === 'TASC2-9000'
    const sameWing =
      (pin.level ?? null) === p.level && (!split || hall(p.level, p) === hall(p.level, pin))
    const position = [p.x, p.z]
    let error = deviation()
    if (!p.plan && pin.level) {
      // Reconsider the entrance after a detour. A usable door already
      // in reach takes priority, even between scheduled route checks.
      const here = p.hint?.type === 'door' ? p.hint.target : null
      const enter = here && entrances.some(({ door }) => door === here)
      const offRoute = error > rejoinDistance && performance.now() > recheck
      if (!activeDoor || (here !== activeDoor && (enter || offRoute))) {
        const plan = enter ? { door: here } : approach(pin)
        activeDoor = plan.door
        transfer = plan.ride
        path = transfer?.path ?? plan.line ?? []
        error = deviation()
        recheck = 0
      }
      target = activeDoor || pin
      heading = activeDoor?.gallery
        ? 'AQ entrance (4000)'
        : (activeDoor?.guideName || pin.code) + ' entrance'
    } else if (p.plan) {
      if (!pin.level) return prompt('Go outside', 'exit')
      if (!sameWing) {
        // Offer a direct ride when someone stops at an elevator. Walking
        // past the button on a stair route should leave the ribbon intact.
        const lift = p.hint?.target?.lift
        if (p.level !== pin.level && lift?.levels.includes(pin.level) && Math.hypot(p.vx, p.vz) < 0.12)
          return prompt('Elevator to ' + atlas.index.get('floor/' + pin.level).title, 'interact')
        selectedLeg ??= nextLeg(pin)
        if (!selectedLeg) return changeFloor()
        if (selectedLeg.station) {
          const { station, stop } = selectedLeg
          target = station
          const floor = atlas.index.get('floor/' + stop).title
          const access = station.lift
            ? 'Elevator'
            : station.type === 'terrace' ? 'Roof access' : 'Stairs'
          heading = access + ' to ' + floor
          if (p.hint?.target === station) return prompt(heading, 'interact')
          if (Math.hypot(p.x - station.x, p.z - station.z) < 0.26) return changeFloor()
        } else if (selectedLeg.peer) {
          if (p.hint?.target === selectedLeg)
            return prompt('Continue to ' + selectedLeg.peer.label, 'interact')
          target = selectedLeg.point
          heading = 'To ' + selectedLeg.peer.name
        } else {
          stairs = selectedLeg
          target = stairPoint(stairs, p.level, p)
          const goingUp = stairs.bottom === p.level
          heading =
            (goingUp ? 'Up' : 'Down') +
            ' to ' +
            atlas.indoors[goingUp ? stairs.top : stairs.bottom].level
        }
      } else {
        const wing = wingFor(pin)
        // Treads are outside the same-floor path grid. Compare the wing at
        // the next landing while a person is finishing a descent.
        const flight = currentFlight(p),
          at = flight ? stairPoint(flight, p.level, p) : p
        if (wing !== wingAt(at.x, at.z)) return prompt('Switch to ' + wing.title.toLowerCase(), 'levels')
        if (pin.room) {
          if (pin.room === p.room) return { arrived: true }
          const [x, z, a] = pin.room.door
          target = { x: x - 0.51 * Math.sin(a), z: z - 0.51 * Math.cos(a) }
        } else if (pin.area) {
          // A geometric centre can be in a bookshelf, a display case or a pool.
          target = wing.areas.find((q) => q.area === pin.area) || pin
        } else target = wing
      }
    }
    const direct = Math.hypot(p.x - target.x, p.z - target.z)
    const reach =
      p.plan || flying || Math.abs(p.y - (target.y ?? floorAt(target.x, target.z))) < levelTolerance
    const radius = pin.arrivalRadius ?? (p.plan ? 1.85 : 3.05)
    // The parking aisle can be close enough in plan while a railing
    // still separates the player from the marked classroom entrance.
    const atDoor = !pin.entrance || flying || p.hint?.target === pin.entrance
    // The plan changes partway up a flight. Wait for the actual landing.
    if (
      sameWing && reach && atDoor && !pin.room && direct < radius &&
      !currentFlight(p) && (!pin.area || reachedArea(p, target))
    )
      return { arrived: true }
    let next = [target.x, target.z],
      metres = direct
    if (flying) {
      markers.hide()
      path = []
      p.path = null
    } else {
      const g = p.plan ? walkGrid : outside
      if (
        g &&
        performance.now() > recheck &&
        (error > (p.plan ? 0.76 : rejoinDistance) || (p.grounded && blockedAhead(p, path[1])))
      ) {
        path = p.plan ? connectedPath(g, p, target, stairs) : fromPlayer(g, p, target)
        transfer = p.plan ? null : liftTrip(g, p, target, path)
        if (transfer) path = transfer.path
        recheck = performance.now() + (path.length > 1 ? 560 : 2500)
      }
      if (transfer) {
        target = transfer.from
        heading = 'Elevator to Level ' + transfer.to.number
        if (atCar === transfer.from) return prompt(heading, 'interact')
      }
      if ((stairs || selectedLeg?.station) && !path.length) return changeFloor()
      if (path.length > 1) {
        const pts = [position, ...path.slice(1)]
        if (p.plan) leadTurn(p, pts)
        metres = pathLength(pts)
        next = pts[1]
        p.path = pts
        markers.draw(pts, !!p.plan, metres, p.y, transfer ? null : activeDoor, p.plan ? undefined : target.y)
      } else {
        p.path = null
        markers.hide()
      }
    }
    const angle = p.yaw - Math.atan2(p.x - next[0], p.z - next[1])
    return { title: heading + ' · ' + Math.max(1, Math.ceil(metres)) + ' m', angle, target }
  }
  return { run, reset, outdoorDistance, hide: markers.hide, recommendedStop: () => transfer?.to }
}
