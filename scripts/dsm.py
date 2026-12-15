from geo import *
import rasterio
from scipy.ndimage import map_coordinates
ds=rasterio.open('ref/surface.tif');raster=ds.read(1)
to_dsm=pyproj.Transformer.from_crs(26910,3157,always_xy=True)
def surface(x,z):
 a,b=to_dsm.transform(506070.53+cs*x-sn*z,5458466.9-sn*x-cs*z)
 i,j=~ds.transform*(a,b)
 return map_coordinates(raster,[np.asarray(j)-.5,np.asarray(i)-.5],order=0)
if __name__=='__main__':
 Z,X=np.mgrid[-220:250:1.,-580:350:1.]
 y=surface(X,Z)
 print(np.percentile(y,[0,25,50,75,100]))
 for x,z in [(-30,0),(0,0),(0,60),(-60,0),(-70,0),(-97,0),(-121,0),(-131,0),(-140,0),(-230,0),(-250,0),(-268,0),(-300,0),(-416,130)]:
  print((x,z),np.median(y[z+218:z+222,x+578:x+582]))
 roofs={}
 for i,n,k,l,p,base in json.load(open('public/campus.json'))['b']:
  q=Polygon(p[0],p[1:]).buffer(-1.4)
  if q.is_empty:continue
  a,b,c,d=q.bounds;z,x=np.mgrid[b:d:.75,a:c:.75]
  m=sh.contains_xy(q,x,z);e=surface(x[m],z[m])
  if not len(e):continue
  pct=np.percentile(e,[12,50,74,91]).round(1)
  roofs[i]=pct.tolist()
  if n and -650<a<300:print(n[:20],*pct)
 Path('ref/roofs.json').write_text(json.dumps(roofs))
 np.save('ref/detail.npy',y)
