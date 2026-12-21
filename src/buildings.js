import * as T from 'three'
import earcut from 'earcut'
import {
  group,
  box,
  facadeTrim,
  wall,
  beam,
  slab,
  sign,
  cyl,
  geometry,
  addMesh,
  PI,
  TAU,
  metal,
  stone,
  glass,
  rand,
  pick,
  tint,
  C,
  mat,
  elevationMaterial,
  spot,
} from './kit.js'
import { terrain, block, inPolygon } from './space.js'
import { dressElevation, exteriorProfile, waterTower } from './mountain.js'
import { streetscapes, streetside } from './high-street.js'
import { bench, lamp, deciduous } from './garden.js'
import { exchangeShelters } from './bus-bays.js'

const handmade = new Set([
  ...exchangeShelters,
  '87234462',
  '87234465',
  '104324',
  '737379800',
  '102371244',
  '102359677',
  '102359673',
  '1587904791',
  '1575167805',
  '87234469',
  '103095122',
  '32894627',
  '102359672',
  '102359674',
  '102359676',
  '980707208',
  '980707209',
  '980707210',
  '627629022',
  '1159796913',
  '87234472',
  '260067662',
  '32526868',
  '22784004',
  '102355712',
  '1039764755',
  '32604421',
  '32894623',
  '32894624',
  '32894625',
  '102355686',
  '102355696',
  '32528084',
  '1084905106',
  '102355683',
  '102355705',
])
const overrides = {
  1159796913: 10.6,
  1201398774: 9.93,
  1035487348: 21.2,
  32528061: 17.35,
  102388637: 0.18,
  87234469: -4.61,
}
const palette = [0xb7b0a6, 0xcec1ad, 0xbec1ba, 0xb7b6af, 0xcac6ba, 0xb4a798, 0xc9c2b5]
function edges(path, fn) {
  for (let i = 0; i < path.length; i++) {
    let [x, z] = path[i],
      [u, v] = path[(i + 1) % path.length],
      len = Math.hypot(u - x, v - z)
    if (len > 0.014) fn(x, z, u, v, len, Math.atan2(z - v, u - x), i)
  }
}
export function buildings(data, heights) {
  const chunks = new Map()
  const get = (x, z) => {
    const id = Math.floor((x + 64) / 175) + ':' + Math.floor((z + 64) / 175)
    if (!chunks.has(id)) chunks.set(id, { pos: [], idx: [], colors: [], uv: [], r: [], ri: [], rc: [] })
    return chunks.get(id)
  }
  for (let [id, name, type, levels, p, base] of data.b) {
    if (handmade.has(id)) continue
    const outer = p[0],
      xs = outer.map((v) => v[0]),
      zs = outer.map((v) => v[1])
    const minX = Math.min(...xs),
      maxX = Math.max(...xs),
      minZ = Math.min(...zs),
      maxZ = Math.max(...zs)
    const x = (minX + maxX) / 2,
      z = (minZ + maxZ) / 2,
      chunk = get(x, z)
    const g = outer.map(([a, b]) => terrain(a, b))
    const over = type === 'bridge' || type === 'roof',
      house = type === 'house' || (name.includes('Residence') && levels === 3)
    const defaultStyle =
      type === 'apartments' || type === 'residential' || house
        ? 0
        : /Blusson|Gathering|TASC|Technology|Applied|Greenhouse|Hall|Tower|Discovery/.test(name) ||
            type === 'greenhouse'
          ? 2
          : 1
    // Pick the default finish before applying any building-specific colours.
    const paint = house ? 0x966b52 : defaultStyle === 2 ? 0xb5b5af : pick(palette)
    const street = streetscapes[id]
    const profile = street ?? exteriorProfile(id, name, levels)
    const style = profile?.style ?? defaultStyle
    const col = C(profile?.color ?? paint)
    const height = heights[id]
    const eaves = over
      ? base + 4.32
      : (overrides[id] ?? Math.max(base + 2.91, height ? height[0] : base + (levels || 2) * 3.43))
    const roof = profile?.roof ?? eaves
    const roofTint = rand(0.82, 1.13)
    // Both Blusson canopies have their own glass, supports and clearances.
    // Sample the mapped finish first so later buildings keep their colours.
    if (id === '737404600' || id === '738689798') continue
    const upper =
      over || house || !height
        ? []
        : height[1]
            .filter(([y]) => y > eaves + 0.85 && (type === 'apartments' || y < eaves + 23))
            .map(([y, ring, start = roof]) => ({ y, ring, start, tint: rand(0.82, 1.13) }))
    const big = maxX - minX > 12 && maxZ - minZ > 9
    const bottom = over ? roof - 0.6 : Math.min(base, ...g) - 2.8
    if (id === '963531816') {
      waterTower(x, z, roof, base, tint(0x85847b, roofTint))
      continue
    }
    function build(rings, top, bottom, foundation, tone) {
      const coords = rings.flat(),
        holes = []
      let n = 0
      for (const ring of rings.slice(0, -1)) {
        n += ring.length
        holes.push(n)
      }
      const faces = earcut(coords.flat(), holes, 2),
        first = chunk.r.length / 3
      const roofColor = tint(house ? 0x544b4a : over ? 0xc0c5b7 : 0x948f87, tone)
      for (const [a, b] of coords) {
        chunk.r.push(a, top, b)
        chunk.rc.push(...roofColor.toArray())
      }
      for (let i = 0; i < faces.length; i += 3)
        chunk.ri.push(first + faces[i + 2], first + faces[i + 1], first + faces[i])
      const story = profile?.story ?? (house ? 3.07 : style === 2 ? 3.84 : 3.65)
      for (let ring of rings)
        edges(ring, (x1, z1, x2, z2, len, yaw, index) => {
          const shift = chunk.pos.length / 3,
            midX = (x1 + x2) / 2,
            midZ = (z1 + z2) / 2
          const bay = profile?.bay ?? (style === 0 ? 3.15 : 1.87)
          const count = Math.max(1, Math.round(len / bay))
          chunk.pos.push(x1, bottom, z1, x1, top, z1, x2, bottom, z2, x2, top, z2)
          chunk.idx.push(shift, shift + 1, shift + 2, shift + 2, shift + 1, shift + 3)
          for (let j = 0; j < 4; j++) chunk.colors.push(...col.toArray())
          const v = -(top - bottom) / story
          // Carry a ground line across the face so basement windows never
          // continue down through the grass on steeply sloping streets.
          const a = foundation ? terrain(x1, z1) : bottom
          const b = foundation ? terrain(x2, z2) : bottom
          chunk.uv.push(
            0, v, style, bottom - a,
            0, 0, style, top - a,
            count, v, style, bottom - b,
            count, 0, style, top - b,
          )
          if (foundation) block(midX, (top + bottom) / 2, midZ, len + 0.12, top - bottom, 0.29, yaw)
          if (profile) {
            if (len < 0.4) return
            const inward = inPolygon(midX + Math.sin(yaw) * 0.04, midZ + Math.cos(yaw) * 0.04, rings)
            const dress = street ? streetside : dressElevation
            dress(profile, {
              id,
              name,
              x: midX,
              z: midZ,
              yaw: inward ? yaw + PI : yaw,
              width: len,
              index: ring === outer ? index : -1,
              roof: top,
              base: foundation ? base : bottom,
              foundation,
            })
            return
          }
          if (len > 2.3) {
            facadeTrim(
              midX,
              top - 0.13,
              midZ,
              len + 0.16,
              0.48,
              0.38,
              over ? 0x626464 : 0xd4c9ba,
              'stone',
              yaw,
            )
            if (
              big &&
              foundation &&
              !over &&
              !['32528061', '1035487348', '40703732', '102388637'].includes(id)
            ) {
              let step = style === 0 ? 2 : 1
              for (let y = top - story; y > bottom + 0.94; y -= story * step) {
                facadeTrim(midX, y, midZ, len + 0.05, style === 2 ? 0.21 : 0.47, 0.46, col, 'stone', yaw)
                if (style === 1)
                  facadeTrim(midX, y - 0.264, midZ, len, 0.09, 0.51, 0x5d5c58, 'plain', yaw)
              }
              let spacing = style === 2 ? 3.7 : style === 0 ? 6.21 : 5.9
              for (let k = 0; k < len - 0.18; k += spacing) {
                let a = k / len
                facadeTrim(
                  x1 + (x2 - x1) * a,
                  (top + bottom) / 2,
                  z1 + (z2 - z1) * a,
                  style === 2 ? 0.117 : 0.355,
                  top - bottom,
                  0.61,
                  col,
                  'stone',
                  yaw,
                )
              }
            }
          }
        })
    }
    build(p, roof, bottom, true, roofTint)
    if (street || !profile)
      for (const item of upper) build([item.ring], item.y, item.start - 0.05, false, item.tint)
    if (big && !over && !profile && inPolygon(x, z, p)) {
      for (let j = -1; j <= 1; j++) {
        let px = x + j * 3.7
        if (!inPolygon(px, z, p)) continue
        box(px, roof + 0.42, z, 3, 0.84, 4.2, 0x868582)
        box(px, roof + 0.88, z, 3.11, 0.13, 4.3, 0xc8c6bc)
        cyl(px, roof + 0.98, z, 0.98, 0.98, 0.15, 0x424646)
      }
    }
    if (over)
      for (const [a, b] of outer) {
        const g = terrain(a, b),
          h = roof - g
        if (h <= 1.5) continue
        cyl(a, g + h / 2, b, 0.105, 0.118, h, metal)
        block(a, g + h / 2, b, 0.225, h, 0.225)
      }
  }
  const roofMaterial = mat('stone').clone()
  roofMaterial.vertexColors = true
  roofMaterial.side = T.DoubleSide
  roofMaterial.onBeforeCompile = mat('stone').onBeforeCompile
  roofMaterial.customProgramCacheKey = () => 'roof'
  for (const q of chunks.values()) {
    const g = geometry(q.pos, q.idx, q.colors)
    g.setAttribute('moduleInfo', new T.Float32BufferAttribute(q.uv, 4))
    addMesh(g, elevationMaterial, group('out'))
    addMesh(geometry(q.r, q.ri, q.rc), roofMaterial, group('out'))
  }
}
