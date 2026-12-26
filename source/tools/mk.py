import numpy as np, subprocess, base64, json
from scipy.signal import butter, sosfilt
SR=32000; rng=np.random.default_rng(5)
def bp(x,a,b): return sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),x)
def lp(x,a): return sosfilt(butter(2,a,'low',fs=SR,output='sos'),x)
def door(up):
    d=1.55; n=int(SR*d); t=np.arange(n)/SR; o=np.zeros(n)
    rum=lp(rng.normal(size=n),170)*2.2*np.interp(t,[0,.08,1.25,1.4,d],[0,1,.8,.05,0]); o+=rum
    ph=0; i=0
    k=np.interp(t,[0,.2,1.0,1.35],[9,24,26,12] if up else [12,26,24,10])
    acc=np.cumsum(k)/SR; ticks=np.searchsorted(acc,np.arange(1,int(acc[int(1.32*SR)])))
    for j in ticks:
        L=int(.05*SR); e=np.exp(-np.arange(L)/SR/.008); f=rng.uniform(1700,2900)
        c=bp(rng.normal(size=L),900,5200)*e*1.1+np.sin(2*np.pi*f*np.arange(L)/SR)*e*.16+np.sin(2*np.pi*rng.uniform(320,460)*np.arange(L)/SR)*np.exp(-np.arange(L)/SR/.016)*.5
        m=min(L,n-j); o[j:j+m]+=c[:m]*rng.uniform(.55,1)
    j=int(1.34*SR); L=n-j; e=np.arange(L)/SR; o[j:]+=np.sin(2*np.pi*(74-30*e)*e)*np.exp(-e/.06)*2.4+bp(rng.normal(size=L),500,3800)*np.exp(-e/.02)*1.6
    s=lp(o,7800); 
    r=np.zeros(n)
    for dly,g in ((.023,.35),(.041,.24),(.067,.15)): q=int(dly*SR); r[q:]+=lp(s,2600)[:-q]*g
    return s+r
def kerb():
    d=.42;n=int(SR*d);t=np.arange(n)/SR;o=np.zeros(n)
    for a in (0,.17):
        j=int(a*SR);e=t[:n-j];o[j:]+=np.sin(2*np.pi*(62+26*np.exp(-e/.02))*e)*np.exp(-e/.05)*(1 if a==0 else .75)+lp(rng.normal(size=n-j),420)*np.exp(-e/.03)*1.2
    return o
def gun():
    d=.75;n=int(SR*d);t=np.arange(n)/SR;f=np.interp(t,[0,.1,.5,.75],[60,210,230,40]);ph=np.cumsum(f)/SR
    env=np.interp(t,[0,.02,.52,.75],[0,1,1,0]);z=np.sign(np.sin(2*np.pi*ph))*.35+bp(rng.normal(size=n),1800,7000)*(.5+.5*np.sin(2*np.pi*ph))*.8
    clk=np.zeros(n)
    for j in range(int(.16*SR),int(.5*SR),int(SR/26)): L=int(.02*SR);clk[j:j+L]+=bp(rng.normal(size=L),700,3500)*np.exp(-np.arange(L)/SR/.005)*2
    return z*env+clk
P={}
for k,x in dict(door_up=door(1),door_down=door(0),kerb=kerb(),air_gun=gun()).items():
    x=x/np.abs(x).max()*.86; (x*32767).astype('<i2').tofile(k+'.raw')
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','1','-i',k+'.raw','-b:a','56k',k+'.mp3'],check=True)
    P[k]=base64.b64encode(open(k+'.mp3','rb').read()).decode()
open('../src/99v0b-place-sounds.html','w').write('''<script>
/* sounds of the places by the road: the roller door, the kerb, the air gun. Made for this game */
(function(){ var P = '''+json.dumps(P)+''', B = {}, busy = {};
function live(){ return typeof AC !== "undefined" && AC && AC.state === "running" && typeof A !== "undefined" && A && A.fxBus; }
window.PLACE_SND = function(n, g, rate){ if (!live() || !P[n]) return; var go = function(){ try{ var s = AC.createBufferSource(), v = AC.createGain(); s.buffer = B[n]; s.playbackRate.value = rate || 1; v.gain.value = g === undefined ? .5 : g; s.connect(v); v.connect(A.fxBus); s.onended = function(){ v.disconnect(); }; s.start(); }catch(e){} };
  if (B[n]) return go(); if (busy[n]) return; busy[n] = 1; try{ var s = atob(P[n]), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); var r = AC.decodeAudioData(a.buffer, function(b){ B[n] = b; go(); }, function(){ busy[n] = 0; }); if (r && r.catch) r.catch(function(){ busy[n] = 0; }); }catch(e){ busy[n] = 0; } };
})();
</script>
''')
print({k:len(v) for k,v in P.items()})
