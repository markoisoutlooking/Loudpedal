/* ================================================================
   The engine, alive: the cylinder simulation of 21b, running while you
   drive. 21b draws loops ahead of time; this one works out every squeeze,
   burn and blowdown the moment it happens, so no beat is ever played
   twice, the idle hunts because the cylinders really burn unevenly, and
   gas, lift, limiter and starter act on the engine and not on a volume.
   engineLiveCore() is copied as text into an audio worklet (or is called
   directly for tests), so it may only use what comes in as h.
     make(id, sr, seed) -> { p, crank(o), set(o), cough(k), miss(n), pop(g, bank, ms, deep), run(out, from, to) }
     p: rpm, thr 0..1, map 0..2 (air in the cylinders), cut 0/1, open (muffler, 0 stock .. 1.6 no pipe),
        mode 0 off, 1 starter, 2 running, room 0..1, cold 0..1
   ================================================================ */
function engineLiveCore(h){
  const { TAU, DEF, rngOf, hash } = h, cl = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b-a)*cl(t, 0, 1);
  /* what each engine is made of. cc: liters. spread: how unequal the header pipes are. cam: how much old gas stays in the cylinder at idle (a big cam: some
     beats burn weakly, the next one hard). inl, inHz: intake. tick: valve gear. drag: how hard it is to turn over. catchy: how cleanly it lights.
     flare: revs above idle when it catches, and seconds until they are gone. raw: how much of the shock front is left. chest: overtones of the low beat */
  const X = {
    v8:    { cc:5.7, spread:0.42, uneven:1.5, cam:0.92, inl:1.45, inHz:118, tick:1.7, drag:1.25, catchy:0.45, flare:[900,1.5], raw:1.6, chest:1.9, sag:0.80, side:0.52, cut:108, edge:0.55, choke:1, old:1, hdr:[4.1,4.9], pipe:11.2, back:0.70, body:0.36, steep:1.25, grit:1.5 },
    bbv8:  { cc:7.4, spread:0.55, uneven:1.6, cam:1.10, inl:1.70, inHz:96, tick:2.1, drag:1.50, catchy:0.30, flare:[1100,1.7], raw:1.75, chest:2.2, sag:0.90, side:0.40, cut:92, edge:0.50, choke:1, old:1, hdr:[5.0,6.0], pipe:13.4, back:0.74, body:0.42, steep:1.35, grit:1.9 },
    scv8:  { cc:6.2, spread:0.36, uneven:1.4, cam:0.55, inl:1.10, inHz:140, tick:1.0, drag:1.20, catchy:0.88, flare:[850,1.1], raw:1.65, chest:1.8, sag:0.70, side:0.60, cut:112, edge:0.60, pipe:11.8, back:0.68, body:0.34, steep:1.25, grit:1.6 },
    ttv8:  { cc:4.0, spread:0.26, uneven:1.4, cam:0.20, inl:0.70, inHz:150, tick:0.7, drag:1.05, catchy:0.98, flare:[950,1.0], raw:1.55, chest:1.9, sag:0.60, side:0.66, cut:112, edge:0.55, inj:1, pipe:10.0, back:0.70, body:0.38, steep:1.15, grit:1.7 },
    fpv8:  { cc:4.5, spread:0.16, uneven:1.4, cam:0.25, inl:1.45, inHz:250, tick:0.8, drag:0.95, catchy:0.98, flare:[2000,1.0], raw:1.55, chest:0.9, sag:0.50, side:0.62, cut:150, edge:0.55, back:0.56, steep:1.2, grit:1.6 },
    i4t:   { cc:2.0, spread:0.18, uneven:1.5, cam:0.10, inl:0.80, inHz:190, tick:0.8, drag:0.85, catchy:0.97, flare:[700,0.9], raw:1.85, chest:1.3, sag:0.55, cut:185, edge:0.95, inj:1, back:0.60, body:0.18, steep:1.25, grit:2.1 },
    na4:   { cc:2.0, spread:0.20, uneven:1.5, cam:0.38, inl:1.90, inHz:255, tick:1.3, drag:0.75, catchy:0.95, flare:[1500,0.8], raw:1.65, chest:0.8, sag:0.55, cut:190, edge:0.85, back:0.54, body:0.18, steep:1.2, grit:1.5 },
    i3t:   { cc:1.2, spread:0.24, uneven:1.8, cam:0.12, inl:0.80, inHz:165, tick:0.9, drag:0.65, catchy:0.96, flare:[650,0.8], raw:1.6, chest:1.5, sag:0.62, cut:140, edge:0.70, inj:1, back:0.62, body:0.26, steep:1.0, grit:1.7 },
    sb4:   { cc:1.0, spread:0.12, uneven:1.4, cam:0.22, inl:1.90, inHz:420, tick:1.0, drag:0.45, catchy:1.00, flare:[2600,0.8], raw:1.45, chest:0.5, sag:0.40, cut:240, edge:0.80, back:0.50, body:0.14, steep:1.15, grit:1.3 },
    mv4:   { cc:1.2, spread:0.16, uneven:1.4, cam:0.30, inl:1.85, inHz:380, tick:1.3, drag:0.50, catchy:0.99, flare:[2300,0.8], raw:1.55, chest:0.8, sag:0.45, side:0.80, cut:205, edge:0.80, back:0.54, body:0.18, steep:1.2, grit:1.5 },
    hf4:   { cc:1.44, spread:0.12, uneven:1.4, cam:0.20, inl:1.75, inHz:340, tick:0.9, drag:0.55, catchy:1.00, flare:[1900,0.8], raw:1.45, chest:0.8, sag:0.42, cut:200, edge:0.72, back:0.54, body:0.18, steep:1.15, grit:1.4 },
    sm1:   { cc:0.7, spread:0.0, uneven:1.6, cam:0.50, inl:1.70, inHz:170, tick:1.9, drag:0.80, catchy:0.72, flare:[1300,0.9], raw:1.75, chest:1.6, sag:0.85, cut:120, edge:0.74, back:0.60, body:0.30, steep:1.35, grit:1.8 },
    mt3:   { cc:2.3, spread:0.18, uneven:1.5, cam:0.70, inl:1.70, inHz:150, tick:1.4, drag:1.00, catchy:0.80, flare:[1000,1.0], raw:1.75, chest:1.7, sag:0.70, cut:125, edge:0.72, back:0.62, body:0.32, steep:1.3, grit:1.9 },
    mv6:   { cc:2.44, spread:0.20, uneven:1.5, cam:0.42, inl:1.80, inHz:255, tick:1.1, drag:0.85, catchy:0.94, flare:[1500,0.9], raw:1.60, chest:1.2, sag:0.52, side:0.72, cut:165, edge:0.76, back:0.58, body:0.24, steep:1.25, grit:1.7 },
    dt2:   { cc:2.62, spread:0.06, uneven:1.4, cam:1.25, inl:1.90, inHz:130, tick:2.0, drag:1.00, catchy:0.50, flare:[1500,1.1], raw:2.00, chest:2.3, sag:0.95, cut:100, edge:0.74, back:0.78, body:0.42, steep:1.5, grit:2.0 },
    vtwin: { cc:1.9, spread:0.05, uneven:1.3, cam:0.80, inl:1.50, inHz:105, tick:2.2, drag:1.10, catchy:0.55, flare:[650,1.2], raw:1.8, chest:2.4, sag:1.05, cut:95, edge:0.60, choke:1, old:1, back:0.62, body:0.44, steep:1.4, grit:1.9 },
    i5t:   { cc:2.5, spread:0.26, uneven:1.7, cam:0.22, inl:1.00, inHz:175, tick:1.0, drag:0.90, catchy:0.94, flare:[850,1.0], raw:1.7, chest:1.4, sag:0.55, cut:135, edge:0.75, back:0.62, body:0.28, steep:1.2, grit:2.0 },
    i6:    { cc:3.0, spread:0.13, uneven:1.4, cam:0.20, inl:1.60, inHz:210, tick:1.0, drag:0.95, catchy:0.98, flare:[1300,1.0], raw:1.35, chest:1.0, sag:0.48, cut:150, edge:0.55, back:0.58, body:0.24, steep:1.05, grit:1.3 },
    i6t:   { cc:3.0, spread:0.20, uneven:1.4, cam:0.18, inl:0.85, inHz:160, tick:0.8, drag:1.00, catchy:0.96, flare:[1000,1.0], raw:1.5, chest:1.4, sag:0.50, cut:125, edge:0.60, back:0.64, body:0.32, steep:1.15, grit:2.0 },
    v6:    { cc:3.5, spread:0.30, uneven:1.6, cam:0.16, inl:1.00, inHz:150, tick:0.8, drag:1.00, catchy:0.94, flare:[750,1.0], raw:1.35, chest:1.5, sag:0.52, side:0.60, cut:128, edge:0.65, back:0.62, body:0.32, steep:0.95, grit:1.5 },
    v6t:   { cc:3.5, spread:0.30, uneven:1.6, cam:0.18, inl:0.80, inHz:145, tick:0.7, drag:1.05, catchy:0.97, flare:[900,0.9], raw:1.65, chest:1.6, sag:0.52, side:0.66, cut:120, edge:0.72, inj:1, back:0.64, body:0.30, steep:1.2, grit:2.0 },
    flat4t:{ cc:2.5, spread:0.30, uneven:1.4, cam:0.24, inl:0.85, inHz:155, tick:1.0, drag:0.90, catchy:0.93, flare:[800,1.0], raw:1.7, chest:1.9, sag:0.60, cut:112, edge:0.60, back:0.64, body:0.36, steep:1.2, grit:1.8 },
    flat6: { cc:3.8, spread:0.20, uneven:1.5, cam:0.26, inl:1.70, inHz:225, tick:1.6, drag:0.90, catchy:0.98, flare:[1600,0.9], raw:1.55, chest:0.9, sag:0.48, side:0.62, cut:150, edge:0.70, back:0.56, body:0.22, steep:1.2, grit:1.8 },
    i8:    { cc:5.0, spread:0.22, uneven:1.3, cam:0.30, inl:1.20, inHz:85, tick:2.4, drag:1.45, catchy:0.35, flare:[300,1.6], raw:0.95, chest:2.0, sag:0.72, cut:105, edge:0.40, choke:1, old:1, back:0.66, body:0.40, steep:0.7, grit:1.2 },
    v10:   { cc:5.2, spread:0.17, uneven:1.9, cam:0.24, inl:1.45, inHz:265, tick:0.7, drag:0.95, catchy:1.00, flare:[2300,1.0], raw:1.5, chest:0.8, sag:0.45, side:0.66, cut:165, edge:0.70, back:0.60, body:0.18, steep:1.35, grit:1.9 },
    v12:   { cc:6.5, spread:0.13, uneven:1.7, cam:0.14, inl:1.45, inHz:290, tick:0.6, drag:0.95, catchy:1.00, flare:[2100,1.1], raw:1.4, chest:0.8, sag:0.45, side:0.70, cut:140, edge:0.45, back:0.56, body:0.24, steep:1.1, grit:1.6 },
    w16:   { cc:8.0, spread:0.30, uneven:1.6, cam:0.12, inl:0.75, inHz:120, tick:0.6, drag:1.35, catchy:0.98, flare:[700,1.2], raw:1.6, chest:1.8, sag:0.40, cut:105, edge:0.60, inj:1, back:0.68, body:0.38, steep:1.2, grit:2.8 },
    rotary:{ cc:2.6, spread:0.10, uneven:1.5, cam:0.90, inl:1.00, inHz:235, tick:0.0, drag:0.55, catchy:0.60, flare:[1500,1.3], raw:1.6, chest:0.8, sag:0.30, cut:135, edge:0.65, back:0.66, body:0.30, steep:1.25, grit:2.2 },
    rot4:  { cc:5.2, spread:0.14, uneven:1.5, cam:0.70, inl:1.30, inHz:300, tick:0.0, drag:0.80, catchy:0.55, flare:[2200,1.2], raw:1.75, chest:0.6, sag:0.22, cut:160, edge:0.75, back:0.60, body:0.24, steep:1.4, grit:2.5 },
    dsl:   { cc:3.0, spread:0.22, uneven:1.3, cam:0.00, inl:0.55, inHz:120, tick:1.2, drag:1.60, catchy:0.75, flare:[120,0.8], raw:1.25, chest:1.8, sag:0.86, cut:135, edge:1.05, clat:1.3, body:0.22, refl:2700, grit:3.2, airHz:3800 },
    dslv8: { cc:6.7, spread:0.36, uneven:1.4, cam:0.00, inl:0.50, inHz:90, tick:1.4, drag:2.00, catchy:0.60, flare:[100,1.0], raw:1.35, chest:2.3, sag:0.95, side:0.60, cut:100, edge:0.90, clat:1.7, body:0.30, refl:2300, grit:3.6 }
  }, X0 = { cc:0, spread:0.12, uneven:1.4, cam:0.15, inl:1.0, inHz:0, tick:1, drag:1, catchy:0.9, flare:[600,0.9], raw:1.3, chest:1, sag:0.45, edge:0.6, grit:1.5 };

  function make(id, sr, seed){
    const D = DEF[id], M = Object.assign({}, X0, X[id]), n = D.fire.length, dt = 1/sr, rnd = rngOf((seed || 1) ^ hash(id)), hi = cl((D.redline-5000)/4000, 0, 1), dsl = !!D.knock, rot = /^rot/.test(id);
    const Vd = M.cc ? M.cc*1e-3/n : cl(0.00078*Math.pow(7500/D.redline, 1.3), 0.00026, 0.0011), r = 0.0385 + 9*Vd, CR = dsl ? 16.5 : M.old ? 9.2 : 9.8 + 2.4*hi, A = Vd/(2*r), Vc = Vd/(CR-1), blow = (1500 + 1300*hi)*(rot ? 1.8 : 1), burn = dsl ? 26 : 52, heat = dsl ? 6.5 : 8;
    const I = Vd*Math.max(n, 5)*mix(50, 26, hi), fric = 20 + 3600*Vd*n, visc = 0.10 + 26*Vd*n, exG = 18*Math.pow(0.0062/(Vd*n), 0.75), two = D.bank[1] > 0, nb = two ? 2 : 1, bk = [1, two ? M.side || D.bank[1] + (0.92-D.bank[1])*0.35 : 0];
    /* cylinder size, lever arm, valve opening, and pressure through squeeze and burn, every half degree */
    const V = new Float64Array(1442), G = new Float64Array(1442), F = new Float64Array(1442), PN = new Float64Array(1442), PB = new Float64Array(1442);
    for (let i=0;i<=1441;i++){ const a = i/2, t = a*Math.PI/180, s = Math.sin(t), c = Math.cos(t); V[i] = Vc + A*(r*(1-c) + r*0.14*s*s); G[i] = A*r*s*(1 + 0.28*c)*1e5; const u = Math.sin(Math.PI*cl((a-130)/245, 0, 1)), q = u*u; F[i] = q*(3-2*q)*blow; }
    { let p = 1, b = 0, s0 = 0; for (let i=1080;i<=1440+261;i++){ const j = i % 1440, v = V[j], v0 = V[(i-1) % 1440]; if (i > 1080){ const e = Math.pow(v0/v, 1.32); p *= e; b *= e; }
        if (i >= 1440){ const u = cl((i-1440)/2/burn, 0, 1), s = u*u*(3-2*u); b += (s-s0)*heat*Vd/v; s0 = s; } PN[j] = p; PB[j] = b; if (j === 0){ PN[1440] = p; PB[1440] = b; } } }
    /* the hardest squeeze this engine puts in the starter's way, to measure every other one against */
    let peak = 1; for (let a=0;a<720;a++){ let q = 0; for (let k=0;k<n;k++){ const c = (a + 720-D.fire[k][0]) % 720; if (c >= 540 || c < 130) q += (PN[c*2]-1)*G[c*2]; } peak = Math.max(peak, -q); }
    const cy = D.cyl.map(c => cl(1 + (c-1)*M.uneven, 0.55, 1.4)), cg = D.cyl.map((c, k) => cl(1 + 0.17*M.uneven*Math.sin(k*2.9 + n*1.3 + 0.7), 0.5, 1.6)), dr = new Float64Array(n), off = new Float64Array(n), ang = new Float64Array(n), bank = new Int32Array(n), m = new Float64Array(n), b = new Float64Array(n), pr = new Float64Array(n), v0 = new Float64Array(n), st = new Int32Array(n), hd = new Int32Array(n), hl = new Float64Array(n), last = new Float64Array(n);
    const hdrMs = M.hdr || D.hdr, pipeMs = M.pipe || D.pipe;
    for (let k=0;k<n;k++){ off[k] = 720-D.fire[k][0]; ang[k] = (300 + off[k]) % 720; bank[k] = D.fire[k][1]; m[k] = 1; hl[k] = 1; hd[k] = Math.round((0.0002 + hdrMs[bank[k]]*0.00031*M.spread*(1 + Math.sin(k*2.4+1)*0.6 + Math.sin(k*5.1)*0.4) + (D.lag && bank[k] ? D.lag*0.001 : 0))*sr); if (st[k] = ang[k] >= 540 || ang[k] < 130 ? 0 : ang[k] < 375 ? 1 : 2, st[k] === 1) pr[k] = 1; v0[k] = V[Math.floor(ang[k]*2)]; }
    const bp = (f, q) => { const w = TAU*Math.min(f, sr*0.45)/sr, al = Math.sin(w)/(2*q), a0 = 1+al; return new Float64Array([al/a0, -2*Math.cos(w)/a0, (1-al)/a0, 0, 0, 0, 0]); };
    /* pipes: header echo, tailpipe, shock front; one set for each side */
    const B = [0, 1].slice(0, nb).map(i => ({ cb:new Float32Array(1024), hb:new Float32Array(1024), hd:Math.max(3, Math.round(hdrMs[i]*0.00031*sr)), pb:new Float32Array(4096), pd:Math.min(4000, Math.round(pipeMs*0.00095*(1 + i*0.10)*sr)), s:new Float32Array(1024), j1:bp(520,0.6), j2:bp(1500,0.5), jl:0, q:0, h1:0, l:0, dc:0, prev:0 }));
    const A1 = f => 1 - Math.exp(-TAU*f/sr), aH = A1(4200), aR = A1(M.refl ? M.refl : dsl ? 1500 : 2500 + 1900*hi), aD = A1(25), aJ = A1(900), k75 = 1 - Math.exp(-1.386*44100/sr), z0 = Math.round(70*sr/44100), steep0 = (0.6 + D.steep*1.6)*(M.steep || 1)*sr/44100, back = M.back || 0.66 - 0.10*hi, turb = (0.020 + 0.034*D.noise)*(0.7 + 0.5*M.grit), jet = 0.060*M.grit, body = M.body || 0.40;
    const BP = (c, x) => { const y = c[0]*(x-c[4]) - c[1]*c[5] - c[2]*c[6]; c[4] = c[3]; c[3] = x; c[6] = c[5]; c[5] = y; return y; };
    const rg = (f, q, g) => { const w = TAU*f/sr, R = Math.exp(-w/(2*q)); return new Float64Array([1-R, 2*R*Math.cos(w), -R*R, 0, 0, g]); }, RG = (c, x) => { const y = x*c[0] + c[1]*c[3] + c[2]*c[4]; c[4] = c[3]; c[3] = y; return y*c[5]; };
    const blk = mix(M.old ? 0.86 : 0.92, 1.25, hi), modes = [[205,2.5,0.5],[350,3.5,0.8],[610,5,1.1],[980,7,1.3],[1650,8.5,1.3],[2650,10,1.1],[4100,11,0.8]].map(q => rg(q[0]*blk, q[1], q[2]));
    const nA = [bp(900,0.6), bp(900,0.6)], nB = [bp(2300,0.7), bp(2300,0.7)], ovf = bp(330,0.7), prf = bp(2600,0.6), mdf = bp(950,0.6), inHz = M.inHz || mix(140, 250, hi), in1 = bp(inHz, 2.4), in2 = bp(inHz*2.7, 2.0), in3 = bp(inHz*5.3, 1.4), sc1 = bp(1700,3), sc2 = bp(3100,5), kn1 = rg(1480, 14, 1), kn2 = rg(2350, 16, 0.8), kn3 = rg(3300, 14, 0.5), kA = bp(880*(n > 6 ? 0.8 : 1), 0.55), kB = bp(2100, 0.6);
    const a95 = A1(M.cut || 118), a5 = A1(520), a190 = A1(190), aMu0 = 0; let far = 0, h5 = 0, h1 = 0, h2 = 0, lo = 0, mu = [0, 0], mu2 = [0, 0];
    /* the room it stands in, and one steady loudness from the crank to the roar */
    const taps = [[0.0061,0.5],[0.0113,-0.42],[0.0187,0.36],[0.0263,0.3],[0.0371,-0.24],[0.0532,0.2],[0.0717,-0.16],[0.0943,0.12]].map(t => [Math.round(t[0]*sr), t[1]]), rb = new Float32Array(8192), la = Math.round(0.004*sr), lb = new Float32Array(512), aRoom = A1(2600), aFar = A1(M.airHz || (dsl ? 3300 : mix(4300, 6000, hi))); let rl = 0, env = 0, gs = 0;
    const p = { rpm:0, thr:0, map:0.3, cut:0, open:1, mode:0, room:0.35, cold:0 };
    let loud = 1, pushy = 0, w = 0, fl = 0, Tm = 0, map = 1, thr = 0, gp = 0, ev = 0, hit = 0, kn = 0, i = 0, arm = 0, spin = 0, S = null, catching = 0, t = 0, lit = 0, on = 0, miss = 0, cough = 0, inj = 0, wrun = 0, mode0 = 0; let boom = 0, bph = 0, pe = 0, pc = 0, pT = 0.004, pf1 = null, pf2 = null, ke = 0; const bT = [0.0028, 0.0028], gT = [0.035, 0.035], bang = [0, 0], gas = [0, 0], teeth = Math.round(mix(M.old ? 118 : 150, 128, hi));
    const api = { p, M, D,
      crank(o){ S = o || {}; t = 0; arm = 0; hit += 5; for (let k=0;k<n;k++) hl[k] = S.health ? S.health[k % S.health.length] : 1; },
      /* what is wrong with it: hl = how well each cylinder still seals and burns, slap = a loose piston or bearing */
      set(o){ S = Object.assign(S || {}, o); for (let k=0;k<n;k++) hl[k] = o.health ? o.health[k % o.health.length] : 1; },
      miss(k){ miss = Math.max(miss, k); },
      cough(k){ cough = Math.max(1, Math.round(k*3)); if (k > 0.5 && !dsl) api.pop(0.12 + 0.22*k, 0); },
      pop(g, b, ms, deep){ b = b && two ? 1 : 0; ms = ms || 4.5; deep = deep === undefined ? 0.4 : deep; bang[b] = Math.max(bang[b], g); gas[b] = Math.max(gas[b], g*(0.5 + 0.7*deep)); bT[b] = ms*0.00062; gT[b] = 0.010 + 0.0045*ms*(0.4 + deep); boom = Math.max(boom, g*deep); pe = Math.max(pe, g); pc = Math.max(pc, g); pT = ms*0.00085; const f = 1500*Math.pow(0.26, deep)*(0.8 + 0.4*rnd()); pf1 = bp(f, 0.8); pf2 = bp(f*2.7, 0.7); },
      rpm:() => w*60/TAU, run };
    function run(out, from, to){
      const crank = p.mode === 1, live = p.mode === 2; if (p.mode !== mode0){ if (live && mode0 === 1){ catching = 1; t = 0; lit = 0; hit += 2.2; } else if (live && !mode0){ w = p.rpm*TAU/60; } mode0 = p.mode; }
      const Dd = D.idle, open = p.open, muA = A1(cl(900 + 2600*open*open + 4200*p.thr*open, 500, 16000)), muW = cl(1.25-open, 0, 0.92), stp = steep0*M.raw*(0.55 + 0.5*open), crk = 14*M.raw*(0.6 + 0.45*open), wet = p.room, jo = 0.35 + 0.85*open, fr0 = fric*M.drag*(1 + 1.0*p.cold);
      for (let s=from;s<to;s++){
        i++; t += dt; thr += (p.thr-thr)*dt/0.012; const rpm = w*60/TAU, wn = rnd()*2-1; let T = 0, sum = 0, x0 = 0, x1 = 0, inn = 0;
        map += ((crank ? 1 : p.map)-map)*dt/(p.map > map ? 0.016 : 0.045);
        const idleF = live ? cl(1.55 - rpm/(Dd*1.6), 0, 1)*(1-thr) : 0, u = rpm/D.redline, dA = w*dt*180/Math.PI;
        for (let k=0;k<n;k++){
          let a = ang[k] + dA; if (a < 0) a += 720; if (a >= 720){ a -= 720;                               /* over the top */
            if (b[k] > 0.02 || dsl && live){ const e = b[k]*m[k]; hit += (0.5 + 0.8*rnd())*e*(dsl ? 0 : 0.35 + 0.9*u); if (dsl) kn += (e + 0.34*m[k])*(M.clat || 1)*(0.55 + 0.9*rnd())*(1.35 - 0.5*thr); }
            if (S && S.slap && k === 2 % n) hit += S.slap*(1 + rnd()*0.5)*Math.min(2, rpm/300); }
          ang[k] = a; const j = a*2, q = j | 0, f = j-q;
          if (a >= 540 || a < 130){
            if (st[k]){                                                                 /* the intake valve shuts: what is in there decides the burn */
              st[k] = 0; const cv = D.cv*(1 + 1.6*idleF + (live && thr < 0.1 && rpm > Dd*1.6 ? 1.2 : 0)); let v = cy[k]*(1 + (rnd()-0.5)*2*cv);
              if (M.cam && idleF > 0){ const R = M.cam*idleF; v *= cl(1 + R*(0.62 - 1.35*last[k]) + (rnd()-0.5)*0.35*R, 0.10, 1.45); }
              let fire = live && !(p.cut > 0 && rnd() < p.cut*0.94) ? 1 : 0;
              if (catching){ const c = cl(t/(0.10 + 0.55*(1-M.catchy)*(1 + p.cold)), 0, 1); if (rnd() > M.catchy*0.55 + 0.45*c + (lit > 2 ? 0.25 : 0)) fire = 0; else { lit++; v *= 1.15; } }
              if (p.cold && live && rnd() < p.cold*0.10*(1-M.catchy)*(rpm < Dd*2 ? 1 : 0.2)) fire = 0;
              /* shut throttle, high revs: too little in the cylinder to burn evenly */
              if (live && !catching && thr < 0.08 && rpm > Dd*1.9 && rnd() < (dsl ? 0.9 : 0.34)) fire = 0;
              if (live && miss > 0 && rnd() < 0.8){ fire = 0; miss--; }
              if (crank && cough > 0){ fire = 1; cough--; pushy = 1.2; }
              m[k] = map*(dsl ? (1.05 + 0.1*map) : 1)*hl[k]*(crank ? 0.95 : 0.80 + 0.34*Math.sin(Math.PI*cl(u*0.95 + 0.08, 0, 1)));
              b[k] = fire && hl[k] > 0.12 ? v*(0.4 + 0.6*hl[k])*(dsl ? cl(0.13 + (live ? 0.95*thr : 0.6) + (catching ? 0.4 : 0), 0, 1.05) : 1) : 0; last[k] = b[k]; dr[k] = cl(dr[k]*0.93 + (rnd()-0.5)*0.10*M.uneven, -0.3, 0.3);   /* each cylinder has its good and its weak moments */
            }
            const P = m[k]*(PN[q] + (PN[q+1]-PN[q])*f + b[k]*(PB[q] + (PB[q+1]-PB[q])*f)); T += (P-1)*(G[q] + (G[q+1]-G[q])*f); sum += P;
          } else if (a < 375){
            const v = V[q] + (V[q+1]-V[q])*f; if (st[k] !== 1){ st[k] = 1; pr[k] = m[k]*(PN[260] + b[k]*PB[260]); } else pr[k] *= 1 - 1.3*(v-v0[k])/v;
            const d = (pr[k]-1)*Math.min(1, F[q]*dt); pr[k] -= d; v0[k] = v; T += (pr[k]-1)*G[q]; const y = B[bank[k]]; y.cb[(i + hd[k]) & 1023] += d*v*sr*(cg[k] + dr[k]);
          } else {
            if (st[k] !== 2){ st[k] = 2; ev += (0.25 + 0.5*rnd())*M.tick*cl(rpm/900, 0.12, 1.6); if (M.inj && live) inj = 1; }
            inn += Math.max(0, G[q])*1e-5*w*map;
          }
        }
        /* the crank: the starter pushes against every squeeze; a running engine follows the game's revs, but every burn still kicks it */
        let Ts = 0;
        if (crank){ wrun += (p.rpm*TAU/60-wrun)*dt/0.06; const q = cl(T/peak, -1, 1), g0 = cl((t-0.03)/0.05, 0, 1); Ts = g0*cl(0.45 - q*0.55, 0.08, 1); if (cough > 0 || lit) fl += 0; w += (wrun*g0*cl(1 + q*M.sag*(1 + 0.25*p.cold), 0.16, 2.0)*(1 + pushy) - w)*dt/0.018; pushy *= 1 - dt/0.10; }
        else if (catching || !live){
          if (catching){ const goal = p.rpm; if (rpm < goal) T += (goal-rpm)/Dd*fric*1.6; const up = Dd*0.62*cl(t/(0.12 + 0.65*(1-M.catchy)), 0.25, 1); if (rpm < up) { w += (up-rpm)*dt*2.5; w = Math.max(w, up*0.42*TAU/60); } if (rpm > goal*0.93 || t > 0.75){ catching = 0; wrun = w; fl = 0; } }
          const f = fr0 + w*visc*(live || crank ? 1 : 2.2); if (w > 0) T -= f; else if (T > 0) T = Math.max(0, T-fric); w = Math.max(w + T/I*dt, 0); if (!live && !crank && w < 3) w = 0;
        } else {
          const goal = p.rpm*TAU/60; wrun += (goal-wrun)*dt/0.022; Tm += (T-Tm)*dt/0.09; fl += (T-Tm)/(I*2.2*Math.max(40, w))*dt - fl*dt/0.10; fl = cl(fl, -0.10, 0.10); w = wrun*(1 + fl);
        }
        spin = crank ? Math.max(w, 0) : spin*(1 - dt/0.11);
        let g = 0; if (crank || spin > 0.5){ arm += spin/TAU*teeth*dt; const q = arm*TAU; g = (Math.sin(q) + 0.7*Math.sin(2*q+0.6) + 0.45*Math.sin(3*q+1.9) + 0.3*Math.sin(5*q) + 0.35*Math.sin(q*0.5+0.3))*(0.12 + 0.88*Math.pow(Ts, 1.5))*(1 + 0.28*Math.sin(q/teeth*8.2) + 0.3*(rnd()-0.5))*cl(spin*60/TAU/110, 0, 1)*0.6; g = Math.tanh(g*1.6)*(M.old ? 0.85 : 0.6); }
        /* fuel that lights in the pipe */
        for (let q=0;q<nb;q++) if (gas[q] > 0.002){ const v = (bang[q]*(1 + 0.9*(rnd()*2-1))*6 + gas[q]*(rnd()*2-1)*2.2)/exG; bang[q] *= 1 - dt/bT[q]; gas[q] *= 1 - dt/gT[q]; B[q].cb[(i+4) & 1023] += v; }
        /* down the pipes */
        let ex = 0; for (let q=0;q<nb;q++){ const y = B[q], c = i & 1023; let x = y.cb[c]; y.cb[c] = 0; y.q += (x-y.q)*k75; x = y.q*exG; y.h1 += (y.hb[(i-y.hd) & 1023]-y.h1)*aH; x -= 0.68*y.h1; y.hb[c] = x;
          let ax = Math.abs(x); ax /= 1 + ax*0.16; const nz = (rnd()*2-1)*Math.sqrt(ax)*turb*(1 + ax*0.5)*(0.6 + 0.5*open); x += BP(nA[q], nz)*1.6 + BP(nB[q], nz)*0.9;
          y.l += (y.pb[(i-y.pd) & 4095]-y.l)*aR; let z = x - back*y.l; y.pb[i & 4095] = z; mu[q] += (z-mu[q])*muA; mu2[q] += (mu[q]-mu2[q])*muA; z += (mu2[q]-z)*muW;
          y.s[c] = z; const dl = cl(z0 - stp*z/(1 + Math.abs(z)*0.11), 1, 900), d0 = dl | 0, s0 = y.s[(i-d0) & 1023], zz = s0 + (y.s[(i-d0-1) & 1023]-s0)*(dl-d0); y.dc += (zz-y.dc)*aD; 
          /* gas rushing out of the tip: hoarse, and it swells with every single beat */
          let az = Math.abs(zz-y.dc); az = az/(1 + az*0.10); y.jl += (az-y.jl)*aJ; const jn = (rnd()*2-1)*y.jl*jet*jo; ex += ((zz-y.prev)*crk*sr/44100 + (zz-y.dc)*body + BP(y.j1, jn)*2.6 + BP(y.j2, jn)*1.9)*bk[q]; y.prev = zz; }
        const exc = ev*3 + g*0.35 + hit*(1 + 0.5*wn) + (sum-gp)*(dsl ? 7 : 4.5)*cl(1.6-u, 0.5, 1.6); gp = sum; ev *= 0.55; hit = hit > 0.01 ? hit*0.72 : 0; let me = 0; for (let q=0;q<7;q++) me += RG(modes[q], exc);
        let ck = 0; if (dsl){ const e = kn*(1 + wn*0.5); kn *= 0.80; if (kn < 1e-4) kn = 0; ke += e*0.5; ke *= 1 - dt/0.0016; ck = BP(kA, wn*ke)*30 + BP(kB, wn*ke)*24 + (RG(kn1, e)*0.7 + RG(kn2, e) + RG(kn3, e))*26; }
        const ns = inn*30*(0.25 + 1.1*thr*thr + (M.choke && live ? 0.10 : 0))*(wn*0.45 + 0.55)*M.inl, air = BP(in1, ns)*1.6 + BP(in2, ns)*1.25 + BP(in3, ns)*0.9;
        if (boom > 0.003){ bph += dt*TAU*(62 + 90*boom); boom *= 1 - dt/0.055; } let v = Math.sin(bph)*boom*7 + ex*(two ? 0.75 : 0.95)*1.7 + me*1.3 + g*0.42 + ck + air; if (inj){ v += wn*0.02; inj *= 0.9; if (inj < 0.01) inj = 0; }
        /* what a phone can play: no wasted bass, and the low beat as overtones */
        h1 += (v-h1)*a95; let o = v-h1; h2 += (o-h2)*a95; o -= h2; lo += (v-lo)*a190; const lq = lo*gs*2.2, alo = Math.abs(lq); o += BP(ovf, alo*1.3 + lq*alo)*0.8*M.chest/(gs*2.2 + 0.02) + BP(prf, o)*2.2 + BP(mdf, o)*1.5;
        h5 += (o-h5)*a5; o += (o-h5)*M.edge; loud += ((crank ? 2.4 : catching ? 2.0 : 1)-loud)*dt/0.05; o *= loud; const c = i & 8191; let rm = 0; for (let q=0;q<8;q++) rm += rb[(i-taps[q][0]) & 8191]*taps[q][1]; rm *= wet; rb[c] = o + rm*0.55; rl += (rm-rl)*aRoom; o += rl; far += (o-far)*aFar; o = far*0.94 + o*0.06;   /* a few meters of air */
        const dv = dsl ? 0.62 : 0.52, pk = Math.abs(o)*dv; env = pk > env ? pk : env + (pk-env)*dt/0.11; const gt = dv/Math.pow(1 + env*env/0.09, 0.445); gs += (gt-gs)*(gt < gs ? 0.02 : 0.004); const o1 = lb[(i-la) & 511]; lb[i & 511] = o; 
        /* a pop leaves the tip on its own: a crack, then what burns on behind it */
        let pv = 0; if (pe > 0.004){ const nn = rnd()*2-1; pv = (BP(pf1, nn*(pe + 0.35*pc))*3.1 + BP(pf2, nn*pe)*2.0)*0.92*(0.55 + 0.45*open); pe *= 1 - dt/pT; pc *= 1 - dt/(pT*4.5); if (boom > 0.003) pv += Math.sin(bph)*boom*0.42; }
        out[s] = 0.93*Math.tanh((o1*gs*2.3*(1 - 0.35*Math.min(1, pe)) + pv)/0.93);
      }
      if (!(w === w)) w = 0;
    }
    return api;
  }
  return { make, X };
}
