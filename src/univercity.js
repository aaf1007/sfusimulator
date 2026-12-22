// Fronts around Highland Court, Tower Road and Slopes Mews. The edge numbers
// refer to the original outlines, so the entries face their respective walks.
import { facadeStyle } from './kit.js'
import { terrain } from './space.js'
import { face, ribbon, ink, windowBlue } from './facade.js'

const pale = 0xe3e4e0
const frame = 0x424c50
const aluminium = 0xbfc7c7

function school({ x, z, roof, yaw, index, width }) {
  const f = face(x, roof, z, yaw)
  f.part(0, -0.08, 0, width + 0.08, 0.19, 0.41, 0xc3c9c9, 'plain')
  if (width < 2.4) return
  const windows = Math.max(1, Math.floor(width / 4.9))
  const pitch = width / windows
  const wing = index >= 13 && index <= 22
  // The newer wing has groups of three lights in a light metal skin.
  for (const level of [0, -3.38]) {
    f.part(0, level - 3.21, 0.034, width, 0.084, 0.14, aluminium, 'plain')
    if (level < 0 && index === 22) continue
    if (!wing) {
      ribbon(f, -width / 2 + 0.43, width / 2 - 0.43, level - 2.36, 1.5, 1.26, frame)
      f.part(0, level - 0.76, 0.12, width, 0.21, 0.42, 0x697372)
      continue
    }
    for (let i = 0; i < windows; i++) {
      const u = (i + 0.5) * pitch - width / 2
      const half = Math.min(1.58, pitch * 0.38)
      ribbon(f, u - half, u + half, level - 2.55, 1.72, (half * 2) / 3, pale)
      f.part(u, level - 2.61, 0.12, 2 * half + 0.2, 0.1, 0.42, aluminium)
    }
  }
  if (index !== 22) return
  const entry = face(x, terrain(x, z), z, yaw)
  ribbon(entry, -3.8, 3.8, -0.26, 3.24, 1.25, frame)
  entry.solid(0, 3.1, 1.15, 8.7, 0.37, 2.59, 0x374346)
  entry.part(0, 2.93, 1.22, 8.54, 0.058, 2.35, 0xbe9466, 'cedar')
  for (const sign of [-1, 1]) {
    entry.part(sign * 0.13, 1.18, 0.36, 0.054, 0.67, 0.056, aluminium, 'plain')
    entry.light(sign * 2.24, 2.89, 1.44)
  }
  entry.part(0, 3.39, 2.42, 8.7, 0.77, 0.1, 0x364245)
  entry.name('University Highlands Elementary', 0, 3.41, 2.49, 7.82, 0.55)
}

function childcare({ x, z, roof, yaw, index, width }) {
  const f = face(x, roof, z, yaw)
  const height = roof - terrain(x, z)
  f.part(0, -0.09, 0, width + 0.09, 0.17, 0.48, ink, 'plain')
  for (let y = -0.26; y > -height - 0.9; y -= 0.205)
    f.part(0, y, 0.032, width + 0.01, 0.187, 0.057, 0x403b39, 'cedar')
  f.part(0, -height - 0.74, 0.051, width, 2.62, 0.078, 0xb4b2a9)
  if (index === 7) {
    // The deep timber soffit wraps around the lime panel at the end of the building.
    const entrance = face(x, roof - height, z, yaw)
    const lintel = height - 0.92
    entrance.part(-2.08, lintel / 2, 0.087, 2.03, lintel, 0.085, 0xbed25f, 'plain')
    ribbon(entrance, -1.06, 4.16, -0.4, lintel + 0.4, 1.29, aluminium)
    entrance.solid(0.72, lintel + 0.14, 1.02, 8.03, 0.33, 2.33, 0x393532)
    entrance.part(0.72, lintel - 0.065, 1.03, 8.04, 0.095, 2.3, 0xcda46f, 'cedar')
    entrance.solid(4.54, lintel / 2 - 0.23, 1.99, 0.14, lintel + 0.46, 0.14, pale, 'plain')
    entrance.name('UniverCity Childcare', 0.36, lintel + 0.095, 2.207, 5.87, 0.57)
    entrance.name('9075', 4.85, height - 0.53, 0.094, 1.23, 0.43)
    entrance.part(0.25, 2.23, 0.21, 2.63, 0.071, 0.17, aluminium, 'plain')
    for (const side of [-1, 1])
      entrance.part(0.25 + side * 0.12, 1.05, 0.34, 0.057, 0.62, 0.064, pale, 'plain')
    return
  }
  if (width < 4) return
  const bays = Math.round(width / 5.35)
  for (let i = 0; i < bays; i++) {
    const u = width * ((i + 0.5) / bays - 0.5)
    ribbon(f, u - 1.3, u + 1.3, -height + 0.79, 1.74, 1.29, aluminium)
    f.part(u, -2.01, 0.088, 1.37, 1.42, 0.08, 0xadc167, 'plain')
    f.part(u, -2.01, 0.14, 1.15, 1.22, 0.056, windowBlue, 'glass')
  }
}

// On the hillside each group has a common cornice. Door sills follow the
// pavement even when the downhill end exposes an extra storey.
function townhomes({ x, z, yaw, width, roof, index, id }) {
  const f = face(x, roof, z, yaw)
  f.part(0, -0.071, 0, width + 0.14, 0.17, 0.42, ink, 'plain')
  if (width < 3) return
  const highland = id === '483093942' || id === '483093943'
  const street = highland ? index === 3 : Math.cos(yaw) > 0.97 && width > 20
  const bays = Math.max(1, Math.round(width / 5.5))
  const pitch = width / bays
  const wide = Math.min(pitch - 0.95, 3.5)
  for (let i = 0; i < bays; i++) {
    const u = (i + 0.5) * pitch - width / 2
    const [a, , b] = f.at(u, 0, 0.56)
    const height = roof - terrain(a, b)
    const dark = i % 4 === 0 || i % 4 === 3
    const color = highland ? (dark ? 0x75685b : 0xbead9c) : dark ? 0x444345 : 0xdeddd9
    f.part(u, -height / 2 - 0.8, 0.018, pitch - 0.01, height + 1.38, 0.068, color)
    for (let y = -1.74; y > -height + 1.22; y -= 3.02) {
      const door = street && y - 3.02 <= -height + 1.22
      const centre = door ? u + 0.72 : u
      const span = door ? wide - 1.46 : wide
      f.part(centre, y, 0.095, span, 2.13, 0.13, ink, 'plain')
      f.part(centre, y + 0.086, 0.17, span - 0.19, 1.8, 0.048, windowBlue, 'glass')
      f.part(centre, y + 0.086, 0.204, 0.067, 1.86, 0.046, ink, 'plain')
      f.part(centre, y - 0.41, 0.205, span - 0.12, 0.071, 0.048, ink, 'plain')
    }
    if (!street || height < 3) continue
    const door = u - 1.4
    f.part(door, 1.05 - height, 0.126, 1.24, 2.4, 0.15, ink, 'plain')
    f.part(door, 1.07 - height, 0.215, 1.02, 2.15, 0.067, highland ? 0x6a3626 : 0xc48632, 'cedar')
    f.part(door + 0.36, 1.02 - height, 0.262, 0.047, 0.39, 0.04, aluminium, 'plain')
    f.part(door, 2.44 - height, 0.48, 1.84, 0.15, 1.07, ink, 'plain')
  }
}

const houses = { color: 0xbab9b5, style: facadeStyle.panels, draw: townhomes }
export const neighbourhood = {
  32894609: { color: 0xe8e9e6, style: facadeStyle.panels, draw: school },
  483092696: { color: 0x292827, style: facadeStyle.panels, draw: childcare },
  483093942: houses,
  483093943: houses,
  857350554: houses,
  1059445551: houses,
  1059445552: houses,
  1059445553: houses,
}
