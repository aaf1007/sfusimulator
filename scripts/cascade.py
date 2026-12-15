"""Cut the SUB's public social stair out of the overlapping floor and ceiling plans.
Stair ends follow the SFU stair and concourse polygons. Landings and rises are
interpolated between them using the SFSS plans and the architect's section.
"""
from shapely.geometry import Polygon, LineString, box
from shapely.ops import unary_union
from shapely import get_parts

def surfaces(p):
    def ring(q):
        return [[round(x, 3), round(z, 3)] for x,z in list(q.coords)[:-1]]
    return [[ring(q.exterior),*[ring(h) for h in q.interiors]] for q in get_parts(p.buffer(0)) if q.geom_type=='Polygon' and q.area>.02]

def cut_cascade(data):
    # Visible sections shared across changes of storey. Keep the original
    # survey rings in halls, used by the floor maps and navigation.
    for i in range(1,6):
        plan=data[f'SUB-{i}000']
        p=unary_union([Polygon(h[0],h[1:]).buffer(0) for h in plan['halls']])
        deck=p
        masks=[]
        if i==1:
            lid=p-box(-104,88.8,-100,97.8)
            masks=[box(-103.7,89.51,-100.3,93.9)]
        if i==2:
            studio=next(q for q in plan['rooms'] if q['id']=='2410')
            shape=Polygon(studio['p'][0])
            rear=box(-104,78.203,-94,81)
            studio['bulkhead']=[surfaces(shape-rear)[0],surfaces(shape&rear)[0]]
            deck=p-box(-103.46,89.7,-100.37,93.84)
            lid=p-box(-107.82,77.22,-91.48,86.65)
            masks=[box(-103.53,89.41,-100.1,93.88),box(-107.78,82.8,-91.49,83.46)]
        if i==3:
            deck=p-box(-107.65,77.3,-100.38,83.76)-box(-100.4,80.69,-91.17,83.76)
            # The welcome area at the north entrance looks through to 4000.
            lid=p-box(-122.6,31.19,-107.87,39.662)-box(-103.45,65.7,-94.58,75.36)-box(-107.64,46.09,-103.685,62.59)
            masks=[box(-107.65,82.9,-91.17,83.36)]
        if i==4:
            deck=p-box(-103.44,65.7,-100.39,69.55)
            lid=p-box(-103.68,49.19,-100.35,60.32)-box(-107.77,46.033,-103.41,62.61)
            masks=[box(-103.53,65.56,-100.34,69.5),box(-103.65,49.78,-100.46,57.71),box(-107.91,45.87,-103.25,54.82),box(-103.54,57.49,-103.3,62.85),box(-107.91,62.67,-103.29,62.85)]
        if i==5:
            deck=p-box(-103.44,50.71,-100.44,57.65)
            lid=p
            masks=[box(-108.013,45.745,-100.199,62.898)]
        walls=[]
        for pts in plan['walls']:
            line=LineString(pts).difference(unary_union(masks))
            for s in get_parts(line):
                if s.length>.052:
                    walls.append([[round(x,3),round(z,3)] for x,z in s.coords])
        plan['section']=dict(floor=surfaces(deck),ceiling=surfaces(lid),walls=walls)
if __name__=='__main__':
    import json
    from pathlib import Path
    path=Path('public/indoors.json')
    p=json.loads(path.read_text())
    cut_cascade(p)
    path.write_text(json.dumps(p,separators=(',',':')))
