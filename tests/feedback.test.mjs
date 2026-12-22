import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Feedback, validateFeedback } from '../server/feedback.js'

const day = 86400000
const store = () => {
  const db = new DatabaseSync(':memory:')
  return new Feedback((sql, ...args) => db.prepare(sql).all(...args))
}
test('Feedback stores only the volunteered fields and receipt, even with optional fields blank', () => {
  const feedback = store()
  assert.deepEqual(feedback.submit({ rating: 5 }, 100), { ok: true })
  assert.deepEqual(
    { ...feedback.list().rows[0] },
    { rating: 5, topic: '', device: '', note: '', id: 1, created: 100 },
  )
  const input = { rating: 3, topic: 'campus', device: 'phone', note: ' AQ 3182\n  is missing an exit.' }
  assert.deepEqual(validateFeedback(input), { ...input, note: 'AQ 3182 is missing an exit.' })
})
test('Reject invalid scores, unexpected tracking fields and sensitive contact details', () => {
  for (const change of [
    { rating: 0 },
    { rating: '2' },
    { rating: 5.5 },
    { rating: 6 },
    { topic: 'constructor' },
    { device: 'toString' },
    { device: null },
    { profile: 'guest' },
    { note: 'a'.repeat(281) },
    { note: 'sfu＠example.ca' },
    { note: '604 555 1234' },
    { note: '<img>' },
    { note: 'https://example.org' },
    { note: 'ID 301012345' },
    { note: '\u202eabc' },
    { note: [] },
  ])
    assert.equal(validateFeedback({ rating: 4, ...change }).status, 400)
  assert.equal(validateFeedback({ rating: 4, note: 'a'.repeat(280) }).note.length, 280)
})
test('Paginated operator feedback, early removal, expiry and daily budget', () => {
  const feedback = store()
  for (let i = 0; i < 1500; i++) assert.equal(feedback.submit({ rating: 4 }, i).ok, true)
  const page = feedback.list()
  assert.equal(page.rows.length, 100)
  assert.equal(page.nextBefore, 1401)
  assert.equal(feedback.list(page.nextBefore).rows[0].id, 1400)
  assert.equal(feedback.remove(1500).ok, true)
  assert.equal(feedback.remove(1500).status, 404)
  assert.equal(feedback.list(-5).status, 400)
  assert.equal(feedback.submit({ rating: 4 }, 4000).status, 429)
  assert.equal(feedback.submit({ rating: 4 }, day).ok, true)
  feedback.cleanup(14 * day + 2000)
  assert.equal(feedback.list().rows.length, 1)
  assert.equal(feedback.list().nextBefore, null)
  feedback.cleanup(15 * day + 1)
  assert.equal(feedback.list().rows.length, 0)
})
