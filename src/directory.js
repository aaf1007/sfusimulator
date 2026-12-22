import { clamp } from './space.js'
import { icon } from './icons.js'
import { mapInput } from './map-input.js'
import { transportLift, transportStopAt } from './transport-lift.js'
import { rescale } from './cartography.js'
import { levelNumber, floorQuery } from './atlas.js'
const typeIcon = { building: 'building', point: 'pin', floor: 'layers', room: 'cap', area: 'book' }
const safe = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const kilometers = (n) => (n > 999 ? (n / 1000).toFixed(1) + ' km' : Math.round(n) + ' m')
export function directory(panel, { game, atlas, chart, outdoorDistance, go, mark, pin, initial, visits }) {
  const p = game.p
  let tab = p.level ? 'rooms' : 'point',
    filter = p.level?.split('-')[0] || null,
    selected = null,
    passage = null,
    beforeSearch = null,
    results = []
  const s = { x: -116, z: 14, scale: 1.1, level: null, player: p, selected: null }
  let render = 0,
    refit = null,
    preview,
    disposed = false
  panel.className = 'directory'
  panel.innerHTML = `
    <section class="map-sidebar">
      <header class="map-header"><h2 id="panel-title">Campus map</h2><button data-act="close" class="dismiss mobile" aria-label="Close map">${icon('x')}</button></header>
      <div class="searchbox">${icon('search')}<input id="finder" type="search" autocomplete="off" aria-label="Search destinations" placeholder="Building or room, e.g. AQ 3182"><button id="clear-finder" aria-label="Clear" hidden>${icon('x')}</button></div>
      <div class="tabs"><button data-tab="point">Places</button><button data-tab="buildings">Buildings</button><button data-tab="rooms">Rooms</button></div>
      <div id="map-list" class="scroller"></div>
      <footer><span id="result-total"></span><span><kbd>${icon('enter')}</kbd> Travel</span></footer>
    </section>
    <div class="stage">
      <canvas id="map-view" aria-label="Campus and classroom map"></canvas>
      <div class="map-title"><button class="building-back" aria-label="Back to campus" hidden>${icon('back')}</button><span class="map-name"></span><select id="floor-choice" aria-label="Change floor" hidden></select></div>
      <button data-act="close" class="dismiss desk" aria-label="Close map">${icon('x')}</button>
      <div class="carto-actions"><button id="here" aria-label="Locate me" title="Locate me">${icon('center')}</button><div><button id="zoom-in" aria-label="Zoom in">${icon('plus')}</button><button id="zoom-out" aria-label="Zoom out">${icon('minus')}</button></div></div>
      <div id="scale"><span>100 m</span><i></i></div><a class="osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>
      <div class="selected-place" hidden></div>
    </div>`
  const $ = (sel) => panel.querySelector(sel),
    canvas = $('#map-view'),
    list = $('#map-list'),
    input = $('#finder'),
    floors = $('#floor-choice'),
    card = $('.selected-place')
  function paint() {
    render = 0
    if (!canvas.isConnected) return
    chart.paint(canvas, s)
    const length = [1, 2, 5, 10, 20, 50, 100, 200, 500].filter((x) => x * s.scale < 105).at(-1) || 1
    $('#scale i').style.width = length * s.scale + 'px'
    $('#scale span').textContent = length + ' m'
  }
  function invalidate() {
    if (!render) render = requestAnimationFrame(paint)
  }
  function resize() {
    const { w, h } = s
    Object.assign(s, rescale(canvas))
    if (s.w !== w || s.h !== h) fitMap()
    const tools = $('.carto-actions')
    s.tools = { left: tools.offsetLeft, top: tools.offsetTop, bottom: tools.offsetTop + tools.offsetHeight }
    invalidate()
  }
  function fitMap() {
    if (!refit) return
    // The card can wrap to several lines. Use the visible strip between
    // it and the floor switcher, with room for an arrow on each edge.
    const title = $('.map-title')
    const top = title.offsetTop + title.offsetHeight + 22
    const bottom = card.offsetTop - 22
    refit(Math.max(0, bottom - top), (s.h - bottom - top) / 2)
  }
  function constrain() {
    if (s.level) {
      const { spawn } = atlas.indoors[s.level]
      s.x = clamp(s.x, spawn[0] - 193, spawn[0] + 193)
      s.z = clamp(s.z, spawn[1] - 150, spawn[1] + 150)
    } else {
      s.x = clamp(s.x, -1162, 925)
      s.z = clamp(s.z, -407, 737)
    }
  }
  function drawCard() {
    card.hidden = !selected
    panel.classList.toggle('has-place', !!selected)
    if (!selected) {
      card.replaceChildren()
      return
    }
    const a = selected
    const place = a.kind === 'point'
    const title = passage ? a.code + ' · ' + a.title : a.title
    let metric = passage ? 'Via ' + passage.name : a.subtitle
    if (p.ready && !p.level && !a.level) {
      const { metres, walk, elevator } = outdoorDistance(a)
      metric = elevator
        ? 'Via elevator · Level ' + elevator
        : kilometers(metres) + (walk ? ' walk' : ' away')
    }
    if (a.exterior && p.ready && !p.level) {
      metric = (a.address ? a.subtitle : 'Exterior') + ' · ' + metric
    }
    if (a.offset > 1 && a.id.startsWith('placed/')) metric = 'Nearest path · ' + a.offset + ' m from tap'
    const seats = a.room?.seating?.seats.length / 3
    if (seats) metric = seats + (seats === 1 ? ' seat' : ' seats') + ' in game'
    card.innerHTML = `<div><b>${safe(title)}</b><span>${safe(metric)}</span></div>
      ${p.ready ? `<button id="mark" aria-label="${pin?.id === a.id ? 'Remove destination' : 'Pin destination'}" title="${pin?.id === a.id ? 'Remove destination' : 'Pin destination'}" class="${pin?.id === a.id ? 'marked' : ''}">${icon('flag')}</button>` : ''}
      ${a.key === 'pond' && !p.challenge ? `<button class="map-run" data-act="run" title="AQ Speedrun" aria-label="AQ Speedrun">${icon('games')}<span>AQ Speedrun</span></button>` : ''}
      <button id="map-go" class="accent">${place ? 'Go here' : a.room ? 'Enter room' : 'Enter'} ${icon('arrow')}</button>
      <button id="unselect" aria-label="Clear selection">${icon('x')}</button>`
    $('#map-go').onclick = () => go(selected)
    if ($('#mark')) $('#mark').onclick = () => mark(pin?.id === selected.id ? null : selected)
    $('#unselect').onclick = () => choose(null)
  }
  function floorHead() {
    floors.hidden = $('.building-back').hidden = !s.level
    $('.map-name').textContent = s.level ? s.level.split('-')[0] : 'Burnaby campus'
    if (s.level) {
      const zone = atlas.byCode[s.level.split('-')[0]]
      floors.innerHTML = zone.levels
        .map((q) => `<option value="${q.level}">${safe(q.title)}</option>`)
        .join('')
      floors.value = s.level
    }
  }
  function previewFloor(item) {
    if (disposed || item !== selected) return
    const request = input.value ? atlas.interiors.warm(item.level) : atlas.interiors.load(item.level)
    if (!request) {
      if (atlas.interiors.ready(item.level)) {
        drawCard()
        invalidate()
      }
      return
    }
    request.then(
      () => {
        if (disposed || item !== selected) return
        drawCard()
        invalidate()
      },
      () => {
        if (!disposed && item === selected)
          $('#result-total').textContent = 'Interior unavailable. Select again to retry.'
      },
    )
  }
  function choose(item, focus = true, via) {
    clearTimeout(preview)
    refit = null
    passage = via
    selected = s.selected = item
    if (item?.level && !atlas.interiors.ready(item.level)) {
      // Typing can briefly select several buildings. A direct trip still
      // requests the final destination right away.
      if (input.value) preview = setTimeout(() => previewFloor(item), 180)
      else previewFloor(item)
    }
    if (item && focus) {
      s.level = item.level || null
      s.x = item.x
      s.z = item.z
      if (via && s.scale > 5) {
        // Keep the zoom and look into the new corridor with the return
        // arrow still within reach, even on a short screen.
        refit = (height, offset) => {
          s.x = via.x + (13 + via.s * Math.max(0, s.w - 210) * 0.27) / s.scale
          s.z = via.z + (offset + via.c * height * 0.27) / s.scale
        }
      } else if (item.level) {
        const plan = atlas.indoors[item.level],
          coords = [...plan.halls, ...plan.rooms.map((r) => r.p)].flat(2)
        const xs = coords.map((a) => a[0]),
          zs = coords.map((a) => a[1])
        const x0 = Math.min(...xs),
          z0 = Math.min(...zs),
          w = Math.max(...xs) - x0,
          d = Math.max(...zs) - z0
        if (item.kind === 'room' || item.kind === 'area') {
          // Frame the actual outline of the room, including angled theatre wings.
          if (item.room) {
            const ring = item.room.p[0]
            const xExtent = 2 * Math.max(...ring.map(([x]) => Math.abs(x - s.x)))
            const zExtent = 2 * Math.max(...ring.map(([, z]) => Math.abs(z - s.z)))
            s.scale = clamp(Math.min((s.w - 91) / xExtent, (s.h - 181) / zExtent) * 0.82, 5.3, 24)
          } else s.scale = clamp(Math.min(s.w, s.h * 0.86) / 55.86, 5.3, 16)
          s.z += 17 / s.scale
        } else {
          // Keep the arrows clear of the controls and card after rotation.
          // A manual pan or zoom takes precedence over this initial framing.
          refit = (height, offset) => {
            s.scale = clamp(Math.min((s.w - 127) / (w + 4), height / (d + 4)), 0.39, 22)
            s.x = x0 + w / 2 + 19 / s.scale
            s.z = z0 + d / 2 + offset / s.scale
          }
        }
      } else {
        s.scale = Math.max(s.scale > 4.5 ? 1.67 : s.scale, 1.65)
        s.z += 17 / s.scale
      }
    }
    floorHead()
    drawCard()
    fitMap()
    updateRows()
    invalidate()
  }
  function campus() {
    filter = null
    s.level = null
    s.x = -123
    s.z = 20
    s.scale = clamp(Math.min(s.w / 856, s.h / 546), 0.48, 1.75)
    choose(null)
    tab = 'point'
    input.value = ''
    rows()
  }
  function showBuilding(zone, lvl, via) {
    filter = zone.code
    tab = 'rooms'
    input.value = ''
    choose(atlas.index.get('floor/' + (lvl || zone.level)), true, via)
    rows()
  }
  // Search previews the first match. Activating that row travels, while
  // activating another row previews it. Building rows always show floors.
  function updateRows() {
    for (const button of list.querySelectorAll('[data-pick]')) {
      const item = results[+button.dataset.pick]
      const chosen = item === selected
      const row = button.parentElement
      if (button.title && row.classList.contains('chosen') === chosen) continue
      row.classList.toggle('chosen', chosen)
      const action = item.kind === 'building' ? 'Show floors in' : chosen ? 'Travel to' : 'Preview'
      button.title = action + ' ' + item.title
      button.setAttribute('aria-label', button.title + ', ' + button.querySelector('small').textContent)
    }
  }
  function rows() {
    const q = input.value.trim()
    if (!q) beforeSearch = null
    const set = q
      ? undefined
      : tab === 'point'
        ? atlas.places
        : tab === 'buildings'
          ? atlas.buildings
          : filter
            ? [
                ...atlas.byCode[filter].levels,
                ...atlas.byCode[filter].rooms,
                ...atlas.features.filter((a) => a.code === filter),
              ]
            : atlas.rooms
    results = q ? atlas.search(q) : set
    if (q)
      results = results.filter((a) => a.kind !== 'floor' || /level|floor/i.test(q) || floorQuery(a, q))
    for (const b of panel.querySelectorAll('[data-tab]'))
      b.classList.toggle('active', !q && b.dataset.tab === tab)
    panel.classList.toggle('short-results', !!q && results.length <= 2)
    $('#clear-finder').hidden = !q
    $('#result-total').textContent =
      results.length + (results.length === 1 ? ' destination' : ' destinations')
    const filterLabel =
      filter && !q
        ? `<button class="filter-line">${icon('back')} ${safe(atlas.byCode[filter].title)}</button>`
        : ''
    const rows = results
      .map((a, i) => {
        const sub =
          a.kind === 'room' && a.code !== a.title.split(' ')[0]
            ? a.subtitle.replace(/Level \d+/, a.code)
            : a.subtitle
        return `<div data-n="${i}" class="map-row${a.kind === 'building' ? ' building-row' : ''}">
        <button data-pick="${i}" class="pick"><span class="cell-icon">${icon(typeIcon[a.kind])}</span><span><b>${safe(a.title)}</b><small>${safe(sub)}</small></span><span aria-hidden="true" class="pick-action">${a.kind === 'building' ? 'Floors' : 'Go'}</span></button>
        <button class="quick" data-jump="${i}" title="Travel to ${safe(a.title)}" aria-label="Travel to ${safe(a.title)}">${icon('open')}</button>
      </div>`
      })
      .join('')
    list.innerHTML =
      filterLabel +
      (rows ||
        `<div class="none"><strong>No matches</strong><p>Try a building code or room number, like WMC or 3182.</p></div>`)
    list.scrollTop = 0
    if (!q) updateRows()
    else if (results.length) choose(results[0])
    else {
      if (beforeSearch) Object.assign(s, beforeSearch)
      choose(null)
    }
  }
  list.addEventListener('click', (e) => {
    const jump = e.target.closest('[data-jump]'),
      button = e.target.closest('[data-pick]')
    if (jump) {
      go(results[+jump.dataset.jump])
      return
    }
    if (e.target.closest('.filter-line')) {
      campus()
      tab = 'buildings'
      rows()
      return
    }
    if (!button) return
    const a = results[+button.dataset.pick]
    if (a.kind === 'building') {
      showBuilding(a)
      return
    }
    if (a === selected) {
      go(a)
      return
    }
    choose(a)
  })
  for (let b of panel.querySelectorAll('[data-tab]'))
    b.onclick = () => {
      const key = b.dataset.tab
      filter = null
      input.value = ''
      if (key !== 'rooms' && s.level) campus()
      tab = key
      rows()
    }
  function updateSearch() {
    // Previewing a result changes the visible floor and the travel target.
    // Clearing the query must restore the map that was being browsed.
    if (input.value.trim()) {
      beforeSearch ??= { level: s.level, x: s.x, z: s.z, scale: s.scale }
    } else {
      if (beforeSearch) Object.assign(s, beforeSearch)
      choose(null)
    }
    rows()
  }
  input.addEventListener('input', updateSearch)
  input.addEventListener('keydown', (e) => {
    if (!results.length) return
    if (e.key === 'Enter') {
      e.preventDefault()
      if (selected) go(selected)
      return
    }
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return
    e.preventDefault()
    let i = results.indexOf(selected)
    i = clamp(i + (e.key === 'ArrowDown' ? 1 : -1), 0, results.length - 1)
    choose(results[i])
    list.querySelector('[data-n="' + i + '"]')?.scrollIntoView({ block: 'nearest' })
  })
  $('#clear-finder').onclick = () => {
    input.value = ''
    updateSearch()
    input.focus()
  }
  $('.building-back').onclick = campus
  floors.onchange = () => showBuilding(atlas.byCode[floors.value.split('-')[0]], floors.value)
  $('#zoom-in').onclick = () => zoom(1.6)
  $('#zoom-out').onclick = () => zoom(1 / 1.6)
  $('#here').onclick = () => {
    input.value = ''
    filter = p.plan?.code || null
    tab = p.level ? 'rooms' : 'point'
    s.x = p.x
    s.z = p.z
    s.level = p.level
    s.scale = p.plan ? 8 : 2.35
    choose(null)
    rows()
  }
  const zoom = mapInput(canvas, s, {
    limitScale: (value) => clamp(value, s.level ? 0.39 : 0.225, s.level ? 39 : 9.5),
    change() {
      refit = null
      constrain()
      invalidate()
    },
    pick(x, y) {
      const a = chart.hit(s, x, y)
      if (a?.kind === 'passage') {
        const door = a.peer
        showBuilding(atlas.byCode[door.code], door.level, door)
      } else if (transportLift.stops.includes(a)) {
        // The stops occupy the same pixel. Offer every level before travel.
        const current = transportLift.stops.includes(selected) ? selected : transportStopAt(p)
        input.value = 'TC Elevator'
        updateSearch()
        if (current) choose(current, false)
      } else if (a?.kind === 'building') showBuilding(a)
      else {
        const target = game.mapPin(a)
        choose(target || null, target?.offset > 1)
      }
    },
  })
  resize()
  campus()
  if (initial === 'map' && pin) {
    if (pin.level) showBuilding(atlas.byCode[pin.level.split('-')[0]], pin.level)
    choose(pin)
  } else if (p.level) showBuilding(atlas.byCode[p.level.split('-')[0]], p.level)
  if (initial === 'room') {
    tab = 'rooms'
    filter = null
    rows()
    input.focus({ preventScroll: true })
  } else if (initial !== 'levels' && matchMedia('(pointer:fine)').matches)
    input.focus({ preventScroll: true })
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  return {
    dispose() {
      disposed = true
      clearTimeout(preview)
      observer.disconnect()
      cancelAnimationFrame(render)
    },
    resize,
    enter() {
      if (selected) go(selected)
    },
  }
}
