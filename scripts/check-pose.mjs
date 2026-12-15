import { launch, testSite } from './browser.mjs'
import assert from 'node:assert/strict'
const app = await launch()
try {
  const page = await app.newPage({ viewport: { width: 512, height: 320 } })
  page.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  await page.goto(testSite)
  await page.waitForFunction(() => window.ready)
  const cases = await page.evaluate(async () => {
    const { student } = await import('/src/student.js')
    const { strideLength, plantedFor } = await import('/src/gait.js')
    const { footing } = window.qa.space
    const results = []
    for (const distant of [false, true]) {
      const rig = student({}, distant),
        shoes = rig.meshes.filter((q) => q.name === 'shoe')
      const hips = rig.meshes.find((q) => q.name === 'hips')
      const scale = distant ? 0.927 : 1
      rig.root.scale.setScalar(scale)
      const vec = rig.root.position.clone()
      for (const [name, speed, run, x, z, yaw, ground] of [
        ['idle', 0, 0, 0, 0, 2.79, () => 0],
        ['stroll', 1.26, 0, 0, 0, -1.53, () => 0],
        ['walk', 2.94, 0, 0, 0, 0.371, () => 0],
        ['jog', 3.58, 1, 0, 0, 2.549, () => 0],
        ['run', 6.72, 1, 0, 0, 0.003, () => 0],
        ['lawn', 2.94, 0, -20.14, -14.431, -Math.PI / 2, footing],
        ['climb', 2.94, 0, -27, 47.3, Math.PI, footing],
        ['descend', 2.94, 0, -27, 52.23, 0, footing],
      ]) {
        const length = strideLength(speed, run) * scale,
          contact = plantedFor(run)
        rig.root.rotation.y = yaw
        const tx = -Math.sin(yaw),
          tz = -Math.cos(yaw)
        const N = 240,
          cycles = speed === 0 ? 1 : 4
        let min = Infinity,
          max = -Infinity,
          highest = -Infinity,
          lowest = Infinity,
          slip = 0,
          worst = 0,
          lastHip = 0
        const anchors = []
        for (let i = 0; i < N * cycles; i++) {
          const phase = (i % N) / N,
            d = speed === 0 ? 0 : (i / N) * length
          const a = x + d * tx,
            b = z + d * tz,
            h = ground(a, b)
          rig.root.position.set(a, h, b)
          rig.pose(i / N, phase, speed, run, 0, 0, 0, false, ground)
          const hip = hips.matrixWorld.elements[13]
          if (i) worst = Math.max(worst, Math.abs(hip - lastHip))
          lastHip = hip
          lowest = Math.min(hip - h, lowest)
          highest = Math.max(hip - h, highest)
          for (const [j, foot] of shoes.entries()) {
            const time = (phase + j * 0.5) % 1
            if (time >= contact) continue
            let low = Infinity
            for (const z of [-0.168, -0.052, 0.064]) {
              vec.set(0, -0.0875, z).applyMatrix4(foot.matrixWorld)
              low = Math.min(low, vec.y - ground(vec.x, vec.z, h))
            }
            min = Math.min(min, low)
            max = Math.max(max, low)
            if (time / contact > 0.236 && time / contact < 0.634) {
              vec.set(0, -0.0875, -0.052).applyMatrix4(foot.matrixWorld)
              if (anchors[j])
                slip = Math.max(slip, Math.hypot(vec.x - anchors[j].x, vec.z - anchors[j].z))
              else anchors[j] = vec.clone()
            } else anchors[j] = null
          }
        }
        const mm = (n) => Math.round(n * 1e3)
        results.push({
          name,
          distant,
          min: mm(min),
          max: mm(max),
          slip: mm(slip),
          low: mm(lowest),
          high: mm(highest),
          jerk: mm(worst),
        })
      }
      rig.dispose()
    }
    return results
  })
  console.table(cases)
  for (const c of cases) {
    const label = c.name + (c.distant ? ' pedestrian' : ' player')
    for (const n of ['min', 'max', 'slip', 'low', 'high', 'jerk'])
      assert(Number.isFinite(c[n]), label + ' non-finite ' + n)
    assert(c.low > 415 && c.high < 1130, label + ' reach')
    if (['climb', 'descend'].includes(c.name)) {
      assert(c.min >= -5 && c.max <= 7, label + ' stair contact')
      assert(c.jerk < 56, label + ' hip snap')
    } else {
      assert(c.min >= -5 && c.max <= 7, label + ' sole clearance')
      assert(c.slip <= 4, label + ' planted drift')
      assert(c.jerk < 12, label + ' hip snap')
    }
  }
} finally {
  await app.close()
}
