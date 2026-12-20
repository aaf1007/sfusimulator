// The mall's ordinary paths pass underneath these walks. Only the
// south balcony has a second exit at the Freedom Square end.
export const balconyLevel = -2.688
export const mallWalks = [
  { side: 1, west: -247.5, east: -129.994, z: 14.5, exits: [-249.5, -128.5] },
  { side: -1, west: -247.5, east: -221.52, z: -15, exits: [-249.5] },
]
export function balconyAt({ x, y, z }) {
  if (y == null || y < balconyLevel - 0.25) return
  return mallWalks.find((walk) => x >= walk.west && x <= walk.east && Math.abs(z - walk.z) < 2.2)
}

// The west portion of the stadium concourse occupies the roof of
// the locker rooms, inside the Lorne Davies footprint on the map.
export function stadiumRoof(x, z) {
  return x >= -467.64 && x <= -422.56 && z <= 72.402 && z >= (x < -456.92 ? 66.23 : 60.21)
}

// Leave a stacked walkway or entrance at the end that connects to
// the grid. Its other level can share the same map coordinates.
const halpernTurn = { x: -77.5, y: -6, z: -69.5 }
const residenceTurn = { x: -486.9, y: -9.35, z: -19.29 }
const visitorTurn = { x: -477.76, z: -22.5 }
export function entranceTurn({ x, y, z }) {
  if (y > -10 && x > -488.22 && x < -485.58 && z < -20 && z > -51.28) return residenceTurn
  if (y < -11 && x > -483.45 && x < -472.07 && z > -21 && z < -14.6) return visitorTurn
  if (y < -2.3 && x > -77 && x < -70.6 && z > -71.5 && z < -67.3) return halpernTurn
}

// Short transverse connections below raised decks. The top level retains
// the ordinary walking grid. Keep a separate link for each usable opening.
export const underpasses = [
  // The dining entrance crosses the path connecting the two side walks.
  { start: -6.5, end: 6.5, xs: [-577.5, -577, -576.5], ceiling: -7.4 },
  { start: -8, end: -20, xs: [-281.5, -279.5, -277.5, -275.5], ceiling: -9 },
  { start: 8, end: 19.5, xs: [-281.5, -279.5, -277.5, -275.5], ceiling: -9 },
  { start: -12, end: -19.5, xs: [-104, -100, -96.5], ceiling: -4.1 },
  // Leave room for the front wheel beside the long bench at the south end.
  { start: 61, end: 67, xs: [-90.5, -89.5, -88.5, -87.5, -87, -85, -84], ceiling: -3 },
  { start: 12, end: 18.5, xs: [-119, -115.5, -111.5, -108, -104, -100, -96.5], ceiling: -4.1 },
  // Sidewalks through both Gaglardi Way tunnels pass below the Rotunda stairs.
  { start: -20.5, end: 19.5, xs: [-303.5, -295.5], ceiling: -11 },
  { start: -20.5, end: 19.5, xs: [-263, -255], ceiling: -11 },
]
export function bridgeCells(index) {
  const list = new Map()
  for (const { xs, start, end } of underpasses)
    for (const x of xs) {
      const a = index(x, start),
        b = index(x, end)
      list.set(a, b)
      list.set(b, a)
    }
  for (const { z, exits } of mallWalks) {
    if (exits.length !== 2) continue
    const a = index(exits[0], z),
      b = index(exits[1], z)
    list.set(a, b)
    list.set(b, a)
  }
  return list
}
export function inPassage(a) {
  if (!Number.isFinite(a.y)) return
  return underpasses.find(
    ({ start, end, ceiling, xs }) =>
      a.y < ceiling &&
      a.x > xs[0] - 2 &&
      a.x < xs.at(-1) + 2 &&
      a.z > Math.min(start, end) &&
      a.z < Math.max(start, end),
  )
}
export function clearance([x, z], [u, v]) {
  if (
    z === v &&
    x !== u &&
    mallWalks.some((w) => w.z === z && w.exits.includes(x) && w.exits.includes(u))
  )
    return balconyLevel
  if (x === u)
    for (const { start, end, ceiling, xs } of underpasses) {
      if (xs.includes(x) && ((z === start && v === end) || (z === end && v === start))) return ceiling
    }
  return Infinity
}
