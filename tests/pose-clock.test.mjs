import { test } from 'node:test'
import assert from 'node:assert/strict'
import { poseInterval } from '../src/pose-clock.js'

test('Straight walks need fewer updates than turns or chases', () => {
  const walk = { speed: 3, a: 0, air: 0, level: '', mode: 0, room: '', wave: 0, ride: 0 }
  assert.equal(poseInterval(walk, walk), 340)
  assert.equal(poseInterval(walk, walk, { competing: true }), 100)
  for (const change of [
    { speed: 0 },
    { a: 0.5 },
    { air: 0.5 },
    { level: 'AQ-03' },
    { room: '3182' },
    { ride: 1 },
    { wave: 1 },
  ])
    assert.equal(poseInterval(walk, { ...walk, ...change }), 100)
})

test('A player waiting alone sends only heartbeats and changes of room', () => {
  const pose = { speed: 2, a: 0, level: '', room: '' }
  assert.equal(poseInterval(pose, { ...pose, speed: 6, a: 1 }, { alone: true }), 5500)
  assert.equal(poseInterval(pose, { ...pose, level: 'AQ-03' }, { alone: true }), 100)
  assert.equal(poseInterval(pose, { ...pose, room: '3182' }, { alone: true }), 100)
})
