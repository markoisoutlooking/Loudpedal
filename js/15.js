
/* the room, 1920 x 640: drawn by hand in code (paint) with see-through windows, lit like the shop: SHOP_ROOM has the view, the weather and the light.
   back() puts it on the screen; o.s is the scale, o.x and o.y the corner. o.sign is for My cars: the tubes, the name and the door wake up when you walk in; without it (Looks, Tune) everything is on already.
   front() goes on top of the cars: light through the door, dust, and the dark before the tubes catch. arrive() starts that: tubes, neon, then the door rolls up */
window.HOME_ROOM = (function(){
"use strict";
var RM = SHOP_ROOM, IW = 1920, IH = 640, pic = null, lit = null, key = "", sign = null, signKey = "";
var LAMPS = [494, 952, 1426], TUBES = [260, 722, 1188, 1580], TUBEY = 66, still = matchMedia("(prefers-reduced-motion:reduce)").matches, HOLES = [[32, 36, 152, 92, 30, 44, 78, 47], [1724, 64, 196, 348, 90, 14, 98, 174]], BOARD = [720, 114, 468, 112], CLOCK = [512, 128];
function mk(w, h){ var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function img(){ if (!pic) pic = paint(); return pic; }
setTimeout(img, 3000);
/* the cup for the last race of each chapter of the career (97): its stars make it bronze, silver or gold */
var CUPX = [122, 139, 156, 173, 192], BOSS = ["a4", "b5", "c5", "d5", "e5"], cups = null, cupCv = null;
function won(){ var q = S.career && S.career.stars || {}; return BOSS.map(function(k){ return Math.min(3, q[k] || 0); }); }
/* ---------- the garage, drawn by hand in code on 960 x 320 pixels with the cars' own kind of shading: dark outline, light from above and a little from the left, dithered steps ---------- */
function paint(){
  var cv = mk(960, 320), g = cv.getContext("2d"), FL = 205, i, x, y, a, b;
  var H = function(n){ return pxHash(n); }, S = pxShade, R = function(x, y, w, h, c){ g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  var INK = "#100c0d", ramp = function(c){ return [S(c, -.62), S(c, -.38), S(c, -.18), c, S(c, .18), S(c, .42)]; };
  /* a shape shaded step by step: f gives light from 0 to 1, or -1 for nothing there */
  function form(x0, y0, x1, y1, col, f, ink){ var r = ramp(col), X, Y; for (Y = Math.floor(y0) - 1; Y <= y1 + 1; Y++) for (X = Math.floor(x0) - 1; X <= x1 + 1; X++){ var l = f(X + .5, Y + .5); if (l < 0){ if (ink !== 0 && (f(X + 1.5, Y + .5) >= 0 || f(X - .5, Y + .5) >= 0 || f(X + .5, Y + 1.5) >= 0 || f(X + .5, Y - .5) >= 0)) R(X, Y, 1, 1, INK); continue; } R(X, Y, 1, 1, r[Math.max(0, Math.min(5, Math.floor(l * 6 + ((X + Y) & 1 ? .28 : -.28))))]); } }
  function ball(cx, cy, rx, ry, col, ink){ form(cx - rx, cy - ry, cx + rx, cy + ry, col, function(X, Y){ var u = (X - cx) / rx, v = (Y - cy) / ry, d = u * u + v * v; if (d > 1) return -1; return Math.max(0, Math.min(.99, .52 - u * .26 - v * .46 + (1 - d) * .12)); }, ink); }
  function tube(x, y, w, h, col, flat, ink){ form(x, y, x + w - 1, y + h - 1, col, function(X, Y){ if (X < x || X >= x + w || Y < y || Y >= y + h) return -1; var u = flat ? (Y - y) / h : (X - x) / w; return Math.max(0, Math.min(.99, .86 - Math.abs(u - .28) * 1.05)); }, ink); }
  function box(x, y, w, h, col, k){ R(x - 1, y - 1, w + 2, h + 2, INK); for (var j = 0; j < h; j++) R(x, y + j, w, 1, S(col, (k || .10) * (1 - 2 * j / h))); R(x, y, w, 1, S(col, .42)); R(x, y, 1, h, S(col, .20)); R(x + w - 1, y, 1, h, S(col, -.34)); R(x, y + h - 1, w, 1, S(col, -.42)); }
  function wood(x, y, w, h, col){ box(x, y, w, h, col); for (var j = 2; j < h - 1; j += 3) for (var n = 0; n < w; n += 9) if (H(x + n * 3 + j * 17) > .45) R(x + 1 + n + H(n + j) * 4, y + j, Math.min(6, w - n - 2), 1, S(col, H(n * j + 3) > .5 ? -.16 : .10)); }
  function shade(x, y, w, h, a){ g.fillStyle = "rgba(10,5,8," + a + ")"; g.fillRect(x, y, w, h); }
  function drop(x, y, w, h){ shade(x + 3, y + 2, w, h, .20); shade(x + 5, y + 4, w, h, .14); }
  function grip(x, y, w){ R(x, y, w, 2, "#d9dee5"); R(x, y + 2, w, 1, "#4a4f58"); }

  /* bricks */
  R(0, 0, 960, FL, "#3b2420"); var tone = ["#8a4532", "#7c3b2b", "#944d37", "#71352a", "#86402f", "#5f2f28"];
  for (y = 20, i = 0; y < 140; y += 7, i++) for (x = -(i & 1) * 9; x < 960; x += 18){ a = H(x * 3 + i * 71); b = tone[Math.floor(a * 6)]; R(x, y, 17, 6, b); R(x, y, 17, 1, S(b, .16)); R(x, y + 5, 17, 1, S(b, -.24)); R(x + 16, y, 1, 6, S(b, -.16)); for (var n = 0; n < 4; n++) if (H(a * 900 + n) > .5) R(x + 1 + H(a * 77 + n) * 14, y + 1 + H(a * 31 + n) * 4, 2, 1, S(b, H(n + a * 13) > .5 ? .10 : -.16)); if (a > .965) R(x + 3, y + 1, 7, 3, S(b, -.4)); }
  /* the lower wall in dark boards, with a rail */
  R(0, 134, 960, 71, "#22252b"); for (x = 0; x < 960; x += 15){ b = ["#30353d", "#2c3138", "#343a43"][Math.floor(H(x) * 3)]; R(x, 138, 14, 62, b); R(x, 138, 1, 62, S(b, .22)); R(x + 13, 138, 1, 62, S(b, -.3)); for (n = 0; n < 5; n++) R(x + 2 + H(x + n) * 9, 142 + H(x * 2 + n) * 48, 1, 4 + H(n * x) * 9, S(b, H(n + x) > .5 ? .09 : -.14)); } tube(0, 132, 960, 5, "#4b525e", 1); R(0, 198, 960, 7, "#15171b"); R(0, 198, 960, 1, "#4b525e");
  /* soft dark towards the ceiling and the floor */
  for (i = 0; i < 26; i++) shade(0, 20 + i, 960, 1, .42 * (1 - i / 26)); for (i = 0; i < 16; i++) shade(0, FL - i, 960, 1, .30 * (1 - i / 16));
  /* steel under the roof */
  R(0, 0, 960, 19, "#17191e"); for (x = -20; x < 960; x += 34){ for (i = 0; i < 17; i++){ R(x + i, 17 - i, 3, 1, "#3d444f"); R(x + 34 - i, 17 - i, 3, 1, "#2c323b"); R(x + i, 17 - i, 1, 1, "#5d6675"); } } box(0, 0, 960, 4, "#4d5663"); box(0, 15, 960, 6, "#4d5663"); for (x = 9; x < 960; x += 34){ R(x, 17, 2, 2, "#9aa5b4"); R(x, 19, 2, 1, "#20242b"); }
  tube(0, 24, 862, 3, "#8c5a34", 1); for (x = 40; x < 860; x += 95){ box(x, 22, 4, 7, "#6d7683"); }

  /* window, left */
  drop(12, 14, 84, 54); box(11, 13, 86, 56, "#59616e"); R(16, 18, 76, 46, INK); wood(8, 68, 92, 4, "#8a5c35");
  /* roll-up door, right: frame, rails, the rolled up part */
  R(846, 21, 114, 184, "#1d2025"); box(848, 30, 13, 175, "#667080"); for (y = 38; y < 200; y += 12){ R(853, y, 3, 3, "#2a2f37"); R(853, y, 3, 1, "#98a3b2"); } for (y = 9, i = 0; y < 29; y += 5, i++) tube(846, y, 114, 5, i & 1 ? "#7e8997" : "#8c98a7", 1, 0); box(846, 28, 114, 4, "#e2b22e"); for (x = 848; x < 960; x += 12) for (i = 0; i < 4; i++) R(x + i, 28 + i, 6, 1, "#1b1c20"); R(862, 32, 98, 173, INK);
  box(838, 112, 6, 12, "#d6d2c8"); R(840, 115, 2, 2, "#3dd16a"); R(840, 119, 2, 2, "#d84535");

  /* steel shelves with boxes, tins and bottles */
  drop(0, 84, 46, 120); [92, 120, 148, 178].forEach(function(q, k){ for (i = 0; i < 3; i++){ a = H(k * 9 + i); var c = ["#b98a56", "#3f6b4a", "#a43a30", "#3c5f86", "#c7a13a", "#8c6239"][Math.floor(H(k * 5 + i * 3 + 2) * 6)], w = 11 + Math.floor(a * 3), h = 12 + Math.floor(H(k + i * 7) * 8); if (H(k * 3 + i * 11) > .68){ tube(2 + i * 14, q - 13, 8, 13, c); R(4 + i * 14, q - 16, 4, 3, "#20242b"); R(3 + i * 14, q - 9, 6, 4, "#e9e3d2"); } else { box(2 + i * 14, q - h, w, h, c); R(4 + i * 14, q - h + 4, w - 4, 4, S(c, .35)); R(2 + i * 14, q - h + 1, w, 1, S(c, .3)); } } box(0, q, 45, 3, "#6b7482"); }); tube(43, 74, 4, 131, "#6b7482"); tube(0, 74, 3, 131, "#5b6371");
  /* tool board: every tool on its hook */
  drop(52, 84, 118, 60); wood(52, 84, 118, 60, "#b07c47"); for (y = 88; y < 142; y += 5) for (x = 56; x < 168; x += 5) R(x, y, 1, 1, "#7b5128"); R(52, 84, 118, 2, "#6f4724"); R(52, 142, 118, 2, "#6f4724");
  var ST = "#c9d1dc", spanner = function(x, y, h){ shade(x + 1, y + 2, 4, h, .35); tube(x + 1, y + 3, 3, h - 6, ST, 0, 0); box(x, y, 5, 4, ST); R(x + 2, y - 1, 1, 3, "#7b5128"); box(x, y + h - 4, 5, 4, ST); R(x + 2, y + h - 2, 1, 2, "#5a3d1f"); };
  for (i = 0; i < 8; i++) spanner(57 + i * 7, 89, 26 - i * 2); ["#d23a2c", "#d23a2c", "#e4b42f", "#2f78c4", "#2f78c4", "#3f9e57"].forEach(function(c, k){ shade(118 + k * 7, 91, 4, 20, .3); tube(116 + k * 7, 89, 4, 9, c); R(117 + k * 7, 99, 2, 11 - k, ST); });
  /* hammer, saw, pliers, tape */
  tube(62, 122, 3, 19, "#b9743a"); box(57, 118, 13, 5, "#7d8794"); g.fillStyle = INK; g.beginPath(); g.moveTo(75, 120); g.lineTo(108, 124); g.lineTo(108, 128); g.lineTo(75, 133); g.fill(); g.fillStyle = "#dbe1e9"; g.beginPath(); g.moveTo(77, 121); g.lineTo(107, 125); g.lineTo(107, 127); g.lineTo(77, 131); g.fill(); for (x = 78; x < 106; x += 2) R(x, 131 - (x - 77) / 8, 1, 1, "#6d7683"); box(105, 120, 9, 11, "#c0452f"); R(108, 123, 3, 5, "#7b4a27"); [122, 133].forEach(function(q, k){ R(q, 117, 2, 8, ST); R(q + 3, 117, 2, 8, ST); ball(q + 2.5, 126, 2, 2, "#8c96a4"); tube(q - 1, 128, 3, 11, k ? "#2f78c4" : "#d23a2c"); tube(q + 3, 128, 3, 11, k ? "#2f78c4" : "#d23a2c"); }); ball(152, 127, 8, 8, "#2a2d33"); ball(152, 127, 5, 5, "#e4b42f"); ball(152, 127, 2, 2, "#2a2d33");
  /* workbench with a vise, drawers and a stool */
  R(56, 157, 112, 46, "#15110f"); drop(50, 150, 122, 54); [52, 132].forEach(function(q){ wood(q, 158, 38, 45, "#7d5330"); for (i = 0; i < 3; i++){ wood(q + 3, 161 + i * 14, 32, 11, "#966438"); grip(q + 13, 165 + i * 14, 12); } }); for (y = 184; y < 187; y++) R(91, y, 40, 1, "#4a3220"); ball(101, 194, 8, 8, "#25282e"); ball(101, 194, 4, 4, "#878f9b"); box(112, 186, 17, 16, "#a43a30"); R(116, 183, 9, 3, "#2a2d33"); wood(48, 150, 126, 7, "#c08a50");
  box(60, 143, 14, 6, "#3f6f9e"); box(57, 137, 6, 9, "#3f6f9e"); box(72, 137, 6, 9, "#3f6f9e"); R(62, 140, 11, 2, ST); tube(88, 138, 6, 11, "#c0452f"); R(89, 135, 3, 3, "#e4b42f"); tube(97, 140, 7, 9, "#3f9e57"); box(110, 144, 19, 5, "#30343c"); R(113, 142, 12, 2, "#d23a2c"); tube(140, 134, 2, 15, "#5b6371"); form(134, 128, 153, 135, "#3f9e57", function(X, Y){ return Y > 128 && Y < 135 && Math.abs(X - 143) < 3 + (Y - 128) * 1.1 ? .7 - (X - 143) * .03 : -1; });
  tube(107, 172, 3, 26, "#8c96a4"); R(99, 198, 19, 2, INK); R(100, 197, 17, 1, "#8c96a4"); [99, 116].forEach(function(q){ ball(q, 201, 2, 2, "#25282e"); }); tube(97, 167, 23, 5, "#c0352a", 1); R(99, 168, 14, 1, "#f08a78");
  /* red tool chest */
  drop(177, 138, 45, 64); box(177, 138, 45, 60, "#c2281f", .16); R(177, 138, 45, 7, "#8f1a15"); R(178, 139, 43, 1, "#ef7362"); [147, 154, 161, 168, 177, 187].forEach(function(q, k){ var h = k < 4 ? 6 : 9; box(180, q, 39, h, "#cf3126", .12); grip(186, q + 2, 27); }); R(183, 140, 9, 3, "#f1e9d6"); [181, 215].forEach(function(q){ ball(q + 1, 201, 3, 3, "#25282e"); ball(q + 1, 201, 1, 1, "#aab3bf"); }); tube(184, 128, 5, 10, "#4c86bd"); tube(191, 126, 5, 12, "#e4b42f"); tube(198, 129, 5, 9, "#d9dee5"); R(185, 126, 3, 2, "#e9e3d2"); R(192, 124, 3, 2, "#25282e"); box(206, 133, 12, 5, "#30343c");
  /* four tires */
  drop(229, 134, 38, 68); for (i = 0; i < 4; i++){ y = 187 - i * 17; form(228, y, 265, y + 15, "#33363d", function(X, Y){ var u = Math.abs(X - 247) / 19, v = Math.abs(Y - y - 8) / 8; return u > 1 || v > 1 || u > .9 && v > .5 || u > .96 && v > .2 ? -1 : Math.max(0, .72 - (X - 238) * .018 - v * .28); }); for (x = 231; x < 264; x += 4){ R(x, y + 4, 2, 3, "#1a1c20"); R(x + 2, y + 9, 2, 3, "#1a1c20"); } R(231, y + 1, 29, 1, "#666c77"); R(230, y + 7, 34, 1, "#1a1c20"); } ball(247, 135, 14, 2, "#1a1c20", 0);

  /* shelf for the cups, and the helmets. cups(list) paints what was won on a sheet of its own; an empty place keeps its stand and a faint outline */
  drop(114, 74, 130, 8); [120, 234].forEach(function(q){ box(q, 80, 4, 8, "#4d5663"); }); wood(112, 75, 132, 5, "#a06f3d");
  var cup = function(x, z, c, n){
    box(x - 5 * z, 75 - 5 * z, 10 * z, 5 * z, n ? "#2b211c" : "#231c19"); if (!n){ g.globalAlpha = .34; form(x - 6 * z, 75 - 20 * z, x + 6 * z, 75 - 7 * z, "#1c1413", function(X, Y){ var v = (Y - 75 + 20 * z) / (13 * z), u = Math.abs(X - x) / z; return v >= 0 && v <= 1 && u < 5 * Math.sqrt(1 - v * v * .85) ? .2 : -1; }, 0); g.globalAlpha = 1; R(x - 2 * z, 75 - 3 * z, 4 * z, 1, "#5b4a40"); return; }
    R(x - 3 * z, 75 - 4 * z, 6 * z, 2, "#e6c860"); tube(x - z, 75 - 9 * z, 2 * z, 4 * z, c); form(x - 7 * z, 75 - 22 * z, x + 7 * z, 75 - 9 * z, c, function(X, Y){ var v = (Y - 75 + 22 * z) / (13 * z), u = Math.abs(X - x) / z; if (v < 0 || v > 1) return -1; if (u < 5.2 * Math.sqrt(1 - v * v * .85)) return Math.max(0, Math.min(.99, .78 - (X - x + 2) / z * .09)); return u < 7 && u > 5.6 && v > .08 && v < .5 && (u > 6.1 || v > .4 || v < .16) ? .5 : -1; }); R(x - 3 * z, 75 - 20 * z, 1, 7 * z, "#fff8dc"); for (var q = 0; q < n; q++) R(x - 3 + q * 3 - (n - 3) * 1.5 - 1, 75 - 16 * z, 2, 2, "#fffbe8"); };
  cups = function(list){ var was = g; cupCv = cupCv || mk(960, 320); g = cupCv.getContext("2d"); g.clearRect(0, 0, 960, 320); list.forEach(function(n, i){ cup(CUPX[i], i === 4 ? 1.45 : 1.15, ["", "#b8743a", "#b9c2cf", "#e8b534"][n], n); }); g = was; };
  [[213, "#e8ebf0", "#c0352a"], [232, "#c2281f", "#f1e9d6"]].forEach(function(q){ ball(q[0], 65, 9, 9, q[1]); R(q[0] - 1, 56, 3, 7, q[2]); R(q[0] - 1, 56, 1, 7, S(q[2], .3)); form(q[0] - 1, 61, q[0] + 9, 68, "#27303e", function(X, Y){ return X > q[0] - 1 && Y > 61.5 && Y < 67.5 && (X - q[0]) * (X - q[0]) + (Y - 65) * (Y - 65) < 80 ? .85 - (Y - 61) * .11 : -1; }); R(q[0] + 2, 63, 5, 1, "#a9c9ea"); R(q[0] - 5, 73, 11, 2, "#1b1c20"); });

  /* wall clock: its hands are drawn in back(), they show the real time */
  shade(CLOCK[0] / 2 - 9, CLOCK[1] / 2 - 7, 21, 21, .28); ball(CLOCK[0] / 2, CLOCK[1] / 2, 11, 11, "#c2281f"); ball(CLOCK[0] / 2, CLOCK[1] / 2, 9, 9, "#f1ead8", 0); for (i = 0; i < 12; i++) R(CLOCK[0] / 2 - .5 + Math.sin(i * .5236) * 7.4, CLOCK[1] / 2 - .5 - Math.cos(i * .5236) * 7.4, 1, 1, i % 3 ? "#8b8274" : "#1b1c20");
  /* fire extinguisher under it, on its red board */
  drop(250, 90, 14, 34); box(249, 88, 15, 36, "#d9d3c4"); R(250, 89, 13, 5, "#c2281f"); R(252, 91, 9, 1, "#f6efe0"); tube(253, 101, 7, 20, "#d23a2c"); R(253, 107, 7, 5, "#f1e9d6"); R(255, 109, 3, 1, "#8c4526"); box(254, 98, 5, 2, "#2a2d33"); R(251, 98, 3, 1, "#2a2d33"); R(251, 99, 1, 12, "#1b1c20");
  /* air hose on its reel, and the compressor it runs from */
  shade(293, 143, 26, 26, .35); for (i = 0; i < 4; i++){ var hr = 13 - i * 2.4; form(304 - hr, 154 - hr, 304 + hr, 154 + hr, i & 1 ? "#d89c22" : "#eab42e", function(X, Y){ var q = Math.sqrt((X - 304) * (X - 304) + (Y - 154) * (Y - 154)); return q > hr || q < hr - 2.2 ? -1 : Math.max(.1, .74 - (Y - 154) / hr * .3 - (X - 304) / hr * .16); }, i ? 0 : 1); } ball(304, 154, 4, 4, "#4d5663"); ball(304, 154, 1.5, 1.5, "#c9d1dc", 0); tube(314, 160, 2, 24, "#eab42e"); R(313, 183, 4, 3, "#8c96a4");
  drop(284, 178, 50, 24); tube(284, 178, 48, 17, "#b9271e", 1); R(288, 183, 22, 4, "#f1e9d6"); R(290, 184, 14, 1, "#7a1a14"); R(284, 178, 2, 17, "#7a1a14"); R(330, 178, 2, 17, "#7a1a14"); box(289, 169, 17, 8, "#3b414b"); for (i = 0; i < 5; i++) R(291 + i * 3, 170, 1, 6, "#666f7c"); ball(319, 173, 5, 5, "#25282e"); ball(319, 173, 2, 2, "#8c96a4", 0); ball(328, 174, 2.4, 2.4, "#f1ead8"); R(328, 173, 1, 2, "#c2281f"); [290, 325].forEach(function(q){ ball(q, 199, 4, 4, "#25282e"); ball(q, 199, 1.4, 1.4, "#8c96a4", 0); });

  /* two posters; the cars on them are the game's own */
  [[274, ["#263a7a", "#7a4a9a", "#e8667a", "#ffb75e"], 3, "#d8332a"], [624, ["#3c8fd0", "#7cc0ea", "#bfe4f2", "#eef6ea"], 8, "#f2b632"]].forEach(function(q, k){
    var X = q[0], Y = 45, W = 58, T = 80; drop(X - 3, Y - 3, W + 6, T + 6); box(X - 3, Y - 3, W + 6, T + 6, "#2a2420"); R(X, Y, W, T, "#efe6d0"); g.save(); g.beginPath(); g.rect(X + 3, Y + 3, W - 6, T - 6); g.clip();
    for (y = 0; y < 44; y++){ var f = y / 44 * 3, m = Math.floor(f); for (x = 0; x < W; x++) R(X + x, Y + y, 1, 1, q[1][Math.min(3, m + (f - m > [.2, .7, .45, .95][(x & 1) + (y & 1) * 2] ? 1 : 0))]); }
    ball(X + (k ? 16 : 29), Y + (k ? 14 : 34), k ? 6 : 11, k ? 6 : 11, k ? "#fff3c4" : "#ffd75e", 0); for (x = 0; x < W; x++){ a = Math.abs((x + 7) % 26 - 13) * .9 + H(Math.floor(x / 3) + k * 9) * 3; R(X + x, Y + 30 + a, 1, 40, k ? "#5d7f9c" : "#4a2d62"); if (k && a < 6) R(X + x, Y + 30 + a, 1, 3, "#f4f8fb"); R(X + x, Y + 40 + H(Math.floor(x / 2) + 50) * 5, 1, 30, k ? "#3f7a45" : "#2c1d40"); }
    R(X, Y + 53, W, 30, k ? "#5a606b" : "#33284a"); R(X, Y + 53, W, 1, "#c7ccd4"); for (x = 2; x < W; x += 12) R(X + x, Y + 71, 7, 1, "#f1e9d6"); pxCar(g, X + 6, Y + 68, 46, BODIES[q[2]].style, q[3], { wheelRot:.6, time:0, bounce:0, seed:7 }); g.restore(); R(X + 5, Y + 5, 1, 34, "rgba(255,255,255,.25)"); [[X - 1, Y - 1], [X + W, Y - 1], [X - 1, Y + T], [X + W, Y + T]].forEach(function(z){ R(z[0], z[1], 1, 1, "#c9a45a"); }); });

  /* the board for the neon name */
  drop(357, 54, 241, 64); box(356, 53, 242, 64, "#6b7482"); R(360, 57, 234, 56, "#0b0c10"); for (y = 57; y < 113; y += 4) R(360, y, 234, 1, "#101218"); [[358, 55], [594, 55], [358, 113], [594, 113]].forEach(function(q){ R(q[0], q[1], 2, 2, "#d9dee5"); }); R(372, 26, 1, 27, "#1a1c20"); R(580, 26, 1, 27, "#1a1c20");

  /* long cabinet with a lit edge */
  drop(346, 150, 250, 52); R(346, 156, 249, 46, "#15161a"); [346, 383, 520, 557].forEach(function(q, k){ box(q + 1, 157, 35, 41, "#3b414b", .14); R(q + 4, 160, 29, 1, "#59616e"); for (i = 0; i < 3; i++) R(q + 8, 163 + i * 2, 20, 1, "#23272e"); tube(k & 1 ? q + 5 : q + 28, 173, 2, 11, "#c9d1dc", 0, 0); }); for (i = 0; i < 4; i++) for (x = 0; x < 3; x++){ box(421 + x * 33, 157 + i * 10.4, 31, 9, "#434a55", .12); grip(429 + x * 33, 160 + i * 10.4, 15); } R(346, 199, 249, 3, "#0d0e11"); wood(343, 149, 255, 6, "#b98148"); R(346, 156, 249, 1, "#ffd58a"); g.fillStyle = "rgba(255,190,100,.24)"; g.fillRect(346, 157, 249, 4); g.fillStyle = "rgba(255,190,100,.12)"; g.fillRect(346, 161, 249, 7);
  /* on it: a plant, books, a toolbox, a radio, a toy car, a lantern */
  var leaf = function(x, y, an, l, w, c){ var r = ramp(c); for (var k = 0; k <= l; k++){ var u = k / l, X = x + Math.cos(an) * k + Math.cos(an) * u * u * 2, Y = y + Math.sin(an) * k + u * u * l * .34, z = Math.max(1, Math.sin(Math.min(1, u * 1.15) * Math.PI) * w); R(X - z / 2 - 1, Y - z / 2 - 1, z + 2, z + 2, k ? "rgba(12,22,14,.55)" : INK); } for (k = 0; k <= l; k++){ u = k / l; X = x + Math.cos(an) * k + Math.cos(an) * u * u * 2; Y = y + Math.sin(an) * k + u * u * l * .34; z = Math.max(1, Math.sin(Math.min(1, u * 1.15) * Math.PI) * w); R(X - z / 2, Y - z / 2, z, z, r[2 + (k & 1)]); R(X - z / 2, Y - z / 2, z * .6, 1, r[4]); R(X, Y, 1, 1, r[5]); } };
  var plant = function(x, y, n, l, w, seed){ for (var k = 0; k < n; k++){ var u = (k * 7 % n) / (n - 1), q = -Math.PI * (.06 + .88 * u); leaf(x, y, q, l * (.72 + H(seed + k) * .4), w, ["#3f8a47", "#2f7340", "#56a04c"][k % 3]); } };
  plant(362, 141, 9, 13, 4, 3); tube(356, 140, 12, 9, "#c4693c"); R(355, 139, 14, 2, "#dd8a58");
  [["#a43a30", 0], ["#2f6db3", 3], ["#d8b04a", 6]].forEach(function(q){ box(377 + q[1] * .4, 146 - q[1], 20 - q[1] * .5, 3, q[0], .05); R(380, 147 - q[1], 12, 1, "#efe6d0"); }); box(407, 139, 25, 10, "#c2281f"); R(407, 143, 25, 1, "#5f120e"); R(414, 135, 11, 2, "#25282e"); R(413, 136, 2, 3, "#25282e"); R(424, 136, 2, 3, "#25282e"); R(418, 142, 3, 3, "#e4b42f"); box(446, 136, 28, 13, "#7d5330"); ball(453, 142, 4, 4, "#2a2d33"); ball(467, 142, 4, 4, "#2a2d33"); R(458, 139, 4, 2, "#ffca6a"); R(470, 126, 1, 10, "#aab3bf"); pxCar(g, 522, 149, 34, BODIES[3].style, "#c2281f", { wheelRot:.6, time:0, bounce:0, seed:7 });
  tube(571, 134, 10, 12, "#ffcf74"); R(574, 137, 4, 7, "#fff6d8"); R(570, 146, 12, 3, "#33302e"); R(570, 131, 12, 3, "#33302e"); R(570, 134, 1, 12, "#33302e"); R(581, 134, 1, 12, "#33302e"); R(573, 127, 6, 1, "#33302e"); R(572, 128, 1, 3, "#33302e"); R(579, 128, 1, 3, "#33302e");
  /* big plant */
  drop(602, 186, 20, 16); plant(612, 176, 13, 42, 8, 21); tube(602, 184, 20, 18, "#b85f36"); box(600, 181, 24, 4, "#cf7a4c"); R(604, 188, 16, 1, "#8c4526");
  /* leather sofa */
  drop(630, 152, 116, 50); [632, 738].forEach(function(q){ R(q, 199, 4, 5, "#2a1a12"); }); var LE = "#8f5430", pad = function(x, y, w, h, c, rr){ form(x, y, x + w - 1, y + h - 1, c, function(X, Y){ var u = X - x, v = Y - y, dx = Math.max(0, rr - u, u - w + rr), dy = Math.max(0, rr - v, v - h + rr); if (u < 0 || v < 0 || u > w || v > h || dx * dx + dy * dy > rr * rr) return -1; return Math.max(.04, .80 - v / h * .52 - u / w * .10 + (H(Math.floor(X / 3) * 7 + Math.floor(Y / 2) * 3) - .5) * .10); }); };
  pad(637, 146, 51, 34, LE, 6); pad(688, 146, 51, 34, LE, 6); [[655, 158], [671, 158], [706, 158], [722, 158]].forEach(function(q){ R(q[0], q[1], 2, 2, "#4a2816"); R(q[0], q[1] + 2, 2, 1, "#b9794c"); }); pad(637, 173, 51, 14, "#9d5f38", 4); pad(688, 173, 51, 14, "#9d5f38", 4); pad(634, 186, 108, 14, "#7c4727", 3); pad(628, 160, 14, 41, "#8a4f2c", 6); pad(734, 160, 14, 41, "#7a4526", 6); g.save(); g.translate(657, 167); g.rotate(-.18); box(-8, -8, 16, 15, "#c2281f"); R(-8, -2, 16, 3, "#f1e9d6"); g.restore(); for (y = 0; y < 22; y++) for (x = 0; x < 20; x++) if (y < 20 || x & 1) R(709 + x + y * .12, 172 + y, 1, 1, ((x >> 2) + (y >> 2)) & 1 ? (y < 12 ? "#e8e3d6" : "#bdb8ac") : "#1f2228");
  /* red fridge */
  drop(752, 98, 38, 104); pad(751, 97, 38, 32, "#c2281f", 5); pad(751, 130, 38, 69, "#c2281f", 4); R(754, 101, 3, 24, "#ee7a68"); R(754, 135, 3, 58, "#ee7a68"); tube(782, 110, 3, 14, "#d9dee5"); tube(782, 137, 3, 24, "#d9dee5"); R(753, 199, 5, 4, "#1b1c20"); R(782, 199, 5, 4, "#1b1c20"); box(762, 104, 12, 5, "#d9dee5"); box(762, 142, 11, 9, "#f1e9d6"); R(764, 144, 7, 2, "#2f78c4"); R(764, 147, 5, 1, "#8c96a4"); ball(768, 160, 4, 4, "#e4b42f"); box(760, 88, 15, 9, "#a9713e"); plant(767, 88, 8, 11, 4, 40);
  /* arcade machine; its screen moves in back() */
  drop(796, 96, 46, 106); g.fillStyle = INK; g.beginPath(); g.moveTo(794, 95); g.lineTo(842, 95); g.lineTo(842, 112); g.lineTo(839, 116); g.lineTo(839, 146); g.lineTo(844, 152); g.lineTo(842, 204); g.lineTo(794, 204); g.lineTo(792, 152); g.lineTo(797, 146); g.lineTo(797, 116); g.lineTo(794, 112); g.fill(); box(796, 97, 44, 13, "#e4682a", .2); for (x = 0; x < 40; x += 5) for (i = 0; i < 9; i++) R(798 + x + i * .5, 99 + i, 2, 1, x % 10 ? "#ffd45c" : "#c22a50"); R(799, 112, 38, 34, "#1b1d26"); R(802, 115, 30, 28, INK); for (y = 0; y < 26; y++) R(803, 116 + y, 28, 1, y < 13 ? pxMix("#2a2a72", "#f0709a", y / 13) : "#2b2f3d"); ball(817, 128, 5, 5, "#ffd45c", 0); R(803, 129, 28, 13, "#2b2f3d"); for (y = 0; y < 13; y++) R(817 - y * .7, 129 + y, y * 1.4 + 1, 1, y % 4 < 2 ? "#c9ced8" : "#5b6170"); R(813, 137, 8, 3, "#e23a3a"); R(814, 135, 6, 2, "#7fd4ff"); box(794, 147, 48, 7, "#30343c"); R(803, 142, 2, 6, "#aab3bf"); ball(804, 142, 2, 2, "#d23a2c"); ["#ffd45c", "#3dd16a", "#4fb4ff"].forEach(function(c, k){ R(816 + k * 7, 149, 3, 2, c); }); box(796, 155, 44, 47, "#262a4a", .2); for (i = 0; i < 5; i++) for (x = 0; x < 44; x += 11) R(796 + x + (i & 1) * 5, 160 + i * 8, 6, 2, ["#4f56a8", "#c22a50"][i & 1]); box(809, 172, 17, 15, "#14161b"); R(813, 176, 3, 6, "#c9d1dc"); R(819, 176, 3, 6, "#c9d1dc");

  /* tube lights on chains; the light in them is switched in back() */
  TUBES.forEach(function(q){ q /= 2; [q - 36, q + 35].forEach(function(z){ for (y = 21; y < 29; y += 2) R(z, y, 1, 1, "#7b8593"); }); shade(q - 47, 38, 98, 3, .25); box(q - 50, 29, 100, 3, "#aeb7c2", .2); R(q - 50, 32, 100, 3, "#5f6874"); R(q - 47, 32, 94, 2, "#8e98a4"); box(q - 51, 31, 3, 4, "#3d434d"); box(q + 48, 31, 3, 4, "#3d434d"); });
  /* lamps on their cords */
  [246, 475, 712].forEach(function(q){ R(q, 0, 2, 17, "#0d0e11"); box(q - 2, 15, 6, 4, "#5b6371"); form(q - 15, 18, q + 16, 31, "#33473f", function(X, Y){ var v = (Y - 18) / 13; return v < 0 || v > 1 || Math.abs(X - q - 1) > 3 + 13 * Math.sqrt(v) ? -1 : Math.max(0, .78 - (X - q + 5) * .032); }); R(q - 14, 31, 31, 1, "#ffe9b8"); ball(q + 1, 32, 5, 3, "#fff0c0", 0); });

  /* polished floor: the wall upside down in it, joints, marks and the painted bays */
  for (y = FL; y < 320; y++){ a = (y - FL) / 115; R(0, y, 960, 1, pxMix("#4a4645", "#2d2b2d", a)); } g.save(); g.beginPath(); g.rect(0, FL, 960, 115); g.clip(); for (i = 0; i < 5; i++){ g.globalAlpha = .13; g.setTransform(1, 0, 0, -1, (i - 2) * 1.5, FL * 2 + i * 3); g.drawImage(cv, 0, 60, 960, FL - 60, 0, 60, 960, FL - 60); } g.restore();
  for (i = 0; i < 2600; i++){ a = H(i * 3 + 1); y = FL + 1 + a * 114; x = H(i * 7 + 2) * 960; g.fillStyle = H(i) > .5 ? "rgba(255,240,220,.055)" : "rgba(0,0,0,.13)"; g.fillRect(Math.round(x), Math.round(y), 2 + H(i * 5) * (3 + a * 9), 1); }
  for (i = 0; i < 9; i++){ x = H(i * 17 + 5) * 900 + 20; y = FL + 14 + H(i * 23) * 90; for (var k2 = 0; k2 < 16; k2++){ g.fillStyle = "rgba(12,9,10,.10)"; g.fillRect(Math.round(x + (H(i * 40 + k2) - .5) * 26), Math.round(y + (H(i * 9 + k2 * 3) - .5) * 6), 6 + H(k2 + i) * 12, 1); } }
  /* oil that dripped where cars stood, with its rainbow skin, and the marks of tires that left in a hurry */
  [[322, 271, 25, 7, 1], [640, 262, 17, 5, 2], [474, 281, 30, 6, 3], [806, 262, 22, 6, 4], [120, 266, 18, 5, 5]].forEach(function(q){
    for (y = -q[3]; y <= q[3]; y++) for (x = -q[2]; x <= q[2]; x++){ var an = Math.atan2(y * q[2] / q[3], x), e = 1 + .16 * Math.sin(an * 3 + q[4]) + .10 * Math.sin(an * 5 + q[4] * 2.3) + .07 * Math.sin(an * 9 + q[4]), d = Math.sqrt(x * x / q[2] / q[2] + y * y / q[3] / q[3]) / e; if (d > 1 || d > .86 && (x + y) & 1) continue; g.fillStyle = "rgba(9,8,12," + (d > .8 ? .34 : .58) + ")"; g.fillRect(q[0] + x, q[1] + y, 1, 1); var rg = (d * 3.1 + Math.sin(x * .16 + q[4]) * .22) % 1; if (d > .22 && d < .82 && H(x * 5 + y * 91) > .32){ g.fillStyle = rg < .22 ? "rgba(206,92,170,.17)" : rg < .42 ? "rgba(92,120,224,.19)" : rg < .60 ? "rgba(76,196,170,.16)" : rg < .76 ? "rgba(226,190,84,.15)" : "rgba(0,0,0,0)"; g.fillRect(q[0] + x, q[1] + y, 1, 1); } if (d < .5 && y < -q[3] * .15 && y > -q[3] * .45 && x < q[2] * .1){ g.fillStyle = "rgba(210,224,240,.13)"; g.fillRect(q[0] + x, q[1] + y, 1, 1); } }
    for (i = 0; i < 7; i++){ x = q[0] + (H(q[4] * 9 + i) - .5) * q[2] * 3.2; y = q[1] + (H(q[4] * 5 + i * 3) - .4) * q[3] * 3; g.fillStyle = "rgba(9,8,12,.42)"; g.fillRect(Math.round(x), Math.round(y), 1 + H(i) * 3, 1); } });
  [[560, 252, 330, .10], [566, 266, 330, .15]].forEach(function(q, k){ for (x = 0; x < q[2]; x++){ var u = x / q[2], yy = q[1] + Math.sin(u * 2.2) * 5 - u * u * 12; for (n = 0; n < 4 - k * 0; n++) if (H(x * 3 + n * 57 + k * 11) > .26 + u * .3) shade(q[0] + x, yy + n, 1, 1, .20 * (1 - u * .7)); } });
  [238, 268].forEach(function(q){ R(0, q, 960, 1, "#201e20"); R(0, q + 1, 960, 1, "#575251"); }); shade(0, FL, 960, 2, .5);
  [[163, 10], [370, 300], [588, 655], [788, 945]].forEach(function(q){ for (y = 0; y < 68; y++){ var u = y / 68, xx = q[0] + (q[1] - q[0]) * u, ww = 4 + u * 7; for (x = 0; x < ww; x++) if (H(Math.round(xx + x) * 3 + y * 131) > .13) R(xx + x, FL + 4 + y, 1, 1, H(x + y * 9) > .7 ? "#b9b4a8" : "#d6d1c4"); } }); for (x = 165; x < 790; x++) if (H(x * 5) > .12) R(x, FL + 4, 1, 2, "#c9c4b7");
  /* oil spots and a drain */
  R(470, 296, 40, 5, INK); for (x = 471; x < 509; x += 3) R(x, 297, 2, 3, "#5b6371");
  /* the holes: the view shows through */
  g.clearRect(17, 19, 74, 44); g.clearRect(863, 33, 97, 172); R(53, 19, 2, 44, "#59616e"); R(17, 40, 74, 2, "#59616e");
  return cv;
}
/* ---------- the street in front of it, 300 x 190, drawn for each time of day and weather ---------- */
var street = null, streetKey = "";
function view(){
  var k = RM.sky(); if (streetKey === k) return street; streetKey = k; street = street || mk(300, 190); var g = street.getContext("2d"), H = pxHash, night = k === "night" || k === "storm", x, y, i, n, a, c, R = function(x, y, w, h, c){ g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  var sky = { day:["#3d8ede", "#7cbcec", "#cfe9f4"], desert:["#4c9ad8", "#a6cfdf", "#f3e2ba"], sunset:["#4b3f86", "#d9647a", "#ffc070"], night:["#070b1f", "#121a3c", "#2b2f5c"], rain:["#5b6877", "#7f8c99", "#a5afb8"], storm:["#1b2230", "#333c4d", "#565f70"], snow:["#93a5b9", "#bccad8", "#e6edf3"], fog:["#a3adb2", "#b9c1c4", "#cfd4d5"] }[k];
  for (y = 0; y < 120; y++) for (x = 0; x < 300; x++){ a = y / 119 * 2; n = Math.floor(Math.min(1.999, a)); c = Math.floor((a - n) * 5 + [0, .5, .75, .25][(x & 1) + (y & 1) * 2]) / 5; R(x, y, 1, 1, pxMix(sky[n], sky[n + 1], Math.min(1, c))); }
  if (k === "night") { for (i = 0; i < 50; i++) R(H(i) * 300, H(i * 3) * 90, 1, 1, "#cdd8f4"); pxDisc(g, 250, 26, 9, "#f0ecd2"); pxDisc(g, 254, 24, 8, sky[0]); } if (k === "sunset") pxDisc(g, 252, 92, 13, "#fff0b8"); if (k === "day" || k === "desert") pxDisc(g, 276, 20, 8, "#fff6cc");
  if (!night || k === "storm") for (i = 0; i < 9; i++){ a = H(i * 5 + 1) * 300; n = 12 + H(i * 3) * 50; c = k === "sunset" ? "#f6a08e" : k === "storm" ? "#475063" : k === "rain" ? "#8d98a4" : "#f4f8fb"; for (x = 0; x < 6; x++) pxDisc(g, Math.round(a + x * 6), Math.round(n - H(i + x) * 4), 3 + Math.floor(H(i * x) * 4), c); R(a - 3, n + 3, 38, 2, pxShade(c, -.12)); }
  /* hills, trees behind, houses with lit windows, hedge, sidewalk, road */
  for (x = 0; x < 300; x++){ a = 78 - Math.abs((x * .9 + 20) % 120 - 60) * .45 - H(Math.floor(x / 4)) * 4; R(x, 110 - a * .55, 1, 80, "#6f8fae"); a = Math.sin(x * .05) * 5 + H(Math.floor(x / 3) + 90) * 5; R(x, 96 - a, 1, 60, "#4d7d58"); R(x, 96 - a, 1, 2, "#6b9a66"); }
  for (i = 0; i < 4; i++){ var X = i * 78 - 10, W = 56, col = ["#d9c9a3", "#a9c0cc", "#c98f74", "#d8d6cc"][i], T = 100; R(X - 1, T - 1, W + 2, 48, "#1a1c22"); R(X, T, W, 46, col); for (y = T + 3; y < T + 46; y += 4) R(X, y, W, 1, pxShade(col, -.12)); R(X, T, W, 3, pxShade(col, -.3)); for (y = 0; y < 19; y++) R(X - 4 + y * 1.4, T - y, W + 8 - y * 2.8, 1, y % 4 ? ["#8a4334", "#47505e", "#5b4638", "#7a3b34"][i] : pxShade(["#8a4334", "#47505e", "#5b4638", "#7a3b34"][i], -.25)); R(X + 40, T - 20, 6, 12, "#8f5a48"); [7, 38].forEach(function(q){ R(X + q - 1, T + 12, 13, 14, "#f1ede2"); R(X + q, T + 13, 11, 12, "#4b6578"); R(X + q + 1, T + 14, 4, 5, "#86a5b8"); R(X + q + 5, T + 13, 1, 12, "#f1ede2"); }); R(X + 23, T + 20, 11, 26, "#7a4a2c"); R(X + 24, T + 21, 9, 10, pxShade("#7a4a2c", .2)); R(X + 31, T + 34, 1, 2, "#e8c860"); }
  for (i = 0; i < 5; i++){ X = i * 78 - 18; R(X - 1, 118, 4, 30, "#5a3c28"); R(X - 1, 118, 1, 30, "#7d583c"); for (n = 0; n < 26; n++) pxDisc(g, Math.round(X + (H(n + i * 40) - .5) * 26), Math.round(108 - H(n * 3 + i) * 34), 3 + Math.floor(H(n * 7) * 4), ["#2f6a3a", "#3b7f45", "#53994f", "#6bb05a"][Math.min(3, Math.floor(n / 7))]); }
  for (x = 0; x < 300; x += 3){ a = H(x) * 3; R(x, 139 - a, 3, 10 + a, H(x + 9) > .5 ? "#3b7f45" : "#2f6a3a"); R(x, 139 - a, 2, 1, "#6bb05a"); } R(0, 148, 300, 7, "#b9b4a9"); for (x = 0; x < 300; x += 14) R(x, 148, 1, 7, "#8f8a80"); R(0, 148, 300, 1, "#d6d1c6"); R(0, 155, 300, 2, "#77736c"); R(0, 157, 300, 33, "#4b4e55"); for (i = 0; i < 260; i++) R(H(i) * 300, 158 + H(i * 5) * 32, 2, 1, H(i * 7) > .5 ? "#575a62" : "#414349"); for (x = 4; x < 300; x += 26) R(x, 171, 14, 2, "#e8e3d0");
  R(118, 88, 2, 62, "#2f343c"); R(118, 88, 16, 2, "#2f343c"); R(130, 90, 6, 2, "#ffe7a8");
  if (k === "snow"){ g.globalAlpha = .8; R(0, 148, 300, 7, "#f2f6fa"); R(0, 157, 300, 33, "#cfd8e2"); for (i = 0; i < 4; i++) for (y = 0; y < 14; y++) R(i * 78 - 14 + y * 1.4 + 7, 93 - y, 50 - y * 2.2, 1, "#f2f6fa"); for (x = 0; x < 300; x += 3) R(x, 137 - H(x) * 3, 3, 4, "#eef3f8"); g.globalAlpha = 1; }
  var tone = { sunset:"#f0a58c", night:"#36437c", rain:"#a3afbd", storm:"#5c6880", fog:"#c8cfd2", desert:"#ffe9c4" }[k]; if (tone){ g.globalCompositeOperation = "multiply"; R(0, 76, 300, 114, tone); g.globalCompositeOperation = "source-over"; } if (k === "fog"){ g.fillStyle = "rgba(200,208,210,.62)"; g.fillRect(0, 0, 300, 150); }
  if (night || k === "sunset" || k === "rain"){ for (i = 0; i < 4; i++) [7, 38].forEach(function(q, n){ if (H(i * 5 + n) < .25) return; R(i * 78 - 10 + q, 113, 11, 12, "#ffcf70"); R(i * 78 - 5 + q, 113, 1, 12, "#8a5f30"); }); g.globalCompositeOperation = "lighter"; g.globalAlpha = night ? .8 : .42; g.drawImage(spotOf("255,205,120"), 101, 61, 64, 64); g.globalCompositeOperation = "source-over"; R(130, 90, 6, 2, "#fff6d8"); }
  return street;
}

var sunCv = null, streak = null;
function room(){
  var im = img(), tro = won().join(""), k = RM.sky() + tro, L = RM.light(), c, g, A = "rgba(255,206,140,", B = "rgba(214,232,255,"; if (!im) return null; if (key === k) return lit; key = k; cups(won()); lit = lit || mk(IW, IH); c = lit.getContext("2d"); c.globalCompositeOperation = "copy"; c.imageSmoothingEnabled = false; c.drawImage(im, 0, 0, IW, IH); c.globalCompositeOperation = "source-over"; c.drawImage(cupCv, 0, 0, IW, IH);
  var lm = mk(480, 160), m = lm.getContext("2d"); m.scale(.25, .25); m.fillStyle = L.room; m.fillRect(0, 0, IW, IH); m.globalCompositeOperation = "lighter";
  LAMPS.forEach(function(x){ g = m.createRadialGradient(x, 70, 10, x, 200, 520); g.addColorStop(0, A + (.25 + L.lamp * .75) + ")"); g.addColorStop(.5, A + L.lamp * .5 + ")"); g.addColorStop(1, A + "0)"); m.fillStyle = g; m.fillRect(0, 0, IW, IH); });
  TUBES.forEach(function(x){ m.save(); m.translate(x, TUBEY); m.scale(1.5, 1); g = m.createRadialGradient(0, 0, 6, 0, 0, 330); g.addColorStop(0, B + (.14 + L.lamp * .42) + ")"); g.addColorStop(.35, B + (.05 + L.lamp * .20) + ")"); g.addColorStop(1, B + "0)"); m.fillStyle = g; m.fillRect(-IW, -IH, IW * 2, IH * 2); m.restore(); });
  c.imageSmoothingEnabled = true; c.globalCompositeOperation = "multiply"; c.drawImage(lm, 0, 0, IW, IH); c.globalCompositeOperation = "destination-in"; c.imageSmoothingEnabled = false; c.drawImage(im, 0, 0, IW, IH); c.globalCompositeOperation = "source-over";
  /* what the tubes do to the polished floor: long soft stripes that break up at the joints */
  if (!streak){ streak = mk(96, 58); m = streak.getContext("2d"); for (var y = 0; y < 58; y++){ var w = 30 + y * .30 + pxHash(y * 7) * 5, a = Math.min(1, y / 14) * (.55 + .45 * pxHash(y * 3)) * (y === 16 || y === 31 ? .2 : 1); g = m.createLinearGradient(48 - w, 0, 48 + w, 0); g.addColorStop(0, B + "0)"); g.addColorStop(.35, B + a + ")"); g.addColorStop(.65, B + a + ")"); g.addColorStop(1, B + "0)"); m.fillStyle = g; m.fillRect(0, y, 96, 1); } }
  /* daylight or street light through the door: a patch on the floor, drawn on top as far as the door is open */
  sunCv = sunCv || mk(420, 57); m = sunCv.getContext("2d"); m.clearRect(0, 0, 420, 57); m.save(); m.scale(.5, .25); g = m.createLinearGradient(820, 48, 170, 188); g.addColorStop(0, "rgba(" + L.sun[0] + "," + L.sun[1] * 1.5 + ")"); g.addColorStop(1, "rgba(" + L.sun[0] + ",0)"); m.fillStyle = g; m.beginPath(); m.moveTo(646, 0); m.lineTo(840, 0); m.lineTo(840, 228); m.lineTo(0, 228); m.fill(); m.restore();
  return lit;
}
/* the room at the size it has on the screen, so a frame only has to copy it */
var plate = null, plateKey = "";
function scaled(r, z){ var k = key + "|" + Math.round(z * 4000); if (plateKey === k) return plate; plateKey = k; plate = plate || mk(1, 1); plate.width = Math.round(IW * z); plate.height = Math.round(IH * z); var c = plate.getContext("2d"); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(r, 0, 0, plate.width, plate.height); return plate; }
/* soft round light, painted once for each color */
var spots = {};
function spotOf(col){ if (spots[col]) return spots[col]; var q = spots[col] = mk(64, 64), c = q.getContext("2d"), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(" + col + ",1)"); g.addColorStop(.5, "rgba(" + col + ",.36)"); g.addColorStop(1, "rgba(" + col + ",0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return q; }

/* ---------- walking in ---------- */
var t0 = -99, seen = -99, now = 0, rang = 0;
function arrive(){ var t = performance.now() / 1000; if (still || t - seen < 8) return false; t0 = t; rang = 0; return true; }
/* how far each thing is, a seconds after you came in. A tube coughs a few times before it stays on; now and then the last one does it again */
var COUGH = [0, .7, 0, 0, .9, .15, .6, 1];
function tubeOn(i, a, t){ var from = [.62, .14, .30, .46][i]; if (a < from) return 0; if (a < from + .42) return COUGH[Math.min(7, Math.floor((a - from) / .055))]; if (i === 3 || i === 0){ var q = (t + i * 13) % 23; if (q < .5) return COUGH[Math.floor(q / .063)] * .6 + .4; } return .97 + .03 * Math.sin(t * 61 + i); }
function doorOpen(a){ var u = clamp((a - .55) / 1.75, 0, 1); return u * u * (3 - 2 * u); }
function letterOn(i, n, a, t){ var from = .62 + pxHash(i * 7 + 3) * .62; if (a < from) return a > from - .22 && pxHash(Math.floor(a * 30) + i * 9) > .72 ? .5 : 0; if (a < from + .16) return pxHash(Math.floor(a * 34) + i * 5) > .45 ? 1 : .2; var q = t % 13, bad = Math.floor(pxHash(Math.floor(t / 13)) * n); return i === bad && q < .9 ? (pxHash(Math.floor(t * 24)) > .5 ? 1 : .15) : 1; }
/* the name on the board, once for every name: lit, and the cold glass of the same tubes. cuts are the edges between the letters */
var dead = null, cuts = [], parts = [];
function neon(text){
  if (signKey === text) return sign; signKey = text; sign = mk(BOARD[2] * 2, BOARD[3] * 2); dead = mk(BOARD[2] * 2, BOARD[3] * 2); var c = sign.getContext("2d"), f = getComputedStyle(document.body).getPropertyValue("--head") || "sans-serif", z = 150, w; c.textAlign = "center"; c.textBaseline = "middle"; do { z -= 4; c.font = "italic 800 " + z + "px " + f; w = c.measureText(text).width; } while (w > 860 && z > 30);
  cuts = [0]; for (var i = 1; i < text.length; i++) cuts.push(484 - w / 2 + c.measureText(text.slice(0, i)).width); cuts.push(sign.width);
  c.lineJoin = c.lineCap = "round"; var draw = function(col, lw, blur){ c.strokeStyle = col; c.shadowColor = "#ff4a2c"; c.shadowBlur = blur; c.lineWidth = lw; c.strokeText(text, 484, 122); }, bar = function(col, lw, blur){ c.strokeStyle = col; c.shadowColor = "#28c8ff"; c.shadowBlur = blur; c.lineWidth = lw; c.beginPath(); c.moveTo(484 - w / 2, 214); c.lineTo(484 + w / 2, 214); c.stroke(); };
  draw("rgba(255,70,40,.55)", 12, 46); draw("#ff5a38", 7, 22); draw("#ffe2d2", 2.4, 0); bar("rgba(40,190,255,.6)", 12, 40); bar("#4fd4ff", 7, 16); bar("#e6faff", 2.4, 0); var font = c.font;
  /* every letter on its own as well, with its own round glow, for while they catch one by one; the last piece is the blue line */
  parts = []; for (i = 0; i <= text.length; i++){ var from = i < text.length ? Math.floor(cuts[i] - (i ? 0 : w / 2 - 484)) - 60 : 0, q = mk(i < text.length ? Math.ceil(cuts[i + 1] - cuts[i]) + 190 : sign.width, sign.height); if (i === 0) from = Math.floor(484 - w / 2) - 60, q.width = Math.ceil(cuts[1] - 484 + w / 2) + 190; c = q.getContext("2d"); c.font = font; c.textAlign = "left"; c.textBaseline = "middle"; c.lineJoin = c.lineCap = "round"; if (i < text.length){ var ch = text[i], put = function(col, lw, blur){ c.strokeStyle = col; c.shadowColor = "#ff4a2c"; c.shadowBlur = blur; c.lineWidth = lw; c.strokeText(ch, 60 + (i ? cuts[i] % 1 : (484 - w / 2) % 1), 122); }; put("rgba(255,70,40,.55)", 12, 46); put("#ff5a38", 7, 22); put("#ffe2d2", 2.4, 0); } else { bar("rgba(40,190,255,.6)", 12, 40); bar("#4fd4ff", 7, 16); bar("#e6faff", 2.4, 0); } parts.push({ cv:q, x:from }); }
  c = dead.getContext("2d"); c.font = font; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = c.lineCap = "round"; draw("#3a2322", 8, 0); draw("#6d4640", 5, 0); draw("#a37a70", 1.4, 0); bar("#22333a", 8, 0); bar("#47626d", 5, 0); return sign;
}
function name(){ return (S.playerName ? S.playerName + "'S" : "MY") + " GARAGE"; }
function glow(c, x, y, r, col, a){ if (a <= .004) return; var was = c.globalAlpha; c.globalAlpha = was * Math.min(1, a); c.drawImage(spotOf(col), x - r, y - r, r * 2, r * 2); c.globalAlpha = was; }
/* the shutter, 98 x 190: steel slats, the bottom bar with its stripes, a handle. It is lit like the wall beside it */
var shut = null, shutKey = "";
function shutter(){
  var k = RM.sky(), L = RM.light(), c, y, x; if (shutKey === k) return shut; shutKey = k; shut = shut || mk(98, 190); c = shut.getContext("2d"); c.globalCompositeOperation = "source-over";
  for (y = 0; y < 180; y++){ var u = (y % 9) / 9; c.fillStyle = pxShade("#8590a0", u < .12 ? .34 : u < .5 ? .10 - u * .3 : u < .86 ? -.10 - u * .16 : -.52); c.fillRect(0, y, 98, 1); } for (y = 4; y < 180; y += 9) for (x = 5; x < 98; x += 22){ c.fillStyle = "rgba(20,24,30,.35)"; c.fillRect(x, y, 1, 1); } for (x = 0; x < 98; x++) if (pxHash(x * 3) > .8){ c.fillStyle = "rgba(90,58,36,.16)"; c.fillRect(x, 20 + pxHash(x) * 100, 1, 20 + pxHash(x * 7) * 40); }
  c.fillStyle = "#2a2e35"; c.fillRect(0, 180, 98, 10); c.fillStyle = "#e2b22e"; c.fillRect(0, 181, 98, 6); c.fillStyle = "#1b1c20"; for (x = -6; x < 98; x += 12) for (y = 0; y < 6; y++) c.fillRect(x + y, 181 + y, 6, 1); c.fillStyle = "#c9d1dc"; c.fillRect(38, 170, 22, 3); c.fillStyle = "#3d434d"; c.fillRect(38, 173, 22, 1);
  c.globalCompositeOperation = "multiply"; c.fillStyle = L.room; c.fillRect(0, 0, 98, 190); c.globalCompositeOperation = "lighter"; var g = c.createLinearGradient(0, 0, 98, 60); g.addColorStop(0, "rgba(255,214,160," + (.05 + L.lamp * .16) + ")"); g.addColorStop(1, "rgba(255,214,160,0)"); c.fillStyle = g; c.fillRect(0, 0, 98, 190); c.globalCompositeOperation = "source-over"; return shut;
}
function back(c, w, h, o, t){
  var r = room(), v = view(), s = o.s, X = function(q){ return o.x + q * s; }, Y = function(q){ return o.y + q * s; }, i; c.fillStyle = "#14110f"; c.fillRect(0, 0, w, h); if (!r || !v) return false;
  now = performance.now() / 1000; seen = now; var a = o.sign && !still ? t - t0 : 99, open = doorOpen(a), z = c.getTransform().a || 1, L = RM.light();
  if (o.sign && a < 4 && S.sound && window.sfx){ if (rang < 1 && a > .14){ rang = 1; sfx("relay_click", { gain:.5 }); } if (rang < 2 && a > .52){ rang = 2; sfx("winch", { gain:.34, rate:1.08 }); } if (rang < 3 && a > .64){ rang = 3; try{ uiSnd("neon"); }catch(e){} } if (rang < 4 && a > 2.28){ rang = 4; sfx("door", { gain:.26, rate:.8 }); } }
  HOLES.forEach(function(q, i){ var x = X(q[0]), y = Y(q[1]), W = q[2] * s, H = q[3] * s; if (x > w || x + W < 0) return; c.save(); c.beginPath(); c.rect(x, y, W, H); c.clip(); c.imageSmoothingEnabled = false;
    if (!i || open > 0){ c.drawImage(v, q[4], q[5], q[6], q[7], x, y, W, H); if (i) passing(c, x, y, W, H, s, t); RM.weather(c, x, y, W, H, RM.sky(), t, i * 3); }
    if (i && open < 1){ var hh = H * (1 - open) + 3 * s + (open > 0 ? Math.sin(t * 47) * .5 * s : 0), full = W * 190 / 98; c.imageSmoothingEnabled = false; c.fillStyle = "rgba(6,8,12,.5)"; c.fillRect(x, y + hh, W, 7 * s); c.drawImage(shutter(), x, y + hh - full, W, full); } c.restore(); });
  var top = Y(0), end = Y(IH), pl = scaled(r, s * z); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(pl, Math.round(X(0) * z), Math.round(top * z)); c.restore(); c.imageSmoothingEnabled = true;
  if (open > 0){ c.globalAlpha = open; c.drawImage(sunCv, X(1080), Y(412), 840 * s, 228 * s); c.globalAlpha = 1; }
  if (top > 0) roof(c, w, top, s, o.x);
  if (end < h){ if (h - end > 60) c.drawImage(apron(), X(0), end - 1, IW * s, 400 * s); else c.drawImage(r, 0, 600, IW, 40, X(0), end - 1, IW * s, h - end + 2); }
  /* tubes, lamps, the small lights of the room */
  var on = TUBES.map(function(q, i){ return tubeOn(i, a, t); }), night = L.lamp; c.save();
  on.forEach(function(q, i){ if (q > .9 || X(TUBES[i]) < -300 * s || X(TUBES[i]) > w + 300 * s) return; c.globalAlpha = (1 - q) * (.14 + night * .30); c.drawImage(spotOf("6,7,12"), X(TUBES[i] - 430), Y(TUBEY - 330), 860 * s, 760 * s); }); c.globalCompositeOperation = "lighter"; c.globalAlpha = 1;
  on.forEach(function(q, i){ var x = X(TUBES[i]); if (q < .05 || x < -260 * s || x > w + 260 * s) return; c.globalAlpha = q; c.fillStyle = "#e9f4ff"; c.fillRect(x - 93 * s, Y(TUBEY - 1), 186 * s, 3.4 * s); c.fillStyle = "rgba(190,220,255,.5)"; c.fillRect(x - 95 * s, Y(TUBEY - 3), 190 * s, 7 * s); c.globalAlpha = q * (.16 + night * .20); c.drawImage(spotOf("196,222,255"), x - 190 * s, Y(TUBEY - 34), 380 * s, 86 * s); c.globalAlpha = q * (.10 + night * .11); c.drawImage(streak, x - 150 * s, Y(414), 300 * s, 226 * s); }); c.globalAlpha = 1;
  LAMPS.forEach(function(x, i){ glow(c, X(x), Y(62), 120 * s, "255,200,120", (.22 + L.lamp * .45) * (i === 2 && Math.sin(t * 1.7) > .992 ? .3 : 1)); });
  glow(c, X(1152), Y(274), 60 * s, "255,170,70", .35 + .15 * Math.sin(t * 9) * Math.sin(t * 5.3)); glow(c, X(1634), Y(258), 70 * s, "90,170,255", .20 + .10 * Math.sin(t * 6)); c.fillStyle = "rgba(180,225,255," + (.10 + .08 * Math.sin(t * 11)) + ")"; c.fillRect(X(1606), Y(234 + (t * 26) % 44), 56 * s, 4 * s);
  c.restore();
  { var text = name(), pic = neon(text), n = cuts.length - 1, sw = Math.min(BOARD[2] * s, o.fit || 1e9), sh = sw * BOARD[3] / BOARD[2], sx = X(BOARD[0]), sy = Y(BOARD[1] + BOARD[3] / 2) - sh / 2, sum = 0, lv, q = sw / pic.width; c.drawImage(dead, sx, sy, sw, sh);
    var lit = []; for (i = 0; i < n; i++){ lv = letterOn(i, n, a, t); lit.push(lv); sum += lv / n; } if (sum > .999) c.drawImage(pic, sx, sy, sw, sh); else { lit.push(a < .8 ? 0 : a < .95 ? .3 : 1); lit.forEach(function(lv, i){ if (lv <= 0) return; var e = parts[i]; c.globalAlpha = lv; c.drawImage(e.cv, sx + e.x * q, sy, e.cv.width * q, sh); }); c.globalAlpha = 1; }
    c.save(); c.globalCompositeOperation = "lighter"; glow(c, X(955), Y(170), 330 * s, "255,80,50", .13 * sum * 1.5); c.translate(0, Y(470)); c.scale(1, .35); glow(c, X(955), 0, 330 * s, "255,80,50", .30 * sum); c.restore();
    /* a cup of gold catches the light */
    if (o.sign) won().forEach(function(m, i){ if (m < 3) return; var u = (t * .55 + i * .37) % 3; if (u > .5) return; var b = Math.sin(u * 2 * Math.PI) * 9 * s, x = X(CUPX[i] * 2 - 5), y = Y(118); c.fillStyle = "rgba(255,252,226,.95)"; c.fillRect(x - b, y - .6, b * 2, 1.2); c.fillRect(x - .6, y - b, 1.2, b * 2); });
    /* the clock on the wall has your time */
    var d = new Date(), hx = X(CLOCK[0]), hy = Y(CLOCK[1]), hand = function(u, l, lw, col){ c.strokeStyle = col; c.lineWidth = Math.max(.7, lw * s); c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + Math.sin(u * 6.2832) * l * s, hy - Math.cos(u * 6.2832) * l * s); c.stroke(); }; hand((d.getHours() % 12 + d.getMinutes() / 60) / 12, 8.5, 2.4, "#1b1c20"); hand(d.getMinutes() / 60, 13, 1.8, "#1b1c20"); hand(d.getSeconds() / 60, 14, 1, "#d23a2c");
  }
  return true;
}
/* a car goes by on the street now and then, big enough for how close the road is */
function passing(c, x, y, W, H, s, t){
  var turn = Math.floor(t / 7), u = t % 7 / 2.3; if (still || u > 1 || turn % 4 === 3) return; var back = turn % 2, id = turn * 7 % BODIES.length, L = 250 * s, lights = /night|storm|rain|sunset/.test(RM.sky()), q = RM.car(Math.round(L * 1.5), { i:id, paint:["#c22d25", "#dfe6ee", "#2f6db3", "#e8b62c", "#3a414b"][id % 5], lit:lights, rot:Math.floor(t * 12) % 2 * 3 }), z = L / q.cv.width, px = back ? x + W - u * (W + L) : x - L + u * (W + L), gy = y + H * (back ? .925 : .985); c.imageSmoothingEnabled = true; c.save(); if (back){ c.translate(px * 2 + L, 0); c.scale(-1, 1); }
  c.globalAlpha = .4; c.drawImage(spotOf("6,7,12"), px, gy - 7 * s, L, 14 * s); c.globalAlpha = 1; c.drawImage(q.cv, px, gy - q.h * z, L, q.cv.height * z); if (lights){ c.globalCompositeOperation = "lighter"; c.globalAlpha = .55; c.drawImage(spotOf("255,240,205"), px + L * .7, gy - L * .32, L * .8, L * .4); } c.restore(); c.imageSmoothingEnabled = false;
}
/* upright there is also more floor in front: the same concrete, coming closer, with wider joints and long stripes of light */
var ap = null, apKey = "";
function apron(){
  var k = RM.sky(), L = RM.light(), g, x, y, i, a, H = pxHash; if (apKey === k) return ap; apKey = k; ap = ap || mk(960, 200); g = ap.getContext("2d"); g.globalCompositeOperation = "source-over"; for (y = 0; y < 200; y++){ g.fillStyle = pxMix("#3a3636", "#1f1d20", y / 199); g.fillRect(0, y, 960, 1); }
  for (i = 0; i < 3400; i++){ a = H(i * 3 + 1); y = a * 200; g.fillStyle = H(i) > .5 ? "rgba(255,236,214,.05)" : "rgba(0,0,0,.16)"; g.fillRect(Math.round(H(i * 7 + 2) * 960), Math.round(y), 4 + H(i * 5) * (8 + a * 16), 1 + (a > .6 ? 1 : 0)); }
  [16, 74, 158].forEach(function(q){ g.fillStyle = "#121113"; g.fillRect(0, q, 960, 2); g.fillStyle = "#4b4645"; g.fillRect(0, q + 2, 960, 1); }); [120, 316, 480, 668, 860].forEach(function(q){ for (y = 0; y < 200; y++){ x = q + (q - 479) * y / 330; g.fillStyle = "#151416"; g.fillRect(Math.round(x), y, 2, 1); g.fillStyle = "#454040"; g.fillRect(Math.round(x) + 2, y, 1, 1); } });
  for (i = 0; i < 5; i++){ x = [410, 560, 250, 700, 505][i]; y = [40, 112, 60, 86, 176][i]; for (var n = 0; n < 46; n++){ g.fillStyle = "rgba(8,7,10,.16)"; g.fillRect(Math.round(x + (H(i * 40 + n) - .5) * 60), Math.round(y + (H(i * 9 + n * 3) - .5) * 14), 8 + H(n + i) * 22, 1); } }
  g.globalCompositeOperation = "multiply"; g.fillStyle = L.room; g.fillRect(0, 0, 960, 200); g.globalCompositeOperation = "lighter"; g.imageSmoothingEnabled = true; TUBES.forEach(function(q){ g.globalAlpha = .10 + L.lamp * .10; g.drawImage(streak, 0, 40, 96, 18, q / 2 - 84, -4, 168, 150); }); LAMPS.forEach(function(q){ g.globalAlpha = .05 + L.lamp * .10; g.drawImage(spotOf("255,200,120"), q / 2 - 90, -70, 180, 200); }); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  return ap;
}
/* upright there is room above the garage: the open roof, beams running to the back, and long cords of the lamps */
function roof(c, w, top, s, ox){
  var i, g, b = 46 * s; for (i = 0; i * b < top; i++){ c.fillStyle = i & 1 ? "#1c1917" : "#231e1b"; c.fillRect(0, top - (i + 1) * b, w, b - 1); c.fillStyle = "rgba(255,226,190,.05)"; c.fillRect(0, top - (i + 1) * b, w, 1); }
  for (i = -1; i < 8; i++){ var x = ox + (i * 272 + 20) * s, bw = 26 * s; if (x > w || x + bw < 0) continue; c.fillStyle = "#3a424d"; c.fillRect(x, 0, bw, top); c.fillStyle = "#59636f"; c.fillRect(x, 0, 2 * s + 1, top); c.fillStyle = "#23282f"; c.fillRect(x + bw - 5 * s, 0, 5 * s, top); for (var y = top - 24 * s; y > 0; y -= 60 * s){ c.fillStyle = "#8b96a4"; c.fillRect(x + 9 * s, y, 5 * s, 5 * s); } }
  LAMPS.concat(TUBES.map(function(q){ return q - 72; }), TUBES.map(function(q){ return q + 70; })).forEach(function(q, i){ c.fillStyle = "#0b0b0e"; c.fillRect(ox + q * s, 0, i < 3 ? 2.6 * s : 1.2 * s, top + 1); });
  g = c.createLinearGradient(0, 0, 0, top); g.addColorStop(0, "rgba(6,6,8,.86)"); g.addColorStop(1, "rgba(6,6,8,.18)"); c.fillStyle = g; c.fillRect(0, 0, w, top + 1);
}
/* on top of the cars: the shaft of light from the door with dust in it, dust under the lamps, and the dark before the tubes catch */
var shaft = null, shaftKey = "";
function front(c, w, h, o, t){
  var s = o.s, X = function(q){ return o.x + q * s; }, Y = function(q){ return o.y + q * s; }, L = RM.light(), a = o.sign && !still ? t - t0 : 99, open = doorOpen(a), i, k = L.sun.join(), sun = Math.min(1, L.sun[1] * 2.6);
  if (shaftKey !== k){ shaftKey = k; shaft = shaft || mk(210, 146); var m = shaft.getContext("2d"), q; m.clearRect(0, 0, 210, 146); for (i = 0; i < 5; i++){ q = m.createLinearGradient(210, 20, 40, 130); q.addColorStop(0, "rgba(" + L.sun[0] + "," + L.sun[1] * .20 + ")"); q.addColorStop(.6, "rgba(" + L.sun[0] + "," + L.sun[1] * .09 + ")"); q.addColorStop(1, "rgba(" + L.sun[0] + ",0)"); m.fillStyle = q; m.beginPath(); m.moveTo(210, 2 + i * 7); m.lineTo(206, 0 + i * 7); m.lineTo(18 + i * 13, 146); m.lineTo(196 - i * 9, 146); m.lineTo(210, 96 - i * 4); m.fill(); } }
  c.save(); c.globalCompositeOperation = "lighter"; if (open > 0 && X(1080) < w){ c.globalAlpha = open; c.drawImage(shaft, X(1080), Y(64), 840 * s, 584 * s); c.globalAlpha = 1; }
  if (!still){ for (i = 0; i < 26; i++){ var e = pxHash(i * 7 + 2), b = (pxHash(i * 13) + t * (.010 + e * .016)) % 1, u = pxHash(i * 3 + 1), x = 1840 - b * 620 - u * 150 + Math.sin(t * .5 + i) * 16, y = 110 + b * 330 + e * 130 + Math.sin(t * .8 + i * 2) * 10; c.globalAlpha = Math.sin(b * Math.PI) * (.25 + e * .55) * sun * open; c.fillStyle = "rgb(" + L.sun[0] + ")"; u = (1 + e * 1.6) * Math.max(.8, s * 1.4); c.fillRect(X(x), Y(y), u, u); }
    for (i = 0; i < 20; i++){ e = pxHash(i * 7); b = (pxHash(i * 13) + t * (.012 + e * .02)) % 1; c.globalAlpha = .4 * Math.sin(b * Math.PI) * (.4 + L.lamp); c.fillStyle = "#ffe2b4"; c.fillRect(X(LAMPS[i % 3] + (e - .5) * 260 + Math.sin(t * .4 + i) * 14), Y(90 + b * 330), 1.3, 1.3); } }
  c.restore(); if (Y(IH) < h && h - Y(IH) < 61){ var g = c.createLinearGradient(0, Y(586), 0, Y(IH)); g.addColorStop(0, "rgba(12,12,16,0)"); g.addColorStop(1, "rgba(12,12,16,.80)"); c.fillStyle = g; c.fillRect(0, Y(586), w, h); }
  if (a < 1.2){ var dim = 1 - TUBES.reduce(function(m, q, i){ return m + tubeOn(i, a, t) / 4; }, 0); if (dim > .04){ c.fillStyle = "rgba(5,6,11," + .74 * dim + ")"; c.fillRect(0, 0, w, h); } }
}
return { back:back, front:front, arrive:arrive, since:function(t){ return still ? 99 : t - t0; }, spot:spotOf, still:still, board:BOARD };
})();

window.MY_GARAGE = (function(){
"use strict";
var $ = function(id){ return document.getElementById(id); }, U = window.__ui, RM = SHOP_ROOM, isOpen = function(){ return $("uiMyGarage").classList.contains("open"); };
var raf = 0, last = 0, at = 0, vel = 0, side = 1, fine = 1, slow = 0, eased = 0, pics = {}, jobs = [], lastJob = 0, woke = { i:-1, t:0 }, drag = null, queued = 0, cam = null, hits = [], man = { x:0, to:0 }, order = [], looks = {}, still = HOME_ROOM.still;
/* at is how far the cars are from their bays, in bays: a finger moves it, a spring brings it back to 0 */
/* the cars you own, in the order of the catalogue */
function cars(){ return BODIES.map(function(_, i){ return i; }).filter(function(i){ return bodyOwned(i) || i === S.bodyIdx; }); }
function faults(){ try{ return WORKSHOP.faults().length; }catch(e){ return 0; } }
/* which car stands how many bays from the middle. While they move, the car that comes in from outside is there too */
function bays(){ var n = order.length, i = order.indexOf(S.bodyIdx), o = [[S.bodyIdx, 0]]; if (n === 2) o.push([order[1 - i], side]); else if (n > 2){ o.push([order[(i + 1) % n], 1], [order[(i - 1 + n) % n], -1]); if (at){ var d = at > 0 ? -2 : 2; o.push([order[(i + d + n * 2) % n], d]); } } return o; }
function step(d){
  if (order.length < 2) return; if (!drag && Math.abs(at) > .6){ queued = d; return; } if (order.length === 2) d = side; var i = order.indexOf(S.bodyIdx), n = order.length, was = S.bodyIdx; equipBody(order[(i + d + n) % n], true); if (S.bodyIdx === was) return;
  at = clamp(at + d, -1.4, 1.4); if (n === 2) side = -d; looks = {}; try{ uiSnd("flip", { dir:d }); }catch(e){} if (window.__saveGame) __saveGame(); render();
}
function put(e, t){ if (e.textContent !== t) e.textContent = t; }
function render(){
  if (!isOpen()) return; looks = {}; order = cars(); var b = BODIES[S.bodyIdx], n = faults(), eng = ENGINES[S.engIdx], st = MENUS.strip("cars"); st.id = "mgStrip"; $("mgStrip").replaceWith(st); $("mgCash").textContent = fmtMoney(S.money);
  put($("mgCount").firstChild, order.length > 1 ? "Your garage, " + order.length + " cars" : "Your garage"); $("mgCar").firstChild.innerHTML = brandLogo(b.brand, 22) + "<span></span>"; var nm = $("mgCar").firstChild.lastChild; nm.textContent = b.name; nm.style.cssText = "font:inherit;color:inherit"; put($("mgCar").lastChild, b.year + ", " + Math.round(peakStats(eng).pp) + " hp" + (n ? "" : ", in good shape"));
  $("mgFix").hidden = !n; $("mgFix").style.display = n ? "" : "none"; put($("mgFix"), n === 1 ? "1 thing to fix" : n + " things to fix"); $("mgGo").style.display = document.body.classList.contains("ui-home") ? "" : "none"; ["mgPrev", "mgNext"].forEach(function(k){ $(k).style.display = order.length > 1 ? "" : "none"; });
}
/* where a bay is on the picture: middle, feet, length. Between two bays it slides */
var BAY = [[-2, -420, 500, 430], [-1, 352, 500, 440], [0, 958, 566, 650], [1, 1548, 500, 440], [2, 2330, 500, 430]];
function spot(p){ p = clamp(p, -2, 2); var i = Math.min(3, Math.floor(p + 2)), u = p + 2 - i; return [1, 2, 3].map(function(k){ return BAY[i][k] + (BAY[i + 1][k] - BAY[i][k]) * u; }); }
/* ---------- pictures of the cars. They are drawn while nothing moves, one at a time, so a slide only copies them ---------- */
function look(i){ if (!looks[i]){ var own = i === S.bodyIdx, lk = own ? S.look : LOOKS.lookOf ? LOOKS.lookOf(i) : S.carCustom[i], lamp = null; try{ lamp = LOOKS.opts(lk, i).lampCol; }catch(e){} looks[i] = { lk:lk, own:own, lamp:lamp && /^#/.test(lamp) ? parseInt(lamp.slice(1, 3), 16) + "," + parseInt(lamp.slice(3, 5), 16) + "," + parseInt(lamp.slice(5, 7), 16) : "255,240,205", k:JSON.stringify(lk) + (own ? "|" + Math.round(S.damage || 0) + "|" + Math.round((S.dirtLevel || 0) * 8) : "|0|0") }; } return looks[i]; }
function pic(i, size){ var k = [look(i).k, RM.sky(), size].join(), had = pics[i]; if (!had || had.k !== k) jobs.push({ i:i, k:k, size:size, must:!had }); return had; }
/* the car upside down in the polished floor: it fades with depth and the lines of the floor pull it apart a little */
function mirror(e){ var w = e.cv.width, h = Math.round(e.h * .72), q = document.createElement("canvas"), c, y, n = 2, g; q.width = w; q.height = Math.max(2, h); c = q.getContext("2d"); for (y = 0; y < h; y += n){ var j = (pxHash(y * 3) - .5) * y / h * 7; c.globalAlpha = .8 + pxHash(y * 7) * .2; c.drawImage(e.cv, 0, Math.max(0, e.h - y - n), w, n, j, y, w, n); } c.globalAlpha = 1; c.globalCompositeOperation = "destination-in"; g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(0,0,0,.52)"); g.addColorStop(.35, "rgba(0,0,0,.30)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h); return q; }
function work(t, calm){
  if (!jobs.length) return; var j = jobs.find(function(q){ return q.must; }); if (!j && calm && t - lastJob > .07) j = jobs[0]; jobs = jobs.slice(0, 0); if (!j) return; lastJob = t;
  var l = look(j.i), e = RM.car(j.size, l.own ? {} : { i:j.i, look:l.lk, paint:l.lk && l.lk.paint || BODIES[j.i].paint || "#c22d25" }); pics[j.i] = { k:j.k, q:e, r:mirror(e) };
}
/* the light of the headlamps, painted once: a cone that opens to the right */
var cones = {}; function cone(col){ if (cones[col]) return cones[col]; var q = cones[col] = document.createElement("canvas"), c, x, y, d; q.width = 128; q.height = 48; c = q.getContext("2d"); for (x = 0; x < 128; x++) for (y = 0; y < 48; y++){ d = Math.abs(y - 18 - x * .05) / (3 + x * .15); if (d >= 1) continue; d = Math.pow(1 - x / 128, 1.5) * (1 - d * d) * (1 - d * d); c.fillStyle = "rgba(" + col + "," + d.toFixed(3) + ")"; c.fillRect(x, y, 1, 1); } return q; }
/* does its engine turn over, and is there exhaust to see */
function runs(){ return !(S.engBlown || S.beltBroken || S.fuel !== undefined && S.fuel <= 0); }
var LITE = [0, .9, .1, 0, 1, .4, 1];
function car(c, q, o, s, t, size){
  var a = spot(q.p), L = a[2] * s, x = o.x + a[0] * s, y = o.y + a[1] * s, own = q.i === S.bodyIdx && Math.abs(q.p - at) < .01, w = o.w; if (x + L * .7 < 0 || x - L * .7 > w) return;
  var had = pic(q.i, size); if (!had) return; var awake = own && woke.i === q.i ? t - woke.t : -1, on = awake < .30 ? 0 : awake < .72 && !still ? LITE[Math.floor((awake - .30) / .06)] : 1; if (!own) on = 0;
  var e = had.q, z = L / (e.cv.width - e.m * 2), W = e.cv.width * z, H = e.cv.height * z, l = x - W / 2, top = y - e.h * z, E = ENGINES[S.engIdx], fuel = own && awake > .55 && !E.electric && runs() && !still, r = (e.h - e.at.wy) * z, wx = [e.at.wxR, e.at.wxF], roll = (x - (o.x + spot(Math.round(q.p - at))[0] * s)) / Math.max(4, r), dark = RM.light().lamp;
  /* shadow: wide and soft, then dark where the tires stand */
  c.globalAlpha = .62; c.drawImage(HOME_ROOM.spot("4,5,8"), x - L * .56, y - 19 * s, L * 1.12, 34 * s); c.globalAlpha = 1; c.fillStyle = "rgba(3,4,7,.5)"; wx.forEach(function(q){ c.beginPath(); c.ellipse(l + q * z, y - 1.5 * s, r * .95, 4.5 * s, 0, 0, 7); c.fill(); });
  c.drawImage(had.r, l, y - 3 * s, W, had.r.height * z);
  /* the engine rocks the body a hair on its springs: the wheels stay put */
  var cv = e.cv, cutY = Math.max(2, Math.round(e.at.wy - (e.h - e.at.wy) * .95)), jig = fuel ? (Math.sin(t * 67) * .5 + Math.sin(t * 41) * .35) * Math.max(.35, .55 * s) * (awake < 1 ? 2.2 : 1) : 0;
  if (jig){ c.drawImage(cv, 0, 0, cv.width, cutY, l, top + jig, W, cutY * z - jig + .4); c.drawImage(cv, 0, cutY, cv.width, cv.height - cutY, l, top + cutY * z, W, H - cutY * z); } else c.drawImage(cv, l, top, W, H);
  if (Math.abs(roll) > .02) wx.forEach(function(q){ var R = (e.h - e.at.wy) * .80; c.save(); c.translate(l + q * z, top + e.at.wy * z); c.beginPath(); c.arc(0, 0, R * z, 0, 7); c.clip(); c.rotate(roll); c.drawImage(cv, q - R, e.at.wy - R, R * 2, R * 2, -R * z, -R * z, R * 2 * z, R * 2 * z); c.restore(); });
  if (on > 0){
    var lp = e.at.lamps[0], col = look(q.i).lamp, k = (.20 + dark * .52) * on; c.save(); c.globalCompositeOperation = "lighter";
    if (lp){ var lx = l + lp[0] * z, ly = top + lp[1] * z + jig, gr; c.globalAlpha = k; c.drawImage(cone(col), lx, ly - L * .17, L * .95, L * .48); c.globalAlpha = k * .75; c.drawImage(HOME_ROOM.spot(col), lx + L * .05, y - L * .055, L * .62, L * .13);
      e.at.lamps.forEach(function(p, j){ var far = j ? .62 : 1, X = l + p[0] * z, Y = top + p[1] * z + jig; gr = L * (.055 + dark * .03) * far; c.globalAlpha = Math.min(1, .62 + dark * .4) * on; c.drawImage(HOME_ROOM.spot(col), X - gr, Y - gr, gr * 2, gr * 2); c.globalAlpha = on; c.fillStyle = "#fffdf2"; c.beginPath(); c.ellipse(X, Y, L * .013 * far, L * .010 * far, 0, 0, 7); c.fill(); }); }
    c.globalAlpha = (.18 + dark * .32) * on; var tl = e.at.tail; gr = L * .05; c.drawImage(HOME_ROOM.spot("255,40,26"), l + tl[0] * z - gr, top + tl[1] * z - gr, gr * 2, gr * 2); c.restore();
  }
  /* what comes out of the pipes: thin, warm, thicker when it is cold outside and just after the start */
  if (fuel){ var pipe = e.at.ex[0], cold = /snow|night|rain|storm|fog/.test(RM.sky()) ? 1.5 : 1, px = pipe ? l + pipe[0] * z : l + W * .06, py = pipe ? top + pipe[1] * z : y - r * .5; for (var i = 0; i < 9; i++){ var b = (t * .62 + i / 9) % 1, pr = (3 + b * 17) * s * 1.7; c.globalAlpha = .34 * cold * Math.sin(Math.min(1, b * 3) * 1.5708) * (1 - b) * (awake < 2 ? 1.8 : 1); c.drawImage(HOME_ROOM.spot("206,212,220"), px - b * 62 * s - Math.sin(b * 5 + i) * 5 * s - pr, py - b * b * 46 * s - pr * .8, pr * 2, pr * 1.6); } c.globalAlpha = 1; }
  hits.push({ x0:x - L / 2, x1:x + L / 2, y0:top - L * .06, y1:y + 6 * s, p:q.p, i:q.i });
}
function frame(t, dt){
  var cv = $("mgCanvas"), w = cv.clientWidth, h = cv.clientHeight; if (!w) return; if (dt > 0){ slow = lerp(slow, dt, .05); eased += dt; if (slow > .034 && fine > .7 && eased > 1.5){ eased = 0; fine *= .82; } } var d = Math.min(2, window.devicePixelRatio || 1) * fine, W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; }
  /* a spring, exact for any frame rate, so the cars keep the speed of the finger and settle without a jerk */
  if (!drag && (at || vel)){ if (still){ at = vel = 0; } else { var K = 9.5, f = Math.exp(-K * dt), u = (vel + K * at) * dt; vel = (vel - K * u) * f; at = (at + u) * f; if (Math.abs(at) < .002 && Math.abs(vel) < .03) at = vel = 0; } if (queued && Math.abs(at) < .5){ var nx = queued; queued = 0; step(nx); } }
  var c = cv.getContext("2d"), bar = $("mgBar").offsetHeight, up = h > w, s = Math.max(w / 1920, Math.min((h - bar) / 560, w / 760)), free = up ? w : $("mgTop").offsetLeft, B = HOME_ROOM.board, mid = w / 2 - 958 * s, n = order.length, i = order.indexOf(S.bodyIdx);
  /* the view: each car has its own place in the garage, and the camera walks along with you. The name stays clear of the buttons */
  var lo = w - 1920 * s, low = (up ? h * .68 : h - bar - 8) - 574 * s, clear = up || low + 138 * s > 54, wide = (mid - lo) * .86, want = mid + (up ? .25 : 1) * wide * (n > 1 ? 1 - i / (n - 1) * 2 : 0); if (!clear) want = Math.min(want, Math.max(lo, free - 10 - (B[0] + B[2] + 14) * s)); var came = HOME_ROOM.since(t); if (came < 1.55 && !drag && !at) want = lo;      /* you come in by the street door: first it rolls up, then the view goes over to the car */
  cam = cam === null || still ? want : cam + (want - cam) * (1 - Math.exp(-dt * (came < 3.4 ? 3 : 5)));
  var o = { s:s, x:cam, y:low, sign:true, w:w, fit:clear ? 0 : Math.max(150, free - 8 - want - B[0] * s) }; c.setTransform(d, 0, 0, d, 0, 0); c.globalAlpha = 1; if (!HOME_ROOM.back(c, w, h, o, t)) return; hits = [];
  var calm = !at && !drag, front = spot(0), size = Math.round(front[2] * s * d); if (calm && woke.i !== S.bodyIdx) woke = { i:S.bodyIdx, t:t }; if (Math.abs(at) > .5 && woke.i !== -1) woke.i = -1; if (woke.i === -1 && Math.abs(at) < .12 && !drag) woke = { i:S.bodyIdx, t:t };
  var list = bays().map(function(q){ return { i:q[0], p:q[1] + at }; }).sort(function(a, b){ return Math.abs(b.p) - Math.abs(a.p); });
  /* you, walking to the car that just came forward */
  var m = 2.05 * s, wait = o.x + (front[0] - front[2] * .60) * s; man.to = wait + Math.sin(Math.floor(t / 9) * 2.1) * 26 * s; if (!man.x || Math.abs(man.x - man.to) > w) man.x = man.to; var go = man.to - man.x, wk = Math.abs(go) > 2; man.x += clamp(go, -dt * 60, dt * 60);
  var me = function(){ var was = RM.wear(), y = o.y + 520 * s, f = wk ? Math.sign(go) : 1; RM.wear("driver"); c.save(); c.beginPath(); c.rect(0, y, w, 90 * s); c.clip(); c.globalAlpha = .16; c.translate(0, y * 2); c.scale(1, -1); RM.man(c, man.x, y, m, t, f, wk, false); c.restore(); RM.man(c, man.x, y, m, t, f, wk, false); RM.wear(was); };
  list.forEach(function(q, n){ if (n === list.length - 1) me(); car(c, q, o, s, t, size); });
  if (calm && n > 2){ pic(order[(i + 2) % n], size); pic(order[(i - 2 + n * 2) % n], size); }      /* the cars that come next are ready before they are asked for */
  HOME_ROOM.front(c, w, h, o, t); work(t, calm && t - woke.t > .15);
  /* the name can be tapped, and an empty bay leads to the dealer */
  var z = $("mgSign").style; z.left = o.x + B[0] * s + "px"; z.top = o.y + B[1] * s + "px"; z.width = Math.min(B[2] * s, o.fit || 1e9) + "px"; z.height = Math.max(44, B[3] * s) + "px"; var f = $("mgFree"), e1 = spot(n === 2 ? -side : 1), fx = clamp(o.x + e1[0] * s, 80, w - 80), show = n < 3 && calm && !up; f.style.display = show ? "block" : "none"; f.style.left = fx + "px"; f.style.top = o.y + 470 * s + "px";
}
function loop(t){ raf = isOpen() ? requestAnimationFrame(loop) : 0; if (!raf) return; t = (t || performance.now()) / 1000; var dt = Math.min(.05, Math.max(0, t - last)); last = t; frame(t, dt); }
function open(){ $("mgSign").blur(); at = vel = queued = 0; drag = cam = null; looks = {}; U.open("uiMyGarage"); render(); woke = { i:S.bodyIdx, t:performance.now() / 1000 + (HOME_ROOM.arrive() ? .9 : .15) }; if (!raf) loop(); }
function close(){ U.close("uiMyGarage"); pics = {}; if (window.renderShowroom) renderShowroom(); U.sync(); }
/* a finger holds the cars: they follow it, a flick or a third of the way brings the next one, and a short touch is a tap */
var cv = $("mgCanvas"); cv.addEventListener("pointerdown", function(e){ if (drag) return; drag = { id:e.pointerId, x:e.offsetX, y:e.offsetY, from:at, moved:false, px:e.offsetX, pt:e.timeStamp, v:0 }; vel = 0; queued = 0; try{ cv.setPointerCapture(e.pointerId); }catch(q){} });
cv.addEventListener("pointermove", function(e){ if (!drag || e.pointerId !== drag.id) return; var dx = e.offsetX - drag.x, bay = Math.max(120, cv.clientWidth * .36), n = order.length, a; if (!drag.moved && Math.abs(dx) < 9) return; if (!drag.moved){ drag.moved = true; drag.x += dx; dx = 0; } a = drag.from + dx / bay; var can = function(d){ return n > 2 || n === 2 && d === side; }; if (a < 0 && !can(1) || a > 0 && !can(-1)) a = a / (1 + Math.abs(a) * 6); at = clamp(a, -1.1, 1.1); var q = e.timeStamp - drag.pt; if (q > 0){ drag.v = lerp(drag.v, (e.offsetX - drag.px) / bay / q * 1000, .5); drag.px = e.offsetX; drag.pt = e.timeStamp; } });
var let_go = function(e, off){
  if (!drag || e.pointerId !== drag.id) return; var g = drag, v = e.timeStamp - g.pt > 90 ? 0 : clamp(g.v, -7, 7); if (g.moved){ var d = at + v * .12 < -.30 ? 1 : at + v * .12 > .30 ? -1 : 0, n = order.length; if (off || n === 2 && d !== side) d = 0; vel = v; if (d) step(d); drag = null; return; }
  drag = null; if (off) return; var h = hits.slice().reverse().find(function(q){ return e.offsetX > q.x0 && e.offsetX < q.x1 && e.offsetY > q.y0 && e.offsetY < q.y1; }); if (!h || Math.abs(at) > .4) return; if (Math.abs(h.p) < .4) MENUS.go("look"); else step(h.p > 0 ? 1 : -1); };
cv.addEventListener("pointerup", function(e){ let_go(e); }); cv.addEventListener("pointercancel", function(e){ let_go(e, true); });
$("mgPrev").addEventListener("click", function(){ step(-1); }); $("mgNext").addEventListener("click", function(){ step(1); }); $("mgClose").addEventListener("click", close); $("mgFix").addEventListener("click", function(){ MENUS.go("shop"); });
$("mgGo").addEventListener("click", function(){ close(); $("uiDrive").click(); }); $("mgFree").addEventListener("click", function(){ close(); DEALER.open(); }); $("mgSign").addEventListener("click", function(){ close(); GARAGE.open("look", "saved"); GARAGE.name(); });
return { open:open, close:close, step:step, frame:frame, render:render, spots:function(){ return hits.map(function(q){ return { i:q.i, p:q.p, x:(q.x0 + q.x1) / 2 }; }); },      /* for the tests: where the cars stand on the screen */
  get cars(){ return cars(); } };
})();
