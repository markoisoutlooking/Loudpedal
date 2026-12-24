
/* ================================================================
   Which gearbox the car has. It belongs to the car and its engine:
   - a car with its own engine: old classics are manual, newer cars automatic
   - a swapped engine brings its own gearbox and number of gears
   - the gearbox alone can be swapped too; a bought one stays with that car
   In the car's record (S.carTune): gb = gearboxes bought, box = the one
   fitted by hand, boxFor = the engine it was fitted to.
   (fit.box and own.box are something else: the faster-shift stages.)
   ================================================================ */
(function(){
"use strict";
var OLD = OLD_CARS;      /* 34: car styles that left the factory with a manual */
var STICK = { bbv8:4, v8:5, rotary:5, na4:6, flat4t:5, i8:4, vtwin:5, sb4:6 };                                  /* engines that bring a manual, and its gears */
var SHORT = { i3t:5 };                                                          /* automatics have six gears, except these */
var COST = { manual:1200, auto:1800 };
var other = function(k){ return k === "auto" ? "manual" : "auto"; }, word = function(k){ return k === "auto" ? "automatic" : "manual"; };

function stock(i){ var b = BODIES[i] || {}; return factoryEngine(i) === "ev" ? "auto" : b.gearbox ? b.gearbox : OLD.indexOf(b.like || b.style) >= 0 ? "manual" : "auto"; }
/* the gearbox that comes with this engine in this car */
function comes(id, i){ if (i === undefined) i = S.bodyIdx; return id === factoryEngine(i) ? stock(i) : STICK[id] ? "manual" : "auto"; }
/* how many gears it has; 0 = whatever the car always had */
function gears(id, i){ return id === factoryEngine(i === undefined ? S.bodyIdx : i) ? 0 : STICK[id] || SHORT[id] || 6; }
function fitted(){ var id = eng().id, t = __tune.now(); return id !== "ev" && t.boxFor === id && (t.box === "manual" || t.box === "auto") ? t.box : comes(id); }
function has(k){ var g = __tune.now().gb; return k === comes(eng().id) || !!(g && g[k]); }
function cost(k){ var m = { Exotic:3, Special:1.5, Sport:1.5 }[(BODIES[S.bodyIdx] || {}).tier] || 1; return has(k) ? 0 : COST[k] * m; }

/* buy one without putting it in */
function stockUp(k){ if (!bodyOwned(S.bodyIdx)) return say("This is a test drive. Buy the car first."), false; var c = cost(k), t = __tune.now(); if (c && !spendMoney(c, "the " + word(k) + " gearbox")) return false; if (c){ if (!t.gb || typeof t.gb !== "object") t.gb = {}; t.gb[k] = 1; } __tune.waiting(t).gearbox = k; return true; }

/* put the right gearbox in; true if it changed */
function fit(){
  var auto = fitted() === "auto"; if (S.auto === auto) return false;
  var talk = say; say = function(){}; try{ setAuto(auto); } finally{ say = talk; }
  return true;
}
function how(){ return S.auto ? "It shifts by itself: pick D and drive." : "You shift now: clutch in, pick a gear, ease the clutch out."; }
function swap(k){
  if (eng().electric) return say("Electric cars have one speed and no gearbox to swap."), false;
  if (k === fitted()) return false;
  if (!bodyOwned(S.bodyIdx)) return say("This is a test drive. Buy the car first."), false;
  var c = cost(k), t = __tune.now(), id = eng().id;
  if (c && !spendMoney(c, "the " + word(k) + " gearbox")) return false;
  if (c){ if (!t.gb || typeof t.gb !== "object") t.gb = {}; t.gb[k] = 1; }
  if (k === comes(id)){ delete t.box; delete t.boxFor; } else { t.box = k; t.boxFor = id; }
  delete __tune.waiting(t).gearbox; fit(); say((k === "auto" ? "Automatic" : "Manual") + " gearbox fitted. " + how(), true);
  if (typeof chirp === "function") chirp(2); if (window.__saveGame) __saveGame(); return true;
}

var changingCar = false, equip = window.equipBody;
window.equipBody = function(i, quiet){ changingCar = true; try{ equip(i, quiet); } finally{ changingCar = false; } fit(); };
var changed = onEngineChanged;
onEngineChanged = function(){
  changed(); if (changingCar) return;
  if (fit()) say(eng().name + " fitted with its " + word(fitted()) + " gearbox. " + how(), true);
};
window.__box = { fitted:fitted, comes:comes, stock:stock, gears:gears, has:has, cost:cost, price:function(k){ return COST[k] * ({ Exotic:3, Special:1.5, Sport:1.5 }[(BODIES[S.bodyIdx] || {}).tier] || 1); }, stockUp:stockUp, swap:swap, fit:fit, other:other, word:word };
})();
