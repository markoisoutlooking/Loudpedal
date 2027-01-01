/* ---- solid cars --------------------------------------------------------
   Every car is a small 3D shape turned to a three-quarter view and painted
   once into a pixel sprite; wheels are drawn live on top so they can spin.
   Units: x 0..1000 tail to nose, y up from the road, z across (the side
   nearest the player is positive). Shapes live in 61e, garage parts in 61f. */
const p3R = (s, x) => x < 500 && s.rr || s.r;   /* wheel radius: rr = back wheels */
const P3 = (() => {
const clampN = (v, a, b) => v < a ? a : v > b ? b : v;
/* read for every dot of every car, so nothing in here may make an array or call Math.hypot, which is slow */
const hyp = (a, b) => Math.sqrt(a*a + b*b), hyp3 = (a, b, c) => Math.sqrt(a*a + b*b + c*c);
/* smooth curve through [x, y] points that never overshoots */
const lerpT = (T, x) => { const n = T.length; if (x <= T[0][0]) return T[0][1]; if (x >= T[n-1][0]) return T[n-1][1]; let i = 1; while (x > T[i][0]) i++;
  const a = T[i-1], b = T[i], h = b[0]-a[0], t = (x-a[0]) / h, d = (b[1]-a[1]) / h, m = (p, q, r) => { if (!p || !r) return d; const u = (q[1]-p[1]) / (q[0]-p[0]), v = (r[1]-q[1]) / (r[0]-q[0]); return u*v <= 0 ? 0 : 3*u*v / (u + v + Math.max(Math.abs(u), Math.abs(v)) * Math.sign(u)); };
  const m0 = m(T[i-2], a, b), m1 = m(a, b, T[i+1]), t2 = t*t, t3 = t2*t; return (2*t3-3*t2+1)*a[1] + (t3-2*t2+t)*h*m0 + (3*t2-2*t3)*b[1] + (t3-t2)*h*m1; };
const norm = v => { const l = hyp3(v[0], v[1], v[2]) || 1; return [v[0]/l, v[1]/l, v[2]/l]; };
/* skin a row of sections; keep = section points that stay sharp creases */
function loft(M, secs, part, keep, flip){
  const n = secs.length, m = secs[0].length, F = [];
  for (let i = 0; i < n - 1; i++){ F.push([]); for (let j = 0; j < m - 1; j++){ const a = secs[i][j], b = secs[i+1][j], c = secs[i][j+1], d = secs[i+1][j+1], e = [d[0]-a[0], d[1]-a[1], d[2]-a[2]], f = [c[0]-b[0], c[1]-b[1], c[2]-b[2]];
      const N = norm([e[1]*f[2]-e[2]*f[1], e[2]*f[0]-e[0]*f[2], e[0]*f[1]-e[1]*f[0]]); F[i].push(flip ? N.map(q => -q) : N); } }
  const nv = (i, j, sj, si) => { const s = [0,0,0], own = F[si][sj]; for (const ii of [i-1, i]) for (const jj of keep && keep.has(j) ? [sj] : [j-1, j]) if (ii >= 0 && ii < n-1 && jj >= 0 && jj < m-1){ const q = F[ii][jj]; if (q[0]*own[0] + q[1]*own[1] + q[2]*own[2] > .35) for (let z = 0; z < 3; z++) s[z] += q[z]; } return norm(s); };
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++){ const a = secs[i][j], b = secs[i+1][j], c = secs[i][j+1], d = secs[i+1][j+1], na = nv(i,j,j,i), nb = nv(i+1,j,j,i), nc = nv(i,j+1,j,i), nd = nv(i+1,j+1,j,i);
    M.push([a,b,c,na,nb,nc,part], [b,d,c,nb,nd,nc,part]); }
}
const quad = (M, a, b, c, d, N, part) => M.push([a,b,c,N,N,N,part], [a,c,d,N,N,N,part]);
/* a side view outline [x, y] pulled across from z0 to z1 */
function prism(M, pts, z0, z1, part){
  let ar = 0; for (let i = 0; i < pts.length; i++){ const a = pts[i], b = pts[(i+1) % pts.length]; ar += a[0]*b[1] - b[0]*a[1]; } const p = ar < 0 ? pts.slice().reverse() : pts, n = p.length, cx = p.reduce((s, q) => s+q[0], 0)/n, cy = p.reduce((s, q) => s+q[1], 0)/n;
  for (let i = 0; i < n; i++){ const a = p[i], b = p[(i+1)%n], N = norm([b[1]-a[1], a[0]-b[0], 0]); quad(M, [a[0],a[1],z1], [b[0],b[1],z1], [b[0],b[1],z0], [a[0],a[1],z0], N, part);
    M.push([[cx,cy,z1],[a[0],a[1],z1],[b[0],b[1],z1],[0,0,1],[0,0,1],[0,0,1],part], [[cx,cy,z0],[b[0],b[1],z0],[a[0],a[1],z0],[0,0,-1],[0,0,-1],[0,0,-1],part]); } }
const box = (M, x0, x1, y0, y1, z0, z1, part) => prism(M, [[x0,y0],[x1,y0],[x1,y1],[x0,y1]], z0, z1, part);
function cyl(M, x, y, z0, z1, r, part, r2){ const n = r > 40 ? 28 : 12; for (let i = 0; i < n; i++){ const a = i/n*6.2832, b = (i+1)/n*6.2832, A = [Math.cos(a),Math.sin(a),0], B = [Math.cos(b),Math.sin(b),0], p = (q, z) => [x+q[0]*r, y+q[1]*r, z];
    M.push([p(A,z0),p(B,z0),p(B,z1),A,B,B,part], [p(A,z0),p(B,z1),p(A,z1),A,B,A,part], [[x,y,z1],p(A,z1),p(B,z1),[0,0,1],[0,0,1],[0,0,1],part]); } }
/* a straight bar between two points */
function rod(M, a, b, t, part){ const d = norm([b[0]-a[0], b[1]-a[1], b[2]-a[2]]), up = Math.abs(d[1]) > .9 ? [1,0,0] : [0,1,0], u = norm([d[1]*up[2]-d[2]*up[1], d[2]*up[0]-d[0]*up[2], d[0]*up[1]-d[1]*up[0]]), v = [d[1]*u[2]-d[2]*u[1], d[2]*u[0]-d[0]*u[2], d[0]*u[1]-d[1]*u[0]];
  for (const [p, s] of [[u,1],[u,-1],[v,1],[v,-1]]){ const w = p === u ? v : u, N = p.map(q => q*s), c = (o, k) => o.map((q, i) => q + (p[i]*s + w[i]*k) * t/2); quad(M, c(a,-1), c(b,-1), c(b,1), c(a,1), N, part); } }
/* a round pipe through a row of points */
function tube(M, pts, r, part){ const S = pts.map((p, i) => { const a = pts[Math.max(0, i-1)], b = pts[Math.min(pts.length-1, i+1)], d = norm([b[0]-a[0], b[1]-a[1], b[2]-a[2]]), up = Math.abs(d[1]) > .9 ? [1,0,0] : [0,1,0], u = norm([d[1]*up[2]-d[2]*up[1], d[2]*up[0]-d[0]*up[2], d[0]*up[1]-d[1]*up[0]]), v = [d[1]*u[2]-d[2]*u[1], d[2]*u[0]-d[0]*u[2], d[0]*u[1]-d[1]*u[0]], o = [], R = Array.isArray(r) ? r[i] : r; for (let q = 0; q <= 10; q++){ const t = q/10*6.2832; o.push(p.map((c, z) => c + (u[z]*Math.cos(t) + v[z]*Math.sin(t))*R)); } return o; });
  loft(M, S, part, null, true); for (const [i, e] of [[0, 1], [S.length-1, -1]]){ const c = pts[i], q = pts[i+e], N = norm([c[0]-q[0], c[1]-q[1], c[2]-q[2]]); for (let j = 0; j < 10; j++) M.push([c, S[i][j], S[i][j+1], N, N, N, part + "End"]); } }
/* a curved strip over a wheel: flares and separate fenders */
function arc(M, x, y, r0, r1, z0, z1, a0, a1, part){ const S = [], n = 18; for (let i = 0; i <= n; i++){ const a = a0 + (a1-a0)*i/n, c = Math.cos(a), s = Math.sin(a), P = (r, z) => [x + c*r, y + s*r, z]; S.push([P(r0, z1), P((r0+r1)/2, z1 + 2), P(r1, z1 - 3), P(r1 + 2, (z0+z1)/2), P(r1, z0)]); } loft(M, S, part, null, a1 > a0); }

/* curve tables: the same body curves are read for every pixel, so work each one out once */
const TAB = Symbol();
const T = (s, k, x) => { const c = s[k]; let t = c[TAB]; if (!t){ t = new Float32Array(1002); for (let i = 0; i < 1002; i++) t[i] = lerpT(c, i); c[TAB] = t; } if (x <= 0) return t[0]; if (x >= 1000) return t[1000]; const i = x | 0; return t[i] + (t[i+1] - t[i]) * (x - i); };
const surf = (s, x) => { const c = s.cab, t = T(s, "top", x); return c && x >= c.roof[0][0] && x <= c.roof[c.roof.length-1][0] ? Math.max(t, lerpT(c.roof, x)) : t; };
function build(s, kit){
  const M = [], X = [], sill = s.sill; for (let x = 0; x <= 1000; x += x < 40 || x > 940 ? 5 : 12.5) X.push(x);
  if (!s.noBody){
    const sec = x => { const hw = T(s,"hw",x), sh = T(s,"sh",x), top = T(s,"top",x), cr = T(s,"crease",x), out = [], bot = T(s,"bot",x), e = s.edge || 1;
      const half = [[hw - 26, bot], [hw - 8, bot + 12], [hw - 3, (bot + cr) * .5], [hw, cr], [hw - 3, cr + (sh - cr) * .45], [hw - 9 * e, sh - 7 * e], [hw - 20 * e, sh], [hw - 46, Math.max(sh + 1, sh + (top - sh) * .55)], [hw * .45, top - 1], [0, top + 2]];
      const lean = q => x > 990 ? s.lean * (q - 120) / 60 : x < 10 ? -s.leanR * (q - 120) / 60 : 0;
      for (const [z, y] of half) out.push([x + lean(y), y, z]); for (let i = half.length - 2; i >= 0; i--) out.push([x + lean(half[i][1]), half[i][1], -half[i][0]]); return out; };
    const S = X.map(sec); loft(M, S, "body", new Set(s.sharp ? [3, 5, 6, 12, 13, 15] : [3, 15]));
    for (const [i, N, part] of [[S.length - 1, [1,0,0], "front"], [0, [-1,0,0], "rear"]]){ const q = S[i], c = [q[0][0], (q[0][1] + q[9][1]) / 2, 0]; for (let j = 0; j < q.length; j++) M.push([c, q[j], q[(j+1) % q.length], N, N, N, part]); }
  }
  const g = s.cab; if (g){ const x0 = g.roof[0][0], x1 = g.roof[g.roof.length-1][0], C = [], xs = new Set(g.roof.map(p => p[0])); for (let i = 0; i <= 56; i++) xs.add(x0 + (x1-x0)*i/56);
    for (const x of [...xs].sort((a, b) => a - b)){ const y1 = lerpT(g.roof, x), y0 = Math.min(y1, T(s,"sh",x) - 4), wz = y => cabW(s, x, y), e = Math.min(g.round || 9, (y1 - y0) * .3);
      const h = [[wz(y0), y0], [wz(y0 + (y1-y0)*.5), y0 + (y1-y0)*.5], [wz(y1 - e), y1 - e], [wz(y1 - e) - e*.55, y1 - e*.4], [wz(y1 - e) - e*1.8, y1], [g.w0*.36, y1 + 4], [0, y1 + 5]], o = []; for (const [z, y] of h) o.push([x, y, z]); for (let i = h.length - 2; i >= 0; i--) o.push([x, h[i][1], -h[i][0]]); C.push(o); }
    loft(M, C, "cab"); }
  const tw = s.tw || 52, poke = p3Poke(s, kit); for (const a of s.ax) for (const sd of [1, -1]){ const o = T(s,"hw",a) - 9 + (s.wz || 0) + poke; if (kit.flat && sd > 0 && kit.flat.indexOf(a === s.ax[1] ? "f" : "r") >= 0){ cyl(M, a, p3R(s, a), o - tw * .82, o - 7, p3R(s, a) * .56, "under"); continue; }      /* a burst tire is gone from this wheel: only the barrel of the rim is left */
    cyl(M, a, p3R(s, a), sd > 0 ? o - tw : -o, sd > 0 ? o : -o + tw, p3R(s, a), "tyre"); }
  const uh = Math.max(20, T(s,"hw",500) - 72); box(M, 60, 940, sill - (s.under || 9), sill + 34, -uh, uh, "under");
  for (const b of s.bumpers) bumper(M, s, b);
  const A = { M, box:(...a) => box(M, ...a), prism:(...a) => prism(M, ...a), cyl:(...a) => cyl(M, ...a), rod:(...a) => rod(M, ...a), tube:(...a) => tube(M, ...a), arc:(...a) => arc(M, ...a), loft:(...a) => loft(M, ...a), surf:x => surf(s, x), hw:x => T(s,"hw",x), s };
  A.kit = kit || {}; A.hood = !!(kit && kit.hood); if (s.add) s.add(A);   /* a bought hood part replaces the factory scoop */ if (kit && typeof p3Kit === "function") p3Kit(A, kit); return M;
}
const cabW = (s, x, y) => { const g = s.cab; return g.w0 - Math.max(0, y - g.belt) * g.tumble - (g.taper ? Math.max(0, x - g.ws) * g.taper : 0); };
/* a bumper follows the plan of the nose or tail and wraps the corner */
function bumper(M, s, b){ const d = b.front ? 1 : -1, X0 = b.front ? 1000 : 0, w = x => T(s,"hw",x), pl = []; for (const q of [b.wrap, b.wrap*.6, 34, 16, 6]) pl.push([X0 - d*q, w(X0 - d*q) + 5]); const e = w(X0); pl.push([X0 + d*(b.out*.7), e - 4], [X0 + d*b.out, e*.82], [X0 + d*(b.out+3), 0]); const full = pl.concat(pl.slice(0, -1).reverse().map(([x, z]) => [x, -z]));
  loft(M, full.map(([x, z]) => { const ix = x - d*12, iz = z*.94; return [[ix, b.y0, iz], [x, b.y0 + 2, z], [x + d*2, (b.y0+b.y1)/2, z*1.004], [x, b.y1 - 2, z], [ix, b.y1, iz]]; }), b.part || "chrome", null, b.front); }
/* view: turn, tilt; level = keep the wheels on one straight line for the road */
/* roll: the car turned about its own length by that angle, for a rollover (39-smash.js) */
function view(o){
  if (o.roll){ const V = view(Object.assign({}, o, { roll:0, pers:0, level:0 })), cr = Math.cos(o.roll), sr = Math.sin(o.roll), my = o.rollAt || 150, p = V.p; return Object.assign(V, { p:(x, y, z) => p(x, my + (y - my)*cr - z*sr, z*cr + (y - my)*sr) }); }
  const ca = Math.cos(o.turn), sa = Math.sin(o.turn), ct = Math.cos(o.tilt), st = Math.sin(o.tilt), k = (+o.level || 0) * sa*st / Math.max(ca, o.pers ? .6 : .8);      /* level: 1 on the road, 0 out of control, in between while it turns onto the road */
  if (o.pers){ const e = o.pers / 1000, near = o.near, D0 = 500*sa, X0 = 500*ca, size = (x, z) => 1 + e*(x*sa + z*ca - D0);
    return { ca, sa, res:sa*st/Math.max(.2, ca) - k, size, p:(x, y, z) => { const X = x*ca - z*sa, D = x*sa + z*ca, f = size(x, z), g = -(x*sa + near*ca)*st + (x*ca - near*sa)*k; return [X0 + (X-X0)*f, g + (y*ct - D*st + X*k - g)*f, D*ct + y*st]; } }; }
  return { size:() => 1, ca, sa, res:sa*st/Math.max(.2, ca) - k, p:(x, y, z) => { const X = x*ca - z*sa, D = x*sa + z*ca; return [X, y*ct - D*st + X*k, D*ct + y*st]; } }; }
const MESH = new Map();
/* four sheets as big as the picture, 2 to 8 MB together: kept for the next car, or the browser stops every few frames to clear them away */
const DESK = [];
/* painting is cut in slices so a car can be prepared over several frames */
function render(...a){ const g = slices(...a); let r; do r = g.next(); while (!r.done); return r.value; }
/* where a place on the car is in its picture. Made out here: written inside the long function below it held on to all of that one's working sheets, 4 MB and more for every picture kept */
const placeOn = (V, ox, oy, px) => (x, y, z) => { const q = V.p(x, y, z); return [ox + q[0]*px, oy - q[1]*px]; };
/* one triangle. In each row it starts and stops where the three edges say, a dot to spare. A function of its own, because the browser makes a small one fast after a few calls and the long one below only after a while */
function fill3(W, X0, X1, Y0, Y1, x0, y0, z0, ax, ay, bx, by, ar, dz1, dz2, i, Z, ID, B1, B2){
  for (let y = Y0; y <= Y1; y++){ const py = y+.5-y0; let l = X0, r = X1;
    for (let e = 0; e < 3; e++){ /* u, v and 1-u-v each go up or down evenly along a row: k*px + m >= 0 */
      const k = e === 0 ? by/ar : e === 1 ? -ay/ar : (ay-by)/ar, m = e === 0 ? -bx*py/ar : e === 1 ? ax*py/ar : 1 - (ax-bx)*py/ar;
      if (k > 1e-9){ const q = Math.floor(x0 - .5 - (m + 3e-4)/k) - 1; if (q > l) l = q; } else if (k < -1e-9){ const q = Math.ceil(x0 - .5 - (m + 3e-4)/k) + 1; if (q < r) r = q; } else if (m < -3e-4) r = -1; }
    for (let x = l, j = y*W+l; x <= r; x++, j++){ const px = x+.5-x0, u = (px*by - bx*py) / ar, v = (ax*py - px*ay) / ar; if (u < -1e-4 || v < -1e-4 || u+v > 1.0002) continue; const z = z0 + u*dz1 + v*dz2; if (z > Z[j]){ Z[j] = z; ID[j] = i; B1[j] = u; B2[j] = v; } } } }
function* slices(s, color, L, o){
  const mk = s.id + "|" + (o.kitKey || ""); let M = MESH.get(mk); if (!M){ M = build(s, o.kit); if (MESH.size > 70) MESH.delete(MESH.keys().next().value); MESH.set(mk, M); yield; }
  const HU = o.hurt, WP = HU && P3D.warp(M, s, HU, mk, o.kit); if (WP) yield;      /* a damaged car: the same shape, bent (61d2) */
  const st = o.open ? o.open.steer || 0 : 0, cS = Math.cos(st), sS = Math.sin(st), axF = s.ax[1], steered = t => t[6] === "tyre" && Math.abs(t[0][0] - axF) < s.r + 2, zMid = z => Math.sign(z) * (T(s,"hw",axF) - 9 + (s.wz || 0) + p3Poke(s, o.kit) - (s.tw || 52) / 2);
  const V = view(o), SS = o.draft ? 1 : 2, e1 = SS - 1, k = L / 1000 * SS, n = M.length, Q = new Float32Array(n * 9); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
  for (let i = 0; i < n; i++) for (let j = 0, tn = st && steered(M[i]); j < 3; j++){ let v = M[i][j]; const q = i*9 + j*3; if (tn){ const zm = zMid(v[2]), a = v[0] - axF, b = v[2] - zm; v = [axF + a*cS - b*sS, v[1], zm + a*sS + b*cS]; } const p = WP && !tn ? V.p(WP.P[q], WP.P[q+1], WP.P[q+2]) : V.p(v[0], v[1], v[2]); if (WP && WP.P[q+1] === 0){ Q[q] = Q[q+1] = Q[q+2] = 0; continue; } Q[q] = p[0]; Q[q+1] = p[1]; Q[q+2] = p[2]; if (p[0] < a0) a0 = p[0]; if (p[0] > a1) a1 = p[0]; if (p[1] < b0) b0 = p[1]; if (p[1] > b1) b1 = p[1]; }
  const w = Math.ceil((a1-a0)*k/SS) + 6, h = Math.ceil((b1-b0)*k/SS) + 6, W = w*SS, H = h*SS, ox = 3*SS - a0*k, oy = H - 3*SS + b0*k, desk = DESK.pop() || {}, sheet = (k, A) => { let v = desk[k]; if (!v || v.length < W*H || v.length > W*H*6) v = desk[k] = new A(Math.ceil(W*H*1.2)); return v; }, Z = sheet("Z", Float32Array).fill(-1e9), ID = sheet("ID", Int32Array).fill(-1), B1 = sheet("B1", Float32Array), B2 = sheet("B2", Float32Array);
  for (let i = 0, q = 0; i < n; i++, q += 9){ if (i % 120 === 119) yield; const x0 = ox+Q[q]*k, y0 = oy-Q[q+1]*k, z0 = Q[q+2], x1 = ox+Q[q+3]*k, y1 = oy-Q[q+4]*k, x2 = ox+Q[q+6]*k, y2 = oy-Q[q+7]*k, ar = (x1-x0)*(y2-y0) - (x2-x0)*(y1-y0); if (ar < 1e-6 && ar > -1e-6) continue;
    const dz1 = Q[q+5]-z0, dz2 = Q[q+8]-z0, X0 = Math.max(0, Math.floor(Math.min(x0,x1,x2))), X1 = Math.min(W-1, Math.ceil(Math.max(x0,x1,x2))), Y0 = Math.max(0, Math.floor(Math.min(y0,y1,y2))), Y1 = Math.min(H-1, Math.ceil(Math.max(y0,y1,y2)));
    fill3(W, X0, X1, Y0, Y1, x0, y0, z0, x1-x0, y1-y0, x2-x0, y2-y0, ar, dz1, dz2, i, Z, ID, B1, B2); }
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const c = cv.getContext("2d"), im = c.createImageData(w, h), D = im.data, sh = shader(s, color, o, 1000 / L), P = [0,0,0], N = [0,0,0], GG = [0,0,0];
  const shade = i => { const t = M[ID[i]], u = B1[i], v = B2[i], e = 1-u-v; const p0 = t[0], p1 = t[1], p2 = t[2], n0 = t[3], n1 = t[4], n2 = t[5]; for (let q = 0; q < 3; q++){ P[q] = p0[q]*e + p1[q]*u + p2[q]*v; N[q] = n0[q]*e + n1[q]*u + n2[q]*v; } const l = hyp3(N[0],N[1],N[2]) || 1; N[0] /= l; N[1] /= l; N[2] /= l; const col = sh(t[6], P, N, WP && (GG[0] = WP.G[ID[i]*3], GG[1] = WP.G[ID[i]*3+1], GG[2] = WP.G[ID[i]*3+2], GG)); return col && o.dirt && t[6] !== "tyre" && t[6] !== "under" ? mud(col, P, o.dirt, s) : col; };
  for (let y = 0; y < h; y++){ yield; for (let x = 0; x < w; x++){ const i = y*SS*W + x*SS, a = ID[i], b = ID[i+e1], d = ID[i+e1*W], f = ID[i+e1*W+e1]; if (a < 0 && b < 0 && d < 0 && f < 0) continue;
    if (o.bare){ if ((a >= 0) + (b >= 0) + (d >= 0) + (f >= 0) >= SS) D[(y*w+x)*4+3] = 255; continue; }      /* only where the car is, no colors: for its size (pxSolidBox) */
    if (!e1 && x & 1 && ID[i-1] >= 0 && a === ID[i-1]){ const j = (y*w+x)*4; if (D[j-1]){ D[j] = D[j-4]; D[j+1] = D[j-3]; D[j+2] = D[j-2]; D[j+3] = 255; continue; } }      /* a quick picture works out every second dot */
    const all = a >= 0 && b >= 0 && d >= 0 && f >= 0 && (a === b && a === d && a === f || M[a][6] === M[b][6] && M[a][6] === M[d][6] && M[a][6] === M[f][6]); let r = 0, g = 0, bl = 0, m = 0;
    for (let c4 = 0, n4 = !e1 ? 1 : all ? 2 : 4; c4 < n4; c4++){ const j = !c4 ? i : n4 === 2 ? i+W+1 : c4 === 1 ? i+1 : c4 === 2 ? i+W : i+W+1; if (ID[j] < 0) continue; const col = shade(j); if (!col) continue; r += col[0]; g += col[1]; bl += col[2]; m++; }
    if (m >= SS){ const j = (y*w+x)*4; D[j] = r/m; D[j+1] = g/m; D[j+2] = bl/m; D[j+3] = 255; } } }
  if (s.hd && !o.bare){ const Z0 = -1e8, lim = 11 + 2600 / L;
    for (let y = 1; y < h-1; y++){ if (y % 6 === 5) yield; for (let x = 1; x < w-1; x++){ const j = (y*w+x)*4; if (!D[j+3]) continue; let i = y*SS*W + x*SS; if (ID[i] < 0) i++; if (ID[i] < 0) i += W; if (ID[i] < 0) continue; const q = ID[i]*9, ux = Q[q+3]-Q[q], uy = Q[q+4]-Q[q+1], uz = Q[q+5]-Q[q+2], vx = Q[q+6]-Q[q], vy = Q[q+7]-Q[q+1], vz = Q[q+8]-Q[q+2], de = ux*vy-uy*vx; if (Math.abs(de) < 1e-6) continue;
      const gx = clampN((uz*vy-uy*vz)/de, -9, 9), gy = clampN((ux*vz-uz*vx)/de, -9, 9), st = SS/k; let m = 0; for (let s4 = 0; s4 < 4; s4++){ const ax = s4 === 0 ? 1 : s4 === 1 ? -1 : 0, ay = s4 === 2 ? 1 : s4 === 3 ? -1 : 0; if (!D[j + (ay*w+ax)*4 + 3]){ m = Math.max(m, .78); continue; } const z = Z[i + (ay*W+ax)*SS]; if (z < Z0) continue; if (Z[i] + (gx*ax - gy*ay)*st - z > lim) m = Math.max(m, .62); }
      if (m){ D[j] += (9-D[j])*m; D[j+1] += (10-D[j+1])*m; D[j+2] += (15-D[j+2])*m; } } } }
  c.putImageData(im, 0, 0); const px = L / 1000, at = placeOn(V, ox/SS, oy/SS, px);
  const cabin = !o.bare && o.cabin && s.id && typeof DRV !== "undefined" ? yield* DRV.mask(s, V, o, { ID, Z, W, H, SS, w, h, at, shade }) : null;      /* where you can see who drives (61t) */
  const open = o.open && wheelsOpen(s, V, o, st, { M, ID, Z, B1, B2, D, w, h, W, H, SS, k, px, at }); if (DESK.length < 4) DESK.push(desk);
  return { cv, at, open, cabin, sa:V.sa, k:px, sq:V.ca, slope:V.res, wheels:s.ax.map(a => at(a, p3R(s, a), T(s,"hw",a) - 8 + (s.wz || 0) + p3Poke(s, o.kit)).concat(V.size(a, T(s,"hw",a)) * p3R(s, a) / s.r)) };
}
/* a car that turns while you watch: its wheels are drawn live. For each of the four:
     face     where its outer side is in the picture and how it lies, if we can see it
     front    what stands before that side (bumper, arch, the other wheel), to go over the live wheel
     tread    the dots of its tread we can see, for 48 places round the tire: move them and the tire rolls */
function wheelsOpen(s, V, o, st, q){ const out = [], { M, ID, Z, D, w, h, W, H, SS, px, at } = q, eps = 9;
  s.ax.forEach((ax, i) => { for (const sd of [1, -1]){
    const R = p3R(s, ax), tw = s.tw || 52, oz = T(s,"hw",ax) - 9 + (s.wz || 0) + p3Poke(s, o.kit), zm = sd * (oz - tw/2), a = i ? st : 0, c = Math.cos(a), n = Math.sin(a), P = (dx, dy, dz) => [ax + dx*c - dz*n, R + dy, zm + dx*n + dz*c], dep = p => V.p(...p)[2], E = i ? s.archF : s.archR, flat = sd > 0 && (o.kit.flat || "").indexOf(i ? "f" : "r") >= 0;
    const m0 = P(0, 0, sd * tw/2), m = at(...m0), A = at(...P(R, 0, sd * tw/2)), U = at(...P(0, R, sd * tw/2)), z0 = dep(m0), za = dep(P(R, 0, sd * tw/2)) - z0, zu = dep(P(0, R, sd * tw/2)) - z0, ax1 = A[0]-m[0], ay1 = A[1]-m[1], ux = U[0]-m[0], uy = U[1]-m[1], de = ax1*uy - ay1*ux, look = (dep(P(0, 0, sd * tw)) - dep(P(0, 0, 0))) / tw, one = { i, sd, R:R * px, x:m[0], y:m[1], b:[ax1/(R*px), ay1/(R*px), -ux/(R*px), -uy/(R*px)], face:look > .07 && Math.abs(de) > 2, flat, front:null, tread:[] };
    if (one.face){ const rx = hyp(ax1, ux) * 1.08 + 2, ry = hyp(ay1, uy) * 1.08 + 2, x0 = Math.max(0, Math.floor(m[0] - rx)), y0 = Math.max(0, Math.floor(m[1] - ry)), X = Math.min(w, Math.ceil(m[0] + rx)) - x0, Y = Math.min(h, Math.ceil(m[1] + ry)) - y0; if (X < 1 || Y < 1) one.face = false; else {
      const F = new Uint8ClampedArray(X * Y * 4); let hid = 0, all = 0; for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++){ const dx = x + x0 + .5 - m[0], dy = y + y0 + .5 - m[1], u = (dx*uy - dy*ux) / de, v = (ax1*dy - ay1*dx) / de, r = hyp(u, v); if (r > 1.12) continue; if (r < 1) all++; const j = ((y+y0)*w + x+x0) * 4; if (!D[j+3]) continue; let t = (y+y0)*SS*W + (x+x0)*SS; if (ID[t] < 0) t++; if (ID[t] < 0) t += W; if (ID[t] < 0) continue; const tri = M[ID[t]], z = z0 + u*za + v*zu; if (Z[t] < z + (tri[6] === "tyre" ? tw * .9 : eps)) continue;
        if (!s.noArch && tri[6] !== "tyre" && E){ const b1 = q.B1[t], b2 = q.B2[t], e = 1-b1-b2, p = [0,1,2].map(g => tri[0][g]*e + tri[1][g]*b1 + tri[2][g]*b2); if (Math.abs(p[2]) > 60 && p[2] * sd > 0 && hyp((p[0]-ax)/E[0], (p[1]-R)/E[1]) < 1) continue; }      /* the dark inside of the arch is behind the wheel */
        const g = (y*X + x) * 4; F[g] = D[j]; F[g+1] = D[j+1]; F[g+2] = D[j+2]; F[g+3] = 255; if (r < 1) hid++; }
      if (hid > all * .94) one.face = false; else if (hid){ const g = document.createElement("canvas"); g.width = X; g.height = Y; g.getContext("2d").putImageData(new ImageData(F, X, Y), 0, 0); one.front = { cv:g, x:x0, y:y0 }; } } }
    const N = Math.max(2, Math.ceil(tw * px * 1.5)); if (!flat) for (let f = 0; f < 48; f++){ const g = f / 48 * 6.2832, l = [], seen = {}; for (let j = 0; j < N; j++){ const p = P(Math.cos(g) * R, Math.sin(g) * R, ((j + .5) / N - .5) * tw * .92), v = at(...p), x = Math.floor(v[0]), y = Math.floor(v[1]); if (x < 0 || y < 0 || x >= w || y >= h || seen[y*w+x] || !D[(y*w+x)*4+3]) continue; const t = y*SS*W + x*SS; if (ID[t] < 0 || M[ID[t]][6] !== "tyre" || Math.abs(Z[t] - dep(p)) > 40) continue; seen[y*w+x] = 1; l.push(x, y); } one.tread.push(l); }
    out.push(one); } });
  return out; }
const HEX = new Map(), hex = c => { let v = HEX.get(c); if (!v){ const n = parseInt(c.slice(1), 16); v = c[0] === "#" ? [n>>16, n>>8&255, n&255] : pxRGB(c).slice(0, 3); HEX.set(c, v); } return v; };
const mix = (a, b, t) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t];
/* 0 = brightest glint ... 7 = deepest shadow */
const RAMP = new Map();
function ramp(c){ let r = RAMP.get(c); if (r) return r; const b = hex(c), l = (b[0]*.3+b[1]*.59+b[2]*.11)/255, sat = b.map(v => Math.min(255, v*1.28+26)), hi = [255,250,238], deep = b.map((v, i) => v*[.54,.47,.52][i]), lo = [10,11,26];
  r = (l > .75 ? [[hi,.9],[hi,.6],[hi,.3],[hi,0],[lo,.13],[lo,.27],[lo,.45],[lo,.70]] : l < .12 ? [[hi,.62],[hi,.36],[hi,.20],[hi,.09],[hi,.03],[lo,.25],[lo,.5],[lo,.75]] : [[hi,.70],[hi,.36],[sat,.45],[hi,0],[deep,.42],[deep,.80],[lo,.62],[lo,.78]]).map(([t, a]) => mix(b, t, a)); if (RAMP.size > 300) RAMP.clear(); RAMP.set(c, r); return r; }
const tone = (P, f) => { f = Math.round(clampN(f, 0, 7)*3)/3; const a = Math.floor(f); return a === f ? P[a] : mix(P[a], P[a+1], f-a); };
const inPoly = (p, x, y) => { let r = false; for (let i = 0, n = p.length, a = p[n-1]; i < n; i++){ const b = p[i]; if ((b[1] > y) !== (a[1] > y) && x < (a[0]-b[0])*(y-b[1])/(a[1]-b[1])+b[0]) r = !r; a = b; } return r; };
const distPoly = (p, x, y, open) => { let d = 1e18; for (let i = open ? 1 : 0, n = p.length, a = p[open ? 0 : n-1]; i < n; i++){ const b = p[i], ex = b[0]-a[0], ey = b[1]-a[1]; let t = ((x-a[0])*ex+(y-a[1])*ey)/(ex*ex+ey*ey||1); t = t < 0 ? 0 : t > 1 ? 1 : t; const u = x-a[0]-ex*t, v = y-a[1]-ey*t, q = u*u + v*v; if (q < d) d = q; a = b; } return Math.sqrt(d); };
/* far from a line that belongs to the car: its frame says so at once. Only for lists that are kept, each frame is worked out one time */
const FRAME = Symbol(), far = (p, x, y, r) => { let b = p[FRAME]; if (!b){ b = [1e9, -1e9, 1e9, -1e9]; for (const q of p){ if (q[0] < b[0]) b[0] = q[0]; if (q[0] > b[1]) b[1] = q[0]; if (q[1] < b[2]) b[2] = q[1]; if (q[1] > b[3]) b[3] = q[1]; } p[FRAME] = b; } return x < b[0] - r || x > b[1] + r || y < b[2] - r || y > b[3] + r; };
const hs = n => { const x = Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); }, hAt = (p, q) => hs(p*7.13+q*31.7), NQ = new Float64Array(1024*6).fill(NaN),
  nz = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x-X, b = y-Y, k = ((X*31 + Y*197) & 1023)*6; if (NQ[k] !== X || NQ[k+1] !== Y){ NQ[k] = X; NQ[k+1] = Y; NQ[k+2] = hAt(X,Y); NQ[k+3] = hAt(X+1,Y); NQ[k+4] = hAt(X,Y+1); NQ[k+5] = hAt(X+1,Y+1); } return (NQ[k+2]*(1-a)+NQ[k+3]*a)*(1-b)+(NQ[k+4]*(1-a)+NQ[k+5]*a)*b; };      /* dots side by side read the same square */
function mud(col, p, amt, s){ let q = amt*1.12 - (p[1]-s.sill)/200*1.25 - .1 + (nz(p[0]/34+p[2]/40, p[1]/22)-.5)*.6 + (nz(p[0]/9, p[1]/9+p[2]/9)-.5)*.3; const a = q > .62 ? .86 : q > .42 ? .66 : q > .24 ? .42 : q > .1 ? .2 : 0; return a ? mix(col, [122,97,67], a) : col; }
const CH = ["#ffffff","#e8edf3","#c3ccd6","#98a3b0","#6b7683","#414a56","#262c36","#14181f"].map(hex), BLK = ["#5a6472","#3c4552","#2a313b","#1f242d","#181c23","#12151b","#0d0f14","#08090c"].map(hex);
const LAMP = { on:hex("#f4f9ff"), glass:hex("#b4c8d6"), dark:hex("#2b3542"), red:hex("#d8302a"), red2:hex("#8f1a1c"), amber:hex("#ff9d2e") };
/* one headlight or tail light panel: dark housing, bright edge, bright eyes */
function lampAt(L, a, b, ln, hd){ if (far(L.p, a, b, 0) || !inPoly(L.p, a, b)) return null;
  if (hd && !L.red){ const d = distPoly(L.p, a, b); if (d < ln*1.1) return BLK[5]; for (const e of L.eyes || []){ const q = hyp(a-e[0], b-e[1]); if (q < e[2]) return q > e[2]*.78 ? CH[2] : b > e[1] - e[2]*.15 ? LAMP.on : hex("#9db3c2"); } return b > L.p.reduce((m, q) => Math.max(m, q[1]), 0) - (L.plan ? .06 : 11) ? hex("#46525f") : hex("#1b222b"); } const d = distPoly(L.p, a, b), mid = (Math.max(...L.p.map(q => q[1])) + Math.min(...L.p.map(q => q[1]))) / 2;
  if (L.red) return d < ln*.9 ? LAMP.red2 : LAMP.red; for (const e of L.eyes || []) if (hyp(a-e[0], b-e[1]) < e[2]) return LAMP.on; if (d < ln*1.2) return b > mid ? LAMP.on : BLK[3]; return L.clear ? LAMP.glass : LAMP.dark; }
function shader(s, color, o, px){   /* px = size of one screen pixel in car units */
  let pane = 0; const ln = px*.55, P = ramp(color), g = s.cab, look = p3Paint(s, color, o, px), wsy = g && [lerpT(g.roof, g.ws), g.roof[g.roof.length-1][1]], rsy = g && [lerpT(g.roof, g.rs), g.roof[0][1]], wEnd = g && g.roof[g.roof.length-1][0];
  /* light in the cabin comes up from the floor and dash, and dark glass holds it back */
  const CAB = o.cabCol && hex(o.cabCol), cabin = (c, t) => CAB ? mix(c, CAB, (.16 + .50 * Math.pow(1 - clampN(t, 0, 1), 1.4)) * (1 - tint * .62)) : c;
  const tint = o.tint === undefined ? .35 : o.tint, gl = (t, x, z) => { pane = 1; if (s.hd){ let c = mix(hex("#0a0e13"), hex("#4b5c69"), Math.pow(clampN(t, 0, 1), 1.5)*.85); if (o.tintCol) c = mix(c, hex(o.tintCol), .45); c = cabin(mix(c, [6,8,11], clampN((tint-.35)*1.3, 0, .85)), t); const q = ((x + t*150 + z*.7) % 330 + 330) % 330; return (q > 200 && q < 250 || q > 262 && q < 272) && tint < .8 ? mix(c, [150,172,186], .16) : c; } let c = mix(hex("#111a23"), hex("#6b8797"), clampN(t, 0, 1)*.75); if (o.tintCol) c = mix(c, hex(o.tintCol), .45); c = cabin(mix(c, [8,10,14], clampN((tint-.35)*1.3, 0, .85)), t); const q = ((x + t*120 + z) % 150 + 150) % 150; return q > 96 && q < 124 && tint < .8 ? mix(c, [170,195,208], .26) : c; };
  const see = (front, t, u, x, z) => { pane = 1; let c = mix(hex("#0b1015"), hex("#1d2831"), t);                                                      /* u = across the pane */
    if (front){ if (t < .16) c = hex("#11171d"); else { if (t > .30 && t < .93 && Math.abs(z) < g.wh*.86) c = mix(hex("#2b3a45"), hex("#435867"), t); for (const q of [-1, 1]){ const e = z - q*g.w0*.42; const hr = hyp(e/(g.w0*.15), (t-.63)/.14) < 1, se = t < .56 && Math.abs(e) < g.w0*(.27 - Math.max(0, t-.42)*.9); if (hr || se) c = hex(e*q < -g.w0*.17 ? "#1b242c" : "#0e141a"); } const w = hyp(z - g.w0*.42, (t - .20)*70); if (w > 24 && w < 29 && t > .12) c = hex("#05070a"); if (hyp(z, (t-.90)*60) < 7) c = hex("#070a0d"); } if (t > .90) c = mix(c, hex("#06131c"), .55); }
    else { if (t > .22 && t < .90) c = mix(hex("#26343e"), hex("#48606f"), t); const sx = x - s.seat + 14 + t*34; if (t < .60 && Math.abs(sx) < s.hl*(.80 - t*.5) || hyp((sx+6)/(s.hl*.42), (t-.70)/.15) < 1) c = hex(sx > s.hl*.3 ? "#1b242c" : "#0d1318"); }
    if (o.tintCol) c = mix(c, hex(o.tintCol), .4); c = cabin(mix(c, [6,8,11], clampN((tint-.35)*1.35, 0, .88)), t); const r = tint < .8 ? 1 : .4, q = front ? z*.9 + t*70 - 34 : ((x + t*95) % 210 + 210) % 210 - 120; 
    if (front ? q > 30 && q < 78 : q > 0 && q < 46) c = mix(c, [176,206,222], .34*r); else if (front ? q > 88 && q < 98 : q > 58 && q < 68) c = mix(c, [176,206,222], .26*r); return t > .80 && !front ? mix(c, [150,182,200], .22*r) : c; };
  const smooth = t => { t = clampN(t, 0, 1); return t*t*(3-2*t); };
  const paint = (x, y, z, N, R) => { let f; const up = N[1], sy = T(s,"sh",x);
    if (s.pro){ const az = Math.abs(z), sh = az / T(s,"hw",x);
      if (up > .55 && y > sy + 20) f = 2.0 + 1.1*smooth((g ? (g.rs + 60 - x) / 170 : 0)) - .9*Math.exp(-Math.pow((z - 62 + (x-400)*.05) / 17, 2)) + (z < -40 ? .4 : 0);
      else if (up > .55){ const u = x + z*.62; f = 2.35 - 1.5*Math.exp(-Math.pow((u - 905) / 30, 2)) - .7*Math.exp(-Math.pow((u - 838) / 13, 2)) + (s.cowl && x > s.cowl - 10 ? 1.3*(1 - smooth((x - s.cowl) / 75)) : 0) + Math.max(0, N[0])*.9 + Math.max(0, -N[0])*1.4 + (sh > .84 ? -.9 : sh > .74 ? .45 : 0); }
      else if (y > sy + 6) f = 2.3 + Math.max(0, .5-up)*1.6 + (N[0] > .3 ? .4 : 0) + (N[0] < -.3 ? .6 : 0);
      else { const cy = T(s,"crease",x), h = sy - s.sill, near = i => Math.exp(-Math.pow((x - s.ax[i]) / 105, 2)), wave = .075*(near(0) + near(1)) - .03*Math.sin((x-300)/64), t = (sy-y) / h, tc = (sy-cy) / h, hz = tc + .05 - wave;
        if (t < .045 + ln/h) f = .7; else if (t < hz) f = 1.75 + 1.15*smooth((t-.05) / Math.max(.06, hz-.05)) - .55*(near(0) + near(1))*smooth(1 - Math.abs(t-.2)*6);      /* sky */
        else if (t < hz + .12) f = (s.sharp ? 5.9 : 5.35) - .5*smooth((t-hz) / .12); else f = 4.75 - 1.35*smooth((t-hz-.12) / Math.max(.1, .92-hz-.12)) + (t > .9 ? 1.4 : 0);              /* dark skyline, then the road getting lighter */
        if (Math.abs(t - tc) < ln*1.1/h) f = Math.min(f, 1.5);
        for (const i of [0, 1]){ const E = i ? s.archF : s.archR, d = hyp((x-s.ax[i])/E[0], (y-p3R(s, x))/E[1]); if (d > 1 && d < 1.3 && y > p3R(s, x)*.8) f += d < 1.09 ? -1.3*(y > p3R(s, x) + E[1]*.3 ? 1 : .3) : .9*(1.3-d)/.21; }
        f += N[0] > .3 ? .45 : N[0] < -.3 ? .8 : 0; }
      return R ? tone(R, f) : look(clampN(f, .4, 6.6), x, y, z, N, 1); }
    if (s.hd){ const az = Math.abs(z);
      if (up > .55 && y > sy + 20) f = 2.1 + .9*smooth((g ? (g.rs + 40 - x) / 160 : 0)) + (z < -20 ? .3 : 0);                                      /* roof */
      else if (up > .55){ const u = (x + z*.9 - 560) / 420, sheen = Math.exp(-Math.pow((u - .55) * 5, 2)); f = 2.75 - sheen*1.15 + Math.max(0, -N[0])*1.4 + (s.cowl && x < s.cowl + 60 && x > s.cowl ? .6 : 0) + (az > T(s,"hw",x)*.80 ? -.55 : 0); }
      else if (y > sy + 6) f = 2.5 + Math.max(0, .5-up)*1.3 + (N[0] > .3 ? .4 : 0) + (N[0] < -.3 ? .5 : 0);
      else { const cy = T(s,"crease",x), h = sy - s.sill, t = (sy-y) / h, tc = (sy-cy) / h, q = 1 + .5*Math.sin((x-120)/118); 
        if (y >= cy) f = t < .07 ? 1.15 : 2.3 + 1.25*smooth((t-.07) / Math.max(.05, tc-.07)) - .75*Math.exp(-Math.pow((t - .20 - .05*q) / .055, 2)) + (up > .2 ? -(up-.2)*1.2 : 0);      /* sky, with one clean reflection */
        else { const e = (cy-y) / Math.max(20, cy - s.sill); f = e < .06 + ln/40 ? 2.0 : 4.15 + .75*smooth(e*1.6) - 1.0*smooth((e-.62)*2.6); }                                      /* road, lighter again near the sill */
        for (const i of [0, 1]){ const E = i ? s.archF : s.archR, d = hyp((x-s.ax[i])/E[0], (y-p3R(s, x))/E[1]); if (d > 1 && d < 1.34 && y > p3R(s, x)*.8) f += d < 1.10 ? -.9*(y > p3R(s, x) + E[1]*.5 ? 1 : .2) : 1.1*(1.34-d)/.24; }   /* the lip of each arch catches light, the panel behind it falls away */
        f += N[0] > .3 ? .35 : 0; }
      return R ? tone(R, f) : look(f, x, y, z, N, 1); }
    if (up > .55) f = 2.75 - (up-.55)*1.1 + Math.max(0,-N[0])*1.2 - Math.max(0,N[0])*.6 + .25*Math.sin(z/46+1);
    else if (y > sy + 6) f = 2.3 + (s.cab ? Math.max(0, .5-up)*1.7 : 0) + (N[0] > .3 ? .5 : 0);
    else { const cy = T(s,"crease",x), t = (sy-y) / (sy-s.sill); f = up > .12 ? 1.5+(.55-up)*2.4 : up > -.02 ? 2.7+t : 4.6+Math.min(1,-up*6)*.9; if (y < cy) f = Math.max(f, y > cy-px*1.1 ? 2.4 : 3.55+(cy-y)/(cy-s.sill)*1.7); f += N[0] > .3 ? .5 : 0; }
    return R ? tone(R, f) : look(f, x, y, z, N, 1); };
  const A = { colour:color, P, look, px, ln, paint, tone, hex, mix, CH, BLK, LAMP, inPoly, distPoly, lampAt, gl, o, s };
  o.isPane = () => pane; o.zero = () => { pane = 0; }; const dress = p3Tail(s, o), all = !dress ? skin : (part, p, N) => dress(skin(part, p, N), part, p); return !o.hurt ? all : P3D.dress(s, o.hurt, px, (part, p, N) => { pane = 0; return all(part, p, N); }, () => pane, o.kit);
  function skin(part, p, N){ const x = p[0], y = p[1], z = p[2], az = Math.abs(z), lit = 3 - N[1]*2.2 - N[0]*.8 + (N[2] < 0 ? .8 : 0);
    if (part === "body" || part === "front" || part === "rear"){
      if (s.skin){ const c = s.skin(x, y, z, N, A, part); if (c !== undefined) return c; }
      if (part === "front"){ if (s.faceHD){ const c = s.faceHD(x, y, z, A, N); if (c) return c; } return s.face(x, y, z, A, N); }
      if (part === "rear"){ const e = az / T(s,"hw",4); return y > s.tail.y0 && y < s.tail.y1 && e > .42 && e < .90 ? y > (s.tail.y0+s.tail.y1)/2 ? LAMP.red : LAMP.red2 : look(4.6, x, y, z, N); }
      if (N[1] > .3 || az > T(s,"hw",x)*.3) for (const L of s.lamps) if (L.plan ? N[1] > .25 : N[1] < .8){ const c = lampAt(L, x, L.plan ? az : y, ln, s.hd); if (c) return c === LAMP.on && o.lampCol ? hex(o.lampCol) : c; }
      if (N[1] > .5){ const sw = T(s,"hw",x)*.72; if (s.cowl){ if (x > s.cowl && x < s.cowl+12 && az < sw) return BLK[4]; if (Math.abs(az-sw) < ln && x > s.cowl) return look(5.4, x, y, z, N); } if (s.deck > 0 && Math.abs(x-s.deck) < ln && az < sw) return look(5.4, x, y, z, N); return paint(x, y, z, N); }
      if (az > 60){ if (!s.noArch) for (let i = 0; i < s.ax.length; i++){ const e = i ? s.archF : s.archR, dx = (x-s.ax[i])/e[0], dy = (y-p3R(s, x))/e[1], d = hyp(dx, dy); if (d < 1) return y < p3R(s, x)*.9 && d > .985 ? null : BLK[7]; if (y > p3R(s, x)*.7){ if (d < 1+ln*2.6/e[0]) return s.archTrim ? CH[y > p3R(s, x)+20 ? 1 : 3] : s.clad ? BLK[2] : look(dy > .5 ? 1.6 : 2.8, x, y, z, N); if (s.clad && d < 1+s.clad/e[0]) return tone(BLK, 2.4-dy); if (d < 1+14/e[0] && y > p3R(s, x)) return look(3.4, x, y, z, N); } }
        if (s.clad && y < s.sill+s.clad*1.3) return tone(BLK, 2.6+(s.sill+s.clad-y)/s.clad);
        for (const q of s.lines) if (!far(q, x, y, ln) && distPoly(q, x, y, true) < ln*.9) return look(6, x, y, z, N);
        if (s.pro) for (const q of s.lines) if (!far(q, x - px*1.1, y, ln) && distPoly(q, x - px*1.1, y, true) < ln*.8) return look(1.7 + (y < T(s,"crease",x) ? 1.9 : 0), x, y, z, N);
        for (const D of s.handles) if (x > D[0] && x < D[0]+s.hl && y > D[1] && y < D[1]+Math.max(8, px*2)) return y > D[1]+Math.max(4, px) ? (s.chromeTrim ? CH[0] : look(1, x, y, z, N)) : BLK[3];
        for (const m of s.marks) if (x > m[0] && x < m[1] && y > m[2] && y < m[3]) return m[4] === "vent" ? BLK[(y/6|0)&1 ? 5 : 3] : hex(m[4]);
        if (y < s.sill+8) return s.rockerTrim ? CH[2] : look(6.2, x, y, z, N); }
      return paint(x, y, z, N); }
    if (part === "cab"){
      if (s.cabSkin){ const c = s.cabSkin(x, y, z, N, A); if (c !== undefined) return c; }
      if (x > g.ws-2 && (N[1] > .66 && N[0] > .1 || N[0] > .5)){ const t = (y-wsy[1])/(wsy[0]-wsy[1]), pil = g.wb + (g.wh - g.wb)*t; if (t > .05 && t < .93 && az < pil) return s.pro ? Math.abs(t - .075 - Math.max(0, 24 - Math.abs(Math.abs(z - 26) - 34))*.0016) < .016 ? BLK[6] : see(1, t, 0, x, z) : gl(t*.95, 0, z*.8 + 60); if (az < pil+6 && t > 0 && t < .93+px*.012) return s.chromeTrim ? CH[2] : BLK[3]; }
      if (x < g.rs+2 && (N[0] < -.35)){ const t = (y-rsy[1])/(rsy[0]-rsy[1]); if (t > .12 && t < .92 && az < g.wh) return gl(t, x, z); }
      if (N[1] < .66 && az > g.w0*.35){ for (const q of s.glass) if (!far(q, x, y, 0) && inPoly(q, x, y)){ const d = distPoly(q, x, y); if (d < ln*1.1) return s.chromeTrim ? CH[2] : BLK[5]; const t = (y-q.y0)/(q.y1-q.y0); if (s.pro) return see(0, t, 0, x, z); if (z > 0 && t < .46 && Math.abs(x-s.seat) < s.hl*.75 || z > 0 && t < .72 && t > .5 && Math.abs(x-s.seat) < s.hl*.45 && tint < .7) return mix(BLK[5], gl(t, x, 0), tint > .6 ? .5 : .15); return gl(t*.85, x, 40); }
        for (const q of s.glass) if (!far(q, x, y, ln*1.3) && distPoly(q, x, y) < ln*1.2) return s.chromeTrim ? CH[1] : BLK[5];
        for (const q of s.lines) if (!far(q, x, y, ln) && y > T(s,"sh",x)-6 && distPoly(q, x, y, true) < ln*.8) return look(6, x, y, z, N); }
      return paint(x, y, z, N); }
    if (part === "tyre") return N[2] > .7 ? BLK[5] : tone(BLK, 4.2-N[1]*1.4-N[0]*.6);
    if (part === "under") return BLK[7];
    if (part === "pipe") return tone(CH, N[1] > .75 ? 1.6 : N[1] > .35 ? .2 : N[1] > .05 ? 2.6 : N[1] > -.35 ? 5.4 : N[1] > -.7 ? 3.2 : 5);
    if (part === "pipeEnd") return BLK[6]; if (part.endsWith("End")) part = part.slice(0, -3);   /* lamp ends */
    if (part === "brace") return tone(CH, lit);
    if (part === "chrome" && s.hd) return tone(CH, N[1] > .5 ? .3 : N[1] > .15 ? 1 : N[1] > -.05 ? 5.2 : N[1] > -.4 ? 3.2 : 5.6);
    if (part === "chrome") return tone(CH, N[1] > .5 ? .5 : N[1] > .1 ? 1.2 : N[1] > -.25 ? 3.4-(az%90 < 26 ? 1 : 0) : 5.2);
    if (part === "black") return tone(BLK, lit);
    if (part === "steel") return tone(CH, lit);
    if (part === "paint") return look(lit+.6, x, y, z, N);
    if (part === "flare") return look(clampN(3.3 - N[1]*2.1 + (Math.abs(N[2]) < .35 ? .5 : 0) + (y < p3R(s, x) ? .9 : 0), .8, 6), x, y, -1e3, N, 1);
    if (part === "panel") return paint(x, y, z, N);
    if (part === "scoop") return N[0] > .8 ? BLK[6] : paint(x, y, 0, N);
    if (part === "glass") return gl(clampN((y-g.belt)/70, 0, 1), x, z);
    if (part === "trim") return look.trim(lit+.4, x, y, z);
    if (part === "lampw") return N[0] > .5 ? LAMP.on : BLK[3];
    if (part[0] === "#") return tone(ramp(part), lit+.3);
    if (s.parts3 && s.parts3[part]) return s.parts3[part](x, y, z, N, A);
    return paint(x, y, z, N); } }
/* tail lights in another color, behind dark glass, or with a bar of light across the tail. Works on the reds of a finished dot, so it fits every body */
const REDS = [LAMP.red, LAMP.red2, hex("#c8261e")], same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
function p3Tail(s, o){
  if (!o.tailCol && !o.tailFx) return null; const smoke = /smoke|dark/.test(o.tailFx || ""), bar = /bar|dark/.test(o.tailFx || ""), C = hex(o.tailCol || "#d8302a"), a = smoke ? mix(C, [14,16,20], .58) : C, b = smoke ? mix(C, [10,12,16], .78) : mix(C, [20,8,12], .38), on = mix(C, [255,255,255], .18), mid = (s.tail.y0 + s.tail.y1) / 2;
  return (c, part, p) => { if (!c || p[0] > 150) return c; const body = part === "rear" || part === "body";
    if (bar && body && p[0] < 64 && Math.abs(p[1] - mid) < 7 && (part === "rear" || Math.abs(p[2]) > 60)) return Math.abs(p[1] - mid) < 4.5 ? on : BLK[5];
    return c.length && same(c, REDS[0]) || same(c, REDS[2]) ? a : same(c, REDS[1]) ? b : c; };
}
return { hyp, far, shader, mud, cabW, tools:(M, s) => ({ M, s, box:(...a) => box(M, ...a), prism:(...a) => prism(M, ...a), cyl:(...a) => cyl(M, ...a), rod:(...a) => rod(M, ...a), tube:(...a) => tube(M, ...a), arc:(...a) => arc(M, ...a), loft:(...a) => loft(M, ...a), quad:(...a) => quad(M, ...a) }), render, slices, build, view, lerpT, T, surf, tone, ramp, hex, mix, nz, hs, CH, BLK, LAMP, inPoly, distPoly, lampAt, clampN, clear:() => { MESH.clear(); P3D.clear(); } };
})();
