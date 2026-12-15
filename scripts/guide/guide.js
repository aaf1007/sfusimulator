'use strict'
const el = (id) => document.getElementById(id)
const rooms = JSON.parse(el('data').textContent)
el('data').remove()
const slug = (v) => v.toLowerCase().replace(/[^a-z0-9]/g, '')
const nodes = new Map(),
  list = el('items'),
  query = el('query'),
  building = el('building')
const drawer = el('drawer'),
  mobile = el('mobile'),
  focusBox = el('focus')
const unit = (n, s) => n.toLocaleString('en-CA') + ' ' + s + (n === 1 ? '' : 's')
const area = (s) =>
  Number(s).toLocaleString('en-CA', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' m²'
function field(tag, text, parent) {
  const node = document.createElement(tag)
  node.textContent = text
  parent.append(node)
  return node
}
let selected,
  filtered = [],
  activeMeasure = false,
  points = [],
  preview = null,
  transform = null
for (const name of [...new Set(rooms.map((r) => r.building))].sort()) {
  const option = field('option', name, building)
  option.value = name
}
for (const room of rooms) {
  room.terms = [
    room.code,
    room.ref,
    room.title,
    room.sourceType,
    room.building,
    room.alias,
    room.floor,
  ].map(slug)
  const row = document.createElement('button')
  field('strong', room.code, row)
  field('span', room.title, row)
  field('small', unit(room.seats.length / 3, 'seat'), row)
  row.onclick = () => choose(room, true)
  nodes.set(room, row)
}
function filter() {
  const q = slug(query.value),
    tokens = query.value.toLowerCase().trim().split(/\s+/).map(slug)
  const match = (r) => !building.value || r.building === building.value
  const rank = (r) => {
    if (!q) return 0
    if (r.terms[0] === q || r.terms[1] === q) return 0
    if (r.terms.some((k) => k === q)) return 1
    if (r.terms.some((k) => k.startsWith(q))) return 2
    if (r.terms.some((k) => k.includes(q))) return 3
    return tokens.every((t) => r.terms.some((k) => k.includes(t))) ? 4 : 5
  }
  filtered = rooms
    .filter(match)
    .map((r) => [r, rank(r)])
    .filter((a) => a[1] < 5)
    .sort((a, b) => a[1] - b[1])
    .map((a) => a[0])
  list.replaceChildren(...filtered.map((r) => nodes.get(r)))
  list.scrollTop = 0
  el('count').textContent = unit(filtered.length, 'room')
  el('reset').hidden = !query.value && !building.value
  if (!filtered.length) field('p', 'No matching rooms. Try a room number or clear the filters.', list)
  arrows()
}
function arrows() {
  for (const key of ['prev', 'next'])
    el(key).disabled = !filtered.length || (filtered.length === 1 && filtered[0] === selected)
}
function clear() {
  query.value = building.value = ''
  filter()
}
function reveal(r) {
  const node = nodes.get(r)
  if (!node?.isConnected || !node.offsetHeight) return
  const top = node.getBoundingClientRect().top - list.getBoundingClientRect().top
  if (top < 0 || top + node.offsetHeight > list.clientHeight)
    list.scrollTop += top - list.clientHeight * 0.38
}
function setLink(text, url) {
  const a = field('a', text, el('links'))
  a.href = url
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  a.insertAdjacentHTML('beforeend', '<svg aria-hidden="true"><use href="#open"/></svg>')
}
function choose(room, sync = false) {
  if (!room) return
  if (mobile.open) mobile.close()
  nodes.get(selected)?.removeAttribute('aria-current')
  selected = room
  nodes.get(room).setAttribute('aria-current', 'true')
  el('code').textContent = room.code
  el('place').textContent = room.building + '  ·  ' + room.floor
  el('title').textContent = room.title === room.code ? '' : room.title
  document.title = room.code + ' · SFU room guide'
  el('photo').src = 'data:image/webp;base64,' + room.image
  el('photo').alt = 'Inside ' + room.code + ' in SFU Simulator'
  el('drawing').setAttribute(
    'aria-label',
    room.code +
      ' with ' +
      unit(room.seats.length / 3, 'simulated seat') +
      ' and ' +
      unit(room.doors.length, 'door'),
  )
  el('tally').innerHTML =
    '<span><b>' +
    unit(room.seats.length / 3, 'seat') +
    '</b> in the game</span><span><b>' +
    area(room.area) +
    '</b> floor area</span>'
  const comparison = el('comparison')
  comparison.replaceChildren()
  const sourceName = room.ref.startsWith('DFA ')
    ? 'DFA 200 and 300'
    : room.ref === 'AQ 2113'
      ? 'AQ 2113 and 2113.1'
      : room.ref
  comparison.append('The game footprint and the 2024 plan for ' + sourceName + ' overlap by ')
  field('b', Number(room.iou).toFixed(3) + '%', comparison)
  comparison.append('. The published footprint covers ' + area(room.sourceArea) + '.')
  let note = room.method === 'Single record' ? '' : room.method
  if (room.ref === 'ASB 9700')
    note =
      'This lab follows the larger 2025 CSIL schematic. The percentage compares that reconstruction with the smaller room in the 2024 inventory.'
  else if (room.ref === 'AQ 2113')
    note = 'Includes the adjoining 2113.1 space, with a short connection across the partition.'
  else if (room.ref.startsWith('DFA '))
    note = 'Both levels lead into one auditorium. The comparison uses the two footprints together.'
  else if ('Seating diagram' in room.links)
    note =
      'The seating layout was fitted to SFU’s archived drawing. Individual positions may have changed.'
  else if (room.title.endsWith('Workshop'))
    note =
      'A drop-in study space. The seating layout is an estimate based on the department’s description.'
  else if (room.alias.includes('Math West'))
    note =
      'The room follows the Math West plan and published seating capacity. Individual positions are estimated.'
  else note = 'The seating and equipment are reconstructed. The percentage measures the outline alone.'
  el('explain').textContent = note
  el('links').replaceChildren()
  for (const [label, href] of Object.entries(room.links)) setLink(label, href)
  setLink('SFU room layer', 'https://www.arcgis.com/home/item.html?id=26cde9a93f4744a59f38da9b0dd2c63f')
  clearMeasure()
  reveal(room)
  arrows()
  if (sync && !focusBox.open && matchMedia('(max-width:1050px)').matches) window.scrollTo(0, 0)
  if (sync && location.hash.slice(1) !== room.key) location.hash = room.key
}
function viaHash() {
  const key = location.hash.slice(1) || 'AQ-03/3182'
  const r = rooms.find((q) => q.key === key) || rooms[0]
  if (r !== selected) {
    if (!filtered.includes(r)) clear()
    choose(r)
  }
}
function step(d) {
  const i = filtered.indexOf(selected)
  if (!filtered.length) return
  choose(
    filtered[i < 0 ? (d > 0 ? 0 : filtered.length - 1) : (i + d + filtered.length) % filtered.length],
    true,
  )
}
function browse() {
  if (matchMedia('(max-width:795px)').matches && !mobile.open) {
    mobile.append(drawer)
    mobile.showModal()
    reveal(selected)
  }
  query.focus()
  query.select()
}
el('prev').onclick = () => step(-1)
el('next').onclick = () => step(1)
el('reset').onclick = () => {
  clear()
  query.focus()
}
el('browse').onclick = browse
query.oninput = filter
building.onchange = filter
query.onkeydown = (e) => {
  if (e.key === 'Enter') {
    e.preventDefault()
    if (filtered.length) {
      choose(filtered[0], true)
      query.blur()
    }
  }
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    nodes.get(filtered[0])?.focus()
  }
}
list.onkeydown = (e) => {
  if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return
  e.preventDefault()
  const node = e.key === 'ArrowUp' ? e.target.previousElementSibling : e.target.nextElementSibling
  if (node) node.focus()
  else if (e.key === 'ArrowUp') query.focus()
}
mobile.querySelector('.dismiss').onclick = () => mobile.close()
mobile.onclose = () => {
  if (!mobile.open) document.querySelector('.page').prepend(drawer)
}
matchMedia('(max-width:795px)').addEventListener('change', (e) => {
  if (!e.matches && mobile.open) mobile.close()
})
window.addEventListener('hashchange', viaHash)
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input,select,textarea') || mobile.open)
    return
  if (e.key === '/' && !focusBox.open) {
    e.preventDefault()
    browse()
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    step(e.key === 'ArrowLeft' ? -1 : 1)
  }
  if (e.key === 'Escape' && activeMeasure && !focusBox.open) toggleMeasure()
})
for (const fig of document.querySelectorAll('figure')) {
  const button = fig.querySelector('.zoom')
  const placeholder = document.createComment(fig.id)
  const alt = button.getAttribute('aria-label')
  button.onclick = () => {
    if (focusBox.open) {
      focusBox.close()
      return
    }
    fig.replaceWith(placeholder)
    focusBox.append(fig)
    button.querySelector('use').setAttribute('href', '#close')
    button.title = 'Close'
    button.setAttribute('aria-label', 'Close enlarged view')
    focusBox.onclose = () => {
      placeholder.replaceWith(fig)
      button.querySelector('use').setAttribute('href', '#expand')
      button.title = alt
      button.setAttribute('aria-label', alt)
      button.focus({ preventScroll: true })
      draw()
    }
    focusBox.showModal()
    draw()
  }
}
el('photo').onclick = () => el('render').querySelector('.zoom').click()
for (const modal of [focusBox, mobile])
  modal.onclick = (e) => {
    if (e.target === modal) modal.close()
  }

const canvas = el('drawing'),
  ctx = canvas.getContext('2d')
const hypot = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
function clearMeasure() {
  points = []
  preview = null
  el('undo').hidden = true
  draw()
}
function toggleMeasure() {
  activeMeasure = !activeMeasure
  canvas.classList.toggle('on', activeMeasure)
  el('measure').setAttribute('aria-pressed', activeMeasure)
  clearMeasure()
}
el('measure').onclick = toggleMeasure
el('undo').onclick = clearMeasure
el('furnished').onchange = draw
el('boundary').onchange = draw
function cursor(e) {
  const box = canvas.getBoundingClientRect()
  return {
    x: (e.clientX - box.left - transform.x) / transform.scale,
    y: (e.clientY - box.top - transform.y) / transform.scale,
  }
}
let drag = null
canvas.onpointerdown = (e) => {
  if (!activeMeasure || e.button !== 0 || !e.isPrimary) return
  canvas.setPointerCapture(e.pointerId)
  const p = cursor(e)
  drag = points.length === 1 ? null : p
  points = drag ? [p] : [points[0], p]
  preview = null
  el('undo').hidden = false
  draw()
}
canvas.onpointermove = (e) => {
  if (!activeMeasure || !e.isPrimary || points.length !== 1) return
  preview = cursor(e)
  draw()
}
canvas.onpointerup = (e) => {
  if (!activeMeasure || !drag) return
  const p = cursor(e)
  if (hypot(p, drag) * transform.scale > 7) points = [drag, p]
  drag = null
  preview = null
  draw()
}
canvas.onpointercancel = () => {
  drag = null
  preview = null
  draw()
}
canvas.onpointerleave = () => {
  if (preview) {
    preview = null
    draw()
  }
}
function draw() {
  if (!selected) return
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h) return
  const r = selected
  const pixelRatio = Math.min(3, window.devicePixelRatio || 1)
  if (canvas.width !== Math.round(w * pixelRatio) || canvas.height !== Math.round(h * pixelRatio)) {
    canvas.width = Math.round(w * pixelRatio)
    canvas.height = Math.round(h * pixelRatio)
  }
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  ctx.clearRect(0, 0, w, h)
  const overlay = el('boundary').checked
  const shape = overlay ? [...r.outline, ...r.source.flat()].flat() : r.outline.flat()
  const xs = shape.map((p) => p[0]),
    ys = shape.map((p) => p[1])
  const l = Math.min(...xs),
    t = Math.min(...ys),
    u = Math.max(...xs),
    v = Math.max(...ys)
  const pad = Math.max(15, 0.055 * h)
  const scale = Math.min((w - 2 * pad) / (u - l), (h - 2 * pad - 13) / (v - t))
  const x = (w - (l + u) * scale) * 0.5,
    y = (h - 13 - (t + v) * scale) * 0.5
  transform = { x, y, scale }
  const X = (p) => p * scale + x,
    Y = (p) => p * scale + y
  const path = (rings) => {
    const root = new Path2D()
    for (const ring of rings) {
      ring.forEach(([a, b], i) => (i ? root.lineTo(a, b) : root.moveTo(a, b)))
      root.closePath()
    }
    return root
  }
  const outline = path(r.outline)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.lineWidth = 0.74 / scale
  ctx.strokeStyle = '#dfe8e6'
  const step = scale < 12 ? 2 : 1
  ctx.beginPath()
  for (let i = Math.floor(-x / scale / step) * step; i < (w - x) / scale; i += step) {
    ctx.moveTo(i, -y / scale)
    ctx.lineTo(i, (h - y) / scale)
  }
  for (let i = Math.floor(-y / scale / step) * step; i < (h - y) / scale; i += step) {
    ctx.moveTo(-x / scale, i)
    ctx.lineTo((w - x) / scale, i)
  }
  ctx.stroke()
  ctx.fillStyle = '#ffffff'
  ctx.fill(outline, 'evenodd')
  const [mx, mz] = r.mid
  function turn(px, pz, a) {
    ctx.save()
    ctx.translate(px, pz)
    ctx.rotate(-a)
  }
  if (el('furnished').checked) {
    ctx.save()
    ctx.clip(outline, 'evenodd')
    ctx.fillStyle = '#d0dcda'
    ctx.strokeStyle = '#899f9f'
    ctx.lineWidth = 0.63 / scale
    for (let i = 0; i < r.tables.length; i += 5) {
      const [a, b, yaw, width, depth] = r.tables.slice(i, i + 5)
      turn(mx + a / 100, mz + b / 100, yaw / 1000)
      ctx.beginPath()
      if (depth === 0) ctx.arc(0, 0, width / 200, 0, Math.PI * 2)
      else ctx.roundRect(-width / 200, -depth / 200, width / 100, depth / 100, 0.048)
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
    for (const [a, b, yaw, rad] of r.pods) {
      turn(a, b, yaw)
      ctx.beginPath()
      for (let j = 0; j < 6; j++)
        ctx.lineTo(Math.cos((j * Math.PI) / 3) * rad, Math.sin((j * Math.PI) / 3) * rad)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
    for (let i = 0; i < r.seats.length; i += 3) {
      const [a, b, yaw] = r.seats.slice(i, i + 3)
      turn(mx + a / 100, mz + b / 100, yaw / 100)
      ctx.fillStyle = '#427f7b'
      ctx.beginPath()
      ctx.roundRect(-0.212, -0.204, 0.424, 0.401, 0.066)
      ctx.fill()
      ctx.fillStyle = '#235352'
      ctx.beginPath()
      ctx.roundRect(-0.212, 0.086, 0.424, 0.119, 0.047)
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#283d40'
  ctx.lineWidth = Math.max(2 / scale, 0.087)
  ctx.stroke(outline)
  for (const [a, b, angle, width] of r.doors) {
    turn(a, b, angle)
    ctx.fillStyle = '#f6faf9'
    const thin = Math.max(0.14, 4 / scale)
    ctx.fillRect(-width, -thin / 2, width * 2, thin)
    ctx.fillStyle = '#cd2740'
    ctx.fillRect(-width, -0.03, width * 2, Math.max(0.034, 1.8 / scale))
    ctx.beginPath()
    ctx.moveTo(-0.157, -0.179)
    ctx.lineTo(0.157, -0.179)
    ctx.lineTo(0, -0.365)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
  for (const [a, b, angle, width] of r.windows) {
    turn(a, b, angle)
    ctx.fillStyle = '#69b8d3'
    ctx.fillRect(-width / 2, -0.061, width, Math.max(0.125, 2.8 / scale))
    ctx.restore()
  }
  if (r.board) {
    const [a, b, yaw, width] = r.board
    turn(a, b, yaw)
    ctx.fillStyle = '#1a3637'
    ctx.fillRect(-width / 2, -0.071, width, Math.max(0.142, 3.1 / scale))
    ctx.restore()
  }
  if (overlay) {
    ctx.setLineDash([5 / scale, 3 / scale])
    ctx.lineWidth = 2.08 / scale
    ctx.strokeStyle = '#d11740'
    for (const p of r.source) ctx.stroke(path(p))
  }
  ctx.restore()
  const size =
    [0.25, 0.5, 1, 2, 3, 5, 10, 20].filter((v) => v * scale < Math.min(111, w * 0.24)).at(-1) || 0.25
  const line = size * scale
  ctx.font = '650 11px Manrope, sans-serif'
  ctx.fillStyle = '#435859'
  ctx.strokeStyle = '#435859'
  ctx.lineWidth = 1.35
  ctx.beginPath()
  ctx.moveTo(13, h - 15)
  ctx.lineTo(13, h - 10)
  ctx.lineTo(13 + line, h - 10)
  ctx.lineTo(13 + line, h - 15)
  ctx.stroke()
  ctx.fillText(size + ' m', 19 + line, h - 8)
  let readout = activeMeasure ? (points.length ? 'Choose the end point' : 'Select two points') : ''
  const marks = preview && points.length === 1 ? [points[0], preview] : points
  if (activeMeasure && marks.length) {
    const p = marks.map(({ x, y }) => [X(x), Y(y)])
    ctx.lineCap = 'round'
    if (p.length === 2) {
      const dist = hypot(marks[0], marks[1])
      readout = dist.toFixed(2) + ' m'
      ctx.beginPath()
      ctx.moveTo(...p[0])
      ctx.lineTo(...p[1])
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 4
      ctx.stroke()
      ctx.strokeStyle = '#c51335'
      ctx.lineWidth = 2
      ctx.stroke()
      const top = Math.max(5, Math.min(h - 29, (p[0][1] + p[1][1]) * 0.5 - 37))
      const left = Math.max(4, Math.min(w - 82, (p[0][0] + p[1][0]) * 0.5 - 39))
      ctx.fillStyle = '#aa1131'
      ctx.beginPath()
      ctx.roundRect(left, top, 78, 25, 6)
      ctx.fill()
      ctx.textAlign = 'center'
      ctx.font = '750 13px Manrope, sans-serif'
      ctx.fillStyle = 'white'
      ctx.fillText(readout, left + 39, top + 17)
      ctx.textAlign = 'left'
    }
    for (const [px, py] of p) {
      ctx.beginPath()
      ctx.arc(px, py, 4.7, 0, 2 * Math.PI)
      ctx.fillStyle = '#c51335'
      ctx.fill()
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 2
      ctx.stroke()
    }
  }
  el('result').textContent = readout
}
filter()
viaHash()
new ResizeObserver(draw).observe(canvas)
document.fonts.ready.then(draw)
