/* ================================================================
   PEOPLE, drawn from joints, so they bend, walk and reach.
   pxPerson(c, x, y, H, o, D): feet at x, y, H pixels tall.
     o.dir -1 faces left     o.fit   clothes, see PX_FIT      o.t  seconds
     o.walk  steps taken (1 = left and right), leave out to stand
     o.near, o.far  where a hand goes, [forward, up] in hundredths of H
     o.lean  bends forward   o.kneel one knee down            o.dim 0 to 1 at night
     o.look  tips the head   o.held(x, y) draws what the near hand holds
   D is how many fine pixels go into one pixel of c (PX.fine on the road).
   Light comes from above and a little from the left, like on the cars.
   ================================================================ */
const PX_FIT = {
  pump:  { shirt:"#cf3328", trim:"#f1e9d6", legs:"#2f3a4d", shoe:"#23211f", sole:"#8f887a", skin:"#b97b52", hair:"#2a1c15", hat:"cap", hatCol:"#cf3328", short:true, patch:"#f4efe2", rag:"#e9e2cf" },
  driver:{ shirt:"#4470a6", trim:"#d9dde2", legs:"#3b4048", shoe:"#e2ddd2", sole:"#9a958a", skin:"#d79f77", hair:"#3f2a1b" },
  crew:  { shirt:"#e8801c", trim:"#33415c", legs:"#33415c", shoe:"#2b2520", sole:"#75695a", skin:"#c68a60", hair:"#241a14", hat:"cap", hatCol:"#e8801c", vest:"#eef0c4" }
};
const pxRampOf = (() => { const m = new Map(); return hex => { let r = m.get(hex); if (r) return r; const v = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16));
  /* outline, deep shade, shade, base, light, highlight: shade leans blue, light leans yellow */
  r = [[.26, .26, .34], [.50, .49, .58], [.74, .73, .79], [1, 1, 1], [1.15, 1.14, 1.06], [1.32, 1.29, 1.14]].map((k, i) => v.map((q, j) => Math.min(255, Math.round(q * k[j] + (i > 3 ? (i - 3) * 9 : i ? 0 : 4))))); m.set(hex, r); return r; }; })();
const PX_MAN = { cv:null, img:null, w:0, h:0 };
function pxPerson(c, x, y, H, o, D){
  D = D || 1; const K = H / 100, W = Math.ceil(92 * K), hh = Math.ceil(116 * K), ox = Math.round(42 * K), oy = Math.round(110 * K), B = PX_MAN, F = o.fit, t = o.t || 0, dir = o.dir < 0 ? -1 : 1, dim = 1 - (o.dim || 0) * .3;
  if (!B.cv){ B.cv = document.createElement("canvas"); } const q = B.cv.getContext("2d");
  if (B.w !== W || B.h !== hh){ B.cv.width = B.w = W; B.cv.height = B.h = hh; B.img = q.createImageData(W, hh); }
  const d = B.img.data; d.fill(0);
  const put = (X, Y, p) => { const i = (Y * W + X) * 4; d[i] = p[0] * dim; d[i + 1] = p[1] * dim; d[i + 2] = p[2] * (dim + (1 - dim) * .35); d[i + 3] = 255; };
  /* one rounded shape. dist(px, py) gives [how far outside, direction of the nearest edge]; R is how deep the rounding goes */
  const form = (x0, y0, x1, y1, col, R, dist, rim) => { const r = pxRampOf(col), a = Math.max(0, Math.floor(ox + x0 * K) - 2), b = Math.min(W - 1, Math.ceil(ox + x1 * K) + 2), e = Math.max(0, Math.floor(oy - y1 * K) - 2), f = Math.min(hh - 1, Math.ceil(oy - y0 * K) + 2);
    for (let Y = e; Y <= f; Y++) for (let X = a; X <= b; X++){ const v = dist((X + .5 - ox) / K, (oy - Y - .5) / K), s = v[0] * K; if (s > (rim === 0 ? 0 : 1)) continue; if (s > 0){ put(X, Y, r[0]); continue; }
      const m = Math.max(0, 1 + v[0] / R), z = Math.sqrt(Math.max(0, 1 - m * m)), l = (v[1] * -.42 * dir + v[2] * .82) * m + z * .5 + ((X + Y) & 1 ? .05 : -.05); put(X, Y, r[l < -.34 ? 1 : l < .16 ? 2 : l < .66 ? 3 : l < .88 ? 4 : 5]); } };
  const limb = (p, q, r0, r1, col, rim) => { const dx = q[0] - p[0], dy = q[1] - p[1], n = dx * dx + dy * dy || 1, R = Math.max(r0, r1); form(Math.min(p[0], q[0]) - R, Math.min(p[1], q[1]) - R, Math.max(p[0], q[0]) + R, Math.max(p[1], q[1]) + R, col, (r0 + r1) / 2, (a, b) => { const u = Math.max(0, Math.min(1, ((a - p[0]) * dx + (b - p[1]) * dy) / n)), ex = a - p[0] - dx * u, ey = b - p[1] - dy * u, l = Math.hypot(ex, ey) || 1e-6; return [l - r0 - (r1 - r0) * u, ex / l, ey / l]; }, rim); };
  const poly = (P, col, R, rim) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P){ x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    form(x0, y0, x1, y1, col, R, (a, b) => { let best = 1e9, nx = 0, ny = 0, inn = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++){ const A = P[j], Q = P[i], dx = Q[0] - A[0], dy = Q[1] - A[1], u = Math.max(0, Math.min(1, ((a - A[0]) * dx + (b - A[1]) * dy) / (dx * dx + dy * dy || 1))), ex = a - A[0] - dx * u, ey = b - A[1] - dy * u, l = ex * ex + ey * ey; if (l < best){ best = l; nx = ex; ny = ey; } if ((A[1] > b) !== (Q[1] > b) && a < A[0] + dx * (b - A[1]) / dy) inn = !inn; } const l = Math.sqrt(best) || 1e-6, g = inn ? -1 : 1; return [l * g, nx / l * g, ny / l * g]; }, rim); };
  const line = (p, q, col, k) => { const r = pxRampOf(col)[k === undefined ? 3 : k], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * K * 1.3)); for (let i = 0; i <= n; i++){ const X = Math.floor(ox + (p[0] + (q[0] - p[0]) * i / n) * K), Y = Math.floor(oy - (p[1] + (q[1] - p[1]) * i / n) * K); if (X >= 0 && Y >= 0 && X < W && Y < hh) put(X, Y, r); } };
  const turn = (p, a, at) => { const s = Math.sin(a), k = Math.cos(a); return [at[0] + p[0] * k + p[1] * s, at[1] - p[0] * s + p[1] * k]; };       /* a > 0 tips forward */
  const joint = (a, b, l1, l2, side) => { let dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1e-6; const m = Math.max(Math.abs(l1 - l2) + .5, Math.min(l1 + l2 - .05, n)); if (m !== n){ dx *= m / n; dy *= m / n; n = m; } const u = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - u * u)) * side; return [[a[0] + dx / n * u - dy / n * h, a[1] + dy / n * u + dx / n * h], [a[0] + dx, a[1] + dy]]; };

  /* ---------- where everything is ---------- */
  const walking = o.walk !== undefined, ease = u => u * u * (3 - 2 * u), breath = Math.sin(t * 1.9) * .35;
  const foot = p => { p -= Math.floor(p); if (p < .6){ const u = p / .6; return [18 - 36 * u, 4 + Math.max(0, u - .72) * 13, u < .15 ? -.32 * (1 - u / .15) : Math.max(0, u - .72) * 2.4]; } const u = (p - .6) / .4; return [-18 + 36 * ease(u), 4 + 3.6 * (1 - u) + 5 * Math.sin(u * Math.PI), .67 * (1 - u) * (1 - u) - .32 * u * u]; };
  const w = o.walk || 0, hip = o.kneel ? [-1, 27] : walking ? [0, 48.4 + Math.cos((w - .3) * 4 * Math.PI) * 1.1] : [-.2 + Math.sin(t * .7) * .3, 50.3 - (o.lean || 0) * 3], lean = (o.lean || 0) + (walking ? .06 : 0) + (o.kneel ? .22 : 0);
  const fN = o.kneel ? [15, 4, 0] : walking ? foot(w) : [-2.6, 4, 0], fF = o.kneel ? [-21, 6, 1.15] : walking ? foot(w + .5) : [5.4, 4, 0];
  const T = p => turn(p, lean, hip), shN = T([-1.4, 28.6 + breath]), shF = T([3.4, 28.4 + breath]);
  const swing = (s, a, b) => { const e = [s[0] + Math.sin(a) * 15.2, s[1] - Math.cos(a) * 15.2]; return [e, [e[0] + Math.sin(a + b) * 13.4, e[1] - Math.cos(a + b) * 13.4]]; }, sw = walking ? Math.cos(w * 2 * Math.PI) : 0;
  const aN = o.near ? joint(shN, o.near, 15.2, 13.4, -1) : swing(shN, walking ? -.42 * sw : -.06, walking ? .42 : .24), aF = o.far ? joint(shF, o.far, 15.2, 13.4, -1) : swing(shF, walking ? .42 * sw : .1, walking ? .42 : .3);
  const leg = (h, f, back) => { const k = joint(h, f, 23.6, 22.4, 1), L = pxRampOf(F.legs), col = back ? "#" + L[2].map(v => v.toString(16).padStart(2, "0")).join("") : F.legs, a = k[1], S = P => P.map(p => turn(p, f[2], a));
    poly(S([[-3.2, 1.6], [2.4, 2], [4.8, .2], [9, -1], [10.4, -2.4], [10.4, -3.6], [-3.8, -3.6], [-4, -1]]), F.shoe, 3); line(S([[-3.8, -3.7]])[0], S([[10.2, -3.7]])[0], F.sole, back ? 2 : 3);
    limb(k[0], [a[0], a[1] + 1.4], 4.2, 3.3, col); limb(h, k[0], 5.7, 4.3, col); limb(k[0], [k[0][0] + (a[0] - k[0][0]) * .5, k[0][1] + (a[1] - k[0][1]) * .5], 3.6, 3, col, 0);
    line([k[0][0] - 2.4, k[0][1] + 1], [k[0][0] + 1.4, k[0][1] - .4], F.legs, 1); line([a[0] - 2, a[1] + 4], [a[0] + 1.6, a[1] + 3.2], F.legs, 1); };
  const arm = (s, A, back) => { const e = A[0], h = A[1], col = back ? "#" + pxRampOf(F.shirt)[2].map(v => v.toString(16).padStart(2, "0")).join("") : F.shirt, dx = h[0] - e[0], dy = h[1] - e[1], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
    limb([h[0] - ux, h[1] - uy], [h[0] + ux * 2.6, h[1] + uy * 2.6], 2.3, 2.1, F.skin);
    if (F.short){ limb(e, [h[0] - ux, h[1] - uy], 3, 2, F.skin); limb([s[0] + (e[0] - s[0]) * .5, s[1] + (e[1] - s[1]) * .5], e, 3.1, 3, F.skin); const m = [s[0] + (e[0] - s[0]) * .68, s[1] + (e[1] - s[1]) * .68]; limb(s, m, 4.5, 4.3, col); const px = (e[1] - s[1]) / 15.2, py = -(e[0] - s[0]) / 15.2; line([m[0] + px * 4, m[1] + py * 4], [m[0] - px * 4, m[1] - py * 4], F.trim, back ? 2 : 3); }
    else { limb(e, [h[0] - ux * 2.4, h[1] - uy * 2.4], 3.5, 2.7, col); limb(s, e, 4.6, 3.6, col); line([e[0] - 2, e[1] + 1], [e[0] + 1.5, e[1] - .5], F.shirt, 1); if (F.vest) line([e[0] + (s[0] - e[0]) * .4 - 3, e[1] + (s[1] - e[1]) * .4], [e[0] + (s[0] - e[0]) * .4 + 3, e[1] + (s[1] - e[1]) * .4], F.vest, back ? 2 : 4); }
    if (o.rag && !back){ poly([[h[0] - 2, h[1] + 1], [h[0] + 4, h[1] + 1.5], [h[0] + 4.6, h[1] - 5], [h[0] + 1.4, h[1] - 7], [h[0] - 1.6, h[1] - 5]], F.rag, 2.5); } };
  const blit = () => { q.putImageData(B.img, 0, 0); c.save(); c.scale(1 / D, 1 / D); c.imageSmoothingEnabled = false; c.translate(Math.round(x * D), Math.round(y * D)); c.scale(dir, 1); c.drawImage(B.cv, -ox, -oy); c.restore(); };

  /* ---------- far side first ---------- */
  arm(shF, aF, true); leg([hip[0] + 1.6, hip[1] - 1], fF, true); leg([hip[0] - .8, hip[1] - 1], fN, false);
  poly([[-6.6, 3], [6.8, 3], [7, -3], [4.6, -6.5], [-4.6, -6.5], [-7.2, -3]].map(T), F.legs, 5, 0);
  const nk = T([.6, 31.5]), hd = turn([1.5, 11.2 + breath * .4], lean * .55, nk), tip = lean * .5 + (o.look || 0), N = p => turn(p, tip, hd);
  limb(nk, [hd[0] - .8, hd[1] - 4], 3.1, 2.9, F.skin);
  poly([[-6.6, 1], [-7.2, 9], [-8.4, 18], [-8.2, 25.6], [-6, 30.4], [-2.4, 32.4], [3, 32.2], [6.4, 30], [8.4, 25.4], [8.8, 18], [7.9, 9], [7, 1]].map(p => T([p[0], p[1] + (p[1] > 15 ? breath : 0)])), F.shirt, 7.5);
  line(T([-6.4, 1.2]), T([6.8, 1.2]), "#15171c"); line(T([-6.4, .2]), T([6.8, .2]), "#15171c"); line(T([5, 1.2]), T([6.4, 1.2]), "#c9b26a", 4);
  /* creases, collar, buttons, badge */
  line(T([-5.4, 4]), T([-1.6, 6.4]), F.shirt, 1); line(T([6.4, 4.4]), T([3.4, 6.8]), F.shirt, 2); line(T([-4.6, 9.4]), T([-2.4, 10.4]), F.shirt, 2);
  if (F.vest){ line(T([-7.4, 11]), T([7.6, 11]), F.vest, 4); line(T([-7.4, 10]), T([7.6, 10]), F.vest); line(T([-7.9, 18]), T([8, 18]), F.vest, 4); line(T([4.4, 11]), T([4, 30]), F.vest); }
  else { line(T([5.4, 28]), T([6.2, 4]), F.shirt, 1); }
  poly([[-3.6, 32.2], [3.4, 32.4], [6.2, 28.6], [3.4, 28.4], [.6, 30.4], [-3.4, 30.6]].map(T), F.trim, 2);
  if (F.patch){ poly([[.6, 23.4], [5, 23.4], [5, 20.6], [.6, 20.6]].map(T), F.patch, 1, 0); line(T([1.4, 22]), T([4.2, 22]), F.shirt, 1); }
  if (F.rag && !o.rag){ const s = walking ? Math.sin(w * 4 * Math.PI) * 1.2 : 0; poly([[hip[0] - 6.8, hip[1] - .4], [hip[0] - 3.4, hip[1] - .4], [hip[0] - 3.2 - s, hip[1] - 9], [hip[0] - 6 - s, hip[1] - 10.4], [hip[0] - 7.8 - s, hip[1] - 8]], F.rag, 2.6); }

  /* ---------- head ---------- */
  poly([[-5.2, 2], [-4.6, 5], [-2, 6.8], [1.8, 6.8], [4.5, 5.2], [5.2, 2.6], [5, 1], [5.3, .2], [7, -1.7], [6.5, -2.5], [5.3, -2.7], [5.7, -3.6], [5.2, -4.4], [5.4, -5.3], [4.2, -6.8], [1.6, -6.4], [-1.2, -4.2], [-3.4, -3.4], [-4.8, -1]].map(N), F.skin, 4.4);
  line(N([4.9, -5.4]), N([2.2, -5.9]), F.skin, 2); line(N([1.6, -5.4]), N([-.6, -3.6]), F.skin, 2);              /* jaw */
  poly([[-5.7, 3], [-5.5, -.8], [-4.4, -3.6], [-2.4, -3.2], [-1.9, -.4], [-.2, .2], [.3, 2.6], [.2, 4], [-3, 5]].map(N), F.hair, 2.4, 0);
  poly([[-2, .7], [-.4, 1], [.1, -.4], [-.7, -2], [-1.8, -1.6]].map(N), F.skin, 1.4, 0); line(N([-1.1, -.2]), N([-.9, -.9]), F.skin, 1);
  const shut = (t % 3.7) < .12; if (!shut){ line(N([2.9, .3]), N([2.9, .3]), "#f4f1ea"); } line(N([shut ? 2.9 : 3.8, .3]), N([3.9, .3]), "#1d1714", 3); line(N([2.6, 1.7]), N([4.6, 1.6]), F.hair, 2); line(N([4.1, -3.8]), N([5.2, -3.7]), F.skin, 1); line(N([3.6, -1.6]), N([3.9, -2.4]), F.skin, 2);
  if (F.hat){ poly([[-6, 2], [-5.8, 5.4], [-3.4, 8.2], [.8, 8.9], [4.4, 7.3], [5.9, 4.4], [6, 2.6]].map(N), F.hatCol, 4.6); poly([[4.2, 3.9], [8.4, 3.7], [11, 2.2], [10.8, 1.5], [5, 2.1]].map(N), F.hatCol, 1.8); line(N([-5.8, 2.4]), N([5.4, 2.9]), F.hatCol, 1); line(N([.6, 3]), N([1.4, 8.4]), F.hatCol, 2); if (F.patch) poly([[2.6, 6.6], [5, 6], [5.3, 4.2], [2.8, 4.4]].map(N), F.patch, 1, 0); }
  else { poly([[-5.9, 1.6], [-6, 4.6], [-4.2, 7.6], [-.4, 8.9], [3.6, 8.4], [5.8, 6.2], [5.4, 3.8], [3.4, 5], [.4, 4.2], [-1.2, 1.6], [-4, 1]].map(N), F.hair, 3.4); line(N([-2.6, 7]), N([2.6, 7.4]), F.hair, 5); }
  if (o.held || o.front !== undefined){ blit(); d.fill(0); if (o.held) o.held(x + aN[1][0] * K * dir / D, y - aN[1][1] * K / D, dir); }
  arm(shN, aN, false); blit();
}
