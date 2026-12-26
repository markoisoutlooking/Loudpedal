/* ================================================================
   POLICE + RANDOM EVENTS + HAZARD SCANNER
   S.cops    real cars with roles (ram, PIT, flank, block) that avoid
             traffic, predict your lane and call for backup
   S.things  solid or collectable objects on the road
   aheadScan looks down the road for you and picks the safe way out
   ================================================================ */
Object.assign(S, { cops:[], things:[], chase:false, wanted:0, bust:0, cool:0, chaseT:0, takedowns:0, chaseResult:null,
  blockT:20, backupT:0, waveT:0, wave:0, evt:null, evtT:28, evtLast:"", rival:null, eventsOn:true, copRestart:0 });
const STREET_MODES = ["drive","freeroam","highway","weave","city","rushhour","coast","desert","mountain"];
const COP_LEN = 4.9;
const rnd = (a, b) => a + Math.random() * (b - a);
const pickOf = a => a[Math.floor(Math.random() * a.length)];
const heroLenNow = () => (BODIES[S.bodyIdx] && BODIES[S.bodyIdx].len) || 4.6;
function addThing(o){ S.things.push(Object.assign({ lat:0, len:1, w:0.3, solid:true, hit:false, speed:0 }, o)); }
const laneFree = (lat, from, to, skip) => {
  for (const c of S.traffic) if (c !== skip && Math.abs(c.lat - lat) < 0.46 && c.dist > from && c.dist < to) return false;
  for (const t of S.things) if (t.solid && !t.hit && Math.abs(t.lat - lat) < 0.30 + t.w * 0.5 && t.dist > from && t.dist < to) return false;
  for (const p of S.cops) if (p !== skip && Math.abs(p.lat - lat) < 0.46 && p.dist > from && p.dist < to) return false;
  return true;
};

/* ---------------- chase control ---------------- */
function spawnCop(rel, role){
  const lanes = lanesForMode(); let lat = pickOf(lanes);
  for (const l of lanes) if (laneFree(l, S.distance + rel - 9, S.distance + rel + 9)){ lat = l; if (Math.random() < 0.6) break; }
  S.cops.push({ dist:S.distance + rel, lat, latV:0, speed:Math.max(rel > 0 ? S.speed * 0.7 : Math.min(S.speed + 3, 33 + S.wanted * 5.4), 12), role:role || "ram", side:Math.random() < 0.5 ? -1 : 1,
    think:0, hp:100, cd:0, yaw:0, wreck:false, skill:rnd(0.82, 1.12), phase:Math.random() * 9, setup:0, brake:false });
}
function chaseStart(stars, why){
  S.chase = true; S.wantedCap = 5; S.wanted = stars; S.bust = 0; S.cool = 0; S.chaseT = 0; S.takedowns = 0; S.cops = []; S.blockT = 16; S.backupT = 6; S.chaseResult = null; S.copRestart = 0;
  spawnCop(-34, "ram"); if (stars >= 2) spawnCop(-52, "flank");
  if (S.evt && S.evt.kind !== "trap") endEvent();
  say(why || "Police! Outrun them.", true);
}
function chaseEnd(result){
  const stars = Math.max(1, Math.ceil(S.wanted - 0.001)); S.chase = false; S.chaseResult = { result, stars, time:S.chaseT, takedowns:S.takedowns };
  S.things = S.things.filter(t => t.kind !== "spikes" && t.kind !== "block" && t.kind !== "badge");
  if (result === "escaped"){
    const pay = 350 * stars + 200 * S.takedowns; S.money += pay; S.earned += pay; refreshMoneyUI(); S.score += 500 * stars;
    say("You lost them! +" + fmtMoney(pay), true); if (typeof chirp === "function") chirp(2);
    for (const c of S.cops) c.quit = true; S.waveT = 7;
  } else {
    const fine = Math.min(S.money, 200 * stars); S.money -= fine; S.bills = (S.bills || 0) + fine; refreshMoneyUI();
    S.speed = 0; if (window.TAKE) TAKE.letGo(); say("Busted! Fined " + fmtMoney(fine) + ".", true); S.copRestart = 3.2;
  }
  S.wanted = 0; S.bust = 0; S.cool = 0;
}
function copRoles(){
  /* one plan for the whole group, so they box you in instead of queueing */
  const live = S.cops.filter(c => !c.wreck && !c.quit).sort((a, b) => Math.abs(a.dist - S.distance) - Math.abs(b.dist - S.distance));
  const star = Math.ceil(S.wanted), plan = star >= 4 ? ["pit","front","flank","ram","flank"] : star >= 3 ? ["pit","front","ram","flank"] : star >= 2 ? ["pit","flank","ram"] : ["ram","ram"];
  const ahead = live.find(c => c.dist > S.distance + 5);
  if (ahead && star >= 2) ahead.role = "front";
  let k = 0; for (const c of live){ if (c === ahead && star >= 2) continue; let r = plan[k++ % plan.length]; if (r === "front" && ahead) r = plan[k++ % plan.length]; c.role = r; }
  /* flankers take opposite sides */
  let s = 1; for (const c of live) if (c.role === "flank"){ c.side = s; s = -s; }
}
function copStep(c, dt){
  const rel = c.dist - S.distance, bound = lanesForMode()[lanesForMode().length - 1] + 0.12;
  c.cd = Math.max(0, c.cd - dt);
  if (c.wreck || c.quit){
    c.brake = true; c.speed = Math.max(0, c.speed - (c.wreck ? 9 : 5) * dt); c.dist += c.speed * dt;
    if (c.wreck && c.speed > 0.5) c.yaw += c.spin * dt; if (c.quit) c.yaw *= Math.exp(-dt * 4); return;
  }
  const star = Math.max(1, S.wanted), topV = 33 + star * 5.4 + (rel < -45 ? 1.5 + star * 0.9 : 0);
  /* thinking happens a few times a second, with human-ish delay */
  c.think -= dt;
  if (c.think <= 0){
    c.think = rnd(0.22, 0.42) / c.skill;
    c.seeLat = clamp(S.lat + S.latVel * 0.24 * 0.40, -bound, bound); c.seeV = S.speed;
    if (c.role === "flank" || c.role === "pit"){
      const other = c.seeLat + c.side * 0.62; if (Math.abs(other) > bound + 0.1) c.side = -c.side;
    }
  }
  const tl = c.seeLat ?? S.lat, tv = c.seeV ?? S.speed, near = (heroLenNow() + COP_LEN) / 2;
  let wantRel = -(near + 1.2), wantLat = tl;
  c.rest = Math.max(0, (c.rest || 0) - dt);
  if (c.rest > 0){ wantRel = -(near + 6); wantLat = c.lat; }                                   /* backs off after a hit, so you get a chance */
  else if (c.role === "ram"){ wantRel = S.wanted > 1.6 ? -(near - 0.6) : -(near + 2.2); }
  else if (c.role === "pit"){
    wantRel = -near * 0.62; wantLat = tl + c.side * 0.56;
    const ready = Math.abs(rel - wantRel) < 1.5 && Math.abs(c.lat - wantLat) < 0.16;
    c.setup = ready ? c.setup + dt : Math.max(0, c.setup - dt);
    if (c.setup > 0.55 / c.skill) wantLat = tl + c.side * 0.10;
    if (c.setup > 1.6){ c.setup = 0; c.role = "ram"; }
  } else if (c.role === "flank"){ wantRel = 0.6; wantLat = tl + c.side * 0.66; }
  else if (c.role === "front"){ wantRel = 9.5 - Math.min(4, S.chaseT * 0.05); wantLat = rel > 5 ? tl : tl + c.side * 0.66; }
  if (rel < -near - 3 && (c.role === "flank" || c.role === "front")) wantLat = tl + c.side * 0.66;      /* pull out before passing */
  wantLat = clamp(wantLat, -bound, bound);
  let v = tv + clamp((wantRel - rel) * 0.85, -15, 15);
  /* look down the road: go round traffic and roadblocks, or brake */
  const look = 9 + c.speed * 0.75, lanes = lanesForMode();
  if (!laneFree(wantLat, c.dist + 2.4, c.dist + look, c) || !laneFree(c.lat, c.dist + 2.4, c.dist + look * 0.8, c)){
    let best = null, bd = 9; for (const l of lanes) if (laneFree(l, c.dist + 1, c.dist + look, c)){ const d = Math.abs(l - c.lat) + Math.abs(l - tl) * 0.4; if (d < bd){ bd = d; best = l; } }
    if (best !== null) wantLat = best;
    if (!laneFree(c.lat, c.dist + 2.4, c.dist + 6 + c.speed * 0.42, c)) v = Math.min(v, c.speed - 9);
  }
  v = clamp(v, 0, topV);
  const acc = clamp((v - c.speed) * 1.9, -9.5, 4.2 + star * 0.55); c.brake = acc < -1.5; c.speed = Math.max(0, c.speed + acc * dt);
  const wantV = clamp((wantLat - c.lat) * 3.4, -1.25, 1.25) * c.skill * clamp(c.speed / 9, 0, 1);
  c.latV += (wantV - c.latV) * (1 - Math.exp(-dt / 0.13)); c.lat = clamp(c.lat + c.latV * dt, -bound - 0.25, bound + 0.25);
  c.yaw += (clamp(c.latV * 0.30, -0.35, 0.35) - c.yaw) * (1 - Math.exp(-dt / 0.10));
  c.dist += c.speed * dt;
  /* they crash too: into traffic, roadblocks and each other */
  for (const t of S.traffic) if (Math.abs(t.lat - c.lat) < 0.40 && Math.abs(t.dist - c.dist) < (t.len + COP_LEN) / 2 - 0.5 && c.cd <= 0){
    const imp = Math.abs(c.speed - t.speed); c.cd = 0.9; c.hp -= imp * 2.6; c.speed = Math.min(c.speed, t.speed + 1); t.speed += imp * 0.2; if (Math.abs(rel) < 40) audioClunk(0.8); }
  for (const t of S.things) if (t.solid && !t.hit && t.kind !== "cone" && Math.abs(t.lat - c.lat) < 0.22 + t.w * 0.5 && Math.abs(t.dist - c.dist) < (t.len + COP_LEN) / 2 - 0.4 && c.cd <= 0){ c.cd = 1; c.hp -= c.speed * 3; c.speed *= 0.3; }
  for (const o of S.cops) if (o !== c && !o.wreck && Math.abs(o.lat - c.lat) < 0.42 && o.dist > c.dist && o.dist - c.dist < COP_LEN + 0.4) c.speed = Math.min(c.speed, o.speed - 0.6);
  if (c.hp <= 0) copWreck(c);
}
function copWreck(c){
  c.wreck = true; c.spin = (Math.random() < 0.5 ? -1 : 1) * rnd(1.2, 2.4); S.takedowns++; S.wanted = Math.min(5, S.wanted + 0.35);
  audioClunk(1.6); if (Math.abs(c.dist - S.distance) < 45) say("Police car out! " + S.takedowns + " down.");
}
function copContact(c){
  const rel = c.dist - S.distance, dl = c.lat - S.lat, near = (heroLenNow() + COP_LEN) / 2;
  if (c.cd > 0 || S.airborne || Math.abs(dl) > (window.SOLID ? 0.46 : 0.44) || Math.abs(rel) > near + (window.SOLID ? 0.06 : -0.35)) return;
  c.cd = 0.85; c.rest = 4.4 - S.wanted * 0.5; const rv = c.speed - S.speed, heavy = clamp(1500 / effMass(), 0.35, 1.5), tough = S.rollCage ? 0.7 : 1;
  if (c.wreck){ if (rel > 0 && S.speed > 6){ const i = S.speed - c.speed; S.speed *= 0.6; S.damage = Math.min(100, S.damage + i * 0.5 * tough); S.shake = 0.8; audioClunk(1.5); c.lat += Math.sign(dl || 1) * 0.3; } return; }
  if (Math.abs(dl) > 0.24){
    const s = Math.sign(dl), mine = S.latVel * s;                       /* >0: you are the one leaning in */
    if (mine > 2.2){ c.hp -= 26 + mine * 6; c.latV = s * 2.2; c.lat += s * 0.12; c.speed *= 0.93; S.latVel *= -0.25; S.wanted = Math.min(5, S.wanted + 0.12); S.shake = Math.max(S.shake, 0.5); audioClunk(1.3, "scrape"); say(pickOf(["Shunted!","Good hit!","Pushed them wide!"])); }
    else {
      S.latVel -= s * 1.5 * heavy; c.hp -= 7; c.latV = s * 0.5; CARS.hit("side"); S.damage = Math.min(100, S.damage + 1.0 * tough); audioClunk(1.0, "scrape");
      if (rel < -0.6){ S.yaw = clamp(S.yaw + s * 0.55 * heavy, -1.1, 1.1); S.yawVel = s * 2.2 * heavy; S.slip = Math.max(S.slip, 0.8); S.speed *= 0.95; S.shake = Math.max(S.shake, 0.6); say("They clipped your tail. Steer into it!"); }
    }
  } else if (rel < 0){                                                   /* rammed from behind */
    const i = Math.max(0, rv); S.speed += Math.min(4, i * 0.45) * heavy; c.speed = S.speed - 1.5; c.hp -= i * 1.4; CARS.hit("rear"); S.damage = Math.min(100, S.damage + (0.5 + i * 0.2) * tough); S.shake = Math.max(S.shake, 0.4); audioClunk(1.1);
  } else {                                                               /* you hit one in front */
    const i = Math.max(0, -rv); c.speed += i * 0.55 * clamp(effMass() / 1500, 0.6, 2.4); S.speed -= i * 0.42 * heavy; c.hp -= i * 3.6 * clamp(effMass() / 1500, 0.6, 2.4); S.damage = Math.min(100, S.damage + i * 0.28 * tough); S.shake = Math.max(S.shake, 0.5); audioClunk(1.3);
  }
}
function placeRoadblock(){
  const lanes = lanesForMode(), at = S.distance + Math.max(300, S.speed * 7.5), gap = Math.floor(Math.random() * lanes.length), spikes = S.wanted >= 2.6 && Math.random() < 0.5;
  S.traffic = S.traffic.filter(c => c.dist < at - 110 || c.dist > at + 60);
  if (spikes){ lanes.forEach((l, i) => { if (i !== gap) addThing({ kind:"spikes", dist:at, lat:l, len:1.4, w:0.62 }); }); addThing({ kind:"copside", dist:at + 6, lat:-1.75, len:4.9, w:0.4, solid:false }); }
  else { lanes.forEach((l, i) => { if (i !== gap) addThing({ kind:"block", dist:at + (i % 2) * 1.6, lat:l, len:4.2, w:0.56, yaw:i % 2 ? 1.0 : -1.0 }); }); }
  for (const d of [-26, -20, -14]) addThing({ kind:"cone", dist:at + d, lat:lanes[gap] + (gap ? -0.36 : 0.36), len:0.5, w:0.12 });
  S.lastBlockAt = at; S.blockGap = lanes[gap]; S.blockKind = spikes ? "Spike strip" : "Roadblock";
}
function policeStep(dt){
  const spd = Math.abs(S.speed);
  if (S.mode === "police" && !S.chase){
    if (S.copRestart > 0){ S.speed = 0; S.copRestart -= dt; if (S.copRestart <= 0){ S.wave = 0; S.cops = []; say("Pull away when you're ready. They come after you again."); } }      /* the next chase starts when you drive off */
    else if (S.waveT > 0){ S.waveT -= dt; if (S.waveT <= 0){ S.wave++; chaseStart(Math.min(4, 1 + S.wave * 0.75), "They found you again, with more cars."); } }
    else if (!S.cops.length && spd > 2){ S.wave = 0; chaseStart(1, "Police behind you. Go!"); }
  } else if (S.copRestart > 0 && S.mode !== "police"){ S.speed = 0; S.copRestart -= dt; if (S.copRestart <= 0) S.cops = []; }
  for (let i = S.cops.length - 1; i >= 0; i--){ const c = S.cops[i]; copStep(c, dt); if (S.chase) copContact(c); const r = c.dist - S.distance; if ((c.wreck || c.quit) && (r < -45 || r > 320) || r < -330) S.cops.splice(i, 1); }
  if (!S.chase){ S.policeGap = 160; return; }
  S.chaseT += dt; S.wanted = Math.min(S.wantedCap || 5, S.wanted + dt / (S.mode === "police" || S.career_run ? 50 : 80));   /* on the street most stars come from what you do */
  let near = 1e9, live = 0, pin = 0; for (const c of S.cops) if (!c.wreck && !c.quit){ live++; const d = Math.abs(c.dist - S.distance); if (d < near) near = d; if (d < 10) pin++; }
  S.policeGap = Math.min(160, near);
  S.roleT = (S.roleT || 0) - dt; if (S.roleT <= 0){ S.roleT = 1.6; copRoles(); }
  const want = Math.min(4, Math.ceil(S.wanted)); S.backupT -= dt;
  if (live < want && S.backupT <= 0){ S.backupT = rnd(9, 15) - S.wanted * 0.6; const front = S.wanted >= 3 && Math.random() < 0.35; spawnCop(front ? 190 : -54 - Math.random() * 14, front ? "front" : "ram"); if (live) say(pickOf(["Backup is here.","More police joining.","Another unit behind you."])); }
  S.blockT -= dt; if (S.wanted >= 1.7 && S.blockT <= 0 && spd > 16){ S.blockT = rnd(20, 32) - S.wanted * 2; placeRoadblock(); }
  if (S.lastBlockAt && S.distance > S.lastBlockAt + 6){ S.lastBlockAt = 0; if (!S.flatTire){ S.score += 300; say(S.blockKind + " beaten!"); } }
  /* boxed in and stopped = busted; far enough away for long enough = gone */
  if (spd < 5 && pin) S.bust = Math.min(1, S.bust + dt / (5 - Math.min(3, pin) * 0.5)); else S.bust = Math.max(0, S.bust - dt / 1.3);
  const lost = S.wanted > 3.5 ? 78 : 56; if (near > lost) S.cool = Math.min(1, S.cool + dt / 4.5); else S.cool = Math.max(0, S.cool - dt / 5);
  if (S.bust >= 1) chaseEnd("busted"); else if (S.cool >= 1) chaseEnd("escaped");
}

/* ---------------- random events ---------------- */
const ROAD_EVENTS = [
  { kind:"trap", w:3, start(at){ addThing({ kind:"copside", dist:at, lat:-1.42, len:4.9, w:0.4, solid:false }); this.limit = speedLimit(); say("Speed trap ahead. Keep under " + limitText() + "."); },
    step(at){ if (S.distance > at - 6 && !S.evt.done){ S.evt.done = true; if (S.speed > this.limit + 1){ endEvent(); chaseStart(1, "Caught speeding! Outrun them or pull over."); } else { payEvent(120, "Nice and steady."); endEvent(); } } } },
  { kind:"racer", w:3, need:() => S.speed > 12, start(){ const lanes = lanesForMode(), l = lanes.find(x => Math.abs(x - S.lat) > 0.5 && laneFree(x, S.distance - 16, S.distance + 16)) ?? lanes[0]; const st = pickOf(["jdm","muscle","coupe","rally","roadster"]);
      S.rival = { name:"RACER", dist:S.distance - 8, lat:l, speed:S.speed + 2, len:4.6, style:st, color:pickOf(["#e11d48","#0ea5e9","#f59e0b","#22c55e","#a855f7"]), yaw:0, top:clamp((peakStats(eng()).pp || 200) / 6.2, 34, 62) * rnd(0.86, 1.0) }; S.evt.end = S.distance + 900; say("Street racer! First over " + roadFar(900) + " wins " + fmtMoney(600) + ".", true); },
    step(){ if (S.distance >= S.evt.end || S.rival && S.rival.dist >= S.evt.end){ if (S.distance >= S.rival.dist) payEvent(600, "You beat the racer!"); else say("The racer got you this time."); S.rival.leave = true; endEvent(); } } },
  { kind:"broken", w:3, start(at){ const l = pickOf(lanesForMode()); addThing({ kind:"broken", dist:at, lat:l, len:4.7, w:0.44, style:pickOf(["sedan","van","hatch","pickup","kei"]), color:pickOf(TRAFFIC_COLORS) }); addThing({ kind:"cone", dist:at - 16, lat:l, len:0.5, w:0.12 }); } },
  { kind:"works", w:3, start(at){ const lanes = lanesForMode(), side = Math.random() < 0.5 ? 0 : lanes.length - 1, l = lanes[side], inn = l + (side ? -0.34 : 0.34); for (let i = 0; i < 9; i++) addThing({ kind:"cone", dist:at + i * 9, lat:i < 3 ? l + (inn - l) * (i / 3) : inn, len:0.5, w:0.12 }); addThing({ kind:"barrier", dist:at + 12, lat:l, len:1.2, w:0.5 }); addThing({ kind:"barrier", dist:at + 62, lat:l, len:1.2, w:0.5 }); say("Roadworks ahead. Lane closed."); } },
  { kind:"spill", w:2, start(at){ const lanes = lanesForMode(); let last = -1; for (let i = 0; i < 7; i++){ let k = Math.floor(Math.random() * lanes.length); if (k === last) k = (k + 1) % lanes.length; last = k; addThing({ kind:Math.random() < 0.6 ? "crate" : "tyre", dist:at + i * 24, lat:lanes[k], len:1.1, w:0.24 }); } say("A truck lost its load. Watch out!"); } },
  { kind:"cash", w:2, start(at){ const lanes = lanesForMode(); for (let i = 0; i < 16; i++) addThing({ kind:"cash", dist:at + i * 15, lat:lanes[Math.floor((Math.sin(i * 0.55) * 0.5 + 0.5) * (lanes.length - 0.01))], len:0.8, w:0.34, solid:false }); say("A money van sprang a leak. Grab the cash!", true); } },
  { kind:"sheep", w:2, need:() => ["drive","freeroam","mountain","coast"].includes(S.mode), start(at){ for (let i = 0; i < 6; i++) addThing({ kind:"sheep", dist:at + rnd(-6, 7), lat:-1.5 - i * 0.42, len:1.3, w:0.2, solid:true, walk:0.26 + Math.random() * 0.06, phase:Math.random() * 9 }); say("Sheep crossing! Slow down or honk."); } },
  { kind:"rain", w:1, need:() => ["day","sunset"].includes(S.cond), start(){ S.evt.was = S.cond; S.cond = "rain"; S.evt.until = S.time + 32; say("A sudden downpour. Grip is going!", true); }, step(){ if (S.time > S.evt.until) endEvent(); } }
];
function payEvent(n, msg){ S.money += n; S.earned += n; refreshMoneyUI(); say(msg + " +" + fmtMoney(n), true); }
function endEvent(){ const e = S.evt; if (!e) return; if (e.was && S.cond === "rain") S.cond = e.was; S.evt = null; S.evtT = rnd(24, 46); }
function startEvent(kind){
  const list = ROAD_EVENTS.filter(e => kind ? e.kind === kind : e.kind !== S.evtLast && (!e.need || e.need())); if (!list.length) return;
  let tot = 0; for (const e of list) tot += e.w; let r = Math.random() * tot, d = list[0]; for (const e of list){ r -= e.w; if (r <= 0){ d = e; break; } }
  const at = S.distance + Math.max(210, S.speed * 6.5); S.evt = { kind:d.kind, def:d, at }; S.evtLast = d.kind; d.start(at);
}
function eventsStep(dt){
  /* things on the road */
  for (let i = S.things.length - 1; i >= 0; i--){
    const t = S.things[i], rel = t.dist - S.distance;
    if (rel < -30 || rel > 900){ S.things.splice(i, 1); continue; }
    if (t.walk){ const spook = t.honked || rel > 0 && rel < 9 + S.speed * 0.5 && Math.abs(t.lat - S.lat) < 0.7 && S.speed > 7; if (rel < 75) t.lat += t.walk * (spook ? 5.5 : 1) * dt; t.fast = spook; if (S.honking && rel < 60) t.honked = true; }
    if (t.hit){ if (t.vy !== undefined){ t.y = (t.y || 0) + t.vy * dt; t.vy -= 14 * dt; t.dist += t.vx * dt; t.rot = (t.rot || 0) + dt * 9; if (t.y < 0){ t.y = 0; t.vx *= 0.3; t.vy = 0; } } continue; }
    const over = Math.abs(rel) < (heroLenNow() + t.len) / 2 - 0.25 && Math.abs(t.lat - S.lat) < 0.19 + t.w * 0.5;
    if (!over || S.airborne) continue;
    if (t.kind === "cash"){ t.hit = true; t.gone = true; S.money += 60; S.earned += 60; refreshMoneyUI(); if (typeof beep === "function") beep(1320, 0.06, 0.05); continue; }
    if (t.onHit){ if (!t.gone && !t.fly) t.onHit(t); continue; }
    if (!t.solid || window.SOLID && !SOLID.off && (t.kind === "block" || t.kind === "broken")) continue;      /* those two are bodies in 99a */
    if (t.kind === "sheep"){ t.lat += 0.5; t.fast = true; if (!t.told){ t.told = true; S.speed *= 0.8; say("The sheep jumped clear. Close one!"); } continue; }
    if (t.kind === "spikes"){ t.hit = true; if (!S.flatTire){ S.flatTire = true; S.flatFix = 14; S.spikeDamage = 1; audioGrind(); say("Spike strip! Tyres gone. Hold it steady.", true); } continue; }
    const light = ["cone","crate","tyre","barrier"].includes(t.kind), v = Math.abs(S.speed), cage = S.rollCage ? 0.7 : 1;
    if (light && window.STUFF) STUFF.takeThing(t);
    t.hit = true; t.vx = S.speed * 0.8; t.vy = light ? 3 + v * 0.10 : undefined;
    if (light){ const k = { cone:0.4, crate:4, tyre:3, barrier:6 }[t.kind]; S.damage = Math.min(100, S.damage + k * cage); S.speed *= { cone:0.99, crate:0.90, tyre:0.92, barrier:0.84 }[t.kind]; S.shake = Math.max(S.shake, t.kind === "cone" ? 0.15 : 0.5); audioClunk(t.kind === "cone" ? 0.9 : 1.1, t.kind === "cone" ? "cone" : "crash"); }
    else { const imp = clamp(v, 1.5, 38); S.damage = Math.min(100, S.damage + imp * 0.8 * cage); if (typeof onCrash === "function") onCrash(imp, false); S.speed *= t.kind === "block" ? 0.45 : 0.25; S.shake = 1; audioClunk(1.7); t.dist += 2 + v * 0.12; say(t.kind === "block" ? "Straight through the roadblock!" : "You hit a stopped car!"); S.latVel += Math.sign(S.lat - t.lat || 1) * 2; }
  }
  /* spike damage fixes itself after a while during a chase: run-flats */
  if (S.flatFix > 0){ S.flatFix -= dt; if (S.flatFix <= 0){ S.flatTire = false; S.spikeDamage = 0; say("Run-flats holding. Grip is back."); } }
  /* street racer */
  const r = S.rival;
  if (r){
    const rel = r.dist - S.distance; let v = r.leave ? S.speed - 9 : r.top * (rel > 55 ? 0.86 : rel < -30 ? 1.12 : 1);
    if (!laneFree(r.lat, r.dist + 3, r.dist + 10 + r.speed * 0.8)){ const l = lanesForMode().filter(x => laneFree(x, r.dist - 5, r.dist + 12 + r.speed * 0.9)).sort((a, b) => Math.abs(a - r.lat) - Math.abs(b - r.lat))[0]; if (l !== undefined) r.to = l; else v = Math.min(v, r.speed - 8); }
    if (r.to !== undefined){ const d = clamp((r.to - r.lat) * 4, -1.1, 1.1); r.lat += d * dt; r.yaw += (d * 0.26 - r.yaw) * (1 - Math.exp(-dt / 0.1)); if (Math.abs(r.to - r.lat) < 0.02){ r.to = undefined; } } else r.yaw *= Math.exp(-dt * 8);
    r.speed = Math.max(0, r.speed + clamp((v - r.speed) * 1.5, -8, 5.5) * dt); r.dist += r.speed * dt; r.bump = Math.max(0, (r.bump || 0) - dt);
    if (r.bump <= 0 && Math.abs(rel) < (heroLenNow() + 4.6) / 2 - 0.4 && Math.abs(r.lat - S.lat) < 0.42){ r.bump = 1.5; S.latVel += Math.sign(S.lat - r.lat || 1) * 1.6; S.speed *= 0.95; r.speed *= 0.95; CARS.hit("side"); S.damage = Math.min(100, S.damage + 3); audioClunk(1); }
    if (r.leave && (rel < -45 || rel > 300)) S.rival = null;
  }
  if (S.evt){ const e = S.evt; if (e.def.step) e.def.step(e.at); if (S.evt === e && !e.def.step && S.distance > e.at + 270) endEvent(); }
  else if (S.eventsOn && !S.chase && !S.career_run && STREET_MODES.includes(S.mode) && S.speed > 9){ S.evtT -= dt; if (S.evtT <= 0) startEvent(); }
}
function resetRoadLife(){ S.cops = []; S.things = []; S.chase = false; S.wanted = 0; S.bust = 0; S.cool = 0; S.waveT = 0; S.copRestart = 0; S.wave = 0; S.rival = null; S.chaseResult = null; S.lastBlockAt = 0; S.flatFix = 0; if (S.evt) endEvent(); S.evtT = rnd(16, 28); }

/* ---------------- hazard scanner: what is ahead, how soon, which way out ---------------- */
/* the next bend, for the warning banner: which way to steer, or brake first */
function bendScan(){
  const v = S.speed, b = v > 3 && !S.airborne ? nextBend(S.distance) : null; if (!b) return null;
  const gap = b.start - S.distance, safe = bendSafe(b), fast = v > safe * 1.12;
  /* metres needed to slow down, plus a second to react */
  if (gap > Math.max(v * 1.5, fast ? v * 1.2 + (v * v - safe * safe) / 14 : 0) || S.distance > b.end - 8) return null;
  return { level:fast ? 2 : 1, label:b.name + (b.name === "Hairpin" ? " " : " bend ") + (b.dir > 0 ? "right" : "left"), gap:Math.max(0, gap), dir:fast && gap > 0 ? 0 : b.dir, bend:true, safe };
}
function aheadScan(){
  const v = S.speed; if (v < 3 || S.airborne) return null;
  const front = S.distance + heroLenNow() / 2, lanes = lanesForMode(), all = [];
  const add = (o, len, ov, w, label) => { const gap = o.dist - len / 2 - front, close = v - ov; if (gap < -1 || gap > 260 || close < 0.8) return; all.push({ o, gap, ttc:Math.max(0, gap) / close, w, lat:o.lat, label, ov }); };
  for (const t of S.traffic) add(t, t.len || 4.6, t.speed || 0, 0.38, t.speed < 2 ? "Stopped car" : t.style === "truck" || t.style === "bus" ? "Truck ahead" : "Car ahead");
  for (const t of S.things) if ((t.solid || t.warn && t.lat > -1.9 && t.lat < 1.5) && !t.hit && !t.gone && t.kind !== "cone") add(t, t.len, t.mv || 0, 0.20 + t.w * 0.5, t.warn || { block:"Roadblock", spikes:"Spike strip", broken:"Broken-down car", barrier:"Lane closed", crate:"Crates on road", tyre:"Debris ahead", sheep:"Sheep on road" }[t.kind] || "Hazard");
  for (const p of S.peds || []) if (p.state === "cross") add(p, 0.6, 0, 0.36, "Person crossing");
  for (const c of S.cops) if (c.dist > S.distance) add(c, COP_LEN, c.speed, 0.42, "Police ahead");
  for (const o of S.opponents || []) add(o, 4.6, o.speed || 0, 0.42, "Rival ahead"); if (S.rival) add(S.rival, 4.6, S.rival.speed, 0.42, "Racer ahead");
  /* a car in the next lane is no warning, only one that is close, signals and is about to move in front of you. Then the banner says so */
  const merging = h => { const to = h.o.pendingLat !== undefined ? h.o.pendingLat : h.o.targetLat; return to !== undefined && Math.abs(to - S.lat) < 0.38 && Math.abs(h.lat - S.lat) >= h.w && h.gap < 26 && h.ttc < 3.2; };
  const lead = S.lat + S.latVel * 0.24 * 0.25, inPath = h => Math.abs(h.lat - lead) < h.w || Math.abs(h.lat - S.lat) < h.w && Math.abs(h.lat - lead) < h.w + 0.12 || merging(h);
  let hit = null; for (const h of all) if (inPath(h) && h.ttc < 5.2 && (!hit || h.ttc < hit.ttc)) hit = h;
  PX.tags = all.filter(h => h.gap < 170 && h.ttc < 7);
  if (!hit) return null;
  /* a lane counts as an escape only if it is clear well past the hazard and nobody is alongside */
  const okLane = l => { for (const h of all) if (Math.abs(h.lat - l) < h.w + 0.05 && h.ttc < hit.ttc + 1.6) return false; for (const t of S.traffic) if (Math.abs(t.lat - l) < 0.44 && t.dist > S.distance - 9 && t.dist < S.distance + 7) return false; for (const c of S.cops) if (Math.abs(c.lat - l) < 0.44 && Math.abs(c.dist - S.distance) < 6) return false; return true; };
  let best = null, bd = 9; for (const l of lanes){ const d = Math.abs(l - S.lat); if (d > 0.22 && d < bd && okLane(l)){ bd = d; best = l; } }
  const level = hit.ttc < 1.5 ? 3 : hit.ttc < 2.9 ? 2 : 1;
  return { level:Math.abs(hit.lat - S.lat) >= hit.w && merging(hit) ? Math.min(2, level) : level, label:Math.abs(hit.lat - S.lat) >= hit.w && merging(hit) ? "Car moving over" : hit.label, gap:Math.max(0, hit.gap), ttc:hit.ttc, dir:best === null ? 0 : Math.sign(best - S.lat), lat:hit.lat };
}
