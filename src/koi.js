// A small shoal lives below the reflecting surface. Body taper, dorsal,
// pectoral and caudal fins are geometry. A wave travels from gill to tail.
import * as T from 'three'
import { TAU, geometry, C, time, group } from './kit.js'

function fish(style) {
  const positions = [],
    faces = [],
    colours = []
  const ivory = C(0xe5dbb2),
    red = C(style === 1 ? 0xe84f18 : 0xed8230),
    dark = C(0x313844)
  function vertex(x, y, z, c, f = 1) {
    positions.push(x, y, z)
    colours.push(c.r * f, c.g * f, c.b * f)
    return positions.length / 3 - 1
  }
  const rings = [
    [0.246, 0.009, 0.01],
    [0.227, 0.035, 0.029],
    [0.198, 0.053, 0.043],
    [0.159, 0.062, 0.051],
    [0.119, 0.068, 0.057],
    [0.083, 0.069, 0.059],
    [0.037, 0.065, 0.054],
    [-0.013, 0.057, 0.049],
    [-0.072, 0.043, 0.038],
    [-0.124, 0.026, 0.027],
    [-0.162, 0.014, 0.018],
    [-0.193, 0.007, 0.013],
  ]
  const sections = 12
  for (let i = 0; i < rings.length; i++) {
    const [z, w, h] = rings[i]
    for (let j = 0; j < sections; j++) {
      const a = (j * TAU) / sections,
        y = Math.sin(a)
      const t =
        Math.sin(i * 1.736 + Math.cos(a) * 1.75 + style * 0.78) + Math.sin(i * 0.9 + Math.sin(a) * 3.44)
      const c =
        style === 0
          ? red
          : style === 3
            ? dark
            : y < -0.248 || t < -0.393
              ? ivory
              : style === 1 && t > 0.946 && i > 3
                ? dark
                : red
      const k = vertex(w * Math.cos(a), h * y, z, c, 0.796 + y * 0.323)
      if (!i) continue
      const n = i * sections + ((j + 1) % sections)
      faces.push(k, n, n - sections, k, n - sections, k - sections)
    }
  }
  function fin(anchor, points, tone) {
    const origin = vertex(...anchor, tone, 0.97)
    let last = -1
    for (const p of points) {
      const next = vertex(...p, tone, p[1] > 0.01 ? 0.87 : 0.713)
      if (last !== -1) faces.push(origin, last, next)
      last = next
    }
  }
  fin(
    [0, 0, -0.161],
    [
      [0, 0.012, -0.177],
      [0, 0.045, -0.225],
      [0, 0.054, -0.274],
      [0, 0.011, -0.256],
      [0, 0, -0.239],
      [0, -0.035, -0.273],
      [0, -0.041, -0.245],
      [0, -0.013, -0.193],
    ],
    style === 3 ? dark : red,
  )
  fin(
    [0, 0.044, 0],
    [
      [0, 0.049, 0.099],
      [0, 0.08, 0.045],
      [0, 0.061, -0.052],
      [0, 0.018, -0.13],
    ],
    style === 3 ? dark : ivory,
  )
  for (const s of [-1, 1]) {
    fin(
      [s * 0.057, -0.012, 0.097],
      [
        [s * 0.101, -0.012, 0.07],
        [s * 0.131, -0.028, 0.023],
        [s * 0.105, -0.038, 0.002],
        [s * 0.054, -0.012, 0.033],
      ],
      style === 3 ? dark : red,
    )
    fin(
      [s * 0.024, -0.021, -0.074],
      [
        [s * 0.06, -0.032, -0.118],
        [s * 0.053, -0.036, -0.136],
        [s * 0.019, -0.019, -0.11],
      ],
      style === 3 ? dark : ivory,
    )
    const eye = vertex(0.054 * s, 0.015, 0.204, dark)
    for (let i = 0; i <= 10; i++) {
      const a = (i * TAU) / 10
      const next = vertex(
        s * (0.052 - 0.005 * Math.cos(a)),
        0.014 + 0.0083 * Math.sin(a),
        0.199 + 0.009 * Math.cos(a),
        dark,
      )
      if (i) faces.push(eye, next - 1, next)
    }
  }
  return geometry(positions, faces, colours)
}

export function koi() {
  const tank = group('quad'),
    mesh = [],
    poses = new T.Object3D()
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (s) => {
    s.uniforms.clock = time
    s.vertexShader =
      'uniform float clock;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vec3 transformed=position;
      float push=sin(clock*6.27+float(gl_InstanceID)*1.476+position.z*11.752);
      float aft=clamp(.17-position.z,0.,.435);
      transformed.x+=push*aft*aft*.368;
      transformed.y+=.008*sin(clock*4.1+float(gl_InstanceID)*2.23+position.z*5.);
    `,
      )
  }
  // Keep the arcs within the water and clear of the stepped bridge.
  const pools = [
    [-26.12, -3.48, 2.8, 2.72],
    [-34.47, -7.54, 3.81, 6.29],
    [-31.19, -25.67, 5.7, 6.24],
    [-25.614, 16.425, 2.83, 3.533],
    [-33.19, 26.4, 4.33, 6.14],
  ]
  for (let style = 0; style < 4; style++) {
    const m = new T.InstancedMesh(fish(style), material, pools.length)
    m.frustumCulled = false
    mesh.push(m)
    tank.add(m)
  }
  return function swim(active) {
    const t = time.value
    for (let k = 0; k < mesh.length; k++) {
      const m = mesh[k]
      m.visible = active
      if (!active) continue
      for (let j = 0; j < pools.length; j++) {
        const [x, z, w, d] = pools[j]
        const phase = k * 0.806 + j * 1.231
        const a = t * (0.068 + j * 0.0047 + k * 0.004) + phase,
          b = a * 1.51 + j * 0.854 + k * 0.0634
        const e = w * (1 - k * 0.11),
          f = d * (1 - k * 0.117)
        poses.position.set(x + e * Math.cos(a), -0.192 - 0.021 * Math.sin(a * 2.71), z + f * Math.sin(b))
        poses.rotation.y = Math.atan2(-e * Math.sin(a), f * 1.51 * Math.cos(b))
        poses.scale.setScalar(0.967 + 0.188 * Math.cos(j * 3 + k * 0.759))
        poses.updateMatrix()
        m.setMatrixAt(j, poses.matrix)
      }
      m.instanceMatrix.needsUpdate = true
    }
  }
}
