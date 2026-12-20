import { Vector3 } from 'three'
import { floorAt, solid } from './space.js'
import { byId, planFor, bestFor, formatTime, pointsFor, artwork } from './courses.js'
import { challengePanel } from './challenge-panel.js'
import { checkpoint, scavengers, lavaCourse } from './challenge-world.js'
import { rentalSpot } from './riding.js'
import { sports, freeThrowSpot, courtAt } from './sports.js'
import { countEvent } from './online-api.js'

const guided = new Set(['late', 'run', 'bus', 'snow', 'photo', 'exam'])
const classroom = new Set(['exam', 'room', 'late'])
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const signature = (p) => (p.travel || 0) - (p.footTransfers || 0)
const cleanTiming = (now) => Math.max(0, now)

function canSpot(p, animal) {
  const range = distance(p, animal)
  if (range >= 3.2) return false
  const ground = floorAt(animal.x, animal.z)
  if (Math.abs(p.y - ground) >= 1.15) return false

  // Trace to the middle and sides of the face. The player can see over
  // a low curb or around a trunk even when they can't walk through it.
  const dx = animal.x - p.x,
    dz = animal.z - p.z,
    eye = p.y + 1.6,
    side = 0.2 / Math.max(0.2, range),
    steps = Math.ceil(range / 0.06)
  function visible(offset) {
    for (let i = 1; i < steps; i++) {
      const t = i / steps
      const x = p.x + t * (dx + dz * offset),
        z = p.z + t * (dz - dx * offset),
        y = eye + t * (ground + 0.46 - eye)
      if (solid(x, y - 0.09, z, 0, 0.12, y) || floorAt(x, z) > y) return false
    }
    return true
  }
  return visible(0) || visible(side) || visible(-side)
}

export function challenges({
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
  getPin,
  setPin,
  release,
}) {
  const { p } = game
  const games = sports({ game, party, toast, settings, camera })
  const hud = document.createElement('button')
  hud.className = 'course-hud'
  hud.dataset.act = 'games'
  hud.innerHTML = '<span></span><b></b><small></small><i></i>'
  hud.hidden = true
  document.querySelector('#hud').append(hud)
  const [label, title, subtitle, line] = hud.children
  const countdown = document.createElement('div')
  countdown.className = 'countdown'
  countdown.hidden = true
  document.querySelector('#hud').append(countdown)
  let run = null,
    result = null,
    selection = null,
    previousPin = null
  let world, previousView
  function show(id) {
    selection = id
    open('games')
  }
  function clearSelection() {
    selection = null
    result = null
  }
  function free(id) {
    if (p.competing) return toast('Finish the current game first.')
    const needGym = id === 'ball' && (!courtAt(p) || p.seat)
    if (needGym && !atlas.interiors.ready('LDC-01')) return visit(['LDC-01'], () => free(id))
    if (!p.ready) play()
    else close()
    games.reset()
    if (p.ride) game.mount(0)
    if (id === 'ball') {
      if (needGym) {
        const gym = atlas.index.get('area/LDC-01/104')
        game.go({ ...gym, area: { ...gym.area, entry: freeThrowSpot('East Gym') } })
      }
      games.begin('ball')
      return
    }
    if (p.plan || p.mode === 'fly' || p.seat) game.go(atlas.scenes[0])
    if (id === 'snowball') {
      games.begin('snow')
      return
    }
    if (id === 'bike' && !game.mount(1)) {
      const rack = rentalSpot(p)
      if (!rack) return toast('Look for a bicycle rack outside.')
      game.go(rack)
      if (!game.mount(1)) return toast('Walk closer to the rack to borrow a bike.')
    }
    if (id === 'skate' && !game.mount(2)) return toast('Step onto dry, level ground first.')
    toast('Forward to accelerate · Steer left or right · Back to brake', 4000)
  }
  function emote(index) {
    if (!p.ready) play()
    else close()
    if (p.seat || p.mode === 'fly' || p.ride) return toast('Stand on foot to gesture.')
    if (p.mode === 'first') game.toggleView()
    p.wave = 1.72
    p.emote = index
    party?.wave(index)
  }
  function endFree() {
    if (p.ride) game.mount(0)
    games.reset()
  }
  function target() {
    return run?.targets[run.index]
  }
  function direct() {
    const t = target()
    setPin(guided.has(run.id) ? t : null)
  }
  function begin(id) {
    if (classroom.has(id) && !atlas.interiors.ready('AQ-03')) return visit(['AQ-03'], () => begin(id))
    if (run || p.competing) return toast('Finish your current game first.')
    if (!p.ready) play()
    else close()
    endFree()
    release()
    previousPin = getPin()
    previousView = p.groundView
    setPin(null)
    const plan = planFor(id, atlas)
    game.go(plan.start)
    if (['lava', 'run', 'snow', 'late', 'bus', 'hunt', 'photo'].includes(id)) {
      const q = plan.targets[0]
      p.yaw = p.body = Math.atan2(p.x - q.x, p.z - q.z)
      p.pitch = id === 'lava' ? -0.35 : -0.16
    }
    if (id === 'lava' && p.mode !== 'third') game.toggleView()
    if (id === 'guess' && p.mode !== 'first') game.toggleView()
    const now = performance.now()
    run = {
      id,
      targets: plan.targets,
      index: 0,
      started: false,
      start: now + 3000,
      now,
      found: new Set(),
      points: 0,
      photos: [],
      signature: signature(p),
    }
    run.deadline = run.start + 1000 * (id === 'snow' ? 45 : byId.get(id).limit || Infinity)
    p.challenge = id
    p.courseHold = true
    document.body.classList.add('in-course', 'course-' + id)
    if (id === 'lava') world = lavaCourse(p)
    if (id === 'hunt') world = scavengers(plan.targets)
    if (['run', 'snow', 'bus'].includes(id)) world = checkpoint(id === 'run' ? p : null)
    label.textContent = byId.get(id).title
    hud.hidden = false
    direct()
    render(now)
    countEvent('challenge')
  }
  function exit() {
    if (!run) return
    world?.dispose()
    world = null
    document.body.classList.remove('in-course', 'course-' + run.id)
    hud.hidden = countdown.hidden = true
    p.courseHold = false
    if (['guess', 'lava'].includes(run.id) && !p.plan && p.mode !== previousView && p.mode !== 'fly')
      game.toggleView()
    p.challenge = null
    run = null
    setPin(previousPin)
    previousPin = null
    release()
  }
  function quit() {
    exit()
    close()
    toast('Back to exploring')
  }
  function finish(reason) {
    if (!run) return
    const { id, start, now, photos, points } = run
    const seconds = cleanTiming((now - start) / 1000)
    const value = id === 'guess' ? points : seconds
    const prior = bestFor(id)
    const record = !reason && prior !== value && bestFor(id, value) === value
    if (!reason) countEvent('complete')
    const summary =
      id === 'guess'
        ? points.toLocaleString() + ' points out of 5,000.'
        : `Finished in ${formatTime(seconds)}.`
    const report = {
      id,
      title: reason ? 'Try another run' : id === 'guess' ? 'Five locations found' : 'Challenge complete',
      summary: reason || (record ? summary + ' New personal best!' : summary),
      photos,
    }
    exit()
    close()
    result = report
    open('games')
  }
  function advance() {
    run.index++
    if (run.index === run.targets.length) return finish()
    if (run.id === 'snow') run.deadline = run.now + 45000
    direct()
  }
  function scoreGuess() {
    if (!run.guess || run.answer) return
    const metres = distance(run.guess, target())
    const points = pointsFor(metres)
    run.answer = { distance: metres, points }
    run.points += points
  }
  function nextGuess() {
    if (!run?.answer) return
    close()
    advance()
    if (!run) return
    run.guess = run.answer = null
    game.go(target())
    if (p.mode !== 'first') game.toggleView()
    run.signature = signature(p)
  }
  function objective() {
    const { id, index, targets } = run
    if (id === 'hunt') return targets.find((q, i) => !run.found.has(i)).clue
    if (id === 'lava') return 'Jump to gold · ' + (index + 1) + ' / ' + targets.length
    if (id === 'guess') return 'Where are you?'
    if (id === 'run' && index === 3 && p.x < -117) return 'Jump or dodge the hurdles'
    if (id === 'exam' && p.room && target().room === p.room) return 'Take a seat in ' + target().title
    return target().title
  }
  function render(now) {
    const { id, start, started, deadline, index, targets } = run
    const elapsed = cleanTiming((now - start) / 1000)
    const remaining = Math.ceil((deadline - Math.max(start, now)) / 1000)
    const info =
      id === 'guess'
        ? run.points + ' pts'
        : Number.isFinite(deadline)
          ? remaining + 's' + (id === 'snow' ? ' warmth' : ' left')
          : formatTime(elapsed)
    const step = id === 'guess' ? index + 1 : index
    const goal = objective(),
      detail = info + ' · ' + step + ' / ' + targets.length
    if (title.textContent !== goal) title.textContent = goal
    if (subtitle.textContent !== detail) subtitle.textContent = detail
    const progress = (100 * step) / targets.length + '%'
    if (line.style.width !== progress) line.style.width = progress
    hud.classList.toggle('urgent', remaining <= 10)
    countdown.hidden = started
    const count = String(Math.ceil((start - now) / 1000))
    if (!started && countdown.textContent !== count) countdown.textContent = count
    const menuClock = document.getElementById('course-clock')
    if (menuClock) {
      const time = started ? 'Timer running · ' + info : 'Starts in ' + count + 's'
      if (menuClock.textContent !== time) menuClock.textContent = time
    }
  }
  function checkCourse(now) {
    const { id, targets } = run
    if (signature(p) !== run.signature || p.ride || p.mode === 'fly')
      return finish('Fast travel or riding ended this run. Complete it on foot to save a time.')
    if (now >= run.deadline)
      return finish(
        {
          snow: 'Out of warmth. Reach each checkpoint within 45 seconds.',
          bus: 'The 145 left without you.',
          late: 'The lecture has started.',
          exam: 'The exam window closed.',
        }[id],
      )
    if (!classroom.has(id) && p.plan) return finish('Stay outside for this challenge.')
    if (id === 'hunt') {
      world.tick(now * 0.001, p)
      return
    }
    if (id === 'lava') {
      const island = world.tick(now * 0.001, run.index + 1)
      if (island === -1 || p.y < floorAt(p.x, p.z) + 0.105)
        return finish('You touched the lava. Run and jump to the next gold platform.')
      if (island === run.index + 1) advance()
      else if (island > run.index + 1) finish('You skipped a platform. Land on each gold top in order.')
      return
    }
    if (id === 'guess' || id === 'photo') return
    if (classroom.has(id)) {
      if (p.level === target().level && p.room === target().room && (id !== 'exam' || p.seat)) advance()
      return
    }
    world.tick(now * 0.001, p, target())
    if (
      id !== 'bus' &&
      p.grounded &&
      distance(p, target()) < 2.15 &&
      Math.abs(p.y - floorAt(target().x, target().z)) < 0.84
    )
      advance()
  }
  function tick(dt, now = performance.now()) {
    games.tick(dt)
    if (!run) return
    run.now = now
    if (!run.started && now >= run.start) {
      run.started = true
      p.courseHold = run.id === 'guess'
    }
    if (run.started) checkCourse(now)
    if (run) render(now)
  }
  function cue() {
    if (!run) return games.cue()
    if (!run.started) return null
    switch (run.id) {
      case 'hunt': {
        const i = run.targets.findIndex((q, i) => !run.found.has(i) && canSpot(p, q))
        if (i !== -1) return { type: 'spot', text: 'Spot raccoon', i }
        break
      }
      case 'guess':
        return { type: 'guess', text: run.answer ? 'See result' : 'Place your pin' }
      case 'bus':
        if (distance(p, target()) < 3.15) return { type: 'catch', text: 'Board the 145' }
        break
      case 'exam':
        if (p.room === target().room && !p.seat) return { type: 'exam', text: 'Choose an exam seat' }
        break
      case 'photo':
        if (distance(p, target()) < 9) return { type: 'camera', text: 'Take photo' }
        break
    }
    return null
  }
  function interact() {
    const c = cue()
    if (!c) return false
    if (c.type === 'sport') return games.use()
    if (c.type === 'snow') {
      games.begin('snow')
      return true
    }
    if (c.type === 'hoops') {
      games.begin('ball')
      return true
    }
    if (c.type === 'guess') open('games')
    if (c.type === 'exam') open('seats')
    if (c.type === 'catch') finish()
    if (c.type === 'spot') {
      run.found.add(c.i)
      world.collect(c.i)
      run.index = run.found.size
      if (run.index === run.targets.length) finish()
      else toast('Raccoon spotted · ' + run.index + ' / ' + run.targets.length)
    }
    if (c.type === 'camera') {
      camera.updateMatrixWorld()
      const subject = new Vector3(...artwork[target().key]).project(camera)
      if (subject.z < 0 || subject.z > 1 || Math.abs(subject.x) > 0.62 || Math.abs(subject.y) > 0.6) {
        toast('Face ' + target().title + ' and frame it near the centre.')
        return true
      }
      setPin(null)
      draw()
      run.photos.push(canvas.toDataURL('image/jpeg', 0.92))
      advance()
      if (run) toast('Photo saved to your album')
    }
    return true
  }
  function blocks(name) {
    if (!run) return false
    if (
      name === 'guide' ||
      name === 'levels' ||
      name === 'outside' ||
      name === 'exit' ||
      name === 'fly' ||
      name === 'reset' ||
      name === 'photo' ||
      name === 'friends' ||
      name === 'chat' ||
      name === 'hide'
    )
      return true
    if (['map', 'room'].includes(name) && ['guess', 'room'].includes(run.id)) return true
    if (name === 'interact' && !cue() && ['bus', 'levels'].includes(p.hint?.type)) return true
    if (name === 'interact' && (!run.started || (!cue() && !classroom.has(run.id)))) return true
    if (['go', 'mark', 'run'].includes(name)) return true
    if (name === 'weather' && run.id === 'snow') return true
    return false
  }
  const hub = {
    chart,
    show,
    begin,
    quit,
    exit,
    free,
    endFree,
    emote,
    cue,
    tick,
    interact,
    blocks,
    scoreGuess,
    nextGuess,
    objective,
    clearSelection,
    receive: games.receive,
    online: !!party?.online,
    get run() {
      return run
    },
    get result() {
      return result
    },
    get selection() {
      return selection
    },
    panel: (node) => challengePanel(node, hub),
  }
  return hub
}
