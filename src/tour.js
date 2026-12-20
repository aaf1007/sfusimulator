import { floorAt, footing, mix, clamp } from './space.js'
import { strideLength } from './gait.js'
import { icon } from './icons.js'

// Coordinates in site metres. Each lens move has a start and an end, a
// target point at both ends and the vertical angle of view in degrees.
// The interactive tour and the video share these exact in-engine shots.
export const stops = [
  {
    where: 'quad',
    name: 'Burnaby Mountain',
    place: 'Simon Fraser University',
    day: 0.32,
    a: [73, 106, 162, -43, 27, -18, 55],
    b: [48, 76, 125, -29, 23, -19, 56],
  },
  {
    where: 'pond',
    name: 'Reflecting Pond',
    place: 'Academic Quadrangle',
    day: 0.46,
    walk: [-20.79, 16.9, -20.79, 9.21],
    a: [-18.2, 1.893, 20.07, -25.456, 1.461, 9.705, 49],
    b: [-18.596, 1.961, 12.716, -25.72, 1.694, 3.371, 52],
  },
  {
    where: 'avocado',
    name: 'Oval Reflections',
    place: 'AQ Gardens',
    day: 0.56,
    a: [-6.19, 1.34, -7.16, -4.833, 1.673, -10.821, 49],
    b: [-2.677, 1.29, -8.012, -4.833, 1.615, -10.821, 49],
  },
  {
    where: 'square',
    name: 'Freedom Square',
    place: 'West steps',
    day: 0.68,
    a: [-124.83, -2.107, -0.123, -77.387, 0.247, -0.314, 49],
    b: [-110.33, -3.73, 0.18, -74, 1.47, -0.21, 53],
  },
  {
    where: 'mall',
    name: 'Convocation Mall',
    place: 'Central campus',
    day: 0.82,
    walk: [-142.71, 1.4, -151.814, 1.4],
    a: [-138.969, -3.51, 2.548, -164.651, -3.068, 0.171, 56],
    b: [-147.381, -3.312, 2.24, -174.48, -2.503, 0.16, 55],
  },
  {
    where: 'library',
    name: 'W.A.C. Bennett Library',
    place: 'Convocation Mall',
    day: 0.91,
    a: [-177.426, -3.24, -6.815, -175.154, -2.04, -16.583, 57],
    b: [-175.535, -3.493, -12.421, -175.208, -3.449, -16.643, 54],
  },
  {
    where: 'stadium',
    name: 'Terry Fox Field',
    place: 'SFU Stadium',
    day: 1,
    a: [-455.162, 9.151, 183.79, -407.747, -18.79, 132.863, 54],
    b: [-435.888, 0.336, 182.09, -407.171, -16.84, 133.41, 52],
  },
  {
    where: 'gallery',
    name: 'Gibson Art Museum',
    place: 'East walk',
    day: 1.15,
    a: [237.528, 4.019, -2.171, 226.131, 6.021, -17.709, 60],
    b: [232.176, 3.896, -2.956, 219.817, 6.491, -18.178, 57],
  },
  {
    where: 'rain-garden',
    name: 'Rain Garden',
    place: 'Saywell & Blusson',
    day: 1.31,
    a: [203.473, 1.22, -103.228, 218.176, 1.317, -104.997, 56],
    b: [211.301, 0.788, -103.235, 218.59, 1.364, -108.912, 54],
  },
  {
    where: 'AQ-03/3182',
    name: 'AQ 3182',
    place: 'Academic Quadrangle',
    day: 1.36,
    a: [77.305, 1.859, 49.141, 89.38, -0.528, 53.81, 68],
    b: [78.171, 1.731, 47.875, 88.697, -0.437, 53.263, 64],
  },
  {
    where: 'RCB-07/6125',
    name: 'RCB 6125',
    place: 'Robert C. Brown Hall',
    day: 1.435,
    a: [-75.189, 1.715, -147.532, -65.981, 1.021, -147.257, 65],
    b: [-73.585, 1.611, -146.817, -66.995, 0.992, -147.183, 64],
  },
  {
    where: 'ASB-09/9700',
    name: 'Computing Science Lab',
    place: 'Applied Sciences  ·  ASB 9700',
    day: 1.47,
    a: [185.124, 1.698, 84.47, 185.12, 1.202, 93.146, 64],
    b: [185.046, 1.571, 87.312, 185.168, 1.408, 93.181, 66],
  },
  {
    where: 'RCB-07/7200',
    name: 'Images Theatre',
    place: 'Robert C. Brown Hall  ·  7200',
    day: 1.51,
    a: [-44.516, 1.99, -81.278, -42.12, -1.853, -101.1, 67],
    b: [-41.314, 1.68, -82.064, -42.12, -1.499, -101.1, 62],
  },
  {
    where: 'AQ-05/5118',
    name: 'AQ 5118',
    place: 'Academic Quadrangle',
    day: 1.688,
    a: [59.018, 1.397, 61.847, 65.05, 1.425, 60.92, 70],
    b: [60.817, 1.527, 60.057, 65.022, 1.432, 61.337, 62],
  },
  {
    where: 'SUB-2000',
    name: 'Social Steps',
    place: 'Student Union Building',
    day: 1.88,
    a: [-101.388, 1.602, 89.321, -101.148, 4.13, 76.984, 63],
    b: [-97.523, 1.621, 88.824, -101.35, 4.116, 76.923, 64],
  },
  {
    where: 'scope',
    name: 'Trottier Observatory',
    place: 'Science Courtyard',
    day: 2.045,
    a: [102.584, 3.871, 11.055, 119.756, 6.325, 23.438, 59],
    b: [108.252, 3.859, 10.063, 119.977, 6.22, 23.582, 55],
  },
  {
    where: 'fountain',
    name: 'Convocation Fountain',
    place: 'Convocation Mall',
    day: 2.12,
    a: [-238.868, -4.925, 3.809, -225.973, -4.384, -0.149, 53],
    b: [-239.419, -4.714, -1.914, -225.971, -4.133, -0.082, 52],
  },
  {
    where: 'west',
    name: 'West Mall Centre',
    place: 'Lower courtyard',
    day: 2.311,
    weather: 'Rain',
    a: [-396.864, -7.658, 12.03, -392.104, -5.161, -17.078, 66],
    b: [-391.92, -7.644, 11.911, -392.878, -4.911, -16.191, 64],
  },
  {
    where: 'gardens',
    name: 'AQ Gardens',
    place: 'The quadrangle in snow',
    day: 2.65,
    weather: 'Snow',
    a: [-21.328, 1.687, -7.375, -38.394, 4.07, -31.552, 48],
    b: [-21.358, 1.764, -13.41, -38.091, 3.973, -25.187, 47],
  },
  {
    where: 'quad',
    name: 'Academic Quadrangle',
    place: 'Burnaby Mountain at dusk',
    day: 3.196,
    a: [-36.924, 1.097, 27.221, -31.573, 3.832, -23.381, 47],
    b: [-40.751, 2.021, 19.629, -30.651, 4.405, -25.103, 49],
  },
  {
    where: 'quad',
    name: 'SFU Simulator',
    place: 'Burnaby Mountain, BC',
    day: 3.388,
    a: [125.793, 57.748, -24.527, -127.153, 1.581, 2.13, 49],
    b: [168.916, 91.747, -60.613, -128.038, 1.937, 4.63, 51],
  },
]
export function tourController({ atlas, camera, game, setFloor, settings }) {
  const el = document.querySelector('#tour'),
    pause = el.querySelector('[data-act=tour-pause]')
  const num = el.querySelector('.tour-number'),
    progress = el.querySelector('.tour-line i')
  const items = stops.map(({ where }) => {
    const [level, id] = where.split('/')
    if (id) return atlas.rooms.find((t) => t.level === level && t.room.id === id)
    if (level === 'SUB-2000')
      return (
        atlas.features.find((t) => t.level === level && t.title === 'Public Study Area') ||
        atlas.index.get('floor/' + level)
      )
    return atlas.index.get('point/' + level) || atlas.index.get('floor/' + level)
  })
  const viewer = { ready: false, room: null, plan: null, x: 0, z: 0 }
  let index = -1,
    clock = 0,
    duration = 6.1,
    playing = false
  const two = (n) => String(n).padStart(2, '0')
  function transport(on) {
    playing = on
    pause.setAttribute('aria-label', on ? 'Pause tour' : 'Play tour')
    pause.innerHTML = icon(on ? 'pause' : 'play')
  }
  function select(value) {
    index = (value + stops.length) % stops.length
    const item = items[index],
      stop = stops[index]
    const plan = atlas.indoors[item.level] || null
    setFloor(plan)
    viewer.plan = plan
    viewer.room = item.room
    clock = 0
    num.textContent = two(index + 1) + ' / ' + two(stops.length)
    el.querySelector('.tour-place').textContent = stop.place
    el.querySelector('h2').textContent = stop.name
  }
  function start() {
    el.hidden = false
    document.body.classList.add('touring')
    document.getElementById('home').hidden = true
    select(0)
    transport(settings.motion)
    document.getElementById('world').focus({ preventScroll: true })
  }
  function stop() {
    index = -1
    el.hidden = true
    document.body.classList.remove('touring')
    document.getElementById('home').hidden = false
    setFloor(null)
    game.model.root.visible = true
  }
  function act(name, go) {
    if (name === 'back' || name === 'tour-stop') stop()
    if (name === 'tour-next' || name === 'tour-prev') select(index + (name === 'tour-next' ? 1 : -1))
    if (name === 'tour-pause') {
      if (!playing && clock >= duration) select(0)
      transport(!playing)
    }
    if (name === 'tour-go' || name === 'enter') {
      const item = items[index]
      stop()
      go(item)
    }
  }
  function key(code) {
    if (index < 0) return false
    const button = { ArrowRight: 'tour-next', ArrowLeft: 'tour-prev', Space: 'tour-pause' }[code]
    if (button) act(button)
    return !!button
  }
  function compose(t, now) {
    const { a, b, walk } = stops[index]
    const [x, y, z, u, v, w, fov] = a.map((n, i) => mix(n, b[i], t))
    camera.position.set(x, y, z)
    camera.lookAt(u, v, w)
    camera.fov = fov + clamp(1.15 - camera.aspect, 0, 1) * 22
    camera.updateProjectionMatrix()
    const { model } = game
    model.root.visible = !!walk
    viewer.x = x
    viewer.z = z
    if (!walk) return
    const [x0, z0, x1, z1] = walk
    viewer.x = mix(x0, x1, t)
    viewer.z = mix(z0, z1, t)
    const distance = Math.hypot(x1 - x0, z1 - z0)
    model.root.position.set(viewer.x, floorAt(viewer.x, viewer.z), viewer.z)
    model.root.rotation.y = Math.atan2(x0 - x1, z0 - z1)
    const speed = distance / duration
    model.pose(now, ((distance * t) / strideLength(speed, 0)) % 1, speed, 0, 0, 0, 0.074, false, footing)
  }
  function tick(dt, now) {
    if (playing) {
      clock += dt
      if (clock >= duration) {
        if (index === stops.length - 1) {
          transport(false)
          clock = duration
        } else select(index + 1)
      }
    }
    const t = clock / duration
    progress.style.transform = 'scaleX(' + t + ')'
    compose(t, now)
  }
  return {
    start,
    indoorStops: [...new Set(items.map((item) => item.level).filter(Boolean))],
    stop,
    act,
    key,
    tick,
    viewer,
    get active() {
      return index >= 0
    },
    get shot() {
      return stops[index]
    },
    get index() {
      return index
    },
    ...(import.meta.env.DEV
      ? {
          items,
          seek(value, t, len = 6) {
            if (index < 0) start()
            if (value !== index) select(value)
            duration = len
            clock = t * len
            playing = true
          },
        }
      : {}),
  }
}
