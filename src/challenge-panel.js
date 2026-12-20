import { icon } from './icons.js'
import { mapInput } from './map-input.js'
import { gestures } from './party-protocol.mjs'
import { rescale, screenPoint } from './cartography.js'
import { courses, freePlay, byId, bestFor, formatTime } from './courses.js'
import { clamp } from './space.js'
import './challenges.css'

function resultText(id, value) {
  return id === 'guess' ? value.toLocaleString() + ' / 5,000' : formatTime(value)
}
function cover(index) {
  return `<span class="course-cover" style="background-position:${((index % 4) * 100) / 3}% ${(Math.floor(index / 4) * 100) / 3}%"></span>`
}
function card({ id }) {
  const { title, caption, index, icon: symbol } = byId.get(id)
  const best = bestFor(id)
  return `<button class="course-card" data-game="${id}">
    ${cover(index)}<span class="course-name"><b>${title}</b>
    <small>${icon(symbol)}${best === null ? caption : 'Best · ' + resultText(id, best)}</small></span>
    ${icon('next')}</button>`
}
function header(title, { back, canQuit } = {}) {
  const previous = back
    ? `<button class="course-back" aria-label="Back to games">${icon('back')}</button>`
    : ''
  const quit = canQuit ? '<button class="quit-course" data-act="endGame">End challenge</button>' : ''
  return `<header>${previous}<h2 id="panel-title">${title}</h2>${quit}
    <button class="dismiss" data-act="close" aria-label="${canQuit ? 'Close map' : 'Close'}">${icon('x')}</button>
    </header>`
}
function controller(node, chart, game) {
  const canvas = node.querySelector('canvas')
  const submit = node.querySelector('.guess-submit')
  const readout = node.querySelector('.guess-readout')
  const view = { x: -115, z: 8, scale: 1, level: null, player: { ready: false } }
  let base
  function prompt() {
    const touch = matchMedia('(pointer: coarse)').matches
    if (game.guess)
      readout.textContent = touch
        ? 'Tap again to move the pin.'
        : 'Click or use arrow keys to move the pin.'
    else
      readout.textContent = touch
        ? 'Tap the map to drop a pin.'
        : 'Click or use arrow keys to drop a pin.'
    submit.disabled = !game.guess
  }
  function draw() {
    const guess = game.guess
    view.selected = guess
    chart.paint(canvas, view)
    if (!game.answer) return
    const ctx = canvas.getContext('2d')
    ctx.setTransform(view.ratio, 0, 0, view.ratio, 0, 0)
    const target = game.targets[game.index]
    const [x, z] = screenPoint(target.x, target.z, view)
    ctx.beginPath()
    ctx.moveTo(...screenPoint(guess.x, guess.z, view))
    ctx.lineTo(x, z)
    ctx.lineWidth = 2
    ctx.setLineDash([4, 4])
    ctx.strokeStyle = '#12384a'
    ctx.stroke()
    ctx.setLineDash([])
    ctx.beginPath()
    ctx.arc(x, z, 8, 0, Math.PI * 2)
    ctx.fillStyle = '#108564'
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.stroke()
    ctx.resetTransform()
  }
  function revealPin() {
    if (!game.guess) return
    const [x, y] = screenPoint(game.guess.x, game.guess.z, view)
    // The pin head rises 30 pixels above its tip.
    view.x += (x - clamp(x, 16, view.w - 16)) / view.scale
    view.z += (y - clamp(y, 34, view.h - 12)) / view.scale
  }
  function resize() {
    if (!canvas.isConnected || !canvas.clientWidth || !canvas.clientHeight) return
    const magnification = base ? view.scale / base : 1
    Object.assign(view, rescale(canvas))
    base = Math.min(view.w / 1050, view.h / 406)
    if (game.answer) {
      // A guess near the edge of a wide map can lie outside the portrait view.
      const a = game.guess,
        b = game.targets[game.index]
      view.x = (a.x + b.x) / 2
      view.z = (a.z + b.z) / 2
      base = Math.min(
        base,
        Math.max(1, view.w - 32) / Math.max(1, Math.abs(a.x - b.x)),
        Math.max(1, view.h - 68) / Math.max(1, Math.abs(a.z - b.z)),
      )
      view.scale = base
    } else {
      view.scale = base * magnification
      revealPin()
    }
    draw()
  }
  function place(x, z) {
    if (game.answer) return
    game.guess = { x, z }
    prompt()
    revealPin()
    draw()
  }
  const zoom = mapInput(canvas, view, {
    limitScale: (value) => clamp(value, base, base * 10),
    change() {
      view.x = clamp(view.x, -650, 370)
      view.z = clamp(view.z, -260, 230)
      draw()
    },
    pick(x, y) {
      place(view.x + (x - view.w / 2) / view.scale, view.z + (y - view.h / 2) / view.scale)
    },
  })
  function zoomAtPin(factor) {
    if (game.guess && !game.answer) {
      const [x, y] = screenPoint(game.guess.x, game.guess.z, view)
      if (x >= 0 && x < view.w && y >= 0 && y < view.h) return zoom(factor, { x, y })
    }
    zoom(factor)
  }
  node.querySelector('.guess-in').onclick = () => zoomAtPin(1.6)
  node.querySelector('.guess-out').onclick = () => zoomAtPin(1 / 1.6)
  canvas.onkeydown = (e) => {
    if (game.answer) return
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (!d) return
    e.preventDefault()
    const old = game.guess || view
    const step = e.shiftKey ? 40 : 8
    place(clamp(old.x + d[0] * step, -650, 370), clamp(old.z + d[1] * step, -260, 230))
  }
  if (!game.answer) prompt()
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  return { resize, dispose: () => observer.disconnect() }
}

export function challengePanel(panel, hub) {
  // Resolve relative to the page. The hosted stylesheet lives under /assets/.
  const image = window.__CAMPUS__?.['games.webp'] || new URL('games.webp', document.baseURI).href
  panel.style.setProperty('--course-image', `url("${image}")`)
  let page = hub.run ? 'active' : hub.result ? 'result' : hub.selection ? 'detail' : 'list'
  let preview = hub.selection
  let map
  const find = (s) => panel.querySelector(s)
  function render() {
    const game = hub.run
    const result = hub.result
    const id = game?.id || result?.id || preview
    const info = byId.get(id)
    const best = bestFor(id)
    const back = () => {
      hub.clearSelection()
      preview = null
      page = 'list'
      render()
    }
    panel.className = 'campus-games ' + page
    if (page === 'list') {
      panel.innerHTML =
        header('Campus games') +
        `<div class="game-list scroller">
        <h3>Challenges</h3><div class="course-grid">${courses.map(card).join('')}</div>
        <h3>Free play</h3><div class="course-grid">${freePlay.map(card).join('')}</div>
        ${hub.online ? `<h3>Play together</h3><button class="pair-games" data-act="friends">${icon('friends')}<span>Tag and hide &amp; seek<small>Open Campus, choose a nearby player and send a challenge in the AQ garden.</small></span>${icon('next')}</button>` : ''}
        <h3>Gestures</h3><div class="game-gestures">${gestures.map((name, i) => `<button data-gesture="${i}">${name}</button>`).join('')}</div></div>`
      for (const b of panel.querySelectorAll('[data-game]'))
        b.onclick = () => {
          const id = b.dataset.game
          if (freePlay.some((q) => q.id === id)) return hub.free(id)
          preview = id
          page = 'detail'
          render()
          find('.start-course').focus({ preventScroll: true })
        }
      for (const b of panel.querySelectorAll('[data-gesture]'))
        b.onclick = () => hub.emote(+b.dataset.gesture)
    } else if (page === 'detail' || page === 'result') {
      const album = result?.photos?.length > 0
      panel.innerHTML =
        header(info.title, { back: true }) +
        `<div class="course-detail scroller">
        ${album ? '' : cover(info.index)}
        <div class="course-brief${album ? ' album' : ''}">
          <small>${icon(info.icon)} ${info.caption}</small>
          ${result ? `<h3>${result.title}</h3><p>${result.summary}</p>` : `<p>${info.intro}${id === 'guess' ? '' : ' The timer keeps running in menus.'}</p>`}
          ${!result && id === 'run' ? '<ol><li>Reflecting Pond</li><li>Oval Reflections</li><li>Blue Pyramid</li><li>Terry Fox Statue</li><li>Convocation Mall</li></ol>' : ''}
          ${best !== null ? `<strong class="course-best">Personal best · ${resultText(id, best)}</strong>` : ''}
          <div class="prints"></div>
          <div class="course-controls">
            <button class="accent start-course">${icon(result ? 'undo' : 'play')}${result ? 'Try again' : 'Start challenge'}</button>
            <button data-act="close">${result ? 'Explore' : 'Cancel'}</button>
          </div>
        </div></div>`
      if (album)
        for (const [i, photo] of result.photos.entries()) {
          const link = document.createElement('a')
          link.href = photo
          link.download = 'SFU-campus-' + (i + 1) + '.jpg'
          link.innerHTML = `<img src="${photo}" alt="Campus photo ${i + 1}">Save ${icon('down')}`
          find('.prints').append(link)
        }
      find('.course-back').onclick = back
      find('.start-course').onclick = () => hub.begin(id)
    } else if (id === 'guess' && game.started) {
      const final = game.index === game.targets.length - 1
      panel.className = 'campus-games guessing'
      panel.innerHTML =
        header('Where are you?', { canQuit: true }) +
        `<div class="guess-stage"><canvas tabindex="0" aria-label="Select a location by tapping the map or pressing arrow keys"></canvas></div>
        <footer><div><b>Round ${game.index + 1} / 5</b><p class="guess-readout"></p></div>
        <a class="osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>
        <div class="guess-zoom"><button class="guess-out" aria-label="Zoom out">${icon('minus')}</button><button class="guess-in" aria-label="Zoom in">${icon('plus')}</button></div>
        <button class="guess-submit accent">Place guess</button></footer>`
      const readout = find('.guess-readout'),
        submit = find('.guess-submit')
      const answer = () => {
        const { distance, points } = game.answer
        readout.textContent =
          game.targets[game.index].title + ' · ' + Math.round(distance) + ' m away · +' + points
        submit.textContent = final ? 'Finish' : 'Next round'
      }
      if (game.answer) answer()
      map = controller(panel, hub.chart, game)
      submit.onclick = () => {
        if (game.answer) return hub.nextGuess()
        hub.scoreGuess()
        answer()
        map.resize()
      }
    } else {
      panel.innerHTML =
        header(info.title) +
        `<div class="course-brief scroller"><p>${info.intro}</p>
        <strong>${hub.objective()}</strong>
        <small id="course-clock">Timer runs in menus</small>
        ${id === 'hunt' ? `<details><summary>Reveal the landmarks</summary><ol>${game.targets.map((q, i) => `<li>${game.found.has(i) ? '✓ ' : ''}${q.title}</li>`).join('')}</ol></details>` : ''}
        <div class="course-controls"><button class="accent" data-act="close">Resume</button>
        <button class="quit-course">End challenge</button></div></div>`
      find('.quit-course').onclick = () => hub.quit()
    }
  }
  render()
  return {
    resize: () => map?.resize(),
    dispose: () => {
      map?.dispose()
      hub.clearSelection()
      panel.style.removeProperty('--course-image')
    },
  }
}
