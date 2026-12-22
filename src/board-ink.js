export function trace(ctx, strokes) {
  const { width: w, height: h } = ctx.canvas
  ctx.save()
  ctx.clearRect(0, 0, w, h)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  for (const { points, colour, size, text, clear } of strokes) {
    if (clear) {
      ctx.clearRect(0, 0, w, h)
      continue
    }
    ctx.globalCompositeOperation = colour ? 'source-over' : 'destination-out'
    ctx.strokeStyle = ctx.fillStyle = colour || '#000'
    ctx.lineWidth = h * size
    const [x, y] = points
    if (text) {
      ctx.font = '600 ' + Math.round(h * size) + 'px system-ui,sans-serif'
      ctx.textBaseline = 'middle'
      const length = Math.min(w * 0.955, ctx.measureText(text).width)
      ctx.fillText(
        text,
        Math.min(w - length - w * 0.014, x * w),
        Math.max(h * 0.085, Math.min(h * 0.915, y * h)),
        w * 0.955,
      )
    } else {
      ctx.beginPath()
      ctx.moveTo(x * w - 0.01, y * h)
      for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i] * w, points[i + 1] * h)
      ctx.stroke()
    }
  }
  ctx.restore()
}
