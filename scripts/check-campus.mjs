import { launch, testSite } from './browser.mjs'
import fs from 'node:fs'
const b = await launch()
try {
  const p = await b.newPage({ viewport: { width: 640, height: 400 } })
  p.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  await p.goto(testSite)
  await p.waitForFunction(() => window.ready)
  const result = await p.evaluate(async () => {
    const {
      space: { floorAt, footing, solid },
      entrances,
    } = window.qa
    const res = 0.5,
      left = -740,
      top = -280,
      w = 2541,
      h = 1681,
      max = w * h
    const data = new Float32Array(max).fill(-1e5),
      queue = new Int32Array(max),
      visits = new Uint8Array(max)
    const pos = (x, z) => Math.round((x - left) / res) + Math.round((z - top) / res) * w
    const cell = (i) => [left + (i % w) * res, top + Math.floor(i / w) * res]
    const { bridgeCells, entranceTurn, inPassage, underpasses } = await import('/src/underpasses.js')
    const bridges = bridgeCells(pos)
    const sample = (i) => {
      if (data[i] !== -1e5) return data[i]
      let x = left + (i % w) * res,
        z = top + Math.floor(i / w) * res,
        y = floorAt(x, z)
      return (data[i] = solid(x, y, z, 0.246) ? -999 : y)
    }
    let idx = 0,
      end = 1
    queue[0] = pos(-20.5, 14)
    visits[queue[0]] = 1
    const offsets = [1, -1, w, -w]
    while (idx < end) {
      let i = queue[idx++],
        y = sample(i)
      if (i < w || i >= max - w || i % w < 1 || i % w === w - 1) continue
      const other = bridges.get(i)
      if (other && !visits[other] && sample(other) > -999) {
        visits[other] = 1
        queue[end++] = other
      }
      for (let offset of offsets) {
        const j = i + offset
        if (!visits[j] && Math.abs(sample(j) - y) < 0.393) {
          visits[j] = 1
          queue[end++] = j
        }
      }
    }
    const issues = [],
      points = [],
      approaches = []
    for (let a of [
      ...entrances,
      { level: 'field', x: -397.5, y: -19.3, z: 130 },
      { level: 'obs', x: 120, y: 2.973, z: 17 },
      { level: 'AQ-west', x: -56, y: 2.08, z: 2 },
      { level: 'AQ-east', x: 71, y: 2.09, z: 0 },
      { level: 'Knoll summit', x: 14.41, y: 5.637, z: 22.31 },
      { level: 'Knoll lower', x: 29.48, y: 2.125, z: 11.82 },
      { level: 'Knoll middle', x: 24.14, y: 3.85, z: 21.14 },
      { level: 'Pyramid court', x: 31.01, y: 0.88, z: -31.04 },
      { level: 'Rotunda court', x: -279.7, y: -11.758, z: 5.51 },
      { level: 'Rotunda upper', x: -280, y: -6, z: 15.1 },
      { level: 'Rotunda north landing', x: -281.03, y: -13.4, z: -19.21 },
      { level: 'Rotunda south landing', x: -276, y: -13.4, z: 19.422 },
      { level: 'transit bay', x: 263.7, y: 4.15, z: -19.7 },
    ]) {
      const { x, y, z, level } = a
      // For a door under a terrace, connect to the grid outside the
      // overhang and walk the covered portion at the door's own height.
      const turn = entranceTurn(a)
      const passage = inPassage(a)
      let u = pos(x, z)
      if (turn) {
        u = pos(turn.x, turn.z)
        approaches.push([turn.x, turn.z, x, z, y])
      } else if (passage?.exits?.length === 1) {
        // Enter the lower gallery from the open court, then turn into
        // the door. The ordinary grid here is on Convocation Mall above.
        const [[startX, startZ]] = passage.exits
        u = pos(startX, startZ)
        approaches.push([startX, startZ, x, startZ, y], [x, startZ, x, z, y])
      }
      let clear = 0
      const errors = []
      for (let j = -3; j <= 3; j++)
        for (let i = -3; i <= 3; i++)
          if (visits[u + i + w * j] && Math.abs(y - sample(u + i + w * j)) < 0.46) clear++
      const f = footing(x, z, y)
      if (solid(x, f, z, 0.265)) errors.push('blocked')
      if (Math.abs(y - f) > 0.41) errors.push('ground ' + f.toFixed(2))
      if (!clear) {
        let options = []
        for (let i = 0; i < 230; i += 2)
          for (let j = 0; j < 96; j++) {
            let dx = Math.round((i / 2) * Math.sin((j * Math.PI) / 48)),
              dz = Math.round((i / 2) * Math.cos((j * Math.PI) / 48))
            let id = u + dx + w * dz
            if (!visits[id] || options.length > 3) continue
            let p = cell(id)
            if (options.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 5)) continue
            options.push([...p, +data[id].toFixed(2)])
          }
        errors.push('no connection', options)
      }
      points.push([level, x, y, z, clear])
      if (errors.length) issues.push([level, x.toFixed(1), z.toFixed(1), ...errors])
    }
    let lines = []
    for (let [x1, x2, z] of [
      [-577, -460.85, 0],
      [-460.85, -322, -15.65],
      [-322, -68, 0],
      [-68, -42, 3],
      [1, 289, 1.1],
      [14.7, 24.29, 21.11],
      [24.07, 30.24, 11.86],
      ...Array.from({ length: 61 }, (_, i) => [47.928, 53.272, -15 + i * 0.5]),
    ]) {
      let y = floorAt(x1, z)
      for (let x = x1; x < x2; x += 0.1) {
        let f = floorAt(x, z)
        if (Math.abs(f - y) > 0.27) lines.push([+x.toFixed(1), z, y.toFixed(1), f.toFixed(1)])
        y = f
      }
    }
    // Follow the two main stair aisles and each transverse entrance,
    // with the player's collision radius and max step height. A route
    // through the upper arcade must not hide an impassable lower court.
    const along = (points) => points.slice(1).map((end, i) => [...points[i], ...end])
    // Check the landings as well as the climb. A continuous flight can
    // still miss the porch by a metre or spill into the driveway.
    for (const [x, z, expected] of [
      [-126.55, 219.9, -17.53],
      [-123, 216.67, -16.87],
      [-120.1, 213.19, -16.22],
      [-117, 205.36, -14.39],
      [291.85, 195.71, -11.835],
      [293.42, 195.71, -11.13],
      [295, 195.71, -10.43],
    ]) {
      const y = floorAt(x, z)
      if (Math.abs(y - expected) > 0.1) issues.push(['Stair height', x, z, expected, y])
    }
    const segments = [
      ...along([
        [-126.55, 230.2],
        [-126.55, 219.9],
        [-123, 219.9],
        [-123, 216.67],
        [-120.1, 216.67],
        [-120.1, 213.19],
        [-116.97, 213.19],
        [-116.97, 205.36],
      ]),
      [-126.56, 205.36, -114.51, 205.36],
      ...[193.75, 195.71, 197.67].map((z) => [289.08, z, 301.38, z]),
      [292.12, 202.9, 292.12, 195.36],
      [127.035, 39, 127.035, 48.98],
      [127.023, 48.98, 123.596, 48.98],
      [123.596, 48.98, 123.596, 63.588],
      [75.627, 62.717, 87.996, 62.717],
      [87.996, 62.718, 87.996, 51.081],
      [161.14, 87.418, 161.14, 115.628],
      [161.758, 115.62, 161.758, 173.505],
      [85.772, 110.097, 85.772, 172.944],
      [-78.632, 171.723, 66.957, 171.723],
      [86.281, 173.623, 235.314, 173.623],
      [201.647, 57.226, 201.647, 72.481],
      [246.271, 86.688, 231.799, 86.688],
      [197.661, -65.111, 197.661, -102.791],
      [197.66, -103.17, 232.963, -103.17],
      ...[-4.5, 3.9].map((z) => [-316.2, z, -244.18, z]),
      ...[-280.22, -276.35].map((x) => [x, -19.16, x, 19.16]),
      ...underpasses.flatMap(({ xs, start, end, ceiling }) =>
        xs.map((x) => [x, start, x, end, undefined, ceiling]),
      ),
      // Approach the visitor gate below the northern walk. Cross the
      // service lane on foot and take the covered route a floor above it.
      [-460.85, -15.65, -460.85, 15.46],
      [-477.76, -31.44, -477.76, -23],
      [-477.76, -23, -477.76, -15.61, -13.55],
      [-498, -26.6, -475, -26.6],
      [-486.9, -19.29, -486.9, -49.98, -9.35],
      [-485.18, -33.74, -499.5, -33.74],
      [-576, 0.14, -460, 0.14],
      [-568, -9.1, -492, -9.1],
      [-577.08, 19.29, -577.08, -19.29, -8.48],
      ...[-19.29, 19.29].flatMap((z) => [
        [-577, z, -458.6, z],
        [-463.76, z, -463.76, Math.sign(z) * 5.4],
      ]),
      [-565.7, -9.89, -565.7, -19.29],
      [-513.1, 9.15, -513.1, 19.29],
      // The upper arcade and lower south walk use the same footprint.
      ...along([
        [-475, 19.5],
        [-460, 19.5],
        [-458.5, 15.5],
        [-394, 15.5],
      ]).map((line) => [...line, -9.35]),
      [-525.45, 19.29, -525.45, 30.92],
      [-525.45, 30.92, -514.1, 35.63],
      [-519.88, 33.24, -521.29, 43.22],
      // The path to the long jump runway, the field-level walk and the
      // upper stadium concourse each follow a different grade.
      ...along([
        [-532.27, 126.27],
        [-527.3, 129.3],
        [-508.5, 138.3],
        [-505.2, 138.37],
        [-504.86, 90.97],
        [-496.82, 83.845],
        [-459.72, 82.66],
        [-450.34, 82.37],
        [-364.97, 81.56],
        [-343.392, 80.892],
        [-315.43, 80.03],
      ]),
      // Each side flight climbs from field level to the walk in front of
      // a wing. Both sides of each passage reach the doors below the
      // lookouts, and the east flights reach the terrace.
      ...[-453.66, -421.79].map((x) => [x, 76.1, x, 80.55]),
      ...[-459.72, -455.5].map((x) => [x, 82.66, x, 72.97]),
      ...[-420.5, -417.4].map((x) => [x, 82.3, x, 75.3, -19.28]),
      ...[-374.6, -372.2].map((x) => [x, 82.3, x, 76.3]),
      [-343.39, 82.3, -343.39, 72.3],
      [-493, 82.05, -320, 82.05],
      [-451, 62.13, -327.2, 62.13],
      [-327.37, 62.13, -327.37, 22.1],
      [-92.39, -154.17, -91.613, -153.623],
      [-91.613, -153.623, -91.613, -150.042],
      [-91.613, -150.042, -90.331, -149.086],
      [-90.331, -149.086, -88.334, -149.086],
      [-88.334, -149.086, -88.334, -133.423],
      [-85.546, -118.773, -85.546, -104.129],
      [-86.436, -118.773, -86.436, -104.129],
      [-74.175, -66.33, -74.175, -82.149],
      ...approaches,
      [0, -66.846, 0, -109.2],
      // From the court, the east flight, landing and narrow flight descend
      // to the red-level lane. It stays below the blue gallery as far as
      // the Images Theatre entrance.
      ...along([
        [0, -92.682],
        [-6.29, -92.682],
        [-6.29, -97.6],
      ]),
      ...along([
        [-6.29, -97.6],
        [-6.29, -99.6],
        [-19.6, -99.6],
        [-19.6, -97.216],
      ]).map((line) => [...line, undefined, -3.9]),
      [-19.6, -97.216, -20.3, -97.216],
      [-19.22, -97.49, -19.22, -89.32],
      // Only the east end of the blue gallery opens onto the court.
      ...along([
        [-7.52, -104],
        [-7.52, -99.644],
        [-20.5, -99.644],
      ]),
      // The lab's west wall bounds the court. Its roof is the Education
      // terrace, with stairs from the court and to the AQ parapet.
      [-7.176, -106.302, 7.5, -106.302],
      [7.5, -106.302, 7.5, -96.751],
      ...along([
        [0, -91],
        [12, -91],
        [12, -97.924],
        [17.5, -97.924],
      ]),
      [9.6, -106.5, 9.6, -93.6],
      [12, -91, 12, -68.6],
      [3.88, -107.744, 3.88, -138.969],
      [-86.959, -63.519, -79.257, -63.519],
      [-79.711, -63.519, -79.711, -22.451],
      [-95.885, 64.098, -65.88, 64.098],
      // West Mall's lower court stays open under the shelter and
      // connects to the upper walk by the curved southeast stair.
      [-394.49, -8.31, -394.49, 7.8],
      ...along([
        [-394, 14.2],
        [-392.38, 13.54],
        [-390.5, 12.8],
        [-388.6, 11.61],
        [-387.3, 10.47],
        [-385.8, 8.57],
        [-379, 8.57],
      ]),
      [-83.877, 75.98, -83.877, 105.567],
      [-83.877, 105.567, -102.61, 105.567],
      ...[-1, 1].map((s) => [-88.478, -0.553 + 16.722 * s, -66.78, -0.553 + 16.722 * s]),
      ...[-6.06, -1.682, 3.061, 6.343].map((z) => [-96.075, z, -62.102, z]),
    ]
    for (const [a, b, c, d, height, ceiling] of segments) {
      const count = Math.ceil(Math.hypot(c - a, d - b) / 0.055)
      for (let dir of [-1, 1]) {
        // An underpass can start directly below a parapet. Start on the
        // mapped floor at either end and stay below the deck throughout.
        let prev = height
        if (ceiling !== undefined) prev = dir > 0 ? floorAt(a, b) : floorAt(c, d)
        for (let i = 0; i <= count; i++) {
          const t = dir > 0 ? i / count : 1 - i / count
          const x = a + (c - a) * t,
            z = b + (d - b) * t,
            y = footing(x, z, prev)
          if (
            (ceiling !== undefined && y >= ceiling) ||
            (prev !== undefined && Math.abs(y - prev) > 0.274) ||
            solid(x, Math.max(prev ?? y, y), z, 0.264)
          ) {
            issues.push(['Deck crossing', dir, x.toFixed(3), z.toFixed(3), prev, y])
            break
          }
          prev = y
        }
      }
    }
    const map = document.createElement('canvas')
    map.width = 800
    map.height = 560
    const ctx = map.getContext('2d'),
      palette = ['#181d24', '#1f343c', '#95ba86'],
      image = ctx.createImageData(800, 560)
    for (let i = 0; i < 800 * 560; i++) {
      let x = -125 + (i % 800) * 0.5,
        z = 20 + Math.floor(i / 800) * 0.5,
        j = pos(x, z)
      image.data.set(
        sample(j) === -999 ? [198, 110, 81, 255] : visits[j] ? [40, 54, 58, 255] : [86, 102, 114, 255],
        i * 4,
      )
    }
    ctx.putImageData(image, 0, 0)
    for (let x = -120; x < 255; x += 20)
      for (let z = 20; z < 300; z += 20) {
        ctx.fillStyle = 'white'
        let u = 2 * (x + 125),
          v = 2 * (z - 20)
        ctx.fillRect(u, v, 2, 2)
        if (x === -120 || x === 100 || z === 20 || z === 160 || z === 260)
          ctx.fillText(x === -120 || x === 100 ? z : x, u + 2, v + 12)
      }
    for (let d of entrances) {
      ctx.fillStyle = 'yellow'
      ctx.fillRect(2 * (d.x + 125) - 3, 2 * (d.z - 20) - 3, 6, 6)
    }
    return { size: end, issues, points, lines, png: map.toDataURL() }
  })
  fs.mkdirSync('ref', { recursive: true })
  fs.writeFileSync('ref/coverage.png', Buffer.from(result.png.split(',')[1], 'base64'))
  delete result.png
  fs.writeFileSync('ref/connections.json', JSON.stringify(result))
  console.log('Connected area', result.size * 0.25, 'm² /', result.points.length, 'targets')
  console.log(
    'Issues',
    JSON.stringify(result.issues),
    'height discontinuities',
    JSON.stringify(result.lines).slice(0, 640),
  )
  if (result.issues.length || result.lines.length || result.points.length < 41) process.exitCode = 1
} finally {
  await b.close()
}
