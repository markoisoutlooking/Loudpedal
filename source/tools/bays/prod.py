# prod.py kind [Q AA] : every layer of one bay, cut to what is on it, as one data file for the game
import sys,os,subprocess,json,io,base64,time
import numpy as np
from PIL import Image
k=sys.argv[1]; Q=sys.argv[2] if len(sys.argv)>2 else '1'; AA=sys.argv[3] if len(sys.argv)>3 else '2'; OUT=f'out/{k}'; os.makedirs(OUT,exist_ok=True); t0=time.time(); W,H=1320//int(Q),819//int(Q)
def run(name,*a,**e):
    f=f'{OUT}/{name}.raw'; subprocess.run(['./bay',f,k,*a],env=dict(os.environ,Q=Q,AA=AA,**e),check=True); r=[]
    for g in (f,f+'.d'):
        d=open(g,'rb').read(); w,h=np.frombuffer(d[:8],np.int32); r.append(np.frombuffer(d[8:],np.uint8).reshape(h,w,4).copy()); os.remove(g)
    return r
def enc(a,mode,q):
    f=io.BytesIO(); Image.fromarray(a).convert(mode).save(f,'WEBP',quality=q,alpha_quality=90,method=5); return 'data:image/webp;base64,'+base64.b64encode(f.getvalue()).decode()
tot=[0]
def cut(b,d=None,q=82,full=False):
    ys,xs=np.where(b[...,3]>6)
    if not len(ys): return None
    x0,x1,y0,y1=(0,b.shape[1],0,b.shape[0]) if full else (xs.min(),xs.max()+1,ys.min(),ys.max()+1); B=b[y0:y1,x0:x1]; op=B[...,3].min()==255
    r=[int(x0),int(y0),int(x1-x0),int(y1-y0),enc(B,'RGB' if op else 'RGBA',q)]
    if d is not None and d[...,:3].max()>8:
        D=d[y0:y1,x0:x1]; r.append(enc(D,'RGB',76))
    tot[0]+=sum(len(z) for z in r[4:]); return r
o={'w':W,'h':H}
if os.environ.get('ONLY'): # one new part, put into the pictures that are there
    n=os.environ['ONLY']; b,_=run('p','part',n); f,_=run('p','free',n); o=json.load(open(f'{OUT}/bay.json')); fit=cut(b); a0,a1=(b[...,3]>128).sum(),(f[...,3]>128).sum(); o['parts'][n]=[fit]+([cut(f)] if 1-a0/max(1,a1)>.03 else []); json.dump(o,open(f'{OUT}/bay.json','w')); print(k,n,round(1-a0/max(1,a1),2),fit[:4]); sys.exit()
b,d=run('back','back'); b[...,3]=255; o['back']=cut(b,d,84,True); b,d=run('front','front'); o['front']=cut(b,d,84)
names=subprocess.run(['./bay','x',k,'list'],capture_output=True,text=True).stdout.split(); o['parts']={}
for n in names:
    b,_=run('p','part',n); fit=cut(b)
    if n=='airbox': o['parts'][n]=[fit]; continue
    f,_=run('p','free',n); a0,a1=(b[...,3]>128).sum(),(f[...,3]>128).sum(); hid=1-a0/max(1,a1); o['parts'][n]=[fit]+([cut(f)] if hid>.03 else []); print(n,round(hid,2),fit and fit[:4],flush=True)
if k not in "RBO":
    o['hood']=[]; o['at']=[0,.05,.12,.2,.28,.37,.46,.55,.64,.73,.82,.91,1.0,1.10]
    for a in o['at']: b,d=run('h','hood',HA=str(a)); o['hood'].append(cut(b,d,78))
nm=k.lower(); json.dump(o,open(f'{OUT}/bay.json','w')); print(k,'KB',tot[0]//1024,'s',round(time.time()-t0))
