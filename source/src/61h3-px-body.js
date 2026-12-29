/* ================================================================
   THE LOOSE BODY, DRAWN. The round person of 61h2 is taken apart once into
   dots that each hang on a bone or two; then every frame the bones of a
   BODY (39a1) carry them, the light falls on them again and what lies in
   front covers the rest. So a tumbling rider is right from every side.
     BODYPX.ready(style, ms)   works on it for some milliseconds, true when it is there
     BODYPX.draw(c, style, o, v)   o: a BODY. v: { x, y: where metre 0, 0, 0 is on the canvas, k: dots a metre, tz: how far
                               a metre towards you moves down, D: canvas dots to a unit, side: -1 or 1 only what is on the far or near side of z0 }
   ================================================================ */
const BODYPX = (() => {
  const B = BODY, KEEP = new Map(), JOB = new Map(), U = .0178, NB = 15;
  /* ---- the bones: 0 pelvis, 1 ribs, 2 head, then left (far) and right: upper arm, forearm, hand, thigh, shin, foot ---- */
  const { cross, dot, unit } = B, at = (o, i) => [o.x[i], o.y[i], o.z[i]], dir = (o, a, b) => unit([o.x[a] - o.x[b], o.y[a] - o.y[b], o.z[a] - o.z[b]]);
  const CH = [[B.SL, B.EL, B.WL, B.GL, B.PL, B.KL, B.AL, B.TL], [B.SR, B.ER, B.WR, B.GR, B.PR, B.KR, B.AR, B.TR]];
  /* a frame round direction d, its third direction as near to a as can be. Columns f, d, r */
  const round = (m, d, a, b) => { let r = [0, 1, 2].map(i => a[i] - d[i] * dot(a, d)); if (dot(r, r) < .02) r = [0, 1, 2].map(i => b[i] - d[i] * dot(b, d)); r = unit(r); return { m, f:cross(d, r), u:d, r }; };
  function bones(o){ const p = B.pelvis(o), c = B.ribs(o), h = B.skull(o), out = [p, c, h];
    CH.forEach(([sh, el, wr, tip, hp, kn, an, toe]) => {
      const u = dir(o, el, sh), w = dir(o, wr, el), g = dir(o, tip, wr), e = cross(u, w), ra = [0, 1, 2].map(i => c.r[i] * .12 + e[i]), U1 = round(at(o, sh), u, ra, c.f), F = round(at(o, el), w, U1.r, c.f), G = round(at(o, wr), g, F.r, F.f);
      const t = dir(o, kn, hp), s = dir(o, an, kn), z = dir(o, toe, an), k = cross(s, t), rl = [0, 1, 2].map(i => p.r[i] * .18 + k[i]), T = round(at(o, hp), t, rl, p.f), H = round(at(o, kn), s, T.r, p.f), Z = round(at(o, an), z, H.r, H.f); out.push(U1, F, G, T, H, Z); });
    return out; }
  /* ---- once: the person standing with the arms out, every dot put on its bones ---- */
  const HY = 1.2, bind = B.make(); {
    const s = B.pose([0, 0, 0, 0, 0, 0, 0, 0, 0, 0], { at:[0, HY, 0], lo:0, ao:0 }); B.put(bind, s); const set = (i, p) => { bind.x[i] = p[0]; bind.y[i] = p[1]; bind.z[i] = p[2]; };
    for (const [q, c] of [[-1, CH[0]], [1, CH[1]]]){ const sh = [0, HY + .445, q * .168], el = [0, sh[1] - .209, q * .339], a = unit([0, -.279, q * .061]); set(c[1], el); set(c[2], [0, el[1] + a[1] * B.FORE, el[2] + a[2] * B.FORE]); set(c[3], [0, el[1] + a[1] * (B.FORE + B.HAND), el[2] + a[2] * (B.FORE + B.HAND)]); const kn = [0, HY - .4153, q * .12]; set(c[5], kn); set(c[6], [0, kn[1] - B.SHIN, q * .125]); set(c[7], [.165, kn[1] - B.SHIN - .045, q * .125]); } }
  function* build(style, k){
    const u = p => [p[0] / U, p[1] / U], b = bind, arm = (s, e) => [["upper", s, 0], ["fist", e, 0]], sh = [0, HY + .445], el = [0, sh[1] - .209], wr = [0, el[1] - .279], kn = [0, HY - .4153], ft = [0, kn[1] - B.SHIN - .02], leg = [["boot", u(ft), 0], ["thigh", u([0, HY]), 0], ["shin", u(kn), 0]];
    const M = { neck:[-.002, HY + .528], list:[[-1, 0, arm(u(sh), u(el))], [-1, 0, leg], [0, 0, []], [1, 0, leg], [0, 0, []], [0, 0, []], [1, 0, arm(u(sh), u(el))]] }, J = { hip:[0, HY], tip:0, hand:[wr[0] + .012, wr[1] - .010], arms:.400, feet:.125, knees:.12, toe:0, fine:(BIKES.of(BODIES[S.bodyIdx].style) || {}).fine };
    const O = yield* RIDER.dots(style, M, J, k, true); if (J.fine){ const h = u([0, HY]); yield* BIKES.clad(O, style, { list:M.list.map((l, i) => i === 2 ? [0, 0, [["hip", [h[0] + .4, h[1] - 1], 0]]] : i === 4 ? [0, 0, [["head", u(M.neck), 0]]] : i === 5 ? [0, 0, [["torso", [h[0], h[1] + .4], 0]]] : l) }); }
    const n = O.p.length / 3, F = bones(bind), d = { n, a:new Uint8Array(n), b:new Uint8Array(n), w:new Float32Array(n), p:new Float32Array(n * 3), q:new Float32Array(n * 3), nr:new Float32Array(n * 3), c:new Float32Array(n * 3), g:new Float32Array(n), side:new Int8Array(n), k };
    const local = (f, p) => { const x = p[0] - f.m[0], y = p[1] - f.m[1], z = p[2] - f.m[2]; return [x * f.f[0] + y * f.f[1] + z * f.f[2], x * f.u[0] + y * f.u[1] + z * f.u[2], x * f.r[0] + y * f.r[1] + z * f.r[2]]; }, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
    for (let i = 0; i < n; i++){ if (i % 6000 === 5999) yield; const p = [O.p[i*3], O.p[i*3+1], O.p[i*3+2]], s = O.g[i*2], y = p[1] - HY; let A = 0, C = 0, w = 0, ax = null;
      if (s === 0){ A = 0; C = 1; w = sm(.08, .34, y); ax = [0, p[1], 0]; } else if (s === 1){ A = 1; C = 2; w = sm(.50, .57, y); ax = y > .56 ? [.045, HY + .70, 0] : [0, p[1], 0]; }
      else { const L = (s & 1) * 6 + 3, armed = s < 4, c = CH[s & 1], J1 = armed ? c[1] : c[5], J2 = armed ? c[2] : c[6], b0 = L + (armed ? 0 : 3), t = j => { const f = F[j]; return local(f, p)[1]; }, a1 = t(b0 + 1), a2 = t(b0 + 2);
        /* how far along: before the middle joint, after it, or past the wrist or ankle */
        if (armed ? a2 > -.03 : p[1] < bind.y[J2] + .055){ A = b0 + 1; C = b0 + 2; w = armed ? sm(-.02, .02, a2) : sm(.055, .015, p[1] - bind.y[J2]); } else { A = b0; C = b0 + 1; w = sm(-.055, .055, a1); }
        const f = F[w > .5 ? C : A], q = local(f, p); ax = [0, 1, 2].map(j => f.m[j] + f.u[j] * q[1]); d.side[i] = s & 1 ? 1 : -1; if (armed) d.side[i] *= 2; }
      if (w < .004){ C = A; w = 0; } else if (w > .996){ A = C; w = 0; } const la = local(F[A], p), lb = local(F[C], p); let nx = O.n[i*3], ny = O.n[i*3+1], nz = O.n[i*3+2]; if (nx * (p[0] - ax[0]) + ny * (p[1] - ax[1]) + nz * (p[2] - ax[2]) < 0){ nx = -nx; ny = -ny; nz = -nz; }
      const f = F[w > .5 ? C : A]; d.a[i] = A; d.b[i] = C; d.w[i] = w; d.p.set(la, i * 3); d.q.set(lb, i * 3); d.nr[i*3] = nx * f.f[0] + ny * f.f[1] + nz * f.f[2]; d.nr[i*3+1] = nx * f.u[0] + ny * f.u[1] + nz * f.u[2]; d.nr[i*3+2] = nx * f.r[0] + ny * f.r[1] + nz * f.r[2]; d.c[i*3] = O.c[i*3]; d.c[i*3+1] = O.c[i*3+1]; d.c[i*3+2] = O.c[i*3+2]; d.g[i] = O.g[i*2+1]; }
    return d; }
  /* the person as they are dressed now; a change of clothes makes a new one */
  const dressed = style => (BIKES.of(style) || {}).dress || style, key = (style, k) => window.DRIVER && window.FOLK && FOLK.skins ? [dressed(style), (BIKES.of(style) || {}).fine || 0, k, DRIVER.rev, JSON.stringify(DRIVER.me).length].join("|") : "";
  function step(id, ms){ const q = JOB.get(id), end = performance.now() + ms; let r; do r = q.next(); while (!r.done && performance.now() < end); if (!r.done) return null; JOB.delete(id); KEEP.set(id, r.value); while (KEEP.size > 3) KEEP.delete(KEEP.keys().next().value); return r.value; }
  let fineK = 110; const size = k => k > 100 ? fineK : 100;
  function get(style, k, ms){ const id = key(style, k); if (!id) return null; let d = KEEP.get(id); if (d) return d; if (!JOB.has(id)){ JOB.clear(); JOB.set(id, build(dressed(style), k)); } return step(id, ms); }
  const ready = (style, ms) => !!get(style, fineK, ms);

  /* ---- every frame ---- */
  let cv, ctx, im, W = 0, H = 0, ZB, inkCv, ink; const MX = new Float32Array(NB * 12), NX = new Float32Array(NB * 9);
  function draw(c, style, o, v){
    const d = get(style, fineK, v.now ? 4000 : 6) || (KEEP.size ? [...KEEP.values()].pop() : get(style, fineK, 4000)); if (!d) return false;
    const F = bones(o), Kd = v.k * (v.D || 1), kr = Math.min(d.k / 1.12, Kd * 1.6), tz = v.tz || 0; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < B.COUNT; i++){ const x = o.x[i], y = -o.y[i] + o.z[i] * tz; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } x0 -= .26; x1 += .26; y0 -= .26; y1 += .22;
    const w = Math.ceil((x1 - x0) * kr), h = Math.ceil((y1 - y0) * kr); if (!cv || w > W || h > H){ W = Math.max(W, w + 40); H = Math.max(H, h + 40); cv = pxCanvas(W, H); ctx = cv.getContext("2d", { willReadFrequently:true }); im = ctx.createImageData(W, H); ZB = new Float32Array(W * H); inkCv = pxCanvas(W, H); ink = inkCv.getContext("2d"); }
    const P = im.data; for (let y = 0; y < h; y++){ ZB.fill(-1e9, y * W, y * W + w); P.fill(0, y * W * 4, (y * W + w) * 4); }
    F.forEach((f, j) => { const m = j * 12, n = j * 9, cols = [f.f, f.u, f.r]; for (let q = 0; q < 3; q++){ const a = cols[q]; MX[m + q] = a[0] * kr; MX[m + 4 + q] = (-a[1] + a[2] * tz) * kr; MX[m + 8 + q] = a[2] + a[1] * tz; NX[n + q] = a[0]; NX[n + 3 + q] = a[1]; NX[n + 6 + q] = a[2]; } MX[m + 3] = (f.m[0] - x0) * kr; MX[m + 7] = (-f.m[1] + f.m[2] * tz - y0) * kr; MX[m + 11] = f.m[2] + f.m[1] * tz; });
    const { a:A, b:C, w:Q, p, q, nr, c:col, g:gl, side:sd, n } = d, lx = v.light === undefined ? .22 : v.light, only = v.side || 0;
    for (let i = 0; i < n; i++){ if (only && (only < 0 ? sd[i] >= 0 : sd[i] < 0)) continue; const t = Q[i], j = i * 3, ja = A[i], jb = C[i], N = (t > .5 ? jb : ja) * 9, n0 = nr[j], n1 = nr[j+1], n2 = nr[j+2], nz = NX[N+6] * n0 + NX[N+7] * n1 + NX[N+8] * n2, ny = NX[N+3] * n0 + NX[N+4] * n1 + NX[N+5] * n2; if (nz + ny * tz < -.12) continue;
      let m = ja * 12, X = p[j], Y = p[j+1], Z = p[j+2], sx = MX[m] * X + MX[m+1] * Y + MX[m+2] * Z + MX[m+3], sy = MX[m+4] * X + MX[m+5] * Y + MX[m+6] * Z + MX[m+7], sz = MX[m+8] * X + MX[m+9] * Y + MX[m+10] * Z + MX[m+11];
      if (t){ m = jb * 12; X = q[j]; Y = q[j+1]; Z = q[j+2]; sx += (MX[m] * X + MX[m+1] * Y + MX[m+2] * Z + MX[m+3] - sx) * t; sy += (MX[m+4] * X + MX[m+5] * Y + MX[m+6] * Z + MX[m+7] - sy) * t; sz += (MX[m+8] * X + MX[m+9] * Y + MX[m+10] * Z + MX[m+11] - sz) * t; }
      const ix = sx | 0, iy = sy | 0; if (ix < 0 || iy < 0 || ix >= w - 1 || iy >= h - 1) continue; const e = iy * W + ix, far = ZB[e] >= sz && ZB[e+1] >= sz - .012 && ZB[e+W] >= sz - .012; if (far) continue;
      const nx = NX[N] * n0 + NX[N+1] * n1 + NX[N+2] * n2, up = ny * .80 + nx * lx + Math.abs(nz) * .34, s = up < .1 ? .10 + (up - .1) * .12 : up > 1.06 ? 1.06 : up, G = gl[i], hi = G && up > .6 ? Math.pow(up > 1 ? 1 : up, 14) * G : 0, f = .40 + .70 * (.36 + s * .66), r = col[j] * f + (255 - col[j]) * hi, g = col[j+1] * f + (252 - col[j+1]) * hi, b = col[j+2] * f * 1.03 + (246 - col[j+2]) * hi;
      if (ZB[e] < sz){ ZB[e] = sz; const k = e * 4; P[k] = r; P[k+1] = g; P[k+2] = b; P[k+3] = 255; } for (let z = 1, k2 = e + 1; z < 3; z++, k2 = e + W) if (ZB[k2] < sz - .012){ ZB[k2] = sz - .012; const k = k2 * 4; P[k] = r; P[k+1] = g; P[k+2] = b; P[k+3] = 255; } }
    /* a dark line where one part of the body lies in front of another */
    for (let y = 1; y < h - 1; y++) for (let x = 1, e = y * W + 1; x < w - 1; x++, e++){ const z = ZB[e]; if (z < -1e8) continue; const m = Math.max(ZB[e-1], ZB[e+1], ZB[e-W], ZB[e+W]) - z; if (m > .055){ const k = e * 4, f = m > .10 ? .42 : .62; P[k] *= f; P[k+1] *= f; P[k+2] *= f; } }
    ctx.clearRect(0, 0, W, H); ctx.putImageData(im, 0, 0, 0, 0, w, h); ink.globalCompositeOperation = "copy"; ink.drawImage(cv, 0, 0); ink.globalCompositeOperation = "source-in"; ink.fillStyle = "#0b0d11"; ink.fillRect(0, 0, W, H);
    const s = 1 / kr * v.k, X = v.x + x0 * v.k, Y = v.y + y0 * v.k, l = v.line === undefined ? .8 / (v.D || 1) : v.line; c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; for (const [a, b] of [[-l, 0], [l, 0], [0, -l], [0, l], [-l * .7, -l * .7], [l * .7, -l * .7], [-l * .7, l * .7], [l * .7, l * .7]]) c.drawImage(inkCv, 0, 0, w, h, X + a, Y + b, w * s, h * s); c.drawImage(cv, 0, 0, w, h, X, Y, w * s, h * s); c.restore(); return true; }
  return { ready, draw, bones, kept:() => KEEP.size, get dots(){ const d = [...KEEP.values()].pop(); return d ? d.n : 0; } };
})();
