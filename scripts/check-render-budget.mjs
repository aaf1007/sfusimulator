// Count actual Three.js draws at a deterministic 60 Hz rather than comparing
// wall clock timings between different graphics drivers or CI machines.
import assert from 'node:assert/strict'
import { launch, testSite } from './browser.mjs'

// Turning in third person also moves the camera around the player. Use
// the normal zoom and keyboard turn speed at 30 fps, including portrait.
async function checkTurn(page, viewport) {
  await page.setViewportSize(viewport)
  await page.waitForFunction(({ width, height }) => {
    const canvas = document.querySelector('#world')
    return canvas.width === width && canvas.height === height
  }, viewport)
  const draws = await page.evaluate(() => {
    const { renderer, scene, camera, time } = window.qa
    const render = renderer.render
    let captures = 0
    renderer.render = function (world, eye, ...args) {
      if (world === scene && eye !== camera) captures++
      return render.call(this, world, eye, ...args)
    }
    const distance = window.qa.space.defaultCameraDistance
    const radius = distance * Math.cos(0.17)
    for (let frame = 0; frame < 80; frame++) {
      const angle = (2 * Math.PI * frame) / 80
      time.value += 1 / 30
      window.shot(
        -20.8 + radius * Math.sin(angle),
        1.27 + distance * Math.sin(0.17),
        11 + radius * Math.cos(angle),
        -20.8,
        1.27,
        11,
        1,
        camera.aspect < 1 ? 72 : 66,
      )
    }
    renderer.render = render
    return captures
  })
  console.log('Full turn at', viewport.width, 'px used', draws, 'reflections in 80 frames')
  assert.ok(draws >= 15 && draws <= 45)
}

const browser = await launch()
try {
  for (const quality of ['Performance', 'Balanced', 'High']) {
    const page = await browser.newPage({ viewport: { width: 920, height: 588 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200))
    })
    await page.addInitScript(
      (q) => localStorage.setItem('burnaby.v1', JSON.stringify({ settings: { quality: q } })),
      quality,
    )
    await page.goto(testSite)
    await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
    const result = await page.evaluate(async (performanceMode) => {
      const { renderer, scene, camera, water, time } = window.qa
      const { detailRange } = await import('/src/kit.js')
      const { resetLighting } = await import('/src/rendering.js')
      const render = renderer.render
      let reflections = 0,
        shadows = 0
      renderer.render = function (world, eye, ...args) {
        if (world === scene && eye !== camera) reflections++
        if (world === scene && eye === camera && renderer.shadowMap.needsUpdate) shadows++
        return render.call(this, world, eye, ...args)
      }
      const pond = [-20.8, 1.66, 11, -36, 1, 0, 1, 64]
      function sweep(pose) {
        time.value++
        window.shot(...pose)
        reflections = shadows = 0
        let triangles = 0,
          calls = 0
        for (let i = 0; i < 24; i++) {
          time.value += 1 / 60
          const view = [...pose]
          view[3] += Math.sin(i / 8) * 2.5
          const frame = window.shot(...view)
          triangles += frame.triangles
          calls += frame.calls
        }
        return {
          reflections,
          shadows,
          triangles: Math.round(triangles / 24),
          calls: Math.round(calls / 24),
        }
      }
      const summary = sweep(pond)
      const reset = []
      function refresh(...view) {
        const old = reflections
        window.shot(...view)
        reset.push(reflections > old)
      }
      // A jump, lens, sun or weather change cannot use a stale image.
      refresh(-25, 1.66, 11, -36, 1, 0, 1, 64)
      refresh(-25, 1.66, 11, -12, 1, 6, 1, 64)
      refresh(-25, 1.66, 11, -12, 1, 6, 1, 84)
      refresh(-25, 1.66, 11, -12, 1, 6, 2, 84)
      refresh(-25, 1.66, 11, -12, 1, 6, 2, 84, 2)
      resetLighting(renderer)
      refresh(-25, 1.66, 11, -12, 1, 6, 2, 84, 2)
      const old = reflections
      window.shot(-25, 1.66, 11, -12, 1, 6, 2, 84, 2)
      const reused = reflections === old
      // Compare reprojected water to a freshly rendered mirror at the new
      // angle, excluding small differences in the sampling grid.
      const gl = renderer.getContext(),
        w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight
      const pixels = () => {
        const a = new Uint8Array(w * h * 4)
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a)
        return a
      }
      time.value++
      window.shot(...pond)
      const moved = [...pond]
      moved[0] += 0.085
      moved[3] += 0.35
      time.value += 1 / 60
      window.shot(...moved)
      const first = pixels()
      water.forceUpdate = true
      window.shot(...moved)
      const fresh = pixels()
      let different = 0,
        totalError = 0
      for (let i = 0; i < first.length; i += 4) {
        const delta =
          Math.abs(first[i] - fresh[i]) +
          Math.abs(first[i + 1] - fresh[i + 1]) +
          Math.abs(first[i + 2] - fresh[i + 2])
        totalError += delta
        if (delta > 165) different++
      }
      // This 32 cm sidestep has no compensating turn around a player.
      refresh(-20.48, 1.66, 11, -35.68, 1, 0, 1, 64)
      const blocks = scene
        .getObjectByName('out')
        .children.filter(
          (m) => m.isInstancedMesh && m.boundingBox && ['plain', 'stone'].includes(m.material.name),
        )
      const sample = blocks.find((m) => m.material.name === 'stone' && m.instanceMatrix.count > 80)
      const center = sample.boundingSphere.center
      const count = () => {
        let total = 0
        for (const m of blocks) total += m.count
        return total
      }
      detailRange(center.x, center.y, center.z, 'Performance')
      const near = sample.count,
        street = count()
      detailRange(center.x, center.y + 700, center.z, 'Performance')
      const far = sample.count,
        sky = count()
      detailRange(center.x, center.y, center.z, 'Performance')
      const restored = sample.count
      const forest = scene.getObjectByName('forest')
      const trees = () => forest.children.reduce((n, m) => n + (m.isInstancedMesh ? m.count : 0), 0)
      // This roadside tree occupies a quarter of the view on a low pass.
      // It should keep all its branches until the camera climbs.
      function roadsideTree() {
        let vertices = 0
        for (const m of forest.children) {
          if (!m.isInstancedMesh) continue
          const matrix = m.instanceMatrix.array
          for (let i = 0; i < m.count * 16; i += 16)
            if (matrix[i + 12] === 77 && matrix[i + 14] === -211)
              vertices += m.geometry.attributes.position.count
        }
        return vertices
      }
      window.shot(68, 20, -183, 157, -15, -324, 1, 68)
      const branches = trees(),
        nearLeaves = roadsideTree()
      window.shot(68, 70, -183, 157, -15, -324, 1, 68)
      const farLeaves = roadsideTree()
      window.shot(68, 600, -183, 157, -15, -324, 1, 68)
      const distant = trees()
      const views = performanceMode && {
        quad: sweep([-12, 2, 6, 29, 1, 2, 1, 64]),
        mall: sweep([-145, 1.5, 1.4, -190, 2, 0, 1, 64]),
        above: sweep([-55, 110, 122, 0, 6, 0, 1, 66]),
        mountain: sweep([-402, 96, 80, 153, 2, 3, 1, 65]),
        forest: sweep([68, 20, -183, 157, -15, -324, 1, 68]),
        north: sweep([168, 13, -90, 201, 9, -120, 1, 62]),
      }
      renderer.render = render
      return {
        ...summary,
        views,
        nearLeaves,
        farLeaves,
        reset,
        reused,
        meanError: totalError / (w * h * 3),
        changed: different / (w * h),
        near,
        far,
        street,
        sky,
        restored,
        branches,
        distant,
      }
    }, quality === 'Performance')
    console.log(quality, result)
    assert.ok(result.reused && result.reset.every(Boolean))
    assert.ok(result.shadows > 0 && result.shadows <= 6)
    assert.ok(
      result.reflections > 0 &&
        result.reflections <= (quality === 'Performance' ? 7 : quality === 'Balanced' ? 10 : 24),
    )
    if (quality === 'Performance') {
      assert.ok(result.triangles < 2100000 && result.calls < 750)
      assert.ok(result.views.above.triangles < 1350000)
      assert.ok(result.views.forest.triangles < 460000)
      assert.ok(result.nearLeaves > result.farLeaves && result.farLeaves > 0)
      await checkTurn(page, { width: 704, height: 396 })
      await checkTurn(page, { width: 350, height: 682 })
    }
    assert.deepEqual(errors, [])
    // Fine window edges move by fractions of a texel. Bound both mean
    // channel error on a 0–255 scale and large, visible discontinuities.
    assert.ok(result.meanError < 1.65 && result.changed < 0.003)
    assert.equal(result.near, result.restored)
    assert.ok(result.near > result.far && result.street > result.sky)
    assert.ok(result.branches > 0 && result.distant === 0)
    await page.close()
  }
} finally {
  await browser.close()
}
