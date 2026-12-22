// Exercise the real movement, entrances, collision grid, course timers, menus,
// and saves. Advance the simulation without asking WebGL to draw every step.
import assert from 'node:assert/strict'
import { launch, site } from './browser.mjs'

const browser = await launch()
const errors = []

async function prepare(page) {
  await page.goto(site)
  await page.waitForFunction(() => window.qa?.game, null, { timeout: 90000 })
  await page.evaluate(async () => {
    qa.manual = true
    const { game, ui, atlas, walking, camera } = qa
    const { guidance } = await import('/src/guide.js')
    const { artwork } = await import('/src/courses.js')
    const { hurdles } = await import('/src/challenge-world.js')
    const route = guidance(game, atlas, walking)
    const { p } = game,
      hub = ui.games
    const dt = 1 / 60,
      idle = { x: 0, z: 0, rise: 0, fast: false },
      sprint = { ...idle, z: 1, fast: true }
    qa.playCourse = ({ id, room, physicalInput = false }) => {
      if (!hub.run) hub.begin(id)
      const run = hub.run
      if (run.id !== id) throw Error('Unexpected active challenge')
      // Walk to every possible room assignment, including those reached via
      // the upper gallery and stairs. No position changes or simulated doors.
      if (room) run.targets = [atlas.rooms.find((q) => q.title === room)]
      const controls = physicalInput ? qa.input.read(dt) : sprint
      if (controls.z < 0.95 || !controls.fast) throw Error('Run input was not registered')
      let frame = 0,
        previous = null,
        last = [p.x, p.z],
        jumps = 0
      const move = (input) => {
        frame++
        game.update(dt, frame * dt, input)
        hub.tick(dt, run.start + frame * dt * 1000)
      }
      move(idle)
      if (id === 'lava') {
        for (const goal of run.targets) {
          p.yaw = Math.atan2(p.x - goal.x, p.z - goal.z)
          game.jump()
          for (let i = 0; i < 60 && hub.run; i++) move(i < 32 ? sprint : idle)
        }
      }
      while (hub.run && frame < 13000) {
        const target = run.targets[run.index]
        if (target !== previous) {
          previous = target
          route.reset()
        }
        const step = route.run(target)
        if (p.hint?.type === 'door' && p.hint.target === step.target) {
          game.act(target)
          move(idle)
          continue
        }
        if (id === 'exam' && p.room === target.room) {
          ui.act('interact')
          document.querySelector('.sit-here').click()
          move(idle)
          if (hub.run) move(sprint)
          continue
        }
        if (id === 'photo' && Math.hypot(p.x - target.x, p.z - target.z) < 3) {
          if (p.mode !== 'first') game.toggleView()
          camera.position.set(p.x, p.y + 1.68, p.z)
          const [x, y, z] = artwork[target.key]
          camera.lookAt(2 * p.x - x, y, 2 * p.z - z)
          const index = run.index
          ui.act('interact')
          if (run.index !== index) throw Error('Photography accepted a subject behind the camera')
          camera.lookAt(x, y, z)
          ui.act('interact')
          if (run.index !== index + 1) throw Error('Photography rejected a centred subject')
          if (hub.run) move(sprint)
          continue
        }
        if (['bus', 'hunt'].includes(id) && hub.cue()) {
          ui.act('interact')
          if (hub.run) move(sprint)
          continue
        }
        if (step.act || (!step.arrived && !p.path?.length))
          throw Error('No route for ' + id + ' at ' + step.title)
        const [x, z] = step.arrived ? [target.x, target.z] : p.path[1]
        p.yaw = Math.atan2(p.x - x, p.z - z)
        if (
          id === 'run' &&
          run.index === 3 &&
          p.grounded &&
          hurdles.some(([u]) => Math.abs(p.x - u - 1.8) < 0.1)
        ) {
          game.jump()
          jumps++
        }
        move(controls)
        if (frame % 90 === 0) {
          if (Math.hypot(p.x - last[0], p.z - last[1]) < 0.01)
            throw Error('Stuck in ' + id + ' at ' + step.title)
          last = [p.x, p.z]
        }
      }
      if (hub.result?.title !== 'Challenge complete')
        throw Error(id + ' did not finish. ' + hub.result?.summary)
      if (p.surface || p.challenge || p.courseHold) throw Error('Challenge controls were not released')
      if (id === 'run' && jumps !== 3) throw Error('Did not clear the three hurdles')
      if (id === 'photo') {
        const prints = document.querySelectorAll('.prints a')
        if (
          prints.length !== 3 ||
          [...prints].some((q) => !q.href.startsWith('data:image/jpeg;base64,') || q.href.length < 4200)
        )
          throw Error('Missing downloadable photo')
        const album = document.querySelector('.course-detail')
        if (album.scrollHeight > album.clientHeight || album.scrollWidth > album.clientWidth)
          throw Error('Album controls require scrolling')
        if (document.querySelector('#message.visible')) throw Error('Photo warning remained after finish')
      }
      return {
        id,
        seconds: Math.round(frame * dt),
        targets: run.targets.map((t) => t.title).filter(Boolean),
      }
    }
  })
}

async function speedrun(page, touch) {
  const activate = (locator) => (touch ? locator.tap() : locator.click())
  await activate(page.locator('.home-games'))
  assert.equal(await page.locator('.course-card').count(), 14)
  await activate(page.locator('[data-game=run]'))
  await activate(page.locator('.start-course'))
  const held = await page.evaluate(() => {
    const { ui, game } = qa
    const { p } = game
    const start = [p.x, p.y, p.z]
    game.jump()
    game.update(0.1, 0, { x: 0, z: 1, fast: true, rise: 0 })
    return p.courseHold && p.grounded && [p.x, p.y, p.z].every((v, i) => v === start[i])
  })
  assert.ok(held)
  let cdp
  if (touch) {
    cdp = await page.context().newCDPSession(page)
    const rect = await page.locator('#stick').boundingBox()
    const x = rect.x + rect.width / 2,
      y = rect.y + rect.height / 2
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 80 }] })
  } else {
    await page.keyboard.down('Shift')
    await page.keyboard.down('w')
  }
  const report = await page.evaluate(() => qa.playCourse({ id: 'run', physicalInput: true }))
  if (cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  else {
    await page.keyboard.up('w')
    await page.keyboard.up('Shift')
  }
  assert.ok(report.seconds >= 35 && report.seconds <= 50)
  assert.match(await page.locator('.course-best').innerText(), /Personal best/)
  const best = await page.evaluate(() => localStorage.getItem('burnaby.game.run'))
  await prepare(page)
  await activate(page.locator('.home-games'))
  assert.match(await page.locator('[data-game=run] small').innerText(), /Best/)
  await activate(page.locator('[data-game=run]'))
  await activate(page.locator('.start-course'))
  const after = await page.evaluate(() => {
    const { game, ui, atlas } = qa,
      hub = ui.games
    const { p } = game
    const challenge = hub.run
    hub.tick(0.1, challenge.start + 50)
    const far = challenge.targets[2]
    // A skipped ring on the right floor never advances the course.
    p.x = far.x
    p.z = far.z
    p.y = qa.space.floorAt(p.x, p.z)
    hub.tick(0.01, challenge.start + 100)
    if (challenge.index !== 0) throw Error('Skipped a checkpoint')
    if (game.mount(2)) throw Error('Rode during a speedrun')
    ui.act('reset')
    ui.act('fly')
    if (p.mode === 'fly' || p.x !== far.x) throw Error('Shortcut key allowed during speedrun')
    for (const travel of [
      () => game.go(atlas.scenes[1]),
      () => game.meet({ x: -21, y: 0, z: 12, a: 0, mode: 0 }, 1),
      () => game.flight(),
    ]) {
      if (!hub.run) hub.begin('run')
      travel()
      hub.tick(0.1, hub.run.start + 1000)
      if (hub.result?.title !== 'Try another run') throw Error('Fast travel was not detected')
    }
    return localStorage.getItem('burnaby.game.run')
  })
  assert.equal(after, best)
  await activate(page.locator('.start-course'))
  await page.keyboard.press('Escape')
  await activate(page.locator('[data-act=endGame]'))
  assert.equal(await page.locator('.course-hud:visible').count(), 0)
  console.log(
    touch ? 'Touch' : 'Keyboard',
    'AQ Speedrun, persistent best, shortcuts, cancel and retry passed',
  )
}

async function huntSightline(page) {
  await page.evaluate(() => {
    const { game, ui, space } = qa
    const { p } = game,
      hub = ui.games
    hub.begin('hunt')
    const run = hub.run
    // Just west of a trunk in the AQ grove. The raccoon is in range,
    // but only comes into view after walking north past the tree.
    p.x = 26.932
    p.z = -19.053
    p.y = space.floorAt(p.x, p.z)
    p.yaw = 0
    const dt = 1 / 60
    hub.tick(dt, run.start)
    if (hub.cue() || hub.interact() || run.found.size) throw Error('Spotted a raccoon through a tree')
    for (let i = 1; i <= 28; i++) {
      game.update(dt, i * dt, { x: 0, z: 1, rise: 0, fast: false })
      hub.tick(dt, run.start + 1000 * dt * i)
    }
    if (hub.cue()?.type !== 'spot') throw Error('Missing sighting beside the tree')
    ui.act('interact')
    if (run.found.size !== 1 || hub.cue()) throw Error('Did not collect exactly one visible raccoon')
    hub.quit()
    hub.begin('hunt')
    p.x = 32.913
    p.z = -19.347
    p.y = space.floorAt(p.x, p.z)
    hub.tick(dt, hub.run.start)
    if (hub.cue()?.type !== 'spot') throw Error('Visible raccoon blocked by the edge of a trunk')
    hub.quit()
  })
}

async function guessGestures(page) {
  const portrait = page.viewportSize()
  await page.setViewportSize({ width: 667, height: 375 })
  const map = page.locator('.guess-stage canvas')
  await map.waitFor()
  await map.evaluate((canvas) =>
    Promise.all(canvas.closest('#panel').getAnimations().map((a) => a.finished)),
  )
  const box = await map.boundingBox()
  const point = (id, u) => ({ id, x: box.x + box.width * u, y: box.y + box.height / 2 })
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const pick = () => page.evaluate(() => qa.ui.games.run.guess)
  const a = point(1, 0.3),
    b = point(2, 0.7)
  await touch('touchStart', a)
  await touch('touchStart', a, b)
  await touch('touchEnd', b)
  await touch('touchEnd')
  await touch('touchStart', a)
  await touch('touchMove', point(1, 0.15))
  await touch('touchMove', a)
  await touch('touchEnd')
  assert.ok(!(await pick()), 'A second finger or a returning drag placed a guess')
  const edge = point(1, 0.97)
  await page.touchscreen.tap(edge.x, edge.y)
  const pin = await pick()
  assert.ok(pin && pin.x > 300, 'A map control intercepted the right edge')
  await page.setViewportSize(portrait)
  await map.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  assert.deepEqual(await pick(), pin)
  await cdp.detach()
}

async function leaveGuess(page, touch) {
  const activate = (target) => (touch ? target.tap() : target.click())
  const best = await page.evaluate(() => {
    const { ui } = qa
    ui.games.begin('guess')
    ui.tick(0.01, ui.games.run.start + 1)
    ui.update()
    return localStorage.getItem('burnaby.game.guess')
  })
  await activate(page.locator('.interact'))
  await activate(page.getByRole('button', { name: 'Close map' }))
  assert.equal(await page.evaluate(() => qa.ui.games.run.id), 'guess')
  await activate(page.locator('.interact'))
  if (touch) {
    await guessGestures(page)
    await activate(page.locator('.guess-submit'))
    assert.match(await page.locator('.guess-submit').innerText(), /Next round/)
  }
  await activate(page.locator('.guessing [data-act=endGame]'))
  const saved = await page.evaluate(() => {
    const { ui, game } = qa
    ui.update()
    if (ui.games.run || game.p.challenge || game.p.courseHold || !ui.active())
      throw Error('Leaving GeoGuessing did not restore movement')
    return localStorage.getItem('burnaby.game.guess')
  })
  assert.equal(saved, best)
}

async function guess(page, touch) {
  await page.evaluate(() => {
    const { ui } = qa
    ui.games.begin('guess')
    ui.tick(0.01, ui.games.run.start + 1)
    ui.games.nextGuess()
    if (ui.games.run.index !== 0) throw Error('Skipped a round without a guess')
    ui.update()
  })
  for (let i = 0; i < 5; i++) {
    assert.equal(await page.locator('.locator:visible').count(), 0)
    await page.keyboard.press('m')
    assert.equal(await page.locator('#panel.directory:visible').count(), 0)
    await page.locator('.interact').click()
    const canvas = page.locator('.guess-stage canvas')
    await canvas.waitFor()
    await page.waitForTimeout(280)
    const pin = await page.evaluate(() => {
      const r = document.querySelector('.guess-stage canvas').getBoundingClientRect()
      const view = qa.ui.games.run,
        t = view.targets[view.index]
      const s = Math.min(r.width / 1050, r.height / 406)
      return { x: r.width / 2 + s * (t.x + 115), y: r.height / 2 + s * (t.z - 8) }
    })
    if (touch) await canvas.tap({ position: pin })
    else await canvas.click({ position: pin })
    await page.locator('.guess-submit').click()
    assert.match(await page.locator('.guess-readout').innerText(), /\+1000/)
    await page.locator('.guess-submit').click()
    await page.evaluate(() => qa.ui.update())
  }
  assert.match(await page.locator('.course-best').innerText(), /5,?000/)
  assert.match(await page.locator('#panel').innerText(), /New personal best!/)
  await page.locator('.course-controls [data-act=close]').click()
}

try {
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch ? { width: 390, height: 844 } : { width: 1040, height: 690 },
      hasTouch: touch,
      isMobile: touch,
    })
    page.on('pageerror', (e) => errors.push(e.message))
    await prepare(page)
    await speedrun(page, touch)
    if (!touch) {
      await page.keyboard.press('m')
      await page.locator('#finder').fill('Reflecting Pond')
      await page.locator('.map-run').click()
      await page.locator('.course-controls [data-act=close]').click()
      const results = await page.evaluate(() => {
        const { ui, game, atlas } = qa,
          hub = ui.games
        if (hub.run) throw Error('Preview started the timer')
        ui.mark(atlas.index.get('point/library'))
        const results = []
        for (const id of ['room', 'exam', 'snow', 'bus', 'hunt', 'lava', 'photo']) {
          results.push(qa.playCourse({ id }))
          ui.close()
        }
        hub.begin('late')
        const rooms = atlas.rooms.filter(
          (q) =>
            q.level === 'AQ-03' &&
            ['3149', '3150', '3153', '3154', '3159', '3181', '3182', '3003', '3005'].includes(q.room.id),
        )
        for (const room of rooms) {
          results.push(qa.playCourse({ id: 'late', room: room.title }))
          ui.close()
        }
        for (const id of ['bus', 'late', 'exam', 'snow']) {
          hub.begin(id)
          ui.act('back')
          const clock = document.getElementById('course-clock')
          hub.tick(0.01, hub.run.start - 1800)
          if (clock?.textContent !== 'Starts in 2s') throw Error('Missing countdown in menu')
          for (const seconds of [14, 2]) {
            hub.tick(0.01, hub.run.deadline - 1000 * seconds)
            if (!clock.textContent.includes('Timer running · ' + seconds + 's'))
              throw Error('Stale timer in menu for ' + id)
          }
          hub.tick(0.01, hub.run.deadline + 100)
          if (hub.result?.title !== 'Try another run') throw Error('No timeout for ' + id)
          ui.close()
        }
        hub.begin('lava')
        const start = hub.run.start
        for (let i = 1; i < 90 && hub.run; i++) {
          game.update(1 / 60, i / 60, { x: 0, z: 1, rise: 0, fast: true })
          hub.tick(1 / 60, start + (i * 1000) / 60)
        }
        if (!hub.result?.summary.includes('lava')) throw Error('Did not fall into lava')
        ui.close()
        ui.update()
        if (!document.querySelector('#pointer').textContent.includes('Bennett Library'))
          throw Error('Lost the previous pin')
        return results
      })
      console.log('Finished', results.length, 'routes, including every Late for Class destination')
    }
    await huntSightline(page)
    await leaveGuess(page, touch)
    await guess(page, touch)
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log('All ten challenges, albums, timeouts, pin and control restoration passed')
} finally {
  await browser.close()
}
