import { inPolygon } from './space.js'
import * as T from 'three'
import { PI, TAU, addMesh, group, canvasMap } from './kit.js'

const stock = new Map()
export function art(F, yaw, x, y, z, w, h, size, draw, key, side = 1) {
  let m = key && stock.get(key)
  if (!m) {
    m = new T.MeshBasicMaterial({ map: canvasMap(size, Math.max(64, Math.round((size * h) / w)), draw) })
    if (key) {
      m.userData.shared = true
      stock.set(key, m)
    } else m.userData.ownsMap = true
  }
  const p = addMesh(new T.PlaneGeometry(w, h), m, group('indoors'), false, false)
  const [a, b] = F.point(x, z)
  p.rotation.y = yaw + (side === 1 ? 0 : PI)
  p.position.set(a, y, b)
  return p
}
function write(ctx, s, x, y, pt, c, bold = true, max = 960, font = 'Arial') {
  ctx.fillStyle = c
  ctx.font = (bold ? 'bold ' : '') + pt + 'px ' + font
  ctx.fillText(s, x, y, max)
}
function rect(ctx, x, y, w, h, c) {
  ctx.fillStyle = c
  ctx.fillRect(x, y, w, h)
}
function dot(ctx, x, y, r, c) {
  ctx.fillStyle = c
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
}
const campaigns = [
  ['Trail', 'walks', '#24483f', '#f0bd5d', 'Discover Burnaby Mountain', 'Meet at the reflecting pond'],
  ['OPEN', 'MIC', '#a91e29', '#f6cd9c', 'Campus coffeehouse', 'Music • poetry • spoken word'],
  ['Clubs', 'days', '#e4b951', '#19292a', 'Find your community', 'Convocation Mall'],
  ['Film', 'club', '#151d30', '#ef9174', 'An evening of short films', 'Screenings on the mountain'],
  ['Studio', 'hours', '#3c3964', '#fae0b3', 'A drop-in drawing session', 'Bring a sketchbook'],
  ['Study', 'circle', '#32768a', '#f0dda6', 'A free peer learning group', 'W.A.C. Bennett Library'],
]
function poster(ctx, i, x, y, w, h, angle) {
  let [a, b, bg, fg, c, d] = campaigns[i % campaigns.length]
  ctx.save()
  ctx.translate(x + w / 2, y + h / 2)
  ctx.rotate(angle)
  ctx.scale(w / 218, h / 309)
  ctx.translate(-109, -154.5)
  ctx.shadowColor = '#2820199c'
  ctx.shadowOffsetY = 4
  ctx.shadowBlur = 6
  rect(ctx, 0, 0, 218, 309, bg)
  ctx.shadowColor = 'transparent'
  ctx.save()
  ctx.rect(0, 0, 218, 309)
  ctx.clip()
  write(ctx, a, 12, 57, 52, fg, true, 192)
  write(ctx, b, 12, 102, 50, fg, true, 192)
  if (i % 3 === 0) {
    dot(ctx, 154, 156, 29, fg)
    for (let j = 0; j < 2; j++) {
      ctx.beginPath()
      ctx.moveTo(-5, 246)
      ctx.lineTo(-3, 204 - j * 7)
      for (let k = 0; k <= 7; k++) ctx.lineTo(34 * k, 161 + Math.cos(k * 1.93 + j * 3) * 38 + j * 31)
      ctx.lineTo(230, 235)
      ctx.lineTo(230, 247)
      ctx.closePath()
      ctx.fillStyle = j ? '#578081' : '#c9c8b8'
      ctx.fill()
    }
  } else if (i % 3 === 1) {
    for (let k = 0; k < 16; k++) {
      const r = 30 + Math.sin(k * 0.84 + 4) * 27
      rect(ctx, 12 + k * 12.3, 179 - r, 7, r * 2, fg)
    }
  } else {
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 6; k++) {
        const u = 27 + k * 32,
          v = 132 + j * 31
        dot(ctx, u, v, 14.8, (k + j) % 2 === 0 ? fg : '#c4574d')
        if ((k + j) % 3 === 0) dot(ctx, u + 4, v - 2, 8, bg)
      }
  }
  write(ctx, c, 12, 270, 12, fg, true, 194)
  write(ctx, d, 12, 286, 10.5, fg, false, 194)
  dot(ctx, 109, 6, 3.4, '#f9eada')
  ctx.restore()
  ctx.restore()
}
export function bulletin(F, yaw, k) {
  const { part } = F
  const width = 2.21,
    height = 1.15
  part(0, 1.563, 0.099, width + 0.116, height + 0.116, 0.109, 0x61432e, 'veneer')
  part(0, 1.563, 0.157, width + 0.038, height + 0.038, 0.028, 0x353333)
  art(
    F,
    yaw,
    0,
    1.563,
    0.175,
    width,
    height,
    896,
    (ctx, w, h) => {
      rect(ctx, 0, 0, w, h, k % 2 ? '#97684c' : '#716453')
      for (let i = 0; i < 3700; i++) {
        let a = (i * 1517.33) % w,
          b = (i * 699.52) % h
        rect(ctx, a, b, 1.5, 1.2, i % 2 ? '#584334' : '#c09870')
      }
      for (let i = 0; i < 6; i++) {
        const x = [23, 244, 424, 631, 266, 460][i],
          y = [42, 15, 69, 33, 232, 295][i],
          g = [209, 158, 189, 221, 164, 152][i]
        if (i !== 5) poster(ctx, (i + 2 * k) % 6, x, y, g, g * 1.39, ((i % 3) - 1) * 0.046)
        else {
          rect(ctx, x, y, g, g * 0.804, '#d7d3bd')
          write(ctx, 'ON CAMPUS', x + 11, y + 25, 14, '#20262a')
          for (let j = 0; j < 7; j++)
            rect(ctx, x + 11, y + 39 + j * 8, g - 28 - (j % 4) * 5, 3, '#9f9994')
          dot(ctx, x + g / 2, y + 5, 3, '#e34b41')
        }
      }
      for (let q = 0; q < 3; q++) {
        rect(ctx, 22 + q * 70, 367, 65, 74, '#d5c791')
        rect(ctx, 32 + q * 70, 385, 42, 5, '#544c42')
        for (let j = 0; j < 4; j++) rect(ctx, 32 + q * 70, 399 + j * 5, 35, 2, '#ab9c77')
      }
    },
    'board' + k,
  )
  part(0, 2.248, 0.146, width + 0.118, 0.046, 0.167, 0x4f463b)
  part(0, 2.226, 0.205, width - 0.079, 0.016, 0.036, 0xffe3b2, 'lit')
}
export function floorPlate(F, yaw, plan, code) {
  const { part } = F
  const [x, z] = F.point(0, 0.156)
  part(0, 1.544, 0.1, 1.83, 1.37, 0.075, 0x434446)
  art(F, yaw, 0, 1.544, 0.14, 1.78, 1.323, 880, (ctx, w, h) => {
    rect(ctx, 0, 0, w, h, '#ebe9e2')
    rect(ctx, 0, 0, w, 105, '#24292f')
    rect(ctx, 0, 0, 128, 105, '#ac1830')
    write(ctx, code, 13, 73, 61, '#fff8ed', true, 104)
    write(ctx, plan.name, 157, 48, 33, '#f3f5f0', true, w - 169)
    write(ctx, plan.level, 157, 80, 22, '#d9d9ce', false)
    const pts = [...plan.halls.map((p) => p[0]), ...plan.rooms.map((r) => r.p[0])].flat()
    const X = pts.map((p) => p[0]),
      Z = pts.map((p) => p[1])
    const x0 = Math.min(...X),
      x1 = Math.max(...X),
      z0 = Math.min(...Z),
      z1 = Math.max(...Z)
    const k = Math.min((w - 96) / (x1 - x0), (h - 227) / (z1 - z0))
    const cx = (x0 + x1) * 0.5,
      cz = (z0 + z1) * 0.5
    const pt = (x, z) => [w * 0.5 + (x - cx) * k, h * 0.5 + 19 + (z - cz) * k]
    const poly = (p, c) => {
      ctx.beginPath()
      for (let r of p) {
        ctx.moveTo(...pt(...r[0]))
        r.slice(1).forEach((q) => ctx.lineTo(...pt(...q)))
        ctx.closePath()
      }
      ctx.lineWidth = 1.55
      ctx.strokeStyle = '#9a9fa1'
      ctx.fillStyle = c
      ctx.fill('evenodd')
      ctx.stroke()
    }
    for (let p of plan.halls) poly(p, '#fdfffe')
    for (let a of plan.areas) poly(a.p, '#bbd4ca')
    for (let r of plan.rooms) {
      poly(r.p, r.type === 'theatre' ? '#d9b976' : '#a9c0cd')
      const [u, v] = pt(...r.mid)
      if (k > 4.05 || r.type === 'theatre') {
        ctx.textAlign = 'center'
        write(ctx, r.id, u, v + 3, 10.8, '#343232', true, k * 5)
        ctx.textAlign = 'left'
      }
    }
    dot(ctx, ...pt(x, z), 11, '#ffffff')
    dot(ctx, ...pt(x, z), 7, '#d8193a')
    rect(ctx, 0, h - 65, w, 65, '#d6d5ce')
    dot(ctx, 43, h - 32, 9, '#d31b3b')
    write(ctx, 'You are here', 68, h - 24, 22, '#282b30')
    write(ctx, 'Burnaby Mountain', w - 243, h - 24, 21, '#343739', false)
  })
}
export function campusBanner(F, yaw, code, plan, colour) {
  F.part(0, 1.75, 0.096, 1.12, 2.246, 0.042, 0x343535)
  art(F, yaw, 0, 1.75, 0.122, 1.09, 2.22, 368, (ctx, w, h) => {
    rect(ctx, 0, 0, w, h, colour)
    for (let j = 0; j < 26; j++) {
      ctx.strokeStyle = '#ffffff40'
      ctx.lineWidth = 1.46
      ctx.beginPath()
      for (let i = 0; i < w + 13; i += 8)
        ctx.lineTo(i, 405 + 65 * Math.cos(i * 0.019 + j * 0.073) + j * 6.7)
      ctx.stroke()
    }
    write(ctx, 'SFU', 22, 82, 63, '#fff', true)
    write(ctx, code, 20, 255, 114, '#fff', true, w - 45)
    const words = plan.name.split(' ')
    let text = '',
      row = 0
    for (let word of words) {
      if ((text + ' ' + word).length >= 20) {
        write(ctx, text, 25, 297 + row * 33, 28, '#fff', true, w - 50)
        row++
        text = ''
      }
      text += (text ? ' ' : '') + word
    }
    if (text) write(ctx, text, 25, 297 + row * 33, 28, '#fff', true, w - 50)
    write(ctx, plan.level, 24, h - 44, 29, '#fff', true, w - 48)
  })
}

function arrow(ctx, x, y, angle) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate((angle * PI) / 2)
  ctx.strokeStyle = '#f5f4eb'
  ctx.lineWidth = 6
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 18)
  ctx.lineTo(0, -17)
  ctx.moveTo(-16, -1)
  ctx.lineTo(0, -17)
  ctx.lineTo(16, -1)
  ctx.stroke()
  ctx.restore()
}
// The open SUB stair and named spaces such as gyms have their own signs.
// Keep the corridor clearances here in sync with the placement search.
export function directorySite(plan, x, z) {
  if (plan.section && x > -106 && z > 66) return false
  return !plan.areas.some((q) => q.label && inPolygon(x, z, q.p))
}

export function wayfinding(plan, coordinates, high) {
  for (const [x, z, axis, width, front, back] of plan.directions || []) {
    if (!directorySite(plan, x, z)) continue
    const yaw = (axis * PI) / 2
    const F = coordinates(x, z, yaw),
      { part } = F
    const h = Math.min(0.553, width * 0.352),
      // Keep a line of sight under the red strip to the next stair sign.
      mid = 2.46 + h * 0.5
    for (let s of [-1, 1]) {
      const top = mid + h * 0.5
      part(s * width * 0.368, (high + top) * 0.5, 0, 0.018, high - top, 0.018, 0x373738)
      const list = s === 1 ? front : back
      const sign = art(
        F,
        yaw,
        0,
        mid,
        0.061 * s,
        width,
        h,
        598,
        (ctx, w, h) => {
          rect(ctx, 0, 0, w, h, '#25292d')
          if (!list.length) {
            write(ctx, plan.code, 26, h * 0.62, h * 0.46, '#fbf7e9', true, w * 0.294)
            write(ctx, plan.name, w * 0.394, h * 0.455, 31, '#fbf7ea', true, w * 0.55)
            write(ctx, plan.level, w * 0.394, h * 0.712, 24, '#cecfc7', false, w * 0.55)
            return
          }
          let spacing = Math.min(h * 0.473, h / list.length)
          for (let i = 0; i < list.length; i++) {
            const y = h * 0.5 + spacing * (i - (list.length - 1) * 0.5)
            const [text, dir, meters] = list[i]
            arrow(ctx, 43, y, dir)
            write(ctx, text, 88, y + 13, Math.min(40, spacing * 0.694), '#fffbee', true, w - 212)
            ctx.textAlign = 'right'
            write(ctx, meters + ' m', w - 28, y + 9, 27, '#d0d3d2', false, 87)
            ctx.textAlign = 'left'
          }
        },
        null,
        s,
      )
      sign.name = 'Corridor directory'
    }
    part(0, mid, 0, width + 0.036, h + 0.036, 0.116, 0x202427)
    part(0, mid - h * 0.5 - 0.031, 0, width + 0.025, 0.044, 0.126, 0xbf1135)
  }
}
