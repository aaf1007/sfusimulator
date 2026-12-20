import { icon } from './icons.js'
import { elevatorStop } from './elevators.js'
import { landings, wingAt, wingFor, roomName } from './inside.js'

function describe(list, areas) {
  if (list.length) {
    const names = list
      .map((r) => roomName(r))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    if (list.length === 1) return names[0]
    return names.length + ' rooms · ' + names[0] + ' – ' + names.at(-1)
  }
  const unique = [
    ...new Set(areas.map((a) => a.type.replace(' Areas', '').replace(', Display Room', ''))),
  ]
  return unique.slice(0, 2).join(' · ') || 'Public concourse'
}

export function floors(panel, { game, atlas, change, pin, lift, allFloors, close }) {
  const { p } = game,
    code = p.level.split('-')[0],
    building = atlas.byCode[code]
  const stop = lift && elevatorStop(lift, p.level, pin?.level)
  const current = wingAt(p.x, p.z),
    items = []
  panel.className = 'menu floors'
  let rows = ''
  for (const floor of [...building.levels].reverse()) {
    const level = floor.level,
      here = level === p.level
    if (lift && !lift.levels.includes(level)) continue
    const wings = here && !lift ? landings.wings : [null]
    for (const q of wings) {
      const active = lift ? here : q === current
      const target = pin?.level === level && (!q || wingFor(pin) === q)
      const connection = stop === level && !target
      const badge = target ? 'Destination' : connection ? 'Change here' : active ? 'Here' : ''
      const title = floor.title + (here && wings.length > 1 ? ' · ' + q.title : '')
      const details = q
        ? describe(
            q.rooms.map((i) => i.room),
            q.areas.map((i) => i.area),
          )
        : describe(floor.plan.rooms, floor.plan.areas)
      const i = items.push(q ? { ...floor, x: q.x, z: q.z, wing: q.part, title } : floor) - 1
      rows +=
        '<button class="landing' +
        (target || connection ? ' pinned' : '') +
        '" data-level="' +
        i +
        '" ' +
        (active ? 'aria-current="location"' : '') +
        '>' +
        '<i>' +
        icon(target ? 'flag' : active ? 'pin' : 'layers') +
        '</i><span><b>' +
        title +
        '</b><small>' +
        details +
        '</small></span>' +
        (badge ? '<em>' + badge + '</em>' : icon('next')) +
        '</button>'
    }
  }
  panel.innerHTML =
    '<header><h2 id="panel-title">' +
    (lift ? 'Elevator' : 'Choose a floor') +
    '</h2><button data-act="close" class="dismiss" aria-label="Close">' +
    icon('x') +
    '</button></header>' +
    '<section class="scrollbody scroller"><div class="building-name">' +
    icon('building') +
    building.title +
    '</div><div class="landing-list">' +
    rows +
    '</div>' +
    '<div class="linkrow floor-actions">' +
    (lift ? '<button class="all-floors">' + icon('layers') + 'All floors</button>' : '') +
    '<button data-act="map">' +
    icon('map') +
    'Floor plan</button><button data-act="outside">' +
    icon('exit') +
    'Go outside</button></div></section>'
  if (lift) panel.querySelector('.all-floors').onclick = allFloors
  for (const b of panel.querySelectorAll('[data-level]')) {
    const item = items[Number(b.dataset.level)]
    b.onclick = () => {
      if (lift && item.level === p.level) return close()
      change(lift ? { ...item, lift } : item)
    }
  }
  // A higher current floor appears first in the list, even when the
  // recommended stop is several rows below the visible part of the menu.
  const priority = panel.querySelector('.pinned') || panel.querySelector('[aria-current]')
  priority?.scrollIntoView({ block: 'center' })
}
