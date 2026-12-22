// Capture the cards from the same geometry and materials used for play.
// Run with the Vite development server available at SITE.
import { writeFileSync } from 'node:fs'
import { launch, site } from './browser.mjs'

const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 450 } })
  page.on('pageerror', (e) => console.error(e))
  await page.goto(site)
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  await page.locator('.play').click()
  const webp = await page.evaluate(async () => {
    const { game, atlas, camera, renderer, settings, ui } = qa
    const hub = ui.games
    const { p } = game
    const { transition } = await import('/src/weather.js')
    const { scavengers } = await import('/src/challenge-world.js')
    const width = 352,
      height = 198
    const canvas = document.createElement('canvas')
    canvas.width = width * 4
    canvas.height = height * 4
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    qa.manual = true
    settings.day = 2
    settings.people = false
    settings.quality = 'High'
    settings.motion = false
    qa.update(1)
    const point = (name) => atlas.index.get('point/' + name)
    function capture(i, from, focus, fov = 52) {
      qa.update(0.016)
      if (from) {
        camera.fov = fov
        camera.updateProjectionMatrix()
        camera.position.set(...from)
        camera.lookAt(...focus)
        qa.draw()
      }
      ctx.drawImage(renderer.domElement, (i % 4) * width, Math.floor(i / 4) * height, width, height)
    }
    function outside(key, mode = 'first') {
      p.groundView = mode
      game.go(point(key))
    }
    outside('transit', 'third')
    capture(0, [262.1, 3.22, -9.8], [266.5, 3.62, -17], 47)
    outside('pyramid', 'third')
    capture(1, [25.7, 2.2, -21.1], [28.84, 2.26, -30.66], 50)
    outside('pond')
    const group = scavengers([point('pond')])
    group.tick(1.23, { x: p.x - 1, z: p.z - 1 })
    capture(2, [p.x - 0.83, p.y + 0.61, p.z - 1.53], [p.x, p.y + 0.47, p.z], 43)
    group.dispose()
    capture(3, [-124, 109, 127], [-36, 5, -9], 45)
    hub.begin('lava')
    hub.tick(0.01, hub.run.start + 2)
    capture(4, [-129.4, -2.17, -1.3], [-139, -4.7, 0], 53)
    hub.exit()
    outside('transit')
    capture(5, [263.6, 3.67, -16.52], [267.2, 4.05, -22], 44)
    game.go(atlas.index.get('floor/AQ-03'))
    capture(6)
    outside('pond', 'third')
    settings.weather = 'Snow'
    transition('Snow', 0)
    capture(7, [p.x + 1.25, p.y + 1.13, p.z + 2.02], [-28, 3, -7])
    settings.weather = 'Clear'
    transition('Clear', 0)
    outside('avocado')
    capture(8, [-3.4, 1.88, -7.05], [-4.83, 1.79, -10.82], 48)
    game.go(atlas.search('AQ 3182')[0])
    capture(9)
    for (const mode of [1, 2]) {
      outside('pond', 'third')
      p.ride = mode
      p.phase = 0.23
      const c = Math.cos(p.body),
        s = Math.sin(p.body)
      capture(
        mode + 9,
        [p.x + 2.49 * c - 0.79 * s, p.y + 1.07, p.z - 2.49 * s - 0.79 * c],
        [p.x, p.y + 0.995, p.z],
        50,
      )
    }
    hub.free('ball')
    capture(12, [p.x + 1.2, 1.93, p.z + 1.4], [p.x - 0.55, 2, p.z - 4], 50)
    hub.endFree()
    outside('pond', 'third')
    hub.free('snowball')
    transition('Snow', 0)
    hub.interact()
    hub.tick(0.08)
    capture(13, [p.x - 2.04, p.y + 1.3, p.z - 0.5], [p.x - 0.45, p.y + 1.23, p.z - 0.5], 54)
    return canvas.toDataURL('image/webp', 0.9).split(',')[1]
  })
  writeFileSync('public/games.webp', Buffer.from(webp, 'base64'))
} finally {
  await browser.close()
}
