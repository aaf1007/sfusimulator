import sys,math
from PIL import Image
w=int(sys.argv[1]);names=sys.argv[2:]
a=[Image.open('ref/'+n+'.jpg') for n in names]
for im in a: im.thumbnail((w,w))
h=max(im.height for im in a)
g=Image.new('RGB',(w*2,h*math.ceil(len(a)/2)))
for j,im in enumerate(a):g.paste(im,(w*(j%2),h*(j//2)))
g.save('ref/sheet.jpg',quality=94)
