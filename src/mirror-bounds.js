import { Matrix4, Vector4 } from 'three'

// Clip a horizontal rectangular mirror in homogeneous screen space before
// dividing by W. This also handles cameras directly over or inside its extent.
// The reflected camera reverses X. Pad the result for ripples and filtering.
export function mirrorBounds(surface, target) {
  const view = new Matrix4(),
    corner = new Vector4()
  surface.geometry.computeBoundingBox()
  const { min, max } = surface.geometry.boundingBox
  const u = [min.x, max.x, max.x, min.x],
    v = [min.y, min.y, max.y, max.y]
  let a = new Float64Array(48),
    b = new Float64Array(48),
    n = 0
  function clip(component, sign) {
    let t = 0,
      j = n - 3
    for (let i = 0; i < n; j = i, i += 3) {
      const prev = a[j + 2] + sign * a[j + component]
      const next = a[i + 2] + sign * a[i + component]
      if (prev < 0 !== next < 0) {
        const mix = prev / (prev - next)
        for (let k = 0; k < 3; k++) b[t++] = a[j + k] + mix * (a[i + k] - a[j + k])
      }
      if (next >= 0) {
        b[t++] = a[i]
        b[t++] = a[i + 1]
        b[t++] = a[i + 2]
      }
    }
    const q = a
    a = b
    b = q
    n = t
  }
  return function restrict(camera, padding, testOnly = false) {
    const width = target.width,
      height = target.height
    view
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(surface.matrixWorld)
    n = 0
    for (let i = 0; i < 4; i++) {
      corner.set(u[i], v[i], 0, 1).applyMatrix4(view)
      a[n++] = -corner.x
      a[n++] = corner.y
      a[n++] = corner.w
    }
    clip(0, 1)
    clip(0, -1)
    clip(1, 1)
    clip(1, -1)
    if (!n) return false
    let x1 = 1,
      y1 = 1,
      x2 = 0,
      y2 = 0
    for (let i = 0; i < n; i += 3) {
      const w = a[i + 2]
      if (w < 0.00001) {
        if (testOnly) return false
        target.scissorTest = false
        return true
      }
      const x = 0.5 + a[i] / (2 * w),
        y = 0.5 + a[i + 1] / (2 * w)
      x1 = Math.min(x1, x)
      x2 = Math.max(x2, x)
      y1 = Math.min(y1, y)
      y2 = Math.max(y2, y)
    }
    const left = Math.max(0, Math.floor((x1 - padding) * width)),
      bottom = Math.max(0, Math.floor((y1 - padding) * height))
    const right = Math.min(width, Math.ceil((x2 + padding) * width)),
      top = Math.min(height, Math.ceil((y2 + padding) * height))
    if (testOnly) {
      const { x, y, z, w } = target.scissor
      return left >= x && bottom >= y && right <= x + z && top <= y + w
    }
    target.scissor.set(left, bottom, right - left, top - bottom)
    target.scissorTest = true
    return true
  }
}
