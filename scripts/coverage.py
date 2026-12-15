"""Compare the exported rooms to an independent query for teaching-space IDs."""
import json
from collections import Counter
from pathlib import Path
from sfu import get

where = """campus='Burnaby' AND (rm_cat='CLASSROOM' OR rm_type IN
 ('Lecture Theatre','Seminar','Classroom','Computer Laboratory','Auditorium','Theatre'))"""
records = get(where=where, outFields='bl_abbr,rm_id,rm_type', returnGeometry='false')
assert not records.get('exceededTransferLimit'), "Query returned a partial page"
by_code = {(x['attributes']['bl_abbr'], x['attributes']['rm_id']): x['attributes']['rm_type']
           for x in records['features']}
plans = json.loads(Path('public/indoors.json').read_text())
rooms = {(r['b'],r['id']) for p in plans.values() for r in p['rooms']}
annexes = {(r['b'],r['annex']) for p in plans.values() for r in p['rooms'] if r.get('annex')}
open_areas = {(p['code'],q['id']) for p in plans.values() for q in p['areas'] if q.get('label')}
print(len(by_code), "unique records", dict(Counter(by_code.values())))
print(len(rooms & by_code.keys()), "directory matches")
print("Open areas", sorted(by_code.keys() & open_areas))
print("Annexes", sorted(by_code.keys() & annexes))
missing = by_code.keys() - rooms - open_areas - annexes
if not by_code or missing:
    raise ValueError(f'Check room coverage. Missing {sorted(missing)}')
