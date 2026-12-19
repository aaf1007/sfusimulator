// Shot lengths in quarter notes. The electronic score is at 120 bpm.
export const sequence = [
  { name: 'raccoon', beats: 4, day: 2, still: [58, '03-raccoon-hunt'] },
  { name: 'pond', beats: 6, day: 0, still: [102, '01-reflecting-pond'] },
  { name: 'flight', beats: 3, tour: 0 },
  { name: 'exchange', beats: 5, day: 1, caption: ['SFU EXCHANGE', 'Catch the 145'] },
  { name: 'hallway', beats: 3, day: 1, caption: ['ACADEMIC QUADRANGLE', 'Find your classroom'] },
  {
    name: 'lecture',
    beats: 3,
    tour: 9,
    caption: ['ACADEMIC QUADRANGLE', 'Find your classroom'],
    still: [66, '04-aq-3182'],
  },
  { name: 'bike', beats: 4, day: 1 },
  { name: 'skate', beats: 4, day: 1 },
  {
    name: 'lava',
    beats: 6,
    day: 1,
    caption: ['CONVOCATION MALL', 'The Floor Is Lava'],
    still: [81, '02-floor-is-lava'],
  },
  { name: 'basketball', beats: 5, day: 1 },
  { name: 'speedrun', beats: 5, day: 2, caption: ['FOUR CHECKPOINTS', 'AQ Speedrun'] },
  { name: 'snow', beats: 4, day: 2 },
  {
    name: 'friends',
    beats: 6,
    day: 2,
    caption: ['UP TO EIGHT PLAYERS', 'Bring your friends'],
    still: [65, '05-shared-walk'],
  },
  { name: 'oval', beats: 3, tour: 2 },
  { name: 'dusk', beats: 4, tour: 19, still: [58, '06-burnaby-at-dusk'] },
  { name: 'evening', beats: 7, tour: 20 },
]

// Runs inside the Vite game. Keep gameplay, materials, camera movement and
// clocks in the original scene, with no wall time added while encoding.
export async function installCamera() {
  const q = window.qa
  q.manual = true
  const { game, atlas, camera, settings, ui, input } = q
  const { p } = game
  const hub = ui.games
  const { guidance } = await import('/src/guide.js')
  const route = guidance(game, atlas, q.walking)
  const { transition } = await import('/src/weather.js')
  const idle = { x: 0, z: 0, rise: 0, fast: false }
  const walk = { ...idle, z: 1 }
  const sprint = { ...walk, fast: true }
  let ms = 10000,
    controls = idle,
    view,
    raccoon
  const dt = 1 / 60
  performance.now = () => ms
  const update = game.update
  game.update = (...args) => {
    update(...args)
    view?.()
  }
  input.read = () => controls
  ui.act('start')
  if (!ui.active()) throw Error('Player must be active before a shot')
  function track(x, y, z, u, v, w, fov) {
    camera.position.set(x, y, z)
    camera.lookAt(u, v, w)
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
  function go(x, z, yaw = 0) {
    game.go({ x, z, yaw })
  }
  function follow(target) {
    const step = route.run(target)
    route.hide()
    const [x, z] = step.arrived ? [target.x, target.z] : p.path[1]
    p.yaw = Math.atan2(p.x - x, p.z - z)
  }
  // Run the actual timed courses up to the first shot. The input and
  // navigation logic is shared with normal play and course tests.
  function prepareCourse(name, distance) {
    hub.begin(name)
    ms = hub.run.start
    hub.tick(dt, ms)
    if (!distance) return
    route.reset()
    const target =
      name === 'hunt' ? hub.run.targets.find((t) => t.key === 'avocado') : hub.run.targets[0]
    for (let i = 0; i < 3000; i++) {
      if (Math.hypot(p.x - target.x, p.z - target.z) < distance) return target
      follow(target)
      ms += 1000 * dt
      game.update(dt, ms * 0.001, sprint)
      hub.tick(dt, ms)
    }
    throw Error('Could not approach ' + target.title)
  }
  window.setupShot = ({ name, day }) => {
    if (q.tour.active) q.tour.stop()
    hub.exit()
    hub.endFree()
    controls = idle
    view = null
    settings.day = day ?? 1
    settings.weather = name === 'snow' ? 'Snow' : 'Clear'
    settings.people = ['lecture', 'flight', 'dusk', 'evening', 'hallway', 'exchange'].includes(name)
    settings.fov = 60
    p.groundView = 'third'
    game.start()
    // Seed the internal simulation clock and snap to the selected daylight.
    q.direct(0, 0, 14, 2, 0)
    q.tour.stop()
    transition(settings.weather, 0)
    ms += 5000
    if (name === 'raccoon') {
      p.groundView = 'first'
      raccoon = prepareCourse('hunt', 3.1)
    } else if (name === 'pond') {
      go(-20.8, 18.6)
    } else if (name === 'exchange') {
      prepareCourse('bus', 13.5)
    } else if (name === 'hallway') {
      game.go(atlas.index.get('floor/AQ-03'))
    } else if (name === 'bike') {
      go(-20.8, 18.1)
      p.ride = 1
      p.rideSpeed = 3.6
    } else if (name === 'skate') {
      go(-134, 1.1, Math.PI / 2)
      game.mount(2)
      p.rideSpeed = 3
    } else if (name === 'lava') {
      prepareCourse('lava')
    } else if (name === 'basketball') {
      hub.free('ball')
      if (p.mode !== 'third') game.toggleView()
    } else if (name === 'speedrun') {
      prepareCourse('run', 13)
    } else if (name === 'snow') {
      go(-20.8, 9)
      hub.free('snowball')
    } else if (name === 'friends') {
      go(28.1, -24.5, Math.PI)
    }
    return { x: p.x, y: p.y, z: p.z, yaw: p.yaw, mode: p.mode }
  }

  window.advanceShot = ({ name, tour, beats }, frame) => {
    const n = beats * 30
    const u = frame / n
    ms += 1000 * dt
    if (tour !== undefined) {
      q.direct(tour, u, 15 + frame * dt, n * dt, 0)
      return
    }
    if (name === 'raccoon') {
      const { x, z } = raccoon
      const y = q.space.floorAt(x, z)
      const theta = Math.atan2(p.x - x, p.z - z) + (u - 0.5) * 0.87
      const r = 2.15 - 0.55 * u
      view = () =>
        track(x + r * Math.sin(theta), y + 0.83 - 0.15 * u, z + r * Math.cos(theta), x, y + 0.51, z, 45)
    } else if (name === 'pond') {
      controls = walk
      view = () => track(-17.5 - u, 2.4 - 0.55 * u, p.z + 3.35, -25.5, 1.63, p.z - 5.6, 54)
    } else if (name === 'exchange') {
      if (frame < 108) {
        follow(hub.run.targets[0])
        controls = sprint
      } else controls = idle
      view = () =>
        track(
          p.x + 1.33 - 2.7 * u,
          p.y + 2.31 - 0.78 * u,
          p.z + 3.55,
          p.x + 0.88,
          p.y + 1.35,
          p.z - 4.24,
          55,
        )
    } else if (name === 'hallway') {
      controls = sprint
    } else if (name === 'bike') {
      controls = walk
      view = () =>
        track(p.x + 3.24, p.y + 1.87 - 0.41 * u, p.z - 1.73 + 2.1 * u, p.x, p.y + 0.93, p.z - 0.34, 43)
    } else if (name === 'skate') {
      controls = walk
      view = () =>
        track(
          p.x + 3.8 - 2.6 * u,
          p.y + 1.13 - u * 0.55,
          p.z + 1.23 + 1.8 * u,
          p.x - 1.3,
          p.y + 0.84,
          p.z,
          48,
        )
    } else if (name === 'lava') {
      if (frame % 60 === 0) {
        const island = hub.run.targets[hub.run.index]
        p.yaw = Math.atan2(p.x - island.x, p.z - island.z)
        game.jump()
      }
      controls = frame % 60 < 32 ? sprint : idle
      const x = -132 - 9.48 * u
      view = () => track(x + 3.52, -1.4, 1.35 + 1.3 * u, x - 2.4, -3.84, -0.44, 53)
    } else if (name === 'basketball') {
      if ([24, 53].includes(frame)) hub.interact()
      view = () =>
        track(
          p.x + 5.06,
          p.y + 1.74 + u * 0.55,
          p.z + 2.27 - 2 * u,
          p.x,
          p.y + 2.15 + 0.32 * Math.sin(u * Math.PI),
          p.z - 2.28,
          58,
        )
    } else if (name === 'speedrun') {
      controls = sprint
      if (hub.run.index === 0) follow(hub.run.targets[0])
      view = () => track(p.x - 2.39, p.y + 1.58, p.z + 3.83, p.x + 1.74, p.y + 1.55, p.z - 2.4, 54)
    } else if (name === 'snow') {
      if ([24, 87].includes(frame)) hub.interact()
      view = () => track(p.x + 1.28, p.y + 1.42, p.z - 3.41 + u * 0.93, p.x, p.y + 1.07, p.z - 0.82, 48)
    } else if (name === 'friends') {
      if (frame === 18) hub.emote(1)
      if (frame === 121) hub.emote(4)
      view = () => track(27.23 + u * 1.7, p.y + 1.03, -19.83 - u * 0.76, 28.1, p.y + 1.035, -24.5, 43)
    }
    q.update(dt)
  }
  window.shotStats = () => {
    return {
      step: hub.run?.index,
      score: document.querySelector('.shot-meter b')?.textContent,
      cue: hub.cue()?.type,
    }
  }
}

// Composite only editorial titles and the map credit. The stills contain
// the unaltered game camera, with the credit but without the trailer text.
export async function installTitles() {
  await Promise.all(
    ['880 138px Archivo', '550 18px Manrope', '500 26px Plex'].map((f) => document.fonts.load(f)),
  )
  const source = qa.renderer.domElement
  const out = document.createElement('canvas')
  out.width = source.width
  out.height = source.height
  const c = out.getContext('2d', { alpha: false })
  c.scale(out.width / 1920, out.height / 1080)
  const leaf = new Path2D(document.querySelector('#leaf path').getAttribute('d'))
  const ease = (t) => {
    t = Math.max(0, Math.min(1, t))
    return t * t * (3 - 2 * t)
  }
  function text(string, x, y, font, gap = 0) {
    c.font = font
    c.letterSpacing = gap + 'px'
    c.fillStyle = '#fffdf9'
    c.shadowColor = '#0a152350'
    c.shadowBlur = 9
    c.shadowOffsetY = 3
    c.fillText(string, x, y)
    return c.measureText(string).width
  }
  function wash(x, y, a, b, strength) {
    const gradient = c.createLinearGradient(x, y, a, b)
    gradient.addColorStop(0, 'rgba(7,16,30,' + strength + ')')
    gradient.addColorStop(1, 'rgba(7,16,30,0)')
    c.fillStyle = gradient
    c.fillRect(0, 0, 1920, 1080)
  }
  function maple(x, y, scale) {
    c.save()
    c.translate(x, y)
    c.rotate(0.195)
    c.scale(scale, scale)
    c.translate(-32, -32)
    c.fillStyle = '#f82b46'
    c.fill(leaf)
    c.restore()
  }
  window.picture = (shot, frame, png) => {
    c.drawImage(source, 0, 0, 1920, 1080)
    const { name, beats, caption } = shot
    const t = frame / 60,
      remaining = beats / 2 - t
    const age = t + (name === 'lecture' ? 1.5 : 0)
    const left = remaining + (name === 'hallway' ? 1.5 : 0)
    const opacity = ease(age / 0.23) * ease(left / 0.167)
    c.save()
    if (!png && name === 'pond') {
      wash(0, 540, 1050, 540, 0.53)
      c.globalAlpha = opacity
      c.translate(91, 18 * (1 - ease(age / 0.405)))
      text('BURNABY MOUNTAIN', 7, 413, '500 26px Plex', 3.61)
      const advance = text('SFU', 0, 558, '890 168px Archivo', -9.3)
      maple(advance + 62, 471, 1.12)
      text('Simulator', 0, 686, '880 144px Archivo', -8)
    } else if (!png && name === 'evening') {
      wash(960, 1080, 960, -1080, 0.63)
      c.globalAlpha = ease(t / 0.4)
      c.translate(960, 536 + 15 * (1 - ease(t / 0.49)))
      const zoom = 1 + 0.009 * t
      c.scale(zoom, zoom)
      c.font = '875 152px Archivo'
      c.letterSpacing = '-8.3px'
      const w = c.measureText('SFU Simulator').width
      text('SFU Simulator', -(w + 100) / 2, 0, c.font, -8.3)
      maple((w + 100) / 2 - 44, -88, 1.16)
      c.textAlign = 'center'
      c.globalAlpha = ease((t - 0.21) / 0.35)
      text('Play solo or with friends in your browser.', 0, 81, '630 39px Manrope', -0.65)
    } else if (!png && caption) {
      c.globalAlpha = opacity
      wash(0, 1080, 134, 622, 0.85)
      c.translate(96, 14 * (1 - ease(age / 0.33)))
      c.fillStyle = '#ff324b'
      c.fillRect(3, 854, 45, 7)
      text(caption[0], 66, 867, '500 25px Plex', 1.98)
      text(caption[1], 0, 959, '830 84px Archivo', -3.85)
    }
    c.restore()
    c.save()
    wash(960, 1080, 960, 966, 0.28)
    c.textAlign = 'right'
    c.globalAlpha = 0.91
    text('Map data © OpenStreetMap contributors', 1870, 1041, '620 18px Manrope')
    if (!png && name === 'evening') {
      text(
        'Independent project · Unaffiliated with Simon Fraser University',
        1870,
        1010,
        '620 18px Manrope',
      )
      c.globalAlpha = 1 - ease(remaining / 0.45)
      c.fillStyle = '#0a121f'
      c.fillRect(0, 0, 1920, 1080)
    }
    c.restore()
    return out.toDataURL(png ? 'image/png' : 'image/jpeg', 0.968).split(',')[1]
  }
}
