import requests,bs4,concurrent.futures,urllib.parse as u
from PIL import Image,ImageDraw
from pathlib import Path
from io import BytesIO
def get(url):
 r=requests.get(url,timeout=30)
 return bs4.BeautifulSoup(r.text,'html.parser')
def save(data):
 i,url=data
 try:
  im=Image.open(BytesIO(requests.get(url,timeout=22).content)).convert('RGB')
  if im.width<220:return
  im.thumbnail((1500,1100)); im.save('ref/'+i+'.jpg',quality=90)
  return i
 except Exception as e:pass
def grid(links,name):
 with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
  imgs=[i for i in pool.map(save,links.items()) if i]
 if not imgs:return
 grid=Image.new('RGB',(1000,160*((len(imgs)+3)//4)));d=ImageDraw.Draw(grid)
 for j,i in enumerate(imgs):
  im=Image.open('ref/'+i+'.jpg');im.thumbnail((248,138));x=j%4*250;y=j//4*160;grid.paste(im,(x,y));d.text((x,y+139),i)
 grid.save('ref/'+name+'.jpg');print(imgs)
if __name__=='__main__':
 base='https://www.sfu.ca/fs/campus-maps/directory-of-buildings/'
 pages=list(dict.fromkeys([u.urljoin(base,a['href']) for a in get(base).select('a[href*="/directory-of-buildings/"]') if a['href'].endswith('.html')]))
 def first(s):
  try:
   pics=[u.urljoin(s,a['src']) for a in get(s).select('img[src]') if 'main_content' in a['src'] or 'dam/sfu/fs' in a['src']]
   if pics:return s.split('/')[-1][:-5],pics[0]
  except:pass
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:links=dict(p for p in pool.map(first,pages) if p)
 links.update({'aq'+str(i):'https://raw.githubusercontent.com/larrygyvr/SFU-Interactive-Map-App/HEAD/AQ_'+str(i)+'.jpg' for i in [1,2,3]})
 grid(links,'directory')
