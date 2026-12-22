import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { Directory } from '../server/directory.js'
import { privateLifetime, token } from '../server/rules.js'

function fixture({ maxPlayers = 4, maxRooms = 2 } = {}) {
  const db = new DatabaseSync(':memory:')
  const queries = []
  const query = (sql, ...args) => {
    queries.push(sql)
    return db.prepare(sql).all(...args)
  }
  const rooms = new Directory(query, { maxPlayers, maxRooms })
  return { rooms, query, queries }
}
const player = () => ({ id: token() })
const publicJoin = { mode: 'public' }
const privateParty = { mode: 'create' }
const invite = (room) => ({ mode: 'private', room })
function unavailable(grant) {
  assert.equal(grant.status, 503)
  assert.equal(grant.code, 'online_capacity')
  assert.equal(grant.lease, undefined)
  assert.equal(grant.room, undefined)
}

test('Both limits accept decimal strings, fail closed on invalid input and allow an emergency pause', () => {
  const { query } = fixture()
  const valid = { maxPlayers: '128', maxRooms: '32' }
  assert.deepEqual(new Directory(query, valid).capacityReport(0), {
    players: 0,
    joining: 0,
    rooms: 0,
    maxPlayers: 128,
    maxRooms: 32,
    paused: false,
  })
  for (const key of ['maxPlayers', 'maxRooms']) {
    for (const invalid of [
      '0',
      0,
      undefined,
      null,
      '',
      ' 2',
      '1e3',
      '2.0',
      -1,
      1.5,
      true,
      ['1'],
      Infinity,
      key === 'maxRooms' ? 257 : 2049,
    ]) {
      const rooms = new Directory(query, { ...valid, [key]: invalid })
      assert.equal(rooms.paused, true, key + ' = ' + String(invalid))
      unavailable(rooms.reserve(player(), publicJoin, 0))
      unavailable(rooms.reserve(player(), privateParty, 0))
    }
  }
  assert.deepEqual(query('SELECT id FROM rooms'), [])
})

test('Pausing admissions preserves occupied seats, replacements and pending claims across a restart', () => {
  const { rooms, query } = fixture()
  const owner = player(),
    guest = player()
  const host = rooms.reserve(owner, privateParty, 10)
  assert.equal(rooms.claim(owner.id, host.lease, 11), host.room)
  const held = rooms.reserve(guest, invite(host.room), 12)
  const paused = new Directory(query, { maxPlayers: 0, maxRooms: 1 })
  unavailable(paused.reserve(player(), invite(host.room), 13))
  assert.equal(paused.claim(guest.id, held.lease, 14), host.room)
  const replacement = paused.reserve(owner, invite(host.room), 15)
  assert.equal(paused.claim(owner.id, replacement.lease, 16), host.room)
  paused.release(host.room, owner.id, host.lease, 17)
  assert.equal(paused.capacityReport(18).players, 2)
  paused.release(host.room, owner.id, replacement.lease, 19)
  unavailable(paused.reserve(owner, invite(host.room), 20))
})

test('A burst of denied joins neither allocates rooms nor recounts seats on every request', () => {
  const { rooms, queries } = fixture({ maxPlayers: 1 })
  const guest = player()
  const held = rooms.reserve(guest, privateParty, 5)
  queries.length = 0
  for (let i = 0; i < 100; i++) {
    unavailable(rooms.reserve(player(), publicJoin, 6 + i))
    unavailable(rooms.reserve(player(), privateParty, 6 + i))
  }
  assert.equal(queries.filter((q) => q.includes('COUNT(DISTINCT room)')).length, 1)
  assert.ok(queries.every((q) => q.startsWith('SELECT')))
  assert.equal(rooms.claim(guest.id, held.lease, 20005), undefined)
  assert.ok(rooms.reserve(player(), publicJoin, 20005).lease)
})

test('Private and public seats share capacity and a second room is a second seat', () => {
  const { rooms } = fixture({ maxPlayers: 2 })
  const same = player()
  const campus = rooms.reserve(same, publicJoin, 0)
  const party = rooms.reserve(same, privateParty, 0)
  assert.equal(rooms.claim(same.id, campus.lease, 1), campus.room)
  assert.equal(rooms.claim(same.id, party.lease, 1), party.room)
  unavailable(rooms.reserve(player(), publicJoin, 2))
  unavailable(rooms.reserve(player(), invite(party.room), 2))
  assert.deepEqual(rooms.capacityReport(2), {
    players: 2,
    joining: 0,
    rooms: 2,
    maxPlayers: 2,
    maxRooms: 2,
    paused: false,
  })
  assert.equal(rooms.browse(2).total, 1)
  rooms.release(party.room, same.id, party.lease, 3)
  assert.ok(rooms.reserve(player(), invite(party.room), 4).lease)
})

test('An empty invite frees its room slot and needs capacity to reopen', () => {
  const { rooms } = fixture({ maxRooms: 1 })
  const owner = player()
  const first = rooms.reserve(owner, privateParty, 1)
  assert.equal(rooms.claim(owner.id, first.lease, 2), first.room)
  unavailable(rooms.reserve(player(), publicJoin, 3))
  rooms.release(first.room, owner.id, first.lease, 4)
  const second = rooms.reserve(player(), publicJoin, 5)
  assert.equal(rooms.reserve(player(), publicJoin, 6).room, second.room)
  unavailable(rooms.reserve(owner, invite(first.room), 7))
  assert.equal(rooms.reserve(owner, invite(first.room), 20006).room, first.room)
  unavailable(rooms.reserve(player(), { mode: 'public', room: second.room }, 20007))
})

test('Renewals keep a live seat counted, while a stale heartbeat cannot revive an expired seat', () => {
  const { rooms } = fixture({ maxPlayers: 1 })
  const owner = player()
  const seat = rooms.reserve(owner, publicJoin, 0)
  assert.equal(rooms.claim(owner.id, seat.lease, 1), seat.room)
  unavailable(rooms.reserve(player(), privateParty, 2))
  assert.deepEqual(rooms.keep(seat.room, [seat.lease, token()], 40001), [seat.lease])
  unavailable(rooms.reserve(player(), privateParty, 90001))
  assert.ok(rooms.reserve(player(), privateParty, 130001).lease)
  assert.deepEqual(rooms.keep(seat.room, [seat.lease], 130002), [])
  assert.equal(rooms.capacityReport(130003).players, 0)
  assert.equal(rooms.capacityReport(130003).joining, 1)
})

test('A seat held just before an invitation expires cannot outlive that invitation', () => {
  const { rooms } = fixture({ maxPlayers: 1 })
  const first = rooms.reserve(player(), privateParty, 0)
  const owner = player()
  const last = rooms.reserve(owner, invite(first.room), privateLifetime - 1)
  assert.ok(last.lease)
  unavailable(rooms.reserve(player(), publicJoin, privateLifetime - 1))
  assert.equal(rooms.claim(owner.id, last.lease, privateLifetime), undefined)
  assert.ok(rooms.reserve(player(), publicJoin, privateLifetime).lease)
})

test('Quick join reuses the current room before trying a fuller one', () => {
  const { rooms } = fixture({ maxPlayers: 16 })
  const seats = Array.from({ length: 10 }, () => {
    const owner = player()
    const seat = rooms.reserve(owner, publicJoin, 1)
    assert.equal(rooms.claim(owner.id, seat.lease, 2), seat.room)
    return { owner, ...seat }
  })
  const first = seats[0].room,
    second = seats[8].room
  assert.notEqual(first, second)
  const full = rooms.reserve(player(), { mode: 'public', room: first }, 3)
  assert.equal(full.status, 409)
  assert.equal(full.code, 'room_full')
  for (const seat of seats.slice(1, 8)) rooms.release(first, seat.owner.id, seat.lease, 4)
  assert.equal(rooms.reserve(seats[0].owner, publicJoin, 5).room, first)
  assert.equal(rooms.reserve(player(), publicJoin, 6).room, second)
  assert.equal(rooms.capacityReport(7).players, 3)
  assert.equal(rooms.capacityReport(7).joining, 1)
})
