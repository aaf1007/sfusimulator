// Capture the local game and two friends in isolated browser sessions.
// Requires Chrome or Playwright Chromium and FFmpeg with libx264 and AAC.
// Run npm ci, npm run build and node scripts/launch-media.mjs from the root.
// The MP4 and PNGs go to ref/launch/media. Rebuild only the audio and final
// mux using node scripts/launch-score.mjs while ref/launch/work/game.mp4 exists.
// --proof renders an inspection sheet, --stills exports only the PNG set.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import sharp from 'sharp'
import { launch } from './browser.mjs'
import { startWalk } from './friends.mjs'
import { installCamera, installTitles, sequence } from './launch-scenes.mjs'

const work = 'ref/launch/work'
const media = 'ref/launch/media'
for (const dir of [work, media]) mkdirSync(dir, { recursive: true })
const proof = process.argv.includes('--proof')
const stills = process.argv.includes('--stills')
assert.ok(!(stills && proof), 'Use --stills or --proof separately')
const fps = 60
const screen = { width: proof ? 960 : 2560, height: proof ? 540 : 1440 }

async function load(browser, url, errors, outfit) {
  const page = await browser.newPage({ viewport: outfit ? { width: 480, height: 270 } : screen })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 180))
  })
  await page.addInitScript((costume) => {
    localStorage.setItem(
      'burnaby.v1',
      JSON.stringify({
        settings: { quality: costume ? 'Performance' : 'High', adaptive: false, tutorial: false },
        outfit: costume,
      }),
    )
  }, outfit)
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.qa?.game && window.ready, null, { timeout: 90000 })
  await page.evaluate(installCamera)
  return page
}

// All three players opt in to a loopback LAN walk. Use the real client
// for pose encoding, emotes and interpolation. Guests never go online.
async function group(browser, url, errors) {
  const pages = []
  for (const outfit of [
    { hoodie: 3, style: 3, hair: 1, skin: 2, pants: 4, glasses: 1, pack: 2 },
    { hoodie: 1, style: 2, hair: 0, skin: 3, pants: 2, headphones: 2, shoes: 4, pack: 1 },
  ]) {
    const friend = await load(browser, url, errors, outfit)
    pages.push(friend)
    const joined = friend.waitForResponse((r) => r.url().endsWith('/walk'))
    await friend.evaluate(
      (side) => {
        if (!qa.party) throw Error('Missing LAN host')
        qa.game.go({ x: 28.1 + side * 1.2, z: -24.55, yaw: Math.PI - side * 0.25 })
        qa.update(1 / 60)
      },
      pages.length === 1 ? -1 : 1,
    )
    assert.ok((await joined).ok())
  }
  return pages
}

async function poseTogether(main, friends) {
  await main.evaluate(() => qa.update(1 / 60))
  await main.waitForFunction(() => document.querySelectorAll('.companion').length === 2)
  for (const [i, page] of friends.entries()) {
    const sent = page.waitForResponse((r) => r.url().endsWith('/walk'))
    await page.evaluate(
      (gesture) => {
        qa.ui.games.emote(gesture)
        qa.update(1 / 60)
      },
      i === 0 ? 2 : 0,
    )
    assert.ok((await sent).ok())
  }
  const sent = main.waitForResponse((r) => r.url().endsWith('/walk'))
  await main.evaluate(() => {
    for (let j = 0; j < 7; j++) window.advanceShot({ name: 'friends', beats: 6 }, 0)
  })
  assert.ok((await sent).ok())
  await main.waitForFunction(() => document.querySelectorAll('.companion').length === 2)
}

const walk = await startWalk({ timeout: 600000 })
const server = await createServer({
  logLevel: 'warn',
  server: {
    host: '127.0.0.1',
    port: 0,
    open: false,
    hmr: false,
    watch: null,
    proxy: { '^/walk$': { target: walk.origin, changeOrigin: true, headers: { origin: walk.origin } } },
  },
  plugins: [
    {
      name: 'local-walk',
      transformIndexHtml(html) {
        return html.replace('<head>', '<head><meta name="campus-walk" content="1" data-compact>')
      },
    },
  ],
})
let browser, encoder
function encode() {
  return spawn(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-c:v',
      'mjpeg',
      '-i',
      'pipe:0',
      '-an',
      '-vf',
      'scale=1920:1080:flags=lanczos:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-colorspace',
      'bt709',
      '-c:v',
      'libx264',
      '-crf',
      '16',
      '-preset',
      'fast',
      '-threads',
      '5',
      '-g',
      '120',
      work + '/game.mp4',
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  )
}
const proofFrames = []
const movie = !stills && !proof
async function take(page, shot, guests, errors) {
  const n = shot.beats * 30
  await page.evaluate((s) => window.setupShot(s), shot)
  if (guests) await poseTogether(page, guests)
  for (let frame = 0; frame < n; frame++) {
    const middle = proof && frame === Math.floor(n * 0.5)
    const png = !proof && shot.still?.[0] === frame
    const { video, still } = await page.evaluate(
      ({ s, f, take, photo }) => {
        window.advanceShot(s, f)
        return {
          still: photo ? window.picture(s, f, true) : null,
          video: take ? window.picture(s, f, false) : null,
        }
      },
      { s: shot, f: frame, take: middle || movie, photo: png },
    )
    assert.deepEqual(errors, [])
    if (guests && frame === 44) {
      const emotes = await page.evaluate(() =>
        [...document.querySelectorAll('.companion')].map((l) => l.dataset.gesture),
      )
      assert.deepEqual(emotes.sort(), ['Dance', 'Wave'])
    }
    if (still) writeFileSync(media + '/' + shot.still[1] + '.png', Buffer.from(still, 'base64'))
    if (stills && png) break
    if (!video) continue
    const data = Buffer.from(video, 'base64')
    if (middle) {
      writeFileSync(work + '/' + shot.name + '.jpg', data)
      const i = proofFrames.length
      proofFrames.push({
        input: await sharp(data).resize({ width: 512 }).png().toBuffer(),
        left: 512 * (i % 2),
        top: 288 * Math.floor(i / 2),
      })
    } else if (!encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
  }
  const result = await page.evaluate(() => window.shotStats())
  if (!stills) {
    if (shot.name === 'exchange') assert.equal(result.cue, 'catch')
    if (shot.name === 'lava') assert.equal(result.step, 3)
    if (shot.name === 'basketball') assert.equal(result.score, 'Hoops · 1 / 1')
    if (shot.name === 'speedrun') assert.equal(result.step, 1)
  }
}
try {
  await server.listen()
  const site = server.resolvedUrls.local[0] + '?source=1'
  const lan = site + new URL(walk.invite).hash
  browser = await launch()
  const errors = []
  const single = await load(browser, site, errors)
  await single.evaluate(installTitles)
  if (movie) encoder = encode()
  const start = Date.now()
  for (const shot of sequence) {
    if (stills && !shot.still) continue
    const together = shot.name === 'friends'
    const guests = together ? await group(browser, lan, errors) : null
    const page = together ? await load(browser, lan, errors) : single
    if (together) await page.evaluate(installTitles)
    await take(page, shot, guests, errors)
    if (together) await Promise.all([page, ...guests].map((p) => p.close()))
    console.log('Captured', shot.name, Math.round((Date.now() - start) / 1000) + 's')
  }
  if (proof) {
    await sharp({
      create: {
        width: 1024,
        height: 288 * Math.ceil(proofFrames.length / 2),
        channels: 3,
        background: '#151620',
      },
    })
      .composite(proofFrames)
      .jpeg({ quality: 94 })
      .toFile(work + '/proof.jpg')
  }
  if (encoder) {
    const done = once(encoder, 'exit')
    encoder.stdin.end()
    assert.equal((await done)[0], 0)
  }
} finally {
  if (encoder?.exitCode === null) encoder.kill()
  await browser?.close()
  await server.close()
  await walk.close()
}
if (movie) await import('./launch-score.mjs')
