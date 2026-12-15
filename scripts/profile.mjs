import { launch, site } from './browser.mjs'
import { writeFileSync } from 'node:fs'
const browser = await launch()
try {
  const [width, height] = (process.env.SIZE || '1440x900').split('x').map(Number)
  const p = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: parseFloat(process.env.DPR || '1'),
  })
  p.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 334))
  })
  p.on('pageerror', (e) => console.error(e))
  await p.goto(site)
  await p.waitForFunction(() => window.ready)
  await p.locator('[data-act=start]').click()
  await p.keyboard.press('h')
  let report = {}
  const places = process.argv.slice(2)
  for (let spot of places.length
    ? places
    : ['pond', 'mall', 'west', 'stadium', 'residence', 'AQ 3182', 'SUB 2400']) {
    const stats = await p.evaluate(
      async ({ spot, quality, period }) => {
        const { game, atlas, scene, renderer, camera, settings, water } = window.qa
        if (quality) settings.quality = quality
        window.dispatchEvent(new Event('resize'))
        game.go(atlas.scenes.find((s) => s.key === spot) || atlas.search(spot)[0])
        const wait = (dt) => new Promise((r) => setTimeout(r, dt))
        await wait(550)
        const frame = () => new Promise((r) => requestAnimationFrame(r))
        const samples = []
        const start = await frame(),
          first = window.qa.frames
        let last = start,
          frames = first
        while (performance.now() - start < period) {
          if (window.qa.frames !== frames) {
            const t = performance.now()
            samples.push(t - last)
            frames = window.qa.frames
            last = t
          }
          await frame()
        }
        samples.sort((a, b) => a - b)
        const fps = +((1000 * (frames - first)) / (last - start)).toFixed(1)
        const { calls, triangles } = renderer.info.render
        const { geometries, textures } = renderer.info.memory
        const report = {
          fps,
          median: Math.round(samples[Math.floor(samples.length / 2)]),
          p95: Math.round(samples[Math.floor(samples.length * 0.95)]),
          calls,
          triangles,
          geometries,
          textures,
        }
        const groups = {},
          meshes = {},
          restore = []
        for (let child of scene.children) {
          child.traverseVisible((obj) => {
            if (!obj.isMesh && !obj.isLine && !obj.isPoints) return
            for (let k of ['onBeforeRender', 'onBeforeShadow']) {
              let f = obj[k]
              restore.push(() => (obj[k] = f))
              obj[k] = function (...args) {
                const key = k === 'onBeforeShadow' ? 'shadow' : args[2] === camera ? 'eye' : 'reflect'
                const material = Array.isArray(obj.material) ? obj.material[0] : obj.material
                f.apply(obj, args)
                const geo = obj.geometry
                const tris = Math.round(
                  (Math.min(geo.drawRange.count, (geo.index || geo.attributes.position)?.count || 0) *
                    (obj.isInstancedMesh ? obj.count : 1)) /
                    3,
                )
                const name = child.name || (child.isMesh ? child.geometry.type : child.type)
                const meshName =
                  name + ' / ' + geo.type + ' / ' + (material.name || material.type) + ' #' + obj.id
                let a = (groups[name] ??= { total: 0, calls: 0, eye: 0, reflect: 0, shadow: 0 })
                a[key] += tris
                a.total += tris
                a.calls++
                meshes[meshName] = (meshes[meshName] || 0) + tris
              }
            }
          })
        }
        window.qa.update(0.016)
        for (let op of restore) op()
        report.groups = Object.fromEntries(
          Object.entries(groups).sort((a, b) => b[1].total - a[1].total),
        )
        report.top = Object.entries(meshes)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 12)
        return report
      },
      { spot, quality: process.env.QUALITY, period: Number(process.env.MS || 1500) },
    )
    const { groups, top, ...metrics } = stats
    console.log(spot, JSON.stringify(metrics))
    report[spot] = stats
    writeFileSync('ref/' + (process.env.OUT || 'performance') + '.json', JSON.stringify(report, null, 2))
  }
} finally {
  await browser.close()
}
