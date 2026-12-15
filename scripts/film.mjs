// Capture the live tour with a fixed time step. Launch the dev server first.
// Pass --stills to check each shot without encoding the entire film.
import { launch, site } from './browser.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const beat = 0.625,
  beats = [6, 6, 4, 4, 6, 4, 4, 4, 4, 5, 4, 4, 5, 4, 4, 4, 4, 4, 4, 4, 8]
const fps = 60,
  still = process.argv.includes('--stills'),
  folder = 'ref/tour'
const w = Number(process.env.WIDTH || 2400),
  h = Math.round((w / 16) * 9)
mkdirSync(folder, { recursive: true })
const b = await launch()
let encoder
try {
  const page = await b.newPage({ viewport: { width: w, height: h } })
  const issues = []
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text().slice(0, 136))
  })
  await page.goto(site)
  await page.waitForFunction(() => window.ready)
  const count = await page.evaluate(async () => {
    const q = window.qa
    q.manual = true
    q.settings.quality = 'High'
    q.settings.motion = true
    q.settings.people = true
    window.dispatchEvent(new Event('resize'))
    await Promise.all(
      ['860 140px Archivo', '770 54px Archivo', '500 22px Plex', '560 19px Manrope'].map((font) =>
        document.fonts.load(font),
      ),
    )
    const source = q.renderer.domElement
    const result = document.createElement('canvas')
    const w = (result.width = source.width),
      h = (result.height = source.height)
    const ctx = result.getContext('2d', { alpha: false })
    const leaf = new Path2D(document.querySelector('#leaf path').getAttribute('d'))
    const fade = (t, len) => {
      const u = Math.min(1, Math.max(0, t / len))
      return u * u * (3 - 2 * u)
    }
    function wash(strength, amount = 1) {
      const g = ctx.createLinearGradient(0, 1080 - amount * 1080, 0, 1080)
      g.addColorStop(0, '#030e1800')
      g.addColorStop(1, 'rgba(6,13,21,' + strength + ')')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 1920, 1080)
    }
    function logotype(x, y, size) {
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(size / 110, size / 110)
      ctx.font = '860 110px Archivo'
      ctx.fillStyle = '#fff'
      ctx.letterSpacing = '-6.8px'
      ctx.shadowColor = '#0e151959'
      ctx.shadowBlur = 23
      ctx.shadowOffsetY = 3
      ctx.fillText('SFU Simulator', 0, 0)
      ctx.translate(ctx.measureText('SFU Simulator').width + 39, -66)
      ctx.rotate(0.208)
      ctx.scale(0.787, 0.787)
      ctx.translate(-32, -32)
      ctx.fillStyle = '#f32947'
      ctx.fill(leaf)
      ctx.restore()
    }
    window.expose = (i, index, n, elapsed, duration) => {
      const t = index / n,
        age = t * duration,
        left = duration - age
      q.direct(i, t, 4 + elapsed + age, duration, 0)
      const shot = q.tour.shot
      ctx.save()
      ctx.drawImage(source, 0, 0, w, h)
      ctx.scale(w / 1920, h / 1080)
      const first = i === 0,
        final = i === q.tour.items.length - 1
      wash(0.49, 0.32)
      if (final) wash(0.59, 1)
      ctx.save()
      ctx.globalAlpha = fade(age, 0.295) * fade(left, 0.217)
      ctx.shadowColor = '#0808164f'
      ctx.shadowBlur = 13
      if (first) {
        const rise = 22 * (1 - fade(age, 0.714))
        ctx.translate(0, rise)
        logotype(91, 930, 127)
        ctx.fillStyle = '#fff'
        ctx.font = '500 25px Plex'
        ctx.letterSpacing = '2.5px'
        ctx.fillText('BURNABY MOUNTAIN   /   BRITISH COLUMBIA', 98, 995)
      } else if (final) {
        ctx.font = '860 110px Archivo'
        ctx.letterSpacing = '-6.8px'
        const scale = 1.26 + 0.033 * t
        logotype(960 - (ctx.measureText('SFU Simulator').width + 55) * scale * 0.5, 568, 110 * scale)
        ctx.letterSpacing = '2.95px'
        ctx.font = '500 22px Plex'
        ctx.fillStyle = '#fff'
        ctx.textAlign = 'center'
        ctx.fillText('BURNABY MOUNTAIN    /    BRITISH COLUMBIA', 960, 647)
      } else {
        ctx.translate(0, 10 * (1 - fade(age, 0.412)))
        ctx.fillStyle = '#fa1d40'
        ctx.fillRect(92, 913, 39, 5)
        ctx.fillStyle = '#fff'
        ctx.letterSpacing = '1.1px'
        ctx.font = '500 22px Plex'
        ctx.fillText(shot.place.toUpperCase(), 144, 923)
        ctx.letterSpacing = '-2.74px'
        ctx.font = '770 65px Archivo'
        ctx.fillText(shot.name, 90, 994)
      }
      ctx.restore()
      ctx.save()
      ctx.globalAlpha = 0.894
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'right'
      ctx.font = '560 17px Manrope'
      ctx.shadowColor = '#050d1b'
      ctx.shadowBlur = 9
      ctx.fillText('Map data © OpenStreetMap contributors', 1854, 1033)
      if (final)
        ctx.fillText('Independent simulation  ·  Unaffiliated with Simon Fraser University', 1854, 1005)
      ctx.restore()
      if (first || final) {
        ctx.fillStyle = '#080f18'
        ctx.globalAlpha = 1 - fade(first ? age : left, first ? 0.267 : 0.703)
        ctx.fillRect(0, 0, 1920, 1080)
      }
      ctx.restore()
      return result.toDataURL('image/jpeg', 0.973).split(',')[1]
    }
    return q.tour.items.length
  })
  assert.equal(count, beats.length)
  if (!still)
    encoder = spawn(
      'ffmpeg',
      [
        '-y',
        '-v',
        'error',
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
        '17',
        '-preset',
        'fast',
        '-threads',
        '6',
        '-g',
        '120',
        '-movflags',
        '+faststart',
        folder + '/pictures.mp4',
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    )
  const start = Date.now()
  let previous = 0,
    elapsed = 0
  for (const [i, units] of beats.entries()) {
    const duration = units * beat
    const next = Math.round((elapsed + duration) * fps),
      n = next - previous
    for (let j = still ? Math.floor(n * 0.511) : 0; j < n; j += still ? n : 1) {
      const jpeg = await page.evaluate((args) => window.expose(...args), [i, j, n, elapsed, duration])
      assert.deepEqual(issues, [])
      const frame = Buffer.from(jpeg, 'base64')
      if (still || j === Math.floor(n * 0.511)) writeFileSync(folder + '/' + i + '.jpg', frame)
      if (!still && !encoder.stdin.write(frame)) await once(encoder.stdin, 'drain')
    }
    elapsed += duration
    console.log(
      'Shot',
      i + 1,
      'of',
      count,
      'at',
      elapsed.toFixed(2),
      'seconds. Time spent',
      (Date.now() - start) / 1000,
    )
    previous = next
  }
  if (encoder) {
    const result = once(encoder, 'exit')
    encoder.stdin.end()
    assert.equal((await result)[0], 0)
  }
} finally {
  if (encoder?.exitCode === null) encoder.kill()
  await b.close()
}
