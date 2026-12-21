import {
  generateRegistrationOptions,
  generateAuthenticationOptions,
  verifyRegistrationResponse,
  verifyAuthenticationResponse,
} from '@simplewebauthn/server'
import { displayName, failure, sessionLifetime, token, validToken } from './rules.js'

export class People {
  constructor(query) {
    this.query = query
    query(
      'CREATE TABLE IF NOT EXISTS profiles (id TEXT PRIMARY KEY, name TEXT UNIQUE COLLATE NOCASE, credential TEXT UNIQUE, publicKey BLOB, counter INTEGER, suspended INTEGER DEFAULT 0, lastSeen INTEGER)',
    )
    query(
      'CREATE TABLE IF NOT EXISTS sessions (secret TEXT PRIMARY KEY, player TEXT, expires INTEGER, challenge TEXT, registerAs TEXT, deadline INTEGER)',
    )
    query('CREATE INDEX IF NOT EXISTS by_player ON sessions(player)')
    query('CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires)')
    query(
      'CREATE TABLE IF NOT EXISTS edges (owner TEXT, peer TEXT, kind TEXT, invitation TEXT, untilTime INTEGER, PRIMARY KEY (owner,peer))',
    )
    query('CREATE INDEX IF NOT EXISTS incoming ON edges(peer,kind)')
  }
  lookup(secret, now) {
    if (!validToken(secret)) return null
    return this.query(
      `SELECT p.id,p.name,p.suspended,s.expires FROM profiles p
      JOIN sessions s ON s.player=p.id WHERE s.secret=? AND s.expires>?`,
      secret,
      now,
    )[0]
  }
  guest(now, id = token()) {
    this.query('INSERT INTO profiles(id,lastSeen) VALUES(?,?)', id, now)
    return this.session(id, now)
  }
  session(player, now) {
    const cookie = token()
    this.query(
      'INSERT INTO sessions(secret,player,expires) VALUES(?,?,?)',
      cookie,
      player,
      now + sessionLifetime,
    )
    return { cookie, user: this.lookup(cookie, now) }
  }
  profile(user) {
    const peers = this.query(
      `SELECT p.id,p.name,e.kind,
      CASE WHEN other.kind='friend' AND other.untilTime>? AND e.kind='friend' THEN other.invitation END AS invite
      FROM edges e JOIN profiles p ON p.id=e.peer
      LEFT JOIN edges other ON other.owner=e.peer AND other.peer=e.owner WHERE e.owner=? ORDER BY p.name`,
      Date.now(),
      user.id,
    )
    return { id: user.id, name: user.name, peers }
  }
  seatBlocks(room, player, lease, now) {
    // Read after the room starts listening for changes. A claim can spend
    // time in transit, even after sign-out or a replacement reservation.
    const rows = this.query(
      `SELECT e.peer FROM seats s LEFT JOIN edges e ON e.owner=s.player AND e.kind='blocked'
       WHERE s.room=? AND s.player=? AND s.lease=? AND s.claimed=1 AND s.expires>?`,
      room,
      player,
      lease,
      now,
    )
    if (!rows.length) return null
    return rows.filter((row) => row.peer).map((row) => row.peer)
  }
  blockedAuthors(viewer, ids) {
    return this.query(
      "SELECT owner FROM edges WHERE kind='blocked' AND peer=? AND owner IN (SELECT value FROM json_each(?))",
      viewer,
      JSON.stringify(ids),
    ).map((row) => row.owner)
  }
  change(user, action, peer, now, room) {
    if (!validToken(peer) || peer === user.id) return failure('Unknown player.')
    const other = this.query('SELECT id,name FROM profiles WHERE id=?', peer)[0]
    if (!other) return failure('This player has left.', 404)
    const relation = (a, b) =>
      this.query('SELECT kind FROM edges WHERE owner=? AND peer=?', a, b)[0]?.kind
    const mine = relation(user.id, peer)
    const theirs = relation(peer, user.id)
    const set = (a, b, kind) =>
      this.query('INSERT OR REPLACE INTO edges(owner,peer,kind) VALUES(?,?,?)', a, b, kind)
    const remove = (a, b) => this.query('DELETE FROM edges WHERE owner=? AND peer=?', a, b)
    if (action === 'block' || action === 'remove') {
      if (
        action === 'block' &&
        mine !== 'blocked' &&
        this.query("SELECT COUNT(*) AS n FROM edges WHERE owner=? AND kind='blocked'", user.id)[0].n >=
          256
      )
        return failure('Block list full. Remove an old block first.')
      remove(user.id, peer)
      if (theirs !== 'blocked') remove(peer, user.id)
      if (action === 'block') set(user.id, peer, 'blocked')
      return this.profile(user)
    }
    if (!user.name || !other.name || mine === 'blocked' || theirs === 'blocked')
      return failure('Both players need a campus profile.', 403)
    if (action === 'add' && !mine && !theirs) {
      const shared = this.query(
        `SELECT 1 FROM seats a JOIN seats b ON a.room=b.room WHERE a.player=? AND b.player=?
        AND a.expires>? AND b.expires>? AND a.claimed AND b.claimed LIMIT 1`,
        user.id,
        peer,
        now,
        now,
      )[0]
      if (!shared) return failure('Meet on the same campus first.')
      if (
        this.query(
          "SELECT owner FROM edges WHERE owner IN (?,?) AND kind<>'blocked' GROUP BY owner HAVING COUNT(*)>=100",
          user.id,
          peer,
        ).length
      )
        return failure('Friend list full.')
      set(user.id, peer, 'sent')
      set(peer, user.id, 'request')
    } else if (action === 'accept' && mine === 'request' && theirs === 'sent') {
      set(user.id, peer, 'friend')
      set(peer, user.id, 'friend')
    } else if (action === 'invite' && mine === 'friend' && theirs === 'friend' && validToken(room)) {
      const seat = this.query(
        `SELECT r.expires FROM rooms r JOIN seats s ON s.room=r.id WHERE s.player=? AND s.room=? AND s.expires>? AND s.claimed AND r.private=1 AND r.expires>?`,
        user.id,
        room,
        now,
        now,
      )[0]
      if (!seat) return failure('Start a private party first.')
      this.query(
        'UPDATE edges SET invitation=?,untilTime=? WHERE owner=? AND peer=?',
        room,
        Math.min(seat.expires, now + 600000),
        user.id,
        peer,
      )
    } else return failure('Refresh your friends list.')
    return this.profile(user)
  }
  async begin(secret, request, origin, now) {
    const rpID = new URL(origin).hostname
    if (!['register', 'login'].includes(request.action)) return failure('Choose sign in or register.')
    const register = request.action === 'register'
    const name = register ? displayName(request.name) : null
    if (register && !name)
      return failure('Choose 2–15 letters, digits, underscores or dashes. Start with a letter.')
    if (name && this.query('SELECT id FROM profiles WHERE name=?', name).length)
      return failure('That name is taken.', 409)
    const options = register
      ? await generateRegistrationOptions({
          rpID,
          rpName: 'SFU Simulator',
          userName: name,
          authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
          attestationType: 'none',
        })
      : await generateAuthenticationOptions({ rpID, userVerification: 'required' })
    this.query(
      'UPDATE sessions SET challenge=?,registerAs=?,deadline=? WHERE secret=?',
      options.challenge,
      name,
      now + 120000,
      secret,
    )
    return { options }
  }
  async finish(secret, response, origin, now) {
    const ticket = this.query(
      `UPDATE sessions SET deadline=0 WHERE secret=? AND deadline>? RETURNING challenge,registerAs,player`,
      secret,
      now,
    )[0]
    if (!ticket || !response || typeof response.id !== 'string') return failure('Start sign-in again.')
    const args = {
      response,
      expectedOrigin: origin,
      expectedRPID: new URL(origin).hostname,
      expectedChallenge: ticket.challenge,
      requireUserVerification: true,
    }
    let id
    try {
      if (ticket.registerAs) {
        const result = await verifyRegistrationResponse(args)
        if (!result.verified) return failure('Could not verify your new passkey.')
        const key = result.registrationInfo.credential
        id = ticket.player
        if (
          !this.query(
            `UPDATE OR IGNORE profiles SET name=?,credential=?,publicKey=?,counter=?,lastSeen=?
          WHERE id=? AND credential IS NULL AND EXISTS (SELECT 1 FROM sessions WHERE secret=? AND player=?) RETURNING id`,
            ticket.registerAs,
            key.id,
            key.publicKey.slice().buffer,
            key.counter,
            now,
            id,
            secret,
            id,
          ).length
        )
          return failure('Profile changed. Try another name or sign in.', 409)
      } else {
        const saved = this.query('SELECT * FROM profiles WHERE credential=?', response.id)[0]
        if (!saved) return failure('This passkey is not linked to a campus profile.')
        const result = await verifyAuthenticationResponse({
          ...args,
          credential: {
            id: saved.credential,
            publicKey: new Uint8Array(saved.publicKey),
            counter: saved.counter,
          },
        })
        if (!result.verified) return failure('Could not verify your passkey.')
        if (saved.suspended > now)
          return failure('This profile is suspended. You can still play solo.', 403)
        id = saved.id
        if (
          !this.query(
            'UPDATE profiles SET counter=?,lastSeen=? WHERE id=? AND counter=? RETURNING id',
            result.authenticationInfo.newCounter,
            now,
            id,
            saved.counter,
          ).length
        )
          return failure('Please sign in again.')
      }
    } catch {
      return failure('Passkey verification failed.', 403)
    }
    if (!this.query('DELETE FROM sessions WHERE secret=? RETURNING player', secret).length)
      return failure('Session ended.', 403)
    const { cookie, user } = this.session(id, now)
    return { cookie, ...this.profile(user) }
  }
  cleanup(now) {
    this.query('DELETE FROM sessions WHERE expires<=?', now)
    this.query(
      'DELETE FROM profiles WHERE credential IS NULL AND lastSeen<=? AND suspended<=?',
      now - sessionLifetime,
      now,
    )
    this.query(
      'DELETE FROM edges WHERE NOT EXISTS (SELECT id FROM profiles WHERE id=owner) OR NOT EXISTS (SELECT id FROM profiles WHERE id=peer)',
    )
    this.query('UPDATE edges SET invitation=NULL,untilTime=NULL WHERE untilTime<=?', now)
  }
}
