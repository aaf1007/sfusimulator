"""Place street furniture from campus OSM nodes and estimate headings from walks."""
from geo import *
from shapely.ops import nearest_points

data=json.load(open('public/campus.json'))
roads=[]
for kind,w,points,name,one in data['paths']:
    for p,q in zip(points,points[1:]):
        a,b=np.array(p),np.array(q)
        if np.linalg.norm(a-b)>.08:
            roads.append((kind,w,LineString([a,b]),math.atan2(a[1]-b[1],b[0]-a[0])))
buildings=sh.union_all([Polygon(v[4][0],holes=v[4][1:]).buffer(.26) for v in data['b'] if v[2]!='roof'])
sh.prepare(buildings)
features=[]
for j in r.findall('node'):
    t=tags(j)
    k=t.get('amenity',t.get('highway',''))
    if k not in ('street_lamp','bicycle_parking','bench','waste_basket','crossing'):continue
    x,z=nodes[j.get('id')]
    # street.js registers Gaglardi Way markings on the road below the pedestrian decks.
    if (not -985<x<663 or not -350<z<604 or -245<x<95 and -71<z<72 or
        (k=='bench' and 258<x<310 and -65<z<0) or
        (k=='crossing' and -333<x<-226 and -35<z<35)):continue
    p=Point(x,z)
    if buildings.contains(p):continue
    if any(a==k and math.hypot(x-b,z-c)<(4.2 if k=='crossing' else 2.55 if k=='bench' else 1.75) for a,b,c,*_ in features):continue
    pool=[r for r in roads if (r[0]==0)==(k!='crossing' and k!='street_lamp')]
    kind,w,seg,ang=min(pool,key=lambda a:a[2].distance(p))
    if k=='crossing' and (p.distance(seg)>1.4 or w<4.6):continue
    if k=='crossing' and -100<x<100 and -20<z<74:continue
    closest=seg.interpolate(seg.project(p))
    if (closest.x-x)*math.sin(ang)+(closest.y-z)*math.cos(ang)<0:ang+=math.pi
    if k=='crossing':x,z=closest.coords[0]
    features.append([k,round(x,2),round(z,2),round(ang,3),round(w,1)])
print(Counter(v[0] for v in features))
Path('public/furniture.json').write_text(json.dumps(features,separators=(',',':')))
