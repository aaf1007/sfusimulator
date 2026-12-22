// These footprints have custom shelters, with openings for the bus bays.
export const exchangeShelters = new Set(['737404595', '737404596', '737404597'])

// Keep the map destination on the passenger side of the pole. The approach
// doubles as the position used to face the sign on arrival.
export const busBays = [
  {
    key: 'bay-1',
    number: 1,
    stop: '51861',
    route: '145',
    subtitle: '145 · Production Station',
    pole: [263.5, -20.5],
    approach: [263.5, -18.2],
    link: 'west',
  },
  {
    key: 'bay-2',
    number: 2,
    stop: '53096',
    route: 'R5  N35',
    subtitle: 'R5 · Burrard Station, N35 · Downtown',
    pole: [274.86, -24.1],
    approach: [274.86, -21.84],
    link: 'west',
  },
  {
    key: 'bay-3',
    number: 3,
    stop: '52807',
    route: '143',
    subtitle: '143 · Burquitlam Station',
    pole: [282.87, -17.62],
    approach: [282.87, -15.37],
    link: 'west',
  },
  {
    key: 'bay-4',
    number: 4,
    stop: '60662',
    route: '144',
    subtitle: '144 · Metrotown Station',
    pole: [366.42, 7.58],
    approach: [366.42, 5.1],
    link: 'west',
  },
  {
    key: 'west-outbound',
    number: 1,
    stop: '51863',
    route: 'OUTBOUND',
    subtitle: 'Outbound · Off campus',
    pole: [-280, -49.6],
    approach: [-277.4, -49.6],
  },
  {
    key: 'west-transit',
    number: 2,
    stop: '52806',
    route: 'SFU EXCHANGE',
    subtitle: 'To SFU Exchange',
    pole: [-263.4, -47.9],
    approach: [-261, -47.9],
    link: 'east',
  },
]
