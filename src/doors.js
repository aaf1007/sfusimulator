import * as T from 'three'
import { group, mat } from './kit.js'
import { clamp, crossesBox, inPolygon } from './space.js'

// Single doors drawn opening into the corridor. The sign selects the
// jamb along the room wall, before rotating the leaf about its hinge.
const corridorHinges = new Map([
  ['RCB 5118', 1],
  ['RCB 5120', 1],
  ['RCB 5125', -1],
])

const cube = new T.BoxGeometry()
const glaze = new T.MeshBasicMaterial({
  color: 0x88c9d6,
  transparent: true,
  opacity: 0.175,
  depthWrite: false,
})
const paint = 0xad764a,
  aluminum = 0xacada8,
  frame = 0x48433c
const transform = new T.Object3D(),
  colour = new T.Color()
let doors = [],
  batches = []
export function clearDoors() {
  doors = []
  batches = []
}

// Each pair of doors pivots around its jambs. Four rails surround a
// see-through narrow light, so a closed door still gives a view inside.
export function mountDoors(plan) {
  clearDoors()
  const pieces = new Map()
  for (const r of plan.rooms)
    for (const [x, z, a, w] of r.doors || [r.door]) {
      const door = { x, z, a, w, leaves: [], last: -1 }
      const wood =
        r.b === 'AQ' && r.id.startsWith('5')
          ? 0x514637
          : r.b === 'SUB' || r.b === 'WMC'
            ? 0xc49365
            : r.b === 'DFA'
              ? 0x664939
              : r.b === 'RCB'
                ? 0xd5973e
                : paint
      const single = w <= 0.58
      const outward = single && corridorHinges.get(`${r.b} ${r.id}`)
      // In the recessed openings the leaf must clear the return wall.
      const hinge = outward ? w - 0.045 : w
      for (const side of single ? [outward || -1] : [-1, 1]) {
        const depth = single ? w + hinge - 0.118 : w - 0.077,
          wid = Math.min(0.213, depth * 0.346)
        const center = depth * 0.613,
          left = center - wid * 0.5,
          right = center + wid * 0.5
        const angle = Math.sin(a),
          c = Math.cos(a)
        const leaf = { side, depth, hx: x + c * side * hinge, hz: z - angle * side * hinge, items: [] }
        // Use the inside sweep where the survey outline has enough return.
        const xx = x + c * side * (w - 0.157) - angle * depth * 0.77,
          zz = z - angle * side * (w - 0.157) - c * depth * 0.77
        const hasRoom = Math.min(r.fit[3], r.fit[4]) > 4.21 && inPolygon(xx, zz, r.p)
        // Stop a recessed door just before the handle hits the jamb.
        leaf.sweep = outward ? 1.555 : hasRoom ? -1.581 : 1.581
        function part(u, y, v, width, h, d, color = wood, material = 'veneer') {
          if (!pieces.has(material)) pieces.set(material, [])
          const data = pieces.get(material)
          const p = { u: u + 0.048, v, y, width, h, d, color, material, index: data.length }
          data.push(p)
          leaf.items.push(p)
        }
        if (r.type === 'learning') {
          part(depth * 0.5, 1.127, 0, depth, 2.197, 0.058, 0x29272a, 'inside')
          for (let j of [-1, 1])
            part(depth * 0.49, 1.542, j * 0.032, 0.14, 0.141, 0.022, aluminum, 'inside')
        } else if (r.b === 'AQ' && r.id.startsWith('5') && single) {
          part(depth * 0.5, 0.44, 0, depth, 0.825, 0.058)
          part(depth * 0.5, 2.177, 0, depth, 0.132, 0.058)
          part(depth * 0.5, 1.476, 0, depth - 0.189, 1.283, 0.014, 0xc5d4d0, 'pane')
          part(depth * 0.5, 1.476, 0, 0.036, 1.296, 0.071, aluminum, 'inside')
          for (let s of [-1, 1]) {
            const x = depth * 0.5 + (depth - 0.1) * s * 0.5
            part(x, 1.474, 0, 0.104, 1.314, 0.062)
            part(x - 0.037 * s, 1.474, 0, 0.024, 1.298, 0.069, aluminum, 'inside')
            part(depth * 0.5, 1.476 + s * 0.634, 0, depth - 0.141, 0.043, 0.079, aluminum, 'inside')
            part(depth * 0.5, 0.52, 0.044 * s, depth - 0.197, 0.364, 0.038, 0x837d71, 'inside')
          }
        } else {
          part(left * 0.5, 1.127, 0, left, 2.197, 0.058)
          part((right + depth) * 0.5, 1.127, 0, depth - right, 2.197, 0.058)
          part(center, 0.524, 0, wid, 1.003, 0.058)
          part(center, 2.049, 0, wid, 0.359, 0.058)
          for (let s of [-1, 1]) {
            part(center + s * wid * 0.5, 1.444, 0, 0.027, 0.873, 0.077, frame, 'inside')
            part(center, 1.444 + s * 0.422, 0, wid, 0.028, 0.077, frame, 'inside')
          }
          part(center, 1.444, 0, wid - 0.016, 0.82, 0.012, 0xffffff, 'pane')
        }
        part(depth * 0.5, 0.127, 0, depth - 0.008, 0.209, 0.065, aluminum, 'inside')
        part(depth - 0.061, 0.958, 0, 0.08, 0.183, 0.084, aluminum, 'inside')
        part(depth - 0.101, 0.971, 0, 0.049, 0.05, 0.208, frame, 'inside')
        for (let s of [-1, 1])
          part(depth - 0.165, 0.968, s * 0.107, 0.205, 0.036, 0.033, aluminum, 'inside')
        door.leaves.push(leaf)
      }
      doors.push(door)
    }
  for (const [key, items] of pieces) {
    const m = new T.InstancedMesh(cube, key === 'pane' ? glaze : mat(key), items.length)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    for (const p of items) {
      p.mesh = m
      m.setColorAt(p.index, colour.set(p.color))
    }
    m.frustumCulled = false
    group('indoors').add(m)
    batches.push(m)
  }
}
function opening(door, x, z) {
  const d = Math.hypot(door.x - x, door.z - z)
  const t = clamp((4.552 - d) / 2.351)
  return t * t * (3 - 2 * t)
}
function leafAngle(door, leaf, t) {
  return door.a + leaf.sweep * leaf.side * t
}

// Door leaves swing as the player approaches. Test the view at the new
// position before moving the observer or updating the instance matrices.
export function doorBetween(x, z, endX, endZ) {
  const dx = endX - x,
    dz = endZ - z,
    midX = x + dx / 2,
    midZ = z + dz / 2
  for (const door of doors) {
    const range = door.w * 2 + 0.35
    if (Math.abs(door.x - midX) > range + Math.abs(dx) / 2) continue
    if (Math.abs(door.z - midZ) > range + Math.abs(dz) / 2) continue
    const t = opening(door, x, z)
    for (const leaf of door.leaves) {
      const angle = leafAngle(door, leaf, t)
      const c = Math.cos(angle),
        s = Math.sin(angle),
        h = leaf.depth / 2,
        offset = (h + 0.048) * leaf.side
      const panel = { x: leaf.hx - c * offset, z: leaf.hz + s * offset, c, s, w: h, d: 0.036 }
      if (crossesBox(panel, x, z, 0, 0, 0.244) || crossesBox(panel, midX, midZ, dx, dz, 0.063))
        return true
    }
  }
  return false
}

export function openDoors(observer) {
  let changed = false
  for (const door of doors) {
    const t = opening(door, observer.x, observer.z)
    if (Math.abs(t - door.last) < 0.0005) continue
    door.last = t
    changed = true
    for (const leaf of door.leaves) {
      const { side, hx, hz } = leaf
      const yaw = leafAngle(door, leaf, t)
      const cos = Math.cos(yaw),
        sin = Math.sin(yaw)
      for (const { u, v, y, width, h, d, mesh, index } of leaf.items) {
        transform.position.set(hx - cos * u * side + sin * v, y, hz + sin * u * side + cos * v)
        transform.rotation.set(0, yaw, 0)
        transform.scale.set(width, h, d)
        transform.updateMatrix()
        mesh.setMatrixAt(index, transform.matrix)
      }
    }
  }
  if (changed) for (let m of batches) m.instanceMatrix.needsUpdate = true
}
