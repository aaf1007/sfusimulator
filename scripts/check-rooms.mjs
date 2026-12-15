import { launch, testSite } from './browser.mjs'
import { writeFileSync } from 'node:fs'
const b = await launch()
try {
  const p = await b.newPage()
  p.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  await p.goto(testSite)
  await p.waitForFunction(() => window.ready)
  const result = await p.evaluate(async () => {
    const { loadFloor, arrival, visitRoom, validSpot } = await import('/src/inside.js')
    const { roomAt, insidePlanBounds, solid, roomHeight, inPolygon } = await import('/src/space.js')
    const zones = await (await fetch('/indoors.json')).json(),
      issues = [],
      all = []
    for (const [id, zone] of Object.entries(zones)) {
      loadFloor(zone)
      const a = arrival(zone.spawn)
      if (!validSpot(...a)) issues.push([id, 'spawn'])
      for (const r of zone.rooms) {
        const [x, y, z, angle] = visitRoom(r),
          [dx, dz, rot] = r.door,
          [u, v] = [Math.sin(rot), Math.cos(rot)]
        const issuesHere = []
        if (!validSpot(x, z) || roomAt(x, z, zone) !== r) issuesHere.push('arrival')
        for (const [cx, cz, yaw] of r.doors || [r.door]) {
          for (let i = -5; i <= 8; i++) {
            const px = cx + (Math.sin(yaw) * i) / 10,
              pz = cz + (Math.cos(yaw) * i) / 10
            if (!validSpot(px, pz, 0.244)) {
              issuesHere.push('door ' + i + (!insidePlanBounds(px, pz, zone) ? ' bounds' : ''))
              break
            }
          }
        }
        for (let i = 2; i <= 18; i++) {
          let a = x + ((r.fit[0] - x) * i) / 20,
            b = z + ((r.fit[1] - z) * i) / 20
          if (!inPolygon(a, b, r.p)) {
            issuesHere.push('sightline')
            break
          }
        }
        const [startX, startZ] = [dx + 0.64 * u, dz + 0.64 * v]
        const scale = 0.19
        const queue = [[0, 0]],
          seen = new Set()
        let found = false
        const minX = Math.min(...r.p[0].map((v) => v[0])) - 1.25,
          maxX = Math.max(...r.p[0].map((v) => v[0])) + 1.25
        const minZ = Math.min(...r.p[0].map((v) => v[1])) - 1.25,
          maxZ = Math.max(...r.p[0].map((v) => v[1])) + 1.25
        for (let step = 0; step < queue.length; step++) {
          const [i, j] = queue[step],
            px = startX + i * scale,
            pz = startZ + j * scale
          if (Math.hypot(x - px, z - pz) < 0.32) {
            found = true
            break
          }
          for (let [da, db] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const k = (i + da) * 4096 + j + db,
              tx = px + da * scale,
              tz = pz + db * scale
            if (seen.has(k) || tx < minX || tx > maxX || tz < minZ || tz > maxZ) continue
            seen.add(k)
            if (validSpot(tx, tz, 0.244)) queue.push([i + da, j + db])
          }
        }
        if (!found) issuesHere.push('no path')
        if (r.fit[6].length === 0) issuesHere.push('empty rows')
        if (issuesHere.length) issues.push([id, r.id, ...issuesHere])
        all.push([id, r.id, x, y, z, angle])
      }
    }
    return { all, issues }
  })
  writeFileSync('ref/check.json', JSON.stringify(result))
  console.log(
    result.all.length,
    'arrivals,',
    result.issues.length,
    'issues',
    JSON.stringify(result.issues).slice(0, 1600),
  )
  if (result.issues.length || result.all.length < 349) process.exitCode = 1
} finally {
  await b.close()
}
