import { test } from 'node:test'
import assert from 'node:assert/strict'
import { adaptiveResolution, pixelRatio } from '../src/resolution.js'

test('Sustained slow frames resize the scene. Long suspensions and the odd dropped frame do not.', () => {
  const controller = adaptiveResolution()
  for (let i = 0; i < 20; i++) assert.equal(controller.sample(3000), false)
  for (let i = 0; i < 100; i++) controller.sample(i === 10 ? 180 : 16)
  assert.equal(controller.scale, 1)
  for (let i = 0; i < 160; i++) controller.sample(70)
  assert.equal(controller.scale, 0.65)
  for (let i = 0; i < 290; i++) controller.sample(16)
  assert.equal(controller.scale, 0.65)
  for (let i = 0; i < 2100; i++) controller.sample(16)
  assert.equal(controller.scale, 1)
  for (let i = 0; i < 120; i++) controller.sample(40)
  assert.ok(controller.scale < 1)
  controller.reset()
  assert.equal(controller.scale, 1)
})

for (const [quality, cap] of [
  ['Performance', 920000],
  ['Balanced', 2140000],
  ['High', 4200000],
]) {
  test(quality + ' bounds drawing buffer size on phones and large monitors', () => {
    for (const [width, height, density] of [
      [390, 844, 3],
      [5120, 2880, 2],
      [1366, 768, 1],
    ]) {
      const ratio = pixelRatio({ width, height, density, quality })
      assert.ok(ratio <= density)
      assert.ok(width * height * ratio ** 2 <= cap + 0.01)
    }
  })
}
