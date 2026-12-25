
/* =====================================================================
   THE STAGE of the garage: the car you are dressing, in its room, with a
   camera that walks to the part you are choosing and short effects that
   put each choice on the car (paint gun, film, wheels off and on, parts
   flown in and bolted down). A tap skips an effect. The screen around it
   is 96-garage.html, the room is HOME_ROOM in 96h5, the car is pxCar.
   Everything here is in css pixels of the canvas unless it says dots.
   ===================================================================== */
window.GARAGE_STAGE = (function(){
"use strict";
var mk = function(w, h){ var q = document.createElement("canvas"); q.width = Math.max(1, Math.round(w)); q.height = Math.max(1, Math.round(h)); return q; };
var smooth = function(t){ t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, out3 = function(t){ t = 1 - clamp(t, 0, 1); return 1 - t * t * t; }, still = matchMedia("(prefers-reduced-motion:reduce)").matches, rgba = function(c, a){ return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; };

/* where the camera goes for each choice: a point on the car (0 tail, 1 nose; height in car lengths), how close, and how far the car turns.
   A last 1 means the front wheel itself, wherever it is on this car */
var AIM = { front:[.90, .13, 1.55, .48], hood:[.72, .19, 1.5, .40], roof:[.42, .27, 1.4, 0], wing:[.14, .24, 1.5, -.72], skirt:[.50, .09, 1.5, 0], fender:[.74, .13, 1.45, .16], rear:[.12, .13, 1.6, -.88], exhaust:[.14, .10, 1.65, -.72],
  trim:[.5, .15, 1, 0], wheel:[.62, .08, 1.7, 0, 1], rim:[.62, .08, 2.1, 0, 1], tyre:[.62, .08, 2.4, 0, 1], cal:[.62, .08, 2.6, 0, 1], stance:[.5, .14, 1.12, 0], number:[.50, .14, 1.7, 0], stripe:[.5, .15, 1.05, 0], wrap:[.5, .15, 1.05, 0], roofCol:[.42, .24, 1.35, 0],
  stk:[.5, .15, 1.10, 0], pipe:[.16, .10, 1.45, -.72], open:[.60, .08, 1.7, .32],
  lamp:[.88, .15, 1.45, .48], tail:[.10, .16, 1.5, -.88], cab:[.46, .22, 1.5, 0], tint:[.48, .24, 1.55, 0] }, WHOLE = [.5, .16, 1, 0];

/* ---------- pictures of the car, painted a few milliseconds a frame ---------- */
var jobs = [], busy = null, speed = 0, shots = new Map(), last = 0;
function ask(look, i, L, yaw, extra){ L = Math.max(24, Math.round(L / 2) * 2); return { L:L, a:pxSolidAsk(BODIES[i].style, look.paint, L, Object.assign(LOOKS.opts(look, i), { yaw:yaw }, extra)) }; }
/* must = in front of the queue. done() is called when the picture is in the renderer's own store, so pxCar has it at once */
function want(q, done, must){ var had = P3_PIC.has(q.a.key); if (had){ done(); return; } var j = jobs.find(function(o){ return o.q.a.key === q.a.key; }) || busy && busy.q.a.key === q.a.key && busy; if (j){ j.done.push(done); return; } j = { q:q, done:[done], must:must }; if (must) jobs.unshift(j); else jobs.push(j); }
function work(ms){
  var end = performance.now() + ms;
  while (performance.now() < end){
    if (!busy){ busy = jobs.shift(); if (!busy) return; if (P3_PIC.has(busy.q.a.key)){ var b = busy; busy = null; b.done.forEach(function(f){ f(); }); continue; } busy.g = P3.slices(busy.q.a.s, busy.q.a.color, busy.q.L, busy.q.a.o); busy.ms = 0; }
    var t = performance.now(), r = busy.g.next(); busy.ms += Math.max(0, performance.now() - t);
    if (r.done){ var d = busy; busy = null; pxSolidKeep(d.q.a, r.value); if (d.q.L > 200) speed = lerp(speed || d.ms / d.q.L / d.q.L, d.ms / d.q.L / d.q.L, .5); d.done.forEach(function(f){ f(); }); }
  }
}
function drop(fn){ jobs = jobs.filter(function(j){ return !fn(j); }); }

/* the space a car takes on the stage does not depend on what is bolted to it, so it never changes size while you try things on */
var geoms = {};
function geom(i){ if (geoms[i]) return geoms[i]; var o = LOOKS.opts(LOOKS.stock(i), i), st = BODIES[i].style, b = pxSolidBox(st, o, 0), w = 0, h = 0; [0, -.56, .5].forEach(function(y){ var q = pxSolidBox(st, o, y); w = Math.max(w, q.r - q.l); h = Math.max(h, q.h); }); return geoms[i] = { l:b.l, r:b.r, w:w, h:h }; }
/* the light of the room on the body, and a dark edge all round (the shop does the same to its cars) */
function polish(cv, top, gy, L){
  var c = cv.getContext("2d"), w = cv.width, h = cv.height, g, i, sil = mk(w, h), z = sil.getContext("2d"), r = Math.max(1, Math.round(L / 420)); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-atop"; g = c.createLinearGradient(0, top, 0, gy); [[0, "255,255,255,.18"], [.22, "255,255,255,.03"], [.55, "10,12,30,0"], [.86, "8,10,26,.26"], [1, "4,6,16,.50"]].forEach(function(q){ g.addColorStop(q[0], "rgba(" + q[1] + ")"); }); c.fillStyle = g; c.fillRect(0, 0, w, h);
  z.drawImage(cv, 0, 0); z.globalCompositeOperation = "source-in"; z.fillStyle = "#0a0c12"; z.fillRect(0, 0, w, h); c.globalCompositeOperation = "destination-over"; [[-r, 0], [r, 0], [0, -r], [0, r]].forEach(function(q){ c.drawImage(sil, q[0], q[1]); });
  var col = SHOP_ROOM.light().thing; if (col !== "#ffffff"){ c.globalCompositeOperation = "source-atop"; g = pxRGB(col); c.fillStyle = "rgba(" + g.map(function(v){ return Math.round(v * .35); }).join() + "," + clamp(1 - (g[0] + g[1] + g[2]) / 765, 0, .6).toFixed(2) + ")"; c.fillRect(0, 0, w, h); } c.restore();
}
/* the body without its wheels on a clear sheet: 1.44 lengths wide, the car's tail at .22 */
function shot(look, i, L, yaw, lit){
  L = Math.max(24, Math.round(L / 2) * 2); var key = [JSON.stringify(look), i, L, yaw.toFixed(3), lit ? 1 : 0, JSON.stringify(LOOKS.opts(look, i).brk), SHOP_ROOM.sky()].join("|"), had = shots.get(key); if (had){ shots.delete(key); shots.set(key, had); return had; }
  var g = geom(i), H = Math.round((g.h + .26) * L) + 10, gy = H - Math.round(.10 * L), q = mk(1.44 * L, H), c = q.getContext("2d"), o = LOOKS.opts(look, i); c.imageSmoothingEnabled = false;
  var at = pxCar(c, Math.round(.22 * L), gy, L, BODIES[i].style, look.paint, Object.assign(o, { bare:true, wheelRot:0, time:0, bounce:0, lights:!!lit, night:!!lit, yaw:yaw, lenM:BODIES[i].len, seed:7 })); polish(q, Math.round(gy - g.h * L), gy, L);
  had = { key:key, cv:q, L:L, gy:gy, at:at, look:look, i:i, yaw:yaw, wheels:at.wheels }; shots.set(key, had); if (shots.size > 14) shots.delete(shots.keys().next().value); return had;
}

/* ---------- what is on the stage ---------- */
var now = null, next = null, fx = null, bits = [], T = 0, wish = null, car = { i:-1, yaw:0, yawT:0, L:400, gy:300, x:0 }, cam = { x:0, y:0, z:1, p:0, set:false }, aim = WHOLE, page = "", roll = false, spin = 0, night = false, close = true, bob = 0, bobV = 0, drag = null, showOn = false, was0 = "", sweep = { t:-9, next:3 }, dust = null, paintOf = "#ffffff", moveT = -9, enter = { t:-9 };
var LIT = { lamp:1, tail:1, cab:1 }, lit = function(){ return !showOn && (LIT[page] || night) || !showOn && /night|storm/.test(SHOP_ROOM.sky()); }, QUICK = 380;
function fineL(d){ var t = speed ? Math.sqrt(850 / speed) : 700; return clamp(Math.min(t, car.L * d * Math.min(1.5, aimZ() * .9)), 420, 960); }
function aimZ(){ return close ? aim[2] : 1; }
/* show(look, how): how = { type, slot } says which effect; without it the car just changes */
function show(look, i, how){
  var fresh = i !== car.i; if (fresh){ car.i = i; now = next = null; fx = null; bits = []; enter.t = T; car.yaw = car.yawT; sweep.next = T + 1.6; } if (fx) finish(); paintOf = look.paint;
  wish = { look:Object.assign({}, look), i:i, how:still || fresh || !now ? null : how, calm:!!how || fresh, t:T }; load();
}
/* first a quick, coarse picture so the effect starts at once, then the sharp one */
function load(){
  if (!wish) return; var w = wish, yaw = car.yawT, l = lit(), q = ask(w.look, w.i, QUICK, yaw), from = now;
  drop(function(j){ return j.stage; });
  /* a part that flies in is the difference between two pictures of the same size and turn, so the car as it is has to be there in that size too */
  var pair = w.how && now && /part|stick/.test(w.how.type) && ask(now.look, w.i, QUICK, yaw); if (pair && P3_PIC.has(pair.a.key)) pair = null;
  var go = function(){
    if (wish !== w) return; var s = shot(w.look, w.i, QUICK, yaw, l);
    if (w.how && now){ var f = now.L === QUICK && now.yaw === yaw ? now : null; if (!f && P3_PIC.has(ask(now.look, w.i, QUICK, yaw).a.key)) f = shot(now.look, w.i, QUICK, yaw, l); start(w.how, f || now, s); }
    else { if (!now || now.i !== w.i || now.yaw !== yaw || JSON.stringify(now.look) !== JSON.stringify(w.look) || w.lit !== l) now = s; }
    w.lit = l; w.how = null; w.ready = true; w.sharpAt = T + (w.calm ? 0 : .28);
  };
  want(q, pair ? function(){ if (wish === w) want(pair, go, true); } : go, true); if (jobs[0]) jobs[0].stage = true;
}
function sharpen(){ var w = wish; if (!w || drag) return; var yaw = car.yawT, l = lit(), d = Math.min(2, window.devicePixelRatio || 1), q = ask(w.look, w.i, fineL(d), yaw); if (now && now.L === q.L && now.look === w.look && now.yaw === yaw) return; want(q, function(){ if (wish !== w || car.yawT !== yaw || l !== lit()) return; w.fine = { L:q.L, yaw:yaw }; }, false); if (jobs.length) jobs[jobs.length - 1].stage = true; }

/* ---------- effects ---------- */
var snd = function(n, o){ if (window.sfx) try{ sfx(n, o); }catch(e){} };
function start(how, from, to){
  car.yaw = car.yawT;
  fx = Object.assign({ from:from, to:to, t0:T, hit:{} }, how); var D = { spray:.95, film:1.0, down:.6, quick:.38, wheels:1.15, part:.78, stick:.55, drop:.45, lamp:.75, tail:.75, cab:.8, show:4.2 }; fx.dur = D[fx.type] || .4;
  if (fx.type === "part" || fx.type === "stick"){ if (from.L !== to.L || from.yaw !== to.yaw){ fx.type = "quick"; fx.dur = .38; } else { fx.d = diff(from, to); if (!fx.d.add && !fx.d.sub){ fx.type = "quick"; } } }
  if (fx.type === "wheels" && !to.wheels.length) fx.type = "quick";
  if (fx.type === "spray") snd("spray", { gain:.9 }); if (fx.type === "film") snd("whoosh", { gain:.7, rate:.8 }); if (fx.type === "down") snd("paint_sweep", { gain:.7 }); if (fx.type === "wheels") snd("impact_gun", { gain:.7, rate:1.15 }); if (fx.type === "part" && fx.d && fx.d.add) snd("whoosh", { gain:.6, rate:1.25 }); if (fx.type === "part" && fx.d && !fx.d.add) snd("ratchet", { gain:.8 }); if (/lamp|tail|cab/.test(fx.type)) snd("lights", { gain:.8, rate:fx.type === "lamp" ? 1 : 1.2 }); if (fx.type === "drop") snd("jack", { gain:.35, rate:1.6 });
}
function finish(){ if (!fx) return; var s = fx.type === "show"; now = fx.to; fx = null; bits = []; if (s && showOn){ showOn = false; look(was0); load(); } }
/* the light show: every lamp of the car in turn, in the colors it has now */
function lightShow(){ if (!wish || showOn) return; if (fx) finish(); was0 = page; showOn = true; aim = WHOLE; car.yawT = 0; show(wish.look, wish.i); if (now && wish){ wish.how = { type:"show" }; if (wish.ready) load(); } }
function skip(){ if (fx) finish(); }
/* what is different between two pictures of the same size: the part that came, and the part that went */
function diff(a, b){
  var w = Math.min(a.cv.width, b.cv.width), h = Math.min(a.cv.height, b.cv.height), A = a.cv.getContext("2d").getImageData(0, 0, w, h), B = b.cv.getContext("2d").getImageData(0, 0, w, h), P = A.data, Q = B.data, x0 = w, x1 = 0, y0 = h, y1 = 0, n = 0, na = 0, nb = 0;
  /* two pictures can sit half a dot apart, so a dot is only new when nothing like it is next to it in the other one, and never alone */
  var W4 = w * 4, near = [4, -4, W4, -W4, W4 + 4, W4 - 4, -W4 + 4, -W4 - 4], D = new Uint8Array(w * h), i, j, q, e, k; var off = function(I, a, J, b){ return Math.abs(I[a] - J[b]) + Math.abs(I[a + 1] - J[b + 1]) + Math.abs(I[a + 2] - J[b + 2]) + Math.abs(I[a + 3] - J[b + 3]); };
  for (j = 0, i = 0; j < P.length; j += 4, i++){ if (off(P, j, Q, j) < 56) continue; k = 1; for (q = 0; q < 8 && k; q++){ e = j + near[q]; if (e >= 0 && e < P.length && (off(P, e, Q, j) < 72 || off(P, j, Q, e) < 72)) k = 0; } D[i] = k; }
  for (j = 0, i = 0; j < P.length; j += 4, i++){ k = 0; for (q = 0; q < 8; q++) k += D[i + near[q] / 4] || 0; if (k + D[i] * 2 < 4){ P[j + 3] = 0; Q[j + 3] = 0; continue; } var x = i % w, y = (i / w) | 0; n++; if (Q[j + 3] > 60) nb++; if (P[j + 3] > 60) na++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (n < 12) return {}; var put = function(im){ var q = mk(w, h); q.getContext("2d").putImageData(im, 0, 0); return q; };
  return { add:put(B), sub:put(A), x:(x0 + x1) / 2, y:(y0 + y1) / 2, x0:x0, x1:x1, y0:y0, y1:y1 };
}
function bit(x, y, vx, vy, life, col, size, kind){ if (bits.length < 220) bits.push({ x:x, y:y, vx:vx, vy:vy, t:T, life:life, col:col, s:size, k:kind || 0 }); }
function sparks(x, y, n, wide){ for (var i = 0; i < n; i++){ var a = Math.random() * 6.283, v = 40 + Math.random() * 190; bit(x + (Math.random() - .5) * (wide || 6), y + (Math.random() - .5) * 6, Math.cos(a) * v, Math.sin(a) * v - 60, .25 + Math.random() * .35, Math.random() < .4 ? "#ffffff" : Math.random() < .6 ? "#ffd86a" : "#ff9a2e", 1 + Math.random() * 1.6, 1); } }
function drawBits(c, dt){
  bits = bits.filter(function(b){ return T - b.t < b.life; }); if (!bits.length) return; c.save();
  bits.forEach(function(b){ var u = (T - b.t) / b.life; b.x += b.vx * dt; b.y += b.vy * dt; if (b.k === 1){ b.vy += 520 * dt; if (b.y > car.gy + 4 && b.vy > 0){ b.vy *= -.4; b.vx *= .6; } c.globalAlpha = 1 - u * u; c.strokeStyle = b.col; c.lineWidth = b.s; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * .018, b.y - b.vy * .018); c.stroke(); }
    else if (b.k === 2){ b.vy += 340 * dt; b.vx *= 1 - 1.2 * dt; c.globalAlpha = Math.min(1, (1 - u) * 3); c.fillStyle = b.col; var tw = Math.cos((T - b.t) * 9 + b.s * 7); c.fillRect(b.x - b.s * Math.abs(tw), b.y - b.s * .7, Math.max(1, b.s * 2 * Math.abs(tw)), b.s * 1.4); }
    else { b.vx *= 1 - 2.4 * dt; b.vy *= 1 - 2.4 * dt; c.globalAlpha = (1 - u) * .34; c.fillStyle = b.col; c.beginPath(); c.arc(b.x, b.y, b.s * (1 + u * 2.2), 0, 7); c.fill(); } });
  c.restore();
}

/* ---------- drawing ---------- */
var tmp = mk(4, 4), tmp2 = mk(4, 4), roomCv = null, roomAt = -9, fine = 1, slow = 0, eased = 0;
var X = function(s, x){ return car.x + (x / s.L - .22) * car.L; }, Y = function(s, y){ return car.gy + (y - s.gy) / s.L * car.L; };      /* dots of a picture to the stage */
function pic(c, s, cv, dy){ var z = car.L / s.L; c.imageSmoothingEnabled = cam.z * z * (c.dd || 1) < 2; c.drawImage(cv || s.cv, car.x - .22 * car.L, car.gy - s.gy * z + (dy || 0), (cv || s.cv).width * z, (cv || s.cv).height * z); }
/* one wheel, drawn at the size it has on the screen, so it stays sharp up close. o = { dx, dy, rot, a } */
function wheel(c, s, w, o){
  var z = car.L / s.L, d = (c.dd || 1) * cam.z, R = w.r * z * d, x = X(s, w.x) + (o.dx || 0), y = Y(s, w.y) + (o.dy || 0), rs = Math.max(2, Math.min(fx || roll || T - enter.t < .6 ? 52 : 96, Math.round(w.r * z * (c.dd || 1) * Math.max(1, aimZ()) / 2) * 2)), big = R / rs; R = rs;
  c.save(); if (o.a !== undefined) c.globalAlpha *= o.a; c.translate(x, y); c.transform(w.sq, w.sl, 0, 1, 0, 0); c.scale(big / d, big / d); c.imageSmoothingEnabled = Math.abs(big - 1) > .02;
  pxDrawWheel(c, 0, 0, R, o.rot || 0, w.kind, w.rim, w.cal, o.smear || 0, 0, 1, w.front, w.size, w.brk || PX_BRK); if (w.pro && R > 7) pxWheelDepth(c, R, w.rr); if (dim() > .05){ c.globalAlpha *= dim() * .55; c.fillStyle = "#05060c"; c.beginPath(); c.arc(0, 0, R + 1, 0, 7); c.fill(); } c.restore();
}
/* the hub that shows while the wheel is off */
function hub(c, s, w, spin){ var z = car.L / s.L, r = w.r * z, x = X(s, w.x), y = Y(s, w.y); c.save(); c.translate(x, y); c.transform(w.sq, w.sl, 0, 1, 0, 0); var ring = function(q, f){ c.fillStyle = f; c.beginPath(); c.arc(0, 0, r * q, 0, 7); c.fill(); }; ring(.92, "#07080b"); ring(.60, "#4a515d"); ring(.57, "#7d8794"); ring(.50, "#68717e"); ring(.30, "#2a2f38"); ring(.24, "#8d97a5"); c.fillStyle = w.cal || "#b3231b"; c.beginPath(); c.arc(0, 0, r * .66, 2.6, 3.7); c.arc(0, 0, r * .40, 3.7, 2.6, true); c.fill(); for (var i = 0; i < 5; i++){ c.fillStyle = "#1a1e25"; c.beginPath(); c.arc(Math.cos(i * 1.257 + spin) * r * .17, Math.sin(i * 1.257 + spin) * r * .17, r * .035, 0, 7); c.fill(); } c.restore(); }
function dim(){ if (showOn) return .66; return LIT[page] ? .44 : night && !/night/.test(SHOP_ROOM.sky()) ? .60 : 0; }
var roomO = null;
function place(w, h, A, gy){ var s = Math.max(A.w / 860, (w - A.cx) / 960, A.cx / 950, A.up ? 0 : (h + 12) / 640), y = clamp(A.top + 4 - 114 * s, gy - 604 * s, gy - 520 * s); roomO = { s:s, x:A.cx - 955 * s, y:A.up ? y : Math.min(0, Math.max(y, h - 640 * s)) }; }
function room(c, w, h, d, t){
  var paint = function(k){ HOME_ROOM.back(k, w, h, roomO, t); };
  if (cam.z < 1.004){ c.setTransform(d, 0, 0, d, 0, 0); paint(c); return; }
  if (!roomCv || roomCv.width !== c.canvas.width || roomCv.height !== c.canvas.height || t - roomAt > .11 || t < roomAt){ if (!roomCv || roomCv.width !== c.canvas.width || roomCv.height !== c.canvas.height) roomCv = mk(c.canvas.width, c.canvas.height); roomAt = t; var k = roomCv.getContext("2d"); k.setTransform(d, 0, 0, d, 0, 0); paint(k); }
  view(c, d); c.imageSmoothingEnabled = true; c.drawImage(roomCv, 0, 0, w, h);
}
function view(c, d){ c.setTransform(d * cam.z, 0, 0, d * cam.z, d * (cam.ox - cam.x * cam.z), d * (cam.oy - cam.y * cam.z)); }
/* everything that is the car: body, wheels, light. pass 1 is the reflection on the floor */
function drawCar(c, pass){
  var f = fx, u = f ? clamp((T - f.t0) / f.dur, 0, 1) : 1, s = f ? f.from : now, b = pass ? 0 : bob; if (!s) return;
  var W = f && f.type === "wheels" ? wheelPlan(u) : null, up = W ? W.up : 0, rot = spin;
  if (!f) pic(c, now, null, b);
  else if (f.type === "wheels") pic(c, u < .5 ? f.from : f.to, null, b - up);
  else if (f.type === "spray" || f.type === "film" || f.type === "quick" || f.type === "down"){ pic(c, f.from, null, b); wipe(f, u); pic(c, f.to, tmp, b); }
  else if (f.type === "part") part(c, f, u, b);
  else if (f.type === "stick"){ pic(c, u < .42 ? f.from : f.to, null, b); if (u < .42 && f.d.add) scaled(c, f, f.d.add, 1 + 1.5 * (1 - smooth(u / .42)), smooth(u / .2)); }
  else if (f.type === "drop"){ var k = Math.cos(u * 9) * Math.exp(-u * 5), dy = ((f.from.look.stance || 0) - (f.to.look.stance || 0)) * car.L * .012 * -1; pic(c, f.to, null, b - dy * k); }
  else pic(c, u < .2 ? f.from : f.to, null, b);
  (f ? f.to : now).wheels.forEach(function(w, i){ var src = f ? f.from : now, w0 = src.wheels[i] || w; if (!W){ var q = f && u < .5 ? w0 : w; wheel(c, f && u < .5 ? src : f ? f.to : now, q, { rot:rot }); return; }
    var p = W.at[i]; hub(c, f.to, w, rot); if (p.old) wheel(c, src, w0, p.old); if (p.fresh) wheel(c, f.to, w, p.fresh); });
  if (!pass && !f && now) shine(c, b);
}
/* tmp = the new picture up to the edge that moves over the car */
function wipe(f, u){
  var s = f.to, w = s.cv.width, h = s.cv.height, c, g; if (tmp.width !== w || tmp.height !== h){ tmp.width = w; tmp.height = h; } c = tmp.getContext("2d"); c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, w, h); c.drawImage(s.cv, 0, 0); c.globalCompositeOperation = "destination-in"; var e = f.type === "spray" ? smooth((u - .06) / .90) : smooth(u);
  if (f.type === "down"){ var top = s.gy - geom(s.i).h * s.L - 10, y = top + e * (s.gy - top + 20); g = c.createLinearGradient(0, y - h * .06, 0, y); }
  else { var x = w * .13 + e * w * .78, soft = f.type === "spray" ? w * .10 : f.type === "film" ? 2 : w * .05; g = c.createLinearGradient(x - soft, 0, x, f.type === "quick" ? w * .06 : 0); f.edge = x; }
  g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
}
function scaled(c, f, cv, k, a){ var s = f.to, z = car.L / s.L, cx = X(s, f.d.x), cy = Y(s, f.d.y); c.save(); c.globalAlpha = a; c.translate(cx, cy); c.scale(k, k); c.translate(-cx, -cy); pic(c, s, cv); c.restore(); }
var FROM = { front:[1, -.1], hood:[.15, -1], roof:[0, -1], wing:[-.55, -.8], skirt:[0, .55], rear:[-1, -.05], exhaust:[-1, .05] };
function part(c, f, u, b){
  var d = FROM[f.slot], land = .55, far = car.L * .42, had = f.had, k = out3(u / land), s = f.to;
  if (!f.fresh){ /* only taken off */ pic(c, f.to, null, b); if (u < .8){ c.save(); c.globalAlpha = 1 - smooth((u - .3) / .5); var q = u * u * far * 1.7; if (d) c.translate(d[0] * q, d[1] * q); pic(c, f.from, f.d.sub, d ? 0 : -q * .2); c.restore(); } return; }
  pic(c, u < land ? f.from : f.to, null, b); if (u >= land) return;
  if (!d){ scaled(c, f, f.d.add, 1 + .22 * (1 - k), smooth(u / .2)); return; }
  c.save(); c.globalAlpha = smooth(u / .16); c.translate(d[0] * far * (1 - k), d[1] * far * (1 - k)); pic(c, s, f.d.add); c.restore();
}
/* wheels: the gun spins the nuts off, the old ones roll away to the left, the new ones roll in from the right and drop on */
function wheelPlan(u){
  var up = car.L * .022 * (smooth(u / .16) - smooth((u - .84) / .10)), r = (fx.to.wheels[0] || { r:40 }).r * car.L / fx.to.L; return { up:up, at:[0, 1].map(function(i){ var o = {}, a = clamp((u - .10 - (1 - i) * .05) / .36, 0, 1), b = clamp((u - .42 - (1 - i) * .06) / .38, 0, 1);
    if (a < 1){ var dx = -a * a * car.L * .85; o.old = { dx:dx, dy:0, rot:spin + dx / r * 1.2 + (u < .1 ? u * 60 : 0), a:1 - smooth((a - .55) / .45) }; }
    if (b > 0){ var e = 1 - out3(b); o.fresh = { dx:e * car.L * .85, dy:0, rot:spin + e * car.L * .85 / r, a:smooth(b / .25) }; } return o; }) };
}
/* a lamp on a rail goes over the car now and then: how that light looks is how you tell a finish */
var GLINT = { gloss:[.030, .85, 1], metallic:[.10, .50, 1], satin:[.20, .34, 0], matte:[.30, .13, 0], faded:[.22, .10, 0], pearl:[.09, .55, 1], flake:[.12, .55, 1], candy:[.034, .95, 1], shift:[.05, .70, 1], chrome:[.020, 1, 1], satinchrome:[.12, .55, 0], brushed:[.045, .60, 0], patina:[.24, .08, 0] };
var FLECK = { metallic:26, flake:70, pearl:16 };
function shine(c, b){
  if (still || cam.z > 1.9) return; if (T > sweep.next){ sweep.t = T; sweep.next = T + 6.5; } var u = (T - sweep.t) / 1.5; if (u < 0 || u > 1) return;
  var s = now, w = s.cv.width, h = s.cv.height, G = GLINT[s.look.finish] || GLINT.gloss, k, g, x = (-.1 + u * 1.3) * w, bw = G[0] * w, tilt = h * .5, col = s.look.finish === "pearl" || s.look.finish === "shift" ? pxHsl(200 + u * 200, .9, .8) : [255, 250, 238];
  if (tmp2.width !== w || tmp2.height !== h){ tmp2.width = w; tmp2.height = h; } k = tmp2.getContext("2d"); k.globalCompositeOperation = "source-over"; k.clearRect(0, 0, w, h); k.drawImage(s.cv, 0, 0); k.globalCompositeOperation = "source-in"; g = k.createLinearGradient(x - bw * 2.4, 0, x + bw * 2.4, tilt * bw * 4.8 / h); var a = G[1] * Math.sin(u * Math.PI);
  [[0, 0], [.36, .16], [.47, .9], [.5, 1], [.53, .9], [.64, .16], [1, 0]].forEach(function(q){ g.addColorStop(q[0], rgba(col, (q[1] * a).toFixed(3))); }); k.fillStyle = g; k.fillRect(0, 0, w, h);
  c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = .62; pic(c, s, tmp2, b); c.globalAlpha = 1;
  /* flakes flash as the light passes them */
  var n = FLECK[s.look.finish]; if (n){ if (!dust || dust.key !== s.key) dust = flecks(s, n); dust.at.forEach(function(q, i){ var e = 1 - Math.abs(q[0] - x) / (w * .11); if (e <= 0) return; e *= .4 + .6 * Math.abs(Math.sin(T * 23 + i * 2.1)); var X0 = X(s, q[0]), Y0 = Y(s, q[1]) + b, r = (1 + (i % 3)) * e * 1.7 * car.L / 420; c.globalAlpha = e; c.fillStyle = i % 4 ? "#ffffff" : "#ffe9b0"; c.fillRect(X0 - r * 1.6, Y0 - .5, r * 3.2, 1); c.fillRect(X0 - .5, Y0 - r * 1.6, 1, r * 3.2); }); }
  c.restore();
}
function flecks(s, n){ var w = s.cv.width, h = s.cv.height, D = s.cv.getContext("2d").getImageData(0, 0, w, h).data, p = pxRGB(s.look.paint), m = Math.max(p[0], p[1], p[2], 1), o = [], i = 0; while (o.length < n && i++ < 1500){ var x = Math.floor(pxHash(i * 3.1) * w), y = Math.floor(pxHash(i * 7.7 + 1) * h), j = (y * w + x) * 4, q = Math.max(D[j], D[j + 1], D[j + 2], 1); if (D[j + 3] < 200 || q < 70) continue; if (Math.abs(D[j] / q - p[0] / m) + Math.abs(D[j + 1] / q - p[1] / m) + Math.abs(D[j + 2] / q - p[2] / m) < .5) o.push([x, y]); } return { key:s.key, at:o }; }

/* things in front of the car while an effect runs */
function tools(c, dt){
  var f = fx; if (!f) return; var u = clamp((T - f.t0) / f.dur, 0, 1), s = f.to, g = geom(s.i), top = car.gy - g.h * car.L, once = function(k){ if (f.hit[k]) return false; f.hit[k] = 1; return true; };
  if (f.type === "spray"){ var ex = X(s, f.edge || 0) - car.L * .05, p = pxRGB(f.col || s.look.paint), str = Math.abs((u * 5.5) % 2 - 1), y = lerp(top + g.h * car.L * .12, car.gy - car.L * .05, str), gx = ex + car.L * .085, gy = y - 6;
    if (u < .96) for (var i = 0; i < 3; i++) bit(ex + (Math.random() - .5) * 16, y + (Math.random() - .5) * 26, -20 - Math.random() * 60, (Math.random() - .5) * 60, .5, rgba(p, 1), 4 + Math.random() * 7);
    c.save(); var m = c.createLinearGradient(gx, 0, ex - 8, 0); m.addColorStop(0, rgba(p, .75)); m.addColorStop(1, rgba(p, 0)); c.fillStyle = m; c.beginPath(); c.moveTo(gx - 2, gy); c.lineTo(ex - 10, y - 24); c.lineTo(ex - 10, y + 22); c.closePath(); c.globalAlpha = u > .95 ? 0 : .8; c.fill(); c.globalAlpha = smooth(u / .1) * (1 - smooth((u - .92) / .08)); gun(c, gx, gy, car.L / 520, p); c.restore(); }
  if (f.type === "film" && u < .99){ var fx0 = X(s, f.edge || 0), k = pxRGB(s.look.wrap ? s.look.wrapCol : s.look.paint), r = car.L * .018, gr = c.createLinearGradient(fx0 - r, 0, fx0 + r, 0); [[0, -.45], [.28, .10], [.46, .75], [.62, .10], [1, -.6]].forEach(function(q){ gr.addColorStop(q[0], pxShade("rgb(" + k.join() + ")", q[1])); }); c.save(); c.globalAlpha = 1 - smooth((u - .86) / .13); c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(fx0 + r, top + 4, r * .7, car.gy - top - car.L * .05); c.fillStyle = gr; c.fillRect(fx0 - r, top - 6, r * 2, car.gy - top - car.L * .03); c.fillStyle = "#e9ecef"; c.beginPath(); c.ellipse(fx0, top - 6, r, r * .38, 0, 0, 7); c.fill(); c.fillStyle = "#8a7a62"; c.beginPath(); c.ellipse(fx0, top - 6, r * .5, r * .2, 0, 0, 7); c.fill(); c.restore(); }
  if (f.type === "part" && f.fresh && u > .55 && once("land")){ bobV += 34; var q = f.d; [[q.x0, q.y1], [q.x1, q.y1], [q.x, q.y1]].forEach(function(e){ sparks(X(s, e[0]), Y(s, e[1]), 9, 10); }); snd("impact_gun", { gain:.55, rate:1.5 }); snd("hammer", { gain:.5 }); }
  if (f.type === "part" && !f.fresh && u > .5 && once("off")) snd("metal_drop", { gain:.45 });
  if (f.type === "stick" && u > .42 && once("slap")){ bobV += 16; snd("tap", { gain:1 }); }
  if (f.type === "wheels"){ if (once("a")) s.wheels.forEach(function(w){ sparks(X(s, w.x), Y(s, w.y), 8); }); if (u > .80 && once("b")){ s.wheels.forEach(function(w){ sparks(X(s, w.x), Y(s, w.y), 12); }); snd("impact_gun", { gain:.8, rate:1.3 }); } if (u > .92 && once("c")){ bobV += 46; snd("hammer", { gain:.45, rate:.7 }); } }
  if (f.type === "show"){ var t = T - f.t0, beat = Math.floor(t * 3); if (t > .5 && once("on")) snd("lights"); if (t > 1.1 && t < 3.4 && once("b" + beat)){ bobV += beat % 2 ? 26 : 14; snd("tap", { gain:.7, rate:beat % 2 ? .8 : 1.1 }); } if (t > 3.35 && once("end")) snd("lights", { rate:1.3 }); }
}
/* a paint gun, seen from the side, blowing to the left */
function gun(c, x, y, k, p){ c.save(); c.translate(x, y); c.scale(k * 1.15, k * 1.15); var R = function(a, b, w, h, f){ c.fillStyle = f; c.fillRect(a, b, w, h); }; R(6, -26, 20, 20, "#14171d"); R(8, -24, 16, 16, rgba(p, 1)); R(8, -24, 5, 16, "rgba(255,255,255,.35)"); R(11, -30, 10, 5, "#2b313b"); R(0, -7, 38, 13, "#14171d"); R(1, -6, 36, 11, "#b9c3cf"); R(1, -6, 36, 3, "#f1f5f9"); R(1, 2, 36, 3, "#7d8794"); R(-5, -4, 6, 7, "#14171d"); R(-4, -3, 5, 5, "#d4a017"); c.save(); c.translate(26, 5); c.rotate(-.22); R(0, 0, 13, 30, "#14171d"); R(1, 0, 11, 28, "#98a3b0"); R(1, 0, 4, 28, "#dfe6ee"); R(3, 28, 7, 7, "#d4a017"); c.restore(); c.strokeStyle = "#c62a20"; c.lineWidth = 5; c.beginPath(); c.moveTo(40, 38); c.quadraticCurveTo(58, 70, 130, 60); c.stroke(); c.strokeStyle = "#14171d"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(16, 7); c.quadraticCurveTo(12, 18, 21, 22); c.stroke(); c.restore(); }

/* one frame. area = { x, y, w, h } the free part of the stage; floor = how far up from its bottom the wheels stand */
function frame(cv, t, area, floor, opt){
  var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; var dt = clamp(t - T, 0, .05); T = t; opt = opt || {};
  if (dt > 0){ slow = lerp(slow, dt, .05); eased += dt; if (slow > .036 && fine > .6 && eased > 1.6){ eased = 0; fine *= .85; } }
  var d = Math.min(2, window.devicePixelRatio || 1) * fine, W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; roomAt = -9; } var c = cv.getContext("2d"); c.dd = d;
  if (opt.look && (car.i !== opt.i || !wish)) show(opt.look, opt.i);
  var g = geom(car.i), gy = area.y + area.h - floor, L = Math.min(area.w * .93 / g.w, (gy - area.y - 8) / (g.h + .03)); car.L = L; car.gy = gy; car.x = area.x + area.w / 2 - (g.l + g.r) / 2 * L;
  /* a close look at the nose or the tail: the whole room slides over first, so the part comes to the middle */
  var z = aimZ(), a = close ? aim : WHOLE, cx = area.x + area.w / 2, cy = area.y + area.h * .52, k = Math.min(1, dt * 5.5); place(w, h, { up:opt.up, cx:cx, w:area.w, top:area.y }, gy); var fw = a[4] && now && now.wheels[1], au = fw ? fw.x / now.L - .22 : lerp(g.l, g.r, a[0]), pan = z > 1.004 ? clamp(cx - car.x - au * L, w - roomO.x - 1920 * roomO.s, -roomO.x) : 0; cam.p = cam.set && !still ? cam.p + (pan - cam.p) * k : pan; car.x += cam.p; roomO.x += cam.p;
  /* turning by hand, or because the camera walked round */
  var was = car.yaw; car.yaw += (car.yawT - car.yaw) * Math.min(1, dt * 9); if (Math.abs(car.yawT - car.yaw) < .012) car.yaw = car.yawT; if (car.yaw !== was) moveT = t; turn(t);
  if (roll) spin += dt * 7; bobV += (-bob * 420 - bobV * 13) * dt; bob += bobV * dt; if (Math.abs(bob) < .02 && Math.abs(bobV) < .4) bob = bobV = 0; var idle = roll ? Math.round(Math.sin(t * 9) * 1.2) * .6 : 0;
  if (fx && t - fx.t0 >= fx.dur) finish();
  if (wish && wish.sharpAt && t >= wish.sharpAt && !drag){ wish.sharpAt = 0; sharpen(); }
  if (!fx && wish && wish.fine && !drag){ var q = wish.fine; if (q.yaw === car.yawT) now = shot(wish.look, wish.i, q.L, q.yaw, lit()); wish.fine = null; }
  /* the camera */
  var tx = z > 1.004 ? car.x + au * L : cx, ty = z > 1.004 ? gy - a[1] * L : cy; if (!cam.set || still){ cam = { x:tx, y:ty, z:z, p:cam.p, set:true }; } cam.z += (z - cam.z) * k; cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; if (Math.abs(cam.z - z) < .004) cam.z = z; cam.ox = cx; cam.oy = cy;
  if (cam.z < 1.004 && z === 1){ cam.x = cx; cam.y = cy; } else { cam.x = clamp(cam.x, cam.ox / cam.z, w - (w - cam.ox) / cam.z); cam.y = clamp(cam.y, cam.oy / cam.z, h - (h - cam.oy) / cam.z); }
  room(c, w, h, d, t); view(c, d); var D = dim(); D = dimNow = still ? D : dimNow + (D - dimNow) * Math.min(1, dt * 6); if (D > .01){ c.fillStyle = "rgba(5,7,16," + D + ")"; c.fillRect(0, 0, w, h); }
  if (now){ var inn = still ? 1 : out3((t - enter.t) / .55), sh = car.L * (g.r - g.l); c.save(); if (inn < 1){ c.translate((1 - inn) * -w * .5, 0); spin += dt * (1 - inn) * 22; }
    c.fillStyle = "rgba(4,5,8,.46)"; c.beginPath(); c.ellipse(car.x + (g.l + g.r) / 2 * L, gy - 1, sh * .5, 6, 0, 0, 7); c.fill();
    c.save(); c.beginPath(); c.rect(-w, gy - 1, w * 3, h * 2); c.clip(); c.globalAlpha = .20; c.translate(0, gy * 2 - 3); c.scale(1, -1); if (!fx) drawCar(c, 1); else { pic(c, u2() ? fx.to : fx.from); } c.restore();
    bob += idle; drawCar(c, 0); if (lit() || showOn) lampGlow(c); bob -= idle; c.restore(); }
  if (over && now) sticker(c); if (rev) loud(c, dt); tools(c, dt); drawBits(c, dt); if (roomO) HOME_ROOM.front(c, w, h, roomO, t); c.setTransform(d, 0, 0, d, 0, 0);
  if (!now){ c.fillStyle = "rgba(255,255,255,.75)"; for (var i = 0; i < 3; i++){ c.globalAlpha = .3 + .7 * Math.abs(Math.sin(t * 4 - i * .7)); c.fillRect(cx - 21 + i * 16, gy - 40, 9, 9); } c.globalAlpha = 1; }
  work(fx ? 6 : 13);
}
var u2 = function(){ return (T - fx.t0) / fx.dur > .5; };
/* how bright each lamp is right now: flicker when one was just fitted, a pattern during the show */
function level(k){
  var f = fx, u = f ? (T - f.t0) / f.dur : 1, t; if (f && f.type === "show"){ t = T - f.t0; var out = 1 - smooth((t - 3.8) / .35), q = Math.floor(t * 6) % 2;
    if (k === "cab") return smooth(t / .5) * out; if (k === "lamp") return out * (t < .55 ? 0 : t < 1.1 ? (Math.floor(t * 22) % 3 ? 1 : .1) : t < 2.3 ? q ? 1 : .08 : 1); if (k === "tail") return out * (t < .9 ? 0 : t < 2.3 ? q ? .1 : 1 : Math.abs(Math.sin(t * 8))); return t > 2.3 && t < 3.5 && Math.floor(t * 5) % 2 ? 1 : 0; }
  if (showOn || k === "ind") return 0; if (f && f.type === k && !still) return u < .12 ? 0 : u < .5 ? (Math.floor(u * 34) % 3 ? 1 : .12) : 1 + .7 * Math.sin((u - .5) * 6.283) * (1 - u); return 1;
}
/* the light the lamps throw, in the color of the lamps */
function lampGlow(c){
  var s = fx ? fx.to : now, K = s.look, A = s.at, b = bob, rgb = function(h, d){ return h ? pxRGB(h).join() : d; }, spot = function(p, col, r, a){ if (a <= .01 || !p) return; var R = r * car.L; c.globalAlpha = Math.min(1, a); c.drawImage(HOME_ROOM.spot(col), X(s, p[0]) - R, Y(s, p[1]) + b - R, R * 2, R * 2); };
  var a = level("lamp"), t = level("tail"), i = level("ind"), k = level("cab"), lc = rgb(K.lampCol, "255,243,205"), tc = rgb(K.tailCol, "255,58,40"), show = fx && fx.type === "show"; c.save(); c.globalCompositeOperation = "lighter";
  if (A.lamps && A.lamps.length && a > .02){ var p = A.lamps.reduce(function(m, q){ return q[0] > m[0] ? q : m; }), x = X(s, p[0]), y = Y(s, p[1]) + b, n = car.L * (K.lampFx === "far" ? .95 : .62), g = c.createLinearGradient(x, 0, x + n, 0); g.addColorStop(0, "rgba(" + lc + "," + (.34 * a).toFixed(3) + ")"); g.addColorStop(.4, "rgba(" + lc + "," + (.14 * a).toFixed(3) + ")"); g.addColorStop(1, "rgba(" + lc + ",0)"); c.globalAlpha = 1; c.fillStyle = g;
    [.5, 1].forEach(function(w){ c.beginPath(); c.moveTo(x, y - 3 * w); c.lineTo(x + n, y - n * .10 * w); c.lineTo(x + n, y + n * .26 * w); c.lineTo(x, y + 4 * w); c.closePath(); c.fill(); });
    c.save(); c.translate(x + n * .46, car.gy + 5); c.scale(1, .10); c.globalAlpha = .75 * Math.min(1, a); c.drawImage(HOME_ROOM.spot(lc), -n * .5, -n * .5, n, n); c.restore();
    A.lamps.forEach(function(q, j){ spot(q, lc, .085 + .005 * Math.sin(T * 3), (show ? .8 : .42) * a); if (show) spot(q, "255,255,255", .045, a); }); }
  (A.stops || []).forEach(function(q, j){ spot(q, tc, j ? .08 : .12, (j ? .6 : .85) * t); if (show) spot(q, tc, .05, t); }); if (t > .02 && A.stops && A.stops[0]){ c.save(); c.translate(X(s, A.stops[0][0]) - car.L * .04, car.gy + 4); c.scale(1, .12); c.globalAlpha = .55 * Math.min(1, t); c.drawImage(HOME_ROOM.spot(tc), -car.L * .22, -car.L * .22, car.L * .44, car.L * .44); c.restore(); }
  if (i && A.ind) A.ind.right.concat(A.ind.left).forEach(function(q){ spot(q, "255,160,40", .09, .8); });
  if ((K.cabCol || show) && k > .02) spot(A.cab, rgb(K.cabCol, K.lampCol ? lc : "255,226,180"), .17, (show ? .6 : fx && fx.type === "cab" ? .55 : .26) * k);
  c.restore();
}
/* while the car turns, coarse pictures at steps of the turn; when it stands, the sharp one */
var turnKey = "", dimNow = 0;
function turn(t){
  if (!wish || !wish.ready || !now) return; var y = Math.round(car.yaw / .08) * .08; if (car.yaw !== car.yawT || drag){ if (fx) finish(); if (Math.abs(now.yaw - y) > .01){ var q = ask(wish.look, wish.i, QUICK, y), k = q.a.key; if (P3_PIC.has(k)) now = shot(wish.look, wish.i, QUICK, y, lit()); else if (turnKey !== k){ turnKey = k; drop(function(j){ return j.turn; }); want(q, function(){}, true); if (jobs[0]) jobs[0].turn = true; } } return; }
  if (now.yaw !== car.yawT && !fx && !(wish.asked === car.yawT)){ wish.asked = car.yawT; load(); } else if (now.yaw === car.yawT) wish.asked = undefined;
}
/* the camera goes to what is being chosen: slot is a key of AIM */
function look(slot, keepYaw){ var a = AIM[slot] || WHOLE; if (showOn && fx){ showOn = false; fx = null; } var was = lit(), p = page; aim = a; page = slot || ""; if (!keepYaw) car.yawT = a[3] ? Math.round(a[3] / .08) * .08 : 0; if (wish && (was !== lit())) load(); else if (wish && wish.ready && p !== page) sharpen(); if (page === "cal" && !roll) spin = Math.PI; /* a gap between the spokes in front of the caliper */ }
function held(on, by){ if (on === "start"){ drag = { w:car.yawT }; return; } if (on === "move" && drag) { car.yawT = clamp(drag.w + by, -.95, .95); return; } if (on === "end" && drag){ drag = null; car.yawT = Math.round(car.yawT / .08) * .08; if (wish){ wish.asked = undefined; } } }
/* for the small pictures of the choices: paint one in idle time, then call done */
function small(style, paint, L, o, done){ L = Math.max(16, Math.round(L / 2) * 2); want({ L:L, a:pxSolidAsk(style, paint, L, o) }, done, false); }
/* a bell of paint, like the samples in a real paint shop: the finish without the car */
function sample(c, w, h, color, fin){
  var coat = p3Finish(fin, { sill:0 }, 3), R = P3.ramp(color), im = c.createImageData(w, h), D = im.data, cx = w / 2, cy = h * .56, a = w * .44, b = h * .42, x, y;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++){ var u = (x + .5 - cx) / a, v = (cy - y - .5) / b, r = Math.pow(Math.abs(u), 2.5) + Math.pow(Math.abs(v), 2.2); if (r > 1) continue; var k = Math.pow(r, .8), nx = u * k * .95, ny = v * (.35 + .65 * k), nz = Math.sqrt(Math.max(.02, 1 - Math.min(.98, nx * nx + ny * ny))), l = Math.hypot(nx, ny, nz), N = [nx / l, ny / l, nz / l], q = v + .10 * Math.sin(u * 3.1) - .10 * u * u, f = q > .02 ? 2.95 - q * 1.7 : q > -.17 ? 5.5 : 4.8 + (q + .17) * 1.9; if (Math.hypot((u + .30) / .34, (v - .58) / .13) < 1) f = .4; if (Math.hypot((u - .22) / .12, (v - .58) / .10) < 1) f = .8; f += Math.max(0, r - .82) * 5;
    var o = coat(R, clamp(f, .3, 6.8), 500 + u * 300, 105 + v * 95, 0, N, 1), j = (y * w + x) * 4; D[j] = o[0]; D[j + 1] = o[1]; D[j + 2] = o[2]; D[j + 3] = 255; }
  var q = mk(w, h); q.getContext("2d").putImageData(im, 0, 0); c.save(); c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(cx, cy + b * .97, a * .86, h * .055, 0, 0, 7); c.fill(); c.drawImage(q, 0, 0); c.restore();
}
/* ---------- the sticker being moved: drawn over the car until the car itself carries it. over = { q:sticker, on:show it, key:what the car must carry before it goes } ---------- */
var over = null, rev = null;
function sideAt(x, h){ var s = now, G = s && s.at.side; if (!G) return null; var i = clamp(Math.floor(x / 100), 0, 9), u = x / 100 - i, m = function(q){ return [lerp(G[i][q][0], G[i + 1][q][0], u), lerp(G[i][q][1], G[i + 1][q][1], u)]; }, a = m(0), b = m(1); return [X(s, lerp(a[0], b[0], h)), Y(s, lerp(a[1], b[1], h))]; }
/* css pixels of the canvas to the side of the car: x 0..1000, h 0..1, and how many pixels one unit of the car is */
function carAt(px, py){ var x = (px - cam.ox) / cam.z + cam.x, y = (py - cam.oy) / cam.z + cam.y, a = sideAt(0, .5), b = sideAt(1000, .5); if (!a) return null; var u = clamp((x - a[0]) / (b[0] - a[0] || 1) * 1000, 0, 1000), p = sideAt(u, 0), q = sideAt(u, 1); return { x:u, h:(y - p[1]) / (q[1] - p[1] || 1), k:car.L / 1000 * cam.z, sx:x, sy:y }; }
function boxOf(q){ return [STICKERS.wide(q.id) * q.s / 200 + 7, q.s * .5 + 7]; }
/* the round handle at the corner that turns and stretches */
function grip(q){ var p = sideAt(q.x, q.y / 100); if (!p) return null; var b = boxOf(q), k = car.L / 1000, r = q.r * Math.PI / 180, d = Math.max(0, 34 / k / cam.z - Math.hypot(b[0], b[1])) / Math.hypot(b[0], b[1]), x = b[0] * (1 + d) * k, y = b[1] * (1 + d) * k; return [p[0] + x * Math.cos(r) - y * Math.sin(r), p[1] + x * Math.sin(r) + y * Math.cos(r), p]; }
function sticker(c){
  var q = over.q, p = car.yaw === car.yawT && !car.yaw && !fx && sideAt(q.x, q.y / 100); if (!p) return; var k = car.L / 1000, b = boxOf(q); if (over.on && over.key && now.look.stk === over.key){ over.on = false; }
  c.save(); c.translate(p[0], p[1] + bob); c.rotate(q.r * Math.PI / 180); c.scale(k, k); if (over.on){ var lift = over.held ? 1.06 : 1; c.save(); if (over.held){ c.globalAlpha = .35; c.translate(7, 9); c.fillStyle = "#000"; c.fillRect(-b[0] + 9, -b[1] + 9, b[0] * 2 - 18, b[1] * 2 - 18); c.translate(-7, -9); c.globalAlpha = 1; } c.scale(q.s / 100 * lift, q.s / 100 * lift); STICKERS.draw(c, q.id, q.c); c.restore(); }
  var w = 1 / k / cam.z; c.lineWidth = 3.5 * w; c.strokeStyle = "rgba(0,0,0,.6)"; c.strokeRect(-b[0], -b[1], b[0] * 2, b[1] * 2); c.lineWidth = 2 * w; c.strokeStyle = "#ffd21f"; c.setLineDash([9 * w, 6 * w]); c.lineDashOffset = still ? 0 : -T * 18 * w; c.strokeRect(-b[0], -b[1], b[0] * 2, b[1] * 2); c.restore();
  var g = grip(q), r = 13 / cam.z; c.save(); c.translate(g[0], g[1] + bob); c.fillStyle = "#ffd21f"; c.strokeStyle = "#191400"; c.lineWidth = 2 / cam.z; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(0, 0, r * .5, .5, 4.6); c.stroke(); c.beginPath(); c.moveTo(r * .28, -r * .62); c.lineTo(-r * .22, -r * .78); c.lineTo(-r * .02, -r * .22); c.closePath(); c.fillStyle = "#191400"; c.fill(); c.restore();
}
function slap(){ bobV += 16; snd("tap", { gain:1 }); }
/* the engine on the stand: the car shakes, and rings of sound leave the pipes, bigger the louder it is. f(seconds) gives { r:revs 0..1, load, db } or null when it is over */
function loud(c, dt){
  var q = rev.f(T - rev.t0); if (!q || !now){ rev = null; return; } rev.q = q; var A = now.at.ex || [], v = clamp((q.db - 76) / 44, 0, 1); if (!still) bob += Math.sin(T * (38 + q.r * 60)) * (.25 + v * v * 1.8) * (car.L / 420);
  if (!still && T > rev.next){ rev.next = T + .17 - .09 * q.r; A.slice(0, 1).concat(A.length > 3 ? [A[2]] : []).forEach(function(p){ if (rev.w.length < 40) rev.w.push({ t:T, p:p, v:v }); }); }
  rev.w = rev.w.filter(function(w){ return T - w.t < .55; }); c.save(); c.lineCap = "round"; rev.w.forEach(function(w){ var u = (T - w.t) / .55, a = Math.atan2(w.p[3] || 0, w.p[2] || -1), R = car.L * (.02 + u * (.05 + .30 * w.v * w.v)); c.globalAlpha = (1 - u) * (.25 + .6 * w.v); c.strokeStyle = w.v > .86 ? "#ff5a4a" : w.v > .6 ? "#ffd21f" : "#dfe6ee"; c.lineWidth = (1.2 + 3 * w.v) * (1 - u * .5); c.beginPath(); c.arc(X(now, w.p[0]), Y(now, w.p[1]) + bob, R, a - .62, a + .62); c.stroke(); }); c.restore();
}
/* bought: paper in the colors of the car */
function party(){ if (still || !now) return; var g = geom(car.i), P = [now.look.paint, "#ffd21f", "#ffffff", now.look.lampCol || "#38bdf8", now.look.wrap ? now.look.wrapCol : "#e2382c"]; for (var i = 0; i < 80; i++) bit(car.x + (g.l + (g.r - g.l) * Math.random()) * car.L, car.gy - g.h * car.L * (.3 + .5 * Math.random()), (Math.random() - .5) * 320, -120 - Math.random() * 260, 1.1 + Math.random() * .9, P[i % 5], 2 + Math.random() * 2.4, 2); bobV += 40; sweep.next = T + .05; }
return { party:party, slap:slap, carAt:carAt, gripAt:function(q){ var g = grip(q); return g && [(g[0] - cam.x) * cam.z + cam.ox, (g[1] - cam.y) * cam.z + cam.oy, (g[2][0] - cam.x) * cam.z + cam.ox, (g[2][1] - cam.y) * cam.z + cam.oy]; }, boxOf:boxOf, over:function(o){ over = o; }, run:function(f){ rev = f ? { f:f, t0:T, next:0, w:[] } : null; }, get running(){ return rev && rev.q; }, get straight(){ return !!now && !car.yawT && Math.abs(car.yaw) < .02; }, lightShow:lightShow, get showing(){ return showOn; }, get spot(){ var g = geom(car.i === undefined || !BODIES[car.i] ? S.bodyIdx : car.i), a = close ? aim : WHOLE; return [cam.ox || car.x + car.L / 2, car.gy - car.L * g.h * .5]; }, show:show, frame:frame, geom:geom, aim:look, skip:skip, held:held, small:small, sample:sample, signBox:function(){ if (!roomO || cam.z > 1.004 || !window.HOME_ROOM) return null; var B = HOME_ROOM.board; return { x:roomO.x + B[0] * roomO.s, y:roomO.y + B[1] * roomO.s, w:B[2] * roomO.s, h:Math.max(44, B[3] * roomO.s) }; }, quiet:function(){ jobs = jobs.filter(function(j){ return j.stage; }); }, reset:function(){ wish = now = fx = null; bits = []; car.i = -1; car.yaw = car.yawT = 0; cam.set = false; jobs = []; shots.clear(); over = rev = null; roomCv = null; roll = night = showOn = false; dimNow = 0; close = true; aim = WHOLE; page = ""; },
  toggle:function(k){ if (k === "roll") return roll = !roll; if (k === "zoom"){ close = !close; if (wish) sharpen(); return close; } night = !night; if (wish) load(); return night; }, glint:function(){ sweep.next = T + .05; }, get busy(){ return !!fx; }, get effect(){ return fx && fx.type; }, get pending(){ return jobs.length + (busy ? 1 : 0); }, get car(){ return car; }, get shown(){ return now; } };
})();
