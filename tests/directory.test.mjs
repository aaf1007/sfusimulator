import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Directory } from '../server/directory.js'
import { privateLifetime, token } from '../server/rules.js'

function directory(limits) {
  const db = new DatabaseSync(':memory:')
  return new Directory((query, ...args) => db.prepare(query).all(...args), limits)
}

test('Allocate 1,000 simultaneous players without overfilling public campuses', () => {
  const d = directory({ maxPlayers: 1000, maxRooms: 125 })
  const now = 1000
  for (let i = 0; i < 1000; i++) {
    const id = token()
    const grant = d.reserve({ id }, { mode: 'public' }, now)
    assert.equal(d.claim(id, grant.lease, now), grant.room)
  }
  const rooms = d.browse(now)
  assert.equal(rooms.total, 1000)
  assert.equal(rooms.rooms.length, 125)
  assert.ok(rooms.rooms.every((r) => r.count === 8))
  assert.equal(d.reserve({ id: token() }, { mode: 'public', room: rooms.rooms[0].id }, now).status, 409)
  assert.equal(d.browse(now + 90000).total, 0)
})

test('Private code cannot be used to enter public rooms and vice versa', () => {
  const d = directory(),
    now = 123
  const player = { id: token() }
  const pub = d.reserve(player, { mode: 'public' }, now)
  const secret = d.reserve(player, { mode: 'create' }, now)
  assert.ok(secret.room)
  const publicPage = d.browse(now)
  assert.equal(publicPage.rooms.length, 1)
  assert.ok(!JSON.stringify(publicPage).includes(secret.room))
  assert.equal(d.reserve(player, { mode: 'public', room: secret.room }, now).status, 404)
  assert.equal(d.reserve(player, { mode: 'private', room: pub.room }, now).status, 404)
  assert.equal(d.reserve(player, { mode: 'private', room: secret.room }, now).room, secret.room)
  assert.equal(
    d.reserve(player, { mode: 'private', room: secret.room }, now + privateLifetime + 1).status,
    404,
  )
})

test('Rejoining replaces a seat and late departure of previous socket is ignored', () => {
  const d = directory(),
    now = 100
  const a = { id: token() },
    one = d.reserve(a, { mode: 'public' }, now)
  assert.equal(d.claim(a.id, one.lease, now), one.room)
  const two = d.reserve(a, { mode: 'public', room: one.room }, now + 1)
  assert.equal(d.claim(a.id, two.lease, now + 1), one.room)
  d.release(one.room, a.id, one.lease)
  assert.equal(d.browse(now + 1).total, 1)
  d.keep(one.room, [two.lease], now + 10000)
  assert.equal(d.browse(now + 40000).total, 1)
  d.release(two.room, a.id, two.lease)
  assert.equal(d.browse(now + 40000).total, 0)
})

test('Public retry after all rooms empty retains a valid room and isolates new sessions', () => {
  const d = directory()
  const a = d.reserve({ id: token() }, { mode: 'public' }, 1)
  const b = d.reserve({ id: token() }, { mode: 'public', room: a.room }, 30001)
  assert.equal(b.room, a.room)
  assert.notEqual(b.lease, a.lease)
})

test('Pending handshakes reserve space but do not count as connected players', () => {
  const d = directory(),
    now = 75
  const group = Array.from({ length: 8 }, () => ({ id: token() }))
  const grants = group.map((p) => d.reserve(p, { mode: 'public' }, now))
  const room = grants[0].room
  const first = d.browse(now)
  assert.equal(first.total, 0)
  assert.equal(first.rooms[0].joining, 8)
  assert.equal(d.reserve({ id: token() }, { mode: 'public', room }, now).status, 409)
  assert.notEqual(d.reserve({ id: token() }, { mode: 'public' }, now).room, room)
  assert.equal(d.claim(group[0].id, grants[0].lease, now + 400), room)
  assert.equal(d.claim(group[0].id, grants[0].lease, now + 401), undefined)
  assert.equal(d.claim(group[1].id, grants[1].lease, now + 20000), undefined)
  assert.equal(d.browse(now + 20001).total, 1)
  assert.equal(d.browse(now + 20001).rooms[0].joining, 0)
})
test('An abandoned replacement does not evict the original socket', () => {
  const d = directory()
  const player = { id: token() }
  const first = d.reserve(player, { mode: 'public' }, 0)
  assert.equal(d.claim(player.id, first.lease, 1), first.room)
  const next = d.reserve(player, { mode: 'public', room: first.room }, 500)
  assert.equal(d.browse(501).total, 1)
  assert.equal(d.browse(501).rooms[0].joining, 0)
  assert.equal(d.claim(player.id, next.lease, 21000), undefined)
  d.keep(first.room, [first.lease], 41000)
  assert.equal(d.browse(92000).total, 1)
  d.release(first.room, player.id, first.lease, 92000)
  assert.equal(d.browse(92001).total, 0)
})
test('A handoff stays pending through a renewal until the room confirms it', () => {
  const d = directory()
  const player = { id: token() }
  const first = d.reserve(player, { mode: 'public' }, 0)
  const { room } = first
  assert.equal(d.claim(player.id, first.lease, 1), room)
  const next = d.reserve(player, { mode: 'public', room }, 39000)
  assert.equal(d.prepare(token(), next.lease, 39001), undefined)
  const ticket = d.prepare(player.id, next.lease, 39002)
  assert.equal(ticket.room, room)
  assert.notEqual(ticket.lease, next.lease)
  assert.equal(d.prepare(player.id, next.lease, 39003), undefined)
  assert.equal(d.claim(player.id, next.lease, 39004), undefined)
  assert.deepEqual(d.keep(room, [first.lease], 40000), [first.lease])
  assert.equal(d.claim(player.id, ticket.lease, 40001), room)
  assert.equal(d.claim(player.id, ticket.lease, 40002), undefined)
  d.release(room, player.id, first.lease, 40003)
  assert.deepEqual(d.keep(room, [first.lease, ticket.lease], 80000), [ticket.lease])
})
test('Losing a ticket in transit leaves the original lease renewable', () => {
  const d = directory()
  const player = { id: token() }
  const first = d.reserve(player, { mode: 'public' }, 0)
  const { room } = first
  d.claim(player.id, first.lease, 1)
  const next = d.reserve(player, { mode: 'public', room }, 30000)
  const ticket = d.prepare(player.id, next.lease, 49000)
  assert.equal(d.claim(player.id, ticket.lease, 50000), undefined)
  assert.deepEqual(d.keep(room, [first.lease], 51000), [first.lease])
  assert.equal(d.browse(92000).total, 1)
})
test('The original socket may close between reservation and replacement', () => {
  const d = directory()
  const p = { id: token() }
  const a = d.reserve(p, { mode: 'public' }, 0)
  assert.equal(d.claim(p.id, a.lease, 1), a.room)
  const b = d.reserve(p, { mode: 'public', room: a.room }, 500)
  const c = d.reserve(p, { mode: 'public', room: a.room }, 501)
  d.release(a.room, p.id, a.lease, 502)
  assert.equal(d.browse(503).total, 0)
  assert.equal(d.browse(503).rooms[0].joining, 1)
  assert.equal(d.claim(p.id, b.lease, 600), undefined)
  assert.equal(d.claim(p.id, c.lease, 601), a.room)
  assert.equal(d.browse(603).total, 1)
})
