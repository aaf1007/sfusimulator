from pathlib import Path
import numpy as np, pyproj, json, math, xml.etree.ElementTree as et, shapely as sh
from shapely.geometry import Polygon, LineString, Point, box
from collections import Counter
cs,sn=math.cos(.2327),math.sin(.2327)
def local(a):
 return (np.array(a)-[506070.53,5458466.9])@[[cs,-sn],[-sn,-cs]]
proj=pyproj.Transformer.from_crs(4326,26910,always_xy=True)
def geo(lon,lat):return local(proj.transform(lon,lat))
r=et.parse('ref/campus.osm')
nodes={j.get('id'):geo(float(j.get('lon')),float(j.get('lat'))) for j in r.findall('node')}
def tags(j):return {t.get('k'):t.get('v') for t in j.findall('tag')}
ways={j.get('id'):([nodes.get(p.get('ref')) for p in j.findall('nd')],tags(j)) for j in r.findall('way')}
polys=[]
for j in r.findall('relation'):
 t=tags(j)
 if t.get('type')!='multipolygon':continue
 outer,inner=[],[]
 for m in j.findall('member'):
  a=ways.get(m.get('ref'),([],None))[0]
  if len(a)>2 and all(x is not None for x in a) and np.allclose(a[0],a[-1]):
   (outer if m.get('role')=='outer' else inner).append(Polygon(a).buffer(0))
 for p in outer:polys.append((p.difference(sh.union_all(inner)),t,j.get('id')))
for i,(a,t) in ways.items():
 if len(a)<3 or any(x is None for x in a) or not np.allclose(a[0],a[-1]) or not t:continue
 polys.append((Polygon(a).buffer(0),t,i))
if __name__=='__main__':
 print(Counter(t['building'] for p,t,i in polys if 'building' in t))
 for p,t,i in sorted(polys,key=lambda k:k[0].centroid.x if k[0].area else 0):
  if p.area and (('building' in t or 'building:part' in t) and -1150<p.centroid.x<435 and -300<p.centroid.y<450 or p.centroid.distance(Point(0,0))<70):
   print(i, *np.rint(p.bounds).astype(int),t.get('name',t.get('building',t.get('building:part',str(t)[:70]))),t.get('building:levels',''),t.get('height',''))
