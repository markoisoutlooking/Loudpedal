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
  if (!onDyno) weaArt.air(c, { VW, VH, horizon, roadY0, top:roadTopOff, bot:roadBotOff, ppm, now, dt, roofed, cond, night, zoom, home:isHome });      /* rain, snow, fog, dust and lightning: 61t */
  if (!roofed && WEA.rain > .15 && !isHome && !S.wreck && !heroBig && !S.carGone && hero.roofY){ c.fillStyle = night ? "rgba(168,186,216,.4)" : "rgba(226,238,246,.46)"; for (let i = 0, n = Math.round(9 * Math.min(1, WEA.rain)); i < n; i++){ const t = now * 6 + i * 0.61, s = Math.floor(t), f = t - s, x = hero.tailX + (hero.noseX - hero.tailX) * (0.24 + 0.40 * pxHash(s * 2.3 + i * 7)); if (f < 0.5) c.fillRect(Math.round(x - f * 8), Math.round(hero.roofY - 1 - f * 5), 1, 1); } }      /* drops that bounce off the roof */
  if (!roofed){
    /* loose things in the air that belong to the place */
    const sn = seasonNow(), lt = sn === "autumn" ? 1 : sn === "winter" && S.mode !== "tunnel" ? 0 : sn === "spring" && S.mode !== "tunnel" && !NO_SEASON.includes(S.mode) || S.mode === "touge" || S.mode === "rally" ? 1 : S.mode === "desert" || S.mode === "topspeed" ? 2 : 0;
    if (lt === 1 && WEA.rain < .1 && cond !== "snow"){ const cs = sn === "spring" ? (night ? ["#6a5a72","#5a4c66"] : ["#f0c4d2","#e6a9bd"]) : night ? ["#5a4034","#4a3034"] : ["#c98a3c","#a8583c"]; for (let i = 0; i < 16; i++){ c.fillStyle = cs[i & 1]; const x = wrap(pxHash(i * 7) * VW + Math.sin(now * 1.4 + i) * 18 - now * 12 - air * 0.5, VW + 10) - 5, y = wrap(pxHash(i * 13) * VH + now * (18 + (i % 4) * 6), VH); c.fillRect(Math.round(x), Math.round(y), 2 + (Math.sin(now * 6 + i) > 0 ? 1 : 0), 1 + (i & 1)); } }
    if (lt === 2 && WEA.rain < .1 && cond !== "snow" && cond !== "fog"){ if (!night){ c.fillStyle = "rgba(255,240,205,.16)"; for (let i = 0; i < 12; i++){ const w = 60 + pxHash(i * 4) * 160; c.fillRect(Math.round(wrap(pxHash(i * 6) * VW + Math.sin(now * 0.8 + i) * 22 - PX.scrollPx * 0.1, VW + w) - w), Math.round(horizon + 6 + i * 1.7 + Math.sin(now * 3 + i) * 1.2), Math.round(w), 1); } }
      c.fillStyle = "rgba(226,196,150,.30)"; for (let i = 0; i < 22; i++) c.fillRect(Math.round(wrap(pxHash(i * 7) * VW - now * (60 + (i % 5) * 26) - air * 0.8, VW + 20) - 10), Math.round(roadY0 - roadTopOff - 6 + pxHash(i * 13) * (VH - roadY0 + roadTopOff)), 4 + i % 7, 1); }
  }
