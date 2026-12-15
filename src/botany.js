import * as T from 'three'
import { C, PI, TAU, geometry, shape, box, spot, leaves, tint, group, mat, rand, pick } from './kit.js'
import { floorAt } from './space.js'
import { courtGround } from './terraces.js'

function flowersOf(colour, variant) {
  const vertices = [],
    colours = []
  function tri(a, b, c, clr, shade = 1) {
    vertices.push(...a, ...b, ...c)
    for (let v of [0.71, 0.97, 1.073])
      colours.push(clr.r * v * shade, clr.g * v * shade, clr.b * v * shade)
  }
  const vector = (a, h, r) => [Math.cos(a) * r, h, Math.sin(a) * r]
  const plus = (a, b) => a.map((x, i) => x + b[i])
  const leaf = C([0x689340, 0x456b28, 0x4a812f, 0x60953d][variant % 4])
  const dark = C(0x2d6125)
  for (let i = 0; i < 21; i++) {
    const a = i * 2.399 + variant,
      l = 0.31 + Math.cos(i * 18) * 0.094
    const y = 0.11 + (i % 7) * 0.032,
      r = l * (1 - y * 0.82)
    const p = vector(a, 0.015, 0.022),
      mid = vector(a, y * 0.86, r * 0.64)
    const left = vector(a + 0.3, y * 0.743, r * 0.61),
      right = vector(a - 0.3, y * 0.74, r * 0.61),
      tip = vector(a, y, r)
    const base = i % 3 === 1 ? dark : leaf
    tri(p, left, mid, base, 0.61)
    tri(p, mid, right, base, 0.53)
    tri(left, mid, tip, base, 0.99)
    tri(mid, right, tip, base, 0.81)
  }
  const petal = C(colour),
    pollen = C(0xffc842),
    heart = C(0x994728)
  for (let j = 0; j < 4; j++) {
    const off = 0.258 + Math.sin(j * 8.7 + variant) * 0.071 + (j === 0 ? 0.15 : 0.034)
    const heading = j * 2.31 + variant * 0.261
    const origin = vector(heading, off, j ? 0.18 : 0.034)
    const size = 0.073 + 0.025 * Math.cos(j + variant * 0.78)
    const tilt = 0.64 * Math.cos(j * 3.6 + variant)
    function head(a, y, r) {
      const q = new T.Vector3(...vector(a, y * size, r * size))
      q.applyAxisAngle(new T.Vector3(1, 0, 0), tilt).applyAxisAngle(new T.Vector3(0, 1, 0), heading)
      return plus(origin, q.toArray())
    }
    for (let i = 0; i < 3; i++) {
      const p = vector((i * TAU) / 3, 0, 0.01),
        q = vector(((i + 1) * TAU) / 3, 0, 0.01)
      tri(p, q, plus(origin, q), dark)
      tri(p, plus(origin, q), plus(origin, p), leaf)
    }
    const n = variant % 3 === 1 ? 9 : 7
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n
      const root = head(a, -0.04, 0.154),
        l = head(a - 0.429, 0.262, 0.795),
        r = head(a + 0.429, 0.264, 0.795)
      const top = head(a, 0.246 + Math.sin(i * 8) * 0.109, 1.06)
      const mid = head(a, 0.098, 0.686)
      tri(root, l, mid, petal, 1.39)
      tri(root, mid, r, petal, 1.16)
      tri(mid, l, top, petal, 1.41)
      tri(mid, top, r, petal, 1.23)
      tri(
        head(a, 0.02, 0.294),
        head(a + TAU / n, 0.02, 0.294),
        head(a, 0.162, 0),
        variant === 1 ? heart : pollen,
        1.31,
      )
    }
  }
  return geometry(vertices, null, colours)
}

let flowersByColor
export function planting(x, y, z, w, d, n, ground) {
  flowersByColor ??= [0xed4028, 0xffaf2b, 0xc62036, 0xffdaa0, 0xef6436].map(flowersOf)
  if (ground) {
    const points = [],
      indices = []
    const nx = Math.ceil(w / 0.4),
      nz = Math.ceil(d / 0.4)
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        const u = x + w * (i / nx - 0.5),
          v = z + d * (j / nz - 0.5),
          k = points.length / 3
        points.push(u, ground(u, v) + 0.021, v)
        if (i < nx && j < nz) indices.push(k, k + 1, k + nz + 1, k + 1, k + nz + 2, k + nz + 1)
      }
    shape(geometry(points, indices), 0, 0, 0, 1, 1, 1, 0x473321, 'soil')
  } else box(x, y + 0.062, z, w, 0.12, d, 0x483128, 'soil')
  const nx = Math.max(1, Math.round(Math.sqrt((n * w) / d))),
    nz = Math.ceil(n / nx)
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const a = x + ((i + 0.5 + rand(-0.367, 0.367) - nx * 0.5) * w) / nx,
        b = z + ((j + 0.5 + rand(-0.387, 0.387) - nz * 0.5) * d) / nz
      const s = rand(0.755, 1.38),
        type = (Math.floor((i + 1) * 0.44) + Math.floor(j * 0.215) + Math.floor(rand(0, 1.8))) % 5
      const bed = ground ? ground(a, b) + 0.017 : y + 0.119
      shape(
        flowersByColor[type],
        a,
        bed,
        b,
        s,
        s * rand(0.84, 1.25),
        s,
        tint(0xffffff, rand(0.87, 1.34)),
        'petal',
        rand(0, TAU),
      )
      leaves(
        a,
        bed + 0.13,
        b,
        0.726 * s,
        0.481 * s,
        pick([0x416026, 0x5d8138, 0x456d29]),
        rand(0, TAU),
        -0.91,
        rand(-0.56, 0.56),
      )
      if (j % 2 === 0 && !ground) spot(a, bed - 0.002, b, 0.79, 0.74)
    }
}
function maple() {
  const outline = [
    [0, -0.52],
    [-0.071, -0.221],
    [-0.182, -0.334],
    [-0.138, -0.033],
    [-0.373, -0.184],
    [-0.351, -0.059],
    [-0.513, -0.019],
    [-0.399, 0.095],
    [-0.448, 0.176],
    [-0.175, 0.25],
    [-0.234, 0.342],
    [-0.025, 0.264],
    [0.009, 0.5],
    [0.034, 0.496],
    [0.018, 0.264],
  ]
  for (const [x, z] of outline.slice(1, 11).reverse()) outline.push([-x, z])
  const pt = outline.map(([x, z], i) => [x, 0.043 * (1 + Math.sin(2 * i)), z])
  const points = [0, 0.065, 0, ...pt.flat()],
    index = []
  for (let i = 0; i < pt.length; i++) index.push(0, i + 1, ((i + 1) % pt.length) + 1)
  return geometry(points, index)
}
const mapleLeaf = maple()
const autumn = [0xf5a738, 0xf0b936, 0xb24228, 0xd0641c, 0xb94b20, 0xd3a03f]
export function fallen() {
  const art = (x, z) =>
    (Math.abs(x - 38.488) < 1.62 && Math.abs(z + 6.841) < 1.375) ||
    Math.hypot(x + 4.83, z + 10.82) < 1.247
  function leaf(x, z, w) {
    if (art(x, z) || (x < -21.99 && x > -39.4 && z > -36.62 && z < 35.46)) return
    const y = floorAt(x, z)
    if (y < -0.1) return
    shape(mapleLeaf, x, y + 0.012, z, w, w, w, pick(autumn), 'drift', rand(0, TAU))
  }
  for (let i = 0; i < 1054; i++) leaf(rand(-49, 49), rand(-46, 46), rand(0.072, 0.184))
  for (let [x, z] of [
    [-46, -29],
    [-45, -21],
    [-21, 6],
    [-21, 14],
    [6, -13],
    [41, 31],
    [37, 21],
    [32, 26],
    [-38, 39],
  ]) {
    const count = x === -21 ? 58 : 138
    for (let i = 0; i < count; i++) {
      const a = i * 2.3815,
        d = rand(0.16, x === -21 ? 4.57 : 9.53)
      leaf(x + Math.sin(a) * d, z + Math.cos(a) * d, rand(0.077, 0.175))
    }
  }
  // Short clusters of grass are densest at eye-level path edges.
  const blade = geometry([
    -0.135, 0, 0, 0.135, 0, 0, 0.21, 1, 0.36, -0.321, 0.01, 0.27, -0.184, 0.01, 0.24, -0.646, 0.763,
    -0.14, 0.374, 0, -0.291, 0.605, 0, -0.174, 0.853, 0.787, 0.135,
  ])
  for (let i = 0; i < 26100; i++) {
    const near = i < 5100
    const x = near ? rand(-21.807, -18.2) : rand(-49.76, 49.68),
      z = near ? rand(-26, 32) : rand(-47.39, 47.37)
    if (x > -40.1 && x < -21.38 && z > -37.21 && z < 36.03) continue
    const y = floorAt(x, z)
    if (art(x, z) || Math.abs(y - courtGround(x, z)) > 0.021 || (x < -13 && x > -20.2 && z > 7.3))
      continue
    const s = rand(0.019, 0.084)
    shape(
      blade,
      x,
      y - 0.01,
      z,
      s,
      s * 0.759,
      s,
      pick([0x5e7d39, 0x889d53, 0x6c873d, 0x96ac59, 0xc1bb67]),
      'drift',
      rand(0, TAU),
    )
  }
}
export function wind() {
  const groupNode = group('wind')
  const falling = new T.InstancedMesh(mapleLeaf, mat('drift'), 121)
  const obj = new T.Object3D()
  falling.castShadow = false
  falling.frustumCulled = false
  groupNode.add(falling)
  const motions = []
  for (let [x, y, z, n] of [
    [-46, 9.7, -26, 37],
    [5, 5.8, -13, 12],
    [36, 11, 27, 25],
    [31, 9, -20, 15],
    [-22, 5, 19, 7],
    [-111, 6, 4, 9],
    [-252, 5, 0, 12],
  ]) {
    for (let i = 0; i < n; i++) {
      const u = x + rand(-5, 6),
        v = z + rand(-7, 7)
      const ground = floorAt(u, v)
      falling.setColorAt(motions.length, C(pick(autumn)))
      motions.push({
        x: u,
        y,
        z: v,
        h: ground,
        s: rand(0.069, 0.17),
        rate: rand(0.55, 1.05),
        phase: rand(0, 24),
      })
    }
  }
  falling.count = motions.length
  return (t, on) => {
    groupNode.visible = on
    if (!on) return
    for (let i = 0; i < motions.length; i++) {
      const q = motions[i],
        f = (t * q.rate + q.phase) % (q.y + 3.73),
        h = q.y - f
      const size = q.s * clamp01(h * 2.69) * clamp01(f * 2.76)
      obj.position.set(
        q.x + Math.sin(f * 1.59) * 1.2 + f * 0.196,
        q.h + h,
        q.z + Math.sin(f * 2 + 0.56 * q.phase) * 0.97,
      )
      obj.rotation.set(f * 1.24, q.phase + f * 1.67, 0.44 + Math.sin(f * 2.87))
      obj.scale.setScalar(size)
      obj.updateMatrix()
      falling.setMatrixAt(i, obj.matrix)
    }
    falling.instanceMatrix.needsUpdate = true
  }
}
const clamp01 = (n) => Math.min(1, Math.max(0, n))
