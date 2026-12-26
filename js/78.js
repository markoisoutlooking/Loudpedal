
/* =====================================================================
   CAR CHECK, the pictures. Everything is drawn dot by dot from what the
   car's record says, nothing is a stored image:
     CHECK_ART.hood    under the hood: this engine, its battery, tanks, belt
     CHECK_ART.dip volt coolant filter fuses belt strip   one thing up close
     CHECK_ART.wheels tire      the car from the side, one tire up close
     CHECK_ART.under            on the lift, with cardboard on the floor
     CHECK_ART.scan             the scanner and its live graph
     CHECK_ART.inside           heater, vents and windshield
     CHECK_ART.book             the service book with its stamps
   Each takes (c, W, H, t, R, o) and returns the places you can tap:
   [{ id, x, y, w, h }]. Scenes are laid out on 300 x 208 and centered.
   ===================================================================== */
window.CHECK_ART = (function(){
"use strict";
var X = REAL, OUT = "#090b10";
var F3 = { "0":"75557","1":"26227","2":"71747","3":"71717","4":"55711","5":"74717","6":"74757","7":"71122","8":"75757","9":"75717",A:"75755",B:"65656",C:"74447",D:"65556",E:"74647",F:"74644",G:"74557",H:"55755",I:"72227",J:"11157",K:"55655",L:"44447",M:"57755",N:"65555",O:"75557",P:"75744",Q:"75571",R:"75665",S:"74717",T:"72222",U:"55557",V:"55552",W:"55775",X:"55255",Y:"55222",Z:"71247","-":"00700",".":"00002","%":"51245",":":"02020","/":"11244","+":"02720" };
function kit(c, ox, oy){
  var K = { c:c }; K.r = function(x, y, w, h, f){ c.fillStyle = f; c.fillRect(Math.round(x + ox), Math.round(y + oy), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  K.mix = function(a, b, t){ var o = "#"; for (var i = 1; i < 7; i += 2) o += ("0" + Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16)).slice(-2); return o; };
  var hi = K.hi = function(f, t){ return K.mix(f, "#ffffff", t); }, lo = K.lo = function(f, t){ return K.mix(f, "#05070c", t); };
  /* a block with an outline, light from the upper left */
  K.box = function(x, y, w, h, f, o){ o = o || {}; K.r(x + 1, y, w - 2, h, OUT); K.r(x, y + 1, w, h - 2, OUT); K.r(x + 1, y + 1, w - 2, h - 2, f); K.r(x + 1, y + 1, w - 2, o.t || 1, hi(f, .34)); K.r(x + 1, y + 1, 1, h - 2, hi(f, .18)); K.r(x + 1, y + h - 1 - (o.b || 2), w - 2, o.b || 2, lo(f, .38)); K.r(x + w - 2, y + 2, 1, h - 3, lo(f, .28)); };
  /* standing round thing: shaded across */
  K.can = function(x, y, w, h, f){ K.r(x, y, w, h, OUT); for (var i = 1; i < w - 1; i++){ var u = (i - 1) / Math.max(1, w - 3), s = Math.sin(Math.min(1, u * 1.12 + .06) * Math.PI); K.r(x + i, y + 1, 1, h - 2, s > .92 ? hi(f, .3) : s > .55 ? f : lo(f, .42 - .3 * s)); } };
  K.pipe = function(x, y, w, h, f){ K.r(x, y, w, h, OUT); for (var i = 1; i < h - 1; i++){ var u = (i - 1) / Math.max(1, h - 3), s = Math.sin(Math.min(1, u * 1.15 + .05) * Math.PI); K.r(x, y + i, w, 1, s > .92 ? hi(f, .32) : s > .5 ? f : lo(f, .45 - .3 * s)); } };
  K.disc = function(x, y, r, f){ for (var j = -r; j <= r; j++){ var q = Math.floor(Math.sqrt(r * r + r * .8 - j * j)); K.r(x - q, y + j, q * 2 + 1, 1, f); } };
  K.ball = function(x, y, r, f){ K.disc(x, y, r, OUT); K.disc(x, y, r - 1, lo(f, .35)); K.disc(x - 1, y - 1, Math.max(1, r - 2), f); if (r > 3) K.disc(x - Math.round(r * .3), y - Math.round(r * .35), Math.max(1, Math.round(r * .28)), hi(f, .45)); };
  K.ln = function(x0, y0, x1, y1, f, w){ var n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; w = w || 1; for (var i = 0; i <= n; i++) K.r(x0 + (x1 - x0) * i / n - (w >> 1), y0 + (y1 - y0) * i / n - (w >> 1), w, w, f); };
  K.hose = function(p, f, w){ var q = function(a, col, d){ for (var i = 0; i <= 26; i++){ var t = i / 26, u = 1 - t, x = u * u * u * p[0] + 3 * u * u * t * p[2] + 3 * u * t * t * p[4] + t * t * t * p[6], y = u * u * u * p[1] + 3 * u * u * t * p[3] + 3 * u * t * t * p[5] + t * t * t * p[7]; K.disc(x, y + d, a, col); } }; q((w >> 1) + 1, OUT, 0); q(w >> 1, f, 0); q(Math.max(0, (w >> 1) - 2), hi(f, .28), -1); };
  K.tx = function(s, x, y, f, k){ k = k || 1; s = String(s).toUpperCase(); for (var i = 0; i < s.length; i++, x += 4 * k){ var g = F3[s[i]]; if (g) for (var j = 0; j < 5; j++) for (var q = 0; q < 3; q++) if (+g[j] >> (2 - q) & 1) K.r(x + q * k, y + j * k, k, k, f); } return x; };
  K.mid = function(s, x, y, f, k){ K.tx(s, Math.round(x - (String(s).length * 4 - 1) * (k || 1) / 2), y, f, k); };
  /* bolts, dust and shine */
  K.bolt = function(x, y){ K.r(x, y, 3, 3, OUT); K.r(x, y, 2, 2, "#aab3bf"); K.r(x + 1, y + 1, 1, 1, "#59626e"); };
  K.dim = function(a){ c.fillStyle = "rgba(4,6,10," + a + ")"; c.fillRect(0, 0, c.canvas.width, c.canvas.height); };
  return K;
}
var place = function(W, H){ return [Math.round((W - 300) / 2), Math.round((H - 208) / 2)]; };
/* the workshop behind it all: a wall of tiles, a lamp, a floor */
function room(K, W, H, warm){ var o = place(W, H), x, y; K.r(-o[0], -o[1], W, H, "#14181f"); for (y = -o[1]; y < 150; y += 12) for (x = -o[0]; x < W - o[0]; x += 24){ var s = (y / 12 | 0) % 2 ? 12 : 0; K.r(x + s, y, 23, 11, pxHash(x * 3.1 + y) > .8 ? "#262c35" : "#222831"); K.r(x + s, y, 23, 1, "#2c333e"); } K.r(-o[0], -o[1], W, 14, "#171b22"); K.r(-o[0], 150, W, H, "#2b2f37"); K.r(-o[0], 150, W, 2, "#3d434e"); for (x = -o[0]; x < W; x += 46) K.ln(x, 152, x - 22, 208 + o[1], "#242830"); if (warm) K.r(-o[0], 150, W, H, "rgba(255,196,110,.05)"); }
/* taps: a slow pulse on what needs a look */
function mark(K, x, y, t, col){ var p = (Math.sin(t * 4.2) + 1) / 2; K.disc(x, y, 5 + Math.round(p), OUT); K.disc(x, y, 4, col); K.r(x, y - 2, 1, 3, "#0b0d11"); K.r(x, y + 2, 1, 1, "#0b0d11"); }

/* ================= under the hood ================= */
function hood(c, W, H, t, R, o){
  var q = place(W, H), K = kit(c, q[0], q[1]), E = eng(), ev = !!E.electric, paint = /^#[0-9a-f]{6}$/i.test(S.look.paint) ? S.look.paint : "#8a939e", run = o.run, sh = run ? Math.round(Math.sin(t * 43) * .7) : 0, HOT = [], i, x, n, old = X.old(), bad = o.bad || {};
  var hot = function(id, x, y, w, h, mx, my){ HOT.push({ id:id, x:x + q[0], y:y + q[1], w:w, h:h }); if (bad[id]) mark(K, mx === undefined ? x + w - 4 : mx, my === undefined ? y + 4 : my, t, bad[id] > 1.25 ? "#ff5a4a" : "#ffc82e"); };
  K.r(-q[0], -q[1], W, H, "#12151b"); room(K, W, H, true); K.dim(.45);
  /* fenders and the open bay */
  K.box(4, 8, 292, 196, paint, { t:2, b:4 }); K.box(20, 18, 260, 176, K.lo(paint, .55)); K.r(24, 22, 252, 168, "#14171d"); for (i = 0; i < 9; i++) K.r(24, 22 + i * 19, 252, 1, "#1a1e26");
  K.pipe(24, 22, 252, 12, "#2c323c"); K.box(24, 34, 252, 7, "#1d2129"); for (x = 40; x < 270; x += 38) K.bolt(x, 36);
  /* strut towers */
  [[42, 74], [258, 74]].forEach(function(p){ K.disc(p[0], p[1], 15, OUT); K.disc(p[0], p[1], 14, "#333a45"); K.disc(p[0], p[1], 9, "#20252d"); K.disc(p[0], p[1], 4, "#8b95a3"); [[-10, 0], [6, -8], [6, 8]].forEach(function(b){ K.bolt(p[0] + b[0], p[1] + b[1]); }); });
  /* radiator and fan at the front */
  K.box(62, 172, 176, 16, "#3a414c"); for (x = 65; x < 235; x += 3) K.r(x, 175, 1, 10, "#1b1f26"); var fan = o.fan ? t * 16 : 0; K.disc(150, 170, 12, OUT); for (i = 0; i < 5; i++){ var a = fan + i * 1.2566; K.ln(150, 170, 150 + Math.cos(a) * 10, 170 + Math.sin(a) * 4, "#59626e", 3); } K.disc(150, 170, 2, "#aab3bf");
  if (ev){
    K.box(92, 62 + sh, 116, 78, "#c9ced6", { t:2, b:5 }); K.box(100, 70, 100, 40, "#aab1bb"); for (x = 106; x < 196; x += 8) K.r(x, 74, 4, 32, "#8b929d"); K.r(104, 118, 92, 5, "#59626e"); K.hose([92, 84, 70, 82, 66, 120, 80, 140], "#f07a1a", 7); K.hose([208, 84, 232, 84, 234, 120, 216, 142], "#f07a1a", 7); K.tx("HV", 143, 86, "#f0b31a", 2);
  } else {
    n = E.rotors ? 2 : E.cyl || 4; var vee = !E.rotors && /v|flat|w16|boxer/i.test(E.id + E.name) && n > 4 && !/inline/i.test(E.name), cov = { dsl:"#4a525e", dslv8:"#4a525e", rotary:"#b8bec7", na4:"#c2271d", i4t:"#c2271d", v12:"#d8a21c", v10:"#2f6fd0", bbv8:"#e0661a", scv8:"#1d2026" }[E.id] || "#59626e", L = 104, x0 = 98, y0 = 60 + sh;
    K.box(88, 54 + sh, 124, 102, "#3b424d", { b:4 }); /* block */
    if (vee){ [y0 + 2, y0 + 58].forEach(function(y, k){ K.box(x0, y, L, 28, cov, { t:2, b:4 }); var m = Math.ceil(n / 2); for (i = 0; i < m; i++){ var bx = x0 + 9 + i * (L - 22) / Math.max(1, m - 1); K.r(bx, y + 11, 6, 6, OUT); K.r(bx + 1, y + 12, 4, 4, "#20242b"); K.hose([bx + 3, y + 14, bx + 3, y + (k ? -4 : 34), bx, y0 + 42, bx + 3, y0 + 43], old ? "#c23a2a" : "#23272f", 2); } }); K.box(x0 + 6, y0 + 33, L - 12, 22, "#8b95a3", { t:2 }); for (i = 0; i < 6; i++) K.r(x0 + 14 + i * 14, y0 + 36, 7, 15, "#6a7482"); }
    else { K.box(x0, y0 + 14, L, 46, cov, { t:2, b:5 }); if (E.rotors) [x0 + 30, x0 + 74].forEach(function(z){ K.disc(z, y0 + 37, 17, OUT); K.disc(z, y0 + 37, 16, "#8b95a3"); K.disc(z, y0 + 37, 10, "#59626e"); }); else for (i = 0; i < n; i++){ var px = x0 + 12 + i * (L - 24) / Math.max(1, n - 1); K.disc(px, y0 + 36, 5, OUT); K.disc(px, y0 + 36, 4, "#1d2129"); K.r(px - 1, y0 + 34, 3, 3, "#59626e"); } K.pipe(x0 - 2, y0 + 64, L + 4, 13, "#8b95a3"); for (i = 0; i < n; i++) K.pipe(x0 + 7 + i * (L - 20) / Math.max(1, n - 1), y0 + 60, 7, 6, "#7d8794"); }
    if (E.turbo){ var gl = clamp(((R.tTurbo || 0) - 480) / 400, 0, 1); K.disc(220, 128 + sh, 15, OUT); K.disc(220, 128 + sh, 14, K.mix("#6b625a", "#ff6a1f", gl)); K.disc(220, 128 + sh, 8, "#23272f"); for (i = 0; i < 6; i++){ var b = t * (run ? 22 : 0) + i; K.ln(220, 128 + sh, 220 + Math.cos(b) * 6, 128 + sh + Math.sin(b) * 6, "#aab3bf"); } K.hose([220, 143, 222, 164, 200, 166, 190, 172], "#8b95a3", 7); }
    if (E.id === "scv8"){ K.box(x0 + 8, y0 + 26, L - 16, 36, "#aab3bf", { t:3, b:5 }); for (i = 0; i < 8; i++) K.r(x0 + 14 + i * 11, y0 + 31, 5, 26, "#7d8794"); }
    /* the belt side: pulleys and a belt that runs, or lies there in two pieces */
    var py = 158, P = [[104, py, 7], [134, py + 2, 10], [168, py - 1, 6], [194, py, 8]]; P.forEach(function(p){ K.ball(p[0], p[1], p[2], "#7d8794"); }); if (!S.beltBroken){ K.ln(98, py - 7, 200, py - 8, "#0f1115", 3); K.ln(98, py + 9, 200, py + 9, "#0f1115", 3); for (i = 0; i < 9; i++){ x = 98 + ((i * 12 + (run ? t * 90 : 0)) % 104); K.r(x, py - 8, 4, 1, R.belt > .9 ? "#8a7f6a" : "#343942"); } } else { K.hose([100, py + 4, 110, py + 22, 130, py + 6, 142, py + 20], "#0f1115", 3); } hot("belt", 92, 148, 112, 20, 200, 150);
    /* oil cap and dipstick */
    K.ball(188, 84 + sh, 7, "#20242b"); K.r(185, 83 + sh, 7, 2, "#e8b21c"); K.hose([84, 118, 78, 108, 78, 100, 80, 94], "#8b95a3", 3); K.disc(80, 91, 5, OUT); K.disc(80, 91, 4, "#ffc82e"); K.disc(80, 91, 2, "#14171d"); hot("dip", 70, 80, 22, 42, 88, 84);
    /* air box */
    K.box(28, 104, 44, 46, "#262b34", { t:2, b:4 }); for (i = 0; i < 5; i++) K.r(33, 112 + i * 7, 34, 3, "#1b1f26"); K.hose([50, 104, 50, 88, 70, 66, 96, 70], "#1d2129", 9); hot("filter", 28, 104, 44, 46);
  }
  /* battery, fuse box */
  var bx2 = 226, volts = clamp((S.battery - 11.2) / 1.5, 0, 1); K.box(bx2, 96, 48, 34, "#23272f", { t:2, b:4 }); K.r(bx2 + 3, 106, 42, 12, "#c2271d"); K.tx("12V", bx2 + 18, 109, "#ffffff"); K.ball(bx2 + 9, 100, 4, "#c2271d"); K.ball(bx2 + 39, 100, 4, "#2a2f38"); K.r(bx2 + 20, 123, 8, 3, volts > .55 ? "#43e07b" : volts > .2 ? "#ffc82e" : "#ff5a4a"); if (R.batAge > .8) [[bx2 + 6, 97], [bx2 + 12, 98], [bx2 + 8, 102]].forEach(function(p){ K.r(p[0], p[1], 3, 2, "#cfe8e0"); }); hot("volt", bx2, 94, 48, 36);
  K.box(196, 26, 62, 24, "#14171d", { t:2 }); K.r(200, 30, 54, 3, "#2c323c"); K.tx("FUSES", 217, 38, "#8b95a3"); hot("fuses", 196, 24, 62, 26);
  /* coolant tank: see-through, the level shows */
  K.box(232, 138, 42, 30, "#d8dde2"); var lv = clamp(R.level, 0, 1), col = R.coolAge > 1 ? "#8a6a3a" : ev ? "#4fa6e0" : "#58c26a"; K.r(234, 140 + 25 * (1 - lv), 38, 25 * lv, col); K.r(234, 140 + 25 * (1 - lv) + (run ? Math.round(Math.sin(t * 7)) : 0), 38, 1, K.hi(col, .5)); K.r(268, 146, 4, 1, "#59626e"); K.r(268, 160, 4, 1, "#59626e"); K.ball(246, 137, 6, "#1d2129"); K.r(243, 136, 6, 1, "#e8b21c"); hot("coolant", 230, 130, 46, 40);
  /* brake fluid, washer tank */
  K.box(100, 26, 34, 20, "#e2ddc8"); K.r(102, 34, 30, 9, K.mix("#e8cf6a", "#5a3a1c", clamp(R.fluidWater / 4.5, 0, 1))); K.ball(117, 27, 6, "#20242b"); hot("strip", 98, 22, 38, 26); K.box(30, 156, 26, 32, "#d3dde6"); K.r(32, 158 + 27 * (1 - R.washer), 22, 27 * R.washer, "#4fa6e0"); K.ball(43, 156, 6, "#2f6fd0"); hot("washer", 28, 150, 30, 40);
  /* what the air does here */
  if (S.temp > 104 && !ev) for (i = 0; i < 9; i++){ var u = (t * .5 + i * .11) % 1; K.disc(150 + Math.sin(i * 7 + t) * 40, 120 - u * 90, 3 + u * 6, "rgba(236,242,248," + (.32 * (1 - u)).toFixed(2) + ")"); }
  if (R.tBlock < 1) for (i = 0; i < 26; i++) K.r(28 + pxHash(i * 2.3) * 244, 26 + pxHash(i * 5.1) * 160, 1, 1, Math.sin(t * 2 + i) > .2 ? "#ffffff" : "#9fc6e0");
  return HOT;
}

/* ================= things up close ================= */
var close = function(c, W, H){ var q = place(W, H), K = kit(c, q[0], q[1]); room(K, W, H, true); K.dim(.35); K.r(-q[0], 176, W, H, "#4a3524"); K.r(-q[0], 176, W, 2, "#6b4d34"); for (var i = 0; i < 12; i++) K.r(-q[0] + pxHash(i) * W, 182 + pxHash(i * 3) * 22, 26, 1, "#3d2b1d"); return K; };
var oilCol = function(K, R){ var a = clamp(R.oilAge, 0, 1.3) / 1.3, f = K.mix(K.mix("#e0a63a", "#7a4a16", clamp(a * 1.7, 0, 1)), "#171009", clamp(a * 1.7 - .7, 0, 1)); return R.water > .3 ? K.mix(f, "#cdbb98", clamp((R.water - .3) * 1.4, 0, .8)) : f; };
/* the stick over a cloth. o.p 0 = in the tube, 1 = out */
function dip(c, W, H, t, R, o){
  var K = close(c, W, H), p = smooth(clamp(o.p, 0, 1)), lv = clamp(S.oilLevel, 0, 1), col = oilCol(K, R), x = 150, y = 176 - 150 * p;
  K.box(118, 158, 64, 22, "#3b424d"); K.can(142, 146, 16, 16, "#8b95a3");
  K.save = c.save(); c.beginPath(); c.rect(0, 0, c.canvas.width, Math.round((H - 208) / 2) + 147); c.clip();
  K.r(x - 2, y - 6, 5, 160, OUT); K.r(x - 1, y - 6, 3, 160, "#c3cad3"); K.r(x - 1, y - 6, 1, 160, "#eef1f5"); K.disc(x, y - 14, 9, OUT); K.disc(x, y - 14, 8, "#ffc82e"); K.disc(x, y - 14, 4, "#1c2028");
  /* the blade with its two marks: MIN and MAX */
  var by = y + 70; K.r(x - 6, by, 13, 74, OUT); K.r(x - 5, by + 1, 11, 72, "#b7bfc9"); K.r(x - 5, by + 1, 2, 72, "#e6eaef"); K.r(x - 5, by + 18, 11, 2, "#1b1f26"); K.r(x - 5, by + 56, 11, 2, "#1b1f26"); for (var i = 0; i < 4; i++) K.ln(x - 4, by + 24 + i * 8, x + 4, by + 30 + i * 8, "#8b95a3");
  var top = by + 58 - 42 * lv; K.r(x - 5, top, 11, by + 73 - top, col); K.r(x - 5, top, 11, 1, K.hi(col, .4)); K.r(x + 3, top + 2, 1, by + 70 - top, K.hi(col, .25)); c.restore();
  if (p > .95){ K.tx("MAX", x + 12, by + 17, "#e6eaef"); K.tx("MIN", x + 12, by + 55, "#e6eaef"); var d = (t * .8) % 1; if (lv > .1) K.r(x, by + 74 + d * 26, 2, 3, col); K.box(196, 168, 62, 18, "#e8e4da"); K.disc(226, 177, 7, col); K.disc(226, 177, 4, K.lo(col, .3)); if (R.water > .3) K.disc(228, 176, 2, "#e6dcc2"); }
  return [{ id:"pull", x:0, y:0, w:W, h:H }];
}
/* a meter on the battery. o.load: the starter is pulling */
function volt(c, W, H, t, R, o){
  var K = close(c, W, H), v = o.v, i; K.box(22, 92, 118, 86, "#262b34", { t:3, b:6 }); K.box(30, 112, 102, 34, "#c2271d"); K.tx(eng().electric ? "45AH" : X.byName.electrics.size().ah + "AH", 62, 124, "#ffffff", 2); K.can(40, 80, 18, 14, "#aab3bf"); K.can(104, 80, 18, 14, "#8b95a3"); K.tx("+", 47, 98, "#ff8a7a", 1); K.tx("-", 111, 98, "#aab3bf");
  if (R.batAge > .7) for (i = 0; i < 14 * R.batAge; i++) K.r(38 + pxHash(i) * 22, 76 + pxHash(i * 3) * 12, 3, 2, ["#d8efe6", "#a8d8c4", "#ffffff"][i % 3]);
  K.hose([49, 78, 60, 34, 150, 20, 196, 150], "#c2271d", 3); K.hose([113, 78, 120, 48, 170, 40, 210, 150], "#1b1f26", 3);
  K.box(178, 48, 96, 128, "#e8b21c", { t:3, b:6 }); K.box(186, 56, 80, 38, "#0c0f0d"); K.r(189, 59, 74, 32, "#9db59a"); K.tx(v.toFixed(1), 196, 64, "#16201a", 4); K.tx("V", 252, 79, "#16201a", 2);
  K.disc(226, 128, 22, OUT); K.disc(226, 128, 21, "#23272f"); K.disc(226, 128, 13, "#14171d"); for (i = 0; i < 9; i++){ var a = -2.3 + i * .575; K.r(226 + Math.sin(a) * 18, 128 - Math.cos(a) * 18, 2, 2, "#8b95a3"); } K.ln(226, 128, 226 + Math.sin(o.load ? 1.1 : -.6) * 12, 128 - Math.cos(o.load ? 1.1 : -.6) * 12, "#ffffff", 2);
  var g = clamp((v - 9) / 4, 0, 1); K.r(186, 158, 80, 8, OUT); K.r(187, 159, 78, 6, "#3a1a16"); K.r(187 + 30, 159, 20, 6, "#4a3f14"); K.r(187 + 50, 159, 28, 6, "#16402a"); K.r(187 + 76 * g, 157, 3, 10, "#ffffff"); return [];
}
/* the glass tube with four balls: the stronger the mix, the more float */
function coolant(c, W, H, t, R, o){
  var K = close(c, W, H), f = X.byName.cooling.freezeAt(R), col = R.coolAge > 1 ? "#8a6a3a" : "#58c26a", n = f < -34 ? 4 : f < -25 ? 3 : f < -15 ? 2 : f < -7 ? 1 : 0, i, p = smooth(clamp(o.p, 0, 1));
  K.box(30, 96, 104, 82, "#d8dde2", { b:4 }); var lv = clamp(R.level, 0, 1); K.r(33, 99 + 74 * (1 - lv), 98, 74 * lv, col); for (i = 0; i < 20; i++) K.r(33 + i * 5, 99 + 74 * (1 - lv) + Math.round(Math.sin(t * 3 + i * .8)), 5, 1, K.hi(col, .5)); K.r(120, 114, 10, 2, "#23272f"); K.r(120, 158, 10, 2, "#23272f"); K.tx("MAX", 106, 112, "#23272f"); K.tx("MIN", 106, 156, "#23272f"); K.can(66, 82, 32, 16, "#20242b"); if (R.coolAge > 1.2) for (i = 0; i < 16; i++) K.r(36 + pxHash(i) * 90, 160 + pxHash(i * 2) * 12, 3, 2, "#4a3216");
  K.box(196, 30, 34, 134, "#dfe7ee"); K.r(199, 33 + 108 * (1 - p), 28, 128 - 108 * (1 - p), col); K.r(199, 33, 4, 128, "rgba(255,255,255,.45)"); K.ball(213, 24, 12, "#1d2129"); K.can(207, 164, 12, 22, "#20242b");
  for (i = 0; i < 4; i++){ var up = i < n && p > .8, y = up ? 48 + i * 15 + Math.sin(t * 2 + i) * 1.5 : 152 - (3 - i) * 11, z = lerp(152 - (3 - i) * 11, y, p); K.ball(209 + (i % 2) * 8, z, 6, ["#ff5a4a", "#ffc82e", "#43a5ff", "#c96bff"][i]); }
  [["-37", 48], ["-28", 63], ["-18", 78], ["-9", 93]].forEach(function(q){ K.tx(S.tempUnit === "F" ? Math.round(q[0] * 1.8 + 32) : q[0], 236, q[1] - 2, "#e6eaef"); }); return [{ id:"pull", x:0, y:0, w:W, h:H }];
}
/* the air filter held against the lamp */
function filter(c, W, H, t, R, o){
  var K = close(c, W, H), d = clamp(R.air, 0, 1.3) / 1.3, i, j, k = o.shake ? Math.round(Math.sin(t * 60) * 3) : 0, x = 70, y = 48 + k; K.disc(150, 92, 74, "rgba(255,232,170,.10)"); K.disc(150, 92, 54, "rgba(255,232,170,.12)");
  K.box(x - 6, y - 6, 172, 104, "#c2571d", { t:3, b:5 }); for (i = 0; i < 20; i++) for (j = 0; j < 23; j++){ var n = pxHash(i * 7.3 + j * 3.7), g = clamp(d * 1.25 + (n - .5) * .5 - Math.abs(i / 19 - .5) * .25, 0, 1), f = K.mix("#f2ead6", "#2c2620", g); K.r(x + i * 8, y + j * 4, 4, 4, f); K.r(x + i * 8 + 4, y + j * 4, 4, 4, K.lo(f, .28)); } if (d > .5) for (i = 0; i < 7; i++) K.r(x + 6 + pxHash(i * 9) * 146, y + 6 + pxHash(i * 4) * 80, 5, 2, ["#6b7a2c", "#4a3216", "#8a5a2a"][i % 3]);
  if (o.shake) for (i = 0; i < 18; i++){ var u = (t * 1.6 + i * .07) % 1; K.r(80 + pxHash(i) * 140, 150 + u * 40, 2, 2, "rgba(120,100,76," + (1 - u).toFixed(2) + ")"); } return [{ id:"shake", x:0, y:0, w:W, h:H }];
}
/* the fuse box, lid off. A good fuse has a bridge you can see */
function fuses(c, W, H, t, R, o){
  var q = place(W, H), K = close(c, W, H), F = X.byName.electrics.FUSE, ks = Object.keys(F), HOT = []; K.box(24, 14, 252, 160, "#14171d", { t:3, b:6 }); K.r(30, 22, 240, 144, "#1b1f26");
  ks.forEach(function(k, i){ var f = F[k], x = 38 + (i % 5) * 46, y = 30 + (i / 5 | 0) * 68, dead = R.fuse.indexOf(k) >= 0, out = o.pick === k; K.box(x, y, 36, 58, "#0f1217"); K.r(x + 8, y + 44, 5, 10, "#8b95a3"); K.r(x + 23, y + 44, 5, 10, "#8b95a3"); var yy = y + 8 - (out ? 6 : 0); K.box(x + 4, yy, 28, 28, f.col, { t:2, b:3 }); K.r(x + 9, yy + 9, 18, 13, K.hi(f.col, .55)); K.r(x + 11, yy + 11, 3, 11, "#59626e"); K.r(x + 22, yy + 11, 3, 11, "#59626e"); if (!dead) K.r(x + 11, yy + 11, 14, 2, "#59626e"); else { K.r(x + 14, yy + 11, 2, 2, "#59626e"); K.r(x + 20, yy + 11, 2, 2, "#59626e"); K.r(x + 14, yy + 13, 8, 5, "#3a2a20"); K.r(x + 16, yy + 12, 4, 7, "#1b1410"); } K.mid(f.a, x + 18, yy + 2, dead ? "#ffffff" : K.lo(f.col, .7)); HOT.push({ id:k, x:x + q[0], y:y + q[1], w:36, h:58 }); });
  return HOT;
}
/* the belt pushed with a thumb: how far it gives, and its cracks */
function belt(c, W, H, t, R){
  var K = close(c, W, H), a = clamp(R.belt, 0, 1.6), g = (5 + 16 * a) * (.5 + .5 * Math.sin(t * 2.4)), i; if (!S.beltBroken){ K.disc(48, 96, 38, OUT); K.disc(48, 96, 37, "#262a31"); K.disc(252, 96, 38, OUT); K.disc(252, 96, 37, "#262a31"); } K.ball(48, 96, 32, "#8b95a3"); K.ball(252, 96, 32, "#8b95a3"); K.disc(48, 96, 7, "#1d2129"); K.disc(252, 96, 7, "#1d2129"); if (S.beltBroken){ K.hose([20, 130, 90, 190, 180, 130, 230, 180], "#14171d", 11); return []; }
  for (i = 0; i <= 204; i++){ var x = 48 + i, y = 61 + g * Math.sin(i / 204 * Math.PI); K.r(x, y - 5, 1, 11, OUT); K.r(x, y - 4, 1, 9, a > .9 ? "#3a3833" : "#262a31"); K.r(x, y - 4, 1, 1, "#4a505b"); K.r(x, y, 1, 1, "#1a1d23"); if (a > .5 && pxHash(i * 1.9) < (a - .4) * .32) K.r(x, y - 3, 1, 7, "#8a8272"); } K.r(48, 128, 204, 7, "#262a31"); K.r(48, 128, 204, 1, "#4a505b");
  K.disc(150, 48 + g, 9, "#d9a47c"); K.r(142, 10, 17, 38 + g, "#d9a47c"); K.r(142, 10, 3, 38 + g, "#eec09c"); K.r(140, 2, 21, 14, "#2f5f9f"); K.r(172, 66, 1, 24, "#ffc82e"); for (i = 0; i < 5; i++) K.r(172, 66 + i * 6, 5, 1, "#ffc82e"); return [];
}
/* a paper strip in the brake fluid */
function strip(c, W, H, t, R, o){
  var K = close(c, W, H), w = clamp(R.fluidWater / 5, 0, 1), i, fl = K.mix("#efd878", "#5a3a1c", clamp(R.fluidWater / 4.5, 0, 1)), p = smooth(clamp(o.p, 0, 1)); K.box(60, 92, 88, 84, "#e6e1cc", { b:4 }); K.r(63, 116, 82, 56, fl); K.r(63, 116, 82, 1, K.hi(fl, .5)); K.can(86, 78, 36, 16, "#20242b"); var y = 60 + 52 * (1 - p) * (p < 1 ? 1 : 0) - 26 * p; K.r(100, y, 9, 72, OUT); K.r(101, y + 1, 7, 70, "#f4f1e6"); var sc = ["#e9e6a8", "#c9d98a", "#8ac28a", "#5a9fb0", "#6a5ab8"]; K.r(101, y + 50, 7, 18, p > .7 ? K.mix(sc[Math.min(3, Math.floor(w * 4))], sc[Math.min(4, Math.floor(w * 4) + 1)], w * 4 % 1) : "#e9e6a8");
  K.box(186, 40, 74, 128, "#f0ece0"); ["1%", "2%", "3%", "4%", "5%"].forEach(function(s, k){ K.r(194, 50 + k * 22, 26, 15, sc[k]); K.tx(s, 228, 55 + k * 22, "#23272f", 1); }); if (p > .7) K.r(190, 48 + clamp(R.fluidWater - 1, 0, 4) * 22, 34, 19, "rgba(255,90,74,.35)"); return [{ id:"pull", x:0, y:0, w:W, h:H }];
}

/* ================= the car from the side ================= */
var sheet = document.createElement("canvas"), kept = "", keptAt = null;
function car(c, W, H, L, gy, o){
  var b = BODIES[S.bodyIdx], q = LOOKS.opts(S.look, S.bodyIdx), fit = pxSolidFit(b.style, q, L, gy * .9, L * 1.2, 0), id = [S.bodyIdx, W, H, L, gy, Math.round(S.damage), S.dirtLevel, JSON.stringify(S.look)].join(); if (id === kept){ c.drawImage(sheet, 0, 0); return keptAt; }
  /* on a sheet of its own, so its shine and shadows don't touch the wall. Drawn once, then only copied */
  sheet.width = W; sheet.height = H; var g = sheet.getContext("2d"); g.imageSmoothingEnabled = false; var at = pxCar(g, Math.round(W / 2 + fit.off), gy, Math.round(fit.L), b.style, S.look.paint, Object.assign(q, { wheelRot:0, time:0, bounce:0, lights:!!(o && o.lights), night:false, yaw:0, lenM:b.len, seed:7, dirt:S.dirtLevel || 0, damage:S.damage || 0 })); kept = id; keptAt = at || {}; c.drawImage(sheet, 0, 0); return keptAt;
}
function wheels(c, W, H, t, R, o){
  var q = place(W, H), K = kit(c, q[0], q[1]), L = Math.round(Math.min(W * .84, 268)), gy = q[1] + 158, HOT = [], T = X.byName.tires, i; room(K, W, H, true); K.r(-q[0], 158, W, 2, "#1a1d23"); c.fillStyle = "rgba(0,0,0,.34)"; c.fillRect((W - L) / 2 - 4, gy - 1, L + 8, 6); var a = car(c, W, H, L, gy, o), ws = a.wheels, f = a.wxF || W / 2 + L * .32, r = a.wxR || W / 2 - L * .30;
  /* the four pressures under their wheels: the far side stands a step behind */
  [[f, 0], [f, 1], [r, 2], [r, 3]].forEach(function(p){ i = p[1]; var far = i % 2, x = Math.round(p[0] - q[0]) + (far ? 18 : -18), y = 168 + (far ? 3 : 0), psi = Math.round(T.hot(R, i)), off = (R.psi[i] - T.want()) / T.want(), col = R.nail[i] || off < -.2 ? "#ff5a4a" : Math.abs(off) > .1 ? "#ffc82e" : "#43e07b"; K.box(x - 15, y, 31, 18, o.pick === i ? "#3a3212" : "#171b22"); K.mid(psi, x + 1, y + 4, col, 2); K.r(x - 11, y + 20, 23 * (1 - clamp(R.tread[i] + S.tireWear * .5, 0, 1)), 2, col); HOT.push({ id:"t" + i, x:x - 17 + q[0], y:y - 34 + q[1], w:35, h:60 }); if (R.nail[i]) mark(K, x + 14, y, t, "#ff5a4a"); }); return HOT;
}
/* one tire cut open, a dial and a gauge in the groove. o.i which, o.air pumping */
function tire(c, W, H, t, R, o){
  var K = close(c, W, H), T = X.byName.tires, i = o.i, off = (R.psi[i] - T.want()) / T.want(), depth = 8 * (1 - clamp(R.tread[i] * .6 + (S.tireWear || 0) * .8, 0, .95)), sag = clamp(-off, 0, .7) * 14, crown = clamp(off, 0, .5) * 10, x, y;
  for (x = 0; x < 132; x++){ var u = x / 131 * 2 - 1, top = 74 + Math.pow(Math.abs(u), 6) * 24 - crown * (1 - u * u) + sag * (1 - u * u) * .5, gr = (x - 10) % 26 < 6 && x > 10 && x < 124, d = gr ? depth * 1.7 : 0; K.r(24 + x, top + d, 1, 98 - (top - 74) - d, Math.abs(u) > .93 ? "#0f1115" : "#23272f"); K.r(24 + x, top + d, 1, 1, "#4a505b"); if (gr && depth < 2.2) K.r(24 + x, top + d - 1, 1, 1, "#ff5a4a"); if (Math.abs(u) < .86) K.r(24 + x, top + 26, 1, 3, "#7d6a4a"); }
  for (y = 0; y < 60; y++) K.r(40, 112 + y, 100, 1, "#0c0e12"); K.can(34, 150, 112, 22, "#aab3bf"); if (R.nail[i]){ K.r(76, 58, 9, 3, "#c9d1db"); K.r(79, 61, 3, 26, "#8b95a3"); for (y = 0; y < 6; y++){ var z = (t * 1.4 + y / 6) % 1; K.disc(88 + z * 22, 60 - z * 20, 1 + z * 3, "rgba(220,235,245," + (.6 * (1 - z)).toFixed(2) + ")"); } } if (R.flatSpot[i] > .15) K.r(66, 72, 46, 3, "#59616f");
  /* depth gauge */
  K.box(64, 26, 40, 20, "#e6e9ee"); K.mid(depth.toFixed(1), 84, 31, depth < 2 ? "#c2271d" : "#16201a", 2); K.r(82, 46, 3, 28 + depth * 1.7, "#8b95a3");
  /* pressure dial */
  var psi = T.hot(R, i), a = -2.35 + clamp(psi / 60, 0, 1) * 4.7; K.hose([150, 160, 168, 186, 200, 176, 222, 146], "#c2271d", 5); K.disc(224, 92, 47, OUT); K.disc(224, 92, 46, "#8b95a3"); K.disc(224, 92, 42, "#f2f0e8"); for (x = 0; x <= 12; x++){ var b = -2.35 + x / 12 * 4.7, k = x % 2 ? 36 : 33; K.ln(224 + Math.sin(b) * k, 92 - Math.cos(b) * k, 224 + Math.sin(b) * 39, 92 - Math.cos(b) * 39, "#23272f", x % 2 ? 1 : 2); if (!(x % 2)) K.mid(x * 5, 224 + Math.sin(b) * 26, 90 - Math.cos(b) * 26, "#23272f"); }
  var w0 = -2.35 + T.want() / 60 * 4.7; for (x = -6; x <= 6; x++) K.r(224 + Math.sin(w0 + x * .035) * 40, 92 - Math.cos(w0 + x * .035) * 40, 2, 2, "#2fae62"); K.ln(224, 92, 224 + Math.sin(a) * 31, 92 - Math.cos(a) * 31, "#c2271d", 2); K.disc(224, 92, 5, "#23272f"); K.mid(psi.toFixed(0) + " PSI", 224, 112, "#23272f", 1); if (o.air) K.disc(224, 92, 47 + Math.round(Math.sin(t * 40)), "rgba(90,180,255,.12)"); return [];
}

/* ================= on the lift ================= */
function under(c, W, H, t, R, o){
  var q = place(W, H), K = kit(c, q[0], q[1]), L = Math.round(Math.min(W * .74, 236)), x0 = (W - L) / 2 - q[0], gy = 96, LK = X.service.LEAKS(R), HOT = [], i; room(K, W, H, true); [[30, 0], [262, 0]].forEach(function(p){ K.box(p[0], 6, 14, 172, "#c2271d", { t:2 }); for (i = 0; i < 8; i++) K.r(p[0] + 5, 14 + i * 20, 4, 10, "#7a1711"); });
  K.pipe(36, gy + 2, 90, 7, "#59626e"); K.pipe(174, gy + 2, 90, 7, "#59626e"); var a = car(c, W, H, L, q[1] + gy, o); K.r(x0 + 10, gy - 12, L - 20, 7, "#0f1115");
  /* what hangs underneath, from the back to the front */
  var P = function(f){ return x0 + L * f; }; K.pipe(P(.04), gy - 9, L * .60, 6, K.mix("#8b95a3", "#8a4a22", clamp(R.under * 1.2, 0, .9))); K.can(P(.12), gy - 13, L * .12, 11, K.mix("#7d8794", "#8a4a22", clamp(R.under * 1.3, 0, .9))); if (!eng().electric){ K.box(P(.50), gy - 14, L * .15, 13, "#7d8794"); K.box(P(.68), gy - 16, L * .13, 14, "#59626e"); K.bolt(P(.73), gy - 4); } else { K.box(P(.26), gy - 13, L * .48, 11, "#aab3bf"); K.r(P(.28), gy - 9, L * .44, 2, "#f07a1a"); }
  if (R.under > .2) for (i = 0; i < 60 * R.under; i++) K.r(P(.08 + .84 * pxHash(i * 1.7)), gy - 11 + pxHash(i * 4.1) * 6, 2, 1, ["#8a4a22", "#b3622c", "#5e3216"][i % 3]); if (R.salt > .1) for (i = 0; i < 70 * R.salt; i++) K.r(P(.05 + .9 * pxHash(i * 2.9)), gy - 13 + pxHash(i * 6.3) * 9, 1, 1, "#e6ecf2");
  /* cardboard on the floor: what came down during the night */
  K.box(52, 176, 196, 22, "#b08a58", { t:2 }); for (i = 0; i < 24; i++) K.r(56 + i * 8, 180 + (i % 3) * 5, 5, 1, "#9c7848"); LK.forEach(function(l){ var x = 56 + 188 * clamp((l.at - .05) / .92, 0, 1), s = 3 + Math.round(l.n * 8), d = (t * .45 + l.at) % 1; for (i = -s; i <= s; i++){ var h = Math.round(Math.sqrt(s * s - i * i) * .42); K.r(x + i, 188 - h, 1, h * 2 + 1, l.col); } K.r(x - s * .4, 187, Math.max(1, s * .5), 1, "rgba(255,255,255,.4)"); K.r(P(l.at), gy - 2 + d * d * 88, 2, 3, l.col); HOT.push({ id:"l_" + l.id, x:x - 14 + q[0], y:170 + q[1], w:28, h:34 }); });
  if (R.shocks > .5) [P(.2), P(.8)].forEach(function(x){ K.can(x, gy - 24, 7, 20, "#59626e"); K.r(x + 1, gy - 14, 5, 9, "#2a1a0c"); }); return HOT;
}

/* ================= the scanner ================= */
function scan(c, W, H, t, R, o){
  var K = close(c, W, H), i, k; K.box(34, 8, 232, 172, "#c2571d", { t:4, b:8 }); K.box(42, 14, 216, 158, "#14171d", { t:2 }); K.box(54, 24, 192, 112, "#060a0c"); K.r(56, 26, 188, 108, "#0a1614"); for (i = 0; i < 11; i++) K.r(56, 36 + i * 9, 188, 1, "#0e201c"); for (i = 0; i < 12; i++) K.r(64 + i * 15, 26, 1, 108, "#0e201c");
  [[60, 150, "#ffc82e"], [92, 150, "#8b95a3"], [220, 150, "#43e07b"]].forEach(function(b){ K.ball(b[0] + 8, b[1] + 4, 8, b[2]); }); K.hose([150, 180, 150, 196, 110, 202, 90, 214], "#23272f", 6); if (X.old()){ K.mid("NO PLUG", 150, 60, "#ff5a4a", 3); K.mid("THIS CAR IS TOO OLD", 150, 88, "#8ac2b0", 1); return []; }
  if (o.link < 1){ K.mid("LINKING", 150, 62, "#7fe0c0", 2); K.r(90, 86, 120, 8, "#12302a"); K.r(91, 87, 118 * clamp(o.link, 0, 1), 6, "#7fe0c0"); return []; }
  if (o.graph && o.graph.length){ var G = o.graph, cols = ["#7fe0c0", "#ffc82e", "#ff7a5a"]; for (k = 0; k < 3; k++) for (i = 1; i < G.length; i++) K.ln(56 + (i - 1) / 60 * 186, 128 - 92 * clamp(G[i - 1][k], 0, 1), 56 + i / 60 * 186, 128 - 92 * clamp(G[i][k], 0, 1), cols[k]); ["REVS", "HEAT", "VOLT"].forEach(function(s, k){ K.tx(s, 62 + k * 60, 28, cols[k]); }); return []; }
  var L = R.codes; if (!L.length){ K.mid("NO FAULTS", 150, 66, "#43e07b", 3); K.ln(136, 98, 146, 108, "#43e07b", 3); K.ln(146, 108, 166, 90, "#43e07b", 3); } else L.slice(0, 8).forEach(function(q, i){ var x = 64 + (i % 2) * 92, y = 34 + (i >> 1) * 24, sel = o.pick === q.id; K.r(x - 4, y - 4, 86, 20, sel ? "#1d4a40" : "#0c221e"); K.tx(q.id, x, y, q.live ? "#ffc82e" : "#5a8a7c", 2); K.disc(x + 74, y + 5, 3, q.live ? (Math.sin(t * 5) > 0 ? "#ff5a4a" : "#6a1f18") : "#2a4a42"); }); return [];
}

/* ================= inside ================= */
function inside(c, W, H, t, R, o){
  var q = place(W, H), K = kit(c, q[0], q[1]), N = X.byName.climate.now, i, a = X.air(), snow = S.cond === "snow", night = S.cond === "night" || S.cond === "storm"; K.r(-q[0], -q[1], W, H, "#101319");
  /* the view out */
  var sky = snow ? "#b9c8d6" : night ? "#0d1430" : S.cond === "rain" ? "#6b7a8a" : S.cond === "sunset" ? "#e08a5a" : "#7fb8e8"; K.r(-q[0], -q[1], W, 96 + q[1], sky); K.r(-q[0], 62, W, 40, snow ? "#e6edf4" : night ? "#141c22" : "#4f7a3c"); for (i = 0; i < 9; i++){ var x = i * 38 - 20; K.r(x, 40, 22, 26, night ? "#0f1520" : "#59616f"); K.r(x + 4, 45, 4, 5, night && i % 2 ? "#ffd27a" : "#8b95a3"); }
  if (snow || S.cond === "rain" || S.cond === "storm") for (i = 0; i < 46; i++){ var u = (t * (snow ? .3 : 1.6) + pxHash(i)) % 1; K.r(-q[0] + pxHash(i * 3) * W, -q[1] + u * 100, 1, snow ? 1 : 5, snow ? "#ffffff" : "#c3d6e8"); }
  /* frost and fog on this glass */
  if (R.frost > .02) for (i = 0; i < 2600 * R.frost; i++){ var fx = pxHash(i * 1.31), fy = pxHash(i * 2.77), e = Math.max(Math.abs(fx * 2 - 1), Math.abs(fy * 2 - 1)); if (e < 1 - R.frost) continue; K.r(-q[0] + fx * W, -q[1] + fy * 98, 2, 1, i % 3 ? "#e8f4ff" : "#c3e0f4"); } if (R.fog > .05){ c.fillStyle = "rgba(214,222,230," + (R.fog * .6).toFixed(2) + ")"; c.fillRect(0, 0, W, q[1] + 96); }
  K.r(-q[0], 94, W, H, "#1b1f27"); K.r(-q[0], 94, W, 3, "#343b47"); K.r(-q[0], 97, W, 6, "#262c36");
  /* four vents, with the air coming out: blue cold, orange warm */
  [24, 112, 164, 252].forEach(function(x, k){ K.box(x - 4, 108, 34, 20, "#0f1217"); for (i = 0; i < 4; i++) K.r(x, 111 + i * 4, 26, 1, "#3a414c"); if (N.fan > .05) for (i = 0; i < 6; i++){ u = (t * (.6 + N.fan) + i / 6 + k * .13) % 1; var warm = clamp((N.heat - .25) * 2, 0, 1); c.globalAlpha = .55 * (1 - u) * Math.min(1, N.fan * 1.6); K.disc(x + 4 + i * 4, 106 - u * 26, 2 + u * 2, N.comp ? "#7fc6ff" : K.mix("#a9c6d8", "#ff8a3a", warm)); c.globalAlpha = 1; } });
  /* the panel: outside, inside, and the wish */
  K.box(74, 136, 152, 62, "#0c0f14", { t:2 }); K.r(78, 140, 144, 26, "#07140f"); K.tx("OUT " + X.tempText(a).replace("°", ""), 82, 144, "#7fe0c0", 1); K.tx("IN " + X.tempText(R.tCabin).replace("°", ""), 82, 154, "#7fe0c0", 1); K.tx(X.tempText(X.D.cabin.want).replace(/°.*/, ""), 170, 143, "#ffc82e", 4); [[92, N.fan > .05, "FAN"], [122, N.comp, "AC"], [152, N.glass || X.D.cabin.mode === "glass", "GLASS"], [190, X.D.cabin.seat > 0, "SEAT"]].forEach(function(b){ K.box(b[0] - 9, 172, 26, 14, "#262c36"); K.r(b[0] - 3, 175, 14, 3, b[1] ? "#43e07b" : "#3a414c"); K.mid(b[2], b[0] + 4, 189, "#8b95a3"); });
  [[40, X.D.cabin.want / 28], [260, N.fan]].forEach(function(d){ K.disc(d[0], 164, 24, OUT); K.disc(d[0], 164, 23, "#343b47"); K.disc(d[0], 164, 17, "#1b1f27"); var z = -2.3 + clamp(d[1], 0, 1) * 4.6; K.ln(d[0], 164, d[0] + Math.sin(z) * 15, 164 - Math.cos(z) * 15, "#ffffff", 2); }); return [];
}

/* ================= the service book ================= */
function book(c, W, H, t, R, o){
  var K = close(c, W, H), i, L = R.log.slice(-6).reverse(); K.box(18, 20, 132, 156, "#f0ead8", { b:4 }); K.box(150, 20, 132, 156, "#ece5d0", { b:4 }); K.r(147, 22, 6, 152, "#c9bfa4"); for (i = 0; i < 12; i++){ K.r(26, 40 + i * 11, 116, 1, "#d8cfb6"); K.r(158, 40 + i * 11, 116, 1, "#d8cfb6"); } K.tx("SERVICE", 30, 28, "#c2271d", 2); K.tx("KM " + Math.round(R.km), 164, 28, "#23272f", 1);
  /* a stamp for every job done, a pencil ring where one is due */
  L.forEach(function(e, k){ var x = 32 + (k % 2) * 56, y = 48 + (k >> 1) * 42, a = k * 1.7, col = ["#2f5fb0", "#c2271d", "#2f8a4a"][k % 3]; c.globalAlpha = .85; K.disc(x + 22, y + 16, 17, col); K.disc(x + 22, y + 16, 14, "#f0ead8"); K.disc(x + 22, y + 16, 12, col); K.disc(x + 22, y + 16, 11, "#f0ead8"); K.mid(e.t.replace(/Did it yourself: /, "").slice(0, 5), x + 23, y + 10, col); K.mid(Math.round(e.km), x + 23, y + 18, col); c.globalAlpha = 1; });
  (o.due || []).slice(0, 7).forEach(function(d, k){ var y = 46 + k * 18; K.tx(d.j.name.slice(0, 18), 164, y, d.at > 1.25 ? "#c2271d" : "#6b4d1c", 1); K.r(164, y + 7, 100, 4, "#d8cfb6"); K.r(164, y + 7, 100 * clamp(d.at / 2, 0, 1), 4, d.at > 1.25 ? "#c2271d" : "#e0a21c"); }); if (!(o.due || []).length){ K.ln(196, 98, 210, 112, "#2f8a4a", 4); K.ln(210, 112, 240, 78, "#2f8a4a", 4); }
  if (R.sticker > R.km - 900 && R.sticker){ K.box(228, 140, 40, 28, "#2f8a4a"); K.mid("PASS", 248, 148, "#ffffff", 2); } return [];
}
return { kit:kit, hood:hood, dip:dip, volt:volt, coolant:coolant, filter:filter, fuses:fuses, belt:belt, strip:strip, wheels:wheels, tire:tire, under:under, scan:scan, inside:inside, book:book, mark:mark };
})();
