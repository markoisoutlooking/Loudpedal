
/* =====================================================================
   THE ROOM BEHIND THE CAR. Everything is painted once in plain colours,
   then a lighting pass shades it from the lamps and mirrors the wall in
   the polished floor. Only small things move after that, so it is cheap.
   The room is 440 wide; a narrower screen shows the middle of it.
   ===================================================================== */
window.GARAGE_ROOM = (function(){
"use strict";
var W = 440, BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
var CLOCK = [340, -118], g, hz;                                     /* what is being painted on, and where the wall meets the floor */
function R(x, y, w, h, col){ g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function dot(x, y, r, col){ pxDisc(g, Math.round(x), Math.round(y), r, col); }
function line(x0, y0, x1, y1, t, col){ var n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (var i = 0; i <= n; i++) R(x0 + (x1 - x0) * i / n - (t - 1) / 2, y0 + (y1 - y0) * i / n - (t - 1) / 2, t, t, col); }
/* tiny letters for labels, 3 by 5, each digit is one row of bits */
var FONT = { 0:"75557", 3:"61216", 5:"74616", L:"44447", A:"25755", E:"74647", G:"34553", H:"55755", I:"72227", N:"65555", O:"25552", P:"65644", R:"65655", S:"34216", T:"72222", V:"55552", 4:"55711", 6:"34652", 8:"25252" };
function txt(s, x, y, col){ for (var i = 0; i < s.length; i++){ var m = FONT[s[i]]; if (m) for (var r = 0; r < 5; r++) for (var b = 0; b < 3; b++) if (+m[r] & (4 >> b)) R(x + i * 4 + b, y + r, 1, 1, col); } }
/* a solid block: lit top edge, shaded foot and right side */
function box(x, y, w, h, col, soft){ R(x, y, w, h, col); R(x, y, w, 1, pxShade(col, soft ? .12 : .28)); R(x, y + h - 1, w, 1, pxShade(col, -.38)); R(x + w - 1, y + 1, 1, h - 1, pxShade(col, -.24)); }
/* soft shadow on the wall, down and to the right */
function cast(x, y, w, h, a){ R(x + 2, y + 3, w, h, "rgba(8,10,16," + (a || .3) + ")"); }
/* a round metal bar, dark at both edges */
function bar(x, y, w, h, col, flat){ R(x, y, w, h, col); if (flat){ R(x, y, w, 1, pxShade(col, .3)); R(x, y + h - 1, w, 1, pxShade(col, -.35)); } else { R(x, y, 1, h, pxShade(col, -.25)); R(x + 1, y, 1, h, pxShade(col, .32)); R(x + w - 1, y, 1, h, pxShade(col, -.4)); } }
function tyre(x, y, r, rim){ dot(x, y, r, "#14161b"); dot(x, y, r - 1, "#23262d"); for (var i = 0; i < 20; i++){ var a = i * Math.PI / 10; R(x + Math.cos(a) * (r - 1), y + Math.sin(a) * (r - 1), 1, 1, "#3a3f49"); } dot(x, y, r - 4, "#191b21"); dot(x, y, r - 5, rim); dot(x, y, r - 7, pxShade(rim, -.55)); for (i = 0; i < 5; i++){ a = i * 1.2566 - 1.57; line(x, y, x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6), 2, rim); } dot(x, y, 1, "#2a2e36"); }
function flatTyre(x, y, w, h){ R(x + 1, y, w - 2, h, "#1b1d23"); R(x, y + 2, w, h - 4, "#1b1d23"); R(x + 2, y, w - 4, 1, "#3d424c"); for (var i = 2; i < w - 2; i += 3) R(x + i, y + 2, 1, h - 4, "#2e323a"); R(x + 1, y + (h >> 1), w - 2, 1, "#101216"); }

/* ---------- the wall and its things ---------- */
function wall(){
  var x, y, row = 0, tones = ["#97928a", "#9d988f", "#918c84", "#a29c92", "#8b867f"];
  for (y = hz - 6; y > -8; y -= 6, row++) for (x = (row & 1) * -7; x < W; x += 14){ var n = pxHash(x * 3 + y * 7), c = tones[n * 5 | 0]; R(x, y, 13, 5, c); R(x, y, 13, 1, pxShade(c, .10)); if (n > .93) R(x + 4, y + 1, 5, 3, "#a0674f"); if (n < .05) R(x + 2, y + 4, 4, 1, "#6b665f"); }
  g.globalCompositeOperation = "destination-over"; R(0, 0, W, hz, "#6f6a63"); g.globalCompositeOperation = "source-over";
  /* darker painted lower wall, chipped at the edge */
  R(0, hz - 62, W, 62, "rgba(28,50,58,.80)"); R(0, hz - 64, W, 3, "#e8b62c"); R(0, hz - 61, W, 1, "rgba(0,0,0,.35)"); for (x = 0; x < W; x += 7) if (pxHash(x) > .7) R(x, hz - 64 + (x % 3), 2, 1, "#97928a");
  R(0, hz - 5, W, 5, "#23282f"); R(0, hz - 6, W, 1, "#4b535e");
  /* damp marks and old bolt holes */
  for (x = 0; x < 26; x++){ var a = pxHash(x * 9 + 1) * W, b = pxHash(x * 5 + 2) * (hz - 70); R(a, b, 1, 1, "#4d4a45"); R(a, b + 1, 1, 2 + pxHash(x) * 7, "rgba(70,60,48,.22)"); }
  /* steel beam and pipes near the ceiling */
  var t = hz - 192; R(0, 0, W, Math.max(0, t), "#2a2f38"); for (x = -10; x < W; x += 26){ line(x, t - 24, x + 13, t - 2, 2, "#454d5a"); line(x + 13, t - 2, x + 26, t - 24, 2, "#3b424e"); } R(0, t - 2, W, 5, "#4d5664"); R(0, t - 2, W, 1, "#6f7a8a"); R(0, t + 3, W, 2, "rgba(0,0,0,.4)");
  bar(0, t + 8, W, 5, "#8a929d", 1); for (x = 30; x < W; x += 74){ R(x, t + 6, 5, 9, "#5d6570"); R(x, t + 6, 5, 1, "#a2abb7"); } R(0, t + 13, W, 2, "rgba(0,0,0,.25)");
}
function door(night){
  var x, y, X = 148, D = 144, T = hz - 116; cast(X - 5, T - 7, D + 10, 116, .35); box(X - 5, T - 7, D + 10, 8, "#59626e"); bar(X - 5, T, 5, 116, "#6b7480"); bar(X + D, T, 5, 116, "#6b7480");
  for (y = T, x = 0; y < hz; y += 23, x++){ var c = x & 1 ? "#7d8896" : "#838e9c"; R(X, y, D, 23, c); R(X, y, D, 1, "#a6b1bf"); R(X, y + 21, D, 2, "#525b67"); R(X, y + 7, D, 1, "#75808e"); R(X, y + 14, D, 1, "#8f9aa8"); for (var i = 0; i < 7; i++){ R(X + 2 + i * 23, y + 3, 1, 1, "#4c545f"); R(X + 2 + i * 23, y + 18, 1, 1, "#4c545f"); } }
  /* a row of windows onto the street */
  for (i = 0; i < 4; i++){ var wx = X + 7 + i * 34; box(wx, T + 25, 29, 17, "#4a525e"); for (y = 0; y < 13; y++) R(wx + 2, T + 27 + y, 25, 1, night ? pxMix("#131b38", "#45346a", y / 12) : pxMix("#7fb9e6", "#dcecf2", y / 12));
    for (x = 0; x < 25; x += 5){ var b = 3 + pxHash(i * 31 + x) * 7; R(wx + 2 + x, T + 40 - b, 5, b, night ? "#0c1122" : "#8ba4b5"); if (night && pxHash(i * 7 + x) > .45) R(wx + 3 + x, T + 41 - b, 1, 1, "#ffd36b"); } R(wx + 14, T + 27, 1, 13, "#4a525e"); }
  R(X + 60, hz - 14, 24, 4, "#2a2f37"); R(X + 60, hz - 14, 24, 1, "#c7d0db");
  for (x = 0; x < D; x += 12){ g.fillStyle = "#e8b62c"; g.fillRect(X + x, hz - 5, 6, 3); R(X + x + 6, hz - 5, 6, 3, "#1c1f25"); } R(X, hz - 2, D, 2, "#0e1014");
}
/* pegboard with every tool on its own hook, painted outlines where one is missing */
function pegboard(){
  var x, y, X = 3, Y = hz - 150, w = 96, h = 66; cast(X, Y, w, h, .35); box(X, Y, w, h, "#b98a52"); R(X, Y, w, 2, "#7a5631"); R(X, Y + h - 2, w, 2, "#7a5631"); R(X, Y, 2, h, "#7a5631"); R(X + w - 2, Y, 2, h, "#7a5631");
  for (y = Y + 5; y < Y + h - 3; y += 4) for (x = X + 5; x < X + w - 3; x += 4) R(x, y, 1, 1, "#8d6638");
  var S1 = "#dfe6ee", S2 = "#98a3b0", sh = "rgba(50,28,8,.40)";
  function wrench(x, y, n){ R(x + 1, y + 2, 3, n + 6, sh); R(x, y, 5, 5, S1); R(x + 2, y, 1, 3, "#8d6638"); R(x + 4, y + 1, 1, 4, S2); R(x + 1, y + 5, 3, n, S1); R(x + 3, y + 5, 1, n, S2); R(x, y + 5 + n, 5, 4, S1); R(x + 2, y + 6 + n, 1, 2, "#6a4a26"); R(x + 4, y + 6 + n, 1, 3, S2); }
  for (x = 0; x < 6; x++) wrench(X + 6 + x * 7, Y + 6, 17 - x * 2);
  /* screwdrivers */
  ["#d8342b", "#d8342b", "#e8b62c", "#e8b62c", "#2f7fd0"].forEach(function(c, i){ var a = X + 51 + i * 6; R(a + 1, Y + 8, 3, 16, sh); R(a, Y + 6, 3, 8, c); R(a, Y + 6, 1, 8, pxShade(c, .35)); R(a, Y + 9, 3, 1, pxShade(c, -.3)); R(a + 1, Y + 14, 1, 9 - i, S1); });
  /* hammer, pliers, saw, adjustable wrench, tape */
  var hx = X + 84; R(hx + 1, Y + 8, 3, 24, sh); R(hx - 3, Y + 6, 10, 5, "#6d7783"); R(hx - 3, Y + 6, 10, 1, S1); R(hx + 1, Y + 11, 2, 19, "#c98f4a"); R(hx + 1, Y + 22, 2, 8, "#b8322a");
  var py = Y + 38; line(X + 8, py, X + 11, py + 7, 2, S2); line(X + 14, py, X + 11, py + 7, 2, S1); dot(X + 11, py + 8, 2, "#59626e"); line(X + 10, py + 9, X + 7, py + 21, 2, "#d8342b"); line(X + 12, py + 9, X + 15, py + 21, 2, "#ef5247");
  line(X + 23, py, X + 26, py + 7, 2, S2); line(X + 29, py, X + 26, py + 7, 2, S1); dot(X + 26, py + 8, 2, "#59626e"); line(X + 25, py + 9, X + 22, py + 21, 2, "#2f7fd0"); line(X + 27, py + 9, X + 30, py + 21, 2, "#4c9cec");
  for (x = 0; x < 34; x++){ var d = 9 - x * .18; R(X + 38 + x, py + 3, 1, d, "#c3ccd6"); R(X + 38 + x, py + 3, 1, 1, "#eef3f8"); if (x & 1) R(X + 38 + x, py + 3 + d, 1, 1, "#7a8592"); } R(X + 70, py + 1, 12, 13, "#8c5a2b"); R(X + 73, py + 4, 5, 6, "#b98a52"); R(X + 70, py + 1, 12, 1, "#c98f4a");
  dot(X + 46, py + 20, 5, "#e8b62c"); dot(X + 46, py + 20, 3, "#2a2e36"); dot(X + 46, py + 20, 1, "#c3ccd6");
  for (x = 0; x < 4; x++){ dot(X + 60 + x * 8, py + 20, 3, "#aeb8c4"); dot(X + 60 + x * 8, py + 20, 1, "#5c6671"); }
}
function bench(){
  var x, Y = hz - 60; R(0, Y + 6, 96, 54, "rgba(6,8,14,.45)"); box(0, Y, 98, 6, "#a9743f"); R(0, Y + 1, 98, 1, "#c98f4a"); for (x = 5; x < 96; x += 17) R(x, Y + 2, 9, 1, "#8d5d30"); bar(2, Y + 6, 5, 54, "#4d5664"); bar(88, Y + 6, 5, 54, "#4d5664"); box(0, Y + 34, 94, 4, "#7c5530");
  /* under the bench: oil cans, bolts drawers, a box of parts */
  [["#d8342b", 9], ["#2f7fd0", 20], ["#e8b62c", 31]].forEach(function(p){ box(p[1], Y + 20, 9, 14, p[0]); R(p[1] + 2, Y + 25, 5, 4, "#f2f5f8"); R(p[1] + 1, Y + 18, 3, 2, "#23272f"); });
  for (x = 0; x < 8; x++){ var a = 46 + (x % 4) * 10, b = Y + 13 + (x >> 2) * 11; box(a, b, 9, 9, "#59728c"); R(a + 2, b + 4, 5, 3, "#23303d"); R(a + 3, b + 2, 3, 1, "#e9eef4"); }
  box(10, Y + 41, 34, 19, "#9b7446"); R(10, Y + 41, 34, 2, "#c39a63"); txt("PARTS", 17, Y + 49, "#5c4022"); flatTyre(50, Y + 47, 32, 12);
  /* on the bench: vise, drill, radio, coffee, a piston */
  box(6, Y - 9, 20, 5, "#3b6ea5"); R(9, Y - 12, 4, 3, "#6d9cd0"); R(17, Y - 12, 4, 3, "#6d9cd0"); R(11, Y - 4, 9, 4, "#2c5482"); R(26, Y - 7, 7, 1, "#c3ccd6"); R(32, Y - 10, 1, 7, "#c3ccd6");
  box(39, Y - 14, 27, 14, "#2a2f38"); dot(45, Y - 7, 4, "#11141a"); dot(45, Y - 7, 2, "#4a525e"); dot(60, Y - 7, 4, "#11141a"); dot(60, Y - 7, 2, "#4a525e"); R(50, Y - 11, 5, 3, "#8fe6a0"); R(51, Y - 6, 3, 1, "#c3ccd6"); R(51, Y - 4, 3, 1, "#c3ccd6"); line(63, Y - 15, 70, Y - 25, 1, "#aeb8c4");
  R(71, Y - 7, 6, 7, "#e9eef4"); R(77, Y - 5, 2, 3, "#c3ccd6"); R(71, Y - 7, 6, 1, "#5b3a22"); R(83, Y - 9, 9, 6, "#c3ccd6"); R(83, Y - 8, 9, 1, "#6d7783"); R(83, Y - 6, 9, 1, "#6d7783"); R(86, Y - 3, 3, 3, "#8d98a5"); R(83, Y - 9, 1, 6, "#eef3f8");
}
function chest(){
  var x = 103, Y = hz - 90, i, c = "#c22d25"; cast(x, Y, 38, 84, .4); box(x, Y, 38, 34, c); R(x, Y, 38, 3, "#e8564a"); box(x - 1, Y + 34, 40, 50, "#b3261f"); R(x - 1, Y + 34, 40, 2, "#e8564a");
  for (i = 0; i < 4; i++){ var y = Y + 5 + i * 7; box(x + 2, y, 34, 6, "#cf382f"); R(x + 5, y + 2, 28, 1, "#e6ecf2"); R(x + 5, y + 3, 28, 1, "#5e1512"); }
  [0, 8, 16, 26, 36].forEach(function(d, i){ var n = [7, 7, 9, 9, 10][i]; box(x + 1, Y + 38 + d, 36, n, "#c4322a"); R(x + 4, Y + 40 + d, 30, 1, "#e6ecf2"); R(x + 4, Y + 41 + d, 30, 1, "#5e1512"); });
  dot(x + 5, hz - 3, 3, "#14161b"); dot(x + 32, hz - 3, 3, "#14161b"); R(x + 26, Y + 56, 9, 5, "#ffd23f"); txt("V8", x + 27, Y + 56, "#14161b"); R(x + 4, Y + 65, 8, 5, "#f2f5f8"); R(x + 4, Y + 67, 8, 1, "#2f7fd0");
  /* things left on top */
  R(x + 4, Y - 6, 4, 6, "#2f7fd0"); R(x + 5, Y - 9, 2, 3, "#e9eef4"); R(x + 10, Y - 7, 4, 7, "#3fae5a"); R(x + 11, Y - 9, 2, 2, "#23272f"); R(x + 18, Y - 3, 15, 3, "#d8d2c4"); R(x + 21, Y - 5, 9, 2, "#e9e3d5");
}
function posters(){
  var x = 105, y = hz - 150, i; cast(x, y, 34, 44, .35); for (i = 0; i < 44; i++) R(x, y + i, 34, 1, pxMix("#2b1b57", i < 26 ? "#ff7a3c" : "#ff7a3c", Math.min(1, i / 26))); dot(x + 17, y + 20, 8, "#ffd76a"); for (i = 0; i < 4; i++) R(x + 8, y + 19 + i * 3, 18, 1, pxMix("#c4503f", "#ff7a3c", i / 3)); R(x, y + 27, 34, 17, "#1a1230"); for (i = 0; i < 5; i++) line(x + 17 + (i - 2) * 3, y + 27, x + 17 + (i - 2) * 9, y + 43, 1, "#7a3f8f"); R(x, y + 27, 34, 1, "#ff9d6b");
  pxCar(g, x + 3, y + 36, 28, "supercar", "#e0312b", { yaw:0, spoiler:false }); txt("NIGHT", x + 7, y + 3, "#fff3d0"); R(x, y, 34, 1, "#fff3d0"); R(x, y + 43, 34, 1, "#c9a06a"); R(x - 1, y - 1, 3, 2, "#e9e3d5"); R(x + 32, y - 1, 3, 2, "#e9e3d5");
}
/* empty lift, arms down and ready */
function lift(){
  var x, y, X = 303, T = hz - 146; [X, X + 121].forEach(function(p, i){ cast(p, T, 11, 146, .35); bar(p, T, 11, 146, "#2f6db3"); R(p + 4, T + 6, 3, 138, "#1b4274"); R(p + 4, T + 6, 1, 138, "#4d8cd2"); box(p - 4, hz - 5, 19, 5, "#25568d"); for (y = T + 12; y < hz - 16; y += 14) R(p + 9, y, 1, 3, "#7fb2ea"); R(p + 1, T + 24, 9, 12, "#ffd23f"); for (y = 0; y < 12; y += 4) line(p + 1, T + 26 + y, p + 9, T + 24 + y, 1, "#1c1f25"); });
  box(X - 2, T - 6, 136, 6, "#2f6db3"); txt("4 TON", X + 57, T - 6 + 0, "#eaf3ff");
  var ay = hz - 26; bar(X + 8, ay, 115, 4, "#3f7fc4", 1); box(X + 6, ay - 6, 8, 11, "#25568d"); box(X + 117, ay - 6, 8, 11, "#25568d"); [34, 92].forEach(function(a){ R(X + a, ay - 4, 8, 4, "#23272f"); R(X + a, ay - 4, 8, 1, "#59626e"); });
  /* the wall between the posts: a clock, number plates and an old oil sign */
  var cx = CLOCK[0], cy = hz + CLOCK[1]; dot(cx + 2, cy + 3, 15, "rgba(8,10,16,.3)"); dot(cx, cy, 15, "#c22d25"); dot(cx, cy, 13, "#f3efe2"); for (x = 0; x < 12; x++){ var a = x * Math.PI / 6, n = x % 3 ? 11 : 10; R(cx + Math.sin(a) * n, cy - Math.cos(a) * n, x % 3 ? 1 : 2, x % 3 ? 1 : 2, "#23272f"); }
  [["#e9eef4", "#2f5fa8", "GT 350", 364, -128], ["#ffd23f", "#23272f", "V8 454", 364, -112]].forEach(function(q){ cast(q[3], hz + q[4], 31, 13, .3); box(q[3], hz + q[4], 31, 13, q[0]); R(q[3] + 1, hz + q[4] + 1, 29, 1, q[1]); txt(q[2], q[3] + 4, hz + q[4] + 5, q[1]); });
  dot(411, hz - 113, 11, "rgba(8,10,16,.3)"); dot(409, hz - 116, 11, "#2f6db3"); dot(409, hz - 116, 9, "#f3efe2"); R(398, hz - 119, 23, 8, "#c22d25"); R(398, hz - 119, 23, 1, "#ef6256"); txt("OIL", 404, hz - 117, "#ffffff");
  cast(326, hz - 90, 88, 11, .25); for (x = 0; x < 88; x++) for (y = 0; y < 11; y++) R(326 + x, hz - 90 + y, 1, 1, (x >> 2) + (y >> 2) & 1 ? "#20242b" : "#e9eef4");
  /* oil drain on its stand, engine on its stand */
  var ex = X + 74, ey = hz - 38; bar(ex + 11, hz - 20, 4, 16, "#c22d25"); box(ex - 8, hz - 6, 42, 4, "#c22d25"); dot(ex - 6, hz - 2, 2, "#14161b"); dot(ex + 32, hz - 2, 2, "#14161b");
  box(ex, ey + 5, 28, 15, "#6d7783"); for (x = 0; x < 4; x++){ R(ex + 2 + x * 7, ey + 9, 5, 3, "#3a414b"); R(ex + 2 + x * 7, ey + 9, 5, 1, "#a98a5a"); } box(ex - 1, ey, 13, 6, "#c22d25"); box(ex + 16, ey, 13, 6, "#c22d25"); box(ex + 9, ey - 7, 11, 8, "#aeb8c4"); R(ex + 7, ey - 9, 15, 3, "#dfe6ee"); dot(ex + 1, ey + 15, 5, "#2a2f38"); dot(ex + 1, ey + 15, 3, "#8d98a5"); line(ex + 5, ey + 11, ex + 12, ey - 2, 1, "#14161b");
  var gx = X + 18; box(gx, hz - 44, 9, 44, "#2f7a48"); R(gx + 2, hz - 48, 5, 4, "#aeb8c4"); box(gx + 11, hz - 40, 9, 40, "#8a2a24"); R(gx + 13, hz - 44, 5, 4, "#aeb8c4"); R(gx, hz - 24, 20, 2, "#c3ccd6"); line(gx + 5, hz - 47, gx + 30, hz - 30, 1, "#d8342b"); line(gx + 30, hz - 30, gx + 26, hz - 6, 1, "#d8342b");
}
/* the board behind the sign, and the extinguisher by the door */
function bits(){
  var y = signY() - 6; cast(141, y, 158, 31, .4); box(141, y, 158, 31, "#22262e"); R(143, y + 2, 154, 27, "#191c23"); [[143, y + 2], [296, y + 2], [143, y + 28], [296, y + 28]].forEach(function(q){ R(q[0], q[1], 1, 1, "#aeb8c4"); }); var x = 293; box(x, hz - 40, 7, 20, "#d8342b"); R(x + 1, hz - 44, 4, 4, "#23272f"); R(x + 1, hz - 34, 5, 6, "#f2f5f8");
}
/* long shelf over the lift: tyres, boxes, a trophy, a helmet */
function shelf(){
  var Y = hz - 158, i; cast(300, Y, 140, 4, .4); box(296, Y, 144, 4, "#7c5530"); [312, 372, 430].forEach(function(b){ line(b, Y + 4, b, Y + 11, 2, "#4d5664"); });
  for (i = 0; i < 3; i++) tyre(309 + i * 21, Y - 11, 10, ["#c3ccd6", "#d4a017", "#8d98a5"][i]);
  box(364, Y - 14, 19, 14, "#a97f4c"); R(364, Y - 9, 19, 2, "#d9c39a"); box(367, Y - 22, 13, 8, "#bb9059"); dot(393, Y - 7, 7, "#e9eef4"); R(386, Y - 2, 14, 3, "#c3ccd6"); R(392, Y - 9, 9, 4, "#14161b"); R(387, Y - 12, 11, 1, "#d8342b");
  R(408, Y - 3, 8, 3, "#5b3a22"); R(411, Y - 7, 2, 4, "#e8b62c"); R(407, Y - 15, 10, 8, "#ffd23f"); R(407, Y - 15, 2, 8, "#fff0b0"); R(405, Y - 13, 2, 4, "#e8b62c"); R(417, Y - 13, 2, 4, "#e8b62c"); box(423, Y - 17, 8, 17, "#2f7fd0"); box(432, Y - 13, 8, 13, "#d8342b");
}
/* the neon letters. Each word is one bent tube: pairs of x (0 to 8) and y (0 to e) */
var TUBE = { A:"0e043050848e 0989", B:"0e006082856707 67898c6e0e", C:"816020030b2e6e8d", D:"0e0050838b5e0e", E:"80000e8e 0767", F:"80000e 0767", G:"816020030b2e8e8858", H:"000e 808e 0787", I:"1070 404e 1e7e", J:"808b6e2e0b", K:"000e 8008 368e", L:"000e8e", M:"0e0047808e", N:"0e008e80", O:"2060838b6e2e0b0320", P:"0e006082856707", Q:"2060838b6e2e0b0320 5a8e", R:"0e006082856707 478e", S:"8160200205276789" + "8c6e0e", T:"0080 404e", U:"000b2e6e8b80", V:"004e80", W:"002e476e80", X:"008e 800e", Y:"004780 474e", Z:"00800e8e",
  0:"2060838b6e2e0b0320 5539", 1:"13404e 1e7e", 2:"022060828" + "50e8e", 3:"00803656888c6e2e0c", 4:"6e600a8a", 5:"80000656888c6e0e", 6:"816020030b2e6e8c89672709", 7:"00803e", 8:"27050220608285" + "67270" + "90c2e6e8c8967", 9:"872705022060828b6e2e0d", "'":"4044", "-":"1777" };
function signY(){ return Math.max(66, hz - 148); }
function neon(words, t, col){ var y = signY(); for (var i = 0; i < words.length; i++) (TUBE[words[i]] || "").split(" ").forEach(function(s){ var x = 220 - words.length * 6 + 2 + i * 12, q = function(k){ return parseInt(s[k], 16); }; for (var k = 0; k + 3 < s.length; k += 2) line(x + q(k), y + q(k + 1), x + q(k + 2), y + q(k + 3), t, col); }); }

/* ---------- the floor ---------- */
function floor(h){
  var x, y, i, H = h - hz; R(0, hz, W, H, "#5a626c"); for (y = 0; y < H; y++) for (x = 0; x < W; x += 1 + pxHash(y * 31 + x) * 9 | 0){ var n = pxHash(x * 13 + y * 57); if (n > .72) R(x, hz + y, 1 + n * 2, 1, n > .9 ? "#68717c" : "#525963"); }
  var P = function(u, z){ return [220 + (u - 220) * (1 + z * 1.15), hz + z * z * .55 * H + z * .45 * H]; }, seg = function(a, b, c, d, t, col){ var p = P(a, b), q = P(c, d); line(p[0], p[1], q[0], q[1], t, col); };
  for (i = -3; i < 10; i++) seg(i * 62, 0, i * 62, 1, 1, "#424954"); [.10, .30, .58, .93].forEach(function(z){ y = P(0, z)[1]; R(0, y, W, 1, "#424954"); R(0, y + 1, W, 1, "#69727d"); });
  /* painted bay, worn */
  for (i = 0; i < 160; i++){ var z = i / 160; [28, 412].forEach(function(u){ var p = P(u, z); if (pxHash(i * 3 + u) > .12) R(p[0] - 1, p[1], 3 + z * 4, 1, "#d9aa2a"); }); }
  /* oil spots, rubber marks, a drain */
  [[96, .74, 24, 5], [356, .5, 15, 3], [250, .86, 12, 3], [112, .8, 7, 2]].forEach(function(s){ var p = P(s[0], s[1]); for (var j = -s[3]; j <= s[3]; j++){ var a = Math.sqrt(1 - j * j / (s[3] * s[3] + 1)) * s[2] * (.85 + pxHash(j + s[0]) * .2); R(p[0] - a, p[1] + j, a * 2, 1, "rgba(20,22,30,.42)"); } });
  for (i = 0; i < 60; i++){ var p = P(150 + i * .4, .35 + i / 95); R(p[0], p[1], 5, 1, "rgba(18,20,26,.28)"); p = P(262 + i * .4, .35 + i / 95); R(p[0], p[1], 5, 1, "rgba(18,20,26,.28)"); }
}
/* near things on the floor, in front of the car */
function near(gy, h){
  var y = Math.min(h - 40, gy + 46), x = 336, i, sh = function(a, b, w, t){ R(a, b, w, t, "rgba(8,10,16,.42)"); R(a + 3, b + t, w - 8, 1, "rgba(8,10,16,.25)"); };
  /* open toolbox */
  sh(x - 4, y + 25, 78, 6); box(x, y + 6, 66, 21, "#c22d25"); R(x, y + 6, 66, 2, "#ef6256"); R(x + 2, y + 14, 62, 1, "#8f1f19"); box(x + 27, y + 12, 12, 6, "#c3ccd6"); box(x + 2, y - 1, 62, 7, "#20242b"); box(x - 3, y - 12, 72, 9, "#a8261f"); R(x - 3, y - 12, 72, 1, "#e8564a"); R(x + 1, y - 9, 64, 1, "#7a1712");
  for (i = 0; i < 9; i++) R(x + 5 + i * 6.4, y - 4 - (i % 3) * 2, 2, 8 + (i % 3) * 2, ["#dfe6ee", "#e8b62c", "#aeb8c4"][i % 3]); R(x + 6, y + 20, 14, 4, "#f2f5f8"); txt("46", x + 9, y + 20 - 1, "#c22d25");
  /* wrench, sockets, spark plugs, a rag */
  var wy = y + 33; sh(262, wy + 1, 46, 3); R(268, wy - 1, 34, 3, "#c3ccd6"); R(268, wy - 1, 34, 1, "#f4f8fc"); dot(265, wy, 4, "#c3ccd6"); dot(265, wy, 2, "#59626e"); R(302, wy - 4, 7, 8, "#c3ccd6"); R(305, wy - 1, 4, 3, "#59626e");
  for (i = 0; i < 3; i++){ var px = 292 + i * 11, py = y + 14 + (i & 1) * 3; sh(px, py + 3, 9, 1); R(px, py, 4, 3, "#f2f5f8"); R(px + 4, py - 1, 3, 5, "#aeb8c4"); R(px + 7, py + 1, 2, 1, "#d4a017"); }
  sh(258, y + 19, 24, 3); R(260, y + 12, 18, 8, "#2f7fd0"); R(257, y + 16, 24, 5, "#2f7fd0"); R(262, y + 12, 8, 2, "#5fa6ea"); R(267, y + 15, 3, 5, "#1f5c9c"); R(275, y + 17, 2, 3, "#1f5c9c");
}

/* ---------- light ---------- */
function lampY(){ return Math.max(26, hz - 184); }
function lights(night){
  var y = lampY() + 10, n = signY() + 7; return night
    ? { amb:[.20, .23, .36], sky:0, list:[[220, n, 105, 1.05, .30, .22], [150, n, 80, .75, .16, .20], [290, n, 80, .75, .16, .20], [80, hz - 88, 74, 1.15, .82, .45], [372, hz - 28, 62, .30, .75, 1.05], [220, hz + 40, 150, .16, .20, .34]] }
    : { amb:[.54, .57, .64], sky:1, list:[[72, y, 175, .62, .54, .40], [220, y, 175, .56, .50, .38], [368, y, 175, .62, .54, .40], [220, hz + 90, 210, .16, .15, .13]] };
}
function shine(cv, h, night){
  var L = lights(night), d = g.getImageData(0, 0, W, h), p = d.data, x, y, k, i, n = L.list.length, H = h - hz, out = new Uint8ClampedArray(p.length);
  for (y = 0; y < h; y++) for (x = 0; x < W; x++){
    var r = L.amb[0], gg = L.amb[1], b = L.amb[2]; for (k = 0; k < n; k++){ var q = L.list[k], dx = (x - q[0]) / q[2], dy = (y - q[1]) / q[2] * (y < q[1] ? 1.8 : 1), t = 1 - dx * dx - dy * dy; if (t > 0){ t *= t; r += q[3] * t; gg += q[4] * t; b += q[5] * t; } }
    /* light in small even steps, with a fine checker between two steps, like the paint on the cars */
    var m = Math.max(r, gg, b), s = (Math.floor(m * 16 + BAY[(y & 3) << 2 | x & 3] / 16) / 16) / m; i = (y * W + x) * 4; out[i] = p[i] * r * s; out[i + 1] = p[i + 1] * gg * s; out[i + 2] = p[i + 2] * b * s; out[i + 3] = 255; }
  /* polished floor: the lit wall upside down, fading towards us, broken a little by the floor's own grain */
  for (y = hz; y < h; y++){ var f = (y - hz) / H, a = (night ? .46 : .36) * Math.pow(1 - f, 1.3) + .05, sy = Math.max(0, Math.round(hz - 1 - (y - hz) * 1.25)); for (x = 0; x < W; x++){ i = (y * W + x) * 4; if (NEAR && NEAR[i + 3]) continue; var j = (sy * W + clamp(x + (pxHash(y) * 3 | 0) - 1, 0, W - 1)) * 4; for (k = 0; k < 3; k++) out[i + k] = out[i + k] * (1 - a) + out[j + k] * a + (night ? 0 : 3); } }
  d.data.set(out); g.putImageData(d, 0, 0);
}
/* lamps, windows and the sign shine by themselves, so they go on after the light */
function glowing(night){
  var y = lampY(), i, k; [72, 220, 368].forEach(function(x){ line(x, 0, x, y, 1, "#14171d"); R(x - 5, y, 10, 3, "#2a2f38"); for (i = 0; i < 8; i++) R(x - 7 - i * 2, y + 3 + i, 14 + i * 4, 1, i < 2 ? "#39424e" : "#23655c"); R(x - 7, y + 4, 3, 5, "#4a9c90"); R(x - 21, y + 11, 42, 2, night ? "#4a5260" : "#fff6d8"); if (!night){ R(x - 14, y + 13, 28, 1, "#fffdf2"); g.globalCompositeOperation = "lighter"; for (k = 0; k < 9; k++) R(x - 20 - k * 6, y + 13 + k * 10, 40 + k * 12, 10, "rgba(255,238,190," + (.075 - k * .008) + ")"); g.globalCompositeOperation = "source-over"; } });
  if (night){ var T = hz - 116; g.globalCompositeOperation = "lighter"; for (i = 0; i < 4; i++) R(157 + i * 34, T + 27, 25, 13, "rgba(60,70,150,.35)"); g.globalCompositeOperation = "source-over"; }
  /* bench lamp */
  line(92, hz - 61, 97, hz - 78, 1, "#aeb8c4"); line(97, hz - 78, 87, hz - 87, 1, "#aeb8c4"); R(80, hz - 90, 9, 4, "#d8342b"); R(78, hz - 86, 12, 2, night ? "#fff1c0" : "#e9e3d5"); if (night){ g.globalCompositeOperation = "lighter"; for (k = 0; k < 5; k++) R(76 - k * 3, hz - 84 + k * 5, 16 + k * 6, 5, "rgba(255,205,120," + (.22 - k * .035) + ")"); g.globalCompositeOperation = "source-over"; }
}

/* ---------- put together, kept until the size or the light changes ---------- */
var room = null, key = "", NEAR = null, SIGNS = null, signKey = "";
function draw(w, h, gy, night){
  var k = [h, gy, night].join(); if (k === key) return room; key = k; hz = gy - 46;
  room = document.createElement("canvas"); room.width = W; room.height = h; g = room.getContext("2d", { willReadFrequently:true }); var main = g;
  wall(); door(night); pegboard(); posters(); shelf(); bench(); chest(); bits(); lift(); floor(h);
  var t = document.createElement("canvas"); t.width = W; t.height = h; g = t.getContext("2d", { willReadFrequently:true }); near(gy, h); NEAR = g.getImageData(0, 0, W, h).data; g = main; g.drawImage(t, 0, 0);
  shine(room, h, night); glowing(night);
  g = null; return room;
}
/* the sign with the player's name on it, once lit and once dark, each with its own glow */
function makeSigns(night, name){
  var words = name ? name + "'S" : "MY"; SIGNS = [0, 1].map(function(on){
    var s = document.createElement("canvas"); s.width = W; s.height = 60; g = s.getContext("2d"); var y = signY(); g.translate(0, 20 - y);
    if (on){ g.globalAlpha = night ? .10 : .06; neon(words, 9, "#ff5a3c"); neon(words, 5, "#ff5a3c"); } else { g.globalAlpha = .55; neon(words, 3, "#20242b"); } g.globalAlpha = 1; neon(words, 2, on ? "#ff5238" : "#6a3a38"); if (on) neon(words, 1, "#ffd9c4");
    for (var i = 0; i < 6; i++) txt("GARAGE"[i], 199 + i * 8, y + 18, on ? "#7be6ff" : "#29505c"); [146, 252].forEach(function(x){ R(x, y + 20, 42, on ? 2 : 1, on ? "#3fd8ff" : "#29505c"); if (on) R(x, y + 20, 42, 1, "#c9f5ff"); }); return s; }); g = null;
}
/* the moving bits: sign flicker, wall clock, radio, dust in the lamp light */
function live(c, off, t, night, name){
  var sk = [key, name].join(); if (sk !== signKey){ signKey = sk; makeSigns(night, name); }
  var y = signY(), f = pxHash(Math.floor(t * 14)), on = !(t % 11 < .5 && f > .5); c.drawImage(SIGNS[on ? 1 : 0], off, y - 20);
  g = c; var x0 = off; c.save(); c.translate(x0, 0); var d = new Date(), m = (d.getMinutes() + d.getSeconds() / 60) * Math.PI / 30, hr = (d.getHours() % 12 + d.getMinutes() / 60) * Math.PI / 6, cx = CLOCK[0], cy = hz + CLOCK[1];
  line(cx, cy, cx + Math.sin(hr) * 6, cy - Math.cos(hr) * 6, 2, "#23272f"); line(cx, cy, cx + Math.sin(m) * 10, cy - Math.cos(m) * 10, 1, "#23272f"); var se = d.getSeconds() * Math.PI / 30; line(cx, cy, cx + Math.sin(se) * 10, cy - Math.cos(se) * 10, 1, "#d8342b"); R(50, hz - 71, Math.floor(1 + pxHash(Math.floor(t * 6)) * 5), 2, "#c9ffd2");
  if (!night) for (var i = 0; i < 16; i++){ var u = (pxHash(i) + t * (.006 + pxHash(i + 40) * .008)) % 1, v = (pxHash(i + 9) + t * .010 * (1 + pxHash(i + 3))) % 1; R(30 + u * 380 + Math.sin(t * .5 + i) * 6, lampY() + 18 + v * 110, 1, 1, "rgba(255,246,214," + (.22 + .3 * Math.sin(v * 3.14)).toFixed(2) + ")"); }
  c.restore(); g = null;
}
/* the car upside down in the floor, fading out below its wheels */
var MIR = null;
function mirror(c, car, w, h, gy){
  var n = Math.min(h - gy, 84), i, s = 3; c.save(); for (i = 2; i < n; i += s){ c.globalAlpha = .30 * Math.pow(1 - i / n, 1.4); c.save(); c.translate(0, gy + i); c.scale(1, -1); c.drawImage(car, 0, gy - i - s, w, s, 0, -s, w, s); c.restore(); } c.restore();
}
return { W:W, signY:signY, draw:draw, live:live, mirror:mirror };
})();
