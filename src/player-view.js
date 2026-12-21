import { Vector3 } from 'three'
import { cameraDistance, clamp } from './space.js'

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
