import { memorial } from './bronze.js'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import {
  canvasMap,
  group,
  geometry,
  addMesh,
  PI,
  TAU,
  spot,
  cyl,
  wall,
  box,
  sign,
  metal,
  beam,
  noise,
  mat,
} from './kit.js'
import { block } from './space.js'

export let ovalMirror

function oval() {
  // Oval Reflections. A split two-metre shell with a polished inner face.
  const x = -4.83,
    z = -10.82,
    y = 0.814,
    gap = 0.674,
    thickness = 0.468
  cyl(x, y - 0.028, z, 1.207, 1.219, 0.083, 0xa39e90, 'aggregate', 54)
  const surface = new T.MeshLambertMaterial({ color: 0x8d8980, side: T.DoubleSide })
  surface.onBeforeCompile = (s) => {
    s.uniforms.grit = { value: noise }
    s.vertexShader =
      'varying vec3 shell;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n shell=position;')
    s.fragmentShader =
      'varying vec3 shell;uniform sampler2D grit;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 g=vec2(shell.z+(shell.x-.1)*.48,shell.y);
      float seams=abs(fract(shell.y*2.38+.04)-.5);
      float rough=texture2D(grit,g*.826).g-.5;
      float stains=texture2D(grit,g*vec2(.061,.002)).g-.5;
      outgoingLight*=.92+.46*rough+.48*stains-.36*(1.-smoothstep(.002,.033,seams));
      #include <opaque_fragment>
    `,
      )
  }
  for (const side of [-1, 1]) {
    const vertices = [],
      indices = []
    const layers = 17,
      n = 56
    for (let j = 0; j <= layers; j++) {
      const t = (j / layers) * PI * 0.5
      for (let k = 0; k <= n; k++) {
        const a = (k * TAU) / n,
          oy = Math.cos(t) * Math.sin(a)
        const w = (1 - 0.132 * oy) * Math.cos(t)
        const u = side * (gap / 2 + thickness * Math.sin(t) * (1 - 0.062 * oy))
        vertices.push(u, Math.max(0.001, 0.956 + oy * 1.04), 0.596 * w * Math.cos(a))
        if (j === 0 || k === 0) continue
        const p = j * (n + 1) + k
        const face = [p - n - 2, p - 1, p, p - n - 2, p, p - n - 1]
        indices.push(...(side === 1 ? face : face.reverse()))
      }
    }
    const shell = addMesh(geometry(vertices, indices), surface, group('quad'))
    shell.position.set(x, y, z)
    block(x + side * 0.543, y + 1, z, 0.416, 2, 0.96)
    spot(x + side * 0.53, y, z, 0.984, 1.38)
  }
  const front = new T.Shape()
  for (let k = 0; k <= 100; k++) {
    const a = (k * TAU) / 100,
      v = Math.sin(a)
    const width = (1 - 0.132 * v) * 0.596 * Math.cos(a)
    const h = Math.max(-0.955, v * 1.04)
    if (!k) front.moveTo(width, h)
    else front.lineTo(width, h)
  }
  const g = new T.ShapeGeometry(front)
  const warm = new T.MeshLambertMaterial({ color: 0x668178, side: T.DoubleSide })
  const inside = addMesh(g, warm, group('quad'))
  inside.position.set(x + gap / 2, y + 0.956, z)
  inside.rotation.y = -PI / 2
  const glint = addMesh(
    g,
    new T.MeshLambertMaterial({ color: 0x8b9991, side: T.DoubleSide }),
    group('quad'),
  )
  glint.position.set(x - gap / 2, y + 0.956, z)
  glint.rotation.y = PI / 2
  ovalMirror = new Reflector(g, {
    textureWidth: 384,
    textureHeight: 512,
    color: 0xcccfc2,
    multisample: 0,
    clipBias: 0.0005,
  })
  ovalMirror.position.set(x - gap / 2 + 0.004, y + 0.956, z)
  ovalMirror.rotation.y = PI / 2
  group('quad').add(ovalMirror)
  const base = addMesh(
    new T.TorusGeometry(0.963, 0.017, 6, 56),
    new T.MeshLambertMaterial({ color: 0x80715d }),
    group('quad'),
  )
  base.position.set(x - gap / 2 + 0.012, y + 0.963, z)
  base.scale.set(0.59, 1.04, 0.93)
  base.rotation.y = PI / 2
  box(x + 1.488, y + 0.013, z + 0.53, 0.46, 0.049, 0.304, 0x999181, 'stone')
  box(x + 1.488, y + 0.042, z + 0.53, 0.367, 0.027, 0.201, 0x6c5535)
  for (let i = 0; i < 6; i++)
    box(
      x + 1.488,
      y + 0.061,
      z + 0.462 + i * 0.025,
      i ? 0.26 - 0.046 * (i % 2) : 0.202,
      0.008,
      0.007,
      0xc6aa6f,
    )
}

function pyramid() {
  const center = new T.Vector3(28.71, 0.882, -31.43)
  const paint = 0x187cc0
  for (let i = 0; i < 4; i++) {
    const q = (i * PI) / 2 + 0.227
    const u = center.x + 3.154 * Math.sin(q),
      v = center.z + 3.154 * Math.cos(q)
    const p = [u, center.y + 0.082, v]
    cyl(u, center.y + 0.048, v, 0.122, 0.128, 0.071, 0x706e63)
    beam(p, [center.x, center.y + 2.883, center.z], 0.046, paint, 'plain', 0.046, 12)
    beam(
      p,
      [center.x + 3.154 * Math.cos(q), center.y + 0.082, center.z - 3.154 * Math.sin(q)],
      0.024,
      paint,
    )
    block(u, center.y + 0.493, v, 0.33, 0.976, 0.34)
    const l = 0.629
    block(
      center.x + (u - center.x) * l,
      center.y + 1.21,
      center.z + (v - center.z) * l,
      0.42,
      0.853,
      0.42,
      q,
    )
  }
}

export function courtArt() {
  oval()
  pyramid()
  memorial()
}

// Original tessellated designs for the two Venetian tile panels. Paint
// individual glass tiles so their joints remain legible from the gallery.
export function tilePanel(x, z, side) {
  const texture = canvasMap(742, 1050, (g, w, h) => {
    let state = side === 1 ? 7521 : 1964
    const coin = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
    g.fillStyle = '#342622'
    g.fillRect(0, 0, w, h)
    const radius = (x, y, a, b) => Math.hypot(x / a, y / b)
    const field = (x, y) => {
      const shell = radius(x, y - 0.255, 0.462, 0.229)
      if (shell < 0.88) {
        const heat = (1 - shell) ** 1.3
        return [230 + heat * 50, 29 + heat * 116, 23 + heat * 9]
      }
      if (shell < 0.951) return [48, 27, 33]
      if (shell < 1.088) return [170, 37, 33]
      if (y < 0.46) return [22, 42, 60]
      const u = x * (1.14 - y * 0.2) + 0.028 * side * Math.sin(y * 10)
      for (let j = -2; j < 3; j++) {
        const circle = radius(u - j * 0.154, y - 0.521 + 0.044 * Math.abs(j), 0.068, 0.052)
        if (circle < 1) return j % 2 === 0 ? [27, 104, 136] : [63, 139, 131]
      }
      if (y < 0.574 - 0.186 * x * x) return [31, 52, 62]
      if (Math.abs(u) < 0.064) return [238, 49, 22]
      if (Math.abs(u) < 0.115) return [120, 81, 56]
      for (let i of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const circle = radius(u - i * (0.195 + 0.011 * j), y - (0.634 + j * 0.141), 0.069, 0.053)
          if (circle < 1) return [21, 84, 145]
          if (circle < 1.183) return [29, 29, 44]
        }
      }
      return Math.abs(u) < 0.298 ? [221, 43, 34] : Math.abs(u) < 0.342 ? [117, 59, 45] : [20, 60, 80]
    }
    for (let i = 0; i < w; i += 7)
      for (let j = 0; j < h; j += 7) {
        const rgb = field((i + 3) / w - 0.5, (j + 3) / h)
        const brightness = 0.651 + coin() * 0.528 + (coin() > 0.966 ? 0.5 : 0)
        g.fillStyle =
          'rgb(' +
          rgb.map((v) => Math.min(255, Math.floor(v * brightness + coin() * 17))).join(',') +
          ')'
        g.save()
        g.translate(i + 3.5, j + 3.5)
        g.rotate((coin() - 0.5) * 0.32)
        g.fillRect(-3.31, -3.25, 6.62, 6.57)
        g.restore()
      }
  })
  const panel = addMesh(
    new T.PlaneGeometry(2.578, 3.648),
    new T.MeshLambertMaterial({ map: texture }),
    group('quad'),
    false,
  )
  panel.position.set(x, 3.936, z)
  if (side > 0) panel.rotation.y = PI
}
