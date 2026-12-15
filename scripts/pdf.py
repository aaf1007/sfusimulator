import pymupdf as pdf,sys
for arg in sys.argv[1:]:
 name,num,width=arg.split(':')
 d=pdf.open('ref/'+name+'.pdf');p=d[int(num)-1];print(name,len(d),p.rect);s=int(width)/p.rect.width;p.get_pixmap(matrix=pdf.Matrix(s,s)).save('ref/'+name+num+'.png')
