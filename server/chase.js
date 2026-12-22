import { openCorner, walkingGrid } from '../src/walking-grid.mjs'
import { idleInterval } from '../src/pose-clock.js'
import { inGarden } from '../src/party-protocol.mjs'
import rows from './arena.json' with { type: 'json' }
import { allow, nearby, token } from './rules.js'

const arena = rows.map((row) => atob(row))
const centre = (arena.length - 1) / 2
const cell = (n) => Math.round(n / walkingGrid.step) + centre

// Walk the same half-metre cells and blocked edges used by the offline route
// planner. A tag may not cross a hedge, the pond wall or a change of floor.
export function clearPath(a, b) {
  if (!inGarden(a) || !inGarden(b) || Math.abs(a.y - b.y) > 1.1) return false
  const steps = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) * 10) + 1
  let x = cell(a.x),
    z = cell(a.z)
  for (let i = 1; i <= steps; i++) {
    const nextX = cell(a.x + ((b.x - a.x) * i) / steps),
      nextZ = cell(a.z + ((b.z - a.z) * i) / steps)
    const flags = arena[z]?.charCodeAt(x)
    const edgeX = nextX > x ? 16 : nextX < x ? 64 : 0
    const edgeZ = nextZ > z ? 32 : nextZ < z ? 128 : 0
    if (!flags || flags & (edgeX | edgeZ)) return false
    if (
      edgeX &&
      edgeZ &&
      !openCorner(flags, arena[z].charCodeAt(nextX), arena[nextZ].charCodeAt(x), edgeX, edgeZ)
    )
      return false
    x = nextX
    z = nextZ
  }
  return !!arena[z]?.charCodeAt(x)
}

// A pending match belongs to both players. Neither can issue or receive
// another challenge until they have dealt with this one.
export function clearInvitation(invite) {
  if (!invite) return
  for (const player of [invite.chaser, invite.runner]) {
    player.invite = null
    player.send({ type: 'challengeEnded', invitation: invite.id })
  }
}

export function expireInvitation(player, now) {
  const invite = player.invite
  if (!invite || now < invite.until) return
  clearInvitation(invite)
  invite.chaser.notice('Challenge expired.')
}

export function cancelChallenge(player, invitation, now) {
  if (player.round) {
    // A withdrawal can race acceptance, but a delayed button press
    // must never end a later round, even against the same opponent.
    if (invitation === undefined) return player.notice('Reload the game to end this round.')
    if (invitation === player.round.invitation) finish(player.round, 'Round cancelled')
    return
  }
  expireInvitation(player, now)
  const invite = player.invite
  if (invite?.chaser !== player || invite.id !== invitation) return
  clearInvitation(invite)
  invite.runner.notice('Challenge withdrawn.')
}

// Free roam sends idle positions every eight seconds. Once a round
// begins, even a player held at the start sends one every 800 ms.
const positionTimeout = 3500
const positionsExpired = (chaser, runner, now) =>
  now - Math.min(chaser.moved, runner.moved) > idleInterval + positionTimeout
const stalePositionNotice = 'Player position out of date. Try again in a moment.'

export function challenge(chaser, runner, { kind, syncStart }, now) {
  if (!['tag', 'hide'].includes(kind) || !runner || runner === chaser) return
  expireInvitation(chaser, now)
  expireInvitation(runner, now)
  if (chaser.round || runner.round || chaser.invite || runner.invite)
    return chaser.notice('A player is already busy.')
  if (!inGarden(chaser.pose) || !inGarden(runner.pose) || !nearby(chaser.pose, runner.pose, 25))
    return chaser.notice('Meet on foot in the AQ garden, within 25 m.')
  if (positionsExpired(chaser, runner, now)) return chaser.notice(stalePositionNotice)
  if (!allow(chaser, 'invite', now, 12000))
    return chaser.notice('Wait before challenging another player.')
  const id = token()
  const invite = { id, chaser, runner, kind, syncStart: syncStart === true, until: now + 15000 }
  chaser.invite = runner.invite = invite
  runner.send({ type: 'challenge', invitation: id, from: chaser.id, kind, name: chaser.name })
  chaser.send({ type: 'challengeSent', invitation: id, peer: runner.id, kind, name: runner.name })
  chaser.notice('Challenge sent to ' + runner.name + '.')
}

export function answer(runner, { accept, invitation, syncStart }, now) {
  // An identical retry during the countdown already has its answer.
  if (accept === true && runner.round?.runner === runner && runner.round.invitation === invitation) return
  expireInvitation(runner, now)
  const invite = runner.invite
  // Even the same pair can have a new invitation by the time a reply
  // arrives. An older client cannot identify which offer it displayed.
  if (invite?.runner !== runner) return runner.notice('That challenge expired.')
  if (invitation === undefined) return runner.notice('Reload the game to answer this challenge.')
  if (invite.id !== invitation) return runner.notice('That challenge expired.')
  const { chaser, kind } = invite
  clearInvitation(invite)
  if (accept !== true) return chaser.notice('Challenge declined.')
  if (
    !inGarden(chaser.pose) ||
    !inGarden(runner.pose) ||
    !nearby(chaser.pose, runner.pose, 25) ||
    chaser.round ||
    runner.round ||
    !chaser.canSee(runner)
  ) {
    chaser.notice('Challenge unavailable.')
    return runner.notice('Meet again on foot in the AQ garden.')
  }
  if (positionsExpired(chaser, runner, now)) {
    chaser.notice(stalePositionNotice)
    return runner.notice(stalePositionNotice)
  }
  const start = now + 3000,
    release = start + (kind === 'tag' ? 4000 : 15000),
    end = release + (kind === 'tag' ? 45000 : 60000)
  const round = { kind, chaser, runner, accepted: now, start, release, end, invitation: invite.id }
  for (const player of [chaser, runner]) {
    // Older players cannot confirm where they stopped. Keep the last
    // server position as their starting line, independently for each peer.
    const confirm = player === chaser ? invite.syncStart : syncStart === true
    player.round = round
    player.startPose = confirm ? null : player.pose
    player.distanceCredit = 1.35
    const other = player === chaser ? runner : chaser
    player.send({
      type: 'round',
      invitation: invite.id,
      kind,
      chasing: player === chaser,
      syncStart: confirm,
      peer: other.id,
      name: other.name,
      now,
      start,
      release,
      end,
    })
  }
}

export function finish(round, reason, winner = null) {
  if (!round) return
  for (const player of [round.chaser, round.runner]) {
    player.round = null
    player.startPose = null
    player.send({ type: 'result', reason, winner: winner?.id || null, name: winner?.name || null })
  }
}

export function checkMove(player, pose, now) {
  // An invitation is valid only while both players remain on foot in
  // the garden. Free both slots even if a client misses its withdrawal.
  const invite = player.invite
  if (invite && !inGarden(pose)) {
    clearInvitation(invite)
    const other = player === invite.chaser ? invite.runner : invite.chaser
    other.notice(player.name + ' left the garden or switched travel mode.')
    return
  }
  const round = player.round
  if (!round) return
  if (!inGarden(pose)) return finish(round, 'Left the garden or switched travel mode')
  const release = player === round.chaser ? round.release : round.start
  const origin = player.startPose
  if (origin && now < release) {
    if (Math.hypot(origin.x - pose.x, origin.z - pose.z) > 0.45)
      return finish(round, 'Moved before the start')
    return
  }
  if (!origin && now >= round.start) return finish(round, 'Player lost connection')
  // Carry only a small amount of network jitter across packets. Awarding a
  // fresh allowance with every sample would let many small jumps pass.
  // Check the final walking segment before fixing the starting position.
  // Once play begins, time spent frozen cannot pay for extra movement.
  const from = origin ? Math.max(release, player.moved) : player.moved
  const elapsed = Math.max(0, now - from) / 1000
  const previous = player.pose
  const distance = Math.hypot(previous.x - pose.x, previous.z - pose.z)
  const budget = player.distanceCredit + Math.min(elapsed, 1.25) * 8.3
  if (distance > budget || Math.abs(previous.y - pose.y) > 1.35 + elapsed * 9)
    return finish(round, 'Fast travel interrupted the round')
  if (!origin) player.startPose = pose
  else player.distanceCredit = Math.min(1.35, budget - distance)
}

export function tickRound(round, now) {
  if (!round) return
  const { chaser, runner, kind, end } = round
  // Give both clients a full interval to switch from idle to play.
  const last = Math.max(round.accepted, Math.min(chaser.moved, runner.moved))
  if (now - last > positionTimeout) return finish(round, 'Player lost connection')
  if (now >= round.start && (!chaser.startPose || !runner.startPose))
    return finish(round, 'Player lost connection')
  if (now < round.release) return
  if (now >= end) return finish(round, 'Time’s up', runner)
  if (
    nearby(chaser.pose, runner.pose, kind === 'tag' ? 1.8 : 3.2) &&
    clearPath(chaser.pose, runner.pose)
  )
    finish(round, kind === 'tag' ? 'Tagged' : 'Found', chaser)
}
