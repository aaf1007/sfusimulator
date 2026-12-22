import assert from 'node:assert/strict'
import { test } from 'node:test'
import { boardPreview, sharedMark } from '../src/board-preview.js'

const label = (text) => ({ colour: '#aabbcc', size: 0.095, text, points: [0.05, 0.09] })
const first = label('Lecture')
const line = { colour: '#222222', size: 0.013, points: [0.175445, 0.3, 0.52, 0.44] }
const mine = label('Notes')
const peer = label('Break')
const base = [first, line]

for (const [action, draft, kept] of [
  ['Add', [...base, mine], base],
  ['Undo', [first, mine], [first]],
  ['Clear', [mine], []],
  ['Undo without drawing', [first], [first]],
]) {
  test(action + ' preserves concurrent additions and the latest projection screen setting', () => {
    const latest = { strokes: [...base, peer].map(sharedMark), raised: false }
    const preview = boardPreview(base, draft, latest)
    const added = draft.includes(mine) ? [mine] : []
    assert.deepEqual(preview.strokes, [...kept.map(sharedMark), peer, ...added])
    assert.equal(preview.raised, false)
    assert.match(preview.error, /review/i)
    assert.deepEqual(latest.strokes, [...base, peer].map(sharedMark))
  })
}

test('Clearing an old drawing cannot erase a peer’s replacement or a reordered mark', () => {
  for (const replacement of [[peer], [line, first], [first], [first, { ...line, colour: null }]]) {
    const strokes = replacement.map(sharedMark)
    const preview = boardPreview(base, [mine], { strokes, raised: true })
    assert.deepEqual(preview.strokes, [...strokes, mine])
    assert.match(preview.error, /redo any removals/)
    assert.equal(preview.raised, true)
  }
})

test('Reviewing a second update keeps the draft once and respects the earlier undo', () => {
  const current = [...base, peer].map(sharedMark)
  const review = boardPreview(base, [first, mine], { strokes: current, raised: false })
  const next = label('Seminar')
  const latest = { strokes: [...current, next].map(sharedMark), raised: true }
  const repeated = boardPreview(current, review.strokes, latest)
  assert.deepEqual(repeated.strokes, [first, peer, next, mine])
  assert.equal(repeated.raised, true)
})
