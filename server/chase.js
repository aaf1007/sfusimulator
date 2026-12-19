import { openCorner, walkingGrid } from '../src/walking-grid.mjs'
import { gardenLimit } from '../src/party-protocol.mjs'
import rows from './arena.json' with { type: 'json' }
import { allow, nearby } from './rules.js'

const arena = rows.map((row) => atob(row))
const centre = (arena.length - 1) / 2
const cell = (n) => Math.round(n / walkingGrid.step) + centre
export function inGarden(p) {
  return (
    p &&
    !p.level &&
    !p.room &&
    !p.ride &&
    !p.mode &&
    Math.max(Math.abs(p.x), Math.abs(p.z)) <= gardenLimit
  )
}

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

export function challenge(chaser, runner, kind, now) {
  if (!['tag', 'hide'].includes(kind) || !runner || runner === chaser) return
  if (chaser.round || runner.round || runner.invite?.until > now)
    return chaser.notice('A player is already busy.')
  if (!inGarden(chaser.pose) || !inGarden(runner.pose) || !nearby(chaser.pose, runner.pose, 25))
    return chaser.notice('Meet on foot in the AQ garden, within 25 m.')
  if (!allow(chaser, 'invite', now, 12000))
    return chaser.notice('Wait before challenging another player.')
  runner.invite = { from: chaser, kind, until: now + 15000 }
  runner.send({ type: 'challenge', from: chaser.id, kind, name: chaser.name })
  chaser.notice('Challenge sent to ' + runner.name + '.')
}

export function answer(runner, accept, now) {
  const invite = runner.invite
  runner.invite = null
  if (!invite || invite.until < now) return runner.notice('That challenge expired.')
  const { from: chaser, kind } = invite
  if (!accept) return chaser.notice('Challenge declined.')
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
  const start = now + 3000,
    release = start + (kind === 'tag' ? 4000 : 15000),
    end = release + (kind === 'tag' ? 45000 : 60000)
  const round = { kind, chaser, runner, start, release, end }
  for (const player of [chaser, runner]) {
    player.round = round
    player.startPose = player.pose
    player.distanceCredit = 1.35
    player.invite = null
    const other = player === chaser ? runner : chaser
    player.send({
      type: 'round',
      kind,
      chasing: player === chaser,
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
  const round = player.round
  if (!round) return
  if (!inGarden(pose)) return finish(round, 'Left the garden or switched travel mode')
  const release = player === round.chaser ? round.release : round.start
  const origin = player.startPose
  if (now < release) {
    if (Math.hypot(origin.x - pose.x, origin.z - pose.z) > 0.45)
      return finish(round, 'Moved before the start')
    return
  }
  // Carry only a small amount of network jitter across packets. Awarding a
  // fresh allowance with every sample would let many small jumps pass.
  const elapsed = Math.max(0, now - Math.max(release, player.moved)) / 1000
  const previous = player.pose
  const distance = Math.hypot(previous.x - pose.x, previous.z - pose.z)
  const budget = player.distanceCredit + Math.min(elapsed, 1.25) * 8.3
  if (distance > budget || Math.abs(previous.y - pose.y) > 1.35 + elapsed * 9)
    return finish(round, 'Fast travel interrupted the round')
  player.distanceCredit = Math.min(1.35, budget - distance)
}

export function tickRound(round, now) {
  if (!round || now < round.release) return
  const { chaser, runner, kind, end } = round
  if (now - Math.min(chaser.moved, runner.moved) > 3500) return finish(round, 'Player lost connection')
  if (now >= end) return finish(round, 'Time’s up', runner)
  if (
    nearby(chaser.pose, runner.pose, kind === 'tag' ? 1.8 : 3.2) &&
    clearPath(chaser.pose, runner.pose)
  )
    finish(round, kind === 'tag' ? 'Tagged' : 'Found', chaser)
}
