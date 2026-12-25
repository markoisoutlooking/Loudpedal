
/* =====================================================================
   CUTAWAY.sim(o) works out one cycle of one cylinder, 720 degrees of the
   crank, from the gas laws: o = { E, rpm, gas 0..1, boost bar, adv degrees
   before the top, temp of the coolant, c: worn parts by the ids of
   ENGINE_PARTS, 0 new to 1 broken, fire:false for a compression test }.
   It gives p (bar), T (C), V, m (mass left), burnt, imep, peak, knock, and
   lost: how much leaked away. The picture, the graph, the compression
   test in the repair shop and the mechanic's words all read these.
   0 = top, intake starts; 180 bottom; 360 top, it fires; 540 bottom.
   CUTAWAY.open({ E, c, title, sub, parts:[[id,name]], pick(id) })
   parts and pick turn it into a hunt for the fault: tap the part.
   ===================================================================== */
window.CUTAWAY = (function(){
"use strict";
var $ = function(i){ return document.getElementById(i); }, RAD = Math.PI / 180, CR = 43, ROD = 140, CY = -215, TILT = .349, sin = Math.sin, cos = Math.cos;
var ratio = function(E){ return E.diesel ? 17 : E.turbo ? 9.6 : 11.2; }, squash = function(E){ return ratio(E); };
/* cam lobes are two circles, so the lift is plain geometry */
var lift = function(th, mid){ var a = ((th - mid) % 720 + 1080) % 720 - 360; return Math.max(0, 17 * cos(a / 2 * RAD) - 8); }, IN = 112, OUT = 608, IVC = 236, EVO = 484;
var pinY = function(th){ var x = CR * sin(th * RAD); return CY + CR * cos(th * RAD) + Math.sqrt(ROD * ROD - x * x); };
function sim(o){
  var E = o.E, c = o.c || {}, rpm = Math.max(120, o.rpm), n = 720, r = ratio(E), Vc = 1 / (r - 1), top = CY + CR + ROD, p = new Float32Array(n + 1), T = new Float32Array(n + 1), V = new Float32Array(n + 1), M = new Float32Array(n + 1), B = new Float32Array(n + 1), i;
  var ms = 1000 / (rpm * 6), g = 1.33, fire = o.fire !== false, coolant = o.temp || 90, map = E.diesel ? 1 : .28 + .72 * o.gas, boost = (o.boost || 0) * (1 - .85 * (c.turbo || 0)); map += boost;
  /* leaks: how fast gas escapes per ms and bar. Worn rings, a valve that won't close, a burnt gasket */
  var L = { rings:.0018 + .030 * Math.pow(c.pistons || 0, 1.3), valve:.055 * Math.pow(c.valves || 0, 1.3), gasket:.024 * Math.pow(c.gasket || 0, 1.2) }, lk = L.rings + L.valve + L.gasket, lost = { rings:0, valve:0, gasket:0 };
  for (i = 0; i <= n; i++) V[i] = Vc + (top - pinY(i)) / (2 * CR);
  var ram = clamp((rpm - 300) / 3200, 0, 1), Ti = 305 + (coolant - 60) * .5 + boost * 28, m0 = 1, ivc = 0; p[0] = 1.05; T[0] = 700; M[0] = Vc * .5; B[0] = 1;
  var adv = o.adv, delay = E.diesel ? 3 : 5, start = 360 - adv + delay, dur = (E.diesel ? 42 : 34 + rpm / 260) * (1 + (c.plugs || 0) * .7) * (1.25 - .25 * Math.min(1, map)), spark = !(o.miss) && fire, q = (E.diesel ? 24 * o.gas : 25.5) * (1 - .05 * (c.plugs || 0)), wet = (c.gasket || 0) * 4, x0 = 0, ign = 0, knock = 0, end = 0, W = 0, peak = 0, at = 0;
  for (i = 1; i <= n; i++){
    var dV = V[i] - V[i - 1], a = lift(i, IN), b = lift(i, OUT);
    if (i < IVC){ var pi = map * (1 - .09 * Math.pow(rpm / 7000, 2) * (i < 180 ? 1 : .3)); p[i] = i < 24 ? p[i - 1] + (pi - p[i - 1]) * .12 : pi; if (i > 190) p[i] = pi * Math.pow(V[190] / V[i], (i > 215 ? 1.1 : .5) * ram); M[i] = p[i] * V[i] / (Ti / 300); T[i] = Ti; if (i < 40) T[i] = T[i - 1] + (Ti - T[i - 1]) * .1; B[i] = 0; ivc = M[i]; m0 = ivc; continue; }
    if (i < EVO){
      var x = 0; if (spark && i > start){ x = 1 - Math.exp(-5 * Math.pow((i - start) / dur, 2.4)); if (knock) x = Math.max(x, x0 + (1 - x0) * .35); } var dx = Math.max(0, x - x0); x0 = Math.max(x0, x); B[i] = x0;
      var Tk = T[i - 1], loss = .0011 * ms * (Tk - (coolant + 340)) * (1 + (c.cooling || 0) * -.2) * .55, dQ = dx * q * M[i - 1] - loss * .06 - wet * dx * .8 * m0;
      var pr = p[i - 1], f = lk * ms * Math.max(0, pr - 1) * .30; var dm = Math.min(.05, f) * M[i - 1]; lost.rings += dm * L.rings / lk; lost.valve += dm * L.valve / lk; lost.gasket += dm * L.gasket / lk;
      M[i] = M[i - 1] - dm; pr = (pr * V[i - 1] - dm * Tk / 300 * g + (g - 1) * dQ - pr * dV * (g - 1)) / V[i]; p[i] = Math.max(.35, pr); T[i] = p[i] * V[i] / Math.max(.02, M[i]) * 300;
      /* the mix ahead of the flame cooks: if it lights by itself before the flame gets there, that is knock */
      if (fire && !E.diesel && x0 < .92 && !knock && i > 300){ var Tu = Ti * Math.pow(p[i] / Math.max(.3, map), .245) * (1 + (coolant - 90) * .0014); ign += ms * Math.pow(p[i], 1.7) * Math.exp(-3800 / Tu) * .036; if (ign > 1){ knock = (1 - x0) * p[i] / 30; end = i; } }
      if (p[i] > peak){ peak = p[i]; at = i; } W += (p[i] + p[i - 1]) / 2 * dV; continue; }
    p[i] = p[i - 1] + (1.06 + rpm / 60000 - p[i - 1]) * Math.min(1, b * .045 + .004 + ms * .12); B[i] = B[i - 1]; T[i] = T[i - 1] * Math.pow(p[i] / p[i - 1], .24); M[i] = p[i] * V[i] / (T[i] / 300); W += (p[i] - 1) * dV;
  }
  if (knock) for (i = end; i < Math.min(n, end + 60); i++) p[i] += sin((i - end) * 1.3) * knock * 9 * Math.exp(-(i - end) / 18);
  for (i = 0; i <= n; i++) T[i] -= 273;
  return { p:p, T:T, V:V, m:M, burnt:B, imep:W, peak:peak, at:at, knock:knock, knockAt:end, lost:lost, start:spark ? start : 1e9, dur:dur, spark:spark, adv:adv, map:map, m0:m0, rpm:rpm, E:E, c:c };
}
/* the spark an engine computer would pick: earlier with revs and light gas, later under boost */
function timing(E, rpm, gas, boost){ return Math.round(E.diesel ? 6 + rpm / 900 : 10 + 14 * Math.min(1, rpm / 4000) + 10 * (1 - gas) - boost * 9); }
/* what a gauge in the spark plug hole shows while the starter turns the engine */
function test(E, c){ return sim({ E:E, c:c, rpm:240, gas:1, adv:0, temp:80, fire:false }).peak; }

/* ---------- the picture ---------- */
var PIC = {}, ready = 0; function load(){ if (load.done) return; load.done = 1; Object.keys(CUT_PICS).forEach(function(k){ var q = CUT_PICS[k], im = new Image(); im.onload = function(){ PIC[k] = im; ready++; }; im.src = q[4]; }); }
function put(c, k, x, y, a, sx){ var q = CUT_PICS[k], im = PIC[k]; if (!im) return; c.save(); c.translate(x, -y); if (a) c.rotate(a); if (sx) c.scale(sx, 1); c.drawImage(im, q[2] - q[0] / 2, -q[3] - q[1] / 2, q[0], q[1]); c.restore(); }
var INP = [[-112, 86], [-88, 72], [-50, 52], [-33, 38], [-20, 14]], EXP = [[20, 14], [33, 38], [50, 52], [88, 46], [112, 41]];
function along(P, t){ var n = P.length - 1, f = Math.max(0, Math.min(.9999, t)) * n, i = Math.floor(f), u = f - i, g = function(k){ return P[Math.max(0, Math.min(n, k))]; }, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), h = function(j){ return .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u); }; return [h(0), h(1)]; }
var seat = function(s){ return [s * 19.5, 12]; }, axis = function(s, t){ return [s * 19.5 + s * sin(TILT) * t, 12 + cos(TILT) * t]; };
function heat(T){ var k = Math.max(0, Math.min(1, (T - 300) / 2100)); return k < .4 ? [255, 70 + k * 200, 20] : [255, 150 + (k - .4) * 170, 30 + (k - .4) * 330]; }
var rgba = function(a, k){ return "rgba(" + a.map(Math.round).join(",") + "," + k + ")"; };
/* everything that flies about: gas in the cylinder keeps its place relative to the piston, so it squeezes with it */
function fresh(){ return { th:20, cyc:0, gas:[], fly:[], smoke:[], hit:0, flash:0, jar:0, sparkT:9, said:-1 }; }
function draw(c, w, h, st, q, o){
  var th = st.th, i = Math.min(719, Math.floor(th)), E = q.E, bad = q.c, now = performance.now() / 1000, py = pinY(th), playY = 0, B = bad.bearings || 0;
  var Z = st.zoom || 0, s = Math.min(h / 524, w / 268) * (1 + Z * 1.05), ox = w * (o && o.cx || .5), oy = h / 2 - (76 + Z * -40) * s; c.save(); c.translate(ox + st.jar * sin(now * 90) * 2, oy + 0); c.scale(s, s); c.imageSmoothingQuality = "high";
  put(c, "body", 0, 0); var K = function(fn){ c.save(); c.globalCompositeOperation = "lighter"; fn(); c.restore(); };
  /* coolant: blue when cool, orange when it boils; low when it leaks */
  var hot = Math.max(bad.cooling || 0, (bad.belt || 0) * .8, (bad.gasket || 0) * .45), cool = hot > .5 ? [214, 110, 40] : hot > .2 ? [120, 130, 170] : [46, 130, 205], lev = 7 + 91 * (bad.cooling ? .55 : 0) * (bad.cooling || 0); 
  c.fillStyle = rgba(cool, .62); for (var sd = -1; sd <= 1; sd += 2){ c.fillRect(sd < 0 ? -65 : 51.5, lev, 13.5, 98 - lev); c.beginPath(); c.arc(sd * 66, -13, 9, 0, 7); c.arc(sd * 7.5, -46, 6, 0, 7); if (!(bad.cooling > .3)) c.fill(); }
  c.fillStyle = "rgba(225,240,255,.75)"; var nb = Math.round(5 + hot * 18), run = bad.belt ? .12 : 1; for (var k = 0; k < nb; k++) for (sd = -1; sd <= 1; sd += 2){ var u = (pxHash(k * 3.1 + sd) + now * (.16 + pxHash(k) * .15) * (run + hot)) % 1, yy = 96 - u * (94 - lev); c.beginPath(); c.arc(sd * (54 + pxHash(k * 7 + sd) * 8.5), yy, .7 + pxHash(k * 5) * (1 + hot * 1.6), 0, 7); c.fill(); }
  /* oil in the pan, and what the crank throws about */
  var oilLow = bad.oil || 0, lv = 292 + oilLow * 26; c.fillStyle = bad.gasket > .4 ? "#a08a62" : bad.bearings > .5 ? "#5f4a1c" : "#b9811f"; c.beginPath(); c.moveTo(-97, 318); for (k = -97; k <= 97; k += 8) c.lineTo(k, lv + sin(now * 3 + k * .09) * 1.4); c.lineTo(97, 318); c.quadraticCurveTo(97, 321, 90, 321); c.lineTo(-90, 321); c.quadraticCurveTo(-97, 321, -97, 318); c.fill(); if (bad.bearings > .3){ c.fillStyle = "#e8d9a0"; for (k = 0; k < 14 * bad.bearings; k++) if (sin(now * 5 + k * 2) > 0) c.fillRect(-85 + pxHash(k) * 170, lv + 3 + pxHash(k + 9) * 12, 1.4, 1); }
  /* the gas in the cylinder */
  var a = lift(th, IN), b = lift(th, OUT), stuck = (bad.valves || 0) > .15 ? 1.2 + bad.valves * 2.8 : 0, eb = Math.max(b, stuck), topY = py + 32, T = q.T[i], P = q.p[i], x = q.burnt[i], open = function(){ c.beginPath(); c.moveTo(-43, 0); c.lineTo(-43, -topY); c.lineTo(43, -topY); c.lineTo(43, 0); c.lineTo(38, -3); c.lineTo(0, -17.3); c.lineTo(-38, -3); c.closePath(); };
  c.save(); open(); c.clip(); var dens = Math.min(.62, .05 + P / 55), lit = x > 0 && i >= q.start && i < 520;
  c.fillStyle = i < 356 || !lit && i < 500 ? E.diesel ? rgba([110, 165, 220], .10 + dens * .6) : rgba([92, 140, 190], .13 + dens * .7) : rgba([96, 84, 78], i > 600 ? .35 : .5); c.fillRect(-44, -20, 88, -topY + 22);
  if (lit){ var R = 6 + 82 * Math.pow(Math.min(1, (i - q.start) / q.dur), .8), hc = heat(T), cy0 = E.diesel ? -topY - 6 : -13; if (q.knockAt && i > q.knockAt) R = 90; var gr = c.createRadialGradient(0, cy0, 0, 0, cy0, R), fade = Math.max(0, Math.min(1, (T - 500) / 900)); gr.addColorStop(0, rgba([255, 250, 225], .95 * fade)); gr.addColorStop(.55, rgba(hc, .9 * fade)); gr.addColorStop(.93, rgba([255, 110, 30], .75 * fade)); gr.addColorStop(1, "rgba(255,80,10,0)"); c.fillStyle = gr; c.fillRect(-44, -20, 88, -topY + 22);
    if (R < 80){ c.strokeStyle = "rgba(255,240,190,.9)"; c.lineWidth = 1.6; c.beginPath(); for (k = 0; k <= 26; k++){ var an = k / 26 * 6.283, rr = R * (.95 + .07 * sin(k * 5.1 + th * .3)); c.lineTo(cos(an) * rr, cy0 + sin(an) * rr); } c.stroke(); } }
  st.gas.forEach(function(g){ var gx = g.x * 41, gy = -(17 - Math.abs(gx) * .4) * (1 - g.y) + g.y * -topY; var dd = Math.hypot(gx, gy + 13), done = lit && dd < R || i > 500 && x > .5 || i > 500 && !g.f; c.fillStyle = done ? lit && T > 900 ? "rgba(255,236,170,.9)" : "rgba(150,135,125,.75)" : g.f ? "rgba(255,190,70,.95)" : "rgba(190,225,255,.85)"; c.beginPath(); c.arc(gx, gy, g.f ? 1.25 : 1, 0, 7); c.fill(); });
  if (E.diesel && i > 352 - q.adv + 10 && i < 385 && q.spark){ c.strokeStyle = "rgba(255,220,130,.8)"; c.lineWidth = 1.3; for (k = -3; k <= 3; k++) if (k){ c.beginPath(); c.moveTo(0, -12); c.lineTo(k * 12, -12 + 14); c.stroke(); } }
  if (bad.gasket > .2 && (i < 200 || i > 640)){ c.fillStyle = "rgba(90,190,255,.9)"; for (k = 0; k < 5 * bad.gasket + 1; k++){ u = (now * 1.3 + k * .21) % 1; c.beginPath(); c.arc(43 - u * 9, 1 + u * u * 60, 1.5, 0, 7); c.fill(); } }
  c.restore();
  /* ports: air coming in, burnt gas going out */
  var flow = function(PATH, on, col, n, w0, sp, back){ if (on < .05) return; for (k = 0; k < n; k++){ var t = (pxHash(k * 2.7) + st.flow * sp) % 1; if (back) t = 1 - t; var z = along(PATH, t), j = (pxHash(k * 9.1) - .5) * w0; c.globalAlpha = Math.min(1, on) * Math.min(1, t * 6, (1 - t) * 6 + .3); c.fillStyle = typeof col === "function" ? col(k) : col; c.beginPath(); c.arc(z[0] + j * .3, -z[1] + j, 1.2 + pxHash(k) * .7, 0, 7); c.fill(); } c.globalAlpha = 1; };
  var pull = Math.max(0, sin(Math.min(180, i) * RAD)) * (a > 0 ? 1 : 0); flow(INP, .35 + pull, function(k){ return !E.diesel && k % 4 === 0 ? "rgba(255,190,70,.95)" : "rgba(180,220,255,.9)"; }, 26, 18, pull ? 1 : .12);
  var smoke = bad.pistons > .25 ? [110, 140, 225] : bad.gasket > .25 ? [235, 240, 245] : bad.plugs > .4 ? [50, 50, 54] : [150, 132, 120], push = b > .4 ? 1 : stuck && P > 2 ? Math.min(1, P / 12) : .1; 
  K(function(){ if ((b > .4 && T > 500 || stuck && lit) && push > .2){ var z = along(EXP, .2), g2 = c.createRadialGradient(z[0], -z[1], 0, z[0], -z[1], 48); g2.addColorStop(0, rgba(heat(T), .55 * push)); g2.addColorStop(1, "rgba(255,90,20,0)"); c.fillStyle = g2; c.fillRect(10, -80, 80, 80); } });
  flow(EXP, push, rgba(smoke, .85), bad.pistons > .25 || bad.gasket > .25 || bad.plugs > .4 ? 44 : 24, 17, 1.2);
  /* valves, springs, cams */
  for (sd = -1; sd <= 1; sd += 2){ var l = sd < 0 ? a : eb, z0 = seat(sd), t2 = sd * TILT; c.save(); c.translate(z0[0], -z0[1]); c.rotate(t2); if (sd > 0 && stuck) c.rotate(.035 * Math.min(1, bad.valves * 1.5));
    var y0 = -66, y1 = -90 + l; c.lineCap = "round"; for (var pass = 0; pass < 2; pass++){ c.strokeStyle = pass ? "#cfd6de" : "#171b21"; c.lineWidth = pass ? 1.7 : 3; c.beginPath(); for (k = 0; k <= 10; k++) c.lineTo(k % 2 ? 11.5 : -11.5, y0 + (y1 - y0) * k / 10); c.stroke(); } c.restore();
    var at = axis(sd, -l), up = axis(sd, 103 - (sd > 0 ? b : a)); put(c, sd < 0 ? "vin" : "vex", at[0], at[1], t2 + (sd > 0 && stuck ? .035 * Math.min(1, bad.valves * 1.5) : 0)); put(c, "bucket", up[0], up[1], t2); var cc = axis(sd, 120.8); put(c, "lobe", cc[0], cc[1], t2 + (th - (sd < 0 ? IN : OUT)) / 2 * RAD); }
  if (stuck && i > 300 && i < 480){ K(function(){ var z = along(EXP, .08), g3 = c.createRadialGradient(z[0], -z[1], 0, z[0], -z[1], 24); g3.addColorStop(0, rgba(lit ? [255, 190, 90] : [150, 190, 230], Math.min(.8, P / 25))); g3.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g3; c.fillRect(-10, -50, 70, 60); }); }
  /* plug or injector, and the spark */
  put(c, E.diesel ? "inj" : "plug", 0, E.diesel ? 19 : 23.5); if (bad.plugs > .15 && !E.diesel){ c.fillStyle = "rgba(14,12,12," + Math.min(.9, bad.plugs) + ")"; c.fillRect(-4.5, -24, 10, 11); }
  if (st.sparkT < .22 && !E.diesel) K(function(){ var f = 1 - st.sparkT / .22, weak = 1 - (bad.plugs || 0) * .7; c.strokeStyle = "rgba(190,220,255," + f * weak + ")"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -18.5); c.lineTo(1.6 * sin(now * 70), -16.8); c.lineTo(0, -15); c.stroke(); var g4 = c.createRadialGradient(0, -16, 0, 0, -16, 34 * weak); g4.addColorStop(0, "rgba(170,205,255," + .9 * f * weak + ")"); g4.addColorStop(1, "rgba(80,120,255,0)"); c.fillStyle = g4; c.fillRect(-36, -52, 72, 72); });
  /* crank, piston, rod. A worn bearing lets the rod drop and slam */
  var cp = [CR * sin(th * RAD), CY + CR * cos(th * RAD)], load = i > 340 && i < 520 ? -1 : 1; playY = B > .1 ? B * 4.2 * st.play : 0; void load; var ang = -Math.atan2(cp[0], py - cp[1]);
  put(c, "crank", 0, CY, th * RAD); put(c, E.diesel ? "pistond" : "piston", 0, py + 24 + playY); put(c, "rod", 0, py + playY, ang);
  if (B > .1){ c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = "rgba(255,120,30," + (.10 + .45 * st.hit) * Math.min(1, B * 1.6) + ")"; c.beginPath(); c.arc(cp[0], -cp[1], 30, 0, 7); c.fill(); c.restore(); }
  if (bad.pistons > .15){ c.strokeStyle = "rgba(18,16,16,.7)"; c.lineWidth = .8; for (k = 0; k < 12 * bad.pistons; k++){ var gx = -40 + pxHash(k * 3.3) * 80; c.beginPath(); c.moveTo(gx, 6 + pxHash(k) * 30); c.lineTo(gx + 1, 60 + pxHash(k + 5) * 50); if (-(60) > py - 20) c.stroke(); } }
  if (bad.gasket > .15){ c.fillStyle = "#0c0a0a"; c.fillRect(42.5, -1.5, 10 * Math.min(1, bad.gasket * 1.4), 3.2); K(function(){ if (P > 4){ c.fillStyle = "rgba(255,150,60," + Math.min(.9, P / 30) + ")"; c.fillRect(43, -1.2, 9, 2.4); } }); }
  /* loose bits: blow-by, splash, sparks of metal */
  st.fly.forEach(function(f){ c.globalAlpha = Math.max(0, Math.min(1, f.l / f.L)); c.fillStyle = f.c; c.beginPath(); c.arc(f.x, -f.y, f.r * (f.g ? 1 + (1 - f.l / f.L) * f.g : 1), 0, 7); c.fill(); }); c.globalAlpha = 1;
  c.restore(); return { s:s, ox:ox, oy:oy };
}
/* move time on; ds is degrees */
function step(st, q, ds, dt, quiet){
  var E = q.E, bad = q.c, was = st.th, th = was + ds, slow = ds / Math.max(.001, dt) < 1500, cross = function(a){ return was < a && th >= a || th >= 720 && th - 720 >= a && a < was; }; st.flow = (st.flow || 0) + ds / 190; st.sparkT += dt; st.hit = Math.max(0, st.hit - dt * 5); st.jar = Math.max(0, st.jar - dt * 5);
  var i = Math.min(719, Math.floor(th % 720)), snd = function(n, o){ if (!quiet && slow && window.sfx) sfx(n, o); };
  if (cross(360 - q.adv) && !E.diesel && q.spark){ st.sparkT = 0; snd("relay_click", { gain:.35, rate:1.5 }); }
  if (cross(366) && q.spark){ snd(E.diesel ? "crank_fire_dsl" : "crank_fire", { gain:Math.min(1, q.peak / 60) * .8, rate:.8 }); st.jar = Math.min(.8, q.peak / 90); }
  if (cross(366) && !q.spark) snd("crank_leak", { gain:.5 });
  if (q.knock && cross(q.knockAt)){ snd("crank_knock", { gain:.7, rate:2.1 }); st.jar = 1.6; }
  if ((bad.bearings || 0) > .2 && (cross(12) || cross(372))){ st.hit = 1; st.jar = Math.max(st.jar, bad.bearings); snd("crank_knock", { gain:bad.bearings * .9, rate:.7 }); for (var k = 0; k < 8 * bad.bearings; k++) st.fly.push({ x:CR * 0 + (Math.random() - .5) * 40, y:CY + 43 - Math.random() * 20, vx:(Math.random() - .5) * 90, vy:-20 - Math.random() * 50, l:.8, L:.8, r:.9, c:"#ffe3a0" }); }
  if ((bad.valves || 0) > .2 && cross(EVO + 236 - 720 + 720 - 2)) snd("valve_tick", { gain:.5 }); 
  var drop = i > 340 && i < 540 ? 0 : 1; st.play = (st.play || 0) + ((drop ? 1 : -1) - (st.play || 0)) * Math.min(1, dt * 18);
  /* how much gas should be in there now, and what leaves by which way */
  var want = Math.round(Math.min(90, (q.m[i] || 0) * 62)), py = pinY(i) + 32; while (st.gas.length < want && i < 260) st.gas.push({ x:-.5 + (Math.random() - .5) * .3, y:.1, vx:.4 * Math.random(), vy:Math.random() * .8, f:!E.diesel && Math.random() < .28 }); if (i > EVO || st.gas.length > want + 6) while (st.gas.length > Math.max(3, want)) st.gas.splice(Math.floor(Math.random() * st.gas.length), 1);
  var e = Math.min(.05, dt) * Math.min(6, .4 + ds / Math.max(.001, dt) / 160); st.gas.forEach(function(g){ g.x += g.vx * e; g.y += g.vy * e; if (g.x > 1 || g.x < -1){ g.vx *= -1; g.x = Math.max(-1, Math.min(1, g.x)); } if (g.y > 1 || g.y < 0){ g.vy *= -1; g.y = Math.max(0, Math.min(1, g.y)); } g.vx += (Math.random() - .5) * e * 5; g.vy += (Math.random() - .5) * e * 5; g.vx *= .99; g.vy *= .99; });
  var P = q.p[i], burn = q.burnt[i] > .3 && i < 520; if ((bad.pistons || 0) > .12 && P > 3 && i > 236 && i < 500 && Math.random() < bad.pistons * P / 14) for (k = -1; k <= 1; k += 2) st.fly.push({ x:k * 42, y:py - 26, vx:k * -4, vy:-50 - Math.random() * 60, l:.9, L:.9, r:1.8, g:2, c:burn ? "rgba(255,150,70,.8)" : "rgba(130,160,235,.7)" });
  if ((bad.gasket || 0) > .15 && P > 4 && i > 236 && i < 500 && Math.random() < bad.gasket * .5) st.fly.push({ x:52 + Math.random() * 12, y:-8 - Math.random() * 8, vx:0, vy:-10 + Math.random() * 30, l:.9, L:.9, r:1.4, g:1.6, c:"rgba(240,248,255,.9)" });
  if ((bad.oil || 0) < .8 && Math.random() < dt * 9){ var an = th * RAD; st.fly.push({ x:-sin(an) * 60, y:CY - cos(an) * 60, vx:-cos(an) * 70, vy:sin(an) * 70 + 20, l:.9, L:.9, r:1.5, c:"#c8912c", w:1 }); }
  for (k = st.fly.length - 1; k >= 0; k--){ var f = st.fly[k]; f.x += f.vx * dt; f.y += f.vy * dt; if (f.w) f.vy -= 120 * dt; f.l -= dt; if (f.l <= 0 || f.w && f.y < -300) st.fly.splice(k, 1); }
  if (th >= 720){ th -= 720; st.cyc++; } st.th = th; return i;
}
/* ---------- the graph: pressure over the four strokes ---------- */
var STROKE = [["Intake", "#7fc4ff"], ["Compression", "#b69cff"], ["Power", "#ff9a3c"], ["Exhaust", "#a9b2bd"]];
function chart(cv, q, ref, th){
  var w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, window.devicePixelRatio || 1); if (!w || h < 40) return; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)){ cv.width = Math.round(w * d); cv.height = Math.round(h * d); } var c = cv.getContext("2d"), font = getComputedStyle(document.body).fontFamily, B = h - 20, T = 18, i; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
  var max = Math.max(20, Math.max(q.peak, ref ? ref.peak : 0) * 1.08), X = function(a){ return a / 720 * w; }, Y = function(p){ return B - Math.min(1.02, Math.pow(p / max, .62)) * (B - T); }, now = Math.floor(th / 180) % 4;
  STROKE.forEach(function(s, k){ c.fillStyle = k === now ? "rgba(255,255,255,.09)" : "rgba(255,255,255,.03)"; c.fillRect(X(k * 180) + 1, T - 4, w / 4 - 2, B - T + 4); c.fillStyle = k === now ? s[1] : "#8d99a8"; c.font = "700 " + (w < 330 ? 12 : 13) + "px " + font; c.textAlign = "center"; c.fillText(s[0], X(k * 180 + 90), h - 5); });
  var line = function(r, col, lw, dash){ c.beginPath(); for (i = 0; i <= 720; i += 2) c.lineTo(X(i), Y(r.p[i])); c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); };
  if (ref){ line(ref, "rgba(255,255,255,.45)", 1.6, [5, 4]); c.textAlign = "left"; c.fillStyle = "rgba(255,255,255,.7)"; c.fillText("dotted: like new", 4, 13); } line(q, "#ffd21f", 2.6); i = Math.min(719, Math.floor(th)); c.fillStyle = "#fff"; c.strokeStyle = "#12161d"; c.lineWidth = 2; c.beginPath(); c.arc(X(i), Y(q.p[i]), 5, 0, 7); c.fill(); c.stroke();
  c.textAlign = "right"; c.fillStyle = "#ffd21f"; c.fillText(Math.round(q.p[i]) + " bar, " + (S.tempUnit === "F" ? Math.round((q.T[i] * 1.8 + 32) / 10) * 10 + "°F" : Math.round(q.T[i] / 10) * 10 + "°C"), w - 4, 13);
}
/* ---------- words ---------- */
var tons = function(p){ var kg = p * 58; return S.units === "mph" ? Math.round(kg * 2.205 / 100) * 100 + " pounds" : kg > 950 ? (kg / 1000).toFixed(1) + " tons" : Math.round(kg / 10) * 10 + " kg"; };
var TELL = { pistons:["The rings are worn, so part of the pressure slips past the piston.", 1, 2], valves:["The exhaust valve doesn't close. The squeeze leaks straight out.", 1, 2], gasket:["The head gasket is burnt. Gas pushes into the coolant.", 1, 2], plugs:["The plug is dirty, so the spark is weak or missing.", 2, 2], bearings:["The rod has room to move on the crank. Hear it slam at the top.", 2, 0], turbo:["The turbo makes no boost, so less air goes in.", 0, 0], oil:["There is hardly any oil left to keep metal off metal.", 3, 0], cooling:["The coolant is low, so the walls run far too hot.", 3, 2], belt:["The belt is gone, so the coolant stands still and boils.", 3, 1] };
function words(q, i, find){
  var k = Math.floor(i / 180), E = q.E, t, r = Math.round(squash(E) * 10) / 10; if (k === 0) t = E.diesel ? "The piston goes down and pulls in air." : "The piston goes down and pulls in air and fuel."; else if (k === 1) t = "Both valves are shut. It is squeezed " + r + " times smaller and gets hot."; else if (k === 2) t = !q.spark ? "No spark this time. Nothing pushes the piston." : q.knock ? "It lit by itself before the flame got there. That is knock, and it breaks pistons." : (E.diesel ? "Fuel sprays in and lights from the heat" : "The spark lights it") + ". It pushes down with " + tons(q.peak) + "."; else t = "The piston comes up and pushes the burnt gas out.";
  if (!find) for (var id in TELL) if ((q.c[id] || 0) > .15 && (TELL[id][1] === k || TELL[id][2] === k && !(k === 2 && q.knock))) t = TELL[id][0]; return [STROKE[k][0], t, STROKE[k][1]];
}
/* ---------- the screen ---------- */
var O = null, st = null, q = null, miss = null, ref = null, sig = "", raf = 0, last = 0, asNew = false, U = window.__ui;
var isOpen = function(){ return $("uiCut").classList.contains("open"); };
function fits(E){ return !!E && !E.electric && !E.rotors; }
function setup(){
  var E = O.E, rv = +$("cRev").value / 100, gas = +$("cGas").value / 100, rpm = Math.round((E.idle + (E.redline - E.idle) * rv) / 50) * 50, off = +$("cAdv").value, sl = Math.pow(10, 2.75 - 1.6 * +$("cSlow").value / 100), c = asNew ? {} : O.c || {}, key = [rpm, gas, off, asNew, E.id].join(); O.sl = sl; O.rpm = rpm; $("cRevO").textContent = rpm.toLocaleString("en-US"); $("cGasO").textContent = Math.round(gas * 100) + "%"; $("cAdvO").textContent = off ? Math.abs(off) + "° " + (off > 0 ? "early" : "late") : "Normal"; $("cSlowO").textContent = Math.round(sl) + "x"; if (key === sig) return; sig = key;
  var T = E.turbo, boost = T ? T.maxBoost * clamp((rpm - T.spoolStart) / Math.max(1, T.spoolFull - T.spoolStart), 0, 1) * gas : 0, adv = timing(E, rpm, gas, boost) + off, temp = 90 + 28 * Math.max(c.cooling || 0, (c.belt || 0) * .8), o = { E:E, c:c, rpm:rpm, gas:gas, boost:boost, adv:adv, temp:temp }; q = sim(o); miss = (c.plugs || 0) > .3 ? sim(Object.assign({ miss:true }, o)) : null; ref = Object.keys(c).some(function(k){ return c[k] > .1; }) ? sim(Object.assign({}, o, { c:{}, temp:90 })) : null;
}
function frame(now, dt){
  if (!O) return; dt = Math.min(.05, dt); st.zoom = lerp(st.zoom || 0, O.near ? 1 : 0, Math.min(1, dt * 7)); var cur = miss && pxHash(st.cyc * 7.7) < (q.c.plugs || 0) * .75 ? miss : q, ds = Math.min(60, O.rpm * 6 * dt / O.sl), i = step(st, cur, ds, dt, false), cv = $("cCanvas"), w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, window.devicePixelRatio || 1); if (!w) return;
  if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)){ cv.width = Math.round(w * d); cv.height = Math.round(h * d); } var c = cv.getContext("2d"); c.setTransform(d, 0, 0, d, 0, 0); wall(c, w, h); O.box = draw(c, w, h, st, cur, { cx:h > w ? .5 : .56 }); marks(c, w, h, cur, i); chart($("cChart"), cur, ref, st.th);
  if (now - (O.said || 0) > .12 && ds / dt < 1400 || O.k === undefined){ O.said = now; var t = words(cur, i, !!O.pick), k = t.join(); if (k !== O.k){ O.k = k; $("cSay").firstChild.textContent = t[0]; $("cSay").lastChild.textContent = t[1]; $("cSay").style.setProperty("--c", t[2]); } }
}
var wallCv = null; function wall(c, w, h){ var k = w + "x" + h; if (!wallCv || wallCv.k !== k){ wallCv = document.createElement("canvas"); wallCv.width = Math.max(1, Math.round(w)); wallCv.height = Math.max(1, Math.round(h)); wallCv.k = k; var g = wallCv.getContext("2d"), a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, "#161b22"); a.addColorStop(.5, "#262d37"); a.addColorStop(1, "#12161c"); g.fillStyle = a; g.fillRect(0, 0, w, h); for (var y = 0, j = 0; y < h; y += 26, j++) for (var x = j % 2 ? -33 : 0; x < w; x += 66){ g.fillStyle = "rgba(255,255,255," + (.012 + pxHash(x * 3.1 + y) * .022) + ")"; g.fillRect(x + 1, y + 1, 64, 24); } a = g.createRadialGradient(w * .5, h * .4, 0, w * .5, h * .4, h * .8); a.addColorStop(0, "rgba(150,180,215,.20)"); a.addColorStop(1, "rgba(0,0,0,.45)"); g.fillStyle = a; g.fillRect(0, 0, w, h); } c.drawImage(wallCv, 0, 0, w, h); }
/* where each part sits, for tapping and for the names */
var SPOT = { pistons:[0, -70], valves:[33, 52], gasket:[52, 0], plugs:[0, 62], bearings:[0, -215], oil:[0, -302], cooling:[-58, -50], turbo:[-84, 74], belt:[66, 13] };
function marks(c, w, h, q, i){ if (!O.pick) return; var B = O.box; O.parts.forEach(function(p){ var s = SPOT[p[0]]; if (!s) return; var x = B.ox + s[0] * B.s, y = B.oy - (p[0] === "pistons" ? pinY(i) + 12 : s[1]) * B.s, on = O.sel === p[0], t = performance.now() / 1000; c.lineWidth = on ? 3 : 2; c.strokeStyle = on ? "#ffd21f" : "rgba(255,255,255," + (.4 + .25 * sin(t * 3)) + ")"; c.beginPath(); c.arc(x, y, on ? 21 : 17, 0, 7); c.stroke(); }); }
function choose(id){ if (!O || !O.pick) return; O.sel = id; [].forEach.call($("cPick").children, function(b){ b.setAttribute("aria-pressed", String(b.dataset.part === id)); }); if (window.sfx) sfx("g_pick"); if (O.pick) O.pick(id); }
function open(o){
  if (!fits(o.E)) return false; load(); O = Object.assign({ c:{} }, o); st = fresh(); sig = ""; asNew = false; $("cName").textContent = o.title || o.E.name; $("cSub").textContent = o.sub || "One cylinder, cut open"; $("uiCut").classList.toggle("find", !!o.pick); $("cMine").setAttribute("aria-pressed", "true"); $("cNew").setAttribute("aria-pressed", "false"); $("cMine").textContent = o.mine || "This engine";
  $("cNew").parentNode.classList.toggle("solo", !o.c); $("cRev").value = o.rev === undefined ? 12 : o.rev; $("cGas").value = o.gas || 70; $("cAdv").value = 0; $("cSlow").value = 40; $("cAdvL").textContent = o.E.diesel ? "Injection" : "Spark"; $("cPick").innerHTML = ""; $("cZoom").textContent = "Closer";
  if (o.pick) o.parts.forEach(function(p){ var b = document.createElement("button"); b.type = "button"; b.dataset.part = p[0]; b.textContent = p[1]; b.setAttribute("aria-pressed", "false"); b.addEventListener("click", function(){ choose(p[0]); }); $("cPick").appendChild(b); });
  setup(); $("uiCut").classList.add("open"); last = performance.now(); if (!raf) raf = requestAnimationFrame(loop); return true;
}
function loop(){ raf = isOpen() ? requestAnimationFrame(loop) : 0; if (!raf) return; var n = performance.now(), dt = (n - last) / 1000; last = n; frame(n / 1000, dt); }
function close(){ if (!isOpen()) return; $("uiCut").classList.remove("open"); var f = O && O.done; O = null; if (f) f(); }
$("cZoom").addEventListener("click", function(){ if (!O) return; O.near = !O.near; $("cZoom").textContent = O.near ? "Whole engine" : "Closer"; });
["cRev", "cGas", "cAdv", "cSlow"].forEach(function(i){ $(i).addEventListener("input", setup); }); $("cClose").addEventListener("click", close);
[["cMine", false], ["cNew", true]].forEach(function(p){ $(p[0]).addEventListener("click", function(){ asNew = p[1]; $("cMine").setAttribute("aria-pressed", String(!asNew)); $("cNew").setAttribute("aria-pressed", String(asNew)); setup(); }); });
$("cCanvas").addEventListener("pointerdown", function(e){ if (!O || !O.pick || !O.box) return; var B = O.box, x = (e.offsetX - B.ox) / B.s, y = -(e.offsetY - B.oy) / B.s, best = null, bd = 30; O.parts.forEach(function(p){ var s = SPOT[p[0]]; if (!s) return; var d = Math.hypot(x - s[0], y - (p[0] === "pistons" ? pinY(st.th) + 12 : s[1])); if (d < bd){ bd = d; best = p[0]; } }); if (best) choose(best); });
addEventListener("keydown", function(e){ if (e.code === "Escape" && isOpen()){ e.stopImmediatePropagation(); close(); } }, true);
/* ways in: the engine's own sheet, and the engine stand */
var hear = $("eiHear"); if (hear){ var ib = document.createElement("button"); ib.type = "button"; ib.id = "eiInside"; ib.className = hear.className; ib.textContent = "Slow motion"; ib.addEventListener("click", function(){ var E = ENGINES.find(function(e){ return e.id === hear.dataset.hear; }); open({ E:E, title:E.name, c:E.id === eng().id ? ENGINE_PARTS.state() : null }); }); hear.parentNode.insertBefore(ib, hear.nextSibling); var io = ENGINE_INFO.open; ENGINE_INFO.open = function(id, mine){ var r = io(id, mine); ib.hidden = !fits(ENGINES.find(function(e){ return e.id === id; })); return r; }; }
return { sim:sim, test:test, open:open, close:close, fits:fits, draw:draw, step:step, fresh:fresh, load:load, chart:chart, frame:frame, words:words, get isOpen(){ return isOpen(); }, get state(){ return st; }, get cycle(){ return q; }, get ready(){ return ready === Object.keys(CUT_PICS).length; }, choose:choose, setup:setup };
})();
