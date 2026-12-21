import { test } from 'node:test'
import assert from 'node:assert/strict'
import { idleInterval } from '../src/pose-clock.js'
import { packPose } from '../src/pose-stream.mjs'
import { Walk } from '../server/walk.js'
import { clearPath } from '../server/chase.js'
import { token } from '../server/rules.js'
const at = (x = 2, z = 0) => ({
  x,
  y: 0,
  z,
  a: 0,
  look: 0,
  stride: 0,
  speed: 0,
  tilt: 0,
  air: 0,
  level: '',
  room: '',
  mode: 0,
  wear: [0, 0, 0, 0, 0, 0],
  wave: 0,
})
function idleHeartbeat(...players) {
  for (const player of players) player.move(player.user.pose, idleInterval)
}
function campus() {
  const reports = []
  const walk = new Walk({ release: () => {}, report: (...r) => reports.push(r) })
  function join(name, pose, { id = token(), now = 0, blocked = [] } = {}) {
    const events = []
    const user = walk.join(
      { name, id, blocked, expires: Infinity },
      (m) => events.push(m),
      () => {},
      now,
    )
    function send(m, now = 100) {
      walk.receive(user, JSON.stringify(m), now)
    }
    function move(pose, now) {
      send({ type: 'pose', pose }, now)
    }
    move(pose, now)
    return { id, user, send, move, events, last: (type) => events.findLast((e) => e.type === type) }
  }
  const a = join('PlayerA', at(0)),
    b = join('PlayerB', at(1)),
    c = join(null, at(5))
  function start(kind = 'tag', chaser = a, runner = b) {
    chaser.send({ type: 'challenge', kind, peer: runner.id }, 100)
    const { invitation } = runner.last('challenge')
    runner.send({ type: 'answer', accept: true, invitation }, 200)
    return runner.last('round')
  }
  return { a, b, c, start, walk, reports, join }
}
test('A duplicate acceptance during the countdown leaves the same round running', () => {
  const { a, b, start } = campus()
  const { invitation } = start()
  const round = b.user.round
  const count = b.events.length
  b.send({ type: 'answer', accept: true, invitation }, 340)
  assert.equal(b.events.length, count)
  assert.equal(a.user.round, round)
  assert.equal(b.user.round, round)
  b.send({ type: 'answer', accept: true, invitation: token() }, 500)
  assert.equal(b.last('notice').text, 'That challenge expired.')
  assert.equal(b.user.round, round)
})

test('A tag cannot cross a wall, a level, an indoor doorway or a high ledge', () => {
  assert.ok(clearPath(at(0), at(1)))
  assert.ok(!clearPath(at(2.5, -23.5), at(3.5, -23.5)))
  // All four adjacent cells are walkable, but the two far edges are blocked.
  assert.ok(!clearPath(at(23.5, 10), at(24, 10.5)))
  assert.ok(!clearPath(at(24, 10.5), at(23.5, 10)))
  for (const q of [{ level: 'AQ-03' }, { room: '3182' }, { y: 2 }])
    assert.ok(!clearPath(at(0), { ...at(1), ...q }))
})
test('Tag observes the head start, checks geometry and only includes the two players', () => {
  const { a, b, c, start, walk } = campus()
  const { release } = start()
  assert.ok(a.last('round').chasing)
  a.move(at(0), release - 10)
  b.move(at(1), release - 10)
  walk.tick(release - 1)
  assert.equal(a.last('result'), undefined)
  walk.tick(release)
  assert.equal(a.last('result').winner, a.id)
  assert.deepEqual(a.last('result'), b.last('result'))
  assert.equal(c.last('result'), undefined)
})
for (const kind of ['tag', 'hide']) {
  for (const first of ['chaser', 'runner']) {
    test(`${kind} cancels a catch when a session expires, even if the ${first} joined first`, () => {
      for (const role of ['chaser', 'runner']) {
        const { a, b, start, walk } = campus()
        const [chaser, runner] = first === 'chaser' ? [a, b] : [b, a]
        const { release } = start(kind, chaser, runner)
        a.move(at(0), release - 10)
        b.move(at(1), release - 10)
        const expired = role === 'chaser' ? chaser : runner
        expired.user.expires = release - 1
        walk.tick(release)
        walk.tick(release + 100)
        assert.equal(walk.players.has(expired.id), false)
        for (const player of [a, b]) {
          const results = player.events.filter((event) => event.type === 'result')
          assert.equal(results.length, 1)
          assert.equal(results[0].reason, 'Player left')
          assert.equal(results[0].winner, null)
        }
      }
    })
  }
}
test('Seekers get no hider position until the round opens, timeout goes to the hider', () => {
  const { a, b, c, start, walk } = campus()
  const { release, end } = start('hide')
  walk.tick(3000)
  assert.deepEqual(
    a.last('frame').peers.map((p) => p.slot),
    [c.user.slot],
  )
  a.move(at(0), release)
  b.move(at(8), release)
  walk.tick(release)
  assert.equal(a.last('frame').peers.length, 2)
  a.move(at(0), end)
  b.move(at(8), end)
  walk.tick(end)
  assert.equal(a.last('result').winner, b.id)
})
for (const kind of ['snow', 'ball']) {
  test(`${kind} throws hide the runner's position from the seeker until release`, () => {
    const { a, b, c, start, walk } = campus()
    const { release } = start('hide')
    const shot = { type: 'throw', kind, velocity: [1, 2, 10] }
    // Throws can arrive before the next movement broadcast, at either end of the hold.
    b.send(shot, 201)
    assert.equal(a.last('throw'), undefined)
    assert.deepEqual(c.last('throw').origin, [1, 1.55, 0])
    walk.tick(300)
    c.send(shot, 400)
    assert.equal(a.last('throw').id, c.id)
    a.move(at(0), release - 800)
    b.move(at(8), release - 800)
    b.send(shot, release - 600)
    assert.equal(a.last('throw').id, c.id)
    assert.deepEqual(c.last('throw').origin, [8, 1.55, 0])
    b.send(shot, release)
    assert.equal(a.last('throw').id, b.id)
    assert.deepEqual(a.last('throw').origin, [8, 1.55, 0])
  })
}

test('Nearby chat cannot give away the hider before the seeker is released', () => {
  const { a, b, c, start, walk } = campus()
  const { release } = start('hide')
  b.send({ type: 'chat', text: 'Good luck' }, 201)
  assert.equal(a.last('chat'), undefined)
  assert.equal(c.last('chat').id, b.id)
  walk.tick(300)
  a.move(at(0), release - 1400)
  b.move(at(8), release - 1400)
  b.send({ type: 'chat', text: 'Ready to play' }, release - 1300)
  assert.equal(a.last('chat'), undefined)
  assert.deepEqual(a.user.messages, [])
  assert.equal(c.last('chat').text, 'Ready to play')
  assert.equal(b.last('chat').text, 'Ready to play')
  b.send({ type: 'chat', text: 'Find me' }, release)
  assert.equal(a.last('chat').text, 'Find me')
})

test('Ending hide and seek before release immediately restores throws and nearby chat', () => {
  const { a, b, start, walk } = campus()
  const { invitation } = start('hide')
  walk.tick(300)
  a.send({ type: 'cancel', invitation }, 400)
  b.send({ type: 'throw', kind: 'snow', velocity: [1, 2, 10] }, 401)
  b.send({ type: 'chat', text: 'Another round' }, 402)
  assert.equal(a.last('throw').id, b.id)
  assert.equal(a.last('chat').id, b.id)
})

for (const [activity, change] of [
  ['sitting', { mode: 2 }],
  ['skating', { ride: 2 }],
  ['cycling', { ride: 1 }],
  ['flying', { mode: 1 }],
  ['going indoors', { level: 'AQ-03' }],
  ['leaving the garden', { z: 49.1 }],
]) {
  for (const role of ['runner', 'chaser']) {
    test(activity + ' by the ' + role + ' releases both players before acceptance', () => {
      const { a, b, c } = campus()
      a.send({ type: 'challenge', kind: 'tag', peer: b.id })
      const { invitation } = b.last('challenge')
      const leaving = role === 'runner' ? b : a
      const staying = role === 'runner' ? a : b
      leaving.move({ ...at(1), ...change }, 200)
      for (const player of [a, b]) {
        assert.equal(player.user.invite, null)
        assert.equal(player.last('challengeEnded').invitation, invitation)
      }
      // An answer may still be on the wire when the next challenge arrives.
      c.send({ type: 'challenge', kind: 'hide', peer: staying.id }, 250)
      const next = staying.last('challenge').invitation
      b.send({ type: 'answer', accept: true, invitation }, 300)
      assert.equal(staying.user.invite.id, next)
      assert.equal(a.last('round'), undefined)
      assert.equal(b.last('round'), undefined)
      staying.send({ type: 'answer', accept: true, invitation: next }, 350)
      assert.equal(c.last('round').invitation, next)
    })
  }
}

for (const reason of ['flight', 'ride', 'teleport', 'disconnect', 'blocked', 'indoors']) {
  test(reason + ' ends a chase without a winner', () => {
    const { a, b, start, walk } = campus()
    start()
    if (reason === 'disconnect') walk.leave(a.user, 'test')
    else if (reason === 'blocked') walk.blocks(a.id, [b.id])
    else
      a.move(
        {
          ...at(0),
          ...{
            flight: { mode: 1 },
            ride: { ride: 1 },
            teleport: { x: 25 },
            indoors: { level: 'AQ-03' },
          }[reason],
        },
        400,
      )
    assert.equal(b.last('result').winner, null)
    assert.equal(b.user.round, null)
  })
}
for (const kind of ['tag', 'hide']) {
  for (const role of ['chaser', 'runner']) {
    test(`${kind} requires current positions from the ${role} on offer and acceptance`, () => {
      const { a, b } = campus()
      const [silent, present] = role === 'chaser' ? [a, b] : [b, a]
      const offer = { type: 'challenge', peer: b.id, kind }
      present.move(present.user.pose, 13500)
      silent.send({ type: 'ping' }, 13900)
      a.send(offer, 14000)
      assert.equal(b.last('challenge'), undefined)
      assert.match(a.last('notice').text, /position/)
      // Refreshing the pose allows an immediate retry. A failed offer
      // must not consume the ordinary cooldown.
      silent.move(silent.user.pose, 14100)
      a.send(offer, 14200)
      const { invitation } = b.last('challenge')
      present.move(present.user.pose, 27900)
      b.send({ type: 'answer', accept: true, invitation }, 28000)
      for (const player of [a, b]) {
        assert.equal(player.last('round'), undefined)
        assert.equal(player.last('challengeEnded').invitation, invitation)
        assert.match(player.last('notice').text, /position/)
        assert.ok(!player.user.round && !player.user.invite)
      }
      silent.move(silent.user.pose, 28100)
      a.send(offer, 28200)
      b.send({ type: 'answer', accept: true, invitation: b.last('challenge').invitation }, 28300)
      assert.ok(a.user.round && b.user.round)
    })

    test(`${kind} can start from idle but detects a silent ${role} during the head start`, () => {
      const { a, b, walk } = campus()
      const [silent, present] = role === 'chaser' ? [a, b] : [b, a]
      // Players standing still in free roam only update every eight seconds.
      a.send({ type: 'challenge', peer: b.id, kind }, 7900)
      const { invitation } = b.last('challenge')
      b.send({ type: 'answer', accept: true, invitation }, 8000)
      const { release } = a.last('round')
      walk.tick(8100)
      silent.send({ type: 'ping' }, 11000)
      present.move(present.user.pose, 11400)
      walk.tick(11500)
      assert.ok(a.user.round && b.user.round)
      walk.tick(11501)
      assert.ok(!a.user.round && !b.user.round)
      walk.tick(release)
      for (const player of [a, b]) {
        assert.equal(player.last('result').reason, 'Player lost connection')
        assert.equal(player.last('result').winner, null)
        assert.equal(player.events.filter((q) => q.type === 'result').length, 1)
        assert.equal(player.user.round, null)
      }
    })
  }
}

test('Declining a challenge suppresses a repeat prompt', () => {
  const { a, b } = campus()
  const m = { type: 'challenge', kind: 'tag', peer: b.id }
  a.send(m)
  b.send({ type: 'answer', accept: false, invitation: b.last('challenge').invitation })
  a.send(m, 500)
  assert.equal(b.events.filter((q) => q.type === 'challenge').length, 1)
  assert.ok(!a.user.round)
})
for (const kind of ['tag', 'hide']) {
  test(`${kind} lets each player have one outstanding challenge in either role`, () => {
    const { a, b, c } = campus()
    a.send({ type: 'challenge', peer: b.id, kind })
    const offer = b.last('challenge')
    b.send({ type: 'challenge', peer: a.id, kind }, 200)
    c.send({ type: 'challenge', peer: a.id, kind }, 210)
    idleHeartbeat(a, b, c)
    a.send({ type: 'challenge', peer: c.id, kind }, 12200)
    assert.equal(a.last('challenge'), undefined)
    assert.equal(c.last('challenge'), undefined)
    assert.match(c.last('notice').text, /busy/)
    a.send({ type: 'answer', accept: true, invitation: offer.invitation }, 12250)
    assert.equal(a.last('round'), undefined)
    b.send({ type: 'answer', accept: false, invitation: offer.invitation }, 12300)
    assert.equal(a.last('notice').text, 'Challenge declined.')
    for (const player of [a, b, c]) assert.ok(!player.user.invite && !player.user.round)
    a.send({ type: 'challenge', peer: c.id, kind }, 12400)
    c.send({ type: 'answer', accept: true, invitation: c.last('challenge').invitation }, 12500)
    assert.equal(c.last('round').peer, a.id)
  })
  test(`${kind} ignores late replies without an ID when another player has invited the runner`, () => {
    const { a, b, c } = campus()
    a.send({ type: 'challenge', peer: b.id, kind })
    a.send({ type: 'cancel', invitation: a.last('challengeSent').invitation }, 200)
    c.send({ type: 'challenge', peer: b.id, kind }, 300)
    const { invitation } = b.last('challenge')
    for (const accept of [true, false]) {
      b.send({ type: 'answer', accept }, 400)
      assert.equal(b.user.invite?.id, invitation)
      assert.equal(c.user.invite?.id, invitation)
      assert.match(b.last('notice').text, /reload/i)
      assert.ok(!b.user.round && !c.user.round)
    }
    b.send({ type: 'answer', accept: true, invitation }, 500)
    assert.equal(b.last('round').peer, c.id)
  })
  test(`${kind} limits withdrawal and acceptance to the current rematch`, () => {
    const { a, b } = campus()
    const offer = { type: 'challenge', peer: b.id, kind }
    a.send(offer)
    const old = a.last('challengeSent').invitation
    b.send({ type: 'answer', accept: false, invitation: old }, 200)
    idleHeartbeat(a, b)
    a.send(offer, 12500)
    const { invitation } = a.last('challengeSent')
    assert.notEqual(old, invitation)
    for (const stale of [old, undefined]) {
      a.send({ type: 'cancel', invitation: stale }, 12600)
      b.send({ type: 'answer', accept: true, invitation: stale }, 12700)
      assert.equal(a.user.invite?.id, invitation)
      assert.equal(b.user.invite?.id, invitation)
    }
    b.send({ type: 'answer', accept: true, invitation }, 12800)
    assert.equal(a.last('round').invitation, invitation)
    assert.equal(b.last('round').invitation, invitation)
    for (const player of [a, b]) {
      for (const stale of [old, undefined, null]) {
        player.send({ type: 'cancel', invitation: stale }, 12900)
        assert.equal(a.user.round?.invitation, invitation)
        assert.equal(b.user.round?.invitation, invitation)
      }
    }
    b.send({ type: 'cancel', invitation }, 13000)
    assert.equal(a.last('result').reason, 'Round cancelled')
  })
  test(`${kind} cannot start from a withdrawn invitation or answer for another player`, () => {
    const { a, b, c } = campus()
    a.send({ type: 'challenge', peer: b.id, kind })
    const { invitation } = b.last('challenge')
    assert.ok(invitation)
    assert.equal(a.last('challengeSent').invitation, invitation)
    a.send({ type: 'cancel', invitation }, 200)
    b.send({ type: 'answer', accept: true, invitation }, 210)
    assert.ok(!a.user.invite && !b.user.invite && !a.user.round)
    c.send({ type: 'challenge', peer: b.id, kind }, 300)
    for (const accept of [false, true]) b.send({ type: 'answer', accept, invitation }, 400)
    assert.ok(!a.user.round && !b.user.round && !c.user.round)
    b.send({ type: 'answer', accept: true, invitation: b.last('challenge').invitation }, 500)
    assert.equal(b.last('round').peer, c.id)
    b.send({ type: 'cancel', invitation }, 600)
    assert.ok(b.user.round)
    b.send({ type: 'cancel' }, 700)
    assert.ok(b.user.round)
    assert.match(b.last('notice').text, /reload/i)
    assert.equal(c.last('result'), undefined)
    b.send({ type: 'cancel', invitation: b.last('round').invitation }, 800)
    assert.equal(c.last('result').reason, 'Round cancelled')
  })
}
test('Withdrawing as the other player accepts ends that match once', () => {
  const { a, b } = campus()
  a.send({ type: 'challenge', peer: b.id, kind: 'tag' })
  const { invitation } = b.last('challenge')
  b.send({ type: 'answer', accept: true, invitation }, 200)
  a.send({ type: 'cancel', invitation }, 200)
  a.send({ type: 'cancel', invitation }, 201)
  for (const player of [a, b]) {
    assert.ok(!player.user.round)
    assert.equal(player.events.filter((event) => event.type === 'result').length, 1)
  }
})
for (const timing of ['before tick', 'after tick']) {
  test(`An invitation expires at the deadline ${timing} without consuming its replacement`, () => {
    const { a, b, c, walk } = campus()
    a.send({ type: 'challenge', peer: b.id, kind: 'tag' }, 500)
    const { invitation } = b.last('challenge')
    idleHeartbeat(a, b, c)
    if (timing === 'after tick') walk.tick(15500)
    c.send({ type: 'challenge', peer: b.id, kind: 'hide' }, 15500)
    assert.equal(a.last('notice').text, 'Challenge expired.')
    assert.equal(b.last('challenge').from, c.id)
    b.send({ type: 'answer', accept: true, invitation }, 15500)
    assert.equal(b.last('round'), undefined)
    b.send({ type: 'answer', accept: true, invitation: b.last('challenge').invitation }, 15600)
    assert.equal(b.last('round').kind, 'hide')
  })
}
for (const event of ['withdraw', 'leave', 'block', 'timeout']) {
  test(`A pending invitation clears for both players on ${event}`, () => {
    const { a, b, c, walk } = campus()
    a.send({ type: 'challenge', peer: b.id, kind: 'hide' }, 200)
    const { invitation } = b.last('challenge')
    if (event === 'withdraw') a.send({ type: 'cancel', invitation }, 300)
    if (event === 'leave') walk.leave(a.user, 'Disconnected')
    if (event === 'block') walk.blocks(a.id, [b.id])
    idleHeartbeat(b, c)
    if (event === 'timeout') walk.tick(15200)
    assert.ok(!a.user.invite && !b.user.invite)
    b.send({ type: 'answer', accept: true, invitation }, 15300)
    assert.ok(!b.user.round)
    c.send({ type: 'challenge', peer: b.id, kind: 'tag' }, 15400)
    assert.equal(b.last('challenge').from, c.id)
  })
}
for (const role of ['chaser', 'runner']) {
  test(`The other player is notified if the ${role} leaves with a challenge pending`, () => {
    const { a, b, walk } = campus()
    a.send({ type: 'challenge', peer: b.id, kind: 'tag' })
    const [leaving, staying] = role === 'chaser' ? [a, b] : [b, a]
    walk.leave(leaving.user, 'Disconnected')
    assert.equal(staying.user.invite, null)
    assert.equal(staying.last('challengeEnded').invitation, a.last('challengeSent').invitation)
    assert.match(staying.last('notice').text, /left/)
  })
}
for (const reconnect of ['disconnect', 'replace']) {
  test(`A new socket keeps the original invitation deadline after ${reconnect}`, () => {
    const { a, b, c, walk, join } = campus()
    a.move(at(1), 100)
    a.send({ type: 'challenge', peer: b.id, kind: 'tag' }, 100)
    const first = b.last('challenge').invitation
    if (reconnect === 'disconnect') walk.leave(a.user, 'Disconnected')
    const back = join('PlayerA', at(2), { id: a.id, now: 110 })
    assert.equal(back.user.pose.x, 2)
    assert.equal(b.last('challengeEnded').invitation, first)
    const offer = { type: 'challenge', peer: c.id, kind: 'hide' }
    back.move(at(2), 12000)
    c.move(at(5), 12000)
    back.send(offer, 12099)
    assert.match(back.last('notice').text, /Wait before challenging/)
    assert.equal(c.last('challenge'), undefined)
    back.send(offer, 12100)
    assert.equal(c.last('challenge').from, a.id)
    assert.notEqual(c.last('challenge').invitation, first)
  })
}
test('Reused seats have independent cooldowns and a returning player can immediately watch a board', () => {
  const { a, b, walk, join } = campus()
  const pose = { ...at(1), level: 'AQ-03', room: '3182' }
  const watch = { type: 'watch', key: 'AQ-03/3182', on: true }
  const chat = { type: 'chat', text: 'Welcome' }
  a.move(pose, 100)
  a.send(watch, 100)
  a.send(chat, 100)
  walk.leave(a.user, 'Disconnected')
  const other = join('NewPlayer', at(0), { now: 110 })
  assert.equal(other.user.slot, a.user.slot)
  other.send(chat, 110)
  assert.equal(b.last('chat').id, other.id)
  const back = join('PlayerA', pose, { id: a.id, now: 120 })
  back.send(watch, 120)
  assert.equal(back.user.watching, watch.key)
  back.send(chat, 120)
  assert.match(back.last('notice').text, /moment to reply/)
  walk.leave(back.user, 'Disconnected')
  walk.tick(1300)
  assert.equal(walk.cooldowns.get(a.id).has('chat'), false)
  walk.tick(10100)
  assert.equal(walk.cooldowns.size, 0)
})
test('Closing an empty room discards any remaining cooldowns', () => {
  const { a, b, c, walk } = campus()
  a.send({ type: 'challenge', peer: b.id, kind: 'tag' })
  walk.leave(a.user, 'Disconnected')
  assert.equal(walk.cooldowns.size, 1)
  for (const p of [b, c]) walk.leave(p.user, 'Disconnected')
  assert.equal(walk.cooldowns.size, 0)
})
for (const reconnect of ['disconnect', 'replace']) {
  test(`Repeated chat keeps its original deadline after ${reconnect}`, () => {
    const { a, b, walk, join } = campus()
    const message = { type: 'chat', text: 'See you at the pond' }
    a.send(message, 100)
    if (reconnect === 'disconnect') walk.leave(a.user, 'Disconnected')
    const back = join('PlayerA', at(0), { id: a.id, now: 2500 })
    back.send({ ...message, text: '  SEE you   at the pond ' }, 2600)
    assert.match(back.last('notice').text, /avoid repeating/)
    assert.equal(b.events.filter((e) => e.type === 'chat').length, 1)
    assert.deepEqual(back.user.messages, [])
    back.send({ type: 'chat', text: 'Or at the fountain' }, 4000)
    back.send(message, 10100)
    assert.deepEqual(
      b.events.filter((e) => e.type === 'chat').map((e) => e.at),
      [100, 4000, 10100],
    )
  })
}
test('A busy campus cannot push a sender’s repeat limit out of the report buffer', () => {
  const { a, b, join } = campus()
  const others = [b, ...['D', 'E', 'F'].map((name) => join(name, at(2)))]
  const message = { type: 'chat', text: 'Meet me here' }
  a.send(message, 100)
  for (let n = 0; n < 6; n++) {
    for (const other of others) other.send({ type: 'chat', text: 'Hello ' + n }, 300 + n * 1200)
  }
  assert.equal(a.user.messages.length, 24)
  assert.ok(a.user.messages.every((m) => m.id !== a.id))
  a.send(message, 7400)
  assert.match(a.last('notice').text, /avoid repeating/)
})
test('Replacing the only socket keeps the room live until the last player really leaves', () => {
  const { a, b, c, walk, join } = campus()
  for (const peer of [b, c]) walk.leave(peer.user, 'Disconnected')
  const pose = { ...at(3), room: '3182', level: 'AQ-03' }
  const key = 'AQ-03/3182'
  const watch = { type: 'watch', key, on: true }
  const strokes = [{ points: [0.1, 0.2], text: 'Hello', colour: '#222222', size: 0.12 }]
  a.move(pose, 100)
  a.send(watch, 100)
  a.send({ type: 'board', key, revision: null, strokes }, 100)
  a.send({ type: 'chat', text: 'Hello' }, 100)
  const revision = a.last('board').revision
  assert.ok(revision)
  const back = join('PlayerA', pose, { id: a.id, now: 200 })
  walk.leave(a.user, 'Old socket closed')
  back.send({ type: 'chat', text: 'Good morning' }, 200)
  assert.match(back.last('notice').text, /moment to reply/)
  back.send(watch, 200)
  assert.equal(back.last('board').revision, revision)
  back.send({ type: 'chat', text: 'Hello' }, 1300)
  assert.match(back.last('notice').text, /avoid repeating/)
  walk.leave(back.user, 'Disconnected')
  assert.equal(walk.boards.size, 0)
  assert.equal(walk.cooldowns.size, 0)
})
for (const transition of ['replacement', 'leave', 'slot reuse']) {
  test(`Reporting after a socket ${transition} keeps evidence only for a continuous visit`, () => {
    const { a, b, walk, join, reports } = campus()
    a.send({ type: 'chat', text: 'Remember this message' }, 200)
    assert.equal(a.last('chat').text, 'Remember this message')
    assert.deepEqual(a.user.messages, [])
    if (transition !== 'replacement') walk.leave(b.user, 'Left campus')
    const next = join('PlayerB', at(1), {
      id: transition === 'slot reuse' ? token() : b.id,
      now: 300,
    })
    assert.equal(next.user.slot, b.user.slot)
    assert.equal(next.last('chat'), undefined)
    b.send({ type: 'report', peer: a.id, reason: 'Unsafe chat' }, 400)
    assert.equal(reports.length, 0)
    next.send({ type: 'report', peer: a.id, reason: 'Unsafe chat' }, 500)
    assert.deepEqual(
      JSON.parse(reports[0][3]).messages.map((message) => message.text),
      transition === 'replacement' ? ['Remember this message'] : [],
    )
  })
}

test('Replacement keeps only recent evidence and each report includes the latest four messages', () => {
  const { a, b, join, reports } = campus()
  for (let i = 0; i < 6; i++) a.send({ type: 'chat', text: 'Hello ' + i }, 200 + 1300 * i)
  const next = join('PlayerB', at(1), { id: b.id, now: 300200 })
  assert.equal(next.user.messages.length, 5)
  next.send({ type: 'report', peer: a.id, reason: 'Harassment' }, 300500)
  assert.deepEqual(
    JSON.parse(reports[0][3]).messages.map((message) => message.text),
    ['Hello 2', 'Hello 3', 'Hello 4', 'Hello 5'],
  )
})

test('Chat ignores forged identity and enforces proximity, cooldowns, blocking and report evidence', () => {
  const { a, b, c, walk, reports } = campus()
  c.move(at(28), 200)
  const message = { type: 'chat', id: c.id, name: 'fake', text: 'See you at the pond' }
  a.send(message, 300)
  a.send(message, 301)
  assert.equal(b.last('chat').id, a.id)
  assert.equal(b.last('chat').name, 'PlayerA')
  assert.equal(b.events.filter((m) => m.type === 'chat').length, 1)
  assert.ok(!c.last('chat'))
  b.send({ type: 'report', peer: a.id, reason: 'Unsafe chat' }, 1500)
  assert.equal(JSON.parse(reports[0][3]).messages[0].text, message.text)
  walk.blocks(b.id, [a.id])
  a.send({ ...message, text: 'hello' }, 2000)
  assert.equal(b.last('chat').text, message.text)
})
test('An opt-in board checks exact room, profile, revision and payload bounds', () => {
  const { a, b, c } = campus()
  const pose = { ...at(3), room: '3182', level: 'AQ-03' }
  const key = 'AQ-03/3182'
  for (const player of [a, b, c]) {
    player.move(pose, 200)
    player.send({ type: 'watch', key, on: true }, 300)
  }
  const strokes = [{ points: [0.1, 0.2], text: 'Welcome', colour: '#222222', size: 0.12 }]
  const edit = { type: 'board', key, revision: null, strokes }
  c.send(edit, 500)
  assert.equal(a.last('board').revision, null)
  a.send(edit, 1000)
  const revision = b.last('board').revision
  assert.ok(revision)
  b.send(edit, 2000)
  assert.equal(b.last('board').revision, revision)
  b.move({ ...pose, room: '3020' }, 3000)
  b.send({ ...edit, revision }, 4000)
  assert.equal(a.last('board').revision, revision)
  a.send({ ...edit, revision, strokes: [{ points: [] }] }, 5000)
  assert.equal(a.last('board').revision, revision)
})

test('Only the editor gets a receipt, after the board snapshot or rejection', () => {
  const { a, b } = campus()
  const key = 'AQ-03/3182'
  for (const player of [a, b]) {
    player.move({ ...at(), room: '3182', level: 'AQ-03' }, 200)
    player.send({ type: 'watch', key, on: true }, 300)
  }
  const strokes = [{ points: [0.2, 0.6], colour: '#222222', size: 0.03 }]
  const edit = { type: 'board', key, revision: null, strokes, request: 1 }
  a.send(edit, 400)
  assert.equal(a.events.at(-2).type, 'board')
  assert.equal(a.events.at(-1).type, 'boardResult')
  assert.equal(a.last('boardResult').request, 1)
  assert.equal(a.last('boardResult').error, undefined)
  assert.equal(b.last('board').request, undefined)
  assert.equal(b.last('boardResult'), undefined)

  b.send(edit, 500)
  assert.equal(b.events.at(-2).type, 'board')
  assert.match(b.last('boardResult').error, /changed/)
  const revision = b.last('board').revision
  b.send({ ...edit, revision, request: 2 }, 520)
  assert.match(b.last('boardResult').error, /Wait/)
  b.send({ ...edit, revision, request: 3, strokes: [{}] }, 1500)
  assert.match(b.last('boardResult').error, /not shared/)
  assert.equal(a.last('board').revision, revision)

  b.send({ ...edit, revision, request: 4 }, 2500)
  assert.equal(b.last('boardResult').request, 4)
  assert.equal(b.last('boardResult').error, undefined)
  assert.notEqual(a.last('board').revision, revision)
  assert.equal(a.last('boardResult').request, 1)
})

test('Reports gain drawing evidence only for an opted-in viewer on this board', () => {
  const { a, b, c, reports } = campus()
  const key = 'AQ-03/3182',
    pose = { ...at(3), room: '3182', level: 'AQ-03' }
  for (const player of [a, b, c]) player.move(pose, 200)
  for (const player of [a, b]) player.send({ type: 'watch', key, on: true }, 300)
  const strokes = [{ points: [0.1, 0.2], colour: '#222222', size: 0.12 }]
  a.send({ type: 'board', key, strokes, revision: null }, 600)
  for (const player of [b, c])
    player.send({ type: 'report', peer: a.id, reason: 'Inappropriate board' }, 1000)
  assert.deepEqual(JSON.parse(reports[0][3]).board.strokes, strokes)
  assert.equal(JSON.parse(reports[1][3]).board, undefined)
  b.move(at(4), 1300)
  assert.equal(b.user.watching, null)
})
test('A block also affects later opt-ins to a drawing and duplicate messages are suppressed', () => {
  const { a, b, walk } = campus()
  const key = 'AQ-03/3182',
    pose = { ...at(3), room: '3182', level: 'AQ-03' }
  for (const player of [a, b]) player.move(pose, 200)
  a.send({ type: 'chat', text: 'Meet in the AQ' }, 250)
  a.send({ type: 'chat', text: 'Meet in THE AQ' }, 1550)
  assert.equal(b.events.filter((m) => m.type === 'chat').length, 1)
  a.send({ type: 'watch', key, on: true }, 1600)
  a.send(
    {
      type: 'board',
      key,
      strokes: [{ points: [0.1, 0.2], colour: '#222222', size: 0.12 }],
      revision: null,
    },
    1700,
  )
  walk.blocks(a.id, [b.id])
  b.send({ type: 'watch', key, on: true }, 1800)
  assert.deepEqual(b.last('board').strokes, [])
  assert.equal(b.last('board').name, undefined)
})
test('Guests can throw nearby, with bounds on rate, speed, location and audience', () => {
  const { a, b, c } = campus()
  const snow = { type: 'throw', kind: 'snow', velocity: [1, 2, 10], origin: [99, 99, 99] }
  b.move({ ...at(2), level: 'AQ-03' }, 200)
  c.send(snow, 300)
  assert.equal(b.last('throw'), undefined)
  assert.deepEqual(a.last('throw').origin, [5, 1.55, 0])
  c.send(snow, 301)
  c.send({ ...snow, kind: 'unknown' }, 1200)
  c.send({ ...snow, velocity: [2, 3, 128] }, 1900)
  assert.equal(a.events.filter((m) => m.type === 'throw').length, 1)
})

// The chaser can still be walking when the runner accepts. The last
// sample on the server is not necessarily where the countdown held them.
function movingStart(kind = 'tag') {
  const { walk, a, b } = campus()
  a.send({ type: 'challenge', kind, peer: b.id, syncStart: true }, 100)
  const { invitation } = b.last('challenge')
  a.move({ ...at(-1), speed: 3 }, 300)
  b.send({ type: 'answer', invitation, accept: true, syncStart: true }, 520)
  const hold = (player, x, now) => player.send({ type: 'hold', invitation, pose: at(x) }, now)
  return { walk, a, b, hold, invitation, start: a.last('round').start }
}

for (const kind of ['tag', 'hide']) {
  test(`${kind} holds each player where the countdown reached them`, () => {
    const { a, b, hold, invitation, start } = movingStart(kind)
    assert.equal(a.last('round').syncStart, true)
    assert.equal(b.last('round').syncStart, true)
    // A sample sent before receiving the round arrives after acceptance.
    a.move({ ...at(-1.78), speed: 3 }, 535)
    a.send({ type: 'hold', invitation: invitation + 'old', pose: at(26) }, 538)
    assert.equal(a.user.pose.x, -1)
    hold(a, -1.82, 544)
    hold(b, 1.9, 547)
    assert.equal(a.user.pose.x, -1.82)
    assert.equal(b.user.pose.x, 1.9)
    a.move(at(-1.82), start - 1)
    b.move(at(1.9), start - 1)
    assert.equal(a.last('result'), undefined)
    // A duplicate confirmation cannot move the chaser during the head start.
    hold(a, -3, start)
    assert.equal(a.user.pose.x, -1.82)
    a.move(at(-3), start + 150)
    assert.equal(b.last('result').reason, 'Moved before the start')
    assert.equal(a.last('result').reason, 'Moved before the start')
    hold(a, -5, start + 200)
    assert.equal(a.user.pose.x, -3)
  })
}

test('A hold replaces a compact walking sample and leaves the full sprint budget at release', () => {
  const { a, b, hold, start, walk } = movingStart()
  const { release } = a.last('round')
  const step = (player, x, now) => player.send(['p', packPose({ ...at(x), speed: 7 })], now)
  step(a, -2.1, 530)
  hold(a, -3, 540)
  hold(b, 1, 550)
  assert.equal(a.user.pose.x, -3)
  step(a, -3, start - 1)
  step(b, 1, start - 1)
  walk.tick(start)
  step(b, 1.87, start + 100)
  for (let i = 1; i <= 4; i++) {
    step(a, -3, start + i * 1000 - 40)
    step(b, 1.87 + i * 5, start + i * 1000)
    walk.tick(start + i * 1000)
  }
  step(a, -4.3, release + 50)
  walk.tick(release + 50)
  assert.equal(a.last('result'), undefined)
  assert.equal(a.user.pose.x, -4.3)
})

test('A player cannot use the countdown to teleport or withhold their starting position', () => {
  const far = movingStart()
  far.hold(far.a, 32, 540)
  assert.equal(far.b.last('result').reason, 'Fast travel interrupted the round')
  const late = movingStart()
  late.hold(late.b, 1, 600)
  late.a.move(at(-1), late.start - 1)
  late.walk.tick(late.start)
  assert.equal(late.b.last('result').reason, 'Player lost connection')
})

test('The starting position can be confirmed alongside a player on an older client', () => {
  const { a, b } = campus()
  a.send({ type: 'challenge', kind: 'tag', peer: b.id }, 100)
  const { invitation } = b.last('challenge')
  b.send({ type: 'answer', invitation, accept: true, syncStart: true }, 500)
  b.send({ type: 'hold', invitation, pose: at(2) }, 530)
  assert.equal(b.user.pose.x, 2)
  assert.equal(a.last('result'), undefined)
  a.move(at(-0.6), 600)
  assert.equal(b.last('result').reason, 'Moved before the start')
})

test('Small repeated steps cannot escape the pre-race hold or accumulate teleport distance', () => {
  for (const early of [true, false]) {
    const { a, b, start } = campus()
    const { release } = start()
    for (let i = 1; i <= 8; i++) a.move(at(-i * (early ? 0.22 : 0.78)), (early ? 500 : release) + i * 60)
    assert.equal(a.last('result').winner, null)
    assert.equal(
      b.last('result').reason,
      early ? 'Moved before the start' : 'Fast travel interrupted the round',
    )
  }
})
test('A sprint with unevenly spaced packets stays in play', () => {
  const { a, start } = campus()
  const { release } = start()
  for (let i = 1; i <= 45; i++) a.move(at(-i * 0.672), release + i * 100 + (i % 2 ? 40 : 0))
  assert.ok(a.user.round)
  assert.equal(a.last('result'), undefined)
})

test('Blocking removes a live drawing and prevents redisplay after the artist leaves', () => {
  const { a, b, c, walk } = campus()
  const key = 'AQ-03/3182',
    pose = { ...at(3), room: '3182', level: 'AQ-03' }
  for (const player of [a, b, c]) {
    player.move(pose, 200)
    player.send({ type: 'watch', key, on: true }, 300)
  }
  const strokes = [{ points: [0.12, 0.4], colour: '#ff0000', size: 0.025 }]
  a.send({ type: 'board', key, strokes, revision: null }, 600)
  assert.deepEqual(b.last('board').strokes, strokes)
  walk.blocks(a.id, [b.id])
  assert.deepEqual(b.last('board').strokes, [])
  walk.leave(a.user, 'done')
  b.send({ type: 'watch', key, on: true }, 1300)
  assert.deepEqual(b.last('board').strokes, [])
  assert.deepEqual(c.last('board').strokes, strokes)
  assert.ok(!JSON.stringify(c.last('board')).includes(b.id))
  for (const player of [b, c]) player.move(pose, 900998)
  walk.tick(901000)
  assert.equal(c.last('board').revision, null)
  assert.deepEqual(c.last('board').strokes, [])
})

function sharedClassroom() {
  const world = campus()
  const { a, b, c } = world
  const pose = { ...at(3), room: '3182', level: 'AQ-03' }
  const key = 'AQ-03/3182'
  const watch = { type: 'watch', key, on: true }
  for (const player of [a, b, c]) {
    player.move(pose, 200)
    player.send(watch, 300)
  }
  const strokes = [{ points: [0.12, 0.4], colour: '#ff0000', size: 0.025 }]
  const edit = { type: 'board', key, strokes, revision: null }
  a.send(edit, 600)
  const revision = b.last('board').revision
  assert.ok(revision)
  return { ...world, pose, watch, edit, revision }
}

for (const timing of ['away', 'back', 'replaced']) {
  test('Drawings respect updated blocks when the artist is ' + timing, () => {
    const { a, b, c, walk, join, pose, watch, edit, revision } = sharedClassroom()
    if (timing !== 'replaced') walk.leave(a.user, 'disconnected')
    if (timing === 'away') walk.blocks(a.id, [b.id])
    else join('PlayerA', pose, { id: a.id, now: 1000, blocked: [b.id] })
    const hidden = { type: 'board', key: watch.key, revision: null, unavailable: true, strokes: [] }
    assert.deepEqual(b.last('board'), hidden)
    b.send(watch, 1200)
    assert.deepEqual(b.last('board'), hidden)
    b.send({ ...edit, revision }, 1300)
    b.send(edit, 2400)
    assert.equal(walk.boards.get(watch.key).packet.revision, revision)
    assert.equal(c.last('board').id, a.id)
    assert.deepEqual(c.last('board').strokes, edit.strokes)
    walk.blocks(a.id, [])
    assert.equal(b.last('board').revision, revision)
    b.send({ ...edit, revision }, 3500)
    assert.equal(c.last('board').id, b.id)
  })
}

test('An editor who blocks the artist cannot resubmit the hidden drawing', () => {
  const { a, b, c, walk, edit, revision } = sharedClassroom()
  walk.blocks(b.id, [a.id])
  assert.equal(b.last('board').unavailable, true)
  b.send({ ...edit, revision }, 1200)
  assert.equal(c.last('board').id, a.id)
  assert.equal(b.last('board').revision, null)
  walk.blocks(b.id, [])
  assert.equal(b.last('board').revision, revision)
})

test('Only drawings by departed artists need a directory check', async () => {
  const { a, b, c, walk, watch } = sharedClassroom()
  await walk.checkDrawings(b.user, () => assert.fail('Artist is still here'))
  walk.leave(a.user, 'done')
  await walk.checkDrawings(b.user, (artists) => {
    assert.deepEqual(artists, [a.id])
    return [a.id]
  })
  b.send(watch, 1300)
  assert.equal(b.last('board').unavailable, true)
  c.send(watch, 1300)
  assert.equal(c.last('board').id, a.id)
  await walk.checkDrawings(b.user, () => [])
  b.send(watch, 1900)
  assert.equal(b.last('board').id, a.id)
})

for (const event of ['block', 'artist rejoin', 'viewer replacement']) {
  test('An earlier drawing lookup cannot undo a later ' + event, async () => {
    const { a, b, walk, join, pose, watch } = sharedClassroom()
    walk.leave(a.user, 'disconnected')
    const lookup = Promise.withResolvers()
    const pending = walk.checkDrawings(b.user, () => lookup.promise)
    let viewer = b
    if (event === 'block') walk.blocks(a.id, [b.id])
    if (event === 'artist rejoin') join('PlayerA', pose, { id: a.id, blocked: [b.id], now: 1200 })
    if (event === 'viewer replacement') {
      viewer = join('PlayerB', pose, { id: b.id, now: 1200 })
      await walk.checkDrawings(viewer.user, () => [a.id])
    }
    lookup.resolve([])
    await pending
    viewer.send(watch, 1600)
    assert.equal(viewer.last('board').unavailable, true)
  })
}
