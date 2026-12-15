"""Bake exact metric distances to the mapped centrelines, including curved approaches.

Each channel records metres to an edge. Sampling this texture smoothly in the
terrain shader retains sub-pixel kerbs on oblique roads, even at walking height.
"""
import json
import numpy as np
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


for kind,width,nodes,name,oneway in paths:
    for a,b in zip(nodes,nodes[1:]):
        strip(fields[int(kind>0)],a,b,width/2)
        if kind==2 and width>=6 and name and not oneway:
            strip(fields[2],a,b,0)

# Public forecourts and the short approaches between the OSM paths and door thresholds.
aprons=[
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
    ((329,128),(329,115),2.25)
]
for a,b,r in aprons:
    strip(fields[0],a,b,r)
pixels=[Image.fromarray(np.clip(128+q*80,0,255).astype('uint8')) for q in fields]
Image.merge('RGB',tuple(pixels)).save('public/streets.webp',lossless=True,method=5)
