import * as T from 'three'
import { roomAt } from './space.js'
import { group, bindRoom } from './kit.js'

// Hallways, walls and door leaves are drawn independently. Interior objects
// can be seen from outside the room only through one of its doorways.
const rooms = new Map(),
  frustum = new T.Frustum(),
  view = new T.Matrix4()
export function resetVisibility() {
  bindRoom(null)
  rooms.clear()
}
export function detailRoom(room, build) {
  const node = new T.Group()
  node.name = room.b + ' ' + room.id
  group('indoors').add(node)
  const gates = (room.doors || [room.door]).map(([x, z, yaw, w]) => ({
    x,
    z,
    nx: Math.sin(yaw),
    nz: Math.cos(yaw),
    aperture: new T.Sphere(new T.Vector3(x, 1.18, z), Math.hypot(w, 1.282) + 0.252),
  }))
  rooms.set(room, { node, gates })
  bindRoom(node)
  try {
    build()
  } finally {
    bindRoom(null)
  }
}
export function showRooms(camera, all = false) {
  if (!rooms.size) return
  const { x, z } = camera.position
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  )
  const room = roomAt(x, z),
    which = rooms.get(room)
  const exit = !which || which.gates.some((g) => frustum.intersectsSphere(g.aperture))
  for (const [key, { node, gates }] of rooms) {
    let visible = all || key === room
    if (!visible && exit) {
      for (const g of gates) {
        const u = x - g.x,
          v = z - g.z
        if (u * u + v * v < 13.69) {
          visible = true
          break
        }
        if (u * g.nx + v * g.nz < -0.318 || !frustum.intersectsSphere(g.aperture)) continue
        if (
          which &&
          !which.gates.some((d) => {
            const q = x - d.x,
              t = z - d.z
            // The ray to this room must leave the current room through a door.
            const length = Math.sqrt(u * u + v * v)
            const along = (q * u + t * v) / length
            return along >= -2.8 && along <= length + 2.8 && Math.abs(q * v - t * u) < length * 3.6
          })
        )
          continue
        visible = true
        break
      }
    }
    node.visible = visible
  }
}
