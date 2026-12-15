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
    const { flights } = await import('/src/flights.js')
    const qa = window.qa,
      { game, space, atlas, camera, renderer } = qa
    const logs = []
    for (let f of flights.filter((q) => !q.turn))
      for (let sign of [1, -1]) {
        const source = sign === 1 ? f.bottom : f.top,
          target = sign === 1 ? f.top : f.bottom
        const start = sign === 1 ? -0.94 : f.run + 0.76,
          angle = f.angle - (sign * Math.PI) / 2
        game.go(atlas.index.get('floor/' + source))
        const p = game.p,
          lane = f.cascade ? sign * f.width * 0.23 : 0
        Object.assign(p, {
          x: f.x + start * f.c + lane * f.s,
          z: f.z - start * f.s + lane * f.c,
          yaw: angle,
          body: angle,
          pitch: sign === 1 ? 0.154 : -0.497,
          mode: 'first',
        })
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
          const y = p.y + (p.level === f.top ? f.height : 0),
            eye = camera.position.y + (p.level === f.top ? f.height : 0)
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
