import { capacity, failure, token, validToken, privateLifetime, seatLifetime } from './rules.js'

// Bound the deployment to the number of rooms the browser can list. A
// typo must pause new admissions instead of silently removing a limit.
const listedRooms = 256
function parseLimit(value, maximum) {
  if (typeof value !== 'number' && typeof value !== 'string') return 0
  if (!/^(0|[1-9][0-9]*)$/.test(value)) return 0
  const limit = Number(value)
  return limit <= maximum ? limit : 0
}
function unavailable(message) {
  return { ...failure(message, 503), code: 'online_capacity' }
}

// These calls are synchronous on one SQLite-backed Durable Object. No await
// may split a room choice from its seat reservation.
export class Directory {
  constructor(query, { maxPlayers, maxRooms } = { maxPlayers: 128, maxRooms: 32 }) {
    this.maxPlayers = parseLimit(maxPlayers, listedRooms * capacity)
    this.maxRooms = parseLimit(maxRooms, listedRooms)
    this.query = query
    query(
      'CREATE TABLE IF NOT EXISTS rooms (number INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT UNIQUE, private INTEGER, expires INTEGER)',
    )
    query('CREATE INDEX IF NOT EXISTS public_rooms ON rooms(number) WHERE private=0')
    query(
      'CREATE TABLE IF NOT EXISTS seats (room TEXT, player TEXT, lease TEXT UNIQUE, expires INTEGER, claimed INTEGER, pending TEXT, deadline INTEGER, PRIMARY KEY (room,player))',
    )
    const fields = new Set(query('PRAGMA table_info(seats)').map((row) => row.name))
    if (!fields.has('pending')) query('ALTER TABLE seats ADD COLUMN pending TEXT')
    if (!fields.has('deadline')) query('ALTER TABLE seats ADD COLUMN deadline INTEGER')
    query('CREATE INDEX IF NOT EXISTS current_seats ON seats(expires)')
    query('CREATE INDEX IF NOT EXISTS player_seats ON seats(player)')
  }
  browse(now) {
    const rooms = this.query(
      `SELECT r.id, r.number, SUM(s.claimed) AS count, COUNT(*)-SUM(s.claimed) AS joining FROM rooms r
      JOIN seats s ON s.room=r.id WHERE r.private=0 AND s.expires>? AND r.expires>?
      GROUP BY r.number ORDER BY r.number LIMIT ${listedRooms}`,
      now,
      now,
    )
    const [{ total }] = this.query(
      `SELECT COUNT(*) AS total FROM seats s JOIN rooms r ON r.id=s.room
      WHERE s.claimed=1 AND s.expires>? AND r.private=0 AND r.expires>?`,
      now,
      now,
    )
    return { rooms, total, capacity }
  }
  get paused() {
    return !this.maxPlayers || !this.maxRooms
  }
  capacityReport(now) {
    const [{ players, joining, rooms }] = this.query(
      `SELECT COUNT(*) FILTER (WHERE claimed=1) AS players,
        COUNT(*) FILTER (WHERE claimed=0) AS joining, COUNT(DISTINCT room) AS rooms
        FROM seats WHERE expires>?`,
      now,
    )
    return {
      players,
      joining,
      rooms,
      maxPlayers: this.maxPlayers,
      maxRooms: this.maxRooms,
      paused: this.paused,
    }
  }
  occupancy(now) {
    // Count live sockets and pending handshakes once per change, never per
    // rejected join. Renewals only push expiry out. A release or the first
    // elapsed deadline forces a recount from the indexed set of live seats.
    if (!this.usage || this.usage.until <= now) {
      this.usage = this.query(
        `SELECT COUNT(*) AS seats, COUNT(DISTINCT room) AS rooms, MIN(expires) AS until
        FROM seats WHERE expires>?`,
        now,
      )[0]
    }
    return this.usage
  }
  reserve(player, request, now) {
    const { mode, room } = request
    const isPrivate = mode !== 'public'
    if (!['public', 'private', 'create'].includes(mode) || (room !== undefined && !validToken(room)))
      return failure('Choose a campus or paste a valid invite.')
    let campus,
      replacing = false
    if (mode === 'private' || (mode === 'public' && room)) {
      if (!room) return failure('Paste the room code or link.')
      campus = this.query(
        'SELECT * FROM rooms WHERE id=? AND private=? AND expires>?',
        room,
        +isPrivate,
        now,
      )[0]
      if (!campus) return failure('This campus has closed or the invite expired.', 404)
      const [{ count, held }] = this.query(
        'SELECT COUNT(*) AS count, MAX(player=?) AS held FROM seats WHERE room=? AND expires>?',
        player.id,
        room,
        now,
      )
      replacing = !!held
      campus.count = count
      if (!replacing && count >= capacity)
        return { ...failure('Campus full. Try another campus or play solo.', 409), code: 'room_full' }
    } else if (!isPrivate) {
      // A second tab or a repeated quick-join must reuse this player's
      // seat even when another public room is fuller.
      campus = this.query(
        `SELECT r.* FROM seats s JOIN rooms r ON r.id=s.room
        WHERE s.player=? AND s.expires>? AND r.private=0 AND r.expires>?
        ORDER BY s.claimed DESC, r.number LIMIT 1`,
        player.id,
        now,
        now,
      )[0]
      replacing = !!campus
    }
    if (!replacing) {
      if (this.paused) return unavailable('Online joins are paused. You can still explore solo.')
      const usage = this.occupancy(now)
      if (usage.seats >= this.maxPlayers)
        return unavailable('Online play is full. You can still explore solo.')
      if (!campus && !isPrivate) {
        campus = this.query(
          `SELECT r.*, COUNT(s.player) AS count FROM rooms r
          LEFT JOIN seats s ON s.room=r.id AND s.expires>?
          WHERE r.private=0 AND r.expires>?
          GROUP BY r.number HAVING COUNT(s.player)<? ORDER BY count DESC,r.number LIMIT 1`,
          now,
          now,
          capacity,
        )[0]
      }
      // Empty, unexpired invite links occupy no active room. Reopening
      // one uses the same room budget as starting a brand new party.
      if (!campus?.count && usage.rooms >= this.maxRooms)
        return unavailable('All campuses are in use. Try an open room or explore solo.')
    }
    if (!campus) {
      campus = this.query(
        'INSERT INTO rooms(id,private,expires) VALUES(?,?,?) RETURNING *',
        token(),
        +isPrivate,
        now + (isPrivate ? privateLifetime : 180000),
      )[0]
    }
    // Leave an existing player connected until the replacement actually
    // upgrades to a WebSocket. An abandoned join expires independently.
    const lease = token()
    const deadline = Math.min(now + 20000, campus.expires)
    this.query(
      `INSERT INTO seats(room,player,expires,claimed,pending,deadline) VALUES(?,?,?,0,?,?)
        ON CONFLICT(room,player) DO UPDATE SET
          pending=excluded.pending,deadline=excluded.deadline,
          expires=MAX(seats.expires,excluded.expires),
          claimed=CASE WHEN seats.expires>? THEN seats.claimed ELSE 0 END,
          lease=CASE WHEN seats.expires>? THEN seats.lease ELSE NULL END`,
      campus.id,
      player.id,
      deadline,
      lease,
      deadline,
      now,
      now,
    )
    if (!replacing) this.usage = null
    return { room: campus.id, number: campus.number, private: isPrivate, lease }
  }
  prepare(player, reservation, now) {
    // Exchange the single-use browser token for the room's ticket. Keep the
    // active lease renewable until the replacement reaches the room.
    return this.query(
      `UPDATE seats SET pending=?
       WHERE player=? AND pending=? AND deadline>?
       AND EXISTS (SELECT 1 FROM rooms WHERE id=seats.room AND expires>?)
       RETURNING room,pending AS lease`,
      token(),
      player,
      reservation,
      now,
      now,
    )[0]
  }
  claim(player, lease, now) {
    return this.query(
      `UPDATE seats SET claimed=1,expires=?,lease=pending,pending=NULL,deadline=NULL
       WHERE player=? AND pending=? AND deadline>?
       AND EXISTS (SELECT 1 FROM rooms WHERE id=seats.room AND expires>?) RETURNING room`,
      now + seatLifetime,
      player,
      lease,
      now,
      now,
    )[0]?.room
  }
  release(room, player, lease, now = Date.now()) {
    this.usage = null
    // A closing socket may race the new handshake. Preserve its pending
    // reservation, but stop counting it as a connected player.
    this.query(
      'UPDATE seats SET claimed=0,lease=NULL,expires=deadline WHERE room=? AND player=? AND lease=? AND deadline>?',
      room,
      player,
      lease,
      now,
    )
    this.query('DELETE FROM seats WHERE room=? AND player=? AND lease=?', room, player, lease)
  }
  revoke(player) {
    this.usage = null
    this.query('DELETE FROM seats WHERE player=?', player)
  }
  keep(room, leases, now) {
    if (!leases.length) return []
    const updated = this.query(
      `UPDATE seats SET expires=? WHERE room=? AND expires>? AND lease IN (${leases.map(() => '?').join(',')}) RETURNING lease`,
      now + seatLifetime,
      room,
      now,
      ...leases,
    )
    if (updated.length)
      this.query('UPDATE rooms SET expires=? WHERE id=? AND private=0', now + 180000, room)
    return updated.map((row) => row.lease)
  }
  cleanup(now) {
    this.query('DELETE FROM seats WHERE expires<=?', now)
    this.query('DELETE FROM rooms WHERE expires<=?', now)
  }
}
