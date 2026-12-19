import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { readFile, rm, stat, rmdir } from 'node:fs/promises'
import { dirname } from 'node:path'
import assert from 'node:assert/strict'

if (!['127.0.0.1', 'localhost'].includes(new URL(process.env.CAMPUS_SITE).hostname))
  throw Error('Only run against a local Worker.')
const invoke = promisify(execFile)
async function review(...args) {
  const { stdout } = await invoke(process.execPath, ['scripts/moderate.mjs', ...args.map(String)])
  return JSON.parse(stdout)
}
const board = (await review('reports')).rows.find((r) => r.reason === 'Inappropriate board')
assert.equal(board.evidence.board.key, 'AQ-03/3182')
assert.equal(board.evidence.board.strokeCount, 1)
assert.ok(!JSON.stringify(board.evidence.board).includes('Meet in AQ 3182'))
const { file } = await review('board', board.id)
try {
  const png = await readFile(file)
  assert.equal(png.toString('ascii', 1, 4), 'PNG')
  assert.ok(png.length > 6000)
  if (process.platform !== 'win32') assert.equal((await stat(file)).mode & 0o077, 0)
} finally {
  await rm(file)
  await rmdir(dirname(file))
}
assert.ok((await review('dismiss', board.id)).ok)
await assert.rejects(review('board', board.id), /Review failed \(404\)/)
console.log('Private board report, rendering and dismissal passed')
