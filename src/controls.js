import { clamp } from './space.js'
const commands = {
  KeyI: 'games',
  KeyN: 'wave',
  KeyU: 'chat',
  KeyM: 'map',
  KeyF: 'fly',
  KeyV: 'view',
  KeyE: 'interact',
  KeyX: 'exit',
  Escape: 'back',
  KeyC: 'closet',
  KeyP: 'photo',
  KeyH: 'hide',
  KeyT: 'time',
  KeyY: 'weather',
  KeyR: 'reset',
  Slash: 'help',
  KeyB: 'sound',
  KeyL: 'lock',
  KeyG: 'guide',
  KeyQ: 'levels',
  KeyJ: 'seats',
  KeyK: 'board',
  Enter: 'enter',
}
export function controls(canvas, game, settings, actions) {
  const keys = new Set(),
    touches = new Map()
  let drag = null,
    joy = null,
    dx = 0,
    dz = 0,
    touchY = 0,
    run = false,
    lastPad = [],
    lastDist = 0
  const holder = document.getElementById('stick'),
    knob = holder.querySelector('i')
  const pressed = (...items) => items.some((i) => keys.has(i))
  const touch = () => matchMedia('(pointer: coarse)').matches || innerWidth < 720
  function release() {
    keys.clear()
    touches.clear()
    joy = drag = null
    dx = dz = touchY = 0
    run = false
    document.body.classList.remove('turning', 'sprinting')
    knob.style.transform = ''
  }
  function lock() {
    if (document.pointerLockElement) {
      document.exitPointerLock()
      return
    }
    if (!canvas.requestPointerLock) return
    try {
      canvas.requestPointerLock()?.catch(() => actions.toast('Drag to look around'))
    } catch {
      actions.toast('Drag to look around')
    }
  }
  window.addEventListener('blur', release)
  window.addEventListener('pointerdown', (e) => {
    const coarse = e.pointerType === 'touch' || matchMedia('(pointer: coarse)').matches
    actions.tutorial.input(coarse ? 'touch' : 'keys')
  })
  window.addEventListener('keydown', (e) => {
    if (e.target.closest?.('.building-wait')) return
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (
      e.key === 'Escape' &&
      e.target instanceof HTMLInputElement &&
      e.target.type === 'search' &&
      e.target.value
    )
      return
    if (e.key !== 'Escape' && e.target.matches('input,textarea,select,[contenteditable=true]')) return
    if (
      (e.code === 'Enter' || e.code === 'Space') &&
      e.target.closest('button,a') &&
      e.target.matches(':focus-visible')
    )
      return
    if (e.repeat) return
    actions.tutorial.input('keys')
    if (actions.tourKey(e.code)) {
      e.preventDefault()
      return
    }
    const command = commands[e.code]
    if (command) {
      if (e.code === 'KeyL' && actions.active()) {
        lock()
        e.preventDefault()
        return
      }
      if (actions.act(command) !== false) e.preventDefault()
      return
    }
    if (!actions.active()) return
    if (e.code === 'Space' && game.p.mode !== 'fly') game.jump()
    if (/^(Space|Control|Arrow|Key[WASDZ])/.test(e.code)) e.preventDefault()
    keys.add(e.code)
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  canvas.addEventListener('pointerdown', (e) => {
    if (!actions.active()) return
    if (e.button === 1) {
      lock()
      return
    }
    if (document.pointerLockElement) return
    if (
      e.pointerType === 'touch' &&
      e.clientX < innerWidth * 0.39 &&
      e.clientY > innerHeight * 0.48 &&
      !joy
    ) {
      beginJoy(e)
      return
    }
    canvas.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
    drag = e.pointerId
    if (touches.size === 2) {
      const [a, b] = [...touches.values()]
      lastDist = Math.hypot(a.x - b.x, a.y - b.y)
    }
    document.body.classList.add('turning')
  })
  function turn(x, y, touch) {
    const n = settings.sensitivity * (touch ? 2.66 / Math.min(840, innerHeight) : 0.00356)
    look(x * n, y * n)
  }
  function look(x, y) {
    game.look(x, y)
    if (settings.tutorial) actions.tutorial.look(Math.hypot(x, y))
  }
  document.addEventListener('mousemove', (e) => {
    if (actions.active() && document.pointerLockElement === canvas) turn(e.movementX, e.movementY, false)
  })
  function motion(e) {
    if (!actions.active()) return
    if (e.pointerId === joy?.id) {
      const x = e.clientX - joy.x,
        y = e.clientY - joy.y,
        n = Math.hypot(x, y),
        scale = Math.max(39, n)
      dx = x / scale
      dz = -y / scale
      run = n > 58
      document.body.classList.toggle('sprinting', run)
      knob.style.transform = 'translate(' + dx * 32 + 'px,' + -dz * 32 + 'px)'
      return
    }
    const t = touches.get(e.pointerId)
    if (!t) return
    const x = e.clientX - t.x,
      y = e.clientY - t.y
    t.x = e.clientX
    t.y = e.clientY
    if (touches.size === 2) {
      const [a, b] = [...touches.values()],
        d = Math.hypot(a.x - b.x, a.y - b.y)
      game.p.zoom = clamp(game.p.zoom + (lastDist - d) * 0.023, 1.4, 7.76)
      lastDist = d
    } else if (drag === e.pointerId) turn(x, y, e.pointerType === 'touch')
  }
  function lift(e) {
    if (e.pointerId === joy?.id) {
      joy = null
      dx = dz = 0
      knob.style.transform = ''
      run = false
      document.body.classList.remove('sprinting')
    }
    touches.delete(e.pointerId)
    if (drag === e.pointerId) {
      drag = touches.keys().next().value
      document.body.classList.remove('turning')
    }
  }
  window.addEventListener('pointermove', motion)
  window.addEventListener('pointerup', lift)
  window.addEventListener('pointercancel', lift)
  function beginJoy(e) {
    if (!actions.active()) return
    e.preventDefault()
    let rect = holder.getBoundingClientRect()
    joy = {
      id: e.pointerId,
      x: e.target.closest('#stick') ? rect.left + rect.width * 0.5 : e.clientX,
      y: e.target.closest('#stick') ? rect.top + rect.height * 0.5 : e.clientY,
    }
    holder.setPointerCapture(e.pointerId)
    motion(e)
  }
  holder.addEventListener('pointerdown', beginJoy)
  for (let b of document.querySelectorAll('[data-vertical]')) {
    b.addEventListener('pointerdown', (e) => {
      if (!actions.active()) return
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      if (game.p.mode === 'fly') touchY = Number(b.dataset.vertical)
      else game.jump()
    })
    for (let event of ['pointerup', 'lostpointercapture', 'pointercancel'])
      b.addEventListener(event, () => {
        touchY = 0
      })
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!actions.active()) return
      e.preventDefault()
      if (game.p.mode === 'third') game.p.zoom = clamp(game.p.zoom + e.deltaY * 0.006, 1.4, 7.76)
      if (game.p.mode === 'fly') game.p.y = clamp(game.p.y + e.deltaY * 0.046, -62, 257)
    },
    { passive: false },
  )
  function read(dt) {
    let x = dx + Number(pressed('KeyD')) - Number(pressed('KeyA')),
      z = dz + Number(pressed('KeyW')) - Number(pressed('KeyS'))
    let v = touchY + Number(pressed('Space')) - Number(pressed('ControlLeft', 'ControlRight', 'KeyZ'))
    let fast = pressed('ShiftLeft', 'ShiftRight') || run
    let hx = Number(pressed('ArrowRight')) - Number(pressed('ArrowLeft')),
      hy = Number(pressed('ArrowDown')) - Number(pressed('ArrowUp'))
    let pad
    try {
      pad = navigator.getGamepads?.()[0]
    } catch {}
    if (pad) {
      const axis = (i) => (Math.abs(pad.axes[i] || 0) > 0.145 ? pad.axes[i] : 0)
      const button = (i) => pad.buttons[i]?.pressed
      if (settings.tutorial) {
        if (axis(0) || axis(1) || axis(2) || axis(3) || button(9)) actions.tutorial.input('pad')
        if (button(1) && !lastPad[1]) actions.tutorial.dismiss()
      }
      x += axis(0)
      z -= axis(1)
      hx += axis(2)
      hy += axis(3)
      if (button(0) && !lastPad[0]) game.jump()
      if (button(2) && !lastPad[2]) actions.act('interact')
      if (button(3) && !lastPad[3]) actions.act('view')
      if (button(9) && !lastPad[9]) actions.act('map')
      if (button(7) || button(10)) fast = true
      v += Number(!!button(0)) - Number(!!button(1))
      lastPad = pad.buttons.map((b) => b.pressed)
    }
    if (hx || hy) look(hx * dt * 2.36 * settings.sensitivity, hy * dt * 1.64 * settings.sensitivity)
    if (settings.tutorial && (x || z)) actions.tutorial.move(game.p.speed * dt)
    const n = Math.max(1, Math.hypot(x, z))
    return { x: x / n, z: z / n, rise: clamp(v, -1, 1), fast }
  }
  return { release, read, lock, touch }
}
