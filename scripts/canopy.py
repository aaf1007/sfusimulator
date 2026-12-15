from dsm import *
from scipy.ndimage import maximum_filter,gaussian_filter,median_filter,binary_opening,binary_closing
from rasterio.features import shapes
from rasterio.transform import Affine
from shapely.geometry import shape
from shapely.ops import unary_union
data=json.load(open('public/campus.json'))
def roofParts(p,rt):
 a,b,c,d=p.bounds
 z,x=np.mgrid[b:d:.75,a:c:.75]
 mask=sh.contains_xy(p,x,z)
 grid=median_filter(surface(x,z)-349.3,size=5)
 vals=grid[mask]
 if not len(vals):return []
 # Recover setbacks where large areas of a roof are significantly higher than the main deck.
 out=[]
 for offset in [2.5,6.7,10.9,15.1,19.3]:
  patch=(grid>rt+offset)&mask
  if patch.sum()<112:break
  patch=binary_opening(binary_closing(patch,iterations=2),iterations=3)
  for geo,k in shapes(patch.astype('uint8'),mask=patch,transform=Affine(.75,0,a-.375,0,.75,b-.375)):
   for q in sh.get_parts(shape(geo).buffer(0).intersection(p)):
    if q.area<48:continue
    poly=q.simplify(1.52)
    if len(poly.exterior.coords)>35:continue
    v=grid[sh.contains_xy(poly,x,z)]
    if not len(v):continue
    top=round(float(np.percentile(v,48)),1)
    if top-rt<2.3:continue
    out.append([top,np.round(poly.exterior.coords,1).tolist()[:-1]])
 return out
table=json.load(open('ref/roofs.json'));roofs={};blocks=[]
for i,n,k,l,p,base in data['b']:
 q=Polygon(p[0],p[1:]).buffer(0)
 if k!='roof':blocks.append(q)
 if i not in table:continue
 a,b,c,d=table[i];rt=round(b-349.3,1)
 if q.area>950 and c-a>3.15:rt=round(a-349.3,1)
 if i in ['1159796913','1201398774','1035487348'] or rt-base<2.8:continue
 ext=roofParts(q,rt) if q.area>700 and (d-a)>3.1 and i not in ['104324','737379800','102371244','1587904791','102359673','102359672','103095122'] else []
 roofs[i]=[rt,ext]
Path('public/roofs.json').write_text(json.dumps(roofs,separators=(',',':')))
print('roof levels',len(roofs),sum(len(v[1]) for v in roofs.values()))
# Preserve the generated perimeter forest, replace the central campus vegetation with actual canopy peaks.
h=np.fromfile('public/height.bin',dtype='<i2').reshape((401,671))*.01
trees=[p for p in json.load(open('public/trees.json')) if not (-1110<p[0]<780 and -305<p[1]<510)]
paths=[LineString(a).buffer(w*.5+.72) for t,w,a,*_ in data['paths']]
mask=unary_union([q.buffer(.95) for q in blocks]+paths+[box(-325,-24,95,21),box(-86,-75,85,74),box(-502,74,-296,177),box(71,-14,272,9),box(87,11,156,36),box(246,-69,303,-10),box(124,-68,247,-52),box(-44,-98,62,-64),box(175,52,232,76),box(-595,-15,-471,19),box(-325,-20,-253,37)])
sh.prepare(mask)
z,x=np.mgrid[-305:510, -1110:780]
e=surface(x,z)-349.3
can=e-map_coordinates(h,[(z+640)/4,(x+1500)/4],order=1)
can=gaussian_filter(can,.85)
hits=(maximum_filter(can,size=7)==can)&(can>3.3)
peaks=sorted(zip(can[hits],x[hits],z[hits]),reverse=True);rng=np.random.default_rng(1965)
placed=np.zeros_like(hits)
for ht,a,b in peaks:
 if sh.contains_xy(mask,a,b) or placed[b+305,a+1110]:continue
 i,j=b+305,a+1110;r=max(3,int(ht*.31))
 placed[max(i-r,0):i+r,max(j-r,0):j+r]=1
 trees.append([int(a),int(b),round(min(36,float(ht)+.35),1),int(rng.random()<(0.66 if ht>12 else .16))])
print('mapped canopy',len(peaks),'total',len(trees))
Path('public/trees.json').write_text(json.dumps(trees,separators=(',',':')))
