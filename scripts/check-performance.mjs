// A repeatable local rendering sample, not a substitute for a physical phone.
// Measure frames where the game actually draws, not every browser callback.
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { launch } from './browser.mjs'
import { Player, pond, site } from './online-client.mjs'

if (!['localhost', '127.0.0.1'].includes(new URL(site).hostname)) throw Error('Use a local test Worker.')
const browser = await launch(),
  players = [],
  errors = [],
  samples = []
let timer

// Exercise recovery separately so injected delays never enter the FPS sample.
async function checkRecovery(page, initialWidth) {
  await page.evaluate(() => {
    const schedule = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) => schedule(() => setTimeout(() => fn(performance.now()), 57))
    window.restoreFrames = () => {
      window.requestAnimationFrame = schedule
    }
  })
  await page.waitForFunction((width) => document.querySelector('#world').width < width, initialWidth, {
    timeout: 9000,
  })
  await page.evaluate(() => window.restoreFrames())
  await page.evaluate(() => {
    const world = document.querySelector('#world')
    const gl = world.getContext('webgl2')
    const ext = gl.getExtension('WEBGL_lose_context')
    if (!ext) throw Error('WebGL context loss simulation is unavailable')
    world.addEventListener(
      'webglcontextlost',
      () => {
        setTimeout(() => ext.restoreContext(), 350)
      },
      { once: true },
    )
    world.addEventListener(
      'webglcontextrestored',
      () => {
        renderTimes.length = 0
        window.recovered = true
      },
      { once: true },
    )
    ext.loseContext()
  })
  await page.waitForFunction(() => window.recovered && renderTimes.length >= 12, null, {
    timeout: 15000,
  })
  await page.locator('.cloud-party').filter({ hasText: '8 / 8' }).waitFor()
  assert.equal(await page.locator('.companion').count(), 7)
  console.log('Adaptive downscaling and recovery from a WebGL context loss passed')
}
try {
  for (let i = 0; i < 7; i++) {
    const bot = new Player()
    await bot.enter({ mode: 'public' })
    players.push(bot)
  }
  let phase = 0
  timer = setInterval(() => {
    phase += 0.34
    players.forEach((bot, i) => {
      const x = -26 + Math.cos(phase / 2 + i) * 1.5 + i * 1.35
      const z = 6 + Math.sin(phase / 2 + i) * 1.5
      bot.send({
        type: 'pose',
        pose: {
          ...pond,
          x,
          z,
          a: ((phase / 2) % (Math.PI * 2)) - Math.PI,
          y: 0.16,
          speed: 0.75,
          stride: (phase * 0.8) % 1,
          wear: [i, 1, i % 6, i % 6, 1, 0, 0, i % 5, i % 4, i % 4],
        },
      })
    })
  }, 340)
  for (const [name, width, height, density, throttle] of [
    ['phone', 390, 844, 3, 1],
    ['laptop', 1366, 768, 1, 4],
  ]) {
    const mobile = name === 'phone'
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: density,
      isMobile: mobile,
      hasTouch: mobile,
    })
    page.on('pageerror', (e) => errors.push(e.message))
    const cdp = await page.context().newCDPSession(page)
    // Each new browser context has a cold cache. Throttle only the initial
    // page load so it cannot change WebSocket timing during the frame test.
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 80,
      downloadThroughput: 1500000,
      uploadThroughput: 300000,
    })
    await page.addInitScript(() => {
      let ready = false
      Object.defineProperty(window, 'ready', {
        get: () => ready,
        set(value) {
          ready = value
          if (value) performance.mark('campus-ready')
        },
      })
      let drew = false
      const clear = WebGL2RenderingContext.prototype.clear
      WebGL2RenderingContext.prototype.clear = function (mask) {
        if (this.canvas.id === 'world') drew = true
        return clear.call(this, mask)
      }
      window.renderTimes = []
      function track(ms) {
        if (drew) renderTimes.push(ms)
        drew = false
        requestAnimationFrame(track)
      }
      requestAnimationFrame(track)
    })
    await page.goto(site)
    await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
    const startup = await page.evaluate(() => {
      const ready = performance.getEntriesByName('campus-ready')[0].startTime
      const navigation = performance.getEntriesByType('navigation')[0]
      const assets = performance
        .getEntriesByType('resource')
        .filter((entry) => entry.startTime < ready && !new URL(entry.name).pathname.startsWith('/api/'))
      return {
        startupMs: Math.round(ready),
        startupBytes: assets.reduce(
          (total, entry) => total + entry.encodedBodySize,
          navigation.encodedBodySize,
        ),
      }
    })
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
    })
    await page.locator('.online-start').click()
    await page.getByRole('button', { name: 'Join public campus' }).click()
    await page.locator('.cloud-party').filter({ hasText: '8 / 8' }).waitFor({ timeout: 45000 })
    await page.waitForFunction(() => document.querySelectorAll('.companion').length === 7)
    await page.keyboard.press('Escape')
    await page.locator('.pause [data-act=settings]').click()
    const quality = page.locator('[data-setting=quality]')
    assert.equal(await quality.inputValue(), mobile ? 'Performance' : 'Balanced')
    if (!mobile) await quality.selectOption('Performance')
    assert.ok(await page.locator('[data-setting=adaptive]').isChecked())
    await page.keyboard.press('Escape')
    await page.waitForTimeout(1300)
    const before = await page.locator('#world').evaluate((c) => [c.width, c.height])
    assert.ok(before[0] * before[1] <= 920000)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle })
    await page.evaluate(() => {
      renderTimes.length = 0
    })
    await page.keyboard.down('ArrowRight')
    await page.waitForTimeout(9500)
    await page.keyboard.up('ArrowRight')
    const data = await page.evaluate(() => {
      const world = document.querySelector('#world')
      return {
        stamps: renderTimes,
        size: [world.width, world.height],
        connected: document.querySelector('.cloud-party').textContent,
      }
    })
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
    const { stamps, size } = data
    assert.match(data.connected, /8 \/ 8/)
    assert.ok(stamps.length > 10)
    const gaps = stamps
      .slice(1)
      .map((t, i) => t - stamps[i])
      .sort((a, b) => a - b)
    const renderedFps = Math.round(((1000 * gaps.length) / (stamps.at(-1) - stamps[0])) * 10) / 10
    const p95FrameMs = Math.round(gaps[Math.floor(gaps.length * 0.95)])
    const sample = {
      name,
      width,
      height,
      density,
      throttle,
      ...startup,
      before,
      after: size,
      renderedFps,
      p95FrameMs,
      peers: 7,
    }
    samples.push(sample)
    console.log(sample)
    await page.screenshot({ path: 'ref/graphics-' + name + '.jpg', quality: 82 })
    if (mobile) await checkRecovery(page, size[0])
    await page.locator('.cloud-party').click()
    await page.getByRole('button', { name: 'Leave', exact: true }).click()
    await page.close()
  }
  assert.deepEqual(errors, [])
  mkdirSync('ref', { recursive: true })
  writeFileSync('ref/performance.json', JSON.stringify(samples, null, 2))
} finally {
  clearInterval(timer)
  for (const p of players) p.leave()
  await browser.close()
}
