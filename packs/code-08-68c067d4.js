(function(){
"use strict";
var $ = function(i){ return document.getElementById(i); };
["beltBroken","pistonBroken","engBlown","boxBroken"].forEach(function(k){
  if (k in CARS.NEW) return;
  Object.defineProperty(S, k, { enumerable:true, configurable:true, get:function(){ return CARS.now()[k] === true; }, set:function(v){ CARS.now()[k] = !!v; } });
});
var STREET = ["drive","freeroam","highway","weave","city","rushhour","coast","desert","mountain"];
var street = function(){ return STREET.indexOf(S.mode) >= 0; };
var hit = function(perSec, dt){ return Math.random() < perSec * dt; };
var saidAt = {};
function warn(k, every, msg, loud){ var w = saidAt[k], t = S.time; if (w && t >= w.at && (t - w.at < every || !loud && msg === w.msg && t - w.seen < 20)){ w.seen = t; return; } saidAt[k] = { at:t, seen:t, msg:msg }; say(msg, loud); }

function snapBelt(){
  if (onBike()) return BIKE_TROUBLE.drive("snap");      /* no belt on its engine: chain or rear belt, 58a */
  if (S.beltBroken || eng().electric) return; S.beltBroken = true; S.engDmg = Math.max(S.engDmg, 4);
  S.shake = Math.max(S.shake, .5); audioClunk(.6); if (window.sfx) sfx("belt_snap"); say("The belt snapped! No charging and no cooling. Pull over before it overheats.", true);
}
function breakPiston(line){
  if (S.pistonBroken || S.engBlown || eng().electric) return; S.pistonBroken = true; S.engDmg = Math.max(S.engDmg, 30); S.pistonAt = S.time;
  S.shake = 1; audioClunk(1.2); say(line || "A piston broke! It runs rough now. Keep pushing and the engine will blow.", true); if (!line && window.ENGINE_BUILD) ENGINE_BUILD.note(S.temp > 108 ? "butt" : "melt");
}
function blow(line){
  if (S.engBlown || DBG.god) return; var E = eng(); S.engBlown = true; S.engDmg = 100; S.blowAt = S.time;
  S.engineOn = false; S.cranking = 0; S.stalled = true; S.fuelCut = false; S.rpm *= .3; S.shake = 1; S.boost = 0;
  audioClunk(1.9); if (window.sfx) sfx("engine_blow"); audioStall();
  if (!E.electric){ S.oilLevel = Math.min(S.oilLevel, .2); if (typeof spawnFlames === "function") spawnFlames(10, true); if (!window.BURN && Math.random() < .3) S.engineFire = true; }
  if (!line && !E.electric && window.ENGINE_BUILD) ENGINE_BUILD.note(S.oilLevel <= .2 && !S.pistonBroken ? "spun" : "rod"); say(line ? line : E.electric ? "The motor burned out! It needs a repair or a new one." : "The engine blew! It needs a rebuild or a new engine.", true); refreshStartUI(); if (window.BURN) BURN.blown();
}
function stopDead(line){ S.engBlown = true; CARS.now().engDmg = 100; S.blowAt = -99; S.engineOn = false; S.cranking = 0; S.stalled = true; S.boost = 0; S.shake = 1; audioClunk(1.2); audioStall(); say(line, true); refreshStartUI(); }
window.engineBreak = { blow:blow, piston:breakPiston, stop:stopDead };
function breakBox(why){
  if (S.boxBroken || DBG.god || eng().electric) return; S.boxBroken = true; S.gearboxDmg = 1; S.shake = 1;
  audioClunk(1.4); if (window.sfx) sfx("box_break");
  say((why || "The gearbox broke!") + " No gear goes in. It needs a repair or a new gearbox.", true); neutral();
}
function neutral(){ if (S.gear !== 0 || S.pendingGear !== null || S.auto && S.autoSel !== 0){ S.gear = 0; S.pendingGear = null; S.shiftTimer = 0; S.autoSel = 0; refreshGearUI(); } }
window.moneyShift = function(x, skipped){
  if (DBG.god) return; var over = x - 1, down = S.lastShiftDir < 0 && S.time - S.lastShiftAt < 3;
  S.temp += 6; S.valveFloat = 6; S.oilLevel = clamp(S.oilLevel - .06, .1, 1); S.speed *= .93; S.slip = Math.max(S.slip, .8); S.shake = 1;
  S.engDmg = Math.min(100, S.engDmg + clamp(6 + over * 55, 8, 60)); audioClunk(1.3);
  if (S.engDmg >= 100) blow();
  if (down && (skipped || x > 1.3)) return breakBox("Money shift! The gears could not take it.");
  S.gearboxDmg = Math.min(1, S.gearboxDmg + .3); if (S.gearboxDmg >= 1) return breakBox("Money shift! That finished the gearbox.");
  if (!S.engBlown) say("Money shift! The revs went far past red. Engine damage " + Math.round(S.engDmg) + "%.");
};

window.partBad = function(k){ return window.ENGINE_PARTS && ENGINE_PARTS.state()[k] || 0; };
function misfire(k){
  var E = eng(), pop = !E.diesel && S.throttle > .25 && Math.random() < .25 + .5 * k;
  S.missUntil = S.time + .09 + .09 * k; S.rpm = Math.max(E.idle * .6, S.rpm - 60 - 190 * k * Math.random()); S.shake = Math.max(S.shake, .06 + .14 * k);
  if (window.engineCough) engineCough(k);
  else if (AC){ burst({ type:"bandpass", freq:pop ? 760 : 260, freqEnd:pop ? 300 : 120, q:1, gain:.1 + .16 * k, dur:pop ? .07 : .12 }); thump(58, .12 * k, .16); }
  if (pop && typeof spawnFlames === "function") spawnFlames(2 + Math.round(5 * k), k > .7);
}

var key = "", warm = {}, lastBody = -1, wasMode = "", told = {}, lastHome = 0, goD = false;
function ambient(){ return S.cond === "snow" ? -4 : S.mode === "desert" ? 32 : { winter:3, spring:14, autumn:12 }[S.season] || 20; }
window.engineAmbient = ambient;
function step(dt){
  if (window.ENGINE_BUILD) ENGINE_BUILD.step(dt); var E = eng(), n = S.rpm / E.redline, on = S.engineOn && S.cranking <= 0, air = S.mode === "dyno" ? .7 : clamp(Math.abs(S.speed) / 26, 0, 1);
  if (S.engDmg <= 0 && (S.beltBroken || S.pistonBroken || S.engBlown)) S.beltBroken = S.pistonBroken = S.engBlown = false;
  if (S.engBlown && S.engDmg < 100) S.engDmg = 100;
  if (S.boxBroken && S.gearboxDmg <= 0) S.boxBroken = false;
  if (S.mode !== wasMode){ wasMode = S.mode; if (!street() && !S.engBlown){ S.temp = Math.max(S.temp, 82); S.oilTemp = Math.max(S.oilTemp, 80); } }

  var lim = 1 - .4 * (S.hurt || 0), hold = on && !E.electric ? clamp((n / lim - .84) / .12, 0, 1.2) * (1 - .95 * air) : 0;      /* a damaged engine reaches its limit at lower revs */
  S.revHeat = clamp((S.revHeat || 0) + (hold - (S.revHeat || 0)) * (1 - Math.exp(-dt / (hold > (S.revHeat || 0) ? 13 : 7))), 0, 1.2);
  if (on && !E.electric){
    if (S.hurt > .15 && S.throttle > .3) warn(S.hurt > .55 ? "dying" : "hurt", 60, S.hurt > .55 ? "The engine is badly damaged. Get it repaired before it dies." : "The engine is damaged and runs rough. It stays like this until it's repaired.");
    if (S.hot > .22 && S.temp <= 115 && S.throttle > .3) warn("hot", 25, "The engine is hot and losing power. Ease off and let it cool.");
    if (S.missUntil > S.time + 1) S.missUntil = 0;
    /* the dead cylinder's own loss is in 10: here it only coughs */ var bad = Math.max(S.hurt * .6, S.pistonBroken ? .12 : 0), ill = bad > .1 ? bad * (.7 + 3.6 * S.throttle) : 0; if (S.hot > .4) ill += (S.hot - .4) * 3.5 * S.throttle;
    ill += 2.2 * clamp((CARS.now().wValve || 0) / 60 - .2, 0, 1) * clamp((n - .5) / .4, 0, 1) * S.throttle;      /* a bent valve misses at high revs */
    if (ill && S.time > (S.missUntil || 0) && hit(ill, dt)) misfire(clamp(Math.max(bad, S.hot) * (.6 + .5 * Math.random()), .1, 1));
    if (S.pistonBroken ? S.time - (S.pistonAt || 0) > 8 : S.oilLevel < .35) warn("blue", 90, S.pistonBroken ? "Blue smoke: oil is getting past the broken piston." : "Blue smoke: the engine is burning its last oil.");
    else if (partBad("gasket") > .4 && !ENGINE_BUILD.air(E)) warn("white", 90, E.rotors ? "White smoke: coolant is leaking past a rotor seal." : "White smoke: coolant is leaking past the head gasket.");
    else if (S.coolantLow) warn("white", 90, "Thick white smoke: the engine is losing coolant.");
    else if (S.plugFoul > .6) warn("black", 90, "Black smoke: the spark plugs are fouled.");
    if (S.revHeat > .3 && S.temp > 100 && n > .84 * lim) warn("rev", 9, S.temp > 112 ? "It's about to blow! Lift off!" : "You're cooking it. Ease off the revs.", S.temp > 112);
    if (S.knock > .35){ var sensor = carHasAids(); S.engDmg = Math.min(100, S.engDmg + dt * (S.knock - .35) * (sensor ? .10 : .55));
      if (S.knock > .5) warn("knock", 40, S.rpm < E.redline * .32 ? "It's knocking. The revs are too low for this much gas: shift down." : S.temp > 104 ? "It's knocking from the heat. Ease off and let it cool." : "It's knocking. Too much boost or ignition timing for this fuel."); }
    if (S.lug > .35){ S.shake = Math.max(S.shake, .05 + .09 * S.lug); warn("lug", 30, "The engine is labouring. Shift down."); }
    var worn = CARS.now(), wear = function(k){ return clamp((worn[k] || 0) / 60, 0, 1); };
    if (wear("wPiston") > .15) S.oilLevel = clamp(S.oilLevel - dt * .0009 * wear("wPiston") * (.3 + n), .1, 1);
    if (wear("wGasket") > .4 && S.temp > 102 && !S.coolantLow && !ENGINE_BUILD.air(E) && hit(.02 * wear("wGasket"), dt)){ S.coolantLow = true; say((E.rotors ? "A rotor seal" : "The head gasket") + " is leaking coolant. Watch the temperature."); }
    if (S.oilPressure < .8 && n > .45){ S.engDmg = Math.min(100, S.engDmg + dt * .9); warn("dry", 25, "Almost no oil pressure! Take the revs down now."); }
    if (S.oilTemp < 45 && n > .68){ S.engDmg = Math.min(100, S.engDmg + dt * .35); warn("cold", 9, "The oil is still cold. High revs wear the engine now."); }
    var soon = ENGINE_BUILD.fair; if (S.temp > 117 && !S.beltBroken && !onBike() && n > .5 && soon("beltW", "The drive belt is slipping from the heat. Lift off, or it snaps.") && hit(.022 * (1 + S.engDmg / 40), dt)) snapBelt();
    if (S.engDmg > 48 && !S.pistonBroken && n > .7 && S.temp > 110 && soon("pistW", "A worn piston is getting too hot. Lift off now, or it breaks.") && hit(.08, dt)) breakPiston();
    if (S.pistonBroken){
      S.oilLevel = clamp(S.oilLevel - dt * .0025, .1, 1); if (n > .6 || S.throttle > .7){ S.engDmg = Math.min(100, S.engDmg + dt * .4 * Math.max(n, .7)); if (S.engDmg > 85) warn("rodW", 30, "The broken piston is hammering the block. Stop, or the engine blows."); }
      if (hit(9 - 4 * n, dt)){ S.rpm = Math.max(E.idle * .6, S.rpm - 30 - 50 * Math.random()); S.shake = Math.max(S.shake, .12); }
    }
    if (S.beltBroken && !onBike()){ S.battery = Math.max(10.2, S.battery - dt * .034); if (S.battery < 10.7){ S.engineOn = false; S.stalled = true; audioStall(); say("The battery ran out, so the engine died. It needs a new belt.", true); refreshStartUI(); } }
  }
  if (S.engDmg >= 100 && !S.engBlown) blow();
  if (S.gearboxDmg >= 1 && !S.boxBroken) breakBox();
  if (S.engBlown && (S.engineOn || S.cranking > 0 && !(window.CRANK && !CRANK.fires))){ S.engineOn = false; S.cranking = 0; S.stalled = true; refreshStartUI(); }
  if (S.boxBroken || BIKE_TROUBLE.belt()) neutral();
  if (goD && S.engineOn){ goD = false; if (S.auto && S.autoSel === 0 && !S.boxBroken) requestGear(1); }
  if (S.wantD){ if (performance.now() > S.wantD || S.mode === "meet" || S.mode === "dyno" || Math.abs(S.speed) > 2) S.wantD = 0; else if (S.engineOn && S.auto && S.autoSel === 0 && !S.boxBroken){ requestGear(1); S.wantD = Math.min(S.wantD, performance.now() + 700); } }
}
var core = physicsCore; physicsCore = function(dt){
  if (S.shiftTimer > 0 && S.engineOn && S.hot > .1) S.shiftTimer += dt * .45 * S.hot;
  core(dt); if (!DBG.god) step(dt); else if (S.engBlown || S.boxBroken || S.pistonBroken || S.beltBroken){ S.engDmg = 0; S.gearboxDmg = 0; step(dt); } };

var no = function(){ audioGrind(); if (!S.boxBroken) return warn("box", 2, BIKE_TROUBLE.sport() ? "The engine runs, but the chain is off the wheel." : "The engine runs, but the rear belt is torn."); warn("box", 2, "The gearbox is broken. No gear goes in."); };
var req = requestGear; requestGear = function(g){ if (S.boxBroken || BIKE_TROUBLE.belt()){ if (g) no(); return; } req(g); };
var by = shiftBy; shiftBy = function(d){ if (S.boxBroken || BIKE_TROUBLE.belt()) return no(); by(d); };

var tog = toggleEngine; toggleEngine = function(){
  var off = !S.engineOn && !(S.cranking > 0), cold = S.temp < 45, sel = S.autoSel;
  if (off && S.engBlown){ initAudio(); audioClunk(.5); say(eng().electric ? "Nothing happens. The motor is burned out." : "It won't turn. The engine is blown.", true); return; }
  tog(); rest = off ? 2 : push() ? 1 : 0;
  if (off && S.cranking > 0 && !eng().electric){
    S.cranking *= 1 + 1.1 * clamp((45 - S.temp) / 45, 0, 1) + (S.pistonBroken ? .6 : 0) + .8 * clamp((S.engDmg - 12) / 70, 0, 1);
    if (cold && !told[S.bodyIdx]){ told[S.bodyIdx] = 1; say("Cold start. It runs rough and weak until it's warm."); }
  }
  if (off && (performance.now() - lastHome < 600 || byHand()) && S.auto && sel === 1) goD = true;
};
var PUSH = /^(luxury|perfwagon|limo|gt|supercar|vanta|hyperion|track|trackhyper|evhyper|evhatch|crossover|suv)$/, PUSH2 = /^(muscle_mk2|pickup_volt|pickup_crew|jdm_tour|jdm_neo|jdm_attack)$/;
function push(){ var b = BODIES[S.bodyIdx] || {}; return eng().electric || PUSH2.test(b.style) || PUSH.test(b.like || b.style); }
var btn = $("startBtn"), cv = document.createElement("canvas"), x = cv.getContext("2d"), turn = 0, drawn = "", held = false; cv.width = cv.height = 54; cv.setAttribute("aria-hidden", "true"); btn.insertBefore(cv, btn.firstChild);
var grip = null, rest = 0, SPAN = 84, running = function(){ return S.engineOn && !(S.cranking > 0); };
function byHand(){ return S.keyTurn === "manual" && !push(); }
var place = function(at){ return at < .17 ? 0 : at < .5 ? 1 : 2; };
S.keyPos = 0;
btn.addEventListener("pointerdown", function(e){
  held = true; if (push() || running() && !(window.DASH && DASH.on())) return;      /* a small on and off button outside the dashboard */
  e.preventDefault(); e.stopImmediatePropagation(); try{ btn.setPointerCapture(e.pointerId); }catch(err){} initAudio();
  var from = running() ? 2 : rest; grip = { x:e.clientX, y:e.clientY, id:e.pointerId, from:from / 3, at:from / 3, spot:from, moved:false, done:false };
}, true);
btn.addEventListener("pointermove", function(e){
  if (!grip || e.pointerId !== grip.id) return; var dx = e.clientX - grip.x, dy = e.clientY - grip.y;
  if (document.body.classList.contains("rot")){ var t = dx; dx = dy; dy = -t; }      /* the game is turned on an upright phone */
  if (!grip.moved && Math.abs(dx) < 8) return; grip.moved = true;
  grip.at = clamp(grip.from + dx / SPAN, 0, running() && !grip.done ? .72 : 1);
  var spot = place(grip.at); if (spot !== grip.spot){ grip.spot = spot; if (window.sfx) sfx("key_turn", { gain:.6 }); }
  if (grip.at >= .92 && !grip.done){ grip.done = true; if (!S.engineOn && !(S.cranking > 0)) toggleEngine(); }
  if (grip.at < .85 && grip.done){ grip.done = false; if (byHand()) giveUp(); }
  if (spot < 2 && (S.engineOn || S.cranking > 0)) toggleEngine();
});
btn.addEventListener("click", function(e){ if (e.detail !== 0) e.stopImmediatePropagation(); }, true);      /* the finger already did it; it must not count twice */
function letGo(e){
  if (!held || grip && e.pointerId !== grip.id) return;      /* another finger, on a pedal */
  held = false; if (!grip) return; var g = grip; grip = null;
  if (g.moved){ rest = place(g.at); if (g.done && byHand()) giveUp(); }
  else if (!byHand()) toggleEngine();
  else say(running() ? "Drag the key back to Off to stop the engine." : "Drag the key to Start and hold it there.");
}
function giveUp(){ if (S.cranking > 0 && !eng().electric){ S.cranking = 0; S.rpm = 0; S.stalled = !S.engBlown; say("Hold the key at Start until it fires."); refreshStartUI(); } }
addEventListener("pointerup", letGo); addEventListener("pointercancel", letGo);
function disc(cx, cy, r, col){ x.fillStyle = col; for (var j = -r; j <= r; j++){ var w = Math.floor(Math.sqrt(r * r + r - j * j)); x.fillRect(cx - w, cy + j, w * 2 + 1, 1); } }
function drawStart(now, dt){
  var off = !(S.engineOn && S.cranking <= 0), bc = document.body.classList; if (bc.contains("eng-off") !== off) bc.toggle("eng-off", off); if (bc.contains("eng-dead") !== S.engBlown) bc.toggle("eng-dead", S.engBlown);
  S.keyPos = S.cranking > 0 ? 3 : grip ? place(grip.at) : S.engineOn ? 2 : rest;
  if (S.engineOn && S.cranking <= 0){ turn = grip ? grip.at : 2 / 3; return; }
  var p = push(), crank = S.cranking > 0, dead = S.engBlown, hand = byHand(), want = grip ? grip.at : crank ? 1 : p ? held ? .8 : 0 : rest / 3; turn += (want - turn) * (1 - Math.exp(-dt / .06));
  var lbl = crank ? (grip && hand ? "Hold it" : "Starting") : dead ? "Engine blown" : p ? "Press to start" : hand ? "Turn the key" : "Tap to start", blink = Math.floor(now / 420) % 2, k = [p, Math.round(turn * 20), crank, dead, blink].join();
  if ($("startLabel").textContent !== lbl) $("startLabel").textContent = lbl;
  if (window.CONTROLS){ CONTROLS.start(cv, x, { push:p, turn:turn, crank:crank, dead:dead, power:!!eng().electric, now:now }); return; }   /* the art is in 96k-controls.html */
  if (k === drawn) return; drawn = k; x.clearRect(0, 0, 54, 54);
  var led = dead ? "#e2362b" : crank ? "#43e07b" : blink ? "#ffd21f" : "#a87c00", i, a;
  disc(27, 27, 26, "#07090c"); disc(27, 27, 25, "#39414d"); disc(27, 26, 24, "#5b6675"); disc(27, 27, 23, "#1b2028");
  if (p){
    disc(27, 27, 20, led); disc(27, 27, 18, "#0b0d11"); disc(27, 27, 17, turn > .4 ? "#232933" : "#3a424f"); disc(27, turn > .4 ? 28 : 26, 15, turn > .4 ? "#1a1f27" : "#2a313c");
    x.fillStyle = led; for (i = 0; i < 40; i++){ a = -Math.PI / 2 + .62 + i / 39 * (Math.PI * 2 - 1.24); x.fillRect(Math.round(26 + Math.cos(a) * 8), Math.round(27 + Math.sin(a) * 8), 2, 2); } x.fillRect(26, 16, 2, 10); return;
  }
  [[-1.05, "#8b95a3"], [0, "#c9d1db"], [1.05, "#43e07b"]].forEach(function(m){ a = m[0] - Math.PI / 2; for (i = 18; i < 22; i++){ x.fillStyle = m[1]; x.fillRect(Math.round(26 + Math.cos(a) * i), Math.round(26 + Math.sin(a) * i), 2, 2); } });
  disc(27, 27, 14, "#0b0d11"); disc(27, 27, 13, "#8b95a3"); disc(27, 28, 12, "#6a7482"); disc(27, 27, 10, "#495260");
  a = -1.05 + turn * 2.1; var c = Math.cos(a), s = Math.sin(a), dot = function(u, v, col, w){ x.fillStyle = col; x.fillRect(Math.round(27 + u * c - v * s - w / 2), Math.round(27 + u * s + v * c - w / 2), w, w); };
  for (i = -14; i <= 9; i++) for (var j = -5; j <= 5; j++){ var top = i < -4, w = top ? 5 : 2; if (Math.abs(j) > w || top && i < -12 && Math.abs(j) > 3) continue; if (top && i > -12 && i < -8 && Math.abs(j) < 2) { dot(j, i, "#6a7482", 1.5); continue; } dot(j, i, top ? (j < -2 ? "#3b434f" : "#14181e") : j < 0 ? "#e6ebf1" : "#aeb7c3", 1.8); }
  disc(27, 51, 1, led);
}

function carSets(){
  var b = BODIES[S.bodyIdx] || {}, ex = EXHAUST.of(window.__lookTry || S.look, S.bodyIdx), k = [S.bodyIdx, ex, S.engIdx].join();
  if (k !== key){ key = k; S.drivetrain = b.drive || "rwd"; S.pipeFit = EXHAUST.fit(ex); S.exhaustType = EXHAUST.SOUND[ex]; SND.straight = ex === "straight" || ex === "none"; S.backfireMode = SND.straight ? "aggressive" : "realistic"; }
  var launch = S.driveMode === "track"; if (S.launchArmed !== launch) S.launchArmed = launch;
  var toe = S.assist === "casual" || push(); if (S.heelToe !== toe) S.heelToe = toe;
}
function hideRows(){
  ["[data-drivetrain]","[data-exhaust]","[data-backfire]",'[data-proxy="heelToeBtn"]','[data-proxy="launchBtn"]',"#rlPad"].forEach(function(q){ var e = document.querySelector("#uiSettings " + q); if (!e) return;
    var r = e.closest(".ui-setting"), box = r ? null : e.parentNode, hide = function(n){ n.style.setProperty("display", "none", "important"); };
    if (r) hide(r); else { hide(box); if (box.previousElementSibling && box.previousElementSibling.classList.contains("ui-setting")) hide(box.previousElementSibling); } });
}
if (window.__realism && __realism.byCar) __realism.byCar();
window.__carSets = carSets;

function chill(first){
  var i = S.bodyIdx, w = warm[i], air = ambient(), home = document.body.classList.contains("ui-home") || !!(window.AWAY && AWAY.on);
  var t = w ? air + (w.t - air) * Math.exp(-(performance.now() - w.at) / 240000) : air;
  if (S.mode === "dyno" || !street()) t = Math.max(t, 82);
  S.temp = t; S.oilTemp = Math.max(air, t - 8); S.revHeat = 0; goD = false;
  if (home || first){ S.engineOn = false; S.cranking = 0; S.stalled = false; S.rpm = 0; rest = S.keyPos = 0; refreshStartUI(); }
}
var settle = CARS.settle; CARS.settle = function(){ if (lastBody >= 0 && lastBody !== S.bodyIdx) warm[lastBody] = { t:lastTemp, at:performance.now() }; lastBody = S.bodyIdx; settle(); chill(); };
var lastTemp = 20, last = 0;
(function frame(now){
  requestAnimationFrame(frame); var dt = Math.min(.1, (now - last) / 1000) || 0; last = now;
  var home = document.body.classList.contains("ui-home"); if (home) lastHome = performance.now();
  if (S.bodyIdx !== lastBody){ if (lastBody >= 0) warm[lastBody] = { t:lastTemp, at:now }; lastBody = S.bodyIdx; chill(); }
  lastTemp = S.temp; carSets(); if (!home) drawStart(now, dt);
})(performance.now());
addEventListener("load", function(){
  hideRows(); lastBody = S.bodyIdx; chill(true);
  if (!window.ROADSIDE || !ROADSIDE.add) return;
  ROADSIDE.add({ id:"box", dead:1, test:function(){ return S.boxBroken; }, title:"Gearbox broken", text:"No gear goes in.", job:"gearbox" });
  ROADSIDE.add({ id:"belt", dead:0, test:function(){ return S.beltBroken; }, title:"Belt snapped", text:"No charging and no cooling. It will overheat if you drive on.", job:"belt" });
  ROADSIDE.add({ id:"piston", dead:0, test:function(){ return S.pistonBroken && !S.engBlown; }, title:"Broken piston", text:"One cylinder is dead. Keep pushing and the engine blows.", job:"pistons" });
});
window.__engine = { blow:blow, breakBox:breakBox, snapBelt:snapBelt, breakPiston:breakPiston, push:push, misfire:misfire, byHand:byHand, keyTurn:function(){ return turn; } };
})();
