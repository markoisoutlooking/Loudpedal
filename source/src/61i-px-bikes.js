/* ================================================================
   MOTORCYCLES. The one drawing of each bike makes every picture of it:
     on the road   a side view in loose parts, each painted once and then only moved: wheels, fork, rear arm, engine,
                   bags, body, and every limb of the rider. move() works the springs, road() hangs the parts on them
     turned        the same drawing given its thickness, for a slide, the way out of a place, the dealer, the mirror, the map and a fall.
                   On the road its wheels are left open and the live ones turn in them
   Metres, x forward from the rear axle, y up from the road, z towards the player. We see the right side.
   The rest of the game asks for a bike like for any car: pxCar(), P3.render(), pxSolidBox().
   ================================================================ */
const BIKES = (() => {
const hex = s => [1,3,5].map(i => parseInt(s.substr(i, 2), 16)), INK = [11,13,17], MUD = [104,82,54];
const STEEL = ["#eef3f7","#bcc7d2","#8793a0","#56606d","#2f3743"], CHROME = ["#ffffff","#d5e3ef","#8fa3b5","#e6e0d4","#5a6470","#2b313b"], DARK = ["#4c5562","#343b46","#23282f","#15181d"], BLACK = ["#3a414c","#23272f","#15181d","#0c0e12"], TIRE = ["#4a515d","#2b3038","#1a1d23","#0e1014"], LEATHER = ["#6a4630","#4c3020","#352114","#20130b"];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), str = c => "#" + c.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
const ramps = new Map();
/* the paint in five steps, light to dark */
function ramp(col, finish){ const id = col + finish; let r = ramps.get(id); if (!r){ const c = hex(col), hi = finish === "matte" || finish === "satin" ? .16 : finish === "chrome" ? .62 : .34; ramps.set(id, r = [mix(c, [255,255,255], hi), c, mix(c, [8,8,20], .22), mix(c, [8,8,20], .44), mix(c, [8,8,20], .66)].map(str)); } return r; }
/* k = dots per metre; w, h, ox, gy = the sheet; only = paint just the shapes of this part; vox = keep the thickness instead; os = dots to a screen pixel */
function Sheet(w, h, k, ox, gy, only, vox, os = 1){
  const D = vox ? null : new Uint8ClampedArray(w * h * 4), V = vox ? { p:[], c:[], t:{ p:[], c:[] } } : null, top = vox ? new Float32Array(w * h) : null; const thin = 1.5 * os / k; let soft = 0, zf = null, zc = 0, zh = .1, both = 0, skin = 0, sp = "main", nth = 0;
  const put = (x, y, c) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; if (soft && skin && !D[i+3]) return; D[i] = c[0]; D[i+1] = c[1]; D[i+2] = c[2]; D[i+3] = 255; };
  const P0 = p => [ox + p[0] * k, gy - p[1] * k], off = () => only && sp !== only;
  /* thickness: every dot of a shape gets its front, its back and the edge between it and its neighbours */
  function thick(list, x0, y0, W, Hh){
    const at = (x, y) => { const i = (y - y0) * W + x - x0; return x < x0 || y < y0 || x >= x0 + W ? 0 : Hh[i] || 0; }, st = 1 / k, T = sp === "turn" ? V.t : V, one = (X, Y, z, c, f) => { T.p.push(X, Y, z); T.c.push(c[0] * f, c[1] * f, c[2] * f); }; nth++;
    for (const [x, y, c, edge] of list){ if (x < 0 || y < 0 || x >= w || y >= h) continue; const X = (x + .5 - ox) / k, Y = (gy - y - .5) / k, i = y * w + x, e = nth * 2e-5;
      if (skin){ const z = top[i] + .003 + (soft ? e : 0); one(X, Y, z, c, 1); if (soft){ const lo = Math.max(z - .07, Math.min(top[i-1] || 0, top[i+1] || 0, top[i-w] || 0, top[i+w] || 0)); for (let q = z - st; q > lo; q -= st){ one(X, Y, q, c, 1); if (both || !zc) one(X, Y, -q, c, 1); } } if (both || !zc) one(X, Y, -z, c, 1); continue; }
      const H = at(x, y), n = [at(x, y - 1), at(x, y + 1), at(x - 1, y), at(x + 1, y)], lo = Math.min(...n), f = n[0] === lo ? 1.06 : .84;
      const mid = zf ? zf(X, Y) : zc; for (const m of both ? [1, -1] : [1]) for (const s of [1, -1]){ one(X, Y, m * mid + s * (H + e), H < zh * .7 && edge || c, 1); for (let z = H - st; z > lo; z -= st) one(X, Y, m * mid + s * z, edge || c, f); }
      top[i] = Math.max(top[i], mid + H + e); }
  }
  const smooth = (p, n = 8) => { const o = [], N = p.length; for (let i = 0; i < N; i++){ const a = p[(i+N-1)%N], b = p[i], c = p[(i+1)%N], d = p[(i+2)%N]; for (let j = 0; j < n; j++){ const t = j / n, f = q => .5 * (2*b[q] + (c[q]-a[q])*t + (2*a[q]-5*b[q]+4*c[q]-d[q])*t*t + (3*b[q]-a[q]-3*c[q]+d[q])*t*t*t); o.push([f(0), f(1)]); } } return o; };
  function poly(pts, cols, o = {}){
    if (off()) return; if (o.curve) pts = smooth(pts); const P = pts.map(P0), R = cols.map(hex), n = P.length; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of P){ a0 = Math.min(a0, p[0]); a1 = Math.max(a1, p[0]); b0 = Math.min(b0, p[1]); b1 = Math.max(b1, p[1]); }
    const x0 = Math.floor(a0), x1 = Math.ceil(a1), y0 = Math.floor(b0), y1 = Math.ceil(b1), W = x1 - x0 + 3, M = new Uint8Array(W * (y1 - y0 + 3)), at = (x, y) => M[(y - y0 + 1) * W + x - x0 + 1], X = [];
    for (let y = y0; y <= y1; y++){ const Y = y + .5; X.length = 0; for (let i = 0, j = n - 1; i < n; j = i++){ const a = P[i], b = P[j]; if ((a[1] > Y) !== (b[1] > Y)) X.push((b[0]-a[0]) * (Y-a[1]) / (b[1]-a[1]) + a[0]); } X.sort((p, q) => p - q);
      for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.max(x0, Math.ceil(X[i] - .5)); x + .5 < X[i+1]; x++) M[(y - y0 + 1) * W + x - x0 + 1] = 1; }
    const list = vox && [], Hh = vox && new Float32Array(W * (y1 - y0 + 3));
    for (let x = x0; x <= x1; x++){ let a = -1e9, b = 0; for (let y = y0; y <= y1; y++) if (at(x, y)){ if (a < -1e8) a = y; b = y; } if (a < -1e8) continue;
      for (let y = a; y <= b; y++) if (at(x, y)){ const u = (y - a + .5) / (b - a + 1); let t = u; if (o.tilt) t += (x - (x0 + x1) / 2) / (x1 - x0 + 1) * o.tilt; let i = clamp(Math.floor(t * R.length), 0, R.length - 1), f = 0; if (soft){ const q = clamp(t * R.length - .5, 0, R.length - 1); i = Math.min(R.length - 2, Math.floor(q)); f = q - i; if (R.length < 2) i = f = 0; }
        if (!o.plain){ if (!at(x, y - 1)){ i = Math.max(0, i - 1); f = 0; } if (!at(x, y + 1)){ i = R.length - 1; f = 0; } }
        const C = f ? mix(R[i], R[i + 1], f) : R[i]; if (vox){ list.push([x, y, C]); Hh[(y - y0 + 1) * W + x - x0 + 1] = zh * (zh > .05 ? Math.sqrt(1 - Math.pow(2 * u - 1, 2) * .7) : 1); } else put(x, y, C); } }
    if (vox) thick(list, x0 - 1, y0 - 1, W, Hh);
  }
  const tube = (a, b, t, r, o) => { const dx = b[0]-a[0], dy = b[1]-a[1], l = Math.hypot(dx, dy) || 1, q = Math.max(t, thin) / 2, nx = -dy/l*q, ny = dx/l*q; poly([[a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny],[b[0]-nx,b[1]-ny],[a[0]-nx,a[1]-ny]], r, o); };
  /* a bent pipe: shaded across the pipe, not down the screen */
  function path(p, t, r){ const q = Math.max(t, thin) / 2, a = [], b = []; p.forEach((c, i) => { const u = p[Math.max(0, i-1)], v = p[Math.min(p.length-1, i+1)], l = Math.hypot(v[0]-u[0], v[1]-u[1]), nx = -(v[1]-u[1])/l*q, ny = (v[0]-u[0])/l*q; a.push([c[0]+nx, c[1]+ny]); b.unshift([c[0]-nx, c[1]-ny]); });
    poly(a.concat(b), [r[Math.floor(r.length / 2)]], { plain:1 }); const was = skin, edge = (f, w, col) => { const e = a.map((c, i) => { const d = b[b.length-1-i]; return [[c[0]+(d[0]-c[0])*f, c[1]+(d[1]-c[1])*f], [c[0]+(d[0]-c[0])*(f+w), c[1]+(d[1]-c[1])*(f+w)]]; }); poly(e.map(x => x[0]).concat(e.map(x => x[1]).reverse()), [col], { plain:1 }); };
    if (t * k > 3.5 * os && soft){ skin = 1; const n = Math.min(14, Math.ceil(t * k / os)), R = r.map(hex); for (let i = 0; i < n; i++){ const u = (i + .5) / n * r.length - .5, j = clamp(Math.floor(u), 0, r.length - 1); edge(i / n, 1 / n + .02, str(mix(R[j], R[Math.min(r.length - 1, j + 1)], clamp(u - j, 0, 1)))); } skin = was; } else if (t * k > 3.5 * os){ skin = 1; edge(0, .3, r[0]); edge(.72, .28, r[r.length-1]); skin = was; } }
  const bez = (a, b, c, d, n = 14) => { const o = []; for (let i = 0; i <= n; i++){ const t = i/n, u = 1-t; o.push([0,1].map(q => u*u*u*a[q]+3*u*u*t*b[q]+3*u*t*t*c[q]+t*t*t*d[q])); } return o; };
  function disc(c, r, cols, o = {}){ if (off()) return; const R = cols.map(hex), [cx, cy] = P0(c), q = Math.max(r * k, .7 * os), x0 = Math.floor(cx - q), y0 = Math.floor(cy - q), W = Math.ceil(q * 2) + 4, list = vox && [], Hh = vox && new Float32Array(W * W);
    for (let y = y0; y <= cy + q; y++) for (let x = x0; x <= cx + q; x++){ const dx = x + .5 - cx, dy = y + .5 - cy, d = Math.hypot(dx, dy); if (d > q || o.hole && d < o.hole * k) continue; const t = (dx * .45 + dy * .85) / q * .5 + .5, sq = clamp(t * R.length - .5, 0, R.length - 1), si = Math.floor(sq), col = soft && R[si + 1] ? mix(R[si], R[si + 1], sq - si) : R[clamp(Math.floor(t * R.length), 0, R.length - 1)];
      if (vox){ list.push([x, y, col]); Hh[(y - y0 + 1) * W + x - x0 + 1] = o.round ? zh * Math.sqrt(Math.max(.04, 1 - Math.pow((d - o.hole * k) / (q - o.hole * k), 2.4))) : zh; } else put(x, y, col); }
    if (vox) thick(list, x0 - 1, y0 - 1, W, Hh); }
  /* a finished picture the size of the sheet, one part of the rider */
  function stamp(cv){ const d = cv.getContext("2d").getImageData(0, 0, w, h).data, list = [], Hh = vox && new Float32Array((w + 2) * (h + 2)); for (let y = 0; y < h; y++) for (let x = 0, a = -1, b; x < w; x++){ const i = (y * w + x) * 4; if (d[i+3] < 110){ a = -1; continue; } const c = [d[i], d[i+1], d[i+2]]; if (!vox){ put(x, y, c); continue; } if (a < 0) for (a = b = x; b + 1 < w && d[(y * w + b + 1) * 4 + 3] >= 110; b++); const n = b - a + 1, u = (x - a + .5) / n * 2 - 1, j = (y * w + clamp(x, a + Math.min(n >> 1, Math.ceil(n * .16)), b - Math.min(n >> 1, Math.ceil(n * .16)))) * 4; list.push([x, y, c, d.subarray(j, j + 3)]); let v = 0; for (const R = Math.ceil(zh * .75 * k); v < R && y - v > 0 && d[((y - v - 1) * w + x) * 4 + 3] >= 110; v++); const up = clamp(v / (zh * .75 * k), .08, 1), j2 = up < .5 ? ((y + Math.ceil(zh * .3 * k)) * w + x) * 4 : j; if (j2 !== j && d[j2 + 3] > 110) list[list.length - 1][3] = d.subarray(j2, j2 + 3); Hh[(y + 1) * (w + 2) + x + 1] = zh * Math.sqrt((1 - u * u * .96) * (1 - (1 - up) * (1 - up))); }      /* a body is round, not a plank. Its edge takes the color a little further in, not the dark line round it */
    if (vox && list.length) thick(list, -1, -1, w + 2, Hh); }
  /* mud from the wheels up */
  function finish(dirt){
    if (dirt > .05) for (let y = 0; y < h; y++){ const m = (gy - y) / k; if (m > 1) continue; for (let x = 0; x < w; x++){ const i = (y * w + x) * 4; if (D[i+3] && pxHash(Math.floor(x / os) * 7.3 + Math.floor(y / os) * 131.7) < dirt * (1.05 - m * .8)) for (let q = 0; q < 3; q++) D[i+q] += (MUD[q] * (.7 + .3 * D[i+q] / 255) - D[i+q]) * .72; } }
    return cut(D, w, h, k, ox, gy, os); }
  return { poly, tube, path, bez, disc, stamp, w, h, P0, ring:(c, r0, r1, r, o) => disc(c, r1, r, Object.assign({ hole:r0 }, o)), finish, V, k, vox,
    /* where the next shapes sit: middle, half the thickness, and on both sides of the bike */
    z(c, half, b, fn){ zf = fn || null; zc = c; zh = half; both = b || 0; skin = 0; return this; }, soft(v){ soft = v === undefined ? 1 : v; return this; }, skin(){ skin = 1; return this; }, part(v){ sp = v; return this; } };
}
/* a painted part, cut to size. The dark line all round is a picture of its own, so parts drawn together share one line. ox, oy: where [0, 0] of the part is in the picture */
function cut(D, w, h, K, ox, oy, os){
  let x0 = w, x1 = -1, y0 = h, y1 = -1; for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (D[i] > 109){ if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null; const e = os + 1, W = x1 - x0 + 1 + e * 2, H = y1 - y0 + 1 + e * 2, A = new Uint8ClampedArray(W * H * 4), I = new Uint8ClampedArray(W * H * 4);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++){ const i = (y * w + x) * 4; if (D[i+3] < 110) continue; const X = x - x0 + e, Y = y - y0 + e, t = (Y * W + X) * 4; A[t] = D[i]; A[t+1] = D[i+1]; A[t+2] = D[i+2]; A[t+3] = 255;
    for (let b = -os; b <= os; b++) for (let a = Math.abs(b) - os; a <= os - Math.abs(b); a++){ const q = ((Y + b) * W + X + a) * 4; I[q] = INK[0]; I[q+1] = INK[1]; I[q+2] = INK[2]; I[q+3] = 255; } }
  const [cv, ink] = [A, I].map(d => { const c = pxCanvas(W, H); c.getContext("2d").putImageData(new ImageData(d, W, H), 0, 0); return c; }); return { cv, ink, ox:ox - x0 + e, oy:oy - y0 + e, K };
}
/* two bones from a to b, bent to one side */
function joint(a, b, l1, l2, side){ const dx = b[0] - a[0], dy = b[1] - a[1], d = clamp(Math.hypot(dx, dy), .05, (l1 + l2) * .999), u = Math.atan2(dy, dx), q = Math.acos(clamp((l1*l1 + d*d - l2*l2) / (2 * l1 * d), -1, 1)); return [a[0] + Math.cos(u + side * q) * l1, a[1] + Math.sin(u + side * q) * l1]; }
/* the rider is the player's own person (DRIVER, 96h7b), dressed for this bike: helmet, gloves and leathers are painted on the pieces already. false until the pictures are here.
   J: hip, lean, near and far ankle, hand (and farHand), tip of the head, all in metres and radians */
const MAN = .0178;
const people = () => !!(window.DRIVER && DRIVER.id("foot"));
const who = style => { const id = people() ? DRIVER.id(style) : null; return id && FOLK.part(id, "torso") ? id : null; };
const man = () => people() ? "p" + DRIVER.rev : 0;      /* for the keys of kept pictures: another number after every change of the person */
const closed = style => DRIVER.lid(style) === "full";
/* the closed helmet as a round thing, for the turned pictures: in the person's own colors */
function lid(g, at, look){ const L = DRIVER.me.lid; helmet(g, ramp(L.c), [L.c2, L.c2], at, look, { dark:["#8fb7d6","#33485c","#1a2530"], clear:["#dcecf5","#9fb6c4","#6f8794"], gold:["#ffd98a","#c98a2a","#7a4a12"], blue:["#9fd4ff","#2f6fc0","#173f78"] }[L.visor]); }
/* which piece goes where, back to front: [side: -1 far, 0 middle, 1 near; half as thick; the pieces: name, joint, turn] */
function puppet(J){
  const u = p => [p[0] / MAN, p[1] / MAN], hip = u(J.hip), R = SHOP_ROOM.rig(hip, J.lean, J.breath || 0), down = (p, q) => Math.atan2(-(q[0] - p[0]), -(q[1] - p[1])), nk = R.T([1, 29.6]);
  const leg = (h, f, toe) => { const k = joint(h, f, 23.4, 22.6, 1); return [["boot", f, toe], ["thigh", h, down(h, k)], ["shin", k, down(k, f)]]; }, arm = (s, h) => { const e = joint(s, h, 15.2, 13, -1); return [["upper", s, down(s, e)], ["fist", e, down(e, h)]]; };
  return { neck:[nk[0] * MAN, nk[1] * MAN], back:R.T([-6, 5]).map(v => v * MAN), list:[[-1, .05, arm(R.shF, u(J.farHand || J.hand))], [-1, .06, leg([hip[0] + 1.6, hip[1] - 1], u(J.far), J.farToe === undefined ? J.toe || 0 : J.farToe)], [0, .15, [["hip", [hip[0] + .4, hip[1] - 1], J.lean * .5]]], [1, .065, leg([hip[0] - .8, hip[1] - 1], u(J.near), J.toe || 0)], [0, .115, [["head", nk, J.tip]]], [0, .19, [["torso", R.T([0, .4]), J.lean]]], [1, .055, arm(R.shN, u(J.hand))]] };
}
/* one piece of the rider. The people of this game stand and walk, so the piece with the belt ends in the tops of two legs that hang down. On a seat that looks like a leg cut off: here it is rounded into a behind, for any clothes */
function bit(c, id, n, p, r, dark){ c.save(); c.translate(p[0], -p[1]); c.rotate(r); c.scale(n === "head" ? 1 : FOLK.size(id)[0], 1); FOLK.piece(c, id, n, [0, 0], 0, dark, true); c.restore(); if (n !== "hip") return; c.save(); c.translate(p[0], -p[1]); c.rotate(r); c.globalCompositeOperation = "destination-in"; c.beginPath(); c.rect(-12, -6, 24, 8.4); c.arc(-1, 2.4, 6.7, 0, 6.2832); c.fill(); c.restore(); }
/* the rider painted into a sheet: for the turned pictures and the fall. Gives back where a point of the head is */
const EYE = [7.7, 7.6];      /* on the head piece, in its own dots */
function mans(g, style, J){
  const id = who(style); if (!id) return null; const M = puppet(J), O = g.P0([0, 0]), q = MAN * g.k;
  M.list.forEach(([side, half, l], n) => { if (n === 4 && g.vox && closed(style)) return;      /* a closed helmet hides the head, from behind too */ const cv = pxCanvas(g.w, g.h), c = cv.getContext("2d", { willReadFrequently:true }); c.setTransform(q, 0, 0, q, O[0], O[1]); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; for (const [a, p, r] of l) bit(c, id, a, p, r, side < 0); const arm = n === 0 || n === 6, a = arm && l[0][1].map(v => v * MAN), b = arm && (n ? J.hand : J.farHand || J.hand), L = arm && Math.max(.01, Math.hypot(b[0] - a[0], b[1] - a[1]) ** 2); g.z(side * (arm ? J.arms : .17), half, 0, arm ? (x, y) => side * (.185 + (J.arms - .185) * clamp(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / L, 0, 1)) : null).stamp(cv); });
  const s = Math.sin(J.tip), c = Math.cos(J.tip), at = (x, y) => [M.neck[0] + (x * c + y * s) * MAN, M.neck[1] + (-x * s + y * c) * MAN];
  if (g.vox && !closed(style)){ g.z(.036, .012, 1).disc(at(EYE[0], EYE[1]), .0085, ["#f2efe8"]); g.z(.034, .007, 1).disc(at(EYE[0] + .35, EYE[1] - .05), .0065, ["#1c1712"]); g.z(.037, .017, 1).tube(at(EYE[0] - .3, EYE[1] + 1.0), at(EYE[0] + .4, EYE[1] + .9), .007, ["#2a1d14"], { plain:1 }); }
  return at;
}
const lp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], turnBy = (p, c, a) => { const s = Math.sin(a), q = Math.cos(a), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * q - y * s, c[1] + x * s + y * q]; };
function limb(g, a, b, t0, t1, r){ const dx = b[0]-a[0], dy = b[1]-a[1], l = Math.hypot(dx, dy) || 1, nx = -dy/l, ny = dx/l; g.poly([[a[0]+nx*t0/2,a[1]+ny*t0/2],[b[0]+nx*t1/2,b[1]+ny*t1/2],[b[0]-nx*t1/2,b[1]-ny*t1/2],[a[0]-nx*t0/2,a[1]-ny*t0/2]], r); }
function rotor(g, c, r, f){ g.ring(c, r * .62, r, ["#dfe6ec","#a7b1bc","#717c89"]); g.skin(); for (let i = 0; i < 15; i++){ const a = i / 15 * 6.2832 + f; g.disc([c[0] + Math.cos(a) * r * .82, c[1] + Math.sin(a) * r * .82], .006, ["#4a525d"]); } }
/* what shows that a tire turns: the blocks of its tread and, on a race tire, the maker's name on its side */
function tread(g, c, r, f, n, name){ const at = (a, q) => [c[0] + Math.cos(a) * r * q, c[1] + Math.sin(a) * r * q]; g.part("turn").skin(); for (let i = 0; i < n; i++){ const a = i / n * 6.2832 + f; g.tube(at(a, .93), at(a + .05, 1), .012, ["#353c47"], { plain:1 }); }
  if (name) for (let i = 0; i < 12; i++) if (i % 6 < 4){ const a = i / 12 * 6.2832 + f; g.tube(at(a, .83), at(a + .28, .83), .013, ["#77808d"], { plain:1 }); } }
function hub(g, c, r, f){ g.ring(c, r * .3, r * .42, STEEL); for (let i = 0; i < 5; i++){ const a = i / 5 * 6.2832 + f; g.tube([c[0] + Math.cos(a) * r * .4, c[1] + Math.sin(a) * r * .4], [c[0] + Math.cos(a + .25) * r * .66, c[1] + Math.sin(a + .25) * r * .66], .012, ["#8793a0","#56606d"], { plain:1 }); } }

/* ---- the two bikes. wheel(), far(), body() and rider() each draw one layer ---- */
const KIND = {
superbike:{ rake:.42, pivot:[.54,.44], x0:-.325, len:2.04, A:[0,.325], B:[1.41,.305], spokes:5, tips:[[.03,.47,.15]], head:[1.45,.81], tail:[-.18,.98], indF:[1.30,.74], indR:[-.12,.90], seat:[.34,.90], half:.21, tall:1.42, tie:[[.17,.84], [1.23,.74]],
  wheel(g, i, f){ const c = i ? this.B : this.A, r = c[1]; g.part("hoop").z(0, i ? .06 : .092).ring(c, r * .70, r, TIRE, { round:1 }); g.skin().ring(c, r * .955, r, ["#1b1e24","#121419","#0c0e12"]); g.z(0, .05).ring(c, r * .66, r * .72, ["#f0b429","#c98a12","#8a5a08"]); tread(g, c, r, f, 14, 1);
    for (let n = 0; n < 5; n++) for (const s of [-.13, .13]){ const a = n * Math.PI * 2 / 5 + .3 + f; g.z(0, .02).tube([c[0] + Math.cos(a) * r * .1, c[1] + Math.sin(a) * r * .1], [c[0] + Math.cos(a + s) * r * .68, c[1] + Math.sin(a + s) * r * .68], .02, ["#e3a51f","#a87410"], { plain:1 }); }
    const d = i ? .165 : .11; g.z(.06, .004, i); rotor(g, c, d, f); g.z(.05, .012, 1); hub(g, c, d, f); },
  far(g){ g.part("back").tube([1.37, .33], [1.17, .86], .05, DARK); },
  body(g, P, d, o){ const W = ["#ffffff","#e6ebf0","#bcc6d0","#8a95a2"], A = this.A, B = this.B;
    g.part("arm").z(.12, .02, 1).poly([[-.05,.35],[.04,.39],[.30,.52],[.52,.50],[.58,.40],[.50,.33],[.25,.33],[.02,.285],[-.05,.30]], STEEL); g.skin().poly([[.22,.40],[.32,.46],[.46,.45],[.44,.38],[.26,.36]], BLACK); g.z(.13, .02, 1).disc(A, .035, STEEL); g.skin().disc(A, .016, BLACK);
    g.z(0, .10).poly([[-.10,.665],[.10,.675],[.30,.58],[.33,.53],[.10,.645],[-.09,.64]], BLACK);
    g.part("main").z(0, .14).poly([[.50,.32],[.52,.62],[.72,.70],[1.08,.70],[1.10,.30],[.95,.20],[.62,.20]], DARK);
    g.z(0, .17).poly([[.60,.36],[.62,.52],[.78,.56],[.86,.44],[.80,.30],[.68,.27]], ["#8b95a2","#69737f","#4a535f","#30363f"], { curve:1 }); g.z(.17, .02).disc([.73,.41], .068, ["#c3a25a","#9a7c3c","#6e5626"]); g.skin().ring([.73,.41], .05, .058, ["#5b471f"]); for (let i = 0; i < 6; i++){ const q = i * 1.047; g.disc([.73 + Math.cos(q) * .058, .41 + Math.sin(q) * .058], .007, ["#f0dca6"]); }
    g.z(0, .165).poly([[.80,.54],[.84,.66],[.95,.63],[.93,.50]], ["#8793a0","#5b6572","#363f4a"]); g.skin(); for (let i = 0; i < 4; i++) g.tube([.815 + i*.004,.545 + i*.026], [.93,.515 + i*.026], .008, ["#23282f"], { plain:1 }); g.z(0, .16).disc([.62,.30], .035, STEEL); g.z(.15, .01).path(g.bez([.56,.60],[.64,.64],[.70,.60],[.80,.62]), .014, ["#b3231b"]);
    g.z(0, .17).poly([[1.14,.90],[1.18,.80],[.98,.70],[.68,.55],[.62,.38],[.54,.38],[.54,.56],[.62,.68],[.92,.84]], STEEL); g.skin().poly([[.70,.61],[.92,.74],[.98,.74],[.94,.70],[.70,.57]], ["#56606d","#2f3743"], { plain:1 });
    g.z(0, .05).tube([.46,.62], [.50,.42], .05, ["#ffd96a","#e0a51c","#8a5a08"]); g.z(.17, .015, 1).tube([.44,.40], [.60,.44], .022, STEEL); g.z(.21, .03, 1).tube([.40,.385], [.49,.385], .02, BLACK);
    g.z(.10, .025).path(g.bez([.98,.30], [.92,.14], [.70,.14], [.50,.22]), .05, ["#e9c58d","#b98f5a","#7b6a64","#4a4a58"]);
    g.z(.17, .05).poly([[.48,.27],[.52,.19],[.20,.30],[.05,.42],[.08,.52],[.16,.51],[.30,.40]], ["#59616d","#3b424d","#262b33","#15181d"]); g.poly([[.05,.42],[.08,.52],[.045,.515],[.02,.43]], STEEL); g.skin().poly([[.30,.345],[.36,.32],[.33,.375],[.27,.415]], STEEL, { plain:1 });
    g.z(0, .17); if (d < 3){ g.poly([[1.13,.34],[1.12,.20],[1.02,.13],[.62,.125],[.50,.17],[.66,.25],[.86,.29],[1.00,.42]], P); g.skin().poly([[.60,.145],[1.0,.15],[1.07,.20],[.70,.20]], W, { plain:1 }); }
    if (d < 2){ g.z(0, .21).poly([[1.30,.86],[1.35,.72],[1.27,.58],[1.17,.45],[1.13,.33],[1.00,.36],[.93,.48],[.98,.60],[.90,.70],[.98,.83],[1.14,.92]], P, { tilt:-.25 }); g.skin().poly([[1.24,.66],[1.12,.50],[1.05,.50],[1.12,.62],[1.05,.70],[1.10,.72]], BLACK); g.tube([1.09,.68], [1.20,.61], .012, W, { plain:1 }); g.poly([[1.32,.80],[1.06,.80],[.94,.72],[.92,.70],[.97,.72],[1.10,.755],[1.33,.745]], W); }
    else { g.z(0, .15).poly([[1.10,.72],[1.20,.70],[1.17,.34],[1.09,.32]], ["#5b6572","#363f4a","#23282f"]); g.skin(); for (let i = 0; i < 6; i++) g.tube([1.10,.38 + i*.055], [1.18,.38 + i*.055], .008, ["#8793a0"], { plain:1 }); g.z(0, .20).poly([[1.30,.86],[1.35,.72],[1.24,.70],[1.17,.76],[1.06,.72],[1.04,.80],[1.14,.92]], P); }      /* side panel torn off: the radiator shows */
    g.part("low").z(.10, .02, 1).tube([1.425,.30], [1.335,.50], .045, STEEL); g.part("cap").z(.10, .025, 1).tube([1.378,.39], [1.27,.64], .058, ["#ffd96a","#e8ab1f","#b67a0e","#6d4705"]); g.part("low");      /* the thin leg slides up into the gold one */ g.z(.09, .035, 1).poly([[1.31,.40],[1.26,.44],[1.22,.36],[1.27,.32]], ["#ffd23f","#c98a12","#7a5205"]); g.z(.11, .03, 1).disc(B, .03, STEEL); g.skin().disc(B, .014, BLACK);
    g.z(0, .075).poly([[1.14,.52],[1.22,.61],[1.36,.655],[1.52,.625],[1.62,.55],[1.52,.595],[1.38,.62],[1.26,.565],[1.18,.48]], P);
    g.part("cap").z(0, .20).poly([[1.12,.95],[1.26,.97],[1.42,.88],[1.475,.80],[1.44,.74],[1.32,.70],[1.22,.78]], P); g.skin().poly([[1.36,.855],[1.44,.82],[1.462,.79],[1.40,.785],[1.33,.82]], d > 2 ? BLACK : ["#ffffff","#d9eefc","#7fa6c4"]); g.poly([[1.37,.76],[1.44,.765],[1.42,.735],[1.36,.725]], BLACK);
    g.z(0, .15).poly(d > 2 ? [[1.13,.99],[1.18,1.04],[1.36,.92],[1.24,.965],[1.08,.955]] : [[1.06,1.12],[1.13,1.12],[1.30,.985],[1.36,.92],[1.24,.965],[1.08,.955],[1.03,1.03]], ["#a9c4d6","#6f8da3","#3f566a","#25333f"]); if (d < 3) g.skin().tube([1.09,1.10], [1.28,.98], .012, ["#e8f5ff"], { plain:1 });
    g.z(.27, .03, 1); if (d < 1){ g.tube([1.22,.99], [1.15,1.07], .016, BLACK); g.z(.31, .06, 1).poly([[1.08,1.08],[1.17,1.12],[1.20,1.08],[1.12,1.05]], P); }
    g.z(.24, .10, 1).tube([1.13,.93], [1.00,.89], .032, BLACK); g.z(.27, .08, 1).tube([1.12,.945], [1.02,.955], .012, STEEL);
    g.part("main").z(0, .17).poly([[.62,.80],[.70,.93],[.84,1.005],[.98,1.0],[1.08,.93],[1.06,.83],[.90,.76],[.68,.72]], P, { curve:1 }); g.skin().poly([[.70,.86],[.86,.90],[1.02,.885],[1.05,.86],[.88,.865],[.70,.82]], W, { plain:1 }); g.z(0, .03).disc([.92,1.0], .03, STEEL);
    g.z(0, .14).poly([[.26,.86],[.34,.88],[.46,.83],[.62,.825],[.68,.78],[.66,.73],[.46,.74],[.30,.78]], BLACK);
    g.z(0, .12).poly([[-.20,1.00],[-.06,1.02],[.20,.95],[.33,.89],[.40,.80],[.50,.75],[.52,.69],[.34,.73],[.10,.86],[-.16,.96]], P); g.skin().poly([[.00,.965],[.22,.89],[.34,.80],[.42,.76],[.30,.785],[.10,.88]], W, { plain:1 }); g.z(0, .10).poly([[-.21,1.0],[-.15,1.005],[-.12,.965],[-.19,.965]], ["#ff8a78","#ff2a1c","#a80d0d"]);
    g.z(0, .02).tube([-.10,.93], [-.22,.76], .018, BLACK); g.z(0, .09).poly([[-.25,.77],[-.21,.80],[-.17,.70],[-.21,.68]], ["#f2f2ee","#c7c9c4"]);
    g.part("cap"); if (d) scrape(g, d, [[1.02,.52,1.16,.60],[.80,.90,.98,.93],[.20,.90,.36,.84],[.70,.17,.94,.19],[1.24,.86,1.38,.80]]);
    if (g.vox){ g.z(-.135, .012).path(g.bez([.02,.385],[.2,.41],[.4,.45],[.56,.45]), .018, ["#9aa5b0","#4a525d","#23282f"]); g.path(g.bez([.02,.27],[.2,.31],[.4,.35],[.56,.36]), .018, ["#9aa5b0","#4a525d","#23282f"]); } },
  /* tuck 0 sits up, 1 lies on the tank. down: the foot on the road */
  pose(o){ const t = clamp(o.tuck, 0, 1), d = o.down || 0; return { hip:[.38 - t * .03 + d * .02, .955 - d * .045], lean:.72 + t * .52, near:lp([.41 - Math.sin(d * 3.14) * .05, .465], [.44, .10], d), far:[.41, .465], hand:[1.055, .945], arms:.23, tip:.06 + t * .25, toe:d * .1 - .12 * (1 - d) }; },      /* the head stays up to look ahead */
  rider(g, P, o){ const J = this.pose(o), head = mans(g, "superbike", J);
    if (head){ if (g.vox && closed("superbike")) lid(g, head(2.4, 9.8), -J.tip); return; }
    this.stand(g, P, o); },
  stand(g, P, o){ g.part("main"); const S0 = ["#5a6270","#363c47","#22262e","#13161b"], W = ["#ffffff","#e6ebf0"], hip = [.36, .95], a = (.62 - o.tuck) * .52, T = p => turnBy(p, hip, a), sh = T([.86, 1.22]), hand = [1.07, .925], peg = [.50, .42], foot = lp(peg, [.52, .055], o.down), kn = joint(hip, foot, .455, .47, 1), hd = [sh[0] + .185 - Math.max(0, a) * .13, sh[1] + .07 + Math.max(0, a) * .10];
    g.z(.17, .065, 1); limb(g, [hip[0],hip[1]-.02], kn, .20, .15, S0); limb(g, kn, [foot[0]+.02, foot[1]+.08], .15, .10, S0); g.z(.18, .045, 1).poly([[-.04,.10],[.06,.10],[.10,0],[.16,-.04],[.14,-.075],[-.06,-.06]].map(p => [foot[0]+p[0], foot[1]+p[1]+.02]), BLACK); g.z(.20, .05, 1).disc(kn, .062, P);
    g.z(0, .20).poly([[.22,.92],[.26,1.06],[.48,1.24],[.76,1.33],[.94,1.27],[.92,1.12],[.70,1.05],[.52,.93],[.36,.86]].map((p, i) => i === 0 || i === 8 ? p : T(p)), S0, { curve:1 }); g.skin().poly([[.34,1.13],[.52,1.26],[.76,1.33],[.84,1.31],[.62,1.22],[.42,1.09]].map(T), P, { plain:1 });
    const el = joint(sh, hand, .26, .235, -1); g.z(.22, .05, 1); limb(g, sh, el, .13, .10, S0); limb(g, el, hand, .095, .07, S0); g.z(.24, .045, 1).disc(hand, .042, BLACK);
    helmet(g, P, W, hd, o.tuck * .12); } },
cruiser:{ rake:.58, pivot:[.42,.45], x0:-.40, len:2.42, A:[0,.325], B:[1.68,.335], spokes:20, tips:[[-.28,.18,.16],[-.24,.285,.16]], head:[1.53,.905], tail:[-.36,.58], indF:[1.40,.765], indR:[-.30,.50], seat:[.36,.72], half:.24, tall:1.60, tie:[[-.23,.63], [1.37,.80]],
  wheel(g, i, f){ const c = i ? this.B : this.A, r = c[1]; g.part("hoop").z(0, i ? .055 : .07).ring(c, r * .70, r, TIRE, { round:1 }); g.skin().ring(c, r * .74, r * .86, ["#f6f2e6","#e9e3d2","#cbc4b1"]); g.z(0, .04).ring(c, r * .64, r * .71, CHROME); tread(g, c, r, f, 16, 0);
    g.z(0, .02); for (let n = 0; n < 20; n++){ const a = n / 20 * 6.2832 + f, s = n % 2 ? .5 : -.5; g.tube([c[0] + Math.cos(a + s) * r * .13, c[1] + Math.sin(a + s) * r * .13], [c[0] + Math.cos(a) * r * .65, c[1] + Math.sin(a) * r * .65], n % 4 ? .004 : .018, [n % 4 ? "#7f8b98" : "#f4f8fb"], { plain:1 }); }      /* every fourth pair catches the light, so the eye can follow it round */
    const d = i ? .13 : .12; g.z(.05, .004, 0); rotor(g, c, d, f); g.z(.045, .012, 1); hub(g, c, d, f); },
  far(g){ g.part("back").tube([1.66,.36], [1.31,.98], .05, DARK); },
  body(g, P, d, o){ const CR = ["#f6e7c2","#d9bd7c","#a58646"], A = this.A, B = this.B, arch = (c, r0, r1, a0, a1, n) => { const r = [], q = []; for (let i = 0; i <= n; i++){ const a = a0 + i / n * a1; r.push([c[0] + Math.cos(a) * r1, c[1] + Math.sin(a) * r1]); q.unshift([c[0] + Math.cos(a) * r0, c[1] + Math.sin(a) * r0]); } return r.concat(q); };
    g.part("back").z(.10, .02, 1).path(g.bez([1.27,.86], [1.20,.45], [1.18,.20], [1.00,.20]), .04, BLACK); g.tube([1.02,.195], [.42,.20], .04, BLACK); g.tube([.42,.22], [.36,.62], .04, BLACK); g.z(0, .03).tube([1.27,.84], [.62,.70], .05, BLACK);
    g.part("arm").z(.11, .02, 1).tube([.44,.32], [0,.325], .05, BLACK); g.tube([.40,.58], [-.01,.36], .035, BLACK);
    g.part("eng").z(0, .13).poly([[.46,.27],[.46,.44],[.60,.50],[.66,.42],[.66,.24]], ["#b9c3cd","#8a95a1","#5d6773","#363d47"]); g.z(0, .14).poly([[.62,.24],[.62,.42],[.72,.50],[.88,.51],[.99,.43],[.99,.28],[.92,.215],[.70,.215]], STEEL, { curve:1 });
    for (const s of [1, -1]){ const a = Math.PI / 2 - s * .39, c = [.80, .36], e = [Math.cos(a), Math.sin(a)], n = [-e[1], e[0]], at = (u, v) => [c[0] + e[0]*u + n[0]*v, c[1] + e[1]*u + n[1]*v];
      g.z(0, .09).poly([at(.12,.068), at(.31,.068), at(.31,-.068), at(.12,-.068)], BLACK); g.z(0, .10); for (let u = .135; u < .31; u += .026) g.tube(at(u,.078), at(u,-.078), .011, ["#e4eaef","#9aa5b0"], { plain:1 });
      g.poly([at(.31,.075), at(.38,.066), at(.41,.04), at(.41,-.04), at(.38,-.066), at(.31,-.075)], CHROME); g.z(.11, .01).tube(at(.10,s*-.085), at(.33,s*-.075), .016, CHROME); }
    g.z(.13, .035).disc([.88,.345], .085, CHROME); g.skin().ring([.88,.345], .06, .066, ["#6b7683"]); for (let i = 0; i < 5; i++){ const a = i * 1.2566; g.disc([.88 + Math.cos(a) * .073, .345 + Math.sin(a) * .073], .006, ["#3a424d"]); }
    g.z(.14, .05).disc([.80,.565], .088, CHROME); g.skin().ring([.80,.565], .05, .056, ["#4a525d"]); g.disc([.80,.565], .035, P);
    g.z(0, .14).poly([[.40,.42],[.38,.60],[.56,.64],[.60,.52],[.56,.44]], CHROME, { curve:1 });
    g.z(.13, .022).path(g.bez([.98,.62], [1.12,.60], [1.12,.34], [.98,.29]), .045, CHROME); g.path(g.bez([.66,.63], [.58,.50], [.62,.36], [.66,.33]), .045, CHROME);
    g.z(.16, .024).tube([.99,.285], [.40,.215], .048, CHROME); g.tube([.67,.33], [.36,.30], .048, CHROME);
    g.z(.17, .04).poly([[.46,.265],[.46,.175],[-.26,.13],[-.30,.185],[-.24,.225]], CHROME); g.poly([[.42,.345],[.42,.262],[-.22,.238],[-.26,.285],[-.20,.325]], CHROME); g.skin().poly([[-.26,.133],[-.30,.185],[-.24,.222],[-.27,.18]], BLACK, { plain:1 });
    g.part("main").z(.23, .05, 1).poly([[.98,.30],[1.24,.33],[1.25,.30],[.98,.265]], BLACK); g.tube([1.22,.33], [1.31,.42], .018, CHROME);
    g.z(0, .09).poly(arch([0,.335], .325, .40, .55, 2.35, 14), P, { tilt:-.5 });
    g.z(.10, .015, 1).tube([.36,.64], [-.10,.60], .035, CHROME); g.z(0, .06).poly([[-.40,.60],[-.33,.63],[-.31,.55],[-.38,.53]], ["#ff8a78","#ff2a1c","#a80d0d"]); g.tube([-.33,.60], [-.30,.54], .02, CHROME);
    g.part("bag").z(.18, .07, 1).poly([[-.20,.585],[.22,.60],[.24,.42],[.18,.34],[-.14,.33],[-.21,.40]], LEATHER); g.z(.185, .075, 1).poly([[-.21,.60],[.23,.615],[.23,.50],[.02,.465],[-.20,.49]], LEATHER); g.skin(); for (const x of [-.10,.13]){ g.tube([x,.59], [x,.44], .022, ["#20130b"], { plain:1 }); g.disc([x,.47], .014, CHROME); }
    g.part("low").z(0, .075).poly(arch([B[0],B[1]+.005], .335, .395, .45, 2.2, 12), P, { tilt:.5 });
    g.z(.10, .03, 1).tube([1.68,.335], [1.46,.68], .062, CHROME); g.part("main").tube([1.51,.60], [1.29,.97], .04, STEEL); g.part("low").z(.08, .03, 1).poly([[1.53,.44],[1.48,.40],[1.52,.32],[1.57,.36]], CHROME); g.z(.11, .03, 1).disc(B, .032, CHROME); g.part("arm").disc(A, .03, CHROME); g.part("cap").z(0, .12).poly([[1.47,.72],[1.52,.68],[1.44,.60],[1.40,.65]], CHROME);
    g.z(0, .09).disc([1.45,.905], .092, CHROME); g.z(0, .085).poly([[1.47,.99],[1.54,.96],[1.555,.90],[1.53,.845],[1.47,.82]], d > 2 ? BLACK : ["#ffffff","#fff3cf","#d8c490"], { curve:1 }); g.z(.17, .03, 1).disc([1.40,.765], .032, ["#ffd08a","#ff9a2a","#b85d0a"]);
    g.z(.20, .015, 1).path(g.bez([1.28,.96], [1.33,1.16], [1.16,1.20], [1.00,1.10]), .026, CHROME); g.z(0, .20).tube([1.27,.95], [1.29,.99], .03, CHROME); g.z(.29, .09, 1).tube([1.08,1.145], [.97,1.08], .042, BLACK); if (d < 1){ g.z(.30, .01, 1).tube([1.13,1.17], [1.20,1.30], .012, CHROME); g.z(.33, .06, 1).poly([[1.15,1.30],[1.21,1.345],[1.27,1.32],[1.24,1.275],[1.18,1.27]], CHROME); }
    g.part("main").z(0, .16).poly([[1.30,.86],[1.24,.965],[1.08,.975],[.86,.87],[.66,.725],[.74,.69],[1.00,.695],[1.24,.755]], P, { curve:1 }); g.skin().poly([[1.24,.89],[1.10,.905],[.92,.83],[.76,.735],[.98,.76],[1.20,.81]], CR, { plain:1, curve:1 }); g.poly([[1.20,.875],[1.09,.885],[.94,.82],[.84,.755],[1.00,.78],[1.17,.825]], P, { curve:1, plain:1 }); g.z(0, .04).disc([1.06,.975], .035, CHROME);
    g.z(0, .15).poly([[.76,.735],[.66,.70],[.44,.665],[.30,.69],[.22,.80],[.10,.80],[-.06,.77],[-.06,.735],[.14,.735],[.24,.64],[.46,.61],[.70,.655]], LEATHER, { curve:1 });
    g.part("cap"); if (d) scrape(g, d, [[.88,.80,1.12,.88],[-.22,.18,.20,.21],[-.18,.42,.10,.46],[-.30,.62,-.16,.70],[.40,.48,.54,.55]]); },
  pose(o){ const d = o.down || 0; return { hip:[.42, .825 - d * .02], lean:.14 + o.tuck * .22, near:lp([1.04 - Math.sin(d * 3.14) * .05, .41], [.74, .11], d), far:[1.04, .41], hand:[.985, 1.105], arms:.31, tip:o.tuck * .06, toe:-.25 * (1 - d) }; },
  rider(g, P, o){ const J = this.pose(o), head = mans(g, "cruiser", J);
    if (head){ if (g.vox && closed("cruiser")) lid(g, head(2.4, 9.8), -J.tip); return; }
    this.stand(g, P, o); },
  stand(g, P, o){ g.part("main"); const J = ["#566072","#363d4b","#232833","#14171d"], N = ["#6f8fb5","#48658a","#324868","#1f2d44"], hip = [.40, .76], a = -o.tuck * .22, T = p => turnBy(p, hip, a), sh = T([.50,1.24]), hand = [1.0,1.10], foot = lp([1.07,.40], [.80,.07], o.down), kn = joint(hip, foot, .53, .375, 1), hd = T([.525,1.47]);
    g.z(.17, .07, 1); limb(g, hip, kn, .19, .15, N); limb(g, kn, foot, .15, .11, N); g.z(.19, .045, 1).poly([[-.07,.04],[.06,.04],[.09,-.02],[.20,-.05],[.20,-.09],[-.07,-.10]].map(p => [foot[0]+p[0], foot[1]+p[1]+.03 * o.down]), BLACK);
    g.z(0, .20).poly([[.28,.70],[.25,.92],[.32,1.18],[.42,1.32],[.58,1.30],[.62,1.12],[.60,.90],[.56,.74]].map(T), J, { curve:1 }); g.z(0, .205).tube(T([.30,.76]), T([.57,.78]), .03, ["#20130b"], { plain:1 });
    const el = joint(sh, hand, .32, .275, -1); g.z(.25, .055, 1); limb(g, sh, el, .14, .11, J); limb(g, el, hand, .105, .075, J); g.z(.32, .045, 1).disc(hand, .042, LEATHER);
    const H = p => [p[0] - .525 + hd[0], p[1] - 1.47 + hd[1]], K = q => q.map(H); g.z(0, .06).poly(K([[.45,1.30],[.44,1.38],[.56,1.38],[.57,1.30]]), ["#c98f68","#a06a48"]); g.z(0, .125).disc(hd, .125, ["#4c5562","#2b313b","#1a1e25","#101318"], { round:1, hole:.0001 }); g.z(0, .085).poly(K([[.55,1.50],[.645,1.50],[.655,1.42],[.63,1.37],[.55,1.38]]), ["#e0a77e","#c98f68","#a06a48"]); g.z(0, .09).poly(K([[.56,1.485],[.665,1.48],[.655,1.435],[.57,1.44]]), ["#5b6470","#1d222a"]); g.z(0, .11).tube(H([.56,1.52]), H([.67,1.505]), .018, BLACK); } }
};
function helmet(g, P, W, c, look, V = ["#8fb7d6","#33485c","#1a2530"]){ const a = look || 0, q = p => turnBy([p[0] - 1.045 + c[0], p[1] - 1.29 + c[1]], c, a), K = l => l.map(q);
  if (g.vox){ /* round from every side: the ball, a chin that narrows to the front, the visor laid round it */ g.soft(); g.z(0, .125).disc(c, .135, P, { round:1, hole:.0001 }); const chin = [[.93,1.245],[.945,1.18],[1.00,1.155],[1.10,1.155],[1.165,1.18],[1.185,1.235],[1.17,1.27]]; for (let i = 0; i < 9; i++){ const u = 1 - i / 8, f = 1 - .42 * u * u; g.z(0, .118 * (.25 + .75 * u)).poly(K(chin.map(p => [.93 + (p[0] - .93) * f, p[1]])), P); }
    for (let i = 0; i < 9; i++){ const u = 1 - i / 8, f = 1 - .50 * u * u; g.z(0, .1235 * (.22 + .78 * u)).poly(K([[1.02,1.355],[1.13,1.355],[1.185,1.33],[1.198,1.28],[1.175,1.238],[1.02,1.25]].map(p => [1.02 + (p[0] - 1.02) * f, p[1]])), V || ["#8fb7d6","#33485c","#1a2530"]); }
    g.skin().tube(q([.95,1.355]), q([1.07,1.41]), .022, W, { plain:1 }); g.soft(0); return; }
  g.z(0, .13).disc(c, .135, P, { round:1, hole:.0001 }); g.z(0, .115).poly(K([[.925,1.23],[.955,1.17],[1.075,1.15],[1.175,1.18],[1.185,1.24]]), P); g.z(0, .12).poly(K([[1.075,1.35],[1.165,1.34],[1.19,1.27],[1.165,1.23],[1.065,1.26]]), V); g.skin().tube(q([.935,1.34]), q([1.055,1.405]), .025, W, { plain:1 }); }
/* bare metal where it slid along the road: 1 light, 2 a panel gone, 3 badly hurt */
function scrape(g, d, at){ g.skin(); at.slice(0, 2 + d).forEach(([x, y, X, Y], n) => { for (let i = 0; i < 3 + d; i++){ const h = pxHash(n * 17 + i * 5.3), v = (i - 1.5) * .017; g.tube([x + h * .05, y + v], [X - (1 - h) * .06, Y + v], .009, [i % 2 ? "#cfd5da" : "#6b7079"], { plain:1 }); } }); }

/* ---- painted once, then only moved ---- */
const KEEP = new Map(), hold = (key, make) => { let v = KEEP.get(key); if (v !== undefined) KEEP.delete(key); else v = make(); KEEP.set(key, v); if (KEEP.size > 260) KEEP.delete(KEEP.keys().next().value); return v; };
const of = style => KIND[style];
/* one part of the bike. os 2: twice as fine as the screen, so it can turn and slide by less than a dot */
function piece(style, name, K, os, paint, d, dirt, fin){ return hold([style, name, K, os, paint, d, dirt, fin].join("|"), () => { const B = KIND[style], g = Sheet(Math.ceil((B.B[0] + 1.6) * K), Math.ceil(1.85 * K), K, Math.round(.85 * K), Math.ceil(1.85 * K) - Math.ceil(.10 * K), name, 0, os), P = ramp(paint, fin); if (name === "back") B.far(g); B.body(g, P, d, {}); return g.finish(dirt); }); }
/* a wheel about its axle. hoop: tire and rim, which keep their light. turn: all that goes round. smear: how far it turned while the picture was taken, in parts of a turn */
function wheel(style, i, K, os, name, smear){ return hold([style, "w", i, K, os, name, smear].join("|"), () => { const B = KIND[style], c = i ? B.B : B.A, m = Math.ceil(c[1] * K) + 3, g = Sheet(m * 2 + 1, m * 2 + 1, K, m + .5 - c[0] * K, m + .5 + c[1] * K, name, 0, os); B.wheel(g, i, 0); const r = g.finish(0); r.ox += c[0] * K; r.oy -= c[1] * K;
  if (smear){ const n = Math.ceil(smear * 60), q = pxCanvas(r.cv.width, r.cv.height), x = q.getContext("2d"); x.globalCompositeOperation = "lighter"; x.globalAlpha = 1 / n; for (let j = 0; j < n; j++){ x.setTransform(1, 0, 0, 1, r.ox, r.oy); x.rotate((j / n - .5) * smear * 6.2832); x.drawImage(r.cv, -r.ox, -r.oy); } r.cv = q; } return r; }); }
/* one piece of the rider about its joint, and what they wear on top */
function limbPic(id, n, dark, K, os){ return hold([id, n, dark, K, os].join("|"), () => { const w = Math.ceil(92 * MAN * K), c = pxCanvas(w, w).getContext("2d", { willReadFrequently:true }), q = MAN * K; c.setTransform(q, 0, 0, q, w / 2, w / 2); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; bit(c, id, n, [0, 0], 0, dark); return cut(c.getImageData(0, 0, w, w).data, w, w, K, w / 2, w / 2, os); }); }

/* parts that share one dark line, made ready to be drawn in one go each: every part takes its own piece of the line, but not where another part lies in the usual poses. poses: for each, a list of [part, where it hangs] */
function fuse(key, poses, limbs){ return hold(key, () => {
  const all = poses(), K = all[0].find(l => l[0])[0].K, W = Math.ceil(2.9 * K), H = Math.ceil(2 * K), ox = Math.round(.75 * K), oy = Math.ceil(1.85 * K), c = pxCanvas(W, H).getContext("2d", { willReadFrequently:true });
  const seen = all.map(l => { const m = new Uint16Array(W * H); l.forEach(([r, T], n) => { if (!r) return; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.setTransform(T[0], -T[1], -T[2], T[3], ox + T[4] * K, oy - T[5] * K); c.drawImage(r.cv, -r.ox, -r.oy); const d = c.getImageData(0, 0, W, H).data; for (let i = 0, j = 3; i < m.length; i++, j += 4) if (d[j] > 90) m[i] |= 1 << n; }); return m; });
  return all[0].map(([r], n) => { if (!r) return null; const w = r.cv.width, h = r.cv.height, q = pxCanvas(w, h), x = q.getContext("2d", { willReadFrequently:true }); x.drawImage(r.ink, 0, 0); const im = x.getImageData(0, 0, w, h), D = im.data;
    for (let b = 0, i = 3; b < h; b++) for (let a = 0; a < w; a++, i += 4) if (D[i]) for (let p = 0; p < all.length; p++){ const T = all[p][n][1], u = a + .5 - r.ox, v = r.oy - b - .5, X = Math.floor(ox + T[0]*u + T[2]*v + T[4]*K), Y = Math.floor(oy - T[1]*u - T[3]*v - T[5]*K); if (X >= 0 && Y >= 0 && X < W && Y < H && seen[p][Y * W + X] & ~(1 << n)){ D[i] = limbs && Math.hypot(u, v) > 5.5 * MAN * K && (seen[p][Y * W + X] & ~(1 << n)) < 1 << n ? 130 : 0; break; } }      /* limbs: a softer line where an arm or a leg lies over the body, so a dark leg still shows its shin, but none across the joint */
    x.putImageData(im, 0, 0); x.drawImage(r.cv, 0, 0); return { cv:q, ox:r.ox, oy:r.oy, K:r.K }; }); }); }
/* tire and rim with their dark line. haze: at speed the even blur of the spokes is in this picture too, in five strengths */
const rim = (style, i, K, os, haze) => hold([style, "rim", i, K, os, haze].join("|"), () => { const r = wheel(style, i, K, os, "hoop", 0), h = haze && wheel(style, i, K, os, "turn", 1), q = pxCanvas(r.cv.width, r.cv.height), x = q.getContext("2d"); x.drawImage(r.ink, 0, 0); x.drawImage(r.cv, 0, 0); if (h){ x.globalAlpha = .30 + (haze - 1) / 4 * .25; x.drawImage(h.cv, r.ox - h.ox, r.oy - h.oy); } return { cv:q, ox:r.ox, oy:r.oy, K:r.K }; });

/* ---- how it moves. One set of springs for each bike on the screen ---- */
const ONE = [1, 0, 0, 1, 0, 0], LIVE = new WeakMap(), GAP = 6.2832 / 5, ez = q => q * q * (3 - 2 * q), hum = x => { const i = Math.floor(x), f = ez(x - i); return (pxHash(i * 7.31) * (1 - f) + pxHash((i + 1) * 7.31) * f) * 2 - 1; };
const REST = { cf:0, cr:0, hf:0, hr:0, tip:0, lean:0, tw:0, bag:0, sx:0, sy:0, ln:0, hx:0, hy:0, hd:0, breath:0, brk:0, gas:0, kick:0, wind:0 };
/* w: how fast it swings (radians a second), z: 1 settles at once, less leaves some swing in it */
function spring(m, k, to, w, z, dt){ const v = k + "V"; m[v] = (m[v] || 0) + ((to - m[k]) * w * w - 2 * z * w * (m[v] || 0)) * dt; m[k] += m[v] * dt; }
function move(B, o, style){
  const w = typeof o.spin === "object" && o.spin, race = style === "superbike", rot = (o.wheelRot || 0) * .33; if (!w) return Object.assign({ still:1, tuck:race ? .5 : .1, down:o.speed ? 0 : 1, w:[0, 1].map(i => ({ a:rot / (i ? B.B : B.A)[1], f:0 })) }, REST);
  const now = performance.now() / 1000; let m = LIVE.get(w); if (!m || now - m.at > .5) LIVE.set(w, m = Object.assign({ at:now - .016, rot, v:Math.abs(o.speed || 0), a:0, tuck:race ? .3 : .05, down:Math.abs(o.speed || 0) < .5 ? 1 : 0, gear:0, since:9, lat:w.lat || 0, pull:1, ride:0, look:0, t:0, w:[{ a:0, f:0 }, { a:0, f:0 }] }, REST));
  const dt = Math.min(.05, now - m.at), me = w === S; if (dt < .002) return m; m.at = now; m.dt = dt; const ran = rot - m.rot; m.rot = rot;
  if (me && S.uiPaused && !document.body.classList.contains("ui-home")) return m;
  const v = Math.abs(o.speed !== undefined ? o.speed : w.speed !== undefined ? w.speed : ran / dt), ease = (k, to, r) => { m[k] += (to - m[k]) * (1 - Math.exp(-dt * r)); }; m.t += dt;
  ease("a", clamp((v - m.v) / dt, -14, 14) * (me && S.mode === "dyno" ? .3 : 1), 12); m.v = v; const a = m.a, side = clamp(((w.lat || 0) - m.lat) / dt, -2, 2); m.lat = w.lat || 0;
  /* out of a place it turns on the spot it leans into. Everywhere else the lean comes from how fast it moves over */
  const bend = o.heading === undefined ? null : clamp((o.heading - (m.head === undefined ? o.heading : m.head)) / dt * v / 9.8, -.30, .30); m.head = o.heading;
  const gas = me ? S.throttle || 0 : a > .5 ? .6 : 0, brk = me ? S.brake || 0 : o.brake ? .6 : 0, air = me && S.airborne; ease("gas", gas, 14); ease("brk", brk, 12); ease("wind", clamp(v / 30, 0, 1.2), 5);
  /* wheels: true to the road while the eye can follow. Faster than that a picture sixty times a second shows spokes that stand still or run back, so the turn is held to a third of a gap and they smear instead */
  m.w.forEach((q, i) => { const r = (i ? B.B : B.A)[1]; let turn = ran / r, rate = v / r; if (o.locked === (i ? "f" : "r")) turn = rate = 0; else if (!i && o.wheelspin){ turn += o.wheelspin * 42 * dt; rate += o.wheelspin * 42; } const cap = GAP * Math.min(.36, .29 * dt * 60); q.a = (q.a + cap * Math.tanh(turn / cap)) % 6.2832; q.f += (rate / 60 / GAP - q.f) * (1 - Math.exp(-dt * 20)); });
  /* gears: the drive lets go for a moment, the rider rolls off the gas and the head nods */
  m.since += dt; if (me && S.gear !== m.gear){ if (m.gear && S.gear && v > 2){ m.since = 0; m.up = S.gear > m.gear; if (m.up && m.gear === 1) m.pull = Math.max(m.pull, .75); } m.gear = S.gear; } m.kick = m.since < .42 ? Math.sin(m.since / .42 * 3.1416) * (m.up ? 1 : -.6) : 0;
  /* the front wheel comes up only on a hard pull in the low gears, a hand high, and settles again while the pull goes on */
  const lf = me ? S.loadF || .5 : .5; if (gas < .3 || a < 1) m.pull = Math.min(1, m.pull + dt * 2); else if (m.tip > .02) m.pull = Math.max(0, m.pull - dt / 1.1);
  const up = !me || !race || air ? 0 : gas > .6 && v > 2 && v < 30 && a > 3 && S.gear < 3 ? clamp((.36 - lf) * 1.8, 0, tcNow() ? .10 : .24) * ez(Math.min(1, m.pull * 1.6)) : brk > .8 && v > 9 && a < -7 ? -.035 : 0;
  /* road under each tire, the rear meets it a wheelbase later */
  const rough = !me ? .007 : /^(offroad|rally)$/.test(S.mode) ? .032 : S.mode === "desert" || S.cond === "snow" ? .014 : .007, fine = clamp(1.2 - v / 16, .15, 1), road = x => (hum(x / 1.9) * .6 + hum(x / .62) * .4 * fine) * rough * Math.min(1, v / 2);
  ease("hf", air ? -.02 : road(rot + B.B[0]), 40); ease("hr", air ? -.02 : road(rot), 40);
  const jolt = clamp((o.bounce || 0) / ((o.px || 1) * 40), -.04, .04), low = -(o.stance || 0) * .03 + .006 * Math.min(1, v / 20), firm = race ? 17 : 12.5, slack = race ? .34 : .28;
  if (m.air && !air) m.cfV = m.crV = 1.1; m.air = air; const n = Math.ceil(dt * 120), h = dt / n;
  for (let i = 0; i < n; i++){
    spring(m, "cf", air || m.tip > .02 ? -.045 : low + jolt + m.hf * 1.6 + clamp(-a * (race ? .0092 : .0120), -.035, .085), firm, slack, h); spring(m, "cr", air ? -.05 : low + jolt + m.hr * 1.6 + clamp(a * (race ? .0058 : .0036), -.05, .05) + Math.max(0, m.tip) * .12, firm * .95, slack, h);
    m.cf = clamp(m.cf, -.05, .10); m.cr = clamp(m.cr, -.05, .085);
    const was = m.tip; spring(m, "tip", up, up ? 5.2 : 6.5, .85, h); if (was > 0 && m.tip <= 0 && !up){ m.cfV = (m.cfV || 0) - m.tipV * 1.1; m.tip = m.tipV = 0; }      /* the fork takes it as the wheel comes down */
    spring(m, "lean", (bend !== null ? bend : clamp(side * (.05 + v * .009), -.24, .24)) + .035 * m.down, 7.5, .75, h);
    spring(m, "tw", (gas - .3) * .016 * (race ? .4 : 1), 15, .28, h); spring(m, "bag", clamp(-a * .007, -.05, .05) - (m.crV || 0) * .10, 9, .25, h);
    /* the rider comes after the bike: thrown back by gas, forward by the brakes, and up and down on the seat a beat late */
    spring(m, "tuck", race ? brk > .15 || v < 2 ? 0 : clamp(.10 + v / 52 + gas * .20, 0, 1) : clamp(.1 + v / 60 - gas * .25, 0, 1), 4.6, .7, h);
    spring(m, "ln", clamp(-a * (race ? .014 : .026), -.13, race ? .14 : .22) + Math.abs(m.lean) * .25 + m.kick * .10, 8, .42, h); spring(m, "hx", clamp(-a * (race ? .006 : .009), -.045, .05), 7, .55, h);
    const seat = -(m.cr * .72 + m.cf * .28); spring(m, "ride", seat, 12, .38, h); m.hy = clamp(m.ride - seat, -.035, .035) - Math.abs(m.lean) * .05; spring(m, "look", m.ln + m.tuck * .5, 7, .40, h); }
  ease("down", v < .7 || v < 3 && gas < .15 ? 1 : 0, v < 3 ? 6 : 9); const slow = clamp(1 - v, 0, 1), buffet = clamp((v - 12) / 30, 0, 1);
  m.hd = clamp(m.look - m.ln - m.tuck * .5, -.25, .25) * .9 + hum(m.t * .55) * .20 * slow * m.down + hum(m.t * 9) * .055 * buffet; m.breath = Math.sin(m.t * 1.9) * (.35 + .5 * slow); m.shiver = hum(m.t * 7 + 40) * .024 * buffet;
  /* the beat of the engine: a twin rocks in its frame, a four only hums */
  const on = me ? S.engineOn && !(S.engBlown) : 1, rpm = me ? S.rpm : 1100, beat = m.t * 6.2832 * clamp(rpm / 170, 6, 12.5), big = on ? (race ? .0035 : .0105) * clamp(1.25 - v / 14, .3, 1) : 0; m.sx = (Math.sin(beat) + .4 * Math.sin(beat * 2.03 + 1)) * big * .7; m.sy = Math.sin(beat + 1.1) * big;
  return m;
}
/* 2 x 3 numbers that turn, move and stretch, in metres with y up. rot: about a by r, and a ends up at b */
const mul = (m, n) => [m[0]*n[0] + m[2]*n[1], m[1]*n[0] + m[3]*n[1], m[0]*n[2] + m[2]*n[3], m[1]*n[2] + m[3]*n[3], m[0]*n[4] + m[2]*n[5] + m[4], m[1]*n[4] + m[3]*n[5] + m[5]], put = (m, p) => [m[0]*p[0] + m[2]*p[1] + m[4], m[1]*p[0] + m[3]*p[1] + m[5]], rot = (a, r, b = a) => { const c = Math.cos(r), s = Math.sin(r); return [c, s, -s, c, b[0] - a[0]*c + a[1]*s, b[1] - a[0]*s - a[1]*c]; };
/* where every part hangs, from the springs */
function hang(B, m, yaw){
  const [ax, ay] = B.A, [bx, by] = B.B, pitch = Math.atan2(m.cr - m.cf, bx), main = rot(B.A, pitch, [ax, ay - m.cr]), rear = [ax, ay + m.hr], front = [bx - m.cf * B.rake, by + m.hf], pv = put(main, B.pivot), arm = Math.atan2(pv[1] - rear[1], pv[0] - rear[0]) - Math.atan2(B.pivot[1] - ay, B.pivot[0] - ax), up = m.tip < 0 ? front : rear, mid = bx / 2, c = Math.cos(yaw), s = Math.sin(yaw) * .17;
  return { main, back:main, eng:mul(main, rot([.8, .3], m.tw, [.8 + m.sx, .3 + m.sy])), cap:mul(main, rot([bx, by], 0, [bx + m.sx * .35, by + m.sy * .35])), bag:mul(main, rot([.02, .62], m.bag)), arm:rot(B.A, arm, rear), low:rot(B.B, pitch, front), rear, front,
    all:mul(mul([c, -s, 0, 1, mid * (1 - c), mid * s], [1, 0, 0, Math.cos(m.lean) - m.lean * .10, 0, 0]), rot(up, m.tip)) };
}
/* what turns inside the tire. The faster, the more it smears */
function spokes(c, style, i, K, os, f, show, haze){ const g0 = c.globalAlpha, mix = (sm, al) => { if (al > .02){ c.globalAlpha = g0 * al; show(wheel(style, i, K, os, "turn", sm)); } }, A = clamp((f - .22) / .30, 0, 1), Z = clamp((f - .60) / .70, 0, 1); if (!haze) mix(1, A * .30 + Z * .25); mix(0, 1 - A); mix(.05, A * (1 - .18 * Z)); c.globalAlpha = g0; }
/* a brake disc that glows */
function hot(c, x, y, r, h){ h = clamp(h || 0, 0, 1); if (h > .04) [[.62, .30], [.48, .34]].forEach(q => pxDisc(c, x, y, Math.round(r * q[0]), "rgba(255," + Math.round(60 + 90 * h) + ",24," + (q[1] * h).toFixed(3) + ")")); }
/* head lamp, tail lamp and turn signals. A place of null is out of sight or broken */
function lamps(c, o, style, k, head, tail, ind){
  const glow = (p, col, R) => { for (const n of [1, .62, .3]) pxDisc(c, Math.round(p[0]), Math.round(p[1]), Math.max(1, Math.round(R * k * n)), col); }, lamp = (p, r, col) => pxDisc(c, Math.round(p[0]), Math.round(p[1]), Math.max(1, Math.round(r * k)), col);
  if (o.lights && head){ glow(head, "rgba(" + (o.lampCol ? pxRGB(o.lampCol).join() : "255,243,205") + ",.26)", o.night ? .12 : .09); lamp(head, .035, "#ffffff"); }
  if ((o.lights || o.brake) && tail){ glow(tail, "rgba(255,48,36," + (o.brake ? ".42)" : ".16)"), o.brake ? .10 : .05); lamp(tail, o.brake ? .035 : .024, o.brake ? "#ff7a68" : "#e8352c"); }
  const sig = o.hazard || o.signal > 0 ? o.blink !== undefined ? o.blink : BLINK.lv(style, o.time) : 0; if (sig){ const g0 = c.globalAlpha; c.globalAlpha = g0 * sig; ind.forEach(p => { glow(p, "rgba(255,160,30,.40)", .08); lamp(p, .026, "#ffb52e"); }); c.globalAlpha = g0; }
}
/* same call and same answer as pxCarSolid (61g) */
function road(c, x, gy, L, style, color, o, now){
  const B = KIND[style], s = C3[style], U = o.px || 1, fit = o.grow || 1, k = L / B.len, m = now || move(B, o, style), os = m.still ? 1 : 2, K = m.still ? k : m.K > k * 1.6 && m.K < k * 2.6 ? m.K : (m.K = Math.round(k * 2.15)), has = o.rider !== undefined ? o.rider : !!(o.live || o.px || typeof o.spin === "object"), dmg = o.damage || 0, d = dmg > 72 ? 3 : dmg > 45 ? 2 : dmg > 14 ? 1 : 0;
  const dirt = Math.min(6, Math.round((o.dirt || 0) * 6)) / 6, fin = o.finish || "", flat = o.flat ? (o.flat.at === "f" || o.flat.at === "fr" ? 1 : 0) : -1, H = hang(B, flat < 0 ? m : Object.assign({}, m, flat ? { cf:m.cf + .05 } : { cr:m.cr + .05 }), o.yaw || 0), X0 = Math.round(x - B.x0 * k), slope = o.slopePitch || 0, a = o.ground === undefined ? 1 : o.ground;
  const scr = p => [X0 + p[0] * k, gy - p[1] * k], at = (p, part) => scr(put(H.all, put(H[part || "main"], p)));
  c.save(); if (fit !== 1){ const cx = x + L / 2; c.translate(cx, gy); c.scale(fit, fit); c.translate(-cx, -gy); } if (slope){ const cx = x + L / 2; c.translate(cx, gy); c.transform(1, slope, 0, 1, 0, 0); c.translate(-cx, -gy); }
  c.imageSmoothingEnabled = !m.still;
  const show = (r, M, pic) => { const T = mul(H.all, M), q = k / r.K; c.save(); c.transform(T[0] * q, -T[1] * q, -T[2] * q, T[3] * q, X0 + T[4] * k, gy - T[5] * k); c.drawImage(r[pic], -r.ox, -r.oy); c.restore(); }, group = (key, l, poses, limbs) => { if (m.still){ for (const pic of ["ink", "cv"]) for (const [r, M] of l) if (r) show(r, M, pic); return; } const F = fuse(key.join("|"), poses || (() => [l.map(q => [q[0], ONE])]), limbs); l.forEach(([, M], n) => { if (F[n]) show(F[n], M, "cv"); }); };
  /* shade on the road: thin under a bike, darkest where a tire stands */
  const axles = [H.rear, H.front].map(p => put(H.all, p));
  if (a > .04){ const sh = (x0, x1, h, z) => { c.fillStyle = "rgba(5,7,11," + (z * a).toFixed(3) + ")"; c.fillRect(Math.round(x0), Math.round(gy - h * .4), Math.round(x1 - x0), Math.max(1, Math.round(h))); }, w0 = X0 - .28 * k, w1 = X0 + (B.B[0] + .28) * k; sh(w0 - .06 * k, w1 + .06 * k, .10 * k, .14); sh(w0, w1, .06 * k, .20); axles.forEach((p, i) => { const up = clamp((p[1] - (i ? B.B : B.A)[1]) / .12, 0, 1); if (up < 1) sh(X0 + (p[0] - .11) * k, X0 + (p[0] + .11) * k, .045 * k, .55 * (1 - up)); }); }
  /* the rider, in the bike's own metres: hands and feet stay on it, the body comes after it */
  const id = has ? who(style) : null, W = [], M = id && (() => { const J = B.pose(m), y = put(H.main, J.hip); J.hip = [y[0] + m.hx, y[1] + m.hy]; J.near = lp(put(H.main, J.near), J.near, ez(m.down)); J.far = put(H.main, J.far); J.farHand = put(H.cap, J.hand); J.hand = put(H.cap, [J.hand[0] - .012 * m.gas + .01 * Math.abs(m.kick), J.hand[1] - .012 * m.gas]); J.farToe = -.12 - Math.max(0, m.kick) * .3; J.toe += m.brk * .20 * (1 - m.down); J.breath = m.breath;
    J.lean += m.ln + (m.shiver || 0); for (let i = 0; i < 9; i++){ const u = Math.sin(J.lean), q = Math.cos(J.lean), sx = J.hip[0] + (25.6 * u - 3.6 * q) * MAN, sy = J.hip[1] + (25.6 * q + 3.6 * u) * MAN; if (Math.hypot(J.hand[0] - sx, J.hand[1] - sy) < 28 * MAN) break; J.lean += .03; }      /* arms are only so long */
    J.tip += m.hd + m.kick * .10 - Math.max(0, m.tip) * .5; W.push(J); return puppet(J); })();
  const hung = (M, far) => M.list.filter(l => l[0] < 0 === far).flatMap(l => l[2].map(([n, p, r]) => [limbPic(id, n, l[0] < 0, K, os), rot([0, 0], -r, [p[0] * MAN, p[1] * MAN])]));
  if (M) group([id, "far", K, os], hung(M, true), () => [0, 1].map(d => hung(puppet(B.pose({ tuck:.4 * (1 - d), down:d })), true)));
  const part = n => [piece(style, n, K, os, color, d, dirt, fin), H[n]]; group([style, "back", K, os], [part("back")]);
  [H.rear, H.front].forEach((p, i) => { const q = m.w[i], T = flat === i ? [1.05, 0, 0, .90, p[0], p[1] - B.A[1] * .10] : [1, 0, 0, 1, p[0], p[1]], haze = q.f >= .52 ? 1 + Math.round(clamp((q.f - .60) / .70, 0, 1) * 4) : 0; show(rim(style, i, K, os, haze), T, "cv"); const N = mul(T, rot([0, 0], -q.a)); spokes(c, style, i, K, os, q.f, r => show(r, N, "cv"), haze);
    if (o.brakeHeat){ const z = scr(put(H.all, p)); hot(c, Math.round(z[0]), Math.round(z[1]), B.B[1] * k, o.brakeHeat[i]); } });
  group([style, "bike", K, os, color, d, dirt, fin], ["arm", "eng", "main", "bag", "low", "cap"].map(part));
  const dir = Math.cos(m.tip), rise = Math.sin(m.tip), tips = B.tips.map(t => ({ p:at(t, "eng"), u:[-dir, rise - .12] }));
  if (o.flame && !o.plume) tips.forEach((t, i) => EXF.tongue(c, t.p[0], t.p[1], t.u[0], t.u[1], L, U, { far:1, i, night:o.night }));
  if (M){ const J = W[0]; cloth(c, p => scr(put(H.all, p)), J, m, style, color); group([id, "near", K, os], hung(M, false), () => [0, 1].map(d => hung(puppet(B.pose({ tuck:.4 * (1 - d), down:d })), false)), 1); }
  else if (has) group([style, "stand", K, os, color, fin, m.down > .5], [[hold([style, "stand", K, os, color, fin, m.down > .5].join("|"), () => { const g = Sheet(Math.ceil(2.4 * K), Math.ceil(1.9 * K), K, Math.round(.4 * K), Math.ceil(1.8 * K), null, 0, os); B.stand(g, ramp(color, fin), { tuck:m.still ? m.tuck : .3, down:m.down > .5 ? 1 : 0 }); return g.finish(0); }), H.main]]);
  const E0 = at(B.head, "cap"), T = at(B.tail), I = [at(B.indF, "cap"), at(B.indR)], dead = d > 2; lamps(c, o, style, k, dead ? null : E0, T, I);
  c.restore();
  const cx = x + L / 2, F = p => [cx + (p[0] - cx) * fit, gy + (p[1] - gy) * fit, ...p.slice(2)], [A, E] = axles.map(p => F(scr(p))), h = F(E0), t = F(T);
  return { noseX:h[0], tailX:t[0], roofY:F(at([.6, has ? B.tall : 1]))[1], beltY:h[1], exY:F(tips[0].p)[1], wxF:E[0], wxR:A[0], wy:gy - s.r * k * B.len / 1000, lamps:dead ? [] : [h], ex:tips.map(q => F(q.p).concat(q.u)), stops:[t], cab:F(at(B.seat)), ind:{ right:I.map(F), left:[] }, rev:t, tail:t, bar:[],
    ...(o.bare ? { wheels:[A, E].map((p, i) => ({ x:p[0], y:p[1], r:(i ? B.B : B.A)[1] * k, sq:1, sl:0, kind:"none", rim:"#888888", cal:"#888888", size:1, front:i, rr:.7 })), side:Array.from({ length:11 }, (_, i) => [.35, .8].map(y => F(at([B.x0 + i * B.len / 10, y])))) } : {}) };
}
/* the ends of the cruiser rider's neckerchief in the wind */
function cloth(c, scr, J, m, style, color){
  const sn = Math.sin(J.lean), cs = Math.cos(J.lean), T = (x, y) => [J.hip[0] + (x * cs + y * sn) * MAN, J.hip[1] + (-x * sn + y * cs) * MAN], big = style === "cruiser", w = m.wind, t = m.t * (9 + 13 * w), out = [];
  const flap = (a, b, len, col, ph) => { const l = [], r = [], n = 4; for (let i = 0; i <= n; i++){ const u = i / n, wave = Math.sin(t - u * 3.4 + ph) * u * (.02 + .035 * w), drop = (1 - Math.min(1, w * 1.6)) * u * len, back = Math.min(1, w * 1.6) * u * len; const mv = p => scr([p[0] - back, p[1] - drop + wave]); l.push(mv(a)); r.unshift(mv([b[0] + (a[0] - b[0]) * u * .5, b[1] + (a[1] - b[1]) * u * .5])); } out.push([l.concat(r), pxShade(DRIVER.me.ride.c2, col)]); };
  if (big){ const k = put(rot([0, 0], 0), T(-3.6, 28.5)); flap(k, [k[0] + .01, k[1] - .05], .19, -.12, 1.4); flap([k[0], k[1] - .02], [k[0] + .01, k[1] - .065], .13, -.34, 3); }
  for (const pic of ["ink", "cv"]) for (const [p, col] of out){ c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); if (pic === "ink"){ c.strokeStyle = str(INK); c.lineWidth = 2; c.lineJoin = "round"; c.stroke(); } else { c.fillStyle = col; c.fill(); } }
}

/* ---- turned pictures ---- */
const SOLID = new Map();
/* every dot of a bike, or of its rider in one pose, with its place in space. t: the dots that go round with the wheels */
function* dots(style, k, color, fin, d, pose){
  const id = [style, k.toFixed(2), color, fin, pose ? [pose.tuck, pose.down, man()] : d].join("|"), pack = v => ({ p:new Float32Array(v.p), c:new Uint8ClampedArray(v.c) }); let v = SOLID.get(id); if (v){ SOLID.delete(id); SOLID.set(id, v); return v; }
  const B = KIND[style], w = Math.ceil((B.B[0] + 1.6) * k), h = Math.ceil(1.85 * k), g = Sheet(w, h, k, Math.round(.85 * k), h - Math.ceil(.10 * k), null, 1), P = ramp(color, fin);
  if (pose) B.rider(g, P, pose); else { for (const i of [0, 1]){ B.wheel(g, i, .4); yield; } B.body(g, P, d, {}); } yield;
  v = pack(g.V); v.t = pack(g.V.t); if (SOLID.size > 9) SOLID.delete(SOLID.keys().next().value); SOLID.set(id, v); return v;
}
/* steps rubbed out: a dot takes the middle color of its neighbors on the same surface, and the outline loses its single teeth. f: size of a dot */
function sleek(D, ZB, w, h, f, sc){
  const r = Math.max(1, Math.round(f * .75)), A = new Uint8Array(w * h), n = w * h; for (let i = 0; i < n; i++) A[i] = ZB[i] > -1e8 ? 1 : 0;
  /* the outline: how much of the ring round a dot is bike */
  const R = Math.max(2, f), S1 = new Int32Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) for (let x = 0, q = 0; x < w; x++){ q += A[y * w + x]; S1[(y + 1) * (w + 1) + x + 1] = S1[y * (w + 1) + x + 1] + q; }
  const full = (2 * R + 1) * (2 * R + 1); for (let y = R; y < h - R; y++) for (let x = R; x < w - R; x++){ const i = y * w + x, m = S1[(y + R + 1) * (w + 1) + x + R + 1] - S1[(y - R) * (w + 1) + x + R + 1] - S1[(y + R + 1) * (w + 1) + x - R] + S1[(y - R) * (w + 1) + x - R]; if (m === full || !m) continue;
    if (!A[i] && m > full * .5){ let b = -1; for (let q = 1; q <= R && b < 0; q++) for (const j of [i - q, i + q, i - q * w, i + q * w]) if (A[j] && ZB[j] > -1e8){ b = j; break; } if (b >= 0){ ZB[i] = ZB[b]; const u = i * 4, v = b * 4; D[u] = D[v]; D[u+1] = D[v+1]; D[u+2] = D[v+2]; D[u+3] = 255; } }
    else if (A[i] && m < full * .30){ ZB[i] = -1e9; D[i * 4 + 3] = 0; } }
  const q0 = f + 1, C = (i, j) => Math.abs(D[i*4] - D[j*4]) + Math.abs(D[i*4+1] - D[j*4+1]) + Math.abs(D[i*4+2] - D[j*4+2]); for (const st of [1, w]){ const fix = []; for (let y = q0; y < h - q0; y++) for (let x = q0; x < w - q0; x++){ const i = y * w + x, a = i - q0 * st, b = i + q0 * st; if (ZB[i] < -1e8 || ZB[a] < -1e8 || ZB[b] < -1e8 || Math.abs(ZB[a] - ZB[b]) > .05 || Math.abs(ZB[i] - (ZB[a] + ZB[b]) / 2) > .05 || C(a, b) > 60 || C(i, a) < 80 || C(i, b) < 80) continue; fix.push(i, a, b); } for (let j = 0; j < fix.length; j += 3) for (let k = 0; k < 3; k++) D[fix[j]*4+k] = (D[fix[j+1]*4+k] + D[fix[j+2]*4+k]) / 2; }
  /* the surface: blurred only across dots that lie about as deep, once along and once down */
  const T = new Uint8ClampedArray(n * 4), near = .9 * r / sc + .012; for (const [src, dst, st] of [[D, T, 1], [T, D, w]]) for (let y = r; y < h - r; y++) for (let x = r; x < w - r; x++){ const i = y * w + x, z = ZB[i], u = i * 4; if (z < -1e8){ dst[u+3] = src[u+3]; continue; } let a = 0, b = 0, c = 0, m = 0; for (let q = -r; q <= r; q++){ const j = i + q * st; if (Math.abs(ZB[j] - z) > near) continue; const v = j * 4, d = Math.abs(src[v] - src[u]) + Math.abs(src[v+1] - src[u+1]) + Math.abs(src[v+2] - src[u+2]), g = d > 190 ? .12 : 1; a += src[v] * g; b += src[v+1] * g; c += src[v+2] * g; m += g; } dst[u] = a / m; dst[u+1] = b / m; dst[u+2] = c / m; dst[u+3] = 255; }
}
/* those dots as a flat picture. E: for x, y and depth [start, along the bike, up, towards the player]. sc: dots to a metre. f: how large a dot is painted. os: how wide the line round it is */
function* flat(sets, E, sc, f, dirt, os, wheels){
  const N = sets.reduce((a, v) => a + v.p.length / 3, 0), X = new Float32Array(N), Y = new Float32Array(N), Z = new Float32Array(N), [ex, ey, ez] = E; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9, i = 0;
  for (const { p } of sets) for (let j = 0; j < p.length; j += 3, i++){ if (i % 40000 === 39999) yield; const u = p[j], v = p[j+1], z = p[j+2], x = X[i] = (ex[0] + ex[1]*u + ex[2]*v + ex[3]*z) * sc, y = Y[i] = (ey[0] + ey[1]*u + ey[2]*v + ey[3]*z) * sc; Z[i] = ez[0] + ez[1]*u + ez[2]*v + ez[3]*z; if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; }
  const e = 2 + os, w = Math.ceil(a1 - a0) + e * 2 + f, h = Math.ceil(b1 - b0) + e * 2 + f, ox = e - a0, oy = h - e + b0, ZB = new Float32Array(w * h).fill(-1e9), cv = pxCanvas(w, h), c = cv.getContext("2d"), im = c.createImageData(w, h), D = im.data; i = 0;
  for (const { p, c:C } of sets) for (let j = 0; j < p.length; j += 3, i++){ if (i % 40000 === 39999) yield; const x = Math.floor(ox + X[i]), y = Math.floor(oy - Y[i]), z = Z[i]; for (let v = 0; v < f; v++) for (let q = 0; q < f; q++){ const t = (y + v) * w + x + q; if (z > ZB[t]){ ZB[t] = z; D[t*4] = C[j]; D[t*4+1] = C[j+1]; D[t*4+2] = C[j+2]; D[t*4+3] = 255; } } }
  yield;
  if (sc > 60) sleek(D, ZB, w, h, f, sc);      /* large on the screen: no steps */
  yield;
  /* a dot left open by the turn takes its neighbour's color; then mud, and a dark line all round */
  const A = D.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++){ const n = y * w + x, t = n * 4; if (A[t+3]) continue; const l = A[t-1] && A[t+7], u = A[t - w*4 + 3] && A[t + w*4 + 3]; if (l || u){ const q = l ? n - 1 : n - w, j = q * 4; D[t] = A[j]; D[t+1] = A[j+1]; D[t+2] = A[j+2]; D[t+3] = 255; ZB[n] = ZB[q]; } }
  if (dirt > .05) for (let t = 0; t < w * h; t++) if (D[t*4+3] && pxHash(Math.floor(t % w / os) * 7.3 + Math.floor(t / w / os) * 131.7) < dirt * (Math.floor(t / w) / h - .15)) for (let q = 0; q < 3; q++) D[t*4+q] += (MUD[q] - D[t*4+q]) * .62;
  yield;
  for (let y = os; y < h - os; y++) for (let x = os; x < w - os; x++){ const t = y * w + x; if (ZB[t] < -1e8 || ZB[t-1] > -1e8 && ZB[t+1] > -1e8 && ZB[t-w] > -1e8 && ZB[t+w] > -1e8) continue; for (let b = -os; b <= os; b++) for (let a = Math.abs(b) - os; a <= os - Math.abs(b); a++){ const n = t + b * w + a, q = n * 4; if (!D[q+3]){ D[q] = INK[0]; D[q+1] = INK[1]; D[q+2] = INK[2]; D[q+3] = 255; } } }
  c.putImageData(im, 0, 0);
  /* what stands in front of each wheel, to go over the live spokes: a second picture of just that */
  const front = (wheels || []).map(([ax, ay, r, zw, face]) => { const at = (a, b) => [ox + (ex[0] + ex[1]*(ax+a) + ex[2]*(ay+b) + ex[3]*zw) * sc, oy - (ey[0] + ey[1]*(ax+a) + ey[2]*(ay+b) + ey[3]*zw) * sc], m = at(0, 0), rx = Math.abs(ex[1]) * r * sc + os + 2, ry = r * sc * (1 + Math.abs(ey[1])) + os + 2, x0 = Math.max(0, Math.floor(m[0] - rx)), y0 = Math.max(0, Math.floor(m[1] - ry)), W = Math.min(w, Math.ceil(m[0] + rx)) - x0, H = Math.min(h, Math.ceil(m[1] + ry)) - y0; if (Math.abs(ex[1]) < .1 || W < 2 || H < 2) return null;
    const F = new Uint8ClampedArray(W * H * 4); let any = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){ const n = (y + y0) * w + x + x0, q = n * 4; if (!D[q+3]) continue; let z = ZB[n]; if (z < -1e8) for (let b = -os; b <= os; b++) for (let a = Math.abs(b) - os; a <= os - Math.abs(b); a++) z = Math.max(z, ZB[n + b * w + a] || -1e9);
      const u = ((x + x0 + .5 - ox) / sc - ex[0] - ex[3] * zw) / ex[1], v = ((oy - y - y0 - .5) / sc - ey[0] - ey[1] * u - ey[3] * zw) / ey[2], ro = Math.hypot(u - ax, v - ay) / r; if (z < ez[0] + ez[1]*u + ez[2]*v + ez[3]*zw + (ro > .69 ? face : .004)) continue; const j = (y * W + x) * 4; F[j] = D[q]; F[j+1] = D[q+1]; F[j+2] = D[q+2]; F[j+3] = 255; any = 1; }
    if (!any) return null; const g = pxCanvas(W, H); g.getContext("2d").putImageData(new ImageData(F, W, H), 0, 0); return { cv:g, x:x0, y:y0 }; });
  /* the tread we can see on each tire, for 48 places round it (smTread in 61o moves it) */
  const tread = (wheels || []).map(([ax, ay, r, zw]) => Array.from({ length:48 }, (_, f) => { const a = f / 48 * 6.2832, l = [], seen = {}, half = Math.abs(zw) * 1.25, N = Math.max(3, Math.ceil(half * 3 * sc)); for (let j = 0; j < N; j++){ const z = ((j + .5) / N * 2 - 1) * half, u = ax + Math.cos(a) * r * .985, v = ay + Math.sin(a) * r * .985, x = Math.floor(ox + (ex[0] + ex[1]*u + ex[2]*v + ex[3]*z) * sc), y = Math.floor(oy - (ey[0] + ey[1]*u + ey[2]*v + ey[3]*z) * sc), n = y * w + x; if (seen[n] || !(ZB[n] > -1e8) || Math.abs(ZB[n] - (ez[0] + ez[1]*u + ez[2]*v + ez[3]*z)) > .035) continue; seen[n] = 1; l.push(x, y); } return l; }));
  return { cv, ox, oy, w, h, front, tread };
}
/* same call and same answer as P3.slices: a whole bike that stands still */
function* slices(s, color, L, o){
  const B = KIND[s.id], k0 = L / B.len, k = Math.min(k0, 150), u = 1000 / B.len, d = o.hurt || o.damage ? o.bikeHurt || 0 : 0, fin = o.finish || "", bike = yield* dots(s.id, k, color, fin, d), sets = [bike, bike.t]; if (o.rider) sets.push(yield* dots(s.id, k, color, fin, d, { tuck:s.id === "superbike" ? .45 : .1, down:0 }));
  const W = P3.view(o), sc = L / 1000, O = W.p(0, 0, 0), e = [W.p(1, 0, 0), W.p(0, 1, 0), W.p(0, 0, 1)].map(p => p.map((v, i) => (v - O[i]) * u)), E = [0, 1, 2].map(i => [O[i] - B.x0 * e[0][i], e[0][i], e[1][i], e[2][i]]), r = yield* flat(sets, E, sc, k0 / k > 1.01 ? Math.ceil(k0 / k) : 1, o.dirt || 0, 1);
  const at = (x, y, z) => { const q = W.p(x, y, z); return [r.ox + q[0] * sc, r.oy - q[1] * sc]; };
  return { cv:r.cv, at, k:sc, sq:W.ca, slope:W.res, wheels:s.ax.map((a, i) => at(a, i ? s.r : s.rr, 0).concat(1)) };
}

/* ---- turned on the road: in a slide, and on the way out of a place or into one ----
   A picture for every .08 of turn, painted a little each frame, with the open wheels filled by live ones. Until it is ready the nearest one stands in, or the side view goes on */
const TURN = .08, DOWN = .17, POSE = [{ tuck:0, down:0 }, { tuck:.5, down:0 }, { tuck:1, down:0 }, { tuck:0, down:1 }], PICS = new Map(), JOBS = new Map(); let JOB = null;
const axes = (n, mid) => { const c = Math.cos(n), s = Math.sin(n), st = DOWN; return [[-mid * c, c, 0, -s], [mid * s * st, -s * st, 1, -c * st], [-mid * s, s, st, c]]; };
function work(ms){ const end = performance.now() + ms; do { if (!JOB){ const k = [...JOBS.keys()].pop(); if (!k) return; JOB = JOBS.get(k); JOBS.delete(k); } if (step()) JOB = null; } while (performance.now() < end); }
const step = () => { const r = JOB.g.next(); if (!r.done) return 0; PICS.set(JOB.key, Object.assign(r.value, JOB)); if (PICS.size > 60) PICS.delete(PICS.keys().next().value); return 1; };
function ask(style, K, color, fin, d, dirt, pose, n, now){
  const id = [style, color, fin, man()].join("|"), key = [id, K, d, dirt, pose, n].join("|"); let r = PICS.get(key); if (r){ PICS.delete(key); PICS.set(key, r); return r; }
  if (!(JOB && JOB.key === key) && !JOBS.has(key)){ if (JOBS.size > 6) JOBS.delete(JOBS.keys().next().value); const B = KIND[style], mid = B.B[0] / 2; JOBS.set(key, { key, id, K, d, pose, n, g:(function*(){ const k = Math.min(K, 150), sets = [yield* dots(style, k, color, fin, d), yield* dots(style, k, color, fin, d, POSE[pose])], sd = Math.cos(n * TURN) < 0 ? -1 : 1; return yield* flat(sets, axes(n * TURN, mid), K, K > k ? Math.ceil(K / k) : 1, dirt, 2, [B.A, B.B].map(a => [a[0], a[1], a[1], sd * .045, .035])); })() }); }
  let low = 4; for (const p of PICS.values()) if (p.id === id){ const q = Math.abs(p.n - n) + (p.pose === pose ? 0 : .6) + (p.d === d ? 0 : 1) + Math.abs(p.K / K - 1); if (q < low){ low = q; r = p; } }
  if (!r && now){ const j = JOB; JOB = JOBS.get(key) || JOB; JOBS.delete(key); while (!step()); JOB = j && j.key !== key ? j : null; r = PICS.get(key); }
  return r;
}
function turned(c, x, gy, L, style, color, o, m, P, fade){
  const B = KIND[style], k = L / B.len, mid = B.B[0] / 2, yaw = o.yaw || 0, ca = Math.cos(yaw), sa = Math.sin(yaw), n = P.n * TURN, K = P.K, q = k / K, fit = o.grow || 1, X = x + (mid - B.x0) * k, d = P.d, big = Math.abs(ca) < .75, a = (o.ground === undefined ? 1 : o.ground) * fade, up = o.bounce ? clamp(o.bounce / k, -.05, .05) : 0;
  /* the picture is of the nearest .08: it is drawn a touch wider or narrower. It leans, dips and squats as one piece */
  const wide = Math.abs(ca) > .25 && Math.abs(Math.cos(n)) > .25 ? clamp(ca / Math.cos(n), .8, 1.25) : 1, over = -sa * Math.tan(m.lean), tall = (Math.cos(m.lean) - m.lean * .10) * (1 - (m.cf + m.cr) * .8 + m.sy * .8 + m.hy * .3), nose = Math.atan2(m.cr - m.cf, B.B[0]) * .6 * ca, M = [wide, nose, over, tall], pt = (E => (x, y, z) => { const u = E[0][0] + E[0][1]*x + E[0][3]*z, v = E[1][0] + E[1][1]*x + y + E[1][3]*z; return [X + k * (u + over * v), gy - k * (tall * v + nose * u)]; })(axes(yaw, mid));
  c.save(); if (fit !== 1){ const cx = x + L / 2; c.translate(cx, gy); c.scale(fit, fit); c.translate(-cx, -gy); } if (o.slopePitch){ const cx = x + L / 2; c.translate(cx, gy); c.transform(1, o.slopePitch, 0, 1, 0, 0); c.translate(-cx, -gy); }
  if (a > .04) for (const [x0, x1, z, al] of [[-.34, B.B[0] + .34, .26, .14], [-.28, B.B[0] + .28, .17, .20], [-.11, .11, .07, .55], [B.B[0] - .11, B.B[0] + .11, .07, .55]]){ c.fillStyle = "rgba(5,7,11," + (al * a).toFixed(3) + ")"; c.beginPath(); [[x0, -z], [x1, -z], [x1, z], [x0, z]].forEach(([p, w], i) => { const s = pt(p, 0, w); i ? c.lineTo(s[0], s[1] + (w > 0 ? 1 : 0)) : c.moveTo(s[0], s[1]); }); c.fill(); }
  const g0 = c.globalAlpha, tips = B.tips.map(t => ({ p:pt(...t), u:[-ca, -DOWN * sa * -1 - .12] })); c.globalAlpha = g0 * fade; if (o.flame && !o.plume && fade > .5) tips.forEach((t, i) => EXF.tongue(c, t.p[0], t.p[1], t.u[0], t.u[1], L, o.px || 1, { far:1, i, night:o.night }));
  c.save(); c.imageSmoothingEnabled = true; c.transform(M[0] * q, -M[1] * q, -M[2] * q, M[3] * q, X, gy - up * k); c.drawImage(P.cv, -P.ox, -P.oy); if (big) P.tread.forEach((l, i) => { c.save(); c.translate(-P.ox, -P.oy); smTread(c, l, m.w[i].a, 2); c.restore(); });
  const cn = Math.cos(n), sn = Math.sin(n), zw = cn < 0 ? -.045 : .045; if (Math.abs(cn) > .1) [B.A, B.B].forEach((w, i) => { const F = P.front[i], g = m.w[i]; c.save(); c.transform(cn, DOWN * sn, 0, 1, K * (cn * (w[0] - mid) - sn * zw), -K * (w[1] - DOWN * (sn * (w[0] - mid) + cn * zw))); c.save(); c.rotate(g.a); spokes(c, style, i, K, 2, g.f, r => c.drawImage(r.cv, -r.ox, -r.oy)); c.restore(); if (o.brakeHeat) hot(c, 0, 0, w[1] * K, o.brakeHeat[i]); c.restore(); if (F) c.drawImage(F.cv, F.x - P.ox, F.y - P.oy); });
  c.restore(); const side = sa > .3 ? -1 : 1, dead = d > 2, H = pt(B.head[0], B.head[1], 0), T = pt(B.tail[0], B.tail[1], 0), I = [pt(B.indF[0], B.indF[1], .17), pt(B.indR[0], B.indR[1], .12)]; if (fade > .5) lamps(c, o, style, k, dead || sa < -.55 ? null : H, sa > .55 ? null : T, I); c.restore();
  const cx = x + L / 2, f = p => [cx + (p[0] - cx) * fit, gy + (p[1] - gy) * fit, ...p.slice(2)], [A, E] = [B.A, B.B].map(w => f(pt(w[0], w[1], 0))), h = f(H), t = f(T);
  return { noseX:h[0], tailX:t[0], roofY:f(pt(.6, o.rider === false ? 1 : B.tall, 0))[1], beltY:h[1], exY:f(tips[0].p)[1], wxF:E[0], wxR:A[0], wy:gy - B.B[1] * k, lamps:dead || sa < -.55 ? [] : [h], ex:tips.map(p => f(p.p).concat(p.u)), stops:[t], cab:f(pt(B.seat[0], B.seat[1], 0)), ind:{ right:I.map(f), left:[] }, rev:t, tail:t, bar:[], front:sa, heads:dead ? [] : [h], tails:[t] };
}
/* a bike that rides: the side view, or turned. The change takes an eighth of a second, one view growing in over the other */
function live(c, x, gy, L, style, color, o, still){
  const B = KIND[style], m = move(B, o, style), yaw = o.yaw || 0, big = Math.abs(yaw), k = L / B.len, dmg = o.damage || 0, d = dmg > 72 ? 3 : dmg > 45 ? 2 : dmg > 14 ? 1 : 0, dirt = Math.min(6, Math.round((o.dirt || 0) * 6)) / 6, fin = o.finish || "", want = big > (m.side ? .36 : .44), first = m.side === undefined;
  if (!(m.K > k * 1.6 && m.K < k * 2.6)) m.K = Math.round(k * 2.15);
  if (m.down > .5) m.pose = 3; else if (m.pose === undefined || m.pose === 3 || Math.abs(m.tuck * 2 - m.pose) > .7) m.pose = clamp(Math.round(m.tuck * 2), 0, 2);
  const n = Math.round(yaw / TURN), get = (n, p, now) => ask(style, m.K, color, fin, d, dirt, p, n, now); let P = null;
  if (want || m.part > 0){ P = get(n, m.pose, want && (first || still || big > 1)); if (m.was !== undefined && Math.abs(yaw - m.was) > .001) get(n + Math.sign(yaw - m.was), m.pose); if (o.heading > 1 && m.v < .2){ for (let j = n - 2; j > 5; j -= 3) get(j, 0); if (!m.warm && m.t > .4){ m.warm = 1; road(pxCanvas(8, 8).getContext("2d"), 0, 0, L, style, color, o, m); } } work(2.5); }      /* in the door, where a pause doesn't show: some of the turn ahead, and the side view */
  else if (o.spin === S && m.v > 4 && m.t > 1.5 && !S.uiPaused){ if (get(6, 1)) get(-6, 1); work(1.5); }      /* a slide comes without warning: its first picture is ready before it */
  m.was = yaw; m.side = want && !!P; m.part = clamp(first ? m.side ? 1 : 0 : (m.part || 0) + (m.side ? 1 : -1) * (m.dt || 0) / .13, 0, 1); if (!P) m.part = 0; m.dt = 0;
  const f = ez(m.part), a = o.ground === undefined ? 1 : o.ground; let r; if (f < 1) r = road(c, x, gy, L, style, color, f > 0 ? Object.assign({}, o, { ground:a * (1 - f) }) : o, m); if (f > 0){ const q = turned(c, x, gy, L, style, color, o, m, P, f); if (f > .5) r = q; } return r;
}
/* out of a place or into one, for the player's own bike: same call and same answer as smWreckRaw (61o) */
function out(c, cx, gy, L, w){
  const D = PX.fine || 1, b = BODIES[S.bodyIdx], l = L * D; c.save(); c.scale(1 / D, 1 / D);
  const r = live(c, cx * D - l / 2, gy * D, l, b.style, S.look.paint, Object.assign(LOOKS.opts(S.look, S.bodyIdx), { spin:S, live:1, px:D, yaw:w.dir === undefined ? w.yaw || 0 : w.dir, wheelRot:w.rot || 0, speed:w.v || 0, heading:w.dir || 0, time:S.time, damage:S.damage || 0, dirt:S.dirtLevel || 0, signal:S.signal || 0, hazard:!!S.hazard, blink:BLINK.me(), brake:(S.brake || 0) > .08, plume:true }), true); c.restore();
  const f = v => Array.isArray(v) ? typeof v[0] === "number" ? [v[0] / D, v[1] / D, ...v.slice(2)] : v.map(f) : v; for (const k in r) r[k] = typeof r[k] === "number" ? k === "front" ? r[k] : r[k] / D : k === "ind" ? { right:f(r[k].right), left:[] } : f(r[k]);
  r.ex = [];      /* no exhaust cloud between you and the bike */ if (r.front === undefined) Object.assign(r, { front:Math.sin(w.dir || 0), heads:r.lamps, tails:[r.tail] }); return r;
}

/* ---- a bike in the list of shapes, so everything that asks for a car's size finds one ---- */
for (const id in KIND){ const B = KIND[id], u = 1000 / B.len, X = x => (x - B.x0) * u, hw = B.half * u; C3[id] = { id, bike:1, len:B.len, W:B.half * 2, r:B.B[1] * u, rr:B.A[1] * u, ax:[X(B.A[0]), X(B.B[0])], sill:.16 * u, wheel:"none", turn:.001, tilt:.06, pers:0, lean:0, leanR:0, seat:X(B.seat[0]), hw:[[0, hw], [1000, hw]], sh:[[0, .7 * u], [1000, .8 * u]], top:[[0, .95 * u], [1000, .95 * u]], bot:[[0, .16 * u], [1000, .16 * u]], crease:[[0, .5 * u], [1000, .5 * u]],
  marks:[], handles:[], bumpers:[], lines:[], panes:[], lamps:[], glass:[], tail:{ y0:(B.tail[1] - .03) * u, y1:(B.tail[1] + .03) * u }, beam:[X(B.head[0]), B.head[1] * u, 0], wz:0 };
  CAR_ART[id] = { bike:1, cage:1, h:B.tall * u, r:C3[id].r, ax:C3[id].ax, sill:C3[id].sill, wheel:"none" }; PX_PROF[id] = { r:B.len / B.tall }; }
/* ---- a fall (39): the bike lies down and slides, the rider tumbles after it, gets up, walks over and lifts it ---- */
const FALL = { curl:{ hip:[0,.36], lean:1.15, near:[.42,.30], far:[.36,.24], hand:[.42,.52], arms:.2, tip:1.5 }, sit:{ hip:[0,.13], lean:-.30, near:[.58,.09], far:[.66,.08], hand:[-.30,.10], arms:.2, tip:.1 }, up:{ hip:[0,.72], lean:.55, near:[-.12,.10], far:[.24,.10], hand:[.42,.80], arms:.2, tip:.35 },
  walk0:{ hip:[0,.84], lean:.08, near:[.26,.10], far:[-.24,.12], hand:[.10,.84], arms:.2, tip:.05 }, walk1:{ hip:[0,.85], lean:.08, near:[-.22,.13], far:[.25,.10], hand:[.20,.88], arms:.2, tip:.05 }, lift0:{ hip:[-.10,.62], lean:1.0, near:[-.12,.10], far:[.16,.10], hand:[.42,.40], arms:.2, tip:.7 }, lift1:{ hip:[0,.84], lean:.34, near:[-.10,.10], far:[.18,.10], hand:[.42,.95], arms:.2, tip:.2 } };
function person(style, pose, k, paint){ return hold(["man", style, pose, k.toFixed(2), paint, man()].join("|"), () => { const w = Math.ceil(2.4 * k), h = Math.ceil(2.1 * k), ox = Math.round(1.2 * k), gy = h - Math.ceil(.10 * k), g = Sheet(w, h, k, ox, gy, null), P = ramp(paint, ""), J = FALL[pose], head = mans(g, style, J); return g.finish(0); }); }
function wreck(c, cx, gy, L, w, e){
  const style = BODIES[S.bodyIdx].style, B = KIND[style], D = PX.fine || 1, u = clamp(w.t / w.dur, 0, 1), v = clamp((w.t - w.dur) / (w.up || 1), 0, 1), ez = q => q * q * (3 - 2 * q), LD = Math.round(L * D), k = LD / B.len, dg = S.damage, pnt = S.look.paint;
  const tn = ((Math.round((w.yaw || 0) / (Math.PI / 12)) % 24) + 24) % 24, down = v ? 1 - ez(clamp((v - .56) / .36, 0, 1)) : ez(clamp(u / .10, 0, 1)), rl = Math.round(down * 8), a = pxSolidAsk(style, pnt, LD, { rider:false, damage:dg, dirt:S.dirtLevel || 0 });
  const r = hold(["fall", style, LD, pnt, tn, rl, a.o.bikeHurt, Math.round((S.dirtLevel || 0) * 4)].join("|"), () => P3.render(a.s, a.color, LD, Object.assign({}, a.o, { turn:tn * Math.PI / 12, tilt:.16, level:0, pers:0, roll:-rl / 8 * 1.38, rollAt:1 })));
  c.save(); c.scale(1 / D, 1 / D); const X = cx * D, Y = gy * D, m = r.at(500, 0, 0), px = Math.round(X - m[0]), py = Math.round(Y - r.cv.height + 4 * D), sh = (x, W, z) => { const h = Math.max(2, Math.round(.05 * k)); c.fillStyle = "rgba(5,7,11," + z + ")"; for (let y = -h; y <= h; y++){ const q = Math.round(W * Math.sqrt(1 - y * y / (h * h + 1))); c.fillRect(Math.round(x) - q, Math.round(Y) + y, q * 2, 1); } };
  /* where the rider is: thrown back while it slides, then on foot to the middle of the bike */
  const back = -1.05 * ez(clamp((u - .04) / .45, 0, 1)), at = v < .30 ? back : back + .75 * ez(clamp((v - .30) / .24, 0, 1)), pose = u < .72 ? "curl" : v < .12 ? "sit" : v < .30 ? "up" : v < .54 ? "walk" + Math.floor(v * 26) % 2 : v < .74 ? "lift0" : "lift1", hop = u < .72 ? Math.abs(Math.sin(u * 13)) * .28 * (1 - u) : 0, q = person(style, pose, k, pnt), rx = X + at * k;
  sh(X, r.cv.width * .40, .34); sh(rx, .34 * k, .30); c.drawImage(r.cv, px, py);
  c.save(); c.translate(Math.round(rx), Math.round(Y - hop * k)); if (pose === "curl"){ c.translate(0, -.36 * k); c.rotate(Math.round(u * 26) * Math.PI / 8); c.translate(0, .36 * k); } c.drawImage(q.ink, -q.ox, -q.oy); c.drawImage(q.cv, -q.ox, -q.oy); c.restore(); c.restore();
  /* metal on tarmac: pegs, bar end and pipe throw sparks back as long as it slides */
  if (down > .9 && u < .9 && !S.uiPaused && !/^(offroad|rally|desert)$/.test(S.mode) && S.cond !== "snow") for (let i = 0; i < 3; i++) if (Math.random() < (Math.abs(S.speed) - 3) / 12 * (/rain|storm/.test(S.cond) ? .4 : 1)) railSpark(1);
  const f = p => [(px + p[0]) / D, (py + p[1]) / D], N = f(r.at(1000, B.head[1] * 1000 / B.len, 0)), T = f(r.at(0, B.tail[1] * 1000 / B.len, 0)); return { noseX:N[0], tailX:T[0], roofY:gy - L * .5, beltY:gy - L * .3, exY:T[1], wxF:cx + L * .3, wxR:cx - L * .3, wy:gy - 4, lamps:[], ex:[], ind:{ right:[], left:[] }, rev:T, tail:T, bar:[], front:Math.sin(w.yaw || 0), heads:[], tails:[] };
}
/* from straight above, nose up, for the parking view */
function top(c, x, y, L, yaw){ L = Math.round(L); const b = BODIES[S.bodyIdx], a = pxSolidAsk(b.style, S.look.paint, L, { rider:true }), r = hold(["top", b.style, L, S.look.paint, man()].join("|"), () => P3.render(a.s, a.color, L, Object.assign({}, a.o, { turn:0, tilt:1.5, level:0, pers:0 }))), m = r.at(500, 0, 0); c.save(); c.translate(x, y); c.rotate(yaw - Math.PI / 2); c.drawImage(r.cv, -m[0], -r.cv.height / 2); c.restore(); }
return { of, live:w => LIVE.get(w), wreck, top, road, ride:live, out, slices, Sheet, KIND, ramp, dots, flat, tools:{ mans, lid, closed, helmet, rotor, hub, tread, joint, limb, turnBy, lp, ramp, scrape } };
})();
/* the hooks: a bike takes its own road, a car goes on as before */
P3.slices = (f => function(s, color, L, o){ return s.bike ? BIKES.slices(s, color, L, o) : f(s, color, L, o); })(P3.slices);
P3.render = (f => function(s, color, L, o){ if (!s.bike) return f(s, color, L, o); const g = BIKES.slices(s, color, L, o); let r; do r = g.next(); while (!r.done); return r.value; })(P3.render);
P3.build = (f => function(s, kit){ return s.bike ? [] : f(s, kit); })(P3.build);
pxCarSolid = (f => function(c, x, gy, L, style, color, o){ if (!BIKES.of(style)) return f(c, x, gy, L, style, color, o); o = o || {}; return typeof o.spin === "object" && o.spin ? BIKES.ride(c, x, gy, L, style, color, o) : Math.abs(o.yaw || 0) > .62 ? f(c, x, gy, L, style, color, o) : BIKES.road(c, x, gy, L, style, color, o); })(pxCarSolid);
pxDrawWheel = (f => function(c, x, y, r, rot, kind){ if (kind !== "none") return f.apply(this, arguments); })(pxDrawWheel);      /* a bike's wheels are in its picture */
pxSolidAsk = (f => function(style, color, L, o){ const a = f(style, color, L, o); if (a.s.bike){ const d = (o || {}).damage || 0; a.o.rider = o.rider !== undefined ? !!o.rider : !!("px" in o || o.live || typeof o.spin === "object"); a.o.bikeHurt = d > 72 ? 3 : d > 45 ? 2 : d > 14 ? 1 : 0; a.o.damage = a.o.bikeHurt; if (a.o.rider){ const k = "|rider" + (window.DRIVER ? DRIVER.rev : ""); a.id += k; a.key += k; } } return a; })(pxSolidAsk);
pxSolidBox = (f => function(style, o, yaw){ const B = BIKES.of(style); if (!B || yaw) return f(style, o, yaw); return { l:style === "superbike" ? .035 : 0, r:1.0, h:(o && (o.live || o.px || o.rider) ? B.tall : style === "superbike" ? 1.13 : 1.35) / B.len }; })(pxSolidBox);
/* on the shop floor a bike is about half as long as a car, so it doesn't fill the same space */
pxSolidFit = (f => function(style, o, W, H, most, yaw){ return f(style, o, BIKES.of(style) ? W * .62 : W, H, most, yaw); })(pxSolidFit);
smWreckRaw = (f => function(c, cx, gy, L, w, e){ return onBike() ? BIKES[w.kind === "out" ? "out" : "wreck"](c, cx, gy, L, w, e) : f(c, cx, gy, L, w, e); })(smWreckRaw);
