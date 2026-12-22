import { roomName, studentSeats, nearestSeat } from './inside.js'
import { icon } from './icons.js'
import { clamp } from './space.js'
export const hasSeats = (room) => !!room && studentSeats.some((s) => s.room === room)

// The plan faces the front of the room. Every mark uses the student's
// actual eye position in the model. Numbers are not real ticket labels.
export function seatPicker(panel, game, close, audio) {
  const { p } = game,
    room = p.room
  const [ox, oz, a] = room.fit,
    c = Math.cos(a),
    s = Math.sin(a)
  const local = (x, z) => [(x - ox) * c - (z - oz) * s, (x - ox) * s + (z - oz) * c]
  const seats = studentSeats.filter((q) => q.room === room).map((q) => ({ q, v: local(q.x, q.z) }))
  const outline = room.p.map((r) => r.map(([x, z]) => local(x, z)))
  const X = outline[0].map((v) => v[0]),
    Y = outline[0].map((v) => v[1])
  const left = Math.min(...X),
    top = Math.min(...Y),
    w = Math.max(...X) - left,
    h = Math.max(...Y) - top
  const initial = p.seat || nearestSeat(p)
  let selected = seats.find((k) => k.q === initial) || seats[0]
  panel.className = 'seat-picker'
  panel.innerHTML = `<button class="dismiss" data-act="close" aria-label="Cancel">${icon('x')}</button>
    <div class="seats-heading"><small>${icon('seat')} ${roomName(room)}</small><h2>Choose a seat</h2></div>
    <div class="seat-plot"><span>Front</span>
    <canvas tabindex="0" aria-label="Seat preview. Select a seat or navigate with arrow keys." role="application"></canvas></div>
    <div class="seat-meta"><span aria-live="polite"></span><small>Approximate layout</small></div>
    <button class="accent sit-here">${icon('seat')} Sit here</button>`
  const canvas = panel.querySelector('canvas'),
    ctx = canvas.getContext('2d')
  const meta = panel.querySelector('[aria-live]')
  const chart = panel.querySelector('.seat-plot')
  const items = panel.querySelector('.sit-here')
  let scale, width, height, radius
  const drawPoint = (x, y, r, color) => {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
  }
  function draw() {
    const toPixel = ([x, y]) => [
      width * 0.5 + (x - left - w * 0.5) * scale,
      height * 0.5 + (y - top - h * 0.5) * scale,
    ]
    ctx.clearRect(0, 0, width, height)
    ctx.beginPath()
    for (const ring of outline) {
      ring.forEach((pt, i) => (i ? ctx.lineTo(...toPixel(pt)) : ctx.moveTo(...toPixel(pt))))
      ctx.closePath()
    }
    ctx.fillStyle = '#fcfbf7'
    ctx.fill('evenodd')
    ctx.lineJoin = 'round'
    ctx.lineWidth = 1.3
    ctx.strokeStyle = '#c0c6c5'
    ctx.stroke()
    for (let [x, z, a, w] of room.doors || [room.door]) {
      ctx.beginPath()
      for (let q of [-1, 1])
        ctx.lineTo(...toPixel(local(x + q * w * Math.cos(a), z - q * w * Math.sin(a))))
      ctx.lineWidth = 3.6
      ctx.strokeStyle = '#749891'
      ctx.stroke()
    }
    const [x, y] = toPixel(local(ox, oz)),
      r = Math.min(39, scale * w * 0.178)
    ctx.beginPath()
    ctx.roundRect(x - r, y + 1, 2 * r, 3, 1.5)
    ctx.fillStyle = '#263e49'
    ctx.fill()
    for (const v of seats) {
      const [x, y] = toPixel(v.v)
      v.point = [x, y]
      if (v === selected) continue
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(a - v.q.angle)
      ctx.fillStyle = '#6c7d84'
      ctx.beginPath()
      ctx.roundRect(-radius, -radius * 0.95, 2 * radius, 1.89 * radius, 0.435 * radius)
      ctx.fill()
      if (radius > 4.48) {
        ctx.fillStyle = '#435860'
        ctx.beginPath()
        ctx.roundRect(-radius, 0.45 * radius, 2 * radius, 0.57 * radius, 0.274 * radius)
        ctx.fill()
      }
      ctx.restore()
    }
    const [px, py] = selected.point
    const rr = Math.max(5.36, radius * 1.08)
    drawPoint(px, py, rr + 3.7, '#dc20383b')
    drawPoint(px, py, rr + 1.4, 'white')
    drawPoint(px, py, rr, '#ce1231')
    drawPoint(px, py, rr * 0.316, 'white')
    const distance = Math.hypot(selected.q.x - ox, selected.q.z - oz)
    meta.textContent = distance.toFixed(1) + ' m to front'
    const portrait = innerWidth < 665 && innerHeight > innerWidth
    game.previewSeat(
      selected.q,
      portrait ? 0 : Math.min(0.19, (chart.clientWidth / innerWidth) * 0.45),
      portrait ? 0.263 : 0,
    )
  }
  function resize() {
    const dpr = Math.min(3, devicePixelRatio || 1)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = Math.ceil(width * dpr)
    canvas.height = Math.ceil(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    scale = Math.min((width - 21) / w, (height - 18) / h)
    radius = clamp(scale * 0.196, 1.36, 8.3)
    draw()
  }
  const confirm = () => {
    close()
    game.sit(selected.q)
    audio.tap(true)
  }
  function move(x, y) {
    let val = Infinity,
      choice
    for (const v of seats) {
      const d = (v.point[0] - x) ** 2 + (v.point[1] - y) ** 2
      if (d < val) {
        choice = v
        val = d
      }
    }
    if (choice && choice !== selected) {
      selected = choice
      draw()
    }
  }
  function select(e) {
    const rect = canvas.getBoundingClientRect()
    move(e.clientX - rect.left, e.clientY - rect.top)
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    select(e)
  }
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) select(e)
  }
  const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  function key(e) {
    const dir = directions[e.key]
    if (!dir || e.metaKey || e.altKey || e.ctrlKey) return
    e.preventDefault()
    e.stopPropagation()
    let best = Infinity,
      next
    for (const v of seats) {
      const x = v.v[0] - selected.v[0],
        z = v.v[1] - selected.v[1]
      const d = dir[0] * x + dir[1] * z
      if (d < 0.21) continue
      const score = d + 3.05 * Math.abs(dir[0] * z - dir[1] * x)
      if (score < best) {
        best = score
        next = v
      }
    }
    if (next) {
      selected = next
      draw()
    }
  }
  items.onclick = confirm
  document.addEventListener('keydown', key, true)
  resize()
  canvas.focus({ preventScroll: true })
  return {
    resize,
    enter: confirm,
    dispose() {
      document.removeEventListener('keydown', key, true)
      game.previewSeat(null)
    },
  }
}
