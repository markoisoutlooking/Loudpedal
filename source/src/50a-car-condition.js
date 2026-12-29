/* ================================================================
   What shape each car is in. Every car has its own record in
   S.carCond[bodyIdx]; S.damage, S.fuel, S.tireWear and the rest below
   always read and write the car being driven, so other code can keep
   using them as before.
   - damage is the bodywork, split into front, side and rear (CARS.hit
     says where the next knock lands); engDmg is the engine itself
   - engine damage lands in one part (ENGINE_PARTS below): S.engDmg is always
     the sum of them, so other code can go on adding to it
   - carWear(part, amount) wears pads or discs; carCond() reads it all.
     S.brakesOut: the worn-out brakes failed (34-chassis.js), new pads or discs end it
   - a car you just bought, and a car on a test drive, is as new
   - engine wear belongs to the engine and gearbox wear to the gearbox: a new
     one starts as new, and the old one keeps its damage on the shelf
     (CARS.fitted, called from 93-engine-swap.html)
   - a career event lends you a fresh car (CARS.lend / CARS.giveBack)
   ================================================================ */
const CARS = (() => {
  const NEW = { damage:0, gearboxDmg:0, clutchWear:0, tireWear:0, fuel:100, oilLevel:1, plugFoul:0, battery:12.6,
    coolantLow:false, headlightOut:false, flatTire:false, blownWheel:"", softFlat:0, rimWear:0, rimSeed:0, spikeDamage:0, engineFire:false, burnt:0, carKm:0,
    engDmg:0, wPiston:0, wGasket:0, wValve:0, wBearing:0, wTurbo:0, pads:0, discs:0, brakesOut:false, align:0, hurtSide:0, hurtRear:0, hurtRoof:0,
    beltBroken:false, pistonBroken:false, engBlown:false, boxBroken:false, handBuilt:0, build:"", ran:0, fail:"", failCyl:0 };      /* set by the engine and gearbox code when something gives way */
  const ENGINE_OWN = ["engDmg","wPiston","wGasket","wValve","wBearing","wTurbo","plugFoul","oilLevel","coolantLow","beltBroken","pistonBroken","engBlown","handBuilt","build","ran","fail","failCyl"], BOX_OWN = ["gearboxDmg","clutchWear","boxBroken"];
  let lent = null, guest = null;
  const owned = i => !!(S.ownedBodies && S.ownedBodies[i]);
  const good = (k, v) => typeof v === typeof NEW[k] && (typeof v !== "number" || isFinite(v));
  function rec(i){
    if (!owned(i)){ if (!guest || guest.i !== i) guest = { i, c:Object.assign({}, NEW) }; return guest.c; }
    if (!S.carCond || typeof S.carCond !== "object") S.carCond = {};
    let c = S.carCond[i];
    if (!c || typeof c !== "object") c = S.carCond[i] = Object.assign({}, NEW);
    return c;
  }
  const now = () => lent || rec(S.bodyIdx);
  function field(k){
    Object.defineProperty(S, k, { enumerable:true, configurable:true,
      get:() => { const v = now()[k]; return good(k, v) ? v : NEW[k]; }, set:v => { now()[k] = v; } });
  }
  S.carCond = S.carCond || {};
  Object.keys(NEW).forEach(field);
  /* the engine: what is added goes to the part that would suffer from it, a repair of the total shrinks all alike */
  const INNER = ["wPiston","wGasket","wValve","wBearing","wTurbo"], sum = c => INNER.reduce((a, k) => a + (good(k, c[k]) ? c[k] : 0), 0);
  function blame(){
    const E = eng(), rotor = E.rotors > 0; if (E.electric) return "wBearing";
    if (S.pistonBroken) return "wPiston";
    if ((S.valveFloat || 0) > 0) return rotor ? "wPiston" : "wValve";
    if (S.oilLevel < .35) return E.turbo && Math.random() < .35 ? "wTurbo" : "wBearing";
    if ((S.oilTemp || 80) < 45) return "wBearing";
    return S.temp > 106 ? "wGasket" : "wPiston";
  }
  Object.defineProperty(S, "engDmg", { enumerable:true, configurable:true,
    get:() => { const v = now().engDmg; return good("engDmg", v) ? v : 0; },
    set:v => { v = clamp(+v || 0, 0, 100); const c = now(), was = S.engDmg; let d = v - was; INNER.forEach(k => { if (!good(k, c[k])) c[k] = 0; });
      if (d > 0){ if (c.engBlown){ if (was < 99.9 && !c.opened){ c.wPiston += d / 2; c.wBearing += d / 2; } } else { const k = blame(); if (d < 3 && window.ENGINE_BUILD){ d *= ENGINE_BUILD.life(k); v = Math.min(100, was + d); } c[k] += d; } }      /* how it was built decides how fast it wears, see 50b */
      else if (d < 0) INNER.forEach(k => { c[k] *= was ? v / was : 0; });
      if (v <= 0){ c.opened = false; c.fail = ""; } c.engDmg = v; } });
  /* saves from before the parts were kept apart, and numbers that were set directly */
  function settleParts(){ const c = now(), t = sum(c), v = S.engDmg; if (c.opened) return c;
    if (v > 0 && t < .01){ if (c.pistonBroken) c.wPiston = v; else { c.wPiston = v * .6; c.wBearing = v * .4; } }
    else if (Math.abs(t - v) > .5) INNER.forEach(k => { c[k] = (c[k] || 0) * v / t; });
    if (c.engBlown && !(c.wPiston > 0) && !(c.wBearing > 0)) c.wPiston = c.wBearing = 50;
    return c; }
  /* one part made new. A blown engine runs again once its pistons and its bearings are both new */
  function fixInner(k){ const c = settleParts(); c[k] = 0; if (window.ENGINE_BUILD) ENGINE_BUILD.mended(k); if (k === "wPiston") c.pistonBroken = false;
    if (c.engBlown){ if (c.wPiston > 0 || c.wBearing > 0){ c.opened = true; return; } c.engBlown = false; }
    c.opened = false; if (sum(c) < 1){ INNER.forEach(q => { c[q] = 0; }); if (c.beltBroken && !onBike()) c.wBearing = 1; } c.engDmg = Math.min(100, sum(c)); }
  /* bodywork: what is added goes to the place that was hit, a repair of the total shrinks every place alike */
  let zone = "", last = "front";
  Object.defineProperty(S, "damage", { enumerable:true, configurable:true,
    get:() => { const v = now().damage; return good("damage", v) ? v : 0; },
    set:v => { v = clamp(+v || 0, 0, 100); const c = now(), was = S.damage, side = S.hurtSide, rear = S.hurtRear;
      if (v > was){ last = zone || "front"; if (last === "front" && v - side - rear >= 30) c.headlightOut = true;      /* the picture shows this lamp smashed from here on (61d2), so the light, the warnings and the repair list say so too */
        if (zone === "side") c.hurtSide = side + v - was; else if (zone === "rear") c.hurtRear = rear + v - was; }
      else if (v < was){ c.hurtRoof = (+c.hurtRoof || 0) * v / was; c.hurtSide = side * v / was; c.hurtRear = rear * v / was; }
      c.damage = v; zone = ""; } });
  const front = () => Math.max(0, S.damage - S.hurtSide - S.hurtRear);
  function fixZone(z){ const c = now(), n = z === "side" ? S.hurtSide : z === "rear" ? S.hurtRear : front(), s = z === "side" ? 0 : S.hurtSide, r = z === "rear" ? 0 : S.hurtRear;
    c.damage = Math.max(0, S.damage - n); if (z === "side" || c.damage < 1) c.hurtRoof = 0; c.hurtSide = s; c.hurtRear = r; }
  /* say which engine and gearbox are in the car. A different one than before: put the old one's wear on the shelf and
     take the wear of the one going in, or none if it is new. True if the engine changed */
  function swapIn(c, k, id, list){
    if (c[k] === undefined || c[k] === id){ c[k] = id; return false; }
    if (!c.shelf || typeof c.shelf !== "object") c.shelf = {};
    const old = {}, put = c.shelf[k + ":" + id] || {}; list.forEach(f => { old[f] = S[f]; });
    c.shelf[k + ":" + c[k]] = old; delete c.shelf[k + ":" + id]; c[k] = id;
    list.forEach(f => { c[f] = good(f, put[f]) ? put[f] : NEW[f]; }); if (k === "eng") c.opened = false; return true;
  }
  function fitted(engine, box){ const c = now(); swapIn(c, "box", box, BOX_OWN); return swapIn(c, "eng", engine, ENGINE_OWN); }
  /* wear of an engine or gearbox that is not in the car: null if it was never in this one */
  const shelf = (k, id) => { const s = now().shelf; return s && s[k + ":" + id] || null; };
  /* throw away the wear of a shelved one, because a new one was bought */
  const renew = (k, id) => { const c = now(); if (c.shelf) delete c.shelf[k + ":" + id]; if (c[k] === id) (k === "eng" ? ENGINE_OWN : BOX_OWN).forEach(f => { c[f] = NEW[f]; }); };
  /* heat and warnings belong to the car you just left */
  function settle(){
    Object.assign(S, { temp:S.engineOn ? 82 : 60, oilTemp:70, clutchTemp:40, brakeTemp:40, tireTemp:28, chargeTemp:32, valveFloat:0,
      limp:false, celReason:"", hazard:false, alarmOn:false, deliveryDamage0:S.damage });
  }
  function wear(part, n){ if (part !== "pads" && part !== "discs" || !(n > 0)) return;
    S[part] = Math.min(1, S[part] + n); if (part === "pads" && S.pads >= 1) S.discs = Math.min(1, S.discs + n * 1.5); }      /* no pad left: metal on metal */
  /* what driving does to a car. An engine running short of oil eats itself, a crooked wheel pulls to one side */
  function drive(dt){
    if (DBG.god){ S.engDmg = 0; return; }
    const E = eng(), km = Math.abs(S.speed) * dt / 1000;
    if (S.engineOn && !E.electric){
      S.oilLevel = clamp(S.oilLevel - km / 260 * (S.engDmg > 50 ? 3 : 1), .1, 1);
      if (S.oilLevel < .3 && S.rpm > E.redline * .55) S.engDmg = Math.min(100, S.engDmg + dt * .5);
    }
    /* rubber: about 160 km of normal driving, sooner with sticky tires, hot tires or bent steering */
    if (!S.airborne) S.tireWear = Math.min(1, S.tireWear + km / 160 * ({ sport:1.3, slick:2.2, winter:S.cond === "snow" ? 1 : 1.4 }[S.tireSet] || 1) * (S.tireTemp > 118 ? 2 : 1) * (1 + Math.abs(S.align)));
    if (S.tireWear > .8 && Math.abs(S.speed) > 8 && !(S.tireSaid > S.time - 240 && S.tireSaid <= S.time)){ S.tireSaid = S.time; say(wetRoad() ? "Bald tires on a wet road. Slow down." : "Your tires are worn out and slippery. Fit new ones in the garage."); }
    if (Math.abs(S.align) > .05 && Math.abs(S.speed) > 4 && !S.airborne) S.lat = clamp(S.lat + S.align * dt * .06 * Math.min(1, Math.abs(S.speed) / 20), -4, 4);
  }
  /* a hard knock does more than dent */
  function knock(impact, side){
    if (impact > 9) S.align = clamp(S.align + (Math.random() < .5 ? -1 : 1) * impact / 38 * (side ? .45 : .3), -1, 1);
    if (!side && last !== "rear" && impact > 17 && front() > 25 && !S.coolantLow && Math.random() < .3){ S.coolantLow = true; say("The radiator is leaking. Watch the temperature."); }
  }
  window.carCond = () => ({ damage:S.damage, front:front(), side:S.hurtSide, rear:S.hurtRear, engine:S.engDmg / 100, gearbox:S.gearboxDmg, clutch:S.clutchWear, pads:S.pads, discs:S.discs, brakesOut:S.brakesOut, tires:S.tireWear, oil:1 - S.oilLevel, plugs:S.plugFoul, align:S.align });
  window.carWear = wear;
  return { NEW, ENGINE_OWN, BOX_OWN, settleParts, fixInner, fitted, shelf, renew, now, rec, settle, front, fixZone, drive, knock, hit(z){ zone = z; }, last:() => last,
    fresh(i){ if (S.carCond) delete S.carCond[i]; if (guest && guest.i === i) guest = null; },
    lend(){ lent = lent || Object.assign({}, NEW); }, giveBack(){ lent = null; } };
})();

/* ================================================================
   The parts inside the engine, for the garage, the roadside mechanic,
   the engine picture and the exhaust smoke.
   - ENGINE_PARTS.list() gives the parts this engine has:
     { id, name, bad 0 new to 1 broken, say, sign, does, cost, fix }
     sign is what the driver sees or hears
   - ENGINE_PARTS.state() is the short form: { pistons:.4, gasket:0, ... }
     with plugs, oil, cooling and belt in it as well
   ================================================================ */
const ENGINE_PARTS = window.ENGINE_PARTS = (() => {
  const rotor = E => E.rotors > 0;
  const ALL = [
    { id:"pistons", w:"wPiston", price:1200, name:E => rotor(E) ? "Rotor seals" : "Pistons", on:E => !E.electric, sign:"Blue smoke, rough idle", does:"Worn rings let oil past and it burns blue. A broken one shakes the engine and costs a lot of power." },
    { id:"gasket", w:"wGasket", price:650, name:E => rotor(E) ? "Coolant seals" : "Head gasket", on:E => !E.electric, sign:"White smoke, runs hot", does:"It seals the head to the block. Heat burns it through, and coolant gets into the cylinders." },
    { id:"valves", w:"wValve", price:900, name:() => "Valves", on:E => !E.electric && !rotor(E), sign:"Ticking and pops", does:"Too many revs bend them. A bent valve doesn't close, so that cylinder pops and loses power." },
    { id:"bearings", w:"wBearing", price:1100, name:() => "Crank bearings", on:E => !E.electric, sign:"Knocking from below", does:"They carry the crankshaft on a film of oil. Low or cold oil wears them until they knock." },
    { id:"motor", w:"wBearing", price:1100, name:() => "Motor", on:E => E.electric, sign:"Whine and less power", does:"Heat burns the windings, and every burnt one costs power." },
    { id:"turbo", w:"wTurbo", price:950, name:E => E.id === "scv8" ? "Supercharger" : "Turbo", on:E => !!E.turbo && !E.electric, sign:"Whistle, weak boost", does:"It spins on engine oil. Run the oil low and its shaft starts to wobble." }
  ];
  const say2 = (v, E) => typeof v === "function" ? v(E) : v;
  const word = (b, broken) => broken ? "Broken" : b > .7 ? "Worn out" : b > .35 ? "Badly worn" : b > .12 ? "Worn" : "Slightly worn";
  function list(){
    const E = eng(), c = CARS.settleParts();
    return ALL.filter(p => p.on(E)).map(p => { const v = c[p.w] || 0, broken = p.id === "pistons" && c.pistonBroken || c.engBlown && v > 0 && (p.w === "wPiston" || p.w === "wBearing"), bad = broken ? 1 : Math.min(1, v / 60);
      return { id:p.id, name:say2(p.name, E), bad, broken:!!broken, say:bad > .02 ? word(bad, broken) : "Good", sign:p.sign, does:p.does, cost:Math.round(p.price * (.2 + .8 * bad) / 10) * 10, fix:() => CARS.fixInner(p.w) }; });
  }
  const get = id => list().find(p => p.id === id) || null;
  const due = () => list().filter(p => p.bad > .02).sort((a, b) => b.bad - a.bad);
  function state(){ const o = {}; list().forEach(p => { o[p.id] = p.bad; }); if (!eng().electric) Object.assign(o, { plugs:S.plugFoul, oil:clamp((.9 - S.oilLevel) / .8, 0, 1), cooling:S.coolantLow ? 1 : 0, belt:S.beltBroken ? 1 : 0 }); return o; }
  /* everything inside, at a better price than one by one */
  const rebuild = () => S.engBlown ? 2600 : Math.round(due().reduce((a, p) => a + p.cost, 0) * .85 / 10) * 10;
  const fix = id => { const p = get(id); if (p) p.fix(); };
  function fixAll(){ S.engBlown = S.pistonBroken = false; S.engDmg = 0; S.valveFloat = 0; CARS.now().ran = 0; }
  return { list, get, due, state, rebuild, fix, fixAll };
})();
