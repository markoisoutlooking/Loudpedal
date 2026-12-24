
/* =====================================================================
   THE SHOP AS A PLACE. SHOP_ART draws the smooth things for the garage
   (96i): the engine on its stand, and what stands in the shop room.
   Everything here works in CSS pixels on one canvas.
   ===================================================================== */
window.SHOP_ART = (function(){
"use strict";
var fine = 1, shelf = null, beat = 0, RED = "#c22d25", YEL = "#ffd21f", box = null, view = null, c = null, K = null;
/* the running engine on a canvas of its own, with nothing behind it */
function engine(host, w, h){
  if (!box){ box = document.createElement("canvas"); box.style.cssText = "position:absolute;left:-4000px;top:0;visibility:hidden"; view = { cv:box, bare:true, fill:true }; }
  if (box.parentNode !== host) host.appendChild(box); var W = Math.round(w) + "px", H = Math.round(h) + "px"; if (box.style.width !== W) box.style.width = W; if (box.style.height !== H) box.style.height = H;
  view.demo = !S.engBlown; drawEngineBay(view); return view.areas || {};
}
function start(cv){
  var w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, window.devicePixelRatio || 1) * fine, W = Math.round(w * d), H = Math.round(h * d); if (!w) return null;
  if (cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; } if (c !== cv.getContext("2d")){ c = cv.getContext("2d"); K = engKit(c); }
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); return { w:w, h:h };
}
function glow(x, y, r, a){ var g = c.createRadialGradient(x, y, 4, x, y, r); g.addColorStop(0, "rgba(255,232,185," + a + ")"); g.addColorStop(1, "rgba(255,232,185,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
/* a red stand on casters; the engine hangs in it */
function rig(x, y, w, h){
  var fy = y + h - 10, t = Math.max(5, w * .022), a = x + w * .24, b = x + w * .75;
  c.fillStyle = "rgba(4,6,10,.45)"; c.beginPath(); c.ellipse(x + w / 2, y + h - 2, w * .44, 6, 0, 0, 7); c.fill();
  K.tube([[a, fy], [a, y + h * .66]], t, RED); K.tube([[b, fy], [b, y + h * .66]], t, RED); K.tube([[x + w * .10, fy], [x + w * .90, fy]], t * .9, RED); K.barH(a - t, y + h * .845, b - a + t * 2, t * .9, RED, 1);
  [.12, .5, .88].forEach(function(k){ K.wheel(x + w * k, y + h - 4, t * .62, 4, "#3a414b"); });
}
/* what comes out of the pipe tells what is wrong inside */
function smoke(x, y, s, t){
  if (eng().electric) return; var p = ENGINE_PARTS.state(), col = p.pistons > .3 ? "130,160,225" : p.gasket > .4 || p.cooling ? "235,240,245" : p.plugs > .5 || S.engBlown ? "44,46,52" : S.engDmg > 20 ? "140,144,152" : null; if (!col) return;
  for (var i = 0; i < 10; i++){ var q = (t * .35 + i / 10) % 1; c.fillStyle = "rgba(" + col + "," + .26 * (1 - q) + ")"; c.beginPath(); c.arc(x + q * 34 * s + Math.sin(i * 5 + t) * 6 * s, y - q * 44 * s, (4 + q * 17) * s, 0, 7); c.fill(); }
}
/* one part, about 120 wide around x, y */
function part(id, bad, x, y, s, t){ c.save(); c.translate(x, y); c.scale(s, s); if (id === "engine") PART_ART.item(K, "engine", eng().id, t); else ENGINE_ART.part(K, id, bad, t, eng()); c.restore(); }

/* ---------- the engine stand. tags: [{ id, bad, x, y, on }], where each tag's line starts.
   fx: { sel, since: the picked part and when, fixed, fixedAt: a part just made new } ---------- */
function stand(cv, host, r, tags, t, tone, fx){
  var f = start(cv); if (!f) return {}; var h = r.h * .86, a = engine(host, r.w, h), hang = Math.sin(t * .9) * .6; fx = fx || {}; glow(r.x + r.w / 2, r.y + r.h * .42, Math.max(r.w, r.h) * .62, .26);
  /* the hoist that holds it: two chains from the ceiling */
  [.36, .66].forEach(function(k, n){ var X = r.x + r.w * k, y0 = -4, y1 = r.y + h * .10; for (var y = y0, i = 0; y < y1; y += 7, i++){ c.beginPath(); c.ellipse(X + hang * (y1 - y) / 80, y + 3.5, i % 2 ? 1.1 : 2.6, 4.6, 0, 0, 7); c.lineWidth = 1.5; c.strokeStyle = i % 2 ? "#6d7783" : "#aab4c0"; c.stroke(); } if (!n) return; });
  K.barH(r.x + r.w * .31, r.y + h * .075, r.w * .40, 6, "#f2b91e", 1); rig(r.x, r.y, r.w, r.h); c.drawImage(box, r.x, r.y, r.w, h); smoke(r.x + r.w * .93, r.y + r.h * .55, r.w / 440, t);
  /* the red stand shines back from the floor */
  c.save(); c.globalAlpha = .16; c.beginPath(); c.rect(r.x, r.y + r.h, r.w, 60); c.clip(); c.translate(0, (r.y + r.h) * 2 - 6); c.scale(1, -1); rig(r.x, r.y, r.w, r.h); c.restore();
  /* the picked part lights up where it sits */
  var z0 = a[fx.sel], q0 = tags.find(function(q){ return q.on; }); if (z0){ var g = c.createRadialGradient(r.x + z0[0] + z0[2] / 2, r.y + z0[1] + z0[3] / 2, 4, r.x + z0[0] + z0[2] / 2, r.y + z0[1] + z0[3] / 2, Math.max(z0[2], z0[3]) * .62), rgb = q0 && q0.bad > .6 ? "255,70,50" : q0 && q0.bad > .25 ? "255,205,40" : "70,220,130"; c.save(); c.globalCompositeOperation = "lighter"; g.addColorStop(0, "rgba(" + rgb + "," + (.20 + .10 * Math.sin(t * 4)) + ")"); g.addColorStop(1, "rgba(" + rgb + ",0)"); c.fillStyle = g; c.fillRect(r.x, r.y, r.w, h); c.restore(); }
  tags.forEach(function(q){ var z = a[q.id]; if (!z) return; var X = r.x + z[0] + Math.min(z[2] * .5, 40), Y = r.y + z[1] + z[3] / 2; c.lineWidth = q.on ? 2 : 1.1; c.strokeStyle = q.on ? "#ffd21f" : "rgba(255,255,255,.30)";
    c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x + 9, q.y); c.lineTo(X, Y); c.stroke(); if (q.on){ var k = (t * .9) % 1; c.beginPath(); c.arc(q.x + 9 + (X - q.x - 9) * k, q.y + (Y - q.y) * k, 2.6, 0, 7); c.fillStyle = "#fff6c8"; c.fill(); c.globalAlpha = 1 - k; c.beginPath(); c.arc(X, Y, 6 + k * 20, 0, 7); c.lineWidth = 2; c.stroke(); c.globalAlpha = 1; } c.beginPath(); c.arc(X, Y, q.on ? 5.5 + Math.sin(t * 5) : 3.4, 0, 7); c.fillStyle = tone(q.bad); c.fill(); c.lineWidth = 1.5; c.strokeStyle = "#07090c"; c.stroke(); });
  /* the part comes out of the engine and flies over to the panel */
  var p = (t - (fx.since || 0)) / .42; if (z0 && p >= 0 && p < 1){ var e = 1 - Math.pow(1 - p, 3), sx = r.x + z0[0] + z0[2] / 2, sy = r.y + z0[1] + z0[3] / 2; c.save(); c.globalAlpha = Math.min(1, (1 - p) * 2.2); part(fx.sel, q0 ? q0.bad : 0, sx + (f.w - sx) * e, sy + (f.h * .4 - sy) * e - Math.sin(p * Math.PI) * 26, .45 + e * .65, t); c.restore(); }
  /* just made new: a ring and stars */
  var zz = a[fx.fixed], n = (t - (fx.fixedAt || -9)) / 1.3; if (zz && n >= 0 && n < 1){ var cx = r.x + zz[0] + zz[2] / 2, cy = r.y + zz[1] + zz[3] / 2, o = 1 - Math.pow(1 - n, 3); c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = 1 - n; c.lineWidth = 7 * (1 - n) + 1; c.strokeStyle = "#4dffa0"; c.beginPath(); c.arc(cx, cy, 14 + o * 120, 0, 7); c.stroke(); for (var i = 0; i < 18; i++){ var w = i / 18 * 6.283, d = 20 + o * (60 + i * 7 % 60), X = cx + Math.cos(w) * d, Y = cy + Math.sin(w) * d, s = 5 * (1 - n); c.fillStyle = i % 2 ? "#ffffff" : "#ffe27a"; c.beginPath(); c.moveTo(X, Y - s * 1.8); c.lineTo(X + s * .4, Y); c.lineTo(X, Y + s * 1.8); c.lineTo(X - s * .4, Y); c.moveTo(X - s * 1.8, Y); c.lineTo(X, Y + s * .4); c.lineTo(X + s * 1.8, Y); c.lineTo(X, Y - s * .4); c.fill(); } c.restore(); }
  return a;
}

/* ---------- the shop room: what stands in it, drawn on the room itself. first: the counter and the dyno, then the engine ---------- */
function room(cx, at, t, px, first){
  var RM = SHOP_ROOM, K = RM.kit(cx), c = cx, q = function(v){ return v / px; }, V, s, i, k; if (!RM.lit) return; var glow = function(x, y, r, col, a){ c.save(); c.globalCompositeOperation = "lighter"; var g = c.createRadialGradient(x, y, .5, x, y, r); g.addColorStop(0, "rgba(" + col + "," + a + ")"); g.addColorStop(1, "rgba(" + col + ",0)"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }, star = function(x, y, z){ c.beginPath(); c.moveTo(x, y - z); c.lineTo(x + z * .2, y); c.lineTo(x, y + z); c.lineTo(x - z * .2, y); c.moveTo(x - z, y); c.lineTo(x, y + z * .2); c.lineTo(x + z, y); c.lineTo(x, y - z * .2); c.fill(); };
  if (first){
    V = at.parts.V; s = V.s / px; var X = function(v){ return q(V.x(v)); }, Y = function(v){ return q(V.y(v)); };
    /* one thing on the shelves at a time catches the light; the till counts */
    var L = [[982, 112], [1022, 112], [1062, 112], [1102, 112], [984, 158], [1048, 158], [1108, 158], [978, 198], [1040, 198], [1100, 198], [1164, 186], [1226, 186], [1286, 186], [1058, 354], [1148, 354], [1237, 354]], n = L[Math.floor(t / 1.2) * 7 % L.length]; k = Math.sin(t / 1.2 % 1 * Math.PI); glow(X(n[0]), Y(n[1]), 34 * s, "255,240,205", .55 * k); c.fillStyle = "rgba(255,255,255," + k + ")"; star(X(n[0] + 9), Y(n[1] - 12), 9 * s * k); star(X(n[0] - 12), Y(n[1] + 6), 6 * s * k); glow(X(1300), Y(257), 22 * s, "110,255,160", .35 + .15 * Math.sin(t * 5)); return dyno(c, at.dyno.V, px, t, glow); }
  /* your own engine on the red stand */
  V = at.stand.V; s = V.s / px; var gy = q(at.stand.y + at.stand.h) + 3, mid = q(at.stand.x + at.stand.w / 2), H = Math.min(290 * s, gy - 60), w = H * .957, x = mid - w / 2, y = gy - H, A = RM.atlas(), a = SHOP_PICS.at.engstand, e = PART_ART.sprite("engine", eng().id), z = a[2] / w, sh = Math.sin(t * 38) * .35; if (!A || !e) return; c.fillStyle = "rgba(4,6,10,.45)"; c.beginPath(); c.ellipse(mid, gy - 2, w * .5, 4, 0, 0, 7); c.fill(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
  [[0, 0, .235, 1], [.235, .70, .765, .30]].forEach(function(b){ c.drawImage(A, a[0] + a[2] * b[0], a[1] + a[3] * b[1], a[2] * b[2], a[3] * b[3], x + w * b[0], y + H * b[1], w * b[2], H * b[3]); });
  var ew = w * .90, eh = ew * e.height / e.width; if (eh > H * .74){ ew *= H * .74 / eh; eh = H * .74; } var ex = x + w * .20, ey = y + H * .745 - eh + sh; c.save(); c.fillStyle = "rgba(4,6,10,.35)"; c.drawImage(e, ex, ey, ew, eh); c.restore(); glow(ex + ew * .4, ey + eh * .55, ew * .34, "255,110,40", .10 + .08 * Math.sin(t * 3)); smokeAt(c, ex + ew * .1, ey + eh * .5, w / 300, t);
}
function smokeAt(cx, x, y, s, t){ var o = c; c = cx; smoke(x, y, s, t); c = o; }
/* ---------- the dyno: a customer's car on the rollers, pulling to the red line again and again ---------- */
var guest = null;
function visitor(){ var i = Math.floor(Math.random() * BODIES.length), n = 0; while (n++ < 40 && (i === S.bodyIdx || /van|bus|truck|pickup|semi|wagon/i.test(BODIES[i].style + BODIES[i].name) || factoryEngine(i) === "ev")) i = (i + 7) % BODIES.length; guest = { i:i, paint:["#e5352b", "#f2b91e", "#2f7fd0", "#3fae5a", "#7a3fd0", "#e9eef4"][Math.floor(Math.random() * 6)], spin:0, hp:220 + Math.floor(Math.random() * 520) }; }
function dyno(c, V, px, t, glow){
  if (!guest) visitor(); var RM = SHOP_ROOM, K = RM.kit(c), s = V.s / px, X = function(v){ return V.x(v) / px; }, Y = function(v){ return V.y(v) / px; }, cyc = t % 7, rise = cyc < 4.6 ? Math.pow(cyc / 4.6, 1.25) : cyc < 5.2 ? 1 - Math.abs(Math.sin(cyc * 30)) * .03 : Math.max(0, 1 - (cyc - 5.2) / 1.1), run = cyc < 5.2, dt = clamp(t - (guest.t || t), 0, .06), i, k; guest.t = t; guest.spin += dt * (3 + rise * 60);
  /* the rollers turn */
  c.save(); c.globalCompositeOperation = "lighter"; [[1440, 408, 84, 22], [1424, 434, 92, 28], [1688, 408, 84, 22], [1696, 434, 92, 28]].forEach(function(r){ c.save(); c.beginPath(); c.rect(X(r[0]), Y(r[1]), r[2] * s, r[3] * s); c.clip(); for (i = 0; i < 4; i++){ k = (guest.spin * .35 + i / 4) % 1; c.fillStyle = "rgba(235,245,255," + (.10 + .30 * rise) * Math.sin(k * Math.PI) + ")"; c.fillRect(X(r[0]), Y(r[1] + k * r[3]), r[2] * s, 2.4 * s); } c.restore(); }); c.restore();
  /* the big screen on the wall, live */
  var sx = X(1768), sy = Y(124), sw = 146 * s, hh = 88 * s, reach = run ? clamp(rise, .03, 1) : 1, F = function(k){ return Math.pow(k, .92) * (k > .86 ? 1 - (k - .86) * .8 : 1); }, Q = function(k){ return .42 + Math.sin(Math.min(1, k * 1.5) * 1.57) * .30 - Math.max(0, k - .6) * .5; }; K.rr(sx - 3 * s, sy - 3 * s, sw + 6 * s, hh + 6 * s, 2 * s, "#14171c", .8); c.fillStyle = K.lin(0, sy, 0, sy + hh, ["#0a2f44", "#051a27"]); c.fillRect(sx, sy, sw, hh); c.strokeStyle = "rgba(90,200,240,.25)"; c.lineWidth = .5; for (i = 1; i < 6; i++){ c.beginPath(); c.moveTo(sx + sw * i / 6, sy); c.lineTo(sx + sw * i / 6, sy + hh); c.moveTo(sx, sy + hh * i / 6); c.lineTo(sx + sw, sy + hh * i / 6); c.stroke(); }
  [[F, "#ff5540"], [Q, "#55d0ff"]].forEach(function(z){ c.beginPath(); for (i = 0; i <= 24; i++){ k = reach * i / 24; c.lineTo(sx + 2 + k * (sw - 4), sy + hh - 2 - z[0](k) * hh * .62); } c.lineWidth = 1.3; c.strokeStyle = z[1]; c.stroke(); glow(sx + 2 + reach * (sw - 4), sy + hh - 2 - z[0](reach) * hh * .62, 6 * s + 2, "255,255,255", .7); }); c.font = "800 " + Math.max(7, 30 * s) + "px 'Barlow Race','Barlow Game',sans-serif"; c.textAlign = "left"; c.textBaseline = "top"; c.fillStyle = "#fff"; c.fillText(Math.round(guest.hp * (run ? F(clamp(rise, 0, 1)) : 1)) + " hp", sx + 3 * s + 1, sy + 3 * s); glow(sx + sw / 2, sy + hh / 2, sw, "60,170,230", .16);
  /* the car, wheels on the rollers, strapped and shaking */
  var dots = RM.scale(c), night = /night|storm/.test(RM.sky()), z = RM.car(430 * s * dots, { i:guest.i, paint:guest.paint, rot:Math.floor(guest.spin * 1.7) % 6, lit:true }), k1 = 257 * s / Math.max(1, z.at.wxF - z.at.wxR), most = 440 * s / (z.cv.width - z.m * 2); k1 = Math.min(k1, most); var jx = Math.sin(t * 61) * rise * .5, jy = Math.sin(t * 47) * rise * .5 - rise * .8, fl = Y(447), x1 = Math.min(X(1608) - (z.at.wxR + z.at.wxF) / 2 * k1, X(1880) - (z.cv.width - z.m) * k1) + jx, y1 = fl - z.h * k1 + jy, wr = (z.h - z.at.wy) * k1, P = function(v){ return x1 + v * k1; };
  c.fillStyle = "rgba(2,4,8,.5)"; c.beginPath(); c.ellipse(X(1608), fl + 2 * s, 200 * s, 8 * s, 0, 0, 7); c.fill();
  var ex = (z.at.ex || [])[0]; if (ex){ var EX = P(ex[0]), EY = y1 + ex[1] * k1; for (i = 0; i < 8; i++){ k = (t * (1 + rise) + i / 8) % 1; c.fillStyle = "rgba(200,212,226," + .24 * rise * (1 - k) + ")"; c.beginPath(); c.arc(EX - k * 70 * s, EY - k * 34 * s, (4 + k * 22) * s, 0, 7); c.fill(); } if (cyc > 5.15 && cyc < 6 && pxHash(Math.floor(t * 22)) > .4){ var n = (22 + pxHash(Math.floor(t * 40)) * 34) * s; c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = K.rad(EX - n * .3, EY, n, ["#fff8e0", "#ffc24a", "rgba(255,90,20,.7)", "rgba(255,60,10,0)"]); c.beginPath(); c.ellipse(EX - n * .5, EY, n, n * .34, 0, 0, 7); c.fill(); c.restore(); } }
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(z.cv, x1, y1, z.cv.width * k1, z.cv.height * k1);
  if (rise > .35) [z.at.wxR, z.at.wxF].forEach(function(v){ c.save(); c.globalAlpha = (rise - .35) * .55; c.beginPath(); c.arc(P(v), y1 + z.at.wy * k1, wr * .60, 0, 7); c.fillStyle = K.rad(P(v), y1 + z.at.wy * k1, wr * .62, ["#d5dce4", "#7d8794", "#c3ccd6", "#3a414b"]); c.fill(); c.restore(); });
  glow(P(z.at.noseX), y1 + z.at.beltY * k1, 90 * s, "255,245,212", night ? .5 : .25);
}
/* a part on its own little canvas, for the panel */
function single(cv, id, bad, t, since){
  var f = start(cv); if (!f) return; var p = clamp((t - (since || 0) - .22) / .38, 0, 1), e = p >= 1 ? 1 : 1 + 2.4 * Math.pow(p - 1, 3) + 1.4 * Math.pow(p - 1, 2), i, cx = f.w / 2, cy = f.h / 2, R = Math.min(f.w, f.h) * .46; glow(cx, cy, f.w * .5, .30);
  /* a turntable of light under it */
  c.save(); c.translate(cx, f.h * .86); c.scale(1, .26); c.lineWidth = 2; c.strokeStyle = "rgba(255,210,31,.55)"; c.setLineDash([9, 7]); c.lineDashOffset = -t * 22; c.beginPath(); c.arc(0, 0, R * 1.05, 0, 7); c.stroke(); c.setLineDash([]); c.strokeStyle = "rgba(255,210,31,.20)"; c.beginPath(); c.arc(0, 0, R * .8, 0, 7); c.stroke(); c.restore();
  if (e > .01){ c.save(); c.translate(cx, cy); c.rotate(Math.sin(t * 1.1) * .045 + (1 - e) * .5); part(id, bad, 0, Math.sin(t * 1.9) * 2, Math.min(f.w / 150, f.h / 144) * Math.max(.05, e), t); c.restore(); }
  for (i = 0; i < 7; i++){ var k = (t * .3 + i / 7) % 1; c.fillStyle = bad > .6 ? "rgba(255,120,60," + .6 * (1 - k) + ")" : "rgba(255,240,200," + .5 * (1 - k) + ")"; c.beginPath(); c.arc(cx + Math.sin(i * 2.4 + t * .6) * R, f.h * .86 - k * f.h * .8, 1.2, 0, 7); c.fill(); }
}
return { stand:stand, room:room, single:single, next:visitor, quality:function(k){ fine = k; } };
})();
