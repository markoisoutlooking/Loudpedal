  /* ---------- from here on, draw at the finer pixel size ---------- */
  { const T = c.getTransform(), W = VW * fine, H = VH * fine, ox = straight ? Math.round((RW - W) / 2) : 0, oy = straight ? Math.round((RH - H) / 2) : 0; c.restore();
    c = (straight ? road : PX.hi).getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false;
    if (straight){ c.fillStyle = indoor ? "#14161c" : pal.sky[0]; if (onDyno) c.fillRect(0, 0, RW, RH); else { if (W < RW){ c.fillRect(0, 0, ox, RH); c.fillRect(ox + W, 0, RW - ox - W, RH); } if (H < RH){ c.fillRect(0, 0, RW, oy); c.fillRect(0, oy + H, RW, RH - oy - H); } } }      /* only the rim that the world leaves open */
    /* on foot the camera steps closer (99x): the place is the same picture, seen larger round you, and from here on every length is larger, so cars and people keep their fine pixels */
    const near = !isHome && !onDyno && window.ONFOOT ? ONFOOT.zoom : 1; let nx = 0, ny = 0; if (window.ONFOOT) ONFOOT.place = (x, y) => [(x / wq - nx) * near, (y / wq - ny) * near];
    if (near > 1.001){ const k = ONFOOT.closer, px = playerX + (VW * .47 - playerX) * k, py = roadY0 + (VH * .67 - roadY0) * k, sc = PX.cv.width / VW; nx = clamp(playerX - px / near, 0, VW - VW / near); ny = clamp(roadY0 - py / near, 0, VH - VH / near); /* first in whole steps with hard edges, then the rest of the way: the place keeps its pixels and none is wider than its neighbor */
      const m = Math.max(2, Math.round(fine * near / sc)), x0 = Math.floor(nx * sc), y0 = Math.floor(ny * sc), w0 = Math.min(PX.cv.width - x0, Math.ceil(VW / near * sc) + 2), h0 = Math.min(PX.cv.height - y0, Math.ceil(VH / near * sc) + 2), mag = PX.mag || (PX.mag = document.createElement("canvas")); if (mag.width < w0 * m || mag.height < h0 * m){ mag.width = w0 * m; mag.height = h0 * m; }
      const g = mag.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(PX.cv, x0, y0, w0, h0, 0, 0, w0 * m, h0 * m); c.imageSmoothingEnabled = true; c.drawImage(mag, (nx * sc - x0) * m, (ny * sc - y0) * m, VW / near * sc * m, VH / near * sc * m, ox, oy, W, H); c.imageSmoothingEnabled = false;
      ppm *= near; lanePx *= near; zoom *= near; roadTopOff *= near; roadBotOff *= near; playerX = (playerX - nx) * near; roadY0 = (roadY0 - ny) * near; horizon = (horizon - ny) * near; pxlCloser(near, nx, ny); PXL.px = playerX; PXL.ppm = ppm; }
    else { PX.mag = null; if (!onDyno) c.drawImage(PX.cv, ox, oy, W, H); }
    /* at speed what is near the camera and off the road smears: the strip in front of the road and the verge behind it, drawn again a little further along. The lanes stay sharp */
    const fast = isHome || onDyno || PX.low || (PX.coarse || 0) > 1 ? 0 : clamp((Math.abs(S.speed || 0) - 31) / 34, 0, 1);
    if (fast > 0){ const hill = () => Math.max(...[0, .5, 1].map(u => Math.abs(groundAt(dist + (u * VW - playerX) / ppm) - roadY0))), dy = hill(), smear = (y0, y1, far, a) => { y0 = Math.max(0, Math.round(y0 * wq)); y1 = Math.min(PX.cv.height, Math.round(y1 * wq)); if (y1 - y0 < 2) return; const s = H / PX.cv.height; for (const d of [-1, 1.6]){ c.globalAlpha = a / (1 + Math.abs(d) * .35); c.drawImage(PX.cv, 0, y0, PX.cv.width, y1 - y0, ox + Math.round(d * far * fast) * fine, oy + y0 * s, W, (y1 - y0) * s); } c.globalAlpha = 1; };
      smear(roadY0 + roadBotOff + 5 + dy, VH, 13, .42 * fast); smear(roadY0 - roadTopOff - 13 - dy, roadY0 - roadTopOff - 2 - dy, 6, .30 * fast); }
    c.setTransform(fine, 0, 0, fine, ox, oy); c.save(); c.translate(T.e, T.f);
    if (onDyno){ dynoAt.VW = VW; dynoAt.VH = VH; dynoAt.fine = fine; dynoAt.up = dynoUp; dynoAt.y = roadY0; dynoBack(c, dynoAt); } }
  /* ---------- police, objects on the road ---------- */
  const onX = d => playerX + (d - dist) * ppm, yOf = (d, l) => Math.round((groundAt(d) + l * lanePx) * fine) / fine;      /* whole screen pixels, not whole map pixels: lane changes glide */
  function drawCops(nearSide){
    for (const o of PXA.all("cops")){
      if ((o.lat > (S.lat || 0) + 0.05) !== nearSide) continue;
      const Lc = COP_LEN * ppm * (1 + o.lat * 0.10), xc = onX(o.dist) - Lc / 2; if (xc + Lc < -30 || xc > VW + 30) continue;
      const yc = yOf(o.dist, o.lat), w = o.wreck, A = PXA.of(o, COP_LEN);
      const un = COP_UNITS[o.unit] || COP_UNITS.patrol, cr = pxCarFine(c, xc, yc, Lc, un.style, un.color, { fade:A.fade, grow:A.grow, spin:o.ref || o, wheelRot:o.dist / 0.33, brake:o.brake, time:(S.time || now) + o.phase, night, lights:!w, speed:o.speed, seed:5, lenM:COP_LEN, police:w ? 0 : 1,
        yaw:Math.sin(o.yaw) * (w ? 1.1 : 1), damage:100 - o.hp / (o.hpMax || 100) * 100, hurt:(o.ref || o)._burnt ? BURN.look(o.ref || o, 4) : (o.ref || o)._burn ? BURN.soon(o.ref || o, Lc, un.style, un.color, { yaw:Math.sin(o.yaw) * (w ? 1.1 : 1), damage:100 - o.hp / (o.hpMax || 100) * 100 }, BURN.look(o.ref || o, 4)) : window.DENT ? DENT.by(o.ref || o, 100 - o.hp / (o.hpMax || 100) * 100) : undefined, wheelKind:"steelie", rim:"#8b95a2" });
      if (un.style !== "police" && A.fade > .6) rlLightbar(c, cr, Lc, now + o.phase, !w, un.style === "muscle");
      if (!w && S.chase && A.fade > .6){ const fl = Math.floor(now * 5 + o.phase) % 2; c.globalAlpha = night ? 0.20 : 0.10; pxDisc(c, xc + Lc * 0.41, yc - Lc * 0.30, Math.round(15 * zoom), fl ? "#ff3a30" : "#3c78ff"); c.globalAlpha = 1; }
      if (w && !(window.BURN && (o.ref || o)._burn) && Math.random() < 0.4) PX.parts.push({ x:xc + Lc * 0.8, y:yc - Lc * 0.2, vx:-6, vy:-22, life:1.1, max:1.1, col:"rgba(70,72,80,", size:5 });
    }
  }
  function drawThings(nearSide){
    const u = ppm / 24, R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
    for (const o of S.things){
      if (window.STUFF && STUFF.thing(c, o, nearSide, rlEnv)) continue;
      if (rlThing(c, o, nearSide, rlEnv)) continue;
      if (o.gone || (o.lat > (S.lat || 0) + 0.05) !== nearSide) continue;
      const x = onX(o.dist); if (x < -120 || x > VW + 120) continue;
      const g = yOf(o.dist, o.lat), y = g - (o.y || 0) * ppm * 0.5, k = o.kind, Lp = Math.round(4.8 * ppm * (1 + o.lat * 0.10)), A = PXA.of(o, 4.8);
      if (k === "block" || k === "copside"){ pxCarFine(c, Math.round(x - Lp / 2), Math.round(y), Lp, "police", "#20242c", { spin:o, fade:A.fade, grow:A.grow, time:(S.time || now) + o.dist, night, lights:true, speed:0, seed:5, lenM:4.9, yaw:o.yaw || 0, police:k === "block" || S.chase ? 1 : 0, hurt:o._hurt, wheelKind:"steelie", rim:"#8b95a2" }); }
      else if (k === "broken"){ pxCarFine(c, Math.round(x - Lp / 2), Math.round(y), Lp, o.style, o.color, { spin:o, hurt:o._hurt, fade:A.fade, grow:A.grow, time:S.time || now, hazard:true, night, speed:0, seed:9, lenM:4.7 }); if (!o.hit && Math.random() < 0.25) PX.parts.push({ x:x + Lp * 0.36, y:y - Lp * 0.18, vx:-2, vy:-20, life:1.2, max:1.2, col:"rgba(210,214,220,", size:4 }); }
      else if (k === "cone"){ R(x - 6*u, y - 2*u, 12*u, 2*u, "#22252b"); for (let q = 0; q < 14; q++) R(x - (4.6 - q * 0.29) * u, y - (3 + q) * u, (9.2 - q * 0.58) * u, u + 1, q > 4 && q < 8 ? "#f4f2ec" : q < 2 ? "#c9521a" : "#f2691f"); }
      else if (k === "barrier"){ const w = 40*u; R(x - w/2 + 3*u, y - 22*u, 3*u, 22*u, "#5b6470"); R(x + w/2 - 6*u, y - 22*u, 3*u, 22*u, "#5b6470"); R(x - w/2, y - 24*u, w, 10*u, "#f4f2ec"); for (let q = 0; q < 5; q++) R(x - w/2 + q * 8*u, y - 24*u, 4*u, 10*u, "#e2382c"); if (Math.floor(now * 3) % 2){ R(x - w/2, y - 29*u, 5*u, 5*u, "#ffc82e"); } }
      else if (k === "crate"){ const w = 24*u; R(x - w/2, y - w*0.86, w, w*0.86, "#a4713d"); R(x - w/2, y - w*0.86, w, 2*u, "#c9925a"); R(x - w/2, y - 2*u, w, 2*u, "#6d4722"); R(x - w/2, y - w*0.5, w, 2*u, "#7d5329"); R(x - w/2, y - w*0.86, 2*u, w*0.86, "#7d5329"); R(x + w/2 - 2*u, y - w*0.86, 2*u, w*0.86, "#7d5329"); }
      else if (k === "tyre"){ pxDisc(c, x, y - 9*u, Math.round(9*u), "#14161a"); pxDisc(c, x, y - 9*u, Math.round(5*u), "#3a404a"); pxDisc(c, x, y - 9*u, Math.round(3*u), "#1c1f25"); }
      else if (k === "spikes"){ const h = 18 * (lanePx / 27) * 1.05; R(x - 9*u, g - h, 18*u, h + 3, "#1a1d23"); for (let q = 0; q < h; q += 4){ R(x - 7*u + (q >> 2 & 1) * 5*u, g - h + q, 2, 3, "#dfe6ee"); R(x + 2*u - (q >> 2 & 1) * 3*u, g - h + q + 1, 2, 3, "#aab4c0"); } }
      else if (k === "sheep"){ const hop = Math.abs(Math.sin(now * (o.fast ? 14 : 6) + o.phase)) * (o.fast ? 6 : 2) * u, yy = y - hop, s = Math.floor(now * (o.fast ? 12 : 5) + o.phase) % 2; R(x - 12*u, y - 1, 24*u, 2, "rgba(6,8,12,.3)"); R(x - 7*u + s*2*u, yy - 7*u, 2*u + 1, 7*u, "#2b2d33"); R(x + 5*u - s*2*u, yy - 7*u, 2*u + 1, 7*u, "#2b2d33"); pxDisc(c, x - 4*u, yy - 12*u, Math.round(7*u), "#dcdcd2"); pxDisc(c, x + 3*u, yy - 12*u, Math.round(7*u), "#dcdcd2"); pxDisc(c, x - 1*u, yy - 15*u, Math.round(6*u), "#f6f5ee"); R(x + 8*u, yy - 18*u, 7*u, 8*u, "#33353c"); R(x + 12*u, yy - 16*u, 2*u, 2*u, "#f6f5ee"); }
    }
  }
  /* people crossing: the same S.peds the physics fines you for */
  const rlEnv = { VW, VH, ppm, lanePx, playerX, dist, now, night, onX, yOf, roadY0, horizon, ground:groundAt, heroLat:S.lat || 0 };
  function drawPeds(nearSide){
    const u = ppm * 1.72 / 26, SK = ["#e8b98f","#b57a52","#7d5138","#f0cba6"], PT = ["#27313f","#3b3a36","#4a4038","#2f3e55"];
    for (const p of S.peds){
      if ((p.lat > (S.lat || 0) + 0.05) !== nearSide) continue;
      const x = onX(p.dist); if (x < -20 || x > VW + 20) continue;
      const g = yOf(p.dist, p.lat), s = u * (1 + p.lat * 0.10), i = Math.floor(p.phase * 7) % 4, walk = p.state === "cross", run = walk && Math.abs(p.dist - S.distance) < 26;
      if (window.LIFE && LIFE.ped && LIFE.ped(c, x, g, p, ppm * (1 + p.lat * 0.10), rlEnv, run)) continue;
      const k = walk ? Math.sin((S.time || now) * (run ? 17 : 8) + p.phase) : 0, bob = Math.abs(k) * s, X = Math.round(x);
      const R = (dx, up, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(X + dx * s), Math.round(g - up * s - bob), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s))); };
      c.fillStyle = "rgba(6,8,12,.34)"; c.fillRect(Math.round(X - 5 * s), g - 1, Math.round(10 * s), 2);
      if (window.FOLK){ FOLK.mini(R, p.look || (p.look = FOLK.of(Math.floor(p.phase * 7919))), k, walk ? (p.to || 0) < p.lat : p.lat > 0, { wet:WEA.rain > .07 + pxHash(p.phase * 3) * .16, cold:WEA.cover() > .3 }); continue; }
      R(-4.6, 19.6, 9.2, 11, "#10131a"); R(-3.1, 26.6, 6.2, 7.4, "#10131a");                              /* dark rim, so they read on asphalt */
      R(-3.4 + k * 1.6, 10, 3, 10 - Math.max(0, k) * 2, PT[i]); R(0.4 - k * 1.6, 10, 3, 10 - Math.max(0, -k) * 2, PT[i]);
      R(-3.8, 19, 7.6, 9.6, p.color); R(-3.8, 19, 7.6, 1.4, "rgba(255,255,255,.32)"); R(-3.8, 11, 7.6, 1.6, "rgba(0,0,0,.28)");
      R(-5.4, 18 + k, 1.9, 7, p.color); R(3.6, 18 - k, 1.9, 7, p.color); R(-5.4, 11.4 + k, 1.9, 1.7, SK[i]); R(3.6, 11.4 - k, 1.9, 1.7, SK[i]);
      R(-2.4, 25.4, 4.8, 6, SK[(i + (p.color.charCodeAt(1) & 1)) % 4]); R(-2.8, 26.4, 5.6, 2.6, ["#2a1d16","#5b3a22","#191a1f","#8a6a3a"][(i * 3 + 1) % 4]);
    }
  }
  /* ---------- traffic (far lane first) ---------- */
  const blinkT = S.time || now;
  const still = (PX.late || []).map(q => ({ lat:q[5], pic:q })), wreck = window.RESCUE && !isHome && RESCUE.wreck(); if (wreck) still.push(wreck);      /* what stands still is sorted in with what drives */
  const outside = window.ONFOOT && ONFOOT.on && !isHome && !onDyno ? ONFOOT : null; rlEnv.dt = dt; if (outside){ outside.env = rlEnv; outside.sees(ppm, lanePx); }      /* you got out (99x): your car stands in its place among the others */
  const sorted = PXA.all("traffic").concat(still, outside ? [{ mine:1, lat:outside.car.lat, dist:outside.car.dist }] : []).sort((a, b) => (a.lat || 0) - (b.lat || 0));
  const heroLat = S.lat || 0;
  if (S.mode === "fire" && S.incidentDist && !isHome && !onDyno){ const fx = onX(S.incidentDist), hk = Math.min(ppm * 11 / 132, (yOf(S.incidentDist, 0) - roadTopOff) / 116); if (fx > -90 * hk && fx < VW + 90 * hk) PXFIRE.house(c, fx, yOf(S.incidentDist, 0) - roadTopOff - 3, hk, now, 1 - (S.fireOut || 0) / 4.5, night, S.spraying && S.sprayLeft > 0 && Math.abs(S.distance - S.incidentDist) < 40); }
  smMarks(c, rlEnv); if (window.BURN && !isHome && !onDyno) BURN.ground(c, rlEnv); if (window.STRIP && !isHome && !onDyno) STRIP.back(c, rlEnv, roadTopOff, roadBotOff); drawThings(false); drawPeds(false);
  if (window.LIFE && !isHome && !onDyno){ rlEnv.top = roadTopOff; rlEnv.bot = roadBotOff; LIFE.road(c, rlEnv, "back", null); }
  if (window.CREWS && !isHome && !onDyno){ rlEnv.top = roadTopOff; rlEnv.bot = roadBotOff; CREWS.road(c, rlEnv, false); if (window.PASS) PASS.draw(c, rlEnv, false); }
  const drawTraffic = nearSide => { for (const t of sorted){
    if (((t.lat || 0) > heroLat + (t.mine ? 0.35 : 0.05)) !== nearSide) continue;
    if (t.mine){ outside.draw(c, rlEnv); continue; }
    if (t.pic){ const [cv, x, y, ax, ay, , up = 1] = t.pic, z = outside ? outside.zoom : 1, p = outside ? outside.place(x, y) : [x / wq, y / wq]; c.drawImage(cv, p[0] - ax / fine * z, p[1] - ay * up / fine * z, cv.width / fine * z, cv.height * up / fine * z); continue; }
    const rel = t.dist - dist;
    if (rel < -30 || rel > 900) continue;
    const look = { finish:t.finish, dirt:t.dirt, spoiler:t.spoiler, roofCargo:t.roofCargo };
    if (rel > 245){ pxSolidAhead((t.len || 4.6) * ppm * (1 + (t.lat || 0) * 0.10), t.style || "sedan", t.color || "#94a3b8", look); continue; }
    const laneScale = 1 + (t.lat || 0) * 0.10;
    const lenM = t.len || 4.6;
    const L = lenM * ppm * laneScale;
    const x = playerX + rel * ppm - L / 2;
    if (x + L < -20 || x > VW + 20){ pxSolidAhead(L, t.style || "sedan", t.color || "#94a3b8", look); continue; }
    const gy = groundAt(t.dist) + (t.lat || 0) * lanePx, A = PXA.of(t, lenM);
    pxCarFine(c, x, gy, L, t.style || "sedan", t.color || "#94a3b8", { fade:A.fade, grow:A.grow,
      spin: t.ref || t, wheelRot: t.dist / 0.33 + (t.phase || 0), brake: !!t.brakeLight,
      signal: t.signal || 0, hazard: !!t.hazard, blink: BLINK.car(t), time: blinkT, night,
      lights: night || cond === "storm" || cond === "fog" || cond === "sunset" || Math.max(WEA.gloom, WEA.dust * 1.6) > .35 + pxHash((t.phase || 0) * 7) * .5,      /* one driver after the other */
      finish: t.finish, dirt: t.dirt, spoiler: t.spoiler, roofCargo: t.roofCargo,
      yaw: (t.yaw || 0) * 1.1, lenM, hurt: (t.ref || t)._burnt ? BURN.look(t.ref || t, 3) : (t.ref || t)._burn ? BURN.soon(t.ref || t, L, t.style || "sedan", t.color || "#94a3b8", Object.assign({ yaw:(t.yaw || 0) * 1.1 }, look), BURN.look(t.ref || t, 3)) : (t.ref || t)._hurt, damage: t.dmg || 0, speed: t.speed, seed: (t.phase || 0) * 10, wet: WEA.wet > .35,
      brakeHeat: pxCarHeat(t.ref || t, !!t.brakeLight, Math.abs(t.speed || 0))
    });
  }
  };
  drawTraffic(false);
  /* race rivals: tandem, touge, pink slip, AI race */
  const drawRivals = nearSide => { for (const o of S.rival ? [...(S.opponents || []), S.rival] : S.opponents || []){
    if (((o.lat || 0) > heroLat + 0.05) !== nearSide) continue;
    const rel = o.dist - dist; if (rel < -40 || rel > 245) continue;
    const lenO = o.len || 4.6, Lo = lenO * ppm * (1 + (o.lat || 0) * 0.10), xo = playerX + rel * ppm - Lo / 2;
    if (xo + Lo < -20 || xo > VW + 20) continue;
    const gyo = yOf(o.dist, o.lat || 0), A = PXA.of(o, lenO);
    pxCarFine(c, xo, gyo, Lo, o.style || o.body || "jdm", o.color || "#e5e7eb", { fade:A.fade, grow:A.grow,
      spin: o.ref || o, wheelRot: o.dist / 0.33, time: blinkT, night, lights: night, speed: o.speed, seed: 3, lenM: lenO, hurt:(o.ref || o)._hurt,
      yaw: S.mode === "tandem" ? Math.sin(o.dist * 0.03) * 0.55 : (o.yaw || 0) });
    const tag = o.name || "", up = Math.round(Lo * (/^(superbike|endurance|fighter|cruiser|bagger|chopper|adventure|supermoto)$/.test(o.style) ? .72 : .42)); if (tag){ c.font = "bold 9px sans-serif"; c.textBaseline = "alphabetic"; const tw = c.measureText(tag).width;
      c.fillStyle = "rgba(16,19,25,.8)"; c.fillRect(Math.round(xo + Lo / 2 - tw / 2) - 4, gyo - up - 11, Math.round(tw) + 8, 12);
      c.fillStyle = "#ffc82e"; c.fillText(tag, Math.round(xo + Lo / 2 - tw / 2), gyo - up - 2); }
  }
  };
  drawRivals(false); drawCops(false); rlMovers(c, false, rlEnv); if (window.BURN && !isHome && !onDyno) BURN.near(c, rlEnv, false); rsDraw(c, false, rlEnv);
  /* ghost opponent (drag) */
  if (S.ghostDist && Math.abs(S.ghostDist - dist) < 160 && S.mode === "drag" && !(window.STRIP && STRIP.state.foe)){
    c.globalAlpha = 0.4;
    const gb = BODIES[S.bodyIdx], gL = Math.round(gb.len * ppm * 0.94);
    pxCarFine(c, Math.round(playerX + (S.ghostDist - dist) * ppm - gL / 2), Math.round(roadY0 - 0.66 * lanePx), gL, gb.style, "#9fd3e8", { spin: ghostSpin, lenM: gb.len, wheelRot: S.ghostDist / 0.33, time: blinkT, night });
    c.globalAlpha = 1;
  }
  /* ---------- hero car ---------- */
  const body = BODIES[S.bodyIdx];
  let heroL = body.len * ppm * (1 + (S.lat || 0) * 0.10);
  const homeBox = isHome && pxSolidBox(body.style, {});
  if (isHome) heroL = Math.min(heroL, homeFit.h * VH / homeBox.h, RW / fitScale * homeFit.w * 0.96 / Math.max(1, homeBox.r - homeBox.l));   /* tall and long cars shrink to fit */
  const heroGY = roadY0 + (S.lat || 0) * lanePx - (S.airY || 0) * ppm * 0.7;
  const slope = (pxElev(dist + 3) - pxElev(dist - 3)) / 6;
  const feel = isHome ? { y:0, pitch:0 } : FEEL.body(), jolt = RUSH.body(), accelPitch = clamp((S.pitch || 0) * 1.25 + feel.pitch + jolt.pitch + (onDyno ? Math.round(DYR.load * 2) * 0.007 : 0), -0.034, 0.052);   /* nose lifts on power, dips on the brakes */
  const lean = onBike() ? 0 : clamp((S.roll || 0) * .8, -.07, .085) * ppm;      /* the body leans out of the turn on its springs, each car by its own (35): the side towards you sinks or comes up */
  const heave = Math.round(clamp(Math.abs(S.pitch || 0) / 0.024, 0, 1) * 2) / 2;
  const lowBounce = body.style === "lowrider" && S.hydraulicsOn ? Math.round(Math.abs(Math.sin(now * 2.4)) * 2.5) : 0;
  PX.dark = night || cond === "storm" || cond === "fog" || cond === "sunset" || Math.max(WEA.gloom, WEA.dust * 1.6) > .55; const beams = headlightsOn(PX.dark);
  if (S.railSparks && S.railSparks.length){                         /* bodywork rubbing on a railing: far side behind the car, near side below it */
    const st = S.uiPaused ? 0 : dt; S.railSparks = S.railSparks.filter(q => (q.t += st) < q.life);
    for (const q of S.railSparks){ const k = q.t / q.life, x = onX(q.at + q.vx * q.t), y = roadY0 + q.lat * lanePx - (q.side < 0 ? q.h + 2 : 1) - q.vy * q.t + 70 * q.t * q.t; c.fillStyle = k < 0.4 ? "#fff3c0" : k < 0.75 ? "#ffb52e" : "#e2641e"; c.fillRect(Math.round(x), Math.round(y), k < 0.5 ? 2 : 1, 1); }
  }
  const heroX = S.carGone && !isHome && !onDyno ? -9e3 : playerX + (HF ? HF.hero.dx * VW : 0);      /* carGone: you took the car to a place, the road is empty there (99v0) */
  if (!isHome && !onDyno) RUSH.back(c, rlEnv);
  if (HF) HF.back({ c, VW, VH, ppm, fine, playerX, heroX, gy:heroGY, L:heroL, fit:homeFit, RW, fitScale, now, night, dist, spd:S.speed });
  if (window.STRIP && !isHome && !onDyno) STRIP.mid(c, rlEnv);
  const lift = S.help ? S.help.lift * 0.075 : window.STRIP ? STRIP.lift : 0, liftX = playerX - heroL * 0.3;      /* nose up behind the tow truck, turning about the rear wheels */
  if (lift){ c.save(); c.transform(1, -lift, 0, 1, 0, lift * liftX); }
  smFx.draw(c, rlEnv, false);
  if (!isHome && !onDyno) wetFx.draw(c, rlEnv, false);
  if (window.PLACE_ROAD && !isHome && !onDyno) PLACE_ROAD.draw(c, rlEnv, false);
  const tilt = isHome || onDyno || S.wreck ? 0 : JUMP.rot, tc = Math.cos(tilt), ts = -Math.sin(tilt), turned = (x, y) => [playerX + (x - playerX) * tc - (y - heroGY) * ts, heroGY + (x - playerX) * ts + (y - heroGY) * tc];      /* nose up on a ramp, nose down on the way back (35b) */
  if (tilt){ c.save(); c.translate(playerX, heroGY); c.rotate(-tilt); c.translate(-playerX, -heroGY); c.imageSmoothingEnabled = true; }
  const heroBig = !S.wreck && !isHome && !onDyno && S.pull && S.pull.big;                 /* nose or tail towards you: driving out of a place, or in */
  const inRoom = heroBig && window.PLACE_ROAD && PLACE_ROAD.within(c, rlEnv);
  const hero = S.wreck || heroBig ? smWreck(c, heroX, heroGY, heroBig ? heroL : body.len * ppm, S.wreck || heroBig, rlEnv) : pxCarFine(c, Math.round(heroX - heroL * (isHome ? (homeBox.l + homeBox.r) / 2 : 0.5)), heroGY, heroL,
    body.style, S.look.paint, Object.assign(LOOKS.opts(S.look, S.bodyIdx), { ground:(S.airY || 0) > .05 && !isHome ? 0 : undefined,
      spin: S, driver: !onBike() && DRV.inside(), rider: window.SITE && SITE.out ? false : undefined, wheelRot: (onDyno ? S.dynoDist : dist) / 0.33, flat:SMASH.tire(), wheelspin: onDyno || S.uiPaused || (S.throttle || 0) < 0.3 || (S.slip || 0) < 0.3 ? 0 : S.slip, drive: S.drivetrain,
      locked: onDyno ? (onBike() ? "f" : S.drivetrain === "awd" ? "" : S.drivetrain === "fwd" ? "r" : "f") : Math.abs(S.speed) < 2 ? "" : S.handbrake ? "r" : !absNow() && (S.brake || 0) > 0.85 && (S.slip || 0) > 0.6 ? "f" : "", brake: (S.brake || 0) > 0.08,
      signal: S.signal || 0, hazard: !!S.hazard, blink: BLINK.me(),
      reverse: effGear() < 0, time: blinkT, night,
      lights: beams,
      speed: onDyno ? S.dynoV : S.speed, seed: 7, wet: WEA.wet > .35,
      plume: true, flame: (S.flameUntil || 0) > (S.time || 0) && !!BACKFIRE[eng().id],
      damage: S.damage || 0, dirt: S.dirtLevel || 0,
      pitch: accelPitch + (HF ? HF.hero.pitch : 0) + (window.BURN && !isHome ? BURN.kick() : 0), slopePitch: -slope * 0.5,
      bounce: heave + (isHome || onDyno ? 0 : JUMP.sink * ppm) + feel.y + jolt.y + (S.hop || 0) * ppm + (window.LIFE && !isHome ? LIFE.dip : 0) + (window.BURN && !isHome ? BURN.hop(ppm) : 0) - lowBounce + lean + (onDyno ? Math.sin(now * 43) * DYR.load * 0.5 : 0), yaw: S.airborne ? 0 : (S.yaw || 0) + (S.burnSwing || 0), steer: S.steer || 0, lenM: body.len, brakeHeat: [pxHeatOf(S.brakeTempR || 0), pxHeatOf(S.brakeTemp || 0)]
    }));
  if (inRoom) c.restore();
  if ((S.workCar === "ambulance" || S.workCar === "fire") && !S.wreck && !isHome && !onDyno) workMarks(c, hero, heroL, S.workCar, now, S.airborne ? 0 : (S.yaw || 0));
  if (window.LIFE && !isHome && !onDyno && !S.wreck) LIFE.road(c, rlEnv, "car", hero);
  if (window.BURN){ if (!isHome) BURN.hero(c, hero, heroL, now, onDyno ? 0 : S.speed, rlEnv, heroGY); if (onDyno) BURN.near(c, rlEnv, true); } else if (S.engineFire && !S.wreck && !isHome) PXFIRE.engine(c, hero, heroL, now, onDyno ? 0 : S.speed);      /* 61o2, 99h2 */
  if (tilt){ c.restore(); if (hero.ex) hero.ex = hero.ex.map(q => { const p = turned(q[0], q[1]); return [p[0], p[1], q[2] * tc - q[3] * ts, q[2] * ts + q[3] * tc]; }); }
  if (S.mode === "fire" && S.incidentDist && S.spraying && S.sprayLeft > 0 && Math.abs(S.speed) < 1.2 && Math.abs(S.distance - S.incidentDist) < 40){ const fx = onX(S.incidentDist), fy = yOf(S.incidentDist, 0) - roadTopOff, hk = Math.min(ppm * 11 / 132, (yOf(S.incidentDist, 0) - roadTopOff) / 116); PXFIRE.jet(c, hero.tailX + (hero.noseX - hero.tailX) * (fx > heroX ? .60 : .22), hero.roofY - heroL * .035, fx, fy - 38 * hk, now, Math.max(1, Math.round(heroL / 190))); }
  if (window.PLACE_ROAD && !isHome && !onDyno) PLACE_ROAD.draw(c, rlEnv, true);
  if (outside) outside.person(c, rlEnv);
  if (onDyno) dynoFront(c, dynoAt, hero);
  if (HF) HF.front(c);
  if (lift) c.restore();
  /* headlight beam: a soft dithered cone on the road ahead */
  const noLamp = P3D.mine(), lampsOn = 2 - noLamp[0] - noLamp[1];
  const beamYaw = S.wreck ? S.wreck.yaw || 0 : heroBig ? heroBig.dir : S.yaw || 0;
  if (beams && lampsOn && !((S.wreck || heroBig) && ((S.wreck || heroBig).kind === "roll" || Math.cos(beamYaw) < .5)) && !(S.pull && S.pull.dark) && (night || cond === "fog" || WEA.gloom > 1.2 || WEA.dust > .4)){
    const bw = Math.round(92 * zoom + 40), cone = pxBeam(bw, Math.round(26 * zoom + 12), cond === "fog");
    const nose = turned(hero.noseX, heroGY - (heroGY - hero.beltY) * 0.72); c.save(); c.translate(Math.round(nose[0]), Math.round(nose[1])); if (tilt) c.rotate(-tilt);
    if (beamYaw) c.transform(Math.cos(beamYaw), Math.sin(beamYaw) * 0.17, 0, 1, 0, 0);
    c.globalAlpha = (cond === "fog" ? 0.8 : 0.30) * lampsOn / 2; c.drawImage(cone, 0, -Math.round(cone.height * 0.36)); c.restore();   /* only the haze in the air; the road is lit in 61j */
  }
  if (!isHome && !onDyno){ smFx.car(hero, rlEnv, heroGY, dt); smFx.draw(c, rlEnv, true); wetFx.step(hero, rlEnv, dt); }
  drawTraffic(true); drawRivals(true); drawCops(true); rlMovers(c, true, rlEnv); if (window.BURN && !isHome && !onDyno) BURN.near(c, rlEnv, true); rsDraw(c, true, rlEnv); drawThings(true); drawPeds(true); if (window.LIFE && !isHome && !onDyno) LIFE.road(c, rlEnv, "front", hero); rlFront(c, rlEnv); if (window.STRIP && !isHome && !onDyno) STRIP.front(c, rlEnv);
  if (window.CREWS && !isHome && !onDyno) { CREWS.road(c, rlEnv, true); if (window.PASS) PASS.draw(c, rlEnv, true); }
  if (!isHome && !onDyno) wetFx.draw(c, rlEnv, true);                /* water and mud in the air: 61p */
  pxSolidTick();
  if (!isHome && !onDyno && !S.uiPaused && !S.wreck && Math.abs(S.speed || 0) > 6 && !P3_NOW && !P3_JOBS.size && (window.__fpsNow || 60) > 40) smFx.ahead(body.len * ppm, 3);   /* get the crash pictures ready in spare moments */
  pxLaneTags(c, VW, VH, roadY0, lanePx, playerX, ppm);
  /* ---------- particles: smoke / spray / steam / exhaust puffs ---------- */
  const spawn = (x, y, vx, vy, life, col, size) => {
    if (PX.parts.length > 200) PX.parts.shift();
    PX.parts.push({ x, y, vx, vy, life, max: life, col, size });
  };
  /* smoke leaves from a real pipe end, the way the pipe points */
  const puff = (v, life, col, size) => { const e = hero.ex || []; if (!e.length) return; const [x, y, a, b] = e[Math.floor(Math.random() * e.length)], n = Math.hypot(a, b) || 1; if (!window.__upOpen && !window.__warmOn) PLUME.fume(v, life, col, size); };
  /* smoke from a fault: bigger, thicker, and it climbs so it shows above the road */
  const fume = (v, life, col, size) => { if ((hero.ex || []).length && !window.__upOpen && !window.__warmOn) PLUME.fume(v, life, col, size, true); };
  const spd = Math.abs(S.speed || 0);
  const rateHit = perSec => Math.random() < Math.min(1, perSec * dt);
  /* a warm engine in good health shows nothing at the pipe. What you see is a cold engine, cold air, or a fault */
  if (onDyno && !DYP.ready && S.dynoV > 12 && S.dynoTq > 0 && S.throttle > 0.5 && rateHit(6 + Math.min(26, S.dynoTq / 25))) for (const [i, x] of [hero.wxR, hero.wxF || hero.wxR].entries()) if (S.drivetrain === "awd" || (S.drivetrain === "fwd") === (i === 1)) spawn(x - 4, heroGY - 2, -26 - Math.random() * 22, -10 - Math.random() * 12, 0.8, "rgba(215,220,228,", 3);   /* tyres get hot on the rollers */
  if ((S.soot || 0) > .12 && rateHit(46 * S.soot)) fume(30 + 14 * S.soot, .75 + .5 * S.soot, S.soot > .7 ? "rgba(30,31,34," : "rgba(58,60,66,", 3 + Math.round(2 * S.soot));      /* a diesel with your foot down: more fuel than air for a moment (45c) */
  if (window.REAL && REAL.start) REAL.start.pipe(c, hero, { spawn, puff, fume, rate:rateHit });      /* breath and water of a cold engine, 97r1 */
  /* Smoke shows what is wrong with the engine and stops when that is fixed. Body damage makes none.
     thin white: cold. thick white: coolant leak or head gasket. blue: worn or broken pistons, or low oil. black: fouled plugs, a misfire or a blown engine. gray: worn or damaged. */
  const gas = S.throttle || 0, smokes = S.engineOn && !eng().electric;
  const gasket = smokes && window.partBad ? partBad("gasket") : 0, rings = smokes && window.partBad ? partBad("pistons") : 0;
  if (smokes && ((S.oilLevel ?? 1) < 0.35 || rings > 0.4) && !S.pistonBroken && rateHit(10 + 14 * gas)) fume(20, 1.2, "rgba(112,136,200,", 3);
  if (smokes && (S.coolantLow || gasket > 0.4) && rateHit(22 + 14 * gas)) fume(20, 1.7, "rgba(240,244,250,", 5);
  if (smokes && (S.plugFoul || 0) > 0.5 && rateHit((8 + 26 * gas) * S.plugFoul)) fume(26, 1.2, "rgba(24,24,28,", 3);
  if (smokes && !(window.BURN && (BURN.on || BURN.after())) && (S.time || 0) < (S.missUntil || 0) + 0.12 && rateHit(60)) fume(38, 1, "rgba(30,30,34,", 4);
  /* the puff when it fires, or nearly does (96c3) */
  const first = S.startPuff, since = first ? (S.time || 0) - first.at : -1;
  if (since >= 0 && since < 0.3 + 0.9 * first.k && !eng().electric && rateHit(50)) fume(30, 1.2 + 0.6 * first.k, { blue:"rgba(96,126,206,", white:"rgba(240,244,250,", black:"rgba(24,24,28,", cold:"rgba(222,230,240,", gray:"rgba(134,138,148," }[first.c], 3 + Math.round(3 * first.k));
  /* what the engine is doing right now: a short dark burst while it labours or a diesel waits for its turbo, a grey haze while it pings */
  if (smokes && !eng().rotary && gas > 0.5 && spd > 1){
    const late = eng().diesel && eng().turbo ? clamp(1 - (S.boost || 0) / eng().turbo.maxBoost, 0, 1) - 0.35 : 0;
    if (late > 0 && rateHit(44 * late * gas)) fume(26, 1, "rgba(26,26,30,", 5);
    else if ((S.lug || 0) > 0.3 && rateHit(20 * S.lug)) fume(18, 0.9, "rgba(150,153,160,", 4);
    if ((S.knock || 0) > 0.3 && rateHit(12 * S.knock)) puff(20, 0.7, "rgba(168,171,178,", 3);
  }
  if (S.engineOn && (S.cold || 0) > 0.15 && rateHit(26 * S.cold * (window.engineAmbient ? clamp(1 - engineAmbient() / 20, .2, 1) : .5))) puff(16, 1.1, "rgba(236,242,250,", 3);
  if (smokes && (S.hurt || 0) > 0.1 && rateHit((10 + 30 * gas) * S.hurt)) fume(20, 1.3, "rgba(134,138,148,", 3 + Math.round(2 * S.hurt));
  if (S.engineOn && S.pistonBroken && rateHit(26 + 20 * gas)) fume(24, 1.4, "rgba(96,126,206,", 5);
  if (S.engBlown && S.blowAt !== undefined && S.time >= S.blowAt && S.time - S.blowAt < 14){
    const hx = hero.noseX - heroL * 0.16, hy = hero.beltY - 4, t = S.time - S.blowAt;
    if (PX.blew !== S.blowAt && window.BURN) PX.blew = S.blowAt; if (PX.blew !== S.blowAt){ PX.blew = S.blowAt; for (let i = 0; i < 46; i++) spawn(hx, hy, (Math.random() - 0.4) * 190, -40 - Math.random() * 130, 0.5 + Math.random() * 0.9, ["rgba(255,196,64,","rgba(255,110,30,","rgba(40,42,48,","rgba(120,126,136,"][i % 4], 1 + i % 4); }
    if (!window.BURN && rateHit(46 * (1 - t / 15))) spawn(hx + Math.random() * 10, hy, -8, -30 - Math.random() * 22, 1.6, "rgba(38,40,46,", 6);
  }
  else if (!window.BURN && S.engBlown && !eng().electric && rateHit(9)) spawn(hero.noseX - heroL * 0.16 + Math.random() * 10, hero.beltY - 4, -6, -22 - Math.random() * 12, 1.5, "rgba(44,46,52,", 4);      /* it keeps smoldering until it is repaired */
  if (!window.BURN && (S.temp || 0) > 106 && rateHit((S.temp - 104) * 2.4))
    spawn(hero.noseX - heroL * 0.12, hero.beltY - 4, -8, -26 - Math.random() * 14, 1.1, "rgba(240,245,250,", 4);
  const rim = PXL.sun && (PXL.sun.low || PXL.dusk) ? PXL.sun.col : null;
  for (let i = PX.parts.length - 1; i >= 0; i--){
    const p = PX.parts[i]; p.life -= dt;
    if (p.life <= 0){ PX.parts.splice(i, 1); continue; }
    p.x += (p.vx - spd * ppm * 0.55) * dt; p.y += p.vy * dt; p.vy -= 6 * dt;
    const a = Math.max(0, p.life / p.max) * (p.thick || 0.55), s = p.size + (1 - p.life / p.max) * (p.grow || 7);
    c.fillStyle = p.col + a.toFixed(2) + ")";
    c.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), Math.round(s), Math.round(s * 0.75));
    /* 9: a low sun shines through thin smoke and steam: its edge towards the sun glows warm (PXL.sun, the one sun) */
    if (rim && s > 2.5 && parseInt(p.col.slice(5), 10) > 150){ c.fillStyle = "rgba(" + rim + "," + (a * .9).toFixed(2) + ")"; c.fillRect(Math.round(PXL.sun.u < .5 ? p.x - s / 2 : p.x + s / 2 - 1), Math.round(p.y - s / 2), 1, Math.max(1, Math.round(s * 0.6))); }
  }
  if (!onDyno && !window.__upOpen && !window.__warmOn) PLUME.frame(c, hero, heroL, dt, { spd:S.speed || 0, ppm, dark:PXL.n || 0 });      /* fumes, smoke and fire from the pipe: one cloud, 61r */
  /* brakes that have been worked too hard smoke, from the disc. The tires never do (the owner's rule) */
  if (!onDyno && !isHome && !S.wreck) [[hero.wxF, S.brakeTemp], [hero.wxR, S.brakeTempR]].forEach(q => { const h = pxHeatOf(q[1] || 0); if (q[0] && h > .12 && rateHit(5 + 16 * Math.min(1, h))){ spawn(q[0] + Math.random() * 4 - 2, hero.wy || heroGY - 5, 2 + spd * ppm * .30, -9 - Math.random() * 9, .8 + Math.random() * .5, PXL.n > .6 ? "rgba(122,126,138," : "rgba(206,208,212,", 2); PX.parts[PX.parts.length - 1].thick = .16 + .16 * Math.min(1, h); } });
  if (!isHome && !onDyno) RUSH.air(c, rlEnv, hero, heroL, heroGY, dt);      /* wind over the car, what it drags along: 61t */
  /* day/night crossfade: smooth darkness over the palette switch */
  if (light === "cycle" && !WEA.front && !indoor){
    const ph = ((S.time || 0) % 240) / 240;
    const dark = ph < 0.38 ? 0 : ph < 0.55 ? (ph - 0.38) / 0.17 : ph < 0.86 ? 1 : 1 - (ph - 0.86) / 0.14;
    if (dark > 0.02){ c.fillStyle = "rgba(8,12,30," + (dark * 0.10).toFixed(3) + ")";
      c.fillRect(-4, -4, VW + 8, VH + 8); }
    const dusk = Math.max(0, 1 - Math.abs(ph - 0.47) / 0.09) + Math.max(0, 1 - Math.abs(ph - 0.93) / 0.07);
    if (dusk > 0.03){ c.fillStyle = "rgba(255,120,60," + (Math.min(1, dusk) * 0.12).toFixed(3) + ")";
      c.fillRect(-4, Math.round(horizon * 0.4), VW + 8, Math.round(horizon * 0.75)); }
  }
