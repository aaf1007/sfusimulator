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
    shortcuts = new Set(),
    touches = new Map()
  let drag = null,
    joy = null,
    dx = 0,
    dz = 0,
    touchY = 0,
    run = false,
    lastPad = null,
    lastDist = 0
  const holder = document.getElementById('stick'),
    knob = holder.querySelector('i')
  const pressed = (...items) => items.some((i) => keys.has(i))
  const touch = () => matchMedia('(pointer: coarse)').matches || innerWidth < 720
  function release({ keepMovement = false } = {}) {
    // A menu suspends walking until play resumes. Keyup still works in the
    // menu, and blur or a change of location discards all held input.
    if (keepMovement) {
      for (const code of keys) if (!/^Key[WASD]$|^Shift/.test(code)) keys.delete(code)
    } else {
      keys.clear()
      shortcuts.clear()
    }
    touches.clear()
    drag = null
    // A thumb still on the stick can resume with a new motion.
    if (keepMovement && joy) joy.paused = true
    else joy = null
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
    // A shortcut can move focus into a text field before keyup.
    if (e.repeat && (shortcuts.has(e.code) || keys.has(e.code))) {
      e.preventDefault()
      return
    }
    if (
      e.key === 'Escape' &&
      e.target instanceof HTMLInputElement &&
      e.target.type === 'search' &&
      e.target.value
    )
      return
    if (e.key !== 'Escape' && e.target.matches?.('input,textarea,select,[contenteditable=true]')) return
    if (
      (e.code === 'Enter' || e.code === 'Space') &&
      e.target.closest?.('button,a') &&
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
      if (actions.act(command) !== false) {
        shortcuts.add(e.code)
        e.preventDefault()
      }
      return
    }
    if (!actions.active()) return
    if (e.code === 'Space' && game.p.mode !== 'fly') game.jump()
    if (/^(Space|Control|Arrow|Key[WASDZ])/.test(e.code)) e.preventDefault()
    keys.add(e.code)
  })
  window.addEventListener('keyup', (e) => {
    shortcuts.delete(e.code)
    keys.delete(e.code)
  })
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
      if (joy.paused && Math.hypot(e.clientX - joy.lastX, e.clientY - joy.lastY) < 4) return
      joy.paused = false
      joy.lastX = e.clientX
      joy.lastY = e.clientY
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
  function controller() {
    let pad
    try {
      pad = navigator.getGamepads?.().find((p) => p && p.connected !== false)
    } catch {}
    if (!pad) {
      if (lastPad) lastPad.index = null
      return
    }
    const buttons = pad.buttons.map((b) => !!b.pressed)
    // The first press can wake the game on its title screen. When a pad
    // reconnects or takes over, held buttons belong to the previous session.
    const switched = lastPad && (lastPad.index !== pad.index || lastPad.id !== pad.id)
    const previous = switched ? buttons : lastPad?.buttons
    lastPad = { index: pad.index, id: pad.id, buttons }
    // Apply each dead zone to a stick, so diagonal input starts at the same radius.
    const axis = (i) =>
      Math.hypot(pad.axes[i] || 0, pad.axes[i ^ 1] || 0) > 0.145 ? pad.axes[i] || 0 : 0
    return { axis, button: (i) => !!buttons[i], down: (i) => buttons[i] && !previous?.[i] }
  }
  function readMenu() {
    const pad = controller()
    if (!pad) return
    if (actions.paused()) {
      if (pad.down(9) || pad.down(1)) actions.act('back')
    } else if (!game.p.ready && pad.down(0)) actions.act('start')
  }
  function read(dt) {
    let x = dx + Number(pressed('KeyD')) - Number(pressed('KeyA')),
      z = dz + Number(pressed('KeyW')) - Number(pressed('KeyS'))
    let v = touchY + Number(pressed('Space')) - Number(pressed('ControlLeft', 'ControlRight', 'KeyZ'))
    let fast = pressed('ShiftLeft', 'ShiftRight') || run
    let hx = Number(pressed('ArrowRight')) - Number(pressed('ArrowLeft')),
      hy = Number(pressed('ArrowDown')) - Number(pressed('ArrowUp'))
    const pad = controller()
    if (pad) {
      const { axis, button, down } = pad
      if (settings.tutorial) {
        if (axis(0) || axis(1) || axis(2) || axis(3) || button(9)) actions.tutorial.input('pad')
        if (down(1)) actions.tutorial.dismiss()
      }
      x += axis(0)
      z -= axis(1)
      hx += axis(2)
      hy += axis(3)
      if (down(0)) game.jump()
      if (down(2)) actions.act('interact')
      if (down(3)) actions.act('view')
      if (down(9)) actions.act('map')
      if (button(7) || button(10)) fast = true
      v += Number(button(0)) - Number(button(1))
    }
    const lookSpeed = (dt * settings.sensitivity) / Math.max(1, Math.hypot(hx, hy))
    if (hx || hy) look(hx * lookSpeed * 2.36, hy * lookSpeed * 1.64)
    if (settings.tutorial && (x || z)) actions.tutorial.move(game.p.speed * dt)
    const n = Math.max(1, Math.hypot(x, z))
    return { x: x / n, z: z / n, rise: clamp(v, -1, 1), fast }
  }
  return { release, read, readMenu, lock, touch }
}
