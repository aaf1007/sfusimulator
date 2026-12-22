// Validate the baked world against the same runtime that players use.
// Own the server and shut it down even if an assertion fails.
import { createServer } from 'vite'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const checks = [
  'check-development',
  'check-tutorial',
  'check-rooms',
  'check-levels',
  'check-elevators',
  'check-seats',
  'check-outdoor-seats',
  'check-campus',
  'check-traversal',
  'check-camera',
  'check-directions',
  'check-places',
  'check-controls',
  'check-preferences',
  'check-routes',
  'check-steps',
  'check-gallery',
  'check-entries',
  'check-passages',
  'check-social',
  'check-pose',
  'check-boards',
  'check-visibility',
  'check-windows',
  'check-fixtures',
  'check-guidance',
  'check-weather',
  'check-reflection',
  'check-render-budget',
  'check-region',
  'check-tour',
  'check-game',
  'check-playthrough',
  'check-courses',
  'check-activities',
  'check-friends',
]
const selected = process.argv.slice(2)
const skipped = selected.filter((q) => !checks.includes(q))
if (skipped.length) throw Error('Unknown check ' + skipped.join(', '))
const server = await createServer({
  mode: 'campus',
  logLevel: 'warn',
  server: { host: '127.0.0.1', port: 0, open: false, hmr: false },
})
const failed = []
try {
  await server.listen()
  const SITE = server.resolvedUrls.local[0]
  mkdirSync('ref', { recursive: true })
  for (const name of checks) {
    if (selected.length && !selected.includes(name)) continue
    console.log('\n' + name)
    const exit = await new Promise((ok, bad) => {
      const child = spawn(process.execPath, [resolve('scripts', name + '.mjs')], {
        env: { ...process.env, SITE },
        stdio: 'inherit',
      })
      child.on('error', bad)
      child.on('exit', ok)
    })
    if (exit !== 0) failed.push(name)
  }
} finally {
  await server.close()
}
if (failed.length) throw Error('Failed ' + failed.join(', '))
