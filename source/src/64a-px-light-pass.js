  /* ---------- light: lamps, beams, shadows on the road (61j) ---------- */
  c = RUSH.close(c);
  PXA.tick({ dist, playerX:v0.playerX, ppm:v0.ppm, VW:v0.VW, dt });
  pxlTick(cond, now); PXL.px = v0.playerX; PXL.ppm = v0.ppm; PXL.dusk = cond === "sunset";
  if (!onDyno) weaArt.shade(c, E, V);                         /* the cloud over you takes the light from everything */
  pxLightWorld(c, { E, V, VW, VH, now, cond, horizon, roadY0, lanePx, ppm, dist, playerX, ground:groundAt, top:wRoadTop, bot:wRoadBot });
  if (wq !== 1) pxlToFrame(wq);
  PX.fine = fine; c.setTransform(1, 0, 0, 1, Math.round(PX.shakeX), Math.round(PX.shakeY)); }
