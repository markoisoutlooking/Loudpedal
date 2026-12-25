/* ================================================================
   POTHOLES, drawn on the road (called from 64, in world pixels).
   Each picture is made once per place, light and size: a broken edge of
   loose stones, the far wall of the hole, a dark floor, and standing
   water in the rain. 36c says where they are.
   ================================================================ */
function holePic(E, o, road, dirt){
  const w = Math.max(8, Math.round(o.len * E.ppm)), h = Math.max(5, Math.round(o.w * E.lanePx * 1.9)), key = 8e7 + (dirt ? 5e6 : 0) + o.seed * 400000 + Math.min(1999, w) * 200 + Math.min(99, h) * 2 + (o.deep > 0.6 ? 1 : 0);
  return PWS.tile(E, key, () => {
    const pad = Math.round(w * 0.35) + 4, W = w + pad * 2, H = h + 8, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d"), T = E.T[4], n = o.seed * 31 + 7, dot = (x, y, c, ww) => { g.fillStyle = c; g.fillRect(x, y, ww || 1, 1); };
    const floor = dirt ? "#4a3a28" : "#26262a", wall = dirt ? "#6e573a" : "#6d655a", rim = dirt ? "#b39a72" : "#9b9a94", wallH = 0.30 + o.deep * 0.28;
    const edge = a => 0.80 + 0.20 * Math.sin(a * 3 + n) * Math.sin(a * 5 + n * 1.7) + 0.10 * (pxHash(Math.floor((a + 3.1416) * 5.1) + n) - 0.5);
    /* cracks run out along the road first, so the hole covers where they start */
    const crack = T.c(dirt ? "#5a472f" : road, -0.34);
    for (let k = 0; k < 6; k++){ let x = W / 2 + (k % 2 ? 1 : -1) * w * 0.40, y = H / 2 + (pxHash(n + k) - 0.5) * h * 0.7; const len = w * (0.12 + 0.20 * pxHash(n + k * 3)); for (let i = 0; i < len; i++){ x += k % 2 ? 1 : -1; if (pxHash(n + k * 7 + i) < 0.3) y += pxHash(n + k * 11 + i) < 0.5 ? -1 : 1; if (y > 0 && y < H) dot(Math.round(x), Math.round(y), crack); } }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){
      const u = (x + 0.5 - W / 2) / (w / 2), v = (y + 0.5 - H / 2) / (h / 2), r = Math.hypot(u, v) / edge(Math.atan2(v, u)), z = pxHash(x * 1.7 + y * 23.1 + n);
      if (r > 1.28) continue;
      if (r > 1){ if (z < 0.42 - (r - 1) * 1.2) dot(x, y, T.c(rim, z < 0.12 ? 0.16 : -0.12)); continue; }           /* loose stones round it */
      if (r > 0.84){ dot(x, y, T.c(rim, v > 0.1 ? 0.14 + z * 0.1 : -0.10 - z * 0.12)); continue; }                  /* broken edge: the near lip catches the light */
      const down = (v + 0.84) / 1.68;
      if (E.wet && down > wallH * 0.7){ dot(x, y, T.c("#7f95a5", (down - 0.5) * -0.35 + (z < 0.10 ? 0.22 : 0))); continue; }
      if (down < wallH) dot(x, y, T.c(wall, -0.42 + down / wallH * 0.14 + (y % 2 ? 0.04 : 0)));                       /* the far wall: layers of the road */
      else dot(x, y, T.c(floor, z < 0.12 ? 0.18 : z < 0.24 ? 0.06 : -0.35));
    }
    return { cv, g, w:W, h:H, ax:W >> 1, ay:H >> 1, use:0 };
  });
}
/* the yellow warning sign, with a plate under it */
function roughSign(E){
  return PWS.tile(E, 9.6e7, () => {
    const z = E.z, T = E.T[4], q = Math.round(15 * z), k = z > 1.3 ? 2 : 1, tx = "ROUGH ROAD", pw = tx.length * 4 * k + 7, ph = 5 * k + 6, W = Math.max(q * 2 + 4, pw + 4), up = Math.round(13 * z), H = q * 2 + ph + up + 6, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d"), cx = W >> 1, o = { cv, g, w:W, h:H, ax:cx, ay:H - 2, use:0 }, box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
    const ink = T.c("#1b1d20"), yel = E.night ? T.e("#f2bd2c", 0.92) : T.c("#f5bf2a"), lt = E.night ? yel : T.c("#ffd95e");
    box(cx - 1, q * 2, 3, H - q * 2, T.c("#6d767d")); box(cx - 1, q * 2, 1, H - q * 2, T.c("#a3adb3"));
    for (let y = -q; y <= q; y++){ const w = q - Math.abs(y); box(cx - w, q + y + 1, w * 2 + 1, 1, ink); if (w > 2) box(cx - w + 2, q + y + 1, w * 2 - 3, 1, y < -q * 0.35 ? lt : yel); }
    /* a road with a hole in it, and the wheel going in */
    const u = Math.max(1, Math.round(z * 1.3)), y0 = q + Math.round(5 * z);
    box(cx - q * 0.52, y0, q * 0.32, u * 2, ink); box(cx + q * 0.22, y0, q * 0.32, u * 2, ink); box(cx - q * 0.24, y0 + u, u * 2, u * 3, ink); box(cx + q * 0.16, y0 + u, u * 2, u * 3, ink); box(cx - q * 0.2, y0 + u * 3, q * 0.42, u * 2, ink);
    pxDisc(g, cx, y0 - Math.round(q * 0.12), Math.max(3, Math.round(q * 0.24)), ink); pxDisc(g, cx, y0 - Math.round(q * 0.12), Math.max(1, Math.round(q * 0.09)), yel);
    const py = q * 2 + 4; box(cx - pw / 2 - 1, py - 1, pw + 2, ph + 2, ink); box(cx - pw / 2, py, pw, ph, yel); PWS.text(o, tx, -tx.length * 2 * k + 1, py + 3 - o.ay, ink, k);
    return o;
  });
}
/* q: { atX, latY, dyAt, sideY, a, b } from 64; a and b are the distances at the left and right edge */
function drawHoles(c, E, q){
  for (const s of stretchesIn(q.a, q.b)){
    const road = PWS.at(S.mode, s.at).road.c, dirt = S.mode === "offroad";
    if (!dirt) for (const p of s.patches){                     /* old repairs: darker tar with a sealed edge */
      const x = q.atX(p.dist), w = Math.round(p.len * E.ppm), h = Math.round(p.w * E.lanePx), y = q.latY(p.lat) - (h >> 1) + q.dyAt(p.dist); if (p.dist + p.len < q.a || p.dist > q.b) continue;
      c.fillStyle = E.T[4].c(road, -0.30); c.fillRect(x, y, w, h); c.fillStyle = E.T[4].c(road, -0.13); c.fillRect(x + 1, y + 1, w - 2, h - 2); }
    for (const o of s.holes) if (o.dist > q.a - 3 && o.dist < q.b + 3){ const p = holePic(E, o, road, dirt); if (p) PWS.put(c, p, q.atX(o.dist), q.latY(o.lat) + q.dyAt(o.dist)); }
    if (s.sign && s.sign > q.a - 4 && s.sign < q.b + 4){ const p = roughSign(E); if (p) PWS.put(c, p, q.atX(s.sign), q.sideY + q.dyAt(s.sign)); }
  }
}
