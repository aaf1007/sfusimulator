import { capacity, failure, token, validToken, privateLifetime } from './rules.js'

// These calls are synchronous on one SQLite-backed Durable Object. No await
// may split a room choice from its seat reservation.
export class Directory {
  constructor(query) {
    this.query = query
    query(
      'CREATE TABLE IF NOT EXISTS rooms (number INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT UNIQUE, private INTEGER, expires INTEGER)',
    )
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
      GROUP BY r.number ORDER BY r.number LIMIT 256`,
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
  reserve(player, request, now) {
    const { mode, room } = request
    const isPrivate = mode !== 'public'
    if (!['public', 'private', 'create'].includes(mode) || (room !== undefined && !validToken(room)))
      return failure('Choose a campus or paste a valid invite.')
    let campus
    if (mode === 'private' || (mode === 'public' && room)) {
      if (!room) return failure('Paste the room code or link.')
      campus = this.query(
        'SELECT * FROM rooms WHERE id=? AND private=? AND expires>?',
        room,
        +isPrivate,
        now,
      )[0]
      if (!campus) return failure('This campus has closed or the invite expired.', 404)
      const [{ count }] = this.query(
        'SELECT COUNT(*) AS count FROM seats WHERE room=? AND expires>? AND player<>?',
        room,
        now,
        player.id,
      )
      if (count >= capacity) return failure('Campus full. Try another campus or play solo.', 409)
    } else if (!isPrivate) {
      campus = this.query(
        `SELECT r.*, COUNT(s.player) AS count FROM rooms r
        LEFT JOIN seats s ON s.room=r.id AND s.expires>? AND s.player<>?
        WHERE r.private=0 AND r.expires>? GROUP BY r.number HAVING COUNT(s.player)<?
        ORDER BY count DESC,r.number LIMIT 1`,
        now,
        player.id,
        now,
        capacity,
      )[0]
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
    const deadline = now + 20000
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
    return { room: campus.id, number: campus.number, private: isPrivate, lease }
  }
  claim(player, lease, now) {
    return this.query(
      `UPDATE seats SET claimed=1,expires=?,lease=pending,pending=NULL,deadline=NULL
       WHERE player=? AND pending=? AND deadline>? RETURNING room`,
      now + 90000,
      player,
      lease,
      now,
    )[0]?.room
  }
  release(room, player, lease, now = Date.now()) {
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
  keep(room, leases, now) {
    if (!leases.length) return
    this.query(
      `UPDATE seats SET expires=? WHERE room=? AND lease IN (${leases.map(() => '?').join(',')})`,
      now + 90000,
      room,
      ...leases,
    )
    this.query('UPDATE rooms SET expires=? WHERE id=? AND private=0', now + 180000, room)
  }
  cleanup(now) {
    this.query('DELETE FROM seats WHERE expires<=?', now)
    this.query('DELETE FROM rooms WHERE expires<=?', now)
  }
}
