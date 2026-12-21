// Render through the entrance into the adjacent landing. Off-axis projection
// lets a viewer see across a lobby while passing its doors at street level.
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { group, scene, night, time } from './kit.js'
import { lighting } from './sky.js'
import { withLobby, currentFloor } from './inside.js'
import { openDoors } from './doors.js'
import { streetGlass } from './passages.js'
import { showRooms } from './visibility.js'
import { indoorUniforms } from './illumination.js'
import { supportsHDR, reflection } from './rendering.js'

const glass = {
  name: 'Entry glass',
  uniforms: {
    color: { value: new T.Color() },
    tDiffuse: { value: null },
    textureMatrix: { value: new T.Matrix4() },
    lobby: { value: null },
    night: { value: 0 },
    reflectance: { value: 1 },
    opacity: { value: 1 },
  },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec2 st;
    varying vec3 ray,normalAxis;
    varying vec4 projected;
    void main(){
      st=uv;
      vec4 p=modelMatrix*vec4(position,1.);
      ray=p.xyz-cameraPosition;
      normalAxis=normalize(mat3(modelMatrix)*normal);
      projected=textureMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*viewMatrix*p;
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse,lobby;
    uniform float night,reflectance,opacity;
    varying vec2 st;
    varying vec3 ray,normalAxis;
    varying vec4 projected;
    void main(){
      float angle=max(0.,dot(normalize(-ray),normalAxis));
      vec3 outside=vec3(.041,.069,.092)*(1.-night*.7);
      if(reflectance>.5)outside=texture2DProj(tDiffuse,projected).rgb;
      float mirror=.126+.39*pow(1.-angle,2.7);
      vec3 interior=texture2D(lobby,st).rgb;
      vec2 edge=smoothstep(vec2(0.),vec2(.012,.027),min(st,1.-st));
      vec3 tinted=interior*vec3(.537,.64,.673)*(.88+.56*night);
      vec3 result=mix(tinted,outside,mirror*(1.-.568*night));
      gl_FragColor=vec4((.71+.29*edge.x*edge.y)*result+vec3(.002,.005,.006),opacity);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
}

function bounds(g) {
  const { x, y, z, a, w, h } = g
  const u = (Math.abs(Math.cos(a)) * w) / 2 + 0.01,
    v = (Math.abs(Math.sin(a)) * w) / 2 + 0.01
  return new T.Box3(new T.Vector3(x - u, y - h / 2, z - v), new T.Vector3(x + u, y + h / 2, z + v))
}
// The game loads one level at a time. Reuse that floor while looking
// through an entrance. The outside and inside coordinate systems meet
// on the door plane. Choose a point just beyond the internal jamb.
function destination({ level, x, z, gallery }) {
  if (gallery) return [gallery.x, gallery.z, gallery.face]
  switch (level) {
    case 'DFA-03':
      return [-143.8, 26.74, 2.77]
    case 'SCK-03':
      if (x > 154) return z > 80 ? [155.6, 75.84, Math.PI / 2] : [155.68, 75.47, Math.PI / 2]
      if (z > 100) return [142.95, 121.8, Math.PI / 2]
      return x > 132 ? [147, 82.92, 0] : [121.7, 65.55, 2.55]
    case 'SCP-03':
      return x > 89 ? [89.49, 79.46, 2.16] : [72.69, 82.82, 4.32]
    case 'SCB-03':
      return [0.84, 87.45, Math.PI]
    case 'SCC-03':
      return [-25.46, 101.03, Math.PI / 2]
    case 'SCC-02':
      return [-77.25, 118.87, -Math.PI / 2]
    case 'DIS1-2000':
      return [434.01, 479.8, Math.PI / 2]
    case 'AQ-03':
      return x > 67
        ? [70.66, 63.1, Math.PI / 2]
        : x > 32
          ? [37.36, 70.69, 4.71]
          : [0, 65.21, Math.PI / 2]
    case 'LIB-03':
      return [-175.14, -23.66, 0]
    case 'MBC-03':
      return [-201.7, 17.871, Math.PI]
    case 'SUB-3000':
      return [-106.113, 33.468, 2.56]
    case 'SUB-5000':
      return [-98.55, 63.56, 1.77]
    case 'SUB-1000':
      return [-104.51, 97.5, 0.59]
    case 'AQ-02':
      return z < 0 ? [-79.82, -13.43, -Math.PI / 2] : [-82.35, 11.55, -Math.PI / 2]
    case 'HAL-01':
      return [-91.15, -63.522, 1.411]
    case 'TC-03':
      return z > 0 ? [-279.29, 10.63, -0.09] : [-279.12, -9.4, -3.05]
    case 'WMC-02':
      return z < -32 ? [-393.45, -47.71, Math.PI] : [-393.26, -14.52, 0.52]
    case 'WMC-03':
      return x < -398 ? [-438.3, -13.71, Math.PI] : [-339.21, -13.71, Math.PI]
    case 'LDC-03':
      return [-370.66, 25.48, 2.55]
    case 'SH-01':
      return z < -35 ? [146.96, -49.14, 4.71] : [144.16, -19.08, 0]
    case 'BLU-200':
      return x < 260 ? [256.47, -73.31, Math.PI / 2] : [263.5, -77.29, 0]
    case 'SWH-200':
      return x > 170 ? [191.84, -73.79, Math.PI] : [142.06, -68.95, 0.2]
    case 'SWH-100':
      return [141.9, -109.39, 0]
    case 'BLU-100':
      return z < -125 ? [243.91, -133.29, 3.53] : [240.59, z + 1.38, 3.73]
    case 'RCB-06':
      return z < -140 ? [-80.91, -144.74, -Math.PI / 2] : [-77.79, -120.35, -Math.PI / 2]
    case 'RCB-07':
      return x < -55 ? [-68.18, -100.32, -Math.PI / 2] : [-22.17, -93.94, 2.55]
    case 'RCB-08':
      return [-9.651, -106.07, Math.PI / 2]
    case 'EDB-01':
      return [45.28, -153.13, 1.77]
    case 'EDB-02':
      return x > 54 ? [73.34, -125.18, Math.PI / 2] : [22.43, -99.6, -1.37]
    case 'DC-3000':
      return [-580.7, -1.29, Math.PI / 2]
    case 'ASB-09':
      return x > 215 ? [227.97, 79.95, 1.18] : x < 184 ? [174.37, 94.69, 5.5] : [201.95, 74.4, Math.PI]
    case 'SECB-100':
      return x > 331 ? [344.3, 144.44, Math.PI / 2] : [311.15, 143.82, -Math.PI / 2]
    case 'SSB-03':
      return [-60.22, 206.45, 0]
    case 'TASC1-7000':
      return x < 187
        ? [158.76, 203.91, -Math.PI / 2]
        : x < 209
          ? [204.07, 206.86, 0]
          : [219.33, 196.35, Math.PI]
    case 'TASC2-6000':
      return [7.11, 207.94, -Math.PI / 2]
    case 'TASC2-7000':
      return [113.2, 180.32, Math.PI]
    case 'DAC-100':
      return [-56.93, -214.57, -0.192]
    case 'FPGH-1000':
      return [180.4, 11.13, 3.34]
    case 'GAM-1000':
      return [203.94, -23.35, -0.59]
  }
}
export function openings(entrances) {
  const result = []
  for (const door of entrances) {
    const landing = door.landing || destination(door)
    if (!landing) continue
    const { x, y, z, level, yaw: a, width: w } = door
    let pane
    if (level === 'LIB-03') pane = { x: -175.173, y: -3.794, z: -15.181, w: 7.828, h: 2.381 }
    else if (level === 'HAL-01') pane = { x: -88.225, y: y + 1.373, z, w: 3.065, h: 2.551 }
    else if (w)
      pane = {
        ...streetGlass(door),
        y: y + (door.low ? 0.997 : 1.17),
        w: w - 0.103,
        h: door.low ? 1.857 : 2.236,
      }
    else continue
    result.push({ ...pane, a, level, landing, bounds: bounds({ ...pane, a }) })
  }
  return result
}
// Clip the aperture against the current camera frustum, in local metres.
// Near the glass most of the plane is off screen. Use the full render
// target on the part that is still in sight, even at a grazing angle.
function section(q, frustum) {
  const { x, y, z, a, w, h } = q
  const s = Math.sin(a),
    c = Math.cos(a)
  let polygon = [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ]
  for (const plane of frustum.planes) {
    const n = plane.normal,
      origin = n.x * x + n.y * y + n.z * z + plane.constant
    const U = c * n.x - s * n.z,
      V = n.y
    const distance = ([u, v]) => origin + u * U + v * V
    let p = polygon.at(-1),
      t = distance(p)
    const clipped = []
    for (const k of polygon) {
      const d = distance(k)
      if (d >= 0 !== t >= 0) {
        const f = t / (t - d)
        clipped.push([p[0] + (k[0] - p[0]) * f, p[1] + (k[1] - p[1]) * f])
      }
      if (d >= 0) clipped.push(k)
      p = k
      t = d
    }
    if (!clipped.length) return
    polygon = clipped
  }
  const us = polygon.map((k) => k[0]),
    vs = polygon.map((k) => k[1])
  const l = Math.max(-w / 2, Math.min(...us) - 0.102),
    r = Math.min(w / 2, Math.max(...us) + 0.102)
  const b = Math.max(-h / 2, Math.min(...vs) - 0.088),
    t = Math.min(h / 2, Math.max(...vs) + 0.088)
  return [l, r, b, t]
}

export function entryViews(renderer, settings, plans, entrances, interiors) {
  const apertures = openings(entrances)
  // A cropped projection spans all three garden bays. Clip just inside the
  // shared glazing so the desks and whiteboards stay in parallax as we walk.
  const teaching = {
    x: 0.151,
    y: 3.687,
    z: 54.637,
    a: Math.PI,
    w: 35.324,
    h: 2.411,
    level: 'AQ-04',
    landing: [0.151, 55.181, Math.PI, 0.321],
    teaching: true,
  }
  apertures.push({ ...teaching, bounds: bounds(teaching) })
  const frustum = new T.Frustum(),
    view = new T.Matrix4()
  const target = new T.WebGLRenderTarget(960, 384, {
    type: supportsHDR(renderer) ? T.HalfFloatType : T.UnsignedByteType,
  })
  const eye = new T.PerspectiveCamera(),
    old = new T.Vector3()
  const pane = new Reflector(new T.PlaneGeometry(1, 1), {
    shader: glass,
    textureWidth: 640,
    textureHeight: 400,
    multisample: 0,
    clipBias: 0.001,
  })
  pane.name = 'View into the lobby'
  pane.visible = false
  group('out').add(pane)
  const material = pane.material
  material.transparent = true
  material.depthWrite = false
  material.uniforms.lobby.value = target.texture
  material.uniforms.night = night
  reflection(pane, renderer, () => settings.quality)
  const renderReflection = pane.onBeforeRender
  pane.onBeforeRender = function (...args) {
    if (material.uniforms.reflectance.value > 0.5) renderReflection.apply(pane, args)
  }
  let last = -1,
    previous = null,
    uncropped = false
  const oldView = new T.Matrix4()
  return function draw(camera, day) {
    pane.visible = false
    if (currentFloor()) return
    const position = camera.position
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    let selected = null,
      range = 24
    for (const q of apertures) {
      const dx = position.x - q.x,
        dz = position.z - q.z
      const distance = Math.hypot(q.teaching ? Math.max(0, Math.abs(dx) - q.w * 0.5) : dx, dz)
      if (
        distance > range ||
        (q.teaching && distance > 20.831) ||
        Math.abs(position.y - q.y) > 5.2 ||
        !frustum.intersectsBox(q.bounds)
      )
        continue
      const s = Math.sin(q.a),
        c = Math.cos(q.a)
      const offset = dx * c - dz * s,
        d = dx * s + dz * c
      if (d < 0.127 || Math.abs(offset) > q.w / 2 + 1.85 * d) continue
      const crop = section(q, frustum)
      if (!crop) continue
      selected = { q, d, offset, crop }
      range = distance
    }
    if (!selected) {
      previous = null
      return
    }
    const {
      q,
      d,
      offset,
      crop: [left, right, bottom, top],
    } = selected
    if (!interiors.ready(q.level)) {
      interiors.warm(q.level)
      previous = null
      return
    }
    const {
      x,
      y,
      z,
      a,
      w,
      h,
      landing: [u, v, yaw, level = 0],
    } = q
    const low = settings.quality === 'Performance'
    const changed = previous !== q
    const mid = (left + right) / 2
    pane.position.set(x + mid * Math.cos(a), y + (bottom + top) / 2, z - mid * Math.sin(a))
    pane.scale.set(right - left, top - bottom, 1)
    pane.rotation.y = a
    pane.updateMatrixWorld()
    pane.visible = true
    material.uniforms.reflectance.value = !low && range < 16 ? 1 : 0
    material.uniforms.opacity.value =
      T.MathUtils.smoothstep((q.teaching ? 20.831 : 24) - range, 0, 5) *
      T.MathUtils.smoothstep(1.85 - (Math.abs(offset) - w / 2) / d, 0, 0.52)
    const now = time.value
    const whole = top - bottom > h - 0.001 && right - left > w - 0.001
    if (
      !changed &&
      now >= last &&
      ((oldView.equals(view) && position.distanceToSquared(old) < 0.000013) ||
        (whole &&
          uncropped &&
          (position.distanceToSquared(old) < 0.00001 ||
            (now > last && now - last < (low ? 0.037 : 0.015)))))
    )
      return
    const py = position.y - y + h * 0.5 + 0.081
    eye.position.set(
      u + Math.sin(yaw) * d + Math.cos(yaw) * offset,
      level + py,
      v + Math.cos(yaw) * d - Math.sin(yaw) * offset,
    )
    eye.rotation.set(0, yaw, 0)
    eye.near = d
    eye.far = d + 62
    eye.projectionMatrix.makePerspective(
      left - offset,
      right - offset,
      top + h / 2 + 0.081 - py,
      bottom + h / 2 + 0.081 - py,
      d,
      eye.far,
    )
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
    eye.updateMatrixWorld()
    const size = low ? 576 : settings.quality === 'High' ? 1408 : 1024
    target.setSize(size, Math.round(size * 0.609375))
    const saved = [],
      prior = renderer.getRenderTarget(),
      lit = renderer.shadowMap.enabled
    withLobby(plans[q.level], (root) => {
      for (const child of scene.children) {
        if (child.isLight || child === root) continue
        if (child.visible) {
          saved.push(child)
          child.visible = false
        }
      }
      try {
        lighting(1, true)
        renderer.shadowMap.enabled = false
        indoorUniforms.uFrame.value.set(0, 0, 0, 0)
        openDoors({ x: u, z: v })
        showRooms(eye, !!q.teaching)
        renderer.setRenderTarget(target)
        renderer.render(scene, eye)
        last = now
        previous = q
        uncropped = whole
        old.copy(position)
        oldView.copy(view)
      } finally {
        renderer.setRenderTarget(prior)
        renderer.shadowMap.enabled = lit
        for (const child of saved) child.visible = true
        lighting(day)
      }
    })
  }
}
