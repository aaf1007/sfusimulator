from geo import *
from PIL import Image,ImageDraw,ImageFont
import sys,glob
def rooms(building):
 for f in json.load(open(f'ref/companion/assets/room-data/buildings/{building}.json'))['features']:
  t=f['properties']
  for p in sh.get_parts(sh.geometry.shape(f['geometry'])):
   if p.geom_type=='Polygon':
    yield t['floorId'],t['roomId'],t['roomType'],Polygon([geo(*v) for v in p.exterior.coords],[[geo(*v) for v in hole.coords] for hole in p.interiors]).buffer(0)
def plot(names,filename,factor=7):
 a=[(b,l,i,t,p) for b,level in names for l,i,t,p in rooms(b) if level==l]
 if not a:return
 x,z,u,v=sh.total_bounds([j[4] for j in a]);x-=4;z-=4;u+=4;v+=4
 def xy(X,Y):return int((X-x)*factor),int((Y-z)*factor)
 im=Image.new('RGB',xy(u,v),'white');d=ImageDraw.Draw(im,'RGBA')
 font=ImageFont.truetype('/System/Library/Fonts/Monaco.ttf',max(8,int(factor*1.45)))
 for b,l,i,t,p in a:
  for q in sh.get_parts(p):
   d.polygon([xy(*v) for v in q.exterior.coords],fill=('#f1d9a7' if 'orridor' in t or 'irculation' in t else '#b1e6c0' if 'lass' in t or 'ecture' in t or 'eminar' in t else '#c2dcf5' if 'tair' in t else '#eeeeee'),outline='#383a45')
   for ring in q.interiors:d.polygon([xy(*v) for v in ring.coords],fill='white',outline='#555555')
 for j in range(math.ceil(x/10),int(u/10)+1):
  d.line([xy(j*10,z),xy(j*10,v)],fill=(255,0,0,55));d.text(xy(j*10,z),str(j*10),'red',font)
 for j in range(math.ceil(z/10),int(v/10)+1):
  d.line([xy(x,j*10),xy(u,j*10)],fill=(255,0,0,55));d.text(xy(x,j*10),str(j*10),'red',font)
 for b,l,i,t,p in a:
  if p.area>12:d.text(xy(*p.representative_point().coords[0]),i,fill='black',font=font,anchor='mm')
 im.save('ref/'+filename+'.png')
if __name__=='__main__':
 for b in sys.argv[1:]:
  a=list(rooms(b))
  print(b,Counter(l for l,i,t,p in a))
  for l,i,t,p in a:
   if any(s in t.lower() for s in ('seminar','lecture','classroom','theatre')) or i in ['3148','3144','3148.1','3148.2']:print(i,t,*np.rint(p.bounds).astype(int))
  for l in set(v[0] for v in a):plot([(b,l)],b+l)
