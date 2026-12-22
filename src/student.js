import { rider } from './riding.js'
import { gait } from './gait.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { PI, TAU, C, mat, night } from './kit.js'
import { clamp, overheadHeight } from './space.js'

export const standingEye = 1.55
export const seatedEye = 1.22
export const seatedTag = 1.63

// Under a balcony the normal label anchor can sit inside the slab.
// Allow the same headroom for the label and the camera that frames it.
export function tagHeight(pose, x, y, z) {
  if (pose.mode === 2) return y + seatedTag
  const top = y + 2.034
  if (pose.level || pose.mode === 1) return top
  return clamp(overheadHeight(x, y, z, 0.16) - 0.16, y + 1.79, top)
}

export const outfits = {
  hoodie: ['#c31231', '#214a66', '#5c7364', '#ffbc40', '#d9d1bd', '#302f3b', '#9978ae', '#f2a78d'],
  skin: ['#f7c499', '#d69b75', '#ac6443', '#744031', '#562f29', '#f4d8bc'],
  hair: ['#241b20', '#573520', '#a15732', '#dbab69', '#747074', '#77334a'],
  style: ['Waves', 'Bob', 'Curls', 'Bun', 'Cap', 'Toque'],
  pack: ['Ink', 'Sand', 'Forest', 'None'],
  glasses: ['Off', 'On'],
  headphones: ['Off', 'Graphite', 'Ivory', 'Crimson'],
  scarf: ['None', 'Varsity', 'Frost', 'Pine'],
  pants: ['#333848', '#665843', '#677e98', '#2f554c', '#1c1d21'],
  shoes: ['#faf2df', '#252a2f', '#b82032', '#2c647a', '#edb446'],
}
export const defaults = {
  hoodie: 0,
  skin: 1,
  hair: 0,
  style: 0,
  pack: 0,
  glasses: 0,
  pants: 0,
  shoes: 0,
  headphones: 0,
  scarf: 0,
}
export function clothing(raw) {
  const r = { ...defaults }
  if (raw) for (const k in r) if (Number.isInteger(raw[k]) && outfits[k][raw[k]] != null) r[k] = raw[k]
  return r
}
const cloth = new T.MeshLambertMaterial({ vertexColors: true })
cloth.onBeforeCompile = (shader) => {
  shader.uniforms.uNight = night
  shader.fragmentShader =
    'uniform float uNight;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    float rim=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
    outgoingLight+=diffuseColor.rgb*(.09+.21*rim)*(1.-.25*uNight)+vec3(.06,.048,.032)*rim;
    outgoingLight+=vec3(.031,.048,.087)*uNight*(rim+.106);
    #include <opaque_fragment>`,
    )
}
cloth.customProgramCacheKey = () => 'character'
const colors = [0x282e39, 0xb59769, 0x284f48]
const Y = new T.Vector3(0, 1, 0)
function build(simplified) {
  let bucket = []
  function mesh(g, col, x, y, z, pitch = 0, yaw = 0, roll = 0) {
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ')))
    g.translate(x, y, z)
    const k = C(col),
      a = []
    const p = g.index ? g.toNonIndexed() : g
    for (let i = 0; i < p.attributes.position.count; i++) a.push(k.r, k.g, k.b)
    p.setAttribute('color', new T.Float32BufferAttribute(a, 3))
    p.deleteAttribute('uv')
    bucket.push(p)
  }
  function ball(x, y, z, rx, ry, rz, c, roll = 0, pitch = 0, yaw = 0) {
    let g = new T.SphereGeometry(1, simplified ? 6 : 12, simplified ? 4 : 8)
    g.scale(rx, ry, rz)
    mesh(g, c, x, y, z, pitch, yaw, roll)
  }
  function soft(x, y, z, w, h, d, r, c, roll = 0, pitch = 0, yaw = 0) {
    let g = r && !simplified ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d)
    mesh(g, c, x, y, z, pitch, yaw, roll)
  }
  function rod(a, b, r, c, end = r, n = simplified ? 5 : 8) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a))
    const g = new T.CylinderGeometry(end, r, v.length(), n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, v.normalize()))
    mesh(g, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
  }
  function hoop(x, y, z, r, k, color) {
    mesh(new T.TorusGeometry(r, k, 6, 18), color, x, y, z)
  }
  // Elliptical cross-sections are given from bottom to top. A crease can be
  // positioned explicitly at a cuff instead of stretching a primitive limb.
  function surface(rows, col, n = simplified ? 7 : 15, form = 0.91) {
    const a = [],
      faces = []
    const power = (t) => Math.sign(t) * Math.pow(Math.abs(t), form)
    for (let j = 0; j < rows.length; j++) {
      const [y, w, d, z = 0, x = 0] = rows[j]
      for (let i = 0; i < n; i++) {
        const t = (TAU * i) / n,
          k = j * n + i,
          b = j * n + ((i + 1) % n)
        a.push(x + w * power(Math.sin(t)), y, z + d * power(Math.cos(t)))
        if (j) faces.push(k - n, b - n, k, b - n, b, k)
      }
    }
    const off = (rows.length - 1) * n
    for (let i = 1; i < n - 1; i++) faces.push(0, i + 1, i, off, off + i, off + i + 1)
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(a, 3))
    g.setIndex(faces)
    g.computeVertexNormals()
    mesh(g, col, 0, 0, 0)
  }
  function bone(parent, x, y, z, name) {
    const g = mergeGeometries(bucket)
    for (const a of bucket) a.dispose()
    bucket = []
    const m = new T.Mesh(g, cloth)
    m.name = name
    m.position.set(x, y, z)
    m.castShadow = true
    m.receiveShadow = true
    parent.add(m)
    return m
  }
  return { ball, soft, rod, hoop, surface, bone, mesh }
}

export function student(options = defaults, simplified = false) {
  const opt = clothing(options),
    { ball, soft, rod, hoop, surface, bone, mesh } = build(simplified),
    root = new T.Group()
  const shade = (color, v) => C(color).multiplyScalar(v)
  const { style, glasses } = opt,
    skin = outfits.skin[opt.skin],
    hair = outfits.hair[opt.hair]
  const coat = outfits.hoodie[opt.hoodie],
    trim = shade(coat, 0.61),
    stitch = shade(coat, 1.22)
  const dark = 0x191e2a,
    pants = outfits.pants[opt.pants],
    cuff = shade(pants, 0.55),
    sole = 0xd8cdb7,
    white = 0xfaf2df,
    black = 0x16131b,
    steel = 0xb6bfc4
  const pack = colors[opt.pack]
  surface(
    [
      [-0.124, 0.154, 0.109, 0.012],
      [-0.071, 0.183, 0.118, 0.014],
      [0.06, 0.185, 0.127],
      [0.111, 0.145, 0.096],
    ],
    pants,
  )
  const hips = bone(root, 0, 0.927, 0, 'hips')
  surface(
    [
      [-0.025, 0.191, 0.132],
      [0.051, 0.204, 0.147],
      [0.074, 0.209, 0.157],
      [0.16, 0.202, 0.144],
      [0.29, 0.199, 0.14],
      [0.376, 0.221, 0.132],
      [0.432, 0.207, 0.111],
      [0.485, 0.098, 0.094],
    ],
    coat,
  )
  surface(
    [
      [-0.04, 0.188, 0.13],
      [-0.022, 0.193, 0.135],
      [0.018, 0.197, 0.14],
    ],
    trim,
  )
  rod([0, 0.434, 0], [0, 0.573, 0], 0.077, shade(skin, 0.79), 0.068)
  // Gathered hood, collar, handwarmer pocket, drawstrings.
  ball(0, 0.441, 0.092, 0.217, 0.103, 0.138, trim, 0, 0.31)
  ball(0, 0.482, 0.112, 0.203, 0.081, 0.122, coat, 0, 0.31)
  ball(0, 0.525, 0.098, 0.142, 0.041, 0.081, shade(coat, 0.47), 0, 0.34)
  for (let s of [-1, 1]) {
    ball(0.112 * s, 0.451, -0.006, 0.073, 0.063, 0.142, coat, s * 0.117, -0.28)
    if (!simplified) {
      rod([0.057 * s, 0.43, -0.105], [0.039 * s, 0.314 + 0.023 * s, -0.143], 0.0051, white)
      rod([0.039 * s, 0.318 + 0.023 * s, -0.143], [0.039 * s, 0.301 + 0.023 * s, -0.143], 0.0064, steel)
    }
  }
  if (!simplified) {
    soft(0, 0.124, -0.132, 0.255, 0.127, 0.047, 0.022, shade(coat, 0.94))
    for (let s of [-1, 1]) rod([0.129 * s, 0.095, -0.154], [0.084 * s, 0.181, -0.149], 0.0057, trim)
  }
  function lettering(x, y, z, w, col, s = 1) {
    const d = w / 17
    for (const [i, j, h, v] of [
      [0, 6, 5, 1],
      [0, 3, 1, 3],
      [0, 3, 5, 1],
      [4, 0, 1, 3],
      [0, 0, 5, 1],
      [6, 0, 1, 7],
      [6, 6, 5, 1],
      [6, 3, 4, 1],
      [12, 1, 1, 6],
      [16, 1, 1, 6],
      [12, 0, 5, 1],
    ]) {
      soft(x + s * (i + h / 2 - 8.5) * d, y + (j + v / 2 - 3.5) * d, z, h * d, v * d, 0.0021, 0, col)
    }
  }
  if (!simplified) lettering(-0.102, 0.328, -0.136, 0.075, white, -1)
  if (pack) {
    const stripe = shade(pack, 1.53),
      edge = shade(pack, 0.45)
    for (let s of [-1, 1]) {
      rod([s * 0.154, 0.444, 0.139], [s * 0.165, 0.453, -0.066], 0.033, pack)
      rod([s * 0.165, 0.453, -0.066], [s * 0.168, 0.312, -0.108], 0.032, pack)
      rod([s * 0.168, 0.312, -0.108], [s * 0.197, 0.119, 0.03], 0.031, pack)
      rod([s * 0.197, 0.119, 0.03], [s * 0.123, 0.043, 0.16], 0.025, pack)
      if (!simplified) soft(s * 0.177, 0.279, -0.101, 0.059, 0.038, 0.062, 0.006, edge, 0, -0.535)
    }
    soft(0, 0.223, 0.193, 0.353, 0.475, 0.196, 0.081, pack)
    soft(0, 0.131, 0.284, 0.321, 0.186, 0.091, 0.038, stripe)
    soft(0, 0.112, 0.326, 0.293, 0.025, 0.008, 0.003, edge)
    soft(0, 0.017, 0.233, 0.353, 0.098, 0.173, 0.041, edge)
    if (!simplified) {
      soft(0, 0.405, 0.227, 0.334, 0.158, 0.126, 0.049, stripe)
      soft(0, 0.359, 0.289, 0.289, 0.013, 0.009, 0.005, edge)
      soft(-0.096, 0.339, 0.297, 0.014, 0.043, 0.006, 0.002, steel, 0.13)
      soft(0.111, 0.099, 0.343, 0.013, 0.051, 0.006, 0.003, steel, -0.31)
      for (let s of [-1, 1]) {
        rod([s * 0.046, 0.452, 0.197], [s * 0.041, 0.511, 0.179], 0.0115, edge)
        soft(s * 0.181, 0.115, 0.202, 0.02, 0.157, 0.114, 0.008, pack)
      }
      rod([-0.04, 0.511, 0.179], [0.04, 0.511, 0.179], 0.0115, edge)
      rod([0.176, 0.135, 0.191], [0.176, 0.276, 0.191], 0.034, 0xb6c3bc)
      rod([0.176, 0.279, 0.191], [0.176, 0.302, 0.191], 0.026, edge)
      soft(-0.168, 0.121, 0.207, 0.062, 0.145, 0.136, 0.02, stripe)
      soft(0.168, 0.121, 0.207, 0.062, 0.145, 0.136, 0.02, stripe)
      soft(-0.073, 0.16, 0.332, 0.093, 0.054, 0.009, 0.006, 0xc0102f)
      lettering(-0.073, 0.161, 0.338, 0.08, white)
      rod([0.095, 0.167, 0.325], [0.095, 0.167, 0.343], 0.017, 0xf2ba4a, 0.017, 12)
      rod([0.063, 0.181, 0.326], [0.063, 0.181, 0.345], 0.011, 0x89ded2, 0.011, 12)
      for (let i = -5; i <= 5; i++)
        soft(i * 0.023, 0.224, 0.309, 0.013, 0.003, 0.006, 0, shade(stripe, 1.33))
    }
  }
  if (opt.scarf) {
    const knit = [null, 0xac1533, 0x8ab7d1, 0x1a5a4c][opt.scarf]
    const border = opt.scarf === 2 ? 0x223855 : white
    // Use the hood as the back of the loop. The long end follows the torso
    // when leaning over the handlebars or gesturing.
    soft(-0.085, 0.335, -0.156, 0.093, 0.268, 0.035, 0.012, knit, -0.076, -0.06)
    for (const y of [0.225, 0.248]) soft(-0.091, y, -0.181, 0.094, 0.01, 0.004, 0.001, border, -0.076)
    for (let i = -3; i <= 3; i++)
      rod(
        [-0.093 + i * 0.013, 0.212, -0.163],
        [-0.093 + i * 0.013, 0.18 + 0.003 * (i % 2), -0.167],
        0.004,
        knit,
      )
    surface(
      [
        [0.412, 0.14, 0.143, -0.015],
        [0.437, 0.185, 0.169, -0.011],
        [0.473, 0.179, 0.168, -0.01],
      ],
      knit,
    )
    surface(
      [
        [0.457, 0.17, 0.16, -0.009],
        [0.478, 0.19, 0.164, -0.008],
        [0.492, 0.184, 0.156, -0.009],
      ],
      border,
    )
    surface(
      [
        [0.49, 0.181, 0.15, -0.006],
        [0.516, 0.167, 0.143, -0.004],
        [0.535, 0.123, 0.115, -0.005],
      ],
      knit,
    )
  }
  const torso = bone(hips, 0, 0.004, 0, 'torso')
  surface(
    [
      [-0.006, 0.055, 0.069, -0.028],
      [0.025, 0.087, 0.088, -0.027],
      [0.078, 0.112, 0.117, -0.014],
      [0.127, 0.123, 0.126, -0.008],
      [0.188, 0.122, 0.115],
      [0.244, 0.087, 0.085],
      [0.272, 0.049, 0.052],
    ],
    skin,
    simplified ? 9 : 20,
    0.83,
  )
  for (let s of [-1, 1]) {
    ball(s * 0.121, 0.098, 0, 0.021, 0.032, 0.021, shade(skin, 0.84))
    if (simplified) {
      ball(s * 0.05, 0.109, -0.129, 0.0102, 0.0137, 0.0064, black)
      rod([s * 0.029, 0.141, -0.131], [s * 0.069, 0.143, -0.12], 0.0046, shade(hair, 0.56), 0.0043)
      rod([s * 0.021, 0.049, -0.125], [0, 0.044, -0.129], 0.0029, 0x6c3d37)
    }
    if (!simplified) {
      rod([s * 0.029, 0.137, -0.131], [s * 0.071, 0.142, -0.121], 0.006, shade(hair, 0.65), 0.0049)

      if (glasses) {
        hoop(s * 0.053, 0.111, -0.139, 0.037, 0.0037, dark)
        rod([s * 0.089, 0.112, -0.139], [s * 0.122, 0.112, -0.014], 0.0039, dark)
      }
    }
  }
  if (!simplified) {
    ball(0, 0.085, -0.133, 0.012, 0.015, 0.012, shade(skin, 0.86))
    rod([-0.024, 0.047, -0.126], [0.005, 0.043, -0.13], 0.003, 0x6c3d37)
    rod([0.005, 0.043, -0.13], [0.022, 0.05, -0.126], 0.0027, 0x6c3d37)
    if (glasses) rod([-0.018, 0.113, -0.141], [0.018, 0.113, -0.141], 0.003, dark)
  }
  // Distinct silhouettes are retained even in the low-detail pedestrian meshes.
  ball(0, 0.183, 0.024, 0.141, 0.129, 0.14, hair)
  ball(0, 0.124, 0.069, 0.125, 0.106, 0.087, hair)
  for (let s of [-1, 1]) ball(s * 0.111, 0.156, -0.018, 0.028, 0.059, 0.059, hair, s * -0.28)
  if (style === 0 || style === 2) {
    for (let i = 0; i < (simplified ? 7 : style === 2 ? 30 : 14); i++) {
      const t = i * 2.4,
        f = i / (style === 2 ? 30 : 14),
        b = Math.sqrt(1 - f * f)
      ball(
        Math.sin(t) * 0.115 * b,
        0.204 + 0.099 * f + Math.sin(i * 4.44) * 0.018,
        Math.cos(t) * 0.119 * b,
        0.052,
        0.051,
        0.061,
        shade(hair, 0.74 + (0.48 * (i % 4)) / 3),
        t,
        0.3,
        t,
      )
    }
    if (style === 0)
      for (let j = -2; j < 3; j++)
        ball(
          0.046 * j,
          0.213 + 0.012 * j,
          -0.102 + 0.005 * j * j,
          0.046,
          0.079,
          0.044,
          shade(hair, 1.11),
          0.69,
          0.095,
        )
  } else if (style === 1 || style === 3) {
    for (let s of [-1, 1]) {
      ball(s * 0.064, 0.226, -0.064, 0.062, 0.088, 0.076, hair, s * 0.83, 0.22)
      ball(s * 0.117, 0.145, 0.017, 0.038, 0.114, 0.101, hair, -s * 0.096)
    }
    if (style === 1) {
      ball(0, 0.077, 0.071, 0.148, 0.176, 0.106, hair)
      for (let q of [-1, 1]) ball(q * 0.128, 0.043, -0.021, 0.034, 0.133, 0.084, hair, 0.099 * q)
    } else {
      ball(0, 0.263, 0.128, 0.086, 0.095, 0.094, hair)
      ball(0, 0.207, 0.121, 0.076, 0.019, 0.071, trim)
    }
  } else if (style === 4) {
    ball(0, 0.224, 0.005, 0.144, 0.105, 0.153, coat)
    ball(0, 0.198, -0.124, 0.128, 0.014, 0.128, trim, 0, -0.115)
    ball(0, 0.329, 0, 0.013, 0.011, 0.012, trim)
    if (!simplified) lettering(0, 0.244, -0.146, 0.077, white, -1)
  } else {
    ball(0, 0.245, 0.015, 0.148, 0.126, 0.161, coat)
    surface(
      [
        [0.139, 0.148, 0.162, 0.011],
        [0.205, 0.149, 0.164, 0.011],
        [0.218, 0.14, 0.154, 0.01],
      ],
      trim,
    )
    ball(0, 0.368, 0.017, 0.045, 0.044, 0.047, trim)
    soft(0, 0.178, -0.152, 0.054, 0.035, 0.003, 0.001, white)
  }
  if (opt.headphones) {
    const shell = [null, 0x323b49, white, 0xbe183b][opt.headphones]
    const arch = new T.TorusGeometry(0.176, 0.012, 6, 22, PI)
    arch.scale(1, style === 5 ? 1.42 : style === 4 ? 1.2 : 1.296, 1.9)
    mesh(arch, shell, 0, 0.132, 0.006)
    for (const s of [-1, 1]) {
      rod([s * 0.177, 0.154, 0], [s * 0.177, 0.091, 0], 0.012, steel)
      ball(s * 0.145, 0.099, 0, 0.03, 0.064, 0.06, dark)
      rod([s * 0.161, 0.099, 0], [s * 0.19, 0.099, 0], 0.06, shell, 0.052, 18)
      rod([s * 0.188, 0.099, 0], [s * 0.193, 0.099, 0], 0.041, steel, 0.04, 18)
      rod([s * 0.192, 0.099, 0], [s * 0.198, 0.099, 0], 0.035, shell, 0.031, 18)
    }
  }
  const head = bone(torso, 0, 0.513, -0.009, 'head')
  let eyes
  if (!simplified) {
    for (let s of [-1, 1]) {
      ball(s * 0.05, 0, -0.127, 0.0086, 0.0126, 0.0045, black)
      ball(0.002 + s * 0.05, 0.005, -0.131, 0.0023, 0.0027, 0.0021, white)
    }
    eyes = bone(head, 0, 0.109, 0, 'eyes')
  }
  const legs = [],
    arms = []
  for (let s of [-1, 1]) {
    surface(
      [
        [-0.474, 0.062, 0.055],
        [-0.411, 0.071, 0.077],
        [-0.356, 0.081, 0.082, 0.006],
        [-0.27, 0.086, 0.089, 0.006],
        [-0.06, 0.101, 0.107],
        [0.04, 0.093, 0.084],
      ],
      pants,
    )
    const upper = bone(hips, s * 0.097, 0, 0, 'thigh')
    surface(
      [
        [-0.382, 0.054, 0.059],
        [-0.348, 0.063, 0.068],
        [-0.325, 0.059, 0.066, 0.006],
        [-0.172, 0.069, 0.077, 0.009],
        [-0.061, 0.067, 0.075],
        [-0.017, 0.074, 0.082],
        [0.034, 0.063, 0.067],
      ],
      pants,
    )
    surface(
      [
        [-0.394, 0.056, 0.057],
        [-0.341, 0.06, 0.067],
      ],
      cuff,
    )
    rod([0, -0.452, 0], [0, -0.389, 0], 0.047, white)
    const shin = bone(upper, 0, -0.435, 0, 'shin')
    soft(0, -0.061, -0.052, 0.148, 0.053, 0.278, 0.023, sole)
    soft(0, -0.018, -0.051, 0.143, 0.084, 0.259, 0.037, outfits.shoes[opt.shoes])
    soft(0, 0.01, 0.001, 0.139, 0.078, 0.16, 0.028, shade(outfits.shoes[opt.shoes], 0.79))
    soft(s * 0.069, -0.008, -0.044, 0.009, 0.026, 0.126, 0.004, trim, 0, -0.18)
    if (!simplified)
      for (let j = 0; j < 4; j++)
        soft(0, 0.021 + j * 0.006, -0.125 + j * 0.021, 0.082, 0.011, 0.011, 0.004, 0xc6bbaa)
    const foot = bone(shin, 0, -0.422, 0, 'shoe')
    legs.push({ s, upper, shin, foot })
    ball(0, -0.016, 0, 0.095, 0.094, 0.102, coat)
    surface(
      [
        [-0.321, 0.069, 0.074],
        [-0.27, 0.07, 0.082],
        [-0.199, 0.083, 0.087],
        [-0.083, 0.091, 0.1],
        [-0.003, 0.092, 0.092],
      ],
      coat,
    )
    const shoulder = bone(torso, s * 0.214, 0.386, 0.001, 'sleeve')
    surface(
      [
        [-0.252, 0.056, 0.057],
        [-0.22, 0.074, 0.075],
        [-0.162, 0.074, 0.074],
        [-0.126, 0.069, 0.073],
        [-0.075, 0.079, 0.08],
        [-0.044, 0.075, 0.07],
        [0.001, 0.082, 0.084],
        [0.033, 0.064, 0.074],
      ],
      coat,
    )
    surface(
      [
        [-0.276, 0.051, 0.047],
        [-0.222, 0.06, 0.057],
      ],
      trim,
    )
    ball(0, -0.322, -0.009, 0.044, 0.074, 0.049, skin)
    ball(-s * 0.03, -0.313, -0.042, 0.024, 0.043, 0.021, shade(skin, 0.9), -0.35 * s, -0.27)
    const elbow = bone(shoulder, 0, -0.302, 0, 'forearm')
    arms.push({ s, shoulder, elbow })
  }
  const shadow = new T.Mesh(new T.PlaneGeometry(1.3, 0.93), mat('shade'))
  shadow.rotation.x = -PI / 2
  shadow.position.y = 0.023
  root.add(shadow)
  const meshes = []
  root.traverse((m) => {
    if (m.isMesh) meshes.push(m)
  })
  const step = gait(root, hips, legs)
  const vehicle = rider(root)
  function pose(
    t,
    phase = 0,
    speed = 0,
    running = 0,
    air = 0,
    turn = 0,
    look = 0,
    seated = false,
    ground = null,
    wave = 0,
    ride = 0,
    emote = 0,
  ) {
    const m = clamp(speed / 1.295),
      r = clamp(running) * m,
      swing = Math.cos(TAU * phase) * m
    if (eyes) {
      const tick = (t + 0.182 * Math.sin(t * 0.65) + 0.11 * Math.sin(t * 1.12) + 1.479) % 3.861
      eyes.scale.y = 1 - 0.92 * clamp(1 - Math.abs(tick - 0.085) / 0.075)
    }
    vehicle(ride, phase, speed, turn, ground)
    step(t, phase, speed, running, air, seated, ground, ride)
    torso.position.y = 0.004 + Math.sin(t * 2.59) * 0.004
    torso.rotation.set(
      -0.027 - 0.079 * m - 0.18 * r - 0.083 * air,
      0.34 * swing,
      -turn * 0.095 - 0.054 * swing,
      'YXZ',
    )
    head.rotation.set(
      0.04 + 0.042 * m + 0.129 * r + 0.019 * Math.sin(t * 1.8),
      -0.14 * swing + clamp(look, -0.64, 0.64) + 0.043 * Math.sin(t * 0.89),
      turn * 0.045 + 0.026 * swing,
      'YXZ',
    )
    const gesture = ride || seated ? 0 : clamp(Math.min(wave, 1.72 - wave) * 4.55)
    if (ride) {
      torso.rotation.set(ride === 1 ? -0.404 : -0.16, ride === 1 ? 0 : 0.58, -turn * 0.08)
      head.rotation.set(ride === 1 ? 0.35 : 0.1, ride === 1 ? look : look - 0.59, 0)
    } else if (emote === 2 && gesture) {
      torso.rotation.y += gesture * Math.sin(wave * 8) * 0.45
      torso.rotation.z += gesture * Math.cos(wave * 8) * 0.24
      head.rotation.x += gesture * Math.sin(wave * 16) * 0.18
    }
    for (const { s, shoulder, elbow } of arms) {
      shoulder.rotation.x = seated
        ? 0.34
        : -0.17 +
          m * s * Math.cos(TAU * (phase - 0.046)) * (0.506 + r * 0.298) -
          r * 0.421 +
          air * s * 0.56
      shoulder.rotation.z = s * (0.148 + 0.024 * Math.sin(t * 2.59) + 0.073 * m + 0.79 * air)
      elbow.rotation.x = seated
        ? 1.09
        : 0.264 + m * 0.174 + r * 0.904 + air * 0.23 + 0.091 * m * s * Math.cos(TAU * (phase - 0.093))
      elbow.rotation.z = -s * 0.178
      if (ride === 1) {
        // A pitched torso puts the shoulders over the crank. Solve the
        // sleeve and forearm to the grips in the bike's sagittal plane.
        const dy = hips.position.y + torso.position.y + 0.386 * Math.cos(0.404) - 1.054
        const dz = 0.495 + hips.position.z - 0.386 * Math.sin(0.404)
        const bend = Math.acos(
          clamp((dy * dy + dz * dz - 0.302 ** 2 - 0.322 ** 2) / (2 * 0.302 * 0.322), -1, 1),
        )
        const upper =
          Math.atan2(dz, dy) - Math.atan2(0.322 * Math.sin(bend), 0.302 + 0.322 * Math.cos(bend))
        shoulder.rotation.set(upper + 0.404, 0, 0)
        elbow.rotation.set(bend, 0, 0)
      } else if (ride === 2) {
        shoulder.rotation.set(0.18 * s, 0, s * (0.68 + 0.22 * turn))
        elbow.rotation.set(0.45, 0, 0)
      } else if (gesture) {
        let reach
        if (emote === 0 && s > 0) reach = [0.258, 1.968, 0.202, 0.66 + Math.sin(wave * 14.05) * 0.433]
        if (emote === 1) reach = [0.24, s * 2.53, 0.37, s * (0.35 + 0.17 * Math.cos(wave * 14))]
        if (emote === 2) reach = [0.82 + 0.73 * s * Math.sin(wave * 8), s * 1.25, 1.04, s * 0.32]
        if (emote === 3 && s > 0) reach = [1.495, 0.095, 0.12, 0]
        if (emote === 4) reach = [0.76, s * 0.055, 1.41, -s * (0.454 + 0.365 * Math.cos(19 * wave))]
        if (reach) {
          shoulder.rotation.x += (reach[0] - shoulder.rotation.x) * gesture
          shoulder.rotation.z += (reach[1] - shoulder.rotation.z) * gesture
          elbow.rotation.x += (reach[2] - elbow.rotation.x) * gesture
          elbow.rotation.z += (reach[3] - elbow.rotation.z) * gesture
        }
      }
    }
    shadow.visible = air < 0.49 && !seated
    root.updateMatrixWorld(true)
  }
  pose(0)
  return {
    root,
    pose,
    meshes,
    dispose() {
      root.removeFromParent()
      for (let m of meshes) m.geometry.dispose()
    },
  }
}
