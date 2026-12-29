/* ================================================================
   RELIEF. Light on a drawing that knows how thick it is. A painter (Sheet in 61i) that is told g.relief() keeps, for every
   dot, its color, which way it looks, how near it is and what it is made of. At the end light() puts the lamp on it:
   sun from the front and above, sky and road mirrored in what shines, shade under what sticks out, a shadow on what lies behind.
     RELIEF.kind(ramp)        what a list of colors is made of: 0 paint 1 cast metal 2 chrome 3 steel 4 plastic 5 rubber 6 leather 7 carbon 8 glass 9 lamp 10 dull
     RELIEF.mask(...)         for each dot of a shape: how far from its edge, and where that edge is
     RELIEF.light(b, k)       b: { w, h, C:color x3, N:normal x3, Z:height in metres, M:material (255 = nothing here) }, k: dots to a metre. Gives the lit picture
   ================================================================ */
const RELIEF = (() => {
const hex = s => [1, 3, 5].map(i => parseInt(s.substr(i, 2), 16)), known = new WeakMap(), NAMES = ["paint","cast","chrome","steel","plastic","rubber","leather","carbon","glass","lamp","dull"];
/* a ramp says itself what it is: grey and bright is metal, dark is plastic, yellow is anodized */
function kind(cols){
  if (known.has(cols)) return known.get(cols); const c = cols.map(hex), m = c[Math.min(c.length - 1, cols.length > 2 ? 1 : 0)], hi = Math.max(...m), lo = Math.min(...m), sat = hi ? (hi - lo) / hi : 0, first = Math.min(...c[0]);
  let k = 10; if (cols.length > 2){ if (sat < .24) k = first > 250 ? 2 : hi > 195 ? 3 : hi > 125 ? 1 : 4; else if (m[0] > m[2] * 1.5 && m[1] > m[2] * 1.15 && hi > 120) k = 1; else k = 0; } else if (cols.length === 2) k = hi < 90 ? 4 : sat < .2 && hi > 120 ? 3 : 10;
  known.set(cols, k); return k;
}
const is = (cols, name) => { known.set(cols, NAMES.indexOf(name)); return cols; };
/* where the nearest edge is, for every dot of a mask W x H with an empty border: two sweeps that hand the way on */
function mask(M, W, H){
  const n = W * H, X = new Int16Array(n), Y = new Int16Array(n), FAR = 9999; for (let i = 0; i < n; i++) if (M[i]) X[i] = Y[i] = FAR;
  const D = i => X[i] * X[i] + Y[i] * Y[i], take = (i, j, dx, dy) => { const x = X[j] + dx, y = Y[j] + dy; if (X[j] !== FAR && x * x + y * y < D(i)){ X[i] = x; Y[i] = y; } };
  for (let y = 1; y < H - 1; y++){ for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) if (M[i]){ take(i, i - 1, -1, 0); take(i, i - W, 0, -1); take(i, i - W - 1, -1, -1); take(i, i - W + 1, 1, -1); } for (let x = W - 2, i = y * W + W - 2; x > 0; x--, i--) if (M[i]) take(i, i + 1, 1, 0); }
  for (let y = H - 2; y > 0; y--){ for (let x = W - 2, i = y * W + W - 2; x > 0; x--, i--) if (M[i]){ take(i, i + 1, 1, 0); take(i, i + W, 0, 1); take(i, i + W + 1, 1, 1); take(i, i + W - 1, -1, 1); } for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) if (M[i]) take(i, i - 1, -1, 0); }
  return { X, Y };
}
/* two box blurs, r dots each way */
function blur(F, W, H, r){ const T = new Float32Array(F.length), d = 1 / (2 * r + 1); for (let pass = 0; pass < 2; pass++){ for (let y = 0; y < H; y++){ let s = 0; const a = y * W; for (let x = -r; x < W; x++){ if (x + r < W) s += F[a + x + r]; if (x - r > 0) s -= F[a + x - r - 1]; if (x >= 0) T[a + x] = s * d; } } for (let x = 0; x < W; x++){ let s = 0; for (let y = -r; y < H; y++){ if (y + r < H) s += T[(y + r) * W + x]; if (y - r > 0) s -= T[(y - r - 1) * W + x]; if (y >= 0) F[y * W + x] = s * d; } } } }
/* what a shiny thing mirrors, by how far up the mirrored ray goes and how blurred it is: bright low sky, blue high sky, a white cloud, the dark line of the land, the road */
const ENV = [.12, .45, .13].map((b, i) => { const sky = y => i > 1 ? /* chrome is a mirror: a white horizon, a dark line of land under it, the road going lighter towards you */ y > .62 ? [158, 186, 220] : y > .40 ? [255, 255, 255] : y > 0 ? [250 - y * 190, 252 - y * 150, 255 - y * 90] : y > -.34 ? [30, 33, 39] : [96 - (y + .34) * 110, 96 - (y + .34) * 104, 100 - (y + .34) * 100] : y > 0 ? y > .55 && y < .80 ? [255, 255, 255] : y < .10 ? [236, 240, 240] : [214 - y * 88, 226 - y * 66, 240 - y * 30] : y > -.16 ? [44, 46, 50] : [104 + y * 46, 100 + y * 46, 97 + y * 44], l = []; for (let i = 0; i <= 64; i++){ const y = i / 32 - 1, s = [0, 0, 0]; let w = 0; for (let j = -12; j <= 12; j++){ const c = sky(clamp(y + j / 12 * b, -1, 1)), g = 1 - Math.abs(j) / 13; w += g; for (let q = 0; q < 3; q++) s[q] += c[q] * g; } l.push(s.map(v => v / w)); } return l; });
/*            paint cast chrome steel plast rubb leath carb glass lamp dull */
const DIFF =  [.94,  .64, .10,  .34,  .96,  1,   1,    .90, .55,  1.12, 1],
      MIRR =  [.17,  .20, .92,  .62,  .06,  .02, .03,  .12, .50,  .10,  0],
      SOFT =  [0,    1,   2,    1,    1,    1,   1,    0,   0,    0,    1],
      SPEC =  [.75,  .30, .9,   .55,  .20,  .07, .13,  .45, .8,   .3,   .04],
      SHARP = [70,   14,  90,   26,   18,   7,   10,   46,  90,   40,   8];
const LX = .30, LY = .74, LZ = .60, HX = LX / 1.789, HY = LY / 1.789, HZ = 1.6 / 1.789;      /* the lamp, and half way between it and you */
function light(b, k){ const g = lights(b, k); let r; while (!(r = g.next()).done); return r.value; }
/* the same, a few rows at a time. b.box: [x0, y0, x1, y1] when only that much is painted. A material of 254 throws shade, but has its light already */
function* lights(b, k){
  const { w, h, C, N, Z, M } = b, n = w * h, D = new Uint8ClampedArray(n * 4), [bx0, by0, bx1, by1] = b.box || [0, 0, w, h];
  /* how high it is round about, for the shade in corners: a sum over squares */
  const r = Math.max(1, Math.round(.022 * k)), S = new Float64Array((w + 1) * (h + 1)), K = new Int32Array((w + 1) * (h + 1)); for (let y = by0; y < by1; y++){ let s = 0, q = 0; for (let x = bx0, i = y * w + bx0; x < bx1; x++, i++){ if (M[i] !== 255){ s += Z[i]; q++; } S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + s; K[(y + 1) * (w + 1) + x + 1] = K[y * (w + 1) + x + 1] + q; } } yield;
  const st = clamp(.0062 * k, 1, 1.4), far = Math.round(.10 * k / st), sx = LX / Math.hypot(LX, LY) * st, sy = -LY / Math.hypot(LX, LY) * st, rise = LZ / Math.hypot(LX, LY) * st / k;
  for (let y = by0; y < by1; y++){ if (y % 24 === 23) yield; for (let x = bx0, i = y * w + bx0; x < bx1; x++, i++){ const m = M[i]; if (m >= 254) continue; const j = i * 3, nx = N[j], ny = N[j+1], nz = N[j+2], z = Z[i];
    const x0 = Math.max(bx0, x - r), x1 = Math.min(bx1, x + r + 1), y0 = Math.max(by0, y - r), y1 = Math.min(by1, y + r + 1), a = y1 * (w + 1), c = y0 * (w + 1), cnt = K[a + x1] - K[c + x1] - K[a + x0] + K[c + x0], ao = clamp(1 - Math.max(0, (S[a + x1] - S[c + x1] - S[a + x0] + S[c + x0]) / cnt - z - .004) * 11, .42, 1);
    let sun = nx * LX + ny * LY + nz * LZ, lit = 1; if (sun > 0){ for (let q = 1; q <= far; q++){ const X = Math.round(x + sx * q), Y = Math.round(y + sy * q); if (X < 0 || Y < 0 || X >= w) break; const t = Y * w + X; if (M[t] !== 255){ const over = Z[t] - z - rise * q - .006; if (over > 0) lit = Math.min(lit, clamp(1 - over * 46, .24 + .70 * q / far, 1)); } } } else sun = 0; if (m === 8) lit = .5 + lit * .5;
    const amb = (.30 + .22 * ny + .08 * nz) * ao, key = sun * lit * 1.02, ry = 2 * nz * ny, ei = clamp((ry + 1) * 32, 0, 63.99), e0 = Math.floor(ei), ef = ei - e0, E = ENV[SOFT[m]], A = E[e0], B = E[e0 + 1], fr = Math.pow(1 - Math.max(0, nz), 3) * (m === 5 || m === 6 || m === 10 ? .04 : .28), mi = (MIRR[m] + fr) * (.45 + .55 * ao) * (.6 + .4 * lit), hv = nx * HX + ny * HY + nz * HZ, sp = hv > 0 ? Math.pow(hv, SHARP[m]) * SPEC[m] * lit * 215 : 0, metal = m === 1 || m === 3, d = DIFF[m] * (amb * 1.28 + key);
    for (let q = 0; q < 3; q++){ const c = C[j+q], ev = A[q] + (B[q] - A[q]) * ef; D[i*4+q] = c * d + ev * mi * (metal ? c / 170 : m === 2 ? .5 + c / 420 : 1) + sp * (metal ? c / 210 : 1); } D[i*4+3] = 255; } }
  return D;
}
return { KINDS:NAMES, kind, is, mask, blur, light, lights, hex };
})();
