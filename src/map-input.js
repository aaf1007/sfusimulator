import { clamp } from './space.js'

// The same point on the map stays under the cursor or the midpoint of a pinch.
export function mapInput(canvas, view, { limitScale, change, pick }) {
  const pointers = new Map()
  let tapping = false
  function position(e) {
    // The panel scales during its opening animation.
    const r = canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - r.left) * view.w) / r.width,
      y: ((e.clientY - r.top) * view.h) / r.height,
    }
  }
  function move(from, to, factor = 1) {
    const scale = limitScale(view.scale * factor)
    view.x += (from.x - view.w / 2) / view.scale - (to.x - view.w / 2) / scale
    view.z += (from.y - view.h / 2) / view.scale - (to.y - view.h / 2) / scale
    view.scale = scale
    change()
  }
  function zoom(factor, center = { x: view.w / 2, y: view.h / 2 }) {
    move(center, center, factor)
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    zoom(Math.exp(clamp(-e.deltaY * 0.00226, -0.54, 0.54)), position(e))
  }
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    tapping = !pointers.size
    pointers.set(e.pointerId, position(e))
  }
  canvas.onpointermove = (e) => {
    const from = pointers.get(e.pointerId)
    if (!from) return
    const to = position(e)
    if (tapping && distance(from, to) < 6) return
    tapping = false
    pointers.set(e.pointerId, to)
    if (pointers.size === 1) move(from, to)
    if (pointers.size === 2) {
      const [a, b] = pointers.values()
      const other = a === to ? b : a
      const gap = distance(from, other)
      const factor = gap > 5 ? distance(to, other) / gap : 1
      move(midpoint(from, other), midpoint(to, other), factor)
    }
  }
  canvas.onpointerup = (e) => {
    const start = pointers.get(e.pointerId)
    pointers.delete(e.pointerId)
    if (!start || !tapping) return
    const end = position(e)
    if (distance(start, end) < 6) pick(end.x, end.y)
  }
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId)
  return zoom
}
