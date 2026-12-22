// World-space bounds of the outdoor walking raster. The route planner,
// map baker and multiplayer arena all index the same half-metre samples.
export const walkingGrid = { x: -1200.5, z: -415.5, width: 4269, height: 2303, step: 0.5 }

// A diagonal can only pass a corner when both orthogonal paths are open.
// Each of the two neighbours must also allow the step into the far cell.
export function openCorner(from, first, second, firstEdge, secondEdge) {
  return (
    !!first &&
    !!second &&
    !(from & (firstEdge | secondEdge)) &&
    !(first & secondEdge) &&
    !(second & firstEdge)
  )
}
