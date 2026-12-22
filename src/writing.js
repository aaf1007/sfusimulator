import { trace } from './board-ink.js'
import { paperSize, setBoard, boardIn } from './boards.js'
import { roomName } from './inside.js'
import { icon } from './icons.js'
import { clamp } from './space.js'
import './writing.css'

// Draw on a temporary canvas. Only Done changes the room.
export function boardEditor(panel, room, close, audio, share) {
  const target = boardIn(room)
  const { white, width, height, display } = target.surface
  const { canRaise, notes } = target
  const colours = white
    ? ['#20282b', '#c62436', '#3262b0', '#267256', '#784d99']
    : ['#fcf9ef', '#f6d96f', '#8bd3f9', '#9ee8ae', '#ffa099']
  const names = white
    ? ['Black', 'Red', 'Blue', 'Green', 'Purple']
    : ['White', 'Yellow', 'Blue', 'Green', 'Pink']
  let ink = colours[0],
    tool = 'pen',
    raised = notes.raised,
    drag = null
  const strokes = notes.strokes.slice()
  const label = display ? 'Projection' : white ? 'Whiteboard' : 'Chalkboard'
  panel.className = 'board-editor'
  panel.innerHTML = `<button class="dismiss" data-act="close" aria-label="Cancel">${icon('x')}</button>
    <header><small>${icon('notes')} ${roomName(room)}</small><h2>${label}</h2></header>
    <section class="board-tools">
      <div class="pens">${colours.map((c, i) => `<button data-pen="${i}" aria-label="${names[i]}" title="${names[i]}" style="--paint:${c}"></button>`).join('')}</div>
      <div class="chalk-modes">
        <button data-tool="pen" title="Draw" aria-label="Draw">${icon('pen')}</button>
        <button data-tool="type" title="Text" aria-label="Text">${icon('type')}</button>
        <button data-tool="erase" title="Eraser" aria-label="Eraser">${icon('eraser')}</button>
      </div>
      <button class="undo-stroke" title="Undo" aria-label="Undo">${icon('undo')}</button>
      <button class="clear-text">Clear</button>
    </section>
    <div class="type-box" hidden><input type="text" autocomplete="off" spellcheck="false" aria-label="Board text" placeholder="Type here, then tap the board" maxlength="90"><button>Add text ${icon('enter')}</button></div>
    <div class="paper"><canvas aria-label="${label} for ${roomName(room)}" class="${white ? 'white' : display ? 'slide' : 'chalk'}"></canvas></div>
    ${share ? '<div class="share-status" role="status" hidden></div>' : ''}
    <footer>
      ${canRaise ? `<button class="lift" aria-label="Raise projection screen"></button>` : `<p>${share ? 'Shared classroom' : 'Visible in this visit only'}</p>`}
      <button class="accent apply-marks">${icon('check')} ${share ? 'Share' : 'Done'}</button>
    </footer>`
  const find = (s) => panel.querySelector(s),
    canvas = find('canvas')
  const lift = find('.lift'),
    undo = find('.undo-stroke'),
    clear = find('.clear-text'),
    apply = find('.apply-marks')
  const textBox = find('.type-box'),
    input = find('input'),
    typeIn = find('.type-box button')
  const ctx = canvas.getContext('2d')
  const [w, h] = paperSize(width, height)
  canvas.width = w
  canvas.height = h
  canvas.style.setProperty('--ratio', w / h)
  function controls() {
    input.setCustomValidity('')
    for (const button of panel.querySelectorAll('[data-pen]'))
      button.ariaPressed = String(ink === colours[button.dataset.pen] && tool !== 'erase')
    for (const button of panel.querySelectorAll('[data-tool]'))
      button.ariaPressed = String(button.dataset.tool === tool)
    canvas.dataset.mode = tool
    textBox.hidden = tool !== 'type'
    typeIn.disabled = !input.value.trim()
    if (lift) {
      lift.ariaPressed = String(raised)
      lift.ariaLabel = raised ? 'Lower projection screen' : 'Raise projection screen'
      lift.innerHTML = `${icon(raised ? 'up' : 'down')} Screen ${raised ? 'up' : 'down'}`
    }
    undo.disabled = !strokes.length
    clear.disabled = undo.disabled || !!strokes.at(-1)?.clear
  }
  let repaint = 0
  function draw() {
    if (!repaint)
      repaint = requestAnimationFrame(() => {
        trace(ctx, strokes)
        repaint = 0
      })
  }
  function finishStroke() {
    if (!drag) return
    const { id } = drag
    drag = null
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
  }
  function add(entry) {
    finishStroke()
    strokes.push(entry)
    if (canRaise && !entry.clear) raised = true
    controls()
    draw()
  }
  const automaticLabels = new WeakSet()
  function openRow(size) {
    // Keep existing marks in place, including labels positioned by hand.
    const labels = strokes.slice(strokes.findLastIndex((s) => s.clear) + 1).filter((s) => s.text)
    for (let row = 0; row < 8; row++) {
      const y = 0.09 + (row * 0.82) / 7
      if (labels.every((s) => Math.abs(s.points[1] - y) >= (s.size + size) * 0.56)) return y
    }
  }
  function letter(x = 0.05, y) {
    const text = input.value.trim()
    if (!text) return true
    const automatic = y === undefined
    const size = automatic ? 0.095 : 0.126
    if (automatic) y = openRow(size)
    if (y === undefined) {
      input.setCustomValidity('Rows are full. Tap the board to place this text or undo a line.')
      input.reportValidity()
      return false
    }
    input.value = ''
    const label = { colour: ink, size, text, points: [x, clamp(y, 0.085, 0.915)] }
    if (automatic) automaticLabels.add(label)
    add(label)
    return true
  }
  input.oninput = controls
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault()
      letter()
    }
  }
  typeIn.onclick = () => letter()
  for (const pen of panel.querySelectorAll('[data-pen]'))
    pen.onclick = () => {
      ink = colours[pen.dataset.pen]
      if (tool === 'erase') tool = 'pen'
      controls()
    }
  for (const b of panel.querySelectorAll('[data-tool]'))
    b.onclick = () => {
      if (tool === 'type' && b.dataset.tool !== 'type' && !letter()) return
      tool = b.dataset.tool
      controls()
      if (tool === 'type') input.focus()
    }
  if (lift)
    lift.onclick = () => {
      raised = !raised
      controls()
    }
  undo.onclick = () => {
    finishStroke()
    strokes.pop()
    controls()
    draw()
  }
  clear.onclick = () => add({ clear: true })
  function coords(e) {
    const box = canvas.getBoundingClientRect()
    return [clamp((e.clientX - box.left) / box.width), clamp((e.clientY - box.top) / box.height)]
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || drag !== null) return
    e.preventDefault()
    const points = coords(e)
    if (tool === 'type') {
      if (input.value.trim()) letter(...points)
      else input.focus()
      return
    }
    const erasing = tool === 'erase'
    add({ points, colour: erasing ? null : ink, size: erasing ? 0.126 : 0.013 })
    // A shortcut can remove this stroke before the pointer is released.
    drag = { id: e.pointerId, points }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (e.pointerId !== drag?.id) return
    const { points } = drag
    const events = e.getCoalescedEvents?.()
    for (const event of events?.length ? events : [e]) {
      const [x, y] = coords(event)
      if (Math.abs(x - points.at(-2)) * w + Math.abs(y - points.at(-1)) * h > 1.1) points.push(x, y)
    }
    draw()
  }
  canvas.onlostpointercapture =
    canvas.onpointerup =
    canvas.onpointercancel =
      (e) => {
        if (e.pointerId === drag?.id) finishStroke()
      }
  let waiting = false
  let disposed = false
  function sharing(busy, text) {
    waiting = busy
    const message = find('.share-status')
    message.textContent = text
    message.hidden = !text
    for (const part of panel.querySelectorAll('.board-tools, .type-box, .paper, footer'))
      part.inert = busy
  }
  async function done() {
    if (waiting || disposed) return
    finishStroke()
    if (!textBox.hidden && !letter()) return
    const start = strokes.findLastIndex((s) => s.clear) + 1
    if (share) {
      sharing(true, 'Sharing…')
      const result = await share(strokes.slice(start), raised, () => {
        if (!disposed && !waiting) sharing(false, 'Previous share confirmed. You can keep editing.')
      })
      if (disposed) return
      if (result.strokes) {
        strokes.length = 0
        for (const mark of result.strokes) {
          if (automaticLabels.has(mark)) mark.points[1] = openRow(mark.size) ?? mark.points[1]
          strokes.push(mark)
        }
        raised = result.raised
        controls()
        draw()
      }
      if (result.error) {
        sharing(false, result.error)
        apply.focus()
        return
      }
    } else setBoard(target, strokes.slice(start), raised)
    audio.tap(true)
    close()
  }
  apply.onclick = done
  function shortcut(e) {
    if (waiting) return
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && e.target !== input) {
      e.preventDefault()
      if (!undo.disabled) undo.click()
    }
  }
  controls()
  draw()
  window.addEventListener('keydown', shortcut)
  window.addEventListener('blur', finishStroke)
  return {
    enter: done,
    dispose() {
      disposed = true
      finishStroke()
      window.removeEventListener('blur', finishStroke)
      cancelAnimationFrame(repaint)
      window.removeEventListener('keydown', shortcut)
    },
  }
}
