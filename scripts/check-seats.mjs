import { writeFileSync } from 'node:fs'
import { launch, testSite } from './browser.mjs'
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 340, height: 240 } })
  page.on('pageerror', (err) => {
    console.error(err)
    process.exitCode = 1
  })
  await page.goto(testSite)
  await page.waitForFunction(() => window.ready)
  const result = await page.evaluate(async () => {
    const I = await import('/src/inside.js')
    const { component, nearest, position } = await import('/src/navigation.js')
    const { social } = await import('/src/flights.js')
    const { indoors, space } = window.qa
    // These rooms have had desks or chairs cut off by the adjacent row.
    // Opening an aisle must preserve every place, including the lectern.
    const walkUpSeats = new Map([
      ['AQ-03/3144', 23],
      ['AQ-03/C9058', 28],
      ['AQ-04/4135', 38],
      ['AQ-06/6001.1', 2],
      ['AQ-06/6090', 7],
      ['EDB-02/8504', 32],
      ['LIB-05/5046', 1],
      ['RCB-07/5118', 31],
      ['RCB-07/5120', 31],
      ['RCB-07/5125', 25],
      ['WMC-02/2533', 21],
      ['WMC-03/3531', 18],
    ])
    const rooms = [],
      bad = [],
      failed = [],
      issues = [],
      stats = { total: 0, public: 0, usable: 0 }
    for (const [id, zone] of Object.entries(indoors)) {
      I.loadFloor(zone)
      const grid = I.walkGrid
      function canSelect(seat, cell) {
        const [x, z] = position(grid, cell)
        const pose = { x, z, y: space.floorAt(x, z), yaw: Math.atan2(x - seat.x, z - seat.z) }
        return I.nearestSeat(pose, { withinReach: true }) === seat
      }
      if (id === 'EDB-02' || id === 'WMC-02')
        for (let q of zone.areas) {
          const n = { 8515: 30, 8620: 32, 2800: 32 }[q.id]
          if (!n) continue
          const actual = I.studentSeats.filter((s) => s.public && space.inPolygon(s.x, s.z, q.p)).length
          if (actual !== n) bad.push([id + '/' + q.id, 'expected public seats', n, 'got', actual])
        }
      for (const r of zone.rooms) {
        const seats = I.studentSeats.filter((s) => s.room === r)
        const name = [id, r.id].join('/')
        if (r.usable && seats.length) {
          const [x, , z] = I.visitRoom(r)
          const gap = Math.min(...seats.map((s) => Math.hypot(x - s.x, z - s.z)))
          if (gap < 0.5) bad.push([name, 'arrived against a chair', gap])
        }
        const expected = walkUpSeats.get(name)
        if (expected && seats.length !== expected) bad.push([name, 'seat count', seats.length, expected])
        if (r.b === 'AQ' && ['5030', '5037'].includes(r.id)) {
          const total = r.id === '5030' ? 37 : 64
          if (seats.length !== total) bad.push([name, 'tablet and teaching seats', seats.length, total])
        }
        if (r.type === 'workshop' && seats.length !== 38)
          bad.push([name, 'AQ workshop desks', seats.length])
        if (r.type === 'learning') {
          const capacity = { 2810: 36, 2820: 33, 2830: 38 }[r.id]
          if (seats.length !== capacity) bad.push([name, 'Math West seats', seats.length, capacity])
        }
        const layout = r.seating?.seats
        if (
          !layout ||
          layout.length !== 3 * seats.length ||
          seats.some(
            ({ x, z, angle }, i) =>
              layout[i * 3] !== Math.round(100 * (x - r.mid[0])) ||
              layout[i * 3 + 1] !== Math.round(100 * (z - r.mid[1])) ||
              layout[i * 3 + 2] !== Math.round(100 * angle),
          )
        )
          bad.push([name, 'stale map seating'])
        if (r.type === 'single' && seats.length !== 1)
          bad.push([name, 'single desk count', seats.length])
        const [u, v, a] = r.door,
          part = component(grid, u + 0.6 * Math.sin(a), v + 0.6 * Math.cos(a))
        let reachable = 0
        const reasons = {}
        for (const [j, s] of seats.entries()) {
          let reason
          const { x, y, z } = s
          if (space.roomAt(x, z) !== s.room) reason = 'outside'
          else if (r.arcs && Math.abs(space.roomHeight(r, x, z) - y + 1.18) > 0.018) reason = 'tier'
          else if (space.solid(x, y - 0.09, z, 0.096, 0.19)) reason = 'head'
          else if (seats.slice(0, j).some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < 0.33 ** 2))
            reason = 'overlap'
          else if (!Number.isFinite(y + x + z + s.angle)) reason = 'invalid'
          if (reason) {
            bad.push([name, j, reason, x, y, z])
            reasons[reason] = (reasons[reason] || 0) + 1
          }
          const cell = nearest(grid, x, z, s.desk ? 1.05 : 1.67, part)
          if (cell && !reason) reachable++
          // A chair in reach of a wall can be in a different aisle from the
          // door. Check that a walk from the door can offer this exact seat.
          if (expected) {
            const approach = nearest(grid, x, z, s.desk ? 1.053 : 1.68, part, (i) => canSelect(s, i))
            if (!part || !approach) bad.push([name, j, 'seat cut off from the door'])
          }
        }
        const report = { id: name, type: r.type, chairs: seats.length, reachable, reasons }
        if (Object.keys(reasons).length) issues.push(report)
        if (!reachable && !['dance', 'hall'].includes(r.type)) failed.push(report)
        stats.usable += reachable
        rooms.push(report)
      }
      stats.total += I.studentSeats.length
      const shared = I.studentSeats.filter((s) => !s.room)
      stats.public += shared.length
      const aisles = new Set(I.landings.wings.map((wing) => wing.part))
      // The Social Steps café is reached from the stairs between floors.
      if (id === social.top) aisles.add(component(grid, -98.66, 82.48))
      for (const [i, s] of shared.entries()) {
        const { x, y, z } = s
        const approach = nearest(grid, x, z, s.desk ? 1.053 : 1.68, 0, (cell) => {
          return aisles.has(grid.parts[cell]) && canSelect(s, cell)
        })
        let reason
        if (space.roomAt(x, z) || !space.insidePlanBounds(x, z)) reason = 'outside'
        else if (space.solid(x, y - 0.09, z, 0.096, 0.19)) reason = 'head'
        else if (shared.slice(0, i).some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < 0.33 ** 2))
          reason = 'overlap'
        else if (!approach) reason = 'no approach from which this seat is selectable'
        else if (!Number.isFinite(y + x + z + s.angle)) reason = 'invalid'
        if (reason) bad.push([id + ' public', i, reason, x, y, z])
      }
    }
    if (stats.public !== 3703) bad.push(['public seats', stats.public, 'expected', 3703])
    const capacities = {
      'ASB-09/9700': 100,
      'AQ-02/2109': 27,
      'AQ-02/2111': 24,
      'AQ-02/2113': 14,
      'DFA-03/300': 401,
      'DFA-02/200': 401,
      'AQ-03/3181': 229,
      'AQ-03/3182': 253,
      'AQ-03/B9200': 335,
      'AQ-03/B9201': 333,
      'AQ-03/C9001': 504,
      'AQ-03/C9002': 195,
      'AQ-03/C9000': 87,
      'AQ-03/K9500': 169,
      'EDB-01/7505': 20,
      'EDB-01/7506': 35,
      'EDB-01/7509': 40,
      'EDB-01/7600': 40,
      'EDB-01/7608': 40,
      'EDB-01/7610': 35,
      'EDB-02/8502': 20,
      'EDB-02/8504': 32,
      'EDB-02/8620.1': 32,
      'EDB-02/8620.2': 32,
      'EDB-02/8625': 10,
      'EDB-01/7618': 192,
      'WMC-03/3520': 254,
      'RCB-07/7200': 440,
      'LIB-02/2114': 10,
      'LIB-02/2103': 8,
      'LIB-02/2106': 6,
      'HAL-01/111': 8,
      'HAL-01/123': 8,
      'HAL-01/114': 20,
      'HAL-01/126': 36,
    }
    for (const [id, n] of Object.entries(capacities)) {
      if (rooms.find((r) => r.id === id)?.chairs !== n) bad.push([id, 'expected chairs', n])
    }
    return { stats, rooms, failed, issues, bad }
  })
  writeFileSync('ref/seat-report.json', JSON.stringify(result))
  console.log(
    'Seating',
    result.stats,
    'unseated rooms',
    result.failed.length,
    'problems',
    result.issues.length,
    'individual',
    result.bad.length,
  )
  if (result.failed.length) console.log(result.failed.map((r) => r.id).join(', '))
  if (result.issues.length) console.log(result.issues.slice(0, 7))
  if (result.bad.length) console.log(result.bad.slice(0, 6))
  if (result.bad.length || result.issues.length || result.failed.length || result.rooms.length < 349)
    process.exitCode = 1
} finally {
  await browser.close()
}
