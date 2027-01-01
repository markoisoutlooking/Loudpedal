(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
var CAR = {
  hatch:      ["eco","twin",      "rubber","ball",  "tbar",   5,"L",1.10,1.10],
  coupe:      ["sport","twin",    "rubber","metal", "tbar",   6,"L", .95, .90],
  muscle:     ["muscle","twin",   "chrome","white", "tbar",   5,"L",1.15,1.05],
  supercar:   ["yellow","center", "gated","metal",  "buttons",6,"L", .85, .60],
  pickup:     ["work","swap",     "rubber","truck", "tbar",   6,"L",1.30,1.20],
  jdm:        ["white","twin",    "carbon","metal", "tbar",   5,"L", .80, .90],
  police:     ["police","twin",   "rubber","ball",  "tbar",   6,"L",1.00, .80],
  truck:      ["truck","swap",    "rubber","truck", "buttons",5,"L",1.50,1.50],
  lowrider:   ["cream","twin",    "chrome","eight", "tbar",   4,"L",1.25,1.35],
  monster:    ["lime","center",   "metal","tall",   "tbar",   4,"L",1.00, .85],
  sedan:      ["blue","twin",     "rubber","ball",  "tbar",   5,"L",1.10,1.10],
  wagon:      ["silver","twin",   "rubber","ball",  "tbar",   6,"L",1.10,1.05],
  crossover:  ["eco","swap",      "rubber","ball",  "dial",   6,"L",1.10,1.00],
  suv:        ["olive","twin",    "rubber","ball",  "tbar",   5,"L",1.20,1.20],
  minivan:    ["blue","swap",     "rubber","ball",  "tbar",   5,"L",1.20,1.20],
  van:        ["truck","solo",    "rubber","ball",  "tbar",   5,"L",1.30,1.25],
  taxi:       ["amber","twin",    "rubber","ball",  "tbar",   5,"L",1.15,1.15],
  pickup2:    ["muscle","swap",   "rubber","truck", "tbar",   5,"L",1.25,1.15],
  van2:       ["work","solo",     "rubber","truck", "tbar",   5,"L",1.35,1.30],
  drift:      ["red","twin",      "carbon","tall",  "tbar",   6,"L", .75, .85],
  gt:         ["sport","center",  "metal","metal",  "tbar",   6,"L", .85, .55],
  track:      ["s_yellow","screen","carbon","tall", "buttons",6,"P", .85, .45],
  vanta:      ["s_red","screen",  "gated","metal",  "buttons",6,"P", .85, .45],
  hyperion:   ["s_gold","screen", "gated","metal",  "buttons",6,"P", .80, .40],
  kei:        ["mint","solo",     "rubber","white", "tbar",   5,"L",1.10,1.25],
  classic:    ["cream","twin",    "chrome","white", "tbar",   4,"L",1.30,1.40],
  roadster:   ["white","twin",    "metal","metal",  "tbar",   5,"L", .80, .95],
  rally:      ["rally","center",  "carbon","tall",  "tbar",   6,"P", .75, .60],
  luxury:     ["lux","twin",      "wood","wood",    "dial",   6,"L",1.05, .85],
  perfwagon:  ["red","swap",      "metal","metal",  "tbar",   6,"L", .90, .60],
  evhatch:    ["ev","twin",       "rubber","ball",  "dial",   1,"L",1.00,1.00],
  driftpickup:["amber","center",  "metal","eight",  "tbar",   5,"L", .85, .95],
  buggy:      ["lime","solo",     "metal","tall",   "tbar",   4,"L",1.00,1.10],
  armored:    ["olive","swap",    "metal","truck",  "buttons",6,"L",1.35,1.20],
  limo:       ["lux","swap",      "wood","wood",    "dial",   6,"L",1.15,1.10],
  foodtruck:  ["amber","solo",    "rubber","truck", "tbar",   5,"L",1.45,1.45],
  bus:        ["bus","solo",      "rubber","truck", "buttons",5,"L",1.60,1.55],
  trackhyper: ["s_cyan","screen", "carbon","tall",  "buttons",6,"P", .75, .35],
  evhyper:    ["s_violet","screen","gated","metal", "buttons",1,"P",1.00,1.00],
  vintage:    ["ivory","swap",    "wood","wood",    "tbar",   4,"L",1.35,1.50],
  muscle_drop:     ["cream","twin",   "chrome","white", "tbar",   5,"L",1.15,1.05],
  muscle_long:     ["silver","twin",  "wood","wood",    "tbar",   5,"L",1.20,1.10],
  muscle_quarter:  ["red","center",   "metal","tall",   "tbar",   4,"L", .85, .70],
  muscle_mk2:      ["sport","center", "metal","metal",  "tbar",   6,"L", .90, .60],
  pickup_street:   ["red","twin",     "metal","eight",  "tbar",   6,"L",1.00, .75],
  pickup_crew:     ["lux","swap",     "wood","wood",    "dial",   6,"L",1.25,1.05],
  pickup_ridge:    ["olive","swap",   "rubber","truck", "tbar",   6,"L",1.30,1.20],
  pickup_volt:     ["ev","twin",      "rubber","ball",  "dial",   1,"L",1.00,1.00],
  jdm_tour:        ["silver","twin",  "rubber","ball",  "tbar",   6,"L",1.00, .85],
  jdm_sprint:      ["amber","center", "carbon","metal", "tbar",   5,"L", .80, .85],
  jdm_attack:      ["s_yellow","screen","carbon","tall","buttons",6,"P", .75, .45],
  jdm_neo:         ["s_cyan","screen","metal","metal",  "buttons",6,"P", .85, .55],
  supercar_aperta: ["red","center",   "gated","metal",  "buttons",6,"L", .85, .60],
  supercar_gara:   ["s_red","screen", "carbon","tall",  "buttons",6,"P", .75, .40],
  supercar_terra:  ["olive","center", "gated","metal",  "buttons",6,"L", .90, .65],
  supercar_elettra:["s_cyan","screen","gated","metal",  "buttons",1,"P",1.00,1.00],
  gt_cabrio:       ["cream","center", "wood","metal",   "tbar",   6,"L", .88, .60],
  gt_brake:        ["silver","center","metal","metal",  "tbar",   6,"L", .88, .60],
  gt_four:         ["lux","twin",     "wood","wood",    "dial",   6,"L", .95, .60],
  gt_ring:         ["s_yellow","screen","carbon","tall","buttons",6,"P", .75, .42],
  hatch_cabrio:    ["mint","twin",    "chrome","white", "tbar",   5,"L",1.10,1.10],
  hatch_estate:    ["blue","twin",    "rubber","ball",  "tbar",   5,"L",1.15,1.15],
  hatch_pick:      ["work","solo",    "rubber","ball",  "tbar",   5,"L",1.15,1.20],
  hatch_cup:       ["rally","center", "carbon","tall",  "tbar",   6,"P", .75, .60],
  superbike:       ["s_red","screen", "carbon","metal", "buttons",6,"P", .45, .30],
  cruiser:         ["cream","solo",   "metal","ball",   "buttons",5,"P", .70, .60]
};
function spec(){ var b = BODIES[S.bodyIdx] || {}; return CAR[b.style] || CAR[b.like] || CAR.coupe; }
function gearsOf(){ return eng().electric ? 1 : window.__box && __box.gears(eng().id) || Math.max(4, spec()[5]); }     /* a swapped engine brings its own number of gears */
function hasPaddles(){ return eng().electric ? false : pick === "car" ? S.auto && spec()[6] === "P" : pick === "paddles"; }
var KEY = "carsim.realism.v1", on = true, pick = "car";
try{ var sv = JSON.parse(localStorage.getItem(KEY) || "{}"); if (sv.on === false) on = false; pick = sv.pick || (sv.paddles ? "paddles" : "car"); }catch(e){}
var keep = function(){ try{ localStorage.setItem(KEY, JSON.stringify({ on:on, pick:pick })); }catch(e){} };
var RPM = 60 / (2 * Math.PI), inCore = false, baseRatio = effRatio;

function ratioOf(g){
  if (eng().electric){                                  /* one gear; the electric hypercar has a second, taller one that slips in by itself */
    var f = (BODIES[S.bodyIdx] || {}).style === "evhyper" ? lerp(1, .58, smooth((Math.abs(S.speed) - 26) / 20)) : (BODIES[S.bodyIdx] || {}).style === "pickup_volt" ? 1.12 : .76; return g ? Math.sign(g) * Math.abs(baseRatio(1)) * f : 0; }
  if (g > 0 && window.BOXES) return BOXES.ratio(g); var n = gearsOf(); if (g < 2 || n > 5) return baseRatio(g);
  g = Math.min(g, n); var x = 1 + (g - 1) * 5 / (n - 1), a = Math.min(5, Math.floor(x)), t = x - a, raw = function(k){ return baseRatio(k) / TUNE.gears[k]; };
  return Math.pow(raw(a), 1 - t) * Math.pow(raw(a + 1), t) * TUNE.gears[g];       /* each garage slider moves its own gear */
}
function rpmIn(g){ return Math.abs(S.speed) / WHEEL_R * Math.abs(ratioOf(g)) * RPM; }
function spin(){
  if (S.slip < .25 || S.throttle < .3 || S.airborne) return 1;
  var road = rpmIn(effGear()); if (!road) return 1;
  return clamp(Math.min(1 + .3 * (S.slip - .25), eng().redline * 1.01 / road), 1, 1.25);
}
effRatio = function(g){ return on ? ratioOf(g) * (inCore ? spin() : 1) : baseRatio(g); };

function pull(E, r){ return torqueAt(E, r) - engLoss(E, r); }
function bestShift(g){
  var E = eng(), top = E.redline - 180; if (g >= gearsOf()) return E.redline + 9999;
  var a = ratioOf(g), b = ratioOf(g + 1);
  for (var r = E.redline * .68; r < top; r += 120) if (pull(E, r * b / a) * b > pull(E, r) * a) return r;
  return top;
}
var holdUntil = -9, liftHold = -9, wasHard = -9, pulling = -9;
function autoBrain(){
  var E = eng(); if (!S.auto || S.autoSel !== 1 || !S.engineOn || S.shiftTimer > 0 || S.launchHold || S.burnout || S.mode === "dyno") return;
  if (E.electric){ S.gear = 1; return; }
  if (S.gear > gearsOf()) S.gear = gearsOf();
  var g = S.gear, thr = S.throttle, idle = E.idle, span = E.redline - idle, r = rpmIn(g), settled = S.time - S.lastShiftAt;
  if (thr > .7) wasHard = S.time;
  if (thr < .12 && S.time - wasHard < .6) liftHold = S.time + 1.3;      /* quick lift: keep the gear, you may want it back */
  var mode = S.driveMode === "track" ? .18 : S.driveMode === "eco" ? -.06 : 0, wot = bestShift(g);
  var low = idle + span * clamp(.27 + mode + clamp(gradeAccel() * .12, 0, .22), .18, .7);
  var hurt = S.hurt || 0, most = E.redline * (1 - Math.min(.09, hurt * .36) - .3 * hurt);      /* a damaged engine won't rev out, so shift up early */
  var upAt = Math.min(most, lerp(low, wot, Math.pow(clamp(thr, 0, 1), 1.25)));
  var byHand = S.time < holdUntil, lugAt = function(t, hand){ return idle + span * (hand ? .05 : t > .25 ? .08 + .30 * t : .09); };
  if (g < gearsOf() && settled > .45 && r > E.redline * .86 && S.rpm > E.redline - 120) return shiftAuto(g + 1);
  if (!byHand && g < gearsOf() && settled > .7 && r > upAt && S.rpm > upAt * .85 && rpmIn(g + 1) > Math.max(idle + 200, lugAt(thr, false) * 1.04) &&      /* never into a gear it would drop out of again */
      S.brake < .1 && S.slip < .45 && S.time > liftHold && S.time > pulling && !(Math.abs(S.steer) > .5 && Math.abs(S.speed) > 12)) return shiftAuto(g + 1);
  if (g < 2 || settled < .5) return;
  if (thr > .78 && !byHand){                                            /* kickdown can skip a gear */
    for (var k = Math.max(1, g - 2); k < g; k++) if (rpmIn(k) < Math.min(most, bestShift(k)) * .84) return shiftAuto(k);
  }
  if (g === 2 && thr < .5 && Math.abs(S.speed) > 5) return;             /* rolling: first is only for pulling away */
  var lug = S.brake > .35 ? idle + span * .22 : lugAt(thr, byHand);
  if (r < lug && rpmIn(g - 1) < (S.brake > .35 ? E.redline * .72 : upAt * .88 + 200)){ if (S.brake < .1 && thr > .25) pulling = S.time + 5; shiftAuto(g - 1); }      /* it came down to pull: stay there a while */
}
var prevAuto = autoShiftTo;
function shiftAuto(g){
  var down = g < S.gear; prevAuto(g, down);
  S.shiftTimer *= (S.driveMode === "track" ? .4 : S.driveMode === "eco" ? .85 : .6) * BOXES.time(spec()[8]);   /* the clutches overlap: quick, no dead gap */
  if (down) blip(g);
}
autoShiftTo = function(g, d){ if (on && inCore) return; prevAuto(g, d); if (on && d) blip(g); };

var blipGear = 0;
function blip(g){ blipGear = g; }
function runBlip(dt){
  if (!blipGear) return;
  if (S.shiftTimer <= 0 || !S.engineOn){ blipGear = 0; return; }
  var want = Math.min(rpmIn(blipGear), eng().redline); if (want > S.rpm) S.rpm += (want - S.rpm) * (1 - Math.exp(-dt / .045));
  else if (S.auto) S.rpm += (want - S.rpm) * (1 - Math.exp(-dt / .03));      /* the gearbox holds the revs at the gear it is going to, also with your foot down */
}

var pedalIn = function(){ var s = sliderState.clutch; return Math.max(S.clutchPedal, s.value === null ? 0 : s.value); };
var refusedAt = -9, NTH = ["N","1st","2nd","3rd","4th","5th","6th","7th","8th"];
function refuse(msg, wear){
  refusedAt = performance.now(); say(msg);
  if (wear){ audioGrind(); S.gearboxDmg = Math.min(1, S.gearboxDmg + wear); S.shake = Math.max(S.shake, .3); } else audioClunk(.4);
}
function freely(g){ var c = S.clutchPedal; S.clutchPedal = 1; try{ prevReq(g); }finally{ S.clutchPedal = c; } }
var prevReq = requestGear;
requestGear = function(g){
  var E = eng(), cur = S.pendingGear !== null ? S.pendingGear : S.gear;
  if (g < 0 && onBike()) return refuse("A motorcycle has no reverse. You push it back with your feet.");
  if (!on) return prevReq(g);
  if (E.electric){ g = Math.sign(g); if (S.auto) return prevReq(g); if (g !== cur){ if (g && Math.sign(S.speed) === -g && Math.abs(S.speed) > 1) return refuse("Stop first, then change direction."); freely(g); } return; }
  if (S.auto){ if (g > 0) S.gear = Math.max(1, S.gear); return prevReq(g); }
  if (g === cur) return;
  if (g > gearsOf()) return refuse((onBike() ? "This bike has " : "This car has ") + gearsOf() + " gears.");
  if (g < 0 && Math.abs(S.speed) > .6) return refuse("Stop fully before Reverse. It has no synchro.", .01);
  if (g === 0){ prevReq(0); S.shiftTimer = Math.min(S.shiftTimer, .05); return; }
  if (hasPaddles()){
    if (cur > 0 && Math.abs(g - cur) > 1) g = cur + Math.sign(g - cur);
    if (g > 0 && g < cur && rpmIn(g) > E.redline + 100) return refuse("Too fast for " + NTH[g] + ". The gearbox refused.");
    if (cur < 1 && S.engineOn && pedalIn() < .5 && Math.abs(S.speed) < 1.5) return refuse("Hold the clutch in to leave neutral.");
    var down = g < cur; freely(g);
    if (S.pendingGear === g){ S.shiftTimer = (down ? .13 : .07) * spec()[7] * (S.mod ? S.mod.shift : 1) * (1 + S.gearboxDmg * 1.5); if (down) blip(g); }
    return;
  }
  if (pedalIn() > .5 || !S.engineOn){
    freely(g); S.shiftTimer *= spec()[7]; if (S.heelToe && g > 0 && g < cur && S.brake > .15) blip(g); return;
  }
  if (g > 0 && Math.abs(S.speed) > 2 && S.throttle < .3 && Math.abs(S.rpm - rpmIn(g)) < 350){ freely(g); say("Matched the revs. No clutch needed."); return; }
  refuse(Math.abs(S.speed) < 2 ? "Clutch in first, then " + (g < 0 ? "Reverse" : NTH[g]) + "." : "Grind! Clutch in before you move the lever.", .015);
};
var prevBy = shiftBy;
shiftBy = function(d){
  if (on && S.auto && S.autoSel === 1){
    var g = clamp(S.gear + d, 1, gearsOf()); if (eng().electric || g === S.gear) return;
    if (d < 0 && rpmIn(g) > eng().redline) return refuse("Too fast for " + NTH[g] + ". The gearbox refused.");
    holdUntil = S.time + 6;
  } else if (on && foot()){ footStep(-d); return; } else if (on && !S.auto && d > 0 && cur() >= gearsOf()) return;
  prevBy(d);
};
var toggle0 = toggleEngine;
var prevToggle = function(){
  toggle0(); if (!on || !(S.cranking > 0)) return; var E = eng(), st = (BODIES[S.bodyIdx] || {}).style;
  S.cranking = E.electric ? .02 : (CRANK[E.id] || .72) * (/classic|vintage|lowrider/.test(st) ? 1.5 : 1) * (S.temp < 50 ? 1.1 : 1);
  if (E.electric) say("Ready."); else if (E.diesel) say("Glow plugs, then cranking…");
};
toggleEngine = function(){
  if (on && !S.engineOn && !(S.cranking > 0)){
    if (S.auto && S.autoSel !== 0){ S.autoSel = 0; refreshGearUI(); prevToggle(); say(Math.abs(S.speed) < 1 ? "Starts in N. Pick D to go." : "Restarting in N. Pick D when it fires."); return; }
    if (!S.auto && !eng().electric && S.gear !== 0 && pedalIn() < .5){ say("Hold the clutch in to start, or pick N."); return; }
  }
  prevToggle();
};
function stallGas(){ var E = eng(); return E.diesel ? (S.brake > .3 ? .12 : 0) : /^(v8|scv8|bbv8|ttv8|vtwin|mt3|sm1|dt2|i8)$/.test(E.id) ? .07 : /^(i4t|i3t|i5t|i6t|v6|v6t|i6|flat4t|w16|hf4|mv6)$/.test(E.id) ? .12 : .18; }
function stall(msg){
  S.engineOn = false; S.stalled = true; S.fuelCut = false; S.shake = Math.max(S.shake, .9); S.speed += .45 * Math.sign(S.gear); S.rpm *= .4;
  audioStall(); say(msg, true); refreshStartUI();
}
var CRANK = { dsl:1.15, v8:.8, scv8:.75, v10:.6, flat6:.6, rotary:.95, i4t:.65, i3t:.6, na4:.6, i5t:.75, i6t:.75, v6:.7, fpv8:.6, bbv8:1, v12:.85, flat4t:.75, v6t:.7, i6:.7, ttv8:.75, i8:1.2, w16:1, vtwin:.8, sb4:.5, mv4:.55, hf4:.55, mt3:.85, mv6:.65, dt2:1.15, sm1:.62, rot4:1, dslv8:1.3 }, HOLD = { dsl:.25, v8:.6, scv8:.65, v10:.45, flat6:.45, rotary:-.45, i4t:.1, i3t:.05, na4:.35, i5t:.2, i6t:.3, v6:.35, fpv8:.5, bbv8:.7, v12:.5, flat4t:.25, v6t:.3, i6:.35, ttv8:.5, i8:.5, w16:.5, vtwin:.6, sb4:.4, mv4:.45, hf4:.42, mt3:.6, mv6:.45, dt2:.7, sm1:.55, rot4:-.35, dslv8:.35 };
var outAt = -9, clutchHeld = 0;
var powNow = 0, regen = false;
function after(dt){
  var E = eng(), g = effGear(), e = S.engagement || 0;
  regen = false;
  if (e < .1) outAt = S.time;
  if (!S.auto && !E.electric && S.cranking <= 0){
    if (S.engineOn && Math.abs(g) === 1 && e > .8 && S.time - outAt < .24 && S.throttle < stallGas() && Math.abs(S.speed) < 1.2 && S.shiftTimer <= 0){
      outAt = -9; stall("Stalled. Give it some gas, or let the clutch out slowly. Clutch in restarts it.");
    }
    clutchHeld = S.stalled && !S.engineOn && S.clutchPedal > .9 ? clutchHeld + dt : 0;
    if (clutchHeld > .3){ clutchHeld = 0; prevToggle(); }
    if (S.stalled && !S.engineOn && !S.engBlown && S.fuel > 0 && g > 0 && e > .7 && S.speed > 3 && S.rpm > 600){ S.engineOn = true; S.stalled = false; refreshStartUI(); say("Bump started. The wheels turned the engine over."); }
  }
  if (E.electric && S.engineOn && g > 0 && S.throttle < .04 && S.speed > 1.5 && S.brake < .8){ S.speed = Math.max(0, S.speed - 1.1 * dt); regen = true; }
  if (!E.electric && S.engineOn && g && e > .6 && S.throttle < .05 && Math.abs(S.speed) > 3 && S.rpm > E.idle + 300){
    var pull = (HOLD[E.id] || 0) * clamp(S.rpm / E.redline, 0, 1) * clamp(Math.abs(ratioOf(g)) / 6, .3, 1.6) * (onBike() ? 0.4 : 1500 / effMass()); S.speed -= Math.sign(S.speed) * pull * dt; }
  var kw = g ? (S.clutchTorque || 0) * S.rpm / 9549 : 0;
  powNow += ((regen ? -S.speed * 1.1 * effMass() / 1000 : kw) - powNow) * (1 - Math.exp(-dt / .12));
}
var prevCore = physicsCore;
physicsCore = function(dt){
  if (!on) return prevCore(dt);
  autoBrain(); runBlip(dt); inCore = true; var E = eng(), full = E.clutchMax;
  if (S.auto && !E.electric && S.throttle > .05 && Math.abs(effGear()) === 1){ var stride = E.idle + (E.redline - E.idle) * .3; E.clutchMax = Math.min(full, torqueAt(E, stride) * powerFactor() * Math.pow(S.rpm / stride, 2) / Math.pow(clamp(1 - S.clutchPedal, .15, 1), 1.7)); }      /* 10 multiplies by that last part */
  try{ prevCore(dt); }finally{ inCore = false; E.clutchMax = full; }
  after(dt);
};

var F5 = { "0":"0e11131519110e","1":"040c040404040e","2":"0e11010204081f","3":"1f02040201110e","4":"02060a121f0202","5":"1f101e0101110e","6":"0608101e11110e","7":"1f010204080808","8":"0e11110e11110e","9":"0e11110f01020c","R":"1e11111e141211","N":"11111915131111","D":"1c12111111121c","P":"1e11111e101010","-":"0000001f000000" };
function text5(c, s, x, y, k){ s = String(s); for (var i = 0; i < s.length; i++, x += 6 * k){ var f = F5[s[i]]; if (!f) continue; for (var r = 0; r < 7; r++){ var b = parseInt(f.substr(r * 2, 2), 16); for (var q = 0; q < 5; q++) if (b >> (4 - q) & 1) c.fillRect(x + q * k, y + r * k, k, k); } } }
function disc(c, x, y, r){ for (var j = -r; j <= r; j++){ var w = Math.floor(Math.sqrt(r * r + r * .8 - j * j)); if (w >= 0) c.fillRect(x - w, y + j, w * 2 + 1, 1); } }
function line(c, x0, y0, x1, y1, w){ var n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; w = w || 1; for (var i = 0; i <= n; i++) c.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w); }

function mix(a, b, t){ var o = "#"; for (var i = 1; i < 7; i += 2) o += ("0" + Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16)).slice(-2); return o; }
function lit(){ return ["night","storm","sunset","fog"].indexOf(S.cond) >= 0 || WEA.night() || WEA.gloom > .8 || S.inTunnel || S.headlights === "on"; }
var gauges = GAUGES.make(), cv = gauges.canvas, lastT = 0, testAt = -9999; cv.id = "rlDash"; cv.setAttribute("aria-hidden", "true"); document.body.appendChild(cv);
var SWEEPS = /^(jdm|jdm_sprint|hatch_cup|drift|rally|supercar|supercar_aperta|supercar_terra|supercar_gara|jdm_attack|roadster|coupe|limo)$/;
var water = function(t){ return t < 75 ? clamp((t - 40) / 35, 0, 1) * .5 : t < 104 ? .5 : .5 + clamp((t - 104) / 20, 0, 1) * .5; };
function dialState(now){
  var E = eng(), b = BODIES[S.bodyIdx] || {}, mph = S.units === "mph", per = mph ? 2.23694 : 3.6, run = S.engineOn, V = S.cranking > 0 ? S.voltage || 10.4 : run ? S.voltage || 14 : S.battery || 12.6;
  var key = S.keyPos === undefined || S.keyPos >= 2 || Math.abs(S.speed) > 1 && S.keyPos > 0; if (!key) testAt = now; var lamps = LAMPS.state(now, !key ? [] : b.year < 1987 ? run ? [] : ["oil", "batt"] : now - testAt < 2600 ? GAUGES.IDS : run ? [] : ["cel", "oil", "batt"]);
  var top = (/truck|bus|foodtruck|van|armored|monster/.test(b.style) ? 45 : b.year < 1986 ? 62 : b.tier === "Exotic" ? 118 : b.tier === "Sport" ? 98 : 80) * per;
  var g = effGear(), aid = !run ? "" : /\bon\b/.test($("tellAbs").className) ? "ABS" : /\bon\b/.test($("tellTc").className) ? "TC" : "";
  return { style:S.gaugeStyle === "classic" ? "classic" : b.style, like:b.like, electric:!!E.electric, mph:mph, vMax:top, revMax:Math.ceil((E.redline + 500) / 1000), red:E.redline / 1000, gears:E.electric ? 1 : gearsOf(),
    speed:Math.abs(S.speed) * spin() * per, rev:E.electric ? run ? clamp(powNow / (peakStats(E).pp / 1.341) * 100 + 20, 0, 120) : 20 : S.rpm / 1000, gear:g < 0 ? "R" : g === 0 ? "N" : E.electric || S.auto && BOXES.cur().type === "cvt" ? "D" : S.pendingGear && !S.auto && Math.floor(now / 90) % 2 ? "" : String(g),
    word:window.STARTS && STARTS.word || "", aid:aid, mode:E.electric ? regen ? "REGEN" : "" : S.auto && S.autoSel === 1 ? S.time < holdUntil ? "MAN" : "AUTO" : "", kw:E.electric ? Math.round(powNow) + " kW" : "",
    fuel:clamp((S.fuel === undefined ? 100 : S.fuel) / 100, 0, 1), heat:[clamp((S.temp - 40) / 85, 0, 1), water(S.temp)], boost:E.turbo ? clamp(S.boost / (E.turbo.maxBoost * 1.2), 0, 1) : null, oil:clamp((S.oilPressure || 0) / 6, 0, 1), charge:clamp((V - (run ? 13.3 : 12.6)) / 1.6, -1, 1),
    volt:V, key:key, run:run, crank:S.cranking > 0, cut:!!S.fuelCut && run, rough:clamp((S.engDmg || 0) / 80 + (S.pistonBroken ? .6 : 0) + (/^(v8|bbv8|scv8|vtwin|rot4|rotary|dsl)$/.test(E.id) ? .5 : .1), 0, 1.6), damage:S.damage || 0, cold:S.cond === "snow",
    lit:lit() || headlightsOn(PX.dark), sweeps:SWEEPS.test(b.style), km:(S.carKm || 0) * (mph ? .6214 : 1), lamps:lamps.on, left:lamps.left, right:lamps.right };
}
function drawDash(now){
  var dt = clamp((now - lastT) / 1000, 0, .1); lastT = now; GAUGES.pic = GAUGES.pic || LAMPS.pic; var was = gauges.h; gauges.draw(dialState(now), dt); if (gauges.h !== was) size();
}

var SEAT = {
  plain: ["#1a1d22","#343a43",5,"#5a626e"], wood: ["#6b3a17","#b0713a",4,"#e6d3a8"], thin:["#d9d4c6","#ffffff",3,"#8a919b"],
  race:  ["#121418","#2f343c",7,"#ff3b2e"], rally:["#1a1d22","#343a43",6,"#ffe14a"], truck:["#111316","#2c3138",4,"#8a919b"]
};
function seatOf(){ var s = spec(), st = (BODIES[S.bodyIdx] || {}).style; return st === "rally" ? "rally" : /truck|bus|van/.test(st) ? "truck" : s[3] === "wood" ? "wood" : /classic|lowrider/.test(st) ? "thin" : s[2] === "carbon" || s[1] === "screen" ? "race" : "plain"; }
var ck = document.createElement("canvas"); ck.id = "rlCock"; ck.setAttribute("aria-hidden", "true"); road.parentElement.insertBefore(ck, road.nextSibling); var kc = ck.getContext("2d"), ckKey = "";
function drawSeat(){
  var w = Math.round((ck.clientWidth || 900) / 2), h = 100, sp = spec(), seat = SEAT[seatOf()], paint = S.look && S.look.paint || (PAINTS[S.paintIdx] || PAINTS[0])[1], dark = lit(), st = Math.round(clamp(S.steer, -1, 1) * 40);
  var bump = S.engineOn && Math.abs(S.speed) > 6 && Math.sin(S.time * 23) > .93 ? 1 : 0, key = [w, S.bodyIdx, paint, dark, st, bump].join(); if (key === ckKey) return; ckKey = key;
  if (ck.width !== w || ck.height !== h){ ck.width = w; ck.height = h; }
  var c = kc, mid = Math.round(w / 2), base = { rubber:"#22252b", metal:"#2b3038", chrome:"#26211d", gated:"#1d1f24", wood:"#2a1d15", carbon:"#15171b" }[sp[2]], x, y; if (dark) base = mix(base, "#05070c", .45); c.clearRect(0, 0, w, h);
  var topAt = function(x){ var d = Math.abs(x - mid); return Math.round(d < 92 ? 32 + d * d / 1100 : 39.7 + Math.min(12, (d - 92) * .16)) + bump; };
  for (x = 0; x < w; x++){ y = topAt(x); c.fillStyle = "#07080b"; c.fillRect(x, y, 1, h - y); c.fillStyle = mix(base, "#ffffff", .16); c.fillRect(x, y + 1, 1, 1); c.fillStyle = base; c.fillRect(x, y + 2, 1, h - y); }
  if (sp[2] === "carbon" || sp[2] === "gated"){ c.fillStyle = mix(base, "#ffffff", .07); for (y = 36; y < h; y += 2) for (x = (y >> 1) % 2 * 2; x < w; x += 4) if (y > topAt(x) + 2) c.fillRect(x, y, 2, 1); }
  else { c.fillStyle = mix(base, "#000000", .25); for (y = 38; y < h; y += 4) for (x = (y >> 2) % 2 * 3; x < w; x += 6) if (y > topAt(x) + 3) c.fillRect(x, y, 1, 1); }
  var trim = sp[2] === "wood" ? "#7a4722" : sp[2] === "chrome" ? paint : sp[2] === "metal" ? "#7f8792" : sp[2] === "carbon" || sp[2] === "gated" ? mix(paint, "#000000", .15) : mix(base, "#ffffff", .09); if (dark) trim = mix(trim, "#05070c", .5);
  for (x = 0; x < w; x++){ y = 64 + bump; c.fillStyle = trim; c.fillRect(x, y, 1, 9); c.fillStyle = mix(trim, "#ffffff", .35); c.fillRect(x, y, 1, 1); c.fillStyle = mix(trim, "#000000", .5); c.fillRect(x, y + 9, 1, 1); if (sp[2] === "wood"){ c.fillStyle = mix(trim, "#000000", .3); c.fillRect(x, y + 3 + Math.round(Math.sin(x * .07) * 2), 1, 1); } }
  [mid - 126, mid + 126].forEach(function(q){ c.fillStyle = "#07080b"; c.fillRect(q - 15, 55 + bump, 30, 22); c.fillStyle = "#30363f"; for (y = 58; y < 76; y += 4) c.fillRect(q - 13, y + bump, 26, 2); c.fillStyle = "#8a919b"; c.fillRect(q - 1, 64 + bump, 2, 6); });
  var R0 = 121, wy = 24 + R0, turn = st / 40 * 1.15, hw = seat[2], a, k;
  for (a = -1.02; a <= 1.02; a += .004){ var sx = Math.sin(a), cy2 = Math.cos(a), g = Math.abs(a - turn * .8) < .045, grip = Math.abs(Math.sin((a - turn) * 40)) > .96;
    for (k = -1; k <= hw; k++){ c.fillStyle = k < 0 || k === hw ? "#07080b" : g ? seat[3] : k === 1 ? seat[1] : grip ? mix(seat[0], "#000000", .35) : seat[0]; c.fillRect(Math.round(mid + sx * (R0 - k)), Math.round(wy - cy2 * (R0 - k)), 1, 1); } }
}

var lv = document.createElement("canvas"); lv.id = "rlShift"; lv.setAttribute("role", "img"); lv.setAttribute("aria-label", "Gear lever. Drag it through the gate, or tap a gear.");
var card = document.querySelector(".shifter"); card.insertBefore(lv, $("gearGrid")); var lc = lv.getContext("2d");
var GATE = { 3:[[27, 49, 71], { "-1":[0,-1], "1":[0,1], "2":[1,-1], "3":[1,1] }], 7:[[15, 32, 49, 66, 83], { "1":[0,-1], "2":[0,1], "3":[1,-1], "4":[1,1], "5":[2,-1], "6":[2,1], "7":[3,-1], "-1":[4,1] }], 4:[[27, 49, 71], { "1":[0,-1], "2":[0,1], "3":[1,-1], "4":[1,1], "-1":[2,1] }], 5:[[27, 49, 71], { "1":[0,-1], "2":[0,1], "3":[1,-1], "4":[1,1], "5":[2,-1], "-1":[2,1] }], 6:[[19, 39, 59, 79], { "1":[0,-1], "2":[0,1], "3":[1,-1], "4":[1,1], "5":[2,-1], "6":[2,1], "-1":[3,1] }] };
var COL, SLOT, MID = 34, TOP = 18, BOT = 50, AX = [18, 49, 80];
function setGate(n){ COL = GATE[n][0]; SLOT = GATE[n][1]; } setGate(6);
function slotGear(c, d){ for (var k in SLOT) if (SLOT[k][0] === c && SLOT[k][1] === d) return +k; return 0; }
var K = { x:49, y:MID }, drag = null, lever = "";
var isAuto = function(){ return S.auto || eng().electric; };
var foot = function(){ return onBike() && !isAuto(); }, pads = function(){ return hasPaddles() && !onBike(); }, FY = { y:0, at:0, kick:0, done:false };
var axes = function(){ return onBike() ? [-99, 30, 68] : AX; };         /* where R, N and D sit on an automatic's plate */
function footStep(d){ var c = cur(), g = d < 0 ? FOOT.up(c, gearsOf()) : FOOT.down(c); FY.kick = d; FY.at = performance.now(); if (g === null) return false; requestGear(g); return cur() === g; }
function footTap(x, y){
  if (x > FOOT.LADDER * 98) return footStep(y < MID ? -1 : 1);
  var c = cur(), g = FOOT.cell(y / 68, gearsOf()), a = FOOT.row(gearsOf()); if (g === c) return;
  if (!g && c < 3){ FY.kick = c === 1 ? -.5 : .5; FY.at = performance.now(); return requestGear(0); }      /* neutral is half a push away from 1st and 2nd */
  footStep(a.indexOf(g) < a.indexOf(c) ? -1 : 1);
}
function moveFoot(dt){
  var to = 0, now = performance.now();
  if (drag && drag.moved){
    to = clamp((drag.p[1] - drag.p0[1]) / 13, -1, 1);
    if (Math.abs(to) < .45) FY.done = false;                            /* let it come back before the next one, like the real ratchet */
    if (drag.blocked && (Math.abs(to) < .45 || pedalIn() > .5)) drag.blocked = false;
    if (Math.abs(to) > .92 && !FY.done && !drag.blocked){ if (footStep(Math.sign(to)) || (to < 0 ? FOOT.up(cur(), gearsOf()) : FOOT.down(cur())) === null) FY.done = true; else drag.blocked = true; }
    if (drag.blocked) to = Math.sign(to) * .45;
  } else { FY.done = false; if (now - FY.at < 130) to = FY.kick * (now - refusedAt < 350 ? .45 : 1); }
  FY.y += clamp(to - FY.y, -dt * 14, dt * 14);
}
function home(){
  if (isAuto()){ var s = S.auto ? S.autoSel : Math.sign(S.gear); return [axes()[s + 1], 17]; }
  var g = S.pendingGear !== null ? S.pendingGear : S.gear, q = SLOT[g]; return q ? [COL[q[0]], q[1] < 0 ? TOP : BOT] : [49, MID];
}
function posOf(e){
  var r = lv.getBoundingClientRect(), x, y; if (document.body.classList.contains("rot")){ x = (e.clientY - r.top) / r.height; y = 1 - (e.clientX - r.left) / r.width; } else { x = (e.clientX - r.left) / r.width; y = (e.clientY - r.top) / r.height; }
  return [clamp(x, 0, 1) * 98, clamp(y, 0, 1) * (isAuto() ? 34 : 68)];
}
function gearAt(x, y){ if (Math.abs(y - MID) < 8) return 0; var c = 0; COL.forEach(function(v, i){ if (Math.abs(v - x) < Math.abs(COL[c] - x)) c = i; }); return slotGear(c, y < MID ? -1 : 1); }
var cur = function(){ return S.pendingGear !== null ? S.pendingGear : S.gear; };
lv.addEventListener("pointerdown", function(e){ e.preventDefault(); if (drag) return; try{ lv.setPointerCapture(e.pointerId); }catch(x){} try{ initAudio(); }catch(x){} var p = posOf(e); drag = { id:e.pointerId, p0:p, p:p, moved:false, blocked:false, outAt:0 }; });
lv.addEventListener("pointermove", function(e){ if (!drag || e.pointerId !== drag.id) return; e.preventDefault(); drag.p = posOf(e); if (Math.hypot(drag.p[0] - drag.p0[0], drag.p[1] - drag.p0[1]) > 5) drag.moved = true; });
var drop = function(e){
  if (!drag || e.pointerId !== drag.id) return; var d = drag; drag = null; if (e.type === "pointercancel") return;
  if (foot()){ if (!d.moved) footTap(d.p[0], d.p[1]); return; }
  if (isAuto()){ var i = 0, A = axes(); A.forEach(function(v, k){ if (Math.abs(v - d.p[0]) < Math.abs(A[i] - d.p[0])) i = k; }); requestGear(i - 1); return; }
  if (!d.moved) requestGear(gearAt(d.p[0], d.p[1])); else if (Math.abs(K.y - MID) < 9 && cur() !== 0) requestGear(0);
};
lv.addEventListener("pointerup", drop); lv.addEventListener("pointercancel", drop); lv.addEventListener("contextmenu", function(e){ e.preventDefault(); });
function moveLever(dt){
  if (foot()) return moveFoot(dt); var to, sp = dt * 420, A = axes();
  if (drag && drag.moved && isAuto()){ K.x += (clamp(drag.p[0], A[onBike() ? 1 : 0], A[2]) - K.x) * .6; K.y = 17; return; }
  if (drag && drag.moved){
    var x = drag.p[0], y = drag.p[1], off = Math.abs(y - MID), near = function(v){ var c = 0; COL.forEach(function(q, i){ if (Math.abs(q - v) < Math.abs(COL[c] - v)) c = i; }); return c; };
    if (drag.col === undefined){ drag.col = near(K.x); drag.aim = drag.inGear = Math.abs(K.y - MID) >= 11; }
    if (Math.abs(x - COL[drag.col]) > (COL[1] - COL[0]) / 2 + 3) drag.col = near(x);
    drag.aim = off > (drag.aim ? 4 : 8);
    var want = COL[drag.col];
    if (Math.abs(K.y - MID) < 4){
      K.x += clamp((drag.aim ? want : clamp(x, COL[0], COL[COL.length - 1])) - K.x, -sp, sp);
      if (drag.aim && Math.abs(K.x - want) < 2){ K.x = want; K.y += clamp(y - K.y, -sp, sp); } else K.y = MID;
    } else { var c = near(K.x); K.x = COL[c]; K.y += clamp((c === drag.col ? y : MID) - K.y, -sp, sp); }
    K.y = clamp(K.y, TOP, BOT); if (K.y < MID && !slotGear(near(K.x), -1)) K.y = MID;
    if (drag.blocked){                                                  /* refused: it rests against the gate, and slips in if the clutch comes down */
      if (off < 8 || near(K.x) !== drag.col) drag.blocked = false;
      else if (drag.dry && pedalIn() > .5) drag.blocked = false;
      else { K.y = MID + Math.sign(y - MID) * 10; return; }
    }
    drag.inGear = Math.abs(K.y - MID) >= (drag.inGear ? 8 : 11);
    var g = drag.inGear ? gearAt(K.x, K.y) : 0;
    if (!g){ if (cur() !== 0){ drag.outAt = drag.outAt || performance.now(); if (performance.now() - drag.outAt > 380) requestGear(0); } }
    else { drag.outAt = 0; if (g !== cur()){ drag.dry = pedalIn() <= .5; requestGear(g); if (cur() !== g){ drag.blocked = true; drag.inGear = false; K.y = MID + Math.sign(K.y - MID) * 10; } } }
    return;
  }
  to = home(); if (isAuto()){ K.y = 17; K.x += clamp(to[0] - K.x, -sp, sp); return; }
  if (Math.abs(K.x - to[0]) > .5){ if (Math.abs(K.y - MID) > .5) K.y += clamp(MID - K.y, -sp, sp); else K.x += clamp(to[0] - K.x, -sp, sp); } else K.y += clamp(to[1] - K.y, -sp, sp);
}
var PLATE = { rubber:["#23262b","#2b2f35","#3b4048","#e9ecf1"], metal:["#5b626c","#656d78","#8a93a0","#f4f6fa"], chrome:["#8d949e","#a3aab4","#dfe3e8","#17191d"], gated:["#aab0b8","#bcc2ca","#eef1f4","#17191d"], wood:["#5a3518","#6b4220","#8f5c30","#f6e3c4"], carbon:["#15171a","#1f2226","#33373d","#e9ecf1"] };
var KNOB = { ball:["#23272f","#3e4653","#ffffff"], white:["#d9d4c6","#f6f3ea","#17191d"], eight:["#0d0e11","#2a2d33","#ffffff"], wood:["#6b3a17","#9a5c2a","#fff1d8"], metal:["#8a919b","#c9ced6","#17191d"], truck:["#1b1d21","#343941","#ffc82e"], tall:["#a81f16","#e0483a","#ffffff"] };
function drawLever(){
  var au = isAuto(), sp = spec(), n = au ? 0 : gearsOf(), h = au ? 34 : 68, id = S.bodyIdx + "/" + n + (onBike() ? "b" : "");
  if (lv._id !== id){ lv._id = id; if (n) setGate(n); if (!window.CONTROLS){ lv.width = 98; lv.height = h; } lever = ""; if (!S.auto && S.gear > gearsOf()) S.gear = gearsOf(); K.x = home()[0]; K.y = home()[1]; }
  var bad = performance.now() - refusedAt < 350, g = S.auto ? S.autoSel : cur(), k = [Math.round(K.x), Math.round(K.y), g, S.gear, bad, foot() && [Math.round(FY.y * 7), FOOT.up(g, n)]].join(); if (k === lever) return; lever = k;
  var light = GAUGES.kindOf((BODIES[S.bodyIdx] || {}).style, (BODIES[S.bodyIdx] || {}).like, eng().electric).P.light;
  if (foot() && window.CONTROLS){ CONTROLS.wear({ sp:sp, tint:light }); FOOT.draw(lv, lc, { style:BODIES[S.bodyIdx].style, n:n, g:g, up:FOOT.up(g, n), down:FOOT.down(g), y:FY.y, bad:bad }); return; }
  if (window.CONTROLS){ CONTROLS.lever(lv, lc, { auto:au, id:id, sp:sp, tint:light, g:g, x:K.x, y:K.y, bad:bad, ax:axes(), bike:onBike(), col:COL, slot:SLOT, top:TOP, mid:MID, bot:BOT }); return; }   /* the art is in 96k-controls.html */
  var c = lc, pl = PLATE[sp[2]], kn = KNOB[sp[3]], hi = parseInt(pl[0].slice(1, 3), 16) > 128, i, x, y;      /* a light plate */
  c.clearRect(0, 0, 98, h); c.fillStyle = "#07080b"; c.fillRect(1, 0, 96, h); c.fillRect(0, 1, 98, h - 2); c.fillStyle = pl[0]; c.fillRect(1, 1, 96, h - 2); c.fillStyle = pl[1];
  if (sp[2] === "carbon"){ for (y = 1; y < h - 1; y += 2) for (x = 1 + (y >> 1) % 2 * 2; x < 97; x += 4) c.fillRect(x, y, 2, 2); }
  else if (sp[2] === "wood"){ for (y = 3; y < h - 2; y += 4) for (x = 1; x < 97; x++) c.fillRect(x, y + Math.round(Math.sin(x * .09 + y) * 1.4), 1, 1); }
  else if (sp[2] === "rubber"){ for (y = 4; y < h - 2; y += 4) for (x = 4; x < 95; x += 4) c.fillRect(x, y, 1, 1); }
  else for (y = 3; y < h - 2; y += 3) c.fillRect(1, y, 96, 1);
  c.fillStyle = pl[2]; c.fillRect(2, 1, 94, 1);
  [[3, 3], [93, 3], [3, h - 5], [93, h - 5]].forEach(function(q){ c.fillStyle = "#12151a"; c.fillRect(q[0], q[1], 2, 2); c.fillStyle = "#8a93a0"; c.fillRect(q[0], q[1], 1, 1); });
  var lab = function(t, x, y, on2){ c.fillStyle = hi ? "#e8ebef" : "#0b0d10"; text5(c, t, x - 1, y + 1, 1); c.fillStyle = on2 ? (hi ? "#c01f14" : "#ffc82e") : pl[3]; text5(c, t, x - 2, y, 1); };
  if (au){
    var RND = ["R", "N", "D"];
    if (sp[4] === "buttons"){ RND.forEach(function(t, i){ var o = g === i - 1, x = AX[i]; c.fillStyle = "#07080b"; c.fillRect(x - 13, 5, 27, 24); c.fillStyle = o ? "#ffc82e" : "#2a2f37"; c.fillRect(x - 12, 6, 25, 22 - (o ? 0 : 2)); c.fillStyle = o ? "#ffe58a" : "#454c57"; c.fillRect(x - 12, 6, 25, 1); c.fillStyle = o ? "#191400" : "#e9ecf1"; text5(c, t, x - 4, 10, 2); }); return; }
    if (sp[4] === "dial"){ RND.forEach(function(t, i){ lab(t, [14, 49, 84][i], i === 1 ? 2 : 14, g === i - 1); }); var a = (K.x - 49) / 31 * .95 - Math.PI / 2; c.fillStyle = "#07080b"; disc(c, 49, 21, 11); c.fillStyle = "#8a919b"; disc(c, 49, 21, 10); c.fillStyle = "#2a2f37"; disc(c, 49, 21, 8); c.fillStyle = "#ffc82e"; line(c, 49 + Math.cos(a) * 3, 21 + Math.sin(a) * 3, 49 + Math.cos(a) * 8, 21 + Math.sin(a) * 8, 2); return; }
    c.fillStyle = "#07080b"; c.fillRect(AX[0] - 4, 15, AX[2] - AX[0] + 8, 5); c.fillStyle = "#14171c"; c.fillRect(AX[0] - 3, 16, AX[2] - AX[0] + 6, 3);
    RND.forEach(function(t, i){ lab(t, AX[i], 25, g === i - 1); });
    x = Math.round(K.x); c.fillStyle = "#07080b"; c.fillRect(x - 9, 3, 19, 19); c.fillStyle = kn[0]; c.fillRect(x - 8, 4, 17, 17); c.fillStyle = kn[1]; c.fillRect(x - 8, 4, 17, 4); c.fillStyle = kn[2]; c.fillRect(x - 5, 12, 11, 3); return;
  }
  var slots = function(o, col){ c.fillStyle = col; COL.forEach(function(x, i){ var a = slotGear(i, -1) ? TOP : MID, b = slotGear(i, 1) ? BOT : MID; c.fillRect(x - 2 - o, a - 2 - o, 5 + o * 2, b - a + 5 + o * 2); }); c.fillRect(COL[0] - 2 - o, MID - 2 - o, COL[COL.length - 1] - COL[0] + 5 + o * 2, 5 + o * 2); };
  if (hi) slots(2, pl[2]); slots(1, "#07080b"); slots(0, "#171a20");
  for (var s in SLOT) lab(s === "-1" ? "R" : s, COL[SLOT[s][0]], SLOT[s][1] < 0 ? 5 : 57, g === +s);
  x = Math.round(K.x); y = Math.round(K.y); var rd = sp[3] === "truck" ? 11 : sp[3] === "tall" ? 7 : 9;
  c.fillStyle = "rgba(0,0,0,.5)"; disc(c, x + 1, y + 3, rd); c.fillStyle = "#07080b"; disc(c, x, y, rd); c.fillStyle = bad ? "#c22c20" : kn[0]; disc(c, x, y, rd - 1); c.fillStyle = bad ? "#ef5a4c" : kn[1]; disc(c, x - 1, y - 2, rd - 4);
  if (sp[3] === "eight"){ c.fillStyle = "#ffffff"; disc(c, x, y, 5); }
  c.fillStyle = "#ffffff"; c.fillRect(x - rd + 4, y - rd + 4, 2, 1); c.fillStyle = sp[3] === "eight" ? "#0d0e11" : kn[2]; text5(c, g < 0 ? "R" : g === 0 ? "N" : g, x - 2, y - 3, 1);
}

function size(){
  var b = document.body, dpr = window.devicePixelRatio || 1, vw = b.classList.contains("rot") ? innerHeight : innerWidth, vh = b.classList.contains("rot") ? innerWidth : innerHeight;
  var k = b.classList.contains("hud-large") ? 1.7 : b.classList.contains("hud-normal") ? 1.6 : 1.5;
  k = Math.min(k * .4, vw > vh ? (vw - 2 * 278) / GAUGES.W : (vw - 16) / GAUGES.W, vh * .29 / GAUGES.H); var n = k * dpr, near = Math.round(n); if (near && Math.abs(n - near) / near < .09) k = near / dpr;
  cv.style.width = GAUGES.W * k + "px"; cv.style.height = GAUGES.H * k + "px"; cv.style.imageRendering = k * dpr % 1 ? "auto" : "pixelated"; cv.dataset.h = gauges.h * k; document.documentElement.style.setProperty("--rl-h", (b.classList.contains("rl-cock") ? 0 : Math.round(gauges.h * k)) + "px");
}
function apply(){
  var c = document.body.classList; c.toggle("realism", on); c.toggle("rl-seq", on && pads()); if (on && S.gear > gearsOf()) S.gear = gearsOf(); size(); lever = ""; refreshGearUI(); sync(); keep(); if (window.__box && window.__realism) __box.fit();
}
var row = document.createElement("div");
row.innerHTML = '<div class="ui-setting"><div class="lab"><b>Realistic driving</b><span>Real dials, a gear lever, and an engine that can stall. Off brings back the simple dash and shifting.</span></div><button class="ui-btn" id="rlOn"></button></div>' +
  '<div class="ui-setting" id="rlHow"><div class="lab"><b>Manual shifting</b><span>By car: each car has its own gearbox, automatic or manual. Lever: you shift every car yourself, clutch in, move it, clutch out. Paddles: no clutch once you are moving.</span></div><button class="ui-btn" id="rlPad"></button></div>';
var sheet = document.querySelector("#uiSettings .ui-sheet"), first = sheet && sheet.querySelector("h3"); if (first) first.parentNode.insertBefore(row, first); else if (sheet) sheet.appendChild(row);
function sync(){ $("rlOn").textContent = on ? "On" : "Off"; $("rlOn").setAttribute("aria-pressed", String(on)); $("rlPad").textContent = ({ car:"By car", lever:"Lever", paddles:"Paddles" })[pick]; $("rlHow").style.display = on ? "" : "none"; }
$("rlOn").addEventListener("click", function(){ on = !on; apply(); }); $("rlPad").addEventListener("click", function(){ pick = { car:"lever", lever:"paddles", paddles:"car" }[pick] || "car"; apply(); });
document.querySelectorAll("[data-hudsize]").forEach(function(b){ b.addEventListener("click", function(){ setTimeout(size, 0); }); });
addEventListener("resize", size); new MutationObserver(size).observe(document.body, { attributes:true, attributeFilter:["class"] });
var fT = 0;
(function frame(now){
  requestAnimationFrame(frame); now = now || 0; var dt = clamp((now - fT) / 1000, 0, .05); fT = now;
  var dials = on && S.gaugeStyle !== "minimal"; if (document.body.classList.contains("rl-dials") !== dials) document.body.classList.toggle("rl-dials", dials);
  var seated = false; if (document.body.classList.contains("rl-cock") !== seated) document.body.classList.toggle("rl-cock", seated);
  var seq = on && pads(); if (document.body.classList.contains("rl-seq") !== seq) document.body.classList.toggle("rl-seq", seq);
  if (!on || document.body.classList.contains("ui-home")) return;
  if (dials) drawDash(now); if (seated) drawSeat(); if (!pads() || isAuto()){ moveLever(dt); drawLever(); }
})();
apply();
window.carGears = function(){ return on ? gearsOf() : 6; }; window.carShift = function(){ return on ? .6 * BOXES.time(spec()[8]) : 1; };
setTimeout(function(){ if (window.__box) __box.fit(); }, 0);
window.__realism = { dials:gauges, set:function(v){ on = v; apply(); }, paddles:function(v){ pick = v === "car" ? v : v ? "paddles" : "lever"; apply(); }, CAR:CAR, gears:gearsOf, redraw:function(){ lever = ""; }, isOn:function(){ return on; }, pick:function(){ return pick; }, K:K, spin:spin };
})();
