import { conditions } from './weather.js'
import { defaultCameraDistance } from './space.js'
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

// A wider reflection covers small turns. Reproject all four corner rays
// into the capture so even a narrow portrait view stays inside its border.
function mirrorCoverage() {
  const ray = new T.Vector4(),
    reproject = new T.Matrix4()
  return (camera, captured) => {
    reproject
      .multiplyMatrices(captured.projectionMatrix, captured.matrixWorldInverse)
      .multiply(camera.matrixWorld)
    for (let x = -1; x <= 1; x += 2)
      for (let y = -1; y <= 1; y += 2) {
        ray.set(x, y, 0, 1).applyMatrix4(camera.projectionMatrixInverse)
        ray.w = 0
        ray.applyMatrix4(reproject)
        if (Math.max(Math.abs(ray.x), Math.abs(ray.y)) > ray.w * 0.998) return false
      }
    return true
  }
}

const qualityBudget = {
  Performance: {
    scale: 0.625,
    border: 0.14,
    still: 0.18,
    moving: 0.064,
    travel: 0.16,
    shadowStill: 0.142,
    shadowMoving: 0.06,
  },
  Balanced: {
    scale: 1,
    border: 0.085,
    still: 0.116,
    moving: 0.04,
    travel: 0.1,
    shadowStill: 0.095,
    shadowMoving: 0.032,
  },
  High: {
    scale: 1.5,
    border: 0,
    still: 0.047,
    moving: 0,
    travel: 0,
    shadowStill: 0.064,
    shadowMoving: 0.021,
  },
}

// A third-person orbit moves the eye about 33 cm and turns it 4.5 degrees
// per frame at 30 fps. Portrait lenses need a wider horizontal margin.
const pondBudget = { ...qualityBudget.Performance, border: 0.205, portraitBorder: 0.29, orbit: 0.36 }

// The pond shader continues to animate its ripples on every frame.
export function reflection(surface, renderer, quality) {
  const target = surface.getRenderTarget()
  const w = target.width,
    h = target.height
  const restrict = surface.userData.crop ? mirrorBounds(surface, target) : null
  const covered = mirrorCoverage()
  if (!supportsHDR(renderer)) target.texture.type = T.UnsignedByteType
  const render = surface.onBeforeRender
  const capture = new T.PerspectiveCamera(),
    model = new T.Matrix4(),
    projection = new T.Matrix4(),
    dir = new T.Vector3(),
    weather = new T.Vector3()
  const texture = surface.material.uniforms.textureMatrix.value
  const saved = new T.Matrix4(),
    inverse = new T.Matrix4(),
    shift = new T.Matrix4()
  const delta = new T.Vector3(),
    focus = new T.Vector3(),
    from = new T.Vector3()
  const shifted = { projectionMatrix: capture.projectionMatrix, matrixWorldInverse: new T.Matrix4() }
  // Keep distant reflections aligned as the eye moves. Work in the mirror's
  // local coordinates, where reflection reverses only the Z component.
  // Never sample an unrendered part of a cropped target.
  function reuse(camera, budget, padding) {
    delta.subVectors(capture.position, camera.position)
    const travel = delta.lengthSq()
    if (travel > budget.travel ** 2) {
      if (!budget.orbit || travel > budget.orbit ** 2) return false
      // Let the eye orbit a nearly fixed player, but keep the shorter
      // limit on sideways movement where parallax is much easier to see.
      const a = capture.matrixWorld.elements,
        b = camera.matrixWorld.elements
      focus
        .set(a[8] - b[8], a[9] - b[9], a[10] - b[10])
        .multiplyScalar(defaultCameraDistance)
        .sub(delta)
      if (focus.lengthSq() > budget.travel ** 2) return false
    }
    if (!covered(camera, capture)) return false
    if (travel === 0) {
      texture.copy(saved)
      return true
    }
    // The pond mainly reflects the surrounding AQ facade. Approximate that
    // plane at eight metres above the water. The camera's own height sets
    // the fraction of lateral motion that reaches the reflected image.
    const parallax = restrict ? 8 / (8 + Math.max(0, from.z)) : 1
    if (cropped && target.scissorTest) {
      delta.multiplyScalar(parallax)
      shifted.matrixWorldInverse.copy(capture.matrixWorldInverse).multiply(shift.makeTranslation(delta))
      if (!restrict(shifted, padding, true)) return false
    }
    delta.copy(camera.position).applyMatrix4(inverse).sub(from)
    if (delta.z + from.z <= 0.02) return false
    if (delta.lengthSq() > Math.max(0.1, from.z * 0.2) ** 2) return false
    delta.multiplyScalar(parallax)
    texture.multiplyMatrices(saved, shift.makeTranslation(-delta.x, -delta.y, delta.z))
    return true
  }
  let last = -Infinity,
    previous,
    version,
    cropped
  surface.onBeforeRender = function (gl, world, camera, ...args) {
    if (reflecting) return
    const { range, crop } = surface.userData
    if (range && surface.position.distanceToSquared(camera.position) > range * range) return
    const q = quality()
    const budget = restrict && q === 'Performance' ? pondBudget : qualityBudget[q]
    if (q !== previous) {
      target.setSize(Math.round(w * budget.scale), Math.round(h * budget.scale))
      previous = q
      last = -Infinity
    }
    const now = time.value,
      age = now - last
    const padding = 0.011 + 0.045 * conditions.value.y
    if (
      age >= 0 &&
      age < budget.still &&
      !surface.forceUpdate &&
      version === generation &&
      cropped === crop &&
      model.equals(surface.matrixWorld) &&
      projection.equals(camera.projectionMatrix) &&
      weather.distanceToSquared(conditions.value) < 0.001 &&
      dir.distanceToSquared(sunDir.value) < 0.00001
    ) {
      if (capture.matrixWorldInverse.equals(camera.matrixWorldInverse)) {
        texture.copy(saved)
        return
      }
      if (age < budget.moving && reuse(camera, budget, padding)) return
    }
    // Leave the player's projection and the main pass completely untouched.
    capture.copy(camera, false)
    const { border, portraitBorder = border } = budget
    const horizontal = camera.aspect < 1 ? portraitBorder : border
    capture.projectionMatrix.elements[0] /= 1 + horizontal
    capture.projectionMatrix.elements[5] /= 1 + border
    capture.projectionMatrixInverse.copy(capture.projectionMatrix).invert()
    if (restrict) {
      if (!crop) target.scissorTest = false
      else if (!restrict(capture, padding + border * 0.32)) {
        last = -Infinity
        return
      }
    }
    last = now
    version = generation
    cropped = crop
    model.copy(surface.matrixWorld)
    projection.copy(camera.projectionMatrix)
    dir.copy(sunDir.value)
    weather.copy(conditions.value)
    reflecting = true
    // The outer render already updated the whole scene. Only the mirror
    // camera needs a new transform in this nested render.
    const updateWorld = world.matrixWorldAutoUpdate
    world.matrixWorldAutoUpdate = false
    try {
      render.call(surface, gl, world, capture, ...args)
      saved.copy(texture)
      inverse.copy(model).invert()
      from.copy(capture.position).applyMatrix4(inverse)
    } finally {
      world.matrixWorldAutoUpdate = updateWorld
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
    const interval = moving ? qualityBudget[q].shadowMoving : qualityBudget[q].shadowStill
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
