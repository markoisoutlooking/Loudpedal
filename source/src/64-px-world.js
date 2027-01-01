  /* ================================================================
     WORLD: everything behind the cars. The place itself (sky, ranges,
     ground, road, roadside, foreground) is painted by the scenery
     engine in 61c; this part feeds it the camera and then adds the
     things that belong to a mode, at the distances the physics uses.
     ================================================================ */
  const v0 = { VW, VH, ppm, horizon, roadY0, lanePx, zoom, roadTopOff, roadBotOff, playerX, groundAt };
  { /* in here every length is in world pixels, wq times the frame's */
  const VW = Math.round(v0.VW * wq), VH = Math.round(v0.VH * wq), ppm = v0.ppm * wq, horizon = v0.horizon * wq, roadY0 = v0.roadY0 * wq, lanePx = v0.lanePx * wq, zoom = v0.zoom * wq, roadTopOff = v0.roadTopOff * wq, roadBotOff = v0.roadBotOff * wq, playerX = v0.playerX * wq, groundAt = m => v0.groundAt(m) * wq;
  c.setTransform(1, 0, 0, 1, Math.round(PX.shakeX) * wq, Math.round(PX.shakeY) * wq); PX.fine = Math.round(fine / wq);
  const W3 = PWS, WX = W3.X, WP = W3.P, V = W3.PW.V;
  V.VW = VW; V.VH = VH; V.H0 = horizon; V.Y0 = roadY0; V.ppm = ppm; V.zoom = zoom; V.lanes = laneList; V.lanePx = lanePx;
  V.topOff = roadTopOff; V.botOff = roadBotOff; V.playerX = playerX; V.dist = dist; V.scroll = dist * ppm; V.far = PX.scrollPx * wq; V.now = now; V.ground = groundAt;
  V.off = Math.round(dist * ppm - playerX); V.cycle = light === "cycle"; V.sunT = PX.sunT || 0;
  V.hilly = ["hill","mountain","touge","offroad","rally"].includes(S.mode);
  V.grid = ["city","taxi","delivery"].includes(S.mode); V.gridOff = V.grid ? 157.5 : 0;
  V.clear = V.grid ? (m => { const r = ((m - 150) % 180 + 180) % 180; return r < 9.5 || r > 169; }) : null;
  if (RING.on()){ const k0 = V.clear; V.clear = m => !!RING.near(m, 4.6) || !!(k0 && k0(m)); }
  if (window.TRAVEL && TRAVEL.world){ const k1 = V.clear; V.clear = m => TRAVEL.near(m) || !!(k1 && k1(m)); }                /* nothing stands on the drive of a place */
  W3.PW.frame++;
  const E = W3.env(cond, V, S.mode);
  {
    const PWs = W3.PW, jump = PWs.cur !== E || Math.abs(dist - (PWs.ld || 0)) > 40;
    if (PWs.cur && PWs.cur !== E && PWs.cur.th === E.th && PWs.cur.VW === VW && PWs.cur.H0 === horizon && PWs.cur.ppm === ppm){ PWs.prev = PWs.cur; PWs.fade = now; PWs.long = window.TRAVEL && TRAVEL.turning() || WEA.fade(); }
    PWs.cur = E; PWs.ld = dist; /* a new place: paint one of everything first, then let variety trickle in */
    if (jump){ PWs.hurry = 45; const b0 = W3.biome(E, dist - 11), b1 = W3.biome(E, dist + 20); E.qb = -1; W3.ahead(E, b0); W3.drain(E, (b0 === b1 ? 90 : 45) * (window.TRAVEL && TRAVEL.world && OUT.busy ? 2 : 1));      /* behind the garage door there is time to paint more */ if (b0 !== b1){ W3.ahead(E, b1); W3.drain(E, 55); } }
    else if (PWs.hurry > 0) PWs.hurry--;
    PWs.sync = false; PWs.left = window.TRAVEL && TRAVEL.veiled() ? 45 : jump ? window.TRAVEL && TRAVEL.world && OUT.busy ? 110 : 45 : 4;             /* ms of painting allowed this frame */
    const seated = DSEAT.check(), scene = (c, E) => { if (seated) return; if (!isHome || !window.HOMESCENE || !HOMESCENE.draw(c, E, V, W3)) W3.scene(c, E, V); };      /* the main menu has its own view: 98q */
    V.glow = []; if (!onDyno) scene(c, E);
    if (PWs.prev && PWs.prev !== E){                          /* light changes melt into each other */
      const t = PWs.mix = smooth(clamp((now - PWs.fade) / (PWs.long || 1.4), 0, 1));
      if (t >= 1 || PWs.prev.VW !== VW || PWs.prev.H0 !== horizon) PWs.prev = null;
      else {
        const fc = PWs.fadeCv || (PWs.fadeCv = document.createElement("canvas")); if (fc.width !== VW || fc.height !== VH){ fc.width = VW; fc.height = VH; }
        const keep = PWs.left, gl = V.glow; PWs.left = window.TRAVEL && TRAVEL.turning() ? 6 : 0; PWs.sync = false;      /* on a ride new things come into view: they are painted in both lights, so none of them is see-through */
        V.glow = null; scene(fc.getContext("2d"), PWs.prev); PWs.left = keep; V.glow = gl;
        c.globalAlpha = 1 - t; c.drawImage(fc, 0, 0); c.globalAlpha = 1;
      }
    }
    if (!jump){ if (window.TRAVEL && TRAVEL.world) TRAVEL.paint(E, dist); else if (!PWs.hurry) W3.ahead(E, W3.biome(E, dist + 190)); W3.drain(E, window.TRAVEL && TRAVEL.veiled() ? 30 : PWs.hurry ? 7 : PWs.slow ? 1.2 : window.TRAVEL && (TRAVEL.on || TRAVEL.turning()) ? E.q.length && E.q[0][0] || TRAVEL.turning() ? 7 : TRAVEL.was() ? 2 : 4 : SPARE.pool > 2 ? 2 : 1); }
    if (window.TRAVEL) TRAVEL.dawn(E, V, dist);
    { const nx = WEA.soon(cond), E2 = nx && W3.env(nx, V, S.mode); if (E2 && E2 !== E){ W3.ahead(E2, W3.biome(E2, dist)); W3.drain(E2, PWs.slow ? 1 : 2); } }      /* and the world of the weather that is coming */
    if (light === "cycle" && !WEA.front){                     /* paint the next light before it arrives */
      const ph = PX.sunT || 0, nx = ph > 0.30 && ph < 0.38 ? "sunset" : ph > 0.44 && ph < 0.52 ? "night" : ph > 0.78 && ph < 0.86 ? "sunset" : ph > 0.92 ? "day" : null;
      if (nx){ const E2 = W3.env(S.mode === "desert" && nx === "day" ? "desert" : nx, V, S.mode); if (E2 !== E){ W3.ahead(E2, W3.biome(E2, dist)); W3.drain(E2, 2.2); } }
    }
  }
  if (DSEAT.on()){                                             /* from behind the wheel the same land is seen along the road: 61u */
    PX.dark = night || cond === "storm" || cond === "fog" || cond === "sunset" || Math.max(WEA.gloom, WEA.dust * 1.6) > .55; pxlTick(cond, now); c.restore(); const wc = PX.cv.getContext("2d"), old = W3.PW.prev, fc = W3.PW.fadeCv;
    if (old && fc && W3.PW.mix < 1) DSEAT.world(fc.getContext("2d"), old, V, { now, dt }); DSEAT.world(wc, E, V, { now, dt }); if (old && fc && W3.PW.mix < 1){ wc.globalAlpha = 1 - W3.PW.mix; wc.drawImage(fc, 0, 0); wc.globalAlpha = 1; }      /* the weather melts here too */
    const r = road.getContext("2d"); r.setTransform(1, 0, 0, 1, 0, 0); r.imageSmoothingEnabled = false; r.drawImage(PX.cv, 0, 0, RW, RH);
    const l = DSEAT.lean; if (Math.abs(l) > 0.004){ const z = 1 + Math.abs(l) * 1.2; r.imageSmoothingEnabled = true; r.translate(RW * 0.45, RH * 0.6); r.rotate(-l); r.scale(z, z); r.drawImage(PX.cv, -RW * 0.45, -RH * 0.6, RW, RH); r.setTransform(1, 0, 0, 1, 0, 0); }      /* a motorcycle leans */
    DSEAT.cabin(dt, now, E); return;
  }
  c = RUSH.layered(c);                                        /* signs, lights and gates stand beside the road too: 61t */
  const wT = E.T[4], wz = E.z, wRoadTop = E.top, wRoadBot = E.bot;
  const atX = m => Math.round(m * ppm) - V.off;                /* metres -> screen x, same rounding as the road */
  const dyAt = m => V.hilly ? Math.round(groundAt(m) - roadY0) : 0;
  const onScr = (x, w) => x > -w && x < VW + w;
  const latY = l => Math.round(roadY0 + l * lanePx);
  const box = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const put = (d, x, y, v, L) => { const o = W3.get(E, d, L === undefined ? 4 : L, v || 0); if (o) W3.put(c, o, Math.round(x), Math.round(y)); };
  const sideY = wRoadTop - Math.round(E.verge * 0.45);
  const every = (step, at, w, fn) => { const m0 = (V.off - w) / ppm, m1 = (V.off + VW + w) / ppm;
    for (let k = Math.ceil((m0 - at) / step); k * step + at <= m1; k++) fn(atX(k * step + at), k, k * step + at); };
  const M = S.mode;

  /* ---- autumn: the slippery leaf patches, where the physics has them ---- */
  if (leavesHere()) for (let k = Math.floor(V.off / ppm / LEAF_CELL); k * LEAF_CELL < (V.off + VW) / ppm; k++){
    const p = leafPatch(k); if (!p) continue; const x0 = atX(p.at), w = Math.round(p.len * ppm); if (x0 > VW || x0 + w < 0) continue;
    const h = wRoadBot - wRoadTop - 8;
    const cols = E.leafCols || (E.leafCols = Array.from({ length:30 }, (_, i) => wT.c(PW_AUTUMN[i % 6], (i % 5) * 0.06 - 0.18)));
    for (let i = 0, n = Math.round(w * h / 26); i < n; i++){
      const u = pxHash(k * 91 + i * 1.7), q = pxHash(k * 37 + i * 2.3), e = Math.min(u, 1 - u) * 7; if (e < 1 && pxHash(i * 5.1 + k) > e) continue;
      const x = Math.round(x0 + u * w); if (x < -2 || x > VW) continue;
      c.fillStyle = cols[i % 30]; c.fillRect(x, Math.round(wRoadTop + 4 + q * h) + dyAt(p.at + u * p.len), i % 3 ? 2 : 3, i % 4 ? 1 : 2); }
  }

  if (!onDyno) weaArt.road(c, E, V);                          /* drops, wet patches and the drying road: 61t */
  if (!onDyno && !isHome) wetFx.pools(c, E, { atX, latY, dyAt, VW, now, a:V.off / ppm, b:(V.off + VW) / ppm, sky:pal.sky[pal.sky.length - 1], night:E.night });   /* puddles: 61p */
  if (!onDyno && !(isHome && window.HOMESCENE)) drawHoles(c, E, { atX, latY, dyAt, sideY, a:V.off / ppm - 2, b:(V.off + VW) / ppm + 2 });   /* potholes and their sign: 61n */

  /* ---- city junctions: same 180 m grid + 12 s cycle as the physics ---- */
  if (V.grid){
    const firstIdx = cityLightIdx(dist - 60);
    for (let idx = firstIdx; idx < firstIdx + 3; idx++){
      const x = atX(cityLightDist(idx)); if (!onScr(x, 460)) continue;
      const { ph, state } = cityLightPhase(idx), G0 = roadY0 - horizon;
      if (window.CROSSROAD) CROSSROAD.draw(c, E, V, idx, x, wRoadTop); else { put(WX.street, x, wRoadTop, ((idx % 3) + 3) % 3); put(WX.cross, x, wRoadTop - 4, 0); }
      /* cross traffic uses its green while ours is red; never collides */
      if (window.CROSS){ CROSS.E = E; CROSS.G = G0; CROSS.lane = lanePx; }
      if (state === 0 && !window.CROSS) for (let i = 2; i >= 0; i--){
        const t = (ph - 7.7 - i * 0.85) / 2.4; if (t < 0 || t > 1) continue;
        const down = i !== 1, d = down ? 46 - t * 51 : -5 + t * 51, z = 1 + d / 9, o = W3.get(E, WX.cars, 4, ((idx + i) & 3) + (down ? 0 : 4));
        if (o) c.drawImage(o.cv, Math.round(x + (down ? -1 : 1) * 3.1 * ppm / z - o.ax / z), Math.round(horizon + G0 / z - o.ay / z), Math.round(o.w / z), Math.round(o.h / z));
      }
      if (window.CROSSROAD){ CROSSROAD.signal(c, E, V, idx, x, wRoadTop); continue; }
      const px = x + Math.round(6.5 * ppm) + 6, py = wRoadTop - 3; put(WX.signal, px, py, 0);
      const cols = ["#ff4a3c", "#ffb52e", "#3ee076"];
      for (let i = 0; i < 3; i++){ const on = state === i, ly = py + (-90 + i * 12.4) * wz;
        if (on && E.G.lit > 0.35) V.glow.push({ k:"signal", x:px, y:ly, gy:py, col:cols[i] });
        if (on){ c.globalAlpha = E.G.lit > 0.35 ? 0.28 : 0.16; pxDisc(c, px, Math.round(ly), Math.round(11 * wz), cols[i]); c.globalAlpha = 1; }
        pxDisc(c, px, Math.round(ly), Math.max(3, Math.round(4.4 * wz)), on ? cols[i] : "#30363c"); }
    }
    /* parked cars on the far shoulder (solid in physics, same slots) */
    const L2 = Math.round(4.6 * ppm * 0.94);
    const parked = idx => [(((idx % 6) + 6) % 6) * 3, parkedSlot(idx)], kind = pk => ["sedan","hatch","crossover"].indexOf(pk.style);
    for (let idx = Math.ceil(((V.off + VW + 160) / ppm - 20) / 41), n = 0; n < 2; n++, idx++){ const [n0, pk] = parked(idx); if (pk) W3.carSoon(E, n0 + kind(pk), pk.style, pk.color, L2); }
    every(41, 20, 160, (x0, idx) => { const pk = parkedSlot(idx); if (!pk) return;
      /* its bay, cut into the sidewalk: tarmac, a curb at the back and a white line at each end, so it stands on the road and not on the sidewalk. The yellow line stops for it */
      { const cx = atX(pk.bay === undefined ? pk.dist : pk.bay), hw = Math.round(L2 * 0.66), h = Math.max(5, Math.round(lanePx * 0.52)), y0 = wRoadTop - h, tar = wT.c("#4b4d53", -0.04), sk = Math.round(h * 0.7);
        for (let y = 0; y < h + 2; y++){ const k = Math.round(sk * (1 - y / h)); box(cx - hw + k, y0 + y, hw * 2 - k * 2, 1, tar); box(cx - hw + k - 1, y0 + y, 2, 1, wT.c("#dcdcd4")); box(cx + hw - k - 1, y0 + y, 2, 1, wT.c("#dcdcd4")); }
        box(cx - hw + sk - 1, y0 - 2, (hw - sk) * 2 + 2, 2, wT.c("#b3b1a8")); box(cx - hw + sk - 1, y0, (hw - sk) * 2 + 2, 1, "rgba(8,10,14,.35)"); }
      const o = W3.car(E, (((idx % 6) + 6) % 6) * 3 + ["sedan","hatch","crossover"].indexOf(pk.style), pk.style, pk.color, L2), q = window.DENT && DENT.park[idx], o1 = q && W3.car(E, 1000 + q.n, pk.style, pk.color, L2, { hurt:q.hurt }) || o;      /* bent where it was hit: 99a1 */
      if (o1) PX.late.push([o1.cv, atX(pk.dist) - Math.round(L2 / 2), latY(pk.lat), o1.ax, o1.ay, pk.lat]); });
  }

  /* ---- fast-road structures ---- */
  const fast = ["highway","weave","rushhour"].includes(M);
  if (fast){
    every(420, 205, 300, (x, k, m) => { if (!RING.near(m, 26)) put(WX_over(), x, wRoadTop, k & 1); });
    if (!RING.on()) every(300, 90, 200, (x, k, m) => { if (!RING.near(m, 24)) put(WP.gantry, x, sideY, ((k % 4) + 4) % 4); });
  }
  function WX_over(){ return WP.over; }
  if (fast || M === "drive" || M === "coast" || M === "police") every(260, 160, 80, (x, k, m) => { if (RING.near(m, 24)) return; if (window.SCENES && fast && k >= 0 && (k * 260 + 390) % 650 === 0) return; put(WP.board, x, sideY, ((k * 3 % 8) + 8) % 8); });
  if (M === "highway" || M === "weave") every(650, 420, 240, (x, k, m) => { if (RING.near(m, 34)) return;       /* exit: gore + sign */
    put(WX.exit, x - 90, sideY); if (window.SCENES){ SCENES.gore(c, E, x); return; } const col = wT.c("#4c4f55"), ln = wT.c("#e6e8e6");
    for (let i = 0; i < 26; i++){ const h = Math.min(26, i * 2) * wz; box(x + i * 7, wRoadBot - 5 + i * 0.9 * wz, 8, h, col); if (i > 2 && i % 4 < 2) box(x + i * 7, wRoadBot - 5 + i * 0.9 * wz + 2, 3, h * 0.6, ln); }
  });
  if (!window.STUFF && ["highway","weave","drive","city"].includes(M)) every(520, 300, 320, x0 => {   /* road works on the near shoulder */
    put(WX.work, x0 - 70, sideY);
    for (let i = 0; i < 7; i++) put(WP.cone, x0 + i * 26, wRoadBot + 1 - i * 1.1, 0);
    for (let i = 0; i < 3; i++){ const bx = x0 + 196 + i * 30, by = wRoadBot + 4; put(WX.barrel, bx, by); if (Math.floor(now * 2 + i) % 2 === 0){ box(bx - 2, by - 21 * wz, 4, 3, "#ffb52e"); if (E.G.lit > 0.35){ c.globalAlpha = 0.25; pxDisc(c, bx, Math.round(by - 20 * wz), 8, "#ffb52e"); c.globalAlpha = 1; } } }
  });
  if (GAS.MODES.includes(M) && S.fuelStationAt){ const at = S.fuelStationAt, x = atX(at);          /* gas station: rules in 58, forecourt in 61l */
    if (!RING.on()) for (const q of [[500, 0], [200, 1]]){ const sx = atX(at - q[0]); if (onScr(sx, 60)) put(WP.gasSign, sx, sideY + dyAt(at - q[0]), q[1]); }
    if (onScr(x, 330)){ const dy = dyAt(at); rsForecourt(c, x, wRoadTop + dy, Math.max(E.verge, 14 * wz), ppm, wT, box); put(WP.gas, x, wRoadTop - Math.max(6, (E.rail || 0) + 2) + dy, 0); } }
  if (["freeroam","coast"].includes(M) && !S.barnFound && S.barnAt){ const x = atX(S.barnAt); if (onScr(x, 160)) put(WP.barn, x, wRoadTop - Math.max(8, (E.rail || 0) + 4) + dyAt(S.barnAt), 0); }      /* the barn find */
  if (["city","highway","rushhour"].includes(M) && S.cameraAt){ const x = atX(S.cameraAt); if (onScr(x, 60)) put(WP.cam, x, sideY); }
  if (M === "highway" && S.tollAt){ const x = atX(S.tollAt); if (onScr(x, 420)){ put(WX.toll, x, wRoadTop); if (window.SCENES) SCENES.toll(c, E, V, x, S.tollPaid, now); else for (const q of [-0.45, 0.3]) pxDisc(c, Math.round(x + q * 150 * wz), Math.round(wRoadTop - 86 * wz), 4, S.tollPaid ? "#3ee076" : "#ff4a3c"); } }

  /* ---- race furniture ---- */
  const marks = { drag:[0, 402], pinkslip:[0, 402], runway:[0, 900], airace:[0, 1200], championship:[0, 1200], tandem:[0], drift:[0], rally:[0], hill:[0], autocross:[0] }[M];
  if (marks) marks.forEach((m, i) => { const x = atX(m) + Math.round(3.2 * ppm * (i ? 0 : 1)); if (onScr(x, 210)) put(WX.finish, x, wRoadTop + dyAt(m), i); });
  if (M === "drag" || M === "pinkslip"){ const x = atX(9); if (!window.STRIP && onScr(x, 40)){ put(WX.tree, x, wRoadTop - 2);
    const st = S.dragState, tk = st === "lights" ? clamp(1 + Math.floor((S.dragTimer || 0) / 0.55), 1, 3) : 0;
    for (let i = 0; i < 5; i++) for (const s of [-5, 5]){ const on = st === "green" ? i === 3 : st === "foul" ? i === 4 : i < tk, y = wRoadTop + (-66 + i * 10) * wz, col = i < 3 ? "#ffb52e" : i === 3 ? "#3ee076" : "#ff4a3c"; pxDisc(c, Math.round(x + s * wz), Math.round(y), Math.max(2, Math.round(3 * wz)), on ? col : "#3a3f44"); } } }
  /* yellow arrow boards along the outside of each bend, pointing the way to steer */
  if (BEND_MODES[M]) for (let m = (V.off - 60) / ppm, b = nextBend(Math.max(0, m)), n = 0; b && n < 3 && b.start * ppm - V.off < VW + 60; b = nextBend(b.end + 1), n++)
    for (let d = b.start; d <= b.end; d += 12){ const x = atX(d); if (!onScr(x, 40) || window.SITE && SITE.taken(d) || (GAS.MODES.includes(M) && S.fuelStationAt && Math.abs(d - S.fuelStationAt) < 18)) continue;   /* none across the pumps */
      const y = wRoadTop + dyAt(d) - E.rail, u = Math.max(1, Math.round(1.5 * wz)), w = 16 * u, h = 11 * u, red = b.name === "Hairpin";
      box(x - 5 * u, y - 9 * u, u, 9 * u, "#5b6470"); box(x + 4 * u, y - 9 * u, u, 9 * u, "#5b6470");
      box(x - w / 2 - u, y - 9 * u - h - u, w + 2 * u, h + 2 * u, "#16191d"); box(x - w / 2, y - 9 * u - h, w, h, red ? "#e23b2e" : "#ffc72e");
      for (let q = 0; q < 2; q++) for (let r = 0; r < 9; r++) box(x + b.dir * ((q ? 3 : -4) + 2 - Math.abs(r - 4)) * u - (b.dir < 0 ? 3 * u : 0), y - 9 * u - h + (r + 1) * u, 3 * u, u, red ? "#fff" : "#16191d"); }
  if (M === "autocross" && !window.STUFF) every(34, 0, 30, (x, k) => { if (k < 1) return; const lat = k % 2 === 0 ? -0.55 : 0.55; for (const s of [-0.34, 0.34]){ box(x - 7, latY(lat + s) - 1, 14, 2, "rgba(10,12,16,.3)"); put(WP.cone, x, latY(lat + s), 0); } });
  if (M === "freeroam") every(190, 120, 200, (x, k) => { box(x - JUMP.LEN / 2 * ppm, latY([-0.8, 0.2, 0.9][Math.abs(k) % 3]) + 6, JUMP.LEN * ppm, 4, "rgba(10,12,16,.3)"); put(WX.ramp, x, latY([-0.8, 0.2, 0.9][Math.abs(k) % 3]), 0); });
  if (M === "stunt") every(170, 110, 200, (x, k) => { box(x - JUMP.LEN / 2 * ppm, latY([-0.7, 0.15, 0.8][Math.abs(k) % 3]) + 6, JUMP.LEN * ppm, 4, "rgba(10,12,16,.3)"); put(WX.ramp, x, latY([-0.7, 0.15, 0.8][Math.abs(k) % 3]), 1); });
  if (M === "monster") every(85, 55, 120, (x, k) => { const L2 = Math.round(4.2 * ppm), i = ((k % 3) + 3) % 3, o = W3.car(E, 30 + i, "hatch", ["#8a929a","#7f3a34","#3f5a78"][i], L2), lat = [-0.5, 0.25, 0.75][Math.abs(k) % 3]; if (o) PX.late.push([o.cv, x - (L2 >> 1), latY(lat), o.ax, o.ay, lat - 0.3, S.crushed && S.crushed.has(k) ? 0.5 : 1]); });      /* - 0.3: the truck climbs over the one in its own lane */
  if (M === "runway"){ const x = playerX + ((S.planeDist || 0) - dist) * ppm, o = W3.get(E, WX.plane, 4, 0); if (o && x > -o.w && x < VW + o.w) W3.put(c, o, Math.round(x), Math.round(wRoadTop - 6 - (S.planeAlt || 0) * 1.8 * wz)); }

  /* ---- jobs and hazards ---- */
  if (S.chase){                                               /* helicopter joins at four stars */
    if (S.wanted > 3){ const hx = Math.round(VW * 0.30 + Math.sin(now * 0.7) * VW * 0.05), hy = Math.round(horizon * 0.62 + Math.sin(now * 1.3) * 4), hc = wT.c("#2b323c");
      if (E.G.lit > 0.3){ c.fillStyle = "rgba(255,246,205,.07)"; for (let q = 0; q < roadY0 - hy; q += 3) c.fillRect(Math.round(hx + q * 0.18 - q * 0.22), hy + 8 + q, Math.round(q * 0.44 + 4), 3); }
      const hf = Math.floor(now * 14) % 2; rlPut(c, hx, hy, 15 * wq, "heli" + hf, [3.4, 1.3, 1.05, 1.05], () => rlHeli(hf), E.G.lit > 0.35); const w = (Math.floor(now * 24) % 2 ? 34 : 20) * wq; box(hx - w, hy - 13 * wq, w * 2, wq, "rgba(220,230,240,.7)"); if (Math.floor(now * 3) % 2) rlGlow(c, hx - 46 * wq, hy - 13 * wq, 5 * wq, "255,74,60", 0.6); }
  }
  if (M === "train") every(640, 320, 320, (x, k, m) => {
    const act = S.trainPassing > 0 && Math.floor(dist / 640) === k, G0 = roadY0 - horizon; put(WX.rails, x, horizon + 6);
    for (const s of [-1, 1]){ const px = x + s * Math.round(4.6 * ppm); put(WX.xing, px, wRoadTop - 3); const bl = Math.floor((S.time || now) * 2.4) % 2 === 0;
      for (const q of [-1, 1]){ const on = act && (q < 0) === bl; if (on){ c.globalAlpha = 0.3; pxDisc(c, Math.round(px + q * 13 * wz), Math.round(wRoadTop - 3 - 58 * wz), Math.round(13 * wz), "#ff4a3c"); c.globalAlpha = 1; } pxDisc(c, Math.round(px + q * 13 * wz), Math.round(wRoadTop - 3 - 58 * wz), Math.max(3, Math.round(5.4 * wz)), on ? "#ff5a48" : "#4a1c18"); if (on) pxDisc(c, Math.round(px + q * 13 * wz), Math.round(wRoadTop - 3 - 59 * wz), Math.round(2.6 * wz), "#ffd8cc"); }
      if (window.SCENES){ (s < 0 ? (V.arms = V.arms || []) : []); SCENES.arm(c, E, px, s, "x" + k + s, act || S.trainTimer < 3 && Math.floor(dist / 640) === k, S.time || now, wz, wRoadTop, wRoadBot); } else
      if (act) for (let q = 0; q < 9; q++) box(px - 2, wRoadTop + q * wRoadHalf() / 4.5, 4, wRoadHalf() / 4.5, q % 2 ? "#e8e4da" : "#c2403a"); else for (let q = 0; q < 6; q++) box(px - 2, wRoadTop - 12 * wz - q * 9 * wz, 4, 9 * wz, q % 2 ? wT.c("#e8e4da") : wT.c("#c2403a")); }
    if (act && window.SCENES) SCENES.train(c, E, V, x, 60 - (7 - S.trainPassing) * 33, ppm, now); else if (act){                                 /* freight train rolling through, seen along the track */
      const tp = 7 - S.trainPassing, head = 40 - tp * 34, tail = head + 150, cols = ["#7a3f34","#4a5f6c","#8a7444","#5c6a52"];
      for (let i = 12; i >= 0; i--){ const d0 = head + i * 13, d1 = d0 + 12, z0 = 1 + d0 / 9, z1 = 1 + d1 / 9; if (d0 > 140 || z1 < 0.35) continue; const zn = Math.max(0.35, z0), y0 = horizon + G0 / zn, y1 = horizon + G0 / z1, w0 = 1.75 * ppm / zn, w1 = 1.75 * ppm / z1, h0 = 74 * wz / zn, h1 = 74 * wz / z1, col = i ? cols[i % 4] : "#a8503c";
        for (let y = Math.round(y1 - h1); y < y0 - h0; y += 2){ const t = (y - y1 + h1) / Math.max(1, y0 - h0 - y1 + h1), w = w1 + (w0 - w1) * t; box(x - w, y, w * 2, 2, wT.c(col, 0.1 - t * 0.08)); box(x - w * 0.12, y, w * 0.24, 2, wT.c(col, -0.2)); }
        box(x - w0, y0 - h0, w0 * 2, h0 * 0.92, wT.c(col, -0.14)); box(x - w0, y0 - h0, w0 * 2, 2, wT.c(col, 0.2)); box(x - w0 * 0.9, y0 - h0 * 0.12, w0 * 1.8, h0 * 0.12, "#1c1e22");
        if (!i && z0 > 0.35){ box(x - w0 * 0.8, y0 - h0 * 0.86, w0 * 0.7, h0 * 0.25, "#25343e"); box(x + w0 * 0.1, y0 - h0 * 0.86, w0 * 0.7, h0 * 0.25, "#25343e"); box(x - w0, y0 - h0 * 0.42, w0 * 2, h0 * 0.1, "#e0b040"); pxDisc(c, x, Math.round(y0 - h0 * 0.94), Math.max(2, Math.round(5 / z0)), "#fff4cc"); } }
      void tail; }
  });
  function wRoadHalf(){ return E.roadH; }
  if (M === "drawbridge" && S.bridgeGapAt) for (const at of [S.bridgeWas, S.bridgeGapAt]){ if (!at) continue; const x = atX(at + 1.5);      /* the one you just flew stays behind you */ if (onScr(x, 420)){ put(WX.btower, x - 40, wRoadTop - 2); put(WX.btower, x + 7 * ppm + 40, wRoadTop - 2); put(WX.gap, x, wRoadTop); }
    const sx = atX(at - 45); if (onScr(sx, 80)) put(WX.work, sx, sideY); }
  if (M === "taxi" && S.taxiDist && !(window.RIDE && RIDE.scene())){ const x = atX(S.taxiDist), pk = S.taxiState === "pickup"; if (onScr(x, 60)){ const y = pk ? wRoadBot + 10 : wRoadTop - 4, b = Math.round(Math.sin(now * 4) * 3); put(WP.people, x, y, 2); for (let q = 0; q < 8; q++) box(x - 8 + q, y - 52 * wz + b + q, 16 - q * 2, 1, "#58e08a"); box(x - 3, y - 60 * wz + b, 6, 8 * wz, "#58e08a"); } }
  if ((M === "ambulance" || M === "fire") && S.incidentDist){ const resc = M === "ambulance" && window.RESCUE && RESCUE.scene(), wk = resc ? RESCUE.wreck() : null, x = resc && !wk ? -9999 : atX(wk ? wk.dist : S.incidentDist); if (onScr(x, 200)){
    if (M === "fire") for (let i = 0; i < 5; i++) put(WP.cone, x - 90 + i * 45, wRoadTop - 2, 0);      /* on the sidewalk: the truck stands on the road */
    else if (!resc) put(WP.people, x + 90, wRoadTop - 4, 1);      /* the wreck is drawn with the traffic, in its lane: 65. Its cones are S.things: 98t6 */
  } }      /* the burning house itself is drawn in 65, by PXFIRE.house (61o2) */
  if (M === "parking"){ const pk = PARK_AT(), x0 = atX(pk - 5), x1 = atX(pk + 5), y0 = latY(0.45) - 2, y1 = latY(1.25), ok = S.parkHold > 0 || S.parkDone, col = ok ? "#7affa8" : "#46d880";
    for (let k = -4; k < 6; k++){ const x = atX(pk + 5 + k * 10); box(x, y0, 2, y1 - y0, wT.c("#d8d8d0")); } box(atX(pk - 36), y1, 100 * ppm, 2, wT.c("#d8d8d0"));
    c.globalAlpha = 0.16 + 0.08 * Math.sin(now * 3); box(x0, y0, x1 - x0, y1 - y0, col); c.globalAlpha = 1; box(x0, y0, x1 - x0, 2, col); box(x0, y1 - 1, x1 - x0, 2, col); box(x0, y0, 2, y1 - y0, col); box(x1, y0, 2, y1 - y0, col); W3.text({ g:c, ax:0, ay:0 }, "P", (x0 + x1) / 2 - 6, y0 + 4, col, 3);
    const L2 = Math.round(4.4 * ppm); [[-34, "sedan", "#5b6470"], [6, "hatch", "#7f3a34"], [22, "crossover", "#3f5a78"]].forEach((q, i) => { const o = W3.car(E, 50 + i, q[1], q[2], L2), x = atX(q[0] + pk + 14); if (o && onScr(x, 160)) PX.late.push([o.cv, x - (L2 >> 1), latY(-1.05), o.ax, o.ay, -1.05]); }); }
  if (M === "meet"){ const st = ["jdm","muscle","supercar","coupe","hatch","pickup"], cl = ["#3f64a8","#a83a34","#c8a03c","#6a4a98","#3a8a80","#c8ccd0"], L2 = Math.round(4.5 * ppm * 0.9);
    every(7.4, 2, 160, (x, k) => { const i = ((k % 6) + 6) % 6; if (((k % 7) + 7) % 7 === 3){ put(WP.tents, x, wRoadTop - 8, i % 4, 3); return; } const o = W3.car(E, 60 + i, st[i], cl[i], L2, { spoiler:i % 2 === 0 }); if (o) PX.late.push([o.cv, x - (L2 >> 1), wRoadTop - 4, o.ax, o.ay, -1.3]); });
    if (!(window.LIFE && LIFE.has("f4_film"))) every(6.1, 1, 60, (x, k) => put(WP.crowd, x, wRoadTop - 1 + Math.round(Math.sin(now * 3 + k) * (S.hype || 0) / 60), ((k % 6) + 6) % 6));
    const y = horizon * 0.62; for (let x = -((V.off % 24) + 24) % 24; x < VW; x += 12){ const m = x + V.off, sag = Math.abs(((m % 192) + 192) % 192 - 96) / 96; box(x, y + (1 - sag * sag) * 18, 12, 1, "rgba(20,24,30,.6)"); box(x + 4, y + (1 - sag * sag) * 18 + 1, 3, 3, ["#ffd98a","#ff9a8a","#9ad8e8","#b0e89a"][Math.abs(Math.round(m / 12)) % 4]); } }

  /* ---- under a roof ---- */
  if (M === "tunnel"){                         /* tunnel 60-430 m of every 700, open mountainside between */
    for (let k = Math.floor((dist - 60) / 700) ; k <= Math.floor((dist + 60) / 700); k++){
      if (k < 0) continue; const a = atX(k * 700 + (k === 0 ? 60 : 0)), b = atX(k * 700 + 430); if (b < -80 || a > VW + 80) continue;
      const from = Math.max(a, -6), to = Math.min(b, VW + 6);
      for (let i = Math.floor((from + V.off) / ppm / 20); atX(i * 20) < to; i++){ const x = atX(i * 20), l = Math.max(from, x), r = Math.min(to, x + E.tw[4]), o = W3.get(E, WX.tunnel, 4, W3.H(i, 6) * 5 | 0); if (r <= l) continue; if (o) c.drawImage(o.cv, l - x, 0, r - l, o.h, l, 0, r - l, o.h); else box(l, 0, r - l, wRoadTop, "#2a2826"); }
      put(WX.portal, a - 40 * wz, 0, 0); put(WX.portal, b - 24 * wz, 0, 1);
    }
  }
  /* low wall along the near shoulder, over water and in tunnels (solid: nearWallAt in 38) */
  if (M === "tunnel" || E.th.b.some(b => b.nearWall)) for (let i = Math.floor(V.off / ppm / 10); i * 10 * ppm - V.off < VW; i++){
    if (!nearWallAt(i * 10 + 5) || M === "drawbridge" && [S.bridgeWas, S.bridgeGapAt].some(at => at && i * 10 + 10 > at - 4 && i * 10 < at + 11)) continue;      /* no wall across the open bridge */
    const x0 = atX(i * 10), w = atX(i * 10 + 10) - x0, y = latY(tarmacEdge() + NEAR_WALL), h = Math.round(0.40 * lanePx), n = 4, m = "#b4b1a8";
    box(x0, y - h, w, h, wT.c(m, -0.12)); box(x0, y - h, w, Math.max(2, Math.round(h * 0.3)), wT.c(m, 0.14)); box(x0, y - 2, w, 2, wT.c(m, -0.38)); box(x0, y, w, 2, "rgba(8,10,14,.35)");
    for (let q = 0; q < n; q++) box(x0 + Math.round(q * w / n), y - h, 1, h, wT.c(m, -0.42));
    if (E.G.lit > 0.35 || M === "tunnel") box(x0 + Math.round(w / 2) - 2, y - Math.round(h * 0.55), 4, 2, "#ffb52e");
  }
  if (M === "dyno" || M === "mechanic"){
    const base = M === "dyno" ? 2 : 0; for (let i = Math.floor(V.off / ppm / 20); atX(i * 20) < VW + 4; i++) if (!onDyno) put(WX.hall, atX(i * 20), 0, base + (i & 1));   /* the dyno room itself is in 61m */
    const y = latY(0); if (M === "mechanic")
    { for (const s of [-1.75, 1.75]){ const x = Math.round(playerX + s * ppm); box(x - 5, y - 10, 10, 12, "#a8503c"); box(x - 12, y + 1, 24, 4, "#5a6268"); } box(playerX - 2.4 * ppm, y + 4, 4.8 * ppm, 4, "#c8a040"); }
  }
