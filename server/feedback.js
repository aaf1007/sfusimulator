import { topics, devices, noteLimit } from '../src/feedback-schema.mjs'
import { failure } from './rules.js'

const day = 86400000
const limit = 1500
const keys = new Set(['rating', 'topic', 'device', 'note'])
function validChoice(choices, value) {
  return typeof value === 'string' && (value === '' || Object.hasOwn(choices, value))
}

export function validateFeedback(input) {
  if (!input || typeof input !== 'object' || Object.keys(input).some((key) => !keys.has(key)))
    return failure('Use the feedback form.')
  const { rating, topic = '', device = '', note = '' } = input
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return failure('Choose a rating from 1 to 5.')
  if (!validChoice(topics, topic) || !validChoice(devices, device))
    return failure('Choose a topic or device from the list.')
  if (typeof note !== 'string' || note.length > noteLimit)
    return failure('Keep your note within ' + noteLimit + ' characters.')
  const message = note.normalize('NFKC').trim().replace(/\s+/gu, ' ')
  if (
    message.length > noteLimit ||
    /[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069<>@]|https?:|www\.|\b[a-z\d-]+\.(?:com|ca|net|org|dev|io|app|gg)\b|(?:\d[\s()+.-]*){7}/iu.test(
      message,
    )
  )
    return failure('Remove links, contact details, long numbers and markup from your note.')
  return { rating, topic, device, note: message }
}

// Feedback is separate from accounts and diagnostics. Never attach a
// session, IP, room code, user agent, URL or player location to a response.
export class Feedback {
  constructor(query) {
    this.query = query
    query(
      'CREATE TABLE IF NOT EXISTS feedback (id INTEGER PRIMARY KEY AUTOINCREMENT, created INTEGER, rating INTEGER, topic TEXT, device TEXT, note TEXT)',
    )
    query('CREATE INDEX IF NOT EXISTS feedback_age ON feedback(created)')
    query('CREATE TABLE IF NOT EXISTS feedback_daily (day INTEGER PRIMARY KEY, count INTEGER)')
  }
  submit(body, now) {
    const reply = validateFeedback(body)
    if (reply.error) return reply
    const accepted = this.query(
      'INSERT INTO feedback_daily VALUES(?,1) ON CONFLICT(day) DO UPDATE SET count=count+1 WHERE count<? RETURNING count',
      Math.floor(now / day),
      limit,
    )
    if (!accepted.length) return failure('Feedback is full for today. Please try again tomorrow.', 429)
    this.query(
      'INSERT INTO feedback (created,rating,topic,device,note) VALUES (?,?,?,?,?)',
      now,
      reply.rating,
      reply.topic,
      reply.device,
      reply.note,
    )
    return { ok: true }
  }
  list(before = Number.MAX_SAFE_INTEGER) {
    if (!Number.isSafeInteger(before) || before <= 0) return failure('Invalid feedback number.')
    const rows = this.query('SELECT * FROM feedback WHERE id<? ORDER BY id DESC LIMIT 101', before)
    const more = rows.length > 100
    if (more) rows.pop()
    return { rows, nextBefore: more ? rows.at(-1).id : null }
  }
  remove(id) {
    if (!Number.isSafeInteger(id) || id <= 0) return failure('Provide a feedback number.')
    const rows = this.query('DELETE FROM feedback WHERE id=? RETURNING id', id)
    return rows.length ? { ok: true } : failure('No such response.', 404)
  }
  cleanup(now) {
    this.query('DELETE FROM feedback WHERE created<?', now - 14 * day)
    this.query('DELETE FROM feedback_daily WHERE day<?', Math.floor(now / day))
  }
}
