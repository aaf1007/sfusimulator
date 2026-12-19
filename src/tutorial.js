import { icon } from './icons.js'
import './tutorial.css'

const steps = [
  {
    id: 'move',
    icon: 'walk',
    title: 'Walk a few steps',
    keys: 'Move with <kbd>W A S D</kbd>',
    touch: 'Drag the left stick',
    pad: 'Tilt the left stick',
  },
  {
    id: 'look',
    icon: 'eye',
    title: 'Look around',
    keys: 'Drag or use the arrow keys',
    touch: 'Swipe on the right',
    pad: 'Tilt the right stick',
  },
  {
    id: 'map',
    icon: 'map',
    title: 'Open the map',
    keys: 'Press <kbd>M</kbd> and try AQ 3182',
    touch: 'Tap the map at the top left',
    pad: 'Press the Menu button',
  },
]

export function canTeach(p) {
  if (!p.ready) return true
  return !(p.challenge || p.competing || p.sport || p.ride || p.seat || p.mode === 'fly')
}

export function tutorial({ p, prefs }) {
  const root = document.querySelector('.instructions')
  const lesson = root.querySelector('.lesson')
  const skip = root.querySelector('button')
  const { settings } = prefs
  const learned = new Set()
  let device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'
  let distance = 0,
    angle = 0,
    last = '',
    until = 0,
    finished = false

  function hide() {
    root.hidden = true
  }

  function reset() {
    learned.clear()
    distance = angle = until = 0
    finished = false
    last = ''
    hide()
  }

  function enable(enabled) {
    reset()
    settings.tutorial = enabled
    prefs.save()
  }

  // Credit any order. Only player input counts, so a teleport or a camera
  // reset on a floor change cannot complete movement or look for us.
  function learn(id) {
    if (!p.ready || !settings.tutorial || !canTeach(p) || learned.has(id)) return
    learned.add(id)
    until = 0
    if (learned.size === steps.length) {
      settings.tutorial = false
      prefs.save()
      finished = true
    }
  }

  function input(method) {
    if (device !== method && settings.tutorial) until = 0
    device = method
  }
  function move(metres) {
    if (!settings.tutorial || !canTeach(p) || learned.has('move')) return
    if (root.hidden) until = 0
    distance += metres
    if (distance >= 0.8) learn('move')
  }
  function look(radians) {
    if (!settings.tutorial || !canTeach(p) || learned.has('look')) return
    if (root.hidden) until = 0
    angle += radians
    if (angle >= 0.23) learn('look')
  }

  function update(blocked) {
    if (!settings.tutorial && !finished) return
    if (blocked || !canTeach(p)) {
      // An arrival prompt (e.g. Take a seat) supersedes the completion notice.
      finished = false
      return hide()
    }
    const now = performance.now()
    if (!until) until = now + (finished ? 3000 : 8000)
    if (now >= until && !root.contains(document.activeElement)) {
      finished = false
      return hide()
    }
    const step = steps.find((item) => !learned.has(item.id))
    const key = (step?.id || 'done') + device + learned.size
    if (key !== last) {
      last = key
      const count = learned.size + 1
      skip.hidden = finished
      skip.textContent = device === 'pad' ? 'B · Skip' : 'Skip'
      root.dataset.step = step?.id || 'done'
      root.dataset.input = device
      root.style.setProperty('--progress', (finished ? 1 : count / steps.length) + 'turn')
      const progress = finished
        ? ''
        : `<small aria-label="Step ${count} of ${steps.length}">${count} / ${steps.length}</small>`
      lesson.innerHTML = `<i>${icon(step?.icon || 'check')}</i><div>
        <b>${step?.title || 'Ready to explore'}${progress}</b>
        <span>${step?.[device] || 'Try Campus games from the menu'}</span>
      </div>`
    }
    root.hidden = false
  }

  function dismiss() {
    if (!root.hidden && settings.tutorial && canTeach(p)) enable(false)
  }

  return { input, move, look, map: () => learn('map'), update, hide, reset, enable, dismiss }
}
