const coordinate = (value) => Number(value.toFixed(4))

export function sharedMark(mark) {
  return { ...mark, points: mark.points.map(coordinate) }
}

function sameMark(a, b) {
  return (
    b &&
    a.colour === b.colour &&
    a.size === b.size &&
    a.text === b.text &&
    a.points.length === b.points.length &&
    a.points.every((value, i) => coordinate(value) === b.points[i])
  )
}

// The draft shares its initial marks with the editor's starting snapshot.
// A peer's copy has been through the wire, which rounds points and loses
// object identity. Only replay removals against an unchanged prefix.
export function boardPreview(base, draft, latest) {
  const added = draft.filter((mark) => !base.includes(mark))
  const removed = base.some((mark) => !draft.includes(mark))
  let keep = latest.strokes
  const reset = removed && !base.every((mark, i) => sameMark(mark, keep[i]))
  if (removed && !reset) keep = keep.filter((_, i) => i >= base.length || draft.includes(base[i]))
  return {
    strokes: [...keep, ...added],
    // A pen stroke automatically lifts the local screen. Let the player
    // review a peer's change of screen position before overriding it.
    raised: latest.raised,
    error: reset
      ? 'Board changed. Review the new drawing and redo any removals.'
      : 'Board changed. Review the update before sharing again.',
  }
}
