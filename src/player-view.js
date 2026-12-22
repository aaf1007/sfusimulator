import { Vector3 } from 'three'
import { coordinatesOn, handoff, levelsAt } from './flights.js'
import { cameraDistance, clamp } from './space.js'

// In third person the lens can be a full flight behind the player.
// Make room for the step edges and the rail before the wall test has
// to pull the camera all the way into the avatar.
export function indoorOrbit(p, yaw, focusHeight) {
  let reach = p.zoom,
    proximity = 0
  for (const f of levelsAt(p.level) || []) {
    if (f.turn) continue
    const [t, d] = coordinatesOn(f, p.x, p.z)
    const lateral = Math.max(0, Math.abs(d) - f.width / 2)
    const outside = Math.max(0, -t, t - f.run, lateral)
    // Smooth out the change of view on the landing, then restore the
    // ordinary corridor camera as the opening recedes.
    proximity = Math.max(proximity, 1 - Math.max(0, outside - 2.4) / 3.8)
    const ease = 2.1 * outside
    if (ease >= reach) continue
    const along = Math.sin(yaw - f.angle) * Math.cos(p.pitch)
    const rise = f.grade * Math.max(0, along) + Math.sin(p.pitch)
    if (rise > 0) reach = Math.min(reach, 0.85 / rise + ease)
    if (along >= 0) continue
    // At the change of floor, the sightline must fit through the opening
    // even when the new plan has a slab over the lower landing.
    const back = t + 2.1 * Math.max(0, handoff(f, false) - t)
    reach = Math.min(reach, back / -along - 0.28 + 2.1 * lateral)
  }
  const lift = proximity * clamp((p.pitch + 0.35) * 1.12, 0, 0.7)
  // The ceiling limit travels with the player's feet. Apply it along the
  // ray we test, so changing the floor origin cannot move the lens.
  if (p.pitch < 0) reach = Math.min(reach, (2.85 - focusHeight - lift) / -Math.sin(p.pitch))
  return { reach: Math.max(0.8, reach), proximity, lift }
}

// Keep the head in frame when a rail leaves room for only a close-up.
export function stairOffset(orbit, distance) {
  return orbit.lift - 0.29 * orbit.proximity * clamp((1.45 - distance) / 0.73)
}

const ray = new Vector3()

export function seesPlayer(origin, target, belowLimit) {
  const distance = ray.subVectors(target, origin).length()
  return cameraDistance(origin, ray.normalize(), distance, belowLimit) >= distance - 0.266
}

// Use the same margins when choosing a view and when displaying name tags.
export function studentInView(camera, world, screen, belowLimit) {
  screen.copy(world).project(camera)
  if (screen.z < 0 || screen.z > 1 || Math.abs(screen.x) > 0.94 || Math.abs(screen.y) > 0.94)
    return false
  return seesPlayer(camera.position, world, belowLimit)
}

// Measure the gap from the sightline to a head or shoulders. Player models
// are absent from the solid map and a seated student's eyes are lower.
function clearance(origin, sight, person) {
  const dx = person.x - origin.x,
    dz = person.z - origin.z
  const t = clamp((dx * sight.x + dz * sight.z) / Math.max(1e-8, sight.x ** 2 + sight.z ** 2))
  const height = origin.y + t * sight.y - person.y + (person.mode === 2 ? 0.36 : 0)
  const radius = height > 1.84 || height < 0 ? 0 : height > 1.5 ? 0.235 : 0.38
  return Math.hypot(dx - t * sight.x, dz - t * sight.z) - radius
}

export function viewPastStudents(origin, head, self, guests) {
  ray.subVectors(head, origin)
  const gap = self ? clearance(origin, ray, self) : 1
  // When no angle clears the whole group, first clear our own backpack.
  if (gap < 0) return gap - 1
  let smallest = gap
  for (const other of guests) smallest = Math.min(smallest, clearance(origin, ray, other))
  return smallest
}
