
/* ================================================================
   GAS STATIONS AND ROADSIDE HELP, drawn on the road.
   rsForecourt  the concrete the station stands on, and its signs (64)
   rsVehicles   service van and tow truck (65)
   rsPerson     the driver or mechanic, with whatever is carried (65)
   Same finer pixels as the cars: D = PX.fine pixels per frame pixel.
   ================================================================ */
/* the slip road and forecourt in front of a station at screen x */
function rsForecourt(c, x, top, verge, ppm, T, box, night){
  const h = Math.max(6, Math.round(verge * 0.9)), l = Math.round(8.6 * ppm), r = Math.round(6.4 * ppm), run = Math.round(3.2 * ppm);
  for (let y = 0; y < h; y++){ const k = y / h, a = Math.round(run * (1 - k)), col = T.c("#9b9a92", k > 0.8 ? -0.10 : (y % 5 === 0 ? 0.03 : 0)); box(x - l - Math.round(run * k), top - h + y, l + r + Math.round(run * k) * 2, 1, col); }
  for (let i = -2; i < 3; i++) box(x + i * Math.round(3 * ppm), top - h, 1, h, T.c("#7e7d76"));
  for (let i = 0; i < 4; i++) box(x - Math.round((5.6 - i * 1.9) * ppm), top - Math.round(h * 0.35), Math.round(1.1 * ppm), 1, T.c("#e8c44a"));
}

/* flat shapes in metres, drawn at the finer pixel size with a dark rim */
function rsPaint(c, x, y, ppm, flip, list){
  const D = PX.fine || 1, k = ppm * D; c.save(); c.scale(1 / D, 1 / D); const X = Math.round(x * D), Y = Math.round(y * D);
  const R = (a, b, w, h, g) => { const x0 = Math.round((flip ? -(a + w) : a) * k), y0 = Math.round(-(b + h) * k); c.fillRect(X + x0 - g, Y + y0 - g, Math.max(1, Math.round(w * k)) + g * 2, Math.max(1, Math.round(h * k)) + g * 2); };
  c.fillStyle = "#0c0e13"; for (const q of list) if (!q[5]) R(q[0], q[1], q[2], q[3], 1);
  for (const q of list){ c.fillStyle = q[4]; R(q[0], q[1], q[2], q[3], 0); }
  c.restore();
}
/* what is carried, in metres from the hand that holds it */
const RS_PROP = {
  can:[[-0.17, -0.44, 0.34, 0.42, "#d3281f"], [0.10, -0.42, 0.06, 0.38, "#8f150f", 1], [-0.14, -0.26, 0.2, 0.05, "#ffd21f", 1], [-0.09, -0.02, 0.18, 0.06, "#8f150f"], [0.12, -0.06, 0.2, 0.06, "#ffd21f"]],
  jug:[[-0.13, -0.42, 0.26, 0.40, "#2f9e55"], [0.07, -0.42, 0.05, 0.40, "#1d6b38", 1], [-0.10, -0.30, 0.16, 0.14, "#eaf7ea", 1], [0.02, -0.02, 0.10, 0.08, "#f4f2ec"]],
  box:[[-0.22, -0.32, 0.44, 0.30, "#2a2f39"], [-0.17, -0.22, 0.12, 0.10, "#ffd21f", 1], [0.05, -0.02, 0.06, 0.07, "#e23b2e"], [-0.09, -0.02, 0.06, 0.07, "#8a939e"]] };
/* the driver or a mechanic. Tires are done on one knee, the rest standing at the car */
function rsPerson(c, x, y, ppm, m, t, prop){
  const D = PX.fine || 1, crew = !!m.crew, tire = prop === "tire", o = { fit:crew ? PX_FIT.crew : PX_FIT.driver, dir:m.busy ? 1 : m.dir, t }, w = Math.sin(t * 13);
  c.fillStyle = "rgba(6,8,12,.34)"; c.fillRect(Math.round(x - 0.36 * ppm), Math.round(y) - 1, Math.round(0.72 * ppm), 2);
  const wheel = (X, Y) => { const q = Math.round(0.33 * ppm); if (window.SHOP_ROOM && SHOP_ROOM.put(c, "tire", X, Y + 0.36 * ppm, 0.72 * ppm, false, true)) return; pxDisc(c, X, Y, q, "#14161a"); pxDisc(c, X, Y, Math.round(q * 0.6), "#8b95a2"); pxDisc(c, X, Y, Math.max(1, Math.round(q * 0.22)), "#2b2f37"); };
  const thing = (X, Y, dir, tilt) => { const L = RS_PROP[prop]; if (!L) return; if (!tilt) return rsPaint(c, X, Y, ppm, dir < 0, L); c.save(); c.translate(Math.round(X), Math.round(Y)); c.rotate(tilt); rsPaint(c, 0, 0, ppm, false, L); c.restore(); };
  if (m.walk){ m.step = (m.step || 0) + Math.abs(m.dist - (m.was === undefined ? m.dist : m.was)) / 1.07; o.walk = m.step; } m.was = m.dist;      /* one full step is 60 hundredths of 1.78 m */
  if (m.busy && tire){ o.kneel = 1; o.look = .12; o.near = [23 + w * .8, 24 + w * 1.6]; o.far = [24, 32 - w]; o.held = () => wheel(Math.round(x + 0.66 * ppm), Math.round(y - 0.33 * ppm)); }
  else if (m.busy){ const can = prop === "can"; o.lean = can ? .10 : .26; o.look = .18; o.near = [can ? 22 : 24, (can ? 60 : 66) + w * .5]; o.far = [can ? 21 : 27, can ? 55 : 63]; o.held = (X, Y) => thing(X, Y, 1, prop === "box" ? 0 : can ? .55 : .8); }
  else if (m.has && tire){ o.near = [16, 47]; o.far = [20, 45]; o.lean = .04; o.held = () => wheel(Math.round(x + (m.dir < 0 ? -0.36 : 0.36) * ppm), Math.round(y - 0.80 * ppm)); }
  else if (m.has){ o.near = [5, 51]; o.held = (X, Y, dir) => thing(X, Y, dir, 0); }
  if (!rsPuppet(c, x, y, 1.78 * ppm / 100, o, m, t)) pxPerson(c, x, y, 1.78 * ppm * D, o, D);
}
/* the same pose on the shop's detailed puppet (96h4), once its pictures are loaded */
function rsPuppet(c, x, y, K, o, m, t){
  const R = window.SHOP_ROOM; if (!R || !R.atlas()) return false; const dt = Math.min(.1, Math.max(0, t - (m.pt === undefined ? t : m.pt))), e = r => 1 - Math.exp(-dt * r), z = m.pose || (m.pose = { b:0, f:o.dir, lean:0, look:0, k:0, near:[-1, 47.6], far:[7, 47.8] }); m.pt = t;
  const wk = o.walk !== undefined, step = o.walk || m.step || 0; z.b += ((wk ? 1 : 0) - z.b) * e(10); z.f += (o.dir - z.f) * e(12); z.k += ((o.kneel ? 1 : 0) - z.k) * e(6); z.lean += ((o.lean || 0) + (o.kneel ? .2 : 0) - z.lean) * e(7); z.look += ((o.look || 0) - z.look) * e(6);
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), b = z.b, gait = Math.cos(step * Math.PI * 2), P = R.rig(mix(mix([-.2, 50], [0, 48.4 + Math.cos((step - .3) * Math.PI * 4) * 1.1], b), [-1, 27], z.k), z.lean + .06 * b, Math.sin(t * 1.9) * .3);
  z.near = mix(z.near, o.near || (wk ? P.swing(P.shN, -.42 * gait) : [-1, 47.6]), e(wk ? 18 : 10)); z.far = mix(z.far, o.far || (wk ? P.swing(P.shF, .42 * gait) : [7, 47.8]), e(wk ? 18 : 10));
  P.fN = mix(mix([-2.8, 4, 0], R.foot(step), b), [15, 4, 0], z.k); P.fF = mix(mix([5.4, 4, 0], R.foot(step + .5), b), [-21, 6, 1.15], z.k); P.near = z.near; P.far = z.far; P.tip = z.lean * .5 + z.look; P.fistN = !!(m.has || m.busy); P.fistF = !!m.busy; P.who = m.who || (m.crew ? "crew" : "driver"); P.bright = true; if (m.crew) P.rag = .05;
  const face = (z.f < 0 ? -1 : 1) * Math.max(.4, Math.abs(z.f)); return R.body(c, x, y, K, face, P, o.held && (g => { c.save(); c.scale(1 / (face * K), 1 / K); c.translate(-x, -y); c.imageSmoothingEnabled = false; o.held(x + g[0] * K * face, y - g[1] * K, z.f < 0 ? -1 : 1); c.restore(); }));
}
/* an orange beacon that turns */
function rsBeacon(c, x, y, L, t){ const on = Math.sin(t * 9) > -0.2, w = Math.max(3, Math.round(L * 0.05)); c.fillStyle = "#14161b"; c.fillRect(Math.round(x - w) - 1, Math.round(y) - 1, w * 2 + 2, 5); c.fillStyle = on ? "#ffb52e" : "#8a5510"; c.fillRect(Math.round(x - w), Math.round(y), w * 2, 3); if (on) rlGlow(c, x, y + 1, L * 0.14, "255,170,40", 0.34); }
function rsVehicle(c, v, e, ph){
  const L = Math.round(v.len * e.ppm * (1 + v.lat * 0.10)), x = Math.round(e.onX(v.dist) - L / 2), g = e.yOf(v.dist, v.lat), m = L / v.len; if (x + L < -80 || x > e.VW + 80) return;
  /* what stands in the bed is painted first, so the side of the truck hides its feet. Where the bed is, the truck told us last frame */
  const G = v.geo && v.geo.L === L ? v.geo : null, tail = G ? x + G.tail : 0, bed = G ? g - G.bed : 0, a = (tail - x) / m;
  if (G && v.kind !== "tow") rsPaint(c, x, bed, m, false, [[a + 0.40, 0, 0.85, 0.80, "#c81e1e"], [a + 0.40, 0.62, 0.85, 0.12, "#ef6256", 1], [a + 0.40, 0, 0.12, 0.80, "#7d120d", 1], [a + 0.62, 0.80, 0.22, 0.10, "#8b95a2"], [a + 1.36, 0, 0.62, 0.66, "#3a414d"], [a + 1.36, 0.56, 0.62, 0.07, "#8b95a2", 1]]);
  if (G && v.kind === "tow") rsBoom(c, v, m, tail, g, ph);
  const r = pxCarFine(c, x, g, L, "pickup", v.kind === "tow" ? "#f2f3f5" : "#ffb81f", { spin:v, wheelRot:v.dist / 0.33, brake:!!v.brake, reverse:!!v.rev, hazard:v.speed < 0.6, time:e.now, night:e.night, lights:true, speed:v.speed, seed:12, lenM:v.len, hurt:v._hurt, wheelKind:"steelie", rim:"#aab2bd" });
  v.geo = { L, tail:Math.min(r.tailX, r.noseX) - x, bed:g - r.beltY - 0.30 * m };
  if (v.kind === "tow") rsWrecker(c, v, m, Math.min(r.tailX, r.noseX), g, Math.min(r.wxR, r.wxF), r, e); else rsBeacon(c, (r.noseX + r.tailX) / 2 + L * 0.02, r.roofY - 4, L, e.now);
}
/* a thick bar between two points in fine pixels, dark rim and a light upper edge */
function rsBar(c, x0, y0, x1, y1, w, col, hi){ const l = (q, f) => { c.lineWidth = q; c.strokeStyle = f; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }; c.lineCap = "butt"; l(w + 2, "#0c0e13"); l(w, col); if (hi){ const n = Math.hypot(x1 - x0, y1 - y0) || 1, k = w * .27; c.lineWidth = Math.max(1, w * .22); c.strokeStyle = hi; c.beginPath(); c.moveTo(x0 + (y1 - y0) / n * k * Math.sign(x1 - x0 || 1), y0 - Math.abs(x1 - x0) / n * k); c.lineTo(x1 + (y1 - y0) / n * k * Math.sign(x1 - x0 || 1), y1 - Math.abs(x1 - x0) / n * k); c.stroke(); } }
/* tow truck, behind its body: mast, ram, two-part boom, winch, cable and the wheel lift that slides under the car. All from the tail, in metres */
function rsBoom(c, v, m, tail, g, ph){
  const D = PX.fine || 1, k = m * D, h = S.help, up = h ? h.lift : 0, out = ph === "lift" || ph === "haul" ? 1 : ph === "reverse" ? Math.min(1, h.t / 1.2) : 0, X = a => tail * D + a * k, Y = a => g * D - a * k; c.save(); c.scale(1 / D, 1 / D);
  const tipX = -.45 - out * .45, tipY = 2.05 + up * .10, midX = .55, midY = 1.95;
  rsBar(c, X(1.42), Y(1.3), X(1.30), Y(2.02), .20 * k, "#2f353f", "#59626e"); rsBar(c, X(.95), Y(1.35), X(.62), Y(1.86), .09 * k, "#c3ccd6", "#ffffff");
  rsBar(c, X(midX), Y(midY - .02), X(tipX), Y(tipY), .11 * k, "#aab2bd", "#e8edf3"); rsBar(c, X(1.42), Y(1.72), X(midX - .15), Y(midY), .19 * k, "#c8281f", "#f0695c");
  pxDisc(c, Math.round(X(1.18)), Math.round(Y(1.52)), Math.round(.17 * k), "#0c0e13"); pxDisc(c, Math.round(X(1.18)), Math.round(Y(1.52)), Math.round(.13 * k), "#8b95a2"); const a = up * 14; c.strokeStyle = "#2b303a"; c.lineWidth = Math.max(1, .03 * k); for (let i = 0; i < 3; i++){ c.beginPath(); c.moveTo(X(1.18) - Math.cos(a + i * 1.05) * .12 * k, Y(1.52) - Math.sin(a + i * 1.05) * .12 * k); c.lineTo(X(1.18) + Math.cos(a + i * 1.05) * .12 * k, Y(1.52) + Math.sin(a + i * 1.05) * .12 * k); c.stroke(); }
  c.strokeStyle = "#dfe5ec"; c.lineWidth = Math.max(1, .025 * k); const hookY = out ? .62 + up * .30 : 1.25; c.beginPath(); c.moveTo(X(1.18), Y(1.66)); c.lineTo(X(tipX), Y(tipY + .07)); c.lineTo(X(tipX), Y(hookY)); c.stroke(); pxDisc(c, Math.round(X(tipX)), Math.round(Y(tipY)), Math.round(.09 * k), "#0c0e13"); pxDisc(c, Math.round(X(tipX)), Math.round(Y(tipY)), Math.round(.06 * k), "#ffc82e");
  c.strokeStyle = "#ffc82e"; c.lineWidth = Math.max(1.5, .06 * k); c.beginPath(); c.arc(X(tipX), Y(hookY - .09), .08 * k, -Math.PI * .5, Math.PI * .8); c.stroke();
  /* the wheel lift: folded up behind the truck, or flat and slid out under the nose */
  if (out < .05) rsBar(c, X(-.12), Y(.55), X(-.12), Y(1.25), .12 * k, "#ffc82e", "#fff0b0"); else { const y = .22 + up * .30; rsBar(c, X(.5), Y(.42), X(-.12), Y(y + .02), .13 * k, "#3a414d", "#6b7582"); rsBar(c, X(-.05), Y(y), X(-.12 - out * 1.55), Y(y), .10 * k, "#ffc82e", "#fff0b0"); }
  c.restore();
}
/* and over its body: tool lockers, chevrons, stripe, rack, light bar */
function rsWrecker(c, v, m, tail, g, wheel, r, e){
  const D = PX.fine || 1, k = m * D, X = a => Math.round(tail * D + a * k), Y = a => Math.round(g * D - a * k), R = (a, b, w, h, f) => { c.fillStyle = f; c.fillRect(X(a), Y(b + h), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))); }, W = (wheel - tail) / m, top = (g - r.beltY) / m - .26, cab = 1.74, lo = .88, u = 1 / k; c.save(); c.scale(1 / D, 1 / D);
  R(-.10 - u, lo - u, cab + .10 + u * 2, top - lo + .12 + u * 2, "#0c0e13"); R(-.10, lo, cab + .10, top - lo + .12, "#c8281f"); R(-.10, top + .04, cab + .10, .08, "#aab2bd"); R(-.10, top + .10, cab + .10, .02, "#eef2f6"); R(-.10, lo, cab + .10, .06, "#7d120d");
  for (let i = 0; i < 3; i++){ const a = .10 + i * .54; R(a, lo + .09, .49, top - lo - .13, "#7d120d"); R(a + u, lo + .09 + u, .49 - u * 2, top - lo - .13 - u * 2, "#d8392e"); R(a + u, top - .06, .49 - u * 2, u, "#ff8a7c"); R(a + .19, lo + .09 + (top - lo) * .28, .12, .045, "#dfe5ec"); }
  for (let i = 0; i < 6; i++) R(-.10, lo + .02 + i * (top - lo) / 6, .15, (top - lo) / 6 - u, i % 2 ? "#ffc82e" : "#16191e"); R(-.10, lo + .10, .05, .14, "#ff5a48");
  R(W - .62, lo - .30, .10, .30, "#16191e"); R(-.10, .62, .24, .08, "#3a414d"); R(-.10, .69, .24, .02, "#8b95a2");
  /* rack behind the cab, light bar on the roof */
  R(cab - .10, top + .1, .09, .78, "#0c0e13"); R(cab - .08, top + .1, .05, .76, "#59626e"); for (let i = 0; i < 4; i++) R(cab - .16, top + .24 + i * .16, .12, .04, "#8b95a2");
  const lx = ((r.noseX + r.tailX) / 2 - tail) / m - .30, ly = (g - r.roofY) / m + .02, f = Math.floor(e.now * 9) % 6; R(lx - u, ly - u, 1.0 + u * 2, .15 + u * 2, "#0c0e13"); for (let i = 0; i < 5; i++) R(lx + i * .20, ly, .20 - u, .15, i === 2 ? "#e8edf3" : (i + f) % 3 ? "#9a5c10" : "#ffc04a");
  c.restore(); const gx = tail + (lx + .2 + (f % 3) * .3) * m, gy = g - (ly + .08) * m; rlGlow(c, gx, gy, m * .9, "255,170,40", .42);
}
function rsDraw(c, near, e){
  const h = S.help; for (const v of [S.leaver, h && h.veh]) if (v && (v.lat > e.heroLat + 0.05) === near) rsVehicle(c, v, e, h && h.ph);
  if (near && h && h.man) rsPerson(c, e.onX(h.man.dist), e.yOf(S.distance, S.lat + 0.14), e.ppm * 1.06, h.man, e.now, h.c && h.c.prop);
  /* the straps that hold the front wheel on the lift go over the car */
  if (near && h && h.veh && h.veh.kind === "tow" && (h.ph === "lift" || h.ph === "haul")){ const u = e.ppm, L = carLen() * u * (1 + S.lat * .10), x = e.onX(S.distance) + L * .25, y = e.yOf(S.distance, S.lat) - h.lift * L * .035, D = PX.fine || 1; c.save(); c.scale(1 / D, 1 / D); const q = .34 * u * D; rsBar(c, x * D - q * 1.05, y * D - .10 * u * D, x * D + q * 1.4, y * D - .10 * u * D, .09 * u * D, "#ffc82e", "#fff0b0"); c.strokeStyle = "#14161a"; c.lineWidth = q * .34; c.beginPath(); c.arc(x * D, y * D - q, q * .98, -Math.PI * .92, -Math.PI * .08); c.stroke(); c.strokeStyle = "#ffc82e"; c.lineWidth = q * .22; c.stroke(); c.restore(); }
  if (near && h && h.c && h.c.id === "flat" && (h.ph === "work")){ const x = e.onX(S.distance - carLen() * 0.30), y = e.yOf(S.distance, S.lat), u = e.ppm; rsPaint(c, x + 0.62 * u, y, u, false, [[0, 0, 0.5, 0.08, "#c81e1e"], [0.18, 0.08, 0.12, 0.16, "#8b95a2"]]); }
}
