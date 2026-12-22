// Deliberately loopback-only. Exercise the real Worker and Durable Objects
// with separate browser cookies and WebSocket handshakes for every player.
import { setTimeout as delay } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { Player, pond, site } from './online-client.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'

if (!['localhost', '127.0.0.1'].includes(new URL(site).hostname))
  throw Error('Use a local Wrangler server.')
const count = Number(process.argv[2] || 1000)
const seconds = Number(process.argv[3] || process.env.CAMPUS_LOAD_SECONDS || 20)
assert(Number.isInteger(count) && count >= 8 && count <= 1000 && seconds >= 5 && seconds <= 120)
const players = [],
  latencies = []
let timer
const quantile = (list, p) => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) * p)]
try {
  const before = await new Player().post('rooms')
  assert.equal(before.total, 0, 'Use a fresh local server or wait for stale seats to expire')
  // Ramp below the single-IP join limiter. Keep the earliest joins active.
  timer = setInterval(() => {
    for (const p of players) p.send({ type: 'ping' })
  }, 6000)
  for (let i = 0; i < count; i += 10) {
    const start = performance.now()
    await Promise.all(
      Array.from({ length: Math.min(10, count - i) }, async () => {
        const p = new Player()
        await p.enter({ mode: 'public' })
        players.push(p)
        latencies.push(performance.now() - start)
      }),
    )
    if (players.length % 100 === 0) {
      const online = players.filter((p) => p.socket.readyState === 1)
      const seats = (await players.at(-1).post('rooms')).total
      console.log(players.length, 'handshakes,', online.length, 'connections,', seats, 'seats')
      assert.equal(
        online.length,
        players.length,
        'A socket dropped during the ramp. First close code ' + players.find((p) => p.closed)?.closed,
      )
      assert.equal(seats, players.length, 'Directory lost an active seat during the ramp')
    }
    if (players.length < count) await delay(Math.max(0, 1070 - (performance.now() - start)))
  }
  clearInterval(timer)
  const groups = Map.groupBy(players, (p) => p.grant.room)
  const state = await players[0].post('rooms')
  assert.equal(state.total, count)
  assert.equal(groups.size, Math.ceil(count / 8))
  for (const group of groups.values()) {
    assert.ok(group.length <= 8)
    for (const player of group) {
      assert.equal(player.roster.length, group.length - 1)
      assert.ok(player.roster.every((q) => group.some((el) => el.identity.id === q.id)))
      player.frames = player.compactFrames = player.sentBytes = player.frameBytes = 0
    }
  }
  const start = performance.now()
  let sent = 0
  for (let tick = 0; tick < seconds * 10; tick++) {
    for (let i = 0; i < count; i++) {
      const p = players[i]
      if (p.socket.readyState !== 1) {
        const lost = players.filter((player) => player.socket.readyState !== 1)
        const rooms = new Set(lost.map((player) => player.grant.room))
        throw Error(
          `After ${tick} ticks, ${lost.length} sockets closed across ${rooms.size} rooms. First code ${p.closed}, last frame ${p.frames}.`,
        )
      }
      p.send({
        type: 'pose',
        pose: { ...pond, x: -20.8 + Math.sin(i + tick / 10), stride: (tick % 10) / 10, speed: 1 },
      })
      sent++
    }
    await delay(Math.max(0, start + (tick + 1) * 100 - performance.now()))
    if ((tick + 1) % 300 === 0)
      console.log(sent, 'movement updates sent at', Math.round(performance.now() - start), 'ms')
  }
  const elapsed = performance.now() - start
  await delay(800)
  const final = await players[0].post('rooms')
  assert.equal(final.total, count, 'A seat expired during the movement test')
  const frames = players.map((p) => p.frames)
  const result = {
    players: count,
    rooms: groups.size,
    elapsedMs: Math.round(elapsed),
    sent,
    poseBytes: players.reduce((sum, p) => sum + p.sentBytes, 0),
    frameBytes: players.reduce((sum, p) => sum + p.frameBytes, 0),
    joinP95ms: Math.round(quantile(latencies, 0.95)),
    framesP05: quantile(frames, 0.05),
    framesMedian: quantile(frames, 0.5),
    framesMin: Math.min(...frames),
    disconnected: players.filter((p) => p.closed || p.error || p.socket.readyState !== 1).length,
  }
  assert.equal(result.disconnected, 0)
  assert.ok(
    players.every((p) => p.compactFrames === p.frames),
    'Movement fell back to legacy snapshots',
  )
  assert.ok(result.framesP05 / seconds >= 6, 'Below 6 movement snapshots per second')
  assert.ok(result.framesMin > 0)
  // Restore one player per room in a burst, without letting their old
  // sockets count as spare guests or evict any of the remaining walkers.
  const returns = Array.from(groups.values(), (room) => room[0]).slice(0, 100)
  const recovery = await Promise.all(
    returns.map(async (player) => {
      const old = player.socket
      const id = player.identity.id
      const room = player.grant.room
      const closed = once(old, 'close', { signal: AbortSignal.timeout(10000) })
      old.terminate()
      await closed
      const started = performance.now()
      const grant = await player.enter({ mode: 'public', room })
      assert.equal(player.identity.id, id)
      assert.equal(grant.room, room)
      return performance.now() - started
    }),
  )
  await delay(900)
  const after = await players[0].post('rooms')
  assert.equal(after.total, count)
  for (const group of groups.values()) {
    for (const p of group) {
      assert.equal(p.socket.readyState, 1)
      assert.equal(p.roster.length, group.length - 1)
      assert.equal(new Set(p.roster.map((q) => q.id)).size, group.length - 1)
      assert.equal(p.peers.length, group.length - 1)
    }
  }
  result.reconnected = returns.length
  result.rejoinP95ms = Math.round(quantile(recovery, 0.95))
  console.log(result)
  mkdirSync('ref', { recursive: true })
  writeFileSync('ref/load-' + count + '.json', JSON.stringify(result, null, 2))
} finally {
  clearInterval(timer)
  for (const p of players) p.leave()
}
