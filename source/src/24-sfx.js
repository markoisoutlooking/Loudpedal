/* ================================================================
   Sound effects: gear levers, turbo dumps, menus, money, tools,
   police stars, horns. Rendered in code by the same worker as the
   engines. Play one with sfx("name", { gain, rate, pan, delay }).
   sfxBankCore() is copied into the worker as text, so it may only use
   what is passed in as h.
   ================================================================ */
function sfxBankCore(h){
  const { TAU, rngOf, hash, biquad, rms } = h;
  const BELL = [1, 2.76, 5.40], PLATE = [1, 1.58, 2.24, 2.92, 4.10], ROD = [1, 2.0, 3.01];
  /* ---- building blocks, all added into o at a time in seconds ---- */
  function kit(name, sr, len, wrap){                     /* wrap: a loop. A layer that lasts the whole length must join its own start */
    const o = new Float32Array(Math.round(len*sr)), rnd = rngOf(hash(name)), env = (t, att, dec) => (1-Math.exp(-t/att))*Math.exp(-t/dec);
    return { o, rnd, sr,
      /* filtered noise whose centre can sweep from f to f2 */
      nz(at, dur, f, f2, q, a, att, dec, mode){
        const i0 = Math.round(at*sr), n = Math.min(o.length-i0, Math.round(dur*sr)); let lo = 0, bp = 0; const r = (f2 || f)/f, d = 1/q;
        if (wrap && n === o.length){ const X = Math.round(0.05*sr);
          for (let i=-400;i<n+X;i++){ const g = 2*Math.sin(Math.PI*Math.min(0.16, f/sr)); lo += g*bp; const hi = rnd()*2-1 - lo - d*bp; bp += g*hi; if (i < 0) continue;
            o[i%n] += a*(mode === "lp" ? lo : mode === "hp" ? hi : bp*d)*(i < X ? Math.sqrt(i/X) : i >= n ? Math.sqrt(1 - (i-n)/X) : 1); }
          return; }
        for (let i=0;i<n;i++){ const t = i/sr, g = 2*Math.sin(Math.PI*Math.min(0.16, f*Math.pow(r, i/n)/sr));
          lo += g*bp; const hi = rnd()*2-1 - lo - d*bp; bp += g*hi;
          o[i0+i] += a*(mode === "lp" ? lo : mode === "hp" ? hi : bp*d)*env(t, att || 0.001, dec || 1e9)*Math.min(1, (n-i)/(0.006*sr)); }
      },
      /* tone with harmonics hs, gliding from f to f2 */
      tn(at, dur, f, f2, hs, a, att, dec, vib, vHz){
        const i0 = Math.round(at*sr), n = Math.min(o.length-i0, Math.round(dur*sr)), r = (f2 || f)/f; let p = 0;
        for (let i=0;i<n;i++){ const t = i/sr; p += TAU*f*Math.pow(r, i/n)*(1 + (vib || 0)*Math.sin(TAU*(vHz || 6)*t))/sr; let v = 0;
          for (let k=0;k<hs.length;k++) if (hs[k]) v += hs[k]*Math.sin(p*(k+1));
          o[i0+i] += a*v*(wrap && n === o.length ? 1 : env(t, att || 0.002, dec || 1e9)*Math.min(1, (n-i)/(0.008*sr))); }
      },
      /* struck metal: modes that ring and die, the high ones first */
      hit(at, f, a, dec, modes){
        const i0 = Math.round(at*sr), n = Math.min(o.length-i0, Math.round(dec*7*sr));
        modes.forEach((m, k) => { const w = TAU*f*m/sr; if (w > 2.6) return; const q = Math.exp(-1/(dec*sr/(1+k*0.6))); let e = a/(1+k*0.7);
          for (let i=0;i<n;i++){ o[i0+i] += e*Math.sin(w*i)*Math.min(1, i/8); e *= q; } });
      },
      thud(at, f, a, dec){ this.tn(at, dec*6, f*1.7, f*0.8, [1,0.45,0.22], a, 0.001, dec); }
    };
  }
  const SAW = [1,0.5,0.34,0.25,0.2,0.16,0.14,0.12], LOOP = /^(skid|gravel|rim_loop|flat_loop|knock|valve_tick|rattle|scrape_metal|steam|starter_(new|old|dsl)|turntable|pump|charge|horn_(sport|old|air|small))$/;
  const LIST = {
    /* ---- menus and money ---- */
    tap:[0.07, k => { k.hit(0, 1500, 0.5, 0.007, ROD); k.nz(0, 0.02, 3200, 0, 1, 0.5, 0.0004, 0.003); k.thud(0, 260, 0.25, 0.008); }],
    tick:[0.12, k => { k.hit(0, 1245, 0.5, 0.020, ROD); k.hit(0.03, 1865, 0.35, 0.018, ROD); }],
    ok:[0.42, k => { k.hit(0, 784, 0.5, 0.05, ROD); k.hit(0.075, 1175, 0.6, 0.08, ROD); k.nz(0, 0.03, 2600, 0, 1, 0.35, 0.0005, 0.004); }],
    no:[0.34, k => { k.tn(0, 0.12, 233, 220, SAW, 0.30, 0.003, 0.09); k.tn(0.13, 0.18, 175, 165, SAW, 0.34, 0.003, 0.11); }],
    buy:[0.75, k => { k.hit(0, 2350, 0.18, 0.012, PLATE); k.nz(0, 0.05, 2200, 1500, 1.2, 0.8, 0.0006, 0.010); k.thud(0.035, 210, 0.5, 0.020); k.hit(0.10, 2093, 0.42, 0.13, BELL); k.nz(0.13, 0.20, 700, 1300, 0.9, 0.6, 0.02, 0.09); k.thud(0.31, 170, 0.55, 0.022); k.hit(0.31, 900, 0.18, 0.02, PLATE); }],
    coin:[0.50, k => { k.hit(0, 1976, 0.45, 0.03, BELL); k.hit(0.065, 2637, 0.55, 0.085, BELL); }],
    cash:[1.0, k => { for (let i=0;i<9;i++) k.nz(i*0.032, 0.03, 2300 + i*90, 1500, 0.9, 0.55, 0.002, 0.009); for (let i=0;i<8;i++) k.hit(0.26 + i*0.045 + k.rnd()*0.02, 2100 + k.rnd()*1700, 0.16 + k.rnd()*0.16, 0.03 + k.rnd()*0.05, BELL); k.hit(0.62, 2637, 0.42, 0.075, BELL); }],
    unlock:[1.0, k => { [523,659,784,1047].forEach((f, i) => { k.tn(i*0.085, 0.45, f, f, [1,0.35,0.18,0.08], 0.34, 0.004, 0.14); k.hit(i*0.085, f*2, 0.10, 0.05, BELL); }); k.nz(0.25, 0.5, 5200, 7000, 0.8, 0.12, 0.05, 0.16); }],
    win:[1.6, k => { [[0,392],[0.13,523],[0.26,659],[0.39,784]].forEach(n => k.tn(n[0], 0.16, n[1], n[1], SAW, 0.20, 0.006, 0.16)); [523,659,784,1047].forEach(f => { k.tn(0.54, 0.95, f, f, SAW, 0.12, 0.010, 0.34, 0.004, 5.5); }); k.thud(0.54, 130, 0.5, 0.05); k.nz(0.54, 0.8, 5000, 3500, 0.7, 0.20, 0.002, 0.20); }],
    popup:[0.20, k => { k.nz(0, 0.16, 700, 3400, 1.4, 0.9, 0.02, 0.06); k.hit(0.10, 1400, 0.25, 0.018, ROD); }],
    notify:[0.55, k => { [0, 0.13].forEach((t, i) => { k.hit(t, i ? 1319 : 988, 0.6, 0.055, [1,3.9]); k.nz(t, 0.012, 2600, 0, 1, 0.3, 0.0004, 0.003); }); }],
    /* ---- police ---- */
    star_up:[0.95, k => { k.thud(0, 120, 0.9, 0.05); k.nz(0, 0.25, 1700, 500, 0.7, 0.6, 0.001, 0.05); k.tn(0.05, 0.30, 740, 1180, [1,0,0.4,0,0.2], 0.30, 0.01, 0.4); k.tn(0.36, 0.30, 740, 1240, [1,0,0.4,0,0.2], 0.28, 0.01, 0.22); }],
    star_down:[0.70, k => { k.tn(0, 0.22, 784, 700, [1,0.2], 0.4, 0.01, 0.12); k.tn(0.17, 0.40, 523, 494, [1,0.2], 0.4, 0.01, 0.14); }],
    police_radio:[1.7, k => {                /* squelch, a voice you can't quite make out, squelch */
      k.nz(0, 0.05, 2000, 0, 0.8, 0.8, 0.001, 0.05); let t = 0.10;
      while (t < 1.35){ const d = 0.07 + k.rnd()*0.10, f = 105 + k.rnd()*45, v = 420 + k.rnd()*420, w = 1100 + k.rnd()*1100, hs = [];
        for (let m=1;m<=24;m++){ const q = m*f; hs.push((0.9/(1+Math.pow((q-v)/130, 2)) + 0.6/(1+Math.pow((q-w)/190, 2)))*0.8); }
        k.tn(t, d, f*1.06, f*0.94, hs, 0.32, 0.008, 1e9); if (k.rnd() < 0.5) k.nz(t + d*0.8, 0.05, 2600, 0, 1, 0.35, 0.006, 0.03); t += d + (k.rnd() < 0.2 ? 0.10 : 0.012); }
      k.nz(0.05, 1.45, 1700, 0, 0.6, 0.10); k.nz(1.45, 0.14, 1900, 0, 0.7, 0.8, 0.001, 0.12); k.tn(1.50, 0.09, 1050, 1050, [1], 0.3, 0.004, 1e9); }],
    /* ---- gearbox ---- */
    shift_1:[0.22, k => lever(k, 0.050, 1)], shift_2:[0.22, k => lever(k, 0.062, 1.12)], shift_3:[0.22, k => lever(k, 0.042, 0.9)],
    shift_auto:[0.26, k => { k.thud(0, 135, 0.75, 0.024); k.nz(0, 0.10, 520, 260, 0.9, 0.8, 0.002, 0.022); k.nz(0.012, 0.09, 1900, 1200, 0.8, 0.16, 0.01, 0.03); k.thud(0.075, 105, 0.35, 0.022); }],
    shift_seq:[0.24, k => { k.nz(0, 0.03, 3000, 1800, 0.9, 1.0, 0.0004, 0.005); k.hit(0, 1240, 0.42, 0.014, PLATE); k.thud(0.004, 185, 0.9, 0.020); k.nz(0.018, 0.16, 4200, 2300, 0.8, 0.40, 0.004, 0.040); k.hit(0.045, 760, 0.22, 0.016, PLATE); }],
    grind:[0.50, k => { let t = 0; while (t < 0.42){ const a = (0.35 + k.rnd()*0.65)*Math.min(1, t/0.03 + 0.4)*(t > 0.33 ? 0.6 : 1); k.hit(t, 880 + k.rnd()*260, a*0.36, 0.006, PLATE); k.nz(t, 0.02, 2500 + k.rnd()*900, 0, 1.3, a*0.9, 0.0004, 0.005); t += 1/(92 - t*70 + k.rnd()*14); } }],
    handbrake:[0.42, k => { [0,0.052,0.098,0.139,0.176,0.210].forEach((t, i) => { k.hit(t, 1700 + i*70, 0.32, 0.006, PLATE); k.nz(t, 0.012, 3000, 0, 1, 0.7, 0.0003, 0.003); k.thud(t, 260, 0.2, 0.008); }); }],
    hb_drop:[0.22, k => { k.nz(0, 0.02, 2600, 0, 1, 0.6, 0.0004, 0.004); k.hit(0.03, 620, 0.35, 0.018, PLATE); k.thud(0.03, 160, 0.7, 0.022); }],
    /* ---- turbo ---- */
    bov1:[0.55, k => { k.nz(0, 0.50, 3600, 900, 0.8, 1.0, 0.004, 0.11); k.nz(0, 0.30, 1500, 500, 1.6, 0.8, 0.003, 0.07); k.tn(0, 0.24, 2500, 950, [1,0.2], 0.10, 0.004, 0.07); }],
    bov2:[0.65, k => { k.nz(0, 0.18, 2800, 1300, 0.9, 1.0, 0.003, 0.05); k.nz(0.10, 0.50, 3200, 1100, 0.8, 0.8, 0.012, 0.12); k.tn(0, 0.40, 1900, 700, [1,0.3], 0.09, 0.006, 0.10); }],
    flutter:[0.95, k => { let t = 0; for (let i=0;i<13 && t<0.86;i++){ const a = Math.exp(-i*0.13); k.nz(t, 0.05, 1500 - i*45, 850, 1.6, a*1.2, 0.0025, 0.014); k.nz(t, 0.03, 3400, 2200, 0.9, a*0.45, 0.001, 0.008); k.tn(t, 0.03, 420, 330, [1,0.5], a*0.18, 0.002, 0.012); t += 0.040 + i*0.0042; } }],
    /* ---- tyres and brakes ---- */
    tyre_chirp:[0.24, k => { k.tn(0, 0.17, 1180, 900, [1,0.5,0.25,0.1], 0.45, 0.006, 0.07, 0.02, 47); k.nz(0, 0.18, 1300, 950, 1.6, 0.9, 0.004, 0.06); }],
    brake_end:[0.75, k => { k.tn(0, 0.70, 1720, 1610, [1,0.32,0.18,0.08], 0.30, 0.16, 0.9, 0.006, 31); k.nz(0, 0.70, 1700, 0, 5, 0.5, 0.10, 0.4); }],
    /* ---- a tire bursting, bodywork folding, glass ---- */
    tire_pop:[1.1, k => { k.nz(0, 0.05, 3200, 900, 0.6, 2.2, 0.0002, 0.012); k.thud(0, 150, 1.6, 0.045); k.nz(0.004, 0.55, 1500, 380, 0.7, 1.1, 0.002, 0.13); k.nz(0.03, 0.7, 3600, 2200, 0.7, 0.32, 0.01, 0.22); for (let i=0;i<7;i++){ const t = 0.16 + i*0.115; k.thud(t, 135 + k.rnd()*50, 0.55*Math.exp(-i*0.2), 0.018); k.nz(t, 0.05, 900, 420, 0.8, 0.6*Math.exp(-i*0.2), 0.001, 0.014); } }],
    crunch:[0.95, k => { k.thud(0, 88, 1.3, 0.06); k.nz(0, 0.30, 1400, 300, 0.6, 1.5, 0.0006, 0.06); for (let i=0;i<16;i++){ const t = Math.pow(k.rnd(), 1.6)*0.5, a = 0.5*Math.exp(-t*3.5); k.hit(t, 240 + k.rnd()*620, a, 0.022, PLATE); k.nz(t, 0.04, 700 + k.rnd()*1500, 300, 0.9, a*1.5, 0.0006, 0.010); } k.hit(0.42, 1150, 0.10, 0.05, PLATE); }],
    glass:[1.2, k => { k.nz(0, 0.10, 5200, 3400, 0.6, 1.0, 0.0004, 0.022); for (let i=0;i<44;i++){ const t = Math.pow(k.rnd(), 1.7)*0.95; k.hit(t, 2300 + k.rnd()*3900, (0.10 + k.rnd()*0.22)*Math.exp(-t*2.2), 0.010 + k.rnd()*0.022, BELL); } }],
    /* ---- workshop ---- */
    ratchet:[0.62, k => { for (let i=0;i<11;i++){ const t = i*0.042 + (i > 5 ? 0.09 : 0); k.hit(t, 2150 + (i%2)*160, 0.30, 0.007, PLATE); k.nz(t, 0.012, 3600, 0, 1, 0.65, 0.0003, 0.003); } }],
    impact_gun:[0.92, k => { k.tn(0, 0.85, 190, 260, SAW, 0.09, 0.03, 1e9); k.nz(0, 0.88, 2300, 0, 0.6, 0.22, 0.02, 1e9); for (let t=0.05;t<0.80;t+=0.046){ k.hit(t, 1050 + k.rnd()*120, 0.42, 0.010, PLATE); k.thud(t, 230, 0.42, 0.008); k.nz(t, 0.02, 2700, 0, 0.9, 0.7, 0.0004, 0.005); } }],
    hammer:[0.60, k => { k.thud(0, 210, 0.8, 0.018); k.nz(0, 0.02, 3200, 0, 0.8, 0.9, 0.0003, 0.004); k.hit(0, 690, 0.45, 0.085, PLATE); k.hit(0, 2480, 0.15, 0.05, PLATE); }],
    weld:[1.2, k => { for (let t=0;t<1.12;t+=0.0100){ const a = (k.rnd() < 0.12 ? 0.2 : 0.55 + k.rnd()*0.6)*Math.min(1, t/0.03); k.nz(t, 0.014, 2400 + k.rnd()*2000, 0, 0.7, a, 0.0004, 0.004); } k.tn(0, 1.15, 100, 100, SAW, 0.10, 0.02, 1e9); for (let i=0;i<9;i++) k.nz(k.rnd()*1.05, 0.03, 1300, 0, 1, 1.0, 0.0003, 0.006); }],
    spray:[1.0, k => { k.nz(0, 0.95, 4200, 4600, 0.6, 0.5, 0.02, 1e9, "bp"); k.nz(0, 0.95, 1700, 1500, 0.9, 0.25, 0.03, 1e9); k.nz(0, 0.03, 2500, 0, 1, 0.7, 0.0005, 0.006); }],
    fluid:[1.4, k => { k.nz(0, 1.3, 900, 1300, 0.8, 0.16, 0.10, 1e9); let t = 0.05; while (t < 1.25){ const f = 330 + k.rnd()*260 + t*180; k.tn(t, 0.055, f, f*1.7, [1,0.2], 0.30 + k.rnd()*0.2, 0.006, 0.02); t += 0.045 + k.rnd()*0.06; } }],
    wash:[1.8, k => { k.nz(0, 1.75, 2600, 4200, 0.5, 0.6, 0.08, 1e9); k.nz(0.2, 1.4, 900, 1500, 0.7, 0.5, 0.25, 0.8); for (let i=0;i<26;i++){ const f = 700 + k.rnd()*1500; k.tn(0.3 + k.rnd()*1.4, 0.03, f, f*1.4, [1], 0.10, 0.002, 0.008); } }],
    jack:[1.6, k => { k.tn(0, 1.5, 118, 124, SAW, 0.20, 0.06, 1e9); k.tn(0, 1.5, 610, 660, [1,0.3], 0.07, 0.12, 1e9, 0.01, 9); k.nz(0, 1.5, 1200, 0, 0.8, 0.14, 0.06, 1e9); k.thud(1.49, 150, 0.7, 0.016); }],
    metal_drop:[0.95, k => { [0,0.21,0.35,0.44,0.50,0.54].forEach((t, i) => { const a = Math.pow(0.62, i); k.hit(t, 1180 + (i%3)*140, 0.5*a, 0.05, PLATE); k.nz(t, 0.02, 3000, 0, 0.9, 0.7*a, 0.0003, 0.004); k.thud(t, 230, 0.4*a, 0.010); }); }],
    door:[0.42, k => { k.nz(0, 0.02, 2300, 0, 1, 0.45, 0.0005, 0.005); k.hit(0, 1350, 0.12, 0.010, PLATE); k.thud(0.055, 112, 1.0, 0.040); k.nz(0.055, 0.12, 480, 230, 0.8, 1.1, 0.001, 0.022); k.hit(0.062, 640, 0.12, 0.016, PLATE); }],
    /* ---- things that happen on the road ---- */
    whoosh:[0.75, k => { k.nz(0, 0.36, 420, 1900, 1.0, 1.0, 0.13, 1e9); k.nz(0.33, 0.42, 1900, 480, 1.0, 1.0, 0.004, 0.12); }],
    rocks:[1.6, k => { for (let i=0;i<34;i++){ const t = Math.pow(k.rnd(), 0.8)*1.35, a = 0.25 + k.rnd()*0.6; k.thud(t, 120 + k.rnd()*190, a*0.55, 0.018 + k.rnd()*0.02); k.nz(t, 0.05, 700 + k.rnd()*1500, 0, 1, a, 0.0006, 0.010); } k.nz(0, 1.55, 380, 260, 0.7, 0.9, 0.15, 0.7); }],
    quack:[0.62, k => { [[0,1],[0.27,0.8]].forEach(q => { const hs = []; for (let m=1;m<=14;m++){ const f = m*285; hs.push(0.9/(1+Math.pow((f-1150)/260, 2)) + 0.5/(1+Math.pow((f-2500)/420, 2))); } k.tn(q[0], 0.17, 305, 238, hs, 0.45*q[1], 0.010, 0.10, 0.05, 63); }); }],
    plane:[4.2, k => {                       /* a small propeller plane going over: the note drops as it passes */
      const n = k.o.length; let p = 0, lo = 0;
      for (let i=0;i<n;i++){ const t = i/k.sr, x = (t-1.9)/0.55, f = 96*(1 - 0.13*x/Math.sqrt(1+x*x)), a = Math.pow(1/(1+x*x*0.35), 0.8)*Math.min(1, t/0.5)*Math.min(1, (4.2-t)/0.7); p += TAU*f/k.sr;
        let v = 0; for (let m=1;m<=11;m++) v += Math.sin(p*m + m*m*0.7)*(m === 1 ? 0.5 : 1)/Math.pow(m, 0.75); lo += 0.22*(k.rnd()*2-1 - lo);
        k.o[i] += a*(v*0.32*(1 + 0.25*Math.sin(p*0.5)) + lo*0.55*(0.6 + 0.4*Math.sin(p))); } }],
    firework:[1.5, k => {                    /* a bang, then the sparks crackle */
      k.thud(0, 125, 1.0, 0.07); k.nz(0, 0.5, 2600, 350, 0.7, 1.3, 0.0008, 0.09); k.nz(0.02, 0.8, 520, 200, 0.8, 0.9, 0.004, 0.20);
      for (let i=0;i<46;i++){ const t = 0.22 + Math.pow(k.rnd(), 1.3)*1.1; k.nz(t, 0.012, 2600 + k.rnd()*3400, 0, 0.9, (0.25 + k.rnd()*0.45)*Math.exp(-t*1.3), 0.0003, 0.003); } }],
    /* ---- browsing, three styles: s_ smooth, g_ garage hardware, r_ race computer ---- */
    s_tab:[0.12, k => { k.tn(0, 0.11, 620, 660, [1,0.18], 0.55, 0.004, 0.030); k.nz(0, 0.03, 2400, 0, 0.8, 0.12, 0.001, 0.008); }],
    s_flip:[0.30, k => { k.nz(0, 0.28, 520, 1900, 0.9, 0.85, 0.060, 0.060); k.nz(0.03, 0.22, 2600, 4200, 0.8, 0.16, 0.050, 0.050); k.tn(0.15, 0.13, 520, 520, [1,0.12], 0.32, 0.006, 0.035); }],
    s_open:[0.34, k => { k.nz(0, 0.26, 420, 2300, 0.8, 0.70, 0.070, 0.060); k.tn(0.07, 0.24, 523, 523, [1,0.15], 0.30, 0.012, 0.070); k.tn(0.13, 0.20, 784, 784, [1,0.12], 0.30, 0.012, 0.060); }],
    s_back:[0.28, k => { k.nz(0, 0.24, 1900, 420, 0.8, 0.70, 0.030, 0.060); k.tn(0.02, 0.20, 587, 440, [1,0.15], 0.34, 0.010, 0.060); }],
    s_pick:[0.26, k => { k.tn(0, 0.12, 659, 659, [1,0.2], 0.45, 0.004, 0.040); k.tn(0.06, 0.19, 988, 988, [1,0.15], 0.45, 0.005, 0.055); }],
    s_set:[0.10, k => { k.tn(0, 0.09, 440, 560, [1,0.2], 0.55, 0.003, 0.025); }],
    s_tick:[0.05, k => { k.tn(0, 0.045, 900, 860, [1,0.1], 0.5, 0.0015, 0.010); }],
    s_go:[0.60, k => { k.nz(0, 0.50, 300, 3000, 0.8, 0.95, 0.120, 0.120); k.tn(0.10, 0.45, 392, 392, [1,0.25,0.1], 0.26, 0.015, 0.13); k.tn(0.18, 0.40, 587, 587, [1,0.25,0.1], 0.26, 0.015, 0.13); k.tn(0.26, 0.33, 784, 784, [1,0.25,0.1], 0.28, 0.015, 0.12); }],
    g_tab:[0.12, k => { k.hit(0, 1650, 0.5, 0.009, PLATE); k.nz(0, 0.02, 2900, 0, 1, 0.7, 0.0003, 0.004); k.thud(0.001, 230, 0.45, 0.010); }],
    g_flip:[0.26, k => { [0,0.030,0.058,0.084].forEach((t, i) => { k.hit(t, 2150 + i*90, 0.20, 0.005, PLATE); k.nz(t, 0.010, 3200, 0, 1, 0.5, 0.0003, 0.0025); }); k.thud(0.118, 175, 0.85, 0.018); k.hit(0.118, 980, 0.40, 0.014, PLATE); k.nz(0.118, 0.03, 1800, 0, 0.9, 0.6, 0.0004, 0.006); }],
    g_open:[0.34, k => { k.nz(0, 0.16, 900, 2200, 1.2, 0.75, 0.040, 0.050); k.hit(0, 1350, 0.25, 0.008, PLATE); k.thud(0.165, 135, 0.95, 0.026); k.hit(0.165, 720, 0.36, 0.020, PLATE); k.nz(0.165, 0.05, 1500, 700, 0.8, 0.7, 0.0005, 0.010); }],
    g_back:[0.28, k => { k.nz(0, 0.13, 1900, 800, 1.2, 0.65, 0.015, 0.040); k.thud(0.12, 115, 1.0, 0.026); k.hit(0.12, 560, 0.30, 0.018, PLATE); k.nz(0.12, 0.04, 1100, 0, 0.8, 0.6, 0.0005, 0.008); }],
    g_pick:[0.24, k => { k.hit(0, 1900, 0.35, 0.007, PLATE); k.nz(0, 0.015, 3000, 0, 1, 0.6, 0.0003, 0.003); k.thud(0.055, 190, 0.85, 0.020); k.hit(0.055, 1180, 0.45, 0.028, PLATE); k.nz(0.055, 0.03, 2200, 0, 0.9, 0.7, 0.0004, 0.006); }],
    g_set:[0.11, k => { k.hit(0, 1050, 0.45, 0.008, PLATE); k.nz(0, 0.02, 2500, 0, 0.9, 0.9, 0.0003, 0.0035); k.thud(0, 310, 0.5, 0.008); }],
    g_tick:[0.05, k => { k.hit(0, 2300, 0.4, 0.004, PLATE); k.nz(0, 0.010, 3400, 0, 1, 0.6, 0.0003, 0.002); }],
    g_go:[0.55, k => { k.thud(0, 150, 0.8, 0.022); k.hit(0, 880, 0.4, 0.016, PLATE); k.nz(0.04, 0.12, 1000, 2000, 1.1, 0.5, 0.02, 0.04); k.thud(0.15, 105, 1.1, 0.040); k.hit(0.15, 620, 0.42, 0.026, PLATE); k.nz(0.15, 0.34, 2600, 700, 0.7, 0.6, 0.002, 0.080); }],
    r_tab:[0.09, k => { k.tn(0, 0.045, 1480, 1480, [1,0,0.30,0,0.12], 0.45, 0.001, 0.030); }],
    r_flip:[0.24, k => { k.tn(0, 0.16, 420, 1650, [1,0.4,0.25,0.12], 0.34, 0.004, 0.090); k.nz(0, 0.18, 1400, 5000, 1.1, 0.55, 0.010, 0.050); k.tn(0.155, 0.05, 1760, 1760, [1,0,0.3], 0.40, 0.001, 0.025); }],
    r_open:[0.32, k => { [880,1175,1760].forEach((f, i) => k.tn(i*0.055, 0.06, f, f, [1,0,0.30,0,0.12], 0.36, 0.001, 0.035)); k.nz(0, 0.28, 900, 5200, 0.9, 0.40, 0.050, 0.070); k.thud(0, 120, 0.7, 0.022); }],
    r_back:[0.24, k => { [1319,880].forEach((f, i) => k.tn(i*0.060, 0.06, f, f, [1,0,0.30,0,0.12], 0.36, 0.001, 0.035)); k.nz(0, 0.20, 3800, 800, 0.9, 0.35, 0.008, 0.060); }],
    r_pick:[0.26, k => { k.tn(0, 0.05, 1319, 1319, [1,0,0.3,0,0.12], 0.40, 0.001, 0.040); k.tn(0.06, 0.18, 1976, 1976, [1,0,0.3,0,0.12], 0.40, 0.001, 0.055); k.thud(0.06, 165, 0.6, 0.018); }],
    r_set:[0.09, k => { k.tn(0, 0.07, 990, 1320, [1,0,0.3], 0.45, 0.001, 0.028); }],
    r_tick:[0.04, k => { k.tn(0, 0.022, 2200, 2200, [1,0,0.2], 0.45, 0.0006, 0.009); }],
    r_go:[0.75, k => { [0,0.13].forEach(t => k.tn(t, 0.075, 880, 880, [1,0,0.32,0,0.16], 0.36, 0.001, 0.2)); k.tn(0.26, 0.42, 1760, 1760, [1,0,0.32,0,0.16], 0.40, 0.001, 0.16); k.nz(0.24, 0.46, 700, 5000, 0.8, 0.45, 0.06, 0.13); k.thud(0.26, 110, 0.9, 0.040); }],
    /* ---- dealership and garage ---- */
    car_in:[1.25, k => {                     /* tires roll over smooth concrete, slow down, the car settles on its springs */
      let lo = 0, w = 0; for (let i=0;i<k.o.length;i++){ const t = i/k.sr, v = Math.max(0, 1 - t/0.98); lo += (0.05 + 0.10*v)*(k.rnd()*2-1 - lo); w += TAU*(6 + 26*v)/k.sr; k.o[i] += lo*2.3*Math.pow(v, 0.7)*Math.min(1, t/0.10)*(1 + 0.22*Math.sin(w)); }
      k.tn(0.80, 0.17, 980, 860, [1,0.4,0.2], 0.10, 0.03, 0.06, 0.02, 41); k.thud(0.98, 95, 0.55, 0.030); k.nz(0.99, 0.10, 520, 380, 1.6, 0.35, 0.01, 0.03); }],
    logo_in:[1.05, k => {                    /* a heavy metal badge swings round and locks at 0.45 s */
      k.nz(0, 0.46, 380, 2100, 0.9, 0.90, 0.16, 0.30); k.nz(0.05, 0.36, 1500, 700, 1.2, 0.25, 0.10, 0.12); k.thud(0.45, 112, 1.3, 0.045); k.hit(0.45, 410, 0.55, 0.075, PLATE); k.hit(0.452, 1130, 0.26, 0.050, PLATE); k.nz(0.45, 0.06, 1700, 700, 0.8, 0.9, 0.0005, 0.009); k.hit(0.53, 1900, 0.16, 0.010, PLATE); k.thud(0.53, 210, 0.35, 0.012); }],
    neon_on:[0.55, k => {                    /* the tube catches on the third try and hums */
      [[0,0.035,0.7],[0.085,0.05,0.85],[0.19,0.34,1]].forEach(q => { k.tn(q[0], q[1], 240, 240, [1,0.8,0.55,0.45,0.35,0.28,0.2,0.16], 0.17*q[2], 0.002, 0.16); k.nz(q[0], q[1]*0.8, 4200, 0, 0.8, 0.38*q[2], 0.0008, 0.030); k.hit(q[0], 3300, 0.16*q[2], 0.006, ROD); }); }],
    paint_sweep:[0.60, k => { k.nz(0, 0.44, 2300, 4600, 0.7, 0.95, 0.045, 0.60); k.nz(0, 0.44, 900, 1700, 0.8, 0.45, 0.045, 0.60); k.tn(0.40, 0.18, 1568, 1568, [1,0.15], 0.16, 0.004, 0.05); k.hit(0.40, 2350, 0.12, 0.03, BELL); }],
    car_sold:[2.7, k => {                    /* keys, three rising chords on brass, camera flashes, people clapping */
      [0,0.06,0.10,0.17,0.21].forEach(t => k.hit(t, 3000 + k.rnd()*1700, 0.20, 0.022, ROD));
      [[0.25,[392,494,587],0.15],[0.43,[440,554,659],0.15],[0.61,[587,740,880,1175],1.05]].forEach(c => c[1].forEach(f => k.tn(c[0], c[2], f, f, SAW, 0.105, 0.012, c[2] > 1 ? 0.50 : 0.12, 0.004, 5.4))); k.thud(0.61, 118, 1.0, 0.055);
      [0.75,1.12,1.31,1.78].forEach(t => { k.nz(t, 0.05, 2600, 1500, 0.8, 0.75, 0.0004, 0.008); k.thud(t, 260, 0.35, 0.010); });
      for (let i=0;i<150;i++){ const t = 0.70 + 1.85*k.rnd(), e = Math.sin(Math.PI*(t - 0.70)/1.9); k.nz(t, 0.03, 950 + k.rnd()*1100, 0, 1.3, 0.42*e*(0.5 + k.rnd()*0.5), 0.0006, 0.007); } }],
    turntable:[1.6, k => { for (let i=0;i<k.o.length;i++){ const t = i/k.sr; k.o[i] += 0.18*(Math.sin(TAU*165*t) + 0.6*Math.sin(TAU*330*t) + 0.35*Math.sin(TAU*495*t) + 0.2*Math.sin(TAU*825*t))*(1 + 0.12*Math.sin(TAU*5*t)); } k.nz(0, 1.6, 700, 0, 0.9, 0.35); }],
    lights:[0.34, k => { k.thud(0, 170, 0.8, 0.016); k.nz(0, 0.02, 1900, 0, 0.9, 0.9, 0.0004, 0.004); k.tn(0.04, 0.28, 120, 120, SAW, 0.11, 0.04, 0.12); k.hit(0.06, 3100, 0.07, 0.03, ROD); }],
    paint:[0.48, k => { k.nz(0, 0.44, 3000, 4000, 0.7, 0.85, 0.018, 0.13); k.nz(0, 0.44, 1100, 1500, 0.8, 0.45, 0.018, 0.12); }],
    /* ---- starting ---- */
    key_turn:[0.30, k => { [0,0.018,0.040].forEach(t => { k.hit(t, 3400 + k.rnd()*900, 0.13, 0.010, ROD); }); k.hit(0.09, 1700, 0.35, 0.008, PLATE); k.nz(0.09, 0.02, 2600, 0, 1, 0.7, 0.0004, 0.004); k.hit(0.17, 1350, 0.45, 0.011, PLATE); k.thud(0.17, 240, 0.6, 0.013); k.nz(0.17, 0.02, 2200, 0, 1, 0.8, 0.0004, 0.004); }],
    start_button:[0.42, k => { k.thud(0, 210, 0.7, 0.014); k.nz(0, 0.02, 2100, 0, 0.9, 0.6, 0.0004, 0.004); k.tn(0.05, 0.14, 1047, 1047, [1,0,0.12], 0.34, 0.006, 0.12); k.tn(0.18, 0.20, 1568, 1568, [1,0,0.12], 0.34, 0.006, 0.09); }],
    ev_on:[1.0, k => { k.tn(0, 0.95, 262, 523, [1,0.3,0.12], 0.26, 0.12, 0.36); k.tn(0.10, 0.85, 392, 784, [1,0.2], 0.22, 0.14, 0.32); k.tn(0.30, 0.65, 1047, 1047, [1], 0.14, 0.08, 0.20); }],
    /* ---- the starter motor and the engine it turns (played by 24c-starting.js) ---- */
    starter_new:[1.6, k => motor(k, 540, [1,0.62,0.40,0.16,0.20], 1290, 0.10, 45, 0.16, 1900)],      /* small geared motor: a high whine */
    starter_old:[1.6, k => motor(k, 255, [1,0.75,0.70,0.50,0.42,0.28,0.24,0.16], 765, 0.10, 32.5, 0.30, 1100)],      /* straight-drive motor on an old car: a growl */
    starter_dsl:[1.6, k => motor(k, 195, [1,0.85,0.75,0.60,0.40,0.34,0.22,0.18], 975, 0.14, 24.375, 0.36, 1350)],   /* big truck motor */
    starter_in:[0.20, k => { k.thud(0, 210, 0.9, 0.012); k.hit(0, 1240, 0.35, 0.010, PLATE); k.nz(0, 0.02, 2300, 0, 0.9, 0.8, 0.0004, 0.004); k.hit(0.034, 1720, 0.42, 0.013, PLATE); k.nz(0.034, 0.03, 2900, 0, 1, 0.6, 0.0004, 0.006); }],
    starter_off:[0.55, k => { k.hit(0, 1500, 0.30, 0.010, PLATE); k.nz(0, 0.02, 2400, 0, 1, 0.5, 0.0004, 0.004); k.tn(0.01, 0.50, 620, 190, [1,0.5,0.3,0.12], 0.34, 0.004, 0.13); k.nz(0.01, 0.42, 1300, 500, 1.2, 0.35, 0.004, 0.10); }],
    crank_beat:[0.22, k => { k.thud(0, 168, 1.0, 0.026); k.nz(0, 0.16, 640, 330, 0.9, 1.0, 0.006, 0.030); k.nz(0.004, 0.06, 1700, 900, 1.0, 0.25, 0.003, 0.012); }],      /* one cylinder squeezed and let go */
    crank_beat_dsl:[0.26, k => { k.thud(0, 150, 1.1, 0.030); k.hit(0, 610, 0.30, 0.013, PLATE); k.nz(0, 0.18, 720, 300, 0.9, 1.1, 0.004, 0.034); k.nz(0, 0.03, 1900, 0, 1, 0.45, 0.0006, 0.005); }],
    crank_beat_rot:[0.24, k => { k.nz(0, 0.22, 420, 980, 1.0, 1.2, 0.030, 0.045); k.thud(0.03, 190, 0.5, 0.022); }],
    crank_leak:[0.24, k => { k.nz(0, 0.22, 2600, 1500, 0.8, 1.0, 0.012, 0.045); k.nz(0, 0.18, 900, 600, 1.1, 0.5, 0.010, 0.040); }],      /* the squeeze gets out past a ring or a valve */
    crank_gurgle:[0.30, k => { k.nz(0, 0.24, 700, 380, 1.2, 0.6, 0.010, 0.06); for (let i=0;i<7;i++){ const f = 260 + k.rnd()*240; k.tn(0.01 + i*0.030 + k.rnd()*0.012, 0.05, f, f*1.7, [1,0.2], 0.55 - i*0.05, 0.005, 0.016); } }],      /* water in the cylinder */
    crank_knock:[0.14, k => { k.thud(0, 235, 1.0, 0.014); k.hit(0, 890, 0.40, 0.011, PLATE); k.nz(0, 0.02, 1600, 0, 1, 0.6, 0.0005, 0.005); }],
    crank_clank:[0.36, k => { [0,0.042,0.071].forEach((t, i) => { const a = [1,0.6,0.35][i]; k.hit(t, [520,930,1480][i], 0.55*a, 0.034, PLATE); k.nz(t, 0.02, 2300, 0, 1, 0.8*a, 0.0004, 0.004); k.thud(t, 200, 0.7*a, 0.014); }); }],
    crank_scrape:[0.30, k => { k.nz(0, 0.28, 1900, 1300, 3.0, 1.0, 0.05, 0.09); k.tn(0, 0.28, 1130, 1010, [1,0,0.5,0,0.3], 0.16, 0.05, 0.10, 0.02, 55); }],
    crank_jam:[1.30, k => {                  /* turns a hair, hits something solid, and the motor strains against it */
      k.nz(0, 0.05, 900, 500, 0.9, 0.7, 0.004, 0.02); k.thud(0.05, 128, 1.5, 0.045); k.hit(0.05, 430, 0.65, 0.050, PLATE); k.hit(0.052, 1090, 0.35, 0.030, PLATE); k.nz(0.05, 0.05, 1900, 700, 0.8, 1.2, 0.0004, 0.008);
      k.tn(0.08, 0.95, 176, 122, SAW, 0.24, 0.02, 0.60, 0.012, 23); k.nz(0.08, 0.95, 820, 520, 1.4, 0.35, 0.03, 0.50); k.hit(1.06, 1400, 0.25, 0.010, PLATE); }],
    crank_flap:[0.12, k => { k.nz(0, 0.05, 1300, 700, 0.9, 1.2, 0.0006, 0.010); k.thud(0, 260, 0.6, 0.009); }],      /* loose end of a torn belt */
    crank_fire:[0.34, k => { k.nz(0, 0.03, 2200, 900, 0.7, 1.0, 0.0006, 0.007); k.thud(0, 142, 1.4, 0.036); k.nz(0, 0.24, 720, 280, 0.8, 1.2, 0.0015, 0.045); k.nz(0.05, 0.22, 430, 230, 1.1, 0.45, 0.01, 0.05); }],      /* one cylinder lights */
    crank_fire_dsl:[0.32, k => { k.hit(0, 760, 0.45, 0.018, PLATE); k.hit(0, 1830, 0.20, 0.010, PLATE); k.nz(0, 0.03, 2600, 1300, 0.8, 1.1, 0.0004, 0.006); k.thud(0, 134, 1.4, 0.038); k.nz(0, 0.22, 620, 260, 0.8, 1.0, 0.0015, 0.045); }],
    blink_old:[0.13, k => { k.tn(0, 0.11, 470, 390, [1,0.4,0.15], 0.8, 0.0022, 0.020); k.nz(0, 0.05, 620, 420, 0.9, 1.0, 0.0018, 0.012, "lp"); k.tn(0.020, 0.09, 330, 300, [1,0.3], 0.35, 0.003, 0.018); }],
    blink_mid:[0.09, k => { k.tn(0, 0.08, 600, 500, [1,0.35,0.1], 0.8, 0.0016, 0.012); k.nz(0, 0.04, 800, 560, 0.9, 1.0, 0.0014, 0.008, "lp"); }],
    blink_new:[0.07, k => { k.tn(0, 0.06, 780, 680, [1,0.2], 0.8, 0.0014, 0.008); k.nz(0, 0.03, 1000, 700, 0.9, 0.7, 0.0012, 0.005, "lp"); }],
    relay_click:[0.07, k => { k.hit(0, 1950, 0.50, 0.006, PLATE); k.nz(0, 0.012, 2700, 0, 1, 1.0, 0.0003, 0.003); k.thud(0, 330, 0.45, 0.007); k.hit(0.022, 1500, 0.22, 0.005, PLATE); }],
    glow_relay:[0.16, k => { k.thud(0, 240, 0.8, 0.012); k.hit(0, 1050, 0.40, 0.010, PLATE); k.nz(0, 0.02, 1900, 0, 0.9, 0.8, 0.0004, 0.004); }],
    /* ---- things that break ---- */
    engine_blow:[2.4, k => {                 /* a rod goes through the block: bang, metal, parts bouncing, a long hiss */
      k.thud(0, 78, 1.5, 0.11); k.thud(0, 165, 1.1, 0.05); k.nz(0, 0.7, 2300, 260, 0.6, 1.5, 0.0006, 0.10); k.hit(0.004, 410, 0.65, 0.07, PLATE); k.hit(0.03, 870, 0.45, 0.05, PLATE);
      for (let i=0;i<13;i++){ const t = 0.07 + Math.pow(k.rnd(), 1.2)*1.0, a = 0.42*Math.exp(-t*1.4); k.hit(t, 620 + k.rnd()*1700, a, 0.02 + k.rnd()*0.04, PLATE); k.nz(t, 0.02, 2600, 0, 1, a, 0.0004, 0.004); }
      k.nz(0.20, 2.1, 3300, 2100, 0.6, 0.42, 0.20, 0.75); }],
    belt_snap:[0.95, k => { k.tn(0, 0.26, 1050, 1720, [1,0.5,0.3,0.15], 0.24, 0.02, 1e9, 0.03, 38); k.nz(0.26, 0.10, 2700, 700, 0.8, 1.7, 0.0004, 0.014); k.thud(0.262, 190, 1.1, 0.020); [0.33,0.40,0.485,0.59,0.72].forEach((t, i) => { k.nz(t, 0.05, 1500 - i*140, 700, 1.0, 0.85*Math.pow(0.7, i), 0.0006, 0.010); k.thud(t, 210, 0.45*Math.pow(0.7, i), 0.010); }); }],
    box_break:[1.25, k => { let t = 0; while (t < 0.5){ const a = 0.5 + k.rnd()*0.5; k.hit(t, 640 + k.rnd()*620, a*0.40, 0.010, PLATE); k.nz(t, 0.02, 2100 + k.rnd()*1200, 0, 1.1, a*0.95, 0.0004, 0.005); t += 0.013 + k.rnd()*0.014 + t*0.03; } k.thud(0.52, 92, 1.5, 0.060); k.hit(0.52, 480, 0.7, 0.06, PLATE); k.nz(0.52, 0.2, 1500, 350, 0.7, 1.1, 0.0006, 0.04); [0.70,0.83,0.93,1.0].forEach((q, i) => k.hit(q, 1250 + i*210, 0.26 - i*0.05, 0.03, PLATE)); }],
    knock:[1.0, k => { for (let i=0;i<8;i++){ const t = i*0.125 + 0.004, a = i % 2 ? 0.72 : 1; k.thud(t, 255, 0.8*a, 0.011); k.hit(t, 1120, 0.34*a, 0.007, PLATE); k.nz(t, 0.018, 1500, 0, 1, 0.55*a, 0.0005, 0.005); } }],
    steam:[2.0, k => { k.nz(0, 2.0, 5600, 0, 0.7, 0.75, 0.001, 0, "lp"); k.nz(0, 2.0, 1500, 0, 1.2, 0.45); }],
    /* ---- an engine that is failing ---- */
    valve_tick:[1.0, k => { for (let i=0;i<12;i++){ const t = i/12 + 0.002, a = [1,0.55,0.8,0.5][i % 4]*(0.85 + k.rnd()*0.3); k.hit(t, 2650 + (i % 3)*160, 0.40*a, 0.0045, PLATE); k.nz(t, 0.009, 3300, 0, 1, 0.55*a, 0.0003, 0.002); } }],
    rattle:[1.6, k => { let t = 0.004; while (t < 1.55){ const a = (0.3 + k.rnd()*0.7)*(0.55 + 0.45*Math.sin(TAU*t*2.5)); k.hit(t, 780 + k.rnd()*1500, 0.34*a, 0.007 + k.rnd()*0.012, PLATE); k.nz(t, 0.012, 2300 + k.rnd()*900, 0, 1.2, 0.5*a, 0.0004, 0.003); t += 0.016 + k.rnd()*0.050; } }],
    scrape_metal:[1.6, k => { let p = 0; for (let i=0;i<k.o.length;i++){ const t = i/k.sr; p += TAU*(880 + 60*Math.sin(TAU*2.5*t) + 25*Math.sin(TAU*13.75*t))/k.sr; k.o[i] += 0.10*(Math.sin(p) + 0.6*Math.sin(p*1.59) + 0.45*Math.sin(p*2.41))*(0.55 + 0.45*Math.sin(TAU*5*t)); } k.nz(0, 1.6, 2100, 0, 1.6, 0.75); k.nz(0, 1.6, 640, 0, 1.4, 0.45); }],
    belt_chirp:[0.42, k => { [0,0.13,0.25].forEach((t, i) => k.tn(t, 0.09, 1700 - i*60, 2050 - i*70, [1,0.45,0.3,0.15], 0.34 - i*0.07, 0.008, 1e9, 0.02, 60)); }],
    cough1:[0.36, k => { k.nz(0, 0.20, 620, 260, 0.9, 1.2, 0.004, 0.040); k.thud(0, 125, 0.9, 0.034); k.nz(0.075, 0.18, 480, 230, 1.0, 0.7, 0.004, 0.035); k.nz(0, 0.05, 1900, 900, 0.8, 0.35, 0.002, 0.012); }],
    cough2:[0.48, k => { [0,0.095,0.21].forEach((t, i) => { k.nz(t, 0.12, 760 - i*120, 300, 1.0, 1.0 - i*0.22, 0.003, 0.026); k.thud(t, 150 - i*14, 0.7 - i*0.15, 0.024); }); k.nz(0.02, 0.36, 1500, 700, 0.8, 0.22, 0.03, 0.10); }],
    misfire1:[0.40, k => { k.nz(0, 0.03, 2600, 900, 0.7, 1.5, 0.0004, 0.006); k.thud(0, 170, 1.2, 0.026); k.nz(0, 0.26, 900, 300, 0.7, 1.0, 0.0008, 0.045); k.nz(0.06, 0.24, 420, 220, 1.0, 0.5, 0.01, 0.06); }],
    misfire2:[0.55, k => { [0,0.082,0.15].forEach((t, i) => { const a = [1,0.55,0.75][i]; k.nz(t, 0.03, 2900, 1100, 0.7, 1.3*a, 0.0004, 0.005); k.thud(t, 190 - i*18, 0.95*a, 0.020); k.nz(t, 0.18, 1050, 340, 0.7, 0.8*a, 0.0008, 0.032); }); }],
    /* ---- gearboxes, one for each kind (92b) ---- */
    shift_slush:[0.42, k => { k.thud(0, 74, 0.9, 0.060); k.nz(0, 0.30, 340, 180, 0.9, 0.55, 0.05, 0.10); k.thud(0.16, 96, 0.7, 0.045); k.nz(0.16, 0.05, 900, 400, 0.8, 0.25, 0.002, 0.014); }],
    shift_dct:[0.13, k => { k.nz(0, 0.02, 3100, 1700, 1.1, 0.7, 0.0004, 0.005); k.thud(0.004, 150, 0.7, 0.016); k.nz(0.022, 0.05, 1500, 700, 0.9, 0.5, 0.0006, 0.010); }],
    shift_race:[0.22, k => { k.nz(0, 0.03, 2600, 900, 0.8, 1.2, 0.0003, 0.007); k.thud(0, 118, 1.4, 0.030); k.nz(0.010, 0.10, 5200, 2600, 0.8, 0.35, 0.001, 0.030); k.thud(0.030, 210, 0.7, 0.014); k.nz(0.034, 0.03, 1700, 800, 1.0, 0.6, 0.0005, 0.008); }],
    shift_air:[0.62, k => { k.thud(0, 66, 1.2, 0.055); k.nz(0, 0.03, 900, 380, 0.8, 0.7, 0.001, 0.012); k.nz(0.09, 0.42, 4200, 1900, 0.7, 0.55, 0.012, 0.11); k.thud(0.11, 104, 0.6, 0.030); }],
    shift_iron:[0.30, k => { k.nz(0, 0.02, 1500, 700, 1.0, 0.7, 0.0006, 0.007); k.thud(0, 190, 0.6, 0.016); k.nz(0.075, 0.03, 1100, 420, 0.9, 1.0, 0.0006, 0.012); k.thud(0.078, 104, 1.3, 0.040); k.nz(0.13, 0.08, 2300, 1500, 2.2, 0.20, 0.002, 0.022); }],
    /* ---- start on the title screen: a rush of air as the car leaves at 0.42 s, the flag from 0.62 to 1.2 s ---- */
    title_start:[1.45, k => { k.nz(0, 0.55, 380, 900, 0.8, 0.45, 0.20, 0.16);          /* air and the flag, no engine and no pops */
      k.nz(0.42, 0.45, 1500, 420, 0.7, 0.8, 0.05, 0.13); k.nz(0.60, 0.62, 500, 2900, 0.8, 0.95, 0.16, 0.16); for (let i=0;i<9;i++) k.nz(0.66 + i*0.058, 0.05, 900 + i*110, 600, 1.0, 0.55, 0.006, 0.012); }],
    pothole:[0.32, k => {                    /* one wheel drops in and hits the far edge; the suspension clunks */
      k.nz(0, 0.05, 420, 260, 0.9, 0.35, 0.006, 0.014); k.thud(0.022, 118, 1.25, 0.030); k.nz(0.022, 0.12, 760, 260, 0.8, 1.15, 0.0008, 0.020); k.nz(0.022, 0.02, 2300, 0, 0.8, 0.45, 0.0004, 0.004);
      k.hit(0.060, 540, 0.34, 0.014, PLATE); k.thud(0.062, 215, 0.55, 0.016); k.nz(0.062, 0.03, 1500, 0, 1, 0.35, 0.0005, 0.005); }],
    /* ---- wipers: rubber over wet glass, the arm turning round at the end; on dry glass it judders ---- */
    wiper1:[0.62, k => { k.nz(0, 0.50, 900, 1500, 0.9, 0.75, 0.14, 1e9); k.nz(0, 0.50, 2900, 3700, 0.8, 0.22, 0.16, 1e9); k.thud(0.50, 175, 0.42, 0.014); k.nz(0.50, 0.03, 1100, 0, 1, 0.25, 0.0008, 0.006); }],
    wiper2:[0.62, k => { k.nz(0, 0.50, 1450, 820, 0.9, 0.75, 0.10, 1e9); k.nz(0, 0.50, 3500, 2700, 0.8, 0.20, 0.12, 1e9); k.thud(0.50, 150, 0.50, 0.016); k.nz(0.50, 0.03, 900, 0, 1, 0.25, 0.0008, 0.006); }],
    wiper_dry:[0.60, k => { let t = 0.04; while (t < 0.47){ const f = 640 + 260*t + k.rnd()*60; k.tn(t, 0.030, f, f*1.12, [1,0.6,0.35,0.2], 0.22 + 0.12*k.rnd(), 0.004, 0.012); t += 0.021 + k.rnd()*0.012; } k.nz(0, 0.50, 1300, 1500, 1.0, 0.30, 0.05, 1e9); k.thud(0.50, 160, 0.5, 0.015); }],
    /* ---- gas station and tow truck ---- */
    nozzle:[0.42, k => { k.hit(0, 1500, 0.30, 0.012, PLATE); k.nz(0.01, 0.12, 1700, 1100, 1.1, 0.40, 0.02, 0.04); k.thud(0.14, 185, 0.8, 0.018); k.hit(0.14, 930, 0.45, 0.022, PLATE); k.hit(0.21, 1900, 0.18, 0.010, PLATE); }],
    pump:[1.6, k => { for (let i=0;i<k.o.length;i++){ const t = i/k.sr; k.o[i] += 0.20*(Math.sin(TAU*120*t) + 0.7*Math.sin(TAU*240*t) + 0.45*Math.sin(TAU*360*t) + 0.25*Math.sin(TAU*600*t))*(1 + 0.18*Math.sin(TAU*7.5*t)); } k.nz(0, 1.6, 900, 0, 0.8, 0.50); k.nz(0, 1.6, 2600, 0, 0.8, 0.22); }],
    pump_click:[0.26, k => { k.thud(0, 270, 1.0, 0.014); k.hit(0, 1150, 0.55, 0.014, PLATE); k.nz(0, 0.02, 2400, 0, 0.9, 1.1, 0.0004, 0.004); k.nz(0.03, 0.20, 1300, 500, 0.9, 0.22, 0.01, 0.05); }],
    charge:[1.2, k => { k.tn(0, 1.2, 180, 180, [1,0.5,0.3,0.2,0.1], 0.16, 0.0001, 1e9); k.tn(0, 1.2, 1440, 1440, [1], 0.05, 0.0001, 1e9); }],
    beeper:[1.3, k => { [0, 0.65].forEach(t => k.tn(t, 0.32, 1240, 1240, [1,0.1,0.35,0.05,0.12], 0.42, 0.003, 1e9)); }],
    winch:[1.9, k => { for (let i=0;i<k.o.length;i++){ const t = i/k.sr, e = Math.min(1, t/0.15)*Math.min(1, (1.9-t)/0.2), f = 210*(0.75 + 0.25*Math.min(1, t/0.3)); let v = 0; for (let m=1;m<6;m++) v += Math.sin(TAU*f*m*t)/m; k.o[i] += 0.17*v*e*(1 + 0.3*Math.sin(TAU*23*t)); } for (let t=0.12;t<1.75;t+=0.105) k.hit(t, 1500 + k.rnd()*900, 0.15, 0.012, PLATE); k.nz(0, 1.9, 1500, 0, 0.8, 0.22, 0.1); k.thud(1.72, 100, 0.8, 0.035); k.hit(1.72, 640, 0.35, 0.03, PLATE); }],
    ufo:[2.0, k => { k.tn(0, 1.95, 392, 415, [1,0,0.3], 0.30, 0.25, 1e9, 0.10, 6.5); k.tn(0, 1.95, 98, 104, SAW, 0.18, 0.25, 1e9, 0.03, 13); k.tn(0.2, 1.6, 1180, 1560, [1], 0.08, 0.3, 1e9, 0.06, 9); }],
    bank_alarm:[2.0, k => { for (let t=0;t<1.86;t+=0.062){ k.hit(t, 1870, 0.24, 0.05, BELL); k.nz(t, 0.008, 3400, 0, 1, 0.4, 0.0003, 0.002); } }],
    car_alarm:[0.86, k => { [0,0.28,0.56].forEach(t => { [415,522].forEach(f => k.tn(t, 0.17, f, f, SAW, 0.20, 0.006, 1e9)); }); }]
  };
  /* electric motor under load: gear teeth f with harmonics hs, brushes at b, all beating slowly as the ring gear isn't quite round */
  function motor(k, f, hs, b, ba, wob, wa, nf){
    const o = k.o, sr = k.sr; for (let i=0;i<o.length;i++){ const t = i/sr, p = TAU*f*t + 0.35*Math.sin(TAU*wob*t); let v = 0; for (let m=0;m<hs.length;m++) v += hs[m]*Math.sin(p*(m+1) + m*m*0.9);
      o[i] += 0.16*v*(1 + wa*Math.sin(TAU*wob*t) + 0.12*Math.sin(TAU*8.75*t)) + ba*Math.sin(TAU*b*t)*Math.sin(TAU*b*1.5*t + 1); }
    k.nz(0, o.length/sr, nf, 0, 0.8, 0.34); k.nz(0, o.length/sr, 480, 0, 1.0, 0.30);
  }
  /* gear lever: out of one gate, across, and home against the stop */
  function lever(k, gap, f){
    k.nz(0, 0.02, 2500*f, 0, 1.1, 0.7, 0.0004, 0.004); k.hit(0, 1650*f, 0.22, 0.007, PLATE);
    k.nz(0.008, gap, 1500*f, 0, 1.2, 0.10, 0.01, 1e9);
    k.thud(gap, 178*f, 0.85, 0.017); k.hit(gap, 930*f, 0.36, 0.013, PLATE); k.nz(gap, 0.03, 2100*f, 1300, 0.9, 1.0, 0.0004, 0.006);
    k.hit(gap + 0.021, 1420*f, 0.12, 0.008, PLATE);
  }
  /* ---- loops: every layer closes on itself ---- */
  function* loop(name, sr){
    const rnd = rngOf(hash(name));
    if (/^horn_/.test(name)){
      /* [notes], first formant, second formant, wobble */
      const H = { horn_sport:[[494,622],1500,3100,0], horn_small:[[466],1700,2900,0.004], horn_old:[[233,294],780,1700,0.02], horn_air:[[185,233,311],700,1600,0.003] }[name];
      const L = sr, x = new Float32Array(L), o = new Float32Array(L);
      for (const f of H[0]) for (let m=1;m*f<Math.min(8500, sr*0.42);m++){ const a = Math.pow(m, name === "horn_old" ? -0.6 : -0.75), w = TAU*f*m/L; for (let i=0;i<L;i++) x[i] += a*Math.sin(w*i + H[3]*m*f/9*Math.sin(TAU*9*i/L) + m*m*0.4); yield; }
      for (let i=0;i<L;i++) o[i] = x[i]*0.25;
      yield* biquad(x, "bp", H[1], 1.1, sr, o, 1.0); yield* biquad(x, "bp", H[2], 1.6, sr, o, 0.7); yield* biquad(o, "lp", 5200, 0.6, sr); yield* biquad(o, "hp", 160, 0.7, sr);
      return norm(o, 0.25);
    }
    if (LIST[name]){ const k = kit(name, sr, LIST[name][0], true); LIST[name][1](k); yield; yield* biquad(k.o, "hp", 90, 0.7, sr); return norm(k.o, 0.16); }      /* a loop with a recipe above */
    const L = Math.round((name === "gravel" ? 2.6 : name === "skid" ? 2.1 : 1.6)*sr), n = new Float32Array(L), o = new Float32Array(L);
    if (name === "gravel"){                         /* stones against the arches and the floor */
      for (let i=0;i<L;i++) n[i] = (rnd()*2-1)*0.10;
      for (let c=0;c<620;c++){ const i0 = Math.floor(rnd()*L), a = Math.pow(rnd(), 3)*1.6 + 0.1, d = sr*(0.0008 + rnd()*0.003), w = TAU*(500 + Math.pow(rnd(), 1.6)*2700)/sr;
        for (let i=0;i<d*6;i++) o[(i0+i)%L] += a*0.5*Math.sin(w*i)*Math.exp(-i/d); if (c%40 === 39) yield; }
      yield* biquad(n, "bp", 900, 0.5, sr, o, 2.0); return norm(o, 0.13);
    }
    for (let i=0;i<L;i++) n[i] = rnd()*2-1;
    yield;
    if (name === "flat_loop"){                      /* a tire without air: the side slaps the road twice a turn, soft and low, over a dull rubbing */
      const N = 12; for (let i=0;i<L;i++){ const u = i/L*N % 1; n[i] *= 0.16 + 1.5*Math.exp(-u*7)*(Math.floor(i/L*N) & 1 ? 0.7 : 1); }
      yield* biquad(n, "bp", 190, 0.9, sr, o, 1.5); yield* biquad(n, "bp", 430, 1.1, sr, o, 0.9); yield* biquad(n, "bp", 980, 0.9, sr, o, 0.28); return norm(o, 0.17); }
    if (name === "rim_loop"){                       /* bare wheel on asphalt: a hard metal scrape that rings and shudders once a turn */
      const N = 14, w = [710, 1190, 1870, 2960]; for (let i=0;i<L;i++){ const u = i/L*N % 1; n[i] *= 0.45 + 0.75*Math.pow(1-u, 3) + (rnd() < 0.004 ? 2.5 : 0); }
      for (let j=0;j<w.length;j++) yield* biquad(n, "bp", w[j], j === 0 ? 5 : 8, sr, o, [1.0, 1.2, 0.9, 0.5][j]); yield* biquad(n, "bp", 3300, 0.7, sr, o, 0.35); return norm(o, 0.16); }
    /* skid: rubber dragged with the wheel stopped. Rough, low, tearing */
    const N = Math.round(118*L/sr), jit = new Float32Array(N); for (let i=0;i<N;i++) jit[i] = 0.35 + rnd()*0.65;
    for (let i=0;i<L;i++){ const p = i/L*N, k = Math.floor(p), u = p-k; n[i] *= (0.25 + jit[k%N]*Math.pow(1-u, 1.4)); }
    yield* biquad(n, "bp", 640, 1.6, sr, o, 1.3); yield* biquad(n, "bp", 1120, 2.4, sr, o, 1.0); yield* biquad(n, "bp", 2300, 1.2, sr, o, 0.28);
    return norm(o, 0.16);
  }
  function norm(o, r){ const g = r/Math.max(1e-9, rms(o)); for (let i=0;i<o.length;i++) o[i] = 0.8*Math.tanh(o[i]*g/0.8); return { data:o, rpm:0 }; }
  function* shot(name, sr){
    const d = LIST[name], k = kit(name, sr, d[0]); d[1](k); yield;
    const o = k.o; let m = 1e-9; for (const v of o) m = Math.max(m, Math.abs(v));
    /* loud in the sense of heard, not of peak: squash the spikes, then level */
    for (let i=0;i<o.length;i++) o[i] = Math.tanh(1.7*o[i]/m)/Math.tanh(1.7)*0.92;
    let l = 0; const c = Math.exp(-TAU*70/sr); let y = 0;
    for (let i=0;i<o.length;i++){ const v = o[i]; y = c*(y + v - l); l = v; o[i] = y; }           /* no rumble a phone can't play */
    const e = Math.min(o.length, Math.round(0.012*sr)); for (let i=0;i<e;i++) o[o.length-1-i] *= i/e;
    return { data:o, rpm:0 };
  }
  return (name, sr) => LOOP.test(name) ? loop(name, sr) : Object.prototype.hasOwnProperty.call(LIST, name) ? shot(name, sr) : null;
}

/* ---- playing them ---- */
/* level of each against the engine, and whether it is a menu sound (heard while paused) */
const SFX = {
  tap:[0.16,1], tick:[0.26,1], ok:[0.38,1], no:[0.36,1], buy:[0.50,1], coin:[0.30,1], cash:[0.46,1], unlock:[0.50,1], win:[0.55,1], popup:[0.26,1], notify:[0.42,1],
  star_up:[0.62,1], star_down:[0.42,1], police_radio:[0.34,1],
  shift_1:[0.52], shift_2:[0.52], shift_3:[0.52], shift_auto:[0.42], shift_seq:[0.60], grind:[0.62], handbrake:[0.42], hb_drop:[0.42],
  bov1:[0.46], bov2:[0.44], flutter:[0.56], tyre_chirp:[0.40], brake_end:[0.13], tire_pop:[0.95], crunch:[0.85], glass:[0.42],
  ratchet:[0.55,1], impact_gun:[0.60,1], hammer:[0.70,1], weld:[0.42,1], spray:[0.34,1], fluid:[0.50,1], wash:[0.40,1], jack:[0.50,1], metal_drop:[0.55,1], door:[0.65,1],
  whoosh:[0.50], rocks:[0.80], quack:[0.50], ufo:[0.40], plane:[0.55], firework:[0.70], bank_alarm:[0.34], car_alarm:[0.34],
  s_tab:[0.22,1], s_flip:[0.27,1], s_open:[0.24,1], s_back:[0.25,1], s_pick:[0.24,1], s_set:[0.24,1], s_tick:[0.13,1], s_go:[0.36,1],
  g_tab:[0.50,1], g_flip:[0.55,1], g_open:[0.56,1], g_back:[0.59,1], g_pick:[0.49,1], g_set:[0.53,1], g_tick:[0.31,1], g_go:[0.74,1],
  r_tab:[0.20,1], r_flip:[0.26,1], r_open:[0.49,1], r_back:[0.22,1], r_pick:[0.41,1], r_set:[0.19,1], r_tick:[0.13,1], r_go:[0.58,1],
  logo_in:[0.60], neon_on:[0.34], paint_sweep:[0.29,1], car_sold:[0.70,1],
  car_in:[0.42,1], lights:[0.40,1], paint:[0.30,1], key_turn:[0.55], start_button:[0.42], ev_on:[0.42],
  starter_in:[0.60], starter_off:[0.26], crank_beat:[0.62], crank_beat_dsl:[0.74], crank_beat_rot:[0.60], crank_leak:[0.34], crank_gurgle:[0.52], crank_knock:[0.62], crank_clank:[0.70], crank_scrape:[0.34],
  crank_jam:[0.95], crank_flap:[0.50], crank_fire:[0.88], crank_fire_dsl:[0.88], relay_click:[0.62], blink_old:[0.23], blink_mid:[0.25], blink_new:[0.24], glow_relay:[0.40], wiper1:[0.13], wiper2:[0.13], wiper_dry:[0.15],
  belt_chirp:[0.30], cough1:[0.80], cough2:[0.80], misfire1:[0.95], misfire2:[0.95], title_start:[0.80,1], shift_slush:[0.62], shift_dct:[0.50], shift_race:[0.72], shift_air:[0.60], shift_iron:[0.66],
  pothole:[0.85], engine_blow:[1.00], belt_snap:[0.75], box_break:[0.90], nozzle:[0.55,1], pump_click:[0.60,1], beeper:[0.26], winch:[0.50]
};
const SFX_FIRST = ["tap","ok","no","buy","coin","shift_auto","shift_1","shift_2","shift_3","shift_seq","grind","bov1","bov2","flutter","tyre_chirp","pothole","handbrake","hb_drop","cash","tick","skid","star_up","tire_pop","relay_click","blink_old","blink_mid","blink_new"];
const SFXQ = { at:{}, ui:-9, on:{} };
/* true if it plays, or will in a moment; false if the caller should use something else */
function sfx(name, o){
  const v = SFX[name]; if (!v || !AC || !A || !S.sound) return false;
  o = o || {}; const now = performance.now();
  if (now - (SFXQ.at[name] || -999) < 45) return true;          /* the same thing twice at once is one sound */
  SFXQ.at[name] = now; if (v[1] && name !== "tap") SFXQ.ui = now;
  const go = () => {
    const buf = A.smp && A.smp.buffers[name]; if (!buf || !S.sound) return false;
    const s = AC.createBufferSource(), g = AC.createGain(), t = AC.currentTime + (o.delay || 0) + 0.001; let end = g;
    s.buffer = buf; s.playbackRate.value = o.rate || 1; g.gain.value = v[0]*(o.gain === undefined ? 1 : o.gain); s.connect(g);
    if (o.pan && AC.createStereoPanner){ end = AC.createStereoPanner(); end.pan.value = clamp(o.pan, -1, 1); g.connect(end); }
    end.connect(A.fxBus); s.onended = () => end.disconnect(); s.start(t); SFXQ.on[name] = { s, g }; return true;
  };
  if (go()) return true;
  loadSample(name).then(b => { if (b && performance.now() - now < 350) go(); });
  return !!v[1] || !/^(shift|bov|flutter|grind)/.test(name);    /* these have an older sound to fall back on */
}
window.sfx = sfx;
/* cut one short */
function sfxStop(name, fade){ const v = SFXQ.on[name]; if (!v) return; delete SFXQ.on[name]; setP(v.g.gain, 0, fade/3); try{ v.s.stop(AC.currentTime + fade*1.5); }catch(e){} }

/* the car's own horn, by what kind of car it is */
const HORN = { vintage:"horn_old", classic:"horn_old", bus:"horn_air", monster:"horn_air", truck:"horn_truck", foodtruck:"horn_truck", armored:"horn_truck",
  kei:"horn_small", hatch:"horn_small", buggy:"horn_small", evhatch:"horn_small",
  supercar:"horn_sport", vanta:"horn_sport", hyperion:"horn_sport", trackhyper:"horn_sport", evhyper:"horn_sport", gt:"horn_sport", track:"horn_sport", roadster:"horn_sport", jdm:"horn_sport", luxury:"horn_sport", limo:"horn_sport" };
function honkOwn(dur){ const b = bodyDef(), st = HORN[b.style] ? b.style : b.like || b.style;   /* a variation sounds its base car's horn */ honk(dur, /^(truck|bus|foodtruck|armored|monster)$/.test(st), { name:HORN[st] || "horn_car" }); }

/* ---- called every frame while driving ---- */
function sfxLoop(key, name, gain, rate, tc){
  let v = A[key];
  if (!v){ if (gain < 0.004) return; v = A[key] = bankLoop(name, A.ambBus); if (!v) return; }
  setP(v.g.gain, gain, tc || 0.05); if (rate) setP(v.s.playbackRate, rate, 0.08);
}
function sfxDrive(E, sm, dtA, now, amb, r){
  /* wheels stopped, or dragged well past their grip: a low tearing skid under the squeal */
  const hard = !r.dirt && !r.snow, lock = (S.lockF === undefined ? clamp((r.br - 0.55)*2.2, 0, 1)*clamp((S.slip - 0.25)*2, 0, 1) : Math.max(S.lockF, S.lockR || 0)) + (S.handbrake ? 0.75 : 0)*clamp(r.spd/9, 0, 1);
  sfxLoop("skid", "skid", hard ? amb*0.50*Math.min(1, lock + r.slide*0.35)*clamp(r.spd/5, 0, 1)*(r.wet ? 0.45 : 1) : 0, 0.78 + clamp(r.spd/45, 0, 0.5), 0.045);
  { const T = !S.airborne && SMASH.tire(), over = S.wreck && S.wreck.kind === "roll" ? 0.8 : 0, bend = T && !T.soft ? T.step/4 : 0, turn = 1 + bend*0.55*Math.sin(S.distance/1.45*6.2832);      /* a bent rim growls louder and softer once a turn */
    sfxLoop("rimL", "rim_loop", amb*Math.max(over, T && !T.soft ? (0.46 + 0.24*bend)*turn : 0)*clamp(r.spd/6, 0, 1)*(r.dirt ? 0.3 : 1), (0.72 + clamp(r.spd/38, 0, 0.75))*(1 - 0.10*bend), 0.05);
    sfxLoop("flatL", "flat_loop", T && T.soft ? amb*0.62*clamp(r.spd/5, 0, 1)*(r.dirt ? 0.5 : 1) : 0, 0.55 + clamp(r.spd/16, 0, 1.6), 0.05); }
  sfxLoop("gravel", "gravel", r.dirt ? amb*0.55*clamp(r.spd/20, 0, 1)*(0.55 + r.slide*0.7) : 0, 0.85 + clamp(r.spd/50, 0, 0.5), 0.08);
  startStep(amb, now);
  sfxCar(amb, now);
  /* handbrake lever */
  if (!!S.handbrake !== !!SFXQ.hb){ SFXQ.hb = !!S.handbrake; if (amb) sfx(S.handbrake ? "handbrake" : "hb_drop"); }
  /* the last metre of a stop: now and then the pads sing */
  if (r.spd > 7) SFXQ.stop = Math.random() < 0.4 + (S.brakeHeat || 0)*0.6;
  if (amb && SFXQ.stop && !S.brakesOut && r.br > 0.25 && r.spd < 2.6 && r.spd > 0.6){ SFXQ.stop = false; sfx("brake_end", { gain:/^(truck|bus|foodtruck|van|van2)$/.test(bodyDef().style) ? 1.8 : 0.8, rate:0.8 + Math.random()*0.4 }); }
  /* police stars, and chatter on the radio during a chase */
  const st = S.chase ? Math.ceil((S.wanted || 0) - 0.001) : 0;
  if (st !== (SFXQ.stars || 0)){ sfx(st > (SFXQ.stars || 0) ? "star_up" : "star_down", { rate:1 + st*0.03 }); SFXQ.stars = st; SFXQ.talk = now + 3; }
  if (st && amb && now > (SFXQ.talk || 0)){ SFXQ.talk = now + 9 + Math.random()*9; sfx("police_radio", { rate:0.92 + Math.random()*0.2, pan:(Math.random() - 0.5)*0.5 }); }
}

/* ---- money you can hear (menu clicks are in 24b) ---- */
/* money moves through these two everywhere in the game */
(function(){
  const earn = earnMoney, spend = spendMoney; let heard = -9e9;
  earnMoney = function(n, why){ earn(n, why); const t = performance.now(); if (n > 0 && t - heard > 400){ heard = t; sfx(payOf(n) >= 800 ? "cash" : "coin"); } };
  spendMoney = function(n, what){ const paid = spend(n, what); if (n > 0) sfx(paid ? "buy" : "no"); return paid; };
})();
