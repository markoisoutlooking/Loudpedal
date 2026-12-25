/* ================================================================
   Engine simulation: the sound comes from gas pressure, not from
   stacked effects. Every cylinder squeezes, burns and blows down at its
   real crank angle; what leaves the exhaust valve runs through a header
   pipe and a tailpipe of real length, and loud pulses travel faster than
   quiet ones until they arrive as a crack. SI units inside.
   engineSimCore() is copied into the worker as text, so it may only use
   what is passed in as h. It uses the engine table (DEF) of 21.
   - loop(id, rpm, on, sr)     a running engine at one speed, for 21
   - start(name, sr)           "sim_<engine>_<what>_<fault>":
       crank   the starter turning the whole engine over. The starter's
               torque fights every compression, so the speed sags by itself
       catch   from the first cylinder that lights to an idle
       cough   one or two cylinders light and it falls back
       jam     a seized engine stopping dead
     x = { loop:[from, to] in seconds, beats:[seconds...], rpm }
   - bang(name, sr)            backfires pop1-3, crk1-2
   ================================================================ */
function engineSimCore(h){
  const { TAU, DEF, rngOf, hash, finish } = h, P0 = 1e5, cl = (x, a, b) => x < a ? a : x > b ? b : x, mixv = (a, b, t) => a + (b-a)*cl(t, 0, 1);
  /* ---- filters, one sample at a time ---- */
  const lpf = (f, sr) => { const a = 1-Math.exp(-TAU*f/sr); let y = 0; return x => y += a*(x-y); };
  const bpf = (f, q, sr) => { const w = TAU*Math.min(f, sr*0.45)/sr, al = Math.sin(w)/(2*q), a0 = 1+al, b = al/a0, a1 = -2*Math.cos(w)/a0, a2 = (1-al)/a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    return x => { const y = b*(x-x2) - a1*y1 - a2*y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };
  const ringf = (f, q, sr) => { const w = TAU*f/sr, r = Math.exp(-w/(2*q)), a1 = 2*r*Math.cos(w), a2 = -r*r, g = 1-r; let y1 = 0, y2 = 0; return x => { const y = x*g + a1*y1 + a2*y2; y2 = y1; y1 = y; return y; }; };

  /* ---- one engine in numbers, worked out from its row in DEF ---- */
  const made = {};
  function spec(id){
    if (made[id]) return made[id];
    const D = DEF[id], n = D.fire.length, hi = cl((D.redline - 5000)/4000, 0, 1), dsl = !!D.knock, Vd = cl(0.00078*Math.pow(7500/D.redline, 1.3), 0.00026, 0.0011), r = 0.0385 + 9*Vd, CR = dsl ? 16.5 : 9.8 + 2.4*hi;
    return made[id] = { id, D, n, dsl, Vd, r, A:Vd/(2*r), CR, Vc:Vd/(CR-1), two:D.bank[1] > 0, bk:[1, D.bank[1] || 0],
      I:Vd*Math.max(n, 5)*mixv(50, 26, hi), hdr:D.hdr.map(v => v*0.00031), pipe:D.pipe*0.00095, refl:dsl ? 1500 : 2500 + 1900*hi, back:0.66 - 0.10*hi, blow:(1500 + 1300*hi)*(id.startsWith("rot") ? 1.7 : 1),
      burn:dsl ? 26 : 52, heat:dsl ? 6.5 : 8, knock:dsl ? 5 : 1, steep:0.6 + D.steep*1.6, turb:0.020 + 0.034*D.noise, exG:18*Math.pow(0.0062/(Vd*n), 0.75), body:0.40, crack:14,
      fric:20 + 3600*Vd*n, visc:0.10 + 26*Vd*n, idleAir:0.05, block:mixv(0.92, 1.25, hi), teeth:Math.round(mixv(150, 128, hi)), inHz:mixv(140, 250, hi) };
  }
  /* cylinder size and its change with crank angle, tabulated every half degree */
  function geo(E){
    if (E.V) return E; const V = E.V = new Float64Array(1441), G = E.G = new Float64Array(1441), F = E.F = new Float64Array(1441), l = 0.28;
    for (let i=0;i<=1440;i++){ const a = i/2, t = a*Math.PI/180, s = Math.sin(t), c = Math.cos(t); V[i] = E.Vc + E.A*(E.r*(1-c) + E.r*l*s*s/2); G[i] = E.A*E.r*s*(1 + l*c); const u = Math.sin(Math.PI*cl((a-130)/245, 0, 1)), q = u*u; F[i] = q*(3 - 2*q); }
    return E;
  }
  /* ---- from the valves to your ear: header, tailpipe, shock, the ringing block, a phone's small speaker ---- */
  function ear(E, sr, rnd, o){
    const nb = E.two ? 2 : 1, B = [], z0 = Math.round(70*sr/44100);
    for (let b=0;b<nb;b++) B.push({ hb:new Float32Array(1024), hd:Math.max(3, Math.round(E.hdr[b]*sr)), hl:lpf(4200, sr), q:0, D:Math.round(E.pipe*(1 + b*0.10)*sr), buf:new Float32Array(Math.round(E.pipe*1.15*sr)+8), p:0, l:lpf(E.refl, sr), dc:lpf(25, sr), prev:0, st:new Float32Array(1024), n1:bpf(900, 0.6, sr), n2:bpf(2300, 0.7, sr) });
    const M = [[205,2.5,0.5],[350,3.5,0.8],[610,5,1.1],[980,7,1.3],[1650,8.5,1.3],[2650,10,1.1],[4100,11,0.8]].map(m => ({ f:ringf(m[0]*E.block, m[1], sr), g:m[2] }));
    const h1 = lpf(95, sr), h2 = lpf(95, sr), lo = lpf(190, sr), ov = bpf(330, 0.7, sr), pr = bpf(2600, 0.6, sr), md = bpf(950, 0.6, sr), k75 = 1-Math.exp(-1.386*44100/sr), turb = E.turb*(o && o.turb || 1); let i = 0;
    return (x0, x1, exc, add) => {
      let ex = 0; i++;
      for (let b=0;b<nb;b++){ const q = B[b]; q.q += ((b ? x1 : x0) - q.q)*k75; let x = q.q*E.exG; x -= 0.68*q.hl(q.hb[(i - q.hd) & 1023]); q.hb[i & 1023] = x;
        const nz = (rnd()*2-1)*Math.sqrt(Math.abs(x))*turb*(1 + Math.abs(x)*0.5); x += q.n1(nz)*1.6 + q.n2(nz)*0.9;
        const len = q.buf.length; let rd = q.p - q.D; if (rd < 0) rd += len; const y = x - E.back*q.l(q.buf[rd]); q.buf[q.p] = y; q.p = q.p+1 === len ? 0 : q.p+1;
        q.st[i & 1023] = y; const dl = cl(z0 - E.steep*y*sr/44100, 1, 900), d0 = Math.floor(dl), s0 = q.st[(i-d0) & 1023], z = s0 + (q.st[(i-d0-1) & 1023] - s0)*(dl-d0);
        ex += ((z - q.prev)*E.crack*sr/44100 + (z - q.dc(z))*E.body)*E.bk[b]; q.prev = z; }
      let me = 0; for (const m of M) me += m.f(exc)*m.g;
      const v = ex*(nb === 2 ? 0.75 : 0.95)*1.7 + me*1.3 + add; let w = v - h1(v); w -= h2(w); const s = lo(v);
      return w + ov(Math.abs(s)*1.3 + s*Math.abs(s))*0.8 + pr(w)*2.2 + md(w)*1.5;
    };
  }

  /* ---- a running engine at a fixed speed. One cylinder is worked out once and then
          fired in order, so this is no slower than drawing pulses ---- */
  function* loop(id, rpm, on, sr){
    const E = geo(spec(id)), D = E.D, u = Math.min(1, rpm/D.redline), rnd = rngOf(hash(id + rpm)), cycles = Math.max(8, Math.ceil((rpm < 1500 ? 2.0 : rpm < 3000 ? 1.5 : 1.15)*rpm/120));
    const L = Math.round(cycles*120/rpm*sr), spc = L/cycles, dt = 1/sr, idleF = Math.max(0, 1 - Math.max(0, rpm - D.idle*1.15)/(D.idle*1.6));
    const map = E.dsl ? 1.1 : on ? 1 : 0.24 + 0.16*idleF, W = Math.ceil(spc*(415/720)) + 2;
    const gas = lit => {                               /* what one cylinder pushes out, from the squeeze to the closing valve */
      const f = new Float64Array(W+2); let p = map*P0, b = 0, V0 = E.V[1080]; const n0 = Math.floor(spc*0.25), n = Math.ceil(spc*(180+375)/720);
      for (let i=0;i<n;i++){ const a = 540 + i/spc*720, d = a >= 720 ? a-720 : a, j = d*2, k = Math.floor(j), V = E.V[k] + (E.V[k+1]-E.V[k])*(j-k); p *= 1 - 1.32*(V-V0)/V; V0 = V;
        if (a >= 720 && d < 130 && lit){ const t = cl(d/E.burn, 0, 1), s = t*t*(3-2*t); p += (s-b)*E.heat*map*(E.dsl && !on ? 0.22 : 1)*P0*E.Vd/V; b = s; }
        if (a >= 720 && d >= 130){ const q = (p-P0)*Math.min(1, E.F[k]*E.blow*dt); p -= q; const m = i - n0 - Math.floor(spc*130/720); if (m >= 0 && m < W) f[m+1] = q*V/P0*sr; } }
      return f; };
    const F = gas(true), N = gas(false); yield;
    const x = [new Float32Array(L), E.two ? new Float32Array(L) : null], ex = new Float32Array(L); let walk = 0;
    for (let c=0;c<cycles;c++){
      walk = walk*0.55 + (rnd()-0.5)*1.1; const lope = 1 + D.lope*idleF*(Math.sin(TAU*c*Math.max(2, Math.round(cycles/4.2))/cycles)*0.9 + walk);
      for (let k=0;k<D.fire.length;k++){
        const f = D.fire[k], cv = D.cv*(on ? 1 : 1.7)*(1 + idleF); let a = D.cyl[k]*lope*(1 + (rnd()-0.5)*2*cv); const miss = rnd(), jr = rnd();
        if (D.brap && idleF > 0 && (k + c) % 2) a *= 1 - D.brap*idleF*(0.45 + 0.55*miss);
        const dead = !on && !E.dsl && u > 0.3 && miss > 0.72 ? 0.15 : 1, mix = a*dead, t0 = (c + (f[0]+130)/720 + Math.sin(k*2.4)*0.0022)*spc + (D.lag && f[1] ? D.lag*0.001*sr : 0) + (jr-0.5)*spc*0.0045*(1+idleF), e = x[f[1]], i0 = Math.ceil(t0), fr = i0-t0;
        for (let i=0, j=((i0 % L)+L)%L;i<W;i++){ const p = F[i]+(F[i+1]-F[i])*fr, q = N[i]+(N[i+1]-N[i])*fr; e[j] += q + (p-q)*mix; if (++j === L) j = 0; }
        const hit = (at, g) => { const j = (((Math.round((c + at/720)*spc)) % L)+L)%L; ex[j] += g; };
        hit(f[0]+12, (on || E.dsl ? 1 : 0.35)*mix*E.knock*(0.8 + rnd()*0.9)*(0.5 + 0.8*u)*3.5); hit(f[0]+375, D.mech*(E.dsl ? 14 : 9)*(0.6 + 0.8*rnd())*(0.3 + 1.3*u)); hit(f[0]+590, D.mech*6*(0.6 + 0.8*rnd())*(0.3 + 1.3*u));
      }
      if (c % 8 === 7) yield;
    }
    const nr = new Float32Array(L), R = rngOf(hash(id) + 5); for (let i=0;i<L;i++) nr[i] = R();
    let nk = 0; const step = ear(E, sr, () => nr[(nk++) % L], null), out = new Float32Array(L), pre = Math.min(L, Math.round(0.35*sr)), two = E.two;
    /* the noise repeats with the loop too, so its end runs into its start */
    for (let i=-pre;i<L;i++){ const j = i < 0 ? i+L : i; nk = j*(two ? 2 : 1); const y = step(x[0][j], two ? x[1][j] : 0, ex[j], 0); if (i >= 0) out[i] = y; if ((i & 2047) === 2047) yield; }
    yield* finish(out, sr, 0.10, 0.62);
    return { data:out, rpm:cycles*120*sr/L };
  }

  /* ---- an engine whose speed is not given but follows from the forces on its crank ---- */
  function* run(E, S, sr){
    geo(E); const D = E.D, n = E.n, rnd = rngOf(S.seed), N = Math.round(S.dur*sr), out = new Float32Array(N), info = { beats:[], rpm:new Float32Array(Math.ceil(N/256)+1), th:null, fired:0 }, dt = 1/sr;
    const C = D.fire.map((f, i) => ({ off:720-f[0], b:f[1], p:P0, h:S.health ? S.health[i % S.health.length] : 1, v:D.cyl[i], a:0, lit:false, burn:0, q:1, open:false, V:0 })), step = ear(E, sr, rnd, null);
    let th = S.from === undefined ? 300 : S.from, w = (S.w0 || 0)*TAU/60, map = 1, gov = E.idleAir, ev = 0, hit = 0, gp = 0, spin = Math.max(0, w), arm = 0, jam = false, scr = 0, tk = -1; const sc1 = bpf(1700, 3, sr), sc2 = bpf(3100, 5, sr), in1 = bpf(E.inHz, 2.2, sr), in2 = bpf(E.inHz*2.7, 2, sr), wf = S.free*TAU/60, bang = [0, 0], gas = [0, 0], th0 = info.th = new Float32Array(Math.ceil(N/256)+1); let sol = S.on < 0 ? 1 : 0, sol2 = false;
    for (const c of C){ c.a = (th + c.off) % 720; c.V = E.V[Math.floor(c.a*2)]; }
    for (let i=0;i<N;i++){
      const t = i*dt, rpm = w*60/TAU, st = t >= S.on && !sol2 && (t < S.off || S.hold && rpm < 420 && t < S.hold), thr = S.throttle || 0;
      if (rpm > 400) gov = cl(gov + (D.idle-rpm)/D.idle*0.35*dt, E.idleAir*0.75, E.idleAir*1.9);
      map += (cl((gov*(1 + cl((D.idle-rpm)/D.idle, -0.4, 0.6)*0.9) + thr)*3200/Math.max(150, rpm), 0.20, 1) - map)*dt/0.045;
      let T = 0, Ts = 0; if (st && w < wf*1.02){ Ts = S.stall*cl((t-S.on-0.03)/0.05, 0, 1)*Math.max(0, 1-w/wf); T = Ts; }
      if (!sol && t >= S.on){ sol = 1; hit += 5; } if (sol === 1 && !st){ sol = 2; sol2 = true; hit += 2.2; }
      spin = st ? Math.max(w, 0) : spin*(1 - dt/0.11); let sum = 0, inn = 0, x0 = 0, x1 = 0;
      for (let k=0;k<n;k++){ const c = C[k]; let a = th + c.off; a -= 720*Math.floor(a/720); const j = a*2, q = Math.floor(j), fr = j-q, V = E.V[q] + (E.V[q+1]-E.V[q])*fr, G = E.G[q] + (E.G[q+1]-E.G[q])*fr, wrap = a < c.a-300; c.a = a; const dV = (V-c.V)/V; c.V = V;
        if (a >= 540 || a < 130){
          c.p *= 1 - 1.33*dV; c.p -= (c.p-P0)*((1-c.h)*260 + 3)*dt;
          if (wrap){ info.beats.push(t, c.h); c.lit = !!S.ign && t > S.ign && c.h > 0.35 && rnd() > S.miss(t); c.q = (E.dsl ? cl(0.10 + (D.idle*1.3-rpm)/D.idle*0.55, 0.03, 0.55) : map)*c.v*(0.94 + 0.12*rnd()); c.burn = 0; if (c.lit && !info.fired) info.fired = t; if (S.slap && k === 2 % n) hit += S.slap*(1 + rnd()*0.5)*Math.min(2, rpm/300); }
          if (c.lit && c.burn < 1 && a < 360){ const u = cl(a/E.burn, 0, 1), s = u*u*(3-2*u), dp = (s-c.burn)*E.heat*c.q*P0*E.Vd/V*c.h; c.burn = s; c.p += dp; ev += dp*E.knock*1e-7*(0.7 + 0.6*rnd()); }
          T += (c.p-P0)*G; sum += c.p-P0;
        } else if (a < 375){ c.p *= 1 - 1.3*dV; const d = (c.p-P0)*Math.min(1, E.F[q]*E.blow*dt); c.p -= d; if (c.b) x1 += d*V/P0*sr; else x0 += d*V/P0*sr; T += (c.p-P0)*G; c.open = true; }
        else { if (c.open){ c.open = false; ev += 0.4*(0.6 + 0.8*rnd())*cl(rpm/700, 0.12, 2.2); } c.p += (map*P0-c.p)*Math.min(1, 900*dt); T += (c.p-P0)*G; inn += Math.max(0, G*w)*map; }
      }
      if (S.hold && rpm > 380 && rpm < D.idle) T += (D.idle-rpm)/D.idle*E.fric*2.2; if (S.hold && sol2 && rpm < D.idle*0.75) w += (D.idle*0.75-rpm)/D.idle*700*dt;      /* the idle valve: it never dies once it runs */
      const f = E.fric*(S.cold || 1) + w*E.visc; if (w > 0) T -= f; else if (T > 0) T = Math.max(0, T-E.fric);
      if (S.jam && t > S.jam && !jam){ jam = true; hit += 200; } if (jam){ w *= 1 - dt/0.004; T = 0; }
      w = Math.max(w + T/E.I*dt, -2); if (w < 0) w *= 0.99; th += w*dt*180/Math.PI; if (!(i & 255)){ info.rpm[i >> 8] = w*60/TAU; th0[i >> 8] = th; }
      /* the starter's teeth: their pitch is the crank speed, so every squeeze bends it */
      let g = 0; if (st || spin > 0.5){ if (!jam) arm += spin/TAU*E.teeth*dt; const p = arm*TAU; g = (Math.sin(p) + 0.7*Math.sin(2*p+0.6) + 0.45*Math.sin(3*p+1.9) + 0.3*Math.sin(5*p) + 0.22*Math.sin(p*0.51) + 0.35*Math.sin(p*0.5+0.3))*(0.12 + 0.88*Math.pow(Ts/S.stall, 1.5))*(1 + 0.28*Math.sin(p/E.teeth*8.2) + 0.3*(rnd()-0.5))*cl(spin*60/TAU/110, 0, 1)*(S.whine || 0.6); g = Math.tanh(g*1.6)*0.7; }
      if (S.clank && w > 1){ const c = Math.floor(th/S.clank[0]); if (c !== tk){ tk = c; if (rnd() < S.clank[1]) hit += S.clank[2]*(0.4 + rnd()); if (rnd() < 0.35) scr = S.clank[3]; } }
      if (S.bangs) for (const b of S.bangs) if (i === Math.round(b[0]*sr)){ bang[b[2] || 0] = b[1]; gas[b[2] || 0] = b[1]; }
      const wn = rnd()*2-1; let b0 = 0, b1 = 0;
      for (let b=0;b<2;b++) if (gas[b] > 0.002){ const v = bang[b]*(1 + 0.9*(rnd()*2-1))*6 + gas[b]*(rnd()*2-1)*2.2; bang[b] *= 1 - dt/0.0045; gas[b] *= 1 - dt/0.035; if (b && E.two) b1 = v/E.exG; else b0 += v/E.exG; }
      scr *= 1 - dt/0.05; const ns = inn*30*(0.35 + thr)*(wn*0.55 + 0.5);
      out[i] = step(x0 + b0, x1 + b1, ev*3 + g*0.35 + hit*(1 + 0.5*wn) + (sum-gp)*4.5e-5, g*0.13 + scr*(sc1(wn)*2.2 + sc2(wn)*1.6) + in1(ns)*1.6 + in2(ns)*1.1); gp = sum;
      ev *= 0.55; hit = Math.abs(hit) > 0.01 ? hit*0.72 : 0;
      if ((i & 2047) === 2047) yield;
    }
    return { out, info };
  }
  /* a room of concrete, and one steady loudness from the crank to the roar */
  function level(x, sr, drive, wet, rnd){
    const n = x.length, taps = [[0.0061,0.5],[0.0113,-0.42],[0.0187,0.36],[0.0263,0.3],[0.0371,-0.24],[0.0532,0.2],[0.0717,-0.16],[0.0943,0.12]].map(t => [Math.round(t[0]*sr), t[1]*wet]), o = new Float32Array(n), d = new Float32Array(n), l = lpf(2600, sr);
    for (let i=0;i<n;i++){ let r = 0; for (const t of taps) if (i >= t[0]) r += d[i-t[0]]*t[1]; o[i] = x[i] + l(r); d[i] = x[i] + r*0.55; }
    let e = 0; const la = Math.round(0.004*sr), g = new Float32Array(n);
    for (let i=0;i<n;i++){ const p = Math.abs(o[i])*drive; e = p > e ? p : e + (p-e)/(sr*0.16); g[i] = drive/Math.pow(1 + Math.pow(e/0.30, 2), 0.36); }
    for (let i=0;i<n;i++) o[i] = 0.93*Math.tanh(o[i]*g[Math.min(n-1, i+la)]*1.75/0.93);
    return o;
  }
  /* what is wrong, as cylinders that don't seal, thick oil, a tired battery and loose metal */
  function fault(E, k){
    const n = E.n, H = f => Array.from({ length:n }, (_, i) => f(i)), o = { stall:(30 + 3.5e5*E.Vd*Math.pow(n/8, 0.15))*(E.dsl ? 1.9 : 1), free:mixv(255, 330, (E.D.redline-6500)/2500), cold:1 };
    if (E.dsl) o.free = 210;
    if (k === "cold"){ o.cold = 2.1; o.free *= 0.88; } if (k === "weak"){ o.stall *= 0.74; o.free *= 0.52; } if (k === "hot") o.free *= 1.05;
    if (k === "worn"){ o.health = H(i => 0.62 + 0.25*((i*37 % 10)/10)); o.clank = [360, 0.35, 2.2, 0.2]; }
    if (k === "valves"){ o.health = H(i => i === (n >> 1) ? 0.15 : i % 3 === 1 ? 0.8 : 1); o.clank = [360, 0.9, 2.4, 0]; }
    if (k === "gasket"){ o.health = H(i => i >= n-2 && n > 2 ? 0.25 : 1); }
    if (k === "bearings"){ o.clank = [360, 1, 6, 0.55]; o.cold = 1.35; }
    if (k === "dead"){ o.health = H(i => i === 2 % n ? 0.04 : i === 4 && n > 5 ? 0.6 : 0.97); o.slap = 7; o.clank = [360, 0.55, 3.2, 0.25]; }
    if (k === "belt") o.clank = [360, 0.95, 2.0, 0.35];
    if (k === "blown"){ o.health = H(i => [0.02,0,0.5,0,0.03,0.6,0,0][i % 8]); o.clank = [180, 0.8, 16, 1.3]; o.free *= 1.15; }
    return o;
  }
  function* start(name, sr){
    const m = /^sim_([a-z0-9]+)_(crank|catch|cough|jam)_([a-z]+)$/.exec(name); if (!m || !DEF[m[1]] || DEF[m[1]].ev) return null;
    const E = spec(m[1]), what = m[2], k = m[3], S = Object.assign({ seed:hash(name), on:0.02, off:9, miss:() => 0 }, fault(E, k)), rnd = rngOf(S.seed), rough = /cold|worn|valves|gasket|dead|bearings/.test(k), drive = E.dsl ? 0.6 : 0.5;
    if (what === "jam"){ S.dur = 1.3; S.jam = 0.17; S.off = 0.8; S.clank = [90, 1, 8, 1]; const r = yield* run(E, S, sr), o = level(r.out, sr, drive, 0.7, rnd); fade(o, sr, 0.15); return { data:o, rpm:0 }; }
    if (what === "crank"){
      S.dur = k === "cold" || k === "weak" ? 3.1 : 2.3; const r = yield* run(E, S, sr), o = level(r.out, sr, drive, 0.7, rnd), th = r.info.th, a0 = Math.round(0.55*sr/256), X = Math.round(0.03*sr);
      /* from here it repeats: back to the same crank angle a whole number of cycles later */
      let end = 0; const last = Math.floor((o.length - X - 300)/256); for (let c=1;c<200;c++){ const want = th[a0] + 720*c; if (want >= th[last]) break; let i = a0; while (th[i+1] < want) i++; end = Math.round((i + (want-th[i])/Math.max(1e-6, th[i+1]-th[i]))*256); }
      const from = a0*256; if (!end) end = last*256; for (let i=0;i<X;i++){ const u = i/X; o[end-X+i] = o[end-X+i]*Math.cos(u*Math.PI/2) + o[from-X+i]*Math.sin(u*Math.PI/2); }
      const data = o.slice(0, end), b = []; for (let i=0;i<r.info.beats.length;i+=2) if (r.info.beats[i]*sr < end) b.push(r.info.beats[i], r.info.beats[i+1]);
      const turns = (th[Math.floor(end/256)]-th[a0])/360; return { data, rpm:0, x:{ loop:[from/sr, end/sr], beats:b, rpm:turns*60/((end-from)/sr) } };
    }
    S.on = -1; S.w0 = { cold:105, weak:95, blown:230 }[k] || (E.dsl ? 160 : 205);
    if (what === "cough"){ S.dur = 0.95; S.ign = 0.0001; let left = 2; S.miss = t => t > 0.32 || left-- <= 0 ? 1 : 0; S.off = 9; }
    else { S.dur = 2.6; S.ign = 0.0001; S.off = rough ? 0.55 : 0.32; S.hold = 2.3; const p = { cold:0.42, dead:0.30, worn:0.34, gasket:0.30, valves:0.30, bearings:0.12, weak:0.15 }[k] || 0.04; S.miss = t => t < 0.02 ? 0 : t < 0.7 ? p : p*0.35; S.throttle = rough ? 0.05 : 0.03; S.cold = Math.min(S.cold, 1.5);
      if (rough && !E.dsl) S.bangs = [[0.34 + rnd()*0.25, k === "dead" || k === "valves" ? 0.9 : 0.55, 0]]; }
    const r = yield* run(E, S, sr), o = level(r.out, sr, drive, 0.7, rnd), end = r.info.rpm[r.info.rpm.length-3]; fade(o, sr, what === "cough" ? 0.12 : 0.5);
    return { data:o, rpm:0, x:{ rpm:end } };
  }
  function fade(o, sr, s){ const n = Math.round(s*sr); for (let i=0;i<n;i++) o[o.length-1-i] *= i/n; for (let i=0;i<40;i++) o[i] *= i/40; }
  /* fuel that lights in the pipe */
  function* bang(name, sr){
    const k = +name[3], big = name[0] === "p", E = Object.assign({}, spec(big ? ["v8","v8","i4t","bbv8"][k] : k === 1 ? "v10" : "na4"), { V:null, two:false });
    const S = { seed:hash(name), dur:big ? 0.62 : 0.30, on:9, off:9, stall:1, free:200, miss:() => 1, w0:0, bangs:big ? [[0.002, [0,0.8,1,1.3][k], 0], [0.05 + 0.02*k, 0.3, 0]] : [[0.002, 0.45, 0]] };
    const r = yield* run(E, S, sr), o = level(r.out, sr, 0.9, big ? 0.9 : 0.6, null); fade(o, sr, big ? 0.25 : 0.12); let m = 1e-9; for (const v of o) m = Math.max(m, Math.abs(v)); for (let i=0;i<o.length;i++) o[i] *= 0.85/m;
    return { data:o, rpm:0 };
  }
  return { loop, start, bang };
}
