// Optional in-memory host for a shared walk. No credentials, account
// service or external dependencies. Bind only to the selected interface.
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { networkInterfaces } from 'node:os'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { unpackPose, recordPose, writeFrame } from '../src/pose-stream.mjs'
import { cleanPose, names } from '../src/party-protocol.mjs'

function localInterfaces() {
  const result = []
  for (const [name, list] of Object.entries(networkInterfaces())) {
    for (const q of list || [])
      if (
        q.family === 'IPv4' &&
        !q.internal &&
        /^(?:10\.|172\.(?:1[6-9]|2\d|3[01])\.|192\.168\.)/.test(q.address)
      ) {
        result.push({ name, address: q.address })
      }
  }
  return result.sort(
    (a, b) => Number(/^(?:en|eth|wl)/.test(b.name)) - Number(/^(?:en|eth|wl)/.test(a.name)),
  )
}

export async function startWalk({ port = 0, lan = false, address = null, timeout = 12000 } = {}) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error('Choose a port from 0 to 65535')
  const interfaces = lan ? localInterfaces() : []
  const host = lan
    ? (address ? interfaces.find((q) => q.address === address) : interfaces[0])?.address
    : '127.0.0.1'
  if (!host)
    throw Error(
      'Connect to your home network, then choose a local IPv4 address. ' +
        interfaces.map((i) => i.address).join(' '),
    )
  const html = readFileSync(new URL('../SFU-Simulator.html', import.meta.url), 'utf8')
  if (!html.includes('window.__CAMPUS__=')) throw Error('Build the offline HTML before launching.')
  const page = Buffer.from(
    html.replace('<head>', '<head><meta name="campus-walk" content="1" data-compact>'),
  )
  const key = randomBytes(24).toString('hex')
  const active = new Map()
  let origin,
    serial = 0
  const expire = (now) => {
    for (const [id, p] of active) if (now - p.time > timeout) active.delete(id)
  }
  const clock = setInterval(() => expire(Date.now()), Math.min(timeout, 2000))
  clock.unref()
  const server = createServer(
    { requestTimeout: 4000, headersTimeout: 4000, maxHeaderSize: 8192 },
    (req, res) => {
      function reply(code, data = null) {
        res.writeHead(code, {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        })
        res.end(data ? JSON.stringify(data) : '')
      }
      if (req.headers.host !== origin?.slice(7)) return reply(403)
      if (
        (req.method === 'GET' || req.method === 'HEAD') &&
        (req.url === '/' || req.url === '/index.html')
      ) {
        res.writeHead(200, {
          'Content-Type': 'text/html;charset=utf-8',
          'Content-Length': page.length,
          'Referrer-Policy': 'no-referrer',
          'Cache-Control': 'no-store',
          'X-Frame-Options': 'DENY',
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy':
            "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src blob: data:; connect-src 'self' data: blob:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
        })
        res.end(req.method === 'HEAD' ? undefined : page)
        return
      }
      if (req.method !== 'POST' || req.url !== '/walk') return reply(404)
      if (
        req.headers.origin !== origin ||
        req.headers['x-sfu-walk'] !== key ||
        req.headers['content-type'] !== 'application/json'
      )
        return reply(403)
      const n = Number(req.headers['content-length'])
      if (!Number.isInteger(n) || n < 2 || n > 1024) return reply(413)
      let body = ''
      req.setEncoding('utf8')
      req.on('error', () => res.destroy())
      req.on('data', (chunk) => {
        body += chunk
      })
      req.on('end', () => {
        let request
        try {
          request = JSON.parse(body)
        } catch {
          return reply(400)
        }
        const id = request?.id
        if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id)) return reply(400)
        if (request.exit === true) {
          active.delete(id)
          return reply(204)
        }
        const compact = Array.isArray(request.pose)
        const pose = cleanPose(compact ? unpackPose(request.pose) : request.pose)
        if (!pose) return reply(400)
        const now = Date.now()
        expire(now)
        let user = active.get(id)
        if (!user) {
          const used = new Set([...active.values()].map((p) => p.slot))
          const slot = names.findIndex((_, i) => !used.has(i))
          if (slot < 0) return reply(409)
          user = {
            slot,
            serial: ++serial,
            style: pose.wear.join(),
            changed: now,
            revision: 0,
            sent: new Map(),
            replies: 0,
          }
          active.set(id, user)
        }
        const style = pose.wear.join()
        if (user.style !== style) {
          if (now - user.changed < 550) pose.wear = user.pose.wear
          else {
            user.changed = now
            user.style = style
          }
        }
        recordPose(user, pose)
        user.time = now
        if (compact) {
          // A timed-out poll might already have reached this host. If the
          // client never saw our last reply, resend all visible slots.
          const reset = !user.ack || request.ack !== user.ack
          if (reset) user.sent.clear()
          const visible = [...active.values()].filter((other) => other !== user)
          const frame = writeFrame(user.sent, visible)
          user.ack = user.serial + ':' + ++user.replies
          return reply(200, {
            slot: user.slot,
            ack: user.ack,
            frame: frame || (reset ? ['f', 0] : null),
          })
        }
        const peers = []
        for (const other of active.values())
          if (other !== user) peers.push({ slot: other.slot, serial: other.serial, pose: other.pose })
        reply(200, { slot: user.slot, peers })
      })
    },
  )
  server.maxConnections = 36
  server.on('close', () => {
    clearInterval(clock)
    active.clear()
  })
  await new Promise((ready, fail) => {
    server.once('error', fail)
    server.listen(port, host, ready)
  })
  origin = 'http://' + host + ':' + server.address().port
  return {
    origin,
    invite: origin + '/#walk=' + key,
    close: async () => {
      const closed = new Promise((resolve) => server.close(resolve))
      server.closeAllConnections()
      await closed
    },
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  if (args.some((q) => !/^--(lan|address=[.\d]+|port=\d+)$/.test(q))) {
    console.error('Usage: node scripts/friends.mjs [--lan] [--address=192.168.1.20] [--port=8080]')
    process.exitCode = 1
  } else {
    const lan = args.includes('--lan')
    const value = (k) => args.find((s) => s.startsWith('--' + k + '='))?.split('=')[1]
    const session = await startWalk({ lan, address: value('address'), port: Number(value('port') || 0) })
    console.log('\nSFU Simulator · Shared walk\n')
    console.log(
      lan
        ? 'Share this private link only with invited players on your trusted local network.'
        : 'This link works only on this computer. Use --lan to invite other devices on your home network.',
    )
    console.log('\n' + session.invite + '\n')
    console.log('Keep this window open. Press Control+C to end the session.\n')
    process.once('SIGINT', async () => {
      await session.close()
    })
  }
}
