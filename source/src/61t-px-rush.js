/* ================================================================
   RUSH: speed you can see and hear, with the camera as close as ever.
   Everything here is worked out from how fast you really go.
     Blur   a camera that follows your car stays open for 1/125 s. What
            stands still smears by the metres you cover in that time: the
            hills hardly, the houses a little, the road and the lamps a lot.
     Air    pushes with the square of the speed. It shakes the camera from
            about 80 mph, more behind a tall square car than a low one.
     Seams  joints and tar strips in the road. Both axles feel each one.
     Lead   on the gas the car gains a little on the camera, on the brakes
            the camera catches up. The distance itself never changes.
   62 calls frame(), 61c layer() and ground(), 64 and 64a close the layer,
   65 back(), body() and air(), 61j streak(), 20 sound(). Quality steps
   down by itself on a phone that cannot keep up.
   ================================================================ */
const RUSH = window.RUSH = (function(){
  let still = false; try{ still = matchMedia("(prefers-reduced-motion:reduce)").matches; }catch(e){}
  const st = { q:2, d:0, air:0, v:0, a:0, x:0, y:0, by:0, bp:0, on:false, lag:0, seat:0 }, A1 = document.createElement("canvas"), A2 = document.createElement("canvas");
  let vWas = 0, distWas = 0, mode = "", N = null, main = null, kick = 0, kv = 0, tilt = 0, tv = 0, bits = [], due = 0;
  const nz = (t, s) => pwLite(t, s) * 2 - 1, pwLite = (t, s) => { const i = Math.floor(t), u = t - i, f = u * u * (3 - 2 * u), a = pxHash(i * 3.17 + s * 71.3), b = pxHash((i + 1) * 3.17 + s * 71.3); return a + (b - a) * f; };
  const me = () => BODIES[S.bodyIdx] || {}, square = () => clamp(((me().cdF || 1) - 0.85) / 0.6, 0, 1), open = () => { const b = me(), s = C3[b.style] || {}; return S.topDown || s.open || !s.cab ? 1 : 0; };

  /* ---- joints in the road, at the same metre for the eye, the car and the ear ---- */
  const SLAB = { highway:12, weave:12, rushhour:12, tunnel:9, drawbridge:12, runway:7.5 };
  const joint = m => { const s = SLAB[S.mode]; if (s) return Math.floor(m / s); const k = Math.floor(m / 23), at = (k + 0.15 + pxHash(k * 5.7) * 0.7) * 23; return pxHash(k * 9.1) < 0.6 && m >= at ? k + 0.5 : k; };
  const paved = () => !(S.offroad || /^(offroad|rally|monster|desert|topspeed)$/.test(S.mode) || S.cond === "snow");

  /* once a frame, first of all */
  function frame(dt, now, off){
    const v = Math.abs(S.speed || 0), dist = S.distance || 0; st.on = !off && !S.uiPaused && !S.wreck; main = PX.cv;
    if (mode !== S.mode){ mode = S.mode; st.q = 2; st.lag = 0; }
    if (st.on && st.d > 2){ st.lag = (window.__fpsNow || 60) < (st.q === 2 ? 44 : 34) ? st.lag + dt : Math.max(0, st.lag - dt); if (st.lag > 3 && st.q > 0){ st.q--; st.lag = 0; } }      /* first the things beside the road stay sharp, then all of it */
    if (S.uiPaused) return; st.v = off ? 0 : v; const k = clamp((v - 25) / 42, 0, 1.25); st.air = off ? 0 : k * k * (3 - 2 * Math.min(1, k)) * (k > 1 ? k : 1);
    const acc = dt > 0 ? clamp((v - vWas) / dt, -14, 12) : 0; vWas = v; st.a += ((off || S.pull || Math.abs(dist - distWas) > 20 ? 0 : acc) - st.a) * (1 - Math.exp(-dt / 0.4));
    if (off || still){ st.x = st.y = st.by = st.bp = kick = kv = tilt = tv = 0; distWas = dist; return; }
    /* both axles roll over the joints */
    const wb = (me().len || 4.6) * 0.29, fwd = Math.abs(dist - distWas) < 20 && paved() && !S.airborne; if (fwd) for (const e of [1, -1]) if (joint(dist + e * wb) !== joint(distWas + e * wb)){ const h = clamp((v - 6) / 34, 0, 1) * (SLAB[S.mode] ? 1 : 0.7); kv -= h * 13; tv += e * h * 0.10; if (h > 0.08) seam(h, e); }
    distWas = dist;
    for (let n = Math.ceil(dt / 0.008), h = dt / Math.max(1, n); n-- > 0;){ kv += (-kick * 900 - kv * 22) * h; kick += kv * h; tv += (-tilt * 700 - tv * 22) * h; tilt += tv * h; }      /* small steps: a slow phone must not wind the spring up */
    kick = clamp(kick, -2.5, 2.5); tilt = clamp(tilt, -0.012, 0.012);
    const gust = 0.35 + 0.65 * pwLite(now * 0.9, 3), b = st.air * (0.62 + 0.5 * square() + 0.4 * open()) * gust, big = still ? 0 : 1;
    st.x = big * b * 1.1 * nz(now * 11, 1); st.y = big * (b * (1.25 * nz(now * 13, 2) + 0.45 * nz(now * 29, 5)) + kick * 0.6);
    st.by = b * 0.7 * nz(now * 17, 8) + kick * 1.5; st.bp = tilt + b * 0.0022 * nz(now * 9, 6);
  }
  /* metres to pixels of blur. Clear below 40 mph */
  const blur = ppm => { const u = clamp((st.v - 18) / 30, 0, 1); return st.d = st.on && st.q && !still && !(PX.coarse > 1) ? st.v * ppm * u * u * (3 - 2 * u) / 125 : 0; };
  const steps = (d, most) => { const o = []; let s = d / 2, sg = 1; while (s >= 1 && o.length < most){ o.push(Math.max(1, Math.round(s)) * sg); s /= 2; sg = -1; } return o; };
  const rows = () => Math.min(main.height, Math.ceil(main.height * (PX.seen || 1)) + 1);      /* the rest lies under the dash */
  /* a full picture smears in place: the average of 2, 4, 8 or 16 copies of itself */
  function smear(c, cv, y, h, d){ y = Math.max(0, Math.round(y)); h = Math.min((cv.width === main.width && cv.height === main.height ? rows() : cv.height) - y, Math.round(h)); if (h < 2) return; const W = cv.width, L = steps(d, st.q === 2 ? 4 : 3); if (!L.length) return;
    /* over to a second picture and back. Drawn onto itself, the browser first copies the whole canvas, every step */
    if (T.width !== W || T.height < h){ T.width = W; T.height = Math.max(h, T.height); } const g = T.getContext("2d", { alpha:false }), n = L.length >> 1; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.imageSmoothingEnabled = false; taps(g, cv, L.slice(0, n), y, 0, W, h);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; c.imageSmoothingEnabled = false; taps(c, T, L.slice(n), 0, y, W, h); c.restore(); }
  const T = document.createElement("canvas");
  /* the average of a picture at every sum of these steps: the first as it is, the next at a half, at a third, ... */
  function taps(g, from, L, y0, y1, W, h){ let O = [0]; for (const s of L) O = O.concat(O.map(o => o + s)); O.forEach((o, i) => { const a = Math.abs(o); g.globalAlpha = 1 / (i + 1); g.drawImage(from, o < 0 ? a : 0, y0, W - a, h, o < 0 ? 0 : a, y1, W - a, h); }); g.globalAlpha = 1; }
  /* the ground, once it is painted and before anything stands on it: the hills behind move less, what is nearest moves most */
  function ground(c, E, V){
    if (c.canvas !== main || st.skip || !blur(E.ppm)) return;
    const s = SLAB[S.mode]; if (s && paved()){ c.fillStyle = E.night ? "rgba(6,8,12,.5)" : "rgba(20,22,26,.42)"; for (let k = Math.ceil((V.off - 4) / E.ppm / s); k * s * E.ppm - V.off < E.VW + 4; k++){ const x = Math.round(k * s * E.ppm) - V.off; c.fillRect(x, E.top + 1, Math.max(1, Math.round(E.z)), E.roadH - 2); } }
    smear(c, main, E.top - E.verge, E.VH - E.top + E.verge, st.d); smear(c, main, E.top + 2, E.VH - E.top - 2, st.d * 1.4);
  }
  function hills(c, E){ if (c.canvas === main && !st.skip && blur(E.ppm)) smear(c, main, E.by[2] - E.by[2] * 0.08, E.top - E.by[2] * 0.92, st.d * 0.45); }
  /* where a trip's road changes width the land is put together from two pictures: smear them as one */
  function flat(c, E){ if (c.canvas === main && blur(E.ppm)) smear(c, main, E.by[2], E.VH - E.by[2], st.d * 0.8); }
  /* what stands beside the road goes on a layer of its own, or the sky behind it would smear too */
  function layer(c){
    if (c.canvas !== main || st.skip || st.d < 2 || st.q < 2) return c; if (A1.width !== main.width || A1.height !== main.height){ A1.width = A2.width = main.width; A1.height = A2.height = main.height; }
    const n = A1.getContext("2d"); n.setTransform(1, 0, 0, 1, 0, 0); n.globalAlpha = 1; n.globalCompositeOperation = "source-over"; n.clearRect(0, 0, A1.width, rows()); n.imageSmoothingEnabled = false; n.setTransform(c.getTransform()); N = { c, n }; return n;
  }
  function close(c){
    if (!N) return c; const back = N.c; let a = A1, b = A2; N = null;
    /* two steps in one go: the picture at 0, at the first step, at the second and at both. The same smear with half as many changes of canvas, which cost a phone the most */
    const L = steps(st.d, 4), W = a.width, h = rows(); for (let i = 0; i < L.length; i += 2){ const at = i + 1 < L.length ? [0, L[i], L[i+1], L[i] + L[i+1]] : [0, L[i]], g = b.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.clearRect(0, 0, W, h); g.globalAlpha = 1 / at.length; g.globalCompositeOperation = "lighter"; for (const s of at) g.drawImage(a, 0, 0, W, h, s, 0, W, h); const t = a; a = b; b = t; }
    back.save(); back.setTransform(1, 0, 0, 1, 0, 0); back.globalAlpha = 1; back.drawImage(a, 0, 0, W, h, 0, 0, W, h); back.restore(); return back;
  }
  /* one picture of something that stands still, drawn after the layer was closed */
  function past(c, im, x, y, w, h){ if (st.seat){ c.drawImage(im, x, y, w, h); return; } const d = st.d / (PX.wq || 1), n = d < 3 ? 1 : 5; if (n > 1) c.globalAlpha *= 0.34; for (let i = 0; i < n; i++) c.drawImage(im, x + (n > 1 ? d * (i / (n - 1) - 0.5) : 0), y, w, h); }
  /* lamps at night draw streaks too */
  function streak(g, M, y0, y1){ if (st.d > 3) smear(g, M, y0, y1 - y0, st.d * 1.2); }

  /* ---- the air itself ---- */
  const airy = () => { const m = S.mode; return S.cond === "rain" || S.cond === "storm" || S.cond === "snow" ? null : /desert|topspeed|offroad|rally|monster/.test(m) ? ["226,198,152", "196,160,112"] : m === "tunnel" ? ["190,186,176", "120,118,112"] : PX.dark ? ["150,160,184", "110,120,150"] : seasonNow() === "autumn" ? ["206,150,74", "176,98,60"] : ["244,240,214", "206,214,190"]; };
  /* dust, seeds and midges close to the lens. They hang in the air at one place, you rush past them */
  function back(c, e){
    if (!st.on || st.air < 0.02 || still) return; const col = airy(); if (!col) return; const n = Math.round(4 + st.air * 12), len = st.v * e.ppm / 125 * 2.3, span = e.VW + len + 60;
    for (let i = 0; i < n; i++){ const deep = 1.6 + pxHash(i * 3.3) * 1.5, u = pxHash(i * 7.7) * 9 - e.dist * e.ppm * deep / span, x = ((u % 1) + 1) % 1 * span - len - 20, lap = Math.floor(u), y = e.horizon * 0.5 + pxHash(i * 5.1 + lap * 1.7) * (e.VH * 0.62 - e.horizon * 0.5);
      c.fillStyle = "rgba(" + col[i & 1] + "," + (0.10 + 0.16 * Math.min(1, st.air)).toFixed(2) + ")"; c.fillRect(Math.round(x), Math.round(y), Math.round(len * deep * 0.5), deep > 2.4 ? 2 : 1); }
  }
  /* the line of the body from nose to tail, in thousandths of its length */
  let shape = null, shapeOf = "";
  function outline(){ const b = me(), k = b.style; if (shapeOf === k) return shape; shapeOf = k; const s = C3[k]; shape = null; try{ if (s) shape = Array.from({ length:21 }, (_, i) => P3.surf(s, 1000 - i * 50)); }catch(q){} return shape; }
  /* air going over the car: it climbs the hood and the glass, runs along the roof and closes behind a smooth tail or breaks up behind a square one */
  function over(c, e, hero, L, gy){
    const P = outline(), k = Math.min(1, st.air); if (!P || k < 0.04 || Math.abs(S.yaw || 0) > 0.5) return; const nose = hero.noseX, tail = hero.tailX, W = nose - tail, sq = square() + open() * 0.4, wet = S.cond === "rain" || S.cond === "storm", rgb = PX.dark ? "150,166,196" : "255,255,255", t = S.time || 0, px = 1 / Math.min(2, PX.fine || 1);
    const roof = Math.max(...P), end = P[20], line = (u, h) => { let y; if (u < 0) y = P[0] * 0.72 + (P[1] - P[0] * 0.72) * clamp(1 + u / 0.3, 0, 1) * 0.6; else if (u <= 1){ const i = Math.min(19, Math.floor(u * 20)), f = u * 20 - i; y = P[i] + (P[i + 1] - P[i]) * f; } else { const w = u - 1; y = end + (roof * (0.55 + 0.3 * sq) - end) * Math.min(1, w * 2) * (sq > 0.4 ? 1 : 0.2) + sq * 46 * Math.sin(w * 15 - t * 26 + h) * Math.min(1, w * 3); } return gy - (y * 0.965 + h) * L / 1000; };
    for (let i = 0; i < 6; i++){ const sp = 1.5 + i * 0.13, c0 = t * sp * (0.8 + k) + pxHash(i * 3.1), r = c0 - Math.floor(c0), lap = Math.floor(c0), h = 16 + pxHash(i * 9 + lap) * 95, u0 = -0.32 + r * 2.0, len = 0.20 + 0.30 * k * pxHash(lap + i * 2), a = (wet ? 0.50 : 0.42) * k * Math.sin(Math.min(1, r * 1.05) * Math.PI) * (1 - h / 170);
      if (a < 0.02) continue; c.fillStyle = "rgba(" + rgb + "," + a.toFixed(3) + ")"; const n = Math.max(6, Math.round(len * W / 3)); for (let j = 0; j < n; j++){ const u = u0 + len * j / n, x = nose - u * W; c.fillRect(Math.round(x), Math.round(line(u, h) / px) * px, 3, px); } }
  }
  /* what lies beside the road is sucked along behind the car */
  function wake(c, e, hero, dt){
    const wet = S.cond === "rain" || S.cond === "storm", v = st.v; if (!wet && v > 17 && !S.airborne && S.mode !== "tunnel" && st.q){ due += dt * (v - 12) / 9 * (paved() ? 1 : 1.6); const sn = S.cond === "snow", sand = /desert|topspeed|offroad|rally|monster/.test(S.mode), city = /city|taxi|delivery|ambulance|fire|police|rushhour/.test(S.mode), au = seasonNow() === "autumn";
      while (due > 1){ due--; const r = Math.random, kd = sn ? 0 : sand ? 1 : city && r() < 0.16 ? 3 : r() < (au ? 0.75 : 0.30) ? 2 : 1; if (bits.length > 46) break;
        bits.push({ x:S.distance - me().len * (0.40 + r() * 0.25), l:(S.lat || 0) + (r() < 0.6 ? -1 : 1) * (0.16 + r() * 0.22), y:0.05 + r() * 0.25, vx:v * (0.45 + r() * 0.35), vy:0.8 + r() * 2.4, t:0, life:0.7 + r() * 0.9, k:kd, s:r(), c:kd === 0 ? "240,246,252" : kd === 1 ? sand ? "206,176,130" : "164,156,142" : kd === 3 ? "236,234,226" : au ? ["206,132,52", "176,84,44", "214,170,70"][r() * 3 | 0] : ["112,132,70", "150,140,80", "126,104,66"][r() * 3 | 0] }); } }
    if (S.uiPaused) dt = 0; const dk = PX.dark ? 0.55 : 1;
    bits = bits.filter(p => (p.t += dt) < p.life && p.x > S.distance - 26); for (const p of bits){ p.vx *= Math.exp(-dt * 1.5); p.vy += ((p.k === 1 || p.k === 0 ? -1.2 : -4.2) + Math.sin(p.t * 11 + p.s * 9) * 5) * dt; p.x += p.vx * dt; p.y = Math.max(0.02, p.y + p.vy * dt); p.l += Math.sin(p.t * 7 + p.s * 20) * dt * 0.25;
      const x = e.onX(p.x), g = e.yOf(p.x, p.l), y = g - p.y * e.ppm * 0.9, f = 1 - p.t / p.life, rgb = p.c.split(",").map(q => Math.round(q * dk)).join(), run = Math.min(9, Math.abs(v - p.vx) * e.ppm / 300);
      if (p.k < 2){ const s = (p.k ? 2 : 3) + p.t * 9; c.fillStyle = "rgba(" + rgb + "," + (0.20 * f).toFixed(3) + ")"; c.fillRect(Math.round(x - s), Math.round(y - s * 0.4), Math.round(s * 2 + run), Math.round(s * 0.8)); }
      else { const turn = Math.abs(Math.sin(p.t * 13 + p.s * 9)), w = p.k === 3 ? 5 : 3; c.fillStyle = "rgba(" + rgb + "," + Math.min(1, f * 2).toFixed(2) + ")"; c.fillRect(Math.round(x), Math.round(y), Math.round(w * 0.6 + run * 0.5), Math.max(1, Math.round(w * turn * 0.8))); } }
  }
  /* at the edges of the picture your eye stops taking things in */
  const rim = document.createElement("canvas"); let rimOf = "";
  function edge(c, e){ const a = clamp((st.v - 40) / 40, 0, 1) * 0.42; if (a < 0.02) return; const w = Math.round(e.VW * 0.22), k = w + "x" + e.VH; if (rimOf !== k){ rimOf = k; rim.width = w; rim.height = 1; const g = rim.getContext("2d"); for (let x = 0; x < w; x += 4){ const u = 1 - x / w; g.fillStyle = "rgba(6,8,14," + (u * u).toFixed(3) + ")"; g.fillRect(x, 0, 4, 1); } }
    c.save(); c.globalAlpha = a; c.drawImage(rim, -4, -4, w, e.VH + 8); c.translate(e.VW + 4, 0); c.scale(-1, 1); c.drawImage(rim, 0, -4, w, e.VH + 8); c.restore(); }
  function air(c, e, hero, L, gy, dt){ if (!st.on && !S.uiPaused) return; if (still) return; wake(c, e, hero, dt); if (!S.airborne) over(c, e, hero, L, gy); edge(c, e); }

  /* ---- what you hear: WIND_SND (99v5), through the game's own mixer ---- */
  const B = {}, asked = {}, on = {}, was = {}; let bug = 6;
  const live = () => typeof AC !== "undefined" && AC && A && A.ambBus && window.WIND_SND;
  function get(n){ if (B[n]) return B[n]; if (asked[n] || !live()) return null; asked[n] = 1; try{ const s = atob(WIND_SND[n][1]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); const r = AC.decodeAudioData(a.buffer, b => { B[n] = b; }, () => {}); if (r && r.catch) r.catch(() => {}); }catch(e){} return null; }
  function shot(n, g, rate, late){ if (!live() || g < 0.01) return; const b = get(n); if (!b) return; try{ const s = AC.createBufferSource(), v = AC.createGain(); s.buffer = b; s.playbackRate.value = rate || 1; v.gain.value = Math.min(1, g); s.connect(v); v.connect(A.ambBus); s.onended = () => v.disconnect(); s.start(AC.currentTime + (late || 0)); }catch(e){} }
  function run(n, g, rate){ let q = on[n]; if (!q){ if (g < 0.012) return; const b = get(n); if (!b) return; const s = AC.createBufferSource(), v = AC.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.15; s.loopEnd = 0.15 + WIND_SND[n][0]; v.gain.value = 0; s.connect(v); v.connect(A.ambBus); s.start(0, 0.15 + Math.random() * 6); q = on[n] = { s, v, off:0 }; }
    setP(q.v.gain, g, 0.14); setP(q.s.playbackRate, rate, 0.2); q.off = g < 0.006 ? q.off + 1 : 0; if (q.off > 240){ try{ q.s.stop(); q.v.disconnect(); }catch(e){} delete on[n]; } }
  let level = 0;
  function seam(h, e){ const n = S.mode === "drawbridge" ? "plate" : "seam" + (Math.random() * 4 | 0); shot(n, h * level * (st.seat ? 0.42 : 0.30) * (e > 0 ? 1 : 0.8), 0.94 + Math.random() * 0.12); }
  /* true once these sounds carry the wind, so the old hiss can step back */
  function sound(sm, amb, mix){
    level = amb; if (!live()) return false; const v = Math.abs(sm.speed), w = amb * mix * Math.pow(v / 67, 1.8), op = open(), sq = square(), gap = clamp(((S.damage || 0) - 25) / 60, 0, 1) * (1 - op), inn = st.seat ? 1 : 0, tun = S.inTunnel ? 1 : 0, hard = paved() && !/rain|storm/.test(S.cond) ? 1 : 0, r = 0.82 + 0.34 * v / 67;
    run("w_sleek", w * 0.62 * (1 - sq) * (1 - 0.7 * op), r); run("w_boxy", w * 0.68 * sq * (1 - 0.6 * op), r); run("w_open", w * 0.85 * op, r); run("w_gap", w * 0.55 * gap, r); run("w_out", w * 0.42 * (inn && !op ? 0.2 : 1), 0.8 + 0.4 * v / 67);
    run(SLAB[S.mode] && S.mode !== "drawbridge" ? "t_concrete" : "t_sing", hard * amb * mix * 0.17 * Math.pow(clamp((v - 9) / 50, 0, 1.3), 1.3), 0.55 + 0.75 * v / 67); run("w_tunnel", tun * amb * (0.10 + w * 0.7), r);
    passing(v, amb * mix); return !!(on.w_sleek || on.w_boxy || on.w_open);
  }
  /* lamps, posts, bridges and big trucks: each is heard at the moment you pass it */
  function passing(v, amb){
    const d = S.distance || 0, E = PWS.PW.cur; if (v > 20 && E && !S.uiPaused){ const g = amb * Math.pow(Math.min(1.2, (v - 14) / 50), 1.5), b = PWS.biome(E, d), post = b && b.reg && b.reg[0], hit = (n, step, at) => { const k = Math.floor((d - at) / step), y = was[n] !== undefined && k > was[n] && k - was[n] < 2; was[n] = k; return y; };
      if (post && hit("post", post[0], 0)) shot("whip" + (Math.random() * 4 | 0), g * 0.34, 0.85 + 0.3 * v / 67); if (/highway|weave|rushhour/.test(S.mode) && hit("over", 420, 205)) shot("under", g * 0.9, 0.9 + 0.2 * v / 67);
      for (const t of S.traffic || []){ const rel = t.dist - d, o = t._rushRel; t._rushRel = rel; if (o !== undefined && (o > 0) !== (rel > 0) && Math.abs(o - rel) < 6){ const big = (t.len || 4.6) > 5.6, dv = Math.abs(v - (t.speed || 0)), near = clamp(1.5 - Math.abs((t.lat || 0) - (S.lat || 0)), 0.2, 1); if (dv > 7){ shot("gust" + (Math.random() * 3 | 0), amb * near * Math.min(1, dv / 34) * (big ? 0.85 : 0.40), big ? 0.9 : 1.25); if (big && !still) kv += near * Math.min(1, dv / 30) * 26; } } }
      if (st.seat && !PX.dark && /day|sunset|desert/.test(S.cond) && (bug -= 1 / 60 * v / 30) < 0){ bug = 9 + Math.random() * 22; shot("bug" + (Math.random() * 3 | 0), amb * 0.5, 0.9 + Math.random() * 0.3); if (window.SEAT && SEAT.bug) SEAT.bug(); } }
  }
  return { st, frame, hills, ground, flat, layer, past, layered:c => N ? N.n : c, close, streak, back, air, sound, lead:() => st.on && !still ? clamp(st.a * 0.0036, -0.032, 0.026) : 0, body:() => ({ y:Math.round(st.by * 2) / 2, pitch:st.bp }), smear };
})();
