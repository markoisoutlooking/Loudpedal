/* ================================================================
   Engines that are not under your own hood: the cars around you, a
   rival on the line, a car at the auction. Each plays the voice of the
   engine it really has, heard from outside (98e9-car-*-voice).
     OWNCAR.idOf(style)             which engine a car like this has
     OWNCAR.play(id, clip, o)       clip "start" or "pull"; false while it is still loading
     OWNCAR.need(id)                bring one in ahead of time
     engineHear(id, state, quiet)   an engine on show, with what is wrong with it: runs in the living engine
   Two cars are heard at a time, four engines are kept ready. A car whose
   voice is not there yet uses the plain traffic sound.
   ================================================================ */
const OWNCAR = window.OWNCAR = (function(){
  const B = {}, state = {}, CLIPS = ["idle", "cruise", "pull", "start"]; let order = [];
  const HEAVY = /semi|tanker|bus|truck|tractor|digger|crane/, sigs = {};
  function idOf(style){
    if (!style) return "i4t"; if (sigs[style]) return sigs[style];
    const b = BODIES.find(q => q.style === style); let id = b ? b.sig : HEAVY.test(style) ? "dslv8" : /van|ambulance|semi/.test(style) ? "dsl" : /police/.test(style) ? "v8" : "i4t"; if (HEAVY.test(style) && !/foodtruck/.test(style)) id = "dslv8"; return sigs[style] = id; }
  /* a loop that closes: the end is laid over the start where the two fit best, a whole number of beats apart */
  /* the loop is closed inside the decoded sound itself: from and to say where it runs. The place is looked for in big steps first, then finely round the best one */
  function closed(b){ const buf = window.LPK && LPK.real ? LPK.real(b) : b; if (!buf) throw 0; if (buf.to) return buf;      /* in the split game b is only a stand-in of 32 samples: asking for a buffer from that failed, so nobody had a sound and every try stopped the game for half a second */
    const sr = buf.sampleRate, x = buf.getChannelData(0), a = Math.round(0.06*sr), n = Math.round(0.09*sr), end = x.length - Math.round(0.05*sr) - n, low = end - Math.round(0.17*sr); let best = -1e9, at = end;
    const look = (from, to, by, step) => { for (let e = from; e > to; e -= by){ let c = 0, p = 1e-6; for (let i=0;i<n;i+=step){ c += x[a+i]*x[e+i]; p += x[e+i]*x[e+i]; } c /= Math.sqrt(p); if (c > best){ best = c; at = e; } } };
    look(end, low, 18, 20); const near = at; best = -1e9; look(Math.min(end, near + 18), Math.max(low, near - 18), 2, 5);
    for (let i=0;i<n;i++){ const k = i/n; x[a+i] = x[a+i]*Math.sqrt(k) + x[at+i]*Math.sqrt(1-k); } buf.from = a/sr; buf.to = at/sr; return buf; }
  const bytes = s => { const q = atob(s), u = new Uint8Array(q.length); for (let i=0;i<q.length;i++) u[i] = q.charCodeAt(i); return u.buffer; };
  function need(id){
    if (!AC || !A || id === "ev" || state[id]) return; state[id] = 1; let idle; order = order.filter(q => q !== id).concat(id);
    (window.LPK && LPK.need ? LPK.need("car:" + id) : Promise.resolve()).then(() => { const V = window.CAR_VOICES || {}; if (!V[id + "_idle"]) throw 0;
      return Promise.all(CLIPS.map(n => new Promise((ok, no) => { const r = AC.decodeAudioData(bytes(V[id + "_" + n]), ok, no); if (r && r.catch) r.catch(no); }))); })
      .then(l => { idle = closed(l[0]); return new Promise(k => setTimeout(() => k(l), 40)); })
      .then(l => { B[id] = { idle, cruise:closed(l[1]), pull:l[2], start:l[3] }; state[id] = 2; while (order.length > 4){ const o = order.find(q => !(A.trf || []).some(v => v.id === q)); if (!o) break; order = order.filter(q => q !== o); delete B[o]; delete state[o]; } })
      .catch(() => { state[id] = 0; order = order.filter(q => q !== id); state[id + "!"] = (state[id + "!"] || 0) + 1; if (state[id + "!"] > 2) state[id] = -1; }); }
  function play(id, clip, o){
    o = o || {}; if (!AC || !A || !S.sound) return false; if (!B[id]){ need(id); return false; }
    const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter(), t = AC.currentTime + (o.delay || 0); s.buffer = B[id][clip]; s.playbackRate.value = o.rate || 0.98 + 0.04*Math.random(); f.type = "lowpass"; f.frequency.value = o.cut || 7000; g.gain.value = (o.gain || 1)*0.62; s.connect(f); f.connect(g); let out = g;
    if (o.pan && AC.createStereoPanner){ const p = AC.createStereoPanner(); p.pan.value = o.pan; g.connect(p); out = p; } out.connect(o.bus || A.fxBus); s.onended = () => out.disconnect(); s.start(t, 0.03); order = order.filter(q => q !== id).concat(id); return true; }
  /* one car's two loops, tied together by its revs */
  function voice(id){
    const b = B[id]; if (!b) return null; const mk = buf => { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = buf; s.loop = true; s.loopStart = buf.from; s.loopEnd = buf.to; g.gain.value = 0; s.connect(g); s.start(0, buf.from + Math.random()*(buf.to - buf.from)); return { s, g }; };
    const i = mk(b.idle), c = mk(b.cruise), f = AC.createBiquadFilter(), g = AC.createGain(), p = AC.createStereoPanner ? AC.createStereoPanner() : null; f.type = "lowpass"; g.gain.value = 0; i.g.connect(f); c.g.connect(f); f.connect(g); if (p){ g.connect(p); p.connect(A.scene); } else g.connect(A.scene);
    return { i, c, f, g, p, out:p || g }; }
  function stop(v){ if (!v) return; const t = AC.currentTime; v.g.gain._to = null; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.05); [v.i, v.c].forEach(q => { try{ q.s.stop(t + 0.35); }catch(e){} }); setTimeout(() => { try{ v.out.disconnect(); }catch(e){} }, 500); }
  /* the revs of a car you only see from outside: it goes up through its gears as it gets faster */
  const STEP = [0, 6, 12, 19, 27, 37, 50, 90];
  function revs(c, E){ const v = Math.abs(c.speed || 0), n = STEP.findIndex((q, i) => v >= q && v < STEP[i+1]), a = STEP[Math.max(0, n)], b = STEP[Math.max(0, n) + 1], hard = clamp((c.accel || 0)/3, 0, 1), lo = n <= 0 ? E.idle/E.redline : 0.24 + 0.24*hard; return clamp(lo + (0.42 + 0.46*hard - lo + 0.02)*(v - a)/(b - a), E.idle/E.redline, 0.96); }
  function step(x, c, sm, rel, relV, near){
    const id = x.id, E = ENGINES.find(e => e.id === id), r = revs(c, E), v = x.o, hard = clamp((c.accel || 0)/3, 0, 1); x.r = x.r ? x.r + (r - x.r)*(r < x.r - 0.12 ? 0.25 : 0.12) : r; const up = clamp((x.r - E.idle/E.redline*1.15)/0.12, 0, 1), dop = passRate(rel, relV);
    setP(v.i.g.gain, Math.cos(up*Math.PI/2), 0.05); setP(v.c.g.gain, Math.sin(up*Math.PI/2)*(0.62 + 0.38*hard), 0.05); setP(v.i.s.playbackRate, clamp(x.r*E.redline/E.idle, 0.8, 2)*x.tone*dop, 0.05); setP(v.c.s.playbackRate, clamp(x.r/0.42, 0.5, 2.3)*x.tone*dop, 0.05);
    setP(v.f.frequency, (500 + 5600*near)*(1 + 0.4*hard), 0.06); if (v.p) setP(v.p.pan, sidePan(rel), 0.05); setP(v.g.gain, 0.46*Math.pow(near, 0.85)*(0.8 + 0.5*hard + Math.min(0.3, Math.abs(c.speed)/120)), 0.06); }
  return { idOf, need, play, voice, stop, step, ready:id => !!B[id], B, state };
})();
{
  /* the two nearest cars, as in 22, each with its own engine. An electric car only has its tires */
  const plain = bankLoop;
  updateTraffic = function(sm, amb){
    const V = A.trf = A.trf || [{ car:null }, { car:null }]; let a = null, b = null, da = 75, db = 75;
    const scan = list => { if (list) for (const c of list){ if (!c || c.wreck || c.gone || c.dead || !(Math.abs(c.speed) > (c === S.rival ? -1 : 1.5))) continue; const d = Math.abs(c.dist - S.distance) + Math.abs((c.lat || 0) - S.lat)*3; if (d < da){ b = a; db = da; a = c; da = d; } else if (d < db){ b = c; db = d; } } };
    if (amb){ scan(S.traffic); scan(S.cops); scan(S.movers || []); if (S.rival) scan([S.rival]); if (Array.isArray(S.rivals)) scan(S.rivals); }
    const drop = x => { if (x.o) OWNCAR.stop(x.o); if (x.v) bankStop(x.v, 0.15); x.car = x.v = x.o = null; x.r = 0; };
    for (const x of V) if (x.car && x.car !== a && x.car !== b) drop(x);
    for (const c of [a, b]) if (c && V[0].car !== c && V[1].car !== c){ const x = V[0].car ? V[1] : V[0]; drop(x); x.car = c; x.id = OWNCAR.idOf(c.style); x.tone = 0.96 + ((c.phase || 0)*7 % 1)*0.08; }
    for (const x of V){
      if (!x.car) continue; const c = x.car, rel = c.dist - S.distance, relV = (c.speed || 0) - sm.speed, near = 1/(1 + rel*rel/64 + Math.pow((c.lat || 0) - S.lat, 2)*0.35), ev = x.id === "ev";
      if (!ev && !x.o){ if (OWNCAR.ready(x.id)){ if (x.v){ bankStop(x.v, 0.2); x.v = null; } x.o = OWNCAR.voice(x.id); } else OWNCAR.need(x.id); }
      if (x.o){ OWNCAR.step(x, c, sm, rel, relV, near); continue; }
      if (!x.v){ x.v = plain(BIG_STYLE.test(c.style || "") ? "trf_truck" : "trf_car", A.scene); if (!x.v) continue; }
      setP(x.v.s.playbackRate, x.tone*(0.72 + clamp(Math.abs(c.speed)/45, 0, 1)*0.62)*passRate(rel, relV), 0.05); setP(x.v.f.frequency, ev ? 420 + 500*near : 700 + 5200*near, 0.06); if (x.v.p) setP(x.v.p.pan, sidePan(rel), 0.05);
      setP(x.v.g.gain, (ev ? 0.20 : 0.55)*Math.pow(near, 0.85)*clamp(0.45 + Math.abs(c.speed)/45, 0.4, 1.3), 0.06); } };
  /* an engine on show, faults and all */
  window.engineHear = function(id, st, quiet){
    if (!liveSoon() || !ENGINES.find(e => e.id === id) || id === "ev") return false; const E = ENGINES.find(e => e.id === id), n = E.rotors ? 4 : Math.max(2, E.cyl || 4), h = []; st = st || {}; for (let i=0;i<n;i++) h.push(1 - 0.45*(st.pistons || 0));
    if (st.valves > 0.1) h[(n >> 1) % n] *= 1 - 0.85*st.valves; if (st.gasket > 0.1){ h[n - 1] *= 1 - 0.75*st.gasket; h[Math.max(0, n - 2)] *= 1 - 0.75*st.gasket; }
    S.hearBodyIdx = null; S.hearEng = id; S.hearWarm = false; S.hearFix = { by:id, health:h.map(v => +v.toFixed(2)), slap:+(2.2*(st.bearings || 0)).toFixed(1), miss:st.plugs > 0.5 ? st.plugs : 0, quiet:!!quiet }; S.hearRevAt = performance.now(); return true; };
}
