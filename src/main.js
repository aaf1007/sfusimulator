import { tourController } from './tour.js'
import { passageGlass } from './passage-doors.js'
import { entryViews } from './thresholds.js'
import { linkExits } from './passages.js'
import { showRooms } from './visibility.js'
import { updateScreens } from './boards.js'
import { cloudAtlas } from './clouds.js'
import { ballroomWindow } from './union-exterior.js'
import { linkCascade } from './cascade.js'
import { installDaylight } from './daylight.js'
import { fountain, fountainDistance } from './fountain.js'
import { roofTerrace, westPlaza } from './plaza.js'
import { precipitation, transition } from './weather.js'
import { koi } from './koi.js'
import { ovalMirror } from './aq-art.js'
import { shadeBudget, reflection, resetLighting } from './rendering.js'
import { openDoors } from './doors.js'
import { districts } from './districts.js'
import { gardenMirrors } from './garden-water.js'
import { strandNorth } from './strand.js'
import { technology } from './tasc.js'
import { southeast } from './southeast.js'
import { eastLot } from './east-lot.js'
import { shrum } from './shrum.js'
import { applied } from './applied.js'
import { arts } from './arts.js'
import { saywellWalk } from './saywell-walk.js'
import { northCampus } from './north.js'
import { street } from './street.js'
import { bakeLamps } from './lamps.js'
import { wind } from './botany.js'
import { population } from './life.js'
import { windowView } from './windows.js'
import { readPaths } from './navigation.js'
import { poseTest, heroTest } from './pose-test.js'
import { transit } from './transit.js'
import * as space from './space.js'
import { entrances } from './mall.js'
import { links } from './links.js'
import { east } from './east.js'
import { west } from './west.js'
import { mall } from './mall.js'
import { buildings } from './buildings.js'
import { loadFloor, currentFloor, visitRoom } from './inside.js'
import { makeGrade } from './grade.js'
import * as T from 'three'
import { scene, flush, breeze, time, group, night, detailRange, followDistance } from './kit.js'
import { setTerrain } from './space.js'
import { sky, lighting, shadowFocus } from './sky.js'
import { quad, water } from './quad.js'
import { land } from './land.js'
import { forest } from './garden.js'
import { sun } from './sky.js'
import { preferences } from './prefs.js'
import { atlas as createAtlas } from './atlas.js'
import { explorer } from './explore.js'
import { sound } from './sound.js'
import { controls } from './controls.js'
import { sharedWalk } from './party.js'
import { interfaceUI } from './ui.js'
import { wave } from './mall.js'

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))
export async function boot(progress) {
  const prefs = preferences(),
    { settings, outfit } = prefs
  const params = new URLSearchParams(location.search)
  const test = import.meta.env.DEV && params.has('test')
  const canvas = document.getElementById('world')
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.info.autoReset = false
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.95
  const camera = new T.PerspectiveCamera(58, 1, 0.055, 2250)
  let ui, game, tour
  const performanceMode = () => settings.quality === 'Performance'
  function resize() {
    const w = innerWidth,
      h = innerHeight
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    const high = settings.quality === 'High',
      low = performanceMode()
    const pixels = low ? 920000 : high ? 4200000 : 2140000
    renderer.setPixelRatio(
      test ? 1 : Math.min(high ? 2 : low ? 1.25 : 1.5, devicePixelRatio, Math.sqrt(pixels / (w * h))),
    )
    renderer.setSize(w, h)
    ui?.resize()
  }
  resize()
  window.addEventListener('resize', resize)
  const asset = (name) => window.__CAMPUS__?.[name] || './' + name
  async function get(name, method = 'json') {
    const response = await fetch(asset(name))
    if (!response.ok) throw Error('Missing local file ' + name)
    return response[method]()
  }
  const skipLight = test && params.has('baking')
  const field = skipLight
    ? installDaylight(null, renderer)
    : get('daylight.bin', 'arrayBuffer').then((data) => installDaylight(data, renderer))
  const texture = (name) => new T.TextureLoader().loadAsync(asset(name))
  progress(34, 'Reading campus maps…')
  const [
    data,
    heights,
    region,
    cover,
    trees,
    map,
    roads,
    indoors,
    roofs,
    walks,
    objects,
    boards,
    billows,
    scatter,
    canopy,
    seating,
    hallViews,
  ] = await Promise.all([
    get('campus.json'),
    get('height.bin', 'arrayBuffer'),
    get('region.bin', 'arrayBuffer'),
    texture('region.webp'),
    get('trees.json'),
    texture('ground.webp'),
    texture('streets.webp'),
    get('indoors.json'),
    get('roofs.json'),
    get('walkers.json'),
    get('furniture.json'),
    get('directions.json'),
    texture('sky-ambient.webp'),
    texture('sky-sun.webp'),
    texture('canopy.webp'),
    get('chairs.json'),
    test && params.has('hallViews') ? null : texture('passages.webp'),
    field,
  ])
  progress(57, 'Building the quadrangle…')
  await nextFrame()
  for (let [key, items] of Object.entries(boards)) indoors[key].directions = items
  for (const [key, plan] of Object.entries(indoors)) {
    for (const r of plan.rooms) r.seating = seating[key + '/' + r.id]
  }
  passageGlass(hallViews)
  linkCascade(indoors)
  cloudAtlas(billows, scatter)
  setTerrain(heights)
  const rim = sky(region, cover)
  land(map, roads)
  quad(data.court)
  const swim = koi()
  reflection(water, renderer, () => settings.quality)
  reflection(ovalMirror, renderer, () => settings.quality)
  const shadows = shadeBudget(renderer, sun, settings)
  buildings(data, roofs)
  mall()
  west()
  east()
  links(indoors)
  transit()
  street(objects)
  districts()
  northCampus()
  arts(data.water)
  strandNorth()
  applied()
  shrum()
  southeast()
  eastLot(trees)
  technology()
  saywellWalk()
  linkExits(indoors, entrances)
  for (const mirror of gardenMirrors) reflection(mirror, renderer, () => settings.quality)
  reflection(ballroomWindow, renderer, () => settings.quality)
  roofTerrace(indoors['TC-RF'])
  westPlaza()
  const pool = fountain()
  reflection(pool, renderer, () => settings.quality)
  const drawForest = forest(trees, canopy, rim),
    leavesFall = wind()
  flush()
  const lampTexture = bakeLamps(group('lamps'), night)
  const showers = precipitation(renderer, camera)
  const drawEntry = entryViews(renderer, settings, indoors, entrances)
  const outside = scene.children.filter((x) => !x.isLight && x !== sun.target)
  const enclosed = () => !!currentFloor() && !currentFloor().outdoor
  function setFloor(plan) {
    const changed = plan !== currentFloor()
    loadFloor(plan)
    if (plan && changed)
      group('indoors').traverse((m) => {
        if (m.isReflector) reflection(m, renderer, () => settings.quality)
      })
    const indoor = enclosed()
    if (!indoor) renderer.shadowMap.needsUpdate = true
    camera.far = indoor ? 157 : 2250
    camera.updateProjectionMatrix()
    for (const g of outside) g.visible = !indoor
    renderer.shadowMap.enabled = !indoor
  }
  const lights = [0.39, 1, 2, 3, 4]
  let day = lights[settings.day]
  const drawView = windowView(renderer, outside, drawForest, water, settings, showers)
  const grade = makeGrade(renderer, camera, lampTexture, settings)
  function draw() {
    const { x, y, z } = camera.position
    const player = game?.p
    followDistance.value =
      player?.ready && player.mode === 'third' && !player.plan && !tour?.active ? player.distance : 0
    drawEntry(camera, day)
    if (!enclosed()) {
      detailRange(x, y, z, settings.quality)
      drawForest(x, z, performanceMode() ? 380 : settings.quality === 'High' ? 655 : 535)
      shadowFocus(x, y, z)
      shadows(game?.p.speed > 0.025 || game?.p.air > 0.02)
      ballroomWindow.visible = z < 25.84 && (x + 112.2) ** 2 + (z - 25.882) ** 2 < 58 ** 2
      ovalMirror.visible = (x + 4.83) ** 2 + (z + 10.82) ** 2 < 11.4 ** 2
      water.visible = (x + 30.6) ** 2 + z ** 2 < 119 ** 2
      pool.visible = fountainDistance(camera.position) < 43
      swim((x + 30.6) ** 2 + z ** 2 < 64 ** 2)
    } else {
      openDoors(tour?.active ? camera.position : game?.p || camera.position)
      drawView(camera, day)
      showRooms(camera, test && window.qa?.allRooms)
    }
    showers(!enclosed(), settings.quality)
    renderer.info.reset()
    grade()
  }
  progress(83, 'Setting the light…')
  await nextFrame()
  if (test) {
    function shot(x, y, z, a, b, c, t = 2, fov = 58, weather = 0) {
      day = t
      transition(['Clear', 'Mountain mist', 'Rain', 'Snow'][weather], 0)
      camera.position.set(x, y, z)
      camera.lookAt(a, b, c)
      lighting(t, enclosed())
      camera.fov = fov
      camera.updateProjectionMatrix()
      draw()
      return renderer.info.render
    }
    window.room = (level, id, reverse = false) => {
      const plan = indoors[level]
      setFloor(plan)
      const r = plan.rooms.find((q) => q.id === id)
      if (!r)
        return shot(plan.spawn[0], 1.62, plan.spawn[1], plan.spawn[0] + 6, 1.6, plan.spawn[1] - 5, 1, 75)
      const [x, y, z, yaw] = visitRoom(r),
        [u, v, a, , , rise, rows] = r.fit
      const h = (r.offset || 0) + rise * (1 - rows.length)
      if (reverse === 'w' && r.window) {
        const [cx, cz, rot] = r.window
        return shot(...[r.mid[0], 1.63, r.mid[1]], cx, 1.66, cz, 1, 70)
      }
      if (reverse)
        return shot(
          u + Math.sin(a) * 1.4,
          1.6 + h,
          v + Math.cos(a) * 1.4,
          r.mid[0],
          1.38 + h / 2,
          r.mid[1],
          1,
          82,
        )
      if (r.entry)
        return shot(x, y + 1.65, z, x - Math.sin(yaw) * 5, 1.183, z - Math.cos(yaw) * 5, 1, 76)
      return shot(x, y + 1.65, z, u, h + 1.72, v, 1, 76)
    }
    window.shot = shot
    window.student = poseTest(shot)
    window.hero = heroTest(shot)
    shot(-19, 2, 24, -40, 4, -22)

    window.qa = { space, entrances, indoors, scene, time, renderer, camera, water }
    document.getElementById('loading').hidden = true
    window.ready = true
    return
  }
  const atlas = createAtlas(indoors, data.b, data.sport),
    audio = sound(settings)
  const walking = await get('walking.bin', 'arrayBuffer')
    .then(readPaths)
    .catch(() => null)
  game = explorer({ camera, atlas, data, walking, setFloor, outfit, settings, audio })
  tour = tourController({ atlas, camera, game, setFloor, settings })
  const party = sharedWalk({ game, atlas, camera, prefs })
  const people = population(walks)
  let input
  ui = interfaceUI({
    game,
    tour,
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
    release: (options) => input?.release(options),
  })
  input = controls(canvas, game, settings, ui)
  let frames = 0,
    priorTour = false
  let clock = 0,
    last = performance.now(),
    lastHud = -1,
    lastSound = 0
  function update(dt) {
    frames++
    clock += dt
    time.value = clock
    if (settings.motion) breeze.value += dt
    const target = lights[settings.day]
    if (tour.active) {
      tour.tick(dt, clock)
      day = tour.shot.day
    } else if (priorTour) day = target
    else if (Math.abs(day - target) > 0.001) {
      if (day - target > 2.5) day -= 5
      else if (day - target < -2.5) day += 5
      day = target + (day - target) * Math.exp(-dt * 5)
      day = (day + 5) % 5
    } else day = target
    const previous = priorTour
    priorTour = tour.active
    transition(
      tour.active ? tour.shot.weather || 'Clear' : settings.weather,
      tour.active || previous ? 0 : dt,
    )
    const inside = enclosed()
    lighting(inside ? 1 : day, inside)
    if (inside) updateScreens(dt, settings.motion)
    else {
      wave(clock)
      leavesFall(clock, settings.motion)
    }
    if (!tour.active) {
      if (ui.active()) game.update(dt, clock, input.read(dt))
      else {
        if (!game.p.ready) game.cameraHome(clock)
        input.readMenu()
      }
    }
    party?.draw(clock)
    people(clock, tour.active ? tour.viewer : game.p, camera, settings.people, performanceMode(), party)
    if (clock - lastSound > 0.22) {
      audio.update(
        inside,
        day,
        inside ? Infinity : fountainDistance(tour.active ? camera.position : game.p),
      )
      lastSound = clock
    }
    if (clock - lastHud > 0.046) {
      ui.update(clock)
      lastHud = clock
    }
    draw()
  }
  update(0)
  progress(100, 'Burnaby Mountain')
  await nextFrame()
  ui.show()
  document.getElementById('loading').style.opacity = 0
  setTimeout(() => (document.getElementById('loading').hidden = true), 460)
  if (import.meta.env.DEV)
    window.qa = {
      tour,
      direct(index, t, seconds, duration, dt) {
        clock = seconds - dt
        breeze.value = clock
        tour.seek(index, Math.max(0, t - dt / duration), duration)
        update(dt)
      },
      get frames() {
        return frames
      },
      scene,
      sun,
      water,
      game,
      atlas,
      walking,
      renderer,
      camera,
      space,
      entrances,
      ui,
      settings,
      update,
    }
  window.ready = true
  let lost = false
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    lost = true
    input.release()
    ui.toast('Graphics interrupted. Waiting for the browser to recover…', 30000)
  })
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false
    input.release()
    resetLighting(renderer)
    resize()
    ui.toast('Graphics restored')
  })
  function loop(now) {
    requestAnimationFrame(loop)
    if (lost || document.hidden || (import.meta.env.DEV && window.qa?.manual)) {
      last = now
      return
    }
    const frame = now - last
    if (frame < Math.max(0, (ui.paused() ? 1000 / 22 : !game.p.ready ? 1000 / 40 : 1000 / 90) - 1))
      return
    last = now
    const level = game.p.level
    update(Math.min(frame * 0.001, 0.1))
    // A stair crossing builds and draws the next floor synchronously.
    // Allow one normal frame of motion after it, without racing ahead
    // to make up the time spent loading the floor.
    if (level && game.p.level && level !== game.p.level) last = Math.max(now, performance.now() - frame)
  }
  last = performance.now()
  requestAnimationFrame(loop)
}
