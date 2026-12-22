import { test } from 'node:test'
import assert from 'node:assert/strict'
import { displayName, moderated, drawing, nearby, allow } from '../server/rules.js'
import { cleanPose } from '../src/party-protocol.mjs'
for (const value of ['', 'Moderator', 'Staff01', '123', '<a>', 'a'.repeat(16), null, {}, 'sh1t']) {
  test('Reject unsafe name ' + String(value), () => assert.equal(displayName(value), null))
}
test('Allow classroom numbers and names', () => {
  assert.equal(displayName(' Cedar_87 '), 'Cedar_87')
  assert.equal(moderated('Meet  at AQ 3182?'), 'Meet at AQ 3182?')
})
for (const bad of [
  'https://example.com',
  '<img src=x>',
  '555-555-5555',
  'K.Y.S.',
  'hi\u0000',
  'a'.repeat(141),
]) {
  test('Reject unsafe chat ' + bad, () => assert.equal(moderated(bad), null))
}
test('Rebuild and bound remote board entries', () => {
  const line = { points: [0.1, 0.3, 1, 0], colour: '#ffaa66', size: 0.02 }
  assert.deepEqual(drawing([{ ...line, extra: 1 }]), [line])
  for (const bad of [
    null,
    { ...line, size: -1 },
    { ...line, points: [0] },
    { ...line, points: [0, 2] },
    { ...line, points: [0, 0], text: '<b>' },
  ])
    assert.equal(drawing([bad]), null)
})
test('Nearby messages cannot cross a wall into another classroom or level', () => {
  const a = { x: 1, y: 0, z: 3, level: 'AQ-03', room: '3182' }
  assert.ok(nearby(a, { ...a, x: 2 }, 15))
  for (const edit of [{ x: 30 }, { room: '3181' }, { level: 'AQ-04' }])
    assert.ok(!nearby(a, { ...a, ...edit }, 15))
})
test('Separate cooldowns', () => {
  const user = { next: new Map() }
  assert.ok(allow(user, 'chat', 1000, 1000))
  assert.ok(!allow(user, 'chat', 1001, 1000))
  assert.ok(allow(user, 'invite', 1001, 1000))
  assert.ok(allow(user, 'chat', 2000, 1000))
})
test('Validate extended poses and support legacy LAN packets', () => {
  const pose = {
    x: 0,
    y: 0,
    z: 0,
    a: 0,
    look: 0,
    stride: 0,
    speed: 0,
    tilt: 0,
    air: 0,
    level: '',
    room: '',
    mode: 0,
    wear: [1, 0, 0, 0, 0, 0],
    wave: 0,
  }
  assert.ok(cleanPose(pose))
  assert.equal(cleanPose({ ...pose, ride: 9 }), null)
  assert.equal(cleanPose({ ...pose, emote: 'user text' }), null)
  assert.equal(cleanPose({ ...pose, ride: 1, level: 'AQ-03' }), null)
  assert.ok(cleanPose({ ...pose, ride: 2, wear: [1, 0, 0, 0, 0, 0, 1, 2] }))
  assert.ok(cleanPose({ ...pose, wear: [1, 0, 0, 0, 0, 0, 1, 2, 3, 3] }))
  assert.equal(cleanPose({ ...pose, wear: [1, 0, 0, 0, 0, 0, 1, 2, 4, 3] }), null)
})

test('Names stay distinct from guest tags and filters allow ordinary conversation', () => {
  assert.equal(displayName('mApLe'), null)
  for (const text of [
    'Hi. Meet in the AQ?',
    'I’ll take the SkyTrain.',
    'Grape soda?',
    'First lecture at 10. See you there!',
  ])
    assert.equal(moderated(text), text)
  for (const text of ['k y s', 'ｗｗｗ.ｅｘａｍｐｌｅ.ｏｒｇ', 'Name＠example.com'])
    assert.equal(moderated(text), null)
})
