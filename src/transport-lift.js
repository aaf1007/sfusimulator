// Passenger lift 003-1 opens onto three stacked outdoor walks. Even
// the top stop is outside the separately loaded Rotunda lounge.
export const transportLift = {
  x: -266.13,
  z: 11.55,
  stops: [
    ['1000', -13.4, 'Bus island', 'Gaglardi Way · Bus bays'],
    ['2000', -9.35, 'South corridor', 'West Mall Centre · Central Parkade'],
    ['3000', -6.01, 'Upper walkway', 'Rotunda · Convocation Mall'],
  ].map(([number, y, name, description]) => ({
    id: 'point/tc-lift-' + number,
    key: 'tc-lift-' + number,
    title: 'TC Elevator · ' + number,
    kind: 'point',
    subtitle: name,
    aliases: 'Transportation Centre elevator lift ' + number + ' ' + name,
    arrivalRadius: 0.61,
    number,
    name,
    description,
    y,
    x: -264.97,
    z: 11.79,
    yaw: Math.PI / 2,
  })),
}

export function canUseTransportLift(p) {
  return !p.plan && !p.ride && !p.competing && !p.challenge && p.mode !== 'fly'
}

export function transportStopAt(p) {
  return transportLift.stops.find((stop) => Math.abs(p.y - stop.y) < 0.47)
}
