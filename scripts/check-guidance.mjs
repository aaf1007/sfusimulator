import { launch, site } from './browser.mjs'
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 550, height: 320 } })
  await page.goto(site)
  await page.waitForFunction(() => window.ready)
  await page.locator('[data-act=start]').click()
  const results = await page.evaluate(async () => {
    const { guidance } = await import('/src/guide.js')
    const { currentFlight } = await import('/src/flights.js')
    const { wingFor } = await import('/src/inside.js')
    const { elevatorStop } = await import('/src/elevators.js')
    const { transportLift } = await import('/src/transport-lift.js')
    const { game, atlas, space } = window.qa
    const { p } = game
    let now = 1000
    Object.defineProperty(performance, 'now', { value: () => now })
    const halpern = atlas.index.get('point/aq-halpern')
    const starts = new Map([
      ['RCB upper gallery', { x: -16.36, y: -3.51, z: -99.63 }],
      ['RCB lower gallery', { x: -16.36, y: -6.33, z: -99.63 }],
      ['Education terrace', { x: 13, y: -0.27, z: -98 }],
      ['Education stair', { x: 10.72, y: 2.08, z: -66.6 }],
      ['North court', { x: 0, y: -2.69, z: -92 }],
      ['AQ north gallery', { level: 'AQ-04', area: { entry: [-23.81, -61.564, 0] } }],
      ['TASC 2 east walk', { x: 150.34, z: 192.63, yaw: Math.PI / 2 }],
      ['TASC 2 west passage', { level: 'TASC2-9000', area: { entry: [60.1, 160.7, 0] } }],
      ['Above Halpern door', { id: 'upper', title: 'Upper landing', x: halpern.x, z: halpern.z, y: 0.809 }],
      ['RCB garden', { title: 'RCB garden', x: -55, y: -0.032, z: -91 }],
      ['North Lot', { x: 148, z: -159.7, yaw: Math.PI }],
      ['Saywell courtyard', { x: 152, z: -108, yaw: Math.PI / 2 }],
      ['Strand court', { x: 77.6, z: -53.12, y: -2.851 }],
      ['Strand north walk', { x: 146.3, z: -66, y: 3.215 }],
      ['Strand south walk', { x: 147.72, z: -2, y: 4.19 }],
      ['Above Saywell west', { x: 75.52, z: -66.82, y: 2.083 }],
      ['Clinic stairhead', { x: 188.45, z: -64.91, y: 3.124 }],
      ['ASB north bay', { x: 243, z: 75.64 }],
      ['ASB east walk', { x: 248, z: 86.69 }],
      ['Classroom aisle', { x: 365.7, z: 144.2 }],
      ['North stalls', { x: 349.34, z: 130.9 }],
      ['Below SECB rail', { x: 347.3, z: 142.27 }],
      ['West pavement', { x: 296.83, z: 137.88 }],
      ['Classroom steps', { x: 306.9, z: 131.4 }],
      ['Science Road', { x: 298.02, z: 195.55, y: -10.43 }],
      ['South Sciences stairs', { x: -126.55, z: 230.2 }],
      ['South Sciences road', { x: -58.7, z: 232 }],
      ['South sidewalk', { x: 56.4, z: 245.07 }],
      ['South crossing', { x: 79.56, z: 245.68 }],
      ['TASC 2 north', { x: 104, z: 175 }],
      ['Inside rain garden', { x: 215, z: -107, yaw: 0 }],
      ['Lower arcade', { title: 'Lower arcade', x: -177.5, z: 14.5, y: -5.08 }],
      [
        'Above parkade',
        game.mapPin({ id: 'placed/-263/1.5', title: 'Above parkade', x: -263, z: 1.5, y: -8.577, yaw: 0 }),
      ],
      ['Fountain overlook', { title: 'Fountain overlook', x: -225, z: -15, y: -2.688 }],
      ['South corridor', { id: 'corridor', title: 'South corridor', x: -431, z: 15.5, y: -9.35 }],
      ['Raised planter', { id: 'planter', title: 'Raised planter', x: -390, z: 9.5, y: -8.872 }],
      ['Court shelter', { id: 'shelter', title: 'Court shelter', x: -394.5, z: 0, y: -9.35 }],
      ['Upper arcade', { id: 'arcade', title: 'Upper arcade', x: -379, z: 8.57, y: -6.03 }],
      ['Visitor walk', { id: 'north', title: 'North walk', x: -478.48, z: -19.29, y: -9.35 }],
      ['Visitor drive', { id: 'road', title: 'Visitor drive', x: -478.48, z: -19.29, y: -13.485 }],
      ['Covered walk', { id: 'bridge', title: 'Covered walk', x: -486.9, z: -26.6, y: -9.35 }],
      ['Service lane', { id: 'lane', title: 'Service lane', x: -486.9, z: -26.6, y: -13.6 }],
      ['G2 trackside', { id: 'g2-track', title: 'G2 trackside', x: -419.3, z: 85, y: -19.334 }],
      ['G2 side flight', { id: 'g2-flight', title: 'G2 side flight', x: -421.79, z: 77.5, y: -18.64 }],
      ...[
        ['G2 stair foot', -421.79, 75.92, -19.287],
        ['G2 side landing', -424.5, 80.45, -17.813],
        ['G2 lookout deck', -419.3, 75.5, -15.251],
        ['G2 lookout doors', -419.3, 75.5, -19.28],
      ].map(([title, x, z, y]) => [title, { id: title, title, x, z, y, arrivalRadius: 0.48 }]),
    ])
    const guide = guidance(game, atlas, window.qa.walking),
      results = []
    const test = (
      from,
      to,
      { hz = 60, fast = false, rides = [], door, via, checkpoint, limit = Infinity } = {},
    ) => {
      const cadence = fast ? Math.ceil(hz * 0.046) : 1
      const find = (key) =>
        starts.get(key) ||
        atlas.index.get(key) ||
        atlas.index.get('floor/' + key) ||
        atlas.rooms.find((q) => q.level + '/' + q.room.id === key)
      const item = find(from),
        pin = find(to)
      guide.reset()
      if (from === 'South walk') {
        const entry = atlas.closestDoor(pin.level, 0, 0, pin)
        if (entry?.wingArea !== '2800') throw new Error('No lower walkway for ' + to)
        game.go(atlas.index.get('floor/' + pin.level), entry, pin)
      } else game.go(item)
      if (!pin.level && item.x === pin.x && item.z === pin.z && item.y !== pin.y) {
        game.update(1 / hz, now / 1000, { x: 0, z: 0, rise: 0, fast: false })
        const direction = guide.run(pin)
        const ribbon = p.path
        const preview = guide.outdoorDistance(pin)
        if (transportLift.stops.includes(pin)) {
          if (preview.elevator !== pin.number || direction.title !== 'Elevator to Level ' + pin.number)
            throw Error('Directions missed the lift to ' + pin.title)
        } else if (!preview.walk || preview.metres < 10 || !direction.title.endsWith(' · ' + preview.metres + ' m'))
          throw Error('Map and walking guide disagree from ' + from + ' to ' + to)
        if (p.path !== ribbon || guide.outdoorDistance(item).metres > 0.01)
          throw Error('Map preview moved the active route or confused the current deck')
      }
      const levels = [p.level]
      let taken = 0
      let last = [p.x, p.z],
        walkedFrames = 0,
        passed = !checkpoint,
        status = 'timeout',
        distance = 0,
        step
      for (let i = 0; i < 13000; i++) {
        now += 1000 / hz
        if (i % cadence === 0 || !p.path) {
          step = guide.run(pin)
          if (step.arrived) {
            status = currentFlight(p) ? 'arrived on stairs' : 'arrived'
            break
          }
          if (!p.plan && pin.level && p.hint?.type === 'door' && p.hint.target === step.target) {
            if (door && Math.hypot(door[0] - step.target.x, door[1] - step.target.z) > 2) {
              status = 'wrong entrance'
              break
            }
            if (!game.act(pin)) {
              status = 'entry refused'
              break
            }
            levels.push(p.level)
            last = [p.x, p.z]
            walkedFrames = 0
            continue
          }
          if (step.act === 'interact' && p.hint?.target?.lift) {
            const { lift } = p.hint.target
            const island = lift === transportLift
            const next = island ? guide.recommendedStop()?.id : elevatorStop(lift, p.level, pin.level)
            const floor = find(next)
            const label = island ? 'Level ' + floor?.number : floor?.title
            if (!floor || next !== rides[taken++] || step.title !== 'Elevator to ' + label) {
              status = 'wrong elevator stop'
              break
            }
            guide.reset()
            game.go(island ? floor : { ...floor, lift }, null, pin)
            if (island ? p.level || Math.abs(p.y - floor.y) > 0.01 : p.level !== next) {
              status = 'wrong elevator arrival'
              break
            }
            levels.push(next)
            last = [p.x, p.z]
            walkedFrames = 0
            game.update(1 / hz, i / hz, { x: 0, z: 0, rise: 0, fast: false })
            continue
          }
          if (step.act === 'interact' && p.hint?.type === 'passage') {
            const next = p.hint.target.peer.level
            game.act(pin)
            if (p.level !== next) {
              status = 'wrong passage'
              break
            }
            levels.push(p.level)
            // Restart the full movement window at the far side of the door.
            last = [p.x, p.z]
            walkedFrames = 0
            continue
          }
          if (step.act || !p.path?.length) {
            status = 'no route'
            break
          }
          const [x, z] = p.path[1]
          p.yaw = Math.atan2(p.x - x, p.z - z)
        }
        const u = p.x,
          v = p.z
        game.update(1 / hz, i / hz, { x: 0, z: 1, rise: 0, fast })
        distance += Math.hypot(p.x - u, p.z - v)
        if (!passed && checkpoint(p)) passed = true
        if (p.level !== levels.at(-1)) levels.push(p.level)
        if (space.solid(p.x, p.y, p.z, 0.229) || !space.insidePlanBounds(p.x, p.z)) {
          status = 'collision'
          break
        }
        if (++walkedFrames === 80) {
          walkedFrames = 0
          if (Math.hypot(last[0] - p.x, last[1] - p.z) < 0.017) {
            status = 'stuck'
            break
          }
          last = [p.x, p.z]
        }
      }
      if (status === 'arrived' && via && !levels.includes(via)) status = 'missed connection'
      if (status === 'arrived' && !passed) status = 'missed checkpoint'
      if (status === 'arrived' && distance > limit) status = 'detour'
      if (status === 'arrived' && taken !== rides.length) status = 'missed elevator'
      if (status === 'arrived' && pin.entrance && p.hint?.target?.guideName !== pin.aliases)
        status = 'out of reach of signed door'
      if (status === 'arrived' && pin.area && p.level === pin.level) {
        const stop = wingFor(pin).areas.find((q) => q.area === pin.area)
        if (!stop) status = 'no stop for area'
        else if (space.crossesWall(p, stop.x, stop.z, 0.045)) status = 'obstructed arrival'
        else if (space.inPolygon(stop.x, stop.z, pin.area.p) && !space.inPolygon(p.x, p.z, pin.area.p))
          status = 'outside destination'
      }
      const wrongDeck = !pin.level && pin.y != null && Math.abs(p.y - pin.y) > 0.25
      const error = status !== 'arrived' || p.level !== (pin.level ?? null) || wrongDeck
      results.push({
        from,
        to,
        levels,
        error,
        status,
        distance: Math.round(distance),
        where: error ? [p.x, p.z, step.title, p.path?.slice(0, 5)] : undefined,
      })
    }
    // The west door opens onto Education 9000. For the lab directly
    // below it, take the elevator instead of circling to the far entrance.
    for (const hz of [24, 60]) {
      const fast = hz === 24
      for (const from of ['North court', 'Education stair', 'Education terrace']) {
        const west = { hz, fast, door: [17.945, -97.924], via: 'EDB-03' }
        test(from, 'EDB-02/8504', { ...west, rides: ['EDB-02'], limit: 125 })
        test(from, 'EDB-03/9651', { ...west, limit: 85 })
      }
      for (const from of ['RCB upper gallery', 'RCB lower gallery', 'North court'])
        test(from, 'RCB-07/7200', { hz, fast, door: [-20.81, -97.22], limit: 85 })
    }
    for (const [a, b] of [
      ['SUB-1000', 'SUB-5000'],
      ['SUB-3000', 'SUB-5000'],
      ['SUB-3000', 'SUB-1000'],
      ['DC-200', 'DC-3000'],
      ['LIB-01', 'LIB-07'],
      ['LIB-03', 'LIB-06'],
      ['LIB-03', 'LIB-02'],
      ['AQ-02', 'AQ-04'],
      ['AQ-02', 'AQ-06'],
      ['AQ-03/3182', 'AQ-04/4120'],
      ['AQ-04/4140', 'AQ-06/6001'],
      ['AQ-04/4110', 'AQ-04/4135'],
      ['AQ-04/4135', 'AQ-04/4145'],
      ['AQ-04/4145', 'AQ-04/4110'],
      ['AQ-03/3159', 'AQ-05'],
      ['ASB-08', 'ASB-10'],
      ['BLU-100', 'BLU-300'],
      ['BLU-200/10031', 'BLU-300'],
      ['DIS1-2000/2530', 'DIS1-3000/3004'],
      ['MBC-00A', 'MBC-04'],
      ['SCB-01', 'SCB-03'],
      ['SCC-01', 'SCC-03'],
      ['SCK-02', 'SCK-03'],
      ['SH-01', 'SH-03'],
      ['SSB-02', 'SSB-03'],
      ['EDB-01', 'EDB-02'],
      ['EDB-01/7505', 'EDB-02/8504'],
      ['EDB-01/7608', 'EDB-02/8620.1'],
      ['RCB-07', 'RCB-08'],
      ['RCB-07/7200', 'RCB-08/8100'],
      ['RCB-07/7200', 'RCB-08/6136'],
      ['AQ-02/2120', 'RCB-07/7200'],
      ['AQ-03/3005', 'RCB-08/8100'],
      ['AQ-03/3159', 'EDB-02/8504'],
      ['AQ-03/3182', 'ASB-09/9700'],
      ['AQ-03/3149', 'SWH-100/9095'],
      ['SWH-100/9095', 'SWH-200/10041'],
      ['SWH-100/9095', 'SWH-100/9047'],
      ['SWH-200/10041', 'BLU-200/10031'],
      ['SWH-100/9047', 'BLU-100/9655'],
      ['AQ-03/3149', 'BLU-200/10031'],
      ['RCB-07/7200', 'EDB-01/7506'],
      ['MBC-02/2290', 'SUB-2000/2400'],
      ['SUB-4000/4101', 'AQ-03/3182'],
      ['SUB-3000', 'AQ-03/3149'],
      ['MBC-02/2290', 'area/SUB-4000/bridge'],
      ['area/SUB-4000/bridge', 'AQ-02/2111'],
      ['SCB-03', 'SCC-03'],
      ['SCB-02', 'SCP-02'],
      ['SCP-03/P8445.1', 'SCK-03/8652'],
      ['SSB-04', 'SCC-03'],
      ['SCC-02', 'SSB-03'],
      ['SCK-02', 'SCB-02'],
      ['TASC2-9000', 'AQ-03/K9500'],
      ['SSB-04', 'TASC2-8000'],
      ['SWH-100', 'SWH-200'],
      ['WMC-01', 'WMC-04'],
      ['WMC-02/2303', 'WMC-03/3520'],
      ['WMC-02/2810', 'WMC-02/2830'],
      ['WMC-02/2820', 'WMC-02/2202'],
      ['WMC-02/2200', 'WMC-02/2202'],
    ]) {
      test(a, b)
      test(b, a)
    }
    for (const id of ['2200', '2202', '2810', '2820', '2830']) test('South walk', 'WMC-02/' + id)
    // Keep the courtyard approach open, including after a jump onto
    // the planter. Its nearest path cell is behind the stair railing.
    for (const hz of [15, 24, 60]) {
      test('South corridor', 'WMC-02/2533', { hz, fast: true, door: [-394.49, -8.13] })
      test('Raised planter', 'Court shelter', { hz, fast: true })
      test('Court shelter', 'Upper arcade', { hz, fast: true })
      test('Upper arcade', 'Court shelter', { hz, fast: true })
    }
    // Start directly beneath a dropped pin away from a marked tunnel.
    // A one-cell path would leave the player pointing straight upstairs.
    for (const [site, x, z, y, limit, checkpoint] of [
      ['Freedom Square south', -125, 14.5, -6, 105],
      ['Freedom Square north', -113, -15.5, -6, 80],
      // The upper deck no longer meets a grassy slope at the end of
      // the service lane. Go round via the stair in the Strand court.
      [
        'Saywell walk',
        111.5,
        -67,
        space.footing(111.5, -67, -2),
        160,
        (p) => Math.abs(p.x - 80.63) < 2.27 && Math.abs(p.z + 47) < 1 && Math.abs(p.y) < 1.1,
      ],
      ['Strand court edge', 80, -41, -2.851, 35],
      ['Visitor bridge landing', -487, -20.5, -13.46, 165],
    ]) {
      const below = site + ' below'
      const above = site + ' above'
      const pin = game.mapPin({ id: 'placed/' + x + '/' + z, title: 'Dropped pin', x, z })
      starts.set(below, { x, z, y, title: below })
      starts.set(above, pin)
      test(below, above, { hz: 24, fast: true, limit, checkpoint })
      test(above, below, { limit, checkpoint })
    }
    // The island lift stays in the outdoor scene. Every ordered pair
    // needs a ride, even though the stops have identical map coordinates.
    for (const a of transportLift.stops)
      for (const b of transportLift.stops)
        if (a !== b) test(a.id, b.id, { rides: [b.id], limit: 1 })
    const [street, middle, mall] = transportLift.stops
    for (const hz of [24, 60]) {
      const options = { hz, fast: hz === 24 }
      test('point/west-transit', 'point/parkade-walk', { ...options, rides: [middle.id], limit: 130 })
      test('point/parkade-walk', 'point/central-parkade', { ...options, rides: [street.id], limit: 75 })
      test('point/central-parkade', 'point/fountain', { ...options, rides: [mall.id], limit: 60 })
      test('South corridor', middle.id, { ...options, limit: 177 })
      test(mall.id, 'point/fountain', { ...options, limit: 45 })
      test('point/fountain', mall.id, { ...options, limit: 45 })
      test('point/fountain', 'point/balcony', { ...options, limit: 125 })
      // The same bookstore is accessible from two storeys. Avoid a
      // trip back to the bus island when the right door is close by.
      const parkade = [-192.74, 16.48]
      test('point/parkade-walk', 'point/mbc-2000', { ...options, limit: 26 })
      test('point/parkade-walk', 'MBC-02/2296', { ...options, door: parkade, limit: 108 })
      test('point/parkade-walk', 'area/MBC-02/2100', { ...options, door: parkade, limit: 66 })
      test(street.id, 'area/MBC-02/2350', { ...options, rides: [middle.id], door: parkade, limit: 162 })
      test('Lower arcade', 'area/MBC-02/2100', { ...options, door: [-202, 16.66], limit: 90 })
    }
    // The upper and lower destinations have identical map coordinates.
    // The guide must lead the player around the stair turn in both directions.
    for (const hz of [15, 24, 60]) {
      test('Above parkade', 'point/central-parkade', { hz, fast: true })
      test('point/central-parkade', 'Above parkade', { hz, fast: true })
      test('Visitor walk', 'Visitor drive', { hz, fast: true })
      test('Visitor drive', 'Visitor walk', { hz, fast: true })
      test('Covered walk', 'Service lane', { hz, fast: true })
      test('Service lane', 'Covered walk', { hz, fast: true })
      test('point/parkade', 'point/commons', { hz, fast: true })
      test('point/commons', 'point/shell', { hz, fast: true })
      for (const from of ['Lower arcade', 'Fountain overlook', 'point/fountain', 'point/pond']) {
        test(from, 'point/balcony', { hz, fast: true })
        test('point/balcony', from, { hz, fast: true })
      }
    }
    // The G2 side flight meets the stadium passage below the lookout deck.
    // Round the foot of the stringer at field level, not via the G1 flight.
    const lowerTurn = (p) => Math.abs(p.x + 421) < 0.45 && Math.abs(p.z - 75.75) < 0.35 && p.y < -19
    for (const hz of [24, 60]) {
      const options = { hz, fast: hz === 24, checkpoint: lowerTurn }
      test('G2 stair foot', 'point/grandstand', { ...options, limit: 34 })
      test('G2 side flight', 'point/grandstand', { ...options, limit: 35 })
      test('G2 trackside', 'G2 stair foot', { ...options, limit: 13 })
      test('G2 trackside', 'G2 side landing', { ...options, limit: 20 })
      test('G2 side landing', 'G2 trackside', { ...options, limit: 18 })
      test('G2 lookout doors', 'G2 lookout deck', { ...options, limit: 57 })
      test('G2 lookout deck', 'G2 lookout doors', { ...options, limit: 57 })
    }
    // Approach lounges from the corridor and exhibits from around a partition.
    // At staffed desks the visitor stop must still work outside the counter.
    for (const hz of [24, 60]) {
      for (const area of [
        'SH-02/202',
        'LIB-05/5102',
        'GAM-1000/1009',
        'FPGH-1000/1002.2',
        'LIB-03/3001',
        'SUB-3000/3100',
      ])
        test(area.split('/')[0], 'area/' + area, { hz, fast: hz === 24 })
    }
    // These wings reconnect on another floor. Stopping at the first
    // stair would leave the player on the right level in the wrong wing.
    for (const hz of [24, 60]) {
      test('SWH-100', 'area/SWH-100/9082', { hz, via: 'SWH-200' })
      test('area/SWH-100/9082', 'SWH-100', { hz, fast: true, via: 'SWH-200' })
      test('AQ north gallery', 'AQ-04', { hz, via: 'AQ-03' })
      test('TASC 2 west passage', 'TASC2-9000', { hz, via: 'TASC2-8000' })
    }
    // The same room has very different approaches from the car park
    // and the enclosed courtyard. The guide should keep both walks short.
    for (const hz of [24, 60]) {
      test('North Lot', 'SWH-100/9152', { hz, fast: true, door: [139.7, -137.8] })
      test('Saywell courtyard', 'SWH-100/9152', { hz, door: [144.37, -109.62] })
      test('Strand court', 'SWH-100/9152', { hz, fast: true, door: [75.52, -66.45] })
      test('Strand north walk', 'point/strand-hall-north', { hz, limit: 16 })
      test('Strand north walk', 'SH-01', { hz, door: [146.35, -51.86], limit: 18 })
      test('Strand south walk', 'point/strand-hall-south', { hz, fast: true, limit: 12 })
      test('Strand south walk', 'SH-02', { hz, door: [147.72, -12.19], limit: 14 })
      test('Strand south walk', 'area/SH-02/202', { hz, fast: true, door: [147.72, -12.19], limit: 16 })
      test('Above Saywell west', 'point/saywell-west', { hz, fast: true })
      test('Clinic stairhead', 'point/clinic', { hz, limit: 14 })
      test('point/clinic', 'Above Saywell west', { hz, fast: true, limit: 142 })
      test('Inside rain garden', 'SWH-100/9152', { hz })
      test('Inside rain garden', 'BLU-100/9920', { hz, fast: true })
    }
    for (const hz of [24, 60]) {
      // A pin just across the guard is only a metre away in plan.
      // Arrive after reaching the landing where the door can open.
      test('Below SECB rail', 'point/secb-east', { hz, limit: 24 })
      test('Classroom aisle', 'point/secb-east', { hz, fast: true, limit: 39 })
      test('West pavement', 'point/secb-west', { hz, limit: 18 })
      test('Classroom aisle', 'SECB-100/1010', { hz, door: [346.17, 142.27], limit: 70 })
      test('North stalls', 'SECB-100/1014', { hz, fast: true, door: [346.17, 142.27], limit: 35 })
      test('West pavement', 'SECB-100/1014', { hz, door: [306.51, 142.27], limit: 65 })
      test('Classroom steps', 'SECB-100/1011', { hz, fast: true, door: [306.51, 142.27], limit: 43 })
      test('South Sciences stairs', 'point/south-sciences-west', { hz, limit: 37 })
      test('South Sciences stairs', 'SSB-02/6176', { hz, limit: 90, door: [-115.05, 205.36] })
      test('South Sciences stairs', 'SSB-03/7121', { hz, fast: true, limit: 125, door: [-115.05, 205.36] })
      test('South Sciences road', 'SSB-02', { hz, limit: 54, door: [-58.7, 226.34] })
      test('ASB north bay', 'ASB-09/9700', { hz, door: [231.798, 75.64] })
      test('ASB east walk', 'ASB-09/9700', { hz, fast: true, door: [231.798, 86.69] })
      test('Science Road', 'point/tasc-1-east', { hz, limit: 13 })
      test('Science Road', 'TASC1-7000/7006', { hz, fast: true, door: [289.44, 195.44] })
      test('South sidewalk', 'point/tasc-2-south', { hz, fast: true, limit: 27 })
      test('South crossing', 'TASC2-6000', { hz, door: [63.18, 228.38] })
      // Ascend and descend the west core from the halls on both sides.
      test('South sidewalk', 'TASC2-7000/7520', { hz, limit: 98, door: [63.18, 228.38] })
      test('South sidewalk', 'TASC2-8000', { hz, fast: true, limit: 98, door: [63.18, 228.38] })
      test('TASC 2 east walk', 'point/tasc-2-east', { hz, limit: 8 })
      test('TASC 2 east walk', 'TASC2-7000/7540', { hz, fast: true, limit: 68, door: [145.11, 191.39] })
      test('TASC 2 north', 'TASC2-6000', { hz, limit: 120, door: [108.22, 177.44] })
    }
    // The two paths cross above the Halpern door. Exercise the upper
    // terrace, the lower approach and the full walk between the two.
    for (const hz of [24, 60]) {
      test('point/halpern', 'AQ-02/2111', { hz, door: [-72.232, -69.395] })
      test('Above Halpern door', 'RCB-09/9218', { hz, door: [-72.332, -82.149] })
      test('Above Halpern door', halpern.id, { hz })
      test('RCB garden', 'point/rcb-terrace', { hz })
      test(halpern.id, 'point/rcb-terrace', { hz, fast: true })
      test('point/rcb-terrace', halpern.id, { hz, fast: true })
      test('point/halpern', 'point/shrum-9000', { hz, fast: true })
      test('point/halpern', 'point/biology-9000', { hz })
      test('North Lot', 'point/saywell-north', { hz })
    }
    // From the Exchange, use the lobby and the two straight flights by the rain garden.
    starts.set('Exchange island', { x: 264.18, z: -38, yaw: 0 })
    const gardenFlight = (z) => (p) => Math.abs(p.x - 243.73) < 0.91 && Math.abs(p.z - z) < 0.4
    for (const hz of [24, 60]) {
      test('Exchange island', 'BLU-100/9660', {
        hz,
        via: 'BLU-200',
        checkpoint: gardenFlight(-95),
        limit: 118,
      })
      test('BLU-100/9655', 'BLU-300/11911', {
        hz,
        fast: true,
        checkpoint: gardenFlight(-109),
        limit: 126,
      })
      test('BLU-300/11911', 'BLU-100/9655', { hz, checkpoint: gardenFlight(-95), limit: 126 })
    }
    // Walk past three doors on the Blusson frontage with the same pin.
    // The entrance arrow should agree with each prompt as it appears.
    const blu = atlas.index.get('room/BLU-100/BLU/9920')
    for (const sign of [1, -1]) {
      guide.reset()
      game.go({ x: 235.45, z: sign > 0 ? -110.57 : -97.02, yaw: sign > 0 ? Math.PI : 0 })
      const seen = new Set()
      for (let i = 0; i < 137; i++) {
        now += 1000 / 24
        game.update(1 / 24, now / 1000, { x: 0, z: 1, rise: 0, fast: false })
        const step = guide.run(blu)
        if (p.hint?.type !== 'door') continue
        const door = p.hint.target
        if (step.target !== door) throw Error('Stale Blusson entrance at ' + p.z)
        seen.add(door)
      }
      if (seen.size !== 3) throw Error('Missed a Blusson entrance on foot')
    }
    // From the Lorne Davies street entrance the east car serves the
    // gyms directly, but reaching the weights room requires changing cars.
    test('LDC-03', 'area/LDC-01/104', { rides: ['LDC-01'] })
    test('LDC-03', 'LDC-04/403', { rides: ['LDC-04'] })
    test('LDC-03', 'area/LDC-0/80', { rides: ['LDC-01', 'LDC-0'] })
    test('area/LDC-0/80', 'LDC-03', { rides: ['LDC-00', 'LDC-03'] })
    // At the HUD cadence, a sprint can pass a turn between updates.
    for (const [from, to, hz] of [
      ['area/LDC-00/088', 'LDC-00', 10],
      ['area/LDC-00/088', 'area/LDC-00/091', 22],
      ['SWH-200/10075', 'SWH-200', 24],
      ['AQ-02/2111', 'AQ-02', 22],
      ['AQ-03/C9058', 'area/AQ-03/323.3', 22],
      ['building/WMC', 'WMC-02/2503', 30],
      ['area/AQ-02/2009.2', 'AQ-02/2104', 22],
      ['ASB-08/8800', 'ASB-08', 24],
      ['DIS1-2000/2510', 'DIS1-2000', 24],
      ['area/LIB-03/3050', 'LIB-03', 50],
      ['building/AQ', 'AQ-04/4115', 50],
      ['building/AQ', 'AQ-02/2111', 24],
      ['building/AQ', 'AQ-02/2113', 24],
      ['LIB-05/5041', 'LIB-05/5079', 30],
    ])
      test(from, to, { hz, fast: true })
    return results
  })
  for (const r of results) {
    console.log(
      r.from + ' to ' + r.to,
      r.levels.join(' → '),
      r.status,
      r.distance + ' m',
      r.where ? JSON.stringify(r.where) : '',
    )
    if (r.error) process.exitCode = 1
  }
} finally {
  await browser.close()
}
