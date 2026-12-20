import assert from 'node:assert/strict'
import test from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { readAsset } from '../src/asset-stream.js'

const transfer = { idleMs: 15000 }

test('a room can take longer than 15 seconds while its download makes progress', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const stream = new TransformStream()
  const writer = stream.writable.getWriter()
  let signal
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    signal = options.signal
    return new Response(stream.readable)
  })
  const response = await readAsset('/rooms', transfer)
  const text = response.text()
  for (const part of ['cam', 'p', 'us']) {
    t.mock.timers.tick(11000)
    await writer.write(new TextEncoder().encode(part))
    await setImmediate()
    assert.equal(signal.aborted, false)
  }
  await writer.close()
  assert.equal(await text, 'campus')
  await setImmediate()
  t.mock.timers.tick(20000)
  assert.equal(signal.aborted, false)
})

test('the idle deadline covers a stalled connection before headers', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  t.mock.method(
    globalThis,
    'fetch',
    (url, { signal }) =>
      new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason))),
  )
  const result = readAsset('/rooms', transfer)
  t.mock.timers.tick(15000)
  await assert.rejects(result, { name: 'AbortError' })
})

test('a stalled room body fails instead of leaving the travel dialog open', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const source = new ReadableStream({ start: (sink) => sink.enqueue(new Uint8Array([3])) })
  t.mock.method(globalThis, 'fetch', async () => new Response(source))
  const response = await readAsset('/rooms', transfer)
  const reader = response.body.getReader()
  assert.equal((await reader.read()).value[0], 3)
  const next = reader.read()
  t.mock.timers.tick(15000)
  await assert.rejects(next, { name: 'AbortError' })
})

test('an errored body releases the idle timer and preserves the original error', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let signal
  const source = new ReadableStream({ start: (sink) => sink.error(Error('lost connection')) })
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    signal = options.signal
    return new Response(source)
  })
  const response = await readAsset('/rooms', transfer)
  await assert.rejects(response.text(), /lost connection/)
  await setImmediate()
  t.mock.timers.tick(20000)
  assert.equal(signal.aborted, false)
})
