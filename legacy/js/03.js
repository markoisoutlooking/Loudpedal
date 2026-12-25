
/* =====================================================================
   PERFORMANCE PARTS AND TUNING, per car. S.carTune[bodyIdx] =
   { own:{part:stage}, fit:{part:stage}, tires:{set:1}, set:{setting:value}, eng, drv }
   fitTune() turns that into the numbers the physics reads: S.mod, TUNE and the
   older S fields (tireSet, turboSize, weightStage...). The screens for it are
   in 96b-performance.html.
   ===================================================================== */
(function(){
"use strict";
/* stage i of a list is values[i], stage 0 is the standard part */
var PARTS = {
  ecu:   { name:"Engine computer", cost:[900,2400,5200], hp:1, stages:["Street map","Sport map and injectors","Race computer"], note:"More power everywhere, a higher speed limiter, and more room to tune boost and timing." },
  air:   { name:"Air intake", cost:[350,1500], hp:1, stages:["Cone filter, metal plenum","Throttle body per cylinder"], note:"Lets the engine breathe. Helps most at high revs." },
  exh:   { name:"Exhaust headers", cost:[500,1800], hp:1, stages:["Steel headers","Titanium race headers"], note:"Gets burnt gas out faster. Helps most in the middle of the revs." },
  cams:  { name:"Camshafts", cost:[800,2100], hp:1, stages:["Street cams","Race cams"], note:"More power at the top, a little less down low. Unlocks cam timing." },
  forged:{ name:"Forged pistons and rods", cost:[1800,4200], hp:1, stages:["Forged set","Race set, balanced crank"], note:"Raises the red line, and lets you run more boost and timing." },
  kit:   { name:"Turbo kit", cost:[3200,6400], hp:1, stages:["Low boost kit","High boost kit"], note:"Puts a turbo on an engine that came without one. Hear it spool and blow off." },
  turbo: { name:"Turbo", cost:[900,1400], hp:1, pick:1, stages:["Small, spools fast","Big, more top end and lag"], note:"Small wakes up early. Big hits harder at high revs, but you wait for it." },
  cool:  { name:"Cooling", cost:[800,1500], stages:["Bigger intercooler","Race radiator and oil cooler"], note:"Keeps power when the engine works hard, and stops it overheating." },
  e85:   { name:"Race fuel tune", cost:[700], hp:1, stages:["E85 fuel"], note:"5.5% more power. Pops more on lift-off." },
  meth:  { name:"Meth injection", cost:[1100], hp:1, stages:["Injection kit"], note:"Cools the intake for extra power until its tank is empty. Switch it on in More." },
  nos:   { name:"Nitrous", cost:[1200,2600,4800], stages:["Small shot","Medium shot","Big shot"], note:"Adds an N2O button while you drive. Hold it with the gas down, or tap it once to leave it on. It refills slowly by itself." },
  box:   { name:"Gearbox", cost:[800,1900,4200], stages:["Short shifter","Sport gearbox","Race gearbox"], note:"Faster shifts. Each stage also lets you change the gearing more." },
  clutch:{ name:"Clutch and flywheel", cost:[600,1500], stages:["Sport clutch, light flywheel","Race clutch, lightest flywheel"], note:"The engine revs up quicker and the clutch wears more slowly." },
  diff:  { name:"Limited-slip diff", cost:[1100,2600], stages:["Sport diff","Adjustable race diff"], note:"Puts power down with less wheelspin and holds a slide better." },
  cal:   { name:"Calipers", cost:[800,1800,3200], stages:["Sport calipers","Race calipers","Monoblock calipers"], note:"More pistons squeeze harder and more evenly, so the car stops shorter. You can see them through the wheels." },
  disc:  { name:"Brake discs", cost:[900,1400,2400], stages:["Drilled, vented","Big slotted","Carbon ceramic"], note:"Bigger discs soak up more heat before they glow. Carbon ceramic glows brightest and still bites." },
  pads:  { name:"Brake pads", cost:[600,1100], stages:["Sport pads","Race pads"], note:"Bite harder and take more heat before they fade. Race pads work best once they are warm." },
  duct:  { name:"Brake cooling", cost:[600], stages:["Air ducts"], note:"Blows air on the discs, so they cool about twice as fast while you drive." },
  susp:  { name:"Suspension", cost:[700,1700,3800], stages:["Sport springs","Coilovers","Race suspension"], note:"Quicker steering, more corner grip and less body roll." },
  aero:  { name:"Downforce kit", cost:[900,2200,4600], stages:["Street kit","Sport kit","Race kit"], note:"More grip the faster you go. Costs some top speed." },
  weight:{ name:"Weight reduction", cost:[1000,1000,1000], stages:["Seats and trim out","Light panels and glass","Carbon everything"], note:"Each stage takes 4.5% off the weight. Helps everything." },
  cage:  { name:"Roll cage and harness", cost:[1300], stages:["Welded cage"], note:"Less crash damage. Adds a little weight." }
};
var TIRES = {
  street: { name:"Street", cost:0, note:"Fine for everything, best at nothing." },
  sport:  { name:"Sport", cost:600, note:"10% more dry grip." },
  slick:  { name:"Slick", cost:900, note:"16% more dry grip. Terrible in rain and snow." },
  rain:   { name:"Rain", cost:550, note:"24% more grip in rain and storms." },
  winter: { name:"Winter", cost:500, note:"Real grip on snow." },
  offroad:{ name:"Off-road", cost:550, note:"Much more grip on dirt and rally roads." }
};
/* lim(f) gives [min,max] for the fitted parts; def is the standard value */
var pm = function(d, list){ return function(f, k){ var v = list[Math.min(f[k] || 0, list.length - 1)]; return [d - v, d + v]; }; };
var by = function(part, fn){ return function(f){ return fn(f, part); }; };
var SET = {
  boost:  { name:"Boost", part:"ecu", def:100, unit:"%", lim:function(f){ return [70, [100,112,125,140][f.ecu || 0] + 8 * (f.forged || 0)]; } },
  timing: { name:"Ignition timing", part:"ecu", def:0, unit:"°", lim:function(f){ return [-4, [2,4,6,8][f.ecu || 0] + (f.forged || 0)]; } },
  mix:    { name:"Fuel mix", part:"", def:100, unit:"%", lim:function(){ return [85, 115]; } },
  cam:    { name:"Cam timing", part:"cams", def:0, unit:"°", need:"cams", lim:function(){ return [-10, 10]; } },
  rev:    { name:"Rev limit", part:"", def:100, unit:"%", lim:function(){ return [80, 100]; } },
  shot:   { name:"Nitrous shot", part:"nos", def:50, unit:"", need:"nos", lim:function(){ return [0, 100]; } },
  launch: { name:"Launch revs", part:"", def:52, unit:"%", lim:function(){ return [25, 85]; } },
  final:  { name:"Final drive", part:"box", def:100, unit:"%", lim:by("box", pm(100, [6,12,20,25])) },
  spacing:{ name:"Gear spacing", part:"box", def:100, unit:"%", lim:by("box", pm(100, [0,4,8,12])) },
  psi:    { name:"Tire pressure", part:"", def:32, unit:" psi", lim:function(){ return [22, 42]; } },
  stiff:  { name:"Spring stiffness", part:"susp", def:50, unit:"%", lim:by("susp", pm(50, [10,25,40,50])) },
  height: { name:"Suspension height", part:"susp", def:50, unit:"%", lim:by("susp", pm(50, [10,25,40,50])) },
  bal:    { name:"Anti-roll balance", part:"susp", def:0, unit:"", lim:by("susp", pm(0, [0,20,35,50])) },
  wing:   { name:"Downforce", part:"aero", def:40, unit:"%", lim:function(f){ return [[20,10,0,0][f.aero || 0], [60,75,90,100][f.aero || 0]]; } },
  bias:   { name:"Brake balance", part:"cal", def:58, unit:"% front", lim:by("cal", pm(58, [0,4,8,12])) },
  lock:   { name:"Diff lock", part:"diff", def:50, unit:"%", need:"diff", lim:by("diff", pm(50, [0,20,50])) }
};
for (var gi = 1; gi <= 6; gi++) SET["g" + gi] = { name:"Gear " + gi, part:"box", def:100, unit:"%", lim:by("box", pm(100, [0,0,0,15])) };

var PRESETS = [
  { id:"std", name:"Standard", note:"Every setting back to normal.", set:{} },
  { id:"grip", name:"Corners", note:"Stiff, low, lots of downforce.", set:{ stiff:78, height:22, wing:85, psi:33, bal:8, lock:55, bias:57, final:104, boost:108 } },
  { id:"drag", name:"Drag strip", note:"Hard launch, short gears, soft tires.", set:{ boost:140, timing:6, final:110, psi:27, stiff:35, wing:10, lock:90, launch:60, shot:85 } },
  { id:"top", name:"Top speed", note:"Long gears, low and slippery.", set:{ boost:140, timing:5, final:88, wing:0, height:15, psi:35, shot:15 } },
  { id:"drift", name:"Drift", note:"Loose tail, locked diff, easy slides.", set:{ bal:45, lock:100, bias:48, psi:36, stiff:70, wing:20, final:108, boost:115 } },
  { id:"rally", name:"Dirt and snow", note:"Soft, tall, low tire pressure.", set:{ stiff:20, height:85, psi:26, bal:15, lock:65, wing:45, final:106 } }
];

/* ---------- a car's record ---------- */
var guest = null, cur = -1, last = null;                 /* guest: a car on a test drive, always standard and never saved */
function blank(){ return { own:{}, fit:{}, tires:{ street:1 }, tire:"street", set:{} }; }
function rec(i){
  if (!bodyOwned(i)){ if (!guest || guest.i !== i) guest = { i:i, t:blank() }; return guest.t; }
  if (!S.carTune) S.carTune = {};
  var t = S.carTune[i];
  if (!t || typeof t !== "object") t = S.carTune[i] = blank();
  ["own","fit","set"].forEach(function(k){ if (!t[k] || typeof t[k] !== "object") t[k] = {}; });
  if (!t.tires) t.tires = { street:1 };
  if (t.own.brake || t.fit.brake) splitBrakes(t);
  if (!TIRES[t.tire] || !t.tires[t.tire]) t.tire = "street";
  return t;
}
/* brakes used to be one part with three stages. Now they are four parts: what was paid for becomes at least as good */
var OLD_BRAKES = [{}, { pads:1 }, { pads:1, disc:1, duct:1 }, { pads:1, disc:3, duct:1 }];
function splitBrakes(t){
  ["own","fit"].forEach(function(k){ var o = OLD_BRAKES[clamp(t[k].brake | 0, 0, 3)]; Object.keys(o).forEach(function(p){ t[k][p] = Math.max(t[k][p] || 0, o[p]); }); delete t[k].brake; });
  if ((t.fit.disc || 0) > (t.own.disc || 0)) t.fit.disc = t.own.disc || 0;
  if (t.set && typeof t.set.bias === "number" && !t.own.cal) delete t.set.bias;
}
function now(){ return rec(S.bodyIdx); }
function range(t, k){ return SET[k].lim(t.fit, SET[k].part); }
function val(t, k){ var r = range(t, k), v = t.set[k]; return clamp(typeof v === "number" && isFinite(v) ? v : SET[k].def, r[0], r[1]); }

/* prices follow the kind of car */
function price(part, stage, i){
  var b = BODIES[i === undefined ? S.bodyIdx : i], k = { Exotic:3, Special:1.5, Sport:1.5 }[b.tier] || 1;
  var c = part === "tire" ? TIRES[stage].cost : PARTS[part].cost[stage - 1];
  return Math.round(c * k / 10) * 10;
}
function partsBack(i){
  if (!bodyOwned(i)) return 0;
  var t = rec(i), sum = 0;
  Object.keys(PARTS).forEach(function(p){ if (PARTS[p].pick){ [1,2].forEach(function(n){ if (t.own[p] & n) sum += price(p, n, i); }); return; }
    for (var n = 1; n <= (t.own[p] || 0); n++) sum += price(p, n, i); });
  Object.keys(t.tires).forEach(function(s){ if (TIRES[s]) sum += price("tire", s, i); });
  return Math.round(sum * 0.5);
}
/* turbo is a choice of two (bit 1 small, bit 2 big); the rest are stages that build on each other */
function owns(t, p, n){ return n === 0 || (PARTS[p].pick ? !!((t.own[p] || 0) & n) : (t.own[p] || 0) >= n); }
function useful(p){
  var E = eng();
  if (p === "turbo") return !!E.turbo && E.id !== "scv8";
  if (p === "kit") return !E.electric && !ENGINES[S.engIdx].turbo;
  if (["e85","meth","air","exh","cams","forged"].indexOf(p) >= 0) return !E.electric;
  return true;
}
function usefulSet(k, t){
  var E = eng();
  if (k === "boost") return !!E.turbo;
  if (k === "timing" || k === "mix" || k === "rev") return !E.electric;
  if (k === "cam" && E.electric) return false;
  return !SET[k].need || !!t.fit[SET[k].need];
}

/* ---------- parts + settings -> the numbers the physics uses ---------- */
function fitTune(t){
  var f = t.fit, V = function(k){ return val(t, k); }, L = function(p, a){ return a[Math.min(f[p] || 0, a.length - 1)]; };
  var ev = eng().electric, M = S.mod, st = (V("stiff") - 50) / 50, h = (V("height") - 50) / 50, psi = V("psi") - 32,
      b = (V("bias") - 58) / 12, lk = f.diff ? (V("lock") - 50) / 50 : 0, shot = V("shot") / 100, tim = ev ? 0 : V("timing"), mix = ev ? 100 : V("mix");
  S.tireSet = t.tire; S.tirePressure = V("psi"); S.suspStiff = Math.max(0.01, V("stiff") / 100); S.suspHeight = V("height") / 100; S.aeroAngle = V("wing") / 100;
  S.turboSize = f.turbo === 1 ? 0 : f.turbo === 2 ? 2 : 1; S.intercooler = !!f.cool; S.e85 = !!f.e85 && !ev; S.methKit = !!f.meth; if (!f.meth || ev) S.methOn = false;
  S.weightStage = f.weight || 0; S.rollCage = !!f.cage; S.harness = !!f.cage;
  S.tuneTiming = tim; S.tuneMix = mix; S.launchRpmFrac = V("launch") / 100; S.dynoBoostF = 1;
  TUNE.final = V("final") / 100; TUNE.spacing = V("spacing") / 100; TUNE.boost = V("boost") / 100; TUNE.grip = 1;
  for (var g = 1; g <= 6; g++) TUNE.gears[g] = V("g" + g) / 100;
  var e = { air:L("air", [0, .022, .045]), exh:L("exh", [0, .025, .05]), cam:L("cams", [0, .07, .14]), camMid:.55 + V("cam") * .012, red:L("forged", [1, 1.04, 1.08]) * V("rev") / 100, kit:f.kit || 0 };
  e.key = [e.air, e.exh, e.cam, e.cam ? e.camMid.toFixed(3) : 0, e.red.toFixed(3), e.kit].join("|"); S.engFit = e.key === "0|0|0|0|1.000|0" ? null : e;
  M.power = L("ecu", [1, 1.07, 1.15, 1.26]); M.vmax = Math.max(L("ecu", [92, 98, 106, 116]), (BODIES[S.bodyIdx] || {}).tier === "Exotic" ? 118 : 0);      /* the factory limiter; the fastest cars leave without one */
  M.inertia = L("clutch", [1, 0.84, 0.68]); M.clutch = L("clutch", [1, 0.55, 0.25]);
  M.shift = L("box", [1, 0.78, 0.58, 0.38]);
  M.brake = L("cal", [1, 1.07, 1.14, 1.21]) * L("pads", [1, 1.06, 1.13]) * L("disc", [1, 1.02, 1.05, 1.07]); M.fade = L("pads", [0, 90, 210]) + L("disc", [0, 25, 60, 190]) + L("cal", [0, 10, 25, 40]);
  M.discMass = L("disc", [1, 1.18, 1.5, 1.12]); M.brakeAir = L("disc", [1, 1.2, 1.3, 1.45]) * (f.duct ? 1.9 : 1); M.feel = L("cal", [0, .03, .055, .08]) + L("pads", [0, .01, .02]); M.racePads = f.pads === 2; M.bias = b * .13;
  M.cool = L("cool", [0, 4, 10]); M.heat = Math.max(0, tim) * 1.2 + Math.max(0, 100 - mix) * 0.5 + Math.max(0, V("boost") - 100) * 0.18;
  M.trac = L("diff", [1, 1.05, 1.10]) * (1 + lk * 0.05) * (1 - psi * 0.008) * (1 - st * 0.05);
  M.lat = L("susp", [1, 1.04, 1.08, 1.13]) * (1 + st * 0.03);
  M.turn = L("susp", [1, 1.05, 1.10, 1.16]) * (1 - lk * 0.05) * (1 - h * 0.03);
  M.resp = L("susp", [1, 1.06, 1.13, 1.22]) * (1 + st * 0.16) * (1 + psi * 0.012);
  M.roll = L("susp", [1, 0.88, 0.74, 0.60]) * (1 + h * 0.18);
  M.bal = V("bal") / 50; M.trail = 1 - b * 0.8; M.diff = L("diff", [1, 1.08, 1.15]) * (1 + lk * 0.40);
  M.aero = L("aero", [1, 1.5, 2.1, 2.8]); M.aeroDrag = L("aero", [1, 1.8, 2.8, 4]); M.drag = 1 + h * 0.04 + psi * -0.002;
  M.road = 1 - h * 0.03; M.rough = 1 + h * 0.09 - st * 0.08 - psi * 0.006;
  M.nos = f.nos ? 1 + L("nos", [0, 0.20, 0.32, 0.48]) * (0.6 + 0.8 * shot) : 1; M.nosUse = 100 / (L("nos", [5, 5, 6, 7]) * (1.5 - shot));
}
function gifts(){ return { tireSet:S.tireSet, turboSize:S.turboSize, intercooler:S.intercooler, methKit:S.methKit, e85:S.e85, weightStage:S.weightStage, rollCage:S.rollCage }; }
/* a part won at an auction, found in a barn or handed out by the debug menu
   is set straight on S: put it on this car's list */
function absorb(){
  if (!last || cur !== S.bodyIdx) return;
  var g = gifts(), t = now(), hit = false;
  var give = function(p, n){ t.own[p] = PARTS[p].pick ? (t.own[p] || 0) | n : Math.max(t.own[p] || 0, n); t.fit[p] = n; hit = true; };
  if (g.tireSet !== last.tireSet && TIRES[g.tireSet]){ t.tires[g.tireSet] = 1; t.tire = g.tireSet; hit = true; }
  if (g.turboSize !== last.turboSize && g.turboSize !== 1) give("turbo", g.turboSize === 0 ? 1 : 2);
  if (g.intercooler && !last.intercooler) give("cool", 1);
  if (g.methKit && !last.methKit) give("meth", 1);
  if (g.e85 && !last.e85 && !eng().electric) give("e85", 1);
  if (g.weightStage > last.weightStage) give("weight", Math.min(3, g.weightStage));
  if (g.rollCage && !last.rollCage) give("cage", 1);
  if (hit) apply();
}
function apply(){
  fitTune(now()); cur = S.bodyIdx; last = gifts();
  document.body.classList.toggle("has-nos", S.mod.nos > 1); if (!(S.mod.nos > 1)) S.nosHeld = false;
}
/* saves from before parts were per car: every car you own keeps what you had bought */
function migrate(){
  var g = gifts(), t0 = blank();
  if (TIRES[g.tireSet]){ t0.tires[g.tireSet] = 1; t0.tire = g.tireSet; }
  if (g.turboSize === 0 || g.turboSize === 2) t0.own.turbo = t0.fit.turbo = g.turboSize || 1;
  [["cool", g.intercooler], ["meth", g.methKit], ["e85", g.e85], ["cage", g.rollCage], ["weight", clamp(g.weightStage | 0, 0, 3)]].forEach(function(x){ if (x[1]) t0.own[x[0]] = t0.fit[x[0]] = +x[1]; });
  [["psi", S.tirePressure], ["stiff", S.suspStiff * 100], ["height", S.suspHeight * 100], ["wing", S.aeroAngle * 100], ["launch", S.launchRpmFrac * 100]].forEach(function(x){
    var k = x[0], v = Math.round(x[1]), p = SET[k].part; if (!isFinite(v) || v === SET[k].def) return; t0.set[k] = v;
    if (p) for (var n = 0; n <= 3; n++){ var f = {}; f[p] = n; var r = SET[k].lim(f, p); if (v >= r[0] && v <= r[1]){ if (n > (t0.own[p] || 0)) t0.own[p] = t0.fit[p] = n; break; } }
  });
  S.carTune = {};
  Object.keys(S.ownedBodies).forEach(function(i){ S.carTune[i] = JSON.parse(JSON.stringify(t0)); });
}
function sync(){                                          /* keep the record in step with what is on the car */
  if (S.replayActive || cur !== S.bodyIdx || !last) return;
  absorb(); var t = now(); t.eng = eng().id; t.drv = S.drivetrain;
}
var baseEquip = window.equipBody;
window.equipBody = function(i, quiet){
  if (last) sync(); else if (!S.carTune || !Object.keys(S.carTune).length) migrate();
  var prev = S.bodyIdx; guest = null;
  baseEquip(i, quiet);
  if (S.carTune && prev !== i && !bodyOwned(prev)) delete S.carTune[prev];
  /* saves from before cars came with their own engine: swap out the two starter engines, keep any the player bought */
  if (!S.engFactory){ S.engFactory = true; Object.keys(S.ownedBodies).forEach(function(k){ var o = rec(+k); if (!o.eng || o.eng === "i4t" || o.eng === "dsl") o.eng = factoryEngine(+k); }); }
  /* saves from before some cars changed engine: the old one stays in the car and is the player's to keep */
  if (!S.engSecond){ S.engSecond = true; Object.keys(S.ownedBodies).forEach(function(k){ var was = OLD_ENGINE[(BODIES[k] || {}).name], o = rec(+k); if (was && (!o.eng || o.eng === was)){ o.eng = was; S.ownedEngines[was] = true; } }); }
  var t = now(), want = t.eng && engineOk(t.eng) ? t.eng : factoryEngine(i), e = ENGINES.findIndex(function(x){ return x.id === want; });
  if (t.drv && t.drv !== S.drivetrain){ S.drivetrain = t.drv; document.querySelectorAll("[data-drivetrain]").forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset.drivetrain === t.drv)); }); }
  apply();
  if (e >= 0 && e !== S.engIdx){ selectEngine(e); if (!quiet) say(BODIES[i].name + " with its " + eng().name + "."); }
  try{ refreshSpecs(); }catch(x){}
};
try{ if (!localStorage.getItem("carsim.save.v1")) S.engFactory = S.engSecond = true; }catch(x){ S.engFactory = S.engSecond = true; }
var baseEngine = onEngineChanged;
onEngineChanged = function(){ baseEngine(); if (last && cur === S.bodyIdx){ absorb(); apply(); } };

/* ---------- what the car can do, worked out from the same numbers the physics uses ---------- */
var KEYS = ["loadF","loadR","shiftW","absOn","engFit","tireSet","tirePressure","suspStiff","suspHeight","aeroAngle","turboSize","intercooler","e85","methKit","methOn","weightStage","rollCage","harness","tuneTiming","tuneMix","launchRpmFrac","dynoBoostF",
  "cond","mode","speed","tireTemp","tireWear","flatTire","spikeDamage","hydro","launchTimer","airborne","fuel","damage","engDmg","chargeTemp","plugFoul","valveFloat","dirtLevel","topDown"];
function sandbox(t, fn){
  var car = CARS.now(), shape = Object.assign({}, car);      /* the car's record as it is: which part is worn and which side is dented must come back unchanged */
  var keep = {}, mod = Object.assign({}, S.mod), tn = Object.assign({}, TUNE, { gears:TUNE.gears.slice() }), db = Object.assign({}, DBG);
  KEYS.forEach(function(k){ keep[k] = S[k]; });
  try{
    fitTune(t);
    Object.assign(S, { absOn:true, shiftW:0, loadF:0, loadR:0, cond:"day", mode:"drive", speed:0, tireTemp:70, tireWear:0, flatTire:false, spikeDamage:0, hydro:0, launchTimer:0, airborne:false, fuel:100, damage:0, engDmg:0, chargeTemp:40, plugFoul:0, valveFloat:0, dirtLevel:0, topDown:false, methOn:false });
    DBG.grip = DBG.power = DBG.brake = 1;
    return fn();
  } finally { KEYS.forEach(function(k){ S[k] = keep[k]; }); Object.assign(car, shape); Object.assign(S.mod, mod); Object.assign(TUNE, tn); Object.assign(DBG, db); }
}
function boostF(E, boost){ return E.turbo ? 1 - E.turbo.share * 0.55 * (1 - clamp(boost / E.turbo.maxBoost, 0, 1.6)) : 1; }
function boostAt(E, rpm){                                 /* full gas, settled */
  var T = E.turbo; if (!T) return 0;
  if (E.id === "scv8") return T.maxBoost * TUNE.boost * clamp(rpm / 2600, 0.25, 1);
  return T.maxBoost * TUNE.boost * clamp((rpm - T.spoolStart) / (T.spoolFull - T.spoolStart), 0, 1) * (S.turboSize === 2 ? 1.22 : S.turboSize === 0 ? 0.88 : 1) * clamp(0.35 + clamp(rpm / E.redline, 0, 1.1) * 1.38, 0.35, 1.12);
}
function pullAt(E, rpm, boost){
  return torqueAt(E, Math.max(rpm, 500)) * boostF(E, boost) * powerFactor() * (E.id === "i4t" && rpm > 5200 ? 1.085 : E.id === "flat6" && rpm > 6200 ? 1.05 : 1);
}
function curve(t){
  return sandbox(t || now(), function(){ var E = eng(), o = []; for (var i = 0; i <= 40; i++){ var r = Math.max(600, E.redline * i / 40), n = pullAt(E, r, boostAt(E, r)); o.push([r, n, n * r / 9549 * 1.341]); } return o; });
}
var count = function(){ return window.carGears ? carGears() : 6; };       /* some cars have 4 or 5, electric ones 1 */
function gearSpeeds(t){ return sandbox(t || now(), function(){ var o = [0]; S.speed = 60; for (var g = 1; g <= count(); g++) o.push(eng().redline * 2 * Math.PI / 60 * WHEEL_R / effRatio(g)); return o; }); }
function stats(t){
  return sandbox(t || now(), function(){
    var E = eng(), m = effMass(), cd = 0.5 * 1.225 * effCdA(), roll = 0.011 * m * 9.81, lift = CHASSIS.spec(S.bodyIdx).lift, shift = 0;
    var top = count(), slow = window.carShift ? carShift() : 1, v = 0, x = 0, g = 1, dt = 1 / 60, wait = 0, boost = 0, t60 = 0, q = 0, since = 9, load = 0, ct = 32, hp = 0, k = 9.5493 / WHEEL_R;
    for (var n = 0; n < 60 * 60; n++){
      S.speed = v; var R = effRatio(g), wr = v * k * R, rpm = Math.max(wr, Math.min(E.electric ? 2500 : E.idle + (E.redline - E.idle) * 0.30, E.redline * 0.5)), F = 0;
      since += dt;
      if (wait > 0) wait -= dt;
      else {
        if (wr > E.redline - 250 && g < top && since > 0.75){ g++; wait = 0.30 * S.mod.shift * slow; since = 0; }
        else F = Math.max(0, pullAt(E, rpm, boost) - 10 - rpm * 0.0055) * R / WHEEL_R;
      }
      if (E.turbo){                                       /* same lag and heat soak as physicsCore */
        var T = E.turbo, sz = S.turboSize, flow = clamp(rpm / E.redline, 0, 1.1) * (0.45 + load * 0.75);
        load += (clamp((0.35 + 0.65 * rpm / E.redline) * (0.7 + 0.45 * boost / T.maxBoost), 0, 1.15) - load) * (1 - Math.exp(-dt / 0.25));
        var want = E.id === "scv8" ? boostAt(E, rpm) : T.maxBoost * TUNE.boost * clamp((rpm - T.spoolStart) / (T.spoolFull - T.spoolStart), 0, 1) * (sz === 2 ? 1.22 : sz === 0 ? 0.88 : 1) * clamp(0.35 + flow * 1.15, 0.35, 1.12);
        boost += (want - boost) * (1 - Math.exp(-dt / (want < boost ? 0.16 : E.id === "scv8" ? 0.07 : lerp(1.5, 0.42, clamp(flow, 0, 1)) * (sz === 2 ? 1.75 : sz === 0 ? 0.62 : 1))));
        ct = S.chargeTemp = clamp(ct + (boost * 46 - (ct - 30) * (S.intercooler ? 0.30 : 0.16)) * dt, 24, 150);
      }
      F = Math.min(F, CHASSIS.driveCap(shift) * m * 9.81 * gripFactor() * S.mod.trac * (v > 1.5 ? 0.96 : 1)); shift += (clamp(F / m / 9.81 * lift, 0, .3) - shift) * (1 - Math.exp(-dt / .20));
      if (wr > E.redline - (g === top ? 420 : -160)) F = 0;      /* the limiter bounces a little under the line in top gear */
      v = Math.max(0, Math.min(S.mod.vmax, v + (F - cd * v * v - (v > 0.05 ? roll : 0)) / (m + E.inertia * S.mod.inertia * R * R / WHEEL_R / WHEEL_R) * dt)); x += v * dt;
      if (!t60 && v >= 26.82) t60 = n * dt;
      if (!q && x >= 402.3) q = n * dt;
    }
    S.chargeTemp = 40;
    for (var j = 10; j <= 40; j++){ var r3 = E.redline * j / 40; hp = Math.max(hp, pullAt(E, r3, boostAt(E, r3)) * r3 / 9549 * 1.341); }
    var stop = CHASSIS.sim(26.82).m;
    S.speed = 30; var lat = 1.04 * gripFactor() * S.mod.lat;
    var o = { hp:Math.round(hp), kg:Math.round(m), t60:t60 || 60, q:q || 60, top:v * 2.23694, stop:stop * 3.28084, lat:lat };
    var P = clamp(100 * Math.log(26 / o.q) / Math.log(26 / 8), 0, 110) * 0.45 + clamp((o.top - 60) / 1.9, 0, 110) * 0.15 + clamp((lat - 0.7) / 0.014, 0, 110) * 0.27 + clamp((205 - o.stop) / 1.3, 0, 110) * 0.13;
    o.pts = Math.round(100 + P * 8.5); o.cls = o.pts >= 850 ? "X" : o.pts >= 730 ? "S" : o.pts >= 610 ? "A" : o.pts >= 490 ? "B" : o.pts >= 370 ? "C" : "D";
    return o;
  });
}

/* ---------- changing things ---------- */
function clone(t){ return JSON.parse(JSON.stringify(t)); }
function withPart(p, n){ var t = clone(now()); if (p === "tire"){ t.tires[n] = 1; t.tire = n; } else t.fit[p] = n; return t; }
function fitPart(p, n){ var t = now(); if (p === "tire"){ if (!t.tires[n]) return false; if (t.tire !== n) S.tireWear = 0; t.tire = n; } else { if (!owns(t, p, n)) return false; t.fit[p] = n; } delete waiting(t)[p]; if (p === "nos" && n) S.nos = 100; apply(); try{ refreshSpecs(); }catch(e){} return true; }
/* stages build on each other: the price of stage 3 includes stages you skipped */
function costTo(p, n){ var t = now(), c = 0; if (p === "tire") return t.tires[n] ? 0 : price(p, n); if (owns(t, p, n)) return 0; if (PARTS[p].pick) return price(p, n); for (var i = (t.own[p] || 0) + 1; i <= n; i++) c += price(p, i); return c; }
/* a part you buy goes on the shelf (t.wait says which are new) until someone puts it in the car */
function stock(p, n){
  if (!bodyOwned(S.bodyIdx)){ say("This is a test drive. Buy the car first."); return false; }
  var c = costTo(p, n), t = now(); if (c > 0 && !spendMoney(c, p === "tire" ? TIRES[n].name + " tires" : PARTS[p].name)) return false;
  if (p === "tire") t.tires[n] = 1; else if (PARTS[p].pick) t.own[p] = (t.own[p] || 0) | n; else t.own[p] = Math.max(t.own[p] || 0, n);
  waiting(t)[p] = n; return true;
}
function waiting(t){ t = t || now(); if (!t.wait || typeof t.wait !== "object") t.wait = {}; return t.wait; }
function buy(p, n){
  if (!stock(p, n)) return false;
  fitPart(p, n); if (p === "nos") S.nos = 100; if (typeof chirp === "function") chirp(2); return true;
}
function setTo(k, v){ var t = now(), r = range(t, k); t.set[k] = clamp(Math.round(v), r[0], r[1]); apply(); }
function preset(id){ var p = PRESETS.find(function(x){ return x.id === id; }); if (!p) return; now().set = Object.assign({}, p.set); apply(); }
function max(){ var t = now(); Object.keys(PARTS).forEach(function(p){ var n = PARTS[p].stages.length; t.own[p] = PARTS[p].pick ? 3 : n; t.fit[p] = n; }); Object.keys(TIRES).forEach(function(s){ t.tires[s] = 1; }); t.tire = "slick"; S.nos = 100; apply(); }

/* before a save is loaded: what the game started with is not this car's record, so sync must not write it over the save.
   While the page is still loading a timer can already have run apply() for the starter car. */
function forget(){ last = null; }
window.__tune = { forget:forget, PARTS:PARTS, TIRES:TIRES, SET:SET, PRESETS:PRESETS, now:now, rec:rec, range:range, val:val, owns:owns, useful:useful, usefulSet:usefulSet, costTo:costTo, buy:buy, stock:stock, waiting:waiting, price:price, fit:fitPart, withPart:withPart, set:setTo, preset:preset, engine:function(t){ return sandbox(t, eng); }, inside:sandbox,  stats:stats, curve:curve, gearSpeeds:gearSpeeds, partsBack:partsBack, sync:sync, apply:apply, max:max };

/* ---------- the nitrous button, next to the indicators ---------- */
var nb = document.createElement("button"); nb.className = "sig-btn"; nb.id = "hudNos"; nb.setAttribute("aria-label", "Nitrous, hold"); nb.innerHTML = "<i></i><b>N2O</b>"; $("signalPad").appendChild(nb);
/* hold it, or tap once to leave it on until you tap again, lift off the gas or run out */
var downAt = 0, latch = false;
bindHold(nb, function(){ downAt = performance.now(); if (latch){ latch = false; S.nosHeld = false; downAt = 0; } else if (S.nos > 3) S.nosHeld = true; },
  function(){ if (downAt && S.nosHeld && performance.now() - downAt < 260) latch = true; else S.nosHeld = latch = false; });
window.addEventListener("keydown", function(e){ if (e.code === "KeyN" && !e.repeat && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && S.mod.nos > 1) S.nosHeld = true; });
window.addEventListener("keyup", function(e){ if (e.code === "KeyN") S.nosHeld = false; });
var was = false, lvl = -1;
setInterval(function(){
  if (!(S.mod.nos > 1)) return;
  if (latch && (!S.nosHeld || S.throttle < 0.3 && !S.uiPaused)) S.nosHeld = latch = false;
  var on = S.nosOn && !S.uiPaused, p = Math.round(S.nos);
  if (on && !was){ spawnFlames(6); S.shake = Math.max(S.shake, 0.22); }
  if (p !== lvl){ lvl = p; nb.firstChild.style.height = p + "%"; nb.classList.toggle("empty", p < 4); }
  was = on;
}, 90);
setInterval(sync, 1000);
/* after the whole page has loaded: a timer can fire before the save is read on a slow phone, and the first car then loses its engine and parts */
document.addEventListener("DOMContentLoaded", function(){ if (!last){ if (!S.carTune || !Object.keys(S.carTune).length) migrate(); apply(); } });
})();
