/* ================================================================
   WEATHER, DRAWN. WEA (36e) says how much of everything there is.
     weaArt.sky(c, E, V)    the front over the scenery's own sky (61c)
     weaArt.road(c, E, V)   first drops, wet patches, the drying road (64)
     weaArt.shade(c, E, V)  the light the cloud takes away (64a)
     weaArt.air(c, q)       rain, snow, fog, dust, lightning (66)
   Pictures: 98t6, painted for a sky 222 px high; recoloured here for
   day, dusk and night, and cut to the size this phone draws.
   ================================================================ */
const weaArt = (() => {
  const TONE = { day:["#262e39","#2e3743","#39434f","#46515d","#56616d","#6b7681","#87919a","#a9b2b8","#cfd6d8","#eceeea"], sunset:["#241d30","#2f2539","#3e2c43","#54364c","#714351","#955453","#bb6a56","#dd8a5f","#f6b37a","#ffdca4"], night:["#05080f","#080c16","#0c111d","#111827","#172032","#1e293f","#28344d","#35435f","#475878","#61759a"] };
  const DUST = { day:["#7a5a3c","#8a6845","#9a774f","#aa875b","#b99769","#c7a779","#d4b78b","#e0c79f","#ead6b4","#f3e4c9"], sunset:["#4e2f30","#633a35","#7a473a","#925640","#a96747","#bf7a51","#d2905f","#e2a873","#efc08c","#f9d8a8"], night:["#14110f","#1b1714","#231e1a","#2c2620","#362f28","#413930","#4d443a","#5b5145","#6a5f51","#7b6f60"] };
  const toneOf = () => WEA.isNight() ? "night" : WEA.light() === "sunset" || WEA.light() === "cycle" && (PX.sunT || 0) > .38 ? "sunset" : "day";
  const raw = {}, cut = new Map(), wrap = (v, n) => ((v % n) + n) % n;
  function img(n){ const P = window.WEATHER_PICS; let i = raw[n]; if (!i && P && P[n]){ i = raw[n] = new Image(); i.src = P[n]; } return i && i.complete && i.naturalWidth ? i : null; }
  /* a picture at the size and in the light of now. One is made per frame at most, so nothing stutters */
  let made = 0;
  function pic(n, k, tone, set){
    k = Math.max(.25, Math.round(k * 8) / 8); const key = n + k + (tone || ""); let o = cut.get(key); if (o){ cut.delete(key); cut.set(key, o); return o; }
    const i = img(n); if (!i || made === PWS.PW.frame) return null; made = PWS.PW.frame;
    o = pxCanvas(Math.max(1, Math.round(i.naturalWidth * k)), Math.max(1, Math.round(i.naturalHeight * k))); const g = o.getContext("2d", { willReadFrequently:true }); g.imageSmoothingEnabled = false; g.drawImage(i, 0, 0, o.width, o.height);
    if (tone && tone !== "day"){ const D = g.getImageData(0, 0, o.width, o.height), u = new Uint32Array(D.data.buffer), M = new Map(), c = h => { const q = pwHexRgb(h); return (255 << 24 | q[2] << 16 | q[1] << 8 | q[0]) >>> 0; }; set.day.forEach((h, j) => M.set(c(h), c(set[tone][j]))); for (let j = 0; j < u.length; j++) if (u[j]) u[j] = M.get(u[j]) || u[j]; g.putImageData(D, 0, 0); }
    cut.set(key, o); if (cut.size > 26) cut.delete(cut.keys().next().value); return o;
  }

  /* ---------- the sky ---------- */
  const mul = (a, b) => a.map((v, i) => v / b[i]);
  function tint(cond){                                           /* what the gloom still has to take from this painted world */
    const G = PW_GRADE, g = WEA.gloom, at = { rain:1, nrain:1, storm:1.6, fog:9, snow:9 }[cond] || 0; if (g <= at + .02) return null;
    const next = at ? null : cond === "night" ? mul(G.nrain.m, G.night.m) : cond === "sunset" ? [.72, .77, .90] : mul(G.rain.m, (G[cond] || G.day).m), deep = mul(G.storm.m, G.rain.m), a = at ? 0 : Math.min(1, g), b = clamp((g - 1) / .6, 0, 1) * .8;
    return [0, 1, 2].map(i => Math.min(1, (at ? 1 : 1 + (next[i] - 1) * a * .92) * (1 + (deep[i] - 1) * b)));
  }
  let drift = 0, seen = 0;
  function sky(c, E, V){
    const lit = WEA.front, g = WEA.gloom, H = Math.round(E.H0), W = E.VW, k = E.H0 / 222, now = V.now, dt = clamp(now - seen, 0, .1); if (dt) seen = now; drift += dt * (3 + WEA.wind * 16) * k; if (!lit || S.mode === "tunnel" && S.inTunnel) return;
    const tone = toneOf(), base = !E.wet && E.cond !== "fog" && E.cond !== "snow", A = WEA.art, far = V.far * .02;
    if (lit === "dust"){ const a = pic("dust" + A % 2, k * .8, tone, DUST), p = WEA.dust, l = clamp(WEA.lead, 0, 1); if (a){ const x = Math.round(W * 1.02 - l * (W * 1.02 + a.width * .34) - far % 40), y = H + Math.round(8 * k) - a.height; for (let q = x; q < W; q += a.width - Math.round(340 * k * .8)) if (q > -a.width) c.drawImage(a, q === x ? 0 : Math.round(340 * k * .8), 0, a.width - (q === x ? 0 : Math.round(340 * k * .8)), a.height, q === x ? q : q + Math.round(340 * k * .8), y, a.width - (q === x ? 0 : Math.round(340 * k * .8)), a.height); } return; }
    /* thin high cloud first: the blue goes milky and grey before the front arrives */
    const T = tint(E.cond) || [1, 1, 1], sk = PX_PAL[tone === "night" ? "nrain" : "rain"].sky, cov = Math.min(1, g * 1.15);
    if (base) for (let i = 0; i < 6; i++){ const q = pwHexRgb(sk[Math.min(3, Math.round(i * .6))]).map((v, j) => Math.min(255, Math.round(v / T[j]))); c.fillStyle = "rgba(" + q.join() + "," + (cov * (.45 + .4 * sm2(WEA.lead * 1.3))).toFixed(3) + ")"; c.fillRect(-4, Math.round(H * i / 6) - (i ? 0 : 4), W + 8, Math.ceil(H / 6) + (i ? i === 5 ? 26 : 0 : 4)); }
    if (lit === "fog" || lit === "drizzle" || lit === "snow") return;
    /* the front: its edge comes in from the right, the belly follows, the torn end leaves on the left */
    const L = pic("lead" + A, k, tone, TONE), M = pic("mid" + A, k, tone, TONE), Z = pic("tail" + A, k, tone, TONE), low = lit === "storm" ? 1 : .86; if (!L || !M || !Z) return;
    const span = W + L.width * .30, x0 = Math.round(W * 1.0 - clamp(WEA.lead, 0, 1.6) * span) - Math.round(drift * .12), out = WEA.trail > 0, xT = out ? Math.round(W * 1.02 - WEA.trail * (W * 1.05 + Z.width * .72)) : 1e6;
    c.save(); c.beginPath(); c.rect(-4, -4, W + 8, H + Math.round(26 * k) + 4); c.clip(); c.globalAlpha = E.wet && E.cond !== "storm" ? .55 + .45 * Math.min(1, Math.max(0, 1.7 - WEA.lead)) * 1 : low;
    if (x0 < W + 4 && x0 > -L.width - 4) c.drawImage(L, x0, 0);
    const from = x0 + L.width, off = Math.round(drift * .5); if (from < W) for (let x = from; x < Math.min(W, xT + 4); x += M.width) if (x + M.width > -4){ const w = Math.min(M.width, xT - x); if (w > 0) c.drawImage(M, 0, 0, w, M.height, x, 0, w, M.height); }
    if (out && xT < W) c.drawImage(Z, xT, 0);
    /* rags of low cloud run under it, faster than the storm itself */
    c.globalAlpha = 1; for (let i = 0; i < 5; i++){ const s = pic("scud" + i % 4, k, tone, TONE); if (!s) continue; const x = Math.round(wrap(pxHash(i * 7.3) * 9e3 - drift * (1.6 + i * .5) - far, W + s.width * 2) - s.width); if (x > x0 + L.width * .25 && x + s.width < xT + 40) c.drawImage(s, x, Math.round((52 + pxHash(i * 3.1) * 92) * k)); }
    /* rain you can see falling far away, under the edge first */
    const hang = clamp((WEA.lead - .18) * 2.2, 0, 1) * (1 - clamp(WEA.trail * 1.3, 0, 1)) * (WEA.KIND[lit].r || 0), R = hang > .02 && pic(tone === "night" ? "rainfar_n" : "rainfar", k);
    if (R){ c.globalAlpha = Math.min(1, hang * .85); const y = H + Math.round(14 * k) - R.height, a = Math.max(-4, x0 + Math.round(L.width * .42)); for (let x = Math.floor((a + off) / R.width) * R.width - off; x < Math.min(W, xT + Z.width * .3); x += R.width){ const s0 = Math.max(0, a - x); c.drawImage(R, s0, 0, R.width - s0, R.height, x + s0, y, R.width - s0, R.height); } }
    /* the sun comes back through the holes */
    if (out && tone !== "night"){ const q = pic("rays" + (Math.floor(now / 5) & 1), k), a = clamp(WEA.trail * 2, 0, 1) * clamp((1 - WEA.trail) * 2.4, 0, 1); if (q && a > .02){ c.globalAlpha = a * (.75 + .25 * Math.sin(now * .7)); c.drawImage(q, Math.round(W * (tone === "sunset" ? .60 : .725) - q.width * .42), 0); } }
    c.restore(); bolts(c, E, k, x0, xT, L.width);
  }
  const sm2 = t => smooth(clamp(t, 0, 1));
  function bolts(c, E, k, x0, xT, lw){
    for (let i = 0; i < 8; i++) img("bolt" + i);      /* unpacked before the first strike */
    const t = S.time || 0; for (const b of WEA.bolts()){ const f = t - b.at; if (f > .42) continue; const z = clamp(1.25 - b.far * .11, .5, 1.1), p = pic("bolt" + b.v, k * z); if (!p) continue; const x = clamp(b.x * E.VW, x0 + lw * .4, xT), on = f < .07 || f > .12 && f < .22;
      if (b.inside){ c.globalAlpha = on ? .5 : .5 * Math.max(0, 1 - f / .42); c.globalCompositeOperation = "lighter"; for (let i = 4; i > 0; i--){ c.fillStyle = "rgba(120,140,190,.16)"; const r = i * 34 * k; pxDisc(c, Math.round(x), Math.round(64 * k), Math.round(r), c.fillStyle); } c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; continue; }
      c.globalAlpha = on ? 1 : Math.max(0, .45 * (1 - f / .42)); const h = Math.min(p.height, Math.round(E.H0 + 6 * k - 40 * k)); c.drawImage(p, 0, 0, p.width, h, Math.round(x - p.width / 2), Math.round(40 * k), p.width, h); c.globalAlpha = 1; }
  }
  /* on the picker's own Storm the bolts have the painted storm sky behind them */
  function still(c, q){ if (!WEA.front && S.cond === "storm" && !S.replayActive) bolts(c, { VW:q.VW, H0:q.horizon }, q.horizon / 222, 0, q.VW, 0); }

  /* ---------- the road ---------- */
  /* Wet comes as dots and goes as patches: every spot of the road has a moment when it dries. The wheel tracks go first, the
     crown next, gutters and dips last. Eight steps are painted and melt into each other. A few rows a frame. */
  const N = 8; let job = null;
  function tile(E, kind, i){
    const M = E.wetT || (E.wetT = new Map()), key = kind + i; if (M.has(key)) return M.get(key);
    if (!job || job.E !== E || job.key !== key){ if (job && job.E === E && job.at === PWS.PW.frame) return null; job = paint(E, kind, i, key); }
    if (job.at !== PWS.PW.frame){ job.at = PWS.PW.frame; const end = performance.now() + (E.hd ? 3 : 2); while (!job.done && performance.now() < end) job.row(); } if (!job.done) return null; const o = job.cv; M.set(key, o); if (M.size > 5) M.delete(M.keys().next().value); job = null; return o;
  }
  function paint(E, kind, i, key){
    const W = E.tw[4], H = E.roadH, cv = pxCanvas(W, H), g = cv.getContext("2d"), im = g.createImageData(W, H), D = im.data, w = (i + 1) / N, sk = pwHexRgb(PX_PAL[E.cond].sky[3]), dark = E.night, lanes = E.lanes.map(l => E.roadTop0 + l * E.lanePx), half = E.lanePx * .17, h = (x, y, s) => PWS.vn(x + s * 17, y + s * 9), J = { E, key, cv, y:0, at:-1, done:false };
    const edge = (x) => Math.min(1, Math.min(x, W - 1 - x) / 24);        /* any two tiles join */
    J.row = () => { const y = J.y++; let tr = 0; for (const l of lanes) for (const q of [-1, 1]) tr = Math.max(tr, 1 - Math.abs(y - (l + q * half + 1)) / (E.lanePx * .13 + 2)); tr = Math.max(0, tr); const rim = Math.max(0, 1 - Math.min(y, H - 1 - y) / (H * .10));
      for (let x = 0; x < W; x++){ let a, lum = 0; const e = edge(x), B = PWS.bay[(y & 3) << 2 | x & 3];
        if (kind === "d"){ const cx = x >> 1, cy = y >> 1, r = pxHash(cx * 3.7 + cy * 91.3), big = pxHash((x + 1 >> 2) * 5.3 + (y >> 1) * 47.1); a = r < w * w * .75 || big < w * w * .55 ? 1 : 0; if (w > .85) a = 1; }
        else { const n = .5 + (h(x / 40, y / 9, 1) - .5) * e, f = .5 + (h(x / 13, y / 3.4, 2) - .5) * e, low = .5 + (h(x / 85, y / 26, 3) - .5) * e, dry = .30 + tr * .44 - rim * .34 + (n - .5) * .62 + (f - .5) * .26 - (low - .5) * .55, d = w * 1.28 - dry; a = d > B * .16 ? Math.min(1, .55 + d * 1.6) : 0; if (d > .30) lum = Math.min(1, (d - .30) * 2.2); }
        if (!a) continue; const j = (y * W + x) * 4, s = lum ? h(x / 30, y / 1.7, 5) : 0, sheen = lum && s > .58 ? lum * (s > .70 ? .46 : .26) : 0; 
        const al = (dark ? .34 : .40) * a, A = al + sheen * (1 - al); D[j] = (8 * al + sk[0] * sheen) / A; D[j + 1] = (10 * al + sk[1] * sheen) / A; D[j + 2] = (15 * al + sk[2] * sheen) / A; D[j + 3] = Math.min(255, A * 255); }
      if (J.y >= H){ g.putImageData(im, 0, 0); J.done = true; } };
    return J;
  }
  let rising = false, last = 0;
  function road(c, E, V){
    const P = PWS.PW, w = WEA.wet * (P.prev && P.prev !== E && (P.prev.fall || P.prev.wet) ? P.mix || 0 : 1);      /* the old picture has its own wet or snowy road until it has melted away */
    if (Math.abs(w - last) > .002){ rising = w > last && WEA.rain > .02; last = w; } if (w < .015 || E.wet || E.fall || S.mode === "tunnel" && S.inTunnel) return; const dirt = PWS.biome(E, V.dist).road; if (dirt && dirt.k === "dirt") return;
    const kind = rising && w < .62 ? "d" : "p", f = (kind === "d" ? w / .62 : w) * N, a = Math.floor(f), t = f - a, lay = (o, al) => { if (!o || al < .02) return; c.globalAlpha = al; const W = 20 * V.ppm; for (let i = Math.floor(V.off / W); i * W - V.off < E.VW + 4; i++){ const x = Math.round(i * W) - V.off, n = Math.min(o.width, Math.round((i + 1) * W) - V.off - x); if (PWS.biome(E, (i + .5) * 20).road.k === "dirt") continue; if (!V.hilly) c.drawImage(o, 0, 0, n, o.height, x, E.top, n, o.height); else for (let q = 0; q < n; q += 8){ const z = Math.min(8, n - q); c.drawImage(o, q, 0, z, o.height, x + q, E.top + Math.round(V.ground((x + q + V.off) / V.ppm) - V.Y0), z, o.height); } } c.globalAlpha = 1; };
    const lo = a > 0 ? tile(E, kind, a - 1) : null, hi = a < N ? tile(E, kind, a) : null; lay(lo, hi ? 1 - t * .9 : 1); lay(hi, lo || a === 0 ? t : 1);
    /* a warm road breathes steam when the sun is back on it */
    const s = WEA.steam; if (s > .03){ const h = E.bot - E.top; c.fillStyle = E.night ? "rgba(120,136,160,.10)" : "rgba(244,246,244,.12)"; for (let i = 0; i < 16; i++){ const life = (V.now * (.10 + pxHash(i) * .06) + pxHash(i * 3.1)) % 1, x = wrap(pxHash(i * 7.7) * 5e3 - V.scroll + V.now * 9, E.VW + 160) - 80, y = E.top + h * (.10 + pxHash(i * 5.9) * .85) - life * 26 * E.z, l = (34 + 46 * pxHash(i * 9)) * E.z * (.6 + life); c.globalAlpha = s * Math.sin(life * Math.PI); for (let q = 0; q < 4; q++) c.fillRect(Math.round(x + Math.sin(V.now * 1.3 + i + q) * 5 + q * 5), Math.round(y - q * 3 * E.z), Math.round(l - q * 9), Math.ceil(3 * E.z)); } c.globalAlpha = 1; }
  }

  /* ---------- the light ---------- */
  function shade(c, E, V){
    if (S.inTunnel) return; const d = WEA.dust, W = PWS.PW, old = W.prev; let T = tint(E.cond);
    if (old && old !== E){ const a = tint(old.cond) || [1, 1, 1], b = T || [1, 1, 1], m = W.mix || 0; T = a.map((v, i) => v + (b[i] - v) * m); }      /* while one painted world melts into the next, so does what the cloud takes from each */
    if (T){ c.globalCompositeOperation = "multiply"; c.fillStyle = "rgb(" + T.map(v => Math.round(v * 255)).join() + ")"; c.fillRect(-8, -8, E.VW + 16, E.VH + 16); c.globalCompositeOperation = "source-over"; }
    if (d > .02){ const q = pwHexRgb(DUST[toneOf()][5]).join(); for (let i = 0; i < 8; i++){ const y0 = E.H0 * .25 + (E.VH - E.H0 * .25) * i / 8; c.fillStyle = "rgba(" + q + "," + (d * (.60 - i * .04)).toFixed(3) + ")"; c.fillRect(-8, i ? Math.round(y0) : -8, E.VW + 16, Math.ceil(E.VH / 8) + (i ? 1 : Math.round(E.H0 * .25) + 8)); } }
  }

  /* ---------- the air ---------- */
  let fx = 0, fy = 0;
  function air(c, q){
    const { VW, VH, horizon, roadY0, ppm, now, dt, roofed, cond, night } = q, home = q.home, rain = roofed ? 0 : home ? { rain:.6, storm:1, nrain:.6 }[cond] || 0 : WEA.rain, snow = roofed ? 0 : home ? cond === "snow" ? .75 : 0 : WEA.snow, wind = home ? .2 : WEA.wind, run = S.uiPaused && !home ? 0 : dt;      /* on the start screen the weather stands still, so what falls there goes by the picture */
    still(c, q); if (roofed) return;
    const airV = (S.speed || 0) * ppm * .45, rt = roadY0 - q.top; fx += run * (40 + wind * 120 + airV); fy += run; if (fx > 1e6) fx -= 1e6;
    if (rain > .01){
      const slant = Math.min(5.5, .6 + wind * 2.2 + Math.abs(S.speed || 0) * .07), k = Math.pow(rain, .8);
      for (let L = 0; L < 3; L++){ const n = Math.round([90, 110, 34][L] * k * (L === 2 ? rain : 1)), v = [380, 620, 860][L], len = [4, 8, 14][L] * (.7 + .4 * rain); if (!n) continue; c.fillStyle = (night ? ["rgba(140,160,196,.22)", "rgba(168,188,220,.36)", "rgba(190,206,234,.34)"] : ["rgba(196,212,224,.26)", "rgba(214,228,238,.42)", "rgba(226,238,246,.40)"])[L]; c.beginPath();
        for (let i = 0; i < n; i++){ const p = i + L * 200, y = wrap(pxHash(p * 13) * VH + fy * v, VH + 24) - 14, x = wrap(pxHash(p * 7) * VW - fx * (.5 + L * .4) - y * slant * .18, VW + 24) - 12; c.rect(Math.round(x), Math.round(y), 1, len); c.rect(Math.round(x - slant * .5), Math.round(y + len), 1, len); if (L === 2) c.rect(Math.round(x - slant), Math.round(y + len * 2), 1, len * .6); } c.fill(); }
      c.fillStyle = night ? "rgba(168,186,216,.34)" : "rgba(224,236,243,.42)"; c.beginPath();      /* each drop that hits the road throws up a small crown */
      for (let i = 0, n = Math.round(56 * k); i < n; i++){ const t = now * 5 + i * .37, s = Math.floor(t), f = t - s, u = pxHash(s * 1.7 + i * 5), x = wrap(pxHash(s * 3.1 + i) * VW - f * airV * .4, VW), y = rt + 5 + u * (q.top + q.bot - 10), b = u > .6 ? 1 : 0; if (f < .3) c.rect(Math.round(x), Math.round(y), 2 + b, 1); else if (f < .7){ c.rect(Math.round(x - 2 - b), Math.round(y - 1 - b), 1, 1 + b); c.rect(Math.round(x + 3 + b), Math.round(y - 1 - b), 1, 1 + b); } }
      c.fill();
    }
    if (snow > .01) for (let L = 0; L < 3; L++){ const z = L + 1, v = 26 + L * 22; c.fillStyle = (night ? ["rgba(178,192,220,.45)", "rgba(200,212,236,.6)", "rgba(222,230,246,.7)"] : ["rgba(255,255,255,.55)", "rgba(255,255,255,.75)", "rgba(255,255,255,.85)"])[L]; c.beginPath();
      for (let i = 0, n = Math.round((52 - L * 14) * Math.min(1.5, snow * 1.33)); i < n; i++){ const p = i + L * 90; c.rect(Math.round(wrap(pxHash(p * 7) * VW + Math.sin(now * .9 + p) * 9 - fx * (.25 + L * .25), VW + 8) - 4), Math.round(wrap(pxHash(p * 13) * VH + fy * v, VH + 8) - 4), z, z); } c.fill(); }
    const fog = home ? +(cond === "fog") : WEA.fog; if (fog > .01){ const top = horizon * .35; for (let i = 0; i < 9; i++){ const y = top + (rt - top) * i / 9; c.fillStyle = "rgba(208,217,218," + (fog * (.10 + Math.sin(i / 9 * 3.1) * .13)).toFixed(3) + ")"; c.fillRect(-4, Math.round(y), VW + 8, Math.ceil((rt - top) / 9)); }
      c.fillStyle = "rgba(216,224,225," + (.10 * fog).toFixed(3) + ")"; c.fillRect(-4, Math.round(rt), VW + 8, VH - Math.round(rt)); c.globalAlpha = fog;
      for (let i = 0; i < 7; i++){ const w = 190 + pxHash(i * 5) * 200, x = wrap(pxHash(i * 3) * 1400 - now * (9 + i * 2) - PX.scrollPx * (.15 + i * .07), VW + w * 2) - w, y = horizon + (rt - horizon) * (.1 + pxHash(i * 9) * 1.1); c.fillStyle = "rgba(222,229,229,.13)"; for (let s = 0; s < 4; s++) c.fillRect(Math.round(x + s * 17), Math.round(y - s * 4), Math.round(w - s * 34), 4 + (s ? 0 : 5)); } c.globalAlpha = 1; }
    const dust = WEA.dust; if (dust > .02){ c.fillStyle = "rgba(" + pwHexRgb(DUST[toneOf()][7]).join() + "," + (.34 * dust).toFixed(3) + ")"; c.beginPath(); for (let i = 0; i < 70 * dust; i++){ const l = 8 + i % 5 * 7, x = wrap(pxHash(i * 7) * VW - fx * (1.2 + (i % 4) * .4), VW + 60) - 40; c.rect(Math.round(x), Math.round(horizon * .5 + pxHash(i * 13) * (VH - horizon * .5) + Math.sin(now * 2 + i) * 3), l, 1); } c.fill();
      for (let i = 0; i < 4; i++){ const w = VW * (.3 + pxHash(i * 5) * .3), x = wrap(pxHash(i * 11) * 3e3 - fx * (.8 + i * .2), VW + w * 2) - w; c.fillStyle = "rgba(" + pwHexRgb(DUST[toneOf()][6]).join() + "," + (.10 * dust).toFixed(3) + ")"; for (let s = 0; s < 5; s++) c.fillRect(Math.round(x + s * w * .07), Math.round(horizon * .7 + i * 26 - s * 9), Math.round(w * (1 - s * .14)), 9 + (s ? 0 : 30)); } }
    if (WEA.wind > .45 && !rain && S.mode !== "desert"){ c.fillStyle = night ? "rgba(70,78,60,.8)" : "rgba(108,104,58,.85)"; for (let i = 0; i < 14 * (wind - .3); i++){ const x = wrap(pxHash(i * 7) * VW - fx * (1.1 + i % 3 * .3), VW + 20) - 10, y = rt - 26 + pxHash(i * 5) * (VH - rt) * .8 + Math.sin(now * 5 + i * 2) * 9; c.fillRect(Math.round(x), Math.round(y), 2 + (Math.sin(now * 9 + i) > 0 ? 1 : 0), 1 + (i & 1)); } }      /* the gust before the rain picks things up */
    const fl = WEA.flash; if (fl > .02){ c.fillStyle = "rgba(226,236,255," + (.24 * fl).toFixed(3) + ")"; c.fillRect(-4, -4, VW + 8, VH + 8); }
  }
  return { sky, road, shade, air, tint, tone:toneOf, img };
})();
