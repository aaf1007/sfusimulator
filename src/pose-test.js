import { floorAt } from './space.js'
import { student } from './student.js'
import { scene } from './kit.js'
export function poseTest(shot) {
  let active
  return (style = 0, yaw = 0, t = 0, phase = 0, speed = 0, run = 0, air = 0, zoom = 3.04, pack = 0) => {
    active?.dispose()
    active = student({ style, pack, glasses: style % 2 })
    scene.add(active.root)
    active.root.position.set(-19.98, floorAt(-19.98, 12), 12)
    active.root.rotation.y = yaw
    active.pose(t, phase, speed, run, air)
    return shot(-19.98, zoom < 2 ? 1.54 : 1.31, 12 + zoom, -19.98, zoom < 2 ? 1.47 : 0.91, 12, 0, 39)
  }
}
export function heroTest(shot) {
  let active
  return (x, z, yaw, d, shift, height, pitch, t = 0, fov = 51, face = 0.4) => {
    active?.dispose()
    active = student()
    scene.add(active.root)
    active.root.position.set(x, floorAt(x, z), z)
    active.root.rotation.y = yaw + face
    active.pose(0, 0, 0, 0, 0, 0, 0.27)
    let c = Math.cos(yaw),
      s = Math.sin(yaw),
      u = x + d * s - shift * c,
      v = z + d * c + shift * s
    return shot(u, height, v, u - 20 * s, height + 20 * Math.tan(pitch), v - 20 * c, t, fov)
  }
}
