"""Check 2D plan transfer against SFU Room 2024, independent of indoor.py.

Run scripts/sfu.py first to retrieve the original public coordinates in EPSG
26910. The result measures transfer of a published drawing into the game.
It cannot establish current physical dimensions or furniture placement.
"""

import argparse
import csv
import json
import math
from collections import defaultdict
from pathlib import Path
from statistics import median

from shapely import symmetric_difference_all, union_all
from shapely.affinity import affine_transform
from shapely.geometry import Polygon


def read(path):
    return json.loads(Path(path).read_bytes())


def reverse_projection(rings):
    # Invert the building grid rotation and screen-axis reflection, then
    # translate back to the survey easting and northing, in metres.
    shell, *holes = rings
    poly = Polygon(shell, holes)
    if not poly.is_valid:
        raise ValueError('Invalid exported room shape')
    c, s = math.cos(0.22682), math.sin(0.22682)
    return affine_transform(poly, [c, -s, -s, -c, 506071.7, 5458466.3])


def original(feature):
    rings = feature['geometry']['rings']
    return symmetric_difference_all([Polygon(ring).buffer(0) for ring in rings])


def source_plan(index, building, number):
    keys = [(building, number)]
    note = 'Single record'
    if building == 'DFA' and number in ('200', '300'):
        keys = [('DFA', '200'), ('DFA', '300')]
        note = 'One auditorium viewed from both levels'
    elif (building, number) == ('AQ', '2113'):
        keys.append(('AQ', '2113.1'))
        note = 'Ancillary space included and partition joined'
    elif (building, number) == ('ASB', '9700'):
        note = 'Fitted to 2025 CSIL schematic. Comparison here uses the earlier 2024 outline.'
    records = []
    for key in keys:
        record, = index[key]
        records.append(original(record))
    return union_all(records), ' + '.join(' '.join(k) for k in keys), note


def compare(folder):
    index = defaultdict(list)
    classrooms = set()
    for file in ('sfu.json', 'student.json'):
        for feature in read(folder / file):
            info = feature['attributes']
            key = info['bl_abbr'], info['rm_id']
            index[key].append(feature)
            if info['rm_type'] == 'Classroom':
                classrooms.add(key)
    chairs = read('public/chairs.json')
    rows, direct, matches = [], [], {}
    for level, plan in read('public/indoors.json').items():
        for room in plan['rooms']:
            b, n = room['b'], room['id']
            feature, = index[b, n]
            shape, ids, note = source_plan(index, b, n)
            model = reverse_projection(room['p'])
            # Intersection over union penalizes a shift and a scale change,
            # even when the model and the original have equal areas.
            overlap = 100 * model.intersection(shape).area / model.union(shape).area
            if note == 'Single record':
                direct.append(overlap)
            if (b, n) in classrooms:
                matches[b, n] = overlap
            label = ' '.join(room['sims'])
            if b == 'FPGH' and room['type'] == 'hall':
                label = 'Great Hall'
            if (b, n) == ('RCB', '7200'):
                label = 'RCB 7200'
            rows.append({
                'Game search': label,
                'Game floor': level,
                'SFU record': b + ' ' + n,
                'SFU 2024 room type': feature['attributes']['rm_type'],
                'Plan used for comparison': ids,
                '2024 area (m²)': f'{shape.area:.3f}',
                'Game footprint (m²)': f'{model.area:.3f}',
                'Footprint overlap (%)': f'{overlap:.4f}',
                'In-game seats': len(chairs[level + '/' + n]['seats']) // 3,
                'Individual AV desk diagram': 'Yes' if room.get('desks') else '',
                'Comparison method': note,
            })
    if classrooms != matches.keys():
        raise ValueError(f'Unmatched classroom records: {classrooms.difference(matches)}')
    print(f'{len(rows)} game entries. {len(direct)} direct single-record comparisons. '
          f'Minimum overlap {min(direct):.4f}%.')
    print(f'{len(matches)} Classroom records. Minimum overlap {min(matches.values()):.4f}%. '
          f'Median {median(matches.values()):.4f}%.')
    return sorted(rows, key=lambda row: (row['Game search'], row['Game floor']))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input', type=Path, default=Path('ref'))
    parser.add_argument('--output', type=Path, default=Path('Room-footprints.csv'))
    args = parser.parse_args()
    data = compare(args.input)
    with args.output.open('w', encoding='utf-8-sig', newline='') as handle:
        writer = csv.DictWriter(handle, fieldnames=data[0].keys(), lineterminator='\n')
        writer.writeheader()
        writer.writerows(data)
