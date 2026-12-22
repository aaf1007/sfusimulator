import { switchbacks } from './switchbacks.js'
import { librarySteps } from './library-stairs.js'
import { levelsAt, saywell } from './flights.js'
import { gardenAtrium } from './blusson.js'
import { westStair } from './saywell.js'
import { socialStair } from './cascade.js'
import { beam } from './kit.js'
const frame = 0x52504b
export function openSteps(plan, coordinates, seats) {
  if (plan.code === 'LIB') return librarySteps(plan, coordinates)
  if (plan.section) return socialStair(plan, coordinates, seats)
  const flights = levelsAt(plan.key) || []
  if (plan.code === 'BLU') gardenAtrium(plan, coordinates, seats)
  if (flights.includes(saywell)) westStair(plan, coordinates, saywell)
  if (flights[0]?.core)
    return switchbacks(
      plan,
      coordinates,
      flights.filter((f) => f.core),
    )
  for (const f of flights) {
    const { width, height, count, run } = f
    const F = coordinates(f.x, f.z, f.angle),
      base = plan.key === f.top ? -height : 0
    const tread = run / count,
      rise = height / count
    const slope = Math.atan2(height, run),
      span = Math.hypot(run, height)
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * tread,
        top = base + (j + 1) * rise
      F.part(x, top - 0.117, 0, tread + 0.006, 0.233, width, 0xbb9c75, 'oak')
      F.part(x - tread / 2 + 0.033, top + 0.003, 0, 0.05, 0.013, width - 0.033, 0x4c4440)
    }
    F.part(
      run * 0.5,
      base + height * 0.5 - 0.168,
      0,
      span,
      0.131,
      width + 0.035,
      0xb3aca1,
      'cast',
      0,
      false,
      0,
      slope,
    )
    for (let side of [-1, 1]) {
      const edge = side * width * 0.5,
        middle = base + height * 0.5
      const [u, v] = F.point(0, edge),
        [a, b] = F.point(run, edge)
      F.part(run * 0.5, middle - 0.054, edge, span, 0.322, 0.08, frame, 'inside', 0, false, 0, slope)
      // The walls are continuous so a jump cannot slip between rail posts.
      for (let j = 0; j < count; j++) {
        const x = (j + 0.5) * tread,
          top = base + (j + 1) * rise
        F.part(x, top + 0.518, edge, tread + 0.001, 1.132, 0.035, 0x94bfb6, 'clearRail', 0, true)
        if (j % 5 === 0) F.part(x, top + 0.484, edge, 0.033, 1.194, 0.064, frame)
      }
      beam([u, base + 1.119, v], [a, base + height + 1.119, b], 0.036, frame, 'inside')
      beam([u, base + 0.89, v], [a, base + height + 0.89, b], 0.027, 0x99937d, 'inside')
    }
  }
}
