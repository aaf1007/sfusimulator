"""Generate the local metric campus database, terrain and cartographic ground layer."""
from geo import *
from scipy.ndimage import gaussian_filter,map_coordinates
from PIL import Image, ImageDraw, ImageFilter
from shapely.ops import unary_union
from shapely import affinity
rng=np.random.default_rng(1965)
def rings(p):
 return [np.array(a.coords).round(2).tolist()[:-1] for a in [p.exterior,*p.interiors]]
def save(name,obj):Path('public/'+name+'.json').write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')))
domain=box(-1500,-640,1180,960)
Z,X=np.mgrid[-640:961:4,-1500:1181:4]
h=np.load('ref/heights.npy')-349.3
def shelf(x1,z1,x2,z2,level,extend):
 d=np.maximum(np.maximum(x1-X,X-x2),np.maximum(z1-Z,Z-z2))
 a=np.clip(1-d/extend,0,1)
 h[:]=h*(1-a)+a*level
shelf(-484,82,-307,178,-19.4,12)
# Both gate aprons meet the path beside lane eight at field level.
# The terrace ramps and their landings sit above the bank to the east.
shelf(-468,72,-456,84,-19.42,5)
shelf(-456,76,-340,84,-19.42,5)
shelf(-372,64,-344,72,-14.57-.31*(Z-64),5)
shelf(-344,60,-340,64,-13.23-.17*(Z-60),4)
shelf(-336,60,-328,64,-13.55,4)
shelf(-344,68,-340,68,-16.34,4)
shelf(-344,72,-340,72,-15.61,4)
shelf(-500,80,-316,84,-19.41,4)
shelf(-648,149,-510,230,-20.3,10)
# The two runways west of the stadium share a flat apron with the sand pits.
shelf(-504,84,-484,164,-19.4,6)
shelf(-860,104,-728,176,-20.3,15)
# Beedie Field and its dugouts are one terrace below Fields 2 and 4.
shelf(-720,136,-644,212,-21.28,4)
shelf(-476,204,-408,248,-29.06,10)
# Keep the grade changes around the edges of the school field and courts.
# The buffer includes the corners of the 4 m terrain cells under each line.
def playing_surface(ids,level):
 footprint=unary_union([Polygon(ways[i][0]) for i in ids])
 a,b,c,d=footprint.bounds
 take=(X>a-16)&(X<c+16)&(Z>b-16)&(Z<d+16)
 dist=sh.distance(footprint,sh.points(X[take],Z[take]))
 blend=np.clip((15-dist)/9,0,1)
 h[take]+=(level-h[take])*blend
playing_surface(['87589104'],15.06)
playing_surface(['148530590','159535474'],10.02)
playing_surface(['1213748063'],-11.47)
shelf(-577,-18,-324,40,-13.4,20)
shelf(-328,-26,-238,22,-13.4,18)
shelf(-245,-27,-114,24,-10,16)
shelf(-100,-30,-60,30,-8.0,15)
shelf(-68,-69,68,69,-4.45,14)
shelf(72,-50,276,59,2.12,17)
shelf(-68,-70,66,70,-4.46,7)
# The AQ is a roof garden over teaching space. Remove the terrain inside the lower shell.
shelf(-64,-64,64,64,-9.15,4)
shelf(-94,-20,-68,20,-9.15,4)
shelf(-124,-21,-96,21,-10,6)
shelf(-246,-18,-125,18,-10,3)
shelf(-592,-13,-322,13,-13.5,4)
shelf(-415,-13,-316,13,-6.1,4)
shelf(-130,-18,-93,18,-6.35,5)
shelf(-92,-9,-69,9,-6.5,3)
shelf(-64,-68,64,68,-3.2,6)
shelf(69,-14,111,14,1.,3)
shelf(-68,-69,67,69,-3.34,4)
# At the arrival court, retain the grade of the roads and lower stairs.
# The crossing pedestrian decks, lower court and stairs are explicit meshes.
shelf(-312,-24,-256,24,-13.4,6)
# East Mall, theatre access and the lower court on the north side of AQ.
shelf(-45,-84,50,-72,-3.86,5)
shelf(70,-12,113,12,.84,3)
shelf(111,-51,265,55,2.12,4)
shelf(130,-67,247,-53,2.12,8)
# Follow the three terraces on the approach to the science blocks.
shelf(72,31,100,72,1.926,3)
shelf(72,60,84,76,-2.217,2)
shelf(104,36,152,64,2.01-2.714*np.clip((Z-40)/7,0,1)-2.39*np.clip((Z-50)/6,0,1)-1.03*np.clip((Z-59)/5,0,1),5)
shelf(120,60,128,68,-5.613,4)
shelf(84,84,104,101,-5.581,7)
shelf(140,84,156,120,-5.666,3)
shelf(160,96,164,116,-2.896-2.769*np.clip((Z-95)/7.2,0,1),4)
shelf(156,116,166,132,-5.614-.718*np.clip((Z-117)/14,0,1),5)
shelf(160,84,169,96,-2.746,5)
# The north path by ASB is nearly four metres below the trees
# on the upper approach. The east entrance joins the same path.
shelf(148,52,242,60,2.063,5)
shelf(156,60,236,72,2.06-4.024*np.clip((Z-61.9)/8.4,0,1),5)
shelf(156,72,236,80,-1.957,5)
shelf(224,77,248,94,-1.91,4)
shelf(172,84,181,100,-1.92,4)
shelf(160,88,172,92,-2.685+.79*np.clip((X-161)/10,0,1),5)
shelf(64,-12,68,12,.75,1)
# Sunken light court between Strand Hall and AQ.
shelf(68,-68,92,-32,-3.31,4)
shelf(-586,-8,-572,8,-13.46,3)
# Lower court within the teaching wings of West Mall.
shelf(-408,-12,-380,20,-10.21,4)
# Keep the terrain triangle by the east window below the lower arcade.
shelf(-376,12,-376,12,-9.6,4)
# Remove the captured surface of the SUB terraces and its bridges.
shelf(-132,22,-78,82,-8.33,7)
shelf(-142,90,-86,117,-13.98,7)
shelf(-84,84,-78,116,-10.05,4)
shelf(-123,-52,-112,-23,-12.61,6)
shelf(-107,-36,-78,-20,-7.94,5)
shelf(-111,-81,-80,-40,-10.92,7)
shelf(-122,-71,-111,-21,-12.64,6)
shelf(-68,-69,67,69,-3.34,4)
# The Halpern walk reaches AQ 2000 below the west terrace. Trim only
# the six terrain vertices under the door and its recessed approach.
approach=(X>=-76)&(X<=-68)&(Z>=-72)&(Z<=-68)
h[approach]=np.minimum(h[approach],-6.31)
# Library service apron. The east lane descends to a recessed loading bay.
shelf(-228,-60,-124,-52,-13.79,5)
shelf(-168,-92,-140,-72,-14.10,6)
shelf(-148,-72,-140,-54,-14.10-1.27*np.clip((Z+73)/12,0,1),4)
# North terrace, sunken garden and steps below the Education Building.
shelf(-24,-101,-8,-76,-7.451,5)
shelf(-4,-96,8,-83,-3.775,3)
# Keep the interpolated ground below the lower theatre gallery and both
# flights. The court and the planter cover the upper walking surfaces.
shelf(-24,-104,-4,-88,-7.451,4)
shelf(-12,-148,8,-116,-7.967,4)
shelf(-8,-152,6,-145,-8.384,4)
shelf(-4,-80,10,-72,-4.15,4)
shelf(-93,-156,-86,-148,-11.809,3)
shelf(-91,-148,-86,-133,-11.77+2.5*np.clip((Z+144)/8,0,1),3)
shelf(-88,-124,-83,-116,-8.693,3)
shelf(-88,-116,-83,-108,-8.71+1.25*np.clip((Z+116)/8,0,1),3)
shelf(40,-160,56,-136,-7.852,9)
shelf(72,-124,84,-112,-4.214,5)
# East Walk climbs from the AQ toward Strand Hall. Keep the 4 m nodes
# under its paving, then blend the lawn into the science terraces.
walk_x,walk_y=zip(*json.loads(Path('src/east-walk.json').read_text()))
promenade=np.interp(X,walk_x,walk_y)
shelf(100,-32,268,16,promenade-.079,12)
# The observatory's marker strip is on a separate level pad.
shelf(108,16,132,32,2.893,6)
shelf(92,16,108,16,2.112+.774*np.clip((X-94)/14,0,1),4)
shelf(156,16,240,36,promenade-.079,16)
shelf(160,36,188,44,4.11,8)
# Rain garden, service lane and clinic court. Use the lower returns in
# the cuts and build the two elevated walks separately above them.
shelf(120,-140,275,-84,-1.021,5)
shelf(192,-72,276,-60,3.017,7)
shelf(92,-68,120,-48,-2.36+.004*(X-96)-.011*(Z+53),5)
shelf(120,-72,144,-56,-.96-1.18*np.clip((128-X)/8,0,1)+.93*np.clip((Z+68)/12,0,1),5)
shelf(148,-72,188,-64,-1.03+3.99*np.clip((X-180)/8,0,1),4)
# North terrace. The last strip above the clinic drops gently east
# from Strand to the landing at the head of the long flight.
shelf(120,-52,176,-32,4.158,4)
shelf(148,-60,176,-56,4.2,4)
shelf(180,-60,192,-32,4.19-1.17*np.clip((X-176-(Z+52)*.55)/16,0,1),4)
shelf(196,-56,252,-32,3.057+1.51*np.clip((Z+60)/28,0,1),8)
shelf(188,-64,192,-64,3.017,4)
# SFU Exchange. Hold the loading lanes level across the wheel tracks.
# The grade falls north toward Blusson and rises again onto East Walk.
exchange=np.interp(Z,[-68,-56,-48,-40,-16,-12,-8,0,8],
                     [3.06,3.72,3.83,3.92,3.92,3.97,3.99,4.01,4.54])
shelf(264,-68,304,8,exchange,12)
# The north sidewalk wraps the east end of the Blusson portico at plaza
# height. Only the bank beyond the building drops to the lower lawn.
shelf(276,-80,292,-72,np.interp(X,[276,280,284,288,292],[2.93,3.19,3.26,3.24,3.13]),4)
shelf(284,-84,292,-84,np.interp(X,[284,288,292],[2.55,3.13,3.07]),4)
# Tie the west platform into the pavement beside the theatre. Keep
# the terrain below the last slab and match its edge on University High.
shelf(252,-48,260,-16,np.interp(X,[252,260],[4.57,4.10])-.87*np.clip((-Z-36)/20,0,1),4)
# SFU Exchange north service lane and the unmarked crossing from Bay 1.
# Hold the lower grade at the retaining wall. The narrow sidewalk above
# it runs diagonally between grid points and has its own walking surface.
lane_x=[248,256,260,264,268,272,276,280,284,288,292,300]
# Keep both wheel tracks at the rear of the articulated bus level.
for z,profile in [
 (-68,[3.02,3.03,3.05,3.06,3.06,3.06,3.06,3.35,3.44,3.46,3.36,3.14]),
 (-64,[3.41,3.58,3.47,3.48,3.44,3.43,3.46,3.5,3.63,3.57,3.43,3.24]),
 (-60,[3.90,3.68,3.56,3.53,3.55,3.58,3.76,3.72,3.70,3.63,3.53,3.35]),
 (-56,[3.96,3.70,3.67,3.77,3.91,3.83,3.82,3.79,3.74,3.66,3.59,3.46]),
 (-52,[4.07,3.90,3.94,3.98,3.86,3.84,3.83,3.80,3.76,3.71,3.64,3.53]),
 (-48,[4.24,4.11,4.09,3.89,3.86,3.85,3.85,3.82,3.79,3.74,3.69,3.56]),
 (-44,[4.40,4.32,4.14,3.90,3.86,3.87,3.85,3.82,3.79,3.75,3.71,3.62]),
 (-40,[4.54,4.51,4.22,3.92,3.92,3.92,3.92,3.92,3.79,3.78,3.76,3.67]),
]:
 shelf(248,z,300,z,np.interp(X,lane_x,profile),4)
shelf(244,-12,272,4,promenade-.079,4)
shelf(244,8,264,32,4.63+.57*np.clip((Z-8)/12,0,1),16)
# Keep the ground beneath the SECB porches at parking grade. The
# walkable landings, stairs and incline are separate surfaces.
shelf(304,128,332,156,np.interp(Z,[128,136,144,156],[-6.96,-7.11,-7.2,-7.2]),6)
shelf(300,136,300,140,-6.4,4)
shelf(336,128,356,156,np.interp(Z,[128,136,144,152,156],[-7.08,-7.23,-7.38,-7.30,-7.21]),8)
# Keep the uphill lawn clear of the ASB bike rack. Cut the bank back
# from the lower walk and the last step by the north doors.
shelf(208,64,220,64,2.06,4)
shelf(160,68,236,68,-1.51,4)
# The east end of the Kinesiology walk meets a steep bank. The two
# landings and the stair across the garden sit on different terraces.
shelf(144,56,144,60,-3.08,4)
shelf(156,88,156,104,-5.67,4)
shelf(160,96,164,104,-2.95-2.82*np.clip((Z-95)/7,0,1),4)
shelf(164,88,168,92,-2.65,4)
# Keep the slopes outside the concrete landings at the science complex.
shelf(112,176,112,180,-10.84,4)
shelf(156,200,160,204,-11.366,4)
shelf(200,212,208,216,-12.052,4)
shelf(216,184,221,187,-9.246,4)
# The west walk at South Sciences runs along a shelf above the road.
# Follow the four landings, leaving the actual treads to shrum.js.
west_walk=np.interp(Z,[184,188,192,196,200,204,208,212,216,220],
                      [-15.01,-15.1,-14.94,-14.79,-14.54,-14.42,-14.47,-16.38,-17.14,-17.76])
shelf(-124,184,-112,220,west_walk-.14*np.clip((-X-120)/4,0,1),8)
shelf(-128,212,-128,220,np.interp(Z,[212,216,220],[-16.63,-17.18,-17.86]),4)
shelf(-128,224,-116,232,np.interp(Z,[224,228,232],[-19.22,-19.77,-19.96]),8)
# The east TASC 1 doors sit in a small court below Science Road.
# Keep the ground below the first tread and join the lane to the south.
shelf(284,192,292,200,-11.96,4)
shelf(296,192,296,196,-10.51,4)
shelf(296,200,296,200,-10.92,4)
shelf(300,196,300,196,-10.46,4)
shelf(300,200,300,200,-10.73,4)
shelf(288,204,292,204,-11.91,4)
# The small east vestibule meets the curved walk under the trees.
shelf(140,188,144,192,-9.8,4)
shelf(144,196,144,196,-9.99,4)
shelf(148,192,148,192,-9.94,4)
# At TASC 2 the south walk stays level to the east of the stairs.
shelf(52,228,64,232,-14.69,4)
shelf(52,236,60,236,-14.88,4)
shelf(52,240,60,244,-15.84,4)
shelf(64,236,64,236,-14.71,4)
shelf(68,236,68,236,-14.82,4)
shelf(72,236,72,236,-14.94,4)
# The two pedestrian walks meet the grade at the Dining Commons end.
# Blend back into the residence hillside before the visitor driveway.
shelf(-580,-28,-552,28,-8.55-.88*np.clip((X+576)/24,0,1),16)
# Tie the lowest flight into the ground beside the west gym. Keep the
# middle landing open to the south path by Shell House.
shelf(-516,32,-512,40,-15.33,8)
shelf(-524,36,-520,36,-12.53,8)
shelf(-516,32,-512,40,-15.33,4)
# The service lane is seven steps below the residence approach.
shelf(-488,-36,-484,-32,-13.62,4)
shelf(-504,-36,-492,-32,-12.54,4)
h=np.round(h*100).astype('<i2');h.tofile('public/height.bin')
import sys
if '--height' in sys.argv:sys.exit()
def alt(x,z):return float(map_coordinates(h,[[(z+640)/4],[(x+1500)/4]],order=1)[0]/100)
B=[];D={}; area=[];roads=[];wood=[];blocked=[];labels=[];water=[];pitches=[]
for p,t,i in polys:
 if not domain.intersects(p) or p.area<.2:continue
 if 'building' in t and t['building']!='no':
  for part in sh.get_parts(p):
   if part.area<.5:continue
   q=part.simplify(.17);x,z=q.centroid.coords[0]
   if not domain.contains(q.centroid):continue
   data=[i,t.get('name',''),t['building'],int(float(t.get('building:levels','0').split(';')[0])),rings(q),round(alt(x,z),1)]
   B.append(data)
   if t['building']!='roof':blocked.append(q.buffer(1))
 if p.area<4:continue
 if p.centroid.distance(Point(0,0))<70 and p.area<22000:
  if p.geom_type=='Polygon':D[i]=rings(p)
  continue
 q=p.intersection(domain)
 k=t.get('landuse') or t.get('natural') or t.get('leisure')
 if k in ['wood','forest','tree_row','scrub']:wood.append(q);area.append((0,q,'#426344'))
 if k in ['grass','meadow','garden','park','grassland','village_green']:area.append((2,q,'#85a253'))
 if k in ['water','pond','basin']:water.extend([rings(j) for j in sh.get_parts(q) if j.area>2]);area.append((2,q,'#508788'));blocked.append(q)
 if k=='playground' and i in ['479981869','628379285']:
  area.append((3,q,'#be9766'))
 if i in ('32528062','1091325198'):
  area.append((3,q,'#9d9b90' if i=='32528062' else '#497354'))
 if k in ['pitch','track']:
  sport=t.get('sport','')
  pitches.append([i,sport,list(np.array(p.bounds).round(2)),rings(q.simplify(.12))])
  color={'basketball':'#707b7b','tennis':'#445963','roller_hockey':'#525659',
         'running':'#b76251','batting_cage':'#56604b'}.get(sport,'#517959')
  if t.get('surface')=='gravel':color='#a39c86'
  area.append((4 if k=='pitch' else 3,q,color));blocked.append(q)
  if sport=='softball':
   # Red warning track along the outfield fence. The arc of the infield
   # joins the two straight foul lines in front of the dugouts.
   outside=q.boundary.intersection(box(-712,142,-640,210))
   area.append((5,q.intersection(outside.buffer(2.65)),'#a35948'))
   infield=box(-712,141,-688,166).buffer(8).intersection(q)
   area.append((5,infield,'#bf9472'))
 if t.get('amenity')=='parking' or k=='parking':area.append((3,q,'#888587'));blocked.append(q)
 if t.get('area')=='yes' and t.get('highway'):area.append((4,q,'#bbb7ab'));blocked.append(q)
 if t.get('amenity')=='fountain':area.append((4,q,'#76a1a3'))
seen_roads=set()
for i,(a,t) in ways.items():
 k=t.get('highway')
 if not k or k in ('platform','construction','corridor') or t.get('area')=='yes' or any(x is None for x in a):continue
 # Both Science Road and its footpath stay at grade below the glazed
 # walkway. Leave the other tunnels out of the ground texture.
 if t.get('tunnel')=='yes' and i not in ('996770191','1575254450'):continue
 line=LineString(a).intersection(domain)
 if line.is_empty:continue
 typ=0 if k in ('steps','footway','path','pedestrian','cycleway','track') else (1 if k=='service' else 2)
 w=([2.1,4.5,7.6][typ] if k!='pedestrian' else 5.4)
 if k=='path':w=1.3
 if 'lanes' in t and t['lanes'].isdigit():w=max(w if not t.get('oneway') else 4,int(t['lanes'])*3.35)
 try:w=float(t['width'])
 except:pass
 for q in sh.get_parts(line):
  if q.length<.3:continue
  q=q.simplify(.14)
  # Stacked ways sometimes project to the same path on the flat map.
  points=tuple(map(tuple,np.array(q.coords).round(1)))
  road=(typ,w,points,t.get('name',''),t.get('oneway')=='yes')
  if road in seen_roads:continue
  seen_roads.add(road)
  roads.append(road)
  blocked.append(q.buffer(w/2+1.1))
# SFU walk survey 84 turns off the south sidewalk and goes round
# the steps. Survey 224 uses the drive below the east landing. It
# joins Science Road without a marked pedestrian crossing.
for width,points in [
 (2.4,[(87.1,246.4),(83.1,240.8),(77.3,238.2),(70,236.3),(63.6,235.4),(63.4,227)]),
 (3.2,[(56.4,245.1),(56.4,234.7),(63.6,234.7)]),
 (3.1,[(294.4,195.7),(287.8,195.4)]),
 (3.5,[(291.9,195.5),(291.9,198),(292.9,202.9),(294.8,207.4)])]:
 roads.append((0,width,points,'',False))
 blocked.append(LineString(points).buffer(width/2+1.1))
save('campus',dict(b=B,paths=roads,court=D,sport=pitches,water=water))
# Vector-colour terrain with painted road verges, lanes and baked contact shading.
scale=3;size=(2680*scale,1600*scale)
im=Image.new('RGB',size,'#829659');dr=ImageDraw.Draw(im)
def pixel(a):return [(round((x+1500)*scale),round((z+640)*scale)) for x,z in a]
def fill(p,c):
 for v in sh.get_parts(p):
  if v.geom_type=='Polygon':
   dr.polygon(pixel(v.exterior.coords),fill=c)
   for hole in v.interiors:dr.polygon(pixel(hole.coords),fill='#88975e')
for _,q,c in sorted(area,key=lambda x:x[0]):fill(q,c)
im.resize((5360,3200),Image.Resampling.LANCZOS).save('public/ground.webp',quality=93)
for typ in [0,1,2]:
 for border in [1,0]:
  for j,w,a,_,oneway in roads:
   if j!=typ:continue
   v=pixel(a);u=round((w+(.7*border if j else .23*border))*scale)
   c=(['#8f8a73','#b6afa1','#c5c0b5'] if border else ['#c3bdb0','#737275','#646569'])[j]
   dr.line(v,fill=c,width=u,joint='curve')
   for x,y in (v[0],v[-1]):dr.ellipse((x-u/2,y-u/2,x+u/2,y+u/2),fill=c)
for typ,w,a,name,oneway in roads:
 if typ==2 and w>=6 and name and not oneway:dr.line(pixel(a),fill='#d8b472',width=1)
for row in B:
 if row[2]!='roof':fill(Polygon(row[4][0],row[4][1:]),'#908a7c')
im.resize((5360,3200),Image.Resampling.LANCZOS).save('ref/cartography.webp',quality=93)
# Scatter only on mapped vegetation or unpaved ground. Keep mapped individual trees.
forest=unary_union(wood);sh.prepare(forest)
def trees():
 out=[]
 for j in r.findall('node'):
  if tags(j).get('natural')=='tree':
   x,z=nodes[j.get('id')]
   if -1400<x<1080 and -600<z<900:out.append([round(x,1),round(z,1),round(rng.uniform(4,10),1),0])
 blocked.extend([box(-95,-69,76,72),box(-326,-23,-90,25),box(-500,76,-300,182)])
 mask=unary_union(blocked);sh.prepare(mask)
 for step,inside in [(10,True),(23,False)]:
  z,x=np.mgrid[-630:950:step,-1490:1170:step]
  x=x.flatten()+rng.uniform(-.46,.46,x.size)*step;z=z.flatten()+rng.uniform(-.46,.46,z.size)*step
  valid=(sh.contains_xy(forest,x,z)==inside)&(~sh.contains_xy(mask,x,z))
  if not inside:valid&=(rng.random(len(x))<.48)
  for a,b in zip(x[valid],z[valid]):
   ht=rng.uniform(12,28) if inside else rng.uniform(5,12)
   out.append([round(a,1),round(b,1),round(ht,1),int(rng.random()<(.71 if inside else .26))])
 return [v for v in out if not(-74<v[0]<74 and -73<v[1]<73)]
T=trees();save('trees',T);print('trees',len(T),'buildings',len(B),'paths',len(roads))
