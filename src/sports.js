import * as T from 'three'
import { scene } from './kit.js'
import { venues } from './gym.js'
import { basketballCourt, onCourt, outdoorCourts } from './bolton.js'
import { footing, solid } from './space.js'
import { gravity, shotVelocity, snowVelocity } from './throws.js'

const courts = []
for (const [name, venue] of Object.entries(venues)) {
  for (const [dx, dz, yaw, length, width] of venue.pitches) {
    const x = venue.x + dx,
      z = venue.z + dz
    const hoops = [-1, 1].map((side) => {
      const nx = side * Math.sin(yaw),
        nz = side * Math.cos(yaw)
      const range = length * 0.5 - 1.589
      return { x: x + nx * range, y: 3.05, z: z + nz * range, nx, nz }
    })
    courts.push({ name, x, z, hoops, width, length, yaw, level: venue.west ? 'LDC-00' : 'LDC-01' })
  }
}
// Compute outdoor rim heights once the terrain has loaded.
let outdoor
export function courtAt(p) {
  if (p.mode === 'fly') return
  if (p.level === null) {
    outdoor ??= outdoorCourts.map(basketballCourt)
    return outdoor.find((court) => onCourt(p, court))
  }
  // The playable sideline margins overlap in Central Gym. A player's own
  // court takes priority, then the closest boundary in the space between.
  let nearest
  let distance = Infinity
  for (const court of courts) {
    if (p.level !== court.level) continue
    const { x, z, yaw, length, width } = court
    const dx = Math.abs(p.x - x) - (yaw ? length : width) * 0.5
    const dz = Math.abs(p.z - z) - (yaw ? width : length) * 0.5
    if (dx <= 0 && dz <= 0) return court
    if (dx >= 1.4 || dz >= 1.4) continue
    const gap = Math.max(0, dx) ** 2 + Math.max(0, dz) ** 2
    if (gap < distance) {
      nearest = court
      distance = gap
    }
  }
  return nearest
}
export function freeThrowSpot(name) {
  const court = courts.find((c) => c.name === name)
  const hoop = court.hoops[0]
  return [hoop.x - 4.23 * hoop.nx, hoop.z - 4.23 * hoop.nz, court.yaw, 0.19]
}
function makeBall() {
  const ball = new T.Group()
  const color = new T.MeshLambertMaterial({ color: 0xd96821 })
  const strip = new T.MeshLambertMaterial({ color: 0x332627 })
  ball.add(new T.Mesh(new T.SphereGeometry(0.119, 20, 14), color))
  const seam = new T.TorusGeometry(0.119, 0.0026, 4, 36)
  for (const a of [0, Math.PI / 2, -0.61, 0.61]) {
    const line = new T.Mesh(seam, strip)
    if (a === 0) line.rotation.x = Math.PI / 2
    else line.rotation.y = a
    ball.add(line)
  }
  return ball
}
export function sports({ game, party, toast, settings, camera }) {
  const { p } = game
  const active = [],
    flakes = []
  let basketball,
    snow,
    aimStart = null,
    pausedAt = null,
    ready = 0,
    nextSharedThrow = 0,
    made = 0,
    attempts = 0,
    holding = null
  const meter = document.createElement('div')
  meter.className = 'shot-meter'
  meter.hidden = true
  meter.innerHTML = '<b></b><div><i></i></div>'
  document.querySelector('#hud').append(meter)
  const marker = document.createElement('div')
  marker.className = 'snow-aim'
  marker.hidden = true
  document.querySelector('#hud').append(marker)
  function model(kind) {
    if (kind === 'ball') return (basketball ??= makeBall()).clone()
    return (snow ??= new T.Mesh(
      new T.IcosahedronGeometry(0.092, 1),
      new T.MeshLambertMaterial({ color: 0xf7fbff }),
    )).clone()
  }
  function spawn(kind, origin, velocity, own) {
    if (active.length >= 32) return
    const ball = model(kind)
    scene.add(ball)
    ball.position.fromArray(origin)
    active.push({
      kind,
      ball,
      origin,
      level: p.level,
      own,
      velocity: new T.Vector3(...velocity),
      age: 0,
      scored: false,
      court: courtAt(p),
    })
  }
  function receive(packet) {
    if (packet.kind === 'ball' && !courtAt(p)) return
    if (packet.kind === 'snow' && p.plan) return
    spawn(packet.kind, packet.origin, packet.velocity, false)
  }
  function burst(pos) {
    for (let i = 0; i < 10 && flakes.length < 64; i++) {
      const flake = model('snow')
      flake.scale.setScalar(0.22 + Math.random() * 0.18)
      flake.position.copy(pos)
      scene.add(flake)
      flakes.push({
        flake,
        age: 0,
        v: new T.Vector3(Math.random() * 3 - 1.5, Math.random() * 3, Math.random() * 3 - 1.5),
      })
    }
  }
  function reset() {
    // A ball released in the previous session must not change a new score.
    for (let i = active.length - 1; i >= 0; i--) {
      if (!active[i].own) continue
      active[i].ball.removeFromParent()
      active.splice(i, 1)
    }
    aimStart = null
    holding?.removeFromParent()
    holding = null
    meter.hidden = marker.hidden = true
    p.sport = null
    p.snowDay = false
    // The host shares a throw cooldown between sports. Switching from
    // snowballs to basketball must not allow a shot only we can see.
    ready = party?.connected ? nextSharedThrow : 0
    attempts = made = 0
  }
  function begin(kind) {
    reset()
    p.sport = kind
    p.snowDay = kind === 'snow' && settings.weather !== 'Snow'
    if (kind === 'ball') toast('Face a hoop. Tap Shoot, then release in the green zone.', 3900)
    else toast('Aim with the crosshair. Tap Throw or press E.', 3200)
  }
  function target() {
    const court = courtAt(p)
    if (!court) return
    const score = (h) => (p.x - h.x) * Math.sin(p.yaw) + (p.z - h.z) * Math.cos(p.yaw)
    return court.hoops.find((h) => score(h) > 0.4 && score(h) > Math.hypot(p.x - h.x, p.z - h.z) * 0.77)
  }
  // Only stop the meter. A ball in flight, scoring and the shared
  // throw cooldown must keep running while the map is open.
  function pauseAim(paused) {
    if (paused) pausedAt ??= performance.now()
    else if (pausedAt !== null) {
      if (aimStart !== null) aimStart += performance.now() - pausedAt
      pausedAt = null
    }
  }
  const strength = (now) => 0.5 - 0.5 * Math.cos(((pausedAt ?? now) - aimStart) * 0.00325)
  function use() {
    if (!p.sport) return false
    const now = performance.now()
    if (now < ready) return true
    let velocity
    if (p.sport === 'ball') {
      if (pausedAt !== null) return true
      const hoop = target()
      if (!hoop) {
        toast('Turn toward a hoop')
        return true
      }
      const distance = Math.hypot(p.x - hoop.x, p.z - hoop.z)
      if (distance > 14.5) {
        toast('Move inside half court')
        return true
      }
      if (aimStart === null) {
        aimStart = now
        return true
      }
      velocity = shotVelocity(p, hoop, strength(now))
      attempts++
    } else {
      velocity = snowVelocity({ player: p, eye: camera.position, others: party?.players?.values() })
    }
    const kind = p.sport
    p.wave = 1.42
    p.emote = 3
    aimStart = null
    spawn(kind, [p.x, p.y + 1.55, p.z], velocity, true)
    party?.projectile?.(kind, velocity)
    if (party?.connected) nextSharedThrow = now + 610
    ready = now + (kind === 'ball' ? 1750 : 610)
    return true
  }
  function simulate(shot, dt) {
    const { ball, velocity: v, kind, court } = shot
    const pos = ball.position
    if (shot.level !== p.level || !p.ready || shot.age > 5) return false
    const slices = Math.ceil(dt / 0.009)
    const step = dt / slices
    for (let i = 0; i < slices; i++) {
      shot.age += step
      const before = pos.y
      pos.addScaledVector(v, step)
      pos.y -= 0.5 * gravity * step * step
      v.y -= gravity * step
      ball.rotation.x += step * 6
      const ground = footing(pos.x, pos.z, pos.y)
      if (kind === 'snow') {
        let hit = pos.y < ground + 0.09 || solid(pos.x, pos.y - 0.08, pos.z, 0.08, 0.16)
        if (shot.age > 0.065) {
          if (shot.own && party?.players) {
            for (const actor of party.players.values()) {
              const q = actor.pose
              if (
                !q.level &&
                Math.hypot(pos.x - q.x, pos.z - q.z) < 0.43 &&
                pos.y > q.y &&
                pos.y < q.y + 1.8
              ) {
                hit = true
                toast('Snowball hit!')
                break
              }
            }
          } else if (
            !shot.own &&
            Math.hypot(pos.x - p.x, pos.z - p.z) < 0.45 &&
            pos.y > p.y &&
            pos.y < p.y + 1.8
          ) {
            hit = true
            toast('Snowball!')
          }
        }
        if (hit) {
          burst(pos)
          return false
        }
        continue
      }
      if (pos.y <= ground + 0.12 && v.y < 0) {
        pos.y = ground + 0.12
        v.y *= -0.68
        v.x *= 0.78
        v.z *= 0.78
        if (v.y < 0.5) return false
      }
      if (solid(pos.x, pos.y - 0.1, pos.z, 0.1, 0.2)) return false
      for (const hoop of court?.hoops || []) {
        const x = pos.x - hoop.x,
          z = pos.z - hoop.z
        const dist = Math.hypot(x, z)
        if (!shot.scored && before > hoop.y && pos.y <= hoop.y && dist < 0.134) {
          shot.scored = true
          if (shot.own && p.sport === 'ball') {
            made++
            toast('Swish!  ' + made + ' / ' + attempts)
          }
        }
        const speed = v.x * hoop.nx + v.z * hoop.nz
        if (
          speed > 0 &&
          Math.abs(x * hoop.nz - z * hoop.nx) < 0.94 &&
          x * hoop.nx + z * hoop.nz >= 0.24 &&
          x * hoop.nx + z * hoop.nz < 0.36 &&
          pos.y > 2.88 &&
          pos.y < 4.05
        ) {
          v.x -= 1.72 * speed * hoop.nx
          v.z -= 1.72 * speed * hoop.nz
        }
        if (!shot.scored && v.y < 0 && Math.hypot(dist - 0.229, pos.y - hoop.y) < 0.116 && dist > 0.133)
          v.y *= -0.57
      }
    }
    return true
  }
  function tick(dt) {
    for (let i = active.length - 1; i >= 0; i--) {
      if (!simulate(active[i], dt)) {
        active[i].ball.removeFromParent()
        active.splice(i, 1)
      }
    }
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i]
      f.v.y -= gravity * dt
      f.flake.position.addScaledVector(f.v, dt)
      f.age += dt
      if (f.age > 0.43 || p.plan || !p.ready) {
        f.flake.removeFromParent()
        flakes.splice(i, 1)
      }
    }
    if (!p.sport) return
    if (
      !p.ready ||
      p.seat ||
      p.ride ||
      p.mode === 'fly' ||
      p.challenge ||
      p.competing ||
      (p.sport === 'ball' ? !courtAt(p) : p.plan || (!p.snowDay && settings.weather !== 'Snow'))
    )
      return reset()
    const now = performance.now()
    marker.hidden = p.sport !== 'snow'
    if (p.sport === 'ball') {
      meter.hidden = false
      meter.querySelector('b').textContent = `Hoops · ${made} / ${attempts}`
      const bar = meter.querySelector('div')
      bar.hidden = aimStart === null
      if (aimStart !== null) bar.firstChild.style.left = strength(now) * 100 + '%'
      if (!holding) {
        holding = model('ball')
        scene.add(holding)
      }
      holding.visible = now >= ready
      const c = Math.cos(p.yaw),
        s = Math.sin(p.yaw)
      const y = aimStart === null ? 0.14 + 0.88 * Math.abs(Math.sin(now * 0.005)) : 1.24
      holding.position.set(p.x + 0.34 * c - 0.43 * s, p.y + y, p.z - 0.34 * s - 0.43 * c)
    }
  }
  function cue() {
    if (p.sport && performance.now() < ready)
      return { type: 'sport', text: p.sport === 'ball' ? 'Getting the ball…' : 'Packing snow…' }
    if (p.sport)
      return {
        type: 'sport',
        text: p.sport === 'ball' ? (aimStart === null ? 'Shoot' : 'Release') : 'Throw snowball',
      }
    if (p.challenge || p.competing || p.seat || p.ride || p.hint || p.mode === 'fly') return null
    if (courtAt(p)) return { type: 'hoops', text: 'Play basketball' }
    if (!p.plan && settings.weather === 'Snow') return { type: 'snow', text: 'Pick up snowballs' }
    return null
  }
  return { receive, begin, reset, tick, cue, use, pauseAim }
}
