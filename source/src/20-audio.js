/* ================================================================
   Game audio. No files: engine loops, pops, starters and tyre squeal
   are rendered in code by 21-engine-synth.js at start-up; crashes,
   sirens, horns, traffic, weather and radio by 22-sound-bank.js.

   Engine voice: every engine has 5-9 RPM anchors, each in an on-load
   and an off-load version. All loops run phase-locked (rate = rpm /
   anchor for every layer, started together), so revs crossfade between
   anchors and the throttle crossfades tone, not only volume.
   on/off layers -> load lowpass -> body -> exhaust EQ -> level -> mix,
   with a parallel saturation path for load and an intake path fed from
   the on-load layers. The old oscillator voice is kept as the "Old"
   side of the A/B button and as a last-resort fallback.
   ================================================================ */
/* rpm points an engine is recorded at: close together, so a loop is never
   stretched far enough for the pipe to change size */
function anchorsFor(lo, hi){ const n = Math.max(5, Math.round(Math.log(hi/lo)/Math.log(1.33))), a = []; for (let i=0;i<=n;i++) a.push(Math.round(lo*Math.pow(hi/lo, i/n)/10)*10); return a; }
const SAMPLE_VOICES = {
  i4t:   { anchors:anchorsFor(850,7000), db:0.0, bodyHz:215, inHz:620 },
  v8:    { anchors:anchorsFor(750,7300), db:0.8, bodyHz:185, inHz:430 },
  scv8:  { anchors:anchorsFor(800,5800), db:2.2, bodyHz:170, inHz:400 },
  v10:   { anchors:anchorsFor(950,8300), db:-0.4, bodyHz:250, inHz:780 },
  dsl:   { anchors:anchorsFor(700,4300), db:-0.6, bodyHz:165, inHz:340 },
  flat6: { anchors:anchorsFor(900,8700), db:-0.4, bodyHz:225, inHz:690 },
  rotary:{ anchors:anchorsFor(1100,8900), db:-0.2, bodyHz:240, inHz:840 },
  i3t:   { anchors:anchorsFor(900,6400), db:1.6, bodyHz:205, inHz:560 },
  na4:   { anchors:anchorsFor(950,8600), db:-0.2, bodyHz:225, inHz:740 },
  i5t:   { anchors:anchorsFor(850,7100), db:0.4, bodyHz:200, inHz:560 },
  i6t:   { anchors:anchorsFor(800,7400), db:0.2, bodyHz:205, inHz:600 },
  v6:    { anchors:anchorsFor(750,6700), db:2.0, bodyHz:195, inHz:520 },
  fpv8:  { anchors:anchorsFor(1000,8800), db:0.0, bodyHz:235, inHz:760 },
  bbv8:  { anchors:anchorsFor(700,6100), db:1.4, bodyHz:160, inHz:360 },
  v12:   { anchors:anchorsFor(900,8500), db:-0.2, bodyHz:250, inHz:820 },
  flat4t:{ anchors:anchorsFor(800,6900), db:0.4, bodyHz:190, inHz:520 },
  i6:    { anchors:anchorsFor(750,6900), db:0.4, bodyHz:215, inHz:620 },
  v6t:   { anchors:anchorsFor(750,7000), db:0.4, bodyHz:190, inHz:520 },
  ttv8:  { anchors:anchorsFor(700,6900), db:1.0, bodyHz:170, inHz:400 },
  i8:    { anchors:anchorsFor(550,4500), db:0.6, bodyHz:165, inHz:360 },
  w16:   { anchors:anchorsFor(750,6800), db:0.6, bodyHz:180, inHz:440 },
  vtwin: { anchors:anchorsFor(850,5700), db:1.0, bodyHz:175, inHz:420 },
  sb4:   { anchors:anchorsFor(1300,13200), db:-0.6, bodyHz:270, inHz:980 },
  mv4:   { anchors:anchorsFor(1300,12800), db:-0.2, bodyHz:235, inHz:900 },
  hf4:   { anchors:anchorsFor(1100,10800), db:-0.2, bodyHz:225, inHz:820 },
  sm1:   { anchors:anchorsFor(1450,8600), db:0.8, bodyHz:200, inHz:520 },
  mt3:   { anchors:anchorsFor(900,8300), db:0.8, bodyHz:180, inHz:480 },
  mv6:   { anchors:anchorsFor(1100,9800), db:0.4, bodyHz:205, inHz:700 },
  dt2:   { anchors:anchorsFor(1500,9800), db:1.2, bodyHz:165, inHz:440 },
  rot4:  { anchors:anchorsFor(1250,9300), db:-0.8, bodyHz:245, inHz:860 },
  dslv8: { anchors:anchorsFor(650,3800), db:-0.2, bodyHz:150, inHz:310 },
  ev:    { anchors:[1500,2700,4500,7200,10800],             db:-1.0, bodyHz:260, inHz:1200 }
};
const SAMPLE_FX = ["pop1","pop2","pop3","crk1","crk2","squeal"];
var SND_OUT = "speaker";   /* "speaker" (phone) | "headphones" */
var SND_AB = "new";        /* "new" synthesised recordings | "old" oscillator voice — live A/B */
/* Exhaust picker. db level, bright = lowpass opening, drive = saturation,
   body = low peak dB, e1/e2 = [Hz, Q, dB] colour peaks, pop = crackle. */
const EXH_PROFILES = {
  stock:    { db:-3.6, bright:0.58, drive:0.20, body:-0.5, e1:[1500,0.8,-7.0], e2:[ 330,1.0, 1.5], pop:0.15 },
  sport:    { db: 0.0, bright:1.05, drive:0.60, body: 1.0, e1:[1250,0.9, 1.0], e2:[ 520,1.0, 1.5], pop:0.70 },
  cat:      { db: 1.4, bright:1.24, drive:0.95, body: 2.2, e1:[1400,0.9, 3.2], e2:[ 500,1.0, 2.6], pop:0.85 },
  titanium: { db: 2.7, bright:1.55, drive:0.60, body:-5.0, e1:[2350,2.0, 9.5], e2:[1150,1.6, 4.0], pop:0.90 },
  straight: { db: 3.2, bright:1.70, drive:1.70, body: 3.5, e1:[1750,0.8, 7.0], e2:[ 460,1.0, 4.0], pop:1.30 },
  /* no pipe at all: nothing between the valves and you. The scream follows the revs (harm = which overtone of the firing beat rings),
     the idle is loud and lumpy, and no cabin or body hides it */
  open:     { db: 6.2, bright:2.35, drive:2.70, body: 4.5, e1:[2100,0.9, 9.0], e2:[ 640,0.9, 5.5], pop:1.70, harm:3, idle:3.2, bare:1 }
};
function exhProfile(){ return EXH_PROFILES[S.exhaustType] || EXH_PROFILES.sport; }

/* Per-car colour, layered over the engine: heavier bodies ring lower,
   quiet cabins and small mufflers close the top end. */
const BODY_TONE = [];
function bodyTone(i){
  if (BODY_TONE[i]) return BODY_TONE[i];
  const b = BODIES[i] || BODIES[1], n = Object.assign({ exh:1, intake:1, cabin:1, lope:0, bright:1, deep:1, rasp:1 }, b.snd);   /* bright, deep, rasp: the brand's own tone */
  let h = 7; for (const c of b.style || "") h = (h*31 + c.charCodeAt(0)) % 997;
  return BODY_TONE[i] = { exh:n.exh, intake:n.intake, cabin:n.cabin, lope:n.lope,
    deep: clamp(Math.pow(1400/(b.massKg || 1400), 0.24)/n.deep, 0.56, 1.36), rasp:n.rasp,
    open: Math.pow(clamp(0.50 + (n.exh - 0.62)*1.05, 0.46, 1.36), 1.5) * Math.pow(n.cabin, -0.7) * n.bright,
    ringHz: 620 + (h % 100)*11, ringDb: 3.0 + (h % 7)*0.7,
    air: /^(truck|bus|foodtruck)$/.test(b.style || "") };
}

/* what the bolted-on parts do to the sound: 0 stock, 1 street, 2 race.
   Parts belong to the engine in the car, not to one you only listen to. */
const NO_PARTS = { air:0, exh:0, cam:0, kit:0 };
function soundParts(E){
  const f = S.engFit; if (!f || E.electric || E.id !== eng().id) return NO_PARTS;
  const step = (v, race) => v >= race ? 2 : v > 0 ? 1 : 0;
  return { air:step(f.air, 0.04), exh:step(f.exh, 0.045), cam:step(f.cam, 0.12), kit:f.kit || 0 };
}
/* ---- sample store (rendered on demand, three engines kept) ---- */
function smpState(){
  return A.smp = A.smp || { buffers:{}, pending:{}, voice:null, set:null, active:false, recent:[] };
}
function loadSample(name){
  if (!AC || !A) return Promise.resolve(null);
  const smp = smpState();
  if (smp.buffers[name]) return Promise.resolve(smp.buffers[name]);
  if (smp.pending[name]) return smp.pending[name];
  const sr = BANK_RATE(name) || Math.min(AC.sampleRate, 48000);
  return smp.pending[name] = esynRender(name, sr).then(r => {
    delete smp.pending[name];
    if (!r) return null;
    const b = AC.createBuffer(1, r.data.length, sr);
    b.getChannelData(0).set(r.data); b._rpm = r.rpm; b._x = r.x;
    return smp.buffers[name] = b;
  }).catch(() => { delete smp.pending[name]; return null; });
}
function voiceNames(id, list){
  const out = []; list.forEach(a => out.push(id + "_" + a + "_on", id + "_" + a + "_off")); return out;
}
/* resolves true once enough of the engine exists to play it */
function preloadSamples(engineId){
  const v = SAMPLE_VOICES[engineId];
  if (!v || !A) return Promise.resolve(false);
  const smp = smpState(), a = v.anchors;
  smp.recent = [engineId].concat(smp.recent.filter(x => x !== engineId));
  const gone = smp.recent.splice(3);
  if (gone.length) Object.keys(smp.buffers).forEach(k => { if (gone.includes(k.replace(/^sim_/, "").split("_")[0])) delete smp.buffers[k]; });
  esynDrop(n => !/_(on|off)$/.test(n) || n.startsWith(engineId + "_") || n.startsWith(smp.voice + "_"));
  /* idle, middle and top first, so the car is audible quickly */
  const first = [a[0], a[a.length >> 1], a[a.length-1]];
  const ready = Promise.all(voiceNames(engineId, first).map(loadSample)).then(r => r.every(Boolean));
  SAMPLE_FX.forEach(loadSample);
  const full = Promise.all(voiceNames(engineId, a).map(loadSample)).then(r => r.every(Boolean));
  bankPreload(); START_SOUNDS.forEach(loadSample);
  /* the engine you just picked goes to the front of the queue: enough to hear it, then the rest of it */
  const rank = n => START_SOUNDS.includes(n) ? 0 : /^sim_/.test(n) ? 1 : !n.startsWith(engineId + "_") ? 2 : first.includes(+n.split("_")[1]) ? 0 : 1;
  ESYN.queue.sort((x, y) => rank(x.name) - rank(y.name));
  return { first:ready, full, firstAnchors:first, then:(f, g) => ready.then(f, g) };
}

/* ---- phase-locked layer set ---- */
function buildVoiceSet(id, anchors){
  const smp = A.smp, t = AC.currentTime, rpm = Math.max(60, A.rpmA || S.rpm || eng().idle);
  const set = { id, layers:[], on:AC.createGain(), off:AC.createGain(), rpm:0 };
  [["on", smp.onBus], ["off", smp.offBus]].forEach(([k, bus]) => {
    set[k].gain.setValueAtTime(0, t); set[k].gain.linearRampToValueAtTime(1, t + 0.09); set[k].connect(bus); });
  anchors.forEach(a => {
    const lay = { anchor:a, srcs:[], gains:[] };
    ["on","off"].forEach(k => {
      const buf = smp.buffers[id + "_" + a + "_" + k]; if (!buf) return;
      const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
      src._rpm = buf._rpm; src.playbackRate.value = rpm / buf._rpm;
      const g = AC.createGain(); g.gain.value = 0;
      src.connect(g); g.connect(set[k]); src.start(t);
      lay.srcs.push(src); lay.gains.push(g); lay.rpm = buf._rpm;
    });
    if (lay.srcs.length === 2) set.layers.push(lay);
  });
  dropVoiceSet(smp.set, 0.09);
  smp.set = set; smp.active = set.layers.length > 0;
}
function dropVoiceSet(set, fade){
  if (!set) return;
  const t = AC.currentTime;
  ["on","off"].forEach(k => { const p = set[k].gain;
    if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else { p.cancelScheduledValues(t); p.setValueAtTime(1, t); }
    p.linearRampToValueAtTime(0, t + fade); });
  set.layers.forEach(l => l.srcs.forEach(s => { try{ s.stop(t + fade + 0.02); }catch(e){} }));
  setTimeout(() => { set.on.disconnect(); set.off.disconnect(); }, (fade + 0.25)*1000);
}
function buildEngineBus(){
  const smp = A.smp, G = v => { const g = AC.createGain(); g.gain.value = v; return g; };
  const Q = (type, f, q, db) => { const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = db || 0; return b; };
  smp.onBus = G(0); smp.offBus = G(1); smp.bus = G(1);
  smp.lp = Q("lowpass", 1600, 0.4); smp.body = Q("peaking", 195, 0.8, 1.5);
  smp.e1 = Q("peaking", 1250, 0.9); smp.e2 = Q("peaking", 520, 1.0); smp.ring = Q("peaking", 900, 1.6);
  smp.am = G(1); smp.gain = G(0);
  smp.onBus.connect(smp.bus); smp.offBus.connect(smp.bus);
  smp.bus.connect(smp.lp); smp.lp.connect(smp.body); smp.body.connect(smp.e1); smp.e1.connect(smp.e2);
  smp.e2.connect(smp.ring); smp.ring.connect(smp.am); smp.am.connect(smp.gain); smp.gain.connect(A.scene);
  /* headphones: a short delayed copy added to one ear and taken from the
     other. It widens the engine and cancels out completely in mono. */
  if (AC.createChannelMerger){
    const d = AC.createDelay(0.05), hp = Q("highpass", 260, 0.5), inv = G(-1), mg = AC.createChannelMerger(2);
    d.delayTime.value = 0.0127; smp.wide = G(SND_OUT === "headphones" ? 0.34 : 0);
    smp.gain.connect(d); d.connect(hp); hp.connect(smp.wide); smp.wide.connect(mg, 0, 0); smp.wide.connect(inv); inv.connect(mg, 0, 1); mg.connect(A.scene);
  }
  /* outdoors, not in a computer: the bounce off the road and the short, dull
     scatter off bodywork and kerbs that every real recording has */
  if (AC.createConvolver){
    const cv = AC.createConvolver(), hp = Q("highpass", 170, 0.5), sr = AC.sampleRate, n = Math.round(sr*0.085), b = AC.createBuffer(2, n, sr);
    for (let ch=0;ch<2;ch++){ const x = b.getChannelData(ch); let l = 0;
      for (let i=0;i<n;i++){ const t = i/sr; l += ((Math.random()*2-1) - l)*(0.12 + 0.5*Math.exp(-t/0.012)); x[i] = l*0.16*Math.exp(-t/0.019)*(1 - i/n); }
      [[0.0019,0.55],[0.0052,-0.34],[0.0091,0.26],[0.0163,-0.20],[0.0277,0.13]].forEach(([t, g], k) => { x[Math.round((t + (ch ? 0.0004*(k+1) : 0))*sr)] += g; }); }
    cv.normalize = false; cv.buffer = b; smp.air = G(0.5);
    smp.gain.connect(hp); hp.connect(cv); cv.connect(smp.air); smp.air.connect(A.scene);
  }
  /* parallel drive: exhaust rasp that grows with load */
  const sh = AC.createWaveShaper(), curve = new Float32Array(1025), tb = Math.tanh(0.35);
  for (let i=0;i<1025;i++) curve[i] = Math.tanh(7.0*(i/512 - 1) + 0.35) - tb;
  sh.curve = curve;      /* no oversampling: its 128-sample delay would comb-filter against the dry path */
  smp.driveIn = G(0); smp.driveHp = Q("highpass", 240, 0.5); smp.driveLp = Q("lowpass", 2400, 0.5); smp.driveOut = G(0.27);
  smp.bus.connect(smp.driveIn); smp.driveIn.connect(sh); sh.connect(smp.driveHp);
  smp.driveHp.connect(smp.driveLp); smp.driveLp.connect(smp.driveOut); smp.driveOut.connect(smp.body);
  /* intake: the same pulses heard through the airbox, throttle open only */
  smp.inBp = Q("bandpass", 700, 1.1); smp.inGain = G(0);
  smp.onBus.connect(smp.inBp); smp.inBp.connect(smp.inGain); smp.inGain.connect((A.pans && A.pans.intake) || A.scene);
}
function ensureSampleVoice(engineId){
  if (!AC || !A) return false;
  const smp = smpState();
  if (!smp.bus) buildEngineBus();
  if (smp.voice === engineId) return smp.active;
  dropVoiceSet(smp.set, 0.08);
  smp.set = null; smp.voice = engineId; smp.active = false; smp.askedAt = performance.now(); smp.failed = false;
  if (!SAMPLE_VOICES[engineId]) return false;
  const job = preloadSamples(engineId), here = () => A && A.smp.voice === engineId;
  let full = false;
  job.full.then(ok => { if (!here()) return; if (ok){ full = true; buildVoiceSet(engineId, SAMPLE_VOICES[engineId].anchors); }
    else if (!smp.active) smp.failed = true; });
  job.first.then(ok => { if (ok && here() && !full) buildVoiceSet(engineId, job.firstAnchors); });
  return smp.active;
}
/* Per-frame voice control. o: id, rpm, rpmNorm, load, tone (0 closed
   throttle .. 1 full load), throttle, running, bark, body, cam gains. */
function updateSampleVoice(o){
  const smp = A && A.smp;
  if (!smp || !smp.bus) return false;
  const set = smp.set, def = SAMPLE_VOICES[o.id];
  if (!set || !smp.active || set.id !== o.id || !def){ setP(smp.gain.gain, 0, 0.03); setP(smp.inGain.gain, 0, 0.03); return false; }
  const rpm = Math.max(o.id === "ev" ? 40 : 240, o.rpm), L = set.layers;
  /* every layer gets the same relative rate at the same instant: phase lock */
  if (Math.abs(rpm - set.rpm) > rpm*0.0004){
    set.rpm = rpm;
    const t = AC.currentTime;
    for (const l of L) for (const s of l.srcs) s.playbackRate.setTargetAtTime(rpm / s._rpm, t, 0.028);
  }
  let lo = 0;
  while (lo < L.length - 1 && rpm > L[lo+1].rpm) lo++;
  const hi = Math.min(L.length - 1, lo + 1);
  let x = 0;
  if (hi !== lo && rpm > L[lo].rpm){
    x = Math.log(rpm / L[lo].rpm) / Math.log(L[hi].rpm / L[lo].rpm);
    x = clamp((x - 0.18) / 0.64, 0, 1);            /* one clean layer most of the time */
  }
  const wLo = Math.pow(Math.cos(x*Math.PI/2), 1.25), wHi = Math.pow(Math.sin(x*Math.PI/2), 1.25);
  for (let i=0;i<L.length;i++){
    const w = i === lo ? wLo : i === hi ? wHi : 0;
    setP(L[i].gains[0].gain, w, 0.030); setP(L[i].gains[1].gain, w, 0.030);
  }
  const now = AC.currentTime, exh = exhProfile(), B = o.body, tone = o.tone;
  const lift = A.liftUntil && now < A.liftUntil;
  setP(smp.onBus.gain, Math.pow(tone, 0.8), tone < 0.15 ? 0.022 : 0.03);
  setP(smp.offBus.gain, Math.pow(1 - tone, 0.7), 0.03);
  const duckF = A.duckUntil && now < A.duckUntil ? 0.55 : 1;           /* clutch bite after a shift */
  let chopF = 1;
  if (S.fuelCut && o.running){                                          /* irregular limiter chop */
    if (!A.chopNext || now >= A.chopNext){
      A.chopOn = !A.chopOn;
      A.chopNext = now + (A.chopOn ? 0.030 + Math.random()*0.040 : 0.034 + Math.random()*0.050);
    }
    chopF = A.chopOn ? (S.limiterType === "soft" ? 0.62 : 0.24) : 1;
  } else A.chopOn = false;
  /* loudness follows load first, revs second */
  const P = o.parts;
  const db = P.exh*0.7 + P.air*o.load*0.3 - 17.0 + o.rpmNorm*2.8 + o.load*5.6 + tone*3.0 + o.bark*2.2 + o.engBrake*2.6
           + (o.id === "ev" ? 0 : 8*(1 - o.load)*clamp(1 - (o.rpm - 1000)/2200, 0, 1))      /* an idle you can hear, so a start does not drop away to nothing */
           + exh.db + (exh.idle || 0)*(1 - o.load)*clamp(1 - (o.rpm - 1000)/3200, 0, 1) + def.db + (B.exh - 1)*(o.id === "ev" ? 3 : 6.5) + (o.id === "ev" ? 20*Math.log10(clamp(rpm/1500, 0.02, 1)) + o.rpmNorm*3 : 0);
  const g = o.running ? startVoice(now)*Math.pow(10, db/20) * SND.exhaust * o.camExh * o.tunnelF * duckF * chopF : 0;
  setP(smp.gain.gain, Math.min(g, 2.6), !o.running ? 0.10 : chopF < 1 || duckF < 1 || o.bark > 0.25 ? 0.014 : 0.04);
  const open = exh.bright * (1 + P.exh*0.13) * (exh.bare ? Math.max(1.05, B.open) : B.open) * o.camFilt * (S.fuelCut ? 0.7 : 1) * (lift ? 0.8 : 1);
  setP(smp.lp.frequency, clamp((900 + rpm*0.16 + o.load*3600 + tone*1500 + o.bark*1400) * open, 480, 9000), lift ? 0.015 : 0.035);
  setP(smp.body.frequency, def.bodyHz * B.deep * (SND_OUT === "speaker" ? 1.12 : 1), 0.1);
  setP(smp.body.gain, 0.8 + o.load*1.0 + exh.body + (1 - B.deep)*9, 0.09);
  const E0 = exh.harm && eng(), beat = E0 ? rpm/60*(E0.rotary ? 2 : (E0.cyl || 4)/2) : 0;
  setP(smp.e1.frequency, exh.harm ? clamp(beat*exh.harm, 700, 3400) : exh.e1[0]*Math.sqrt(B.deep), 0.1); setP(smp.e1.Q, exh.e1[1], 0.1); setP(smp.e1.gain, exh.e1[2], 0.1);
  setP(smp.e2.frequency, exh.e2[0]*B.deep, 0.1); setP(smp.e2.Q, exh.e2[1], 0.1); setP(smp.e2.gain, exh.e2[2], 0.1);
  setP(smp.ring.frequency, B.ringHz, 0.1); setP(smp.ring.gain, B.ringDb * clamp(B.exh, 0.6, 1.3), 0.1);
  setP(smp.driveIn.gain, o.running && o.id !== "ev" ? (0.10 + Math.pow(o.load, 1.2)*0.9 + o.bark*0.3) * exh.drive * (1 + P.exh*0.22 + P.cam*0.10) * B.rasp * clamp(B.exh, exh.bare ? 1 : 0.6, 1.4) : 0, 0.05);
  setP(smp.driveLp.frequency, 1500 + o.load*2300 + rpm*0.12 + o.bark*800, 0.08);
  setP(smp.inBp.frequency, clamp(def.inHz*(1 + P.air*0.12)*(0.72 + o.rpmNorm*0.75) + (S.vtecOn ? 240 : 0), 260, 2200), 0.06);
  setP(smp.inGain.gain, o.running && o.id !== "ev" ? Math.min(1.1,
    o.throttle * (0.22 + o.rpmNorm*0.62 + (S.vtecOn ? 0.18 : 0)) * (1 + P.air*0.45) * SND.intake * o.camInt * duckF * chopF) : 0, 0.04);
  /* idle lope: big cams hunt in level as well as revs */
  /* and no two burns are equal: the level shivers under load, so a held note never sits still */
  const shiver = o.running && o.id !== "ev" ? 1 + (Math.random() - 0.5)*(0.10 + 0.16*o.load) : 1;
  setP(smp.am.gain, (1 - o.lopeAmt*0.20*(0.5 - 0.5*Math.cos(S.time*9.5 + 0.8)))*shiver, 0.022);
  return o.running && g > 0.002;
}
function audioShiftDuck(){
  if (!eng().electric) haptic("shift");
  if (AC && A){ A.duckUntil = AC.currentTime + 0.045; A.barkUntil = AC.currentTime + 0.20; A.barkAmt = 0.55*clamp(S.throttle, 0, 1);
    /* full-throttle upshift: the cut leaves one charge to crack in the pipe */
    const E = eng(), pop = exhProfile().pop, p = popsOf(E), hard = S.throttle > 0.75 && S.rpm > E.redline*0.62;
    if (hard && !E.electric){                                   /* the driveline takes up with a shove */
      if (S.lastShiftDir > 0 && effGear() <= 3 && S.slip > 0.10 && !S.offroad) sfx("tyre_chirp", { gain:clamp(0.4 + S.slip, 0.4, 1), rate:0.92 + Math.random()*0.18 });
      thump(150, 0.20, 0.13); burst({ type:"lowpass", freq:420, freqEnd:170, q:0.9, gain:0.20, dur:0.10 });
    }
  }
}
function playSampleOneShot(name, gain, rate, pan){
  if (!AC || !A || !A.smp || !A.smp.buffers[name]) return false;
  const src = AC.createBufferSource();
  src.buffer = A.smp.buffers[name];
  src.playbackRate.value = rate || 1;
  const g = AC.createGain(); g.gain.value = gain;
  src.connect(g);
  if (pan && AC.createStereoPanner){ const p = AC.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(A.fxBus); }
  else g.connect(A.fxBus || A.master);
  src.start();
  return true;
}
/* Speaker vs headphones master EQ. Phone speaker: highpass the sub it
   cannot play, push body + audible harmonics, tame harsh presence and
   hiss. Headphones: keep the sub, near-flat. */
function applySpeakerMode(mode){
  SND_OUT = mode === "headphones" ? "headphones" : "speaker";
  document.querySelectorAll("[data-sndout]").forEach(b =>
    b.setAttribute("aria-pressed", String(b.dataset.sndout === SND_OUT)));
  const lbl = document.getElementById("uiSpeakerBtn");
  if (lbl) lbl.textContent = SND_OUT === "speaker" ? "Phone speaker" : "Headphones";
  if (!AC || !A || !A.eq) return;
  const t = AC.currentTime, P = SND_OUT === "speaker"
    ? { hp:82, bodyF:240, body:2.2, harmF:1050, harm:3.4, pres:0.6, hiss:-5.0, sub:-4.0, panInt:-0.05, panTurbo:0.06 }
    : { hp:30, bodyF:155, body:1.4, harmF:700, harm:0.7, pres:0.8,  hiss:-1.2, sub:3.6,  panInt:-0.36, panTurbo:0.40 };
  A.eq.hp.frequency.setTargetAtTime(P.hp, t, 0.08);
  A.eq.body.frequency.setTargetAtTime(P.bodyF, t, 0.08);
  A.eq.body.gain.setTargetAtTime(P.body, t, 0.08);
  A.eq.harm.frequency.setTargetAtTime(P.harmF, t, 0.08);
  A.eq.harm.gain.setTargetAtTime(P.harm, t, 0.08);
  A.eq.pres.gain.setTargetAtTime(P.pres, t, 0.08);
  A.eq.hiss.gain.setTargetAtTime(P.hiss, t, 0.08);
  if (A.eq.sub) A.eq.sub.gain.setTargetAtTime(P.sub, t, 0.08);   /* deep sub: headphones only */
  if (A.smp && A.smp.wide) A.smp.wide.gain.setTargetAtTime(SND_OUT === "headphones" ? 0.34 : 0, t, 0.08);
  if (A.pans){                                                    /* wide stereo vs punchy centre */
    if (A.pans.intake) A.pans.intake.pan.setTargetAtTime(P.panInt, t, 0.08);
    if (A.pans.turbo) A.pans.turbo.pan.setTargetAtTime(P.panTurbo, t, 0.08);
  }
}
let AC = null, A = null;
function noiseBuffer(ctx){
  /* 4s stereo pink noise (Kellet filter), decorrelated channels, peak-
     normalised instead of clamped: no harsh white hiss, no loop clicks,
     no distortion baked into every noise layer */
  const len = ctx.sampleRate * 4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch=0; ch<2; ch++){
    const d = buf.getChannelData(ch);
    let b0=0,b1=0,b2=0, peak=0;
    for (let i=0;i<len;i++){
      const w = Math.random()*2 - 1;
      b0 = 0.997*b0 + w*0.029; b1 = 0.985*b1 + w*0.032; b2 = 0.950*b2 + w*0.048;
      d[i] = b0 + b1 + b2 + w*0.05;
      if (Math.abs(d[i]) > peak) peak = Math.abs(d[i]);
    }
    const norm = 0.85 / Math.max(peak, 0.001);
    for (let i=0;i<len;i++) d[i] *= norm;
  }
  return buf;
}
let audioUnlocked = false;
function updateSoundPill(){
  const pill = document.getElementById("soundPill");
  if (!pill) return;
  /* only ever shown if the browser is holding audio suspended while
     sound is meant to be on; hidden in normal play */
  pill.hidden = !(S.sound && AC && AC.state !== "running" &&
                  !document.body.classList.contains("ui-home"));
}
function unlockAudio(){
  if (!AC) return;
  if (AC.state === "suspended" || AC.state === "interrupted"){
    const pr = AC.resume(); if (pr && pr.catch) pr.catch(()=>{});
  }
  if (!audioUnlocked){
    audioUnlocked = true;
    try{  /* silent buffer inside the gesture: iOS unlock ritual */
      const src = AC.createBufferSource();
      src.buffer = AC.createBuffer(1, 1, AC.sampleRate);
      src.connect(AC.destination); src.start(0);
    }catch(e){}
  }
  updateSoundPill();
}
function initAudio(){
  if (AC){ unlockAudio(); return; }
  try{
    AC = new (window.AudioContext || window.webkitAudioContext)({ latencyHint:"interactive" });
  }catch(e){
    try{ AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e2){ return; }
  }
  unlockAudio();
  AC.addEventListener && AC.addEventListener("statechange", updateSoundPill);
  /* scene (engine + ambience, fades when the game is paused), fx and ui
     -> master -> speaker EQ -> gentle glue -> limiter -> soft clip.
     The clip stage is linear to 0.7 and cannot exceed 0.92. */
  const clip = AC.createWaveShaper(), cc = new Float32Array(2049);
  for (let i=0;i<2049;i++){ const x = i/1024 - 1, a = Math.abs(x);
    cc[i] = a < 0.7 ? x : Math.sign(x)*(0.7 + 0.27*Math.tanh((a-0.7)/0.27)); }
  clip.curve = cc; clip.connect(AC.destination);
  const limiter = AC.createDynamicsCompressor();
  limiter.threshold.value = -3.5; limiter.knee.value = 4; limiter.ratio.value = 20;
  limiter.attack.value = 0.002; limiter.release.value = 0.14;
  limiter.connect(clip);
  const comp = AC.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 16; comp.ratio.value = 2;
  comp.attack.value = 0.020; comp.release.value = 0.24;
  comp.connect(limiter);
  const F = (type, f, q, db) => { const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = db || 0; return b; };
  const masterHP = F("highpass", 82, 0.5), eqSubM = F("lowshelf", 92, 1, -4), eqBodyM = F("peaking", 240, 0.8, 2.2),
        eqHarmM = F("peaking", 1050, 0.8, 3.4), eqPresM = F("peaking", 3400, 1.0, 0.6), eqHissM = F("highshelf", 6500, 1, -5);
  masterHP.connect(eqSubM); eqSubM.connect(eqBodyM); eqBodyM.connect(eqHarmM);
  eqHarmM.connect(eqPresM); eqPresM.connect(eqHissM); eqHissM.connect(comp);
  const master = AC.createGain(); master.gain.value = 0; master.connect(masterHP);
  const mkBus = (g, to) => { const b = AC.createGain(); b.gain.value = g; b.connect(to); return b; };
  const sceneDuck = mkBus(1, master);   /* dips for a moment on a crash */
  const scene = mkBus(0, sceneDuck);    /* everything continuous */
  const fxBus = mkBus(0.80, master);    /* one-shots: pops, clunks, BOV, crashes */
  const ambBus = mkBus(1.0, scene);     /* wind, tyres, road, rain, traffic */
  const uiBus = mkBus(0.60, master);    /* UI chirps + radio: quiet, never harsh */
  master.gain.setTargetAtTime(S.sound ? 0.90 : 0, AC.currentTime, 0.09);
  document.addEventListener("visibilitychange", ()=>{
    if (!AC) return;
    if (document.hidden) AC.suspend();
    else if (S.sound) unlockAudio();
    updateSoundPill();
  });
  const noise = noiseBuffer(AC);
  let seed = 0;
  /* noise -> filter -> gain -> bus */
  const layer = (type, f, q, to) => {
    const s = AC.createBufferSource(); s.buffer = noise; s.loop = true;
    s.playbackRate.value = 0.92 + (seed % 5)*0.045; s.start(0, (seed++ * 0.73) % 3.5);
    const b = F(type, f, q), g = AC.createGain(); g.gain.value = 0;
    s.connect(b); b.connect(g); g.connect(to); return { f:b, g };
  };
  const osc = (type, to) => { const o = AC.createOscillator(), g = AC.createGain(); g.gain.value = 0;
    if (type) o.type = type; o.connect(g); g.connect(to); o.start(); return { o, g }; };
  const panTo = v => { if (!AC.createStereoPanner) return scene; const p = AC.createStereoPanner(); p.pan.value = v; p.connect(scene); return p; };
  const pIn = panTo(-0.05), pTu = panTo(0.06);
  const intake = layer("bandpass", 700, 0.7, pIn), exhN = layer("lowpass", 220, 0.7, scene);
  const clat = layer("bandpass", 1750, 1.1, scene), rattle = layer("bandpass", 2300, 0.8, scene);
  const whoosh = layer("bandpass", 1500, 2.2, pTu), turbo = osc("sine", pTu);
  const whine = osc(null, scene), gear = osc(null, scene);
  const wave = h => { const re = new Float32Array(h.length+1), im = new Float32Array(h.length+1); h.forEach((v,i)=>{ im[i+1] = v; }); return AC.createPeriodicWave(re, im); };
  whine.o.setPeriodicWave(wave([1,0.55,0.12,0.16])); turbo.o.setPeriodicWave(wave([1,0.22,0.10,0.05])); gear.o.setPeriodicWave(wave([1,0.30,0.14]));
  const wind = layer("lowpass", 500, 0.6, ambBus), windHi = layer("bandpass", 1300, 0.7, ambBus);
  const tyre = layer("bandpass", 950, 1.6, ambBus), road = layer("lowpass", 420, 0.6, ambBus);
  const loose = layer("bandpass", 900, 0.6, ambBus), rain = layer("highpass", 1800, 0.7, ambBus);
  const brake = layer("bandpass", 1700, 1.8, ambBus);

  A = { master, scene, sceneDuck, fxBus, ambBus, uiBus, noise,
        intakeFilter:intake.f, intakeGain:intake.g, exhFilter:exhN.f, exhGain:exhN.g,
        clatterFilter:clat.f, clatterGain:clat.g, rattleGain:rattle.g,
        whooshF:whoosh.f, whooshG:whoosh.g, turboOsc:turbo.o, turboGain:turbo.g,
        whineOsc:whine.o, whineGain:whine.g, gearOsc:gear.o, gearGain:gear.g,
        windFilter:wind.f, windGain:wind.g, windHiF:windHi.f, windHiG:windHi.g,
        tyreFilter:tyre.f, tyreGain:tyre.g, roadFilter:road.f, roadGain:road.g,
        looseF:loose.f, looseG:loose.g, rainGain:rain.g, brakeFilter:brake.f, brakeGain:brake.g,
        osc:null,
        lastTrafficAt:0, lastAbsAt:0, lastHornAt:0, lastCrackle:0,
        sm:{ rpm:S.rpm, load:0, throttle:0, tone:0, boost:0, slip:0, speed:0, shift:0 } };
  A.eq = { hp:masterHP, sub:eqSubM, body:eqBodyM, harm:eqHarmM, pres:eqPresM, hiss:eqHissM };
  A.pans = AC.createStereoPanner ? { intake:pIn, turbo:pTu } : null;
  applySpeakerMode(SND_OUT);
  ensureSampleVoice(eng().id);
  /* the main loop stops calling updateAudio() on menus: fade the scene
     out instead of droning, but keep "Hear it" previews running */
  setInterval(() => {
    if (!A || performance.now() - (A.lastAudioMs || 0) < 130) return;
    if (S.hearRevAt && S.sound) updateAudio(); else { setP(A.scene.gain, 0, 0.09); updateRadio(); }
  }, 33);
}
/* parameter glide; repeats of the same target are skipped */
function setP(param, value, tc){
  if (!AC || !(value === value)) return;
  tc = tc || 0.045;
  if (param._tc === tc && Math.abs(param._to - value) <= Math.abs(value)*0.002) return;
  param._to = value; param._tc = tc;
  param.setTargetAtTime(value, AC.currentTime, tc);
}

/* ---- "Old" oscillator voice: A/B partner and fallback. Built on first
   use and unplugged while the synthesised loops play. ---- */
const VOICE_TABLE = {
  i4t:   { harm:[1,.55,.35,.28], sub:.30, pulse:.85, intakeHz:650,  exhHz:.72,
           wave:[1,.529,.314,.184,.142,.143,.126,.099,.072,.076,.076,.068,.056,.050] },
  v8:    { harm:[1,.80,.45,.50], sub:1.0, pulse:1.05, intakeHz:500,  exhHz:.85,
           wave:[1,.429,.311,.160,.201,.141,.139,.093,.118,.087,.092,.067,.086,.064] },
  v10:   { harm:[1,.70,.55,.40], sub:.28, pulse:.55,  intakeHz:1000, exhHz:1.35,
           wave:[1,.612,.422,.298,.211,.180,.182,.172,.154,.133,.112,.113,.114,.109] },
  dsl:   { harm:[1,.60,.40,.25], sub:.65, pulse:1.1,  intakeHz:375,  exhHz:.52,
           wave:[1,.480,.343,.203,.143,.077,.084,.079,.083,.065,.057,.038,.038,.038] },
  rotary:{ harm:[1,.85,.70,.55], sub:.55, pulse:1.6,  intakeHz:850,  exhHz:1.45,
           wave:[1,.564,.341,.300,.277,.228,.199,.197,.180,.155,.158,.151,.136,.133] },
  flat6: { harm:[1,.50,.65,.35], sub:.22, pulse:.45,  intakeHz:800,  exhHz:1.25,
           wave:[1,.585,.383,.254,.169,.177,.170,.150,.125,.101,.106,.105,.098,.087] },
  scv8:  { harm:[1,.82,.48,.52], sub:.95, pulse:1.0,  intakeHz:450,  exhHz:.92,
           wave:[1,.436,.306,.160,.196,.141,.134,.091,.114,.086,.088,.066,.082,.063] },
  ev:    { harm:[1,.18,.06,.03], sub:0,   pulse:0,    intakeHz:1200, exhHz:.35,
           wave:[1,.025,.139,.006,.057,.003,.032,.002,.021,.001,.015,.001,.011,.001] }
};
function buildOscVoice(){
  const drive = AC.createGain(), shaper = AC.createWaveShaper(), curve = new Float32Array(512);
  for (let i=0;i<512;i++) curve[i] = Math.tanh(1.25*(i/256 - 1));
  shaper.curve = curve; shaper.oversample = "2x"; drive.connect(shaper);
  const lp = AC.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.55;
  const out = AC.createGain(); out.gain.value = 0;
  shaper.connect(lp); lp.connect(out);
  const mk = (type, g0) => { const o = AC.createOscillator(); o.type = type; const g = AC.createGain(); g.gain.value = g0;
    o.connect(g); g.connect(drive); o.start(); return { o, g }; };
  const fire = mk("sine", 0.5), twin = mk("sine", 0.1), sub = mk("triangle", 0.4), h2 = mk("sine", 0), h3 = mk("sine", 0);
  const lfo = AC.createOscillator(), lfoG = AC.createGain(); lfoG.gain.value = 0;
  lfo.connect(lfoG); lfoG.connect(fire.g.gain); lfo.start();
  A.osc = { drive, lp, out, fire, twin, sub, h2, h3, lfo, lfoG, id:null, waves:{}, on:false, idleAt:0 };
}
function updateOscVoice(E, c, use){
  if (!use && !A.osc) return;
  if (!A.osc) buildOscVoice();
  const O = A.osc, now = AC.currentTime;
  if (!use){
    setP(O.out.gain, 0, 0.04);
    if (O.on && !O.idleAt) O.idleAt = now + 0.4;
    if (O.on && now > O.idleAt){ O.out.disconnect(); O.on = false; }
    return;
  }
  O.idleAt = 0; if (!O.on){ O.out.connect(A.scene); O.on = true; }
  const v = E.voice, VT = VOICE_TABLE[E.id] || VOICE_TABLE.i4t, soft = (x, m) => m*Math.tanh(x/m);
  const fire = clamp(E.rotors ? c.rpm/60*E.rotors : E.electric ? c.rpm/60*6 : c.rpm/60*E.cyl/2, 12, 1100);
  if (O.id !== E.id){
    O.id = E.id;
    if (!O.waves[E.id]){ const im = new Float32Array(VT.wave.length+1); VT.wave.forEach((x,i)=>{ im[i+1] = x; });
      O.waves[E.id] = AC.createPeriodicWave(new Float32Array(im.length), im); }
    O.fire.o.setPeriodicWave(O.waves[E.id]); O.twin.o.setPeriodicWave(O.waves[E.id]);
  }
  setP(O.fire.o.frequency, fire); setP(O.twin.o.frequency, fire*1.0045); setP(O.sub.o.frequency, fire/2);
  setP(O.h2.o.frequency, fire*2.003); setP(O.h3.o.frequency, fire*3.01);
  const ex = exhProfile().bright;
  setP(O.fire.g.gain, 0.30 + VT.harm[0]*0.26); setP(O.twin.g.gain, 0.04 + c.load*0.13);
  setP(O.sub.g.gain, (0.24 + VT.sub*0.62)*(1 - c.rpmNorm*0.42)*(0.7 + v.rumble*0.45));
  setP(O.h2.g.gain, VT.harm[1]*(0.05 + c.rpmNorm*0.13 + c.load*0.06)*ex);
  setP(O.h3.g.gain, VT.harm[2]*(0.035 + c.rpmNorm*0.11 + c.load*0.05)*ex);
  setP(O.lp.frequency, clamp((320 + c.rpm*0.46*v.bright + c.load*1700)*VT.exhHz*ex*c.camFilt*(S.fuelCut ? 0.55 : 1), 220, 7000));
  setP(O.lfo.frequency, Math.max(4, fire/4));
  setP(O.lfoG.gain, v.burble*0.26*clamp(1.15 - c.rpmNorm*1.5, 0, 1)*(0.4 + c.load));
  setP(O.out.gain, c.running ? soft((0.05 + c.rpmNorm*0.07 + c.load*0.15)*(S.fuelCut ? 0.5 : 1)*SND.exhaust*
    (SND.straight ? 1.4 : 1)*c.camExh*c.tunnelF, 0.27) : 0);
}

const CAM_MIX = { /* exhaust, intake, wind, brightness */
  chase:[1.0,0.85,0.9,1.05], chasefar:[0.78,0.7,0.85,0.92], cockpit:[0.50,1.55,0.35,0.48], seat:[0.52,1.50,0.38,0.50],
  hood:[0.66,1.95,1.05,0.95], roof:[0.74,0.72,1.25,0.85], bumper:[0.78,0.9,1.5,0.98], _:[1,1,1,1] };
const HEAR_LEN = 4.6;
function updateAudioCore(){
  if (!AC || !A) return;
  const nowMs = performance.now(), now = AC.currentTime, sm = A.sm;
  const dtA = clamp((nowMs - (A.lastAudioMs || nowMs))/1000, 0.001, 0.1), k = tau => 1 - Math.exp(-dtA/tau);
  A.lastAudioMs = nowMs;
  const softCap = (x, cap) => cap*Math.tanh(x/cap);

  /* ---- "Hear it" preview: idle, blip, big rev, lift ---- */
  const hearBody = S.hearRevAt && S.hearBodyIdx != null ? S.hearBodyIdx : -1;
  const hearEng = S.hearRevAt && S.hearEng ? ENGINES.find(e => e.id === S.hearEng) : null;
  const E = hearEng || (hearBody >= 0 && ENGINES.find(e => e.id === BODIES[hearBody].sig)) || eng();
  const body = bodyTone(hearBody >= 0 ? hearBody : S.bodyIdx);
  ensureSampleVoice(E.id);
  let hearEnv = -1, hearThr = 0;
  if (S.hearRevAt){
    if (liveSoon() ? !liveOn() : !A.smp.active && !A.smp.failed && nowMs - A.smp.askedAt < 12000) S.hearRevAt = nowMs;     /* the engine is still getting ready */
    const t = (nowMs - S.hearRevAt)/1000;
    const H = HEAR.step(t, dtA, E);                                 /* 45b: each engine shows itself its own way */
    if (t > H.len){ S.hearRevAt = 0; S.hearBodyIdx = null; S.hearEng = null; S.hearWarm = false; S.hearFix = null; }
    else {
      hearEnv = H.share; hearThr = H.thr;
    }
  }
  const hearing = hearEnv >= 0, quietAmb = S.uiPaused ? 0 : 1;
  const running = hearing || S.engineOn, cranking = !hearing && S.cranking > 0;
  setP(A.scene.gain, hearing ? clamp((HEAR.len - (nowMs - S.hearRevAt)/1000)/0.3, 0, 1) : 1, 0.05);

  /* ---- shifts: torque cut, revs fall to the next gear, or blip up ---- */
  const gearNow = effGear(), shifting = S.shiftTimer > 0 && S.pendingGear !== null && Math.abs(S.speed) > 2;
  const nextGear = shifting ? S.pendingGear : gearNow;
  let rpmIn = S.rpm, thrIn = S.throttle;
  sm.shift += ((shifting && nextGear !== 0 ? 1 : 0) - sm.shift)*k(shifting ? 0.075 : 0.10);
  if (sm.shift > 0.02 && nextGear !== 0 && !E.electric){
    const want = clamp(Math.abs(S.speed/WHEEL_R*effRatio(nextGear))*60/(2*Math.PI), E.idle, E.redline + 400);
    rpmIn += (want - rpmIn)*sm.shift*(S.lastShiftDir < 0 || want < rpmIn ? 1 : 0.4);
  }
  if (shifting) thrIn = S.lastShiftDir < 0 ? Math.max(thrIn*0.5, S.auto ? 0.55 : 0) : thrIn*0.08;
  else if (S.auto && S.blipUntil && S.time < S.blipUntil) thrIn = Math.max(thrIn, 0.5);

  /* ---- smoothed controls ---- */
  const prevRpm = sm.rpm, slew = Math.exp(dtA*8);
  sm.rpm += (rpmIn - sm.rpm)*k(0.032);
  if (!cranking) sm.rpm = clamp(sm.rpm, prevRpm/slew, Math.max(prevRpm*slew, prevRpm + 7500*dtA));
  sm.throttle += (thrIn - sm.throttle)*k(0.020);
  const engage = typeof engagementFromPedal === "function" ? engagementFromPedal(S.clutchPedal || 0) : 1;
  const conn = gearNow !== 0 && !shifting ? clamp(engage, 0, 1) : 0;
  const accel = clamp((S.speed - (A.prevSpeedA ?? S.speed))/dtA/6, -0.4, 0.5); A.prevSpeedA = S.speed;
  A.accelSm = (A.accelSm || 0) + (accel - (A.accelSm || 0))*k(0.20);
  let loadT = clamp(S.load, 0, 1.1)*(0.28 + 0.72*conn);
  if (conn > 0.3 && S.throttle > 0.4) loadT += clamp(A.accelSm, 0, 0.18) + (S.mode === "hill" || S.mode === "mountain" ? 0.10 : 0);
  if (shifting) loadT *= 0.25;
  sm.load += (clamp(loadT, 0, 1.15) - sm.load)*k(loadT > sm.load ? 0.045 : 0.09);
  let toneT = clamp(Math.pow(sm.throttle, 0.75)*(0.62 + 0.30*conn) + sm.load*0.22, 0, 1);
  if (sm.throttle < 0.05) toneT = E.diesel ? 0.15 : 0;
  if (S.fuelCut) toneT *= 0.35;
  sm.tone += (toneT - sm.tone)*k(toneT > sm.tone ? 0.022 : 0.030);
  sm.boost += (S.boost - sm.boost)*k(0.10);
  sm.slip += (clamp(S.slip, 0, 1) - sm.slip)*k(0.07);
  sm.speed += (S.speed - sm.speed)*k(0.15);

  /* idle lope: big bodies, big cams */
  const parts = soundParts(E);
  const lopeAmt = running && !hearing && !E.electric ? (body.lope*(E.voice.burble > 0.5 ? 1 : 0.55) + parts.cam*0.75)
    * clamp(1 - (sm.rpm - E.idle*1.05)/(E.idle*0.8), 0, 1)*clamp(1 - sm.throttle*5, 0, 1) : 0;
  /* no engine holds its revs perfectly: a slow wander, most at idle, hides the loop */
  A.wander = (A.wander || 0)*Math.exp(-dtA/0.22) + (Math.random() - 0.5)*Math.sqrt(dtA)*0.11;
  const wob = E.electric || hearing ? 0 : clamp(A.wander, -0.03, 0.03)*(0.12 + 0.45*clamp(1 - (sm.rpm - E.idle)/(E.idle*1.5), 0, 1));
  let rpm = Math.max(E.electric ? 0 : 200, sm.rpm*(1 + wob) + Math.sin(S.time*9.5)*42*lopeAmt);
  let load = sm.load, throttle = sm.throttle, tone = sm.tone;
  if (hearing){
    rpm = E.idle + (E.redline - E.idle)*hearEnv + Math.sin(nowMs*0.0095)*30*body.lope;
    A.hT = (A.hT || 0) + (hearThr - (A.hT || 0))*k(0.03);
    throttle = A.hT; load = A.hT*0.92; tone = A.hT*0.97;
  }
  A.rpmA = rpm;
  const rpmNorm = clamp(rpm/E.redline, 0, 1.1);
  const engBrake = conn > 0.5 && throttle < 0.08 && !hearing ? clamp((rpmNorm - 0.22)*1.8, 0, 1) : 0;

  /* ---- events ---- */
  if (running && !E.electric){
    if (A.wasCrank && S.engineOn && !cranking && !liveOn()){            /* it catches: flare and a shove */
      A.barkUntil = now + 0.35; A.barkAmt = 0.9; sm.tone = Math.max(sm.tone, 0.55);
      thump(78*body.deep, 0.16, 0.22);
    }
    const d = throttle - (A.prevThr ?? throttle);
    if (d > 0.10 && rpmNorm > 0.10){ A.barkUntil = now + 0.24; A.barkAmt = clamp(d*3.2, 0.3, 1); }  /* stab = instant bark */
    A.thrHi = Math.max(throttle, (A.thrHi || 0) - dtA*2.2);
    if (A.thrHi > 0.5 && throttle < 0.12 && rpmNorm > 0.33 && !shifting){
      A.thrHi = 0; A.liftUntil = now + 0.30;
      A.burbleUntil = now + 0.5 + rpmNorm*1.1; A.burbleAmp = rpmNorm;
    }
  }
  A.prevThr = throttle; A.wasCrank = cranking;
  const bark = running && now < (A.barkUntil || 0) ? (A.barkAmt || 0)*clamp((A.barkUntil - now)/0.24, 0, 1) : 0;

  /* ---- engine voice ---- */
  const CAM = camNow(), camExh = CAM[0], camInt = CAM[1]*body.intake, camWind = CAM[2]/Math.max(0.6, body.cabin), camFilt = CAM[3];
  const tunnelF = S.inTunnel ? 1.14 : 1, live = running && !cranking;
  const wantOld = SND_AB === "old" || A.smp.failed || (!A.smp.active && nowMs - A.smp.askedAt > (S.hearRevAt ? 12000 : 6000));
  const c = { id:E.id, rpm, rpmNorm, load, tone, throttle, running:live && !wantOld, bark, body, engBrake, lopeAmt, parts, camExh, camInt, camFilt, tunnelF };
  updateSampleVoice(c);
  c.running = live; updateOscVoice(E, c, wantOld);

  /* turbo: whistle plus rushing air, follows boost */
  if (E.turbo && live && E.id !== "scv8"){
    const bn = clamp((hearing ? A.hT*rpmNorm : sm.boost/E.turbo.maxBoost), 0, 1.1), big = E.diesel ? 0.66 : S.turboSize === 2 ? 0.84 : 1;
    A.spin = (A.spin || 0)*0.92 + (Math.random() - 0.5)*0.012;                 /* the shaft never turns perfectly true */
    const f = (900 + 2100*Math.pow(bn, 1.25))*big*(1 + A.spin);
    setP(A.turboOsc.frequency, f, 0.06); setP(A.whooshF.frequency, f*0.72, 0.06);
    setP(A.turboGain.gain, softCap(bn*bn*(E.turbo.kit ? 0.026 : 0.018)*(0.3 + throttle*0.7)*SND.turbo*camInt, 0.034), 0.07);
    setP(A.whooshG.gain, softCap(bn*bn*(E.turbo.kit ? 0.28 : 0.21)*(0.25 + throttle*0.75)*SND.turbo*camInt, 0.34), 0.07);
  } else if (!(E.electric && wantOld)){ setP(A.turboGain.gain, 0, 0.10); setP(A.whooshG.gain, 0, 0.10); }
  /* supercharger: lobe whine locked to the crank, louder with boost */
  const isSC = E.id === "scv8" && live;
  if (isSC) setP(A.whineOsc.frequency, Math.max(60, rpm/60*2.4*6), 0.028);
  setP(A.whineGain.gain, isSC ? softCap((0.006 + (0.020 + tone*0.050)*(0.25 + rpmNorm*0.95))*SND.turbo*Math.sqrt(CAM[1]), 0.080) : 0, 0.05);
  /* gear mesh: straight-cut first and reverse sing, helical gears hum */
  const gAbs = Math.abs(gearNow), spd = Math.abs(sm.speed), straightCut = S.gearboxType === "seq" || !!(window.BOXES && BOXES.cur().whine);
  const teeth = gearNow < 0 ? 5.2 : gAbs === 1 ? 4.4 : 3.1;
  if (gAbs > 0) setP(A.gearOsc.frequency, clamp(spd/WHEEL_R/(2*Math.PI)*Math.abs(effRatio(gearNow))*teeth, 60, 2600), 0.03);
  setP(A.gearGain.gain, gAbs > 0 && spd > 0.8 && !shifting && !E.electric && quietAmb
    ? softCap(clamp(spd/5, 0, 1)*(0.0035 + load*0.010 + engBrake*0.008)*(gearNow < 0 ? 5.5 : gAbs === 1 ? 2.0 : 0.8)
      *(straightCut ? 2.4 : 1)*(/cockpit|seat/.test(S.camera) ? 1.7 : 1), 0.050) : 0, 0.05);
  setP(A.clatterFilter.frequency, 1250 + rpm*0.28, 0.08);
  setP(A.clatterGain.gain, live && E.diesel ? 0.045*(0.6 + load)*clamp(1.25 - rpmNorm, 0.25, 1)*camExh : 0, 0.07);
  setP(A.intakeFilter.frequency, clamp(SAMPLE_VOICES[E.id].inHz*1.5 + rpm*0.16 + (S.vtecOn ? 350 : 0), 300, 3200), 0.06);
  setP(A.intakeGain.gain, live && !E.electric ? softCap((throttle*(0.02 + rpmNorm*rpmNorm*0.16) + bark*0.08)*SND.intake*camInt, 0.32) : 0, 0.05);
  const gurgle = now < (A.burbleUntil || 0) && !E.electric ? 0.30*(E.voice.burble || 0)*(A.burbleAmp || 0)*Math.random() : 0;
  setP(A.exhFilter.frequency, clamp(230 + rpm*0.05 + load*240, 200, 900), 0.07);
  setP(A.exhGain.gain, live && !E.electric ? softCap(((0.012 + load*0.11)*exhProfile().drive + gurgle)*E.voice.rumble*SND.exhaust*camExh*body.exh*tunnelF, 0.42) : 0, gurgle ? 0.02 : 0.06);

  /* rev limiter: hard cut spits, soft stays clean */
  if (S.fuelCut && S.throttle > 0.4 && S.limiterType !== "soft" && !E.electric && now - A.lastCrackle > 0.05 + Math.random()*0.07){
    A.lastCrackle = now;                                            /* pops on the limiter: 45c */
  }
  updateAmbience(E, body, sm, dtA, now, quietAmb, camWind);
}
function camNow(){ return CAM_MIX[S.camera] || CAM_MIX._; }

/* tyres, road, wind, weather, brakes, traffic */
function updateAmbience(E, body, sm, dtA, now, amb, camWind){
  const spd = Math.abs(sm.speed), kmh = spd*3.6;
  const wet = WEA.wetHere(), snow = WEA.cover() > .4;      /* wet: 0 to 1 */
  if (window.WEA_SND) WEA_SND.mix(amb, kmh);      /* rain, thunder, storm wind, water under the tires: 98t7 */
  const dirt = S.offroad || /^(offroad|rally|monster|desert)$/.test(S.mode);
  setP(A.windFilter.frequency, 260 + kmh*3.6, 0.15);
  const buffet = S.topDown ? 1 + 0.45*Math.sin(S.time*11.3)*clamp(kmh/90, 0, 1) : 1 + 0.10*Math.sin(S.time*1.7);
  const w = amb*Math.pow(kmh/215, 1.9)*(S.topDown ? 1.7 : 1)*buffet*camWind;
  const real = window.RUSH && RUSH.sound(sm, amb, camWind) ? 0.3 : 1;                  /* the wind of this body: 61t, 99v5 */
  setP(A.windGain.gain, Math.min(0.26, w*0.20)*real, 0.13);
  setP(A.windHiF.frequency, 700 + kmh*3.4, 0.15); setP(A.windHiG.gain, Math.min(0.11, w*0.065)*real, 0.13);

  /* squeal: from tyre slip, or from cornering near the grip limit */
  const lat = clamp((Math.abs(S.latAccel || 0)/9.81 - 0.76)/0.30, 0, 1)*clamp((spd - 7)/12, 0, 1);
  A.latSm = (A.latSm || 0) + (lat - (A.latSm || 0))*(1 - Math.exp(-dtA/(lat > (A.latSm || 0) ? 0.16 : 0.07)));
  const moving = clamp(spd/4, 0, 1), spin = S.burnout ? 1 : moving;
  const slide = Math.max(clamp((sm.slip - 0.22)/0.6, 0, 1)*spin, A.latSm*0.65, (S.slideF || 0)*0.75, S.slideR || 0, (S.spinW || 0)*0.9);
  const grip = dirt ? 0.05 : snow ? 0.06 : 1 - 0.70*wet;
  if (!A.sq && A.smp && A.smp.buffers.squeal){
    const s = AC.createBufferSource(), g = AC.createGain(); g.gain.value = 0;
    s.buffer = A.smp.buffers.squeal; s.loop = true; s.connect(g); g.connect(A.ambBus); s.start(); A.sq = { s, g };
  }
  if (A.sq){
    setP(A.sq.s.playbackRate, 0.80 + slide*0.16 + (S.spinW || 0)*0.12 - (S.slideF || 0)*0.07 + clamp(spd/60, 0, 1)*0.14 + Math.sin(S.time*5.3)*0.02, 0.06);
    setP(A.sq.g.gain, amb*Math.pow(slide, 1.3)*0.62*grip, slide > 0.05 ? 0.045 : 0.03);
  }
  setP(A.tyreFilter.frequency, 640 + slide*420 + 500*wet, 0.06);
  setP(A.tyreGain.gain, amb*Math.min(0.22, slide*0.24*(dirt || snow ? 0.8 : 1)), 0.05);

  setP(A.roadFilter.frequency, (dirt ? 240 : 330) + kmh*2.6 + 420*wet - (snow ? 120 : 0), 0.15);
  setP(A.roadGain.gain, amb*Math.min(0.30, Math.pow(kmh/160, 1.3)*0.17*(dirt ? 1.5 : 1)*(1 + 0.25*wet)*camWind), 0.12);
  setP(A.looseF.frequency, 620 + kmh*4, 0.1);
  setP(A.looseG.gain, amb*(dirt ? clamp(kmh/70, 0, 1)*0.22*(0.55 + 0.65*Math.random()) : snow ? clamp(kmh/110, 0, 1)*0.08 : clamp(kmh/140, 0, 1)*0.13*wet), 0.05);
  setP(A.rainGain.gain, amb*0.16*Math.pow(WEA.rain, 1.1), 0.4);
  if (WEA.rain > .02){       /* single drops hitting the car, faster with speed */
    if (!A.drops) A.drops = bankLoop("raindrops", A.ambBus);
    if (A.drops){ setP(A.drops.g.gain, amb*0.62*(window.WEA_SND && WEA_SND.full ? .3 : 1)*Math.pow(WEA.rain, .9)*(/cockpit|seat/.test(S.camera) ? 1.5 : 1), 0.3); setP(A.drops.s.playbackRate, 1 + clamp(kmh/200, 0, 0.6), 0.3); }
  } else if (A.drops){ bankStop(A.drops, 0.5); A.drops = null; }
  if (amb){
    if (S.offroad && spd > 5 && Math.random() < dtA*3.2){ thump(84 + Math.random()*40, 0.07 + Math.random()*0.05, 0.11); haptic("bump", Math.random()); }
    /* slab joints: front axle then rear axle */
    if (!dirt && kmh > 45){
      const j = Math.floor(S.distance/38);
      if (A.joint !== undefined && j !== A.joint && Math.abs(j - A.joint) < 3){
        const g = 0.030*clamp(kmh/130, 0.3, 1);
        burst({ type:"lowpass", freq:420, q:0.8, gain:g*1.3, dur:0.07 });
        burst({ type:"lowpass", freq:380, q:0.8, gain:g, dur:0.07, delay:2.7/Math.max(spd, 8) });
      }
      A.joint = j;
    } else A.joint = undefined;
  }
  /* brakes: pad scrub that pulses with the wheel, ABS chatter, air brakes on trucks */
  const br = S.brake || 0, scrub = S.brakesOut ? 0 : clamp((br - 0.12)*1.3, 0, 1)*clamp(spd/12, 0, 1)*(wet ? 0.55 : 1);
  setP(A.brakeFilter.frequency, 1250 + spd*14, 0.1);
  setP(A.brakeGain.gain, amb*(slide < 0.4 ? 0.11 : 0.04)*scrub*(1 + (S.brakeHeat || 0)*0.9)*(0.82 + 0.18*Math.sin(S.distance*3.03)), 0.04);
  if (amb && (S.absPulse || (br > 0.55 && spd > 7 && sm.slip > 0.3 && S.lockF === undefined)) && now - A.lastAbsAt > 0.085){
    A.lastAbsAt = now; haptic("abs"); burst({ type:"bandpass", freq:420 + Math.random()*160, q:1.4, gain:0.075, dur:0.05 });
  }
  /* thin pads sing, pads worn to the steel grind, and both follow the turning wheel */
  if (amb && br > 0.12 && spd > 1.5 && !S.brakesOut && S.pads > CHASSIS.THIN && now > (A.wornAt || 0)){
    const metal = S.pads >= 1, g = amb*clamp(br*1.4, 0.3, 1)*clamp(spd/7, 0.35, 1);
    A.wornAt = now + (metal ? clamp(1.9/spd, 0.07, 0.4) : 0.26);
    if (metal){ burst({ type:"bandpass", freq:760 + Math.random()*420, q:2.2, gain:g*0.34, dur:0.13 }); burst({ type:"bandpass", freq:2500 + Math.random()*900, q:5, gain:g*0.14, dur:0.09 }); }
    else burst({ type:"bandpass", freq:3050 + spd*9 + Math.random()*70, q:38, gain:g*0.5, dur:0.34 });
  }
  if (body.air && A.brPrev > 0.4 && br < 0.15 && now - (A.airAt || 0) > 1.2){
    A.airAt = now; burst({ type:"bandpass", freq:2500, freqEnd:1300, q:0.6, gain:0.16, dur:0.55 });
  }
  A.brPrev = br > (A.brPrev || 0) ? br : (A.brPrev || 0) + (br - (A.brPrev || 0))*(1 - Math.exp(-dtA/0.12));

  sfxDrive(E, sm, dtA, now, amb, { slide, wet, snow, dirt, spd, br });
  updateSiren(amb);
  updateTraffic(sm, amb);

  /* rush of air as a car goes by, on top of its own engine and tyres */
  if (S.traffic && S.traffic.length && AC.currentTime - A.lastTrafficAt > 0.7){
    for (const c of S.traffic){
      const rel = c.dist - S.distance, latD = Math.abs((c.lat||0) - S.lat);
      if (Math.abs(rel) < 5 && latD > 0.25 && latD < 1.6){
        A.lastTrafficAt = AC.currentTime;
        const relSpd = clamp(Math.abs(sm.speed - (c.speed||0)) / 28, 0.25, 1);
        burst({type:"bandpass", freq:1150 + relSpd*950, freqEnd:400 + relSpd*260, q:0.8,
               gain:0.060*relSpd, dur:0.5 + relSpd*0.25, pan:sidePan((c.speed||0) > sm.speed ? 6 : -6)});
        break;
      }
    }
  }
  /* occasional distant city horn, quiet and off to one side */
  if ((S.mode === "city" || S.mode === "rushhour" || S.mode === "taxi") &&
      AC.currentTime - A.lastHornAt > 16 + Math.random()*18){
    A.lastHornAt = AC.currentTime;
    bankHorn(0.18 + Math.random()*0.5, Math.random() < 0.2, { gain:0.09, cut:900, rate:0.86 + Math.random()*0.28, pan:Math.random() < 0.5 ? -0.6 : 0.6 });
  }
}
/* one-shot sounds */
function burst({type="bandpass", freq=1200, freqEnd=null, q=1, gain=0.2, dur=0.2, delay=0, pan=0}){
  if (!AC || !A) return;
  const t0 = AC.currentTime + delay;
  const src = AC.createBufferSource(); src.buffer = A.noise;
  src.playbackRate.value = 0.9 + Math.random()*0.25;
  const f = AC.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(freq, t0);
  if (freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(40,freqEnd), t0+dur);
  const g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t0 + Math.min(0.006, dur*0.25));
  g.gain.exponentialRampToValueAtTime(0.0008, t0+dur);
  src.connect(f); f.connect(g);
  if (pan && AC.createStereoPanner){ const pn = AC.createStereoPanner(); pn.pan.value = pan;
    g.connect(pn); pn.connect(A.fxBus || A.master); }
  else g.connect(A.fxBus || A.master);
  src.start(t0, Math.random()*2.5); src.stop(t0+dur+0.05);
}
function thump(freq, gain, dur){
  if (!AC || !A) return;
  const t0 = AC.currentTime;
  const o = AC.createOscillator(); o.type = "sine";
  o.frequency.setValueAtTime(freq, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(32, freq*0.55), t0+dur);
  const g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0008, t0+dur);
  o.connect(g); g.connect(A.fxBus || A.master); o.start(t0); o.stop(t0+dur+0.05);
}
/* gear clunk. Above 1 the callers mean a collision; kind can say which:
   "crash" | "scrape" | "land" | "cone" */
function audioClunk(strength, kind){
  if (kind || strength > 1) haptic(kind === "land" ? "land" : "crash", strength);
  if (!AC) return;
  if ((kind || strength > 1) && audioImpact(kind || "crash", strength)) return;
  /* a lever moving through its gate, an automatic taking up, or a paddle box firing */
  const box = window.BOXES && S.gearboxType !== "seq" ? BOXES.sound() : null; if (box === "") return;
  if (sfx(box || (S.auto ? "shift_auto" : S.gearboxType === "seq" ? "shift_seq" : ["shift_1","shift_2","shift_3"][Math.floor(Math.random()*3)]),
    { gain:0.55 + strength*0.6, rate:0.94 + Math.random()*0.12 })) return;
  thump(92 + Math.random()*20, 0.15*strength, 0.12);
  burst({type:"lowpass", freq:480, gain:0.10*strength, dur:0.08});
  sndTone(310+Math.random()*60, 0.07, 0.030*strength, "triangle");
  sndTone(540+Math.random()*90, 0.05, 0.018*strength, "sine", 0.008);
  burst({type:"bandpass", freq:2100+Math.random()*900, q:6, gain:0.028*strength, dur:0.05, delay:0.012}); // selector fork ping
}
function sndTone(freq, dur, gain, type, delay, freqEnd, pan, bus){
  if (!AC || !A) return;
  const t0 = AC.currentTime + (delay||0);
  const o = AC.createOscillator(); o.type = type || "sine";
  o.frequency.setValueAtTime(freq, t0);
  if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(30,freqEnd), t0+dur);
  const g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(gain||0.05,0.0002), t0+0.012);
  g.gain.exponentialRampToValueAtTime(0.0008, t0+dur);
  o.connect(g);
  const dest = bus === "ui" ? (A.uiBus || A.master) : (A.fxBus || A.master);
  if (pan && AC.createStereoPanner){ const pn = AC.createStereoPanner(); pn.pan.value = pan;
    g.connect(pn); pn.connect(dest); }
  else g.connect(dest);
  o.start(t0); o.stop(t0+dur+0.05);
}
function beep(freq, dur, gain){ sndTone(freq||880, dur||0.09, gain||0.05, "sine", 0, null, 0, "ui"); }
/* one soft click on each blink edge: a dull relay behind the dash. The car's year picks the relay, the car itself how high it
   sounds and how far the "off" drops (BLINK, 31a), so no two cars click alike. Recipes and levels: 24-sfx */
function relayClick(on, kind){
  const f = BLINK.of(BLINK.mine()), k = kind === undefined ? f.kind : kind, r = () => Math.random() - .5;
  sfx(["blink_old", "blink_mid", "blink_new"][k], { rate:(.9 + f.tone * .24) * (on ? 1 : .78 + f.tone * 7 % 1 * .12) * (1 + r() * .03), gain:1 + r() * .2 });
}
function honk(dur, truck, opt){
  if (!AC || !A || !S.sound) return;
  if (bankHorn(dur, truck, opt)) return;
  const base = truck ? 196 : 370;
  sndTone(base, dur||0.4, 0.105, "triangle"); sndTone(base*1.26, dur||0.4, 0.085, "triangle");
  sndTone(base*2, dur||0.4, 0.034, "sine");
  burst({type:"bandpass", freq:base*3, q:2, gain:0.024, dur:dur||0.4});
}
/* 1: a small done, 2: something fitted, 3: a win */
function chirp(n){ if (sfx(n > 2 ? "win" : n > 1 ? "ok" : "tick")) return; for (let i=0;i<(n||1);i++) sndTone(1560, 0.09, 0.055, "sine", i*0.16, 1240, 0, "ui"); }
function thunderSound(){
  if (!AC) return;
  if (playSampleOneShot("thunder", 0.55 + Math.random()*0.4, 0.8 + Math.random()*0.35, (Math.random()-0.5)*1.2)) return;
  loadSample("thunder");
  burst({type:"lowpass", freq:420, freqEnd:55, gain:0.34, dur:2.6});
  thump(44, 0.30, 1.8);
  setTimeout(()=>burst({type:"lowpass", freq:260, freqEnd:48, gain:0.20, dur:2.2}), 420);
}
function audioGrind(){
  haptic("grind");
  if (!AC) return;
  if (sfx("grind", { rate:0.92 + Math.random()*0.18 })) return;
  for (let i=0;i<3;i++)
    burst({type:"bandpass", freq:1500+Math.random()*600, q:6, gain:0.075, dur:0.08, delay:i*0.085});
}
function audioBOV(strength){
  if (!AC || !A) return;
  /* pressure dump: a breathy sweep, then two or three flutters as it closes */
  const k = clamp(strength, 0.3, 1.1)*clamp(SND.turbo, 0, 1.6)*(/cockpit|seat/.test(S.camera) ? 0.7 : 1);
  /* a big turbo pushes back through its own wheel and flutters; a small one just sneezes */
  const E = eng(), big = S.turboSize === 2 || (E.turbo && (E.turbo.kit ? S.engFit.kit === 2 : E.turbo.maxBoost > 1.4));
  if (sfx(big && Math.random() < 0.75 ? "flutter" : Math.random() < 0.5 ? "bov1" : "bov2", { gain:k, rate:(big ? 0.9 : 1.05) + Math.random()*0.12 })) return;
  burst({ type:"bandpass", freq:2700, freqEnd:900, q:0.9, gain:0.30*k, dur:0.34 });
  burst({ type:"bandpass", freq:3600, freqEnd:2200, q:0.7, gain:0.09*k, dur:0.16 });
  for (let i=0;i<3;i++)
    burst({ type:"bandpass", freq:1500 - i*170, q:1.8, gain:0.13*k*(1 - i*0.25), dur:0.045, delay:0.20 + i*0.062 });
}
function audioCrackle(n, vol){
  if (!AC || !A) return;
  for (let i=0;i<n;i++){
    const g = (vol||0.32)*(0.7 + Math.random()*0.6)*SND.crackle;
    if (i === 0 && playSampleOneShot(Math.random() < 0.5 ? "crk1" : "crk2", g*0.9, 0.7 + Math.random()*0.5)) continue;
    burst({ type:"bandpass", freq:850 + Math.random()*900, q:1.1, gain:g*0.4, dur:0.05 + Math.random()*0.05, delay:i*(0.05 + Math.random()*0.07) });
  }
}
/* the key or the button; the starter motor and the engine it turns are in 24c-starting.js */
function audioStarter(){
  if (!eng().electric) haptic("start");
  if (!AC || !A) return;
  if (eng().electric){ sfx("start_button"); sfx("ev_on", { delay:0.16 }); return; }
  sfx(window.__engine && __engine.push() ? "start_button" : "key_turn", { gain:0.9 });
  ensureSampleVoice(eng().id);
}
function audioStall(){
  haptic("stall");
  if (!AC || !A) return;
  /* the engine lurches to a stop: slowing, weakening thuds */
  let t = 0;
  for (let i=0;i<5;i++){
    burst({ type:"lowpass", freq:340 - i*30, freqEnd:120, q:1.1, gain:0.34*(1 - i*0.17), dur:0.10 + i*0.015, delay:t });
    burst({ type:"bandpass", freq:760, q:1.6, gain:0.05*(1 - i*0.18), dur:0.05, delay:t + 0.01 });
    t += 0.075 + i*0.032;
  }
  thump(84, 0.18, 0.3);
}
