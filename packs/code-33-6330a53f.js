(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); }, U = window.__ui;
var el = function(id, html){ var d = document.createElement("div"); d.id = id; if (html) d.innerHTML = html; return d; };
var W = el("warnX", '<div class="pic"><canvas width="24" height="24"></canvas></div><div class="tx"><b id="wxT"></b><span id="wxG"></span></div><div class="dir"><canvas width="48" height="24"></canvas></div>'); W.setAttribute("role", "alert"); document.body.appendChild(W);
var L = el("leftHud"); document.body.appendChild(L);
L.appendChild(el("careerHud", '<div class="g" id="chG"></div><div class="v"><b id="chV"></b><span id="chR"></span></div><div class="bar"><i id="chP"></i></div>')); 
var last = {}, put = function(id, v){ if (last[id] !== v){ last[id] = v; $(id).textContent = v; } }, wid = function(id, f){ var v = Math.round(clamp(f, 0, 1) * 100) + "%"; if (last[id + "w"] !== v){ last[id + "w"] = v; $(id).style.width = v; } };
var wOn = 0, wLv = 0, wBeep = 0, wScan = 0;
function warnTick(now){
  if (now - wScan < 0.07) return; wScan = now;
  var h = S.uiPaused || document.body.classList.contains("ui-home") ? null : aheadScan(), was = wLv;
  if (!h || h.level === 1){ var bn = S.uiPaused || document.body.classList.contains("ui-home") ? null : bendScan(); if (bn) h = bn; }
  if (h){ wOn = now + 0.35; wLv = h.level;
    var feet = S.units === "mph", away = feet ? Math.round(h.gap * 3.28 / 10) * 10 + " ft" : Math.round(h.gap) + " m", act = h.act || (h.dir ? "Steer " + (h.dir < 0 ? "left" : "right") : h.level === 3 ? "Brake now" : "Brake");
    window.__hazard = h; put("wxT", h.label); put("wxG", h.bend && h.gap < 1 ? act + ", hold it" : act + ", " + away); W.className = "on l" + h.level;
    if (S.warnBeep !== false && typeof beep === "function" && now - wBeep > (h.level === 3 ? 0.28 : h.level === 2 ? 0.7 : 4) && (h.level > 1 || !was)){ wBeep = now; beep(h.level === 3 ? 1320 : h.level === 2 ? 1040 : 820, 0.06, 0.05); } }
  else if (now > wOn){ if (was) W.className = ""; wLv = 0; }
  document.body.classList.toggle("warned", wLv > 0);
}
var T = function(s){ return s >= 60 ? Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60).toFixed(1) : s.toFixed(1) + " s"; };
var spd = function(v){ return Math.round(v * (S.units === "mph" ? 2.237 : 3.6)) + (S.units === "mph" ? " mph" : " km/h"); };
var CH = [
 { name:"First Keys", car:"Velocity Coupe", ev:[
  { id:"a1", name:"Sunday Drive", mode:"drive", cond:"day", type:"time", dist:900, s:[50,37,30] },
  { id:"a2", name:"No Scratches", mode:"city", cond:"day", type:"clean", dist:800, limit:85, s:[22,10,1] },
  { id:"a3", name:"Hot Delivery", mode:"delivery", cond:"sunset", type:"time", dist:900, s:[50,39,31] },
  { id:"a4", name:"First Race", boss:1, mode:"airace", cond:"day", type:"race", dist:1000, rivals:[["jdm",34],["hatch",41],["coupe",46]] } ] },
 { name:"Night Shift", car:"Ronin JDM", eng:"rotary", ev:[
  { id:"b1", name:"Thread the Gap", mode:"weave", cond:"sunset", type:"score", get:function(){ return S.weaveScore || 0; }, unit:"points", limit:60, s:[4000,12000,25000] },
  { id:"b2", name:"Quarter Mile", mode:"drag", cond:"night", type:"drag", s:[17,15.6,14.8] },
  { id:"b3", name:"Coast Run", mode:"coast", cond:"sunset", type:"time", dist:1500, s:[52,42,35] },
  { id:"b4", name:"First Chase", mode:"police", cond:"night", type:"police", stars:1, s:[150,80,45] },
  { id:"b5", name:"City Lights GP", boss:1, mode:"airace", cond:"night", type:"race", dist:1300, rivals:[["muscle",42],["jdm",48],["coupe",54]] } ] },
 { name:"Sideways", car:"Dustline Muscle", eng:"v8", ev:[
  { id:"c1", name:"Smoke Show", mode:"drift", cond:"night", type:"score", get:function(){ return S.driftScore - RUN.base; }, unit:"points", limit:50, s:[3000,7000,11000] },
  { id:"c2", name:"Cone Dance", mode:"autocross", cond:"day", type:"time", dist:620, clock:function(){ return S.autocrossTime; }, s:[48,38,32] },
  { id:"c3", name:"Mud and Rain", mode:"rally", cond:"rain", type:"time", dist:1300, s:[72,60,53] },
  { id:"c4", name:"Dodge the Junk", mode:"drive", cond:"fog", type:"clean", dist:1000, limit:75, junk:1, s:[32,15,4] },
  { id:"c5", name:"Mountain Duel", boss:1, mode:"touge", cond:"night", type:"race", dist:1500, rivals:[["jdm",35]] } ] },
 { name:"Most Wanted", car:"Apex Supercar", eng:"v10", ev:[
  { id:"d1", name:"Two Star Trouble", mode:"police", cond:"rain", type:"police", stars:2, s:[180,95,55] },
  { id:"d2", name:"Snow Pass", mode:"mountain", cond:"snow", type:"time", dist:1200, s:[104,86,74] },
  { id:"d3", name:"Speed Camera", mode:"topspeed", cond:"day", type:"speed", limit:32, s:[56,64,70] },
  { id:"d4", name:"Rush Hour Hero", mode:"rushhour", cond:"day", type:"score", get:function(){ return S.nearMiss - RUN.base; }, unit:"near misses", limit:60, s:[4,8,13] },
  { id:"d5", name:"Public Enemy", boss:1, mode:"police", cond:"night", type:"police", stars:3, s:[210,120,70] } ] },
 { name:"Legend", car:"Hyperion", eng:"scv8", ev:[
  { id:"e1", name:"Desert Rocket", mode:"desert", cond:"sunset", type:"speed", limit:40, s:[58,68,78] },
  { id:"e2", name:"Storm Weave", mode:"weave", cond:"storm", type:"score", get:function(){ return S.weaveScore || 0; }, unit:"points", limit:60, s:[2500,7000,15000] },
  { id:"e3", name:"Twelve Seconds", mode:"drag", cond:"sunset", type:"drag", s:[14.2,13,12.3] },
  { id:"e4", name:"Ice Rally", mode:"rally", cond:"snow", type:"time", dist:1700, s:[98,84,75] },
  { id:"e5", name:"The Last Race", boss:1, mode:"airace", cond:"sunset", type:"race", dist:2200, rivals:[["supercar",64],["vanta",71],["hyperion",78]] } ] }
];
if (window.MORE_CHAPTERS) CH = CH.concat(window.MORE_CHAPTERS);      /* chapters from other files. free: open from the start */
var ALL = []; CH.forEach(function(c, i){ c.ev.forEach(function(e){ e.ch = i; ALL.push(e); }); });
S.career = S.career || { stars:{}, paid:{} };
var st = function(e){ return S.career.stars[e.id] || 0; }, total = function(){ return ALL.reduce(function(a, e){ return a + st(e); }, 0); };
var chapStars = function(i){ return CH[i].ev.reduce(function(a, e){ return a + (e.boss ? 0 : st(e)); }, 0); }, bossNeed = function(i){ return Math.ceil((CH[i].ev.length - 1) * 1.5); };
var chapOpen = function(i){ return i === 0 || !!CH[i].free || st(CH[i - 1].ev[CH[i - 1].ev.length - 1]) > 0; }, open = function(e){ return chapOpen(e.ch) && (!e.boss || chapStars(e.ch) >= bossNeed(e.ch)); };
var cash = function(e){ return (e.boss ? 1500 : 600) * (CH[e.ch].pay || e.ch + 1); }, lower = function(e){ return ["time","drag","clean","police"].indexOf(e.type) >= 0; };
var starsRow = function(n){ return "<i>" + "★".repeat(n) + "</i>" + "★".repeat(3 - n); };
var far = function(m){ return S.units === "kmh" ? m >= 1000 ? m / 1000 + " km" : m + " m" : (m / 1609.34).toFixed(1).replace(/\.0$/, "") + (Math.abs(m - 1609) < 80 ? " mile" : " miles"); };
function goalText(e){ var f = e.type === "time" || e.type === "drag" || e.type === "police" ? function(x){ return T(x).replace(/\.0( s)?$/, "$1"); } : e.type === "speed" ? spd : null, a = e.s;
  if (e.type === "race") return e.rivals.length > 1 ? "Race " + e.rivals.length + " rivals over " + far(e.dist) + ". 1st earns ★★★, 2nd ★★, 3rd ★." : "Beat your rival over " + far(e.dist) + ". Win by 5 seconds or more for ★★★.";
  var head = { time:"Cover " + far(e.dist) + " fast.", drag:"Wait for green, then run the quarter mile.", clean:"Drive " + far(e.dist) + " in " + e.limit + " s without damage.", police:"Lose the police. They start at " + e.stars + " star" + (e.stars > 1 ? "s" : "") + ".", speed:"Go as fast as you can in " + e.limit + " s.", score:"Score as much as you can in " + e.limit + " s." }[e.type];
  var each = a.map(function(v, i){ return "★".repeat(i + 1) + " " + (f ? f(v) : e.type === "clean" ? (v <= 1 ? "no damage" : "under " + v + "%") : v.toLocaleString("en-US") + (i === 2 ? " " + e.unit : "")); }); return head + " " + each.join(", ") + "."; }
var RUN = { e:null, t0:0, base:0, dmg:0, top:0, over:false, last:null };
function setCond(c){ var s = $("condSelect"); if (s && s.value !== c){ s.value = c; s.dispatchEvent(new Event("change", { bubbles:true })); } S.cond = c; }
function start(e){ U.close("uiCareer"); U.close("uiCareerEnd"); if (window.OUT) OUT.first(function(){ begin(e); }); else begin(e); }
function begin(e){
  RUN.back = RUN.back || { mode:$("modeSelect").value, cond:$("condSelect").value };
  S.career_run = e.id; RUN.e = e; RUN.over = false; RUN.top = 0; RUN.last = null;
  RUN.car = true; CARS.lend();      /* your own car waits outside the event */
  setCond(e.cond); $("modeSelect").value = e.mode; setMode(e.mode);
  S.damage = 0; S.engDmg = 0; S.gearboxDmg = 0; S.boxBroken = S.beltBroken = S.pistonBroken = S.engBlown = false; S.flatTire = false; S.engineFire = false; S.coolantLow = false; S.headlightOut = false; S.spikeDamage = 0; S.fuel = 100; S.temp = Math.max(82, Math.min(S.temp, 92)); S.tireTemp = 85; S.tireWear = 0; S.brakeTemp = S.brakeTempR = 40; S.engineOn = true; S.stalled = false; if (typeof refreshStartUI === "function") refreshStartUI();
  if (e.type === "race"){ S.raceFinish = e.dist; S.raceDone = true;      /* the place and the money are counted here, not by the plain race */
    S.opponents = e.rivals.map(function(r, i){ return { name:["Rosa","Dex","Kit"][i], dist:i * 3 - 2, lat:e.rivals.length > 1 ? [-0.66, 0.66, -0.66][i] : -0.66, speed:0, cruise:r[1], color:["#2563eb","#c81e1e","#eab308"][i], style:r[0], braking:false, steer:0, yaw:0, phase:i * 2.1, career:1 }; }); if (e.rivals.length > 2) S.opponents[2].dist = 8; S.traffic = []; }
  if (e.junk){ var ln = lanesForMode(); for (var i = 0; i < 26; i++) addThing({ kind:["crate","tyre","barrier"][i % 3], dist:120 + i * 33, lat:ln[Math.floor(pxHash(i * 3.7) * ln.length)], len:1.1, w:i % 3 === 2 ? 0.46 : 0.24 }); }
  RUN.base = e.type === "score" ? (e.mode === "drift" ? S.driftScore : S.nearMiss) : 0;
  U.close("uiHome"); U.start(); if (S.auto) requestGear(1); RUN.t0 = S.time; RUN.arm = true;
  if (e.type === "police"){ var hunt = function(){ if (RUN.e !== e) return; S.speed = Math.max(12, S.speed); chaseStart(e.stars, "Lose the police!"); S.wantedCap = Math.min(e.stars + 1, 3); }; if (window.TRAVEL) TRAVEL.after(hunt); else hunt(); }
  $("careerHud").classList.add("on"); put("chG", e.name);
}
function grade(e, v){ var n = 0; for (var i = 0; i < 3; i++) if (lower(e) ? v <= e.s[i] : v >= e.s[i]) n = i + 1; return n; }
function finish(n, text, why){
  if (RUN.over) return; RUN.over = true; var e = RUN.e, was = st(e), win = 0, more = []; RUN.last = { n:n, text:text };
  if (n > was){ S.career.stars[e.id] = n; win += Math.round(cash(e) * (n - was) / 3) + (was ? 0 : cash(e)); }
  if (win){ cashIn(win); S.earned += win; more.push("+" + fmtMoney(win)); }
  if (e.boss && n > 0 && !S.career.paid[e.ch]){ S.career.paid[e.ch] = true; var c = CH[e.ch], bi = BODIES.findIndex(function(b){ return b.name === c.car; }); if (bi >= 0){ if (S.ownedBodies[bi]){ cashIn(5000); more.push("+$5,000 (you already own the " + c.car + ")"); } else { S.ownedBodies[bi] = true; CARS.fresh(bi); more.push("New car: <em>" + c.car + "</em>"); } }
    if (c.eng && !S.ownedEngines[c.eng]){ S.ownedEngines[c.eng] = true; more.push("New engine: <em>" + ENGINES.find(function(x){ return x.id === c.eng; }).name + "</em>"); if (typeof buildEnginePicker === "function") buildEnginePicker(); } if (CH[e.ch + 1] && !CH[e.ch + 1].free) more.push("Chapter " + (e.ch + 2) + " is open: " + CH[e.ch + 1].name); }
  if (window.__saveGame) __saveGame(); if (n && typeof chirp === "function") chirp(n);
  setTimeout(function(){ PLAIN = false; $("ceMap").textContent = "Career"; $("ceRetry").textContent = "Try again"; $("ceRetry").classList.remove("ui-primary"); $("ceName").textContent = e.name; $("ceStars").innerHTML = [0,1,2].map(function(i){ return i < n ? '<i style="animation-delay:' + (.12 + i * .22) + 's">★</i>' : "★"; }).join(""); $("ceVal").textContent = text;
    $("ceMore").innerHTML = more.length ? more.join(" · ") : n ? (n > was ? "" : "Your best is still " + "★".repeat(was)) : (why || goalText(e)); var nx = next(e); $("ceNext").hidden = !nx || !n; $("ceNext").textContent = nx ? "Next: " + nx.name : ""; U.open("uiCareerEnd"); }, n ? 900 : 700);
}
var PLAIN = false; window.RACE_END = function(q){
  if (S.career_run) return; var m = S.mode; if (typeof chirp === "function" && q.place === 1) chirp(3); if (window.__saveGame) __saveGame();
  setTimeout(function(){ if (!S.raceDone || S.mode !== m || document.body.classList.contains("ui-home") || S.career_run) return; PLAIN = true; var w = q.of ? ["1st","2nd","3rd","4th"][q.place - 1] + " of " + q.of : q.place === 1 ? "Won" : "Lost";
    $("ceName").textContent = q.name; $("ceStars").innerHTML = q.place === 1 ? '<i class="pl">' + w + "</i>" : "<b>" + w + "</b>"; $("ceVal").textContent = q.text; $("ceMore").textContent = (q.cash ? (q.cash > 0 ? "+" : "-") + fmtMoney(Math.abs(q.cash)) + ", " : "") + "top speed " + roadPace((S.topSpeed || 0));
    $("ceNext").hidden = true; $("ceMap").textContent = "Home"; $("ceRetry").textContent = q.again || "Race again"; $("ceRetry").classList.add("ui-primary"); U.open("uiCareerEnd"); }, 1100); };
function next(e){ var i = ALL.indexOf(e); for (var k = 1; k < ALL.length; k++){ var x = ALL[(i + k) % ALL.length]; if (open(x) && !st(x)) return x; } return null; }
function careerTick(){
  var e = RUN.e; if (!e || RUN.over || S.uiPaused || S.replayActive) return; if (e.road ? !(window.LP_ROADS && LP_ROADS.on) : S.mode !== e.mode){ stop(); RUN.back = null; return; }      /* you picked another place: that one is saved */
  if (window.TRAVEL && TRAVEL.on){ RUN.arm = true; RUN.top = 0; return; }      /* on the way there: nothing counts yet */
  if (RUN.arm){ RUN.arm = false; RUN.t0 = S.time; }
  var t = S.time - RUN.t0, d = S.distance, v, p = 0, txt = "", now = 0; RUN.top = Math.max(RUN.top, S.speed);
  if (e.type === "time"){ v = e.clock ? e.clock() : t; p = d / e.dist; txt = T(v); now = grade(e, v); if (d >= e.dist) return finish(now, T(v), "Too slow this time. Aim for " + T(e.s[0]) + "."); if (t > e.s[0] * 1.5) return finish(0, "Out of time"); }
  else if (e.type === "clean"){ v = S.damage; p = d / e.dist; txt = Math.max(0, e.limit - t).toFixed(0) + " s"; now = grade(e, v); if (d >= e.dist) return finish(now, v < 1 ? "Not a scratch" : Math.round(v) + "% damage"); if (t > e.limit) return finish(0, "Out of time"); }
  else if (e.type === "score" || e.type === "speed"){ v = e.type === "speed" ? RUN.top : e.get(); p = 1 - t / e.limit; now = grade(e, v); var s = e.type === "speed" ? spd(v) : Math.round(v).toLocaleString("en-US"); txt = s + " · " + Math.max(0, Math.ceil(e.limit - t)) + " s"; if (t >= e.limit) return finish(now, e.type === "speed" ? s : s + " " + e.unit); }
  else if (e.type === "drag"){ if (S.dragState === "foul"){ if (!RUN.foul){ RUN.foul = S.time; } else if (S.time - RUN.foul > 1.6){ RUN.foul = 0; setMode("drag"); if (S.auto) requestGear(1); } txt = "Too early!"; } else if (S.dragState === "green" || S.dragState === "done"){ v = S.time - S.dragGreenAt; p = d / 402.3; txt = T(v); now = grade(e, v); if (d >= 402.3) return finish(now, T(v)); if (v > 40) return finish(0, "Out of time"); } else txt = "Wait…"; if (S.dragState === "staging" || S.dragState === "lights") now = 3; }
  else if (e.type === "police"){ v = t; txt = T(t); now = grade(e, t); p = S.cool; if (S.chaseResult){ if (S.chaseResult.result === "escaped") return finish(Math.max(1, now), "Escaped in " + T(S.chaseResult.time)); S.copRestart = 0; S.speed = 0; return finish(0, "Busted!", "Don't stop. Use the traffic to slow them down."); } }
  else if (e.type === "race"){ var ah = 0, lead = 0; S.opponents.forEach(function(o){ if (o.done || o.dist > d) ah++; if (o.dist >= e.dist && !o.done) o.done = t; lead = Math.max(lead, o.dist); }); p = d / e.dist; var solo = e.rivals.length === 1; txt = solo ? (ah ? "Behind" : "Ahead") : "P" + (ah + 1) + " of " + (e.rivals.length + 1);
    if (solo){ var ld = (d - S.opponents[0].dist) / Math.max(10, S.speed); now = ah ? 0 : ld >= 5 ? 3 : ld >= 2 ? 2 : 1; } else now = Math.max(0, 3 - ah); if (d >= e.dist) return finish(now, solo ? (now ? "You won the duel" : "Beaten this time") : "Finished " + ["1st","2nd","3rd","4th"][ah]); if (t > 240) return finish(0, "Out of time"); }
  if (S.damage >= 99) return finish(0, "Car wrecked");
  put("chV", txt); if (last.cr !== now){ last.cr = now; $("chR").textContent = "★".repeat(now) || "–"; } wid("chP", p);
}
function stop(){ if (RUN.car){ RUN.car = null; CARS.giveBack(); } RUN.e = null; S.career_run = null; $("careerHud").classList.remove("on"); }
var sel = null;
function pick(e){ sel = e; document.querySelectorAll(".cev").forEach(function(b){ b.classList.toggle("sel", b.dataset.id === e.id); }); var c = CH[e.ch]; $("ciName").textContent = e.name;
  $("ciGoal").innerHTML = goalText(e) + (e.boss && !S.career.paid[e.ch] ? " Prize: <em>" + c.car + "</em>." : st(e) < 3 ? " Pays up to <em>" + fmtMoney(cash(e) * 2) + "</em>." : ""); }
function render(){
  $("carStars").textContent = total() + " of " + ALL.length * 3 + " ★"; var box = $("carList"); box.innerHTML = "";
  CH.forEach(function(c, i){ var s = document.createElement("section"); s.className = "chap"; var last2 = c.ev[c.ev.length - 1], need = bossNeed(i) - chapStars(i);
    s.innerHTML = "<header><b>" + (i + 1) + ". " + c.name + "</b><span>" + (!chapOpen(i) ? "Win " + CH[i - 1].ev[CH[i - 1].ev.length - 1].name + " to open" : st(last2) ? "Complete" : need > 0 ? need + " more ★ to open " + last2.name : last2.name + " is ready") + "</span></header><div class='evs'></div>";
    c.ev.forEach(function(e){ var b = document.createElement("button"); b.className = "cev" + (e.boss ? " boss" : ""); b.dataset.id = e.id; b.disabled = !open(e); b.innerHTML = "<b></b><span class='s'>" + starsRow(st(e)) + "</span>"; b.firstChild.textContent = e.name; b.addEventListener("click", function(){ if (sel === e) start(e); else pick(e); }); s.lastChild.appendChild(b); }); box.appendChild(s); });
  var first = ALL.find(function(e){ return open(e) && !st(e); }) || ALL.find(function(e){ return open(e) && st(e) < 3; }) || ALL[0]; pick(first); var b = box.querySelector(".sel"); if (b) box.scrollTop = Math.max(0, b.offsetTop - box.offsetTop - 60);
}
function show(){ stop(); if (RUN.back){ setCond(RUN.back.cond); $("modeSelect").value = RUN.back.mode; setMode(RUN.back.mode); RUN.back = null; } U.home(); render(); U.open("uiCareer"); }
var btn = document.createElement("button"); btn.id = "uiCareerBtn"; btn.innerHTML = "Career<small></small>"; $("uiHome").appendChild(btn);
var sync = function(){ btn.lastChild.textContent = total() + " of " + ALL.length * 3 + " ★"; }; sync(); setInterval(sync, 1500);
btn.addEventListener("click", function(){ render(); U.open("uiCareer"); }); $("carClose").addEventListener("click", function(){ U.close("uiCareer"); sync(); }); $("carGo").addEventListener("click", function(){ if (sel) start(sel); });
$("ceMap").addEventListener("click", function(){ U.close("uiCareerEnd"); if (PLAIN) U.home(); else show(); }); $("ceRetry").addEventListener("click", function(){ if (PLAIN){ U.close("uiCareerEnd"); $("uiPauseRestart").click(); } else start(RUN.e); }); $("ceNext").addEventListener("click", function(){ var n = next(RUN.e); if (n) start(n); });
$("uiDrive").addEventListener("click", function(){ if (RUN.e){ stop(); } }, true);
["uiPauseHome"].forEach(function(id){ if ($(id)) $(id).addEventListener("click", function(){ if (RUN.e){ stop(); if (RUN.back){ setCond(RUN.back.cond); $("modeSelect").value = RUN.back.mode; setMode(RUN.back.mode); RUN.back = null; } } }); });
if ($("uiPauseRestart")) $("uiPauseRestart").addEventListener("click", function(ev){ if (RUN.e){ ev.stopImmediatePropagation(); var e = RUN.e; $("uiPause").classList.remove("open"); start(e); } }, true);
function quit(){ if (!RUN.e && !RUN.car) return; stop(); if (RUN.back){ var b = RUN.back; RUN.back = null; setCond(b.cond); $("modeSelect").value = b.mode; setMode(b.mode); } }
window.__career = { quit:quit, CH:CH, ALL:ALL, start:start, RUN:RUN, tick:careerTick, grade:grade };
var hn = document.createElement("button"); hn.className = "sig-btn"; hn.id = "hudHorn"; hn.setAttribute("aria-label", "Horn"); hn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 10v4h4l9 4V6L7 10z"/><path d="M19.5 9.5v5"/></svg>'; $("signalPad").appendChild(hn);
var hl = document.createElement("button"); hl.className = "sig-btn"; hl.id = "hudLights"; hl.setAttribute("aria-label", "Headlights"); hl.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M13 5c5 0 8 3 8 7s-3 7-8 7c-2-4-2-10 0-14z"/><path d="M8 7H3M7.5 12H2.5M8 17H3"/></svg>'; $("sigRightBtn").insertAdjacentElement("afterend", hl);
var itsDark = function(){ return !!PX.dark; }, flipLights = function(){ var on = !headlightsOn(itsDark()); S.headlights = on === itsDark() ? "auto" : on ? "on" : "off"; if (S.signalClick !== false && typeof relayClick === "function"){ try{ initAudio(); relayClick(on, 1); }catch(x){} } say(on ? "Headlights on." : "Headlights off."); };
hl.addEventListener("click", flipLights); window.addEventListener("keydown", function(ev){ if (ev.code === "KeyJ" && !ev.repeat && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) flipLights(); });
var honkOff = 0; hn.addEventListener("pointerdown", function(ev){ ev.preventDefault(); try{ initAudio(); honkOwn(0.6); }catch(x){} S.honking = true; clearTimeout(honkOff); honkOff = setTimeout(function(){ S.honking = false; }, 900); });
var sh = document.querySelector("#uiSettings .ui-sheet"), sr = document.createElement("div"); sr.className = "ui-setting"; sr.innerHTML = '<div class="lab"><b>Random events</b><span>Animals, roadworks, rockslides, speed traps and street racers while you drive.</span></div><button class="ui-btn" id="uiEventsBtn"></button>'; sh.insertBefore(sr, sh.lastElementChild);
var evs = function(){ $("uiEventsBtn").textContent = S.eventsOn ? "On" : "Off"; $("uiEventsBtn").setAttribute("aria-pressed", String(!!S.eventsOn)); }; evs(); $("uiEventsBtn").addEventListener("click", function(){ S.eventsOn = !S.eventsOn; evs(); });
(function tick(){ requestAnimationFrame(tick); var now = performance.now() / 1000, on = String(headlightsOn(itsDark())); if (hl.getAttribute("aria-pressed") !== on) hl.setAttribute("aria-pressed", on); warnTick(now); careerTick(); })();
})();
