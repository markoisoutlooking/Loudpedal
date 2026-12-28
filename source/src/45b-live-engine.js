/* ================================================================
   The living engine on the page: puts 21c into an audio worklet and
   feeds it what the car does. It takes the place of the ready-made
   loops of 20 (updateSampleVoice) and of the starts of 24c. If a
   browser refuses worklets, those stay.
   Chain: worklet -> cabin (lowpass) -> exhaust color -> body ring -> level -> scene
   The worklet times itself. A phone that cannot keep up gets the same
   engine at half the sample rate, and only then the loops.
   ================================================================ */
const LIVE = { node:null, state:"off", id:"", mode:0, seed:1 + Math.floor(Math.random()*1e6), t0:0, key:"", half:0 };
const LIVE_OPEN = { stock:0.36, sport:0.86, cat:1.00, titanium:1.06, straight:1.36, open:1.62 };
const LIVE_PARAMS = ["rpm","thr","map","cut","open","mode","room","cold"];
function liveSource(){
  return "const C=(" + engSynthCore.toString() + ")();const L=(" + engineLiveCore.toString() + ")({TAU:C.TAU,DEF:C.DEF,rngOf:C.rngOf,hash:C.hash});const N=" + JSON.stringify(LIVE_PARAMS) + ";" +
  "registerProcessor('lp-engine',class extends AudioWorkletProcessor{" +
  "static get parameterDescriptors(){return N.map(n=>({name:n,defaultValue:n==='open'?1:0,minValue:0,maxValue:20000,automationRate:'k-rate'}))}" +
  "constructor(){super();this.v=null;this.old=null;this.f=0;this.b=new Float32Array(128);this.c=new Float32Array(64);this.h=0;this.z=0;this.q=0;this.ms=0;this.n=0;this.bad=0;" +
  "this.port.onmessage=e=>{const d=e.data;if(d.half)this.h=1;if(d.id){this.old=this.v;this.f=1;this.v=L.make(d.id,this.h?sampleRate/2:sampleRate,d.seed);this.vh=this.h;this.q=0;return;}const v=this.v;if(d.end)this.dead=true;if(!v)return;" +
  "if(d.crank)v.crank(d.crank);if(d.set)v.set(d.set);if(d.cough)v.cough(d.cough);if(d.miss)v.miss(d.miss);if(d.pop)v.pop(d.pop,d.bank,d.ms,d.deep);}}" +
  "process(i,o,p){if(this.dead)return false;const x=o[0][0],v=this.v;if(!v||!x)return true;for(const n of N)v.p[n]=p[n][0];" +
  "if(!v.p.mode&&v.rpm()<2){if(++this.q>900){this.old=null;return true;}}else this.q=0;const t=Date.now();" +
  "if(this.vh){const c=this.c;v.run(c,0,64);let z=this.z;for(let k=0;k<64;k++){const a=c[k];x[2*k]=(z+a)/2;x[2*k+1]=a;z=a;}this.z=z;}else v.run(x,0,x.length);" +
  "if(this.old){const w=this.old,b=this.b;for(const n of N)w.p[n]=p[n][0];w.p.rpm=Math.min(w.p.rpm,w.D.redline);if(this.vh)b.fill(0);else w.run(b,0,x.length);for(let k=0;k<x.length;k++){this.f-=1/(sampleRate*0.06);const f=this.f>0?this.f:0;x[k]=x[k]*(1-f)+b[k]*f;}if(this.f<=0)this.old=null;}" +
  "this.ms+=Date.now()-t;if(++this.n>=700){const u=this.ms/(this.n*128000/sampleRate);this.n=this.ms=0;if(u>0.6){if(++this.bad>=2){this.bad=0;this.port.postMessage({slow:u});}}else{this.bad=0;this.port.postMessage({use:u});}}" +
  "for(let c=1;c<o[0].length;c++)o[0][c].set(x);return true;}});";
}
function liveInit(){
  if (LIVE.state !== "off" || !AC || !A) return; LIVE.state = "wait"; LIVE.at = performance.now();
  if (!AC.audioWorklet || typeof AudioWorkletNode === "undefined"){ LIVE.state = "no"; return; }
  const off = () => { LIVE.state = "no"; try{ LIVE.g.disconnect(); LIVE.node.disconnect(); }catch(e){} };
  const ok = () => { try{
      const n = LIVE.node = new AudioWorkletNode(AC, "lp-engine", { numberOfInputs:0, numberOfOutputs:1, outputChannelCount:[1] }), Q = (t, f, q, db) => { const b = AC.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.gain.value = db || 0; return b; };
      n.onprocessorerror = off;
      n.port.onmessage = e => { const d = e.data; if (d.use !== undefined) LIVE.use = d.use; if (d.slow){ LIVE.use = d.slow; if (LIVE.half) off(); else { LIVE.half = 1; liveSend({ half:1 }); LIVE.id = ""; } } };
      LIVE.lp = Q("lowpass", 9000, 0.5); LIVE.e1 = Q("peaking", 1250, 0.9); LIVE.e2 = Q("peaking", 520, 1); LIVE.ring = Q("peaking", 900, 1.6); LIVE.sh = Q("highshelf", 1900, 0.7); LIVE.g = AC.createGain(); LIVE.g.gain.value = 0;
      n.connect(LIVE.lp); LIVE.lp.connect(LIVE.e1); LIVE.e1.connect(LIVE.e2); LIVE.e2.connect(LIVE.ring); LIVE.ring.connect(LIVE.sh); LIVE.sh.connect(LIVE.g); LIVE.g.connect(A.scene);
      LIVE.P = {}; LIVE_PARAMS.forEach(k => { LIVE.P[k] = n.parameters.get(k); }); LIVE.state = "on"; LIVE.id = "";
    }catch(e){ LIVE.state = "no"; } };
  /* the engine's text as a file of its own beside the page (voice.js, made by build-voice.mjs), or, in the one-file game, out of the page itself */
  const go = list => { if (!list.length){ LIVE.state = "no"; return; } let pr; try{ pr = AC.audioWorklet.addModule(list[0]()); }catch(e){ return go(list.slice(1)); } pr.then(ok, () => go(list.slice(1))); };
  const own = () => "voice.js", blob = () => URL.createObjectURL(new Blob([liveSource()], { type:"text/javascript" })), data = () => "data:text/javascript;charset=utf-8," + encodeURIComponent(liveSource());
  go(window.VOICE_FILE ? [own, blob, data] : [blob, data, own]);
}
const liveOn = () => LIVE.state === "on", liveSoon = () => liveOn() || LIVE.state === "wait" && performance.now() - LIVE.at < 4000;
function liveSend(m){ if (LIVE.node) LIVE.node.port.postMessage(m); }
/* worn, burnt or broken parts: which cylinders still squeeze, and what knocks */
function liveHealth(E){
  const P = window.ENGINE_PARTS ? ENGINE_PARTS.state() : {}, n = E.rotors ? 4 : Math.max(2, E.cyl || 4), h = [], w = 1 - 0.40*(P.pistons || 0); for (let i=0;i<n;i++) h.push(w);
  if (S.pistonBroken) h[1 % n] = 0.05; if (P.valves > 0.1) h[(n >> 1) % n] *= 1 - 0.8*P.valves; if (P.gasket > 0.1){ h[n - 1] *= 1 - 0.7*P.gasket; h[Math.max(0, n - 2)] *= 1 - 0.7*P.gasket; } if (S.engBlown) for (let i=0;i<n;i++) h[i] = i % 3 === 1 ? 0.45 : 0.05;
  return { health:h.map(v => +v.toFixed(2)), slap:+((S.pistonBroken ? 2.2 : 0) + 2.4*(P.bearings || 0)).toFixed(1) };
}
const hearFix = () => S.hearRevAt && S.hearFix && S.hearEng === S.hearFix.by ? S.hearFix : null;      /* an engine on show with its faults (engineHear, 45d) */
/* once a frame, with the same numbers the loops get (20-audio, updateAudioCore) */
function liveVoice(o){
  if (!liveOn()) return false; const E = ENGINES.find(e => e.id === o.id), P = LIVE.P, now = AC.currentTime; if (!E || E.electric){ setP(LIVE.g.gain, 0, 0.05); if (LIVE.mode){ LIVE.mode = 0; P.mode.setValueAtTime(0, now); } return false; }
  const hear = !!S.hearRevAt, mine = !hear || S.hearBodyIdx == null && (!S.hearEng || S.hearEng === eng().id);
  if (LIVE.id !== o.id){ LIVE.id = o.id; LIVE.seed = LIVE.seed*7 % 1000003; LIVE.key = ""; liveSend({ id:o.id, seed:LIVE.seed }); }
  const crank = hear ? HEAR.cranking() : S.cranking > 0 && !/^(flat|locked)$/.test(S.startKind), mode = crank ? 1 : o.running ? 2 : 0, B = o.body, type = !mine ? "sport" : S.exhaustType in LIVE_OPEN ? S.exhaustType : "sport", X = mine ? exhProfile() : EXH_PROFILES.sport;
  if (!LIVE.hpAt || now > LIVE.hpAt || mode !== LIVE.mode){ LIVE.hpAt = now + (hear ? 0.3 : 1); const fx = hearFix(), h = mine && !hear ? liveHealth(E) : fx ? { health:fx.health, slap:fx.slap } : { health:[1], slap:0 }, k = JSON.stringify(h); if (fx && fx.miss && mode === 2 && Math.random() < fx.miss) liveSend({ miss:1 + Math.floor(4*Math.random()) }); if (k !== LIVE.key){ LIVE.key = k; LIVE.fix = h; liveSend({ set:h }); } }
  if (mode !== LIVE.mode){ if (mode === 1) liveSend({ crank:Object.assign({ kind:S.startKind || "ok" }, LIVE.fix) }); if (mode === 2 && LIVE.mode === 1) LIVE.t0 = now; P.mode.setValueAtTime(mode, now); LIVE.mode = mode; }
  const cold = hear ? 0.35 : clamp((55 - S.temp)/45, 0, 1), F = LIVE_FLARE[o.id] || [600, 0.9], dt = now - LIVE.t0, flare = mode === 2 && LIVE.t0 && dt < 5 ? F[0]*Math.exp(-Math.pow(dt/F[1], 2)*1.6)*(1-o.throttle) : 0;
  const boost = E.turbo ? clamp((A.sm.boost || 0)/E.turbo.maxBoost, 0, 1) : 0, thr = clamp(o.throttle, 0, 1), bst = hear && E.turbo ? 0.7*thr : boost;
  /* free revs fill the cylinders far less than pulling a car does: a blip barks, a pull roars */
  const work = hear ? 0.55 : clamp(0.42 + 0.75*(o.load || 0), 0.42, 1), map = E.diesel ? 1 + 0.6*bst : 0.25 + 0.42*Math.min(1, flare/F[0]) + 0.75*Math.pow(thr, 0.6)*(0.62 + 0.38*work)*(1 + 0.4*bst);
  setP(P.rpm, crank ? clamp(hear ? HEAR.rpm : S.rpm, 60, 420) : o.rpm + flare, crank ? 0.02 : 0.012); setP(P.thr, thr*(0.70 + 0.30*work), 0.010); setP(P.map, map, 0.010); setP(P.cold, cold, 0.1);
  /* the limiter, and the moment the gearbox cuts the engine to change up */
  const cut = hear ? 0 : S.fuelCut ? 1 : S.shiftTimer > 0 && S.pendingGear !== null && S.throttle > 0.5 && S.lastShiftDir > 0 ? 0.7 : 0; if (LIVE.cut !== cut){ LIVE.cut = cut; P.cut.setValueAtTime(cut, now); }
  setP(P.open, clamp(LIVE_OPEN[type]*(1 + 0.10*(mine ? o.parts.exh : 0))*Math.pow(B.open, 0.22), 0.2, 1.7), 0.1); setP(P.room, S.inTunnel ? 0.6 : 0.32, 0.2);
  const cab = o.camFilt < 0.6; setP(LIVE.lp.frequency, cab ? 1500 + 1500*thr : 11000*Math.min(1, o.camFilt), 0.05);
  setP(LIVE.e1.frequency, X.e1[0]*Math.sqrt(B.deep), 0.1); setP(LIVE.e1.gain, X.e1[2]*0.6, 0.1); setP(LIVE.e2.frequency, X.e2[0]*B.deep, 0.1); setP(LIVE.e2.gain, X.e2[2]*0.6, 0.1);
  setP(LIVE.ring.frequency, B.ringHz, 0.1); setP(LIVE.ring.gain, B.ringDb*0.55, 0.1); setP(LIVE.sh.gain, clamp(6*Math.log2(B.open), -5, 4), 0.1);
  const duck = A.duckUntil && now < A.duckUntil ? 0.6 : 1, db = LIVE_DB + (LIVE_TRIM[o.id] || 0) + X.db*0.8 + (B.exh - 1)*4 + (mode === 1 ? 0.5 : -((E.diesel ? 6.0 : 9.0) - (E.diesel ? 5.0 : 8.0)*clamp(1.9 - o.rpm/E.idle*0.6, 0, 1))*(1-thr)*(1 - 0.8*Math.min(1, flare/F[0]))) + o.bark*1.0 - (hearFix() && S.hearFix.quiet ? 6 : 0);
  setP(LIVE.g.gain, mode ? Math.pow(10, db/20)*SND.exhaust*o.camExh*o.tunnelF*duck : 0, mode ? (duck < 1 ? 0.012 : 0.03) : 0.12); return true;
}
/* loudness of each engine against the others, and how far the revs jump when it catches (revs, seconds) */
const LIVE_DB = -7.6, LIVE_TRIM = { v8:1.0, i4t:1.5, rotary:-0.5, dsl:-1.0, v10:-1.5, v12:-1.5, i3t:1.5, vtwin:2, mt3:1.2, i6:0.5, v6:2, v6t:1.2, ttv8:2.5, bbv8:2.3, i8:1.5, dslv8:1.5, scv8:0.8, flat4t:0.5, i5t:0.5, fpv8:-0.5 };
const LIVE_FLARE = { v8:[900,1.5], bbv8:[1100,1.7], scv8:[850,1.1], ttv8:[950,1.0], fpv8:[2000,1.0], i4t:[700,0.9], na4:[1500,0.8], i3t:[650,0.8], sb4:[2600,0.8], mv4:[2300,0.8], hf4:[1900,0.8], mt3:[1000,1.0], vtwin:[650,1.2], i5t:[850,1.0], i6:[1300,1.0], i6t:[1000,1.0], v6:[750,1.0], v6t:[900,0.9], flat4t:[800,1.0], flat6:[1600,0.9], i8:[300,1.6], v10:[2300,1.0], v12:[2100,1.1], w16:[700,1.2], rotary:[1500,1.3], rot4:[2200,1.2], dsl:[120,0.8], dslv8:[100,1.0] };

/* ----------------------------------------------------------------
   "Hear it": every engine shows itself its own way. It starts like it
   starts, then does what that engine is known for. The script only
   moves the gas; how fast the revs climb and fall is the engine's own.
   gas: [from, to, how much] in seconds after it runs. up, down: red
   lines a second. The moments shift a little every time.
   ---------------------------------------------------------------- */
const HEAR = window.HEAR = (function(){
  const H = {
    v8:    { crank:1.00, up:1.5, down:0.60, gas:[[1.5,1.72,.7],[2.35,2.62,.9]] },                 bbv8:{ crank:1.15, up:1.3, down:0.50, gas:[[1.9,2.25,1]] },
    scv8:  { crank:0.70, up:1.8, down:0.70, gas:[[1.0,1.18,.8],[1.7,2.35,1]] },                   ttv8:{ crank:0.60, up:1.6, down:0.65, gas:[[1.2,1.9,.9]] },
    fpv8:  { crank:0.55, up:3.0, down:1.40, gas:[[1.1,1.2,1],[1.45,1.55,1],[1.8,2.4,1]] },        i4t:{ crank:0.55, up:1.9, down:0.80, gas:[[1.1,1.25,.8],[1.9,2.5,1]] },
    i3t:   { crank:0.55, up:1.7, down:0.85, gas:[[1.4,1.7,.9]] },                                 na4:{ crank:0.60, up:2.5, down:1.20, gas:[[1.0,1.95,1]] },
    mv4:   { crank:0.45, up:4.6, down:2.40, gas:[[0.85,0.94,1],[1.12,1.21,1],[1.42,1.52,1],[1.9,2.4,1]] }, hf4:{ crank:0.45, up:4.0, down:2.10, gas:[[0.9,1.02,1],[1.22,1.34,1],[1.8,2.4,1]] },
    mt3:   { crank:0.80, up:2.6, down:1.30, gas:[[1.3,1.42,1],[1.75,1.88,1],[2.35,2.75,1]] },
    sb4:   { crank:0.40, up:5.0, down:2.60, gas:[[0.8,0.88,1],[1.05,1.13,1],[1.3,1.38,1],[1.75,2.25,1]] }, vtwin:{ crank:0.90, up:1.5, down:0.80, gas:[[1.5,1.62,1],[2.0,2.12,1],[2.7,3.0,1]] },
    i5t:   { crank:0.60, up:1.9, down:0.85, gas:[[1.1,1.3,.9],[1.9,2.45,1]] },                    i6:{ crank:0.60, up:1.9, down:0.90, gas:[[1.2,2.1,.9]] },
    i6t:   { crank:0.65, up:1.7, down:0.80, gas:[[1.1,1.25,.8],[1.8,2.55,1]] },                   v6:{ crank:0.60, up:1.6, down:0.75, gas:[[1.5,1.95,.8]] },
    v6t:   { crank:0.55, up:1.9, down:0.85, gas:[[1.0,1.15,.9],[1.7,2.3,1]] },                    flat4t:{ crank:0.65, up:1.7, down:0.75, gas:[[1.4,1.6,.9],[2.2,2.75,1]] },
    flat6: { crank:0.60, up:2.6, down:1.40, gas:[[1.1,1.22,1],[1.6,2.4,1]] },                     i8:{ crank:1.40, up:0.8, down:0.40, gas:[[1.9,2.6,.55]] },
    v10:   { crank:0.55, up:3.2, down:1.70, gas:[[1.3,1.38,1],[1.8,2.45,1]] },                    v12:{ crank:0.75, up:2.8, down:1.30, gas:[[1.7,2.7,1]] },
    w16:   { crank:0.80, up:1.4, down:0.60, gas:[[1.4,2.3,1]] },                                  rotary:{ crank:0.85, up:2.9, down:1.10, gas:[[1.2,1.3,1],[1.5,1.6,1],[1.85,1.95,1],[2.4,2.9,1]] },
    rot4:  { crank:0.95, up:3.6, down:1.50, gas:[[1.1,1.2,1],[1.6,2.4,1]] },                      dsl:{ crank:0.95, up:0.9, down:0.50, gas:[[1.6,2.2,.8]] },
    dslv8: { crank:1.20, up:0.7, down:0.40, gas:[[1.8,2.7,.8]] },                                 ev:{ crank:0, up:0.9, down:0.7, gas:[[0.2,1.6,1]] }
  };
  let at = 0, id = "", q = null, u = 0, len = 5, last = 0, turn = 0, popAt = 0, was = 0;
  const api = { rpm:0, share:0, thr:0, len, cranking:() => !!q && last < q.crank,
    /* t = seconds since the button. Gives the share of the revs from idle to the red line, and the gas */
    step(t, dt, E){
      api.count = (api.count || 0) + 1;
      if (api.hold){ const row = H[E.id] || H.i4t, h = api.hold; if (S.hearRevAt !== at || id !== E.id || !h.on){ at = S.hearRevAt; id = E.id; h.on = 1; u = 0; was = 0; popAt = 0; q = { crank:E.electric ? 0 : row.crank*(0.85 + 0.35*Math.random()) }; } api.len = len = t + 9; last = t;
        if (t < q.crank){ turn = (E.diesel ? 135 : E.rotors ? 190 : 165)*(1 - Math.exp(-t/0.12)); api.rpm = Math.max(60, turn); api.share = 0; api.thr = 0; return api; }
        const thr = h.thr && !(h.cut > t) ? 1 : 0; u += dt*(thr ? row.up*(1.1 - 0.55*u) : -row.down*(0.35 + 0.9*u)); if (u > 0.985){ h.cut = t + 0.055; u = 0.975; } u = clamp(u, 0, 1); api.share = u; api.thr = thr; api.rpm = E.idle*(1 + 0.012*Math.sin(t*7) * (u < 0.02 ? 1 : 0)) + (E.redline - E.idle)*u;
        if (window.EXF && !E.electric && E.id === eng().id){ if (was && !h.thr && u > 0.40) popAt = t + 0.08; if (h.cut > t && Math.random() < 0.10*EXF.amount()) EXF.pop(0.3 + 0.5*Math.random(), "hear"); if (popAt && t > popAt && u > 0.24){ const k = EXF.amount()*(0.4 + 0.6*u); if (k > 0.12 && Math.random() < Math.min(0.9, k)) EXF.pop(0.25 + 0.9*k*Math.random(), "hear"); popAt = Math.random() < 0.85*k ? t + 0.05 + 0.2*Math.random() : 0; } } was = h.thr; return api; }
      api.count = (api.count || 0) + 1;
      if (api.hold){ const row = H[E.id] || H.i4t, h = api.hold; if (S.hearRevAt !== at || id !== E.id || !h.on){ at = S.hearRevAt; id = E.id; h.on = 1; u = 0; was = 0; popAt = 0; q = { crank:E.electric ? 0 : row.crank*(0.85 + 0.35*Math.random()) }; } api.len = len = t + 9; last = t;
        if (t < q.crank){ turn = (E.diesel ? 135 : E.rotors ? 190 : 165)*(1 - Math.exp(-t/0.12)); api.rpm = Math.max(60, turn); api.share = 0; api.thr = 0; return api; }
        const thr = h.thr && !(h.cut > t) ? 1 : 0; u += dt*(thr ? row.up*(1.1 - 0.55*u) : -row.down*(0.35 + 0.9*u)); if (u > 0.985){ h.cut = t + 0.055; u = 0.975; } u = clamp(u, 0, 1); api.share = u; api.thr = thr; api.rpm = E.idle*(1 + 0.012*Math.sin(t*7) * (u < 0.02 ? 1 : 0)) + (E.redline - E.idle)*u;
        if (window.EXF && !h.own && !E.electric && E.id === eng().id){ if (was && !h.thr && u > 0.40) popAt = t + 0.08; if (h.cut > t && Math.random() < 0.10*EXF.amount()) EXF.pop(0.3 + 0.5*Math.random(), "hear"); if (popAt && t > popAt && u > 0.24){ const k = EXF.amount()*(0.4 + 0.6*u); if (k > 0.12 && Math.random() < Math.min(0.9, k)) EXF.pop(0.25 + 0.9*k*Math.random(), "hear"); popAt = Math.random() < 0.85*k ? t + 0.05 + 0.2*Math.random() : 0; } } was = h.thr; return api; }
      const row = H[E.id] || H.i4t; if (S.hearRevAt !== at || id !== E.id){ at = S.hearRevAt; id = E.id; const j = () => 0.94 + 0.12*Math.random(); q = { crank:liveOn() && !S.hearWarm && !E.electric ? row.crank*(0.85 + 0.35*Math.random()) : 0, up:row.up, down:row.down, gas:row.gas.map(g => { const a = g[0]*j(); return [a, a + (g[1] - g[0])*j(), g[2]*j()]; }) }; u = 0; was = 0; popAt = 0; len = api.len = q.crank + q.gas[q.gas.length - 1][1] + 1.25 + 0.5/q.down; }
      last = t; if (t < q.crank){ turn = (E.diesel ? 135 : E.rotors ? 190 : 165)*(1 - Math.exp(-t/0.12)); api.rpm = Math.max(60, turn); api.share = 0; api.thr = 0; return api; }
      const r = t - q.crank, g = q.gas.find(z => r >= z[0] && r < z[1]), thr = g ? Math.min(1, g[2]) : 0; u += dt*(thr ? q.up*thr*(1.1 - 0.55*u) : -q.down*(0.35 + 0.9*u)); u = clamp(u, 0, 0.97 - 0.02*Math.random()); api.share = u; api.thr = thr; api.rpm = E.idle + (E.redline - E.idle)*u;
      /* your own car, with your own pipe on it: it pops when it would pop */
      if (window.EXF && S.hearBodyIdx == null && (!S.hearEng || S.hearEng === eng().id)){ if (was && !thr && u > 0.45) popAt = r + 0.08; if (popAt && r > popAt && u > 0.3){ const k = EXF.amount()*u; if (k > 0.15 && Math.random() < Math.min(0.9, k)) EXF.pop(0.2 + 0.8*k*Math.random(), "hear"); popAt = Math.random() < 0.75*k ? r + 0.05 + 0.2*Math.random() : 0; } } was = thr;
      return api; } };
  return api;
})();
{
  const vol = updateSampleVoice, ens = ensureSampleVoice, one = playSampleOneShot, st = startStep;
  updateSampleVoice = function(o){ if (!liveVoice(o)) return vol(o); return vol(Object.assign({}, o, { running:false })); };
  /* with the living engine on, no loops have to be drawn ahead at all */
  ensureSampleVoice = function(id){
    liveInit(); if (id === "ev" || !liveSoon()) return ens(id); if (!AC || !A) return false;
    const smp = smpState(); if (!smp.bus) buildEngineBus(); if (smp.voice){ dropVoiceSet(smp.set, 0.08); smp.set = null; smp.voice = null; smp.active = false; } smp.failed = false; smp.askedAt = performance.now(); return false; };
  /* a pop belongs in this engine's own pipe */
  playSampleOneShot = function(name, gain, rate, pan){ if (/^(pop|crk)\d$/.test(name) && liveOn() && LIVE.mode === 2){ liveSend({ pop:clamp(gain*(name[0] === "p" ? 5 : 3), 0.15, 2.2), bank:Math.random() < 0.5 ? 1 : 0 }); return true; } return one(name, gain, rate, pan); };
  startStep = function(amb, now){ if (liveOn() && !/^(flat|locked)$/.test(S.startKind || "")){ const c = CRANKS.cur; if (c && c.own){ crankEnd(c, false); CRANKS.cur = null; } return; } st(amb, now); };
  const co = window.startCough; window.startCough = k => { if (liveOn() && LIVE.mode === 1) liveSend({ cough:clamp(k === undefined ? 0.6 : k, 0.05, 1) }); else co(k); };
  /* a misfire in the running engine: beats go missing, the sound of the rest goes on */
  const mi = window.engineCough; window.engineCough = k => { k = clamp(k === undefined ? 0.6 : k, 0, 1); if (liveOn() && LIVE.mode === 2){ SFXQ.coughs = true; liveSend({ miss:2 + Math.round(7*k) }); } else mi(k); };
}
