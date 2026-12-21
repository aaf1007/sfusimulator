// The mall's ordinary paths pass underneath these walks. Only the
// south balcony has a second exit at the Freedom Square end.
export const balconyLevel = -2.688
// The four exposed parapet lines are about 4.95 m apart in each pair.
// Keep the walls, floor edges, map and location labels on the same axes.
export const galleryRail = 2.475
export const galleryWidth = 2 * (galleryRail + 0.15)
export const galleryStart = -129.994
export const galleryEnd = -89.021
export const galleryCentre = (side) => -0.553 + side * 15.82

export function onSquareGallery(x, z) {
  return x >= galleryStart && x <= galleryEnd && Math.abs(z - galleryCentre(z < 0 ? -1 : 1)) <= galleryWidth / 2
}

// Only the open sections have the full width. The narrower passages
// line up with the stair landings and the colonnade above the doors.
function mallSections(side) {
  const exposed = { centre: galleryCentre(side), width: galleryWidth, offset: galleryRail }
  const arcade = { centre: -0.311 + 14.81 * side, width: 4.1, offset: 1.94 }
  const sections = [
    { start: -247.5, end: -243.5, ...arcade },
    { start: -243.5, end: -221.52, ...exposed },
  ]
  if (side > 0) {
    sections.push(
      { start: -221.52, end: -135.5, ...arcade },
      { start: -135.5, end: galleryStart, ...exposed },
    )
  }
  return sections
}

// The southern stair joins the gallery above the eastbound TC corridor.
// Its last grid cell is the landing at z=13, before the two decks overlap.
const southBalcony = {
  side: 1,
  west: -251.8,
  sections: mallSections(1),
  z: 14.5,
  exits: [
    [-249.5, 13],
    [-128.5, 14.5],
  ],
  turn: [-249.5, 14.5],
  ceiling: balconyLevel,
}
export const mallWalks = [
  southBalcony,
  { side: -1, west: -247.5, sections: mallSections(-1), z: -15, exits: [[-249.5, -15]] },
]
// Only the east end of the blue gallery opens onto the main court.
// Its west end overlooks the theatre entrance on the red level.
export const theatreGallery = { z: -99.644, exits: [[-7.52, -102]] }
export function balconyAt({ x, y, z }) {
  if (y >= -3.77 && x >= -21.06 && x <= -6.49 && z >= -100.75 && z <= -98.47)
    return theatreGallery
  if (y == null || y < balconyLevel - 0.25) return
  for (const walk of mallWalks) {
    if (x < walk.west) continue
    const section = walk.sections.find(({ end }) => x <= end)
    if (section && Math.abs(z - section.centre) <= section.width / 2) return walk
  }
}

// The west portion of the stadium concourse occupies the roof of
// the locker rooms, inside the Lorne Davies footprint on the map.
export function stadiumRoof(x, z) {
  return x >= -467.64 && x <= -422.56 && z <= 72.402 && z >= (x < -456.92 ? 66.23 : 60.21)
}

// Leave a stacked walkway or entrance at the end that connects to
// the grid. Its other level can share the same map coordinates.
const saywellTurn = { x: 75.52, y: -2.851, z: -64.971 }
const halpernTurn = { x: -77.5, y: -6, z: -69.5 }
const residenceTurn = { x: -486.9, y: -9.35, z: -19.29 }
const visitorTurn = { x: -477.76, z: -22.5 }
export function entranceTurn({ x, y, z }) {
  if (y < -1 && x > 72.3 && x < 78.51 && z > -68.1 && z < -65.72) return saywellTurn
  if (y > -10 && x > -488.22 && x < -485.58 && z < -20 && z > -51.28) return residenceTurn
  if (y < -11 && x > -483.45 && x < -472.07 && z > -21 && z < -14.6) return visitorTurn
  if (y < -2.3 && x > -77 && x < -70.6 && z > -71.5 && z < -67.3) return halpernTurn
}

// Short transverse connections below raised decks. The top level retains
// the ordinary walking grid. Keep a separate link for each usable opening.
const eastTunnel = { start: -20.5, end: 19.5, xs: [-263, -255], ceiling: -11 }
export const underpasses = [
  // The dining entrance crosses the path connecting the two side walks.
  { start: -6.5, end: 6.5, xs: [-577.5, -577, -576.5], ceiling: -7.4 },
  { start: -8, end: -20, xs: [-281.5, -279.5, -277.5, -275.5], ceiling: -9 },
  { start: 8, end: 19.5, xs: [-281.5, -279.5, -277.5, -275.5], ceiling: -10.6 },
  // The two western openings stop short of the wall behind the north walk.
  { start: -12, end: -18.5, xs: [-127.5, -124], ceiling: -4.1 },
  { start: -12, end: -19.5, xs: [-120, -116, -112.5, -109, -104, -100, -96.5], ceiling: -4.1 },
  // The service drive continues below the elevated AQ–Saywell walk.
  { start: -68.5, end: -65.5, xs: [107, 109.5, 111.5, 114.5, 117.5, 119.5], ceiling: 0.4 },
  // Leave room for the front wheel beside the long bench at the south end.
  { start: 61, end: 67, xs: [-90.5, -89.5, -88.5, -87.5, -87, -85, -84], ceiling: -3 },
  {
    start: 12,
    end: 18.5,
    xs: [-127.5, -124, -119, -115.5, -111.5, -108, -104, -100, -96.5],
    ceiling: -4.1,
  },
  // Sidewalks through both Gaglardi Way tunnels pass below the Rotunda stairs.
  { start: -20.5, end: 19.5, xs: [-303.5, -295.5], ceiling: -11 },
  eastTunnel,
]
// The lower south corridor bends at the end of the parkade. The grid
// holds the arcade above it. Keep the corner in paths in both directions.
const southCorridor = {
  exits: [
    [-460, 19.5],
    [-404, 15.5],
  ],
  turn: [-458.5, 15.5],
  ceiling: -7.4,
}

export const parkadeBay = { west: -213.4, east: -188.16, north: 8.63, south: 18.32 }

// The east arm comes back to the ordinary grid in the open courtyard.
// At the lift shaft it sits between the bus island and the Rotunda.
const transportWalk = {
  exits: [[-382.5, 15.5]],
  turn: [-382.5, 15.5],
  ceiling: -7.4,
}
function corridorAt(x, z, y) {
  if (!Number.isFinite(y)) return
  if (
    y < southCorridor.ceiling &&
    x > -462.06 &&
    x < southCorridor.exits[1][0] &&
    z > 14.2 &&
    z < (x < -457.7 ? 18.45 : 17.9)
  )
    return southCorridor
  if (y < -10.6 || y >= transportWalk.ceiling) return
  if (
    (x > -381.1 && x < parkadeBay.west && z > 14.01 && z < 17.9) ||
    (x >= parkadeBay.west && x <= parkadeBay.east && z > parkadeBay.north && z < parkadeBay.south) ||
    (x > -266.14 && x < -262.9 && z > 10.1 && z <= 14.01)
  )
    return transportWalk
}
export function inSouthCorridor(x, z, y) {
  return !!corridorAt(x, z, y)
}

// At field level the G2 side flight and the stadium passage beside it
// meet below the lookout deck, round the foot of the stair stringer.
// The grid holds the deck there. Keep the lower turn in both directions.
const sideFlightFoot = {
  exits: [
    [-421.5, 76],
    [-420.5, 76],
  ],
  turn: [-421, 75.7],
  ceiling: -15.65,
}

const bends = [southCorridor, southBalcony, sideFlightFoot]
const same = (a, b) => a[0] === b[0] && a[1] === b[1]
export function passageTurn(a, b) {
  for (const {
    exits: [west, east],
    turn,
  } of bends) {
    if ((same(a, west) && same(b, east)) || (same(a, east) && same(b, west))) return turn
  }
}

export function bridgeCells(index) {
  const list = new Map()
  function link(a, b) {
    list.set(a, b)
    list.set(b, a)
  }
  for (const { xs, start, end } of underpasses)
    for (const x of xs) link(index(x, start), index(x, end))
  for (const {
    exits: [west, east],
  } of bends)
    link(index(...west), index(...east))
  return list
}
export function inPassage(a) {
  if (!Number.isFinite(a.y)) return
  const corridor = corridorAt(a.x, a.z, a.y)
  if (corridor) return corridor
  // At street level the sidewalk widens behind the yellow columns.
  if (a.y < -11 && a.x > -268.48 && a.x <= -265 && a.z > 10.21 && a.z < 18.34) return eastTunnel
  return underpasses.find(
    ({ start, end, ceiling, xs }) =>
      a.y < ceiling &&
      a.x > xs[0] - 2 &&
      a.x < xs.at(-1) + 2 &&
      a.z > Math.min(start, end) &&
      a.z < Math.max(start, end),
  )
}
export function clearance(a, b) {
  for (const { exits, turn, ceiling } of bends) {
    if (same(a, turn) && exits.some((exit) => same(exit, b))) return ceiling
    if (same(b, turn) && exits.some((exit) => same(exit, a))) return ceiling
  }
  const [x, z] = a,
    [u, v] = b
  if (x === u)
    for (const { start, end, ceiling, xs } of underpasses) {
      if (xs.includes(x) && ((z === start && v === end) || (z === end && v === start))) return ceiling
    }
  return Infinity
}
