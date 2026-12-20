import { islands } from './challenge-world.js'

export const courses = [
  {
    id: 'late',
    title: 'Late for Class',
    icon: 'clock',
    caption: 'SFU Exchange · 2 min',
    limit: 120,
    intro:
      'The 145 just dropped you off. Follow the dotted route to your assigned AQ classroom before the lecture starts. Use the entrance prompt to go inside.',
  },
  {
    id: 'run',
    title: 'AQ Speedrun',
    icon: 'flag',
    caption: 'Four checkpoints · Timed',
    intro:
      'Run from the reflecting pond to Convocation Mall. Touch each gold ring in order. At the finish, jump the red hurdles or run around them.',
  },
  {
    id: 'hunt',
    title: 'The Raccoon Hunt',
    icon: 'paw',
    caption: 'Across campus · Five raccoons',
    intro:
      'Follow the clues from the observatory to the library. Tap Spot near each raccoon. Find them in any order. Tap the clue for a hint.',
  },
  {
    id: 'guess',
    title: 'SFU GeoGuessing',
    icon: 'pin',
    caption: 'Five mystery locations',
    intro:
      'Look around without moving. Place a pin on the campus map. Each round is worth up to 1,000 points, with full marks for guesses within ten metres.',
  },
  {
    id: 'lava',
    title: 'The Floor Is Lava',
    icon: 'flame',
    caption: 'Convocation Mall · Nine jumps',
    intro:
      'Aim at the next gold platform. Jump and sprint together, then release as you land. A fall ends the run.',
  },
  {
    id: 'bus',
    title: 'Catch the 145',
    icon: 'bus',
    caption: 'East walk · 45 sec',
    limit: 45,
    intro:
      'Sprint east to SFU Exchange. Board the 145 at Bay 1 before it leaves. Watch the bay signs so you don’t catch the R5.',
  },
  {
    id: 'room',
    title: 'Find Your Classroom',
    icon: 'building',
    caption: 'No GPS · Level 3000',
    intro:
      'Start inside the AQ. Follow the room numbers and corridor signs to your classroom. No map, route dots or shortcuts.',
  },
  {
    id: 'snow',
    title: 'Survive the Mountain',
    icon: 'snow',
    caption: 'Blizzard · Seven stops',
    intro:
      'Cross campus from the Exchange to Bennett Library in the snow. Each checkpoint gives you 45 seconds of warmth. Run before you freeze.',
  },
  {
    id: 'photo',
    title: 'Campus Photography',
    icon: 'camera',
    caption: 'Three works of public art',
    intro:
      'Find each sculpture, frame it near the centre of your view and tap Take photo. Review your three photos at the finish and save your favourites.',
  },
  {
    id: 'exam',
    title: 'Exam Week',
    icon: 'notes',
    caption: 'Three exams · 3 min',
    limit: 180,
    intro:
      'Your timetable changed. Reach three randomly assigned AQ exam rooms in order. Sit down in each one before moving on to the next.',
  },
]
export const freePlay = [
  { id: 'bike', title: 'Borrow a bike', icon: 'bike', caption: 'Nearest campus rack' },
  { id: 'skate', title: 'Skateboard', icon: 'skate', caption: 'Cruise around campus' },
  { id: 'ball', title: 'Basketball', icon: 'ball', caption: 'East Gym · Free throws' },
  { id: 'snowball', title: 'Snowballs', icon: 'snow', caption: 'Start a snow day' },
]
export const byId = new Map(
  [...courses, ...freePlay].map((game, index) => [game.id, { ...game, index }]),
)
export const artwork = {
  avocado: [-4.833, 1.63, -10.821],
  pyramid: [28.71, 2.19, -31.43],
  memorial: [38.488, 3.44, -6.841],
}
const locations = [
  'pond',
  'avocado',
  'mall',
  'library',
  'stadium',
  'east',
  'sub',
  'memorial',
  'pyramid',
  'science',
  'gathering',
  'transit',
  'blusson',
  'gallery',
  'scope',
  'commons',
  'west',
  'rain-garden',
  'north',
  'fountain',
  'square',
  'rotunda',
]
const clues = [
  ['scope', 'Look for a dome built for stargazing'],
  ['pyramid', 'Look for blue steel in a triangle'],
  ['knoll', 'A grassy hill above the garden'],
  ['avocado', 'An avocado that never ripens'],
  ['library', 'Where books overlook the mall'],
]
function sample(items, n) {
  const pool = items.slice()
  const result = []
  while (result.length < n && pool.length)
    result.push(...pool.splice(Math.floor(Math.random() * pool.length), 1))
  return result
}
export function planFor(id, atlas) {
  const point = (key) => atlas.index.get('point/' + key)
  const lectureRooms = atlas.rooms.filter(
    (q) =>
      q.level === 'AQ-03' &&
      ['3149', '3150', '3153', '3154', '3159', '3181', '3182', '3003', '3005'].includes(q.room.id),
  )
  const route = (start, ...keys) => ({ start: point(start), targets: keys.map(point) })
  switch (id) {
    case 'run':
      return route('pond', 'avocado', 'pyramid', 'memorial', 'mall')
    case 'snow':
      return route('transit', 'gallery', 'gathering', 'scope', 'east', 'pond', 'square', 'library')
    case 'bus':
      return {
        start: point('east'),
        targets: [{ kind: 'point', x: 263.5, z: -19.36, title: 'Bay 1 · 145' }],
      }
    case 'hunt':
      return { start: point('east'), targets: clues.map(([key, clue]) => ({ ...point(key), clue })) }
    case 'photo':
      return route('pond', 'avocado', 'pyramid', 'memorial')
    case 'room':
    case 'exam':
    case 'late': {
      const start = id === 'late' ? point('transit') : atlas.index.get('floor/AQ-03')
      return { start, targets: sample(lectureRooms, id === 'exam' ? 3 : 1) }
    }
    case 'guess': {
      const targets = sample(locations, 5).map(point)
      return { start: targets[0], targets }
    }
    case 'lava':
      return {
        start: { ...islands[0], yaw: Math.PI / 2, title: 'Convocation Mall' },
        targets: islands.slice(1),
      }
    default:
      throw new RangeError('Unknown campus game')
  }
}

export function formatTime(seconds) {
  // Show completed tenths, so a successful 1:59.99 never displays the 2:00 cutoff.
  const tenths = Math.floor(seconds * 10)
  return Math.floor(tenths / 600) + ':' + ((tenths % 600) / 10).toFixed(1).padStart(4, '0')
}
export const pointsFor = (distance) => Math.round(1000 * Math.exp(-Math.max(0, distance - 10) / 100))
export function bestFor(id, value) {
  const key = 'burnaby.game.' + id
  try {
    const stored = localStorage.getItem(key)
    const valid = (v) =>
      id === 'guess' ? Number.isInteger(v) && v >= 0 && v <= 5000 : Number.isFinite(v) && v > 0
    let best = stored?.trim() ? Number(stored) : null
    if (!valid(best)) best = null
    if (valid(value) && (best === null || (id === 'guess' ? value > best : value < best))) {
      localStorage.setItem(key, String(value))
      best = value
    }
    return best
  } catch {
    return null
  }
}
