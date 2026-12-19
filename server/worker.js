import { sessionLifetime } from './rules.js'
export { Lobby } from './lobby.js'
export { Campus } from './campus.js'

function json({ cookie, status = 200, ...data }, secure) {
  const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }
  if (cookie !== undefined)
    headers['Set-Cookie'] =
      `${secure ? '__Host-' : ''}sfu=${cookie}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${cookie ? sessionLifetime / 1000 : 0}${secure ? '; Secure' : ''}`
  return Response.json(data, { status, headers })
}

async function handle(request, env) {
  const url = new URL(request.url)
  const secure = url.protocol === 'https:'
  if (!url.pathname.startsWith('/api/')) return new Response('Not found', { status: 404 })
  const path = url.pathname.slice(5)
  const review = path === 'review'
  if (review) {
    if (!env.MODERATOR_KEY || request.headers.get('Authorization') !== 'Bearer ' + env.MODERATOR_KEY)
      return json({ error: 'Access denied.', status: 403 })
  } else if (request.headers.get('Origin') !== url.origin)
    return json({ error: 'Use the campus website.', status: 403 })
  const key = request.headers.get('CF-Connecting-IP') || 'local'
  const limiter =
    path === 'feedback'
      ? env.FEEDBACK_LIMIT
      : ['join', 'begin', 'finish'].includes(path)
        ? env.JOIN_LIMIT
        : env.API_LIMIT
  if (!(await limiter.limit({ key })).success)
    return json({ error: 'Please wait a moment before retrying.', status: 429 })
  const lobby = env.LOBBY.getByName('directory')
  const cookie = request.headers.get('Cookie') || ''
  const secret = (
    secure ? /(?:^|; *)__Host-sfu=([a-f0-9]{32})(?:;|$)/ : /(?:^|; *)sfu=([a-f0-9]{32})(?:;|$)/
  ).exec(cookie)?.[1]
  if (path === 'socket') {
    const protocols = request.headers.get('Sec-WebSocket-Protocol')?.split(/, */)
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket' || protocols?.[0] !== 'campus-v1')
      return json({ error: 'WebSocket required.', status: 426 })
    const grant = await lobby.claim(secret, protocols[1])
    if (!grant) return json({ error: 'Invalid or expired reservation.', status: 403 })
    const headers = new Headers(request.headers)
    headers.set('Sec-WebSocket-Protocol', 'campus-v1')
    headers.delete('Cookie')
    headers.set('X-Campus-Grant', JSON.stringify(grant))
    return env.CAMPUSES.getByName(grant.room).fetch(new Request(request, { headers }))
  }
  if (request.method !== 'POST' || request.headers.get('content-type') !== 'application/json')
    return json({ error: 'JSON POST required.', status: 405 })
  const limit = path === 'finish' ? 16384 : 1024
  const size = Number(request.headers.get('Content-Length'))
  if (!Number.isInteger(size) || size < 1 || size > limit)
    return json({ error: 'Invalid request size.', status: 413 })
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body))
    return json({ error: 'Invalid JSON.', status: 400 })
  return json(
    await (review
      ? lobby.review(body)
      : lobby.api(path, body, path === 'feedback' ? undefined : secret, url.origin)),
    secure,
  )
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env)
    } catch (error) {
      console.error('Campus service error', error.name)
      return json({ error: 'Campus unavailable. You can still play solo.', status: 503 })
    }
  },
}
