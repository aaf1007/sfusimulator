import { launch, site } from './browser.mjs'
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 642, height: 386 } })
  page.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.error(msg.text().slice(0, 440))
      process.exitCode = 1
    }
  })
  await page.goto(site)
  await page.waitForFunction(() => window.ready)
  await page.locator('[data-act=start]').click()
  const result = await page.evaluate(async () => {
    const { game, atlas, space, scene, update, entrances } = window.qa
    const inside = await import('/src/inside.js')
    const { p } = game
    const issues = []
    let tests = 0
    // Compare long indexed rings, including exact corners, to the direct
    // even-odd scan. Use every hall and room in the public floor plans.
    function reference(x, z, rings) {
      let parity = false
      for (const polygon of rings) {
        let v = polygon.at(-1)
        for (const u of polygon) {
          if (u[1] > z !== v[1] > z && x < u[0] + ((z - u[1]) * (v[0] - u[0])) / (v[1] - u[1]))
            parity = !parity
          v = u
        }
      }
      return parity
    }
    for (const plan of Object.values(atlas.indoors)) {
      for (const polygon of [...plan.halls, ...plan.rooms.map((r) => r.p)]) {
        if (!polygon.some((r) => r.length >= 32)) continue
        for (const ring of polygon) {
          for (const [x, z] of ring) {
            for (const d of [0, -1e-6, 0.001, 0.67]) {
              tests++
              if (space.inPolygon(x + d, z - d, polygon) !== reference(x + d, z - d, polygon))
                throw Error('Polygon index differs at ' + [plan.key, x, z, d])
            }
          }
        }
      }
    }
    // Include the new materials in the library receiving court.
    p.groundView = 'first'
    game.go({ x: -159, z: -81, yaw: Math.PI })
    update(0.02)
    const glass = scene.getObjectByName('View into the lobby')
    for (const [i, door] of entrances.entries()) {
      const { x, y, z, yaw, level } = door
      const check = (ok, message) => {
        if (!ok) issues.push([i, level, message])
      }
      // The old raised car park stopped every approach to the east
      // classroom door. Start on the far side of the striped aisle.
      if (level === 'SECB-100' && x > 340) {
        for (const offset of [-0.5, 0, 0.5]) {
          game.go({ x: 365.7, z: z + offset, yaw })
          for (let j = 0; j < 225 && p.hint?.target !== door; j++)
            game.update(1 / 30, 0, { x: 0, z: 1, rise: 0, fast: false })
          check(p.hint?.target === door, 'Cannot walk from East Lot')
        }
      }
      // A door can share its coordinates with an unrelated terrace.
      const top = space.footing(x, z)
      if (top > y + 1.5) {
        game.go({ x, y: top, z, yaw })
        update(0.02)
        check(Math.abs(p.y - top) < 0.5 && p.hint?.target !== door, 'Door visible from upper deck')
      }
      game.go({ x, y, z, yaw })
      const height = space.footing(p.x, p.z, p.y)
      check(Math.abs(height - y) < 0.5, 'Wrong entrance height')
      const solids = space.solid(p.x, p.y, p.z, 0.238)
      update(0.02)
      check(p.hint?.target === door, 'Missing entrance prompt')
      check(
        !p.plan &&
          !inside.currentFloor() &&
          !inside.landings &&
          !inside.walkGrid &&
          !inside.studentSeats.length,
        'Indoor state leaked outside',
      )
      check(
        glass.visible && Math.hypot(glass.position.x - x, glass.position.z - z) < 4.3,
        'Missing or mismatched lobby view',
      )
      check(
        space.footing(p.x, p.z, p.y) === height && space.solid(p.x, p.y, p.z, 0.238) === solids,
        'Walkable surface changed during preview',
      )
      check(!space.roomAt(p.x, p.z), 'Indoor collision still enabled')
      game.act()
      update(0.02)
      check(p.plan && p.plan === inside.currentFloor() && p.level === level, 'Wrong destination')
      check(!!inside.walkGrid && !!inside.landings, 'Missing indoor navigation')
      check(!glass.visible, 'Portal still visible from inside')
      if (door.wingArea) {
        const pin = atlas.features.find((q) => q.level === level && q.area.id === door.wingArea)
        check(pin && atlas.closestDoor(level, 0, 0, pin) === door, 'Study area entrance')
        check(pin && inside.wingAt(p.x, p.z) === inside.wingFor(pin), 'Wrong study area')
        check(atlas.search('math west')[0] === pin, 'Math West not found')
        check(atlas.search('WMX 2830')[0]?.room?.id === '2830', 'Math West alias')
      }
      for (const id of door.wingRooms || []) {
        const pin = atlas.rooms.find((q) => q.level === level && q.room.id === id)
        check(pin && atlas.closestDoor(level, 0, 0, pin) === door, 'Incorrect directions for ' + id)
        check(pin && inside.wingAt(p.x, p.z) === inside.wingFor(pin), 'Wrong corridor for ' + id)
      }
      check(!space.solid(p.x, p.y, p.z, 0.238), 'Arrival inside wall')
      // The return prompt waits out the arrival fade. Existing nearby
      // seats and floor controls still take priority over a shortcut out.
      if (!door.gallery) check(p.hint?.type !== 'exit', 'Immediate return during arrival')
      for (let j = 0; j < 12; j++) game.update(1 / 30, 0, { x: 0, z: 0, rise: 0, fast: false })
      if (door.foyer) {
        const face = p.plan.exits.find((v) => v.door === door)
        check(p.hint?.type === 'exit', 'Missing lobby return')
        p.yaw = face.yaw
        // Walk back up to the inside face. Moving past the place where
        // the player entered must still offer this particular exit.
        const u = face.x + Math.sin(face.yaw) * 0.79,
          v = face.z + Math.cos(face.yaw) * 0.79
        for (let j = 0; j < 80 && Math.hypot(p.x - u, p.z - v) > 0.14; j++) {
          p.yaw = Math.atan2(p.x - u, p.z - v)
          game.update(1 / 30, 0, { x: 0, z: 1, rise: 0, fast: false })
        }
        check(Math.hypot(p.x - u, p.z - v) < 0.18, 'Obstructed foyer')
        p.yaw = face.yaw
        update(0.02)
        check(p.hint?.target === door && p.hint.type === 'exit', 'Wrong street exit')
        const pane = scene.getObjectByName('View outside')
        check(pane?.material.map?.isRenderTargetTexture, 'Missing exterior through the glass')
      }
      if (p.hint?.type === 'exit') game.act()
      else {
        check(['levels', 'seat', 'passage', 'shop'].includes(p.hint?.type), 'Missing return prompt')
        game.exit()
      }
      update(0.02)
      check(
        !p.plan &&
          !inside.currentFloor() &&
          Math.abs(p.y - y) < 0.5 &&
          Math.hypot(p.x - x, p.z - z) < 1.55,
        'Incorrect return location',
      )
    }
    // Fast travel straight to a room has no outside pose to retrace. Try
    // one destination per exit, including the narrow upper walk at Saywell.
    const exits = new Set()
    for (const pin of atlas.index.values()) {
      if (!pin.level || !['room', 'area', 'floor'].includes(pin.kind)) continue
      const door = atlas.closestDoor(pin.level, pin.x, pin.z, pin, { forExit: true })
      if (!door) {
        issues.push([pin.id, 'Missing outside destination'])
        continue
      }
      if (exits.has(door)) continue
      exits.add(door)
      game.go(pin)
      if (p.level !== pin.level) issues.push([pin.id, 'Wrong floor on direct visit'])
      game.exit()
      if (
        p.plan ||
        Math.hypot(p.x - door.x, p.z - door.z) > 1.6 ||
        Math.abs(p.y - door.y) > 0.7 ||
        space.solid(p.x, p.y, p.z, space.outdoorRadius) ||
        space.crossesWall(door, p.x, p.z, space.outdoorRadius)
      )
        issues.push([pin.id, 'Unsafe exit from direct visit', p.x, p.y, p.z])
    }
    return { doors: entrances.length, exits: exits.size, tests, issues }
  })
  console.log(result)
  if (result.issues.length) process.exitCode = 1
} finally {
  await browser.close()
}
