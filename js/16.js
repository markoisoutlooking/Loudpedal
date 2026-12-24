
/* ================================================================
   STARTING: how the engine turns over.
   The starter motor fights the compression, the cold oil and whatever
   is broken, so every engine cranks its own way:
     cold    slow at first, then faster, and it nearly fires once
     hot     heavy and slow
     worn    lost compression: turns easily, needs longer
     dead    one cylinder without compression: turns in a limp
     weak    low battery: drags and gets slower
     flat    the relay only clicks
     nofuel  turns over nicely and never fires
     blown   nothing holds it back: spins too fast, never fires
     locked  the bearings seized: one jerk, then nothing
   S.startKind has the name for the sound (24c). The shake, the needle
   and the false catches are made here, the puff of smoke in 65.
   The key: S.keyTurn "auto" turns it by itself, "manual" asks the
   player to drag it to START and hold it until the engine fires (96c2).
   ================================================================ */
(function(){
"use strict";
var run = null, stumble = [];
var clear = function(){ if (run) run = null; };
function parts(){ return window.ENGINE_PARTS ? ENGINE_PARTS.state() : {}; }

/* what this engine will do when the starter turns it */
function plan(base){
  var E = eng(), p = parts(), cold = clamp((45 - S.temp) / 45, 0, 1.2), hot = clamp((S.temp - 104) / 24, 0, 1), volts = clamp((S.battery - 11.4) / .9, 0, 1);
  var worn = Math.max(p.pistons || 0, (p.valves || 0) * .8, (p.gasket || 0) * .7), plugs = clamp(((S.plugFoul || 0) - .4) / .5, 0, 1), dur = base, rpm = E.diesel ? 190 : E.rotors ? 260 : 235 - 5 * Math.min(8, E.cyl || 4), why = "ok", fires = true;
  if (cold > .25) why = "cold"; if (hot > .15) why = "hot"; if (worn > .3) why = "worn"; if (volts < .7) why = "weak"; if (S.pistonBroken) why = "dead"; if (S.beltBroken && volts >= .7 && !S.pistonBroken) why = "belt";
  rpm *= (1 - .45 * Math.min(1, cold)) * (1 - .3 * hot) * (.5 + .5 * volts) * (1 - .35 * (p.bearings || 0)) * (1 + .15 * worn);
  dur = clamp(dur * (1 + .7 * plugs + .5 * worn + .6 * hot + .5 * (1 - volts)), .4, 5);
  var near = Math.round(plugs * 2 + worn * 1.4 + (cold > .75 ? 1 : 0) + (S.pistonBroken ? 1 : 0)), at = [];
  if (S.battery < 11.4){ why = "flat"; fires = false; rpm = 0; dur = .9; near = 0; }
  else if (S.engBlown){ fires = false; near = 0; if (CARS.now().wBearing > CARS.now().wPiston){ why = "locked"; dur = .8; } else { why = "blown"; rpm = 330; dur = 1.7; } }
  else if (S.fuel <= 0){ why = "nofuel"; fires = false; dur = 2.4; near = 0; }
  if (near && dur < .5 + .45 * near) dur = .5 + .45 * near;
  for (var i = 0; i < Math.min(4, near); i++) at.push(dur * (.3 + .55 * (i + .5 * Math.random()) / near));
  return { why:why, fires:fires, dur:dur, t:0, rpm:rpm, cold:Math.min(1, cold), hot:hot, worn:worn, plugs:plugs, volts:volts, dead:!!S.pistonBroken, near:at, kick:0, turn:0, smoke:S.pistonBroken || (p.pistons || 0) > .15 ? "blue" : (p.gasket || 0) > .25 || S.coolantLow ? "white" : plugs > .1 ? "black" : cold > .3 ? "cold" : "" };
}
var LINE = { dead:"It cranks in a limp. One cylinder has no compression.", worn:"It cranks long. The engine is worn.", weak:"It turns over slowly. The battery is low.", hot:"It's too hot to start easily.", nofuel:"It cranks but won't fire.", blown:"It spins, but nothing catches.", locked:"Clunk. The engine is seized." };
function begin(r){
  run = window.CRANK = r; stumble = []; S.startKind = r.why; S.cranking = r.dur;
  if (LINE[r.why]) say(LINE[r.why], true);
}

/* the older code thumps when it refuses; the starter has been heard already */
function quietly(f){ var c = audioClunk; audioClunk = function(){}; try{ f(); }finally{ audioClunk = c; } }
/* one try at starting; what can't start still turns the starter, then says why */
var inner = toggleEngine, audio0 = audioStarter, pend = null;
audioStarter = function(){ if (!pend) { S.startKind = eng().electric ? "" : plan(.7).why; } audio0(); };
toggleEngine = function(){
  if (S.engineOn || S.cranking > 0 || eng().electric){ clear(); return inner(); }
  var r = plan(.7);
  if (!r.fires){
    initAudio(); S.stalled = false; pend = r; S.startKind = r.why; audioStarter(); pend = null;
    begin(r); refreshStartUI(); return;
  }
  inner(); if (S.cranking > 0) begin(plan(S.cranking));
};

/* ---------- every step ---------- */
var core = physicsCore;
physicsCore = function(dt){
  if (S.cranking > 0 && !run && !S.engineOn && !eng().electric) begin(plan(S.cranking));      /* started some other way, such as the clutch */
  if (run && !(S.cranking > 0)) clear();                                        /* the key was let go */
  var r = run; if (r) S.cranking = r.fires ? Math.max(dt * .5, r.dur - r.t) : 9;
  core(dt); if (!r) return after(dt);
  r.t += dt;
  if (r.fires && S.engineOn){ run = null; S.cranking = 0; return caught(r); }
  if (!r.fires && r.t >= r.dur){ run = null; S.cranking = 0; S.rpm = 0; quietly(inner); refreshStartUI(); return; }     /* the older code says what is wrong and offers help */
  turnOver(r, dt);
};
function turnOver(r, dt){
  var E = eng(), n = E.cyl || 4, up = r.why === "locked" ? 0 : 1 - Math.exp(-r.t / (.07 + .5 * r.cold)), want = r.rpm * up * (r.volts < .7 ? 1 - .25 * r.t / r.dur : 1);
  if (r.why === "locked" && r.t < .12) want = 90;
  /* a false catch: the revs jump and die back */
  if (r.near.length && r.t >= r.near[0]){ r.near.shift(); r.kick = 1; S.startPuff = { at:S.time, k:.5, c:r.smoke || "black" }; S.shake = Math.max(S.shake, .3); if (window.startCough) startCough(.4 + .5 * Math.random()); else if (window.engineCough) engineCough(.5); }
  r.kick *= Math.exp(-dt / .11);
  r.turn += want / 60 * dt * n / 2; var beat = Math.floor(r.turn), gap = r.dead && beat % n === 0;                /* the dead cylinder doesn't hold the starter back */
  if (beat !== r.beat && want){ r.beat = beat; S.shake = Math.max(S.shake, r.why === "blown" ? .16 : gap ? .2 : .05 + .05 * r.cold); }
  S.rpm = want * (gap ? 1.2 : 1) * (1 + .05 * Math.sin(r.turn * Math.PI * 2)) + 420 * r.kick;
  S.voltage = Math.max(8.5, (S.battery || 12.6) - (r.why === "flat" ? 3 : 1.6 + r.cold + (r.why === "locked" ? 1.5 : 0)));
  S.battery = Math.max(10.2, S.battery - dt * .004);
}
/* it fires: healthy engines flare up and settle, the others shake themselves awake */
function caught(r){
  var rough = Math.max(.55 * r.cold, .6 * r.worn, .5 * r.plugs, .35 * r.hot, r.dead ? .8 : 0, S.hurt || 0); r.rough = rough;
  S.rpm = eng().idle + 420 * (1 - .75 * rough); S.shake = Math.max(S.shake, .1 + .35 * rough);
  if (r.smoke || rough > .3) S.startPuff = { at:S.time, k:Math.max(.35, rough), c:r.smoke || "gray" };
  for (var i = 0, n = Math.round(rough * 5); i < n; i++) stumble.push(S.time + .25 + i * .3 + Math.random() * .2);
}
function after(){
  while (stumble.length && S.time >= stumble[0]){ stumble.shift(); if (S.engineOn && S.throttle < .5 && window.__engine) __engine.misfire(.35 + .3 * Math.random()); }
}

/* ---------- the setting ---------- */
if (S.keyTurn !== "manual") S.keyTurn = "auto";
function paint(){ document.querySelectorAll("[data-keyturn]").forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset.keyturn === S.keyTurn)); }); }
document.querySelectorAll("[data-keyturn]").forEach(function(b){ b.addEventListener("click", function(){ S.keyTurn = b.dataset.keyturn; paint(); say(S.keyTurn === "manual" ? "Turn the key yourself: drag it to Start and hold it until the engine fires." : "One tap turns the key for you."); }); });
addEventListener("load", paint); var menu = document.getElementById("uiSettings"); if (menu) new MutationObserver(paint).observe(menu, { attributes:true, attributeFilter:["class"] });
})();
