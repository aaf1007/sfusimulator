import { launch, site } from './browser.mjs'
import { writeFileSync } from 'node:fs'
const b = await launch()
try {
  const page = await b.newPage({ viewport: { width: 766, height: 426 } })
  const cameras = !!process.env.CAPTURE
  page.on('pageerror', (e) => {
    console.log(e)
    process.exitCode = 1
  })
  await page.goto(site)
  await page.waitForFunction(() => window.ready)
  await page.locator('[data-act=start]').click()
  await page.keyboard.press('h')
  const report = await page.evaluate(async (cameras) => {
    const { blussonStairs, flights } = await import('/src/flights.js')
    const qa = window.qa,
      { game, space, atlas, camera, renderer } = qa
    const logs = []
    // A fresh WebGL program on every return makes the step across
    // floors hitch. Run the same route twice with the same camera.
    const route = [
      'BLU-100',
      'BLU-200',
      'BLU-300',
      'SUB-3000',
      'SUB-4000',
      'SWH-100',
      'SWH-200',
      'DC-200',
      'DC-3000',
      'AQ-03',
      'AQ-04',
    ]
    function visit(level) {
      game.go(atlas.index.get('floor/' + level))
      if (game.p.level !== level) throw Error('Missing stair floor ' + level)
      qa.update(1 / 60)
    }
    for (const level of route) visit(level)
    const warmed = new Set(renderer.info.programs)
    for (const level of route) {
      visit(level)
      if (renderer.info.programs.some((program) => !warmed.has(program)))
        throw Error('Recompiled shaders when returning to ' + level)
    }
    for (let f of flights.filter((q) => !q.turn))
      for (let sign of [1, -1]) {
        const source = sign === 1 ? f.bottom : f.top,
          target = sign === 1 ? f.top : f.bottom
        const start = sign === 1 ? -0.94 : f.run + 0.76,
          angle = f.angle - (sign * Math.PI) / 2
        const p = game.p,
          lane = f.cascade ? sign * f.width * 0.23 : 0
        function startWalk(mode, pitch) {
          game.go(atlas.index.get('floor/' + source))
          Object.assign(p, {
            x: f.x + start * f.c + lane * f.s,
            z: f.z - start * f.s + lane * f.c,
            y: 0,
            yaw: angle,
            body: angle,
            pitch,
            mode,
          })
        }
        startWalk('first', sign === 1 ? 0.154 : -0.497)
        const input = { x: 0, z: 1, fast: false, rise: 0 }
        const views = [],
          issues = []
        let old = 0,
          lastShot = -1
        const lines = []
        let travel = 0,
          progress = 0
        for (let i = 0; i < 84 + f.run * 35; i++) {
          game.update(1 / 60, i / 60, input)
          const distance = (p.x - f.x) * f.c - (p.z - f.z) * f.s
          const y = p.y + (p.level === f.top ? f.height : 0)
          if (space.solid(p.x, p.y, p.z, 0.234)) issues.push('wall at ' + i)
          if (!space.insidePlanBounds(p.x, p.z)) issues.push('bounds at ' + i)
          if (i > 0 && Math.abs(old - y) > 0.244) issues.push('height at ' + i)
          old = y
          travel = (distance - start) * sign
          progress = sign === 1 ? distance / f.run : 1 - distance / f.run
          if (i % 20 === 0) lines.push([p.level, +distance.toFixed(2), +y.toFixed(2)])
          if (cameras && progress > lastShot / 4) {
            qa.update(0)
            views.push(renderer.domElement.toDataURL('image/jpeg', 0.9))
            lastShot++
          }
          if (progress > 1.08) break
        }
        if (p.level !== target || progress < 1.05) issues.push('stopped early')

        // On descent the local camera coordinates change by a storey.
        // In building coordinates the lens should move smoothly all the way.
        for (const pitch of [-0.63, 0.06]) {
          startWalk('third', pitch)
          const idle = { ...input, z: 0 }
          for (let i = 0; i < 40; i++) game.update(1 / 60, i / 60, idle)
          const lens = () => {
            const point = camera.position.clone()
            if (p.level === f.top) point.y += f.height
            return point
          }
          let previous = lens()
          for (let i = 0; i < 84 + f.run * 35; i++) {
            game.update(1 / 60, (40 + i) / 60, input)
            const next = lens()
            const { x, y, z } = camera.position
            if (next.distanceTo(previous) > 0.28) issues.push('camera jump at ' + i)
            if (space.solid(x, y - 0.07, z, 0.07, 0.16) || space.floorAt(x, z) > y)
              issues.push('camera clipped at ' + i)
            previous = next
            const along = (p.x - f.x) * f.c - (p.z - f.z) * f.s
            if (sign === 1 ? along > f.run + 0.61 : along < -0.58) break
          }
          if (p.level !== target) issues.push('third person missed landing')
        }
        logs.push({ source, target, lines, issues: [...new Set(issues)].slice(0, 10), views })
      }
    // Walk both stairwells through every turn and check the continuous
    // height in building coordinates, rather than the active storey frame.
    for (const f of flights.filter((q) => q.turn))
      for (const sign of [1, -1]) {
        const source = sign === 1 ? f.bottom : f.top,
          target = sign === 1 ? f.top : f.bottom
        game.go(atlas.index.get('floor/' + source))
        const point = (t, d) => [f.x + t * f.c + d * f.s, f.z - t * f.s + d * f.c]
        const lane = -sign * f.width * 0.25,
          knee = f.turn + 0.721
        const [x, z] = point(-0.836, lane),
          p = game.p
        Object.assign(p, {
          x,
          z,
          y: 0,
          mode: 'first',
          pitch: 0.08 * sign,
          vx: 0,
          vy: 0,
          vz: 0,
          grounded: true,
        })
        const goals = [point(knee, lane), point(knee, -lane), point(-0.773, -lane)]
        let h = sign > 0 ? 0 : f.height
        const issues = [],
          lines = [],
          views = []
        let switched = 0
        for (let i = 0; i < 600 && goals.length; i++) {
          const [a, b] = goals[0],
            old = p.level
          p.yaw = Math.atan2(p.x - a, p.z - b)
          game.update(1 / 60, i / 60, { x: 0, z: 1, rise: 0, fast: false })
          const next = p.y + (p.level === f.top ? f.height : 0)
          if (old !== p.level) switched++
          if (Math.abs(next - h) > 0.219) issues.push('jump at ' + i)
          if (space.solid(p.x, p.y, p.z, 0.234)) issues.push('wall at ' + i)
          if (!space.insidePlanBounds(p.x, p.z)) issues.push('bounds at ' + i)
          h = next
          if (i % 42 === 0) lines.push([p.level, +p.x.toFixed(2), +p.z.toFixed(2), +h.toFixed(2)])
          if (Math.hypot(p.x - a, p.z - b) < 0.132) goals.shift()
          if (cameras && source === 'LIB-03' && [6, 67, 119, 145, 176, 204, 241].includes(i)) {
            qa.update(0)
            views.push(renderer.domElement.toDataURL('image/jpeg', 0.9))
          }
        }
        if (switched !== 1 || goals.length || p.level !== target) issues.push('missed landing')
        logs.push({
          source: source + ' (' + Math.round(f.x) + ')',
          target,
          issues: issues.slice(0, 7),
          lines,
          views,
        })
      }
    // Turn across the glass beside each open flight. The far wall and the
    // handrail must come into view without the camera entering the backpack.
    for (const f of blussonStairs) {
      const issues = []
      const p = game.p
      game.go(atlas.index.get('floor/' + f.bottom))
      const x = f.x,
        z = f.z - 3
      Object.assign(p, { x, z, y: space.floorAt(x, z), mode: 'third', yaw: 0, pitch: 0.07, zoom: 7.76 })
      const idle = { x: 0, z: 0, fast: false, rise: 0 }
      for (let i = 0; i < 40; i++) game.update(1 / 60, i / 60, idle)
      for (let i = 0; i < 240; i++) {
        const distance = p.distance
        game.look(-Math.PI / 120, 0)
        game.update(1 / 60, (i + 40) / 60, idle)
        if (distance - p.distance > 0.34 || p.distance <= 0.68) issues.push('lost view at ' + i)
        const lens = camera.position
        if (space.solid(lens.x, lens.y - 0.055, lens.z, 0.066, 0.12)) issues.push('rail at ' + i)
      }
      if (p.level !== f.bottom || !p.grounded || Math.hypot(p.x - x, p.z - z) > 0.01)
        issues.push('left step during turn')
      logs.push({ source: f.bottom, target: 'full camera turn', issues: issues.slice(0, 7), lines: [], views: [] })
    }
    return logs
  }, cameras)
  for (let [j, { source, target, issues, lines, views }] of report.entries()) {
    console.log(
      source,
      'to',
      target,
      issues.length ? JSON.stringify(issues) + ' ' + JSON.stringify(lines) : 'ok',
    )
    if (issues.length) process.exitCode = 1
    for (let [i, img] of views.entries())
      writeFileSync('ref/step' + j + '-' + i + '.jpg', Buffer.from(img.split(',')[1], 'base64'))
  }
} finally {
  await b.close()
}
