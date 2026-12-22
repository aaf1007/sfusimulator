import * as T from 'three'
import {
  box,
  wall,
  sign,
  beam,
  PI,
  TAU,
  cyl,
  metal,
  glass,
  spot,
  layer,
  group,
  time,
  canvasMap,
  stone,
  lightStone,
} from './kit.js'
import { block } from './space.js'
import { benches, deciduous, flowers, hedge, bin } from './garden.js'

// 2021 orthophoto: 32 roof bays between approximately -220.38 and
// -131.27 m, with a half-bay glazing bar. The two end trusses are open.
const centre = -175.825,
  left = -220.38,
  length = 89.11,
  depth = 38.94
const z0 = 0.67,
  bottom = 4.442,
  roof = 7.414,
  bay = length / 32
const concrete = 0xbcb8b0,
  light = 0xd8d3c6,
  paleSteel = 0xb9c0be
const cedar = 0x905c3a,
  frame = 0x413d38,
  platform = -5.08

export function canopy() {
  const span = depth / 22
  box(centre, roof, z0, length, 0.046, depth, 0xb5c3c3, 'mallGlass')
  for (let j = 0; j <= 22; j++) {
    const z = z0 + (j - 11) * span
    box(centre, roof + 0.04, z, length + 0.23, 0.138, 0.092, 0x857d6d)
    box(centre, bottom + 0.134, z, length + 0.077, 0.056, 0.049, 0x918a81, 'plain')
    for (let side of [-1, 1]) {
      const x = centre + side * (length / 2 + 0.063)
      const u = z + span * 0.5
      if (j < 22) {
        for (let k of [0, 1])
          beam([x, bottom, z + k * span], [x, roof, u], 0.047, 0xd4cfc3, 'plain', 0.047, 6)
        beam([x, bottom, u], [x, roof, u], 0.025, paleSteel)
      }
      beam([x, bottom - 0.03, z], [x, roof + 0.097, z], 0.035, metal)
      box(x, bottom + 0.008, z, 0.179, 0.201, 0.237, 0x52433b, 'plain')
      box(x, roof - 0.129, z, 0.234, 0.227, 0.071, 0x473f30, 'plain')
    }
  }
  for (let i = 0; i <= 32; i++) {
    const x = left + i * bay
    // Two parallel timber chords cradle each steel web. The fittings
    // repeat along the inside valance and remain visible from the stairs.
    box(x, roof + 0.089, z0, 0.146, 0.201, depth + 0.18, paleSteel)
    box(x, roof - 0.139, z0, 0.238, 0.282, depth + 0.12, cedar, 'cedar')
    if (i < 32) {
      box(x + bay / 2, roof + 0.053, z0, 0.094, 0.158, depth + 0.084, paleSteel)
      box(x + bay / 2, roof - 0.082, z0, 0.097, 0.189, depth + 0.018, 0x725138, 'cedar')
      box(x + bay / 2, bottom + 0.232, z0, 0.098, 0.121, depth - 0.18, 0x674535, 'cedar')
    }
    for (let s of [-1, 1]) {
      box(x + s * 0.106, bottom, z0, 0.13, 0.307, depth - 0.176, cedar, 'cedar')
      box(x + s * 0.106, bottom - 0.158, z0, 0.132, 0.02, depth - 0.182, 0x663e28, 'cedar')
    }
    for (let j = 0; j < 22; j++) {
      const z = z0 + (j - 11) * span
      const ap = z + 0.5 * span
      for (let v of [z, z + span])
        beam([x, bottom + 0.062, v], [x, roof - 0.218, ap], 0.028, 0xbdbdb4, 'plain', 0.028, 5)
      beam([x, bottom + 0.043, z], [x, roof - 0.106, z], 0.022, paleSteel, 'plain', 0.022, 5)
      box(x, bottom + 0.018, z, 0.38, 0.194, 0.085, 0x928c84, 'plain')
      if (i < 32 && j % 3 === 1) {
        box(x + bay / 2, bottom + 0.196, z, bay, 0.055, 0.071, paleSteel, 'plain')
        if (i % 2 === 0)
          beam([x, bottom + 0.17, z], [x + bay, roof - 0.16, z], 0.027, paleSteel, 'plain', 0.027, 5)
      }
    }
    for (let s of [-1, 1]) {
      const z = z0 + 0.5 * depth * s
      if (i < 32) beam([x, bottom, z], [x + bay, roof, z], 0.051, paleSteel)
      box(x, bottom - 0.081, z, 0.35, 0.319, 0.256, 0x765139, 'cedar')
      box(x, bottom - 0.284, z, 0.24, 0.237, 0.181, paleSteel, 'plain')
      box(x, bottom - 0.373, z, 0.063, 0.11, 0.061, 0x624f3b, 'plain')
    }
    if (i % 2)
      for (let j = -2; j <= 2; j++) {
        const z = z0 + j * 4.404
        box(x, 4.166, z, 0.203, 0.081, 1.128, 0x585850, 'plain')
        box(x, 4.117, z, 0.134, 0.029, 1.048, 0xffefd0, 'lit')
      }
  }
  // Suspended centre catwalk with three banks of speaker cabinets.
  for (let dz of [-0.553, 0.553]) {
    box(centre, 4.629, dz, 87.9, 0.261, 0.093, 0x746e60, 'plain')
    box(centre, 5.419, dz, 87.9, 0.074, 0.067, 0x726358, 'plain')
    for (let i = 0; i < 40; i++)
      box(left + 1.723 + 2.192 * i, 5.031, dz, 0.028, 0.792, 0.038, metal, 'plain')
  }
  for (let i = 0; i < 261; i++) {
    const x = left + 0.908 + i * 0.335
    box(x, 4.573, 0, 0.186, 0.119, 1.037, 0x706b65, 'plain')
  }
  for (let dx of [-30.11, 0, 30.11]) {
    const x = centre + dx
    box(x, 3.45, -0.019, 1.519, 1.63, 1.783, 0x222428, 'plain')
    for (let s of [-1, 1])
      for (let j = 0; j < 4; j++) {
        box(x + s * 0.768, 2.872 + 0.368 * j, -0.017, 0.139, 0.339, 1.728, 0x35363a, 'plain')
        box(x + s * 0.837, 2.871 + 0.368 * j, -0.017, 0.017, 0.295, 1.569, 0x1e2024, 'plain')
      }
  }
}

const flagCloth = canvasMap(208, 375, (c) => {
  c.fillStyle = '#b21832'
  c.fillRect(0, 0, 208, 375)
  c.translate(79, 190)
  c.rotate(-PI * 0.48)
  c.fillStyle = '#f9efec'
  c.font = 'bold 107px Arial'
  c.fillText('SFU', -102, 44)
})
function flagBank(flags, x, z) {
  // Five short, fanned poles per pier. The flags use simplified artwork.
  for (let k = -2; k <= 2; k++) {
    const a = k * 0.429,
      h = 2.474 - 0.069 * Math.abs(k)
    const u = Math.sin(a),
      v = Math.cos(a)
    const start = [x + 0.119 * u, 0.891, z + 0.092 * v],
      end = [x + 0.886 * u, h, z + 0.886 * v]
    beam(start, end, 0.022, 0x45423e)
    cyl(end[0], end[1] + 0.027, end[2], 0.046, 0.047, 0.079, 0xe0c585, 'plain', 8)
    const tilt = 0.931 + 0.22 * Math.cos(x + 2 * k)
    const matrix = new T.Matrix4().makeRotationY(-PI / 2 + a + tilt * 0.13)
    matrix.setPosition(end[0], h - 0.052, end[2])
    flags.push({ matrix, offset: k * 1.76 + x * 0.329 })
  }
}

// Send one bank of cloth to each pass. The flag and its shadow use the same
// wind equation, without rebuilding or uploading the vertices every frame.
function raiseFlags(flags) {
  const cloth = new T.PlaneGeometry(0.831, 1.768, 6, 12)
  cloth.translate(0.4155, -0.884, 0)
  const offsets = Float32Array.from(flags, (flag) => flag.offset)
  cloth.setAttribute('windOffset', new T.InstancedBufferAttribute(offsets, 1))
  const fabric = new T.MeshLambertMaterial({ map: flagCloth, side: T.DoubleSide })
  const mesh = new T.InstancedMesh(cloth, fabric, flags.length)
  flags.forEach(({ matrix }, i) => mesh.setMatrixAt(i, matrix))
  mesh.castShadow = mesh.receiveShadow = true
  mesh.computeBoundingSphere()
  mesh.boundingSphere.radius += 0.6
  mesh.customDepthMaterial = new T.MeshDepthMaterial()
  function flutter(shader) {
    shader.uniforms.clock = time
    shader.vertexShader =
      'uniform float clock; attribute float windOffset;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        float u = position.x, v = -position.y;
        float q = clock * 1.897 + windOffset;
        float s = 0.235 + v * 0.359;
        float ripple = sin(q - u * 4.0 + v * 3.5);
        float fold = 0.117 * sin(u * 15.0 + v * 1.15 + q * 0.412);
        vec3 transformed = vec3(
          u * (0.381 + 0.335 * s) + v * 0.167 + 0.133 * s * ripple,
          -v + 0.134 * u * cos(q * 0.766 + u * 5.0),
          u * 0.371 * sin(q + v * 1.93) + fold + v * 0.074 * sin(q * 0.715)
        );
      `,
      )
  }
  fabric.onBeforeCompile = mesh.customDepthMaterial.onBeforeCompile = flutter
  group('mall').add(mesh)
}

export function colonnades() {
  const flags = []
  const origin = -175.173,
    span = 8.2296,
    pitch = span / 6
  for (let d of [-1, 1]) {
    const north = d < 0,
      face = north ? -12.025 : 12.212
    const start = north ? -218.2 : -221.47
    const end = north ? -132.204 : -131.834
    const width = end - start,
      mid = (end + start) / 2
    const beamZ = face + d * 1.124
    box(mid, 4.161, beamZ, width, 0.564, 2.18, light, 'aggregate')
    box(mid, 0.41, beamZ, width, 1.02, 2.16, concrete, 'aggregate')
    box(mid, 0.782, face, width, 0.098, 0.158, light, 'plain')
    box(mid, 0.128, face, width, 0.15, 0.178, 0xaa9c82, 'plain')
    box(mid, -0.146, face + d * 2.905, width, 0.388, 5.984, 0xa79982, 'soffit')
    for (let j = 0; j < 14; j++) {
      const x = start + 1.176 + j * 6.39
      box(x, -0.382, face + d * 2.674, 3.043, 0.078, 0.311, 0xffddaf, 'lit')
    }
    for (let i = -31; i <= 31; i++) {
      const x = origin + i * pitch
      const main = (i + 33) % 6 === 0
      // Narrow fins above the arcade and a second line of piers set
      // back from the six freestanding standards by the library.
      const w = main ? 0.359 : 0.173
      box(x, 2.417, face + d * 1.046, w, 3.138, 2.176, light, 'aggregate')
      box(x, 2.423, face - d * 0.091, w * 0.75, 3.064, 0.103, 0xd2c9b6, 'plain')
      box(x, 1.039, face + d * 0.838, w + 0.041, 0.276, 1.947, concrete, 'aggregate')
      if (i < 31) {
        const u = x + pitch / 2
        if (!north || i < -19 || i > 20)
          box(u, 2.344, face + d * 1.946, pitch, 3.017, 0.199, glass, 'glass')
        else box(u, 2.497, face + d * 1.975, pitch, 3.138, 0.16, concrete, 'aggregate')
        box(u, 3.572, face + d * 0.559, 0.374, 0.648, 0.742, metal, 'plain')
      }
      if (north) {
        const inDoor = Math.abs(x - origin) < 4.364
        if (!inDoor) box(x, -1.633, -16.096, w + 0.041, 2.587, 2.04, concrete, 'aggregate')
        if (!inDoor && i % 3 === 0) wall(x, -3.726, -16.38, 0.353, 2.864, 1.019, concrete)
        if (!inDoor && i < 31)
          box(x + pitch / 2, -2.514, -16.423, pitch + 0.148, 0.534, 1.262, light, 'aggregate')
      } else if (main && Math.abs(x + 145) > 3.1 && Math.abs(x + 202) > 3.1) {
        wall(x, -2.874, face + d * 4.434, 0.496, 4.538, 0.831, concrete)
      }
      if (main && Math.abs(i) < 18 && north) {
        wall(x, -2.432, face, 0.412, 5.317, 0.721, light, 'aggregate')
        box(x, -2.412, face + 0.371, 0.224, 5.23, 0.081, concrete)
        box(x, 0.101, face, 0.923, 0.671, 1.838, concrete)
        box(x, 2.357, face + 0.092, 2.71, 3.145, 0.283, concrete, 'aggregate')
        box(x, -4.921, face, 0.479, 0.314, 0.782, 0xc2c1b9)
        flagBank(flags, x, face + 0.323)
      }
      if (main && Math.abs(i) > 24) {
        // Solid end bays flanking the stage and the west steps.
        box(x, 2.416, face + d * 0.07, 3.164, 3.043, 0.253, concrete, 'aggregate')
        wall(x, -2.4, face + d * 0.215, 0.503, 5.233, 1.281, concrete)
      }
    }
    box(mid, 4.516, face + d * 1.434, width, 0.061, 2.713, light, 'aggregate')
    for (let j = 0; j < 3; j++)
      box(mid, 0.913, face + d * (0.782 + j * 0.436), width, 0.142, 0.058, metal, 'plain')
  }
  raiseFlags(flags)
}
