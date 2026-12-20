// These buildings are exterior-only. Each arrival faces the building from open ground.
// Entries give the map key, title, position, yaw, pitch and search terms.
function views(district, names, rows) {
  return rows.map(([key, title, x, z, yaw, pitch, aliases, outline]) =>
    exterior(key, title, district, x, z, yaw, pitch, [names, aliases], outline),
  )
}

// Street addresses disambiguate adjacent towers. Many OSM buildings carry
// only a footprint ID, so keep that link even when the display name changes.
function city(rows) {
  return rows.map(([outline, key, title, address, x, z, yaw, pitch, aliases]) =>
    exterior(key, title, 'UniverCity', x, z, yaw, pitch, ['UniverCity', address, aliases], outline, address),
  )
}

function exterior(key, title, district, x, z, yaw, pitch, terms, outline, address) {
  return {
    kind: 'point',
    id: 'point/' + key,
    key,
    title,
    subtitle: 'Exterior · ' + (address && address !== title ? address : district),
    outline: outline && String(outline),
    address,
    exterior: true,
    x,
    z,
    yaw,
    pitch,
    aliases: terms.filter(Boolean).join(' '),
  }
}

export const exteriors = [
  ...views('North Towers', 'residences housing residence', [
    ['jewett', 'Pauline Jewett House', -824, 45, -0.166, 0.235, 'PJH'],
    ['shadbolt', 'Shadbolt House', -677, 45, -0.274, 0.24, 'SBH Doris and Jack Shadbolt House'],
    ['barbara-rae', 'Barbara Rae House', -751, 45, 0.29, 0.24, 'BRH'],
  ]),
  ...views('West campus', 'housing residence residences', [
    ['west-tower', 'West Tower', -751, 60, 2.825, 0.25, 'Residence Phase 1 West towers'],
    ['east-tower', 'East Tower', -677, 60, -2.8, 0.25, 'Residence Phase 1 East towers'],
    ['hamilton', 'Hamilton Hall', -818, 43, 2.955, 0.18, 'HAM'],
    ['mctaggart', 'McTaggart-Cowan Hall', -638.5, 94, -2.754, 0.09, 'MCH McTaggart Cowan Hall'],
    ['shell', 'Shell House', -521, 66, 1.94, 0.15, 'SHR Shell House Residence'],
  ]),
  ...views('West campus', '', [
    ['parkade', 'West Mall Visitor Parkade', -516.5, 35, 0.156, 0.04, 'VP West Parkade visitor parking'],
  ]),
  ...views('Townhouses', 'residences housing residence townhouse', [
    ['chilcotin', 'Chilcotin Residence', -909, 107, -0.423, 0.125, 'Chilcoten'],
    ['cowichan', 'Cowichan Residence', -883, 24, 1.304, 0.125],
    ['kelowna', 'Kelowna Residence', -909.5, 69, 0.471, 0.125],
    ['kimberley', 'Kimberley Residence', -985, 67, -1.358, 0.125],
    ['kitimat', 'Kitimat Residence', -925.5, 113.5, 0.783, 0.125],
    ['penticton', 'Penticton Residence', -976, 143, 0.269, 0.125],
    ['qualicum', 'Qualicum Residence', -1047.5, 124.5, -1.525, 0.125],
    ['quesnel', 'Quesnel Residence', -1028, 136, 2.209, 0.125],
    ['squamish', 'Squamish Residence', -1035, 163, -2.874, 0.125],
  ]),
  ...views('Discovery Park', '', [
    ['discovery-2', 'Discovery 2', 353, 437, -1.148, 0.13, 'DIS2 DIS 2'],
    ['facilities', 'Facilities Services', 343.5, 316.5, 0.476, 0.09, 'FM Facilities Maintenance'],
    ['alcan', 'Alcan Aquatic Research Centre', -2, 358, -1.458, 0.018, 'AAB Alcan'],
  ]),
  ...views('South campus', '', [
    ['security', 'Campus Security', -261.5, 45, 0.824, 0.07, 'Campus Security Office'],
    ['fire-hall', 'Fire Station 8', 701, 414, 1.033, 0.098, 'Fire Hall 8 Burnaby'],
  ]),
  ...views('Childcare Centre', '', [
    ['childcare-1', 'Childcare Centre Building 1', -596.5, -44, 1.249, 0.055, 'CCC1 CCC'],
    ['childcare-2', 'Childcare Centre Building 2', -646.5, -51, 0.279, 0.058, 'CCC2 CCC'],
    ['childcare-3', 'Childcare Centre Building 3', -684, -59.5, -2.204, 0.052, 'CCC3 CCC'],
    ['childcare-4', 'Childcare Centre Building 4', -572, -56.5, 0.441, 0.11, 'CCC4 CCC'],
  ]),
  ...city([
    [32894607, 'hub', 'The Hub', '9009 Cornerstone Mews', 520, -11, 2.979, 0.16, 'Nesters Market grocery store post office'],
    [732243716, 'centreblock', 'CentreBlock', '9050 Highland Court', 526, 7.5, 0.52, 0.24, '9393 Tower Road Centre Block Tim Hortons Chef Hung A&W Togo Sushi Uncle Fatih’s Pizza'],
    [159473007, 'highland', 'Highland House', '9025 Highland Court', 459, -111, -0.298, 0.248],
    [14130927, 'lift', 'Lift', '9350 University High Street', 784, 85.5, 0.295, 0.16],
    [159535472, 'nest', 'Nest', '9250 University High Street', 705, 3.5, 2.679, 0.136],
    [87233655, 'novo-east', 'Novo II · South Tower', '9262 University Crescent', 799.5, -251.5, -1.259, 0.125, 'Novo 2 East'],
    [479981489, 'novo-west', 'Novo II · North Tower', '9232 University Crescent', 807, -249, 0.413, 0.28, 'Novo 2 West'],
    [159535471, 'origin', 'Origin', '9150 University High Street', 565, 9, -1.988, 0.15],
    [1343910119, 'symposia', 'Highland Court', '', 381, -83.5, -1.581, 0.04, 'Symposia by Mosaic'],
    [624513004, 'peak', 'The Peak', '8850 University Crescent', 491, -234, 1.16, 0.37, '8838 8840 8842 8844 8846 8848'],
    [87233624, 'verdant', 'Verdant', '9191 University Crescent', 743, -195.5, 1.566, 0.125],
    [983407440, 'grad-west', 'Grad and Family Housing West', '8989 Highland Court', 331, -140, -1.78, 0.185, 'graduate residence residences white west building'],
    [1066255521, 'grad-east', 'Grad and Family Housing East', '8650 University Crescent', 422.5, -150, 2.151, 0.277, 'graduate residence residences grey east building'],
    [1109105131, 'crescent-court', 'Crescent Court', '8725 University Crescent', 520.5, -170.5, 0.576, 0.37, '8761 University Crescent'],
    [1512351083, 'south-rental', '9536 University Crescent', '9536 University Crescent', 800, 145, -2.724, 0.334, 'South rental building'],
    [1512351084, 'koto', 'Koto', '9516 University Crescent', 848.5, 54.5, 3.094, 0.37, 'North rental building student housing'],
    [87233627, 'aurora', 'Aurora', '9266 University Crescent', 860, -255.5, -2.416, 0.37],
    [87233634, 'altaire-9222', 'Altaire · 9222', '9222 University Crescent', 731.5, -249, -0.16, 0.37],
    [87233645, 'altaire-9188', 'Altaire · 9188', '9188 University Crescent', 674, -253.5, -0.162, 0.37],
    [87233639, 'one-9380', 'One University Crescent · 9380', '9380 University Crescent', 881.5, -18, -2.729, 0.342],
    [87233668, 'one-9330', 'One University Crescent · 9330', '9330 University Crescent', 893, -52, -1.366, 0.37],
    [87233695, 'novo-i-north', 'Novo I · North Tower', '9288 University Crescent', 893, -148.5, -0.63, 0.37, 'Novo 1'],
    [87233667, 'novo-i-south', 'Novo I · South Tower', '9298 University Crescent', 898.5, -103.5, -1.156, 0.37, 'Novo 1'],
    [87233630, 'harmony-9319', 'Harmony · 9319', '9319 University Crescent', 816.5, -48, -0.374, 0.114],
    [87233689, 'harmony-9339', 'Harmony · 9339', '9339 University Crescent', 839.5, 29, 0.258, 0.115],
    [87233691, 'harmony-9329', 'Harmony · 9329', '9329 University Crescent', 777, -23.5, 0.679, 0.112],
    [628374035, 'veritas-south', 'Veritas · South', '9877 University Crescent', 598, 107, -2.829, 0.185],
    [628374036, 'veritas-north', 'Veritas · North', '9168 Slopes Mews', 625, 112.5, 0.524, 0.219],
    [857340925, 'altitude-9060', 'Altitude · 9060', '9060 University Crescent', 582, -275, 0.205, 0.37],
    [857340926, 'altitude-9080', 'Altitude · 9080', '9080 University Crescent', 612, -274, -0.255, 0.37],
    [857350553, 'fraser', 'Fraser · 9228', '9228 Slopes Mews', 736, 59, 1.988, 0.244, '9228 Slope Mews'],
    [1059445549, 'oslo-tower', 'Oslo · Tower Road', '9580 Tower Road', 596, 242.5, -1.471, 0.215],
    [1059445550, 'oslo-crescent', 'Oslo · University Crescent', '9888 University Crescent', 590, 176, -2.36, 0.319],
    [1280474569, 'hamilton-8750', 'Hamilton · University Crescent', '8750 University Crescent', 422.5, -159.5, 0.574, 0.319],
  ]),
  ...views('Burnaby Mountain', '', [
    ['water-tower', 'Water Tower', 535, -152, -0.486, 0.402, 'WT SFU Water Tank', 963531816],
    ['water-building', 'Water Tower Building', 605.5, -170.5, -0.318, 0.1, 'WTB'],
    ['reservoir', 'Centennial Reservoir', -1099.5, 85, -0.164, 0.02],
  ]),
]
