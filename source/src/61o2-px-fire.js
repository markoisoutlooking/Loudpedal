/* ---- fire, smoke and water ----------------------------------------------
   One small fire per name: a grid of heat that climbs, cools and leans with
   the wind (about 24 steps a second), copied big with hard pixels.
   PXFIRE.engine: the engine of the player's car burns, at the hood, or at the
   back when the engine sits there. PXFIRE.house: the burning house the fire
   truck is called to, less fire the longer you spray. PXFIRE.jet: the water. */
const PXFIRE = (() => {
const PAL = [[0,0,0,0],[58,12,8,120],[104,20,10,190],[150,30,12,225],[190,44,14,245],[220,66,16,255],[240,96,20,255],[250,128,28,255],[255,160,38,255],[255,190,60,255],[255,214,96,255],[255,234,150,255],[255,250,216,255]], N = PAL.length - 1;
const fires = {}, puffs = {}, clock = {};
function tick(id, now, hz){ const t = Math.floor(now * hz), was = clock[id]; clock[id] = t; return was === undefined ? 6 : clamp(t - was, 0, 4); }
/* heat = 0..1; base = null or a list of 0..1 for every column, where it burns */
function flames(id, w, h, heat, now, wind, base){
  let f = fires[id]; if (!f || f.w !== w || f.h !== h){ const cv = pxCanvas(w, h), g = cv.getContext("2d"); f = fires[id] = { w, h, cv, g, im:g.createImageData(w, h), a:new Float32Array(w * h) }; }
  const n = tick(id, now, 24), a = f.a; if (!n) return f.cv;
  for (let s = 0; s < n; s++){
    for (let x = 0; x < w; x++){ const u = Math.abs(x / (w - 1) * 2 - 1), b = base ? base[x] : clamp((1 - u * u) * 1.5, 0, 1); a[(h - 1) * w + x] = b * heat > .02 ? N * clamp(b, 0, 1) * (.72 + Math.random() * .5) * clamp(.35 + heat, 0, 1.05) : 0; }
    const cool = N / h * (2.15 - heat * 1.05);
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++){ const r = Math.random(), sx = x - Math.round((r - .5) * 2.2 + (wind || 0) * Math.random()), v = sx < 0 || sx >= w ? 0 : a[(y + 1) * w + sx]; a[y * w + x] = Math.max(0, v - Math.random() * cool * 1.7); } }
  const D = f.im.data; for (let i = 0; i < w * h; i++){ const p = PAL[clamp(Math.round(a[i]), 0, N)], j = i * 4; D[j] = p[0]; D[j+1] = p[1]; D[j+2] = p[2]; D[j+3] = p[3]; }
  f.g.putImageData(f.im, 0, 0); return f.cv;
}
/* billows of smoke or steam, painted once per size and tone */
const BILL = new Map();
function billow(r, tone){
  const key = r + "|" + tone; let v = BILL.get(key); if (v) return v; const W = r * 2 + 3, q = (v = pxCanvas(W, W)).getContext("2d"), T = [["#15161a", "#24262c", "#373a42", "#4c505a"], ["#8fa0ae", "#b4c2cd", "#d5dfe6", "#f3f8fb"]][tone], b = [];
  for (let i = 0; i < 7; i++){ const a = i * 2.4 + r, d = i ? r * (.36 + pxHash(i * 3 + r) * .2) : 0; b.push([Math.cos(a) * d, Math.sin(a) * d, r * (i ? .34 + pxHash(i * 7) * .16 : .6)]); }
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++){ let h = -1, l = 0; for (const p of b){ const X = x - p[0], Y = y - p[1], z = p[2] * p[2] - X * X - Y * Y; if (z > h){ h = z; l = (-Y * .8 - X * .4) / p[2]; } } if (h < 0) continue; const e = Math.sqrt(h) / r; if (e < .22 && (x + y & 1)) continue; q.fillStyle = T[clamp(Math.floor((l + 1.1) * 1.9 + ((x & 1) ^ (y & 1)) * .5), 0, 3)]; q.fillRect(x + r + 1, y + r + 1, 1, 1); }
  if (BILL.size > 60) BILL.clear(); BILL.set(key, v); return v;
}
/* rate = billows a second, from (x, y); s = size of one dot; o = { up, wind, size, tone, life } */
function smoke(c, id, x, y, rate, now, s, o){
  const P = puffs[id] || (puffs[id] = { l:[], t:now, due:0 }), dt = clamp(now - P.t, 0, .12); P.t = now; P.due += rate * dt; while (P.due > 1){ P.due--; if (P.l.length < 40) P.l.push({ x:(Math.random() - .5) * o.size * 1.2, y:0, a:0, l:o.life * (.7 + Math.random() * .6), r:.55 + Math.random() * .5, v:.7 + Math.random() * .6 }); }
  P.l = P.l.filter(p => (p.a += dt) < p.l); c.save(); c.imageSmoothingEnabled = false;
  for (const p of P.l){ const u = p.a / p.l; p.y -= o.up * p.v * dt * (1 - u * .45); p.x += (o.wind || 0) * dt * (.5 + u); const R = Math.max(2, Math.round(o.size * p.r * (.45 + u * 1.1) / s)), v = billow(R, o.tone || 0); c.globalAlpha = (o.a || .8) * Math.min(1, u * 6) * (1 - u) ; c.drawImage(v, Math.round(x + p.x - R * s), Math.round(y + p.y - R * s), v.width * s, v.height * s); }
  c.restore();
}
function put(c, cv, cx, by, w, h){ c.save(); c.imageSmoothingEnabled = false; c.drawImage(cv, Math.round(cx - w / 2), Math.round(by - h), Math.round(w), Math.round(h)); c.restore(); }
function glow(c, x, y, r, a){ c.save(); c.globalCompositeOperation = "lighter"; for (const m of [1, .84, .68, .52, .36, .2]) pxDisc(c, Math.round(x), Math.round(y), Math.max(2, Math.round(r * m)), "rgba(255,118,30," + (a * .19).toFixed(3) + ")"); c.restore(); }
/* r = what pxCar gave back, L = length of the car on the screen */
function engine(c, r, L, now, speed){
  const back = CHASSIS.spec(S.bodyIdx).nose < .48, W = r.noseX - r.tailX, x = back ? r.tailX + W * .20 : r.tailX + W * .82, y = r.beltY + (back ? -L * .015 : L * .025), wind = -clamp((speed || 0) / 9, -1, 2.4), s = Math.max(1, Math.round(L / 130)), w = Math.round(L * .25 / s), h = Math.round(L * .30 / s);
  smoke(c, "eng", x + wind * L * .02, y - L * .10, 11, now, s, { up:L * .42, wind:wind * L * .55, size:L * .075, life:1.7, a:.86 });
  glow(c, x, y - L * .03, L * .16, .34 + .1 * Math.sin(now * 17)); put(c, flames("eng", w, h, .78, now, wind * .8), x, y + s * 2, w * s, h * s);
}
/* the house: 132 by 92 dots, x is its middle and y the ground; left = 1 burning hard, 0 out */
let house0 = null;
function houseArt(night){
  if (house0 && house0.n === night) return house0; const cv = pxCanvas(132, 92), c = cv.getContext("2d"), R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); }, H = (a, b) => pxHash(a * 7.3 + b * 3.1);
  R(8, 34, 116, 58, "#9c5a44"); for (let y = 34; y < 92; y += 4) for (let x = 8 - (y / 4 & 1) * 4; x < 124; x += 8){ const v = H(x, y); R(Math.max(8, x), y, Math.min(7, 124 - x), 3, v > .7 ? "#ad6a50" : v < .25 ? "#874a38" : "#9c5a44"); } for (let y = 37; y < 92; y += 4) R(8, y, 116, 1, "#7b4334");
  for (let i = 0; i < 26; i++){ R(4 + i, 33 - i, 124 - i * 2, 1, i % 4 === 3 ? "#2c3038" : "#444a55"); if (i % 4 < 3) for (let x = 4 + i + (i >> 2) * 5 % 9; x < 128 - i; x += 9) R(x, 33 - i, 1, 1, "#343943"); } R(3, 33, 126, 3, "#e6dfd0"); R(3, 36, 126, 1, "#6d3a2c");
  R(94, 2, 12, 20, "#8a4d3b"); R(92, 0, 16, 3, "#c9c2b4"); R(8, 88, 116, 4, "#6f6a64");
  const win = (x, y, w, h) => { R(x - 2, y - 2, w + 4, h + 4, "#e6dfd0"); R(x - 3, y + h + 2, w + 6, 2, "#c4bcaa"); R(x, y, w, h, "#120c0b"); R(x + (w >> 1), y, 1, h, "#3a2a22"); R(x, y + (h >> 1), w, 1, "#3a2a22"); for (let i = 0; i < 60; i++){ const u = H(i, x), v = H(x, i); R(Math.round(x - 5 + u * (w + 9)), Math.round(y - 3 - v * v * 13), 2, 1, "rgba(18,12,12,.62)"); } }; WIN.forEach(q => win(...q));
  R(58, 60, 18, 30, "#e6dfd0"); R(60, 62, 14, 28, "#2f5d55"); R(62, 65, 10, 9, "#3d7469"); R(62, 77, 10, 10, "#3d7469"); R(71, 76, 2, 2, "#ffd35e"); R(55, 88, 24, 4, "#b9b2a6"); [[2, 82], [118, 80], [44, 84]].forEach(q => { for (let i = 0; i < 40; i++) R(q[0] + Math.round(H(i, q[0]) * 13), q[1] + Math.round(H(q[1], i) * 9), 2, 2, i % 3 ? "#3d6b34" : "#5b8f45"); });
  c.globalCompositeOperation = "source-atop"; if (night) R(0, 0, 132, 92, "rgba(12,14,40,.58)"); house0 = { cv, n:night }; return house0;
}
const WIN = [[18, 46, 24, 20], [90, 46, 24, 20], [18, 74, 24, 12], [90, 74, 24, 12]], ROOF = Array.from({ length:58 }, (_, i) => clamp(1.25 - Math.abs(i - 26) / 22 + Math.sin(i * 1.7) * .22, 0, 1));
function house(c, x, y, k, now, left, night, wet){
  const X = u => x + (u - 66) * k, Y = v => y + (v - 92) * k, s = Math.max(1, Math.round(k)), f = clamp(left, 0, 1);
  smoke(c, "house", X(58), Y(12), f > .04 ? 7 + f * 8 : 3, now, s * 2, { up:46 * k, wind:14 * k, size:11 * k, life:2.8, a:.8 });
  put(c, flames("roof2", 58, 40, f * .95, now, .3, ROOF), X(54), Y(18), 58 * k, 40 * k);
  c.save(); c.imageSmoothingEnabled = false; c.drawImage(houseArt(night).cv, Math.round(X(0)), Math.round(Y(0)), Math.round(132 * k), Math.round(92 * k)); c.restore();
  WIN.forEach((q, i) => { const fi = clamp(f * 1.35 - i * .10, 0, 1); if (fi < .04) return; const g = .30 + .12 * Math.sin(now * (13 + i) + i * 2); glow(c, X(q[0] + q[2] / 2), Y(q[1] + q[3] / 2), 19 * k, g * fi); put(c, flames("w" + i, q[2] + 2, 30, fi * .9, now, .15 * (i & 1 ? 1 : -1)), X(q[0] + q[2] / 2), Y(q[1] + q[3] - 1), (q[2] + 2) * k, 30 * k); });
  put(c, flames("roof", 58, 30, f * .8, now, .2, ROOF), X(54), Y(33), 58 * k, 30 * k); if (f > .1) glow(c, X(56), Y(20), 34 * k, .22 * f * (1 + .3 * Math.sin(now * 9)));
  for (let i = 0; i < 14 * f; i++){ const t = (now * (.35 + pxHash(i) * .4) + pxHash(i * 3)) % 1; c.fillStyle = t < .5 ? "#ffd35e" : "#ff7a26"; c.fillRect(Math.round(X(30 + pxHash(i * 5) * 60 + Math.sin(now * 2 + i) * 5 + t * 14)), Math.round(Y(20 - t * 74)), s, s); }
  if (wet) smoke(c, "steam", X(60), Y(48), 15, now, s, { up:52 * k, wind:12 * k, size:9 * k, life:1.3, tone:1, a:.72 });
}
/* water from (x0, y0) to (x1, y1): a thick stream that breaks into drops, and splashes where it lands */
function jet(c, x0, y0, x1, y1, now, s){
  const n = 130, hi = Math.min(y0, y1) - 3 * s, my = Math.max(-20, 2 * hi - (y0 + y1) / 2), sway = Math.sin(now * 1.3) * 7 * s; c.save();
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++){ const t = ((i + pxHash(i * 3 + j)) / n + now * 1.35) % 1, u = 1 - t, sp = (t * t * 11 + 2.2) * s, X = u * u * x0 + 2 * u * t * (x0 + x1) / 2 + t * t * (x1 + sway) + (pxHash(i * 7 + j * 13) - .5) * sp, Y = u * u * y0 + 2 * u * t * my + t * t * y1 + (pxHash(i * 11 + j * 5) - .5) * sp; c.fillStyle = j === 0 ? "#ffffff" : j === 1 ? "#bfe6fb" : "#6fb8e6"; c.globalAlpha = .95 - t * .3; const q = t < .6 ? s * 3 : t < .85 ? s * 2 : s; c.fillRect(Math.round(X), Math.round(Y), q, q); }
  for (let i = 0; i < 26; i++){ const t = (now * 2.2 + pxHash(i)) % 1, a = -2.9 + pxHash(i * 5) * 2.7, d = t * 26 * s; c.globalAlpha = 1 - t; c.fillStyle = i & 1 ? "#e9f7ff" : "#8fccec"; c.fillRect(Math.round(x1 + sway + Math.cos(a) * d), Math.round(y1 + Math.sin(a) * d * .8 + t * t * 26 * s), s, s); }
  c.restore();
}
return { flames, smoke, engine, house, jet, glow };
})();
