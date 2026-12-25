/* ================================================================
   ROAD LIFE: wanted stars that react to what you do, and more events
   S.heat     0 to 1, how close you are to the first star
   crime()    anything illegal; adds heat, or stars during a chase
   S.movers   cars with a story: ambulance, getaway car
   S.sky      things in the air: supply plane, fireworks, wind
   S.dare     a short challenge with a goal and a clock
   36 runs the chase and the event list; this adds to both.
   ================================================================ */
Object.assign(S, { heat:0, heatHold:0, starsOn:true, crimeWhy:"", crimeAt:-99, movers:[], sky:[], dare:null, badgeT:30, seenCrash:0, starTold:0, lawEye:0 });
/* sounds by name; silent until the sound set with them is in the game */
const roadSfx = (n, o) => { if (window.sfx && !S.uiPaused) sfx(n, o); };
const lawModes = () => S.starsOn && !S.career_run && STREET_MODES.includes(S.mode);
/* one speed limit for everything that checks it: patrol cars, speed traps and cameras. In m/s */
const SPEED_LIMIT = { city:40, rushhour:40, taxi:40, delivery:40, highway:75, weave:75 };
const speedLimit = () => (SPEED_LIMIT[S.mode] || 65) / 2.23694, limitText = () => S.units === "kmh" ? Math.round(speedLimit() * 3.6 / 5) * 5 + " km/h" : Math.round(speedLimit() * 2.23694) + " mph";
const mphOf = v => Math.round(v * (S.units === "mph" ? 2.237 : 3.6)), unitOf = () => S.units === "mph" ? "mph" : "km/h";
function crime(n, why){
  if (S.time - S.crimeAt < 0.8 && S.crimeWhy === why) return;
  if (S.chase){ if (S.career_run) return; S.wanted = Math.min(S.wantedCap || 5, S.wanted + n * 0.8); S.crimeWhy = why; S.crimeAt = S.time; return; }
  if (!lawModes() || S.copRestart > 0) return;
  S.heat = Math.min(1, S.heat + n); S.heatHold = 6; S.crimeWhy = why; S.crimeAt = S.time;
  if (S.heat >= 1) goWanted(why);
}
function goWanted(why){
  S.heat = 0; S.heatHold = 0;
  /* a patrol car that is already in traffic joins in from where it is */
  const i = S.traffic.findIndex(c => c.style === "police" && Math.abs(c.dist - S.distance) < 60), near = i >= 0 ? S.traffic[i] : null;
  chaseStart(1, "You're wanted! " + why + ".");
  if (near){ S.traffic.splice(i, 1); const c = S.cops[0]; if (c){ c.dist = near.dist; c.lat = near.lat; c.speed = near.speed; } }
}
/* bigger stars bring bigger cars */
const COP_UNITS = {
  patrol:{ style:"police", color:"#20242c", hp:100, skill:1 },
  suv:{ style:"suv", color:"#f0f2f4", hp:170, skill:1, len:4.85 },
  fast:{ style:"muscle", color:"#14161b", hp:110, skill:1.18, len:4.95 },
  heavy:{ style:"armored", color:"#1d2430", hp:280, skill:0.95, len:5.05 }
};
const chaseCore = chaseStart;
chaseStart = function(stars, why){ chaseCore(stars, why); if (S.mode !== "police" && !S.career_run) S.wanted = stars - 0.45; };   /* on the street a star lasts a while before the next one */
const spawnPatrol = spawnCop;
spawnCop = function(rel, role){
  spawnPatrol(rel, role); const c = S.cops[S.cops.length - 1], s = Math.ceil(S.wanted - 0.001), r = Math.random();
  const u = S.mode === "police" && S.career_run ? "patrol" : s >= 5 ? (r < 0.45 ? "heavy" : r < 0.8 ? "fast" : "suv") : s >= 4 ? (r < 0.4 ? "fast" : r < 0.7 ? "suv" : "patrol") : s >= 3 ? (r < 0.45 ? "suv" : "patrol") : "patrol";
  c.unit = u; c.hp = c.hpMax = COP_UNITS[u].hp; c.skill *= COP_UNITS[u].skill;
};
const STAR_CALL = { 2:"Suspect is not stopping. Send backup.", 3:"Set up roadblocks. Spikes are ready.", 4:"Air unit is overhead. Sending fast cars.", 5:"All units! Heavy trucks rolling." };
function lawStep(dt){
  const spd = Math.abs(S.speed);
  if (S.crashes > S.seenCrash && S.crashes - S.seenCrash < 3) crime(0.34, "Hit a car");
  S.seenCrash = S.crashes || 0; S.lawEye = 0;
  if (S.chase){
    S.heat = 0; const n = Math.max(1, Math.ceil(S.wanted - 0.001));
    if (n > S.starTold){ if (S.starTold && STAR_CALL[n]) say("Dispatch: " + STAR_CALL[n], true); S.starTold = n; }
    /* a badge on the road takes a star away, if you can reach it */
    if (!S.career_run && S.wanted > 1.4){ S.badgeT -= dt; if (S.badgeT <= 0){ S.badgeT = rnd(34, 50); addThing({ kind:"badge", dist:S.distance + Math.max(190, S.speed * 6), lat:pickOf(lanesForMode()), len:1.4, w:0.34, solid:false, onHit(t){ t.gone = true; if (!S.chase) return; S.wanted = Math.max(0.55, S.wanted - 1); S.starTold = Math.ceil(S.wanted - 0.001); if (typeof chirp === "function") chirp(2); say("One star gone! They lost your plate."); } }); } }
    return;
  }
  S.starTold = 0; S.badgeT = Math.min(S.badgeT, 26);
  if (!lawModes()){ S.heat = 0; return; }
  /* speeding only matters when a patrol car can see it */
  const limit = speedLimit();      /* they let a little go by */
  for (const c of S.traffic) if (c.style === "police"){ const d = Math.abs(c.dist - S.distance); if (d < 46){ S.lawEye = 1; if (spd > limit * 1.22){ S.heat = Math.min(1, S.heat + dt * 0.42 * clamp(spd / limit - 0.7, 0.4, 1.6)); S.heatHold = 4; S.crimeWhy = "Speeding"; if (S.heat >= 1) return goWanted("Speeding past a patrol car"); } } }
  if (window.EXHAUST && EXHAUST.law) EXHAUST.law(dt);
  if (S.heatHold > 0) S.heatHold -= dt; else S.heat = Math.max(0, S.heat - dt * 0.05);
}

/* ---------------- cars with a story ---------------- */
function moverStep(m, dt){
  const rel = m.dist - S.distance; m.t = (m.t || 0) + dt; m.cd = Math.max(0, (m.cd || 0) - dt);
  const free = l => laneFree(l, m.dist - 6, m.dist + 12 + m.speed * 0.8);
  const go = l => { if (l !== undefined) m.to = l; };
  if (m.to !== undefined){ const d = clamp((m.to - m.lat) * 4, -1.2, 1.2); m.lat += d * dt; m.yaw += (d * 0.24 - m.yaw) * (1 - Math.exp(-dt / 0.1)); if (Math.abs(m.to - m.lat) < 0.02) m.to = undefined; } else m.yaw = (m.yaw || 0) * Math.exp(-dt * 8);
  const lanes = lanesForMode(), side = () => lanes.filter(free).sort((a, b) => Math.abs(a - m.lat) - Math.abs(b - m.lat))[0];
  let v = m.speed;
  if (m.kind === "ambulance"){
    v = Math.max(S.speed + (rel < -14 ? 9 : 5), 21); const mine = Math.abs(S.lat - m.lat) < 0.42;
    if (rel < 0 && rel > -30 && mine && !m.done){ v = Math.min(v, S.speed + (rel > -12 ? -0.5 : 3)); m.wait = (m.wait || 0) + dt; if (m.wait > 5){ m.done = 1; say("The ambulance had to go around you.", true); crime(0.4, "Blocked an ambulance"); go(lanes.filter(l => Math.abs(l - S.lat) > 0.5)[0]); } }
    if (rel > 7 && !m.done){ m.done = 1; payEvent(250, "Thanks for making room!"); }
    if (!free(m.lat) && m.to === undefined && rel > -6) go(side());
    if (rel > 260 || m.t > 40) m.out = true;
  } else if (m.kind === "getaway"){
    if (m.wreck){ v = 0; m.yaw += (m.speed > 1 ? 2.2 : 0) * dt * m.spin; m.speed = Math.max(0, m.speed - 10 * dt); }
    else {
      v = rel < 26 ? S.speed + 3 : rel > 90 ? S.speed * 0.8 : S.speed * 0.94 + 1; v = clamp(v, 14, m.top);
      m.cash = (m.cash || 0) - dt; if (m.cash <= 0 && rel > 8 && rel < 200){ m.cash = 1.1; addThing({ kind:"cash", dist:m.dist - 3, lat:m.lat, len:0.8, w:0.34, solid:false }); }
      if (m.to === undefined && (!free(m.lat) || rel < 14 && rel > 0 && Math.abs(S.lat - m.lat) < 0.4 && Math.random() < dt * 0.9)) go(lanes.filter(l => free(l) && Math.abs(l - m.lat) > 0.3)[Math.random() * 2 | 0] ?? side());
      if (m.cd <= 0 && Math.abs(rel) < (heroLenNow() + 4.6) / 2 + (window.SOLID ? 0.12 : 0) && Math.abs(S.lat - m.lat) < (window.SOLID ? 0.46 : 0.42) && !S.airborne){
        m.cd = 0.9; m.hits--; m.speed += 4; S.speed *= 0.93; S.shake = Math.max(S.shake, 0.5); S.damage = Math.min(100, S.damage + 2); audioClunk(1.3);
        if (m.hits <= 0){ m.wreck = true; m.spin = Math.random() < 0.5 ? -1 : 1; m.won = 1; S.heat = 0; payEvent(1500, "Robbers stopped!"); } else say("Good hit! " + m.hits + " more to stop them.");
      }
      if (m.t > 55 || rel > 300 || rel < -70){ m.out = true; say("The robbers got away."); }
    }
    if (m.wreck && rel < -40) m.out = true;
  }
  if (!m.wreck) m.speed = Math.max(0, m.speed + clamp((v - m.speed) * 1.8, -9, 7) * dt);
  m.dist += m.speed * dt;
}
/* ---------------- dares: a goal and a clock ---------------- */
function startDare(d){ S.dare = Object.assign({ t:0, n:0 }, d); S.evt.dare = true; say(d.say, true); }
function dareStep(dt){
  const d = S.dare; if (!d) return; d.t += dt; d.n = d.now(d, dt);
  if (d.n >= 1){ S.dare = null; roadSfx("win"); payEvent(d.pay, "Dare done!"); endEvent(); }
  else if (d.fail && d.fail(d) || d.t > d.time){ S.dare = null; roadSfx("no"); say("Dare lost. Next time."); endEvent(); }
}
/* ---------------- the new events ---------------- */
const isNight = () => typeof PXL !== "undefined" && PXL.n > 0.45;
const country = () => ["drive","freeroam","mountain","coast"].includes(S.mode);
const sideRand = () => Math.random() < 0.5 ? -1 : 1;
ROAD_EVENTS.push(
  { kind:"deer", w:3, need:country, start(at){ const s = -1, n = 2 + (Math.random() * 2 | 0); for (let i = 0; i < n; i++) addThing({ kind:"deer", dist:at + i * rnd(4, 7), lat:s * (1.7 + i * 0.7), len:1.6, w:0.22, solid:false, warn:"Deer on road", go:0.62 + Math.random() * 0.1, phase:Math.random(),
      onHit(t){ if (t.told) return; t.told = true; t.lat += 0.6; t.go = 1.6; S.speed *= 0.72; S.shake = 0.6; S.damage = Math.min(100, S.damage + 5); audioClunk(0.9); say("The deer leapt clear. Your bumper didn't."); } }); say("Deer crossing! Ease off."); } },
  { kind:"ducks", w:2, need:() => ["drive","city","coast","freeroam"].includes(S.mode), start(at){ for (let i = 0; i < 6; i++) addThing({ kind:"duck", baby:i > 0, dist:at - i * 0.95, lat:-1.35 - i * 0.05, len:0.7, w:0.14, solid:false, warn:"Ducks on road", go:0.17, phase:i * 0.7,
      onHit(t){ t.fly = 1; t.go = 0.9; for (const q of S.things) if (q.kind === "duck"){ q.fly = 1; q.go = 0.9; } if (S.evt) S.evt.bad = 1; roadSfx("quack"); say("Quack! They all flew off."); } }); roadSfx("quack", { gain:0.5 }); say("Ducks crossing. Slow down for the family."); },
    step(at){ if (S.distance > at + 12){ if (!S.evt.bad) payEvent(200, "Ducks are safe!"); endEvent(); } } },
  { kind:"oil", w:2, start(at){ for (let i = 0; i < 4; i++) addThing({ kind:"oil", dist:at + i * 26, lat:pickOf(lanesForMode()), len:4.4, w:0.42, solid:false, warn:"Oil on road", seed:Math.random() * 99,
      onHit(t){ t.hit = true; const s = sideRand(); S.yaw = clamp(S.yaw + s * 0.34, -1.1, 1.1); S.yawVel = s * 1.5; S.latVel += s * 0.9; S.slip = Math.max(S.slip, 0.9); say("Oil! Steer into the slide."); } }); say("Oil on the road ahead!"); } },
  { kind:"rocks", w:3, need:() => ["mountain","coast","desert"].includes(S.mode), start(at){ for (let i = 0; i < 6; i++) addThing({ kind:"rock", dist:at + rnd(-14, 16), lat:-2.2 - i * 0.55, len:1.2, w:0.26, solid:false, warn:"Falling rocks", roll:rnd(0.5, 0.9), rest:rnd(-0.7, 1.3), size:rnd(0.7, 1.25), phase:Math.random() * 6,
      onHit(t){ t.hit = true; t.vx = S.speed * 0.7; t.vy = 4; S.speed *= 0.72; S.damage = Math.min(100, S.damage + 8 * (S.rollCage ? 0.7 : 1)); S.shake = 0.9; audioClunk(1.4); say("Rock hit! Damage " + Math.round(S.damage) + "%."); } }); roadSfx("rocks"); say("Rockslide ahead! Pick a gap."); } },
  { kind:"wheel", w:2, start(at){ addThing({ kind:"wheel", dist:at, lat:pickOf(lanesForMode()), len:0.8, w:0.2, solid:false, warn:"Loose wheel", mv:7, wob:Math.random() * 6,
      onHit(t){ t.hit = true; t.vx = S.speed * 0.9; t.vy = 9; S.speed *= 0.93; S.damage = Math.min(100, S.damage + 3); S.shake = 0.5; audioClunk(1.0); say("Bonk! There goes the wheel."); } }); say("Is that a wheel? Loose wheel ahead!"); } },
  { kind:"tumble", w:3, need:() => S.mode === "desert", start(at){ for (let i = 0; i < 7; i++) addThing({ kind:"tumble", dist:at + rnd(-30, 60), lat:-1.6 - i * 0.6, len:1, w:0.22, solid:false, go:rnd(0.5, 0.9), phase:Math.random() * 6, size:rnd(0.7, 1.2), onHit(t){ t.gone = true; t.burst = 1; roadBurst(t, "#b08a4c", 12); say("Tumbleweed! All over the grille."); } }); say("Strong wind. Tumbleweeds rolling."); } },
  { kind:"ambulance", w:3, need:() => S.speed > 10 && !["mountain","freeroam"].includes(S.mode), start(){ S.movers.push({ kind:"ambulance", dist:S.distance - 95, lat:lanesForMode().reduce((a, b) => Math.abs(a - S.lat) < Math.abs(b - S.lat) ? a : b), speed:Math.max(24, S.speed + 9), len:5.15, yaw:0, siren:1, phase:Math.random() * 9 }); say("Ambulance behind you! Change lane.", true); }, step(){ if (!S.movers.some(m => m.kind === "ambulance")) endEvent(); } },
  { kind:"getaway", w:2, need:() => S.speed > 14, start(){ const l = lanesForMode().filter(x => laneFree(x, S.distance + 40, S.distance + 90)); S.movers.push({ kind:"getaway", dist:S.distance + 62, lat:l.length ? pickOf(l) : 0, speed:S.speed + 2, top:clamp((peakStats(eng()).pp || 200) / 6.6, 28, 55), len:4.7, yaw:0, hits:3, style:pickOf(["van","sedan","muscle"]), phase:Math.random() * 9 }); roadSfx("bank_alarm"); say("Bank robbers! Bump them 3 times to stop them.", true); }, step(){ if (!S.movers.some(m => m.kind === "getaway" && !m.won)) endEvent(); } },
  { kind:"supply", w:3, start(at){ S.sky.push({ kind:"plane", t:0 }); roadSfx("plane", { delay:2.2 });   /* loudest as it crosses the middle of the screen */
      const l = pickOf(lanesForMode()), gift = S.fuel < 45 ? "fuel" : S.damage > 12 ? "fix" : pickOf(["money","nitro","fix","fuel"]);
      addThing({ kind:"supply", gift, dist:at + 60, lat:l, len:1.6, w:0.42, solid:false, drop:1, phase:Math.random() * 6, onHit(t){ if (t.y > 1.3) return; t.gone = true; roadBurst(t, "#ffd21f", 14); if (typeof chirp === "function") chirp(2);
        if (gift === "fuel"){ S.fuel = Math.min(100, S.fuel + 35); say("Fuel drop! Tank topped up."); } else if (gift === "fix"){ S.damage = Math.max(0, S.damage - 25); say("Repair kit! Damage down to " + Math.round(S.damage) + "%."); } else if (gift === "nitro" && S.mod && S.mod.nos > 1){ S.nos = 100; say("Nitrous bottle! Full again."); } else payEvent(500, "Supply crate!"); } });
      say("Supply drop! Catch the crate."); } },
  { kind:"fireworks", w:2, need:isNight, start(){ S.sky.push({ kind:"fireworks", t:0, next:0, pops:[] }); S.evt.until = S.time + 14; say("Fireworks tonight! Eyes on the road."); }, step(){ if (S.time > S.evt.until) endEvent(); } },
  { kind:"gust", w:2, need:() => ["highway","coast","desert","mountain"].includes(S.mode), start(){ S.evt.dir = sideRand(); S.evt.until = S.time + 7; S.sky.push({ kind:"wind", t:0, life:7, dir:S.evt.dir }); roadSfx("whoosh"); say("Strong side wind! Hold it straight."); }, step(){ const e = S.evt; if (S.speed > 8) S.latVel += e.dir * 0.75 * Math.max(0, Math.sin(S.time * 2.1)) / 120; if (S.time > e.until) endEvent(); } },
  { kind:"dareSpeed", w:2, need:() => S.speed > 12, start(){ const top = clamp((peakStats(eng()).pp || 200) / 6.6, 30, 58), goal = Math.min(top, Math.max(24, S.speed * 1.35)), step = 5, show = Math.ceil(mphOf(goal) / step) * step, v = show / (S.units === "mph" ? 2.237 : 3.6);
      startDare({ name:"Hit " + show + " " + unitOf(), time:20, pay:400, from:S.speed, now:d => S.speed >= v - 0.1 ? 1 : clamp((S.speed - d.from) / Math.max(1, v - d.from), 0, 0.99), say:"Dare: hit " + show + " " + unitOf() + " in 20 seconds!" }); }, step(){} },
  { kind:"dareClean", w:2, need:() => S.speed > 12, start(){ const c0 = S.crashes; startDare({ name:"No scratches", time:60, pay:350, d0:S.distance, now:d => clamp((S.distance - d.d0) / 900, 0, 1), fail:() => S.crashes > c0, say:"Dare: 900 m without a scratch!" }); }, step(){} },
  { kind:"dareNear", w:2, need:() => S.speed > 12, start(){ const n0 = S.nearMiss; startDare({ name:"3 near misses", time:40, pay:600, now:() => clamp((S.nearMiss - n0) / 3, 0, 1), say:"Dare: 3 near misses in 40 seconds!" }); }, step(){} }
);
/* little bits thrown up where something was hit or collected */
function roadBurst(t, col, n){ S.bits = S.bits || []; for (let i = 0; i < n; i++) S.bits.push({ dist:t.dist, lat:t.lat, y:0.5 + Math.random() * 0.6, vx:S.speed * 0.8 + rnd(-4, 5), vy:rnd(2, 6), t:0, life:rnd(0.4, 0.9), col }); }

const eventsCore = eventsStep;
eventsStep = function(dt){
  eventsCore(dt); lawStep(dt); dareStep(dt);
  for (const t of S.things){
    const rel = t.dist - S.distance; t.age = (t.age || 0) + dt; if (t.hit) continue;
    if (t.go && rel < (t.kind === "duck" ? 95 : t.kind === "tumble" ? 160 : 60 + S.speed * 0.9)) t.lat += t.go * (t.honked ? 2 : 1) * dt, t.on = true;
    if (t.kind === "duck" || t.kind === "deer") if (S.honking && rel > 0 && rel < 60) t.honked = true;
    if (t.fly) t.y = (t.y || 0) + 2.6 * dt;
    if (t.roll && rel < 90 + S.speed * 2.2){ t.on = true; if (t.lat < t.rest){ t.lat += t.roll * dt; t.y = Math.abs(Math.sin(t.age * 5 + t.phase)) * 0.9 * clamp((t.rest - t.lat), 0.1, 1); t.spin = (t.spin || 0) + dt * 6; if (t.lat > -1.1 && !t.thud){ t.thud = 1; if (Math.abs(rel) < 90) audioClunk(0.7); } } else t.y = 0; }
    if (t.mv && rel < 200){ t.dist += t.mv * dt; t.y = Math.abs(Math.sin(t.age * 4)) * 0.8; t.lat += Math.sin(t.age * 1.3 + t.wob) * 0.25 * dt; }
    if (t.drop){ t.y = Math.max(0, (rel > 20 ? clamp((rel - 45) / Math.max(12, S.speed) * 3.2, 0, 9) : 0)); }
  }
  for (let i = S.movers.length - 1; i >= 0; i--){ moverStep(S.movers[i], dt); if (S.movers[i].out) S.movers.splice(i, 1); }
  for (let i = S.sky.length - 1; i >= 0; i--){ const k = S.sky[i]; k.t += dt; if (k.t > (k.life || 15)) S.sky.splice(i, 1); }
  if (S.bits) for (let i = S.bits.length - 1; i >= 0; i--){ const b = S.bits[i]; b.t += dt; b.dist += b.vx * dt; b.y = Math.max(0, b.y + b.vy * dt); b.vy -= 14 * dt; if (b.t > b.life) S.bits.splice(i, 1); }
};
const endEventCore = endEvent;
endEvent = function(){ endEventCore(); S.dare = null; if (S.evtT > 22) S.evtT = rnd(14, 28); };
const resetLifeCore = resetRoadLife;
resetRoadLife = function(){ resetLifeCore(); S.movers = []; S.sky = []; S.bits = []; S.dare = null; S.heat = 0; S.heatHold = 0; S.starTold = 0; S.seenCrash = S.crashes || 0; S.badgeT = 30; S.evtT = rnd(12, 20); };
