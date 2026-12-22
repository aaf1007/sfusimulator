import { recordPose, unpackPose, writeFrame } from '../src/pose-stream.mjs'
import { cleanPose, names } from '../src/party-protocol.mjs'
import { allow, capacity, drawing, moderated, nearby, token } from './rules.js'
import {
  answer,
  cancelChallenge,
  challenge,
  checkMove,
  clearInvitation,
  expireInvitation,
  finish,
  tickRound,
} from './chase.js'

const boardKey = (p) => (p?.level && p.room ? p.level + '/' + p.room : null)
const canReadBoard = (viewer, board) =>
  !viewer.blocked.has(board.packet.id) && !board.blocked.has(viewer.id)
const publicPlayer = (p) => ({
  id: p.id,
  slot: p.slot,
  serial: p.serial,
  name: p.name,
  member: p.member,
})
const reasons = ['Harassment', 'Unsafe chat', 'Inappropriate board', 'Disruptive play', 'Other']

// Pose, outfit and board subscriptions start fresh on each socket.
// Social limits, including the short repeat window, belong to the player.
const reportWindow = 5 * 60 * 1000
const socialLimits = new Set(['invite', 'chat', 'throw', 'board', 'report'])

function expireLimits(next, now) {
  for (const [action, until] of next) if (until <= now) next.delete(action)
}

// Check the round clock for each packet. Acceptance, release and
// cancellation can all fall between movement broadcasts.
function hiddenRunner(viewer, now) {
  const { round } = viewer
  return round?.kind === 'hide' && round.chaser === viewer && now < round.release ? round.runner : null
}

// A throw includes its origin. Even a chat message tells the seeker
// that the hider is within earshot.
function canReceiveNearby(viewer, sender, now, range) {
  return (
    viewer.canSee(sender) && hiddenRunner(viewer, now) !== sender && nearby(viewer.pose, sender.pose, range)
  )
}

export class Walk {
  constructor({ release, report }) {
    this.release = release
    this.report = report
    this.players = new Map()
    this.cooldowns = new Map()
    this.boards = new Map()
    this.serial = 0
    this.dirty = false
  }
  join(grant, send, close, now) {
    const old = this.players.get(grant.id)
    if (old) this.leave(old, 'Rejoined on another connection', 4001, { replacing: true })
    if (this.players.size >= capacity) return null
    const slots = new Set(Array.from(this.players.values(), (p) => p.slot))
    const slot = names.findIndex((_, i) => !slots.has(i))
    const p = {
      id: grant.id,
      slot,
      serial: ++this.serial,
      lease: grant.lease,
      name: grant.name || names[slot],
      member: !!grant.name,
      blocked: new Set(grant.blocked),
      expires: grant.expires,
      pose: null,
      revision: 0,
      sent: null,
      delivered: now,
      moved: now,
      last: now,
      next: this.cooldowns.get(grant.id) ?? new Map(),
      // Carry only report evidence across a live connection swap. Never replay chat.
      messages: old ? old.messages.filter((q) => now - q.at < reportWindow) : [],
      count: 0,
      window: now,
      send,
      close,
      notice: (text) => send({ type: 'notice', text }),
      canSee: (other) => !!other && !p.blocked.has(other.id) && !other.blocked.has(p.id),
    }
    this.cooldowns.delete(p.id)
    this.players.set(p.id, p)
    p.send({
      type: 'welcome',
      compact: true,
      ...publicPlayer(p),
      number: grant.number,
      private: grant.private,
      capacity,
    })
    this.updateDrawings(p.id, p.blocked)
    this.roster()
    return p
  }
  leave(p, reason, code = 1000, { replacing = false } = {}) {
    if (!p || this.players.get(p.id) !== p) return
    this.players.delete(p.id)
    // A replacement is one continuous visit even with no other players.
    if (this.players.size || replacing) {
      const next = new Map()
      for (const [action, until] of p.next) {
        if (until > p.last && (socialLimits.has(action) || action.startsWith('repeat:')))
          next.set(action, until)
      }
      if (next.size) this.cooldowns.set(p.id, next)
    } else {
      this.cooldowns.clear()
      this.boards.clear()
    }
    finish(p.round, 'Player left')
    if (p.invite) {
      const { chaser, runner } = p.invite
      const other = p === chaser ? runner : chaser
      clearInvitation(p.invite)
      other.notice('Challenge ended. The other player left.')
    }
    p.close(code, reason)
    this.release(p)
    this.roster()
  }
  roster() {
    const players = [...this.players.values()]
    for (const p of players)
      p.send({
        type: 'roster',
        count: players.length,
        players: players.filter((q) => q !== p && p.canSee(q)).map(publicPlayer),
      })
    this.dirty = true
  }
  updateDrawings(id, blocked) {
    for (const [key, board] of this.boards) {
      if (board.packet.id !== id) continue
      const previous = board.blocked
      board.blocked = blocked
      for (const viewer of this.players.values()) {
        if (viewer.watching === key && previous.has(viewer.id) !== blocked.has(viewer.id))
          this.snapshot(viewer, key)
      }
    }
  }
  async checkDrawings(viewer, blockedBy) {
    // Both players may have been away when a block changed. Check only
    // artists whose drawings outlived their seat, before opening the socket.
    const artists = new Map()
    for (const { packet, blocked } of this.boards.values()) {
      if (!this.players.has(packet.id)) artists.set(packet.id, blocked)
    }
    if (!artists.size) return
    const ids = [...artists.keys()]
    const hidden = new Set(await blockedBy(ids))
    if (this.players.get(viewer.id) !== viewer) return
    // A concurrent block update or rejoin replaces the set. A late answer
    // can only write to the old set in that case.
    for (const [id, blocked] of artists) {
      if (hidden.has(id)) blocked.add(viewer.id)
      else blocked.delete(viewer.id)
    }
  }
  blocks(id, ids) {
    const blocked = new Set(ids)
    this.updateDrawings(id, blocked)
    const p = this.players.get(id)
    if (!p) return
    const board = this.boards.get(p.watching)
    const changed = board && p.blocked.has(board.packet.id) !== blocked.has(board.packet.id)
    p.blocked = blocked
    if (changed) this.snapshot(p, p.watching)
    if (p.round && (!p.canSee(p.round.runner) || !p.canSee(p.round.chaser)))
      finish(p.round, 'Round ended')
    if (p.invite && !p.invite.chaser.canSee(p.invite.runner)) clearInvitation(p.invite)
    this.roster()
  }
  receive(p, raw, now) {
    if (!p || this.players.get(p.id) !== p) return
    if (typeof raw !== 'string' || raw.length > 48000) return this.leave(p, 'Invalid packet', 1009)
    if (now - p.window >= 1000) {
      p.window = now
      p.count = 0
    }
    if (++p.count > 35) return this.leave(p, 'Slow down', 1008)
    let m
    try {
      m = JSON.parse(raw)
    } catch {
      return
    }
    if (!m || typeof m !== 'object' || (m.type !== 'board' && raw.length > 1500)) return
    p.last = now
    const compact = Array.isArray(m) && m.length === 2 && m[0] === 'p'
    const hold = m.type === 'hold'
    if (compact || m.type === 'pose' || hold) {
      // WebSockets deliver the final walking samples before the hold.
      // Ignore them until the one matching confirmation, which can arrive
      // immediately after an ordinary pose and must not be rate-limited.
      if (p.round && !p.startPose) {
        if (!hold || m.invitation !== p.round.invitation) return
      } else if (hold || !allow(p, 'pose', now, 45)) return
      const v = cleanPose(compact ? unpackPose(m[1]) : m.pose)
      if (!v) return
      if (compact && !p.sent) {
        p.sent = new Map()
        this.dirty = true
      }
      if (p.pose && p.pose.wear.join() !== v.wear.join() && !allow(p, 'dress', now, 600))
        v.wear = p.pose.wear
      checkMove(p, v, now)
      p.moved = now
      if (p.watching !== boardKey(v)) p.watching = null
      if (recordPose(p, v) || !p.sent) this.dirty = true
      return
    }
    if (m.type === 'leave') return this.leave(p, 'Left campus')
    if (m.type === 'ping') {
      p.delivered = now
      return p.send({ type: 'pong' })
    }
    if (!p.pose) return
    const target = this.players.get(m.peer)
    switch (m.type) {
      case 'challenge':
        if (p.canSee(target)) challenge(p, target, m, now)
        else p.notice('Challenge unavailable.')
        break
      case 'answer':
        answer(p, m, now)
        break
      case 'cancel':
        cancelChallenge(p, m.invitation, now)
        break
      case 'chat':
        this.chat(p, m, now)
        break
      case 'watch':
      case 'board':
        this.board(p, m, now)
        break
      case 'throw':
        this.projectile(p, m, now)
        break
      case 'report': {
        if (!target || target === p || !reasons.includes(m.reason)) return
        if (!allow(p, 'report', now, 15000)) return p.notice('Please wait before reporting again.')
        const evidence = p.messages.filter((q) => q.id === target.id && now - q.at < reportWindow).slice(-4)
        const board = this.boards.get(p.watching)?.packet
        const record = { messages: evidence }
        if (m.reason === 'Inappropriate board' && board?.id === target.id && p.canSee(target))
          record.board = { key: board.key, at: board.at, strokes: board.strokes, aspect: board.aspect }
        Promise.resolve(this.report(p.id, target.id, m.reason, JSON.stringify(record))).then(
          () => p.notice('Report sent for review.'),
          () => p.notice('Report could not be saved. Block this player and try again.'),
        )
        break
      }
    }
  }
  chat(p, m, now) {
    if (!p.member) return p.notice('Sign in to send messages.')
    if (!allow(p, 'chat', now, 1200)) return p.notice('Give everyone a moment to reply.')
    const text = moderated(m.text)
    if (!text)
      return p.notice('Message not sent. Keep it friendly and leave out links and contact details.')
    // Incoming chat can fill the report buffer in less than ten seconds.
    if (!allow(p, 'repeat:' + text.toLowerCase(), now, 10000))
      return p.notice('Please avoid repeating the same message.')
    const packet = { type: 'chat', id: p.id, name: p.name, text, at: now }
    for (const q of this.players.values()) {
      if (!canReceiveNearby(q, p, now, 18)) continue
      if (q !== p) {
        q.messages.push(packet)
        if (q.messages.length > 24) q.messages.shift()
      }
      q.send(packet)
    }
  }
  snapshot(viewer, key) {
    // Keep the author's block list separate from the public drawing. It
    // applies even after they leave or another viewer opens this board.
    const board = this.boards.get(key)
    if (!board) return viewer.send({ type: 'board', key, revision: null, strokes: [] })
    if (!canReadBoard(viewer, board))
      return viewer.send({ type: 'board', key, revision: null, unavailable: true, strokes: [] })
    viewer.send(board.packet)
  }
  removeBoard(key) {
    this.boards.delete(key)
    for (const viewer of this.players.values()) if (viewer.watching === key) this.snapshot(viewer, key)
  }
  board(p, m, now) {
    const key = boardKey(p.pose)
    if (m.type === 'watch') {
      if (!key || m.key !== key || !allow(p, 'watch', now, 250)) return
      p.watching = m.on ? key : null
      if (m.on) this.snapshot(p, key)
      return
    }
    // The request number only belongs to the editing socket. Keep it out
    // of the shared snapshot and continue sending notices to older clients.
    const reply = (error) => {
      if (Number.isSafeInteger(m.request)) p.send({ type: 'boardResult', request: m.request, error })
      else if (error) p.notice(error)
    }
    if (!key || m.key !== key || !p.member || p.watching !== key)
      return reply('Sign in and join the classroom board first.')
    if (!allow(p, 'board', now, 1000)) return reply('Wait a moment before sharing again.')
    const previous = this.boards.get(key)
    if (previous && !canReadBoard(p, previous)) return this.snapshot(p, key)
    if ((previous?.packet.revision ?? null) !== m.revision) {
      this.snapshot(p, key)
      return reply('Board changed. Reopen it before sharing.')
    }
    const strokes = drawing(m.strokes)
    if (!strokes) return reply('Board not shared. Try fewer lines and keep text appropriate.')
    const packet = {
      type: 'board',
      id: p.id,
      name: p.name,
      key,
      at: now,
      revision: token(),
      strokes,
      raised: !!m.raised,
      aspect: Number.isFinite(m.aspect) && m.aspect >= 1 && m.aspect <= 8 ? m.aspect : 2.5,
    }
    this.boards.delete(key)
    this.boards.set(key, { packet, blocked: p.blocked })
    if (this.boards.size > 32) this.removeBoard(this.boards.keys().next().value)
    for (const q of this.players.values())
      if (q.watching === key && boardKey(q.pose) === key) this.snapshot(q, key)
    reply()
  }
  projectile(p, m, now) {
    if (!['snow', 'ball'].includes(m.kind) || !allow(p, 'throw', now, 550)) return
    if (
      !Array.isArray(m.velocity) ||
      m.velocity.length !== 3 ||
      !m.velocity.every(Number.isFinite) ||
      Math.hypot(...m.velocity) > 27
    )
      return
    for (const q of this.players.values()) {
      if (q !== p && canReceiveNearby(q, p, now, 45))
        q.send({
          type: 'throw',
          kind: m.kind,
          id: p.id,
          velocity: m.velocity,
          origin: [p.pose.x, p.pose.y + 1.55, p.pose.z],
        })
    }
  }
  tick(now) {
    for (const [id, next] of this.cooldowns) {
      expireLimits(next, now)
      if (!next.size) this.cooldowns.delete(id)
    }
    // Expire both sides before awarding any catches, regardless of join order.
    for (const p of this.players.values()) {
      expireLimits(p.next, now)
      if (now > p.expires || now - p.last > 24000) this.leave(p, 'Session timed out', 4002)
    }
    for (const p of this.players.values()) {
      if (p.invite) expireInvitation(p, now)
      if (p.round?.chaser === p) tickRound(p.round, now)
      // Visibility may change at the release time even if nobody moves.
      const hidden = hiddenRunner(p, now)
      if (hidden !== p.hidden) {
        p.hidden = hidden
        this.dirty = true
      }
      // A moving player with stationary neighbours still needs confirmation
      // that their connection is alive, without echoing their own movement.
      if (p.sent && now - p.delivered >= 9000) {
        p.send({ type: 'pong' })
        p.delivered = now
      }
    }
    for (const [key, board] of this.boards) if (now - board.packet.at > 900000) this.removeBoard(key)
    if (!this.dirty) return
    this.dirty = false
    const active = [...this.players.values()].filter((p) => p.pose)
    // Wait for a player's first validated pose to select the wire format.
    // Otherwise a slow join can see a legacy frame before its first delta.
    for (const p of active) {
      // Never transmit a hider's coordinates to the seeker during the head start.
      const visible = active.filter((q) => q !== p && q !== p.hidden && p.canSee(q))
      if (p.sent) {
        const packet = writeFrame(p.sent, visible)
        if (packet) {
          p.send(packet)
          p.delivered = now
        }
      } else {
        // Previously loaded tabs can continue using full snapshots.
        const peers = visible.map(({ slot, serial, revision, pose }) => ({
          slot,
          serial,
          revision,
          pose,
        }))
        p.send({ type: 'frame', peers })
      }
    }
  }
}
