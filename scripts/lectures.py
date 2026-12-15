from photos import *
import re
links={}
for name in ['ssc','wmc','blu','swh','rcb','aq','tasc2','edb','secb']:
 base='https://www.sfu.ca/its-dav/surrey-web/b/'+name+'/'
 files=[a.get('href','') for a in get(base).select('a')]
 print(name,[f[:-6] for f in files if f.endswith('.f.jpg')])
 for f in files:
  if f.endswith('.f.jpg') and (name!='aq' or '50' in f):links[f[:-4]]=base+f
grid(links,'halls')
