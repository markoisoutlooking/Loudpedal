
/* =====================================================================
   USED CARS IN YOUR GARAGE. Joins three parts that were made apart: the
   auction and the repair shop's yard (where a car can come from), the garage
   (where it can be sold) and the service record (what the Car check shows).
     USED_CARS.got(i, j)   car j (from 97n1 or 97g2) went into the garage as car i
     USED_CARS.value(i)    what the garage pays for it, null for a car bought new
     USED_CARS.forget(i)   sold: the next one of this kind starts clean
   A car bought new still sells for 60% of its price. A used one sells for
   what the used car market pays: the same sum the auction dealer uses, for the
   condition it is in today. Without this, a $13,000 auction car sold for
   $38,000 a minute later.
   ===================================================================== */
window.USED_CARS = (function(){
"use strict";
var KEY = "carsim.used.v1", D = { v:1, c:{} };
try{ var o = JSON.parse(localStorage.getItem(KEY) || "null"), had = !!localStorage.getItem("carsim.save.v1") && !window.__freshStart;
  if (had && o && o.v === 1 && o.c) Object.keys(o.c).forEach(function(i){ var u = o.c[i]; if (BODIES[i] && bodyOwned(i) && u && isFinite(u.b)) D.c[i] = { b:Math.max(0, +u.b), e:String(u.e || BODIES[i].sig) }; }); }catch(e){}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(D)); }catch(e){} }
var M = function(){ return window.MY_SHOP; };

/* the service record of a car with a past: miles age everything a little, and its fault leaves traces that the Car check can find */
function past(j){
  var c = j.c, r = REAL.blank(true), w = clamp((c.carKm || 60000) / 200000, .15, 1), n = 0, H = function(){ return pxHash(j.id % 99991 + ++n * 17); }, S0 = M().state(j);
  var age = { oilAge:.8, filter:.8, air:1, fuelFilter:.9, plugAge:.7, coolAge:.8, belt:.7, batAge:.6, alt:.5, starter:.5, boxOil:.9, diffOil:.9, cv:.4, mounts:.5, hbStretch:.5, shocks:.55, toe:.05, wiper:.6, cabinFilter:1.2, under:.4, sludge:.15, fluidWater:1.8 };
  Object.keys(age).forEach(function(k){ r[k] += age[k] * w * (.5 + .6 * H()); }); r.psi = [0, 0, 0, 0].map(function(){ return 27 + Math.round(H() * 6); }); r.km = 40;
  if (S0.plugs > .3) r.plugAge = Math.max(r.plugAge, 1.2); if (S0.cooling > .3) r.level = .35; if (S0.gasket > .15){ r.water = .45; r.level = Math.min(r.level, .6); }
  if (S0.bearings > .12) r.oilAge = Math.max(r.oilAge, 1.3), r.sludge = .5; if (S0.pistons > .2) r.sludge = Math.max(r.sludge, .35); if (S0.turbo > .2) r.oilAge = Math.max(r.oilAge, 1.15);
  if (S0.gearbox > .35) r.boxOil = 1.6; if (S0.discs > .35) r.warp = .45; if (S0.battery > .3) r.batAge = 1.15; if (S0.belt > .3) r.belt = 1.2;
  if (S0.oil < .15 && S0.bearings < .12 && j.did && j.spent) r.oilAge = Math.min(r.oilAge, .3);      /* it was on your own lift */
  Object.keys(REAL.F).forEach(function(k){ r[k] = clamp(r[k], REAL.F[k][2], REAL.F[k][3]); }); return r;
}
function got(i, j){
  D.c[i] = { b:Math.round((j.bought || j.price || 0) + (j.spent || 0)), e:j.e || BODIES[i].sig }; save();
  if (window.REAL && REAL.D){ REAL.D.cars[i] = past(j); REAL.save(); if (S.bodyIdx === i) REAL.sit(); }
}
function forget(i){ if (D.c[i]){ delete D.c[i]; save(); } if (window.REAL && REAL.D && REAL.D.cars[i]){ delete REAL.D.cars[i]; REAL.save(); } }
function value(i){
  var u = D.c[i]; if (!u || !M() || !M().COST) return null; var j = { i:i, e:u.e, c:CARS.rec(i) }, w = M().worth(j), l = M().sick(j), k = 1 + Math.max(0, w - 6000) / 20000;
  var f = w - l.reduce(function(a, p){ return a + M().COST[p] * 1.3 * k; }, 0) - w * .4 * clamp(+j.c.damage || 0, 0, 100) / 100, v = Math.max(w * .12, f) * .88;
  if (l.length || j.c.damage > 5) v = Math.min(v, Math.max(200, u.b * .85));            /* still broken: nobody pays more than you did */
  return Math.round(v / 50) * 50;
}
var L = window.CARLOT, worth = L.worth, buy = L.buy, sell = L.sell;
L.worth = function(i){ var all = worth(i), v = value(i); return v === null || all <= 0 ? all : Math.min(all, v + (window.__tune ? __tune.partsBack(i) : 0)); };
L.buy = function(i, look, trade){ if (!bodyOwned(i)) forget(i); var ok = buy.apply(L, arguments); if (ok && trade >= 0 && !bodyOwned(trade)) forget(trade); return ok; };
L.sell = function(i){ var v = sell.apply(L, arguments); if (!bodyOwned(i)) forget(i); return v; };
return { got:got, forget:forget, value:value, data:D };
})();
