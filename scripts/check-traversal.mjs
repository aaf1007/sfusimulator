// Exercise the player motor as well as the static walking grid. A clear
// path under a bridge is only useful if the player stays on the lower path.
import assert from 'node:assert/strict'
import { launch, site } from './browser.mjs'

const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 480 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(site)
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  await page.locator('[data-act=start]').click()
  const result = await page.evaluate(async () => {
    const { underpasses, clearance, galleryCentre, galleryRail } = await import('/src/underpasses.js')
    const { game, space, camera } = window.qa
    window.qa.manual = true
    const { p } = game
    const issues = []
    // Look away from the bleachers with the camera against the front
    // platform. The Rotunda cases reach a canopy only at full zoom.
    for (const [x, y, z, yaw, pitch, zoom, limit] of [
      [-395.5, -18.105, 81.5, Math.PI, 0, 4.21, 0.609],
      [-395.5, -18.105, 81.5, Math.PI, -0.21, 4.21, 0.609],
      [-307.372, -4.74, -8.552, Math.PI / 2, -0.28, 5.4, 5.4],
      [-307.372, -4.74, 7.93, Math.PI / 2, -0.28, 5.4, 5.4],
      // The high planters at the west end of Convocation Mall can hide
      // the player's torso even when the lens itself clears the concrete.
      [-219.302, -3.81, -6.839, Math.PI + 0.094, -0.32, 4.21, 2.45],
      [-217.552, -3.81, 6.572, -0.56, -0.32, 4.21, 2.25],
    ]) {
      const dir = {
        x: Math.sin(yaw) * Math.cos(pitch),
        y: -Math.sin(pitch),
        z: Math.cos(yaw) * Math.cos(pitch),
      }
      const d = space.cameraDistance({ x, y, z }, dir, zoom)
      if (!(d > 0.1 && d < limit)) issues.push({ cause: 'camera sightline', x, z, d })
    }
    // Compare the same frame with and without the avatar. A clear camera
    // centre can still leave the player hidden by an entire crown of leaves.
    const { renderer } = window.qa
    const gl = renderer.getContext()
    const w = Math.floor(gl.drawingBufferWidth * 0.13)
    const h = Math.floor(gl.drawingBufferHeight * 0.27)
    function centrePixels() {
      window.qa.update(0)
      const pixels = new Uint8Array(w * h * 4)
      const x = (gl.drawingBufferWidth - w) >> 1
      const y = (gl.drawingBufferHeight - h) >> 1
      gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      return pixels
    }
    const zoom = p.zoom
    for (const [x, z, yaw, pitch, distance] of [
      [213.55, 60.47, 0, -0.32, 4.21],
      [-405.14, -0.37, 1.1044, 0.14, 6],
    ]) {
      p.zoom = distance
      game.go({ x, z, yaw })
      p.pitch = pitch
      window.qa.update(1 / 30)
      const { root } = game.model
      const parent = root.parent
      const player = centrePixels()
      parent.remove(root)
      const background = centrePixels()
      parent.add(root)
      let changed = 0
      for (let i = 0; i < player.length; i += 4) {
        if (Math.abs(player[i] - background[i]) > 22) changed++
      }
      if (changed < w * h * 0.08) issues.push({ cause: 'player hidden by foliage', x, z, changed })
    }
    p.zoom = zoom
    // Hold sprint through takeoff for exactly 8/15 s. Split the frame at
    // key-up so input sampling cannot mask a frame-dependent jump.
    const hops = []
    for (const hz of [120, 90, 60, 30, 24, 20, 15]) {
      game.go({ x: -132, z: 0, yaw: Math.PI / 2 })
      const start = p.x
      game.jump()
      let t = 0
      for (const [end, z] of [
        [8 / 15, 1],
        [1, 0],
      ]) {
        while (end - t > 1e-9) {
          const dt = Math.min(1 / hz, end - t)
          t += dt
          game.update(dt, t, { x: 0, z, fast: true, rise: 0 })
        }
      }
      hops.push(start - p.x)
      if (!p.grounded || hops.at(-1) < 2.85) issues.push({ cause: 'short hop', hz, x: p.x })
    }
    if (Math.max(...hops) - Math.min(...hops) > 0.055)
      issues.push({ cause: 'jump distance varies with frame rate', hops })
    // A corner of the AQ stair rises one tread at a time from either edge.
    // Sample the whole corner so a low wedge between flights cannot hide.
    for (const [west, east, base, top, count, halfWidth] of [
      [-94.432, -91.691, -6, -4.864, 8, 8.221],
      [-76.679, -72.892, -2.762, -1.411, 9, 9.276],
    ]) {
      const depth = (east - west) / count
      for (const side of [-1, 1]) {
        for (let i = 0; i < count; i++) {
          for (let j = 0; j < count; j++) {
            const x = west + (i + 0.5) * depth
            const z = -0.553 + side * (halfWidth + (count - j - 0.5) * depth)
            const expected = base + ((Math.min(i, j) + 1) * (top - base)) / count
            const y = space.floorAt(x, z)
            if (Math.abs(y - expected) > 0.01)
              issues.push({ cause: 'uneven AQ stair corner', x, z, y, expected })
          }
        }
      }
    }
    // Approach the Knoll stairs from either lawn, including between treads.
    for (const [x, z, length, width, axis] of [
      [19.731, 21.14, 4.522, 1.61, 'x'],
      [15.87, 27.529, 4.34, 1.44, 'z'],
      [27.085, 11.831, 3.837, 1.415, 'x'],
      [24.12, 35.144, 3.885, 1.662, 'z'],
    ]) {
      for (const side of [-1, 1]) {
        for (let u = -length / 2; u < length / 2; u += 0.025) {
          const across = (offset) => {
            const v = side * (width / 2 + offset)
            return axis === 'x' ? space.floorAt(x + u, z + v) : space.floorAt(x + v, z + u)
          }
          const lip = Math.abs(across(-0.002) - across(0.002))
          if (lip > 0.274) issues.push({ cause: 'unclimbable Knoll step', x, z, side, u, lip })
        }
      }
    }
    // The ambient walkers sample straight segments and reverse only at the ends.
    const walkers = await (await fetch('/walkers.json')).json()
    for (const { id, points } of walkers) {
      let previousY
      for (let i = 1; i < points.length; i++) {
        const [a, b] = points[i - 1],
          [x, z] = points[i]
        const dx = x - a,
          dz = z - b
        const limit = clearance(points[i - 1], points[i])
        const steps = Math.ceil(Math.hypot(dx, dz) / 0.25)
        if (i > 1) {
          const [u, v] = points[i - 2]
          const cosine = (dx * (a - u) + dz * (b - v)) / (Math.hypot(dx, dz) * Math.hypot(a - u, b - v))
          if (cosine < -0.9) issues.push({ cause: 'walker doubles back', id, a, b })
        }
        for (let k = 0; k <= steps; k++) {
          const u = a + (dx * k) / steps,
            v = b + (dz * k) / steps
          const y = space.floorAt(u, v, limit)
          if (!Number.isFinite(y) || space.solid(u, y, v, 0.28) || Math.abs(y - previousY) > 0.35) {
            issues.push({ cause: 'walker obstructed', id, u, y, v })
            break
          }
          previousY = y
        }
      }
    }
    const tick = (z, fast = false, dt = 1 / 60) => {
      game.update(dt, 0, { x: 0, z, rise: 0, fast })
    }
    const blocked = () => space.solid(p.x, p.y, p.z, 0.264)
    // Turn beside the balcony column and the Blusson pier, then sprint
    // sideways past a second pier. The camera must get close to the
    // player at each obstruction and clear it again without a hard cut.
    for (const hz of [20, 24, 60]) {
      const dt = 1 / hz
      for (const { x, z, y, yaw, run, railing, recovery = 3.9 } of [
        { x: -163, z: 14.5, y: -2.688, yaw: Math.PI, railing: 15.966 },
        { x: 274.7, z: -69, y: 3.12, yaw: 0 },
        { x: 259, z: -70, y: 3.12, yaw: 0, run: 1 },
        // Start beside the pier under the blue gallery. The next post
        // limits how far back the camera can swing between the two.
        { x: -6.31, z: -99.7, y: -6.33, yaw: 0, run: -1, recovery: 2.4 },
      ]) {
        game.go({ x, y, z, yaw, pitch: -0.17 })
        if (railing != null) {
          for (let i = 0; i < hz * 1.34; i++) tick(1, false, dt)
          if (Math.abs(p.z - railing) > 0.05) issues.push({ cause: 'balcony camera setup', z: p.z })
        }
        for (let i = 0; i < hz; i++) tick(0, false, dt)
        let near = false
        let clear = false
        let pull = 0
        for (let i = 0; i < hz * (run ? 1.5 : 4); i++) {
          const previous = p.distance
          if (run) game.update(dt, 0, { x: run, z: 0, rise: 0, fast: true })
          else {
            p.yaw -= (Math.PI / 2) * dt
            tick(0, false, dt)
          }
          if (p.distance <= 0.68) near = true
          if (near && p.distance > recovery && game.model.root.visible) clear = true
          pull = Math.max(pull, previous - p.distance)
          const eye = camera.position
          if (space.solid(eye.x, eye.y - 0.08, eye.z, 0.08, 0.16, eye.y)) {
            issues.push({ cause: 'camera inside column', x, z, hz, i })
            break
          }
        }
        if (!clear || !(pull <= (run ? 24 : 13) * dt) || !p.grounded)
          issues.push({ cause: 'camera at column', x, z, hz, near, clear, pull })
      }
    }
    // Strafe down the SUB bridge with the camera looking across each
    // glass panel. The cap must block a sprinting jump but leave the
    // view above it clear all the way to the AQ end. The walk starts
    // beside the SUB facade, where a camera at rest stays in for a
    // sudden turn: it must open out within half a second, without
    // pulling back in on the way, and then stay out.
    for (const side of [-1, 1]) {
      const z = 64.098
      game.go({ x: -96.79, y: 2.23, z: z + side * 1.5, yaw: side === 1 ? 0 : Math.PI, pitch: -0.168 })
      let previous = 2.3
      for (let i = 0; i < 130; i++) {
        game.update(1 / 20, i / 20, { x: side, z: 0, rise: 0, fast: false })
        const opening = i < 10 && p.distance < 3.9
        if (!game.model.root.visible || p.distance < (opening ? previous : 3.9)) {
          issues.push({ cause: 'SUB railing hides player', x: p.x, z: p.z, distance: p.distance })
          break
        }
        previous = p.distance
      }
      if (p.x < -78 || !p.grounded || blocked()) issues.push({ cause: 'SUB crossing', side, x: p.x })
      for (const x of [-96, -87, -78]) {
        game.go({ x, z, y: 2, yaw: side === 1 ? Math.PI : 0 })
        game.jump()
        for (let i = 0; i < 30; i++) tick(1, true, 1 / 24)
        const offset = side * (p.z - z)
        if (blocked() || !p.grounded || offset < 1.95 || offset > 2.08)
          issues.push({ cause: 'SUB bridge rail', x, side, offset })
      }
    }
    // The rain garden rim stops an ordinary walk. After jumping in,
    // walking back out should never require a second jump.
    for (const hz of [24, 60]) {
      const step = (z) => tick(z, false, 1 / hz)
      for (const jump of [false, true]) {
        game.go({ x: 207.95, z: -113.47, yaw: -Math.PI / 2 })
        for (let i = 0; i < hz && p.x < 208.85; i++) step(1)
        if (jump) game.jump()
        for (let i = 0; i < hz; i++) step(1)
        for (let i = 0; i < hz; i++) step(0)
        if (!p.grounded || blocked() || (jump ? p.x < 210.5 : p.x > 209.55))
          issues.push({ cause: 'rain garden approach', hz, jump, x: p.x })
        p.yaw = Math.PI / 2
        for (let i = 0; i < hz * 2; i++) step(1)
        if (p.x >= 209.35 || !p.grounded || blocked())
          issues.push({ cause: 'stuck in rain garden', hz, jump, x: p.x })
      }
    }
    // The long planter runs beside the sunken court. Leave the walk
    // along it open, including the north landing by Saywell Hall.
    for (const hz of [15, 60]) {
      const step = (forward) => tick(forward, true, 1 / hz)
      game.go({ x: 70.75, z: -33.2, yaw: 0 })
      for (let i = 0; i < hz * 6 && p.z > -67; i++) step(1)
      if (p.z > -67 || blocked() || Math.abs(p.y - 2.08) > 0.08)
        issues.push({ cause: 'blocked east gallery', hz, z: p.z, y: p.y })
      for (const z of [-64, -50, -38.5]) {
        game.go({ x: 68.5, z, yaw: z === -38.5 ? -0.75 * Math.PI : -Math.PI / 2 })
        let low = p.y
        for (let i = 0; i < hz * 2; i++) {
          if (i === Math.round(hz * 0.352)) game.jump()
          step(i < hz * 1.2 ? 1 : 0)
          low = Math.min(low, p.y)
        }
        if (!p.grounded || blocked() || low < 2 || Math.abs(p.y - 2.08) > 0.08)
          issues.push({ cause: 'fell into Strand court', hz, z, at: [p.x, p.y, p.z] })
      }
    }
    // Jump into the low edge of the West Mall shelter from outside
    // and from below. Test the rendered trim height independently.
    for (const hz of [15, 60]) {
      for (const offset of [0, 1.3]) {
        const eave = 4.832
        game.go({ x: -394.58, z: eave + offset, yaw: 0 })
        const ground = p.y
        game.jump()
        let peak = 0
        for (let i = 0; i < hz; i++) {
          tick(offset ? 1 : 0, true, 1 / hz)
          const rise = p.y - ground
          peak = Math.max(peak, rise)
          const touches = Math.abs(p.z - eave) < space.outdoorRadius + 0.0535
          if (blocked() || (touches && rise + space.headHeight > 2.498)) {
            issues.push({ cause: 'West Mall eave collision', hz, offset, rise, z: p.z })
            break
          }
        }
        if (peak < 0.6 || !p.grounded || (offset && p.z >= eave))
          issues.push({ cause: 'stuck at West Mall shelter', hz, offset, peak, z: p.z })
      }
    }
    // Strand Hall has two routes at the same coordinates. A jump below
    // the treads must stay below them, and the top must still be climbable.
    for (const hz of [15, 30, 60, 120]) {
      const step = (z) => tick(z, false, 1 / hz)
      for (const moving of [0, 1]) {
        game.go({ x: 79.3, z: -39.15, yaw: 0 })
        const ground = p.y
        for (let i = 0; i < 187; i++) tick(1)
        for (let i = 0; i < 35; i++) tick(0)
        const headroom = (z) => space.overheadHeight(p.x, ground, z, space.outdoorRadius) - ground
        // Walk right up to the first tread too low to pass under.
        if (
          Math.abs(p.y - ground) > 0.01 ||
          p.z > -47 ||
          headroom(p.z) < space.headHeight ||
          headroom(p.z - 0.11) >= space.headHeight
        )
          issues.push({ cause: 'blocked below Strand stairs', hz, z: p.z, gap: headroom(p.z) })
        game.jump()
        for (let i = 0; i < hz; i++) {
          step(moving)
          const gap = space.overheadHeight(p.x, p.y, p.z, space.outdoorRadius) - p.y
          if (blocked() || gap < space.headHeight - 1e-6 || p.y > ground + 0.8) {
            issues.push({ cause: 'jump through Strand stairs', hz, moving, y: p.y, gap })
            break
          }
        }
        for (let i = 0; i < hz * 4; i++) step(-1)
        if (p.z < -40 || Math.abs(p.y - ground) > 0.01)
          issues.push({ cause: 'trapped under Strand stairs', hz, y: p.y, z: p.z })
      }
      game.go({ x: 79.3, z: -56, yaw: Math.PI })
      for (let i = 0; i < hz * 6; i++) step(1)
      if (p.z < -42 || Math.abs(p.y - 2.121) > 0.01 || blocked())
        issues.push({ cause: 'blocked on Strand stairs', hz, y: p.y, z: p.z })
    }
    for (const [x, z, yaw] of [
      [45.5, -196.388, Math.PI],
      [-16.223, -187.5, Math.PI / 2],
      [-378, -52.5075, Math.PI],
    ]) {
      game.go({ x: x + 1.5 * Math.sin(yaw), z: z + 1.5 * Math.cos(yaw), yaw })
      for (let i = 0; i < 60; i++) tick(1)
      const gap = space.overheadHeight(p.x, p.y, p.z, space.outdoorRadius) - p.y
      const distance = Math.hypot(p.x - x, p.z - z)
      if (blocked() || gap < 1.68 || distance < 0.26 || distance > 0.4)
        issues.push({ cause: 'hillside facade', x, z, gap, distance })
    }
    // Exercise both gates, the surrounding fence and all four nets.
    for (const [x, open] of [
      [-457.4, true],
      [-426.4, true],
      [-441.5, false],
    ]) {
      game.go({ x, z: 204, yaw: Math.PI })
      for (let i = 0; i < 120; i++) tick(1, true)
      if (blocked() || (open ? p.z < 211 : p.z > 207.54))
        issues.push({ cause: 'tennis enclosure', x, open, at: p.z })
    }
    for (const x of [-464.08, -449.22, -433.98, -418.54]) {
      for (const side of [-1, 1]) {
        game.go({ x, z: 226.48 + side * 2, yaw: side > 0 ? 0 : Math.PI })
        for (let i = 0; i < 60; i++) tick(1, true)
        const gap = (p.z - 226.48) * side
        if (blocked() || gap < 0.27 || gap > 0.38) issues.push({ cause: 'tennis net', x, side, gap })
      }
    }
    // Run at both handrails along each flight. The player must stop near
    // the visible rail even where the neighbouring lawn is several metres below.
    let rails = 0
    for (const [centre, start, end, offset] of [
      [0, -83.9, -68.39, 7.65],
      [10.757, -78.903, -74.14, 2.405],
      [-6.29, -98.404, -94.964, 1.28],
      [-236.5, -34.05, -18.49, 2.94],
      [-236.5, 18.49, 34.05, 2.94],
      [-463.76, -17.9, -9.6, 1.49],
      [-463.76, 9.6, 17.9, 1.49],
      [-513.1, 10.2, 17.9, 1.49],
      [-565.7, -17.9, -11.2, 1.49],
      [-393.45, -64.58, -51.86, 2.475],
    ]) {
      for (const side of [-1, 1]) {
        for (const t of [0.05, 0.2, 0.37, 0.5, 0.66, 0.8, 0.94]) {
          const z = start + (end - start) * t
          game.go({ x: centre + side * (offset - 1.2), z, yaw: (-Math.PI / 2) * side })
          for (let i = 0; i < 28; i++) tick(1, true, 1 / 30)
          const gap = offset - (p.x - centre) * side
          if (gap < 0.26 || gap > 0.5 || blocked())
            issues.push({ cause: 'misaligned handrail', centre, z, side, gap })
          rails++
        }
      }
    }
    // A jump from the middle walk used to land inside the entrance
    // below it. Also approach the gym stair side-on from the Shell path.
    for (const [x, y, z, yaw] of [
      [-477.76, -9.35, -19.29, Math.PI],
      [-457.83, -6.03, 16.71, Math.PI],
      [-405.25, -6.03, -17.12, 0],
      [-519.98, -12.43, 35.25, -Math.PI / 2],
    ]) {
      for (const hz of [15, 24, 60]) {
        game.go({ x, y, z, yaw })
        game.jump()
        for (let i = 0; i < hz * 2; i++) {
          tick(i < hz ? 1 : 0, true, 1 / hz)
          if (!blocked() && p.y >= y - 0.05) continue
          issues.push({ cause: 'parkade edge', x, z, hz, at: [p.x, p.y, p.z] })
          break
        }
        if (!p.grounded || Math.abs(p.y - y) > 0.05) issues.push({ cause: 'parkade landing', x, z, hz })
        rails++
      }
    }
    // After a jump the garden wall at Halpern and the low roof at Brown
    // Hall both support the player several metres above the ground grid.
    // At the Shrum stair the same jump should stop at the glass return.
    for (const [x, z, yaw, jumpAt, lowest] of [
      [-81, -71, Math.PI / 2, 0, -6.43],
      [-16, -119.5, Math.PI / 2, 0, -2.83],
      [-79, 76.5, Math.PI * 0.75, 0.2, -6.01],
      // Running jumps from the Education terrace must stop before
      // both the lower court and the light well beside the entrance.
      [8.9, -104, 0, 0.2, -0.28],
      [15.25, -105.25, -Math.PI / 2, 0.2, -0.28],
      [15.25, -106.54, -Math.PI / 2, 0.2, -0.28],
    ]) {
      for (const hz of [20, 30, 60]) {
        game.go({ x, z, yaw })
        let airborne = false
        for (let i = 0; i < hz * 2; i++) {
          if (i === jumpAt * hz) game.jump()
          tick(i < hz * 1.2 ? 1 : 0, true, 1 / hz)
          if (!p.grounded) airborne = true
          if (blocked() || p.y < lowest) {
            issues.push({ cause: 'ledge landing', x, z, hz, i, y: p.y })
            break
          }
        }
        const stop = [p.x, p.z]
        if (!airborne || !p.grounded) issues.push({ cause: 'missed jump', x, z, hz })
        for (let i = 0; i < hz / 2; i++) tick(-1, false, 1 / hz)
        if (blocked() || Math.hypot(p.x - stop[0], p.z - stop[1]) < 0.5)
          issues.push({ cause: 'stuck on ledge', x, z, hz, stop })
      }
    }
    // A diagonal jump from the grass can land on the stadium ramp divider.
    // Both shoes used to hang clear of its edge while standing still.
    for (const [x, hz] of [
      [-339.625, 60],
      [-339.25, 24],
    ]) {
      game.go({ x, z: 61.75, yaw: Math.PI * 0.75 })
      for (let i = 0; i < hz * 2; i++) {
        if (i === Math.round(hz * 0.187)) game.jump()
        tick(i < hz * 1.2 ? 1 : 0, true, 1 / hz)
      }
      if (!p.grounded || blocked() || Math.abs(p.y + 12.699) > 0.02 || Math.abs(p.z - 65.33) > 0.22)
        issues.push({ cause: 'overhanging stadium divider', x, hz, at: [p.x, p.y, p.z] })
      const z = p.z
      for (let i = 0; i < hz; i++) tick(-1, false, 1 / hz)
      if (blocked() || p.z > z - 0.65)
        issues.push({ cause: 'cannot step off stadium divider', x, hz, at: [p.x, p.y, p.z] })
    }
    // A narrow strip under a parapet must not catch a jumper's body
    // while leaving both feet outside the retaining wall.
    for (const [x, z, yaw] of [
      [68.5, -38.5, -0.75 * Math.PI],
      [69, 59.5, -Math.PI / 2],
      [-249.5, -10, 0.75 * Math.PI],
    ]) {
      game.go({ x, z, yaw })
      for (let i = 0; i < 66; i++) {
        if (i === 11) game.jump()
        tick(i < 36 ? 1 : 0, true, 1 / 30)
      }
      if (!p.grounded || blocked() || p.y - space.supportHeight(p.x, p.z, p.y, 0.06) > 0.06)
        issues.push({ cause: 'parapet landing', x, z, at: [p.x, p.y, p.z] })
    }
    // A jump onto the side of a short handrail can catch the body
    // while both shoes are still over the pavement. Release mid-jump.
    for (const [x, z, angle, release] of [
      [345.83, 144.68, 9, 0.39],
      [345.83, 144.68, 15, 0.3],
      [306.98, 135.8, 22, 0.51],
      [306.98, 135.8, 22, 0.21],
      [346.34, 143.54, 13, 0.1],
    ]) {
      for (const hz of [24, 60, 120]) {
        game.go({ x, z, yaw: (angle * Math.PI) / 12 })
        game.jump()
        for (let i = 0; i < hz * 2; i++) tick(i < Math.round(hz * release) ? 1 : 0, true, 1 / hz)
        if (!p.grounded || blocked() || p.y - space.supportHeight(p.x, p.z, p.y, 0.06) > 0.06)
          issues.push({ cause: 'SECB guard landing', x, z, hz, at: [p.x, p.y, p.z] })
      }
    }
    // A sprint jump into either Education stringer used to leave the
    // player balancing on the lip of the concrete below the handrail.
    for (const [x, z, yaw] of [
      [3.991, -98.051, 2.404],
      [3.15, -83.97, 0],
    ]) {
      for (const hz of [20, 24, 60]) {
        game.go({ x, z, yaw })
        for (let i = 0; i < hz * 2.6; i++) {
          if (i === Math.ceil(0.1 * hz)) game.jump()
          tick(i < hz * 1.2 ? 1 : 0, true, 1 / hz)
        }
        const gap = p.y - space.supportHeight(p.x, p.z, p.y, 0.06)
        if (!p.grounded || blocked() || gap > 0.06 || Math.hypot(x - p.x, z - p.z) < 0.7)
          issues.push({ cause: 'Education rail landing', x, z, hz, gap })
        const start = [p.x, p.z]
        for (let i = 0; i < hz; i++) tick(-1, false, 1 / hz)
        if (!p.grounded || blocked() || Math.hypot(p.x - start[0], p.z - start[1]) < 1.5)
          issues.push({ cause: 'Education rail retreat', x, z, hz })
      }
    }
    // Step off the west side of the RCB 6100 staircase and double back.
    // The landing must support both feet beside the lowest tread.
    for (const hz of [24, 60]) {
      game.go({ x: -85.549, z: -116.369, yaw: Math.PI / 2 - 0.22 })
      game.jump()
      for (let i = 0; i < hz * 2; i++) {
        tick(1, true, 1 / hz)
        if (blocked()) {
          issues.push({ cause: 'RCB 6100 bottom tread', hz, x: p.x, y: p.y, z: p.z })
          break
        }
      }
      const stop = p.x
      for (let i = 0; i < hz / 2; i++) tick(-1, false, 1 / hz)
      if (!p.grounded || p.x - stop < 0.5) issues.push({ cause: 'RCB landing blocked', hz, x: p.x })
    }
    // From the AQ west balcony a sprinting jump used to clear either
    // end and fall to street level. The north end now has a path to RCB.
    for (const side of [-1, 1]) {
      for (const hz of [20, 60]) {
        game.go({ x: -74.1, y: 0.809, z: -0.553 + side * 64.05, yaw: side > 0 ? Math.PI : 0 })
        for (let i = 0; i < hz * 2; i++) {
          if (i === Math.round(0.35 * hz)) game.jump()
          tick(1, true, 1 / hz)
          if (p.y < -0.05 || blocked()) {
            issues.push({ cause: 'AQ balcony drop', side, hz, x: p.x, y: p.y, z: p.z })
            break
          }
        }
        if (!p.grounded || (side < 0 && p.z > -75) || (side > 0 && p.z > 67.1))
          issues.push({ cause: 'AQ balcony end', side, hz, z: p.z })
        rails++
      }
      // Jump uphill across the treads. A walking step allowance during
      // ascent would put the player's feet inside the stair for one frame.
      const yaw = side < 0 ? -1.12 : Math.PI + 1.12
      game.go({ x: -72.998, y: 0.809, z: side < 0 ? -71.46 : 66.34, yaw })
      for (let i = 0; i < 84; i++) {
        if (i === 30) game.jump()
        tick(1, true)
        if (blocked()) {
          issues.push({ cause: 'AQ stair overlap', side, i, x: p.x, y: p.y, z: p.z })
          break
        }
      }
      if (!p.grounded || Math.abs(p.y - 2.08) > 0.02)
        issues.push({ cause: 'AQ stair ascent', side, y: p.y })
      // The descending rail alongside the short flight is within reach
      // of a running jump from the level approach.
      game.go({ x: -74.17, y: 0.809, z: -74.05, yaw: side * (Math.PI / 2 - 1.12) })
      for (let i = 0; i < 36; i++) {
        if (i === 12) game.jump()
        tick(1, true, 1 / 24)
        if (blocked() || (p.grounded && p.y > space.footing(p.x, p.z, p.y) + 0.06)) {
          issues.push({ cause: 'RCB stair rail', side, x: p.x, y: p.y, z: p.z })
          break
        }
      }
      if (!p.grounded || p.z > -80.4) issues.push({ cause: 'RCB landing', side, z: p.z })
      rails++
    }
    // Jump while pressing into both parapets on the raised AQ walks. A
    // short physics step used to let the toes catch the top of the cap.
    for (const side of [-1, 1]) {
      for (const edge of [-1, 1]) {
        const direction = side * edge
        const rail = galleryCentre(side) + direction * galleryRail
        for (const hz of [24, 60, 90, 165, 240]) {
          const dt = 1 / hz
          game.go({ x: -115.5, z: galleryCentre(side), yaw: direction > 0 ? Math.PI : 0 })
          for (let i = 0; i < Math.round(hz * 0.54); i++) tick(1, true, dt)
          game.jump()
          for (let i = 0; i < hz; i++) {
            tick(1, true, dt)
            if (direction * (rail - p.z) < 0.34 || blocked()) {
              issues.push({ cause: 'perched on gallery rail', side, edge, hz, z: p.z, y: p.y })
              break
            }
          }
          for (let i = 0; i < hz / 2; i++) tick(-1, false, dt)
          if (direction * (rail - p.z) < 0.84 || Math.abs(p.y + 2.688) > 0.02 || !p.grounded)
            issues.push({ cause: 'cannot leave gallery edge', side, edge, hz, z: p.z, y: p.y })
          rails++
        }
      }
    }
    // Fly onto the balcony and meet friends above or below it. A map
    // pin in the arcade uses the ground floor even when the balcony is clear.
    const balcony = window.qa.atlas.index.get('point/balcony')
    for (const [x, z, title] of [
      [-145.17, 12.5, 'Below balcony'],
      [-171, 14.5, 'Below balcony'],
      [-226, -15, 'Below balcony'],
      [-127.5, -18.5, 'Below balcony'],
      [-124, -18.5, 'Below balcony'],
      [-486.9, -32, 'Under footbridge'],
      [-115.5, 14.5, 'Upper level'],
      [-103, -16, 'Upper level'],
      [-86, 64, 'Upper level'],
      [-171, 0, 'Dropped pin'],
    ]) {
      const raw = { id: 'placed/test', x, z, title: 'Dropped pin' }
      const pin = game.mapPin(raw)
      const y = window.qa.space.exteriorFloor(pin.x, pin.z)
      game.go(window.qa.atlas.index.get('floor/AQ-03'))
      const indoorPin = game.mapPin(raw)
      game.go(indoorPin)
      if (pin.title !== title || indoorPin.title !== title || Math.abs(p.y - y) > 0.02)
        issues.push({ cause: 'wrong dropped pin deck', x, z, pin, indoorPin, y, actual: p.y })
    }
    game.go({ id: 'placed/test', x: balcony.x, z: balcony.z })
    if (p.y !== -5.08) issues.push({ cause: 'arcade pin on balcony', y: p.y })
    game.flight()
    game.flight()
    tick(0)
    if (blocked() || p.y !== balcony.y) issues.push({ cause: 'missed balcony landing', y: p.y })
    for (const x of [-145.17, -177.5, -202]) {
      for (const y of [balcony.y, -5.08]) {
        for (let slot = 0; slot < 4; slot++) {
          game.meet({ x, y, z: balcony.z, a: 0, mode: 0 }, slot)
          tick(0)
          if (blocked() || Math.abs(p.y - y) > 0.01 || Math.hypot(p.x - x, p.z - balcony.z) > 2.12)
            issues.push({ cause: 'arcade meeting', x, y, slot, at: [p.x, p.y, p.z] })
        }
      }
    }
    for (const side of [-1, 1]) {
      // Walk the whole upper link and charge its inside and outside rails.
      const start = side < 0 ? -96 : -244
      game.go({ x: start, y: balcony.y, z: balcony.z, yaw: (-side * Math.PI) / 2 })
      for (let i = 0; i < 530; i++) tick(1, true, 1 / 24)
      if (side * (p.x - start) < 145 || p.y !== balcony.y)
        issues.push({ cause: 'balcony interrupted', x: p.x, y: p.y })
      // Check both limits of the open walks against the measured rail
      // positions. The covered section remains narrower beside the piers.
      for (const [x, z, inner, outer] of [
        [-235, 15, 12.8, 17.75],
        [-202, 14.5, 12.56, 16.44],
        [-177.5, 14.5, 12.56, 16.44],
        [-146, 14.5, 12.56, 16.44],
        [-133.28, 15, 12.8, 17.75],
        [-130.5, 15, 12.8, 17.75],
        [-115.5, 15, 12.8, 17.75],
        [-235, -16, -18.85, -13.9],
        [-115.5, -16, -18.85, -13.9],
      ]) {
        game.go({ x, y: balcony.y, z, yaw: side > 0 ? Math.PI : 0 })
        game.jump()
        for (let i = 0; i < 48; i++) tick(1, true, 1 / 24)
        const gap = side > 0 ? outer - p.z : p.z - inner
        if (blocked() || !p.grounded || p.y !== balcony.y || gap < 0.34 || gap > 0.46)
          issues.push({ cause: 'balcony rail', x, side, y: p.y, z: p.z, gap })
        const stop = p.z
        for (let i = 0; i < 24; i++) tick(-1, false, 1 / 24)
        if (side * (stop - p.z) < 2 || blocked() || p.y !== balcony.y)
          issues.push({ cause: 'balcony retreat', x, side, y: p.y, z: p.z })
      }
    }
    const { route, sample } = await import('/src/navigation.js')
    // Walk each stadium approach and each aisle both ways. The side
    // flights rise south from field level to the walk in front of the
    // wings. The passages end at doors below the lookouts, whose flights
    // climb to the concourse. The aisles share two steps with each row.
    const stands = [
      [-455.5, 84, 72.95],
      [-453.66, 80.45, 75.9],
      [-421.79, 80.45, 76.1],
      [-419.3, 84, 76],
      [-373.5, 84, 76.5],
      ...[-419.3, -373.5].map((x) => [x, 75.5, 63]),
      [-343.39, 84, 71.68],
      ...[-452.26, -437.73, -423.2, -371.09, -358.27, -345.45].map((x) => [x, 80.45, 73.07]),
      ...[-416.22, -402.933, -389.067, -375.78].map((x) => [x, 80.45, 66.57]),
    ]
    for (const [x, front, back] of stands) {
      for (const [z, end, sign] of [
        [front, back, -1],
        [back, front, 1],
      ]) {
        game.go({ x, z, yaw: sign < 0 ? 0 : Math.PI })
        if (Math.hypot(p.x - x, p.z - z) > 0.05) issues.push({ cause: 'stadium landing', x, z })
        for (let i = 0; i < 180 && (p.z - end) * sign < 0; i++) {
          const y = p.y
          tick(1, true, 1 / 24)
          if (blocked() || Math.abs(p.y - y) > 0.5) {
            issues.push({ cause: 'stadium step', x, z: p.z })
            break
          }
        }
        if ((p.z - end) * sign < -0.05) issues.push({ cause: 'stadium aisle', x, z, end, stopped: p.z })
      }
    }
    // Walk from the locker room roof behind the press box, then take
    // the four switchbacks to the east stair. The foot of that stair is
    // also the narrowest part of the walking route alongside the track.
    const stadium = [
      [-449, 62.13],
      [-342.92, 62.13],
      [-342.92, 64.125],
      [-370.52, 64.125],
      [-370.52, 66.535],
      [-342.92, 66.535],
      [-342.92, 68.945],
      [-370.52, 68.945],
      [-370.52, 71.27],
      [-343.39, 71.27],
      [-343.39, 80.892],
      [-315.43, 80.03],
    ]
    function walkApproach(name, [[x, z], ...turns]) {
      game.go({ x, z, yaw: 0 })
      if (Math.hypot(p.x - x, p.z - z) > 0.05) issues.push({ cause: 'approach start', name, x, z })
      for (const [u, v] of turns) {
        let steps = 0
        while (Math.hypot(p.x - u, p.z - v) > 0.18) {
          if (++steps > 1500 || blocked() || !p.grounded) {
            issues.push({ cause: 'blocked walk', name, x: p.x, z: p.z, u, v })
            return
          }
          p.yaw = Math.atan2(p.x - u, p.z - v)
          tick(1, false, 1 / 30)
        }
      }
    }
    walkApproach('stadium', stadium)
    walkApproach('stadium', [...stadium].reverse())
    // The lane is tested underneath the same span in the crossing loop.
    // Walk the upper route and the branches at both ends of the link.
    for (const [name, route] of [
      [
        'Saywell to Strand',
        [
          [72.75, -66.93],
          [146.3, -66.93],
          [146.3, -53.9],
          [119.4, -53.9],
        ],
      ],
      [
        'Strand to clinic',
        [
          [146.3, -53.9],
          [175.85, -51.65],
          [190.92, -64],
          [188.55, -64.84],
          [176.8, -64.84],
        ],
      ],
      [
        'East Walk',
        [
          [75, 0],
          [147.72, 0],
          [147.72, -12.25],
        ],
      ],
    ]) {
      walkApproach(name, route)
      walkApproach(name, route.reverse())
    }
    // A continuous flat path here loses the level change, while a
    // single big lip would stop walkers on the approach to the stairs.
    for (const x of [145.58, 146.3, 147.02]) {
      let y = space.floorAt(x, -66.75)
      const bottom = y
      for (let i = 1; i <= 150; i++) {
        const z = -66.75 + i / 10
        const next = space.footing(x, z, y)
        if (Math.abs(y - next) > 0.2 || space.solid(x, next, z, space.outdoorRadius)) {
          issues.push({ cause: 'Strand link obstruction', x, z, y, next })
          break
        }
        y = next
      }
      if (Math.abs(bottom - 3.215) > 0.1 || Math.abs(y - bottom - 1.04) > 0.12)
        issues.push({ cause: 'Strand link levels', x, bottom, y })
    }
    // Exercise the approach, corridor landing and return. The ASB walk
    // passes the main entrance on its way to a second door under the canopy.
    for (const [name, level, landing, approaches] of [
      [
        'ASB northeast',
        'ASB-09',
        [225, 77.25],
        [
          [
            [318.32, 92.33],
            [290.43, 89.53],
            [286.05, 88.22],
            [281.48, 84.16],
            [277.01, 81.82],
            [269.41, 81.28],
            [249.45, 84.64],
            [231.8, 86.69],
          ],
          [[237, 75.64]],
          [[231.8, 97]],
        ],
      ],
      [
        'South Sciences west',
        'SSB-02',
        [-111.5, 205],
        [
          [
            [-126.51, 230.2],
            [-126.55, 219.9],
            [-123.03, 219.87],
            [-123, 216.83],
            [-120.1, 216.85],
            [-120.1, 213.12],
            [-116.97, 213.12],
            [-116.97, 205.36],
          ],
          [
            [-117.1, 180.3],
            [-117, 205.36],
          ],
          [[-126.5, 205.36]],
        ],
      ],
      [
        'TASC 1 east',
        'TASC1-7000',
        [283.83, 196.45],
        [
          [[298.02, 195.55]],
          [
            [294.8, 207.4],
            [292.9, 202.9],
            [291.9, 198],
            [291.9, 194.9],
          ],
        ],
      ],
      [
        'TASC 2 south',
        'TASC2-6000',
        [60.58, 221.45],
        [
          [
            [56.4, 245.07],
            [56.4, 234.13],
            [63.55, 234.13],
          ],
          [
            [87.1, 245.9],
            [83.1, 240.8],
            [77.3, 238.2],
            [70, 236.3],
            [63.6, 235.4],
          ],
        ],
      ],
    ]) {
      const door = window.qa.entrances.find((d) => d.guideName === name)
      if (!door) {
        issues.push({ cause: 'missing science entrance', name })
        continue
      }
      for (const steps of approaches) {
        const walk = [...steps, [door.x, door.z]]
        walkApproach(name, walk)
        if (p.hint?.target !== door || !game.act()) {
          issues.push({ cause: 'science entrance prompt', name, hint: p.hint?.text })
          continue
        }
        if (
          p.level !== level ||
          Math.hypot(p.x - landing[0], p.z - landing[1]) > 0.1 ||
          space.solid(p.x, p.y, p.z, 0.244)
        )
          issues.push({ cause: 'science landing', name, at: [p.level, p.x, p.z] })
        game.exit()
        if (p.level || Math.abs(p.y - door.y) > 0.05 || blocked())
          issues.push({ cause: 'science exit', name, at: [p.x, p.y, p.z] })
        walkApproach(name, walk.reverse())
      }
    }
    // These points were inside visible architecture. Keep the old
    // positions as collision checks even as the walkable tests move out.
    for (const [x, y, z] of [
      [-91.163, -6, 61.081], // SUB fin
      [97.584, 2.179, -19.569], // Strand Hall ribbon
      [-178.342, -5.08, -18.689], // Library vestibule
      [308.08, -6.433, 142.02], // Science entrance glazing
      [307.65, -6.334, 141.96], // Recessed west door, with body clearance
      [558.2, 16, -195.9], // Water tower
      [123.88, 2.22, 23.55], // Observatory
      [-283.143, -11.758, 8.891], // Rotunda stair abutment
      [-80.39, -6, -20.41], // Base of the AQ west stair
      [-239.75, -10, 22.75], // Concrete alongside the Mall stairs
      [-82.26, -9.53, 87.08], // Shrum stair rail
      [-74.97, 0.87, 19.3], // AQ gallery rail
      [-81.42, -6, -65.69], // Halpern handrail
      [80.63, -0.52, -48.59], // Strand centre rail
      [-452.87, -19.24, 76.05], // West end of stadium
      [-189.81, -5.08, 7.1], // Café chair back
    ]) {
      if (!space.solid(x, y, z, space.outdoorRadius)) issues.push({ cause: 'missing facade', x, y, z })
    }
    // Surveyed corners of the Blue Pyramid. The posts and the sloping
    // tubes block walking, while the centre and the old leg stay clear.
    for (const [x, z] of [
      [31.795, -29.72],
      [30.67, -34.465],
      [25.925, -33.34],
      [27.05, -28.595],
    ]) {
      const post = space.solid(x, 0.882, z, space.outdoorRadius)
      const leg = space.solid((x + 28.86) / 2, 0.882, (z - 31.53) / 2, space.outdoorRadius)
      if (!post || !leg) issues.push({ cause: 'pyramid support', x, z, post, leg })
    }
    for (const [x, z] of [[29.93, -31.71], [28.86, -31.53]]) {
      if (space.solid(x, 0.882, z, space.outdoorRadius))
        issues.push({ cause: 'blocked under pyramid', x, z })
    }
    // Walk at the actual speed and angle that used to put the camera
    // or the avatar's torso inside each wall, column or post.
    for (const [x, z, angle, targetX, targetZ] of [
      [200.803, 166.697, 1.75, 202.629, 164.896], // Applied Sciences walkway
      [-577.5, 3, 1, -577.5, 4.113], // Dining Commons
      [190.783, 33.59, 0.224 / Math.PI, 190.275, 31.469], // Gathering House screen
      [-333.197, 15.303, 1.25, -331.648, 16.852], // Athletics facade
      // All four poles are outside the footway around the track.
      [-463.08, 91.03, 0, -463.08, 88.63],
      [-334.2, 78.76, 0, -334.2, 76.36],
      [-458.81, 179.34, 0, -458.81, 176.94],
      [-336.13, 180.53, 0, -336.13, 178.13],
      [-222.217, 17.082, 1.375, -219.831, 18.07], // Mall pier
      [-85.908, -62.668, 0.625, -88.216, -61.724], // Halpern doors
      [-296.543, -15.842, 1.125, -295.555, -13.456], // Rotunda
      [75.649, 60.881, 0.375, 74.111, 60.23], // AQ entrance
      [-455.842, -13.668, 1.375, -453.637, -12.755], // West Mall sign
    ]) {
      game.go({ x, z, yaw: angle * Math.PI })
      if (Math.hypot(p.x - x, p.z - z) > 0.05) issues.push({ cause: 'blocked approach', x, z })
      for (let i = 0; i < 45; i++) {
        tick(1, false, 1 / 30)
        if (blocked() || Math.hypot(p.x - targetX, p.z - targetZ) < 0.2) {
          issues.push({ cause: 'walked through architecture', x, z, targetX, targetZ })
          break
        }
      }
    }
    const { walking, atlas } = window.qa
    // Check the visible ground on both sides of these buried slab edges.
    for (const [x, z] of [
      [293.5, 2],
      [291, 1],
      [280, -6],
      [157.5, 94.5],
      [144.5, 56.5],
      [161, 101.5],
      [197, 70.5],
      [112, 176],
    ]) {
      const ground = space.terrain(x, z)
      if (space.floorAt(x, z) < ground || space.footing(x, z, ground) < ground)
        issues.push({ cause: 'buried path', x, z })
    }
    // Each end is clear at rest. Moving downhill hits the underside
    // before the feet can drop, so routes must go around the corner.
    for (const [x, z, u, v] of [
      [802, 159.5, 802, 160],
      [-145, 59.5, -145.5, 59.5],
      [-145, 60, -145.5, 60],
    ]) {
      const from = { x, z, y: space.floorAt(x, z) }
      const to = { x: u, z: v, y: space.floorAt(u, v) }
      if (route(walking, from, to).length <= 2 || route(walking, to, from).length <= 2)
        issues.push({ cause: 'missed low ceiling', from, to })
    }
    const mall = atlas.index.get('point/mall')
    // Enclosed Shrum lawns, pools, a service yard and a road below a
    // bridge all had room to stand but no route back to the mall.
    for (const [x, z] of [
      [-30, 102],
      [33, 96.75],
      [-28, 142],
      [31, 139],
      [-13, -88],
      [215, -110],
      [221, -93],
      [790, 58],
      [-298, -8],
      [-1086, -51],
    ]) {
      game.go(mall)
      game.flight()
      p.x = x
      p.z = z
      game.flight()
      tick(0)
      if (
        p.mode === 'fly' ||
        blocked() ||
        !route(walking, p, mall).length ||
        Math.hypot(x - p.x, z - p.z) > 50
      )
        issues.push({ cause: 'stranded after flight', x, z, at: [p.x, p.y, p.z] })
      const raw = { id: 'placed/' + x + '/' + z, x, z, yaw: 0 }
      const pin = game.mapPin(raw)
      game.go(raw)
      if (
        !walking.data[sample(walking, pin.x, pin.z)] ||
        blocked() ||
        Math.hypot(pin.x - p.x, pin.z - p.z) > 0.02
      )
        issues.push({ cause: 'inaccessible dropped pin', x, z, pin, at: [p.x, p.y, p.z] })
    }
    // The nearest grid point to the east gallery planter is in the court
    // five metres below. Map pins set indoors must agree with outdoor pins.
    for (const [x, expected] of [
      [72, 2.08],
      [72.75, -2.851],
    ]) {
      const z = -50
      const raw = { id: 'placed/' + x + '/' + z, x, z, yaw: 0 }
      const check = (source) => {
        tick(0)
        if (blocked() || Math.abs(p.y - expected) > 0.02 || Math.hypot(p.x - x, p.z - z) > 2)
          issues.push({ cause: 'wrong level by planter', source, x, at: [p.x, p.y, p.z] })
      }
      game.go({ x, y: expected, z, yaw: 0 })
      check('arrival')
      game.flight()
      p.x = x
      p.z = z
      game.flight()
      check('flight')
      game.go(window.qa.atlas.index.get('floor/AQ-03'))
      const pin = game.mapPin(raw)
      game.go(raw)
      check('pin')
      if (pin.x !== p.x || pin.z !== p.z)
        issues.push({ cause: 'pin changed on leaving the building', pin, at: [p.x, p.z] })
    }
    // Restart guidance just clear of a pillar on each lower deck. A rounded
    // first waypoint can send a player into the post on the way out.
    for (const [x, z, y, toX, toZ] of [
      [-283.358, -19.109, -13.4, -277.5, -22],
      [-282.443, 8.891, -11.758, -277.5, 21.5],
      [-103.639, -15.099, -6, -100, -21.5],
      [-90.557, 61.081, -6, -87.5, 69],
      [-99.865, 12.581, -6, -108, 20.5],
      [-96.1, -14.289, -6, -100, -21.5],
      [-113.92, 12.081, -6, -108, 20.5],
      [-304.96, -13.5, -13.4, -299.46, 23],
      [-264.6, 12.5, -13.4, -259.1, -23],
      [-456, 16.4, -9.35, -475, 19.5],
      [-456, 16.4, -9.35, -394, 15.5],
    ]) {
      const start = { x, y, z }
      const path = route(window.qa.walking, start, { x: toX, z: toZ })
      if (path.length < 2 || space.crossesWall(start, ...path[1], space.outdoorRadius)) {
        issues.push({ cause: 'blocked underpass directions', start, next: path[1] })
      }
    }
    let crossings = 0,
      meetings = 0
    // Free endpoints can have a desk, car, guardrail or stair opening
    // between them. Meet from each slot, then actually walk over.
    for (const friend of [
      { x: -213.35, y: -5.08, z: 15.78 },
      { x: -189.91, y: -5.08, z: 9.8 },
      { x: -207.511, y: -9.35, z: 9.709 },
      { x: -403, y: -9.35, z: -4 },
      { x: -405.5, y: -12.355, z: 61.3 },
      { x: -19.062, y: 0, z: 69.02, level: 'AQ-04', room: '4140' },
      { x: -194.112, y: -1.7735, z: -42.077, level: 'LIB-02' },
      { x: -194.112, y: -1.91, z: -42.077, level: 'LIB-03' },
      { x: -95.4, y: -1.925, z: 82.857, level: 'SUB-3000' },
      { x: -95.4, y: 1.925, z: 82.977, level: 'SUB-2000' },
    ]) {
      const { x, y, z } = friend
      const distance = () => Math.hypot(p.x - x, p.z - z)
      for (let slot = 0; slot < 12; slot++) {
        game.meet({ ...friend, a: 0, mode: 0 }, slot)
        const start = distance()
        const radius = p.plan ? 0.244 : space.outdoorRadius
        if (
          (friend.level && p.level !== friend.level) ||
          Math.abs(p.y - friend.y) > 0.25 ||
          start < 0.65 ||
          start > 3 ||
          space.solid(p.x, p.y, p.z, radius) ||
          space.crossesWall(friend, p.x, p.z, radius)
        )
          issues.push({ cause: 'obstructed meeting', friend, slot, at: [p.x, p.y, p.z] })
        for (let i = 0; i < 42 && distance() > 0.2; i++) {
          p.yaw = Math.atan2(p.x - x, p.z - z)
          tick(1, false, 1 / 30)
        }
        if (distance() > 0.3 || Math.abs(p.y - y) > 0.3 || p.level !== (friend.level ?? null))
          issues.push({ cause: 'cannot reach friend', friend, slot, at: [p.x, p.y, p.z] })
        meetings++
      }
    }
    function roomArrival(level, room) {
      game.go(atlas.rooms.find((r) => r.level === level && r.room.id === room))
      return { x: p.x, y: p.y, z: p.z, level, room, mode: 0, a: 0 }
    }
    // Fill all seven guest slots in a lift lobby, on the returning
    // stair, between parked cars and in a narrow classroom aisle.
    for (const friend of [
      { x: -207.511, y: -9.35, z: 9.709, level: null, mode: 0, a: 0 },
      { x: -193.472, y: 0, z: -38.548, level: 'LIB-03', mode: 0, a: 0 },
      { x: -194.112, y: -1.91, z: -42.077, level: 'LIB-03', mode: 0, a: 0 },
      { x: -67.54, y: 0, z: -173.714, level: 'RCB-07', room: '5125', mode: 0, a: 0 },
      roomArrival('AQ-02', '2120'),
      roomArrival('RCB-07', '5120'),
    ]) {
      const party = [friend]
      const radius = friend.level ? 0.244 : space.outdoorRadius
      for (let slot = 1; slot < 8; slot++) {
        game.meet(friend, slot, party)
        const { x, y, z, level } = p
        const distance = () => Math.hypot(p.x - friend.x, p.z - friend.z)
        if (
          distance() > (slot <= 3 ? 3 : 5.7) ||
          level !== friend.level ||
          space.solid(x, y, z, radius) ||
          party.some((q) => Math.hypot(q.x - x, q.z - z) < radius * 2)
        )
          issues.push({ cause: 'overlapping group arrival', friend, slot, at: [x, y, z] })
        party.push({ x, y, z, level })
        for (let i = 0; i < 80 && distance() > 0.2; i++) {
          p.yaw = Math.atan2(p.x - friend.x, p.z - friend.z)
          tick(1, false, 1 / 30)
        }
        if (p.level !== friend.level || distance() > 0.3 || Math.abs(p.y - friend.y) > 0.3)
          issues.push({ cause: 'cannot reach group', friend, slot, at: [p.x, p.y, p.z] })
        meetings++
      }
    }

    function checkFriendView(friend, slot) {
      const face = camera.position.clone().set(friend.x, friend.y + (friend.mode === 2 ? 1.24 : 1.55), friend.z)
      const n = Math.ceil(camera.position.distanceTo(face) / 0.055)
      for (let j = 1; j <= n; j++) {
        const pt = camera.position.clone().lerp(face, j / n)
        if (!space.solid(pt.x, pt.y - 0.09, pt.z, 0.035, 0.19)) continue
        issues.push({ cause: 'friend is hidden', friend, slot, at: [p.x, p.y, p.z] })
        break
      }
    }

    // Keep the visitor in sight despite the AQ 3150 door, the AQ 3153
    // pillar and the floor transition either side of the SUB lounge.
    const inside = await import('/src/inside.js')
    const { onSocialLanding } = await import('/src/flights.js')
    const { doorBetween } = await import('/src/doors.js')
    for (const level of ['AQ-03', 'SUB-3000']) {
      game.go(atlas.index.get('floor/' + level))
      const seats = inside.studentSeats.filter(({ x, z }) =>
        level === 'AQ-03'
          ? [12.106, 37.833].some((row) => Math.hypot(x - 59.769, z - row) < 0.01)
          : onSocialLanding(level, x, z),
      )
      if (seats.length !== (level === 'AQ-03' ? 2 : 10))
        issues.push({ cause: 'missing meeting seats', level, count: seats.length })
      for (const seat of seats) {
        const x = seat.x,
          z = seat.z,
          y = seat.y - 1.18
        const friend = { x, y, z, level, room: seat.room?.id, a: seat.angle ?? seat.view, mode: 2 }
        for (let slot = 0; slot < 12; slot++) {
          game.meet(friend, slot)
          for (let i = 0; i < 6; i++) tick(0)
          const at = [p.x, p.y, p.z]
          if (
            p.level !== level ||
            space.solid(p.x, p.y, p.z, 0.244) ||
            Math.hypot(x - p.x, z - p.z) > 5.8 ||
            (level === 'SUB-3000' && Math.abs(p.y - y) > 0.02)
          )
            issues.push({ cause: 'wrong seating area', friend, slot, at })
          if (doorBetween(p.x, p.z, x, z))
            issues.push({ cause: 'door obscures friend', friend, slot, at })
          checkFriendView(friend, slot)
          meetings++
        }
      }
    }
    // A full party can fit around the same desk or bleacher row without
    // guests sharing a spot. Use the precision of poses on the wire.
    const { benches: outdoorSeats } = await import('/src/garden.js')
    const mm = (a) => Math.round(a * 1000) / 1000
    for (const [level, room] of [
      ['AQ-03', 'C9001'],
      ['AQ-03', '3144'],
      ['AQ-06', '6090'],
      ['WMC-03', '3520'],
      ['WMC-02', '2533'],
      ['RCB-07', '5125'],
      ['TASC2-7000', '7520'],
      ['LIB-05', '5046'],
      [null, null],
    ]) {
      if (level) game.go(atlas.index.get('floor/' + level))
      const seats = level
        ? inside.studentSeats.filter((s) => s.room?.id === room)
        : outdoorSeats.filter((s) => s.stadium)
      if (!seats.length) issues.push({ cause: 'missing group seats', level, room })
      for (const seat of new Set([seats.at(0), seats.at(Math.floor(seats.length / 2)), seats.at(-1)])) {
        if (!seat) continue
        const friend = {
          level,
          room,
          mode: 2,
          x: mm(seat.x),
          y: mm(seat.y - 1.18),
          z: mm(seat.z),
          a: mm(seat.angle ?? seat.view ?? 0),
        }
        const party = [friend]
        const radius = level ? 0.244 : space.outdoorRadius
        for (let slot = 1; slot <= 7; slot++) {
          game.meet(friend, slot, party)
          for (let i = 0; i < 6; i++) tick(0)
          const { x, y, z } = p
          if (
            p.level !== level ||
            space.solid(x, y, z, radius) ||
            Math.hypot(x - friend.x, z - friend.z) > 5.8 ||
            party.some((q) => Math.hypot(x - q.x, z - q.z) < radius * 2)
          )
            issues.push({ cause: 'invalid seating group', friend, slot, at: [x, y, z] })
          checkFriendView(friend, slot)
          party.push({ level, x: mm(x), y: mm(y), z: mm(z), mode: 0 })
          meetings++
        }
      }
    }
    // A clear walk to the bench doesn't guarantee the friend appears in
    // frame. Check the real camera beside the pond, SUB and bleachers.
    const { settings } = window.qa
    const { tagHeight } = await import('/src/student.js')
    const { aspect } = camera
    const { fov } = settings
    const previousView = p.groundView
    for (const [width, distance, lens, mode] of [
      [0.562, 4.21, 64, 'third'],
      [0.448, 1.4, 48, 'third'],
      [1.76, 7.76, 48, 'third'],
      [0.562, 4.21, 64, 'first'],
      [0.448, 1.4, 48, 'first'],
    ]) {
      camera.aspect = width
      camera.updateProjectionMatrix()
      settings.fov = lens
      p.groundView = mode
      p.zoom = distance
      tick(0)
      const friends = []
      for (const [x, z] of [
        [-43.036, -16.891],
        [-18.187, -26.453],
        [-93.757, 31.71],
        [-415.39, 76.432],
      ]) {
        const seat = outdoorSeats.find((s) => Math.hypot(s.x - x, s.z - z) < 0.01)
        if (!seat) {
          issues.push({ cause: 'missing bench', x, z })
          continue
        }
        friends.push({ x, y: mm(seat.y - 1.18), z, a: mm(seat.angle), mode: 2 })
      }
      // A standing friend above the steps can disappear behind the
      // local player. Under the mall the tag can also intersect a slab.
      for (const [x, z] of [
        [346.17, 142.27],
        [345.8, 145.05],
        [305.38, 137.94],
        [-145.17, 16.66],
        [-202, 16.66],
      ]) {
        friends.push({ x, y: mm(space.footing(x, z)), z, a: 0, mode: 0 })
      }
      for (const friend of friends) {
        const { x, y, z } = friend
        const eyes = friend.mode === 2 ? 1.22 : 1.55
        const label = tagHeight(friend, x, y, z)
        if (label < y + eyes + 0.2 || label > y + 2.04)
          issues.push({ cause: 'name tag height', friend, label })
        const group = []
        for (let slot = 1; slot <= 7; slot++) {
          game.meet(friend, slot, group)
          tick(0)
          const settled = camera.position.clone()
          for (let i = 0; i < 15; i++) tick(0)
          camera.updateMatrixWorld()
          const clipped = [y + eyes, label].some((height) => {
            const pt = settled.clone().set(x, height, z).project(camera)
            return pt.z < 0 || pt.z > 1 || Math.max(Math.abs(pt.x), Math.abs(pt.y)) > 0.94
          })
          if (clipped || camera.position.distanceTo(settled) > 0.01 || p.mode !== mode)
            issues.push({ cause: 'meeting camera', friend, slot, width, mode, clipped })
          checkFriendView(friend, slot)
          const ray = settled.clone().set(x, label, z).sub(settled)
          const length = ray.length()
          if (space.cameraDistance(settled, ray.normalize(), length) < length - 0.266)
            issues.push({ cause: 'hidden name tag', friend, slot, width, mode })
          // Test a narrower silhouette independently of camera placement.
          const { x: cx, y: cy, z: cz } = camera.position
          const dx = x - cx,
            dz = z - cz
          const viewers = game.model.root.visible ? [...group, p] : group
          for (const guest of viewers) {
            const t = ((guest.x - cx) * dx + (guest.z - cz) * dz) / (dx * dx + dz * dz)
            if (t <= 0 || t >= 1) continue
            const height = cy + t * (y + eyes - cy) - guest.y
            if (height < 0 || height > 1.76) continue
            if (Math.hypot(guest.x - cx - dx * t, guest.z - cz - dz * t) < 0.15)
              issues.push({ cause: 'player blocks view', friend, slot, width, mode })
          }
          group.push({ x: mm(p.x), y: mm(p.y), z: mm(p.z), mode: 0 })
          meetings++
        }
      }
    }
    p.groundView = previousView
    p.zoom = zoom
    settings.fov = fov
    camera.aspect = aspect
    camera.updateProjectionMatrix()

    // Follow the route under West Mall in both directions. A straight
    // line between the two portals cuts through the gym at the bend.
    const westWalk = { x: -475, z: 19.5, y: -9.35 }
    const courtyard = { x: -394, z: 15.5, y: -9.35 }
    for (const [from, to] of [[westWalk, courtyard], [courtyard, westWalk]]) {
      game.go({ ...from, yaw: 0 })
      const path = route(walking, from, to)
      let clear = path.length > 1
      for (const [x, z] of path.slice(1)) {
        const distance = () => Math.hypot(x - p.x, z - p.z)
        for (let i = 0; clear && i < 420 && distance() > 0.16; i++) {
          p.yaw = Math.atan2(p.x - x, p.z - z)
          tick(1, true, 1 / 24)
          clear = !blocked() && Math.abs(p.y - from.y) < 0.02
        }
        if (distance() > 0.16) clear = false
      }
      if (!clear || Math.hypot(p.x - to.x, p.z - to.z) > 0.2)
        issues.push({ cause: 'West Mall south corridor', from, to, path, at: [p.x, p.y, p.z] })
      crossings++
    }
    for (const { start, end, xs, ceiling } of underpasses) {
      for (const x of xs) {
        const middle = (start + end) / 2,
          deck = space.floorAt(x, middle, ceiling)
        for (let slot = 0; slot < 4; slot++) {
          game.meet({ x, y: deck, z: middle, a: Math.PI / 2, mode: 0 }, slot)
          tick(0)
          if (p.y >= ceiling || Math.abs(p.y - deck) > 1 || blocked())
            issues.push({ cause: 'meeting on wrong deck', x, middle, slot, at: [p.x, p.y, p.z] })
          meetings++
        }
        for (const [z, goal] of [
          [start, end],
          [end, start],
        ]) {
          for (const fast of [false, true]) {
            const dt = fast ? 1 / 24 : 1 / 60
            const direction = Math.sign(goal - z)
            // Start on the mapped path. Under the Library parapet the
            // highest surface at these coordinates is a different walk.
            game.go({ id: 'placed/underpass', x, z, yaw: direction > 0 ? Math.PI : 0 })
            let cause
            if (Math.hypot(p.x - x, p.z - z) > 0.01 || p.y >= ceiling) cause = 'wrong start'
            const seconds = Math.max(6, 1 + Math.abs(goal - z) / (fast ? 6.72 : 2.94))
            for (let i = 0; !cause && i < seconds / dt && (goal - p.z) * direction > 0.05; i++) {
              const y = p.y
              tick(1, fast, dt)
              if (p.y >= ceiling || Math.abs(p.y - y) > 0.35) cause = 'changed deck'
              else if (blocked()) cause = 'inside wall'
            }
            if (!cause && (goal - p.z) * direction > 0.05) cause = 'stuck'
            if (cause) issues.push({ cause, x, z, goal, fast, at: [p.x, p.y, p.z] })
            crossings++
          }
        }
      }
    }

    // The south corridor crosses the road between the bus island
    // and Central Parkade. Keep the soffit above a bus roof (3.76 m).
    for (const centre of [-299.46, -259.1]) {
      for (const x of [centre - 2.94, centre + 2.94]) {
        for (const z of [10.7, 13.6, 16.5, 17.6]) {
          const road = space.footing(x, z, -13.4)
          const gap = space.overheadHeight(x, road, z, 0.12) - road
          if (!Number.isFinite(gap) || gap < 3.8) issues.push({ cause: 'tunnel clearance', x, z, gap })
        }
      }
    }

    // Both wayfinding signs hang above jumping pedestrians. Check the
    // underside of each sign rather than just the height of the roof.
    for (const x of [-212.56, -197.8]) {
      const y = space.footing(x, 15.61, -9.35)
      const headroom = space.overheadHeight(x, y, 15.61, space.outdoorRadius) - y
      if (Math.abs(y + 9.35) > 0.01 || headroom < 2.43 || headroom > 2.52)
        issues.push({ cause: 'parkade sign clearance', x, y, headroom })
    }

    // Cross the Saywell gallery on both sides of the path. The clinic
    // stairs run beside it and the Strand court passes underneath.
    for (const [west, east, z, low, high] of [
      [69, 197, -67.21, 2.08, 3.124],
      [69, 197, -66.45, 2.08, 3.124],
      [175, 197, -65.11, -0.886, 3.124],
      [77.78, 98.1, -53.06, -2.851, -2.35],
    ]) {
      for (const dir of [-1, 1]) {
        const [x, y, end, goal] = dir > 0 ? [west, low, east, high] : [east, high, west, low]
        game.go({ x, y, z, yaw: (-dir * Math.PI) / 2 })
        let clear = Math.hypot(p.x - x, p.z - z) < 0.02
        for (let i = 0; clear && i < 520 && (end - p.x) * dir > 0.16; i++) {
          const before = p.y
          tick(1, true, 1 / 24)
          clear = !blocked() && p.grounded && Math.abs(before - p.y) < 0.21
        }
        if (!clear || Math.abs(p.x - end) > 0.17 || Math.abs(p.y - goal) > 0.12)
          issues.push({ cause: 'Saywell exterior', x, z, end, at: [p.x, p.y, p.z] })
        crossings++
      }
    }

    // Test both directions under the Rotunda and the glazed walkways
    // across Science Road, starting at road grade below the overhead deck.
    for (const [a, b] of [
      [[-303.93, -16.716], [-294.17, -16.31]],
      [[-264.61, -16.6], [-253.52, -16.6]],
      [[-303.8, 24], [-294.9, 19]],
      [[-265.5, 19.1], [-254.1, 20.4]],
      [[117.5, -63.1], [117.4, -74.9]],
      [[54, 171], [68, 171]],
      [[116, 174.2], [129, 173.4]],
      [[196, 174.2], [209, 174.5]],
      [[196, 179.1], [209, 179.4]],
    ]) {
      for (const [[x, z], [u, v]] of [[a, b], [b, a]]) {
        game.go({ x, y: space.terrain(x, z), z, yaw: Math.atan2(x - u, z - v) })
        const remaining = () => Math.hypot(p.x - u, p.z - v)
        let clear = Math.hypot(p.x - x, p.z - z) < 0.02
        for (let i = 0; clear && i < 360 && remaining() > 0.16; i++) {
          tick(1)
          clear = !blocked() && Math.abs(p.y - space.terrain(p.x, p.z)) < 0.1
        }
        if (!clear || remaining() > 0.16) {
          const cause = x < 0 ? 'Gaglardi Way crossing' : 'Science Road underpass'
          issues.push({ cause, x, z, u, v, at: [p.x, p.y, p.z] })
        }
        crossings++
      }
    }

    // Approach the lower AQ doors from under the walkways. Returning
    // through an entrance must restore the level as well as the map point.
    for (const side of [-1, 1]) {
      game.go({ x: -90.56, z: -0.553 + side * 12.4, yaw: side > 0 ? Math.PI : 0 })
      for (let i = 0; i < 95; i++) tick(i < 60 ? 1 : 0)
      const { x, y, z } = p
      if (p.hint?.type !== 'door' || !game.act() || p.level !== 'AQ-02')
        issues.push({ cause: 'lower AQ entrance', side })
      game.exit()
      tick(0)
      if (Math.hypot(p.x - x, p.y - y, p.z - z) > 0.01 || blocked())
        issues.push({ cause: 'lower AQ exit', side, at: [p.x, p.y, p.z] })
    }

    // Looking down while walking below the south gallery must not put
    // the camera on top of the concrete, looking through the pavement.
    game.go({ x: -115.5, z: 12, yaw: Math.PI })
    for (let i = 0; i < 67; i++) tick(1)
    p.yaw = -Math.PI / 2
    p.pitch = -0.94
    for (let i = 0; i < 30; i++) tick(0)
    if (p.y !== -6 || camera.position.y > -3.16)
      issues.push({ cause: 'underpass camera', feet: p.y, camera: camera.position.y })

    // The low Rotunda landings, AQ arcades and entrance canopies should
    // limit jumps and the camera while keeping the walking surface below.
    const groundView = p.groundView
    for (const [x, z, y, ceiling, yaw = Math.PI / 2] of [
      [-258, 0, -8.577, -6.547],
      [-298, 2, -8.856, -6.547, -Math.PI / 2],
      [-293, -2, -9.511, -6.516],
      [-66.29, 55.831, 2.08, 5.414],
      [-221.045, 15.422, -5.08, -3.091],
      [-221.045, 15.422, -2.688, -0.335],
      [-459.3, 13.333, -6.03, -2.978],
      [-498.45, -19.29, -9.35, -6.59, Math.PI / 2],
      [-178.342, -14.875, -5.08, -2.494, 0],
      [-10.388, 65.076, 2.08, 5.33, 1.412],
      [97.18, -19.569, 2.179, 5.322, Math.PI],
      [307.32, 141.96, -6.334, -2.962, -0.12],
    ]) {
      for (const mode of ['first', 'third']) {
        p.groundView = mode
        game.go({ x, y, z, yaw })
        p.pitch = -0.94
        for (let i = 0; i < 24; i++) tick(0, false, 1 / 30)
        game.jump()
        let peak = y
        for (let i = 0; i < 34; i++) {
          tick(0, false, 1 / 30)
          peak = Math.max(p.y, peak)
          if (camera.position.y > ceiling - 0.05 || p.y + 1.68 > ceiling || blocked()) {
            issues.push({ cause: 'ceiling clip', mode, x, z, camera: camera.position.y, feet: p.y })
            break
          }
        }
        if (peak < y + 0.1 || !p.grounded || Math.hypot(p.x - x, p.y - y, p.z - z) > 0.05)
          issues.push({ cause: 'jump under cover', mode, x, z, peak })
        if (mode === 'third' && p.distance < 1.5) issues.push({ cause: 'camera too close', x, z })
      }
    }
    p.groundView = groundView

    // Walk the gallery itself and lean against both parapets.
    for (const side of [-1, 1]) {
      const z = galleryCentre(side)
      game.go({ x: -113, z, yaw: -Math.PI / 2 })
      for (let i = 0; i < 120; i++) tick(1, true)
      if (p.x < -101 || Math.abs(p.y + 2.688) > 0.001) issues.push({ cause: 'gallery', side })
      for (const yaw of [0, Math.PI]) {
        p.yaw = yaw
        for (let i = 0; i < 120; i++) tick(1)
        const edge = z + (yaw === 0 ? -galleryRail : galleryRail)
        const gap = Math.abs(edge - p.z)
        if (blocked() || gap < 0.34 || gap > 0.46 || Math.abs(p.y + 2.688) > 0.001)
          issues.push({ cause: 'parapet', side, yaw, at: [p.x, p.y, p.z] })
      }
    }

    const obstacles = [
      [-115, 5, Math.PI],
      [-101, 5, Math.PI],
      [-90, 30, Math.PI / 2],
      [-83, 38, Math.PI / 2],
    ]
    for (const [x, z, yaw] of obstacles) {
      game.go({ x, z, yaw })
      const base = p.y
      for (let i = 0; i < 100; i++) {
        if (i === 10) game.jump()
        tick(i < 38 ? 1 : 0)
      }
      if (!p.grounded || blocked() || p.y < base + 0.3)
        issues.push({ cause: 'jump landing', x, z, at: [p.x, p.y, p.z] })
      for (let i = 0; i < 55; i++) tick(-1)
      if (!p.grounded || blocked() || p.y !== base || Math.hypot(p.x - x, p.z - z) > 1)
        issues.push({ cause: 'cannot step off', x, z, at: [p.x, p.y, p.z] })
    }
    // Math West's public benches have no lecture room or seating plan.
    const { position, nearest } = await import('/src/navigation.js')
    game.go(window.qa.atlas.index.get('floor/WMC-02'))
    const benches = inside.studentSeats.filter((seat) => seat.public && !seat.desk)
    for (const seat of benches) {
      const grid = inside.walkGrid
      const [x, z] = position(grid, nearest(grid, seat.x, seat.z, 1.05))
      // Adjacent seats share an approach. Face the intended place on each trial.
      Object.assign(p, { x, z, yaw: Math.atan2(x - seat.x, z - seat.z) })
      tick(0)
      if (p.hint?.target !== seat || !game.act() || p.seat !== seat || !Number.isFinite(p.yaw + p.pitch))
        issues.push({ cause: 'public bench', x, z })
      if (!p.seat) continue
      tick(0)
      if (!game.act() || p.seat || Math.hypot(p.x - x, p.z - z) > 0.01)
        issues.push({ cause: 'stand from bench', x, z })
    }
    return {
      crossings,
      meetings,
      rails,
      jumps: obstacles.length,
      benches: benches.length,
      walks: walkers.length,
      issues,
    }
  })
  const { crossings, meetings, rails, jumps, benches, walks, issues } = result
  console.log({ crossings, meetings, rails, jumps, benches, walks, failures: issues.length })
  assert.equal(rails, 178)
  assert.ok(walks >= 62)
  assert.equal(benches, 6)
  assert.ok(crossings >= 124)
  assert.deepEqual(errors, [])
  assert.deepEqual(issues.slice(0, 6), [])
} finally {
  await browser.close()
}
