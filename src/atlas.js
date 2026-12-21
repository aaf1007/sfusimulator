import { workshopCourses } from './math-workshops.js'
import { PI } from './kit.js'
import { shrumConcourse } from './passages.js'
import { entrances } from './mall.js'
import { busBays } from './bus-bays.js'
import {
  balconyAt,
  theatreGallery,
  balconyLevel,
  onSquareGallery,
  stadiumRoof,
  inSouthCorridor,
} from './underpasses.js'
import { park as parkCourt, school as schoolCourt } from './bolton.js'
import { transportLift } from './transport-lift.js'
import { exteriors } from './landmarks.js'
import { roomName } from './inside.js'
import { inPolygon } from './space.js'
import parking from './east-lot.json' with { type: 'json' }

// The park bends around the water tower and the school playing field.
// prettier-ignore
const boltonPark = [[
  [690.57, -156.31], [583.83, -130.06], [551.69, -122.97], [552.02, -154.87],
  [538.74, -154.69], [538.42, -171.24], [629.42, -173.57], [631.36, -213.5],
  [637.05, -218.96], [637.56, -253.22], [691.14, -248.88],
]]

// Local entry points. Yaw zero faces the north side of the quadrangle.
export const scenes = [
  ['pond', 'Reflecting Pond', 'Academic Quadrangle', -20.8, 11, 0.734, 'AQ Koi pond pond bridge'],
  [
    'mall',
    'Convocation Mall',
    'Central campus',
    -144.34,
    1.132,
    1.45,
    'CML Convocation graduation mall plaza',
  ],
  ['quad', 'Academic Quadrangle', 'Upper gallery', -54, 4, -PI / 2, 'AQ courtyard'],
  ['gardens', 'AQ Gardens', 'West garden', -20.8, -10.5, 0.72, 'Academic Quadrangle garden'],
  ['grove', 'Quadrangle Garden', 'Northeast grove', 29.47, -14.37, 0.051, 'AQ courtyard square garden'],
  [
    'knoll',
    'The Knoll',
    'AQ Gardens',
    14.456,
    21.567,
    1.996,
    'Grassy knoll mound pyramid earth terrace summit',
  ],
  [
    'avocado',
    'Oval Reflections',
    'AQ Gardens',
    -3.384,
    -8.696,
    0.114,
    'The Avocado Carlos Basanta sculpture',
  ],
  [
    'pyramid',
    'Blue Pyramid',
    'AQ Gardens',
    29.87,
    -20.27,
    0.089,
    'Bridge Beardslee Energy Alignment Sculpture Golden Section',
  ],
  [
    'memorial',
    'Terry Fox Statue',
    'AQ Gardens',
    35.19,
    -8.95,
    -2.14,
    'Terry Fox Memorial sculpture Marathon of Hope',
  ],
  ['square', 'Freedom Square', 'West stairs', -121, -0.422, -PI / 2, 'AQ stairs'],
  ['library', 'W.A.C. Bennett Library', 'Convocation Mall', -176.863, -6.743, -0.161, 'LIB books WAC'],
  ['sub', 'Student Union Building', 'South court', -87.4, 22.395, 2.05, 'SUB SFSS'],
  ['halpern', 'Halpern Centre', 'Garden entrance', -80.314, -60.159, 1.366, 'HAL MECS meeting event'],
  [
    'fountain',
    'Convocation Fountain',
    'West end of Convocation Mall',
    -239.057,
    -0.842,
    -1.58,
    'water jet fountain red umbrella Transportation Centre',
  ],
  ['rotunda', 'Transportation Centre', 'Rotunda', -283.627, 1.152, -1.508, 'TC arrival court'],
  [
    'gateway',
    'Main Entrance',
    'Gaglardi Way',
    -278.82,
    54.53,
    0.063,
    'SFU Simon Fraser entrance sign university Gaglardi',
  ],
  ['west', 'West Mall Centre', 'Lower courtyard', -398.59, 13.64, -0.94, 'WMC business beedie'],
  [
    'stadium',
    'Terry Fox Field',
    'SFU Stadium',
    -406,
    143,
    -0.26,
    'Track running LDC football athletics',
  ],
  ['scope', 'Trottier Observatory', 'Science Courtyard', 132, 12.63, 2.43, 'telescope astronomy TO'],
  ['east', 'East walk', 'Strand Hall', 103.25, -3.98, -PI / 2, 'Strand Hall east campus'],
  ['gathering', 'First Peoples’ Gathering House', 'East walk', 197, -4, 2.3, 'FPGH'],
  ['gallery', 'Gibson Art Museum', 'East walk', 225, 1.34, 0.23, 'GAM gallery art'],
  ['transit', 'SFU Exchange', 'Main bus loop', 264.1, -12.38, -0.78, 'Transit bus terminal'],
  [
    'rain-garden',
    'Rain Garden',
    'Saywell & Blusson',
    199.02,
    -103.136,
    -1.565,
    'Rain garden ASSC SWH BLU courtyard',
  ],
  ['blusson', 'Blusson Hall', 'North court', 253.16, -57.74, -0.45, 'BLU'],
  ['commons', 'Dining Commons', 'West end', -566.4, 0.18, PI / 2, 'Food dining residence residences'],
  ['residence', 'Courtyard Residence', 'West campus', -483.71, -23.49, 0.805, 'residences housing'],
  [
    'science',
    'Applied Sciences Building',
    'North entrance',
    203.6,
    59.3,
    3.027,
    'ASB computing science',
  ],
  ['north', 'Robert C. Brown Hall', 'North court', 0.417, -102.461, 1.177, 'RCB Education EDB north'],
  ['alumni', 'Diamond Alumni Centre', 'University Drive', -56.4, -200.36, 0.365, 'DAC alumni'],
  [
    'corner',
    'Cornerstone',
    'University High Street',
    316.96,
    4.73,
    -2.168,
    'Shops restaurants UniverCity',
  ],
  [
    'discovery',
    'Discovery 1',
    'Discovery Park',
    432,
    458,
    PI + 0.142,
    'DIS1 Fraser International College FIC',
  ],
  ['housing', 'Residence & Housing', 'West campus', -730, 6, 2.34, 'West residences towers'],
  ['univercity', 'UniverCity', 'Cornerstone Mews', 446, 46.5, 1.25, 'Shops village'],
  ['bolton', 'Richard Bolton Park', 'UniverCity', 609, -142, -0.45, 'playgrounds picnic swings slide'],
  [
    'bolton-court',
    'Richard Bolton Park Basketball Court',
    'UniverCity',
    parkCourt.x,
    parkCourt.z,
    parkCourt.yaw,
    'Outdoor basketball court hoops',
  ],
  [
    'school-court',
    'University Highlands Basketball Court',
    'UniverCity',
    schoolCourt.x,
    schoolCourt.z,
    schoolCourt.yaw,
    'School hoops',
  ],
  ['school-field', 'University Highlands Field', 'UniverCity', 615, -94, -0.98, 'School gravel field'],
  ['hockey', 'Ball Hockey Court', 'UniverCity', 746, 95, -1.45, 'roller hockey street hockey'],
  ['tennis', 'Tennis Courts', 'South campus', -456.9, 211.5, -2.68, 'SFU tennis courts outdoor'],
  ['beedie', 'Beedie Field', 'West campus', -697, 161, 0.67, 'Field 3 softball diamond'],
  ['field-2', 'Field 2', 'West campus', -592, 159, -2.56, 'Grass field soccer Field 2'],
  ['field-4', 'Field 4', 'West campus', -793, 116, 2.48, 'Artificial turf soccer Field 4'],
  ['east-lot', 'East Lot · Visitors', 'Cornerstone Mews', 320.42, 64.1, -1.56, 'East parking EV charging'],
  ['east-permit', 'East Lot · Permits', 'Science Road', 318.32, 90.12, -1.55, 'East parking ASB approach'],
  ['discovery-park', 'Discovery Park', 'South campus', 430, 430, -2.87, 'Discovery campus'],
].map(([key, title, subtitle, x, z, yaw, aliases]) => ({
  id: 'point/' + key,
  key,
  title,
  subtitle,
  x,
  z,
  yaw,
  aliases,
  kind: 'point',
}))
scenes.push({
  id: 'point/balcony',
  kind: 'point',
  key: 'balcony',
  title: 'Convocation Mall Balcony',
  subtitle: 'South viewing balcony',
  x: -177.5,
  y: balconyLevel,
  z: 14.5,
  yaw: 0.57,
  pitch: -0.118,
  aliases: 'CML graduation viewing gallery upper walkway',
})
// Face the parkade gate from the opposite sidewalk below the Rotunda stairs.
scenes.push({
  id: 'point/central-parkade',
  kind: 'point',
  key: 'central-parkade',
  title: 'Central Parkade',
  subtitle: 'Vehicle entrance · Gaglardi Way',
  x: -263,
  y: -13.4,
  z: 1.5,
  yaw: -Math.PI / 2,
  pitch: 0.092,
  thirdPitch: -0.093,
  arrivalRadius: 0.9,
  aliases: 'Central visitor parking underground parkade Gaglardi Way',
})
scenes.push(...transportLift.stops, {
  id: 'point/parkade-walk',
  kind: 'point',
  key: 'parkade-walk',
  title: 'Central Parkade Walk',
  subtitle: 'South corridor · Level 2000',
  aliases: 'Transportation Centre central parking pedestrian exit',
  x: -216.4,
  y: transportLift.stops[1].y,
  z: 15.54,
  yaw: -Math.PI / 2,
  pitch: 0.031,
  arrivalRadius: 1,
})
for (const bay of busBays) {
  const {
    key,
    pole,
    approach: [x, z],
    number,
    route,
    stop,
    subtitle,
    link,
  } = bay
  const station = link === 'west' ? 'SFU Exchange' : 'Transportation Centre'
  scenes.push({
    id: 'point/' + key,
    kind: 'point',
    key,
    title: station + ' Bay ' + number,
    subtitle,
    x,
    z,
    yaw: Math.atan2(x - pole[0], z - pole[1]),
    pitch: 0.24,
    // At Bay 3 a lamp stands to the left of the sign.
    thirdYaw: key === 'bay-3' ? 0.52 : -0.52,
    thirdPitch: -0.084,
    // Finish the route in reach of the sign, including from the far sidewalk.
    arrivalRadius: 0.66,
    aliases: `Bay ${number} ${stop} ${route} ${subtitle}`,
  })
}
scenes.push({
  id: 'point/clinic',
  kind: 'point',
  key: 'clinic',
  title: 'Clinical Psychology Centre',
  subtitle: 'Saywell Hall · SWH 9044 entrance',
  aliases: 'CPC SWH9044 SWH 9044 Clinical Psychology Center',
  x: 176.579,
  y: -0.886,
  z: -64.957,
  yaw: -0.076,
  pitch: 0.126,
  thirdPitch: -0.087,
  arrivalRadius: 1.08,
})
export const roomTypes = {
  single: 'Individual study room',
  group: 'Group study room',
  meeting: 'Meeting room',
  gaming: 'Gamers’ Lounge',
  learning: 'Teaching laboratory',
  workshop: 'Math workshop',
  dance: 'Dance studio',
  music: 'Music rehearsal',
  ballroom: 'Ballroom',
  study: 'Public study area',
  hall: 'Ceremonial hall',
  class: 'Classroom',
  theatre: 'Lecture theatre',
  seminar: 'Seminar room',
  lab: 'Computer lab',
}
export const levelName = (level, p) =>
  level.startsWith('RCB-')
    ? level.slice(-1) + '000 · ' + p.level
    : p.level.replace(/^(\d+) Level$/, 'Level $1')
export const levelNumber = (level, p) =>
  levelName(level, p).replace('Level ', '').split(' · ')[0].replace(' Floor', '')
// Keep abbreviations such as AW (Algebra Workshop) distinct from A&W.
const normalized = (x) =>
  (x || '')
    .toLowerCase()
    .replaceAll('&', 'and')
    .replace(/[^a-z0-9]/g, '')
const placeWords = new Map([
  ['bldg', 'building'],
  ['center', 'centre'],
  ['cres', 'crescent'],
  ['crt', 'court'],
  ['ct', 'court'],
  ['ctr', 'centre'],
  ['rd', 'road'],
  ['st', 'street'],
  ['univ', 'university'],
])
function expandPlaceWords(input) {
  // Leave single tokens alone while someone is typing a prefix or building code.
  if (!input?.trim().includes(' ')) return input
  return input.replace(/\b([a-z]+)\b\.?/gi, (word, key) => placeWords.get(key.toLowerCase()) || word)
}
const buildingAliases = {
  WMC: ['WMX', 'West Mall Complex'],
  LIB: ['Bennett Library', 'Library', 'WAC Library'],
  MBC: ['Maggie Benston Student Services Centre'],
  SCB: ['SSCB', 'Shrum Biology'],
  SCC: ['SSCC', 'Shrum Chemistry'],
  SCK: ['SSCK', 'Shrum Kinesiology'],
  SCP: ['SSCP', 'Shrum Physics'],
  SSB: ['South Science Building'],
  SUB: ['The SUB'],
  TC: ['Transportation Center'],
  LDC: ['Athletics', 'Gym'],
}
const placeAliases = {
  transit: [
    'Bus loop',
    'Main bus loop',
    'Upper bus loop',
    'East bus loop',
    'SFU bus loop',
    'SFU Transit Exchange',
    'Transit Exchange',
    'Transit loop',
    'SFU Transit loop',
  ],
  'bay-1': ['Bay 1', 'SFU Transit Exchange Bay 1', 'Production Way', 'Production Way University'],
  'bay-2': ['Bay 2', 'SFU Transit Exchange Bay 2', 'RapidBus', 'NightBus', 'Hastings Street'],
  'bay-3': ['Bay 3', 'SFU Transit Exchange Bay 3'],
  'bay-4': ['Bay 4', 'SFU Transit Exchange Bay 4'],
  'west-outbound': ['TC Bay 1', 'SFU Transportation Centre Bay 1'],
  'west-transit': [
    'TC Bay 2',
    'SFU Transportation Centre Bay 2',
    'Transportation Centre bus stops',
    'West bus loop',
    'Lower bus loop',
    'West transit loop',
    'TC bus loop',
  ],
  residence: ['Residence', 'Residences'],
  housing: ['Residence Housing'],
  'novo-east': ['Novo II East', 'Novo 2 South Tower'],
  'novo-west': ['Novo II West', 'Novo 2 North Tower'],
  'novo-i-north': ['Novo 1 North Tower'],
  'novo-i-south': ['Novo 1 South Tower'],
  corner: ['University High Street', 'University High St', 'Cornerstone Building'],
  'saywell-west': ['SWH west', 'SWH 9000 entrance', 'Strand Hall court to Saywell Hall'],
  'saywell-north': ['SWH north', 'Saywell Hall north entrance', 'North Parking Lot to Saywell Hall'],
  'shrum-9000': ['SSC 9000', 'Shrum 9000', 'Shrum Science 9000'],
  'biology-9000': ['Biology 9000', 'Shrum Biology 9000', 'SCB 9000', 'SSCB 9000'],
  'aq-halpern': ['Halpern to AQ', 'AQ Halpern entrance'],
  'rcb-terrace': ['Brown Hall terrace', 'RCB upper entrance'],
  'east-lot': ['East Lot', 'East Parking', 'East Parking Lot', 'East Lot visitor parking', 'East visitor lot'],
  'east-permit': ['East Lot permit parking', 'East permit lot', 'East permits'],
  'tasc-2-east': ['TASC 2 east door', 'TASC2 east entrance', 'Technology and Science Complex 2 east'],
  'asb-northeast': ['ASB east', 'ASB 9000 entrance', 'Applied Sciences northeast entrance'],
  'mbc-2000': ['MBC 2000 entrance', 'MBC parkade', 'Bookstore entrance'],
  'secb-east': ['SECB East Lot', 'South East Classroom Block east'],
  'secb-west': ['SECB Science Road', 'South East Classroom Block west'],
  scope: ['Science Courtyard', 'Science plaza'],
}
const playingFields = {
  32528090: 'field-4',
  32528091: 'field-2',
  32528092: 'beedie',
  87589104: 'bolton-court',
  148530590: 'school-field',
  159535474: 'school-court',
  1213748063: 'hockey',
}
// Some campus outlines cover more than one destination. The west side of
// the arts complex is Saywell, and the auditorium shares the MBC shell.
function campusBuildings(outlines, buildings, byCode, places, sports) {
  const byName = new Map()
  const byOutline = new Map()
  for (const point of places) {
    for (const id of point.outlines || []) byOutline.set(id, point)
    byName.set(normalized(point.title), point)
    for (const alias of point.otherNames) byName.set(alias, point)
  }
  byName.set('rotunda', byCode.TC)
  for (const zone of buildings)
    for (const name of [zone.title, ...(buildingAliases[zone.code] || [])])
      byName.set(normalized(name), zone)
  const shapes = []
  for (const [outline, name, kind, , rings] of outlines) {
    if (kind === 'roof' || kind === 'bridge') continue
    const zone = byOutline.get(outline) ?? byName.get(normalized(name.split(' / ')[0]))
    if (zone) shapes.push({ zone, rings })
  }
  for (const [id, sport, , rings] of sports) {
    const key = sport === 'tennis' ? 'tennis' : playingFields[id]
    const zone = key && places.find((p) => p.key === key)
    if (zone && rings) shapes.push({ zone, rings })
  }
  const park = places.find((p) => p.key === 'bolton')
  return (x, z) => {
    for (const { zone, rings } of shapes) {
      if (!inPolygon(x, z, rings)) continue
      if (zone.code === 'BLU' && x < 202.3) return byCode.SWH
      if (
        zone.code === 'MBC' &&
        byCode.DFA.levels.some(
          ({ plan }) =>
            plan.halls.some((p) => inPolygon(x, z, p)) || plan.rooms.some((r) => inPolygon(x, z, r.p)),
        )
      )
        return byCode.DFA
      return zone
    }
    if (x > 538 && z < -122 && inPolygon(x, z, boltonPark)) return park
  }
}
const mainFloors = {
  AQ: 'AQ-03',
  LIB: 'LIB-03',
  LDC: 'LDC-01',
  WMC: 'WMC-03',
  DC: 'DC-200',
  SUB: 'SUB-3000',
  DFA: 'DFA-03',
  SCK: 'SCK-03',
  SCP: 'SCP-03',
  SSB: 'SSB-03',
  TASC1: 'TASC1-7000',
  TASC2: 'TASC2-7000',
}
const ordinals = [
  'first', 'second', 'third', 'fourth', 'fifth', 'sixth',
  'seventh', 'eighth', 'ninth', 'tenth', 'eleventh',
]
function floorKeys(level, plan) {
  const number = levelNumber(level, plan)
  const forms = [number]
  if (/^[1-9]\d?000$/.test(number)) forms.push(String(Number(number) / 1000))
  if (/^[1-9](?:st|nd|rd|th)$/.test(number)) forms.push(number.slice(0, -2))
  if (plan.code === 'LDC') {
    if (number === '0') forms.push('base')
    else if (number === '00') forms.push('ground')
    else forms.push(number[0], level.slice(-2))
  }
  // Accept the way a floor number is spoken as well as the number on
  // the button. RCB's 6000, 7000, ... are room ranges, starting in the basement.
  const n = Number(forms.find((f) => /^[1-9]\d?$/.test(f)))
  if (plan.code === 'RCB') forms.push(plan.level.replace(/ Level$/, ''))
  else if (ordinals[n - 1]) {
    const suffix = ['st', 'nd', 'rd'][n - 1] || 'th'
    forms.push(n + suffix, ordinals[n - 1])
  }
  if (level === 'RCB-07') forms.push('red')
  if (level === 'RCB-08') forms.push('blue')
  const titles = [plan.code, plan.name, ...(buildingAliases[plan.code] || [])]
  return titles.flatMap((title) => forms.flatMap((n) => [normalized(title + n), normalized(n + title)]))
}
export const floorQuery = (item, q) =>
  item.floorKeys?.includes(normalized(expandPlaceWords(q)).replace(/level|floor/g, ''))
export function atlas(indoors, interiors, outlines = [], sports = []) {
  const buildings = [],
    rooms = [],
    levels = [],
    features = [],
    byCode = {}
  for (const [level, p] of Object.entries(indoors)) {
    const code = level.split('-')[0],
      floor = levelName(level, p)
    const zone = (byCode[code] ??= {
      code,
      id: 'building/' + code,
      kind: 'building',
      title: p.name,
      subtitle: code,
      levels: [],
      rooms: [],
      doors: entrances.filter((d) => d.level.startsWith(code + '-')),
    })
    const [x, z] = p.spawn
    const l = {
      id: 'floor/' + level,
      kind: 'floor',
      title: level === 'AQ-03' ? '3000 · SSC 9000' : floor,
      subtitle: p.name,
      code,
      level,
      x,
      z,
      plan: p,
      floorKeys: floorKeys(level, p),
    }
    levels.push(l)
    zone.levels.push(l)
    for (const r of p.rooms) {
      let b = r.b
      let aliases = r.id + ' ' + b + r.id + ' ' + r.type + ' ' + r.sims.join('') + ' ' + r.sims[1]
      if (b === 'ASB' && r.feature?.startsWith('CSIL'))
        aliases +=
          ' CSIL' + r.id + ' Computer Science Lab ' + (r.id === '9838' ? 'ASB9838N ASB9838North' : '')
      if (b === 'WMC') aliases += ' WMX' + r.id
      if (r.type === 'workshop') {
        const title = { 4110: 'CW', 4135: 'ACW', 4145: 'AW' }[r.id]
        aliases += ' Math workshop Mathematics drop in tutorial ' + title
      }
      if (r.type === 'learning') {
        aliases += ' Mathematics Math West WMC ' + r.id
        if (r.id === '2810') aliases += ' Q Support QW'
        if (r.id === '2820') aliases += ' Statistics Workshop stats STAT'
      }
      const images = b === 'RCB' && r.id === '7200'
      if (images) aliases += ' Images Theater'
      if (r.annex) aliases += ' ' + b + r.annex + ' ' + r.annex
      if (r.feature?.startsWith('Indigenous')) aliases += ' ISC Indigenous students'
      if (['SCB', 'SCC', 'SCK', 'SCP', 'ETA'].includes(b))
        aliases += ' SSC' + r.id + ' Shrum ' + r.id + ' ' + r.id.replace(/^[A-Z]/, '')
      aliases += ' ' + (r.feature || '')
      if (r.type === 'gaming')
        aliases += ' gaming gaming lounge gaming room video games Gamer’s Lounge PC esports'
      if (r.type === 'ballroom') aliases += ' Multipurpose room'
      if (r.type === 'hall') aliases += ' Gathering Hall'
      if (r.type === 'dance') aliases += ' Rehearsal movement'
      if (r.type === 'music') aliases += ' Rehearsal piano'
      if (r.type === 'single')
        aliases += ' Bennett library individual study private study carrel quiet study'
      if (r.type === 'group') aliases += ' Bennett library group study'
      const title = images ? 'Images Theatre (' + roomName(r) + ')' : roomName(r)
      const shrum = shrumConcourse(level, r.mid[1], r)
      let item = {
        kind: 'room',
        id: 'room/' + level + '/' + b + '/' + r.id,
        code,
        level,
        title,
        subtitle:
          r.b === 'DFA'
            ? 'Family Auditorium'
            : (r.feature || roomTypes[r.type]) +
              ' · ' +
              (shrum ? 'Shrum 9000 · ' + r.id : !images && r.sims[1] !== r.id ? r.id : floor),
        room: r,
        x: r.mid[0],
        z: r.mid[1],
        aliases,
      }
      zone.rooms.push(item)
      rooms.push(item)
    }
    // Each shape on the floor map is a destination. Keep the largest
    // first for a generic search, and disambiguate the other sections by ID.
    for (const q of [...p.areas].sort((a, b) => b.r - a.r)) {
      const label =
        q.label ||
        (q.type === 'Gallery, Display Room'
          ? 'Gallery'
          : q.type === 'Swimming Pool Areas'
            ? 'Swimming pool'
            : q.type)
      const shared = !q.label && p.areas.some((a) => a !== q && !a.label && a.type === q.type)
      const [x, z] = q.entry || q.mid
      const detail = q.note || (shared ? 'Area ' + q.id : '')
      features.push({
        id: 'area/' + level + '/' + q.id,
        kind: 'area',
        code,
        level,
        aliases: [q.aliases, code + q.id].filter(Boolean).join(' '),
        title: label,
        subtitle: code + ' · ' + floor + (detail ? ' · ' + detail : ''),
        x,
        z,
        area: q,
      })
    }
  }
  for (const zone of Object.values(byCode)) {
    const { code, doors } = zone
    zone.levels.sort(
      (a, b) => parseInt(levelNumber(a.level, a.plan)) - parseInt(levelNumber(b.level, b.plan)),
    )
    const key = mainFloors[code] || doors[0]?.level
    const entry = zone.levels.find((p) => p.level === key) || zone.levels[0]
    zone.level = entry.level
    zone.x = entry.x
    zone.z = entry.z
    zone.roomCount = zone.rooms.length
    zone.subtitle =
      code + ' · ' + zone.levels.length + ' ' + (zone.levels.length > 1 ? 'floors' : 'floor')
    buildings.push(zone)
  }
  // Specific entrances can be a long detour from the usual approach to
  // the building. A search by the sign leads to that doorway.
  const signedDoors = entrances
    .filter((door) => door.guideName)
    .map((door) => {
      const { x, y, z, yaw, guideName } = door
      const key = guideName.toLowerCase().replaceAll(' ', '-')
      // Step back to see the sign unless that would put the visitor
      // outside a raised landing, on the far side of its guard.
      const approach = { x: x + 1.16 * Math.sin(yaw), y, z: z + 1.16 * Math.cos(yaw) }
      const useLanding = door.onLanding && !door.onLanding(approach)
      return {
        kind: 'point',
        key,
        id: 'point/' + key,
        title: door.title.replace(/\s*\/\s*/, ' · ') + ' entrance',
        subtitle: door.subtitle ?? (door.level === 'AQ-03' ? 'AQ 3000 concourse' : indoors[door.level].name),
        aliases: guideName,
        entrance: door,
        // The marker sits in front of the doorway. Finish the walk within
        // reach of the Enter prompt, including approaches along the wall.
        arrivalRadius: 1.5,
        ...(useLanding ? { x, y, z } : approach),
        yaw,
        pitch: useLanding ? 0.377 : 0.262,
        thirdPitch: -0.082,
      }
    })
  const places = [...scenes, ...exteriors, ...signedDoors]
  const items = [...places, ...buildings, ...rooms, ...features, ...levels]
  const index = new Map(items.map((a) => [a.id, a]))
  for (const item of items) {
    const { title, code, aliases, room } = item
    const names = item.kind === 'building' ? buildingAliases[code] : placeAliases[item.key]
    item.otherNames = (names || []).map(normalized)
    if (title.startsWith('SFU ')) item.otherNames.push(normalized(title.slice(4)))
    item.terms = [
      title,
      code,
      room?.id,
      aliases,
      ...(aliases || '').split(' '),
      room && room.b + room.id,
      item.subtitle,
      item.address,
      code && code + item.subtitle,
      byCode[code]?.title,
      ...item.otherNames,
    ]
      .filter(Boolean)
      .map(normalized)
    if (item.kind === 'room') item.terms.push(normalized(roomTypes[room.type]))
    if (room?.type === 'workshop') item.terms.push(...workshopCourses[room.id].map(normalized))
  }
  function search(query, list = items) {
    // "AQ room 3182" and "Room 3182" are common ways of quoting a timetable.
    query = expandPlaceWords(query)?.replace(/\b(?:classroom|room)\s+(?=[a-z]?\d)/i, '')
    const q = normalized(query)
    if (!q) return query?.trim() ? [] : list
    const tokens = query.trim().toLowerCase().split(/\s+/).map(normalized).filter(Boolean)
    const rank = (item) => {
      const a = item.terms
      const title = normalized(item.title)
      if (title === q) return item.kind === 'building' ? 0 : 1
      if (normalized(item.code) === q && item.kind === 'building') return 0
      if (item.room && normalized(item.room.id) === q) return 1
      if (item.otherNames.includes(q) || normalized(item.room?.feature) === q) return 1
      if (item.kind === 'floor' && floorQuery(item, q)) return /level|floor/.test(q) ? 0.5 : 1.5
      // A partial building name should beat directions mentioning it,
      // such as the Education keyword on the neighbouring Brown Hall.
      if (item.kind === 'building' && q.length >= 3 && title.startsWith(q)) return 2
      if (a.includes(q)) return 3
      if (a.some((t) => t.startsWith(q))) return 4
      if (a.some((t) => t.includes(q))) return 5
      if (tokens.every((token) => a.some((t) => t.includes(token)))) return 6
      return 10
    }
    return list
      .map((item) => [item, rank(item)])
      .filter(([, i]) => i < 10)
      .sort((a, b) => a[1] - b[1])
      .map(([v]) => v)
  }
  const doorsFor = (level, aim, { forExit = false } = {}) => {
    const entries = byCode[level.split('-')[0]].doors
    // A walk via the garden can save a long detour around the AQ. A direct
    // visit to Shrum 9000 should leave through a door on its own concourse.
    const concourse = forExit && aim && shrumConcourse(level, aim.z, aim.room)
    // An indoor flight can save a long walk around these buildings.
    const compareFloors =
      !forExit && ['MBC-', 'TASC2-', 'SSB-', 'BLU-', 'EDB-'].some((prefix) => level.startsWith(prefix))
    const onFloor = entries.filter((q) =>
      q.gallery ? !concourse && (level !== 'AQ-04' || q.gallery.south) : compareFloors || q.level === level,
    )
    const matched = onFloor.filter(
      (d) => d.wingRooms?.includes(aim?.room?.id) || (d.wingArea && d.wingArea === aim?.area?.id),
    )
    const general = onFloor.filter((d) => !d.wingArea)
    const list = matched.length
      ? matched
      : general.length
        ? general
        : onFloor.length
          ? onFloor
          : entries.filter((d) => !d.wingArea)
    return list.map((door) => {
      const walk = aim?.room || aim?.area ? Math.hypot(door.x - aim.x, door.z - aim.z) * 1.24 : 0
      // Prefer the right storey when the extra walk is less than a flight of stairs.
      const stairs = compareFloors && door.level !== level ? 12 : 0
      return { door, inside: walk + stairs }
    })
  }
  const closestDoor = (level, x, z, aim, options) => {
    const score = ({ door, inside }) => Math.hypot(door.x - x, door.z - z) + inside
    return doorsFor(level, aim, options).sort((a, b) => score(a) - score(b))[0]?.door
  }
  const buildingAt = campusBuildings(outlines, buildings, byCode, places, sports)
  const place = (x, z, y) => {
    if (x >= 186.47 && x <= 193 && z > -65.88 && z < -61.5 && y > 2.86 && y < 3.4)
      return ['Saywell Hall', 'Clinic stairs']
    if (x > 148.96 && x < 186.47 && z > -67.64 && z < -63.7 && y < 3.288) {
      if (x < 178.18 && y < 0.38) return ['Clinical Psychology Centre', 'Saywell Hall · 9000 entrance']
      if (z > -65.87 && x >= 178.18) return ['Saywell Hall', 'Clinic stairs']
    }
    if (x > 68 && x < 192.74 && z > -68.09 && z < -65.78 && y > 1.94 && y < 3.27)
      return ['Saywell Hall', 'AQ walkway']
    const balcony = balconyAt({ x, z, y })
    if (balcony === theatreGallery) return ['Robert C. Brown Hall', 'Blue level · Theatre gallery']
    if (y < -6 && x >= -21.06 && x <= -4.88 && z >= -100.75 && z <= -95.62)
      return ['Images Theatre', 'Red level · Pond walk']
    if (balcony)
      return balcony.side > 0
        ? ['Convocation Mall Balcony', 'South viewing balcony']
        : ['Convocation Mall', 'Fountain overlook']
    // The neighbouring forecourts are directly below these elevated walks.
    if (y > 0.4 && x > -97.61 && x < -76.16 && Math.abs(z - 64.098) < 2.48)
      return ['SUB–AQ Bridge', 'Upper walkway']
    if (y > 0.4 && x >= -76.4 && x < -68 && z > -73.46 && z < 67.41 && Math.abs(z + 0.553) > 20)
      return ['Academic Quadrangle', 'West terrace']
    if (y > -0.4 && x > -75.59 && x < -72.76 && z > -80.33 && z <= -73.46)
      return ['Robert C. Brown Hall', 'Upper walkway']
    if (stadiumRoof(x, z) || (x > -422.56 && x < -371.96 && z > 60.33 && z < 66.94))
      return ['SFU Stadium', 'Upper concourse']
    if (x > -371.96 && x < -341.44 && z > 60.51 && z < 72.4)
      return ['SFU Stadium', 'East terrace']
    if (x > -533 && x < -508 && Math.abs(z - 126.27 - (x + 532.27) * 0.506) < 1.72)
      return ['Terry Fox Field', 'West steps']
    if (x > -508 && x <= -490 && z > 90 && z < 156) return ['Terry Fox Field', 'Long jump']
    if (y > -10.3 && Math.abs(x + 486.9) < 1.34 && z < -20.68 && z > -51.28)
      return ['Courtyard Residence', 'Covered walk']
    if ((Math.abs(x + 525.45) < 1.45 && z > 20.68 && z < 31.5) ||
        (x > -526.9 && x < -512.26 && Math.abs(z - 31 - (x + 525.28) * 0.414) < 1.68))
      return ['West Gym steps', 'West Mall Visitor Parkade']
    if (y < -11 && Math.abs(x + 477.76) < 5.72 && z > -26 && z < -14)
      return ['West Mall Visitor Parkade', 'Entrance']
    if (inSouthCorridor(x, z, y) && x < -326.47 && z < 17.9)
      return ['West Mall Centre', 'South corridor']
    if (x > -578.8 && x < -457.7 && Math.abs(z) >= 17.9 && Math.abs(z) <= 20.7 && y > -11)
      return ['West Mall Visitor Parkade', z < 0 ? 'North walk' : 'South walk']
    // Name the landmark at its forecourt, then fall back to the wider district.
    let nearby = null,
      radius = 8.52
    for (const point of places) {
      // Entrance pins use the building and floor label from the actual portal below.
      if (point.entrance || (point.y != null && Math.abs(point.y - y) > 1.84)) continue
      const d = Math.hypot(x - point.x, z - point.z)
      if (d < radius) {
        nearby = point
        radius = d
      }
    }
    if (nearby) return [nearby.title, nearby.subtitle]
    let portal = null,
      dist = 6.08
    for (const door of entrances) {
      if (Math.abs(y - door.y) > 1.52) continue
      const d = Math.hypot(x - door.x, z - door.z)
      if (d < dist) {
        portal = door
        dist = d
      }
    }
    if (portal && shrumConcourse(portal.level, portal.z))
      return ['Shrum Science Centre', '9000 Level entrance']
    if (portal && /^(MBC|SSB|SH)-/.test(portal.level))
      return [indoors[portal.level].name, levelName(portal.level, indoors[portal.level]) + ' entrance']
    if (portal) return [indoors[portal.level].name, 'Entrance']
    if (z > 207.5 && z < 225.3 && x > -128.3 && x < -115.2 && Math.abs(x + 117 + (z - 211) * 0.8) < 4.25)
      return ['South Sciences Building', 'West stairs']
    if (x > 72.08 && x < 92.35 && z > -67.98 && z < -51.64 && y < 0)
      return ['Strand Hall court', 'Saywell Hall · 9000 walkway']
    if (x >= 92.35 && x < 124.1 && z > -73.1 && z < -65.65 && y < 0.5)
      return ['Saywell Hall', 'Under the AQ walkway']
    if (inSouthCorridor(x, z, y) && x >= -326.47)
      return [x < -244 ? 'Transportation Centre' : 'Central Parkade', 'South corridor']
    if (y > -0.4 && z >= -100.61 && z <= -80.33 && x >= -77.12 && x <= -47.71)
      return ['Robert C. Brown Hall', 'Upper terrace']
    if (y < -11 && Math.abs(z) < 23 && (Math.abs(x + 299.46) < 6 || Math.abs(x + 259.1) < 6))
      return ['Gaglardi Way', 'Under the Rotunda']
    if (x > -291 && x < -255 && z > -60 && z < -42)
      return ['Transportation Centre', x < -272 ? 'Bay 1 · Outbound' : 'Bay 2 · To SFU Exchange']
    if (onSquareGallery(x, z))
      return ['Freedom Square', y > -3.3 ? (z < 0 ? 'North walkway' : 'South walkway') : 'Lower court']
    if (x > 17 && x < 40 && z < -18.4 && z > -41) return ['Quadrangle Garden', 'Northeast grove']
    if (x >= -68.4 && x <= 68.6 && Math.abs(z) <= 68.6) {
      if (x >= -46 && x <= -18 && Math.abs(z) < 40) return ['Reflecting Pond', 'Academic Quadrangle']
      return [
        'Academic Quadrangle',
        Math.max(Math.abs(x), Math.abs(z)) > 52 ? 'Upper gallery' : 'Courtyard',
      ]
    }
    if (x >= -244 && x < -68 && Math.abs(z) < 20)
      return x > -130.102
        ? ['Freedom Square', 'Academic Quadrangle steps']
        : ['Convocation Mall', 'Central campus']
    if (x > -576.3 && x < -468.23 && Math.abs(z) < 17.9)
      return ['West Mall Visitor Parkade', 'Parking deck']
    if (x > -469 && x < -324 && Math.abs(z) < 28)
      return [
        'West Mall Centre',
        x > -405.8 && x < -381 && z > -10 && z < 18 && y < -6.1 ? 'Lower courtyard' : 'Upper walkway',
      ]
    if (x > -490 && x < -296 && z > 70 && z < 181) return ['Terry Fox Field', 'SFU Stadium']
    if (x >= -323 && x < -244 && Math.abs(z) < 44) return ['Transportation Centre', 'Rotunda']
    // Both lots are long enough to need dropped pins. Use their outlines
    // for location labels without making the whole lot one map button.
    if (x > 304 && x < 537 && z > 56 && z < 210) {
      const lot = inPolygon(x, z, parking.visitor.rings)
        ? index.get('point/east-lot')
        : inPolygon(x, z, parking.permit.rings) && index.get('point/east-permit')
      if (lot) return [lot.title, lot.subtitle]
    }
    const building = buildingAt(x, z)
    if (building)
      return [building.title, building.kind === 'point' ? building.subtitle : 'Burnaby campus']
    if (z > 66 && z < 166 && x > -91 && x < 169) return ['Shrum Science Centre', 'South campus']
    if (x > 76 && x < 249 && z > -14 && z < 9) return ['East walk', 'East campus']
    if (x >= 252 && x <= 306 && z < 0 && z > -54) return ['SFU Exchange', 'East campus']
    let best = 45,
      item
    for (const a of scenes) {
      // A nearby entrance on another deck is a poor district label.
      if (a.y != null && Math.abs(y - a.y) > 1.84) continue
      const d = Math.hypot(x - a.x, z - a.z)
      if (d < best) {
        item = a
        best = d
      }
    }
    for (const b of buildings) {
      const d = Math.hypot(x - b.x, z - b.z)
      if (d < best) {
        item = b
        best = d
      }
    }
    if (item) return [item.title, item.kind === 'building' ? 'Burnaby campus' : item.subtitle]
    if (x > 310 && z < 208) return ['UniverCity', 'Burnaby Mountain']
    if (x < -520 && z < 140) return ['Residence & Housing', 'West campus']
    return ['Burnaby Mountain', z > 250 ? 'South campus' : x < 0 ? 'West campus' : 'East campus']
  }
  return {
    indoors,
    interiors,
    scenes,
    places,
    exteriors,
    buildings,
    byCode,
    rooms,
    features,
    levels,
    index,
    search,
    doorsFor,
    closestDoor,
    buildingAt,
    place,
  }
}
