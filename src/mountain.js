// Exterior details for the residences and low-rise service buildings.
// Bay widths and storey heights repeat over the surveyed footprint.
import { PI, TAU, box, cyl, beam, facadeStyle, geometry, shape } from './kit.js'
import { block, terrain } from './space.js'
import { face, ribbon, ink } from './facade.js'

const { siding, punched, spandrel, louvres, panels, metal } = facadeStyle
const cream = 0xede9df,
  concrete = 0xbcbab1,
  charcoal = 0x34383b,
  teal = 0x488578
const north = { style: punched, color: 0xb8b7b2, story: 2.77, bay: 3.11, entry: 5, gallery: 7.8 }
const phaseOne = {
  style: spandrel,
  color: 0xe1ddd0,
  story: 2.82,
  bay: 2.89,
  gallery: 11.9,
  trim: charcoal,
}
const townhouse = { style: siding, color: 0x415779, story: 3.4, bay: 3.57, trim: cream }
const childcare = { style: siding, color: 0x8d583a, story: 3.65, bay: 3.2, trim: 0x59524d }

// Entry indices follow the outer OSM ring, starting at its first segment.
const greenhouse = { style: 2, color: 0xc5cec9, story: 2.42, bay: 1.48, trim: 0xbcc3be }
const profiles = {
  87233629: greenhouse,
  87233632: greenhouse,
  87233679: greenhouse,
  102388632: north,
  102388635: north,
  102388639: north,
  980707206: { ...phaseOne, entry: 11 },
  980707207: { ...phaseOne, entry: 4 },
  102388631: { style: punched, color: 0xc3c3bc, story: 2.83, bay: 3.6, entry: 3, roof: -8.7 },
  102388641: { style: punched, color: 0xd9bab4, story: 2.93, bay: 4.1, entry: 19, trim: teal },
  102388883: { style: punched, color: 0x806960, story: 2.94, bay: 3.2, entry: 1, offset: -9.8 },
  1035571293: { ...childcare, entry: 2, offset: 5.8 },
  1035571294: { ...childcare, entry: 3 },
  479635179: { ...childcare, entry: 1 },
  661676609: { ...childcare, entry: 10 },
  40703730: { style: louvres, color: 0x918e86, story: 4.87, bay: 2.5, trim: 0x615e55 },
  32528067: { style: panels, color: 0xafa996, story: 4.8, bay: 3, entry: 0, offset: 15, trim: charcoal },
  87233644: { style: panels, color: 0x9e9b8f, story: 3.1, bay: 2.7, entry: 0, trim: 0x9b3035 },
  231900541: { style: panels, color: 0x898887, story: 4.4, bay: 1.81, trim: 0x777571 },
  85774878: { style: panels, color: 0xbbb5a1, story: 4.7, bay: 3.46, trim: 0x83817a },
  1416844962: { style: metal, color: 0x505052, story: 3.85, bay: 2.65, trim: charcoal, roof: -37.3 },
}
export function exteriorProfile(id, name, levels) {
  if (levels === 3 && name.endsWith(' Residence')) return townhouse
  return profiles[id]
}

function lobby(f, title, front, height) {
  const modern = front.style === spandrel
  const width = front.gallery || 6.48
  const trim = front.trim ?? concrete
  const high = Math.min(height - 0.32, 3.35)
  const glass = front.gallery ? height - 0.2 : high
  ribbon(f, -width / 2, width / 2, -0.65, glass + 0.65, 1.34, modern ? ink : trim)
  if (front.gallery) {
    for (let y = height - front.story; y > high; y -= front.story) {
      f.part(0, y, 0.225, width, 0.14, 0.21, modern ? ink : concrete)
      f.part(0, y + 0.76, 0.224, width, 0.052, 0.127, ink, 'plain')
    }
  }
  const canopy = modern ? ink : trim
  const size = Math.min(width + 0.6, 7.2)
  f.solid(0, high - 0.22, 1, size, 0.44, 2.26, canopy)
  f.name(
    title,
    0,
    high - 0.22,
    2.137,
    Math.min(4.25, title.length * 0.19),
    0.39,
    null,
    modern || front.trim ? '#ffffff' : '#222c36',
  )
  for (const side of [-1, 1]) {
    f.part(
      side * (size / 2 - 0.45),
      (high - 1.3) / 2,
      0.18,
      0.37,
      high + 0.48,
      0.33,
      modern ? 0x88b7b2 : trim,
    )
    f.part(side * 1.9, 1.14, 0.24, 0.088, 2.33, 0.15, ink, 'plain')
    f.part(side * 0.14, 1.04, 0.313, 0.035, 0.55, 0.064, 0xd6d9d1, 'plain')
    f.light(side * 1.74, high - 0.48, 1.58, 0.73)
  }
  f.part(0, 2.34, 0.26, 3.82, 0.1, 0.13, ink, 'plain')
  f.part(0, 1, 0.273, 0.069, 2.63, 0.073, ink, 'plain')
}

function porch(f, title, height) {
  const high = Math.min(height - 0.15, 3.02)
  // A solid door surround covers the middle window bay.
  f.part(0, 1.01, 0.04, 3.75, 3.64, 0.089, townhouse.color)
  f.part(0, 1.06, 0.09, 1.38, 2.57, 0.15, cream)
  f.part(0, 1.05, 0.155, 1.13, 2.37, 0.08, 0x913a40, 'plain')
  f.part(0.412, 1.04, 0.223, 0.097, 0.36, 0.061, 0xc8bd9b, 'plain')
  f.solid(0, high - 0.12, 1.02, 3.96, 0.21, 2.18, cream)
  f.part(0, high + 0.03, 1.01, 4.09, 0.13, 2.27, 0x574e44)
  f.name(title.replace(' Residence', ''), 0, high - 0.12, 2.12, 1.25, 0.23, null, '#263850')
  for (const side of [-1, 1])
    f.tube([side * 1.8, high - 0.85, 0.14], [side * 1.8, high - 0.21, 1.32], 0.057, cream)
  f.light(0, high - 0.265, 1.56, 0.48)
  if (height > 8.7) {
    const y = height - townhouse.story
    f.part(0, y, 0.59, 3.41, 0.14, 1.27, cream)
    f.part(0, y + 0.93, 1.19, 3.42, 0.078, 0.08, cream, 'plain')
    for (let j = -9; j <= 9; j++) f.part(j * 0.185, y + 0.5, 1.19, 0.033, 0.9, 0.038, cream, 'plain')
    for (const side of [-1, 1]) f.part(side * 1.67, y + 0.93, 0.62, 0.068, 0.078, 1.17, cream)
  }
}

function fireStation(f, index, width) {
  if (index === 0 || index === 2) {
    f.part(0, 0.05, 0.59, width + 0.47, 0.18, 1.56, charcoal)
    for (let x = 0.65; x < width - 0.2; x += 3.6)
      f.part(x - width / 2, -0.17, 0.57, 0.145, 0.32, 1.4, 0x916c4e)
    if (index === 2) {
      f.name('8', 0, -3.52, 0.233, 4.66, 9.82, null, '#bcc0c1', 'normal')
      return
    }
    ribbon(f, -12.44, -7.01, -3.23, 2.6, 1.2)
    ribbon(f, -12.44, -7.01, -8.85, 4.24, 1.2)
    for (const x of [-1.1, 1.03, 3.17, 6.25, 8.38]) {
      ribbon(f, x - 0.48, x + 0.48, -3.26, 2.52, 1)
      if (x > 0) ribbon(f, x - 0.48, x + 0.48, -8.02, 2.39, 1)
    }
    f.part(0, -4.27, 0.13, width, 0.12, 0.27, ink)
    return
  }
  if (index !== 3 && index !== 5) return
  // The three drive-through bays open on opposite sides of the apparatus hall.
  const center = index === 3 ? 1.58 : 0
  for (const x of [center - 5.03, center, center + 5.03]) {
    const [a, , b] = f.at(x, 0, 0.28)
    const high = f.at(x, 0, 0)[1] - terrain(a, b)
    const top = -Math.max(0.6, high - 4.68)
    f.part(x, top - 2.75, 0.052, 4.75, 5.77, 0.09, ink)
    f.part(x, top - 2.69, 0.129, 4.31, 5.39, 0.09, 0x4c6a7a, 'glass')
    for (const u of [-1.98, -1, 0, 1, 1.98])
      f.part(x + u, top - 2.7, 0.2, 0.081, 5.4, 0.063, 0x898885, 'plain')
    for (let j = 0; j < 8; j++) f.part(x, top - j * 0.68, 0.2, 4.36, 0.069, 0.067, 0x898885, 'plain')
  }
}

// Each range has one roof per glazing bay, with its ridge running north–south.
// A second set covers the short projection on the research greenhouse.
const gable = geometry([-0.5, 0, 0, 0.5, 0, 0, 0, 1, 0], [0, 1, 2])
function glassRoof(f, yaw, width, depth) {
  const bays = Math.round(width / 5.6)
  const span = width / bays
  const rise = span * 0.244
  const slope = Math.atan2(rise, span / 2)
  const panel = Math.hypot(span / 2, rise)
  const glass = 0x82a3a6, frame = greenhouse.trim
  const ribs = Math.round(depth / 1.64)
  for (let i = 0; i < bays; i++) {
    const u = span * (i + 0.5 - bays / 2)
    for (const side of [-1, 1]) {
      const offset = u + side * span / 4
      box(...f.at(offset, rise / 2, -depth / 2), panel, 0.054, depth, glass, 'glass', yaw, 0, -side * slope)
      for (let j = 0; j <= ribs; j++) {
        box(...f.at(offset, rise / 2, -depth * j / ribs), panel + 0.061, 0.131, 0.086, frame, 'plain', yaw, 0, -side * slope)
      }
      const end = side < 0 ? -depth : 0
      shape(gable, ...f.at(u, 0, end), span, rise, 1, glass, 'glass', side < 0 ? yaw + PI : yaw)
      f.part(u, rise / 2, end, 0.073, rise, 0.085, frame, 'plain')
    }
    f.part(u, rise, -depth / 2, 0.19, 0.147, depth + 0.13, frame, 'plain')
  }
}
function greenhouseWall(f, id, index, yaw, width, height) {
  if (index === 1) glassRoof(f, yaw, width, { 87233629: 8.58, 87233632: 17.31, 87233679: 5.8 }[id])
  if (id === '87233632' && index === 5) glassRoof(f, yaw, width, 8.38)
  const n = Math.round(width / 1.51)
  for (let i = 0; i <= n; i++)
    f.part(width * (i / n - 0.5), -height / 2, 0.062, 0.079, height, 0.18, greenhouse.trim, 'plain')
  for (let y = -1.21; y > -height; y -= 1.21)
    f.part(0, y, 0.037, width, 0.059, 0.13, greenhouse.trim, 'plain')
  if (id !== '87233632' || index !== 2) return
  const [x, , z] = f.at(0, 0, 0.27)
  const base = terrain(x, z) - f.at(0, 0, 0)[1]
  ribbon(f, -1.55, 1.55, base - 0.48, 3.08, 1.53, ink)
  f.part(0, base + 2.89, 0.24, 3.26, 0.59, 0.18, 0x354541)
  f.name('GREENHOUSES', 0, base + 2.88, 0.35, 2.74, 0.352)
}

export function dressElevation(front, { id, name, x, z, yaw, width, index, roof, base }) {
  const top = face(x, roof, z, yaw)
  const trim = front.trim ?? concrete
  const wood = front.style === siding
  top.part(0, -0.08, 0, width + 0.15, wood ? 0.22 : 0.32, wood ? 0.8 : 0.44, trim)
  if (front === greenhouse) return greenhouseWall(top, id, index, yaw, width, roof - base + 1.61)
  if (front.style === metal) return fireStation(top, index, width)
  if (front === north || front === townhouse || front.style === punched) {
    for (let y = -front.story; y > base - roof - 1; y -= front.story) {
      top.part(
        0,
        y,
        0.067,
        width + 0.03,
        wood ? 0.148 : 0.223,
        wood ? 0.21 : 0.354,
        wood ? cream : concrete,
      )
    }
  }
  if (front === north && width > 7.5) {
    for (let i = 0, n = Math.round(width / front.bay); i <= n; i++)
      top.part(width * (i / n - 0.5), -front.story, 0.094, 0.168, front.story * 2, 0.54, concrete)
  }
  if (front.style === spandrel && width > 4) {
    ribbon(top, -width / 2, width / 2, -front.story + 0.042, front.story - 0.19, 1.46)
    top.part(0, -front.story, 0.094, width + 0.08, 0.19, 0.51, charcoal)
  }
  if (front === townhouse) {
    top.part(-width / 2, -(roof - base) / 2, 0.041, 0.153, roof - base + 0.14, 0.191, cream)
    if (width > 5) top.part(0, -0.23, 0.18, width + 0.25, 0.119, 0.66, 0xe5e2d9)
  }
  if (id === '231900541') {
    ribbon(top, -width / 2 + 0.44, width / 2 - 0.44, -3.65, 1.86, 1.63)
    top.part(0, -4.61, 0.42, width + 0.55, 1.72, 0.92, 0x96968f)
    if (index === 1) {
      top.part(2, 0.87, -10.3, 9.4, 1.74, 6.81, 0xa3a39a)
      top.part(2, 1.8, -10.3, 9.56, 0.15, 7, concrete)
      ribbon(top, -8.61, 5.13, -9.48, 4.04, 1.61, ink)
      for (const u of [-8.7, -1.93, 5.13]) top.solid(u, -7.38, 0.12, 0.57, 4.15, 0.64, concrete)
    }
    return
  }
  if (id === '32528067' && index === 0) {
    top.part(0, -1.17, 0.4, width, 0.62, 1.11, 0x593c2c)
    ribbon(top, -width / 2 + 0.33, width / 2 - 0.33, -4.79, 2.96, 2.12)
  }
  if (id === '87233644' && width > 8) {
    for (const end of [-1, 1]) {
      const u = end * (width / 2 - 1.12)
      ribbon(top, u - 1.1, u + 1.1, -3.41, 3.14, 1.37, concrete)
    }
  }
  const entry = index === front.entry
  if (!entry && !(front === townhouse && width > 9.8)) return
  const [a, , b] = top.at(front.offset || 0, 0, 0.3)
  const ground = terrain(a, b)
  const level = face(a - 0.3 * Math.sin(yaw), ground, b - 0.3 * Math.cos(yaw), yaw)
  const height = roof - ground
  if (height < 3.04) return
  if (front === townhouse) return porch(level, name, height)
  lobby(level, name, front, height)
  if (wood) {
    for (const side of [-1, 1]) {
      level.brace([side * 2.65, 1.85, 0.18], [side * 1.69, 2.93, 1.96], 0.11, 0x805939)
      level.brace([side * 2.65, 1.85, 0.18], [side * 3.3, 2.93, 1.96], 0.11, 0x805939)
    }
  }
}

// The mapped square records the roof canopy. At walking height the
// concrete tank is round, with space at each corner of the footprint.
export function waterTower(x, z, top, base, cap) {
  const bottom = base - 1.5
  const rim = top - 3.26
  const tank = 0x949184
  cyl(x, (bottom + rim) / 2, z, 5.63, 6.34, rim - bottom, tank, 'stone', 48)
  // Fill the core behind the ring so a landing cannot end inside the tank.
  for (let i = 0; i < 6; i++) block(x, (bottom + rim) / 2, z, 12.12, rim - bottom, 3.25, (PI * i) / 6)
  for (let k = 0; k < 48; k++) {
    const yaw = (TAU * k) / 48,
      s = Math.sin(yaw),
      c = Math.cos(yaw)
    beam(
      [x + s * 6.34, bottom, z + c * 6.34],
      [x + s * 5.63, rim, z + c * 5.63],
      0.105,
      0x817f75,
      'stone',
      0.105,
      5,
    )
    if (k % 2 === 0) {
      block(x + s * 6.26, (bottom + rim) / 2, z + c * 6.26, 1.75, rim - bottom, 0.39, yaw)
      cyl(x + s * 5.48, rim + 0.98, z + c * 5.48, 0.075, 0.075, 2.26, charcoal)
    }
  }
  cyl(x, rim, z, 5.87, 5.87, 0.33, 0x6e6a60, 'stone', 48)
  cyl(x, rim + 1, z, 3.94, 3.94, 2, 0x4c4c47, 'plain', 32)
  box(x, top - 1.36, z, 14.38, 0.39, 14.38, charcoal)
  box(x, top - 0.56, z, 14.79, 1.17, 14.79, cap)
  box(x, top + 0.04, z, 14.91, 0.129, 14.91, 0xb0aea2)
  for (let k = 0; k < 8; k++) {
    const yaw = (k * PI) / 4,
      s = Math.sin(yaw),
      c = Math.cos(yaw)
    const h = k % 2 === 0 ? 3.34 : 2.14
    cyl(x + s * 5.71, top + h / 2, z + c * 5.71, 0.047, 0.064, h, charcoal)
    box(x + s * 5.78, top + h * 0.72, z + c * 5.78, 0.29, h * 0.39, 0.23, 0xcbcec9, 'plain', yaw)
    if (k % 2 === 1)
      cyl(x + s * 5.98, rim + 0.77, z + c * 5.98, 0.67, 0.52, 0.25, 0xc3bfb7, 'plain', 16, yaw, PI / 2)
  }
}
