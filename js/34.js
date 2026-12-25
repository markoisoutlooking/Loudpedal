
window.WORKSHOP = (function(){
"use strict";
var $ = function(id){ return document.getElementById(id); }, U = window.__ui, ART = WORK_ART.jobs;
var mk = function(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
var isOpen = function(){ return $("uiWorkshop").classList.contains("open"); }, pct = function(v){ return Math.round(v * 100) + "%"; };
var snd = function(n, o){ if (window.sfx) return sfx(n, o); try{ initAudio(); if (/gun|hammer|metal|jack/.test(n)) audioClunk(n === "hammer" ? 1 : .5); else if (n === "ok" || n === "win") chirp(2); else if (n !== "no" && n !== "buy") beep(420, .03, .02); }catch(e){} };

/* ---------- what can be wrong. bad: 0 fine, 1 finished. cost is parts and labour; doing it yourself saves the labour ---------- */
var SELF = .6;
var gas = function(){ return !eng().electric; }, hurt = function(v){ return v < 12 ? "Scratched" : v < 35 ? "Dented" : v < 65 ? "Badly dented" : "Wrecked"; };
var dents = function(v, extra){ return Math.max(1, Math.round(v * 20 * (S.insurance ? .25 : 1)) + (extra || 0)); };
/* a part inside the engine, from ENGINE_PARTS in 50a */
function inner(id, at){ var p = function(){ return ENGINE_PARTS.get(id); }; return { id:id, inner:true, name:{ pistons:"Pistons", gasket:"Head gasket", valves:"Valves", bearings:"Crank bearings", turbo:"Turbo", motor:"Motor" }[id], at:at, lift:0, on:function(){ return !!p(); }, bad:function(){ return p().bad; }, cost:function(){ return p().cost; },
  say:function(){ var q = p(); return q.say + ". " + q.sign; }, get does(){ var q = p(); return q ? q.does : ""; }, fix:function(){ ENGINE_PARTS.fix(id); } }; }
var LIST = [
  { id:"front", name:"Front end", at:[.86, .55], lift:0, bad:function(){ return Math.max(CARS.front() / 100, S.headlightOut || S.engineFire ? .12 : 0); }, need:function(){ return S.headlightOut || S.engineFire; }, cost:function(){ return dents(CARS.front(), S.headlightOut ? 40 : 0); },
    say:function(){ return S.headlightOut ? CARS.front() < 1 ? "Broken headlight" : hurt(CARS.front()) + ", broken headlight" : hurt(CARS.front()); }, does:"Hard hits to the front can also crack the radiator.", fix:function(){ CARS.fixZone("front"); S.headlightOut = false; S.engineFire = false; } },
  { id:"side", name:"Doors and sides", at:[.50, .55], lift:0, bad:function(){ return S.hurtSide / 100; }, cost:function(){ return dents(S.hurtSide); }, say:function(){ return hurt(S.hurtSide); }, does:"Scrapes from other cars. They look bad but don't slow you down.", fix:function(){ CARS.fixZone("side"); } },
  { id:"rear", name:"Rear end", at:[.14, .55], lift:0, bad:function(){ return S.hurtRear / 100; }, cost:function(){ return dents(S.hurtRear); }, say:function(){ return hurt(S.hurtRear); }, does:"Someone ran into the back of you.", fix:function(){ CARS.fixZone("rear"); } },
  /* a blown engine is one job; anything less is fixed part by part */
  { id:"engine", name:"Engine", at:[.76, .42], lift:0, on:function(){ return true; }, also:function(){ return ["Look for another engine", "In the parts store", null, function(){ toStore("engine"); }]; }, bad:function(){ return S.engBlown ? 1 : 0; }, cost:function(){ return ENGINE_PARTS.rebuild(); }, say:function(){ return "Blown, it will not run"; }, does:"Rebuild it all, or fix the broken parts one at a time.", fix:ENGINE_PARTS.fixAll },
  inner("pistons", [.80, .42]),
  inner("gasket", [.74, .40]),
  inner("valves", [.78, .36]),
  inner("bearings", [.72, .50]),
  inner("turbo", [.84, .44]),
  inner("motor", [.76, .46]),
  { id:"belt", name:"Drive belt", at:[.88, .46], lift:0, on:function(){ return gas() && S.beltBroken; }, bad:function(){ return S.beltBroken ? .7 : 0; }, cost:function(){ return 120; }, say:function(){ return "Snapped"; }, does:"The belt turns the water pump and charges the battery. Without it the engine overheats.", fix:function(){ S.beltBroken = false; if (S.engDmg <= 4) S.engDmg = 0; } },
  { id:"oil", name:"Oil", at:[.70, .82], lift:1, on:gas, bad:function(){ return 1 - S.oilLevel; }, cost:function(){ return 140; }, say:function(){ return pct(S.oilLevel) + " left" + (S.oilLevel < .35 ? ", dangerously low" : ""); }, does:"Every engine burns a little oil. Run it low and the engine wears out fast.", fix:function(){ S.oilLevel = 1; } },
  { id:"cooling", name:"Radiator", at:[.93, .60], lift:0, on:gas, bad:function(){ return S.coolantLow ? .65 : 0; }, cost:function(){ return 300; }, say:function(){ return "Leaking coolant"; }, does:"The engine runs hot until this is fixed, and a hot engine loses power for good.", fix:function(){ S.coolantLow = false; S.temp = Math.min(S.temp, 90); } },
  { id:"plugs", get name(){ return eng().diesel ? "Injectors" : "Spark plugs"; }, at:[.72, .38], lift:0, on:gas, bad:function(){ return S.plugFoul; }, cost:function(){ return 160; }, say:function(){ return S.plugFoul > .6 ? eng().diesel ? "Clogged, the engine misses" : "Fouled, the engine misfires" : "Getting dirty"; }, get does(){ return eng().diesel ? "A dirty injector dribbles instead of making mist, so the fuel burns badly and smokes." : "Dirty plugs miss a beat and cost power."; }, fix:function(){ S.plugFoul = 0; } },
  { id:"clutch", name:"Clutch", at:[.58, .84], lift:1, on:gas, bad:function(){ return S.clutchWear; }, cost:function(){ return 650; }, say:function(){ return S.clutchWear > .65 ? "Slipping" : pct(S.clutchWear) + " worn"; }, does:"A worn clutch slips, so the engine revs and the car doesn't pull.", fix:function(){ S.clutchWear = 0; S.clutchTemp = 40; } },
  { id:"gearbox", name:"Gearbox", at:[.50, .84], lift:1, on:gas, also:function(){ if (S.boxBroken) return ["Look for another gearbox", "In the parts store", null, function(){ toStore("gearbox"); }]; }, bad:function(){ return S.boxBroken ? 1 : S.gearboxDmg; }, cost:function(){ return S.boxBroken ? 1400 : 800; }, say:function(){ return S.boxBroken ? "Stripped gears, no drive" : S.gearboxDmg > .45 ? "Grinding, slow shifts" : "Rings starting to wear"; }, does:"Grinding gears wears the brass rings, and every shift gets slower.", fix:function(){ S.gearboxDmg = 0; S.boxBroken = false; } },
  { id:"pads", name:"Brake pads", at:[.80, .80], lift:1, bad:function(){ return S.pads; }, cost:function(){ return S.brakesOut ? 320 : 180; }, say:function(){ return S.brakesOut ? "Failed, the car has no brakes" : S.pads >= 1 ? "Gone, metal on metal" : Math.max(1, Math.round(12 - S.pads * 11)) + " mm of 12 mm left"; }, does:"Thin pads squeal, fade sooner and bite less. With none left they cut into the discs, and then the brakes can fail completely.", fix:function(){ S.pads = 0; S.brakesOut = false; } },
  { id:"discs", name:"Brake discs", at:[.80, .80], lift:1, bad:function(){ return S.discs; }, cost:function(){ return S.brakesOut ? 560 : 420; }, say:function(){ return S.discs > .6 ? "Cracked and burnt" : "Scored"; }, does:"Worn discs get hot faster. New ones come with new pads.", fix:function(){ S.discs = 0; S.pads = 0; S.brakesOut = false; S.brakeTemp = 40; } },
  { id:"tires", name:"Tires", at:[.22, .80], lift:.6, also:function(){ if ((S.flatTire || S.spikeDamage > 0) && trunkN("spare")) return ["Fit your spare", "The worn one from the trunk", 0, function(){ trunkAdd("spare", -1); S.flatTire = false; S.spikeDamage = 0; S.tireWear = Math.max(.6, Math.min(1, S.tireWear + .25)); snd("ratchet"); render(); }]; }, bad:function(){ return Math.max(S.tireWear, S.flatTire || S.spikeDamage > 0 ? .9 : 0); }, need:function(){ return S.flatTire || S.spikeDamage > 0; }, cost:function(){ return 380; }, say:function(){ return S.flatTire || S.spikeDamage > 0 ? "Flat tire" : S.tireWear > .8 ? "Bald" : pct(1 - S.tireWear) + " tread left"; }, does:"Less tread means less grip in corners, braking and rain.", fix:function(){ S.tireWear = 0; S.flatTire = false; S.spikeDamage = 0; } },
  { id:"align", name:"Wheel alignment", at:[.80, .84], lift:1, bad:function(){ return Math.abs(S.align); }, cost:function(){ return 120; }, say:function(){ return "Pulls to the " + (S.align < 0 ? "left" : "right"); }, does:"A hard hit bent the steering. The car drifts sideways by itself.", fix:function(){ S.align = 0; } },
  { id:"battery", name:"Battery", at:[.84, .40], lift:0, also:function(){ return ["Jump start it", "It will go flat again", jumpCost(), function(){ var c = jumpCost(); if (c && !spendMoney(c, "jump start")) return; S.battery = 12.2; pick = null; snd("ok"); render(); }]; }, bad:function(){ return S.battery < 11.4 ? clamp((12.5 - S.battery) / 2.1, 0, 1) : 0; }, cost:function(){ return 150; }, say:function(){ return "Flat, " + S.battery.toFixed(1) + " volts"; }, does:"A flat battery won't start the car. It drains while the engine is off.", fix:function(){ S.battery = 12.7; } },
  { id:"wash", name:"Dirt", at:[.42, .5], lift:0, bad:function(){ return (S.dirtLevel || 0) > .05 ? .03 + S.dirtLevel * .2 : 0; }, cost:function(){ return 60; }, say:function(){ return S.dirtLevel > .6 ? "Filthy" : "Dirty"; }, does:"Water, soap and a rinse. It makes the paint shine again.", fix:function(){ S.dirtLevel = 0; } }
];
var toStore = function(cat, id){ close(); PARTS_STORE.open(cat, id); };

/* ---------- the shelf: parts that are yours but not in the car. A job here looks like a repair, but costs only labour ---------- */
var T = window.__tune, BOX = window.__box;
var LABOUR = { engine:450, gearbox:260, ecu:60, air:50, exh:120, cams:180, forged:300, kit:220, turbo:160, cool:110, e85:60, meth:80, nos:90, box:240, clutch:200, diff:170, cal:120, disc:90, pads:60, duct:50, susp:160, aero:90, weight:120, cage:250, tire:40 };
var SPOT = { engine:[.76, .42, 0], gearbox:[.50, .84, 1], box:[.50, .84, 1], clutch:[.58, .84, 1], diff:[.2, .84, 1], exh:[.66, .8, 1], cal:[.8, .8, .6], disc:[.8, .8, .6], pads:[.8, .8, .6], duct:[.8, .8, .6], susp:[.8, .72, .6], tire:[.22, .8, .6], nos:[.12, .5, 0], meth:[.12, .5, 0], e85:[.12, .5, 0], aero:[.08, .3, 0], weight:[.45, .4, 0], cage:[.45, .3, 0] };
var KINDS = function(){ return ["engine","gearbox"].concat(Object.keys(T.PARTS).filter(T.useful), ["tire"]); };
function kindName(k){ return k === "engine" ? "Engine" : k === "gearbox" ? "Gearbox type" : k === "tire" ? "Tires" : T.PARTS[k].name; }
function inCar(k){ var t = T.now(); return k === "engine" ? eng().id : k === "gearbox" ? BOX.fitted() : k === "tire" ? t.tire : t.fit[k] || 0; }
function yours(k){ var t = T.now(), o = [], n;
  if (k === "engine") return ENGINES.map(function(e){ return e.id; }).filter(engineOk).sort(function(a, b){ return (b === inCar(k)) - (a === inCar(k)); });
  if (k === "gearbox") return eng().electric ? [BOX.fitted()] : ["manual","auto"].filter(BOX.has); if (k === "tire") return Object.keys(t.tires).filter(function(x){ return T.TIRES[x]; });
  for (n = 0; n <= T.PARTS[k].stages.length; n++) if (T.owns(t, k, n)) o.push(n); return o; }
function choiceName(k, n){ if (k === "engine") return (ENGINES.find(function(e){ return e.id === n; }) || eng()).name; if (k === "gearbox") return n === "auto" ? "Automatic" : "Manual"; if (k === "tire") return T.TIRES[n].name; return n ? T.PARTS[k].stages[n - 1] : T.PARTS[k].stages.length === 1 || k === "nos" || k === "kit" || k === "aero" ? "Without" : "Standard"; }
function isNew(k){ return T.waiting()[k]; }
function fresh(k, n){ return T.waiting()["new_" + k] === n; }                    /* a brand new copy of an engine or gearbox you had */
function fitJob(k, n){ var a = SPOT[k] || [.78, .44, 0]; return { fit:true, id:"fit_" + k, kind:k, n:n, name:kindName(k), at:a, lift:a[2], art:function(){ return PART_ART.job(k, inCar(k), n); }, bad:function(){ return 0; }, cost:function(){ return LABOUR[k] || 100; }, fix:function(){ putIn(k, n); } }; }
function putIn(k, n){
  var w = T.waiting(), had = w[k] === n, again = fresh(k, n); delete w["new_" + k];
  if (k === "engine"){ if (n !== eng().id) selectEngine(ENGINES.findIndex(function(e){ return e.id === n; })); if (again) CARS.renew("eng", n); delete w.engine; }
  else if (k === "gearbox"){ if (n !== BOX.fitted()) BOX.swap(n); if (again) CARS.renew("box", eng().id + "/" + n); delete w.gearbox; }
  else { T.fit(k, n); if (had){ if (k === "pads"){ S.pads = 0; S.brakesOut = false; } if (k === "disc") S.discs = 0; if (k === "clutch") S.clutchWear = 0; if (k === "turbo") ENGINE_PARTS.fix("turbo"); if (k === "box"){ S.gearboxDmg = 0; S.boxBroken = false; } if (k === "forged") ENGINE_PARTS.fix("pistons"); } }
}
function waits(){ return KINDS().filter(function(k){ var n = isNew(k); return n !== undefined && (n !== inCar(k) || fresh(k, n)) && yours(k).indexOf(n) >= 0; }).map(function(k){ return fitJob(k, isNew(k)); }); }
var pics = [], turn = 0;
/* a small moving picture of a part. Used by the store too */
function pic(k, n, w, h){ var c = mk("canvas"); c.width = w * 2; c.height = h * 2; pics.push({ c:c, k:k, n:n, w:w, h:h }); return c; }
function drawPics(t){ pics = pics.filter(function(p){ return p.c.isConnected; }); turn++; pics.forEach(function(p, i){ if ((i + turn) % 3 && p.K) return; var r = p.c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return; var c = p.c.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, p.c.width, p.c.height); var s = Math.min(p.c.width / 142, p.c.height / 106); c.setTransform(s, 0, 0, s, p.c.width / 2, p.c.height / 2); if (!p.K) p.K = engKit(c); PART_ART.item(p.K, p.k, p.n, t); }); }
LIST.forEach(function(j){ if (j.inner || /^(engine|belt|oil|cooling|plugs)$/.test(j.id)) j.stand = true; });
function byId(id){ return LIST.find(function(j){ return j.id === id; }); }
function fits(j){ return !j.on || j.on(); }
function due(j){ return fits(j) && (j.bad() > .02 || !!(j.need && j.need())); }
function faults(){ return LIST.filter(function(j){ return due(j) && !(j.inner && S.engBlown); }).sort(function(a, b){ return b.bad() - a.bad(); }); }
/* the Mechanic tab, the engine picture and the dyno ask this list too */
partHealth = function(){
  var o = LIST.filter(fits).map(function(j){ return { id:j.id, job:true, name:j.name, health:1 - (j.id === "engine" ? S.engDmg / 100 : j.bad()), desc:due(j) ? j.say() + "." : "In good shape.", cost:j.cost(), need:!!(j.need && j.need()), fix:j.fix }; });
  if (S.battery < 11.4){ var b = o.find(function(p){ return p.id === "battery"; }); o.splice(o.indexOf(b), 1); o.unshift({ id:"battery", name:"Battery", health:b.health, desc:S.battery.toFixed(1) + " volts. Too weak to start the engine.", cost:jumpCost(), act:"Jump start", need:true, fix:function(){ S.battery = 12.2; } }); }
  o.push({ id:"turbo", name:eng().electric ? "Motor" : eng().id === "scv8" ? "Supercharger" : "Turbo", health:clamp(1 - (S.chargeTemp - 45) / 117, .25, 1), desc:"Charge temp " + Math.round(S.chargeTemp) + "°C, boost " + S.boost.toFixed(2) + " bar. Cools by itself." });
  o.push({ id:"fuel", name:eng().electric ? "Charge" : "Fuel", health:S.fuel / 100, desc:eng().electric ? "Charge here or at a charging stop." : "Fill up here or at a gas station.", cost:fuelCost(), act:fuelCost() ? (eng().electric ? "Charge" : "Fill up") : "Free top-up", fix:function(){ if (fuelCost() || S.fuel > 90) S.fuel = 100; else S.fuel = Math.max(S.fuel, 30); S.nos = 100; } });
  return o;
};

/* ---------- the job being done ---------- */
var pick = null, RUN = null, queue = [], sparks = [], lift = 0, man = { x:.2, to:.2, walk:0 }, blinkAt = 0, flash = 0;
function price(j, self){ return j.fit && self ? 0 : Math.round(j.cost() * (self ? SELF : 1)); }
function total(l, self){ return l.reduce(function(a, j){ return a + price(j, self); }, 0); }
function snapshot(){ return { tires:S.tireWear, flat:S.flatTire || S.spikeDamage > 0, discs:S.discs, pads:S.pads, oil:1 - S.oilLevel, plugs:S.plugFoul, clutch:S.clutchWear, gearbox:S.gearboxDmg, align:S.align, volts:S.battery, engine:S.engBlown || S.pistonBroken ? 1 : S.engDmg / 100 }; }
function begin(j, self, speed, paid){
  var a = j.art ? j.art() : ART[j.id]; if (a.start) a.start(); if (self) a = HAND.wrap(j, a); pick = j; RUN = { j:j, a:a, bad:j.bad(), w:snapshot(), self:self, speed:speed || 1, step:0, tap:0, f:-1, wait:.35, end:0, paid:paid || 0 }; $("wStep").classList.add("on"); showStep(); render(); }
/* a sound engine can be taken apart for practice: free, and careful work makes it a little better */
function tune(j){ if (RUN || !HAND.has(j)) return; snd("ratchet"); queue = []; begin(j, true, 1.25, 0); RUN.tune = true; RUN.bad = 0; render(); }
var playing = function(){ return HAND.now(RUN); }, shownGame = null;
/* the practice bench: every hand game on its own, whatever is wrong with the car. BENCH is the order they are listed in */
var BENCH = ["torque", "pistons", "timing", "scrape", "lap", "caps", "gap", "bleed", "belt", "oil", "balance", "gears", "brakes", "coils"], bsel = BENCH[0], demo = null, demoT = 0;
function practice(id){ if (RUN) return; snd("ratchet"); queue = []; bsel = id; demo = null; begin(HAND.bench(id), true, 1.25, 0); RUN.tune = RUN.bench = true; RUN.bad = 0; render(); }
function benchStars(id){ var s = mk("span", "w-stars"), v = HAND.best(id), n = v ? HAND.stars(v) : 0; for (var i = 0; i < 3; i++) s.appendChild(mk("u", i < n ? "on" : "", "\u2605")); return s; }
function onBench(B){ $("wTitle").textContent = "Repair games"; $("wClose").textContent = came ? "Back" : "Done"; $("wName").textContent = HAND.name(bsel); $("wCash").textContent = HAND.best(bsel) ? "Best " + pct(HAND.best(bsel)) + ", " + HAND.rank[HAND.level(bsel)] : "Not played yet";
  var gold = 0, y = benchY; BENCH.forEach(function(id){ if (HAND.best(id) >= .84) gold++; }); B.appendChild(mk("p", "w-text dim", gold + " of " + BENCH.length + " with three stars. Practice is free."));
  var g = mk("div", "w-bench"); BENCH.forEach(function(id){ var b = mk("button", ""); b.dataset.bench = id; b.setAttribute("aria-pressed", String(id === bsel)); b.appendChild(mk("b", "", HAND.name(id))); b.appendChild(benchStars(id)); b.appendChild(mk("small", "", HAND.best(id) ? HAND.rank[HAND.level(id)] : "New")); b.addEventListener("click", function(){ benchY = $("wBody").scrollTop; if (bsel === id) return practice(id); bsel = id; demo = null; snd("jack", { gain:.4 }); render(); }); g.appendChild(b); }); B.appendChild(g); B.scrollTop = y || 0;
  go("hot", "Play", HAND.name(bsel), null, function(){ benchY = $("wBody").scrollTop; practice(bsel); }); }
var benchY = 0;
function start(list, self){
  if (RUN || !list.length) return; var c = total(list, self); if (c && !spendMoney(c, list[0].fit ? "the fitting" : "the repair")){ snd("no"); note("You need " + fmtMoney(c - S.money) + " more."); return; }
  snd("buy"); queue = list.slice(1); begin(list[0], self, list.length > 1 ? 2.4 : self ? 1.25 : 1, c); if (window.__saveGame) __saveGame(); }
function showStep(){ var s = RUN.a.steps[RUN.step]; $("wStepT").textContent = s ? (RUN.self ? "Tap: " : "") + s.t : RUN.j.fit ? choiceName(RUN.j.kind, RUN.j.n) + " fitted" : RUN.j.id === "wash" ? "Shining" : RUN.j.name + (RUN.tune ? " as good as it gets" : " fixed"); }
function done(){ var j = RUN.j; if (!RUN.tune) j.fix(); snd(queue.length ? "ok" : "win"); flash = 1; RUN.end = queue.length ? .35 : HAND.finish(RUN) ? 9 : 1.1; $("wCash").textContent = fmtMoney(S.money); showStep(); if (window.__saveGame) __saveGame(); }
/* leaving halfway: the mechanic finishes what you paid him for; your own unfinished job is put back and the parts are refunded */
function finishAll(){ if (!RUN) return; if (!RUN.end){ if (RUN.tune); else if (RUN.self){ S.money += RUN.paid; refreshMoneyUI(); } else RUN.j.fix(); } queue.forEach(function(j){ j.fix(); }); RUN = null; queue = []; $("wStep").classList.remove("on"); }
/* say what is still wrong, so nobody drives off thinking one repair did it all */
function left(j){ if (!j || j.fit || j.bench) return; var l = faults(); if (!l.length) return; var n = j.inner && S.engBlown ? ENGINE_PARTS.due().filter(function(p){ return p.broken; }).map(function(p){ return p.name; }) : l.map(function(q){ return q.name; }); if (!n.length) return;
  note(j.name + " done. Still to fix: " + n.slice(0, 4).join(", ").toLowerCase() + (n.length > 4 ? " and " + (n.length - 4) + " more" : "") + "."); }
function progress(){ return { q:function(i){ var s = RUN.a.steps[i]; if (!s) return 0; if (i < RUN.step) return 1; if (i > RUN.step) return 0; return Math.min(1, (RUN.tap + Math.max(0, RUN.f)) / s.n); }, n:function(i, k){ if (i < RUN.step) return 1; if (i > RUN.step) return 0; return k < RUN.tap ? 1 : k === RUN.tap ? Math.max(0, RUN.f) : 0; } }; }
function hitTap(){ var s = RUN.a.steps[RUN.step]; RUN.f = 0; snd(s.sfx, { rate:RUN.speed > 2 ? 1.25 : 1 }); }
function work(dt){
  if (!RUN) return; if (RUN.end){ RUN.end -= dt; if (RUN.end <= 0){ var self = RUN.self, sp = RUN.speed, was = RUN.j; RUN = null; if (queue.length) begin(queue.shift(), self, sp); else { pick = null; if (was.stand && !due(was)){ fx.fixed = was.id; fx.fixedAt = performance.now() / 1000 + .1; } if (was.stand && !due(was) && onEngine().some(due)) sel = null; $("wStep").classList.remove("on"); render(); left(was); } } return; }
  var g = playing(); if (g !== shownGame){ shownGame = g; render(); }
  if (g){ if (HAND.tick(RUN, dt)){ var gs = RUN.a.steps[RUN.step]; if (gs.pre) RUN.preDone = RUN.step; else { RUN.step++; RUN.wait = .16; } shownGame = null; render(); if (RUN.step >= RUN.a.steps.length) return done(); showStep(); } return; }
  var s = RUN.a.steps[RUN.step]; if (RUN.f < 0){ if (!RUN.self){ RUN.wait -= dt * RUN.speed; if (RUN.wait <= 0) hitTap(); } return; }
  RUN.f += dt / s.dur * RUN.speed; if (RUN.f >= 1){ RUN.f = -1; RUN.tap++; RUN.wait = .08; if (RUN.tap >= s.n){ RUN.tap = 0; RUN.step++; RUN.wait = .16; if (RUN.step >= RUN.a.steps.length) return done(); showStep(); } }
}

/* ---------- the panel ---------- */
var noteT = 0; function note(t){ var e = $("wBody").querySelector(".w-note"); if (!e){ e = mk("p", "w-text w-note"); e.style.color = "var(--accent)"; $("wBody").insertBefore(e, $("wBody").firstChild); } e.textContent = t; $("wBody").scrollTop = 0; }
function colour(b){ return b > .6 ? "var(--danger)" : b > .25 ? "var(--accent)" : "var(--go)"; }
function go(cls, name, small, price, fn){ var b = mk("button", "w-go " + cls), l = mk("div", "", name); l.appendChild(mk("small", "", small)); b.appendChild(l); if (price !== null) b.appendChild(mk("b", "", price ? fmtMoney(price) : "Free")); if (S.money < price) b.classList.add("no"); b.addEventListener("click", fn); $("wFoot").appendChild(b); return b; }
function render(){
  if (!isOpen()) return; var B = $("wBody"), F = $("wFoot"), f = faults(); B.innerHTML = ""; F.innerHTML = ""; var V = RUN || pick || tab === "fit" ? "" : view; ["room", "stand"].forEach(function(q){ $("uiWorkshop").classList.toggle(q, V === q); }); var hg = playing(); $("uiWorkshop").classList.toggle("hand", !!(hg || RUN && RUN.rep)); $("wName").textContent = V === "stand" ? "Engine stand" : BODIES[S.bodyIdx].name; $("wCash").textContent = fmtMoney(S.money); $("wHead").classList.toggle("in", !!(RUN || pick || V === "stand")); var nw = waits();
  if (!RUN && !pick && V !== "stand"){ var st = MENUS.strip(tab); st.id = "wTabs"; [["repair", f.length], ["fit", nw.length]].forEach(function(q){ if (!q[1]) return; var m = mk("em", "", q[1]); if (q[0] === "repair") m.style.background = "var(--danger)"; st.querySelector('[data-gs="' + q[0] + '"]').appendChild(m); }); $("wTabs").replaceWith(st); }
  if (RUN && RUN.rep){ $("wTitle").textContent = RUN.j.name; $("wClose").textContent = "Done"; B.appendChild(mk("p", "w-tip", RUN.bench ? HAND.name(bsel) : RUN.tune ? "Back together" : "Fixed by hand")); B.appendChild(mk("p", "w-text dim", RUN.rep.n > 2 ? "Clean, even work. The engine likes it." : "It is fixed either way. Neater work wastes fewer parts and adds a little power.")); go("hot", "Carry on", "", null, function(){ if (RUN && RUN.end) RUN.end = .001; }); if (RUN.bench) go("", "Play again", "", null, function(){ if (!RUN || !RUN.bench) return; finishAll(); practice(bsel); }); return; }
  if (hg){ $("wTitle").textContent = hg.name; $("wClose").textContent = "Leave"; B.appendChild(mk("p", "w-tip", hg.tip)); B.appendChild(mk("p", "w-text dim", hg.fact));
    if (!RUN.bench) go("", "Do it the simple way", "Tap the bolts instead", null, function(){ if (!RUN || !playing()) return; snd("tick"); RUN.plain = RUN.step; shownGame = null; render(); showStep(); });
    if (!RUN.tune){ var rs = Math.max(0, Math.round(RUN.j.cost()) - RUN.paid); go("", "Mechanic finishes it", "", rs, function(){ if (!RUN || !RUN.self || RUN.end) return; if (!spendMoney(rs, "the labour")){ snd("no"); return; } snd("buy"); RUN.self = false; RUN.speed = 1; RUN.wait = 0; shownGame = null; render(); showStep(); }); } return; }
  if (RUN){ $("wTitle").textContent = RUN.j.name; $("wClose").textContent = "Leave"; B.appendChild(mk("p", "w-text", RUN.self ? "Tap the glowing spot on the picture." : "The mechanic is on it.")); B.appendChild(mk("p", "w-text dim", RUN.self ? "Each tap does one bolt or one part. " + (RUN.tune ? "Leave whenever you like, nothing is lost." : RUN.j.fit ? "If you leave now, the part stays on your shelf." : "If you leave now, you get your money back and it stays broken.") : queue.length ? "Next: " + queue.map(function(j){ return j.name.toLowerCase(); }).join(", ") + "." : "It is paid for, so you can leave and it still gets done."));
    if (RUN.tune) return; if (RUN.self){ var rest = Math.max(0, Math.round(RUN.j.cost()) - RUN.paid); go("", "Let the mechanic finish", "You pay his labour", rest, function(){ if (!RUN || !RUN.self || RUN.end) return; if (!spendMoney(rest, "the labour")){ snd("no"); return; } snd("buy"); RUN.self = false; RUN.speed = 1; RUN.wait = 0; render(); showStep(); }); }
    else go("", "Finish now", "Skip the work", null, function(){ if (!RUN) return; finishAll(); pick = null; snd("win"); render(); }); return; }
  $("wClose").textContent = pick ? "Back" : "Done";
  if (pick && !pick.fit && !due(pick)){ pick = null; return render(); }
  if (tab === "fit") return shelf(nw); if (V === "room") return places(f); if (V === "stand") return onStand(B, F); if (V === "bench") return onBench(B);
  if (pick){ var j = pick, b = j.bad(), c = j.cost(); $("wTitle").textContent = j.name; $("wClose").textContent = "Back"; var m = mk("div", "w-meter"), i = mk("i"); i.style.width = Math.max(4, (1 - b) * 100) + "%"; i.style.background = colour(b); m.appendChild(i); B.appendChild(m); B.appendChild(mk("p", "w-text", j.say() + ".")); B.appendChild(mk("p", "w-text dim", j.does)); if (S.insurance && /front|side|rear/.test(j.id)) B.appendChild(mk("p", "w-text dim", "Your insurance pays 75% of this."));
    go("hot", "Fix it yourself", "Parts only, you turn the bolts", Math.round(c * SELF), function(){ start([j], true); }); var al = j.also && j.also(); go("", "Mechanic does it", "Parts and labour", c, function(){ start([j], false); }); if (al) go("", al[0], al[1], al[2], al[3]); return; }
  $("wClose").textContent = came ? "Back" : "Done"; var en = f.filter(function(j){ return j.stand; });
  if (en.length){ var eb = mk("button", "w-row"), ei = mk("i"); eb.dataset.wengine = "1"; ei.style.setProperty("--c", colour(Math.max.apply(null, en.map(function(j){ return j.bad(); })))); eb.appendChild(ei); eb.appendChild(mk("b", "", "Engine")); eb.appendChild(mk("span", "", en[0].id === "engine" ? "Blown. It is on the stand" : en.slice(0, 2).map(function(j, i){ return i ? j.name.toLowerCase() : j.name; }).join(", ") + (en.length > 2 ? " and " + (en.length - 2) + " more" : ""))); eb.appendChild(mk("em", "", fmtMoney(total(en, false)))); eb.addEventListener("click", function(){ toStand(); }); B.appendChild(eb); }
  f.forEach(function(j){ if (!j.stand) rowFor(B, j); });
  var ok = LIST.filter(function(j){ return fits(j) && !due(j) && !(j.id === "engine" && ENGINE_PARTS.due().length); }).map(function(j){ return j.name.toLowerCase(); }), g = mk("p", "w-good"); if (!f.length) g.innerHTML = "<b>Nothing to fix.</b> This car is in perfect shape."; else if (ok.length){ g.innerHTML = "<b>In good shape:</b> "; g.appendChild(document.createTextNode(ok.join(", ") + ".")); } B.appendChild(g);
  if (f.length > 1) go("hot", "Fix everything", f.length + " repairs, done by the mechanic", total(f, false), function(){ start(faults(), false); });
}
/* ---------- the shop room ---------- */
var PLACES = [["lift", "Lift", "Brakes, tires, body"], ["stand", "Engine stand", "See every part"], ["parts", "Parts counter", "Buy and fit"], ["dyno", "Dyno", "Test and tune"]], at = {};
function places(f){
  var R = $("wRoom"); R.innerHTML = ""; PLACES.forEach(function(p){ var b = mk("button", "w-place"), s = mk("span", "", p[1]), n = p[0] === "lift" ? f.filter(function(j){ return !j.stand; }).length : p[0] === "stand" ? f.filter(function(j){ return j.stand; }).length : 0; b.dataset.place = p[0]; s.appendChild(mk("small", "", p[2])); if (n) s.appendChild(mk("em", "", n)); b.appendChild(s); b.addEventListener("click", function(){ walk(p[0]); }); R.appendChild(b); });
  var a = mk("div"), n = f.length; a.id = "wAll"; a.appendChild(mk("b", "", n ? n + (n > 1 ? " things to fix" : " thing to fix") : "This car is in perfect shape")); R.appendChild(a); if (n){ go("hot", n > 1 ? "Mechanic fixes everything" : "Mechanic fixes it", "", total(f, false), function(){ start(faults(), false); }); a.appendChild($("wFoot").lastChild); } else { go("hot", "Play the repair games", "", null, function(){ view = "bench"; came = true; snd("jack", { gain:.5 }); render(); }); a.appendChild($("wFoot").lastChild); } sized = ""; layout();
}
function walk(k){ snd("jack", { gain:.5 }); if (k !== "dyno") travel(k, true); if (k === "dyno") return document.querySelector('#wTabs [data-gs="dyno"]').click(); if (k === "parts"){ if (waits().length){ tab = "fit"; came = true; return render(); } return toStore(); } came = true; if (k === "stand") return toStand(); view = "list"; render(); }
/* side by side when the screen is wide, in two rows when it is held upright */
var sized = "";
function layout(){
  var s = $("wStage"), w = s.clientWidth, h = s.clientHeight, up = h > w, key = w + "x" + h; if (key === sized || !w) return; sized = key; var bar = $("wAll") ? $("wAll").offsetHeight : 50, T = up ? 122 : 62, fl = h - bar - 4, sg = 46;
  /* i0, i1: where the place is on the room's picture; the sign lies on the floor in front of it */
  var put = function(k, V, i0, i1, y0, y1){ var x = Math.max(3, V.x(i0)), e = Math.min(w - 3, V.x(i1)); at[k] = { x:x, y:y0, w:e - x, h:y1 - sg - y0, V:V }; var b = document.querySelector('[data-place="' + k + '"]'); if (b){ b.style.left = x + "px"; b.style.width = e - x + "px"; b.style.top = y0 + "px"; b.style.height = y1 - y0 + "px"; } };
  if (up){ var m = T + (fl - T) * .5, A = RM.fit(w, m - sg, 0, 930), B = RM.fit(w, fl - sg, 925, 1915); put("lift", A, 10, 500, T, m); put("stand", A, 520, 925, T, m); put("parts", B, 930, 1345, m + 8, fl); put("dyno", B, 1355, 1905, m + 8, fl); }
  else { var C = RM.fit(w, fl - sg); put("lift", C, 10, 500, T, fl); put("stand", C, 520, 915, T, fl); put("parts", C, 930, 1345, T, fl); put("dyno", C, 1355, 1905, T, fl); }
}
/* ---------- the engine stand ---------- */
var UPGRADE = { pistons:"forged", valves:"cams", turbo:"turbo", cooling:"cool", engine:"engine" };
function onEngine(){ return LIST.filter(function(j){ return j.stand && fits(j) && (j.id !== "engine" || S.engBlown); }); }
function toStand(id){ var l = onEngine().sort(function(a, b){ return b.bad() - a.bad(); }); sel = id && l.some(function(j){ return j.id === id; }) ? id : l.length ? l[0].id : null; view = "stand"; render(); $("wTags").scrollTop = 0; }
function onStand(B){
  var l = onEngine().sort(function(a, b){ return b.bad() - a.bad(); }), j = byId(sel), G = $("wTags"), y = G.scrollTop; if (!j || l.indexOf(j) < 0){ j = l[0]; sel = j.id; } G.innerHTML = "";
  l.forEach(function(q){ var b = mk("button", "w-tag", q.name), v = q.bad(); b.dataset.tag = q.id; b.style.setProperty("--c", colour(v)); b.style.setProperty("--w", Math.max(5, (1 - v) * 100) + "%"); b.setAttribute("aria-pressed", String(q === j)); b.appendChild(mk("i")); b.appendChild(mk("u")); b.addEventListener("click", function(){ sel = q.id; snd("jack", { gain:.4 }); render(); }); G.appendChild(b); }); G.scrollTop = y;
  var v = j.bad(), c = j.cost(), bad = due(j), see = mk("div", "w-see"), cv = mk("canvas"), d = mk("div"), m = mk("div", "w-meter"), i = mk("i"); $("wTitle").textContent = j.name; $("wClose").textContent = came ? "Back" : "Done"; cv.id = "wPart"; i.style.width = Math.max(4, (1 - v) * 100) + "%"; i.style.background = colour(v); m.appendChild(i); d.appendChild(m); d.appendChild(mk("b", "", bad ? j.say() + "." : "In good shape.")); d.appendChild(mk("p", "", j.does)); see.appendChild(cv); see.appendChild(d); B.appendChild(see);
  if (bad){ go("hot", "Fix it yourself", "Parts only", Math.round(c * SELF), function(){ start([j], true); }); go("", "Call the mechanic", "Parts and labor", c, function(){ start([j], false); }); }
  if (!bad && !S.engBlown && HAND.has(j) && !ENGINE_PARTS.due().some(function(p){ return p.broken; })) go("", "Fine-tune it by hand", HAND.power() > 1.0004 ? "Now +" + ((HAND.power() - 1) * 100).toFixed(1) + "% power, up to 2%" : "Good work adds up to 2% power", 0, function(){ tune(j); });
  go("", "Repair games", "Practice any of them for free", null, function(){ view = "bench"; came = true; snd("jack", { gain:.5 }); render(); });
  var u = UPGRADE[j.id]; if (u && (!bad || u === "engine")) go(bad ? "" : "hot", u === "engine" ? "Look for another engine" : "Upgrade it", "In the parts store", null, function(){ toStore(u); });
}
function rowFor(B, j){ var b = mk("button", "w-row"), c = mk("i");c.style.setProperty("--c", colour(j.bad())); b.dataset.wjob = j.id; b.appendChild(c); b.appendChild(mk("b", "", j.name)); b.appendChild(mk("span", "", j.say())); b.appendChild(mk("em", "", fmtMoney(j.cost()))); b.addEventListener("click", function(){ choose(j); }); B.appendChild(b); }
/* the shelf page: new parts first, then everything you can swap back */
function shelf(nw){
  var B = $("wBody"), cur, k, l;
  if (pick){ k = pick.kind; cur = inCar(k); l = yours(k); $("wTitle").textContent = pick.name; $("wClose").textContent = "Back"; var g = mk("div", "w-pics"), same = pick.n === cur && !fresh(k, cur);
    l.forEach(function(n){ var b = mk("button", "", ""); b.dataset.wfit = n; b.setAttribute("aria-pressed", String(n === pick.n)); b.appendChild(pic(k, n, 76, 44)); b.appendChild(document.createTextNode(choiceName(k, n))); b.appendChild(mk("small", "", fresh(k, n) ? "New" : n === cur ? "In the car" : isNew(k) === n ? "New" : "On the shelf")); b.addEventListener("click", function(){ pick = fitJob(k, n); snd("jack", { gain:.4 }); render(); }); g.appendChild(b); }); B.appendChild(g);
    var p = mk("p", "w-text"), old = k === "engine" ? CARS.shelf("eng", pick.n) : null; if (same) p.textContent = "This is what is in the car now."; else if (k === "engine"){ var e = ENGINES.find(function(x){ return x.id === pick.n; }), hp = peakStats(e).pp; p.textContent = hp + " hp. " + (BOX.brings(e.id)) + (fresh(k, e.id) || !old ? "" : old.engBlown ? " This one is blown and needs a rebuild." : old.engDmg > 5 ? " This one is worn: down " + Math.round(old.engDmg * .45) + "% on power." : ""); } else if (k === "gearbox") p.textContent = pick.n === "auto" ? "It shifts by itself: pick D and drive." : "You shift: clutch in, pick a gear, ease it out."; else p.innerHTML = T.diff(T.stats(), T.stats(T.withPart(k, pick.n))) || (k === "tire" ? T.TIRES[pick.n].note : T.PARTS[k].note); B.appendChild(p);
    if (same) return go("", "More in the parts store", "See what else fits", null, function(){ toStore(k); }); go("hot", "Fit it yourself", "You turn the bolts", 0, function(){ start([pick], true); }); go("", "Mechanic fits it", "You pay the labour", pick.cost(), function(){ start([pick], false); }); return; }
  var row = function(k, n, small, right){ var b = mk("button", "w-row pic"); b.dataset.wshelf = k; b.appendChild(pic(k, n, 70, 44)); b.appendChild(mk("b", "", k === "engine" ? choiceName(k, n) : kindName(k))); b.appendChild(mk("span", "", small)); b.appendChild(mk("em", "", right)); b.addEventListener("click", function(){ pick = fitJob(k, n); snd("jack", { gain:.6 }); render(); }); B.appendChild(b); };
  if (nw.length){ B.appendChild(mk("div", "w-sub", "New, ready to go in")); nw.forEach(function(j){ row(j.kind, j.n, j.kind === "engine" ? "Engine" : choiceName(j.kind, j.n), "Fit"); }); }
  var rest = KINDS().filter(function(k){ return !nw.some(function(j){ return j.kind === k; }) && yours(k).length > 1; });
  if (rest.length){ B.appendChild(mk("div", "w-sub", "Yours to swap")); rest.forEach(function(k){ row(k, inCar(k), k === "engine" ? "Engine, " + (yours(k).length - 1) + " more on the shelf" : choiceName(k, inCar(k)), "Swap"); }); }
  if (!nw.length && !rest.length) B.appendChild(mk("p", "w-text dim", "Your shelf is empty. Parts you buy land here, and you put them in yourself or let the mechanic do it."));
  if (nw.length > 1) go("hot", "Fit everything new", nw.length + " parts, done by the mechanic", total(nw, false), function(){ start(waits(), false); }); go(nw.length ? "" : "hot", "Parts store", "Engines, turbos, brakes, tires", null, function(){ toStore(); });
}
function choose(j){ if (j.stand) return toStand(j.id); pick = j; snd("jack", { gain:.6 }); render(); }

/* ---------- drawing ---------- */
var K = null, kc = null, spot = null, marks = [], RM = SHOP_ROOM;
/* where the car stands on the lift */
function carShot(w, h){ var b = BODIES[S.bodyIdx], fit = pxSolidFit(b.style, LOOKS.opts(S.look, S.bodyIdx), w * .74, h * .42, 1e9), half = (fit.b.r - fit.b.l) * fit.L / 2; return { L:fit.L, l:w / 2 - half, r:w / 2 + half, h:fit.b.h * fit.L }; }
function back(c, w, h, gy, t, dark, x0, x1){ RM.back(c, w, h, gy, dark, x0, x1, t); RM.live(c, w, h, gy, t, dark ? 1 - dark * .8 : 1); }
function overview(c, w, h, t, dt){
  var gy = Math.round(h * .86), f = carShot(w, h), room = Math.max(0, gy - f.h - 66), to = (pick ? pick.lift : .5) * Math.min(room, h * .27); lift += (to - lift) * Math.min(1, dt * 2.6); var y = lift + Math.sin(t * 9) * Math.min(.6, Math.abs(to - lift) * .1), top = Math.max(44, gy - f.h - Math.min(room, h * .27) - 8), px1 = Math.max(12, f.l - 4), px2 = Math.min(w - 12, f.r + 4); back(c, w, h, gy, t, .10, 0, 940);
  var len = f.r - f.l, p1 = f.l + len * .30, p2 = f.l + len * .72; RM.posts(c, p1, p2, gy - 2, -6, len * .038);
  c.fillStyle = "rgba(4,6,10," + (.5 - y / h * .5) + ")"; c.beginPath(); c.ellipse(w / 2, gy - 4, (f.r - f.l) * .46, 7, 0, 0, 7); c.fill(); RM.park(c, f.l, f.r, gy - 2, y, gy - 2); RM.arms(c, p1, p2, gy - y - f.h * .17, len);
  /* markers on what is wrong */
  marks = []; var seen = {}; (tab === "fit" ? pick ? [pick] : waits() : faults()).forEach(function(j){ var X = f.l + (f.r - f.l) * j.at[0], Y = gy - y - f.h * (1 - j.at[1]), k = Math.round(X / 26) + "," + Math.round(Y / 26); while (seen[k]){ Y -= 27; k = Math.round(X / 26) + "," + Math.round(Y / 26); } seen[k] = 1; if (pick ? pick !== j : marks.length > 6) return; marks.push({ j:j, x:X, y:Y }); var b = j.bad(), plus = !!j.fit, col = plus ? "#3fd17a" : b > .6 ? "#ff4b3e" : b > .25 ? "#ffd21f" : "#3fd17a", p = 1 + Math.sin(t * 5) * .1; c.save(); c.translate(X, Y); c.scale(p, p); c.rotate(Math.PI / 4); c.fillStyle = "#07090c"; c.fillRect(-11, -11, 22, 22); c.fillStyle = col; c.fillRect(-9, -9, 18, 18); c.rotate(-Math.PI / 4); c.fillStyle = "#0b0d11"; if (plus){ c.fillRect(-1.8, -6, 3.6, 12); c.fillRect(-6, -1.8, 12, 3.6); } else { c.fillRect(-1.6, -7, 3.2, 8); c.fillRect(-1.6, 3, 3.2, 3.2); } c.restore(); });
  /* the mechanic goes to what you picked */
  var s = clamp(len * .40 / 92, .62, 1.7); man.to = pick ? clamp(f.l + (f.r - f.l) * pick.at[0] - 34 * s, 24, w - 40) : clamp(f.l + 18 + Math.sin(Math.floor(t / 7) * 2.4) * .5 * (f.r - f.l) + (f.r - f.l) * .4, 24, w - 40); if (man.x < 1) man.x = man.to; var d = man.to - man.x, wk = Math.abs(d) > 2; man.x += clamp(d, -dt * 62, dt * 62); RM.man(c, man.x, Math.min(h - 6, gy + 18), s, t, wk ? Math.sign(d) : 1, wk, !!pick && !wk && "reach");
  /* grinding and welding on what you picked */
  if (pick && !pick.fit && !wk){ var X = f.l + (f.r - f.l) * pick.at[0], Y = gy - y - f.h * (1 - pick.at[1]) + 14, go = t % 3.2 < 1.5; if (go){ RM.arc(c, X, Y, 60, t); if (Math.random() < dt * 40) RM.shower(X, Y, 3, .5, gy + 4); } }
  RM.sparks(c, dt);
}
function closeUp(c, w, h, t, dt){
  back(c, w, h, Math.round(h * .86), t, .58, 0, 940); var g = c.createRadialGradient(w / 2, h * .46, 10, w / 2, h * .46, w * .55); g.addColorStop(0, "rgba(255,232,180,.26)"); g.addColorStop(1, "rgba(255,232,180,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (kc !== c){ kc = c; K = engKit(c); }
  if (playing()){ var vs = Math.min(w / 400, h / 262); view2 = { x:w / 2, y:h / 2, s:vs }; c.save(); c.translate(w / 2, h / 2); c.scale(vs, vs); HAND.draw(K, { w:w / 2 / vs, h:h / 2 / vs, tall:h > w * 1.05 }, RUN, t); c.restore(); return; }
  var s = Math.min(w / 412, (h - 92) / 272), X = w / 2, Y = 46 + (h - 92) / 2, P = progress(), st = RUN.a.steps[RUN.step]; c.save(); c.translate(X, Y); c.scale(s, s); RUN.a.draw(K, P, RUN.w, t);
  spot = null; if (st && !RUN.end){ var at = st.at(RUN.tap); if (RUN.f >= 0 && st.tool){ WORK_ART.tool(K, st.tool, at[0], at[1], RUN.f, t); if (/gun|hammer|weld/.test(st.tool) && Math.random() < dt * (st.tool === "hammer" ? 14 : 40)) for (var i = 0; i < 6; i++) sparks.push({ x:at[0], y:at[1], vx:(Math.random() - .5) * 190, vy:-Math.random() * 150, l:.35 + Math.random() * .2 }); }
    if (RUN.self && RUN.f < 0){ spot = { x:X + at[0] * s, y:Y + at[1] * s }; var p = (t * 1.5) % 1; c.lineWidth = 3; c.strokeStyle = "#07090c"; c.beginPath(); c.arc(at[0], at[1], 17, 0, 7); c.stroke(); c.strokeStyle = "#ffd21f"; c.lineWidth = 2.6; c.stroke(); c.globalAlpha = 1 - p; c.beginPath(); c.arc(at[0], at[1], 17 + p * 20, 0, 7); c.stroke(); c.globalAlpha = .25 + .2 * Math.sin(t * 7); c.fillStyle = "#ffd21f"; c.beginPath(); c.arc(at[0], at[1], 15, 0, 7); c.fill(); c.globalAlpha = 1; } }
  c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round"; sparks = sparks.filter(function(q){ q.l -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 420 * dt; if (q.y > 130 && q.vy > 0) q.vy *= -.4; var a = clamp(q.l * 3, 0, 1); [[5, "rgba(255,110,20," + a * .3 + ")"], [1.7, q.l > .22 ? "rgba(255,248,214," + a + ")" : "rgba(255,170,60," + a + ")"]].forEach(function(z){ c.lineWidth = z[0]; c.strokeStyle = z[1]; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * .03, q.y - q.vy * .03); c.stroke(); }); return q.l > 0; }); c.restore(); c.restore();
  if (flash > 0){ var u = (1 - flash) * (w + 160) - 80; c.save(); c.globalCompositeOperation = "lighter"; g = c.createLinearGradient(u - 60, 0, u + 60, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(.5, "rgba(255,255,255,.4)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.transform(1, 0, -.25, 1, 50, 0); c.fillRect(u - 60, 0, 120, h); c.restore(); flash = Math.max(0, flash - dt * 1.5); }
  if (RUN.rep){ var rs = Math.min(w / 400, h / 262); c.save(); c.translate(w / 2, h / 2); c.scale(rs, rs); HAND.report(K, { w:w / 2 / rs, h:h / 2 / rs, tall:h > w * 1.05 }, RUN.rep, dt, t); c.restore(); }
  var all = RUN.a.steps.reduce(function(a, q){ return a + q.n; }, 0), dn = RUN.a.steps.reduce(function(a, q, i){ return a + P.q(i) * q.n; }, 0); $("wBar").firstChild.style.width = (RUN.end ? 100 : dn / all * 100) + "%";
}
/* the picked part and the last one made new, with their times, for the effects */
var fx = {};
/* walking to a place: the old picture rushes past while the new one settles */
function travel(k, inward){
  var s = $("wStage"), a = $("wCanvas"), b = $("wHi"); if (!s.animate || !a.width || window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return; var g = document.createElement("canvas"), q = at[k] || { x:s.clientWidth * .3, y:0, w:0, h:s.clientHeight }, w = s.clientWidth, h = s.clientHeight, o = (q.x + q.w / 2) / w * 100 + "% " + (q.y + q.h / 2) / h * 100 + "%"; g.width = a.width; g.height = a.height; var c = g.getContext("2d"); c.drawImage(a, 0, 0); if (b.clientWidth && b.width) c.drawImage(b, 0, 0, g.width, g.height);
  g.style.cssText = "position:absolute;left:" + s.offsetLeft + "px;top:" + s.offsetTop + "px;width:" + w + "px;height:" + h + "px;pointer-events:none;z-index:3;transform-origin:" + o; $("uiWorkshop").appendChild(g); var end = function(){ g.remove(); }; g.animate([{ transform:"scale(1)", opacity:1 }, { transform:inward ? "scale(2.1)" : "scale(.62)", opacity:0 }], { duration:380, easing:"cubic-bezier(.5,0,.7,.4)", fill:"forwards" }).onfinish = end; setTimeout(end, 700);
  requestAnimationFrame(function(){ s.animate([{ transform:inward ? "scale(.86)" : "scale(1.35)", opacity:.2 }, { transform:"scale(1)", opacity:1 }], { duration:420, easing:"cubic-bezier(.2,.8,.3,1)" }); });
}
function standing(t){
  if ([].some.call($("wTags").children, function(b){ return !fits(byId(b.dataset.tag)); })) return render();      /* another engine went in while the stand was open */
  if (fx.sel !== sel){ fx.sel = sel; fx.since = t; }
  var G = $("wTags"), s = $("wStage"), x = G.offsetLeft + G.offsetWidth, w = s.clientWidth - x + 4, h = Math.min(s.clientHeight - 48, w * .74), r = { x:x - 6, y:Math.max(40, (s.clientHeight - h) * .62), w:w, h:h - 6 };
  hot = SHOP_ART.stand($("wHi"), s, r, [].map.call(G.children, function(b){ return { id:b.dataset.tag, bad:byId(b.dataset.tag).bad(), on:b.dataset.tag === sel, x:x, y:G.offsetTop + b.offsetTop + b.offsetHeight / 2 - G.scrollTop }; }).filter(function(q){ return q.y > G.offsetTop && q.y < G.offsetTop + G.clientHeight; }), t, tone, fx); hot.at = r;
  var p = $("wPart"); if (p && sel) SHOP_ART.single(p, sel, byId(sel).bad(), t, fx.since);
}
var hot = {}, tone = function(b){ return b > .6 ? "#ff4b3e" : b > .25 ? "#ffd21f" : "#3fd17a"; };
function shopRoom(c, w, h, t, dt, px){
  layout(); var L = at.lift, D = at.dyno, q = function(v){ return v / px; }, up = D && D.y > L.y + 20; if (!L) return; var gy = q(L.y + L.h);
  if (up){ var m = q(D.y - 6); c.save(); c.beginPath(); c.rect(0, m, w, h); c.clip(); back(c, w, h, q(D.y + D.h), t, 0, 925, 1915); c.restore(); SHOP_ART.room(c, at, t, px, true); c.save(); c.beginPath(); c.rect(0, 0, w, m); c.clip(); back(c, w, m, gy, t, 0, 0, 930); c.fillStyle = "#07090c"; c.fillRect(0, m - 2, w, 3); }
  else { back(c, w, h, gy, t, 0); SHOP_ART.room(c, at, t, px, true); c.save(); }
  SHOP_ART.room(c, at, t, px, false); var sh = c.createLinearGradient(0, 0, 0, q(62)); sh.addColorStop(0, "rgba(6,8,12,.72)"); sh.addColorStop(1, "rgba(6,8,12,0)");
  /* the lift goes up while the mechanic welds under the car, then comes down */
  var x0 = q(L.x) + 2, x1 = q(L.x + L.w) - 2, cw = x1 - x0, ill = faults().length > 0, beat = t % 18, b = BODIES[S.bodyIdx], f = pxSolidFit(b.style, LOOKS.opts(S.look, S.bodyIdx), cw, 1e9, 1e9), tall = f.b.h * f.L, s = cw * .37 / 92, tip = 122 * s, most = Math.max(8, Math.min(tip, gy - tall - q(up ? 118 : 58))), want = ill && beat < 12 ? most : 10; if (most < tip) s *= most / tip;
  lift = lift || 10; lift += clamp((want - lift) * dt * 1.8, -dt * 46, dt * 46); var mid = (x0 + x1) / 2, p1 = x0 + cw * .30, p2 = x0 + cw * .72;
  RM.posts(c, p1, p2, gy - 3, -4, cw * .036); c.fillStyle = "rgba(4,6,10," + (.5 - lift / 400) + ")"; c.beginPath(); c.ellipse(mid, gy + 1, cw * .46, 4, 0, 0, 7); c.fill(); RM.park(c, x0, x1, gy, lift, gy + 2); RM.arms(c, p1, p2, gy - lift - cw * .046, cw);
  var under = ill && beat < 10.5 && lift > most * .92; man.to = under ? mid + cw * .06 : ill && beat < 12 ? x1 - cw * .10 : x1 - cw * .10 + Math.sin(Math.floor(t / 6) * 2.4) * cw * .10; if (man.x < 1) man.x = man.to; var d = man.to - man.x, wk = Math.abs(d) > 1; man.x += clamp(d, -dt * 36, dt * 36);
  var busy = under && !wk, tp = RM.man(c, man.x, gy + 6, s, t, wk ? Math.sign(d) : 1, wk, busy); if (busy && t % 1.5 < 1.1){ RM.arc(c, tp.x, tp.y, cw * .24, t); if (Math.random() < dt * 60) RM.shower(tp.x, tp.y, 3, 2.6 * (Math.random() - .5) + 3.1, gy + 8); } RM.sparks(c, dt); c.fillStyle = sh; c.fillRect(0, 0, w * (up ? 1 : .34), q(62));
  c.restore(); var o = $("wHi"); if (o.width > 1){ o.width = o.height = 1; }
}
var raf = 0, last = 0, fine = 1, dots = 1, slow = .016, eased = 0;
/* on a slow phone, use fewer dots so it stays smooth */
function pace(dt, f){ if (dt > 0){ slow = lerp(slow, dt, .05); eased += dt; if (slow > .034 && f > .7 && eased > 1.5){ eased = 0; return f * .82; } } return f; }
/* the bench shows the game you picked, playing by itself until you start */
function demoShot(c, w, h, t, dt){ if (!demo){ demo = HAND.GAME[bsel === "caps" ? "torque" : bsel]({ caps:bsel === "caps", w:{}, level:0 }); demoT = 0; } if (kc !== c){ kc = c; K = engKit(c); } demoT += dt; if (demoT < 1.2) demo.tick(Math.min(dt, .03)); var s = Math.min(w / 400, h / 262), V = { w:w / 2 / s, h:h / 2 / s, tall:h > w * 1.05 }; c.save(); c.translate(w / 2, h / 2); c.scale(s, s); demo.draw(K, V, t); c.restore(); c.fillStyle = "rgba(8,11,15,.34)"; c.fillRect(0, 0, w, h); }
function frame(t, dt){ var cv = $("wCanvas"), cw = cv.clientWidth, chh = cv.clientHeight; if (!cw) return; var px = Math.max(1, cw / GARAGE_ROOM.W), w = Math.round(cw / px), h = Math.round(chh / px); fine = pace(dt, fine); SHOP_ART.quality(fine); var d = Math.min(2, window.devicePixelRatio || 1) * fine, W = Math.round(cw * d), H = Math.round(chh * d); if (cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; } var c = cv.getContext("2d"); dots = W / w; c.setTransform(dots, 0, 0, H / h, 0, 0); work(dt); if (RUN) closeUp(c, w, h, t, dt); else if (tab !== "fit" && !pick && view === "room") shopRoom(c, w, h, t, dt, px); else if (tab !== "fit" && !pick && view === "stand"){ back(c, w, h, Math.round(h * .86), t, .40, 470, 1350); standing(t); } else if (tab !== "fit" && !pick && view === "bench"){ spot = null; demoShot(c, w, h, t, dt); } else { spot = null; overview(c, w, h, t, dt); } }
function loop(now){ raf = isOpen() ? requestAnimationFrame(loop) : 0; if (!raf) return; now = (now || performance.now()) / 1000; var dt = Math.min(.06, Math.max(0, now - last)); last = now; frame(now, dt); drawPics(now); }
$("wStage").addEventListener("pointerdown", function(e){
  var cv = $("wCanvas"), x = e.offsetX / cv.clientWidth * cv.width / dots, y = e.offsetY / cv.clientHeight * cv.height / dots; try{ initAudio(); }catch(x2){}
  if (RUN && RUN.rep){ if (RUN.end && RUN.rep.t > 1) RUN.end = .001; return; }
  if (playing()){ var g = playing(), q = toGame(e); if (!g.end && g.t > .3){ finger = e.pointerId; try{ $("wStage").setPointerCapture(e.pointerId); }catch(x3){} g.down(q[0], q[1]); } return; }
  if (RUN){ if (spot && Math.hypot(x - spot.x, y - spot.y) < 44) hitTap(); return; }
  if (tab !== "fit" && !pick && view === "stand"){ var r = hot.at, best = null, X = e.offsetX - (r ? r.x : 0), Y = e.offsetY - (r ? r.y : 0); Object.keys(hot).forEach(function(k){ var a = hot[k]; if (k === "at" || !a || !onEngine().some(function(j){ return j.id === k; }) || X < a[0] - 6 || Y < a[1] - 6 || X > a[0] + a[2] + 6 || Y > a[1] + a[3] + 6) return; if (!best || a[2] * a[3] < best.s) best = { k:k, s:a[2] * a[3] }; }); if (best){ sel = best.k; snd("jack", { gain:.4 }); render(); } return; }
  if (tab !== "fit" && !pick && view === "room") return; if (tab !== "fit" && !pick && view === "bench") return practice(bsel);
  var m = marks.reduce(function(a, b){ var d = Math.hypot(b.x - x, b.y - y); return d < 34 && (!a || d < a.d) ? { j:b.j, d:d } : a; }, null); if (m && !pick) choose(m.j); });

/* the hand games follow the finger */
var view2 = { x:0, y:0, s:1 }, finger = null;
function toGame(e){ var cv = $("wCanvas"); return [(e.offsetX / cv.clientWidth * cv.width / dots - view2.x) / view2.s, (e.offsetY / cv.clientHeight * cv.height / dots - view2.y) / view2.s]; }
$("wStage").addEventListener("pointermove", function(e){ var g = finger === e.pointerId && playing(); if (g && !g.end){ var q = toGame(e); g.move(q[0], q[1]); } });
["pointerup", "pointercancel"].forEach(function(n){ $("wStage").addEventListener(n, function(e){ if (finger !== e.pointerId) return; finger = null; var g = playing(); if (g && !g.end) g.up(); }); });

/* ---------- open and leave ---------- */
/* open() the shop room, open("repair") the list by the lift, open("engine") or open("pistons") the engine stand, open("clutch") a repair, open("fit"), open("fit", "turbo", 2) one part */
var tab = "repair", view = "room", sel = null, came = false;
function open(id, kind, n){ if (RUN) return; closeDrawer(); if (window.PARTS_STORE) PARTS_STORE.close(true); tab = id === "fit" ? "fit" : "repair"; pick = null; came = false; view = id === "bench" ? "bench" : id ? "list" : "room"; sel = null; demo = null; RM.calm(); if (!id) SHOP_ART.next(); if (tab === "fit"){ if (kind && KINDS().indexOf(kind) >= 0) pick = fitJob(kind, n !== undefined ? n : isNew(kind) !== undefined ? isNew(kind) : inCar(kind)); } else if (id){ var j = byId(id); if (id === "engine" && !S.engBlown && ENGINE_PARTS.due().length) j = byId(ENGINE_PARTS.due()[0].id); if (j && j.stand){ view = "stand"; sel = j.id; } else if (j && due(j)) pick = j; } man.x = 0; U.open("uiWorkshop"); render(); if (!raf){ last = performance.now() / 1000; loop(); } }
function close(){ finishAll(); pick = null; U.close("uiWorkshop"); if (window.__saveGame) __saveGame(); U.sync(); }
$("wClose").addEventListener("click", function(){ if (!RUN && pick){ pick = null; render(); return; } if (RUN){ snd(RUN.self && !RUN.end ? "metal_drop" : "win"); finishAll(); pick = null; render(); return; } if (came){ travel(view, false); came = false; tab = "repair"; view = "room"; render(); return; } close(); });
/* the phone may close the game while it is hidden, so settle the job before it is saved */
document.addEventListener("visibilitychange", function(){ if (document.hidden && RUN){ finishAll(); pick = null; render(); if (window.__saveGame) __saveGame(); } });
return { open:open, close:close, list:LIST, mechanic:SHOP_ROOM.man, pic:pic, drawPics:drawPics, waits:waits, yours:yours, inCar:inCar, kindName:kindName, choiceName:choiceName, labour:function(k){ return LABOUR[k] || 100; }, snd:snd,
  /* the store: bought and to be fitted by the mechanic right away */
  fitNow:function(k, n){ open("fit", k, n); start([pick], false); }, faults:faults, start:start, tune:function(id){ tune(byId(id)); }, get game(){ return playing(); }, practice:practice, refresh:function(){ if (isOpen()) render(); }, bench:BENCH, byId:byId, frame:frame, tap:function(){ if (RUN && RUN.f < 0 && !RUN.end) hitTap(); }, get run(){ return RUN; }, get view(){ return tab === "fit" ? "fit" : view; }, get spot(){ return spot && { x:spot.x * dots, y:spot.y * dots }; } };
})();
