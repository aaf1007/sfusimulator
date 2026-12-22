import { launch, testSite } from './browser.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 350, height: 265 } })
  await page.goto(testSite)
  await page.waitForFunction(() => window.ready)
  const audit = await page.evaluate(async () => {
    const { entrances, indoors, space } = window.qa
    const I = await import('/src/inside.js'),
      { route, readPaths } = await import('/src/navigation.js')
    const { scenes, atlas } = await import('/src/atlas.js')
    const { transportLift } = await import('/src/transport-lift.js')
    const directory = atlas(indoors)
    const g = await readPaths(await (await fetch('/walking.bin')).arrayBuffer())
    const problems = [],
      routes = []
    function trace(g, key, a, b, limit = Infinity) {
      const path = route(g, a, b),
        out = !g.parts
      const issues = []
      if (path.length < 1) {
        problems.push([key, 'route'])
        return
      }
      let prev = a.y ?? null,
        length = 0,
        blocked = false
      const sample = (x, z) => {
        const y = space.footing(x, z, prev)
        let err = space.solid(x, y, z, out ? 0.264 : 0.244)
          ? 'wall'
          : !space.insidePlanBounds(x, z)
            ? 'bounds'
            : prev !== null && Math.abs(prev - y) > 0.274
              ? 'step'
              : ''
        if (err && !blocked) issues.push([err, +x.toFixed(3), +z.toFixed(3), +y.toFixed(3)])
        blocked = !!err
        prev = y
      }
      for (let i = 1; i < path.length; i++) {
        const [u, v] = path[i - 1],
          [x, z] = path[i]
        const d = Math.hypot(x - u, z - v),
          n = Math.ceil(d / 0.069)
        length += d
        for (let j = 0; j <= n; j++) sample(u + ((x - u) * j) / n, v + ((z - v) * j) / n)
      }
      if ((b.key === 'central-parkade' || transportLift.stops.includes(b)) && Math.abs(prev - b.y) > 0.1)
        issues.push(['wrong deck', prev, b.y])
      if (Math.round(length) > limit) issues.push(['detour', Math.round(length), limit])
      if (issues.length) problems.push([key, issues[0], issues.length])
      routes.push([key, path.length, Math.round(length)])
    }
    const start = scenes[0]
    for (const [i, d] of [...entrances, ...scenes.slice(1)].entries())
      trace(g, (d.key || d.level) + '__' + i, start, d)
    const parkade = directory.index.get('point/central-parkade')
    for (const z of [-24, 24]) {
      const road = { x: -263, z }
      trace(g, 'Central Parkade ' + z, road, parkade, 28)
    }
    const [street, middle, upper] = transportLift.stops
    for (const [label, z] of [
      ['south', 19.5],
      ['north', -20],
    ]) {
      const a = { x: -277.5, z },
        b = { x: -277.5, z: 0 }
      trace(g, 'TC crossing ' + label, a, b, 23)
      // Sample the street below the pedestrian gallery. A fixed height
      // limit above Level 2000 would start inside its north wall.
      const below = { x: -280, z: z * 0.73 }
      below.y = space.footing(below.x, below.z, street.y)
      trace(g, 'TC start below ' + label, below, b, 19)
    }
    // All three approaches end at the same map pixel on different decks.
    trace(g, 'TC island crossing', { x: -265, z: 22, y: street.y }, street, 12)
    trace(g, 'TC south corridor', { x: -280, z: 15.5, y: middle.y }, middle, 20)
    trace(g, 'TC upper walk', { x: -280, z: 15.5, y: upper.y }, upper, 21)
    for (const [id, plan] of Object.entries(indoors)) {
      I.loadFloor(plan)
      for (const pin of directory.features.filter((q) => q.level === id)) {
        const wing = I.wingFor(pin),
          goal = wing.areas.find((q) => q.area === pin.area)
        const name = id + '#' + pin.area.id
        if (!goal || !I.validSpot(goal.x, goal.z, 0.244)) {
          problems.push([name, 'invalid destination'])
          continue
        }
        trace(I.walkGrid, name, wing, goal)
      }
      for (const room of plan.rooms) {
        if (
          room.arcs ||
          (room.type === 'theatre' && ['BLU', 'SWH', 'AQ', 'RCB', 'EDB', 'WMC', 'ASB'].includes(room.b))
        ) {
          const [fx, fz, yaw, , , rise, rows] = room.fit,
            cs = Math.cos(yaw),
            sn = Math.sin(yaw)
          const [vx, , vz] = I.visitRoom(room)
          for (const [j, [x, z, ang]] of (room.doors || [room.door]).entries()) {
            const label = id + '/' + room.id + ' entrance ' + (j + 1)
            const a = { x: x + Math.sin(ang) * 0.667, z: z + Math.cos(ang) * 0.667 }
            trace(I.walkGrid, label + ' to view', a, { x: vx, z: vz })
            // Cross the side passage and step down onto the teaching floor.
            const side = Math.sign((x - fx) * cs - (z - fz) * sn)
            let stage
            for (const v of [rows[0][0] - 1.12, rows[0][0] - 1.39, 1.62, 2.1]) {
              for (const u of [side * 2.416, side * 1.673, side * 3.32, 0.181, -side * 2.21]) {
                const xx = fx + u * cs + v * sn,
                  zz = fz - u * sn + v * cs
                if (space.roomAt(xx, zz) !== room || !I.validSpot(xx, zz, 0.325)) continue
                if (
                  Math.abs(
                    space.roomHeight(room, xx, zz) - ((room.offset || 0) - rise * (rows.length - 1)),
                  ) > 0.02
                )
                  continue
                stage = { x: xx, z: zz }
                break
              }
              if (stage) break
            }
            if (stage) trace(I.walkGrid, label + ' to stage', a, stage)
            else problems.push([label, 'no floor position'])
          }
        }
        const [x, z, rot] = room.door
        const [a, b] = I.lobby(null, { room })
        trace(
          I.walkGrid,
          id + '/' + room.id,
          { x: a, z: b },
          { x: x - 0.51 * Math.sin(rot), z: z - 0.51 * Math.cos(rot) },
        )
      }
    }
    return { problems, routes }
  })
  console.log(audit.routes.length, audit.problems.length, JSON.stringify(audit.problems.slice(0, 12)))
  mkdirSync('ref', { recursive: true })
  writeFileSync('ref/routing.json', JSON.stringify(audit))
  if (audit.problems.length || audit.routes.length < 372) process.exitCode = 1
} finally {
  await browser.close()
}
