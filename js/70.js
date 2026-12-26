
/* =====================================================================
   REAL: what a real car does between and during drives.
   This file is the ground the others (97r1 to 97r9) stand on:

   the record     REAL.R is the record of the car you sit in, one per owned
                  car, saved in carsim.care.v1. Condition the game already
                  keeps (S.oilLevel, S.battery, S.pads ...) stays where it
                  is; only what had no place yet is here. A lent car (career,
                  a customer's, a test drive) has no record: R is null and
                  every effect below is exactly neutral.
   the weather    REAL.air() degrees outside, hum() 0 to 1, sun(), dew(t)
   soaking        engine block, oil, gearbox, brakes, tires, cabin and the
                  big battery of an electric car each cool at their own pace
                  while the car stands, also while the game is closed. One
                  real minute counts as four.
   effects        REAL.put(channel, who, value). Channels:
                    torque, grip, brake   factors, 1 = as before
                    drag                  extra rolling drag in newtons
                    load                  extra torque off the crank in Nm
                    shift                 how much longer a shift takes, 1 = as before
                  They count only inside a physics step, so the numbers in
                  the garage and on the dyno sheet stay those of the car.
   systems        REAL.sys(name, { step(dt,R), slow(dt,R), park(R), back(R,minutes), sheet(R) })
                  step runs 120 times a second, slow 10 times.
   words          REAL.tell(key, seconds between, text, long) and the status
                  line REAL.chip(key, priority, text, bar 0..1, color)
   A healthy, warm car on a mild day behaves exactly as it did before.
   ===================================================================== */
window.REAL = (function(){
"use strict";
var $ = function(id){ return document.getElementById(id); }, KEY = "carsim.care.v1", FAST = 4;
var num = function(v, d, a, b){ return typeof v === "number" && isFinite(v) ? clamp(v, a, b) : d; };
var mk = function(t, c, x){ var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };

/* ---------- what a record holds: [new car, a car that was already yours, least, most] ----------
   ages count from 0 (new) to 1 (due) and on; "ok" things are 1 when healthy */
var F = {
  km:[0, 40, 0, 1e7], starts:[0, 30, 0, 1e7], coldStarts:[0, 9, 0, 1e7],
  /* heat stored in each part, degrees C */
  tBlock:[20, 20, -45, 140], tOil:[20, 20, -45, 170], tBox:[20, 20, -45, 190], tBrake:[20, 20, -45, 900], tTire:[20, 20, -45, 150], tCabin:[20, 20, -45, 75], tPack:[20, 20, -45, 80],
  /* oil */
  oilAge:[0, .3, 0, 5], oilGrade:[0, 0, 0, 9], water:[0, .05, 0, 1], sludge:[0, .05, 0, 1], filter:[0, .3, 0, 5],
  /* air, fuel and ignition */
  air:[0, .3, 0, 3], fuelFilter:[0, .2, 0, 3], plugAge:[0, .25, 0, 3], stale:[0, 0, 0, 1], gelProof:[0, 0, 0, 1], octane:[-1, -1, -1, 3], heater:[0, 0, 0, 1],
  /* cooling */
  mix:[.5, .46, 0, 1], coolAge:[0, .25, 0, 3], level:[1, .97, 0, 1], thermo:[0, 0, 0, 2], fan:[0, 0, 0, 1], belt:[0, .25, 0, 3],
  /* wiring */
  batAge:[0, .3, 0, 2], alt:[0, .15, 0, 1.2], starter:[0, .1, 0, 1.2],
  /* gearbox, axles */
  boxOil:[0, .25, 0, 3], diffOil:[0, .2, 0, 3], cv:[0, .05, 0, 1], mounts:[0, .1, 0, 1], hbStretch:[0, .1, 0, 1],
  /* brakes */
  fluidWater:[.4, 1.6, 0, 6], rust:[0, 0, 0, 1], bed:[1, 1, 0, 1], glaze:[0, 0, 0, 1], warp:[0, .04, 0, 1], frozen:[0, 0, 0, 1],
  /* suspension and steering */
  shocks:[0, .15, 0, 1], psFluid:[0, .1, 0, 1], toe:[0, .05, -1, 1],
  /* body */
  wiper:[0, .3, 0, 2], washer:[1, .7, 0, 1], salt:[0, 0, 0, 1], under:[0, .05, 0, 1], frost:[0, 0, 0, 1], cabinFilter:[0, .3, 0, 3], gas:[1, .92, 0, 1],
  /* electric car */
  pack:[0, .06, 0, 1]
};
var LISTS = { psi:[[33, 33, 33, 33], 8, 60], nail:[[0, 0, 0, 0], 0, 1], tread:[[0, 0, 0, 0], 0, 1], flatSpot:[[0, 0, 0, 0], 0, 1] };
function blank(old){
  var r = { at:Date.now(), fuse:[], log:[], codes:[], trip:null, sticker:0, lightsLeft:false };
  Object.keys(F).forEach(function(k){ r[k] = F[k][old ? 1 : 0]; }); Object.keys(LISTS).forEach(function(k){ r[k] = LISTS[k][0].slice(); });
  if (old){ r.psi = [32, 31, 32, 30]; r.log = []; } return r;
}
function clean(q, old){
  var r = blank(old); if (!q || typeof q !== "object") return r;
  Object.keys(F).forEach(function(k){ r[k] = num(q[k], r[k], F[k][2], F[k][3]); });
  Object.keys(LISTS).forEach(function(k){ var L = LISTS[k]; if (Array.isArray(q[k])) r[k] = r[k].map(function(d, i){ return num(q[k][i], d, L[1], L[2]); }); });
  r.at = Math.min(Date.now(), num(q.at, Date.now(), 0, 9e15));
  r.fuse = Array.isArray(q.fuse) ? q.fuse.filter(function(x){ return typeof x === "string" && x.length < 12; }).slice(0, 12) : [];
  r.codes = Array.isArray(q.codes) ? q.codes.filter(function(c){ return c && /^[PBCU]\d{4}$/.test(c.id); }).slice(0, 14).map(function(c){ return { id:c.id, km:num(c.km, 0, 0, 1e7), live:!!c.live, f:c.f && typeof c.f === "object" ? c.f : {} }; }) : [];
  r.log = Array.isArray(q.log) ? q.log.filter(function(e){ return e && typeof e.t === "string"; }).slice(-24).map(function(e){ return { t:e.t.slice(0, 60), km:num(e.km, 0, 0, 1e7), at:num(e.at, 0, 0, 9e15), cost:num(e.cost, 0, 0, 1e6) }; }) : [];
  r.trip = q.trip && typeof q.trip === "object" ? q.trip : null; r.sticker = num(q.sticker, 0, 0, 1e7); r.lightsLeft = !!q.lightsLeft; return r;
}

/* ---------- saved ---------- */
var D = { v:1, cars:{}, cabin:{ want:21, ac:true, mode:"auto", seat:0 }, seen:{} }, last = "";
(function load(){
  var d = null, played = false; try{ played = !!localStorage.getItem("carsim.save.v1") && !window.__freshStart; d = JSON.parse(localStorage.getItem(KEY) || "null"); }catch(e){}
  if (!played) d = null;                                                       /* a new game, or the progress was erased */
  if (d && d.v === 1){
    Object.keys(d.cars || {}).forEach(function(i){ if (BODIES[i]) D.cars[i] = clean(d.cars[i]); });
    var q = d.cabin || {}; D.cabin = { want:num(q.want, 21, 16, 28), ac:q.ac !== false, mode:/^(auto|glass|feet|off)$/.test(q.mode) ? q.mode : "auto", seat:num(q.seat, 0, 0, 3) }; if (d.seen && typeof d.seen === "object") D.seen = d.seen;
  } else if (played) Object.keys(S.ownedBodies || {}).forEach(function(i){ if (BODIES[i]) D.cars[i] = blank(true); });       /* cars from before this existed: looked after, with some use on them */
})();
function save(){ try{ var j = JSON.stringify(D, function(k, v){ return typeof v === "number" ? Math.round(v * 1e4) / 1e4 : v; }); if (j !== last){ localStorage.setItem(KEY, j); last = j; } }catch(e){} }

/* ---------- which record counts ---------- */
var borrowed = function(){ return !!(S.career_run || window.MY_SHOP && MY_SHOP.on || S.testDriveBody >= 0 || S.replayActive || !bodyOwned(S.bodyIdx) || DBG.god); };
function rec(i){ if (i === undefined) i = S.bodyIdx; if (!bodyOwned(i)) return null; return D.cars[i] || (D.cars[i] = blank(false)); }
var STREET = /^(drive|freeroam|highway|weave|city|rushhour|coast|desert|mountain|taxi|delivery|police|ambulance|fire|offroad|hill)$/;
var street = function(){ return STREET.test(S.mode); };

/* ---------- the weather: one place, one season, one hour ---------- */
var baseAir = window.engineAmbient || function(){ return 20; }, day = function(){ return Math.floor(Date.now() / 864e5); };
function air(){
  var t = baseAir(), night = S.cond === "night", wob = (pxHash(day() * .731) - .5) * 5;
  if (S.cond === "snow") return t - 1 - 3 * pxHash(day() * .37) - (S.mode === "mountain" ? 5 : 0);
  return t + wob - (night ? S.mode === "desert" ? 17 : 6 : 0) - (S.cond === "storm" ? 4 : S.cond === "rain" ? 2.5 : S.cond === "fog" ? 3 : 0) - (S.mode === "mountain" || S.mode === "touge" ? 5 : 0);
}
function hum(){ return { rain:.94, storm:.97, fog:.99, snow:.86, night:.78, sunset:.6 }[S.cond] || (S.mode === "desert" ? .16 : S.mode === "coast" ? .72 : .52); }
function sun(){ return S.inTunnel ? 0 : { day:1, sunset:.45, cycle:.6, cloudy:.35 }[S.cond] || 0; }
function dewOf(t, h){ var g = Math.log(Math.max(.02, h)) + 17.62 * t / (243.12 + t); return 243.12 * g / (17.62 - g); }      /* Magnus formula */
var dew = function(){ return dewOf(air(), hum()); }, frosty = function(){ return air() <= 0; };
window.engineAmbient = function(){ return R ? air() : baseAir(); };

/* ---------- cooling down while it stands: how many minutes until two thirds of the heat is gone ---------- */
var SOAK = { tBlock:75, tOil:95, tBox:110, tBrake:22, tTire:28, tCabin:30, tPack:420 };
function soak(r, minutes){
  var o = air(); Object.keys(SOAK).forEach(function(k){ var to = k === "tCabin" ? o + 9 * sun() : k === "tBlock" && r.heater && home() ? Math.max(o, 46) : o; r[k] = to + (r[k] - to) * Math.exp(-minutes / SOAK[k]); });
}
var home = function(){ return document.body.classList.contains("ui-home"); };

/* ---------- effects ---------- */
var CH = { torque:{}, grip:{}, brake:{}, drag:{}, load:{}, shift:{} }, K = { torque:1, grip:1, brake:1, drag:0, load:0, shift:1 }, ADD = { drag:1, load:1 };
function put(ch, who, v){ var c = CH[ch], n = ADD[ch] ? 0 : 1; if (!isFinite(v)) v = n; if (c[who] === v || v === n && !(who in c)) return; if (v === n) delete c[who]; else c[who] = v; var t = n; for (var k in c) t = ADD[ch] ? t + c[k] : t * c[k]; K[ch] = t; }
function neutral(){ Object.keys(CH).forEach(function(c){ CH[c] = {}; K[c] = ADD[c] ? 0 : 1; }); }
var inStep = false;
var tq = torqueAt; torqueAt = function(){ var t = tq.apply(this, arguments); return inStep ? t * K.torque : t; };
var gf = gripFactor; gripFactor = function(){ var g = gf.apply(this, arguments); return inStep ? g * K.grip : g; };
var bs = CHASSIS.brakeStep; CHASSIS.brakeStep = function(dt){
  if (!R) return bs(dt); var b = S.brake; S.brake = clamp(b * K.brake, 0, 1); var f = bs(dt); S.brake = b; return f; };

/* ---------- words ---------- */
var saidAt = {}, lastTalk = -99, queue = [];
function tell(key, every, text, long, calm){
  var t = S.time; if (saidAt[key] !== undefined && t >= saidAt[key] && t - saidAt[key] < every) return false;
  if (!calm && !long && t - lastTalk < 7 && t >= lastTalk){ if (!queue.some(function(q){ return q.key === key; }) && queue.length < 3) queue.push({ key:key, text:text, at:t }); return false; }
  queue = queue.filter(function(q){ return q.key !== key; }); saidAt[key] = lastTalk = t; say(text, long); return true;
}
function talkOn(){ var t = S.time; while (queue.length && (t - queue[0].at > 14 || t < queue[0].at)) queue.shift(); if (queue.length && t - lastTalk > 7){ var q = queue.shift(); saidAt[q.key] = lastTalk = t; say(q.text); } }
/* one line at a time: the one that matters most right now */
var chips = {}, box = mk("div"); box.id = "realChip"; box.setAttribute("role", "status"); box.innerHTML = "<span></span><i><u></u></i>"; ($("leftHud") || document.body).appendChild(box); var shown = "";
function chip(key, prio, text, bar, col){ if (!text) delete chips[key]; else chips[key] = { p:prio, t:text, b:bar, c:col || "#6db7ff" }; }
function paintChip(){
  var b = null; for (var k in chips) if (!b || chips[k].p > b.p) b = chips[k];
  var j = b && !S.uiPaused ? b.t + "|" + (b.b === undefined ? "" : Math.round(b.b * 50)) + b.c : ""; if (j === shown) return; shown = j;
  box.className = j ? b.b === undefined ? "on nobar" : "on" : ""; if (!j) return; box.firstChild.textContent = b.t; box.style.setProperty("--rc", b.c); if (b.b !== undefined) box.lastChild.firstChild.style.width = Math.round(clamp(b.b, 0, 1) * 100) + "%";
}

/* ---------- lamps the dashboard didn't have, drawn in 16 by 16 dots ---------- */
var ART = {
  glow:["................","................","..###......###..",".#...#....#...#.","#.....#..#.....#","#..#..#..#..#..#","#..#..#..#..#..#","#..#...##...#..#","#..#........#..#","#..#........#..#",".#.#........#.#.","...#........#...","...#........#...","...#........#...","................","................"],
  wrench:["................","..........###...",".........##.....","........##...#..","........##..##..","........######..",".......######...","......###.......",".....###........","....###.........","...###..........","..###...........",".###............",".##.............","................","................"],
  ice:["................",".......##.......","....#..##..#....",".....#.##.#.....","..#...####...#..","...#...##...#...",".####.####.####.","...##########...","...##########...",".####.####.####.","...#...##...#...","..#...####...#..",".....#.##.#.....","....#..##..#....",".......##.......","................"],
  washer:["................","...#...#...#....","..#...#...#.....","..#...#...#.....","................","..############..",".#............#.","#......##......#","#.....#..#.....#",".#....#..#....#.","..#...####...#..","..############..","................","................","................","................"],
  glass:["................","..############..",".#............#.","#...#...#...#..#","#..#...#...#...#","#..#...#...#...#","#...#...#...#..#","#....#...#...#.#",".#..#...#...#.#.","..############..","....#...#...#...","...#...#...#....","...#...#...#....","................","................","................"],
  gear:["................",".....#.##.#.....","....########....","..###......###..","...#........#...","..#....##....#..",".##....##....##.","..#....##....#..",".##....##....##.","..#..........#..","..#....##....#..","...#...##...#...","..###......###..","....########....",".....#.##.#.....","................"],
  coolant:["................",".......#........",".......####.....",".......#........",".......####.....",".......#........",".......####.....",".......#........","......###.......","......###.......","......###.......","................",".##..##..##..##.","#..##..##..##..#","................","................"],
  turtle:["................","................","................",".....#####......","...##.#.#.##....","..#..#...#..#...",".#.##.....##.##.",".##.#.....#.##.#","#############..#",".##############.","..##......##....","..##......##....","................","................","................","................"]
};
var lampEl = {}, row = $("telltaleRow");
function lamp(k, on, col){
  var e = lampEl[k]; if (!e){ if (!on || !row) return; e = lampEl[k] = { el:mk("span", "tell real"), on:false, col:"" }; e.cv = document.createElement("canvas"); e.cv.width = e.cv.height = 16; e.el.appendChild(e.cv); e.el.title = { glow:"Glow plugs", wrench:"Service due", ice:"Ice on the road", washer:"Washer fluid low", glass:"Windshield heating", gear:"Gearbox", coolant:"Coolant level", turtle:"Reduced power" }[k]; row.appendChild(e.el); }
  col = col || "#ffb52e"; if (on && e.col !== col){ e.col = col; var c = e.cv.getContext("2d"); c.clearRect(0, 0, 16, 16); c.fillStyle = col; ART[k].forEach(function(l, y){ for (var x = 0; x < 16; x++) if (l[x] === "#") c.fillRect(x, y, 1, 1); }); }
  if (e.on !== !!on){ e.on = !!on; e.el.classList.toggle("on", e.on); }
}

/* ---------- systems ---------- */
var SYS = [], byName = {}, R = null, cur = -1, acc = 0, lent = true;
function sys(name, o){ o.name = name; SYS.push(o); byName[name] = o; return o; }
function each(f, a, b){ for (var i = 0; i < SYS.length; i++) if (SYS[i][f]) SYS[i][f](a, b); }
/* sitting down in a car: it has been standing since r.at */
var ready = false;
function sitIn(){
  if (!ready) return;   var b = borrowed(), i = S.bodyIdx; if (i === cur && b === lent) return; if (R){ stow(); each("park", R); }
  cur = i; lent = b; neutral(); chips = {}; queue = []; for (var k in lampEl) lamp(k, false); R = b ? null : rec(i); API.R = R; if (!R) return;
  var m = Math.max(0, (Date.now() - R.at) / 6e4) * FAST; soak(R, m); if (m > 1) each("back", R, m); R.at = Date.now(); wear0(); warmFrom();
}
/* the engine's own numbers follow the record when you get in. Races start warm: it was driven to the line */
function warmFrom(){
  if (!R || S.engineOn) return; var w = !street() || S.mode === "dyno", E = eng(); if (w && !E.electric){ R.tBlock = Math.max(R.tBlock, 82); R.tOil = Math.max(R.tOil, 80); R.tBox = Math.max(R.tBox, 70); R.frost = 0; }
  S.temp = R.tBlock; S.oilTemp = R.tOil; if (w) return; S.brakeTemp = Math.max(R.tBrake, 5); S.brakeTempR = Math.max(R.tBrake, 5);
}
function stow(){ if (!R) return; R.at = Date.now(); R.tBlock = S.temp; R.tOil = S.oilTemp === undefined ? S.temp : S.oilTemp; R.tBrake = Math.max(S.brakeTemp || 20, S.brakeTempR || 20); R.tTire = S.tireTemp; }
/* work done elsewhere (the workshop, a hand game, a roadside van) shows here as well */
var W = {};
function wear0(){ W = { oil:S.oilLevel, plug:S.plugFoul, belt:S.beltBroken, pads:S.pads, discs:S.discs, tire:S.tireWear, box:S.gearboxDmg, cool:S.coolantLow, wash:S.dirtLevel || 0, align:S.align }; }
function noticed(){
  if (S.oilLevel >= .999 && W.oil < .95) API.did("oil"); if (S.plugFoul < .02 && W.plug > .1) R.plugAge = 0; if (W.belt && !S.beltBroken) R.belt = 0;
  if (S.pads < W.pads - .1){ R.bed = .25; R.glaze = 0; } if (S.discs < W.discs - .1){ R.warp = 0; R.rust = 0; } if (S.tireWear < W.tire - .2){ R.tread = [0, 0, 0, 0]; R.flatSpot = [0, 0, 0, 0]; R.nail = [0, 0, 0, 0]; R.psi = [33, 33, 33, 33]; }
  if (S.gearboxDmg < W.box - .1) R.boxOil = 0; if (W.cool && !S.coolantLow){ R.level = 1; R.coolAge = Math.min(R.coolAge, .5); } if (W.wash > .2 && (S.dirtLevel || 0) < .05) R.salt = 0; if (Math.abs(W.align) > .05 && !S.align) R.toe = 0; wear0();
}
var core = physicsCore, was = 0, place = "";
/* driven to the line: the same as in warmFrom, for a car that is already running */
function toLine(){ if (place === S.mode) return; place = S.mode; if (!R || street() && S.mode !== "dyno" || eng().electric) return; R.tBox = Math.max(R.tBox, 70); R.frost = 0; S.temp = Math.max(S.temp, 82); S.oilTemp = Math.max(S.oilTemp || 0, 80); }
physicsCore = function(dt){
  sitIn(); if (!R){ core(dt); return; }
  if (S.shiftTimer > 0 && K.shift > 1 && S.engineOn) S.shiftTimer += dt * (1 - 1 / K.shift);
  inStep = true; try{ core(dt); } finally{ inStep = false; }
  if (S.engineOn && K.load && S.mode !== "dyno") S.rpm = Math.max(0, S.rpm - K.load / eng().inertia * dt * 9.549);
  if (K.drag && Math.abs(S.speed) > .3) S.speed -= Math.sign(S.speed) * Math.min(Math.abs(S.speed), K.drag / effMass() * dt);
  each("step", dt, R); if ((acc += dt) >= .1){ var d = acc; acc = 0; slow(d); }
};
function slow(d){
  toLine(); noticed(); var v = Math.abs(S.speed), o = air(), run = S.engineOn && !(S.cranking > 0); R.at = Date.now(); R.km += v > .5 && S.mode !== "dyno" ? v * d / 1000 : 0; R.tBlock = S.temp; R.tOil = S.oilTemp;
  R.tBrake = Math.max(S.brakeTemp || 20, S.brakeTempR || 20); R.tTire = S.tireTemp; each("slow", d, R); talkOn(); paintChip(); was += d; if (was > 20){ was = 0; save(); }
}
/* the car you sit in also changes in the menus: get in there too, so its first start is as cold as it should be */
function frame(){ requestAnimationFrame(frame); var i = S.bodyIdx, b = borrowed(); if (i !== cur || b !== lent) sitIn(); else if (S.uiPaused) paintChip(); }
var settle = CARS.settle; CARS.settle = function(){ settle(); if (cur !== S.bodyIdx) sitIn(); };
addEventListener("load", function(){ setTimeout(function(){ ready = true; cur = -1; sitIn(); frame(); }, 0); });
addEventListener("pagehide", function(){ stow(); save(); }); document.addEventListener("visibilitychange", function(){ if (document.hidden){ stow(); save(); } });
/* leaving the road is parking the car; Drive is getting back in */
var U = window.__ui, h0 = U.home, s0 = U.start; U.home = function(){ if (R && !home()){ each("park", R); stow(); save(); } return h0.apply(this, arguments); };
U.start = function(){ if (home() && R){ var m = (Date.now() - R.at) / 6e4 * FAST; if (m > 4 && S.engineOn && !R.idling){ S.engineOn = false; S.cranking = 0; S.rpm = 0; } if (m > 1 && !S.engineOn && !R.idling){ soak(R, m); each("back", R, m); R.at = Date.now(); warmFrom(); } } wear0(); return s0.apply(this, arguments); };

/* ---------- small helpers for the others ---------- */
var tempText = function(t){ return S.tempUnit === "F" ? Math.round(t * 1.8 + 32) + "°F" : Math.round(t) + "°C"; };
var farText = function(km){ var m = S.units === "mph"; km *= m ? .6214 : 1; return (km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString("en-US")) + (m ? " mi" : " km"); };
var old = function(){ return !carHasAids(); };
var API = { R:null, D:D, K:K, F:F, CH:CH, put:put, sys:sys, byName:byName, tell:tell, chip:chip, chips:function(){ return chips; }, lamp:lamp, lampOn:function(k){ return !!(lampEl[k] && lampEl[k].on); }, ART:ART, rec:rec, save:save, air:air, hum:hum, sun:sun, dew:dew, dewOf:dewOf, frosty:frosty, street:street, home:home, old:old, mk:mk, num:num,
  tempText:tempText, farText:farText, FAST:FAST, soak:soak, sit:function(){ cur = -1; sitIn(); }, warmFrom:warmFrom, slowNow:slow, wear0:wear0, blank:blank, did:function(){}, topUp:function(was){ if (!R) return; R.oilAge *= clamp(was, 0, 1); R.water *= clamp(was, 0, 1); wear0(); },
  log:function(t, cost){ if (!R) return; R.log.push({ t:t, km:R.km, at:Date.now(), cost:cost || 0 }); while (R.log.length > 24) R.log.shift(); } };
return API;
})();
