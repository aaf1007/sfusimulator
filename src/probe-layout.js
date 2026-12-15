// The fine volume tracks the stacked walkways along the main spine. A
// second, coarser field extends across the outlying campus and residences.
// Each grid is sampled at cell centres in the same X, Y, Z basis as the site.
export const probeLayout = [
  { name: 'core', origin: [-360, -15.6, -80], step: [0.5, 0.6, 0.5], size: [1024, 52, 320] },
  { name: 'hillside', origin: [-732, -33, -196], step: [1.5, 1.5, 1.5], size: [768, 40, 320] },
]
