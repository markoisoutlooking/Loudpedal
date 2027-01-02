// The plain: grass that waves, moriche palms, leaning fence, moths and the cattle. Built round where the camera is.
"use strict";
const K = require("./scene.cjs"), { Mesh, add, sub, mul, norm, cross, lerp, clamp, noise, fbm, hash } = K, SIN = Math.sin, COS = Math.cos;
const GR = 0, TR = 1, LF = 2, WD = 3, WI = 4, SK = 5, JK = 6, HR = 7, DN = 8, CW = 9, CD = 10;
function mat(m, a, b, o, far) { let r, g, l, s = 0;
  if (m === GR) { const n = .55 + .6 * hash(a * 97 | 0, 5), k = (.28 + .95 * b) * n; r = .165 * k; g = .150 * k; l = .062 * k; o[5] = 1; }
  else if (m === TR) { const k = (.6 + .6 * noise(a * 20, b * 60)) * (((b * 40) % 1) < .2 ? .6 : 1); r = .125 * k; g = .105 * k; l = .08 * k; }
  else if (m === LF) { const k = .55 + .6 * hash(a * 60 | 0, 8); r = .050 * k; g = .074 * k; l = .030 * k; }
  else if (m === WD) { const k = .5 + .8 * noise(a * 16, b * 6); r = .15 * k; g = .125 * k; l = .10 * k; }
  else if (m === WI) { r = g = l = .11; s = .6; }
  else if (m === SK) { const k = .85 + .25 * noise(a * 20, b * 20); r = .42 * k; g = .245 * k; l = .155 * k; s = .12; }
  else if (m === JK) { const w = ((a * 150 | 0) + (b * 110 | 0)) & 1, k = (.75 + .4 * fbm(a * 9, b * 9)) * (w ? 1.08 : .92); r = .075 * k; g = .095 * k; l = .135 * k; }
  else if (m === HR) { const k = .6 + .8 * noise(a * 60, b * 5); r = .028 * k; g = .02 * k; l = .015 * k; s = .35; }
  else if (m === CW) { const k = (.7 + .5 * fbm(a * 5, b * 5)) * (fbm(a * 3 + 8, b * 4) > .56 ? .62 : 1); r = .33 * k; g = .29 * k; l = .24 * k; }
  else if (m === CD) { r = .045; g = .036; l = .03; s = .3; }
  else { r = .05; g = .045; l = .04; }
  o[0] = r; o[1] = g; o[2] = l; o[3] = s; }
// grass in front of this camera, t moves it, gust(x,z) pushes it aside
function grass(t, o = {}) {
  const M = new Mesh(), c = K.cam, R = o.far || 46, hz = Math.atan2(c.F[2], c.F[0]), hv = Math.atan(K.W / 2 / c.f) + .12, side = o.sides || [-1, 1];
  const blade = (x, z, h, w, sx, sz, q) => { const px = -c.R[0] * w, pz = -c.R[2] * w, b = M.v([x - px, 0, z - pz], [q, 0], GR), e = M.v([x + px, 0, z + pz], [q, 0], GR), m1 = M.v([x + sx * .35 - px * .7, h * .55, z + sz * .35 - pz * .7], [q, .5], GR), m2 = M.v([x + sx * .35 + px * .7, h * .55, z + sz * .35 + pz * .7], [q, .5], GR), tp = M.v([x + sx, h, z + sz], [q, 1], GR); M.t(b, e, m1); M.t(e, m2, m1); M.t(m1, m2, tp); };
  const ring = (r0, r1, st, n, hh) => { for (let i = Math.floor((c.p[0] - r1) / st); i <= (c.p[0] + r1) / st; i++) for (let j = Math.floor((c.p[2] - r1) / st); j <= (c.p[2] + r1) / st; j++) { const sd = i * 31 + st * 1000 | 0, x = (i + hash(sd, j)) * st, z = (j + hash(sd + 7, j)) * st, a = Math.abs(z); if (a < 3.75 || !side.includes(Math.sign(z))) continue; const dx = x - c.p[0], dz = z - c.p[2], d = Math.hypot(dx, dz); if (d < r0 || d > r1) continue; if (d > 2.5) { let an = Math.atan2(dz, dx) - hz; an = Math.abs(((an + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (an > hv) continue; }
      const p = fbm(x * .16, z * .16), e = clamp((a - 3.75) / 3.5), h0 = hh * (.28 + .85 * e) * (.45 + 1.15 * p); if (p < .30 + .12 * (1 - e)) continue; const gu = .10 + .22 * noise(x * .22 - t * 1.6, z * .22), gx = gu * h0 * (o.wind ? o.wind[0] : .8), gz = gu * h0 * .5 + .03 * SIN(t * 5 + i), pu = o.gust ? o.gust(x, z) : 0; for (let k = 0; k < n; k++) { const q = hash(sd + k * 13, j + 3), u = hash(sd + k * 5, j + 9) - .5; blade(x + (q - .5) * st * .8, z + u * st * .8, h0 * (.6 + .6 * q) * (1 - .6 * Math.abs(pu)), Math.max(.007, d * .0016), gx + (q - .5) * .28 * h0, gz + u * .28 * h0 + pu * h0, q); } } };
  ring(0, 7, .26, 4, .85); ring(7, 18, .46, 4, .95); ring(18, R, 1.0, 5, 1.05); return M.done(mat);
}
const baked = {}; // palms and posts are made once and set down many times
function palm(s) { if (baked[s]) return baked[s]; const M = new Mesh(), h = 9 + 5 * hash(s, 1), P = [], R = [], lx = (hash(s, 2) - .5) * 1.2; for (let i = 0; i <= 8; i++) { const k = i / 8; P.push([lx * k * k, h * k, 0]); R.push(.20 - .06 * k + (i === 0 ? .08 : 0)); } M.tube(P, R, 8, TR); const top = P[8];
  for (let i = 0; i < 17; i++) { const a = i * 2.4, el = lerp(1.15, -.95, i / 16), d = [COS(a) * COS(el), SIN(el), SIN(a) * COS(el)], stem = 1.3 + .6 * hash(s, i + 9), c = add(top, d, stem), sd = norm(cross(d, [0, 1, 0])), up = cross(sd, d); M.tube([top, add(add(top, d, stem * .5), [0, 1, 0], .08), c], [.035, .025, .02], 4, LF); for (let j = -6; j <= 6; j++) { const an = j * .235, v = norm(add(mul(d, COS(an)), sd, SIN(an))), L = (1.15 + .25 * hash(i, j + 50)) * (1 - .03 * Math.abs(j)), e = add(add(c, v, L), [0, -1, 0], .30 + .2 * hash(j + 9, i)), w = .055, q = (i * 7 + j) / 60 + .3, b = add(c, v, L * .5), p = cross(v, up), A = M.v(c, [q, 0], LF), B = M.v(add(b, p, w), [q, .5], LF), C = M.v(add(b, p, -w), [q, .5], LF), D = M.v(e, [q, 1], LF); M.t(A, B, C); M.t(B, D, C); } } return baked[s] = M.done(mat); }
function post() { if (baked.post) return baked.post; const M = new Mesh(); M.tube([[0, -.1, 0], [.02, .6, .01], [.0, 1.32, .0]], [.062, .055, .05], 7, WD); return baked.post = M.done(mat); }
// all that stands still, near a place on the road
function put(list, x, t, o = {}) {
  list.push({ o: grass(t, o), X: null }); const Wi = new Mesh(), z0 = 7.4, pole = i => { const le = (hash(i, 200) - .5) * .24, l2 = (hash(i, 201) - .5) * .2; return { b: [i * 3.2, 0, z0], X: K.mm(K.move(i * 3.2, 0, z0), K.mm(K.turn("z", le), K.turn("x", l2))) }; };
  if (o.fence !== false) for (const sd of o.fenceSides || [-1, 1]) for (let i = Math.floor((x - 42) / 3.2); i <= (x + 42) / 3.2; i++) { const a = pole(i), b = pole(i + 1), T = q => { const p = K.at(q.X, [0, q.h, 0]); p[2] = p[2] * sd; return p; }; const Xa = a.X.slice(); if (sd < 0) { Xa[11] *= -1; } list.push({ o: post(), X: Xa }); for (const h of [.45, .82, 1.18]) { const A = K.at(Xa, [0, h, 0]), Xb = b.X.slice(); if (sd < 0) Xb[11] *= -1; const B = K.at(Xb, [0, h, 0]), m = add(mul(add(A, B), .5), [0, -1, 0], .05 + .08 * hash(i, h * 100)), d = Math.hypot(A[0] - K.cam.p[0], A[2] - K.cam.p[2]), r = Math.max(.004, d * .0011); if (hash(i, h * 90 + sd) > .12) Wi.tube([A, m, B], [r, r, r], 3, WI, { cap: false }); } }
  if (Wi.m.length) list.push({ o: Wi.done(mat), X: null, flat: 1 });
  for (let i = Math.floor((x - 170) / 17); i <= (x + 170) / 17; i++) for (const sd of [-1, 1]) { const q = hash(i, sd + 300); if (q < .35) continue; const z = sd * (13 + 62 * hash(i, sd + 310) ** 1.3); list.push({ o: palm(1 + (q * 50 | 0) % 5), X: K.mm(K.move((i + hash(i, sd + 320)) * 17, 0, z), K.mm(K.turn("y", q * 9), K.scale(.8 + .4 * q))), flat: Math.abs(z) > 40 }); }
}
// a zebu of the plain: hump, long ears, loose skin under the neck. It looks along +x. Returns the mesh and where the eyes are
function cow(s) { const k0 = "cow" + s; if (baked[k0]) return baked[k0]; const M = new Mesh(), up = .10 * (hash(s, 1) - .5), ring = (x, y, rx, ry, q) => ({ c: [x, y, 0], u: [0, 0, 1], v: [0, 1, 0], r: a => 1 / Math.hypot(COS(a) / rx, SIN(a) / ry), s: q, m: CW });
  M.loft([ring(-.86, 1.14, .07, .10, 0), ring(-.82, 1.12, .22, .26, .1), ring(-.55, 1.07, .30, .34, .3), ring(-.1, 1.02, .34, .36, .5), ring(.35, 1.05, .30, .37, .7), ring(.62, 1.10, .22, .30, .85), ring(.80, 1.18, .13, .20, 1)], 16, CW); M.ball([.36, 1.44, 0], .17, CW, 7, [[1.1, 0, 0], [0, .9, 0], [0, 0, .62]]);
  const hd = [1.16, 1.42 + up, 0], nz = [1.50, 1.20 + up, 0]; M.tube([[.55, 1.18, 0], [.86, 1.30, 0], hd], [.20, .15, .12], 10, CW, { shape: a => 1 + .25 * Math.max(0, -SIN(a)) }); M.tube([add(hd, [-.05, .03, 0]), [1.24, 1.38 + up, 0], [1.38, 1.28 + up, 0], nz], [.11, .125, .09, .075], 10, CW); M.ball(add(nz, [.01, -.005, 0]), .066, CD, 5);
  for (const d of [-1, 1]) { M.tube([add(hd, [0, .03, d * .10]), add(hd, [-.03, -.05, d * .24]), add(hd, [-.03, -.17, d * .31])], [.03, .055, .012], 6, CW); M.tube([add(hd, [-.02, .10, d * .07]), add(hd, [-.05, .20, d * .17]), add(hd, [-.03, .34, d * .19])], [.032, .024, .006], 6, CD); M.ball(add(hd, [.10, .02, d * .105]), .018, CD, 4);
    for (const [x, h] of [[-.62, 1], [.46, 0]]) { const st = .07 * (hash(s, x * 50 + d * 3) - .5); M.tube([[x, .98, d * .17], [x + (h ? -.08 : 0), .55, d * .18], [x + st, .30, d * .17], [x + st, .08, d * .17]], [.13, .065, .042, .038], 7, CW); M.tube([[x + st, .08, d * .17], [x + st + .02, 0, d * .17]], [.045, .055], 6, CD); } }
  M.tube([[-.85, 1.24, 0], [-.95, .9, .02], [-.93, .55, .03]], [.03, .018, .035], 5, CW); return baked[k0] = { o: M.done(mat), eyes: [-1, 1].map(d => add(hd, [.11, .02, d * .11])) }; }
module.exports = { grass, put, palm, cow, mat };
