/* ================================================================
   Audio wrapper — sliders, straight pipe, tunnel echo, EV whine, radio volume
   ================================================================ */
let echoNodes = null;
/* tunnel: one shared stereo reverb with a generated room response. A few
   hard slaps off the walls, then a tail whose top end dies first. Fed from
   the master and returned to the EQ, and unplugged outside the tunnel so
   it costs a phone nothing on the open road. */
function tunnelResponse(){
  const sr = AC.sampleRate, L = Math.round(sr*1.5), b = AC.createBuffer(2, L, sr);
  for (let ch=0;ch<2;ch++){
    const d = b.getChannelData(ch); let lp = 0;
    for (let i=0;i<L;i++){
      const t = i/sr, k = 0.10 + 0.55*Math.exp(-t/0.28);
      lp += ((Math.random()*2-1) - lp)*k;
      d[i] = lp*(1-Math.exp(-t/0.012))*Math.exp(-t/0.36)*(1 - i/L);
    }
    [[0.017,0.9],[0.026,-0.7],[0.041,0.6],[0.058,-0.5],[0.083,0.38],[0.117,-0.28]].forEach(([t, g], n) => {
      const i0 = Math.round((t + (ch ? 0.0031 : 0)*(n%2 ? 1 : -1))*sr);
      for (let i=0;i<60;i++) d[i0+i] += g*1.6*Math.exp(-i/9)*(i ? 0.5 : 1);
    });
  }
  return b;
}
function updateEcho(){
  const on = S.inTunnel && S.sound;
  if (!echoNodes){
    if (!on) return;
    const hp = AC.createBiquadFilter(), cv = AC.createConvolver(), wet = AC.createGain();
    hp.type = "highpass"; hp.frequency.value = 200; wet.gain.value = 0;
    cv.buffer = tunnelResponse(); hp.connect(cv); cv.connect(wet); wet.connect(A.eq.hp);
    echoNodes = { hp, wet, on:false, offAt:0 };
  }
  const e = echoNodes;
  if (on && !e.on){ A.master.connect(e.hp); e.on = true; }
  if (on) e.offAt = 0;
  else if (e.on){ if (!e.offAt) e.offAt = AC.currentTime + 2.2; else if (AC.currentTime > e.offAt){ A.master.disconnect(e.hp); e.on = false; } }
  setP(e.wet.gain, on ? 0.42 : 0, on ? 0.12 : 0.35);
}
function updateAudio(){
  HAPTIC.frameAt = performance.now();
  updateAudioCore();
  if (!AC || !A) return;
  updateEcho();
  /* "Old" voice only: electric whine through the turbo oscillator */
  if (SND_AB === "old" && eng().electric && S.engineOn){
    setP(A.turboOsc.frequency, 380 + A.sm.rpm * 0.30, 0.08);
    setP(A.turboGain.gain, (0.002 + clamp(A.sm.rpm/eng().redline,0,1)*0.007)*SND.turbo, 0.10);
  }
  updateRadio();
}
/* radio volume, next to the other sound sliders */
SND.radio = 1;
(function(){
  const r = document.getElementById("sndRadio"), o = document.getElementById("sndRadioOut");
  if (r) r.addEventListener("input", () => { SND.radio = +r.value/100; if (o) o.textContent = r.value + "%"; updateRadio(); });
})();
