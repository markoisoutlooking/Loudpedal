
/* =====================================================================
   BATTERY, ALTERNATOR, FUSES.
   Everything that is switched on asks for amps. The alternator gives what
   its size and the revs allow, the battery gives the rest or is charged.
   - at idle with everything on, an old car's alternator falls behind
   - a newer car charges hard when you lift off and hardly at all on full
     gas, so the engine has its power for itself
   - lamps left on in an old car empty the battery while it stands; a
     newer one switches them off
   - cold takes current away, age takes capacity away, heat ages it
   - ten fuses. One that burns takes its own things with it until it is
     changed on the Car check page
   S.battery (volts at rest) stays the number the rest of the game uses.
   ===================================================================== */
(function(){
"use strict";
var X = REAL, tell = X.tell, put = X.put;

/* ---------- sizes: alternator amps and battery amp hours ---------- */
function size(){
  var b = BODIES[S.bodyIdx] || {}, E = eng(), big = effMass() > 2600; if (E.electric) return { alt:130, ah:45, old:false, name:"Converter" };
  if (X.old()) return { alt:E.cyl >= 8 ? 63 : 45, ah:55, old:true, name:"Alternator" };
  return { alt:big ? 200 : b.tier === "Exotic" ? 180 : E.cyl <= 4 ? 110 : 150, ah:E.diesel ? 95 : big ? 100 : E.cyl <= 4 ? 60 : 75, old:false, name:"Alternator" };
}
/* ---------- fuses: amps, what is behind them, and what the driver notices ---------- */
var FUSE = {
  fan:{ a:30, name:"Cooling fan", col:"#4fb45a", sign:"The engine gets hot in slow traffic." }, wiper:{ a:20, name:"Wipers", col:"#ffd21f", sign:"The wipers don't move." },
  lampL:{ a:10, name:"Left headlight", col:"#e2362b", sign:"The left light is out." }, lampR:{ a:10, name:"Right headlight", col:"#e2362b", sign:"The right light is out." },
  horn:{ a:15, name:"Horn", col:"#3f8fe0", sign:"The horn is silent." }, radio:{ a:10, name:"Radio", col:"#e2362b", sign:"The radio is dead." },
  blower:{ a:30, name:"Heater fan", col:"#4fb45a", sign:"No air comes from the vents." }, pump:{ a:15, name:"Fuel pump", col:"#3f8fe0", sign:"It cranks but doesn't fire." },
  abs:{ a:25, name:"ABS", col:"#e8e8e8", sign:"The ABS lamp stays on." }, stop:{ a:10, name:"Brake lights", col:"#e2362b", sign:"The brake lights are out." }
};
var dead = function(k){ return !!(X.R && X.R.fuse.indexOf(k) >= 0); };
function burn(k, why){ var r = X.R; if (!r || dead(k)) return false; if (k === "fan" && X.old() && S.temp > 0 && !electricFan()) return false; r.fuse.push(k); if (window.sfx) sfx("relay_click"); tell("fuse" + k, 5, "A fuse burned out. " + (why || FUSE[k].sign), true); if (X.byName.obd) X.byName.obd.look(); return true; }
function change(k){ var r = X.R; if (!r) return; r.fuse = r.fuse.filter(function(q){ return q !== k; }); }
var electricFan = function(){ return !X.old() || !!eng().electric; };

/* ---------- what is on right now, in amps at 13.5 volts ---------- */
function loads(r){
  var on = S.engineOn && !(S.cranking > 0), z = size(), E = eng(), key = on || (S.keyPos || 0) >= 2, L = [], add = function(id, name, a){ if (a > 0) L.push({ id:id, name:name, a:a }); };
  if (on) add("ecu", E.diesel ? "Injection and computer" : z.old ? "Ignition" : "Computers and ignition", z.old ? 5 : E.diesel ? 26 : 17);
  if (on && !E.electric && !z.old) add("pump", "Fuel pump", dead("pump") ? 0 : 7);
  var li = headlightsOn(PX.dark) && (key || z.old && S.headlights === "on"); if (li){ add("lamps", "Headlights", (dead("lampL") ? 0 : 1) * (z.old ? 5 : 3) + (dead("lampR") || S.headlightOut ? 0 : 1) * (z.old ? 5 : 3) + 4); }
  if (key && S.wipe) add("wiper", "Wipers", dead("wiper") ? 0 : (S.wipe > 1 ? 7 : 4) + 6 * r.frost); if (S.brake > .1 && key) add("stop", "Brake lights", dead("stop") ? 0 : z.old ? 4 : 1.5);
  if (S.hazard || S.signal) add("blink", "Turn signals", z.old ? 3 : 1); if (S.honking) add("horn", "Horn", dead("horn") ? 0 : 8);
  var cl = X.byName.climate, q = cl && cl.now ? cl.now : null; if (q && on){ add("blower", "Heater fan", dead("blower") ? 0 : 3 + 17 * q.fan * q.fan); add("glass", "Windshield heating", q.glass ? 14 : 0); add("ac", "A/C clutch", q.comp ? 4 : 0); add("seat", "Seat heating", X.D.cabin.seat * 2.4); if (q.ptc) add("ptc", "Electric heater", 24); }
  var co = X.byName.cooling; if (co && co.fanOn && electricFan() && !dead("fan")) add("fan", "Cooling fan", co.fanOn > 1 ? 32 : 18);
  if (S.look && S.look.glow && key) add("glow", "Light under the car", 3); if (key) add("radio", "Radio", dead("radio") ? 0 : 3); if (S.absPulse) add("abs", "ABS pump", dead("abs") ? 0 : 22);
  if (X.start.glow()) add("glowp", "Glow plugs", 75);
  return L;
}
/* amps the alternator can give at these revs, hot ones give less */
function altMax(r){ var z = size(), E = eng(); if (E.electric) return S.engineOn ? z.alt : 0; if (!S.engineOn || S.beltBroken || S.cranking > 0) return 0; var n = S.rpm * 2.4; return z.alt * clamp(1 - Math.exp(-(n - 900) / 1700), 0, 1) * (1 - .10 * clamp((S.temp - 95) / 25, 0, 1)) * clamp(1.15 - r.alt, 0, 1) * (r.belt > 1 && (S.cond === "rain" || S.cond === "storm") ? .82 : 1); }
var now = { out:0, use:0, net:0, list:[], cap:0, smart:1 }, belch = 0;

X.sys("electrics", {
  now:now, size:size, FUSE:FUSE, dead:dead, burn:burn, change:change, loads:loads,
  slow:function(d, r){
    var E = eng(), z = size(), L = loads(r), use = L.reduce(function(a, q){ return a + q.a; }, 0), can = altMax(r), v = S.battery, top = 12.75 - .75 * clamp(r.batAge - .35, 0, 1.2);
    /* newer cars choose when to charge: on the way down it is free */
    var coast = S.throttle < .04 && Math.abs(S.speed) > 5 && S.engineOn, smart = z.old || E.electric ? 1 : S.throttle > .92 ? .25 : coast ? 1.25 : .9;
    var want = use + clamp((top - v) * 60, 0, z.ah * .5) * smart, out = Math.min(can, smart < .5 && v > 12.3 ? use * .35 : want), net = out - use; now.out = out; now.use = use; now.net = net; now.list = L; now.cap = can; now.smart = smart;
    /* the engine carries the alternator: about a newton metre for every 9 amps. The part a normal car always carries is in the game's friction already */
    if (!E.electric) put("load", "alt", S.engineOn ? clamp((out - 28) * .085, -1.5, 13) : 0);
    /* a second here is about a minute for the battery. The older code (50) adds .02 a second while the engine runs and takes .004 while it doesn't: this corrects it */
    if (S.engineOn && !S.beltBroken){ var dv = net / z.ah * .022; S.battery = clamp(v - d * .02 + d * clamp(dv, -.05, .035), 10.2, top); }
    else if (!S.engineOn){ if (use > 1) S.battery = Math.max(10.2, v - d * use / z.ah * .012); }
    S.battery = Math.min(S.battery, Math.max(top, 10.6));
    if (S.engineOn && !S.beltBroken && net < -3){ S.voltage = Math.min(S.voltage, S.battery + .1); if (S.battery < 12.05) tell("drain", 90, r.alt > .7 ? "The alternator is worn out. The battery is running down." : "Everything is on and the revs are low. The battery is running down.", false); }
    if (S.engineOn && S.battery < 10.7 && !S.beltBroken && !E.electric){ S.engineOn = false; S.stalled = true; audioStall(); refreshStartUI(); tell("died", 20, "The battery is empty, so the spark died with it.", true); }
    /* wear: heat is what kills a battery, hours what kills an alternator */
    if (S.engineOn){ r.batAge = Math.min(2, r.batAge + d * 2.2e-5 * (1 + clamp((X.air() - 20) / 12, 0, 2))); r.alt = Math.min(1.2, r.alt + d * 2.6e-5 * (.5 + out / z.alt)); }
    /* fuses: a motor that can't move pulls too much */
    if (S.wipe && r.frost > .55 && S.engineOn && Math.random() < d * .05) burn("wiper", "The wipers were frozen to the glass.");
    if ((S.cond === "storm" || S.wet > .7) && r.under > .5 && Math.random() < d * .0008) burn(["horn", "lampL", "radio"][Math.floor(Math.random() * 3)], "Water got into the wiring.");
    if (S.honking){ belch += d; if (belch > 7 && X.old()) { belch = 0; burn("horn"); } } else belch = Math.max(0, belch - d * .3);
    if (dead("wiper") && S.wipe){ S.wipe = 0; tell("wfuse", 20, "The wipers don't move. Their fuse is gone.", false); }
    if (dead("lampL") && dead("lampR") && S.headlights !== "off") S.headlights = "off"; if (dead("abs") && S.absOn){ S.absOn = false; r.absBy = 1; } else if (!dead("abs") && r.absBy){ S.absOn = true; r.absBy = 0; }
    if (dead("pump") && S.engineOn && !X.old() && !E.electric){ r.starve = (r.starve || 0) + d; put("torque", "pump", clamp(1 - r.starve / 3, 0, 1)); if (r.starve > 3.4){ S.engineOn = false; S.stalled = true; audioStall(); refreshStartUI(); } } else { r.starve = 0; put("torque", "pump", 1); }
    /* mud and salt spray want washer fluid */
    if (S.wipe && (S.offroad || r.salt > .15 || S.cond === "snow") && Math.abs(S.speed) > 5) r.washer = Math.max(0, r.washer - d * .0018); X.lamp("washer", r.washer < .1 && !z.old, "#ffb52e");
    if (dead("stop") && S.brake > .4) tell("stopf", 200, "Your brake lights are out. The cars behind you can't see you stop.", false);
  },
  step:function(){ if (dead("horn") && S.honking) S.honking = false; if (window.CRANK && S.cranking > 0 && dead("pump") && CRANK.fires && !X.old() && !eng().electric){ CRANK.fires = false; CRANK.why = "nofuel"; } },
  /* parking: what stays on */
  park:function(r){ var z = size(); r.lightsLeft = z.old && S.headlights === "on" && !dead("lampL"); if (!z.old && S.headlights === "on" && !S.engineOn) S.headlights = "auto"; },
  back:function(r, m){
    var h = m / 60, z = size(), loss = h * (.0007 + .0009 * clamp((X.air() - 10) / 20, 0, 1)) * (1 + 2 * clamp(r.batAge - .7, 0, 1)); if (r.lightsLeft) loss += h * 9 / z.ah * 1.7;
    if (loss > .02) S.battery = Math.max(r.lightsLeft ? 10.5 : 11.5, S.battery - Math.min(loss, r.lightsLeft ? 2.2 : 1.1)); if (r.lightsLeft && S.battery < 11.6){ r.lightsLeft = false; S.headlights = "auto"; setTimeout(function(){ tell("left", 5, "You left the lights on. The battery is down to " + S.battery.toFixed(1) + " volts.", true); }, 900); } r.lightsLeft = false;
  }
});
/* the horn button of a car whose horn fuse is gone makes no sound */
if (typeof honkOwn === "function"){ var h0 = honkOwn; honkOwn = function(){ if (dead("horn")){ tell("hornf", 20, "Nothing. The horn's fuse is gone.", false, true); return; } return h0.apply(this, arguments); }; }
})();
