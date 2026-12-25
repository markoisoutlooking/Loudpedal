
/* =====================================================================
   FLUIDS, FILTERS AND SERVICING.
   Everything that ages does it by what the car really goes through: hard
   driving, dust, cold starts and heat all count more than distance.
   REAL.service has the list of jobs (JOBS): how due each one is
   (0 new, 1 due, above that overdue), what it costs at the shop and in
   parts only, what neglect does, and the doing itself.
   LEAKS(r) says what would drip on a piece of cardboard under the car.
   ===================================================================== */
(function(){
"use strict";
var X = REAL, tell = X.tell, put = X.put, gas = function(){ return !eng().electric; }, turbo = function(){ return !!eng().turbo; };
/* kilometres that use up each thing in normal driving */
var LIFE = { oil:90, filter:110, air:170, fuelFilter:420, plug:330, cabin:260, box:620, diff:700, cool:0, wiper:0 };
var dusty = function(){ return S.offroad || /^(offroad|rally|desert)$/.test(S.mode) ? S.mode === "desert" ? 3.2 : 5 : 1; };

X.sys("fluids", {
  slow:function(d, r){
    var E = eng(), on = S.engineOn && !(S.cranking > 0), v = Math.abs(S.speed), km = v > .5 && S.mode !== "dyno" ? v * d / 1000 : 0, rev = clamp(S.rpm / E.redline, 0, 1.1), load = S.load || 0;
    if (!E.electric && on){
      var o = X.oil.of(r), hard = 1 + 1.4 * clamp(load - .5, 0, .6) + (rev > .8 ? .8 : 0) + 2.5 * clamp((S.oilTemp - 118) / 20, 0, 1) + .8 * r.water, idle = v < 1 ? d * .006 : 0;
      r.oilAge = Math.min(5, r.oilAge + (km + idle) / LIFE.oil * hard / (o.life || 1) * (turbo() ? 1.15 : 1)); r.filter = Math.min(5, r.filter + km / LIFE.filter * (1 + r.sludge)); r.air = Math.min(3, r.air + km / LIFE.air * dusty()); r.fuelFilter = Math.min(3, r.fuelFilter + km / LIFE.fuelFilter * (S.fuel < 8 ? 6 : 1)); r.plugAge = Math.min(3, r.plugAge + km / LIFE.plug * (1 + .7 * load) * (window.HAND ? 1 : 1));
      if (r.oilAge > 1) r.sludge = Math.min(1, r.sludge + km * .0011 * Math.min(3, r.oilAge)); if (r.water > .3) r.sludge = Math.min(1, r.sludge + km * .0006);
      /* old oil: a little power, more friction, slow wear. Sludge blocks the way to the top of the engine */
      var a = clamp((r.oilAge - 1) / .8, 0, 1); put("load", "oldoil", a * 5 + r.sludge * 3); if (a > 0){ CARS.now().wBearing = Math.min(100, (CARS.now().wBearing || 0) + km * .05 * r.oilAge); S.engDmg = Math.min(100, S.engDmg + 1e-5); S.temp += S.temp > 90 && S.temp < 112 ? d * .05 * a : 0; }
      if (r.sludge > .5) S.oilPressure *= 1 - .3 * (r.sludge - .5); if (r.oilAge > 1.05) tell("oilold", 420, "The oil is due for a change. It has lost its grip on the heat.", false);
      /* a full air filter lets less through, most of all when it wants to breathe */
      put("torque", "air", 1 - .075 * clamp((r.air - .6) / .9, 0, 1) * (.4 + .6 * rev)); if (r.air > 1.15) tell("airf", 600, "The air filter is full of dirt. It breathes better with a new one.", false);
      /* a clogged fuel filter can't feed full power */
      var need = load * rev, give = 1.1 - .55 * clamp(r.fuelFilter - .9, 0, 1.2); put("torque", "ff", need > give ? clamp(1 - (need - give) * 1.8, .4, 1) : 1); if (need > give + .1) tell("ff", 300, "It runs out of breath at full gas. The fuel filter is blocked.", false);
      /* worn plugs: the gap has grown, so the spark misses under boost */
      if (r.plugAge > .9 && !E.diesel){ S.plugFoul = Math.min(1, S.plugFoul + km * .0035 * r.plugAge); if (S.boost > .6 && Math.random() < d * .22 * (r.plugAge - .9)) __engine.misfire(.3); }
      /* cheap gas in an engine that wants better: it pulls the timing back. The other way round changes nothing */
      var wants = wantsOctane(), has = grade(r), short = Math.max(0, wants - has); put("torque", "oct", short && load > .5 ? 1 - .028 * short * clamp((load - .5) * 2.5, 0, 1) : 1); if (short > 1 && load > .85 && S.temp > 96) S.knock = Math.max(S.knock, .22 * short);
    } else { put("load", "oldoil", 0); }
    if (S.wipe) r.wiper = Math.min(2, r.wiper + d * 6e-5 * (S.cond === "rain" || S.cond === "storm" || S.cond === "snow" ? 1 : 8));
    /* a leaking A/C cools a little less each year */
    r.gas = Math.max(0, r.gas - d * 4e-7); if (r.gas < .35 && X.byName.climate.now.comp) r.tCabin += d * .1;
    /* salt on winter roads eats the underside, washing takes it off */
    if (X.air() < 3 && v > 3 && (S.cond === "snow" || seasonNow() === "winter")) r.salt = Math.min(1, r.salt + km * .02); if (r.salt > .1) r.under = Math.min(1, r.under + d * 1.4e-6 * r.salt * 10);
    var w = due().filter(function(j){ return j.at >= 1; }).length; X.lamp("wrench", w > 0);
    if (!r.drip) r.drip = 0; r.drip += d;
    /* what leaks gets less */
    var L = LEAKS(r); if (r.drip > 4){ var n = r.drip; r.drip = 0; L.forEach(function(q){ if (q.id === "oil") S.oilLevel = Math.max(.1, S.oilLevel - n * 2.4e-5 * q.n); if (q.id === "coolant") r.level = Math.max(0, r.level - n * 3e-5 * q.n); }); }
  },
  back:function(r, m){ var L = LEAKS(r), h = Math.min(m / 60, 400); L.forEach(function(q){ if (q.id === "oil") S.oilLevel = Math.max(.2, S.oilLevel - h * 1.5e-4 * q.n); }); if (r.salt > .3) r.under = Math.min(1, r.under + h * 2e-5); }
});
/* -1 in the record means: what this engine asks for */
var grade = function(r){ return r.octane < 0 ? wantsOctane() : r.octane; };
/* 0 regular 87, 1 mid 89, 2 premium 93, 3 race fuel */
function wantsOctane(){ var E = eng(), b = BODIES[S.bodyIdx] || {}; if (E.electric || E.diesel) return 0; return b.tier === "Exotic" ? 2 : E.turbo || (E.redline || 0) > 7800 ? 2 : X.old() && E.cyl >= 8 ? 1 : 0; }

/* ---------- leaks: what, how much 0 to 1, where from and what color it leaves ---------- */
function LEAKS(r){
  var L = [], w = CARS.now(), E = eng(); if (!r) return L; if (!E.electric){
    var seal = clamp(((w.wGasket || 0) + (w.wPiston || 0) * .5) / 60 + r.sludge * .5 - .22 + (X.old() ? .12 : 0), 0, 1); if (seal > .05) L.push({ id:"oil", n:seal, col:"#2a1a0c", name:"Engine oil", from:"a tired seal at the engine", at:.74 });
    if (S.coolantLow || r.coolAge > 1.2) L.push({ id:"coolant", n:S.coolantLow ? 1 : clamp(r.coolAge - 1.1, .1, .6), col:"#58c26a", name:"Coolant", from:S.coolantLow ? "the radiator" : "an old hose", at:.90 });
    if (r.boxOil > 1.5 || S.gearboxDmg > .5) L.push({ id:"box", n:clamp(r.boxOil - 1.3, .15, .7), col:"#b3322c", name:"Gearbox oil", from:"the gearbox", at:.55 }); if (r.diffOil > 1.7) L.push({ id:"diff", n:.3, col:"#6b5324", name:"Axle oil", from:"the rear axle", at:.22 });
    if (r.water > .1 && S.temp < 80) L.push({ id:"water", n:.2, col:"#a9c6d8", name:"Water", from:"the exhaust, just condensation", at:.10, ok:1 }); }
  if (r.fluidWater > 4.4) L.push({ id:"brake", n:.2, col:"#d8c25a", name:"Brake fluid", from:"a brake caliper", at:.24 }); if (X.byName.climate.now.comp || r.acDrip) L.push({ id:"ac", n:.3, col:"#a9c6d8", name:"Water", from:"the A/C, which is normal", at:.62, ok:1 });
  return L;
}

/* ---------- the jobs ---------- */
var pct = function(x){ return Math.round(clamp(x, 0, 9) * 100) + "%"; }, left = function(age, life){ return age >= 1 ? "Overdue." : "Good for about " + X.farText((1 - age) * life) + "."; };
var JOBS = [
  { id:"oil", name:"Oil and filter", on:gas, cost:140, parts:function(r){ return X.oil.of(r).price || 45; }, at:function(r){ return Math.max(r.oilAge, r.filter * .8, S.oilLevel < .5 ? 1.1 : 0); }, say:function(r){ return X.oil.of(r).id === "factory" ? left(r.oilAge, LIFE.oil) : X.oil.of(r).name + ". " + left(r.oilAge, LIFE.oil * X.oil.of(r).life); }, why:"Old oil gets thin and dirty. It runs hotter, wears the bearings and leaves sludge.", run:function(){ S.oilLevel = 1; X.did("oil"); } },
  { id:"air", name:"Air filter", on:gas, cost:45, parts:18, at:function(r){ return r.air; }, say:function(r){ return r.air > 1.1 ? "Black with dirt." : left(r.air, LIFE.air); }, why:"The engine breathes through it. Dust and dirt roads fill it fast.", run:function(r){ r.air = 0; } },
  { id:"plugs", name:"Spark plugs", on:function(){ return gas() && !eng().diesel; }, cost:160, parts:60, at:function(r){ return Math.max(r.plugAge, S.plugFoul / .6); }, say:function(r){ return S.plugFoul > .6 ? "Fouled, it misfires." : left(r.plugAge, LIFE.plug); }, why:"The tip burns away and the gap grows, until the spark misses.", run:function(r){ r.plugAge = 0; S.plugFoul = 0; } },
  { id:"fuelf", name:"Fuel filter", on:gas, cost:70, parts:25, at:function(r){ return r.fuelFilter; }, say:function(r){ return left(r.fuelFilter, LIFE.fuelFilter); }, why:"Driving on the last drops pulls the dirt from the bottom of the tank into it.", run:function(r){ r.fuelFilter = 0; } },
  { id:"belt", name:"Drive belt", on:gas, cost:120, parts:40, at:function(r){ return S.beltBroken ? 3 : r.belt; }, say:function(r){ return S.beltBroken ? "Snapped." : r.belt > 1 ? "Cracked all over. It can go any time." : pct(r.belt) + " used."; }, why:"It turns the water pump and the alternator. When it snaps, both stop.", run:function(r){ r.belt = 0; if (S.beltBroken){ S.beltBroken = false; if (S.engDmg <= 4) S.engDmg = 0; S.battery = Math.max(S.battery, 12.2); } } },
  { id:"coolant", name:"Coolant", on:gas, cost:90, parts:32, at:function(r){ return Math.max(r.coolAge, r.level < .7 ? 1.2 : 0, X.byName.cooling.freezeAt(r) > -18 ? 1.05 : 0); }, say:function(r){ return "Protects down to " + X.tempText(X.byName.cooling.freezeAt(r)) + ". " + (r.level < .7 ? "The level is low." : r.coolAge > 1 ? "Brown and tired." : "Clean."); }, why:"The mix keeps it from freezing, from boiling and from eating the radiator.", run:function(r){ r.coolAge = 0; r.mix = .5; r.level = 1; } },
  { id:"thermo", name:"Thermostat", on:function(){ return gas(); }, cost:110, parts:28, at:function(r){ return r.thermo >= 1 ? 1.3 : 0; }, say:function(r){ return r.thermo >= 2 ? "Stuck shut. The engine overheats." : r.thermo >= 1 ? "Stuck open. The engine never gets warm." : "Opens and closes as it should."; }, why:"A little valve that keeps the water in the engine until it is warm.", run:function(r){ r.thermo = 0; } },
  { id:"battery", name:"Battery", cost:170, parts:110, at:function(r){ return S.battery < 11.4 ? 1.5 : r.batAge; }, say:function(r){ return S.battery.toFixed(1) + " volts, " + pct(clamp(1.1 - .5 * r.batAge, .1, 1)) + " of its strength left."; }, why:"Heat ages it, and the first cold morning shows it.", run:function(r){ r.batAge = 0; S.battery = 12.7; } },
  { id:"alt", name:"Alternator", on:gas, cost:260, parts:140, at:function(r){ return r.alt; }, say:function(r){ return r.alt > .8 ? "Worn brushes, it charges poorly." : "Charges well."; }, why:"It makes the power for everything while the engine runs.", run:function(r){ r.alt = 0; } },
  { id:"starter", name:"Starter motor", on:gas, cost:220, parts:120, at:function(r){ return r.starter; }, say:function(r){ return r.starter > .8 ? "Drags and turns slowly." : r.starts + " starts so far."; }, why:"Every long crank wears its contacts.", run:function(r){ r.starter = 0; } },
  { id:"box", name:"Gearbox oil", on:gas, cost:150, parts:60, at:function(r){ return r.boxOil; }, say:function(r){ return left(r.boxOil, LIFE.box); }, why:"Burnt oil makes an automatic slip and a manual crunch.", run:function(r){ r.boxOil = 0; } },
  { id:"diff", name:"Axle oil", cost:80, parts:30, at:function(r){ return r.diffOil; }, say:function(r){ return left(r.diffOil, LIFE.diff); }, why:"The gears between the wheels carry all the power there is.", run:function(r){ r.diffOil = 0; } },
  { id:"fluid", name:"Brake fluid", cost:90, parts:20, at:function(r){ return r.fluidWater / 3.2; }, say:function(r){ return r.fluidWater.toFixed(1) + "% water. Boils at " + X.tempText(X.byName.brakes.boil(r)) + "."; }, why:"It soaks up water from the air. Water boils when the brakes get hot, and the pedal goes soft.", run:function(r){ r.fluidWater = .4; r.boiled = 0; } },
  { id:"skim", name:"Skim the discs", cost:120, parts:0, at:function(r){ return Math.max(r.warp / .5, r.glaze / .6); }, say:function(r){ return r.warp > .3 ? "Uneven, the pedal shakes." : r.glaze > .4 ? "Glazed, smooth as glass." : "Straight and clean."; }, why:"Standing on the brakes with glowing discs leaves patches on them.", run:function(r){ r.warp = 0; r.glaze = 0; r.rust = 0; r.bed = Math.max(.6, r.bed); } },
  { id:"rotate", name:"Rotate and balance", cost:50, parts:0, at:function(r){ var t = r.tread, a = (t[0] + t[1]) / 2, b = (t[2] + t[3]) / 2; return Math.max(Math.abs(a - b) / .28, Math.max.apply(0, r.flatSpot) / .5); }, say:function(r){ return Math.max.apply(0, r.flatSpot) > .3 ? "A flat spot from locked wheels. It thumps." : "Evens out the wear between front and rear."; }, why:"The driven and steered wheels wear faster. Swapping them makes a set last.", run:function(r){ var t = r.tread, m = (t[0] + t[1] + t[2] + t[3]) / 4; r.tread = [m, m, m, m]; r.flatSpot = r.flatSpot.map(function(f){ return f * .3; }); } },
  { id:"plug", name:"Patch the tire", cost:25, parts:8, on:function(){ return !!X.R && Math.max.apply(0, X.R.nail) > 0; }, at:function(){ return 1.4; }, say:function(r){ return "A nail in the " + X.byName.tires.NAMES[r.nail.indexOf(Math.max.apply(0, r.nail))].toLowerCase() + " tire. It loses air slowly."; }, why:"A slow leak becomes a flat at the worst moment.", run:function(r){ r.nail = [0, 0, 0, 0]; r.psi = r.psi.map(function(p){ return Math.max(p, 32); }); } },
  { id:"shocks", name:"Shock absorbers", cost:380, parts:220, at:function(r){ return r.shocks / .7; }, say:function(r){ return r.shocks > .6 ? "They leak. The car floats and bounces." : "Firm."; }, why:"They hold the tires down on bumps. Potholes and jumps kill them.", run:function(r){ r.shocks = 0; } },
  { id:"wiper", name:"Wiper blades", cost:30, parts:16, at:function(r){ return r.wiper; }, say:function(r){ return r.wiper > .9 ? "Torn, they smear." : "Wipe clean."; }, why:"Ice and a dry windshield tear the rubber.", run:function(r){ r.wiper = 0; } },
  { id:"cabin", name:"Cabin filter", cost:40, parts:15, at:function(r){ return r.cabinFilter; }, say:function(r){ return r.cabinFilter > 1 ? "Full of leaves." : "Clean enough."; }, why:"The windows clear faster when air gets through.", run:function(r){ r.cabinFilter = 0; } },
  { id:"acgas", name:"Refill the A/C", on:function(){ return !X.old(); }, cost:110, parts:45, at:function(r){ return r.gas < .4 ? 1.2 : 1 - r.gas; }, say:function(r){ return pct(r.gas) + " full."; }, why:"A few percent leak out every year.", run:function(r){ r.gas = 1; } },
  { id:"under", name:"Wash and wax the underside", cost:75, parts:20, at:function(r){ return Math.max(r.salt / .6, r.under / .7); }, say:function(r){ return r.under > .5 ? "Rust is starting on the seams." : r.salt > .3 ? "Covered in road salt." : "Clean."; }, why:"Winter salt eats the metal and the wiring.", run:function(r){ r.salt = 0; r.under = Math.max(0, r.under - .35); } }
];
var jobOn = function(j){ return !j.on || j.on(); }, byId = function(id){ return JOBS.find(function(j){ return j.id === id; }); };
function due(){ var r = X.R; if (!r) return []; return JOBS.filter(jobOn).map(function(j){ return { j:j, at:j.at(r) }; }).filter(function(q){ return q.at >= .9; }).sort(function(a, b){ return b.at - a.at; }); }
var price = function(j, self){ var r = X.R; return self ? typeof j.parts === "function" ? j.parts(r) : j.parts : j.cost + (j.id === "oil" ? Math.max(0, (X.oil.of(r).price || 45) - 45) : 0); };
/* the whole bill: a tenth off for more than one job. What can't wait is free for a player with no money */
function bill(l, self){ var n = l.reduce(function(a, j){ return a + price(j, self); }, 0); if (l.length > 1 && !self) n = Math.round(n * .09) * 10; return n > S.money && l.some(function(j){ return j.at(X.R) >= 1.3; }) ? 0 : n; }
function doJobs(l, self){
  var r = X.R; if (!r || !l.length) return false; var n = bill(l, self); if (n && !spendMoney(n, l.length > 1 ? "the service" : l[0].name.toLowerCase())) return false;
  l.forEach(function(j){ j.run(r); X.log((self ? "Did it yourself: " : "") + j.name, price(j, self)); }); X.wear0(); if (X.byName.obd) X.byName.obd.look(true); X.save(); if (window.__saveGame) __saveGame(); if (window.sfx) sfx("ratchet"); return true;
}
X.did = function(what){ var r = X.R; if (!r) return; if (what === "oil"){ r.oilAge = 0; r.filter = 0; r.water = 0; r.sludge = Math.max(0, r.sludge - .25); } };
/* at the pump: which gas goes in. Better gas costs more; REAL.service.pump(grade) is called by the gas station */
var GRADE = [{ n:"Regular 87", add:0 }, { n:"Plus 89", add:.35 }, { n:"Premium 93", add:.75 }, { n:"Race 100", add:3.2 }];
var price0 = GAS.price; GAS.price = function(){ var p = price0.apply(GAS, arguments), r = X.R; return r && !eng().electric && !eng().diesel ? Math.max(1, p + GRADE[grade(r)].add - GRADE[wantsOctane()].add) : p; };
X.service = { JOBS:JOBS, LIFE:LIFE, due:due, bill:bill, price:price, run:doJobs, get:byId, on:jobOn, LEAKS:LEAKS, GRADE:GRADE, wants:wantsOctane, grade:grade, dueNow:function(){ return due().map(function(q){ return q.j; }); } };
})();
