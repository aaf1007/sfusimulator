export const gravity = 9.81

export function shotVelocity(p, hoop, power) {
  const dx = hoop.x - p.x,
    dz = hoop.z - p.z,
    dist = Math.hypot(dx, dz)
  const t = 0.97 + dist * 0.074
  const error = power - 0.5
  const factor = 1 + Math.sign(error) * Math.max(0, Math.abs(error) - 0.057) * 0.62
  return [(dx * factor) / t, (hoop.y - (p.y + 1.55)) / t + (gravity * t) / 2, (dz * factor) / t]
}

// Converge on the centre of the view in either camera. A player directly
// beneath the reticle provides the range. Never steer around walls or turn
// a miss into a hit. The simulation still checks collisions along the arc.
export function snowVelocity({ player, eye, others = [] }) {
  const speed = 17
  const x = -Math.sin(player.yaw),
    z = -Math.cos(player.yaw)
  const tip = player.y + 1.55
  const offset = (eye.x - player.x) * x + (eye.z - player.z) * z
  const slope = Math.tan(player.pitch)
  const height = (distance) => eye.y + (distance - offset) * slope
  let nearest = Infinity
  for (const { pose: q } of others) {
    if (q.level || q.mode === 1) continue
    const dx = q.x - player.x,
      dz = q.z - player.z
    const distance = dx * x + dz * z
    if (distance < 0.6 || distance > 24 || distance >= nearest || Math.abs(dx * z - dz * x) > 0.38)
      continue
    const h = height(distance) - q.y
    if (h > 0.08 && h < 1.8) nearest = distance
  }
  const ground = slope < 0 ? offset + (player.y + 0.09 - eye.y) / slope : Infinity
  const range = Number.isFinite(nearest) ? nearest : Math.max(0.35, Math.min(11, ground))
  const elevation = height(range) - tip
  const v2 = speed * speed
  const discriminant = v2 * v2 - gravity * (gravity * range * range + 2 * elevation * v2)
  const pitch =
    discriminant >= 0
      ? Math.atan2(v2 - Math.sqrt(discriminant), gravity * range)
      : Math.min(player.pitch + 0.12, 1.46)
  const forward = Math.cos(pitch) * speed
  return [x * forward, Math.sin(pitch) * speed, z * forward]
}
