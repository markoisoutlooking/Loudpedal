/* ================================================================
   FALLS: how a motorcycle and its rider come apart.
   39 decides that it happens and moves S.wreck; this file moves the bike
   and what holds the rider to it. The rider is a BODY (39a1): loose joints
   with weight, that hit the road, the bike, cars, railings and curbs.
   61o3 draws both, HARM (39a) says what it does to them.
     FALLS.kind(why)    "low" "high" "over" "land" "tip", from what the bike was doing
     FALLS.start(o)     begins one and gives S.wreck
     FALLS.core(dt, w)  one step
   Low side: a tire lets go, the bike lies down and the rider goes down with it.
   High side: the sliding tire grips again, the bike snaps up and flings the rider over it.
   Over the bars: the bike stops, the rider doesn't. Tip-over: at walking pace.
   x from where it began, y up, z = S.lat in metres (towards you). A slide of over 2.5 seconds is shown a bit shorter.
   The same seed gives the same fall.
   ================================================================ */
var FALLS = (() => {
  const B = BODY, { COUNT, KG, ALL, THIGH, SHIN, UPPER, FORE, mid, stir } = B, TRUNK = .445, G = 9.81, U = 4.17, H = B.PL, STEP = 1 / 240;
  const wrap = a => a - 6.28319 * Math.round(a / 6.28319), ez = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); }, hash = s => { const x = Math.sin(s * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x); };
  /* poses as in BODY.pose: ten angles, then how far arms and legs are out and how the spine bends */
  const P = {
    fly:[[.55, -.35, .45, .75, .10, .45, 2.35, .45, 1.9, .7], { lo:.28, ll:.40, ao:.45, al:.60, sb:-.12, ft:1.05 }], guard:[[1, .55, 1.15, 1.25, .85, 1.45, 1.75, 1.95, 1.45, 2.1], { lo:.16, ll:.26, ao:.35, al:.30, sb:.55, ft:1.1 }], skid:[[-1.25, .55, .45, .60, .20, .95, .85, .55, .10, .9], { lo:.35, ll:.22, ao:.65, al:.75, sb:.18, ft:1.0 }],
    sit:[[-.38, .32, 1.80, 1.75, 1.45, 1.20, -.55, .15, -.70, .2], { lo:.22, ll:.30, ao:.35, al:.40, sb:.30 }], hug:[[.02, .45, 1.95, 1.85, 1.65, 1.5, .95, 1.6, .80, 1.55], { lo:.16, ll:.2, ao:.1, sb:.45 }],
    side:[[1.52, .05, 1.25, 1.35, .85, 1.25, 1.45, .95, .95, 1.15], { sb:.30, lo:.05, ll:.1, ft:1.1 }], push:[[1.44, -.35, .02, .10, -.02, .14, .95, 2.0, .90, 2.05], { lo:.20, ll:.16, ao:.50, al:.50, sb:-.10, ft:.8 }], four:[[1.34, -.40, 1.42, 1.72, 1.36, 1.66, 1.42, .10, 1.36, .14], { lo:.14, ll:.14, ao:.12, al:.12, sb:.10, ft:1.0 }],
    knee:[[.42, .10, 1.75, 1.50, .15, 1.55, .85, .75, .45, .55], { lo:.12, ll:.10, ao:.18, sb:.18 }], squat:[[.78, -.35, 2.05, 2.05, 1.95, 2.0, 1.15, .45, 1.0, .5], { lo:.22, ll:.22, sb:.25 }], half:[[.62, -.20, 1.15, .95, .70, .85, 1.05, .25, .55, .4], { lo:.12, sb:.22 }],
    stand:[[.03, .04, .06, .06, -.03, .07, .06, .20, -.04, .22], { lo:.07, ao:.12 }], hurt:[[.16, .24, .10, .12, .02, .12, .30, 1.45, .45, 1.55], { lo:.09, ao:.08, sb:.14 }], bend0:[[.95, -.10, 1.30, .75, 1.00, .60, 1.40, .25, 1.30, .3], { lo:.16, ll:.16, sb:.25 }], bend1:[[.34, .10, .45, .25, .28, .18, 1.25, .30, 1.15, .35], { lo:.12, sb:.12 }],
    drag:[[1.38, -.25, .20, .35, .02, .60, 1.9, .6, .7, .8], { lo:.25, ll:.30, ao:.55, al:.65, sb:.05, ft:.95 }] };
  const POSE = (n, x) => B.pose(P[n][0], Object.assign({}, P[n][1], x)), AIM = n => B.aim(P[n][0], P[n][1], n);
  /* the body always moves in steps of the same size, whatever the game's own step is */
  const steps = (w, dt) => { const a = (w.acc || 0) + dt * 240, n = Math.floor(a + 1e-6); w.acc = a - n; return Math.min(12, n); };

  /* ---- on the bike: the pose for hands on the bars and feet on the pegs ---- */
  const sport = style => { const B = BIKES.of(style); return !B || !!B.sport; };
  function seat(style){ const B = BIKES.of(style) || BIKES.of("superbike"), J = B.pose({ tuck:B.sport ? .27 : .14, down:0 }); return { hip:[J.hip[0], J.hip[1] - .03], t:J.lean, hand:J.hand, foot:[J.far[0] + (B.sport ? .06 : -.02), J.far[1] + .025], mid:B.B[0] / 2 }; }      /* from the bike's own pose (61i, 61j), so any bike seats its rider right */
  function two(ax, ay, bx, by, l1, l2, s){ const dx = bx - ax, dy = by - ay, d = clamp(Math.hypot(dx, dy), .06, (l1 + l2) * .998), a = Math.atan2(dx, -dy), q = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), e = Math.PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)); return [a + s * q, e]; }
  function riding(style){ const s = seat(style), [hx, hy] = s.hip, t = s.t, nx = hx + Math.sin(t) * TRUNK, ny = hy + Math.cos(t) * TRUNK, l = two(hx, hy, s.foot[0], s.foot[1], THIGH, SHIN, 1), a = two(nx, ny, s.hand[0], s.hand[1], UPPER, FORE, -1), bend = sport(style) ? .35 : .12; return { p:[t, sport(style) ? -.55 : -.12, l[0] + t, l[1], l[0] + t, l[1], a[0] + t, a[1], a[0] + t, a[1]], o:{ lo:.26, ao:.10, sb:bend, ft:1.35 }, x:hx - s.mid, y:hy }; }

  /* ---- which fall it is ---- */
  function kind(o){
    const v = o.v; if (v < 4.2) return "tip"; if (o.air) return "land"; if (o.front) return "over";
    if (o.lock) return o.grip > .82 && !o.lean && sport(BODIES[S.bodyIdx].style) && v > 8 ? "over" : "low";      /* a locked front wheel: with grip and upright the tail comes up, else it folds under */
    if (o.caught) return "high"; return "low"; }
  /* what was hit, from the thing itself */
  const what = c => !c ? "" : c.kind === "wreck" || c.style === undefined && c.kind ? "thing" : /truck|bus|box|semi|firetruck|ambulance|van/.test(c.style || c.kind || "") ? "truck" : "car";

  const loose = () => /^(offroad|rally|desert)$/.test(S.mode) || !!S.offroad, slick = () => /rain|storm/.test(S.cond), snow = () => S.cond === "snow";
  const play = (n, o) => { if (window.sfx) sfx(n, o); }, thump = g => { if (typeof burst === "function") try{ burst({ type:"lowpass", freq:300, freqEnd:70, gain:clamp(g, .05, .5), dur:.15 }); }catch(e){} };
  /* parts that come off, by what hits the road */
  function shed(w, n, col){ for (let i = 0; i < n; i++) w.bits.push({ x:S.distance - w.x0 + (Math.random() - .4) * 1.2, y:.25 + Math.random() * .4, u:w.b.v * (.75 + Math.random() * .5), v:1 + Math.random() * 2.6, a:Math.random() * 6, w:(Math.random() - .5) * 22, k:i % 4, c:col || "", s:.05 + Math.random() * .09, t:0 }); if (w.bits.length > 26) w.bits.splice(0, w.bits.length - 26); }

  function slam(w, g){ S.shake = Math.max(S.shake, clamp(g, .3, 1)); audioClunk(clamp(.8 + g * .5, .8, 1.5), "crash"); play("crunch", { gain:clamp(.35 + g * .6, .3, 1) }); if (!DBG.god && w.fall !== "tip") shed(w, 3 + Math.round(g * 4)); w.b.down = 1; }
  /* o: { kind, v (before), after (of the bike once it has hit), dir, what, rel, side, seed, lot, quiet } */
  function start(o){
    const style = BODIES[S.bodyIdx].style, k = o.kind, v = Math.max(k === "tip" ? .2 : 3, o.v), dir = o.dir < 0 ? -1 : 1, seed = o.seed || Math.random() * 99, R = riding(style), z0 = (S.lat || 0) * U, man = B.still(B.put(B.make(), B.pose(R.p, Object.assign({ at:[R.x, R.y, z0] }, R.o))), v);
    const mu = snow() ? .24 : (sport(style) ? .43 : .55) * (slick() ? .80 : loose() ? 1.15 : 1), muMan = snow() ? .32 : (slick() ? .55 : loose() ? .62 : .68);
    const harm = window.HARM || typeof HARM === "object" && HARM, r = harm && !o.quiet ? harm.take(Object.assign({ kind:k, v, what:o.what || (k === "over" ? "road" : ""), rel:o.rel, side:dir, wet:slick() || snow(), dirt:loose(), seed:o.seed, lot:o.lot, force:o.force })) : null;
    const v1 = k !== "over" ? v : o.what ? clamp(o.after === undefined ? v * .25 : o.after, 0, v) : v * .84, long = v1 / mu / G, film = Math.min(1, 2.5 / Math.max(.1, long));      /* film: how much of the real time is shown */
    const w = { fall:k, kind:"spin", t:0, dur:9, up:0, v0:v, dir, turns:0, side:clamp(S.latVel || 0, -3, 3) * .5 + dir * .4, yaw0:S.yaw || 0, yaw:clamp(S.yaw || 0, -.8, .8), ang:0, hop:0, beat:0, from:S.damage, style, man, r, phase:"fall", pt:0, seed, hurtBy:{}, end:r && r.end || o.end || null,
      b:{ v:v1, y:0, vy:0, roll:0, rv:0, yawv:0, pit:0, pv:0, slow:mu * G / film, down:0 }, slowMan:muMan * G / film, muMan, what:o.what || "", bits:[], x0:S.distance, scr:null, last:v1 };
    w.goal = k === "low" || k === "land" ? -clamp(.7 + v * .13, 1, 4.6) : k === "high" ? clamp(1.9 + v * .07, 2, 4.2) : k === "over" ? clamp(1.2 + v * .15, 1.6, 5.5) : 0;
    /* stopping later or sooner than the bike by about that much, so both stay in the picture */
    const far = v1 * v1 / 2 / w.b.slow; w.slowMan = clamp((k === "over" ? v * v * .55 : v * v) / 2 / Math.max(.8, far + w.goal), k === "over" ? 5.5 : 3.4, 60);
    /* what each limb does by itself: some of the muscles let go before others, never the same twice */
    man.slack = B.PULL.map((_, i) => { const g = i < 5 ? 1 : i < B.SPINE ? 2 : i < B.NECK ? 3 : i < B.ARMR ? 4 : i < B.ARML ? 5 : 6; return .35 + 1.3 * hash(seed + g * 3.7); }); man.tone = .9; man.aim = B.aim(R.p, R.o);
    w.out = r && (r.died || r.sev >= 4 || r.inj.some(i => i.a === "head" && i.lv >= 3)); w.hold = grips(w, R); if (o.what) for (let i = 0; i < COUNT; i++) man.u[i] = Math.min(v, 15);
    if (k === "over") w.b.pv = o.what ? .8 + Math.min(1.5, v * .05) : 1.7 + v * .10; if (o.stop) w.stop = Object.assign({}, o.stop, { x0:o.stop.x0 - w.x0, x1:o.stop.x1 - w.x0 }); if (k === "land"){ w.b.vy = 0; w.b.rv = dir * 2; S.shake = 1; } if (k === "tip"){ w.b.slow = 2.2; w.b.v = Math.min(w.b.v, .8); w.phase = "tip"; }
    S.speed = v1; S.wreck = w; w.was = where(w); return w; }

  /* ---- the bike as a solid thing: from metres on the bike (x from its middle, y up, z to the right) to the road and back ---- */
  const rho = w => w.fall === "high" ? -w.dir * w.b.roll : Math.abs(w.b.roll);      /* how far it leans towards you */
  const where = w => ({ x:S.distance - w.x0, z:(S.lat || 0) * U, y:w.b.y, r:rho(w), p:w.b.pit, a:w.yaw || 0 });
  const between = (a, b, t) => ({ x:a.x + (b.x - a.x) * t, z:a.z + (b.z - a.z) * t, y:a.y + (b.y - a.y) * t, r:a.r + (b.r - a.r) * t, p:a.p + (b.p - a.p) * t, a:a.a + (b.a - a.a) * t });
  const NOSE = .7;
  function out(q, x, y, z){ let c = Math.cos(q.p), s = Math.sin(q.p); const dx = x - NOSE, dy = y - .30; x = NOSE + dx * c + dy * s; y = .30 - dx * s + dy * c; c = Math.cos(q.r); s = Math.sin(q.r); const Y = y * c - z * s + .20 * Math.abs(s), Z = y * s + z * c; c = Math.cos(q.a); s = Math.sin(q.a); return [q.x + x * c + Z * s, q.y + Y, q.z - x * s + Z * c]; }
  function back(q, X, Y, Z){ let c = Math.cos(q.a), s = Math.sin(q.a); const a = X - q.x, d = Z - q.z; let x = a * c - d * s, z = a * s + d * c; c = Math.cos(q.r); s = Math.sin(q.r); let y = Y - q.y - .20 * Math.abs(s); const y1 = y * c + z * s; z = -y * s + z * c; y = y1; c = Math.cos(q.p); s = Math.sin(q.p); const dx = x - NOSE, dy = y - .30; return [NOSE + dx * c - dy * s, .30 + dx * s + dy * c, z]; }
  /* what holds: seat, pegs, hands. pull: how fast it brings a point back, tear: how far it stretches before it lets go */
  function grips(w, R){ const q = { x:0, z:(S.lat || 0) * U, y:0, r:0, p:0, a:0 }, m = w.man, l = []; const add = (i, pull, tear) => { const p = back(q, m.x[i], m.y[i], m.z[i]); l.push({ i, pull, tear, p }); }; for (const i of [B.PL, B.PR]) add(i, .45, .13); for (const i of [B.AL, B.AR]) add(i, .35, .10); for (const i of [B.WL, B.WR]) add(i, .40, .20); return l; }
  const free = (w, l) => { w.hold = w.hold.filter(h => !l.includes(h.i)); };

  /* ---- everything else that is hard. Boxes in the metres of the fall ---- */
  const TALL = { truck:3.2, bus:3.1, van:2.2, suv:1.8, pickup:1.8, ambulance:2.5, foodtruck:3 };
  function around(w){ const l = [], m = w.man, x = mid(m) + w.x0; if (window.SOLID) for (const b of SOLID.bodies()){ const o = b.o; if (b.ghost || o === w.skip || Math.abs(o.dist - x) > b.hl + 5 + Math.abs(vx(m)) * .06) continue; const wreck = b.k === "wreck" && o.kind !== "broken", h = b.k === "post" ? 1.1 : wreck ? 1.45 : (TALL[o.style] || TALL[o.kind] || 1.42) * (o.hScale || 1), c = o.dist - w.x0, z = (o.lat || 0) * U, hw = b.hw * U; l.push({ x0:c - b.hl, x1:c + b.hl, z0:z - hw, z1:z + hw, h:h > 1.6 || b.k === "post" ? h : .92, u:o.speed || 0, k:b.k === "post" ? "post" : "car", o }); if (h < 1.6 && b.k !== "post") l.push({ x0:c - b.hl * .48, x1:c + b.hl * .40, z0:z - hw * .86, z1:z + hw * .86, h, u:o.speed || 0, k:"car", o }); }
    if (w.stop) l.push(w.stop); return l; }
  function edges(){ if (S.mode === "parking") return { far:-99, near:99, e:99, step:0 }; const R = typeof roadSides === "function" ? roadSides(S.distance) : null, e = tarmacEdge() * U; let step = 0; try{ step = PWS.at(S.mode, S.distance).near.k === "pave" ? .12 : 0; }catch(q){} return { far:R && R.farWall && !R.farSoon ? -(R.far + .10) * U : -99, near:R && R.nearWall && !R.nearSoon ? (R.near + .10) * U : 99, e, step }; }
  const strike = (w, i, u, by) => { const a = B.areaOf(i), e = u * u; const h = w.hurtBy[a]; if (!h || e > h[0]) w.hurtBy[a] = [e, by]; };
  function world(w){
    const m = w.man, L = around(w).concat((w.solid || []).map(q => ({ x0:q.d - w.x0 - q.l, x1:q.d - w.x0 + q.l, z0:q.lat * U - q.w * U, z1:q.lat * U + q.w * U, h:.8, u:0, k:"post" }))), E = edges(), off = !w.hold.length, rub = w.muMan / .68, W = { rub, drag:0, n:1, i:0 }; W.ground = (x, z) => E.step && Math.abs(z) > E.e + .04 ? E.step : 0;
    const push = (i, k, d, h, by, soft) => { const was = k === "x" ? m.u[i] : k === "z" ? m.w[i] : m.v[i], into = -Math.sign(d) * was; if (into > 1.4) strike(w, i, into, by); m[k][i] += d; const P = k === "x" ? m.px : k === "z" ? m.pz : m.py; P[i] = m[k][i] - Math.sign(d) * Math.min(Math.abs(d) / h, soft || .8) * h; };
    W.block = (o, i, h) => { const X = o.x, Y = o.y, Z = o.z, f = B.FAT[i];
      if (Z[i] < E.far + f && Y[i] < 1.5){ push(i, "z", E.far + f - Z[i], h, "rail"); rail(w, i); } if (Z[i] > E.near - f && Y[i] < 1.5){ push(i, "z", E.near - f - Z[i], h, "rail"); rail(w, i); }
      if (E.step && Y[i] < E.step + f - .035){ const s = Z[i] < 0 ? -1 : 1, d = Math.abs(Z[i]) - E.e; if (d > -f && d < .16) push(i, "z", -s * (d + f), h, "kerb"); }
      for (const b of L){ if (Y[i] > b.h + f || X[i] < b.x0 - f || X[i] > b.x1 + f || Z[i] < b.z0 - f || Z[i] > b.z1 + f) continue; const a = X[i] - b.x0 + f, c = b.x1 + f - X[i], d = Z[i] - b.z0 + f, e = b.z1 + f - Z[i], g = b.h + f - Y[i], n = Math.min(a, c, d, e, g * .8);
        /* which side it came through decides, not only which is nearest: at speed a point is deep inside after one step */
        const px = o.px[i], wasF = px < b.x0 - f + .03, wasB = px > b.x1 + f - .03; if (wasF && g < .46 && b.k === "car"){ push(i, "y", Math.min(g, .035), h, b.k, 2.4); o.px[i] += (X[i] - px) * .05; w.met = b; continue; }      /* over the edge of a trunk or a windshield, not through it */ if (wasF && !(o.py[i] > b.h + f - .03)) push(i, "x", -a, h, b.k); else if (wasB && !(o.py[i] > b.h + f - .03)) push(i, "x", c, h, b.k); else if (n === g * .8) push(i, "y", g, h, b.k); else if (n === a) push(i, "x", -a, h, b.k); else if (n === c) push(i, "x", c, h, b.k); else if (n === d) push(i, "z", -d, h, b.k); else push(i, "z", e, h, b.k); w.met = b; }
      /* the bike, once nothing holds on to it any more */
      if (w.apart > .10 && !w.foot){ const q = W.q, dx = X[i] - q.x, dz = Z[i] - q.z; if (dx * dx + dz * dz < 1.9){ const l = back(q, X[i], Y[i], Z[i]), ex = .92 + f - Math.abs(l[0]), ey = .44 + f - Math.abs(l[1] - .50), ez = .17 + f - Math.abs(l[2]); if (ex > 0 && ey > 0 && ez > 0){ const flat = q.r > .8; if (flat && l[2] < .02) l[2] -= .17 + f + l[2]; else if (flat) l[1] += l[1] > .25 ? Math.min(.012, .94 + f - l[1]) : -Math.min(.012, l[1] - .06 + f); else if (ez <= ey && ez <= ex && !flat) l[2] += (l[2] < 0 ? -1 : 1) * ez; else if (ey <= ex) l[1] += (l[1] < .5 ? -1 : 1) * ey; else l[0] += (l[0] < 0 ? -1 : 1) * ex; const p = out(q, l[0], l[1], l[2]), k = flat ? .5 : .35; if (Math.hypot(p[0] - X[i], p[1] - Y[i], p[2] - Z[i]) < .5){ let a = (p[0] - X[i]) * k, c = (p[1] - Y[i]) * k, d = (p[2] - Z[i]) * k; const far = Math.hypot(a, c, d), q1 = Math.min(1, .0016 / (far || 1)); a *= q1; c *= q1; d *= q1; X[i] += a; Y[i] += c; Z[i] += d; o.px[i] += a; o.py[i] += c; o.pz[i] += d; w.onBike = w.t; } } } } };
    W.hold = (o, h) => { W.i++; const q = W.q = between(w.was, W.now, W.i / W.n); if (!w.hold.length) return; let gone = null; for (const g of w.hold){ const p = out(q, g.p[0], g.p[1], g.p[2]), i = g.i, dx = p[0] - o.x[i], dy = p[1] - o.y[i], dz = p[2] - o.z[i], d = Math.hypot(dx, dy, dz); if (d > g.tear){ (gone = gone || []).push(i); continue; } o.x[i] += dx * g.pull; o.y[i] += dy * g.pull; o.z[i] += dz * g.pull; } if (gone) free(w, gone); };
    return W; }
  /* along a railing every post is a knock */
  function rail(w, i){ const m = w.man, u = Math.abs(m.u[i]), n = Math.floor(m.x[i] / 2); if (u > 4 && m.y[i] < .85 && w.post !== n){ w.post = n; m.px[i] = m.x[i] - (m.x[i] - m.px[i]) * .25; strike(w, i, u * .5, "rail"); if (typeof railSpark === "function") railSpark(-1); } }

  function bike(w, dt){
    const b = w.b, k = w.fall, d = w.dir, LIE = 1.36, was = b.v;
    if (Math.abs(S.speed - w.last) > .4){ const lost = w.last - S.speed; b.v = Math.max(0, S.speed); if (lost > 2) slam(w, clamp(lost / 14, .3, 1)); }      /* something stopped it on the way (99a) */
    if (k === "low" || k === "land"){ if (!b.down){ b.rv += (k === "land" ? 16 : 12) * d * dt; } }
    else if (k === "high"){ if (w.t < .30){ b.roll += (d * .52 - b.roll) * Math.min(1, dt * 9); w.yaw += (d * .55 - w.yaw) * Math.min(1, dt * 7); } else if (!w.snap){ w.snap = 1; b.rv = -d * 9.5; b.vy = 2.3 + Math.min(1.6, w.v0 * .035); w.throw = 1; b.v *= .9; S.shake = 1; play("tyre_chirp", { gain:1.2 }); } else w.yaw *= Math.exp(-dt * 2); }
    else if (k === "over"){ if (!b.down){ b.pv -= (Math.cos(b.pit) * 5.2 + (b.pv < .3 ? 7 : 1)) * dt; b.pit = clamp(b.pit + b.pv * dt, 0, 1.2); if (b.pit >= 1.2) b.pv = Math.min(b.pv, -.4); if (b.pv < .3) b.rv += 6.5 * d * dt; } }
    if (k !== "tip"){
      if (!b.down || b.y > 0){ b.roll += b.rv * dt; b.vy -= G * dt; b.y = Math.max(0, b.y + b.vy * dt); if (b.y <= 0) b.vy = 0; if (k === "high" ? w.snap && Math.abs(b.roll) >= LIE && Math.sign(b.roll) === -d && b.y <= .02 : Math.abs(b.roll) >= LIE){ b.roll = Math.sign(b.roll) * LIE; b.rv = 0; if (!b.down){ slam(w, clamp(.35 + w.v0 / 34, .4, 1)); b.yawv = d * (.5 + Math.min(1.9, w.v0 * .055)); } } if (k === "high" && Math.abs(b.roll) > LIE) b.roll = Math.sign(b.roll) * LIE; }
      /* it hit the same thing as the rider and stops there: it doesn't roll on over them */
      if (w.what && w.met && w.man && !w.hold.length && mid(w.man) - (S.distance - w.x0) < 2.4) b.v *= Math.exp(-dt * 14);
      if (b.down){ b.pit *= Math.exp(-dt * 7); { /* the bike comes to rest short of a rider who lies ahead of it, never on top of them */
          const o = w.hold.length ? null : w.man, ahead = o ? mid(o) - (S.distance - w.x0) : 0, u = o ? Math.abs(vx(o)) : 0; b.hold = o && w.land && ahead > .6 && k !== "low" && k !== "land" ? clamp(b.v * b.v / 2 / Math.max(.5, ahead + u * u / 2 / Math.max(4.5, w.slowMan) - 2) / b.slow, 1, 3.2) : 1; }
        b.v = Math.max(0, b.v - b.slow * b.hold * dt * (.9 + .2 * Math.sin(w.t * 9 + w.seed))); w.yaw += b.yawv * dt * clamp(b.v / 6, 0, 1); b.yawv *= Math.exp(-dt * .35); if (b.v > 5 && Math.random() < dt * b.v * .10 && w.bits.length < 20) shed(w, 1); }
      else b.v = Math.max(0, b.v - (k === "over" ? 4 : 2.5) * dt); }
    else b.v = Math.max(0, b.v - (b.down ? 3 : .6) * dt);
    S.speed = b.v; S.distance += b.v * dt; S.lat += w.side * clamp(b.v / Math.max(6, w.v0), 0, 1) * dt * .22; w.last = S.speed; w.ang = b.roll; w.hop = b.y; return was; }


  const vx = m => mid(m, "u");
  /* a slide that ends against something: it comes into sight ahead of the rider, where the judge of 39a has them hit it */
  function ending(w){
    const e = w.end, m = w.man, u = Math.abs(vx(m)); if (!e || w.stop || w.ended || !w.land || w.phase !== "fall") return; const A = Math.max(3, w.rate || w.slowMan), z = mid(m, "z"), E = edges(), side = E.far > -90 ? E.far : -(E.e + .7), D = e.what === "traffic" ? 16.5 : Math.max(16.5, Math.abs((e.what === "kerb" ? E.e * Math.sign(z || 1) : side) - z) / .34); if (u * u > e.v * e.v + 2 * A * D || u < Math.min(4, e.v * .4)) return; const run = Math.max(D * .9, (u * u - e.v * e.v) / 2 / A), x = mid(m) + run; w.ended = 1;
    const aim = to => { w.mark = { x, z:to, v:e.v, k:e.what }; };
    if (e.what === "traffic"){ if (car(w.x0 + x + 2.35, z / U, "", w.seed)) return aim(z); } if (e.what === "kerb" || !window.STUFF) return aim(Math.sign(z || 1) * (E.e + .3));
    const far = E.far > -90 ? E.far + .5 : -(E.e + .7); const o = fix("post", w.x0 + x, far / U); if (!o) return aim(-(E.e + .3)); w.stop = { x0:x - .07, x1:x + .07, z0:far - .30, z1:far + .30, h:1.1, u:0, k:"post", o }; aim(far + .06); }
  /* a car that broke down in the road, for a slide that ends against one and for the test crashes */
  function car(at, lat, style, seed){ if (typeof addThing !== "function") return null; addThing({ kind:"broken", dist:at, lat, len:style === "truck" ? 7 : 4.7, w:.44, style:style || "sedan", color:["#b9bec6","#33506e","#7a2f2c","#d8d5cc"][Math.floor(hash(seed + 2) * 4)], hit:true }); return S.things[S.things.length - 1]; }
  const fix = (k, at, lat) => { const o = window.STUFF && STUFF.throwIt(k, at, lat, 0, 0, 0); if (o) Object.assign(o, { y:0, v:0, lv:0, vy:0, vr:0, rot:0, rest:true }); return o; };
  /* for a test crash: puts what is to be hit right in front, so that what is told is also seen */
  function put(what, seed){ const at = S.distance + carLen() / 2, lat = S.lat || 0; if (what === "car") car(at + 2.45, lat, "", seed); else if (what === "truck") car(at + 3.6, lat, "truck", seed); else if (what === "post") return fix("post", at + .1, lat) && { x0:.0 + at + .02, x1:at + .16, z0:lat * U - .07, z1:lat * U + .07, h:1.1, u:0, k:"post" }; else if (what === "wall"){ fix("water", at + .7, lat); return { x0:at + .06, x1:at + 1.3, z0:lat * U - .45, z1:lat * U + .45, h:.85, u:0, k:"wall" }; } else if (what === "rail"){ const R = roadSides(S.distance); if (R.farWall) S.lat = -R.far; else if (R.nearWall) S.lat = R.near; } return null; }

  /* the body until it lies still */
  function tumble(w, dt){
    const m = w.man, k = w.fall, now = where(w), W = world(w), n = steps(w, dt), lean = Math.abs(w.b.roll), high = k === "high";
    /* what lets go, and when. Feet first, the hands last */
    if (k === "low" || k === "land"){ if (lean > .75) free(w, [B.AL]); if (lean > .95) free(w, [B.PL, B.PR]); if (lean > 1.15) free(w, [B.WL, B.WR]); if (w.b.down && (w.legT = (w.legT || 0) + dt) > .22 + .25 * hash(w.seed + 8)) free(w, [B.AR]); }
    else if (high && w.snap) free(w, [B.AL, B.AR, B.PL, B.PR]); else if (k === "over"){ if (w.t > .03) free(w, [B.AL, B.AR]); if (w.t > (w.what ? .02 : .09)) free(w, [B.PL, B.PR]); }
    if (high && w.throw === 1){ w.throw = 2; const a = hash(w.seed + 1), b = hash(w.seed + 2), c = hash(w.seed + 3); B.fling(m, w.v0 * 1.02, 3.0 + Math.min(1.9, w.v0 * .05) + a * .5, 1.5 + b * 1.1, 2.6 + b * 2.6, (c - .5) * 3, -(2.4 + a * 2 + Math.min(1.4, w.v0 * .03))); }
    if (k === "over" && !w.throw && w.t > (w.what ? .03 : .10)){ w.throw = 1; const a = hash(w.seed + 1), b = hash(w.seed + 2), c = hash(w.seed + 3); B.fling(m, w.what ? clamp(Math.max(w.b.v + 2.6, w.v0 * .8), 2.6, w.what === "rail" ? 8 : 12) : w.v0 * 1.0, 1.9 + Math.min(1.6, w.v0 * .035) + a * .5, w.what === "rail" ? Math.sign(S.lat || -1) * 2.4 : w.what ? .25 + b * .9 : (b - .4) * 1.4, (b - .5) * 3, (c - .5) * 2.4, -(2.6 + a * 1.6 + Math.min(2, w.v0 * .045))); }
    if (w.t > (high ? .30 : w.what ? -.16 : .05) + .26 && k !== "low" && k !== "land") free(w, [B.WL, B.WR]); if (!w.hold.length) w.apart = (w.apart || 0) + dt; else w.apart = 0;
    const sp = Math.hypot(vx(m), mid(m, "w")), since = w.land ? w.t - w.land : 0, awake = !w.out || !w.land;
    /* muscles: they hold on, then they reach for the ground, pull in at the first knock, and tire out. Who is knocked out does nothing at all */
    if (w.hold.length > 2){ m.tone = high && w.t < .3 ? .9 : .6; } else if (!w.land){ m.aim = AIM("fly"); m.tone = Math.min(.62, .10 + (w.apart || 0) * 2.2); } else if (!awake) m.tone = 0; else if (since < .40){ m.aim = AIM("guard"); m.tone = .38; } else { m.aim = AIM(sp > 6 ? (B.ribs(m).e[1] > 0 ? "skid" : "drag") : "guard"); m.tone = sp > 6 ? .07 : .02; }
    m.loss = w.hold.length > 2 ? 3 : awake ? 1.5 : .9; m.settle = sp < 1.5 ? 3.5 : 1.2; m.spin = since > .7 ? clamp((since - .7) * .9, 0, sp < 1.5 ? 3 : .5) : 0;
    const bx = now.x, ahead = mid(m) - bx, grip = k === "over" || high ? clamp(sp * sp / 2 / Math.max(.6, w.b.v * w.b.v / 2 / w.b.slow + w.goal - ahead), 4.5, 60) : w.slowMan * clamp(1 + (ahead - Math.max(0, w.goal) + .8) * .55, .8, 5), all = ahead < Math.min(0, w.goal) - .3 ? w.slowMan * .35 : grip; w.rate = all; W.drag = Math.max(0, all - .62 * G * W.rub * .9);
    if (w.stop || w.met && w.t - (w.metT || (w.metT = w.t)) < 9) W.drag = Math.min(W.drag, 9);
    /* on the way to what ends the slide: it gets there, and about as fast as the injuries say */
    if (w.mark){ const g = w.mark, d = g.x - mid(m) - .5, u = vx(m); if (d < .05 || w.met || u < 1.5) w.mark = null; else { W.drag = clamp((u * u - g.v * g.v) / 2 / d - .62 * G * W.rub * .9, 0, 30); const dw = (clamp(u * clamp((g.z - mid(m, "z")) / d, -.7, .7), -11, 11) - mid(m, "w")) * Math.min(1, dt * 9); for (let i = 0; i < COUNT; i++) m.w[i] += dw; } }
    /* bins, cones and barrels in the way: knocked over, and each takes some of the speed */
    if (w.apart > .1 && sp > 2.5 && window.STUFF && STUFF.body && B.floor(m) < .5){ const q = STUFF.body(mid(m) + w.x0, mid(m, "z") / U, .5, .09, vx(m), mid(m, "w") / U, ALL); if (q.m){ const f = ALL / (ALL + q.m * .7); for (let i = 0; i < COUNT; i++) m.u[i] *= f; strike(w, hash(w.t) < .5 ? B.CH : B.KR, sp * (1 - f), "thing"); } w.solid = q.solid; }
    if (sp < 3 && w.land) for (const [i, j] of [[B.AL, 1], [B.AR, 2], [B.WL, 3], [B.WR, 4], [B.KL, 5], [B.KR, 6]]) if (m.y[i] > .22){ const a = hash(w.seed + j) * 6.28; m.v[i] -= 7 * dt; m.u[i] += Math.cos(a) * 9 * dt; m.w[i] += Math.sin(a) * 9 * dt; w.up = w.t; }
    W.now = now; W.n = Math.max(1, n); let hard = 0, part = 0; for (let i = 0; i < n; i++){ B.tick(m, STEP, W); for (const q of m.hits){ strike(w, q[0], q[1], q[2]); const e = q[1] * KG[q[0]] / 9; if (e > hard){ hard = e; part = q[0]; } } }
    /* over a car, not into the sky */
    { const up = mid(m, "v"), most = w.land && w.t - (w.onBike || -9) < .25 ? .9 : w.met ? clamp(w.v0 * .12, 1.8, 2.9) : 99; if (up > most) for (let i = 0; i < COUNT; i++) m.v[i] -= up - most; }
    if (n) w.was = now; if (m.down > .02 && !w.land && !w.hold.some(h => h.i === B.PL)) w.land = w.t;
    if (hard > 1.5 && w.t - (w.knock || -9) > .13){ w.knock = w.t; thump(hard * .075); if (part === B.HD) play("knock", { gain:.7 }); S.shake = Math.max(S.shake, clamp(hard * .06, .1, .7)); if (!S.uiPaused && window.FALLFX) FALLFX.dust(w, m.x[part], Math.min(1, hard / 6)); }
    ending(w); }

  /* ---- on their feet again, from exactly the way they lie. A list of poses, then the walk, then the lift ---- */
  const head2 = m => { const c = B.ribs(m), a = Math.hypot(c.u[0], c.u[2]) > .3 ? c.u : c.e.map(v => -v); return Math.atan2(-a[2], a[0]); }, near = (a, b) => a + wrap(b - a);
  /* sets the body in a pose, with one point of it staying where it is on the road */
  function pose(w, s, fix){ const m = w.man, X = fix === undefined ? 0 : m.x[fix], Z = fix === undefined ? 0 : m.z[fix]; B.put(m, s); const dx = fix === undefined ? 0 : X - m.x[fix], dz = fix === undefined ? 0 : Z - m.z[fix]; for (let i = 0; i < COUNT; i++){ m.x[i] += dx; m.z[i] += dz; } B.rest(m, 0); w.pose = B.take(m); }
  function plan(w){
    const m = w.man, r = w.r, sev = r ? r.sev : 0, arm = r && r.inj.some(i => /^(arm|hand|chest)/.test(i.a) && i.lv >= 2), leg = r && r.inj.some(i => /^(leg|foot|hips)/.test(i.a) && i.lv >= 2), up = B.ribs(m).e[1], slow = sev >= 2 ? 1.25 : sev === 1 ? 1.05 : .85;
    w.sev = sev; w.stay = !!r && r.care; w.p0 = B.take(m); w.arm = arm; w.leg = leg; let h = head2(m), L; const last = arm ? "hurt" : "stand";
    /* on the back and not badly hurt they sit up; else they roll over and push themselves up */
    if (up > .35 && sev < 2 && hash(w.seed + 21) < .6){ const f = near(h, h + Math.PI); L = [["sit", .55, f, B.PL], ["squat", .42, f, B.AR], ["half", .30, f, B.AR], [last, .32, f, B.AR]]; }
    else { L = [["push", .46, h, B.WR], ["four", .40, h, B.WR], ...(sev >= 2 ? [["four", .45, h, B.WR]] : []), ["knee", .42, h, B.AR], ["half", .34, h, B.AR], [last, .32, h, B.AR]]; if (up > -.35){ const s = B.ribs(m).r[1] > 0 ? 1 : -1; L.unshift(["side", up > .35 ? .50 : .30, h, B.CH, s * 1.35]); } }
    w.keys = L; w.phase = w.stay ? "lie" : "rise"; w.pt = 0; w.kn = 0; w.rest = .18 + (sev >= 2 ? .5 : sev ? .25 : .1) + hash(w.seed + 4) * .3; w.slowUp = slow; w.head = h; }
  /* the body follows the pose with its own weight: the road is in the way of a hand or a foot, so they drag along it and nothing hangs in the air. low: lying, the trunk rests on the road and not the lowest hand */
  const LAID = [B.PL, B.PR, B.PF, B.WA, B.CH, B.SL, B.SR, B.ST], ALLP = Array.from({ length:COUNT }, (_, i) => i);
  function drive(w, s, fix, low, dt){
    const m = w.man, g = w.ghost || (w.ghost = B.make()), W = world(w), n = steps(w, dt); B.put(g, s); const dx = w.pin[0] - g.x[fix], dz = w.pin[1] - g.z[fix]; let y = 9; for (const i of low ? LAID : ALLP) y = Math.min(y, g.y[i] - B.FAT[i] * (low ? 1 : .9)); for (let i = 0; i < COUNT; i++){ g.x[i] += dx; g.z[i] += dz; g.y[i] -= y; }
    m.tone = 0; m.settle = 2; m.spin = 0; m.loss = 1; W.n = 1; W.hold = null; W.block = null; W.drag = 0; for (let q = 0; q < n; q++){ for (let i = 0; i < COUNT; i++){ const a = w.phase === "rise" && w.kn === 0 ? .30 * clamp(.12 + w.pt * 3, 0, 1) : .30; m.u[i] += (clamp((g.x[i] - m.x[i]) * 16, -5, 5) - m.u[i]) * a; m.v[i] += (clamp((g.y[i] - m.y[i]) * 16, -5, 5) - m.v[i]) * a + G * STEP; m.w[i] += (clamp((g.z[i] - m.z[i]) * 16, -5, 5) - m.w[i]) * a; } B.tick(m, STEP, W); } }
  function rise(w, dt){
    if (w.rest > 0){ w.rest -= dt; breathe(w, dt); return; } const k = w.keys[w.kn]; if (!w.to){ w.p0 = B.take(w.man); w.pin = [w.man.x[k[3]], w.man.z[k[3]]]; w.to = POSE(k[0], { yaw:k[2], roll:k[4] || 0 }); } w.pt += dt; const u = clamp(w.pt / (k[1] * w.slowUp), 0, 1); drive(w, B.mix(w.p0, w.to, ez(u)), k[3], /^(side|push|sit)$/.test(k[0]), dt);
    if (u >= 1){ w.to = null; w.pt = 0; w.head = k[2]; if (++w.kn >= w.keys.length){ w.phase = "walk"; w.gait = 0; w.pw = null; } } }
  /* lying still is not a picture: the chest moves while they live */
  function breathe(w, dt){ if (w.r && w.r.died) return; w.air = (w.air || 0) + dt; const m = w.man, d = Math.sin(w.air * 3.4) * .034 * dt; m.y[B.ST] += d; m.y[B.CH] += d * .4; }
  const spot = w => [S.distance - w.x0 - .20, (S.lat || 0) * U + .62], FACE = .62;      /* beside the bike, on your side of it, turned a little away from you */
  function gait(w, v, s, c, yaw){ const run = v > 2.4 ? 1.35 : v < 1 ? .62 : 1, up = w.arm ? P.hurt : P.stand, lame = w.leg ? .45 : 1, p = up[0].slice(), x = Object.assign({}, up[1], { yaw, tw:-.10 * s * run, sb:.06 + (run > 1.2 ? .08 : 0) }); p[0] = (w.arm ? .16 : .07) + (run > 1.2 ? .14 : 0) + (w.leg ? .06 * s : 0); p[2] = .42 * run * s * lame + .06; p[3] = Math.max(.06, .75 * run * Math.max(0, c) * lame + .08); p[4] = -.42 * run * s + .06; p[5] = Math.max(.06, .75 * run * Math.max(0, -c) + .08); if (!w.arm){ p[6] = -.40 * run * s; p[7] = .25 + (run > 1.2 ? .95 : 0); p[8] = .40 * run * s; p[9] = .25 + (run > 1.2 ? .95 : 0); } return B.pose(p, x); }
  function walk(w, dt){
    const m = w.man, t = spot(w), hx = (m.x[B.PL] + m.x[B.PR]) / 2, hz = (m.z[B.PL] + m.z[B.PR]) / 2; let dx = t[0] - hx, dz = t[1] - hz; const d = Math.hypot(dx, dz), far = w.far || (w.far = d), v = Math.min(w.leg ? 2.6 : 3.4, Math.max(w.leg ? 1.2 : w.sev >= 2 ? 1.8 : d > 2 ? (w.sev ? 2.7 : 3.4) : 1.7, far / 5));      /* hurt is slow, but nobody waits a quarter of a minute */
    if (!w.pw){ w.pw = 1; w.p0 = B.take(m); w.wt = 0; }
    if (d < v * dt + .03){ w.phase = "lift"; w.pt = 0; w.p0 = B.take(m); w.lift0 = w.b.roll; w.yawL = wrap(w.yaw); return; }
    /* round the bike, not through it */
    const q = (S.lat || 0) * U; if (hz < q + .45 && Math.abs(hx - t[0]) < 1.7 && t[1] - hz > .15){ const s = hx < t[0] - .1 ? -1 : 1; if (Math.abs(hx - (S.distance - w.x0)) < 1.25){ dx = s; dz = .15; } }
    const l = Math.hypot(dx, dz) || 1, want = Math.atan2(-dz, dx); w.head = near(w.head, w.head + clamp(wrap(want - w.head), -7 * dt, 7 * dt)); const go = Math.max(.25, Math.cos(wrap(want - w.head))); w.gait += dt * v * go / (v > 2.4 ? 1.7 : 1.32) * 6.28319; w.wt += dt;
    const s = gait(w, v, Math.sin(w.gait), Math.cos(w.gait), w.head), a = w.wt < .3 ? B.mix(w.p0, s, ez(w.wt / .3)) : s; B.put(m, a); const mx = (m.x[B.PL] + m.x[B.PR]) / 2, mz = (m.z[B.PL] + m.z[B.PR]) / 2; for (let i = 0; i < COUNT; i++){ m.x[i] += hx + dx / l * v * go * dt - mx; m.z[i] += hz + dz / l * v * go * dt - mz; } B.rest(m, 0); }
  function lift(w, dt){
    const T = w.sev >= 2 ? 1.35 : 1.0, b = w.b, bx = S.distance - w.x0, z = (S.lat || 0) * U; w.pt += dt; const u = w.pt / T, R = riding(w.style), t = spot(w);
    if (u < .26) pose(w, B.mix(w.p0, POSE("bend0", { yaw:near(w.head, FACE) }), ez(u / .26)), B.AR); else if (u < 1){ if (!w.b0) w.b0 = B.take(w.man); const q = ez((u - .26) / .74); b.roll = w.lift0 * (1 - q); w.yaw = w.yawL * (1 - q); pose(w, B.mix(w.b0, POSE("bend1", { yaw:FACE }), q), B.AR); }
    else { if (!w.b1) w.b1 = B.take(w.man); const q = ez((w.pt - T) / .55), g = B.pose(R.p, Object.assign({ at:[bx + R.x, R.y, z] }, R.o)), s = B.mix(w.b1, g, q); b.roll = 0; w.yaw = 0; s.m[1] += Math.sin(q * 3.1416) * .13; const lead = Math.sin(q * 3.1416); s.d[0] = B.unit([s.d[0][0] - lead * .5, s.d[0][1] + lead * .55, s.d[0][2] - lead * .5]); B.put(w.man, s); if (q >= 1) return true; }
    return false; }
  /* at walking pace: the foot misses, the bike is too heavy, it goes down slowly and they step off behind it */
  function tip(w, dt){
    const b = w.b, R = riding(w.style), bx = S.distance - w.x0, z = (S.lat || 0) * U, T = 1.05; w.pt += dt; const u = clamp(w.pt / T, 0, 1); if (!w.b0) w.b0 = B.take(w.man);
    if (!b.down){ b.rv += (.9 + Math.abs(b.roll) * 7) * w.dir * dt; b.roll += b.rv * dt; if (Math.abs(b.roll) >= 1.36){ b.roll = w.dir * 1.36; slam(w, .42); w.hitT = w.pt; } }
    const off = ez((w.pt - .10) / .75), to = POSE("bend0", { yaw:-.5 }); if (!w.tipAt) w.tipAt = [bx - .25, z - .62]; const s = B.mix(w.b0, to, off), m = w.man; B.put(m, s); if (off > 0){ const mx = (m.x[B.PL] + m.x[B.PR]) / 2, mz = (m.z[B.PL] + m.z[B.PR]) / 2, gx = bx + R.x + (w.tipAt[0] - bx - R.x) * off, gz = z + (w.tipAt[1] - z) * off, dy = -B.floor(m) * off; for (let i = 0; i < COUNT; i++){ m.x[i] += gx - mx; m.z[i] += gz - mz; m.y[i] += dy; } if (B.floor(m) < 0) B.rest(m, 0); } else for (let i = 0; i < COUNT; i++) m.x[i] += bx;
    if (b.down && w.pt - w.hitT > (w.r && w.r.sev ? .55 : .3) && off >= 1){ w.sev = w.r ? w.r.sev : 0; w.arm = w.r && w.r.inj.some(i => /^(arm|hand)/.test(i.a) && i.lv >= 2); w.leg = w.r && w.r.inj.some(i => /^(leg|foot)/.test(i.a) && i.lv >= 2); w.stay = !!(w.r && w.r.care); w.phase = w.stay ? "lie" : "lift"; w.lift0 = b.roll; w.yawL = w.yaw; w.b0 = null; w.head = -.5; w.behind = 1; w.p0 = B.take(m); w.pt = 0; } }

  /* somebody on foot who was hit by a car (99x): the same body on the same road, without a bike */
  function loose3(w, dt){ const m = w.man, W = world(w), n = steps(w, dt), since = w.land ? w.t - w.land : 0; if (!w.land && w.t < .25) m.tone = .25; else if (w.out) m.tone = 0; else { m.aim = AIM(since < .5 ? "guard" : "guard"); m.tone = since < .5 ? .30 : .03; } m.loss = 1.4; m.settle = stir(m) < 1.5 ? 3.5 : 1.2; m.spin = since > .7 ? clamp((since - .7) * .9, 0, 3) : 0; W.drag = 0; W.hold = null; W.n = Math.max(1, n); let hard = 0, part = 0;
    for (let i = 0; i < n; i++){ B.tick(m, STEP, W); for (const q of m.hits){ strike(w, q[0], q[1], q[2]); const e = q[1] * KG[q[0]] / 9; if (e > hard){ hard = e; part = q[0]; } } } if (n && m.down > .02 && !w.land) w.land = w.t;
    if (hard > 1.5 && w.t - (w.knock || -9) > .13){ w.knock = w.t; thump(hard * .075); if (part === B.HD) play("knock", { gain:.7 }); S.shake = Math.max(S.shake, clamp(hard * .06, .1, .7)); } }

  function core(dt, w){
    S.time += dt; w.t += dt; const E = eng(), u = clamp(1 - w.b.v / Math.max(1, w.v0), 0, 1);
    S.throttle = 0; S.brake = 0; S.steer *= Math.exp(-dt * 6); S.slip = w.phase === "fall" ? .7 * (1 - u) : 0; S.spinW = 0; S.pushUse = 0; S.fuelCut = false; S.latVel = 0; S.yawVel = 0; S.slideA = 0; S._attitude = 0; S.lockF = S.lockR = 0; S.load *= Math.exp(-dt * 4); if (S.engineOn) S.rpm += (E.idle - S.rpm) * (1 - Math.exp(-dt / .4));
    if (w.t > .25 && S.engineOn && !E.electric){ S.engineOn = false; S.stalled = true; refreshStartUI(); }      /* it cuts out when it lies down */
    bike(w, dt); bits(w, dt); let done = false;
    if (w.phase === "fall"){ tumble(w, dt); w.calm = w.t > .8 && w.b.v < 1 && !w.hold.length && stir(w.man) < .45 && w.man.down > .15 && w.t - (w.up || 0) > .12 ? (w.calm || 0) + dt : 0; if (w.calm > .22 || w.t > 6.5){ if (w.r && typeof HARM === "object" && HARM.place) HARM.place(w.r, w.hurtBy); plan(w); } }
    else if (w.phase === "tip") tip(w, dt); else if (w.phase === "rise") rise(w, dt); else if (w.phase === "walk") walk(w, dt); else if (w.phase === "lift") done = lift(w, dt);
    else if (w.phase === "lie"){ w.pt += dt; const m = w.man; if (w.pt < .6 && w.fall !== "tip"){ const W = world(w); W.now = where(w); W.n = 1; m.tone = 0; m.settle = 6; m.spin = 3; for (let n = steps(w, dt); n > 0; n--) B.tick(m, STEP, W); } else breathe(w, dt); if (!w.told && w.pt > .7){ w.told = 1; if (window.HOSPITAL) HOSPITAL.scene(w); else w.free = 1; } if (w.free) done = true; }
    if (w.skip && /rise|walk|lift/.test(w.phase) && w.pt + w.kn > .1) done = true;
    if (done){ w.done = 1; if (w.stop) w.stop = null; } }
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

  return { up:plan, rise, breathe, loose3, B, H:B.PL, COUNT, U, P, POSE, riding, kind, what, start, put, core, watch, landed, floor:B.floor, mid, stir, loose, slick, snow, out, where, rho, sport };
})();
