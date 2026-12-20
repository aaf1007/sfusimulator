// Check the public site without creating a session, joining a room or sending feedback.
import { readFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { capacity as roomSize } from '../server/rules.js'

if (!process.env.CAMPUS_SITE) throw Error('Set CAMPUS_SITE to the deployed origin')
const { origin } = new URL(process.env.CAMPUS_SITE)
const pages = await Promise.all(
  ['index', 'feedback'].map(async (name) => {
    const html = await readFile('dist-online/' + name + '.html', 'utf8')
    const entry = html.match(/<script\b[^>]*src="(\.\/assets\/[^"]+\.js)"/)?.[1]
    if (!entry) throw Error('Missing local entry script for ' + name)
    return {
      path: name === 'index' ? '/' : '/feedback',
      html,
      entry,
      bytes: await readFile('dist-online/' + entry),
    }
  }),
)

async function request(path, options) {
  const response = await fetch(new URL(path, origin), {
    ...options,
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw Error(path + ' returned HTTP ' + response.status)
  return response
}

async function verify() {
  for (const { path, html, entry, bytes } of pages) {
    // Cloudflare can inject scripts only when a browser asks for HTML.
    const page = await request(path, { headers: { Accept: 'text/html' } })
    if ((await page.text()) !== html) throw Error(path + ' HTML differs from the build')
    const script = await request(entry)
    if (!bytes.equals(Buffer.from(await script.arrayBuffer())))
      throw Error(entry + ' differs from the build')
  }
  const response = await request('/api/rooms', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: '{}',
  })
  const { rooms, total, capacity } = await response.json()
  if (!Array.isArray(rooms) || !Number.isSafeInteger(total) || total < 0 || capacity !== roomSize)
    throw Error('Invalid campus directory')
}

// Allow time for a new deployment to reach the runner's nearest edge.
const attempts = process.argv.includes('--wait') ? 6 : 1
for (let attempt = 1; attempt <= attempts; attempt++) {
  try {
    await verify()
    console.log('Verified the game, feedback and campus directory at ' + origin)
    break
  } catch (error) {
    if (attempt === attempts) throw error
    console.warn(error.message + '. Retrying in 5 seconds.')
    await delay(5000)
  }
}
