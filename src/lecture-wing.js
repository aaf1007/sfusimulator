import { cyl } from './kit.js'
import { addLight } from './illumination.js'

const plaster = 0xe3d9c4,
  ash = 0x595856,
  light = 0xfff2da
const steel = 0xb4b3ae,
  alloy = 0xb4b8b6
export function lectureServices(r, F, h) {
  const blu = r.b === 'BLU',
    swh = r.b === 'SWH',
    se = r.b === 'SECB',
    seminar = r.b === 'TASC2'
  if (!r.desks || !(blu || swh || se || seminar)) return false
  const [x, z, a, w] = r.fit
  const [ux, uz, sx, sz] = r.usable
  const width = Math.abs(Math.sin(a)) > 0.6 ? sz : sx,
    depth = Math.abs(Math.sin(a)) > 0.6 ? sx : sz
  const u = (ux - x) * Math.cos(a) - (uz - z) * Math.sin(a)
  const v = (ux - x) * Math.sin(a) + (uz - z) * Math.cos(a)
  const { part, point } = F
  function lamp(q, t, y, size = 0.097) {
    const [xx, zz] = point(q, t)
    cyl(xx, y - 0.015, zz, size * 1.2, size * 1.28, 0.027, steel, 'inside', 12)
    cyl(xx, y - 0.029, zz, size, size * 0.93, 0.02, light, 'lit', 16)
    addLight(xx, zz, 1.38, 1.61, 1.129)
  }
  function vent(q, t, y) {
    part(q, y - 0.019, t, 0.563, 0.036, 0.534, 0x666869)
    for (let j = -4; j <= 4; j++) part(q, y - 0.053, t + j * 0.055, 0.53, 0.028, 0.033, 0xb3b1aa)
  }
  function panel(q, t, y, w, d) {
    part(q, y - 0.031, t, w + 0.063, 0.059, d + 0.061, 0x989994)
    part(q, y - 0.062, t, w, 0.018, d, 0xfffaee, 'lit')
    for (const s of [-1, 1]) part(q + s * w * 0.174, y - 0.078, t, 0.009, 0.02, d, 0xd6d5c8)
  }
  if (se) {
    const rows = 4
    for (let j = 0; j < rows; j++) {
      const z = v + depth * ((j + 0.5) / rows - 0.5)
      for (const i of [-1.5, -0.5, 0.5, 1.5]) panel(u + i * width * 0.237, z, h, 1.184, 0.612)
      for (const s of [-1, 1]) {
        lamp(u + s * (width * 0.5 - 0.249), z, h, 0.079)
        if (j % 2) vent(u + s * width * 0.243, z - 0.782, h)
      }
    }
    part(u, h - 0.091, v, width + 0.172, 0.167, 0.209, 0xbe8761, 'oak')
    for (const t of [-1, 1])
      part(u, h - 0.149, v + 0.092 * t, width + 0.168, 0.071, 0.048, 0xe2b477, 'birch')
    for (let i = -1; i <= 1; i++) part(w * 0.458 * i, 2.532, 0.142, w * 0.415, 0.101, 0.136, alloy)
    return true
  }
  if (seminar) {
    for (let j of [-1, 1]) for (let k of [-1, 1]) panel(u + j * 1.141, v + k * 1.455, h, 0.512, 1.207)
    part(u, 0.006, v, 3.426, 0.018, 3.928, 0x325183, 'vinyl')
    part(u, 0.018, v, 2.924, 0.024, 3.432, 0xc7bfae, 'vinyl')
    return true
  }
  const coffer = swh || ['10031', '10655'].includes(r.id)
  if (coffer) {
    const n = width > 8 ? 3 : 2
    const pitch = width / n
    for (let i = 0; i < n; i++) {
      const q = u + (i - (n - 1) * 0.5) * pitch
      part(q, h - 0.035, v, pitch - 0.246, 0.052, depth - 0.074, 0xb0a79b, 'cast')
      for (let k of [-1, 1]) {
        part(q + k * pitch * 0.451, h - 0.138, v, 0.282, 0.314, depth + 0.124, plaster, 'plaster')
        part(q + k * pitch * 0.423, h - 0.111, v, 0.107, 0.128, depth - 0.08, 0xf0cd9a, 'lit')
        for (let j of [-1, 1]) {
          const t = v + j * depth * 0.236
          part(q + k * pitch * 0.366, h - 0.084, t, 0.101, 0.127, depth * 0.331, 0xc89552, 'oak')
        }
      }
      const t = v + depth * 0.117
      part(q, h - 0.352, t, 0.164, 0.089, depth * 0.597, 0xcfcfca)
      part(q, h - 0.399, t, 0.114, 0.033, depth * 0.585, 0xfff9ea, 'lit')
      for (let j of [-1, 1]) part(q, h - 0.194, t + j * depth * 0.227, 0.014, 0.315, 0.012, ash)
      for (let j = 0; j < 4; j++)
        lamp(q + 0.479, h > 3 ? v + depth * ((j + 0.5) / 4 - 0.5) : v, h - 0.06, 0.061)
    }
    part(u, h - 0.164, v - depth * 0.43, width, 0.338, 1.104, plaster, 'plaster')
    part(u, h - 0.366, v - depth * 0.45, width - 0.675, 0.032, 0.07, 0xe9e7d8, 'lit')
    return true
  }
  const family = r.id.startsWith('100'),
    cols = family ? 4 : 3,
    rows = Math.max(3, Math.round(depth / 2.13))
  for (let i = 0; i < cols; i++) {
    const q = u + width * ((i + 0.5) / cols - 0.5)
    for (let j = 0; j < rows; j++) {
      const t = v + depth * ((j + 0.5) / rows - 0.5)
      if (family) lamp(q, t, h, 0.133)
      else if (j % 2 === 0) panel(q, t, h, 0.571, 0.574)
      else lamp(q, t, h, 0.085)
      if (family && j === 1 && i % 2 === 1) vent(q - 0.698, t + 0.386, h)
    }
  }
  if (family) {
    for (let i = 0; i <= cols; i++)
      part(u + width * (i / cols - 0.5), h - 0.068, v, 0.239, 0.143, depth + 0.062, 0xe2ddcf, 'plaster')
  } else {
    for (let j of [-1, 1])
      part(u, h - 0.069, v + j * depth * 0.333, width, 0.113, 0.304, 0xbcb4a6, 'cast')
  }
  return true
}

// Narrow glazing to the interior corridor, distinct from the exterior windows.
export function classPartition(r, x, z, high, part, mid, width, a) {
  if (!r.desks || width < 1.34) return false
  const id = r.id
  if (!['10901', '11901', '11911', '10655', '7201'].includes(id)) return false
  const [fx, fz, yaw] = r.fit
  const wallX = x + mid * Math.cos(a),
    wallZ = z - mid * Math.sin(a)
  const localU = (wallX - fx) * Math.cos(yaw) - (wallZ - fz) * Math.sin(yaw)
  const depth = (wallX - fx) * Math.sin(yaw) + (wallZ - fz) * Math.cos(yaw)
  const side = id === '10655' ? 1 : -1
  if (localU * side < 1.59 || depth < 0.462 || Math.abs(Math.cos(a - yaw)) > 0.26) return false
  const half = id === '10655'
  const sill = half ? 1.434 : 0.186,
    head = half ? 2.556 : 2.741
  const n = Math.max(1, Math.round(width / 1.174))
  part(mid, sill * 0.5, 0, width + 0.007, sill, 0.159, 0xc8bfac, 'plaster')
  part(mid, (high + head) / 2, 0, width + 0.007, high - head, 0.183, 0xdbd5c8, 'plaster')
  for (const y of [sill, head]) part(mid, y, 0, width, 0.092, 0.206, steel)
  part(mid, (sill + head) * 0.5, 0, width, head - sill, 0.037, 0xa8b8b0, 'frosted')
  for (let k = 0; k <= n; k++)
    part(mid + width * (k / n - 0.5), 0.5 * (head + sill), 0, 0.06, head - sill, 0.161, alloy)
  if (!half) part(mid, 2.223, 0, width, 0.049, 0.16, alloy)
  // The glass is backed by a wall in the floor plan. Retain its collision
  // volume even though the visual surface is now subdivided.
  return true
}
