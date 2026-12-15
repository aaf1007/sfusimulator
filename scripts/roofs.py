import tempfile,zlib,requests,rasterio,numpy as np
from rasterio.windows import from_bounds
url='https://www.arcgis.com/sharing/rest/content/items/c342fb900ee04aa4ab24a3054fde5ef3/data'
with tempfile.NamedTemporaryFile(suffix='.tif',dir='ref') as tmp:
 dec=zlib.decompressobj(-15)
 start=1162;stop=1570364338
 while start<stop:
  end=min(start+33554432,stop)-1
  for retry in range(4):
   try:
    req=requests.get(url,headers={'Range':f'bytes={start}-{end}'},timeout=70)
    assert req.status_code==206 and len(req.content)==end-start+1
    break
   except Exception:
    if retry==3:raise
  tmp.write(dec.decompress(req.content));start=end+1
 tmp.write(dec.flush());tmp.flush()
 with rasterio.open(tmp.name) as src:
  print(src.bounds,src.crs)
  w=from_bounds(504400,5457100,507400,5459500,src.transform).round_offsets().round_lengths()
  patch=src.read(1,window=w)
  with rasterio.open('ref/surface.tif','w',driver='GTiff',width=w.width,height=w.height,count=1,dtype=patch.dtype,transform=src.window_transform(w),crs=src.crs,compress='deflate') as dst:dst.write(patch,1)
