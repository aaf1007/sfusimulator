import { levelsAt } from './flights.js'
import { treeSize } from './canopy.js'
import { groveTrees } from './terraces.js'
import { transportLift } from './transport-lift.js'
import { galleryCentre, galleryEnd, galleryStart, galleryWidth } from './underpasses.js'
import { passagesAt } from './passages.js'
import { inPolygon, clamp } from './space.js'
import parking from './east-lot.json' with { type: 'json' }
import { PI, TAU } from './kit.js'

const paths = new WeakMap()
// Match each stair footprint to its location on the plan. Two flights
// that share a shaft also share the drawn landing and centre divider.
function stairs(ctx, level, scale) {
  const seen = new Set()
  for (const f of levelsAt(level) || []) {
    const key = f.x + ',' + f.z
    if (seen.has(key)) continue
    seen.add(key)
    const { width: w, run, turn, angle } = f
    ctx.save()
    ctx.translate(f.x, f.z)
    ctx.rotate(-angle)
    ctx.fillStyle = '#c4d8d4'
    ctx.strokeStyle = '#436967'
    ctx.lineWidth = 0.86 / scale
    ctx.fillRect(0, -w / 2, run, w)
    ctx.strokeRect(0, -w / 2, run, w)
    const end = turn || run
    const interval = Math.max(1, Math.ceil((2.4 * f.count) / ((turn ? 2 : 1) * end * scale)))
    ctx.beginPath()
    if (f.pieces) {
      for (let i = 0; i < f.pieces.length; i += interval) {
        const [u] = f.pieces[i]
        ctx.moveTo(u, -w / 2)
        ctx.lineTo(u, w / 2)
      }
    } else {
      const count = turn ? f.count / 2 : f.count
      for (let i = 0; i <= count; i += interval) {
        const t = (end * i) / count
        ctx.moveTo(t, -w / 2)
        ctx.lineTo(t, w / 2)
      }
    }
    ctx.lineWidth = 0.63 / scale
    ctx.stroke()
    if (turn) {
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(turn, 0)
      ctx.lineWidth = 1.16 / scale
      ctx.stroke()
    }
    if (scale * w > 16.5) {
      ctx.beginPath()
      if (turn) {
        ctx.moveTo(0.241, -w * 0.25)
        ctx.lineTo((end + run) * 0.5, -w * 0.25)
        ctx.lineTo((end + run) * 0.5, w * 0.25)
        ctx.lineTo(0.241, w * 0.25)
      } else {
        ctx.moveTo(0.241, 0)
        ctx.lineTo(run - 0.241, 0)
      }
      const x = turn ? 0.241 : run - 0.241,
        z = turn ? w * 0.25 : 0,
        l = (turn ? 1 : -1) * Math.min(w * 0.18, 4.86 / scale)
      ctx.moveTo(x + l, z - l * 0.791)
      ctx.lineTo(x, z)
      ctx.lineTo(x + l, z + l * 0.791)
      ctx.strokeStyle = '#fafff7'
      ctx.lineWidth = 2.917 / scale
      ctx.stroke()
      ctx.strokeStyle = '#244444'
      ctx.lineWidth = 1.229 / scale
      ctx.stroke()
    }
    ctx.restore()
  }
}
function path(rings, closed = true) {
  if (!paths.has(rings)) {
    const draw = new Path2D()
    for (const pts of rings) {
      for (let i = 0; i < pts.length; i++) {
        if (!i) draw.moveTo(...pts[i])
        else draw.lineTo(...pts[i])
      }
      if (closed) draw.closePath()
    }
    paths.set(rings, draw)
  }
  return paths.get(rings)
}
// The map stays in campus coordinates. A theatre's arcs and classroom
// furniture retain the same orientation as they have in the 3D scene.
const furniture = new WeakMap()
function seatShapes(room) {
  let data = furniture.get(room)
  if (data) return data
  const chair = new Path2D(),
    back = new Path2D(),
    chairs = new Path2D(),
    backs = new Path2D(),
    desks = new Path2D()
  chair.roundRect(-0.208, -0.197, 0.416, 0.393, 0.083)
  back.roundRect(-0.208, 0.095, 0.416, 0.116, 0.04)
  const [x, z] = room.mid,
    { seats, tables } = room.seating
  for (let j = 0; j < tables.length; j += 5) {
    const a = tables[j + 2] * 0.001,
      c = Math.cos(a),
      s = Math.sin(a)
    const w = tables[j + 3] * 0.01,
      d = tables[j + 4] * 0.01,
      top = new Path2D()
    if (d === 0) top.arc(0, 0, w / 2, 0, TAU)
    else top.roundRect(-w / 2 + 0.02, -d / 2 + 0.02, w - 0.04, d - 0.04, 0.044)
    desks.addPath(top, { a: c, b: -s, c: s, d: c, e: x + tables[j] * 0.01, f: z + tables[j + 1] * 0.01 })
  }
  for (const [u, v, yaw, radius] of room.pods || []) {
    for (let i = 0; i < 6; i++) {
      const angle = (PI * i) / 3 - yaw
      const a = u + radius * Math.cos(angle),
        b = v + radius * Math.sin(angle)
      if (i) desks.lineTo(a, b)
      else desks.moveTo(a, b)
    }
    desks.closePath()
  }
  for (let i = 0; i < seats.length; i += 3) {
    const a = seats[i + 2] * 0.01,
      c = Math.cos(a),
      s = Math.sin(a)
    const transform = { a: c, b: -s, c: s, d: c, e: x + 0.01 * seats[i], f: z + 0.01 * seats[i + 1] }
    chairs.addPath(chair, transform)
    backs.addPath(back, transform)
  }
  data = { chairs, backs, desks }
  furniture.set(room, data)
  return data
}
function roomDetails(s, r) {
  return !s.mini && s.scale >= (s.selected?.room === r ? 5.25 : 8.5) && !!r.seating
}
function drawRoom(ctx, r, s, active) {
  const [x, y] = screenPoint(...r.mid, s),
    size = s.scale
  const radius = (r.fit[3] + r.fit[4]) * size
  if (x < -radius || y < -radius || x > s.w + radius || y > s.h + radius) return
  const { chairs, backs, desks } = seatShapes(r)
  ctx.save()
  ctx.clip(path(r.p), 'evenodd')
  ctx.fillStyle = active ? '#dcaeb2' : '#b0bdba'
  ctx.fill(desks)
  ctx.restore()
  ctx.fillStyle = active ? '#b74050' : '#82908f'
  ctx.fill(chairs)
  if (size > 11.6) {
    ctx.fillStyle = active ? '#832235' : '#485e61'
    ctx.fill(backs)
  }
  const strip = ([u, v, a, w], colour) => {
    ctx.save()
    ctx.translate(u, v)
    ctx.rotate(-a)
    ctx.fillStyle = colour
    const h = Math.max(0.136, 2.2 / size)
    ctx.fillRect(-w / 2, -h / 2, w, h)
    ctx.restore()
  }
  if (r.seating.board) strip(r.seating.board, active ? '#74243b' : '#243f42')
  const glaze = active ? '#257b92' : '#4e9daf'
  if (r.curve) {
    ctx.strokeStyle = glaze
    ctx.lineWidth = Math.max(0.136, 2.2 / size)
    ctx.beginPath()
    for (const [x, z] of r.curve) ctx.lineTo(x, z)
    ctx.stroke()
  } else if (r.window) strip(r.window, glaze)
  if (r.corner) strip(r.corner, glaze)
}
const labels = [
  ['AQ', 3, -2],
  ['LIB', -175, -37],
  ['MBC', -192, 61],
  ['SUB', -112, 49],
  ['DFA', -157, 29],
  ['TC', -277, -3],
  ['WMC', -391, -31],
  ['LDC', -394, 46],
  ['DC', -611, 9],
  ['SH', 134, -32],
  ['FPGH', 174, 26],
  ['GAM', 221, -26],
  ['RCB', -54, -130],
  ['EDB', 42, -109],
  ['ASB', 198, 109],
  ['BLU', 256, -105],
  ['SWH', 158, -127],
  ['SCB', 0, 98],
  ['SCC', -55, 111],
  ['SCP', 58, 106],
  ['SCK', 120, 100],
  ['SSB', -58, 202],
  ['SECB', 326, 140],
  ['TASC1', 223, 197],
  ['TASC2', 91, 195],
  ['DIS1', 446, 501],
  ['DAC', -60, -221],
  ['HAL', -97.182, -57],
]
const features = [
  ['Convocation Mall', -174, 1, 'point/mall', 0.69],
  ['Freedom Square', -109, -0.55, 'point/square', 2.4],
  ['Terry Fox Field', -396, 130, 'point/stadium', 0.69],
  ['SFU Exchange', 285, -39, 'point/transit', 1],
  ['UniverCity', 458, 45, 'point/univercity', 0.69],
  ['Discovery Park', 426, 424, 'point/discovery-park', 0.69],
  ['Residence', -726, 2, 'point/housing', 0.69],
  ['East Lot · Visitors', 370.4, 64, 'point/east-lot', 1.8],
  ['East Lot · Permits', 371.1, 105.6, 'point/east-permit', 1.8],
  ['First Peoples’ Gathering House', 174, 26, 'building/FPGH', 2.2],
]
function showCode(code, scale) {
  if (code === 'FPGH') return scale > 0.45 && scale < 2.2
  if (scale < 0.34) return ['LIB', 'AQ', 'WMC', 'ASB', 'SUB', 'RCB', 'DC'].includes(code)
  return scale > 0.45 || code.length < 4
}
function showPoint(item, scale) {
  const { key, exterior, entrance } = item
  if (transportLift.stops.includes(item)) return scale >= 1.8 && item === transportLift.stops[0]
  if (key === 'east-permit') return scale >= 1.25
  if (exterior || entrance || key === 'west-outbound') return scale >= 1.8
  if (['bay-1', 'bay-2', 'bay-3'].includes(key)) return scale >= 2.4
  if (scale >= 0.69 && ['univercity', 'housing', 'discovery-park'].includes(key)) return false
  if (scale < 0.9 && ['grove', 'gardens', 'square', 'bay-4'].includes(key)) return false
  return scale >= 0.62 || !['quad', 'sub', 'gallery', 'science', 'alumni', 'gathering'].includes(key)
}
export function screenPoint(x, z, s) {
  return [(x - s.x) * s.scale + s.w * 0.5, (z - s.z) * s.scale + s.h * 0.5]
}
export function rescale(canvas) {
  const rect = canvas.getBoundingClientRect(),
    ratio = clamp(devicePixelRatio, 1, 2)
  const w = Math.round(rect.width * ratio),
    h = Math.round(rect.height * ratio)
  if (canvas.width !== w) canvas.width = w
  if (canvas.height !== h) canvas.height = h
  return { w: rect.width, h: rect.height, ratio }
}
function bounds(rings) {
  const xs = rings[0].map((q) => q[0]),
    zs = rings[0].map((q) => q[1])
  return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]
}
function visible(b, s) {
  const w = (s.w * 0.5 + 30) / s.scale,
    h = (s.h * 0.5 + 30) / s.scale
  return b[2] >= s.x - w && b[0] <= s.x + w && b[3] >= s.z - h && b[1] <= s.z + h
}
function text(ctx, title, x, z, color, bg, size, align = 'center') {
  ctx.lineWidth = 3.4
  ctx.lineJoin = 'round'
  ctx.font = '750 ' + size + 'px Manrope,sans-serif'
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.strokeStyle = bg
  ctx.strokeText(title, x, z)
  ctx.fillStyle = color
  ctx.fillText(title, x, z)
}
function fill(ctx, p, color, edge = null, stroke = 1) {
  ctx.fillStyle = color
  ctx.fill(p, 'evenodd')
  if (edge) {
    ctx.strokeStyle = edge
    ctx.lineWidth = stroke
    ctx.stroke(p)
  }
}
function trace(ctx, p, color, w) {
  ctx.lineWidth = w
  ctx.strokeStyle = color
  ctx.stroke(p)
}
function circle(ctx, x, z, r, color, line, width = 1) {
  ctx.beginPath()
  ctx.arc(x, z, r, 0, TAU)
  ctx.fillStyle = color
  ctx.fill()
  if (line) {
    ctx.strokeStyle = line
    ctx.lineWidth = width
    ctx.stroke()
  }
}
// An arrow sits on the measured corridor edge. The building name
// belongs on the far side to keep room numbers and the trail legible.
function passageLabels(s) {
  const placed = []
  const modes = !s.mini && s.scale > 1.33 ? [true, false] : [false]
  const tools = s.tools
  for (const door of passagesAt(s.level)) {
    const [x, y] = screenPoint(door.x, door.z, s)
    if (x < -40 || y < -28 || x > s.w + 40 || y > s.h + 28) continue
    const code = door.peer.label
    // Prefer a named link. Keep an arrow at the doorway when its name
    // would overlap an adjacent passage or run under the zoom buttons.
    for (const detailed of modes) {
      const w = detailed ? code.length * 7.1 + 28 : s.mini ? 10 : 20,
        h = detailed ? 20 : w
      const u = x - door.s * w * 0.5,
        v = y - door.c * h * 0.5
      if (detailed && (u - w / 2 < 1 || u + w / 2 > s.w - 1)) continue
      if (
        detailed &&
        tools &&
        u + w / 2 > tools.left - 3 &&
        v + h / 2 > tools.top - 3 &&
        v - h / 2 < tools.bottom + 3
      )
        continue
      if (
        placed.some(
          (d) => Math.abs(d.u - u) < (d.w + w) * 0.5 + 2 && Math.abs(d.v - v) < (d.h + h) * 0.5 + 2,
        )
      )
        continue
      placed.push({ door, u, v, w, h, code, detailed })
      break
    }
  }
  return placed
}
function drawPassages(ctx, s) {
  for (const { door, u, v, w, h, code, detailed } of passageLabels(s)) {
    ctx.save()
    ctx.translate(u, v)
    ctx.beginPath()
    ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(h / 2, 7))
    ctx.fillStyle = '#175e63'
    ctx.fill()
    ctx.strokeStyle = '#fffcf2'
    ctx.lineWidth = 1.29
    ctx.stroke()
    if (detailed) {
      ctx.fillStyle = '#fff'
      ctx.font = '774 10.65px Manrope,sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(code, 6.44, 0.48)
      ctx.translate(-w * 0.5 + 10.3, 0)
    }
    ctx.rotate(-door.yaw)
    if (s.mini) ctx.scale(0.59, 0.59)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 1.532
    ctx.beginPath()
    ctx.moveTo(0, 3.91)
    ctx.lineTo(0, -3.91)
    ctx.moveTo(-3.56, -0.38)
    ctx.lineTo(0, -3.91)
    ctx.lineTo(3.56, -0.38)
    ctx.stroke()
    ctx.restore()
  }
}
function facing(ctx, x, y, a, mini) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(-a)
  const k = mini ? 0.87 : 1
  ctx.scale(k, k)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.arc(0, 0, 49, -PI * 0.72, -PI * 0.28)
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 49)
  glow.addColorStop(0, '#0f76e79a')
  glow.addColorStop(1, '#117af100')
  ctx.fillStyle = glow
  ctx.fill()
  ctx.shadowColor = '#03294242'
  ctx.shadowBlur = 5
  ctx.shadowOffsetY = 2
  circle(ctx, 0, 0, 10.5, '#2072de', '#ffffff', 2.8)
  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0
  ctx.beginPath()
  ctx.moveTo(0, -6.4)
  ctx.lineTo(5.22, 4.21)
  ctx.lineTo(0, 2.22)
  ctx.lineTo(-5.22, 4.21)
  ctx.closePath()
  ctx.fillStyle = 'white'
  ctx.fill()
  ctx.restore()
}
function marker(ctx, x, y, main) {
  const r = main ? 11 : 5
  ctx.save()
  ctx.shadowColor = '#50223350'
  ctx.shadowBlur = 4
  ctx.shadowOffsetY = 2
  if (main) {
    ctx.fillStyle = '#ca1634'
    ctx.strokeStyle = 'white'
    ctx.lineWidth = 2.3
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x - 9.8, y - 12)
    ctx.arc(x, y - 18, 11.6, PI * 0.82, PI * 2.18)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.shadowBlur = 0
    circle(ctx, x, y - 18, 4.2, 'white')
  } else circle(ctx, x, y, r, '#c72a44', '#fffdf8', 1.65)
  ctx.restore()
}
export function cartography(data, atlas, trees) {
  const roadPaths = data.paths
    .map(([type, w, pts, name]) => ({ type, w, draw: path([pts], false), name, b: bounds([pts]) }))
    .sort((a, b) => a.type - b.type)
  const buildings = data.b
    .filter((a) => a[2] !== 'roof')
    .map(([id, name, kind, , rings]) => ({ id, name, kind, rings, draw: path(rings), b: bounds(rings) }))
  const vegetation = document.createElement('canvas')
  const k = 1.25
  vegetation.width = 2680 * k
  vegetation.height = 1600 * k
  const land = vegetation.getContext('2d')
  land.scale(k, k)
  land.translate(1500, 640)
  land.fillStyle = '#e3e9d8'
  land.fillRect(-1500, -640, 2680, 1600)
  fill(land, path(parking.visitor.rings), '#d2e0df')
  fill(land, path(parking.permit.rings), '#d6d7d4')
  for (const [x, z, h, pine] of trees) {
    const [, width] = treeSize(x, z, h)
    if (!width) continue
    const r = width * (pine ? 0.47 : 0.53)
    circle(land, x + 1.1, z + 1.6, r, '#516e4915')
    circle(land, x, z, r, pine ? '#91b193a8' : '#abc494be')
  }
  function quad(ctx, s) {
    ctx.fillStyle = '#eadfd3'
    ctx.fillRect(-53, -53, 106, 106)
    ctx.fillStyle = '#b1ce9e'
    ctx.fillRect(-49.95, -47.6, 99.9, 95.2)
    for (let i of [87234625, 87234629, 87234637, 87234647, 87234651, 95640236, 737379805]) {
      fill(ctx, path(data.court[i]), '#84af81')
    }
    for (let i of [737392382, 737392383]) fill(ctx, path(data.court[i]), '#f8f6ee')
    fill(ctx, path(data.court[32526866]), '#6dafbe', '#fffcef', 0.83)
    fill(ctx, path(data.court[639911013]), '#fffdfa')
    for (let i = 0; i < 3; i++) circle(ctx, -43, -20 - i * 5, 2.1, '#d6ad64')
    for (const [x, z] of groveTrees) circle(ctx, x, z, 1.81, '#729f67')
  }
  function outdoor(ctx, s) {
    const size = s.scale
    ctx.fillStyle = '#9db991'
    ctx.fillRect(s.x - s.w / size, s.z - s.h / size, (2 * s.w) / size, (2 * s.h) / size)
    ctx.drawImage(vegetation, -1500, -640, 2680, 1600)
    for (const w of data.water) fill(ctx, path(w), '#9ecad4')
    for (const [, sport, [x, z, a, b], rings] of data.sport) {
      if (rings && sport !== 'running') {
        const hard = sport === 'tennis' || sport === 'basketball' || sport === 'roller_hockey'
        fill(ctx, path(rings), hard ? '#829da6' : sport === 'softball' ? '#adbe84' : '#93bf94', '#fffff0ce', 0.6)
        continue
      }
      const w = a - x,
        h = b - z
      ctx.beginPath()
      ctx.roundRect(x, z, w, h, sport === 'running' ? h / 2 : 1.1)
      ctx.fillStyle = sport === 'running' ? '#cc9481' : '#93bf94'
      ctx.fill()
      ctx.lineWidth = 0.88
      ctx.strokeStyle = '#fffff0ce'
      ctx.stroke()
      if (sport === 'running') {
        ctx.beginPath()
        ctx.roundRect(x + 9, z + 9, w - 18, h - 18, h * 0.5 - 8)
        ctx.fillStyle = '#9fcb99'
        ctx.fill()
        ctx.stroke()
      }
    }
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const lines = roadPaths.filter((r) => visible(r.b, s))
    for (const { draw, type, w } of lines) if (type > 0) trace(ctx, draw, '#c9ccb9', w + 1.61)
    for (const { draw, type, w } of lines)
      trace(ctx, draw, type === 0 ? '#f4f4e9' : '#fffef9', Math.max(1 / size, w))
    for (const b of buildings) {
      if (!visible(b.b, s)) continue
      const main = b.id === '104324' || (b.name && b.kind !== 'apartments' && b.kind !== 'residential')
      ctx.save()
      ctx.translate(0.4 / size, 2.37 / size)
      fill(ctx, b.draw, main ? '#919994' : '#b3b7ad')
      ctx.restore()
      fill(ctx, b.draw, main ? '#d2cbc1' : '#dad9cd', main ? '#fffdf4' : '#f3f4ec', 1.21 / size)
    }
    if (visible([-70, -70, 70, 70], s)) quad(ctx, s)
    ctx.fillStyle = '#fff9ed'
    ctx.fillRect(-328, -3.33, 235, 6.66)
    ctx.fillRect(-470, -2.1, 142, 4.2)
    ctx.fillStyle = '#c4a78a'
    ctx.fillRect(-221.3, -17.5, 90.3, 35)
    ctx.fillStyle = '#d6b59a'
    for (let i = -2; i < 3; i++) ctx.fillRect(-221, -1 + i * 7, 90, 2)
    ctx.fillStyle = '#fff9ed'
    ctx.fillRect(-130.102, -13.55, 35.102, 26)
    ctx.fillRect(-95.1, -8.77, 27, 16.44)
    ctx.fillRect(68, -8, 98, 14)
    ctx.fillRect(167, -7, 94, 8)
    // The lateral galleries span the square. Show the stairs between
    // them instead of a single barrier across the whole approach.
    for (const side of [-1, 1]) {
      const z = galleryCentre(side) - galleryWidth / 2
      ctx.fillStyle = '#b6a89a'
      ctx.fillRect(galleryStart, z, galleryEnd - galleryStart, galleryWidth)
      ctx.fillStyle = '#f1e7d7'
      ctx.fillRect(galleryStart, z + 0.35, galleryEnd - galleryStart, galleryWidth - 0.7)
    }
    ctx.fillStyle = '#c5b6a5'
    for (const [start, end, count] of [
      [-124.407, -122.605, 6],
      [-94.432, -91.691, 8],
      [-89.058, -83.898, 15],
      [-76.679, -71.378, 14],
      [-69.488, -65.455, 16],
    ]) {
      const step = (end - start) / count
      for (let j = 0; j < count; j++) ctx.fillRect(start + step * j, -8.56, step * 0.48, 16)
    }
    if (s.selected && s.selected.kind === 'building') {
      const v = s.selected
      for (const b of buildings)
        if (inPolygon(v.x, v.z, b.rings) && b.id !== '104324')
          fill(ctx, b.draw, '#e99598', '#c42d41', 1.45 / size)
    }
  }
  function indoor(ctx, s) {
    const plan = atlas.indoors[s.level],
      size = s.scale
    ctx.fillStyle = '#dfe5df'
    ctx.fillRect(s.x - s.w / size, s.z - s.h / size, (2 * s.w) / size, (2 * s.h) / size)
    ctx.save()
    ctx.translate(0, 3.3 / size)
    for (let q of plan.halls) fill(ctx, path(q), '#7b8c823f')
    ctx.restore()
    for (let q of plan.halls) fill(ctx, path(q), '#fffdf5', '#a2a89d', 1.4 / size)
    for (let q of plan.areas) fill(ctx, path(q.p), '#f2ecdb')
    for (let r of plan.rooms) {
      const active = r === s.selected?.room,
        live = r === s.player.room
      fill(
        ctx,
        path(r.p),
        active ? '#f6d7d9' : live ? '#9ac8f1' : r.type === 'theatre' ? '#d0dbde' : '#d9d8cc',
        active ? '#c11936' : '#899698',
        (active ? 2.05 : 1.05) / size,
      )
      if (roomDetails(s, r)) drawRoom(ctx, r, s, active)
      for (const [dx, dz, a, w] of r.doors || [r.door]) {
        ctx.save()
        ctx.translate(dx, dz)
        ctx.rotate(-a)
        ctx.fillStyle = '#fffcf5'
        ctx.fillRect(-w, -0.2 - 1 / size, w * 2, 0.4 + 2 / size)
        ctx.restore()
      }
    }
    stairs(ctx, s.level, size)
  }
  function labelsOn(ctx, s) {
    // The compact map has a permanent player marker in the centre. Keep
    // its arrow and the neighbouring labels legible at phone sizes.
    const obscured = (x, y) => s.mini && Math.hypot(x - s.w / 2, y - s.h / 2) < 23
    if (s.level) {
      const p = atlas.indoors[s.level]
      for (const r of p.rooms) {
        const [x, y] = screenPoint(...r.mid, s)
        if (s.mini && (r === s.player.room || obscured(x, y) || s.scale * r.fit[3] < 22)) continue
        if (s.scale * r.fit[3] < 26 && !s.mini && s.selected?.room !== r) continue
        const active = s.selected?.room === r
        if (active && roomDetails(s, r)) continue
        text(
          ctx,
          r.id,
          x,
          y,
          active ? 'white' : '#314043',
          active ? '#d3223c' : '#fffefa88',
          s.mini ? 9.1 : clamp(s.scale * 1.61, 9.6, 13.31),
        )
      }
      if (!s.mini && s.scale > 3.44)
        for (const q of p.areas) {
          const [x, y] = screenPoint(...q.mid, s)
          text(ctx, q.label || q.type.split(',')[0], x, y, '#67644f', '#fffdf2c4', 11)
        }
    } else {
      for (let [t, u, v] of labels) {
        let [x, y] = screenPoint(u, v, s)
        if (obscured(x, y) || x < -10 || x > s.w + 10 || y < 0 || y > s.h || !showCode(t, s.scale))
          continue
        text(
          ctx,
          t,
          x,
          y,
          '#3e5154',
          '#f8f8f0ae',
          s.mini ? 10.2 : clamp(9.12 + s.scale * 2.3, 9.65, 14.3),
        )
      }
      if (!s.mini)
        for (const [t, u, v, , minScale] of features) {
          if (s.scale < minScale) continue
          const [x, y] = screenPoint(u, v, s)
          text(ctx, t, x, y, '#465952', '#ffffff8c', 11.3)
        }
    }
  }
  const paint = (canvas, s) => {
    let ctx = canvas.getContext('2d'),
      a = s.ratio
    ctx.setTransform(a, 0, 0, a, 0, 0)
    ctx.save()
    ctx.translate(s.w * 0.5, s.h * 0.5)
    ctx.scale(s.scale, s.scale)
    ctx.translate(-s.x, -s.z)
    if (s.level) indoor(ctx, s)
    else outdoor(ctx, s)
    const route = s.player?.path
    if (route?.length && (s.player.level ?? null) === (s.level ?? null)) {
      ctx.beginPath()
      for (let q of route) ctx.lineTo(q[0], q[1])
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      ctx.lineWidth = (s.mini ? 4.9 : 6.57) / s.scale
      ctx.strokeStyle = '#fffef7'
      ctx.stroke()
      ctx.strokeStyle = '#ca173e'
      ctx.lineWidth = (s.mini ? 2.66 : 3.8) / s.scale
      ctx.stroke()
    }
    ctx.restore()
    labelsOn(ctx, s)
    if (s.level) drawPassages(ctx, s)
    if (!s.level && !s.mini)
      for (let q of atlas.places) {
        const [x, z] = screenPoint(q.x, q.z, s)
        if (!showPoint(q, s.scale)) continue
        if (s.selected === q) continue
        marker(ctx, x, z, false)
      }
    const p = s.player
    const framed = s.selected?.room && roomDetails(s, s.selected.room)
    if (s.selected && !framed && (!s.level || s.selected.level === s.level))
      marker(ctx, ...screenPoint(s.selected.x, s.selected.z, s), true)
    if ((s.level ?? null) === (p.level ?? null) && p.ready)
      facing(ctx, ...screenPoint(p.x, p.z, s), p.yaw, s.mini)
    ctx.resetTransform()
  }
  function hit(s, x, z) {
    const u = s.x + (x - s.w / 2) / s.scale,
      v = s.z + (z - s.h / 2) / s.scale
    if (s.level) {
      for (const { door, u, v, w, h } of passageLabels(s)) {
        if (Math.abs(x - u) < w / 2 + 2 && Math.abs(z - v) < h / 2 + 2)
          return { kind: 'passage', peer: door.peer }
      }
      return (
        atlas.rooms.find((a) => a.level === s.level && inPolygon(u, v, a.room.p)) ||
        atlas.features.find((a) => a.level === s.level && inPolygon(u, v, a.area.p))
      )
    }
    // Compare visible markers and labels in screen pixels. A nearby
    // marker's touch radius must not swallow the centre of a label.
    let found,
      dist = Infinity
    function pick(item, a, b, label) {
      const dx = Math.abs(u - a) * s.scale,
        dz = Math.abs(v - b) * s.scale,
        d = Math.hypot(dx, dz)
      if (d >= dist || (d > 13.4 && (!label || dz > 9 || dx > label.length * 3.35))) return
      dist = d
      found = item
    }
    for (const [key, a, b] of labels) if (showCode(key, s.scale)) pick(atlas.byCode[key], a, b, key)
    for (const [name, a, b, id, minScale] of features)
      if (s.scale >= minScale) pick(atlas.index.get(id), a, b, name)
    for (const q of atlas.places) if (showPoint(q, s.scale) || s.selected === q) pick(q, q.x, q.z)
    if (found) return found
    const building = atlas.buildingAt(u, v)
    if (building) return building
    return {
      id: 'placed/' + u.toFixed(2) + '/' + v.toFixed(2),
      kind: 'point',
      title: 'Dropped pin',
      subtitle: 'Burnaby Mountain',
      x: clamp(u, -1200, 933),
      z: clamp(v, -415, 735),
      yaw: 0,
    }
  }
  const mini = document.getElementById('radar')
  let previous = {}
  function radar(p, pin, force = false) {
    const span = p.plan ? 32 : p.mode === 'fly' ? Math.max(204, Math.round(p.y * 4)) : 173
    if (
      !force &&
      previous.level === p.level &&
      previous.span === span &&
      previous.pin === pin &&
      Math.abs(p.x - previous.x) + Math.abs(p.z - previous.z) < 0.09 &&
      Math.abs(p.yaw - previous.a) < 0.011
    )
      return
    previous = { x: p.x, z: p.z, a: p.yaw, level: p.level, pin, span }
    const w = mini.clientWidth || 146
    paint(mini, {
      mini: true,
      w,
      h: w,
      ratio: mini.width / w,
      player: p,
      x: p.x,
      z: p.z,
      scale: w / span,
      level: p.level,
      selected: pin,
    })
  }
  return { paint, hit, radar }
}
