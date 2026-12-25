
/* ================================================================
   ROADS: Road Trip (one drive over changing roads), speed bumps,
   potholes, rough patches and bent rims.
   Load after the whole game. One global: window.LP_ROADS.
   ================================================================ */
(function(){
"use strict";
if (window.LP_ROADS || typeof PWS === "undefined" || typeof physics !== "function") return;
const KEY = "carsim.roads.v1", SLOT = 20, RING = 320, TAPER = 34, NL = { 2:[-0.36, 0.36], 3:[-0.66, 0, 0.66], 4:[-1.08, -0.36, 0.36, 1.08] };
const T = {                                  /* values to tune */
  bumpSafe:6.7, holeSafe:9, bumpCost:3.2, holeCost:2.4, bendAt:0.55, look:300
};
const R = window.LP_ROADS = { on:false, seed:1, segs:[], T, rim:{}, queue:null, version:1 };   /* queue: road kinds to use next, for testing */
const H = PWS.H, PW = PWS.PW, cl = (v, a, b) => v < a ? a : v > b ? b : v, sm = t => t * t * (3 - 2 * t);
const $id = id => document.getElementById(id);

/* ================= THE KINDS OF ROAD =================
   mode = the place whose rules apply (traffic, lights, police, sound, grip) */
const KIND = {
  highway:{ name:"Highway",       mode:"highway",  lanes:4, flow:27, cars:11, bound:1.62, len:[1100,1700], sign:"HIGHWAY 9",   mph:70, kmh:110, biomes:["hwOpen","hwWoods","hwRiver","hwIndus"],          hint:"Highway. Four lanes, open it up." },
  country:{ name:"Country road",  mode:"drive",    lanes:3, flow:18, cars:6,  bound:1.75, len:[700,1050],  sign:"OAKLEY",      mph:55, kmh:90,  biomes:["farm","pasture","woods","lake","moor","vine"],     hint:"Country road. Watch for potholes." },
  village:{ name:"Village",       mode:"drive",    lanes:2, flow:9.5,cars:3,  bound:1.22, len:[420,560],   sign:"FERNHAM",     mph:25, kmh:40,  biomes:["hamlet","suburb"],                                hint:"Village. Tight road, speed bumps." },
  city:   { name:"City",          mode:"city",     lanes:3, flow:14, cars:8,  bound:1.75, len:[500,900],   sign:"DOWNTOWN",    mph:35, kmh:60,  biomes:["street","office","parkway"],                      hint:"City. Lights, people and parked cars." },
  dirt:   { name:"Dirt road",     mode:"offroad",  lanes:2, flow:11, cars:2,  bound:1.22, len:[560,860],   sign:"DIRT ROAD",   mph:35, kmh:55,  biomes:["trail","quarry","heathdirt"],                     hint:"Dirt road. Less grip, brake early." },
  mountain:{name:"Mountain pass", mode:"mountain", lanes:3, flow:12, cars:4,  bound:1.35, len:[760,1050],  sign:"PASS 1480",   mph:40, kmh:60,  biomes:["valley","cliff","alpine","pinewood"],             hint:"Mountain pass. Brake before the bends." },
  coast:  { name:"Coast road",    mode:"coast",    lanes:3, flow:15, cars:5,  bound:1.75, len:[650,950],   sign:"BEACH",       mph:45, kmh:70,  biomes:["beach","headland","marina"],                      hint:"Coast road. People cross to the beach." },
  /* the new places (97e0). They wait until their pictures are ready */
  scraprow:{ name:"Scrap Row",    mode:"drive",    lanes:3, flow:13, cars:4,  bound:1.75, len:[620,900],   sign:"SCRAP ROW",   mph:35, kmh:60,  biomes:["shops","scrap"],     hint:"Scrap Row. Tire shops, diners and the wrecking yard.", x:1 },
  oldtown:{ name:"Old Town",      mode:"drive",    lanes:2, flow:8.5,cars:3,  bound:1.22, len:[420,600],   sign:"OLD TOWN",    mph:20, kmh:30,  biomes:["oldtown"],           hint:"Old Town. Narrow, cobbled, speed bumps.", x:1 },
  refinery:{ name:"Refinery",     mode:"highway",  lanes:4, flow:25, cars:8,  bound:1.62, len:[800,1200],  sign:"REFINERY",    mph:65, kmh:100, biomes:["refinery","hwIndus","refinery"], hint:"Past the refinery. Watch the flames.", x:1 },
  gorge:  { name:"Gorge Bridge",  mode:"highway",  lanes:3, flow:21, cars:5,  bound:1.62, len:[600,820],   sign:"GORGE BRIDGE",mph:55, kmh:90,  biomes:["gorge"],             hint:"The Gorge Bridge. The wind pushes you here.", x:1, wind:.20 },
  redwood:{ name:"Redwoods",      mode:"drive",    lanes:2, flow:11, cars:2,  bound:1.22, len:[560,860],   sign:"BIG TREES",   mph:35, kmh:55,  biomes:["redwood"],           hint:"The redwoods. A tight road between giants.", x:1 },
  snowpass:{name:"Snow Pass",     mode:"mountain", lanes:3, flow:11, cars:3,  bound:1.35, len:[760,1000],  sign:"SNOW PASS",   mph:35, kmh:55,  biomes:["snowpass"],          hint:"Snow Pass. Packed snow, brake gently.", x:1, grip:.72 },
  windcoast:{name:"Windy Coast",  mode:"coast",    lanes:3, flow:16, cars:4,  bound:1.75, len:[700,980],   sign:"WINDY POINT", mph:50, kmh:80,  biomes:["windcoast"],         hint:"Windy Coast. Hold the wheel in the gusts.", x:1, wind:.34 },
  desert: { name:"Desert road",   mode:"desert",   lanes:3, flow:20, cars:3,  bound:1.75, len:[800,1200],  sign:"MESA 40",     mph:60, kmh:100, biomes:["mesa","dunes","canyon"],                          hint:"Desert road. Long and hot." }
};
for (const k in KIND) KIND[k].id = k;
const NEXT = { highway:["dirt","city","country","coast","desert","mountain"], country:["village","dirt","highway","city"], village:["country","dirt","mountain","coast"], city:["highway","coast","country","dirt"],
  dirt:["city","country","village","highway","mountain"], mountain:["village","country","coast","dirt"], coast:["city","village","highway"], desert:["highway","dirt","country","gorge","refinery"],
  scraprow:["highway","city","refinery","dirt","oldtown"], oldtown:["country","windcoast","coast","redwood","scraprow"], refinery:["scraprow","city","desert","gorge"], gorge:["redwood","mountain","desert","highway"], redwood:["snowpass","country","gorge","village"], snowpass:["mountain","redwood","village"], windcoast:["oldtown","country","village","highway"] };
NEXT.highway.push("refinery", "gorge", "scraprow", "scraprow"); NEXT.city.push("scraprow", "oldtown"); NEXT.coast.push("windcoast", "oldtown"); NEXT.mountain.push("snowpass", "redwood", "gorge"); NEXT.country.push("oldtown", "redwood", "windcoast"); NEXT.village.push("windcoast", "redwood"); NEXT.dirt.push("scraprow", "redwood");
const PIX = () => !window.PLACES_KIT || PLACES_KIT.ready();

/* ================= THE PLAN: which road is where ================= */
let segs = R.segs, si = 0, TH = null, biomes = null, slotDone = -1, rnd01 = null, last = "";
function rngFrom(seed){ let i = 0; return () => H(seed, ++i); }
/* road works and exits the game draws at fixed places must not sit on a change of road */
function clash(at, a, b){
  const near = (step, off) => { const r = (((at - off) % step) + step) % step; return r < 75 || r > step - 75; };
  const fast = a.mode === "highway" || b.mode === "highway", works = m => m === "highway" || m === "drive" || m === "city";
  return fast && near(650, 420) || (works(a.mode) || works(b.mode)) && near(520, 300);
}
function coldPlace(){ return S.season === "winter" || S.cond === "snow"; }
function addSeg(){
  const p = segs[segs.length - 1], from = p ? p.to : 0, n = segs.length ? segs[segs.length - 1].no + 1 : 0;
  let kind = p ? p.next : R.first && (!KIND[R.first].x || PIX()) ? R.first : "highway", k = KIND[kind];
  /* the first drive always shows the idea: highway, dirt road, city */
  let next = R.queue && R.queue[n] ? R.queue[n] : n === 0 && !R.first ? PIX() ? "scraprow" : "dirt" : "";
  if (next && KIND[next].x && !PIX()) next = "";
  if (!next){ const list = NEXT[kind].filter(x => x !== last && !(x === "desert" && coldPlace()) && (!KIND[x].x || PIX())), seen = {}; for (const s of segs.slice(-5)) seen[s.kind.id] = 1;
    const fresh = list.filter(x => !seen[x]), pool = fresh.length ? fresh : list; next = pool[Math.floor(rnd01() * pool.length)]; }
  const nk = KIND[next]; let want = from + k.len[0] + rnd01() * (k.len[1] - k.len[0]), to = 0;
  for (let i = 0; i < 60 && !to; i++){
    let at;
    if (kind === "city") at = (Math.ceil(want / 180) + i) * 180;                /* 30 m past a junction */
    else if (next === "city") at = (Math.ceil(want / 180) + i) * 180 + 40;      /* 110 m before one */
    else at = (Math.ceil(want / SLOT) + i) * SLOT;
    if (!clash(at, k, nk)) to = at;
  }
  if (!to) to = Math.ceil(want / 180) * 180 + (next === "city" && kind !== "city" ? 40 : 0);
  /* scenery inside the stretch changes now and then too */
  const list = k.biomes.slice(), parts = []; let at = from, i = Math.floor(rnd01() * list.length);
  while (at < to){ parts.push({ from:at, b:list[i % list.length] }); i++; at += Math.round((260 + rnd01() * 160) / SLOT) * SLOT; if (to - at < 140) break; }
  if (kind === "highway" && next === "city" && parts.length > 1) parts[parts.length - 1].b = "hwCity";
  segs.push({ no:n, kind:k, from, to, next, parts, lanes:k.lanes, e0:p ? 1 : 0, sg:null }); last = kind;
}
const slotOf = s => (s + Math.floor(s / RING)) % RING;                          /* same sum as the scenery engine */
function partAt(s, m){ let b = s.parts[0]; for (const q of s.parts) if (q.from <= m) b = q; return b.b; }
function ensurePlan(d){
  while (!segs.length || segs[segs.length - 1].to < d + (R.id ? 9500 : 3500)) addSeg();
  while (segs.length > 3 && segs[0].to < d - 1400){ segs.shift(); si = Math.max(0, si - 1); }
  const want = Math.floor((d + 3440) / SLOT);
  for (let s = slotDone + 1; s <= want; s++){
    const seg = segAt((s + 0.5) * SLOT), nm = partAt(seg, (s + 0.5) * SLOT); let b = plain(nm, seg);
    TH.lmGap++;
    if (TH.lmGap > 7 && b.src.lm && (s + 0.5) * SLOT - seg.from > 40 && seg.to - (s + 0.5) * SLOT > 50){
      const i0 = H(s * 14, 77) * 2 | 0, i1 = H((s * 2 + 1) * 7, 77) * 2 | 0;
      if (i0 !== i1){ const lm = [BLANK, BLANK]; lm[i0] = b.src.lm[H(s, 501) * b.src.lm.length | 0]; b = Object.assign({}, b, { lm }); TH.lmGap = 0; } }
    TH.b[slotOf(s)] = b;
  }
  if (want > slotDone) slotDone = want;
}
function segAt(d){
  if (!segs.length) return null;
  if (si >= segs.length) si = segs.length - 1;
  while (si > 0 && d < segs[si].from) si--;
  while (si < segs.length - 1 && d >= segs[si].to) si++;
  return segs[si];
}
/* a landmark that shows nothing, for the second half of a slot */
const BLANK = { id:PW.defs++, n:1, anim:null, b:() => { const cv = document.createElement("canvas"); cv.width = cv.height = 2; return { cv, g:cv.getContext("2d"), w:2, h:2, ax:1, ay:1, d:null, im:null, use:0 }; } };
function getBiomes(){
  if (biomes) return biomes; const keep = PW.envs.splice(0), m = S.mode; biomes = {};
  const V = { VW:300, VH:200, H0:80, Y0:130, ppm:12, zoom:1, lanes:NL[3], lanePx:20, topOff:24, botOff:24, hilly:false };
  for (const q of ["drive","freeroam","city","rushhour","highway","mountain","coast","desert","offroad"]){ S.mode = q; try{ for (const b of env0("day", V, q).th.b) if (!biomes[b.name]) biomes[b.name] = b; }catch(e){} PW.envs.length = 0; }
  S.mode = m; PW.envs.push(...keep); return biomes;
}
function plain(name, seg){
  const key = name + seg.lanes; let b = TH.made[key]; if (b) return b;
  const src = getBiomes()[name] || PWS.kit.PB[name] || getBiomes().farm; b = TH.made[key] = Object.assign({}, src, { lm:null, src, tl:seg.lanes }); return b;
}
function newPlan(){
  R.seed = 1 + Math.floor(Math.random() * 60000); rnd01 = rngFrom(R.seed); segs.length = 0; si = 0; slotDone = -1; last = "";
  for (let i = PW.envs.length - 1; i >= 0; i--) if (PW.envs[i].th === TH && TH) PW.envs.splice(i, 1);
  if (PW.cur && PW.cur.th === TH) PW.cur = null; if (PW.prev && PW.prev.th === TH) PW.prev = null;
  TH = { hd:1, len:SLOT, b:[], made:{}, lmGap:0, roads:1 };
  while (!segs.length || segs[segs.length - 1].to < 3500) addSeg();
  const b0 = plain(segs[0].parts[0].b, segs[0]); for (let i = 0; i < RING; i++) TH.b.push(b0);
  ensurePlan(0); cellNow = null; warm = null;
}

/* ================= ROAD SHAPE: lanes, hills, curves, bends ================= */
let laneSet = 0;
const lanes0 = lanesForMode; lanesForMode = function(){ return R.on ? NL[laneSet || segAt(S.distance).lanes] : lanes0(); };
const bound0 = latBoundForMode; latBoundForMode = function(){ return R.on ? segAt(S.distance).kind.bound : bound0(); };
/* 0 at the ends of a stretch, 1 inside, so one road runs into the next with no step */
const ends = (s, d, w) => sm(cl(Math.min(s.no ? d - s.from : 1e9, s.to - d) / w, 0, 1));
const HILL = { highway:d => Math.sin(d * 0.006) * 1.6, country:d => Math.sin(d * 0.011) * 1.5 + Math.sin(d * 0.004) * 1.6, dirt:d => Math.sin(d * 0.05) * 0.55 + Math.sin(d * 0.014) * 1.5, mountain:d => Math.sin(d * 0.012) * 6 + Math.sin(d * 0.0035) * 9, coast:d => Math.sin(d * 0.007) * 0.9, windcoast:d => Math.sin(d * 0.009) * 2.4 + Math.sin(d * 0.004) * 1.5, redwood:d => Math.sin(d * 0.011) * 2.6 + Math.sin(d * 0.03) * .4, snowpass:d => Math.sin(d * 0.011) * 5 + Math.sin(d * 0.004) * 7, oldtown:d => Math.sin(d * 0.008) * 1.2, desert:d => Math.sin(d * 0.007) * 2 };
const elev0 = pxElev; pxElev = function(d){ if (!R.on) return elev0(d); const s = segAt(d), f = s && HILL[s.kind.id]; if (!f) return 0; const e = ends(s, d - 0, 150); return e ? f(d) * e : 0; };
const grade0 = gradeAccel; gradeAccel = function(){ if (!R.on) return grade0(); return S.airborne ? 0 : 9.81 * Math.sin(Math.atan((pxElev(S.distance + 2) - pxElev(S.distance - 2)) / 4)); };
const BEND = { highway:d => Math.sin(d * 0.0007) * 0.55, mountain:d => Math.sin(d * 0.0042) * 2.6, dirt:d => Math.sin(d * 0.003) * 1.5, coast:d => Math.sin(d * 0.0013) * 1.1, windcoast:d => Math.sin(d * 0.0026) * 1.4, redwood:d => Math.sin(d * 0.0045) * 2.1, snowpass:d => Math.sin(d * 0.0042) * 2.4, gorge:() => 0, refinery:d => Math.sin(d * 0.0007) * .5, oldtown:() => 0 };
const curve0 = curveAt; curveAt = function(d){ if (!R.on) return curve0(d); const s = segAt(d); return s ? (BEND[s.kind.id] || (q => Math.sin(q * 0.0016) * 1.55))(d) * ends(s, d, 160) : 0; };
/* mountain bends live inside their own stretch */
const nb0 = nextBend; nextBend = function(d){
  if (!R.on) return nb0(d); const s = segAt(d); if (!s || s.kind.id !== "mountain" && s.kind.id !== "snowpass") return null;
  for (let i = Math.max(0, Math.floor((d - s.from) / 235)); ; i++){
    const h = H(i * 53 + s.no, R.seed + 3), K = BEND_KINDS[i === 0 ? 0 : h < 0.45 ? 0 : h < 0.85 ? 1 : 2], a = s.from + i * 235 + 90 + H(i + s.no * 31, 9) * 30, e = a + K.len;
    if (e > s.to - 90) return null; if (d < e) return { start:a, end:e, dir:H(i * 7 + s.no, R.seed) < 0.5 ? -1 : 1, safe:K.safe, name:K.name };
  }
};
/* city lights and parked cars only where the city is */
const inCity = d => { const s = segAt(d); return !!s && s.kind.id === "city"; };
const cld0 = cityLightDist; cityLightDist = function(i){ const d = cld0(i); return !R.on || d > -1e6 && d < 1e8 && inCity(d) ? d : 1e9; };
const park0 = parkedSlot; parkedSlot = function(i){ const p = park0(i); if (!p || !R.on) return p; const s = segAt(p.dist); return s.kind.id === "city" && p.dist > s.from + 50 && p.dist < s.to - 50 ? p : null; };

/* ================= TRAFFIC ================= */
const want0 = trafficWanted; trafficWanted = function(){ return R.on ? Math.round(segAt(S.distance).kind.cars * DBG.traffic) : want0(); };
const spawn0 = spawnTraffic; spawnTraffic = function(over){
  if (!R.on) return spawn0(over);
  const rel = over !== undefined ? over : 190 + Math.random() * 85, at = S.distance + rel, s = segAt(at); if (at - s.from < 20 && s.no || s.to - at < 40) return;
  const m = S.mode, n = S.traffic.length; S.mode = s.kind.mode; laneSet = s.lanes; try{ spawn0(rel); } finally { S.mode = m; laneSet = 0; }
  if (S.traffic.length > n) settle(S.traffic[S.traffic.length - 1], s, true);
};
const nearest = (L, l) => { let b = 0; for (let i = 1; i < L.length; i++) if (Math.abs(L[i] - l) < Math.abs(L[b] - l)) b = i; return b; };
function settle(c, s, fresh){                   /* give a car the lanes and pace of the road it is about to be on */
  const L = NL[s.lanes], P = TRAFFIC_PERS[c.pers] || TRAFFIC_PERS.normal; c._rl = s.lanes; c._rk = s.kind.id;
  c.cruise = s.kind.flow * (0.92 + (c.phase || 0) * 0.018) * (s.lanes === 4 ? [1.10, 1, 0.86, 0.72][c.laneIdx] || 0.9 : 1 - (c.laneIdx || 0) * 0.07) * P.speed;
  if (fresh){ c.speed = c.cruise * 0.95; return; }
  const i = nearest(L, c.lat); c.laneIdx = i; if (Math.abs(L[i] - c.lat) > 0.01){ c.targetLat = L[i]; c.fromLat = c.lat; c.pendingLat = undefined; c.signalTimer = 0; c.signal = Math.sign(L[i] - c.lat); } else c.targetLat = L[i];
}
/* put an object that was placed for this road into the lanes of the road it stands on */
function toLanes(lat, A, B){ if (A === B || Math.abs(lat) > 1.3) return lat; const i = nearest(A, lat), j = Math.round(i / (A.length - 1) * (B.length - 1)); return cl(B[j] + (lat - A[i]) * 0.8, -1.3, 1.3); }
function thingsStep(){
  const A = NL[segAt(S.distance).lanes];
  for (const t of S.things){ if (t._rl) continue; t._rl = 1; const s = segAt(t.dist), B = NL[s.lanes]; if (A === B) continue;
    const was = t.lat; t.lat = toLanes(t.lat, A, B);
    if ((t.kind === "block" || t.kind === "spikes") && S.blockGap !== undefined && Math.abs(t.lat - toLanes(S.blockGap, A, B)) < 0.2) t.gone = t.hit = true;      /* always leave the gap open */
    else if (was !== t.lat && t.solid && t.kind !== "cone") for (const o of S.things) if (o !== t && o._rl && !o.gone && o.kind === t.kind && Math.abs(o.dist - t.dist) < 3 && Math.abs(o.lat - t.lat) < 0.2){ t.gone = t.hit = true; break; }
    if (B.length === 2 && t.solid && !t.gone && !t.walk && t.kind !== "cone") for (const o of S.things) if (o !== t && o._rl && o.solid && !o.gone && !o.walk && o.kind !== "cone" && Math.abs(o.dist - t.dist) < 9 && Math.abs(o.lat - t.lat) > 0.3){ t.gone = t.hit = true; break; } }     /* a tight road always keeps one lane free */
  if (S.rival && S.rival._rl !== segAt(S.rival.dist + 40).lanes){ const s = segAt(S.rival.dist + 40); if (S.rival._rl) S.rival.to = NL[s.lanes][nearest(NL[s.lanes], S.rival.lat)]; S.rival._rl = s.lanes; }
}
/* gas, cameras and toll booths stand on roads that have them, away from the changes */
function stationStep(){
  const fix = (key, ok, ahead) => { const at = S[key]; if (!at || at - S.distance < ahead) return; const good = d => { const s = segAt(d); return ok(s.kind.id) && d - s.from > 110 && s.to - d > 130; }; if (good(at)) return;
    for (let d = at; d < S.distance + 3300; d += 60) if (good(d)){ S[key] = d; return; } S[key] = S.distance + 3300; };
  fix("fuelStationAt", k => k === "highway" || k === "country" || k === "coast", 120); fix("cameraAt", k => k === "highway" || k === "city", 120); fix("tollAt", k => k === "highway", 140); segAt(S.distance);
}

/* ================= DRIVING FROM ROAD TO ROAD ================= */
let slow = 0, said = -1;
function enter(s, quiet){ S.mode = s.kind.mode; if (S.peds) S.peds = S.peds.filter(p => p.dist > S.distance - 2 || /city|coast/.test(s.kind.id)); if (!quiet) say(s.kind.hint, true); updateObjective(true); }
function tripStep(dt){
  const s = segAt(S.distance), v = Math.abs(S.speed);
  if (S.mode !== s.kind.mode || R.at !== s.no){ const quiet = R.at === undefined; R.at = s.no; enter(s, quiet); }
  slow -= dt;
  if (slow <= 0){ slow = 0.1; ensurePlan(S.distance); segAt(S.distance); thingsStep(); stationStep();
    const sel = $id("modeSelect"); if (sel && sel.value !== (R.id || "trip")) sel.value = R.id || "trip";
    if (S.peds) for (let i = S.peds.length - 1; i >= 0; i--){ const p = S.peds[i], q = segAt(p.dist); if (p.dist < S.distance - 14 || !/city|coast/.test(q.kind.id) || q.to - p.dist < 25 || p.dist - q.from < 25 && q.no) S.peds.splice(i, 1); }
    for (const c of S.traffic){ const q = segAt(c.dist + Math.min(75, 18 + c.speed * 2)); if (c._rk !== q.kind.id) settle(c, q); if (c._rl !== s.lanes){ c.changeTimer = Math.max(c.changeTimer, 1.5); c.taxiTimer = Math.max(c.taxiTimer || 0, 5); } }
    /* two cars squeezing into one lane: the one behind lets the other in */
    for (const a of S.traffic) for (const b of S.traffic) if (a !== b && a.dist <= b.dist && b.dist - a.dist < 9 + a.len * 0.5 && Math.abs(a.targetLat - b.targetLat) < 0.2 && (Math.abs(a.targetLat - a.lat) > 0.03 || Math.abs(b.targetLat - b.lat) > 0.03)) a.speed = Math.max(3, a.speed - 0.7);
    segAt(S.distance);
    if (said !== s.no && s.to - S.distance < 330 && v > 4){ said = s.no; const n = KIND[s.next]; say((s.kind.id === "highway" ? "Exit ahead: " : "Ahead: ") + n.name.toLowerCase() + (n.lanes < s.lanes ? ". The road gets narrower." : "."), true); }
  }
  /* lanes that end lead you in, so nobody drives into the verge by surprise */
  const n = s.next && KIND[s.next]; if (n && n.lanes < s.lanes && v > 3){ const g = s.to - S.distance, edge = NL[n.lanes][n.lanes - 1] + 0.12; if (g < 80 && Math.abs(S.lat) > edge) S.lat -= Math.sign(S.lat) * Math.min(Math.abs(S.lat) - edge, dt * v / 62); }
}
/* gusts on the bridge and on the cliffs: tall, light cars feel them most */
R.gust = 0; function windStep(dt){ const s = segAt(S.distance), w = s.kind.wind || 0, t = S.time || 0; let g = 0; if (w && !S.airborne){ const a = Math.sin(t * .53) + Math.sin(t * .31 + 2) * .8, k = cl((a - .75) * 1.6, 0, 1); g = (Math.sin(t * .11) > 0 ? 1 : -1) * k * w; const b = bodyDef(), tall = cl((b.h || 1) * 1400 / (b.massKg || 1400), .5, 1.9); S.lat = cl(S.lat + g * tall * dt * cl(Math.abs(S.speed) / 22, 0, 1.2), -s.kind.bound, s.kind.bound); if (k > .5 && !R.gusty && Math.abs(S.speed) > 9){ R.gusty = 1; if (window.sfx) sfx("gust", { pan:-Math.sign(g) * .5 }); } if (k < .1) R.gusty = 0; } R.gust = g; if (window.MY_SOUNDS) MY_SOUNDS.road(s.kind.id, partAt(s, S.distance), Math.abs(g) / .34); }
/* the soft edge of a tight road */
function vergeStep(dt){
  const s = segAt(S.distance); if (s.lanes !== 2 || S.airborne) return; const v = Math.abs(S.speed), o = Math.abs(S.lat) - 0.90; if (o <= 0 || v < 4) return;
  if (s.kind.id !== "dirt" && Math.abs(S.lat) < 1.18) S.speed -= Math.sign(S.speed) * dt * 2.4; else S.speed -= Math.sign(S.speed) * dt * 1.6;
  S.offroad = true; S.shake = Math.max(S.shake, 0.24);
}

/* ================= SPEED BUMPS, POTHOLES, ROUGH PATCHES =================
   The road is cut into 40 m cells; what lies in a cell never changes. */
const CELL = 40; let cellNow = null, feats = [], hop = { y:0, v:0 }, prevD = null;
const RULE = {                              /* chance per cell. The game has its own potholes (36c), so none here */
  village:{ bumps:1, rough:0 }, oldtown:{ bumps:1, rough:0 }, scraprow:{ rough:.05 }, city:{ cityBumps:.36, rough:0 }, country:{ rough:.06 }, dirt:{ rough:.24, dirt:1 }, mountain:{ rough:0 }, coast:{ rough:0 }, desert:{ rough:.05 }, highway:null };
function ruleAt(d){                         /* -> [rule, lanes, clear metres to the ends] */
  if (d < 130 || S.career_run) return null;
  if (!R.on) return null; { const s = segAt(d), r = RULE[s.kind.id]; return r ? { r, lanes:s.lanes, from:s.from, to:s.to, trip:1 } : null; }
  const m = S.mode;
  if (m === "city" || m === "taxi" || m === "delivery") return { r:RULE.city, lanes:3, from:0, to:1e9 };
  if (m === "offroad") return { r:RULE.dirt, lanes:3, from:0, to:1e9 };
  if (m === "drive"){ const s = Math.floor(d / 420), i = (s + Math.floor(s / 6)) % 6, a = s * 420; return i === 4 ? { r:RULE.village, lanes:3, from:a, to:a + 420 } : i ? { r:RULE.country, lanes:3, from:a, to:a + 420 } : null; }
  return null;
}
function cellOf(i){
  const a = i * CELL, q = ruleAt(a + CELL / 2), out = []; if (!q || a < q.from + 45 || a + CELL > q.to - 55) return out;
  const r = q.r, sd = (R.on ? R.seed : 5) + 11, h = n => H(i * 13 + n, sd), L = NL[q.lanes]; let at = 0;
  if (r.bumps && i % 3 === 1) at = a + 20;
  if (r.cityBumps){ const k = Math.ceil((a - 60) / 180) * 180 + 60; if (k < a + CELL && H(k, sd) < r.cityBumps) at = k; if (Math.abs((((a + 20 - 150) % 180) + 180) % 180 - 90) > 62) return out; }     /* nothing at the junctions */
  if (at){ out.push({ k:"bump", at, lat:0, w:9, len:1.5, v:0 }); return out; }
  if (h(1) < r.rough){ out.push({ k:"rough", at:a + 12 + h(2) * 8, lat:0, w:9, len:12, v:i & 1, dirt:r.dirt }); return out; }
  if (h(3) < r.hole) for (let n = 0; n < (r.dirt && h(4) < .45 ? 2 : 1); n++){ const l = L[h(5 + n * 7) * L.length | 0];
    out.push({ k:"hole", at:a + 5 + h(6 + n * 7) * 14 + n * 17, lat:l + (h(7 + n * 7) < .5 ? -.13 : .13), w:.15, len:1.1 + h(8 + n * 7) * .5, deep:.6 + h(9 + n * 7) * .4, v:(i + n) & 3, dirt:r.dirt }); }
  return out;
}
function scanCells(){
  const c = Math.floor(S.distance / CELL), key = (R.on ? "t" + R.seed : S.mode) + (S.career_run ? "c" : "") + c; if (key === cellNow) return; cellNow = key; const old = new Map(feats.map(f => [f.k + f.at, f])); feats = [];
  for (let i = c - 2; i <= c + 8; i++) for (const f of cellOf(i)) feats.push(old.get(f.k + f.at) || f);
  /* a warning sign before the first bump of a row */
  for (const f of feats) if (f.k === "bump" && f.sign === undefined) f.sign = !cellOf(Math.floor(f.at / CELL) - 3).some(g => g.k === "bump") ? f.at - 42 : 0;
  if (R.on) segAt(S.distance);
}
/* random events: they run by themselves on every stretch whose place has them; the dirt road gets the ones that fit there.
   Their potholes and mine never share a piece of road: mine step aside. */
const DIRT_EV = ["deer","cow","sheep","broken","spill","rockslide"];
const ev0 = eventsStep; eventsStep = function(dt){
  ev0(dt); if (!R.on || S.mode !== "offroad" || !S.eventsOn || S.evt || S.chase || S.career_run || S.speed < 6) return;
  S.evtT -= dt; if (S.evtT > 0) return; S.evtT = 20; const list = DIRT_EV.filter(k => k !== S.evtLast && ROAD_EVENTS.some(e => e.kind === k)), s = segAt(S.distance); if (!list.length || s.to - S.distance < 420) return;
  const m = S.mode; S.mode = "drive"; try{ startEvent(pickOf(list)); } finally { S.mode = m; }
};
let yieldT = 0;
function yieldStep(dt){
  yieldT -= dt; if (yieldT > 0) return; yieldT = 0.2; const others = S.things.filter(t => !t.gone && (t.lp === "hole" || t.kind === "pothole" || t.kind === "crater" || t.lp === "crater"));
  for (const f of feats) if (f.k !== "bump") f.off = others.some(t => t.dist > f.at - 32 && t.dist < f.at + f.len + 32);
}
/* tall and soft cars shrug it off, low ones scrape */
const SOFT = { suv:.6, crossover:.7, pickup:.55, driftpickup:.8, truck:.6, van:.75, monster:.12, buggy:.4, rally:.55, armored:.5, bus:.6, supercar:1.35, lowrider:1.4, roadster:1.15, limo:1.2, muscle:1.05 };
function softness(){ const b = BODIES[S.bodyIdx] || {}; return (SOFT[b.style] || SOFT[b.like] || 1) * (1.18 - (S.suspHeight === undefined ? .5 : S.suspHeight) * .36) * (0.88 + (S.suspStiff || .5) * .24) * (S.tireSet === "offroad" ? .85 : 1); }
const bumpSafe = () => T.bumpSafe / Math.sqrt(cl(softness(), .25, 1.6)), holeSafe = () => T.holeSafe / Math.sqrt(cl(softness(), .25, 1.6));
const wearFn = () => (part, n) => { if (part === "align") S.align = cl((S.align || 0) + n, -1, 1); else S.tireWear = Math.min(1, S.tireWear + n); };
/* with the damage part loaded, a hit from below scrapes the floor and bends a wheel there */
function hurt(n){ if (DBG.god || n <= 0) return; if (window.LP_DAMAGE && typeof LP_DAMAGE.hit === "function"){ LP_DAMAGE.hit("under", n * (S.rollCage ? .85 : 1)); return; } S.damage = Math.min(100, S.damage + n * (S.rollCage ? .85 : 1)); }
function hitBump(f, front){
  const v = Math.abs(S.speed), safe = bumpSafe(), sev = cl((v - safe) / 11, 0, 1.7);
  S.pitchVel = cl((S.pitchVel || 0) + (front ? 1 : -1) * (.10 + Math.min(v, 16) * .011), -.35, .35);
  if (!front){ if (sev > .2){ audioClunk(.6 + sev * .5); S.shake = Math.max(S.shake, .25 + sev * .3); } return; }
  audioClunk(cl(.45 + v * .035, .5, 1.5), sev > .75 ? "land" : undefined); S.shake = Math.max(S.shake, cl(.10 + v * .03, .1, .95));
  if (v > 4) hop.v = Math.max(hop.v, cl(v * .085, 0, 2.5) * (sev > 0 ? 1 : .5));
  if (sev <= .02) return;
  S.speed *= 1 - cl(sev * .15, 0, .24); const w = wearFn(), c = sev * T.bumpCost * softness(); hurt(c); if (w) w("tires", sev * .004); else S.tireWear = Math.min(1, S.tireWear + sev * .004);
  if (sev > .35) say(sev > .95 ? "Way too fast for a speed bump! Damage " + Math.round(S.damage) + "%." : "Speed bump! Take it under " + pace(safe) + ".");
  if (sev > 1.15) maybeRim(sev - .55, Math.random() < .5 ? -1 : 1);
}
const pace = v => Math.round(v * (S.units === "mph" ? 2.237 : 3.6) / 5) * 5 + (S.units === "mph" ? " mph" : " km/h");
function hitHole(f, front){
  const v = Math.abs(S.speed), sev = cl((v - holeSafe()) / 20, 0, 1.4) * f.deep; S.pitchVel = cl((S.pitchVel || 0) + (front ? -1 : 1) * (.08 + Math.min(v, 20) * .008), -.35, .35);
  if (!front) return; audioClunk(cl(.5 + v * .03, .5, 1.5)); S.shake = Math.max(S.shake, cl(.15 + v * .024, .1, .9)); hop.v = Math.max(hop.v, cl(v * .035, 0, 1.2)); S.latVel += (S.lat < f.lat ? 1 : -1) * cl(v * .018, 0, .6);
  if (sev <= .05) return; hurt(sev * T.holeCost * softness()); S.speed *= 1 - sev * .05; const w = wearFn(); if (w) w("tires", sev * .006); else S.tireWear = Math.min(1, S.tireWear + sev * .006);
  if (!maybeRim(sev, f.lat < S.lat ? -1 : 1) && sev > .3) say("Pothole! Steer around them.");
}
/* a hard hit can bend a rim: it shakes and pulls until the wheels are fixed */
function maybeRim(sev, side){
  if (DBG.god || sev < T.bendAt || Math.random() > sev * .55 * cl(softness(), .3, 1.3)) return false;
  if (sev > .95 && Math.random() < .3 && !S.flatTire){ S.flatTire = true; say("That burst a tire! Fit the spare in Mechanic.", true); return true; }
  const w = wearFn(), a = .16 + sev * .14; if (w) w("align", a * side); else { R.rim[S.bodyIdx] = Math.min(1, (R.rim[S.bodyIdx] || 0) + a * 1.6); store(); }
  say("Bent rim! The wheel shakes at speed. Fix it in the garage.", true); return true;
}
let wearWas = 0, carWas = -1;
function rimStep(dt){
  if (!R.on) return;
  const w = wearFn(), v = Math.abs(S.speed); let r;
  if (w){ if (v < 18 || typeof window.carCond !== "function") return; r = Math.abs(carCond().align || 0); if (r < .10) return; }     /* the damage part keeps the bent wheel, its pull and its repair; the shake is mine */
  else { r = R.rim[S.bodyIdx] || 0; if (carWas === S.bodyIdx && r && S.tireWear < wearWas - .0005){ delete R.rim[S.bodyIdx]; store(); say("New tires on, and the rim is straight again."); }     /* the garage fits wheels and tires together */
    carWas = S.bodyIdx; wearWas = S.tireWear; if (!r) return; }
  if (v < 14 || S.airborne || S.mode === "dyno") return; const k = cl((v - 14) / 18, 0, 1) * Math.min(1, r); S.shake = Math.max(S.shake, .09 + k * .17); if (!w) S.lat += k * .05 * dt;
}
function featStep(dt){
  scanCells(); yieldStep(dt); const d = S.distance, was = prevD === null || Math.abs(d - prevD) > 6 ? d : prevD; prevD = d; const v = Math.abs(S.speed), wb = heroLenNow() * .29; let hF = 0, hR = 0, rough = 0;
  if (!S.airborne && feats.length) for (const f of feats){
    if (f.off) continue; const rel = f.at - d; if (rel > 14 || rel < -14) continue;
    const inLat = f.k !== "hole" || Math.abs(S.lat - f.lat) < f.w + .17;
    if (f.k === "rough"){ if (rel < wb && rel > -f.len - wb) rough = 1; continue; }
    if (!inLat) continue;
    const sF = (d + wb - f.at) * (was + wb - f.at) <= 0 && d !== was, sR = (d - wb - f.at) * (was - wb - f.at) <= 0 && d !== was, go = S.speed >= 0;
    if (sF) (f.k === "bump" ? hitBump : hitHole)(f, go); if (sR) (f.k === "bump" ? hitBump : hitHole)(f, !go);
    const p = x => { const q = 1 - Math.abs(x) / (f.len * .75); return q > 0 ? sm(q) * (f.k === "bump" ? .20 : -.10 * f.deep) : 0; }; hF += p(d + wb - f.at); hR += p(d - wb - f.at);
  }
  /* traffic takes bumps gently too */
  for (const f of feats) if (f.k === "bump") for (const c of S.traffic){ const g = f.at - c.dist; if (g > 0 && c.speed > 6.3 && g < 5 + (c.speed * c.speed - 40) / 6.2){ c.speed -= 3.3 * dt; c.accel = Math.min(c.accel, -.8); c.brakeLight = true; } }
  if (rough && v > 3){ const k = cl(v / 22, .15, 1) * softness(); S.shake = Math.max(S.shake, .16 + k * .30); S.pitchVel = (S.pitchVel || 0) + (Math.random() - .5) * k * 2.2 * Math.sqrt(dt * 120) * .12; if (hop.y <= 0 && Math.random() < dt * 9) hop.v = Math.max(hop.v, .3 + k * .45); if (v > 16) S.speed -= Math.sign(S.speed) * dt * 1.1 * k; if (v > 21) hurt(dt * .25 * k); R.rough = 1; } else R.rough = 0;
  if (R.on && S.mode === "offroad" && v > 8 && hop.y <= 0 && Math.random() < dt * 2.2) hop.v = .22 + Math.random() * .22;      /* loose ground is never flat */
  hop.y += hop.v * dt; hop.v -= 9.81 * dt; if (hop.y <= 0){ hop.y = 0; if (hop.v < 0) hop.v = 0; }
  if (!S.airborne){ const y = Math.max((hF + hR) / 2, hop.y); if (y || R.lift){ S.airY = y; R.lift = y !== 0; } }
}
const grip0 = gripFactor; gripFactor = function(){ let g = grip0(); if (R.on && !S.airborne && !coldPlace()){ const s = segAt(S.distance); if (s && s.kind.grip) g *= s.kind.grip + (S.tireSet === "winter" ? .2 : 0); } return S.airborne ? g : hop.y > .04 ? g * .5 : R.rough ? g * .88 : g; };

/* ================= WARNINGS: only for what is really there ================= */
const bend0 = bendScan; bendScan = function(){ const b = bend0(), a = roadScan(); return b && (!a || b.level >= a.level && b.gap < a.gap + 20) ? b : a || b; };
function roadScan(){
  const v = S.speed; if (v < 4 || S.airborne || S.mode === "dyno") return null; const front = S.distance + heroLenNow() / 2; let best = null;
  const add = h => { if (!best || h.level > best.level || h.level === best.level && h.gap < best.gap) best = h; };
  for (const f of feats){ if (f.off) continue; const gap = f.at - front; if (gap < -.5 || gap > 220) continue;
    if (f.k === "bump"){ const s = bumpSafe(); if (v < s * 1.2) continue; const stop = (v * v - s * s) / 13; if (gap < stop + v * 1.5 + 8) add({ level:gap < stop + v * .2 ? 3 : gap < stop + v * .8 ? 2 : 1, label:"Speed bump", gap, dir:0, lat:S.lat }); }
    else if (f.k === "hole"){ if (v < holeSafe() || gap > v * 2.2 || Math.abs(S.lat - f.lat) > f.w + .20) continue; let dir = S.lat < f.lat ? -1 : 1; const L = lanesForMode(), e = L[L.length - 1] + .1; if (S.lat + dir * .3 > e) dir = -1; else if (S.lat + dir * .3 < -e) dir = 1; add({ level:gap < v * .9 ? 2 : 1, label:"Pothole", gap, dir, lat:f.lat }); }
    else if (v > 15 && gap < v * 2) add({ level:1, label:"Rough road", gap, dir:0, lat:S.lat }); }
  if (R.on){ const s = segAt(S.distance), n = KIND[s.next], g = s.to - front; if (g > 0){
    if (n.lanes < s.lanes && Math.abs(S.lat) > NL[n.lanes][n.lanes - 1] + .2 && g - TAPER < v * 3.2) add({ level:g - TAPER < v * 1.4 ? 2 : 1, label:"Lane ends", gap:Math.max(0, g - TAPER), dir:-Math.sign(S.lat), lat:S.lat });
    if (s.next === "dirt" && v > 21 && g < v * 3) add({ level:g < v * 1.3 && v > 30 ? 2 : 1, label:"Dirt road", gap:g, dir:0, lat:S.lat });
    if (s.next === "village" && v > 17 && g < v * 3) add({ level:1, label:"Tight road", gap:g, dir:0, lat:S.lat }); } }
  return best;
}

/* ================= SCENERY: one theme, up to three road widths ================= */
const env0 = PWS.env, hd0 = PWS.hd, scene0 = PWS.scene, ahead0 = PWS.ahead, put0 = PWS.put;
PWS.hd = m => R.on ? true : hd0(m);
function tripEnv(cond, V, n){
  const m = S.mode; S.mode = "drive";                            /* the year looks the same on every stretch */
  try{
    const sn = seasonNow(); for (const e of PW.envs) if (e.th === TH && e.lanes === NL[n] && e.cond === cond && e.sn === sn && e.VW === V.VW && e.VH === V.VH && e.H0 === V.H0 && e.Y0 === V.Y0 && e.ppm === V.ppm){ e.seen = PW.frame; return e; }
    const keep = PW.envs.splice(0), L = NL[n], off = L[L.length - 1] * V.lanePx + 10 * (PX.wq || 1), E = env0(cond, Object.assign({}, V, { lanes:L, topOff:off, botOff:off, hilly:true }), "drive");
    PW.envs.length = 0; E.th = TH; E.lotsOn = true; E.lp = new Map();
    const mine = keep.filter(e => e.th === TH && e.VW === V.VW && e.ppm === V.ppm); while (mine.length > 2){ let o = 0; for (let i = 1; i < mine.length; i++) if (mine[i].seen < mine[o].seen) o = i; mine.splice(o, 1); }
    PW.envs.push(...mine, E); return E;
  } finally { S.mode = m; }
}
PWS.env = function(cond, V, mode){
  if (!R.on) return env0(cond, V, mode);
  if (cond === "desert") cond = "day"; const d = V.dist, s = segAt(d), L = NL[s.lanes], off = L[L.length - 1] * V.lanePx + 10 * (PX.wq || 1);
  V.hilly = true; V.lanes = L; V.topOff = V.botOff = off; V.grid = false;
  for (const q of segs) if (q.kind.id === "city" && q.from < d + 150 && q.to > d - 90) V.grid = true;
  V.gridOff = V.grid ? 157.5 : 0; V.clear = clearAt;
  const E = tripEnv(cond, V, s.lanes); R.E = E; R.cond = cond;
  /* the same light on a road of another width: no fade, the road itself does the change */
  if (PW.cur && PW.cur !== E && PW.cur.th === TH && PW.cur.cond === E.cond && PW.cur.sn === E.sn && PW.cur.VW === E.VW && PW.cur.ppm === E.ppm){ PW.cur = E; PW.prev = null; }
  return E;
};
const sideAt = s => KIND[s.next].lanes < s.lanes ? s.to - TAPER - 3 : s.to - 7;                 /* where the old road branches off */
function clearAt(m){ const s = segAt(m); if (Math.abs(m - sideAt(s)) < 6 || m - s.from < 26 && s.no || s.to - m < 12) return true; if (s.kind.id !== "city") return false; const r = ((m - 150) % 180 + 180) % 180; return r < 9.5 || r > 169; }
PWS.ahead = function(E, b){ if (E.th !== TH || !TH) return ahead0(E, b); if (b.tl !== E.lanes.length && b.tl) return; ahead0(E, b.src || b); };
/* place-bound furniture (gantries, billboards, cameras) keeps clear of the changes, so nothing pops */
PWS.put = function(c, o, x, y){
  if (R.on){ const V = PW.V, m = (x + V.off) / V.ppm, s = segAt(m); if (s.kind.id === "city"){ const r = ((m - 150) % 180 + 180) % 180; if (r > 14 && r < 166 && (m - s.from < 60 || s.to - m < 60)) return; } else if (m - s.from < 70 && s.no || s.to - m < 70) return; }
  put0(c, o, x, y);
};
/* the change of width that is on screen now, or null */
function taperNear(V, pad){
  const m0 = V.off / V.ppm - (pad || 0), m1 = (V.off + V.VW) / V.ppm + (pad || 0);
  for (let i = 0; i < segs.length - 1; i++){ const a = segs[i], b = segs[i + 1]; if (a.lanes === b.lanes) continue; const z0 = a.lanes > b.lanes ? a.to - TAPER : a.to, z1 = z0 + TAPER; if (z1 > m0 && z0 < m1) return { a:a.lanes, b:b.lanes, z0, z1, down:a.lanes > b.lanes, seg:a }; }
  return null;
}
/* where the painted surface really changes: road tiles are 20 m long and keep their own grid */
function seam(E, V, at){ const W = E.tw[4], i = Math.ceil(at * V.ppm / W - .5); return i * W / V.ppm; }
const narrowAt = (t, m) => { const u = sm(cl((m - t.z0) / TAPER, 0, 1)); return t.down ? u : 1 - u; };
let oc = null, og = null, warm = null;
PWS.scene = function(c, E, V){
  if (!R.on || E.th !== TH){ scene0(c, E, V); return; }
  const t = E === R.E ? taperNear(V) : null;
  if (!t){ scene0(c, E, V); if (E === R.E){ warmUp(E, V); under(c, E, V, null); } return; }
  const EA = tripEnv(E.cond, V, t.a), EB = tripEnv(E.cond, V, t.b), W = t.down ? EA : EB, N = t.down ? EB : EA, g1 = V.glow, PWl = PW.left;
  if (!oc){ oc = document.createElement("canvas"); } if (oc.width !== V.VW || oc.height !== V.VH){ oc.width = V.VW; oc.height = V.VH; og = null; } og = og || oc.getContext("2d"); og.imageSmoothingEnabled = false;
  scene0(c, W, V); const wide = V.glow; if (g1) V.glow = []; PW.left = Math.max(PW.left, Math.min(3, PWl)); scene0(og, N, V); const thin = V.glow;
  const X0 = Math.round(t.z0 * V.ppm) - V.off, X1 = Math.round(t.z1 * V.ppm) - V.off, h0 = Math.round(V.H0), a = t.down ? X1 : -6, b = t.down ? V.VW + 6 : X0;
  if (b > a){ const x = Math.max(0, a), w = Math.min(V.VW, b) - x; if (w > 0) c.drawImage(oc, x, 0, w, V.VH, x, 0, w, V.VH); }
  const st = V.VW > 700 ? 10 : 8, T4 = E.T[4], hatch = T4.c(E.snow ? "#8f98a2" : "#c9ccca"), line = T4.c("#e6e8e6");
  const sm0 = seam(E, V, t.seg.to), dirtL = t.seg.kind.id === "dirt", dirtR = t.seg.next === "dirt";
  for (let x = Math.max(0, X0 - ((X0 % st) + st) % st); x < Math.min(V.VW, X1); x += st){
    const m = (x + st / 2 + V.off) / V.ppm, u = narrowAt(t, m), dy = Math.round(V.ground(m) - V.Y0), nT = N.top + dy, nB = N.bot + dy, dT = Math.round(W.top + (N.top - W.top) * u) + dy, dB = Math.round(W.bot + (N.bot - W.bot) * u) + dy, w = Math.min(st, V.VW - x);
    c.drawImage(oc, x, 0, w, h0, x, 0, w, h0); c.drawImage(oc, x, h0, w, nT - h0, x, h0, w, dT - h0); c.drawImage(oc, x, nT, w, nB - nT, x, nT, w, nB - nT); c.drawImage(oc, x, nB, w, V.VH - nB, x, dB, w, V.VH - dB);
    const paved = !(dirtR && m > sm0 - 1.4) && !(dirtL && m < sm0 + 1.4);
    if (paved && u < .97) for (let q = x; q < x + w; q += 2){          /* striped wedges where the lanes end, with a solid line along the new edge */
      const lt = Math.round(dT + (nT - dT) * 0) + 3, lb = dB - 5; c.fillStyle = hatch; for (let y = lt + 3 + ((q + V.off) * .9 % 16 + 16) % 16; y < nT + 3; y += 16) c.fillRect(q, y | 0, 2, Math.min(5, nT + 3 - y)); for (let y = lb - 2 - ((q + V.off) * .9 % 16 + 16) % 16; y > nB - 2; y -= 16) c.fillRect(q, y | 0, 2, 5); }
    c.fillStyle = line; if (paved && u < .97){ c.fillRect(x, dT + 3, w, 2); c.fillRect(x, dB - 6, w, 2); }
  }
  if (g1){ const out = t.down ? wide.filter(o => o.x < X0).concat(thin.filter(o => o.x >= X0)) : thin.filter(o => o.x < X1).concat(wide.filter(o => o.x >= X1)); V.glow = out; }
  under(c, E, V, { t, W, N });
};
/* paint the next road width a little every frame before it comes into view */
function warmUp(E, V){
  if (S.uiPaused || document.body.classList.contains("ui-home")) return; const s = segAt(V.dist), n = segs[segs.indexOf(s) + 1]; if (!n) return;
  if (n.kind.id === "city" || s.kind.id === "city") cityArt(E.lanes.length === n.lanes || s.kind.id === "city" ? E : null, V, n, s);
  if (n.lanes === s.lanes) return; const g = s.to - V.dist; if (g > 1100 || PW.hurry > 0) return;
  const N = tripEnv(E.cond, V, n.lanes), a = plain(partAt(s, s.to - 1), s).src, b = plain(partAt(n, n.from + 1), n).src;
  if (!warm || warm.E !== N){ warm = { E:N, step:0, f:0 }; }
  if (warm.step === 0){ ahead0(N, a); warm.step = 1; } else if (warm.step === 1 && !N.q.length && !N.job){ ahead0(N, b); warm.step = 2; if (n.kind.id === "city") cityArt(N, V, n, s); }
  PWS.drain(N, PW.slow ? 0.8 : g < 500 ? 1.8 : 1.1);
  if (g < 260 && ++warm.f % 6 === 0){ const k = PW.left, gl = V.glow; if (!oc) oc = document.createElement("canvas"); if (oc.width !== V.VW || oc.height !== V.VH){ oc.width = V.VW; oc.height = V.VH; og = null; } og = og || oc.getContext("2d"); PW.left = 2.2; V.glow = null; scene0(og, N, V); PW.left = k; V.glow = gl; }
}
function cityArt(E, V, n, s){ if (!E || E.cityQ || n.kind.id === "city" && s.to - V.dist > 700) return; E.cityQ = 1; for (const k of ["street","cross","signal","cars"]) for (let v = 0; v < PWS.X[k].n; v++) E.q.push([0, 4, PWS.X[k], v]); }

/* ================= THINGS I DRAW ON AND BESIDE THE ROAD ================= */
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
function art(E, key, make){ const M = E.lp || (E.lp = new Map()); let o = M.get(key); if (!o){ o = make(); M.set(key, o); if (M.size > 60) M.delete(M.keys().next().value); } return o; }
const box = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
function edges(E, V, m, q){                     /* top and bottom of the road at m, as drawn */
  let a = E.top, b = E.bot; if (q){ const u = narrowAt(q.t, m); a = Math.round(q.W.top + (q.N.top - q.W.top) * u); b = Math.round(q.W.bot + (q.N.bot - q.W.bot) * u); } const dy = V.hilly ? Math.round(V.ground(m) - V.Y0) : 0; return [a + dy, b + dy];
}
function bumpArt(E, h){ return art(E, "bump" + h, () => { const T4 = E.T[4], w = Math.round(1.25 * E.ppm), o = mk(w + 6, h + 4), g = o.getContext("2d"), yel = "#e2b43a", blk = "#2a2c31", n = Math.max(5, Math.round(w * .26));
  box(g, w - 1, 2, 5, h - 1, "rgba(8,9,14,.34)");
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x += 1){ const u = x / w, sh = u < .10 ? -.12 : u < .26 ? .30 : u < .44 ? .16 : u < .62 ? 0 : u < .82 ? -.22 : -.46, on = ((x + y) / n | 0) % 2; g.fillStyle = E.snow ? T4.c(on ? "#dfe4ea" : "#aab4c0", sh) : T4.c(on ? yel : blk, sh); g.fillRect(x, y, 1, 1); }
  box(g, 1, 0, w - 2, 1, T4.c("#f3dc93")); for (let x = 0; x < w; x++){ const up = Math.round(Math.sin((x + .5) / w * 3.14) * 5); box(g, x, h + 1 - up, 1, up + 2, T4.c("#1b1d21", x < w * .4 ? .10 : 0)); } return o; }); }
function holeArt(E, f, wet){ return art(E, "hole" + f.v + (f.dirt ? "d" : "") + (wet ? "w" : ""), () => { const T4 = E.T[4], w = Math.round((1.1 + f.v * .13) * E.ppm), h = Math.max(6, Math.round(E.lanePx * (.30 + (f.v & 1) * .06))), o = mk(w + 6, h + 5), g = o.getContext("2d"), rim = f.dirt ? "#b3946a" : "#7c7d80", deep = f.dirt ? "#4c3a28" : "#232428", mid = f.dirt ? "#6b533a" : "#34363b";
  const ell = (k, dy, col) => { for (let y = 0; y <= h; y++){ const t = (y / h - .5) * 2, r = Math.sqrt(Math.max(0, 1 - t * t)) * k * w / 2 + (H(y * 3 + f.v, 7) - .5) * 4 * (1 - Math.abs(t)); if (r > .6) box(g, w / 2 + 3 - r + (H(y + f.v * 9, 8) - .5) * 2, y + 2 + dy, r * 2, 1, col); } };
  ell(1.04, 0, T4.c(rim, -.05)); ell(.95, 0, T4.c(mid)); g.save(); ell(.80, 1, T4.c(wet ? "#5f6c78" : deep)); g.restore(); box(g, w * .30, 3, w * .42, 1, T4.c(rim, .16)); if (wet) box(g, w * .36, h * .5 + 1, w * .24, 1, "rgba(240,246,255,.55)");
  for (let i = 0; i < 6; i++) box(g, 2 + H(i, f.v + 3) * w, H(i, f.v + 5) * (h + 3), 2, 1, T4.c(rim, H(i, 9) * .3 - .15)); return o; }); }
function roughArt(E, f, h){ return art(E, "rough" + f.v + (f.dirt ? "d" : "") + h, () => { const T4 = E.T[4], w = Math.round(f.len * E.ppm), o = mk(w, h), g = o.getContext("2d");
  if (f.dirt){ for (let x = 0; x < w; x += Math.max(6, Math.round(.42 * E.ppm))) for (let y = 5; y < h - 5; y++){ const e = Math.min(1, x / 40, (w - x) / 40), q = Math.round(Math.sin(y * .3 + x) * 1.5); if (H(x * 7 + (y >> 2), f.v) > e) continue; box(g, x + q, y, 3, 1, T4.c("#5e4730")); box(g, x + q + 3, y, 2, 1, T4.c("#b8966a")); } return o; }
  for (let i = 0; i < 46; i++){ const x = H(i, 21 + f.v) * (w - 40), y = 5 + H(i, 22 + f.v) * (h - 14), a = 14 + H(i, 23) * 38, b = 3 + H(i, 24) * 6; g.fillStyle = "rgba(16,17,21," + (.16 + H(i, 25) * .22).toFixed(2) + ")"; for (let k = 0; k < b; k++){ const r = Math.sqrt(1 - Math.pow(k / b * 2 - 1, 2)) * a / 2 + H(i * 5 + k, 26) * 3; g.fillRect(Math.round(x + a / 2 - r), Math.round(y + k), Math.round(r * 2), 1); } }
  for (let i = 0; i < 34; i++){ let x = H(i, 31 + f.v) * w, y = 5 + H(i, 32) * (h - 10); g.fillStyle = "rgba(10,11,14,.5)"; for (let k = 0; k < 14; k++){ g.fillRect(x | 0, y | 0, 2, 1); x += 1 + H(i * 9 + k, 33) * 2; y += (H(i * 9 + k, 34) - .5) * 3; if (y < 4 || y > h - 5) break; } }
  for (let i = 0; i < 40; i++) box(g, H(i, 41) * w, 5 + H(i, 42) * (h - 10), 2, 1, T4.c("#8b8c90", H(i, 43) * .3 - .1)); return o; }); }
/* signs: board = green or blue name board, diamond = yellow warning, limit = speed */
function signArt(E, kind, a, b){ return art(E, "s" + kind + a + "|" + b, () => { const T4 = E.T[4], z = E.z, k = z > 1.05 ? 2 : 1, lit = E.G.lit > .35, tx = (o, s, x, y, col, q) => PWS.text({ g:o.getContext("2d"), ax:0, ay:0 }, s, Math.round(x), Math.round(y), col, q);
  if (kind === "diamond"){ const r = Math.round(19 * z), h = Math.round(54 * z), o = mk(r * 2 + 4, h + r), g = o.getContext("2d"), cx = r + 2; box(g, cx - 1, r, 3, h, T4.c("#77828a")); for (let y = -r; y <= r; y++){ const w = r - Math.abs(y); box(g, cx - w, r + y, w * 2 + 1, 1, lit ? T4.e("#2a2416") : T4.c("#22252a")); if (w > 2) box(g, cx - w + 2, r + y, w * 2 - 3, 1, lit ? T4.e("#ffce3a") : T4.c("#f0bf34")); }
    const ink = "#1d1f24", u = Math.max(1, Math.round(1.5 * z)); if (a === "bump"){ for (let x = -6; x <= 6; x++){ const up = Math.round(Math.sqrt(Math.max(0, 36 - x * x)) * .75); box(g, cx + x * u, r + 3 * u - up * u, u, up * u + u, ink); } box(g, cx - 9 * u, r + 4 * u, 18 * u, u, ink); } else if (a === "narrow"){ for (let y = -7; y <= 7; y++){ const q = y > 2 ? 5 : y < -3 ? 2.5 : 2.5 + (y + 3) / 5 * 2.5; box(g, cx - q * u - u, r + y * u, u * 1.6, u, ink); box(g, cx + q * u, r + y * u, u * 1.6, u, ink); } } else { box(g, cx - u, r - 7 * u, 2 * u, 9 * u, ink); box(g, cx - u, r + 4 * u, 2 * u, 2 * u, ink); }
    o.ax = cx; o.ay = h + r - 1; return o; }
  if (kind === "limit"){ const w = Math.round(26 * z), h = Math.round(32 * z), p = Math.round(24 * z), o = mk(w + 2, h + p), g = o.getContext("2d"); box(g, w / 2, h - 2, 3, p + 2, T4.c("#77828a")); box(g, 0, 0, w, h, T4.c("#22252a")); box(g, 1, 1, w - 2, h - 2, lit ? T4.e("#f4f2ea") : T4.c("#f1efe6")); const q = Math.max(1, Math.round(1.9 * z)); tx(o, a, w / 2 - a.length * 2 * q + q / 2, h / 2 - 2.5 * q + 2 * z, "#1d1f24", q); box(g, 4, 4, w - 8, Math.max(1, 2 * z), "#1d1f24"); o.ax = w / 2; o.ay = h + p - 1; return o; }
  const long = Math.max(a.length, (b || "").length), gan = kind === "gantry", kk = gan ? k + 1 : k, w = Math.max(gan ? 120 * z : 54 * z, long * 4 * kk + 16 * k), h = Math.round((b ? 2 : 1) * 7 * kk + 9 * k), p = Math.round((gan ? 84 : 34) * z), o = mk(w + 4, h + p + 2), g = o.getContext("2d"), col = kind === "brown" ? "#7a5230" : kind === "work" ? "#e08a34" : "#2c6b4c", ink = kind === "work" ? "#1d1f24" : "#f2f6f0";
  for (const x of gan ? [.10, .88] : [.22, .76]) box(g, w * x, h - 2, gan ? 5 : 3, p + 3, T4.c("#77828a")); if (gan) box(g, 2, h * .5, w - 4, 3, T4.c("#5e686f"));
  box(g, 1, 0, w, h, T4.c("#e9ebe4")); box(g, 2, 1, w - 2, h - 2, lit ? T4.e(col) : T4.c(col)); tx(o, a, (w - a.length * 4 * kk) / 2 + 2, 4 * k, lit ? T4.e(ink) : T4.c(ink), kk); if (b) tx(o, b, (w - b.length * 4 * kk) / 2 + 2, 4 * k + 7 * kk, lit ? T4.e(ink) : T4.c(ink), kk);
  o.ax = Math.round(w / 2); o.ay = h + p; return o; }); }
/* the road you leave runs on towards the horizon */
function branchArt(E, V, dirt, top){ return art(E, "br" + (dirt ? "d" : "") + top, () => { const T3 = E.T[3], T4 = E.T[4], y0 = Math.round(V.H0) + 5, G0 = V.Y0 - V.H0, half = y => 3.0 * V.ppm * (y - V.H0) / G0 * (1 + Math.max(0, (y - top + 12) / 12) * .55), W = Math.ceil(half(top)) + 4, o = mk(W * 2, top - y0 + 3), g = o.getContext("2d"), c0 = dirt ? "#8f7150" : "#54575c", sh = dirt ? "#7b6a48" : "#9b978a", lean = y => Math.round(Math.pow(1 - (y - y0) / (top - y0), 2) * W * .40), gc = dirt || E.snow;
  for (let y = y0; y < top + 3; y++){ const t = (y - y0) / (top - y0), w = half(y), T0 = t < .5 ? T3 : T4, x = W + lean(y) * .9, wob = dirt ? (H(y, 71) - .5) * w * .16 : 0; if (!dirt || t > .1) box(g, x - w * 1.12 + wob, y - y0, w * 2.24, 1, T0.gc(sh, -.1));
    if (dirt){ box(g, x - w * .82 + wob, y - y0, w * 1.64, 1, T0.gc(c0, .06)); for (const e of [-.46, .46]) box(g, x + e * w - w * .17 + wob, y - y0, w * .34, 1, T0.gc(c0, -.16)); if (H(y, 72) > .5) box(g, x - w * .08 + wob, y - y0, w * .18, 1, T0.gc("#7f8a50", -.05)); continue; }
    box(g, x - w, y - y0, w * 2, 1, gc ? T0.gc(c0, -.06) : T0.c(c0, ((y >> 1) & 1) * .03 - .02)); if (w > 3 && !E.snow){ box(g, x - w * .93, y - y0, w * .04, 1, T0.c("#dcdcd4")); box(g, x + w * .89, y - y0, w * .04, 1, T0.c("#dcdcd4")); if (Math.floor(26 / (t + .16)) % 2) box(g, x - w * .02, y - y0, w * .05, 1, T0.c("#d8d4c4")); } }
  o.ax = W; o.y0 = y0; return o; }); }
/* a painted arrow that bends towards the lane that goes on */
function arrowArt(E, V, e){ return art(E, "arr" + e, () => { const u = V.ppm / 14, w = Math.round(46 * u), h = Math.round(18 * u) + 4, o = mk(w, h), g = o.getContext("2d"), col = E.T[4].c("#dfe2de"), y = t => h / 2 - e * (sm(cl((t - .3) / .7, 0, 1)) * 7 - 3.5) * u; g.globalAlpha = E.snow ? .4 : .85;
  for (let x = 0; x < w * .72; x++) box(g, x, y(x / (w * .72)) - u * .9, 1, u * 1.9, col); for (let x = 0; x < w * .26; x++){ const r = (1 - x / (w * .26)) * 4.6 * u; box(g, w * .72 + x, y(1) - e * x * .22 - r, 1, r * 2, col); } return o; }); }
/* where asphalt meets dirt: a broken edge with loose stones on both sides */
function crumbArt(E, h, down){ return art(E, "crumb" + h + down, () => { const T4 = E.T[4], w = Math.round(3.4 * E.ppm), o = mk(w, h + 10), g = o.getContext("2d"), sg = down ? 1 : -1, dirt = ["#8a6a48","#7a5c3e","#a08058"], tar = ["#4a4c52","#3f4147","#5a5c61"], mid = w / 2;
  for (let y = 0; y < h + 10; y++){ const e = (H(y >> 2, 61) - .5) * w * .34 + (H(y, 62) - .5) * w * .10 + Math.sin(y * .21) * w * .06; const a = Math.min(0, e), z = Math.max(0, e); if (e * sg > 0) box(g, mid + a, y, z - a, 1, T4.c(tar[y % 3])); else box(g, mid + a, y, z - a, 1, T4.gc(dirt[(y >> 1) % 3])); box(g, mid + e - 1, y, 2, 1, T4.c("#26272b")); }
  for (let i = 0; i < 70; i++){ const on = H(i, 63) - .5, x = mid + on * w * .94, k = 1 + (H(i, 64) * 3 | 0); box(g, x, H(i, 65) * (h + 6), k + 1, k, on * sg > 0 ? T4.c(tar[i % 3], H(i, 66) * .3) : T4.gc(dirt[i % 3], H(i, 66) * .3 - .1)); } return o; }); }
const wetNow = () => S.cond === "rain" || S.cond === "storm";
/* branch roads and road paint: part of the ground, under everything else */
function under(c, E, V, q){
  const m0 = V.off / V.ppm, m1 = (V.off + V.VW) / V.ppm, X = m => Math.round(m * V.ppm) - V.off;
  for (const s of segs){ if (s.to < m0 - 60 || s.from > m1 + 60) continue;
    const at = sideAt(s), x = X(at); if (s.kind.id !== "city" && x > -260 && x < V.VW + 260){ const [top] = edges(E, V, at, q), o = branchArt(E, V, s.kind.id === "dirt", top); c.drawImage(o, x - o.ax, o.y0); }
    const n = KIND[s.next]; if (n.lanes < s.lanes && s.kind.id !== "dirt") for (const d of [18, 44]) for (const e of [-1, 1]){          /* arrows out of the lanes that end */
      const m = s.to - TAPER - d, ax = X(m); if (ax < -90 || ax > V.VW + 90) continue; const o = arrowArt(E, V, e), y = Math.round(V.ground(m) + e * NL[s.lanes][s.lanes - 1] * V.lanePx); c.drawImage(o, ax, y - (o.height >> 1)); }
    if (n.id === "dirt" || s.kind.id === "dirt" && n.id !== "dirt"){ const bx = X(seam(E, V, s.to)); if (bx > -80 && bx < V.VW + 80){ const [t, b2] = edges(E, V, s.to, q), o = crumbArt(E, b2 - t, n.id === "dirt"); c.drawImage(o, bx - (o.width >> 1), t - 5); } }
  }
}
function over(c, E, V){                        /* signs, bumps and holes; the lights are laid over them after this */
  const q0 = R.on && taperNear(V), q = q0 ? { t:q0, W:tripEnv(E.cond, V, Math.max(q0.a, q0.b)), N:tripEnv(E.cond, V, Math.min(q0.a, q0.b)) } : null;
  const X = m => Math.round(m * V.ppm) - V.off, ok = (x, w) => x > -w && x < V.VW + w, vg = Math.round(E.verge * .45), stand = (o, m, up) => { const x = X(m); if (!ok(x, o.width)) return; const [t] = edges(E, V, m, q); c.drawImage(o, x - o.ax, t - vg - (up || 0) - o.ay); };
  for (const f of feats){ if (f.off) continue; const x = X(f.at);
    if (f.k === "bump"){ if (ok(x, 60)){ const [t, b] = edges(E, V, f.at, q), o = bumpArt(E, b - t - 6); c.drawImage(o, x - (o.width >> 1) + 2, t + 3); } if (f.sign && ok(X(f.sign), 60)) stand(signArt(E, "diamond", "bump", ""), f.sign); }
    else if (f.k === "hole"){ if (!ok(x, 60)) continue; const o = holeArt(E, f, wetNow()), y = Math.round(V.ground(f.at) + f.lat * V.lanePx); c.drawImage(o, x - (o.width >> 1), y - (o.height >> 1) + 1); }
    else if (ok(x, 600)){ const [t, b] = edges(E, V, f.at, q), o = roughArt(E, f, b - t); c.drawImage(o, x, t); } }
  if (!R.on) return;
  const km = S.units !== "mph";
  for (const s of segs){ const n = KIND[s.next]; if (s.to < V.dist - 80 || s.from > V.dist + 160) continue;
    const nm = n.id === "village" || n.id === "country" ? s.town || (s.town = ["OAKLEY","MILLBROOK","FERNHAM","ASHFORD","WESTLAKE"][H(s.no, R.seed) * 5 | 0]) : n.sign;
    if (s.kind.id === "highway"){ stand(signArt(E, "gantry", "EXIT " + (12 + s.no * 3), nm), s.to - 235); stand(signArt(E, "gantry", "EXIT NOW", nm), s.to - TAPER - 74); }
    else stand(signArt(E, n.id === "dirt" ? "brown" : "board", nm, n.id === "highway" ? "RAMP AHEAD" : (km ? "200 M" : "600 FT")), s.to - 190);
    if (n.lanes < s.lanes) stand(signArt(E, "diamond", "narrow", ""), s.to - TAPER - 128);
    if (n.id === "dirt") stand(signArt(E, "work", "PAVEMENT", "ENDS"), s.to - 52);
    if (s.no){ const lim = km ? s.kind.kmh : s.kind.mph; stand(signArt(E, "limit", String(lim), ""), s.from + 24 + (s.lanes > 2 ? TAPER * .4 : 0));
      if (s.kind.id === "village" || s.kind.id === "city") stand(signArt(E, "board", s.kind.id === "city" ? "DOWNTOWN" : (segs[segs.indexOf(s) - 1] || {}).town || "FERNHAM", ""), s.from + 11); } }
}
const light0 = pxLightWorld; pxLightWorld = function(c, q){
  try{ if (R.on || feats.length) over(c, q.E, q.V); }catch(e){ if (!R.err){ R.err = 1; console.warn("roads draw", e); } }
  light0(c, q);
};

/* ================= THE MODE ================= */
MODE_INFO.trip = "Road Trip · one drive, every kind of road";
const reset0 = resetMode; resetMode = function(announce){
  feats = []; cellNow = null; prevD = null; hop.y = hop.v = 0; R.lift = false; R.at = undefined; said = -1;
  if (!R.on) return reset0(announce);
  const ev = S.career_run && window.__career && __career.ALL.find(q => q.id === S.career_run), was = R.first; if (ev && ev.road) R.first = ev.road;      /* a career event names the road it starts on */
  S.distance = 0; newPlan(); R.first = was; S.mode = segs[0].kind.mode; reset0(false); R.at = 0; if (announce && !ev && !R.id) say(R.first ? "Test drive. The road changes as you go." : "Road Trip. The road changes as you go.", true); updateObjective(true);
};
const set0 = setMode; setMode = function(m){
  const was = R.on; R.on = m === "trip"; if (was !== R.on) store();
  if (!R.on) return set0(m); const tl = $id("treeLights"); if (tl) tl.classList.remove("show"); const sel = $id("modeSelect"); if (sel) sel.value = "trip"; S.mode = "highway"; resetMode(true);
};
const obj0 = updateObjective; updateObjective = function(force){ if (!R.on) return obj0(force); const m = S.mode; S.mode = "trip"; try{ obj0(force); } finally { S.mode = m; } };
const mega0 = megaObjective; megaObjective = function(){ if (!R.on) return mega0(); const s = segAt(S.distance); if (!s) return null; const g = Math.max(0, s.to - S.distance), ft = S.units === "mph", d = ft ? (g > 480 ? (g / 1609).toFixed(1) + " mi" : Math.round(g * 3.28 / 100) * 100 + " ft") : g > 950 ? (g / 1000).toFixed(1) + " km" : Math.round(g / 50) * 50 + " m"; return "Road Trip · " + s.kind.name + " · " + KIND[s.next].name.toLowerCase() + " in " + d; };
const phys0 = physics; physics = function(dt){
  if (R.on) try{ tripStep(dt); }catch(e){ oops(e); }
  phys0(dt);
  try{ if (R.on){ vergeStep(dt); windStep(dt); } featStep(dt); rimStep(dt); }catch(e){ oops(e); }
};
function oops(e){ if (!R.err2){ R.err2 = 1; console.warn("roads", e); } }

/* ---- menu card, and what is kept ---- */
function store(){ try{ localStorage.setItem(KEY, JSON.stringify({ v:1, trip:R.on, rim:R.rim })); }catch(e){} }
(function menu(){
  const sel = $id("modeSelect"); if (!sel) return; const o = document.createElement("option"); o.value = "trip"; o.textContent = "Road Trip · highway, dirt, city"; sel.insertBefore(o, sel.options[1] || null);
  const groups = $id("uiModeGroups"), grid = groups && groups.querySelector(".ui-mode-grid"); if (!grid) return;
  const b = document.createElement("button"); b.className = "ui-mode-card"; b.dataset.mode = "trip"; b.setAttribute("aria-pressed", "false"); b.innerHTML = "<b>Road Trip</b><span>One drive: highway, dirt, city and more</span>";
  b.addEventListener("click", () => { sel.value = "trip"; sel.dispatchEvent(new Event("change", { bubbles:true })); if (window.__ui && __ui.sync) __ui.sync(); }); grid.insertBefore(b, grid.firstChild);
})();
(function load(){
  let d = null; try{ d = JSON.parse(localStorage.getItem(KEY) || "null"); }catch(e){} if (!d || d.v !== 1) return;
  if (d.rim && typeof d.rim === "object") for (const k in d.rim) if (isFinite(d.rim[k]) && BODIES[k]) R.rim[k] = cl(+d.rim[k], 0, 1);
  if (d.trip === true && !window.__freshStart){ setMode("trip"); if (window.__ui && __ui.sync) __ui.sync(); }
})();
Object.assign(R, { KIND, segAt, feats:() => feats, start:() => setMode("trip"), plan:() => segs.map(s => [s.kind.id, s.from, s.to]), taperNear, hop });
})();
