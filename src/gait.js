// One cycle goes from heel strike to the same heel striking again.
// Use the same distance for the motor, the footfalls and the skeleton.
import { Euler, Vector3, Quaternion } from 'three'
import { mix, clamp } from './space.js'

const pi = Math.PI,
  tau = 2 * pi
export const strideLength = (speed, running) =>
  mix(
    mix(1.395, 1.54, clamp((speed - 1.27) / 1.67)),
    mix(2.49, 3.09, clamp((speed - 3.58) / 3.14)),
    running,
  )
export const plantedFor = (run) => mix(0.563, 0.287, run)
const smooth = (x) => {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}
const thigh = 0.435,
  shin = 0.422,
  reach = thigh + shin - 0.0015
const sole = 0.0875,
  heel = 0.064,
  toe = -0.168

export function gait(root, hips, legs) {
  const axis = new Quaternion(),
    aim = new Euler(),
    v = new Vector3(),
    anchor = new Vector3()
  let ground, scale, c, s
  function height(x, z) {
    if (!ground) return 0
    const p = root.position
    const h = (ground(p.x + (x * c + z * s) * scale, p.z + (z * c - x * s) * scale, p.y) - p.y) / scale
    // Ignore a balcony under the next step or a wall just past the toe.
    return Math.abs(h) < 0.49 ? h : 0
  }
  // Sample the underside of the pitched shoe. On stairs the heel can
  // already be on the next tread while the toe is still on the last one.
  function contactY(x, z, yaw, sn, cs, point) {
    const d = point * cs - sole * sn
    return height(x + d * Math.sin(yaw), z + d * Math.cos(yaw)) + point * sn
  }
  function soleHeight(x, z, yaw, pitch, save) {
    const delta = height(x, z + toe) - height(x, z + heel)
    if (Math.abs(delta) < 0.115) pitch += Math.atan2(delta, heel - toe)
    const sn = Math.sin(pitch),
      cs = Math.cos(pitch)
    const fz = z + (pitch > 0 ? heel : toe) * (1 - cs) + sole * sn
    const y =
      sole * cs +
      Math.max(
        contactY(x, fz, yaw, sn, cs, toe),
        contactY(x, fz, yaw, sn, cs, heel),
        contactY(x, fz, yaw, sn, cs, -0.052),
      )
    if (save) {
      save.ankle.set(x, y, fz)
      save.pitch = pitch
    }
    return y
  }
  for (const leg of legs) leg.ankle = new Vector3()
  return function animate(t, phase, speed, running, air, seated, footing, ride = 0) {
    const m = seated ? 0 : smooth(speed / 1.13),
      r = clamp(running) * m
    const contact = plantedFor(r),
      stride = strideLength(speed, r)
    const arc = phase * tau,
      front = Math.cos(arc) * m
    ground = seated || air > 0.16 ? null : footing
    c = Math.cos(root.rotation.y)
    s = Math.sin(root.rotation.y)
    scale = root.scale.y
    const sway = 0.0035 * Math.sin(t * 1.7)
    hips.position.x = seated ? 0 : mix(0.014 + sway, -(0.032 - r * 0.019) * Math.sin(arc), m)
    hips.rotation.set(0, -0.156 * front, seated ? 0 : 0.018 * front + 0.005 * (1 - m), 'YXZ')
    // The centre of mass peaks over the supporting foot when walking,
    // and bottoms out at mid-stance during a run.
    const walk = 0.897 - 0.032 * Math.cos(2 * arc - 0.36)
    const run = 0.872 + 0.053 * Math.cos(2 * arc - 1.836 + pi)
    let hipY = mix(0.937 + sway * 0.42, mix(walk, run, r), m) - 0.04 * air
    const back = height(0, 0.223),
      ahead = height(0, -0.223)
    const steps = Math.abs(back - ahead) > 0.082
    if (steps) for (let i = -5; i <= 4; i++) hipY += height(0, (i + 0.5) * 0.064) / 10
    else hipY += (back + ahead) * 0.5
    for (const leg of legs) {
      const side = leg.s,
        p = (phase + (side === 1 ? 0.5 : 0)) % 1
      const u = clamp((p - contact) / (1 - contact)),
        support = p < contact
      const lift = m * Math.sin(pi * u) ** 1.29
      const span = contact * stride * 0.5
      const swing = span * Math.cos(pi * u) + lift * (0.091 + 0.209 * r)
      // Roll from heel to toe while keeping the contact point fixed in
      // world space. The ankle moves both up and forward around the toe.
      const strike = (0.196 - 0.294 * r) * m,
        release = (0.592 + 0.352 * r) * m
      const pitch = support
        ? strike * (1 - smooth(p / (contact * 0.21))) - release * smooth((p / contact - 0.651) / 0.349)
        : -release * (1 - smooth((u - 0.183) / 0.695)) + strike * smooth((u - 0.652) / 0.29)
      const offset = m * (0.027 + 0.103 * r) + side * 0.051 * (1 - m)
      const z = m * (support ? p * stride - span : swing) + offset
      const x = side * (0.123 - 0.037 * m + 0.007 * r)
      const yaw = -side * (0.137 - 0.093 * m)
      const target = leg.ankle
      soleHeight(x, z, yaw, pitch, leg)
      if (!support) {
        // During swing, anticipate the next landing and clear the nosing.
        // A leg tracking the ground below it would snap at each riser.
        if (ground && m > 0.97) {
          const releaseZ = offset + span + (p - contact) * stride,
            landingZ = releaseZ - stride
          const start = soleHeight(x, releaseZ, yaw, -release)
          const end = soleHeight(x, landingZ, yaw, strike)
          const high = Math.min(0.263, Math.abs(start - end))
          target.y = mix(start, end, smooth(u)) + lift * (0.11 + high * 0.611 + 0.218 * r)
        } else target.y += lift * (0.082 + 0.207 * r)
      }
      // Limit pelvis height using the actual reach of both legs. During
      // the swing the support leg controls height, leaving the other free.
      anchor.copy(leg.upper.position).applyQuaternion(hips.quaternion)
      const dx = target.x - anchor.x - hips.position.x,
        dz = target.z - anchor.z
      const available = Math.sqrt(Math.max(0.24, reach * reach - dx * dx - dz * dz))
      hipY = Math.min(hipY, target.y + available - anchor.y + 0.167 * lift)
    }
    hips.position.y = seated ? 0.5 : hipY
    hips.position.z = 0
    if (ride) {
      const bike = ride === 1
      hips.position.set(0, bike ? 1.036 : 0.967, bike ? 0.108 : 0)
      hips.rotation.set(0, bike ? 0 : -0.99, 0)
      for (const leg of legs) {
        const s = leg.s
        // Each ankle tracks the moving pedal, or a fixed point on the deck.
        leg.pitch = 0
        if (bike)
          leg.ankle.set(0.097 * s, 0.44 + 0.153 * s * Math.cos(arc), -0.061 - 0.153 * s * Math.sin(arc))
        else leg.ankle.set(0.042, 0.204, s * 0.216)
      }
    }
    for (const leg of legs) {
      const { s: side, upper, shin: lower, foot, ankle, pitch } = leg
      // Solve the two-bone chain in the rotating pelvis's local space.
      v.copy(ankle)
        .sub(hips.position)
        .applyQuaternion(axis.copy(hips.quaternion).invert())
        .sub(upper.position)
      const d = clamp(v.length(), 0.102, thigh + shin - 0.0002)
      const bend = Math.acos(clamp((d * d - thigh * thigh - shin * shin) / (2 * thigh * shin), -1, 1))
      const fwd =
        Math.atan2(-v.z, Math.hypot(v.x, v.y)) +
        Math.acos(clamp((d * d + thigh * thigh - shin * shin) / (2 * thigh * d), -1, 1))
      const roll = Math.atan2(v.x, -v.y)
      upper.rotation.set(
        seated ? 1.54 : mix(fwd, side === -1 ? 1.23 : 0.26, air),
        0,
        seated ? side * 0.045 : mix(roll, side * 0.065, air),
        'ZXY',
      )
      lower.rotation.x = seated ? -1.59 : mix(-bend, side === -1 ? -1.35 : -1.12, air)
      aim.set(
        seated ? -0.01 : mix(pitch, -0.54, air),
        ride ? (ride === 1 ? 0 : -1.25 + side * 0.13) : -side * (0.137 - 0.093 * m),
        0,
        'YXZ',
      )
      axis.copy(hips.quaternion).multiply(upper.quaternion).multiply(lower.quaternion).invert()
      foot.quaternion.setFromEuler(aim).premultiply(axis)
    }
  }
}
