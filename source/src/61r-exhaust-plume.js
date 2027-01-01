/* ================================================================
   Everything that leaves an exhaust is one cloud: fumes, the breath of
   a cold engine, smoke of a fault, the puff of a pop, fire.
   The cloud is made of small parcels of gas. Each has a heat and some
   soot. Cold ones are fumes. Hot ones burn, and what is left of them
   when they have burnt is smoke again, that slows down, swells, climbs
   and thins out behind the car. A pop throws hot gas into the fumes
   that hang there, and those catch fire with it.
   So there is no picture of a flame: heat makes the color, dot by dot.
     PLUME.pop(g, shot)        EXF tells it about every pop. shot = the flame, if it has one
     PLUME.fume(v, life, col, size, climb)   one breath of fumes
     PLUME.frame(c, hero, L, dt, e)          once a frame: move, burn, draw. e = { spd, ppm, dark }
     PLUME.glow()              0..1, the light the fire gives right now
     PLUME.stage()             a cloud of its own for a car that is not the player's
   ================================================================ */
const PLUME = window.PLUME = (function(){
  const R = Math.random, NZ = 64, noise = (() => { const a = new Float32Array(NZ*NZ), g = n => { const v = []; for (let i = 0; i < n*n; i++) v.push(pxHash(i*7.13 + n*3.7)); return (x, y) => { x *= n/NZ; y *= n/NZ; const i = Math.floor(x), j = Math.floor(y), s = x - i, t = y - j, u = s*s*(3 - 2*s), w = t*t*(3 - 2*t), p = (a, b) => v[(b % n)*n + a % n]; return (p(i, j)*(1 - u) + p(i + 1, j)*u)*(1 - w) + (p(i, j + 1)*(1 - u) + p(i + 1, j + 1)*u)*w; }; }, A = g(8), B = g(16), C = g(32); for (let y = 0; y < NZ; y++) for (let x = 0; x < NZ; x++) a[y*NZ + x] = A(x, y)*.45 + B(x, y)*.35 + C(x, y)*.20; return a; })();
  /* heat to color, coolest first: [from this heat, r, g, b, how solid] */
  const RAMP = [[.10, 74, 26, 16, .30], [.17, 132, 38, 16, .62], [.27, 196, 58, 16, .85], [.42, 240, 96, 20, .95], [.66, 255, 144, 34, 1], [1.02, 255, 192, 74, 1], [1.55, 255, 228, 142, 1], [2.3, 255, 247, 218, 1]],
    BLUE = [[.10, 30, 40, 110, .22], [.17, 40, 66, 190, .45], [.27, 58, 104, 240, .70], [.42, 92, 146, 255, .85], [.66, 134, 180, 255, .95], [1.02, 178, 210, 255, 1], [1.55, 214, 232, 255, 1], [2.3, 244, 249, 255, 1]];
  const HOW = {      /* speed, spread, how wide, how fast it burns, soot, bursts */
    lick:  { v:1.00, a:.13, w:1.00, t:1.00, s:.8, n:1 }, spear: { v:1.35, a:.045, w:.66, t:.85, s:.35, n:1 }, ball: { v:.62, a:.36, w:1.25, t:.98, s:2.0, n:1 },
    spit:  { v:.95, a:.15, w:.90, t:.80, s:.7, n:3 }, knots: { v:1.20, a:.07, w:.82, t:.95, s:.6, n:2 } };
  const rgbOf = {}, col = s => rgbOf[s] || (rgbOf[s] = (s.match(/\d+/g) || [170, 174, 182]).slice(0, 3).map(Number));

  function stage(){
    let P = [], jets = [], queue = [], breath = [], hot = 0, hx = 0, hy = 0, cv = null, cx = null, im = null, buf = null, tm = 0;
    const add = p => { if (P.length > 230) P.splice(0, P.length - 230); P.push(p); };
    function pop(g, f, why, m){ queue.push({ g, f, m:m || { puff:1, fv:1, fs:1, c:[142, 146, 154] } }); if (queue.length > 6) queue.shift(); }
    function fume(v, life, c, size, climb, d, t){ c = col(c); breath.push({ v, life, c:t ? c.map((q, i) => q*.55 + t[i]*.45) : c, size, climb, d:d || 1 }); if (breath.length > 24) breath.shift(); }
    const tip = (hero, i) => { const e = hero.ex || []; if (!e.length) return null; const q = e[i === undefined ? Math.floor(R()*e.length) : i % e.length], n = Math.hypot(q[2], q[3]) || 1; return { x:q[0], y:q[1], a:q[2]/n, b:q[3]/n }; };

    function step(hero, L, dt, e){
      const tips = (hero.ex || []).length; tm += dt; if (!tips) queue.length = breath.length = 0;
      /* fumes */
      for (const b of breath){ const o = tip(hero), q = b.v*(1 + .6*R()); add({ x:o.x + o.a*2, y:o.y + o.b*2, vx:o.a*q, vy:o.b*q - 3 - (b.climb ? 8 + 14*R() : 0), r:b.size*(1.0 + .5*R()), gr:b.climb ? 9 : 6, T:0, d:(b.climb ? 1.05 : .80)*b.d, c:b.c, life:b.life, max:b.life, k:2.2, s:R()*99 }); } breath.length = 0;
      /* pops */
      for (const q of queue){ const f = q.f, m = q.m;
        for (let i = 0, n = Math.round((3 + 7*Math.min(1.3, q.g))*m.puff); i < n; i++){ const o = tip(hero), v = L*(.5 + 1.5*q.g*R())*(.5 + .5*m.fv), w = (R() - .5)*.5; add({ x:o.x, y:o.y, vx:(o.a - o.b*w)*v, vy:(o.b + o.a*w)*v - 4, r:L*(.012 + .012*R())*m.fs, gr:L*.085*m.fs, T:0, d:.60 + .35*Math.min(1, q.g), c:f && f.pal === "soot" && !f.smoke ? [70, 66, 66] : m.c, life:.45 + .6*R(), max:1.05, k:7, s:R()*99 }); }
        if (!f) continue; const H = HOW[f.kind] || HOW.lick;
        for (let i = 0; i < tips; i++){ const part = f.one < .28 ? (i % 2 ? 0 : 1) : f.one > .84 ? (i % 2 ? 1 : .55) : i ? .8 : 1; if (!part) continue; const len = Math.min(L*.62, L*(.045 + .30*Math.min(f.k, 1.1) + .16*Math.max(0, f.k - 1.1))*f.ln*Math.sqrt(part));
          for (let b = 0; b < H.n; b++) jets.push({ i, H, f, len:len*(1 - .16*b), wait:b*(.045 + .03*R()) + (i ? .03*R() : 0), t:0, end:(.045 + .030*f.k)*(H.n > 1 ? .55 : 1), n:Math.max(4, Math.round((7 + 40*Math.min(1, f.k) + 14*Math.max(0, f.k - 1))*part/Math.sqrt(H.n))), out:0, bend:(R() - .5)*.5, s:R()*9 }); }
        /* the fumes that hang around the pipe catch fire too */
        for (const p of P) if (p.T < .2 && p.d > .2){ const o = tip(hero, 0), far = Math.hypot(p.x - o.x, p.y - o.y); if (far < L*(.10 + .16*f.k) && R() < .75){ p.T = (.55 + .5*R())*(1 - far/(L*(.2 + .3*f.k))); p.cool = .10 + .10*R(); p.c = [96, 90, 88]; } } }
      queue.length = 0;
      /* burning gas on its way out. Short steps in between, so a slow phone gets a jet as well and no lumps */
      for (const j of jets){ if ((j.wait -= dt) > 0) continue; const o = tip(hero, j.i); if (!o){ j.t = 9; continue; } j.t += dt; const want = Math.min(j.n, Math.ceil(j.n*j.t/j.end)), H = j.H, f = j.f;
        for (; j.out < want; j.out++){ const u = j.out/j.n; if (f.tear && Math.sin(u*17 + j.s) > 1 - 1.5*f.tear) continue; const small = Math.min(1, .42 + .75*f.k), back = R()*Math.min(dt, .03), w = (R() + R() - 1)*H.a*(1 + .5*f.fat)*(f.a || 1) + (f.kind === "lick" ? Math.sin(tm*38 + j.s)*.08 + j.bend*.12 : 0), v = j.len*12*H.v*(f.v || 1)*(.30 + .95*R())*(1 - .35*u), a = o.a - o.b*w, b = o.b + o.a*w, burn = (.070 + .034*f.k)*H.t*(.6 + .8*R());
          add({ x:o.x + a*v*back, y:o.y + b*v*back, vx:a*v, vy:b*v, r:L*(.0085 + .005*R())*H.w*(.8 + .35*f.fat)*small, gr:L*(.085 + .04*f.k)*H.w*small, T:1.25 - .3*u, cool:burn, d:.0, soot:H.s*(f.dirt || 1)*(f.pal === "soot" ? 1.0 : f.pal === "blue" ? .3 : 1)*(.34 + .34*R()), c:f.smoke || (f.pal === "soot" ? [40, 37, 38] : [92, 90, 92]), b:f.pal === "blue" ? 1 : f.pal === "violet" ? .08 : 0, root:.022 + .02*f.blue + (f.pal === "violet" ? .035 : 0), life:.75 + .85*R(), max:1.6, k:12, s:R()*99, age:back }); } }
      jets = jets.filter(j => j.t < j.end + .001 || j.out < j.n && j.t < 1);
      /* let it all fly, cool and swell */
      const wind = -(e.spd || 0)*(e.ppm || 0)*.55; hot = hx = hy = 0; let hw = 0;
      for (let i = P.length - 1; i >= 0; i--){ const p = P[i]; p.life -= dt; if (p.life <= 0){ P.splice(i, 1); continue; } p.age = (p.age || 0) + dt;
        const drag = Math.exp(-p.k*dt), grip = 1 - Math.exp(-(p.T > .25 ? 3.2 : 5)*dt); p.vx = p.vx*drag; p.vy = p.vy*drag - (p.T*150 + 9)*dt; p.wx = (p.wx || 0) + (wind - (p.wx || 0))*grip; p.x += (p.vx + p.wx)*dt; p.y += p.vy*dt; p.r += p.gr*dt*(p.T > .3 ? 1 : .55);
        if (p.T > 0){ const was = p.T; p.T *= Math.exp(-dt/(p.cool || .1)); if (p.T < .04) p.T = 0; if (p.soot) p.d = Math.min(p.soot, p.d + (was - p.T)*p.soot*1.3); const q = p.T > .22 ? p.T : 0; hot += q; hx += p.x*q; hy += p.y*q; hw += q; } }
      if (hw){ hx /= hw; hy /= hw; }
    }

    function draw(c, L, e){
      if (!P.length) return; const fine = PX.fine || 1; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of P){ const r = p.r*1.7 + 2; if (p.x - r < x0) x0 = p.x - r; if (p.x + r > x1) x1 = p.x + r; if (p.y - r < y0) y0 = p.y - r; if (p.y + r > y1) y1 = p.y + r; }
      x0 = Math.floor(Math.max(x0, -4)); y0 = Math.floor(y0); x1 = Math.ceil(x1); y1 = Math.ceil(y1); if (x1 - x0 < 2 || y1 - y0 < 2) return; let D = fine > 1 && (PX.coarse || 0) < 2 && (x1 - x0)*(y1 - y0)*4 < 60000 ? 2 : 1; const W = Math.min(700, (x1 - x0)*D), H = Math.min(420, (y1 - y0)*D), N = W*H;
      if (!cv){ cv = document.createElement("canvas"); cx = cv.getContext("2d"); } if (cv.width < W || cv.height < H){ cv.width = Math.max(cv.width, W + 31 & ~31); cv.height = Math.max(cv.height, H + 31 & ~31); }
      if (!buf || buf.length < N*6) buf = new Float32Array(Math.ceil(N*6*1.4)); buf.fill(0, 0, N*6);
      for (const p of P){ const r = p.r*1.7*D, X = (p.x - x0)*D, Y = (p.y - y0)*D, i0 = Math.max(0, Math.ceil(X - r)), i1 = Math.min(W - 1, Math.floor(X + r)), j0 = Math.max(0, Math.ceil(Y - r)), j1 = Math.min(H - 1, Math.floor(Y + r)), rr = 1/(r*r || 1), fade = Math.min(1, p.life/(p.max*.7)), d = p.d*fade, h = p.T > .05 ? p.T*p.T*.62 : 0, bl = h*Math.max(p.b || 0, p.age < (p.root || 0) ? .85 : 0);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++){ let w = 1 - ((i - X)*(i - X) + (j - Y)*(j - Y))*rr; if (w <= 0) continue; w *= w; const q = (j*W + i)*6, m = d*w; buf[q] += m; buf[q + 1] += h*w; buf[q + 2] += bl*w; buf[q + 3] += p.c[0]*m; buf[q + 4] += p.c[1]*m; buf[q + 5] += p.c[2]*m; } }
      if (!im || im.width < W || im.height < H) im = cx.createImageData(cv.width, cv.height); const O = im.data, skip = (im.width - W)*4, G = Math.min(1.4, hot*.10), GR = 1/Math.pow(L*(.20 + .10*G), 2), amb = 1 - .62*(e.dark || 0), fx = Math.floor(tm*120), fy = Math.floor(tm*26), sx = Math.floor(tm*16);
      for (let j = 0, q = 0, o = 0; j < H; j++, o += skip) for (let i = 0; i < W; i++, q += 6, o += 4){ const den = buf[q], hh = buf[q + 1]; O[o + 3] = 0; if (den < .012 && hh < .05) continue; const u = i*3/D | 0, v = j*3/D | 0;
        let r = 0, g = 0, b = 0, a = 0;
        if (den > .012){ const n = noise[((v + (sx >> 1)) & 63)*NZ + (u + sx & 63)], dd = den*(.35 + 1.3*n); a = 1 - Math.exp(-dd*1.25); a = Math.round(a*9)/9*.86; if (a > .03){ const X = x0 + i/D - hx, Y = y0 + j/D - hy, lit = G > .02 ? G/(1 + (X*X + Y*Y)*GR*1.6) : 0, sh = (.86 + .28*n)*amb/den; r = Math.min(255, buf[q + 3]*sh + 190*lit); g = Math.min(255, buf[q + 4]*sh + 92*lit); b = Math.min(255, buf[q + 5]*sh + 34*lit); } else a = 0; }
        if (hh > .05){ const n = noise[((j*4.4/D | 0) + fy & 63)*NZ + ((i*1.5/D | 0) + fx & 63)], n2 = noise[((j*2.1/D | 0) + 31 & 63)*NZ + ((i*.8/D | 0) + (fx >> 1) & 63)], t = hh*(.06 + 3.6*n*n2 + .5*n); if (t > RAMP[0][0]){ let k = 0; while (k < 7 && t > RAMP[k + 1][0]) k++; const A = RAMP[k], B = BLUE[k], m = Math.min(1, buf[q + 2]/hh*1.15), s = A[4]*(1 - m) + B[4]*m, back = a*(1 - s), sum = s + back; r = ((A[1]*(1 - m) + B[1]*m)*s + r*back)/sum; g = ((A[2]*(1 - m) + B[2]*m)*s + g*back)/sum; b = ((A[3]*(1 - m) + B[3]*m)*s + b*back)/sum; a = sum; } }
        O[o] = r; O[o + 1] = g; O[o + 2] = b; O[o + 3] = a*255; }
      cx.putImageData(im, 0, 0, 0, 0, W, H); const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(cv, 0, 0, W, H, x0, y0, W/D, H/D); c.imageSmoothingEnabled = sm;
      /* the air around the fire glows a little */
      if (G > .04){ const r = L*(.22 + .16*G), g = c.createRadialGradient(hx, hy, 0, hx, hy, r), op = c.globalCompositeOperation, k = Math.min(.42, G*.36)*(.55 + .45*(e.dark || 0)); g.addColorStop(0, "rgba(255,150,62," + k.toFixed(3) + ")"); g.addColorStop(.45, "rgba(255,110,34," + (k*.35).toFixed(3) + ")"); g.addColorStop(1, "rgba(255,90,20,0)"); c.globalCompositeOperation = "lighter"; c.fillStyle = g; c.fillRect(hx - r, hy - r, r*2, r*2); c.globalCompositeOperation = op; }
    }
    return { pop, fume, step, draw, frame:(c, hero, L, dt, e) => { step(hero, L, dt, e); draw(c, L, e); }, glow:() => clamp(hot*.085, 0, 1), clear:() => { P = []; jets = []; queue = []; breath = []; hot = 0; }, count:() => P.length };
  }
  /* your own car: the fumes go through the muffler that is on it (EXF.muff, 45c). An open pipe lets them out in the beat of the engine */
  const mine = stage(), raw = mine.fume;
  return Object.assign(mine, { stage, fume(v, life, c, size, climb, thick){
    const m = typeof EXF === "object" ? EXF.muff() : null; if (!m) return raw(v, life, c, size, climb); let d = m.fd; const rv = S.rpm/eng().redline;
    if (m.beat && !climb){ const b = Math.sin((S.time || 0)*(16 + 46*rv)); if (b < -.1 && R() < m.beat) return; d *= 1 + .45*m.beat*b; }
    if (climb) raw(v*(.6 + .4*m.fv), life, c, size*(.65 + .35*m.fs), true, (.7 + .3*m.fd)*(thick || 1)); else raw(v*m.fv, life*m.fl, c, size*m.fs, false, d, m.tint);
  } });
})();
