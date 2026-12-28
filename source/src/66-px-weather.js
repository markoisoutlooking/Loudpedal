  /* ---------- weather + air ---------- */
  const roofed = S.mode === "dyno" || S.mode === "mechanic" || (S.mode === "tunnel" && S.inTunnel);
  const airV = (S.speed || 0) * ppm * 0.45;                    /* driving pushes the weather backwards */
  const wrap = (v, n) => ((v % n) + n) % n;
  /* speed you can see: the grain of the road and the grass draws out into streaks from about 60 mph, more with every mile an hour. They lie on the ground and move with it */
  const rush = isHome || onDyno ? 0 : clamp((Math.abs(S.speed || 0) - 27) / 41, 0, 1);
  if (rush > 0){ const top = roadY0 - roadTopOff + 1, h = roadTopOff + roadBotOff - 2, n = Math.round(10 + rush * 30), len = (S.speed || 0) * ppm * (0.10 + rush * 0.12), span = VW + len * 2;
    for (let i = 0; i < n; i++){ const under = i % 4 === 3, y = under ? roadY0 + roadBotOff + 2 + pxHash(i * 17) * 26 : top + pxHash(i * 11) * h, near = under ? 1.25 : 0.86 + 0.28 * (y - top) / h, x = wrap(pxHash(i * 7) * span * 3 - dist * ppm * near, span) - len;
      c.fillStyle = (i % 3 ? "rgba(236,240,246," : "rgba(12,14,18,") + ((under ? 0.10 : 0.07) + rush * 0.15).toFixed(3) + ")"; c.fillRect(Math.round(x), Math.round(y), Math.round(len * (0.5 + pxHash(i * 5) * 0.8)), 1); } }
  /* how far the wind of driving has carried the weather. Added up frame by frame: time x speed made it all jump when the car sped up */
  PX.air = (PX.air || 0) + (S.uiPaused ? 0 : airV * dt); const air = PX.air;
  if (!roofed && (cond === "rain" || cond === "storm")){
    const hard = cond === "storm", gust = Math.sin(now * 0.37) * 0.6 + Math.sin(now * 0.91 + 2) * 0.4, wind = hard ? 90 : 40;
    PX.wind = (PX.wind || 0) + (S.uiPaused ? 0 : wind * (1 + gust * 0.35) * dt);
    /* three depths. Far: many faint drops, so one small picture repeated, and only behind the road */
    const lean = (v, part) => Math.min(1.5, (wind + airV * part) / v), end = Math.round(roadY0 - roadTopOff);
    if (!PX.low && !(PX.coarse > 1)){ const t = pxRain(Math.round(lean(330, 0.45) * 8), hard), y0 = Math.round(wrap(now * 330, t.height)) - t.height, x0 = -Math.round(wrap(PX.wind + air * 0.45, t.width)); c.globalAlpha = 0.8 + gust * 0.14;
      for (let y = y0; y < end; y += t.height){ const h = Math.min(t.height, end - y); for (let x = x0; x < VW; x += t.width) c.drawImage(t, 0, 0, t.width, h, x, y, t.width, h); } c.globalAlpha = 1; }
    /* nearer: fewer and longer drops, slanted by the wind and your speed */
    for (const [k, v, part, len, n, a] of [[1, 560, 0.8, 13, 100, 0.30], [2, 860, 1.15, 22, 26, 0.44]]){ const s = lean(v, part), seg = Math.max(2, Math.min(len, Math.round(1 / Math.max(0.05, s)))); c.fillStyle = "rgba(212,227,238," + (a * (1 + gust * 0.18)).toFixed(2) + ")"; c.beginPath();
      for (let i = 0, m = Math.round(n * VW / 580 * (hard ? 1.5 : 1)); i < m; i++){ const h = i * 1.31 + k * 200, l = len * (0.7 + 0.6 * pxHash(h * 3)), x = wrap(pxHash(h * 7) * VW - PX.wind - air * part, VW + 40), y = wrap(pxHash(h * 13) * VH + now * v, VH + 40) - 30;
        for (let q = 0; q < l; q += seg) c.rect(Math.round(x - q * s), Math.round(y + q), 1, seg); } c.fill(); }
    /* splashes, fixed to the ground they fall on, bigger towards you */
    const g0 = roadY0 - roadTopOff - 8, gh = VH - g0; c.fillStyle = hard ? "rgba(204,220,232,.46)" : "rgba(226,238,246,.46)"; c.beginPath();
    for (let i = 0, n = hard ? 92 : 62; i < n; i++){ const t = now * 4.2 + i * 0.37, s = Math.floor(t), f = t - s, u = pxHash(s * 1.7 + i * 5), x = Math.round(wrap(pxHash(s * 3.1 + i) * VW - dist * ppm, VW)), y = Math.round(g0 + u * gh), z = u > 0.55 ? 2 : 1;
      if (f < 0.25) c.rect(x, y - z, 1, z + 1); else if (f < 0.55){ c.rect(x - z, y - z, 1, 1); c.rect(x + z, y - z, 1, 1); } else if (f < 0.8){ c.rect(x - z - 2, y, 2, 1); c.rect(x + z + 1, y, 2, 1); } }
    if (!isHome && !S.wreck && !heroBig && !S.carGone && hero.roofY) for (let i = 0; i < 9; i++){ const t = now * 6 + i * 0.61, s = Math.floor(t), f = t - s, x = hero.tailX + (hero.noseX - hero.tailX) * (0.24 + 0.40 * pxHash(s * 2.3 + i * 7)); if (f < 0.5) c.rect(Math.round(x - f * 8), Math.round(hero.roofY - 1 - f * 5), 1, 1); }      /* and drops that bounce off the roof */
    c.fill();
    if (hard){ const cell = Math.floor(now * 0.7), hit = pxHash(cell) > 0.90, f = now * 0.7 - cell;
      if (hit && f < 0.22){ const bx = VW * (0.2 + pxHash(cell * 3) * 0.6); let x = bx, y = 0; c.fillStyle = f < 0.12 ? "rgba(240,246,255,.95)" : "rgba(240,246,255,.4)"; for (let i = 0; i < 16; i++){ const nx = x + (pxHash(cell + i * 5) - 0.5) * 16; c.fillRect(Math.round(Math.min(x, nx)), Math.round(y), Math.max(2, Math.round(Math.abs(nx - x))), 2); c.fillRect(Math.round(nx), Math.round(y), 2, Math.ceil(horizon / 16) + 1); x = nx; y += horizon / 16; }
        c.fillStyle = "rgba(226,236,255," + (0.20 * (1 - f / 0.22)).toFixed(3) + ")"; c.fillRect(-4, -4, VW + 8, VH + 8); } }
  } else if (!roofed && cond === "snow"){
    for (let layer = 0; layer < 3; layer++){ const sz = layer + 1, v = 26 + layer * 22; c.fillStyle = ["rgba(255,255,255,.55)","rgba(255,255,255,.75)","rgba(255,255,255,.85)"][layer]; c.beginPath();
      for (let i = 0; i < 52 - layer * 14; i++){ const k = i + layer * 90; c.rect(Math.round(wrap(pxHash(k * 7) * VW + Math.sin(now * 0.9 + k) * 9 - now * 10 - air * (0.25 + layer * 0.25), VW + 8) - 4), Math.round(wrap(pxHash(k * 13) * VH + now * v, VH + 8) - 4), sz, sz); } c.fill(); }
  } else if (!roofed && cond === "fog"){                         /* drifting banks, thinner over the road */
    const top = horizon * 0.35, rt = roadY0 - roadTopOff; for (let i = 0; i < 9; i++){ const y = top + (rt - top) * i / 9; c.fillStyle = "rgba(208,217,218," + (0.10 + Math.sin(i / 9 * 3.1) * 0.13).toFixed(3) + ")"; c.fillRect(-4, Math.round(y), VW + 8, Math.ceil((rt - top) / 9)); }
    c.fillStyle = "rgba(216,224,225,.10)"; c.fillRect(-4, Math.round(rt), VW + 8, VH - Math.round(rt));
    for (let i = 0; i < 7; i++){ const w = 190 + pxHash(i * 5) * 200, x = wrap(pxHash(i * 3) * 1400 - now * (9 + i * 2) - PX.scrollPx * (0.15 + i * 0.07), VW + w * 2) - w, y = horizon + (rt - horizon) * (0.1 + pxHash(i * 9) * 1.1); c.fillStyle = "rgba(222,229,229,.13)"; for (let q = 0; q < 4; q++) c.fillRect(Math.round(x + q * 17), Math.round(y - q * 4), Math.round(w - q * 34), 4 + (q ? 0 : 5)); }
  }
  if (!roofed){
    /* loose things in the air that belong to the place */
    const sn = seasonNow(), lt = sn === "autumn" ? 1 : sn === "winter" && S.mode !== "tunnel" ? 0 : sn === "spring" && S.mode !== "tunnel" && !NO_SEASON.includes(S.mode) || S.mode === "touge" || S.mode === "rally" ? 1 : S.mode === "desert" || S.mode === "topspeed" ? 2 : 0;
    if (lt === 1 && !["rain","storm","snow"].includes(cond)){ const cs = sn === "spring" ? (night ? ["#6a5a72","#5a4c66"] : ["#f0c4d2","#e6a9bd"]) : night ? ["#5a4034","#4a3034"] : ["#c98a3c","#a8583c"]; for (let i = 0; i < 16; i++){ c.fillStyle = cs[i & 1]; const x = wrap(pxHash(i * 7) * VW + Math.sin(now * 1.4 + i) * 18 - now * 12 - air * 0.5, VW + 10) - 5, y = wrap(pxHash(i * 13) * VH + now * (18 + (i % 4) * 6), VH); c.fillRect(Math.round(x), Math.round(y), 2 + (Math.sin(now * 6 + i) > 0 ? 1 : 0), 1 + (i & 1)); } }
    if (lt === 2 && !["rain","storm","snow","fog"].includes(cond)){ if (!night){ c.fillStyle = "rgba(255,240,205,.16)"; for (let i = 0; i < 12; i++){ const w = 60 + pxHash(i * 4) * 160; c.fillRect(Math.round(wrap(pxHash(i * 6) * VW + Math.sin(now * 0.8 + i) * 22 - PX.scrollPx * 0.1, VW + w) - w), Math.round(horizon + 6 + i * 1.7 + Math.sin(now * 3 + i) * 1.2), Math.round(w), 1); } }
      c.fillStyle = "rgba(226,196,150,.30)"; for (let i = 0; i < 22; i++) c.fillRect(Math.round(wrap(pxHash(i * 7) * VW - now * (60 + (i % 5) * 26) - air * 0.8, VW + 20) - 10), Math.round(roadY0 - roadTopOff - 6 + pxHash(i * 13) * (VH - roadY0 + roadTopOff)), 4 + i % 7, 1); }
  }
