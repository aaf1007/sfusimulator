"""Room outlines are in SFU's 2024 GIS layer. Doorways and furniture are inferred."""
from geo import *
import fans
from classplans import catalog
from shapely.ops import nearest_points,unary_union
from collections import defaultdict
from shapely.affinity import affine_transform
import networkx as nx
data=json.load(open('ref/sfu.json'))+json.load(open('ref/student.json'))
public_levels=set('AQ-02 AQ-03 AQ-04 AQ-05 AQ-06 ASB-08 ASB-09 ASB-10 BLU-100 BLU-200 BLU-300 DAC-100 DC-1000 DC-200 DC-3000 DFA-01 DFA-02 DFA-03 DIS1-2000 DIS1-3000 EDB-01 EDB-02 EDB-03 FPGH-100 FPGH-1000 GAM-1000 HAL-01 LDC-0 LDC-00 LDC-01 LDC-02 LDC-03 LDC-04 LIB-01 LIB-02 LIB-03 LIB-04 LIB-05 LIB-06 LIB-07 MBC-00A MBC-00B MBC-01 MBC-02 MBC-03 MBC-04 RCB-06 RCB-07 RCB-08 RCB-09 SCB-01 SCB-02 SCB-03 SCC-01 SCC-02 SCC-03 SCK-02 SCK-03 SCP-03 SECB-100 SH-01 SH-02 SH-03 SSB-02 SSB-03 SUB-1000 SUB-2000 SUB-3000 SUB-4000 SUB-5000 SWH-100 SWH-200 TASC1-7000 TASC2-7000 TASC1-8000 TASC1-9000 TASC2-6000 TASC2-8000 TASC2-9000 SSB-01 SSB-04 SCK-01 SCK-05 SCP-01 SCP-02 TC-03 WMC-01 WMC-02 WMC-03 WMC-04 WMC-05'.split())
venues={
 'SH-02':{'202':('Strand Hall lounge','SH 202 Strand Hall public lounge seating',[150.251,-21.303,-1.571,-.12])},
 'WMC-02':{'2800':('Math West','WMX WMC 2800 Math West Mathematics Community Zone tables TA study mathematical expressions',[-322.66,8.261,.116,-.031])},
 'TC-03':{'3000':('Rotunda study lounge','TC3000 3000 Transportation Centre Rotunda lounge study atrium',[-280.431,-8.861,-2.868,.082])},
 'LIB-05':{'5102':('Silent study · LIB 5102','LIB5102 5102 study silent library quiet desks',[-140.988,-36.332,.012,-.076])},
 'LIB-06':{'6003':('Silent study · Level 6','LIB6003 6003 silent study quiet library desks stacks',None)},
 'LIB-07':{'7100':('Special Collections and Rare Books','LIB7100 7100 Bennett Library rare books archives',[-190.193,-30.402,3.069,-.077]),
  '7030':('Research Commons','LIB7030 7030 graduate research commons workstations 7th floor',[-139.018,-28.613,-1.506,-.075])},
 'MBC-01':{'1010':('Textbooks','SFU Bookstore course materials MBC1010 books',[-214.724,49.28,1.809,-.047])},
 'MBC-02':{'2100':('SFU Bookstore','MBC2100 Spirit Shop clothing merchandise apparel books',[-214.017,38.955,.025,-.061]),
  '2350':('MBC Food Court','MBC2350 Lunch dining Grill Master CoCo Tea Big Hot Mad Chicken',[-149.012,77.687,.059,.019])},
 'MBC-03':{'3900':('Spirit Shop Showcase','MBC3900 SFU Bookstore showcase apparel clothing Convocation Mall',[-185.115,28.49,.102,-.113])},
 'AQ-03':{'3148':('AQ 3148','Computer lab printing photocopy printers card machine 3148',[52.239,-17.52,-3.078,-.07])},
 'EDB-02':{
   '8515':('Education Hub','EDB 8515 Education Hub study lounge tables',[32.163,-113.761,1.978,-.078]),
   '8620':('Learning Hub','EDB 8620 Learning Hub study lounge tables',[47.589,-116.552,-1.977,-.109])
 },
 'EDB-01':{'7550':('Wellness Education Hub','EDB 7550 gymnasium education movement', [37.753,-86.405,1.783,.041])},
 'DC-200':{'2021':('Dining Commons · Main hall','Dining food cafeteria dinner lunch',[-597.25,10.88,1.231,.048]),'201':('Dining hall · South','Dining hall annex seats',[-616.98,28.63,-1.611,-.062])},
 'DC-3000':{'3009':('Dining Commons · Mezzanine','Dining Commons loft balcony',[-599.511,-2.111,2.034,-.163])},
 'LDC-00':{'0-01':('West Gym','Performance basketball court West Gymnasium varsity',[-476.62,52.91,1.133,.032]),'088':('Fitness Centre','Fitness mezzanine entrance weight room cardio LDC088',[-430.354,63.098,1.503,-.082]),'091':('West Gym annex','Gymnasium',None)},
 'LDC-01':{'104':('East Gym','East Gymnasium basketball volleyball badminton',[-388.96,25.09,2.751,.085]),'130':('Central Gym','Central Gymnasium indoor sports basketball volleyball',[-450.34,26.69,-2.34,.061]),'105':('Aquatic Centre','Swimming pool diving lanes dive tank',[-345.04,24.98,2.974,.023]),'1-07':('West Gym balcony','Spectator seating',[-491.21,31.407,-3.118,-.315]),'191':('Gym annex','Gymnasium',None)},
 'LDC-0':{'80':('Fitness Centre · Weights','Weight room gym exercise cardio treadmills',[-422.14,66.971,1.524,.041]),'8':('High Performance Centre','HPC activity studio strength training weights barbells Gymnasium',[-434.72,39.51,.07,-.1])},
 'LDC-02':{'204':('Pool balcony','Aquatic Centre spectator seats',[-364.35,32.64,-1.948,-.214])}
}
out={}; levels=defaultdict(list); meta={};aliases={}
# The campus frame differs by a fraction of a degree from the survey grid.
def convert(points):
 a=np.array(points)-[506071.7,5458466.3]
 ang=.22682
 return a@[[math.cos(ang),-math.sin(ang)],[-math.sin(ang),-math.cos(ang)]]
def parts(p):
 return [x for x in sh.get_parts(p) if x.geom_type=='Polygon' and x.area>.12]
def clean(p):
 return p.buffer(0).simplify(.094,preserve_topology=True)
def coords(r):return np.round(r.coords,2).tolist()
def rings(p):return [coords(r)[:-1] for r in [p.exterior,*p.interiors]]
def numbers(*a):return np.round(a,2).tolist()
def center(p):
 a=sh.maximum_inscribed_circle(p,tolerance=.08)
 return numbers(*a.coords[0])
types={'Theatre':'theatre','Lecture Theatre':'theatre','Seminar':'seminar','Classroom':'class','Computer Laboratory':'lab'}
# Drop-in workshops listed by Mathematics. The lab codes in the plan
# otherwise exclude these from the general teaching-room collection.
workshops={
 '4110':('Calculus Workshop',22.38,64.77,-1,17.677,7.028,[23.186,66.012,2.001]),
 '4135':('Applied Calculus Workshop',3.45,61.93,1,-.61,5.751,[4.49,60.475,1.011]),
 '4145':('Algebra Workshop',-8.947,62.04,1,-12.481,5.034,[-7.01,60.475,1.089])
}
types.update({'Math Workshop':'workshop','Teaching Laboratory':'learning','Private Study':'single','ISC Lounge':'study','Meeting Room':'meeting','Group Study':'group','Music Studio':'music','Game Lounge':'gaming','Ballroom':'ballroom','Dance Studio':'dance'})
# Preserve wall returns, narrow piers and curved corners in the walkable rooms.
# Use a smoother copy for locating long walls, fitting desks and joining halls.
def precise_rings(p):
 return [np.round(r.coords,3).tolist()[:-1] for r in [p.exterior,*p.interiors]]
room_outlines={}
tanks=[]
# Match the level buttons on the two Lorne Davies passenger elevators.
ldc_levels={'0':'0','00':'00','01':'100','02':'200','03':'300','04':'400'}
for f in data:
 t=f['attributes'];b=t['bl_abbr'];l=t['fl_id'];i=t['rm_id'];typ=t['rm_type']
 if not f.get('geometry'):continue
 # A shared concourse joins the AQ with the teaching theatres along its east and south sides.
 zone='AQ-03' if b in ['SCB','SCC','SCP','SCK','ETA','ECC'] and t['ref_lvl']=='11' and l!='05' else b+'-'+l
 raw=sh.symmetric_difference_all([Polygon(convert(a)).buffer(0) for a in f['geometry']['rings']])
 p=clean(raw)
 if p.area<.6:continue
 # Ground-level water polygons fit the openings in the deck above.
 # Draw them together on the walkable pool deck, never as extra rooms.
 if b=='LDC' and i in ('POOL1','POOL2'):
  tanks.append([i,rings(p)]);continue
 if b=='LDC' and i=='105':p=Polygon(p.exterior)
 if b=='SUB' and i=='5000':typ='Ballroom'
 if b=='SUB' and i=='3110':typ='Student Lounge'
 if b=='SUB' and i=='3100':typ='Welcome desk'
 if b=='LIB' and i=='3001':typ='Service desk'
 if b=='SUB' and i=='2400':typ='Game Lounge'
 if b=='LIB' and l=='02' and typ=='Library Study Area' and p.area<35:typ='Group Study'
 if b=='LIB' and l in ('05','07') and typ=='Library Study Area' and p.area<16:typ='Private Study'
 # AQ 3144 is a refitted lounge. The two teaching labs at AQ 3148
 # are enclosed, but the L-shaped common computer / printing area is open.
 if b=='AQ' and i in workshops:typ='Math Workshop'
 if b=='AQ' and i=='3144':typ='ISC Lounge'
 if b=='AQ' and i=='3148':typ='Public Study Area'
 if b=='EDB' and i=='8515':typ='Public Study Area'
 if typ in types:
  room_outlines[b,i]=max(parts(raw),key=lambda part:part.area)
 levels[zone].append((b,i,typ,p))
 aliases[(b,i)]=[t.get('sims_building') or b,t.get('sims_room') or i]
 if b==zone.split('-')[0]:
  meta[zone]=(t['bl_name'],ldc_levels[l]+' Level' if b=='LDC' else t['fl_name'])
# 2113.1 is a 1.95 m² ancillary footprint tucked into the corner of
# GIScience Lab 2. Include the footprint with the room it serves.
aq=levels['AQ-02']
annex=next(p for b,i,t,p in aq if b=='AQ' and i=='2113.1')
levels['AQ-02']=[(b,i,t,clean(p.union(annex).buffer(.114,join_style=2).buffer(-.114,join_style=2)) if b=='AQ' and i=='2113' else p) for b,i,t,p in aq if not (b=='AQ' and i=='2113.1')]
# The two parts of Diamond Auditorium meet along the section through the
# raked seating. Display that full outline from both entrance levels.
auditorium=room_outlines['DFA','200'].union(room_outlines['DFA','300'])
room_outlines['DFA','200']=room_outlines['DFA','300']=auditorium
# Bridge the 20 cm partition into the 2113.1 ancillary footprint.
lab=room_outlines['AQ','2113'].union(room_outlines['AQ','2113.1'])
room_outlines['AQ','2113']=lab.buffer(.114,join_style=2).buffer(-.114,join_style=2)
# Test long, exterior wall segments against the corresponding footprint.
# Glazing, sill dimensions and individual floor heights are estimates.
shells=[(id,Polygon(p[0],p[1:]).buffer(0),base) for id,name,t,stories,p,base in json.load(open('public/campus.json'))['b'] if t not in ('roof','bridge')]
vertical={'HAL-01':-8.82,'SUB-1000':-13.7,'SUB-2000':-9.85,'SUB-3000':-6,'SUB-4000':-2,'SUB-5000':2.27,'LIB-02':-8.9,'AQ-05':6.77,'AQ-06':10.35,'WMC-01':-12.53,'WMC-02':-9.35,'WMC-03':-6.03,'BLU-100':-.26,'BLU-200':3.39,'BLU-300':7.01,'SWH-100':-.46,'SWH-200':3.3,'EDB-01':-7.16,'EDB-02':-3.8,'EDB-03':-.24,'ASB-08':-3.73,'ASB-09':-.36,'ASB-10':3.18,'SECB-100':-6.45,'TASC1-7000':-9.33,'TASC2-7000':-10.75}
# The FAS classroom views show glass behind the end bank of desks.
# Set the clipping plane just beyond the coarser exterior model. The
# corridors and lower light wells sit inside the old overall footprint.
def teaching_window(p,b,i,z):
 west = b=='WMC'
 if west:
  offsets={'2260':1.17,'2268':1.16,'2501':1.28,'2521':17.86,
           '2523':17.83,'3251':1.94,'3517':1.89,'3535':8.62}
  elev=(-9.35 if z=='WMC-02' else -6.03)
  side=1 if i not in ('2501','3517') else -1
 else:
  offsets={'5100':7.29,'6100':5.86,'5125':11.91,'6125':16.41,
           '6136':4.34,'7101':6.37,'7102':6.37,'7105':12.1,
           '8104':6.28,'8105':6.28,'8106':6.28}
  elev={'RCB-06':-10.51,'RCB-07':-7.14,'RCB-08':-3.76}.get(z)
  side=1
 if i not in offsets:return
 x,z1,e,z2=p.bounds
 edge=x if side>0 else e
 # Keep glazing on an exterior edge. Avoid narrow entrance recesses at
 # the ends of the two-tier seminar rooms.
 ends=[v for u,v in p.exterior.coords if abs(u-edge)<.39]
 lo,hi=min(ends),max(ends)
 if i=='2523':hi=lo+6.38
 span=min(7.37,hi-lo-.473)
 if span<2.66:return
 h=1.818 if west else 1.669 if i in ('5100','6100') else 1.958
 direction=math.pi*.5*side-(.0062 if west else 0)
 return [round(edge+side*.071,3),round((lo+hi)*.5,3),round(direction,5),round(span,3),offsets[i],elev,1.802,h]
def window(p,b,i,z,door,fit,adjacent):
 if b in ('WMC','RCB'):
  teaching=teaching_window(p,b,i,z)
  if teaching:return teaching
 # Small perimeter study bays look out over Convocation Mall or
 # along the long axis of the library. The window widths are estimated.
 if z=='LIB-05' and p.area<8:
  ox,oz,yaw=fit[:3]
  side=abs(math.sin(yaw))>.8
  return [*numbers(ox-.18*math.sin(yaw),oz-.18*math.cos(yaw)),yaw,1.34,3.33 if side else 8.39,2.74,1.766,1.706]
 if b=='HAL':
  if i=='126':return [-103.95,-49.49,1.570796,16.89,1.97,-8.839,1.51,2.727]
  if i=='114':return [-101.77,-75.539,.79539,11.96,2.626,-8.839,1.389,2.522]
  if i=='111':return [-89.64,-72.34,-1.570796,3.881,1.712,-8.839,1.682,2.111]
  if i=='123':return [-89.64,-50.23,-1.570796,3.938,1.717,-8.839,1.682,2.111]
 if b=='SUB' and i=='5000':return [-111.51,25.51,0.,26.62,1.42,2.28,2.74,4.36]
 # These roof overhangs extend past the footprint of the classroom.
 if b=='SECB' and i=='1014':return [339.914,130.709,0,10.17,4.954,-6.45]
 if b=='SWH' and i=='10051':return [168.333,-83.56,0,8.224,2.086,3.3]
 # The long, recessed end walls are the glazed bays in both
 # classrooms. The extremely narrow returns at the corners are solid.
 if b=='WMC' and i in ('2200','2202'):
  return [-325.754 if i=='2200' else -325.822,-7.403 if i=='2200' else 4.121,-1.57693,7.87,2.269,-9.35,1.607,2.368]
 if b=='WMC' and i=='3531':return [-446.794,-12.811,-.00615,7.515,1.262,-6.03,1.797,1.755]
 if b=='WMC' and i in ['2507','3255','3511','3513','3515','3533']:
  # The old classrooms have glass onto the open courts of West Mall.
  facing=1 if i in ['3255','3533'] else -1
  ii=p.bounds;xx=ii[0 if facing==1 else 2]
  zs=[v for x,v in p.exterior.coords if abs(x-xx)<.29]
  if len(zs)>1 and max(zs)-min(zs)>3:
   extent=min(6.31,max(zs)-min(zs)-.52)
   offset=4.3 if i not in ['3533','2507'] else (9.71 if i=='3533' else 1.41)
   return [round(xx+.04*facing,2),round((min(zs)+max(zs))*.5,2),round(facing*math.pi/2-.00615,5),round(extent,2),offset,(-9.35 if z=='WMC-02' else -6.03)]
 # Side windows and clerestories in the photographed lower classrooms.
 # The inferred clearance ends just beyond the modeled outer shell.
 if b=='AQ' and i in ('4135','4145'):
  return [.226 if i=='4135' else -12.512,54.779,0,9.97 if i=='4135' else 10.44,.623,2.08,1.603,2.444]
 if b=='AQ' and i in ('4115','4125'):
  return [15.348 if i=='4115' else 9.685,54.779,0,5.395 if i=='4115' else 4.937,.623,2.08,1.603,2.444]
 if b=='AQ' and i=='2120':return [-18.139,-73.191,0,4.748,2.232,-5.973,1.571,2.352]
 if b=='AQ' and i in ('4110','4120','4130','4140','4150'):
  x,z0,x1,z1=p.bounds
  clerestory=i!='4150'
  return [round((x+x1)/2,3),round(z1-(.747 if i=='4130' else .121),3),3.141593,round(x1-x-1.492,3),4.87,2.08,2.214 if clerestory else 1.676,.839 if clerestory else 2.117]
 if b=='BLU' and i=='9655':return [237.676,-85.809,0,8.596,3.177,-.26,1.788,1.956]
 # The faculty photos show the paired TV walls on the long sides of
 # 7509 and 7610, with exterior glazing to the left and right respectively.
 if b=='EDB' and i=='7509':return [25.185,-143.064,1.570796,6.577,2.96,-7.702,1.612,2.35]
 if b=='EDB' and i=='7610':return [58.781,-143.384,-1.570796,6.212,3.05,-7.702,1.537,2.544]
 if b=='EDB' and i=='8504':return [9.401,-98.188,1.570796,5.356,3.28,-4.038,2.311,.683]
 if b=='EDB' and i=='9651':return [50.093,-115.684,-1.570796,8.191,1.153,-.24,1.589,2.489]
 if z in ('AQ-02','AQ-03','AQ-04','SCP-03','SCK-02'):return
 pt,_,_,_=door
 me=p.representative_point()
 code,shell,base=min(shells,key=lambda k:k[1].distance(me))
 if shell.distance(me)>1.3:return
 best=0;result=None
 pts=list(p.simplify(.195).exterior.coords)
 for a,e in zip(pts,pts[1:]):
  d=np.subtract(e,a);L=np.linalg.norm(d)
  if L<2.43:continue
  u=d/L;center=np.add(a,e)*.5
  if LineString([a,e]).distance(Point(pt))<.31:continue
  n=np.array([-u[1],u[0]])
  if p.contains(Point(center+n*.16)):n=-n
  outrot=math.atan2(-n[0],-n[1])
  if LineString([a,e]).distance(Point(fit[:2]))<1.61:continue
  if LineString([center-n*.21,center-n*1.14]).intersection(p).length<.8:continue
  away=center+n*3.25
  if shell.contains(Point(away)) or shell.boundary.distance(Point(center))>3.35:continue
  if adjacent.intersects(LineString([center+n*.25,center+n*2.7])):continue
  if any(shell.contains(Point(away+u*k*L)) for k in [-.29,.29]):continue
  k=.13
  while k<3.8 and shell.contains(Point(center+n*k)):k+=.25
  score=L*.96-.48*k+.9*abs(math.sin(outrot-fit[2]))
  if score<=best:continue
  if any(p.boundary.distance(Point(center+u*h*L))>.13 for h in (-.3,.3)):continue
  best=score
  elevation=vertical.get(z,base+.65)
  if z=='DIS1-3000':elevation=base+3.62
  result=[*numbers(*center),round(outrot,5),round(L-.46,2),round(k+1.43,2),round(elevation,2)]
 return result
# SFU Computing Science's 2 Sept 2025 CSIL plan supersedes the 2024
# outline of ASB 9700. Register it on the unchanged east wall of 9804
# and the original north corridor. The drawing is schematic.
csil9700=Polygon([(172.06,93.123),(198.02,93.123),(198.02,83.067),(197.79,82.35),
                  (197.414,81.85),(196.906,81.531),(196.189,81.373),(173.779,81.373),
                  (173.138,81.515),(172.526,81.912),(172.17,82.498),(172.06,83.071)])
csilDoors={
 '9700':(185.45,81.373,0,-1,.88),'9804':(196.196,96.18,0,-1,.739),
 '9838':(182.478,107.45,0,1,.836),'9840':(192.788,118.07,0,1,.778),
 '9820':(182.21,116.61,1,0,.766)
}
csilLinks={'9700':[[174.988,93.12,0,.767]],'9838':[[185.156,94.68,3.14159,1.21]]}
# Centre each leaf on its wall using the Nov 2021 SFSS plan. The
# rehearsal space also has a second door by the south end of its mirror.
subDoors={
 '2410':(-101.538,65.42,0,-1,.891),
 '2420':(-90.596,86.352,-.01568,.99988,.533),
 '2440':(-90.529,89.42,0,-1,.537),
 '3210':(-103.47,40.933,-1,0,.526),
 '3220':(-103.47,46.837,-1,0,.529),
 '3230':(-103.416,57.112,-.9996,.03,.526)
}
# The published Math West wall and door plan aligns with the 2024
# room polygons. Distances run east and south from the glass partitions.
mathWest={'2810':('Social Learning',-5.72),'2820':('Collaborative Computing',1.36),'2830':('Advanced Learning',5.584)}
def west_point(x,z):
 return np.round(np.array([-320.72,-1.61])+np.array([x,z])@[[.999981,.00613],[-.00613,.999981]],3).tolist()
def doorway(p,halls,others,b,i):
 if b=='AQ' and i in workshops:
  _,x,z,d,*_=workshops[i]
  return np.array([x,z]),np.array([0.,float(d)]),.57,nearest_points(Point(x,z+d),halls)[1]
 if b=='WMC' and i in ('2200','2202'):
  # End alcoves on the Math West drawing. The central wall backs the cafe benches.
  pt=np.array(west_point(-6.325,-11.04 if i=='2200' else 11.04));n=np.array([.999981,.00613])
  return pt,n,.559,nearest_points(Point(pt+n),halls)[1]
 if b=='WMC' and i in mathWest:
  pt=np.array(west_point(0,mathWest[i][1]));n=np.array([-.999981,-.00613])
  return pt,n,.535,nearest_points(Point(pt+n),halls)[1]
 if b=='AQ' and i=='3148.2':
  # Place the rear door at the west end of the wall facing the open
  # printing area. The room photograph shows the opening beside the desks.
  x,z=51.291,-19.26
  return np.array([x,z]),np.array([0.,1.]),.585,nearest_points(Point(x,z+1),halls)[1]
 if b=='SUB' and i in subDoors:
  x,z,u,v,w=subDoors[i]
  return np.array([x,z]),np.array([u,v]),w,nearest_points(Point(x+u,z+v),halls)[1]
 if b=='DIS1' and i=='3004':
  # Keep the door in the west half of the recess beside the stair.
  x,z=475.393,482.48
  return np.array([x,z]),np.array([0.,1.]),.737,nearest_points(Point(x,z+1),halls)[1]
 if b=='HAL':
  # Match the adjoining corridor bands and recesses in the surveyed outlines.
  x,z,u,v,w={'111':(-93.07,-71.047,-1,0,.536),'123':(-93.47,-52.35,0,-1,.564),
    '114':(-103.04,-68.81,0,1,.817),'126':(-103.041,-58.29,0,-1,.841)}[i]
  return np.array([x,z]),np.array([u,v]),w,nearest_points(Point(x+u,z+v),halls)[1]
 if b=='ASB' and i in csilDoors:
  x,z,u,v,w=csilDoors[i]
  return np.array([x,z]),np.array([u,v]),w,nearest_points(Point(x+u,z+v),halls)[1]
 # Pick a straight wall with the shortest unobstructed approach to a public corridor.
 edges=list(p.exterior.coords)
 best=(1e8,None)
 for a,e in zip(edges,edges[1:]):
  d=np.subtract(e,a);L=np.linalg.norm(d)
  if L<1.04:continue
  u=d/L;n=np.array([-u[1],u[0]])
  if p.contains(Point((np.array(a)+e)*.5+n*.13)):n=-n
  for f in [.5,.24,.76,.095,.905]:
   w=min(.54 if b=='LIB' and p.area<13 else .87,L*.44);pt=np.array(a)+u*np.clip(f*L,w+.05,L-w-.05)
   q=Point(pt+n*.81)
   dest=nearest_points(q,halls)[1] if not halls.is_empty else q
   span=LineString([pt+n*.09,pt+n*.96,dest.coords[0]]).buffer(.68,cap_style='flat')
   blocked=others.intersection(span).area+p.intersection(span).area
   penalty=200*blocked+q.distance(dest)+max(0,1.8-L)*1.9+(.5-abs(.5-f))*.34
   if b=='LIB' and i.startswith('5'):
    axis=[-1,0] if i in ('5041','5045') else [1,0] if i=='5085' else [0,-1]
    penalty+=48*(1-np.dot(n,axis))+abs(.5-f)

   if b=='AQ' and i in ['3003','3005','3159','3149','3150','3153','3154']:
    penalty+=20*(1-n[1 if i in ('3003','3005','3159') else 0])
   if b=='SUB' and i=='5000':penalty+=35*(1-n[1])+abs(pt[0]+101.7)
   if b=='RCB' and i=='7200':penalty+=10*(1-n[1])+abs(pt[0]+34.1)
   if b=='SCC' and i=='C9000':penalty+=pt[0]*-4+abs(pt[1]-74.1)
   if b=='SCC' and i=='C9002':penalty+=pt[0]*-4+abs(pt[1]-89.32)
   if b=='WMC' and i=='3520':penalty+=.4*pt[1]+1.6*abs(pt[0]+425.1)+2*(1+n[1])
   if b=='DFA' and i=='300':penalty+=5*(1+n[1])+abs(pt[1]-27.4)
   if b=='DFA' and i=='200':penalty+=10*(1-n[0])+abs(pt[1]-46.53)
   if b=='SCC' and i=='C9001':penalty+=abs(pt[0]+42.4)+10*(1+n[1])
   if b=="DIS1" and i=="3001":penalty+=10000*(1+n[0])
   if b=="SCB":penalty+=abs(pt[0]-(-16 if i=='B9200' else 16))+10*(1+n[1])
   if penalty<best[0]:best=(penalty,(pt,n,w,dest))
 return best[1]
def seating(p,pt,n,b,i,kind):
 # Local +Z runs back toward the door. Cut seat runs against actual side walls at every row.
 if b=='HAL' and i=='114':n=np.array([-1.,0.])
 if b=='HAL' and i!='114':n=np.array([0.,-1.])
 if b=='ASB' and i=='9820':n=np.array([0.,1.])
 if b=='ETA':
  if i=='3181':n=np.array([-.382683,-.92388])
  elif i=='3182':n=np.array([-.92388,-.382683])
  else:n=np.array([0.,1.])
 if b=='DFA' or (b=='WMC' and i=='3520'):n=np.array([0.,-1.])
 if b=='RCB' and i=='7200':n=np.array([0.,1.])
 if b=='SCC' and i in ('C9000','C9002'):n=np.array([1.,0.])
 if b=='WMC' and i in ('3210','3260'):
  yaw=-.7908 if i=='3210' else 2.353
  n=np.array([math.sin(yaw),math.cos(yaw)])
 if b=='WMC' and i=='3250':n=np.array([-.999981,-.00615])
 if b=='SCB' or b=='SCC' and i=='C9001':n=np.array([0.,-1.])
 if b=='AQ' and i in ['5004','5009','5014','5025','5028','5035','5038','5049','5050','5051','5017']:
  yaw={'5004':1,'5009':1,'5014':1,'5038':-1,'5049':-1,'5050':-1,'5051':-1}.get(i,0)*math.pi/2
  n=np.array([math.sin(yaw),math.cos(yaw)])
 if b=='WMC' and i in ('2507','2503','2501','2268','2260','2521','2523','3251','3255','3511','3513','3515','3517','3533'):
  n=np.array([.00615,.999981])
 if b=='BLU' and i=='9660':n=np.array([-1.,0.])
 # Match the side light and the position of the corridor door in the
 # front and rear photos. Long classrooms teach along their long axis.
 if b=='AQ' and i in ('4120','4130','4140'):n=np.array([-1.,0.])
 if b=='AQ' and i in ('4115','4150') or b=='BLU' and i=='9655':n=np.array([1.,0.])
 if b=='EDB' and i in ('7509','7610','8504'):n=np.array([0.,1.])
 if b=='EDB' and i=='8625':n=np.array([1.,0.])
 if b=='EDB' and i=='9651':n=np.array([0.,-1.])
 if b=='WMC' and i=='2531':n=np.array([-.00615,-.999981])
 if b=='BLU' and i in ('10011','10021','10031','10655','10921') or b=='SWH' and i in ('10051','10061','10073','10075') or b=='SECB' and i in ('1010','1011','1012','1013','1014'):
  n=np.array([1.,0.])
 if b=='AQ' and i.startswith('5') and abs(p.centroid.y)>52 and abs(n[1])>.7:
  n=np.array([1.,0.]) if p.centroid.x<0 else np.array([-1.,0.])
 if b=='AQ' and i.startswith('5') and abs(p.centroid.x)>52 and abs(n[0])>.7:n=np.array([0.,1.])
 if b=='SUB' and i=='4200':n=np.array([1.,0.])
 if b=='SUB' and i=='5000':n=np.array([1.,0.])
 if b=='SUB' and i in ['2410','2400']:n=np.array([0.,-1.])
 if b=='AQ' and i=='6001':n=np.array([1.,0.])
 if b=='AQ' and i in ('3003','3005','3159'):n=np.array([0.,1.])
 if b=='AQ' and i in ('3149','3150','3153','3154','3148.1','3144'):n=np.array([1.,0.])
 if b=='LIB' and i=='5046':
  # The inner corner separates a narrow entrance from the study bay.
  return [-124.088,-26.834,-1.57675,1.426,1.144,0,[[.84,-.63,.63]]]
 if (b,i) in catalog:
  drawing=catalog[b,i].orient(p)
  n=-drawing.outward(drawing.front)
 u=np.array([n[1],-n[0]])
 poly=affine_transform(p,[*u,*n,0,0])
 def row(z):
  hits=sh.get_parts(poly.intersection(LineString([(-2000,z),(2000,z)])))
  if len(hits)==0:return (0,0)
  x,_,x2,_=max(hits,key=lambda line:line.length).bounds
  return x,x2
 xmin,zmin,xmax,zmax=poly.bounds
 depth=zmax-zmin;w=xmax-xmin
 screen=None
 for k in np.arange(.18,min(depth*.47,6),.18):
  a,e=row(zmin+k)
  if e-a>=min(.46*w,7.3):
   screen=(a,e,k);break
 if b=='WMC' and i in ('3210','3260'):
  # Projection walls are the internal diagonal walls in each shell.
  ox,oz,half=(-341.865,-10.335,2.992) if i=='3210' else (-361.67,8.79,3.988)
  center=np.dot([ox,oz],u)
  screen=(center-half,center+half,np.dot([ox,oz],n)-zmin+.019)
 if not screen:screen=(xmin,xmax,.24)
 a,e,k=screen;origin=(a+e)*.5*u+n*(zmin+k)
 d=depth-k
 rot=math.atan2(n[0],n[1])
 big=kind=='theatre' and (p.area>165 or b=='SCC' and i=='C9000' or b=='BLU' and i=='9660')
 tier=0 if b=='FPGH' else (.235 if b=='ETA' else .22) if big else 0
 spacing=1.02 if big else .92 if kind=='theatre' else 1.38
 start=3.8 if big else 2.65 if kind=='theatre' else 2
 if b=='AQ' and kind=='theatre':
  # The first row is set behind the instructor area and both rear screens.
  start,spacing=(3.784,.99) if i in ('3003','3005') else (3.472,.932)
 if b=='SCC' and i=='C9000':start=3.25
 if b=='EDB' and i=='7618':start,spacing=4.384,.986
 if b=='BLU' and i=='9660':start,spacing,tier=4.307,1.039,.192
 if b=='SWH' and i=='10041':start,spacing,tier=3.815,1.021,0
 if b=='SWH' and i=='10081':start,spacing,tier=4.131,.934,.229
 if b=='DFA':
  start=15.21;spacing=.828;tier=.222
 if b=='RCB' and i=='7200':
  start=5.13;spacing=.974;tier=.205
 if b=='WMC' and i=='3520':
  start=3.98;spacing=.954;tier=.219
 if b=='WMC' and i=='3210':tier=.171
 if b=='WMC' and i=='3260':tier=.241
 if b=='RCB' and i=='8100':start,spacing=3.092,1.011
 count=max(1,math.floor((d-start-1.22)/spacing)+1)
 rows=[]
 for j in range(count):
  z=start+j*spacing
  if z>d-.95:break
  bounds=[row(zmin+k+z+q) for q in [-.42,0,.42]]
  left=max(q[0] for q in bounds)-(a+e)*.5;right=min(q[1] for q in bounds)-(a+e)*.5
  if right-left<1.48:continue
  rows.append(numbers(z,left,right))
 if tier and rows:
  width=max(j[2]-j[1] for j in rows)
  rows=[row for row in rows if row[2]-row[1]>width*.417]
 if i in ('B9200','B9201','3260'):rows=rows[:-1]
 if b=='SWH':rows=rows[:6 if i=='10041' else 12]
 if i=='C9001':rows=rows[:-2]
 if not rows:
  v=d*.45
  left,right=row(zmin+k+v)
  rows.append(numbers(v,left-(a+e)*.5,right-(a+e)*.5))
 return [*numbers(*origin),round(rot,5),*numbers(e-a,d),tier,rows]
def merge(p,d=.34):return clean(p.buffer(d,join_style=2,mitre_limit=2).buffer(-d,join_style=2,mitre_limit=2))
def join_halls(halls,occupied):
 # Join survey gaps without passing through a teaching room.
 p=merge(halls,1.09).difference(occupied)
 pieces=[u for u in parts(p) if u.area>2]
 if len(pieces)<2:return p
 graph=nx.Graph()
 for i,a in enumerate(pieces):
  for j,b in enumerate(pieces[:i]):
   if a.distance(b)>17:continue
   u,v=nearest_points(a,b)
   line=LineString([u,v]);c=line.buffer(1.18)
   if c.intersection(occupied).area<.08:graph.add_edge(i,j,weight=line.length,poly=c)
 return unary_union([p]+[k['poly'] for _,_,k in nx.minimum_spanning_edges(graph)])
def rectangle(p):
 # Fit a usable open rectangle to each gym or pool outline on a half-metre grid.
 x,z,x1,z1=p.bounds
 j,i=np.mgrid[z+.27:z1:.5,x+.27:x1:.5]
 grid=sh.contains_xy(p.buffer(-.23),i,j)
 hist=np.zeros(grid.shape[1],int)
 best=(0,None)
 for row,v in enumerate(grid):
  hist=(hist+1)*v;stack=[]
  for t,h in enumerate(list(hist)+[0]):
   left=t
   while stack and stack[-1][1]>h:
    left,height=stack.pop();width=t-left
    score=height*width*min(1,min(height,width)/18)
    if score>best[0]:
     best=(score,numbers(x+(left+width*.5)*.5,z+(row+1-height*.5)*.5,width*.5,height*.5))
   if not stack or stack[-1][1]<h:stack.append((left,h))
 return best[1]
# The stage (200) and the bank of seats (300) occupy opposite parts of the same volume.
diamond=merge(unary_union([p for z in ('DFA-02','DFA-03') for b,i,t,p in levels[z] if t=='Theatre']),.24)
for zone,items in sorted(levels.items()):
 if zone=='WMC-02':
  # The south approach runs below the main pedestrian deck. The Math
  # West map shows a left at the stair landing, a right along the south
  # walk and entry through the inset on the west side of room 2830.
  # SFU's room layer omits the semi-open walk. Its width and the first
  # turn are estimates, aligned to the stair and the facade.
  south=unary_union([box(-326.88,12.02,-257.631,16.16),
                     box(-325.95,10.27,-319.39,12.21),
                     box(-261.231,6.211,-257.631,12.31)])
  items=items+[('WMC','South walk','Corridor',south)]
 if zone=='ASB-09':
  fresh=[]
  for b,i,t,p in items:
   if i=='9700':p=csil9700
   elif t not in types:
    p=clean(p.difference(csil9700))
    if p.is_empty or p.area<1:continue
   fresh.append((b,i,t,p))
  items=fresh+[('ASB','CSIL','Corridor',box(173.36,93.123,200.561,96.191))]
 if zone in ('DFA-02','DFA-03') and not diamond.is_empty:
  items=[(b,i,t,diamond if t=='Theatre' else p) for b,i,t,p in items]
 if zone not in meta or zone not in public_levels:continue
 building=zone.split('-')[0]
 teaching=[(b,i,t,p) for b,i,t,p in items if t in types and (p.area>=8 or t=='Private Study' or t=='Group Study' and p.area>=7)]
 if not teaching and building not in ['LIB','SUB','AQ','MBC','DC','DFA','HAL','LDC','GAM','SH','SCB','SCC','TC','DAC','FPGH','TASC1','TASC2','SCK','SCP','SSB']:continue
 halls=unary_union([p for b,i,t,p in items if t not in types])
 if not teaching and (halls.area<110 or zone in ('AQ-01','TC-00','SCC-04','SCB-04','DAC-000')):continue
 occupied=unary_union([p for b,i,t,p in teaching]);halls=join_halls(halls,occupied)
 rooms=[];links=[];extras=[]
 for b,i,t,shape in teaching:
  p=max(parts(shape),key=lambda k:k.area)
  other=occupied.difference(p)
  door=doorway(p,halls,other,b,i)
  if door is None:print('small',b,i);continue
  pt,n,w,dest=door
  dist=Point(pt).distance(dest)
  path=[pt-n*.13,pt+n*1.5]
  if dist<12:path.append(dest.coords[0])
  if zone=="DIS1-3000" and i=="3001":links.append(box(456,475,461,481))
  links.append(LineString(path).buffer(w+.45,join_style=1,quad_segs=4))
  adjoining=Point(pt+n*1.5)
  if dist>=12:extras.append((b,i,dist))
  # Inferred main door, entry view, projection plane and furniture runs.
  room=dict(b=b,id=i,sims=aliases[(b,i)],type=types[t],p=rings(p),door=[*numbers(*pt),round(math.atan2(n[0],n[1]),5),round(w,2)],mid=center(p),fit=seating(p,pt,n,b,i,types[t]))
  if (b in ('AQ','BLU','SWH') or b=='RCB' and i=='8100') and room['type']=='theatre':
   doors=fans.upper_doors(room,p,other,halls)
   if len(doors)==2:
    room['doors']=[d for d,path in doors]
    room['door']=room['doors'][0]
    pt=room['door'][:2]
    links.pop()
    links.extend(path for d,path in doors)
  if (b,i) in catalog:
   guide=catalog[b,i].orient(p)
   mapped=[]
   for ent in guide.doors:
    opening=guide.opening(p,halls,other,*ent)
    if opening is None:print('Door differs from old diagram',b,i,ent);continue
    pt,n,w,dest=opening
    mapped.append([*numbers(*pt),round(math.atan2(n[0],n[1]),5),round(w,3)])
    if len(mapped)==1:links.pop()
    links.append(LineString([pt-n*.12,pt+n*1.056,dest.coords[0]]).buffer(w+.4,join_style=1,quad_segs=4))
   if mapped:
    room['door']=mapped[0]
    if len(mapped)>1:room['doors']=mapped
    main=mapped[0]
    door=(np.array(main[:2]),np.array([math.sin(main[2]),math.cos(main[2])]),main[3],dest)
   if guide.desks:room['desks']=guide.furniture()
   if guide.pods:room['pods']=guide.groups()
   if b=='RCB' and i=='6136':
    room['piers']=[numbers(*guide.at(532,y)) for y in [399,685]]
  if b=='ASB' and i in csilDoors:
   room['feature']='CSIL · '+('Peer tutoring' if i=='9820' else 'Computing lab')
   if i in csilLinks:room['doors']=[room['door'],*csilLinks[i]]
  if b=='AQ' and i in ('2111','2113','2109'):
   room['feature']='GIScience Lab '+{'2111':'1','2113':'2','2109':'3'}[i]
  if t not in ('Lecture Theatre','Theatre'):
   room['usable']=rectangle(p)
   w=window(p,b,i,zone,door,room['fit'],other)
   if b=='WMC' and i in ('2200','2202'):room['blinds']=w
   elif w:room['window']=w
   if b=='AQ' and i=='5118':
    room['window']=[65.062,60.8,-1.57075,6.418,2.28,6.77]
    room['corner']=[61.59,64.24,3.14159,6.356,2.39,6.77]
   if b=='AQ' and i=='5017':room['corner']=[-61.32,64.249,3.14159,6.4,2.04,6.77]
   if b=='AQ' and i=='5038':room['corner']=[-64.77,-62.16,1.5708,6.4,2.04,6.77]
  if b=='AQ' and i in workshops:
   title,x,z,facing,axis,width,entry=workshops[i]
   room['feature']=title
   room['fit']=[axis,round(z-.026*facing,3),3.141593 if facing>0 else 0,width,7.1,0,[[2,-width*.42,width*.42]]]
   room['entry']=entry
  if b=='WMC' and i in mathWest:
   # The classroom whiteboards face west. In the computing room the
   # presentation display faces east from the inset by the benches.
   room['feature']=mathWest[i][0]
   axis,depth,width={'2810':(-9.32,9.63,8.4),'2820':(-1.84,7.41,4.31),'2830':(8.99,9.6,8.55)}[i]
   room['fit']=[*west_point(depth-.028,axis),-1.57693,width,depth,0,[[2,-width*.42,width*.42]]]
   if i=='2820':room['fit'][:3]=[*west_point(2.067,-1.89),1.56466]
   entry,v,angle={'2810':(1.251,-9.35,-1.563),'2820':(2.884,2.256,-1.398),'2830':(.611,8.366,-1.634)}[i]
   room['entry']=[*west_point(entry,v),angle]
   if i=='2830':
    second=west_point(.002,11.319)
    room['doors']=[room['door'],[*second,-1.57693,.532]]
    links.append(LineString([second,west_point(-1,11.319)]).buffer(.828))
   if i!='2820':
    upper=i=='2810'
    room['window']=[*west_point(5.793,-13.482 if upper else 13.475),-.00613 if upper else 3.13546,7.157,6.966,-9.35,1.622,2.072]
   else:room.pop('window',None)
  if b=='AQ' and i=='3144':room.update(feature='Indigenous Student Centre · Expansion Space',entry=[54.925,-47.873,.412])
  if b=='HAL':
   room['feature']='Boardroom' if i in ('111','123') else 'Event room'
   if i=='114':
    room['curve']=room['p'][0][1:10]
    room['entry']=[-102.926,-70.317,-1.028]
   if i=='126':room['entry']=[-100.212,-57.139,-3.015]
   if i=='111':room['entry']=[-92.524,-73.97,-2.514]
   if i=='123':room['entry']=[-93.761,-51.752,-2.385]
  # Keep the reading desk and its board just in front of the wall return.
  if b=='LIB' and i=='7035':room['fit'][0]+=.083
  if b=='AQ' and i=='4125':room['entry']=[7.626,55.379,-2.899]
  if b=='LIB' and i=='5046':room['entry']=[-124.806,-25.025,-.218]
  if b=='LIB' and i=='2114':room['entry']=[-153.008,-32.917,2.127]
  if b=='LIB' and i=='2114':room['feature']='Indigenous student study room'
  if b=='AQ' and i=='2113':room['annex']='2113.1'
  if b=='EDB' and i=='8504':room['feature']='Computer lab'
  if b=='SUB' and i=='2410':
   room['doors']=[room['door'],[-103.31,76.556,-1.5708,.524]]
   links.append(box(-104.812,75.779,-103.09,77.262))
   room['feature']='Rehearsal room'
  if b=='SUB' and i=='4200':room['feature']='Boardroom'
  if b=='RCB' and i=='6136':room['feature']='Group learning'
  if b=='SUB' and i=='2400':room['feature']='Gamers’ Lounge'
  if b=='SUB' and i=='5000':room['feature']='Ballroom'
  if b=='FPGH':room['type']='hall'
  # Use the newer CSIL plan for 9700. Elsewhere the finish surfaces,
  # room boundary and steps use the detailed 2024 polygons.
  outline=p if (b,i)==('ASB','9700') else room_outlines[b,i].simplify(.0015,preserve_topology=True)
  room['p']=precise_rings(outline)
  if room['fit'][5]:
   ox,oz,rot,_,_,rise,rows=room['fit']
   sn=math.sin(rot);cs=math.cos(rot)
   localp=affine_transform(outline,[cs,-sn,sn,cs,-ox*cs+oz*sn,-ox*sn-oz*cs])
   slopes=fans.layout(b,i)
   if slopes:
    doors=fans.upper_doors(room,p,other,halls)
    if len(doors)==2:
     room['doors']=[d for d,path in doors]
     room['door']=room['doors'][0]
     pt=room['door'][:2]
     links.pop()
     links.extend(path for d,path in doors)
    room['arcs']=slopes
    rows=room['fit'][6]=[[row[0],round(localp.bounds[0],2),round(localp.bounds[2],2)] for row in slopes]
    localx=(pt[0]-ox)*cs-(pt[1]-oz)*sn
    cuts=[fans.threshold(slopes,j,localx) for j in range(1,len(slopes))]
    risers=fans.risers(slopes)
   else:
    cuts=[row[0]-.51 for row in rows[1:]]
    risers=[box(-80,lo,80,hi) for lo,hi in zip([-80]+cuts,cuts+[80])]
   offset=round(sum(1 for cut in cuts if cut>(pt[0]-ox)*sn+(pt[1]-oz)*cs)*rise,3)
   if i in fans.entries and slopes:
    entry,inner,begin=fans.entries[i]
    offset=round((len(risers)-entry-1)*rise,3)
    if inner:
     room['passage']=[inner,begin]
     sides=box(-25,begin,-inner,31).union(box(inner,begin,25,31))
     risers=[r.difference(sides) if j!=entry else r.union(sides) for j,r in enumerate(risers)]
   if offset>0:room['offset']=offset
   room['tiers']=[]
   for j,band in enumerate(risers):
    strip=localp.intersection(band)
    for q in parts(strip):
     poly=affine_transform(q,[cs,sn,-sn,cs,ox,oz])
     room['tiers'].append([round(offset+(j-len(risers)+1)*rise,3),precise_rings(poly)])
  rooms.append(room)
 halls=merge(unary_union([halls,*links]),.41).difference(occupied)
 halls=join_halls(halls,occupied)
 if zone=='SUB-4000':
  # SFU's reference 11 route runs east to AQ 3000 beneath the upper
  # bridge. Join the two concourse walls without moving their rooms.
  bridge=box(-94.38,61.87,-70.64,65.73)
  halls=halls.union(box(-94.61,61.87,-70.64,65.73))
 regions=sorted([p for p in parts(halls) if p.area>2],key=lambda p:-p.area)
 if not regions:continue
 # Only place walls along circulation edges which are not already room walls.
 walls=[];trim=occupied.buffer(.18)
 for p in regions:
  edges=p.boundary.difference(trim)
  for line in sh.get_parts(edges):
   if line.length>.22:walls.append(coords(line.simplify(.16)))
 lounge=[];areas=[];stairs=[]
 for b,i,t,p in items:
  if t in types or t in ['Corridor','Corridor with Ramp']:continue
  if t in ['Stairs','Elevator Shaft']:
   if p.area>2.25:stairs.append(['lift' if t.startswith('Elevator') else 'stairs',*center(p),rings(max(parts(p),key=lambda k:k.area))])
   continue
  if p.area<4:continue
  x,z=center(p);r=Point(x,z).distance(p.boundary)
  if zone=='SUB-3000' and i in ['3400','3100','3000']:
   label,words,entry={
    '3400':('Group lounge','SUB3400 3400 group lounge social steps stairs tables',[-98.011,76.766,2.624,-.291]),
    '3100':('SFSS GO Desk','SUB3100 3100 GO Desk information welcome desk',[-105.941,43.67,1.371,-.077]),
    '3000':('SUB atrium','SUB3000 3000 lobby atrium main entrance',[-110.028,35.817,1.621,.081]),
   }[i]
   # Mark the visitor side of the service counter, clear of staff seats.
   mark=[-107.733,43.04] if i=='3100' else [x,z]
   areas.append(dict(id=i,type=t,p=rings(max(parts(p),key=lambda k:k.area)),mid=mark,r=round(r,2),label=label,aliases=words,entry=entry))
   continue
  # A named lounge can be smaller than the general area cutoff. Keep
  # the existing sofas and use the visitor side of the table for its pin.
  if t=='Public Lounge' and zone!='TC-03':
   if r>.9 or p.area>49:lounge.append([t,x,z,round(r,1)])
   if i in venues.get(zone,{}):
    areas.append(dict(id=i,type=t,p=rings(max(parts(p),key=lambda k:k.area)),mid=[x,z],r=round(r,2)))
  elif t in ['Public Lounge','Service desk','Welcome desk','Student Lounge','Gymnasium','Swimming Pool Areas','Library Stacks','Bookstore','Gallery, Display Room','Library Study Area','Public Study Area','Dining','Dance Studio','Public Seating'] and p.area>(40 if t=='Library Study Area' else 49):
   areas.append(dict(id=i,type=t,p=rings(max(parts(p),key=lambda k:k.area)),mid=[x,z],r=round(r,2),box=rectangle(p)))
  elif r>.9:lounge.append([t,x,z,round(r,1)])
 out[zone]={'code':building,'key':zone,'name':meta[zone][0],'level':meta[zone][1],'rooms':rooms,'halls':[rings(p) for p in regions],'walls':walls,'spawn':center(regions[0]),'lounges':lounge,'areas':areas,'access':stairs}
 for q in areas:
  if q['id'] in venues.get(zone,{}):
   label,words,entry=venues[zone][q['id']]
   q.update(label=label,aliases=words)
   if entry:q['entry']=entry
   if label in ['Aquatic Centre','Pool balcony']:
    q.update(tanks=tanks,note='Pre-renovation layout')
  if zone=='TC-03' and q['id']=='3013':q.update(entry=[-287.963,-6.334,2.197,-.142],label='West study lounge',aliases='TC3013 3013 Rotunda study rooms')
  if zone=='TC-03' and q['id']=='3014':q.update(entry=[-288.052,1.193,1.925,-.108],label='South study lounge',aliases='TC3014 3014 Rotunda study rooms')
  if zone=='LIB-03' and q['id']=='3001':q.update(entry=[-175.13,-30.48,0],aliases='Library services reserve checkout borrow help desk')
  if zone=='SUB-3000' and q['id']=='3110':q.update(entry=[-119.13,43.49,2.81],aliases='Lounge 3110')
  if zone=='SUB-3000' and q['id']=='3200':q.update(entry=[-102.26,33.1,-1.57],label='Coffee shop',aliases='Coffee café SUB 3200')
 if zone=='TC-03':out[zone]['spawn']=[-279.12,-8.986]
 if zone=='LIB-03':out[zone]['spawn']=[-175.18,-29.01]
 if zone=='SUB-3000':out[zone]['spawn']=[-106.11,33.47]
 if zone=='SUB-4000':
  areas.append(dict(id='bridge',label='SUB–AQ Covered Bridge',type='Walkway',p=rings(bridge),
      mid=[-85.48,63.8],r=1.93,entry=[-89.82,63.8,-1.571,-.043],
      aliases='Covered bridge to AQ SUB 4000 AQ 3000 Student Union Academic Quadrangle lower bridge'))
 if extras:print(zone,'isolated:',len(extras))
# The GIS polygons for the library stair cores are drawn only on alternating storeys.
# Carry the nearest measured landing to the intermediate floor, checked against its public path.
for j in [2,4,6]:
 dst=out['LIB-0'+str(j)]
 if not dst['access']:
  dst['access']=out['LIB-0'+str(j+1)]['access']
  dst['inferredAccess']=True
# The open stair spans two levels in Dining Commons. Keep the complete
# public perimeter around the double-height hall, and trim the flight out
# of the upper slab. The original surveyed walk polygons remain unchanged.
base=out['DC-200']['halls'][0]
mezz=out['DC-3000']['halls'][0]
footprint=Polygon(base[0],base[1:]).union(Polygon(mezz[0])).buffer(.28,join_style='mitre').buffer(-.28,join_style='mitre')
loft=[[p for p in mezz[0] if not(-596 < p[0] < -594 and 7.8 < p[1] < 9.5)]]
for key in ['DC-200','DC-3000']:
 out[key]['atrium']=dict(ground=base,loft=loft,shell=rings(clean(footprint)))
# The public terrace appears in 2021 rooftop imagery. It is modeled
# separately from the surveyed indoor polygons on the storey beneath.
terrace=box(-290.38,-17.311,-266.149,17.169).difference(Point(-278.25,-.311).buffer(5.366,quad_segs=16))
shape=rings(terrace)
out['TC-03']['access'].append(['terrace',-268.84,12.434,rings(box(-269.93,9.12,-267.57,11.064))])
out['TC-03']['inferredAccess']=True
out['TC-RF']={'code':'TC','key':'TC-RF','name':'Transportation Centre','level':'Rooftop','outdoor':True,'deck':-1.796,
 'rooms':[],'halls':[shape],'spawn':[-278.832,-11.29],'walls':[],'lounges':[],
 'access':[['terrace',-278.64,-12.322,rings(box(-279.863,-14.88,-277.27,-13.278))]],'inferredAccess':True,
 'areas':[dict(id='terrace',label='Rooftop terrace',type='Outdoor seating',p=shape,mid=[-278.04,11.21],
     r=5.163,box=[-278.209,11.37,22.4,10.47],entry=[-280.726,11.556,-1.343,-.081],
     aliases='TC rooftop terrace patio roof rotunda transportation centre SFU seating outdoor red umbrellas')]}
out['HAL-01']['spawn']=[-91.151,-63.522]
# The broadest point on 1000 is by the far west lift. The public
# entrance from the Saywell walk opens at the turn in corridor 1049.
out['SH-01']['spawn']=[144.97,-47.91]
from cascade import cut_cascade
cut_cascade(out)
print('levels',len(out),'rooms',sum(len(k['rooms']) for k in out.values()))
Path('public/indoors.json').write_text(json.dumps(out,separators=(',',':')))
