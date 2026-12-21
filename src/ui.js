import { visitWhenReady } from './visit.js'
import { tutorial } from './tutorial.js'
import { challenges } from './challenges.js'
import { ridingHint } from './riding.js'
import { mountFeedback } from './feedback.js'
import { countEvent, hosted } from './online-api.js'
import { boardIn } from './boards.js'
import { boardEditor } from './writing.js'
import { currentWeather, weatherChoices } from './weather.js'
import { seatPicker, hasSeats } from './seat-picker.js'
import { guidance } from './guide.js'
import { floors } from './floors.js'
import { fillIcons, icon } from './icons.js'
import { cartography } from './cartography.js'
import { directory } from './directory.js'
import { wardrobe } from './wardrobe.js'
import { menu, pauseMenu, dayIcons } from './menus.js'
import { times } from './sky.js'
import { levelNumber } from './atlas.js'
import { clamp } from './space.js'
const $ = (s) => document.querySelector(s)
const $$ = (s) => document.querySelectorAll(s)
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))
export function interfaceUI({
  game,
  party,
  prefs,
  data,
  atlas,
  walking,
  trees,
  canvas,
  renderer,
  camera,
  audio,
  draw,
  resize,
  release,
  tour,
}) {
  const { settings } = prefs,
    { p } = game,
    chart = cartography(data, atlas, trees)
  const guide = guidance(game, atlas, walking)
  const ui = $('#ui'),
    panel = $('#panel'),
    scrim = $('.scrim'),
    hud = $('#hud'),
    hint = $('.interact')
  const lesson = tutorial({ p, prefs })
  const message = $('#message'),
    pointer = $('#pointer')
  let kind = null,
    visible = null,
    photo = false,
    hidden = false,
    notice,
    ticket = 0,
    pin = null,
    blurred = false,
    transition = false,
    lastFocus
  const active = () => p.ready && !kind && !transition
  const { visit, cancel: cancelVisit } = visitWhenReady(atlas, {
    pause() {
      setTransition(true)
      if (document.pointerLockElement) document.exitPointerLock()
      release()
    },
    resume() {
      setTransition(false)
    },
  })
  const hub = challenges({
    visit,
    game,
    party,
    settings,
    atlas,
    chart,
    play,
    close,
    open,
    toast,
    draw,
    canvas,
    camera,
    release,
    getPin: () => pin,
    setPin(item) {
      pin = item
      guide.reset()
      pointer.hidden = true
      lesson.hide()
    },
  })
  function syncAim() {
    hub.pauseAim(blurred || document.hidden || !active() || photo || hidden)
  }
  function setTransition(value) {
    transition = value
    syncAim()
  }
  window.addEventListener('blur', () => {
    blurred = true
    syncAim()
  })
  window.addEventListener('focus', () => {
    blurred = false
    syncAim()
  })
  document.addEventListener('visibilitychange', syncAim)
  fillIcons()
  party?.bind(toast, { open, close, play, release, busy: () => !!p.challenge, projectile: hub.receive })
  function show() {
    ui.hidden = false
    renderDay()
    state()
  }
  function toast(text, ms = 1820) {
    clearTimeout(notice)
    message.textContent = text
    message.classList.add('visible')
    notice = setTimeout(() => message.classList.remove('visible'), ms)
  }
  function state() {
    syncAim()
    document.body.classList.toggle('playing', p.ready)
    document.body.classList.toggle('photos', photo)
    document.body.classList.toggle('hide-ui', hidden)
    $('#home').hidden = p.ready
    hud.hidden = !p.ready
    $('#photo').hidden = !photo
    if (photo || hidden || !p.ready) guide.hide()
    if (p.ready) chart.radar(p, pin, true)
    update()
  }
  function panelControls() {
    return [...panel.querySelectorAll('button,input,select,textarea,a[href],[tabindex]')].filter(
      (el) => !el.disabled && el.tabIndex >= 0 && el.offsetWidth > 0 && !el.closest('[inert]'),
    )
  }
  function close() {
    // A round can start while the Meet dialog is downloading a floor.
    cancelVisit()
    visible?.dispose?.()
    visible = null
    kind = null
    syncAim()
    scrim.hidden = true
    panel.replaceChildren()
    canvas.inert = false
    for (const child of ui.children) child.inert = false
    document.body.classList.remove('menu-visible')
    const canRestore = lastFocus?.isConnected && lastFocus.tabIndex >= 0 && lastFocus.offsetWidth > 0
    const target = canRestore ? lastFocus : canvas
    target.focus({ preventScroll: true })
    lastFocus = null
  }
  function open(name, lift) {
    clearTimeout(notice)
    message.classList.remove('visible')
    lesson.hide()
    if (!kind) lastFocus = document.activeElement
    if (document.pointerLockElement) document.exitPointerLock()
    release({ keepMovement: true })
    visible?.dispose?.()
    visible = null
    kind = name
    scrim.hidden = false
    panel.replaceChildren()
    hidden = false
    syncAim()
    document.body.classList.remove('hide-ui')
    document.body.classList.add('menu-visible')
    canvas.inert = true
    for (let node of ui.children) node.inert = node !== scrim
    if (name === 'games') visible = hub.panel(panel)
    else if (name === 'pause') {
      pauseMenu(panel, game, {
        seats: hasSeats(p.room),
        board: !!boardIn(p.room)?.surface,
        online: party?.online && (party.connected || party.connecting),
      })
    } else if (name === 'feedback' && hosted) {
      panel.className = 'feedback-panel'
      visible = mountFeedback(panel, close)
    } else if (name === 'friends' && party) {
      visible = party.panel(panel, {
        close,
        play,
        open,
        meet,
      })
    } else if (name === 'board') {
      const share = party?.board?.editor(() => {
        if (kind === 'board') close()
      })
      visible = boardEditor(panel, p.room, close, audio, share)
    } else if (name === 'seats') {
      visible = seatPicker(panel, game, close, audio)
    } else if (name === 'levels') {
      floors(panel, {
        lift: p.plan ? lift : p.hint.target.lift,
        recommended: guide.recommendedStop(),
        allFloors: () => open('levels'),
        close,
        game,
        atlas,
        pin,
        change: (item) => {
          const move = () =>
            travel(() => {
              guide.reset()
              game.go(item, null, item.wing ? null : pin)
            }, item.title)
          if (item.level) visit([item.level], move)
          else move()
        },
      })
    } else if (['map', 'room'].includes(name)) {
      lesson.map()
      visible = directory(panel, {
        game,
        atlas,
        chart,
        outdoorDistance: guide.outdoorDistance,
        go,
        mark,
        pin,
        initial: name,
        visits: prefs.visits,
      })
    } else if (name === 'closet') {
      visible = wardrobe(panel, { game, prefs, toast, close })
    } else
      menu(panel, name, {
        game,
        atlas,
        prefs,
        audio,
        apply: resize,
        renderDay,
        changeWeather,
        resetTutorial: lesson.reset,
      })
    if (!panel.contains(document.activeElement)) {
      // Prefer a visible button so opening a menu by touch keeps the keyboard closed.
      const controls = panelControls()
      const first = controls.find((el) => el.tagName === 'BUTTON') || controls[0]
      first?.focus({ preventScroll: true, focusVisible: false })
    }
  }
  function play() {
    if (kind) close()
    release()
    game.start()
    countEvent('play')
    state()
    audio.start()
    audio.tap(true)
    canvas.focus({ preventScroll: true })
  }
  function home() {
    clearTimeout(notice)
    message.classList.remove('visible')
    hub.exit()
    hub.endFree()
    if (kind) close()
    if (p.plan) game.exit()
    guide.reset()
    release()
    party?.leave()
    p.ready = false
    photo = hidden = false
    pin = null
    state()
  }
  function roundBlocksTravel() {
    if (!p.competing) return false
    toast('Choose End round in Campus before travelling.')
    return true
  }
  async function travel(fn, label) {
    if (transition) return
    party?.withdrawChallenge?.()
    lesson.hide()
    const curtain = $('#curtain')
    curtain.classList.add('in')
    setTransition(true)
    if (kind) close()
    release()
    await nextFrame()
    try {
      // An opponent can accept between closing the map and the fade.
      if (roundBlocksTravel()) return
      fn()
      audio.tap(true)
      // Refresh the guide last so an arrival takes precedence over the floor name.
      if (label && label !== game.place()[0] && label !== 'Outside') toast(label, 1500)
      state()
    } finally {
      setTransition(false)
      canvas.focus({ preventScroll: true })
      await nextFrame()
      curtain.classList.remove('in')
    }
  }
  function meet(slot, currentPose, placeGuest) {
    const initial = currentPose()
    if (!initial || transition || p.competing || p.challenge) return
    function destination() {
      if (p.competing || p.challenge) return
      const pose = currentPose()
      if (!pose) return toast('That player has left.')
      if (pose.level !== initial.level)
        return toast('That player moved to another area. Choose Meet again.')
      return pose
    }
    visit([initial.level], () => {
      // Keep the panel and route if the player disappeared during loading.
      if (!destination()) return
      travel(() => {
        const pose = destination()
        if (!pose) return
        placeGuest(pose, slot)
        guide.reset()
        pin = null
      })
    })
  }
  function go(item) {
    if (hub.blocks('go')) return toast('End the challenge before using fast travel.')
    if (!item || transition || roundBlocksTravel()) return
    visit([item.level], () => {
      travel(() => {
        pin = null
        guide.reset()
        if (!p.ready) game.start()
        game.go(item)
      }, item.title)
    })
  }
  function mark(item) {
    if (hub.blocks('mark')) return toast('End the challenge before changing the route.')
    pin = item
    atlas.interiors.warm(item?.level)
    guide.reset()
    if (kind) close()
    if (!item) toast('Destination cleared')
    else audio.tap(true)
    update()
  }
  function waypoint() {
    const result = guide.run(pin)
    if (hidden) guide.hide()
    if (!result || result.arrived) {
      if (result?.arrived && !p.challenge) {
        toast('Arrived · ' + pin.title)
        guide.reset()
        pin = null
      }
      pointer.hidden = true
      return null
    }
    pointer.hidden = false
    pointer.dataset.act = result.act || 'guide'
    pointer.classList.toggle('fixed', !!result.act)
    pointer.title = result.act ? 'Continue to destination' : 'Clear destination (G)'
    pointer.querySelector('b').style.transform = 'rotate(' + (result.angle || 0) + 'rad)'
    pointer.querySelector('span').textContent = result.title
    return result.target
  }
  function renderDay() {
    const d = settings.day
    for (const btn of $$('[data-act=time]')) {
      const i = btn.querySelector('i')
      if (i) i.innerHTML = icon(dayIcons[d])
      const span = btn.querySelector('span')
      if (span) span.textContent = times[d]
      btn.title = times[d] + ' · Change time (T)'
    }
    for (const b of $$('.tools [data-act=sound]')) {
      b.innerHTML = icon(settings.sound ? 'sound' : 'mute')
      b.title = settings.sound ? 'Mute sound (B)' : 'Turn on sound (B)'
      b.setAttribute('aria-label', b.title)
    }
  }
  function changeWeather(next) {
    if (p.challenge === 'snow') return
    const throwing = p.sport === 'snow'
    if (throwing) hub.endFree()
    settings.weather = next
    prefs.save()
    const label = p.plan && !p.plan.outdoor ? next + ' · outside' : next
    toast(throwing ? 'Snowballs put away · ' + label : label)
  }
  function cycle(v) {
    settings.day = (settings.day + v + 5) % 5
    prefs.save()
    renderDay()
    if (p.ready) toast(times[settings.day] + (p.plan && !p.plan.outdoor ? ' · outdoor light' : ''))
  }
  async function toggleFull() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      toast('Full screen is unavailable in this window')
    }
  }
  document.addEventListener('fullscreenchange', () => {
    const b = panel.querySelector('[data-act=full]')
    if (b) {
      const on = !!document.fullscreenElement
      b.innerHTML = icon(on ? 'collapse' : 'expand') + (on ? 'Exit full screen' : 'Full screen')
    }
    resize()
  })
  function snap() {
    draw()
    canvas.toBlob((blob) => {
      if (!blob) {
        toast('Unable to save photo')
        return
      }
      const href = URL.createObjectURL(blob),
        a = document.createElement('a')
      a.href = href
      a.download =
        'SFU ' +
        game
          .place()[0]
          .replace(/[^a-z0-9. \-]+/gi, '')
          .trim() +
        ' ' +
        new Date().toISOString().slice(11, 19).replaceAll(':', '-') +
        '.png'
      a.click()
      setTimeout(() => URL.revokeObjectURL(href), 12000)
      toast('Photo saved')
    }, 'image/png')
  }
  function act(name) {
    if (transition) return false
    if (name !== 'sound') audio.start()
    if (tour.active) {
      tour.act(name, go)
      return
    }
    if (['levels', 'outside', 'fly'].includes(name) && roundBlocksTravel()) return
    if (hub.blocks(name)) {
      toast('Finish or end the challenge first.')
      return
    }
    if (name === 'games' || name === 'run') {
      if (photo) {
        photo = false
        state()
      }
      if (kind === 'games' && name === 'games') close()
      else hub.show(name === 'run' ? 'run' : null)
      return
    }
    if (name === 'leaveOnline' && party?.online) {
      party.leave()
      close()
      toast('Playing solo')
      return
    }
    if (name === 'endFree') {
      hub.endFree()
      close()
      return
    }
    if (name === 'endGame') {
      hub.quit()
      return
    }
    if (name === 'tour' && !kind && !p.ready) {
      release()
      visit(tour.indoorStops, tour.start)
      return
    }
    if (name === 'back') {
      if (hidden) {
        hidden = false
        state()
      } else if (kind) close()
      else if (photo) {
        photo = false
        state()
      } else if (p.ready) open('pause')
      return
    }
    if (name === 'close') {
      close()
      return
    }
    if (name === 'enter') {
      if (kind) {
        visible?.enter?.()
        return
      }
      if (!p.ready) {
        play()
        return
      }
      if (photo) snap()
      return
    }
    if (name === 'full') {
      toggleFull()
      return
    }
    if (kind === 'pause' && ['fly', 'view', 'photo', 'exit', 'time', 'sound', 'weather'].includes(name))
      close()
    if (name === 'home') {
      home()
      return
    }
    if (name === 'start') {
      play()
      return
    }
    if (name === 'tutorial') {
      lesson.enable(true)
      photo = false
      if (!p.ready) play()
      else {
        close()
        state()
      }
      return
    }
    if (name === 'skipTutorial') {
      lesson.dismiss()
      canvas.focus({ preventScroll: true })
      return
    }
    if ((name === 'friends' && party) || (name === 'feedback' && hosted)) {
      open(name)
      return
    }
    if (name === 'chat' && p.ready && party?.online && !kind) {
      party.chat()
      return
    }
    if (name === 'board' && party?.board?.active && !party.board.ready) {
      toast('Waiting for the classroom board…')
      return
    }
    if (name === 'wave' && p.ready && !kind) {
      p.emote = 0
      p.wave = 1.72
      party?.wave()
      return
    }
    if (name === 'reset' && p.ready) {
      go(atlas.scenes[0])
      return
    }
    if (name === 'board' && party?.board?.active && !party.board.editor()) {
      toast('Sign in to share, or leave the shared board to draw privately.')
      return
    }
    if (name === 'board' && (!p.ready || !boardIn(p.room)?.surface)) return false
    if (name === 'seats' && (!p.ready || !hasSeats(p.room))) return false
    if (name === 'levels' && !p.plan && p.hint?.type !== 'levels') name = 'map'
    if (
      ['map', 'room', 'levels', 'settings', 'closet', 'help', 'about', 'seats', 'board'].includes(name)
    ) {
      if (name === kind || (name === 'map' && ['room', 'levels'].includes(kind))) close()
      else open(name)
      return
    }
    if (name === 'outside') {
      travel(() => game.exit(), 'Outside')
      return
    }
    if (kind) return false
    if (name === 'sound') {
      audio.mode(!settings.sound)
      prefs.save()
      renderDay()
      toast(settings.sound ? 'Sound on' : 'Sound off')
      audio.tap()
      return
    }
    if (name === 'weather') {
      const index = weatherChoices.indexOf(currentWeather(p, settings))
      changeWeather(weatherChoices[(index + 1) % weatherChoices.length])
      return
    }
    if (name === 'time' || name === 'previous') {
      cycle(name === 'time' ? 1 : -1)
      return
    }
    if (!p.ready) return false
    const land =
      p.mode === 'fly' && (name === 'view' || (name === 'interact' && p.hint?.type === 'land'))
    switch (land ? 'fly' : name) {
      case 'interact':
        if (hub.interact()) return
        if (p.hint?.type === 'rent') {
          if (game.act()) toast(ridingHint, 4400)
          else toast('Step clear of the rack before mounting.')
        } else if (p.hint?.type === 'board') act('board')
        else if (p.hint?.type === 'shop') open('closet')
        else if (p.hint?.type === 'levels') open('levels', p.hint.target.lift)
        else if (['door', 'bus', 'exit', 'passage'].includes(p.hint?.type)) {
          const { type, target } = p.hint
          const level = type === 'passage' ? target.peer.level : type === 'door' ? target.level : null
          visit([level], () => travel(() => game.act(pin)))
        } else if (game.act()) audio.tap()
        return
      case 'view':
        game.toggleView()
        toast(p.mode === 'first' ? 'First person' : 'Third person')
        break
      case 'fly': {
        party?.withdrawChallenge?.()
        const { x, z } = p
        if (!game.flight()) toast('Go outside to fly')
        else if (p.mode === 'fly') toast('Flight · Space to rise, Z to descend')
        else {
          const distance = Math.round(Math.hypot(x - p.x, z - p.z))
          toast(distance > 1 ? 'Landed on a path ' + distance + ' m away' : 'On foot')
        }
        break
      }
      case 'exit':
        if (p.plan) travel(() => game.exit(), 'Outside')
        break
      case 'photo':
      case 'closePhoto':
        photo = !photo
        hidden = false
        state()
        break
      case 'snap':
        snap()
        break
      case 'hide':
        hidden = !hidden
        state()
        break
      case 'guide':
        if (pin) mark(null)
        else open('map')
        break
      default:
        return false
    }
  }
  // Touching the stick after pressing Interact can suppress the native
  // click. Handle the action thumb's release in either order, exactly once.
  const touchAction = 'ontouchend' in hint
  if (touchAction) {
    hint.addEventListener('touchend', (event) => {
      event.preventDefault()
      if (!active()) return
      for (const { clientX, clientY } of event.changedTouches) {
        if (hint.contains(document.elementFromPoint(clientX, clientY))) {
          hint.click()
          return
        }
      }
    })
  }
  // A second thumb can still open the menu and choose an action while
  // the first holds the stick, even on pointer-only touchscreens.
  document.addEventListener('pointerup', (event) => {
    if (event.pointerType !== 'touch' || event.isPrimary) return
    const button = event.target.closest(
      '#hud button[data-act], .tools button[data-act], .pause button[data-act], .dismiss',
    )
    if (!button || (touchAction && button === hint)) return
    if (!button.contains(document.elementFromPoint(event.clientX, event.clientY))) return
    event.preventDefault()
    button.click()
  })
  document.addEventListener('click', (event) => {
    const b = event.target.closest('[data-act]')
    if (b) {
      if (event.detail > 0) b.blur()
      act(b.dataset.act)
    } else if (event.target === scrim) close()
  })
  document.addEventListener('keydown', (e) => {
    if (transition || !kind || e.key !== 'Tab') return
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
    const controls = panelControls()
    if (!controls.length) return
    const current = controls.indexOf(document.activeElement)
    const next = current + (e.shiftKey ? -1 : 1)
    // WebKit can skip the adjacent Close button when tabbing from a search
    // field or canvas. Keep the visible controls in order, and leave radio
    // groups and other navigation within a form to the browser.
    if (controls[current]?.form && controls[next]) return
    e.preventDefault()
    const target = controls[next] || controls.at(e.shiftKey ? -1 : 0)
    target.focus()
  })
  let last = '',
    status = ''
  function update() {
    if (!p.ready || kind || photo) return
    const [name, info] = game.place()
    if (name + info !== last) {
      last = name + info
      $('#spot').textContent = name
      $('#level').textContent = info
      if (!prefs.visits.has(name)) {
        prefs.visits.add(name)
        prefs.save()
      }
    }
    const fly = p.mode === 'fly',
      cue = hub.cue() || (hub.blocks('interact') ? null : p.hint)
    if (cue?.type === 'door') atlas.interiors.warm(cue.target.level)
    if (cue?.type === 'passage') atlas.interiors.warm(cue.target.peer.level)
    const id = p.mode + (p.level || '') + (p.room?.id || '') + (cue?.text || '')
    if (id !== status) {
      status = id
      hud.dataset.mode = p.mode
      hud.classList.toggle('indoors', !!p.plan)
      $('[data-vertical="-1"]').hidden = !fly
      hint.hidden = !cue
      if (cue) hint.querySelector('span').textContent = cue.text
    }
    lesson.update(cue || hidden || transition || pin)
    const q = waypoint()
    chart.radar(p, q)
  }
  function inputDevice(method) {
    hud.dataset.input = method
    hint.querySelector('kbd').textContent = method === 'pad' ? 'X' : 'E'
    lesson.input(method)
  }
  return {
    active,
    inputDevice,
    tutorial: lesson,
    games: hub,
    tick: hub.tick,
    act,
    show,
    tourKey: tour.key,
    update,
    go,
    mark,
    open,
    close,
    toast,
    paused: () => !!kind,
    resize() {
      visible?.resize?.()
      if (p.ready) chart.radar(p, pin, true)
    },
  }
}
