// AQ 4000 drop-in rooms. The outlines and room IDs follow Facilities.
// Furniture positions interpret the Mathematics faculty's description.
import { MeshBasicMaterial, PlaneGeometry } from 'three'
import { PI, canvasMap, addMesh, group } from './kit.js'
import { cart, wheelChair } from './education.js'
import { devices } from './classrooms.js'
import { writingSurface } from './boards.js'
import { southCeiling, strip } from './quad-rooms.js'

const aluminum = 0xadaea7,
  enamel = 0xf3f1e9,
  maple = 0xbf9464,
  offWhite = 0xebe9df
const books = [0x30415a, 0x862d3b, 0xe4d8b3, 0x436655, 0xd5a050, 0x405372, 0xa9b8bd, 0x323834, 0x9c5631]
const furniture = {
  4110: {
    columns: [15.706, 18.78, 21.851],
    rows: [67.275, 70.438],
    tutor: [12.456, 67.763, 3.027],
    help: [13.682, 67.895, -PI / 2],
    shelf: [12.534, 70.608, PI / 2],
    wall: [24.613, 68.912, -PI / 2, 5.644],
    marker: 0x3c596a,
    example: ['f(x) = x³ − 3x', 'f′(x) = 3x² − 3', 'f′(x) = 0   ⇒   x = ±1'],
  },
  4135: {
    columns: [-2.594, 0.238, 3.183],
    rows: [56.601, 59.694],
    tutor: [-5.845, 59.535, 2.655],
    help: [-4.693, 59.509, -PI / 2],
    shelf: [-4.874, 55.943, PI / 2],
    wall: [6.165, 59.516, -PI / 2, 2.907],
    marker: 0x633f46,
    example: ['P′(t) = k P(t)', 'P(t) = P₀ eᵏᵗ', 'T = ln(2) / k     (k > 0)'],
  },
  4145: {
    columns: [-13.892, -11.181, -8.458],
    rows: [56.623, 59.717],
    tutor: [-15.649, 58.389, 1.393],
    help: [-16.668, 56.115, PI],
    shelf: [-15.589, 59.906, PI / 2],
    wall: [-6.053, 59.51, -PI / 2, 2.897],
    marker: 0x364b46,
    example: ['A v = λ v       (v ≠ 0)', '(A − λI) v = 0', 'det(A − λI) = 0'],
  },
}
export const workshopCourses = {
  4110: ['MATH 150', 'MATH 151', 'MATH 152', 'MATH 251'],
  4135: ['MATH 154', 'MATH 155', 'MATH 157', 'MATH 158'],
  4145: ['MACM 201', 'MATH 100', 'MATH 232', 'MATH 240'],
}

function papers(F, x, z) {
  for (let j = 0; j < 4; j++)
    F.part(
      x,
      0.769 + 0.018 * j,
      z,
      0.215,
      0.018,
      0.283,
      j === 2 ? 0xdcd7c3 : 0xf6f4ed,
      'inside',
      0.032 * j,
    )
  F.part(x + 0.015, 0.838, z, 0.167, 0.004, 0.009, 0x355361, 'inside', 0.341)
}

function referenceShelf({ part, label }) {
  part(0, 0.656, 0.151, 1.374, 1.312, 0.302, 0x855f45, 'oak', 0, true)
  for (const side of [-1, 1]) part(side * 0.689, 0.652, 0.197, 0.038, 1.307, 0.39, maple, 'oak')
  for (let j = 0; j <= 4; j++) {
    const y = 0.05 + j * 0.303
    part(0, y, 0.191, 1.381, 0.038, 0.389, maple, 'oak')
    if (j === 4) break
    for (let i = 0; i < 20 - j * 2; i++) {
      const u = i * 0.057 - 0.614,
        h = 0.194 + 0.011 * ((i * 5 + j) % 7)
      part(u, y + h * 0.5 + 0.019, 0.337, 0.052, h, 0.071, books[(i + j * 3) % books.length])
      part(u, y + 0.08, 0.377, 0.048, 0.032, 0.01, 0xe9e8d9)
    }
  }
  label('Reference', 0, 1.458, 0.039, 0.846, 0.153, '#2c4043', '#ffffff')
}

// A worked example on a separate board leaves the room's main surface free.
function tutorBoard(r, at, [x, z, w]) {
  const F = at(x, z, PI / 2),
    h = 1.046
  strip(F, 0, 0.119, w, h, enamel, aluminum, true, 1)
  const map = canvasMap(900, 400, (ctx, a, b) => {
    ctx.scale(a / 900, b / 400)
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.font = 'italic 32px Georgia, serif'
    const blue = '#194778',
      grey = '#2a3846',
      red = '#a43835'
    function line(c, ...points) {
      ctx.beginPath()
      ctx.strokeStyle = c
      for (const [u, v] of points) ctx.lineTo(u, v)
      ctx.stroke()
    }
    function note(c, t, x, y) {
      ctx.fillStyle = c
      ctx.fillText(t, x, y)
    }
    function dot(u, v) {
      ctx.fillStyle = red
      ctx.beginPath()
      ctx.arc(u, v, 7, 0, 2 * PI)
      ctx.fill()
    }
    const steps = Array.from({ length: 121 }, (_, i) => i / 120)
    if (r.id === '4110') {
      line(grey, [65, 199], [529, 199])
      line(grey, [298, 35], [298, 365])
      line(
        blue,
        ...steps.map((t) => {
          const u = (t - 0.5) * 4.04
          return [298 + 98 * u, 199 - 63 * (u * u * u - 3 * u)]
        }),
      )
      for (const s of [-1, 1]) {
        const x = 298 + 98 * s,
          y = 199 + 126 * s
        dot(x, y)
        line(red, [x - 56, y], [x + 56, y])
      }
      note(blue, 'y = x³ − 3x', 583, 107)
      note(red, 'max   (−1,  2)', 583, 202)
      note(red, 'min    ( 1, −2)', 583, 278)
    } else if (r.id === '4135') {
      line(grey, [85, 49], [85, 351], [547, 351])
      line(blue, ...steps.map((t) => [85 + t * 423, 351 - 66 * 2 ** (t * 2)]))
      for (let j = 0; j <= 2; j++) {
        const x = 85 + 211.5 * j,
          y = 351 - 66 * 2 ** j
        ctx.setLineDash([7, 9])
        line(red, [85, y], [x, y], [x, 351])
        ctx.setLineDash([])
        dot(x, y)
        note(grey, ['0', 'T', '2T'][j], x - 8, 387)
      }
      note(blue, 'P(0) = P₀', 590, 105)
      note(red, 'P(T) = 2P₀', 590, 202)
      note(red, 'P(2T) = 4P₀', 590, 286)
    } else {
      line(grey, [40, 200], [395, 200])
      line(grey, [218, 38], [218, 362])
      line(blue, [94, 324], [342, 76])
      line(red, [94, 76], [342, 324])
      note(blue, 'λ = 3', 366, 96)
      note(red, 'λ = 1', 366, 326)
      note(grey, 'A =', 507, 205)
      line(grey, [626, 125], [605, 125], [605, 272], [626, 272])
      line(grey, [772, 125], [793, 125], [793, 272], [772, 272])
      note(grey, '2        1', 644, 176)
      note(grey, '1        2', 644, 247)
    }
  })
  const mat = new MeshBasicMaterial({ map, transparent: true, alphaTest: 0.05, depthWrite: false })
  mat.userData.ownsMap = true
  const panel = addMesh(new PlaneGeometry(w - 0.074, h - 0.062), mat, group('indoors'), false, false)
  const [u, v] = F.point(0, 0.192)
  panel.rotation.y = PI / 2
  panel.position.set(u, 1.594, v)
}

function assistants(r, definition, at, seats) {
  const F = at(...definition.help)
  for (const side of [-1, 1]) {
    const u = 0.657 * side
    cart(F, u, 0, 1.278, 0.723, maple)
    wheelChair(F, u, 0.646, 0x3a3f3f, r, seats, definition.help[2])
    if (side === 1) devices(F, u, -0.117, 0.759)
    else papers(F, u + 0.289, 0.018)
    F.part(u, 0.586, -0.317, 1.115, 0.229, 0.047, 0x777a75)
    F.label('TA', u, 0.587, -0.348, 0.289, 0.139, '#244952', '#ffffff', PI)
  }
}

function groupTable(r, at, seats, x, z, index, shade) {
  const F = at(x, z, PI / 2)
  cart(F, 0, 0, 2.095, 0.887, 0xdac8a9)
  for (const side of [-1, 1]) {
    const yaw = (side * PI) / 2,
      G = at(x, z, yaw)
    for (let i = -1; i <= 1; i++) wheelChair(G, i * 0.689, 0.656, shade, r, seats, yaw)
    if (side === 1 && index % 2 === 0) papers(G, -0.745, 0.02)
    if (side === -1 && index % 3 !== 0) devices(G, 0.632, 0.222, 0.759, 'book')
  }
}

// Four shallow, labelled assignment slots on the corridor side.
export function workshopSlots(r, at) {
  const [x, z, a] = r.door
  const g = at(x - 2.309, z, a)
  g.part(0, 1.109, 0.15, 1.751, 0.728, 0.149, 0x525954, 'inside', 0, true)
  g.label(r.feature, 0, 1.632, 0.146, 1.692, 0.217, '#7f1e2f', '#fff')
  workshopCourses[r.id].forEach((text, i) => {
    const u = (i - 1.5) * 0.429
    g.part(u, 1.092, 0.224, 0.402, 0.658, 0.042, 0xadb1ae)
    g.part(u, 1.324, 0.251, 0.341, 0.052, 0.029, 0x293030)
    g.label(text, u, 1.185, 0.259, 0.33, 0.079, '#f2ede4', '#252a2a')
    g.part(u + 0.123, 0.928, 0.265, 0.048, 0.058, 0.042, 0x4c5050)
  })
}

export function mathWorkshop(r, F, at, seats) {
  const m = furniture[r.id]
  southCeiling(r, F, r.ceiling, at)
  const length = r.fit[3]
  strip(F, 0, 0.119, length, 1.23, enamel, aluminum, true, 3)
  writingSurface(r, F, length - 0.048, 1.182, 1.594, 0.193, true)
  const [x, z, a, w] = m.wall,
    S = at(x, z, a)
  strip(S, 0, 0.119, w, 1.227, enamel, aluminum, true, w > 4 ? 2 : 1)
  for (const [i, line] of m.example.entries())
    S.label(
      line,
      Math.min(0, -w / 2 + 1.46),
      1.907 - 0.278 * i,
      0.192,
      1.966,
      0.191,
      null,
      i === 2 ? '#a7353b' : '#244773',
    )
  tutorBoard(r, at, m.tutor)
  referenceShelf(at(...m.shelf))
  assistants(r, m, at, seats)
  let i = 0
  for (const z of m.rows) for (const x of m.columns) groupTable(r, at, seats, x, z, i++, m.marker)
}
