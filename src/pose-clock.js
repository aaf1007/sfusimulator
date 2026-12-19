// Send less on a straight walk than during a turn, jump, or a chase.
// Every packet is a complete pose so a dropped update cannot desync a room.
// The Worker retires a silent connection after 24 s. Two idle intervals
// still leave time for a delayed browser callback before that deadline.
export const idleInterval = 8000
export function poseInterval(before, next, { competing = false, alone = false } = {}) {
  if (!before || competing || before.level !== next.level || before.room !== next.room) return 100
  // With no audience, keep only the session and board location current.
  // The roster event sends an immediate update when the first peer arrives.
  if (alone) return idleInterval
  if (
    before.wave !== next.wave ||
    before.mode !== next.mode ||
    before.ride !== next.ride ||
    before.speed < 0.08 !== next.speed < 0.08 ||
    Math.abs(before.air - next.air) > 0.18 ||
    Math.abs(before.a - next.a) > 0.21
  )
    return 100
  if (next.ride || next.mode === 1) return 170
  return 340
}
