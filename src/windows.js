import { cover, conditions } from './weather.js'
import * as T from 'three'
import { visibleSection } from './aperture.js'
import { detailRange } from './kit.js'
import { geometry, addMesh, canvasMap, group, scene, PI, sunDir, night } from './kit.js'
import { roomAt } from './space.js'
import { lighting, sun, hemi } from './sky.js'
import { foregroundLayer, windowWell } from './land.js'
import { addLight, indoorUniforms } from './illumination.js'

// Render the campus through a perspective frustum whose edges meet the
// window frame. The near plane lies outside the surveyed exterior shell.
const glass = new WeakMap()
let publicWindows = []
export function clearWindows() {
  publicWindows = []
}
// The room plans and the street model can be metres apart. Project the
// view through the actual outside doors from the same position relative
// to the inside glass. Clip beyond the outer hardware.
export function exitWindow({ door, yaw, radius, outside }, point, leaves) {
  const [u, v] = point(0, 0.128)
  const width = 2 * radius - 0.093,
    h = 1.955,
    center = 1.245
  const panel = addMesh(new T.PlaneGeometry(width, h), opaque, group('indoors'), false, false)
  panel.name = 'View outside'
  panel.position.set(u, center, v)
  panel.rotation.y = yaw
  publicWindows.push({
    u,
    v,
    center,
    h,
    panel,
    outside,
    n: leaves,
    window: [u, v, yaw, width, 0.19, door.y],
  })
}
export function commonWindow(
  F,
  x,
  z,
  yaw,
  length,
  clearance,
  elevation,
  center = 1.68,
  h = 2.54,
  frame = 0x454b49,
  lights = 0,
  doors = [],
) {
  const { point, part } = F
  const [u, v] = point(0, 0.123)
  const n = lights || Math.max(3, Math.round(length / 1.539))
  const panel = addMesh(new T.PlaneGeometry(length, h), opaque, group('indoors'), false, false)
  panel.position.set(u, center, v)
  panel.rotation.y = yaw
  const bottom = center - h * 0.5
  part(0, center, 0.089, length + 0.156, h + 0.103, 0.043, frame)
  part(0, bottom - 0.059, 0.171, length + 0.158, 0.118, 0.316, 0xb9ac92, 'cast')
  part(0, center + h * 0.32, 0.169, length, 0.044, 0.069, frame)
  for (let i = 0; i <= n; i++) {
    const shift = (i / n - 0.5) * length
    const [px, pz] = point(shift, 0.123)
    const doorway = doors.some((d) => Math.hypot(d.x - px, d.z - pz) < d.radius + 0.06)
    const trim = doorway ? 2.38 - bottom : 0
    part(shift, center + trim / 2, 0.174, 0.067, h + 0.087 - trim, 0.131, frame)
    part(shift - 0.019, center + trim / 2, 0.243, 0.021, h + 0.08 - trim, 0.016, 0x949085)
  }
  for (let i = 0; i < n; i++) {
    const [a, b] = point(length * ((i + 0.5) / n - 0.5), 0.24)
    addLight(a, b, 2.23, 5.57, 1.81, yaw, 2)
    addLight(a, b, 1.82, 3.43, 1.73, yaw)
  }
  const pane = { u, v, center, h, panel, n, window: [x, z, yaw, length, clearance, elevation] }
  if (doors.length) {
    const { outside, x, z } = doors[0]
    panel.name = 'View outside'
    pane.outside = { x: outside.x + u - x, z: outside.z + v - z }
  }
  publicWindows.push(pane)
}
// Project the window corners into homogeneous clip space. Clipping before
// division handles the cases where the player is right against a pane, or
// when only one end of a long strip of windows is visible.
const viewProjection = new T.Matrix4()
function coverage(item) {
  const {
    u,
    v,
    center,
    h,
    window: [, , yaw, w],
  } = item
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  let shape = []
  for (let [i, j] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    const p = new T.Vector4(u + i * c * w * 0.5, center + j * h * 0.5, v - i * s * w * 0.5, 1)
    shape.push(p.applyMatrix4(viewProjection))
  }
  for (const axis of ['z', 'x', 'y'])
    for (const sign of [1, -1]) {
      const cut = []
      let last = shape.at(-1),
        a = last.w + sign * last[axis]
      for (const p of shape) {
        const b = p.w + sign * p[axis]
        if (b >= 0 !== a >= 0) cut.push(last.clone().lerp(p, a / (a - b)))
        if (b >= 0) cut.push(p)
        last = p
        a = b
      }
      if (cut.length < 3) return 0
      shape = cut
    }
  let total = 0,
    a = shape.at(-1)
  for (const b of shape) {
    total += (a.x * b.y - b.x * a.y) / (a.w * b.w)
    a = b
  }
  return Math.abs(total) * 0.125
}
function visibleWindows(camera) {
  const { x, y, z } = camera.position,
    windows = []
  viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  let nearest,
    distance = Infinity
  for (let item of publicWindows) {
    const {
      u,
      v,
      window: [, , yaw, width],
    } = item
    const dx = x - u,
      dz = z - v,
      depth = dx * Math.sin(yaw) + dz * Math.cos(yaw)
    if (depth < 0.065 || depth > 32) continue
    const side = Math.max(0, Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) - width * 0.5)
    if (side > 23) continue
    const dist = Math.hypot(depth, side, y - item.center)
    if (dist < distance) {
      distance = dist
      nearest = item
    }
    const visible = coverage(item)
    if (visible > 0.00024) windows.push({ item, score: visible / (1 + dist * 0.054) })
  }
  windows.sort((a, b) => b.score - a.score)
  if (!windows.length && nearest) windows.push({ item: nearest, score: 0 })
  return windows
}
const fallback = canvasMap(64, 128, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#c4dfea')
  g.addColorStop(0.5, '#fff3df')
  g.addColorStop(1, '#95a99f')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
})
const opaque = new T.MeshBasicMaterial({ map: fallback })
opaque.userData.shared = true
// A bank of angled panes cannot share a flat texture. Project the same
// captured world view onto the surveyed curve, so that the view of the
// service road continues correctly across adjacent window mullions.
function curvedGlazing(r, coordinates) {
  const points = r.curve,
    [u, v, , , , , center, h] = r.window,
    low = center - h * 0.5
  const pos = [],
    indices = [],
    uv = []
  const metal = 0x747d7d
  for (let j = 0; j < points.length - 1; j++) {
    const [x, z] = points[j],
      [a, b] = points[j + 1]
    const yaw = Math.atan2(b - z, x - a),
      w = Math.hypot(a - x, b - z)
    const { part, point } = coordinates((x + a) * 0.5, (z + b) * 0.5, yaw)
    const k = pos.length / 3
    for (let q of [-1, 1]) {
      const [px, pz] = point(q * (w / 2 - 0.024), 0.125)
      pos.push(px, low, pz, px, low + h, pz)
      uv.push(q < 0 ? 0 : 1, 0, q < 0 ? 0 : 1, 1)
      part(q * (w / 2 - 0.023), center, 0.145, 0.054, h + 0.117, 0.168, metal)
    }
    indices.push(k, k + 2, k + 3, k, k + 3, k + 1)
    part(0, center, 0.092, w - 0.061, h + 0.082, 0.047, metal)
    part(0, low + h * 0.558, 0.156, w - 0.022, 0.053, 0.084, metal)
    part(0, low + h * 0.818, 0.161, w - 0.022, 0.056, 0.089, metal)
    part(0, low, 0.171, w - 0.023, 0.069, 0.211, metal)
    part(0, low + h + 0.034, 0.171, w - 0.022, 0.116, 0.161, metal)
    part(0, low + h - 0.262, 0.19, w - 0.041, 0.514, 0.044, 0x716962, 'fabric')
    const [m, n] = point(0, 0.379)
    addLight(m, n, 2.891, 5.626, 1.57, yaw, 2)
    addLight(m, n, 2.334, 4.14, 1.312, yaw)
  }
  const panel = addMesh(geometry(pos, indices, null, uv), opaque, group('indoors'), false, false)
  glass.set(r, { u, v, center, h, panel, n: points.length - 1, window: r.window, omit: 'halpern' })
}
export function glazing(r, coordinates) {
  if (r.blinds) {
    buildPane(r, coordinates, r.blinds)
    return
  }
  if (!r.window || (r.type === 'learning' && r.id === '2830')) return
  if (r.curve) return curvedGlazing(r, coordinates)
  const pane = buildPane(r, coordinates, r.window)
  if (r.corner) pane.corner = buildPane(r, coordinates, r.corner)
  glass.set(r, pane)
}
// The fifth-floor AQ ribbon walls have 152 mm wide returns in the SFU
// outlines. Locate the centres in window coordinates so that asymmetric
// end panes, blinds and sun streaks all follow the same structural grid.
export function aqMullions(r, [x, z, yaw, length]) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    result = []
  const ring = r.p[0]
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i],
      [bx, bz] = ring[(i + 1) % ring.length]
    const dx = bx - ax,
      dz = bz - az
    if (Math.abs(Math.abs(dx * c - dz * s) - 0.1524) > 0.003 || Math.abs(dx * s + dz * c) > 0.004)
      continue
    const u = (ax + bx) * 0.5 - x,
      v = (az + bz) * 0.5 - z
    const pos = u * c - v * s,
      depth = u * s + v * c
    if (Math.abs(pos) < length / 2 - 0.182 && depth > 0.026 && depth < 0.068) result.push(pos)
  }
  return result.sort((a, b) => a - b)
}

function buildPane(r, coordinates, opening) {
  const [x, z, yaw, length] = opening,
    { point, part } = coordinates(x, z, yaw)
  const aq = r.b === 'AQ',
    strip = aq && r.id.startsWith('5')
  const west = r.b === 'WMC',
    brown = r.b === 'RCB'
  const south = r.b === 'SECB'
  const north = (r.b === 'SWH' || r.b === 'BLU') && r.desks
  const bars = strip ? aqMullions(r, opening) : []
  const n = bars.length
    ? bars.length + 1
    : brown
      ? Math.max(3, Math.round(length / 1.561))
      : west
        ? Math.max(3, Math.round(length / 1.524))
        : south
          ? 6
          : Math.max(2, Math.round(length / (north ? 1.045 : strip ? 1.38 : aq ? 1.644 : 1.343)))
  const line = bars.length
    ? [-length / 2, ...bars, length / 2]
    : Array.from({ length: n + 1 }, (_, i) => (i / n - 0.5) * length)
  const center = opening[6] ?? (south ? 1.693 : 1.783),
    h = opening[7] ?? (aq ? 1.59 : south ? 2.068 : 1.802),
    y = center - h * 0.5
  const [u, v] = point(0, 0.123)
  const panel =
    !r.blinds && addMesh(new T.PlaneGeometry(length, h), opaque, group('indoors'), false, false)
  if (panel) {
    panel.position.set(u, center, v)
    panel.rotation.y = yaw
  }
  const frame = aq ? 0x4b4d49 : south || north || west || brown ? 0xbab9ac : 0x46525a
  part(0, center, 0.095, length + 0.14, h + 0.153, 0.054, frame)
  part(0, y - 0.059, 0.211, length + 0.28, 0.118, 0.395, 0xd1c6b0, 'plaster')
  part(0, y + h + 0.086, 0.198, length + 0.194, 0.15, 0.258, 0xc7c3b6)
  if (!brown) part(0, y + h * 0.298, 0.167, length, 0.064, 0.081, frame)
  for (let i = 0; i <= n; i++) {
    const u = line[i]
    const width = bars.length && i > 0 && i < n ? 0.152 : 0.061
    part(u, center, 0.16, width, h + 0.11, 0.105, frame)
    part(u + width * 0.31, center, 0.201, 0.017, h + 0.06, 0.054, 0x797870)
  }
  if (south) {
    const w = length / 3
    for (let i = 0; i <= 3; i++) {
      const u = (i / 3 - 0.5) * length
      const v = u + (i === 0 ? 0.271 : i === 3 ? -0.271 : 0)
      part(v, center, 0.233, i === 0 || i === 3 ? 0.569 : 1.108, h + 0.244, 0.244, 0xe2daca, 'plaster')
    }
    for (const i of [-1, 0, 1]) {
      part(i * w, center - 0.144, 0.259, w - 1.12, 0.051, 0.072, 0xded8c9)
      part(i * w, y + 0.33, 0.276, w - 1.03, 0.664, 0.044, 0x9b9e96)
      for (let s = 0; s < 5; s++)
        part(i * w, y + h - 0.061 * s, 0.252, w - 0.932, 0.048, 0.091, 0xede7dc)
    }
  } else if (north) {
    part(0, y + h + 0.139, 0.188, length + 0.302, 0.245, 0.271, 0xe7dfc9)
    const pitch = length / n
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) * 0.5) * pitch
      const drop = (i % 4 === 0 ? 0.526 : 0.323) + 0.047 * Math.cos(i * 623.336)
      part(u, y + h - drop * 0.5, 0.254, pitch - 0.033, drop, 0.018, 0xe7e6df, 'fabric')
      part(u, y + h - drop, 0.262, pitch - 0.047, 0.026, 0.022, 0x92918e)
    }
  } else if (west && ['2200', '2202'].includes(r.id)) {
    // The dark vertical blinds at the back of the paired lower classrooms.
    part(0, y + h + 0.061, 0.319, length + 0.216, 0.145, 0.193, 0x777472)
    const count = Math.ceil(length / 0.162),
      pitch = length / count
    for (let j = 0; j < count; j++) {
      const u = (j + 0.5 - count / 2) * pitch
      const angle = 0.337 + 0.096 * Math.sin(j * 0.295)
      const bottom = 0.254 + 0.021 * Math.sin(j * 1.762)
      part(
        u,
        (bottom + y + h) / 2,
        0.377,
        pitch * 1.119,
        y + h - bottom,
        0.021,
        0x716f70,
        'fabric',
        angle,
      )
      part(u, bottom + 0.033, 0.377, pitch * 1.103, 0.046, 0.026, 0x5b595b, 'inside', angle)
    }
    part(0, 0.202, 0.322, length, 0.194, 0.15, 0xc3bcb2)
  } else if (west || brown) {
    const stop = west ? 0.404 : 0.328
    const color = west ? 0xb0a79a : 0xe2dfd3
    const shade =
      {
        2260: 0.422,
        2268: 0.369,
        2501: 0.196,
        2521: 0.62,
        2523: 0.69,
        3251: 0.544,
        3517: 0.153,
        3535: 0.304,
        5100: 0.42,
        6100: 0.478,
        6136: 0.429,
        6125: 0.226,
      }[r.id] ?? 0.061
    part(0, y + h + 0.096, 0.193, length + 0.329, 0.194, 0.244, color)
    part(0, y - 0.219, 0.166, length + 0.225, 0.231, 0.18, color)
    for (let j = 0; j < n; j++) {
      const t = length / n,
        u = (j + 0.5 - n * 0.5) * t,
        drop = (shade + 0.034 * Math.sin(j * 5.122)) * h
      const at = u - t * 0.5
      part(u, y + h - drop * 0.5, 0.195, t - 0.045, drop, 0.024, west ? 0xb6afa0 : 0xd5d0bd, 'fabric')
      part(u, y + h - drop, 0.232, t - 0.028, 0.024, 0.039, 0x8e8a82)
      if (j > 0 && (!west || (r.id === '2523' && j === 2))) {
        const wide = brown ? 0.144 : r.id === '2523' ? 0.427 : 0.057
        part(at, center, 0.22, wide, h + 0.139, 0.209, color, 'plaster')
        part(at, y + h + 0.037, 0.239, wide + 0.056, 0.068, 0.239, color)
      }
      if (west) {
        part(u, y + stop, 0.194, t - 0.089, 0.051, 0.079, 0x515454)
        part(u, y + stop * 0.5, 0.226, t - 0.065, stop, 0.059, 0x79746a)
        for (let k = 0; k < 6; k++)
          part(u, y + stop * 0.18 + k * 0.052, 0.268, t - 0.076, 0.031, 0.05, 0xb6b6af)
      }
    }
    if (brown) {
      for (let j = 0; j <= 2; j++)
        part(0, y - 0.174 - j * 0.058, 0.269, length + 0.04, 0.031, 0.066, 0xbfbcb5)
    }
  } else if (strip) {
    // The dark pelmet and the radiator enclosure run across the complete
    // window wall. Give each roller its own end bar and pull cord.
    part(0, y + h + 0.164, 0.244, length + 0.33, 0.292, 0.259, 0x68402b, 'oak')
    part(0, y + h + 0.023, 0.299, length + 0.35, 0.043, 0.154, 0x905a39, 'oak')
    part(0, y - 0.135, 0.209, length + 0.237, 0.112, 0.329, 0x875035, 'oak')
    part(0, y * 0.437, 0.193, length + 0.177, y * 0.758, 0.259, 0xa77748, 'oak')
    for (let j = 0; j < 6; j++)
      part(0, y - 0.327 + j * 0.033, 0.336, length + 0.188, 0.014, 0.034, 0x60432a)
    const shade =
      {
        5016: 0.512,
        5020: 0.731,
        5046: 0.636,
        5039: 0.42,
        5025: 0.284,
        5048: 0.369,
        5019: 0.341,
        5037: 0.19,
      }[r.id] ?? 0.084
    for (let i = 0; i < n; i++) {
      const pitch = line[i + 1] - line[i]
      const xx = line[i] + pitch * 0.5
      const drop = h * (shade + (shade > 0.126 ? Math.sin(i * 8.71) * 0.038 : 0))
      part(xx, y + h - drop / 2, 0.288, pitch - 0.028, drop, 0.014, 0xe8e8e1, 'fabric')
      part(xx, y + h - drop, 0.289, pitch - 0.019, 0.029, 0.027, 0xb2b4ab)
      part(xx + pitch * 0.451, y + h * 0.741, 0.317, 0.009, h * 0.52, 0.011, 0x7c746b)
      part(xx + pitch * 0.451, y + h * 0.489, 0.318, 0.026, 0.068, 0.025, 0x544937)
    }
  } else
    for (let j = 0; j < (aq ? 3 : 4); j++)
      part(
        0,
        y + h - j * 0.058,
        0.246,
        length + 0.072,
        0.044,
        0.116,
        0xf2eee9,
        'inside',
        0,
        false,
        -0.51,
      )
  if (r.blinds) return
  for (let i = 0; i < n; i++) {
    const [a, b] = point((line[i] + line[i + 1]) * 0.5, 0.216)
    addLight(a, b, 2.12, 4.82, strip ? 1.133 : 1.59, yaw, 2)
    addLight(a, b, 1.758, 3.553, strip ? 1.213 : 1.59, yaw)
  }
  return { u, v, center, h, panel, n, window: opening, bars }
}
export function windowView(renderer, exterior, forest, water, settings, showers) {
  const direction = new T.Vector3(),
    exteriorNodes = new Set(exterior)
  sun.layers.enable(foregroundLayer)
  hemi.layers.enable(foregroundLayer)
  const frustum = new T.Frustum()
  function makePass(secondary) {
    const eye = new T.PerspectiveCamera()
    let crop = null
    function projectSection(near, far, distance, offset, height) {
      const [left, right, bottom, top] = crop
      const ratio = near / distance
      eye.near = near
      eye.far = far
      eye.projectionMatrix.makePerspective(
        (left - offset) * ratio,
        (right - offset) * ratio,
        (top - height) * ratio,
        (bottom - height) * ratio,
        near,
        far,
      )
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
    }
    let image,
      previous = null,
      lastFrame = -1000,
      lastDay = -1,
      lastCover = -1
    const old = new T.Vector3()
    const live = new T.MeshBasicMaterial()
    live.name = 'Courtyard view'
    live.userData.shared = true
    const capture = new T.Matrix4(),
      origin = new T.Matrix4(),
      lastDirection = new T.Vector3()
    const project = new T.ShaderMaterial({
      uniforms: { worldView: { value: capture }, image: { value: null } },
      vertexShader: `
      uniform mat4 worldView;
      varying vec4 viewPosition;
      void main(){
        viewPosition=worldView*vec4(position,1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      uniform sampler2D image;
      varying vec4 viewPosition;
      void main(){
        vec2 uv=viewPosition.xy/viewPosition.w*.5+.5;
        gl_FragColor=texture2D(image,uv);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
    project.userData.shared = true
    function bind(aperture) {
      if (aperture === previous) return
      if (previous) previous.panel.material = opaque
      previous = aperture
      crop = null
      lastFrame = -1000
    }
    function draw(camera, day, aperture, visible) {
      bind(aperture)
      const { x, y, z } = camera.position
      const { u, v, center, h, panel } = aperture,
        [, , a, w, clearance, elevation] = aperture.window
      const s = Math.sin(a),
        c = Math.cos(a),
        dx = x - u,
        dz = z - v
      const offset = dx * c - dz * s,
        d = dx * s + dz * c
      const curved = !!aperture.omit
      if (!curved && d < 0.054) return
      if (!secondary) {
        indoorUniforms.uPane.value.set(u, v, s, c)
        indoorUniforms.uFrame.value.set(w, center, h, aperture.n)
        const bars = aperture.bars
        indoorUniforms.uBars.value.set(bars?.[0] ?? 0, bars?.length ? 1.524 : 0)
        if (
          Math.abs(lastDay - day) > 0.001 ||
          Math.abs(lastCover - cover.value) > 0.01 ||
          lastFrame < 0
        ) {
          lighting(day)
          const v = sunDir.value
          indoorUniforms.uDayBeam.value.set(
            v.x,
            v.y,
            v.z,
            Math.max(0, 1 - night.value * 1.41) * (1 - 0.91 * cover.value),
          )
          lighting(1, true)
        }
      }
      if (!visible) return
      // The garden wall is 31 m across. Spend the same texture budget on
      // the portion in view, with a margin for short pans between updates.
      const bounds =
        !curved &&
        w > 4 &&
        visibleSection(
          { x: u, y: center, z: v, a, w, h },
          frustum.setFromProjectionMatrix(viewProjection),
        )
      const [left, right, bottom, top] = bounds || [-w / 2, w / 2, -h / 2, h / 2]
      const covered = crop && left >= crop[0] && right <= crop[1] && bottom >= crop[2] && top <= crop[3]
      const now = performance.now(),
        low = settings.quality === 'Performance'
      const wet = conditions.value.y + conditions.value.z > 0.012
      const turn = curved ? lastDirection.distanceToSquared(direction) : 0
      const fixed = turn < 0.00002
      // A jump to a seat or a sharp turn at the curved glazing changes the
      // projection immediately. Only throttle small continuous movements.
      const shift = old.distanceToSquared(camera.position)
      const incremental = shift < 0.2 ** 2 && turn < 0.026 && Math.abs(lastDay - day) < 0.03
      if (
        (curved || covered) &&
        ((incremental && now - lastFrame < (low ? 71 : secondary ? 63 : 24)) ||
          (fixed &&
            !wet &&
            Math.abs(lastCover - cover.value) < 0.01 &&
            now - lastFrame < 729 &&
            shift < 0.000225 &&
            Math.abs(lastDay - day) < 0.002))
      )
        return
      if (!image) {
        image = new T.WebGLRenderTarget(1152, 400, {
          type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
          depthBuffer: true,
          samples: 0,
        })
        live.map = image.texture
        project.uniforms.image.value = image.texture
      }
      const { outside } = aperture
      eye.position.set(outside ? outside.x + dx : x, y + elevation, outside ? outside.z + dz : z)
      if (curved) {
        image.setSize(1024, 624)
        eye.quaternion.copy(camera.quaternion)
        eye.near = 0.12
        eye.far = 2200
        eye.fov = camera.fov + 13
        eye.aspect = camera.aspect
        eye.updateProjectionMatrix()
        eye.updateMatrixWorld()
        capture.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
        capture.multiply(origin.makeTranslation(0, elevation, 0))
        lastDirection.copy(direction)
      } else {
        const scale = secondary ? 0.625 : low ? 0.761 : settings.quality === 'High' ? 1.25 : 1
        image.setSize(
          Math.round(1280 * scale),
          Math.round(Math.min(736, Math.max(368, (1280 * h) / w)) * scale),
        )
        const padX = (right - left) * 0.12,
          padY = (top - bottom) * 0.12
        crop = [
          Math.max(left - padX, -w / 2),
          Math.min(right + padX, w / 2),
          Math.max(bottom - padY, -h / 2),
          Math.min(top + padY, h / 2),
        ]
        const spanX = crop[1] - crop[0],
          spanY = crop[3] - crop[2]
        image.texture.repeat.set(w / spanX, h / spanY)
        image.texture.offset.set((-w / 2 - crop[0]) / spanX, (-h / 2 - crop[2]) / spanY)
        eye.rotation.set(0, a, 0)
        projectSection(d + clearance, 2200, d, offset, y - center)
      }
      const saved = []
      for (const child of scene.children) {
        if (child.isLight) continue
        saved.push([child, child.visible])
        child.visible = exteriorNodes.has(child) && child.name !== aperture.omit
      }
      const renderTarget = renderer.getRenderTarget()
      const clear = renderer.autoClear
      try {
        lighting(day)
        showers(true, settings.quality, eye)
        const pos = eye.position
        detailRange(pos.x, pos.y, pos.z, settings.quality)
        forest(pos.x, pos.y, pos.z, settings.quality)
        water.visible = (pos.x + 30.6) ** 2 + pos.z ** 2 < 119 ** 2
        renderer.setRenderTarget(image)
        if (!curved)
          windowWell.set(
            outside?.x ?? u,
            outside?.z ?? v,
            elevation - 0.046,
            Math.hypot(w / 2, clearance) + 3.38,
          )
        renderer.render(scene, eye)
        // The main pass must clip the outer wall. Fill the narrow depth
        // interval it omitted with the same textured ground seen outside.
        if (!curved && clearance > 0.001) {
          eye.layers.set(foregroundLayer)
          projectSection(d + 0.0001, d + clearance + 0.003, d, offset, y - center)
          renderer.autoClear = false
          renderer.clearDepth()
          renderer.render(scene, eye)
        }
        panel.material = curved ? project : live
        lastFrame = now
        lastDay = day
        lastCover = cover.value
        old.copy(camera.position)
      } finally {
        windowWell.w = 0
        eye.layers.set(0)
        renderer.autoClear = clear
        renderer.setRenderTarget(renderTarget)
        for (let [node, visible] of saved) node.visible = visible
        lighting(1, true)
      }
    }
    return { bind, draw }
  }
  // In corner rooms and atriums the two glazed walls have different near
  // planes. They need independent cameras so that the parallax stays correct.
  const main = makePass(false),
    other = makePass(true)
  return (camera, day) => {
    const { x, z } = camera.position
    camera.getWorldDirection(direction)
    const room = roomAt(x, z),
      aperture = room && glass.get(room)
    const views =
      room && !(room.type === 'learning' && !aperture)
        ? aperture
          ? [{ item: aperture, score: aperture.omit ? 1 : coverageForRoom(camera, aperture) }]
          : []
        : visibleWindows(camera)
    if (aperture?.corner) {
      views.push({ item: aperture.corner, score: coverageForRoom(camera, aperture.corner) })
      views.sort((a, b) => b.score - a.score)
    }
    const a = views[0],
      b = settings.quality !== 'Performance' && views[1]?.score > 0.009 ? views[1] : null
    main.bind(a?.item)
    other.bind(b?.item)
    indoorUniforms.uFrame.value.x = 0
    if (a) main.draw(camera, day, a.item, a.score > 0)
    if (b) other.draw(camera, day, b.item, true)
  }
}
function coverageForRoom(camera, aperture) {
  viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  return coverage(aperture)
}
