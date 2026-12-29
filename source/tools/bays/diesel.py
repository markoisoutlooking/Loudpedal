# diesel.py [write] : the diesels' valve covers with injectors and fuel lines, put into the bench engines (98e5) in place of the covers with spark coils
import sys,os,re,json,io,base64,subprocess
import numpy as np
from PIL import Image
S=os.environ.get('SRC') or os.path.dirname(os.path.abspath(__file__))+'/../../src'; R=1.3; LINE=(53,112.5,.4225,604)
def ray(k):
    f=f'/tmp/{k}.raw'; subprocess.run(['./bay',f,k,'free','cover'],env=dict(os.environ,AA='2'),check=True); d=open(f,'rb').read(); w,h=np.frombuffer(d[:8],np.int32); return Image.fromarray(np.frombuffer(d[8:],np.uint8).reshape(h,w,4),'RGBA')
def put(z,l): # l: picture, dots to a pixel, where its middle goes
    m=60; o=Image.new('RGBA',(round((z[0]+2*m)*R),round((z[1]+2*m)*R)))
    for im,k,c in l: a=im.convert('RGBa').resize((round(im.width/k*R),round(im.height/k*R)),Image.LANCZOS).convert('RGBA'); t=Image.new('RGBA',o.size); t.paste(a,(round((c[0]+m)*R-a.width/2),round((c[1]+m)*R-a.height/2))); o=Image.alpha_composite(o,t)
    b=o.getbbox(); p=o.crop(b); f=io.BytesIO(); p.save(f,'WEBP',quality=84,alpha_quality=90,method=6); return [round(b[0]/R-m,1),round(b[1]/R-m,1),round((b[2]-b[0])/R,1),round((b[3]-b[1])/R,1),'data:image/webp;base64,'+base64.b64encode(f.getvalue()).decode()]
for core,eng,l in (('i6d','dsl',[('D6',1.65,(320.6,217.8))]),('v8p','dslv8',[('DF',1.8975,(470.5,148)),('DN',1.8975,(231.3,373))])):
    f=f'{S}/98e5-{core}-engine-pics.html'; s=open(f).read(); i=s.index('ENG3D["%s"] = '%core)+len('ENG3D["%s"] = '%core); j=s.rindex('}')+1; E=json.loads(s[i:j]); q=put(E['z'],[(ray(k),a,c) for k,a,c in l]); print(core,q[:4],len(q[4])//1024,'KB, was',len(E['out'][eng][0][0][4])//1024); E['out'][eng][0][0]=q; E['out'][eng][1][0]=q
    if core=='i6d': # the intake was drawn with the pale cover shining on it: take those smudges off, below the pipe
        t=E['out'][eng][0][1]; im=Image.open(io.BytesIO(base64.b64decode(t[4].split(',')[1]))).convert('RGBA'); a=np.array(im); yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]]; X=t[0]+xx*t[2]/a.shape[1]; Y=t[1]+yy*t[3]/a.shape[0]; cut=(Y>LINE[0]+(X-LINE[1])*LINE[2])&(X<LINE[3])|(Y>281); a[cut]=0; f2=io.BytesIO(); Image.fromarray(a).save(f2,'WEBP',quality=88,alpha_quality=95,method=6); t[4]='data:image/webp;base64,'+base64.b64encode(f2.getvalue()).decode()
    open(f,'w').write(s[:i]+json.dumps(E,separators=(',',':'))+s[j:])
