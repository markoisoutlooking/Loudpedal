
(function(){
"use strict";
var $ = function(i){ return document.getElementById(i); }, W = 328, H = 80, K = 2;          /* 30 dash pixels wider than the dials on each side, at twice the detail */
/* pictures on a 24 grid; "cut" is taken out again */
var PIC = {
  cel:{ f:"M7 5h8v2h-2v2h3l2 2h1V9h3v9h-3v-2h-1l-3 3H9l-3-3H4v2H2V9h2v3h2V9h3V7H7z", cut:"M13 10l-4 4h2.500l-1.500 3 4.500-4.200H12z" },
  oil:{ f:"M1 8l4 1.500 2-1.500h2V6H7V4h7v2h-2v2h2l1.500 1.500L22 7l1 1.500L15 18H5v-6L1 10z M21.500 12c1.400 2.200 2 3.200 0 4.200-2-1-1.400-2 0-4.200z", cut:"M7 11.500v4h6.500l2-3.500-2.500-0.500z" },
  temp:{ f:"M10 2h4v2h4v2h-4v1.500h4v2h-4V13a4 4 0 1 1-4 0z M1 19.500q2-2 4 0t3 0v2.500q-1.500 1-3.500 0T1 22z M16 19.500q2-2 4 0t3 0V22q-1.500 1-3.500 0T16 22z" },
  batt:{ f:"M2 7h3V4h5v3h4V4h5v3h3v13H2z", cut:"M5 12h5v2H5z M14 12h5v2h-5z M15.500 10.500h2v5h-2z" },
  brake:{ f:"M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16z M4 4.500l1.500 1.300a9.500 9.500 0 0 0 0 12.400L4 19.500A11.500 11.500 0 0 1 4 4.500z M20 4.500a11.500 11.500 0 0 1 0 15l-1.500-1.300a9.500 9.500 0 0 0 0-12.400z", cut:"M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z", f2:"M11 7.500h2.200v5.500H11z M11 14.500h2.200v2.200H11z" },
  tire:{ f:"M5 3h2.500c-3 5-3 9 0 13h9c3-4 3-8 0-13H19c4 5 3.500 10 0.500 14v3h-15v-3C1.500 13 1 8 5 3z M10.900 4h2.300v7h-2.300z M10.900 12.500h2.300v2.200h-2.300z", cut:"M7 18h1.500v2H7z M11.200 18h1.500v2h-1.500z M15.500 18H17v2h-1.500z" },
  fuel:{ f:"M4 3h10v8h2.500v6.500c0 1.300 1.700 1.300 1.700 0V10L15.500 7l1.200-1.300L20.500 9.500v8.500c0 3.800-6 3.800-6 0v-5H14v8H4z", cut:"M6 5h6v5H6z" },
  lights:{ f:"M13 4c11 0 11 16 0 16-3-4-3-12 0-16z M1 5l8-1v2L1 7z M1 11h7v2H1z M1 17l8 1v2l-8-1z", cut:"M14 6.500c6 0.500 6 10.500 0 11-1.500-3-1.500-8 0-11z" },
  car:{ f:"M6 5h12l2.500 5.500H22v7h-2V20h-4v-2.500H8V20H4v-2.500H2v-7h1.500z", cut:"M7.500 7h9l1.500 3.500H6z M4 12.500h4v2H4z M16 12.500h4v2h-4z" },
  person:{ f:"M12 2a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z M10 8h4.500l4 4-1.500 1.500-3-2.500v3l3.500 7h-2.700L12 16l-2.500 5.500H7L10 14v-3l-2.500 3.500L6 13z" },
  curve:{ f:"M6 22V13q0-6 6-6h3V3l7 6-7 6v-4h-3q-2 0-2 3v8z" }, bang:{ f:"M10 3h4.500l-0.700 11h-3z M10.300 16.500h3.800V21h-3.800z" },
  hole:{ f:"M1 13h6v2h1.500v4h7v-4H17v-2h6v3h-3v6H4v-6H1z M12 2.500a5 5 0 1 1 0 10 5 5 0 0 1 0-10z", cut:"M12 5.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" },
  turn:{ f:"M10 3v5h12v8H10v5L1 12z" }
};
var TELL = { cel:"tellCel", oil:"tellOil", temp:"tellTemp", batt:"tellBatt", brake:"tellBrake", tire:"tellTire", fuel:"tellFuel", lights:"tellLights" }, IDS = Object.keys(TELL);
var AMB = "#ffb52e", RED = "#ff4335", GRN = "#43e07b", YEL = "#ffd21f", made = {};
/* a picture turned into hard pixels, n wide, in one colour */
function pic(id, n, col, flip){
  var key = [id, n, col, flip].join(); if (made[key]) return made[key];
  var a = document.createElement("canvas"); a.width = a.height = n; var c = a.getContext("2d"), p = PIC[id]; c.scale(n / 24, n / 24); if (flip){ c.translate(24, 0); c.scale(-1, 1); }
  c.fillStyle = "#fff"; c.fill(new Path2D(p.f)); if (p.cut){ c.globalCompositeOperation = "destination-out"; c.fill(new Path2D(p.cut)); c.globalCompositeOperation = "source-over"; } if (p.f2) c.fill(new Path2D(p.f2));
  var d = c.getImageData(0, 0, n, n), q = d.data, r = parseInt(col.substr(1, 2), 16), g = parseInt(col.substr(3, 2), 16), b = parseInt(col.substr(5, 2), 16);
  for (var i = 0; i < q.length; i += 4){ var on = q[i + 3] > 115, up = on && (i < n * 4 || q[i - n * 4 + 3] < 1), k = up ? 50 : 0; q[i] = Math.min(255, r + k); q[i + 1] = Math.min(255, g + k); q[i + 2] = Math.min(255, b + k); q[i + 3] = on ? 255 : 0; }
  c.putImageData(d, 0, 0); return made[key] = a;
}
var cv = document.createElement("canvas"); cv.id = "rlWarn"; cv.width = W * K; cv.height = H * K; cv.setAttribute("aria-hidden", "true"); document.body.appendChild(cv); var c = cv.getContext("2d");
var isOn = function(i){ var e = $(i); return !!e && /\bon\b/.test(e.className); };
function glow(x, y, r){ var g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, YEL + "66"); g.addColorStop(1, YEL + "00"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function skew(x, y, w, h, col){ c.fillStyle = col; for (var j = 0; j < h; j++) c.fillRect(Math.round(x + (h - j) * .16), y + j, w, 1); }
/* turn arrows: three chevrons that run outward, beside the dash, or in its corners when the screen is narrow */
function arrows(q, out, on, step){
  [-1, 1].forEach(function(d, k){
    var s = out ? 1 : .42, x = out ? (d < 0 ? 26 : W - 26) * K : (30 + q.al[k]) * K, y = (out ? 26 : q.lay === "screen" ? 9 : 7) * K, h = Math.round(17 * s), th = Math.max(2, Math.round(9 * s));
    for (var i = 0; i < 3; i++){ var lit = on[k] && step >= i; if (lit && out) glow(x + d * i * 14, y, 26); c.fillStyle = lit ? ["#d9a400","#ffc81a","#ffe45c"][i] : out ? "#15171dcc" : "#262b33";
      for (var j = -h; j <= h; j++) c.fillRect(Math.round(x + d * (i * 14 * s + (h - Math.abs(j)) * .6) - (d < 0 ? th : 0)), Math.round(y + j), th, 1); }
  });
}
/* lamps: a lit one is a slanted colour tile */
function lamps(q, st){
  var x0 = (30 + q.x) * K - 4, y0 = (q.lay === "screen" ? 65 : 41) * K;
  IDS.forEach(function(id, i){ var x = x0 + 22 * i, on = st[id]; skew(x, y0, 20, 22, on || "#20242c"); if (on) skew(x, y0 + 20, 20, 2, "#ffffff"); c.drawImage(pic(id, 17, on ? "#0d0f13" : "#444b57"), x + 3, y0 + 2); });
}
var since = 0, was = false, key = "", ban = "";
function banner(now){
  var h = window.__hazard, w = $("warnX"); if (!h || !w || !w.classList.contains("on")){ ban = ""; return; }
  var step = Math.floor(now / 110) % 6, k = [h.label, h.level, h.dir, step].join(); if (k === ban) return; ban = k;
  var a = w.querySelectorAll("canvas"), x = a[0].getContext("2d"), y = a[1].getContext("2d"), t = h.label, id = h.bend ? "curve" : /pothole|rough/i.test(t) ? "hole" : /person|sheep/i.test(t) ? (/person/i.test(t) ? "person" : "bang") : /car\b|truck|police|rival|racer/i.test(t) ? "car" : "bang", i, j;
  x.clearRect(0, 0, 24, 24); x.drawImage(pic(id, 24, h.level === 3 ? "#ffffff" : "#15130a", h.bend && /left/i.test(t)), 0, 0); y.clearRect(0, 0, 48, 24);
  if (!h.dir){ y.fillStyle = step % 3 ? RED : "#7a1f18"; for (i = 0; i < 3; i++) y.fillRect(6 + i * 13, 6, 9, 12); return; }
  for (i = 0; i < 3; i++){ y.fillStyle = step >= i && step < i + 4 ? YEL : "#4a4632"; for (j = -10; j <= 10; j++){ var u = 3 + i * 14 + (10 - Math.abs(j)) * .6; y.fillRect(Math.round(h.dir > 0 ? u : 48 - u - 6), 12 + j, 6, 1); } }
}
function frame(now){
  requestAnimationFrame(frame); if (document.body.classList.contains("ui-home")) return; banner(now);
  var q = window.__rlWarn; if (!q || !document.body.classList.contains("rl-dials")) return;
  var l = isOn("tellLeft"), r = isOn("tellRight"), st = {}, step; if ((l || r) && !was) since = now; was = l || r; step = Math.floor((now - since) / 85);
  IDS.forEach(function(id){ var e = $(TELL[id]), on = isOn(TELL[id]), cls = e ? e.className : ""; if (id === "cel" && /flash/.test(cls) && Math.floor(now / 250) % 2) on = false; if (on) st[id] = /red|flash/.test(cls) ? RED : /green/.test(cls) ? GRN : AMB; else if (q.bulb) st[id] = AMB; });
  var k = (parseFloat($("rlDash").style.width) || 402) / 268, out = !document.body.classList.contains("rl-cock") && W * k < (document.body.classList.contains("rot") ? innerHeight : innerWidth) - 380;
  var now2 = [q.lay, q.x, k, out, l, r, was ? Math.min(step, 3) : 0, IDS.map(function(i){ return st[i]; })].join(); if (now2 === key) return; key = now2;
  cv.style.width = W * k + "px"; cv.style.height = H * k + "px"; c.clearRect(0, 0, W * K, H * K); arrows(q, out, [l, r], step); lamps(q, st);
}
requestAnimationFrame(frame);

/* ---- cars about to appear: a marker in each lane at the right edge of the road (called from 62).
   near: 0 far away, 1 about to appear. In your lane it turns amber, orange, then red, and the lane lights up ---- */
/* the lower lanes run behind the brake and gas pedals: there the marker sits just left of them */
var ped = { at:-9, x:1, y:1 };
function pedals(){
  var t = performance.now(); if (t - ped.at < 400) return ped; ped.at = t; var rot = document.body.classList.contains("rot"), w = rot ? innerHeight : innerWidth, h = rot ? innerWidth : innerHeight; ped.x = ped.y = 1;
  ["pedalBrake","pedalGas"].forEach(function(i){ var e = $(i), b = e && e.getBoundingClientRect(); if (!b || !b.width) return; ped.x = Math.min(ped.x, (rot ? b.top : b.left) / w); ped.y = Math.min(ped.y, (rot ? innerWidth - b.right : b.top) / h); }); return ped;
}
window.pxLaneArt = function(c, by, lanes, FULL, yAt, lanePx){
  var now = performance.now() / 1000, pd = pedals(), VH = FULL * road.clientHeight / road.clientWidth; c.save(); c.imageSmoothingEnabled = false; c.textBaseline = "middle";
  by.forEach(function(h, li){
    var y = yAt(li) - 1, low = y + 11 > pd.y * VH && pd.x > .5, VW = low ? Math.round(pd.x * FULL) - 4 : FULL, mine = Math.abs(lanes[li] - S.lat) < .42, near = clamp((6.5 - h.ttc) / 5, 0, 1), hot = mine && near > .72, flash = hot && now * 5 % 1 > .6;
    var txt = String(Math.round(S.units === "mph" ? h.gap * 3.28 : h.gap)), icon = /person/i.test(h.label) ? "person" : /pothole/i.test(h.label) ? "hole" : /car\b|truck|police|rival|racer/i.test(h.label) ? "car" : "bang", col = hot ? RED : mine ? (near > .4 ? "#ff8a1f" : AMB) : "#2b303a", ink = hot || !mine ? "#ffffff" : "#15130a", i, j;
    if (mine){ var len = 40 + 120 * near; for (i = 0; i < 12; i++){ c.globalAlpha = (hot ? .5 : .32) * near * (1 - i / 12); c.fillStyle = col; c.fillRect(VW - len * (i + 1) / 12, y - lanePx * .42, len / 12, lanePx * .84); } }
    c.globalAlpha = mine ? 1 : .6 + .35 * near;
    var n = Math.round(13 + 5 * near), hh = Math.round(16 + 6 * near), cnt = mine ? 1 + Math.round(2 * near) : 1; c.font = "800 " + (11 + 4 * near) + "px 'Barlow Game', sans-serif"; var w = n + Math.ceil(c.measureText(txt).width) + 14, x = VW - w;
    var tile = function(x, w, q){ c.fillStyle = q; for (var j = 0; j < hh; j++) c.fillRect(Math.round(x + (hh - j) * .16), Math.round(y - hh / 2) + j, w, 1); };
    tile(x - 3, low ? w + 1 : 60, flash ? "#ffffff" : "#15171d"); tile(x - 1, low ? w - 3 : 60, col); c.drawImage(pic(icon, n * 2, ink), x + 5, Math.round(y - n / 2), n, n); c.fillStyle = ink; c.fillText(txt, x + n + 8, y + 1);
    for (i = 0; i < cnt; i++){ var lit = !mine || Math.floor(now * (5 + 6 * near)) % (cnt + 1) !== cnt - 1 - i, k = Math.round(hh * .36), cx = x - 8 - i * 8; c.fillStyle = !mine ? "#c3c7d0" : lit ? col : "#15171dcc"; for (j = -k; j <= k; j++) c.fillRect(cx - (k - Math.abs(j)) * .6 + 2, Math.round(y) + j, 5, 1); }
  });
  c.restore();
};
})();
