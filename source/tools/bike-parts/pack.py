# turns the pictures into source/src/97r8e-bike-pics.html, cropped to what is on them. BIKE_AT keeps where the crop sat in the full picture
import base64,io,json
from PIL import Image
o='/home/claude/w/rt/out/'; S={'whS':.62,'whC':.62,'lnk0':.5,'lnk1':.5,'can':.45,'round':.8,'discS':.7,'discC':.7,'meter':.6,'gauge':.6,'batt':.8,'tSn':.7,'tSb':.7,'tCn':.7,'tCb':.7,'fSU':.7,'fSL':.7,'fCU':.7,'fCL':.7,'calS':.7,'calC':.7,'spk':.8,'pul':.8,'armS':.8,'armC':.8}
N='spk pul lnk0 lnk1 armS armC whS whC tSn tSb tCn tCb gauge batt meter fSU fSL fCU fCL calS calC sight cockS cockC levSL levSR levCL levCR tnkS tnkC discS discC round can bench'.split()
pics={};at={};tot=0
for n in N:
    im=Image.open(o+n+'.png'); w,h=im.size; b=im.getbbox() or (0,0,w,h); im=im.crop(b); k=S.get(n,1); im=im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),Image.LANCZOS)
    if im.getextrema()[3][0]==255: im=im.convert('RGB')
    f=io.BytesIO(); im.save(f,'WEBP',quality=84,alpha_quality=88,method=6); d=f.getvalue(); tot+=len(d); pics[n]='data:image/webp;base64,'+base64.b64encode(d).decode(); at[n]=[round(b[0]/w,4),round(b[1]/h,4),round((b[2]-b[0])/w,4),round((b[3]-b[1])/h,4)]; print(n,im.size,len(d))
print(tot)
open('/home/claude/loudpedal/source/src/97r8e-bike-pics.html','w').write('<script>\n/* @pack {"name":"bike-check","for":["uiCheck"],"title":"Bringing the bike in"} */\n/* parts of the two motorcycles, ray traced (tools/bike-parts), cut to what is on them. BIKE_AT: where that sat in the whole picture (left, top, width, height, 0 to 1) */\nwindow.BIKE_AT = '+json.dumps(at,separators=(',',':'))+';\nwindow.BIKE_PICS = '+json.dumps(pics,separators=(',',':'))+';\n</script>\n')
