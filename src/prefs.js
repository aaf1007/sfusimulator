import { weatherChoices } from './weather.js'
import { clothing } from './student.js'
const store = 'burnaby.v1'
export function preferences() {
  let saved,
    damaged = false
  let raw = {}
  try {
    saved = localStorage.getItem(store)
    if (saved !== null) {
      const data = JSON.parse(saved)
      if (data && typeof data === 'object' && !Array.isArray(data)) raw = data
      else damaged = true
    }
  } catch {
    damaged = saved !== undefined
  }
  const visits = new Set(
    Array.isArray(raw.visits) ? raw.visits.filter((name) => typeof name === 'string' && name) : [],
  )
  const opts = raw.settings || {},
    mobile = matchMedia('(pointer:coarse)').matches
  const num = (key, v, low, high) =>
    Number.isFinite(opts[key]) ? Math.min(high, Math.max(low, opts[key])) : v
  const bool = (key, v) => (typeof opts[key] === 'boolean' ? opts[key] : v)
  const settings = {
    quality: ['Balanced', 'High', 'Performance'].includes(opts.quality)
      ? opts.quality
      : mobile
        ? 'Performance'
        : 'Balanced',
    adaptive: bool('adaptive', true),
    sensitivity: num('sensitivity', 1, 0.3, 2.4),
    volume: num('volume', 0.48, 0, 1),
    fov: num('fov', 64, 48, 90),
    motion: bool('motion', !matchMedia('(prefers-reduced-motion:reduce)').matches),
    invert: bool('invert', false),
    sound: bool('sound', false),
    music: bool('music', false),
    people: bool('people', true),
    // Existing explorers can opt into the new steps from Controls.
    tutorial: bool('tutorial', opts.hints !== false && !visits.size),
    weather: weatherChoices.includes(opts.weather) ? opts.weather : 'Clear',
    day: Math.floor(num('day', 0, 0, 4)),
  }
  const outfit = clothing(raw.outfit)
  const save = () => {
    // A denied read tells us nothing about existing progress. Keep this
    // session in memory until reload instead of overwriting it with defaults.
    if (saved === undefined) return
    try {
      if (damaged) {
        localStorage.setItem(store + '.damaged', saved)
        damaged = false
      }
      localStorage.setItem(store, JSON.stringify({ settings, outfit, visits: [...visits] }))
    } catch {}
  }
  return { settings, outfit, visits, save }
}
