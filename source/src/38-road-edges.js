/* ================================================================
   Road edges: how far the car can go to each side at a given place.
   They come from the same scenery that is painted there (PWS.at), so
   the railing you see is the railing you hit.
     far side  (left):  a railing, wall, hedge or shop front is solid
                        and leaves a shoulder; with nothing standing
                        there the car can drive out onto the dirt.
     near side (right): open ground, except over water and in a tunnel,
                        where a low wall runs along the shoulder.
   All numbers are in S.lat units (one lane is about 0.7).
   ================================================================ */
const ROAD_EDGE = 0.50;      /* tarmac beyond the middle of the outer lane (62 draws it) */
const RAIL_BACK = 0.36;      /* shoulder between the tarmac and the railing (61c draws it) */
const NEAR_WALL = 0.80;      /* foot of the low wall on the near side, from the tarmac edge (64 draws it) */
function tarmacEdge(){ const l = lanesForMode(); return l[l.length - 1] + ROAD_EDGE; }
function inTunnel(m){ return S.mode === "tunnel" && m >= 60 && ((m % 700) + 700) % 700 < 430; }
function nearWallAt(m){ return inTunnel(m) || !!PWS.at(S.mode, m).nearWall; }
function sideLimits(m){
  const e = tarmacEdge(), b = PWS.at(S.mode, m), tun = inTunnel(m), wall = nearWallAt(m);
  const farWall = tun || !!b.strip || !!b.lots;
  return { far:tun ? e - 0.04 : b.strip ? e + RAIL_BACK - 0.10 : b.lots ? e + 0.42 : e + 0.95, farWall,
           near:wall ? e + 0.32 : b.near.k === "pave" ? e + 1.25 : e + 1.65, nearWall:wall };
}
/* the limits here, already closing in a little before a railing starts, so
   a car out on the grass is led back instead of ending up behind it.
   Scenery and tunnels change on whole 10 m steps, so each step is one entry. */
const EDGE_STEP = 10, edgeMemo = new Map();
let edgeFor = "", edgeW = 0, edgeAt = 0;
function limitsAt(k){
  const w = tarmacEdge(), at = S.distance || 0; if (edgeFor !== S.mode || edgeW !== w || at < edgeAt - 40 || at > edgeAt + 400){ edgeMemo.clear(); edgeFor = S.mode; edgeW = w; } edgeAt = at;
  const key = S.mode + k; let q = edgeMemo.get(key);
  if (!q){ if (edgeMemo.size > 400) edgeMemo.clear(); edgeMemo.set(key, q = sideLimits((k + 0.5) * EDGE_STEP)); }
  return q;
}
function roadSides(dist){
  const half = heroLenNow() / 2, k0 = Math.floor(dist / EDGE_STEP), r = Object.assign({}, limitsAt(k0));
  for (let k = k0 - 7; k <= k0 + 7; k++){
    if (k === k0) continue;
    const q = limitsAt(k), away = k > k0 ? k * EDGE_STEP - dist : dist - (k + 1) * EDGE_STEP, gap = Math.max(0, away - half - 1) * 0.03;
    if (q.farWall && q.far + gap < r.far){ r.far = q.far + gap; r.farWall = true; r.farSoon = gap > 0; }
    if (q.nearWall && q.near + gap < r.near){ r.near = q.near + gap; r.nearWall = true; r.nearSoon = gap > 0; }
  }
  return r;
}
/* called once per physics step, after the car has moved sideways */
function holdRoadEdges(dt){
  const R = roadSides(S.distance), side = S.lat < 0 ? -1 : 1, at = side < 0 ? R.far : R.near, wall = side < 0 ? R.farWall : R.nearWall, soon = side < 0 ? R.farSoon : R.nearSoon;
  const over = side * S.lat - at, v = Math.abs(S.speed);
  S.onRail = 0;
  /* somebody stands at the curb there and waits for you: you stop beside them, never on them */
  if (S.mode === "taxi" && S.lat > 0.95 && Math.abs(S.distance - S.taxiDist) < heroLenNow() / 2 + 1.5){ S.lat -= Math.min(S.lat - 0.95, 3 * dt); S.latVel = Math.min(0, S.latVel); }
  if (over <= 0) return;
  if (!wall){                                     /* open ground: it gets softer and pushes back, no hard stop */
    S.latVel -= side * over * 72 * dt; S.latVel *= Math.exp(-dt * 3.5);
    if (over > 0.38){ S.lat = side * (at + 0.38); S.latVel *= 0.35; }
    return;
  }
  const out = side * S.latVel;
  S.lat -= side * Math.min(over, 3 * dt);         /* never through: 3 a second is faster than any car slides sideways */
  if (soon){ if (out > 0) S.latVel *= Math.exp(-dt * 12); return; }     /* a railing is coming up: led back onto the shoulder, nothing hit */
  if (out <= 0) return;
  S.onRail = side; S.latVel = out > 1.1 ? -side * out * 0.30 : 0;
  if (Math.sign(S.yaw) === side) S.yaw *= Math.exp(-dt * 9);
  if (v < 2) return;
  S.speed -= Math.sign(S.speed) * dt * Math.min(3.2, v * 0.4); S.shake = Math.max(S.shake, 0.20);
  if (Math.random() < dt * 34) railSpark(side);
  if (out > 1.1 && S.time - (S.railHitAt ?? -9) > 0.7 && S.time - (S.bendHitAt ?? -9) > 1.6){
    S.railHitAt = S.time;
    const dmg = clamp((out - 0.7) * 1.1 * clamp(v / 25, 0.25, 1.4), 0.3, 7) * (S.rollCage ? 0.72 : 1);
    if (!DBG.god){ CARS.hit("side"); S.damage = Math.min(100, S.damage + dmg); if (typeof onCrash === "function") onCrash(clamp(out * 2, 1.5, 12), true); }
    S.speed *= 1 - clamp(out * 0.022, 0.02, 0.13); S.shake = Math.max(S.shake, clamp(0.25 + out * 0.08, 0.3, 0.8));
    audioClunk(clamp(0.7 + out * 0.10, 0.8, 1.4), "scrape");
    for (let i = 0; i < 8; i++) railSpark(side);
  }
}
/* sparks where the bodywork rubs, drawn with the other particles (S.railSparks, 65) */
function railSpark(side){
  const L = S.railSparks || (S.railSparks = []); if (L.length > 40) L.shift();
  L.push({ at:S.distance + (Math.random() - 0.4) * heroLenNow() * 0.8, side, lat:S.lat, h:3 + Math.random() * 8, vx:-Math.random() * 7, vy:12 + Math.random() * 26, t:0, life:0.25 + Math.random() * 0.3 });
}
