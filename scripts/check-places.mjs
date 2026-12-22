import assert from 'node:assert/strict'
import { launch, site } from './browser.mjs'

const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 1320, height: 820 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(site)
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  await page.locator('[data-act=start]').click()
  await page.waitForFunction(() => window.qa.game.p.ready)
  const result = await page.evaluate(async () => {
    const { game, atlas, space } = window.qa
    window.qa.manual = true
    const { cartography } = await import('/src/cartography.js')
    const { stops } = await import('/src/transit.js')
    const { busBays, exchangeShelters } = await import('/src/bus-bays.js')
    const { outdoorInteraction } = await import('/src/explore.js')
    const data = await (await fetch('/campus.json')).json()
    const chart = cartography(data, atlas, [])
    const failures = []
    function check(kind, name, actual, expected) {
      if (actual !== expected) failures.push({ kind, name, actual, expected })
    }
    // The two disconnected road ends used to curl into separate kerbs
    // under the Applied Sciences walkway. Test the map and baked asphalt.
    const paths = new Set(data.paths.map((line) => JSON.stringify(line)))
    check('paths', 'distinct map lines', paths.size, data.paths.length)
    const crossing = data.paths.find(
      ([, , path, name]) => name === 'Science Road' && path[0][0] < 202.6 && path.at(-1)[0] > 202.6,
    )
    check('road', 'Science Road width', crossing?.[1], 4.5)
    // land.js draws asphalt where the green channel exceeds 0.5.
    const streets = await createImageBitmap(await (await fetch('/streets.webp')).blob())
    for (const [name, x, z, w, d] of [
      ['Science Road', 200, 172.5, 5, 4],
      ['Exchange north crossing', 264, -44, 26, 3],
      ['Exchange south crossings', 270, -13, 22, 12],
    ]) {
      const tile = new OffscreenCanvas(w * 2, d * 2).getContext('2d')
      tile.drawImage(streets, -(x + 1500) * 2, -(z + 640) * 2)
      const rgba = tile.getImageData(0, 0, w * 2, d * 2).data
      check('asphalt', name, rgba.every((v, i) => i % 4 !== 1 || v >= 128), true)
    }
    streets.close()
    // Check the built scene too. Tall UniverCity towers used to disappear
    // when a terrace was more than 23 metres above the base of the building.
    const roofs = await (await fetch('/roofs.json')).json()
    const corners = new Set()
    const vertex = (x, y, z) => [x, y, z].map((n) => Math.round(n * 100)).join(',')
    window.qa.scene.traverse(({ geometry }) => {
      if (!geometry?.attributes.moduleInfo) return
      const { position } = geometry.attributes
      for (let i = 0; i < position.count; i++)
        corners.add(vertex(position.getX(i), position.getY(i), position.getZ(i)))
    })
    let terraces = 0
    for (const [id, , type] of data.b) {
      if (type !== 'apartments') continue
      for (const [y, ring, start] of roofs[id]?.[1] ?? []) {
        // Only the stepped towers carry a separate starting elevation.
        if (start === undefined) continue
        const complete = ring.every(([x, z]) => corners.has(vertex(x, y, z)))
        check('tower', [id, y], complete && y > start, true)
        terraces++
      }
    }
    for (const { title, room, id } of atlas.rooms) {
      for (const query of [title, room.b + ' ' + room.id])
        check('room', query, atlas.search(query)[0]?.id, id)
    }
    check(
      'room',
      'theatre name on directions',
      atlas.search('RCB 7200')[0]?.title,
      'Images Theatre (RCB 7200)',
    )
    const aliases = [
      ['East Lot', 'point/east-lot'],
      ['East Parking Lot', 'point/east-lot'],
      ['East Lot permit parking', 'point/east-permit'],
      ['CML', 'point/mall'],
      ['East walk', 'point/east'],
      ['Science Courtyard', 'point/scope'],
      ['University High Street', 'point/corner'],
      ['Cornerstone Mews', 'point/univercity'],
      ['bus loop', 'point/transit'],
      ['SFU Transit Exchange', 'point/transit'],
      ['west bus loop', 'point/west-transit'],
      ['145', 'point/bay-1'],
      ['R5', 'point/bay-2'],
      ['N35', 'point/bay-2'],
      ['143', 'point/bay-3'],
      ['144', 'point/bay-4'],
      ['SFU Transportation Centre Bay 1', 'point/west-outbound'],
      ['TC Bay 2', 'point/west-transit'],
      ...busBays.map(({ stop, key }) => [stop, 'point/' + key]),
      ['residence', 'point/residence'],
      ['residences', 'point/residence'],
      ['The SUB', 'building/SUB'],
      ['Covered bridge to AQ', 'area/SUB-4000/bridge'],
      ['SUB AQ covered bridge', 'area/SUB-4000/bridge'],
      ['Bennett Library', 'building/LIB'],
      ['West Mall Complex', 'building/WMC'],
      ['WMX', 'building/WMC'],
      ['WMX 2830', 'room/WMC-02/WMC/2830'],
      ['Computer lab', 'room/EDB-02/EDB/8504'],
      ['LDC base floor', 'floor/LDC-0'],
      ['Ground Floor LDC', 'floor/LDC-00'],
      ['LDC 1st floor', 'floor/LDC-01'],
      ['GYM 2nd floor', 'floor/LDC-02'],
      ['Lorne Davies Complex third floor', 'floor/LDC-03'],
      ['4th floor LDC', 'floor/LDC-04'],
      ['LIB 7th floor', 'floor/LIB-07'],
      ['WMC fifth floor', 'floor/WMC-05'],
      ['AQ 3rd floor', 'floor/AQ-03'],
      ['RCB basement', 'floor/RCB-06'],
      ['Images Theatre', 'room/RCB-07/RCB/7200'],
      ['Images Theater', 'room/RCB-07/RCB/7200'],
      ['IMAGTH', 'room/RCB-07/RCB/7200'],
      ['LDC 3', 'floor/LDC-03'],
      ['LDC 300', 'floor/LDC-03'],
      ['Lorne Davies Complex 300', 'floor/LDC-03'],
      ['LDC 4', 'floor/LDC-04'],
      ['LDC 403', 'room/LDC-04/LDC/403'],
      ['Fitness Centre', 'area/LDC-00/088'],
      ['LDC 088', 'area/LDC-00/088'],
      ['LDC 8', 'area/LDC-0/8'],
      ['High Performance Center', 'area/LDC-0/8'],
      ['Great Hall', 'room/FPGH-1000/FPGH/1002'],
      ['Ceremonial Hall', 'room/FPGH-1000/FPGH/1002'],
      ['Gathering Hall', 'room/FPGH-1000/FPGH/1002'],
      ['FPGH 1002', 'room/FPGH-1000/FPGH/1002'],
      ['SSCB', 'building/SCB'],
      ['SSCC', 'building/SCC'],
      ['SSCK', 'building/SCK'],
      ['SSCP', 'building/SCP'],
      ['Sayw', 'building/SWH'],
      ['Saywell', 'building/SWH'],
      ['Blusson', 'building/BLU'],
      ['Education', 'building/EDB'],
      ['Strand', 'building/SH'],
      ['SH 202', 'area/SH-02/202'],
      ['Strand Hall lounge', 'area/SH-02/202'],
      ['Strand Hall north', 'point/strand-hall-north'],
      ['Strand Hall south', 'point/strand-hall-south'],
      ['Strand Hall 1000 entrance', 'point/strand-hall-north'],
      ['Strand Hall 2000 entrance', 'point/strand-hall-south'],
      ['Transportation', 'building/TC'],
      ['MBC 2000', 'floor/MBC-02'],
      ['MBC 2000 entrance', 'point/mbc-2000'],
      ['Bookstore', 'area/MBC-02/2100'],
      ['Textbooks', 'area/MBC-01/1010'],
      ['SWH west', 'point/saywell-west'],
      ['SWH 9000 entrance', 'point/saywell-west'],
      ['South Sciences west', 'point/south-sciences-west'],
      ['South Sciences 6000 entrance', 'point/south-sciences-west'],
      ['TASC 1 east', 'point/tasc-1-east'],
      ['TASC 2 south', 'point/tasc-2-south'],
      ['TASC 2 east', 'point/tasc-2-east'],
      ['TASC2 east entrance', 'point/tasc-2-east'],
      ['TASC 2 7000 entrance', 'point/tasc-2-east'],
      ['TASC 1 7000 entrance', 'point/tasc-1-east'],
      ['TASC 2 6000 entrance', 'point/tasc-2-south'],
      ['SWH 9044', 'point/clinic'],
      ['Clinical Psychology Centre', 'point/clinic'],
      ['SWH north', 'point/saywell-north'],
      ['Saywell Hall north entrance', 'point/saywell-north'],
      ['Shrum 9000', 'point/shrum-9000'],
      ['AQ 2000', 'floor/AQ-02'],
      ['RCB 9000', 'floor/RCB-09'],
      ['AQ 2000 entrance', 'point/aq-halpern'],
      ['ASB northeast', 'point/asb-northeast'],
      ['ASB 9000 entrance', 'point/asb-northeast'],
      ['AQ Halpern', 'point/aq-halpern'],
      ['Halpern to AQ', 'point/aq-halpern'],
      ['RCB 9000 entrance', 'point/rcb-terrace'],
      ['SECB west entrance', 'point/secb-west'],
      ['SECB east entrance', 'point/secb-east'],
      ['SECB Science Road', 'point/secb-west'],
      ['SECB East Lot', 'point/secb-east'],
      ['South East Classroom Block east', 'point/secb-east'],
      ['RCB terrace', 'point/rcb-terrace'],
      ['Shrum Science Centre / 9000', 'point/shrum-9000'],
      ['SSC 9000', 'point/shrum-9000'],
      ['Biology / 9000', 'point/biology-9000'],
      ['Shrum Biology 9000', 'point/biology-9000'],
      ['SSCB 9200', 'room/AQ-03/SCB/B9200'],
      ['AQ room 3182', 'room/AQ-03/ETA/3182'],
      ['Room 3182', 'room/AQ-03/ETA/3182'],
      ['DIS2', 'point/discovery-2'],
      ['WTB', 'point/water-building'],
      ['AAB', 'point/alcan'],
      ['MCH', 'point/mctaggart'],
      ['BRH', 'point/barbara-rae'],
      ['PJH', 'point/jewett'],
      ['SBH', 'point/shadbolt'],
      ['HAM', 'point/hamilton'],
      ['Chilcoten', 'point/chilcotin'],
      ['Cornerstone Building', 'point/corner'],
      ['AW', 'room/AQ-04/AQ/4145'],
      ['9050 Highland Court', 'point/centreblock-homes'],
      ['9393 Tower Road', 'point/centreblock'],
      ['9393 Tower Rd.', 'point/centreblock'],
      ['8994 Highland Ct', 'point/symposia'],
      ['9050 Highland Crt', 'point/centreblock-homes'],
      ['Cres Ct', 'point/crescent-court'],
      ['West Mall Ctr', 'building/WMC'],
      ['Halpern Center', 'building/HAL'],
      ['Residence Housing', 'point/housing'],
      ['Novo II West', 'point/novo-west'],
      ['Novo II East', 'point/novo-east'],
      ['Novo 1 South', 'point/novo-i-south'],
      ['9288 Univ Cres.', 'point/novo-i-north'],
      ['8725 University Crescent', 'point/crescent-court'],
      ['8761 University Crescent', 'point/crescent-court'],
      ['9288 University Crescent', 'point/novo-i-north'],
      ['Symposia', 'point/symposia'],
      ['GH', 'point/greenhouses'],
      ['9229 University Crescent', 'point/serenity'],
      ['9299 University Crescent', 'point/serenity'],
      ['9278 Slope Mews', 'point/fraser-9278'],
      ['Richard Bolton Park', 'point/bolton'],
      ['basketball court', 'point/bolton-court'],
      ['University Highlands Basketball Court', 'point/school-court'],
      ['school gravel field', 'point/school-field'],
      ['roller hockey', 'point/hockey'],
      ['tennis', 'point/tennis'],
      ['softball', 'point/beedie'],
      ['Field 2', 'point/field-2'],
      ['Field 3', 'point/beedie'],
      ['Field 4', 'point/field-4'],
      ['A&W', 'point/centreblock'],
      ['A and W', 'point/centreblock'],
      ['undefined', undefined],
    ]
    for (const [query, id] of aliases) check('alias', query, atlas.search(query)[0]?.id, id)
    check(
      'alias',
      'residences',
      atlas.search('residences').some((a) => a.key === 'commons'),
      true,
    )
    const anchors = [
      [3, -2, 'building/AQ'],
      [-277, -3, 'building/TC'],
      [-174, 1, 'point/mall'],
      [-726, 2, 'point/housing'],
      [-396, 130, 'point/stadium'],
      [285, -39, 'point/transit'],
      ...busBays.map(({ approach, key }) => [...approach, 'point/' + key, 3.25]),
      [458, 45, 'point/univercity'],
      [426, 424, 'point/discovery-park'],
      [560, -156.3, 'point/bolton', 1.68],
      [576, -157.2, 'point/bolton-court'],
      [580, -115, 'point/school-court'],
      [662, -118, 'point/school-field'],
      [761, 96, 'point/hockey'],
      [-418.6, 220, 'point/tennis'],
      [-464, 230, 'point/tennis'],
      [-683, 172, 'point/beedie'],
      [-565, 194, 'point/field-2'],
      [-837, 162, 'point/field-4'],
      [174, 26, 'building/FPGH'],
      [-109, -0.55, 'point/square', 2.4],
      [-449, -31, 'building/WMC'],
      [-205, -35, 'building/LIB'],
      [-105, 72, 'building/SUB'],
      [149, -127, 'building/SWH'],
      [239, -125, 'building/BLU'],
      [-3.384, -8.696, 'point/avocado'],
      [35.19, -8.95, 'point/memorial'],
    ]
    let picks = 0
    const hit = (x, z, scale) => chart.hit({ x, z, w: 800, h: 600, scale }, 400, 300)
    for (const scale of [1.05, 1.68, 3.25, 8]) {
      for (const [x, z, id, min = 0] of anchors) {
        if (scale < min) continue
        check('map', [x, z, scale], hit(x, z, scale)?.id, id)
        picks++
      }
    }
    // These are single-level playing surfaces, including the sloped
    // school site. Measure the field itself, not its bounding rectangle.
    for (const [id, sport, , rings] of data.sport) {
      if (!['tennis', 'softball', 'basketball', 'roller_hockey', 'soccer', 'athletics'].includes(sport))
        continue
      if (!rings) throw new Error('No playing surface for ' + id)
      const heights = rings[0].map(([x, z]) => space.floorAt(x, z))
      check('field grade', id, Math.max(...heights) - Math.min(...heights) < 0.02, true)
    }
    // The school field has two pairs of goals facing across its width.
    for (const [x, z, sign] of [
      [611.21, -131.54, -1],
      [622.68, -83.60, 1],
      [655.36, -142.11, -1],
      [666.84, -94.16, 1],
    ]) {
      const y = space.floorAt(x, z)
      check('goal clearance', x, space.solid(x, y, z, space.outdoorRadius), false)
      check('goal net', x, space.solid(x + sign * 0.28, y, z + sign * 1.16, 0.15), true)
    }
    // The path bends between two rails before the crossing. The road
    // below it and the portico beyond must both remain reachable.
    for (const [x, z] of [
      [264.7, -56.91],
      [261.9, -48.28],
      [265, -63.36],
    ]) {
      check('Exchange rail', [x, z], space.solid(x, space.floorAt(x, z), z, 0.12), true)
    }
    for (const [x, z, y] of [
      [260.95, -49.36, 4.11],
      [265.16, -56.48, 4.08],
      [286.44, -66.66, 3.59],
      [259.86, -57.59, 3.6],
      [281.21, -72.62, 3.22],
    ]) {
      const floor = space.floorAt(x, z)
      check('Exchange walk', [x, z], space.solid(x, floor, z, space.outdoorRadius), false)
      check('Exchange grade', [x, z], Math.abs(floor - y) < 0.1, true)
    }
    // The Blusson roof corners are over open pavement. Its two piers
    // sit farther in, leaving the crossing and east sidewalk clear.
    for (const [x, z] of [[259.88, -69.17], [274.89, -69.22]]) {
      const y = space.floorAt(x, z)
      const roof = space.overheadHeight(x, y, z, 0.05)
      check('portico clearance', x, space.solid(x, y, z, space.outdoorRadius), false)
      check('glazed roof', x, roof > 10 && roof < 11.5, true)
    }
    // The west canopy spans the garden walk. Only the four round columns
    // between the doors reach the ground. The outer corners stay clear.
    for (const z of [-112.7, -106.06, -99.5, -92.98]) {
      const x = 230.88
      check('garden column', z, space.solid(x, space.floorAt(x, z), z, 0.06), true)
    }
    // The southern walk starts along the curb of the reflecting pool.
    const rim = space.floorAt(226, -97.02)
    check('pool curb', 226, space.solid(226, rim, -97.02, space.outdoorRadius), true)
    check('beside pool', 226, space.solid(226, rim, -97.02, 0.15), false)
    for (const z of [-110.57, -103.26, -97.02]) {
      for (let x = z > -98 ? 226.1 : 226; x <= 236.01; x += 0.1) {
        const y = space.floorAt(x, z)
        check('Blusson garden approach', [x, z], space.solid(x, y, z, space.outdoorRadius), false)
        const ceiling = space.overheadHeight(x, y, z, 0.03)
        if (x >= 227.5) check('garden skylight', [x, z], ceiling > 9.5 && ceiling < 11.3, true)
      }
    }
    const custom = new Set([
      '737379800',
      '1039764755',
      '1575167805',
      '737404600',
      '738689798',
      ...exchangeShelters,
    ])
    for (const [id, , type, , [ring]] of data.b) {
      if (type !== 'roof' || custom.has(id)) continue
      for (const [x, z] of ring) {
        check('shelter post', id + ' ' + x, space.solid(x, space.floorAt(x, z), z, 0.12), true)
      }
    }
    const first = hit(28, 12, 8),
      second = hit(35, 15, 8)
    check('map', 'courtyard', first.title, 'Dropped pin')
    check('map', 'replace pin', first.id !== second.id, true)
    const { p } = game
    // Climbing straight up changes the view without changing x, z or yaw.
    const mini = document.getElementById('radar')
    for (const [mode, y] of [
      ['third', 0],
      ['fly', 18],
      ['fly', 110],
      ['fly', 18],
      ['third', 0],
    ]) {
      const pose = { ...p, mode, y }
      chart.radar(pose, null)
      const cached = mini.toDataURL()
      chart.radar(pose, null, true)
      check('minimap zoom', [mode, y], cached === mini.toDataURL(), true)
    }
    const expectedAreas = Object.values(atlas.indoors).reduce(
      (count, plan) => count + plan.areas.length,
      0,
    )
    check('areas', 'all polygons indexed', atlas.features.length, expectedAreas)
    for (const item of [...atlas.rooms, ...atlas.features]) {
      const { id, level, room, area } = item
      const [x, z] = (room || area).mid
      const pick = chart.hit({ level, x, z, w: 800, h: 600, scale: 18 }, 400, 300)
      check('indoor map', id, pick?.id, id)
      if (!area) continue
      check('area search', id, atlas.search(item.title).includes(item), true)
      game.go(item)
      check('area floor', id, p.level, level)
      check('area arrival', id, Math.hypot(p.x - item.x, p.z - item.z) < 1.6, true)
    }
    for (const scene of atlas.places) {
      if (scene.exterior) {
        check('exterior search', scene.title, atlas.search(scene.title)[0]?.id, scene.id)
        check('exterior marker', scene.title, hit(scene.x, scene.z, 3)?.id, scene.id)
        if (scene.address)
          check('address search', scene.address, atlas.search(scene.address)[0]?.id, scene.id)
        const footprints = scene.outlines.length
          ? scene.outlines.map((id) => data.b.find((b) => b[0] === id))
          : [data.b.find((b) => b[1] === scene.title)]
        picks++
        for (const footprint of footprints) {
          if (!footprint) throw new Error('Missing building outline for ' + scene.title)
          const ring = footprint[4][0]
          const picked = ring.some(([x, z], i) => {
            const [u, v] = ring[(i + 1) % ring.length]
            const a = (x + u) / 2,
              b = (z + v) / 2
            return [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ].some(
              ([dx, dz]) =>
                space.inPolygon(a + dx, b + dz, footprint[4]) && hit(a + dx, b + dz, 4)?.id === scene.id,
            )
          })
          check('exterior footprint', scene.title + ' ' + footprint[0], picked, true)
          picks++
        }
      }
      game.go(scene)
      check('landing', scene.title, Math.hypot(p.x - scene.x, p.z - scene.z) < 0.2, true)
      game.update(1 / 60, 0, { x: 0, z: 0, rise: 0, fast: false })
      check('third-person arrival', scene.title, p.mode === 'third' && game.model.root.visible, true)
      if (scene.entrance) {
        const site = {
          'strand-hall-north': 'Strand Hall',
          'strand-hall-south': 'Strand Hall',
          'saywell-north': 'Saywell Hall',
          'saywell-west': 'Saywell Hall',
          'south-sciences-west': 'South Sciences Building',
          'tasc-1-east': 'Technology and Science Complex 1',
          'tasc-2-south': 'Technology and Science Complex 2',
          'tasc-2-east': 'Technology and Science Complex 2',
          'shrum-9000': 'Shrum Science Centre',
          'biology-9000': 'Shrum Science Centre',
          'aq-halpern': 'Academic Quadrangle',
          'rcb-terrace': 'Robert C. Brown Hall',
          'asb-northeast': 'Applied Sciences Building',
          'secb-west': 'South East Classroom Block',
          'secb-east': 'South East Classroom Block',
          'mbc-2000': 'Maggie Benston Centre',
        }[scene.key]
        check('door location', scene.title, game.place()[0], site)
        if (scene.key === 'asb-northeast')
          check('ASB entrance card', scene.title, scene.subtitle, 'Northeast doors · Applied Sciences Building')
        const door = p.hint?.type === 'door' ? p.hint.target : null
        check('door prompt', scene.key, door?.guideName, scene.aliases)
        check('door height', scene.key, Math.abs(p.y - scene.y) < 0.18, true)
        check('door marker', scene.title, hit(scene.x, scene.z, 3)?.id, scene.id)
        // The first-person arrival needs to show the sign above the doorway.
        const { camera } = window.qa
        if (!door) continue
        const { x, y, z, yaw } = door
        game.toggleView()
        game.go(scene)
        game.update(1 / 60, 0, { x: 0, z: 0, rise: 0, fast: false })
        camera.updateMatrixWorld()
        const top = camera.position.clone()
        top.set(x - 1.3 * Math.sin(yaw), y + 2.85, z - 1.3 * Math.cos(yaw)).project(camera)
        check('entrance sign', scene.title, Math.abs(top.y) < 0.95 && top.z < 1, true)
        game.toggleView()
      } else check('place', scene.title, game.place()[0], scene.title)
      check('collision', scene.title, space.solid(p.x, p.y, p.z, 0.264), false)
    }
    // Both entrances have a sign on the glazed panel above the door.
    const strand = window.qa.entrances.filter((d) => d.level.startsWith('SH-'))
    check('entrances', 'Strand Hall', strand.length, 2)
    for (const door of strand) {
      const { x, y, z, yaw } = door
      const level = z < -35 ? 'SH-01' : 'SH-02'
      check('Strand entrance floor', z, door.level, level)
      game.go({ x: x + 2 * Math.sin(yaw), z: z + 2 * Math.cos(yaw), yaw })
      window.qa.ui.mark(atlas.index.get('floor/' + level))
      const flag = window.qa.scene.getObjectByName('Walking destination')
      check(
        'door pin',
        z,
        flag?.parent.visible &&
          flag.visible &&
          Math.hypot(flag.position.x - x, flag.position.z - z) < 0.5,
        true,
      )
      check('visible sign', z, flag.position.y + flag.scale.y < y + 1.95, true)
      window.qa.ui.mark(null)
    }
    for (const door of window.qa.entrances.filter((d) => d.level === 'AQ-03')) {
      const expected = door.title.includes('9000') ? 'Shrum Science Centre' : 'Academic Quadrangle'
      const { x, y, z, yaw } = door
      game.go({ x, y, z, yaw })
      game.update(1 / 60, 0, { x: 0, z: 0, rise: 0, fast: false })
      check('entrance', door.title, game.place()[0], expected)
      game.act()
      check('lobby', door.title, game.place()[0], expected)
      game.exit()
    }
    for (const number of ['9000', '9001', '9002', '9058']) {
      const room = atlas.search('SSCC ' + number)[0]
      game.go(room)
      check('Chemistry visit', number, p.level, 'AQ-03')
      check('Chemistry return door', number, p.door?.guideName, 'Shrum 9000')
      game.exit()
      check('Chemistry exit', number, game.place()[0], 'Shrum Science Centre')
    }
    check('map', 'shared floor', atlas.index.get('floor/AQ-03').title, '3000 · SSC 9000')
    for (const [x, z, area] of [
      [347.4, 64, 'Visitors'],
      [515, 85, 'Visitors'],
      [310.4, 105.2, 'Permits'],
      [399, 151, 'Permits'],
      [502, 190, 'Permits'],
    ]) check('lot', [x, z], atlas.place(x, z, space.terrain(x, z))[0], 'East Lot · ' + area)
    check('map', 'Visitor area label', hit(370.4, 64, 3)?.id, 'point/east-lot')
    check('map', 'Permit area label', hit(371.1, 105.6, 3)?.id, 'point/east-permit')
    check('map', 'Drop a pin by Tower Road', hit(516, 190, 5)?.x, 516)
    const visitor = atlas.search('Visitor Parkade')[0]
    check('search', 'Visitor Parkade', visitor?.id, 'point/parkade')
    check('map', 'Visitor Parkade', hit(-519, 7.8, 3)?.id, visitor?.id)
    check('place', 'Visitor bridge', atlas.place(-477.76, -19.29, -9.35)[1], 'North walk')
    const garage = atlas.search('Central Parkade')[0]
    check('search', 'Central Parkade', garage?.id, 'point/central-parkade')
    check('map', 'Central Parkade', hit(-263, 1.5, 3)?.id, garage?.id)
    check('place', 'Saywell upper path', atlas.place(104.76, -66.12, 3.215)[1], 'AQ walkway')
    check('place', 'Saywell lower path', atlas.place(104.76, -66.12, -2.3)[1], 'Under the AQ walkway')
    check('place', 'Strand court', atlas.place(91, -65.49, -2.851)[0], 'Strand Hall court')
    check('place', 'Clinic steps', atlas.place(188.35, -63.48, 3.124)[1], 'Clinic stairs')
    check('place', 'lower road', atlas.place(-299.46, 0, -13.4)[0], 'Gaglardi Way')
    check('place', 'Math West landing', atlas.place(-263, 1.5, space.floorAt(-263, 1.5))[0], 'West Mall Centre')
    check('place', 'south gallery', atlas.place(-126.6, 15, -2.688)[0], 'Freedom Square')
    check('place', 'lower court', atlas.place(-126.6, 15, -6)[1], 'Lower court')
    check('place', 'west stops', atlas.place(-280, -49.6)[0], 'Transportation Centre Bay 1')
    check(
      'bus',
      'outbound bay',
      outdoorInteraction({ x: -279, y: space.floorAt(-279, -49.6), z: -49.6 })?.type === 'bus',
      false,
    )
    // Both buses stand level. Check both tyre tracks over the full
    // wheelbase so a sloping island cannot lift one side off the road.
    for (const [x, z, wheelbase] of [[267, -26.74, 5], [277.55, -31.55, 8]]) {
      const road = space.terrain(x, z)
      for (const side of [-1, 1]) {
        for (let i = -wheelbase; i <= wheelbase; i++) {
          const y = space.floorAt(x + side * 1.18, z + i)
          check('bus lane', [x, side, i], Math.abs(y - road) < 0.025, true)
        }
      }
    }
    for (const bay of busBays) {
      game.go(atlas.scenes.find((s) => s.key === bay.key))
      game.update(1 / 60, 0, { x: 0, z: 0, fast: false, rise: 0 })
      check('arrival at bay', bay.key, p.hint?.target?.key, bay.link ? bay.key : undefined)
      if (bay.link !== 'west') continue
      // Duplicate roof posts and a bench used to block the far approach.
      const [x, z] = bay.pole
      for (const side of [-1, 1]) {
        for (let i = 6; i <= 28; i++) {
          const at = z + (i / 5) * side
          check('platform', [bay.key, at], !!space.solid(x, space.floorAt(x, at), at, 0.28), false)
        }
      }
    }
    for (const stop of stops) {
      let boarded = false
      for (let i = 0; i < 16 && !boarded; i++) {
        game.go({
          x: stop.x + Math.cos((i * Math.PI) / 8) * 1.2,
          z: stop.z + Math.sin((i * Math.PI) / 8) * 1.2,
        })
        game.update(1 / 60, 0, { x: 0, z: 0, fast: false, rise: 0 })
        if (p.hint?.target !== stop) continue
        game.act()
        check('bus', stop.x, p.current?.key, stop.link === 'west' ? 'west-transit' : 'transit')
        boarded = true
      }
      check('boarding', stop.x, boarded, true)
    }
    game.go(atlas.scenes[0])
    return {
      rooms: atlas.rooms.length,
      areas: atlas.features.length,
      places: atlas.places.length,
      exteriors: atlas.exteriors.length,
      terraces,
      aliases: aliases.length,
      picks,
      stops: stops.length,
      failures,
    }
  })
  console.log(result)
  assert.deepEqual(result.failures, [])
  assert.equal(result.stops, 5)
  // Cornerstone has a manually modelled podium. The other stepped
  // apartments have 41 upper levels with their own starting elevation.
  assert.ok(result.terraces >= 41)
  // At short landscape sizes the first close button may be hidden by CSS.
  await page.setViewportSize({ width: 720, height: 420 })
  await page.keyboard.press('m')
  const search = page.locator('#finder')
  await search.waitFor()
  assert.ok(await search.evaluate((input) => document.activeElement === input))
  for (const key of ['Shift+Tab', 'Tab']) {
    await page.keyboard.press(key)
    assert.ok(await page.evaluate(() => document.activeElement.closest('#panel') !== null))
  }
  await page.keyboard.press('Escape')
  assert.ok(await page.evaluate(() => document.activeElement === document.querySelector('#world')))
  await page.setViewportSize({ width: 1320, height: 820 })
  await page.keyboard.press('m')
  await search.waitFor()
  for (const clear of ['button', 'delete', 'escape']) {
    await search.fill('AQ 3182')
    await page.locator('#map-go').waitFor()
    if (clear === 'button') await page.locator('#clear-finder').click()
    if (clear === 'delete') await search.fill('')
    if (clear === 'escape') await search.press('Escape')
    await page.locator('.selected-place').waitFor({ state: 'hidden', timeout: 3000 })
    await search.press('Enter')
    assert.equal(await search.isVisible(), true)
    assert.equal(await page.evaluate(() => window.qa.game.p.level), null)
  }
  await search.fill('Saywell')
  const first = page.locator('[data-pick="0"]')
  const second = page.locator('[data-pick="1"]')
  assert.equal(await first.locator('.pick-action').innerText(), 'Floors')
  assert.equal(await first.getAttribute('title'), 'Show floors in Saywell Hall')
  await search.fill('AQ 3')
  assert.match(await first.getAttribute('aria-label'), /^Travel to /)
  assert.match(await second.getAttribute('aria-label'), /^Preview /)
  await second.click()
  assert.match(await first.getAttribute('aria-label'), /^Preview /)
  assert.match(await second.getAttribute('aria-label'), /^Travel to /)
  assert.equal(await second.locator('.pick-action').innerText(), 'Go')
  assert.equal(await page.evaluate(() => window.qa.game.p.level), null)
  await page.locator('#clear-finder').click()
  // A failed search should undo the last preview, even if it switched buildings.
  const floors = page.locator('#floor-choice')
  await search.fill('AQ 3182')
  await floors.selectOption('AQ-04')
  assert.equal(await search.inputValue(), '')
  await search.fill('LIB 2114')
  assert.equal(await floors.inputValue(), 'LIB-02')
  await search.pressSequentially('xxxxx')
  assert.equal(await floors.inputValue(), 'AQ-04')
  assert.equal(await page.locator('#map-go').count(), 0)
  await search.fill('Bennett Library')
  await page.locator('#here').click()
  assert.equal(await search.inputValue(), '')
  assert.equal(await floors.isVisible(), false)
  assert.equal(await page.locator('#clear-finder').isVisible(), false)
  await search.fill('WMC 2830')
  await page.locator('#clear-finder').click()
  assert.equal(await page.locator('.map-name').innerText(), 'Burnaby campus')
  await search.fill('SSCB 9200')
  assert.match(await page.locator('#map-list .map-row').first().innerText(), /Shrum 9000/)
  await search.press('Escape')
  await page.keyboard.press('Escape')
  await page.evaluate(() => window.qa.game.go(window.qa.atlas.search('AQ 3182')[0]))
  await page.keyboard.press('j')
  const picker = page.locator('.seat-picker canvas')
  await picker.waitFor({ timeout: 5000 })
  assert.ok(await picker.evaluate((canvas) => document.activeElement === canvas))
  await page.keyboard.press('Shift+Tab')
  assert.ok(await page.evaluate(() => document.activeElement.matches('#panel .dismiss')))
  await page.keyboard.press('Tab')
  assert.ok(await picker.evaluate((canvas) => document.activeElement === canvas))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
