import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { People } from '../server/people.js'
import { Directory } from '../server/directory.js'
import { seatLifetime, sessionLifetime } from '../server/rules.js'

function profiles() {
  const db = new DatabaseSync(':memory:')
  const query = (sql, ...args) => db.prepare(sql).all(...args)
  const people = new People(query)
  const directory = new Directory(query)
  const now = Date.now()
  function player(name) {
    const { user, cookie } = people.guest(now)
    if (name) query('UPDATE profiles SET name=?,credential=? WHERE id=?', name, name, user.id)
    return { ...people.lookup(cookie, now), cookie }
  }
  const a = player('Aster'),
    b = player('Blossom'),
    c = player()
  function seat(user, request) {
    const grant = directory.reserve(user, request, now)
    assert.equal(directory.claim(user.id, grant.lease, now), grant.room)
    return grant.room
  }
  return { people, directory, query, now, a, b, c, seat }
}

test('Only a live seat can read its owner’s current blocks during a socket handoff', () => {
  const { a, b, now, people, directory } = profiles()
  const { room, lease } = directory.reserve(a, { mode: 'public' }, now)
  const blocks = () => people.seatBlocks(room, a.id, lease, now)
  assert.equal(blocks(), null)
  directory.claim(a.id, lease, now)
  assert.deepEqual(blocks(), [])
  people.change(a, 'block', b.id, now)
  assert.deepEqual(blocks(), [b.id])
  assert.equal(people.seatBlocks(room, b.id, lease, now), null)
  assert.equal(people.seatBlocks(room, a.id, lease, now + seatLifetime), null)
  people.change(a, 'remove', b.id, now)
  assert.deepEqual(blocks(), [])
  const replacement = directory.reserve(a, { mode: 'public', room }, now)
  directory.claim(a.id, replacement.lease, now)
  assert.equal(blocks(), null)
  assert.deepEqual(people.seatBlocks(room, a.id, replacement.lease, now), [])
})

test('Signing out revokes the live seat and any pending replacement', () => {
  const { a, now, directory, people } = profiles()
  const { room, lease } = directory.reserve(a, { mode: 'public' }, now)
  directory.claim(a.id, lease, now)
  const next = directory.reserve(a, { mode: 'public', room }, now)
  directory.revoke(a.id)
  assert.equal(people.seatBlocks(room, a.id, lease, now), null)
  assert.equal(directory.claim(a.id, next.lease, now), undefined)
  assert.equal(directory.browse(now).total, 0)
})

test('Only profiles that meet on a campus can become friends', () => {
  const { people, a, b, c, seat, now } = profiles()
  const room = seat(a, { mode: 'create' })
  seat(b, { mode: 'public' })
  seat(c, { mode: 'private', room })
  assert.ok(people.change(a, 'add', b.id, now).error)
  assert.ok(people.change(a, 'add', c.id, now).error)
  seat(b, { mode: 'private', room })
  assert.equal(people.change(a, 'add', b.id, now).peers[0].kind, 'sent')
  assert.ok(people.change(a, 'accept', b.id, now).error)
  assert.ok(people.change(a, 'invite', b.id, now, room).error)
  assert.equal(people.change(b, 'accept', a.id, now).peers[0].kind, 'friend')
  assert.equal(people.profile(a).peers[0].kind, 'friend')
})

test('Friend invites are private, expire after ten minutes and disappear on block', () => {
  const { people, a, b, c, seat, now, query } = profiles()
  const room = seat(a, { mode: 'create' })
  const pub = seat(b, { mode: 'public' })
  seat(b, { mode: 'private', room })
  people.change(a, 'add', b.id, now)
  people.change(b, 'accept', a.id, now)
  assert.ok(people.change(b, 'invite', a.id, now, pub).error)
  assert.ok(people.change(a, 'invite', b.id, now, pub).error)
  people.change(a, 'invite', b.id, now, room)
  assert.equal(people.profile(b).peers[0].invite, room)
  assert.equal(people.profile(a).peers[0].invite, null)
  assert.deepEqual(people.profile(c).peers, [])
  assert.equal(query('SELECT untilTime FROM edges WHERE owner=?', a.id)[0].untilTime, now + 600000)
  people.cleanup(now + 600000)
  assert.equal(people.profile(b).peers[0].invite, null)
  people.change(a, 'invite', b.id, now, room)
  assert.equal(people.change(b, 'block', a.id, now).peers[0].kind, 'blocked')
  assert.deepEqual(people.profile(a).peers, [])
  assert.ok(people.change(a, 'add', b.id, now).error)
  assert.ok(people.change(a, 'invite', b.id, now, room).error)
  people.change(b, 'remove', a.id, now)
  assert.deepEqual(people.profile(b).peers, [])
  assert.equal(people.change(a, 'add', b.id, now).peers[0].kind, 'sent')
})

test('Expired guest records and their edges are removed, registered profiles remain', () => {
  const { people, query, a, c, now } = profiles()
  people.change(a, 'block', c.id, now)
  assert.equal(people.profile(a).peers.length, 1)
  assert.equal(people.lookup(a.cookie, now + sessionLifetime - 1).id, a.id)
  assert.equal(people.lookup(a.cookie, now + sessionLifetime), undefined)
  people.cleanup(now + sessionLifetime)
  assert.deepEqual(people.profile(a).peers, [])
  assert.equal(query('SELECT * FROM profiles WHERE id=?', c.id).length, 0)
  assert.equal(query('SELECT * FROM profiles WHERE id=?', a.id).length, 1)
  assert.equal(query('SELECT * FROM sessions').length, 0)
})

test('Drawing visibility checks only the requested authors in the right direction', () => {
  const { people, a, b, c, now } = profiles()
  people.change(a, 'block', c.id, now)
  people.change(c, 'block', b.id, now)
  assert.deepEqual(people.blockedAuthors(c.id, [a.id, b.id]), [a.id])
  assert.deepEqual(people.blockedAuthors(c.id, [b.id]), [])
  people.change(a, 'remove', c.id, now)
  assert.deepEqual(people.blockedAuthors(c.id, [a.id, b.id]), [])
})
