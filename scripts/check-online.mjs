import { Player, pond } from './online-client.mjs'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'

const wait = async (fn, info) => {
  for (let i = 0; i < 100; i++) {
    if (fn()) return
    await delay(60)
  }
  throw Error('Timed out waiting for ' + info)
}
// Leave one guest on the original packet format to exercise mixed-version rooms.
const players = Array.from({ length: 12 }, (_, i) => new Player({ compact: i !== 1 }))
const [a, b, visitor, privateA, privateB, ...rest] = players
try {
  assert.equal((await a.post('join', { mode: 'public' }, 'https://example.org')).status, 403)
  assert.equal((await a.post('review', { action: 'metrics' })).status, 403)
  const { room } = await a.enter({ mode: 'create' })
  await b.enter({ mode: 'private', room })
  const other = await privateA.enter({ mode: 'create' })
  await privateB.enter({ mode: 'private', room: other.room })
  await visitor.enter({ mode: 'public' })
  await wait(
    () => a.peers.length === 1 && b.peers.length === 1 && privateB.peers.length === 1,
    'two pairs',
  )
  await wait(() => a.compactFrames > 0, 'compact room frames')
  assert.equal(b.compactFrames, 0)
  assert.equal(a.roster[0].id, b.identity.id)
  assert.equal(privateB.roster[0].id, privateA.identity.id)
  assert.equal(visitor.roster.length, 0)
  for (const [player, mode, bad] of [
    [a, 'public', room],
    [b, 'private', visitor.grant.room],
  ]) {
    assert.equal((await player.post('join', { mode, room: bad })).status, 404)
  }
  // A second tab requests the same place without opening a WebSocket.
  // It cannot replace the first tab's active lease or inflate the count.
  const pending = await visitor.post('join', { mode: 'public', room: visitor.grant.room })
  assert.equal(pending.status, 200)
  const visible = await visitor.post('rooms')
  const own = visible.rooms.find((r) => r.id === visitor.grant.room)
  assert.equal(own.count, 1)
  assert.equal(own.joining, 0)
  assert.ok(!JSON.stringify(visible).includes(room))
  assert.ok(!JSON.stringify(visible).includes(other.room))
  a.send({ type: 'chat', text: 'Hi' })
  await wait(() => a.messages.some((m) => m.text?.includes('Sign in')), 'guest chat refusal')
  assert.equal(b.messages.length, 0)
  b.send({ type: 'pose', pose: { ...pond, x: -21.5, wave: 3, ride: 1 } })
  await wait(() => a.peers[0]?.pose.ride === 1, 'ride on peer')
  const originalID = b.identity.id
  const socket = b.socket
  await b.enter({ mode: 'private', room })
  assert.equal(originalID, b.identity.id)
  await wait(() => a.peers.length === 1 && socket.readyState === 3, 'clean reconnection')
  await delay(130)
  b.send({ type: 'pose', pose: { ...pond, x: -19 } })
  await delay(160)
  a.send({ type: 'challenge', peer: originalID, kind: 'tag' })
  await wait(() => b.messages.some((m) => m.type === 'challenge'), 'tag invitation')
  const { invitation } = b.messages.findLast((m) => m.type === 'challenge')
  b.send({ type: 'answer', accept: true, invitation })
  await wait(
    () => b.messages.some((m) => m.type === 'round') && a.messages.some((m) => m.type === 'round'),
    'tag',
  )
  const outsider = rest.at(-1)
  await outsider.enter({ mode: 'private', room })
  b.send({ type: 'cancel', invitation })
  await wait(() => a.messages.some((m) => m.type === 'result'), 'round cancellation')
  assert.ok(!outsider.messages.some((m) => m.type === 'result'))
  const challenger = a.identity.id
  await a.enter({ mode: 'private', room })
  assert.equal(a.identity.id, challenger)
  a.send({ type: 'challenge', peer: originalID, kind: 'hide' })
  await wait(
    () => a.messages.some((m) => m.text?.includes('Wait before challenging')),
    'rejoin cooldown',
  )
  assert.equal(b.messages.filter((m) => m.type === 'challenge').length, 1)
  await a.post('friend', { action: 'block', peer: originalID })
  await wait(
    () => a.roster.length === 1 && b.roster.length === 1 && outsider.roster.length === 2,
    'mutual block',
  )
  await Promise.all(rest.slice(0, 5).map((p) => p.enter({ mode: 'private', room })))
  assert.equal((await rest[5].post('join', { mode: 'private', room })).status, 409)
  assert.equal((await rest[5].post('join', { mode: 'private', room: '0'.repeat(32) })).status, 404)
  console.log(
    'Online rooms passed. Origin, guest permissions, invites, occupancy, isolation, reconnect, rides, challenges, blocking and capacity verified.',
  )
} finally {
  for (const player of players) player.leave()
}
