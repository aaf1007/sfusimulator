import { launch, testSite } from './browser.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
const b = await launch()
try {
  const p = await b.newPage({ viewport: { width: 400, height: 300 } })
  p.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  await p.goto(testSite)
  await p.waitForFunction(() => window.ready)
  const result = await p.evaluate(async (list) => {
    const indoors = await import('/src/inside.js')
    const grid = await import('/src/navigation.js')
    const { roomAt, insidePlanBounds, solid, roomHeight, inPolygon } = window.qa.space
    const result = []
    for (let [id, plan] of Object.entries(window.qa.indoors)) {
      if (list.length && !list.includes(id)) continue
      const start = performance.now()
      indoors.loadFloor(plan)
      const g = indoors.walkGrid
      const ms = performance.now() - start
      const startAt = indoors.arrival(plan.spawn)
      const part = grid.component(g, ...startAt)
      const largest = g.sizes.indexOf(Math.max(...g.sizes))
      const issues = []
      const directories = [],
        landings = []
      window.qa.scene.traverse((mesh) => {
        if (mesh.name === 'Corridor directory') directories.push(mesh)
        if (mesh.name === 'Landing sign') landings.push(mesh)
      })
      if (directories.length !== (plan.directions?.length ?? 0) * 2)
        issues.push(['missing directory face', directories.length, plan.directions?.length])
      // Look along the hall at each pair from six metres away. Include the
      // red strip under the front sign and the lip above the sign behind it.
      for (const directory of directories) {
        for (const landing of landings) {
          const yaw = directory.rotation.y
          if (Math.cos(yaw - landing.rotation.y) < 0.99) continue
          const dx = landing.position.x - directory.position.x,
            dz = landing.position.z - directory.position.z
          const offset = dx * Math.cos(yaw) - dz * Math.sin(yaw)
          const halfSpan = (landing.geometry.parameters.width + directory.geometry.parameters.width) / 2
          if (Math.abs(offset) >= halfSpan) continue
          const depth = dx * Math.sin(yaw) + dz * Math.cos(yaw)
          const [front, back] = depth > 0 ? [landing, directory] : [directory, landing]
          const low = front.position.y - front.geometry.parameters.height / 2 - 0.053
          const high = back.position.y + back.geometry.parameters.height / 2 + 0.018
          if (1.6 + ((high - 1.6) * 6) / (6 + Math.abs(depth)) > low)
            issues.push(['obscured sign', back.name, back.position.x, back.position.z])
        }
      }
      const lobbies = indoors.landings.wings
      const lobbyParts = lobbies.map((q) => grid.component(g, q.x, q.z))
      for (const q of lobbies) {
        const [x, z] = indoors.lobby(null, { wing: q.part })
        if (!indoors.validSpot(x, z, 0.244) || grid.component(g, x, z) !== q.part)
          issues.push(['landing', q.title, x, z])
      }
      const points = []
      for (const room of plan.rooms) {
        const [x, y, z] = indoors.visitRoom(room),
          [u, v, a] = room.door
        const entrance = grid.component(g, u + 0.6 * Math.sin(a), v + 0.6 * Math.cos(a))
        const arrival = grid.component(g, x, z)
        if (!lobbyParts.includes(entrance) || entrance !== arrival || !entrance)
          issues.push([room.id, part, entrance, arrival])
        for (const [dx, dz, rot] of room.doors || []) {
          for (const side of [-1, 1]) {
            const u = dx + side * 0.467 * Math.sin(rot),
              v = dz + side * 0.467 * Math.cos(rot)
            const island = grid.component(g, u, v, 0.257)
            if (!island || island !== arrival) issues.push([room.id, 'disconnected door', side, dx, dz])
            if (Math.abs(roomHeight(roomAt(u, v), u, v)) > 0.201)
              issues.push([room.id, 'high step', side, dx, dz])
          }
        }
        if (room.type === 'theatre') {
          const [u, v, a, , , , rs] = room.fit
          const r = rs[0][0] - 1.05
          const comp = grid.component(g, u + Math.sin(a) * r, v + Math.cos(a) * r, 0.96)
          if (comp !== entrance) issues.push([room.id, 'front', comp, entrance])
        }
        points.push([room.id, u, v, x, z, arrival !== part])
      }
      const areas = []
      for (const area of plan.areas) {
        const [x, z] = indoors.arrival(area.mid)
        if (!lobbyParts.includes(grid.component(g, x, z))) areas.push(area.id)
      }
      const entry = indoors.landings.stations.filter((station) => station.part === part)
      let image
      if (issues.length || areas.length || list.length) {
        const canvas = document.createElement('canvas')
        canvas.width = g.width
        canvas.height = g.height
        const ctx = canvas.getContext('2d')
        const buf = ctx.createImageData(g.width, g.height)
        for (let k = 0; k < g.data.length; k++) {
          const code = g.parts[k]
          buf.data.set(
            !code ? [35, 44, 51, 255] : code === part ? [169, 207, 197, 255] : [236, 176, 133, 255],
            k * 4,
          )
        }
        ctx.putImageData(buf, 0, 0)
        const mark = (x, z, c, r = 3, t = '') => {
          const a = (x - g.x) / g.step,
            b = (z - g.z) / g.step
          ctx.fillStyle = c
          ctx.beginPath()
          ctx.arc(a, b, r, 0, Math.PI * 2)
          ctx.fill()
          if (t) {
            ctx.fillStyle = '#450f32'
            ctx.font = 'bold 11px Arial'
            ctx.fillText(t, a - 9, b - 4)
          }
        }
        mark(...startAt, '#f80061', 6)
        for (const { type, x, z } of indoors.landings.stations) mark(x, z, type === 'lift' ? '#f9f134' : '#5677ae')
        for (const [n, u, v, x, z, fail] of points) {
          mark(u, v, '#259963')
          mark(x, z, fail ? '#fc0404' : '#152a2e', 2, n)
        }
        image = canvas.toDataURL('image/png')
      }
      result.push({ id, issues, areas, ms, landings: lobbies.length, access: entry.length, image })
    }
    return result
  }, process.argv.slice(2))
  mkdirSync('ref/levels', { recursive: true })
  for (const { id, issues, areas, image } of result) {
    if (issues.length || areas.length) console.log(id, JSON.stringify(issues), areas.join(' '))
    if (image) writeFileSync('ref/levels/' + id + '.png', Buffer.from(image.split(',')[1], 'base64'))
  }
  console.log(
    'Landings',
    result.reduce((a, b) => a + b.landings, 0),
    'Levels',
    result.length,
    'avg build',
    Math.round(result.reduce((a, b) => a + b.ms, 0) / result.length),
    'ms, max',
    Math.round(Math.max(...result.map((q) => q.ms))),
    'ms. No mapped lift or stair by main landing:',
    result
      .filter((q) => !q.access)
      .map((x) => x.id)
      .join(', '),
  )
  if (result.some((q) => q.issues.length || q.areas.length) || !result.length) process.exitCode = 1
} finally {
  await b.close()
}
