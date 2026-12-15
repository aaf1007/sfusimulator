from geo import *
from scipy.ndimage import gaussian_filter,map_coordinates
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import cKDTree
P=[]
for f in ['heights','heights2']:
 for ft in json.load(open('ref/'+f+'.json'))['features']:
  for line in ft['geometry']['paths']:
   a=local(line)
   P.extend((x,y,ft['attributes']['Elevation']) for x,y in a if -1800<x<1500 and -1000<y<1300)
a=np.array(P); print(len(a))
Z,X=np.mgrid[-640:961:4,-1500:1181:4];h=LinearNDInterpolator(a[:,:2],a[:,2])(X,Z)
m=np.isnan(h)
h[m]=a[cKDTree(a[:,:2]).query(np.c_[X[m],Z[m]])[1],2]
h=gaussian_filter(h,.9)
np.save('ref/heights.npy',h)
for z in range(-200,261,20):print('%4s'%z,(' '.join('%3s'%round(n) for n in h[(z+640)//4,275:451:10])))
for i in ['32526866','639911013','737392383','737392382','737379800','102371244','102359673','32894624','260067662']:
 print(i,np.array(ways[i][0]).round(1).tolist()[:35])
for p,t,i in polys:
 if t.get('leisure')=='pitch' or t.get('leisure')=='track':print(i,*np.rint(p.bounds).astype(int),t.get('name',''),t.get('sport',''))
print(Counter(t.get('highway') for a,t in ways.values()))
