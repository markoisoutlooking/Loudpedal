
/* =====================================================================
   TRIP COMPUTER AND FAULT CODES.
   Trip: distance, time, average speed, fuel used, range from how you have
   really been driving, and a warning when the road can be icy.
   Codes: the car's computer checks its sensors all the time. A fault has
   to show twice before it is stored and the check engine lamp comes on;
   the moment it was stored is frozen with it (speed, revs, temperature).
   A fault that stays away for three drives clears itself. Reading,
   clearing and the readiness checks are on the Car check page.
   Cars from before 1996 have no plug for a scanner: they show less.
   ===================================================================== */
(function(){
"use strict";
var X = REAL, tell = X.tell, w = function(k){ return CARS.now()[k] || 0; }, sy = X.byName;

/* ================= trip ================= */
var T0 = function(){ return { km:0, t:0, fuel:0, move:0, top:0, start:Date.now(), stops:0 }; }, use = 0, last = 0, iceAt = -999, econ = [];
/* gallons in a full tank, or kWh */
var tank = function(){ return GAS.units(); };
X.sys("trip", {
  slow:function(d, r){
    var v = Math.abs(S.speed), T = r.trip && typeof r.trip.km === "number" ? r.trip : r.trip = T0(), on = S.engineOn; if (S.mode === "dyno") return; var km = v > .3 ? v * d / 1000 : 0, f = Math.max(0, Math.min(1, last - S.fuel)); last = S.fuel;
    if (on || v > .5){ T.t += d; if (v > 1) T.move += d; T.km += km; T.fuel += f; T.top = Math.max(T.top, v); } if (v < .2 && r.rolled){ T.stops++; r.rolled = 0; } if (v > 4) r.rolled = 1;
    /* two sums over the last few km: percent of the tank (for the range; the game's tank empties faster than a real one)
       and what this engine really burns, from its power and revs, as grams or, electric, as kWh (for the economy) */
    var kw = Math.max(0, (S.clutchTorque || 0) * S.rpm / 9549), real = !on ? 0 : eng().electric ? (kw + .4) * d / 3600 : S.throttle < .04 && v > 3 && S.rpm > eng().idle + 700 ? 0 : (kw * 250 + S.rpm * .9) / 3600 * d; T.real = (T.real || 0) + real;
    use += km; r.eKm = (r.eKm || 0) * Math.pow(.5, km / 2.5) + km; r.eF = (r.eF || 0) * Math.pow(.5, km / 2.5) + f; r.eR = (r.eR || 0) * Math.pow(.5, km / 2.5) + real; if (use > .25){ use = 0; econ.push(r.eKm ? r.eR / r.eKm : 0); if (econ.length > 48) econ.shift(); }
    /* below 3 degrees a wet road can be ice */
    var o = X.air(); if (X.street() && !X.old() && o < 3.2 && S.engineOn && v > 5 && Date.now() - iceAt > 9e5){ iceAt = Date.now(); if (typeof beep === "function") beep(1180, .12, .04); tell("ice", 5, X.tempText(o) + " outside. The road can be icy.", false, true); } X.lamp("ice", X.street() && !X.old() && o < 3.2 && S.engineOn, "#7fd0ff");
  },
  back:function(r, m){ last = S.fuel; if (m > 240) r.trip = T0(); },
  reset:function(){ if (X.R) X.R.trip = T0(); econ = []; }, econ:function(){ return econ; },
  range:function(r){ var per = r.eKm > .6 && r.eF > 0 ? r.eF / r.eKm : eng().electric ? .62 : .55; return S.fuel / Math.max(.05, per); },
  /* miles per gallon, litres per 100 km, or per kWh */
  eco:function(per){ if (!(per > 0)) return "–"; var u = eng().electric ? per : per / 2800; if (eng().electric) return S.units === "mph" ? Math.min(99, .6214 / u).toFixed(1) + " mi/kWh" : (u * 100).toFixed(1) + " kWh/100 km"; return S.units === "mph" ? Math.min(199, .6214 / u).toFixed(1) + " mpg" : (u * 378.5).toFixed(1) + " L/100 km"; },
  gallons:function(p){ var u = p / 100 * tank(); return eng().electric ? u.toFixed(1) + " kWh" : S.units === "mph" ? u.toFixed(2) + " gal" : (u * 3.785).toFixed(1) + " L"; }
});

/* ================= fault codes =================
   [what the scanner prints, what it means in plain words, what to do, job on the Car check page or in the workshop, how to see it] */
var G = function(f){ return function(r){ return !eng().electric && f(r); }; }, C = {
  P0100:["Mass air flow circuit","The computer isn't sure how much air comes in.","Change the air filter, then clear the code.","air",G(function(r){ return r.air > 1.5; })],
  P0113:["Intake air temperature high","The air going in is very hot, so the engine makes less power.","Let it cool, drive in moving air.","",G(function(){ return (S.chargeTemp || 30) > 105; })],
  P0117:["Coolant temperature low input","The engine water is colder than it should be after this long.","The thermostat hangs open.","thermo",G(function(r){ return r.thermo >= 1 && r.thermo < 2 && r.ran > 90; })],
  P0128:["Coolant below thermostat temperature","It never reaches its working heat. That costs fuel and wears the engine.","New thermostat.","thermo",G(function(r){ return r.thermo >= 1 && r.thermo < 2 && r.ran > 140 && S.temp < 74; })],
  P0118:["Coolant temperature high input","The cooling can't keep up.","Check coolant level, fan and thermostat.","coolant",G(function(){ return S.temp > 114; })],
  P0171:["System too lean, bank 1","Too little fuel for the air.","A fuel filter or a tired pump.","fuelf",G(function(r){ return r.fuelFilter > 1.25; })],
  P0172:["System too rich, bank 1","Too much fuel. It smokes black and washes oil off the walls.","Look at the air filter and the mixture.","air",G(function(r){ return r.air > 1.3 || (S.tuneMix || 100) > 110; })],
  P0087:["Fuel rail pressure too low","The engine asks for more fuel than arrives.","New fuel filter.","fuelf",G(function(r){ return r.fuelFilter > 1.5; })],
  P0230:["Fuel pump circuit","The fuel pump gets no power.","Change its fuse.","fuses",G(function(){ return sy.electrics.dead("pump"); })],
  P0234:["Turbo overboost","More boost than the engine was built for.","Turn the boost down on the Tune page.","",G(function(){ var t = eng().turbo; return t && S.boost > t.maxBoost * 1.28; })],
  P0299:["Turbo underboost","The turbo can't build its pressure.","The turbo is worn.","turbo",G(function(){ return eng().turbo && w("wTurbo") > 22; })],
  P0300:["Random misfire","Cylinders miss beats, now here, now there.","Start with the spark plugs.","plugs",G(function(r){ return S.plugFoul > .6 || r.plugAge > 1.5; })],
  P0301:["Cylinder 1 misfire","One cylinder doesn't pull with the others.","A broken piston or a burnt valve.","pistons",G(function(){ return S.pistonBroken; })],
  P0325:["Knock sensor","It hears the engine pinging and pulls the timing back.","Better gas, less boost, or let it cool.","",G(function(){ return !X.old() && S.knock > .5; })],
  P0335:["Crankshaft position sensor","The revs jumped far past the red line.","Have the engine looked at.","bearings",G(function(){ return S.valveFloat > 0; })],
  P0380:["Glow plug circuit","The engine was started before the plugs were hot.","Wait for the lamp.","",G(function(r){ return eng().diesel && r.early; })],
  P0401:["Exhaust recirculation flow","Soot has narrowed the pipe.","A long warm drive burns it off.","",G(function(r){ return eng().diesel && r.sludge > .55; })],
  P0420:["Catalyst below threshold","The catalytic converter doesn't clean as it should. Oil and misfires kill it.","Fix what burns oil first.","pistons",G(function(){ return w("wPiston") > 26; })],
  P0442:["Small leak in the fuel vapor system","Often just the gas cap.","Close the cap until it clicks, then clear the code.","cap",G(function(r){ return !!r.capLoose; })],
  P0480:["Cooling fan 1 circuit","The fan doesn't answer.","Change its fuse.","fuses",G(function(){ return sy.electrics.dead("fan"); })],
  P0505:["Idle control","The idle wanders up and down.","Air filter and plugs, then clear it.","air",G(function(r){ return r.air > 1.7 || S.hurt > .4; })],
  P0520:["Oil pressure sensor","Oil pressure is lower than it should be.","Check the oil at once.","oil",G(function(){ return S.engineOn && S.rpm > 1700 && S.oilPressure < 1; })],
  P0521:["Oil pressure range","Worn bearings let the oil run out at the sides.","New crank bearings.","bearings",G(function(){ return w("wBearing") > 24; })],
  P0522:["Oil life at zero","The computer counted heat, revs and cold starts. This oil is used up.","Oil and filter.","oil",G(function(r){ return r.oilAge > 1.2; })],
  P0560:["System voltage","The voltage in the car is too low.","Look at battery and alternator.","battery",function(){ return S.engineOn && S.voltage < 12.3; }],
  P0562:["Charging system","The alternator doesn't keep up.","New alternator or belt.","alt",G(function(r){ return r.alt > .85 || S.beltBroken; })],
  P0563:["Battery weak","It drops too far while the starter turns.","New battery.","battery",function(r){ return r.batAge > 1.05; }],
  P0615:["Starter relay","The starter turns slower than it should.","New starter, or thinner oil in winter.","starter",G(function(r){ return r.starter > .9; })],
  P0700:["Gearbox computer","The gearbox has stored a fault of its own.","Look for the other code.","box",function(){ return S.gearboxDmg > .45 || S.boxBroken; }],
  P0218:["Gearbox oil overheated","The oil in the automatic got past 130 degrees.","Let it cool, then change the oil.","box",G(function(r){ return r.tBox > 134; })],
  P0730:["Wrong gear ratio","The gearbox slips: the revs don't fit the speed.","Gearbox oil, or the clutch.","box",G(function(r){ return S.clutchWear > .72 || r.boxOil > 1.8; })],
  P0A7F:["Battery pack worn","The big battery holds clearly less than when it was new.","Nothing to fix. Charge to 80% and keep it cool.","",function(r){ return eng().electric && r.pack > .5; }],
  P0A9C:["Battery pack temperature","The big battery is outside its good range.","Drive gently until it is between 18 and 45 degrees.","",function(r){ return eng().electric && (r.tPack > 50 || r.tPack < -8); }],
  B1318:["Headlight circuit","A headlight draws no current.","Change the bulb or the fuse.","fuses",function(){ return S.headlightOut || sy.electrics.dead("lampL") || sy.electrics.dead("lampR"); }],
  B1217:["Horn circuit","The horn draws no current.","Change its fuse.","fuses",function(){ return sy.electrics.dead("horn"); }],
  B1411:["Wiper motor","The wiper motor doesn't answer.","Change its fuse.","fuses",function(){ return sy.electrics.dead("wiper"); }],
  B1249:["Heater fan","No air comes from the vents.","Change its fuse.","fuses",function(){ return sy.electrics.dead("blower"); }],
  B1476:["A/C pressure low","Too little refrigerant left to cool.","Refill the A/C.","acgas",function(r){ return !X.old() && r.gas < .4; }],
  C0035:["Wheel speed, front left","This wheel turns differently from the others.","A soft tire or a flat spot.","rotate",function(r){ return r.flatSpot[0] > .55 || r.flatSpot[1] > .55; }],
  C0110:["ABS pump circuit","ABS is off. The brakes still work, but the wheels can lock.","Change its fuse.","fuses",function(){ return sy.electrics.dead("abs"); }],
  C0221:["Brake temperature","The brakes got hot enough to boil their fluid.","New brake fluid.","fluid",function(r){ return r.vapor > .5; }],
  C0267:["Brake wear","The pads are down to the last bit.","New brake pads.","pads",function(){ return S.pads > CHASSIS.THIN; }],
  C0750:["Tire pressure","One tire is far below the others.","Pump it up and look for a nail.","psi",function(r){ return sy.tires.low(r) < 24; }],
  C1145:["Steering angle","The wheels don't point where the steering says.","Wheel alignment.","align",function(){ return Math.abs(S.align) > .25; }],
  U0100:["No talk with the engine computer","The voltage fell so low that the computer dropped out.","Charge the battery, then clear the code.","battery",function(){ return S.engineOn && S.voltage < 11.2; }]
};
var seen = {}, t = 0, serious = /^(P0118|P0301|P0520|P0087|P0218|P0230|C0221|P0562)$/;
function freeze(){ return { v:Math.round(Math.abs(S.speed) * 3.6), rpm:Math.round(S.rpm / 10) * 10, temp:Math.round(S.temp), load:Math.round((S.load || 0) * 100), volt:Math.round((S.voltage || 12.6) * 10) / 10, gear:S.gear | 0 }; }
function look(quiet){
  var r = X.R; if (!r) return; for (var id in C){ var on = false; try{ on = !!C[id][4](r); }catch(e){} var c = r.codes.find(function(q){ return q.id === id; });
    if (on){ if (c){ c.live = true; c.gone = 0; } else if ((seen[id] = (seen[id] || 0) + 1) >= (quiet ? 1 : 2) && r.codes.length < 14){ r.codes.push({ id:id, km:r.km, live:true, f:freeze() }); seen[id] = 0; if (!quiet && !X.old() && serious.test(id)) tell("code", 40, "Fault stored: " + id + ". " + C[id][1], false); } } else { seen[id] = 0; if (c) c.live = false; } }
}
/* the car's own tests: each needs a certain kind of drive before it is done */
var READY = { misfire:["Misfire","Any drive over a minute"], fuel:["Fuel system","Steady driving when warm"], cat:["Catalyst","Three minutes warm on the open road"], evap:["Fuel vapor","A cold start with the tank between 15 and 85%"], o2:["Oxygen sensors","Lift off the gas a few times when warm"], egt:["Exhaust recirculation","Slow down from 50 mph without braking"] };
X.sys("obd", {
  C:C, READY:READY, look:look, live:function(){ return X.R ? X.R.codes.filter(function(c){ return c.live; }) : []; }, stored:function(){ return X.R ? X.R.codes : []; },
  clear:function(){ var r = X.R; if (!r) return; r.codes = []; r.ready = {}; seen = {}; r.capLoose = 0; },
  slow:function(d, r){
    if ((t += d) > 1.5){ t = 0; look(); } var q = r.ready || (r.ready = { misfire:1, fuel:1, cat:1, evap:1, o2:1, egt:1 }), v = Math.abs(S.speed), up = function(k, n){ if ((q[k] || 0) < 1) q[k] = Math.min(1, (q[k] || 0) + n); };
    if (!S.engineOn || eng().electric) return; up("misfire", d / 60); if (S.temp > 78){ if (S.throttle > .15 && S.throttle < .7 && v > 8) up("fuel", d / 70); if (v > 18) up("cat", d / 170); if ((r.gasW || 0) > .4 && S.throttle < .05) up("o2", .2); if (v > 11 && v < 23 && S.throttle < .03 && S.brake < .05) up("egt", d / 6); } r.gasW = S.throttle; if (r.ran > 8 && r.ran < 9 && S.fuel > 15 && S.fuel < 85 && S.temp < 60) up("evap", 1);
  },
  back:function(r, m){ if (m < 30) return; r.codes = r.codes.filter(function(c){ if (c.live) return true; c.gone = (c.gone || 0) + 1; return c.gone < 3; }); if (!X.old() && !eng().electric && r.gasW !== undefined && Math.random() < .015) r.capLoose = 1; }
});
/* the check engine lamp also knows the stored codes: soft ones only light it, they never flash */
var mil = ""; X.sys("mil", { step:function(){ if (mil && !S.celReason) S.celReason = mil; }, slow:function(d, r){ var l = X.old() ? null : r.codes.find(function(c){ return c.live && /^P/.test(c.id); }); mil = l ? l.id : ""; } });
})();
