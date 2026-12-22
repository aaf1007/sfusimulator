"""Bake exact metric distances to the mapped centrelines, including curved approaches.

Each channel records metres to an edge. Sampling this texture smoothly in the
terrain shader retains sub-pixel kerbs on oblique roads, even at walking height.
"""
import json
import numpy as np
import shapely as sh
from PIL import Image

paths=json.load(open('public/campus.json'))['paths']
scale=2
size=(1600*scale,2680*scale)
fields=[np.full(size,-2,np.float32) for _ in range(3)]


def strip(field, start, end, radius):
    x,z=start
    u,v=end
    left=max(int((min(x,u)+1500-radius-2)*scale),0)
    right=min(int((max(x,u)+1500+radius+2)*scale)+1,size[1])
    top=max(int((min(z,v)+640-radius-2)*scale),0)
    bottom=min(int((max(z,v)+640+radius+2)*scale)+1,size[0])
    if right<=left or bottom<=top:
        return
    a=((np.arange(left,right,dtype=np.float32)+.5)/scale)-1500-x
    b=((np.arange(top,bottom,dtype=np.float32)[:,None]+.5)/scale)-640-z
    dx,dz=u-x,v-z
    f=np.clip((a*dx+b*dz)/max(.0001,dx*dx+dz*dz),0,1)
    sd=radius-np.hypot(a-f*dx,b-f*dz)
    patch=field[top:bottom,left:right]
    np.maximum(patch,sd,out=patch)


def paved_area(field, rings):
    polygon=sh.Polygon(rings[0],rings[1:])
    x,z,u,v=polygon.bounds
    left,right=int((x+1498)*scale),int((u+1502)*scale)+1
    top,bottom=int((z+638)*scale),int((v+642)*scale)+1
    a=(np.arange(left,right)+.5)/scale-1500
    b=(np.arange(top,bottom)[:,None]+.5)/scale-640
    distance=sh.distance(polygon.boundary,sh.points(*np.broadcast_arrays(a,b)))
    patch=field[top:bottom,left:right]
    np.maximum(patch,np.where(sh.contains_xy(polygon,a,b),distance,-distance),out=patch)


# The driving lanes and parking bays share one asphalt surface. Keeping
# the kerb on the perimeter also leaves the striped access aisles clear.
for lot in json.load(open('src/east-lot.json')).values():
    paved_area(fields[1],lot['rings'])
paved_area(fields[1],[[[344.4,124.7],[352,124.7],[352,158.4],[344.4,158.4]]])

for kind,width,nodes,name,oneway in paths:
    for a,b in zip(nodes,nodes[1:]):
        strip(fields[int(kind>0)],a,b,width/2)
        if kind==2 and width>=6 and name and not oneway:
            strip(fields[2],a,b,0)

# Public forecourts and the short approaches between the OSM paths and door thresholds.
aprons=[
    # SECB west. Link the road pavement to the landing and the low apron.
    ((296.9,137.92),(302.2,137.92),1.68),((306.9,135.2),(306.9,130.05),1.19),
    ((296.5,130.05),(306.9,130.05),1.14),
    # The spur to TASC 2 bends around the tree beside the glass doors.
    ((142.8,190),(142.8,194),1.84),
    ((143.36,191.48),(147.09,192.79),1.29),
    ((147.09,192.79),(149.91,193.28),1.17),
    # Continuous sidewalks under the Rotunda, including both portals.
    ((-299.46,-14),(-299.46,14),6.15),
    ((-259.1,-14),(-259.1,14),6.15),
    ((261,-77),(261,-62),8.1),((263,-62),(268,-55),5.1),
    ((245,-70),(259,-70),3.6),((249,-68),(252,-55),5.7),((247,-63),(257,-58),4.73),
    ((259,-11),(259,-47),3.4),((266,-11),(285,-11),2.3),
    ((260,-11),(249,-11),2.7),((270,-11),(292,-11),2.5),
    ((202,76),(202,53),2.7),((194,72),(218,72),2.5),((116,64),(130,64),2.6),
    ((434,454),(434,470),2.1),((423,468),(447,468),2.2),
    ((-60.95,-213),(-58.7,-205),3.8),((-57,-206),(-45,-203),3.3),
    ((-495,-22),(-498,-37),2.6),((-496,-27),(-533,-27),2.4),
    ((-572,-1),(-583,-1),6),((-575,-4),(-572,-23),2.3),
    ((316,8),(412,8),3.35),((316,6.2),(316,24),3.1),
    ((-279,42),(-286,48),4),((-282,49),(-268,48),1.7),
    ((143,-53),(143,-68),3.6),((136,-65),(151,-65),2.6),
    ((-77,110),(-87,110),2.4),((-57,222),(-57,234),2.1),
    ((218,185),(218,172),2.5),((108,180),(108,164),2.3),
    ((329,128),(329,115),2.25),
    # Paired North Tower and East/West Tower entrances across the service lane.
    ((-825.7,31.8),(-825.7,50.4),2.2),((-819,56.7),(-819,50.3),2.2),
    ((-677.2,31.4),(-679,72.7),2.4),((-751.3,31.7),(-749.5,72.6),2.4),
    ((-832,34.1),(-819,34.1),3.6),((-757,34),(-745,34),3.6),((-684,34),(-671,34),3.6),
    ((-754,70.3),(-745,70.3),3.4),((-684,70.3),(-674,70.3),3.4),
    ((-826,55.8),(-812,55.8),3.6),((-639,111.4),(-639.5,95.9),2.1),
    ((-647,110),(-632,110),3.6),((-536.2,65.5),(-521.8,61.8),1.98),
    ((-535,60),(-535,71),3.32),
    # Childcare, Facilities Services and Alcan entrances.
    ((-607.1,-50.8),(-603.2,-59.9),1.6),((-577,-67.1),(-577.5,-64.2),1.65),
    ((-673.1,-53.5),(-686.3,-50.3),1.63),((-649,-61.4),(-644,-61.4),1.97),
    ((334.8,299.3),(334.9,307.1),2.51),((7.3,355.9),(0.9,355.4),2.7),
    # High Street shopfronts, apartment entrances and the water tower offices.
    ((444,10),(540,10),2.6),((446,-16),(511,-16),3.67),((511,-14),(535,-14),3.31),
    ((468,-122),(468,-113.4),1.95),((612.3,-180.4),(603.9,-172.7),1.72),
    ((343.1,-139.7),(323.2,-150.8),1.91),((412.2,-137.4),(421.6,-137.3),1.72),
    ((802,163.6),(791,151.4),1.8),((835.3,98),(832.3,96.5),1.71),
    # Entrances by the playing field, the childcare centre and the greenhouses.
    ((645.5,-73.7),(643.9,-79.3),2.84),((551.4,-121.4),(561,-121.4),2.27),
    ((131.1,288.4),(139.3,288.3),1.92),((139.3,288.3),(139.1,301.4),1.92),
    # Fire hall bay aprons connect to the drives at the two ends of the site.
    ((671,371),(685,357.5),8.02),((652.2,388.3),(637,402.9),7.36),
    ((661.8,410.7),(679.8,393.2),2.4),
]
# The entrances on these long runs of townhouses each face a parallel walk.
for start,end,z,walk in [
    (445.86,493.42,-85.92,-95.2),(498.04,540.96,-86.34,-95.2),
    (654.8,723.9,105.3,112.8),(655.6,723.2,131,135.5),
    (656.3,688.0,152.5,158),(696.4,724.4,152.6,158),
]:
    count=round((end-start)/5.5)
    for i in range(count):
        x=start+(i+.5)*(end-start)/count+(1.4 if walk<z else -1.4)
        aprons.append(((x,z),(x,walk),.87))
aprons.append(((651,135.5),(730,135.5),1.18))
# The loading islands in transit.js sit above continuous asphalt.
# Follow the bends at each crossing, including the turn onto East Walk.
paved_area(fields[1],[[
    [265.0,-10.5],[264.9,-34.1],[262.2,-44.3],[262.4,-48.8],
    [264.6,-51.6],[280,-61.3],[292.2,-61.8],[299,-47.4],
    [297,-39.7],[297.12,-15.1],[302.9,-10],[306,-4],[306,.9],
    [277.5,1.53],[272.8,1.22],[269.7,.19],[266.92,-2.19],[265.2,-6.4]
]])
aprons.extend([
    ((262.35,-38.4),(262.35,-14.84),2.6),
    ((297.91,-39),(297.91,-15.9),.91),
    ((261.7,-42.3),(297.91,-42.8),1.77),
    ((266.5,-.4),(274.3,-13.5),1.72),
    ((282.7,4.5),(282.5,-13.5),1.72),
    ((290.6,4.4),(290.4,-13.6),1.72),
    ((-278.54,-56.65),(-286.83,-34.4),5.86),
    ((-274.16,-57.45),(-266.21,-44.47),4.4),
    ((-264.78,-54.7),(-257.41,-41.25),3.32),
    ((-292.8,-60.81),(-261.74,-60.06),1.8),
])
for a,b,r in aprons:
    strip(fields[0],a,b,r)
pixels=[Image.fromarray(np.clip(128+q*80,0,255).astype('uint8')) for q in fields]
Image.merge('RGB',tuple(pixels)).save('public/streets.webp',lossless=True,method=5)
