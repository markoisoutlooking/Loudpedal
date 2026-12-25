
/* ===== Pop-up texts in many styles, phone messages, police stars =====
   say(text) is still the one way to put a message on the road. This file decides how it
   looks: LOOK maps what a message says to a style, and everything else stays plain.
   chat() adds short lines of its own while you drive; they never replace a real message. */
(function(){
"use strict";
var $ = function(i){ return document.getElementById(i); }, el = $("stageMsg"), pick = function(a){ return a[Math.floor(Math.random() * a.length)]; }, KEY = "carsim.popups.v1";
var OPT = { texts:"lots", stars:true }; try{ var sv = JSON.parse(localStorage.getItem(KEY) || "{}"); if (/^(lots|some|plain)$/.test(sv.texts)) OPT.texts = sv.texts; if (sv.stars === false) OPT.stars = false; }catch(e){} S.starsOn = OPT.stars;
var IC = {
  warn:'<svg viewBox="0 0 30 30"><path d="M15 2 29 27H1z" fill="currentColor"/><path d="M13.4 10h3.2l-.5 9h-2.2zM13.5 21h3v3h-3z" fill="var(--bg)"/></svg>',
  radio:'<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"><path d="M4 10h8v13H4zM10 10V3" /><path class="w" d="M16 9a5 5 0 0 1 0 8"/><path class="w w2" d="M20 5a11 11 0 0 1 0 16"/></svg>' };
var NEAR = ["Near miss!","So close!","Inches!","Paint check!","Threaded it!","Nice squeeze!","Too close!","Mirror to mirror!","Whoosh!","Missed by a hair!"];
/* what the message says, its style, extra class, other ways to say its first words */
var LOOK = [
  [/^Near miss/, "hit", "", NEAR], [/^Airborne/, "hit", "", ["Airborne!","Lift-off!","Wheels up!","Flying!","Look, no road!"]], [/^(FLIP|Landed)/, "hit"], [/^Drift chain/, "hit"], [/^Clutch kick/, "hit"], [/^(Shunted|Good hit|Pushed)/, "hit", "x3"], [/^Ran a red light/, "stamp", "bad"], [/^Bonk/, "hit"], [/^Rev-matched/, "hit"], [/^Quack/, "hit"], [/^Grip is back/, "plain"],
  [/^Crash/, "crash", "", ["Crash!","Crunch!","Ouch!","Bang!","That'll buff out!","Smash!"]], [/^Side scrape/, "crash", "", ["Side scrape!","Scraaape!","There goes the paint!"]], [/^(Bad landing|Grind|Straight through|You hit a|Rock hit|Tumbleweed|The deer leapt|Pothole)/, "crash"],
  [/^(Police|Dispatch|Backup|More police|Another unit|They found|They clipped|Round two|Caught speeding|You're wanted|Police car out|Spike strip|Roadblock|One star|Lose the)/, "radio"],
  [/^(You lost them|Robbers stopped|Dare done|Parked)/, "stamp", "good"], [/^(Busted|Red light! You|Dare lost|The robbers got)/, "stamp", "bad"], [/new best|^Achievement|^License .* passed|beaten!/i, "stamp"],
  [/^(Roadworks|A truck lost|Oil on)/, "sign", "works"], [/^(Speed trap|Sheep cross|Deer cross|Ducks cross|Rockslide|Is that a wheel|Red light ahead|Ambulance behind|Strong side wind|Strong wind)/, "sign"], [/^(Supply drop)/, "sign", "info"],
  [/^(Street racer|Dare:)/, "neon"], [/^Bank robbers/, "neon", "v2"], [/^(What is that light|Get under|Fireworks|Beamed up)/, "neon", "v3"],
  [/^(A sudden downpour|Hydroplaning|Wet leaves|Rain|Snow|Fog)/, "wave"], [/📸|Speed camera/, "stamp", "bad"],
  [/\+\$[\d,]+\.?$|^A money van|^Toll paid/, "cash"]
];
/* fetch the lettering now, or the first message of each style would start out blank */
if (document.fonts && document.fonts.load) ["Pop Comic","Pop Stamp","Pop Radio","Pop Neon"].forEach(function(f){ document.fonts.load("20px \"" + f + "\""); });
var timer = null, now = function(){ return performance.now(); }, shownAt = 0, until = 0, mine = false, lastNear = 0, streak = 0;
function esc(t){ return t.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
/* one box per letter, so letters can move; words stay whole */
function letters(t, from){ var n = from || 0; return t.split(" ").map(function(w){ return '<span style="white-space:nowrap">' + Array.from(w).map(function(c){ return '<i style="--n:' + (n++) + '">' + esc(c) + "</i>"; }).join("") + "</span>"; }).join(" "); }
function cut(t){ var m = t.match(/^(.{2,34}?[!?.:])\s+(\S.*)$/) || t.match(/^(.{2,30}?)\s+[—·]\s+(\S.*)$/); return m ? [m[1].replace(/[.:]$/, ""), m[2]] : [t.replace(/\.$/, ""), ""]; }
function paint(kind, extra, head, sub){
  el.classList.remove("msg-hide"); el.className = el.className.split(/\s+/).filter(function(c){ return !/^(pop-|x[234]$|v[23]$|good$|bad$|works$|info$)/.test(c); }).concat("pop-" + kind, extra ? extra.split(" ") : []).join(" ");
  var h = head.indexOf("$") >= 0 ? esc(head) : null, S1 = sub ? '<span class="s">' + esc(sub) + "</span>" : "";
  el.innerHTML = kind === "plain" ? '<span class="bx">' + esc(head) + "</span>"
    : kind === "quip" ? '<span class="bx">' + letters(head) + "</span>"
    : kind === "radio" ? '<span class="bx"><span class="ic">' + IC.radio + '</span><span class="t"><span class="h">' + (h || letters(head)) + "</span>" + (sub ? '<span class="s">' + (sub.indexOf("$") >= 0 ? esc(sub) : letters(sub, head.length)) + "</span>" : "") + "</span></span>"
    : kind === "sign" ? '<span class="bx"><span class="ic">' + IC.warn + '</span><span><span class="h">' + esc(head) + "</span>" + S1 + "</span></span>"
    : '<span class="bx"><span class="h">' + (h || (/hit|crash|wave/.test(kind) ? letters(head) : esc(head))) + "</span>" + S1 + "</span>";
}
function show(text, ms){ clearTimeout(timer); shownAt = now(); until = shownAt + ms; timer = setTimeout(function(){ el.classList.add("msg-hide"); }, ms); }
var plainSay = say;
say = function(text, sticky){
  if (S.copRestart > 0 && S.mode !== "police" && !sticky) return;      /* the fine stays readable while you are stopped */
  text = String(text).replace(/^Busted! (?=Fined)/, ""); mine = false; var ms = sticky ? 4200 : 2600; if (text.length > 55) ms = Math.max(ms, 3400);
  if (OPT.texts === "plain"){ paint("plain", "", text, ""); show(text, ms); return; }
  for (var i = 0; i < LOOK.length; i++) if (LOOK[i][0].test(text)){
    var L = LOOK[i], p = cut(text.replace("📸 ", "")), extra = L[2] || "";
    if (L[3]) p[0] = pick(L[3]);
    if (L[3] === NEAR){ var t = now(); streak = t - lastNear < 6500 ? streak + 1 : 1; lastNear = t; if (streak > 1){ p[0] += " x" + streak; extra = "x" + Math.min(4, streak); } p[1] = p[1].replace(/^\+150 · /, ""); }
    if (L[1] === "cash" && !p[1]){ var q = p[0].match(/^(.*?)\s*(\+\$[\d,]+)$/); if (q) p = [q[1], q[2]]; }
    if (L[1] === "crash") p[1] = (p[1].match(/^[^.!?]+[.!?]/) || [p[1]])[0];
    if (L[1] === "stamp" && p[0].length > 24 && /new best/i.test(p[0])) p = ["New best!", p[0].replace(/\s*[—·,-]?\s*new best!?/i, "")];
    if (p[0].length > 44 && /hit|neon|stamp|wave/.test(L[1])) break;
    paint(L[1], extra, p[0], p[1]); show(text, ms); if (window.sfx && !S.uiPaused){ if (L[1] === "radio") sfx("police_radio", { gain:.8 }); else if (L[1] === "cash") sfx("coin", { gain:.7 }); else if (L[3] === NEAR) sfx("whoosh", { gain:.7 }); else if (/neon|sign|stamp|wave/.test(L[1])) sfx("popup", { gain:.6 }); } return; }
  paint("plain", "", text, ""); show(text, ms);
};
/* ---------- short lines while you drive ---------- */
var Q = {
  mph:{ 60:["Cruising now.","Sixty and smooth."], 80:["Moving along nicely.","Wind's picking up."], 100:["Triple digits!","One hundred!","Hold on tight."], 120:["Hats off. Literally.","The trees are a blur."], 150:["Is this thing legal?","150! Tyres are singing."], 180:["Low-flying aircraft!","180! Don't blink."], 200:["TWO HUNDRED!","Warp speed!"] },
  pass:["Five passed. Easy.","They're all standing still.","Excuse me, coming through.","Left them behind.","Traffic? What traffic?"],
  clean:["Smooth driving.","Not a scratch.","Your insurance company smiles.","Textbook stuff."],
  brake:["Brakes work. Good.","Seatbelts earned their keep.","Nose down, eyes up."],
  red:["Let it scream!","Redline symphony.","She's singing!","Shift. Any time now."],
  slide:["Sideways is a way.","Hold it... hold it...","Smoke show!","Tyres hate this trick."],
  still:["Nice parking.","Admiring the view?","The gas is on the right.","Birds are landing on you."],
  night:["Quiet road tonight.","City lights, open road.","Stars are out.","Night owls only."],
  rain:["Wipers earning their pay.","Puddles ahead. Probably.","Easy on the gas, it's wet."], winter:["Black ice loves a hero.","Gloves on."], desert:["Hot road, hotter tyres.","Sand gets everywhere."], city:["Watch the crosswalks.","Smells like street food."], mountain:["Eyes on the bends.","That's a long way down."], highway:["Next exit: glory.","Keep right. Or don't."],
  any:["Good road, good car.","This is the good part.","Loud pedal, right side.","Just you and the road.","Somewhere, a song fits this.","Turn it up.","Smells like petrol.","No destination needed.","Sunday drivers beware.","Engine sounds happy.","Best seat in the house."],
  hurt:["Something is rattling.","That noise is new.","She's held on by hope."], dirt:["Is it brown or is it dirt?","Someone wrote 'wash me'."], dodge:["Clear road. Breathe.","Heart rate: dropping."] };
var WHO = { Mom:["M","#c2417c"], Tony:["T","#2f7fe0"], Vex:["V","#7a3ff2"], Boss:["B","#3c4452"], Grandpa:["G","#8a5a2b"], Insurance:["$","#1f8f4e"], Unknown:["?","#111318"], Dex:["D","#d8542a"] };
var P = {
  any:[["Mom","Are you driving? Don't answer this."],["Mom","Dinner is at 7. Not 7:30."],["Grandpa","In my day we had three gears and no doors."],["Grandpa","Is it a stick? Good."],["Vex","Saw your car. Cute."],["Vex","My lap time says hi."],["Tony","Got a cam in the shop with your name on it."],["Tony","Oil is cheaper than engines. Just saying."],["Dex","Meet tonight. Bring something loud."],["Dex","Who taught you to drive? Asking for a friend."],["Unknown","Nice paint. Shame if someone overtook it."],["Boss","Traffic again? That's four Mondays."],["Mom","Your cousin got a sensible car."],["Dex","New stretch of road just opened. Empty."],["Grandpa","Check the tyre pressures. Always."],["Vex","Race you to anywhere."],["Unknown","Wrong number. Cool exhaust though."],["Boss","Take the long way. I would."]],
  crash:[["Insurance","We have noticed. Again."],["Tony","I heard that from here."],["Mom","Was that you on the traffic report?"],["Vex","Bold parking."],["Insurance","Your monthly rate says ouch."]],
  chase:[["Mom","Why are you on the news?!"],["Dex","Helicopter over my house. That you?"],["Boss","So not coming in today, then."],["Vex","Okay. That was actually good."]],
  bust:[["Mom","We will talk about this."],["Dex","I don't have bail money. Sorry."],["Vex","Haha."]],
  fuel:[["Tony","Fuel light is not a suggestion."],["Grandpa","Running on fumes? Coast downhill."]], hurt:[["Tony","Bring it in before a door falls off."],["Tony","That smoke isn't a feature."]], dirt:[["Mom","When did you last wash that car?"],["Dex","Car wash. Please. We have standards."]],
  night:[["Mom","It's late. Text me when you're home."],["Dex","Streets are empty. Just saying."]], fast:[["Vex","Who just went past my window?"],["Mom","I have a bad feeling. Slow down."]] };
var used = {}; function fresh(list, id){ var u = used[id] || (used[id] = []); if (u.length >= list.length) u.length = 0; var o = list.map(function(_, i){ return i; }).filter(function(i){ return u.indexOf(i) < 0; }), i = pick(o); u.push(i); return list[i]; }
function quip(id, list){ if (OPT.texts !== "lots" || now() < until + 1200) return false; nextQuip = now() + 13000 + Math.random() * 12000; paint("quip", "", fresh(list || Q[id], id), ""); mine = true; show("", 2100); return true; }
var ph = document.createElement("div"); ph.id = "phoneX"; ph.setAttribute("role", "status"); ph.innerHTML = "<em></em><div><b></b><span></span></div>"; document.body.appendChild(ph); var phT = 0, phOn = false;
function phone(id){
  if (OPT.texts === "plain" || phOn) return; var m = fresh(P[id], "p" + id), w = WHO[m[0]], sh = document.querySelector(".shifter"); phOn = true; nextPhone = now() + (OPT.texts === "some" ? 95000 : 42000) + Math.random() * 40000;
  if (sh && sh.offsetHeight){ var b = sh.offsetTop + sh.offsetHeight + 8, gas = document.querySelector(".pedals-card"), room = (gas && gas.offsetHeight ? gas.offsetTop : innerHeight) - b; document.documentElement.style.setProperty("--px-top", b + "px"); }
  ph.querySelector("em").textContent = w[0]; ph.querySelector("em").style.background = w[1]; ph.querySelector("b").textContent = m[0]; ph.querySelector("span").innerHTML = "<u></u><u></u><u></u>"; ph.className = "on buzz"; if (window.sfx) sfx("notify"); else if (typeof beep === "function"){ beep(988, .07, .035); setTimeout(function(){ beep(1319, .09, .035); }, 90); }
  clearTimeout(phT); phT = setTimeout(function(){ ph.querySelector("span").textContent = m[1]; phT = setTimeout(function(){ ph.className = ""; phOn = false; }, 4600); }, 850);
}
var nextQuip = now() + 9000, nextPhone = now() + 30000, st = { top:0, passed:0, crash:S.crashes || 0, cleanAt:0, still:0, red:0, v:0, vT:0, brakeAt:0, chase:false };
function chat(dt){
  var v = Math.abs(S.speed), t = now(), mph = v * 2.237, unit = S.units === "mph" ? mph : v * 3.6, night = typeof PXL !== "undefined" && PXL.n > .5;
  if (S.crashes > st.crash){ if (Math.random() < .35 && t > nextPhone - 30000) setTimeout(phone, 2600, "crash"); st.cleanAt = S.distance; } st.crash = S.crashes || 0; if (S.distance < st.cleanAt) st.cleanAt = S.distance;
  if (st.chase && !S.chase && S.chaseResult) setTimeout(phone, 3800, S.chaseResult.result === "busted" ? "bust" : "chase"); st.chase = S.chase;
  if (S.nearMiss < st.near) st.near = 0;
  /* speed milestones: once each, again after slowing right down */
  if (v < 8) st.top = 0; for (var k in Q.mph) if (unit >= +k && st.top < +k){ var was = st.top; st.top = +k; if (+k >= 100 || !was) if (t > nextQuip - 9000 && quip("m" + k, Q.mph[k])) return; }
  st.vT += dt; if (st.vT > .9){ if (st.v - v > 13 && S.brake > .4 && t - st.brakeAt > 45000 && S.crashes === st.crash){ st.brakeAt = t; quip("brake"); } st.v = v; st.vT = 0; }
  st.red = S.rpm > eng().redline * .96 && v > 6 ? st.red + dt : 0; if (st.red > 1.3 && t > nextQuip - 6000){ st.red = -20; if (quip("red")) return; }
  st.still = v < .4 && S.engineOn && S.mode !== "parking" && !(S.copRestart > 0) ? st.still + dt : 0; if (st.still > 14){ st.still = -40; quip("still"); return; }
  if (v < 6) return;
  if (t > nextPhone && !S.chase && !document.body.classList.contains("warned")){ phone(S.fuel < 14 ? "fuel" : S.damage > 55 && Math.random() < .6 ? "hurt" : S.dirtLevel > .7 && Math.random() < .5 ? "dirt" : mph > 130 && Math.random() < .5 ? "fast" : night && Math.random() < .35 ? "night" : "any"); return; }
  if (t < nextQuip || S.chase || S.evt && S.evt.kind !== "fireworks") return;
  if (Math.abs(S.yaw) > .4) return void quip("slide");
  if (S.distance - st.cleanAt > 1800){ st.cleanAt = S.distance; return void quip("clean"); }
  var a = ["any","any"]; if (night) a.push("night"); if (/rain|storm/.test(S.cond)) a.push("rain","rain"); if (S.season === "winter") a.push("winter"); if (Q[S.mode]) a.push(S.mode); if (S.mode === "rushhour") a.push("city"); if (S.damage > 50) a.push("hurt"); if (S.dirtLevel > .7) a.push("dirt"); if (S.traffic && !S.traffic.some(function(c){ return Math.abs(c.dist - S.distance) < 90; })) a.push("dodge"); if (mph > 70) a.push("pass"); quip(pick(a));
}
/* ---------- police stars ---------- */
var LH = $("leftHud"), box = document.createElement("div"); box.id = "chaseHud"; var pt = function(R, r, a){ return [15 + Math.sin(a) * (a % 1 === 9 ? r : R), 15.5 - Math.cos(a) * R]; };
function star(on){ var o = "", c = [15, 16], i, A = [], B = []; for (i = 0; i < 5; i++){ var a = i * 1.25664, b = a + .62832; A.push([15 + Math.sin(a) * 14, 16 - Math.cos(a) * 14]); B.push([15 + Math.sin(b) * 6.1, 16 - Math.cos(b) * 6.1]); }
  var out = A.map(function(p, i){ return p.map(function(n){ return n.toFixed(1); }) + " " + B[i].map(function(n){ return n.toFixed(1); }); }).join(" "); o = '<polygon points="' + out + '" fill="' + (on ? "#15110a" : "rgba(0,0,0,.35)") + '" stroke="' + (on ? "#15110a" : "rgba(255,255,255,.38)") + '" stroke-width="' + (on ? 3.4 : 1.6) + '" stroke-linejoin="round"/>';
  if (on) for (i = 0; i < 5; i++){ var L = B[(i + 4) % 5], R = B[i], tri = function(q, f){ return '<polygon points="' + [c, A[i], q].map(function(p){ return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ") + '" fill="' + f + '" stroke="' + f + '" stroke-width=".4"/>'; }; o += tri(L, ["#fff0a3","#ffd84a","#f0ac17","#ffcb2e","#ffe88a"][i]) + tri(R, ["#ffcf2e","#e89d10","#c97f0a","#d98f0c","#f7b91e"][i]); }
  return '<svg viewBox="0 0 30 30" aria-hidden="true">' + o + "</svg>"; }
box.innerHTML = '<div class="st" id="chS">' + "<b>".repeat(5).split("<b>").slice(1).map(function(){ return "<b>" + star(false) + '<span class="f">' + star(true).replace("<svg", '<svg class="g"') + "</span></b>"; }).join("") + '</div><div class="ln"><span id="chT"></span><span id="chN"></span></div><div class="bar"><i id="chB"></i></div>';
LH.insertBefore(box, LH.firstChild); box.querySelectorAll(".f").forEach(function(f){ f.style.cssText = "position:absolute;inset:0;display:block"; }); var ss = [].slice.call(box.querySelectorAll(".st b"));
var dare = document.createElement("div"); dare.id = "dareHud"; dare.innerHTML = '<div class="ln"><span></span><span></span></div><div class="bar"><i></i></div>'; LH.appendChild(dare);
var big = document.createElement("div"); big.id = "bigStamp"; big.innerHTML = "<b>BUSTED</b>"; document.body.appendChild(big);
var last = {}, set = function(k, v, f){ if (last[k] !== v){ last[k] = v; f(v); } }, txt = function(e, k, v){ set(k, v, function(){ e.textContent = v; }); };
function law(){
  var on = !!S.chase, heat = !on && S.starsOn && (S.heat > .02 || S.lawEye) && !S.uiPaused, vis = on || heat || S.copRestart > 0 && !!S.chaseResult, run = window.__career && __career.RUN.e;
  set("vis", vis, function(){ box.classList.toggle("on", vis); }); set("both", !!(vis && run), function(b){ LH.classList.toggle("both", b); }); set("big", S.copRestart > .2 && S.chaseResult && S.chaseResult.result === "busted", function(b){ big.classList.toggle("on", !!b); });
  var d = S.dare; set("dare", !!d, function(b){ dare.classList.toggle("on", b); }); if (d){ var q = dare.querySelectorAll("span"); txt(q[0], "dn", d.name); txt(q[1], "dt", Math.max(0, Math.ceil(d.time - d.t)) + " s"); var w = Math.round(d.n * 100) + "%"; set("dw", w, function(){ dare.querySelector("i").style.width = w; }); }
  if (!vis) return;
  var w0 = on ? S.wanted : S.heat, n = on ? Math.max(1, Math.ceil(w0 - .001)) : 0;
  /* the last star fills up as you get closer to it */
  ss.forEach(function(b, i){ var p = i < n ? 100 : on ? 0 : i === 0 ? Math.round(w0 * 20) * 5 : 0; set("p" + i, p, function(){ b.style.setProperty("--p", p + "%"); }); });
  if (last.n !== n){ if (n > (last.n || 0)) for (var i = last.n || 0; i < n; i++){ ss[i].classList.remove("new"); void ss[i].offsetWidth; ss[i].classList.add("new"); } last.n = n; ss.forEach(function(b, i){ if (i >= n) b.classList.remove("new"); }); if (on && typeof beep === "function") beep(n > 1 ? 740 : 620, .12, .05); }
  var hot = S.bust > .02, cool = !hot && S.cool > .02, why = S.time - S.crimeAt < 2.6 && S.crimeWhy;
  txt($("chT"), "t", !on ? S.copRestart > 0 ? "Busted" : S.lawEye ? S.heat > .02 ? "They see you!" : "Patrol car near" : S.crimeWhy || "Watch it" : hot ? "Keep moving!" : why ? why : cool ? "Losing them" : "Police"); txt($("chN"), "nn", on && S.policeGap < 159 && !why ? (S.units === "mph" ? Math.round(S.policeGap * 3.28) + " ft" : Math.round(S.policeGap) + " m") : "");
  var wd = Math.round((hot ? S.bust : S.cool) * 100) + "%"; set("wd", wd, function(){ $("chB").style.width = wd; }); set("cls", (on ? "chase " : "heat ") + (hot ? "hot " : "") + (cool ? "cool" : ""), function(c){ ["chase","heat","hot","cool"].forEach(function(k){ box.classList.toggle(k, (" " + c + " ").indexOf(" " + k + " ") >= 0); }); });
}
/* ---------- settings ---------- */
function keep(){ try{ localStorage.setItem(KEY, JSON.stringify(OPT)); }catch(e){} }
function row(t, d, id, val, tap){ var ev = $("uiEventsBtn").closest(".ui-setting"), r = document.createElement("div"); r.className = "ui-setting"; r.innerHTML = '<div class="lab"><b>' + t + "</b><span>" + d + '</span></div><button class="ui-btn" id="' + id + '"></button>'; ev.parentNode.insertBefore(r, ev.nextSibling); var b = r.querySelector("button"), s = function(){ b.textContent = val(); }; s(); b.addEventListener("click", function(){ tap(); s(); b.setAttribute("aria-pressed", String(val() !== "Off")); keep(); }); }
row("Pop-up texts", "Lots: every style, short lines and phone messages. Some: fewer messages. Plain: help and results only, one simple style.", "uiPopBtn", function(){ return { lots:"Lots", some:"Some", plain:"Plain" }[OPT.texts]; }, function(){ OPT.texts = { lots:"some", some:"plain", plain:"lots" }[OPT.texts]; });
row("Police stars", "Speeding past patrol cars, crashes and speed cameras can start a chase.", "uiStarsBtn", function(){ return S.starsOn ? "On" : "Off"; }, function(){ OPT.stars = S.starsOn = !S.starsOn; });
var lt = now(); (function tick(){ requestAnimationFrame(tick); var t = now(), dt = Math.min(.1, (t - lt) / 1000); lt = t; law(); if (!S.uiPaused && !document.body.classList.contains("ui-home") && !S.replayActive && ["dyno","mechanic","meet"].indexOf(S.mode) < 0) chat(dt); })();
window.__pop = { say:say, quip:quip, phone:phone, paint:paint, show:show, LOOK:LOOK, Q:Q, P:P, OPT:OPT };
})();
