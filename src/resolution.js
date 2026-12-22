// Reduce the 3D drawing buffer under sustained load. Menus, map labels and
// touch targets always use CSS pixels. A fast spell must last longer than
// a slowdown so the scene doesn't keep changing resolution at the threshold.
export function adaptiveResolution() {
  let scale = 1,
    elapsed = 0,
    frames = 0,
    headroom = 0
  function reset() {
    scale = 1
    elapsed = frames = headroom = 0
  }
  function sample(ms) {
    if (ms <= 0 || ms > 250) return false
    frames++
    elapsed += ms
    if (elapsed < 2500) return false
    const fps = (frames * 1000) / elapsed
    elapsed = frames = 0
    const before = scale
    if (fps < 27) {
      scale = Math.max(0.65, scale - (fps < 20 ? 0.2 : 0.1))
      headroom = 0
    } else if (fps >= 45) {
      if (++headroom >= 3) {
        scale = Math.min(1, scale + 0.1)
        headroom = 0
      }
    } else headroom = 0
    return before !== scale
  }
  return {
    reset,
    sample,
    get scale() {
      return scale
    },
  }
}
export function pixelRatio({ width, height, quality, density }) {
  const high = quality === 'High',
    low = quality === 'Performance'
  const maxPixels = low ? 920000 : high ? 4200000 : 2140000
  return Math.min(high ? 2 : low ? 1.25 : 1.5, density, Math.sqrt(maxPixels / (width * height)))
}
