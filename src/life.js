import { strideLength } from './gait.js'
import { diningGuests } from './dining.js'
import * as T from 'three'
import { clearance } from './underpasses.js'
import { student } from './student.js'
import { scene, mat, PI, TAU, night } from './kit.js'
import { floorAt, footing, clamp, solid } from './space.js'
import { benches } from './garden.js'
import { studentSeats, walkGrid, landings } from './inside.js'
import { route } from './navigation.js'

const looks = [
  [4, 2, 0, 1, 2],
  [1, 0, 3, 4, 1],
  [3, 3, 0, 2, 0],
  [5, 4, 0, 3, 0],
  [7, 1, 1, 0, 2],
  [2, 2, 0, 5, 1],
  [6, 5, 2, 3, 0],
  [0, 0, 1, 1, 1],
  [5, 1, 0, 4, 3],
  [1, 3, 0, 2, 3],
  [4, 5, 1, 3, 3],
  [2, 1, 3, 0, 0],
  [0, 2, 1, 5, 3],
  [6, 0, 1, 1, 1],
  [2, 4, 0, 0, 3],
  [5, 5, 0, 0, 0],
]
function makeCrowd() {
  // Keep one shared skeleton per outfit and copy the posed transforms into a single batch.
  const cast = looks.map(([hoodie, skin, hair, style, pack], i) => {
    const model = student({ hoodie, skin, hair, style, pack, glasses: i % 6 === 2 ? 1 : 0 }, true)
    model.parts = model.meshes.slice(0, -1)
    return model
  })
  const capacity = 52,
    n = cast[0].parts.length
  const count = cast.reduce(
    (acc, model) => acc + model.parts.reduce((a, m) => a + m.geometry.attributes.position.count, 0),
    0,
  )
  const batch = new T.BatchedMesh(n * capacity, count, 0, cast[0].parts[0].material)
  batch.castShadow = batch.receiveShadow = true
  batch.frustumCulled = false
  batch.perObjectFrustumCulled = false
  batch.sortObjects = false
  scene.add(batch)
  const shadows = new T.InstancedMesh(new T.PlaneGeometry(1.22, 0.919), mat('shade'), capacity)
  shadows.frustumCulled = false
  scene.add(shadows)
  for (const model of cast) model.ids = model.parts.map((m) => batch.addGeometry(m.geometry))
  const indices = [],
    previous = new Int16Array(capacity).fill(-1)
  for (let i = 0; i < n * capacity; i++) {
    indices.push(batch.addInstance(0))
    batch.setVisibleAt(i, false)
  }
  let i = 0,
    drawn = 0,
    dark = 0
  return {
    start() {
      i = 0
      dark = 0
    },
    pose(actor, t) {
      if (i >= capacity) return
      const { x, y, z, heading, speed, step, seat, style, size, seed } = actor
      const model = cast[style],
        root = model.root
      root.position.set(x, y, z)
      root.scale.setScalar(size)
      root.rotation.y = heading
      const look = seat
        ? 0.23 * Math.sin(t * 0.7 + seed)
        : speed < 0.6
          ? 0.51 * Math.sin(t * 0.834 + seed)
          : 0.161 * Math.sin(t * 0.917 + seed)
      model.pose(t + seed, step, speed, actor.jog ? 1 : 0, 0, 0, look, !!seat, footing)
      for (let j = 0; j < n; j++) {
        const index = indices[i * n + j]
        if (previous[i] !== style) batch.setGeometryIdAt(index, model.ids[j])
        if (i >= drawn) batch.setVisibleAt(index, true)
        batch.setMatrixAt(index, model.parts[j].matrixWorld)
      }
      if (!seat) shadows.setMatrixAt(dark++, model.meshes.at(-1).matrixWorld)
      previous[i++] = style
    },
    finish() {
      if (i < drawn) for (let j = n * i; j < n * drawn; j++) batch.setVisibleAt(j, false)
      drawn = i
      shadows.count = dark
      shadows.instanceMatrix.needsUpdate = true
      batch.visible = drawn > 0
      shadows.visible = dark > 0
    },
  }
}
function walk(points, i, frac, jog = false) {
  let length = 0
  const path = []
  for (let n = 1; n < points.length; n++) {
    const [x, z] = points[n - 1],
      [u, v] = points[n]
    const len = Math.hypot(u - x, v - z)
    if (len < 0.01) continue
    path.push({
      limit: clearance(points[n - 1], points[n]),
      x,
      z,
      u: (u - x) / len,
      v: (v - z) / len,
      from: length,
      to: length + len,
      heading: Math.atan2(x - u, z - v),
    })
    length += len
  }
  if (!path.length) return null
  const speed = jog ? 3.58 : 1.19 + ((i * 773) % 19) * 0.017
  const pause = jog ? 0.734 : 1.34 + ((i * 7) % 5)
  const duration = length / speed + pause
  const actor = {
    size: 0.915 + ((i * 217) % 19) * 0.0078,
    style: (i * 7 + 3) % looks.length,
    seed: i * 23.371,
    step: 0,
    jog,
    update(clock) {
      const t = clock + duration * 2 * frac,
        pass = Math.floor(t / duration),
        reverse = pass % 2 === 1
      const elapsed = t % duration
      const d = Math.min(length, elapsed * speed),
        dist = reverse ? length - d : d
      const leg = path.findIndex((k) => k.to >= dist),
        part = path[Math.max(leg, 0)]
      const at = dist - part.from
      this.x = part.x + part.u * at
      this.z = part.z + part.v * at
      this.y = floorAt(this.x, this.z, part.limit)
      this.speed = elapsed < duration - pause ? speed : 0
      this.step = (d / (strideLength(speed, jog ? 1 : 0) * this.size) + frac) % 1
      this.heading = part.heading + (reverse ? PI : 0)
      const next = path[leg + (reverse ? -1 : 1)],
        left = reverse ? at : part.to - dist
      if (next && left < 0.56) {
        const diff = next.heading - part.heading
        this.heading += Math.atan2(Math.sin(diff), Math.cos(diff)) * clamp(1 - left / 0.56)
      }
      if (!this.speed) this.heading += PI * clamp(1 - (duration - elapsed) / 0.67)
    },
  }
  return actor
}
function sitter(seat, i) {
  return {
    x: seat.x,
    y: seat.y - 1.18,
    z: seat.z,
    heading: seat.angle,
    size: 0.96 + (i % 4) * 0.019,
    seed: i * 18.749,
    step: 0,
    speed: 0,
    seat,
    style: [8, 10, 9, 14, 12, 3, 6][i % 7],
  }
}
function outdoors(routes) {
  const people = []
  for (let { id: i, points } of routes) {
    const offset = i === 0 ? 0.164 : i === 1 ? 0.702 : i === 2 ? 0.987 : (i * 0.6781792) % 1
    const jog = [30, 31, 52, 59].includes(i)
    const count = [11, 12, 14, 17, 20, 22, 23, 27, 38, 42, 43, 46].includes(i)
      ? 3
      : i > 48 || [0, 1, 2, 3, 6, 9, 10, 33].includes(i)
        ? 1
        : 2
    for (let n = 0; n < count; n++) people.push(walk(points, i + 5 + n * 13, offset + n / count, jog))
  }
  for (let i = 0; i < benches.length; i++)
    if ((i * 37 + 3) % 13 === 0) people.push(sitter(benches[i], i))
  // Pairs between classes. Keep them out of the main travel lane.
  let k = 1
  for (const [x, z, yaw] of [
    [-43, -4, 1.81],
    [-102, 8, 1.98],
    [-126, -11.1, 0.9],
    [-149, -8.12, 0.15],
    [-158, 10.31, 1.9],
    [-177, -12, 2.64],
    [-191, 6.71, 2.54],
    [-227, 10, 0.61],
    [-276, -5.1, -0.27],
    [-341, -3.32, 1.51],
    [-392, 5.21, 2.7],
    [77, -5.1, 0.338],
    [117, 6.34, 2.87],
    [184, -5.88, 1.645],
    [259, -24, 0.52],
    [264, -33, 2.33],
  ]) {
    for (const sign of [-1, 1]) {
      const u = x + sign * Math.sin(yaw) * 0.634,
        v = z + sign * Math.cos(yaw) * 0.634,
        y = floorAt(u, v)
      if (solid(u, y, v, 0.38)) continue
      people.push({
        x: u,
        y,
        z: v,
        heading: yaw + (sign < 0 ? PI : 0),
        size: 0.939 + (k % 5) * 0.022,
        seed: k * 3.934,
        style: (k * 11) % looks.length,
        step: 0,
        speed: 0,
      })
      k++
    }
  }
  return people.filter(Boolean)
}
function indoors(plan) {
  const list = []
  if (plan.key === 'SUB-3000')
    list.push({
      x: -109.53,
      y: 0,
      z: 43.009,
      heading: -PI * 0.5,
      size: 0.974,
      style: 1,
      step: 0,
      speed: 0,
      seed: 1,
    })
  if (plan.key === 'LIB-03') {
    for (let j of [-2.29, 1.185])
      list.push({
        x: -175.09 + j,
        y: 0,
        z: -35.31,
        heading: PI,
        size: 0.99,
        style: j < 0 ? 5 : 11,
        step: 0,
        speed: 0,
        seed: j,
      })
  }
  // The dining atrium is visible from both levels. Keep each person
  // in the same place as the player changes their vertical reference.
  const occupied = diningGuests.get(plan) || studentSeats
  for (let i = 0; i < occupied.length; i++) {
    const seat = occupied[i],
      r = seat.room
    if (r?.type === 'single') continue
    const rate = !r
      ? plan.atrium
        ? 9
        : 6
      : r.type === 'theatre'
        ? 19
        : r.type === 'lab'
          ? 8
          : r.type === 'seminar'
            ? 12
            : 13
    if ((i * 137 + 23) % rate === 0) list.push(sitter(seat, i))
  }
  if (plan.atrium) return list
  // The hall and the threshold form a verified walkable pair for each wing.
  let index = 0
  for (let wing of landings.wings) {
    const candidates = [...wing.rooms, ...wing.stations, ...wing.areas]
    if (candidates.length < 2) continue
    for (let i = 0; i < Math.min(5, Math.ceil(candidates.length * 0.52)); i++) {
      const q = candidates[(i * 7) % candidates.length]
      const d =
        candidates[(i * 7 + Math.max(1, Math.floor(candidates.length * 0.5))) % candidates.length]
      if (Math.hypot(q.x - d.x, q.z - d.z) < 8) continue
      const path = route(walkGrid, q, d)
      if (path.length > 1) list.push(walk(path, index++ + 6, i * 0.239 + index * 0.13))
    }
  }
  return list.filter(Boolean)
}
export function population(walks) {
  const batch = makeCrowd(),
    campus = outdoors(walks)
  let floor = null,
    students = [],
    localTime = 0
  return (t, p, camera, enabled, low, party) => {
    batch.start()
    if (!enabled) {
      batch.finish()
      return
    }
    if (p.plan !== floor) {
      floor = p.plan
      students = floor ? indoors(floor) : []
      localTime = t
    }
    const here = camera.position
    const distance = low ? 57 : 88,
      near = p.ready ? 1.27 : 3.86
    const list = []
    for (const [i, actor] of (floor ? students : campus).entries()) {
      if (!floor && night.value > 0.58 && i % 3 !== 0) continue
      if (floor && actor.seat && actor.seat.room !== p.room) continue
      actor.update?.(floor ? t - localTime : t)
      const d = (here.x - actor.x) ** 2 + (here.z - actor.z) ** 2 + (here.y - actor.y - 1) ** 2
      if (
        d > distance * distance ||
        d < near * near ||
        party?.near(actor.x, actor.z) ||
        (p.x - actor.x) ** 2 + (p.z - actor.z) ** 2 < 0.85 ** 2
      )
        continue
      if (!p.ready && actor.x > -29 && actor.x < -18 && actor.z > -1 && actor.z < 18) continue
      actor.d = d
      list.push(actor)
    }
    list.sort((a, b) => a.d - b.d)
    const drawn = []
    for (let actor of list) {
      if (drawn.length >= (low ? 20 : 44)) break
      if (
        drawn.some(
          (q) =>
            (q.x - actor.x) ** 2 + (q.z - actor.z) ** 2 < 0.52 ** 2 && Math.abs(q.y - actor.y) < 0.95,
        )
      )
        continue
      batch.pose(actor, t)
      drawn.push(actor)
    }
    batch.finish()
  }
}
