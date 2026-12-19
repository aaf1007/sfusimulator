import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gravity, snowVelocity, shotVelocity } from '../src/throws.js'

const player = { x: 0, y: 2, z: 0, yaw: 0, pitch: 0 }
const heightAt = (velocity, distance) => {
  const [x, y, z] = velocity
  const t = distance / Math.hypot(x, z)
  return player.y + 1.55 + y * t - (gravity * t * t) / 2
}

for (const [view, height, offset] of [
  ['first person', 1.66, 0],
  ['third person', 1.27, 4],
]) {
  test('Snowballs converge on the reticle in ' + view, () => {
    for (const distance of [2, 5, 11, 18, 23]) {
      const aim = player.y + 1.03
      const pitch = Math.atan2(aim - player.y - height, distance)
      const eye = { x: 0, y: player.y + height - offset * Math.tan(pitch), z: offset }
      const velocity = snowVelocity({
        player: { ...player, pitch },
        eye,
        others: [{ pose: { x: 0, y: 2, z: -distance } }],
      })
      assert.ok(Math.abs(Math.hypot(...velocity) - 17) < 0.001)
      assert.ok(Math.abs(heightAt(velocity, distance) - aim) < 0.001)
    }
  })
}
test('An off-centre player or another floor never changes a throw', () => {
  const eye = { x: 0, y: 3.61, z: 0 }
  const others = [{ pose: { x: 0.94, y: 2, z: -4 } }, { pose: { x: 0, y: 2, z: -5, level: 'AQ-03' } }]
  assert.deepEqual(snowVelocity({ player, eye, others }), snowVelocity({ player, eye }))
  for (const pitch of [-1.52, 1.47]) {
    assert.ok(snowVelocity({ player: { ...player, pitch }, eye }).every(Number.isFinite))
  }
})
test('The centre of the power meter sends the ball through the rim', () => {
  for (const distance of [1, 4.23, 8, 14.5]) {
    const hoop = { x: 0, y: 5.05, z: -distance }
    const velocity = shotVelocity(player, hoop, 0.5)
    assert.ok(Math.abs(heightAt(velocity, distance) - hoop.y) < 0.001)
    assert.ok(Math.hypot(...velocity) < 27)
  }
})
