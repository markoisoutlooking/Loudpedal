import numpy as np, subprocess, base64, json
from scipy.signal import butter, sosfilt
SR=32000; rng=np.random.default_rng(9)
def bp(x,a,b): return sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),x)
def bell(f,d,k=.16):
    t=np.arange(int(SR*d))/SR; return (np.sin(2*np.pi*f*t)+.32*np.sin(2*np.pi*f*2.01*t)*np.exp(-t/.05)+.14*np.sin(2*np.pi*f*3.98*t)*np.exp(-t/.02))*np.exp(-t/k)*np.minimum(1,t/.004)
def seq(ns,d):
    o=np.zeros(int(SR*d))
    for a,f,g,k in ns: j=int(a*SR); b=bell(f,d-a,k)*g; o[j:j+len(b)]+=b
    w=o.copy()
    for dl,g in((.031,.2),(.057,.14),(.09,.09)): q=int(dl*SR); w[q:]+=o[:-q]*g
    return w
def paper():
    d=.62;n=int(SR*d);t=np.arange(n)/SR;o=np.zeros(n)
    for a,l,g in((0,.16,.8),(.15,.12,.6),(.27,.2,1)):
        j=int(a*SR);L=int(l*SR);x=bp(rng.normal(size=L),900,6800)*np.sin(np.pi*np.arange(L)/L)**1.5; x*=.55+.45*np.repeat(rng.random(L//160+1),160)[:L]; o[j:j+L]+=x*g
    j=int(.44*SR);L=n-j;o[j:]+=bp(rng.normal(size=L),260,1500)*np.exp(-np.arange(L)/SR/.022)*1.5
    return o
S=dict(turn=seq([(0,740,.6,.09)],.3),far=seq([(0,659,.8,.16),(.15,880,1,.22)],.8),near=seq([(0,880,.9,.09),(.12,880,.9,.09),(.24,1175,1,.2)],.8),there=seq([(0,659,.8,.2),(.11,880,.8,.2),(.22,1109,.9,.25),(.33,1319,1,.4)],1.25),paper=paper())
P={}
for k,x in S.items():
    x=x/np.abs(x).max()*.8;(x*32767).astype('<i2').tofile(k+'.raw')
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','1','-i',k+'.raw','-b:a','56k',k+'.mp3'],check=True);P[k]=base64.b64encode(open(k+'.mp3','rb').read()).decode()
open('../src/99v2-nav-sounds.html','w').write('''<script>
/* the guide's sounds: a new sign, soon, now, you are there, the map unfolds. Made for this game */
(function(){ var P = '''+json.dumps(P)+''', B = {}, K = ["turn","far","near","there","paper"], G = [.10,.34,.42,.42,.40], last = 0;
window.NAV_SND = function(i){ if (typeof AC === "undefined" || !AC || AC.state !== "running" || typeof A === "undefined" || !A || !A.fxBus) return; var n = K[i], go = function(){ try{ var s = AC.createBufferSource(), v = AC.createGain(); s.buffer = B[n]; v.gain.value = G[i]; s.connect(v); v.connect(A.fxBus); s.onended = function(){ v.disconnect(); }; s.start(); }catch(e){} }; if (B[n]) return go(); var b = atob(P[n]), u = new Uint8Array(b.length); for (var j = 0; j < b.length; j++) u[j] = b.charCodeAt(j); AC.decodeAudioData(u.buffer, function(q){ B[n] = q; go(); }, function(){}); };
})();
</script>
''')
print(sum(map(len,P.values())))
