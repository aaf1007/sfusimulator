"""Assemble a standalone room index from the release data and captured views."""
import base64
import csv
import json
import math
import re
from pathlib import Path

assets = Path('scripts/guide')
views = Path('ref/room-guide')


def load(path):
    return json.loads(Path(path).read_bytes())


def encode(path):
    return base64.b64encode(Path(path).read_bytes()).decode('ascii')


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


photos = load(assets / 'links.json')
chairs = load('public/chairs.json')
titles = {(k, n): t for k, n, t in load(views / 'titles.json')}
src = {}
# Reproject SFU outlines separately from the game for the comparison layer.
c, s = math.cos(.22682), math.sin(.22682)
for path in ('ref/sfu.json', 'ref/student.json'):
    for f in load(path):
        info = f['attributes']
        key = info['bl_abbr'] + ' ' + info['rm_id']
        if not f.get('geometry'):
            continue
        def point(x, y):
            x -= 506071.7
            y -= 5458466.3
            return [round(x*c-y*s, 4), round(-x*s-y*c, 4)]
        src[key] = [[point(*p) for p in ring[:-1]] for ring in f['geometry']['rings']]

with open('Room-footprints.csv', encoding='utf-8-sig') as f:
    measured = {a['SFU record']: a for a in csv.DictReader(f)}

sfu = 'https://www.sfu.ca/'
math_west = sfu + 'math/department/math-west.html'
workshops = sfu + 'math/undergraduate/current-students/workshops.html'
csil = sfu + 'content/dam/sfu/fas/computing/csil/csil_rooms_burnaby.pdf'
courses = {'4110': 'CW MATH150 MATH151 MATH152 MATH251',
           '4135': 'ACW MATH154 MATH155 MATH157 MATH158',
           '4145': 'AW MACM201 MATH100 MATH232 MATH240'}
shr = {'SCB': 'Biology', 'SCC': 'Chemistry', 'SCK': 'Kinesiology', 'SCP': 'Physics'}


def references(room):
    b, n = room['b'], room['id']
    key = 'ssc' if b in shr or n == 'K9500' else 'aq' if b == 'ETA' else b.lower()
    images = photos.get(key + '.' + ('images' if b == 'RCB' and n == '7200' else n.lower()), {})
    links = {}
    for tag, url in images.items():
        if tag == 'a' and n == '5030':
            continue
        plan = tag == 'f' and 'a' in images
        title = 'Seating diagram' if plan else 'Room photograph' if tag != 'r' else 'Second view'
        if title in links:
            title = 'Alternate view'
        links[title] = url
    if room['type'] == 'learning':
        links['Math West'] = math_west
        links['Floor plan'] = sfu + 'content/dam/sfu/math/documents/About/MathWest/mathwest_Map_and_Directions.pdf'
    if room['type'] == 'workshop':
        links['Math workshops'] = workshops
    if b == 'ASB' and room.get('feature', '').startswith('CSIL'):
        links['CSIL floor plan'] = csil
    if b == 'DFA':
        links['Auditorium specifications'] = sfu + 'production-event-services/venues/diamond-family-auditorium/tech-specs.html'
    if b == 'EDB' and not links:
        links['Education room directory'] = sfu + 'education/instructor-staff-resources/room-bookings.html'
    if b == 'AQ' and n in ('2111', '2109', '2113'):
        links['Geography facilities'] = sfu + 'geography/research/facilities-equipment.html'
    return links


records = []
for level, p in load('public/indoors.json').items():
    for room in p['rooms']:
        b, n = room['b'], room['id']
        key = level + '/' + n
        row = measured[b + ' ' + n]
        survey = [src[name] for name in row['Plan used for comparison'].split(' + ')]
        building = p['name']
        title = titles[level, n]
        extra = ''
        if b == 'RCB' and n == '7200':
            title = 'Images Theatre'
        if b in shr or n == 'K9500':
            building = 'Shrum Science Centre · ' + shr.get(b, 'Kinesiology')
            extra = 'SSC' + n
        if b == 'WMC':
            extra = 'WMX' + n
        if room['type'] == 'workshop':
            extra += ' ' + courses[n]
        if room['type'] == 'learning':
            extra += ' Math West ' + {'2810': 'Q Support', '2820': 'Statistics Workshop'}.get(n, '')
        cam = views / (level + '_' + n + '.webp')
        item = dict(key=key, code=row['Game search'], ref=row['SFU record'], building=building,
                    floor=p['level'], title=title, sourceType=row['SFU 2024 room type'],
                    alias=extra + ' ' + ' '.join(room['sims']), area=row['Game footprint (m²)'],
                    sourceArea=row['2024 area (m²)'], iou=row['Footprint overlap (%)'],
                    method=row['Comparison method'], links=references(room), source=survey,
                    outline=room['p'], mid=room['mid'], seats=chairs[key]['seats'],
                    tables=chairs[key]['tables'], board=chairs[key].get('board'), pods=room.get('pods', []),
                    windows=[room[k] for k in ('window', 'corner') if k in room],
                    doors=room.get('doors', [room['door']]), image=encode(cam))
        assert len(item['seats']) == 3 * int(row['In-game seats']), key
        records.append(item)

assert len(records) == len(titles) == len(measured)
records.sort(key=lambda i:i['code'])
html = (assets / 'index.html').read_text()
for field, val in {
    'STYLE': (assets / 'guide.css').read_text(),
    'ICON': encode('public/peak.svg'),
    'HEADFONT': encode('node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2'),
    'BODYFONT': encode('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2'),
    'RECORDS':compact(records),
    'CODE': (assets / 'guide.js').read_text(),
}.items():
    html = html.replace('@@' + field + '@@',val)
assert not re.search('@@[A-Z]+@@', html)
licenses = Path('public/licenses.txt').read_text().replace('--','—')
out = Path('SFU-Rooms.html')
out.write_text(html + '\n<!--\n' + licenses + '\n-->')
print(out.name, len(records), 'rooms,', sum(1 for r in records if r['links']), 'with room references,',
      sum(1 for r in records if 'Seating diagram' in r['links']), 'with seating diagrams,',
      round(out.stat().st_size / 1e6, 2), 'MB')
