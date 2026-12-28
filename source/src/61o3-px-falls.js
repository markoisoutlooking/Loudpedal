/* ================================================================
   A FALL, DRAWN: the bike lying, turning and scraping, and its rider in
   loose limbs on the joints that 39b moves. The limbs are the painted ones
   the rider has in the saddle (61i), each painted once and only turned.
   Pictures of the bike on its side are painted a little each frame, the
   first ones already while riding, so a fall doesn't stutter.
     FALLPX.ahead(L, ms)   gets pictures ready
     FALLFX.dust(w, x, k)  dust at x metres from where the fall began
   ================================================================ */
const FALLPX = (() => {
  const F = FALLS, PIC = new Map(), JOB = new Map(), LEVELS = 8, LIE = 1.38, YAW = 24; let now = null;
  const style = () => BODIES[S.bodyIdx].style, wrap = (n, m) => ((n % m) + m) % m;
  /* one picture: yaw step, how far it lies (minus: towards you) */
  function key(L, y, l){ const a = pxSolidAsk(style(), S.look.paint, L, { rider:false, damage:S.damage || 0, dirt:S.dirtLevel || 0 }); return { a, id:[style(), S.look.paint, S.look.finish || "", L, y, l, a.o.bikeHurt, Math.round((S.dirtLevel || 0) * 3)].join("|"), like:[style(), S.look.paint].join("|"), y, l, L }; }
  function want(q, first){ if (PIC.has(q.id) || JOB.has(q.id) || now && now.id === q.id) return; q.g = P3.slices(q.a.s, q.a.color, q.L, Object.assign({}, q.a.o, { turn:q.y * 2 * Math.PI / YAW, tilt:.16, level:0, pers:0, roll:q.l / LEVELS * LIE, rollAt:1 })); if (first) now = null; JOB.set(q.id, q); while (JOB.size > 14) JOB.delete(JOB.keys().next().value); }
  function work(ms){ const end = performance.now() + ms; do { if (!now){ const k = [...JOB.keys()].pop(); if (!k) return; now = JOB.get(k); JOB.delete(k); } const r = now.g.next(); if (r.done){ PIC.set(now.id, Object.assign({ like:now.like, y:now.y, l:now.l, L:now.L }, { r:r.value })); now = null; while (PIC.size > 44) PIC.delete(PIC.keys().next().value); } } while (performance.now() < end); }
  const size = L => Math.max(24, Math.round(L * (PX.fine || 1) / 8) * 8);
  function get(L, yaw, roll){
    const y = wrap(Math.round(yaw / 6.28319 * YAW), YAW), l = clamp(Math.round(-Math.abs(roll) / LIE * LEVELS), -LEVELS, 0), q = key(L, y, l); let p = PIC.get(q.id);
    if (!p){ want(q); let low = 1e9; for (const o of PIC.values()) if (o.like === q.like){ const d = Math.min(wrap(o.y - y, YAW), wrap(y - o.y, YAW)) + Math.abs(o.l - l) * 1.1 + Math.abs(o.L / L - 1) * 9; if (d < low){ low = d; p = o; } } if (!p || low > 5){ JOB.delete(q.id); let r; do r = q.g.next(); while (!r.done); PIC.set(q.id, p = { like:q.like, y, l, L, r:r.value }); } }
    else { PIC.delete(q.id); PIC.set(q.id, p); } return p; }
  function ahead(L, ms){ const l = size(L); for (let i = 0; i <= LEVELS; i++) want(key(l, 0, -i)); for (const y of [1, YAW - 1, 2, YAW - 2]) want(key(l, y, -LEVELS)); work(ms); }

  /* ---- the bike ---- */
  const NIL = () => ({ ex:[], lamps:[], ind:{ right:[], left:[] }, bar:[], heads:[], tails:[], front:0 });
  function bike(c, cx, gy, L, w, e){
    const D = PX.fine || 1, b = w.b, B = BIKES.of(w.style), k = L * D / B.len, l = size(L), P = get(l, w.yaw || 0, b.roll), r = P.r, sc = L * D / P.L, X = cx * D, Y = gy * D;
    /* while it turns, the pictures it is turning to are next */
    if (b.down && Math.abs(b.yawv) > .05 && b.v > 2){ const y = Math.round((w.yaw || 0) / 6.28319 * YAW); for (const n of [2, 1]) want(key(l, wrap(y + Math.sign(b.yawv) * n, YAW), -LEVELS)); } else if (!b.down && w.phase === "fall") for (const n of [-LEVELS, -LEVELS + 2]) want(key(l, wrap(Math.round((w.yaw || 0) / 6.28319 * YAW), YAW), n)); else if (w.phase === "walk") for (const n of [-1, -3, -5, -7]) want(key(l, 0, n));
    work(4);
    c.save(); c.scale(1 / D, 1 / D); const m = r.at(500, 0, 0), up = b.y * k, sh = (W, z) => { const h = Math.max(2, .05 * k); c.fillStyle = "rgba(5,7,11," + z + ")"; c.beginPath(); c.ellipse(X, Y, W, h, 0, 0, 7); c.fill(); }; sh(r.cv.width * sc * .42, (.36 * clamp(1 - b.y, .3, 1)).toFixed(2));
    c.translate(X, Y - up); if (b.pit > .01){ const ax = (B.B[0] / 2) * k, ay = -B.B[1] * k * .5; c.translate(ax, ay); c.rotate(b.pit); c.translate(-ax, -ay); }      /* up on its nose, about the front wheel */
    c.imageSmoothingEnabled = Math.abs(sc - 1) > .02 || b.pit > .01; c.scale(sc, sc); c.drawImage(r.cv, -Math.round(m[0]), -r.cv.height + 4 * D); c.restore();
    if (b.down && b.v > 3 && !S.uiPaused && !F.loose() && !F.snow()) for (let i = 0; i < 3; i++) if (Math.random() < (b.v - 3) / 12 * (F.slick() ? .4 : 1)) railSpark(1);
    const at = (x, y) => { const p = r.at(x, y, 0); return [cx + (p[0] - m[0]) * sc / D, gy - up / D + (p[1] - r.cv.height + 4 * D) * sc / D]; }, n = at(1000, B.head[1] * 1000 / B.len), t = at(0, B.tail[1] * 1000 / B.len);
    return Object.assign(NIL(), { noseX:n[0], tailX:t[0], roofY:gy - L * .5, beltY:gy - L * .3, exY:t[1], wxF:cx + L * .3, wxR:cx - L * .3, wy:gy - 4, rev:t, tail:t, front:Math.sin(w.yaw || 0) }); }

  /* ---- the rider ---- */
  const down = (ax, ay, bx, by) => Math.atan2(-(bx - ax), -(by - ay));      /* how far a hanging limb is turned */
  function rider(c, cx, gy, L, w, e){
    const st = w.style, own = window.DRIVER && DRIVER.id ? DRIVER.id(st) : null, id = own || BIKES.man.who(st, S.look.paint); if (!id) return NIL(); const D = PX.fine || 1, B = BIKES.of(st), k = L * D / B.len, T = F.M, m = w.man, f = w.face < 0 ? -1 : 1, mx = F.mid(m), live = BIKES.live(S), K = live && live.K > k * 1.5 && live.K < k * 2.8 ? live.K : Math.round(k * 2.15), fin = S.look.finish || "";
    const x = i => (m.x[i] - mx) * f, y = i => m.y[i], lean = Math.atan2(x(F.N) - x(F.H), y(F.N) - y(F.H)), sn = Math.sin(lean), cs = Math.cos(lean), rel = (a, b) => [a * cs * T + b * sn * T, -a * sn * T + b * cs * T], hip = [x(F.H), y(F.H)], put = [];
    const limb = (n, p, r, far) => put.push([BIKES.man.limbPic(id, n, far, K, 2), p[0], p[1], r]);
    const leg = (kn, an, off, far) => { const o = rel(off, -1), h = [hip[0] + o[0], hip[1] + o[1]], q = [x(kn) + o[0] * .6, y(kn) + o[1] * .6], a = [x(an), y(an)], s = down(...q, ...a), flat = clamp((.17 - a[1]) / .06, 0, 1) * clamp((1.05 - Math.abs(s)) / .35, 0, 1); limb("boot", a, s * (1 - flat) + (1 - flat) * .12, far); limb("thigh", h, down(...h, ...q), far); limb("shin", q, down(...q, ...a), far); };
    const reach = (el, wr, off, far) => { const o = rel(off, 0), s = [x(F.N) + o[0], y(F.N) + o[1]], q = [x(el) + o[0], y(el) + o[1]], h = [x(wr) + o[0], y(wr) + o[1]]; limb("upper", s, down(...s, ...q), far); limb("fist", q, down(...q, ...h), far); return [h[0] + (h[0] - q[0]) * .22, h[1] + (h[1] - q[1]) * .22]; };
    const tip = Math.atan2(x(F.D) - x(F.N), y(F.D) - y(F.N)), nk = rel(1, 4), neck = [x(F.N) + nk[0], y(F.N) + nk[1]], bot = rel(0, .4);
    reach(F.EF, F.WF, 3, true); leg(F.KF, F.AF, 1.6, true); { const o = rel(.4, -1); limb("hip", [hip[0] + o[0], hip[1] + o[1]], lean, false); } leg(F.KN, F.AN, -.8, false); limb("head", neck, tip, false); limb("torso", [hip[0] + bot[0], hip[1] + bot[1]], lean, false); const hand = reach(F.EN, F.WN, -3.6, false);
    if (!own){ put.push([BIKES.man.wearPic(st, "glove", K, 2, S.look.paint, fin), hand[0], hand[1], 0]); const s = Math.sin(tip), q = Math.cos(tip); put.push([BIKES.man.wearPic(st, "lid", K, 2, S.look.paint, fin), ...(st === "superbike" ? [neck[0] + (2.4 * q + 9.8 * s) * T, neck[1] + (-2.4 * s + 9.8 * q) * T, tip] : [neck[0], neck[1], tip])]); }
    c.save(); c.scale(1 / D, 1 / D); c.translate(cx * D, gy * D); const low = Math.max(0, F.floor(m)), z = clamp(1 - low * .8, .25, 1), wide = Math.max(.24, (Math.max(...m.x) - Math.min(...m.x)) * .5); c.fillStyle = "rgba(5,7,11," + (.32 * z).toFixed(2) + ")"; c.beginPath(); c.ellipse(0, 0, wide * k, Math.max(2, .05 * k), 0, 0, 7); c.fill();
    if (f < 0) c.scale(-1, 1); c.imageSmoothingEnabled = true; const q = k / K;
    for (const pic of ["ink", "cv"]) for (const [r, X, Y, a] of put) if (r){ c.save(); c.translate(X * k, -Y * k); c.rotate(a); c.scale(q, q); c.drawImage(r[pic], -r.ox, -r.oy); c.restore(); }
    c.restore(); return NIL(); }

  /* ---- what is left on the road: scratches, and the parts that came off ---- */
  function road(c, w, e){
    if (w.b.down && !F.snow()){ const l = w.scr || (w.scr = []); if (!l.length || Math.abs(S.distance - l[l.length - 1][0]) > .5) if (w.b.v > .4) l.push([S.distance, S.lat || 0]); if (l.length > 1) for (const [o, al, t] of F.loose() ? [[0, .30, 3], [.16, .22, 2]] : [[0, .34, 1], [.10, .24, 1], [-.12, .20, 1]]){ c.strokeStyle = (F.loose() ? "rgba(58,42,24," : "rgba(214,218,222,") + al + ")"; c.lineWidth = t; c.beginPath(); let on = 0; for (const [d, la] of l){ const x = e.onX(d); if (x < -40) continue; const y = e.yOf(d, la) - 1 + o * e.ppm * .25; on ? c.lineTo(x, y) : c.moveTo(x, y); on = 1; } c.stroke(); } }
    const paint = S.look.paint, x0 = w.x0; for (const q of w.bits){ const x = e.onX(x0 + q.x), y = e.yOf(x0 + q.x, S.lat || 0) - q.y * e.ppm, s = Math.max(1.4, q.s * e.ppm); if (x < -9 || x > e.VW + 9) continue; c.save(); c.translate(x, y); c.rotate(q.a); c.fillStyle = "#0b0d11"; c.fillRect(-s * .5 - .5, -s * .25 - .5, s + 1, s * .5 + 1); c.fillStyle = [paint, "#2b313b", "#c7d0d8", "#8fb4c8"][q.k]; if (q.k === 2) c.fillRect(-s * .5, -s * .1, s, Math.max(1, s * .2)); else { c.beginPath(); c.moveTo(-s * .5, s * .2); c.lineTo(-s * .2, -s * .25); c.lineTo(s * .5, -s * .1); c.lineTo(s * .3, s * .25); c.fill(); } c.restore(); }
    for (const p of w.puffs || []){ const x = e.onX(x0 + p[0]), y = e.yOf(x0 + p[0], S.lat || 0) - 2, n = Math.round(3 + p[1] * (F.loose() ? 12 : 5)), col = F.snow() ? "rgba(236,242,250," : F.loose() ? "rgba(168,136,92," : F.slick() ? "rgba(190,206,222," : "rgba(150,146,138,"; for (let i = 0; i < n; i++) PX.parts.push({ x:x + (Math.random() - .5) * 16, y:y - Math.random() * 4, vx:(Math.random() - .3) * 40, vy:-8 - Math.random() * 26, life:.45 + Math.random() * .4, max:.85, col, size:2, thick:F.loose() ? .5 : .3 }); } w.puffs = null; }

  function draw(c, cx, gy, L, w, e){
    road(c, w, e); const dx = (F.mid(w.man) - (S.distance - w.x0)) * L / BIKES.of(w.style).len, him = () => pxlWreck(rider, c, cx + dx, gy + Math.max(1, L * .02), L, w, e), r = pxlWreck(bike, c, cx, gy, L, w, e); him(); return r; }
  if (typeof smFx === "object") smFx.ahead = (f => function(L, ms){ return onBike() ? ahead(L, ms) : f.apply(this, arguments); })(smFx.ahead);
  return { draw, ahead, get, work, count:() => [PIC.size, JOB.size] };
})();
window.FALLFX = { dust(w, x, k){ (w.puffs || (w.puffs = [])).push([x, k]); if (w.puffs.length > 6) w.puffs.shift(); } };
smWreck = (f => function(c, cx, gy, L, w, e){ return w && w.fall ? FALLPX.draw(c, cx, gy, L, w, e) : f(c, cx, gy, L, w, e); })(smWreck);
