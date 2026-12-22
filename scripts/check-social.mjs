import { launch, site } from './browser.mjs'
const b = await launch()
try {
  const page = await b.newPage({ viewport: { width: 776, height: 430 } })
  await page.goto(site)
  await page.waitForFunction(() => window.ready)
  await page.locator('[data-act=start]').click()
  const result = await page.evaluate(async () => {
    const { game, atlas, space } = window.qa
    const { p } = game
    const { social } = await import('/src/flights.js')
    const { guidance } = await import('/src/guide.js')
    const guide = guidance(game, atlas, null)
    const floor = (k) => atlas.index.get('floor/' + k)
    const report = []
    const where = () => [p.level, +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)]
    let t = 0,
      previous = 0
    function tick(speed = 1) {
      t += 1 / 60
      game.update(1 / 60, t, { x: 0, z: speed, rise: 0, fast: false })
      const h = p.y + (p.level === social.top ? social.height : 0)
      if (!p.seat && Math.abs(previous - h) > 0.244) throw Error('uneven ' + [previous, h, where()])
      previous = h
      if (space.solid(p.x, p.y, p.z, 0.218) || !space.insidePlanBounds(p.x, p.z))
        throw Error('wall ' + where())
    }
    function walk(x, z, cap = 460) {
      for (let i = 0; i < cap; i++) {
        if (Math.hypot(p.x - x, p.z - z) < 0.123) return
        p.yaw = Math.atan2(p.x - x, p.z - z)
        tick()
      }
      throw Error('stuck ' + where() + ' walking to ' + x + ',' + z)
    }
    function arrive(x) {
      game.go(floor(social.bottom))
      Object.assign(p, { x, z: 87.484, y: 0, yaw: 0, vx: 0, vz: 0 })
      previous = 0
      tick(0)
      walk(x, 82.404)
      if (p.level !== social.top) throw Error('landing ' + where())
    }
    function atTable(j) {
      const x = -98.657 + j * 2.741
      walk(x, 82.448)
      for (let i = 0; i < 10; i++) tick(0)
      if (p.hint?.type !== 'seat') throw Error('missing chair ' + where())
      game.act()
      if (!p.seat || Math.abs(p.y + social.height / 2 - 1.177) > 0.01)
        throw Error('seat height ' + where())
      report.push(where())
      game.update(1 / 60, t, { x: 0, z: 0, rise: 0, fast: false })
      game.act()
      if (p.seat) throw Error('unable to stand')
    }
    arrive(-101.609)
    const { studentSeats } = await import('/src/inside.js')
    const bench = studentSeats.filter((s) => s.public && s.z === 81.005)
    if (bench.length !== 4) throw Error('Missing bench at the Social Steps')
    for (const seat of bench) {
      walk(seat.x, 82.48)
      walk(seat.x, 81.64)
      for (let i = 0; i < 10; i++) tick(0)
      if (p.hint?.target !== seat || !game.act() || p.seat !== seat)
        throw Error('Cannot use the bench ' + where())
      game.update(1 / 60, t, { x: 0, z: 0, rise: 0, fast: false })
      game.act()
      if (p.seat) throw Error('Cannot stand at the bench')
      walk(seat.x, 82.48)
    }
    for (let i = 0; i < 3; i++) atTable(i)
    walk(-92.138, 82.477)
    walk(-92.138, 87.155)
    if (p.level !== social.bottom || p.y !== 0) throw Error('narrow stair ' + where())
    report.push(where())
    arrive(-92.138)
    atTable(2)
    const target = floor('SUB-3000')
    for (let i = 0; i < 3300; i++) {
      const step = guide.run(target)
      if (step.arrived) {
        report.push(where())
        return report
      }
      if (step.act || !p.path?.length) throw Error('no path ' + where())
      const [x, z] = p.path[1]
      p.yaw = Math.atan2(p.x - x, p.z - z)
      tick()
    }
    throw Error('missed atrium ' + where() + ' ' + JSON.stringify(p.path?.slice(0, 4)))
  })
  console.log('Social steps, three café tables, side stair and return to atrium', result)
} finally {
  await b.close()
}
