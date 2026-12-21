import { bennett } from './bennett.js'
import { halpern } from './halpern.js'
import { studentUnionExterior } from './union-exterior.js'
import { westStair } from './aq-west.js'
import { mallCourt } from './mall-court.js'
import { mallBalcony } from './mall-balcony.js'
import { canopy, colonnades, waveCourt } from './convocation.js'
import { fixture } from './lamps.js'
import * as T from 'three'
import {
  scene,
  group,
  box,
  slab,
  wall,
  stair,
  sign,
  PI,
  TAU,
  cyl,
  beam,
  lightStone,
  stone,
  metal,
  glass,
  tint,
  random,
  pick,
  spot,
  layer,
  addMesh,
  canvasMap,
} from './kit.js'
import { block, floor, terrain } from './space.js'
import { flowers, bench, bin, lamp, deciduous } from './garden.js'
const grey = 0xafa697,
  pale = 0xd5cdbc,
  dark = 0x65594f,
  red = 0xb51232
export const entrances = [],
  flags = []
// A plaque above the frame would be behind the beam or awning here.
// Use the glazed transom above the moving door leaves for these signs.
const transomSigns = new Set([
  'AQ-02',
  'AQ-03',
  'AQ-04',
  'BLU-200',
  'DAC-100',
  'DC-3000',
  'EDB-03',
  'LDC-03',
  'MBC-02',
  'RCB-06',
  'RCB-07',
  'RCB-09',
  'SCB-03',
  'SCC-03',
  'SECB-100',
  'SH-01',
  'SH-02',
  'SWH-100',
  'TASC1-7000',
  'TASC2-6000',
  'WMC-03',
])
export function entry(level, title, x, y, z, yaw = 0, count = 2) {
  const cw = Math.cos(yaw),
    sw = Math.sin(yaw)
  function part(u, h, v, w, d, t, col, m = 'plain') {
    box(x + cw * u + sw * v, y + h, z + cw * v - sw * u, w, t, d, col, m, yaw)
  }
  const leaves = count === 'single' ? 1 : count * 2
  const W = leaves * 0.965
  const covered = transomSigns.has(level)
  fixture(x + sw * 1.31, y + 3.19, z + cw * 1.31, W, 0.82, false)
  part(0, 1.55, 0, W + 0.46, 0.185, 3.1, metal)
  for (let i = 0; i < leaves; i++) {
    let u = (i + 0.5) * 0.965 - W / 2
    part(u, 1.17, 0.124, 0.87, 0.055, 2.27, glass, 'doorGlass')
    if (!covered) part(u, 2.69, 0.124, 0.87, 0.055, 0.49, glass, 'doorGlass')
    part(u + (i % 2 === 0 ? 0.327 : -0.327), 1.045, 0.226, 0.03, 0.065, 0.58, 0xf7ead4)
    part(u, 0.125, 0.16, 0.925, 0.095, 0.2, 0xb5afa6)
    part(u, 1.13, 0.201, 0.87, 0.056, 0.057, 0x9e9b8e)
  }
  for (let j = 0; j <= leaves; j++)
    part(j * 0.965 - W / 2, 1.177, 0.183, 0.086, 0.079, 2.364, 0x404142)
  part(0, 2.312, 0.178, W + 0.137, 0.108, 0.093, 0x414247)
  const belowBalcony = level === 'DFA-03' || level === 'MBC-03'
  const height = belowBalcony ? 1.875 : covered ? 2.617 : 3.28
  if (belowBalcony) {
    // Visible from across the plaza and, separately, from under the balcony.
    sign(title, x, -2.548, 12.282, W + 0.24, 0.5, yaw, '#272729', '#f9f3e9')
    part(0, height, 0.243, W + 0.12, 0.051, 0.341, 0x302f2e)
  } else part(0, height, 0, W + 0.44, 0.34, 0.55, 0x302f2e)
  const depth = belowBalcony ? 0.273 : 0.183
  if (level !== 'LIB-03')
    sign(
      title,
      x + sw * depth,
      y + height,
      z + cw * depth,
      belowBalcony ? W : W + 0.24,
      belowBalcony ? 0.339 : covered ? 0.45 : 0.56,
      yaw,
      '#272729',
      '#f9f3e9',
    )
  const badgeWidth = level === 'TASC2-6000' || level?.startsWith('SH-') ? 0.31 : 0.58
  const badge = W / 2 + 0.16 + badgeWidth / 2
  wall(x + cw * badge, y + 1.67, z - sw * badge, badgeWidth, badgeWidth * 1.1, 0.19, red, 'plain', yaw)
  sign(
    'SFU',
    x + cw * badge + sw * 0.113,
    y + 1.67,
    z - sw * badge + cw * 0.113,
    badgeWidth,
    badgeWidth * 0.88,
    yaw,
    '#bc0b2f',
  )
  block(x, y + 1.65, z, W + 0.36, 3.3, 0.25, yaw)
  if (!level) return
  const door = { x: x + sw * 1.48, y, z: z + cw * 1.48, yaw, title, level, width: W }
  entrances.push(door)
  return door
}
export function flag(x, y, z, height = 6.1, yaw = 0, country = 'SFU') {
  cyl(x, y + height / 2, z, 0.036, 0.064, height, 0x575a5a)
  cyl(x, y + height, z, 0.063, 0.052, 0.14, 0xb9af90)
  const g = new T.PlaneGeometry(1.72, 1.08, 10, 2)
  g.translate(0.86, 0, 0)
  const m = addMesh(
    g,
    new T.MeshLambertMaterial({ map: country === 'Canada' ? canada : flagMap, side: T.DoubleSide }),
    group('out'),
  )
  m.position.set(x, y + height - 0.69, z)
  m.rotation.y = yaw
  flags.push(m)
}
const flagMap = canvasMap(300, 180, (ctx) => {
  ctx.fillStyle = '#c00626'
  ctx.fillRect(0, 0, 300, 180)
  ctx.font = 'bold 87px Arial'
  ctx.fillStyle = 'white'
  ctx.fillText('SFU', 66, 120)
})
export const canada = canvasMap(360, 180, (c) => {
  c.fillStyle = '#fff'
  c.fillRect(0, 0, 360, 180)
  c.fillStyle = '#d60926'
  c.fillRect(0, 0, 90, 180)
  c.fillRect(270, 0, 90, 180)
  const side = [
    [0, -74],
    [13, -48],
    [25, -54],
    [19, -9],
    [37, -30],
    [40, -19],
    [68, -24],
    [60, 2],
    [71, 6],
    [34, 36],
    [38, 49],
    [3, 44],
    [4, 73],
    [0, 73],
  ]
  c.beginPath()
  for (const [x, y] of side) c.lineTo(180 + x, 90 + y)
  for (const [x, y] of side.reverse()) c.lineTo(180 - x, 90 + y)
  c.fill()
})
export function wave(t) {
  waveCourt(t)
  for (let k = 0; k < flags.length; k++) {
    const att = flags[k].geometry.attributes.position
    for (let j = 0; j < att.count; j++) {
      let x = att.getX(j)
      att.setZ(
        j,
        0.115 * x * Math.sin(x * 4.8 - t * 3.5 + k * 0.5) + 0.05 * Math.sin(x * 10 - t * 4.5) * x,
      )
    }
    att.needsUpdate = true
  }
}
function south() {
  // Terraces step down towards South Campus Road.
  for (let i = 0; i < 5; i++) {
    const z = 34 + i * 16.28,
      x = -182 - i * 2.63,
      w = 99 - i * 8.1,
      h = -1.89 - i * 2.38
    wall(x, h - 8.7, z, w, 17.38, 16.3, 0x918478)
    wall(x, h, z, w + 0.7, 0.4, 16.62, stone)
    for (let side of [-1, 1])
      for (let j = 0; j < 3; j++) {
        box(x + (side * w) / 2, h - 2 - j * 3.43, z, 0.42, 2.32, 16.15, 0x4e7176, 'glass')
        wall(x + (side * w) / 2, h - 0.62 - j * 3.43, z, 0.83, 0.56, 16.44, 0xa39b89)
      }
  }
  wall(-176, -7.02, 27.65, 90, 12.23, 18.38, grey)
  box(-176, -3.25, 18.39, 89.97, 3.92, 0.3, glass, 'glass')
  for (let j = 0; j <= 65; j++) {
    const u = -220.33 + j * 1.362
    if (Math.min(Math.abs(u + 145.17), Math.abs(u + 202)) < 3.848) continue
    box(u, -3.126, 18.179, 0.081, 3.969, 0.128, 0x3c3b39, 'plain')
    box(u + 0.68, -2.313, 18.183, 1.381, 0.11, 0.149, 0x474646, 'plain')
    box(u + 0.68, -4.575, 18.123, 1.394, 1.067, 0.23, 0x9b978e, 'aggregate')
    wall(u + 0.68, -4.034, 18.074, 1.355, 0.116, 0.328, 0xbdb6af, 'aggregate')
    if (j % 6 === 1) wall(u, -3.284, 18.042, 0.422, 3.82, 0.57, 0xb5ad9e, 'aggregate')
  }
  for (let i = 0; i <= 16; i++) {
    const x = -219.2 + i * 5.37
    if (Math.min(Math.abs(x + 145.17), Math.abs(x + 202)) <= 3.815) continue
    // At the open end the gallery extends over the last pier.
    const top = i === 16 ? -3.077 : -0.92
    wall(x, (top - 5.12) / 2, 16.64, 0.69, top + 5.12, 0.89, stone)
  }
  box(-176, 0.07, 17.56, 91, 0.81, 4.81, stone)
  for (let i = 0; i <= 7; i++) {
    const x = -185 + i * 4.25
    box(x, 0.574, 37, 4.15, 3.44, 29.55, 0x67635e, 'plain', 0, 0, -0.15)
    box(x, 2.31, 37, 4.35, 0.19, 29.84, pale, 'stone', 0, 0, -0.15)
  }
  entry('DFA-03', 'Diamond Family Auditorium', -145.17, -5.08, 18.14, PI, 3)
  entry('MBC-03', 'Maggie Benston Centre', -202, -5.08, 18.14, PI, 3)
  studentUnionExterior(entry)
}
function plaza() {
  // Freedom Square and the broad staircase on the west side of the quadrangle.
  mallCourt()
  mallBalcony()
  westStair(entry)
  halpern(entrances)
}
export function mall() {
  layer('mall')
  bennett(entrances)
  south()
  canopy()
  colonnades()
  plaza()
  layer('out')
}
