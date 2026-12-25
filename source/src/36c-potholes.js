/* ================================================================
   POTHOLES: worn stretches on country roads, in towns, over mountains
   and on tracks, never on a highway or a race course.
   They lie at fixed places (the same road is always the same), so the
   art (61n), the warning and the wheels all read the same list.
     holeStretch(i)  the rough stretch in cell i, or null
     holesIn(a, b)   the holes between two distances
     holeStep(dt)    front and rear wheels going over them
   A stretch of three holes or more has a road sign HOLE_SIGN m before
   it, and always leaves one lane clean. A hole only does something when
   a wheel goes through it: the car can straddle it, and driving slowly
   costs almost nothing. Off together with the random events setting.
   Sideways numbers are in S.lat units (one lane is about 0.66).
   ================================================================ */
const HOLE_CELL = 420, HOLE_SIGN = 150, WHEEL_LAT = 0.15, TREAD_LAT = 0.025;
const HOLE_MODES = ["drive", "freeroam", "city", "taxi", "delivery", "mountain", "coast", "desert", "offroad"];
/* how likely a cell is to have a rough stretch, by the place it runs through (61c) */
const HOLE_RATE = { farm:.8, pasture:.85, woods:.9, lake:.6, hamlet:.55, moor:.9, vine:.75, suburb:.35, street:.45, office:.2, parkway:.35,
  valley:.5, cliff:.6, pinewood:.65, alpine:.5, beach:.15, headland:.5, marina:.2, mesa:.6, dunes:.45, canyon:.65, trail:.95, quarry:.95, heathdirt:.9 };
Object.assign(S, { hop:0, hopV:0, holeSeen:{}, holeSaid:-99, holeHits:0 });
const holeMemo = new Map();
const holesHere = () => S.eventsOn && HOLE_MODES.includes(S.mode);
function holeStretch(i){
  if (i < 0) return null;
  const cold = seasonNow() === "winter" || seasonNow() === "spring", key = S.mode + i + cold; let q = holeMemo.get(key);
  if (q === undefined){ if (holeMemo.size > 300) holeMemo.clear(); holeMemo.set(key, q = makeStretch(i, cold)); }
  return q;
}
function makeStretch(i, cold){
  const h = n => pxHash(i * 17.3 + n * 3.71 + S.mode.length * 5.9), at = i * HOLE_CELL + 170 + h(1) * 130;
  const rate = HOLE_RATE[PWS.at(S.mode, at).name] || 0; if (h(2) > rate * (cold ? 1.15 : 1)) return null;    /* frost opens the road up */
  const lone = h(3) < 0.25, n = lone ? 1 : 3 + Math.floor(h(4) * 4), lanes = lanesForMode(), clean = Math.floor(h(5) * lanes.length), holes = [], patches = [];
  const grid = ["city", "taxi", "delivery"].includes(S.mode);
  let d = at;
  for (let k = 0; k < n; k++){
    const g = m => h(10 + k * 9 + m), open = lanes.filter((l, j) => j !== clean), lane = open[Math.floor(g(0) * open.length)];
    const side = g(1) < 0.5 ? -1 : 1, deep = clamp(0.35 + 0.65 * g(2) * g(2) + (cold ? 0.08 : 0), 0, 1);
    const o = { id:i * 16 + k, dist:d, lat:lane + side * (0.10 + g(3) * 0.07), len:0.95 + deep * 0.65 + g(4) * 0.4, w:0.13 + deep * 0.07 + g(5) * 0.04, deep, seed:Math.floor(g(6) * 6) };
    const bend = nextBend(d), junction = grid && (((d - 150) % 180 + 180) % 180 < 12 || ((d - 150) % 180 + 180) % 180 > 166);
    if (!junction && !(bend && d > bend.start - 20 && d < bend.end + 5) && HOLE_RATE[PWS.at(S.mode, d).name]) holes.push(o);
    if (g(7) < 0.6) patches.push({ dist:d + 5 + g(8) * 4, lat:lanes[Math.floor(g(2) * lanes.length)] + (g(4) - 0.5) * 0.2, len:1.6 + g(5) * 2.6, w:0.24 + g(6) * 0.16 });
    d += 12 + g(8) * 13;
  }
  if (!holes.length) return null;
  return { at:holes[0].dist, end:holes[holes.length - 1].dist, sign:holes.length > 2 ? holes[0].dist - HOLE_SIGN : null, holes, patches };
}
function stretchesIn(a, b){
  const out = []; if (!holesHere()) return out;
  for (let i = Math.floor((a - 500) / HOLE_CELL); i <= Math.floor((b + HOLE_SIGN) / HOLE_CELL); i++){ const q = holeStretch(i); if (q && q.end > a - 6 && (q.sign || q.at) < b + 6 && !(S.fuelStationAt && GAS.MODES.includes(S.mode) && q.at - 30 < S.fuelStationAt && q.end + 30 > S.fuelStationAt)) out.push(q); }
  return out;
}
function holesIn(a, b){ const out = []; for (const q of stretchesIn(a, b)) for (const o of q.holes) if (o.dist > a && o.dist < b) out.push(o); return out; }
/* which wheel line goes through it: -1 far side, 1 near side, 0 none (between the wheels, or beside the car) */
function wheelIn(o, lat, room){ for (const s of [-1, 1]) if (Math.abs(o.lat - lat - s * WHEEL_LAT) < o.w / 2 + TREAD_LAT + (room || 0)) return s; return 0; }
/* how hard the edge hits, 0 to 1. Big soft wheels swallow it, a lowered stiff car does not */
function holeForce(o, v){
  const b = BODIES[S.bodyIdx] || BODIES[0], tall = clamp((b.h || 1) - 1, -0.2, 0.55), soft = 1 - tall * 0.75 + ((S.suspStiff || 0.5) - 0.5) * 0.24 + (0.5 - (S.suspHeight ?? 0.5)) * 0.2;
  return clamp(o.deep * v * v / (v * v + 220) * 1.35 * soft, 0, 1);
}
function hitHole(o, front, side){
  const v = Math.abs(S.speed), f = holeForce(o, v), wet = S.cond === "rain" || S.cond === "storm"; if (f < 0.04) return;
  /* the wheel drops in and the springs let the whole body bob; nothing bends */
  S.hopV += f * 0.62; S.pitchVel = clamp((S.pitchVel || 0) + (front ? -1 : 1) * f * 0.30, -0.35, 0.35);
  S.shake = Math.max(S.shake, f * 0.55); S.speed *= 1 - f * 0.022; S.latVel += side * f * 0.22; S.yawVel = (S.yawVel || 0) + side * f * 0.10;
  roadBurst({ dist:o.dist, lat:o.lat }, wet ? "#a9c2d2" : S.mode === "offroad" ? "#8a6f4e" : "#77787a", Math.round((wet ? 9 : 3) + f * 7));
  const big = f > 0.3; if (!(window.sfx && sfx("pothole", { gain:0.4 + f * 0.8, rate:1.12 - f * 0.2 }))){ thump(74 - f * 22, 0.12 + f * 0.30, 0.10 + f * 0.08); burst({ type:"lowpass", freq:620, freqEnd:160, gain:0.10 + f * 0.24, dur:0.09 }); if (f > 0.6) burst({ type:"bandpass", freq:1500, q:5, gain:0.10 * f, dur:0.10, delay:0.012 }); }
  if (wet) burst({ type:"bandpass", freq:1700, freqEnd:700, q:0.6, gain:0.06 + f * 0.08, dur:0.22 });
  if (!big || DBG.god) return;
  if (front) S.holeHits++;
  S.tireWear = Math.min(1, S.tireWear + (f - 0.2) * 0.022);
  let out = false; if (f > 0.55){ const was = Math.abs(S.align); S.align = clamp(S.align + side * (f - 0.45) * 0.16, -1, 1); out = Math.abs(S.align) > 0.12 && was <= 0.12; }
  if (f > 0.62){ CARS.hit("front"); S.damage = Math.min(100, S.damage + (f - 0.5) * 4 * (S.rollCage ? 0.8 : 1)); }
  if (S.flatTire) return;
  /* a burst tire belongs to the blowout code, which also tells the player; without it the deepest hits just flatten the tire */
  if (typeof window.tireHit === "function"){ if (window.tireHit(f, "pothole")) return; }
  else if (f > 0.86 && Math.random() < 0.10 + S.tireWear * 0.5){ S.flatTire = true; say("Pothole burst a tire! It pulls and slides until you fit a new one.", true); return; }
  if (out) say("Pothole bent the steering. The car pulls to one side until it's aligned.");
  else if (f > 0.5 && S.time - S.holeSaid > 6){ S.holeSaid = S.time; say(f > 0.75 ? "Pothole! That one hurt the wheel." : "Pothole! Slow down for these."); }
}
function holeStep(dt){
  /* the body on its springs after a hit, in metres, + is down */
  const st = clamp(S.suspStiff || 0.5, 0.05, 1), w = lerp(9.5, 15, st), z = lerp(0.20, 0.36, st);
  S.hopV += (-S.hop * w * w - S.hopV * 2 * z * w) * dt; S.hop = clamp(S.hop + S.hopV * dt, -0.05, 0.075);
  if (Math.abs(S.hop) < 0.0004 && Math.abs(S.hopV) < 0.004) S.hop = S.hopV = 0;
  if (!holesHere() || S.airborne || Math.abs(S.speed) < 1){ return; }
  const half = heroLenNow() * 0.30, near = holesIn(S.distance - half - 3, S.distance + half + 3), seen = S.holeSeen;
  for (const id in seen) if (!near.some(o => o.id === seen[id].id)) delete seen[id];
  for (const o of near) for (const front of [true, false]){
    const key = o.id + (front ? "f" : "r"); if (seen[key] || Math.abs(S.distance + (front ? half : -half) - o.dist) > o.len / 2) continue;
    const side = wheelIn(o, S.lat); if (!side) continue;
    seen[key] = o; hitHole(o, front, side);
  }
}
const eventsHoles = eventsStep;
eventsStep = function(dt){ eventsHoles(dt); holeStep(dt); };
const resetHoles = resetRoadLife;
resetRoadLife = function(){ resetHoles(); S.hop = S.hopV = 0; S.holeSeen = {}; S.holeSaid = -99; };

/* ---------------- the warning ----------------
   Cars and people come first. A hole is only announced while a wheel is
   really going to go through it, with the smallest move that avoids it. */
function holeScan(){
  const v = S.speed; if (v < 4 || S.airborne || !holesHere()) return null;
  const nose = S.distance + heroLenNow() / 2, all = holesIn(nose - 1, nose + Math.min(260, v * 7)).map(o => ({ o, gap:o.dist - o.len / 2 - nose, lat:o.lat, w:o.w, label:"Pothole", ttc:Math.max(0, o.dist - o.len / 2 - nose) / v }));
  const lead = S.lat + S.latVel * 0.06;
  /* a marker at the edge of the road for each, except one that would pass between the wheels */
  if (PX.tags) for (const h of all) if (h.ttc < 7 && h.gap < 170 && (Math.abs(h.lat - lead) > 0.42 || wheelIn(h.o, lead, 0.012))) PX.tags.push(h);
  const hit = all.find(h => h.gap > 1 && h.ttc < 4.2 && wheelIn(h.o, lead, 0.012) && holeForce(h.o, v) > 0.16);
  if (!hit){
    for (const q of stretchesIn(S.distance, S.distance + HOLE_SIGN + 5)) if (q.sign && v > 12 && S.distance > q.sign - 8 && S.distance < Math.min(q.sign + v * 2.4, q.at - v * 1.2)) return { level:1, label:"Rough road", gap:q.at - S.distance, dir:0, act:"Slow down", rough:true };
    return null;
  }
  const lanes = lanesForMode(), edge = lanes[lanes.length - 1] + 0.12, block = all.filter(h => h.ttc < hit.ttc + 1.3);
  const free = l => !block.some(h => wheelIn(h.o, l, 0.02)) && !S.traffic.some(t => Math.abs(t.lat - l) < 0.46 && t.dist > S.distance - 10 && t.dist - S.distance < 14 + Math.max(0, v - (t.speed || 0)) * 3.5);
  let dir = 0; for (let k = 1; k < 30 && !dir; k++) for (const s of [-1, 1]) if (!dir && Math.abs(S.lat + s * k * 0.05) <= edge && free(S.lat + s * k * 0.05)) dir = s;
  const f = holeForce(hit.o, v);
  return { level:hit.ttc < 1.2 && f > 0.7 ? 3 : hit.ttc < 2.2 && f > 0.4 ? 2 : 1, label:all.length > 2 && all[2].gap - hit.gap < 60 ? "Potholes" : "Pothole", gap:Math.max(0, hit.gap), ttc:hit.ttc, dir, lat:hit.lat, act:dir ? "" : "Slow down" };
}
const scanAhead = aheadScan;
aheadScan = function(){ const h = scanAhead(), p = holeScan(); return !p ? h : !h || h.level === 1 && p.level > 1 || h.level === 1 && !p.rough && p.ttc < h.ttc ? p : h; };
