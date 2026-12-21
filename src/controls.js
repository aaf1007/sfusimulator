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
    touches = new Map(),
    sticks = new Map(),
    rising = new Set(),
    descending = new Set()
  let dx = 0,
    dz = 0,
    run = false,
    samples = [],
    activePad = null,
    device = null
  function useDevice(next) {
    if (device === next) return
    device = next
    actions.inputDevice(device)
  }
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
    rising.clear()
    descending.clear()
    document.body.classList.remove('turning')
    // A thumb still on the stick can resume with a new motion.
    if (keepMovement) {
      for (const thumb of sticks.values()) thumb.paused = true
    } else sticks.clear()
    updateStick()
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
    useDevice(coarse ? 'touch' : 'keys')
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
    useDevice('keys')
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
      !sticks.size
    ) {
      beginJoy(e)
      return
    }
    canvas.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
    document.body.classList.add('turning')
  })
  function turn(x, y, touch) {
    if (x || y) useDevice(touch ? 'touch' : 'keys')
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
  function pinchDistance() {
    const [a, b] = touches.values()
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  function updateStick() {
    // The first thumb owns the stick until it lifts. Remember other fingers
    // on the stick so the next one can take over without a fresh press.
    const [thumb] = sticks.values()
    if (!thumb || thumb.paused) {
      dx = dz = 0
      run = false
      knob.style.transform = ''
    } else {
      const x = thumb.lastX - thumb.x,
        y = thumb.lastY - thumb.y,
        n = Math.hypot(x, y),
        scale = Math.max(39, n)
      dx = x / scale
      dz = -y / scale
      run = n > 58
      knob.style.transform = 'translate(' + dx * 32 + 'px,' + -dz * 32 + 'px)'
    }
    document.body.classList.toggle('sprinting', run)
  }
  function motion(e) {
    if (!actions.active()) return
    const thumb = sticks.get(e.pointerId)
    if (thumb) {
      if (thumb.paused && Math.hypot(e.clientX - thumb.lastX, e.clientY - thumb.lastY) < 4) return
      thumb.paused = false
      thumb.lastX = e.clientX
      thumb.lastY = e.clientY
      updateStick()
      return
    }
    const t = touches.get(e.pointerId)
    if (!t) return
    const x = e.clientX - t.x,
      y = e.clientY - t.y,
      previous = touches.size >= 2 ? pinchDistance() : 0
    t.x = e.clientX
    t.y = e.clientY
    if (touches.size >= 2) {
      game.p.zoom = clamp(game.p.zoom + (previous - pinchDistance()) * 0.023, 1.4, 7.76)
    } else turn(x, y, e.pointerType === 'touch')
  }
  function lift({ pointerId }) {
    rising.delete(pointerId)
    descending.delete(pointerId)
    if (sticks.delete(pointerId)) updateStick()
    if (touches.delete(pointerId) && !touches.size) document.body.classList.remove('turning')
  }
  window.addEventListener('pointermove', motion)
  window.addEventListener('pointerup', lift)
  window.addEventListener('pointercancel', lift)
  window.addEventListener('lostpointercapture', lift)
  function beginJoy(e) {
    if (!actions.active()) return
    e.preventDefault()
    const rect = holder.getBoundingClientRect()
    const onStick = e.target.closest('#stick')
    sticks.set(e.pointerId, {
      x: onStick ? rect.left + rect.width * 0.5 : e.clientX,
      y: onStick ? rect.top + rect.height * 0.5 : e.clientY,
    })
    holder.setPointerCapture(e.pointerId)
    motion(e)
  }
  holder.addEventListener('pointerdown', beginJoy)
  for (const b of document.querySelectorAll('[data-vertical]')) {
    const held = b.dataset.vertical === '1' ? rising : descending
    b.addEventListener('pointerdown', (e) => {
      if (!actions.active()) return
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      if (game.p.mode === 'fly') held.add(e.pointerId)
      else game.jump()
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
    let pads
    try {
      pads = navigator.getGamepads?.()
    } catch {}
    const last = samples
    samples = []
    let selected
    for (const pad of pads ?? []) {
      if (!pad || pad.connected === false) continue
      const { index, id } = pad
      const prior = last[index]?.id === id ? last[index] : null
      const reconnecting = !prior && game.p.ready && activePad !== null
      // A first press can wake the title. A control held on reconnect
      // stays disarmed (null) until that particular button or stick rests.
      const sample = (active, previous) => {
        if (!active) return false
        return reconnecting || previous === null ? null : true
      }
      const buttons = pad.buttons.map((b, i) => sample(b.pressed, prior?.buttons[i]))
      const down = (i) => buttons[i] && !prior?.buttons[i]
      // Test each stick independently. A new camera turn can take control
      // even when the same pad's movement stick has been held for a while.
      const tilted = (i) => Math.hypot(pad.axes[i] || 0, pad.axes[i + 1] || 0) > 0.145
      const left = sample(tilted(0), prior?.left)
      const right = sample(tilted(2), prior?.right)
      samples[index] = { id, buttons, left, right }
      // Use one source per direction pair so a contrary stick cannot
      // cancel WASD or the arrow keys. The other stick stays available.
      const walk = left && !pressed('KeyW', 'KeyA', 'KeyS', 'KeyD')
      const turn = right && !pressed('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight')
      const fresh = buttons.some((_, i) => down(i)) || (walk && !prior?.left) || (turn && !prior?.right)
      if (!fresh && index !== activePad) continue
      if (!selected || (fresh && (!selected.fresh || index === activePad))) {
        const axis = (i) => ((i < 2 ? walk : turn) ? pad.axes[i] || 0 : 0)
        selected = { index, fresh, moving: walk || turn, axis, button: (i) => !!buttons[i], down }
      }
    }
    if (!selected) {
      if (!samples.length && device === 'pad')
        useDevice(matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys')
      return
    }
    activePad = selected.index
    if (selected.fresh || selected.moving) useDevice('pad')
    return selected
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
    if (game.p.mode !== 'fly') {
      rising.clear()
      descending.clear()
    }
    const ascend = rising.size > 0 || pressed('Space')
    const descend = descending.size > 0 || pressed('ControlLeft', 'ControlRight', 'KeyZ')
    let rise = Number(ascend) - Number(descend)
    let fast = pressed('ShiftLeft', 'ShiftRight') || run
    let hx = Number(pressed('ArrowRight')) - Number(pressed('ArrowLeft')),
      hy = Number(pressed('ArrowDown')) - Number(pressed('ArrowUp'))
    const pad = controller()
    if (pad) {
      const { axis, button, down } = pad
      if (settings.tutorial && down(1)) actions.tutorial.dismiss()
      x += axis(0)
      z -= axis(1)
      hx += axis(2)
      hy += axis(3)
      if (down(0) && game.p.mode !== 'fly') game.jump()
      if (down(2)) actions.act('interact')
      if (down(3)) actions.act('view')
      if (down(9)) actions.act('map')
      if (button(7) || button(10)) fast = true
      if (!ascend && !descend) rise = Number(button(0)) - Number(button(1))
    }
    const lookSpeed = (dt * settings.sensitivity) / Math.max(1, Math.hypot(hx, hy))
    if (hx || hy) look(hx * lookSpeed * 2.36, hy * lookSpeed * 1.64)
    if (settings.tutorial && (x || z)) actions.tutorial.move(game.p.speed * dt)
    const n = Math.max(1, Math.hypot(x, z))
    return { x: x / n, z: z / n, rise, fast }
  }
  return { release, read, readMenu, lock, touch }
}
