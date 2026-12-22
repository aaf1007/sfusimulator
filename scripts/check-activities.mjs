import assert from 'node:assert/strict'
import { launch, site } from './browser.mjs'

const browser = await launch()
const errors = []
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  })
  const tap = (s) => page.locator(s).tap()
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(site)
  await page.waitForFunction(() => window.qa?.game, null, { timeout: 90000 })
  await page.evaluate(() => {
    qa.manual = true
    qa.step = (n = 1, values = {}) => {
      for (let i = 0; i < n; i++) {
        qa.game.update(1 / 60, i / 60, { x: 0, z: 0, rise: 0, fast: false, ...values })
        qa.ui.tick(1 / 60)
      }
      qa.ui.update()
    }
  })
  const update = () =>
    page.evaluate(() => {
      qa.step()
      qa.draw()
    })
  await tap('.home-games')
  await tap('[data-game=bike]')
  await update()
  assert.equal(await page.locator('.interact').innerText(), 'Dismount bike')
  await tap('.interact')
  await update()
  assert.match(await page.locator('.interact').innerText(), /Ride a bicycle/)
  await tap('.interact')
  await update()
  await page.keyboard.press('v')
  const racks = await page.evaluate(async () => {
    const { game, atlas, space, step, input } = qa
    const { p } = game
    const { rentalSpot, bikeRacks, rackNearby, rollsThrough } = await import('/src/riding.js')
    const ensure = (ok, message) => {
      if (!ok) throw Error(message)
    }
    ensure(p.ride === 1 && p.mode === 'first', 'First person on a bicycle')
    step(60, { z: 1 })
    const velocity = p.rideSpeed
    ensure(velocity > 3, 'No acceleration')
    step(10)
    ensure(p.rideSpeed > 0 && p.rideSpeed < velocity, 'No coasting')
    step(40, { z: -1 })
    ensure(!p.rideSpeed, 'No braking')
    const brakedAt = { x: p.x, z: p.z }
    step(90, { z: -1 })
    ensure(!p.rideSpeed && p.x === brakedAt.x && p.z === brakedAt.z, 'Held brake reversed')
    step(8)
    step(18, { z: -1 })
    ensure(!p.rideSpeed, 'Brief brake at rest reversed')
    step(48, { z: -1 })
    ensure(p.rideSpeed < -1 && p.rideSpeed > -2, 'Could not push back from rest')
    step(2)
    ensure(!p.rideSpeed, 'Coasted after reversing')
    game.toggleView()
    step(1)
    ensure(qa.scene.getObjectByName('Campus bicycle')?.parent?.visible, 'Missing bike model')
    game.flight()
    step()
    ensure(p.mode === 'fly' && !p.ride, 'Ride persisted in flight')
    game.flight()
    // Each rack should offer the action and a usable departure heading.
    for (const rack of bikeRacks) {
      const spot = rentalSpot(rack)
      game.go(spot)
      step()
      ensure(
        Math.abs(p.y - space.footing(spot.x, spot.z, rack.y)) < 0.01,
        `Borrowed on the wrong level at ${rack.x}, ${rack.z}`,
      )
      ensure(p.hint?.type === 'rent' && rackNearby(p) === rack, 'Arrived at the wrong rack')
      game.act()
      step(92, { z: 1, fast: true })
      ensure(p.ride === 1 && Math.hypot(p.x - spot.x, p.z - spot.z) > 1.45, 'Stuck at a rack')
      game.mount(0)
      ensure(!space.solid(p.x, p.y, p.z, 0.244), 'Dismounted inside an obstacle')
      // Walk right up to the stand, where the rack may be beside a wheel.
      game.go(spot)
      step(75, { z: 1 })
      ensure(
        p.hint?.type === 'rent' && rackNearby(p) === rack,
        'Lost the offer while approaching the rack',
      )
      const { x, z } = p
      game.act()
      ensure(p.ride === 1 && Math.hypot(p.x - x, p.z - z) <= 0.551, 'Could not mount beside the rack')
      const start = { x: p.x, z: p.z }
      step(81, { z: 1, fast: true })
      ensure(Math.hypot(p.x - start.x, p.z - start.z) > 1.3, 'Cannot pedal away after walking up')
      game.mount(0)
    }
    // Stop against the kerb below the eastern racks, then push back
    // uphill. A rider at rest used to start rolling downhill unprompted.
    const hill = rentalSpot({ x: 590.47, z: -71.92 })
    game.go(hill)
    ensure(game.mount(1), 'Unable to borrow above the downhill kerb')
    step(240, { z: 1 })
    ensure(!p.rideSpeed && hill.y - p.y > 1, 'Missed the downhill stop')
    step(8, { x: 1 })
    const bottom = p.y
    step(152, { z: -1 })
    ensure(p.rideSpeed < -1 && p.y - bottom > 0.2, 'Could not back up the slope')
    const uphill = { x: p.x, z: p.z }
    step(180)
    ensure(!p.rideSpeed && p.x === uphill.x && p.z === uphill.z, 'Rolled downhill from rest')
    game.mount(0)
    // The bench beside the ramp leaves a shallow opening to the east.
    // Mounting here used to swing the board 150 degrees back to the west.
    for (const [x, z] of [
      [-569, -8.4],
      [-568.8, -8.4],
      [-568.6, -8.5],
    ]) {
      game.go({ x, z, yaw: -Math.PI / 2 })
      ensure(game.mount(2), 'Could not step on the board by the Dining Commons')
      step(155, { z: 1 })
      ensure(p.x > x + 6.5, 'Board missed the exit past the bench at West Parkade')
      game.mount(0)
    }
    // Follow the wheel line through each seam in the pavement.
    for (const [x, z, yaw, distance] of [
      // Rack and Exchange turns
      [213.56, 60.46, -1.195, 0.48],
      [275.51, 2.49, 0.853, 0.48],
      [275.53, 2.5, 0.324, 0.48],
      // Sidewalks leading to the TASC 1 and South Sciences steps
      [300.7, 194.3, Math.PI / 2, 4.9],
      [300.7, 197.36, Math.PI / 2, 4.9],
      [-116.25, 202, Math.PI, 4.8],
    ]) {
      for (const ride of [1, 2]) {
        const rider = { y: space.floorAt(x, z), body: yaw, ride }
        for (let i = 0; i * 0.04 <= distance; i++) {
          const d = i * 0.04
          const u = x - d * Math.sin(yaw),
            v = z - d * Math.cos(yaw)
          const y = space.footing(u, v, rider.y)
          ensure(rollsThrough(rider, u, y, v), `Wheel caught at ${u}, ${v} on ride ${ride}`)
          rider.y = y
        }
      }
    }
    // Cross both kerb ramps on each Exchange platform without
    // steering off the narrow strip beside the shelter and stop pole.
    for (const x of [264.18, 275.41, 283.37, 291.42]) {
      for (const northbound of [true, false]) {
        game.go({ x, z: northbound ? -10 : -46, yaw: northbound ? 0 : Math.PI })
        ensure(game.mount(2), 'Could not skate onto an Exchange platform')
        const direction = northbound ? -1 : 1
        const end = northbound ? -44 : -10
        for (let i = 0; i < 540 && (end - p.z) * direction > 0; i++) step(1, { z: 1 })
        ensure((end - p.z) * direction <= 0 && Math.abs(x - p.x) < 0.4, 'Wheel caught on an Exchange platform')
        game.mount(0)
      }
    }
    // The road is cambered under the wider islands. Each kerb ramp meets
    // it along its whole width, not only under the island's centre line.
    for (const [x, width] of [
      [262.5, 4.95],
      [274.38, 2.84],
      [282.37, 2.88],
      [290.39, 2.83],
    ])
      for (let u = x - width / 2 + 0.1; u < x + width / 2 - 0.05; u += 0.2)
        for (const foot of [-40.4, -14.6]) {
          const step = Math.abs(space.floorAt(u, foot - 0.01) - space.floorAt(u, foot + 0.01))
          ensure(step < 0.012, `Exchange kerb ramp stepped ${step.toFixed(3)} m at ${u.toFixed(2)}, ${foot}`)
        }
    // Approach Applied Sciences both along the surveyed diagonal
    // from East Lot and straight down the centre of the entrance walk.
    for (const [z, yaw] of [
      [84.64, Math.atan2(249.45 - 231.8, 84.64 - 86.69)],
      [86.69, Math.PI / 2],
    ]) {
      game.go({ x: 249.45, z, yaw })
      ensure(game.mount(2), 'Could not skate from East Lot')
      step(266, { z: 1 })
      ensure(p.x < 234, 'Wheel caught at the Applied Sciences entrance walk')
      game.mount(0)
    }
    // Actual descending road between two groups of bicycle stands. Follow
    // it with only the same forward, turn, sprint and brake axes as a pad.
    const near = (x, z) => bikeRacks.find((q) => Math.hypot(q.x - x, q.z - z) < 0.1)
    const start = rentalSpot(near(552.71, -126.05))
    const end = rentalSpot(near(545.83, -44.31))
    game.go(start)
    step()
    const height = p.y
    const pad = { axes: [0, 0, 0, 0], buttons: [{}, {}, { pressed: true }] }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad], configurable: true })
    input.read(1 / 60)
    pad.buttons[2].pressed = false
    input.read(1 / 60)
    ensure(p.ride === 1, 'Controller failed to mount')
    let braked = false
    for (let frame = 0; frame < 900; frame++) {
      const dx = p.x - end.x,
        dz = p.z - end.z
      const distance = Math.hypot(dx, dz)
      if (distance < 1) break
      if (!braked && height - p.y > 1.5 && p.rideSpeed > 7) {
        step(37, { z: -1 })
        ensure(p.rideSpeed < 4, 'Downhill braking failed')
        braked = true
      }
      const angle = Math.atan2(dx, dz) - p.yaw
      const diff = Math.atan2(Math.sin(angle), Math.cos(angle))
      step(1, { x: Math.min(1, Math.max(-1, -diff * 10)), z: Math.abs(diff) < 0.45 ? 1 : 0, fast: true })
      ensure(!space.solid(p.x, p.y, p.z, 0.235), 'Rode through wall')
    }
    ensure(braked && height - p.y > 4 && rackNearby(p), 'Did not reach the lower rack')
    pad.buttons[2].pressed = true
    input.read(1 / 60)
    delete navigator.getGamepads
    ensure(!p.ride, 'Controller failed to dismount')
    ensure(game.mount(1), 'Could not borrow at second rack')
    ensure(!rollsThrough(p, p.x, p.y + 0.18, p.z), 'Bicycle climbed a stair')
    // Hit the closed parkade grille at an angle, pivot and leave. A
    // reversing turn used to bury the rear wheel and pin the rider here.
    const gate = atlas.index.get('point/central-parkade')
    for (const ride of [1, 2]) {
      for (const side of [-1, 1]) {
        game.go(ride === 1 ? rentalSpot(gate) : gate)
        ensure(game.mount(ride), 'Could not start the parkade ride')
        const yaw = -Math.PI / 2 + side * 0.14
        Object.assign(p, { x: gate.x, y: gate.y, z: gate.z, yaw, body: yaw })
        step(240, { z: 1 })
        const stop = p.x
        ensure(stop > -255 && !p.rideSpeed, 'Did not reach the grille')
        const length = ride === 1 ? 0.895 : 0.45
        ensure(stop + length * Math.cos(0.14) < -253.433, 'Wheel went through the grille')
        const turnRate = ride === 1 ? 1.94 : 2.28
        for (let i = 0; i < Math.round(((Math.PI + 0.14) / turnRate) * 60); i++) {
          step(1, { x: side })
          ensure(rollsThrough(p, p.x, p.y, p.z), 'Turn wedged a wheel against the grille')
        }
        step(90, { z: 1 })
        ensure(p.x < stop - 3, 'Could not turn around at the parkade')
        game.mount(0)
      }
    }
    // The aisle reaches the railing below the SECB. Ride up to the
    // landing, dismount, then take the south steps to the doors.
    game.go({ x: 365.7, z: 144.2, yaw: Math.PI / 2 })
    ensure(game.mount(2), 'Cannot mount in East Lot')
    for (let i = 0; i < 360 && p.x > 348.4; i++) step(1, { z: 1 })
    ensure(p.x <= 348.4 && p.z > 143 && p.z < 145, 'Blocked East Lot approach')
    game.act()
    step(5)
    ensure(!p.ride && p.hint?.target?.level !== 'SECB-100', 'Classroom prompt below the guard')
    for (const [x, z] of [[348.86, 148.8], [345.83, 148.8], [345.83, 142.27]]) {
      for (let i = 0; i < 210 && Math.hypot(p.x - x, p.z - z) > 0.18; i++) {
        p.yaw = Math.atan2(p.x - x, p.z - z)
        step(1, { z: 1 })
      }
      ensure(Math.hypot(p.x - x, p.z - z) <= 0.18, 'Blocked on the walk from the board to the classroom')
    }
    ensure(p.hint?.target?.guideName === 'SECB east', 'Missing classroom prompt on the upper landing')
    game.act()
    step(30)
    ensure(p.level === 'SECB-100' && p.hint?.type === 'exit', 'Could not enter from the parking stairs')
    game.act()
    step(5)
    ensure(!p.plan && p.x > 344 && p.y > -6.5, 'Wrong landing on return to East Lot')
    // Between cars the bike is longer than the gap is wide. A rider
    // trying a U-turn must still be able to straighten and push back.
    for (const [ride, x, yaw, steer] of [
      [1, -210.06, 0, 1],
      [1, -204.86, 0, -1],
      [1, -194.98, -Math.PI / 4, -1],
      [2, -211.62, Math.PI / 6, 1],
    ]) {
      game.go(rentalSpot(gate))
      ensure(game.mount(ride), 'Could not mount for the parking aisle')
      Object.assign(p, { x, y: -9.35, z: 15.75, yaw, body: yaw })
      ensure(rollsThrough(p, p.x, p.y, p.z), 'Illegal parking approach')
      step(180, { z: 1 })
      ensure(p.rideSpeed === 0 && p.z < 14.5, 'Did not reach the parked vehicles')
      const checkCamera = () => {
        const { x, y, z } = qa.camera.position
        ensure(p.distance > 0.68, 'Rider disappeared between cars')
        ensure(!space.solid(x, y - 0.08, z, 0.07, 0.17, y), 'Camera went inside a car')
      }
      for (let i = 0; i < (ride === 1 ? 97 : 83); i++) {
        step(1, { x: steer })
        checkCamera()
      }
      step(35)
      const start = { x: p.x, z: p.z }
      for (let i = 0; i < 215; i++) {
        const phase = p.phase
        step(1, { z: -1 })
        checkCamera()
        ensure(rollsThrough(p, p.x, p.y, p.z), 'Wheel crossed a car')
        ensure(!space.solid(p.x, p.y, p.z, space.outdoorRadius), 'Rider crossed a car')
        if (p.rideSpeed < -0.2) {
          const rotation = (phase - p.phase + 1) % 1
          ensure(rotation > 0 && rotation < 0.03, 'Wheel rotated the wrong way')
        }
      }
      ensure(Math.hypot(p.x - start.x, p.z - start.z) > 0.85, 'Wedged between cars')
      step(3)
      ensure(!p.rideSpeed, 'Release failed to stop the wheels')
      game.mount(0)
    }
    // At the rain garden a post by the east rim and a tree by the
    // north rim can pinch opposite ends of the bike during a U-turn.
    for (const [x, z, yaw] of [
      [227.83, -90.466, Math.PI / 2],
      [223.823, -100.461, Math.PI],
    ]) {
      for (const side of [-1, 1]) {
        game.go(rentalSpot({ x, z }))
        ensure(game.mount(1), 'Could not rent near the rain garden')
        Object.assign(p, { x, z, y: space.floorAt(x, z), yaw, body: yaw })
        step(120, { z: 1 })
        ensure(!p.rideSpeed && Math.hypot(p.x - x, p.z - z) > 0.9, 'Missed the pool rim')
        for (let i = 0; i < 98; i++) {
          step(1, { x: side })
          ensure(rollsThrough(p, p.x, p.y, p.z), 'Wheel overlapped a garden obstacle')
        }
        step(30)
        ensure(Math.cos(p.body - yaw) < -0.99, 'Could not turn away from the pool')
        const stop = { x: p.x, z: p.z }
        step(90, { z: 1 })
        ensure(Math.hypot(p.x - stop.x, p.z - stop.z) > 1.25, 'Pinned between the pool and a post')
        game.mount(0)
      }
    }
    // At the rounded fountain wall a wheel can look clear 2 cm ahead,
    // even though the first fraction of that move crosses the corner.
    for (const yaw of [(4 * Math.PI) / 3, (5 * Math.PI) / 3]) {
      game.go(atlas.index.get('point/fountain'))
      p.yaw = p.body = yaw
      step(230, { z: 1 })
      step(50)
      const before = { x: p.x, y: p.y, z: p.z }
      ensure(game.mount(2), 'Board could not leave the fountain')
      ensure(Math.hypot(before.x - p.x, before.z - p.z) < 0.56, 'Board moved too far on mount')
      ensure(!space.crossesWall(before, p.x, p.z, space.outdoorRadius), 'Mounted across a wall')
      const { x, z } = p
      step(90, { z: 1 })
      ensure(Math.hypot(p.x - x, p.z - z) > 1, 'Board stuck against the fountain')
      game.mount(0)
    }
    game.go(atlas.search('AQ 3182')[0])
    step()
    ensure(!p.ride && !game.mount(2) && !game.mount(1), 'Rode inside')
    return bikeRacks.length
  })
  console.log(
    racks,
    'rack departures, first/third person, touch and controller prompts, downhill braking, indoor reset passed',
  )
  // Jumping over the rim can put the player in the shallow water.
  // A board cannot cross that same rim to leave.
  await page.evaluate(() => {
    qa.game.go({ x: 211, z: -113.47, yaw: Math.PI / 2 })
    qa.step(10)
  })
  await page.keyboard.press('i')
  await tap('[data-game=skate]')
  await update()
  assert.equal(await page.evaluate(() => qa.game.p.ride), 0)
  assert.match(await page.locator('#message').textContent(), /dry, level ground/)
  await page.evaluate(() => {
    qa.step(120, { z: 1 })
    if (qa.game.p.x > 208) throw Error('Could not walk out of the pool')
    qa.game.go(qa.atlas.search('AQ 3182')[0])
    qa.step()
  })
  await page.keyboard.press('i')
  await tap('[data-game=skate]')
  // From indoors the board starts at the Reflecting Pond. A short push
  // used to pass before the front wheel stopped at the wall after 1.1 m.
  const board = await page.evaluate(() => {
    const { p } = qa.game
    const { x, z } = p
    qa.step(120, { z: 1 })
    const distance = Math.hypot(p.x - x, p.z - z)
    const speed = p.rideSpeed
    qa.step(48, { z: -1 })
    return {
      distance,
      speed,
      stopped: p.rideSpeed === 0,
      riding: p.ride === 2 && !!qa.scene.getObjectByName('Longboard'),
    }
  })
  assert.ok(board.riding && board.distance > 4 && board.speed > 1 && board.stopped, JSON.stringify(board))
  await tap('.interact')
  await page.keyboard.press('c')
  for (const type of ['shoes', 'pants']) await tap(`[data-pref=${type}][data-n="3"]`)
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    const visible = await page.evaluate(() => {
      const panel = document.querySelector('#panel').getBoundingClientRect()
      const targets = ['#mirror', '#save-look', '.style-groups', '.dismiss']
      return targets.every((sel) => {
        const rect = document.querySelector(sel).getBoundingClientRect()
        return (
          rect.height > 0 &&
          rect.top >= panel.top - 1 &&
          rect.bottom <= panel.bottom + 1 &&
          rect.left >= panel.left - 1 &&
          rect.right <= panel.right + 1
        )
      })
    })
    assert.ok(visible, 'Wardrobe cropped at ' + width + ' × ' + height)
  }
  await tap('[aria-label="Previous scarf"]')
  await tap('[aria-controls="appearance"]')
  await tap('[aria-label="Next headphones"]')
  await tap('#save-look')
  const { outfit } = await page.evaluate(() => JSON.parse(localStorage.getItem('burnaby.v1')))
  assert.equal(outfit.pants, 3)
  assert.equal(outfit.shoes, 3)
  assert.equal(outfit.headphones, 1)
  assert.equal(outfit.scarf, 3)
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('i')
    await tap(`[data-gesture="${i}"]`)
    assert.equal(
      await page.evaluate(() => {
        qa.step()
        return qa.game.p.wave > 1 && qa.game.p.emote
      }),
      i,
    )
  }
  await page.keyboard.press('i')
  await tap('[data-game=ball]')
  await update()
  await tap('.interact')
  await update()
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [568, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    const bounds = await page.evaluate(() => {
      qa.step()
      const { bottom } = document.querySelector('.shot-meter').getBoundingClientRect()
      const { top } = document.querySelector('.interact').getBoundingClientRect()
      return { top, bottom }
    })
    assert.ok(bounds.bottom <= bounds.top, `Shot meter covers the action at ${width} x ${height}`)
  }
  const { scores, holds } = await page.evaluate(() => {
    const { ui } = qa,
      hub = ui.games
    hub.endFree()
    hub.free('ball')
    const now = performance.now.bind(performance)
    let time = now()
    performance.now = () => time
    const scores = [],
      holds = []
    const meter = () => {
      hub.tick(1 / 60)
      return document.querySelector('.shot-meter i').style.left
    }
    // Neither closing a menu in the background nor returning focus with a
    // menu still open should restart the meter. Test both orders.
    const interrupt = (actions) => {
      const readings = [meter()]
      for (const [i, action] of actions.entries()) {
        if (i) time += 300
        if (action === 'focus' || action === 'blur') window.dispatchEvent(new Event(action))
        else ui.act(action)
        readings.push(meter())
      }
      holds.push(readings)
    }
    function shoot(timing, actions) {
      ui.act('interact')
      if (actions) {
        time += 240
        interrupt(actions)
        timing -= 240
      }
      time += timing
      ui.act('interact')
      for (let i = 0; i < 140; i++) {
        time += 1000 / 60
        hub.tick(1 / 60)
      }
      scores.push(document.querySelector('.shot-meter b').textContent)
    }
    try {
      shoot(483)
      shoot(200)
      shoot(483)
      shoot(483, ['map', 'blur', 'close', 'focus'])
      shoot(483, ['back', 'blur', 'focus', 'close'])
      shoot(483, ['blur', 'focus'])
      shoot(483, ['photo', 'back'])
      shoot(483, ['hide', 'back'])
    } finally {
      performance.now = now
    }
    return { scores, holds }
  })
  assert.deepEqual(scores.slice(0, 3), ['Hoops · 1 / 1', 'Hoops · 1 / 2', 'Hoops · 2 / 3'])
  for (const [i, readings] of holds.entries()) {
    assert.ok(parseFloat(readings[0]) > 0)
    assert.deepEqual([...new Set(readings)], [readings[0]])
    assert.equal(scores[i + 3], `Hoops · ${i + 3} / ${i + 4}`)
  }
  // The three Central Gym pitches share side aisles. Both painted edges
  // and the nearby strip of floor belong to the same pair of hoops.
  const sidelines = await page.evaluate(async () => {
    const { courtAt } = await import('/src/sports.js')
    const { venues } = await import('/src/gym.js')
    const gym = venues['Central Gym']
    const misses = []
    for (const [dx, , , , width] of gym.pitches) {
      const center = gym.x + dx
      for (const side of [-1, 1]) {
        for (const edge of [-0.33, 0, 0.4]) {
          const x = center + side * (width / 2 + edge)
          const court = courtAt({ x, z: gym.z, level: 'LDC-01' })
          if (court?.x !== center) misses.push({ x, expected: center, actual: court?.x })
        }
      }
    }
    return misses
  })
  assert.deepEqual(sidelines, [])
  const outdoorGame = (id) =>
    page.evaluate((id) => {
      const { game, ui, atlas } = qa
      const hub = ui.games
      const court = atlas.index.get(id)
      const { yaw } = court
      hub.endFree()
      game.go(court)
      qa.step()
      const prompt = hub.cue()?.text
      ui.act('interact')
      const now = performance.now.bind(performance)
      let time = now()
      const scores = []
      try {
        performance.now = () => time
        for (const angle of [yaw, yaw + Math.PI]) {
          game.p.yaw = angle
          ui.act('interact')
          time += 483
          ui.act('interact')
          for (let i = 0; i < 140; i++) {
            time += 1000 / 60
            hub.tick(1 / 60)
          }
          scores.push(document.querySelector('.shot-meter b').textContent)
        }
      } finally {
        performance.now = now
      }
      game.go(atlas.index.get('point/bolton'))
      qa.step()
      const cleared = !game.p.sport
      hub.free('ball')
      qa.step()
      return { prompt, scores, cleared, gym: game.p.level }
    }, id)
  for (const id of ['point/bolton-court', 'point/school-court']) {
    assert.deepEqual(await outdoorGame(id), {
      prompt: 'Play basketball',
      scores: ['Hoops · 1 / 1', 'Hoops · 2 / 2'],
      cleared: true,
      gym: 'LDC-01',
    })
  }
  await page.keyboard.press('i')
  await tap('[data-game=snowball]')
  const snow = await page.evaluate(() => {
    const { game, ui, scene } = qa
    qa.step()
    const before = scene.children.length
    const mode = game.p.snowDay
    ui.act('interact')
    const launched = scene.children.length > before
    for (let i = 0; i < 360; i++) ui.tick(1 / 60)
    const clear = scene.children.length === before
    ui.act('weather')
    return [mode, launched, clear, !game.p.sport && !game.p.snowDay]
  })
  assert.deepEqual(snow, [true, true, true, true])
  const weather = page.locator('[data-setting=weather]')
  const inspectWeather = () =>
    page.evaluate(() => {
      qa.step()
      const { sport, snowDay } = qa.game.p
      return [qa.settings.weather, sport, snowDay]
    })
  await page.keyboard.press('i')
  await tap('[data-game=snowball]')
  await page.evaluate(() => qa.ui.act('settings'))
  assert.equal(await weather.inputValue(), 'Snow')
  await weather.selectOption('Rain')
  assert.deepEqual(await inspectWeather(), ['Rain', null, false])
  await page.keyboard.press('Escape')
  await page.keyboard.press('i')
  await tap('[data-game=snow]')
  await tap('.start-course')
  await page.evaluate(() => qa.ui.act('settings'))
  assert.equal(await weather.inputValue(), 'Snow')
  assert.ok(await weather.isDisabled())
  assert.equal((await inspectWeather())[0], 'Rain')
  await page.keyboard.press('Escape')
  await page.evaluate(() => qa.ui.act('endGame'))
  await page.evaluate(() => qa.ui.act('settings'))
  assert.ok(await weather.isEnabled())
  assert.equal(await weather.inputValue(), 'Rain')
  assert.deepEqual(errors, [])
  console.log('Skateboard, outfit and gestures, basketball timing, snowballs and mobile layouts passed')
} finally {
  await browser.close()
}
