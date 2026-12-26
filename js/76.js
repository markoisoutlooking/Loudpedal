
/* =====================================================================
   GEARBOX, AXLES AND ELECTRIC DRIVE.
   Gearbox oil is thick when cold: shifts are slow and stiff for the first
   minute, a manual refuses second for a moment. An automatic heats its
   oil whenever the converter slips; past 130 degrees it starts to slip
   itself and shifts late. Torque converters lock at cruising speed.
   Newer cars hold you on a hill for two seconds, and switch the engine
   off at a long stop once everything is warm.
   Electric: a cold battery gives less power and takes back almost
   nothing, a hot one is held back too, charging slows as it fills, and
   heating the cabin costs range.
   ===================================================================== */
(function(){
"use strict";
var X = REAL, tell = X.tell, put = X.put, chip = X.chip, snd = function(n, o){ if (window.sfx) try{ sfx(n, o); }catch(e){} };
var hold = 0, stopT = 0, stopped = 0, said = 0, lastGear = 0, crunch = 0, conv = 0;
var B = X.sys("box", {
  locked:false, holding:function(){ return hold > 0; }, idleStop:function(){ return stopped > 0; },
  step:function(dt, r){
    var E = eng(), v = Math.abs(S.speed); if (E.electric) return;
    /* hill hold: the brakes stay on for two seconds after you let go */
    if (carHasAids()){ var up = gradeAccel(); if (S.brake > .3 && v < .15 && Math.abs(up) > .35 && effGear() !== 0) hold = 2; else if (S.throttle > .16 || S.handbrake || v > 1.2 && hold < 1.9) hold = 0; if (hold > 0 && S.brake < .1){ hold -= dt; S.speed = 0; if (hold <= 0 && S.throttle < .1) tell("hh", 60, "Hill hold let go. Your turn on the pedals.", false, true); } }
    /* cold synchros: the first shift into second or third grates if it is rushed */
    if (S.gear !== lastGear){ if (!S.auto && lastGear > 0 && S.gear === lastGear + 1 && S.gear <= 3 && r.tBox < 22 && S.rpm > E.redline * .62 && S.time - crunch > 6){ crunch = S.time; S.gearboxDmg = Math.min(1, S.gearboxDmg + .0015); S.shake = Math.max(S.shake, .16); if (typeof audioGrind === "function") audioGrind(); tell("synchro", 90, "The gearbox oil is still cold. Shift slowly for the first few minutes.", false); } lastGear = S.gear; }
  },
  slow:function(d, r){
    var E = eng(), v = Math.abs(S.speed), o = X.air(), on = S.engineOn && !(S.cranking > 0), cool = .010 + .0016 * v; if (E.electric){ X.lamp("gear", false); return; }
    /* heat: the converter's slip, or just the gears stirring the oil */
    var slip = S.auto && on && effGear() !== 0 ? clamp(Math.abs(S.rpm - (S.wheelRpm || 0)) / 2600, 0, 1) * (.15 + S.throttle) : 0; this.locked = S.auto && v > 17 && S.throttle < .55 && r.tBox > 35; if (this.locked) slip *= .15;
    var q = (on ? .10 + .35 * clamp(v / 30, 0, 1) + (S.load || 0) * .55 : 0) + slip * 3.4 * clamp((S.load || 0) + .3, 0, 1.2) + (r.tBox < S.temp - 25 && S.temp > 70 ? .42 : 0); r.tBox += d * (q - (r.tBox - o) * cool * .6);
    r.tBox = clamp(r.tBox, -45, 175); r.boxOil = Math.min(3, r.boxOil + d * 1.1e-5 * (v > 1 ? 1 : .2) * (r.tBox > 115 ? Math.pow(2, (r.tBox - 115) / 11) : 1)); r.diffOil = Math.min(3, r.diffOil + d * 7e-6 * (v > 1 ? 1 : 0) * (1 + 2 * (S.slip || 0)));
    var stiff = clamp((26 - r.tBox) / 45, 0, 1), hot = clamp((r.tBox - 128) / 26, 0, 1), age = clamp((r.boxOil - 1) / 1.2, 0, 1); put("shift", "oil", 1 + .75 * stiff + .55 * age + .5 * hot); put("load", "box", on && effGear() !== 0 ? 5 * stiff : 0); put("torque", "boxhot", S.auto ? 1 - .22 * hot - .05 * age * (S.throttle > .6 ? 1 : 0) : 1);
    if (hot > .15){ S.gearboxDmg = Math.min(1, S.gearboxDmg + d * .0006 * hot); tell("boxhot", 80, S.auto ? "The automatic's oil is too hot. Ease off, it's starting to slip." : "The gearbox is very hot.", true); } X.lamp("gear", hot > .05 || S.boxBroken, "#ffb52e");
    if (age > .4) tell("boxold", 700, "The shifts are getting lazy. The gearbox oil is old.", false);
    /* worn engine mounts: the whole engine rocks when the gas goes on and off */
    if (S.throttle > .8 && (r.gasWas || 0) < .3 && v < 20){ r.mounts = Math.min(1, r.mounts + .0004); if (r.mounts > .4) S.shake = Math.max(S.shake, .12 * r.mounts); } r.gasWas = S.throttle;
    /* power through a turned front wheel wears its joints */
    if (S.drivetrain !== "rwd" && S.throttle > .8 && Math.abs(S.steer || 0) > .5 && v < 14) r.cv = Math.min(1, r.cv + d * .0015); if (r.cv > .6 && Math.abs(S.steer || 0) > .5 && v < 12 && Math.random() < d * 3) snd("relay_click", { gain:.35 });
    /* auto stop: a newer car, everything warm, battery good, brake held at a stop */
    var may = !X.old() && carHasAids() && S.auto && S.mode !== "dyno" && X.street() && !S.chase && !S.career_run && (BODIES[S.bodyIdx] || {}).tier !== "Exotic" && S.driveMode !== "track" && S.temp > 72 && S.temp < 103 && S.oilTemp > 60 && S.battery > 12.2 && r.frost < .05 && Math.abs(r.tCabin - X.D.cabin.want) < 7 && S.fuel > 0 && !S.pull && !S.help;
    if (on && v < .1 && S.brake > .4 && S.throttle < .02 && may) stopT += d; else stopT = 0; if (stopT > 3.2){ stopT = 0; stopped = 1; S.engineOn = false; S.rpm = 0; S.stalled = false; if (typeof refreshStartUI === "function") refreshStartUI(); }
    if (stopped){ if (S.engineOn || S.cranking > 0) stopped = 0; else if (S.brake < .15 || S.throttle > .05 || S.battery < 11.9 || S.temp < 70 || stopped++ > 900){ stopped = 0; var sel = S.autoSel; S.engineOn = true; S.rpm = E.idle + 200; S.startGrace = 1; S.autoSel = sel; snd("starter_in", { gain:.5 }); if (typeof refreshStartUI === "function") refreshStartUI(); r.starter += .0002; r.starts++; } }
    if (stopped) chip("stop", 4, "Engine off at the stop. Let go of the brake to go.", undefined, "#43e07b"); else chip("stop");
  },
  park:function(){ stopped = 0; stopT = 0; hold = 0; }
});

/* ================= the electric car ================= */
var P = X.sys("pack", {
  power:function(r){ var t = r.tPack; return clamp(t < 18 ? .52 + .48 * smooth(clamp((t + 14) / 32, 0, 1)) : t > 46 ? 1 - .55 * clamp((t - 46) / 14, 0, 1) : 1, .3, 1) * (S.fuel < 12 ? .55 + .45 * S.fuel / 12 : 1) * (1 - .12 * r.pack); },
  /* how fast it takes charge, 0 to 1: slow when cold, slower and slower above 80% */
  charge:function(r){ var t = r.tPack, c = S.fuel; return clamp(t < 22 ? .22 + .78 * clamp((t + 5) / 27, 0, 1) : t > 48 ? .6 : 1, .15, 1) * (c < 10 ? .8 : c < 55 ? 1 : c < 80 ? 1 - .5 * (c - 55) / 25 : Math.max(.08, .5 - .42 * (c - 80) / 20)); },
  regen:function(r){ return clamp((r.tPack + 2) / 20, .1, 1) * clamp((99 - S.fuel) / 6, .05, 1); },
  slow:function(d, r){
    var E = eng(); if (!E.electric){ X.lamp("turtle", false); return; } var o = X.air(), v = Math.abs(S.speed), on = S.engineOn, w = (S.load || 0), k = this.power(r);
    /* current warms it, the car's own cooling and heating hold it between 15 and 35 */
    r.tPack += d * ((on ? .10 + 1.35 * w * w : 0) + (on && r.tPack < 12 ? .16 : 0) - (r.tPack > 32 && on ? .32 * clamp((r.tPack - 32) / 10, 0, 1) : 0) - (r.tPack - o) * .0009); r.tPack = clamp(r.tPack, -35, 70); put("torque", "pack", k); if (on && r.tPack < 12) S.fuel = Math.max(0, S.fuel - d * .004);
    r.pack = Math.min(1, r.pack + d * 1.5e-7 * (r.tPack > 42 ? 6 : 1) * (S.fuel > 92 ? 2 : 1));
    /* the game slows an electric car by 1.1 a second when you lift: a cold or full battery can't take that in */
    if (S.throttle < .04 && v > 2 && S.brake < .8 && on){ var g = this.regen(r); if (g < .98) S.speed += Math.sign(S.speed) * 1.1 * (1 - g) * d; S.fuel = Math.min(100, S.fuel + v * 1.1 * g * effMass() * d / 3.6e6 / GAS.KWH * 100 * .7 * 6); }
    if (k < .93 && on && X.street()) chip("pack", 4, r.tPack < 18 ? "Cold battery, " + Math.round(k * 100) + "% power" : r.tPack > 46 ? "Hot battery, " + Math.round(k * 100) + "% power" : "Low charge, " + Math.round(k * 100) + "% power", k, r.tPack < 18 ? "#6db7ff" : "#ffb52e"); else chip("pack"); X.lamp("turtle", k < .72 && on, "#ffb52e");
    if (r.tPack < 6 && S.throttle < .04 && v > 9) tell("regen", 240, "The battery is too cold to take energy back, so the car rolls on.", false);
  },
  back:function(r, m){ if (eng().electric){ var h = m / 60; S.fuel = Math.max(Math.min(S.fuel, 4), S.fuel - h * .006); } }
});
/* at the charging station the same limits hold */
if (window.GASUI && window.uiLoop){ var f0 = -1, t0 = 0; setInterval(function(){ var r = X.R, open = document.getElementById("uiGas"), e = eng(); if (!r || !e.electric || !open || !open.classList.contains("open")){ f0 = -1; return; } if (f0 >= 0 && S.fuel > f0){ var got = S.fuel - f0, may = got * Math.max(.35, P.charge(r)); S.fuel = f0 + may; r.tPack = Math.min(48, r.tPack + may * .18); } f0 = S.fuel; }, 120); }
})();
