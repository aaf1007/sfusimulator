import { weatherChoices } from './weather.js'
import { clothing } from './student.js'
const store = 'burnaby.v1'
export function preferences() {
  let raw
  try {
    raw = JSON.parse(localStorage.getItem(store) || '{}') || {}
  } catch {
    raw = {}
  }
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
    tutorial: bool('tutorial', opts.hints !== false && !raw.visits?.length),
    weather: weatherChoices.includes(opts.weather) ? opts.weather : 'Clear',
    day: Math.floor(num('day', 0, 0, 4)),
  }
  const outfit = clothing(raw.outfit)
  const visits = new Set(Array.isArray(raw.visits) ? raw.visits : [])
  const save = () => {
    try {
      localStorage.setItem(store, JSON.stringify({ settings, outfit, visits: [...visits] }))
    } catch {}
  }
  return { settings, outfit, visits, save }
}
