/* ================================================================
   ROAD LIFE ART: animals, falling rocks, the supply plane,
   fireworks, the helicopter and police light bars.
   rlSpr turns a few round and flat shapes (in metres, y up, 0 = the
   ground) into a small shaded picture with a dark edge, one time per
   size, so everything has the same pixel size as the cars.
   ================================================================ */
const RL_CACHE = new Map();
const rlHex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
function rlTone(rgb, l){ const q = Math.round(clamp(l, -1, 1) * 4) / 4, f = q < 0 ? 1 + q * 0.62 : 1, w = q > 0 ? q * 0.42 : 0; return [rgb[0] * f + (255 - rgb[0] * f) * w, rgb[1] * f + (250 - rgb[1] * f) * w, Math.min(255, rgb[2] * (f + (q < 0 ? -q * 0.10 : 0)) + (225 - rgb[2] * f) * w * 0.9)]; }
/* e = ellipse, l = limb (thick line that can taper), p = flat polygon, b = lumpy rock */
const rE = (x, y, rx, ry, c, a, f) => ({ t:"e", x, y, rx, ry, c:rlHex(c), a:a || 0, f }), rL = (x0, y0, x1, y1, r0, r1, c, f) => ({ t:"l", x0, y0, x1, y1, r0, r1, c:rlHex(c), f }), rP = (p, c, s, f) => ({ t:"p", p, c:rlHex(c), s:s || 0, f });
function rlHit(s, x, y){
  if (s.t === "e"){ const dx = x - s.x, dy = y - s.y, C = Math.cos(s.a), Q = Math.sin(s.a), u = (dx * C + dy * Q) / s.rx, v = (-dx * Q + dy * C) / s.ry, d = u * u + v * v; if (d > 1) return null; const nx = u * C - v * Q, ny = u * Q + v * C; return s.f ? 0 : ny * 0.85 - nx * 0.28 - 0.04; }
  if (s.t === "l"){ const dx = s.x1 - s.x0, dy = s.y1 - s.y0, L2 = dx * dx + dy * dy || 1e-9, t = clamp(((x - s.x0) * dx + (y - s.y0) * dy) / L2, 0, 1), r = s.r0 + (s.r1 - s.r0) * t, ax = x - s.x0 - dx * t, ay = y - s.y0 - dy * t, d = Math.hypot(ax, ay); if (d > r) return null; return s.f ? 0 : (ay * 0.8 - ax * 0.35) / r - 0.05; }
  if (s.t === "b"){ const dx = x - s.x, dy = y - s.y, an = Math.atan2(dy, dx) + s.a, k = Math.floor((an / 6.2832 + 2) * 7), r = s.r * (0.82 + 0.2 * pxHash(s.n + (k % 7)) + 0.06 * Math.sin(an * 5 + s.n)), d = Math.hypot(dx, dy) / r; if (d > 1) return null; return dy / r * 0.8 - dx / r * 0.3 + (pxHash((k % 7) * 3 + s.n + (d > 0.55 ? 9 : 0)) - 0.5) * 0.55; }
  let inn = false; const p = s.p; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) inn = !inn; return inn ? s.s : null;
}
/* box = [left, right, top, bottom] in metres around the origin */
function rlSpr(key, k, box, make, night){
  const id = key + "|" + k + (night ? "n" : ""), hit = RL_CACHE.get(id); if (hit) return hit;
  const W = Math.ceil((box[0] + box[1]) * k) + 4, H = Math.ceil((box[2] + box[3]) * k) + 4, ox = Math.round(box[0] * k) + 2, oy = Math.round(box[2] * k) + 2, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d"), im = g.createImageData(W, H), D = im.data, list = make(), own = new Int16Array(W * H).fill(-1);
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++){ const x = (px - ox + 0.5) / k, y = (oy - py - 0.5) / k;
    for (let i = list.length - 1; i >= 0; i--){ const l = rlHit(list[i], x, y); if (l === null) continue; const c = rlTone(list[i].c, l + ((px + py) % 2 ? 0.05 : -0.05)), q = (py * W + px) * 4; D[q] = c[0]; D[q + 1] = c[1]; D[q + 2] = c[2]; D[q + 3] = 255; own[py * W + px] = i; break; } }
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++){ const i = py * W + px; if (own[i] >= 0) continue; let n = -1; if (px > 0 && own[i - 1] >= 0) n = i - 1; else if (px < W - 1 && own[i + 1] >= 0) n = i + 1; else if (py > 0 && own[i - W] >= 0) n = i - W; else if (py < H - 1 && own[i + W] >= 0) n = i + W; if (n < 0) continue; const c = list[own[n]].c, q = i * 4; D[q] = c[0] * 0.22; D[q + 1] = c[1] * 0.2; D[q + 2] = c[2] * 0.26; D[q + 3] = 255; }
  g.putImageData(im, 0, 0);
  if (night){ g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(10,14,42,.40)"; g.fillRect(0, 0, W, H); }
  const o = { cv, ox, oy }; if (RL_CACHE.size > 260) RL_CACHE.clear(); RL_CACHE.set(id, o); return o;
}
/* sizes move in small steps, so a zooming camera does not repaint every frame */
const rlK = m => Math.max(5, Math.round(Math.pow(1.09, Math.round(Math.log(m) / Math.log(1.09)))));
function rlPut(c, x, y, ppm, key, box, make, night, flip, sx){
  const D = PX.fine || 1, s = rlSpr(key, rlK(ppm * D), box, make, night); c.save(); c.scale(1 / D, 1 / D); c.translate(Math.round(x * D), Math.round(y * D)); if (flip || sx !== undefined) c.scale(flip ? -1 : sx, 1); c.drawImage(s.cv, -s.ox, -s.oy); c.restore();
}
const rlShadow = (c, x, y, w, a) => { c.fillStyle = "rgba(6,8,12," + (a || 0.3) + ")"; c.fillRect(Math.round(x - w / 2), Math.round(y) - 1, Math.round(w), 2); c.fillRect(Math.round(x - w * 0.36), Math.round(y) - 2, Math.round(w * 0.72), 4); };
const rlGlow = (c, x, y, r, rgb, a) => { c.save(); c.globalCompositeOperation = "lighter"; for (const [m, k] of [[1, 0.35], [0.66, 0.5], [0.36, 0.8]]){ c.globalAlpha = a * k; pxDisc(c, Math.round(x), Math.round(y), Math.max(1, Math.round(r * m)), "rgb(" + rgb + ")"); } c.restore(); };

/* ---------------- pictures ---------------- */
const rlLeg = (x, y, a, b, l1, l2, r, c, hoof) => { const kx = x + Math.sin(a) * l1, ky = y - Math.cos(a) * l1, fx = kx + Math.sin(b) * l2, fy = ky - Math.cos(b) * l2; return [rL(x, y, kx, ky, r, r * 0.55, c), rL(kx, ky, fx, fy, r * 0.52, r * 0.42, c), rL(fx, fy + 0.03, fx + 0.03, fy, r * 0.5, r * 0.55, hoof)]; };
function rlDeer(f, stag){ const P = [[0.9, 1.3, -0.9, -1.3, 0.05], [0.35, 0.2, -0.2, -0.9, 0], [-0.7, -1.0, 0.8, 0.3, 0.03], [-0.2, -1.3, 0.3, 0.9, 0.06]][f], b = "#a8703c", d = "#7d4f2a", h = "#2a211c", up = P[4];
  return [...rlLeg(0.40, 0.92 + up, P[0] - 0.25, P[1] - 0.2, 0.42, 0.48, 0.10, d, h), ...rlLeg(-0.46, 0.95 + up, P[2] + 0.25, P[3] + 0.2, 0.44, 0.48, 0.12, d, h),
    rE(-0.76, 1.13 + up, 0.09, 0.15, "#f4eee2", 0.5), rL(-0.44, 1.05 + up, 0.40, 1.05 + up, 0.29, 0.27, b), rE(0.02, 0.86 + up, 0.42, 0.09, "#e3cfa9"),
    ...rlLeg(0.46, 0.92 + up, P[0], P[1], 0.42, 0.50, 0.12, b, h), ...rlLeg(-0.50, 0.97 + up, P[2], P[3], 0.44, 0.50, 0.15, b, h),
    ...[[-0.3, 1.2], [-0.1, 1.24], [0.1, 1.21], [-0.2, 1.08], [0.02, 1.1]].map(q => rE(q[0], q[1] + up, 0.035, 0.03, "#e9d3a6", 0, 1)),
    rL(0.46, 1.12 + up, 0.78, 1.60 + up, 0.20, 0.10, b), rL(0.56, 1.08 + up, 0.80, 1.46 + up, 0.07, 0.05, "#e3cfa9"),
    ...(stag ? [rL(0.80, 1.76 + up, 0.62, 2.06 + up, 0.035, 0.03, "#d9c49a"), rL(0.62, 2.06 + up, 0.74, 2.34 + up, 0.03, 0.02, "#d9c49a"), rL(0.66, 2.0 + up, 0.48, 2.18 + up, 0.025, 0.02, "#d9c49a"), rL(0.86, 1.76 + up, 0.90, 2.10 + up, 0.035, 0.03, "#efdcb4"), rL(0.90, 2.10 + up, 1.06, 2.32 + up, 0.03, 0.02, "#efdcb4"), rL(0.89, 1.98 + up, 1.06, 2.08 + up, 0.025, 0.02, "#efdcb4")] : []),
    rE(0.68, 1.80 + up, 0.06, 0.13, d, 0.7), rL(0.82, 1.67 + up, 1.06, 1.56 + up, 0.125, 0.06, b), rE(1.10, 1.55 + up, 0.04, 0.04, "#1d1714"), rE(0.90, 1.70 + up, 0.03, 0.03, "#120d0b", 0, 1)]; }
function rlDuck(f, fly){ const s = f ? 0.07 : -0.07, w = fly ? (f ? 0.42 : -0.12) : 0; return [...(fly ? [] : [rL(0, 0.16, s, 0.03, 0.025, 0.02, "#f08a24"), rL(0.05, 0.16, 0.05 - s, 0.03, 0.025, 0.02, "#f08a24")]),
  rP([[-0.42, 0.44], [-0.28, 0.24], [-0.2, 0.40]], "#2b2f36"), rE(-0.02, 0.30, 0.31, 0.17, "#b9b4a8"), rE(0.18, 0.31, 0.15, 0.15, "#7c4a2e"), ...(fly ? [rL(-0.04, 0.34, -0.18, 0.40 + w, 0.11, 0.05, "#8d8a84")] : [rE(-0.06, 0.34, 0.20, 0.10, "#8d8a84", 0.12), rP([[-0.14, 0.33], [0.0, 0.33], [-0.02, 0.28], [-0.12, 0.28]], "#2f62c9")]),
  rL(0.22, 0.40, 0.25, 0.56, 0.07, 0.06, "#f3f1ea"), rE(0.27, 0.62, 0.11, 0.105, "#1f7a4a"), rL(0.36, 0.60, 0.47, 0.58, 0.04, 0.035, "#f2b431"), rE(0.31, 0.65, 0.02, 0.02, "#0c0d10", 0, 1)]; }
function rlDuckling(f, fly){ const s = f ? 0.04 : -0.04; return [...(fly ? [] : [rL(0, 0.09, s, 0.02, 0.018, 0.015, "#f08a24"), rL(0.03, 0.09, 0.03 - s, 0.02, 0.018, 0.015, "#f08a24")]), rE(-0.01, 0.17, 0.15, 0.10, "#f5cf3d"), rE(-0.04, 0.19 + (fly && f ? 0.06 : 0), 0.08, 0.05, "#c99a22"), rE(0.12, 0.29, 0.085, 0.08, "#f9dc5a"), rL(0.19, 0.28, 0.25, 0.27, 0.025, 0.02, "#ef7f1f"), rE(0.145, 0.31, 0.016, 0.018, "#15110c", 0, 1)]; }
const rlRock = (n, a) => [{ t:"b", x:0, y:0.55, r:0.60, n, a, c:rlHex(n % 2 ? "#8b8378" : "#9a8d7a") }];
function rlTyre(a){ const o = [rE(0, 0.42, 0.42, 0.42, "#23262b"), rE(0, 0.42, 0.31, 0.31, "#0f1114"), rE(0, 0.42, 0.27, 0.27, "#aeb6c0")]; for (let i = 0; i < 5; i++){ const q = a + i * 1.2566; o.push(rE(Math.cos(q) * 0.16, 0.42 + Math.sin(q) * 0.16, 0.055, 0.055, "#2c3138", 0, 1)); } o.push(rE(0, 0.42, 0.07, 0.07, "#e4e9ee")); return o; }
function rlTumble(a){ const o = []; for (let i = 0; i < 22; i++){ const q = a + i * 2.399, r = 0.16 + 0.34 * pxHash(i * 3.3), q2 = q + 0.9 + pxHash(i) * 0.8, r2 = 0.30 + 0.2 * pxHash(i * 7.7); o.push(rL(Math.cos(q) * r, 0.52 + Math.sin(q) * r, Math.cos(q2) * r2, 0.52 + Math.sin(q2) * r2, 0.028, 0.022, ["#8a6a3a", "#b08a4c", "#6c5029", "#cba563"][i % 4])); } return o; }
const rlStar = (cx, cy, R, r, n, a) => Array.from({ length:n * 2 }, (_, i) => { const q = a + i * Math.PI / n, k = i % 2 ? r : R; return [cx + Math.sin(q) * k, cy + Math.cos(q) * k]; });
const rlBadge = () => [rE(0, 0.6, 0.56, 0.56, "#1c3f8f"), rE(0, 0.6, 0.47, 0.47, "#2b5fd0"), rP(rlStar(0, 0.6, 0.50, 0.21, 5, 0), "#ffcf2e", 0), rP([[0, 0.6], ...rlStar(0, 0.6, 0.50, 0.21, 5, 0).slice(0, 2)], "#ffe88a", 0.4), rP([[0, 0.6], ...rlStar(0, 0.6, 0.50, 0.21, 5, 0).slice(8, 10)], "#ffe88a", 0.3), rP([[0, 0.6], ...rlStar(0, 0.6, 0.50, 0.21, 5, 0).slice(4, 6)], "#d99a12", -0.1), rE(0, 0.6, 0.12, 0.12, "#fff3c4")];
const RL_GIFT = { fuel:["#d8392c", "#f4efe4"], fix:["#2f7fe0", "#f4f8ff"], money:["#2f9e55", "#eaf7ea"], nitro:["#7a4fe0", "#f0eaff"] };
function rlCrate(gift){ const [a, w] = RL_GIFT[gift] || RL_GIFT.money, o = [rP([[-0.48, 0], [0.48, 0], [0.48, 0.80], [-0.48, 0.80]], "#b07d45"), rP([[-0.48, 0.70], [0.48, 0.70], [0.48, 0.80], [-0.48, 0.80]], "#d6a566", 0.2), rP([[-0.48, 0], [0.48, 0], [0.48, 0.09], [-0.48, 0.09]], "#7d5329"), rP([[-0.48, 0], [-0.38, 0], [-0.38, 0.8], [-0.48, 0.8]], "#8f6335"), rP([[0.48, 0], [0.38, 0], [0.38, 0.8], [0.48, 0.8]], "#7d5329"), rE(0, 0.40, 0.29, 0.29, a)];
  if (gift === "fuel") o.push(rP([[0, 0.60], [0.13, 0.38], [0.10, 0.26], [0, 0.22], [-0.10, 0.26], [-0.13, 0.38]], w, 0.1)); else if (gift === "fix") o.push(rP([[-0.06, 0.22], [0.06, 0.22], [0.06, 0.58], [-0.06, 0.58]], w), rP([[-0.18, 0.34], [0.18, 0.34], [0.18, 0.46], [-0.18, 0.46]], w)); else if (gift === "nitro") o.push(rP([[0.05, 0.62], [-0.14, 0.37], [-0.02, 0.37], [-0.06, 0.18], [0.14, 0.44], [0.02, 0.44]], w)); else o.push(rP(rlStar(0, 0.4, 0.21, 0.09, 5, 0), "#ffe26a")); return o; }
function rlChute(){ const o = []; for (const x of [-0.95, -0.32, 0.32, 0.95]) o.push(rL(x, 2.35, x * 0.35, 0.85, 0.018, 0.014, "#e8e4da", 1)); const N = 6, edge = b => Array.from({ length:8 }, (_, q) => { const a = q / 7 * Math.PI / 2; return [b * Math.cos(a), 2.35 + Math.sin(a) * 0.95]; }); for (let i = 0; i < N; i++){ const b0 = -1.15 + 2.3 * i / N, b1 = b0 + 2.3 / N; o.push(rP([...edge(b0), ...edge(b1).reverse(), [(b0 + b1) / 2, 2.44]], i % 2 ? "#f4efe4" : "#e2582c", 0.42 - i * 0.13)); } return o; }
function rlPlane(f){ return [rP([[-3.0, 0.95], [-2.55, 1.0], [-2.15, 0.2], [-2.9, 0.15]], "#d8392c", 0.1), rL(-2.8, 0.05, 1.3, 0, 0.16, 0.46, "#f1ead9"), rL(1.3, 0, 1.75, -0.02, 0.45, 0.30, "#d8392c"), rP([[-2.6, -0.02], [1.6, -0.10], [1.6, -0.24], [-2.4, -0.10]], "#d8392c"), rP([[-0.15, 0.30], [0.75, 0.34], [0.55, 0.78], [0.0, 0.74]], "#8fc4e0", 0.2), rP([[0.28, 0.3], [0.36, 0.3], [0.33, 0.78], [0.25, 0.76]], "#f1ead9"),
  rP([[-0.75, -0.18], [0.85, -0.12], [0.45, -0.52], [-1.0, -0.60]], "#c9c0ab", 0), rP([[-0.35, 0.90], [1.05, 0.94], [0.95, 0.78], [-0.45, 0.74]], "#e24a36", 0.3), rL(0.15, 0.3, 0.2, 0.8, 0.03, 0.03, "#5a5f68"), rL(0.7, -0.4, 0.85, -0.8, 0.05, 0.04, "#5a5f68"), rE(0.88, -0.86, 0.19, 0.19, "#1c1f24"), rE(0.88, -0.86, 0.08, 0.08, "#c4cad2"), rE(1.86, 0, 0.10, 0.12, "#ffd21f"), rP(f ? [[1.90, -0.75], [1.97, -0.75], [1.97, 0.75], [1.90, 0.75]] : [[1.90, -0.28], [1.98, -0.28], [1.98, 0.28], [1.90, 0.28]], "#6b717a")]; }
function rlHeli(f){ return [rL(-2.9, 0.25, -0.6, 0.18, 0.09, 0.22, "#1d3a78"), rP([[-3.25, 0.85], [-2.95, 0.88], [-2.7, 0.2], [-3.05, 0.1]], "#f0f2f5", 0.1), rE(-3.0, 0.45, 0.26, 0.26, f ? "#8a94a4" : "#59616f", 0, 1), rE(0.05, 0.0, 1.12, 0.62, "#1f4496"), rP([[-1.0, 0.06], [1.12, 0.06], [1.1, -0.14], [-0.95, -0.14]], "#f0f2f5", 0.1), rP([[0.30, 0.10], [1.05, 0.08], [0.86, 0.38], [0.36, 0.50]], "#a9dcf2", 0.25), rP([[-0.42, 0.12], [0.16, 0.12], [0.18, 0.48], [-0.36, 0.44]], "#6fa9c8", 0.1), rL(0, 0.55, 0, 0.88, 0.09, 0.06, "#5a626f"), rL(-0.55, -0.55, -0.6, -0.86, 0.04, 0.04, "#59616f"), rL(0.45, -0.55, 0.5, -0.86, 0.04, 0.04, "#59616f"), rL(-1.0, -0.90, 0.95, -0.90, 0.045, 0.045, "#c9d0da"), rL(0.95, -0.90, 1.12, -0.78, 0.045, 0.04, "#c9d0da"), rE(0.72, -0.55, 0.14, 0.12, "#fff3c4", 0, 1)]; }

/* ---------------- things on the road ---------------- */
function rlThing(c, o, near, v){
  const k = o.kind; if (!RL_KINDS[k]) return false; if (o.gone || (o.lat > v.heroLat + 0.05) !== near) return true;
  const x = v.onX(o.dist); if (x < -90 || x > v.VW + 90) return true;
  const s = 1 + o.lat * 0.10, ppm = v.ppm * s * 1.12, g = v.yOf(o.dist, o.lat), y = g - (o.y || 0) * v.ppm * 0.5, t = o.age || 0, n = v.night;
  if (k === "deer"){ if (!o.on){ rlShadow(c, x, g, ppm * 1.2, 0.22); rlPut(c, x, g, ppm, "deer1" + (o.phase > 0.5), [0.95, 1.2, 2.5, 0.05], () => rlDeer(1, o.phase > 0.5), n); return true; } const q = (t * 2.1 + o.phase) % 1, f = Math.floor(q * 4), hop = Math.max(0, Math.sin(q * Math.PI * 2 - 0.6)) * ppm * 0.55; rlShadow(c, x, g, ppm * (1.3 - hop / ppm * 0.6)); rlPut(c, x, g - hop, ppm, "deer" + f + (o.phase > 0.5), [1.3, 1.3, 2.5, 0.12], () => rlDeer(f, o.phase > 0.5), n); }
  else if (k === "duck"){ const f = Math.floor(t * (o.fly ? 14 : 7) + o.phase) % 2, m = ppm * 1.45; rlShadow(c, x, g, m * (o.baby ? 0.3 : 0.6), o.fly ? 0.15 : 0.3); rlPut(c, x, y - (o.fly || !f ? 0 : m * 0.03), m, (o.baby ? "dk" : "duck") + f + (o.fly ? "f" : ""), o.baby ? [0.2, 0.3, 0.42, 0.03] : [0.46, 0.52, 0.9, 0.05], () => (o.baby ? rlDuckling : rlDuck)(f, o.fly), n); }
  else if (k === "oil"){ const w = Math.round(4.6 * v.ppm * s), h = Math.max(5, Math.round(v.lanePx * 0.62)); for (let j = 0; j < h; j++){ const q = (j + 0.5) / h * 2 - 1, hw = Math.sqrt(1 - q * q) * w / 2 * (0.82 + 0.18 * Math.sin(j * 0.9 + o.seed)), off = Math.sin(j * 0.5 + o.seed) * 4; c.fillStyle = "rgba(9,9,14,.86)"; c.fillRect(Math.round(x - hw + off), g - (h >> 1) + j, Math.round(hw * 2), 1); if (j > 1 && j < h - 2){ const cs = ["#7a4fd0", "#2f8fd8", "#33b58a", "#d6a13a", "#d0508a"]; for (let i = 0; i < 6; i++){ const u = pxHash(i * 5.1 + j * 0.4 + o.seed), a = 0.18 + 0.22 * Math.max(0, Math.sin(v.now * 2 + i + j * 0.6)); c.globalAlpha = a; c.fillStyle = cs[(i + (j >> 1)) % 5]; c.fillRect(Math.round(x + (u - 0.5) * hw * 1.5 + off), g - (h >> 1) + j, Math.round(4 + u * 9), 1); } c.globalAlpha = 1; } } }
  else if (k === "rock"){ const f = Math.floor((o.spin || 0) * 2.5) % 8, sz = ppm * o.size, id = Math.floor(o.phase); rlShadow(c, x, g, sz * 1.1); rlPut(c, x, y, sz, "rock" + id + "_" + f, [0.8, 0.8, 1.35, 0.15], () => rlRock(id, f * 0.785), n); if (o.on && o.lat < o.rest && Math.random() < 0.3) PX.parts.push({ x, y:g, vx:-3, vy:-9, life:0.6, max:0.6, col:"rgba(172,154,126,", size:4 }); }
  else if (k === "wheel"){ const f = Math.floor(t * 9) % 6; rlShadow(c, x, g, ppm * 0.8); rlPut(c, x, y, ppm * 1.15, "whl" + f, [0.5, 0.5, 0.95, 0.05], () => rlTyre(-f * 0.21), n); }
  else if (k === "tumble"){ if (!o.on) return true; const f = Math.floor(t * 9 + o.phase) % 8, h = Math.abs(Math.sin(t * 4 + o.phase)) * ppm * 0.35; rlShadow(c, x, g, ppm * o.size); rlPut(c, x, g - h, ppm * o.size * 1.1, "tmb" + f, [0.65, 0.65, 1.2, 0.12], () => rlTumble(-f * 0.785), n); }
  else if (k === "badge"){ const b = Math.sin(v.now * 4) * 2, turn = Math.cos(v.now * 3.2); rlShadow(c, x, g, ppm * 0.9 * Math.abs(turn) + 4); if (n) rlGlow(c, x, g - ppm * 0.95 + b, ppm, "80,140,255", 0.16); rlPut(c, x, g - ppm * 0.32 + b, ppm * 1.25, "badge", [0.62, 0.62, 1.22, 0.05], rlBadge, false, false, Math.abs(turn) < 0.16 ? 0.16 : turn); }
  else if (k === "supply"){ const m = ppm * 1.15, land = o.y < 0.15, sw = land ? 0 : Math.sin(v.now * 2.2) * 5; rlShadow(c, x, g, m); if (!land) rlPut(c, x + sw, y, m, "chute", [1.2, 1.2, 3.4, 0], rlChute, n); else for (let i = 0; i < 4; i++){ const q = (v.now * 0.9 + i / 4) % 1; c.fillStyle = "rgba(255,226,110," + (1 - q).toFixed(2) + ")"; c.fillRect(Math.round(x + Math.sin(i * 2.6 + o.phase) * m * 0.6), Math.round(g - q * m * 1.5), 2, 2); } rlPut(c, x + sw * 0.5, y - (land ? Math.abs(Math.sin(v.now * 4)) * 2 : 0), m, "crate" + o.gift, [0.55, 0.55, 0.9, 0.05], () => rlCrate(o.gift), n); }
  return true;
}
const RL_KINDS = { deer:1, duck:1, oil:1, rock:1, wheel:1, tumble:1, badge:1, supply:1 };

/* ---------------- cars with a story ---------------- */
/* a light bar for cars that were not built as police cars; low = hidden lights in the nose */
function rlLightbar(c, r, L, t, on, low){
  const f = Math.floor(t * 4) % 2, w = Math.max(3, Math.round(L * 0.055)), h = Math.max(2, Math.round(L * 0.024)), x = low ? r.noseX - L * 0.05 : (r.noseX + r.tailX) / 2 - L * 0.03, y = low ? r.beltY + L * 0.045 : r.roofY - h;
  if (!low){ c.fillStyle = "#14161b"; c.fillRect(Math.round(x - w - 1), Math.round(y) - 1, w * 2 + 2, h + 2); }
  [["#ff3b30", "#7a1414", "255,60,50"], ["#3b82f6", "#173a7a", "60,120,255"]].forEach((q, i) => { const lit = on && f === i, X = low ? x - i * w * 0.9 : x + (i ? 0 : -w); c.fillStyle = lit ? q[0] : q[1]; c.fillRect(Math.round(X), Math.round(y), low ? Math.max(2, w >> 1) : w, h); if (lit) rlGlow(c, X + w / 2, y + h / 2, L * 0.13, q[2], 0.30); });
}
/* stripes, cross, ladder and lights on the ambulance and the fire truck you drive for a job */
function workMarks(c, r, L, kind, t){
  const fire = kind === "fire", W = r.noseX - r.tailX, H = r.wy - r.roofY, D = PX.fine || 1, q = Math.max(1, Math.round(L * 0.012 * D) / D), at = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x * D) / D, Math.round(y * D) / D, w, h); };
  if (fire){                                                     /* the white box in red: multiplied, so its edges and ribs stay */
    const pt = (x, y) => [r.tailX + W * x, r.roofY + H * y], poly = (col, a) => { c.fillStyle = col; c.beginPath(); a.forEach((p, i) => c[i ? "lineTo" : "moveTo"](...pt(...p))); c.fill(); };
    c.save(); c.globalCompositeOperation = "multiply"; poly("#d8281f", [[0.006, -0.29], [0.51, -0.345], [0.51, 0.665], [0.006, 0.70]]); poly("#a81a16", [[0.51, -0.345], [0.692, -0.38], [0.697, -0.23], [0.60, -0.20], [0.545, 0.04], [0.53, 0.665], [0.51, 0.665]]); c.restore();
    const y = r.roofY - q * 3.2, x = r.tailX + W * 0.06, w = W * 0.62; at(x, y, w, q, "#e3e7ee"); at(x, y + q * 2.2, w, q, "#aab2bd"); for (let i = 0; i <= 9; i++) at(x + w * i / 9.4, y, q, q * 3, "#c6ccd6"); at(r.tailX + W * 0.05, r.roofY + H * 0.52, W * 0.60, q * 2, "#f4f2ec"); at(r.tailX + W * 0.05, r.roofY + H * 0.52 + q * 2, W * 0.60, q * 0.8, "#f2b52a"); }
  else { const X = r.tailX + W * 0.30, Y = r.roofY + H * 0.40; at(r.tailX + W * 0.05, r.roofY + H * 0.60, W * 0.56, q * 2, "#d8251c"); at(X - q * 1.1, Y - q * 3.2, q * 2.2, q * 6.4, "#d8251c"); at(X - q * 3.2, Y - q * 1.1, q * 6.4, q * 2.2, "#d8251c"); }
  rlLightbar(c, fire ? Object.assign({}, r, { tailX:r.tailX + W * 0.62 }) : r, L, t, true, false);
}
function rlMovers(c, near, v){
  for (const m of S.movers){
    if ((m.lat > v.heroLat + 0.05) !== near) continue; const L = m.len * v.ppm * (1 + m.lat * 0.10), x = v.onX(m.dist) - L / 2; if (x + L < -30 || x > v.VW + 30) continue; const g = v.yOf(m.dist, m.lat), amb = m.kind === "ambulance", A = PXA.of(m, m.len);
    const r = pxCarFine(c, x, g, L, amb ? "van" : m.style, amb ? "#f6f7f8" : "#22252c", { fade:A.fade, grow:A.grow, spin:m, wheelRot:m.dist / 0.33, brake:!!m.wreck, hazard:!!m.wreck, blink:BLINK.car(m), time:(S.time || v.now) + m.phase, night:v.night, lights:!m.wreck, speed:m.speed, seed:4, lenM:m.len, yaw:Math.sin(m.yaw || 0), damage:amb ? 0 : (3 - m.hits) * 32, hurt:amb || !window.DENT ? m._hurt : DENT.by(m, (3 - m.hits) * 32), wheelKind:"steelie", rim:"#aab2bd" });
    if (amb && A.fade > .6){ rlLightbar(c, r, L, v.now + m.phase, true, false); const D = PX.fine || 1, q = Math.max(1, Math.round(L * 0.018 * D) / D), X = Math.round((r.tailX + (r.noseX - r.tailX) * 0.30) * D) / D, Y = Math.round((r.roofY + (r.wy - r.roofY) * 0.42) * D) / D; c.fillStyle = "#d8251c"; c.fillRect(X - q * 0.75, Y - q * 2.2, q * 1.5, q * 4.4); c.fillRect(X - q * 2.2, Y - q * 0.75, q * 4.4, q * 1.5); }
    if (m.wreck && Math.random() < 0.4) PX.parts.push({ x:x + L * 0.8, y:g - L * 0.2, vx:-6, vy:-22, life:1.1, max:1.1, col:"rgba(70,72,80,", size:5 });
    if (!amb && !m.wreck && Math.random() < 0.25) (S.bits = S.bits || []).push({ dist:m.dist - 2, lat:m.lat, y:0.9, vx:m.speed * 0.7, vy:rnd(1, 4), t:0, life:0.9, col:"#4fc27a", bill:1 });
    const want = amb ? "" : m.wreck ? "STOPPED" : "ROBBERS"; if (want){ c.font = "bold 9px sans-serif"; c.textBaseline = "alphabetic"; const tw = c.measureText(want).width, X = Math.round(x + L / 2 - tw / 2), Y = Math.round(r.roofY) - 8; c.fillStyle = "rgba(16,19,25,.85)"; c.fillRect(X - 4, Y - 9, Math.round(tw) + 8, 12); c.fillStyle = m.wreck ? "#4df07a" : "#ff6a5a"; c.fillText(want, X, Y); for (let i = 0; i < m.hits && !m.wreck; i++){ c.fillStyle = "#ff6a5a"; c.fillRect(X + Math.round(tw / 2 - m.hits * 3.5) + i * 7, Y - 14, 5, 3); } }
  }
}
/* ---------------- in the air ---------------- */
function rlSky(c, v){
  for (const k of S.sky){
    if (k.kind === "plane"){ const x = v.VW * (-0.2 + k.t * 0.17), y = v.VH * 0.44 + Math.sin(k.t * 1.6) * 4; if (x < v.VW + 90) rlPut(c, x, y, 17, "plane" + (Math.floor(v.now * 20) % 2), [3.3, 2.1, 1.1, 1.1], () => rlPlane(Math.floor(v.now * 20) % 2), v.night); }
    else if (k.kind === "fireworks"){
      if (k.t > k.next && k.t < 12.4){ k.next = k.t + rnd(0.35, 1.0); k.pops.push({ x:rnd(0.08, 0.92), y:rnd(0.30, 0.47), t:-0.55, r:rnd(26, 46), c:pickOf(["255,90,70", "255,210,70", "90,220,255", "140,255,130", "230,120,255", "255,255,255"]), n:pickOf([22, 30, 36]), s:Math.random() * 6 }); }
      for (const p of k.pops){ const T = k.t - (p.t0 === undefined ? (p.t0 = k.t) : p.t0) - 0.55, X = p.x * v.VW, Y = p.y * v.VH;
        if (T < 0){ c.fillStyle = "rgba(255,230,170,.9)"; const q = -T / 0.55; for (let i = 0; i < 5; i++) c.fillRect(Math.round(X + Math.sin(q * 9 + i) * 1.5), Math.round(Y + q * (v.horizon * 1.0 - Y + 30) + i * 3), 1, 3); continue; }
        if (T > 1.5) continue; if (!p.bang){ p.bang = 1; if (!(window.sfx && sfx("firework")) && typeof thump === "function") thump(62, 0.10, 0.22); }
        const e = 1 - Math.pow(1 - Math.min(1, T / 0.7), 3), a = Math.max(0, 1 - T / 1.5); if (T < 0.25) rlGlow(c, X, Y, p.r * 1.3, p.c, 0.5 * (1 - T / 0.25)); c.save(); c.globalCompositeOperation = "lighter";
        for (let i = 0; i < p.n; i++){ const an = i / p.n * 6.2832 + p.s, rr = p.r * e * (i % 3 === 0 ? 0.62 : i % 3 === 1 ? 0.84 : 1), dx = Math.cos(an), dy = Math.sin(an); for (let q = 0; q < 7; q++){ const z = rr * (1 - q * 0.075); c.fillStyle = "rgba(" + (q || T > 0.35 ? p.c : "255,255,240") + "," + (Math.min(1, a * 2.2) * (1 - q * 0.12) * (T > 0.8 && pxHash(i + Math.floor(v.now * 20)) < 0.4 ? 0.3 : 1)).toFixed(2) + ")"; c.fillRect(Math.round(X + dx * z), Math.round(Y + dy * z + T * T * 10), q > 2 ? 1 : 2, q > 2 ? 1 : 2); } } c.restore(); }
      k.pops = k.pops.filter(p => p.t0 === undefined || k.t - p.t0 < 2.2);
    }
  }
}
function rlFront(c, v){
  if (S.bits) for (const b of S.bits){ const x = v.onX(b.dist), y = v.yOf(b.dist, b.lat) - b.y * v.ppm; if (x < -10 || x > v.VW + 10) continue; c.globalAlpha = Math.min(1, (b.life - b.t) * 4); c.fillStyle = b.col; const flip = b.bill ? Math.abs(Math.sin(b.t * 14 + b.dist)) : 1; c.fillRect(Math.round(x), Math.round(y), b.bill ? 5 : 2, Math.max(1, Math.round((b.bill ? 3 : 2) * flip))); } c.globalAlpha = 1;
  for (const k of S.sky){
    if (k.kind === "wind"){ const a = Math.min(1, k.t, k.life - k.t) * 0.55; if (a <= 0) continue; for (let i = 0; i < 26; i++){ const sp = 260 + pxHash(i) * 260, x = v.VW - ((k.t * sp + pxHash(i * 7) * 900) % (v.VW + 160)), y = v.VH * (0.34 + pxHash(i * 3) * 0.6) + k.dir * k.t * 12 % 40; c.fillStyle = "rgba(235,242,250," + (a * (0.4 + pxHash(i * 9) * 0.6)).toFixed(2) + ")"; if (i % 4) c.fillRect(Math.round(x), Math.round(y), Math.round(26 + sp * 0.12), 1); else { c.fillStyle = "rgba(196,150,70," + Math.min(1, a * 1.8).toFixed(2) + ")"; c.fillRect(Math.round(x), Math.round(y + Math.sin(k.t * 8 + i) * 6), 3, 2); } } }
  }
}
