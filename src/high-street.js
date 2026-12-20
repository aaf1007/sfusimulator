// The shopfronts face University High Street. Street-level names and the
// addresses of the housing above them are separate parts of the directory.
import { facadeStyle } from './kit.js'
import { terrain } from './space.js'
import { neighbourhood } from './univercity.js'
import { face, ink, ribbon } from './facade.js'

const limestone = 0xdeddd4
const rail = 0x455664
const tower = { style: facadeStyle.tower, color: 0xcac9c1, story: 2.96, bay: 2.87 }
const graduate = { style: facadeStyle.cladding, story: 2.81, bay: 2.54 }

export const streetscapes = {
  ...neighbourhood,
  32894607: { ...tower, color: 0x9c927c, story: 3.24 },
  732243716: { ...tower, color: 0xe3dfd7, story: 3.03 },
  159473007: { ...tower, color: 0xbfc5be, entry: 9, label: 'Highland House' },
  624513004: { ...tower, color: 0xe9e5db },
  1109105131: { ...tower, color: 0x999a9b },
  857340924: tower,
  857340925: tower,
  857340926: tower,
  87233627: { ...tower, color: 0xd5cbbd },
  87233634: { ...tower, color: 0x9e998e },
  87233645: { ...tower, color: 0x9e998e },
  983407440: { ...graduate, color: 0xeeeae3, entry: 1, label: '8989 Highland Court' },
  1066255521: { ...graduate, color: 0x696f70, entry: 1, label: '8650 University Crescent' },
  1512351083: { ...tower, color: 0x76736c, entry: 0, label: '9536 University Crescent' },
  1512351084: { ...tower, color: 0x777771, entry: 0, label: 'Koto' },
  1343910119: { style: facadeStyle.panels, color: 0xdbd4c6, story: 3.8, bay: 3, entry: 0, label: 'Leasing Office 8994' },
}

// Coordinates are in campus metres, aligned to the retail bays mapped in OSM.
const shops = [
  [450, 'A&W', 0x98421f],
  [472.6, 'CHEF HUNG', 0x742928],
  [480.1, 'Uncle Fatih’s Pizza', 0xa32727],
  [487.7, 'TOGO SUSHI', 0x2b383c],
  [510.3, 'UniverCity Dental', 0x27566c],
  [517.8, 'House of Vision', 0x374958],
  [525.4, 'Polycan', 0x194d72],
  [532.9, 'Tim Hortons', 0xa1212a],
]

function shopfront(f, width, hub, x) {
  const frame = hub ? 0x39483e : ink
  ribbon(f, -width / 2, width / 2, -0.89, 4.58, 1.51, frame)
  const count = hub ? 9 : Math.max(1, Math.round(width / 7.55))
  const bay = width / count
  // The north side of the street steps out toward Tower Road.
  f.part(0, 3.96, 0.37, width + 0.06, 1.04, 0.83, frame)
  f.solid(0, 3.48, 1.26, width + 0.13, 0.14, 2.64, 0x6d7875)
  f.part(0, 3.46, 2.56, width + 0.14, 0.19, 0.09, frame, 'plain')
  for (let j = 0; j < count; j++) {
    const u = (j + 0.5) * bay - width / 2
    const [a, , b] = f.at(u, 0, 0.25)
    const ground = terrain(a, b) - f.at(0, 0, 0)[1]
    const offset = u - 0.22 * bay
    f.solid(offset, ground + 1.13, 0.327, 2.18, 2.43, 0.057, 0x233b46, 'glass')
    for (const side of [-1, 0, 1])
      f.part(offset + side * 1.06, ground + 1.17, 0.38, 0.058, 2.37, 0.07, frame, 'plain')
    f.part(offset, ground + 2.36, 0.38, 2.2, 0.106, 0.083, frame, 'plain')
    f.part(offset, ground + 0.94, 0.431, 1.95, 0.052, 0.064, 0xc1c3b9, 'plain')
    f.part(u - bay / 2 + 0.16, 1.74, 0.231, 0.36, 5.68, 0.43, hub ? 0x988577 : limestone)
    f.light(u, 3.38, 1.72, 1.4)
  }
  if (hub) {
    for (const u of [-35, 0, 35]) {
      f.part(u, 4.2, 0.75, 11.26, 1.37, 0.26, 0x214437)
      f.name('NESTERS MARKET', u, 4.24, 0.899, 9.96, 1.12, null, '#f5f2d9')
    }
  } else {
    for (const [site, title, color] of shops) {
      const u = site - x
      if (Math.abs(u) > width / 2) continue
      const size = Math.min(5.66, title.length * 0.34 + 1.44, width - 0.37)
      const sign = Math.min(width / 2 - size / 2, Math.max(size / 2 - width / 2, u))
      f.part(sign, 4.041, 0.797, size, 0.93, 0.181, color)
      f.name(title, sign, 4.06, 0.899, size - 0.26, 0.723)
    }
  }
}

function entrance(f, label, cladding) {
  ribbon(f, -2.7, 2.7, -0.62, 3.76, 1.35)
  const trim = cladding ? 0xe59b2f : 0x3e4549
  f.solid(0, 3.0, 0.94, 5.74, 0.45, 2.24, trim)
  for (const side of [-1, 1]) {
    f.part(side * 2.82, 1.2, 0.19, 0.25, 3.8, 0.46, trim)
    f.part(side * 0.124, 1.07, 0.341, 0.035, 0.49, 0.07, 0xc2c5c2, 'plain')
    f.light(side * 1.33, 2.76, 1.52, 0.87)
  }
  if (label)
    f.name(
      label,
      0,
      3.02,
      2.074,
      Math.min(4.21, label.length * 0.193),
      0.41,
      null,
      cladding ? '#212831' : '#ffffff',
    )
}

export function streetside(front, side) {
  if (front.draw) return front.draw(side)
  const { id, x, z, yaw, width, roof, base, index, foundation } = side
  const f = face(x, roof, z, yaw)
  const cladding = front.style === facadeStyle.cladding
  const hub = id === '32894607' && index === 5
  const highStreet = id === '732243716' && [1, 3, 5, 7].includes(index)
  const ground = terrain(x, z)
  // Keep the lowest balcony clear of the uphill end of a long facade.
  let uphill = ground
  if (foundation) {
    const steps = Math.ceil(width / 2)
    for (let i = 0; i <= steps; i++) {
      const [a, , b] = f.at(width * (i / steps - 0.5), 0, 1)
      uphill = Math.max(uphill, terrain(a, b))
    }
  }
  const start = foundation
    ? Math.max(uphill + (hub || highStreet ? 4.81 : 2.57), base + 1.1)
    : base + 0.1
  f.part(0, -0.074, 0, width + 0.137, 0.18, 0.53, cladding ? front.color : limestone)
  if (hub || highStreet) shopfront(face(x, ground, z, yaw), width, hub, x)
  if (index === front.entry) entrance(face(x, ground, z, yaw), front.label, cladding)
  if (width < 3 || cladding) return
  // The upper floors have a projecting slab and a dark glass railing.
  const balcony = width > 6 && (!foundation || width > 18)
  const slab = balcony ? 1.04 : 0.23
  for (let y = -front.story; roof + y > start; y -= front.story) {
    f.solid(0, y, slab / 2 - 0.041, width + 0.12, 0.177, slab + 0.081, limestone)
    if (!balcony) continue
    f.part(0, y + 0.52, slab - 0.092, width, 0.89, 0.048, 0x5d7380, 'glass')
    f.part(0, y + 0.986, slab - 0.092, width + 0.044, 0.066, 0.088, rail, 'plain')
  }
}
