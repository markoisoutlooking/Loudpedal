window.BURN = (function(){
"use strict";
var AB = Math.abs, MX = Math.max, MN = Math.min, R = Math.random, SM = function(a, b, t){ t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, rnd = function(a, b){ return a + R() * (b - a); }, H = function(i){ return pxHash(i * 1.37 + 5.1); };
var API = { size:0, on:false, own:true, fires:[], bits:[], blasts:[], marks:[] }, F = null, rec = null, SPRAY = null, AFTER = null, soft = 0;
var car = function(){ return CARS.now(); }, ev = function(){ return !!eng().electric; }, rear = function(){ return !ev() && CHASSIS.spec(S.bodyIdx).nose < .48; }, now = function(){ return S.time || 0; }, home = function(){ return document.body.classList.contains("ui-home"); };
var nose = function(){ return ((BODIES[S.bodyIdx] || {}).len || 4.6) * (ev() ? 0 : rear() ? -.30 : .32); };
var GROW = 100 / 25, SLOWMPH = 4.6;      /* m/s: just over 10 mph */
var told = function(t, loud){ say(t, loud !== false); };

var IM = {}, SRC = { full:[.5, .045, .62], fullw:[.88, .045, 1.25], small:[.5, .045, .62], smallw:[.88, .045, 1.25], smoke:[.5, .045, .62], smokew:[.88, .045, 1.25], column:[.5, .045, .62], jet:[.05, .30, .9], powder:[.12, .62, 1], boom:[.5, .16, 1.45], evboom:[.5, .16, 1.45] };
function im(n){ var q = IM[n]; if (!q){ q = IM[n] = new Image(); q.src = FIRE_PICS[n]; } if (q.soft) return q; if (!q.complete || !q.naturalWidth) return null; return IM[n] = soften(n, q); }
var EDGE = { full:[.34,0,0], small:[.28,0,0], smoke:[.40,.06,.06], column:[.62,.12,.16], jet:[.20,0,0], fullw:[0,.32,0], smallw:[0,.30,0], smokew:[0,.40,0], powder:[0,0,.18], evboom:[0,0,.10], boom:[.13,.04,.10] };
function soften(n, q){
  var m = FIRE_STRIPS[n], e = EDGE[n], v = document.createElement("canvas"), w = m[0], h = m[1]; v.width = q.naturalWidth; v.height = q.naturalHeight; var g = v.getContext("2d"); g.drawImage(q, 0, 0); g.globalCompositeOperation = "destination-out";
  for (var i = 0; i < m[2]; i++){ var X = i % m[3] * w, Y = Math.floor(i / m[3]) * h; [[X, Y, 0, e[0] * h, w, e[0] * h], [X, Y, e[1] * w, 0, e[1] * w, h], [X + w, Y, -e[2] * w, 0, e[2] * w, h]].forEach(function(z, j){ if (z[4] < 1 || z[5] < 1) return; var r = g.createLinearGradient(z[0], z[1], z[0] + z[2], z[1] + z[3]); r.addColorStop(0, "rgba(0,0,0,1)"); r.addColorStop(.12, "rgba(0,0,0,.94)"); r.addColorStop(.4, "rgba(0,0,0,.62)"); r.addColorStop(.75, "rgba(0,0,0,.18)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(j === 2 ? X + w - z[4] : X, Y, z[4], z[5]); }); }
  v.naturalWidth = v.width; v.naturalHeight = v.height; v.complete = v.soft = true; return v; }
function ready(){ ["full", "fullw", "small", "smallw", "smoke", "smokew", "boom", "column"].concat(ev() ? ["jet", "evboom"] : []).forEach(im); ["fire_loop", "fire_small", "fire_catch", "fire_boom1", "fire_boom2", "fire_bang", "fire_spray", "fire_pop1", "fire_pop2", "fire_pop3", "fire_far", "fire_bits"].concat(ev() ? ["cell_hiss", "cell_jet", "cell_boom"] : []).forEach(snd); }
var WHITE = {}; function white(n){ if (WHITE[n]) return WHITE[n]; var q = im(n); if (!q) return null; var c = document.createElement("canvas"); c.width = q.naturalWidth; c.height = q.naturalHeight; var g = c.getContext("2d"); g.drawImage(q, 0, 0); g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(236,241,248,.80)"; g.fillRect(0, 0, c.width, c.height); return WHITE[n] = c; }

function put(c, n, f, x, y, L, k, o){
  o = o || {}; var q = o.white ? white(n) : im(n), m = FIRE_STRIPS[n], s = SRC[n]; if (!q || k <= 0) return false; f = ((Math.floor(f) % m[2]) + m[2]) % m[2];
  var w = L * s[2] * k, h = w * m[1] / m[0] * (o.squash || 1), sx = f % m[3] * m[0], sy = Math.floor(f / m[3]) * m[1]; if (w < 3) return false;
  c.save(); c.imageSmoothingEnabled = w * (PX.fine || 1) < m[0] * .7; if (o.a !== undefined) c.globalAlpha *= clamp(o.a, 0, 1); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.lean) c.transform(1, 0, o.lean, 1, 0, 0); if (o.flip) c.scale(-1, 1); if (o.fy) c.scale(1, -1);
  c.drawImage(q, sx, sy, m[0], m[1], -w * s[0], -h * (1 - s[1]), w, h); c.restore(); return true; }

var GL = null; function glow(c, x, y, r, a){ if (a < .02 || r < 1) return; if (!GL){ GL = document.createElement("canvas"); GL.width = GL.height = 160; var g = GL.getContext("2d"), m = g.createImageData(160, 160), D = m.data, B = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]; for (var j = 0; j < 160; j++) for (var i = 0; i < 160; i++){ var d = Math.hypot(i - 79.5, j - 79.5) / 80, v = d >= 1 ? 0 : Math.pow(1 - d, 1.9), q = (j * 160 + i) * 4; v = Math.floor(v * 26 + (B[(j & 3) * 4 + (i & 3)] + .5) / 16) / 26; D[q] = 255; D[q + 1] = Math.round(112 + 70 * v); D[q + 2] = Math.round(26 + 60 * v * v); D[q + 3] = Math.round(255 * MN(1, v)); } g.putImageData(m, 0, 0); }
  c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = MN(1, a); c.imageSmoothingEnabled = true; r *= 1.7; c.drawImage(GL, x - r, y - r, r * 2, r * 2); c.restore(); }

var B = {}, asked = {}, LOOP = {}, want = {}, ONE = { fire_catch:.85, fire_pop1:.55, fire_pop2:.55, fire_pop3:.6, fire_boom1:1.25, fire_boom2:1.25, fire_bang:1.05, fire_far:.8, fire_spray:.6, fire_bits:.5, cell_boom:1.15 };
Object.keys(ONE).forEach(function(k){ SFX[k] = [ONE[k]]; });
function snd(n){ if (B[n]) return B[n]; if (asked[n] || typeof AC === "undefined" || !AC || !A || !A.smp) return null; var s = FIRE_SOUNDS[n][1]; if (/~lpk~/.test(s) && !window.LPK) return null; asked[n] = 1;
  try{ var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); var r = AC.decodeAudioData(a.buffer, function(q){ B[n] = q; if (A.smp.buffers) A.smp.buffers[n] = q; }, function(){ asked[n] = 0; }); if (r && r.catch) r.catch(function(){}); }catch(e){ asked[n] = 0; } return null; }
function play(n, o){ if (typeof AC === "undefined" || !AC || !A || !A.smp) return false; if (!snd(n)) return false; if (A.smp.buffers && !A.smp.buffers[n]) A.smp.buffers[n] = B[n]; return sfx(n, o); }
function loops(){
  if (typeof AC === "undefined" || !AC || !A || !A.ambBus) return; var hush = S.uiPaused || !S.sound || home() || S.replayActive;
  for (var n in want){ var v = hush ? 0 : want[n], q = LOOP[n]; if (!q){ if (v < .01) continue; var b = snd(n); if (!b) continue; var s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.loop = true; s.loopStart = .15; s.loopEnd = .15 + FIRE_SOUNDS[n][0]; g.gain.value = 0; s.connect(g); g.connect(A.fxBus || A.ambBus); s.start(0, .15 + R() * 2); q = LOOP[n] = { s:s, g:g, v:0, off:0 }; }
    if (AB(q.v - v) > .004){ q.v = v; try{ q.g.gain.setTargetAtTime(v, AC.currentTime, v > .01 ? .18 : .12); }catch(e){} q.off = 0; } if (v < .01 && ++q.off > 12){ try{ q.s.stop(); q.g.disconnect(); }catch(e){} delete LOOP[n]; } } }

function start(why, size){ if (S.engineFire || DBG.god) return false; S.engineFire = true; if (!F) begin(why, size); return true; }
function begin(why, size){
  ready(); rec = car(); F = { size:size === undefined ? why === "blown" ? 30 : 0 : size, why:why || "", ev:ev(), peak:0, said:-1, lamp:false, t0:now(), pop:now() + 3, wind:false }; F.peak = F.size; AFTER = null; SPRAY = null; S.hazard = true;
  if (F.size < 24) stage(0); }
function stage(n){ if (!F || F.said >= n) return; F.said = n; var e = F.ev;
  told(n === 0 ? e ? "Smoke from the battery! Something shorted under the floor." : "Smoke from the engine! Something is burning." : n === 1 ? e ? "BATTERY FIRE! Stop, and use both extinguisher charges." : "ENGINE FIRE! Slow down and use the extinguisher." : n === 2 ? e ? "The battery is burning through the floor! It will blow." : "The whole engine is burning! It will blow." : "It is about to blow! Put it out now!"); if (n === 1 && !play("fire_catch")) audioClunk(.8); if (n) haptic("crash", .3 + .2 * n); }
API.power = function(){ var k = 1; if (F && S.engineFire) k *= 1 - .74 * SM(18, 88, F.size); var b = car().burnt || 0; if (b > 8) k *= 1 - .22 * clamp(b / 100, 0, 1); return k; };
function burn(dt){
  var on = S.engineOn && S.cranking <= 0, wet = WEA.rain > .3, k = F.ev ? 25 / 30 : (on ? 1 + .22 * (S.throttle || 0) : .6) * (wet ? .85 : 1) * (eng().diesel ? .85 : 1), z;
  if (!SPRAY) F.size += GROW * k * dt; z = F.size; F.peak = MX(F.peak, z); API.size = z;
  if (z > 26){ var b1 = Math.round((z - 16) * .8); if (b1 > (car().burnt || 0) + 5) car().burnt = b1; } if (z > 64 && !F.next){ F.next = true; ahead(); }
  if (z >= 24) stage(1); if (z >= 60) stage(2); if (z >= 86) stage(3);
  if (z > 24 && !F.ev && !S.engBlown){ if (S.temp < 116) S.temp = MN(116, S.temp + dt * (1.2 + z * .055)); if (z > 40) S.engDmg = MN(94, S.engDmg + dt * .22);
    if (on && S.time > (S.missUntil || 0) && R() < dt * z / 100 * 4.2 && window.__engine) __engine.misfire(clamp(.25 + z / 130, 0, 1)); }
  if (z > 72 && !F.lamp){ F.lamp = true; S.headlightOut = true; play("fire_pop1", { gain:.7 }); }
  if (now() > F.pop){ F.pop = now() + (z > 80 ? rnd(.35, 1.1) : z > 45 ? rnd(.9, 2.4) : rnd(2, 4)); if (z > 30){ play("fire_pop" + (1 + Math.floor(R() * 3)), { gain:.35 + z / 160, rate:rnd(.85, 1.25) }); F.kick = now(); S.shake = MX(S.shake || 0, .05 + z / 900); spit(z); } }
  if (z >= 100) boom(1);
}
var lastL = 0; function ahead(){ if (!lastL || typeof pxSolidAhead !== "function") return; try{ var c = Object.assign({}, car(), { damage:MN(100, S.damage + 22), headlightOut:true, burnt:100 }), h = P3D.car(c), b = BODIES[S.bodyIdx]; h[4] = P3D.car(car())[4] | 1; h[5] = API.level(100); pxSolidAhead(lastL, b.style, S.look.paint, Object.assign(LOOKS.opts(S.look, S.bodyIdx), { dirt:S.dirtLevel || 0, hurt:h, damage:c.damage, yaw:0 })); }catch(e){} }
function out(){ var b = F.peak; API.size = 0; F = null; S.engineFire = false; S.alarmOn = false; car().burnt = MX(car().burnt || 0, Math.round(clamp(b * .72, 6, 72))); S.temp = MN(S.temp, 104); told(b < 24 ? "Fire out. You caught it early, only a little is burnt." : S.engBlown ? "Fire out. The engine was already gone." : "Fire out. The engine lives, but wires and hoses are burnt. That costs money in the workshop."); if (window.__saveGame) __saveGame(); }
API.spray = function(){
  if (!F){ S.engineFire = false; return; } if (SPRAY) return; if (!(S.extinguisher > 0)){ told(F.ev ? "The extinguisher is empty! Stop and get away from it." : S.engineOn ? "The extinguisher is empty! Switch the engine off, then it burns slower." : "The extinguisher is empty! A gas station or the parts store refills it."); return; }
  im("powder"); S.extinguisher--; var slow = AB(S.speed) < SLOWMPH; SPRAY = { at:now(), slow:slow, left:F.ev ? F.wet || F.size < 24 ? slow ? 55 : 28 : MN(slow ? 55 : 28, F.size - 14) : slow ? 100 : 48, all:!F.ev && slow, dur:1.5 }; if (F.size >= 24) F.wet = true; play("fire_spray") || burst({ type:"highpass", freq:3200, gain:.12, dur:1.2 }); };
function spraying(dt){
  var q = SPRAY, d = MN(q.left, (q.all ? 100 : q.slow ? 55 : 48) / 1.15 * dt); if (F && now() - q.at > .28){ q.left -= d; F.size = MX(0, F.size - d); API.size = F.size; }
  if (F && F.size <= .5) out(); if (now() - q.at > q.dur || now() < q.at){ SPRAY = null; if (F) told(F.ev ? "The cells keep heating up inside. " + (S.extinguisher > 0 ? "Again!" : "Get away from it!") : S.extinguisher > 0 ? "The wind blew half of it away. Get under " + (S.units === "mph" ? "10 mph" : "16 km/h") + " and go again!" : "The wind blew half of it away, and that was the last one!"); } }

var big = false, BOOMS = 0;
API.after = () => !!AFTER; API.fresh = () => !!F && !F.ev && F.size > 60 || !!AFTER && now() - AFTER.at < 6.5;
function boom(k){
  var e = ev(), was = S.engBlown, at = S.distance + nose(), v = S.speed; F = null; SPRAY = null; API.size = 0; S.engineFire = false; if (typeof PX !== "undefined" && PX.parts) PX.parts = PX.parts.filter(p => !/rgba\((?:[1-5]?\d,){2}/.test(p.color || p.col || p.c || ""));
  if (k >= 1){ big = true; if (!was && window.engineBreak) engineBreak.blow(e ? "The battery pack exploded! The car needs a new motor, and the burnt parts replaced." : "The engine exploded! It needs a rebuild or a new engine, and the burnt parts replaced."); else told(e ? "The battery pack exploded!" : "The fuel went up! The engine bay is burnt out."); big = false;
    car().burnt = 100; if (!e) CARS.hit(rear() ? "rear" : "front"); S.damage = MN(100, S.damage + 22); S.headlightOut = true; S.speed = v * .84; S.boost = 0; S.nosOn = false; S.hazard = true; S.shake = 1; AFTER = { at:now(), dur:e ? 26 : 19, ev:e, rec:car() }; jump = 1; }
  blast({ d:at, lat:S.lat, v:v, k:k, ev:e, me:1, paint:S.look && S.look.paint, len:(BODIES[S.bodyIdx] || {}).len || 4.6, rear:rear() }); if (window.__saveGame) __saveGame(); }
API.blown = function(){ if (big) return; if (F && F.size > 24){ boom(1); return; } ready(); if (F) F.size = MX(F.size, 26); var e = ev(); boom(.55); car().burnt = MX(car().burnt || 0, e ? 22 : 14); if (R() < .35) start("blown", 28); };
function blast(o){
  o.at = now(); o.seed = ++BOOMS; var near = clamp(1.15 - AB(o.d - S.distance) / 110, 0, 1); API.blasts.push(o); if (API.blasts.length > 4) API.blasts.shift();
  if (near > .05){ var n = o.ev ? "cell_boom" : o.k < .8 ? "fire_bang" : near < .55 ? "fire_far" : "fire_boom" + (1 + o.seed % 2); if (!play(n, { gain:clamp(near * 1.1, .15, 1), rate:rnd(.95, 1.05) }) && near > .4) audioClunk(1.9); if (o.k >= .8) play("fire_bits", { gain:.7 * near, delay:.75, rate:rnd(.9, 1.1) });
    S.shake = MX(S.shake || 0, near * o.k); haptic("crash", near * o.k); }
  if (o.k >= .8){ API.marks.push({ d:o.d, lat:o.lat, r:rnd(1.5, 1.9), seed:o.seed, at:o.at }); if (API.marks.length > 8) API.marks.shift(); hurtNear(o); if (window.PEOPLE){ PEOPLE.fright(o.d, 70, 1); } if (window.VOICE && VOICE.cause) later = now() + 2.4; }
  scatter(o); }
var later = 0, jump = 0, hopAt = -9;
function hurtNear(o){
  (S.cops || []).forEach(function(c){ var d = Math.hypot(c.dist - o.d, (c.lat - o.lat) * 4.17); if (c === o.o || c.wreck || d > 8.5) return; c.hp -= 78 * (1 - d / 9.5); c.lat += Math.sign(c.lat - o.lat || 1) * .12; c.speed *= .8; if (c.hp <= 0 && typeof copWreck === "function") copWreck(c); });
  (S.traffic || []).forEach(function(c){ if (c === o.o || AB(c.dist - o.d) > 7 || AB(c.lat - o.lat) > 1) return; c.hitAt = now(); c.hitBy = 6; c.hazard = true; c.brakeLight = true; });
  if (!o.me){ var d = Math.hypot(o.d - S.distance, (o.lat - S.lat) * 4.17); if (d < 6 && !DBG.god){ S.damage = MN(100, S.damage + 9 * (1 - d / 7)); S.speed *= .94; } } }

var G = 9.81;
function bit(k, o, x){ var q = { k:k, d:o.d + rnd(-.35, .35), h:rnd(.75, 1.0), lat:o.lat, vd:(o.v || 0) * .72 + rnd(-6, 6), vh:rnd(4, 9), vl:rnd(-.35, .35), a:R() * 6, va:rnd(-13, 13), b:R() * 6, vb:rnd(-7, 7), t:0, hot:0, n:0 }; for (var i in x) q[i] = x[i]; API.bits.push(q); if (API.bits.length > 90) API.bits.shift(); return q; }
function scatter(o){
  var i, k = o.k, p = o.paint || "#8a939e", full = k >= .8;
  if (o.ev){ if (full) for (i = 0; i < 26; i++) bit("cell", o, { h:.3, vd:(o.v || 0) * .6 + rnd(-15, 15), vh:rnd(3, 14), hot:1.6, life:rnd(1.2, 2.6), rocket:R() < .5 ? rnd(8, 26) : 0, dir:rnd(.25, 2.9) }); bit("panel", o, { col:"#30353e", w:.7, l:.9, vh:rnd(5, 8) }); return; }
  if (full){ bit("hood", o, { col:p, w:1.25, l:.95, vh:rnd(12.5, 14), vd:(o.v || 0) * .55 - rnd(1.5, 4), va:rnd(5, 8) * (R() < .5 ? -1 : 1), vb:rnd(2, 4), h:1.05, hot:.5 }); bit("panel", o, { col:p, w:.5, l:.7, vh:rnd(6, 9) }); bit("panel", o, { col:"#23272f", w:.35, l:.8, vh:rnd(5, 8) }); bit("cover", o, { vh:rnd(8, 11), hot:1 }); bit("batt", o, { vh:rnd(5, 7.5) }); bit("rad", o, { vh:rnd(4, 6), vd:(o.v || 0) * .8 + rnd(4, 8) }); }
  for (i = 0; i < (full ? 3 : 2); i++) bit("piston", o, { vh:rnd(7, 12.5), hot:1.8 }); for (i = 0; i < (full ? 3 : 1); i++) bit("rod", o, { vh:rnd(6, 12), hot:1.6 });
  for (i = 0; i < 3 * k; i++) bit("hose", o, { vh:rnd(4, 9) }); for (i = 0; i < 26 * k; i++) bit("nut", o, { vh:rnd(3, 13), vd:(o.v || 0) * .7 + rnd(-10, 10), hot:rnd(.6, 2), s:R() < .3 ? 2 : 1 });
  for (i = 0; i < 12 * k; i++) bit("lump", o, { vh:rnd(3, 11), vd:(o.v || 0) * .7 + rnd(-8, 8), hot:3, life:rnd(1.4, 3.2) }); }
function spit(z){ var o = { d:S.distance + nose() + rnd(-.3, .3), lat:S.lat, v:S.speed }; for (var i = 0; i < 1 + z / 22; i++) bit("lump", o, { h:rnd(.7, 1), vh:rnd(1.5, 4.5), vd:S.speed * .7 + rnd(-3, 3), hot:2, life:rnd(.6, 1.3) }); }
function fly(dt){
  for (var i = API.bits.length - 1; i >= 0; i--){ var q = API.bits[i]; q.t += dt; q.hot -= dt * .55; if (q.t > (q.life || 60) || q.d < S.distance - 50){ API.bits.splice(i, 1); continue; } if (q.rest) continue;
    if (q.rocket && q.t < .8){ q.dir += rnd(-5, 5) * dt; q.vd += Math.cos(q.dir) * q.rocket * dt; q.vh += Math.sin(q.dir) * q.rocket * dt; }
    q.d += q.vd * dt; q.h += q.vh * dt; q.lat += q.vl * dt; q.a += q.va * dt; q.b += q.vb * dt; q.vh -= G * dt; if (q.k === "hood" || q.k === "panel") q.vh *= 1 - .25 * dt;
    if (q.h <= 0 && q.vh < 0){ q.h = 0; q.n++; if (q.vh < -3 && AB(q.d - S.distance) < 30 && q.k !== "nut" && q.k !== "lump" && q.k !== "cell" && typeof sfx === "function") sfx("metal_drop", { gain:.35, rate:rnd(.8, 1.4) }); q.vh *= -.32; q.vd *= .55; q.va *= .5; q.vb *= .4; q.vl *= .5; if (AB(q.vh) < .7){ q.rest = 1; q.vh = 0; } } } }

API.soon = function(o, L, style, color, x, hurt){ var f = o._burn; if (f && f.size > 45 && now() > (f.ask || 0) && typeof pxSolidAhead === "function"){ f.ask = now() + .8; x.hurt = hurt; pxSolidAhead(L, style, color, x); } };
API.at = function(f){ return f.o.dist + f.len * (f.rear ? -.3 : .3); }; API.look = function(o, side){ return o._burn && o._burn.rear || o._burnt === 2 ? [0, 0, 3, 0, 0, 6] : [side, side - 3, 0, 0, 1, 3]; };
API.light = function(o, k){ if (o._burn) return; o._burn = { o:o, rear:!!(o._z && o._z[2] > o._z[0]), t:0, end:rnd(5, 8.5), kind:k || "car", size:0, len:o.len || 4.9 }; API.fires.push(o._burn); if (API.fires.length > 5) API.fires.shift(); ["small", "smallw", "full", "fullw", "smoke", "smokew", "boom", "column"].forEach(im); ["fire_small", "fire_far", "fire_boom1", "fire_boom2", "fire_pop1", "fire_pop2"].forEach(snd); };
function others(dt){
  (S.cops || []).forEach(function(c){ if (c.wreck && !c._seen){ c._seen = 1; if (R() < .55) API.light(c, "cop"); } });
  for (var i = API.fires.length - 1; i >= 0; i--){ var f = API.fires[i], o = f.o, r = o.dist - S.distance; f.t += dt; if (r < -70 || r > 340 || f.t > 60){ API.fires.splice(i, 1); continue; }
    if (f.kind === "car"){ o.hazard = true; o.targetLat = o.lat; o.speed = MX(0, o.speed - 5 * dt); if (!o.parkT) o.parkT = now() + .01; }
    if (!f.blown){ f.size = clamp(f.t / f.end * 100, 0, 100); if (f.t >= f.end){ f.blown = f.t; o._burnt = f.rear ? 2 : 1; blast({ d:API.at(f), lat:o.lat, v:o.speed || 0, k:.92, o:o, paint:o.color || (f.kind === "cop" ? "#20242c" : "#8a939e"), len:f.len }); if (AB(r) < 60) told(f.kind === "cop" ? "A police car blew up!" : "That car blew up!", false); } } } }
if (window.SOLID) SOLID.on(function(kind, b, u){ if (!b || kind === "between" || DBG.god) return; if (b.k === "car" && kind === "end" && u > 15 && !b.o._burn && R() < clamp((u - 13) / 34, .05, .42)) API.light(b.o, "car"); });

var hotT = 0, dmg0 = 0, wreck0 = null;
function causes(dt){
  if (S.engineFire || DBG.god || S.airborne || S.mode === "mechanic") return; var e = ev();
  if (!e && S.engineOn && S.temp > 121){ hotT += dt; if (hotT > 3 && R() < dt * .055) return void start("heat"); } else hotT = MX(0, hotT - dt);
  var up = S.damage - dmg0; dmg0 = S.damage; if (up > .4 && up < 30 && S.damage > 76 && CARS.front() > 30 && S.chase && R() < clamp(up * .035, .01, .16)) return void start("ram");
  if (S.wreck) wreck0 = S.wreck; else if (wreck0){ var w = wreck0; wreck0 = null; if (w.kind === "roll" && S.damage > 50 && R() < .30) return void start("roll"); } }

function leave(){ /* you walk away from a burning car: what is burnt by then stays burnt */
  if (F && S.engineFire && rec === car()){ var z = F.peak; F = null; S.engineFire = false; S.burnt = MX(S.burnt || 0, Math.round(clamp(z * .8, 8, 100))); if (z > 62 && !S.engBlown && window.engineBreak){ S.engBlown = true; S.engDmg = 100; S.engineOn = false; S.stalled = true; if (typeof refreshStartUI === "function") refreshStartUI(); } }
  F = null; SPRAY = null; AFTER = null; API.size = 0; API.fires.length = API.bits.length = API.blasts.length = API.marks.length = 0; hotT = 0; wreck0 = null; dmg0 = S.damage; jump = 0; for (var n in want) want[n] = 0; }
API.step = function(dt){
  if (S.replayActive) return; var c = car();
  if (rec !== c){ if (F){ F = null; API.size = 0; } AFTER = null; SPRAY = null; rec = c; dmg0 = S.damage; wreck0 = null; }
  if (S.engineFire && !F) begin(S.engBlown ? "blown" : "crash"); else if (!S.engineFire && F){ F = null; API.size = 0; }
  if (F) burn(dt); if (SPRAY) spraying(dt); causes(dt); others(dt); fly(dt); if (jump){ hopAt = now(); jump = 0; }
  if (AFTER && (now() - AFTER.at > AFTER.dur || now() < AFTER.at || !S.engBlown)) AFTER = null;
  if (later && now() > later){ later = 0; if (window.VOICE) VOICE.cause("blast"); }
  if (!soft && (S.damage > 55 || S.temp > 108 || S.engDmg > 55 || F || S.engBlown || S.chase && S.damage > 30)){ soft = 1; ready(); }
  if (API.on !== !!F) document.body.classList.toggle("car-fire", !!F); API.on = !!F; };
var phys0 = physics; physics = function(dt){ var r = phys0.apply(this, arguments); if (!S.uiPaused || API.test) API.step(dt); return r; };
var reset0 = resetMode; resetMode = function(){ leave(); return reset0.apply(this, arguments); };
var slow0 = SMASH.slow; SMASH.slow = function(){ var b = API.blasts[API.blasts.length - 1]; return b && b.me && b.k >= 1 && now() - b.at < .13 ? .30 : slow0(); };
setInterval(function(){
  var z = F ? F.size : 0, a = AFTER ? clamp(1 - (now() - AFTER.at) / AFTER.dur, 0, 1) : 0, e = F ? F.ev : AFTER && AFTER.ev, o = 0; API.fires.forEach(function(f){ o = MX(o, clamp(1.1 - AB(f.o.dist - S.distance) / 60, 0, 1) * (f.blown ? .5 : f.size / 100)); });
  want.fire_small = e ? .2 * a : MX(z > 12 ? .55 * SM(12, 40, z) * (1 - .6 * SM(60, 90, z)) : 0, .5 * a, .55 * o); want.fire_loop = e ? 0 : MX(.85 * SM(42, 95, z), .7 * a * a); want.cell_hiss = e ? MX(.5 * SM(0, 14, z) * (1 - .5 * SM(50, 90, z)), .35 * a) : 0; want.cell_jet = e ? MX(.75 * SM(26, 70, z), .75 * a * a) : 0; loops();
  if (F || AFTER || SPRAY || API.fires.length || API.blasts.length || S.replayActive || S.engBlown || S.temp > 105) usedAt = Date.now(); else if (usedAt && Date.now() - usedAt > 40000){ usedAt = 0; IM = {}; WHITE = {}; }
  if (home() && (F || AFTER || API.bits.length)) leave(); }, 100); var usedAt = 0;

var tv = function(){ return performance.now() / 1000; };
function flame(c, x, y, gy, L, z, v, t, s, o){
  o = o || {}; var w = AB(v) > (o.w && o.w.windy ? 4.2 : 5.2), back = v < -1, lean = w ? 0 : -clamp(v / 5.2, -1, 1) * -.55, a, k; if (o.w) o.w.windy = w; var fl = { flip:back && w, lean:lean };
  var sm_ = function(n, f, X, Y, q, al, wh){ put(c, w ? n + "w" : n, t * f + s, X, Y, L, q, { a:al, flip:back && w, lean:lean, white:wh }); };
  if (!im("full")){ if (z > 20 && o.old) o.old(); return; }
  if (z < 70){ sm_("smoke", 14, x, y, .55 + .55 * SM(0, 30, z), .35 + .65 * SM(0, 16, z)); if (z > 10) sm_("smoke", 14 * .9, x + L * .06, y + L * .015, .40 + .5 * SM(8, 40, z), .75 * SM(8, 24, z)); }
  if (z > 48) sm_("column".replace("column", w ? "smoke" : "column"), 13, x - (w ? L * .12 : 0), y - L * (w ? .06 : .20), .72 + .3 * SM(50, 100, z), .85 * SM(48, 80, z));
  var gl = SM(18, 70, z) * (1 + .16 * Math.sin(t * 17) + .1 * Math.sin(t * 29)); if (gl > .02) glow(c, x, y - L * .03, L * (.10 + .20 * SM(20, 100, z)), .42 * gl);
  if (z > 18 && z < 78){ a = SM(18, 32, z) * (1 - SM(62, 78, z)); k = .42 + .55 * SM(20, 62, z); sm_("small", 16, x, y + L * .012, k, a); if (z > 34) sm_("small", 15, x + L * .085, y + L * .03, k * .66, a); if (z > 44) sm_("small", 17, x - L * .08, y, k * .72, a); }
  if (z > 56){ a = SM(56, 74, z); k = .60 + .34 * SM(60, 100, z); if (!w) sm_("full", 15, x - L * .085, y + L * .005, k * .72, a); sm_("full", 16, x, y + L * .018, k, a); sm_("small", 17, x + L * .115, y + L * .055, k * .72, a); sm_("small", 16, x + L * .15, y + L * .115, k * .42, a * .95); }
  if (z > 68 && gy) for (k = 0; k < 2; k++) put(c, "small", t * 15 + s + k * 9, x + L * (.03 - .13 * k), gy + L * .01, L, .22 + .12 * SM(70, 100, z), { a:SM(68, 82, z), lean:lean });
  var n = Math.floor(z * .15), S1 = MX(1 / (PX.fine || 1), L / 240); for (var i = 0; i < n; i++){ var u = (t * (.55 + H(i) * .7) + H(i * 3)) % 1, X = x + (H(i * 5) - .5) * L * .22 + Math.sin(t * 5 + i * 2) * L * .02 - clamp(v / 6, -1.4, 1.4) * u * u * L * .7, Y = y - u * L * (.35 + .5 * H(i * 7)); c.fillStyle = u < .45 ? "#ffe39a" : u < .75 ? "#ff9a3a" : "#c8401c"; c.fillRect(Math.round(X * 2) / 2, Math.round(Y * 2) / 2, S1, S1); } }
function cells(c, r, gy, L, z, v, t, s){
  if (!im("smoke")) return; var W = r.noseX - r.tailX, y = gy - L * .055, i, w = AB(v) > 5, a, X;
  for (i = 0; i < 4; i++){ X = r.tailX + W * (.27 + .155 * i); a = SM(i * 5, 12 + i * 7, z) * (z > 60 ? .8 : 1); put(c, w ? "smokew" : "smoke", t * 15 + s + i * 7, X, y + L * .02, L, .52 + .5 * SM(0, 45, z) - .06 * (i & 1), { a:a, white:1, lean:w ? 0 : (i - 1.5) * -.22 }); }
  if (z > 22 && im("jet")) for (i = 0; i < 5; i++){ X = r.tailX + W * (.25 + .125 * i); var beat = Math.sin(t * (2.1 + i * .37) + i * 2.3 + s), k = SM(-.25, .5, beat + 1.5 * SM(22, 95, z) - .9); if (k < .05) continue; var left = i < 2 || i === 2 && Math.sin(t * .9) < 0; put(c, "jet", t * 24 + i * 5, X, y, L, (.26 + .30 * SM(22, 90, z)) * k, { flip:left, rot:(left ? 1 : -1) * (.06 + .10 * Math.sin(t * 3 + i)), a:.5 + .5 * k }); glow(c, X + (left ? -1 : 1) * L * .1, y, L * .11 * k, .4 * k); }
  if (z > 46) for (i = 0; i < 3; i++) put(c, w ? "smallw" : "small", t * 16 + i * 8, r.tailX + W * (.34 + .15 * i), y - L * .05, L, .34 + .34 * SM(46, 100, z), { a:SM(46, 66, z) });
  if (z > 24) for (i = 0; i < z * .3; i++){ var u = (t * (1.1 + H(i)) + H(i * 3)) % 1, g = H(i * 7) < .5 ? -1 : 1, D = L * (.12 + .42 * H(i * 5)) * u; c.fillStyle = u < .5 ? "#fff8dc" : "#ffc04a"; c.fillRect(r.tailX + W * (.3 + .4 * H(i * 11)) + g * D, y - D * (.5 - 1.1 * u * H(i * 13)) , .5, .5); } }

API.hero = function(c, r, L, t, v, E, gy){
  lastL = L; var steam = !F && S.temp > 106 && !ev() && S.engineOn, glum = !F && !AFTER && S.engBlown; if (!F && !AFTER && !SPRAY && !steam && !glum) return; var W = r.noseX - r.tailX, back = rear(), x = back ? r.tailX + W * .20 : r.tailX + W * .81, y = r.beltY + (back ? -L * .015 : L * .028); t = tv();
  if (F){ if (F.ev) cells(c, r, gy, L, F.size, v, t, 3); else flame(c, x, y, gy, L, F.size, v, t, 3, { w:F, old:function(){ PXFIRE.engine(c, r, L, t, v); } }); }
  else if (AFTER){ var k = (now() - AFTER.at) / AFTER.dur, z = k < .02 ? 0 : 92 * Math.pow(1 - k, 1.15); if (AFTER.ev) cells(c, r, gy, L, z, v, t, 5); else { if (AB(v) < 5) put(c, "column", t * 13, x - L * .03, y - L * .10, L, .95, { a:SM(.03, .12, k) * (1 - SM(.75, 1, k)), lean:.1 * Math.sin(t * .7) }); flame(c, x, y + L * .02, gy, L, z, v, t, 5, {}); } }
  else if (glum){ var g1 = S.blowAt !== undefined && now() >= S.blowAt ? clamp(1 - (now() - S.blowAt) / 26, 0, 1) : 0; var go = AB(v) > 5; w0(c, "column", x, y, L, go ? .55 + .75 * g1 : .50 + .22 * g1, MN(1, 1.15 * g1), v, t); w0(c, "smoke", x + L * .02, y, L, go ? .5 + .5 * g1 : .42, .75, v, t + 4); if (go && g1 > .3) w0(c, "smoke", x - L * .05, y - L * .01, L, 1.25 * g1, .8 * g1, v, t * 1.2 + 9); }      /* a dead engine smolders until it is repaired */
  if (steam){ var g2 = SM(105, 122, S.temp); w0(c, "smoke", x, y, L, .40 + .5 * g2, .35 + .6 * g2, v, t * 1.25, 1); if (g2 > .4) w0(c, "smoke", x + L * .07, y + L * .02, L, .30 + .4 * g2, g2, v, t * 1.3 + 5, 1); }      /* it boils */
  if (SPRAY) sprayPic(c, r, L, x, y, gy, E, t); };
function w0(c, n, x, y, L, k, a, v, t, wh){ var w = AB(v) > 5; put(c, w ? "smokew" : n, t * 13, x, y, L, w ? k * .9 : k, { a:a, white:wh, flip:w && v < 0, lean:w ? 0 : clamp(v / 5, -1, 1) * .55 }); }
function sprayPic(c, r, L, x, y, gy, E, t){
  var q = SPRAY, u = (now() - q.at) / q.dur, fr = MN(23, (now() - q.at) * 16), k = .62, wind = clamp(S.speed / 9, -1, 1.6), side = rear() ? -1 : 1, slow = q.slow;
  if (slow){ var X = (side > 0 ? r.noseX : r.tailX) + side * L * .24, a = MN(1, u * 9) * MN(1, (1 - u) * 9), pp = E.ppm * 1.04, hx = X - side * L * .06, hy = gy - pp * 1.12;
    c.save(); c.globalAlpha *= a; if (typeof rsPerson === "function") try{ rsPerson(c, X, gy + L * .02, pp, { dir:-side, walk:false, dist:0 }, E.now, ""); }catch(e){}
    /* a red bottle under the arm */ var s = pp / 24, P = function(a1, b1, w1, h1, col){ c.fillStyle = col; c.fillRect(Math.round((X + side * -a1 * s) * 2) / 2, Math.round((gy - b1 * s) * 2) / 2, w1 * s, h1 * s); }; P(5.4, 25.5, 4.2, 9.5, "#7d120c"); P(5.0, 25, 3.2, 8.6, "#d8261c"); P(4.6, 24.4, .9, 7, "#ff7a66"); P(4.6, 21.6, 2.6, 2.2, "#f1ead8"); P(4.7, 27, 2, 1.8, "#1b1e24"); P(8.6, 27.4, 5, 1.1, "#1b1e24"); c.restore();
    put(c, "powder", fr, hx, hy + L * .02, L, k, { flip:side > 0, a:.96, squash:1.0, rot:.14 * side }); if (fr > 8) put(c, "powder", fr - 5, hx, hy + L * .01, L, k * .9, { flip:side > 0, a:.8, rot:.24 * side }); }
  else { put(c, "powder", fr, x - L * .30, y - L * .17, L, .50, { a:.95 }); for (var i = 0; i < 3; i++) put(c, "smokew", t * 16 + i * 8, x - L * (.02 + .14 * i), y - L * .02, L, .5 + .12 * i, { a:.85 * SM(.1, .3, u) * (1 - SM(.7, 1, u)), white:1, flip:S.speed < 0 }); } }

API.ground = function(c, E){
  for (var i = 0; i < API.marks.length; i++){ var m = API.marks[i], x = E.onX(m.d), w = m.r * E.ppm, y = E.yOf(m.d, m.lat), h = w * .24, age = now() - m.at; if (x < -w * 2 || x > E.VW + w * 2) continue; var g = clamp(age / .4, 0, 1);
    for (var j = 0; j < 46; j++){ var a = H(j + m.seed * 50) * 6.283, d = Math.pow(H(j * 3 + m.seed), .7) * g, s = MX(1, w * (.10 + .16 * H(j * 7)) * (1.2 - d)); c.fillStyle = "rgba(8,7,8," + (.34 * (1.15 - d)).toFixed(2) + ")"; c.fillRect(Math.round((x + Math.cos(a) * d * w - s) * 2) / 2, Math.round((y + Math.sin(a) * d * h) * 2) / 2, s * 2, MX(.5, s * .42)); }
    if (age < 13 && im("small")) for (j = 0; j < 4; j++){ var k = (.42 - .06 * j) * (1 - age / 13); put(c, "small", tv() * 15 + j * 6, x + w * [-.55, .25, .7, -.1][j], y + h * [.25, .6, -.1, .85][j], E.ppm * 4.6, k, { a:.95 }); } } };

API.near = function(c, E, near){
  for (var i = 0; i < API.fires.length; i++){ var f = API.fires[i], o = f.o; if ((o.lat > (S.lat || 0) + .05) !== near) continue; var L = f.len * E.ppm * (1 + o.lat * .1), x = E.onX(o.dist), gy = E.yOf(o.dist, o.lat); if (x < -L * 1.6 || x > E.VW + L * 1.6) continue; var z = f.blown ? 78 * Math.pow(clamp(1 - (f.t - f.blown) / 22, 0, 1), 1.2) + (f.t - f.blown < 22 ? 6 : 0) : f.size, X = x + L * (f.rear ? -.33 : .33) * Math.cos(o.yaw || 0), v = o.speed || 0;
    if (z > 1) flame(c, X, gy - L * .185, gy, L, z, v, tv(), i * 5 + 7, {}); if (f.blown && z > 6 && AB(v) < 5) put(c, "column", tv() * 13 + i * 9, X - L * .03, gy - L * .28, L, .9, { a:SM(.6, 2.4, f.t - f.blown) * SM(6, 24, z) }); }
  blasts(c, E, near); parts(c, E, near); };

function blasts(c, E, near){
  for (var i = API.blasts.length - 1; i >= 0; i--){ var b = API.blasts[i], t = now() - b.at; if (t > 2.6 || t < 0){ API.blasts.splice(i, 1); continue; } if ((b.me ? true : b.lat > (S.lat || 0) + .05) !== near) continue;
    var d = b.d + (b.v || 0) * (1 - Math.exp(-t * .9)) / .9, L = (b.len || 4.6) * E.ppm * (1 + b.lat * .1), x = E.onX(d), gy = E.yOf(b.d, b.lat), y = gy - L * (b.ev ? .10 : .20), k = b.k >= .8 ? 1.36 : .56, n = b.ev ? "evboom" : "boom", m = FIRE_STRIPS[n], f = t * 20; if (x < -L * 2 || x > E.VW + L * 2) continue;
    if (t < .16){ var q = 1 - t / .16; c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = "rgba(255,206,130," + (.20 * q * (b.k >= .8 ? 1 : .35) * clamp(1.2 - AB(x - E.playerX) / E.VW, 0, 1)).toFixed(3) + ")"; c.fillRect(-20, -20, E.VW + 40, E.VH + 40); c.restore(); glow(c, x, y, L * (.42 + t * 3) * k, 1.0 * q); star(c, x, y, L * (.34 + t * 4.4) * k, q, b.seed); }
    if (t < 1.3) glow(c, x, y - L * .2 * t, L * (.42 + .35 * t) * k, .85 * (1 - t / 1.3));
    if (b.k >= .8 && t < 1.1) for (var j = 0; j < 110; j++){ var s = j & 1 ? 1 : -1, w = H(j * 7 + b.seed), u = 1 - Math.pow(1 - t / 1.1, 2.6), X = x + s * L * (.12 + (.30 + .85 * w) * u), up = L * (.015 + .075 * H(j * 3)) * Math.sin(Math.PI * MN(1, t / 1.1 * (1.2 - w * .4))), g = j % 7 ? 1 : 2; c.globalAlpha = .75 * Math.pow(1 - t / 1.1, .8); c.fillStyle = ["#8d8374", "#b5aa98", "#6d665c", "#d8b27a"][j & 3]; c.fillRect(Math.round(X), Math.round(gy - up + (H(j * 5) - .5) * L * .10), (g + (t < .4 ? 2 : 0)), g); c.globalAlpha = 1; }
    var fade = f < m[2] - 11 ? 1 : clamp((m[2] - f) / 11, 0, 1); if (f < m[2]){ if (!put(c, n, MN(m[2] - 1, f), x, y, L, k, { a:fade, flip:!!(b.seed & 1) })) old(c, x, y, L * k, t); else if (b.ev && b.k >= .8 && t > .08 && t < 1.2) put(c, "boom", MN(39, (t - .08) * 24), x, y, L, .62, { a:clamp((1.2 - t) * 2, 0, 1) }); } } }
function star(c, x, y, r, a, s){ c.save(); c.globalAlpha = clamp(a * 1.3, 0, 1); for (var i = 0; i < 17; i++){ var g = i * .37 + H(i + s) * .35, l = r * (.45 + .75 * H(i * 3 + s)), w0 = r * .15; for (var z = 0; z < l; z += MX(.5, r / 26)){ var w = MX(.5, w0 * (1 - z / l)); c.fillStyle = z < l * .5 ? "#fffdf2" : z < l * .8 ? "#ffe9a8" : "#ffb648"; c.fillRect(x + Math.cos(g) * z - w / 2, y + Math.sin(g) * z * .85 - w / 2, w, w); } } c.restore(); }
function old(c, x, y, r, t){ if (t > .9) return; for (var i = 0; i < 14; i++){ var a = i * 2.4, d = r * .5 * Math.sqrt(t) * (.3 + H(i)); pxDisc(c, Math.round(x + Math.cos(a) * d), Math.round(y - r * .3 * t + Math.sin(a) * d * .8), Math.round(r * .16 * (1 - t * .6)), t < .2 ? "#fff0b8" : t < .5 ? i & 1 ? "#ff9a30" : "#e2571c" : "#2b2623"); } }

var ART = { piston:["..mmmmmm..", ".mLLLLLmd.", ".dddddddd.", ".mLLLLLmd.", ".mLLLmmmd.", ".mL.dd.md.", ".mm.dd.dd."], rod:[".mm.........", "mLLm........", "mddmLLLLLmm.", "mddmmmmmmLLm", "mLLm....mddm", ".mm......mm."], cover:["..rrrrrrrrrrrr..", ".rRRRRRRRRRRRRr.", "rRrRrRrRrRrRrRrr", "rrrrrrrrrrrrrrrk", "kkkkkkkkkkkkkkkk"], batt:[".y....k...", "kkkkkkkkkk", "kbbbbbbbbk", "kbwwwwwbbk", "kbbbbbbbbk", "kkkkkkkkkk"], rad:["dddddddddddddd", "dmdmdmdmdmdmdd", "ddmdmdmdmdmdmd", "dmdmdmdmdmdmdd", "ddmdmdmdmdmdmd", "dddddddddddddd"], hose:["kk......", ".kkk....", "...kkk..", ".....kkk"] }, COL = { m:"#9aa4b0", L:"#dfe5ec", d:"#59626f", r:"#8f1f16", R:"#cf3b2a", k:"#14161b", b:"#2a3f66", w:"#e9e4d6", y:"#d8352a" }, SP = {};
function hotPic(k){ var id = k + "!"; if (SP[id]) return SP[id]; var p = pic(k), v = document.createElement("canvas"); v.width = p.width; v.height = p.height; var g = v.getContext("2d"); g.drawImage(p, 0, 0); g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(255,92,14,.74)"; g.fillRect(0, 0, v.width, v.height); return SP[id] = v; }
function pic(k){ if (SP[k]) return SP[k]; var a = ART[k], v = document.createElement("canvas"); v.width = a[0].length; v.height = a.length; var g = v.getContext("2d"); a.forEach(function(l, y){ for (var x = 0; x < l.length; x++) if (COL[l[x]]){ g.fillStyle = COL[l[x]]; g.fillRect(x, y, 1, 1); } }); return SP[k] = v; }
function parts(c, E, near){
  var D = PX.fine || 1, u = 1 / D; c.save(); c.imageSmoothingEnabled = false;
  for (var i = 0; i < API.bits.length; i++){ var q = API.bits[i]; if ((q.lat > (S.lat || 0) + .02 || !q.rest) !== near) continue; var x = E.onX(q.d), y = E.yOf(q.d, q.lat) - q.h * E.ppm; if (x < -60 || x > E.VW + 60) continue; var hot = clamp(q.hot, 0, 1), p = E.ppm;
    if (!q.rest && hot > .15 && q.k !== "nut"){ for (var j = 0; j < 4; j++){ var b = (j + 1) * .035, X = x - (q.vd - S.speed) * b * p, Y = y + q.vh * b * p; c.fillStyle = q.k === "cell" ? j < 2 ? "rgba(255,250,225,.9)" : "rgba(226,232,240,.4)" : j < 1 ? "rgba(255,190,80,.85)" : j < 2 ? "rgba(240,96,30,.7)" : q.t < .55 ? "rgba(196,72,26,.4)" : "rgba(44,42,46,.4)"; var w = MX(1, p * .05 * (1 + (q.t < .55 ? 1 - j * .22 : j * .35))); c.fillRect(Math.round((X - w / 2) * D) / D, Math.round((Y - w / 2) * D) / D, w, w); } }
    if (q.k === "hood" || q.k === "panel") plate(c, q, x, y, p);
    else if (ART[q.k]){ var v = pic(q.k), sc = MX(.5, p / 24 * .56) , a = q.rest ? 0 : Math.round(q.a * 2.546) / 2.546; c.save(); c.translate(Math.round(x * D) / D, Math.round((y - v.height * sc / 2) * D) / D); c.rotate(a); c.drawImage(v, -v.width * sc / 2, -v.height * sc / 2, v.width * sc, v.height * sc); if (hot > .05){ c.globalAlpha *= hot; c.drawImage(hotPic(q.k), -v.width * sc / 2, -v.height * sc / 2, v.width * sc, v.height * sc); } c.restore(); }
    else if (q.k === "lump"){ if (im("small") && q.rest) put(c, "small", tv() * 15 + i * 5, x, y, p * 4.6, .12 + .12 * clamp((q.life - q.t), 0, 1)); else { var z = MX(1, p * .07); c.fillStyle = "#ffd66a"; c.fillRect(x - z / 2, y - z / 2, z, z); c.fillStyle = "#f0641c"; c.fillRect(x - z / 2, y + z * .2, z, z * .5); } }
    else if (q.k === "cell"){ c.fillStyle = q.t < 1 ? "#fffbe8" : "#c9d2dd"; c.fillRect(x - .75, y - .75, 1.5, 1.5); if (!q.rest) glow(c, x, y, p * .22, .5 * hot); }
    else { c.fillStyle = hot > .5 ? "#ffd070" : hot > .15 ? "#f0641c" : "#59626f"; c.fillRect(Math.round(x * D) / D, Math.round(y * D) / D, (q.s || 1) * u, (q.s || 1) * u); } }
  c.restore(); }
function plate(c, q, x, y, p){
  var a = q.rest ? .06 : q.a, b = q.rest ? 0 : q.b, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), tilt = .34, at = function(u, w, h){ /* u along, w across, h up */ var X = u * ca - h * sa, Y = u * sa + h * ca, Z = w * cb - Y * sb, Y2 = w * sb + Y * cb; return [x + X * p, y - Y2 * p + Z * p * tilt]; };
  var l = q.l / 2, w = q.w / 2, up = (ca * cb) * 1 + sb * tilt > 0, base = up ? q.col : "#2a2d34", lit = clamp(-.22 + .36 * AB(ca * cb) + (up ? 0 : -.1), -.4, .16), H0 = .05;
  if (q.rest){ c.fillStyle = "rgba(6,8,12,.35)"; c.fillRect(x - l * p, y + w * p * tilt * .6, l * 2 * p, 1.5); }
  pxPoly(c, [at(-l, -w, 0), at(l, -w * .92, 0), at(l, w * .92, 0), at(-l, w, 0)], function(){ return pxShade(base, lit); });
  pxPoly(c, [at(l, -w * .92, 0), at(l, w * .92, 0), at(l * .96, w * .9, -H0), at(l * .96, -w * .9, -H0)], function(){ return pxShade(base, -.3); });
  [-.42, .42].forEach(function(k){ pxPoly(c, [at(-l * .8, w * k - .03, .005), at(l * .8, w * k - .02, .005), at(l * .8, w * k + .03, .005), at(-l * .8, w * k + .03, .005)], function(){ return pxShade(base, up ? lit - .16 : lit + .18); }); });
  pxPoly(c, [at(-l, -w, .004), at(-l * .15, -w * .95, .004), at(-l * .45, 0, .004), at(-l * .1, w * .95, .004), at(-l, w, .004)], function(){ return "rgba(14,12,12,.72)"; });
  if (q.hot > .1 && im("small")){ var m = at(-l * .5, 0, 0); put(c, "small", tv() * 16, m[0], m[1], p * 4.6, .30 * clamp(q.hot * 2.5, 0, 1)); } }

API.points = function(P, q, n, z){
  var add = function(x, r, k){ if (x > -300 && x < q.VW + 300) P.push({ x:x, r:r * z, k:k * n, c:[255, 130, 44] }); }, fl = 1 + .10 * Math.sin(q.now * 17) + .07 * Math.sin(q.now * 31), at = function(d){ return q.playerX + (d - q.dist) * q.ppm; };
  if (F) add(at(S.distance + nose()), 60 + 90 * SM(18, 100, F.size), .72 * SM(16, 74, F.size) * fl); if (AFTER) add(at(S.distance + nose()), 110, .6 * (1 - (now() - AFTER.at) / AFTER.dur) * fl);
  API.fires.forEach(function(f){ var k = f.blown ? clamp(1 - (f.t - f.blown) / 22, 0, 1) : f.size / 100; if (k > .15) add(at(API.at(f)), 100, .55 * k * fl); });
  API.blasts.forEach(function(b){ var t = now() - b.at; if (t < 1.4) add(at(b.d), 330 * b.k, 1.0 * Math.pow(1 - t / 1.4, 1.3)); }); };
API.pools = function(disc, q, n, z){
  var fl = 1 + .10 * Math.sin(q.now * 13) + .08 * Math.sin(q.now * 23), at = function(d){ return q.playerX + (d - q.dist) * q.ppm; }, Y = function(l){ return q.roadY0 + (l || 0) * q.lanePx; }, P = function(d, l, k){ if (k < .06) return; disc(at(d), Y(l) - 16 * z, (44 + 62 * k) * z, "#ff8a30", .62 * k * fl * n, .8); disc(at(d), Y(l) + 3 * z, (70 + 70 * k) * z, "#ff9a3c", .85 * k * fl * n, .34); };
  if (F) P(S.distance + nose(), S.lat, SM(16, 80, F.size)); if (AFTER) P(S.distance + nose(), S.lat, .85 * clamp(1 - (now() - AFTER.at) / AFTER.dur, 0, 1));
  API.fires.forEach(function(f){ P(API.at(f), f.o.lat, f.blown ? .7 * clamp(1 - (f.t - f.blown) / 22, 0, 1) : SM(16, 80, f.size)); });
  API.blasts.forEach(function(b){ var t = now() - b.at; if (t < 1.2){ var k = Math.pow(1 - t / 1.2, 1.2) * b.k; disc(at(b.d), Y(b.lat) - 40 * z, 210 * z, "#ffb050", .72 * k * n, .9); disc(at(b.d), Y(b.lat), 300 * z, "#ffa040", .85 * k * n, .3); } }); };
API.hop = function(ppm){ var t = now() - hopAt; return t < 0 || t > 1.1 ? 0 : -Math.abs(Math.sin(t * 7.2)) * Math.exp(-t * 3.6) * .30 * ppm; };
API.kick = function(){ var t = now() - hopAt, s = rear() ? -1 : 1; return t < 0 || t > 1.1 ? 0 : s * Math.sin(t * 7.2) * Math.exp(-t * 4) * .085; };
API.level = function(b, i){ b = +b || 0; var n = b < 8 ? 0 : b < 34 ? 1 : b < 75 ? 2 : 3; if (!n) return 0; try{ var e = i === undefined || i === S.bodyIdx ? eng().electric : false; return e ? n + 6 : CHASSIS.spec(i === undefined ? S.bodyIdx : i).nose < .48 ? n + 3 : n; }catch(x){ return n; } };

if (window.VOICE){ [
  [/^Smoke from the (engine|battery)!/, 3, 0, "now", ["Smoke from the $1!","The $1 is smoking!"]], [/^BATTERY FIRE/, 3, 0, "now", ["Battery fire! Stop and use both"]], [/^The whole engine is burning/, 3, 0, "now", ["It's all on fire! It will blow"]], [/^The battery is burning/, 3, 0, "now", ["The floor is on fire! It will blow"]], [/^It is about to blow/, 3, 0, "now", ["It's going to blow! Put it out!"]],
  [/^The (engine|battery pack) exploded/, 3, 0, "now", ["The $1 exploded!"]], [/^The fuel went up/, 3, 0, "now", ["The fuel went up!"]], [/^The wind blew half of it away. Get under (.*) and/, 3, 0, "now", ["Too fast! Under $1, then again"]], [/^The wind blew half of it away, and/, 3, 0, "now", ["That was the last one!"]], [/^The cells keep heating.*(Again|away)/, 3, 0, "now", ["The cells are still hot! $1!"]], [/^The extinguisher is empty! (Stop|Switch|A gas)/, 3, 2, "now", ["Empty! Switch the engine off"]],
  [/^Fire out/, 2, 0, "good", ["Fire out! Get it repaired","Fire out. That was close"]], [/^(A police car|That car) blew up/, 2, 0, "radio", ["$1 blew up!"]] ].forEach(function(r){ VOICE.RULES.push(r); });
  VOICE.TALK.blast = [14, 1, [["walker","Everybody get back!"],["walker","Did that just blow up?!"],["driver","Is anyone hurt?"],["driver","I felt that in my teeth!"],["taxi","And that is why I drive slowly."],["trucker","Call the fire brigade!"],["driver","There goes the hood!"],["walker","My ears are ringing!"]]]; }
if (window.WORKSHOP && WORKSHOP.list){ var L0 = WORKSHOP.list, at0 = L0.findIndex(function(j){ return j.id === "engine"; });
  L0.splice(MX(0, at0), 0, { id:"burnt", name:"Fire damage", get at(){ return rear() ? [.20, .44] : [.80, .46]; }, lift:0, bad:function(){ var b = S.burnt || 0; return b ? MX(.05, b / 100) : 0; }, cost:function(){ return Math.round((180 + 14.2 * (S.burnt || 0)) / 10) * 10; }, say:function(){ var b = S.burnt || 0; return ev() ? b > 74 ? "Burnt out, the battery case is open" : b > 33 ? "Melted cables and floor" : "Scorched cables" : b > 74 ? "Burnt out, no hood left" : b > 33 ? "Melted hoses, wires and paint" : "Scorched hoses and wires"; }, does:"The fire ate wires, hoses and paint. Until they are replaced the engine is weaker.", fix:function(){ S.burnt = 0; }, art:function(){ return WORK_ART.jobs.cooling || WORK_ART.jobs.front; } }); }
addEventListener("load", function(){ /* saves from when a fire never went anywhere */
  try{ var all = S.carCond || {}; Object.keys(all).forEach(function(i){ var c = all[i]; if (c && c.engineFire){ c.engineFire = false; c.burnt = MX(+c.burnt || 0, 24); } }); }catch(e){} rec = car(); dmg0 = S.damage; });
var past = [], CARF = ["damage","burnt","headlightOut","engineFire","engBlown","flatTire","blownWheel","softFlat","rimWear","rimSeed","hurtSide","hurtRear","hurtRoof"];
API.rep = null;
API.snap = function(){ var c = car(), o = { car:{}, z:F ? F.size : -1, ev:F && F.ev, a:AFTER, s:SPRAY, blow:S.blowAt, temp:S.temp, fires:API.fires.map(function(f){ return { o:f.o, t:f.t, end:f.end, size:f.size, kind:f.kind, len:f.len, rear:f.rear, blown:f.blown }; }) }; CARF.forEach(function(k){ o.car[k] = c[k]; }); API.blasts.forEach(function(b){ if (past.indexOf(b) < 0) past.push(b); }); while (past.length && now() - past[0].at > 45) past.shift(); return o; };
var draw0 = drawRoad, wind = {}; drawRoad = function(){
  var r = S.replayActive && API.rep, q = r && r.burn; if (!q) return draw0.apply(this, arguments);
  var c = car(), live = {}, k, T = S.time, bl = S.blowAt, tp = S.temp, s = [F, AFTER, SPRAY, API.fires, API.bits, API.blasts, API.marks, API.on];
  for (k in q.car) live[k] = c[k];
  try{
    for (k in q.car) c[k] = q.car[k]; S.time = r.t; S.blowAt = q.blow; S.temp = q.temp; F = q.z >= 0 ? { size:q.z, ev:q.ev, windy:wind.windy } : null; AFTER = F ? null : q.a; SPRAY = q.s; API.on = !!F;
    API.fires = q.fires.map(function(f){ var o = (S.cops || []).concat(S.traffic || []).filter(function(z){ return z.ref === f.o; })[0]; return o ? Object.assign({}, f, { o:o }) : null; }).filter(Boolean);
    API.blasts = past.filter(function(b){ return r.t >= b.at && r.t - b.at < 2.6; }); API.marks = API.marks.filter(function(m){ return m.at <= r.t; }); var b1 = past[past.length - 1]; API.bits = API.bits.filter(function(p){ return p.rest && b1 && r.t > b1.at + 2.5; });
    return draw0.apply(this, arguments);
  } finally { if (F) wind.windy = F.windy; for (k in live) c[k] = live[k]; S.time = T; S.blowAt = bl; S.temp = tp; F = s[0]; AFTER = s[1]; SPRAY = s[2]; API.fires = s[3]; API.bits = s[4]; API.blasts = s[5]; API.marks = s[6]; API.on = s[7]; } };
API.im = im; API.start = start; API.boom = boom; API.state = function(){ return { F:F, AFTER:AFTER, SPRAY:SPRAY }; }; API.ready = ready; API.leave = leave; API.put = put; API.loops = LOOP; API.want = want; API.snd = snd;
Object.defineProperty(API, "outside", { get:function(){ return !!(SPRAY && SPRAY.slow); } });      /* the driver stands beside the car, so nobody sits in it (61t) */
return API; })();
