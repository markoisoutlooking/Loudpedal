/* ================================================================
   Starting the engine: the starter motor, every cylinder it pushes
   past compression, false catches, and the moment it fires.
   Nothing here decides how a start goes. It listens to
     S.cranking    > 0 while the starter is engaged
     S.rpm         how fast it really turns the engine
     S.startKind   "ok" "cold" "hot" "worn" "dead" "weak" "flat"
                   "nofuel" "belt" "blown" "locked"
   and to ENGINE_PARTS.state() for which part is bad.
   - startCough(k)  a false catch, 0 to 1; call it with the rev jump
   - startBeat()    1 as a cylinder comes up on compression, falling
                    to 0, for a needle or a shake that lands with it
   - crankSound({ id, cond, cold, secs, fires })  the same sounds for
     an engine that is not in the car; returns a function that stops it
   ================================================================ */
const CRANKS = { cur:null };
const OLD_STARTER = /^(classic|vintage|lowrider|buggy|muscle|roadster)$/;
function starterOf(E, own){ const b = own ? bodyDef() : {}; return E.diesel ? "starter_dsl" : OLD_STARTER.test(b.style) ? "starter_old" : "starter_new"; }
/* all of them are small and quick to make, and a broken engine must not crank in silence: made before the engine's own recordings */
const START_SOUNDS = "starter_in starter_new crank_beat crank_fire starter_off relay_click crank_jam starter_old crank_clank crank_leak crank_scrape crank_knock starter_dsl crank_beat_dsl crank_fire_dsl glow_relay crank_beat_rot crank_gurgle crank_flap cough1 cough2 misfire1".split(" ");
const START_LEVEL = 0.62;      /* cranking against the idle that follows */
/* what is wrong with it, when nobody says */
function startKindOf(){
  const d = S.engDmg || 0;
  return S.engBlown ? "blown" : batteryFlat() ? "flat" : S.fuel <= 0 ? "nofuel" : S.pistonBroken ? "dead" : S.beltBroken && !onBike() ? "belt" : S.battery < 11.9 ? "weak" : d > 25 ? "worn" : S.temp < 45 ? "cold" : S.temp > 105 ? "hot" : "ok";
}

/* ---- recordings of this engine starting, from the simulation in 21b. They are made ahead for the car you
   sit in and what is wrong with it; until they are there, the separate sounds below do the job ---- */
const SIMC = { want:"", at:-9, catch:null };
const simFault = (kind, P) => {
  if (kind === "worn"){ const w = [["gasket",P.gasket],["valves",P.valves],["bearings",P.bearings],["worn",P.pistons]].sort((a, b) => (b[1] || 0) - (a[1] || 0))[0]; return w[1] > 0.1 ? w[0] : "worn"; }
  return { cold:"cold", hot:"hot", dead:"dead", weak:"weak", belt:"belt", blown:"blown" }[kind] || "ok"; };
const simName = (E, what, fault) => "sim_" + E.id + "_" + what + "_" + fault;
function simNames(E, kind, P){ const f = simFault(kind, P); return kind === "locked" ? [simName(E, "jam", "ok")] : kind === "flat" ? [] : kind === "blown" ? [simName(E, "crank", f)] : kind === "nofuel" ? [simName(E, "crank", f)] : [simName(E, "crank", f), simName(E, "catch", f), simName(E, "cough", f)]; }
/* about once a second: is the next start ready? */
function simReady(now){
  if (now - SIMC.at < 1) return; SIMC.at = now; const E = eng(); if (E.electric || !A.smp || !A.smp.active || CRANKS.cur) return;
  const names = simNames(E, startKindOf(), ENGINE_PARTS.state()), key = names.join(); if (key === SIMC.want && names.every(n => A.smp.buffers[n] || A.smp.pending[n])) return; SIMC.want = key;
  Object.keys(A.smp.buffers).forEach(k => { if (/^sim_/.test(k) && !names.includes(k)) delete A.smp.buffers[k]; }); names.forEach(loadSample);
  if (!S.engineOn) ESYN.queue.sort((a, b) => names.includes(b.name) - names.includes(a.name));      /* parked: the start comes before the running sounds */
}
const simBuf = name => A && A.smp && A.smp.buffers[name] || null;
const SIM_LEVEL = 0.50;
/* the running engine comes in under the recording of it catching, sooner if you are already on the gas */
function startVoice(now){
  const c = SIMC.catch; if (!c) return 1; const dt = Math.min(0.1, now - c.last); c.last = now;
  c.k = Math.min(1, c.k + (now - c.at > 0.8 ? dt/1.3 : 0) + dt*(S.throttle > 0.12 ? 4 : 0)); if (!S.engineOn) c.k = 1;
  setP(c.g.gain, SIM_LEVEL*Math.cos(c.k*Math.PI/2), 0.02); if (c.k >= 1){ try{ c.s.stop(now + 0.1); }catch(e){} SIMC.catch = null; }
  return Math.sin(c.k*Math.PI/2);
}
function simPlay(name, at, gain, loop){
  const buf = simBuf(name); if (!buf || !S.sound) return null; const s = AC.createBufferSource(), g = AC.createGain(), hs = AC.createBiquadFilter(); s.buffer = buf; hs.type = "highshelf"; hs.frequency.value = 1700; hs.gain.value = 6; g.gain.value = gain;
  if (loop && buf._x){ s.loop = true; s.loopStart = buf._x.loop[0]; s.loopEnd = buf._x.loop[1]; } s.connect(hs); hs.connect(g); g.connect(A.fxBus); s.onended = () => g.disconnect(); s.start(at); return { s, g, x:buf._x || {}, len:buf.duration };
}

/* one engine on the starter. P: parts, 0 new to 1 broken */
function crankNew(E, kind, P, motor){
  const n = E.rotors ? E.rotors : Math.max(2, E.cyl || 4), cyl = [];
  for (let i=0;i<n;i++) cyl.push((0.93 + Math.random()*0.12)*(1 - 0.42*(P.pistons || 0)));      /* worn rings leak on every cylinder */
  const bad = 1 % n;
  if (kind === "dead") cyl[bad] = 0.04;
  if (P.valves > 0.1) cyl[(n >> 1) % n] *= 1 - 0.8*P.valves;                                   /* a bent valve: one cylinder */
  if (P.gasket > 0.1){ cyl[n - 1] *= 1 - 0.7*P.gasket; cyl[Math.max(0, n - 2)] *= 1 - 0.7*P.gasket; }      /* burnt through between two neighbours */
  if (kind === "blown") for (let i=0;i<n;i++) cyl[i] = i % 3 === 1 ? 0.5 : 0.06;
  return { E, kind, P, motor, fault:simFault(kind, P), cyl, bad, turn:E.rotors ? E.rotors : n/2, i:0, next:0, rpm:0, m:null, q:[], beats:[], big:clamp(((E.cyl || 4) - 3)/7, 0, 1) };
}
/* one sound at an exact moment, kept so it can be called off */
function crankPlay(c, name, at, gain, rate){
  const buf = bankBuf(name); if (!buf || !S.sound || gain < 0.02) return;
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = buf; s.playbackRate.value = rate || 1; g.gain.value = SFX[name][0]*gain*(/_fire|jam|relay/.test(name) ? 0.85 : START_LEVEL);
  s.connect(g); g.connect(A.fxBus); s.onended = () => g.disconnect(); s.start(at);
  const now = AC.currentTime; c.q = c.q.filter(e => e.at > now); c.q.push({ s, at });
}
/* called about every frame while the starter is engaged, rpm is its speed */
function crankTick(c, rpm){
  const now = AC.currentTime, E = c.E, dsl = E.diesel, P = c.P;
  if (!c.t0){ c.t0 = now; c.next = now + 0.09; if (c.kind === "flat" || !simBuf(simName(E, c.kind === "locked" ? "jam" : "crank", c.kind === "locked" ? "ok" : c.fault))) crankPlay(c, dsl ? "glow_relay" : "starter_in", now, 1, 1); if (dsl && !simBuf(simName(E, "crank", c.fault))) crankPlay(c, "starter_in", now + 0.05, 1, 0.8); }
  if (c.kind === "flat"){                                              /* the relay drops out as soon as it pulls in */
    while (c.next < now + 0.06){ const k = (c.next - c.t0)/0.9; crankPlay(c, "relay_click", c.next, 1 - 0.45*Math.min(1, k), 1.05 - 0.15*Math.min(1, k) + Math.random()*0.05); c.next += 0.062 + 0.05*k + Math.random()*0.02; }
    return;
  }
  if (c.kind === "locked"){ if (!c.jam){ c.jam = true; if (!simPlay(simName(E, "jam", "ok"), now + 0.02, SIM_LEVEL*1.15)) crankPlay(c, "crank_jam", now + 0.05, 1, dsl ? 0.85 : 1); } return; }
  if (c.sim === undefined){ c.sim = simPlay(simName(E, "crank", c.fault), now + 0.02, SIM_LEVEL, true); c.pos = -0.02; c.t1 = now; c.rate = 1; }
  if (c.sim) return crankSim(c, rpm, now);
  rpm = clamp(rpm, 55, 430); c.rpm += (rpm - c.rpm)*(c.rpm ? 0.35 : 1);
  const heavy = clamp((250 - c.rpm)/170, 0, 1), r0 = 0.52 + 0.48*c.rpm/225;
  if (!c.m){ const m = c.m = bankLoop(c.motor, A.fxBus); if (m){ m.s.playbackRate.value = 0.35; m.s.playbackRate.setTargetAtTime(r0, now + 0.03, 0.05); m.g.gain.setTargetAtTime((c.motor === "starter_new" ? 0.32 : 0.38)*START_LEVEL, now + 0.03, 0.012); } }
  clearTimeout(c.dog); c.dog = setTimeout(() => crankEnd(c, false), 260);      /* a menu opened over it: nobody is turning it any more */
  const R = c.m && c.m.s.playbackRate, beat = dsl ? "crank_beat_dsl" : E.rotors ? "crank_beat_rot" : "crank_beat";
  let gap = 60/(c.rpm*c.turn);
  while (c.next < now + 0.04 + gap*0.5){
    const at = Math.max(now + 0.002, c.next), j = c.i++ % c.cyl.length, k = c.cyl[j], rev = c.i % Math.max(1, Math.round(c.turn)) === 0;
    /* the motor bogs as the cylinder fills with pressure and runs away once it is over the top */
    if (R){ const dip = clamp(k*(0.07 + 0.36*heavy), 0, 0.42); R.setTargetAtTime(r0*(1 - dip), Math.max(now, at - gap*0.42), gap*0.16); R.setTargetAtTime(r0*(1 + dip*0.45 + (k < 0.4 ? 0.10 : 0)), at + gap*0.06, gap*0.14); }
    const lvl = (0.55 + 0.45*heavy)*(E.rotors ? 1 : 0.85 + 0.25*c.big);
    crankPlay(c, beat, at, lvl*k*(0.92 + Math.random()*0.16), (1.12 - 0.26*c.big)*(0.96 + Math.random()*0.08)*(c.kind === "cold" ? 0.93 : 1));
    c.beats.push(at, k);
    if (k < 0.8 && c.kind !== "blown") crankPlay(c, P.gasket > 0.1 && j >= c.cyl.length - 2 ? "crank_gurgle" : "crank_leak", at - 0.01 > now ? at - 0.01 : at, (1 - k)*1.0, 0.92 + Math.random()*0.16);
    if (P.valves > 0.1) crankPlay(c, "crank_flap", at + gap*0.4, 0.35*P.valves, 2.1 + Math.random()*0.3);
    if (P.bearings > 0.1 && rev) crankPlay(c, "crank_knock", at + gap*0.35, 0.35 + 0.65*P.bearings, 0.9 + Math.random()*0.1);
    if (P.bearings > 0.55 && rev && Math.random() < 0.6) crankPlay(c, "crank_scrape", at + gap*0.1, P.bearings, 0.8 + Math.random()*0.15);
    if (c.kind === "dead" && j === c.bad) crankPlay(c, "crank_clank", at, 0.55, 1.1 + Math.random()*0.15);
    if (c.kind === "belt" && rev) crankPlay(c, "crank_flap", at + gap*0.3, 0.9, 0.9 + Math.random()*0.2);
    if (c.kind === "blown"){ if (Math.random() < 0.6) crankPlay(c, "crank_clank", at + Math.random()*gap*0.4, 0.5 + Math.random()*0.5, 0.8 + Math.random()*0.5); if (rev) crankPlay(c, "crank_scrape", at, 0.9, 0.7 + Math.random()*0.3); }
    if ((c.kind === "weak" || heavy > 0.9) && !dsl && Math.random() < 0.10*heavy) crankPlay(c, "relay_click", at + gap*0.2, 0.4, 0.9);      /* the relay flutters when the voltage sags */
    c.next = at + gap*(k < 0.4 ? 0.74 : 1)*(E.id === "vtwin" ? (j ? 1.125 : 0.875) : E.id === "mv4" ? (j & 1 ? 0.78 : 1.22) : E.id === "dt2" ? (j & 1 ? 1.17 : 0.83) : E.id === "mv6" ? (j & 1 ? 1.25 : 0.75) : 1)*(0.985 + Math.random()*0.03);      /* nothing to push against: it skips ahead */
  }
  while (c.beats.length > 2 && c.beats[2] <= now) c.beats.splice(0, 2);
}
/* the recording follows the speed the game gives the engine */
function crankSim(c, rpm, now){
  clearTimeout(c.dog); c.dog = setTimeout(() => crankEnd(c, false), 260);
  const x = c.sim.x, t = now - c.t0, want = t < 0.45 || !x.rpm ? 1 : clamp(rpm/x.rpm, 0.72, 1.35); c.rate += (want - c.rate)*0.08; setP(c.sim.s.playbackRate, c.rate, 0.06);
  c.pos += (now - c.t1)*c.rate; c.t1 = now; const a = x.loop[0], b = x.loop[1]; if (c.pos > b) c.pos = a + (c.pos - a) % (b - a);
  const B = x.beats; c.beats = []; for (let i=0;i<B.length;i+=2) if (B[i] <= c.pos && (i + 2 >= B.length || B[i+2] > c.pos)){ c.beats = [now - (c.pos - B[i])/c.rate, B[i+1]]; break; }
}
/* it nearly runs: one or two cylinders light and it falls back on the starter */
function crankCough(c, k){
  if (c.sim){ const at = AC.currentTime, q = simPlay(simName(c.E, "cough", c.fault), at, SIM_LEVEL*(0.75 + 0.45*k));      /* the starter keeps turning in this recording, so it takes the place of the other */
    if (q){ const g = c.sim.g.gain; g._to = null; g.cancelScheduledValues(at); g.setTargetAtTime(0, at, 0.012); g.setTargetAtTime(SIM_LEVEL, at + q.len - 0.12, 0.04); c.extra = q; return; } }
  const now = AC.currentTime, f = c.E.diesel ? "crank_fire_dsl" : "crank_fire", gap = 0.075, n = 1 + Math.round(k*2.4);
  for (let i=0;i<n;i++) crankPlay(c, f, now + 0.005 + i*gap*(1 + 0.25*i), (0.5 + 0.5*k)*(1 - 0.16*i), 0.86 + Math.random()*0.2);
  if (k < 0.5 || (c.P.plugs || 0) > 0.4) crankPlay(c, Math.random() < 0.5 ? "cough1" : "cough2", now + 0.03, 0.5 + 0.4*k, 0.8 + Math.random()*0.2);
  if (!c.E.diesel && ((c.P.valves || 0) > 0.35 || k > 0.85)) crankPlay(c, "misfire1", now + n*gap + 0.05, 0.5, 1 + Math.random()*0.2);      /* back through the intake */
  if (c.m){ const r = c.m.s.playbackRate; r.setTargetAtTime(1.5 + 0.3*k, now + 0.01, 0.03); r.setTargetAtTime(1, now + 0.10 + n*gap, 0.05); }
}
/* it fires: cylinders light one after another, evenly on a good engine, in fits on a cold or tired one */
const CATCHES = { ok:[0,0.085,0.145,0.19], hot:[0,0.07,0.12], cold:[0,0.15,0.23,0.40,0.49,0.56], worn:[0,0.12,0.27,0.35,0.52], dead:[0,0.10,0.31,0.41,0.62,0.72], weak:[0,0.17,0.30,0.40], belt:[0,0.09,0.15] };
function crankCatch(c){
  const q = simPlay(simName(c.E, "catch", c.fault), AC.currentTime + 0.004, SIM_LEVEL);
  if (q){ if (c.own){ const t = AC.currentTime; SIMC.catch = { g:q.g, s:q.s, at:t, last:t, k:0 }; } return; }
  const now = AC.currentTime, f = c.E.diesel ? "crank_fire_dsl" : "crank_fire", T = CATCHES[c.kind] || CATCHES.ok, rough = /cold|worn|dead/.test(c.kind);
  T.forEach((t, i) => crankPlay(c, f, now + 0.004 + t, (rough ? 0.60 + Math.random()*0.35 : 0.62 + 0.10*i), 0.92 + 0.05*i + Math.random()*(rough ? 0.12 : 0.04)));
  if (rough && !c.E.diesel) crankPlay(c, "cough1", now + T[2] + 0.05, 0.6, 0.9 + Math.random()*0.2);
}
/* the starter lets go. fired: the engine has taken over */
function crankEnd(c, fired){
  if (c.done) return; c.done = true; clearTimeout(c.dog); const now = AC.currentTime;
  c.q.forEach(e => { if (e.at > now + 0.004) try{ e.s.stop(); }catch(x){} }); c.q = []; c.beats = [];
  if (c.sim){ [c.sim, c.extra].forEach(v => { if (!v) return; v.g.gain.cancelScheduledValues(now); v.g.gain.setTargetAtTime(0, now, fired ? 0.012 : 0.05); if (!fired) v.s.playbackRate.setTargetAtTime(0.45, now, 0.10); try{ v.s.stop(now + 0.35); }catch(e){} });
    if (!fired) crankPlay(c, "starter_off", now + 0.02, 0.9, c.E.diesel ? 0.8 : 1); return; }
  const m = c.m; if (!m) return;
  const r = m.s.playbackRate; r.cancelScheduledValues(now); m.g.gain.cancelScheduledValues(now);
  r.setTargetAtTime(fired ? 1.7 : 0.35, now, fired ? 0.03 : 0.07); bankStop(m, fired ? 0.07 : 0.16);
  crankPlay(c, "starter_off", now + 0.03, fired ? 0.7 : 1, c.E.diesel ? 0.8 : 1);
}

/* the engine in the car, called every frame while driving */
function startStep(amb, now){
  simReady(now);
  if (SIMC.catch && (!S.engineOn || !amb)){ const k = SIMC.catch; SIMC.catch = null; k.g.gain._to = null; k.g.gain.cancelScheduledValues(now); k.g.gain.setTargetAtTime(0, now, 0.07); try{ k.s.stop(now + 0.5); }catch(e){} }      /* it died again */
  const E = eng(), on = S.cranking > 0 && !E.electric && !S.hearRevAt; let c = CRANKS.cur;
  if (c && c.own && c.done) c = CRANKS.cur = null;
  if (!on){ if (c && c.own){ const fired = S.engineOn; crankEnd(c, fired); CRANKS.cur = null; if (fired) crankCatch(c); } return; }
  if (!amb){ if (c && c.own) crankEnd(c, false); return; }
  if (!c || !c.own){ if (c) crankEnd(c, false); c = CRANKS.cur = crankNew(E, S.startKind || startKindOf(), ENGINE_PARTS.state(), starterOf(E, true)); c.own = true; }
  crankTick(c, S.rpm);
}
window.startCough = k => { const c = CRANKS.cur; if (AC && A && c && !c.done) crankCough(c, clamp(k === undefined ? 0.6 : k, 0, 1)); };
window.startBeat = () => { const c = CRANKS.cur; if (!AC || !c || c.done || !c.beats.length || c.beats[0] > AC.currentTime) return 0; return c.beats[1]*Math.exp(-(AC.currentTime - c.beats[0])/0.035); };

/* an engine on a test stand */
window.crankSound = o => {
  initAudio(); const E = ENGINES.find(e => e.id === o.id); if (!AC || !A || !E || E.electric) return () => {};
  const P = o.cond || {}, d = Math.max(P.pistons || 0, P.gasket || 0, P.valves || 0, P.bearings || 0), lock = P.blown && (P.bearings || 0) > (P.pistons || 0);
  const kind = o.kind || (lock ? "locked" : P.blown ? "blown" : (P.pistons || 0) >= 1 ? "dead" : d > 0.35 ? "worn" : o.cold ? "cold" : "ok");
  if (CRANKS.cur) crankEnd(CRANKS.cur, false);
  const c = CRANKS.cur = crankNew(E, kind, P, starterOf(E, false)), secs = o.secs || 1.2, fires = o.fires === undefined ? !P.blown : o.fires, base = { cold:125, worn:215, dead:235, blown:330, weak:95 }[kind] || 230;
  let t0 = 0, id = 0, coughs = 0;
  const stop = () => { clearInterval(id); if (CRANKS.cur === c) CRANKS.cur = null; crankEnd(c, false); };
  const step = () => {
    if (c.done) return stop();
    const t = AC.currentTime - t0; if (t < secs){ crankTick(c, base*(1 - 0.35*Math.exp(-t/0.12))); if (/worn|dead|cold/.test(kind) && secs > 1.5 && coughs < Math.floor(t/0.8)){ coughs++; crankCough(c, 0.4 + Math.random()*0.4); } return; }
    clearInterval(id); if (CRANKS.cur === c) CRANKS.cur = null; crankEnd(c, fires); if (fires) crankCatch(c);
  };
  Promise.all(simNames(E, kind, P).concat(c.motor, "crank_beat").map(loadSample)).then(() => { if (!c.done){ t0 = AC.currentTime; step(); id = setInterval(step, 25); } });
  return stop;
};
