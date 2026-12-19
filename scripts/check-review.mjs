import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import { Player, site } from './online-client.mjs'

if (!['127.0.0.1', 'localhost'].includes(new URL(site).hostname))
  throw Error('Only run against a local test Worker.')
const invoke = promisify(execFile)
async function review(action, id) {
  const args = ['scripts/moderate.mjs', action]
  if (id) args.push(String(id))
  const { stdout } = await invoke(process.execPath, args)
  return JSON.parse(stdout)
}
const a = new Player(),
  b = new Player()
try {
  const { room } = await a.enter({ mode: 'create' })
  await b.enter({ mode: 'private', room })
  await delay(250)
  b.send({ type: 'report', peer: a.identity.id, reason: 'Harassment' })
  for (let i = 0; i < 50 && !b.messages.some((m) => m.text?.includes('Report sent')); i++)
    await delay(60)
  const rows = (await review('reports')).rows
  const report = rows.find((row) => row.subject === a.identity.id)
  assert.equal(report.reason, 'Harassment')
  assert.deepEqual(report.evidence, { messages: [] })
  assert.ok((await review('suspend', report.id)).ok)
  assert.equal((await a.post('join', { mode: 'public' })).status, 403)
  assert.equal(a.closed, 4003)
  assert.ok((await review('restore', report.id)).ok)
  assert.equal((await a.post('profile')).status, 200)
  assert.ok((await review('dismiss', report.id)).ok)
  assert.ok(!(await review('reports')).rows.some((q) => q.id === report.id))
  const client = new Player()
  assert.equal(
    (await client.post('events', { events: ['ready', 'runtime', 'private data', 'runtime'] })).status,
    200,
  )
  assert.equal(client.cookie, '')
  const metrics = (await review('metrics')).rows
  assert.ok(metrics.some((m) => m.event === 'runtime'))
  assert.ok(!metrics.some((m) => m.event === 'private data'))
  for (const row of metrics) assert.deepEqual(Object.keys(row).sort(), ['count', 'day', 'event'])
  console.log(
    'Review, suspension, session removal, restoration, dismissal, and anonymous event schema passed',
  )
} finally {
  a.leave()
  b.leave()
}
