// Our film camera: a real 3D scene, lit by lamps, shown as pixel art (480 x 270 dots). Meters, y up, the road runs along x.
"use strict";
const fs = require("fs"), zlib = require("zlib"), W = 480, H = 270, N = W * H;
// ---------- small math ----------
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a)), ease = k => k * k * (3 - 2 * k), es = (t, a, b) => ease(seg(t, a, b));
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1e-9)), mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const HT = new Float32Array(65536); { let s = 12345; for (let i = 0; i < 65536; i++) { s = Math.imul(s, 1664525) + 1013904223 | 0; HT[i] = (s >>> 8 & 0xffffff) / 16777216; } }
const hash = (x, y = 0) => HT[(Math.imul(x | 0, 7919) + Math.imul(y | 0, 104729) ^ (x | 0) >> 7) & 65535];
const noise = (x, y = 0) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 7, y * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 3) * .15;
// placing things: 3 x 4 matrices
const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], mm = (A, B) => { const o = new Array(12); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) o[i * 4 + j] = A[i * 4] * B[j] + A[i * 4 + 1] * B[4 + j] + A[i * 4 + 2] * B[8 + j] + (j === 3 ? A[i * 4 + 3] : 0); return o; };
const move = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z], scale = s => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0];
const turn = (ax, a) => { const c = Math.cos(a), s = Math.sin(a); return ax === "x" ? [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0] : ax === "y" ? [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0] : [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
const at = (X, p) => [X[0] * p[0] + X[1] * p[1] + X[2] * p[2] + X[3], X[4] * p[0] + X[5] * p[1] + X[6] * p[2] + X[7], X[8] * p[0] + X[9] * p[1] + X[10] * p[2] + X[11]], way = (X, p) => [X[0] * p[0] + X[1] * p[1] + X[2] * p[2], X[4] * p[0] + X[5] * p[1] + X[6] * p[2], X[8] * p[0] + X[9] * p[1] + X[10] * p[2]];

// ---------- a mesh that is built by hand: points with a normal, a material and a place on the cloth (q) ----------
class Mesh {
  constructor() { this.p = []; this.nr = []; this.q = []; this.m = []; this.f = []; }
  v(p, q, m) { this.p.push(p[0], p[1], p[2]); this.nr.push(0, 0, 0); this.q.push(q[0], q[1]); this.m.push(m); return this.m.length - 1; }
  t(a, b, c) { this.f.push(a, b, c); }
  // rings along a path. rings: [{ c, u, v, r(a) or number }], closed round; cap ends when asked
  loft(R, n, m, o = {}) {
    const base = this.m.length; R.forEach((g, i) => { for (let k = 0; k <= n; k++) { const a = k / n * 2 * Math.PI, r = typeof g.r === "function" ? g.r(a) : g.r, c = Math.cos(a) * r, s = Math.sin(a) * r * (g.flat || 1); this.v([g.c[0] + g.u[0] * c + g.v[0] * s, g.c[1] + g.u[1] * c + g.v[1] * s, g.c[2] + g.u[2] * c + g.v[2] * s], [o.q0 !== undefined ? o.q0 + k / n * (o.qs || 1) : k / n, g.s !== undefined ? g.s : i / (R.length - 1)], g.m !== undefined ? g.m : m); } });
    for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < n; k++) { const a = base + i * (n + 1) + k, b = a + n + 1; this.t(a, b, a + 1); this.t(a + 1, b, b + 1); }
    if (o.cap !== false) for (const [i, d] of [[0, 1], [R.length - 1, 0]]) { const c = this.v(R[i].c, [.5, R[i].s ?? (d ? 0 : 1)], R[i].m ?? m), s = base + i * (n + 1); for (let k = 0; k < n; k++) d ? this.t(c, s + k, s + k + 1) : this.t(c, s + k + 1, s + k); }
    return base;
  }
  // a limb through points with a radius at each
  tube(P, r, n, m, o = {}) {
    let u = null; const R = P.map((p, i) => { const d = norm(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])); u = u ? norm(sub(u, mul(d, dot(u, d)))) : norm(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); return { c: p, u, v: cross(d, u), r: o.shape ? a => r[i] * o.shape(a, i / (P.length - 1)) : r[i], s: i / (P.length - 1) }; }); return this.loft(R, n, m, o);
  }
  ball(c, r, m, n = 8, X = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { const R = []; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; R.push({ c: add(c, X[1], -Math.cos(a) * r), u: X[0], v: X[2], r: Math.max(1e-4, Math.sin(a) * r) }); } this.loft(R, n + 4, m, { cap: false }); }
  done(mat, o = {}) { // smooth normals, then a list the camera can draw
    const { p, f } = this, nr = new Float32Array(p.length); for (let i = 0; i < f.length; i += 3) { const a = f[i] * 3, b = f[i + 1] * 3, c = f[i + 2] * 3, x1 = p[b] - p[a], y1 = p[b + 1] - p[a + 1], z1 = p[b + 2] - p[a + 2], x2 = p[c] - p[a], y2 = p[c + 1] - p[a + 1], z2 = p[c + 2] - p[a + 2], nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; for (const k of [a, b, c]) { nr[k] += nx; nr[k + 1] += ny; nr[k + 2] += nz; } }
    const n = f.length / 3, P = new Float32Array(n * 9), Nn = new Float32Array(n * 9), Q = new Float32Array(n * 6), M = new Uint8Array(n); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { const v = f[i * 3 + k]; for (let j = 0; j < 3; j++) { P[i * 9 + k * 3 + j] = p[v * 3 + j]; Nn[i * 9 + k * 3 + j] = nr[v * 3 + j]; } Q[i * 6 + k * 2] = this.q[v * 2]; Q[i * 6 + k * 2 + 1] = this.q[v * 2 + 1]; } M[i] = this.m[f[i * 3]]; }
    return { n, P, N: Nn, Q, M, mat, two: o.two !== false, cut: o.cut || null, dim: o.dim || 0 };
  }
}
// ---------- the car out of the game ----------
const LIN = new Float32Array(256); for (let i = 0; i < 256; i++) LIN[i] = Math.pow(i / 255, 2.2);
function loadCar(file) {
  const J = JSON.parse(zlib.gunzipSync(fs.readFileSync(file))), k = J.len / 1000, un = (s, T) => { const b = Buffer.from(s, "base64"); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
  const conv = p => [(p[0] - 500) * k, p[1] * k, -p[2] * k]; // the wheel sits on the left here, so the car is mirrored
  const parts = J.parts.map(q => { const P = un(q.P, Float32Array), Nn = un(q.N, Float32Array), nu = un(q.nu, Uint16Array), nv = un(q.nv, Uint16Array), tex = un(q.tex, Uint8Array), mask = q.mask ? un(q.mask, Uint8Array) : null, part = un(q.part, Uint8Array), n = q.n, off = new Int32Array(n + 1), X = q.X, wh = /^(wheel|steer)/.test(q.kind);
    for (let i = 0; i < n; i++) off[i + 1] = off[i] + nu[i] * nv[i];
    for (let i = 0; i < n * 3; i++) { let a = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], b = [Nn[i * 3], Nn[i * 3 + 1], Nn[i * 3 + 2]]; if (X && !wh) { a = at(X, a); b = way(X, b); } const rear = q.names[part[i / 3 | 0]] === "rear" ? -1 : 1; if (wh) a = [a[0] * k, a[1] * k, -a[2] * k]; else a = [(a[0] - 500) * k, a[1] * k, -a[2] * k * rear]; P.set(a, i * 3); Nn.set([b[0], b[1], -b[2] * rear], i * 3); }
    const o = { kind: q.kind, n, P, N: Nn, nu, nv, off, tex, mask, part, names: q.names, two: true, glow: q.glow, car: 1 };
    o.cut = mask ? (i, u, v) => { const a = texel(o, i, u, v), b = mask[a]; if (!(o.take >> (b & 15) & 1)) return 1; return b & 16 ? 2 : 0; } : null; o.take = 127; return o; }); // bit 7 is the sheet under the cabin, never shown
  const hinge = q => { const h = J.H[q], p = conv(h.p), A = h.ax === "y" ? -h.a : h.a; return a => mm(move(...p), mm(turn(h.ax, A * a), move(-p[0], -p[1], -p[2]))); };
  return { J, k, parts, hinge: { d2: hinge("d2"), d3: hinge("d3"), trunk: hinge("trunk"), hood: hinge("hood") }, conv, wheels: J.wheels.map(w => ({ c: [(w.ax - 500) * k, w.r * k, -w.z * k], r: w.r * k, f: w.f })), eye: [(J.cab.x - 500) * k, J.cab.y * k, -J.cab.z * k], steer: conv(J.steer.p), tilt: J.steer.tilt };
}
const texel = (o, i, u, v) => { let a = u * o.nu[i] | 0, b = v * o.nv[i] | 0; if (a >= o.nu[i]) a = o.nu[i] - 1; if (b >= o.nv[i]) b = o.nv[i] - 1; return o.off[i] + b * o.nu[i] + a; };
// s: { X place, roll (turned wheels, rad), steer, doors:{d2,d3}, bounce }
function putCar(list, C, s) {
  const X = s.X || ID, B = s.body ? mm(X, s.body) : X; let take = 127; const op = s.doors || {}; for (const [d, b] of [["d2", 2], ["d3", 3], ["hood", 1], ["trunk", 6]]) if (op[d]) take &= ~(1 << b);
  for (const o of C.parts) {
    if (o.kind === "body") { list.push({ o, X: B, take, car: 1 }); for (const [d, b] of [["d2", 2], ["d3", 3], ["hood", 1], ["trunk", 6]]) if (op[d]) list.push({ o, X: mm(B, C.hinge[d](op[d])), take: 1 << b, car: 1, noglass: op[d] > .3 }); }
    else if (/^wheel/.test(o.kind)) { const i = +o.kind.slice(5), w = C.wheels[i]; list.push({ o, X: mm(X, mm(move(...w.c), mm(turn("y", w.f ? s.steer || 0 : 0), turn("z", -(s.roll || 0))))), car: 1 }); }
    else if (/^door/.test(o.kind)) { const d = "d" + o.kind.slice(4); list.push({ o, X: op[d] ? mm(B, C.hinge[d](op[d])) : B, car: 1 }); }
    else if (o.kind === "steer") list.push({ o, X: mm(B, mm(move(...C.steer), mm(turn("z", C.tilt), turn("x", (s.steer || 0) * 3.5)))), car: 1, inside: 1 });
    else list.push({ o, X: B, car: 1, inside: o.kind === "cabin" });
  }
}
// ---------- the frame ----------
const Z = new Float32Array(N), VI = new Int16Array(N), VT = new Int32Array(N), VU = new Float32Array(N), VV = new Float32Array(N), GZ = new Float32Array(N), GNx = new Float32Array(N), GNy = new Float32Array(N), GNz = new Float32Array(N), GA = new Float32Array(N);
const C = new Float32Array(N * 3), BL = new Float32Array(N * 3), BT = new Float32Array(N * 3);
const cam = { p: [0, 1, 5], F: [0, 0, -1], R: [1, 0, 0], U: [0, 1, 0], f: 400 };
function look(p, t, fov = 50, roll = 0) { const F = norm(sub(t, p)); let R = norm(cross(F, [0, 1, 0])), U = cross(R, F); if (roll) { const c = Math.cos(roll), s = Math.sin(roll), r = add(mul(R, c), U, s); U = add(mul(U, c), R, -s); R = r; } cam.p = p; cam.F = F; cam.R = R; cam.U = U; cam.f = H / 2 / Math.tan(fov * Math.PI / 360); }
const project = q => { const d = sub(q, cam.p), w = dot(d, cam.F); return [W / 2 + cam.f * dot(d, cam.R) / w, H / 2 - cam.f * dot(d, cam.U) / w, w]; };
// one triangle list into a depth picture. V: view { p, R, U, F, f, w, h, ortho }. sh: only depth, into sh
function raster(I, idx, V, sh) {
  const o = I.o, n = o.n, P = o.P, X = I.X, w2 = V.w / 2, h2 = V.h / 2, f = V.f, near = V.near || .06, ort = V.ortho, Zb = sh || Z, vw = V.w, vh = V.h, cut = o.cut; if (I.take !== undefined) o.take = I.take;
  const vx = new Float64Array(5), vy = vx.slice(), vz = vx.slice(), vu = vx.slice(), vv = vx.slice(), c = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const j = i * 9; for (let k = 0; k < 9; k += 3) { let x = P[j + k], y = P[j + k + 1], z = P[j + k + 2]; if (X) { const a = X[0] * x + X[1] * y + X[2] * z + X[3], b = X[4] * x + X[5] * y + X[6] * z + X[7]; z = X[8] * x + X[9] * y + X[10] * z + X[11]; x = a; y = b; } x -= V.p[0]; y -= V.p[1]; z -= V.p[2]; c[k] = V.R[0] * x + V.R[1] * y + V.R[2] * z; c[k + 1] = V.U[0] * x + V.U[1] * y + V.U[2] * z; c[k + 2] = V.F[0] * x + V.F[1] * y + V.F[2] * z; }
    const ina = c[2] > near, inb = c[5] > near, inc = c[8] > near; if (!ina && !inb && !inc) continue; let m = 0;
    const pu = [0, 1, 0], pv = [0, 0, 1]; if (ina && inb && inc) { for (let k = 0; k < 3; k++) { vx[k] = c[k * 3]; vy[k] = c[k * 3 + 1]; vz[k] = c[k * 3 + 2]; vu[k] = pu[k]; vv[k] = pv[k]; } m = 3; }
    else for (let k = 0; k < 3; k++) { const e = (k + 1) % 3, za = c[k * 3 + 2], zb = c[e * 3 + 2]; if (za > near) { vx[m] = c[k * 3]; vy[m] = c[k * 3 + 1]; vz[m] = za; vu[m] = pu[k]; vv[m++] = pv[k]; } if ((za > near) !== (zb > near)) { const s = (near - za) / (zb - za); vx[m] = lerp(c[k * 3], c[e * 3], s); vy[m] = lerp(c[k * 3 + 1], c[e * 3 + 1], s); vz[m] = near; vu[m] = lerp(pu[k], pu[e], s); vv[m++] = lerp(pv[k], pv[e], s); } }
    for (let k = 0; k < m; k++) { const q = ort ? 1 : 1 / vz[k]; vx[k] = w2 + f * vx[k] * q; vy[k] = h2 - f * vy[k] * q; vz[k] = ort ? 1 / vz[k] : q; if (!ort) { vu[k] *= q; vv[k] *= q; } }
    for (let k = 1; k + 1 < m; k++) {
      const x0 = vx[0], y0 = vy[0], x1 = vx[k], y1 = vy[k], x2 = vx[k + 1], y2 = vy[k + 1], mnx = Math.max(0, Math.ceil(Math.min(x0, x1, x2) - .5)), mxx = Math.min(vw - 1, Math.floor(Math.max(x0, x1, x2) - .5)), mny = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - .5)), mxy = Math.min(vh - 1, Math.floor(Math.max(y0, y1, y2) - .5)); if (mnx > mxx || mny > mxy) continue;
      const ar = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(ar) < 1e-7) continue; const ia = 1 / ar, du = (y2 - y0) * ia, eu = -(x2 - x0) * ia, dv = -(y1 - y0) * ia, ev = (x1 - x0) * ia;
      for (let y = mny; y <= mxy; y++) { let u = (mnx + .5 - x0) * du + (y + .5 - y0) * eu, v = (mnx + .5 - x0) * dv + (y + .5 - y0) * ev, r = y * vw + mnx; for (let x = mnx; x <= mxx; x++, r++, u += du, v += dv) {
        if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue; const z = vz[0] + u * (vz[k] - vz[0]) + v * (vz[k + 1] - vz[0]); if (z <= Zb[r]) continue;
        if (sh && !cut) { Zb[r] = z; continue; } let a = vu[0] + u * (vu[k] - vu[0]) + v * (vu[k + 1] - vu[0]), b = vv[0] + u * (vv[k] - vv[0]) + v * (vv[k + 1] - vv[0]); if (!ort) { a /= z; b /= z; }
        if (cut) { const q = cut(i, a, b); if (q === 1) continue; if (q === 2) { if (sh || I.noglass) continue; if (z > GZ[r]) { GZ[r] = z; const g = i * 9, NN = o.N, w = 1 - a - b; let n0 = NN[g] * w + NN[g + 3] * a + NN[g + 6] * b, n1 = NN[g + 1] * w + NN[g + 4] * a + NN[g + 7] * b, n2 = NN[g + 2] * w + NN[g + 5] * a + NN[g + 8] * b; if (X) { const e0 = n0, e1 = n1; n0 = X[0] * e0 + X[1] * e1 + X[2] * n2; n1 = X[4] * e0 + X[5] * e1 + X[6] * n2; n2 = X[8] * e0 + X[9] * e1 + X[10] * n2; } GNx[r] = n0; GNy[r] = n1; GNz[r] = n2; GA[r] = o.part ? o.tex[texel(o, i, a, b) * 4] / 255 : 0; } continue; } }
        Zb[r] = z; if (!sh) { VI[r] = idx; VT[r] = i; VU[r] = a; VV[r] = b; } } }
    } }
}
// ---------- shadows ----------
const SM = 768, MS = new Float32Array(SM * SM), HS = new Float32Array(SM * SM), view = (p, F, up, f, ortho) => { F = norm(F); const R = norm(cross(F, up)); return { p, F, R, U: cross(R, F), f, w: SM, h: SM, ortho, near: ortho ? .1 : .2 }; };
const shadowAt = (M, V, x, y, z, bias) => { const a = x - V.p[0], b = y - V.p[1], c = z - V.p[2], w = V.F[0] * a + V.F[1] * b + V.F[2] * c; if (w < V.near) return 1; const k = V.ortho ? V.f : V.f / w, i = SM / 2 + k * (V.R[0] * a + V.R[1] * b + V.R[2] * c) | 0, j = SM / 2 - k * (V.U[0] * a + V.U[1] * b + V.U[2] * c) | 0; if (i < 1 || j < 1 || i >= SM - 1 || j >= SM - 1) return 1; const d = 1 / (w - bias), q = j * SM + i; return (M[q] > d ? 0 : .25) + (M[q + 1] > d ? 0 : .25) + (M[q + SM] > d ? 0 : .25) + (M[q + SM + 1] > d ? 0 : .25); };
// ---------- sky and ground ----------
const LOOKS = {
  night: { up: [.0022, .0042, .0115], low: [.013, .023, .042], moonDir: norm([.62, .42, -.5]), moon: [.25, .345, .56], amb: [.011, .0165, .030], fog: [.0115, .0195, .034], dens: .011, stars: 1, size: .045, disc: [1.5, 1.45, 1.2], cloud: [.02, .029, .046] },
  dawn: { up: [.10, .13, .22], low: [1.0, .46, .20], moonDir: norm([-.86, .115, -.5]), moon: [1.5, .78, .38], amb: [.17, .15, .19], fog: [.66, .37, .24], dens: .012, stars: 0, size: .03, disc: [5, 3.2, 1.6], cloud: [.72, .30, .22] },
};
function sky(S, d, t, o) { const L = S.L, y = Math.max(0, d[1]), k = Math.pow(1 - y, 5), m = d[0] * L.moonDir[0] + d[1] * L.moonDir[1] + d[2] * L.moonDir[2], a = Math.atan2(d[2], d[0]); let r = lerp(L.up[0], L.low[0], k), g = lerp(L.up[1], L.low[1], k), b = lerp(L.up[2], L.low[2], k);
  const q = clamp((fbm(a * 5 + t * .012, y * 16 + 3) - .47) * 3.2) * clamp(1.1 - y * 1.6) * (.4 + .6 * Math.max(0, m)); r += (L.cloud[0] * (1 + 2 * Math.max(0, m) ** 8) - r) * q * .8; g += (L.cloud[1] * (1 + 2 * Math.max(0, m) ** 8) - g) * q * .8; b += (L.cloud[2] * (1 + 2 * Math.max(0, m) ** 8) - b) * q * .8;
  const h = Math.max(0, m), gl = h ** 60 * .16 + h ** 700 * .35; r += L.moon[0] * gl; g += L.moon[1] * gl; b += L.moon[2] * gl;
  if (L.stars) { const u = Math.floor(a * 130), v = Math.floor(d[1] * 130), s = hash(u, v + 500); if (s > .988 && y > .03) { const e = (s - .988) * 60 * (.6 + .4 * Math.sin(t * 3 + u)) * (1 - q) * clamp(y * 6); r += .5 * e; g += .56 * e; b += .66 * e; } }
  const e = Math.acos(clamp(m, -1, 1)); if (e < L.size) { const c = .78 + .3 * noise(d[0] * 90, d[1] * 90); r = L.disc[0] * c; g = L.disc[1] * c; b = L.disc[2] * c; } o[0] = r; o[1] = g; o[2] = b; }
// what the ground is made of: o = r, g, b, gloss, and how it tilts
function ground(x, z, d, S, o) {
  const a = Math.abs(z), far = clamp(1 - d / 55), ed = 3.55 + (noise(x * 1.3, 5) - .5) * .35 + (noise(x * 6, 9) - .5) * .12;
  if (a < ed) { const fa2 = clamp(1 - d / 14), g = (noise(x * 23, z * 23) * .55 + noise(x * 71, z * 71) * .45 * fa2 + .225 * (1 - fa2)) * far + .5 * (1 - far), p = fbm(x * .35, z * .9), cr = far * (Math.abs(fbm(x * .8 + 40, z * .8) - .5) < .011 || Math.abs(fbm(x * 1.7, z * 1.7 + 9) - .47) < .007 ? 1 : 0); let c = (.032 + .03 * g + .022 * p) * (1 - .6 * cr), wear = Math.abs(a - 1.75); c *= 1 + .25 * Math.exp(-((wear - .75) ** 2) * 9) * -1; o[0] = c * 1.02; o[1] = c; o[2] = c * .98; o[3] = .06 + .5 * clamp((.45 - p) * 7) * (S.wet ?? .5);
    const dash = ((x % 9) + 9) % 9 < 3.6, pa = noise(x * 9, z * 9 + 60) > .30; if (a < .085 && dash && pa) { o[0] = .46; o[1] = .31; o[2] = .05; } if (Math.abs(a - 3.28) < .06 && pa) { o[0] = .36; o[1] = .36; o[2] = .33; }
    const sk = S.skid && S.skid(x, z); if (sk) { o[0] *= 1 - .8 * sk; o[1] *= 1 - .8 * sk; o[2] *= 1 - .8 * sk; } }
  else { const g = (noise(x * 14, z * 14) * .6 + noise(x * 47, z * 47) * .4) * far + .5 * (1 - far), p = fbm(x * .22, z * .22), v = clamp((a - ed) * .8), b = clamp(v * (.5 + p)); o[0] = lerp(.13, .105, b) * (.55 + .8 * g); o[1] = lerp(.085, .095, b) * (.55 + .8 * g); o[2] = lerp(.05, .038, b) * (.55 + .8 * g); o[3] = 0; }
}
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
/* S: { L look, t, list [{o,X}], head { p, dir, k, k2 } lamps, lights [{p,c,r}], focus (where shadows are sharp), exposure, fade, wet, dust(x,y,z) } */
function render(out, S) {
  const L = S.L, t = S.t, list = S.list, hd = S.head && S.head.k > 0 ? S.head : null; Z.fill(0); GZ.fill(0); VI.fill(-1);
  const V = { p: cam.p, R: cam.R, U: cam.U, F: cam.F, f: cam.f, w: W, h: H }; list.forEach((I, i) => I.hide || raster(I, i, V));
  const fo = S.focus || [0, 0, 0], mv = view(add(fo, L.moonDir, 60), mul(L.moonDir, -1), [0, 1, 0], SM / (S.span || 26), true); MS.fill(0); list.forEach(I => I.flat || raster(I, 0, mv, MS));
  let hv = null; if (hd) { hv = view(hd.p, hd.dir, [0, 1, 0], SM / 2 / Math.tan(.95)); HS.fill(0); list.forEach(I => I.car || raster(I, 0, hv, HS)); }
  const o = [0, 0, 0, 0, 0], sk = [0, 0, 0], md = L.moonDir, lights = S.lights || [], hx = hd ? norm(hd.dir) : null, side = hd ? norm(cross(hx, [0, 1, 0])) : null, lampUp = hd ? cross(side, hx) : null;
  // how much headlight a point gets: two lamps, cut off at the top, patchy like old glass
  const beam = (x, y, z) => { let k = 0; for (let q = -1; q < 2; q += 2) { const f = q < 0 ? hd.k : hd.k2 ?? hd.k; if (f <= 0) continue; const a = x - hd.p[0] - side[0] * q * .62, b = y - hd.p[1] - side[1] * q * .62, c = z - hd.p[2] - side[2] * q * .62, w = a * hx[0] + b * hx[1] + c * hx[2]; if (w < .05) continue; const u = (a * side[0] + b * side[1] + c * side[2]) / w, v = (a * lampUp[0] + b * lampUp[1] + c * lampUp[2]) / w, e = Math.exp(-u * u * 7) * Math.exp(-(v + .045) * (v + .045) * (v > -.045 ? 42 : 20)) * 1.5 + .16 * Math.exp(-u * u * 1.6 - v * v * 4); k += f * e / (1 + w * w * .0065) * clamp(w * 4); } return k; };
  const HC = [4.2, 3.4, 2.2];
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const a = (x + .5 - W / 2) / cam.f, b = (H / 2 - y - .5) / cam.f; let dx = cam.F[0] + cam.R[0] * a + cam.U[0] * b, dy = cam.F[1] + cam.R[1] * a + cam.U[1] * b, dz = cam.F[2] + cam.R[2] * a + cam.U[2] * b; const dl = Math.hypot(dx, dy, dz); let w = Z[i] ? 1 / Z[i] : 1e9, px, py, pz, r, g, bl, n0, n1, n2, gl = 0, em = 0, mine = null, gr = 0;
    const gw = dy < -1e-4 ? -cam.p[1] / dy : 1e9; if (gw > 0 && gw < w && gw < 700) { w = gw; gr = 1; }
    if (w > 600 || (!gr && !Z[i])) { sky(S, [dx / dl, dy / dl, dz / dl], t, sk); C[i * 3] = sk[0]; C[i * 3 + 1] = sk[1]; C[i * 3 + 2] = sk[2]; w = 600; }
    else {
      px = cam.p[0] + dx * w; py = cam.p[1] + dy * w; pz = cam.p[2] + dz * w; let inside = 0, soft = 0;
      if (gr) { py = 0; ground(px, pz, w, S, o); r = o[0]; g = o[1]; bl = o[2]; gl = o[3]; n0 = (noise(px * 9, pz * 9) - .5) * .22 * clamp(1 - w / 25); n2 = (noise(px * 9 + 50, pz * 9) - .5) * .22 * clamp(1 - w / 25); n1 = 1; }
      else { const I = list[VI[i]], q = I.o, k = VT[i], u = VU[i], v = VV[i], e = 1 - u - v, j = k * 9, NN = q.N, X = I.X; inside = I.inside; n0 = NN[j] * e + NN[j + 3] * u + NN[j + 6] * v; n1 = NN[j + 1] * e + NN[j + 4] * u + NN[j + 7] * v; n2 = NN[j + 2] * e + NN[j + 5] * u + NN[j + 8] * v; if (X) { const e0 = n0, e1 = n1; n0 = X[0] * e0 + X[1] * e1 + X[2] * n2; n1 = X[4] * e0 + X[5] * e1 + X[6] * n2; n2 = X[8] * e0 + X[9] * e1 + X[10] * n2; }
        if (q.tex) { const a4 = texel(q, k, u, v) * 4, T = q.tex; r = LIN[T[a4]]; g = LIN[T[a4 + 1]]; bl = LIN[T[a4 + 2]]; gl = (T[a4 + 3] - 1) * .0125 * .6; if (q.kind === "body" && n0 * dx + n1 * dy + n2 * dz > 0 && q.names[q.part[k]] !== "chrome") { r = g = bl = .022; gl = 0; inside = 1; } em = q.glow ? (S.dash || 0) * .9 : 0; if (S.lampGlow && !inside) { const s = S.lampGlow(r, g, bl, px, py, pz, q.names[q.part[k]]); if (s) { em = s; } } }
        else { const Q = q.Q, z6 = k * 6; o[0] = o[1] = o[2] = o[3] = o[4] = 0; q.mat(q.M[k], Q[z6] * e + Q[z6 + 2] * u + Q[z6 + 4] * v, Q[z6 + 1] * e + Q[z6 + 3] * u + Q[z6 + 5] * v, o, w); r = o[0]; g = o[1]; bl = o[2]; gl = o[3]; em = o[4]; if (q.dim && n0 * dx + n1 * dy + n2 * dz > 0) { r *= q.dim; g *= q.dim; bl *= q.dim; gl = 0; } soft = o[5] || 0; o[5] = 0; } }
      let l = 1 / (Math.hypot(n0, n1, n2) + 1e-9); if (n0 * dx + n1 * dy + n2 * dz > 0) l = -l; n0 *= l; n1 *= l; n2 *= l; if (soft) { n1 = lerp(n1, 1, .6); }
      const sh = shadowAt(MS, mv, px + n0 * .03, py + n1 * .03, pz + n2 * .03, .05), lm = Math.max(0, n0 * md[0] + n1 * md[1] + n2 * md[2]) * sh, up = .55 + .45 * n1, am = inside ? .55 : 1; let R = L.amb[0] * up * am + L.moon[0] * lm, G = L.amb[1] * up * am + L.moon[1] * lm, B = L.amb[2] * up * am + L.moon[2] * lm, s0 = 0, s1 = 0, s2 = 0; const vx = -dx / dl, vy = -dy / dl, vz = -dz / dl;
      const spec = (a, b, c, k, p) => { const h0 = a + vx, h1 = b + vy, h2 = c + vz, hl = 1 / Math.hypot(h0, h1, h2); return Math.pow(Math.max(0, (n0 * h0 + n1 * h1 + n2 * h2) * hl), p) * k; };
      if (gl > .02 && lm > 0) { const s = spec(md[0], md[1], md[2], gl * 1.6 * sh, 40); s0 += L.moon[0] * s; s1 += L.moon[1] * s; s2 += L.moon[2] * s; }
      if (hd && !inside) { let k = beam(px, py, pz); if (k > .002) { const a = hd.p[0] - px, b = hd.p[1] - py, c = hd.p[2] - pz, q = 1 / Math.hypot(a, b, c); k *= shadowAt(HS, hv, px + n0 * .03, py + n1 * .03, pz + n2 * .03, .12); const d = gr ? .32 + (n0 * a + n2 * c) * q * .6 : Math.max(0, (n0 * a + n1 * b + n2 * c) * q * .9 + .1); R += HC[0] * k * d; G += HC[1] * k * d; B += HC[2] * k * d; if (gl > .02) { const s = spec(a * q, b * q, c * q, gl * k * 1.2, 26); s0 += HC[0] * s; s1 += HC[1] * s; s2 += HC[2] * s; } } }
      for (const q of lights) { const a = q.p[0] - px, b = q.p[1] - py, c = q.p[2] - pz, d2 = a * a + b * b + c * c, d = Math.sqrt(d2) + 1e-6; if (d > q.r * 7) continue; let k = 1 / (1 + d2 / (q.r * q.r)) * clamp(7 - d / q.r); if (q.in !== undefined && !!q.in !== !!inside && q.in !== 2) continue; if (q.dir) { k *= clamp(-(a * q.dir[0] + b * q.dir[1] + c * q.dir[2]) / d * 3 + .3); } const e = Math.max(0, (n0 * a + n1 * b + n2 * c) / d * .85 + .15) * k; R += q.c[0] * e; G += q.c[1] * e; B += q.c[2] * e; if (gl > .02) { const s = spec(a / d, b / d, c / d, gl * k, 24); s0 += q.c[0] * s; s1 += q.c[1] * s; s2 += q.c[2] * s; } }
      // what shines mirrors the sky
      if (gl > .05 && !inside) { const q = 2 * (n0 * vx + n1 * vy + n2 * vz), a = n0 * q - vx, b = n1 * q - vy, c = n2 * q - vz, f = gl * (.05 + .6 * Math.pow(1 - clamp(q / 2), 4)); if (b > 0) { const k = Math.pow(1 - b, 5), m = Math.max(0, a * md[0] + b * md[1] + c * md[2]) ** 50 * sh; s0 += (lerp(L.up[0], L.low[0], k) * 1.3 + L.moon[0] * m) * f; s1 += (lerp(L.up[1], L.low[1], k) * 1.3 + L.moon[1] * m) * f; s2 += (lerp(L.up[2], L.low[2], k) * 1.3 + L.moon[2] * m) * f; } }
      C[i * 3] = r * R + s0 + r * em; C[i * 3 + 1] = g * G + s1 + g * em; C[i * 3 + 2] = bl * B + s2 + bl * em; }
    // air: thicker near the ground
    const dist = w * dl, hm = Math.max(.05, cam.p[1] + dy * w * .5), fg = 1 - Math.exp(-dist * L.dens * (S.fog || 1) * (w < 590 ? .35 + .9 * Math.exp(-hm * .35) : .25 + .55 * Math.exp(-Math.max(0, dy / dl) * 14))); C[i * 3] += (L.fog[0] - C[i * 3]) * fg; C[i * 3 + 1] += (L.fog[1] - C[i * 3 + 1]) * fg; C[i * 3 + 2] += (L.fog[2] - C[i * 3 + 2]) * fg;
    if (GZ[i] > (Z[i] || 0) && GZ[i] * w > 1) { const l = 1 / (Math.hypot(GNx[i], GNy[i], GNz[i]) + 1e-9); let a = GNx[i] * l, b = GNy[i] * l, c = GNz[i] * l, q = -(a * dx + b * dy + c * dz) / dl; if (q < 0) { a = -a; b = -b; c = -c; q = -q; } const f = (.05 + .75 * Math.pow(1 - q, 4)) * (S.glass ?? 1), r1 = 2 * q * b + dy / dl, k = Math.pow(1 - Math.max(0, r1), 5), dirt = (S.grime ?? .05); for (let e = 0; e < 3; e++) C[i * 3 + e] = C[i * 3 + e] * (1 - f) * .86 + (r1 > 0 ? lerp(L.up[e], L.low[e], k) : L.amb[e] * .4) * f + dirt * L.fog[e]; }
  }
  // light in the air: where the beams pass, cut by whatever stands in them
  if (hd) { const hw = W >> 1, hh = H >> 1, vol = BT; for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) { const i = (y * 2) * W + x * 2, a = (x * 2 + 1 - W / 2) / cam.f, b = (H / 2 - y * 2 - 1) / cam.f, dx = cam.F[0] + cam.R[0] * a + cam.U[0] * b, dy = cam.F[1] + cam.R[1] * a + cam.U[1] * b, dz = cam.F[2] + cam.R[2] * a + cam.U[2] * b; let w = Z[i] ? 1 / Z[i] : 60; if (dy < 0) w = Math.min(w, -cam.p[1] / dy); w = Math.min(w, 45); const ST = 20, st = w / ST; let s = 0, q = (BAY[(y & 3) * 4 + (x & 3)] + .5) * st; for (let k = 0; k < ST; k++, q += st) { const X = cam.p[0] + dx * q, Y = cam.p[1] + dy * q, z = cam.p[2] + dz * q, e = beam(X, Y, z); if (e > .004) s += e * shadowAt(HS, hv, X, Y, z, .05) * (S.dust ? S.dust(X, Y, z) : 1) * st; } vol[y * hw + x] = s; }
    for (const [n, m, st, go] of [[hh, hw, 1, hw], [hw, hh, hw, 1]]) for (let j = 0; j < n; j++) { const q = []; for (let k = 0; k < m; k++) q.push(vol[j * go + k * st]); for (let k = 0; k < m; k++) { let a = 0; for (let e = -1; e < 3; e++) a += q[clamp(k + e, 0, m - 1)]; vol[j * go + k * st] = a / 4; } } // four by four, so the steps don't show
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const fx = clamp(x / 2 - .25, 0, hw - 1.01), fy = clamp(y / 2 - .25, 0, hh - 1.01), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, s = (vol[j * hw + i] * (1 - u) + vol[j * hw + i + 1] * u) * (1 - v) + (vol[(j + 1) * hw + i] * (1 - u) + vol[(j + 1) * hw + i + 1] * u) * v, k = s * .0024 * (S.haze ?? 1), q = (y * W + x) * 3; C[q] += HC[0] * k; C[q + 1] += HC[1] * k; C[q + 2] += HC[2] * k; } }
  // things that are only light or dust: [{ p, r (m), c, a (covers), soft }]
  for (const q of S.puffs || []) { const s = project(q.p); if (s[2] < .3) continue; const R = Math.max(.6, q.r * cam.f / s[2]), x0 = Math.max(0, s[0] - R | 0), x1 = Math.min(W - 1, s[0] + R | 0), y0 = Math.max(0, s[1] - R | 0), y1 = Math.min(H - 1, s[1] + R | 0), iz = 1 / s[2]; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x; if (Z[i] > iz) continue; const d = Math.hypot(x + .5 - s[0], y + .5 - s[1]) / R; if (d > 1) continue; let k = (q.add ? (1 - d) ** 2.4 : 1 - d * d) * q.a; if (q.n) k *= clamp(noise(x * .06 + q.n, y * .06 + q.n * 3) * 1.8 - .3); for (let e = 0; e < 3; e++) C[i * 3 + e] = q.add ? C[i * 3 + e] + q.c[e] * k : lerp(C[i * 3 + e], q.c[e], clamp(k)); } }
  // bright spots bleed a little
  BL.fill(0); for (let i = 0; i < N * 3; i++) BL[i] = Math.max(0, C[i] - .75) * .5; for (let pass = 0; pass < 2; pass++) { const R = 7; for (let c = 0; c < 3; c++) { for (let y = 0; y < H; y++) { let s = 0; for (let x = -R; x < W; x++) { if (x + R < W) s += BL[(y * W + x + R) * 3 + c]; if (x - R - 1 >= 0) s -= BL[(y * W + x - R - 1) * 3 + c]; if (x >= 0) BT[(y * W + x) * 3 + c] = s / (2 * R + 1); } } for (let x = 0; x < W; x++) { let s = 0; for (let y = -R; y < H; y++) { if (y + R < H) s += BT[((y + R) * W + x) * 3 + c]; if (y - R - 1 >= 0) s -= BT[((y - R - 1) * W + x) * 3 + c]; if (y >= 0) BL[(y * W + x) * 3 + c] = s / (2 * R + 1); } } } }
  const ex = (S.exposure || 1) * 3.1, fade = S.fade ?? 1, vg = S.vig ?? .55, tint = S.tint || [1, 1, 1], Q = 30;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 3) { const u = (x - W / 2) / (W / 2), v = (y - H / 2) / (H / 2), f = ex * fade * (1 - vg * Math.pow((u * u + v * v) / 2, 1.2)), b = BAY[(y & 3) * 4 + (x & 3)]; for (let c = 0; c < 3; c++) { let s = (C[i + c] + BL[i + c]) * f * tint[c]; s = s * (1 + s * .12) / (1 + s); s = Math.pow(s, 1 / 2.05); s = s < .07 ? s * .35 : (s - .0455) / .9545; out[i + c] = clamp(Math.round(s * Q + b * .85) / Q) * 255; } }
}
// letters over the picture
const FNT = { A: "7E1111117E", E: "7F49494941", I: "00417F4100", L: "7F40404040", N: "7F0408107F", O: "3E4141413E", S: "2649494932", B: "7F49494936", T: "03017F0103", W: "3F4038403F", a: "2054547840", b: "7F28444438", c: "3844444428", d: "384444287F", e: "3854545418", f: "00087E0902", g: "18A4A49C78", h: "7F08040478", i: "00447D4000", k: "7F10284400", l: "00417F4000", m: "7C04780478", n: "7C08040478", o: "3844444438", p: "FC18242418", q: "18242418FC", r: "7C08040408", s: "4854545424", t: "04043F4424", u: "3C4040207C", v: "1C2040201C", w: "3C4030403C", y: "4C9090907C", ",": "0080703000", ".": "0000606000", " ": "0000000000" };
function text(out, s, cx, y, z, k, c = [236, 226, 198]) { let x = Math.round(cx - s.length * 6 * z / 2); for (const ch0 of s) { const ch = ch0 === "Ó" ? "O" : ch0, f = FNT[ch]; if (!f) throw new Error("no letter " + ch); const dot = (X, Y, q, w) => { if (X < 0 || Y < 0 || X >= W || Y >= H) return; const i = (Y * W + X) * 3; for (let e = 0; e < 3; e++) out[i + e] = lerp(out[i + e], q[e], w); };
  for (const [ox, q, w] of [[1, [0, 0, 0], k * .7], [0, c, k]]) { for (let i = 0; i < 5; i++) { const col = parseInt(f.substr(i * 2, 2), 16); for (let j = 0; j < 8; j++) if (col >> j & 1) for (let a = 0; a < z; a++) for (let b = 0; b < z; b++) dot(x + i * z + a + ox, y + j * z + b + ox, q, w); } if (ch0 === "Ó") for (let a = 0; a < z * 2; a++) for (let b = 0; b < z; b++) dot(x + 2 * z + a + ox, y - 2 * z + b - (a >= z ? z >> 1 : 0) + ox, q, w); } x += 6 * z; } }
const what = (x, y, list) => { const i = y * W + x, I = list[VI[i]]; return Z[i] && I ? [I.o.kind, I.o.names && I.o.names[I.o.part[VT[i]]], (1 / Z[i]).toFixed(2)] : "ground"; };
module.exports = { what, W, H, clamp, lerp, seg, ease, es, add, sub, mul, dot, cross, len, norm, mix3, hash, noise, fbm, ID, mm, move, scale, turn, at, way, Mesh, loadCar, putCar, look, cam, project, LOOKS, render, text };
