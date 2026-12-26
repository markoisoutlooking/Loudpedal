  /* ---------- weather + air ---------- */
  const roofed = S.mode === "dyno" || S.mode === "mechanic" || (S.mode === "tunnel" && S.inTunnel);
  const airV = (S.speed || 0) * ppm * 0.45;                    /* driving pushes the weather backwards */
  const wrap = (v, n) => ((v % n) + n) % n;
  /* speed you can see: the grain of the road and the grass draws out into streaks from about 55 mph, more with every mile an hour. They lie on the ground and move with it */
  const rush = isHome || onDyno ? 0 : clamp((Math.abs(S.speed || 0) - 24) / 44, 0, 1);
  if (rush > 0){ const top = roadY0 - roadTopOff + 1, h = roadTopOff + roadBotOff - 2, n = Math.round(10 + rush * 30), len = (S.speed || 0) * ppm * (0.10 + rush * 0.12), span = VW + len * 2;
    for (let i = 0; i < n; i++){ const under = i % 4 === 3, y = under ? roadY0 + roadBotOff + 2 + pxHash(i * 17) * 26 : top + pxHash(i * 11) * h, near = under ? 1.25 : 0.86 + 0.28 * (y - top) / h, x = wrap(pxHash(i * 7) * span * 3 - dist * ppm * near, span) - len;
      c.fillStyle = (i % 3 ? "rgba(236,240,246," : "rgba(12,14,18,") + ((under ? 0.10 : 0.07) + rush * 0.15).toFixed(3) + ")"; c.fillRect(Math.round(x), Math.round(y), Math.round(len * (0.5 + pxHash(i * 5) * 0.8)), 1); } }
  if (!roofed && (cond === "rain" || cond === "storm")){
    const hard = cond === "storm", n = hard ? 130 : 84, slant = Math.min(5, 1 + (hard ? 1.5 : 0) + Math.abs(S.speed || 0) * 0.07);
    for (let layer = 0; layer < 2; layer++){                   /* thin far drops, longer near ones */
      const v = layer ? 620 : 380, len = layer ? 9 : 5; c.fillStyle = layer ? "rgba(214,228,238,.42)" : "rgba(196,212,224,.24)"; c.beginPath();
      for (let i = 0; i < n; i++){ const k = i + layer * 200, y = wrap(pxHash(k * 13) * VH + now * v, VH + 20) - 10, x = wrap(pxHash(k * 7) * VW - now * (40 + airV * (layer ? 1 : 0.5)) - y * slant * 0.18, VW + 20) - 10;
        c.rect(Math.round(x), Math.round(y), 1, len); c.rect(Math.round(x - slant * 0.5), Math.round(y + len), 1, len); } c.fill();
    }
    c.fillStyle = "rgba(220,232,240,.34)"; c.beginPath();      /* splashes on the road */
    for (let i = 0; i < 34; i++){ const t = now * 5 + i * 0.37, s = Math.floor(t), f = t - s, x = wrap(pxHash(s * 3.1 + i) * VW - f * airV * 0.4, VW), y = roadY0 - roadTopOff + 5 + pxHash(s * 1.7 + i * 5) * (roadTopOff + roadBotOff - 10); if (f < 0.35) c.rect(Math.round(x), Math.round(y), 2, 1); else if (f < 0.7){ c.rect(Math.round(x - 2), Math.round(y - 1), 1, 1); c.rect(Math.round(x + 3), Math.round(y - 1), 1, 1); } }
    c.fill();
    if (hard){ const cell = Math.floor(now * 0.7), hit = pxHash(cell) > 0.90, f = now * 0.7 - cell;
      if (hit && f < 0.22){ const bx = VW * (0.2 + pxHash(cell * 3) * 0.6); let x = bx, y = 0; c.fillStyle = f < 0.12 ? "rgba(240,246,255,.95)" : "rgba(240,246,255,.4)"; for (let i = 0; i < 16; i++){ const nx = x + (pxHash(cell + i * 5) - 0.5) * 16; c.fillRect(Math.round(Math.min(x, nx)), Math.round(y), Math.max(2, Math.round(Math.abs(nx - x))), 2); c.fillRect(Math.round(nx), Math.round(y), 2, Math.ceil(horizon / 16) + 1); x = nx; y += horizon / 16; }
        c.fillStyle = "rgba(226,236,255," + (0.20 * (1 - f / 0.22)).toFixed(3) + ")"; c.fillRect(-4, -4, VW + 8, VH + 8); } }
  } else if (!roofed && cond === "snow"){
    for (let layer = 0; layer < 3; layer++){ const sz = layer + 1, v = 26 + layer * 22; c.fillStyle = ["rgba(255,255,255,.55)","rgba(255,255,255,.75)","rgba(255,255,255,.85)"][layer]; c.beginPath();
      for (let i = 0; i < 52 - layer * 14; i++){ const k = i + layer * 90; c.rect(Math.round(wrap(pxHash(k * 7) * VW + Math.sin(now * 0.9 + k) * 9 - now * (10 + airV * (0.25 + layer * 0.25)), VW + 8) - 4), Math.round(wrap(pxHash(k * 13) * VH + now * v, VH + 8) - 4), sz, sz); } c.fill(); }
  } else if (!roofed && cond === "fog"){                         /* drifting banks, thinner over the road */
    const top = horizon * 0.35, rt = roadY0 - roadTopOff; for (let i = 0; i < 9; i++){ const y = top + (rt - top) * i / 9; c.fillStyle = "rgba(208,217,218," + (0.10 + Math.sin(i / 9 * 3.1) * 0.13).toFixed(3) + ")"; c.fillRect(-4, Math.round(y), VW + 8, Math.ceil((rt - top) / 9)); }
    c.fillStyle = "rgba(216,224,225,.10)"; c.fillRect(-4, Math.round(rt), VW + 8, VH - Math.round(rt));
    for (let i = 0; i < 7; i++){ const w = 190 + pxHash(i * 5) * 200, x = wrap(pxHash(i * 3) * 1400 - now * (9 + i * 2) - PX.scrollPx * (0.15 + i * 0.07), VW + w * 2) - w, y = horizon + (rt - horizon) * (0.1 + pxHash(i * 9) * 1.1); c.fillStyle = "rgba(222,229,229,.13)"; for (let q = 0; q < 4; q++) c.fillRect(Math.round(x + q * 17), Math.round(y - q * 4), Math.round(w - q * 34), 4 + (q ? 0 : 5)); }
  }
  if (!roofed){
    /* loose things in the air that belong to the place */
    const sn = seasonNow(), lt = sn === "autumn" ? 1 : sn === "winter" && S.mode !== "tunnel" ? 0 : sn === "spring" && S.mode !== "tunnel" && !NO_SEASON.includes(S.mode) || S.mode === "touge" || S.mode === "rally" ? 1 : S.mode === "desert" || S.mode === "topspeed" ? 2 : 0;
    if (lt === 1 && !["rain","storm","snow"].includes(cond)){ const cs = sn === "spring" ? (night ? ["#6a5a72","#5a4c66"] : ["#f0c4d2","#e6a9bd"]) : night ? ["#5a4034","#4a3034"] : ["#c98a3c","#a8583c"]; for (let i = 0; i < 16; i++){ c.fillStyle = cs[i & 1]; const x = wrap(pxHash(i * 7) * VW + Math.sin(now * 1.4 + i) * 18 - now * (12 + airV * 0.5), VW + 10) - 5, y = wrap(pxHash(i * 13) * VH + now * (18 + (i % 4) * 6), VH); c.fillRect(Math.round(x), Math.round(y), 2 + (Math.sin(now * 6 + i) > 0 ? 1 : 0), 1 + (i & 1)); } }
    if (lt === 2 && !["rain","storm","snow","fog"].includes(cond)){ if (!night){ c.fillStyle = "rgba(255,240,205,.16)"; for (let i = 0; i < 12; i++){ const w = 60 + pxHash(i * 4) * 160; c.fillRect(Math.round(wrap(pxHash(i * 6) * VW + Math.sin(now * 0.8 + i) * 22 - PX.scrollPx * 0.1, VW + w) - w), Math.round(horizon + 6 + i * 1.7 + Math.sin(now * 3 + i) * 1.2), Math.round(w), 1); } }
      c.fillStyle = "rgba(226,196,150,.30)"; for (let i = 0; i < 22; i++) c.fillRect(Math.round(wrap(pxHash(i * 7) * VW - now * (60 + (i % 5) * 26 + airV * 0.8), VW + 20) - 10), Math.round(roadY0 - roadTopOff - 6 + pxHash(i * 13) * (VH - roadY0 + roadTopOff)), 4 + i % 7, 1); }
  }
