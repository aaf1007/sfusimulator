import { mount, rackNearby, steer, rollsThrough } from './riding.js'
import { canUseTransportLift, transportLift, transportStopAt } from './transport-lift.js'
import { boardIn } from './boards.js'
import { doorBetween } from './doors.js'
import { component, nearest, position } from './navigation.js'
import { balconyAt, onSquareGallery, stadiumRoof, inSouthCorridor } from './underpasses.js'
import { strideLength } from './gait.js'
import { nearPassage, shrumConcourse } from './passages.js'
import { crossFlight, currentFlight, onFlight, onSocialLanding } from './flights.js'
import { benches } from './garden.js'
import { PI, TAU, V, scene } from './kit.js'
import {
  floorAt,
  exteriorFloor,
  footing,
  stepHeight,
  outdoorRadius,
  supportHeight,
  ledgeStep,
  groundSnap,
  overheadHeight,
  headHeight,
  terrain,
  solid,
  crossesWall,
  cameraDistance,
  defaultCameraDistance,
  insidePlanBounds,
  inPolygon,
  roomAt,
  clamp,
  mix,
} from './space.js'
import {
  nearestSeat,
  arrival,
  validSpot,
  walkGrid,
  visitRoom,
  roomName,
  landings,
  wingAt,
  lobby,
} from './inside.js'
import { levelName } from './atlas.js'
import { entrances } from './mall.js'
import { stops } from './transit.js'
import { student, seatedEye, standingEye, tagHeight } from './student.js'
import { indoorOrbit, seesPlayer, stairOffset, studentInView, viewPastStudents } from './player-view.js'

const north = -415,
  south = 735,
  west = -1200,
  east = 933
const pi = PI,
  delta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b))
const eye = 1.602
const followHeight = 1.27
// A pillar passed mid-turn frees the arm at once. Let it out gradually.
const releaseSpeed = 16
const indoorRadius = 0.244
const ease = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt))
const viewDir = new V(),
  focus = new V()
const drag = (p, x, z) => Math.hypot(x - p.x, z - p.z)
const yawTo = (x, z, a, b) => Math.atan2(x - a, z - b)
// When a bench and a doorway are close together the nearby seat wins
// unless the player is closer to the door. Leave a small bias for entries.
export function outdoorInteraction(p) {
  const { x, z } = transportLift
  if (
    p.x > x &&
    drag(p, x, z) < 2.52 &&
    canUseTransportLift(p) &&
    transportStopAt(p) &&
    !crossesWall(p, x + 0.31, z, 0.045)
  ) {
    return { type: 'levels', text: 'Elevator · Choose floor', target: { x, z, lift: transportLift } }
  }
  let hint = null,
    range = 1.495
  for (const b of benches) {
    if (Math.abs(p.x - b.x) > range || Math.abs(p.z - b.z) > range || Math.abs(b.y - 1.18 - p.y) >= 0.42)
      continue
    const dist = drag(p, b.x, b.z)
    if (dist < range) {
      range = dist
      hint = { type: 'seat', text: b.stadium || b.desk ? 'Take a seat' : 'Sit on bench', target: b }
    }
  }
  range = hint ? range + 0.321 : 3.36
  for (const a of entrances) {
    if (Math.abs(p.y - a.y) > 1.52) continue
    const d = drag(p, a.x, a.z)
    // A raised porch can be within reach from the wrong side of a rail.
    if (d < range && (!a.onLanding || a.onLanding(p))) {
      range = d
      hint = { type: 'door', text: 'Enter ' + a.title.split(/\s+\//)[0], target: a }
    }
  }
  for (const a of stops) {
    if (Math.abs(p.y - a.y) > 1.52) continue
    const d = drag(p, a.x, a.z)
    if (d >= range) continue
    range = d
    hint = {
      type: 'bus',
      text: 'Ride to ' + (a.link === 'west' ? 'Transportation Centre' : 'SFU Exchange'),
      target: a,
    }
  }
  return hint
}
function orient(x, z, plan) {
  // Favour a long view down the hall while keeping the edges of the view
  // away from walls and open door leaves.
  let best = -Infinity,
    yaw = 0
  const distances = []
  const n = 32
  for (let i = 0; i < n; i++) {
    let a = (i * TAU) / n,
      r = 0.264
    while (r < 14) {
      const u = x - Math.sin(a) * r,
        v = z - Math.cos(a) * r
      if (solid(u, 0, v, 0.16) || !insidePlanBounds(u, v, plan)) break
      r += 0.27
    }
    distances[i] = r
  }
  for (let i = 0; i < n; i++) {
    let score = distances[i] * 0.48 + (i % 8 === 0 ? 0.88 : 0)
    for (let j = 1; j <= 5; j++) {
      const span = 6 - j * 0.72
      const l = distances[(i - j + n) % n],
        r = distances[(i + j) % n]
      score += 0.321 * (Math.min(span, l) + Math.min(span, r)) + 0.25 * Math.min(span, l, r)
    }
    if (score > best) {
      yaw = (i * TAU) / n
      best = score
    }
  }
  return yaw
}
export function explorer({ camera, atlas, data, walking, setFloor, outfit, settings, audio }) {
  let model = student(outfit)
  scene.add(model.root)
  const spawn = atlas.scenes[0]
  const p = {
    x: spawn.x,
    y: 0,
    z: spawn.z,
    yaw: spawn.yaw,
    pitch: -0.163,
    body: spawn.yaw + 0.21,
    vx: 0,
    vz: 0,
    vy: 0,
    speed: 0,
    phase: 0,
    air: 0,
    grounded: true,
    mode: 'third',
    level: null,
    plan: null,
    seat: null,
    room: null,
    door: null,
    distance: defaultCameraDistance,
    zoom: defaultCameraDistance,
    tilt: 0,
    hint: null,
    current: null,
    ready: false,
    stepping: false,
    arrival: 0,
    groundView: 'third',
  }
  let shoulder = 0,
    meetingLift = 0,
    meetingYaw,
    seatFrom = null,
    exitPosition = null,
    homeTime = 0,
    jump = 0,
    flightStart,
    camY = 0,
    rideLift = 0,
    rideArm = 0,
    closeView = 0,
    pitchLimit = -Math.PI / 2,
    lastOrbit = null,
    turnRate = 0,
    lastRate = 0,
    focusSeat
  // The north-side footprints include open-air terraces, long overhangs
  // and underpasses. Use the walls and deck heights when landing there.
  const within = data.b
    .filter(
      ([id, n, t]) =>
        t !== 'roof' &&
        t !== 'bridge' &&
        t !== 'grandstand' &&
        id !== '1084905106' && // SECB has solid walls inset from the roof above the porch.
        id !== '87234462' &&
        id !== '87234465' &&
        id !== '32526868' &&
        id !== '260067662' &&
        !['32604421', '32894623', '32894624', '32894625', '32528084'].includes(id),
    )
    .map(([id, , , , rings]) => {
      let xs = rings[0].map((a) => a[0]),
        zs = rings[0].map((a) => a[1])
      return {
        id,
        rings,
        left: Math.min(...xs),
        right: Math.max(...xs),
        top: Math.min(...zs),
        bottom: Math.max(...zs),
      }
    })
  function outside(x, z) {
    if (x < west || x > east || z < north || z > south) return false
    for (const q of within) {
      if (x < q.left || x > q.right || z < q.top || z > q.bottom) continue
      if (
        q.id === '104324' ||
        (q.id === '102359672' && stadiumRoof(x, z)) ||
        q.id === '102359676' || // Visitor parkade deck and exterior stairs
        (q.id === '1587904791' && x > -97.413 && z > 61.51 && z < 66.69) ||
        (Math.abs(z) < 17.5 && x > -575 && x < -84)
      )
        continue
      if (inPolygon(x, z, q.rings)) return false
    }
    return true
  }
  function clear(x, z, feet) {
    const y = footing(x, z, feet)
    return !solid(x, y, z, 0.312) && (inSouthCorridor(x, z, y) || outside(x, z))
  }
  // At a parapet the closest free spot in plan view can be a storey
  // below. Prefer the same deck within a couple of steps.
  const landingRadius = 2
  const sameDeck = (a, b) => Math.abs(a - b) <= 1.25

  // Doors, seats and meetings have a known floor and may use a lower
  // passage under a grid cell. Keep that floor when finding a free spot.
  function nearby(x, z, feet) {
    x = clamp(x, west, east)
    z = clamp(z, north, south)
    if (clear(x, z, feet)) return [x, z]
    const deck = footing(x, z, feet)
    let fallback
    for (let j = 1; j < 180; j++) {
      const step = j < 14 ? 0.31 : 0.51,
        r = j * step
      if (fallback && r > landingRadius) return fallback
      const count = Math.min(172, Math.ceil(TAU * j))
      for (let i = 0; i < count; i++) {
        let u = x + Math.sin((i * TAU) / count) * r,
          v = z + Math.cos((i * TAU) / count) * r
        if (!clear(u, v, feet)) continue
        if (r > landingRadius || sameDeck(footing(u, v, feet), deck)) return [u, v]
        fallback ??= [u, v]
      }
    }
    return [spawn.x, spawn.z]
  }
  // The walking map includes only ground connected to campus. A spot
  // with no wall can still be in a pond or an enclosed service courtyard.
  function pathPoint(x, z, accept, heightAt) {
    const deck = heightAt(x, z)
    function search(radius, test) {
      const cell = nearest(walking, x, z, radius, 0, (i) => test(...position(walking, i)))
      if (!cell) return
      const [u, v] = position(walking, cell)
      if (Math.hypot(x - u, z - v) <= radius) return [u, v]
    }
    const local = search(landingRadius, (u, v) => sameDeck(heightAt(u, v), deck) && accept(u, v))
    if (local) return local
    for (const radius of [landingRadius, 8, 32, 128]) {
      const point = search(radius, accept)
      if (point) return point
    }
    return [spawn.x, spawn.z]
  }
  // A stair can overlap several floors in plan view. Only the current
  // half-flight and the landing we can walk onto belong to this visit.
  function sameStair(flight, x, z) {
    return !onFlight(p.level, x, z) || currentFlight({ level: p.level, x, z }) === flight
  }
  function clearWalk({ x, y, z }, u, v, flight) {
    const radius = p.plan ? indoorRadius : outdoorRadius
    if (crossesWall({ x, y, z }, u, v, radius)) return false
    const steps = Math.ceil(Math.hypot(x - u, z - v) / 0.06)
    for (let i = 1; i <= steps; i++) {
      const a = mix(x, u, i / steps),
        b = mix(z, v, i / steps),
        next = footing(a, b, y)
      if (flight) {
        if (crossFlight(p.level, a, b, x, z) || !sameStair(flight, a, b)) return false
        if (!onFlight(p.level, a, b) && !insidePlanBounds(a, b)) return false
      } else if (p.plan && !onSocialLanding(p.level, a, b)) {
        if (!insidePlanBounds(a, b) || onFlight(p.level, a, b)) return false
      }
      if (Math.abs(y - next) > 0.265 || solid(a, Math.max(y, next), b, radius)) return false
      y = next
    }
    return true
  }
  function landing(x, z) {
    if (!walking) return nearby(x, z)
    const y = footing(x, z)
    if (clear(x, z) && balconyAt({ x, y, z })) return [x, z]
    const [u, v] = pathPoint(x, z, clear, footing)
    // Keep the exact position over an open path. Check the short step to
    // its grid cell so a thin wall or a steep drop cannot separate them.
    if (Math.hypot(x - u, z - v) <= 0.36 && clear(x, z) && clearWalk({ x, y, z }, u, v))
      return [x, z]
    return [u, v]
  }
  function mapPin(item) {
    if (!walking || !item?.id?.startsWith('placed/')) return item
    // The map can be opened indoors. Its outdoor grid is independent
    // of the active room's furniture and floor height.
    const [x, z] = pathPoint(item.x, item.z, outside, exteriorFloor)
    const offset = Math.round(Math.hypot(item.x - x, item.z - z))
    // A dropped pin marks one walkable grid cell. The wider place radius
    // can announce arrival on the stairs before reaching the chosen deck.
    const pin = { ...item, x, z, offset, arrivalRadius: 0.48 }
    // Name the deck the grid picked before the player commits to travel.
    // Use exterior heights even when opening the campus map from a room.
    const y = exteriorFloor(x, z)
    const top = exteriorFloor(x, z, Infinity, true)
    if (top - y > 1.25) {
      pin.title = balconyAt({ x, y: top, z }) || onSquareGallery(x, z) ? 'Below balcony' : 'Under footbridge'
    } else if (exteriorFloor(x, z, y - headHeight, true) <= y - headHeight) {
      pin.title = 'Upper level'
    }
    return pin
  }
  function locate(x, z, yaw, pitch, mode, height = floorAt(x, z)) {
    p.ride = p.rideSpeed = p.wave = p.emote = 0
    p.x = x
    p.z = z
    p.y = height
    p.yaw = p.body = yaw
    p.pitch = pitch
    p.speed = p.vx = p.vz = p.vy = p.tilt = p.air = jump = p.phase = 0
    p.mode = mode
    p.grounded = true
    p.seat = seatFrom = focusSeat = null
    p.room = p.plan ? roomAt(p.x, p.z, p.plan) : null
    p.hint = null
    p.distance = p.zoom
    shoulder = meetingLift = 0
    pitchLimit = -Math.PI / 2
    camY = p.y
    rideLift = rideArm = closeView = 0
  }
  function galleryDoor() {
    if (p.level !== 'AQ-04' || p.room || currentFlight(p)) return
    return entrances.find((q) => q.gallery && drag(p, q.gallery.x, q.gallery.z) < 1.718)
  }
  function foyerDoor() {
    if (!p.plan?.exits || p.room || p.arrival || !p.grounded || currentFlight(p)) return
    for (const { x, z, yaw, radius, door } of p.plan.exits) {
      const s = Math.sin(yaw),
        c = Math.cos(yaw)
      const depth = (p.x - x) * s + (p.z - z) * c
      if (depth < 0 || depth > 2.93 || Math.cos(p.yaw - yaw) < 0.41) continue
      if (Math.abs((p.x - x) * c - (p.z - z) * s) > radius + 0.42) continue
      if (!crossesWall(p, x + s * 0.34, z + c * 0.34, 0.06)) return door
    }
  }
  function atEntrance() {
    const inside = exitPosition?.inside
    if (!inside || p.level !== inside.level || p.room || p.arrival || !p.grounded) return false
    return (
      drag(p, inside.x, inside.z) < 1.72 &&
      !currentFlight(p) &&
      !crossesWall(p, inside.x, inside.z, 0.06)
    )
  }
  function exit(door = galleryDoor() || foyerDoor()) {
    if (!p.plan) return
    p.travel = (p.travel || 0) + 1
    // Retrace the player's approach unless they walked to a different exit.
    const place =
      door && door !== exitPosition?.door
        ? { x: door.x, y: door.y, z: door.z, yaw: door.yaw + PI }
        : exitPosition
    p.plan = null
    p.level = null
    p.door = null
    setFloor(null)
    // A direct visit has no approach to retrace. Only step away from
    // the door if the path stays clear of rails and drops.
    const target = place.start && !clearWalk(place.start, place.x, place.z) ? place.start : place
    const [x, z] = nearby(target.x, target.z, place.y)
    const along = (door || place.door || place.start)?.exitYaw
    const y = footing(x, z, place.y)
    const yaw = exitHeading({ x, y, z }, place.yaw, along)
    locate(x, z, yaw, -0.17, p.groundView, y)
    p.arrival = 0.3
  }
  // Keep the approach point, even at the side of a narrow landing.
  // Favour the usual view, then try small turns to clear a post or guard.
  function exitHeading(start, normal, along) {
    const outward = along ?? normal
    for (const distance of [2.7, 1.6]) {
      function open(yaw) {
        return clearWalk(start, start.x - Math.sin(yaw) * distance, start.z - Math.cos(yaw) * distance)
      }
      if (open(outward)) return outward
      for (let i = 1; i <= 6; i++) {
        const turn = (i * PI) / 12
        if (open(outward + turn)) return outward + turn
        if (open(outward - turn)) return outward - turn
      }
      // A side exit can also lead back along the same walkway.
      if (along != null && open(along + PI)) return along + PI
    }
    return outward
  }
  function go(item, fromDoor = null, guide = null) {
    if (!item) return
    p.travel = (p.travel || 0) + 1
    const { level, room } = item,
      old = p.plan
    if (!level) {
      if (p.plan) {
        setFloor(null)
        p.plan = null
        p.level = null
      }
      // An unlabelled map pin uses the same level as walking directions.
      const point = mapPin(item)
      const height = point.id?.startsWith('placed/') ? floorAt(point.x, point.z) : point.y
      const [x, z] = nearby(point.x, point.z, height)
      const portrait = camera.aspect < 1
      const third = p.groundView === 'third'
      const pitch = {
        memorial: p.groundView === 'first' ? 0.029 : -0.046,
        avocado: -0.206,
        pyramid: !third ? -0.052 : portrait ? -0.342 : -0.176,
        halpern: -0.238,
        sub: 0.134,
        library: -0.084,
        mall: -0.112,
        scope: -0.075,
        commons: -0.126,
        west: 0.081,
        'discovery-park': 0.035,
        housing: 0.22,
        univercity: 0.08,
        rotunda: 0.237,
        'rain-garden': 0.061,
        blusson: -0.059,
        gathering: -0.055,
        science: -0.09,
        residence: -0.026,
        corner: -0.057,
        grove: -0.087,
        gallery: -0.054,
      }
      // Keep nearby signs and sculptures clear of the avatar's silhouette.
      const offsets = { memorial: -0.417, pyramid: portrait ? 0 : -0.406 }
      const offset = offsets[item.key] ?? item.thirdYaw ?? 0
      locate(
        x,
        z,
        (item.yaw ?? 0) + (third ? offset : 0),
        (third ? item.thirdPitch : undefined) ?? pitch[item.key] ?? item.pitch ?? -0.168,
        p.groundView,
        footing(x, z, height),
      )
      exitPosition = null
      p.door = null
    } else {
      const plan = atlas.indoors[level],
        same = p.level && p.level.split('-')[0] === level.split('-')[0]
      const door = fromDoor || atlas.closestDoor(level, item.x, item.z, item, { forExit: true })
      if (fromDoor || !same || !exitPosition) {
        exitPosition = fromDoor
          ? { x: p.x, y: p.y, z: p.z, yaw: fromDoor.yaw + PI, door: fromDoor.foyer ? fromDoor : null }
          : door
            ? {
                start: door,
                x: door.x + Math.sin(door.yaw) * 1.45,
                y: door.y,
                z: door.z + Math.cos(door.yaw) * 1.45,
                yaw: door.yaw + PI,
              }
            : spawn
      }
      if (old !== plan) setFloor(plan)
      p.plan = plan
      p.level = level
      p.door = door
      const stop = item.lift && landings.stations.find((q) => q.lift === item.lift)
      if (stop) {
        locate(stop.x, stop.z, orient(stop.x, stop.z, plan), -0.09, 'first')
      } else if (room) {
        const [x, y, z, yaw] = visitRoom(room)
        const [u, v, , , , rise, rows] = room.fit
        const h = 1.62 + (room.offset || 0) + rise * (1 - rows.length)
        const pitch = clamp(Math.atan2(h - (y + eye), Math.hypot(x - u, z - v)) - 0.057, -0.48, -0.055)
        locate(
          x,
          z,
          yaw,
          room.type === 'hall' ? 0.118 : room.type === 'single' ? -0.236 : pitch,
          'first',
        )
      } else {
        const near = fromDoor || (same && old !== plan && p) || null
        let [x, z] = item.area
          ? arrival(item.area.entry || item.area.mid)
          : lobby(near, guide?.level === level ? guide : item)
        if (level === 'AQ-03' && fromDoor?.x > 50 && fromDoor.z < 0) [x, z] = arrival([66.48, -46.11])
        if (level === 'SUB-3000' && z < 33.2 && !item.area) [x, z] = [-106.113, 33.468]
        if (level === 'LIB-03' && z > -25.96 && !item.area) [x, z] = [-175.14, -23.661]
        let yaw = orient(x, z, plan),
          tilt = -0.09
        if (item.area?.entry) {
          yaw = item.area.entry[2]
          tilt = item.area.entry[3] ?? tilt
        }
        if (level === 'LIB-03' && z > -31.48 && !item.area) {
          yaw = yawTo(x, z, -175.13, -34.02)
          tilt = -0.042
        }
        if (level === 'SUB-3000' && z < 34.31 && !item.area) {
          yaw = 2.293
          tilt = 0.105
        }
        if (level === 'HAL-01' && !item.area) {
          ;[x, z] = plan.spawn
          yaw = 1.411
          tilt = -0.031
        }
        if (level === 'AQ-03' && x > 67 && z > 28 && z < 36 && !item.area) yaw = 2.56
        if (level === 'AQ-03' && fromDoor?.x > 50 && fromDoor.z < 0) yaw = 0.061
        if (level === 'TC-03' && !item.area) {
          const south = fromDoor?.z > 0
          ;[x, z] = arrival(south ? [-279.288, 10.625] : [-279.119, -9.396])
          yaw = yawTo(x, z, -278.25, -0.311)
          tilt = 0.083
        }
        if (level === 'TC-RF' && !item.area) {
          ;[x, z] = arrival(plan.spawn)
          yaw = -2.543
          tilt = -0.077
        }
        if (level === 'DFA-03' && !item.room) {
          const [u, v, a] = plan.rooms[0].door
          ;[x, z] = arrival([u + Math.sin(a) * 1.028, v + Math.cos(a) * 1.028])
          yaw = a
        }
        if (fromDoor?.landing) {
          ;[x, z, yaw] = fromDoor.landing
          tilt = -0.038
        }
        const g = fromDoor?.gallery
        if (g) {
          // Start in the lane matching the selected destination. The
          // concourse is below the garden, on the 3000 level.
          const lane = guide?.level === 'AQ-05' || guide?.level === 'AQ-06' ? -0.427 : 0.427
          x = g.x - g.dz * lane
          z = g.z + g.dx * lane
          yaw = g.face
          tilt = lane < 0 ? 0.167 : -0.163
        }
        locate(x, z, yaw, tilt, 'first')
        // Street and floor plans have different origins. Pair the return
        // with this lobby, including the wing chosen by walking directions.
        if (fromDoor && !g) exitPosition.inside = { level, x, z }
      }
    }
    p.current = item
    p.arrival = 0.33
    cameraUpdate(1)
  }
  // Aim at the person, including when the visitor stands a row above
  // a seated friend. The received height only affects the view.
  function friendTargets(friend, deck) {
    const { x, y, z, mode } = friend
    const base = Number.isFinite(y) ? clamp(y, deck - 1, deck + 1) : deck
    return {
      head: new V(x, base + (mode === 2 ? seatedEye : standingEye), z),
      tag: new V(x, tagHeight(friend, x, base, z), z),
    }
  }
  function friendPitch({ head, tag }, deck, x, z) {
    // Leave room above the name for the phone's map and tutorial.
    const aim = !p.plan && camera.aspect < 1 ? 0.75 : 0.5
    const height = mix(head.y, tag.y, aim) - footing(x, z, deck) - eye
    return clamp(Math.atan2(height, drag(head, x, z)), -0.91, 0.68)
  }
  // A bench or desk is solid. Walk up to its edge and look over it.
  function seesPoint(from, point, belowLimit) {
    const origin = new V(from.x, from.y + eye, from.z)
    return seesPlayer(origin, point, belowLimit)
  }

  function meetingRadii({ flight, crowded, spacing }) {
    const radii = !p.plan ? [2.09, 1.31, 0.867] : flight ? [] : [2.04, 1.31, 0.867, 2.73]
    // Leave room to queue on either side of the stairs. The small
    // margin accommodates the rounding of other players' positions.
    if (flight) {
      for (let d = 0.68; d < 3; d += spacing + 0.01) radii.push(d)
    }
    if (crowded) {
      for (let d = spacing; d < 5.67; d += spacing / 4) radii.push(d)
    } else if (p.plan && !flight) radii.push(3.54, 5.673)
    return radii
  }
  // Both ends can be clear with a wall, stairwell or row of desks
  // between them. Try a tighter circle before settling for a detour.
  function meetingSpot(friend, deck, turn, guests, targets) {
    const { x, z, mode } = friend
    const { head, tag } = mode === 2 ? targets : {}
    const target = { x, y: deck, z }
    const room = p.plan && roomAt(x, z, p.plan)
    // A narrow gap behind a row of desks may clear a standing player
    // but have no route out. Use the aisle that serves the room entry.
    const aislePart = room && component(walkGrid, p.x, p.z, 0.4)
    const landing = onSocialLanding(p.level, x, z)
    const flight = !landing && mode === 0 && currentFlight(friend)
    const crowded = guests.length > 0
    const width = 2 * (p.plan ? indoorRadius : outdoorRadius)
    const spacing = flight || (crowded && room) ? 0.53 : 0.62
    let approach, doorway, view, faceOnly, fallback, screened
    let bestGap = -1
    for (const radius of meetingRadii({ flight, crowded, spacing })) {
      if (radius > 3 && (bestGap >= width || screened || (room && view?.free))) break
      // Include the cardinal axes along narrow rows of desks or cars.
      // Refine the angular spacing if part of the row is occupied.
      const aisle = flight || radius < 2 || (crowded && (!head || !p.plan))
      let count = p.plan ? 4 * Math.ceil(radius * 4) : 16
      if (aisle) count = crowded ? Math.max(48, 4 * Math.ceil(radius * 16)) : 48
      const step = TAU / count
      const start = aisle ? Math.round(turn / step) * step : turn
      for (let i = 0; i < count; i++) {
        const angle = start + i * step,
          u = x + radius * Math.sin(angle),
          v = z + radius * Math.cos(angle)
        let inHall = false
        if (p.plan) {
          const clearance = radius < 2 || crowded ? 0.276 : 0.336
          // Join the same half of the flight or the adjoining landing.
          // An empty lobby across the handrail can be a floor away.
          if (flight) {
            const y = footing(u, v)
            if (solid(u, y, v, 0.256) || crossFlight(p.level, u, v, u, v)) continue
            if (!sameStair(flight, u, v)) continue
            if (!onFlight(p.level, u, v) && (!validSpot(u, v, clearance) || roomAt(u, v, p.plan)))
              continue
            if (!clearWalk({ x: u, y, z: v }, x, z, flight)) continue
          } else if (landing) {
            // The lounge on the SUB stair has its own flat half-landing.
            if (!onSocialLanding(p.level, u, v) || solid(u, deck, v, clearance)) continue
          } else {
            if (!validSpot(u, v, clearance)) continue
            if (aislePart && component(walkGrid, u, v, 0.21) !== aislePart) continue
            const destination = roomAt(u, v, p.plan)
            if (destination !== room) {
              if (!crowded || !room || destination) continue
              inHall = true
            }
          }
        } else {
          if (!clear(u, v, deck)) continue
          if (deck === undefined) return [u, v]
          if (!sameDeck(footing(u, v, deck), deck)) continue
        }
        if (!inHall) fallback ??= [u, v]
        if (p.plan && !landing && !flight && doorBetween(u, v, x, z)) continue
        // A guest on a different deck doesn't occupy this spot.
        let gap = spacing
        for (const guest of guests) {
          const d = drag(guest, u, v)
          if (d < gap && Math.abs(guest.y - footing(u, v, deck)) < 1.7) gap = d
        }
        const free = gap >= width
        if (!free && (view?.free || doorway || gap <= bestGap)) continue
        if (head) {
          const from = { x: u, y: footing(u, v, deck), z: v }
          // Allow a desk below the sightline when every view in a
          // lecture hall is too tight for full camera clearance.
          const open = seesPoint(from, head)
          if (!open && !seesPoint(from, head, 0.16)) continue
          if (!inHall) faceOnly ??= [u, v]
          if (!seesPoint(from, tag)) continue
          // At a bench, a clear path can lead straight into another
          // student's backpack. Keep the clearest view as a last resort.
          if (!p.plan && crowded && free) {
            const gap = viewPastStudents(new V(u, from.y + eye, v), head, null, guests)
            if (gap < 0) {
              if (!screened || gap > screened.gap) screened = { spot: [u, v], gap }
              continue
            }
          }
          const t = Math.max(0, 1 - 0.9 / radius)
          if (!open || !clearWalk(from, mix(u, x, t), mix(v, z, t))) {
            if (!inHall && (!view || (free && !view.free) || (free === view.free && open && !view.open)))
              view = { spot: [u, v], open, free }
            continue
          }
        } else if (!flight && !clearWalk(target, u, v)) {
          // One side of a study table can fill up. A clear view across
          // it is better than stacking players at the room entrance.
          if (!room || inHall || !crowded || !free) continue
          if (view && radius >= view.radius) continue
          const from = { x: u, y: footing(u, v, deck), z: v }
          if (seesPoint(from, new V(x, deck + 1.36, z), 0.16)) view = { spot: [u, v], radius, free }
          continue
        }
        // In a full study room, wait just outside the open door if
        // there is a clear walk to the friend and nobody can fit inside.
        if (inHall) {
          if (free) doorway ??= [u, v]
          continue
        }
        if (gap >= spacing) return [u, v]
        if (gap > bestGap) {
          approach = [u, v]
          bestGap = gap
        }
      }
    }
    if (bestGap >= width) return approach
    if (view?.free) return view.spot
    return screened?.spot ?? doorway ?? approach ?? view?.spot ?? faceOnly ?? fallback
  }
  // Frame the pair from either shoulder. Test the camera after collisions
  // shorten its reach. A second pass at eye height can clear a crowded row.
  function frameFriend({ head, tag }, guests, { face, offset, canShowName }) {
    const screen = new V()
    const centre = (head.y + tag.y) / 2 - p.y - followHeight
    const range = drag(head, p.x, p.z)
    const level = clamp(Math.atan2(centre, range), -0.77, 0.26)
    let best = -Infinity
    let fallback = [0, level, 0]

    function tryView(turn, pitch, lift) {
      shoulder = 0
      meetingLift = lift
      p.pitch = pitch
      meetingYaw = p.yaw = face + turn
      p.distance = p.zoom
      cameraUpdate(1)
      // Leave both students in frame on a narrow screen.
      const { x, z } = camera.position
      const angle = delta(p.yaw, yawTo(x, z, head.x, head.z))
      const span = Math.atan(0.88 * camera.aspect * Math.tan((camera.fov * PI) / 360))
      if (Math.abs(angle) > span * 0.6) {
        // In portrait the name takes more room than our own shoulders.
        const share = canShowName && camera.aspect < 1 ? 2 / 3 : 0.5
        shoulder = clamp(angle * share, -span, span)
        p.yaw -= shoulder
        meetingYaw = p.yaw
        camera.rotation.y = p.yaw
      }
      camera.updateMatrixWorld()
      if (!studentInView(camera, tag, screen)) return false
      // The name can project onto a control even when the face is clear.
      // Prefer a free corner, but keep the best sightline as a fallback.
      const fits = !canShowName || canShowName(screen)
      if (!studentInView(camera, head, screen, 0.16)) return false
      if (model.root.visible) {
        screen.set(p.x, p.y + followHeight, p.z).project(camera)
        if (Math.abs(screen.x) > 0.94 || Math.abs(screen.y) > 0.94) return false
      }
      const gap = viewPastStudents(camera.position, head, model.root.visible ? p : null, guests)
      const score = gap >= 0 && fits ? 1 + gap : gap
      if (score > best) {
        best = score
        fallback = [turn, pitch, lift]
      }
      return gap >= 0 && model.root.visible && fits
    }
    const turns = [offset, 0.62, 0.82, 0.36, 0.265, 0.18, 1.04, 1.225, 0]
    function frame(lift, pitches) {
      for (const pitch of pitches) {
        for (const turn of turns) {
          if (tryView(turn, pitch, lift) || (turn && tryView(-turn, pitch, lift))) return true
        }
      }
    }
    if (frame(0, [p.pitch, -0.368, -0.574, level, -0.8])) return
    const lift = eye - followHeight
    if (frame(lift, [0.15, 0, -0.168, -0.368, -0.574, Math.atan2(centre - lift, range), -0.8])) return
    tryView(...fallback)
  }

  function meet(friend, slot, others = [], canShowName) {
    // Resolve against local collision geometry. Never take a peer's
    // height or seat as a valid arrival point.
    const { level, x, z, a, mode } = friend
    const turn = a + slot * 2.39996
    // A guest just beyond the search radius can still overlap a candidate.
    const guests = others.filter((q) => q !== friend && q.level === friend.level && drag(q, x, z) < 6.3)
    if (!level) {
      if (p.plan) exit()
      // A pose can identify an underpass. Resolve both the deck and the
      // nearby meeting point against the local collision map.
      const deck = mode === 1 ? undefined : footing(x, z, friend.y)
      const targets = mode !== 1 && friendTargets(friend, deck)
      const spot = meetingSpot(friend, deck, turn, guests, targets)
      if (spot) {
        const [u, v] = spot
        const face = yawTo(u, v, x, z)
        const offset = p.groundView === 'third' && mode !== 1 ? (camera.aspect < 1 ? 0.493 : 0.417) : 0
        const pitch =
          p.groundView === 'first' && mode !== 1 ? friendPitch(targets, deck, u, v) : undefined
        go({ x: u, y: deck, z: v, yaw: face + offset, pitch })
        p.body = face
        if (offset) frameFriend(targets, guests, { face, offset, canShowName })
        if (mode === 1) {
          flight()
          p.y = clamp(friend.y + 1.14, terrain(p.x, p.z) + 2.25, 380)
          p.pitch = -0.316
        }
        return
      }
      go({ x, y: deck, z, yaw: a })
      return
    }
    const floor = atlas.index.get('floor/' + level)
    if (!floor) return
    const room = atlas.rooms.find((q) => q.level === level && q.room.id === friend.room)
    go(room || floor)
    if (!insidePlanBounds(x, z, p.plan)) return
    const deck = footing(x, z)
    const targets = friendTargets(friend, deck)
    const spot = meetingSpot(friend, deck, turn, guests, targets)
    if (!spot) return
    const [u, v] = spot
    locate(u, v, yawTo(u, v, x, z), friendPitch(targets, deck, u, v), 'first')
    cameraUpdate(1)
  }
  function toggleView() {
    if (p.mode === 'fly') {
      flight()
      return
    }
    if (p.seat) stand()
    p.mode = p.mode === 'third' ? 'first' : 'third'
    if (!p.plan) p.groundView = p.mode
    p.pitch = clamp(p.pitch - (p.mode === 'third' ? 0.106 : -0.106), -0.94, 0.486)
    p.body = p.yaw
    camY = p.y
  }
  function flight() {
    if (p.plan) return false
    if (p.ride) mount(p, 0)
    if (p.seat) stand()
    if (p.mode === 'fly') {
      const [x, z] = landing(p.x, p.z)
      locate(x, z, p.yaw, -0.22, p.groundView, footing(x, z))
      return true
    }
    flightStart = { x: p.x, z: p.z, yaw: p.yaw }
    p.mode = 'fly'
    p.y = Math.max(terrain(p.x, p.z) + 21, p.y + 18)
    p.pitch = -0.47
    p.vx = p.vy = p.vz = 0
    return true
  }
  function stand() {
    if (!seatFrom) return
    const { x, y, z, yaw, pitch, mode } = seatFrom
    locate(x, z, yaw, pitch, mode, supportHeight(x, z, y, p.plan ? indoorRadius : outdoorRadius))
  }
  function seatedView(target) {
    // Only tiered lecture seats look toward a room's presentation wall.
    if (target.desk || !target.room) return [target.angle, target.desk ? -0.144 : 0.016]
    const [u, v, , , , rise, rows] = target.room.fit
    return [
      yawTo(target.x, target.z, u, v),
      Math.atan2(
        2.12 + (target.room.offset || 0) + rise * (1 - rows.length) - target.y,
        Math.hypot(target.x - u, target.z - v),
      ),
    ]
  }
  function previewSeat(target, right = 0, up = 0) {
    if (!target) {
      cameraUpdate(0)
      return
    }
    const [yaw, pitch] = seatedView(target)
    camera.position.set(target.x, target.y, target.z)
    camera.rotation.set(pitch - up, yaw + right, 0, 'YXZ')
    model.root.visible = false
  }
  function sit(target) {
    if (!p.seat) seatFrom = { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch, mode: p.mode }
    const [yaw, pitch] = seatedView(target)
    // The player may still be holding the movement that brought them to the seat.
    seatFrom.waitForRelease = true
    p.seat = target
    p.mode = 'first'
    p.x = target.x
    p.z = target.z
    p.y = target.y
    p.yaw = yaw
    p.pitch = pitch
    target.view = yaw
    p.speed = p.vx = p.vy = p.vz = 0
    camY = p.y
    updateHint()
    cameraUpdate(0)
  }
  function act(guide) {
    // An invitation can be accepted between displaying a bench prompt
    // and pressing E. Sitting would forfeit the round for both players.
    if (p.competing || !p.hint) return false
    const { type, target } = p.hint
    if (type === 'rent') return mount(p, 1)
    if (type === 'dismount') return mount(p, 0)
    if (['door', 'exit', 'passage'].includes(type)) p.footTransfers = (p.footTransfers || 0) + 1
    if (type === 'stand') stand()
    if (type === 'exit') exit(target)
    if (type === 'seat') sit(target)
    if (type === 'door') go(atlas.index.get('floor/' + target.level), target, guide)
    if (type === 'passage') {
      const { peer } = target,
        mode = p.mode
      go(atlas.index.get('floor/' + peer.level))
      // Enter facing along the continuation of the corridor. The nearest
      // street entrance in the new building becomes the outdoor return.
      locate(peer.x + 1.134 * peer.s, peer.z + 1.134 * peer.c, peer.yaw + PI, -0.087, mode)
      cameraUpdate(1)
    }
    if (type === 'bus') {
      go(atlas.index.get(target.link === 'west' ? 'point/west-transit' : 'point/transit'))
    }
    if (type === 'land') flight()
    p.hint = null
    return true
  }
  function updateHint() {
    p.hint = null
    if (p.competing) return
    if (p.mode === 'fly') {
      p.hint = { type: 'land', text: 'Land here' }
      return
    }
    if (p.seat) {
      p.hint = { type: 'stand', text: 'Stand up' }
      return
    }
    if (p.plan) {
      const seat = nearestSeat(p, { withinReach: true })
      if (!p.room) {
        const crossing = nearPassage(p)
        if (crossing) {
          p.hint = { type: 'passage', text: 'Continue to ' + crossing.peer.name, target: crossing }
          return
        }
        const door = galleryDoor()
        if (door) {
          p.hint = { type: 'exit', text: 'Step out to the AQ garden', target: door }
          return
        }
        if (
          p.plan.code === 'MBC' &&
          p.plan.areas.some((q) => ['2100', '3900'].includes(q.id) && inPolygon(p.x, p.z, q.p))
        ) {
          p.hint = { type: 'shop', text: 'Try on campus gear' }
          return
        }
        const code = p.level.split('-')[0]
        if (atlas.byCode[code].levels.length > 1 || landings.wings.length > 1) {
          let access,
            distance = 1.94
          for (const station of landings.stations) {
            const d = drag(p, station.x, station.z)
            if (d >= distance || crossesWall(p, station.x, station.z, 0.06)) continue
            access = station
            distance = d
          }
          // The Library reading tables are within reach of the elevator.
          if (access && !(access.lift && seat && drag(p, seat.x, seat.z) < distance))
            p.hint = {
              type: 'levels',
              text: access.type === 'terrace'
                ? 'Rooftop access · Choose floor'
                : (access.lift ? 'Elevator' : 'Stairs') + ' · Choose floor',
              target: access,
            }
        }
        if (p.hint) return
      }
      const board = boardIn(p.room)?.surface
      if (board) {
        const dx = p.x - board.x,
          dz = p.z - board.z
        const c = Math.cos(board.yaw),
          s = Math.sin(board.yaw)
        const normal = dx * s + dz * c
        if (
          Math.abs(dx * c - dz * s) < board.width / 2 + 0.21 &&
          Math.abs(normal) < 1.74 &&
          Math.cos(p.yaw - board.yaw) * normal > 0.18
        ) {
          p.hint = { type: 'board', text: 'Use board' }
          return
        }
      }
      if (seat) p.hint = { type: 'seat', text: 'Take a seat', target: seat }
      else {
        const target = foyerDoor()
        if (target || atEntrance()) p.hint = { type: 'exit', text: 'Go outside', target }
      }
      return
    }
    if (p.ride) {
      p.hint = { type: 'dismount', text: p.ride === 1 ? 'Dismount bike' : 'Step off board' }
      return
    }
    p.hint = outdoorInteraction(p)
    if (!p.challenge && rackNearby(p)) p.hint = { type: 'rent', text: 'Ride a bicycle' }
  }
  function move(x, z, radius) {
    if (x < west || x > east || z < north || z > south) return false
    if (p.plan && !insidePlanBounds(x, z, p.plan)) return false
    // When traversing the midpoint of a returning stair, the far half
    // has its height expressed relative to the destination floor.
    const transfer = p.plan && crossFlight(p.level, x, z, p.x, p.z)
    const floor = transfer?.landing ?? p.surface?.(x, z) ?? footing(x, z, p.y)
    const height = stepHeight(p, x, z, floor, radius)
    if (height === undefined) return false
    p.y = height
    if (p.ride && !rollsThrough(p, x, floor, z)) return false
    p.x = x
    p.z = z
    return true
  }
  function accelerate(vx, vz, response, dt) {
    const weight = 1 - Math.exp(-response * dt)
    p.vx = mix(p.vx, vx, weight)
    p.vz = mix(p.vz, vz, weight)
    if (!vx && !vz && Math.hypot(p.vx, p.vz) < 0.021) p.vx = p.vz = 0
  }
  function walk(dt, vx, vz, input) {
    // Acceleration, gravity and contact share the same small timestep.
    // Otherwise the first frame of a jump gets a full frame of ground traction.
    const slices = Math.max(1, Math.ceil(dt * 120)),
      sub = dt / slices,
      radius = p.plan ? indoorRadius : outdoorRadius
    let running = 0
    for (let i = 0; i < slices; i++) {
      if (p.ride) steer(p, sub, input, move)
      else accelerate(vx, vz, p.grounded ? 17 : 4.7, sub)
      const x = p.x,
        z = p.z,
        dx = p.vx * sub,
        dz = p.vz * sub
      if (jump > 0 && p.grounded && !p.ride) {
        p.vy = 4.57
        p.grounded = false
        jump = 0
        audio?.step('jump')
      }
      if ((dx || dz) && !move(x + dx, z + dz, radius)) {
        if (p.ride) {
          // Keep steering for the rest of the frame when the throttle is
          // held against a wall, including on phones with long frames.
          p.vx = p.vz = p.rideSpeed = 0
        } else {
          if (dx && !move(x + dx, z, radius)) p.vx *= 0.47
          if (dz && !move(p.x, z + dz, radius)) p.vz *= 0.47
        }
      }
      if (p.plan) {
        const flight = crossFlight(p.level, p.x, p.z, x, z)
        if (flight) {
          const plan = atlas.indoors[flight.to]
          setFloor(plan)
          p.level = flight.to
          p.plan = plan
          p.current = atlas.index.get('floor/' + flight.to)
          p.y += flight.shift
          camY += flight.shift
          p.hint = null
        }
      }
      const floor = p.surface?.(p.x, p.z) ?? supportHeight(p.x, p.z, p.y, radius)
      const dist = Math.hypot(p.x - x, p.z - z)
      if (p.grounded && floor > p.y - groundSnap) {
        p.y = floor
        p.vy = 0
      } else {
        p.grounded = false
        p.vy -= 13.63 * sub
        // Stop the head at the ceiling without moving the feet below the floor.
        const limit =
          p.vy > 0 ? Math.max(p.y, overheadHeight(p.x, p.y, p.z, radius) - headHeight) : Infinity
        p.y += p.vy * sub
        if (p.y > limit) {
          p.y = limit
          p.vy = 0
        }
        if (p.y <= floor && p.vy <= 0) {
          if (p.vy < -3.22) audio?.step('land')
          p.y = floor
          p.vy = 0
          p.grounded = true
        }
      }
      const speed = Math.hypot(p.vx, p.vz)
      running = clamp((speed - 2.95) / 2.74)
      if (p.ride) {
        const turn = dist / (TAU * (p.ride === 1 ? 0.69 : 0.38))
        p.phase = (1 + p.phase + (p.rideSpeed < 0 ? -turn : turn)) % 1
      } else if (p.grounded) {
        // Mounting and dismounting reset the stride. Compare the feet
        // within this step so the first footfall always plays on return.
        const foot = Math.floor(p.phase * 2)
        p.phase += dist / strideLength(speed, running)
        if (Math.floor(p.phase * 2) !== foot) {
          audio?.step(p.plan ? 'inside' : isGrass() ? 'grass' : 'stone', running)
        }
      }
      if (p.grounded && !p.plan) {
        const balance = ledgeStep(p, radius, sub)
        if (balance && !move(balance.x, balance.z, radius)) {
          // A higher section of a sloping rail can block the diagonal.
          // Settle across the rail even if we cannot step along it.
          if (balance.x !== p.x) move(balance.x, p.z, radius)
          if (balance.z !== p.z) move(p.x, balance.z, radius)
        }
      }
      jump = Math.max(0, jump - sub)
    }
    return running
  }
  function isGrass() {
    return (
      (Math.abs(p.x) < 49 && Math.abs(p.z) < 46 && (p.x > -21.52 || p.x < -39.7)) ||
      (p.x < -310 && p.z > 93 && p.z < 171)
    )
  }
  function cameraReach(pitch, distance, options) {
    const orbit = p.yaw + shoulder
    viewDir.set(Math.sin(orbit) * Math.cos(pitch), -Math.sin(pitch), Math.cos(orbit) * Math.cos(pitch))
    return cameraDistance(focus, viewDir, distance, 0.44, options)
  }
  function cameraUpdate(dt) {
    // Ease back behind the player as soon as they turn or move away.
    if (p.mode !== 'third') {
      shoulder = meetingLift = 0
      lastOrbit = null
    }
    if ((shoulder || meetingLift) && (p.speed > 0.01 || p.yaw !== meetingYaw)) {
      meetingYaw = null
      shoulder = Math.abs(shoulder) < 0.001 ? 0 : ease(shoulder, 0, 12, dt)
      meetingLift = meetingLift < 0.001 ? 0 : ease(meetingLift, 0, 12, dt)
    }
    let fov = settings.fov,
      pitch = p.pitch
    if (p.seat || p.mode === 'first') {
      camY = ease(camY, p.y, 29, dt)
      camera.position.set(
        p.x,
        p.seat
          ? p.y
          : camY +
              eye +
              (p.ride
                ? 0.045
                : settings.motion
                  ? Math.sin(p.phase * TAU * 2) * 0.019 * clamp(p.speed / 2)
                  : 0),
        p.z,
      )
      if (p.plan) fov = Math.max(73, fov)
    } else if (p.mode === 'fly') camera.position.set(p.x, p.y, p.z)
    else {
      camY = ease(camY, p.y, 20, dt)
      const height = followHeight + meetingLift
      const indoor = p.plan ? indoorOrbit(p, p.yaw + shoulder, height) : null
      focus.set(p.x, camY + height + (indoor?.lift ?? 0), p.z)
      let clearance = Infinity
      // Under a low roof, lower the camera before pulling it into the
      // backpack. Ease back to the player's chosen angle in open space.
      if (!p.plan) {
        const headroom = overheadHeight(p.x, p.y, p.z, outdoorRadius) - focus.y
        // Look over low car roofs instead of pulling through the rider.
        const lift = p.ride ? clamp(headroom - 0.3, 0, 0.44) : 0
        rideLift = ease(rideLift, lift, 16, dt)
        focus.y += rideLift
        clearance = headroom - rideLift - 0.21
        const limit = -Math.asin(clamp((headroom - rideLift - 0.27) / p.zoom))
        pitchLimit = Math.max(limit, ease(pitchLimit, limit, 7, dt))
        pitch = Math.max(pitch, pitchLimit)
      }
      // Smooth the swing of the view over a few frames so uneven mouse
      // events do not pump the arm. A flick is over before it can be
      // anticipated, and a settling update (dt 1) has no history.
      const orbit = p.yaw + shoulder
      let spin = 0
      if (dt > 0 && dt < 1 && lastOrbit !== null) {
        const rate = clamp(delta(orbit, lastOrbit) / dt, -TAU, TAU)
        turnRate = ease(turnRate, rate, 20, dt)
        // A swing that carried on from the last frame is likely to go on.
        // Let the arm look ahead at the slower of the two rates.
        if (rate * lastRate > 0)
          spin = Math.sign(rate) * Math.min(Math.abs(rate), Math.abs(lastRate))
        lastRate = rate
      } else if (dt) turnRate = lastRate = 0
      lastOrbit = orbit
      let d = cameraReach(pitch, indoor?.reach ?? p.zoom, {
        riding: !!p.ride,
        stairs: indoor?.proximity,
        dt,
        turn: turnRate,
        spin,
        following: p.plan || p.ride ? null : p,
      })
      let lift = rideLift
      // Pull up over the rider at a tight turn. Keep steering and the
      // viewing direction aligned, even with a post directly behind.
      if (p.ride) {
        rideArm = rideArm ? Math.min(d, ease(rideArm, d, 9, dt)) : d
        d = rideArm
      } else rideArm = 0
      const reach = Math.min(p.zoom, 2.2)
      const tight = p.ride ? clamp((reach - d) / (reach - 0.57)) : 0
      closeView = Math.max(tight, ease(closeView, tight, 9, dt))
      if (closeView > 0.001) {
        const drop = clamp(1.55 - d, 0, lift)
        focus.y -= drop
        lift -= drop
        const back = Math.max(0.04, d * Math.cos(pitch) * (1 - 0.2 * closeView))
        const high = -d * Math.sin(pitch)
        const rise = mix(high, Math.max(high, Math.min(1.45, clearance + drop)), closeView)
        pitch = -Math.atan2(rise, back)
        d = cameraReach(pitch, Math.min(p.zoom, Math.hypot(back, rise)))
      }
      p.distance = Math.min(d, p.distance + releaseSpeed * dt, ease(p.distance, d, 10, dt))
      camera.position.copy(focus).addScaledVector(viewDir, p.distance)
      if (indoor) lift = stairOffset(indoor, p.distance)
      if (Math.abs(lift) > 0.001)
        pitch -= Math.atan2(lift * Math.cos(pitch), p.distance - lift * Math.sin(pitch))
    }
    model.root.visible = p.mode === 'third' && p.distance > 0.68
    camera.rotation.set(pitch, p.yaw, 0, 'YXZ')
    if (camera.aspect < 1) fov += Math.min(12, 13 * (1 - camera.aspect))
    if (Math.abs(camera.fov - fov) > 0.018) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  }
  function update(dt, t, input) {
    if (p.wave > 0) p.wave = Math.max(0, p.wave - dt)
    if (p.held || p.courseHold) input = { x: 0, z: 0, rise: 0, fast: false }
    const { x, z, rise, fast } = input
    const mag = Math.min(1, Math.hypot(x, z))
    p.arrival = Math.max(0, p.arrival - dt)
    if (p.seat) {
      if (mag <= 0.16) seatFrom.waitForRelease = false
      else if (!seatFrom.waitForRelease) stand()
    }
    const flight = p.mode === 'fly'
    const velocity = flight ? (fast ? 45 : 15) : p.plan ? (fast ? 4.52 : 2.36) : fast ? 6.72 : 2.94
    const ux = x * Math.cos(p.yaw) - z * Math.sin(p.yaw),
      uz = -z * Math.cos(p.yaw) - x * Math.sin(p.yaw)
    const startX = p.x,
      startZ = p.z
    if (flight) {
      accelerate(ux * velocity, uz * velocity, 8, dt)
      p.x = clamp(p.x + p.vx * dt, west, east)
      p.z = clamp(p.z + p.vz * dt, north, south)
      p.vy = ease(p.vy, rise * velocity * 0.79, 8, dt)
      p.y = clamp(p.y + p.vy * dt, Math.max(terrain(p.x, p.z), footing(p.x, p.z)) + 1.45, 257)
    } else if (!p.seat) {
      const run = walk(dt, ux * velocity, uz * velocity, input)
      const actual = Math.hypot(p.x - startX, p.z - startZ) / Math.max(0.001, dt)
      p.speed = ease(p.speed, actual, 15, dt)
      let turn = 0
      if (!p.ride && (mag > 0.062 || p.mode === 'first')) {
        const target = p.mode === 'first' ? p.yaw : Math.atan2(-ux, -uz)
        turn = delta(target, p.body)
        p.body += turn * (1 - Math.exp(-dt * 14))
      }
      p.air = ease(p.air, p.grounded ? 0 : 1, p.grounded ? 18 : 10, dt)
      if (!p.ride) p.tilt = ease(p.tilt, clamp(turn, -1, 1), 12, dt)
      model.root.position.set(p.x, p.y, p.z)
      model.root.rotation.y = p.body
      if (p.mode === 'third')
        model.pose(
          t,
          p.phase % 1,
          p.speed,
          run,
          p.air,
          p.tilt,
          delta(p.yaw, p.body) * 0.38,
          false,
          footing,
          p.wave,
          p.ride,
          p.emote,
        )
    }
    p.room = p.plan ? roomAt(p.x, p.z, p.plan) : null
    updateHint()
    cameraUpdate(dt)
  }
  function cameraHome(t, aspect = camera.aspect) {
    homeTime = t
    const portrait = aspect < 0.93
    const x = spawn.x,
      z = spawn.z,
      arc = settings.motion ? Math.sin(t * 0.138) : 0
    const yaw = portrait ? 0.63 + arc * 0.033 : 0.739 + arc * 0.051
    const fov = portrait ? 65 : aspect > 2.25 ? 49.5 : 51.7
    const d = portrait ? 3.67 : 3.47
    const adjust = portrait ? 0.167 : clamp(0.233 + 0.012 * (aspect - 1.7), 0.2, 0.251)
    const shift = adjust * 2 * d * Math.tan((fov * PI) / 360) * aspect
    const pitch = portrait ? 0.029 : 0.028 + arc * 0.004
    const eyeBase = floorAt(x, z)
    model.root.visible = true
    model.root.position.set(x, eyeBase, z)
    model.root.rotation.y = 1.01
    model.pose(t, 0, 0, 0, 0, 0, 0.17 + 0.15 * Math.sin(t * 0.61))
    camera.position.set(
      x + d * Math.sin(yaw) - shift * Math.cos(yaw),
      eyeBase + (portrait ? 1.22 : 1.25),
      z + d * Math.cos(yaw) + shift * Math.sin(yaw),
    )
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
  function start() {
    if (p.plan) setFloor(null)
    p.plan = null
    p.level = null
    p.groundView = 'third'
    p.ready = true
    locate(spawn.x, spawn.z, spawn.yaw, -0.17, 'third')
    p.body = 1.01
    model.root.visible = true
    update(0, homeTime, { x: 0, z: 0, rise: 0, fast: false })
  }
  function look(dx, dy) {
    p.yaw -= dx
    p.pitch = clamp(
      p.pitch - dy * (settings.invert ? -1 : 1),
      p.mode === 'third' ? -1.24 : -1.52,
      p.mode === 'third' ? 0.94 : 1.47,
    )
    if (p.seat) {
      const yaw = p.seat.view
      p.yaw = yaw + clamp(delta(p.yaw, yaw), -1.38, 1.38)
      p.pitch = clamp(p.pitch, -0.84, 0.68)
    }
  }
  function place() {
    if (p.plan) {
      const area = p.plan.areas.find((a) => inPolygon(p.x, p.z, a.p))
      const current = p.room ? roomName(p.room) : area?.label || area?.type
      if (!p.room && area?.note) return [current, area.note]
      if (shrumConcourse(p.level, p.z, p.room))
        return current ? [current, 'Shrum · 9000 Level'] : ['Shrum Science Centre', '9000 Level']
      return [
        current || p.plan.name,
        (current ? p.level.split('-')[0] + ' · ' : '') + levelName(p.level, p.plan),
      ]
    }
    return atlas.place(p.x, p.z, p.y)
  }
  function change(options) {
    model.dispose()
    model = student(options)
    scene.add(model.root)
    model.root.position.set(p.x, p.y, p.z)
    model.root.rotation.y = p.body
  }
  function jumpNow() {
    if (p.held || p.courseHold || p.ride) return
    if (p.mode !== 'fly' && !p.seat) jump = 0.128
  }
  return {
    p,
    start,
    change,
    look,
    go,
    meet,
    act,
    sit,
    previewSeat,
    exit,
    toggleView,
    mount: (mode) => mount(p, mode),
    flight,
    update,
    cameraHome,
    place,
    jump: jumpNow,
    landing,
    mapPin,
    get model() {
      return model
    },
  }
}
