import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { scene } from './kit.js'
import { floorAt } from './space.js'

function release(root) {
  root.removeFromParent()
  const geometry = new Set(),
    materials = new Set()
  root.traverse((m) => {
    if (!m.isMesh) return
    geometry.add(m.geometry)
    materials.add(m.material)
  })
  for (const g of geometry) g.dispose()
  for (const m of materials) m.dispose()
}

// One coloured mesh per articulated part keeps the animals inexpensive even
// on the phones that already render the full garden.
function fur(parts) {
  const geos = parts.map(([color, x, y, z, w, h, d, tilt = 0, roll = 0]) => {
    const g = new T.SphereGeometry(1, 10, 7)
    g.scale(w, h, d).rotateZ(roll).rotateX(tilt).translate(x, y, z)
    const c = new T.Color(color)
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    return g
  })
  const mesh = new T.Mesh(mergeGeometries(geos), new T.MeshLambertMaterial({ vertexColors: true }))
  for (const g of geos) g.dispose()
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
function raccoon() {
  const grey = 0x817c76,
    belly = 0xc9bda7,
    mask = 0x2b2a2d,
    cream = 0xffedd1,
    black = 0x17191c
  const body = [
    [grey, 0, 0.27, 0.012, 0.208, 0.226, 0.326, -0.27],
    [belly, 0, 0.235, -0.19, 0.17, 0.166, 0.129],
  ]
  const face = [
    [grey, 0, 0, 0, 0.236, 0.194, 0.197],
    [cream, 0, -0.058, -0.101, 0.206, 0.121, 0.147],
    [cream, 0, 0.019, -0.163, 0.054, 0.121, 0.041],
    [belly, 0, -0.055, -0.219, 0.085, 0.056, 0.074],
    [black, 0, -0.033, -0.28, 0.047, 0.034, 0.029],
  ]
  for (const s of [-1, 1]) {
    for (const z of [-0.154, 0.172]) {
      body.push(
        [mask, s * 0.114, 0.105, z, 0.057, 0.103, 0.065],
        [mask, s * 0.113, 0.042, z - 0.036, 0.063, 0.045, 0.091],
      )
    }
    body.push([grey, 0.129 * s, 0.207, 0.139, 0.105, 0.156, 0.15])
    face.push(
      [cream, 0.159 * s, 0.143, 0, 0.076, 0.093, 0.053, 0, -0.34 * s],
      [mask, 0.162 * s, 0.147, -0.019, 0.057, 0.071, 0.047, 0, -0.34 * s],
      [cream, 0.115 * s, 0.057, -0.134, 0.114, 0.068, 0.046, 0, -0.33 * s],
      [mask, 0.123 * s, 0, -0.155, 0.133, 0.072, 0.052, 0, -0.395 * s],
      [black, 0.101 * s, 0.009, -0.201, 0.032, 0.039, 0.021],
      [0xffffff, 0.093 * s, 0.022, -0.218, 0.008, 0.009, 0.007],
    )
  }
  const root = new T.Group()
  root.name = 'AQ raccoon'
  const head = fur(face)
  head.position.set(0, 0.45, -0.25)
  const tail = fur(
    Array.from({ length: 8 }, (_, i) => [
      i % 2 ? mask : belly,
      0,
      0.075 * Math.sin(i * 0.56),
      i * 0.078,
      0.093 - i * 0.003,
      0.103 - i * 0.004,
      0.083,
    ]),
  )
  tail.position.set(0, 0.32, 0.242)
  root.add(fur(body), head, tail)
  root.scale.setScalar(1.25)
  return { root, head, tail }
}

export function scavengers(points) {
  const group = new T.Group()
  scene.add(group)
  const animals = points.map((point, i) => {
    const model = raccoon()
    model.root.position.set(point.x, floorAt(point.x, point.z) + 0.015, point.z)
    model.root.rotation.y = i * 1.6
    group.add(model.root)
    return model
  })
  return {
    tick(t, p) {
      group.visible = !p.plan
      for (const [i, { root, head, tail }] of animals.entries()) {
        const dx = root.position.x - p.x,
          dz = root.position.z - p.z
        if (dx * dx + dz * dz < 22) root.rotation.y = Math.atan2(dx, dz)
        head.rotation.x = 0.1 * Math.sin(3 * t + i)
        head.rotation.z = 0.2 * Math.cos(1.61 * t + i)
        tail.rotation.y = 0.5 * Math.sin(2.36 * t + i)
      }
    },
    collect(i) {
      animals[i].root.visible = false
    },
    dispose() {
      release(group)
    },
  }
}

// These are low hurdles with open ends so both jumping and a longer
// detour work. The walking collision and the rendered bars use one layout.
export const hurdles = [
  [-130, -0.5],
  [-135, 1.1],
  [-140, -0.4],
]
function finishChute(root, p) {
  const paint = new T.MeshLambertMaterial({ color: 0xd51c39 })
  const chalk = new T.MeshLambertMaterial({ color: 0xfef5df })
  const cube = new T.BoxGeometry()
  function bar(material, x, y, z, width, height, depth) {
    const m = new T.Mesh(cube, material)
    m.castShadow = true
    m.position.set(x, y, z)
    m.scale.set(width, height, depth)
    root.add(m)
  }
  for (const [x, z] of hurdles) {
    const y = floorAt(x, z)
    for (const s of [-1, 1]) {
      bar(paint, x, y + 0.22, z + s * 1.84, 0.08, 0.44, 0.08)
      bar(paint, x, y + 0.025, z + s * 1.84, 0.59, 0.05, 0.11)
    }
    bar(chalk, x, y + 0.413, z, 0.1, 0.115, 3.84)
    for (let i = -3; i <= 3; i++) bar(paint, x, y + 0.413, z + i * 0.53, 0.102, 0.117, 0.26)
  }
  p.surface = (x, z) => {
    if (p.plan || x > -129 || x < -141) return
    for (const [u, v] of hurdles)
      if (Math.abs(x - u) < 0.21 && Math.abs(z - v) < 2.06) return floorAt(x, z) + 0.47
  }
}
export function checkpoint(player) {
  const root = new T.Group()
  const course = new T.Group()
  if (player) finishChute(course, player)
  const outer = new T.Mesh(
    new T.TorusGeometry(1.85, 0.058, 8, 52),
    new T.MeshBasicMaterial({ color: 0xffdf77 }),
  )
  const band = new T.Mesh(
    new T.CylinderGeometry(1.85, 1.85, 0.8, 40, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying float strength;
      void main(){strength=1.-uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float strength;
      void main(){gl_FragColor=vec4(1.,.58,.05,strength*strength*.6);}`,
    }),
  )
  outer.rotation.x = Math.PI / 2
  band.position.y = 0.4
  root.add(outer, band)
  course.add(root)
  scene.add(course)
  root.visible = false
  return {
    tick(t, p, point) {
      root.visible = !!point && !p.plan
      if (!root.visible) return
      root.position.set(point.x, floorAt(point.x, point.z) + 0.075, point.z)
      outer.scale.setScalar(1 + Math.sin(t * 3) * 0.028)
    },
    dispose() {
      if (player) delete player.surface
      release(course)
    },
  }
}

// Along the open central strip of Convocation Mall. Collision and furniture
// are derived from the same dimensions and exist only during this event.
export const islands = [0, 0.46, -0.43, -1.14, -0.49, 0.45, 0.9, 0.2, -0.37, 0].map((z, i) => ({
  x: -132 - 3.16 * i,
  z,
  w: i === 0 || i === 9 ? 2.7 : 2.05,
  d: i % 2 ? 1.49 : 1.74,
  height: i % 3 === 1 ? 0.74 : 0.5,
}))
export function lavaCourse(p) {
  const group = new T.Group()
  group.name = 'Convocation crossing'
  const ground = floorAt(islands[0].x, 0)
  const time = { value: 0 }
  const pool = new T.Mesh(
    new T.PlaneGeometry(38, 9),
    new T.ShaderMaterial({
      uniforms: { t: time },
      vertexShader: `varying vec2 xy;
    void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float t; varying vec2 xy;
    void main(){
      vec2 p=xy*1.7;
      float f=sin(p.x+sin(p.y*1.9+t*.9))+sin(1.5*p.y+sin(p.x*.72-t*.8));
      float border=1.-smoothstep(.02,.18,abs(f));
      vec3 c=mix(vec3(.32,.018,.04),vec3(.94,.134,.025),.5+.5*sin(2.2*f));
      gl_FragColor=vec4(mix(c,vec3(1.,.77,.17),border),1.);
    }`,
    }),
  )
  pool.rotation.x = -Math.PI / 2
  pool.position.set(-146, ground + 0.073, 0)
  group.add(pool)
  const wood = new T.MeshLambertMaterial({ color: 0xbd7649 })
  const steel = new T.MeshLambertMaterial({ color: 0x353c43 })
  const target = new T.MeshBasicMaterial({ color: 0xffec8b })
  const done = new T.MeshLambertMaterial({ color: 0x25806d })
  const cube = new T.BoxGeometry()
  const paint = []
  function part(material, x, y, z, w, h, d) {
    const mesh = new T.Mesh(cube, material)
    mesh.position.set(x, ground + y, z)
    mesh.scale.set(w, h, d)
    mesh.receiveShadow = mesh.castShadow = true
    group.add(mesh)
    return mesh
  }
  for (const { x, z, w, d, height } of islands) {
    const slats = []
    for (let j = -2; j <= 2; j++)
      slats.push(part(wood, x, height - 0.044, z + (j * d) / 5, w, 0.088, d / 5 - 0.018))
    paint.push(slats)
    for (const s of [-1, 1]) {
      for (const q of [-1, 1])
        part(steel, x + s * (w / 2 - 0.19), height / 2, z + q * (d / 2 - 0.11), 0.087, height, 0.087)
      part(steel, x + s * (w / 2 - 0.19), height - 0.119, z, 0.098, 0.082, d - 0.08)
    }
  }
  scene.add(group)
  function index(x, z) {
    return islands.findIndex(
      (i) => Math.abs(x - i.x) <= i.w / 2 + 0.065 && Math.abs(z - i.z) <= i.d / 2 + 0.065,
    )
  }
  p.surface = (x, z) => {
    const i = index(x, z)
    return i < 0 ? undefined : ground + islands[i].height
  }
  p.y = p.surface(p.x, p.z)
  return {
    tick(t, next) {
      time.value = t
      for (const [i, slats] of paint.entries())
        for (const m of slats) m.material = i < next ? done : i === next ? target : wood
      return p.grounded ? index(p.x, p.z) : null
    },
    dispose() {
      delete p.surface
      if (!p.plan && p.mode !== 'fly') {
        p.grounded = false
        p.vy = 0
      }
      release(group)
      for (const m of [wood, steel, target, done]) m.dispose()
    },
  }
}

// Both players see the edge of the server's play area. The low dashed
// marking follows the ground and costs one draw call during a chase.
export function gardenBoundary(limit) {
  const corners = []
  for (const side of [-1, 1]) {
    for (const alongX of [true, false]) {
      const point = (u, v) => (alongX ? [u, v] : [v, u])
      for (let u = -limit; u < limit; u += 1.4) {
        const v = side * limit
        const quad = [
          [u, v],
          [u, side * (limit - 0.17)],
          [u + 0.91, side * (limit - 0.17)],
          [u + 0.91, v],
        ].map(([a, b]) => {
          const [x, z] = point(Math.min(a, limit), b)
          return [x, floorAt(x, z) + 0.05, z]
        })
        for (const i of [0, 1, 2, 0, 2, 3]) corners.push(...quad[i])
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(corners, 3))
  const boundary = new T.Mesh(geometry, new T.MeshBasicMaterial({ color: 0xffc34b, side: T.DoubleSide }))
  boundary.name = 'AQ garden play area'
  scene.add(boundary)
  return {
    dispose() {
      release(boundary)
    },
  }
}
