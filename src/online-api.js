export const hosted =
  /^https?:$/.test(location.protocol) && !!document.querySelector('meta[name=campus-online]')
export const roomCode = (text) => /^(?:.*#room=)?([0-9a-f]{32})$/i.exec(text.trim())?.[1]?.toLowerCase()

export class CampusError extends Error {
  constructor(message, status, code) {
    super(message)
    this.status = status
    this.code = code
  }
}
export async function api(route, data = {}) {
  if (!hosted) throw new CampusError('Online play is unavailable in this copy.', 0)
  const r = await fetch('/api/' + route, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(12000),
    keepalive: route === 'events',
    credentials: route === 'events' ? 'omit' : 'same-origin',
  })
  // Players on campus Wi-Fi can hit a shared join limit. An upstream
  // throttle may send plain text, so handle it before parsing the body.
  if (route === 'join' && r.status === 429)
    throw new CampusError(
      'Too many players are joining. Try again shortly or explore solo.',
      429,
      'online_capacity',
    )
  const result = await r.json()
  if (!r.ok) throw new CampusError(result.error || 'Could not reach campus.', r.status, result.code)
  return result
}

export async function passkey(action, name) {
  if (/^\d+\./.test(location.hostname))
    throw new CampusError(
      'Open the site by its domain name to use passkeys. For local play, use localhost.',
      0,
    )
  if (!window.PublicKeyCredential?.parseCreationOptionsFromJSON || !PublicKeyCredential.prototype.toJSON)
    throw new CampusError('Use a current browser with passkeys or continue as a guest.', 0)
  const { options } = await api('begin', { action, name })
  const register = action === 'register'
  const credential = register
    ? await navigator.credentials.create({
        publicKey: PublicKeyCredential.parseCreationOptionsFromJSON(options),
      })
    : await navigator.credentials.get({
        publicKey: PublicKeyCredential.parseRequestOptionsFromJSON(options),
      })
  return api('finish', { response: credential.toJSON() })
}

// Only fixed categories. Never send error strings, URLs, player IDs or coordinates.
const events = new Set()
let timer
function flush() {
  clearTimeout(timer)
  if (!events.size) return
  const batch = [...events]
  events.clear()
  api('events', { events: batch }).catch(() => {})
}
export function countEvent(name) {
  if (!hosted || navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return
  events.add(name)
  clearTimeout(timer)
  timer = setTimeout(flush, 1500)
}
if (hosted) {
  countEvent('load')
  if (matchMedia('(pointer:coarse)').matches) countEvent('touch')
  addEventListener('pagehide', flush)
  addEventListener('error', () => countEvent('runtime'))
  addEventListener('unhandledrejection', () => countEvent('runtime'))
}
