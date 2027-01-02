/* ---- drawing solid cars: same call and same returned positions as before ----
   On the road a missing picture (new size, new angle, more dirt) is painted a
   few milliseconds per frame while the last one stays up, so driving is smooth. */
const P3_VIEW = { turn:.56, tilt:.12, size:150, ms:5 }, P3_PIC = new Map(), P3_HOLD = new WeakMap(), P3_JOBS = new Map(); let P3_NOW = null;
function pxSolidAsk(style, color, L, o){
  const s = C3[style] || C3.sedan, kit = Object.assign({}, o.kit); if (o.spoiler !== false) kit.stock = 1; if (o.roofCargo && !kit.roof) kit.roof = "rack"; if (o.flat && !o.flat.soft) kit.flat = o.flat.at === "fr" ? "fr" : o.flat.at === "f" ? "f" : "r";
  const q = Math.round((o.yaw || 0) / .08) * .08, turn = clamp((s.turn || P3_VIEW.turn) + (s.pro && q < 0 ? q * 1.25 : q), -.5, s.pro ? .92 : 1.15), dirt = Math.min(6, Math.round((o.dirt || 0) * 6)) / 6, hurt = P3D.of(o, style, color), dmg = P3D.code(hurt);
  const kitKey = pxKitKey(kit) + (kit.stock || "") + (kit.flat ? "~" + kit.flat : ""), id = [style, color, kitKey, o.finish || "", o.tint === undefined ? "" : o.tint, o.tintCol || "", o.lampCol || "", [o.tailCol || "", o.tailFx || "", o.cabCol || ""].join(), o.px || 1].join("|") + (o.driver ? "|d" : "");
  return { s, id, key:id + "|" + L + "|" + turn.toFixed(2) + "|" + dirt + "|" + dmg, color, L, o:{ turn, tilt:s.tilt || P3_VIEW.tilt, level:1, pers:s.pers !== undefined ? s.pers : s.pro ? .30 : 0, near:P3.T(s, "hw", 500), kit, kitKey, finish:o.finish, tint:o.tint, tintCol:o.tintCol, lampCol:o.lampCol, tailCol:o.tailCol, tailFx:o.tailFx, cabCol:o.cabCol, cabin:o.driver ? 1 : 0, dirt, damage:dmg, hurt } };
}
function pxSolidKeep(a, r){ r.L = a.L; r.id = a.id; r.turn = a.o.turn; r.dirt = a.o.dirt; r.dmg = a.o.damage; P3_PIC.set(a.key, r); if (P3_PIC.size > P3_VIEW.size) P3_PIC.delete(P3_PIC.keys().next().value); return r; }
function pxSolidPic(a, live){
  let r = P3_PIC.get(a.key); if (r){ P3_PIC.delete(a.key); P3_PIC.set(a.key, r); if (r.draft && live) pxSolidQueue(a); return r; }
  if (live){
    /* the picture closest in size, angle and dirt stands in, stretched to the exact size by pxCarSolid */
    let best = null, low = 9; for (const p of P3_PIC.values()) if (p.id === a.id && Math.abs(p.L / a.L - 1) < .3){ const n = Math.abs(p.L / a.L - 1) + Math.abs(p.turn - a.o.turn) * 1.5 + Math.abs(p.dirt - a.o.dirt) * .3 + (p.dmg === a.o.damage ? 0 : .5 + pxDmgFar(p.dmg, a.o.damage)); if (n < low){ low = n; best = p; } }
    /* just been hit (or mended): the car as it was may not stand in. A quick picture of it now, the good one over the next frames */
    if (best ? best.dmg !== a.o.damage && (P3_QUICK !== PX.lastT || live === S) : a.o.damage){ P3_QUICK = PX.lastT; r = pxSolidKeep(a, P3.render(a.s, a.color, a.L, Object.assign({ draft:1 }, a.o))); r.draft = 1; pxSolidQueue(a); return r; }
    if (best){
      /* while the size is still changing, a new picture is only worth painting once this one is 3% off */
      const who = typeof live === "object" ? live : a, now = performance.now(); let h = P3_HOLD.get(who); if (!h || h.L !== a.L) P3_HOLD.set(who, h = { L:a.L, t:now });
      const off = Math.abs(best.L / a.L - 1); if ((now - h.t > 150 || off > .03 || low - off > .001) && !P3_JOBS.has(a.key) && !(P3_NOW && P3_NOW.a.key === a.key)) P3_JOBS.set(a.key, a);
      return best; }
  }
  return pxSolidKeep(a, P3.render(a.s, a.color, a.L, a.o));
}
let P3_QUICK = 0;      /* one quick picture a frame: with two cars in the crash the other one follows a frame later */
const pxSolidQueue = a => { if (!P3_JOBS.has(a.key) && !(P3_NOW && P3_NOW.a.key === a.key)) P3_JOBS.set(a.key, a); };
/* how far apart two kinds of damage look, digit by digit */
function pxDmgFar(a, b){ let n = 0; a = +a || 0; b = +b || 0; for (let i = 0; i < 7; i++){ n += Math.abs(a % 10 - b % 10); a = Math.floor(a / 10); b = Math.floor(b / 10); } return Math.min(.45, n * .03); }
/* a car about to come into view: paint it before it is needed */
function pxSolidAhead(L, style, color, o){ const a = pxSolidAsk(style, color, pxFineL(L), Object.assign({ px:PX.fine }, o)); if (!P3_PIC.has(a.key) && !P3_JOBS.has(a.key) && P3_JOBS.size < 12) P3_JOBS.set(a.key, a); }
function pxSolidTick(){
  if (!P3_NOW && !P3_JOBS.size) return; SPARE.run(P3_VIEW.ms, 2.5, pxSolidWork);
}
function pxSolidWork(ms){
  const end = performance.now() + ms;
  while (performance.now() < end){ if (!P3_NOW){ const k = [...P3_JOBS.keys()].pop(); if (!k) return; const a = P3_JOBS.get(k); P3_JOBS.delete(k); if (P3_PIC.has(k) && !P3_PIC.get(k).draft) continue; P3_NOW = { a, g:P3.slices(a.s, a.color, a.L, a.o) }; if (P3_JOBS.size > 12) P3_JOBS.delete(P3_JOBS.keys().next().value); }
    const r = P3_NOW.g.next(); if (r.done){ pxSolidKeep(P3_NOW.a, r.value); P3_NOW = null; } }
}
/* light that stays put while the wheel turns: shade from the arch, a deep barrel and a glint on the lip */
const P3_WHEEL = new Map();
function pxWheelDepth(c, r, rr, loose){
  const key = r + "|" + rr + (loose ? "|off" : ""); let v = P3_WHEEL.get(key);
  if (!v){ const R = r + 1, W = R * 2 + 1, q = (v = pxCanvas(W, W)).getContext("2d"), im = q.createImageData(W, W), D = im.data, e = r * Math.min(.88, rr);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++){ const dx = x - R, dy = y - R, d = P3.hyp(dx, dy), j = (y * W + x) * 4; if (d > r) continue; let col = 0, a = 0; const n = (dx * -.5 + dy * .86) / (d || 1);
      if (loose && d < e * .84) continue; if (d < e * .86){ const b = P3.hyp(dx - e * .10, dy - e * .16); if (b > e * .80) a = .62; else if (b > e * .70) a = .34; else if (dy < -e * .2) a = .16; }
      else if (d < e){ if (n > .90) { col = 255; a = .85; } else if (n < -.93){ col = 255; a = .55; } else if (n < -.2 && n > -.75) a = .30; }
      else { if (dy < -r * .10) a = Math.min(.55, (-dy / r - .10) * .9); else if (d > r * .93) a = .25; else if (n > .55 && d > r * .86){ col = 170; a = .22; } }
      D[j] = D[j+1] = D[j+2] = col; D[j+3] = a * 255; }
    q.putImageData(im, 0, 0); if (P3_WHEEL.size > 120) P3_WHEEL.clear(); P3_WHEEL.set(key, v); }
  c.drawImage(PX_BARE ? pxDeadOf(v, r + 1, r, r * Math.min(.88, rr), PX_BARE, 1) : v, -r - 1, -r - 1);
}
/* the headlight switch: "auto" turns them on when it is dark, "on" and "off" are the player's own choice */
function headlightsOn(dark){ return S.headlights === "on" || S.headlights !== "off" && !!dark; }
/* the ground under a car. at(x, y, z) = a place on it in this picture, u = one dot. Dark below the floor of the car, darkest where the tires press on the road, soft past the edge.
   Without the dark under the floor you see bright road there, and the car looks like it floats */
function pxPlant(c, s, at, u, a){
  a = a === undefined ? 1 : a; if (a < .04) return; const hw = P3.T(s, "hw", 500) + (s.wz || 0), A = s.ax, wr = s.r, up = Math.max(0, (s.sill || 60) - 120), k = 1 / (1 + up / 90), ink = q => "rgba(5,7,11," + (q * a).toFixed(3) + ")", W = (q, t) => { const p = [], n = 12; for (let i = 0; i < n; i++){ const g = i / n * Math.PI * 2, X = Math.cos(g), Z = Math.sin(g), e = 1 / Math.pow(Math.pow(Math.abs(X), 3.2) + Math.pow(Math.abs(Z), 3.2), 1 / 3.2); p.push(at(500 + X * e * (485 + q), 0, Z * e * (hw + t))); } return p; };
  pxPoly(c, W(16, 74), () => ink(.12)); pxPoly(c, W(4, 44), () => ink(.17)); pxPoly(c, W(-16, 14), () => ink(.32)); pxPoly(c, W(-52, -14), () => ink(.40));
  /* the dark you look into, between the road and the floor, from bumper to bumper */
  const y = Math.min(s.sill || 60, 130) + 14; pxPoly(c, [at(60, y * .62, 0), at(60, y, 0), at(945, y, 0), at(945, y * .62, 0), at(A[1] + wr * .6, 0, 0), at(A[0] - wr * .6, 0, 0)], () => ink(.60 * k));
  pxPoly(c, [at(500, 0, -hw * .82), at(500, y, -hw * .82), at(500, y, hw * .82), at(500, 0, hw * .82)], () => ink(.45 * k));
  for (let i = 0; i < 4; i++){ const X = A[i & 1], Z = (i > 1 ? 1 : -1) * (hw - 34), p = []; for (let j = 0; j < 10; j++){ const g = j * .6283; p.push(at(X + Math.cos(g) * wr * .74, 0, Z + Math.sin(g) * 66)); } pxPoly(c, p, () => ink(.55)); }
}
/* where a tire presses on the road: drawn over the foot of the tire, so there is no light under it */
function pxTread(c, x, y, r, a){ const h = Math.max(1, Math.round(r * .07)); c.fillStyle = "rgba(4,5,8," + (.62 * a).toFixed(3) + ")"; c.fillRect(Math.round(x - r * .62), Math.round(y) - h, Math.round(r * 1.24), h); c.fillStyle = "rgba(4,5,8," + (.46 * a).toFixed(3) + ")"; c.fillRect(Math.round(x - r * .86), Math.round(y), Math.round(r * 1.72), h); c.fillStyle = "rgba(4,5,8," + (.20 * a).toFixed(3) + ")"; c.fillRect(Math.round(x - r * 1.05), Math.round(y) + h, Math.round(r * 2.1), h); }
function pxCarSolid(c, x, gy, L0, style, color, o){
  o = o || {}; L0 = Math.max(16, Math.round(L0 / 2) * 2); const U = o.px || 1, a = pxSolidAsk(style, color, L0, o), live = U > 1 || o.live, r = pxSolidPic(a, live && (typeof o.spin === "object" && o.spin || true)), s = a.s, L = r.L, fit = live ? L0 * (o.grow || 1) / L : 1, k = L / 1000, dirt = a.o.dirt, art = CAR_ART[style] || {}; x += (L0 - L) / 2;
  const wk = o.wheelKind && !art.lifted && !art.cage && !art.box ? o.wheelKind : s.wheel, rim = o.rim || !o.wheelKind && s.rimCol || (wk === "chrome" ? "#ccd4de" : "#c3ccd6"), rimK = PX_RIMS[wk] || PX_RIMS.five, roll = .33 / Math.max(.2, s.r * (o.lenM || s.len) / 1000), cal = o.caliper || s.caliper || "#b3231b";
  const spR = pxSpin(o, rimK, o.wheelRot || 0, roll * s.r / p3R(s, 0), "r"), spF = pxSpin(o, rimK, o.wheelRot || 0, roll, "f"), wr = s.r * k, mid = (r.wheels[0][0] + r.wheels[1][0]) / 2, m0 = (s.ax[0] + s.ax[1]) / 2000;
  const px = Math.round(x + L * m0 - mid), py = Math.round(gy - (r.wheels[0][1] + wr * (r.wheels[0][2] || 1) + r.wheels[1][1] + wr * (r.wheels[1][2] || 1)) / 2), bob = Math.round((o.bounce || 0) - clamp(o.stance || 0, -1, 1) * L * .012), at = (X, Y, Z) => { const p = r.at(X, Y, Z); return [px + p[0], py + p[1]]; }, HU = a.o.hurt, atB = HU ? (X, Y, Z) => at(...P3D.bend(s, HU, X, Y, Z, "body")) : at;      /* atB: the same place on a bent car */
  const slope = o.slopePitch || 0, pitch = Math.round(clamp(o.pitch || 0, -.035, .055) * L / 2) * 2 / L, cx = x + L / 2, hw = P3.T(s, "hw", 500) + (s.wz || 0);
  c.save(); if (fit !== 1){ c.translate(cx, gy); c.scale(fit, fit); c.translate(-cx, -gy); c.imageSmoothingEnabled = true; } if (slope){ c.translate(cx, gy); c.transform(1, slope, 0, 1, 0, 0); c.translate(-cx, -gy); }
  pxPlant(c, s, at, U, o.ground === undefined ? 1 : o.ground);
  const sag = o.flat && !o.off ? smSag(r, px, wr, wk, o, [spR.rot, spF.rot]) : null;      /* a dead tire: that corner stands on its rim, or on a tire without air (61o) */
  c.save(); if (sag){ if (!(o.own && o.own.a >= 1)){ const q = at(s.ax[sag.i], 0, -hw)[1] + U; c.beginPath(); c.rect(x - L, gy - L * 2, L * 3, q - gy + L * 2); c.clip(); }      /* the tire on the far side still has its air: it stands on the road and does not sink with the corner in front of it */ c.transform(1, sag.m, 0, 1, 0, -sag.m * sag.x); }
  c.translate(cx, gy + bob); if (pitch) c.transform(1, -pitch, 0, 1, 0, 0); c.translate(-cx, -gy);
  /* exhaust: flames start at the pipe ends and go behind the car when its tail points away */
  const tips = p3Tips(s, a.o.kit).map(q => { const p = at(...q.p), e = at(q.p[0] + q.d[0] * 100, q.p[1] + q.d[1] * 100, q.p[2] + q.d[2] * 100), dx = e[0] - p[0], dy = e[1] - p[1], n = P3.hyp(dx, dy) || 1; return { p, u:[dx / n, dy / n], far:clamp(n / (100 * k), .7, 1), at:q.d[0] < -.9 ? a.o.turn > 0 ? 0 : 1 : q.d[1] < .5 ? 2 : 1, off:q.p[2] < 0 && q.d[1] < .5 }; });
  const fire = when => { if (o.flame && !o.plume) tips.forEach((q, i) => { if (q.at !== when || q.off) return; EXF.tongue(c, q.p[0], q.p[1], q.u[0], q.u[1], L, U, { far:q.far, i, night:o.night }); }); };
  fire(0); const own = o.own && { L, s, turn:a.o.turn, tilt:a.o.tilt, pers:a.o.pers, at }; if (!own || o.own.a < 1) c.drawImage(r.cv, px, py); if (own && o.own.a >= 1) o.own.draw(c, own, 1); if (o.driver) DRV.draw(c, r, s, px, py, false, o.night && !s.open ? .84 : 1); fire(1);
  const glow = (p, col, R) => { let ms = [1, .62, .3]; if (R * k > 14){ ms = [1, .9, .8, .7, .6, .5, .4, .3, .2]; col = col.replace(/,\s*([\d.]+)\)$/, (q, v) => "," + (v * .36).toFixed(3) + ")"); } for (const m of ms) pxDisc(c, Math.round(p[0]), Math.round(p[1]), Math.max(1, Math.round(R * k * m)), col); }, B = s.beam, tY = (s.tail.y0 + s.tail.y1) / 2, hT = P3.T(s, "hw", 14), front = a.o.turn > -.1;
  const sig = o.hazard || o.signal ? o.blink !== undefined ? o.blink : BLINK.lv(style, o.time) : 0, ga = c.globalAlpha, lc = o.lampCol ? pxRGB(o.lampCol).join() : "255,243,205", tc = o.tailCol ? pxRGB(o.tailCol).join() : "255,48,36", dead = P3D.dark(HU), deadT = HU ? [HU[2] > 2, HU[2] > 3] : [0, 0];
  /* every lamp has a place on the car. Right is the side nearest the player; a lamp shows only when its end of the car faces us */
  const hF = P3.T(s, "hw", 944), HL = [B, [B[0], B[1], -B[2]]].map(q => atB(...q)), ind = { right:[atB(944, B[1], hF), atB(16, tY, hT)], left:[atB(1002, B[1] - 12, -P3.T(s, "hw", 1000) * .86), atB(2, tY, -hT)] }, rev = atB(2, tY - 16, hT * .8), stop = [atB(6, tY, hT), atB(2, tY, -hT * .9)], back = a.o.turn < .10;
  const lamp = (p, w, h, col) => { c.fillStyle = col; w = Math.max(U, Math.round(w * k)); h = Math.max(U, Math.round(h * k)); c.fillRect(Math.round(p[0] - w / 2), Math.round(p[1] - h / 2), w, h); };
  if (o.lights && front) HL.forEach((p, i) => { if (dead[i]) return; glow(p, "rgba(" + lc + ",.26)", o.night ? 54 : 40); if (o.lampFx === "ring"){ lamp(p, 14, 14, "rgba(" + lc + ",.95)"); lamp(p, 9, 9, "#ffffff"); return; } lamp(p, 34, 14, "rgba(" + lc + ",.95)"); lamp(p, 14, 22, "#ffffff"); lamp(p, 22, 10, "#ffffff"); });
  /* fitted lamps: rings and strips are lit whenever you see them, fog lamps come on with the headlights */
  const fx = o.lampFx, turnW = Math.max(.42, Math.sin(Math.max(0, a.o.turn)) * 1.15); if (fx && front) HL.forEach((p, i) => { if (dead[i]) return; const u = Math.max(U, Math.round(5 * k)), day = o.lights ? 1 : .8;
    if (fx === "ring"){ const R = 23 * k, W = R * (i ? turnW : Math.min(1, turnW + .3)), n = Math.max(6, Math.round(R * 7)); glow(p, "rgba(" + lc + "," + .16 * day + ")", 34); c.fillStyle = o.lights ? pxShade(o.lampCol || "#fff3cd", .45) : "rgba(" + lc + ",1)"; for (let j = 0; j < n; j++) c.fillRect(Math.round(p[0] + Math.cos(j / n * 6.283) * W - u / 2), Math.round(p[1] + Math.sin(j / n * 6.283) * R - u / 2), u, u); }
    if (fx === "strip"){ const w = i ? 30 : 46; glow([p[0], p[1] - 15 * k], "rgba(" + lc + "," + .13 * day + ")", 36); lamp([p[0], p[1] - 15 * k], w, 8, "rgba(" + lc + ",1)"); lamp([p[0], p[1] - 15 * k], w * .8, 3, "#ffffff"); lamp([p[0] + (i ? 13 : -20) * k, p[1] - 6 * k], 7, 20, "rgba(" + lc + ",1)"); } });
  if (fx === "fog" && front) [1, -1].forEach(d => { const p = at(982, s.sill + Math.min(46, (B[1] - s.sill) * .42), hF * .66 * d), fc = o.lampCol ? lc : "255,196,60"; lamp(p, 26, 22, "#0d0f14"); lamp(p, 19, 15, o.lights ? "rgb(" + fc + ")" : "#c9b88a"); if (o.lights){ glow(p, "rgba(" + fc + ",.22)", 40); lamp(p, 9, 8, "#fff8e0"); } });
  if (o.lights || o.brake) stop.forEach((p, i) => { if (i && !back || deadT[i]) return; glow(p, "rgba(" + tc + (o.brake ? ",.42)" : ",.16)"), o.brake ? 40 : 20); lamp(p, 16, o.brake ? 30 : 18, o.tailCol ? pxShade(o.tailCol, o.brake ? .3 : 0) : o.brake ? "#ff5a48" : "#e8352c"); if (o.brake) lamp(p, 8, 16, o.tailCol ? pxShade(o.tailCol, .75) : "#ffd9d0"); });
  if (o.reverse){ glow(rev, "rgba(240,246,255,.34)", 26); lamp(rev, 14, 14, "#f6faff"); }
  c.globalAlpha = ga * sig; if (sig) for (const n of ["right", "left"]) if (o.hazard || (n === "right") === (o.signal > 0)) ind[n].forEach((p, i) => { if (n === "left" && (i ? !back : !front)) return; glow(p, "rgba(255,160,30,.40)", 38); lamp(p, 30, 18, "#ffa51f"); lamp(p, 14, 10, "#fff0c0"); }); c.globalAlpha = ga;
  if (s.police && o.police !== 0){ const fl = Math.floor((o.time || 0) * 4) % 2 === 0, lp = [at(411, s.police[1] + 10, 56), at(411, s.police[1] + 10, -56)], w = Math.round(52 * k), h = Math.max(2, Math.round(20 * k)); [["#ff3b30", "#7a1414", "rgba(255,60,50,.14)"], ["#3b82f6", "#173a7a", "rgba(60,120,255,.14)"]].forEach((q, i) => { const on = fl === !i, p = lp[i]; c.fillStyle = on ? q[0] : q[1]; c.fillRect(Math.round(p[0] - w / 2), Math.round(p[1] - h / 2), w, h); if (on) glow(p, q[2], 90); }); }
  c.restore();
  /* o.bare leaves the wheels to the caller (the Looks screen takes them off and puts them on); out.wheels says how to draw each one */
  if (!o.bare && !(own && o.own.a >= 1)) r.wheels.forEach((w, i) => { const heat = o.brakeHeat ? o.brakeHeat[i] : 0, sp = i ? spF : spR, st = i ? clamp(Math.cos(a.o.turn + clamp(o.steer || 0, -1, 1) * .38) / Math.max(.3, Math.cos(a.o.turn)), .55, 1.12) : 1;      /* a steered front wheel shows more of its side, or less */ const off = sag && sag.i === i; c.save(); c.translate(px + Math.round(w[0]), py + Math.round(w[1] + (off ? wr * (w[2] || 1) * smDrop(o.flat, sag.rr, sp.rot) : 0))); c.transform(Math.max(.2, r.sq * st), r.slope * r.sq, 0, 1, 0, 0);
    if (off) PX_BARE = smDead(o.flat, sp.rot);
    pxDrawWheel(c, 0, 0, Math.max(2, Math.round(wr * (w[2] || 1))), sp.rot, wk, rim, cal, sp.smear, heat, 1, i, o.rimSize, o.brk); if (s.pro && wr > 7) pxWheelDepth(c, Math.max(2, Math.round(wr * (w[2] || 1))), (PX_RIMS[wk] || PX_RIMS.five).rr * (o.rimSize || 1)); PX_BARE = 0; { const g = o.ground === undefined ? 1 : o.ground; if (off) pxTread(c, 0, wr * (w[2] || 1) * (1 - smDrop(o.flat, sag.rr, sp.rot)), wr * (sag.soft ? 1.12 : .34), g); else pxTread(c, 0, wr * (w[2] || 1), wr, g); }
    if (dirt > .1){ c.globalAlpha = dirt * .55; pxDisc(c, 0, 0, Math.round(wr * (off && !sag.soft ? sag.rr : .96)), "#5f4a31"); }
    if (heat > .02){ c.globalAlpha = 1; const h = Math.min(1, heat), dk = o.night ? 1 : .55; [[1.30, .05], [1.14, .06], [.98, .07], [.80, .08], [.62, .09]].forEach(q => pxDisc(c, 0, 0, Math.round(wr * q[0]), "rgba(255," + Math.round(60 + 90 * h) + ",24," + (q[1] * dk * Math.min(1, h * 2.2)).toFixed(3) + ")")); }
    c.restore(); });
  if (own && o.own.a < 1){ c.save(); if (sag) c.transform(1, sag.m, 0, 1, 0, -sag.m * sag.x); o.own.draw(c, own, o.own.a); c.restore(); }      /* own: another picture of this very car, with its doors open (99x), melting in over this one */
  fire(2); c.restore();
  const nose = at(1000, B[1], 0), tail = at(0, s.sill, hT), roofU = s.cab ? (s.cab.rs + s.cab.ws) / 2 : 400;
  const out = { noseX:nose[0], tailX:tail[0], roofY:at(roofU, P3.surf(s, roofU), 0)[1] + bob, beltY:gy - (gy - nose[1]) / .72, exY:tail[1], wxF:px + r.wheels[1][0], wxR:px + r.wheels[0][0], wy:gy - wr,
    lamps:[at(B[0], B[1], B[2]), at(B[0], B[1], -B[2])].slice(0, front ? 2 : 0).filter((p, i) => !dead[i]).map(p => [p[0], p[1] + bob]), ex:tips.filter(q => !q.off).map(q => [q.p[0], q.p[1] + bob, q.u[0], q.u[1]]), stops:stop.slice(0, back ? 2 : 1).filter((p, i) => !deadT[i]).map(p => [p[0], p[1] + bob]), cab:(p => [p[0], p[1] + bob])(at(s.cab ? (s.cab.rs + s.cab.ws) / 2 : 450, s.cab ? s.cab.belt + 26 : B[1] + 40, hw * .5)), ind:{ right:ind.right.map(p => [p[0], p[1] + bob]), left:ind.left.map(p => [p[0], p[1] + bob]) }, rev:[rev[0], rev[1] + bob], tail:[at(6, tY, hT)[0], at(6, tY, hT)[1] + bob], bar:s.police && o.police !== 0 ? [56, -56].map(Z => { const p = at(411, s.police[1] + 10, Z); return [p[0], p[1] + bob]; }) : [] };
  if (o.bare) out.side = Array.from({ length:11 }, (_, i) => [0, 1].map(h => { const X = i * 100, p = at(X, s.sill + h * (P3.T(s, "sh", X) - s.sill), P3.T(s, "hw", X)); return [p[0], p[1] + bob]; }));   /* where the side of the body is: every 100 units, at the sill and at the window line */
  if (o.bare) out.wheels = r.wheels.map((w, i) => ({ x:px + Math.round(w[0]), y:py + Math.round(w[1] + (sag && sag.i === i ? wr * (w[2] || 1) * smDrop(o.flat, sag.rr, (i ? spF : spR).rot) : 0)), r:wr * (w[2] || 1), sq:Math.max(.2, r.sq), sl:r.slope * r.sq, kind:wk, rim, cal, size:o.rimSize || 1, brk:o.brk, front:i, rr:(PX_RIMS[wk] || PX_RIMS.five).rr * (o.rimSize || 1), pro:s.pro, dirt, flat:sag && sag.i === i ? o.flat : null }));
  if (fit === 1) return out;
  const X = v => cx + (v - cx) * fit, Y = v => gy + (v - gy) * fit, P = p => Array.isArray(p[0]) ? p.map(P) : p.length ? [X(p[0]), Y(p[1]), ...p.slice(2)] : p;
  for (const n in out) out[n] = n === "ind" ? { right:P(out.ind.right), left:P(out.ind.left) } : Array.isArray(out[n]) ? P(out[n]) : /X$|^wx/.test(n) ? X(out[n]) : Y(out[n]);
  return out;
}
/* how far the picture reaches around a car drawn at x with length 1: left, right, height */
const P3_BOX = new Map();
function pxSolidBox(style, o, yaw){
  const a = pxSolidAsk(style, "#808080", 120, Object.assign({}, o, { yaw:yaw || 0, dirt:0, damage:0 })); a.o.finish = ""; a.o.bare = 1; const key = style + "|" + a.o.kitKey + "|" + a.o.turn.toFixed(2); let b = P3_BOX.get(key); if (b) return b;
  const r = P3.render(a.s, a.color, 120, a.o), w = r.cv.width, h = r.cv.height, d = r.cv.getContext("2d").getImageData(0, 0, w, h).data; let x0 = w, x1 = 0, y0 = h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40){ if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; }
  const px = 120 * (a.s.ax[0] + a.s.ax[1]) / 2000 - (r.wheels[0][0] + r.wheels[1][0]) / 2, ground = a.s.r * .06 * ((r.wheels[0][2] || 1) + (r.wheels[1][2] || 1)) + (r.wheels[0][1] + r.wheels[1][1]) / 2;
  b = { l:(px + x0) / 120, r:(px + x1 + 1) / 120, h:(ground - y0) / 120 }; if (P3_BOX.size > 300) P3_BOX.clear(); P3_BOX.set(key, b); return b;
}
/* the biggest length that fits a W by H space, and the x that centres it.
   With a yaw, the length also fits the car turned either way, so it keeps its size while it turns. */
function pxSolidFit(style, o, W, H, most, yaw){
  let L = most || 1e9; for (const y of yaw === undefined ? [0] : [0, -.56, .5]){ const q = pxSolidBox(style, o, y); L = Math.min(L, W / (q.r - q.l), H / q.h); }
  const b = pxSolidBox(style, o, yaw); return { L, off:-(b.l + b.r) / 2 * L, b };
}
