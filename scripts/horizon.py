"""Build a continuous height field from the edge of the 4 m campus grid
to the distant Coast Mountains. Reproject each observation into the same
rotated UTM frame as the game. RGB represents built land, trees and water.

Sources
    https://registry.opendata.aws/terrain-tiles/
    https://esa-worldcover.org/en/data-access (ESA WorldCover 2021 v200)
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from io import BytesIO
import math
import numpy as np
from PIL import Image
from pyproj import Transformer
import rasterio
from rasterio.windows import Window
import requests
from scipy.ndimage import map_coordinates, gaussian_filter

cache=Path('ref')
cache.mkdir(exist_ok=True)
out=Path('public')
cs,sn=math.cos(.2327),math.sin(.2327)
project=Transformer.from_crs(26910,4326,always_xy=True)
N,J=1024,150
def coordinates(angular,radial):
    a=np.arange(angular,dtype=float)*(2*math.pi/angular)
    v=(np.arange(radial,dtype=float)/(radial-1)).reshape(-1,1)
    u,w=np.sin(a),-np.cos(a)
    edge=1/np.maximum(np.maximum(u/1180,-u/1500),np.maximum(w/960,-w/640))
    r=edge+180*(np.power(300,v)-1)
    x,z=r*u,r*w
    lon,lat=project.transform(506070.53+cs*x-sn*z,5458466.9-sn*x-cs*z)
    return r,lon,lat

def tile(pair):
    x,y,zoom=pair
    file=cache/(f't{x}_{y}.png' if zoom==10 else f't{zoom}-{x}_{y}.png')
    if not file.exists():
        url=f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{x}/{y}.png'
        data=requests.get(url,timeout=35)
        data.raise_for_status()
        Image.open(BytesIO(data.content)).verify()
        file.write_bytes(data.content)
    raw=np.asarray(Image.open(file),dtype=float)
    return raw[:,:,0]*256+raw[:,:,1]+raw[:,:,2]/256-32768

def terrain(lon,lat,zoom):
    i=(lon+180)/360*2**zoom
    j=(1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)*2**(zoom-1)
    xs=range(int(i.min()-.01),int(i.max()+.01)+1)
    ys=range(int(j.min()-.01),int(j.max()+.01)+1)
    with ThreadPoolExecutor(5) as pool:
        tiles=list(pool.map(tile,[(x,y,zoom) for y in ys for x in xs]))
    field=np.block([tiles[l:l+len(xs)] for l in range(0,len(tiles),len(xs))])
    return map_coordinates(field,[(j-min(ys))*256-.5,(i-min(xs))*256-.5],order=1)

def landuse(lon,lat):
    result=np.zeros(lon.shape,dtype='uint8')
    for column in (123,126):
        mask=((lon>=-column)&(lon<3-column)&(lat>=48)&(lat<51))
        i=np.clip(((lon[mask]+column)*12000).astype(int),0,35999)
        j=np.clip(((51-lat[mask])*12000).astype(int),0,35999)
        a,b,c,d=i.min(),j.min(),i.max()+1,j.max()+1
        name=f'ESA_WorldCover_10m_2021_v200_N48W{column}_Map.tif'
        file=cache/f'{name}-{a}-{b}-{c}-{d}.npy'
        if not file.exists():
            url='https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/'+name
            print('Sampling ESA land classes',name,(c-a,d-b),flush=True)
            with rasterio.Env(GDAL_HTTP_CONNECTTIMEOUT='22',GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='tif'):
                with rasterio.open(url) as dataset:
                    sub=dataset.read(1,window=Window(a,b,c-a,d-b))
            np.save(file,sub)
        result[mask]=np.load(file,mmap_mode='r')[j-b,i-a]
    return result

if __name__=='__main__':
    r,lon,lat=coordinates(N,J)
    h=terrain(lon,lat,10)
    near=r<9100
    detail=terrain(lon[near],lat[near],12)
    w=np.clip((9100-r[near])/3500,0,1)
    h[near]=h[near]*(1-w)+detail*w
    # Reduce very distant elevations for earth curvature and refraction.
    h-=r*r/(2*6371000)*.86
    print('Relief',np.round([h.min(),h.max()]),flush=True)
    m,lo,la=coordinates(N*3,(J-1)*4+1)
    classes=landuse(lo,la)
    mask=classes[::4,::3]==80
    h[mask&(h<26)]=-.44
    h[(~mask)&(h<1.)]=1.4
    np.clip(h,-1000,3000,out=h)
    np.round(h*10).astype('<i2').tofile(out/'region.bin')
    bands=[]
    for ids in [[50],[10,95],[80]]:
        q=np.isin(classes,ids).astype(float)
        bands.append(gaussian_filter(q,(.353,.535),mode=('nearest','wrap')))
    pixels=np.stack(bands,axis=-1)
    Image.fromarray(np.round(pixels*255).astype('uint8')).save(out/'region.webp',quality=90,method=5)
    print('Calibrated radial mesh',h.shape,'Land class panorama',pixels.shape,flush=True)
