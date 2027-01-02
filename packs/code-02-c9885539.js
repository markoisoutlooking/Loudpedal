(function(){
"use strict";
var PARTS = {
  ecu:   { get name(){ return eng().electric ? "Motor computer" : "Engine computer"; }, cost:[900,2400,5200], hp:1, get stages(){ return ["Street map", eng().electric ? "Sport map" : "Sport map and injectors", "Race computer"]; },
    get note(){ var E = eng(); return "More power everywhere" + (E.electric ? " and a higher speed limiter. It lets more current through to the motor." : E.diesel ? ", a higher speed limiter, and more room to tune boost. It injects more fuel." : ", a higher speed limiter, and more room to tune boost and timing. The sport map adds crackle when you lift, if the exhaust lets it out."); } },
  air:   { name:"Air intake", cost:[350,1500], hp:1, stages:["Cone filter, metal plenum","Throttle body per cylinder"], note:"Lets the engine breathe. Helps most at high revs." },
  exh:   { name:"Exhaust headers", cost:[500,1800], hp:1, stages:["Steel headers","Titanium race headers"], note:"Gets burnt gas out faster. Helps most in the middle of the revs." },
  cams:  { name:"Camshafts", cost:[800,2100], hp:1, stages:["Street cams","Race cams"], note:"More power at the top, a little less down low. Unlocks cam timing." },
  forged:{ name:"Forged pistons and rods", cost:[1800,4200], hp:1, stages:["Forged set","Race set, balanced crank"], note:"Raises the red line, and lets you run more boost and timing." },
  kit:   { name:"Turbo kit", cost:[3200,6400], hp:1, stages:["Low boost kit","High boost kit"], note:"Puts a turbo on an engine that came without one. Hear it spool and blow off." },
  turbo: { name:"Turbo", cost:[900,1400], hp:1, pick:1, stages:["Small, spools fast","Big, more top end and lag"], note:"Small wakes up early. Big hits harder at high revs, but you wait for it." },
  cool:  { name:"Cooling", cost:[800,1500], stages:["Bigger intercooler","Race radiator and oil cooler"], note:"Keeps power when the engine works hard, and stops it overheating." },
  e85:   { name:"Race fuel tune", cost:[700], hp:1, stages:["E85 fuel"], note:"5.5% more power. Pops more on lift-off." },
  meth:  { name:"Meth injection", cost:[1100], hp:1, stages:["Injection kit"], note:"Cools the intake for extra power until its tank is empty. Switch it on in More." },
  box:   { name:"Gearbox", cost:[800,1900,4200], stages:["Short shifter","Sport gearbox","Race gearbox"], note:"Faster shifts. Each stage also lets you change the gearing more." },
  clutch:{ name:"Clutch and flywheel", cost:[600,1500], stages:["Sport clutch, light flywheel","Race clutch, lightest flywheel"], note:"The engine revs up quicker and the clutch wears more slowly." },
  diff:  { name:"Limited-slip diff", cost:[1100,2600], stages:["Sport diff","Adjustable race diff"], note:"Puts power down with less wheelspin and holds a slide better." },
  cal:   { name:"Calipers", cost:[800,1800,3200], stages:["Sport calipers","Race calipers","Monoblock calipers"], get note(){ return rideWord("More pistons squeeze harder and more evenly, so the car stops shorter. You can see them through the wheels."); } },
  disc:  { name:"Brake discs", cost:[900,1400,2400], stages:["Drilled, vented","Big slotted","Carbon ceramic"], note:"Bigger discs soak up more heat before they glow. Carbon ceramic glows brightest and still bites." },
  pads:  { name:"Brake pads", cost:[600,1100], stages:["Sport pads","Race pads"], note:"Bite harder and take more heat before they fade. Race pads work best once they are warm." },
  duct:  { name:"Brake cooling", cost:[600], stages:["Air ducts"], note:"Blows air on the discs, so they cool about twice as fast while you drive." },
  susp:  { name:"Suspension", cost:[700,1700,3800], stages:["Sport springs","Coilovers","Race suspension"], note:"Quicker steering, more corner grip and less body roll." },
  aero:  { name:"Downforce kit", cost:[900,2200,4600], stages:["Street kit","Sport kit","Race kit"], note:"More grip the faster you go. Costs some top speed." },
  weight:{ name:"Weight reduction", cost:[1000,1000,1000], stages:["Seats and trim out","Light panels and glass","Carbon everything"], note:"Each stage takes 4.5% off the weight. Helps everything." },
  cage:  { name:"Roll cage and harness", cost:[1300], stages:["Welded cage"], note:"Less crash damage. Adds a little weight." },
  ign:   { name:"Plugs and coils", cost:[300,1100], hp:1, stages:["Iridium plugs","Race coil packs"], note:"A hotter, steadier spark. A little more power, and room for 1 to 2 more degrees of timing." },
  fuel:  { name:"Fuel pump and injectors", cost:[650,1700], hp:1, stages:["High-flow pump","Big injectors and rail"], note:"More fuel when boost and revs are high: room for more boost and a richer mix, and the engine runs a little cooler. You hear the bigger pump prime when you start." },
  mounts:{ get name(){ return eng().electric ? "Motor mounts" : "Engine mounts"; }, cost:[400,1100], stages:["Poly mounts","Solid race mounts"], get note(){ return (eng().electric ? "The motor rocks less, so" : "The engine rocks less, so shifts land quicker and") + " the tires hop less on launch. Harsher on rough roads and dirt."; } },
  brace: { name:"Chassis bracing", cost:[500,2400], stages:["Strut tower bar","Seam welded chassis"], note:"A stiffer body: sharper turn-in, quicker response and less body roll." },
  rims:  { name:"Light wheels", cost:[1200,3400], stages:["Flow formed wheels","Forged magnesium wheels"], get note(){ return rideWord("Less weight spinning at each corner, so the car speeds up and stops a little better and answers the wheel quicker. The wheel style you picked stays the same."); } },
  drv:   { name:"Driveshaft and axles", cost:[700,1600], stages:["Carbon driveshaft","Race axles"], get note(){ return "Less spinning weight between the " + (eng().electric ? rideWord("motor and the wheels, so the car pulls away harder.") : rideWord("gearbox and the wheels, so the engine revs up quicker and the car pulls harder in low gears.")); } }
};
var TIRES = {
  street: { name:"Street", cost:0, note:"Fine for everything, best at nothing." },
  sport:  { name:"Sport", cost:600, note:"10% more dry grip." },
  slick:  { name:"Slick", cost:900, note:"16% more dry grip. Terrible in rain and snow." },
  rain:   { name:"Rain", cost:550, note:"24% more grip in rain and storms." },
  winter: { name:"Winter", cost:500, note:"Real grip on snow." },
  offroad:{ name:"Off-road", cost:550, note:"Much more grip on dirt and rally roads." }
};
var pm = function(d, list){ return function(f, k){ var v = list[Math.min(f[k] || 0, list.length - 1)]; return [d - v, d + v]; }; };
var by = function(part, fn){ return function(f){ return fn(f, part); }; };
var SET = {
  boost:  { name:"Boost", part:"ecu", def:100, unit:"%", lim:function(f){ return [70, [100,112,125,140][f.ecu || 0] + 8 * (f.forged || 0) + [0,6,14][f.fuel || 0]]; } },
  timing: { name:"Ignition timing", part:"ecu", def:0, unit:"°", lim:function(f){ return [-4, [2,4,6,8][f.ecu || 0] + (f.forged || 0) + (f.ign || 0)]; } },
  mix:    { name:"Fuel mix", part:"", def:100, unit:"%", lim:function(f){ return [85, 115 + 4 * (f.fuel || 0)]; } },
  cam:    { name:"Cam timing", part:"cams", def:0, unit:"°", need:"cams", lim:function(){ return [-10, 10]; } },
  rev:    { name:"Rev limit", part:"", def:100, unit:"%", lim:function(){ return [80, 100]; } },
  launch: { name:"Launch revs", part:"", def:52, unit:"%", lim:function(){ return [25, 85]; } },
  final:  { name:"Final drive", part:"box", def:100, unit:"%", lim:by("box", pm(100, [6,12,20,25])) },
  spacing:{ name:"Gear spacing", part:"box", def:100, unit:"%", lim:by("box", pm(100, [0,4,8,12])) },
  psi:    { name:"Tire pressure", part:"", def:32, unit:" psi", lim:function(){ return [22, 42]; } },
  stiff:  { name:"Spring stiffness", part:"susp", def:50, unit:"%", lim:by("susp", pm(50, [10,25,40,50])) },
  height: { name:"Suspension height", part:"susp", def:50, unit:"%", lim:by("susp", pm(50, [10,25,40,50])) },
  bal:    { name:"Anti-roll balance", part:"susp", def:0, unit:"", lim:by("susp", pm(0, [0,20,35,50])) },
  wing:   { name:"Downforce", part:"aero", def:40, unit:"%", lim:function(f){ return [[20,10,0,0][f.aero || 0], [60,75,90,100][f.aero || 0]]; } },
  bias:   { name:"Brake balance", part:"cal", def:58, unit:"% front", lim:by("cal", pm(58, [0,4,8,12])) },
  lock:   { name:"Diff lock", part:"diff", def:50, unit:"%", need:"diff", lim:by("diff", pm(50, [0,20,50])) },
  camber: { name:"Camber", part:"susp", def:-10, unit:"°", lim:function(f){ var s = f.susp || 0; return [[-10,-18,-30,-40][s], [-10,-6,-4,0][s]]; } },
  toe:    { name:"Toe", part:"susp", def:0, unit:"°", lim:by("susp", pm(0, [0,3,6,10])) },
  thr:    { name:"Throttle response", part:"ecu", def:50, unit:"%", need:"ecu", lim:function(f){ return [[50,30,20,10][f.ecu || 0], [50,75,90,100][f.ecu || 0]]; } },
  tcs:    { name:"Traction slip", part:"ecu", def:0, unit:"%", need:"ecu", lim:function(f){ return [0, [0,10,20,30][f.ecu || 0]]; } }
};
for (var gi = 1; gi <= 8; gi++) SET["g" + gi] = { name:"Gear " + gi, part:"box", def:100, unit:"%", lim:by("box", pm(100, [0,0,0,15])) };

var PRESETS = [
  { id:"std", name:"Standard", note:"Every setting back to normal.", set:{} },
  { id:"grip", name:"Corners", note:"Stiff, low, lots of downforce, leaned-in wheels.", bike:"Stiff and low.", set:{ stiff:78, height:22, wing:85, psi:33, bal:8, lock:55, bias:57, final:104, boost:108, camber:-26, toe:-2, thr:70 } },
  { id:"drag", name:"Drag strip", note:"Hard launch, short gears, soft tires, upright wheels.", bike:"Hard launch, short gears, soft tires.", set:{ boost:140, timing:6, final:110, psi:27, stiff:35, wing:10, lock:90, launch:60, camber:-6, toe:1, thr:90, tcs:30 } },
  { id:"top", name:"Top speed", note:"Long gears, low and slippery.", set:{ boost:140, timing:5, final:88, wing:0, height:15, psi:35, camber:-8, toe:0 } },
  { id:"drift", name:"Drift", note:"Loose tail, locked diff, lots of front camber.", car:true, set:{ bal:45, lock:100, bias:48, psi:36, stiff:70, wing:20, final:108, boost:115, camber:-34, toe:-4, thr:85, tcs:30 } },
  { id:"rally", name:"Dirt and snow", note:"Soft, tall, low tire pressure, gentle throttle.", set:{ stiff:20, height:85, psi:26, bal:15, lock:65, wing:45, final:106, camber:-14, toe:1, thr:35, tcs:20 } }
];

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
  if ("nos" in t.own || "nos" in t.fit) dropNitrous(t, i);
  if (!TIRES[t.tire] || !t.tires[t.tire]) t.tire = "street";
  if (onBike(i)) bikeOnly(t, i);
  return t;
}
var OLD_BRAKES = [{}, { pads:1 }, { pads:1, disc:1, duct:1 }, { pads:1, disc:3, duct:1 }];
function splitBrakes(t){
  ["own","fit"].forEach(function(k){ var o = OLD_BRAKES[clamp(t[k].brake | 0, 0, 3)]; Object.keys(o).forEach(function(p){ t[k][p] = Math.max(t[k][p] || 0, o[p]); }); delete t[k].brake; });
  if ((t.fit.disc || 0) > (t.own.disc || 0)) t.fit.disc = t.own.disc || 0;
  if (t.set && typeof t.set.bias === "number" && !t.own.cal) delete t.set.bias;
}
function bikeOnly(t, i){
  [t.own, t.fit, t.wait || {}].forEach(function(o){ for (var p in o) if (CAR_PARTS.test(p)) delete o[p]; });
  ["engine","new_engine"].forEach(function(k){ if (t.wait && t.wait[k] && !engineFits(t.wait[k], i)) delete t.wait[k]; });
  if (t.eng && !engineFits(t.eng, i)){ t.eng = factoryEngine(i); delete t.hp; }
}
function dropNitrous(t, i){
  var k = { Exotic:3, Special:1.5, Sport:1.5 }[BODIES[i].tier] || 1, back = [0,1200,3800,8600][clamp(t.own.nos | 0, 0, 3)] * k;
  delete t.own.nos; delete t.fit.nos; delete t.set.shot; if (t.wait) delete t.wait.nos;
  if (back){ S.money += back; refreshMoneyUI(); }
}
function now(){ return rec(S.bodyIdx); }
function range(t, k){ return SET[k].lim(t.fit, SET[k].part); }
function val(t, k){ var r = range(t, k), v = onBike() && CAR_SETTINGS.test(k) || noSetting(k) ? undefined : t.set[k]; return clamp(typeof v === "number" && isFinite(v) ? v : SET[k].def, r[0], r[1]); }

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
function owns(t, p, n){ return n === 0 || (PARTS[p].pick ? !!((t.own[p] || 0) & n) : (t.own[p] || 0) >= n); }
var NO_EV = /^(e85|meth|air|exh|cams|forged|ign|fuel|box|clutch|cool)$/, NO_DIESEL = /^(ign|e85)$/;
function noPart(p){ var E = eng(); return E.electric ? NO_EV.test(p) : !!E.diesel && NO_DIESEL.test(p); }
function noSetting(k){ var E = eng(); return E.electric ? /^(timing|mix|rev|cam|launch|spacing|g[1-8])$/.test(k) : !!E.diesel && k === "timing"; }
function useful(p){
  var E = eng(); if (onBike() && CAR_PARTS.test(p)) return false;
  if (p === "turbo") return !!E.turbo && E.id !== "scv8";
  if (p === "kit") return !E.electric && !ENGINES[S.engIdx].turbo;
  return !noPart(p);
}
function usefulSet(k, t){
  var E = eng(); if (onBike() && CAR_SETTINGS.test(k) || noSetting(k)) return false;
  if (k === "boost") return !!E.turbo;
  return !SET[k].need || !!t.fit[SET[k].need];
}

var BIKE_ROOM = { sb4:1, vtwin:1.4, mv4:.9, hf4:1, mt3:.55, mv6:.5, dt2:.35, sm1:1.1 };      /* the triple, the V6 and the drag twin come with cams, pistons and porting already done, the drag twin with nearly everything */
function fitTune(t){
  var f = {}, V = function(k){ return val(t, k); }, L = function(p, a){ return a[Math.min(f[p] || 0, a.length - 1)]; };
  Object.keys(t.fit).forEach(function(p){ if (!noPart(p)) f[p] = t.fit[p]; }); var ev = eng().electric, M = S.mod, st = (V("stiff") - 50) / 50, h = (V("height") - 50) / 50, psi = V("psi") - 32,
      b = (V("bias") - 58) / 12, lk = f.diff ? (V("lock") - 50) / 50 : 0, tim = ev ? 0 : V("timing"), mix = ev ? 100 : V("mix");
  S.tireSet = t.tire; S.tirePressure = V("psi"); S.suspStiff = Math.max(0.01, V("stiff") / 100); S.suspHeight = V("height") / 100; S.aeroAngle = V("wing") / 100;
  S.turboSize = f.turbo === 1 ? 0 : f.turbo === 2 ? 2 : 1; S.intercooler = !!f.cool; S.e85 = !!f.e85 && !ev; S.methKit = !!f.meth; if (!f.meth || ev) S.methOn = false;
  S.crackleMap = ev ? 0 : f.ecu || 0; S.weightStage = f.weight || 0; S.rollCage = !!f.cage; S.harness = !!f.cage;
  S.tuneTiming = tim; S.tuneMix = mix; S.launchRpmFrac = V("launch") / 100; S.dynoBoostF = 1;
  TUNE.final = V("final") / 100; TUNE.spacing = V("spacing") / 100; TUNE.boost = V("boost") / 100; TUNE.grip = 1;
  for (var g = 1; g <= 8; g++) TUNE.gears[g] = V("g" + g) / 100;
  var bk = onBike() ? BIKE_ROOM[eng().id] || 1 : 0, add = function(p, car, bike){ return bk ? L(p, bike) * bk : L(p, car); }, times = function(p, car, bike){ return bk ? 1 + L(p, bike) * bk : L(p, car); };
  var e = { air:add("air", [0, .022, .045], [0, .010, .018]), exh:add("exh", [0, .025, .05], [0, .024, .046]), cam:add("cams", [0, .07, .14], [0, .030, .055]), camMid:.55 + V("cam") * .012, red:L("forged", [1, 1.04, 1.08]) * V("rev") / 100, kit:f.kit || 0 };
  e.key = [e.air, e.exh, e.cam, e.cam ? e.camMid.toFixed(3) : 0, e.red.toFixed(3), e.kit].join("|"); S.engFit = e.key === "0|0|0|0|1.000|0" ? null : e;
  M.power = times("ecu", [1, 1.07, 1.15, 1.26], [0, .020, .040, .060]) * (bk && S.e85 ? (1 + .020 * bk) / 1.055 : 1);      /* 1.055 is what this fuel gives a car, in 30 */ M.power *= stockPow(eng(), S.bodyIdx); M.vmax = Math.max(L("ecu", [92, 98, 106, 116]), (BODIES[S.bodyIdx] || {}).tier === "Exotic" ? 118 : bk ? 116 : 0);      /* the factory limiter; the fastest cars leave without one */
  if (!f.ecu && GOVERNED[(BODIES[S.bodyIdx] || {}).style]) M.vmax = GOVERNED[BODIES[S.bodyIdx].style] / 2.23694;
  M.inertia = L("clutch", [1, 0.84, 0.68]) * (bk ? (BIKE_BOX[eng().id] || {}).spin || 1 : 1); M.clutch = L("clutch", [1, 0.55, 0.25]);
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
  if (!ev){ M.power *= times("ign", [1, 1.012, 1.025], [0, .006, .010]) * times("fuel", [1, 1.008, 1.018], [0, .005, .010]); M.heat = Math.max(0, M.heat - L("fuel", [0, 1.5, 3])); }
  M.shift *= L("mounts", [1, 0.9, 0.8]); M.trac *= L("mounts", [1, 1.02, 1.04]); M.rough *= L("mounts", [1, 1.04, 1.10]) * L("rims", [1, 1.01, 1.02]);
  M.turn *= L("brace", [1, 1.03, 1.06]); M.resp *= L("brace", [1, 1.05, 1.10]) * L("rims", [1, 1.03, 1.06]); M.roll *= L("brace", [1, 0.95, 0.88]);
  M.inertia *= L("rims", [1, 0.95, 0.90]) * L("drv", [1, 0.96, 0.92]); M.brake *= L("rims", [1, 1.01, 1.02]);
  var cam = V("camber") / 10, toe = V("toe") / 10, cg = function(c){ return 0.045 * (1 - Math.pow((c + 2.6) / 2.2, 2)); };     /* corner grip peaks near -2.6 degrees */
  M.lat *= 1 + cg(cam) - cg(-1); M.brake *= 1 - Math.max(0, -cam - 1) * 0.012; M.trac *= 1 - Math.max(0, -cam - 1) * 0.010;
  M.turn *= 1 - toe * 0.05; M.resp *= 1 - toe * 0.06; M.drag *= 1 + Math.abs(toe) * 0.01;
  M.wear = 1 + Math.max(0, -cam - 1) * 0.22 + Math.abs(toe) * 0.45;
  M.thr = 0.55 + V("thr") / 100 * 0.9; M.tcs = 1 + V("tcs") / 100;
}
function gifts(){ return { tireSet:S.tireSet, turboSize:S.turboSize, intercooler:S.intercooler, methKit:S.methKit, e85:S.e85, weightStage:S.weightStage, rollCage:S.rollCage }; }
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
}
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
  absorb(); var t = now(); t.eng = eng().id; t.drv = S.drivetrain; t.hp = power().pp;      /* so the dealer can still name it when you drive another car */
}
var baseEquip = window.equipBody;
window.equipBody = function(i, quiet){
  if (last) sync(); else if (!S.carTune || !Object.keys(S.carTune).length) migrate();
  var prev = S.bodyIdx; guest = null;
  baseEquip(i, quiet);
  if (S.carTune && prev !== i && !bodyOwned(prev)) delete S.carTune[prev];
  if (!S.engFactory){ S.engFactory = true; Object.keys(S.ownedBodies).forEach(function(k){ var o = rec(+k); if (!o.eng || o.eng === "i4t" || o.eng === "dsl") o.eng = factoryEngine(+k); }); }
  if (!S.engSecond){ S.engSecond = true; Object.keys(S.ownedBodies).forEach(function(k){ var was = OLD_ENGINE[(BODIES[k] || {}).name], o = rec(+k); if (was && (!o.eng || o.eng === was)){ o.eng = was; S.ownedEngines[was] = true; } }); }
  var t = now(), want = t.eng && engineOk(t.eng) ? t.eng : factoryEngine(i), e = ENGINES.findIndex(function(x){ return x.id === want; });
  if (t.drv && t.drv !== S.drivetrain){ S.drivetrain = t.drv; document.querySelectorAll("[data-drivetrain]").forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset.drivetrain === t.drv)); }); }
  apply();
  if (e >= 0 && e !== S.engIdx){ selectEngine(e); if (!quiet) say(BODIES[i].name + " with its " + eng().name + "."); }
  try{ refreshSpecs(); buildEnginePicker(); }catch(x){}      /* which engines can go in depends on what you drive */
};
try{ if (!localStorage.getItem("carsim.save.v1")) S.engFactory = S.engSecond = true; }catch(x){ S.engFactory = S.engSecond = true; }
var baseEngine = onEngineChanged;
onEngineChanged = function(){ baseEngine(); if (last && cur === S.bodyIdx){ absorb(); apply(); } };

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
var GOVERNED = { bus:68, truck:78, foodtruck:75, van:106, van2:100, limo:112, kei:87, taxi:118, minivan:115, monster:85, armored:100, pickup_volt:112 };
var MILD = { kei:.43, taxi:.60, adventure:.86 };
window.stockPow = function(E, i){ var b = BODIES[i] || {}; return E && E.id === b.sig && MILD[b.style] || 1; };
function pullAt(E, rpm, boost){
  return torqueAt(E, Math.max(rpm, 500)) * boostF(E, boost) * powerFactor() * (E.id === "i4t" && rpm > 5200 ? 1.085 : E.id === "flat6" && rpm > 6200 ? 1.05 : 1);
}
function hp(t){ var m = 0; curve(t).forEach(function(q){ if (q[2] > m) m = q[2]; }); return Math.round(m); }
function curve(t){
  return sandbox(t || now(), function(){ var E = eng(), o = []; for (var i = 0; i <= 40; i++){ var r = Math.max(600, E.redline * i / 40), n = pullAt(E, r, boostAt(E, r)); o.push([r, n, n * r / 9549 * 1.341]); } return o; });
}
function figures(c){
  var o = { pp:0, ppRpm:0, pt:0, ptRpm:0, curve:c }, r50 = function(v){ return Math.round(v / 50) * 50; };
  c.forEach(function(q){ if (q[2] > o.pp){ o.pp = q[2]; o.ppRpm = r50(q[0]); } if (q[1] > o.pt){ o.pt = q[1]; o.ptRpm = r50(q[0]); } }); o.pp = Math.round(o.pp); o.pt = Math.round(o.pt);
  o.at = function(r){ if (r <= c[0][0]) return c[0][1] * clamp(r / c[0][0], .25, 1); for (var i = 1; i < c.length; i++) if (r <= c[i][0]){ var a = c[i - 1], b = c[i]; return b[0] > a[0] ? lerp(a[1], b[1], (r - a[0]) / (b[0] - a[0])) : b[1]; } return c[c.length - 1][1]; };
  return o;
}
var plain = {}, mineK = "", mineP = null;
function power(E){
  if (E){ if (!plain[E.id]) plain[E.id] = figures(factory(ENGINES.find(function(e){ return e.id === E.id; }) || E)); return plain[E.id]; }
  var t = now(), k = [S.bodyIdx, S.engIdx, JSON.stringify(t.fit), JSON.stringify(t.set), S.pipeFit ? S.pipeFit.id : "", S.build, S.handBuilt].join("|"); if (k !== mineK || !mineP){ mineP = figures(curve(t)); mineK = k; } return mineP;
}
function factory(E){
  var T = E.turbo, o = []; for (var i = 0; i <= 40; i++){ var r = Math.max(600, E.redline * i / 40), b = !T ? 0 : E.id === "scv8" ? T.maxBoost * clamp(r / 2600, .25, 1) : T.maxBoost * clamp((r - T.spoolStart) / (T.spoolFull - T.spoolStart), 0, 1) * clamp(.35 + r / E.redline * 1.38, .35, 1.12), n = torqueAt(E, r) * boostF(E, b) * (E.id === "i4t" && r > 5200 ? 1.085 : E.id === "flat6" && r > 6200 ? 1.05 : 1); o.push([r, n, n * r / 9549 * 1.341]); } return o;
}
function inCar(id){
  if (id === eng().id) return power(); var n = ENGINES.findIndex(function(e){ return e.id === id; }), t = now(), was = S.engIdx, old = CARS.shelf("eng", id) || {}; if (n < 0) return power();
  return sandbox(t, function(){ try{ S.engIdx = n; S.build = old.build || ""; S.handBuilt = old.handBuilt || 0; fitTune(t); var E = eng(), o = []; for (var i = 0; i <= 40; i++){ var r = Math.max(600, E.redline * i / 40), v = pullAt(E, r, boostAt(E, r)); o.push([r, v, v * r / 9549 * 1.341]); } return figures(o); } finally { S.engIdx = was; } });
}
function carHp(i){
  if (i === S.bodyIdx) return power().pp; var b = BODIES[i], t = bodyOwned(i) && S.carTune ? S.carTune[i] : null; if (t && t.hp > 0) return t.hp;
  var id = t && t.eng || b.sig, E = ENGINES.find(function(e){ return e.id === id; }) || eng(); return Math.round(power(E).pp * stockPow(E, i));
}
var count = function(){ return window.carGears ? carGears() : 6; };       /* some cars have 4 or 5, electric ones 1 */
function gearSpeeds(t){ return sandbox(t || now(), function(){ var o = [0]; S.speed = 60; for (var g = 1; g <= count(); g++) o.push(eng().redline * 2 * Math.PI / 60 * WHEEL_R / effRatio(g)); return o; }); }
function stats(t){
  return sandbox(t || now(), function(){
    var E = eng(), m = effMass(), cd = 0.5 * 1.225 * effCdA(), roll = 0.011 * m * 9.81, lift = CHASSIS.spec(S.bodyIdx).lift, shift = 0;
    var top = count(), slow = window.carShift ? carShift() : 1, v = 0, x = 0, g = 1, dt = 1 / 60, wait = 0, boost = 0, t60 = 0, q = 0, since = 9, load = 0, ct = 32, hp = 0, k = 9.5493 / WHEEL_R, spent = false;
    for (var n = 0; n < 60 * 60; n++){
      S.speed = v; var R = effRatio(g), wr = v * k * R, rpm = Math.max(wr, Math.min(E.electric ? 2500 : E.idle + (E.redline - E.idle) * 0.30, E.redline * 0.5)), F = 0;
      since += dt;
      if (wait > 0) wait -= dt;
      else {
        if (g < top && since > 0.75 && (wr > E.redline - 250 || spent)){ g++; wait = 0.30 * S.mod.shift * slow; since = 0; }
        else F = Math.max(0, pullAt(E, rpm, boost) - engLoss(E, rpm)) * R / WHEEL_R;
      }
      if (E.turbo){                                       /* same lag and heat soak as physicsCore */
        var T = E.turbo, sz = S.turboSize, flow = clamp(rpm / E.redline, 0, 1.1) * (0.45 + load * 0.75);
        load += (clamp((0.35 + 0.65 * rpm / E.redline) * (0.7 + 0.45 * boost / T.maxBoost), 0, 1.15) - load) * (1 - Math.exp(-dt / 0.25));
        var want = E.id === "scv8" ? boostAt(E, rpm) : T.maxBoost * TUNE.boost * clamp((rpm - T.spoolStart) / (T.spoolFull - T.spoolStart), 0, 1) * (sz === 2 ? 1.22 : sz === 0 ? 0.88 : 1) * clamp(0.35 + flow * 1.15, 0.35, 1.12);
        boost += (want - boost) * (1 - Math.exp(-dt / (want < boost ? 0.16 : E.id === "scv8" ? 0.07 : lerp(1.5, 0.42, clamp(flow, 0, 1)) * (sz === 2 ? 1.75 : sz === 0 ? 0.62 : 1))));
        ct = S.chargeTemp = clamp(ct + (boost * 46 - (ct - 30) * (S.intercooler ? 0.30 : 0.16)) * dt, 24, 150);
      }
      { var cap = CHASSIS.driveCap(shift) * m * 9.81 * gripFactor() * S.mod.trac * CHASSIS.rolling(v), held = F > cap && onBike(); F = Math.min(F, cap * (tcNow() ? .96 : CHASSIS.spinPush(F / cap - 1, v))); } shift += (clamp(F / m / 9.81 * lift, 0, .3) - shift) * (1 - Math.exp(-dt / .20));
      if (wr > E.redline - (g === top ? 420 : -160)) F = 0;      /* the limiter bounces a little under the line in top gear */
      v = Math.max(0, Math.min(S.mod.vmax, v + (F - cd * v * v - (v > 0.05 ? roll : 0)) / (m + (held ? 0 : E.inertia) * S.mod.inertia * R * R / WHEEL_R / WHEEL_R) * dt)); x += v * dt; spent = onBike() && since > 2 && v - S.speed < .0012;      /* a bike that gains nothing more in this gear takes the next one, however far away the red line is */
      if (!t60 && v >= 26.82) t60 = n * dt + .32;                /* the clutch and the first turn of the wheels take a moment too */
      if (!q && x >= 402.3) q = n * dt + .32;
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

function clone(t){ return JSON.parse(JSON.stringify(t)); }
function withPart(p, n){ var t = clone(now()); if (p === "tire"){ t.tires[n] = 1; t.tire = n; } else t.fit[p] = n; return t; }
function fitPart(p, n){ var t = now(); if (p === "tire"){ if (!t.tires[n]) return false; if (t.tire !== n) S.tireWear = 0; t.tire = n; } else { if (!owns(t, p, n)) return false; t.fit[p] = n; } delete waiting(t)[p]; apply(); try{ refreshSpecs(); }catch(e){} return true; }
function costTo(p, n){ var t = now(), c = 0; if (p === "tire") return t.tires[n] ? 0 : price(p, n); if (owns(t, p, n)) return 0; if (PARTS[p].pick) return price(p, n); for (var i = (t.own[p] || 0) + 1; i <= n; i++) c += price(p, i); return c; }
function stock(p, n){
  if (!bodyOwned(S.bodyIdx)){ say(rideWord("This is a test drive. Buy the car first.")); return false; }
  var c = costTo(p, n), t = now(); if (c > 0 && !spendMoney(c, p === "tire" ? TIRES[n].name + " tires" : PARTS[p].name)) return false;
  if (p === "tire") t.tires[n] = 1; else if (PARTS[p].pick) t.own[p] = (t.own[p] || 0) | n; else t.own[p] = Math.max(t.own[p] || 0, n);
  waiting(t)[p] = n; return true;
}
function waiting(t){ t = t || now(); if (!t.wait || typeof t.wait !== "object") t.wait = {}; return t.wait; }
function buy(p, n){
  if (!stock(p, n)) return false;
  fitPart(p, n); if (typeof chirp === "function") chirp(2); return true;
}
function setTo(k, v){ var t = now(), r = range(t, k); t.set[k] = clamp(Math.round(v), r[0], r[1]); apply(); }
function preset(id){ var p = PRESETS.find(function(x){ return x.id === id; }); if (!p) return; now().set = Object.assign({}, p.set); apply(); }
function max(){ var t = now(); Object.keys(PARTS).forEach(function(p){ var n = PARTS[p].stages.length; t.own[p] = PARTS[p].pick ? 3 : n; t.fit[p] = n; }); Object.keys(TIRES).forEach(function(s){ t.tires[s] = 1; }); t.tire = "slick"; apply(); }

function forget(){ last = null; }
window.__tune = { hp:hp, power:power, inCar:inCar, carHp:carHp, forget:forget, PARTS:PARTS, TIRES:TIRES, SET:SET, PRESETS:PRESETS, now:now, rec:rec, range:range, val:val, owns:owns, useful:useful, usefulSet:usefulSet, costTo:costTo, buy:buy, stock:stock, waiting:waiting, price:price, fit:fitPart, withPart:withPart, set:setTo, preset:preset, engine:function(t){ return sandbox(t, eng); }, inside:sandbox,  stats:stats, curve:curve, gearSpeeds:gearSpeeds, partsBack:partsBack, sync:sync, apply:apply, max:max };

setInterval(sync, 1000);
document.addEventListener("DOMContentLoaded", function(){ if (!last){ if (!S.carTune || !Object.keys(S.carTune).length) migrate(); apply(); } });
})();
