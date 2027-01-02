// Our look for films: 320 x 180 art pixels, drawn and lit in code. A frame depends on t alone, never on the frame before.
"use strict";
const W = 320, H = 180, N = W * H;
const A = new Float32Array(N * 3), E = new Float32Array(N * 3), NX = new Float32Array(N), NY = new Float32Array(N), REC = new Float32Array(N);
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const seg = (t, a, b) => clamp((t - a) / (b - a)), ease = k => k * k * (3 - 2 * k), es = (t, a, b) => ease(seg(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k, mixc = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const hash = (x, y = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (x, y = 0) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };

// ---------- drawing: each dot keeps its color, which way it faces and how much lamp light it takes ----------
let rec = 1, clip = [0, 0, W, H];
function put(x, y, c, nx = 0, ny = 0, e = 0) {
  if (x < clip[0] || y < clip[1] || x >= clip[2] || y >= clip[3]) return;
  const i = y * W + x, j = i * 3;
  A[j] = c[0]; A[j + 1] = c[1]; A[j + 2] = c[2]; E[j] = c[0] * e; E[j + 1] = c[1] * e; E[j + 2] = c[2] * e;
  NX[i] = nx; NY[i] = ny; REC[i] = rec;
}
function glow(x, y, c, k) { if (x < 0 || y < 0 || x >= W || y >= H) return; const j = (y * W + x) * 3; E[j] += c[0] * k; E[j + 1] += c[1] * k; E[j + 2] += c[2] * k; }
function rect(x0, y0, x1, y1, c, e) { for (let y = Math.round(y0); y < y1; y++) for (let x = Math.round(x0); x < x1; x++) put(x, y, c, 0, 0, e); }
function poly(p, c, nf, e) {
  let a = 1e9, b = -1e9; for (const q of p) { a = Math.min(a, q[1]); b = Math.max(b, q[1]); }
  for (let y = Math.max(0, Math.floor(a)); y <= Math.min(H - 1, b); y++) {
    const xs = [], yc = y + .5;
    for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i + 1) % p.length]; if ((u[1] <= yc) !== (v[1] <= yc)) xs.push(u[0] + (yc - u[1]) / (v[1] - u[1]) * (v[0] - u[0])); }
    xs.sort((m, n) => m - n);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.round(xs[k])); x < Math.min(W, Math.round(xs[k + 1])); x++) { const n = nf ? nf(x, y) : [0, 0]; put(x, y, c, n[0], n[1], e); }
  }
}
function cap(x0, y0, r0, x1, y1, r1, c, e) { // a limb: round, thicker at one end
  const R = Math.max(r0, r1, .5) + 1, dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1e-6;
  for (let y = Math.max(0, Math.floor(Math.min(y0, y1) - R)); y <= Math.min(H - 1, Math.max(y0, y1) + R); y++)
    for (let x = Math.max(0, Math.floor(Math.min(x0, x1) - R)); x <= Math.min(W - 1, Math.max(x0, x1) + R); x++) {
      const px = x + .5 - x0, py = y + .5 - y0, k = clamp((px * dx + py * dy) / L), ox = px - dx * k, oy = py - dy * k, r = Math.max(.55, lerp(r0, r1, k)), d = Math.hypot(ox, oy);
      if (d <= r) put(x, y, c, ox / r, oy / r, e);
    }
}
function ell(cx, cy, rx, ry, c, e, test) {
  for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(H - 1, cy + ry); y++) for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(W - 1, cx + rx); x++) {
    const u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry; if (u * u + v * v <= 1 && (!test || test(u, v, x, y))) put(x, y, c, u, v, e);
  }
}
// ---------- light ----------
function shade(amb, lights) {
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const j = i * 3, nx = NX[i], ny = NY[i], flat = !nx && !ny, m = flat ? .8 : .55 - .45 * ny - .2 * nx; // moon from the top left
    let r = amb[0] * m, g = amb[1] * m, b = amb[2] * m;
    if (REC[i] > 0) for (const l of lights) {
      let dx = l.x - x, dy = l.y - y; const d = Math.hypot(dx, dy) + .01; dx /= d; dy /= d;
      let k = l.k * REC[i] / (1 + (d / l.r) * (d / l.r)) * (flat ? .55 : Math.max(0, .15 + .95 * (nx * dx + ny * dy)));
      if (l.cone) { const along = -dx * l.cone; if (along <= 0) continue; k *= clamp(1.35 - Math.abs(dy) / along * l.w); }
      if (k > 0) { r += l.c[0] * k; g += l.c[1] * k; b += l.c[2] * k; }
    }
    A[j] = A[j] * r + E[j]; A[j + 1] = A[j + 1] * g + E[j + 1]; A[j + 2] = A[j + 2] * b + E[j + 2];
  }
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
function develop(out, fade, vig = .5) { // few levels of color, mixed by a fixed dot pattern
  const Q = 26;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 3) {
    const u = (x - W / 2) / (W / 2), v = (y - H / 2) / (H / 2), f = fade * (1 - vig * Math.pow((u * u + v * v) / 2, 1.3)), b = BAYER[(y & 3) * 4 + (x & 3)];
    for (let c = 0; c < 3; c++) { const s = Math.sqrt(1 - Math.exp(-Math.max(0, A[i + c]) * f * .95)); out[i + c] = clamp(Math.round(s * Q + b * .9) / Q) * 255; }
  }
}
// ---------- letters ----------
const F = { A: "7E1111117E", E: "7F49494941", I: "00417F4100", L: "7F40404040", N: "7F0408107F", O: "3E4141413E", S: "2649494932", B: "7F49494936", T: "03017F0103", W: "3F4038403F",
  a: "2054547840", b: "7F28444438", c: "3844444428", d: "384444287F", e: "3854545418", f: "00087E0902", g: "18A4A49C78", h: "7F08040478", i: "00447D4000", l: "00417F4000", m: "7C04780478", n: "7C08040478",
  o: "3844444438", r: "7C08040408", s: "4854545424", t: "04043F4424", u: "3C4040207C", v: "1C2040201C", w: "3C4030403C", y: "4C9090907C", ",": "0080703000", ".": "0000606000", " ": "0000000000" };
F["Ó"] = F.O;
function text(s, cx, y, z, c, k) {
  let x = Math.round(cx - s.length * 6 * z / 2);
  for (const ch of s) { const f = F[ch]; if (!f) throw new Error("no letter " + ch);
    for (let i = 0; i < 5; i++) { const col = parseInt(f.substr(i * 2, 2), 16); for (let j = 0; j < 8; j++) if (col >> j & 1) for (let a = 0; a < z; a++) for (let b = 0; b < z; b++) glow(x + i * z + a, y + j * z + b, c, k); }
    if (ch === "Ó") for (let a = 0; a < z * 2; a++) for (let b = 0; b < z; b++) glow(x + 2 * z + a + (z - b) , y - 3 * z + b + (a < z ? 1 : 0), c, k);
    x += 6 * z; }
}
// ---------- things ----------
const STRAW = [.36, .28, .14], RAG = [.15, .15, .15], RAG2 = [.07, .068, .07], SKIN = [.2, .165, .13], BURLAP = [.22, .155, .09], BONE = [.6, .54, .41], VOID = [.004, .004, .006];
function bone(x0, y0, x1, y1, s, c = BONE) {
  const a = Math.atan2(y1 - y0, x1 - x0), px = -Math.sin(a) * s, py = Math.cos(a) * s, mx = (x0 + x1) / 2 + px * .5, my = (y0 + y1) / 2 + py * .5; // a thigh bone: bowed, a ball at the hip, two small knobs at the knee
  cap(x0, y0, s * 1.05, mx, my, s * .72, c); cap(mx, my, s * .72, x1, y1, s * 1.15, c);
  cap(x0, y0, s * .8, x0 + px * 1.7 - Math.cos(a) * s * .8, y0 + py * 1.7 - Math.sin(a) * s * .8, s * 1.05, c); ell(x0 - px * .6, y0 - py * .6, s * .9, s * .9, c);
  for (const k of [-1, 1]) ell(x1 + px * k * .75, y1 + py * k * .75, s * 1.02, s * 1.02, c);
}
// El Silbón. h: how tall he is in dots. pose: joints in radians, 0 is straight down (limbs) or up (spine), forward is plus
function silbon(o) {
  const h = o.h, d = o.dir || 1, t = o.t, P = (o.p || 0) * 2 * Math.PI, wk = o.walk || 0, dark = o.dark || 1, C = c => [c[0] * dark, c[1] * dark, c[2] * dark];
  const leg = off => o.legs ? o.legs[off ? 1 : 0] : [.4 * Math.sin(P + off) * wk + (1 - wk) * (off ? -.1 : .09), (.1 + .85 * Math.max(0, Math.cos(P + off))) * wk + .05];
  const T = .255 * h, S = .255 * h, legs = [0, Math.PI].map(off => { const [a, k] = leg(off), kx = Math.sin(a) * T * d, ky = Math.cos(a) * T; return { kx, ky, fx: kx + Math.sin(a - k) * S * d, fy: ky + Math.cos(a - k) * S }; });
  const hx = o.x, hy = o.gy - Math.max(legs[0].fy, legs[1].fy), lean = (o.lean ?? .16) + .03 * Math.sin(2 * P) * wk, curve = o.curve ?? .25;
  const mx = hx + Math.sin(lean) * .15 * h * d, my = hy - Math.cos(lean) * .15 * h, sx = mx + Math.sin(lean + curve) * .14 * h * d, sy = my - Math.cos(lean + curve) * .14 * h;
  const na = lean + curve + (o.neck ?? .25), nx = sx + Math.sin(na) * .06 * h * d, ny = sy - Math.cos(na) * .06 * h;
  const L = (q, c) => { cap(hx, hy, .024 * h, hx + q.kx, hy + q.ky, .017 * h, C(c)); cap(hx + q.kx, hy + q.ky, .015 * h, hx + q.fx, hy + q.fy, .009 * h, C(SKIN)); cap(hx + q.kx, hy + q.ky, .017 * h, hx + lerp(q.kx, q.fx, .45), hy + lerp(q.ky, q.fy, .45), .016 * h, C(c)); cap(hx + q.fx, hy + q.fy - .005 * h, .009 * h, hx + q.fx + .05 * h * d, hy + q.fy - .003 * h, .006 * h, C(SKIN)); };
  const arm = (a, e, c) => { const ex = sx + Math.sin(a) * .2 * h * d, ey = sy + Math.cos(a) * .2 * h, wx = ex + Math.sin(a + e) * .21 * h * d, wy = ey + Math.cos(a + e) * .21 * h;
    cap(sx, sy, .016 * h, ex, ey, .012 * h, C(c)); cap(ex, ey, .012 * h, wx, wy, .007 * h, C(SKIN));
    for (const q of [-.3, 0, .3]) cap(wx, wy, .004 * h, wx + Math.sin(a + e + q) * .065 * h * d, wy + Math.cos(a + e + q) * .065 * h, .002 * h, C(SKIN)); };
  L(legs[1], RAG2);
  const as = o.arms || [[-.3 * Math.sin(P) * wk, .2], [.3, 2.95]];
  // the sack hangs on his back and swings a little late
  const z = o.sack ?? 1, sw = (.2 * Math.sin(2 * P - 1.3) * wk) + .05 * Math.sin(t * 1.1), bx = mx - d * (.085 + .02 * z) * h - Math.sin(sw) * .05 * h, by = my + .01 * h;
  if (!o.noSack) { cap(sx, sy, .008 * h, bx, by - .06 * h * z, .012 * h, C(BURLAP));
    bone(bx - .01 * h, by - .06 * h * z, bx - d * .035 * h, by - .13 * h * z, .008 * h, C(BONE)); bone(bx + .02 * h * d, by - .06 * h * z, bx + d * .012 * h, by - .115 * h * z, .007 * h, C(BONE));
    ell(bx, by, .062 * h * z, .085 * h * z, C(BURLAP)); ell(bx - d * .02 * h, by + .035 * h * z, .05 * h * z, .055 * h * z, C(BURLAP));
    for (let i = 0; i < 9; i++) put(Math.round(bx + (hash(i, 3) - .5) * .09 * h * z), Math.round(by + (hash(i, 4) - .5) * .13 * h * z), C([.14, .1, .06]), .2, .2); }
  arm(as[0][0], as[0][1], RAG2);
  cap(hx, hy, .03 * h, mx, my, .034 * h, C(RAG)); cap(mx, my, .034 * h, sx, sy, .03 * h, C(RAG));
  for (let i = -3; i <= 3; i++) { const w = Math.sin(t * 3.1 + i * 1.7) * .012 * h - d * .015 * h * (1 + wk); cap(hx + i * .009 * h, hy, .009 * h, hx + i * .012 * h + w, hy + (.05 + .045 * hash(i, 9)) * h, .003 * h, C(i & 1 ? RAG : RAG2)); }
  L(legs[0], RAG2.map(v => v * 1.35));
  arm(as[1][0], as[1][1], RAG);
  // the face is never seen: only the dark under the hat
  cap(sx, sy, .012 * h, nx, ny, .012 * h, C(SKIN)); const tilt = o.tilt ?? .12 * d;
  ell(nx + .008 * h * d, ny - .018 * h, .023 * h, .034 * h, VOID);
  const cx = nx + .006 * h * d, cy = ny - .038 * h, ca = Math.cos(tilt), sa = Math.sin(tilt), R = (u, v) => [cx + (u * ca - v * sa) * h, cy + (u * sa + v * ca) * h];
  const b0 = R(-.088, .004), b1 = R(0, -.004), b2 = R(.088, .004); cap(b0[0], b0[1], .005 * h, b1[0], b1[1], .009 * h, C(STRAW)); cap(b1[0], b1[1], .009 * h, b2[0], b2[1], .005 * h, C(STRAW));
  poly([R(-.034, -.002), R(-.027, -.05), R(-.008, -.044), R(.012, -.052), R(.028, -.046), R(.034, -.002)], C(STRAW), (x, y) => [(x - cx) / (.04 * h), -.5]);
  const e0 = R(-.033, -.008), e1 = R(.033, -.008); cap(e0[0], e0[1], .004 * h, e1[0], e1[1], .004 * h, C([.08, .06, .04]));
  return { hx, hy, sx, sy, nx, ny };
}
function palm(x, base, h, t, c, seed) { // moriche palm: bare trunk, round crown of fans, dry skirt under it
  const s = Math.sin(t * .8 + seed) * .012 * h, top = base - h;
  cap(x, base, Math.max(.8, .018 * h), x + s, top, Math.max(.7, .013 * h), c);
  for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (i - 5) * .42 + Math.sin(t * 1.4 + i + seed) * .04, L = h * (.15 + .03 * hash(i, seed)), fx = x + s + Math.cos(a) * L, fy = top + Math.sin(a) * L * .85;
    cap(x + s, top, .5, fx, fy, .5, c);
    for (let j = -2; j <= 2; j++) { const q = a + j * .42, l = h * .085; cap(fx, fy, .5, fx + Math.cos(q) * l, fy + Math.sin(q) * l + Math.abs(j) * .012 * h, .3, c); } }
}
function sky(pal, hor, t, shift = 0) {
  rec = 0;
  for (let y = 0; y < hor; y++) for (let x = 0; x < W; x++) {
    const f = y / hor, c = mixc(pal.top, pal.low, Math.pow(f, pal.pow || 1.6)), q = Math.max(0, noise((x + shift + t * 1.2) / 46, y / 9) - .48) * 1.5 * (1 - Math.abs(f - .6));
    put(x, y, mixc(c, pal.cloud, clamp(q)), 0, 0, 1);
  }
  if (pal.stars) for (let i = 0; i < 130; i++) { const x = hash(i, 1) * W | 0, y = Math.pow(hash(i, 2), 1.3) * hor * .85 | 0, k = .6 + .4 * Math.sin(t * (1 + 2 * hash(i, 3)) + i); glow(x, y, [.8, .9, 1], k * (hash(i, 5) > .85 ? .7 : .16)); }
  const m = pal.moon; if (m) { for (let y = 0; y < hor; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - m[0], y - m[1]); if (d < m[2] * 7) glow(x, y, pal.halo || [.35, .42, .5], .22 * Math.pow(1 - d / (m[2] * 7), 2)); }
    ell(m[0], m[1], m[2], m[2], pal.disc || [.85, .86, .74], 1); if (!pal.disc) for (let i = 0; i < 9; i++) { const a = hash(i, 21) * 6.3, r = hash(i, 22) * m[2] * .65; ell(m[0] + Math.cos(a) * r, m[1] + Math.sin(a) * r, m[2] * .2, m[2] * .14, [.6, .62, .55], 1); } }
}
const NIGHT = { top: [.003, .005, .014], low: [.024, .044, .078], cloud: [.036, .052, .078], stars: 1, moon: [252, 34, 11] };
const DAWN = { top: [.1, .13, .2], low: [.95, .5, .24], cloud: [.75, .36, .26], pow: 1.4, moon: [86, 104, 9], halo: [1, .55, .2], disc: [1.9, 1.3, .7] };
const MOONAMB = [.25, .35, .54], WARM = [1, .86, .58], RED = [1, .06, .03];

// ---------- the road from the side. M dots to a metre ----------
const M = 20, GY = 148;
function car(x, o) {
  const R = (u, v) => [x + u * M, GY - v * M - (o.bob || 0)], P = a => a.map(q => R(q[0], q[1])), body = [.2, .3, .27], dk = [.02, .025, .03];
  rec = 1;
  for (let i = -46; i < 47; i++) put(Math.round(x + i), GY, [.01, .01, .01]);
  poly(P([[-2.3, .36], [-2.36, .72], [-2.25, .93], [-1.3, 1], [1.02, .99], [2.2, .9], [2.34, .74], [2.3, .36]]), body, (a, y) => [0, clamp((GY - .8 * M - y) / 5, -.2, .9) * -1]);
  poly(P([[-1.32, .98], [-.82, 1.44], [.45, 1.44], [1.04, .98]]), body, (a, y) => [0, y < GY - 1.36 * M ? -1 : -.2]);
  rec = .15; poly(P([[-1.12, 1], [-.74, 1.37], [-.2, 1.37], [-.2, 1]]), dk); poly(P([[-.12, 1], [-.12, 1.37], [.4, 1.37], [.86, 1]]), dk);
  if (o.driver) { ell(...R(.12, 1.14), 2.8, 3.4, [.05, .045, .04]); cap(...R(.04, 1), 3, ...R(.1, .99), 3, [.03, .035, .04]); }
  rec = 1;
  for (const u of [-.16, -1.02, .92]) for (let v = .42; v < .97; v += .05) { const q = R(u, v); put(Math.round(q[0]), Math.round(q[1]), [.06, .09, .08]); }
  for (let u = -2.2; u < 2.2; u += .05) { const q = R(u, .62); put(Math.round(q[0]), Math.round(q[1]), [.5, .5, .48], 0, -.6); }
  poly(P([[-2.44, .44], [-2.44, .56], [-2.1, .56], [-2.1, .44]]), [.6, .6, .6], () => [0, -.5]); poly(P([[2.1, .42], [2.1, .55], [2.42, .55], [2.42, .42]]), [.6, .6, .6], () => [0, -.5]);
  for (const u of [-1.42, 1.42]) { const q = R(u, .33), bob = o.bob || 0; ell(q[0], q[1] - 1, 8.4, 7.6, [.01, .01, .012]); ell(q[0], q[1] + bob, 6.6, 6.6, [.035, .035, .04]); ell(q[0], q[1] + bob, 3.6, 3.6, [.4, .4, .4]);
    for (let i = 0; i < 5; i++) { const a = (o.roll || 0) / .33 + i * 1.257; put(Math.round(q[0] - .5 + Math.cos(a) * 2.5), Math.round(q[1] - .5 + bob + Math.sin(a) * 2.5), [.03, .03, .03]); } }
  rect(R(2.26, 0)[0], R(0, .84)[1], R(2.36, 0)[0], R(0, .66)[1], [.9, .85, .7], (o.beam || 0) * 2.2);
  rect(R(-2.38, 0)[0], R(0, .84)[1], R(-2.3, 0)[0], R(0, .64)[1], [.9, .05, .03], .04 + (o.tail || 0) * 1.3);
  if (o.door) { // the driver's door stands open toward us
    rec = .3; poly(P([[-.12, .4], [-.12, 1.38], [.42, 1.38], [.9, .98], [.9, .4]]), [.012, .012, .016]); cap(...R(.0, .62), 3, ...R(.35, .6), 3, [.08, .05, .04]); cap(...R(-.02, .62), 2.5, ...R(-.08, 1.02), 2.5, [.08, .05, .04]);
    rec = 1; poly(P([[.9, .42], [.9, .98], [1.28, .9], [1.28, .24]]), [.15, .22, .2], () => [.5, -.1]); poly(P([[.9, .98], [.5, 1.38], [.58, 1.4], [1.28, .92]]), [.13, .19, .17]); }
  return { hx: R(2.36, 0)[0], hy: R(0, .75)[1], tx: R(-2.4, 0)[0], ty: R(0, .74)[1] };
}
function side(o) {
  const t = o.t, s = o.scroll || 0, pal = o.pal || NIGHT, dawn = pal === DAWN, hor = 117, b = o.beam || 0;
  sky(pal, hor, t, s * .25);
  rec = 0;
  const tree = dawn ? [.1, .07, .08] : [.008, .014, .02];
  for (let x = 0; x < W; x++) { const n = noise((x + s * .9) / 11, 3) * 5 + noise((x + s * .9) / 3, 5) * 2; for (let y = Math.round(hor - n); y < hor; y++) put(x, y, tree, 0, 0, 1); }
  for (const [sp, n, h0, gap, sd] of [[2.2, 9, 30, 64, 1], [5, 7, 52, 118, 2]]) for (let i = -1; i < n; i++) { const k = Math.floor(s * sp / gap) + i, x = k * gap - s * sp + hash(k, sd) * gap * .7; if (x > -40 && x < W + 40) palm(x, hor + 3 + sd * 2, h0 * (.8 + .5 * hash(k, sd + 7)), t, dawn ? [.07, .045, .05] : sd === 1 ? [.014, .024, .034] : [.006, .01, .016], k * 3 + sd); }
  if (o.far) o.far();
  // where the lamps are
  const cx = o.carX, hx = cx + 2.36 * M, hy = GY - .75 * M, tx = cx - 2.4 * M, tail = o.tail || 0;
  rec = 0;
  const soil = dawn ? [.2, .13, .09] : [.05, .065, .06], gr = dawn ? [.42, .27, .13] : [.1, .13, .1];
  const lit = (x, y) => { const d = x - hx; let k = 0; if (d > -3) k = b * Math.exp(-d / 120) * clamp(1.3 - Math.abs(y - GY + 2) / (7 + d * .17)) * clamp((d + 3) / 14); return k; };
  for (let y = hor; y < H; y++) for (let x = 0; x < W; x++) {
    const road = y > GY - 9 && y < GY + 11, par = road ? M : lerp(5, M * 1.4, (y - hor) / (H - hor)), wx = Math.floor(x + s * par), g = hash(wx, y), k = lit(x, y), r = tail * Math.exp(-Math.hypot((x - tx) / 30, (y - GY) / 8)) * 1.2;
    let c = road ? [.055, .06, .068].map(v => v * (.8 + .4 * g) * (dawn ? 2.4 : 1)) : mixc(soil, gr, g * .7);
    if (road && Math.abs(y - GY - 1) < 1 && ((wx % 120) + 120) % 120 < 50) c = [.4, .3, .08];
    put(x, y, c, 0, 0, 0); const j = (y * W + x) * 3; for (let q = 0; q < 3; q++) E[j + q] += c[q] * (k * 5.5 * WARM[q] + r * 6 * RED[q]);
  }
  for (let x = 0; x < W; x++) { const wx = Math.floor(x + s * M * .8), n = 2 + hash(wx, 31) * 9 * noise(wx / 17, 8), bend = Math.sin(t * 1.7 + wx * .05) * .2; for (let i = 0; i < n; i++) { const y = GY - 9 - i, X = Math.round(x + i * bend), k = lit(X, y) * 3.2; put(X, y, mixc(gr, soil, hash(wx, 4)), 0, 0, 0); glow(X, y, [gr[0] * WARM[0], gr[1] * WARM[1], gr[2] * WARM[2]], k); } }
  rec = 1;
  if (o.behind) o.behind();
  car(cx, { beam: b, tail, bob: o.bob, roll: s + (cx - (o.x0 ?? cx)) / M, driver: o.driver, door: o.door });
  if (o.front) { rec = 1; o.front(); }
  // light in the air
  if (b > 0) for (let x = Math.round(hx); x < W; x++) { const d = x - hx, hw = 3 + d * .15; for (let y = Math.round(hy - hw * 2); y < hy + hw * 2; y++) { const v = (y - hy - d * .02) / hw; glow(x, y, WARM, b * .2 * Math.exp(-v * v * 2) * Math.exp(-d / 110) * (.7 + .6 * noise((x + s * M) / 20, y / 8 + t * .6))); } }
  if (tail > 0) for (let y = 90; y < H; y++) for (let x = 0; x < tx + 70; x++) { const d = Math.hypot(x - tx, y - hy); if (d < 70) glow(x, y, RED, tail * .16 * Math.pow(1 - d / 70, 2)); }
  // grass close to us, dark and quick
  rec = 0; for (let x = 0; x < W; x++) { const wx = Math.floor(x + s * M * 2), n = 4 + 13 * noise(wx / 13, 2) * (.4 + .6 * hash(wx, 6)); for (let i = 0; i < n; i++) put(Math.round(x + i * .25 * Math.sin(t * 2 + wx * .03)), H - 1 - i, dawn ? [.05, .03, .03] : [.004, .007, .008], 0, 0, 1); }
  // ground mist
  for (let y = 96; y < 146; y++) for (let x = 0; x < W; x++) { const q = Math.max(0, noise((x + s * 9 + t * 5) / 50, y / 8 + 20) - .45) * (1 - Math.abs(y - 122) / 26); if (q > 0) glow(x, y, dawn ? [.8, .5, .35] : [.1, .15, .2], q * (o.mist ?? .35)); }
  const lights = []; if (b > 0) lights.push({ x: hx - 4, y: hy, c: WARM, k: 7 * b, r: 90, cone: 1, w: .95 }); if (tail > 0) lights.push({ x: tx, y: hy + 2, c: RED, k: 3.6 * tail, r: 44 });
  if (dawn) lights.push({ x: 86, y: 100, c: [1, .6, .3], k: 1.5, r: 200 });
  shade(dawn ? [.5, .42, .5] : MOONAMB, lights);
}
// ---------- inside, from the back seat ----------
function cabin(o) {
  const t = o.t, b = o.beam, dist = o.dist, mv = o.moving, jx = mv * (noise(t * 3, 1) - .5) * 2, jy = mv * (noise(t * 9, 2) - .5) * 2.4, hor = 74 + jy, cx = 150 + jx;
  sky({ ...NIGHT, moon: [226, 42, 8] }, Math.ceil(hor), t); rec = 0;
  for (let x = 0; x < W; x++) for (let y = Math.round(hor - 2 - noise(x / 9, 3) * 5); y < hor; y++) put(x, y, [.007, .012, .018], 0, 0, 1);
  for (let y = Math.ceil(hor); y < 130; y++) for (let x = 0; x < W; x++) {
    const z = 58 / (y + .5 - hor), xw = (x - cx) * z / 105, g = hash(Math.floor(xw * 7), Math.floor((z + dist) * 2.2)), road = Math.abs(xw) < 3.3;
    let c = road ? [.06, .065, .07].map(v => v * (.8 + .4 * g)) : mixc([.05, .06, .045], [.16, .17, .09], g);
    if (road && Math.abs(xw) < .09 + z * .004 && (z + dist) % 9 < 4) c = [.5, .38, .09]; if (road && Math.abs(Math.abs(xw) - 3) < .07 + z * .004) c = [.3, .3, .28];
    const k = b * 4.2 * Math.exp(-Math.pow((z - 9) / 17, 2)) * Math.exp(-Math.pow(xw / (2.4 + z * .14), 2));
    put(x, y, [c[0] * (.3 + k * WARM[0]), c[1] * (.42 + k * WARM[1]), c[2] * (.6 + k * WARM[2])], 0, 0, 1);
  }
  for (let i = 9; i >= 0; i--) { const gap = 17, k = Math.floor(dist / gap) + i, z = k * gap - dist + 3; if (z < 3) continue; const s = hash(k, 5) > .5 ? 1 : -1, x = cx + s * (6 + 7 * hash(k, 6)) * 105 / z, y = hor + 58 / z * 1, h = 105 * (5 + 4 * hash(k, 7)) / z, l = b * Math.exp(-z / 16) * .5;
    if (h < 260) palm(x, y, h, t, [.006 + l * .1, .01 + l * .1, .014 + l * .05], k); }
  // palms were painted without their own light: show them as they are
  for (let i = 0; i < N; i++) if (!E[i * 3] && !E[i * 3 + 1]) { E[i * 3] = A[i * 3]; E[i * 3 + 1] = A[i * 3 + 1]; E[i * 3 + 2] = A[i * 3 + 2]; }
  // the car around us
  rec = 1; const IN = [.05, .05, .055], V = mv * (noise(t * 7, 5) - .5);
  poly([[0, 0], [W, 0], [W, 14], [262, 17], [160, 15], [58, 17], [0, 14]], IN, () => [0, .4]);
  poly([[0, 0], [66, 14], [34, 118], [0, 130]], IN, () => [.5, 0]); poly([[W, 0], [254, 14], [286, 118], [W, 130]], IN, () => [-.5, 0]);
  poly([[0, 124], [34, 114], [90, 109], [230, 109], [286, 114], [W, 124], [W, H], [0, H]], [.055, .05, .045], (x, y) => [0, y < 117 ? -1 : .3]);
  ell(100, 125, 15, 9, [.02, .02, .02]); const dg = o.dash;
  for (let i = 0; i < 9; i++) { const a = Math.PI * (1 + i / 8); glow(Math.round(100 + Math.cos(a) * 12), Math.round(127 + Math.sin(a) * 9), [.5, .9, .5], dg * .55); }
  { const a = Math.PI * (1.05 + .5 * o.needle), R = 9; for (let i = 0; i < R; i++) glow(Math.round(100 + Math.cos(a) * i), Math.round(127 + Math.sin(a) * i * .8), [1, .35, .1], dg * .8); }
  rect(168, 122, 206, 130, [.02, .02, .02]); for (let x = 171; x < 203; x += 3) glow(x, 126, [.9, .6, .2], dg * .28);
  // mirror
  poly([[132, 17], [190, 17], [194, 22], [192, 35], [131, 35], [128, 22]], [.05, .05, .05], () => [0, -.6]); rec = 0; rect(132, 20, 190, 33, [.02, .032, .05], 1); rect(138, 23, 184, 32, [.035, .055, .085], 1); rect(132, 29, 190, 33, [.006, .008, .012], 1);
  if (o.inMirror) { const k = o.inMirror; ell(163, 33 - 5 * k, 15, 2, [.001, .001, .001], 1); rect(157, 29 - 6 * k, 169, 33, [.001, .001, .001], 1); }
  rec = 1; cap(161, 14, 1.5, 161, 18, 1.5, IN);
  // wheel and driver
  ell(100, 138, 34, 25, [.07, .06, .05], 0, (u, v) => u * u + v * v > .78); cap(68, 138, 2, 132, 138, 2, [.07, .06, .05]);
  if (!o.empty) {
  const dx = 101 + V + (o.lean || 0), dy = 102 + (o.breath || 0) + V, turn = o.turn || 0;
  cap(64, 142, 6, 73, 128, 4, [.16, .17, .2]); cap(73, 128, 3, 76, 121, 3, [.36, .25, .18]); cap(140, 142, 6, 128, 128, 4, [.16, .17, .2]); cap(128, 128, 3, 125, 121, 3, [.36, .25, .18]);
  rec = .22; cap(dx - 24, 146, 12, dx + 26, 146, 12, [.16, .17, .2]); cap(dx, dy + 13, 7.5, dx, dy + 26, 9, [.24, .165, .115]); cap(dx - 11, 137, 3, dx + 11, 137, 3, [.2, .21, .25]);
  ell(dx, dy, 13, 16, [.33, .23, .16]); ell(dx - 13 + turn * 4, dy + 2, 2.5, 4, [.36, .25, .18]); ell(dx + 13 + turn * 1, dy + 2, 2.5, 4, [.36, .25, .18]);
  ell(dx - turn * 2, dy - 3, 13.6, 15, [.045, .03, .022], 0, (u, v) => v < .8 - u * u * .25 - turn * u * .5); if (turn > .2) { ell(dx + 12 * turn, dy + 3, 3, 5, [.36, .25, .18]); cap(dx + 13.5 * turn, dy + 3, 1.4, dx + 15 * turn, dy + 5, 1, [.36, .25, .18]); }
  }
  rec = 1; poly([[52, H], [55, 158], [64, 148], [138, 148], [147, 158], [151, H]], [.085, .06, .045], (x, y) => [0, y < 153 ? -1 : 0]);
  poly([[176, H], [179, 158], [188, 148], [262, 148], [271, 158], [275, H]], [.085, .06, .045], (x, y) => [0, y < 153 ? -1 : 0]);
  // what sits between us and the driver
  if (o.rise > 0) { const r = o.rise, y = 196 - 92 * r, x = 214 - 20 * r, C = [.1, .08, .05];
    cap(x - 46, y + 88, 20, x + 46, y + 88, 20, [.04, .042, .048]); cap(x, y + 20, 10, x, y + 80, 15, [.02, .018, .016]);
    ell(x, y + 14, 15, 20, VOID); ell(x, y + 6, 74, 9, C); ell(x, y + 9, 66, 7, VOID); ell(x, y + 5, 74, 7.5, C);
    poly([[x - 27, y + 5], [x - 22, y - 26], [x - 6, y - 22], [x + 9, y - 27], [x + 22, y - 23], [x + 27, y + 5]], C, (a) => [(a - x) / 30, -.55]); ell(x, y + 4, 27, 3.5, [.015, .012, .01]);
    for (let i = 0; i < 60; i++) { const a = hash(i, 41) * 6.28, q = .5 + hash(i, 42) * .48; put(Math.round(x + Math.cos(a) * 74 * q), Math.round(y + 4 + Math.sin(a) * 7 * q), [.16, .125, .07], 0, -.6); } }
  if (o.hand > 0) { const k = o.hand; for (let i = 0; i < 4; i++) { const r = clamp(k * 1.7 - i * .18), bx = 156 - i * 8, by = 172 - i * 1.5 + 34 * (1 - ease(clamp(k * 3))), e = ease(r), ax = bx - 9 * e, ay = by - 27 * e, tx = ax - 11 * e, ty = ay + 6 * e; cap(200, 200, 9, bx, by, 4, [.2, .17, .14]); cap(bx, by, 3, ax, ay, 2.3, [.3, .26, .21]); cap(ax, ay, 2.3, tx, ty, 1.5, [.3, .26, .21]); cap(tx, ty, 1.5, tx - 1, ty + 4 * e, .8, [.12, .1, .08]); } }
  const L = [{ x: 150, y: 78, c: WARM, k: .8 * b, r: 90 }, { x: 100, y: 118, c: [.5, .9, .5], k: .9 * dg, r: 26 }];
  if (o.red) L.push({ x: 160, y: 230, c: RED, k: 2.4 * o.red, r: 110 });
  shade([.17, .24, .36], L);
}
// ---------- the mirror, close ----------
function mirror(o) {
  const t = o.t, r = o.red; rec = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(x, y, mixc([.012, .02, .034], [.03, .045, .07], noise(x / 60, y / 40 + 3)), 0, 0, 1);
  const x0 = 26, x1 = 294, y0 = 40, y1 = 142;
  rec = 1; poly([[x0 - 2, y0 - 7], [x1 + 2, y0 - 7], [x1 + 9, y0 + 2], [x1 + 6, y1 + 1], [x1 - 4, y1 + 8], [x0 + 4, y1 + 8], [x0 - 6, y1 + 1], [x0 - 9, y0 + 2]], [.1, .1, .11], (x, y) => [0, y < y0 ? -1 : .6]); cap(160, 0, 7, 160, 32, 5, [.08, .08, .085]);
  // behind the car: sky, plain and road through the rear window
  rec = 0; const hor = 86; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { let c;
    if (y < hor - noise(x / 8, 2) * 4) c = mixc([.02, .035, .065], [.06, .095, .14], (y - y0) / (hor - y0)); else if (y < hor) c = [.008, .013, .02];
    else { const z = 40 / (y + .5 - hor), xw = (x - 172) * z / 90, g = hash(Math.floor(xw * 9), Math.floor(z * 5)), road = Math.abs(xw) < 3; c = (road ? [.022, .03, .042] : [.02, .034, .034]).map(v => v * (.7 + .6 * g)); const q = r * Math.exp(-z / 4) * .11; c = [c[0] + q * (.6 + .4 * g), c[1] + q * .03, c[2] + q * .02]; }
    put(x, y, c, 0, 0, 1); }
  for (const [x, h, s] of [[60, 34, 1], [92, 26, 2], [262, 38, 3], [284, 27, 4]]) palm(x, hor + 2, h, t, [.008, .013, .02], s);
  // him: first only legs and ragged shirt, too tall for the glass; then he bends down and the hat comes into it
  clip = [x0, y0, x1, y1]; rec = 1; const hat = o.hat, sx = 190 + Math.sin(t * .7) * 1.5;
  if (o.show > 0) { const k = o.show, dark = c => c.map(v => v * k);
    cap(sx - 13, 150, 7, sx - 10, 92, 9, dark(RAG2)); cap(sx + 13, 150, 7, sx + 9, 92, 9, dark(RAG2));
    cap(sx, 98, 15, sx + 2, 30, 20, dark(RAG)); for (let i = -4; i <= 4; i++) cap(sx + i * 4, 96, 4, sx + i * 4.6 + Math.sin(t * 2 + i) * 1.5, 106 + 12 * hash(i, 8), 1, dark(i & 1 ? RAG : RAG2));
    cap(sx + 30, 42, 6, sx + 36, 88, 4, dark(RAG2)); cap(sx + 36, 88, 4, sx + 33, 122, 2.5, dark(SKIN)); for (let i = -1; i < 3; i++) cap(sx + 33, 122, 1.6, sx + 30 + i * 4, 139, .8, dark(SKIN));
    ell(sx + 44, 74, 17, 27, dark(BURLAP)); bone(sx + 42, 50, sx + 52, 34, 2.5, dark(BONE));
    if (hat > 0) { const y = 20 + 56 * hat, hx = sx - 6; cap(sx, 36, 12, hx, y + 4, 8, dark(SKIN)); ell(hx, y + 11, 15, 20, VOID); ell(hx, y + 1, 58, 8, dark(STRAW)); ell(hx, y + 5, 51, 6, VOID); ell(hx, y + 11, 14, 19, VOID); ell(hx, y - 1, 58, 6, dark(STRAW));
      poly([[hx - 22, y], [hx - 18, y - 27], [hx - 4, y - 22], [hx + 8, y - 28], [hx + 18, y - 24], [hx + 22, y]], dark(STRAW), a => [(a - hx) / 26, -.4]); } }
  // the car's own rear window and seat
  const IN = [.03, .03, .035]; rec = .4; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const k = (y - y0) / (y1 - y0), l = x0 + 26 - 20 * k, q = x1 - 26 + 20 * k; if (x < l || x > q || y < y0 + 5 || y > y1 - 17 - 2 * Math.cos((x - 160) / 60)) put(x, y, IN, 0, y > y1 - 20 && y < y1 - 14 ? -1 : 0); }
  // the driver's eyes
  rec = .8; const ex = 72, ey = 112, wide = o.wide, look = o.look; ell(75, 112, 48, 40, [.05, .032, .024]); ell(122, 120, 5, 10, [.3, .2, .14]); ell(76, 124, 45, 44, [.34, .23, .16]); ell(77, 87, 38, 10, [.05, .032, .024]);
  for (const s of [-1, 1]) { const x = ex + s * 20 + 4; cap(x - s * 7, ey - 10 - 3 * wide, 1.7, x + s * 9, ey - 9 - wide, 1.1, [.05, .032, .024]); ell(x, ey, 9.5, 2 + 4 * wide, [.07, .04, .03]); if (o.blink < .5) { ell(x, ey, 8, 1.2 + 3.6 * wide, [.75, .74, .7]); ell(x + look * 3, ey, 2.7, Math.min(2.7, 1.2 + 3.6 * wide), [.03, .02, .015]); put(Math.round(x + look * 3 - 1), Math.round(ey - 1), [1, 1, 1], 0, 0, .7); } }
  cap(76, 112, 2.5, 75, 136, 5.5, [.35, .24, .165]); clip = [0, 0, W, H];
  const L = []; if (r > 0) L.push({ x: 190, y: 168, c: RED, k: 3.2 * r, r: 52 }); L.push({ x: 60, y: 60, c: [.5, .65, .9], k: .5, r: 90 });
  shade([.26, .36, .52], L);
  for (let i = 0; i < 46; i++) { glow(214 + i, y0 + 46 - i, [.4, .5, .6], .03); glow(220 + i, y0 + 46 - i, [.4, .5, .6], .03); }
}
// ---------- the trunk lid, close: where he counts ----------
const SLOT = [62, 122, 182, 246];
function lid(o) {
  const t = o.t, dawn = o.dawn; rec = 0;
  for (let y = 0; y < 64; y++) for (let x = 0; x < W; x++) { const g = noise(x / 30, y / 14); put(x, y, dawn ? mixc([.8, .42, .22], [.3, .2, .2], clamp(y / 64 + g * .3)) : mixc([.02, .035, .06], [.01, .016, .024], y / 64 + g * .3), 0, 0, 1); }
  rec = 1; for (let y = 58; y < H; y++) for (let x = 0; x < W; x++) { const s = (y - 58) / 122, edge = y > 158, sl = 20 - 14 * s, seam = Math.abs(x - sl) < 1.2 || Math.abs(x - (W - sl)) < 1.2;
    put(x, y, seam ? [.01, .012, .012] : edge ? [.08, .12, .11] : mixc([.075, .12, .11], [.12, .18, .165], Math.exp(-Math.pow((x - 90 - y * .7) / 46, 2)) + .3 * s), 0, edge ? .7 : y > 154 ? -1 : -.4 - .2 * s);
    if (!edge && hash(x, y) > .9975) put(x, y, [.3, .36, .38], 0, -.9); if (!edge && hash(x >> 2, y >> 1) > .996) put(x, y, [.16, .09, .05], 0, -.4); }
  rect(0, 56, W, 60, [.012, .012, .014]); for (let x = 0; x < W; x++) put(x, 60, [.45, .47, .47], 0, -.9); // rubber and trim under the rear window
  ell(152, 168, 6, 6, [.4, .4, .4]); ell(152, 168, 3.6, 3.6, [.12, .12, .12]); cap(152, 166, .6, 152, 170, .6, [.01, .01, .01]);
  for (const x of [0, 270]) { rect(x, 162, x + 50, 177, [.3, .01, .01], dawn ? 0 : o.red * 2.4); rect(x, 161, x + 50, 162, [.45, .45, .45]); }
  const B = (x, y, a) => { rec = 0; for (let i = -22; i < 24; i++) for (let k = 0; k < 5; k++) { const X = Math.round(x + 5 + a * i * .3 + k), Y = Math.round(y + i); if (Y > 58 && Y < 158 && X > 0 && X < W) { const j = (Y * W + X) * 3; A[j] *= .5; A[j + 1] *= .5; A[j + 2] *= .5; } } rec = 1; bone(x - a * 6, y - 25, x + a * 6, y + 23, 3.5); };
  for (let i = 0; i < o.n; i++) B(SLOT[i], 112 + (i & 1) * 3, [.5, -.4, .3, -.5][i]);
  if (o.key) { ell(284, 132, 8, 6, [.7, .66, .5], 0, (u, v) => u * u + v * v > .5); cap(278, 136, 3.6, 272, 139, 3, [.75, .7, .5]); cap(273, 139, 2, 256, 149, 2, [.75, .7, .5]); for (const q of [0, 1, 2]) { const a = 257 + q * 4, b = 151 - q * 2.4; cap(a, b, .9, a + 1.4, b + 2.4, .9, [.75, .7, .5]); } }
  // his hand
  if (o.hx != null) { const x = o.hx, y = o.hy, g = o.grip, S1 = [.34, .29, .23], S2 = [.24, .2, .16];
    if (o.hold) B(x - 2, y + 30, .2);
    cap(x + 70, y - 110, 24, x + 32, y - 46, 15, RAG); for (let i = 0; i < 6; i++) cap(x + 20 + i * 5, y - 52 + i * 4, 4, x + 12 + i * 6 + Math.sin(t * 2 + i) * 2, y - 36 + i * 3 + 6 * hash(i, 3), 1, i & 1 ? RAG : RAG2);
    cap(x + 32, y - 48, 7, x + 12, y - 14, 6, S1); cap(x + 12, y - 14, 9, x + 4, y - 2, 9, S1);
    for (let i = 0; i < 4; i++) { const w = Math.sin(t * 9 + i) * (o.tremble || 0), bx = x - 6 + i * 6, by = y + 1 - Math.abs(i - 1.2) * 1.5, ax = bx - 9 + i * 4 - (1 - g) * (7 - i * 4), ay = by + 23 + w, tx = ax + 4 * g - i * 1.5 - (1 - g) * (3 - i * 3), ty = ay + 22 - 4 * g + w; cap(bx, by, 4, ax, ay, 2.9, S1); ell(ax, ay, 3.6, 3.6, S1); cap(ax, ay, 2.9, tx, ty, 2, S1); cap(tx, ty, 1.9, tx + .5, ty + 6, .9, S2); }
    cap(x + 12, y - 4, 4, x + 20 - 8 * g, y + 20, 3, S1); cap(x + 20 - 8 * g, y + 20, 3, x + 12 - 6 * g, y + 36, 1.8, S1); }
  const L = dawn ? [{ x: 40, y: 20, c: [1, .62, .32], k: 1.6, r: 240 }] : [{ x: 24, y: 172, c: RED, k: 2.6 * o.red, r: 70 }, { x: 296, y: 172, c: RED, k: 2.6 * o.red, r: 70 }, { x: 160, y: 205, c: RED, k: .9 * o.red, r: 80 }, { x: 30, y: -20, c: [.5, .7, 1], k: .7, r: 160 }];
  shade(dawn ? [.5, .42, .48] : [.34, .46, .66], L);
}

const pen = { set(r) { rec = r; } };
function black() { clip = [0, 0, W, H]; rec = 1; A.fill(0); E.fill(0); REC.fill(0); }
module.exports = { W, H, N, A, E, NX, NY, REC, clamp, seg, ease, es, lerp, mixc, hash, noise, put, glow, rect, poly, cap, ell, shade, develop, text, bone, silbon, palm, sky, car, side, cabin, mirror, lid, NIGHT, DAWN, MOONAMB, WARM, RED, GY, M, SLOT, pen, black };
