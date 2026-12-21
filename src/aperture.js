// Clip the aperture against the current camera frustum, in local metres.
// Near the glass most of the plane is off screen. Use the full render
// target on the part that is still in sight, even at a grazing angle.
export function visibleSection(q, frustum) {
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
