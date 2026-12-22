import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { inGardenWater } from './garden-water.js'
import { canStep, clamp, crossesWall, footing, outdoorRadius, solid } from './space.js'

export const ridingHint = 'Steer left or right · Back to brake · Hold back from rest to reverse'
export const bikeRacks = []
export function rackNearby(p) {
  let closest,
    distance = Infinity
  for (const rack of bikeRacks) {
    if (Math.abs(p.y - rack.y) >= 0.76) continue
    const d = Math.hypot(p.x - rack.x, p.z - rack.z)
    if (d >= rack.reach || d >= distance) continue
    closest = rack
    distance = d
  }
  return closest
}
// Compare headings with the same wheel contact and step limits as riding.
// Use smaller samples near the start to catch a post beside a wheel.
function openDistance(p, ride, body, limit = 8) {
  const trial = { ride, body, x: p.x, y: p.y, z: p.z, grounded: true }
  const dx = -Math.sin(body),
    dz = -Math.cos(body)
  let range = 0
  for (let d = 0; d < limit + 0.001; d += d < 2 ? 0.02 : 0.05) {
    const x = p.x + dx * d,
      z = p.z + dz * d
    const y = footing(x, z, trial.y)
    if (
      !canStep(trial, x, z, y, outdoorRadius) ||
      !rollsThrough(trial, x, y, z) ||
      crossesWall(trial, x, z, outdoorRadius)
    )
      break
    trial.x = x
    trial.y = y
    trial.z = z
    range = d
  }
  return range
}

// Some racks face a building or a kerb. Aim the front wheel along an
// open side of the rack so pressing forward works on the first try.
function bikeHeading(p, rack) {
  const away = Math.atan2(rack.x - p.x, rack.z - p.z)
  // Near the rack, starting parallel lets both wheels clear it. Use the
  // same body radius as walking so standing right beside it still works.
  const headings = [away, rack.yaw + Math.PI / 2, rack.yaw - Math.PI / 2, rack.yaw, rack.yaw + Math.PI]
  for (let i = 1; i <= 6; i++) headings.push(away + (i * Math.PI) / 8, away - (i * Math.PI) / 8)
  let best,
    range = 1.35
  for (const body of headings) {
    const distance = openDistance(p, 1, body)
    if (distance > range) {
      best = body
      range = distance
    }
    if (range > 7.99) break
  }
  return best
}

// A scenic viewpoint can face straight into a pond or planter. Keep the
// current heading when possible, then turn just enough to start rolling.
function boardHeading(p) {
  const pushOff = 7.25
  let best = p.yaw,
    range = openDistance(p, 2, best)
  // A bench beside a narrow lane can leave only a few degrees clear.
  // Search more finely in front of the rider before trying wider turns.
  for (let deg = 2.5; deg <= 180 && range < pushOff; deg += deg < 30 ? 2.5 : 7.5) {
    const angle = (deg * Math.PI) / 180
    for (const yaw of [p.yaw + angle, p.yaw - angle]) {
      const distance = openDistance(p, 2, yaw)
      if (distance <= range) continue
      best = yaw
      range = distance
      if (range >= pushOff) break
    }
  }
  return range > 1.35 ? best : undefined
}
function rideStart(p, rack) {
  const heading = rack ? bikeHeading : boardHeading
  const yaw = heading(p, rack)
  if (yaw !== undefined) return { x: p.x, y: p.y, z: p.z, yaw }
  // In a tight corner the rider can take one short step before mounting.
  // Never reposition across a post, wall or stair.
  const away = rack ? Math.atan2(rack.x - p.x, rack.z - p.z) : p.yaw + Math.PI
  for (const distance of [0.12, 0.3, 0.55]) {
    for (let i = 0; i < 16; i++) {
      const angle = away + (i * Math.PI) / 8
      const x = p.x - Math.sin(angle) * distance,
        z = p.z - Math.cos(angle) * distance
      if (crossesWall(p, x, z, outdoorRadius)) continue
      const y = footing(x, z, p.y)
      if (Math.abs(y - p.y) > 0.082 || !canStep(p, x, z, y, outdoorRadius)) continue
      const yaw = heading({ x, y, z, yaw: p.yaw }, rack)
      if (yaw !== undefined) return { x, y, z, yaw }
    }
  }
}
export function rentalSpot(p) {
  const sorted = bikeRacks
    .slice()
    .sort((a, b) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(p.x - b.x, p.z - b.z))
  // Closely spaced rows can block both the front and back. Try the ends
  // before sending the player to a different rack.
  for (const r of sorted)
    for (const offset of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
      const yaw = r.yaw + offset
      const x = r.x + 2 * Math.sin(yaw),
        z = r.z + 2 * Math.cos(yaw)
      const y = footing(x, z, r.y)
      const spot = { x, y, z }
      if (Math.abs(r.y - y) >= 0.67 || solid(x, y, z, 0.56) || rackNearby(spot) !== r) continue
      // Keep the height we checked. West Parkade's rack sits on the
      // drive below a footbridge at the same map coordinates.
      if (bikeHeading(spot, r) !== undefined) return { ...spot, yaw, title: 'Bike rack', kind: 'point' }
    }
}
export function mount(p, mode) {
  if (
    mode &&
    (p.plan || p.mode === 'fly' || p.seat || !p.grounded || p.held || p.challenge || p.competing)
  )
    return false
  if (mode) {
    if (inGardenWater(p)) return false
    const rack = mode === 1 ? rackNearby(p) : null
    if (mode === 1 && !rack) return false
    const start = rideStart(p, rack)
    if (!start) return false
    Object.assign(p, start)
  }
  p.ride = mode
  p.braking = false
  p.backAngle = undefined
  p.backHeld = 0
  p.approachHeading = p.body = p.yaw
  p.rideSpeed = p.speed = p.vx = p.vz = p.tilt = p.phase = 0
  return true
}
function grade(p, distance) {
  return footing(p.x - Math.sin(p.body) * distance, p.z - Math.cos(p.body) * distance, p.y) - p.y
}

const bikeAxle = 0.55,
  bikeRadius = 0.345,
  tireWidth = 0.055,
  tireEnd = bikeAxle + bikeRadius - tireWidth
const axleOffset = (ride) => (ride === 1 ? bikeAxle : 0.29)

const rollDirections = Array.from({ length: 8 }, (_, i) => {
  const angle = (i * Math.PI) / 4
  return [Math.sin(angle), Math.cos(angle)]
})
// A post and a kerb can pinch opposite wheels when stopped. Look
// up to half a metre away for room to continue the turn.
// Only move one checked step, no farther than the wheel would travel.
function makeRoom(p, before, sweep, move) {
  const next = p.body
  const ahead = before + Math.sign(next - before) * 0.24
  let blocked = 0
  for (let n = 1; n <= 10; n++) {
    for (let i = 0; i < rollDirections.length; i++) {
      if (blocked & (1 << i)) continue
      const [dx, dz] = rollDirections[i]
      const x = p.x + 0.05 * n * dx,
        z = p.z + 0.05 * n * dz
      const y = footing(x, z, p.y)
      if (!canStep(p, x, z, y, outdoorRadius) || !rollsThrough(p, x, y, z, before)) {
        blocked |= 1 << i
        continue
      }
      if (!rollsThrough(p, x, y, z, ahead) || !rollsThrough(p, x, y, z)) continue
      const u = p.x + dx * sweep,
        v = p.z + dz * sweep
      if (move(u, v, outdoorRadius)) return true
      // Back out before turning if the tyre is still touching the post.
      p.body = before
      if (move(u, v, outdoorRadius)) return true
      p.body = next
    }
  }
  return false
}

// Turning on the spot can swing either wheel through a wall. If the
// centre pivot is blocked, keep the wheel at the wall still and swing
// the other one around it. Use the same collision checks as forward motion.
function pivot(p, rotation, move) {
  if (!rotation) return
  const before = p.body
  p.body += rotation
  if (rollsThrough(p, p.x, p.y, p.z)) return
  const offset = p.ride === 1 ? tireEnd : axleOffset(p.ride)
  const sweep = offset * Math.abs(rotation)
  if (Math.abs(p.rideSpeed) < 0.5 && makeRoom(p, before, sweep, move)) return
  const dx = offset * (Math.sin(p.body) - Math.sin(before))
  const dz = offset * (Math.cos(p.body) - Math.cos(before))
  if (move(p.x + dx, p.z + dz, outdoorRadius) || move(p.x - dx, p.z - dz, outdoorRadius)) return
  // In a corner, roll just far enough to turn. Bound this adjustment
  // by the arc the wheel would have covered during this step.
  const x = Math.sin(before) * sweep,
    z = Math.cos(before) * sweep
  if (move(p.x + x, p.z + z, outdoorRadius) || move(p.x - x, p.z - z, outdoorRadius)) return
  p.body = before
}
// Try the nearest clear line for the rear wheel. If the nose is
// already pressed against a wall, straighten towards the approach
// as the front wheel pivots off the obstruction.
function reverseHeading(p) {
  const open = (a) => openDistance(p, p.ride, a + Math.PI, 1.5)
  let best = p.body,
    range = open(p.body)
  for (let i = 1; i <= 36 && range < 1.49; i++) {
    const angle = (i * Math.PI) / 72
    for (const a of [p.body - angle, p.body + angle]) {
      const distance = open(a)
      if (distance > range) {
        range = distance
        best = a
      }
    }
  }
  return range >= 0.85 ? best : p.approachHeading
}

const reverseDelay = 0.55
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a))

export function steer(p, dt, input, move) {
  const bike = p.ride === 1
  const brake = input.z < -0.1 || input.rise > 0
  // A bike can fit between two cars where it cannot turn around.
  // A sustained brake always stops. Hold back from rest to walk it out.
  p.braking = brake && (p.braking || p.rideSpeed > 0 || input.rise > 0)
  p.backHeld = input.z < -0.5 && !p.braking ? p.backHeld + dt : 0
  // If a stationary turn ran out of room, straighten the wheels
  // along the approach before backing up. Steering always takes over.
  if (p.rideSpeed > 0) p.approachHeading = p.body
  if (p.backHeld <= reverseDelay || Math.abs(input.x) > 0.1) p.backAngle = undefined
  else if (p.backHeld - dt <= reverseDelay && Math.cos(p.yaw - p.body) < 0.99)
    p.backAngle = reverseHeading(p)
  const turn = -input.x * (bike ? 1.94 : 2.28) * dt
  p.yaw += turn
  const delta = (p.backAngle ?? p.yaw) - p.body
  const rotation = clamp(wrapAngle(delta), -dt * 2.8, dt * 2.8)
  pivot(p, rotation, move)
  if (p.backAngle !== undefined) {
    p.yaw += clamp(wrapAngle(p.body - p.yaw), -dt * 2.8, dt * 2.8)
  } else if (turn && Math.abs(delta - turn) <= 0.215) {
    // Let the camera lead a tight turn a little. If the wheels jam,
    // holding steer should not spin the view back through a parked car.
    p.yaw = p.body + clamp(p.yaw - p.body, -0.21, 0.21)
  }
  const acceleration = bike ? 5.4 : 3.8
  const limit = (bike ? 9.1 : 6.6) * (input.fast ? 1.33 : 1)
  const slope = clamp(grade(p, 0.56) / 0.56, -0.32, 0.32)
  const thrust = Math.max(0, input.z) * acceleration
  const loss = brake ? 14 : 1.1 + 0.008 * p.rideSpeed ** 2 + 5 * slope
  if (p.backHeld > reverseDelay && (p.backAngle === undefined || Math.cos(delta) > 0.999))
    p.rideSpeed = Math.max(input.z * 1.65, p.rideSpeed - 3.8 * dt)
  // A stopped rider can plant a foot. Downhill coasting starts only
  // after pushing off, including when the player lets go of reverse.
  else if (p.rideSpeed <= 0 && !thrust) p.rideSpeed = 0
  else p.rideSpeed = clamp(p.rideSpeed + (thrust - loss) * dt, 0, Math.max(limit, p.rideSpeed - 4 * dt))
  p.vx = -Math.sin(p.body) * p.rideSpeed
  p.vz = -Math.cos(p.body) * p.rideSpeed
  p.tilt +=
    (clamp((-rotation / Math.max(0.001, dt)) * p.rideSpeed * 0.075, -1, 1) - p.tilt) *
    (1 - Math.exp(-dt * 8))
}

// Check both wheel contacts before a move. An abrupt riser is impassable
// even where a walking avatar can step over it.
export function rollsThrough(p, x, y, z, heading = p.body) {
  if (Math.abs(y - p.y) > 0.084) return false
  const offset = axleOffset(p.ride)
  const dx = -Math.sin(heading),
    dz = -Math.cos(heading)
  for (const side of [-1, 1]) {
    const u = x + side * offset * dx,
      v = z + side * offset * dz
    const h = footing(u, v, y)
    const mid = footing((u + x) / 2, (v + z) / 2, y)
    if (
      Math.abs(h - y) > offset * 0.39 ||
      Math.abs((y + h) * 0.5 - mid) > 0.047 ||
      solid(u, h, v, 0.16, 1.1)
    )
      return false
    // The bicycle rim extends past the axle. Check its leading edge
    // against the wall without widening the bicycle through narrow lanes.
    if (p.ride === 1) {
      const end = side * tireEnd
      if (solid(x + end * dx, h, z + end * dz, tireWidth, 2 * bikeRadius)) return false
    }
  }
  return true
}

const material = new T.MeshLambertMaterial({ vertexColors: true })
const steel = 0xbfc8cd,
  ink = 0x242931,
  paint = 0xc42439
const up = new T.Vector3(0, 1, 0)
function assembly(build) {
  const geos = []
  function shape(g, colour, x, y, z) {
    const tint = new T.Color(colour)
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    geos.push(g.translate(x, y, z))
  }
  const box = (x, y, z, w, h, d, c) => shape(new T.BoxGeometry(w, h, d), c, x, y, z)
  function tube(a, b, r, c) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a))
    const g = new T.CylinderGeometry(r, r, v.length(), 7)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, v.normalize()))
    shape(g, c, ...a.map((n, i) => (n + b[i]) / 2))
  }
  build({ shape, box, tube })
  const mesh = new T.Mesh(mergeGeometries(geos), material)
  geos.forEach((g) => g.dispose())
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

function wheel(bike) {
  return assembly(({ shape, tube }) => {
    if (bike) {
      shape(new T.TorusGeometry(0.318, 0.027, 7, 30).rotateY(Math.PI / 2), ink, 0, 0, 0)
      shape(new T.TorusGeometry(0.293, 0.009, 5, 30).rotateY(Math.PI / 2), steel, 0, 0, 0)
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5
        tube([0, 0, 0], [0, Math.sin(a) * 0.295, Math.cos(a) * 0.295], 0.004, steel)
      }
      tube([0, 0, 0], [0, 0.295, 0], 0.012, 0xf2b34b)
    } else {
      for (const s of [-1, 1]) tube([s * 0.083, 0, 0], [s * 0.12, 0, 0], 0.038, 0xe6b550)
    }
    tube([-0.08, 0, 0], [0.08, 0, 0], 0.019, ink)
  })
}
function frame({ box, tube }) {
  const crank = [0, 0.34, -0.105],
    seat = [0, 0.845, 0.111],
    front = [0, 0.778, -0.439]
  for (const [a, b] of [
    [crank, seat],
    [seat, front],
    [front, crank],
  ])
    tube(a, b, 0.025, paint)
  for (const side of [-1, 1]) {
    const rear = [side * 0.055, bikeRadius, bikeAxle]
    tube(rear, seat, 0.013, paint)
    tube(rear, crank, 0.017, paint)
    tube(front, [side * 0.055, bikeRadius, -bikeAxle], 0.018, ink)
  }
  tube([0, 0.8, 0.096], [0, 0.919, 0.133], 0.019, steel)
  box(0, 0.931, 0.102, 0.168, 0.061, 0.243, ink)
  tube(front, [0, 1.054, -0.495], 0.023, steel)
  tube([-0.28, 1.054, -0.495], [0.28, 1.054, -0.495], 0.021, ink)
  tube([-0.041, 0.34, -0.105], [0.041, 0.34, -0.105], 0.095, ink)
  box(0, 0.786, -0.476, 0.069, 0.049, 0.034, 0xffecb3)
  box(0, 0.861, 0.145, 0.061, 0.047, 0.042, 0xff3c38)
}
function deck({ box, tube }) {
  box(0, 0.09, 0, 0.236, 0.034, 0.87, 0x176b70)
  box(0, 0.111, 0, 0.229, 0.01, 0.842, ink)
  for (const s of [-1, 1]) {
    box(0, 0.08, s * 0.284, 0.086, 0.049, 0.074, steel)
    tube([-0.109, 0.105, s * 0.43], [0.109, 0.105, s * 0.43], 0.021, 0xf2bd61)
  }
}

const vehicles = new Map()
function vehicle(mode) {
  if (!vehicles.has(mode)) {
    const bike = mode === 1,
      root = new T.Group()
    root.name = bike ? 'Campus bicycle' : 'Longboard'
    root.add(assembly(bike ? frame : deck))
    const rim = wheel(bike)
    for (const side of [-1, 1]) {
      const w = rim.clone()
      w.position.set(0, bike ? bikeRadius : 0.038, side * (bike ? bikeAxle : 0.284))
      root.add(w)
    }
    if (bike) {
      root.add(assembly(({ tube }) => tube([0, -0.153, 0], [0, 0.153, 0], 0.016, steel)))
      for (const side of [-1, 1])
        root.add(assembly(({ box }) => box(side * 0.086, 0, 0, 0.143, 0.024, 0.104, ink)))
    }
    vehicles.set(mode, root)
  }
  return vehicles.get(mode).clone()
}

export function rider(root) {
  let active,
    kind = 0
  return function ride(mode, phase, speed, turn, ground) {
    if (mode !== kind) {
      active?.removeFromParent()
      active = mode ? vehicle(mode) : null
      if (active) root.add(active)
      kind = mode
      root.rotation.x = root.rotation.z = 0
    }
    if (!active) return
    const bike = mode === 1
    const angle = phase * Math.PI * 2
    const { x, y, z } = root.position,
      yaw = root.rotation.y
    if (ground) {
      const h = (d) => ground(x - d * Math.sin(yaw), z - d * Math.cos(yaw), y)
      const d = bike ? bikeAxle : 0.284
      root.rotation.set(clamp(Math.atan2(h(d) - h(-d), 2 * d), -0.33, 0.33), yaw, -turn * 0.105, 'YXZ')
    }
    const [, rear, front, crank, left, right] = active.children
    rear.rotation.x = front.rotation.x = -angle * (bike ? 2 : 10)
    if (bike) {
      crank.position.set(0, 0.34, -0.105)
      crank.rotation.x = -angle
      for (const [part, s] of [
        [left, -1],
        [right, 1],
      ])
        part.position.set(0, 0.34 + s * 0.153 * Math.cos(angle), -0.105 - s * 0.153 * Math.sin(angle))
    }
  }
}
