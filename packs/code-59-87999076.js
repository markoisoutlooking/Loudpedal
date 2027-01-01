window.RESCUE = (function(){
"use strict";
var L = window.LIFE, $ = function(i){ return document.getElementById(i); }, box = $("rescueBox"), cv = box.firstElementChild, say = $("rescueSay"), H = null, J = null, gone = null, api = { busy:false, carry:false };
var PAT = [["q2","Gus"],["q6","Boris"],["q13","Sienna"],["q15","Priya"],["q10","Rico"],["q21","Claire"],["q24","Marcus"],["q27","Mr. Lane"]], BY = ["q22","q26","q28","q31","q33","q34","q35","q40"];
var WRECK = [["hatch","#94a3b8"],["sedan","#7f3a34"],["pickup","#3f5a78"],["wagon","#5c6a52"],["coupe","#b98a2e"],["crossover","#d5d8dc"],["muscle","#2f4a6a"],["minivan","#7a6a8a"]];
var clamp01 = function(v){ return v < 0 ? 0 : v > 1 ? 1 : v; }, ez = function(v){ v = clamp01(v); return v * v * (3 - 2 * v); }, mix = function(a, b, u){ return a + (b - a) * u; }, pick = function(a){ return a[Math.floor(Math.random() * a.length)]; };
var SAY = {
  go:["Kit and stretcher! Go!","One hurt. Let's move!","I see them. Bring the bed!"], treat:["Can you hear me? You're safe now.","Good pulse. Keep still for me.","Breathe with me. In, and out."], cpr:["Starting compressions!","Stay with us!"], lift:["On three. One, two, three!","Ready? Lift!"],
  drive:["Loaded. Go round the wreck, then gently, please.","Stable. Round the wreck, smooth and quick!"], brake:["Careful! We're standing back here!","Easy! The drip came loose!"], turn:["Hold on, big turn!","Gently round the corners!"], crash:["What did we hit?! Checking the patient!"], bump:["Mind the holes, please."],
  calm:["Heart rate is coming down.","Doing well. Keep it like this.","You're a smooth driver."], pat:["Thank you for coming so fast.","Is my car OK?","Can someone call my family?","My leg hurts a little less now."], near:["Hospital just ahead. They're waiting."],
  end:["Great work, team.","We'll take it from here.","Right on time. Thank you!"], rough:["That was a rough ride. We'll look after them."] };
var BEHIND = 14, HOLD = 11;
var beds = document.createElement("canvas");
function fresh(){
  var h = Math.floor(S.incidentDist * 7.3) % 9973, p = PAT[h % PAT.length], w = WRECK[(h >> 3) % WRECK.length], b = BY.slice().sort(function(a, c){ return (a.charCodeAt(2) * 7 + h) % 11 - (c.charCodeAt(2) * 7 + h) % 11 || (a < c ? -1 : 1); });
  J = { at:S.incidentDist, p:p, w:{ kind:"crash", len:4.5, hazard:true, phase:h, dist:S.incidentDist + BEHIND, lat:.92, speed:0, i:h % 7, style:w[0], color:w[1], dmg:70 + h % 26 }, by:b.slice(0, 3), lie:h % 3 !== 0, cpr:h % 5 === 1, st:"wait", t:0, calm:86, v:0, dv:0, dmg:0, bpm:96, talk:0, lip:0, off:h % 9, px:S.incidentDist + BEHIND - 5.2 };
  [[-2.9, .84], [-2.7, .62], [2.8, .62], [3, .84]].forEach(function(q){ addThing({ kind:"cone", dist:J.w.dist + q[0], lat:q[1], len:.4, w:.1 }); });      /* they lead you round the wreck */
  L.want(p[0] + "_lie", p[0] + "_hurt", "medic1_idle", "bed"); b.slice(0, 3).forEach(function(k, i){ L.want(k + "_" + ["wavein","phone","groan"][i]); }); }
api.scene = function(){ if (S.mode !== "ambulance" || S.replayActive) return false; if (!J) fresh(); return !!(L.has("medic1_run") && J && L.ready(J.p[0] + "_lie")); };
api.wreck = function(){ return S.mode === "ambulance" && J && J.w || null; };
var ph0 = physics; physics = function(dt){ var r = ph0.apply(this, arguments), w = api.wreck(); if (w && !api.carry && S.lat > w.lat - .5){ var g = w.dist - HOLD - S.distance; if (g > -.6) S.speed = Math.min(S.speed, Math.sqrt(16 * Math.max(0, g))); } return r; };
function speak(who, txt, tone, secs){ say.innerHTML = ""; var b = document.createElement("b"); b.textContent = who; say.appendChild(b); say.appendChild(document.createTextNode(txt)); say.className = "on" + (tone ? " " + tone : ""); J.talk = secs || 3; J.lip = Math.min(2.2, .5 + txt.length * .045); J.who = who; J.quiet = 0; }
function thump(){ burst({ type:"lowpass", freq:360, freqEnd:80, gain:.36, dur:.16 }); burst({ type:"bandpass", freq:1500, gain:.07, dur:.05, delay:.01 }); }
function rattle(){ burst({ type:"bandpass", freq:2400 + Math.random() * 900, q:5, gain:.045, dur:.05 }); }
function step(){ burst({ type:"lowpass", freq:800, freqEnd:220, gain:.05, dur:.05 }); }
function beep(hi){ burst({ type:"bandpass", freq:hi ? 1500 : 1100, q:26, gain:.10, dur:.08 }); }
function next(s){ J.st = s; J.t = 0; J.said = 0; }
api.go = function(apply, pay, took){
  if (api.busy || !J || !H) return; api.busy = true; api.fast = 1; S.contextAction = null; api.apply = apply;
  if (!api.carry){ J.pay = pay(420); J.took = Math.round(took()); ["medic1_run","medic2_push","medic1_kneel","medic2_kneel","medic1_lift","medic2_lift","medic1_walk","medic2_walk","medic2_run", J.p[0] + "_bed"].concat(J.cpr ? ["medic1_cpr"] : []).forEach(function(k){ L.want(k); }); next("go"); box.classList.add("on"); speak("Paramedic", pick(SAY.go), "", 2); }
  else { L.want("doctor_run","nurse_push","medic1_push","doctor_idle","nurse_idle","medic1_wave","medic2_idle"); next("out"); speak("Paramedic", J.calm > 45 ? pick(SAY.end) : SAY.rough[0], J.calm > 45 ? "good" : "", 2.6); }
  thump(); };
function done(){ api.busy = false; }
api.reset = function(){ done(); J = null; gone = null; api.carry = false; api.apply = null; H = null; trace = []; box.classList.remove("on"); say.className = ""; };
function tail(v){ return { x:H.tailX, y:H.wy + v.ppm * .06 }; }
function patY(v){ return v.yOf(J.px, 0) + v.bot + v.ppm * .22; }
function runT(v, to){ return Math.max(.9, Math.min(3.8, Math.abs(to - H.tailX) / v.ppm / 4.4)); }
function tick(v){
  var f = api.busy ? api.fast : 1, dt = L.dt * f; J.t += dt; if (J.talk > 0 && (J.talk -= L.dt) <= 0) say.className = ""; if (J.lip > 0) J.lip -= L.dt;
  if (api.busy){ L.hold = performance.now() + 260; if ((S.throttle || 0) > .5) api.fast = 2.6; if (!H || S.wreck){ finish(); return; }
    var q = Math.floor(J.t * 5); if (q !== J.sq && /go|back|in$/.test(J.st)){ J.sq = q; step(); if (q % 2) rattle(); } }
  if (J.st === "wait"){ if (Math.abs(S.incidentDist - J.at) > 1){ J = null; return; } }
  else if (J.st === "go"){ J.len = J.len || runT(v, v.onX(J.px)); if (J.t > J.len + .55) next("treat"); }
  else if (J.st === "treat"){ if (!J.said && J.t > .15){ J.said = 1; speak("Paramedic", pick(J.cpr && J.lie ? SAY.cpr : SAY.treat), "", 2.2); } if (J.t > 2.4){ next("lift"); speak("Paramedic", pick(SAY.lift), "", 1.6); } }
  else if (J.st === "lift"){ if (J.t > 1.0) next("back"); }
  else if (J.st === "back"){ if (J.t > J.len * 1.25 + .2) next("load"); }
  else if (J.st === "load"){ if (J.t > .75 && !J.said){ J.said = 1; L.dip = 2; } if (J.t > 1.35){ thump(); L.dip = 1.2; next("carry"); carry(); } }
  else if (J.st === "carry") feel(L.dt);
  else if (J.st === "out"){ J.len2 = Math.max(1.5, Math.min(3.2, Math.abs(v.onX(J.at + 1.4) - H.tailX) / v.ppm / 4.6 + 1)); if (J.t > J.len2 + 1.0){ finish(); } }
}
function carry(){ api.carry = true; done(); J.dmg = S.damage || 0; J.v = 0; S.incidentDist = J.at = S.distance + 430 + Math.random() * 260; J.near = 0; callOut(); speak("Paramedic", pick(SAY.drive), "", 3.2); }
function finish(){
  if (!api.carry){ carry(); return; }
  var extra = Math.round(Math.max(0, J.calm - 30) / 70 * 120), a = api.apply, p = J.pay + extra, t = J.took; api.carry = false; done(); gone = { t:0, d:J.at, calm:J.calm, p:J.p }; J = null; box.classList.remove("on"); say.className = ""; if (a) a(p, t); }
var gone = null;
function react(k, c, bad){ J.cool = J.cool || {}; if (J.cool[k] > L.t) return; J.cool[k] = L.t + 4; J.calm = Math.max(0, J.calm - c); J.scare = 2; speak("Paramedic", pick(SAY[k]), bad ? "bad" : ""); }
function feel(dt){
  var v = Math.abs(S.speed || 0), a = (v - J.v) / Math.max(dt, .001); J.v = v; J.dv += (a - J.dv) * Math.min(1, dt * 8); var dm = (S.damage || 0) - J.dmg; J.dmg = S.damage || 0; J.scare = Math.max(0, (J.scare || 0) - dt);
  if (dm > 1.2) react("crash", 14 + Math.min(16, dm), 1); else if (J.dv < -6.6 && v > 1) react("brake", 8, 1); else if (Math.abs(S.latAccel || 0) > 6.4 && v > 8) react("turn", 5, 1); else if (S.airborne && !J.air) react("bump", 7, 1); else J.calm = Math.min(100, J.calm + dt * .7); J.air = S.airborne;
  J.quiet = (J.quiet || 0) + dt; var left = S.incidentDist - S.distance;
  if (Math.abs(S.incidentDist - J.at) > 1) J.at = S.incidentDist;
  if (J.quiet > 6 && J.talk <= 0){ if (left < 170 && !J.near){ J.near = 1; speak("Paramedic", pick(SAY.near)); } else if ((J.turn = !J.turn)) speak(J.p[1], pick(SAY.pat)); else speak("Paramedic", J.calm > 60 ? pick(SAY.calm) : "Heart rate is up. Gently now.", J.calm > 60 ? "good" : "bad"); } }
var trace = [];
function monitor(v){
  var c = cv.getContext("2d"), W = 256, h = 156, busy = J.st === "treat" || J.st === "lift", want = J.st === "wait" || J.st === "go" ? 118 : J.st === "treat" ? 112 - J.t * 5 : 72 + (100 - J.calm) * .62 + (J.scare > 0 ? 18 : 0); J.bpm += (want - J.bpm) * Math.min(1, L.dt * 1.4); J.ph = (J.ph || 0) + L.dt * J.bpm / 60; if (J.ph >= 1){ J.ph %= 1; beep(J.bpm > 100); J.flash = .18; } J.flash = Math.max(0, (J.flash || 0) - L.dt);
  var col = J.bpm > 118 ? "#ff6a4a" : J.bpm > 98 ? "#ffc82e" : "#58f08f", u = J.ph, y = u < .08 ? -Math.sin(u / .08 * Math.PI) * 5 : u < .12 ? 5 : u < .16 ? -34 : u < .20 ? 14 : u < .34 ? 0 : u < .50 ? -Math.sin((u - .34) / .16 * Math.PI) * 8 : 0; if (J.st === "go") y = Math.random() * 6 - 3;
  J.sx = ((J.sx || 0) + L.dt * 62) % 118; trace[Math.floor(J.sx / 2)] = y;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, h); c.fillStyle = "#0e0f13"; c.beginPath(); c.roundRect(2, 6, 252, 146, 16); c.fill(); c.fillStyle = "#dfe3e8"; c.beginPath(); c.roundRect(6, 10, 244, 138, 13); c.fill(); c.fillStyle = "#aeb6c0"; c.fillRect(6, 140, 244, 4); c.fillStyle = "#0b1a16"; c.beginPath(); c.roundRect(14, 18, 228, 112, 7); c.fill();
  c.save(); c.beginPath(); c.roundRect(14, 18, 228, 112, 7); c.clip(); c.fillStyle = "#17322c"; for (var i = 0; i < 8; i++){ c.fillRect(120 + i * 16, 18, 1, 112); c.fillRect(120, 26 + i * 16, 124, 1); }
  c.fillStyle = "#23404e"; c.fillRect(14, 18, 102, 112); c.fillStyle = "#31566a"; c.fillRect(14, 30, 102, 10); c.fillRect(14, 58, 102, 4); var pt = J.who === J.p[1], k = J.st === "carry" || pt ? J.p[0] : J.st === "treat" || J.st === "lift" || J.st === "go" ? (J.st === "go" ? "medic2" : "medic1") : J.p[0], face = J.lip > 0 && (pt || k !== J.p[0]) ? (Math.floor(L.t * 7) % 2 ? 4 : 5) : k !== J.p[0] ? 0 : J.scare > 0 ? 9 : (L.t + J.off) % 4 < .5 ? 1 : J.calm > 80 ? 6 : 0;
  L.face(c, k + "_face", face, 14 + Math.max(-6, Math.min(6, (S.latAccel || 0))), 22, 102, 108, false); c.fillStyle = "#0b1a16"; c.fillRect(116, 18, 3, 112);
  c.strokeStyle = col; c.lineWidth = 3; c.lineJoin = "round"; c.beginPath(); for (i = 0; i < 59; i++){ var gap = (i * 2 - J.sx + 118) % 118; if (gap < 12){ c.stroke(); c.beginPath(); continue; } c.lineTo(121 + i * 2, 64 + (trace[i] || 0)); } c.stroke();
  c.fillStyle = col; c.font = "800 34px sans-serif"; c.textBaseline = "alphabetic"; c.fillText(String(Math.round(J.bpm)), 150, 122); c.save(); c.translate(135, 112); var s = J.flash > 0 ? 1.25 : 1; c.scale(s, s); c.beginPath(); c.moveTo(0, 7); c.bezierCurveTo(-14, -3, -6, -12, 0, -5); c.bezierCurveTo(6, -12, 14, -3, 0, 7); c.fill(); c.restore(); c.restore();
  c.fillStyle = "#c93a2e"; c.fillRect(20, 135, 34, 8); c.fillStyle = "#3f7ac8"; c.fillRect(58, 135, 20, 8); c.fillStyle = J.flash > 0 ? "#6dff9a" : "#2a5a3c"; c.fillRect(224, 135, 12, 8); }
var HOS = {};
function hospital(night){
  if (HOS[night]) return HOS[night]; var W = 300, Hh = 132, o = document.createElement("canvas"); o.width = W; o.height = Hh; var c = o.getContext("2d"), R = function(x, y, w, h, col){ c.fillStyle = col; c.fillRect(x, y, w, h); }, N = function(a, b){ return night ? b : a; }, i, j;
  R(6, 22, 288, 110, N("#d9dfe2","#4a5468")); R(6, 22, 288, 3, N("#f3f6f7","#66718a")); R(6, 25, 288, 2, N("#aab4ba","#343c50")); for (i = 0; i < 24; i++) R(6 + i * 12, 27, 1, 105, N("#ccd3d7","#434c60")); R(6, 74, 288, 6, N("#4f8f9a","#2c5564")); R(6, 74, 288, 1, N("#86bcc4","#447484")); R(6, 126, 288, 6, N("#8a949b","#2f3647"));
  for (i = 0; i < 12; i++) for (j = 0; j < 2; j++){ if (j && i > 2 && i < 9) continue; var x = 14 + i * 23.4 | 0, y = j ? 90 : 36, lit = night && (i * 7 + j * 3) % 4; R(x - 1, y - 1, 17, 28, N("#97a3aa","#2c3346")); R(x, y, 15, 26, lit ? "#ffe3a0" : N("#6f9fb8","#232b40")); R(x, y, 15, 9, lit ? "#fff0c8" : N("#a5cbdc","#2b344b")); R(x + 7, y, 1, 26, N("#dfe6ea","#3a4358")); if (lit && i % 3 === 0) R(x + 2, y + 12, 4, 14, "#c79f62"); if (!night) R(x + 9, y + 11, 4, 1, "#c8e4ee"); }
  R(20, 6, 96, 18, N("#c9d0d4","#3c4558")); R(20, 6, 96, 2, N("#eef2f3","#59647c")); R(30, 10, 14, 10, N("#8a959c","#2b3244")); R(60, 8, 22, 14, N("#9aa5ac","#313a4d"));
  R(218, 0, 26, 26, "#f4f6f7"); R(217, 0, 1, 26, "#8a949b"); R(227, 4, 8, 18, "#d8281f"); R(222, 9, 18, 8, "#d8281f");
  R(74, 82, 136, 50, N("#b9c3c8","#39425a")); R(82, 92, 120, 40, N("#46606c","#5a5a50")); R(84, 94, 116, 38, night ? "#ffe9b8" : "#c7dde4"); R(84, 94, 116, 5, night ? "#fff6dc" : "#e6f2f5"); R(96, 112, 26, 8, N("#7fa6b2","#d0aa70")); R(98, 104, 8, 8, "#c49a6c"); R(150, 108, 34, 12, N("#8fb4be","#c9a368")); R(186, 98, 10, 8, "#58c08a");
  R(62, 74, 160, 17, "#c8281f"); R(62, 74, 160, 2, "#ef6a58"); R(62, 89, 160, 3, "#7d1712"); R(66, 92, 5, 40, N("#e9edef","#7b869c")); R(213, 92, 5, 40, N("#e9edef","#7b869c")); R(70, 92, 1, 40, "#8a949b"); R(217, 92, 1, 40, "#8a949b"); R(66, 120, 5, 4, "#e8b62c"); R(213, 120, 5, 4, "#e8b62c");
  if (typeof PWS === "object" && PWS.text) PWS.text({ g:c, ax:0, ay:0 }, "EMERGENCY", 142 - 9 * 6 + 2, 77, "#ffffff", 3); else { c.fillStyle = "#fff"; c.font = "800 13px sans-serif"; c.fillText("EMERGENCY", 98, 88); }
  for (i = 0; i < 2; i++){ x = i ? 236 : 14; R(x, 122, 44, 9, N("#8c7a6a","#3a3440")); for (j = 0; j < 9; j++) R(x + 1 + j * 5, 116 + (j * 5) % 4, 5, 8, N(["#3f7a45","#56944f","#2f6238"][j % 3], ["#20403a","#294c42","#1a3432"][j % 3])); }
  return HOS[night] = o; }
var HM = 15;                                                       /* metres wide */
function drawHospital(c, v, d){
  var x = v.onX(d), w = HM * v.ppm, s = w / 300, y = v.yOf(d, 0) - v.top - 3; if (x < -w || x > v.VW + w) return; var o = hospital(v.night ? 1 : 0), X = Math.round(x - w / 2), Y = Math.round(y - 132 * s); c.save(); c.imageSmoothingEnabled = false; c.drawImage(o, X, Y, w, 132 * s);
  var op = J && J.st === "out" ? ez((J.t - J.len2 * .55) / .4) : gone && gone.d === d ? 1 - ez((gone.t - .3) / .5) : .0, dw = 29 * s * (1 - op * .86); [[84, 0], [200, 1]].forEach(function(q){ c.fillStyle = v.night ? "rgba(150,190,205,.55)" : "rgba(120,165,182,.72)"; var a = X + q[0] * s, b = a + (q[1] ? -1 : 1) * 29 * s; [[a, 1], [b, 1 - op * .9]].forEach(function(r, i){ var xx = i ? b - (q[1] ? -1 : 1) * op * 26 * s : a; c.fillRect(q[1] ? xx - 28 * s : xx, Y + 99 * s, 28 * s, 33 * s); }); c.fillStyle = "#e9edef"; c.fillRect(X + (q[1] ? 171 + op * 26 : 112 - op * 26) * s, Y + 99 * s, 1.5 * s, 33 * s); });
  var bl = Math.floor(L.t * 2) % 2; c.fillStyle = bl ? "#ffb52e" : "#7a5a20"; c.fillRect(X + 63 * s, Y + 71 * s, 5 * s, 3 * s); c.fillStyle = bl ? "#7a5a20" : "#ffb52e"; c.fillRect(X + 216 * s, Y + 71 * s, 5 * s, 3 * s); c.restore();
  var g = y + v.ppm * .12, o2 = { night:v.night }; if (!(J && J.st === "out" && J.t > .3) && !(gone && gone.d === d)){ L.draw(c, "doctor_idle", L.at("doctor_idle", L.t), x - v.ppm * 1.5, g, v.ppm, o2); L.draw(c, "nurse_idle", L.at("nurse_idle", L.t + 1), x + v.ppm * 1.2, g, v.ppm, o2); }
  if (gone && gone.d === d){ L.draw(c, "nurse_wave", L.at("nurse_wave", L.t), x + v.ppm * 2.0, g, v.ppm, o2); } }
function rear(c, v, open){ if (open < .02) return; var T = H.wy - H.roofY, x = H.tailX + v.ppm * .06, w = v.ppm * .62 * Math.sin(open * 1.25), y0 = H.roofY + T * .02, h = T * .70, k = v.ppm * .16 * open; [0, 1].forEach(function(i){ var o = i ? 0 : -v.ppm * .16; c.fillStyle = "#17191e"; c.beginPath(); c.moveTo(x + 1, y0 + o - 1); c.lineTo(x - w - 1, y0 + o + k - 1); c.lineTo(x - w - 1, y0 + h + o + k + 1); c.lineTo(x + 1, y0 + h + o + 1); c.fill(); c.fillStyle = i ? "#eef1f3" : "#aeb6bd"; c.beginPath(); c.moveTo(x, y0 + o); c.lineTo(x - w, y0 + o + k); c.lineTo(x - w, y0 + h + o + k); c.lineTo(x, y0 + h + o); c.fill(); if (i){ c.fillStyle = "#2a3a46"; c.beginPath(); c.moveTo(x - w * .16, y0 + h * .08 + k * .16); c.lineTo(x - w * .84, y0 + h * .08 + k * .84); c.lineTo(x - w * .84, y0 + h * .40 + k * .84); c.lineTo(x - w * .16, y0 + h * .40 + k * .16); c.fill(); c.fillStyle = "#d8281f"; c.fillRect(x - w, y0 + h * .58 + k * .5, w, v.ppm * .09); } }); }
function bed(c, v, x, y, f, who, clipR){ c.save(); if (clipR !== undefined){ c.beginPath(); c.rect(-99, -99, clipR + 99, v.VH + 199); c.clip(); } var k = who ? who + "_bed" : "bed"; L.draw(c, k, f, x, y, v.ppm, { night:v.night, wide:4 }); c.restore(); }
L.on(function(layer, c, v, hero){
  if (S.mode === "ambulance" && S.replayActive){ box.classList.remove("on"); return; }
  if (J && J.st === "carry" && layer === "back") box.classList.add("on");
  if (S.mode !== "ambulance"){ if (J || gone){ J = null; gone = null; api.carry = false; done(); trace = []; } box.classList.remove("on"); return; }
  if (layer === "back"){ if (!J) fresh(); if (gone && (gone.t += L.dt) > 7) gone = null; if (!api.scene()) return; tick(v); if (!J) return;
    if (api.carry) drawHospital(c, v, S.incidentDist); if (gone && Math.abs(v.onX(gone.d)) < v.VW * 2) drawHospital(c, v, gone.d);
    if (api.carry && J.st === "out" && H) handover(c, v, false);
    if (J.w && !api.carry){ var x = v.onX(J.w.dist); if (x > -200 && x < v.VW + 200){ var g = v.yOf(J.w.dist, 0) - v.top - 2; if (L.has("cop_idle")) L.draw(c, "cop_idle", L.at("cop_idle", L.t), x + 3.2 * v.ppm, g, v.ppm, { night:v.night }); L.draw(c, J.by[2] + "_groan", L.at(J.by[2] + "_groan", L.t), x + 1.2 * v.ppm, g + 1, v.ppm, { night:v.night }); } } return; }
  if (layer === "car"){ H = hero; if (!J || !hero) return; return; }
  if (!J || !api.scene()) return; var o = { night:v.night }, t = J.t, st = J.st, y;
  if (J.w){ x = v.onX(J.w.dist); if (x < -260) { if (api.carry) J.w = null; }
    else if (x < v.VW + 240){ y = patY(v); var P = v.onX(J.px), kb = J.by, busy = st !== "wait"; if (S.uiPaused !== true && Math.random() < L.dt * 9) PX.parts.push({ x:x + 1.5 * v.ppm, y:v.yOf(J.w.dist, .75) - 1.0 * v.ppm, vx:-3, vy:-20, life:1.3, max:1.3, col:"rgba(210,214,220,", size:3 });
      var k0 = kb[0] + (busy ? (api.carry ? "_clap" : "_groan") : "_wavein"); L.draw(c, k0, L.at(k0, L.t), P - 2.2 * v.ppm, y - v.ppm * .30, v.ppm, o); var k1 = kb[1] + (api.carry ? "_clap" : "_phone"); L.draw(c, k1, L.at(k1, L.t + 1), P + 1.6 * v.ppm, y - v.ppm * .22, v.ppm, o);
      if (st === "wait" || st === "go" || st === "treat" || (st === "lift" && t < .35)){
        if (st === "treat" || (st === "go" && t > J.len)){ var q1 = J.cpr && J.lie ? "medic1_cpr" : "medic1_kneel"; bed(c, v, P + .15 * v.ppm, y - v.ppm * .52, 0, "", undefined); L.draw(c, "medic2_kneel", L.at("medic2_kneel", t + .4), P - (J.lie ? .62 : -.75) * v.ppm, y - v.ppm * .16, v.ppm, o); L.draw(c, q1, L.at(q1, t), P + (J.lie ? .38 : -.62) * v.ppm, y - v.ppm * .16, v.ppm, o); }
        var pk = J.p[0] + (J.lie ? "_lie" : "_hurt"); if (st !== "lift") L.draw(c, pk, L.at(pk, L.t), P, y, v.ppm, { night:v.night, noShade:J.lie }); } } }
  if (st === "wait" || !hero) return; var T = tail(v), P2 = J.px !== undefined ? v.onX(J.px) : 0, yP = patY(v), off = 1.35 * v.ppm;
  if (st === "go" && t <= J.len){ rear(c, v, ez(t / .3)); var u = clamp01((t - .15) / (J.len - .15)), b0 = clamp01(t / .5), bx = b0 < 1 ? T.x + v.ppm * 1.0 - (1.0 * v.ppm + off) * ez(b0) : mix(T.x - off, P2 + .15 * v.ppm, ez((t - .5) / (J.len - .5))), by = mix(T.y, yP - v.ppm * .52, ez((t - .5) / (J.len - .5)));
    var mx = mix(T.x - .5 * v.ppm, P2 + .38 * v.ppm, clamp01((t - .1) / (J.len * .82))), dir = P2 < T.x; bed(c, v, bx, by, 0, "", b0 < 1 ? T.x : undefined); if (t > .2) L.draw(c, "medic2_push", L.at("medic2_push", t * 1.7), bx - (dir ? -1.3 : 1.3) * v.ppm, by + 1, v.ppm, { night:v.night, flip:dir }); var kk = (t - .1) < J.len * .82 ? "medic1_run" : "medic1_idle"; if (t > .1) L.draw(c, kk, L.at(kk, t), mx, mix(T.y, yP - v.ppm * .1, ez((t - .1) / J.len)), v.ppm, { night:v.night, flip:dir }); }
  else if (st === "lift"){ var e = ez((t - .3) / .55), f = L.at(J.p[0] + "_bed", L.t) % 4; if (t < .35){ bed(c, v, P2 + .15 * v.ppm, yP - v.ppm * .3, 0, ""); var pk2 = J.p[0] + "_lie"; L.draw(c, pk2, 0, P2, mix(yP, yP - v.ppm * .3, t / .35), v.ppm, { night:v.night, dy:t / .35 * v.ppm * .62, noShade:true }); } else bed(c, v, P2 + .15 * v.ppm, yP - v.ppm * .3, f, J.p[0]); L.draw(c, "medic1_lift", L.at("medic1_lift", t * .9, true), P2 - 1.15 * v.ppm, yP - v.ppm * .2, v.ppm, o); L.draw(c, "medic2_lift", L.at("medic2_lift", t * .9, true), P2 + 1.45 * v.ppm, yP - v.ppm * .2, v.ppm, { night:v.night, flip:true }); }
  else if (st === "back"){ var u3 = ez(t / (J.len * 1.25)), x3 = mix(P2 + .15 * v.ppm, T.x - off, u3), y3 = mix(yP - v.ppm * .3, T.y, ez(u3 * 1.25)), lf = P2 > T.x - off; rear(c, v, 1); L.draw(c, "medic1_walk", L.at("medic1_walk", t * 1.6), x3 - (lf ? 1.3 : -1.3) * v.ppm, y3 - 1, v.ppm, { night:v.night, flip:lf }); bed(c, v, x3, y3, L.at(J.p[0] + "_bed", L.t) % 4, J.p[0]); L.draw(c, "medic2_push", L.at("medic2_push", t * 1.6), x3 + (lf ? 1.35 : -1.35) * v.ppm, y3 + 1, v.ppm, { night:v.night, flip:lf }); }
  else if (st === "load"){ var m = ez((t - .1) / .65), xb = mix(T.x - off, T.x + 1.2 * v.ppm, m); rear(c, v, t < 1.1 ? 1 : 1 - ez((t - 1.1) / .25)); bed(c, v, xb, T.y - v.ppm * .06 * m, 4, J.p[0], T.x + v.ppm * .06); if (t < .95) L.draw(c, "medic2_push", L.at("medic2_push", t * 1.3), Math.min(T.x - .25 * v.ppm, xb - 1.3 * v.ppm), T.y + 2, v.ppm, { night:v.night, a:1 - clamp01((t - .75) / .2) }); var xw = mix(T.x - 2.2 * v.ppm, hero.tailX + (hero.noseX - hero.tailX) * .62, clamp01(t / 1.25)); L.draw(c, "medic1_run", L.at("medic1_run", t), xw, T.y + 4, v.ppm, { night:v.night, a:1 - clamp01((t - 1.12) / .16) }); }
  else if (st === "out") handover(c, v, true);
  if (api.carry && st === "carry"){ x = v.onX(S.incidentDist); if (x > -60 && x < v.VW + 60) mark(c, v, x, v.yOf(S.incidentDist, 0) - v.top - 9 * v.ppm * .55); }
  if (st !== "wait") monitor(v);
});
function mark(c, v, x, y){ var u = v.ppm / 28, b = Math.sin(L.t * 4) * 2 * u; c.fillStyle = "#14161c"; c.fillRect(x - 10 * u, y - 12 * u + b, 20 * u, 14 * u); c.fillStyle = "#58e08a"; c.fillRect(x - 9 * u, y - 11 * u + b, 18 * u, 12 * u); c.fillStyle = "#fff"; c.fillRect(x - 2 * u, y - 10 * u + b, 4 * u, 10 * u); c.fillRect(x - 5 * u, y - 7 * u + b, 10 * u, 4 * u); }
function handover(c, v, front){
  var t = J.t, T = tail(v), D = v.onX(S.incidentDist), yF = v.yOf(S.incidentDist, 0) - v.top + v.ppm * .05, off = 1.35 * v.ppm, a = ez(t / .55), x, y; var u = clamp01((t - .6) / (J.len2 - .6));
  if (u < .28){ x = mix(T.x + 1.0 * v.ppm, T.x - off, a) - ez(u / .28) * .4 * v.ppm; y = mix(T.y, yF, ez(u / .28)); } else { x = mix(T.x - off - .4 * v.ppm, D, ez((u - .28) / .72)); y = yF - v.ppm * .10 * ez((u - .85) / .15); }
  if (front) rear(c, v, t < J.len2 ? ez(t / .25) : 1 - ez((t - J.len2) / .3)); var isF = u < .12; if (isF !== front) return; var al = u >= 1 ? 1 - clamp01((t - J.len2) / .45) : 1, r = D > T.x - off, o = { night:v.night, a:al }; if (al <= 0) return;
  c.save(); c.globalAlpha *= al; L.draw(c, "doctor_run", L.at("doctor_run", t), x + (r ? 1.35 : -1.35) * v.ppm, y - 1, v.ppm, { night:v.night, flip:!r, a:clamp01(t * 3) }); bed(c, v, x, y, t < .5 ? 4 : L.at(J.p[0] + "_bed", L.t) % 4, J.p[0], front && t < .6 ? T.x + v.ppm * .06 : undefined); L.draw(c, "medic1_push", L.at("medic1_push", t * 1.7), x - (r ? 1.35 : -1.35) * v.ppm, y + 1, v.ppm, { night:v.night, flip:!r }); c.restore(); }
if (window.LPK && LPK.onLeave) LPK.onLeave(["mode:ambulance"], function(){ L.drop(/^(medic|doctor|nurse|cop|bed|q\d+_)/); HOS = {}; });
api.dbg = function(){ return J && [J.st, J.p[1], Math.round(J.calm), +J.t.toFixed(2), Math.round(S.incidentDist - S.distance)]; };
return api; })();
