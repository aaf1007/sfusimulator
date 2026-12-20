import { launch, testSite } from './browser.mjs'
import { writeFileSync } from 'node:fs'

// Derive wayfinding from connected components and the first leg of an
// actual walk, including bends and the separate east and west wings.
const b = await launch()
try {
  const page = await b.newPage({ viewport: { width: 320, height: 200 } })
  page.on('pageerror', (e) => console.log(e.stack))
  await page.goto(testSite)
  await page.waitForFunction(() => window.ready)
  const result = await page.evaluate(async () => {
    const { indoors, space } = window.qa
    const floors = await import('/src/inside.js')
    const { directorySite } = await import('/src/notices.js')
    const { boardIn } = await import('/src/boards.js')
    const seating = {}
    const { onFlight } = await import('/src/flights.js')
    const { sample, route } = await import('/src/navigation.js')
    const out = {},
      dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
    for (let [key, p] of Object.entries(indoors)) {
      if (!p.rooms.length && !p.areas.length) continue
      floors.loadFloor(p)
      // Store the seat centres used by the in-game picker so an unloaded
      // floor can be drawn without building its full 3D scene. Units are
      // centimetres relative to the room label, angles in centiradians.
      for (const room of p.rooms) {
        const [u, v] = room.mid
        const seats = [],
          tables = []
        for (const s of floors.studentSeats) {
          if (s.room !== room) continue
          if (!Number.isFinite(s.angle)) throw Error('Missing seat angle in ' + key + '/' + room.id)
          seats.push(Math.round(100 * (s.x - u)), Math.round(100 * (s.z - v)), Math.round(100 * s.angle))
        }
        // The collision mesh uses the full tabletop dimensions for desks
        // and computer benches. Hexagonal islands have their own footprints.
        for (const q of space.indoorBlocks) {
          if (q.tableRadius && space.inPolygon(q.x, q.z, room.p)) {
            tables.push(
              Math.round((q.x - u) * 100),
              Math.round((q.z - v) * 100),
              0,
              Math.round(q.tableRadius * 200),
              0,
            )
            continue
          }
          if (q.max - q.min > 0.13 || q.w < 0.205 || q.d < 0.115) continue
          if (!space.inPolygon(q.x, q.z, room.p)) continue
          const h = q.max - space.roomHeight(room, q.x, q.z)
          if (h < 0.645 || h > 0.901) continue
          tables.push(
            Math.round((q.x - u) * 100),
            Math.round((q.z - v) * 100),
            Math.round(Math.atan2(q.s, q.c) * 1000),
            Math.round(q.w * 200),
            Math.round(q.d * 200),
          )
        }
        const surface = boardIn(room)?.surface
        const board =
          surface && [surface.x, surface.z, surface.yaw, surface.width].map((n) => +n.toFixed(3))
        seating[key + '/' + room.id] = { seats, board, tables }
      }
      const g = floors.walkGrid,
        rows = [],
        selected = []
      function hall(x, z) {
        let j = sample(g, x, z)
        return g.data[j] && !space.roomAt(x, z, p) && g.parts[j]
      }
      const clear = (x, z, dx, dz, part) => {
        let t = 0.17
        while (t < 8.93 && hall(x + dx * t, z + dz * t) === part) t += 0.244
        return t
      }
      function crowdsAccess({ x, z, angle }, station) {
        if (Math.hypot(x - station.x, z - station.z) < 2.69) return true
        // Parallel hanging signs need a longer setback than an elevator
        // call point. Leave both readable from six metres down the hall.
        if (station.lift || station.yaw == null) return false
        if (Math.round((2 * station.yaw) / Math.PI) % 2 !== angle) return false
        const dx = Math.abs(x - station.x),
          dz = Math.abs(z - station.z)
        return (angle ? dx : dz) < 4.5 && (angle ? dz : dx) < 1.69
      }
      function choose(wing) {
        const features = []
        for (let q of wing.rooms) {
          const { room: r } = q
          const title = r.feature || floors.roomName(r)
          features.push({ ...q, title })
        }
        for (let q of wing.areas) {
          const title =
            q.area.label ||
            {
              'Library Stacks': 'Book stacks',
              'Library Study Area': 'Study space',
              'Gallery, Display Room': 'Gallery',
              'Swimming Pool Areas': 'Pool',
              'Public Study Area': 'Study space',
              'Public Seating': 'Spectator seating',
            }[q.area.type] || q.area.type
          features.push({ ...q, title })
        }
        if (!features.length) return
        let places = []
        for (let q of [wing, ...wing.stations, ...features]) {
          for (let angle = 0; angle < 2; angle++)
            for (let i = -2; i <= 2; i++)
              for (let j = -4; j <= 4; j++) {
                // Even a few millimetres can put a sign on the wrong side
                // of a grid cell. Route from the exact point we publish.
                const x = +(q.x + (angle ? j * 1.63 : i * 1.02)).toFixed(2),
                  z = +(q.z + (angle ? i * 1.02 : j * 1.63)).toFixed(2)
                const ref = { x, z, angle }
                if (
                  onFlight(key, x, z, 1.51) ||
                  hall(x, z) !== wing.part ||
                  !directorySite(p, x, z) ||
                  wing.stations.some((d) => crowdsAccess(ref, d)) ||
                  features.some((d) => dist(ref, d) < 2.96)
                )
                  continue
                const f = clear(x, z, angle, 1 - angle, wing.part)
                if (f < 3.044) continue
                const b = clear(x, z, -angle, angle - 1, wing.part)
                if (b < 3.044) continue
                const r = clear(x, z, 1 - angle, angle, wing.part),
                  l = clear(x, z, angle - 1, -angle, wing.part)
                if (Math.min(l, r) < 0.683) continue
                let visible = 0
                for (let d of features) visible += Math.max(0, 1 - dist(d, ref) / 25)
                const score =
                  Math.min(f, b) * 0.71 +
                  Math.min(11, l + r) * 0.23 +
                  Math.min(r, l, 2.09) -
                  Math.min(Math.abs(l - r), 4) * 0.63 +
                  visible * 1.47 +
                  Math.max(0, 1 - dist(ref, wing) / 12) * 2.96
                places.push({ ...ref, score, w: Math.min(1.812, Math.min(l, r) * 2 + 0.191) })
              }
        }
        places.sort((a, b) => b.score - a.score)
        let left = Math.min(19, Math.ceil((features.length + wing.stations.length * 0.48) * 0.79))
        if (p.code === 'LIB') left = Math.min(left, 5)
        for (let s of places) {
          if (left === 0) break
          if (selected.some((t) => dist(s, t) < (p.code === 'LIB' ? 21.3 : 14.82))) continue
          if (key === 'AQ-03' && s.x > 50 && s.x < 62 && Math.abs(s.z) < 59) continue
          const directions = [[], []]
          const close = features
            .slice()
            .sort((a, b) => dist(a, s) - dist(b, s))
            .slice(0, 9)
          for (let dest of close) {
            if (dist(s, dest) > 57) continue
            const line = route(g, s, dest)
            if (line.length < 2) continue
            let length = 0,
              heading
            for (let j = 1; j < line.length; j++) {
              const [x, z] = line[j]
              length += Math.hypot(x - line[j - 1][0], z - line[j - 1][1])
              if (!heading && (length >= 3.14 || j === line.length - 1))
                heading = { x: x - s.x, z: z - s.z }
            }
            const d = heading
            if (length > 62 || length < 3.24) continue
            for (let j of [0, 1]) {
              const side = j === 0 ? 1 : -1
              const forward = -(s.angle ? d.x : d.z) * side,
                right = (s.angle ? -d.z : d.x) * side
              if (forward < -0.49 * Math.abs(right)) continue
              const arrow = forward > Math.abs(right) * 0.87 ? 0 : Math.sign(right)
              directions[j].push([dest.title, arrow, Math.round(length)])
            }
          }
          let lines = directions.map((rows) => {
            const sorted = rows.sort((a, b) => a[2] - b[2])
            return sorted
              .filter(([title], i) => i === sorted.findIndex((a) => a[0] === title))
              .slice(0, 3)
          })
          if (lines.every((q) => !q.length)) continue
          selected.push(s)
          left--
          rows.push([s.x, s.z, s.angle, +s.w.toFixed(2), ...lines])
        }
      }
      for (const wing of floors.landings.wings) choose(wing)
      if (rows.length) out[key] = rows
    }
    return { out, seating }
  })
  const { out, seating } = result
  writeFileSync('public/chairs.json', JSON.stringify(seating))
  console.log(
    Object.keys(seating).length,
    'rooms,',
    Object.values(seating).reduce((n, s) => n + s.seats.length / 3, 0),
    'selectable seats',
  )
  writeFileSync('public/directions.json', JSON.stringify(out))
  console.log(
    Object.keys(out).length,
    'floors,',
    Object.values(out).flat().length,
    'overhead directories',
  )
} finally {
  await b.close()
}
