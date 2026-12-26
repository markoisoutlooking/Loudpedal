
/* =====================================================================
   THE CROWD AT THE STRIP. The people from the repair shop, moving.
   Everybody's poses are painted once into one sheet per person, a little at a
   time while you get ready, and after that a full crowd is only copying
   pictures. Who does what comes from what happens: a burnout, the lights,
   the launch, a car going by, who won.
     CROWD.row(...)     a line of people along the track, called by 97k1
     CROWD.POSE         add a pose: frames, pictures a second, how the body stands
     CROWD.act(...)     what one person does right now
   ===================================================================== */
window.CROWD = (function(){
"use strict";
if (!window.FOLK || !window.SHOP_ROOM || !window.STRIP) return null;
var RM = SHOP_ROOM, T = STRIP.state, W = 64, H = 118, CX = 25, N = FOLK.cast.length, sheets = [], order = [], job = null, H1 = pxHash, now = function(){ return performance.now() / 1000; };
/* near and far hand, in hundredths of a body, seen from the side, facing right. f: which picture of the pose, 0..1 */
var up = function(a, b, f){ return a + (b - a) * f; }, sin = Math.sin, TAU = 6.2832;
var POSE = {
 idle: { n:3, fps:1.6, set:function(q, f){ var s = sin(f * TAU); q.near = [-1 + s * .7, 48 + s * .3]; q.far = [7, 48]; q.tip = s * .05; } },
 cross:{ n:2, fps:1.1, set:function(q, f){ q.near = [11.5, 66 + f]; q.far = [8, 69 + f]; q.tip = -.05 + f * .08; } },
 talk: { n:4, fps:4, set:function(q, f){ var s = sin(f * TAU) * .5 + .5; q.near = [14 + s * 7, 58 + s * 12]; q.far = [8, 50]; q.tip = s * .10; } },
 clap: { n:4, fps:13, set:function(q, f){ var o = Math.abs(sin(f * Math.PI)); q.near = [17 - o * 5, 72 - o * 5]; q.far = [18 + o * 5, 73 + o * 5]; q.tip = -.04 + o * .04; } },
 cheer:{ n:4, fps:8, hop:5, set:function(q, f){ var s = sin(f * TAU); q.near = [9 + s * 4, 101 + s * 3]; q.far = [15 - s * 4, 100 - s * 3]; q.tip = -.14; q.fistN = q.fistF = true; } },
 one:  { n:4, fps:9, hop:3, set:function(q, f){ var s = sin(f * TAU) * .5 + .5; q.near = [13 + s * 3, 84 + s * 18]; q.far = [6, 52]; q.tip = -.10; q.fistN = true; } },
 wave: { n:4, fps:8, set:function(q, f){ var s = sin(f * TAU); q.near = [11 + s * 8, 100 - Math.abs(s) * 2]; q.far = [7, 49]; q.tip = -.08 + s * .03; } },
 film: { n:3, fps:1.8, phone:1, set:function(q, f){ var s = sin(f * TAU) * .6; q.near = [20.5, 83 + s]; q.far = [21.5, 79 + s]; q.tip = -.03; } },
 ears: { n:3, fps:11, set:function(q, f){ var s = sin(f * TAU) * .5; q.near = [3.2 + s, 88]; q.far = [10 + s, 88]; q.tip = .20; q.lean = .10; q.low = 3; } },
 duck: { n:4, fps:8, set:function(q, f){ var s = sin(f * TAU); q.near = [18 + s * 7, 84 + s * 5]; q.far = [9, 76]; q.tip = .16; q.lean = -.12; q.low = 7; } },
 point:{ n:3, fps:3, set:function(q, f){ q.near = [27, 80 + sin(f * TAU) * 1.4]; q.far = [6, 49]; q.tip = -.06; } },
 sad:  { n:2, fps:1.4, set:function(q, f){ q.near = [4, 97 - f]; q.far = [10, 97 - f]; q.tip = .24 + f * .04; q.lean = .06; } },
 slump:{ n:2, fps:1, set:function(q, f){ q.near = [3, 47]; q.far = [9, 47]; q.tip = .30 + f * .04; q.lean = .09; } }
}, names = Object.keys(POSE), first = {}, total = 0; names.forEach(function(n){ first[n] = total; total += POSE[n].n; });
var COLS = 9, ROWS = Math.ceil(total / COLS), PARTS = ["head", "torso", "upper", "fore", "fist", "hip", "thigh", "shin", "boot"];
function body(c, id, name, f){
  var P = POSE[name], q = RM.rig([0, 50.3], .02, 0), s = { near:[0, 48], far:[7, 48], tip:0, lean:.02, low:0 }; P.set(s, f); q = RM.rig([-s.lean * 10, 50.3 - s.low], s.lean, sin(f * TAU) * .2); q.who = id; q.bright = 1; q.fN = [-3.4 - s.low * .3, 4, 0]; q.fF = [6 + s.low * .3, 4, 0]; q.near = s.near; q.far = s.far; q.tip = s.tip; q.fistN = !!s.fistN; q.fistF = !!s.fistF; if (s.low) q.near = [s.near[0], s.near[1] - s.low], q.far = [s.far[0], s.far[1] - s.low];
  return RM.body(c, 0, 0, 1, 1, q, P.phone && function(g){ c.save(); c.translate(g[0], -g[1]); c.fillStyle = "#0d0f14"; c.fillRect(-1.6, -8.4, 3.6, 8.8); c.fillStyle = "#9fd8ff"; c.fillRect(-1.6, -7.6, 1.1, 7); c.fillStyle = "#e8edf2"; c.fillRect(1.2, -7.8, .8, .9); c.restore(); });
}
/* the sheets are painted in small bites. ms: how long this picture of the game may spend on it */
function work(k, ms){
  var t0 = performance.now(); while (performance.now() - t0 < ms){
    if (!job){ var i = order.find(function(q){ return !sheets[q] || Math.abs(sheets[q].k - k) > .35; }); if (i === undefined) return; job = { i:i, id:"folk" + i, k:k, p:0, f:0 }; }
    var j = job; if (j.p < PARTS.length * 2){ var n = PARTS[j.p >> 1], dark = j.p % 2 === 1; if (!(dark && (n === "head" || n === "torso")) && FOLK.part(j.id, n, dark) === null && n === "head") return; j.p++; continue; }
    if (!j.cv){ j.cv = document.createElement("canvas"); j.cv.width = Math.ceil(COLS * W * j.k); j.cv.height = Math.ceil(ROWS * H * j.k); j.c = j.cv.getContext("2d"); }
    var nm = names.find(function(n){ return j.f < first[n] + POSE[n].n; }), c = j.c, cx = j.f % COLS, cy = Math.floor(j.f / COLS); c.setTransform(j.k, 0, 0, j.k, (cx * W + CX) * j.k, ((cy + 1) * H - 2) * j.k); c.save(); c.beginPath(); c.rect(-CX, -H + 2, W, H); c.clip(); var ok = body(c, j.id, nm, (j.f - first[nm]) / POSE[nm].n); c.restore(); if (ok === false) return;
    if (++j.f >= total){ sheets[j.i] = { cv:j.cv, k:j.k, night:0 }; job = null; FOLK.tidy(""); } } }
for (var i0 = 0; i0 < N; i0++) order.push(i0 * 7 % N);
/* night comes over the pictures once, not over every person in every frame */
function dark(s, night){ if (s.night || !night) return; s.night = 1; var c = s.cv.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-atop"; c.fillStyle = "rgba(16,22,52,.36)"; c.fillRect(0, 0, s.cv.width, s.cv.height); c.globalCompositeOperation = "source-over"; }

/* ---------- what is going on ---------- */
var E = { go:-99, res:null, at:-99, red:-99, v:0, st:"" };
function watch(){ var t = now(), v = Math.abs(S.speed), near = S.distance < 30; if (near && v > 1 && E.v <= 1 && S.dragState === "green") E.go = t; if (S.dragState === "foul" && E.st !== "foul") E.red = t; E.st = S.dragState; E.v = v; if (T.res !== E.res){ E.res = T.res; if (T.res) E.at = t; } }
/* x: where on the track, r: 0..1, who this is. Gives a pose */
function act(x, r, t){
  var d = r * .55, u = t - E.at - d, q = E.res, h = function(k){ return H1(r * 977 + k); }, my = S.distance, f = T.foe, loud = !eng().electric;
  if (q && u > 0 && u < 7){ var a = h(3); if (q.win || q.win === null && q.pb) return a < .40 ? "cheer" : a < .58 ? "one" : a < .78 ? "clap" : a < .90 ? "wave" : "film"; if (q.win === null) return a < .5 ? "clap" : "idle"; return a < .24 ? "sad" : a < .44 ? "slump" : a < .74 ? "clap" : a < .86 ? "cheer" : "cross"; }
  u = t - E.red - d; if (u > 0 && u < 2.6) return h(4) < .6 ? "sad" : "point";
  u = t - E.go - d * .3; if (u > 0 && u < 5.5 && x < 90){ if (u < 1.5 && loud && Math.abs(x) < 34) return h(5) < .62 ? "ears" : h(5) < .82 ? "film" : "cheer"; return ["cheer", "one", "clap", "wave", "film", "cheer", "one", "point"][Math.floor(h(6) * 8)]; }
  var smoke = S.burnout && S.distance < 5 ? my : f && f.busy && f.x < 5 ? f.x : null; if (smoke !== null){ var b = x - smoke; if (b < -1.5 && b > -13) return h(7) < .72 ? "duck" : "film"; if (Math.abs(b) < 24) return ["film", "point", "cheer", "one", "film", "clap"][Math.floor(h(8) * 6)]; }
  if (S.dragState === "lights") return h(9) < .42 ? "film" : h(9) < .62 ? "ears" : "idle";
  if (Math.abs(S.speed) > 18 && Math.abs(x - my - 6) < 24 || f && f.v > 18 && Math.abs(x - f.x - 6) < 20) return ["cheer", "point", "film", "one", "wave"][Math.floor(h(10) * 5)];
  var z = H1(Math.floor((t + r * 31) / (3.4 + r * 4)) * 3.1 + r * 77); return z < .30 ? "idle" : z < .50 ? "talk" : z < .66 ? "cross" : z < .78 ? "film" : z < .86 ? "wave" : z < .93 ? "clap" : "point";
}
/* ---------- a line of people ----------
   y: their feet, u: a body in pixels / 26 like before, clipY: what is below it hides behind the wall */
/* the rest of the crowd is painted while you do your burnout: as soon as one person is ready, nobody is drawn the old way */
var lastK = .86, since = 0; function spare(i){ for (var j = 0, n = 0, g = []; j < N; j++) if (sheets[j]) g[n++] = sheets[j]; return n ? g[i % n] : null; }
setInterval(function(){ var on = (S.mode === "drag" || S.mode === "pinkslip") && window.STRIP && T.phase !== "classic"; if (!on || sheets.filter(Boolean).length === N) return; if (!used) since = now(); used = now(); work(lastK, S.speed > 3 ? 3 : sheets.some(Boolean) ? 14 : 40); }, 34);
function row(c, e, d0, d1, step, y, u, front, clipY, seed){
  var x0 = e.onX(d0); if (x0 > e.VW + 60 || e.onX(d1) < -60) return true; var D = PX.fine || 1, hh = u * 26, kk = hh / 96, t = e.now, i0 = Math.max(0, Math.floor((d0 - d0 + (-40 - x0) / e.ppm) / step)), i1 = Math.min(Math.floor((d1 - d0) / step), Math.ceil((e.VW + 40 - x0) / e.ppm / step)), car = S.distance + 1; if (!used) since = now(); used = now(); if (front){ watch(); lastK = clamp(kk * Math.min(2, D) * .86, .6, 1.0); if (S.speed > 3) work(lastK, 1.5); }
  c.save(); if (clipY){ c.beginPath(); c.rect(0, 0, e.VW, clipY); c.clip(); } c.imageSmoothingEnabled = true; if (front) fence(c, e, d0 - 2, d1 + 2, y - .16 * e.ppm);
  for (var i = i0; i < i1; i++){ var r = pxHash(i * 3.7 + seed), r2 = pxHash(i * 5.9 + seed * 3); if (r < .07) continue; var X = d0 + (i + r * .55) * step, x = e.onX(X), who = (i * 3 + seed) % N, s = sheets[who] || spare(i), pose = act(X, r2, t), P = POSE[pose], big = kk * (FOLK.size("folk" + who)[1] > 1.04 ? 1 : 1), f = Math.floor(t * P.fps * (.9 + r2 * .2) + r2 * 9) % P.n, hop = P.hop ? Math.abs(Math.sin(t * P.fps * .72 + r2 * 6)) * P.hop * kk : 0, dir = Math.abs(X - car) < 1.6 ? 1 : X < car ? 1 : -1; if (pose === "talk" || pose === "cross" && r2 > .5) dir = i % 2 ? 1 : -1; if (pose === "duck") dir = 1;
    if (!s){ if (!front || now() - since < 15) continue; STRIP.small(c, e, x, y, u, i, seed); continue; } dark(s, e.night); var n = first[pose] + f, w = W * s.k, h = H * s.k, sx = (n % COLS) * w, sy = Math.floor(n / COLS) * h, Y = Math.round((y - hop) * D) / D, X1 = Math.round(x * D) / D; if (front){ c.fillStyle = "rgba(4,6,12,.40)"; c.beginPath(); c.ellipse(x, y, 13 * kk, 2.6 * kk, 0, 0, 7); c.fill(); }
    if (dir < 0){ c.save(); c.translate(X1, 0); c.scale(-1, 1); c.drawImage(s.cv, sx, sy, w, h, -CX * big, Y - (H - 2) * big, W * big, H * big); c.restore(); } else c.drawImage(s.cv, sx, sy, w, h, X1 - CX * big, Y - (H - 2) * big, W * big, H * big); if (pose === "film" && e.night && front) { c.fillStyle = "rgba(170,220,255,.9)"; c.fillRect(X1 + dir * 21 * kk - 1, Y - 92 * kk, 2, 7 * kk); } }
  c.restore(); return true;
}
/* steel barriers between them and the track */
function fence(c, e, d0, d1, y){ var p = e.ppm, w = 2.3, i0 = Math.max(0, Math.floor((-60 - e.onX(d0)) / p / w)), i1 = Math.min(Math.ceil((d1 - d0) / w), Math.ceil((e.VW + 60 - e.onX(d0)) / p / w)), h = 1.05 * p, A = e.night ? "#5c6878" : "#aeb8c2", B = e.night ? "#39424f" : "#7d8994"; for (var i = i0; i < i1; i++){ var x = Math.round(e.onX(d0 + i * w)), L = w * p - 5; c.fillStyle = B; for (var k = 1; k < 12; k++) c.fillRect(x + L * k / 12, y - h + 2, 1.2, h - 8); c.fillStyle = A; c.fillRect(x, y - h, L, 2.4); c.fillRect(x, y - 8, L, 2); c.fillRect(x, y - h, 2.4, h); c.fillRect(x + L - 2.4, y - h, 2.4, h); c.fillRect(x - 3, y - 1.6, 9, 1.8); c.fillRect(x + L - 6, y - 1.6, 9, 1.8); c.fillStyle = "rgba(255,255,255,.25)"; c.fillRect(x, y - h, L, .8); if (i % 4 === 1){ c.fillStyle = ["#b3261c", "#2f63a8", "#d9a21a"][(i >> 2) % 3]; c.fillRect(x + L * .10, y - h * .80, L * .80, h * .46); c.fillStyle = "#f4f2ec"; c.font = "800 " + Math.round(h * .34) + "px 'Barlow Race','Barlow Game',sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(["LOUD PEDAL", "GRIP", "TORQ OIL"][(i >> 2) % 3], x + L / 2, y - h * .56); } } }

/* ---------- the big stands far away: people stand up, the wave goes round, phones light up ---------- */
var CS = ["#d86a58", "#5c8ab4", "#ecdca0", "#6ea47c", "#f4f0e6", "#8e6a94", "#e09c58"];
function stands(c, E1, L, x, y, k, t){
  if (S.mode !== "drag" && S.mode !== "pinkslip") return; var s = E1.s[L], w = 30 * s, rh = .72 * s, hy = T.hype || .2, st = Math.max(2, s * .42), cols = Math.floor((w - 4) / st), wave = (t * .22 + k * .31) % 1.5, party = E.res && t - E.at < 7 && E.res.win !== false; c.save();
  for (var i = 0; i < 90; i++){ var a = Math.floor(t * 1.7 + i * .37), col = Math.floor(H1(i * 3.1 + a * 7.7 + k) * cols), rw = Math.floor(H1(i * 5.3 + a * 3.3 + k) * 9), u = col / cols; if (Math.abs((col * st + 1) / w * 5 % 1 - .5) <= .05) continue; if (!party && H1(i + a) > .22 + hy * .75) continue; var ph = (t * 1.7 + i * .37) % 1, up1 = Math.sin(ph * Math.PI) * rh * .8, X = x - w / 2 + 1 + col * st, Y = y - 1.2 * s - rw * rh; c.fillStyle = CS[(col * 3 + rw * 5) % 7]; c.fillRect(X, Y - rh * .95 - up1, Math.max(1, s * .3), rh * .9); c.fillStyle = "#e0b496"; c.fillRect(X, Y - rh * 1.35 - up1, Math.max(1, s * .22), Math.max(1, rh * .4)); if (i % 3 === 0){ c.fillRect(X - 1, Y - rh * 1.7 - up1, 1, Math.max(1, rh * .5)); c.fillRect(X + Math.max(1, s * .3), Y - rh * 1.7 - up1, 1, Math.max(1, rh * .5)); } }
  if (hy > .35 || party) for (var j = 0; j < cols; j++){ u = j / cols; var g = 1 - Math.abs(u - wave) / .07; if (g <= 0) continue; for (rw = 0; rw < 9; rw++){ if (Math.abs((j * st + 1) / w * 5 % 1 - .5) <= .05 || H1(j * 3 + rw * 11) > .8) continue; X = x - w / 2 + 1 + j * st; Y = y - 1.2 * s - rw * rh - g * rh * .7; c.fillStyle = CS[(j * 3 + rw * 5) % 7]; c.fillRect(X, Y - rh, Math.max(1, s * .3), rh * .9); c.fillStyle = "#e0b496"; c.fillRect(X, Y - rh * 1.5, Math.max(1, s * .24), Math.max(1, rh * .45)); c.fillRect(X - 1, Y - rh * 1.9, 1, rh * .7); c.fillRect(X + Math.max(1, s * .3), Y - rh * 1.9, 1, rh * .7); } }
  if (E1.G.lit > .35) for (i = 0; i < 14; i++){ if (H1(i * 7 + Math.floor(t * .5 + i * .3)) > .6) continue; c.fillStyle = "rgba(200,228,255,.95)"; c.fillRect(x - w / 2 + 2 + H1(i * 11 + k) * (w - 5), y - 1.5 * s - Math.floor(H1(i * 13 + k) * 9) * rh - rh * .7, 1, 1); }
  c.restore();
}
/* the pictures go again when you have been away from the strip for a while */
var used = 0; setInterval(function(){ if (used && now() - used > 40){ used = 0; sheets.length = 0; job = null; } }, 8000);
try{ P.stand.anim = stands; }catch(e){}
/* one person anywhere else, moving smoothly. h: how tall, in pixels */
function person(c, x, y, h, id, pose, t, dir){ var P = POSE[pose], k = h / 96; c.save(); c.fillStyle = "rgba(4,6,12,.38)"; c.beginPath(); c.ellipse(x, y, 15 * k, 2.8 * k, 0, 0, 7); c.fill(); c.translate(x, y - (P.hop ? Math.abs(Math.sin(t * P.fps * .7)) * P.hop * k : 0)); c.scale(dir < 0 ? -k : k, k); body(c, id, pose, t * P.fps / P.n % 1); c.restore(); }
return { person:person, row:row, act:act, POSE:POSE, sheets:sheets, work:work, event:E, get ready(){ return sheets.filter(Boolean).length; } };
})();
