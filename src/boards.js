import * as T from 'three'
import { PI, addMesh, canvasMap, group, cyl } from './kit.js'
import { addLight } from './illumination.js'

// Drawings follow the room if the player changes floors. GPU resources belong
// to the loaded floor. Nothing entered here leaves the tab.
const loaded = new Map(),
  notebooks = new WeakMap()
const dark = 0x202426
const projectorTrim = new T.MeshBasicMaterial({ color: dark })
projectorTrim.userData.shared = true
export function clearBoards() {
  loaded.clear()
}
export function boardIn(room) {
  return loaded.get(room)
}
function forRoom(room) {
  if (!loaded.has(room)) {
    if (!notebooks.has(room))
      notebooks.set(room, {
        raised:
          (['AQ', 'RCB', 'WMC'].includes(room.b) && !!room.desks) ||
          (room.b === 'AQ' && room.id.startsWith('3148.')),
        strokes: [],
      })
    loaded.set(room, { room, notes: notebooks.get(room) })
  }
  return loaded.get(room)
}
export function paperSize(w, h) {
  const ratio = w / h
  const width = Math.min(3072, Math.round(912 * ratio))
  return [width, Math.round(width / ratio)]
}
export function trace(ctx, strokes) {
  const { width: w, height: h } = ctx.canvas
  ctx.save()
  ctx.clearRect(0, 0, w, h)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  for (const { points, colour, size, text, clear } of strokes) {
    if (clear) {
      ctx.clearRect(0, 0, w, h)
      continue
    }
    ctx.globalCompositeOperation = colour ? 'source-over' : 'destination-out'
    ctx.strokeStyle = ctx.fillStyle = colour || '#000'
    ctx.lineWidth = h * size
    const [x, y] = points
    if (text) {
      ctx.font = '600 ' + Math.round(h * size) + 'px system-ui,sans-serif'
      ctx.textBaseline = 'middle'
      const length = Math.min(w * 0.955, ctx.measureText(text).width)
      ctx.fillText(
        text,
        Math.min(w - length - w * 0.014, x * w),
        Math.max(h * 0.085, Math.min(h * 0.915, y * h)),
        w * 0.955,
      )
    } else {
      ctx.beginPath()
      ctx.moveTo(x * w - 0.01, y * h)
      for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i] * w, points[i + 1] * h)
      ctx.stroke()
    }
  }
  ctx.restore()
}
function drawBoard(target) {
  if (!target?.surface) return
  const { surface, notes } = target
  if (!notes.strokes.length && !surface.plane) return
  const { x, y, z, yaw, width, height, display } = surface
  if (!surface.plane) {
    const map = canvasMap(...paperSize(width, height), () => {})
    const mat = new T.MeshBasicMaterial({
      map,
      transparent: !display,
      depthWrite: display,
      alphaTest: display ? 0 : 0.035,
    })
    mat.userData.ownsMap = true
    surface.plane = addMesh(new T.PlaneGeometry(width, height), mat, group('indoors'), false, false)
    surface.plane.position.set(x, y, z)
    surface.plane.rotation.y = yaw
    if (display && target.sheet) target.sheet.add(surface.plane)
    if (display && target.sheet) {
      surface.plane.position.set(0, -height / 2, 0.056)
      surface.plane.rotation.y = 0
    }
  }
  const { plane } = surface
  plane.visible = notes.strokes.length > 0
  if (display)
    for (const motor of target.extra || []) {
      if (!motor.overlay) {
        const ink = new T.MeshBasicMaterial({ map: plane.material.map })
        motor.overlay = addMesh(
          new T.PlaneGeometry(motor.width, motor.height),
          ink,
          motor.sheet,
          false,
          false,
        )
        motor.overlay.position.set(0, -motor.height / 2, 0.056)
      }
      motor.overlay.visible = plane.visible
    }
  if (!plane.visible) return
  const map = plane.material.map
  const ctx = map.image.getContext('2d')
  trace(ctx, notes.strokes)
  if (display) {
    ctx.globalCompositeOperation = 'destination-over'
    ctx.fillStyle = '#172d38'
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.globalCompositeOperation = 'source-over'
  }
  map.needsUpdate = true
}
export function writingSurface(r, F, width, height, y, depth, white = false, display = false) {
  const target = forRoom(r)
  const [x, z] = F.point(0, depth)
  target.surface = { x, z, width, height, y, yaw: r.fit[2], white, display }
  drawBoard(target)
}
export function setBoard(target, strokes, raised) {
  target.notes.strokes = strokes
  target.notes.raised = raised
  drawBoard(target)
}
function positionRoll(target, t) {
  const { sheet, height, rail } = target
  target.t = t
  const scale = Math.max(0.007, 1 - t * t * (3 - 2 * t))
  sheet.visible = scale > 0.008
  sheet.scale.y = scale
  rail.position.y = -height * scale - 0.023
}
export function updateScreens(dt, animated) {
  for (const target of loaded.values()) {
    if (!target.roll) continue
    const goal = target.notes.raised ? 1 : 0
    if (target.t === goal) continue
    const step = animated ? dt * 0.795 : 1
    const t = target.t + Math.max(-step, Math.min(step, goal - target.t))
    positionRoll(target, t)
    for (const extra of target.extra || []) positionRoll(extra, t)
  }
}
function beamProjector(r, F, high) {
  const { part } = F
  const large = r.b === 'ETA',
    flat = r.b === 'AQ' && r.type === 'theatre'
  const depth = large ? 1.107 : r.type === 'theatre' ? 0.801 : 0.614
  const py = high - depth,
    v = r.fit[4] * (large ? 0.55 : 0.58),
    hue = large ? 0xcec7ba : flat ? 0x444543 : 0xa8a6a1
  part(0, high - depth / 2, v, 0.051, depth, 0.053, 0x4d4a44)
  part(0, py + 0.129, v, 0.253, 0.056, 0.225, dark)
  part(0, py, v, 0.498, 0.173, 0.413, hue)
  part(0, py - 0.082, v, 0.461, 0.028, 0.393, 0x474745)
  for (let j = 0; j < 7; j++) part(0.116, py - 0.047 + j * 0.016, v - 0.208, 0.144, 0.009, 0.011, dark)
  for (let j = -1; j < 2; j++)
    part(
      j * 0.055,
      py - 0.029,
      v + 0.214,
      0.029,
      0.022,
      0.016,
      j === 1 ? 0x8ad1b7 : 0x373737,
      j === 1 ? 'lit' : 'inside',
    )
  const yaw = r.fit[2]
  for (let [d, w, h, c, m] of [
    [0.222, 0.074, 0.049, 0x413d3d, 'inside'],
    [0.25, 0.054, 0.03, 0x5a6168, 'inside'],
    [0.272, 0.046, 0.018, 0xd3f6ff, 'lit'],
  ]) {
    const [x, z] = F.point(-0.113, v - d)
    cyl(x, py, z, w, w, h, c, m, 16, yaw, PI * 0.5)
  }
}
export function projector(r, F, w, h, bottom, d, high, map) {
  const { part, point } = F
  const target = forRoom(r)
  const [x, z] = point(0, d)
  addLight(x, z, w * 0.89, 4.1, 0.78, r.fit[2], 2)
  const roll = new T.Group(),
    sheet = new T.Group()
  group('indoors').add(roll)
  roll.position.set(x, bottom + h, z)
  roll.rotation.y = r.fit[2]
  roll.add(sheet)
  const back = addMesh(new T.BoxGeometry(w + 0.108, h + 0.067, 0.058), projectorTrim, sheet, false, false)
  back.position.y = -h * 0.5
  const plane = addMesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }), sheet, false, false)
  plane.material.userData.ownsMap = true
  plane.position.set(0, -h * 0.5, 0.033)
  part(0, bottom + h + 0.061, d, w + 0.203, 0.119, 0.144, 0x373635)
  const rail = addMesh(new T.BoxGeometry(w + 0.108, 0.056, 0.077), projectorTrim, roll, false, false)
  const motor = { roll, sheet, rail, height: h, width: w }
  if (target.roll) {
    target.extra ??= []
    target.extra.push(motor)
    positionRoll(motor, target.t)
    drawBoard(target)
  } else Object.assign(target, motor)
  if (!target.surface) writingSurface(r, F, w, h, bottom + h / 2, d + 0.051, false, true)
  target.canRaise = !target.surface.display
  positionRoll(target, target.notes.raised ? 1 : 0)
  beamProjector(r, F, high)
}
