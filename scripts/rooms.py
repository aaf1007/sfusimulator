from photos import *
import re
base='https://www.sfu.ca/its-dav/surrey-web/b/aq/'
grid({a[:-4]:base+a for a in re.findall(r'href="(aq\.[23][^.]+\.[fr]\.jpg)"',open('ref/rooms.lst').read())},'classrooms')
