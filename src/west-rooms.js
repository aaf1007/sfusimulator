// Additional West Mall rooms have paired photographs in the AV
// collection but no measured furniture diagram. The teaching wall,
// window, chair colours and AV arrangement help identify each room.
const rowsWithScreens = new Set(['2200', '2202', '2220', '2230', '2503', '2507'])
const horseshoes = new Set(['2533', '3255', '3511', '3513', '3515', '3531', '3533'])
const whiteboards = new Set(['2200', '2202', '2220', '2507', '2533'])
export const westPhoto = (r) => r.b === 'WMC' && (rowsWithScreens.has(r.id) || horseshoes.has(r.id))

export function westFinish(r) {
  const white = whiteboards.has(r.id)
  return {
    board: white ? 0xecece6 : 0x393637,
    white,
    paint: 0xe9e2d2,
    floor: r.id === '2230' ? 0x764b50 : r.id === '2507' ? 0x908576 : 0xada89e,
    polished: r.id !== '2230',
    carpet: r.id === '2230',
    suite: true,
    display: 'projector',
  }
}
export function returnPanel(r, side, w) {
  if (r.id === '2230') return w > 3.44
  if (['2200', '2202', '2220', '2507', '2533', '3531'].includes(r.id)) return false
  if (r.id === '2503') return w > 3.08
  if (r.id === '3255') return w > 3.83 && side < -0.76
  return side < -0.7 && w > 3.09
}

function cart(F, u, v, body) {
  const { part } = F
  const frame = 0x747674,
    dark = 0x303335,
    glass = 0x6c827a
  for (const q of [-1, 1])
    for (const s of [-1, 1]) {
      part(u + q * 0.308, 0.066, v + s * 0.201, 0.059, 0.095, 0.092, dark)
      part(u + q * 0.306, 0.413, v + s * 0.2, 0.029, 0.671, 0.028, frame)
    }
  for (const h of [0.167, 0.738]) {
    part(u, h, v, 0.678, 0.041, 0.497, body, 'inside', 0, true)
    part(u, h - 0.027, v + 0.239, 0.681, 0.062, 0.023, frame)
  }
  part(u, 0.452, v - 0.201, 0.629, 0.54, 0.04, body)
  // The older teaching photos show a document projector above a
  // low wheeled cart. The raised head faces the projection screen.
  part(u, 0.837, v, 0.454, 0.149, 0.412, body)
  part(u, 0.922, v, 0.359, 0.025, 0.33, glass)
  part(u + 0.149, 1.182, v + 0.189, 0.038, 0.659, 0.045, dark)
  part(u + 0.148, 1.486, v + 0.062, 0.042, 0.036, 0.268, dark)
  part(u + 0.079, 1.498, v - 0.052, 0.182, 0.104, 0.181, dark, 'inside', 0, false, 0.157)
  part(u + 0.081, 1.473, v - 0.149, 0.131, 0.053, 0.026, glass)
  for (let i = -2; i <= 2; i++) part(u + i * 0.058, 0.824, v + 0.21, 0.025, 0.044, 0.017, frame)
}

export function westAV(r, F, high, coordinates, projection, clear) {
  const [, , yaw, w] = r.fit
  const large = ['2200', '2202', '2220', '2230'].includes(r.id)
  const pair = r.id === '2230'
  const offset = pair ? 3.811 : 0
  const width = large ? 3.122 : Math.min(2.894, w * 0.474)
  const height = Math.min(high - 1.037, width * (large ? 0.588 : 0.646))
  for (const side of pair ? [-1, 1] : [1]) {
    const local = coordinates(...F.point(side * offset, 0), yaw)
    projection(r, local, width, height, high - height - 0.284, 0.296, high)
  }
  const u =
    (['2200', '2503', '3511', '3515', '3531'].includes(r.id) ? 1 : -1) * Math.min(2.418, w * 0.31)
  if (clear(u, 0.793, 0.875)) cart(F, u, 0.793, r.id === '2230' ? 0x46484a : 0xd8d3bd)
  else if (clear(-u, 0.793, 0.875)) cart(F, -u, 0.793, 0xd8d3bd)
  if (!large) return
  // Vents under the whiteboard, and the ceiling return at each end.
  for (const q of [-1, 1]) {
    const x = q * (w / 2 - 0.901)
    F.part(x, high - 0.103, 1.416, 0.641, 0.077, 0.656, 0x97968e)
    for (let v = -3; v <= 3; v++)
      F.part(x, high - 0.153, 1.416 + v * 0.08, 0.522, 0.047, 0.033, 0x676967)
  }
}
