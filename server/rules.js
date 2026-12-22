import { names } from '../src/party-protocol.mjs'

export const capacity = names.length
export const privateLifetime = 24 * 3600_000
export const seatLifetime = 90000
export const sessionLifetime = 7 * 24 * 3600_000
export const token = () => crypto.randomUUID().replaceAll('-', '')
export const validToken = (value) => typeof value === 'string' && /^[a-f0-9]{32}$/.test(value)
export const failure = (error, status = 400) => ({ error, status })

// For display names, keep tags visually distinct from UI labels and prevent
// impersonation of staff. Identity and permissions always come from the session.
export function displayName(value) {
  if (typeof value !== 'string') return null
  const name = value.trim()
  if (!/^[a-z][a-z0-9_-]{1,14}$/i.test(name)) return null
  if (names.some((guest) => guest.toLowerCase() === name.toLowerCase())) return null
  if (/admin|moderator|staff|official|system|support|^sfu$|^guest/i.test(name)) return null
  return moderated(name) ? name : null
}

export function moderated(value) {
  if (typeof value !== 'string' || value.length > 140 || /[\p{C}<>@]/u.test(value)) return null
  const text = value.normalize('NFKC').trim().replace(/\s+/g, ' ')
  if (
    !text ||
    text.length > 140 ||
    /[<>@]|https?:|www\.|\w\.[a-z]{2,}\b|(?:\d[\s().+-]*){7}/i.test(text)
  )
    return null
  const plain = text
    .toLowerCase()
    .replaceAll('0', 'o')
    .replaceAll('1', 'i')
    .replaceAll('3', 'e')
    .replaceAll('4', 'a')
    .replaceAll('5', 's')
    .replace(/[^a-z]/g, '')
  if (/fuck|shit|bitch|nigg|fagg|cunt|killyourself|doxx|porn|retard|asshole/.test(plain)) return null
  if (/(?:^|[^a-z])(?:k\W*y\W*s|r\W*a\W*p\W*e)(?:$|[^a-z])/i.test(text)) return null
  return text
}

export function drawing(value) {
  if (!Array.isArray(value) || value.length > 90) return null
  const strokes = []
  let total = 0
  for (const item of value) {
    if (!item || typeof item !== 'object') return null
    const { colour, size, points } = item
    if (colour !== null && (typeof colour !== 'string' || !/^#[0-9a-f]{6}$/i.test(colour))) return null
    if (!Number.isFinite(size) || size < 0.005 || size > 0.14) return null
    if (
      !Array.isArray(points) ||
      points.length < 2 ||
      points.length % 2 ||
      (total += points.length) > 5000
    )
      return null
    if (!points.every((n) => Number.isFinite(n) && n >= 0 && n <= 1)) return null
    const stroke = { colour, size, points }
    if (item.text !== undefined) {
      const text = moderated(item.text)
      if (!text || points.length !== 2 || text.length > 90) return null
      stroke.text = text
    }
    strokes.push(stroke)
  }
  return strokes
}

export function nearby(a, b, range) {
  return (
    !!a &&
    !!b &&
    a.level === b.level &&
    a.room === b.room &&
    Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= range
  )
}

export function allow(user, action, now, interval) {
  if (user.next.get(action) > now) return false
  user.next.set(action, now + interval)
  return true
}
