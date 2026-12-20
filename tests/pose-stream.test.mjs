import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cleanPose } from '../src/party-protocol.mjs'
import { packPose, readFrame, samePose, unpackPose } from '../src/pose-stream.mjs'
import { Walk } from '../server/walk.js'

function pose(x = 0) {
  return {
    x,
    y: 0,
    z: 0,
    a: -0.125,
    look: 0.35,
    stride: 0.14,
    speed: 2.5,
    tilt: -0.08,
    air: 0,
    level: '',
    room: '',
    mode: 0,
    wear: [0, 1, 2, 3, 1, 0, 0, 0, 1, 1],
    wave: 0,
    ride: 0,
    emote: 0,
  }
}

test('a complete pose survives encoding with the same precision and validation', () => {
  const base = pose(33.019)
  for (const change of [
    {},
    { ride: 2 },
    { wave: 65535, emote: 4 },
    { level: 'AQ-03', room: '3182', mode: 2 },
    { x: -1500, y: 800, z: 960, mode: 1, air: 1 },
    { wear: [0, 0, 0, 0, 0, 0] },
  ]) {
    const value = { ...base, ...change }
    const fields = JSON.parse(JSON.stringify(packPose(value)))
    assert.deepEqual(cleanPose(unpackPose(fields)), value)
    assert.equal(samePose(base, value), Object.keys(change).length === 0)
    assert.equal(unpackPose(fields.slice(0, 9)), null)
    assert.equal(unpackPose([...fields, 0]), null)
  }
  for (const change of [
    { x: null },
    { level: 'AQ-03', ride: 1 },
    { wear: [99] },
    { emote: 300 },
    { room: '<img>' },
  ]) {
    assert.equal(cleanPose(unpackPose(packPose({ ...base, ...change }))), null)
  }
})

function campus() {
  const walk = new Walk({ release() {}, report() {} })
  let serial = 0,
    upload = 0,
    download = 0
  function join({ compact = true, id = String(++serial), now = 0 } = {}) {
    const received = new Map(),
      frames = [],
      events = []
    const user = walk.join(
      { id, expires: Infinity },
      (packet) => {
        if (Array.isArray(packet) || packet.type === 'frame') {
          const raw = JSON.stringify(packet)
          download += Buffer.byteLength(raw)
          frames.push({ packet, peers: readFrame(received, JSON.parse(raw)).peers })
        } else events.push(packet)
      },
      () => {},
      now,
    )
    function send(packet, at) {
      const raw = JSON.stringify(packet)
      upload += Buffer.byteLength(raw)
      walk.receive(user, raw, at)
    }
    function move(value, at) {
      send(compact ? ['p', packPose(value)] : { type: 'pose', pose: value }, at)
    }
    return { id, user, send, move, frames, events, last: () => frames.at(-1) }
  }
  return { walk, join, bytes: () => ({ upload, download, total: upload + download }) }
}

test('a late first pose establishes the baseline before any snapshot goes out', () => {
  const { walk, join } = campus()
  const first = join(),
    late = join()
  first.move(pose(), 0)
  walk.tick(100)
  assert.equal(late.frames.length, 0)
  late.move(pose(1), 200)
  walk.tick(300)
  assert.equal(late.frames.length, 1)
  assert.equal(late.last().packet[0], 'f')
  assert.deepEqual(late.last().peers[0].pose, pose())
})

test('only changed slots are sent, with full details after any status change', () => {
  const { walk, join } = campus()
  const a = join(),
    b = join(),
    c = join()
  for (const p of [a, b, c]) p.move(pose(p.user.slot), 0)
  walk.tick(0)
  assert.equal(a.last().peers.length, 2)
  assert.equal(a.last().packet[1], 6)
  b.move(pose(1), 100)
  walk.tick(100)
  assert.equal(a.frames.length, 1)
  b.move(pose(1.77), 200)
  walk.tick(200)
  assert.equal(b.frames.length, 1)
  assert.equal(a.last().packet.length, 3)
  assert.equal(a.last().packet[2][3].length, 9)
  assert.deepEqual(
    a.last().peers.map((p) => p.pose.x),
    [1.77, 2],
  )
  const seated = { ...pose(4.294), level: 'AQ-03', room: '3182', mode: 2, wave: 3, emote: 4 }
  b.move(seated, 300)
  walk.tick(300)
  assert.equal(a.last().packet[2][3].length, 16)
  assert.deepEqual(a.last().peers[0].pose, seated)
  b.move({ ...seated, wear: [0, 0, 0, 0, 0, 0] }, 1300)
  walk.tick(1300)
  assert.deepEqual(a.last().peers[0].pose.wear, [0, 0, 0, 0, 0, 0])
  b.send(['p', packPose({ ...pose(71), wear: [-1] })], 1600)
  b.send(['p', packPose(pose(72)).slice(0, 9)], 1800)
  walk.tick(1900)
  assert.equal(b.user.pose.x, seated.x)
  assert.equal(a.frames.length, 4)
  walk.tick(9800)
  assert.equal(b.events.at(-1).type, 'pong')
})

test('a hidden or blocked player leaves the cache and reappears with a fresh baseline', () => {
  const { walk, join } = campus()
  const a = join(),
    b = join()
  a.move(pose(), 0)
  b.move(pose(8), 0)
  walk.tick(0)
  a.send({ type: 'challenge', peer: b.id, kind: 'hide' }, 100)
  const { invitation } = b.events.findLast((m) => m.type === 'challenge')
  b.send({ type: 'answer', accept: true, invitation }, 200)
  const { release } = b.user.round
  walk.tick(300)
  assert.deepEqual(a.last().packet, ['f', 0])
  assert.deepEqual(a.last().peers, [])
  b.move(pose(9), release - 100)
  a.move(pose(), release - 100)
  walk.tick(release - 90)
  assert.equal(a.frames.length, 2)
  walk.tick(release)
  assert.equal(a.last().packet[2][3].length, 16)
  assert.deepEqual(a.last().peers[0].pose, pose(9))
  walk.blocks(a.id, [b.id])
  walk.tick(release + 100)
  assert.deepEqual(a.last().peers, [])
  assert.deepEqual(b.last().peers, [])
  walk.blocks(a.id, [])
  walk.tick(release + 200)
  assert.deepEqual(a.last().peers[0].pose, pose(9))
  assert.equal(a.last().packet[2][3].length, 16)
  const replacement = join({ id: b.id, now: release + 300 })
  replacement.move(pose(4), release + 300)
  walk.tick(release + 400)
  assert.equal(a.last().peers.length, 1)
  assert.equal(a.last().peers[0].serial, replacement.user.serial)
  assert.equal(a.last().packet[2][3].length, 16)
  assert.deepEqual(a.last().peers[0].pose, pose(4))
})

test('a partial pose cannot revive an unknown or replaced player', () => {
  const cache = new Map()
  readFrame(cache, ['f', 1, [0, 1, 1, packPose(pose())]])
  assert.throws(() => readFrame(cache, ['f', 1, [0, 2, 2, packPose(pose()).slice(0, 9)]]), /movement/)
  readFrame(cache, ['f', 0])
  assert.throws(() => readFrame(cache, ['f', 1, [0, 1, 3, packPose(pose()).slice(0, 9)]]), /movement/)
  assert.throws(() => readFrame(cache, ['f', 256]), /list/)
  assert.throws(() => readFrame(cache, ['f', 0, [4, 1, 1, packPose(pose())]]), /slot/)
})

function simulate(moving, compact) {
  const { join, walk, bytes } = campus()
  const players = Array.from({ length: 8 }, () => join({ compact }))
  for (let step = 0; step <= 100; step++) {
    players.forEach((p, i) => {
      if (step && i >= moving) return
      p.move({ ...pose(i + step / 10), stride: (step % 10) / 10 }, step * 100)
    })
    walk.tick(step * 100)
  }
  for (const player of players) {
    const { peers } = player.last()
    assert.equal(peers.length, 7)
    for (const { slot, pose } of peers) assert.deepEqual(pose, players[slot].user.pose)
  }
  return bytes()
}
for (const n of [1, 8])
  test(`eight-player room with ${n} moving at 10 Hz`, (t) => {
    const legacy = simulate(n, false),
      compact = simulate(n, true)
    t.diagnostic(JSON.stringify({ legacy, compact }))
    assert.ok(compact.upload < legacy.upload * 0.5)
    assert.ok(compact.download < legacy.download * (n === 8 ? 0.36 : 0.06))
  })
