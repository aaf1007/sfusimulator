// Motion is the first nine fields. A client always sends a whole pose so
// that the server can rate-limit packets independently and validate every
// field. On the return trip, the fixed fields can be reused until they change.
export function packPose(p) {
  return [
    p.x,
    p.y,
    p.z,
    p.a,
    p.look,
    p.stride,
    p.speed,
    p.tilt,
    p.air,
    p.level,
    p.room,
    p.mode,
    p.wear,
    p.wave,
    p.ride ?? 0,
    p.emote ?? 0,
  ]
}

export function unpackPose(fields, previous) {
  if (!Array.isArray(fields)) return null
  const [x, y, z, a, look, stride, speed, tilt, air, level, room, mode, wear, wave, ride, emote] = fields
  if (fields.length === 9 && previous) return { ...previous, x, y, z, a, look, stride, speed, tilt, air }
  if (fields.length !== 16) return null
  return { x, y, z, a, look, stride, speed, tilt, air, level, room, mode, wear, wave, ride, emote }
}

function sameDetails(a, b) {
  return (
    a.level === b.level &&
    a.room === b.room &&
    a.mode === b.mode &&
    a.wave === b.wave &&
    a.ride === b.ride &&
    a.emote === b.emote &&
    a.wear.length === b.wear.length &&
    a.wear.every((value, i) => value === b.wear[i])
  )
}
function sameMotion(a, b) {
  return (
    a.x === b.x &&
    a.y === b.y &&
    a.z === b.z &&
    a.a === b.a &&
    a.look === b.look &&
    a.stride === b.stride &&
    a.speed === b.speed &&
    a.tilt === b.tilt &&
    a.air === b.air
  )
}
export const samePose = (a, b) => !!a && sameMotion(a, b) && sameDetails(a, b)

// Called only after validation and the outfit rate limit on either host.
// Keep a single encoded copy per sender, shared by all recipients in a room.
export function recordPose(player, pose) {
  const changed = !player.pose || !sameDetails(player.pose, pose)
  if (!changed && sameMotion(player.pose, pose)) return false
  player.pose = pose
  player.revision++
  if (changed) player.details = player.revision
  player.fields = packPose(pose)
  player.motion = player.fields.slice(0, 9)
  return true
}

// One bit per visible slot. Removing a peer also forgets its baseline,
// so a rejoin, unblock or the end of a hiding period sends a whole pose.
export function writeFrame(sent, visible) {
  const frame = ['f', 0]
  let changed = false
  for (const p of visible) {
    const { slot, serial, revision, details } = p
    const last = sent.get(slot)
    frame[1] |= 1 << slot
    const known = last?.serial === serial
    if (known && last.revision === revision) continue
    const fields = known && last.details === details ? p.motion : p.fields
    frame.push([slot, serial, revision, fields])
    sent.set(slot, { serial, revision, details })
    changed = true
  }
  for (const slot of sent.keys()) {
    if (frame[1] & (1 << slot)) continue
    sent.delete(slot)
    changed = true
  }
  return changed ? frame : null
}

// Each WebSocket gets a fresh baseline. LAN replies use the same format
// with an acknowledgement because an HTTP response can be lost in transit.
export function readFrame(received, packet) {
  if (!Array.isArray(packet) || packet[0] !== 'f') return packet
  const mask = packet[1]
  if (!Number.isInteger(mask) || mask < 0 || mask > 255 || packet.length > 10)
    throw Error('Invalid player list')
  for (const slot of received.keys()) if (!(mask & (1 << slot))) received.delete(slot)
  for (let i = 2; i < packet.length; i++) {
    const [slot, serial, revision, fields] = packet[i]
    if (!Number.isInteger(slot) || slot < 0 || slot >= 8 || !(mask & (1 << slot)))
      throw Error('Invalid player slot')
    const before = received.get(slot)
    const pose = unpackPose(fields, before?.serial === serial ? before?.pose : null)
    if (!pose || !Number.isSafeInteger(serial) || !Number.isSafeInteger(revision))
      throw Error('Invalid movement update')
    received.set(slot, { slot, serial, revision, pose })
  }
  return { type: 'frame', peers: [...received.values()] }
}
