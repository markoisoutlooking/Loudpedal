/* ================================================================
   WHAT THE MOTORCYCLES LOOK LIKE. 61i moves and turns them, this file
   holds their shapes. All share the frame points and the engine place of
   their kind (BIKES.BASE), so the engine swap and the springs fit each one.
     sport    RACE the Kazeno RR   ENDURO the Kazeno Endurance   FIGHTER the Velloro Nuda
     cruiser  BOBBER the Brannock Drifter   BAGGER the Brannock Longhaul   CHOPPER the Brannock Highbar
     tall     the Rennholt Fernweg and the Nordhem Kvick, in 61j2: a sport frame that stands higher (up)
   Each is drawn whole and hurt. D holds how badly the front, the side and
   the rear were hit (pack): 1 scraped, 2 badly bent, 3 a wreck.
   tag() names what a shape belongs to: far, arm, frame, engine, pipes,
   cooler, cleaner, airbox, cover, fender, bags, belly, fairing, front, tank, seat. The engine swap
   (96h2b) takes the bike apart by those names.
   Metres, x forward from the rear axle, y up from the road.
   ================================================================ */
const BIKE_LOOKS = (() => {
const X = BIKES.tools, { rotor, hub, tread, turnBy, lp } = X;
const STEEL = ["#eef3f7","#bcc7d2","#8793a0","#56606d","#2f3743"], CHROME = ["#ffffff","#dfe9f1","#8fa3b5","#5d6a78","#e2dccb","#6b7480","#2b313b"], DARK = ["#5a6370","#3b4350","#262c35","#15181d"], BLACK = ["#444b57","#292e37","#181b21","#0c0e12"], TIRE = ["#4a515d","#2b3038","#1a1d23","#0e1014"], LEATHER = ["#6a4630","#4c3020","#352114","#20130b"], SEAT = ["#474c56","#2a2e36","#191c21","#0d0f12"], GOLD = ["#ffe08a","#e8b032","#b67a0e","#6d4705"], ALU = ["#f2f5f8","#cfd6dd","#a3adb8","#78838f","#4b555f"], CARB = ["#3c424c","#22262d","#14171b","#0b0d10"], TI = ["#efe3cf","#c9b08c","#a28a86","#6f6f8a","#474a5c"], WHITE = ["#ffffff","#e9edf1","#c3ccd5","#929daa"], GLASS = ["#b9d2e2","#7e9db3","#46607a","#22303f"], LAMP = ["#ffffff","#eaf5ff","#b9d3e8","#7d99b0"], REDL = ["#ff9a88","#ff3322","#a80d0d"], AMB = ["#ffd08a","#ff9a2a","#b85d0a"];
/* an outline written like a drawing: M x y, L x y, C x y x y x y, Q x y x y */
const S = d => { const o = [], t = d.match(/[MLCQ]|-?[\d.]+/g); let i = 0, c = "L"; const n = () => +t[i++]; while (i < t.length){ if (/[MLCQ]/.test(t[i])) c = t[i++]; const p = o[o.length-1]; if (c === "M" || c === "L"){ o.push([n(), n()]); if (c === "M") c = "L"; } else { const a = c === "C" ? [n(), n(), n(), n(), n(), n()] : [n(), n(), n(), n()]; for (let j = 1; j <= 10; j++){ const u = j / 10, v = 1 - u; o.push(c === "C" ? [0, 1].map(q => v*v*v*p[q] + 3*v*v*u*a[q] + 3*v*u*u*a[2+q] + u*u*u*a[4+q]) : [0, 1].map(q => v*v*p[q] + 2*v*u*a[q] + u*u*a[2+q])); } } } return o; };
const H = pxHash;
/* the same painter with every point moved first: something bent, or an engine put in its place */
function moved(g, f){ const w = Object.create(g); w.poly = (p, c, o) => g.poly(p.map(f), c, o); w.tube = (a, b, t, c, o) => g.tube(f(a), f(b), t, c, o); w.path = (p, t, c, o) => g.path(p.map(f), t, c, o); w.disc = (p, r, c, o) => g.disc(f(p), r, c, o); w.ring = (p, a, b, c, o) => g.ring(f(p), a, b, c, o); ["z","skin","part","soft","tag"].forEach(k => w[k] = (...a) => { g[k](...a); return w; }); return w; }
const engine = (g, id, at) => { const E = window.BIKE_SWAP && BIKE_SWAP.ENG[id]; if (E){ g.stack && g.stack(.0045, .80); E(moved(g, p => [p[0] + at[0], p[1] + at[1]])); g.stack && g.stack(0); } };

/* a shell that gets narrower to the front, the back or both. fr, bk: over how much of its length */
function hull(g, half, pts, cols, fr, bk, o){ let a = 1e9, b = -1e9; for (const p of pts){ a = Math.min(a, p[0]); b = Math.max(b, p[0]); } const l = b - a, side = (q, f) => f ? Math.sqrt(clamp(q / l / f, 0, 1)) : 1; g.z(0, half).poly(pts, cols, Object.assign({ taper:x => .30 + .70 * Math.min(side(b - x, fr), side(x - a, bk)) }, o)); return g; }
/* a handlebar runs outward as it runs back: from z0 at its middle to z1 at the grip */
function bar(g, p, t, cols, z0, z1){ if (!g.vox) return g.z(.2, .1, 1, (x, y) => { let b = 1e9, f = 0; for (let i = 1; i < p.length; i++){ const a = p[i-1], X = p[i][0] - a[0], Y = p[i][1] - a[1], u = clamp(((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y || 1), 0, 1), e = Math.hypot(a[0] + X * u - x, a[1] + Y * u - y); if (e < b){ b = e; f = (i - 1 + u) / (p.length - 1); } } return z0 + (z1 - z0) * f; }).path(p, t, cols); if (g.rail) return g.rail(p, t, cols, z0, z1); const n = p.length - 1; if (z0 < .06) g.z(0, z0 + .02).tube(p[0], p[1], t, cols); for (let i = 0; i < n; i++){ const a = z0 + (z1 - z0) * i / n, b = (z1 - z0) / n; g.z(a + b / 2, b * .75, 1).tube(p[i], p[i+1], t, cols); } }

/* ---- damage ---- */
/* where a bike was hit, packed in one number: front, side and rear, each 0 whole, 1 scraped, 2 badly bent, 3 a wreck. Gives how bad it is for the front end, the side, both, what lies in the middle, and the tail */
const pack = (f, m, r) => f + m * 4 + r * 16, hurt = D => { const d = D & 3, m = D >> 2 & 3, r = D >> 4 & 3; return { d, m, r, u:Math.max(d, m), t:Math.max(m, d - 1), e:Math.max(r, m - 1) }; };
/* bare plastic and metal where it slid: long strokes back along the bike */
function scuff(g, x, y, X1, Y1, n, s, bare){ g.skin(); const C = bare || ["#c9c5bd","#8d8a85","#55555a","#a9a59d","#3a3b3f"], L = Math.hypot(X1 - x, Y1 - y), wide = n * .0062; n = Math.round(n * 3.2);
  for (let i = 0; i < n; i++){ const h = H(s + i * 3.7), q = H(s + i * 9.1), v = (H(s + i * 5.3) - .5), l = (.10 + h * h * .75) * (1 - Math.abs(v) * .7), a = q * (1 - l), px = x + (X1 - x) * a, py = y + (Y1 - y) * a + v * wide + (H(s + i * 2.9) - .5) * .012; g.tube([px, py], [px + (X1 - x) * l, py + (Y1 - y) * l + (q - .5) * .010], .0022 + h * .0028, [C[Math.floor(H(s + i * 1.7) * C.length)]], { plain:1 }); }
  for (let i = 0; i < 9; i++){ const u = H(s + i * 6.1); g.disc([x + (X1 - x) * u, y + (Y1 - y) * u + (H(s + i * 8.7) - .5) * wide], .003 + H(s + i) * .004, [C[2]]); } }
/* a dent: dark above and light below, the other way round from a tank that is whole */
function dent(g, x, y, r, P){ const p = Array.from({ length:11 }, (_, i) => { const a = i / 11 * 6.2832, q = r * (.72 + .55 * H(i * 3.1 + x * 40)); return [x + Math.cos(a) * q * 1.45, y + Math.sin(a) * q * .8]; }); g.skin().poly(p, [P[4], P[3], P[2], P[1], P[0]], { curve:1, plain:1 }); g.poly(p.map(q => [x + (q[0] - x) * .55 + r * .18, y + (q[1] - y) * .5 + r * .12]), [P[4], P[4], P[3], P[2]], { curve:1, plain:1 });
  for (const [a, l] of [[.5, 2.3], [2.7, 2.0], [-.7, 1.7]]) g.tube([x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .3], [x + Math.cos(a) * r * l, y + Math.sin(a) * r * l * .55], .005, [P[4]], { plain:1 }), g.tube([x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .3 - .006], [x + Math.cos(a) * r * l, y + Math.sin(a) * r * l * .55 - .006], .004, [P[0]], { plain:1 }); scuff(g, x - r, y - r * .2, x + r, y, 4, x * 90); }
const zig = (a, b, n, w, s) => { const o = []; for (let i = 1; i < n; i++){ const u = i / n, d = (H(s + i * 2.3) - .5) * 2 * w * (i % 2 ? 1 : -.6); o.push([a[0] + (b[0] - a[0]) * u - (b[1] - a[1]) * d, a[1] + (b[1] - a[1]) * u + (b[0] - a[0]) * d]); } return o; };
/* broken: the outline from point a to point b tears off in a jagged line. The torn edge shows raw plastic */
function torn(g, pts, a, b, n, s, cols, o){ b = Math.min(b, pts.length - 1); a = Math.min(a, b - 1); const z = zig(pts[a], pts[b], n, .22, s), p = pts.slice(0, a + 1).concat(z, pts.slice(b)); g.poly(p, cols, o); g.skin(); const e = [pts[a], ...z, pts[b]]; for (let i = 1; i < e.length; i++) g.tube(e[i-1], e[i], .007, [i % 2 ? "#d5d0c6" : "#8f8b84"], { plain:1 }); return p; }
function crack(g, p, s){ g.skin(); for (let i = 1; i < p.length; i++){ const z = [p[i-1], ...zig(p[i-1], p[i], 5, .16, s + i), p[i]]; for (let j = 1; j < z.length; j++){ g.tube([z[j-1][0], z[j-1][1] - .004], [z[j][0], z[j][1] - .004], .004, ["#e8e4dc"], { plain:1 }); g.tube(z[j-1], z[j], .006, ["#0c0e12"], { plain:1 }); } } }
/* a seat that split: the foam comes out */
function foam(g, x, y, w, s){ g.skin().poly([[x, y], ...zig([x, y], [x + w, y + .005], 6, .20, s), [x + w, y + .005], ...zig([x + w, y + .005], [x, y], 6, .24, s + 4)], ["#f0dc9a","#d2b667","#94793a"]); }
/* oil or water that runs out and stands under it */
function leak(g, x, y, col, w){ const c = BIKES.ramp(col, ""); g.z(0, .05); if (g.vox) return; [[.92, .007], [.70, .006], [.40, .008], [.16, .006]].forEach(([u, r]) => g.poly(S(`M${x - r} ${y * u} C${x - r} ${y * u - r * 1.6} ${x + r} ${y * u - r * 1.6} ${x + r} ${y * u} L${x} ${y * u + r * 2.4}`), [c[0], c[2]], { plain:1 })); g.poly(S(`M${x - w} -.004 C${x - w * .9} .007 ${x - w * .3} .005 ${x - w * .1} .009 C${x + w * .4} .012 ${x + w * .9} .008 ${x + w} -.002 C${x + w * .5} -.013 ${x - w * .5} -.015 ${x - w} -.004`), [c[2], c[4]], { plain:1 }); }
/* a wheel that hit something: the rim is no circle any more */
function bent(g, c, r, f, wide, cols, spoke, by, fat = .30, fold = .86){ const at = (a, q) => { const u = a - f, k = 1 - by * 1.25 * Math.pow(Math.max(0, Math.cos(u - .35)), 5) - by * .5 * Math.pow(Math.max(0, Math.cos(u - 1.15)), 16) + by * .32 * Math.pow(Math.max(0, Math.cos(u - 1.9)), 4) + by * .25 * Math.pow(Math.max(0, Math.cos(u + 1.2)), 4); const X = Math.cos(a) * r * q * k, Y = Math.sin(a) * r * q * k; return [c[0] + X * fold + Y * (1 - fold) * .55 * Math.sin(a * 2 + 1), c[1] + Y]; }, loop = q => Array.from({ length:49 }, (_, i) => at(i / 48 * 6.2832, q)); g.part("hoop").z(0, wide).path(loop(1 - fat / 2), r * fat, TIRE); g.z(0, wide * .8).path(loop(1 - fat - .02), r * .06, cols); g.part("turn").z(0, .02); spoke(at); }

/* a wheel without its tire: the hoop of the rim with its well and two lips, ground and beaten out of round step by step (smRim in 61o, the same rim as on a car). d: 10 and the step. rr: how far out the rim goes */
function bareRim(g, c, r, rr, wide, cols, spoke, d){ const st = d - 10, E = smRim(st), at = (a, q) => { const k = E.f(-a), t = clamp((q / rr - .5) / .5, 0, 1.1), z = r * q * (1 - (1 - k) * Math.pow(t, 1.5)); return [c[0] + Math.cos(a) * z, c[1] + Math.sin(a) * z]; }, loop = q => Array.from({ length:73 }, (_, i) => at(i / 72 * 6.2832, q)), raw = ["#f4f7fa","#c9d1d9","#98a3af"];
  g.part("hoop").z(0, wide).path(loop(rr - .035), r * .085, cols); g.skin().path(loop(rr - .045), r * .022, [cols[cols.length - 1]]); g.path(loop(rr - .002), r * .026, st ? raw : [cols[0], cols[1] || cols[0]]);
  /* the lip lies folded over the flat spots, with a dark line under the fold, and is scraped bare here and there */
  for (const [m, h] of E.spots){ const w = .055 + h * .035, line = (q, k) => Array.from({ length:15 }, (_, i) => { const u = i / 7 - 1; return at(-m + u * h * k, rr - q - .010 * Math.sin(i * 2.1 + m * 3) - .010 * u * u); }); g.path(line(w * .5, 1.12), r * w, [raw[1], raw[1], raw[2]], { plain:1 }); g.path(line(w * .22, 1.08), r * w * .34, [raw[0]], { plain:1 }); g.path(line(w * 1.06, 1.02), r * .012, ["#0d1014"], { plain:1 }); }
  if (st) for (let i = 0; i < 72; i++) if (E.fold(-i / 72 * 6.2832) < .2 && H(i * 2.9) < .05 + st * .07){ const a = i / 72 * 6.2832; g.tube(at(a, rr - .05 * H(i)), at(a + .09, rr), r * .018, [raw[i % 3]], { plain:1 }); }
  for (const [q, l] of E.cracks) g.path([at(-q, rr + .01), at(-q + .05, rr - l * .20), at(-q - .01, rr - l * .34), at(-q + .04, rr - Math.min(.12, l * .5))].slice(0, 3), r * .014, ["#0b0d11"], { plain:1 });
  g.part("turn").z(0, .02); spoke(at); }
/* a whole tire without air: it folds under the rim and bulges out over the road, and does not turn in the picture */
function softTire(g, c, r, rr, wide, white){ const G = r * (1 - (1 - rr) * SM_SOFT), out = Array.from({ length:73 }, (_, i) => { const a = i / 72 * 6.2832, x = Math.cos(a) * r, y = Math.sin(a) * r, l = clamp((-y / G + .15) / 1.15, 0, 1); return [c[0] + x * (1 + .13 * l * l * l), c[1] + Math.max(y, -G)]; }), ring = q => Array.from({ length:73 }, (_, i) => { const a = -i / 72 * 6.2832; return [c[0] + Math.cos(a) * r * q, c[1] + Math.sin(a) * r * q]; });
  g.part("hoop").z(0, wide).poly(out.concat(ring(rr - .01)), TIRE); g.skin(); if (white) g.poly(ring(rr + (1 - rr) * .52).reverse().map(p => [p[0], Math.max(p[1], c[1] - G + r * .03)]).concat(ring(rr + (1 - rr) * .16)), ["#f6f2e6","#e9e3d2","#cbc4b1"]);
  for (const [q, w, col] of [[.86, .020, "#07080b"], [.95, .016, "#565e6b"]]){ const l = []; for (let i = 0; i <= 10; i++){ const a = -1.5708 + (i / 10 - .5) * 1.25; l.push([c[0] + Math.cos(a) * r * q * 1.05, Math.max(c[1] + Math.sin(a) * r * q, c[1] - G + r * (1 - q) * .5)]); } g.path(l, r * w, [col]); } }

/* ---- wheels ----
   d: 0 whole, 3 bent by a crash, 10 to 14 a bare rim, 17 a tire without air (BIKES.wheelAs). rr: how much of the rear and the front wheel is rim; a wheel that is put together from two of these says so itself */
const nearest = (a, step) => { const E = smRim(4), d = ((a + E.spots[0][0] + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI; return d > -step / 2 && d <= step / 2; };      /* the spoke that points at the worst flat spot */
const rimmed = (rr, f) => Object.assign(f, { rr });

/* ================= how a front end and a frame bend ================= */
const HEAD = [1.185, .86], SB = [1.41, .305], back = d => d > 2 ? -.17 : d > 1 ? -.06 : 0;      /* how far the fork is bent back, in radians round the steering head */
const ang = (p, d, h, m) => back(d) * (m || 1) * (.25 + 1.25 * Math.min(1.1, Math.hypot(p[0] - h[0], Math.min(0, p[1] - h[1])) / .6));
/* bent back round the steering head, more the further down, and pushed up so that the wheel stands on the road. B: the front axle */
const curl = (p, d, h, B, m) => { const c = turnBy(B, h, ang(B, d, h, m)), u = Math.min(1.1, Math.max(0, h[1] - p[1]) / (h[1] - B[1])), q = turnBy(p, h, ang(p, d, h, m)); return [q[0], q[1] + (B[1] * (d > 2 ? .985 : 1) - c[1]) * u]; };
const front = (g, d, h, B, m) => d > 1 ? moved(g, p => curl(p, d, h, B, m)) : g;
/* a crooked frame: the neck pushed back and down, the tube below it buckled */
const crook = (g, d, k) => d > 2 ? moved(g, p => { const u = clamp((p[0] - .62) / .62, 0, 1), v = clamp((p[1] - .22) / .5, 0, 1); return [p[0] - k * u * u * v - k * .9 * u * Math.sin(v * 3.14) * (p[1] < .75 ? 1 : 0), p[1] - k * .55 * u * u * v]; }) : g;
const arch = (c, r0, r1, a0, a1, n) => { const r = [], q = []; for (let i = 0; i <= n; i++){ const a = a0 + i / n * a1; r.push([c[0] + Math.cos(a) * r1, c[1] + Math.sin(a) * r1]); q.unshift([c[0] + Math.cos(a) * r0, c[1] + Math.sin(a) * r0]); } return r.concat(q); };

/* every look bends round its own steering head. hit(): the painter for what hangs on the fork; axle(): where the front wheel ends up */
const own = { hit(g, D){ return front(g, D & 3, this.HEAD || HEAD, this.B, this.harm); }, axle(D){ return curl(this.B, D & 3, this.HEAD || HEAD, this.B, this.harm); } };
return { S, pack, kit:{ curl, HEAD, SB, moved, engine, scuff, dent, torn, crack, front, crook, hull, bar, foam, leak, hurt, bent, bareRim, softTire, nearest, arch, own, C:{ STEEL, CHROME, DARK, BLACK, SEAT, LEATHER, GOLD, ALU, CARB, TI, WHITE, GLASS, LAMP, REDL, AMB } } };
})();
