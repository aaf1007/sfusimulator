"""Fixed seating. Coordinates are in the room's own frame, facing the platform."""
from math import sqrt,asinh
from shapely.geometry import Polygon

def images():
 # SFU ITS drawing, 293 drawing units across the surveyed 24.13 m house.
 # Treat the middle block and the side blocks as separate arcs. Each row
 # includes two or three runs of seat centres, independent of the riser.
 scale=24.13/293
 depths=[170,180,190.5,201,213.5,224,233.5,244,254,264,274.5,284.5,295,305,315.4]
 origin=[174.8,184.8,194.2,204.5,214.7,225.2,234.6,245,254.9,265,275.1,285.1,295.7,305.3,315.4]
 curve=[353,334,301,288,274,266,248,236,225,214,204,195,191,179,174]
 outside=[88.6,92.7,100,105.3,115.5,123.9,124.4,125.3,125.6,125.8,126.3,126.3,126.4,126.4,126.2]
 first=[63.8,64.4,65.6,65.5,65.4,65.6,65.8,66,66,66,66.3,66.3,66.3,66.5,66]
 count=[5,5,6,7,9]+[10]*10
 arcs=[]
 for j,y in enumerate(depths):
  u,v=first[j]*scale,outside[j]*scale
  banks=[[-v,-u,count[j]],[-42*scale,42*scale,13],[u,v,count[j]]]
  if j==14:banks=[[-125*scale,-104*scale,4],banks[-1]]
  arcs.append([round((y-80.32)*scale,3),[.0105,round(curve[j]*.00001/scale,6),round((origin[j]-y)*scale,4)],[[round(x,3),round(w,3),n] for x,w,n in banks]])
 return arcs

def depth(row,x):
 z,k,banks=row
 if len(k)==1:return z-k[0]*x*x
 kc,ks,d=k
 x=abs(x)
 if x<=3.6:return z-kc*x*x
 if x>=5.15:return z+d-ks*x*x
 t=(x-3.6)/1.55
 return z-kc*3.6**2*(1-t)+(d-ks*5.15**2)*t

def threshold(arcs,j,x):
 return (depth(arcs[j-1],x)+depth(arcs[j],x))*.5

def risers(arcs):
 contours=[[(-26,-30),(26,-30)]]
 for j in range(1,len(arcs)):
  contours.append([(i*.4,threshold(arcs,j,i*.4)) for i in range(-33,34)])
 contours.append([(-26,60),(26,60)])
 return [Polygon(a+b[::-1]).buffer(0) for a,b in zip(contours,contours[1:])]

# SFU's wide-angle lectern and rear photographs supply the bank divisions,
# entry landings and cross aisles. Pitch, curvature and row offsets are fits
# to the 2024 walls, not measurements of the individual pieces of furniture.
def fixed(counts,wings,front,spacing,pitch,aisle,start,end,centre=0,landing=0):
 result=[]
 for j,(n,outer) in enumerate(zip(counts,wings)):
  k=round(start+(end-start)*j/(len(counts)-1),5)
  depth=round(front+j*spacing+(.52 if landing and j>=landing else 0),3)
  def place(s):
   # Invert arc length so the seat modules have a constant real width.
   x=s
   for _ in range(4):
    slope=2*k*x
    scale=sqrt(1+slope*slope)
    x-=.5*(x*scale+asinh(slope)/(2*k)-2*s)/scale
   return x
  centre_half=(n-1)*pitch/2
  edge=place(centre_half)
  banks=[[centre-edge,centre+edge,n]]
  if outer:
   # Allow room to turn at changes in the number of seats in a run.
   half=max(centre_half,max((size-1)*pitch/2-.084*abs(j-i) for i,size in enumerate(counts)))
   inner=place(half+pitch+aisle)
   last=place(half+pitch*outer+aisle)
   banks=[[centre-last,centre-inner,outer],*banks,[centre+inner,centre+last,outer]]
  result.append([depth,[k],[[round(a,3),round(b,3),n] for a,b,n in banks]])
 return result

def layout(b,i):
 if b=='RCB' and i=='7200':return images()
 if b=='WMC' and i=='3520':
  # The two initial contours are the raised front landing. A central rail
  # separates that landing from the instructor floor, with stairs on either side.
  return [[3.506,[.011],[]],[4.326,[.011],[]]]+fixed([14]*10,[4,5,6,6,6,6,6,6,6,6],5.538,.987,.583,1.183,.013,.009)
 if b=='WMC' and i=='3260':
  return [[3.93,[.032],[]]]+fixed([8,9,10,11,12,13,13],[2,3,4,5,6,6,3],4.784,1.044,.574,1.112,.033,.021)
 if b=='WMC' and i=='3210':
  # Two curved banks with a centre stair and a split in each writing counter.
  return [[4.911,[.067],[[-3.982,-1.088,5],[1.088,4.062,5]]],
   [6.338,[.057],[[-4.971,-1.061,6],[1.061,5.078,6]]],
   [7.754,[.052],[[-5.495,-1.012,7],[1.012,6.215,8]]],
   [9.237,[.052],[[-3.662,-1.011,5],[1.011,6.695,9]]]]
 if b=='ETA':
  if i=='3181':return fixed([16,15,15,15,15,15,14,14],[4,5,6,6,7,8,9,10],4.657,.919,.523,1.051,.023,.014)
  if i=='3182':return fixed([16,15,15,15,14,14,14,14,14],[4,5,6,6,7,7,8,9,9],4.87,.912,.523,1.075,.023,.014)
  if i=='K9500':return fixed([13,13,13,12,12,12,11,11],[3,4,4,5,5,5,5,5],3.998,1.014,.551,1.168,.014,.01)
 if b=='SCB' and i in ('B9200','B9201'):
  return fixed([11,12,13,14,14,14,14,14,14,14,13,13,12,11,10],[3,4,5,5,5,6,6,6,6,6,4,4,4,4,3 if i=='B9200' else 2],4.97,1.024,.544,1.253,.038,.021,landing=10)
 if b=='SCC':
  if i=='C9001':return fixed([14,15,16,16,16,16,16,16,16,16,16,16,16,15,14,14,14],[4,5,6,7,8,8,9,9,9,9,9,8,6,6,6,6,6],4.882,1.032,.548,1.225,.034,.017,landing=11)
  if i=='C9002':return fixed([9,9,10,10,10,10,10,10,9,9,9],[4,4,5,5,6,6,6,3,2,2,2],3.852,.956,.527,1.059,.023,.012,centre=.785,landing=7)
  if i=='C9000':return fixed([8,9,9,9,9,9,9,9],[0,1,2,2,1,1,1,0],3.369,.978,.547,1.095,.031,.014,landing=4)

# Shrum's door landings are midway up the raked houses. In the three large
# theatres, narrow side passages connect the concourse to that landing.
# For each, record row at entry height, then the inner x and v of the side
# passage. Match the same rectangles in the walking engine and auditorium.
entries={'B9200':(10,7.705,13.815),'B9201':(10,7.705,13.815),
 'C9001':(11,9.776,14.587),'C9002':(7,None,None),'C9000':(4,None,None)}

# Two entrances are visible in the lecturer views.
# Fit each to a straight part of the room wall next to the public corridor.
def upper_doors(room,wall,other,halls):
 from math import sin,cos,atan2,hypot
 from shapely.geometry import Point,LineString
 from shapely.ops import nearest_points
 a,b,angle=room['fit'][:3];s=sin(angle);c=cos(angle)
 destinations={'3181':[(-4.72,14),(4.8,14)],'3182':[(-5,13.89),(5,13.89)],
  'K9500':[(7.95,13.32),(-7.03,15.19)],'B9200':[(8.86,21.55),(-8.86,21.55)],
  'B9201':[(-8.86,21.55),(8.86,21.55)],'C9001':[(-10.98,24.45),(10.98,24.45)],
  'C9000':[(5.82,7.22),(-5.85,7.22)],'C9002':[(-5.82,10.55),(7.42,10.55)],
  '7200':[(7.78,20.88),(-7.78,20.88)],
  '10081':[(-5.985,17.576),(5.996,17.576)],
  '10041':[(-4.984,12.397),(4.984,12.397)],
  '9660':[(-4.106,12.719),(4.106,12.719)],
  '3520':[(-6.165,18.826),(5.93,18.826)],
  '3210':[(9.26,4.14),(-4.006,11.803)],
  '8100':[(-3.719,12.37),(3.724,12.37)]}
 # The seven flat theatres each have a single leaf at either end of the
 # shallow rear lobby. The wall between them contains the booth and screens.
 flat=room['b']=='AQ' and room['type']=='theatre'
 if flat:
  u=room['fit'][3]*.5-.71
  destinations[room['id']]=[(-u,room['fit'][4]),(u,room['fit'][4])]
 result=[]
 for u,v in destinations.get(room['id'],[]):
  x=a+u*c+v*s;z=b-u*s+v*c
  best=None
  for (px,pz),(qx,qz) in zip(wall.exterior.coords,list(wall.exterior.coords)[1:]):
   length=hypot(qx-px,qz-pz)
   if length<1.485:continue
   rx=(qx-px)/length;rz=(qz-pz)/length
   w=.529 if flat or room['id'] in ('C9000','C9002','9660','3520','3210','8100') else min(.87,.45*length)
   along=max(w+.048,min(length-w-.048,rx*(x-px)+rz*(z-pz)))
   dx=px+rx*along;dz=pz+rz*along
   error=hypot(dx-x,dz-z)
   if error>.98 or best and error>=best[0]:continue
   nx,nz=-rz,rx
   if wall.contains(Point(dx+.18*nx,dz+.18*nz)):nx,nz=-nx,-nz
   landing=Point(dx+nx*1.22,dz+nz*1.22)
   target=nearest_points(landing,halls)[1]
   if landing.distance(target)>2.8:continue
   strip=LineString([(dx-nx*.21,dz-nz*.21),landing.coords[0],target.coords[0]]).buffer(w+.334,quad_segs=4)
   if other.intersection(strip).area>.018:continue
   best=(error,[round(dx,2),round(dz,2),round(atan2(nx,nz),5),round(w,2)],strip)
  if best and (not flat or best[0]<.31):result.append(best[1:])
 return result
