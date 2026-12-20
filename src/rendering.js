import { conditions } from './weather.js'
import { mirrorBounds } from './mirror-bounds.js'
import * as T from 'three'
import { time, sunDir } from './kit.js'

let reflecting = false
let generation = 0
export function resetLighting(renderer) {
  // A restored WebGL context has new textures even at the same camera pose.
  generation++
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
}

// Cache reflections when the lens is stationary. The ripples are evaluated
// in the pond shader on every frame, independently of this reflected view.
export function reflection(surface, renderer, quality) {
  const target = surface.getRenderTarget()
  const w = target.width,
    h = target.height
  const restrict = surface.userData.crop ? mirrorBounds(surface, target) : null
  if (!supportsHDR(renderer)) target.texture.type = T.UnsignedByteType
  const render = surface.onBeforeRender
  const view = new T.Matrix4(),
    projection = new T.Matrix4(),
    dir = new T.Vector3(),
    weather = new T.Vector3()
  let last = -100,
    version,
    previous
  surface.onBeforeRender = function (gl, world, camera, ...args) {
    if (reflecting) return
    const { range } = surface.userData
    if (range && surface.position.distanceToSquared(camera.position) > range * range) return
    const q = quality()
    if (q !== previous) {
      const scale = q === 'Performance' ? 0.625 : q === 'High' ? 1.5 : 1
      target.setSize(Math.round(w * scale), Math.round(h * scale))
      previous = q
      last = -100
    }
    const now = time.value
    const fixed = view.equals(camera.matrixWorldInverse) && projection.equals(camera.projectionMatrix)
    const age = now - last
    if (
      version === generation &&
      age >= 0 &&
      age < (q === 'High' ? 0.031 : q === 'Performance' ? 0.102 : 0.064) &&
      fixed &&
      weather.distanceToSquared(conditions.value) < 0.001 &&
      dir.distanceToSquared(sunDir.value) < 0.00001
    )
      return
    if (restrict) {
      if (!surface.userData.crop) target.scissorTest = false
      else if (!restrict(camera, 0.011 + 0.045 * conditions.value.y)) return
    }
    version = generation
    last = now
    view.copy(camera.matrixWorldInverse)
    projection.copy(camera.projectionMatrix)
    dir.copy(sunDir.value)
    weather.copy(conditions.value)
    reflecting = true
    try {
      render.call(surface, gl, world, camera, ...args)
    } finally {
      reflecting = false
    }
  }
}
export function supportsHDR(renderer) {
  return (
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float')
  )
}

// Never reuse a shadow projection after moving the sun or crossing a tile
// boundary. Between updates the only animated casters are the students.
export function shadeBudget(renderer, sun, settings) {
  const position = new T.Vector3(),
    aim = new T.Vector3()
  let last = -100,
    quality
  renderer.shadowMap.autoUpdate = false
  return function refresh(moving) {
    const q = settings.quality,
      low = q === 'Performance'
    const size = Math.min(renderer.capabilities.maxTextureSize, low ? 1280 : q === 'High' ? 3072 : 2048)
    if (quality !== q) {
      quality = q
      if (sun.shadow.mapSize.width !== size) {
        sun.shadow.map?.dispose()
        sun.shadow.map = null
        sun.shadow.mapSize.set(size, size)
      }
      sun.shadow.radius = low ? 1.55 : q === 'High' ? 2.6 : 2
      last = -100
    }
    const interval = q === 'High' || (moving && !low) ? 0 : low ? (moving ? 0.032 : 0.078) : 0.048
    const now = time.value
    if (
      now < last ||
      now - last >= interval ||
      !position.equals(sun.position) ||
      !aim.equals(sun.target.position) ||
      !sun.shadow.map
    ) {
      position.copy(sun.position)
      aim.copy(sun.target.position)
      last = now
      renderer.shadowMap.needsUpdate = true
    }
  }
}
