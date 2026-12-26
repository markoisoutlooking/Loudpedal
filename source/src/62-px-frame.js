/* ---- view presets ---------------------------------------------------
   Wide (default) is the closer balance: player at 35% from the
   left, car big and detailed, ~24 m of road ahead at rest growing
   to ~2.8 s at speed — still wider than the old cramped framing.
   Ultra Wide remains the far pull-back.
   `metres` is the world width on screen, so framing (car size,
   metres ahead) is identical on any aspect ratio. Speed zooms out
   further, targeting `secs` of visible road ahead (capped), so
   traffic appears seconds before it matters. The virtual frame is
   fitted to an exact integer upscale of the real canvas — no
   letterbox bars, pixels stay crisp and locked.                    */
const PX_VIEWS = {
  close:  { vh:256, metres:24, playerX:0.38, horizon:0.43, roadY:0.69, lanePx:15, secs:1.6, minZoom:0.92 },
  normal: { vh:288, metres:31, playerX:0.36, horizon:0.40, roadY:0.67, lanePx:18, secs:2.2, minZoom:0.86 },
  wide:   { vh:320, metres:33, playerX:0.35, horizon:0.37, roadY:0.655, lanePx:21, secs:2.8, minZoom:0.82 },
  ultra:  { vh:352, metres:50, playerX:0.26, horizon:0.35, roadY:0.65, lanePx:24, secs:3.4, minZoom:0.66 }
};
/* ---- lane markers: for every car or hazard still off the right edge,
   a small tag sits in that lane with the distance to it ---- */
function pxLaneTags(c, VW, VH, roadY0, lanePx, playerX, ppm){
  if (!PX.tags || S.replayActive || document.body.classList.contains("ui-home") || S.uiPaused) return;
  const edge = (VW - playerX) / ppm, lanes = lanesForMode(), byLane = new Map();
  for (const h of PX.tags){
    if (h.o.dist - S.distance < edge) continue;
    const li = lanes.reduce((b, l, i) => Math.abs(l - h.lat) < Math.abs(lanes[b] - h.lat) ? i : b, 0), o = byLane.get(li);
    if (!o || h.gap < o.gap) byLane.set(li, h);
  }
  if (byLane.size && window.pxLaneArt) { /* seen from far off the lanes are closer together than the signs are tall: then the signs spread upward from the near lane */
    const n = lanes.length, step = n > 1 ? (lanes[n - 1] - lanes[0]) / (n - 1) * lanePx : 0, gap = Math.max(step, 16.5);
    pxLaneArt(c, byLane, lanes, VW, li => Math.round(roadY0 + lanes[n - 1] * lanePx - (n - 1 - li) * gap) - 9, Math.max(lanePx, gap / .66)); }   /* drawn in 96c1 */
}
/* ================= THE VIEW PULLS BACK WITH SPEED =================
   At least 1.5 seconds of road ahead at any speed. The scenery is painted for one scale at a time, so the view
   has a few fixed steps, each with whole pixels, and between two steps the finished picture glides from one size
   to the other around your car. The scenery of the next step is painted a little per frame before it is needed (64).
     W   metres across the screen per step (0 = the view you picked)     V   from this speed on, m/s */
const PXZ = { W:[0, 57, 82, 116], V:[0, 17, 31.5, 47], lv:0, px:0, dir:0, t:0, at:0, fade:0, ahead:0 };
function pxZoomStep(dt, still, base){
  const Z = PXZ, v = Math.abs(S.speed || 0), n = Z.W.length - 1; Z.ahead = 0;
  if (still){ Z.lv = 0; Z.dir = 0; Z.fade = 0; Z.px = 0; return; }
  const chased = S.cops && S.cops.length || S.chase, to = (1 - Math.exp(-v / 16.5)) * (chased ? .6 : 1); Z.px += (to - Z.px) * (1 - Math.exp(-dt / .7));
  const first = Z.W.findIndex(w => w > base * 1.08), lo = first < 0 ? n : first - 1;      /* steps closer than your own view are skipped */
  const now = performance.now() / 1000, up = Math.max(Z.lv, lo) + 1, down = Z.lv > lo ? Z.lv - 1 : -1;
  if (Z.dir){ Z.t += dt / (Z.dir > 0 ? .75 : .6); if (Z.t >= 1){ if (Z.dir < 0){ Z.lv = Z.to; Z.snap = 1; } Z.dir = 0; Z.at = now; } return; }
  if (S.wreck || S.uiPaused && !Z.jump) return;
  if (Z.jump || Math.abs((S.distance || 0) - (PX.lastDist || 0)) > 60){ Z.jump = 0; let q = lo; for (let i = lo + 1; i <= n; i++) if (v > Z.V[i]) q = i; Z.lv = q > lo ? q : 0; return; }
  if (up <= n && v > Z.V[up] && now - Z.at > .5){ Z.from = Z.lv; Z.lv = up; Z.dir = 1; Z.t = 0; Z.snap = 1; }
  else if (down >= 0 && v < Z.V[Z.lv] * .84 && now - Z.at > .9){ Z.to = down > lo ? down : 0; Z.dir = -1; Z.t = 0; }
  else if (up <= n && v > Z.V[up] * .72) Z.ahead = up; else if (down >= 0 && v < Z.V[Z.lv]) Z.ahead = down > lo ? down : -1;
}
/* the last picture melts into the new one, and the new one glides to its size */
function pxZoomGlide(RW, RH, sc, x, y, g, h){
  const Z = PXZ; if (!Z.dir && !(Z.fade > 0)) return;
  const c = road.getContext("2d"), mk = n => { const q = Z[n] || (Z[n] = document.createElement("canvas")); if (q.width !== RW || q.height !== RH){ q.width = RW; q.height = RH; } return q; };
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (Z.dir && h){ const e = Z.t * Z.t * (3 - 2 * Z.t), t = Z.dir > 0 ? 1 - e : e, k = Math.pow(h.ppm / g.ppm, t), dy = ((h.roadY0 + (S.lat || 0) * h.lanePx) - (g.roadY0 + (S.lat || 0) * g.lanePx)) * t * sc;
    if (k > 1.002){ const q = mk("cv"), d = q.getContext("2d"); d.drawImage(road, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(q, x * sc * (1 - k), y * sc * (1 - k) + dy, RW * k, RH * k); } }
  if (Z.fade > 0){ c.globalAlpha = Math.min(1, Z.fade); c.drawImage(Z.old, 0, 0); c.globalAlpha = 1; }
}
function drawPixelRoad(){
  const stage = road.parentElement;
  const cw = stage ? stage.clientWidth : roadW, ch = stage ? stage.clientHeight : roadH;
  if (!cw || !ch) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const RW = Math.round(cw * dpr), RH = Math.round(ch * dpr);
  if (road.width !== RW || road.height !== RH){ road.width = RW; road.height = RH; }
  const viewKey = PX_VIEWS[S.viewDist] ? S.viewDist : "wide";
  const view = PX_VIEWS[viewKey];
  /* integer fit: pick the whole-number upscale nearest the target
     frame height, then size the virtual frame to fill the canvas
     exactly at that scale. (Flooring the scale instead left huge
     letterbox bars whenever the ratio sat just under a whole
     number — the old "game doesn't fill the screen" bug.) */
  const fitBest = Math.max(1, Math.round(Math.min(RW / (view.vh * cw / ch), RH / view.vh)));
  /* Sharp / Balanced / Smooth: each step makes the pixels one size bigger */
  const fitScale = Math.max(fitBest, Math.min(fitBest + (PX.coarse || 0), Math.floor(RH / 160)));
  PX.fitScale = fitScale;
  const VH = Math.max(PX.coarse ? 160 : 180, Math.round(RH / fitScale));
  const VW = Math.max(300, Math.round(RW / fitScale));
  /* The world keeps its chunky pixels on PX.cv. From the cars on (65) the frame moves
     to PX.hi, the same picture with PX.fine times more pixels, so cars can be sharper. */
  const fine = PX.fine = fitScale <= 3 ? fitScale : fitScale % 3 === 0 ? 3 : 2;
  /* Finer maps (hd in 61c) are painted with smaller pixels than the frame: PX.wq = world pixels per frame pixel.
     Only steps that keep both the world and its cars on whole screen pixels are used. */
  const wq0 = PWS.hd(S.mode) && !PX.coarse && !PX.low ? fitScale / Math.max(1, Math.round(fitScale * 0.6)) : 1, wq = PX.wq = Number.isInteger(+(fine / wq0).toFixed(4)) ? wq0 : 1, CW = Math.round(VW * wq), CH = Math.round(VH * wq);
  if (PX.cv.width !== CW || PX.cv.height !== CH){ PX.cv.width = CW; PX.cv.height = CH; }
  /* same pixel size as the screen: draw straight onto it and skip a full-screen copy */
  const straight = fine === fitScale;
  if (!PX.hi) PX.hi = document.createElement("canvas");
  if (!straight && (PX.hi.width !== VW * fine || PX.hi.height !== VH * fine)){ PX.hi.width = VW * fine; PX.hi.height = VH * fine; }
  PX.late = [];
  let c = PX.cv.getContext("2d");
  c.imageSmoothingEnabled = false;
  const now = performance.now() / 1000;
  const dt = Math.min(0.05, PX.lastT ? now - PX.lastT : 0.016); PX.lastT = now;
  let cond = PX_PAL[S.cond] ? S.cond : "day";
  if (S.mode === "desert" && (cond === "day" || cond === "sunset")) cond = "desert";
  if (S.cond === "cycle"){ const ph = ((S.time || 0) % 240) / 240; PX.sunT = ph;
    cond = ph < 0.38 ? "day" : ph < 0.52 ? "sunset" : ph < 0.86 ? "night" : "sunset"; }
  const pal = PX_PAL[cond];
  const night = cond === "night" || S.mode === "tunnel";
  const indoor = ["tunnel","dyno","mechanic","meet"].includes(S.mode);
  const onDyno = S.mode === "dyno" && !document.body.classList.contains("ui-home"), dynoUp = onDyno && ch > cw;   /* car on the rollers, beside the dyno screen (96g) */
  const dynoAt = onDyno ? dynoFrame(VW, VH, dynoUp, Math.min(VW, RW / fitScale)) : null;   /* the room and where the car stands in it: 61m */
  const camZoom = onDyno ? dynoAt.ppm * view.metres / VW : { chase:1, chasefar:0.74, cockpit:1.22, hood:1.42, roof:0.8, bumper:1.55 }[S.camera] || 1;
  /* dynamic zoom-out with speed, exponentially smoothed (tau ~0.65 s,
     frame-rate independent). Pixels-per-metre is continuous: stepping
     it made every parallax layer teleport when the step crossed,
     because layer offset was distance x ppm. Instead the scroll
     position is integrated from distance deltas at the current ppm,
     so zoom changes scale the world around the car smoothly and
     layers (scrollPx x factor) never jump. Final positions still
     snap to whole virtual pixels, keeping the pixel-art look. */
  const isHome = document.body.classList.contains("ui-home");
  const homePortrait = isHome && cw < ch;
  const HF = isHome && window.HOMEFX || null; if (HF) HF.tick(now, homePortrait);          /* 98p: car changes on the main screen */
  pxZoomStep(dt, isHome || onDyno, view.metres);
  const metresAt = lv => homePortrait ? 17 : isHome ? Math.min(view.metres, HF ? HF.metres : 19) : lv ? Math.max(view.metres, PXZ.W[lv]) : view.metres; /* portrait home: car big in its band */
  const metres = metresAt(PXZ.lv);
  const ppm = (VW / metres) * camZoom;       /* pixels per metre */
  if (PXZ.snap){ PXZ.snap = 0; const q = PXZ.old || (PXZ.old = document.createElement("canvas")); if (q.width !== RW || q.height !== RH){ q.width = RW; q.height = RH; } const d = q.getContext("2d"); d.imageSmoothingEnabled = false; d.drawImage(road, 0, 0); PXZ.fade = 1.15; }
  else if (PXZ.fade > 0) PXZ.fade = Math.max(0, PXZ.fade - dt / .20);
  if (PX.lastDist === null || Math.abs((S.distance || 0) - PX.lastDist) > 60)
    PX.scrollPx = (S.distance || 0) * ppm;
  else PX.scrollPx += ((S.distance || 0) - PX.lastDist) * ppm;
  PX.lastDist = S.distance || 0;
  const dist = S.distance || 0;
  /* home preview: hero sits right of the menu panel, above DRIVE and
     the orientation bar — never covered by them */
  /* start screen: the car stands in the free space between its name and the rows or paints, on any phone.
     Offsets, not screen rectangles, because the page may be turned sideways. */
  if (isHome && !(now - (PX.homeAt || -9) < 0.4 && PX.homeUp === homePortrait)){
    const a = $("uiHomePanel"), b = $("homeCar"), d = $("homePaint"); PX.homeAt = now; PX.homeUp = homePortrait;
    if (a && b && d && b.offsetHeight){
      const y0 = homePortrait ? a.offsetTop + a.offsetHeight + 6 : b.offsetTop + b.offsetHeight + 16, y1 = homePortrait ? b.offsetTop - 12 : d.offsetTop - 14;
      PX.homeFit = { x:(b.offsetLeft + b.offsetWidth / 2) / cw, w:b.offsetWidth / cw, y:clamp(y1 / ch, 0.4, 0.75), h:Math.max(60, y1 - y0) / ch }; }
  }
  const homeFit = isHome && (HF && HF.fit || PX.homeFit) || { x:homePortrait ? 0.50 : 0.68, w:0.44, y:0.60, h:0.2 };
  const playerX = isHome ? VW / 2 + (homeFit.x - 0.5) * RW / fitScale
    : onDyno ? dynoAt.x : VW * (view.playerX + (Math.min(view.playerX, .12) - view.playerX) * PXZ.px - (S.camera === "bumper" || S.camera === "hood" ? 0.04 : 0));
  const laneList = lanesForMode();
  const maxLat = Math.max(0.66, ...laneList.map(l => Math.abs(l)));
  /* a dashboard along the bottom (96l): the whole road, every lane of it, has to stay above it. The lanes also
     move a little closer together, so the far lane does not end up behind the dials */
  const dashTop = !isHome && !onDyno && window.DASH ? DASH.top() : 0;
  /* everything that depends on the scale, for this step of the view or another one */
  const geo = lv => {
    const m = metresAt(lv), far = lv ? view.metres / m : 1;                  /* 1 near, 0.28 far */
    const zoom = Math.max(0.45, Math.min(1.15, 34 / view.metres)) * Math.pow(far, .75) *
      Math.sqrt(VH / view.vh) * Math.sqrt(camZoom);                         /* scenery scale */
    let lanePx = view.lanePx * (VH / view.vh) * (0.82 + 0.18 * camZoom) * Math.pow(far, .4);
    let horizon = VH * (isHome ? (homePortrait ? 0.34 : 0.40)
      : view.horizon - (S.camera === "roof" ? 0.07 : document.body.classList.contains("rl-cock") ? 0.085 : 0));
    let roadY0 = VH * (isHome ? homeFit.y : onDyno ? dynoAt.y
      : view.roadY + (S.camera === "bumper" ? 0.03 : S.camera === "roof" ? -0.03 : document.body.classList.contains("rl-cock") ? -0.085 : 0));
    if (dashTop){
      const over = roadY0 + (maxLat + ROAD_EDGE) * lanePx - dashTop * VH;
      if (over > 0){ const was = roadY0; lanePx *= 1 - 0.15 * Math.min(1, over / (0.12 * VH)); roadY0 = dashTop * VH - (maxLat + ROAD_EDGE) * lanePx; horizon -= (was - roadY0) * 0.85; }
    }
    return { ppm:VW / m * camZoom, zoom, lanePx, horizon, roadY0, roadOff:(maxLat + ROAD_EDGE) * lanePx }; };
  const geoNow = geo(PXZ.lv), geoTo = PXZ.dir ? geo(PXZ.dir > 0 ? PXZ.from : PXZ.to) : null;
  PXZ.next = PXZ.ahead ? geo(Math.max(0, PXZ.ahead)) : null;                /* 64 paints its scenery in advance */
  const { zoom, lanePx, horizon, roadY0 } = geoNow, roadTopOff = geoNow.roadOff, roadBotOff = geoNow.roadOff;
  PX.aheadM = (VW - playerX) / ppm;
  const elevHere = pxElev(dist);
  const groundAt = (wx) => roadY0 - (pxElev(wx) - elevHere) * ppm * 0.55;
  const shake = ((S.shake || 0) + (isHome || onDyno ? 0 : FEEL.cam())) * 3;
  PX.shakeX = (Math.sin(now * 39.7) + Math.sin(now * 61.3) * 0.6) / 1.6 * shake * 0.5;
  PX.shakeY = (Math.cos(now * 47.9) + Math.sin(now * 71.7) * 0.6) / 1.6 * shake * 0.35;
  c.save();
  c.translate(Math.round(PX.shakeX), Math.round(PX.shakeY));
