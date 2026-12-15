// Short transverse connections below raised decks. The top level retains
// the ordinary walking grid. Keep a separate link for each usable opening.
export const underpasses = [
  { start: -8, end: -20, xs: [-281.5, -279.5, -277.5, -275.5], ceiling: -9 },
  { start: 8, end: 19.5, xs: [-281.5, -279.5, -277.5, -275.5], ceiling: -9 },
  { start: -12, end: -19.5, xs: [-104, -100, -96.5], ceiling: -4.1 },
  { start: 61, end: 67, xs: [-90.5, -89.5, -88.5, -87.5, -86.5, -85, -84], ceiling: -3 },
  { start: 12, end: 18.5, xs: [-119, -115.5, -111.5, -108, -104, -100, -96.5], ceiling: -4.1 },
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
  if (x === u)
    for (const { start, end, ceiling, xs } of underpasses) {
      if (xs.includes(x) && ((z === start && v === end) || (z === end && v === start))) return ceiling
    }
  return Infinity
}
