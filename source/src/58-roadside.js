
/* ================================================================
   GAS STATIONS AND ROADSIDE HELP: the rules.
   GAS       where the stations are, prices, pulling in and out.
             The station itself (pump, shop, wash) is 96j-gas-station.html
   ROADSIDE  what the player can do when the car won't go: use what is
             in the trunk, call a service van, or call a tow truck.
             Drawn on the road by 61l-px-roadside.js, buttons in 96j
   S.trunk   what rides in the trunk: gas cans, spare tires, coolant, oil
   New trouble from another file:
     ROADSIDE.add({ id, test, title, text, job })
     job is the workshop repair the tow truck takes you to (96i)
   ================================================================ */
/* where your car was hit, for every picture of it (61d2-px-damage.js; nothing without that file) */
function carHurt(){ try{ const h = P3D.car(CARS.now()); return h ? { hurt:h } : {}; }catch(e){ return {}; } }

S.trunk = { can:0, spare:1, coolant:0, oil:0 };          /* every car comes with one spare */
S.help = null; S.pull = null;
const TRUNK = {
  can:     { name:"Gas can",     price:18, max:2, gas:1, get does(){ return onBike() ? "One gallon in your bag, for when you run dry." : "Gets you 3 gallons down the road when you run dry."; } },
  spare:   { name:"Spare tire",  price:90, max:2,        does:"Change a flat yourself, anywhere." },
  coolant: { name:"Coolant",     price:16, max:2, gas:1, does:"Tops up a leaking radiator for a few miles." },
  oil:     { name:"Motor oil",   price:28, max:2, gas:1, does:"One jug brings low oil back up by half." }
};
const trunkN = k => { if (k === "spare" && onBike()) return 0;      /* a bike carries none */
  if (!S.trunk || typeof S.trunk !== "object") S.trunk = {}; const n = S.trunk[k]; return typeof n === "number" && isFinite(n) ? n : k === "spare" ? 1 : 0; };
const trunkAdd = (k, n) => { const v = clamp(trunkN(k) + n, 0, TRUNK[k].max); S.trunk[k] = v; if (window.__saveGame) __saveGame(); };
const carLen = () => (BODIES[S.bodyIdx] || {}).len || 4.6;
const farLane = () => Math.min(...lanesForMode()), nearLane = () => Math.max(...lanesForMode());

const GAS = {
  MODES:["drive","highway","city","coast","taxi","rushhour","weave","mountain","desert","delivery"],
  TANK:14, BIKE:4.5, KWH:70, CAN:21,                      /* gallons in a full tank, a bike's tank, battery size, percent in a can (one gallon on a bike) */
  on:() => GAS.MODES.includes(S.mode) && !S.chase && !S.career_run && S.fuelStationAt > 0,
  gap:() => S.fuelStationAt - 3 - S.distance,             /* metres to the pumps */
  /* dollars per gallon (or kWh). Each station has its own price */
  price(){ const r = pxHash(Math.round(S.fuelStationAt) * 0.37); return eng().electric ? Math.round(34 + r * 22) / 100 : (Math.round(339 + r * 110) + 0.9) / 100; },
  units:() => eng().electric ? GAS.KWH : onBike() ? GAS.BIKE : GAS.TANK,
  near:() => GAS.on() && !S.pull && !S.help && canPull(GAS.gap()),
  pullIn(){ if (!GAS.near()) return; const g = GAS.gap(); S.pull = { ph:"in", to:S.fuelStationAt - 3, from:S.fuelStationAt - 3 - (g > 5 && g < 9 && S.speed < 4.5 ? g : 9), lat:farLane() - 0.5 }; TAKE.letGo(); },
  /* back on the road: the car starts, slides over to the first lane and is yours again */
  leave(){
    S.traffic = (S.traffic || []).filter(t => { const r = t.dist - S.distance; return r > 45 || r < -120; }); S.signal = 1;
    S.pull = { ph:"out", l0:S.lat, lat:farLane(), t:0 }; if (!S.engineOn && !(S.cranking > 0)) toggleEngine();
  }
};
/* it just drove off under its own power, so a manual is in 1st with the clutch out, never rolling along in neutral */
function inFirst(){ S.gear = S.engineOn ? 1 : 0; S.pendingGear = null; S.shiftTimer = 0; refreshGearUI(); }
function neutral(){ if (S.auto) S.autoSel = 0; else { S.gear = 0; S.pendingGear = null; } S.throttle = 0; refreshGearUI(); }
/* pull in is offered from 52 m before a spot to 20 m past it. Past it only at a crawl, so it isn't offered to a car that just left */
const canPull = g => g > -20 && g < 52 && S.speed > -4 && S.speed < (g < 0 ? 4 : 17);
/* the car drives itself to a spot on the road. It brakes like a car; when it is past the spot it stops, shifts into
   reverse and backs up. True once it is there. p: S.pull, v: how fast it still rolls at the spot, lat: the lane it takes */
function rollTo(p, to, v, dt, lat){
  const R = p.roll || (p.roll = { s:S.speed, lat:S.lat, dir:0, wait:0 }), gap = to - S.distance, back = gap < (R.dir < 0 ? -0.05 : -0.2), dir = back ? -1 : 1, on = S.engineOn || eng().electric, stop = S.brakesOut ? 2.4 : /snow/.test(S.cond) ? 3 : /rain|storm/.test(S.cond) ? 5 : 6.5;
  const box = g => { if (S.auto) S.autoSel = g; else S.gear = g; S.pendingGear = null; refreshGearUI(); };
  S.latVel = 0; S.yaw = 0; S.startGrace = 0.5; S.signal = -1;
  /* cars behind it change lane; what is still out of sight there does not come */
  S.traffic = (S.traffic || []).filter(t => { const r = t.dist - S.distance; if (r < 2 && r > -16 && Math.abs(t.lat - farLane()) < 0.42) t.lat += dt * 0.7; return r > -16 || r < -110; });
  if (R.dir !== dir || S.cranking > 0){                    /* stop first, then the lever */
    if (R.dir || R.s * dir < 0){ R.s = Math.sign(R.s) * Math.max(0, Math.abs(R.s) - stop * dt); S.speed = R.s; S.brake = Math.max(S.brake, 0.5); if (R.s) return false; }
    if (!on && !R.key && S.fuel > 0 && !S.engBlown && Math.abs(R.s) < 1){ R.key = 1; toggleEngine(); }
    if (S.cranking > 0){ S.speed = 0; return false; }
    R.wait = R.dir || back ? 0.4 : 0; R.dir = dir; audioClunk(0.4); box(dir < 0 ? onBike() ? 0 : -1 : S.auto ? 1 : 0);      /* a bike has no reverse: its rider walks it back in neutral */
  }
  if ((R.wait -= dt) > 0){ S.speed = 0; S.brake = Math.max(S.brake, 0.4); return false; }
  if (!back && gap < 0.05 && R.s < v + 1) return true;
  const top = Math.max(on ? 0.5 : 1.3, Math.min(back ? 3.6 : on ? 17 : Math.max(1.3, R.s), Math.sqrt((back ? 0 : v * v) + 5.2 * Math.abs(gap)))), a = Math.abs(R.s);      /* without an engine it is pushed */
  R.s = dir * (top < a ? Math.max(top, a - stop * dt) : Math.min(top, a + 2.4 * dt)); S.speed = R.s; if (top < a || back) S.brake = Math.max(S.brake, top < a - 0.5 ? 0.45 : 0.15);
  if (lat !== undefined){ const d = clamp(lat - R.lat, -Math.abs(R.s) * dt * 0.11, Math.abs(R.s) * dt * 0.11); R.lat += d; S.yaw = clamp(d / dt / Math.max(1, Math.abs(R.s)) * 1.2, -0.13, 0.13) * dir; } S.lat = R.lat;
  return false;
}
function hold(){ S.speed = 0; S.latVel = 0; S.yaw = 0; S.slip = 0; S.startGrace = 0.5; }

const ROADSIDE = window.ROADSIDE = (() => {
  const short = c => S.money < c ? 0 : c;                 /* never leaves you stranded */
  const gas = () => !eng().electric;
  /* what a mechanic, or you, can do to the engine right here: the belt and the worst parts inside, one at a time */
  let paidTow = null;
  const CALLOUT = 80, hurtParts = () => gas() && !S.engBlown ? (S.beltBroken ? [{ id:"belt", name:"Drive belt", bad:1, cost:120, sign:"Snapped", fix(){ S.beltBroken = false; if (S.engDmg <= 4) S.engDmg = 0; } }] : []).concat(ENGINE_PARTS.due().filter(p => p.bad > .2)) : [];
  const LIST = [
    { id:"train", dead:1, test(){ if (S.trainAt === S.bodyIdx + 1 && S.damage < 60) S.trainAt = 0; return S.trainAt === S.bodyIdx + 1; }, title:"Hit by a train", text:"The frame is bent and the engine is off its mounts. Only a tow truck moves it now.", job:"front" },
    { id:"fuel", dead:1, test:() => S.fuel <= 0, title:() => gas() ? "Out of gas" : "Battery empty", text:() => gas() ? "The tank is dry." : rideWord("The car has no charge left."),
      own:{ item:"can", name:"Pour in your gas can", does:"3 gallons from the trunk", on:gas }, call:{ name:() => gas() ? "Call the gas truck" : "Call the charging van", does:() => gas() ? "Brings you 4 gallons" : "Gives you a 30% charge", cost:45 },
      fix:how => { S.fuel = Math.min(100, S.fuel + (how === "own" ? GAS.CAN : 30)); S.stalled = false; }, done:() => gas() ? "That gets you going. Find a gas station soon." : "That gets you going. Find a charger soon.", at:-0.40, prop:"can" },
    { id:"battery", dead:1, test:() => batteryFlat() && !S.engineOn && !(S.cranking > 0), title:"Battery is flat", text:"It only clicks when you turn the key.",
      own:{ has:() => S.jumpPack, name:"Use your jump pack", does:"Free, every time" }, call:{ name:"Call for a jump start", does:"A van comes to you", cost:80 },
      fix:() => { S.battery = 12.2; }, done:"It has power again. Start it up.", at:0.40, prop:"box", job:"battery" },
    { id:"engine", dead:1, test:() => S.engDmg >= 100, title:"Engine is finished", text:"Nothing here can fix that. It needs the workshop.", job:"engine" },
    { id:"parts", test:() => hurtParts().length > 0, title:() => { const p = hurtParts()[0]; return p.id === "belt" ? "Belt snapped" : p.broken ? "Broken: " + p.name.toLowerCase() : p.name + " worn"; }, text:() => { const l = hurtParts(); return l[0].id === "belt" ? "No charging and no cooling. It will overheat if you drive on." : l[0].sign + "." + (l.length > 1 ? " " + (l.length - 1) + " more to fix." : ""); },
      many:hurtParts, own:{ name:"" }, call:{ name:"" }, done:() => { const l = hurtParts(); return l.length ? "Fixed. Still wrong: " + l.map(p => p.name.toLowerCase()).join(", ") + "." : "Fixed. The engine is healthy again."; }, at:0.40, prop:"box", tool:"ratchet", job:"engine" },
    { id:"flat", test:() => S.flatTire || S.spikeDamage > 0, title:() => { const t = SMASH.tire(); return t && !t.soft ? SMASH.needRim() ? "Tire gone, rim bent" : "Blown tire" : "Flat tire"; }, text:() => SMASH.needRim() ? "The bare rim is beaten out of shape. It needs a rim and a tire." : SMASH.bare() ? "It runs on the bare rim. Every mile bends it more." : "The car pulls and slides until it's changed.",
      own:{ item:"spare", name:"Fit your spare", does:"From the trunk" }, call:{ name:"Call the tire van", does:() => SMASH.needRim() ? "Brings a new rim with a new tire" : "Brings a tire and fits it", get cost(){ return 140 + SMASH.rimCost(); } },
      fix:() => { S.flatTire = false; S.softFlat = S.rimWear = 0; S.spikeDamage = 0; S.flatFix = 0; }, done:"The new wheel is on.", at:-0.28, prop:"tire", job:"tires", tool:"impact_gun" },
    { id:"brakes", test:() => S.brakesOut, title:"The brakes failed", text:"The pedal does nothing. Only the handbrake still works.",
      call:{ name:"Call a mechanic", does:"Fits new pads and fluid here", cost:380 },
      fix:() => { S.pads = 0; S.brakesOut = false; }, done:"You have brakes again. Have the discs looked at in the workshop.", at:0.30, prop:"box", job:"pads", tool:"ratchet" },
    { id:"body", test:() => S.damage >= 99.5, get title(){ return rideWord("The car is wrecked"); }, text:"Bent metal rubs on the wheels. It can only crawl.",
      call:{ name:"Call a mechanic", does:"Pulls the metal off the wheels", cost:220 },
      fix:() => { S.damage = 72; }, done:"The wheels turn freely again. The rest is for the workshop.", at:0.40, prop:"box", job:"front", tool:"ratchet" },
    { id:"leak", test:() => S.coolantLow, title:"Radiator is leaking", text:"The engine gets hotter the longer you drive.",
      own:{ item:"coolant", name:"Pour in coolant", does:"Holds for about 4 miles" }, call:{ name:"Call a mechanic", does:"Tops it up, holds 4 miles", cost:60 },
      fix:() => { S.coolantLow = false; S.temp = Math.min(S.temp, 88); CARS.now().leakAt = S.carKm + 6.4; }, done:"Topped up. The leak still needs the workshop.", at:0.40, prop:"jug", job:"cooling" },
    { id:"oil", on:gas, test:() => gas() && S.oilLevel < 0.3, title:"Oil is very low", text:"High revs will wreck the engine now.",
      own:{ item:"oil", name:"Pour in motor oil", does:"One jug from the trunk" }, call:{ name:"Call a mechanic", does:"Fills the oil back up", cost:70 },
      fix:how => { S.oilLevel = how === "own" ? Math.min(1, S.oilLevel + 0.5) : 1; }, done:"The oil is back up.", at:0.40, prop:"jug", job:"oil" }
  ];
  const TOW = 150, say2 = v => typeof v === "function" ? v() : v || "";
  const list = () => onBike() && window.BIKE_TROUBLE ? BIKE_TROUBLE.LIST : LIST, active = () => list().filter(c => c.test());      /* a bike breaks in its own ways: 58a */
  const cause = () => { const l = active(); return l.find(c => c.dead) || l[0] || null; };
  let still = 0, shut = "", told = 0;
  const free = () => !S.chase && !S.wreck && !S.pull && !S.replayActive && !["dyno","mechanic","meet","drag","pinkslip"].includes(S.mode);

  /* what the player can pick right now */
  function options(){
    const c = cause(), o = []; if (!c) return o;
    if (c.many){ c.many().slice(0, 2).forEach((p, i) => { const low = p.name.toLowerCase();
        o.push({ id:"call:" + p.id, name:"Mechanic: " + low, does:"Comes to you and fixes it", cost:p.cost + CALLOUT, was:p.cost + CALLOUT, part:p });
        if (!i) o.push({ id:"own:" + p.id, name:"Fix it yourself: " + low, does:"Parts only", cost:Math.round(p.cost * .6), was:Math.round(p.cost * .6), part:p }); }); }
    else {
    if (c.own && (!c.own.on || c.own.on())){ const n = c.own.item ? trunkN(c.own.item) : c.own.has() ? 1 : 0;
      if (n) o.push({ id:"own", name:say2(c.own.name), does:say2(c.own.does), cost:0 }); }
    if (c.call && (!c.call.on || c.call.on())) o.push({ id:"call", name:say2(c.call.name), does:say2(c.call.does), cost:short(c.call.cost), was:c.call.cost }); }
    if (!S.career_run && !c.notow) { const again = paidTow && paidTow.b === S.bodyIdx && S.odometer - paidTow.d < .04; o.push({ id:"tow", name:onBike() ? "Call the bike trailer" : "Call a tow truck", does:again ? "Already paid, on to the workshop" : "Takes you to the workshop", cost:again || S.insurance ? 0 : short(TOW), was:again ? 0 : TOW }); }
    return o;
  }
  function start(id){
    const c = cause(), o = options().find(q => q.id === id), how = id.split(":")[0]; if (!c || !o || S.help || Math.abs(S.speed) > 1.2) return false;
    if (o.cost && S.money < o.cost){ say("You need " + fmtMoney(o.cost - S.money) + " more for that."); return false; }
    if (o.cost && !spendMoney(o.cost, o.name)) return false;
    neutral(); TAKE.letGo(); if (id === "tow" || c.dead) { S.engineOn = false; refreshStartUI(); }
    if (window.ROADCALL && ROADCALL.isOpen()){ if (how === "own" && c.own && c.own.item) trunkAdd(c.own.item, -1); ROADCALL.begin({ c, how, name:o.name, part:o.part, paid:o.cost }); return true; }      /* seen close up in 97t1; what follows is the plain version on the road */
    S.hazard = true; S.help = { c, how, name:o.name, part:o.part, ph:how === "own" ? "out" : "wait", t:0, paid:o.cost, man:null, veh:null, q:0, lift:0 };
    if (how === "own" && c.own.item) trunkAdd(c.own.item, -1);
    return true;
  }
  /* only while nobody has arrived yet: you get your money back */
  function cancel(){ const h = S.help; if (!h || h.ph !== "wait") return; if (h.paid){ S.money += h.paid; refreshMoneyUI(); } S.help = null; S.hazard = false; shut = ""; }
  const spot = c => S.distance + (c.at || 0) * carLen();
  const walk = (m, to, dt) => { const d = to - m.dist; m.dir = Math.sign(d) || m.dir; m.walk = Math.abs(d) > 0.05; m.dist += clamp(d, -dt * 2.0, dt * 2.0); return !m.walk; };
  const next = (h, ph) => { h.ph = ph; h.t = 0; };
  function fixed(h){ if (h.part) h.part.fix(); else h.c.fix(h.how); say(typeof h.c.done === "function" ? h.c.done(h.how) : h.c.done, true); if (window.sfx) sfx("ok"); if (window.__saveGame) __saveGame(); }

  /* traffic coming up behind changes lane in time; what is still out of sight in this lane does not come at all */
  function around(h, dt){
    const lane = S.lat, gone = []; for (const t of S.traffic || []){ const d = S.distance - t.dist; if (d < -carLen() || d > 75 || Math.abs(t.lat - lane) > 0.42) continue; if (d > 34){ gone.push(t); continue; } if (d < 4) continue; const to = lane - 0.62 > farLane() - 0.25 ? lane - 0.62 : lane + 0.62; t.lat += clamp(to - t.lat, -dt * 0.7, dt * 0.7); if (d < 12 && Math.abs(t.lat - lane) < 0.3) t.speed = Math.max(0, t.speed - dt * 14); }
    if (gone.length) S.traffic = S.traffic.filter(t => !gone.includes(t));
  }
  function run(dt){
    const h = S.help, half = carLen() / 2; h.t += dt;
    if (h.ph !== "haul"){ hold(); around(h, dt); }        /* a dead car stays where it stopped; the others go around it */
    const m = h.man, v = h.veh;
    if (h.ph === "wait"){
      if (h.t > 4.5){ const tow = h.how === "tow"; h.side = S.lat - 0.62 > farLane() - 0.25 ? -0.62 : 0.62; h.veh = { dist:S.distance - 62, lat:tow ? S.lat + h.side : S.lat, speed:17, len:tow ? 6.0 : 5.5, kind:tow ? "tow" : "van", brake:false };
        S.traffic = (S.traffic || []).filter(t => Math.abs(t.dist - S.distance) < 26 || Math.abs(t.dist - S.distance) > 75 || Math.abs(t.lat - h.veh.lat) > 0.3); next(h, "arrive"); } }
    else if (h.ph === "arrive"){
      const tow = h.how === "tow", stop = tow ? S.distance + half + v.len / 2 + 6.5 : S.distance - half - v.len / 2 - 1.5, gap = stop - v.dist;
      const want = Math.min(17, Math.sqrt(Math.max(0, 9 * gap))); v.brake = want < v.speed - 0.05; v.speed = Math.max(gap > 0.05 ? 0.5 : 0, want); v.dist += Math.min(gap, v.speed * dt);
      const near = tow ? v.dist > S.distance + half + v.len / 2 + 1.7 : gap < 26; if (near) v.lat += clamp(S.lat - v.lat, -dt * 0.55, dt * 0.55) * Math.min(1, 0.25 + v.speed / 4);
      if (gap < 0.06 && Math.abs(S.lat - v.lat) < 0.02){ v.speed = 0; v.lat = S.lat; if (tow) next(h, "reverse"); else { h.man = { dist:v.dist + v.len * 0.1, lat:S.lat + 0.12, dir:1, crew:1 }; next(h, "walk"); } } }
    else if (h.ph === "out"){ if (h.t > 0.5){ h.man = { dist:S.distance + 0.1, lat:S.lat + 0.12, dir:-1 }; next(h, h.c.own.item ? "trunk" : "walk"); } }
    else if (h.ph === "trunk"){ if (walk(m, S.distance - half - 0.1, dt) && h.t > 1.4){ if (window.sfx) sfx("metal_drop", { gain:.5 }); m.has = 1; next(h, "walk"); } }
    else if (h.ph === "walk"){ m.has = 1; if (walk(m, spot(h.c), dt)) next(h, "work"); }
    else if (h.ph === "work"){ m.busy = 1; const all = h.part ? 6 : 3.4; h.q = h.t / all; const n = Math.floor(h.t / 0.8); if (n !== h.beat){ h.beat = n; if (window.sfx) sfx(h.c.tool || "fluid", { gain:.7 }); }
      if (h.t > all){ h.q = 1; m.busy = 0; m.has = 0; fixed(h); next(h, "back"); } }
    else if (h.ph === "back"){ if (walk(m, v ? v.dist + v.len * 0.1 : S.distance + 0.1, dt)){ h.man = null; if (v){ S.leaver = v; v.go = 1; } S.help = null; S.hazard = false; still = 0; } }
    else if (h.ph === "reverse"){ const to = S.distance + half + v.len / 2 + 0.55; v.rev = true; if (window.sfx && Math.floor(h.t / 1.3) !== h.beep){ h.beep = Math.floor(h.t / 1.3); sfx("beeper"); } v.dist += Math.max(to - v.dist, -dt * 1.5); if (v.dist - to < 0.02){ v.rev = false; if (window.sfx) sfx("winch"); next(h, "lift"); } }
    else if (h.ph === "lift"){ h.lift = Math.min(1, h.t / 1.8); if (h.t > 2.3) next(h, "haul"); }
    else if (h.ph === "haul"){ S.speed = Math.min(15, h.t * 4.2); S.latVel = 0; S.yaw = 0; S.startGrace = 0.5; v.speed = S.speed; const lane = nearLane(); S.lat += clamp(lane - S.lat, -dt * 0.3, dt * 0.3); v.lat = S.lat; v.dist = S.distance + half + v.len / 2 + 0.55;
      if (h.t > 3.1) document.body.classList.add("rs-dark");
      if (h.t > 4.0){ const job = h.c.job; S.help = null; S.hazard = false; S.speed = 0; S.lat = lane; still = -3; shut = h.c.id; say("Towed to the workshop."); if (window.__saveGame) __saveGame(); HELPUI.close(); window.LEAVE ? LEAVE.free(() => WORKSHOP.open(job)) : WORKSHOP.open(job); setTimeout(() => document.body.classList.remove("rs-dark"), 120); } }
  }
  /* you tapped the sign while rolling: the car slows down, moves over and stops. The gas pedal calls it off */
  let halt = 0;
  function slow(dt){
    halt += dt; if (halt > .6 && S.throttle > .25 || S.chase || !cause()){ halt = 0; S.hazard = false; return; }
    const v = S.speed, k = S.brakesOut ? 2.4 : 4.6; S.hazard = true; S.throttle = 0; S.speed = Math.sign(v) * Math.max(0, Math.abs(v) - k * dt); S.brake = Math.max(S.brake, S.brakesOut ? 0 : .35); S.lat += clamp(nearLane() - S.lat, -dt * .34, dt * .34) * Math.min(1, Math.abs(v) / 4); S.latVel = 0; S.yaw = 0;
    if (Math.abs(S.speed) < .6){ S.speed = 0; S.brake = 0; halt = 0; api.open(); }
  }
  function towed(job){ paidTow = { d:S.odometer, b:S.bodyIdx }; S.help = null; S.hazard = false; S.speed = 0; S.lat = nearLane(); still = -3; if (onBike()) BIKE_TROUBLE.hauled(); shut = (cause() || {}).id || ""; say(onBike() ? "Brought to the workshop." : "Towed to the workshop."); if (window.__saveGame) __saveGame(); if (window.AWAY) AWAY.leave("shop"); window.LEAVE ? LEAVE.free(() => WORKSHOP.open(job)) : WORKSHOP.open(job); }
  function step(dt){
    if (halt) slow(dt);
    const l = S.leaver; if (l){ l.brake = false; l.speed = Math.min(20, l.speed + dt * 5); l.dist += l.speed * dt; l.lat += clamp(S.lat - 0.62 - l.lat, -dt * 0.6, dt * 0.6); if (Math.abs(l.dist - S.distance) > 90) S.leaver = null; }
    if (CARS.now().leakAt && !S.coolantLow && S.carKm > CARS.now().leakAt){ CARS.now().leakAt = 0; S.coolantLow = true; say("The radiator is leaking again. Take it to the workshop."); }
    if (S.pull) return pull(dt);
    if (S.help){ if (S.chase){ S.help = null; S.hazard = false; return; } return run(dt); }
    /* dead and rolled to a stop: the choices come up by themselves, once */
    const c = free() ? cause() : null; if (!c){ still = 0; if (!free()) return; shut = ""; }
    if (Math.abs(S.speed) > 2) shut = shut && c && c.id === shut && c.dead ? shut : "";
    still = c && Math.abs(S.speed) < 0.7 ? still + dt : Math.min(still, 0);
    if (c && c.dead && still > 1 && shut !== c.id && !S.uiPaused && !(window.BURN && BURN.fresh())){ shut = c.id; api.open(); }
    /* a word about the next station when it matters */
    if (GAS.on() && S.fuel < 22 && told !== S.fuelStationAt && GAS.gap() > 60 && GAS.gap() < 900){ told = S.fuelStationAt; say((gas() ? "Low on gas. Station in " : "Low charge. Charger in ") + roadFar(GAS.gap()) + "."); }
  }
  /* a car that moves over points that way, and its front wheels lead it there and back. Backwards the nose goes the other way */
  function nose(p, l0, dt){
    if (!(dt > 0)) return; const v = Math.max(1.2, Math.abs(S.speed)), to = clamp(Math.atan2((S.lat - l0) / dt * 3.4, v), -.30, .30) * (S.speed < 0 ? -1 : 1), was = p.yaw || 0; p.yaw = was + (to - was) * (1 - Math.exp(-dt * 9)); S.yaw = Math.abs(p.yaw) < .004 ? 0 : p.yaw;
    const turn = clamp((p.yaw - was) / dt * 2.6 / v * (S.speed < 0 ? -1 : 1), -.6, .6) / .6; p.steer = (p.steer || 0) + (turn - (p.steer || 0)) * (1 - Math.exp(-dt * 12)); S.steer = p.steer;
  }
  function pull(dt){
    const p = S.pull; if (p.step) return p.step(dt);       /* out of, or into, a place: 99v1 */
    S.latVel = 0; S.yaw = 0; S.startGrace = 0.5; const l0 = S.lat;
    if (p.ph === "in"){
      /* along the road to where the way in begins, then over to the pump */
      if (!p.over){ if (rollTo(p, p.from, 4, dt, farLane())){ p.over = 1; p.d0 = S.distance; p.l0 = S.lat; } nose(p, l0, dt); return; }
      const there = rollTo(p, p.to, 0, dt), k = clamp((S.distance - p.d0) / (p.to - p.d0), 0, 1); S.lat = p.roll.lat = p.l0 + (p.lat - p.l0) * k * k * (3 - 2 * k); nose(p, l0, dt);
      if (there){ S.yaw = 0; S.steer = 0; S.lat = p.lat; S.speed = 0; S.brake = 0; S.signal = 0; S.pull = null; neutral(); S.engineOn = false; S.stalled = false; refreshStartUI(); hold(); if (window.GASUI) GASUI.open(); }
      return; }
    /* it pulls out once the engine runs, not before */
    if (!S.engineOn && !eng().electric && S.fuel > 0 && !S.engBlown && (p.w = (p.w || 0) + dt) < 20){ S.speed = 0; return; }
    p.t += dt; const k = clamp((p.t - 0.3) / 1.6, 0, 1), e = k * k * (3 - 2 * k); S.lat = p.l0 + (p.lat - p.l0) * e; if (p.t < 1.9) S.speed = Math.min(S.speed + dt * 4, 4.5 * e + 0.2); nose(p, l0, dt);
    if (p.t > 1.9){ S.yaw = 0; S.steer = 0; S.pull = null; S.signal = 0; if (S.auto && S.engineOn) requestGear(1); if (!S.auto && S.fuel > 0) inFirst(); }
  }
  const api = { nose, LIST, list, fixed, towed, stopping:() => halt > 0, left(){ still = -2; S.hazard = false; }, add(c){ if (c.id === "piston" || c.id === "belt" && c.job === "belt") return; LIST.unshift(Object.assign({ dead:1 }, c)); }, cause, needed:() => free() && !S.help && !!cause(), options, start, cancel, step, say2,
    open(){ if (!api.needed()) return; if (Math.abs(S.speed) > 1.2){ if (!halt){ halt = .001; TAKE.letGo(); if (!S.auto) neutral(); } return; } halt = 0; if (window.ROADCALL && ROADCALL.open()) return; if (window.HELPUI) HELPUI.open(); },
    label(){ const c = cause(); return c ? say2(c.title) + " · Get help" : ""; } };
  return api;
})();

/* runs with every physics step */
const _rsPhysics = megaPhysics;
megaPhysics = function(dt){ _rsPhysics(dt); ROADSIDE.step(dt); };
const _rsReset = resetRoadLife;
resetRoadLife = function(){ _rsReset(); S.help = null; S.pull = null; S.leaver = null; if (document.body) document.body.classList.remove("rs-dark"); if (window.HELPUI) HELPUI.close(); };
/* an empty tank cranks but never fires */
const _rsToggle = toggleEngine;
toggleEngine = function(){
  if (S.trainAt === S.bodyIdx + 1 && S.damage >= 60){ say("Nothing left to start. Call a tow truck.", true); if (ROADSIDE.needed()) ROADSIDE.open(); return; }
  if (!S.engineOn && !(S.cranking > 0) && S.fuel <= 0){ initAudio(); audioClunk(0.4); say(eng().electric ? "Nothing. The battery is empty." : "It cranks but won't fire. The tank is empty.", true); if (Math.abs(S.speed) < 1 && ROADSIDE.needed()) ROADSIDE.open(); return; }
  _rsToggle();
};
