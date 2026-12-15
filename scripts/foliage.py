"""Bake original distant canopy silhouettes, surface directions and
skylight. The RGB channels are lighting parameters, not display colours.
The game relights these stands for each view and time of day.
"""
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt
import numpy as np, math,random

S=256
SS=2
r=random.Random(6934)
rand=r.uniform
def p(x,y):return round((.5+x)*S*SS),round((1-y)*S*SS)
def tint(x,y,light):
    return max(5,min(250,int(128+x*112))),max(5,min(250,int(128+y*112))),max(40,min(253,round(light*182))),255
def bark(a,b,w):
    draw.line([a,b],(122,129,19,255),max(1,int(w*S*SS)))
def leaf(x,y,size,colour,flat=1):
    count=10
    draw.polygon([p(x+flat*math.cos(k*.628)*rand(.45,1.17)*size,y+math.sin(k*.628)*rand(.55,1.3)*size) for k in range(count)],fill=colour)
def fir(variation):
    # Cylinder of downward-sweeping boughs. Paint from the back forwards.
    lean=rand(-.019,.021)
    bark(p(0,.011),p(.4*lean,.55),.028)
    bark(p(.4*lean,.55),p(lean,.99),.012)
    radius=[.332,.387,.274,.316][variation]
    density=[24,19,28,25][variation]
    bottom=[.129,.179,.131,.097][variation]
    limbs=[]
    for i,h in enumerate(np.linspace(bottom,.961,density)):
        n=r.randint(6,10)
        for j in range(n):
            a=j*2*math.pi/n+1.64*i+rand(-.06,.06)
            width=radius*(1-h*.946)**.849*rand(.674,1.23)
            limbs.append((width*math.sin(a),width*math.cos(a),h+rand(-.012,.012),width))
    for depth,x,h,w in sorted(limbs):
        start=h+.029
        dx=x*1.021
        dy=(rand(-.14,.062)-.077*(1-h))*w*2+.023*(h-.214)
        bend=rand(.172,.332)*w
        a=lambda t: (lean*h+t*dx,start+t*dy-4*t*(1-t)*bend)
        light=.344+.511*h+.363*abs(x/w)+rand(-.13,.19)
        for i in range(16):
            t=(i+.6)/16
            u,v=a(t)
            c=tint((x/w)*.86,.37,light*.834)
            draw.line([p(*a(i/16)),p(*a((i+1)/16))],fill=c,width=max(2,int(.043*w*S*SS)))
            for side in [-1,1]:
                xx=rand(.09,.245)*w*side*(1-.548*t)*(.541+.559*abs(depth/w))
                yy=rand(.05,.36)*w*(1-.477*t)
                dr=rand(-.5,.7)
                for k in range(5):
                    f=(k+.19)/5
                    shadow=tint(x/w*.783+side*.169,(k-2)*.261+dr*.542,light*rand(.614,1.34)*(.787+.224*f))
                    leaf(u+xx*f,v-yy*f,rand(.012,.046)*(w+.046),shadow,1.17)
    for i in range(18):
        leaf(lean+rand(-.019,.019),rand(.911,.981),.013,tint(0,.657,rand(.91,1.35)))
def maple(variation):
    lean=rand(-.034,.034)
    bark(p(0,.008),p(.4*lean,.32),.039)
    bark(p(.4*lean,.29),p(lean,.84),.017)
    buds=[]
    for i in range(32):
        a=i*2.413
        side=math.cos(a)
        f=i/32
        reach=math.sqrt(1-(f-.37)**2*1.6)
        rad=rand(.21,.347)*reach
        v=.399+.438*f+rand(-.048,.048)
        x=lean+side*rad
        z=math.sin(a)*rad
        center=(lean*.4+side*rad*.54,v-.145)
        bark(p(lean*.4,.253+.21*f),p(*center),rand(.007,.021))
        bark(p(*center),p(x,v),.011)
        size=rand(.064,.141)*(1.-f*.21)
        for j in range(6):
            q=rand(0,6.28)
            u=x+size*.56*math.cos(q)
            h=v+size*.56*math.sin(q)
            if abs(u)>.374:u*=.876
            if h>.903:h=.902-rand(0,.018)
            bark(p(x,v-.053),p(u,h),.004)
            buds.append((z+rand(-.064,.064),u,h,size*rand(.388,.762)))
    for depth,x,y,w in sorted(buds):
        light=rand(.779,1.202)*(.21+y*.927+abs(x)*.53)
        leaf(x,y,w*.645,tint(x*1.954,.214,light*.631))
        for j in range(67):
            a=rand(0,6.28)
            u,v=math.cos(a),math.sin(a)
            length=w*rand(.19,1.18)
            tintVec=tint(x*1.64+u*.366,(y-.492)*1.322+v*.467,light*rand(.644,1.377))
            leaf(x+u*length,y+v*length,rand(.105,.362)*w,tintVec)
atlas=Image.new('RGBA',(4*S,2*S))
for i in range(8):
    img=Image.new('RGBA',(S*SS,S*SS))
    draw=ImageDraw.Draw(img)
    if i<4:maple(i)
    else:fir(i-4)
    down=img.resize((S,S),Image.Resampling.BOX)
    arr=np.array(down)
    # Pad normals past cut-out edges before mip reduction.
    mask=arr[:,:,3]==0
    row,col=distance_transform_edt(mask,return_distances=False,return_indices=True)
    arr[:,:,:3]=arr[row,col,:3]
    atlas.paste(Image.fromarray(arr),(i%4*S,i//4*S))
atlas.save('public/canopy.webp',quality=92,method=6,exact=True)
