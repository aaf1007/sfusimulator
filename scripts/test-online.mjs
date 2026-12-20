// Use a new local SQLite directory and a test-only moderator key. Never
// send fake traffic, create passkeys or suspend accounts on a public site.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { request } from 'playwright'
import { createServer } from 'node:net'
import { mkdtemp, rm, cp, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

async function unusedPort() {
  const server = createServer()
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const port = server.address().port
  server.close()
  await once(server, 'close')
  return port
}

const port = await unusedPort()
const secure = process.argv.includes('--https')
const capacityTest = process.argv.includes('--capacity')
const loadTest = process.argv.includes('--load')
// These settings apply only to this isolated, loopback-only fixture.
const admission = capacityTest
  ? ['--var', 'MAX_ONLINE_PLAYERS:4', '--var', 'MAX_ACTIVE_ROOMS:2']
  : loadTest
    ? ['--var', 'MAX_ONLINE_PLAYERS:1000', '--var', 'MAX_ACTIVE_ROOMS:125']
    : []
const protocol = secure ? 'https' : 'http'
const origin = protocol + '://127.0.0.1:' + port
const key = crypto.randomUUID()
const path = await mkdtemp(join(tmpdir(), 'sfu-fixture-'))
const env = { ...process.env, CAMPUS_SITE: origin, MODERATOR_KEY: key, WRANGLER_SEND_METRICS: 'false' }
// A development reload closes sockets. Take a fixed snapshot of the
// build and its imports, independent of edits in the working directory.
for (const source of [
  'server',
  'src/feedback-schema.mjs',
  'src/party-protocol.mjs',
  'src/pose-stream.mjs',
  'src/pose-clock.js',
  'src/walking-grid.mjs',
  'wrangler.jsonc',
  'dist-online',
  'package.json',
])
  await cp(source, join(path, source), { recursive: true })
await symlink(resolve('node_modules'), join(path, 'node_modules'), 'junction')
const worker = spawn(
  process.execPath,
  [
    resolve('node_modules/wrangler/bin/wrangler.js'),
    'dev',
    '--local',
    '--local-protocol',
    protocol,
    '--port',
    String(port),
    '--ip',
    '127.0.0.1',
    '--inspector-port',
    String(await unusedPort()),
    '--persist-to',
    join(path, 'state'),
    '--log-level',
    'error',
    '--show-interactive-dev-session=false',
    '--var',
    'MODERATOR_KEY:' + key,
    ...admission,
  ],
  { cwd: path, env, stdio: ['ignore', 'inherit', 'inherit'] },
)
const done = once(worker, 'exit')
let current
const stop = () => {
  current?.kill()
  worker.kill()
}
process.once('SIGINT', stop)
process.once('SIGTERM', stop)
async function ready() {
  const deadline = Date.now() + 45000
  // Wrangler uses a self-signed certificate on this private test origin.
  const probe = await request.newContext({ baseURL: origin, ignoreHTTPSErrors: secure })
  try {
    while (Date.now() < deadline && worker.exitCode === null) {
      try {
        const check = await probe.post('/api/rooms', {
          headers: { Origin: origin },
          data: {},
          timeout: 1600,
          maxRedirects: 0,
        })
        if (check.ok() && (await check.json()).total === 0) return
      } catch {}
      await delay(180)
    }
    throw Error('Wrangler did not start a clean local Worker.')
  } finally {
    await probe.dispose()
  }
}
async function check(script, ...options) {
  current = spawn(process.execPath, ['scripts/' + script + '.mjs', ...options], {
    env,
    stdio: 'inherit',
  })
  const [code] = await once(current, 'exit')
  current = null
  if (code !== 0) throw Error(script + ' failed')
}
try {
  await ready()
  if (secure) await check('check-hosted')
  else if (process.argv.includes('--smoke')) await check('check-release')
  else if (process.argv.includes('--invite')) await check('check-friends', '--online')
  else if (process.argv.includes('--feedback')) await check('check-feedback')
  else if (capacityTest) await check('check-capacity')
  else if (loadTest) await check('load-campus')
  else if (process.argv.includes('--webkit')) await check('check-webkit')
  else if (process.argv.includes('--streaming')) await check('check-streaming')
  else if (process.argv.includes('--performance')) await check('check-performance')
  else {
    for (const script of [
      'check-online',
      'check-review',
      'check-hosted',
      'check-streaming',
      'check-board-review',
      'check-public',
      'check-feedback',
    ])
      await check(script)
    await check('check-friends', '--online')
  }
} finally {
  stop()
  await done
  await rm(path, { force: true, recursive: true })
}
