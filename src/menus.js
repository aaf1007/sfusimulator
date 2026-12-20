import { hosted } from './online-api.js'
import { canTeach } from './tutorial.js'
import { currentWeather, weatherChoices } from './weather.js'
import { icon } from './icons.js'
import { times } from './sky.js'

export const dayIcons = ['morning', 'sun', 'golden', 'dusk', 'moon']
const keys = [
  ['Move', 'W A S D'],
  ['Games, rides and gestures', 'I'],
  ...(hosted
    ? [
        ['Nearby chat', 'U'],
        ['Wave', 'N'],
      ]
    : []),
  ['Look around', 'Drag / arrows'],
  ['Run', 'Shift'],
  ['Jump', 'Space'],
  ['Use a door, seat or board', 'E'],
  ['Change perspective', 'V'],
  ['Campus map and search', 'M'],
  ['Change floors', 'Q'],
  ['Choose a classroom seat', 'J'],
  ['Classroom board', 'K'],
  ['Return outside', 'X'],
  ['Fly or land', 'F'],
  ['Rise / descend in flight', 'Space / Z'],
  ['Change time', 'T'],
  ['Sound', 'B'],
  ['Change weather', 'Y'],
  ['Customize', 'C'],
  ['Photo mode', 'P'],
  ['Hide interface', 'H'],
  ['Capture mouse', 'L'],
  ['Back or pause', 'Esc'],
]
export function menu(panel, name, props) {
  const { prefs, audio, apply, renderDay } = props,
    options = prefs.settings
  const link = (url, label) =>
    `<a href="${url}" rel="noopener" target="_blank">${label}${icon('open')}</a>`
  const button = (act, label, symbol) => `<button data-act="${act}">${icon(symbol)}${label}</button>`
  const select = (key, label, items) =>
    `<label class="setting"><b>${label}</b><select data-setting="${key}">${items.map((i) => `<option ${options[key] === i ? 'selected' : ''}>${i}</option>`).join('')}</select></label>`
  const range = (key, label, min, max, step, suffix = '') =>
    `<label class="setting"><b>${label}</b><span><input type="range" min="${min}" max="${max}" step="${step}" data-setting="${key}" value="${options[key]}"><output>${options[key]}${suffix}</output></span></label>`
  const tick = (key, label) =>
    `<label class="setting"><b>${label}</b><input type="checkbox" data-setting="${key}" ${options[key] ? 'checked' : ''}><span class="toggle"></span></label>`
  const picker = () =>
    `<section class="daystrip">${times.map((t, i) => `<button class="sun-${i} ${options.day === i ? 'chosen' : ''}" data-day="${i}">${icon(dayIcons[i])}<span>${t}</span></button>`).join('')}</section>`
  const heading = {
    settings: 'Settings',
    help: 'Controls',
    about: 'About SFU Simulator',
  }
  panel.className = 'menu ' + name
  let content = ''
  if (name === 'help') {
    content = `
      ${canTeach(props.game.p) ? '<button class="start-tutorial" data-act="tutorial">' + icon('walk') + 'Play tutorial' + icon('next') + '</button>' : ''}
      <p class="hint-p">Click and drag to look around. Use the scroll wheel to adjust camera distance in third person. Press E at a marked door to enter or continue into the next building. Teal arrows on the map open the adjoining floor plan. Use Q for floors and separate wings, or find a stair or elevator sign.</p>
      <div class="binding-table">${keys.map(([label, key]) => `<div><span>${label}</span><kbd>${key}</kbd></div>`).join('')}</div>
      <h3>On a touch screen</h3>
      <p>Move with the left stick. Drag it farther to run. Swipe anywhere else to look and pinch to zoom. Tap the map to find a classroom.</p>
      <h3>With a controller</h3><p>Press A to play. Use the sticks to move and look. A jumps, X interacts, Y changes the view or lands, and the right trigger makes you run. Start toggles the map. B closes menus.</p>`
  } else if (name === 'settings') {
    content = `<h3>Time of day</h3>${picker()}
      ${select('weather', 'Weather', weatherChoices)}
      <h3>View &amp; movement</h3>
      ${select('quality', 'Graphics', ['Performance', 'Balanced', 'High'])}
      ${tick('adaptive', 'Adjust resolution for smoother play')}
      ${range('fov', 'Field of view', 48, 90, 1, '°')}
      ${range('sensitivity', 'Look sensitivity', 0.3, 2.4, 0.1, '×')}
      ${tick('invert', 'Invert vertical look')}${tick('motion', 'Camera motion')}${tick('people', 'Campus pedestrians')}${tick('tutorial', 'Show beginner tutorial')}
      <h3>Audio</h3>${tick('sound', 'Sound effects')}${tick('music', 'Ambient music')}${range('volume', 'Volume', 0, 1, 0.05)}
      <div class="linkrow">${button('help', 'Controls', 'keys')}${button('about', 'Credits', 'info')} ${document.fullscreenEnabled ? button('full', document.fullscreenElement ? 'Exit full screen' : 'Full screen', document.fullscreenElement ? 'collapse' : 'expand') : ''}</div>`
  } else if (name === 'about') {
    content = `<p class="summary">An independent walk through Simon Fraser University on Burnaby Mountain, British Columbia.</p>
      <p>Explore Burnaby Mountain with ${props.atlas.levels.length} floor plans across ${props.atlas.buildings.length} buildings. The directory includes ${props.atlas.rooms.length} teaching, study and event spaces. Use the map to search by room number, change floors, or go straight to a landmark.</p>
      <h3>How accurate is it?</h3>
      <p>One world unit is one metre. Classroom outlines and much of the circulation space follow SFU’s 2024 room data. Some corridors, entrances, vertical connections, seating, materials and landscaping are reconstructed. The campus has changed since the surveys.</p>
      <p>This is an unofficial simulation. For directions and access information, use ${link('https://www.sfu.ca/fs/campus-maps.html', 'SFU campus maps')}.</p>
      <h3>Maps &amp; terrain</h3>
      <p>${link('https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors')} · ${link('https://opendatacommons.org/licenses/odbl/1-0/', 'ODbL 1.0')} · <a id="map-data" download="campus.json">Map data ${icon('open')}</a></p>
      <p>Contains information licensed under the ${link('https://data.burnaby.ca/pages/open-government-licence', 'Open Government Licence – City of Burnaby')}. Elevation contours and 2022 surface model.</p>
      <p>Floor geometry adapted from ${link('https://www.arcgis.com/home/item.html?id=26cde9a93f4744a59f38da9b0dd2c63f', 'SFU Room 2024')}. Building and classroom photographs were used as visual references.</p>
      <p>Surrounding terrain from ${link('https://github.com/tilezen/joerd/blob/master/docs/attribution.md', 'Mapzen Terrain Tiles')}.</p>
      <p>Regional land cover © ${link('https://doi.org/10.5281/zenodo.7254221', 'ESA WorldCover project 2021')} / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. The regional layer uses resampled classes under ${link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}.</p>
      <p>Graphics built with Three.js and Earcut. Icons by Lucide. Typefaces are Archivo, Manrope, and IBM Plex Mono. <a id="licenses" download="SFU-Simulator-licenses.txt">Software licences ${icon('open')}</a></p>
      <h3>Privacy</h3><p>The game keeps your preferences and visits on this device. No sign-in or location access is required. ${hosted ? 'Online play shares game location, outfit and gestures. Passkey profiles allow friends, nearby chat and opt-in shared drawings. Session cookies last seven days. Reports and optional feedback expire after 14 days. Feedback is sent without your session cookie. Anonymous activity counts and error categories are kept for 30 days. Enable Do Not Track or Global Privacy Control to opt out of activity counts.' : 'In a local group walk, players share their virtual position, outfit and gestures through the local host. Drawings stay in this tab.'}</p>`
  }
  panel.innerHTML = `<header><h2 id="panel-title">${heading[name]}</h2><button data-act="close" class="dismiss" aria-label="Close">${icon('x')}</button></header><section class="scrollbody scroller">${content}</section>`
  const a = panel.querySelector('#map-data')
  const licenses = panel.querySelector('#licenses')
  if (licenses) licenses.href = window.__CAMPUS__?.['licenses.txt'] || './licenses.txt'
  if (a) a.href = window.__CAMPUS__?.['campus.json'] || './campus.json'
  for (let e of panel.querySelectorAll('[data-setting]')) {
    const key = e.dataset.setting
    if (key === 'weather') {
      const { p } = props.game
      e.value = currentWeather(p, options)
      e.disabled = p.challenge === 'snow'
      if (e.disabled) e.previousElementSibling.textContent = 'Challenge weather'
      else if (p.snowDay) e.previousElementSibling.textContent = 'Weather · Snowballs'
      e.oninput = () => props.changeWeather(e.value)
      continue
    }
    e.oninput = () => {
      options[key] = e.type === 'range' ? Number(e.value) : e.type === 'checkbox' ? e.checked : e.value
      if (e.type === 'range') {
        const label = key === 'fov' ? '°' : key === 'sensitivity' ? '×' : ''
        e.nextElementSibling.value = e.value + label
      }
      if (key === 'music' && e.checked) {
        options.sound = true
        panel.querySelector('[data-setting=sound]').checked = true
      }
      if (key === 'sound' && !e.checked) {
        options.music = false
        panel.querySelector('[data-setting=music]').checked = false
      }
      if (key === 'music' || key === 'sound') audio.mode(options.sound)
      if (key === 'volume') audio.volume()
      if (key === 'quality' || key === 'adaptive') apply()
      if (key === 'tutorial') props.resetTutorial()
      prefs.save()
      renderDay()
    }
  }
  for (let e of panel.querySelectorAll('[data-day]'))
    e.onclick = () => {
      options.day = +e.dataset.day
      prefs.save()
      for (let b of panel.querySelectorAll('[data-day]')) b.classList.toggle('chosen', b === e)
      renderDay()
    }
}

// Show room tools only when a player can use them. Keyboard bindings stay
// available while walking, even when the menu has never been opened.
export function pauseMenu(panel, game, { seats, board, online }) {
  const { p } = game
  const mystery = ['room', 'guess'].includes(p.challenge)
  const [name, area] = mystery ? ['Challenge in progress', 'Look around for clues'] : game.place()
  const row = (act, label, symbol, key = '') =>
    `<button data-act="${act}">${icon(symbol)}${label}${key ? `<kbd>${key}</kbd>` : ''}</button>`
  const indoors = p.plan
    ? `<div class="floor-actions">
    ${seats ? row('seats', 'Choose a seat', 'seat', 'J') : ''}
    ${board ? row('board', 'Classroom board', 'notes', 'K') : ''}
    ${p.challenge ? '' : row('levels', 'Change floor', 'layers', 'Q')}
    ${p.challenge ? '' : row('exit', 'Go outside', 'exit', 'X')}
  </div>`
    : ''
  panel.className = 'pause'
  panel.innerHTML = `<header><div><h2 id="panel-title"></h2><small></small></div>
    <button class="resume" data-act="close" aria-label="Resume" title="Resume (Esc)">${icon('x')}</button></header>
    <section class="scroller">
    ${indoors}
    <div>
    ${p.challenge ? row('endGame', 'End challenge', 'flag') : row('games', 'Campus games', 'games', 'I')}
    ${p.sport || p.ride ? row('endFree', p.ride ? 'Step off' : p.sport === 'snow' ? 'Stop throwing snowballs' : 'Leave basketball', 'exit') : ''}
    ${hosted && !p.challenge ? row('friends', 'Online campus', 'friends') : ''}
    ${online && p.challenge ? row('leaveOnline', 'Leave online campus', 'exit') : ''}
    ${mystery ? '' : row('map', 'Campus map', 'map', 'M')}
    ${row('closet', 'Customize', 'shirt', 'C')}
    ${p.challenge ? '' : row('photo', 'Photo mode', 'camera', 'P')}
    ${p.seat || p.mode === 'fly' ? '' : row('view', p.mode === 'first' ? 'Third person' : 'First person', 'eye', 'V')}
    ${p.plan || p.challenge ? '' : row('fly', p.mode === 'fly' ? 'Land' : 'Fly', 'fly', 'F')}
    </div>
    <div>
    ${row('settings', 'Settings', 'settings')}
    ${row('help', 'Controls', 'keys', '?')}
    ${hosted ? row('feedback', 'Give feedback', 'notes') : ''}
    </div>
    <div>
    ${p.challenge ? '' : row('reset', 'Return to pond', 'undo', 'R')}
    ${row('home', 'Title screen', 'home')}
    </div>
    </section>
    <footer><button class="copy-place">${icon('copy')}Copy location</button></footer>`
  panel.querySelector('h2').textContent = name
  const subtitle = panel.querySelector('small')
  if (p.challenge && p.challenge !== 'guess') {
    subtitle.id = 'course-clock'
    subtitle.textContent = 'Timer runs in menus'
  } else subtitle.textContent = area
  const copy = panel.querySelector('.copy-place')
  if (mystery) {
    copy.closest('footer').remove()
    return
  }
  copy.onclick = async () => {
    // Only virtual coordinates. No URL, invite key or player data.
    const text = [
      name,
      area,
      p.level || 'Outdoors',
      [p.x, p.y, p.z].map((v) => v.toFixed(2)).join(', '),
      p.mode,
      'yaw ' + p.yaw.toFixed(3),
      'pitch ' + p.pitch.toFixed(3),
    ].join(' · ')
    try {
      await navigator.clipboard.writeText(text)
      copy.innerHTML = icon('check') + 'Location copied'
    } catch {
      if (!copy.isConnected) return
      const field = document.createElement('input')
      field.readOnly = true
      field.value = text
      field.setAttribute('aria-label', 'Copy this location')
      copy.replaceWith(field)
      field.select()
    }
  }
}
