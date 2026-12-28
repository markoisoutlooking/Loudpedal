/* ================================================================
   BODY: a loose human body with weight, for falls (39b) and crashes in a car (61t).
   Twenty points in space, held together by bones. Pelvis and rib cage are
   solid pieces with two joints of spine between them; the neck, hips, knees,
   ankles, shoulders, elbows and wrists hang on those. Muscles only pull
   points of the same body towards each other, so nobody can push themselves
   along in the air. What a joint can't do is found once, from thousands of
   poses inside human limits.
     x along the road, y up, z towards you. Metres, seconds, kilos.
     BODY.make()                 a body           BODY.stand(o, pose, at)   puts it in a pose
     BODY.tick(o, h, world)      one step of 1/240 s
     BODY.take(o) / BODY.put(o, s) / BODY.mix(a, b, t)   a pose as turns of the bones: read it, set it, between two
   Who faces +x has the right side towards you.
   ================================================================ */
const BODY = (() => {
  const G = 9.81, N = "PL PR PF WA CH SL SR ST NK HD FC KL AL TL KR AR TR EL WL GL ER WR GR".split(" "), I = {}; N.forEach((n, i) => I[n] = i); const COUNT = N.length;
  const { PL, PR, PF, WA, CH, SL, SR, ST, NK, HD, FC, KL, AL, TL, KR, AR, TR, EL, WL, GL, ER, WR, GR } = I;
  /*           PL   PR   PF WA CH SL  SR  ST NK  HD  FC KL AL TL  KR AR TR  EL   WL   GL  ER   WR   GR */
  const KG  = [7.5, 7.5, 4, 8, 8, 5.5,5.5,5, 2.5,5.2,.6,7.5,4, 1.1,7.5,4, 1.1,2.4, 1.3, .6, 2.4, 1.3, .6], ALL = KG.reduce((a, v) => a + v, 0);
  const FAT = [.105,.105,.08,.10,.11,.095,.095,.09,.07,.135,.06,.075,.065,.045,.075,.065,.045,.055,.045,.04,.055,.045,.04];
  /* what is on the outside there: leather slides, rubber grips, a helmet knocks and skids. [friction, bounce] */
  const RUB = [.62,.62,.62,.62,.62,.62,.62,.62,.5,.38,.38,.66,.75,.9,.66,.75,.9,.62,.55,.55,.62,.55,.55], HOP = N.map(n => n === "HD" ? .30 : /^[KE]/.test(n) ? .12 : .05);
  const THIGH = .4165, SHIN = .402, FOOT = .171, UPPER = .2706, FORE = .2314, HAND = .10, HIPW = .09, SHW = .175;
  /* the solid pieces, [forward, up, right] from between the hips; the chest from its own lowest joint */
  const PEL = { PL:[0, 0, -HIPW], PR:[0, 0, HIPW], PF:[.085, .03, 0], WA:[-.03, .15, 0] }, RIB = { CH:[0, 0, 0], SL:[.055, .175, -SHW], SR:[.055, .175, SHW], ST:[.15, .06, 0], NK:[.045, .22, 0] }, HEAD = { HD:[.05, .20], FC:[.15, .18] }, LUMB = Math.hypot(.025, .12);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1e-9; return [a[0] / l, a[1] / l, a[2] / l]; };

  /* ---- turns: a quaternion [x, y, z, w], and the three directions f u r of a piece as a matrix by columns ---- */
  const quat = (f, u, r) => { const t = f[0] + u[1] + r[2]; let q; if (t > 0){ const s = Math.sqrt(t + 1) * 2; q = [(u[2] - r[1]) / s, (r[0] - f[2]) / s, (f[1] - u[0]) / s, s / 4]; } else if (f[0] > u[1] && f[0] > r[2]){ const s = Math.sqrt(1 + f[0] - u[1] - r[2]) * 2; q = [s / 4, (u[0] + f[1]) / s, (r[0] + f[2]) / s, (u[2] - r[1]) / s]; } else if (u[1] > r[2]){ const s = Math.sqrt(1 + u[1] - f[0] - r[2]) * 2; q = [(u[0] + f[1]) / s, s / 4, (r[1] + u[2]) / s, (r[0] - f[2]) / s]; } else { const s = Math.sqrt(1 + r[2] - f[0] - u[1]) * 2; q = [(r[0] + f[2]) / s, (r[1] + u[2]) / s, s / 4, (f[1] - u[0]) / s]; } return norm(q); };
  const norm = q => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return q.map(v => v / l); }, mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], inv = q => [-q[0], -q[1], -q[2], q[3]];
  const turn = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
  const slerp = (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0){ d = -d; s = -1; } if (d > .9995) return norm(a.map((v, i) => v + (s * b[i] - v) * t)); const o = Math.acos(d), n = Math.sin(o), p = Math.sin((1 - t) * o) / n, q = Math.sin(t * o) / n * s; return a.map((v, i) => v * p + b[i] * q); };
  /* from one direction to another the short way, or over the front when they are opposite */
  const swing = (a, b, t) => { const d = clamp(dot(a, b), -1, 1); if (d > .9998) return b; let c = b; if (d < -.996) c = unit([b[0] + .15, b[1] - .1, b[2]]); const o = Math.acos(clamp(dot(a, c), -1, 1)), n = Math.sin(o); return unit([0, 1, 2].map(i => (a[i] * Math.sin((1 - t) * o) + c[i] * Math.sin(t * o)) / n)); };
  const about = (axis, a) => { const s = Math.sin(a / 2); return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(a / 2)]; }, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

  const make = () => ({ x:new Float64Array(COUNT), y:new Float64Array(COUNT), z:new Float64Array(COUNT), u:new Float64Array(COUNT), v:new Float64Array(COUNT), w:new Float64Array(COUNT), px:new Float64Array(COUNT), py:new Float64Array(COUNT), pz:new Float64Array(COUNT), tone:0, aim:null, down:0, hits:[] });
  const at = (o, i) => [o.x[i], o.y[i], o.z[i]], sub = (o, a, b) => [o.x[a] - o.x[b], o.y[a] - o.y[b], o.z[a] - o.z[b]];
  /* the directions of the two solid pieces and of the head */
  const pelvis = o => { const r = unit(sub(o, PR, PL)), m = [(o.x[PL] + o.x[PR]) / 2, (o.y[PL] + o.y[PR]) / 2, (o.z[PL] + o.z[PR]) / 2], a = [o.x[PF] - m[0], o.y[PF] - m[1], o.z[PF] - m[2]], b = [o.x[WA] - m[0], o.y[WA] - m[1], o.z[WA] - m[2]], u = unit(cross(r, unit([a[0] * .15 + b[0] * -.03, a[1] * .15 + b[1] * -.03, a[2] * .15 + b[2] * -.03].map((v, i) => a[i] * 1 - b[i] * .2)))); const f = unit(cross(u, r)); return { m, f, u, r }; };
  const ribs = o => { const r = unit(sub(o, SR, SL)), a = sub(o, NK, CH), e = unit(cross(sub(o, ST, CH), r)), u0 = unit([0, 1, 2].map(i => a[i] - r[i] * dot(a, r))), th = Math.atan2(RIB.NK[0], RIB.NK[1]), f0 = cross(u0, r), u = unit([0, 1, 2].map(i => u0[i] * Math.cos(th) - f0[i] * Math.sin(th))); return { m:at(o, CH), f:cross(u, r), u, r, e }; };
  const skull = (o, c) => { const u = unit(sub(o, HD, NK)), a = sub(o, FC, NK), f = unit([0, 1, 2].map(i => a[i] - u[i] * dot(a, u))); return { m:at(o, NK), u, f, r:cross(f, u) }; };

  /* ---- a pose as turns: root, chest against pelvis, and each limb as a direction inside the piece it hangs on ---- */
  const LIMB = [[KL, PL, 0], [AL, KL, 0], [TL, AL, 0], [KR, PR, 0], [AR, KR, 0], [TR, AR, 0], [EL, SL, 1], [WL, EL, 1], [GL, WL, 1], [ER, SR, 1], [WR, ER, 1], [GR, WR, 1]], LEN = [THIGH, SHIN, FOOT, THIGH, SHIN, FOOT, UPPER, FORE, HAND, UPPER, FORE, HAND];
  function take(o){ const p = pelvis(o), c = ribs(o), h = skull(o), q = quat(p.f, p.u, p.r), qc = quat(c.f, c.u, c.r), qh = quat(h.f, h.u, h.r), i0 = inv(q), i1 = inv(qc); return { m:p.m, q, c:mul(i0, qc), l:turn(i0, unit(sub(o, CH, WA))), h:mul(i1, qh), d:LIMB.map(([a, b, k]) => turn(k ? i1 : i0, unit(sub(o, a, b)))) }; }
  function put(o, s){ const set = (i, p) => { o.x[i] = p[0]; o.y[i] = p[1]; o.z[i] = p[2]; }, add = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l], qc = mul(s.q, s.c), qh = mul(qc, s.h);
    for (const n in PEL) set(I[n], add(s.m, turn(s.q, PEL[n]), 1)); const c = add(at(o, WA), turn(s.q, s.l), LUMB); for (const n in RIB) set(I[n], add(c, turn(qc, RIB[n]), 1)); const nk = at(o, NK), ln = Math.hypot(...HEAD.HD), th = Math.atan2(HEAD.HD[0], HEAD.HD[1]); for (const n in HEAD){ const [f, u] = HEAD[n], a = f * Math.cos(th) - u * Math.sin(th), b = f * Math.sin(th) + u * Math.cos(th); set(I[n], add(nk, turn(qh, [a, b, 0]), 1)); }
    LIMB.forEach(([a, b, k], i) => set(a, add(at(o, b), turn(k ? qc : s.q, s.d[i]), LEN[i]))); return o; }
  const mix = (a, b, t) => ({ m:a.m.map((v, i) => v + (b.m[i] - v) * t), q:slerp(a.q, b.q, t), c:slerp(a.c, b.c, t), l:swing(a.l, b.l, t), h:slerp(a.h, b.h, t), d:a.d.map((v, i) => swing(v, b.d[i], t)) });
  /* A pose is ten angles seen from the side: trunk (0 upright, + forward), neck, right and left leg (hip bend, knee bend), right and left arm (raised, elbow bend).
     x: { legs out, arms out, bend of the spine forward, to the side, twist, feet, legs out left, arms out left, turned about the road (yaw), rolled about their own length } */
  function pose(p, x){ const { lo = .06, ao = .10, sb = 0, ss = 0, tw = 0, ft = 1.45, ll = lo, al = ao, yaw = 0, roll = 0, at:m = [0, 0, 0] } = x || {}, t = p[0] - sb * .4, q = about(Z, -t), c = mul(mul(about(Y, tw), about(Z, -sb)), about(X, ss)), h = about(Z, -(p[1] - sb * .4)), tc = t + sb;
    const dir = (a, out, s) => [Math.sin(a) * Math.cos(out), -Math.cos(a) * Math.cos(out), s * Math.sin(out)], leg = (b, k, out, s) => { const a = b, sh = a - k; return [dir(a, out, s), dir(sh, out * .5, s), dir(sh + ft + .27 * 0, out * .8, s)]; }, arm = (b, k, out, s) => [dir(b, out, s), dir(b + k, out * .3 - (k > .6 ? .35 : 0), s), dir(b + k + .15, 0, s)];
    const s = { m, q:mul(mul(about(Y, yaw), q), about(Y, roll)), c, l:unit([-.025 + .12 * Math.sin(sb * .5), .12, .03 * -ss]), h, d:[...leg(p[4], p[5], ll, -1), ...leg(p[2], p[3], lo, 1), ...arm(p[8], p[9], al, -1), ...arm(p[6], p[7], ao, 1)] }; return s; }
  const floor = o => { let m = 1e9; for (let i = 0; i < COUNT; i++) m = Math.min(m, o.y[i] - FAT[i]); return m; };
  const rest = (o, h = 0) => { const d = h - floor(o); for (let i = 0; i < COUNT; i++) o.y[i] += d; return o; };
  const still = (o, u = 0, v = 0, w = 0) => { o.u.fill(u); o.v.fill(v); o.w.fill(w); return o; };

  /* ---- bones, and what the joints allow ---- */
  const BONE = [], solid = l => l.forEach((a, i) => l.slice(i + 1).forEach(b => BONE.push([a, b])));
  solid([PL, PR, PF, WA]); solid([CH, SL, SR, ST, NK]); solid([NK, HD, FC]); BONE.push([WA, CH]); LIMB.forEach(l => BONE.push([l[1], l[0]]));
  const PULL = [[PR, AR], [KR, PF], [KR, WA], [KR, PL], [TR, KR], [PL, AL], [KL, PF], [KL, WA], [KL, PR], [TL, KL], [ST, PF], [CH, PF], [SL, PR], [SR, PL], [SL, PL], [SR, PR], [HD, ST], [FC, ST], [HD, SL], [HD, SR], [FC, SL], [FC, SR], [SR, WR], [ER, ST], [ER, CH], [ER, SL], [WR, ST], [GR, ER], [SL, WL], [EL, ST], [EL, CH], [EL, SR], [WL, ST], [GL, EL], [KL, KR]];
  const LEG = 0, SPINE = 10, NECK = 16, ARMR = 22, ARML = 28;
  /* parts of one body that would lie inside each other */
  const APART = [[WR, ST, .15], [WL, ST, .15], [WR, PF, .13], [WL, PF, .13], [WR, CH, .15], [WL, CH, .15], [ER, WA, .15], [EL, WA, .15], [ER, CH, .15], [EL, CH, .15], [KR, KL, .13], [AR, AL, .11], [AR, KL, .11], [AL, KR, .11], [WR, HD, .16], [WL, HD, .16], [WR, WL, .07], [KR, ST, .17], [KL, ST, .17], [KR, HD, .19], [KL, HD, .19], [WR, KR, .09], [WL, KL, .09]];
  const REST = make(); put(REST, pose([0, 0, 0, .05, 0, .05, 0, .1, 0, .1])); const gap = (o, a, b) => Math.hypot(o.x[a] - o.x[b], o.y[a] - o.y[b], o.z[a] - o.z[b]);
  BONE.forEach(b => { b.push(gap(REST, b[0], b[1]), KG[b[1]] / (KG[b[0]] + KG[b[1]])); });
  const LIM = PULL.map(() => [9, 0]); { let s = 7; const rnd = (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; }, o = make();
    for (let n = 0; n < 1600; n++){ put(o, pose([0, rnd(-.6, .75), rnd(-.30, 2.1), rnd(.04, 2.35), rnd(-.30, 2.1), rnd(.04, 2.35), rnd(-.8, 2.9), rnd(.06, 2.35), rnd(-.8, 2.9), rnd(.06, 2.35)], { lo:rnd(-.12, .62), ll:rnd(-.12, .62), ao:rnd(-.25, 1.35), al:rnd(-.25, 1.35), sb:rnd(-.35, .85), ss:rnd(-.32, .32), tw:rnd(-.45, .45), ft:rnd(.85, 1.65) })); PULL.forEach(([a, b], i) => { const d = gap(o, a, b), l = LIM[i]; if (d < l[0]) l[0] = d; if (d > l[1]) l[1] = d; }); } }
  LIM[LIM.length - 1][1] = 2 * THIGH * Math.sin(.82);      /* nobody does the splits: the thighs open to about 95 degrees */
  /* how long each muscle is in a pose */
  const memo = new Map(), scratch = make(); function aim(p, x, name){ if (name && memo.has(name)) return memo.get(name); put(scratch, pose(p, x)); const a = PULL.map(([i, j]) => gap(scratch, i, j)); if (name) memo.set(name, a); return a; }

  /* ---- one step ---- */
  const S1 = 6; let P0, P1, P2;
  function stick(o, a, b, l, k, q){ const X = o.x, Y = o.y, Z = o.z, dx = X[b] - X[a], dy = Y[b] - Y[a], dz = Z[b] - Z[a], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, m = (d - l) / d * k, i = m * q, j = m * (1 - q); X[a] += dx * i; Y[a] += dy * i; Z[a] += dz * i; X[b] -= dx * j; Y[b] -= dy * j; Z[b] -= dz * j; }
  const share = (a, b) => KG[b] / (KG[a] + KG[b]);
  /* a knee bends one way: the shin never swings forward past straight, nor far out to the side */
  function knee(o, h, kn, an){ const X = o.x, Y = o.y, Z = o.z; let rx = X[PR] - X[PL], ry = Y[PR] - Y[PL], rz = Z[PR] - Z[PL], tx = X[kn] - X[h], ty = Y[kn] - Y[h], tz = Z[kn] - Z[h]; let fx = ry * tz - rz * ty, fy = rz * tx - rx * tz, fz = rx * ty - ry * tx, l = Math.sqrt(fx * fx + fy * fy + fz * fz); if (l < .025) return; fx /= l; fy /= l; fz /= l; const t = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= t; ty /= t; tz /= t; rx = ty * fz - tz * fy; ry = tz * fx - tx * fz; rz = tx * fy - ty * fx;
    const sx = X[an] - X[kn], sy = Y[an] - Y[kn], sz = Z[an] - Z[kn], a = sx * fx + sy * fy + sz * fz, b = sx * rx + sy * ry + sz * rz, lim = Math.max(.06, -a * .7); let ux = 0, uy = 0, uz = 0; if (a > .005){ const e = a - .005; ux += fx * e; uy += fy * e; uz += fz * e; } if (Math.abs(b) > lim){ const e = b - Math.sign(b) * lim; ux += rx * e; uy += ry * e; uz += rz * e; } if (!ux && !uy && !uz) return;
    const q = .5; X[an] -= ux * q * .62; Y[an] -= uy * q * .62; Z[an] -= uz * q * .62; X[kn] += ux * q * .30; Y[kn] += uy * q * .30; Z[kn] += uz * q * .30; X[h] += ux * q * .05; Y[h] += uy * q * .05; Z[h] += uz * q * .05; }
  /* world: { ground(x, z) height, rub: friction of the ground (1 dry asphalt), drag: extra slowing along the road while it touches, m/s2, hold: fn(o, h) things that hold on to it, block: fn(o, i, h) solid things } */
  function tick(o, h, W){
    const X = o.x, Y = o.y, Z = o.z, U = o.u, V = o.v, Q = o.w, PX = o.px, PY = o.py, PZ = o.pz, tone = o.tone, A = o.aim;
    for (let i = 0; i < COUNT; i++){ V[i] -= G * h; if (W.slope) U[i] -= W.slope * h; PX[i] = X[i]; PY[i] = Y[i]; PZ[i] = Z[i]; X[i] += U[i] * h; Y[i] += V[i] * h; Z[i] += Q[i] * h; }
    const touch = o.touch || (o.touch = new Float64Array(COUNT)); touch.fill(0);
    if (A && tone > .01) for (let k = 0; k < PULL.length; k++){ const p = PULL[k], t = tone * (o.slack ? o.slack[k] : 1); if (t < .01) continue; const d = gap(o, p[0], p[1]), e = clamp((A[k] - d) * 9 * t, -1.6 * t, 1.6 * t) * h; stick(o, p[0], p[1], d + e, 1, share(p[0], p[1])); }
    if (W.hold) W.hold(o, h);
    for (let n = 0; n < S1; n++){
      for (let k = 0; k < PULL.length; k++){ const p = PULL[k], l = LIM[k], d = gap(o, p[0], p[1]); if (d < l[0]) stick(o, p[0], p[1], l[0], .5, share(p[0], p[1])); else if (d > l[1]) stick(o, p[0], p[1], l[1], .5, share(p[0], p[1])); }
      for (const p of APART) if (gap(o, p[0], p[1]) < p[2]) stick(o, p[0], p[1], p[2], .5, share(p[0], p[1]));
      knee(o, PR, KR, AR); knee(o, PL, KL, AL);
      for (const b of BONE) stick(o, b[0], b[1], b[2], 1, b[3]);
      for (let i = 0; i < COUNT; i++){ const g = (W.ground ? W.ground(X[i], Z[i]) : 0) + FAT[i]; if (Y[i] < g){ touch[i] += g - Y[i]; Y[i] = g; } if (W.block) W.block(o, i, h); } }
    /* speeds from what became of it; the road rubs with the force it is pressed with */
    let on = 0, press = 0; const hits = o.hits; hits.length = 0;
    for (let i = 0; i < COUNT; i++){ const was = V[i]; U[i] = clamp((X[i] - PX[i]) / h, -99, 99); V[i] = clamp((Y[i] - PY[i]) / h, -22, 22); Q[i] = clamp((Z[i] - PZ[i]) / h, -40, 40);
      if (touch[i] > 0){ on += KG[i]; const f = Math.min(touch[i] / h, 9); if (was < -1.1){ hits.push([i, -was, "road"]); V[i] = Math.max(V[i], -was * HOP[i]); } else if (V[i] > .4) V[i] *= .55;
        const s = Math.hypot(U[i], Q[i]), c = Math.min(s, f * RUB[i] * (W.rub || 1)); if (s > 1e-6){ U[i] -= U[i] / s * c; Q[i] -= Q[i] / s * c; } } }
    o.down = on / ALL;
    /* a slide of over two and a half seconds is shown shorter: the whole body is slowed alike, which turns nothing */
    if (o.down > .02){ let mu = 0, mw = 0; for (let i = 0; i < COUNT; i++){ mu += U[i] * KG[i]; mw += Q[i] * KG[i]; } mu /= ALL; mw /= ALL; const s = Math.hypot(mu, mw), c = Math.min(s, (W.drag || 0) * h * Math.min(1, o.down * 3)); if (s > 1e-6 && c) for (let i = 0; i < COUNT; i++){ U[i] -= mu / s * c; Q[i] -= mw / s * c; } }
    /* flesh and clothes take the swing out of the joints: only what moves against the rest of the body is slowed. rough: how much more on the road */
    const loss = (o.loss === undefined ? 1.1 : o.loss) + o.down * (o.settle || 0), L = calm(o, Math.exp(-h * loss), o.down > .03 ? Math.exp(-h * (o.spin || 0)) : 1); return L; }
  /* keep: how much of the limbs' own movement stays; keepTurn: how much of the turning of the whole */
  function calm(o, keep, keepTurn){ const X = o.x, Y = o.y, Z = o.z, U = o.u, V = o.v, Q = o.w; let cx = 0, cy = 0, cz = 0, vx = 0, vy = 0, vz = 0; for (let i = 0; i < COUNT; i++){ const m = KG[i]; cx += X[i] * m; cy += Y[i] * m; cz += Z[i] * m; vx += U[i] * m; vy += V[i] * m; vz += Q[i] * m; } cx /= ALL; cy /= ALL; cz /= ALL; vx /= ALL; vy /= ALL; vz /= ALL;
    let Lx = 0, Ly = 0, Lz = 0, a = 1e-4, b = 1e-4, c = 1e-4, d = 0, e = 0, f = 0; for (let i = 0; i < COUNT; i++){ const m = KG[i], x = X[i] - cx, y = Y[i] - cy, z = Z[i] - cz, u = U[i] - vx, v = V[i] - vy, w = Q[i] - vz; Lx += m * (y * w - z * v); Ly += m * (z * u - x * w); Lz += m * (x * v - y * u); a += m * (y * y + z * z); b += m * (x * x + z * z); c += m * (x * x + y * y); d -= m * x * y; e -= m * x * z; f -= m * y * z; }
    const A = b * c - f * f, B = e * f - d * c, C = d * f - e * b, det = a * A + d * B + e * C, wx = (A * Lx + B * Ly + C * Lz) / det, wy = (B * Lx + (a * c - e * e) * Ly + (d * e - a * f) * Lz) / det, wz = (C * Lx + (d * e - a * f) * Ly + (a * b - d * d) * Lz) / det; o.turn = Math.hypot(wx, wy, wz); o.wx = wx; o.wy = wy; o.wz = wz;
    for (let i = 0; i < COUNT; i++){ const x = X[i] - cx, y = Y[i] - cy, z = Z[i] - cz, ru = wy * z - wz * y, rv = wz * x - wx * z, rw = wx * y - wy * x; U[i] = vx + ru * keepTurn + (U[i] - vx - ru) * keep; V[i] = vy + rv * keepTurn + (V[i] - vy - rv) * keep; Q[i] = vz + rw * keepTurn + (Q[i] - vz - rw) * keep; } o.cx = cx; o.cy = cy; o.cz = cz; o.vx = vx; o.vy = vy; o.vz = vz; return o; }
  const mid = (o, k = "x") => { let a = 0; for (let i = 0; i < COUNT; i++) a += o[k][i] * KG[i]; return a / ALL; }, stir = o => { let a = 0; for (let i = 0; i < COUNT; i++) a += (o.u[i] * o.u[i] + o.v[i] * o.v[i] + o.w[i] * o.w[i]) * KG[i]; return Math.sqrt(a / ALL); };
  /* throws all of it: speed, and turning about its middle (turns about x, y and z) */
  function fling(o, u, v, w, ax, ay, az){ const x = mid(o), y = mid(o, "y"), z = mid(o, "z"); for (let i = 0; i < COUNT; i++){ const dx = o.x[i] - x, dy = o.y[i] - y, dz = o.z[i] - z; o.u[i] = u + ay * dz - az * dy; o.v[i] = v + az * dx - ax * dz; o.w[i] = w + ax * dy - ay * dx; } }
  /* the area of 39a a point belongs to */
  const AREA = { PL:"hips", PR:"hips", PF:"belly", WA:"back", CH:"back", SL:"armL", SR:"armR", ST:"chest", NK:"neck", HD:"head", FC:"head", KL:"legL", AL:"footL", TL:"footL", KR:"legR", AR:"footR", TR:"footR", EL:"armL", WL:"handL", GL:"handL", ER:"armR", WR:"handR", GR:"handR" }, areaOf = i => AREA[N[i]];
  return Object.assign({ N, I, COUNT, KG, ALL, FAT, PULL, SPINE, NECK, ARMR, ARML, BONE, LIM, THIGH, SHIN, UPPER, FORE, HAND, HIPW, SHW, make, take, put, mix, pose, aim, tick, calm, floor, rest, still, mid, stir, fling, pelvis, ribs, skull, quat, mul, inv, turn, slerp, about, cross, dot, unit, areaOf }, I);
})();
