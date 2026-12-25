
/* =====================================================================
   COLD STARTS. What stands between a cold engine and a warm one:
     oil        thick when cold. Its viscosity follows the grade and the
                temperature (Walther's law), and the starter, the oil
                pump and the friction all feel it
     battery    gives less and less current as it gets colder
     diesel     needs its glow plugs first: the lamp says when
     old cars   a choke and a carburetor: pump the gas once or twice when
                cold, not at all when hot. Too much floods it. Then hold
                the gas down flat while it cranks, and it clears
     first oil  for a second or two after it fires the bearings run dry
     warm-up    fast idle, thin drops from the exhaust, a rev limit that
                climbs with the oil, white breath in cold air
     short trip water and fuel stay in the oil if it never gets hot
     hot start  a hot engine heats up more after you switch it off, and
                in an old car the fuel boils in the lines
   S.temp, S.cold and S.oilTemp are worked out in 10; the starter itself
   is 96c3. This file changes how the crank goes and adds the rest.
   ===================================================================== */
(function(){
"use strict";
var X = REAL, tell = X.tell, chip = X.chip, put = X.put, snd = function(n, o){ if (window.sfx) try{ sfx(n, o); }catch(e){} };

/* ---------- oil: centistokes at 40 and 100 degrees, and what it is for ---------- */
var OILS = [
  { id:"factory", name:"Factory fill", v:null },
  { id:"0w20", name:"0W-20", v:[44.8, 8.4], price:55, life:1.1, load:.80, note:"Thin as water in the cold and saves fuel. Too thin for a hard-driven big engine." },
  { id:"5w30", name:"5W-30", v:[61.7, 11.0], price:45, life:1.1, load:.92, note:"What most cars ask for. Starts well in winter." },
  { id:"5w40", name:"5W-40", v:[80.0, 14.0], price:60, life:1.2, load:1.0, note:"Holds up under a turbo or a diesel, and still flows in the cold." },
  { id:"10w40", name:"10W-40", v:[96.0, 14.4], price:35, life:.9, load:1.0, note:"The cheap all-round oil. Slow to flow below freezing." },
  { id:"15w40", name:"15W-40", v:[106, 14.6], price:32, life:1.0, load:1.02, note:"For trucks and older engines. Cold mornings are hard on it." },
  { id:"20w50", name:"20W-50", v:[155, 18.2], price:34, life:.9, load:1.08, note:"Thick. Fills the gaps in a tired old engine, but like honey in the snow." },
  { id:"10w60", name:"10W-60", v:[152, 23.0], price:95, life:1.0, load:1.18, note:"Racing oil. Stays strong when it's very hot." }
];
/* what the factory puts in: by kind of engine */
function rightOil(i){ var b = BODIES[i === undefined ? S.bodyIdx : i] || {}, E = eng(); return !carHasAids(i) ? 5 : E.diesel ? 3 : b.tier === "Exotic" ? 7 : E.turbo ? 3 : (E.cyl || 4) >= 8 ? 2 : 2; }
var gradeOf = function(r){ return OILS[r && r.oilGrade ? r.oilGrade : rightOil()] || OILS[2]; };
var L3 = function(v){ return Math.log10(Math.log10(v + .7)); };
/* centistokes of this oil at t degrees. Water in it and old age change it too */
function visc(o, t, r){ var T1 = 313.15, T2 = 373.15, B = (L3(o.v[0]) - L3(o.v[1])) / (Math.log10(T2) - Math.log10(T1)), A = L3(o.v[0]) + B * Math.log10(T1), z = Math.pow(10, A - B * Math.log10(Math.max(230, t + 273.15))); return Math.min(6e4, Math.pow(10, z) - .7) * (r ? (1 + .30 * r.sludge) * (1 - .22 * r.water) : 1); }
/* thickness against the oil this engine wants, both warm: 1 = just right */
function thick(r, t){ return visc(gradeOf(r), t, r) / visc(OILS[rightOil()], 90); }
/* what a cold battery can still push, 1 at 25 degrees */
var push = function(t){ return clamp(1 - (25 - t) * .0092, .28, 1.05); };

/* ---------- old cars: the carburetor ---------- */
var carb = function(){ return X.old() && !eng().electric && !eng().diesel; };
var C = { wet:0, pumps:0, gas:0, flood:0, told:0 };       /* wet: fuel in the manifold, 1 = what a cold engine wants */
var wants = function(){ return clamp((38 - S.temp) / 45, 0, 1) * 1.1; };
/* ---------- the start under way ---------- */
var G = null, T0 = null;                                  /* G: glow plugs heating. T0: just started */
function glowTime(){ return clamp((42 - S.temp) * .085, 0, 6.5); }
var inner = toggleEngine;
toggleEngine = function(){
  var r = X.R, off = !S.engineOn && !(S.cranking > 0), E = eng();
  if (!off || !r || E.electric){ if (G){ G = null; X.lamp("glow", false); chip("glow"); } if (!off && r) stopped(r); return inner.apply(this, arguments); }
  if (E.diesel && !S.engBlown && S.fuel > 0){
    var need = glowTime(); if (!G && need > .6){ G = { t:0, need:need }; snd("glow_relay"); X.lamp("glow", true); tell("glow", 60, "Glow plugs on. It cranks when the lamp goes out.", false, true); return; }
  }
  var early = G ? clamp(1 - G.t / G.need, 0, 1) : 0; G = null; X.lamp("glow", false); chip("glow"); inner.apply(this, arguments);
  if (S.cranking > 0 && window.CRANK) shape(CRANK, r, early);
};
/* how this start goes: k.rpm the starter's speed, k.dur how long, k.fires whether */
function shape(k, r, early){
  if (k.shaped) return; k.shaped = true; var E = eng(), t = S.temp, tk = Math.pow(clamp(thick(r, r.tOil), .5, 900), .20), cca = push(Math.min(t, X.air() + 6)) * (1 - .45 * clamp(r.batAge - .5, 0, 1)), st = 1 - .35 * clamp(r.starter - .4, 0, .8);
  var drag = clamp(1 / (.62 + .38 * tk), .16, 1.05), was = k.rpm; r.starts++; if (t < 35) r.coldStarts++; r.starter += .0006 * k.dur; r.batAge += .0004;
  if (!k.fires || !was) return;
  k.rpm = was / (1 - .45 * Math.min(1, k.cold)) * drag * (.45 + .55 * cca) * st; k.dur *= clamp(1.05 / (.35 + .65 * k.rpm / Math.max(1, was)), .8, 2.1);
  if (early > .2){ k.dur += 1.6 * early; k.near = [k.dur * .4, k.dur * .7]; k.smoke = "white"; r.early = 1; tell("early", 30, "The plugs weren't hot yet. It smokes and shakes.", false, true); }
  if (r.stale > .5){ k.dur += r.stale; k.near.push(k.dur * .6); }
  if (E.diesel && gelled(r)){ k.dur += 1.2; k.near = [k.dur * .5]; }
  if (carb()) carbStart(k, r);
  /* hot soak: fuel boiled in the lines */
  if (X.old() && !E.diesel && S.temp > 96){ k.dur += 1.1; tell("lock", 60, "Vapor lock. The fuel boiled in the lines, so it takes longer to catch.", false, true); }
  if (k.rpm < 62){ k.fires = false; k.why = "weak"; k.dur = 1.8; tell("slowcrank", 30, r.oilGrade && thick(r, r.tOil) > 160 ? "The oil is too thick for this cold. The starter can hardly turn it." : "The battery is too weak in this cold. Try the block heater or a new battery.", true); }
  k.dur = Math.min(k.dur, 6.5); k.near.sort(function(a, b){ return a - b; }); S.cranking = k.dur;
}
function carbStart(k, r){
  var w = wants(), lean = clamp(w - C.wet, 0, 1.2), rich = clamp(C.wet - w - .7, 0, 2), flat = S.throttle > .85;
  if (flat && C.wet > .4){ C.wet = Math.max(0, C.wet - 1.6); rich = Math.max(0, rich - 1.6); if (C.flood){ C.flood = 0; tell("clear", 9, "Gas flat to the floor clears the flooded engine.", false, true); } }
  if (rich > .25){ C.flood = 1; k.fires = false; k.why = "nofuel"; k.dur = 2.3; k.near = [1.1]; k.smoke = "black"; r.plugAge += .004; S.plugFoul = Math.min(1, S.plugFoul + .015); tell("flood", 8, "Flooded. Hold the gas down flat and crank again.", true); C.wet = Math.max(0, C.wet - .35); return; }
  if (lean > .25){ k.dur += 1.3 * lean; k.near.push(k.dur * .45); if (Math.random() < lean - .45){ k.fires = false; k.why = "nofuel"; tell("choke", 20, "It wants more fuel. Pump the gas twice, then start it.", true); C.wet += .35; } else if (!C.told){ C.told = 1; tell("choke", 90, "Old cars like a pump or two of gas before a cold start.", false, true); } }
  C.wet = Math.min(C.wet, w); C.pumps = 0;
}
/* summer diesel turns to wax in deep frost */
var gelAt = function(r){ return r.gelProof ? -30 : -11; };
function gelled(r){ return eng().diesel && !(r.heater && X.home()) && S.fuel > 0 && S.temp < 20 && X.air() < gelAt(r); }

/* ---------- it has just been switched off ---------- */
function stopped(r){
  var t = r.tOil; if (r.warmed !== 1 && r.ran > 25 && t < 62) { r.water = Math.min(1, r.water + .035); r.shorts = (r.shorts || 0) + 1; if (r.water > .35) tell("short", 240, "Only short trips lately. Water stays in the oil until it gets properly hot.", false); }
  r.ran = 0; T0 = null; chip("warm"); chip("dry");
  /* a turbo that is still glowing loses its oil flow */
  if (eng().turbo && r.tTurbo > 640 && !eng().diesel){ var worse = clamp((r.tTurbo - 640) / 300, 0, 1); if (X.old() || worse > .55){ CARS.now().wTurbo = Math.min(100, (CARS.now().wTurbo || 0) + .5 * worse); S.engDmg = Math.min(100, S.engDmg + .001); tell("coke", 180, "The turbo was still glowing. Let it idle half a minute before you switch off.", false); } }
}
var warmTo = function(){ return clamp((S.oilTemp - 5) / 62, 0, 1); };
/* the highest revs this oil protects, in steps of 250 */
function safeRevs(){ var E = eng(); return Math.round(E.redline * (.52 + .48 * smooth(warmTo())) / 250) * 250; }

X.sys("cold", {
  step:function(dt, r){
    var E = eng(), on = S.engineOn && !(S.cranking > 0); if (E.electric) return;
    if (G){ G.t += dt; if (G.t >= G.need){ G = null; X.lamp("glow", false); chip("glow"); snd("relay_click", { gain:.5 }); if (!S.engineOn && !(S.cranking > 0)){ inner(); if (S.cranking > 0 && window.CRANK) shape(CRANK, r, 0); } } }
    /* pumping the gas while it stands still */
    if (!on && carb()){ if (S.throttle > .6 && C.gas <= .3){ C.pumps++; C.wet = Math.min(3, C.wet + .55); } if (S.throttle > .6 || S.throttle < .3) C.gas = S.throttle; }
    if (S.cranking > 0 && window.CRANK && !CRANK.shaped) shape(CRANK, r, 0);
    if (on && !T0){ T0 = { t:0, dry:clamp(.25 + Math.pow(clamp(thick(r, r.tOil), .5, 400), .33) * .17, .3, 3.2) * (S.oilLevel < .5 ? 1.5 : 1), cold:S.temp, scr:0 }; r.warmed = S.oilTemp > 68 ? 1 : 0; r.ran = 0; }
    if (!on){ if (T0 && !(S.cranking > 0)){ if (r.ran > 3) stopped(r); T0 = null; } return; }
    T0.t += dt; r.ran = (r.ran || 0) + dt;
    /* no oil at the bearings yet */
    if (T0.t < T0.dry){ S.oilPressure = Math.min(S.oilPressure, 3 * Math.pow(T0.t / T0.dry, 3)); if (S.rpm > E.redline * .5){ T0.scr += dt; CARS.now().wBearing = Math.min(100, (CARS.now().wBearing || 0) + dt * .9); S.engDmg = Math.min(100, S.engDmg + 1e-4); tell("dryrev", 40, "Too soon! The oil hasn't reached the bearings yet.", true); } }
    else if (S.oilTemp < 70) S.oilPressure = Math.min(5.8, S.oilPressure * clamp(Math.pow(thick(r, S.oilTemp) / 4, .10), .9, 1.25));
  },
  slow:function(d, r){
    var E = eng(), on = S.engineOn && !(S.cranking > 0); if (E.electric){ chip("warm"); return; }
    if (G) chip("glow", 9, "Glow plugs heating", G.t / G.need, "#ffb52e"); else if (!on) chip("glow");
    C.wet = Math.max(0, C.wet - d * (S.temp > 60 ? .05 : .008));
    var gas = S.throttle, w = warmTo(), rev = S.rpm / E.redline, load = S.load || 0;
    r.tTurbo = E.turbo ? (r.tTurbo || S.temp) + ((on ? 180 + 760 * load + 160 * rev : S.temp) - (r.tTurbo || S.temp)) * (1 - Math.exp(-d / (on ? load > .4 ? 7 : 11 : 60))) : 0;
    if (!on){ put("load", "oil", 0); put("torque", "gel", 1); put("load", "fast", 0); chip("warm"); heatSoak(d, r); return; }
    /* thick oil drags on every bearing and ring; the game's own cold friction is the part up to 1.6 */
    var tk = thick(r, S.oilTemp), extra = clamp(Math.pow(tk, .22) - 1.55, 0, 2.2); put("load", "oil", extra * (4 + 8 * clamp(rev, 0, 1)) * clamp((E.cyl || 4) / 6, .6, 1.8));
    /* oil that is too thin for the heat and the load: less pressure, the bearings wear */
    var film = visc(gradeOf(r), S.oilTemp, r) * gradeOf(r).load / 7.5; if (film < .8 && load > .7 && rev > .6){ CARS.now().wBearing = Math.min(100, (CARS.now().wBearing || 0) + d * .05 * (.8 - film)); S.oilPressure *= .9; tell("thin", 200, "The oil is too thin for this heat. A stronger grade would hold up.", false); }
    if (S.oilTemp > 66 && r.water > 0) r.water = Math.max(0, r.water - d * .0035); if (S.oilTemp < 45) r.water = Math.min(1, r.water + d * .00012);
    if (S.oilTemp > 74 && !r.warmed){ r.warmed = 1; chip("warm"); if (T0 && T0.cold < 40) tell("warm", 1, "Oil's warm. Now you can use all of it.", false); }
    if (gelled(r)){ r.gel = Math.min(1, (r.gel || 0) + d * .03); put("torque", "gel", 1 - .7 * r.gel); if (r.gel > .3) tell("gel", 60, "The diesel is turning to wax in this cold. It needs winter diesel additive.", true); } else { r.gel = 0; put("torque", "gel", 1); }
    if (r.stale > .3) put("torque", "stale", 1 - .10 * r.stale); else put("torque", "stale", 1);
    /* modern cars heat their catalyst first: high idle, late spark */
    if (!X.old() && !E.diesel && T0 && T0.cold < 45 && T0.t < 14 && gas < .05) S.rpm += d * 190 * (1 - T0.t / 14);
    /* the piston slaps in its cold bore until it has grown to size */
    if (S.temp < 40 && (E.diesel || X.old() || (E.cyl || 4) >= 8) && gas > .25) S.shake = Math.max(S.shake, .035 * (1 - S.temp / 40));
    if (w < .97 && !r.warmed && X.street()){
      var max = safeRevs(), over = S.rpm > max + 200 && S.throttle > .2; r.strain = clamp((r.strain || 0) + (over ? d : -d * .6), 0, 6);
      /* the harm itself is in 96c2. An automatic picks its own revs, so it takes much less of it */
      if (S.auto && S.oilTemp < 45 && rev > .68) S.engDmg = Math.max(0, S.engDmg - d * .24);
      chip("warm", over ? 8 : 3, over ? "Too hard, the oil is cold" : "Oil " + X.tempText(S.oilTemp) + ", stay under " + max.toLocaleString("en-US"), w, over ? "#ff5a4a" : "#6db7ff");
    } else chip("warm");
  },
  /* while it stood: thin fuel evaporates, old fuel goes stale, condensation settles in the oil */
  back:function(r, m){ C.wet = 0; C.pumps = 0; C.flood = 0; if (m > 60 * 24 * 12) r.stale = Math.min(1, r.stale + m / (60 * 24 * 160)); if (m > 600) r.water = Math.min(1, r.water + .01); r.tTurbo = r.tBlock; r.warmed = 0; r.strain = 0; T0 = null; G = null; }
});
/* switched off hot, the block keeps heating the still water for a minute, then it cools */
function heatSoak(d, r){ if (S.time - (r.offAt || -99) > 600 || S.time < (r.offAt || 0)) r.offAt = undefined; if (r.offAt === undefined && S.temp > 88) r.offAt = S.time; if (r.offAt !== undefined && S.time - r.offAt < 40 && S.temp > 84 && S.temp < 108) S.temp += d * .22; if (S.temp < 70) r.offAt = undefined; }
/* a fresh tank: how much of it is new */
var f0 = S.fuel; X.sys("tank", { slow:function(d, r){ var g = S.fuel - f0; if (g > 3){ r.stale *= 1 - clamp(g / Math.max(5, S.fuel), 0, 1); r.gelProof *= 1 - clamp(g / Math.max(5, S.fuel), 0, 1) > .5 ? 1 : 0; } f0 = S.fuel; } });

/* ---------- what comes out of the pipe, called from 65 once per drawn frame ---------- */
var drip = 0;
function pipe(c, hero, k){
  var r = X.R; if (!r || !S.engineOn || eng().electric || !k.spawn) return; var o = X.air(), cold = clamp((70 - S.temp) / 60, 0, 1), v = Math.abs(S.speed), ex = hero.ex || []; if (!ex.length) return;
  /* breath: the colder and damper the air, the longer it hangs. A warm engine still shows it in deep frost */
  var fog = clamp((9 - o) / 16, 0, 1) * (.35 + .65 * X.hum()) * (.35 + .65 * cold); if (fog > .06 && k.rate(26 * fog)) k.puff(13 + 10 * S.throttle, .9 + 1.5 * fog, "rgba(238,243,250,", 3 + Math.round(3 * fog));
  /* water from the cold pipe drips out until it has dried */
  if (r.ran < 55 && cold > .15 && v < 6 && k.rate(5 * cold)){ var e = ex[Math.floor(Math.random() * ex.length)]; k.spawn(e[0], e[1] + 1, -4 - Math.random() * 5, 16, .55, "rgba(150,190,220,", 1); }
  if (r.early && r.ran < 7 && k.rate(40)) k.fume(20, 1.5, "rgba(232,236,240,", 5); else if (r.ran > 7) r.early = 0;
}

X.oil = { OILS:OILS, right:rightOil, of:gradeOf, visc:visc, thick:thick, push:push, safe:safeRevs, set:function(i){ X.R.oilGrade = i === rightOil() ? 0 : i; } };
X.start = { shape:shape, carb:C, isCarb:carb, wants:wants, glow:function(){ return G; }, just:function(){ return T0; }, pipe:pipe, gelAt:gelAt, warmTo:warmTo };
})();
