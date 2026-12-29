/* ================================================================
   A FALL, DRAWN: the bike lying, turning and scraping, and its rider as the
   loose body that 39b moves, drawn round by 61h3.
   Pictures of the bike on its side are painted a little each frame, the
   first ones already while riding, so a fall doesn't stutter.
     FALLPX.ahead(L, ms)   gets pictures ready
     FALLFX.dust(w, x, k)  dust at x metres from where the fall began
   ================================================================ */
const FALLPX = (() => {
  const F = FALLS, PIC = new Map(), JOB = new Map(), LEVELS = 8, LIE = 1.38, YAW = 24, seen = {}; let now = null;
  const style = () => BODIES[S.bodyIdx].style, wrap = (n, m) => ((n % m) + m) % m;
  /* one picture: yaw step, how far it lies (minus: towards you) */
  function key(L, y, l){ const a = pxSolidAsk(style(), S.look.paint, L, { rider:false, damage:S.damage || 0, dirt:S.dirtLevel || 0, flat:SMASH.tire() }); return { a, id:[style(), S.look.paint, S.look.finish || "", L, y, l, a.o.bikeHurt, Math.round((S.dirtLevel || 0) * 3)].join("|"), like:[style(), S.look.paint].join("|"), y, l, L }; }
  function want(q, first){ if (PIC.has(q.id) || JOB.has(q.id) || now && now.id === q.id) return; q.g = P3.slices(q.a.s, q.a.color, q.L, Object.assign({}, q.a.o, { turn:q.y * 2 * Math.PI / YAW, tilt:.16, level:0, pers:0, roll:q.l / LEVELS * LIE, rollAt:1 })); if (first) now = null; JOB.set(q.id, q); while (JOB.size > 14) JOB.delete(JOB.keys().next().value); }
  function work(ms){ const end = performance.now() + ms; do { if (!now){ const k = [...JOB.keys()].pop(); if (!k) return; now = JOB.get(k); JOB.delete(k); } const r = now.g.next(); if (r.done){ PIC.set(now.id, Object.assign({ like:now.like, y:now.y, l:now.l, L:now.L }, { r:r.value })); now = null; while (PIC.size > 44) PIC.delete(PIC.keys().next().value); } } while (performance.now() < end); }
  const size = L => Math.max(24, Math.round(L * (PX.fine || 1) / 8) * 8);
  function get(L, yaw, roll){
    const y = wrap(Math.round(yaw / 6.28319 * YAW), YAW), l = clamp(Math.round(roll / LIE * LEVELS), -LEVELS, 3), q = key(L, y, l); let p = PIC.get(q.id);
    if (!p){ want(q); let low = 1e9; for (const o of PIC.values()) if (o.like === q.like){ const d = Math.min(wrap(o.y - y, YAW), wrap(y - o.y, YAW)) + Math.abs(o.l - l) * 1.1 + Math.abs(o.L / L - 1) * 9; if (d < low){ low = d; p = o; } } if (!p || low > 5){ JOB.delete(q.id); let r; do r = q.g.next(); while (!r.done); PIC.set(q.id, p = { like:q.like, y, l, L, r:r.value }); } }
    else { PIC.delete(q.id); PIC.set(q.id, p); } return p; }
  function ahead(L, ms){ if (!BODYPX.ready(style(), ms)) return; const l = size(L); for (let i = 0; i <= LEVELS; i++) want(key(l, 0, -i)); for (const y of [1, YAW - 1, 2, YAW - 2]) want(key(l, y, -LEVELS)); work(ms); }

  /* ---- the bike ---- */
  const NIL = () => ({ ex:[], lamps:[], ind:{ right:[], left:[] }, bar:[], heads:[], tails:[], front:0 });
  function bike(c, cx, gy, L, w, e){
    const D = PX.fine || 1, b = w.b, B = BIKES.of(w.style), k = L * D / B.len, l = size(L), P = get(l, w.yaw || 0, -F.rho(w)), r = P.r, sc = L * D / P.L, X = cx * D, Y = gy * D;
    /* while it turns, the pictures it is turning to are next */
    if (b.down && Math.abs(b.yawv) > .05 && b.v > 2){ const y = Math.round((w.yaw || 0) / 6.28319 * YAW); for (const n of [2, 1]) want(key(l, wrap(y + Math.sign(b.yawv) * n, YAW), -LEVELS)); } else if (!b.down && w.phase === "fall") for (const n of [-LEVELS, -LEVELS + 2]) want(key(l, wrap(Math.round((w.yaw || 0) / 6.28319 * YAW), YAW), n)); else if (w.phase === "walk") for (const n of [-1, -3, -5, -7]) want(key(l, 0, n));
    work(4);
    c.save(); c.scale(1 / D, 1 / D); const m = r.at(500, 0, 0), up = b.y * k, sh = (W, z) => { const h = Math.max(2, .05 * k); c.fillStyle = "rgba(5,7,11," + z + ")"; c.beginPath(); c.ellipse(X, Y, W, h, 0, 0, 7); c.fill(); }; sh(r.cv.width * sc * .42, (.36 * clamp(1 - b.y, .3, 1)).toFixed(2));
    c.translate(X, Y - up); if (b.pit > .01){ const ax = (B.B[0] / 2) * k, ay = -B.B[1] * k * .5; c.translate(ax, ay); c.rotate(b.pit); c.translate(-ax, -ay); }      /* up on its nose, about the front wheel */
    c.imageSmoothingEnabled = Math.abs(sc - 1) > .02 || b.pit > .01; c.scale(sc, sc); c.drawImage(r.cv, -Math.round(m[0]), -r.cv.height + 4 * D); c.restore();
    if (b.down && b.v > 3 && !S.uiPaused && !F.loose() && !F.snow()) for (let i = 0; i < 3; i++) if (Math.random() < (b.v - 3) / 12 * (F.slick() ? .4 : 1)) railSpark(1);
    const at = (x, y) => { const p = r.at(x, y, 0); return [cx + (p[0] - m[0]) * sc / D, gy - up / D + (p[1] - r.cv.height + 4 * D) * sc / D]; }, n = at(1000, B.head[1] * 1000 / B.len), t = at(0, B.tail[1] * 1000 / B.len);
    return Object.assign(NIL(), { noseX:n[0], tailX:t[0], roofY:gy - L * .5, beltY:gy - L * .3, exY:t[1], wxF:cx + L * .3, wxR:cx - L * .3, wy:gy - 4, rev:t, tail:t, front:Math.sin(w.yaw || 0) }); }

  /* ---- the rider: the loose body of 39a1, drawn round (61h3). side: only the arm and leg behind the bike, or all but those ---- */
  function rider(c, cx, gy, L, w, e, side){
    if (w.ghost) return NIL();      /* 98u1d paints them itself */
    const m = w.man, D = PX.fine || 1, k = L / BIKES.of(w.style).len, tz = e.lanePx / F.U / e.ppm, bx = S.distance - w.x0, hx = F.mid(m), z0 = (S.lat || 0) * F.U, gy2 = gy + (e.ground ? e.ground(w.x0 + hx) - e.ground(S.distance) : 0);
    if (side >= 0){ c.save(); for (const [i, r] of [[F.B.PL, .30], [F.B.CH, .30], [F.B.HD, .20], [F.B.KL, .20], [F.B.KR, .20], [F.B.AL, .16], [F.B.AR, .16], [F.B.WR, .12], [F.B.WL, .12]]){ const h = Math.max(0, m.y[i] - .1), a = .17 * clamp(1 - h * .75, .12, 1); c.fillStyle = "rgba(5,7,11," + a.toFixed(3) + ")"; c.beginPath(); c.ellipse(cx + (m.x[i] - bx) * k, gy2 + (m.z[i] - z0) * tz * k, r * k * (1 + h * .4), Math.max(1.4, r * k * .30), 0, 0, 7); c.fill(); } c.restore(); }
    seen.x = cx + (hx - bx) * k; seen.y = gy2 + (F.mid(m, "z") - z0) * tz * k; seen.k = k; BODYPX.draw(c, w.style, m, { x:cx - bx * k, y:gy2 - z0 * tz * k, k, tz, D, side:side || 0 }); return NIL(); }

  /* ---- what is left on the road: scratches, and the parts that came off ---- */
  function road(c, w, e){
    if (w.b.down && !F.snow()){ const l = w.scr || (w.scr = []); if (!l.length || Math.abs(S.distance - l[l.length - 1][0]) > .5) if (w.b.v > .4) l.push([S.distance, S.lat || 0]); if (l.length > 1) for (const [o, al, t] of F.loose() ? [[0, .30, 3], [.16, .22, 2]] : [[0, .34, 1], [.10, .24, 1], [-.12, .20, 1]]){ c.strokeStyle = (F.loose() ? "rgba(58,42,24," : "rgba(214,218,222,") + al + ")"; c.lineWidth = t; c.beginPath(); let on = 0; for (const [d, la] of l){ const x = e.onX(d); if (x < -40) continue; const y = e.yOf(d, la) - 1 + o * e.ppm * .25; on ? c.lineTo(x, y) : c.moveTo(x, y); on = 1; } c.stroke(); } }
    const paint = S.look.paint, x0 = w.x0; for (const q of w.bits){ const x = e.onX(x0 + q.x), y = e.yOf(x0 + q.x, S.lat || 0) - q.y * e.ppm, s = Math.max(1.4, q.s * e.ppm); if (x < -9 || x > e.VW + 9) continue; c.save(); c.translate(x, y); c.rotate(q.a); c.fillStyle = "#0b0d11"; c.fillRect(-s * .5 - .5, -s * .25 - .5, s + 1, s * .5 + 1); c.fillStyle = [paint, "#2b313b", "#c7d0d8", "#8fb4c8"][q.k]; if (q.k === 2) c.fillRect(-s * .5, -s * .1, s, Math.max(1, s * .2)); else { c.beginPath(); c.moveTo(-s * .5, s * .2); c.lineTo(-s * .2, -s * .25); c.lineTo(s * .5, -s * .1); c.lineTo(s * .3, s * .25); c.fill(); } c.restore(); }
    for (const p of w.puffs || []){ const x = e.onX(x0 + p[0]), y = e.yOf(x0 + p[0], S.lat || 0) - 2, n = Math.round(3 + p[1] * (F.loose() ? 12 : 5)), col = F.snow() ? "rgba(236,242,250," : F.loose() ? "rgba(168,136,92," : F.slick() ? "rgba(190,206,222," : "rgba(150,146,138,"; for (let i = 0; i < n; i++) PX.parts.push({ x:x + (Math.random() - .5) * 16, y:y - Math.random() * 4, vx:(Math.random() - .3) * 40, vy:-8 - Math.random() * 26, life:.45 + Math.random() * .4, max:.85, col, size:2, thick:F.loose() ? .5 : .3 }); } w.puffs = null; }

  /* who is nearer goes on top. On the bike the far arm and leg are behind it */
  function draw(c, cx, gy, L, w, e){
    road(c, w, e); const him = side => pxlWreck((c, x, y, l, w, e) => rider(c, x, y, l, w, e, side), c, cx, gy, L, w, e), on = w.hold && w.hold.length > 1 || w.phase === "tip" && w.pt < .4 || w.phase === "lift" && w.b1, z = F.mid(w.man, "z") - (S.lat || 0) * F.U, far = !on && z < (F.floor(w.man) > .16 || F.mid(w.man, "y") > .42 && w.phase === "fall" ? -.6 : -.02);
    if (on) him(-1); else if (far) him(0); const r = pxlWreck(bike, c, cx, gy, L, w, e); if (on) him(1); else if (!far) him(0); return r; }
  if (typeof smFx === "object") smFx.ahead = (f => function(L, ms){ return onBike() ? ahead(L, ms) : f.apply(this, arguments); })(smFx.ahead);
  return { draw, ahead, get, work, seen, count:() => [PIC.size, JOB.size] };
})();
window.FALLFX = { dust(w, x, k){ (w.puffs || (w.puffs = [])).push([x, k]); if (w.puffs.length > 6) w.puffs.shift(); } };
smWreck = (f => function(c, cx, gy, L, w, e){ return w && w.fall ? FALLPX.draw(c, cx, gy, L, w, e) : f(c, cx, gy, L, w, e); })(smWreck);
