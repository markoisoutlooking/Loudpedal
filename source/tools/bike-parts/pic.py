import sys,struct
from PIL import Image
d=open(sys.argv[1],'rb').read();w,h=struct.unpack('ii',d[:8]);im=Image.frombytes('RGBA',(w,h),d[8:]);
if len(sys.argv)>3: im=im.resize((int(w*float(sys.argv[3])),int(h*float(sys.argv[3]))),Image.LANCZOS)
im.save(sys.argv[2],quality=int(sys.argv[4]) if len(sys.argv)>4 else 90,method=6)
