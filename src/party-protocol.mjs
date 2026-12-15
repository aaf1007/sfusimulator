// A shared walk exchanges only a pose and a preset outfit. The host
// rebuilds each frame from these fields before any other browser sees it.
export const names = ['Maple', 'Cedar', 'Raven', 'Alder', 'Fern', 'Spruce', 'Otter', 'Heron']
export const outfitKeys = ['hoodie', 'skin', 'hair', 'style', 'pack', 'glasses']
const options = [8, 6, 6, 6, 4, 2]
const decimal = (x, min, max) => Number.isFinite(x) && min <= x && x <= max
const valid = (v, length) => Number.isInteger(v) && v >= 0 && v < length
const label = (v) => typeof v === 'string' && /^[A-Z0-9. -]{0,18}$/i.test(v)

export function cleanPose(v) {
  if (!v || typeof v !== 'object') return null
  const { x, y, z, a, look, stride, speed, tilt, air, level, room, mode, wear, wave } = v
  if (
    !decimal(x, -1500, 1180) ||
    !decimal(z, -640, 960) ||
    !decimal(y, -300, 800) ||
    !decimal(a, -3.143, 3.143) ||
    !decimal(look, -1, 1) ||
    !decimal(speed, 0, 55) ||
    !decimal(stride, 0, 1) ||
    !decimal(tilt, -1, 1) ||
    !decimal(air, 0, 1)
  )
    return null
  if (!valid(mode, 3) || !valid(wave, 65536) || !label(level) || !label(room)) return null
  if (!Array.isArray(wear) || wear.length !== 6 || options.some((n, i) => !valid(wear[i], n)))
    return null
  return { x, y, z, a, look, stride, speed, tilt, air, level, room, mode, wear: [...wear], wave }
}
