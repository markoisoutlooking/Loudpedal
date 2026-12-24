
/* =====================================================================
   WIPERS. S.wipe is 0 off, 1 slow, 2 fast; the switch is #hudWipe.
   With the dashboard or the cockpit camera you look through a windshield:
   rain and snow collect on it and the blades clear it. The other cameras
   are outside the car: the same drops land on the camera, without blades.
   Drops are kept in a list (drops). They hit, sit, join up, run down and
   are pushed back by the speed. WIPERS.splash(n, "water" or "mud") throws
   some on the screen; 61p calls it for puddles and mud.
   ===================================================================== */
(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); }, bc = document.body.classList, pad = $("signalPad"); if (!pad) return;
var b = document.createElement("button"); b.className = "sig-btn"; b.id = "hudWipe"; b.setAttribute("aria-label", "Wipers, tap for slow, fast, off"); b.setAttribute("aria-pressed", "false"); b.innerHTML = "<span>W</span>"; pad.appendChild(b);
S.wipe = 0;
b.addEventListener("click", function(){ S.wipe = (S.wipe + 1) % 3; b.setAttribute("aria-pressed", String(S.wipe > 0)); say(power() || !S.wipe ? "Wipers " + ["off", "slow", "fast"][S.wipe] + "." : "Wipers need the key on."); });
/* power from the key: accessory or on; without key positions, the running engine */
var power = function(){ return S.engineOn || S.cranking > 0 || (S.keyPos || 0) >= 1; };

var cv = document.createElement("canvas"); cv.id = "glassX"; cv.setAttribute("aria-hidden", "true"); var road = $("roadCanvas"); road.parentElement.insertBefore(cv, road.nextSibling);
var c = cv.getContext("2d"), W = 0, H = 0, py = 0, u = 0, wait = 0, last = 0, was = 0, drops = [], hits = [], due = 0, told = false, R = Math.random;
var REST = .05, SWING = 2.05, angle = function(){ return -REST - (1 - Math.cos(u * Math.PI * 2)) / 2 * SWING; };      /* u: 0 parked, 1 one full stroke there and back */

/* ---- pictures of drops, by kind, size and shape. A drop shows the world upside down: dark at the top, sky at the bottom ---- */
var pics = {}, MUD = [[58, 40, 24], [92, 66, 40], [126, 94, 60]];
function pic(kind, r, v, dark){
  var key = kind + r + "|" + v + (dark ? "d" : ""); if (pics[key]) return pics[key];
  var q = r + 2, w = q * 2 + 1, o = pics[key] = document.createElement("canvas"), hs = function(n){ return pxHash(n + v * 17.3 + r * 3.1); }; o.width = o.height = w; var g = o.getContext("2d"), P = function(x, y, col){ g.fillStyle = col; g.fillRect(q + x, q + y, 1, 1); };
  for (var y = -q; y <= q; y++) for (var x = -q; x <= q; x++){
    var a = Math.atan2(y, x), rag = kind === "mud" ? .62 + .5 * hs(Math.floor((a + 3.2) * 1.9)) : 1 + .14 * Math.sin(a * 2 + v * 2), d = Math.hypot(x, y * (kind === "water" ? .88 : 1)) / (r * rag);
    if (kind === "mud"){ if (d > 1.04) continue; var m = MUD[d > .8 ? 0 : hs(x * 7 + y * 31) > .72 || y < -r * .3 ? 2 : 1], k = dark ? .5 : 1; P(x, y, "rgba(" + m.map(function(n){ return Math.round(n * k); }) + "," + (d > .8 ? .8 : .93) + ")"); continue; }
    if (kind === "snow"){ if (d > 1) continue; P(x, y, y > r * .35 ? "rgba(176,196,220,.62)" : "rgba(246,250,255,.78)"); continue; }
    if (d > 1.04){ if (d < 1.42 && y > 0) P(x, y, "rgba(10,16,26,.20)"); continue; }
    var t = (y / r + 1) / 2;
    if (d > .74) P(x, y, t < .5 ? "rgba(14,22,34,.50)" : dark ? "rgba(150,172,206,.50)" : "rgba(226,238,248,.62)");      /* rim */
    else P(x, y, t > .60 ? dark ? "rgba(112,134,172,.30)" : "rgba(206,224,238,.36)" : t < .34 ? "rgba(26,38,52,.24)" : "rgba(130,152,172,.14)"); }
  if (kind === "water"){ g.fillStyle = dark ? "rgba(255,236,196,.85)" : "rgba(255,255,255,.95)"; g.fillRect(q - Math.round(r * .5), q - Math.round(r * .5), Math.max(1, r >> 1), Math.max(1, r >> 2)); }
  return o;
}
function land(x, y, r, kind, hit){ if (drops.length > 420) drops.shift(); drops.push({ x:x, y:y, r:r, kind:kind, v:R() * 4 | 0, vy:0, t:0, life:kind === "mud" ? 7 + R() * 6 : (r < 3 ? 1.8 : 4) + R() * (r < 3 ? 3.4 : 5), fresh:0 }); if (hit && hits.length < 40) hits.push([x, y, r, 0, kind]); }
/* the part of the screen where the car is stays clearer, so it is always easy to see */
function atCar(x, y){ return x > W * .24 && x < W * .47 && y > py * .60; }
function splash(n, kind){
  if (!W || bc.contains("ui-home") || S.mode === "dyno") return; kind = kind || "water";
  for (var i = 0; i < n; i++){ var x = R() * W, y = py * (.25 + .72 * Math.sqrt(R())), r = kind === "mud" ? 2 + R() * R() * 8 : 2 + R() * R() * 7; if (atCar(x, y)){ if (R() < .8) continue; r = 2; }
    land(x, y, Math.round(r), kind, true); if (kind === "mud") for (var k = 0; k < 3; k++) land(x + (R() - .5) * r * 6, y + (R() - .5) * r * 5, 1, kind);
    else drops[drops.length - 1].vy = r > 4 ? 30 + R() * 50 : 0; }
}

function frame(now){
  requestAnimationFrame(frame); var dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (bc.contains("ui-home") || S.uiPaused) return;
  var glass = window.DASH && DASH.on() && !bc.contains("cd-clear") || bc.contains("rl-cock"), indoor = ["tunnel", "dyno", "mechanic", "meet"].indexOf(S.mode) >= 0, rain = indoor ? 0 : S.cond === "storm" ? 2 : S.cond === "rain" ? 1 : 0, snow = !indoor && S.cond === "snow", fall = rain || (snow ? .5 : 0), go = S.wipe && power();
  /* the motor: slow waits between strokes, and a switched-off wiper finishes its stroke and parks */
  if (u > 0 || go && (wait -= dt) <= 0){ var u0 = u; u += dt / (S.wipe === 2 ? .85 : 1.35); if (Math.floor(u0 * 2) !== Math.floor(u * 2) || !u0) dispatchEvent(new CustomEvent("wiper", { detail:{ back:u >= .5, dry:!fall && !drops.length, fast:S.wipe === 2 } })); if (u >= 1){ u = go && S.wipe === 2 ? u - 1 : 0; wait = S.wipe === 2 ? 0 : fall > 1 ? .35 : 1.1; } }
  var show = fall > 0 || drops.length > 0 || glass && (u > 0 || S.wipe > 0); if (show !== bc.contains("glass-on")) bc.toggle("glass-on", show);
  if (fall && glass && !S.wipe && !told && Math.abs(S.speed) > 3){ told = true; say(snow ? "Snow on the glass. The wipers are on the dash." : "Rain on the glass. The wipers are on the dash."); }
  if (!show){ if (S.mode === "dyno") drops = []; if (W && cv.offsetWidth) return; }
  var w = cv.offsetWidth, h = cv.offsetHeight; if (!w) return; if (w !== W || h !== H){ W = w; H = h; cv.width = w; cv.height = h; drops = []; }
  var i, j, p, k = window.DASH && DASH.scale() || 1, v = Math.abs(S.speed || 0), dark = PX.dark && S.cond !== "rain" || S.cond === "storm"; py = glass ? H - (bc.contains("rl-cock") ? 112 : 84 * k) : H;
  var L = Math.min(py * .98, W * .24), P = [W * .27, W * .55], a = angle();
  /* rain lands: harder in a storm and the faster you drive into it */
  if (fall){ due = Math.min(12, due + dt * W / 915 * (snow ? 16 : 26 * rain) * (1 + Math.min(1, v / 30))); while (due >= 1){ due--; var x = R() * W, y = R() * py, q = R(), r = snow ? 1 + (R() * 3 | 0) : q < .55 ? 1 : q < .82 ? 2 : q < .95 ? 3 : 4 + (R() * 3 | 0); if (atCar(x, y)){ if (R() < .55) continue; r = Math.min(r, 2); } land(x, y, r, snow ? "snow" : "water", !snow && r > 1); } }
  for (i = drops.length; i--;){ p = drops[i]; p.t += dt; p.fresh += dt;
    if (p.t > p.life || p.y > py + 8 || p.x < -10){ drops.splice(i, 1); continue; }
    if (p.kind === "snow"){ if (p.t > p.life * .6 && p.r > 1 && R() < dt * 3) p.r--; continue; }
    if (p.kind === "mud"){ if (rain) p.t += dt * rain; if (p.r > 4) p.y += dt * 2; continue; }
    /* heavy drops let go in fits and starts and leave small beads behind; the wind leans them back */
    if (p.r >= 4 || p.vy > 0){ if (R() < dt * 2.2) p.vy = p.r >= 4 ? 14 + R() * 30 * (p.r - 2) : p.vy * .3; p.vy = Math.max(0, p.vy - dt * 16); var s = p.vy * dt; p.y += s; p.x -= s * Math.min(1.4, v * .032); p.run = (p.run || 0) + s;
      if (p.run > 7){ p.run = 0; if (drops.length < 380) land(p.x + (R() - .5) * 2, p.y - p.r - 2, R() < .3 ? 2 : 1, "water"); drops[drops.length - 1].life = 1.2 + R() * 1.4; if (p.r > 3 && R() < .16) p.r--; }
      if (s > 0) for (j = drops.length; j--;){ var o = drops[j]; if (o === p || o.kind !== "water" || o.r > p.r || o.fresh < .35) continue; if (Math.abs(o.x - p.x) < p.r + o.r && o.y > p.y - p.r && o.y - p.y < p.r + o.r + 1){ o.t = 1e9; p.t = Math.max(0, p.t - 1); if (o.r > 1 && p.r < 7 && R() < .5) p.r++; } } } }
  /* the blade takes the water with it */
  if (glass && u > 0){ var a0 = Math.min(a, was) - .02, a1 = Math.max(a, was) + .02; drops = drops.filter(function(p){ return !P.some(function(x){ var d = Math.hypot(p.x - x, p.y - py), z = Math.atan2(p.y - py, p.x - x); return d < L && d > L * .16 && z > a0 && z < a1; }); });
    if (fall) P.forEach(function(x){ if (R() < .5){ var e = .25 + R() * .7; land(x + Math.cos(a) * L * e, py + Math.sin(a) * L * e, 1, snow ? "snow" : "water"); drops[drops.length - 1].life = .35; } }); }
  was = a; c.clearRect(0, 0, W, H);
  for (i = 0; i < drops.length; i++){ p = drops[i]; var im = pic(p.kind, p.r, p.v, dark), z = (im.width - 1) / 2, st = p.vy > 6 ? Math.min(6, p.vy * .10) : 0, left = p.life - p.t; c.globalAlpha = left < .6 ? Math.max(0, left / .6) : 1;
    if (p.fresh < .05 && p.r > 1){ c.drawImage(im, Math.round(p.x - z * 1.4), Math.round(p.y - z * .7), Math.round(im.width * 1.4), Math.round(im.height * .7)); }      /* flattened as it hits */
    else c.drawImage(im, Math.round(p.x - z), Math.round(p.y - z - st), im.width, Math.round(im.height + st)); }
  /* the hit itself: a small crown of spray */
  for (i = hits.length; i--;){ p = hits[i]; p[3] += dt / .16; if (p[3] >= 1){ hits.splice(i, 1); continue; } c.globalAlpha = (1 - p[3]) * .8; c.fillStyle = p[4] === "mud" ? "#6a4a2c" : dark ? "#a9bddc" : "#f2f8fc"; var n = p[2] > 3 ? 9 : 6, q2 = p[2] + 1 + p[3] * (4 + p[2] * 1.6); for (j = 0; j < n; j++){ var an = j / n * 6.283 + p[0]; c.fillRect(Math.round(p[0] + Math.cos(an) * q2), Math.round(p[1] + Math.sin(an) * q2 * .8), p[2] > 3 && p[3] < .5 ? 2 : 1, 1); } }
  c.globalAlpha = 1;
  if (glass) P.forEach(function(x){ var cs = Math.cos(a), sn = Math.sin(a), at = function(d, o){ return [x + cs * d - sn * o, py + sn * d + cs * o]; }, line = function(d0, d1, o, col, t){ var p = at(d0, o), z = at(d1, o); c.strokeStyle = col; c.lineWidth = t; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(z[0], z[1]); c.stroke(); };
    line(0, L * .62, 0, "#07090c", 5); line(0, L * .62, -.8, "#3c4550", 2); line(L * .16, L, 2.5, "#050608", 4); line(L * .16, L, 1.5, "#59636f", 1); c.fillStyle = "#07090c"; c.beginPath(); c.arc(x, py, 5, 0, 7); c.fill(); });
}
requestAnimationFrame(frame); window.WIPERS = { at:function(){ return u; }, splash:splash, drops:function(){ return drops; } };
})();
