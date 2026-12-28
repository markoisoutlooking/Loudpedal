/* ---- whoever sits in the car, in a crash ------------------------------
   The same loose body as in a fall from a bike (39a1), in a seat. It is worked out
   in the car: the car stops, and what sits in it goes on until something holds it.
     belt     holds the hips, and lets the chest come forward a hand's width or two
     airbag   from 1994, in a front hit: blown up in no time, soft, empty a second later
     no belt  (before 1964) the wheel, the windshield, the roof or the other door hold them
     harness  hardly any way at all
   In a roll the head and arms fly out toward the roof and the window. SEATED gives 61t
   where the trunk, the head and the hands are. Nobody hurt: they sit up by themselves again.
     SEATED.hit({ kind, dv, side })   the car just lost dv (m/s): "front" "rear" "side" "roll"
     SEATED.now()                     null when they just drive, else the pose for the picture
   x forward, y up, z toward our side, in metres from the hips. */
const SEATED = (() => {
  const B = BODY, { PL, PR, PF, CH, ST, SL, SR, NK, HD, FC, EL, ER, WL, WR, GL, GR, KL, KR, AL, AR, COUNT } = B, G = 9.81, STEP = 1 / 240, WHEEL = [.345, .37], RIM = .175;
  /* sitting: leant back a little, hands on the wheel */
  const SIT = [[-.18, .16, 1.62, 1.05, 1.62, 1.05, .98, .72, .98, .72], { lo:.12, ll:.12, ao:.06, al:.06 }];
  const clamp1 = (v, a, b) => Math.max(a, Math.min(b, v)), mid2 = (o, a, b, k) => (o[k][a] + o[k][b]) / 2;
  let m = null, st = null;
  function fresh(){ m = m || B.make(); const s = B.pose(SIT[0], Object.assign({ at:[0, 0, 0] }, SIT[1])); B.put(m, s); m.u.fill(0); m.v.fill(0); m.w.fill(0); m.sat = B.take(m); m.aimSit = B.aim(SIT[0], SIT[1], "seat"); st.rest = { ch:[m.x[CH], m.y[CH], m.z[CH]], hd:[m.x[HD], m.y[HD], m.z[HD]], gl:[m.x[GL], m.y[GL], m.z[GL]], gr:[m.x[GR], m.y[GR], m.z[GR]] }; st.r0 = read(m); }
  const read = o => { const hx = mid2(o, PL, PR, "x"), hy = mid2(o, PL, PR, "y"); return { lean:Math.atan2(o.x[NK] - hx, Math.max(-.1, o.y[NK] - hy)), nod:Math.atan2(o.x[HD] - o.x[NK], Math.max(.02, o.y[HD] - o.y[NK])), x:hx, y:hy, zc:mid2(o, SL, SR, "z"), zh:o.z[HD] }; };
  /* gear: what the car has, as the injuries see it (39a) */
  function hit(o){
    if (onBike() || !o) return; const dv = Math.abs(o.dv || 0), roll = o.kind === "roll"; if (!roll && dv < 1.2) return; const g = HARM.gear();
    if (!st){ st = { t:0, acc:0, ax:0, az:0, left:0, last:S.time, grip:1, bag:-1, out:0, calm:0, slip:0, ang:0, om:0, g }; fresh(); } st.g = g; st.calm = 0; st.back = 0; st.quiet = 0;
    const T = roll ? .1 : .085, a = dv / T; st.left = T; st.ax = o.kind === "front" ? a : o.kind === "rear" ? -a : o.kind === "side" ? a * .15 : 0; st.az = o.kind === "side" ? a * (o.side < 0 ? -1 : 1) * .9 : 0; if (o.kind === "front" && dv > 6.5 && g.airbag && st.bag < 0) st.bag = 0;
    if (dv > 7 || roll) st.grip = dv > 11 || roll ? 0 : .5; harm(S.hurtNow); }
  /* knocked out or worse: nothing holds the head up any more */
  function harm(r){ if (st && r && (r.awake === false || r.died)) st.out = 1; }
  const W = { rub:.8, drag:0, ground:() => -9, hold:null, block:null };
  /* what is in the car: seat, headrest, wheel, dashboard, windshield, roof, doors */
  function solid(o, i){
    const X = o.x, Y = o.y, Z = o.z, f = B.FAT[i], push = (k, d, soft) => { o[k][i] += d; const P = o["p" + k]; P[i] += d * (soft || 1); };
    const back = -.135 - .20 * Math.max(0, Y[i]) + f; if (Y[i] > -.1 && X[i] < back && !(st.bare && Y[i] > .62)) push("x", back - X[i], .9);
    if (X[i] < .46 && Y[i] < -.125 + f && Y[i] > -.4) push("y", (-.125 + f - Y[i]) * .8, .9); if (Y[i] < -.42 + f) push("y", -.42 + f - Y[i]);
    /* the knees are under the dashboard: nobody goes over the wheel, only against it and the windshield */
    if ((i === PL || i === PR || i === PF) && Y[i] > .24 && !(S.wreck && S.wreck.kind === "roll")) push("y", (.24 - Y[i]) * .5, .9);
    const roof = .86 - f - Math.max(0, X[i] - .25) * .75; if (Y[i] > roof && Y[i] > .3) push("y", roof - Y[i], .75);
    if (Z[i] > .30 - f * .6) push("z", .30 - f * .6 - Z[i], .7); if (Z[i] < -.95 + f) push("z", -.95 + f - Z[i], .7);
    /* the wheel stands in front of the chest, the dashboard over the knees. Hands and forearms go past them */
    if (i !== GL && i !== GR && i !== WL && i !== WR && i !== EL && i !== ER){ if (Y[i] > .16 && Y[i] < .56 && Math.abs(Z[i]) < .26 && X[i] > WHEEL[0] - f && X[i] < WHEEL[0] + .3) push("x", WHEEL[0] - f - X[i], .8); if (X[i] > .60 - f && Y[i] < .45 && Y[i] > .05) push("x", .60 - f - X[i], .8); }
    const glass = .98 - Y[i] * .62 - f * .8; if (Y[i] > .42 && X[i] > glass) push("x", glass - X[i], .75);
    /* the airbag: a cushion on the wheel */
    if (st.bag >= 0){ const R = bagR(); if (R > .04){ const cx = WHEEL[0] - R * .20, cy = WHEEL[1] + .13, dx = X[i] - cx, dy = Y[i] - cy, dz = Z[i], d = Math.sqrt(dx * dx * 2.4 + dy * dy + dz * dz) || 1e-4; if (d < R + f && (i === HD || i === FC || i === ST || i === CH || i === NK)){ const e = Math.max(0, R + f * .8 - d) * .05; push("x", -e, .85); push("y", dy / d * e * .3, .7); } else if (d < R + f && (i === GL || i === GR || i === WL || i === WR)){ const e = (R + f - d) * .25; push("z", (Math.abs(dz) > .01 ? Math.sign(dz) : i === GL || i === WL ? -1 : 1) * e, .4); push("y", e * .4, .4); } } } }
  const bagR = () => { const t = st.bag; return t < 0 ? 0 : t < .015 ? 0 : t < .045 ? .31 * (t - .015) / .03 : t < .16 ? .31 : .31 * Math.max(0, 1 - (t - .16) / .9) + (t > .16 ? .0 : 0); };
  function hold(o, h){
    const g = st.g, r = st.rest, tie = (i, p, k, vel) => { const dx = p[0] - o.x[i], dy = p[1] - o.y[i], dz = p[2] - o.z[i]; o.x[i] += dx * k; o.y[i] += dy * k; o.z[i] += dz * k; if (vel){ o.px[i] += dx * k * vel; o.py[i] += dy * k * vel; o.pz[i] += dz * k * vel; } };
    /* the belt: over the hips and across the chest. It gives a little under a hard pull, as real ones do */
    if (g.belt || g.harness){ const q = m.hips || (m.hips = [PL, PR, PF].map(i => [i, [o.x[i], o.y[i], o.z[i]]])); for (const [i, p] of q){ const d = Math.hypot(o.x[i] - p[0], o.y[i] - p[1], o.z[i] - p[2]); if (d > .02) tie(i, p, Math.min(.6, (d - .02) / d), .9); }
      const pull = Math.hypot(st.ax, st.az) / G, lim = g.harness ? .05 : .07 + (st.slip = Math.max(st.slip * .999, Math.min(.17, pull * .0042))), side = g.harness ? .06 : .14; for (const [i, k] of [[CH, 1], [ST, 1]]){ const dx = o.x[i] - (i === CH ? r.ch[0] : r.ch[0] + .13), dz = o.z[i] - r.ch[2], dy = o.y[i] - r.ch[1]; if (dx > lim){ const e = (dx - lim) * .5; o.x[i] -= e; o.px[i] -= e * .75; } if (Math.abs(dz) > side){ const e = (Math.abs(dz) - side) * .4 * Math.sign(dz); o.z[i] -= e; o.pz[i] -= e * .8; } if (dy > .07 + (g.harness ? 0 : .05)){ const e = (dy - .1) * .4; o.y[i] -= e; o.py[i] -= e * .8; } } }
    /* awake they hold themselves up against the seat, loosely */
    if (!st.out && st.left <= 0){ const k = st.up = Math.min(1, (st.up || 0) + h * (S.wreck ? .8 : 2.2)); for (const [i, p, q] of [[CH, r.ch, .010], [HD, r.hd, .006]]) tie(i, p, q * k, .6); } else st.up = 0;
    /* the hands keep hold of the wheel until they are torn off */
    if (st.grip > 0) for (const [i, p] of [[GL, r.gl], [GR, r.gr]]){ const d = Math.hypot(o.x[i] - p[0], o.y[i] - p[1], o.z[i] - p[2]); if (d > .24) st.grip = 0; else tie(i, p, .30 * st.grip); } }
  function step(h){
    st.t += h; if (st.bag >= 0) st.bag += h; if (st.left > 0){ st.left -= h; if (st.left <= 0) st.ax = st.az = 0; }
    /* what they feel: the car slowing, gravity as the car turns over, and the swing outward in a roll */
    const w = S.wreck, roll = w && w.kind === "roll"; let gx = st.ax + (st.left > 0 ? 0 : clamp1(-(S._accelSm || 0), -6, 6)), gy = -G, gz = st.az; if (roll){ const a = w.ang || 0, om = clamp1((a - st.ang) / Math.max(h, st.dt), -9, 9); st.om += (om - st.om) * .1; gy = -G * Math.cos(a); gz = G * Math.sin(a) * -1; const beat = w.beat !== st.beat; if (beat){ st.beat = w.beat; st.kick = .05; st.kq = w.beat % 4; } if (st.kick > 0){ st.kick -= h; const f = clamp1(w.v0 * .9, 8, 34) * 3; if (st.kq === 2) gy += f; else if (st.kq === 0) gy -= f; else gz += (st.kq === 1 ? 1 : -1) * f * w.dir; } } else st.om *= .98;
    const o2 = st.om * st.om; for (let i = 0; i < COUNT; i++){ m.u[i] += gx * h; m.v[i] += (gy + G + (roll ? o2 * (m.y[i] + .1) : 0)) * h; m.w[i] += (gz + (roll ? o2 * m.z[i] : 0)) * h; }
    const awake = !st.out; m.aim = m.aimSit; m.tone = awake ? st.t < .5 || roll ? .16 : .5 : 0; m.loss = 2.2; m.settle = 0; W.hold = hold; W.block = solid; B.tick(m, STEP, W); }
  /* once a picture. They come to themselves when it is quiet, unless they are badly hurt */
  function tick(){
    const t = S.time || 0, dt = Math.max(0, Math.min(.05, t - st.last)); st.last = t; if (S.uiPaused || !dt) return; st.dt = dt; const w = S.wreck, roll = w && w.kind === "roll"; st.acc += dt; let n = 0; while (st.acc >= STEP && n++ < 14){ st.acc -= STEP; step(STEP); } if (st.acc > STEP) st.acc = 0; if (roll) st.ang = w.ang || 0;
    const quiet = !(w && w.kind) && st.left <= 0 && B.stir(m) < 2.5 && st.quiet > .9; st.quiet = w && w.kind || st.left > 0 ? 0 : (st.quiet || 0) + dt; st.calm = quiet ? st.calm + dt : 0; if (S.hurtNow || window.HOSPITAL && HOSPITAL.busy){ st.back = 0; return; } if (st.calm > .35 && !st.back) st.back = .001; if (st.back){ st.back += dt / .8; if (st.back >= 1) st = null, m.hips = null; } }
  /* angles and places for 61t: back 1 is sitting as always */
  function now(){
    if (!st) return null; if (onBike()){ st = null; return null; } if (st.last !== S.time) tick(); if (!st) return null; const o = m, r = read(o), q = st.r0, hx = r.x, hy = r.y, k = st.back ? 1 - st.back * st.back * (3 - 2 * st.back) : 1;
    return { k, lean:(r.lean - q.lean) * k, nod:(r.nod - q.nod) * k, x:(r.x - q.x) * k, y:(r.y - q.y) * k, zc:(r.zc - q.zc) * k, zh:(r.zh - q.zh) * k, loose:st.grip > 0 ? 0 : k, hands:[[o.x[GR] - hx, o.y[GR] - hy, o.z[GR]], [o.x[GL] - hx, o.y[GL] - hy, o.z[GL]]], bag:bagR(), wheel:WHEEL, t:st.t }; }
  return { hit, harm, now, get on(){ return !!st; }, get body(){ return m; }, get state(){ return st; }, clear(){ st = null; if (m) m.hips = null; } };
})();
