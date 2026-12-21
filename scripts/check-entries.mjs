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
    function forwardFromExit() {
      const { x, z } = p
      for (let i = 0; i < 30; i++) game.update(1 / 30, 0, { x: 0, z: 1, rise: 0, fast: false })
      return !p.plan && p.grounded && Math.hypot(p.x - x, p.z - z) > 2
    }
    for (const [i, door] of entrances.entries()) {
      const { x, y, z, yaw, level } = door
      const check = (ok, message) => {
        if (!ok) issues.push([i, level, message])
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
        // A second exit on the far wall can be outside the render range.
        const pane = scene
          .getObjectsByProperty('name', 'View outside')
          .find(({ position, geometry, rotation }) => {
            if (!door.foyer.glazed) return Math.hypot(position.x - face.x, position.z - face.z) < 0.2
            const dx = position.x - face.x,
              dz = position.z - face.z
            return (
              Math.abs(rotation.y - face.yaw) < 0.001 &&
              Math.abs(dx * Math.sin(face.yaw) + dz * Math.cos(face.yaw)) < 0.2 &&
              Math.hypot(dx, dz) + face.radius < geometry.parameters.width / 2
            )
          })
        check(pane?.material.map?.isRenderTargetTexture, 'Missing exterior through the glass')
        if (pane && door.foyer.glazed) {
          // A long window used to spend almost its entire texture behind
          // the viewer. Verify the crop also follows a sudden turn.
          const { camera } = window.qa
          const texture = pane.material.map
          check(texture.repeat.x > 2, 'Full-length panorama at the door')
          const normal = camera.position.clone().set(0, 0, 1).applyQuaternion(pane.quaternion)
          const { width, height } = pane.geometry.parameters
          for (const angle of [1.02, -1.02, 0]) {
            p.yaw = face.yaw + angle
            update(0.016)
            let samples = 0
            for (const x of [-0.92, 0, 0.92])
              for (const y of [-0.94, 0, 0.94]) {
                const ray = camera.position.clone().set(x, y, 0.5).unproject(camera).sub(camera.position)
                const distance = pane.position.clone().sub(camera.position).dot(normal) / ray.dot(normal)
                if (distance <= 0) continue
                const hit = pane.worldToLocal(camera.position.clone().addScaledVector(ray, distance))
                const u = 0.5 + hit.x / width,
                  v = 0.5 + hit.y / height
                if (u < 0 || u > 1 || v < 0 || v > 1) continue
                const s = texture.offset.x + texture.repeat.x * u,
                  t = texture.offset.y + texture.repeat.y * v
                check(s >= 0 && s <= 1 && t >= 0 && t <= 1, 'Window crop missed the view')
                samples++
              }
            check(samples > 0, 'No rays reached the glass')
          }
        }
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
      check(p.arrival > 0 && forwardFromExit(), 'Blocked return from the entrance')
    }
    // Enter beside a guard or a post, where the usual view from the
    // middle of the landing can leave the player facing an obstacle.
    for (const [level, x, y, z, yaw] of [
      ['RCB-07', -18.72, -6.739, -95.52, Math.PI / 2],
      ['RCB-09', -75.032, -0.032, -80.509, -Math.PI / 2],
      ['SECB-100', 306.032, -6.334, 140.63, -Math.PI / 2],
      ['SECB-100', 346.348, -6.334, 143.84, Math.PI / 2],
      ['TC-03', -278.19, -6.01, 16.862, 0],
      ['SWH-200', 141.3, 3.215, -66.494, 0],
      ['SCB-03', 7.02, 2.08, 62.43, Math.PI],
    ]) {
      game.go({ x, y, z, yaw })
      update(0.02)
      game.act()
      for (let j = 0; j < 12; j++) game.update(1 / 30, 0, { x: 0, z: 0, rise: 0, fast: false })
      if (p.level !== level || p.hint?.type !== 'exit') {
        issues.push([level, 'Missing exit', x, z, p.level, p.hint?.type])
        continue
      }
      game.act()
      if (Math.hypot(p.x - x, p.y - y, p.z - z) > 0.05 || !forwardFromExit())
        issues.push([level, 'Blocked exit at edge', x, z, p.x, p.y, p.z])
    }
    function walkTo(x, z, hz = 30) {
      const gap = () => Math.hypot(x - p.x, z - p.z)
      for (let i = 0; i < hz * 17 && gap() > 0.13; i++) {
        p.yaw = Math.atan2(p.x - x, p.z - z)
        game.update(1 / hz, 0, { x: 0, z: 1, rise: 0, fast: false })
      }
      return gap() < 0.19
    }
    // Walk along the atrium instead of immediately retracing the entry.
    // A return shortcut by itself cannot serve the other garden doors.
    const garden = entrances.filter((d) => d.level === 'BLU-100' && d.z > -120)
    if (garden.length !== 3) issues.push(['BLU', 'Missing garden doors', garden.length])
    for (const from of garden) {
      for (const to of garden) {
        if (to === from) continue
        game.go({ x: from.x, y: from.y, z: from.z, yaw: from.yaw })
        update(0.02)
        game.act()
        if (!to.foyer || p.level !== to.level || !walkTo(to.landing[0], to.landing[1])) {
          issues.push(['BLU', 'Blocked atrium', from.z, to.z])
          continue
        }
        p.yaw = to.yaw + Math.PI
        update(0.02)
        if (p.hint?.type !== 'exit' || p.hint.target !== to) {
          issues.push(['BLU', 'Wrong garden exit', from.z, to.z])
          continue
        }
        game.act()
        if (p.plan || Math.hypot(p.x - to.x, p.z - to.z) > 0.15 || !forwardFromExit())
          issues.push(['BLU', 'Wrong garden landing', from.z, to.z, p.x, p.z])
      }
    }
    // Follow the path across the service lane and under the portico.
    // A second set of posts used to block the first turn at the eaves.
    for (const door of entrances.filter((d) => d.level === 'BLU-200')) {
      game.go({ x: 259.86, z: -57.58, yaw: 0 })
      for (const [x, z] of [
        [259.88, -69.17],
        [259.68, -73.39],
        [door.x, door.z],
      ]) {
        if (!walkTo(x, z) || Math.abs(p.y - 3.12) > 0.12) {
          issues.push(['BLU', 'Obstructed portico', x, z, p.x, p.y, p.z])
          break
        }
      }
      if (p.hint?.target !== door) issues.push(['BLU', 'Wrong lobby door', door.x, p.x, p.z])
    }
    for (const x of [263.86, 273.78]) {
      if (!space.solid(x, 3.12, -69.04, 0.12)) issues.push(['BLU', 'Missing pier', x])
    }
    game.go({ x: 274.83, z: -71.81 })
    if (!walkTo(281, -72.3) || Math.abs(p.y - 3.22) > 0.14)
      issues.push(['BLU', 'Blocked east walk', p.x, p.z])
    // The stair and ramp run parallel to the classroom block. The short
    // line straight across the striped aisle ends at the outside guard.
    const block = entrances.filter((door) => door.level === 'SECB-100')
    const east = block.find((door) => door.x > 340)
    const west = block.find((door) => door.x < 315)
    for (const z of [132.31, 142.27, 149.5]) {
      game.go({ x: 345.18, z, yaw: east.yaw })
      if (Math.hypot(p.x - 345.18, p.z - z) > 0.03)
        issues.push(['SECB', 'Snapped away from open pavement', z, p.x, p.z])
    }
    for (const offset of [-0.5, 0, 0.5]) {
      game.go({ x: 365.7, z: 144.2 + offset, yaw: east.yaw })
      for (let j = 0; j < 225; j++) {
        game.update(1 / 30, 0, { x: 0, z: 1, rise: 0, fast: false })
        if (p.hint?.target === east) {
          issues.push(['SECB', 'Door offered from the lower lot', p.x, p.z, p.y])
          break
        }
      }
      if (p.x < 346.84 || p.x > 347.46 || p.y > -7.18)
        issues.push(['SECB', 'Missed guard or blocked aisle', p.x, p.z, p.y])
    }
    for (const hz of [24, 60]) {
      for (const z of [133.8, 148.8]) {
        game.go({ x: 365.7, z: 144.2, yaw: east.yaw })
        if (
          !walkTo(348.86, 144.2, hz) ||
          !walkTo(348.86, z, hz) ||
          !walkTo(345.83, z, hz) ||
          !walkTo(east.x, east.z, hz) ||
          p.hint?.target !== east ||
          Math.abs(p.y - east.y) > 0.05
        )
          issues.push(['SECB', 'East Lot to landing', hz, z, p.x, p.y, p.z])
      }
    }
    // The two street doors share the same teaching corridor. Walk its
    // entire length and use the exit at the opposite end in both directions.
    for (const [enter, leave] of [
      [east, west],
      [west, east],
    ]) {
      game.go({ x: enter.x, y: enter.y, z: enter.z, yaw: enter.yaw })
      update(0.02)
      if (p.hint?.target === enter) game.act()
      const face = p.plan?.exits?.find((q) => q.door === leave)
      if (
        !face ||
        !walkTo(face.x + Math.sin(face.yaw) * 0.78, face.z) ||
        p.hint?.type !== 'exit' ||
        p.hint.target !== leave
      ) {
        issues.push(['SECB', 'Cannot reach opposite door', enter.x, p.x, p.z])
        continue
      }
      game.act()
      if (p.plan || Math.hypot(p.x - leave.x, p.z - leave.z) > 0.24 || Math.abs(p.y - leave.y) > 0.06)
        issues.push(['SECB', 'Wrong return landing', p.x, p.y, p.z])
      const x = p.x,
        z = p.z
      for (let i = 0; i < 30; i++) game.update(1 / 30, 0, { x: 0, z: 1, rise: 0, fast: false })
      if (Math.hypot(p.x - x, p.z - z) < 2 || p.plan)
        issues.push(['SECB', 'Walked into guard after exit', x, z, p.x, p.z])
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
    const streetViews = entrances.filter((door) => door.foyer).length
    return { doors: entrances.length, exits: exits.size, streetViews, tests, issues }
  })
  console.log(result)
  if (result.issues.length) process.exitCode = 1
} finally {
  await browser.close()
}
