import { bridgeCells, entranceTurn, inPassage, passageTurn, balconyAt } from './underpasses.js'
import { levelsAt, social, socialLanding } from './flights.js'
import { solid, floorAt, footing, headHeight, elevations, insidePlanBounds, outdoorRadius } from './space.js'
// Footpaths are solved against the same collision geometry used for walking.
// Rasterize each storey once, on entry. A clear border makes neighbour tests cheap.
export function scan(grid, rings, array, value) {
  let min = Infinity,
    max = -Infinity
  const { x, z, width, step } = grid
  const lines = []
  for (const ring of rings)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[j],
        [c, d] = ring[i]
      if (b === d) continue
      const start = Math.ceil((Math.min(b, d) - z) / step),
        end = Math.ceil((Math.max(b, d) - z) / step)
      min = Math.min(start, min)
      max = Math.max(end, max)
      lines.push([start, end, a, b, (c - a) / (d - b)])
    }
  let xs = []
  for (let row = Math.max(1, min); row < Math.min(grid.height - 1, max); row++) {
    const v = z + row * step
    xs.length = 0
    for (const edge of lines)
      if (row >= edge[0] && row < edge[1]) xs.push(edge[2] + (v - edge[3]) * edge[4])
    xs.sort((a, b) => a - b)
    for (let j = 1; j < xs.length; j += 2) {
      const left = Math.max(1, Math.ceil((xs[j - 1] - x) / step)),
        right = Math.min(width - 1, Math.ceil((xs[j] - x) / step))
      if (right > left) array.fill(value, row * width + left, row * width + right)
    }
  }
}
function components(g) {
  const { width: n, data } = g
  const parts = new Uint16Array(data.length),
    queue = new Int32Array(data.length),
    delta = [1, n, -1, -n],
    sizes = [0]
  for (let i = 0; i < data.length; i++) {
    if (!data[i] || parts[i]) continue
    const id = sizes.length
    let start = 0,
      end = 1
    parts[i] = id
    queue[0] = i
    while (start < end) {
      const c = queue[start++]
      for (let v = 0; v < 4; v++) {
        const j = c + delta[v]
        if (data[j] && !parts[j]) {
          parts[j] = id
          queue[end++] = j
        }
      }
    }
    sizes.push(end)
  }
  g.parts = parts
  g.sizes = sizes
}
export function indoorGrid(plan, walls) {
  const step = 0.16
  let x = Infinity,
    z = Infinity,
    right = -Infinity,
    bottom = -Infinity
  const polys = [...plan.halls, ...plan.rooms.map((r) => r.p)]
  for (const poly of polys)
    for (const [u, v] of poly[0]) {
      x = Math.min(x, u)
      z = Math.min(z, v)
      right = Math.max(right, u)
      bottom = Math.max(bottom, v)
    }
  x -= 0.53
  z -= 0.53
  const width = Math.ceil((right - x + 0.54) / step),
    height = Math.ceil((bottom - z + 0.54) / step)
  const data = new Uint8Array(width * height),
    grid = { x, z, width, height, step, data }
  const levels = (grid.levels = new Float32Array(width * height))
  if (plan.deck) levels.fill(plan.deck)
  for (const p of polys) scan(grid, p, data, 1)
  for (const r of plan.rooms)
    for (const [u, v, a, w] of r.doors || [r.door]) {
      const c = Math.cos(a),
        s = Math.sin(a)
      scan(
        grid,
        [
          [
            [-w, -0.24],
            [w, -0.24],
            [w, 0.24],
            [-w, 0.24],
          ].map(([i, j]) => [u + c * i + s * j, v - s * i + c * j]),
        ],
        data,
        1,
      )
    }
  // Same-floor paths stop at a landing. Explicit stair legs handle the
  // parts of a flight above or below the local walking plane.
  for (const f of levelsAt(plan.key) || []) {
    const w = f.width * 0.5 + 0.165
    const shape = [
      [0, w],
      [0, -w],
      [f.run, -w],
      [f.run, w],
    ].map(([a, d]) => [f.x + a * f.c + d * f.s, f.z - a * f.s + d * f.c])
    scan(grid, [shape], data, 0)
  }
  // The east half-landing is its own walkable island on the social stair.
  // Keep ordinary corridor routes off the open edge of the mezzanine.
  if (plan.key === social.top) {
    const rect = (a, b, c, d) => [
      [
        [a, b],
        [c, b],
        [c, d],
        [a, d],
      ],
    ]
    scan(grid, rect(-108, 80.527, -91, 83.38), data, 0)
    const { west, north, east, south } = socialLanding
    const landing = rect(west, north, east, south)
    scan(grid, landing, data, 1)
    scan(grid, landing, levels, -social.height * 0.5)
  } else if (plan.key === social.bottom) {
    scan(
      grid,
      [
        [
          [-92.94, 83.2],
          [-91.39, 83.2],
          [-91.39, 86.56],
          [-92.94, 86.56],
        ],
      ],
      data,
      0,
    )
  }
  for (const r of plan.rooms) if (r.tiers) for (const [h, p] of r.tiers) scan(grid, p, levels, h)
  for (const q of walls) {
    const w = q.w + 0.297,
      d = q.d + 0.297
    const r = Math.abs(q.c * w) + Math.abs(q.s * d),
      t = Math.abs(q.c * d) + Math.abs(q.s * w)
    const left = Math.max(0, Math.ceil((q.x - r - x) / step)),
      right = Math.min(width - 1, Math.floor((q.x + r - x) / step))
    const top = Math.max(0, Math.ceil((q.z - t - z) / step)),
      bottom = Math.min(height - 1, Math.floor((q.z + t - z) / step))
    for (let j = top; j <= bottom; j++) {
      const b = z + j * step - q.z
      for (let i = left; i <= right; i++) {
        const index = i + j * width
        if (!data[index] || levels[index] + 0.06 >= q.max || levels[index] + 1.68 <= q.min) continue
        const a = x + i * step - q.x
        if (Math.abs(a * q.c - b * q.s) < w && Math.abs(a * q.s + b * q.c) < d) data[index] = 0
      }
    }
  }
  components(grid)
  return grid
}
export function sample(g, x, z) {
  return Math.round((x - g.x) / g.step) + Math.round((z - g.z) / g.step) * g.width
}
export function position(g, index) {
  return [g.x + (index % g.width) * g.step, g.z + Math.floor(index / g.width) * g.step]
}
export function nearest(g, x, z, r = 1, part = 0, accept) {
  let best = 0,
    score = Infinity
  const n = Math.ceil(r / g.step),
    cx = (x - g.x) / g.step,
    cz = (z - g.z) / g.step
  if (cx < -n || cx > g.width + n) return 0
  for (let i = Math.max(1, Math.round(cx) - n); i <= Math.min(g.width - 2, Math.round(cx) + n); i++)
    for (let j = Math.max(1, Math.round(cz) - n); j <= Math.min(g.height - 2, Math.round(cz) + n); j++) {
      const t = i + j * g.width
      if (!g.data[t] || (part && g.parts[t] !== part)) continue
      const d = (i - cx) ** 2 + (j - cz) ** 2
      if (d < score && (!accept || accept(t))) {
        best = t
        score = d
      }
    }
  return best
}
export function component(g, x, z, r = 0.18) {
  const i = sample(g, x, z)
  return g.parts[i] || g.parts[nearest(g, x, z, r)]
}

export async function readPaths(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const data = new Uint8Array(await new Response(stream).arrayBuffer())
  if (data.length !== 4269 * 2303) throw Error('Walking map size mismatch')
  const grid = { x: -1200.5, z: -415.5, width: 4269, height: 2303, step: 0.5, data, bridges: new Map() }
  const links = bridgeCells((x, z) => sample(grid, x, z))
  for (const [a, b] of links) if (data[a] && data[b]) grid.bridges.set(a, b)
  return grid
}

const cost = [0, 1, 1.15, 1.87, 2.03, 2.52]
const sx = [1, 0, -1, 0, 1, -1, -1, 1],
  sz = [0, 1, 0, -1, 1, 1, -1, -1]
function openDiagonal(data, idx, width, d) {
  const i = d - 4,
    j = (i + 1) % 4
  const a = idx + sx[i] + sz[i] * width,
    b = idx + sx[j] + sz[j] * width
  return (
    data[a] &&
    data[b] &&
    !(data[idx] & ((16 << i) | (16 << j))) &&
    !(data[a] & (16 << j)) &&
    !(data[b] & (16 << i))
  )
}
// A weighted A* search. Use a compact local window before expanding to campus size.
function search(g, starts, goal, margin) {
  const { width: w, height: h, data } = g
  const gx = goal % w,
    gz = (goal / w) | 0
  let left = gx,
    right = gx,
    top = gz,
    bottom = gz
  for (const { cell } of starts) {
    const x = cell % w,
      z = (cell / w) | 0
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, z)
    bottom = Math.max(bottom, z)
  }
  const x0 = Math.max(0, left - margin),
    z0 = Math.max(0, top - margin)
  const x1 = Math.min(w - 1, right + margin),
    z1 = Math.min(h - 1, bottom + margin)
  const stride = x1 - x0 + 1,
    size = stride * (z1 - z0 + 1)
  const local = (x, z) => x - x0 + (z - z0) * stride
  const back = new Int8Array(size),
    dist = new Float32Array(size)
  const delta = sx.map((x, i) => x + sz[i] * w)
  const heap = [],
    scores = []
  function add(cell, score) {
    let at = heap.length
    while (at > 0) {
      const parent = (at - 1) >> 1
      if (scores[parent] <= score) break
      heap[at] = heap[parent]
      scores[at] = scores[parent]
      at = parent
    }
    heap[at] = cell
    scores[at] = score
  }
  function pop() {
    const cell = heap[0],
      last = heap.pop(),
      score = scores.pop()
    if (!heap.length) return cell
    let at = 0
    while (at * 2 + 1 < heap.length) {
      let child = at * 2 + 1
      if (child + 1 < heap.length && scores[child + 1] < scores[child]) child++
      if (scores[child] >= score) break
      heap[at] = heap[child]
      scores[at] = scores[child]
      at = child
    }
    heap[at] = last
    scores[at] = score
    return cell
  }
  // The first eight codes are grid moves and the ninth is a bridge.
  const origin = 10
  for (const { cell, initial = 0 } of starts) {
    const x = cell % w,
      z = (cell / w) | 0
    const k = local(x, z)
    if (back[k] && dist[k] <= initial) continue
    dist[k] = initial
    back[k] = origin
    add(cell, initial + Math.hypot(gx - x, gz - z) * 1.235)
  }
  while (heap.length) {
    let i = pop()
    if (i === goal) {
      const cells = [i]
      for (;;) {
        const move = Math.abs(back[local(i % w, (i / w) | 0)])
        if (move === origin) break
        i = move === 9 ? g.bridges.get(i) : i - delta[move - 1]
        cells.push(i)
      }
      return cells.reverse()
    }
    const x = i % w,
      z = (i / w) | 0,
      k = local(x, z)
    if (back[k] < 0) continue
    back[k] = -back[k]
    const value = dist[k],
      curr = data[i]
    const crossing = g.bridges?.get(i)
    if (crossing) {
      const u = crossing % w,
        v = Math.floor(crossing / w)
      if (u >= x0 && u <= x1 && v >= z0 && v <= z1) {
        const q = local(u, v),
          t = value + Math.hypot(u - x, v - z)
        if (back[q] >= 0 && (!back[q] || t < dist[q] - 0.0001)) {
          dist[q] = t
          back[q] = 9
          add(crossing, t + Math.hypot(gx - u, gz - v) * 1.235)
        }
      }
    }
    for (let d = 0; d < 8; d++) {
      const u = x + sx[d],
        v = z + sz[d],
        j = i + delta[d]
      if (!data[j] || u < x0 || u > x1 || v < z0 || v > z1) continue
      const q = local(u, v)
      if (back[q] < 0 || (d < 4 && curr & (16 << d)) || (d >= 4 && !openDiagonal(data, i, w, d)))
        continue
      const step = (d < 4 ? 1 : Math.SQRT2) * cost[data[j] & 15]
      const t = value + step
      if (back[q] && dist[q] <= t + 0.0001) continue
      dist[q] = t
      back[q] = d + 1
      const a = Math.abs(gx - u),
        b = Math.abs(gz - v)
      const estimate = Math.max(a, b) + 0.414214 * Math.min(a, b)
      add(j, t + estimate * (g.parts ? 1.038 : 1.235))
    }
  }
}
function clearLine(g, from, to, origin) {
  const w = g.width,
    { data } = g
  const ix = from % w,
    iz = Math.floor(from / w)
  const dx = (to % w) - ix,
    dz = Math.floor(to / w) - iz,
    n = Math.max(Math.abs(dx), Math.abs(dz))
  let last = from
  for (let i = 1; i <= n; i++) {
    const j = ix + Math.round((dx * i) / n) + w * (iz + Math.round((dz * i) / n))
    if (!data[j]) return false
    const diff = j - last
    if (Math.abs(diff) === 1 || Math.abs(diff) === w) {
      const mask = diff === 1 ? 16 : diff === -1 ? 64 : diff === w ? 32 : 128
      if (data[last] & mask) return false
    } else if (
      !openDiagonal(data, last, w, diff === w + 1 ? 4 : diff === w - 1 ? 5 : diff === -w - 1 ? 6 : 7)
    )
      return false
    last = j
  }
  if (!elevations) return true
  // The guide draws its first segment from the walker's actual position.
  // Rounding that to the grid can put the line on the other side of a post.
  const ox = origin?.x ?? g.x + ix * g.step,
    oz = origin?.z ?? g.z + iz * g.step,
    vx = g.x + (ix + dx) * g.step - ox,
    vz = g.z + (iz + dz) * g.step - oz
  const steps = Math.ceil(Math.hypot(vx, vz) / 0.064)
  let y = floorAt(ox, oz)
  for (let i = 1; i < steps; i++) {
    const x = ox + (vx * i) / steps,
      z = oz + (vz * i) / steps
    const next = floorAt(x, z)
    if (
      Math.abs(next - y) > 0.264 ||
      solid(x, Math.max(y, next), z, g.parts ? 0.289 : 0.281) ||
      !insidePlanBounds(x, z)
    )
      return false
    y = next
  }
  return true
}
function shortest(paths) {
  let best = Infinity,
    result = []
  for (const path of paths) {
    if (!path.length) continue
    let length = 0
    for (let i = 1; i < path.length; i++)
      length += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])
    if (length < best) {
      best = length
      result = path
    }
  }
  return result
}

// The lower arcade stays on the grid. When either endpoint is upstairs,
// follow the clear middle of the balcony to a landing on that grid.
function viaBalcony(g, a, b, from, to) {
  const { z, exits } = from || to
  const start = [[a.x, a.z]],
    end = [[b.x, b.z]]
  if (Math.abs(a.z - z) > 0.001) start.push([a.x, z])
  if (Math.abs(b.z - z) > 0.001) end.unshift([b.x, z])
  if (from === to) return [...start, ...end]
  const paths = []
  for (const [x, v] of exits) {
    const landing = { x, z: v }
    const path = from ? route(g, landing, b) : route(g, a, landing)
    if (!path.length) continue
    const corner = v === z ? [] : [[x, z]]
    paths.push(from ? [...start, ...corner, ...path] : [...path, ...corner, ...end])
  }
  return shortest(paths)
}
// A post can divide the space beside a sidewalk into short bays. Check the
// entire approach at the lower height, including the turn into the lane.
function passageClear(points, height, ceiling) {
  let previous = height
  for (let i = 1; i < points.length; i++) {
    const [u, v] = points[i - 1],
      [w, h] = points[i]
    const steps = Math.ceil(Math.hypot(w - u, h - v) / 0.09)
    for (let j = 1; j <= steps; j++) {
      const px = u + ((w - u) * j) / steps,
        pz = v + ((h - v) * j) / steps
      const y = ceiling == null ? footing(px, pz, previous) : floorAt(px, pz, ceiling)
      if (Math.abs(y - previous) > 0.264 || solid(px, y, pz, outdoorRadius)) return false
      previous = y
    }
  }
  // A lower path must actually meet the grid before the guide can use it.
  return ceiling != null || Math.abs(previous - floorAt(...points.at(-1))) < 0.264
}
function throughCorner(passage, a, end) {
  const first = [a.x, a.z]
  const direct = [first, end]
  if (passageClear(direct, a.y, passage.ceiling)) return direct
  // Turn clear of the piers beside the glazing before walking down
  // the long arm. The other end opens into the parkade at an angle.
  const [x, z] = passage.turn
  const line = [first]
  const enter = Math.max(x, a.x)
  const leave = Math.max(x, end[0])
  if (enter !== a.x || a.z !== z) line.push([enter, z])
  if (leave !== enter && (leave !== end[0] || end[1] !== z)) line.push([leave, z])
  line.push(end)
  if (passageClear(line, a.y, passage.ceiling)) return line
}
function passageExit(passage, a, z) {
  const { xs, ceiling, start, end } = passage
  const first = [a.x, a.z]
  const straight = [first, [a.x, z]]
  if (passageClear(straight, a.y, ceiling)) return straight
  const middle = (start + end) / 2
  for (const x of [...xs].sort((l, r) => Math.abs(l - a.x) - Math.abs(r - a.x))) {
    if (x === a.x) continue
    const exit = [x, z]
    const across = [first, [x, a.z], exit]
    if (passageClear(across, a.y, ceiling)) return across
    const around = [first, [a.x, middle], [x, middle], exit]
    if (passageClear(around, a.y, ceiling)) return around
  }
}

// The outdoor grid represents the surface above a tunnel. Enter or leave
// that grid at a portal, even for a pin directly under the walkable deck.
function viaPassage(g, a, b, from, to) {
  const passage = from || to
  if (from === to) {
    if (passage.turn) return throughCorner(passage, a, [b.x, b.z]) || []
    const direct = [[a.x, a.z], [b.x, b.z]]
    if (passageClear(direct, a.y, passage.ceiling)) return direct
    for (const x of passage.xs) {
      const along = [direct[0], [x, a.z], [x, b.z], direct[1]]
      if (passageClear(along, a.y, passage.ceiling)) return along
    }
  }
  const paths = []
  const player = from ? a : b
  const exits = passage.turn
    ? passage.exits.map((end) => throughCorner(passage, player, end))
    : [passage.start, passage.end].map((z) => passageExit(passage, player, z))
  for (const entry of exits) {
    if (!entry) continue
    const [x, z] = entry.at(-1)
    const portal = { x, z }
    const path = from ? route(g, portal, b) : route(g, a, portal)
    if (!path.length) continue
    // Keep the checked exit all the way past the pillars. Steering
    // straight to a rounded grid cell can cut through the last post.
    const [u, v] = from ? path[0] : path.at(-1)
    if (x === u && z === v) entry.pop()
    paths.push(from ? [...entry, ...path] : [...path, ...entry.reverse()])
  }
  return shortest(paths)
}

// The outdoor grid follows the top of an overhang. A walker underneath
// needs a clear way back onto the grid at foot level, even if the pin
// is directly overhead. Longer tunnels have their own mapped exits.
function gridApproach(g, p) {
  const turn = entranceTurn(p)
  if (turn || !elevations || !Number.isFinite(p.y)) return turn
  if (floorAt(p.x, p.z) - p.y < headHeight || inPassage(p)) return
  const start = [p.x, p.z]
  const onFoot = (i) => {
    const end = position(g, i)
    return Math.abs(floorAt(...end) - p.y) < headHeight && passageClear([start, end], p.y)
  }
  const cell = nearest(g, p.x, p.z, 2, 0, onFoot) || nearest(g, p.x, p.z, 8, 0, onFoot)
  if (!cell) return
  const [x, z] = position(g, cell)
  return { x, z }
}
function withApproaches(a, b, line, { from, to }) {
  if (from && from === to)
    return [
      [a.x, a.z],
      [b.x, b.z],
    ]
  if (line.length && from) line.unshift([a.x, a.z])
  if (line.length && to) line.push([b.x, b.z])
  return line
}

export function route(g, a, b) {
  if (g.bridges) {
    const exit = gridApproach(g, a)
    const approach = gridApproach(g, b)
    if (exit || approach)
      return withApproaches(a, b, route(g, exit || a, approach || b), { from: exit, to: approach })
    const from = balconyAt(a),
      to = balconyAt(b)
    if (from || to) return viaBalcony(g, a, b, from, to)
    const start = inPassage(a),
      end = inPassage(b)
    if (start || end) return viaPassage(g, a, b, start, end)
  }
  const start = nearest(g, a.x, a.z, 1.5),
    goal = nearest(g, b.x, b.z, g.parts ? 1.53 : 4, g.parts?.[start])
  if (!start || !goal) return []
  const cells = findPath(g, [{ cell: start }], goal)
  return cells ? simplify(g, cells, a) : []
}

// Search from all eligible entrances back to the walker in one pass.
// Initial costs account for the estimated distance left inside the building.
// The grid stores both directions of each outdoor edge. Reverse the result
// before simplifying it so the first segment starts at the actual player.
export function routeToDoor(g, player, options) {
  if (balconyAt(player) || inPassage(player)) return
  const exit = gridApproach(g, player)
  const origin = exit || player
  const goal = nearest(g, origin.x, origin.z, 1.5)
  if (!goal) return
  const starts = []
  for (const { door, inside } of options) {
    if (balconyAt(door) || inPassage(door)) return
    const turn = gridApproach(g, door)
    const approach = turn || door
    const cell = nearest(g, approach.x, approach.z, 4)
    const extra = Math.hypot(approach.x - door.x, approach.z - door.z)
    if (cell) starts.push({ cell, door, turn, initial: (inside + extra) / g.step })
  }
  if (!starts.length) return
  // Co-located doors share a cell. Keep the cheaper starting cost first.
  starts.sort((a, b) => a.initial - b.initial)
  const cells = findPath(g, starts, goal)
  if (!cells) return
  const entry = starts.find((s) => s.cell === cells[0])
  const line = simplify(g, cells.reverse(), origin)
  return {
    door: entry.door,
    line: withApproaches(player, entry.door, line, { from: exit, to: entry.turn }),
  }
}

function findPath(g, starts, goal) {
  return (
    search(g, starts, goal, g.parts ? g.width + g.height : 155) ||
    (!g.parts && search(g, starts, goal, Math.max(g.width, g.height)))
  )
}

function simplify(g, cells, a) {
  const out = [position(g, cells[0])]
  let i = 0
  while (i < cells.length - 1) {
    let next = Math.min(cells.length - 1, i + (g.parts ? 21 : 28))
    if (g.bridges) {
      for (let k = i; k < next; k++) {
        if (g.bridges.get(cells[k]) === cells[k + 1]) {
          next = k === i ? k + 1 : k
          break
        }
      }
    }
    const origin = !g.parts && i === 0 ? a : null
    while (next > i + 1 && !clearLine(g, cells[i], cells[next], origin)) next--
    const end = position(g, cells[next])
    if (g.bridges?.get(cells[i]) === cells[next]) {
      const turn = passageTurn(out.at(-1), end)
      if (turn) out.push(turn)
    }
    out.push(end)
    i = next
  }
  return out
}
