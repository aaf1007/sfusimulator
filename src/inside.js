import { mathWorkshop, workshopSlots } from './math-workshops.js'
import { mathRoom, mathPartition } from './math-west.js'
import { educationPanel, educationAV, educationComputers, educationMeeting } from './education.js'
import { seminar9651 } from './seminar-9651.js'
import { westPhoto, westAV } from './west-rooms.js'
import { seminarCeiling, wallBay } from './seminar-wing.js'
import { lectureServices, classPartition } from './lecture-wing.js'
import { detailRoom, resetVisibility } from './visibility.js'
import { quadRoom } from './quad-rooms.js'
import { onFlight } from './flights.js'
import { halpernRoom, halpernLobby } from './halpern-rooms.js'
import { activateTerrace } from './plaza.js'
import { studentSpace, readingRoom } from './student-spaces.js'
import { teachingLab } from './labs.js'
import { aqComputing } from './aq-computing.js'
import { openSteps } from './atrium-steps.js'
import { specialTypes, roomFinish, unionRoom } from './student-union.js'
import { devices, treatment, roomGarnish, services } from './classrooms.js'
import { clearWindows, glazing } from './windows.js'
import { clearDoors, mountDoors } from './doors.js'
import { wayfinding } from './notices.js'
import { corridors } from './hallways.js'
import { theatreLook, wallTreatment, platform, seating } from './auditoria.js'
import { lightPlan, clearLights } from './illumination.js'
import { landingData, markAccess, hallPosition } from './landings.js'
import { elevatorDoors } from './elevators.js'
export let landings = null
import { indoorBlocks } from './space.js'
import { indoorGrid, component, nearest, position } from './navigation.js'
export let walkGrid = null
import { furniture } from './teaching.js'
import { amenities } from './amenities.js'
import { clearBoards, projector, writingSurface } from './boards.js'
import {
  PI,
  TAU,
  V,
  seedFor,
  layer,
  flush,
  box,
  wall,
  cyl,
  sign,
  spot,
  polygon,
  metal,
  tint,
  pick,
  canvasMap,
  dropGroup,
  layers,
} from './kit.js'
import {
  setInside,
  suspendInside,
  solid,
  crossesWall,
  roomAt,
  roomHeight,
  inPolygon,
  insidePlanBounds,
  clamp,
} from './space.js'
const ink = 0x2e3034,
  oak = 0xbe8858,
  cream = 0xe5ddcf,
  red = 0xb51232,
  black = 0x1c2024
let zone = null,
  resume = null,
  concourseOnly = false
export let studentSeats = []
export function currentFloor() {
  return resume ? null : zone
}
export function withLobby(plan, draw) {
  if (!plan || plan.outdoor || currentFloor()) return
  loadFloor(plan, plan.key === 'AQ-03')
  const root = layers.get('indoors')
  try {
    draw(root)
  } finally {
    const restore = suspendInside(),
      grid = walkGrid,
      pins = landings,
      seats = studentSeats
    studentSeats = []
    root.visible = false
    walkGrid = landings = null
    resume = () => {
      restore()
      walkGrid = grid
      landings = pins
      studentSeats = seats
    }
  }
}
export function roomName(r) {
  if (r.b === 'FPGH' && r.type === 'hall') return 'Great Hall'
  if (r.b === 'RCB' && r.id === '7200') return 'RCB 7200'
  return r.sims?.join(' ') || r.b + ' ' + r.id
}
function coordinates(x, z, a) {
  const c = Math.cos(a),
    s = Math.sin(a)
  const point = (u, v) => [x + c * u + s * v, z - s * u + c * v]
  function part(
    u,
    y,
    v,
    w,
    h,
    d,
    color,
    material = 'inside',
    offset = 0,
    collide = false,
    pitch = 0,
    roll = 0,
  ) {
    const [px, pz] = point(u, v)
    box(px, y, pz, w, h, d, color, material, a + offset, pitch, roll)
    if (collide) blockAt(px, y, pz, w, h, d, a + offset)
  }
  function label(text, u, y, v, w, h, bg, fg, offset = 0) {
    const [px, pz] = point(u, v)
    return sign(text, px, y, pz, w, h, a + offset, bg, fg)
  }
  return { point, part, label }
}
import { block as blockAt } from './space.js'
function edges(ring, f, loop = true) {
  for (let i = 0; i < ring.length - (loop ? 0 : 1); i++) {
    const [x, z] = ring[i],
      [u, v] = ring[(i + 1) % ring.length]
    const d = Math.hypot(u - x, v - z)
    if (d < 0.011) continue
    f((x + u) / 2, (z + v) / 2, d, Math.atan2(z - v, u - x))
  }
}
function door(room, opening) {
  const [x, z, a, w] = opening,
    { part, label } = coordinates(x, z, a)
  for (let q of [-1, 1]) {
    part(q * w, 1.14, 0, 0.093, 2.3, 0.28, ink)
    part(q * (w - 0.061), 1.14, 0, 0.033, 2.3, 0.21, oak, 'oak')
  }
  part(0, 2.29, 0, 2 * w + 0.08, 0.12, 0.29, ink)
  part(0, 0.012, 0, 2 * w, 0.026, 0.35, 0xada395)
  label(roomName(room), 0, 2.56, 0.108, 1.5, 0.363, '#30343a', '#fff')
  if (room.type === 'theatre' || w > 0.64)
    label('EXIT', 0, 2.52, -0.118, 0.54, 0.22, '#167349', '#fff', PI)
}
// An opening can cross a shallow wall return or a joint between two
// panels. Clip each segment to the doorway in the door's own coordinates.
function openingSpan(x, z, a, length, [dx, dz, yaw, halfWidth]) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const u = (x - dx) * c - (z - dz) * s,
    v = (x - dx) * s + (z - dz) * c
  let start = -length / 2,
    end = length / 2
  for (const [origin, delta, limit] of [
    [u, Math.cos(yaw - a), halfWidth],
    [v, Math.sin(yaw - a), 0.159],
  ]) {
    if (Math.abs(delta) < 1e-7) {
      if (Math.abs(origin) > limit) return null
      continue
    }
    const centre = -origin / delta,
      span = limit / Math.abs(delta)
    start = Math.max(start, centre - span)
    end = Math.min(end, centre + span)
    if (start >= end) return null
  }
  return [start, end]
}

function roomShell(r, col, high, low, roomFloor, material = 'carpet') {
  r.ceiling = high
  if (r.tiers)
    for (let [y, p] of r.tiers) {
      const stage = r.b === 'ETA' && Math.abs(y - low) < 0.005
      polygon(
        p,
        y,
        stage ? (r.id === '3182' ? 0x4d6592 : 0xb6655d) : roomFloor,
        stage || r.b === 'BLU' || r.b === 'SWH' || r.b === 'WMC' ? 'vinyl' : 'carpet',
        0.245,
      )
    }
  else polygon(r.p, 0, roomFloor, material)
  if (r.bulkhead) {
    const [tall, short] = r.bulkhead
    polygon(tall, high, 0xe6e3dc, 'plaster')
    polygon(short, 2.165, 0xe6e3dc, 'plaster')
    box(-98.985, 2.893, 78.203, 8.88, 1.489, 0.096, 0xc6bdae, 'plaster')
  } else polygon(r.p, high, r.id === '7200' ? 0x5a5147 : 0xe6e3dc, 'plaster')
  const openings = r.doors || [r.door]
  for (const ring of r.p)
    edges(ring, (x, z, len, a) => {
      const c = Math.cos(a),
        s = Math.sin(a)
      const { part } = coordinates(x, z, a)
      function panel(start, end) {
        if (r.bulkhead && Math.abs(s) > 0.39) {
          const edge = (z - 78.203) / s
          if (edge > start + 0.01 && edge < end - 0.01) {
            panel(start, edge)
            panel(edge, end)
            return
          }
        }
        let width = end - start,
          q = (start + end) / 2
        if (r.bulkhead && z - q * s > 78.203) {
          part(q, 1.084, 0, width + 0.01, 2.168, 0.148, col, 'plaster', 0, true)
          part(q, 0.115, 0, width, 0.215, 0.17, 0x64605b)
          return
        }
        if (width < 0.01) return
        if (
          (r.type === 'learning' &&
            mathPartition(r, coordinates, x + q * c, z - q * s, width, a, high)) ||
          classPartition(r, x, z, high, part, q, width, a)
        ) {
          blockAt(x + q * c, high * 0.5, z - q * s, width, high, 0.149, a)
          return
        }
        if (westPhoto(r) || (r.desks && (r.b === 'RCB' || r.b === 'WMC')))
          wallBay(r, coordinates, x + q * c, z - q * s, a, width)
        part(q, (high + low) / 2, 0, width + 0.008, high - low, 0.143, col, 'plaster', 0, true)
        part(q, low + 0.115, 0, width, 0.215, 0.169, 0x64605b)
        part(q, high - 0.078, 0, width, 0.13, 0.18, 0xb0a695)
        if (width > (r.b === 'SWH' ? 0.735 : 1.1) && r.type === 'theatre')
          wallTreatment(r, coordinates(x, z, a), q, width, low, high, a)
      }
      const gaps = []
      for (const opening of openings) {
        const interval = openingSpan(x, z, a, len, opening)
        if (interval) gaps.push(interval)
      }
      let start = -len / 2
      for (const [left, right] of gaps.sort((a, b) => a[0] - b[0])) {
        if (left > start) panel(start, left)
        start = Math.max(start, right)
      }
      panel(start, len / 2)
    })
  for (const opening of openings) {
    const [x, z, a, w] = opening
    box(x, (high + 2.3) * 0.5, z, 2 * w + 0.032, high - 2.3, 0.14, col, 'plaster', a)
    door(r, opening)
  }
}
function screenTexture(title, clr) {
  return canvasMap(640, 360, (ctx, w, h) => {
    ctx.scale(2 / 3, 2 / 3)
    w = 960
    h = 540
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#203340')
    g.addColorStop(1, '#45626d')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.lineWidth = 1.3
    ctx.strokeStyle = '#c4e5e935'
    for (let i = 0; i < 38; i++) {
      ctx.beginPath()
      for (let j = 0; j < 980; j += 5)
        ctx.lineTo(j, 448 + Math.cos((i * 5 + j) * 0.008) * 43 + Math.sin(j * 0.019) * 12 - i * 2.8)
      ctx.stroke()
    }
    ctx.fillStyle = clr
    ctx.fillRect(58, 48, 104, 60)
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 45px Arial'
    ctx.fillText('SFU', 65, 94)
    ctx.font = 'bold 21px Arial'
    ctx.fillText('SIMON FRASER UNIVERSITY', 184, 88)
    ctx.font = 'bold 69px Arial'
    ctx.fillText(title, 58, 261)
    ctx.font = '28px Arial'
    ctx.fillText('Burnaby Mountain Campus', 62, 311)
    ctx.font = '18px Arial'
    ctx.fillText('BRITISH COLUMBIA     /     CANADA', 61, 491)
  })
}
function projection(r, F, w, h, bottom, d, high) {
  projector(r, F, w, h, bottom, d, high, screenTexture(roomName(r), '#cc0a35'))
}
function lectern(F, x, y, z, width = 1.35) {
  const { part } = F
  part(x, y + 0.45, z, width, 0.9, 0.54, oak, 'oak', 0, true)
  part(x, y + 0.93, z, width + 0.06, 0.068, 0.63, 0x424446)
  for (let i = 0; i < 7; i++)
    part(x, y + 0.14 + i * 0.102, z + 0.28, width - 0.04, 0.014, 0.026, 0x805031, 'oak')
  part(x - 0.18, y + 1.095, z, 0.059, 0.27, 0.065, ink)
  part(x - 0.18, y + 1.244, z, 0.487, 0.29, 0.06, 0x1c2124, 'inside', 0, false, -0.17)
  part(x + 0.38, y + 1.12, z, 0.021, 0.37, 0.022, ink, 'plain', 0, false, 0.38)
  part(x + 0.38, y + 1.31, z + 0.071, 0.043, 0.068, 0.048, black)
}
function theatre(r, F, high, low) {
  platform(r, F, high, low, projection, lectern)
  seating(r, F, low, studentSeats)
}
function desk(F, x, z, width, a = 0, lab = false, color = 0xded3bc, room) {
  const { part, point } = F
  part(x, 0.741, z, width, 0.063, 0.61, color, lab ? 'oak' : 'inside', a, true)
  for (const side of [-1, 1])
    part(x + side * (width * 0.5 - 0.085), 0.354, z, 0.045, 0.71, 0.39, 0x656466)
  for (const s of width > 1.42 ? [-0.25, 0.25] : [0]) {
    if (room) {
      const [px, pz] = point(x + width * s, z + 0.418)
      if (!inPolygon(px, pz, room.p) || solid(px, 1.01, pz, 0.212, 0.35)) continue
      studentSeats.push({ x: px, y: 1.16, z: pz, angle: room.fit[2], room, desk: true })
    } else {
      const [px, pz] = point(x + width * s, z + 0.418)
      studentSeats.push({ x: px, y: 1.16, z: pz, angle: 0, desk: true, public: true })
    }
    part(x + width * s, 0.43, z + 0.43, 0.427, 0.068, 0.4, lab ? 0xa94723 : 0x414b56, 'fabric')
    part(x + width * s, 0.674, z + 0.605, 0.42, 0.39, 0.074, lab ? 0xab4a29 : 0x3e4857, 'fabric')
    part(x + width * s, 0.217, z + 0.42, 0.081, 0.41, 0.08, ink)
    part(x + width * s, 0.053, z + 0.42, 0.41, 0.052, 0.31, 0x474b50)
  }
  if (lab) {
    devices(F, x, z - 0.074)
  } else if (room && Math.round(x * 15 + z * 23) % 7 === 0) devices(F, x, z, 0.777, 'book')
}
function classroom(r, F, high, look) {
  const [, , , w, d, , rows] = r.fit,
    { part, point } = F
  function clear(u, v, width) {
    const [x, z] = point(u, v),
      [dx, dz] = r.door
    return (
      Math.hypot(dx - x, dz - z) > width / 2 + 1.05 &&
      inPolygon(x, z, r.p) &&
      [-1, 1].every((s) =>
        [-0.32, 0.645].every((k) => inPolygon(...point(u + width * 0.5 * s, v + k), r.p)),
      )
    )
  }
  const lab = look.lab,
    small = r.type === 'seminar'
  if (
    r.b === 'AQ' &&
    (r.desks ||
      look.tablets ||
      r.id.startsWith('41') ||
      ['2120', '5020', '5029', '5046', '5048'].includes(r.id))
  ) {
    quadRoom(r, F, high, coordinates, projection)
    furniture(r, coordinates, studentSeats)
    return
  }
  if (look.suite) seminarCeiling(r, coordinates, high)
  else if (!lectureServices(r, F, high)) services(r, F, high, look)
  if (r.b === 'AQ' && ['3148.1', '3148.2'].includes(r.id))
    return aqComputing(r, F, studentSeats, high, coordinates, projection)
  if (look.education) {
    educationPanel(r, F, high)
    if (r.id === '8504') return educationComputers(r, F, coordinates, studentSeats)
    if (educationAV(r, F, coordinates)) {
      furniture(r, coordinates, studentSeats)
      return
    }
  }
  if (!(r.b === 'ASB' && r.id === '9838')) roomGarnish(r, F, high, look)
  if (lab && teachingLab(r, F, coordinates, studentSeats, high, projection, lectern)) return
  if (lab && ((d < 3.1 && w < 4.19) || (r.b === 'AQ' && r.id === '6001'))) {
    const width = Math.min(1.18, w - 0.74)
    const x = w > 3.4 ? 0.415 : 0
    desk(F, x, 0.756, width, 0, true, 0xc0926b, r)
    if (d > 3.55 && clear(0, d - 0.34, w - 0.41)) {
      part(0, 0.467, d - 0.34, w - 0.435, 0.94, 0.522, 0x9b714d, 'oak', 0, true)
      part(0, 0.965, d - 0.34, w - 0.41, 0.05, 0.541, 0xc3bab0)
      for (let i of [-1, 1]) part(i * 0.079, 0.727, d - 0.61, 0.051, 0.237, 0.04, metal)
    }
    return
  }
  if (
    !westPhoto(r) &&
    !r.desks &&
    !look.tablets &&
    look.display !== 'TV' &&
    w > 5.6 &&
    d > 4.24 &&
    clear(-w * 0.269, 0.723, 1)
  ) {
    lectern(F, -w * 0.269, 0, 0.723, 1.04)
  }
  if (westPhoto(r)) westAV(r, F, high, coordinates, projection, clear)
  else if (look.display === 'projector') {
    const W = Math.min(w * 0.452, 3.16)
    projection(
      r,
      F,
      W,
      W * 0.5625,
      look.suite ? high - W * 0.5625 - 0.263 : Math.min(1.08, high - W * 0.5625 - 0.242),
      0.247,
      high,
    )
  } else if (look.display === 'TV') {
    const W = Math.min(w * 0.55, 2.14)
    part(0, 1.668, 0.145, W + 0.124, W * 0.5625 + 0.125, 0.133, 0x202427)
    part(0, 1.668, 0.223, W, W * 0.5625, 0.032, 0xffffff, 'display')
    writingSurface(r, F, W, W * 0.5625, 1.668, 0.248, false, true)
    part(0, 0.928, 0.174, 0.541, 0.057, 0.098, 0x353539)
  }
  const arranged = furniture(r, coordinates, studentSeats)
  for (let [k, [v, l, h]] of rows.entries()) {
    if (arranged || h - l < 2.21) continue
    // Leave a continuous aisle behind the single row in shallow AQ labs.
    if (lab && d < 2) v = 0.61
    // The rear columns in Chemistry narrow the aisle behind the last bench.
    if (r.b === 'SCC' && r.id === 'C9058') v -= 0.24
    if (small && !lab) {
      if (clear((l + h) * 0.5, v, Math.min(2.31, (h - l) * 0.46)))
        desk(F, (l + h) * 0.5, v, Math.min(2.31, (h - l) * 0.46), 0, false, 0xa87848, r)
    } else {
      const gap = 1.1,
        span = h - l - (lab ? 0.95 : 1.4),
        width = lab ? 0.998 : 1.51,
        count = Math.floor((span - gap) / width)
      if (!count && h - l > 1.47 && clear((l + h) * 0.5, v, 1))
        desk(F, (l + h) * 0.5, v, 1, 0, lab, lab ? 0xb28672 : 0xe0dbcf, r)
      for (let i = 0; i < count; i++) {
        const x = (l + h) / 2 + (i - (count - 1) / 2) * width + (i < count / 2 ? -0.5 : 0.5) * gap
        if (!clear(x, v, width)) continue
        desk(F, x, v, width - 0.04, 0, lab, lab ? 0xbb8973 : 0xded9cb, r)
      }
    }
  }
}
function gatheringHall(F, high) {
  const { part, point } = F
  const start = 0.076,
    end = 15.43
  for (let q of [0, 1]) {
    let z = q ? end : start
    part(q ? 1.79 : 0, 3.65, z, q ? 12.94 : 16.35, 7.27, 0.203, 0x373331)
    for (let i = -2; i <= 2; i++) {
      const x = i * 3.23
      if (q && i === -2) continue
      part(x, 3.57, z + 0.3 * (1 - 2 * q), 0.44, 7.14, 0.49, 0xad6840, 'oak')
      part(x, 0.18, z + 0.3 * (1 - 2 * q), 0.48, 0.36, 0.55, 0x302a29)
      if (!q) part(x, 7.01, 7.77, 0.46, 0.56, 15.36, 0xb26535, 'oak')
    }
    for (let x of q ? [4.92] : [-4.18, 4.92]) {
      const v = z + 0.147 * (1 - 2 * q)
      part(x, 1.23, v, 1.34, 2.47, 0.17, 0x70462c, 'oak')
      part(x, 1.17, v, 1.06, 2.26, 0.19, 0xab724c, 'oak')
      part(x, 2.59, v, 0.403, 0.172, 0.194, 0x79dccc, 'lit')
    }
  }
  // Solid wood posts stand in for the commissioned carved art.
  for (let q of [-1, 1]) {
    part(7.78 * q, 5.24, 7, 0.15, 3.45, 13.23, 0x193341)
    for (let j = 0; j < 32; j++)
      part(7.67 * q, 3.67 + j * 0.104, 7, 0.104, 0.043, 13.24, 0x955e30, 'oak')
  }
  part(0, 6.97, 7.69, 16.39, 0.1, 15.55, 0x5a5251)
  for (let j = 0; j < 5; j++) {
    const z = 1.23 + 2.69 * j
    part(0, 6.563, z, 15.86, 0.06, 0.09, ink)
    for (let i = -5; i <= 5; i++) {
      const [x, v] = point(i * 1.33, z)
      cyl(x, 6.435, v, 0.088, 0.074, 0.201, black, 'inside')
      cyl(x, 6.315, v, 0.068, 0.068, 0.026, 0xffebbd, 'lit')
    }
  }
  for (let j = 0; j < 2; j++) {
    part(0, 0.189 + j * 0.37, 1.33 + j * 0.5, 9.2 - j * 0.76, 0.31, 0.61, oak, 'oak')
  }
}
function buildRoom(r) {
  const [x, z, a, , , rise, rows] = r.fit,
    F = coordinates(x, z, a)
  if (r.type === 'workshop') {
    roomShell(r, 0xeceadf, 3.19, 0, 0xb6b3a9, 'vinyl')
    workshopSlots(r, coordinates)
    detailRoom(r, () => {
      mathWorkshop(r, F, coordinates, studentSeats)
      glazing(r, coordinates)
    })
    return
  }
  if (r.type === 'learning') {
    roomShell(r, 0xf0eee6, 2.9, 0, 0xc8c7bd, 'screed')
    mathRoom(r, coordinates, studentSeats)
    glazing(r, coordinates)
    return
  }
  if (r.type === 'single') {
    roomShell(r, 0xe4ded1, 3.01, 0, 0x726b64)
    readingRoom(r, F, studentSeats, coordinates)
    glazing(r, coordinates)
    return
  }
  if ((r.b === 'AQ' && r.id === '3144') || (r.b === 'LIB' && r.id === '2114')) {
    const lounge = r.b === 'AQ'
    roomShell(
      r,
      lounge ? 0xf3f1ee : 0xd47940,
      3.19,
      0,
      lounge ? 0xe3bd91 : 0x615957,
      lounge ? 'parquet' : 'carpet',
    )
    studentSpace(r, coordinates, studentSeats)
    return
  }
  if (r.b === 'EDB' && r.id === '8625') {
    roomShell(r, 0xf0ede9, 3.12, 0, 0x827e78, 'carpet')
    detailRoom(r, () => {
      services(r, F, 3.12, treatment(r))
      educationMeeting(r, F, coordinates, studentSeats)
    })
    return
  }
  if (r.b === 'EDB' && r.id === '9651') {
    const high = 3.456
    roomShell(r, 0xe4dfd1, high, 0, 0xaba28f, 'screed')
    detailRoom(r, () => {
      seminar9651(r, F, coordinates, studentSeats, high, projection)
      glazing(r, coordinates)
    })
    return
  }
  if (r.b === 'HAL') {
    const high = ['123', '111'].includes(r.id) ? 2.781 : 3.403
    roomShell(r, 0xf3ebe1, high, 0, 0x5d544d)
    glazing(r, coordinates)
    halpernRoom(r, studentSeats, coordinates)
    return
  }
  if (specialTypes.includes(r.type) && r.usable && !r.desks && r.b !== 'RCB') {
    const [h, c, f, m] = roomFinish(r)
    roomShell(r, c, h, 0, f, m)
    unionRoom(r, F, coordinates, studentSeats, projection)
    return
  }
  const style = r.type === 'theatre' ? theatreLook(r) : null
  const high = (r.offset || 0) + (r.type === 'hall' ? 7.36 : style ? style.high : 3.19),
    low = (r.offset || 0) - rise * Math.max(0, rows.length - 1)
  if (r.type === 'hall') {
    roomShell(r, 0x534842, high, 0, 0xbb9562)
    gatheringHall(F, high)
    return
  }
  if (style) {
    roomShell(
      r,
      style.wall,
      high,
      low,
      style.floor,
      style.kind === 'panel' || style.kind === 'timber' ? 'vinyl' : 'carpet',
    )
    detailRoom(r, () => theatre(r, F, high, low))
  } else {
    const look = treatment(r)
    roomShell(
      r,
      look.paint,
      high,
      low,
      look.floor,
      look.polished ? 'screed' : look.carpet ? 'carpet' : 'vinyl',
    )
    detailRoom(r, () => {
      classroom(r, F, high, look)
      glazing(r, coordinates)
    })
  }
}
function stack(x, z, rot = 0) {
  const { part } = coordinates(x, z, rot)
  part(0, 0.96, 0, 2.46, 1.92, 0.46, 0x7d6650, 'oak', 0, true)
  for (let i = 0; i < 5; i++) {
    part(0, 0.15 + i * 0.354, 0, 2.5, 0.048, 0.66, oak, 'oak')
    for (let j = 0; j < 31; j++) {
      const h = pick([0.24, 0.27, 0.29, 0.317])
      part(
        (j - 15) * 0.076,
        0.18 + i * 0.354 + h / 2,
        0,
        0.072,
        h,
        0.55,
        pick([0x646d67, 0x664a3b, 0xa64835, 0xd8ccb3, 0x31495e, 0x48535c, 0xb3975d, 0x6e3853]),
        'fabric',
      )
    }
  }
}
function study(zone) {
  if (['LIB-03', 'SUB-3000', 'DC-200', 'DC-3000'].includes(zone.key)) return
  const library = zone.name.includes('Library')
  for (const [type, u, v0, r] of zone.lounges) {
    // Leave the inside corner of the Biology corridor clear.
    const recess = zone.key === 'SCB-01' && u < 0
    // The Physics lounge opens on the short side of the room.
    const physics = zone.key === 'SCP-03' && type === 'Public Lounge'
    const x = recess ? -14.51 : physics ? 76.42 : u,
      z = recess ? 181.451 : v0
    const yaw = physics ? PI / 2 : 0
    if (zone.section && x > -105 && z > 46) continue
    const { part, label, point } = coordinates(x, z, yaw)
    if (zone.rooms.some((q) => Math.hypot(q.door[0] - x, q.door[1] - z) < 2.5)) continue
    if (zone.key === 'MBC-02' && type === 'Cafeteria') continue
    if (type.includes('Vending')) {
      part(0, 1, 0, 1.2, 2, 0.76, red, 'inside', 0, true)
      part(-0.11, 1.22, 0.39, 0.81, 1.25, 0.03, ink)
      for (let i = 0; i < 4; i++) part(-0.11, 0.78 + i * 0.3, 0.41, 0.76, 0.035, 0.03, 0xeee6d3, 'lit')
      continue
    }
    if (type === 'Cafeteria') {
      part(0, 0.51, 0, r * 1.35, 1.02, 0.8, oak, 'oak', 0, true)
      part(0, 1.05, 0, r * 1.4, 0.08, 0.88, ink)
      label('COFFEE    /    TEA    /    BAKERY', 0, 2.34, 0, r * 1.4, 0.48, '#202f31', '#faf4e5')
      part(0, 2.34, -0.04, r * 1.4, 0.49, 0.07, ink)
      for (let i = -2; i <= 2; i++) cyl(x + i * 0.21, 1.19, z, 0.072, 0.062, 0.2, 0xffffff, 'inside')
      continue
    }
    if (r < 1.5) continue
    // The west Saywell lounge sits between a display wall and an open stair.
    const compact = ['SCB-01', 'SCP-03', 'SECB-100', 'TASC1-7000'].includes(zone.key) && r < 2
    const v = compact ? 1.28 : zone.key === 'SWH-100' && x < 94 ? r * 0.319 : r * 0.65
    if (library && r > 2.3) stack(x, z - v)
    if (type.includes('Study') || type === 'Dining' || library) {
      for (let dz of r > 3.1 ? [0, v * 0.78] : [0.22]) {
        const width = Math.min(2.56, r * 1.02)
        desk(coordinates(x, z, 0), 0, dz, width, 0, false, oak)
        if (library && dz === 0) devices({ part }, 0, -0.06)
        else {
          part(-0.25, 0.795, dz, 0.36, 0.045, 0.25, red)
          part(-0.24, 0.834, dz, 0.32, 0.034, 0.24, cream)
        }
      }
    } else {
      // Keep the front of both couches reachable in recessed science lounges.
      const span = compact ? 1.954 : 2.2
      const depth = compact ? 0.44 : 0.67
      for (let d of [-1, 1]) {
        for (let k = -1; k <= 1; k++) {
          const [px, pz] = point((compact ? 0.606 : 0.668) * k, d * v)
          studentSeats.push({ x: px, y: 1.173, z: pz, angle: yaw + (d === 1 ? 0 : PI), desk: true, public: true })
        }
        part(0, 0.28, d * v, span, 0.46, 0.63, 0x914135, 'fabric', 0, true)
        part(0, 0.68, d * (v + 0.29), span, 0.58, 0.19, 0xb85135, 'fabric')
      }
      part(0, 0.38, 0, 1.55, 0.091, depth, oak, 'oak', 0, true)
      part(0, 0.19, 0, 1.25, 0.39, depth * 0.72, 0x5e5144)
    }
  }
}
export function loadFloor(plan, preview = false) {
  if (resume) {
    resume()
    resume = null
    layers.get('indoors').visible = true
  }
  if (plan === zone && preview === concourseOnly) return
  concourseOnly = preview
  if (zone) {
    resetVisibility()
    clearLights()
    clearWindows()
    clearDoors()
    clearBoards()
    dropGroup('indoors')
    studentSeats.length = 0
  }
  zone = plan
  setInside(plan)
  walkGrid = null
  landings = null
  if (!plan) return
  if (plan.outdoor) {
    activateTerrace(studentSeats)
    walkGrid = indoorGrid(plan, indoorBlocks)
    landings = landingData(plan, walkGrid, arrival)
    return
  }
  layer('indoors')
  seedFor(plan.atrium ? plan.name : plan.name + plan.level)
  const hall = corridors(plan, coordinates)
  elevatorDoors(plan, coordinates, hall.high)
  if (plan.code === 'HAL') halpernLobby(coordinates)
  wayfinding(plan, coordinates, hall.high)
  if (preview) {
    // The south AQ concourse joins five very large lecture theatres. Only
    // their wall envelopes are visible beyond the entrance. Light this
    // part of the hall without constructing thousands of seats and steps.
    for (const r of plan.rooms) {
      const [x, z] = r.mid
      if (Math.abs(x) > 67 || Math.abs(z - 65) > 35) continue
      const style = theatreLook(r)
      roomShell(r, style.wall, style.high, -4.6, style.floor)
    }
    mountDoors(plan)
    flush()
    const width = 512,
      height = 256,
      levels = new Float32Array(width * height)
    lightPlan({ x: -64, z: 33, width, height, levels, step: 0.25 }, indoorBlocks, plan, hall.high)
    layer('out')
    return
  }
  study(plan)
  amenities(plan, coordinates, studentSeats)
  openSteps(plan, coordinates, studentSeats)
  for (const room of plan.rooms) buildRoom(room)
  mountDoors(plan)
  walkGrid = indoorGrid(plan, indoorBlocks)
  // Curved lounge boundaries and narrow niches can put the last chair in
  // a wall or beyond an aisle. Only offer seats a player can approach.
  for (let i = studentSeats.length - 1; i >= 0; i--) {
    const s = studentSeats[i]
    if (!s.public) continue
    const cell = nearest(walkGrid, s.x, s.z, 1.044),
      [u, v] = position(walkGrid, cell)
    if (
      !insidePlanBounds(s.x, s.z) ||
      roomAt(s.x, s.z) ||
      solid(s.x, s.y - 0.196, s.z, 0.192, 0.46) ||
      !cell ||
      Math.hypot(u - s.x, v - s.z) > 1.047 ||
      studentSeats.some((t, j) => j < i && t.public && Math.hypot(s.x - t.x, s.z - t.z) < 0.363)
    )
      studentSeats.splice(i, 1)
  }
  landings = landingData(plan, walkGrid, arrival)
  markAccess(plan, landings.stations, coordinates)
  flush()
  lightPlan(walkGrid, indoorBlocks, plan, hall.high)
  layer('out')
}
export function nearestSeat({ x, y, z, yaw }, { withinReach = false } = {}) {
  const room = roomAt(x, z)
  // In a booth two chairs may be equally close. Prefer the one the
  // player faces, but always measure reach from the player's feet.
  const aimX = room ? x : x - 0.45 * Math.sin(yaw)
  const aimZ = room ? z : z - 0.45 * Math.cos(yaw)
  let best = Infinity,
    seat
  for (const a of studentSeats) {
    if (a.room !== room) continue
    if (withinReach && (a.x - x) ** 2 + (a.z - z) ** 2 >= (a.desk ? 1.053 : 1.68) ** 2) continue
    const d = (a.x - aimX) ** 2 + (a.z - aimZ) ** 2
    if (d >= best) continue
    // Check sightlines above chair backs and exclude seats on another storey.
    if (!room && (Math.abs(a.y - y - 1.18) > 0.52 || crossesWall({ x, y: a.y + 0.08, z }, a.x, a.z, 0.04)))
      continue
    best = d
    seat = a
  }
  return seat
}
export function validSpot(x, z, r = 0.29) {
  return (
    !!insidePlanBounds(x, z) &&
    !onFlight(zone?.key, x, z, 0.14) &&
    !solid(x, roomHeight(roomAt(x, z), x, z), z, r)
  )
}
export function arrival(target, room = null) {
  let [x, z] = target
  const search = (strict) => {
    for (let i = 0; i <= 85; i++) {
      const n = i === 0 ? 1 : Math.ceil(i * TAU)
      for (let j = 0; j < n; j++) {
        const a = x + Math.cos((j * TAU) / n) * i * 0.17,
          b = z + Math.sin((j * TAU) / n) * i * 0.17
        if (strict && (roomAt(a, b) || null) !== room) continue
        if (validSpot(a, b, 0.34)) return [a, b]
      }
    }
  }
  return search(true) || search(false) || zone.spawn
}
export function visitRoom(r) {
  if (r.entry) return [r.entry[0], 0, r.entry[1], r.entry[2]]
  if (r.type === 'single') {
    const [x, z, a, , d] = r.fit
    const [u, v] = coordinates(x, z, a).point(0.12, Math.min(d - 0.493, 2.403))
    if (validSpot(u, v, 0.29) && roomAt(u, v) === r) return [u, 0, v, a]
  }
  if (r.type === 'hall') {
    const [u, v, yaw] = r.fit,
      [x, z] = coordinates(u, v, yaw).point(0, 12.2)
    return [x, 0, z, yaw]
  }
  const [x, z, a, w] = r.door,
    [u, v] = [Math.sin(a), Math.cos(a)]
  const portal = component(walkGrid, x + 0.59 * u, z + 0.59 * v, 0.4)
  const connected = (a, b) => !portal || component(walkGrid, a, b, 0.142) === portal
  let [px, pz] = arrival([x - u * 1.12, z - v * 1.12], r)
  if (!connected(px, pz)) {
    const cell = nearest(walkGrid, px, pz, 2, portal)
    if (cell) {
      const [tx, tz] = position(walkGrid, cell)
      if (validSpot(tx, tz, 0.29) && roomAt(tx, tz) === r) {
        px = tx
        pz = tz
      }
    }
  }
  const [fx, fz, rot, , , rise, rows] = r.fit
  const clearView = (a, b) => {
    for (let i = 1; i < 20; i++)
      if (!inPolygon(a + ((fx - a) * i) / 20, b + ((fz - b) * i) / 20, r.p)) return false
    return true
  }
  if (r.usable) {
    const [cx, cz, w, d] = r.usable
    const size = Math.min(w, d)
    const score = (x, z) => {
      if (!connected(x, z) || !clearView(x, z) || roomAt(x, z) !== r || !validSpot(x, z, 0.318))
        return -Infinity
      const a = Math.cos(rot),
        b = Math.sin(rot),
        dx = x - fx,
        dz = z - fz
      let width = 0
      for (let t of [-1, 1])
        for (let h = 1; h < 6; h++) {
          if (!inPolygon(x + t * 0.26 * h * a, z - t * 0.26 * h * b, r.p)) break
          width += 0.1
        }
      const depth = b * dx + a * dz,
        off = Math.abs(a * dx - b * dz)
      let outside = Math.max(0, Math.abs(x - cx) - w / 2, Math.abs(z - cz) - d / 2)
      return (
        width +
        0.163 * depth -
        0.219 * off -
        outside * 2.22 -
        0.036 * Math.hypot(x - r.door[0], z - r.door[1]) -
        Math.max(0, 1.86 - depth) * 2.45
      )
    }
    let best = score(px, pz)
    for (let i = 0; i < 13; i++)
      for (let j = 0; j < 13; j++) {
        let x = cx + (i - 6) * w * 0.076,
          z = cz + (j - 6) * d * 0.076
        const value = score(x, z)
        if (value > best) {
          px = x
          pz = z
          best = value
        }
      }
    // Loose chairs leave the aisle walkable, but landing on one puts its
    // back through the visitor. Stay in the same aisle with the board in view.
    const seats = studentSeats.filter((s) => s.room === r)
    const clearOfChairs = (x, z) => seats.every((s) => (s.x - x) ** 2 + (s.z - z) ** 2 >= 0.5 ** 2)
    if (!clearOfChairs(px, pz)) {
      // Prefer enough space for a classmate to walk up beside us without
      // crossing a table. Keep some distance from the teaching wall.
      const depth = Math.max(1.86, Math.hypot(px - fx, pz - fz) - 1.8)
      const nearby = (x, z) => Math.hypot(px - x, pz - z) <= 2.3 && Math.hypot(x - fx, z - fz) >= depth
      const aisle = (radius, accept = () => true) =>
        nearest(walkGrid, px, pz, 3.4, portal, (i) => {
          const [x, z] = position(walkGrid, i)
          return (
            accept(x, z) &&
            clearOfChairs(x, z) &&
            roomAt(x, z) === r &&
            validSpot(x, z, radius) &&
            clearView(x, z)
          )
        })
      const cell = aisle(0.8, nearby) || aisle(0.62, nearby) || aisle(0.435)
      if (cell) [px, pz] = position(walkGrid, cell)
    }
  }
  const horseshoe = r.type === 'theatre' && theatreLook(r).kind === 'horseshoe'
  if (horseshoe) {
    const pos = coordinates(fx, fz, rot)
    let best = -Infinity
    for (let j = 0; j <= 18; j++)
      for (let k = -6; k <= 6; k++) {
        const depth = r.fit[4] - 0.69 - j * 0.271
        const [a, b] = pos.point(k * 0.56, depth)
        const score = depth - 0.25 * Math.abs(k) + 0.042 * Math.hypot(a - x, b - z)
        if (
          score > best &&
          connected(a, b) &&
          roomAt(a, b) === r &&
          validSpot(a, b, 0.37) &&
          clearView(a, b)
        ) {
          best = score
          px = a
          pz = b
        }
      }
  }
  if (r.type === 'theatre' && !horseshoe) {
    // Look for a connected aisle with the teaching wall in view. Curved
    // banks often put the through-aisle between the usual row samples.
    const site = coordinates(fx, fz, rot)
    const extent = Math.max(...rows.flatMap((row) => [Math.abs(row[1]), Math.abs(row[2])]))
    const clearance = r.id === 'B9200' || r.id === 'B9201' ? -0.262 : 1.093
    const preferred = Math.min(rows.at(-1)[0] + clearance, r.fit[4] - 0.69)
    const span = Math.min(3.48, 0.34 * r.fit[3])
    let best = -Infinity,
      visible = false
    for (let k = 0; k < 33; k++) {
      const depth = preferred - k * 0.185
      if (depth < Math.max(2.81, preferred * 0.49)) break
      for (let m = 0; m < (2 * (extent + 1)) / 0.177; m++) {
        const lateral = (m % 2 ? -1 : 1) * Math.ceil(m / 2) * 0.177
        const score = depth - 0.541 * Math.abs(lateral)
        if (score <= best) continue
        const [a, b] = site.point(lateral, depth)
        if (!connected(a, b) || !inPolygon(a, b, r.p) || !validSpot(a, b, 0.313) || !clearView(a, b))
          continue
        let value = score - 0.042 * Math.hypot(a - x, b - z)
        for (const edge of [-span, span]) {
          for (let j = 1; j <= 14; j++) {
            const f = j / 15
            const [u, v] = site.point(lateral + (edge - lateral) * f, depth * (1 - f) + 0.372 * f)
            if (!inPolygon(u, v, r.p)) {
              value -= 2.86
              break
            }
          }
        }
        for (const door of r.doors || [r.door]) {
          const distance = Math.hypot(a - door[0], b - door[1])
          value -= Math.max(0, 1.751 - distance) * 3.414
        }
        if (!validSpot(a, b, 0.427)) value -= 0.378
        if (value > best) {
          px = a
          pz = b
          best = value
          visible = true
        }
      }
    }
    if (visible) return [px, roomHeight(r, px, pz), pz, Math.atan2(px - fx, pz - fz)]
  }
  if (rise || !clearView(px, pz)) {
    const pos = coordinates(fx, fz, rot)
    let best = Infinity
    for (let [d, l, h] of rows.concat([
      [rows.at(-1)[0] + 0.896, -3, 3],
      [r.fit[4] - 0.77, -3, 3],
    ])) {
      for (let side of [l + 0.57, h - 0.57, 0, (l + h) / 2]) {
        const [a, b] = pos.point(side, d)
        const score =
          Math.abs(side) * 0.255 -
          d +
          0.19 * Math.hypot(a - x, b - z) +
          Math.max(0, d - rows.at(-1)[0] - 1.11) * 1.74
        if (
          score < best &&
          connected(a, b) &&
          roomAt(a, b) === r &&
          validSpot(a, b, 0.32) &&
          clearView(a, b)
        ) {
          best = score
          px = a
          pz = b
        }
      }
    }
  }
  if (!validSpot(px, pz, 0.29) || roomAt(px, pz) !== r) {
    let best = Infinity
    for (let i = -10; i <= 10; i++)
      for (let j = -10; j <= 10; j++) {
        const a = x + i * 0.124 - u * 0.86,
          b = z + j * 0.124 - v * 0.86
        if (
          i * i + j * j < best &&
          roomAt(a, b) === r &&
          connected(a, b) &&
          validSpot(a, b, 0.3) &&
          clearView(a, b)
        ) {
          px = a
          pz = b
          best = i * i + j * j
        }
      }
  }
  return [px, roomHeight(r, px, pz), pz, Math.atan2(px - r.fit[0], pz - r.fit[1])]
}

export function wingAt(x, z) {
  const part = component(walkGrid, x, z)
  return landings.wings.find((q) => q.part === part) || landings.wings[0]
}
export function wingFor(target) {
  if (!target) return landings.wings[0]
  return (
    landings.wings.find(
      (q) =>
        q.rooms.some((k) => k.room === target.room) ||
        q.areas.some((k) => k.area === target.area) ||
        q.part === target.wing,
    ) || landings.wings[0]
  )
}
export function lobby(near, target) {
  // RCB's lower classroom entrances open into separate parts of the
  // same floor. A room pin has priority when travelling with directions.
  const anchor =
    near?.wingRooms &&
    !target?.room &&
    !target?.area &&
    zone.rooms.find((r) => near.wingRooms.includes(r.id))
  const wing = wingFor(anchor ? { room: anchor } : target)
  if (near) return hallPosition(walkGrid, wing, near)
  return [wing.x, wing.z]
}
