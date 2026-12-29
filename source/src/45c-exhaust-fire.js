/* ================================================================
   Pops, backfires and flames. One exhaust, one set of rules.
   A pop is fuel that did not burn in the engine and lights up in the
   pipe. It takes three things, and all three are kept track of here:
     fuel   left over when you lift after pulling hard, on a downshift with a
            blip, on the limiter, or fed on purpose by a crackle map or anti-lag
     heat   the pipe has to be hot. Pulling hard heats it, cruising cools it,
            and a cold engine keeps it cold
     a way out   a stock catalytic converter burns nearly everything that comes
            by. A high-flow one lets some through. No converter: all of it
   Leftover fuel gathers in a pocket. When the pocket has had enough it
   goes, as hard as it is big, and the next one needs a new amount. So one
   lift gives a single crack, the next a short run, the next nothing.
   A flame is only ever a pop that was big enough to come out of the tip.
     EXF.st.hold              0..1, how long and how high the engine has been held up: bigger, longer flames
     EXF.step(dt, throttle)  every physics step      EXF.amount()  0..1.3, what this car lets out
     EXF.pop(g, why)         one pop, heard, felt and maybe seen, all in the same moment
     EXF.tongue(...)         fire at the pipe of another car. Your own car's fire and fumes are one cloud: 61r
     EXF.muff(id)             how the muffler on the car breathes and burns (MUFF)      EXF.state()  the state of the car: how big fire can get
     EXF.log                 the last pops: { t, g, rpm, why, flame }
   ================================================================ */
const EXF = window.EXF = (function(){
  /* how much gets past the exhaust. Factory and quiet pipes have the stock converter, sport and titanium a high-flow one, the open ones none */
  const PASS = { stock:0.03, sport:0.05, cat:0.52, titanium:0.62, straight:1.00, open:1.10 };
  /* own: how much comes on an open pipe without a tune (carburetors and big overlap leave fuel, modern injection cuts it when you lift).
     map: with a crackle map. ms: how short the crack is. deep: 0 dry .. 1 a boom. run: how long it can go on. fire: share of the big pops that shows a flame */
  const ENG = {
    v8:    { own:0.55, map:0.85, ms:7.5, deep:0.85, run:0.55, fire:0.17, lick:1.45, big:0.30 },
    bbv8:  { own:0.65, map:0.95, ms:8.5, deep:1.00, run:0.60, fire:0.19, lick:1.60, big:0.36 },
    scv8:  { own:0.35, map:0.95, ms:6.5, deep:0.80, run:0.75, fire:0.20, lick:1.40, big:0.28 },
    ttv8:  { own:0.20, map:1.00, ms:6.0, deep:0.75, run:0.95, fire:0.22, lick:1.20, big:0.24 },
    fpv8:  { own:0.26, map:0.90, ms:3.4, deep:0.25, run:0.80, fire:0.22, lick:0.95, big:0.12 },
    i4t:   { own:0.13, map:1.00, ms:4.0, deep:0.35, run:1.20, fire:0.23, lick:0.90, big:0.12 },
    i3t:   { own:0.10, map:0.75, ms:4.4, deep:0.35, run:0.90, fire:0.18, lick:0.75, big:0.08 },
    i5t:   { own:0.24, map:1.15, ms:4.6, deep:0.50, run:1.20, fire:0.27, lick:1.10, big:0.20 },
    i6t:   { own:0.20, map:1.05, ms:4.4, deep:0.45, run:1.10, fire:0.25, lick:1.05, big:0.18 },
    v6t:   { own:0.18, map:1.00, ms:4.6, deep:0.50, run:1.05, fire:0.22, lick:1.00, big:0.16 },
    flat4t:{ own:0.24, map:1.10, ms:5.2, deep:0.60, run:1.00, fire:0.26, lick:1.10, big:0.20 },
    na4:   { own:0.18, map:0.65, ms:3.2, deep:0.10, run:0.80, fire:0.15, lick:0.75, big:0.05 },
    mv4:   { own:0.32, map:0.85, ms:3.0, deep:0.15, run:0.90, fire:0.19, lick:0.75, big:0.07 },
    hf4:   { own:0.26, map:0.75, ms:3.0, deep:0.12, run:0.85, fire:0.17, lick:0.75, big:0.06 },
    sm1:   { own:0.42, map:0.85, ms:4.6, deep:0.45, run:0.60, fire:0.18, lick:0.85, big:0.14 },
    mt3:   { own:0.48, map:0.90, ms:5.4, deep:0.60, run:0.65, fire:0.20, lick:1.10, big:0.20 },
    mv6:   { own:0.36, map:0.90, ms:3.8, deep:0.30, run:0.85, fire:0.20, lick:0.95, big:0.12 },
    dt2:   { own:0.72, map:1.05, ms:6.4, deep:0.85, run:0.55, fire:0.26, lick:1.55, big:0.40 },
    sb4:   { own:0.28, map:0.75, ms:2.6, deep:0.05, run:0.90, fire:0.17, lick:0.65, big:0.04 },
    i6:    { own:0.18, map:0.65, ms:4.2, deep:0.35, run:0.70, fire:0.16, lick:0.85, big:0.10 },
    v6:    { own:0.14, map:0.65, ms:5.0, deep:0.45, run:0.70, fire:0.16, lick:0.85, big:0.10 },
    flat6: { own:0.30, map:0.85, ms:3.6, deep:0.25, run:0.75, fire:0.20, lick:0.90, big:0.12 },
    v10:   { own:0.24, map:0.90, ms:2.8, deep:0.12, run:0.65, fire:0.23, lick:0.95, big:0.12 },
    v12:   { own:0.18, map:0.75, ms:2.8, deep:0.10, run:0.60, fire:0.20, lick:0.95, big:0.10 },
    w16:   { own:0.18, map:0.95, ms:5.6, deep:0.65, run:0.90, fire:0.24, lick:1.25, big:0.20 },
    vtwin: { own:0.60, map:0.85, ms:7.0, deep:0.90, run:0.45, fire:0.17, lick:1.10, big:0.26 },
    i8:    { own:0.28, map:0.45, ms:8.0, deep:0.90, run:0.30, fire:0.10, lick:1.00, big:0.14 },
    rotary:{ own:0.95, map:1.35, ms:2.4, deep:0.20, run:1.30, fire:0.52, lick:1.25, big:0.22 },
    rot4:  { own:1.05, map:1.45, ms:2.2, deep:0.15, run:1.45, fire:0.56, lick:1.35, big:0.24 }
  };
  /* these leave the factory with a sport mode that lets a little through: a few small ticks when you lift, never a flame */
  /* every muffler breathes in its own way, and new ones have to as well. One row for each id of EXHAUST.LIST (52b). An id that has no row
     gets one worked out from its own numbers (rowFor), so no two are ever the same.
     fumes: fv how fast they leave, fs how thick a puff is, fl how long they hang, fd how dense, beat 0 a steady stream .. 1 lumps, tint
     pops:  puff how much smoke, ms how long the crack is, deep darker or drier
     fire:  size, ln long, fat, v fast, a how far it spreads, tear 0 whole .. 1 in shreds, soot, lean how blue, mix more of [lick, spear, ball, spit, knots] */
  const MUFF = {
    factory:  { fv:.80, fs:1.05, fl:1.10, fd:.75, beat:0,   tint:[186,190,198], puff:.45, ms:1.35, deep:.10, size:.50, ln:.70, fat:.9, v:.8,  a:1,   tear:0,   soot:.8,  lean:0,   mix:[2,0,1,0,0] },
    quiet:    { fv:.50, fs:1.30, fl:1.35, fd:.50, beat:0,   tint:[206,210,216], puff:.30, ms:1.60, deep:.20, size:.40, ln:.60, fat:1,  v:.6,  a:1.2, tear:0,   soot:.6,  lean:0,   mix:[2,0,1,0,0] },
    sport:    { fv:1.05,fs:.90,  fl:.90,  fd:.90, beat:.15, tint:[172,178,188], puff:.80, ms:1.10, deep:.06, size:.80, ln:.78, fat:.95,v:.95, a:1,   tear:.15, soot:.75, lean:.3,  mix:[1.5,0,0,4,0] },
    titan:    { fv:1.45,fs:.66,  fl:.70,  fd:.65, beat:0,   tint:[170,186,210], puff:.70, ms:.72,  deep:-.2, size:.92, ln:1.35,fat:.66,v:1.3,  a:.5,  tear:.05, soot:.35, lean:2.2, mix:[.5,5,-2,0,1] },
    straight: { fv:1.65,fs:1.00, fl:1.00, fd:1.10,beat:.55, tint:[150,152,158], puff:1.15,ms:1.00, deep:0,   size:1.10,ln:1.25,fat:1,  v:1.15, a:.9,  tear:.35, soot:1,   lean:.2,  mix:[4,0,0,0,2.5] },
    none:     { fv:1.10,fs:1.55, fl:1.25, fd:1.40,beat:.90, tint:[116,114,116], puff:1.60,ms:1.25, deep:.15, size:1.25,ln:.80, fat:1.5,v:.85, a:1.9, tear:.60, soot:1.7, lean:0,   mix:[1,-3,5,1.5,0] }
  }, BYTYPE = { stock:"quiet", sport:"factory", cat:"sport", titanium:"titan", straight:"straight", open:"none" }, made = {};
  function rowFor(q){
    let h = 7; for (const ch of q.id) h = (h*31 + ch.charCodeAt(0)) >>> 0; const n = i => ((h >>> i*5) & 31)/31, o = clamp(((q.db || 96) - 82)/37, 0, 1), light = clamp(-(q.kg || 0)/26, 0, 1), v = (a, b, i) => (a + (b - a)*o)*(.82 + .36*n(i));
    return { fv:v(.5, 1.7, 0), fs:v(1.2, 1.1, 1)*(1 - .3*light), fl:v(1.3, .95, 2), fd:v(.5, 1.2, 3), beat:clamp(o*1.3*n(4), 0, .9), tint:[200 - 80*o, 204 - 80*o, 212 - 78*o + 20*light], puff:v(.3, 1.4, 5), ms:v(1.5, .95, 0), deep:.25*(n(1) - .5), size:v(.4, 1.2, 2), ln:v(.7, 1.15, 3), fat:v(1, 1.05, 4), v:v(.7, 1.1, 5), a:.6 + n(0), tear:.5*o*n(3), soot:.5 + n(2), lean:light*1.6*n(1), mix:[3*n(0), 4*n(2)*light, 3*n(3), 3*n(4), 2.5*n(5)*o] };
  }
  /* the muffler on your car now. id: another one, by its id in the exhaust list */
  const muff = id => { const q = id === undefined ? S.pipeFit : window.EXHAUST && EXHAUST.fit(id); if (!q) return MUFF[id === undefined ? BYTYPE[type()] : id] || MUFF.factory; return MUFF[q.id] || made[q.id] || (made[q.id] = rowFor(q)); };
  const FACTORY = /^(rally|perfwagon|gt|supercar|vanta|hyperion|track|trackhyper|hatch_cup|muscle_mk2|jdm_neo|jdm_attack)/;
  const LOW = 3000, log = [], st = { was:0, W:0, over:null, pocket:0, need:0.3, lag:0, hold:0, at:-9, ext:0, boost:0, soot:0 }, R = Math.random;
  const type = () => S.exhaustType in PASS ? S.exhaustType : "sport", pass = () => PASS[type()], open = () => pass() >= 0.5;
  const row = () => { const E = eng(); return E.electric || E.diesel || S.backfireMode === "off" ? null : ENG[E.id] || null; };
  const map = () => clamp([0, 0.30, 0.85, 1][clamp(S.crackleMap | 0, 0, 3)] + (S.e85 ? 0.12 : 0) + ((S.tuneMix || 100) > 106 ? 0.15 : 0), 0, 1.1);
  const lagOn = () => !!(SND.antilag && S.driveMode === "track" && eng().turbo && eng().id !== "scv8");
  const sporty = () => { const b = BODIES[S.bodyIdx] || {}; return FACTORY.test(b.style || "") || FACTORY.test(b.like || ""); };
  /* what this engine, tune and pipe let out */
  function amount(){ const q = row(); if (!q) return 0; const t = map(), a = pass()*(q.own + Math.max(0, q.map - q.own)*Math.min(1, t)); return !open() && onBike() ? a*0.3 : !open() && sporty() ? Math.max(a, 0.15) : a; }      /* a bike's own big silencer lets next to nothing out */
  function heat(){ const h = Math.max(clamp(((S.exhaustHeat || 0) - 0.52)/0.50, 0, 1), clamp(st.hold*1.15 - 0.1, 0, 1)), c = clamp((S.temp - 45)/38, 0, 1); return Math.pow(h, 1.2)*(0.10 + 0.90*c); }
  const gearF = () => { const g = Math.abs(effGear()); return g === 0 ? 0.80 + 0.30*st.hold : clamp(1.16 - 0.055*(g - 1), 0.85, 1.16); };
  const fresh = () => { st.need = 0.16 + 0.95*Math.pow(R(), 1.7); };

  /* the state of the car, right now. s: 0..1 how much there is to burn and how hot it all is. It sets how big the fire gets.
     A cold, tired or nearly empty car manages a flicker; a hot, tuned one held at the red line throws the big ones.
     wild: a sick engine misses strokes, so its fire is all sizes and sooty. smoke: what comes out with it when something is wrong */
  function state(why){
    const E = eng(), P = window.ENGINE_PARTS ? ENGINE_PARTS.state() : {}, sh = clamp((S.rpm/E.redline - 0.42)/0.55, 0, 1), b = E.turbo ? clamp((S.boost || 0)/E.turbo.maxBoost, 0, 1) : 0, foul = S.plugFoul || 0, rings = P.pistons || 0, valves = P.valves || 0, hurt = clamp(S.hurt || 0, 0, 1), cool = S.coolantLow ? 1 : P.gasket || 0;
    let s = 0.28*heat() + 0.17*sh + 0.25*st.hold + 0.16*Math.min(1, map()) + 0.14*Math.max(b, st.W || 0) + (why === "antilag" ? 0.12 : 0);
    s *= (1 - 0.38*rings)*(1 - 0.25*valves)*(1 - 0.35*cool)*(1 - 0.20*hurt)*(S.fuel !== undefined && S.fuel < 6 ? 0.65 : 1)*(S.temp < 60 ? 0.6 : 1);
    return { s:clamp(s, 0, 1), wild:clamp(0.9*foul + 0.6*valves + 0.4*hurt + ((S.missUntil || 0) > (S.time || 0) ? 0.5 : 0), 0, 1), rich:clamp(foul + 0.4*st.hold, 0, 1), smoke:cool > 0.4 ? [232, 236, 242] : rings > 0.4 || (S.oilLevel ?? 1) < 0.35 ? [112, 134, 196] : foul > 0.5 ? [40, 38, 40] : null };
  }
  function pop(g, why, force){ if (mute) return;
    const q = row(), E = eng(), now = S.time || 0; if (!q && !force) return 0; if (now - st.at < 0.03 + 0.03*R() && now >= st.at) return 0; st.at = now; const p = q || ENG.v8, sh = clamp(S.rpm/E.redline, 0.1, 1.1);
    g = clamp(g, 0.05, 1.5); if (!open() && !force) g = Math.min(g, 0.34);
    /* big ones, and only through an open pipe, reach the tip still burning */
    const lag = why === "antilag", hard = why !== "limiter" || p.fire > 0.4 || st.hold > 0.5;
    const fl = force ? 1 : open() && hard && g > 0.50 && sh > 0.42 && R() < (lag ? Math.max(0.5, p.fire*1.6) : Math.max(0.20, p.fire)*(0.88 + 0.24*clamp((g - 0.5)/0.7, 0, 1))) ? 1 : 0;
    /* the sound goes into the engine's own pipe; without the live engine a recorded crack stands in */
    const M = muff(), Z = state(why), deep = clamp(p.deep + M.deep, 0, 1), ms = p.ms*M.ms*(0.75 + 0.55*R())*(g > 1 ? 1.35 : 1);
    if (typeof liveOn === "function" && liveOn() && LIVE.mode === 2) liveSend({ pop:clamp(0.25 + 1.65*g, 0.2, 2.6)*SND.crackle, bank:R() < 0.5 ? 1 : 0, ms, deep });
    else if (AC && A) popRaw(g > 0.9 && p.deep > 0.5 ? "pop3" : R() < 0.15 + p.deep*0.6 ? ["pop1","pop2","pop3"][Math.floor(R()*3)] : R() < 0.5 ? "crk1" : "crk2", clamp(0.14 + 0.62*g, 0.1, 1)*SND.crackle*camNow()[0], (0.82 + R()*0.36)*(1.12 - 0.30*p.deep), (R() - 0.5)*0.2);
    haptic("pop", clamp(g*(0.4 + 0.6*p.deep), 0.1, 1)); if (g > 0.85) S.shake = Math.max(S.shake || 0, 0.10 + 0.12*p.deep);
    if (fl){
      const luck = Math.exp((R() + R() + R() - 1.5)*(0.55 + 0.75*Z.wild)), k = clamp((0.13 + 1.62*Math.pow(Z.s, 1.55))*(0.62 + 0.42*g)*p.lick*M.size*luck*(why === "blown" ? 1.6 : 1), 0.10, 2.6), dur = 0.17 + 0.12*Math.min(1, k*2) + 0.07*k + 0.05*R();
      const f = S.flameShot = look(E.id, type(), why, k, dur, M, Z); f.at = now; f.dur *= f.keep; S.flameUntil = now + f.dur;
      if (S.mode === "dyno" && typeof DYR !== "undefined") DYR.pops.push({ t:performance.now()/1000, g:clamp(k*0.8, 0.3, 1.1) });
    }
    PLUME.pop(g, fl ? S.flameShot : null, why, { puff:M.puff, fv:M.fv, fs:M.fs, c:Z.smoke || M.tint }); log.push({ t:now, g, rpm:S.rpm, why, flame:fl }); if (log.length > 400) log.shift(); return g;
  }
  let popRaw = (n, g, r, p) => playSampleOneShot(n, g, r, p);

  function step(dt, thr){
    const E = eng(), q = row(), rpm = S.rpm, sh = rpm/E.redline, was = st.was; st.was = thr;
    soot(dt, thr, E); if (!q || !S.engineOn || S.cranking > 0){ st.W = 0; st.hold = 0; st.over = null; st.pocket = 0; return; }
    /* holding it up high, in neutral, on the launch limiter or in gear: every second makes the pipe hotter and the fuel in it more. Let go after a long hold and the big ones come */
    const high = thr > 0.3 ? clamp((sh - 0.55)/0.35, 0, 1)*clamp(thr*1.3, 0, 1) : 0; st.hold += (high - st.hold)*(1 - Math.exp(-dt/(high > st.hold ? 2.6 : 1.7)));
    /* fuel on the walls and in the pipe: what the last second of pulling left behind */
    const goal = thr > 0.5 ? thr*clamp((sh - 0.28)/0.42, 0, 1) : 0; st.W += (goal - st.W)*(1 - Math.exp(-dt/(goal > st.W ? 0.45 : thr < 0.12 ? 2.4 : 0.7)));
    const M = amount(), H = heat(), lag = lagOn(), J = gearF(); if (M < 0.012 && !lag){ st.over = null; return; }
    /* you lift */
    if (was > 0.5 && thr <= 0.5) st.fall = 0.25; if (st.fall > 0) st.fall -= dt;
    if (thr < 0.12 && st.fall > 0 && rpm > LOW && sh > 0.42){
      st.fall = 0; const e = M*H*J*clamp(st.W*1.25, 0, 1)*(0.50 + 0.60*sh)*(1 + 0.35*st.hold), r = R(), none = clamp(0.62 - 1.25*e, 0.07, 0.97), one = none + (1 - none)*(0.42 - 0.26*Math.min(1, e))*(1.5 - 0.5*q.run);
      st.pocket = 0; fresh(); st.over = r < none ? null : { e, from:rpm, wait:0.05 + R()*0.16, left:r < one ? 9 : 0.25 + R()*(0.35 + 1.15*Math.min(1.1, e))*q.run, n:r < one ? 1 : 99 };
    }
    const O = st.over;
    if (O){ if (thr > 0.2 || rpm < LOW || O.left <= 0 || O.n <= 0) st.over = null;
      else if ((O.wait -= dt) <= 0){ const f = Math.pow(clamp((rpm - LOW + 150)/Math.max(400, O.from - LOW), 0, 1), 0.8); O.left -= dt; st.pocket += dt*8.5*(0.35 + 0.75*Math.min(1.2, O.e))*(0.25 + 1.5*R())*(0.25 + 0.75*f)*(O.n === 1 ? 1.6 : 1);
        if (st.pocket > st.need){ const bang = R() < q.big*Math.min(1, O.e*1.3) ? 1.5 + 1.5*q.deep : 1; O.n--; pop((0.20 + 0.95*O.e)*(0.42 + 0.75*Math.min(1, st.need))*(0.72 + 0.56*R())*(0.45 + 0.55*f)*bang, "lift"); st.pocket = 0; fresh(); if (bang > 1) O.wait = 0.10 + 0.25*R(); } } }
    /* the cut of the rev limiter: a whole charge goes out unburnt */
    if (S.fuelCut && thr > 0.4 && S.limiterType !== "soft" && rpm > LOW && M > 0.2){ st.ext += dt*(S.limiterType === "twostep" ? 15 : 9)*M*(0.25 + 0.75*H)*(0.2 + 1.6*R()); if (st.ext > st.need){ st.ext = 0; fresh(); pop((0.30 + 0.55*M*H)*(0.7 + 0.6*R()), "limiter"); } }
    /* anti-lag burns fuel in the manifold to keep the turbo spinning. That is what the bangs are */
    if (lag && thr < 0.25 && rpm > Math.max(LOW, E.redline*0.45) && H > 0.18){ const a = clamp(pass()*1.15, 0.10, 1.15); st.lag += dt*6.5*a*(0.25 + 1.5*R())*(0.4 + 0.6*H); if (st.lag > 0.35 + st.need){ st.lag = 0; fresh(); pop((0.45 + 0.75*a*H)*(0.65 + 0.7*R()), "antilag"); } }
  }
  /* revved while it stands, on a screen of its own (up close, the check): the same rules, fed with the revs of HEAR (45b).
     q keeps the heat of the pipe. What this borrows of the car's state it puts back */
  let clock = -1, mute = false;      /* standing still nothing slips past a stock pipe or a cold engine */
  function stand(q, dt, rpm, temp, ran){
    if (S.time === clock) S.time += dt; clock = S.time; const E = eng(), sh = clamp(rpm/E.redline, 0, 1), thr = HEAR.thr ? 1 : 0, want = .25 + .35*sh + (thr ? .30 + .55*sh : .12*sh); if (q.heat === undefined) q.heat = Math.max(.30, S.exhaustHeat || 0); q.heat += (want - q.heat)*(1 - Math.exp(-dt/(want > q.heat ? 3.2 : 11)));
    const k = {}, own = { rpm, engineOn:ran, cranking:ran ? 0 : 1, temp, exhaustHeat:q.heat, throttle:thr, fuelCut:!!HEAR.hold && HEAR.hold.cut > (performance.now() - S.hearRevAt)/1000, shake:S.shake }; for (const n in own){ k[n] = S[n]; S[n] = own[n]; }
    try{ mute = amount() < 0.1 || temp < 50; step(dt, ran ? thr : 0); } finally { mute = false; for (const n in k) S[n] = k[n]; }
  }
  /* a downshift with a blip, an upshift with your foot in it, launch control: called by the gearbox and the launch code */
  function event(why){
    const q = row(); if (!q || !S.engineOn || S.rpm < LOW) return; const E = eng(), sh = S.rpm/E.redline, M = amount(), H = heat();
    if (why === "down"){ if (sh < 0.52 || M < 0.02) return; const e = M*H*(0.45 + 0.55*sh)*gearF(); if (R() < clamp(e*1.35, 0, 0.92)){ st.over = { e:e*0.9, from:S.rpm, wait:0.02 + R()*0.07, left:0.12 + R()*0.35*q.run, n:R() < 0.6 ? 1 : 2 + Math.floor(R()*2) }; st.pocket = 0.3; fresh(); if (S.throttle > 0.2) { pop((0.25 + 0.8*e)*(0.7 + 0.6*R()), "down"); st.over = null; } } }
    else if (why === "up"){ const two = onBike(); if (S.throttle < 0.8 || sh < 0.62 || M < (two ? 0.1 : 0.45)) return;      /* a bike cuts the spark for the shift, not the fuel: a crack on an open pipe, map or not */ if (R() < (two ? 1.15*Math.min(1, M*1.2)*H*Math.max(0.5, map()) : 0.42*M*H*map())) pop((0.30 + 0.45*M*H)*(0.7 + 0.5*R()), "up"); }
    else if (why === "launch"){ if (M > 0.2 && R() < 0.75) pop((0.30 + 0.5*M*Math.max(0.35, H))*(0.65 + 0.7*R()), "limiter"); }
  }
  /* the pop button cuts the spark for a moment. It does what a real car would do, or says why nothing happens */
  function button(){
    const E = eng(); if (E.electric) return say("Electric motors don't backfire."); if (E.diesel) return say("A diesel burns all its fuel. It smokes, it never pops.");
    if (S.backfireMode === "off") return say("Backfires are off in Settings."); if (!open()) return say(onBike() ? "The stock silencer swallows every pop. A slip-on, a titanium system or an open pipe lets them out." : "The stock exhaust swallows every pop. A sport, titanium or straight pipe lets them out.");
    if (S.rpm < LOW) return say("Nothing to light below 3,000 rpm. Bring the revs up."); if (heat() < 0.12) return say(S.temp < 60 ? "The engine is still cold. Warm it up first." : "The exhaust is too cool. Drive it hard first.");
    if (S.time - (S.backfireAt || -9) < 0.5) return; S.backfireAt = S.time; const e = amount()*heat(); if (e < 0.10) return say("The engine computer cuts the fuel when you lift. A sport map with a crackle tune makes it pop.");
    pop((0.35 + 0.7*e)*(0.8 + 0.4*R()), "button"); if (R() < 0.5*e){ st.over = { e, from:S.rpm, wait:0.06 + R()*0.1, left:0.2 + 0.4*R(), n:2 }; }
  }
  /* diesel: no pops, ever. Foot down before the turbo has caught up means more fuel than air, and that is black smoke */
  function soot(dt, thr, E){
    if (!E.diesel || !S.engineOn){ S.soot = 0; return; }
    const b = E.turbo ? clamp((S.boost || 0)/E.turbo.maxBoost, 0, 1) : 0.6, want = clamp((thr - 0.55)/0.45, 0, 1)*(0.30 + 1.10*(1 - b))*clamp((S.load || 0)*1.4, 0.45, 1)*(1 + 0.22*(S.crackleMap | 0)); S.soot = (S.soot || 0) + (clamp(want, 0, 1.4) - (S.soot || 0))*(1 - Math.exp(-dt/(want > (S.soot || 0) ? 0.14 : 0.55)));
  }
  /* no two flames alike. Five shapes, and what comes out depends on the engine, on the pipe, and on what lit it:
     lick  long, torn, waving (turbo engines)      spear  thin, fast and straight (V10, V12, high-revving engines)
     ball  fat, rolling, sooty (old V8, V-twin)    spit   short sharp bursts one behind the other (rotary)
     knots a hard jet with bright knots in it (anti-lag, big turbos) */
  const KINDS = ["lick", "spear", "ball", "spit", "knots"], MIX = {
    v8:[2,0,7,0.5,0], bbv8:[1.5,0,8,0.5,0], scv8:[3,0.5,5,0.5,1], ttv8:[4,0.5,3,0.5,2], fpv8:[2,6,0.5,1,0.5], vtwin:[1.5,0,7,1.5,0], i8:[2,0,7,0,0],
    i4t:[5,1,0.7,1.6,2], i3t:[5,1,0.6,1.6,1], i5t:[4,1,1.2,1.6,3], i6t:[4.5,2,1,1,2.5], v6t:[4.5,1,1.6,1,2], flat4t:[4,0.5,2.6,1.6,2], w16:[3,1,3,0.5,3],
    na4:[2,5,0.4,2,0], sb4:[1,6,0.3,2.6,0], mv4:[1.5,5.5,0.5,2.2,0], hf4:[1.5,6,0.4,1.8,0], mt3:[2.5,1.5,4,1.2,0], sm1:[2.5,1.5,4.5,1.4,0], mv6:[2.5,4.5,0.8,1.8,0.2], dt2:[2,2,6.5,1.4,0.4], i6:[3,4,0.8,0.8,0], v6:[3.5,2,1.6,0.8,0], flat6:[2,5.5,0.8,1,0.4], v10:[1.2,7,0.3,1.6,0.6], v12:[1.5,6.5,0.5,0.8,0.6], rotary:[2,1,0.8,6.5,1.4], rot4:[1.6,1.6,0.8,6,1.6] };
  const from = (a, u) => { let s = 0; for (const v of a) s += v; u *= s; for (let i = 0; i < a.length; i++) if ((u -= a[i]) < 0) return i; return 0; };
  function look(id, pipe, why, k, dur, M, Z){
    M = M || muff(BYTYPE[pipe] === "factory" ? "" : BYTYPE[pipe]); Z = Z || { wild:0, rich:0 };
    const m = (MIX[id] || MIX.i4t).slice(), old = /^(v8|bbv8|vtwin|i8|scv8)$/.test(id), rot = /^rot/.test(id), high = /^(v10|v12|fpv8|flat6|sb4|mv4|hf4|mv6|na4)$/.test(id), lean = (S.e85 ? 2.5 : 0) + M.lean;
    if (why === "down"){ m[2] += 2.5; m[3] += 1.5; m[1] *= 0.5; } else if (why === "antilag"){ m[4] += 6; m[3] += 2; m[0] *= 0.6; } else if (why === "lift") m[0] += 1;
    M.mix.forEach((v, i) => { m[i] = Math.max(0.1, m[i] + v); }); if (Z.wild > 0.3){ m[2] += 3*Z.wild; m[3] += 2*Z.wild; }
    let kind = from(m, R()); if (kind === st.last && R() < 0.55) kind = from(m, R()); st.last = kind;
    let pal = ["orange","gold","soot","blue","violet"][from([4, 2.5 + (rot ? 2 : 0), (old ? 4 : 0.3)*M.soot + (M.soot > 1.2 ? 2 : 0) + 6*Z.rich*Z.rich, 0.25 + lean*0.8 + (high ? 1.1 : 0), 0.6 + lean*0.6 + (high || rot ? 1 : 0)], R())]; if (kind === 2 && pal === "blue") pal = "orange";
    return { k, dur, keep:[1, 0.75, 1.25, 0.95, 1.05][kind]*(0.85 + 0.35*R()), kind:KINDS[kind], pal, ln:M.ln*(0.68 + 0.72*Math.pow(R(), 1.3)), fat:M.fat*(0.78 + 0.55*R()), v:M.v, a:M.a, tear:clamp(M.tear + 0.5*Z.wild, 0, 0.85), dirt:M.soot*(1 + 0.8*Z.rich), smoke:Z.smoke || null, curl:R()*1.7 - 0.35, one:R(), blue:0.3 + 0.55*R(), seed:Math.floor(R()*1e6) };
  }
  /* fire from a car that is not yours: a small cloud of its own (61r) */
  const others = new Map();
  function tongue(c, x, y, ux, uy, L, U, o){
    const id = Math.round(L/3) + "|" + (o && o.i || 0), T = performance.now()/1000; let q = others.get(id); if (!q){ if (others.size > 8) others.clear(); others.set(id, q = { s:PLUME.stage(), at:0, was:T, pipe:["cat","titanium","straight","open","straight"][Math.floor(R()*5)] }); }
    const dt = clamp(T - q.was, 0, 0.05); q.was = T; if (T - q.at > 0.30 + 0.25*R()){ q.at = T; q.s.pop(0.6 + 0.4*R(), look(["v8","i4t","v10","i5t"][Math.floor(R()*4)], q.pipe, "lift", 0.2 + 1.0*R()*R(), 0.3)); }
    q.s.frame(c, { ex:[[x, y, ux, uy]] }, L, dt, { spd:0, ppm:0, dark:o && o.night ? 1 : 0 });
  }
  /* 0..1, how bright the fire is right now, for the light on the bumper and the road */
  const glow = () => Math.max(PLUME.glow(), (S.flameUntil || 0) > (S.time || 0) ? 0.12 : 0);
  return { step, stand, event, pop, button, amount, heat, open, map, tongue, glow, log, st, ENG, PASS, MUFF, muff, state, look, KINDS, raw:f => { popRaw = f; } };
})();
/* the old doors lead here now */
backfirePop = function(scale){ const down = S.lastShiftDir < 0 && S.time - (EXF.downAt || -9) > 0.05; if (scale === 0.9 && down && S.mode !== "meet"){ EXF.downAt = S.time; EXF.event("down"); } };
backfire = function(){ EXF.button(); };
spawnFlames = function(n, big){ if (n === 10 && big) EXF.pop(1.3, "blown", true); else if (EXF.open() && EXF.heat() > 0.2 && EXF.amount() > 0.3) EXF.pop(0.45 + 0.05*(n || 4), "misfire"); };
popsOf = function(E){ return EXF.ENG[E.id] && (S.backfireMode || "realistic") !== "off" && EXF.amount() > 0.1 ? BACKFIRE[E.id] || null : null; };
