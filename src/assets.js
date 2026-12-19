import { TextureLoader } from 'three'
import { elevationWidths, unpackHeights } from './elevation-codec.mjs'
import { installDaylight } from './daylight.js'
import { buildingStore } from './interiors.js'
import { linkCascade } from './cascade.js'
import { passages } from './passages.js'
import { passageGlass } from './passage-doors.js'

export function campusAssets(renderer, quality) {
  const manifest = document.getElementById('campus-assets')
  const hosted = manifest && JSON.parse(manifest.textContent)
  const sources = window.__CAMPUS__ || hosted?.common
  const smaller = quality === 'Performance' && hosted?.performance
  const loader = new TextureLoader()
  const surfaces = new Map()
  const asset = (name) => sources?.[name] || './' + name
  async function read(url, options) {
    const response = await fetch(url, options)
    if (!response.ok) throw Error('Missing campus asset')
    return response
  }
  async function get(name, method = 'json', options) {
    const compressed = sources?.[name + '.gz']
    if (!compressed) return (await read(asset(name), options))[method]()
    const response = await read(compressed, options)
    const decoded = new Response(response.body.pipeThrough(new DecompressionStream('gzip')))
    if (name in elevationWidths)
      return unpackHeights(new Uint8Array(await decoded.arrayBuffer()), elevationWidths[name])
    return decoded[method]()
  }
  async function texture(name) {
    const loaded = await loader.loadAsync(smaller?.[name] || asset(name))
    if (smaller?.[name]) surfaces.set(name, loaded)
    return loaded
  }
  const light = async (skip) =>
    installDaylight(
      skip ? null : await (await read(smaller?.['daylight.bin'] || asset('daylight.bin'))).arrayBuffer(),
      renderer,
      smaller ? 2 : 1,
    )
  let upgraded = !smaller,
    upgrading
  async function fullResolution() {
    const full = await Promise.all(Array.from(surfaces.keys(), (name) => loader.loadAsync(asset(name))))
    const volume = await get('daylight.bin', 'arrayBuffer')
    await installDaylight(volume, renderer)
    let i = 0
    for (const surface of surfaces.values()) {
      // Materials keep their texture references. Release the small GPU
      // allocation before uploading an image with different dimensions.
      surface.dispose()
      surface.image = full[i++].image
      surface.needsUpdate = true
    }
    upgraded = true
  }
  function upgrade() {
    if (upgraded) return
    upgrading ??= fullResolution().finally(() => {
      upgrading = null
    })
    return upgrading
  }
  // A stalled building transfer must eventually expose the Retry action.
  const deadline = () => (hosted ? { signal: AbortSignal.timeout(15000) } : undefined)
  async function loadPassages() {
    if (!hosted) return texture('passages.webp')
    const response = await read(asset('passages.webp'), deadline())
    const url = URL.createObjectURL(await response.blob())
    try {
      return await loader.loadAsync(url)
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  async function directory(skipPassages) {
    if (!sources) {
      // Vite and the geometry baking tools use editable source layers.
      const [plans, chairs, directions, glass] = await Promise.all([
        get('indoors.json'),
        get('chairs.json'),
        get('directions.json'),
        skipPassages ? null : texture('passages.webp'),
      ])
      for (const [key, plan] of Object.entries(plans)) {
        plan.directions = directions[key]
        for (const r of plan.rooms) r.seating = chairs[key + '/' + r.id]
      }
      passageGlass(glass)
      linkCascade(plans)
      return { plans, buildings: buildingStore({ plans }) }
    }
    const plans = await get('directory')
    let glass
    function prepare(code) {
      if (!passages.some((p) => p.code === code)) return
      return (glass ??= loadPassages()
        .then(passageGlass)
        .catch((error) => {
          glass = null
          throw error
        }))
    }
    const buildings = buildingStore({
      plans,
      read: (code) => get('rooms-' + code, 'json', deadline()),
      prepare,
      loaded: (code) => {
        if (code === 'SUB') linkCascade(plans)
      },
    })
    return { plans, buildings }
  }
  return { get, texture, light, directory, upgrade }
}
