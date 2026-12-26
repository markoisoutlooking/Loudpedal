
/* The main menu's own background: a seaside road with a city across the bay. It rolls in layers and follows the time and
   weather picked in the game (cond), so it is dark with lit windows at night. 64-px-world.js calls HOMESCENE.draw instead of
   the scenery of the chosen place while the main screen is open. The sky, clouds, road and weather are still the game's own.
   Everything is drawn here in code, with the same graded colors as the maps (E.T in 61c), so it matches the cars and the roads.
   No pictures are loaded. The still layers are painted once for each size and weather, then only moved. */
(function(){
"use strict";
var still = matchMedia("(prefers-reduced-motion:reduce)").matches, body = document.body, $ = function(i){ return document.getElementById(i); };
var hash = function(n){ var s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, rng = function(s){ var i = 0; return function(){ return hash(s * 31.7 + ++i * 3.13); }; };
/* lengths are in units: the ground of the road is at 170, whatever the screen. LONG: the view repeats after this many */
var LONG = 1500, SHORE = 121, from0 = null, kept = {};
function layer(k, key, w, h, paint){ var o = kept[k]; if (o && o.key === key) return o.cv; o = kept[k] = { key:key, cv:document.createElement("canvas") }; o.cv.width = w; o.cv.height = h; paint(o.cv.getContext("2d"), w, h); return o.cv; }
/* a ridge line that meets itself at the end */
function ridge(x, seed, amp){ var a = x / LONG * Math.PI * 2, y = 0, f, i; for (i = 0; i < 9; i++){ f = [1, 2, 3, 5, 8, 13, 21, 34, 55][i]; y += Math.sin(a * f + hash(seed + i) * 6.28) / Math.pow(f, .82); } return y * amp; }
function hills(g, w, u, T, col, base, amp, seed, wood){
  var x, y, r = rng(seed), top = []; for (x = 0; x < w + 2; x++) top[x] = Math.round((base + ridge(x / u, seed, amp)) * u);
  for (x = 0; x < w; x++){
    var sl = top[x + 1] - top[Math.max(0, x - Math.round(2 * u))], y0 = top[x], y1 = Math.round(SHORE * u); if (y0 >= y1) continue;
    g.fillStyle = T.c(col); g.fillRect(x, y0, 1, y1 - y0); g.fillStyle = T.c(col, sl < 0 ? .12 : -.05); g.fillRect(x, y0, 1, 1 + Math.round(u * .6));
    /* folds: the slopes keep a lit and a shaded side all the way down */
    for (y = y0 + 1; y < y1; y++){ var d = (y - y0) / u, n = ridge(x / u * 1.6 + d * 2.1 + Math.sin(d * .5 + x / u * .13) * 2.5, seed + 40, 1) + ridge(x / u * 2.2 - d * 2.7, seed + 60, .8), z = (x + y) % 2 ? .18 : 0; if (n > .7 + z){ g.fillStyle = T.c(col, -.10); g.fillRect(x, y, 1, 1); } else if (n < -.8 - z){ g.fillStyle = T.c(col, .09); g.fillRect(x, y, 1, 1); } }
  }
  if (wood) for (x = 0; x < w * 3; x++){ var px = Math.floor(r() * w), d = r(); y = top[px] + Math.floor(d * d * (SHORE * u - top[px])); g.fillStyle = T.c(wood, r() * .24 - .16); g.fillRect(px, y, 1 + (r() * u | 0), 1 + (r() * u | 0)); }
}
var WARM = ["#ffe0a0", "#ffd080", "#fff0cc", "#dfeaff", "#ffc060"];
/* one building: a wide face in the light, a narrow one in the shade, floors, windows and what stands on the roof */
function tower(g, T, u, x, w, h, kind, seed, lit, low){
  var r = rng(seed), y1 = Math.round((low || SHORE) * u), W = Math.max(5, Math.round(w * u)), X = Math.round(x * u), col = { stone:["#b9ab98", "#a89a8a", "#c4b9a8"], brick:["#94705f", "#87695c"], glass:["#7f98aa", "#6f8b9e", "#8aa0ac"], dark:["#566a7a", "#4e606e"], white:["#ccccc6", "#bfc2c0"] }[kind]; col = col[r() * col.length | 0];
  var gx = Math.max(3, Math.round(1.9 * u)), gy = Math.max(3, Math.round(2.5 * u)), steps = kind === "stone" && h > 45 ? 3 : h > 60 && r() < .5 ? 2 : 1, i, y, q, a = 0, busy = .16 + r() * .34;
  for (i = 0; i < steps; i++){
    var sw = Math.round(W * (1 - i * .24)), sx = X + ((W - sw) >> 1), y0 = y1 - Math.round(h * u * (steps === 1 ? 1 : [.62, .85, 1][steps === 2 ? i * 2 : i])), hh = y1 - a - y0, split = Math.round(sw * .66), glass = kind === "glass" || kind === "dark";
    g.fillStyle = T.c(col, .05); g.fillRect(sx, y0, split, hh); g.fillStyle = T.c(col, -.24); g.fillRect(sx + split, y0, sw - split, hh);
    g.fillStyle = T.c(col, .30); g.fillRect(sx, y0, split, 1); g.fillRect(sx, y0, 1, hh); g.fillStyle = T.c(col, -.10); g.fillRect(sx + split, y0, sw - split, 1);
    for (y = y0 + gy - 1; y < y1 - a - 2; y += gy){
      var full = r() < .05, up = (y - y0) / hh;
      if (glass){                                       /* glass mirrors the sky: paler high up and in slow bands */
        var m = (1 - up) * .20 + ridge(y / u * 9 + seed * 77, 5, .05); g.fillStyle = T.c(col, m); g.fillRect(sx + 1, y, split - 1, gy - 1); g.fillStyle = T.c(col, m * .5 - .26); g.fillRect(sx + split, y, sw - split, gy - 1); g.fillStyle = T.c(col, -.20); g.fillRect(sx + 1, y + gy - 1, split - 1, 1); }
      for (q = gx - 2; q < sw - 1; q += gx){ var side = q >= split, on = lit && (full || r() < busy * (side ? .8 : 1)); if (!on && glass){ if (r() < .10){ g.fillStyle = T.c(col, side ? -.34 : -.12); g.fillRect(sx + q, y, gx - 1, gy - 1); } continue; }
        g.fillStyle = on ? T.e(WARM[r() * 5 | 0], .55 + r() * .4) : T.c("#4e5d69", (side ? -.22 : 0) + r() * .16 - .06); g.fillRect(sx + q, y, Math.max(1, gx - 2), Math.max(1, gy - 2)); }
    }
    a = y1 - y0;
  }
  var ty = y1 - Math.round(h * u), tw = Math.round(W * (1 - (steps - 1) * .24)), tx = X + ((W - tw) >> 1);
  g.fillStyle = T.c(col, -.16); g.fillRect(tx + Math.round(tw * .2), ty - Math.round(2 * u), Math.round(tw * .34), Math.round(2 * u)); g.fillStyle = T.c(col, -.32); g.fillRect(tx + Math.round(tw * .54), ty - Math.round(2 * u), Math.round(tw * .14), Math.round(2 * u));
  if (h > 58){ var mh = Math.round((7 + r() * 12) * u), mx = tx + Math.round(tw * .4); g.fillStyle = T.c("#7b858c"); g.fillRect(mx, ty - mh, 1, mh); g.fillRect(mx - 1, ty - Math.round(mh * .45), 3, Math.round(mh * .45)); return [mx, ty - mh]; }
}
/* the far shore: mountains, wooded hills, the city, the harbor front and the bridge. Returns what blinks at night */
var beacons = [];
function shore(g, w, u, E){
  var T0 = E.T[0], T1 = E.T[1], T2 = E.T[2], lit = E.G.lit > .35, r = rng(7), i, x, b; beacons = [];
  hills(g, w, u, T0, "#8798a4", 76, 15, 3); hills(g, w, u, T0, "#72877c", 97, 10, 12, "#5f7664"); hills(g, w, u, T1, "#6d8462", 113, 7, 21, "#56704e");
  /* houses up the slopes, and streets of low blocks along the water */
  for (i = 0; i < 260; i++){ x = r() * LONG; var hy = 121 - r() * r() * 17; tower(g, T1, u, x, 2 + r() * 2.4, 2 + r() * 2, r() < .6 ? "white" : "brick", i + 900, lit && r() < .5, hy); g.fillStyle = T1.c("#9a6a56", r() * .2 - .1); g.fillRect(Math.round(x * u), Math.round((hy - 4) * u), Math.round(3 * u), 1); }
  var kinds = ["stone", "glass", "brick", "white", "dark", "glass", "stone"], place = function(n, seed, T, tall, wide){ r = rng(seed); for (var j = 0; j < n; j++){ var p = (j + .5 + (r() - .5) * .9) / n * LONG, d = Math.exp(-Math.pow((p - 560) / 135, 2)) + .55 * Math.exp(-Math.pow((p - 1230) / 85, 2)), hh = tall * (.10 + d * (.35 + r() * .65)); if (d < .04 && r() < .5 || p > 745 && p < 1090) continue; b = tower(g, T, u, p, wide * (.7 + r() * .7), hh, kinds[r() * 7 | 0], seed * 50 + j, lit); if (b) beacons.push(b); } };
  place(66, 4, T0, 100, 14); place(74, 9, T1, 78, 15); place(104, 15, T2, 27, 12);
  /* the bridge: two towers, hanging cables, thin hangers, a deck with a truss under it */
  var bx = [772, 850, 1000, 1078], dk = 109, top = 72, red = "#a1523f", c = function(x, y, a, h, s, t){ g.fillStyle = (t || T1).c(red, s); g.fillRect(Math.round(x * u), Math.round(y * u), Math.max(1, Math.round(a * u)), Math.max(1, Math.round(h * u))); };
  for (x = 745; x < 1105; x += 1 / u){ var cy = x < bx[1] ? top + (dk - top) * Math.pow((bx[1] - x) / (bx[1] - 748), 1.25) : x > bx[2] ? top + (dk - top) * Math.pow((x - bx[2]) / (1102 - bx[2]), 1.25) : dk - 3 - (dk - 3 - top) * Math.pow((x - 925) / 75, 2); c(x, cy, .5, .9, .02); if (Math.round(x * u) % Math.round(5 * u) === 0 && cy < dk) c(x, cy, .1, dk - cy, -.02); if (lit && Math.round(x * u) % Math.round(5 * u) === 0){ g.fillStyle = T1.e("#ffe2a4", .95); g.fillRect(Math.round(x * u), Math.round(cy * u), 1, 1); } }
  c(740, dk, 370, 1.3, .10); c(740, dk + 1.3, 370, 1.5, -.28); for (x = 742; x < 1108; x += 4) c(x, dk + 2.6, 2, .5, -.2);
  [bx[1], bx[2]].forEach(function(X){ c(X - 2.6, top - 2, 1.7, SHORE - top + 5, .10); c(X + 1, top - 2, 1.7, SHORE - top + 5, -.18); [top + 1, top + 13, top + 25, dk + 5].forEach(function(y){ c(X - 2.6, y, 5.3, 1.6, -.04); }); g.fillStyle = T1.c("#9b958a"); g.fillRect(Math.round((X - 5) * u), Math.round((SHORE - 1) * u), Math.round(10 * u), Math.round(3 * u)); beacons.push([Math.round(X * u), Math.round((top - 3) * u)]); }); [bx[0], bx[3]].forEach(function(X){ g.fillStyle = T1.c("#a39c90", -.1); g.fillRect(Math.round((X - 2) * u), Math.round((dk + 2) * u), Math.round(4 * u), Math.round((SHORE - dk) * u)); });
  /* quay wall and trees at the waterside, open under the bridge */
  for (x = 0; x < LONG; x += .7){ if (x > 775 && x < 1075) continue; r = rng(x + 3); var th = 1.6 + r() * 2.6; g.fillStyle = T2.c("#58704c", r() * .26 - .16); g.fillRect(Math.round(x * u), Math.round((SHORE - 1 - th) * u), Math.ceil(1.7 * u), Math.ceil(th * u)); }
  g.fillStyle = T2.c("#9a948a"); g.fillRect(0, Math.round((SHORE - 1.4) * u), Math.round(775 * u), Math.round(1.8 * u)); g.fillRect(Math.round(1075 * u), Math.round((SHORE - 1.4) * u), w, Math.round(1.8 * u));
  if (lit) for (x = 6; x < LONG; x += 11){ if (x > 775 && x < 1075) continue; g.fillStyle = T2.e("#ffd28a"); g.fillRect(Math.round(x * u), Math.round((SHORE - 4) * u), 1, 1); }
}
/* the low wall along the promenade, with a steel handrail; one piece of it, 24 units long */
function wall(g, w, h, u, E){
  var T = E.T[4], s = "#b9b2a5", R = function(x, y, a, b, c, d){ g.fillStyle = T.c(c, d); g.fillRect(Math.round(x * u), Math.round(y * u), Math.max(1, Math.round(a * u)), Math.max(1, Math.round(b * u))); }, i, r = rng(5);
  R(0, 9, 24, 13, s, -.06); for (i = 0; i < 70; i++) R(r() * 24, 10 + r() * 11, .5, .5, s, r() * .2 - .16); R(0, 8, 24, 1.6, s, .20); R(0, 9.6, 24, .6, s, -.30); R(0, 15, 24, .4, s, -.2); for (i = 0; i < 4; i++) R(i * 6 + 2, i % 2 ? 10 : 15, .4, 5, s, -.2); R(0, 20.6, 24, 1.4, s, -.36);
  R(0, 1.2, 24, 1, "#aeb8be", .22); R(0, 2.2, 24, .5, "#8a959c", -.25); R(0, 4.8, 24, .6, "#98a3aa", 0); R(3, 1.2, 1, 7, "#98a3aa", .1); R(4, 1.2, .5, 7, "#707b82", -.2); R(15, 1.2, 1, 7, "#98a3aa", .1); R(16, 1.2, .5, 7, "#707b82", -.2);
}
function draw(c, E, V, P){
  var VW = E.VW, top = E.top, up = V.VH > V.VW, u = top / 170 * (up ? .62 : 1), lift = Math.round(top - 170 * u), now = still ? 0 : V.now, lit = E.G.lit > .35, id = [Math.round(top), up, E.cond, S.season].join(), y0 = Math.round(SHORE * u) + lift, i, x, y;
  P.sky(c, E, V);
  var w = Math.round(LONG * u), city = layer("city", id, w, Math.round((SHORE + 3) * u), function(g){ shore(g, w, u, E); }), off = (V.scroll - (from0 === null ? from0 = V.scroll : from0)) * .035 + 560 * u - VW * (up ? .5 : .60), each = function(f){ for (var i = Math.floor(off / w); i * w - off < VW; i++) f(Math.round(i * w - off)); };
  each(function(X){ c.drawImage(city, X, lift); });
  /* the bay: its color, the shore upside down in it, broken up by waves that never stand still */
  var T = E.T[2], h = top - y0, sea = layer("sea", id, 1, h, function(g){ for (var y = 0; y < h; y++){ g.fillStyle = E.T[y / h < .3 ? 1 : 2].c("#4f7f92", .16 - y / h * .30); g.fillRect(0, y, 1, 1); } }); c.drawImage(sea, 0, y0, VW, h);
  var st = Math.max(1, Math.round(u)); c.globalAlpha = lit ? .62 : .34; each(function(X){ for (var y = 0; y < h; y += st){ var sy = Math.round(SHORE * u) - 2 - y * 2.1; if (sy < 1) break; c.drawImage(city, 0, sy, w, st, X + Math.round((Math.sin(now * 1.7 + y * .55) + Math.sin(now * 2.9 + y * .23) * .7) * (.3 + y / h * 1.7) * u), y0 + y, w, st); } }); c.globalAlpha = 1;
  for (i = 0; i < 170; i++){ var d = hash(i), q = now * (.25 + hash(i + 9) * .35) + hash(i + 5), life = q % 1, seat = Math.floor(q); y = Math.round(y0 + 1 + d * d * (h - 2)); x = ((hash(i * 3 + seat * 7) * (VW + 80) - (V.scroll * (.035 + d * .10)) % (VW + 80)) + (VW + 80)) % (VW + 80) - 40; c.globalAlpha = Math.sin(life * Math.PI) * (.25 + d * .35); c.fillStyle = i % 3 ? T.c("#4f7f92", -.30) : lit ? T.e("#9fb6e0", .8) : T.c("#dfe9ea", .2); c.fillRect(Math.round(x), y, Math.round((3 + d * 13) * u), st); } c.globalAlpha = 1;
  /* sailing boats, slowly on their way */
  [[.25, 131, 1, 5], [.62, 126, 2, -3], [.9, 138, 0, 4]].forEach(function(b, j){ var o = P.get(E, P.P.boat, j === 1 ? 0 : 1, b[2]); if (!o) return; var W = VW + 260, X = ((b[0] * W + now * b[3] * u - V.scroll * .06) % W + W) % W - 130; var z = 15 * u / o.h * (j === 1 ? .7 : 1.25); c.drawImage(o.cv, Math.round(X - o.ax * z), Math.round(b[1] * u - o.ay * z) + lift + Math.round(Math.sin(now * 1.4 + j * 2) * .8), Math.round(o.w * z), Math.round(o.h * z)); });
  if (lit) each(function(X){ beacons.forEach(function(b, j){ if ((now * .7 + j * .31) % 1 < .55) return; c.fillStyle = "#ff5a44"; c.fillRect(X + b[0] - 1, b[1] + lift - 1, st + 1, st + 1); });       /* red lamps on the masts, cars on the bridge */
    for (var n = 0; n < 22; n++){ var dir = n % 2 ? 1 : -1, p = ((hash(n) * 360 + dir * now * (5 + n % 4)) % 360 + 360) % 360; c.fillStyle = dir > 0 ? "#ffedc4" : "#ff6a50"; c.fillRect(X + Math.round((745 + p) * u), Math.round((dir > 0 ? 108 : 107) * u) + lift, st, 1); } });
  c.save(); c.beginPath(); c.rect(-9, top, VW + 18, V.VH); c.clip(); P.road(c, E, V); c.restore();
  /* the promenade moves exactly with the road: trees, lamps and benches of the coast map, then the wall */
  var k = top / 170 * (up ? .62 : 1), ww = Math.round(24 * k), wh = Math.round(22 * k), rail = layer("wall", id, ww, wh, function(g){ wall(g, ww, wh, k, E); }), base = top - Math.round(5 * k), step = 15 * E.ppm;
  for (i = Math.floor((V.off - 200) / step); i * step < V.off + VW + 200; i++){ var o = P.get(E, i % 2 ? P.P.palm : P.P.lamp, 4, Math.abs(i * 7) % (i % 2 ? 5 : 1)); if (o) P.put(c, o, Math.round(i * step - V.off), base); }
  for (i = Math.floor(V.off / ww); (x = i * ww - V.off) < VW; i++) c.drawImage(rail, x, top - wh);
  return true;
}

/* ---- from the start screen into the menu: the car storms in and brakes, the camera pulls back, and every part of the menu lands ---- */
var from = -9, secs = function(){ return performance.now() / 1000; }, H = $("uiHome");
var shine = document.createElement("i"); shine.className = "hsShine"; $("uiDrive").appendChild(shine);
var fl = document.createElement("div"); fl.id = "hsFlash"; fl.innerHTML = new Array(19).join("<i></i>"); H.parentNode.appendChild(fl);
var OUT = "cubic-bezier(.16,1,.3,1)", BACK = "cubic-bezier(.3,1.7,.5,1)";
function go(e, k, ms, wait, ease){ return e && e.animate(k, { duration:ms, delay:wait, easing:ease || OUT, fill:"backwards" }); }
/* sparks fly out of a point of the page */
function sparks(e, wait){ if (!e) return; var x = e.offsetLeft + e.offsetWidth * .5, y = e.offsetTop + e.offsetHeight * .6, l = fl.children; fl.style.display = "block"; for (var i = 0; i < l.length; i++){ var a = i / l.length * 360 + hash(i) * 18, d = 70 + hash(i + 5) * 110; l[i].style.left = x + "px"; l[i].style.top = y + "px"; go(l[i], [{ transform:"rotate(" + a + "deg) translateX(20px) scaleX(.2)", opacity:0 }, { opacity:1, offset:.12 }, { transform:"rotate(" + a + "deg) translateX(" + d + "px) scaleX(1)", opacity:1, offset:.5 }, { transform:"rotate(" + a + "deg) translateX(" + d * 1.35 + "px) scaleX(0)", opacity:0 }], 520, wait, "ease-out"); } setTimeout(function(){ fl.style.display = "none"; }, wait + 540); }
function enter(){
  if (still || !body.classList.contains("ui-home")) return false; from = secs();
  if (window.HOMEFX && HOMEFX.arrive) HOMEFX.arrive(.22);
  setTimeout(function(){ if (window.sfx && S.sound) sfx("car_in", { rate:1.25 }); }, 230);
  go($("road") || document.querySelector("canvas"), [{ transform:"scale(1.32)", transformOrigin:"62% 62%" }, { transform:"scale(1)", transformOrigin:"62% 62%" }], 1150, 0, "cubic-bezier(.2,.8,.2,1)");
  var lg = $("hdLogo"); go(lg, [{ opacity:0, transform:"scale(3.2) rotate(-7deg)" }, { opacity:1, transform:"scale(.93)", offset:.62 }, { transform:"scale(1.05)", offset:.8 }, { opacity:1, transform:"none" }], 460, 380, "cubic-bezier(.5,0,.6,1)"); sparks(lg, 660);
  go(H, [{ transform:"none" }, { transform:"translate(3px,-4px)" }, { transform:"translate(-3px,3px)" }, { transform:"translate(1px,-1px)" }, { transform:"none" }], 200, 670, "linear");
  go($("hcCard"), [{ opacity:0, transform:"translateX(-110%)" }, { opacity:1, transform:"none" }], 520, 620); if (window.HOMEFX) setTimeout(HOMEFX.info, 640);
  [].slice.call($("mHome").children).forEach(function(e, i){ go(e, [{ opacity:0, transform:"translateY(110px)" }, { opacity:1, transform:"none" }], 480, 700 + i * 65, BACK); var p = e.querySelector(".pi"); go(p, [{ transform:"scale(.2) rotate(-25deg)" }, { transform:"none" }], 460, 830 + i * 65, BACK); });
  go($("uiDrive"), [{ opacity:0, transform:"translateX(120%)" }, { opacity:1, transform:"none" }], 520, 1000);
  [$("mSet"), $("uiHomeCash")].forEach(function(e, i){ go(e, [{ opacity:0, transform:"translateY(-90px)" }, { opacity:1, transform:"none" }], 420, 820 + i * 70, BACK); });
  return true;
}
window.HOMESCENE = { draw:draw, enter:enter,
  /* the road rushes past while the car arrives, then settles (98-home asks for it) */
  rush:function(){ var t = secs() - from; return t < 1.5 ? 12 + 46 * Math.pow(1 - t / 1.5, 2) : 0; } };
})();
