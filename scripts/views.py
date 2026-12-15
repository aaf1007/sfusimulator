import sys
from PIL import Image,ImageDraw
from pathlib import Path
import numpy as np
from collections import Counter
pics=[]
for f in sorted(Path('ref/views').glob('*.jpg')):
 im=Image.open(f).convert('RGB')
 if sys.argv[1] not in ['all',f.name.split('_')[0]]:continue
 a=np.array(im.resize((64,32)))
 d=Counter((a.astype('int32')//36@[100,10,1]).flatten()).most_common(1)[0][1]/a.shape[0]/a.shape[1]
 pics.append([int(100*d),f.stem,im])
pics.sort(key=lambda x:-x[0])
pics=pics[int(sys.argv[2]):int(sys.argv[3])]
w=168;h=112
out=Image.new('RGB',(w*5,h*((len(pics)+4)//5)),(26,36,42));d=ImageDraw.Draw(out)
for i,(score,title,im) in enumerate(pics):
 im.thumbnail((w-2,h-13));x=i%5*w;y=(i//5)*h
 out.paste(im,(x,y));d.text((x+2,y+h-15),title.split('_',1)[1]+' '+str(score))
out.save('ref/views.jpg',quality=92)
