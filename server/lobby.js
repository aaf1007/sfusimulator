import { DurableObject } from 'cloudflare:workers'
import { Directory } from './directory.js'
import { Feedback } from './feedback.js'
import { People } from './people.js'
import { failure, validToken, token, seatLifetime } from './rules.js'

const day = 86400000
const events = new Set([
  'load',
  'ready',
  'play',
  'public',
  'private',
  'webgl',
  'boot',
  'runtime',
  'reconnect',
  'fallback',
  'touch',
  'challenge',
  'complete',
])

export class Lobby extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.query = (sql, ...args) => ctx.storage.sql.exec(sql, ...args).toArray()
    this.rooms = new Directory(this.query, {
      maxPlayers: env.MAX_ONLINE_PLAYERS,
      maxRooms: env.MAX_ACTIVE_ROOMS,
    })
    this.feedback = new Feedback(this.query)
    this.people = new People(this.query)
    this.query(
      'CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY AUTOINCREMENT, created INTEGER, reporter TEXT, subject TEXT, reason TEXT, evidence TEXT)',
    )
    this.query(
      'CREATE TABLE IF NOT EXISTS metrics (day INTEGER,event TEXT,count INTEGER,PRIMARY KEY(day,event))',
    )
    // A cold start must not postpone an existing cleanup alarm. The
    // directory may be evicted between visits even on a busy day.
    ctx.blockConcurrencyWhile(async () => {
      this.nextSweep = (await ctx.storage.getAlarm()) ?? 0
    })
  }
  async alarm() {
    const now = Date.now()
    this.rooms.cleanup(now)
    this.people.cleanup(now)
    this.feedback.cleanup(now)
    this.query('DELETE FROM reports WHERE created<?', now - 14 * day)
    this.query('DELETE FROM metrics WHERE day<?', Math.floor(now / day) - 29)
    if (
      this.query(
        'SELECT 1 FROM sessions UNION ALL SELECT 1 FROM reports UNION ALL SELECT 1 FROM metrics UNION ALL SELECT 1 FROM feedback LIMIT 1',
      ).length
    ) {
      this.nextSweep = now + 3600000
      await this.ctx.storage.setAlarm(this.nextSweep)
    }
  }
  async api(path, body, secret, origin) {
    const now = Date.now()
    if (now >= this.nextSweep) {
      this.nextSweep = now + 3600000
      this.ctx.waitUntil(this.ctx.storage.setAlarm(this.nextSweep))
    }
    if (path === 'feedback') return this.feedback.submit(body, now)
    if (path === 'events') {
      if (!Array.isArray(body.events) || body.events.length > events.size)
        return failure('Invalid events.')
      for (const name of new Set(body.events)) {
        if (events.has(name))
          this.query(
            'INSERT INTO metrics VALUES (?,?,1) ON CONFLICT(day,event) DO UPDATE SET count=count+1',
            Math.floor(now / day),
            name,
          )
      }
      return { ok: true }
    }
    if (path === 'rooms') return this.rooms.browse(now)
    if (!['profile', 'begin', 'finish', 'logout', 'join', 'friend'].includes(path))
      return failure('Unknown route.', 404)
    let user = this.people.lookup(secret, now)
    let cookie
    // Refused visitors should leave no profile or session rows behind.
    if (!user && path === 'join') {
      const id = token()
      const grant = this.rooms.reserve({ id }, body, now)
      if (grant.error) return grant
      return { cookie: this.people.guest(now, id).cookie, ...grant }
    }
    if (!user) {
      if (!['profile', 'begin'].includes(path)) return failure('Session expired.', 401)
      const guest = this.people.guest(now)
      user = guest.user
      secret = cookie = guest.cookie
    }
    if (path === 'logout') {
      this.query('DELETE FROM sessions WHERE secret=?', secret)
      await this.disconnect(user.id)
      return { cookie: '', ok: true }
    }
    if (user.suspended > now) return failure('This profile is suspended. You can still play solo.', 403)
    if (path === 'profile') return { cookie, ...this.people.profile(user) }
    if (path === 'begin') {
      if (user.name) return failure('Sign out before switching profiles.')
      return { cookie, ...(await this.people.begin(secret, body, origin, now)) }
    }
    if (path === 'finish') return this.people.finish(secret, body.response, origin, now)
    if (path === 'friend') {
      const result = this.people.change(user, body.action, body.peer, now, body.room)
      if (!result.error && ['block', 'remove'].includes(body.action)) {
        const blocked = result.peers.filter((p) => p.kind === 'blocked').map((p) => p.id)
        // A shared board can still be on the other player's screen after
        // its author has left this campus.
        await this.forEachRoom(user.id, (room) => room.blocks(user.id, blocked), body.peer)
      }
      return result
    }
    const grant = this.rooms.reserve(user, body, now)
    return { cookie, ...grant }
  }
  claim(secret, lease) {
    const now = Date.now()
    const user = this.people.lookup(secret, now)
    if (!user || user.suspended > now || !validToken(lease)) return null
    const ticket = this.rooms.prepare(user.id, lease, now)
    if (!ticket) return null
    const { room } = ticket
    const campus = this.query(
      'SELECT number,private,expires FROM rooms WHERE id=? AND expires>?',
      room,
      now,
    )[0]
    if (!campus) return null
    return {
      id: user.id,
      name: user.name,
      expires: Math.min(user.expires, now + seatLifetime),
      sessionExpires: user.expires,
      room,
      lease: ticket.lease,
      private: !!campus.private,
      number: campus.number,
    }
  }
  confirmSeat(room, player, lease) {
    const now = Date.now()
    if (this.rooms.claim(player, lease, now) !== room) return null
    return this.people.seatBlocks(room, player, lease, now)
  }
  keep(room, leases) {
    const now = Date.now()
    return { leases: this.rooms.keep(room, leases, now), expires: now + seatLifetime }
  }
  release(room, id, lease) {
    this.rooms.release(room, id, lease)
  }
  report(reporter, subject, reason, evidence) {
    this.query(
      'INSERT INTO reports(created,reporter,subject,reason,evidence) VALUES(?,?,?,?,?)',
      Date.now(),
      reporter,
      subject,
      reason,
      evidence,
    )
  }
  blockedAuthors(viewer, ids) {
    return this.people.blockedAuthors(viewer, ids)
  }
  forEachRoom(id, fn, peer = id) {
    const seats = this.query(
      'SELECT DISTINCT room FROM seats WHERE player IN (?,?) AND claimed=1 AND expires>?',
      id,
      peer,
      Date.now(),
    )
    return Promise.all(seats.map(({ room }) => fn(this.env.CAMPUSES.getByName(room))))
  }
  disconnect(id) {
    const closing = this.forEachRoom(id, (room) => room.kick(id))
    this.rooms.revoke(id)
    return closing
  }
  async review(body) {
    if (body.action === 'feedback') return this.feedback.list(body.before)
    if (body.action === 'remove-feedback') return this.feedback.remove(body.id)
    if (body.action === 'capacity') return { rows: [this.rooms.capacityReport(Date.now())] }
    if (body.action === 'metrics')
      return { rows: this.query('SELECT * FROM metrics ORDER BY day DESC,event') }
    if (body.action === 'reports')
      return {
        rows: this.query(
          'SELECT r.*,p.name,p.suspended FROM reports r LEFT JOIN profiles p ON r.subject=p.id ORDER BY r.created DESC LIMIT 100',
        ),
      }
    if (!Number.isInteger(body.id)) return failure('Provide a report number.')
    if (body.action === 'board') {
      const evidence = this.query('SELECT evidence FROM reports WHERE id=?', body.id)[0]?.evidence
      const board = evidence && JSON.parse(evidence).board
      return board ? { board } : failure('This report has no saved board.', 404)
    }
    const row = this.query('SELECT subject FROM reports WHERE id=?', body.id)[0]
    if (!row) return failure('Report not found.', 404)
    if (body.action === 'dismiss') this.query('DELETE FROM reports WHERE id=?', body.id)
    else if (['suspend', 'restore'].includes(body.action)) {
      const suspend = body.action === 'suspend'
      this.query(
        'UPDATE profiles SET suspended=? WHERE id=?',
        suspend ? Date.now() + 7 * day : 0,
        row.subject,
      )
      if (suspend) await this.disconnect(row.subject)
    } else return failure('Unknown review action.')
    return { ok: true }
  }
}
