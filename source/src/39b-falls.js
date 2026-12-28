/* ================================================================
   FALLS: how a motorcycle and its rider come apart.
   39 decides that it happens and moves S.wreck; this file moves the bike
   and the body. The body has eleven joints with weight, reach and a bit of
   muscle, on a road with friction. 61o3 draws both, HARM (39a) says what it does.
     FALLS.kind(why)    "low" "high" "over" "land" "tip", from what the bike was doing
     FALLS.start(o)     begins one and gives S.wreck
     FALLS.core(dt, w)  one step
   Low side: a tire lets go, the bike lies down and the rider slides behind it.
   High side: the sliding tire grips again and flings the rider up and over.
   Over the bars: the bike stops, the rider doesn't. Tip-over: at walking pace.
   Metres and seconds, x forward, y up. A slide of over 2.5 seconds is shown a bit shorter.
   ================================================================ */
var FALLS = (() => {
  const M = .0178, TRUNK = 25.6 * M, NECK = .285, THIGH = 23.4 * M, SHIN = 22.6 * M, UPPER = 15.2 * M, FORE = 13 * M, G = 9.81;
  /* hip, shoulders, head, then knee and ankle, elbow and wrist: near side, far side */
  const H = 0, N = 1, D = 2, KN = 3, AN = 4, KF = 5, AF = 6, EN = 7, WN = 8, EF = 9, WF = 10, COUNT = 11;
  const KG = [27, 24, 6, 7, 4, 7, 4, 2.4, 1.6, 2.4, 1.6], ALL = KG.reduce((a, v) => a + v), FAT = [.135, .15, .14, .075, .07, .075, .07, .055, .05, .055, .05];
  const BONE = [[H, N, TRUNK], [N, D, NECK], [H, KN, THIGH], [KN, AN, SHIN], [H, KF, THIGH], [KF, AF, SHIN], [N, EN, UPPER], [EN, WN, FORE], [N, EF, UPPER], [EF, WF, FORE]];
  const wrap = a => a - 6.28319 * Math.round(a / 6.28319), ez = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
  /* A pose is ten angles: trunk (0 upright, + forward), neck, then near and far leg (hip bend, knee bend), near and far arm (raised, elbow bend). Limits are what a body can do */
  const LO = [0, -.55, -.35, 0, -.35, 0, -.9, 0, -.9, 0], HI = [0, .85, 2.35, 2.45, 2.35, 2.45, 3.2, 2.45, 3.2, 2.45];
  const P = {
    slide:[-.95, .50, .50, .50, .80, 1.05, -.55, .30, .75, 1.35], fly:[.6, -.3, .55, .9, .25, .5, 2.5, .35, 2.2, .5], tuck:[1, .6, 1.7, 1.75, 1.5, 1.6, 1.3, 1.7, 1.1, 1.6], brace:[1.45, -.35, .06, .15, .02, .4, 2.9, .15, 2.7, .3],
    back:[-1.5, .12, .04, .08, .02, .05, .30, .5, .15, .3], belly:[1.52, -.18, .03, .10, .06, .3, 2.95, .1, .35, .2],
    sit:[-.32, .30, 1.85, 1.80, 1.55, 1.35, -.62, .15, -.75, .2], hug:[.05, .45, 2.0, 1.85, 1.75, 1.6, .95, 1.9, .75, 1.75], push:[1.12, -.35, .30, .55, .15, .35, 1.35, .12, 1.25, .15], four:[1.30, -.35, 1.30, 1.50, 1.42, 1.55, 1.38, .08, 1.30, .10],
    knee:[.38, -.1, 1.78, 1.45, .28, 1.45, .85, .7, .5, .5], squat:[.80, -.35, 2.40, 2.10, 2.15, 2.05, 1.15, .45, 1.0, .5], half:[.52, -.25, 1.25, 1.10, 1.05, .95, .80, .35, .6, .4],
    stand:[.03, .02, .06, .05, -.02, .06, .08, .16, -.04, .18], hurt:[.16, .22, .10, .10, .02, .10, .28, 1.45, .42, 1.62], bend0:[1.02, -.15, 1.28, .62, 1.10, .50, 1.45, .25, 1.35, .3], bend1:[.36, .1, .42, .20, .30, .15, 1.25, .30, 1.15, .35] };
  const mixP = (a, b, t) => a.map((v, i) => i ? v + (b[i] - v) * t : v + wrap(b[0] - v) * t);

  /* ---- from angles to places and back ---- */
  const arm = (o, i, x, y, a, l) => { o.x[i] = x + Math.sin(a) * l; o.y[i] = y - Math.cos(a) * l; };
  function place(o, p, hx, hy){
    const t = p[0]; o.x[H] = hx; o.y[H] = hy; o.x[N] = hx + Math.sin(t) * TRUNK; o.y[N] = hy + Math.cos(t) * TRUNK; o.x[D] = o.x[N] + Math.sin(t + p[1]) * NECK; o.y[D] = o.y[N] + Math.cos(t + p[1]) * NECK;
    [[KN, 2, H, THIGH, SHIN, -1], [KF, 4, H, THIGH, SHIN, -1], [EN, 6, N, UPPER, FORE, 1], [EF, 8, N, UPPER, FORE, 1]].forEach(([i, q, from, l1, l2, s]) => { const a = p[q] - t; arm(o, i, o.x[from], o.y[from], a, l1); arm(o, i + 1, o.x[i], o.y[i], a + s * p[q + 1], l2); }); return o; }
  const turnOf = (o, a, b) => Math.atan2(o.x[b] - o.x[a], o.y[b] - o.y[a]), hang = (o, a, b) => Math.atan2(o.x[b] - o.x[a], o.y[a] - o.y[b]);
  function read(o){
    const t = turnOf(o, H, N), p = [t, wrap(turnOf(o, N, D) - t)];
    [[H, KN, -1], [H, KF, -1], [N, EN, 1], [N, EF, 1]].forEach(([from, i, s]) => { const a = hang(o, from, i), b = hang(o, i, i + 1); let q = wrap(a + t), e = wrap(s * (b - a)); if (q < -1.6) q += 6.28319; if (e < -1.2) e += 6.28319; p.push(q, e); }); return p; }
  /* the pose with its lowest part on the ground */
  const floor = o => { let m = 1e9; for (let i = 0; i < COUNT; i++) m = Math.min(m, o.y[i] - FAT[i]); return m; };
  const body = () => ({ x:new Float64Array(COUNT), y:new Float64Array(COUNT), u:new Float64Array(COUNT), v:new Float64Array(COUNT), hit:0, down:0 });

  /* turn point i about j, clockwise, without changing how fast it goes */
  function spin(o, i, j, a){ const c = Math.cos(a), s = Math.sin(a), x = o.x[i] - o.x[j], y = o.y[i] - o.y[j]; o.x[i] = o.x[j] + x * c + y * s; o.y[i] = o.y[j] - x * s + y * c; }
  const BEND = [[1, N, D, H, 1], [2, H, KN, 0, -1], [4, H, KF, 0, -1], [6, N, EN, 0, -1], [8, N, EF, 0, -1]];
  /* o.aim: the pose the muscles pull to, o.tone: how hard, a second. mu: grip of the ground. slow: m/s it loses each second while it slides */
  function tick(o, h, mu, slow){
    const X = o.x, Y = o.y, U = o.u, V = o.v, px = o.px || (o.px = new Float64Array(COUNT)), py = o.py || (o.py = new Float64Array(COUNT)), aim = o.aim, tone = o.tone || 0;
    for (let i = 0; i < COUNT; i++){ V[i] -= G * h; px[i] = X[i]; py[i] = Y[i]; X[i] += U[i] * h; Y[i] += V[i] * h; }
    /* muscles and limits: each joint moves towards the pose and never past what a body can do */
    const p = read(o); let cx = 0, cy = 0; for (let i = 0; i < COUNT; i++){ cx += X[i] * KG[i]; cy += Y[i] * KG[i]; }
    const bend = (k, set) => { const want = set === undefined ? p[k] : set, lim = clamp(want, LO[k], HI[k]); let d = lim - p[k]; if (aim && tone){ const m = clamp((aim[k] - p[k]) * tone, -7, 7) * h; if (lim + m >= LO[k] && lim + m <= HI[k]) d += m; } return clamp(d, -.16, .16); };
    { const d = bend(1); spin(o, D, N, d); }
    [[2, KN, AN], [4, KF, AF]].forEach(([k, a, b]) => { const d = bend(k); spin(o, a, H, -d * .72); spin(o, b, H, -d * .72); spin(o, N, H, d * .14); spin(o, D, H, d * .14); const e = bend(k + 1); spin(o, b, a, e); });
    [[6, EN, WN], [8, EF, WF]].forEach(([k, a, b]) => { const d = bend(k); spin(o, a, N, -d); spin(o, b, N, -d); const e = bend(k + 1); spin(o, b, a, -e); });
    /* moving your own arms and legs neither carries you anywhere nor sets you turning */
    { let ax = 0, ay = 0; for (let i = 0; i < COUNT; i++){ ax += X[i] * KG[i]; ay += Y[i] * KG[i]; } ax = (cx - ax) / ALL; ay = (cy - ay) / ALL; for (let i = 0; i < COUNT; i++){ X[i] += ax; Y[i] += ay; }
      cx /= ALL; cy /= ALL; let L = 0, I = 1e-6; for (let i = 0; i < COUNT; i++){ const rx = X[i] - cx, ry = Y[i] - cy, ox = px[i] + U[i] * h - cx, oy = py[i] + V[i] * h - cy; L += KG[i] * (oy * (X[i] - (px[i] + U[i] * h)) - ox * (Y[i] - (py[i] + V[i] * h))); I += KG[i] * (rx * rx + ry * ry); } const a = -L / I, c = Math.cos(a), sn = Math.sin(a); for (let i = 0; i < COUNT; i++){ const rx = X[i] - cx, ry = Y[i] - cy; X[i] = cx + rx * c + ry * sn; Y[i] = cy - rx * sn + ry * c; } }
    for (let n = 0; n < 7; n++){ for (const [a, b, l] of BONE){ const dx = X[b] - X[a], dy = Y[b] - Y[a], q = Math.hypot(dx, dy) || 1e-6, m = (q - l) / q / (KG[a] + KG[b]), ma = m * KG[b], mb = m * KG[a]; X[a] += dx * ma; Y[a] += dy * ma; X[b] -= dx * mb; Y[b] -= dy * mb; } for (let i = 0; i < COUNT; i++) if (Y[i] < FAT[i]) Y[i] = FAT[i]; }
    let fell = 0; for (let i = 0; i < COUNT; i++) fell += V[i] * KG[i]; fell /= ALL;
    let on = 0; for (let i = 0; i < COUNT; i++) if (Y[i] <= FAT[i] + .004) on += KG[i];
    let hit = 0; o.down = on / ALL; const flat = o.flat || 0, share = on ? Math.min(16, ALL / on) * (1 - flat) : 0, whole = on ? slow * flat * h : 0;
    for (let i = 0; i < COUNT; i++){ const was = V[i]; U[i] = clamp((X[i] - px[i]) / h, -90, 90) * .9995; V[i] = clamp((Y[i] - py[i]) / h, -14, 14) * .9995;
      if (whole) U[i] -= Math.sign(U[i]) * Math.min(Math.abs(U[i]), whole);
      if (Y[i] <= FAT[i] + .004){ if (was < -1.2) hit = Math.max(hit, -was * KG[i] / 14); if (V[i] > 0) V[i] *= .25; const c = Math.min(Math.abs(U[i]), slow * share * h + mu * Math.max(0, -was - .3)); U[i] -= Math.sign(U[i]) * c; } }
    /* a body gives, it doesn't spring back: the road never sends it up faster than a dull knock would */
    if (on){ let up = 0, go = 0; for (let i = 0; i < COUNT; i++){ up += V[i] * KG[i]; go += U[i] * KG[i]; } up /= ALL; go = Math.abs(go / ALL); const top = Math.max(.3, -fell * .3, Math.min(2.2, go * .14)); if (up > top) for (let i = 0; i < COUNT; i++) V[i] -= up - top; }
    /* a body that rolls along the road loses its turn quickly */
    const calm = o.down > .03 ? o.settle || 0 : 0; if (calm){ let mx = 0, my = 0, mu2 = 0, mv = 0, L = 0, I = 1e-6; for (let i = 0; i < COUNT; i++){ mx += X[i] * KG[i]; my += Y[i] * KG[i]; mu2 += U[i] * KG[i]; mv += V[i] * KG[i]; } mx /= ALL; my /= ALL; mu2 /= ALL; mv /= ALL; for (let i = 0; i < COUNT; i++){ const x = X[i] - mx, y = Y[i] - my; L += KG[i] * (y * (U[i] - mu2) - x * (V[i] - mv)); I += KG[i] * (x * x + y * y); } const flatly = Math.abs(Math.sin(turnOf(o, H, N))), w = L / I * Math.min(1, calm * h * clamp((flatly - .55) * 3, .06, 1)); for (let i = 0; i < COUNT; i++){ U[i] -= w * (Y[i] - my); V[i] += w * (X[i] - mx); } }
    o.hit = hit; }
  /* the body always moves in steps of the same size, whatever the game's own step is: a joint pushed back in a shorter step would come out faster */
  const steps = (w, dt) => { const a = (w.acc || 0) + dt * 240, n = Math.floor(a + 1e-6); w.acc = a - n; return Math.min(12, n); };
  const vx = o => { let a = 0; for (let i = 0; i < COUNT; i++) a += o.u[i] * KG[i]; return a / ALL; }, mid = o => { let a = 0; for (let i = 0; i < COUNT; i++) a += o.x[i] * KG[i]; return a / ALL; }, stir = o => { let a = 0; for (let i = 0; i < COUNT; i++) a += (o.u[i] * o.u[i] + o.v[i] * o.v[i]) * KG[i]; return Math.sqrt(a / ALL); };

  /* ---- on the bike: the pose for hands on the bars and feet on the pegs. Metres from the rear axle ---- */
  const sport = style => { const B = BIKES.of(style); return !B || !!B.sport; };
  function seat(style){ const B = BIKES.of(style) || BIKES.of("superbike"), J = B.pose({ tuck:B.sport ? .27 : .14, down:0 }); return { hip:[J.hip[0], J.hip[1] - .03], t:J.lean, hand:J.hand, foot:[J.far[0] + (B.sport ? .06 : -.02), J.far[1] + .025], mid:B.B[0] / 2 }; }      /* from the bike's own pose (61i, 61j), so any bike seats its rider right */
  function two(ax, ay, bx, by, l1, l2, s){ const dx = bx - ax, dy = by - ay, d = clamp(Math.hypot(dx, dy), .06, (l1 + l2) * .998), a = Math.atan2(dx, -dy), q = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), e = Math.PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)); return [a + s * q, e]; }
  function riding(style){ const s = seat(style), [hx, hy] = s.hip, t = s.t, nx = hx + Math.sin(t) * TRUNK, ny = hy + Math.cos(t) * TRUNK, l = two(hx, hy, s.foot[0], s.foot[1], THIGH, SHIN, 1), a = two(nx, ny, s.hand[0], s.hand[1], UPPER, FORE, -1); return { p:[t, sport(style) ? -.5 : -.1, l[0] + t, l[1], l[0] + t, l[1], a[0] + t, a[1], a[0] + t, a[1]], x:hx - s.mid, y:hy }; }

  /* ---- which fall it is ---- */
  function kind(o){
    const v = o.v; if (v < 4.2) return "tip"; if (o.air) return "land"; if (o.front) return "over";
    if (o.lock) return o.grip > .82 && !o.lean && sport(BODIES[S.bodyIdx].style) && v > 8 ? "over" : "low";      /* a locked front wheel: with grip and upright the tail comes up, else it folds under */
    if (o.caught) return "high"; return "low"; }
  /* what was hit, from the thing itself */
  const what = c => !c ? "" : c.kind === "wreck" || c.style === undefined && c.kind ? "thing" : /truck|bus|box|semi|firetruck|ambulance|van/.test(c.style || c.kind || "") ? "truck" : "car";

  const loose = () => /^(offroad|rally|desert)$/.test(S.mode) || !!S.offroad, slick = () => /rain|storm/.test(S.cond), snow = () => S.cond === "snow";
  /* o: { kind, v (before), after (of the bike once it has hit), dir, what, rel, side, seed, lot, quiet } */
  function start(o){
    const style = BODIES[S.bodyIdx].style, k = o.kind, v = Math.max(k === "tip" ? .2 : 3, o.v), dir = o.dir < 0 ? -1 : 1, R = riding(style), man = place(body(), R.p, R.x, R.y);
    const mu = snow() ? .24 : (sport(style) ? .43 : .55) * (slick() ? .80 : loose() ? 1.15 : 1), muMan = snow() ? .32 : (slick() ? .55 : loose() ? .62 : .68);
    const harm = window.HARM || typeof HARM === "object" && HARM, r = harm && !o.quiet ? harm.take(Object.assign({ kind:k, v, what:o.what || (k === "over" ? "road" : ""), rel:o.rel, side:dir, wet:slick() || snow(), dirt:loose(), seed:o.seed, lot:o.lot, force:o.force })) : null;
    const v1 = k !== "over" ? v : o.what ? clamp(o.after === undefined ? v * .25 : o.after, 0, v) : v * .84, long = v1 / mu / G, film = Math.min(1, 2.5 / Math.max(.1, long));      /* film: how much of the real time is shown */
    const w = { fall:k, kind:"spin", t:0, dur:9, up:0, v0:v, dir, turns:0, side:clamp(S.latVel || 0, -3, 3) * .5 + dir * .4, yaw0:S.yaw || 0, yaw:clamp(S.yaw || 0, -.8, .8), ang:0, hop:0, beat:0, from:S.damage, style, man, r, phase:"fall", pt:0, seed:o.seed || Math.random() * 99, face:1, mate:0,
      b:{ v:v1, y:0, vy:0, roll:0, rv:0, yawv:0, pit:0, pv:0, slow:mu * G / film, down:0 }, slowMan:muMan * G / film, muMan, what:o.what || "", bits:[], x0:S.distance, scr:null, last:v1, limp:0 };
    const m = w.man; for (let i = 0; i < COUNT; i++){ m.u[i] = v; m.v[i] = 0; } m.aim = P.slide; m.tone = 6; w.goal = k === "low" || k === "land" ? -clamp(.7 + v * .13, 1, 4.6) : k === "high" ? clamp(1.9 + v * .07, 2, 4.2) : k === "over" ? clamp(1.2 + v * .15, 1.6, 5.5) : 0;
    /* stopping later or sooner than the bike by about that much, so both stay in the picture */
    const far = v1 * v1 / 2 / w.b.slow; w.slowMan = clamp((k === "over" ? v * v * .55 : v * v) / 2 / Math.max(.8, far + w.goal), k === "over" ? 5.5 : 3.4, 60);
    if (k === "over"){ w.b.pv = 1.7 + v * .10; fling(m, o.what ? clamp(Math.max(v1 + 2.6, v * .55), 2.6, 60) : v * 1.02, 2.1 + v * .03, 3.4 + Math.min(2.4, v * .06)); m.aim = P.fly; m.tone = 5; }
    if (k === "land"){ w.b.vy = 0; w.b.rv = dir * 2; S.shake = 1; }
    if (k === "tip"){ w.b.slow = 2.2; w.b.v = Math.min(w.b.v, .8); w.phase = "tip"; }
    S.speed = v1; S.wreck = w; return w; }
  function fling(m, u, up, om){ const cx = mid(m), cy = m.y[N] * .5 + m.y[H] * .5; for (let i = 0; i < COUNT; i++){ m.u[i] = u + om * (m.y[i] - cy); m.v[i] = up - om * (m.x[i] - cx); } }

  const play = (n, o) => { if (window.sfx) sfx(n, o); }, thump = g => { if (typeof burst === "function") try{ burst({ type:"lowpass", freq:300, freqEnd:70, gain:clamp(g, .05, .5), dur:.15 }); }catch(e){} };
  /* parts that come off, by what hits the road */
  function shed(w, n, col){ for (let i = 0; i < n; i++) w.bits.push({ x:S.distance - w.x0 + (Math.random() - .4) * 1.2, y:.25 + Math.random() * .4, u:w.b.v * (.75 + Math.random() * .5), v:1 + Math.random() * 2.6, a:Math.random() * 6, w:(Math.random() - .5) * 22, k:i % 4, c:col || "", s:.05 + Math.random() * .09, t:0 }); if (w.bits.length > 26) w.bits.splice(0, w.bits.length - 26); }

  function slam(w, g){ S.shake = Math.max(S.shake, clamp(g, .3, 1)); audioClunk(clamp(.8 + g * .5, .8, 1.5), "crash"); play("crunch", { gain:clamp(.35 + g * .6, .3, 1) }); if (!DBG.god && w.fall !== "tip") shed(w, 3 + Math.round(g * 4)); w.b.down = 1; }
  function bike(w, dt){
    const b = w.b, k = w.fall, d = w.dir, LIE = 1.36, was = b.v;
    if (Math.abs(S.speed - w.last) > .4){ const lost = w.last - S.speed; b.v = Math.max(0, S.speed); if (lost > 2) slam(w, clamp(lost / 14, .3, 1)); }      /* something stopped it on the way (99a) */
    if (k === "low" || k === "land"){ if (!b.down){ b.rv += (k === "land" ? 16 : 12) * d * dt; } }
    else if (k === "high"){ if (w.t < .30){ b.roll += (d * .52 - b.roll) * Math.min(1, dt * 9); w.yaw += (d * .55 - w.yaw) * Math.min(1, dt * 7); } else if (!w.snap){ w.snap = 1; b.rv = -d * 9.5; b.vy = 2.3 + Math.min(1.6, w.v0 * .035); fling(w.man, w.v0 * 1.04, 3.3 + Math.min(1.9, w.v0 * .05), 4.6 + Math.min(1.6, w.v0 * .03)); w.man.aim = P.fly; w.man.tone = 5; w.off = 1; b.v *= .9; S.shake = 1; play("tyre_chirp", { gain:1.2 }); } else w.yaw *= Math.exp(-dt * 2); }
    else if (k === "over"){ if (!b.down){ b.pv -= (Math.cos(b.pit) * 5.2 + (b.pv < .3 ? 7 : 1)) * dt; b.pit = clamp(b.pit + b.pv * dt, 0, 1.2); if (b.pit >= 1.2) b.pv = Math.min(b.pv, -.4); if (b.pv < .3) b.rv += 6.5 * d * dt; } }
    if (k !== "tip"){
      if (!b.down || b.y > 0){ b.roll += b.rv * dt; b.vy -= G * dt; b.y = Math.max(0, b.y + b.vy * dt); if (b.y <= 0) b.vy = 0; if (k === "high" ? w.snap && Math.abs(b.roll) >= LIE && Math.sign(b.roll) === -d && b.y <= .02 : Math.abs(b.roll) >= LIE){ b.roll = Math.sign(b.roll) * LIE; b.rv = 0; if (!b.down){ slam(w, clamp(.35 + w.v0 / 34, .4, 1)); b.yawv = d * (.5 + Math.min(1.9, w.v0 * .055)); } } if (k === "high" && Math.abs(b.roll) > LIE) b.roll = Math.sign(b.roll) * LIE; }
      if (b.down){ b.pit *= Math.exp(-dt * 7); { /* the bike comes to rest short of a rider who lies ahead of it, never on top of them */
          const o = w.off || k === "over" ? w.man : null, ahead = o ? mid(o) - (S.distance - w.x0) : 0, u = o ? Math.abs(vx(o)) : 0; b.hold = o && w.land && ahead > .6 && k !== "low" && k !== "land" ? clamp(b.v * b.v / 2 / Math.max(.5, ahead + u * u / 2 / Math.max(4.5, w.slowMan) - 2) / b.slow, 1, 3.2) : 1; }
        b.v = Math.max(0, b.v - b.slow * b.hold * dt * (.9 + .2 * Math.sin(w.t * 9 + w.seed))); w.yaw += b.yawv * dt * clamp(b.v / 6, 0, 1); b.yawv *= Math.exp(-dt * .35); if (b.v > 5 && Math.random() < dt * b.v * .10 && w.bits.length < 20) shed(w, 1); }
      else b.v = Math.max(0, b.v - (k === "over" ? 4 : 2.5) * dt); }
    else b.v = Math.max(0, b.v - (b.down ? 3 : .6) * dt);
    S.speed = b.v; S.distance += b.v * dt; S.lat += w.side * clamp(b.v / Math.max(6, w.v0), 0, 1) * dt * .22; w.last = S.speed; w.ang = b.roll; w.hop = b.y; return was; }

  /* the body until it lies still */
  function tumble(w, dt){
    const m = w.man, k = w.fall, r = w.r, bx = S.distance - w.x0, R = riding(w.style);
    if (!w.off && k !== "over"){      /* still on it: they go down with the bike, onto the hip, and only then let go */
      const lay = k === "high" ? 0 : ez((Math.abs(w.b.roll) - .12) / 1.05), q = 1 - Math.cos(w.b.roll * (k === "high" ? .6 : 1)), was = m.y[H]; place(m, mixP(R.p, P.slide, lay), 0, 0); const dy = -floor(m), y = (R.y * (1 - q * .5) + w.b.y) * (1 - lay) + dy * lay; for (let i = 0; i < COUNT; i++){ m.x[i] += bx + R.x - lay * .25; m.y[i] = Math.max(FAT[i], m.y[i] + y); m.u[i] = w.b.v; m.v[i] = Math.min(0, (m.y[H] - was) / dt) * .5; }
      if (lay >= 1){ w.off = 1; w.land = w.t; w.slid = 1; S.shake = Math.max(S.shake, .5); thump(.3); if (window.FALLFX) FALLFX.dust(w, mid(m), .7); } return; }
    const sp = Math.abs(vx(m)), still = r && (r.died || r.sev >= 4 || r.inj.some(i => i.a === "head" && i.lv >= 3));
    if (m.down > .02 && !w.land){ w.land = w.t; } const since = w.land ? w.t - w.land : 0;
    /* in the air arms go out, on the ground they pull in, then the body stretches out and slides. Who is knocked out does nothing */
    const lying = Math.abs(wrap(turnOf(m, H, N)));
    m.flat = w.slid ? .92 : w.land && since > .45 ? .85 : .5; m.settle = w.slid ? 6 : since > .35 ? clamp((since - .35) * 14, 0, 14) : 0; m.tone = still && w.land ? Math.max(.4, 4 - since * 14) : w.land ? 5.5 : 5; m.aim = !w.land ? (k === "low" || k === "land" ? P.slide : P.fly) : k === "low" || k === "land" ? (sp < 1.2 ? P.back : P.slide) : since < .55 && sp > 3 ? P.tuck : wrap(turnOf(m, H, N)) > 0 && lying > .8 ? (sp > 1.5 ? P.brace : P.belly) : sp > 1.5 ? P.slide : P.back;
    /* on the head or the shoulders with the legs in the air: nobody stands there, the road takes the top away and the rest comes over */
    if (w.land && !w.slid && m.y[D] < m.y[H] - .3 && lying > 1.9){ m.flat = .1; m.settle = 0; const push = 18 * dt * (Math.sin(turnOf(m, H, N)) < -.25 ? -1 : 1); m.u[H] += push; m.u[KN] += push; m.u[KF] += push; m.u[N] -= push * .5; m.u[D] -= push * .5; }
    if (w.land && m.aim[0] < 0 && !still){ const t = wrap(turnOf(m, H, N)); if (t < -.6){ const up = Math.max(0, 1.52 + t); m.aim = m.aim.slice(); if (m.aim[3] < .9) m.aim[2] = Math.min(m.aim[2], up); if (m.aim[5] < .9) m.aim[4] = Math.min(m.aim[4], up); } }      /* on the back the legs trail on the road */
    const h = 1 / 240, n = steps(w, dt), ahead = mid(m) - bx, grip = (k === "over" || k === "high") && w.land ? clamp(sp * sp / 2 / Math.max(.6, w.b.v * w.b.v / 2 / w.b.slow + w.goal - ahead), 4.5, 60) : w.slowMan * clamp(1 + (ahead - Math.max(0, w.goal) + .8) * .55, .8, 5); let hit = 0;
    for (let i = 0; i < n; i++){ tick(m, h, w.muMan * .75, ahead < Math.min(0, w.goal) - .3 ? w.slowMan * .35 : grip); hit = Math.max(hit, m.hit); }
    if (hit > 1.6 && w.t - (w.knock || -9) > .16){ w.knock = w.t; thump(hit * .07); S.shake = Math.max(S.shake, clamp(hit * .06, .1, .7)); if (!S.uiPaused && window.FALLFX) FALLFX.dust(w, mid(m), Math.min(1, hit / 6)); }
  }

  /* ---- on their feet again. A list of poses, then the walk, then the lift ---- */
  const at = (w, dt) => { w.pt += dt; };
  function pose(w, p, fix){      /* sets the body in a pose with the point fix staying where it is on the road */
    const m = w.man, f = w.face, X = fix === undefined ? 0 : m.x[fix]; place(m, p, 0, 0); const dy = -floor(m); for (let i = 0; i < COUNT; i++){ m.x[i] *= f; m.y[i] += dy; } const dx = X - m.x[fix === undefined ? 0 : fix]; for (let i = 0; i < COUNT; i++) m.x[i] += dx; w.pose = p; }
  function plan(w){
    const m = w.man, p = read(m), t = wrap(p[0]), r = w.r, sev = r ? r.sev : 0, arm = r && r.inj.some(i => /^(arm|hand|chest)/.test(i.a) && i.lv >= 2), leg = r && r.inj.some(i => /^(leg|foot|hips)/.test(i.a) && i.lv >= 2);
    w.sev = sev; w.stay = !!r && r.care; w.p0 = p; w.arm = arm; w.leg = leg; const slow = sev >= 2 ? 1.2 : sev === 1 ? 1 : .8;
    w.keys = w.stay ? [[t > 0 ? P.belly : P.back, .5, H]] : t > .55 && t < 2.6 ? [[P.push, .34, WN], [P.four, .34, WN], [P.knee, .36, AN], [P.half, .30, AN], [arm ? P.hurt : P.stand, .30, AN]] : [[P.sit, .42, H], ...(sev >= 2 ? [[P.hug, .4, H]] : []), [P.squat, .40, AN], [P.half, .28, AN], [arm ? P.hurt : P.stand, .30, AN]];
    w.keys = w.keys.map(k => [k[0], k[1] * slow, k[2]]); w.phase = w.stay ? "lie" : "rise"; w.pt = 0; w.kn = 0; w.rest = .10 + (sev >= 2 ? .6 : sev ? .15 : 0); }
  function rise(w, dt){
    if (w.rest > 0){ w.rest -= dt; return; } const k = w.keys[w.kn]; w.pt += dt; const u = clamp(w.pt / k[1], 0, 1); pose(w, mixP(w.p0, k[0], ez(u)), k[2]);
    if (u >= 1){ w.p0 = k[0].slice(); w.pt = 0; if (++w.kn >= w.keys.length){ w.phase = "walk"; w.gait = 0; } } }
  function walk(w, dt){
    const m = w.man, to = S.distance - w.x0 - .22, gap = to - m.x[H], way = gap < 0 ? -1 : 1, v = w.leg ? 1.15 : w.sev >= 2 ? 1.9 : Math.abs(gap) > 1.6 ? w.sev ? 2.9 : 3.6 : 2;
    if (Math.abs(gap) < v * dt + .02){ w.phase = "lift"; w.pt = 0; w.p0 = w.pose.slice(); w.lift0 = w.b.roll; w.yawL = wrap(w.yaw); w.faceL = w.face; w.face = 1; if (w.faceL < 0) w.pose = w.p0 = P.stand.slice(); return; }
    w.face = way; w.gait += dt * v / (v > 2.4 ? 1.7 : 1.32) * 6.28319; const s = Math.sin(w.gait), c = Math.cos(w.gait), run = v > 2.4 ? 1.4 : v < 1 ? .62 : 1, up = w.arm ? P.hurt : P.stand, lame = w.leg ? .45 : 1;
    const p = up.slice(); p[0] = (w.arm ? .16 : .06) + (run > 1.2 ? .14 : 0) + (w.leg ? .06 * s : 0); p[2] = .42 * run * s * lame + .06; p[3] = Math.max(.06, .75 * run * Math.max(0, c) * lame + .08); p[4] = -.42 * run * s + .06; p[5] = Math.max(.06, .75 * run * Math.max(0, -c) + .08); if (!w.arm){ p[6] = -.40 * run * s; p[7] = .25 + (run > 1.2 ? .95 : 0); p[8] = .40 * run * s; p[9] = .25 + (run > 1.2 ? .95 : 0); }
    const x = m.x[H] + way * v * dt; place(m, p, 0, 0); const dy = -floor(m); for (let i = 0; i < COUNT; i++){ m.x[i] = x + m.x[i] * way; m.y[i] += dy; } w.pose = p; }
  function lift(w, dt){
    const T = w.sev >= 2 ? 1.25 : .85, b = w.b; w.pt += dt; const u = w.pt / T, bx = S.distance - w.x0;
    if (u < .22) pose(w, mixP(w.p0, P.bend0, ez(u / .22)), AN);
    else if (u < 1){ const q = ez((u - .22) / .78); b.roll = w.lift0 * (1 - q); w.yaw = w.yawL * (1 - q); pose(w, mixP(P.bend0, P.bend1, q), AN); w.p0 = P.bend1; }
    else { const R = riding(w.style), q = ez((w.pt - T) / .38); b.roll = 0; w.yaw = 0; if (!w.from2) w.from2 = [w.man.x[H] - bx, w.man.y[H]]; place(w.man, mixP(P.bend1, R.p, q), bx + w.from2[0] + (R.x - w.from2[0]) * q, w.from2[1] + (R.y - w.from2[1]) * q + Math.sin(q * 3.14) * .10); if (q >= 1) return true; } return false; }
  /* at walking pace: the foot misses, the bike is too heavy, it goes down slowly and they step off */
  function tip(w, dt){
    const b = w.b, R = riding(w.style), bx = S.distance - w.x0, T = 1.05; w.pt += dt; const u = clamp(w.pt / T, 0, 1);
    if (!b.down){ b.rv += (.9 + Math.abs(b.roll) * 7) * w.dir * dt; b.roll += b.rv * dt; if (Math.abs(b.roll) >= 1.36){ b.roll = w.dir * 1.36; slam(w, .42); w.hitT = w.pt; } }
    const off = ez((w.pt - .18) / .55), hold = P.bend0; const p = mixP(R.p, hold, off), y0 = R.y, m = w.man; place(m, p, 0, 0); const dy = -floor(m); for (let i = 0; i < COUNT; i++){ m.x[i] += bx + R.x * (1 - off) - .25 * off; m.y[i] += y0 * (1 - off) + dy * off; } w.pose = p; if (off < 1) w.keep = m.x[H];
    if (b.down && w.pt - w.hitT > (w.r && w.r.sev ? .55 : .3)){ w.sev = w.r ? w.r.sev : 0; w.arm = w.r && w.r.inj.some(i => /^(arm|hand)/.test(i.a) && i.lv >= 2); w.leg = w.r && w.r.inj.some(i => /^(leg|foot)/.test(i.a) && i.lv >= 2); w.stay = !!(w.r && w.r.care); w.phase = w.stay ? "lie" : "lift"; w.lift0 = b.roll; w.yawL = w.yaw; w.p0 = p; w.pt = 0; } }

  function core(dt, w){
    S.time += dt; w.t += dt; const E = eng(), u = clamp(1 - w.b.v / Math.max(1, w.v0), 0, 1);
    S.throttle = 0; S.brake = 0; S.steer *= Math.exp(-dt * 6); S.slip = w.phase === "fall" ? .7 * (1 - u) : 0; S.spinW = 0; S.pushUse = 0; S.fuelCut = false; S.latVel = 0; S.yawVel = 0; S.slideA = 0; S._attitude = 0; S.lockF = S.lockR = 0; S.load *= Math.exp(-dt * 4); if (S.engineOn) S.rpm += (E.idle - S.rpm) * (1 - Math.exp(-dt / .4));
    if (w.t > .25 && S.engineOn && !E.electric){ S.engineOn = false; S.stalled = true; refreshStartUI(); }      /* it cuts out when it lies down */
    bike(w, dt); bits(w, dt); let done = false;
    if (w.phase === "fall"){ tumble(w, dt); if (w.t > 1 && w.b.v < 1.5 && (Math.abs(vx(w.man)) < .45 && w.man.down > .2 && (w.man.y[H] < .24 || (w.calm = (w.calm || 0) + dt) > .7) || w.t > 5.5)) plan(w); }
    else if (w.phase === "tip") tip(w, dt); else if (w.phase === "rise") rise(w, dt); else if (w.phase === "walk") walk(w, dt); else if (w.phase === "lift") done = lift(w, dt);
    else if (w.phase === "lie"){ w.pt += dt; const m = w.man; if (w.pt < .5) for (let n = steps(w, dt); n > 0; n--) tick(m, 1 / 240, .7, 20); if (!w.told && w.pt > .7){ w.told = 1; if (window.HOSPITAL) HOSPITAL.scene(w); else w.free = 1; } if (w.free) done = true; }
    if (w.skip && /rise|walk|lift/.test(w.phase) && w.pt + w.kn > .1) done = true;
    if (done) w.done = 1; }
  function bits(w, dt){ for (const q of w.bits){ q.t += dt; q.v -= G * dt; q.x += q.u * dt; q.y += q.v * dt; if (q.y < .02){ q.y = .02; q.v = q.v < -1.4 ? -q.v * .22 : 0; q.u -= Math.sign(q.u) * Math.min(Math.abs(q.u), 9 * dt); q.w *= Math.exp(-dt * 6); } q.a += q.w * dt; } }
  /* tapping while they get up goes straight to riding on */
  if (typeof window !== "undefined" && window.addEventListener) window.addEventListener("pointerdown", () => { const w = S.wreck; if (w && w.fall && /rise|walk|lift/.test(w.phase)) w.skip = 1; }, true);

  /* ---- what brings a rider down without hitting anything. Once a step, from 39 ---- */
  const see = { slide:0, at:-9, lock:0, stall:false };
  function watch(dt, busy){
    if (!onBike() || busy){ see.slide = see.lock = 0; return null; } const v = Math.abs(S.speed), a = Math.abs(S.slideA || 0), risk = S.assist === "casual" ? .35 : S.assist === "real" ? 1.35 : 1, grip = gripFactor(), dir = Math.sign(S.slideA) || Math.sign(S.steer) || 1;
    if (a > .42 && v > 12){ see.slide = Math.max(see.slide, a); see.at = S.time; }
    /* the tail was out, the gas went off and the tire grips again all at once */
    if (see.slide && a < .20){ const quick = S.time - see.at < .30, off = S.throttle < .25 && grip > .72; const go = quick && off && Math.random() < .55 * risk * clamp(see.slide / .7, .5, 1.4); see.slide = 0; if (go) return { kind:"high", v, dir }; } else if (S.time - see.at > .5) see.slide = 0;
    /* no ABS and the front wheel stands still */
    see.lock = S.lockF > .6 && v > 7 && S.brake > .5 ? see.lock + dt : Math.max(0, see.lock - dt * 3);
    if (see.lock > (Math.abs(S.steer) > .12 || grip < .7 ? .38 : .8) / risk){ see.lock = 0; return { kind:kind({ v, lock:1, grip, lean:Math.abs(S.steer) > .12 }), v, dir }; }
    /* nearly standing, the bars turned and the front brake grabbed */
    if (v > .7 && v < 3 && Math.abs(S.steer) > .30 && S.brake > .75){ see.tip = (see.tip || 0) + dt; if (see.tip > .22){ see.tip = -4; if (Math.random() < .5 * risk) return { kind:"tip", v, dir:Math.sign(S.steer) }; } } else see.tip = Math.min(0, (see.tip || 0) + dt);
    return null; }
  /* off a ramp and down again: crooked, or with the brake or the bars held over */
  function landed(v, flips, clean){ const risk = S.assist === "casual" ? .3 : 1, bad = (!clean && flips > .18 ? 1 : 0) + (S.brake > .4 ? .55 : 0) + clamp((Math.abs(S.steer) - .25) * 1.3, 0, .6); return Math.random() < bad * risk ? { kind:"land", v, dir:Math.sign(S.steer) || 1 } : null; }

  return { H, N, D, KN, AN, KF, AF, EN, WN, EF, WF, COUNT, FAT, M, P, body, place, read, riding, kind, what, start, core, watch, landed, floor, mid, stir, loose, slick, snow, tick };
})();
