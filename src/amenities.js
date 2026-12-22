import { educationHub } from './education.js'
import { atElevator } from './elevators.js'
import { rotundaStudy } from './rotunda.js'
import { foodCourt } from './food-court.js'
import { bookstore } from './bookstore.js'
import { printLab } from './student-spaces.js'
import { diningCommons } from './dining.js'
import { fitness, wellnessHub } from './fitness.js'
import { aquaticCentre } from './aquatics.js'
import { gymFloor, venues } from './gym.js'
import { sharedSpaces, libraryRoom } from './commons.js'
import * as T from 'three'
import { PI, TAU, canvasMap, addMesh, group, box, cyl, pick, rand, sign, beam } from './kit.js'
import { block, inPolygon } from './space.js'
const dark = 0x363d40,
  oak = 0xb9895b,
  white = 0xeae5df
const cache = new Map()
function print(key, x, y, z, w, h, yaw, draw, horizontal = false) {
  if (!cache.has(key)) {
    const map = canvasMap(1024, Math.max(168, Math.round((1024 * h) / w)), draw)
    const m = new T.MeshBasicMaterial({ map })
    m.userData.shared = true
    cache.set(key, m)
  }
  const p = addMesh(new T.PlaneGeometry(w, h), cache.get(key), group('indoors'), false, false)
  p.position.set(x, y, z)
  p.rotation.set(horizontal ? -PI / 2 : 0, yaw, 0, 'YXZ')
}
function bookcase(F, width = 2.4, retail = false) {
  const { part, point } = F
  const h = retail ? 1.37 : 1.87
  part(0, h / 2, 0, width, h, 0.58, oak, 'oak', 0, true)
  part(0, h, 0, width + 0.05, 0.067, 0.638, 0x78503a, 'oak')
  part(0, 0.066, 0, width + 0.04, 0.133, 0.636, dark)
  for (let q of [-1, 1]) {
    const [x, z] = point(0, q * 0.294)
    print(
      'books' + Number(retail) + pick([0, 1, 2, 3]),
      x,
      h / 2 + 0.037,
      z,
      width - 0.089,
      h - 0.15,
      q === 1 ? 0 : PI,
      (ctx, w, t) => {
        ctx.fillStyle = '#443b35'
        ctx.fillRect(0, 0, w, t)
        const rows = retail ? 3 : 5
        for (let j = 0; j < rows; j++) {
          let y = ((j + 1) * t) / rows - 9,
            x = 0
          ctx.fillStyle = '#ae845f'
          ctx.fillRect(0, y, w, 9)
          while (x < w) {
            const k = rand(13, 36),
              height = (t / rows) * rand(0.59, 0.91)
            ctx.fillStyle = pick([
              '#b9bdab',
              '#8f4a39',
              '#3b4848',
              '#314451',
              '#374f48',
              '#688388',
              '#91703c',
              '#946762',
              '#d9c5a5',
              '#26436a',
              '#3e4240',
            ])
            ctx.fillRect(x, y - height, k - 2, height)
            if (k > 19) {
              ctx.fillStyle = '#e2d9bc'
              ctx.fillRect(x + 1, y - 19, k - 4, 13)
              ctx.fillStyle = '#393327'
              ctx.fillRect(x + 4, y - 14, k - 11, 1)
              ctx.fillStyle = '#f6e1b3a4'
              for (let j = 0; j < 4; j++) ctx.fillRect(x + 3, y - height + 10 + j * 4, k - 10, 1.73)
            }
            x += k + rand(0, 2)
          }
        }
      },
    )
  }
}
function table(F, width, study, seats) {
  const { part } = F
  part(0, 0.757, 0, width, 0.064, 1.02, study ? oak : 0xd6b17d, 'oak', 0, true)
  for (let q of [-1, 1]) {
    part(q * (width * 0.5 - 0.12), 0.374, 0, 0.076, 0.74, 0.81, 0x3f4546, 'inside', 0, true)
    for (let i = -1; i <= 1; i++) {
      const x = i * width * 0.297,
        z = q * 0.813
      const [px, pz] = F.point(x, z)
      seats.push({ x: px, y: 1.177, z: pz, angle: q === 1 ? 0 : PI, desk: true, public: true })
      part(x, 0.439, z, 0.45, 0.076, 0.46, study ? 0x516769 : 0x545656, 'fabric')
      part(x, 0.717, z + q * 0.208, 0.45, 0.52, 0.075, study ? 0x536769 : 0x67433a, 'fabric', 0, true)
      for (let d of [-1, 1]) part(x + 0.192 * d, 0.21, z, 0.034, 0.414, 0.37, dark)
    }
  }
  if (study) {
    part(0, 1.04, 0, width - 0.054, 0.49, 0.08, 0xc6c3ac)
    part(0, 1.315, 0, width, 0.088, 0.195, 0x5a6661)
    part(0, 1.267, 0, width - 0.073, 0.04, 0.191, 0xffe7a7, 'lit')
    part(0.44, 0.803, 0.32, 0.31, 0.03, 0.228, 0x8d2631)
    part(0.443, 0.824, 0.31, 0.295, 0.02, 0.206, white)
  }
}
function library(q, zone, coordinates, seats) {
  const shelf = q.type === 'Library Stacks'
  const dining = q.type === 'Dining'
  const width = shelf ? 2.48 : 2.63,
    dx = width + 0.365,
    dz = shelf ? 2.12 : 3.54
  const points = q.p[0],
    xs = points.map((a) => a[0]),
    zs = points.map((a) => a[1])
  const minX = Math.min(...xs),
    maxX = Math.max(...xs),
    minZ = Math.min(...zs),
    maxZ = Math.max(...zs)
  // Preserve cross aisles, the door swing and space at the end of each row.
  let count = 0
  for (let i = 0, x = minX + dx * 0.69; x < maxX - 1.35; i++, x += dx) {
    if (shelf && i % 4 === 3) continue
    for (let j = 0, z = minZ + dz * 0.68; z < maxZ - 0.63; j++, z += dz) {
      if ((shelf && j % 6 === 5) || Math.hypot(x - q.mid[0], z - q.mid[1]) < 1.61) continue
      if (zone.rooms.some((r) => Math.hypot(x - r.door[0], z - r.door[1]) < 2.36)) continue
      const margin = shelf ? 0.68 : 1.269
      if (
        ![-1, 0, 1].every((u) =>
          [-1, 0, 1].every((v) => inPolygon(x + u * (width * 0.5 + 0.2), z + v * margin, q.p)),
        )
      )
        continue
      // Give the chairs at the ends of these rooms a clear aisle behind
      // them where the perimeter wall steps into the seating area.
      let row = z
      if (zone.key === 'AQ-03' && q.id === '3169' && z < 8) row += 0.55
      if (zone.key === 'MBC-04' && q.id === '4900' && z > 34 && x > -184) row += 0.55
      if (zone.key === 'SSB-04' && z > 197) row -= 0.29
      const F = coordinates(x, row, 0)
      if (shelf && atElevator(zone.key, x, z, 0, width)) continue
      if (shelf) bookcase(F, width)
      else table(F, width, !dining, seats)
      count++
    }
  }
  if (!count && q.r > 1.75) table(coordinates(...q.mid, 0), 2.33, !dining, seats)
}
function gallery(q, coordinates) {
  const [x, z, w, d] = q.box
  for (let side of [-1, 1]) {
    let a = side === -1 ? 0 : PI
    const F = coordinates(x, z + side * d * 0.35, a),
      { part, point } = F
    const span = Math.min(7.8, w * 0.68)
    part(0, 1.56, 0, span, 3.12, 0.31, white, 'plaster', 0, true)
    for (let i = 0; i < 3; i++) {
      const u = ((i - 1) * span) / 3,
        b = span * 0.24
      part(u, 1.63, 0.175, b + 0.08, 1.4, 0.092, 0x3b342f)
      const [a1, b1] = point(u, 0.23)
      print('gallery' + side + '_' + i, a1, 1.63, b1, b, 1.3, a, (ctx, w, h) => {
        const colors = pick([
          ['#d9ccba', '#608379', '#273a41', '#b16846'],
          ['#decda9', '#d69d38', '#903b28', '#363e36'],
          ['#9cb9c2', '#e1d7c4', '#444659', '#983b2b'],
        ])
        ctx.fillStyle = colors[0]
        ctx.fillRect(0, 0, w, h)
        for (let j = 1; j < 11; j++) {
          ctx.fillStyle = colors[j % 4]
          ctx.beginPath()
          ctx.arc(rand(-0.1, 1.1) * w, rand(-0.1, 1.1) * h, rand(0.09, 0.38) * w, 0, TAU)
          ctx.fill()
        }
      })
      part(u + 0.23, 0.73, 0.169, 0.23, 0.106, 0.026, 0xe4e2dd)
    }
  }
}
import { communityZone } from './math-west.js'
export function amenities(zone, coordinates, seats) {
  if (zone.key === 'DC-200' || zone.key === 'DC-3000') return diningCommons(zone, coordinates, seats)
  if (zone.key === 'TC-03') return rotundaStudy(coordinates, seats)
  sharedSpaces(zone, coordinates, seats, bookcase)
  if (zone.key === 'LIB-03' || zone.key === 'SUB-3000') return
  for (let q of zone.areas || []) {
    if (zone.code === 'LIB' && libraryRoom(q, coordinates, seats, bookcase)) continue
    if (q.label === 'Math West') {
      communityZone(q, coordinates, seats)
      continue
    }
    if (q.label === 'MBC Food Court') {
      foodCourt(q, coordinates, seats)
      continue
    }
    if (zone.code === 'MBC' && bookstore(zone, q, coordinates, bookcase)) continue
    if (zone.code === 'EDB' && ['8620', '8515'].includes(q.id)) {
      educationHub(q, coordinates, seats)
      continue
    }
    if (q.label === 'AQ 3148') {
      printLab(coordinates, seats)
      continue
    }
    if (!q.box) continue
    if (q.tanks) {
      aquaticCentre(q, coordinates)
      continue
    }
    if (venues[q.label]) {
      gymFloor(q.label, coordinates)
      continue
    }
    if (q.label === 'West Gym balcony') {
      gymFloor('West Gym', coordinates, -4.49, true)
      continue
    }
    if (q.label === 'Wellness Education Hub') {
      wellnessHub(q, coordinates, seats)
      continue
    }
    if (q.type === 'Gymnasium' && zone.code === 'LDC') {
      fitness(q, coordinates)
      continue
    }
    if (
      q.type.includes('Library') ||
      q.type === 'Public Study Area' ||
      q.type === 'Bookstore' ||
      q.type === 'Dining'
    )
      library(q, zone, coordinates, seats)
    else if (q.type.startsWith('Gallery')) gallery(q, coordinates)
    else if (q.type === 'Public Seating') {
      const [x, z, w, d] = q.box,
        { part } = coordinates(x, z, d > w ? PI / 2 : 0)
      for (let j = 0; j < Math.min(8, Math.floor(Math.min(w, d) / 0.92)); j++) {
        part(
          0,
          0.18 + 0.13 * j,
          j * 0.61 - Math.min(w, d) / 4,
          Math.max(w, d) * 0.84,
          0.33 + j * 0.24,
          0.61,
          0x9a2730,
          'fabric',
          0,
          true,
        )
      }
    }
  }
}
