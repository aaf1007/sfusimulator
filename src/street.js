import { bikeRacks } from './riding.js'
import * as T from 'three'
import {
  box,
  beam,
  cyl,
  wall,
  spot,
  PI,
  TAU,
  layer,
  metal,
  shape,
  group,
  geometry,
  mat,
  addMesh,
} from './kit.js'
import { bench, bin } from './garden.js'
import { playingFields } from './playing-fields.js'
import { richardBoltonPark } from './bolton.js'
import { terrain, solid, block, floorAt } from './space.js'

const steel = 0x696e73,
  paint = 0xebdfc3,
  rubber = 0x282627
const rim = new T.TorusGeometry(0.345, 0.026, 5, 18)
const hoop = new T.TorusGeometry(0.314, 0.018, 5, 16, PI)
const bikes = [0xa42930, 0x126d6e, 0x46628a, 0xb48542, 0x202829]
export function racks(x, y, z, yaw, n = 3, variant = 1) {
  bikeRacks.push({ x, y, z, yaw, reach: Math.max(2.56, n * 0.46 + 1.53) })
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const point = (i, h, f) => [x + c * i + s * f, y + h, z + c * f - s * i]
  const rod = (a, b, r, col) => beam(point(...a), point(...b), r, col, 'plain', r, 6)
  block(x, y + 0.51, z, n * 0.91, 1.02, 1.41, yaw)
  spot(x, y, z, n * 1.27, 2.41, yaw)
  for (let j = 0; j < n; j++) {
    let i = (j - (n - 1) / 2) * 0.98
    for (let q of [-1, 1]) rod([i, 0, 0.314 * q], [i, 0.55, 0.314 * q], 0.021, steel)
    shape(hoop, ...point(i, 0.546, 0), 1, 1, 1, steel, 'plain', yaw + PI / 2)
    if ((j + variant) % 3 === 0 && n > 1) continue
    const col = bikes[(j + variant) % bikes.length]
    i += 0.12
    for (let q of [-1, 1]) {
      shape(rim, ...point(i, 0.36, q * 0.547), 1, 1, 1, rubber, 'plain', yaw + PI / 2)
      shape(rim, ...point(i, 0.36, q * 0.547), 0.92, 0.92, 0.55, steel, 'plain', yaw + PI / 2)
      for (let k = 0; k < 6; k++) {
        const a = (k * TAU) / 6
        rod(
          [i, 0.36, q * 0.547],
          [i, 0.36 + 0.317 * Math.sin(a), q * 0.547 + 0.317 * Math.cos(a)],
          0.0063,
          steel,
        )
      }
    }
    const rear = [i, 0.36, -0.551],
      front = [i, 0.36, 0.55],
      gear = [i, 0.316, -0.048],
      seat = [i, 0.83, -0.184],
      head = [i, 0.803, 0.351]
    for (let [a, b] of [
      [rear, gear],
      [rear, seat],
      [seat, gear],
      [seat, head],
      [head, gear],
      [head, front],
    ])
      rod(a, b, 0.023, col)
    rod(seat, [i, 0.95, -0.211], 0.016, steel)
    rod(head, [i, 0.981, 0.327], 0.018, steel)
    rod([i - 0.267, 0.981, 0.327], [i + 0.267, 0.981, 0.327], 0.019, rubber)
    box(...point(i, 0.955, -0.221), 0.176, 0.096, 0.24, rubber, 'plain', yaw)
  }
}
// Crossings are draped over the actual triangular ground facets, including grades.
function crossings(lines) {
  const p = [],
    idx = []
  for (let [x, z, a, w] of lines) {
    const s = Math.sin(a),
      c = Math.cos(a)
    const n = Math.round(w / 0.96)
    for (let i = 0; i < n; i++) {
      const d = (i + 0.5 - n / 2) * 0.89
      const start = p.length / 3
      for (let k = 0; k <= 5; k++)
        for (let t of [-0.238, 0.238]) {
          let u = k * 0.63 - 1.575
          const X = x + u * c + s * (d + t),
            Z = z + (d + t) * c - s * u
          p.push(X, terrain(X, Z) + 0.034, Z)
          if (k && t > 0) {
            let m = start + k * 2
            idx.push(m - 2, m - 1, m, m, m - 1, m + 1)
          }
        }
    }
  }
  const material = new T.MeshLambertMaterial({ color: paint, side: T.DoubleSide })
  addMesh(geometry(p, idx), material, group('out'), false, true)
}
export function street(items) {
  layer('out')
  // Cross the mouths of the loading lanes into the exchange, keeping
  // the paint on the ground as it climbs toward East Campus Road.
  const lines = [
    [276.56, -42.6, PI / 2 + 0.017, 27.92],
    [270.59, -7.3, -0.538, 14.2],
    [282.56, -6.34, 0.011, 14.13],
    [290.48, -6.31, 0.011, 14.17],
    // Gaglardi Way. The northern pair sits below the deck, beyond the
    // street furniture pass that checks only the upper walking surface.
    [-298.97, -16.49, PI / 2 - 0.044, 6.7],
    [-257.54, -16.6, PI / 2, 6.7],
    [-298.41, 20.96, PI / 2 + 0.51, 7.63],
    [-259.84, 19.67, PI / 2 - 0.11, 6.7],
  ]
  for (const [kind, x, z, angle, w] of items) {
    const y = floorAt(x, z)
    if (solid(x, y, z, 0.51) || Math.abs(y - terrain(x, z)) > 3.2) continue
    if (kind === 'street_lamp') {
      const q = Math.sin(angle),
        d = Math.cos(angle)
      cyl(x, y + 3.6, z, 0.064, 0.115, 7.6, 0x45545a, 'plain', 8)
      cyl(x, y + 0.325, z, 0.137, 0.184, 0.86, 0x48505a, 'plain', 8)
      beam([x, y + 6.99, z], [x + 1.43 * q, y + 7.29, z + d * 1.43], 0.072, steel)
      box(x + 1.41 * q, y + 7.29, z + d * 1.41, 0.407, 0.136, 0.796, metal, 'plain', angle)
      box(x + 1.41 * q, y + 7.19, z + d * 1.41, 0.36, 0.077, 0.65, 0xffebb5, 'lit', angle)
      block(x, y + 1, z, 0.19, 2, 0.19)
    } else if (kind === 'bench') bench(x, y, z, angle, 1.96, true)
    else if (kind === 'waste_basket') bin(x, y, z)
    else if (kind === 'bicycle_parking') racks(x, y, z, angle, 2, Math.floor(Math.abs(x)))
    else if (kind === 'crossing') lines.push([x, z, angle, w])
  }
  crossings(lines)
  richardBoltonPark()
  playingFields()
}
