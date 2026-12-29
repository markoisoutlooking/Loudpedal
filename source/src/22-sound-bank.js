/* ================================================================
   Sound bank: everything that is not the player's own engine.
   Crashes, landings, sirens, horns, traffic, thunder, rain and the
   four radio stations, all rendered in code by the same worker as the
   engine loops (see esynRender). Nothing is downloaded.
   soundBankCore() is self-contained: it is copied into the worker as
   text, so it may only use what is passed in as h.
   Loops wrap circularly (every tail is written modulo the length), so
   they repeat without a click.
   ================================================================ */
function soundBankCore(h){
  const { TAU, rngOf, hash, biquad, pipe, rms, engineLoop } = h;
  const peakTo = (x, p) => { let m = 1e-9; for (let i=0;i<x.length;i++){ const a = Math.abs(x[i]); if (a > m) m = a; } for (let i=0;i<x.length;i++) x[i] *= p/m; };
  const rmsTo = (x, r, ceil) => { const g = r/Math.max(1e-9, rms(x)); for (let i=0;i<x.length;i++) x[i] = ceil*Math.tanh(x[i]*g/ceil); };
  const fadeOut = (x, n) => { for (let i=0;i<n;i++) x[x.length-1-i] *= i/n; };
  /* struck metal or glass: a few inharmonic modes that ring and die */
  function strike(o, sr, at, f, amp, decay, ratios){
    const i0 = Math.round(at*sr), n = Math.min(o.length - i0, Math.round(decay*6*sr));
    for (let m=0;m<ratios.length;m++){
      const w = TAU*f*ratios[m]/sr; if (w > 2.7) continue;
      const k = Math.exp(-1/(decay*sr/(1 + m*0.7))); let e = amp/(1 + m*0.8);
      for (let i=0;i<n;i++){ o[i0+i] += e*Math.sin(w*i); e *= k; }
    }
  }
  const PANEL = [1, 1.47, 2.09, 2.56, 3.39], GLASS = [1, 2.32, 4.25];

  /* ---- impacts ---- */
  function* impact(name, sr){
    const rnd = rngOf(hash(name)), big = name.startsWith("crash"), land = name === "land", cone = name === "cone";
    const len = big ? 1.7 : land ? 0.75 : cone ? 0.28 : 0.60;
    const o = new Float32Array(Math.round(len*sr)), n = new Float32Array(o.length);
    /* body blow: a falling thud with enough overtones for a phone speaker */
    const f0 = big ? 165 : land ? 150 : cone ? 260 : 200, td = big ? 0.075 : land ? 0.11 : cone ? 0.03 : 0.07;
    let ph = 0;
    for (let i=0;i<o.length;i++){ const t = i/sr, e = (1-Math.exp(-t/0.0008))*Math.exp(-t/td);
      ph += TAU*f0*(0.55 + 0.9*Math.exp(-t/0.035))/sr;
      o[i] = Math.tanh(2.2*Math.sin(ph)*e)*(cone ? 0.35 : 0.75);
      if ((i & 4095) === 4095) yield; }
    /* sheet metal folding: many small cracks, dense at first */
    const cracks = big ? 95 : land ? 10 : cone ? 4 : 26, span = big ? 0.42 : land ? 0.16 : cone ? 0.02 : 0.14;
    for (let c=0;c<cracks;c++){
      const t = 0.001 + Math.pow(rnd(), 2.2)*span, a = (0.25 + rnd())*Math.exp(-t/(span*0.36));
      const i0 = Math.round(t*sr), w = Math.round(sr*(0.003 + rnd()*0.012));
      for (let i=0;i<w*4 && i0+i<n.length;i++) n[i0+i] += a*(rnd()*2-1)*Math.exp(-i/w);
      if (!cone) strike(o, sr, t, 240 + Math.pow(rnd(), 1.6)*1500, a*(big ? 0.11 : land ? 0.05 : 0.10), 0.018 + rnd()*0.05, PANEL);
      if (c % 6 === 5) yield;
    }
    const m = new Float32Array(o.length);
    yield* tailQuiet(n);
    yield* biquad(n, "bp", land ? 420 : 780, 0.5, sr, m, 1.5);
    yield* biquad(n, "bp", land ? 1100 : 2300, 0.7, sr, m, big ? 1.0 : 0.6);
    for (let i=0;i<o.length;i++) o[i] = Math.tanh(1.5*(o[i] + m[i]*0.9));
    yield;
    if (big){                                        /* glass, then bits landing on the road */
      const g = new Float32Array(o.length);
      for (let c=0;c<70;c++){ strike(g, sr, 0.03 + Math.pow(rnd(), 1.5)*0.75, 2300 + rnd()*3600, 0.02 + rnd()*0.05, 0.006 + rnd()*0.022, GLASS); if (c % 12 === 11) yield; }
      for (let c=0;c<9;c++) strike(g, sr, 0.35 + rnd()*0.95, 500 + rnd()*1100, 0.03 + rnd()*0.06, 0.02 + rnd()*0.03, PANEL);
      for (let i=0;i<o.length;i++) o[i] += g[i]*1.3;
    }
    if (land){                                       /* springs bottom out and rebound */
      for (let i=0;i<o.length;i++){ const t = i/sr - 0.17; if (t > 0) o[i] += 0.22*Math.sin(TAU*118*t)*Math.exp(-t/0.06); }
      for (let c=0;c<7;c++) strike(o, sr, 0.05 + c*0.045 + rnd()*0.02, 620 + rnd()*900, 0.05*(1 - c*0.11), 0.014, PANEL);
    }
    yield* tailQuiet(o); yield* biquad(o, "hp", cone ? 200 : 115, 0.7, sr);   /* a phone cannot play lower, so spend the level above it */
    yield* biquad(Float32Array.from(o), "bp", 900, 0.5, sr, o, cone ? 1.2 : land ? 1.0 : 0.6);
    fadeOut(o, Math.round(o.length*0.2)); peakTo(o, 1.5); for (let i=0;i<o.length;i++) o[i] = Math.tanh(o[i]); peakTo(o, 0.95);
    return { data:o, rpm:0 };
  }
  /* the circular filters run in over the tail, so keep it silent */
  function* tailQuiet(x){ const q = Math.round(Math.min(x.length*0.2, x.length)); for (let i=0;i<q;i++) x[x.length-1-i] *= (i/q)**2; yield; }

  function* scrape(sr){                              /* loop: panel dragged along another car */
    const L = Math.round(1.4*sr), rnd = rngOf(77), n = new Float32Array(L), o = new Float32Array(L);
    let hold = 0, lvl = 0, cur = 0;
    for (let i=0;i<L;i++){
      if (--hold <= 0){ hold = Math.round(sr*(0.004 + rnd()*0.022)); lvl = Math.pow(rnd(), 1.8); }
      cur += (lvl - cur)*0.01; n[i] = (rnd()*2-1)*(0.15 + cur);
      if ((i & 4095) === 4095) yield;
    }
    for (const f of [[640,3,0.8],[1130,7,1.3],[1870,9,1.2],[2740,8,0.7]]) yield* biquad(n, "bp", f[0], f[1], sr, o, f[2]);
    rmsTo(o, 0.20, 0.8); return { data:o, rpm:0 };
  }

  /* ---- horns: a buzzing diaphragm is rich in harmonics, the trumpet
     and its housing pick out a band around 2 kHz ---- */
  function* horn(name, sr){
    const big = name === "horn_truck", L = sr, o = new Float32Array(L), x = new Float32Array(L);
    const notes = big ? [[156,1],[196,0.9],[262,0.7]] : [[415,1],[522,0.9]];
    for (const [f, a] of notes){
      const N = Math.floor(Math.min(9000, sr*0.45)/f);
      for (let k=1;k<=N;k++){
        const w = TAU*f*k/L, g = a/Math.pow(k, big ? 0.85 : 0.72), p = k*k*0.37;     /* whole Hz over a 1 s loop: it closes */
        for (let i=0;i<L;i++) x[i] += g*Math.sin(w*i + p);
        yield;
      }
    }
    for (let i=0;i<L;i++) o[i] = x[i]*0.30;
    yield* biquad(x, "bp", big ? 620 : 1250, 1.0, sr, o, 1.0); yield* biquad(x, "bp", big ? 1450 : 2700, 1.6, sr, o, big ? 0.8 : 0.7);
    yield* biquad(o, "lp", big ? 3800 : 5200, 0.6, sr); yield* biquad(o, "hp", big ? 130 : 300, 0.7, sr);
    rmsTo(o, 0.25, 0.8); return { data:o, rpm:0 };
  }

  /* ---- sirens. Real units send a swept square wave to a horn speaker:
     wail 10-30 sweeps a minute, yelp 150-250 (Calif. Code Regs. 13 s.1028),
     fundamental inside 500-2000 Hz. ---- */
  function* siren(name, sr){
    const S = { siren_wail:[3.2,1,600,1350,0.42], siren_yelp:[0.32,8,650,1400,0.45], siren_fire:[5.6,1,430,980,0.50] }[name];
    const per = S[0], reps = S[1], L = Math.round(per*reps*sr), o = new Float32Array(L), x = new Float32Array(L), fr = new Float32Array(L);
    let sum = 0;
    for (let i=0;i<L;i++){
      const u = (i/L*reps) % 1, up = S[4];           /* capacitor-style rise and fall */
      const s = u < up ? (1-Math.exp(-2.6*u/up))/(1-Math.exp(-2.6)) : 1 - (1-Math.exp(-2.2*(u-up)/(1-up)))/(1-Math.exp(-2.2));
      fr[i] = S[2]*Math.pow(S[3]/S[2], s); sum += fr[i]/sr;
      if ((i & 4095) === 4095) yield;
    }
    const fix = Math.round(sum)/sum; let p = 0;
    for (let i=0;i<L;i++){
      p += fr[i]*fix/sr; const q = TAU*(p % 1), f = fr[i];
      let v = 0; for (let k=1;k<=9 && k*f < 8000;k+=2) v += Math.sin(q*k)/k;
      x[i] = v + 0.16*Math.sin(2*q);
      if ((i & 2047) === 2047) yield;
    }
    for (let i=0;i<L;i++) o[i] = x[i]*0.35;
    yield* biquad(x, "bp", 1150, 0.9, sr, o, 0.9); yield* biquad(x, "bp", 2500, 1.4, sr, o, 0.45);
    yield* biquad(o, "lp", 4200, 0.6, sr);
    rmsTo(o, 0.20, 0.7); return { data:o, rpm:0 };
  }

  /* ---- other cars: engine under load plus tyre roar ---- */
  function* traffic(name, sr){
    const truck = name === "trf_truck", e = yield* engineLoop(truck ? "dsl" : "i4t", truck ? 1550 : 2050, false, sr);
    const L = e.data.length, rnd = rngOf(hash(name)), n = new Float32Array(L), o = new Float32Array(L);
    for (let i=0;i<L;i++) n[i] = rnd()*2-1;
    yield* biquad(n, "bp", 880, 0.6, sr, o, 1); yield* biquad(n, "lp", 300, 0.7, sr, o, truck ? 1.2 : 0.5);
    const g = 0.11/Math.max(1e-6, rms(o)); for (let i=0;i<L;i++) o[i] = o[i]*g + e.data[i]*(truck ? 1.7 : 1.05);
    rmsTo(o, 0.16, 0.7); return { data:o, rpm:e.rpm };
  }

  /* ---- weather ---- */
  function* thunder(sr){
    const L = Math.round(5.5*sr), rnd = rngOf(404), o = new Float32Array(L), n = new Float32Array(L), c = new Float32Array(L);
    const rolls = []; for (let k=0;k<9;k++) rolls.push([0.10 + k*0.36 + rnd()*0.30, (0.5 + rnd()*0.7)*Math.exp(-k*0.24), 0.22 + rnd()*0.35]);
    for (let i=0;i<L;i++){ const t = i/sr; let e = 0;
      for (const r of rolls) if (t > r[0]) e += r[1]*(1-Math.exp(-(t-r[0])/0.03))*Math.exp(-(t-r[0])/r[2]);
      const w = rnd()*2-1; n[i] = w*e; if (t < 0.5) c[i] = w*Math.exp(-t/0.07)*(0.4 + 0.6*Math.pow(rnd(), 3));
      if ((i & 4095) === 4095) yield; }
    yield* tailQuiet(n);
    yield* biquad(n, "lp", 210, 0.8, sr, o, 3.0); yield* biquad(n, "bp", 420, 0.7, sr, o, 0.8);
    yield* biquad(c, "bp", 1500, 0.4, sr, o, 1.3);
    for (let i=0;i<L;i++) o[i] = Math.tanh(1.6*o[i]);
    fadeOut(o, Math.round(sr*1.2)); peakTo(o, 0.95); return { data:o, rpm:0 };
  }
  function* rain(sr){                                /* drops on the roof and glass */
    const L = Math.round(3.1*sr), rnd = rngOf(90), o = new Float32Array(L);
    for (let d=0;d<620;d++){
      const i0 = Math.floor(rnd()*L), f = 700 + Math.pow(rnd(), 1.4)*2900, a = Math.pow(rnd(), 2.5)*0.9 + 0.08, k = sr*(0.0012 + rnd()*0.0045), w = TAU*f/sr;
      for (let i=0;i<k*6;i++) o[(i0+i)%L] += a*Math.sin(w*i)*Math.exp(-i/k);
      if (d % 40 === 39) yield;
    }
    rmsTo(o, 0.09, 0.6); return { data:o, rpm:0 };
  }

  /* ================= radio: four original tunes =================
     16 bars each, sequenced here and mixed to one loop. */
  function* radio(name, sr){
    const st = +name.slice(6), rnd = rngOf(500 + st);
    const bpm = [104, 152, 80, 140][st], beat = 60/bpm, L = Math.round(64*beat*sr), o = new Float32Array(L);
    const hz = m => 440*Math.pow(2, (m-69)/12);
    const duck = new Float32Array(L).fill(1);        /* kick pumps the music, as on a real mix */
    const pads = new Float32Array(L);                /* everything that should pump */
    const at = b => Math.round(b*beat*sr);
    /* filtered saw/square/sine note; det adds a second voice */
    function note(dst, b, len, m, amp, w, cut, det, att, rel){
      const f = hz(m), n = Math.round(len*beat*sr), r = Math.round((rel || 0.05)*sr), i0 = at(b), a = Math.max(8, Math.round((att || 0.004)*sr));
      const voices = det ? [1-det, 1+det] : [1];
      for (const v of voices){
        const nh = w === "sin" ? 1 : Math.max(1, Math.min(w === "ep" ? 4 : 24, Math.floor(Math.min(sr*0.42, cut*2.2)/(f*v))));
        for (let k=1;k<=nh;k++){
          if (w === "sq" && !(k & 1)) continue;
          const lp = 1/(1 + Math.pow(f*v*k/cut, 3)), g = amp/voices.length*lp*(w === "ep" ? [1,0.32,0.05,0.10][k-1] : 1/k);
          if (g < amp*0.004) continue;
          /* rotating phasor: far cheaper than sin() per sample */
          const th = TAU*f*v*k/sr, c = Math.cos(th), s = Math.sin(th); let x = Math.sin(k*1.3 + v), y = Math.cos(k*1.3 + v);
          const dk = w === "ep" ? Math.exp(-1/(sr*(0.9/k))) : 1; let e = g;
          for (let i=0;i<n+r;i++){
            const env = i < a ? i/a : i > n ? 1-(i-n)/r : 1;
            dst[(i0+i)%L] += x*e*env; e *= dk;
            const nx = x*c + y*s; y = y*c - x*s; x = nx;
          }
        }
      }
    }
    function pump(b, depth, time){ const i0 = at(b), n = Math.round(time*sr); for (let i=0;i<n;i++){ const j = (i0+i)%L; duck[j] = Math.min(duck[j], 1 - depth*(1-i/n)**1.5); } }
    function kick(b, a, f1, dec){ let p = 0; const i0 = at(b), n = Math.round(dec*4*sr);
      for (let i=0;i<n;i++){ const t = i/sr; p += TAU*(f1 + 130*Math.exp(-t/0.018) + 260*Math.exp(-t/0.004))/sr; o[(i0+i)%L] += a*Math.sin(p)*Math.exp(-t/dec)*(1-i/n); } }
    function hit(b, a, dec, hpc, tone){ const i0 = at(b), n = Math.round(dec*5*sr); let l = 0, l2 = 0; const k = 1-Math.exp(-TAU*hpc/sr);
      for (let i=0;i<n;i++){ const t = i/sr, w = rnd()*2-1; l += (w-l)*k; l2 += (w-l-l2)*k; const h2 = w-l-l2;
        o[(i0+i)%L] += a*(h2*Math.exp(-t/dec) + (tone ? 0.8*Math.sin(TAU*tone*t)*Math.exp(-t/0.05) : 0))*(1-i/n); } }
    const hat = (b, a, d) => hit(b, a, d || 0.018, 6500), snare = (b, a, d) => hit(b, a, d || 0.085, 1500, 190), clap = (b, a) => { hit(b, a*0.5, 0.01, 1300); hit(b + 0.03, a, 0.07, 1300); };

    if (st === 0){                                   /* 98.7 DRIVE FM: night-drive synthwave, Am F C G */
      const ch = [[57,60,64],[53,57,60],[48,55,64],[55,59,62]], bs = [33,29,36,31], mel = [[0,76,1.5],[1.5,74,0.5],[2,72,1],[3,71,1],[4,72,3],[8,79,1.5],[9.5,76,0.5],[10,74,1],[11,72,1],[12,74,2],[14,71,2]];
      for (let bar=0;bar<16;bar++){ const c = ch[bar%4], B = bar*4;
        for (const m of c) note(pads, B, 4, m+12, 0.075, "saw", 1100, 0.005, 0.15, 0.3);
        for (let e=0;e<8;e++) note(pads, B+e*0.5, 0.36, bs[bar%4] + (e%4 === 3 ? 12 : 0), 0.27, "saw", 520, 0.003);
        for (let s=0;s<16;s++) if (bar >= 4) note(pads, B+s*0.25, 0.14, c[s%3] + 24 + (s%6 > 2 ? 12 : 0), 0.045, "sq", 2600, 0, 0.003, 0.08);
        for (let q=0;q<4;q++){ kick(B+q, 0.62, 50, 0.13); pump(B+q, 0.55, 0.24); hat(B+q+0.5, 0.13, 0.03); }
        snare(B+1, 0.30, 0.13); snare(B+3, 0.30, 0.13); if (bar%8 === 7) for (let f=0;f<4;f++) snare(B+3+f*0.25, 0.16+f*0.05);
        yield; }
      for (let r=0;r<2;r++) for (const n of mel){ note(pads, 32 + r*16 + n[0], n[2]*0.92, n[1], 0.15, "saw", 2300, 0.006, 0.02, 0.16); yield; }
    } else if (st === 1){                            /* 101.1 TURBO: eurobeat for the mountain pass, F#m */
      const ch = [[54,57,61],[50,54,57],[52,56,59],[49,53,56]], bs = [42,38,40,37];
      const mel = [[0,78,.75],[.75,76,.25],[1,73,.5],[1.5,76,.5],[2,78,.75],[2.75,81,.75],[3.5,80,.5],[4,78,1],[5,74,.5],[5.5,76,.5],[6,78,1],[7,74,1],[8,76,.75],[8.75,80,.75],[9.5,83,.5],[10,80,.75],[10.75,76,.75],[11.5,80,.5],[12,77,1.5],[13.5,80,.5],[14,85,1],[15,83,.5],[15.5,80,.5]];
      for (let bar=0;bar<16;bar++){ const c = ch[bar%4], B = bar*4;
        for (let q=0;q<4;q++){ kick(B+q, 0.62, 54, 0.09); pump(B+q, 0.5, 0.16); hat(B+q+0.5, 0.17, 0.035); hat(B+q+0.25, 0.06); hat(B+q+0.75, 0.06);
          note(pads, B+q+0.25, 0.17, bs[bar%4], 0.25, "saw", 700, 0.003); note(pads, B+q+0.5, 0.2, bs[bar%4]+12, 0.27, "saw", 800, 0.003); note(pads, B+q+0.75, 0.17, bs[bar%4], 0.23, "saw", 700, 0.003);
          for (const m of c) note(pads, B+q+0.5, 0.22, m+12, 0.075, "saw", 2400, 0.006); }
        clap(B+1, 0.34); clap(B+3, 0.34); if (bar%8 === 7) for (let f=0;f<8;f++) snare(B+2+f*0.25, 0.10+f*0.025, 0.05);
        yield; }
      for (let r=0;r<4;r++) for (const n of mel){ note(pads, r*16+n[0], n[2]*0.85, n[1] - (r === 0 ? 12 : 0), r%2 ? 0.16 : 0.13, "saw", r%2 ? 3600 : 2500, 0.008, 0.006, 0.08); yield; }
    } else if (st === 2){                            /* 87.9 CHILL: dusty electric piano, Dm9 G13 Cmaj9 Am9 */
      const ch = [[53,57,60,64],[53,57,59,64],[52,55,59,62],[52,55,60,64]], bs = [38,43,36,33], sw = 0.09;
      const mel = [[1,76,.5],[1.5+sw,74,.5],[2,72,1.5],[5.5+sw,74,.5],[6,71,1.5],[8.5+sw,67,.5],[9,71,.5],[9.5+sw,74,.5],[10,76,2],[13,72,.5],[13.5+sw,71,.5],[14,69,1.5]];
      for (let bar=0;bar<16;bar++){ const c = ch[bar%4], B = bar*4;
        c.forEach((m,i) => { note(o, B+i*0.018, 1.7, m, 0.105, "ep", 1700, 0.002, 0.006, 0.4); note(o, B+2.5+sw+i*0.018, 1.2, m, 0.07, "ep", 1500, 0.002, 0.006, 0.3); });
        note(o, B, 1.4, bs[bar%4]+12, 0.20, "ep", 500, 0, 0.01, 0.1); note(o, B+2.5+sw, 0.9, bs[bar%4]+(bar%2 ? 19 : 12), 0.16, "ep", 500, 0, 0.01, 0.1);
        kick(B, 0.50, 52, 0.12); kick(B+2.5+sw, 0.42, 52, 0.12); if (bar%4 === 3) kick(B+1.75, 0.3, 52, 0.1);
        snare(B+1.02, 0.17, 0.07); snare(B+3.02, 0.18, 0.07);
        for (let e=0;e<8;e++) hat(B+e*0.5+(e&1 ? sw : 0), e&1 ? 0.045 : 0.075, 0.02);
        yield; }
      for (let r=1;r<4;r++) if (r !== 2) for (const n of mel) note(o, r*16+n[0], n[2], n[1], 0.12, "ep", 2400, 0.002, 0.005, 0.4);
      for (let i=0;i<L;i++) if (rnd() < 9/sr){ const a = 0.05 + rnd()*0.10; for (let j=0;j<14;j++) o[(i+j)%L] += a*(rnd()*2-1)*Math.exp(-j/4); }
      yield;
    } else {                                         /* 104.5 BASS: half-time 808s and bells, C minor */
      const roots = [36,36,32,31], bell = [[0,75],[.75,72],[1.5,79],[2.5,74],[3.25,72],[4,75],[4.75,72],[5.5,80],[6.5,79],[7.25,75]];
      for (let bar=0;bar<16;bar++){ const B = bar*4, R = roots[(bar>>1)%4];
        const hits = bar%2 ? [[0,1.2],[1.75,.6],[2.75,1]] : [[0,1.6],[2.5,1.2]];
        for (const [q, d] of hits){ kick(B+q, 0.45, 48, 0.07);         /* 808: long sine, driven so small speakers hear it */
          const i0 = at(B+q), n = Math.round(d*beat*sr); let p = 0;
          for (let i=0;i<n;i++){ const t = i/sr; p += TAU*hz(R + (q > 2.6 ? 5*Math.min(1, t/0.12) : 0))/sr; o[(i0+i)%L] += 0.30*Math.tanh(2.6*Math.sin(p) + 0.5*Math.sin(2*p))*Math.exp(-t/0.55)*Math.min(1, (n-i)/(0.03*sr)); }
        }
        clap(B+2, 0.42); snare(B+2, 0.16);
        for (let e=0;e<8;e++) hat(B+e*0.5, 0.12); 
        if (bar%2) for (let e=0;e<6;e++) hat(B+3+e/6, 0.05+e*0.013); else for (let e=0;e<3;e++) hat(B+1.5+e/6, 0.08);
        if (bar >= 4) for (const m of [R+24, R+27+(R===32||R===31 ? 1 : 0), R+31]) note(o, B, 3.9, m, 0.035, "saw", 700, 0.006, 0.3, 0.2);
        yield; }
      for (let r=0;r<8;r++) for (const n of bell) note(o, r*8+n[0], 0.5, n[1], r%4 === 3 ? 0.13 : 0.10, "ep", 5200, 0.001, 0.002, 0.45);
    }
    for (let i=0;i<L;i++) o[i] += pads[i]*duck[i];
    yield;
    /* broadcast processing: no deep sub, lifted top, a little squash */
    yield* biquad(o, "hp", 85, 0.7, sr); yield* biquad(Float32Array.from(o), "bp", 2600, 0.45, sr, o, 1.1); rmsTo(o, 0.20, 0.75);
    return { data:o, rpm:0 };
  }

  return function(name, sr){
    if (/^(crash|hit)\d$|^land$|^cone$/.test(name)) return impact(name, sr);
    if (name === "scrape") return scrape(sr);
    if (/^horn_/.test(name)) return horn(name, sr);
    if (/^siren_/.test(name)) return siren(name, sr);
    if (/^trf_/.test(name)) return traffic(name, sr);
    if (name === "thunder") return thunder(sr);
    if (name === "raindrops") return rain(sr);
    if (/^radio_[0-3]$/.test(name)) return radio(name, sr);
    return null;
  };
}

/* ---- playback side ---- */
const BANK_FIRST = ["crash1","crash2","crash3","hit1","hit2","hit3","land","cone","scrape","horn_car","horn_truck","trf_car","trf_truck"];
const BANK_RATE = name => /^radio_|^thunder$/.test(name) ? 24000 : 0;      /* no treble in these: half the memory */
function bankBuf(name){                /* buffer if rendered; asks for it otherwise */
  const b = A && A.smp && A.smp.buffers[name];
  if (!b && A) loadSample(name);
  return b || null;
}
function bankPreload(){ Object.keys(SFX).filter(n => n.startsWith(UI_STYLES[S.uiSound])).concat(SFX_FIRST, BANK_FIRST).forEach(loadSample); }
/* looping source -> lowpass -> pan -> gain -> bus */
function bankLoop(name, to){
  const buf = bankBuf(name); if (!buf) return null;
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = buf; s.loop = true; f.type = "lowpass"; f.frequency.value = 6000; f.Q.value = 0.3; g.gain.value = 0;
  s.connect(f); let p = null;
  if (AC.createStereoPanner){ p = AC.createStereoPanner(); f.connect(p); p.connect(g); } else f.connect(g);
  g.connect(to); s.start(0, Math.random()*buf.duration);
  return { name, s, f, p, g };
}
function bankStop(v, fade){
  if (!v) return;
  setP(v.g.gain, 0, fade/3); try{ v.s.stop(AC.currentTime + fade*1.5); }catch(e){}
  v.s.onended = () => v.g.disconnect();
}

/* crash, scrape, landing, cone. s: 0.6 light .. 1.7 wreck */
function audioImpact(kind, s){
  if (!AC || !A) return false;
  const now = AC.currentTime; s = clamp(s, 0.3, 1.8);
  if (kind === "cone") return playSampleOneShot("cone", 0.7*s, 0.9 + Math.random()*0.25);
  if (kind === "land"){
    A.sceneDuck.gain.setTargetAtTime(0.6, now, 0.008); A.sceneDuck.gain.setTargetAtTime(1, now + 0.12, 0.15);
    return playSampleOneShot("land", 0.75*s, 1.06 - 0.10*s + Math.random()*0.06);
  }
  const big = kind !== "scrape" && s >= 1.25, name = (big ? "crash" : "hit") + (1 + Math.floor(Math.random()*3));
  /* the engine steps back for a moment, so the hit is what you hear */
  const dip = big ? 0.32 : 0.55, d = A.sceneDuck.gain;
  d.cancelScheduledValues(now); d.setTargetAtTime(dip, now, 0.006); d.setTargetAtTime(1, now + (big ? 0.35 : 0.14), big ? 0.35 : 0.18);
  if (kind === "scrape") audioScrape(0.35 + 0.35*s);
  return playSampleOneShot(name, big ? 0.62 + 0.42*s : 0.60*s, 1.10 - 0.12*s + Math.random()*0.10, (Math.random()-0.5)*0.3);
}
function audioScrape(dur){
  const buf = bankBuf("scrape"); if (!buf || (A.scrapeAt && AC.currentTime < A.scrapeAt)) return;
  const t = AC.currentTime, s = AC.createBufferSource(), g = AC.createGain(); A.scrapeAt = t + dur*0.6;
  s.buffer = buf; s.loop = true; s.playbackRate.setValueAtTime(0.95 + Math.random()*0.2, t); s.playbackRate.linearRampToValueAtTime(0.72, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.75, t + 0.02); g.gain.setTargetAtTime(0, t + dur*0.55, dur*0.18);
  s.connect(g); g.connect(A.fxBus); s.start(t, Math.random()); s.stop(t + dur*1.6);
}

/* horn: held loop with the little pitch dive of a diaphragm starting and stopping */
function bankHorn(dur, truck, o){
  o = o || {}; const buf = o.name && bankBuf(o.name) || bankBuf(truck ? "horn_truck" : "horn_car"); if (!buf) return false;
  const t = AC.currentTime, s = AC.createBufferSource(), g = AC.createGain(), r = (o.rate || 1);
  s.buffer = buf; s.loop = true; dur = Math.max(0.10, dur || 0.4);
  s.playbackRate.setValueAtTime(r*(truck ? 0.88 : 0.95), t); s.playbackRate.setTargetAtTime(r, t, truck ? 0.045 : 0.015);
  s.playbackRate.setTargetAtTime(r*0.93, t + dur, 0.04);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((truck ? 0.50 : 0.42)*(o.gain || 1), t + (truck ? 0.05 : 0.015));
  g.gain.setTargetAtTime(0, t + dur, truck ? 0.05 : 0.025);
  s.connect(g); let out = g;
  if (o.cut){ const f = AC.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.cut; g.connect(f); out = f; }
  if (o.pan && AC.createStereoPanner){ const p = AC.createStereoPanner(); p.pan.value = o.pan; out.connect(p); out = p; }
  out.connect(A.fxBus); s.start(t, Math.random()*0.5); s.stop(t + dur + 0.4);
  return true;
}

/* the game is seen from the side, so ahead = right and behind = left */
function sidePan(rel){ return clamp(rel/26, -1, 1)*(SND_OUT === "headphones" ? 0.85 : 0.5); }
/* pitch shift of something passing, a little larger than life */
function passRate(rel, relV){ return clamp(1 - 1.5*relV*Math.tanh(rel/5)/343, 0.80, 1.25); }

const BIG_STYLE = /truck|bus|van|semi|tanker|monster/;
/* two voices follow the two nearest cars (police included) */
function updateTraffic(sm, amb){
  const V = A.trf = A.trf || [{ car:null, v:null }, { car:null, v:null }];
  let a = null, b = null, da = 75, db = 75;
  const scan = list => { if (list) for (const c of list){
    if (c.wreck || c.gone || !(Math.abs(c.speed) > 1.5)) continue;
    const d = Math.abs(c.dist - S.distance) + Math.abs((c.lat || 0) - S.lat)*3;
    if (d < da){ b = a; db = da; a = c; da = d; } else if (d < db){ b = c; db = d; } } };
  if (amb){ scan(S.traffic); scan(S.cops); scan(S.movers || []); }
  /* keep a voice on its car while that car is still one of the two */
  for (const x of V) if (x.car && x.car !== a && x.car !== b){ bankStop(x.v, 0.15); x.car = x.v = null; }
  for (const c of [a, b]) if (c && V[0].car !== c && V[1].car !== c){
    const x = V[0].car ? V[1] : V[0], v = bankLoop(BIG_STYLE.test(c.style || "") ? "trf_truck" : "trf_car", A.scene);
    if (v){ x.car = c; x.v = v; x.tone = 0.90 + ((c.phase || 0)*7 % 1)*0.22; }
  }
  for (const x of V){
    if (!x.car) continue;
    const c = x.car, rel = c.dist - S.distance, relV = (c.speed || 0) - sm.speed;
    const d2 = (rel*rel)/64 + Math.pow((c.lat || 0) - S.lat, 2)*0.35, near = 1/(1 + d2);
    const effort = clamp(0.45 + Math.abs(c.speed)/45 + Math.max(0, c.accel || 0)*0.05, 0.4, 1.3);
    setP(x.v.s.playbackRate, x.tone*(0.72 + clamp(Math.abs(c.speed)/45, 0, 1)*0.62)*passRate(rel, relV), 0.05);
    setP(x.v.f.frequency, 700 + 5200*near, 0.06);
    if (x.v.p) setP(x.v.p.pan, sidePan(rel), 0.05);
    setP(x.v.g.gain, 0.62*Math.pow(near, 0.85)*effort, 0.06);
  }
}

/* sirens: ambulance, fire truck, or the police car nearest to you */
function updateSiren(amb){
  let name = null, gain = 0, rel = 0, relV = 0, cut = 6000;
  if (S.mode === "ambulance"){ name = S.time % 14 < 9.6 ? "siren_wail" : "siren_yelp"; gain = 0.24; }
  else if (S.mode === "fire"){ name = "siren_fire"; gain = 0.26; }
  else if (S.chase && (S.policeGap || 99) < 130){
    const gap = S.policeGap || 60; let cop = null, best = 999;
    for (const c of S.cops || []){ const d = Math.abs(c.dist - S.distance); if (!c.wreck && d < best){ best = d; cop = c; } }
    if (cop){ rel = cop.dist - S.distance; relV = cop.speed - S.speed; } else rel = -gap;
    A.yelping = gap < (A.yelping ? 34 : 24);         /* they switch to yelp when they are on you */
    name = A.yelping ? "siren_yelp" : "siren_wail";
    const near = clamp(1 - gap/140, 0.06, 1); gain = 0.36*Math.pow(near, 1.3); cut = 900 + 4600*near*near;
  }
  else { const m = (S.movers || []).find(q => q.siren); if (m){ rel = m.dist - S.distance; relV = m.speed - S.speed; const near = clamp(1 - Math.abs(rel)/150, 0.05, 1); name = "siren_yelp"; gain = 0.26*Math.pow(near, 1.4); cut = 900 + 4200*near*near; } }
  if (!amb) name = null;
  if (A.siren && A.siren.name !== name){ bankStop(A.siren, 0.12); A.siren = null; }
  if (!name) return;
  if (!A.siren) A.siren = bankLoop(name, A.scene);
  if (!A.siren) return;
  setP(A.siren.g.gain, gain, 0.08); setP(A.siren.f.frequency, cut, 0.1);
  setP(A.siren.s.playbackRate, passRate(rel, relV), 0.08);
  if (A.siren.p) setP(A.siren.p.pan, sidePan(rel)*0.8, 0.08);
}

/* radio: plays on in menus, a little lower; static while a station tunes in */
function updateRadio(){
  if (!AC || !A) return;
  const dead = S.keyPos === 0 && !document.body.classList.contains("ui-home");      /* key off: no power for the radio */
  const want = S.radioOn && S.sound && !dead ? "radio_" + clamp(S.radioStation | 0, 0, 3) : null;
  if (A.radio && A.radio.name !== want){
    bankStop(A.radio, 0.10); A.radio = null;
    if (!want) Object.keys(A.smp.buffers).forEach(k => { if (k.startsWith("radio_")) delete A.smp.buffers[k]; });
  }
  if (!want){ A.tuning = null; return; }
  if (!A.radio){
    Object.keys(A.smp.buffers).forEach(k => { if (k.startsWith("radio_") && k !== want) delete A.smp.buffers[k]; });
    A.radio = bankLoop(want, A.uiBus);
    if (!A.radio){
      /* stations flicked past are dropped, the one you stopped on goes first */
      if (A.tuning !== want){ A.tuning = want; esynDrop(n => !n.startsWith("radio_") || n === want);
        ESYN.queue.sort((x, y) => (y.name === want) - (x.name === want)); }
      if (AC.currentTime - (A.staticAt || -9) > 0.28){ A.staticAt = AC.currentTime; burst({ type:"bandpass", freq:1300 + Math.random()*1500, q:0.8, gain:0.05*SND.radio, dur:0.34 }); }
      return;
    }
    burst({ type:"bandpass", freq:900, freqEnd:3200, q:2.5, gain:0.06*SND.radio, dur:0.22 });
  }
  setP(A.radio.g.gain, (S.uiPaused ? 0.42 : /cockpit|seat/.test(S.camera) ? 0.85 : 0.70)*SND.radio, 0.12);
  setP(A.radio.f.frequency, S.inTunnel ? 3200 : 9000, 0.3);
}
