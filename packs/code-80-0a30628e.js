window.TRAVEL = (function(){
"use strict";
var body = document.body, T = { on:false, world:false, riding:false, n:{} }, NOT = { dyno:1, mechanic:1, ambulance:1, fire:1 }, TOWN = { drive:1, freeroam:1, city:1, taxi:1, delivery:1, rushhour:1 }, st = null, was = null, todo = [], last = "", fix = null, best = null;
var SAY = { highway:["Highway 9"], weave:["Highway 9"], mountain:["Mountain Pass"], coast:["Beach"], desert:["Desert"], offroad:["Dirt Trails"], trip:["Scenic Route"], pass:["Kestrel Pass"], tunnel:["Tunnel"], hill:["Hill Climb", 1], train:["Rail Crossing"], drawbridge:["Harbor Bridge"], police:["Docks"],
  drag:["Drag Strip", 1], pinkslip:["Drag Strip", 1], airace:["Race Track", 1], championship:["Race Track", 1], touge:["Maple Pass"], topspeed:["Salt Flats", 1], drift:["Drift Park", 1], tandem:["Drift Park", 1], rally:["Rally Stage", 1], autocross:["Autocross", 1], runway:["Airfield", 1], stunt:["Stunt Park", 1], monster:["Arena", 1], meet:["Car Meet"], parking:["Parking"] };
var KEEP = ("fuel damage money earned score loan insurance bills xp level odometer trip carKm driftScore driftChain driftBest nearMiss tireWear pads discs align dirtLevel engDmg gearboxDmg wPiston wGasket wValve wBearing wTurbo rimWear clutchWear oilLevel plugFoul coolantLow flatTire spikeDamage headlightOut engBlown pistonBroken beltBroken boxBroken brakesOut battery burnt engineFire softFlat blownWheel " +
  "deliveryLeft deliveryTime deliveryDamage0 policeGap policeTime dragTimer dragGreenAt ghostDist parkHold taxiTimer trainTimer trainPassing meetScore meetTimer hype ran tandemScore tougeGap autocrossTime conesHit planeDist planeAlt weaveScore weaveCombo weaveTimer weaveContacts heat wanted evtT topSpeed crashes takedowns jumps bridgeGapAt").split(" ");
var key = function(){ var R = window.LP_ROADS; return R && R.on ? R.id || "trip" : S.mode; }, trip = function(){ return !!(window.LP_ROADS && LP_ROADS.on); }, clamp1 = function(v, a, b){ return v < a ? a : v > b ? b : v; }, sm = function(k){ k = clamp1(k, 0, 1); return k * k * (3 - 2 * k); };
var runs = function(){ return (S.engineOn || eng().electric && S.fuel > 0) && !(S.cranking > 0) && !S.engBlown; }, dead = function(){ return S.engBlown || S.beltBroken || S.pistonBroken || S.fuel <= 0; };
var home = function(){ PWS.PW.land = null; return PWS.at("drive", 0); };
function forget(){ PWS.PW.envs.forEach(function(E){ E.tl.forEach(function(o, k){ if (k > 2.9e7 && k < 4e7) E.tl.delete(k); }); }); }      /* the hills far away are painted in pairs: this place and the next one */
function lay(b, from, cut, sign){ var P = PWS.PW; if (b && trip()) b = Object.assign({}, b, { lm:null }); T.world = true; T.legs = null; T.from = from; T.cut = cut; T.sign = sign; P.lots = b ? b.lots : null; P.land = b ? function(m){ return m < cut && m > from - 500 ? b : null; } : null; forget(); }
T.near = function(m){ var g = PLACE_ROAD.guest; return !!(g && Math.abs(m - g.at) < 4.6 || T.sign && Math.abs(m - T.sign) < 3.4); };
T.paved = function(m){ return T.world && !!PWS.PW.land && m < T.cut; };
T.clear = function(){ if (T.riding){ body.classList.remove("out-on"); OUT.dom().skip.classList.remove("on"); } if (T.world){ PWS.PW.land = PWS.PW.lots = null; forget(); } T.world = T.on = T.riding = false; T.sign = 0; PLACE_ROAD.guest = null; st = was = fix = null; todo = []; };
function stops(){ return !!(window.STARTS && STARTS.now || /^(drag|pinkslip|parking|meet)$/.test(S.mode) || window.CREWS && CREWS.run || S.career_run && !(window.__career && __career.RUN.e && __career.RUN.e.type === "police")); }
function long(k, stop){ var n = T.n[k] = (T.n[k] || 0) + 1; return stop ? n > 1 ? 60 : 86 : n > 1 ? 76 : 112; }
function keep(){ was = {}; KEEP.forEach(function(k){ if (S[k] !== undefined) was[k] = S[k]; }); was.dragState = S.dragState; var R = (S.records || {})[eng().id]; best = R ? [R, R.top] : null; }
T.out = function(place, lead){
  var m = key(), town = TOWN[m] && !lead, ring = RING.on() && !lead, came = !window.AWAY || !AWAY.where || AWAY.where === "home", again = last === m && !came; last = m;
  light(); if (NOT[m] || ring && (town || again)) return 0;
  var stop = stops(), to = S.distance, L = trip() && !S.career_run ? 0 : TOWN[m] ? 48 : long(m, stop), at = ring ? to : L ? to - L : to, q = RING.by[place];
  if (!ring) PLACE_ROAD.guest = { q:q, at:at }; T.stop = stop; T.k = m;
  if (TOWN[m]) lay(null, at, 0, 0); else lay(home(), at, at + (L ? L * .60 : 96), at + (L ? L * .36 : 60));
  S.distance = at; if (!L) return 0;
  st = { to:ring ? to + L : to, L:L, lat:S.lat, stop:stop }; T.on = true; keep(); return L; };
T.fix = function(){ fix = { d:S.distance, lat:S.lat }; };
T.ride = function(){
  if (!st) return; var K = 5; try{ K = window.__tune ? __tune.stats().t60 : 6; }catch(e){}
  st.t = 0; st.d = S.distance; st.v = Math.abs(S.speed); st.l0 = S.lat; st.acc = 0; st.a = clamp1(32 / K, 2.6, 4.6); st.b = 3.7; st.top = st.stop ? 15.5 : 17; if (!st.stop && st.lat !== undefined) st.lat = farLane(); T.riding = true; T.on = true; S.pull = { ph:"place", step:function(){}, gas:.3, ride:1 }; body.classList.add("out-on"); if (!was) keep();
};
var rest = function(k){ return !st.stop || st.to - st.d > k * st.v * st.v / st.b; };      /* still far enough from the line to speed up */
function gears(rise){
  var P = S.pull; if (eng().electric || S.shiftTimer > 0) return; if (S.auto){ if (S.autoSel !== 1) requestGear(1); return; }
  if (S.gear < 1){ inFirst(); return; } var red = eng().redline, r = Math.abs(S.speed) / WHEEL_R * effRatio(S.gear) * 9.5493, up = S.gear < 6 ? Math.abs(S.speed) / WHEEL_R * effRatio(S.gear + 1) * 9.5493 : 0;
  P.roll = st.stop && S.speed < 4 ? 1 : 0;      /* the clutch goes in before it stops */
  if (rise && rest(1) && r > red * .56 && up > eng().idle * 1.25) shift(S.gear + 1); else if (!rise && S.gear > 1 && r < eng().idle * 1.8) shift(S.gear - 1); }
function shift(g){ S.pendingGear = g; S.shiftTimer = .24; S.shiftGrind = false; S.lastShiftDir = g > S.gear ? 1 : -1; S.lastShiftAt = S.time; refreshGearUI(); }
function hands(){ var g = sliderState.gas.value || 0, b = sliderState.brake.value || 0, k = keys.KeyW || keys.ArrowUp || keys.KeyS || keys.ArrowDown, on = g > .14 || b > .14 || k; if (!on) st.up = true; return st.up && on; }
function clearWay(){ var me = st.lat === undefined ? S.lat : st.lat; S.traffic = (S.traffic || []).filter(function(t){ var r = t.dist - S.distance, mine = Math.abs(t.lat - S.lat) < .5 || Math.abs(t.lat - me) < .5 || Math.abs((t.targetLat === undefined ? t.lat : t.targetLat) - me) < .5; if (t.changeTimer !== undefined) t.changeTimer = Math.max(t.changeTimer, 3); return !(mine && (r > 24 && r < 90 || r < -30 && r > -60)) && !(st.fresh && Math.abs(r) < 34); }); st.fresh = 0; }
function go(dt){
  var q = st, P = S.pull, left = q.to - q.d, l0 = S.lat;
  if (!runs()){      /* it waits for the key, in the land you are leaving */
    if (dead()){ arrive(); return; } q.v = Math.max(0, q.v - 3 * dt); P.gas = 0; S.speed = q.v; S.distance = q.d += q.v * dt; q.w = (q.w || 0) + dt; if (q.w > .6 && !q.asked){ q.asked = 1; if (window.__engine && __engine.byHand && __engine.byHand()){ var D = OUT.dom(); D.skip.textContent = "Turn the key to start"; D.skip.classList.add("on"); } else if (!(S.cranking > 0)) try{ initAudio(); toggleEngine(); }catch(e){} } return; }
  if (q.asked){ q.asked = 0; q.w = 0; OUT.dom().skip.textContent = "Tap to skip"; }
  q.t += dt; var free = q.stop ? Math.sqrt(2 * q.b * Math.max(0, left)) : q.top, want = Math.min(q.top, free), a = clamp1((want - q.v) * 3, -q.b * 1.5, q.a * (q.v < 9 ? 1 : .72)); q.acc += (a - q.acc) * (1 - Math.exp(-dt * 7)); q.v = Math.max(q.stop ? .35 : 1, Math.min(q.v + q.acc * dt, q.stop ? Math.max(.35, free + .02) : 1e3)); q.d = Math.min(q.stop ? q.to : 1e9, q.d + q.v * dt);
  P.gas = P.roll || !rest(.5) ? 0 : q.acc > .5 ? .30 + .16 * clamp1(q.acc / 4, 0, 1) : q.acc > -.4 ? .16 : 0; S.speed = q.v; S.distance = q.d; S.latVel = 0; S.startGrace = 1; S.brake = q.acc < -.7 ? clamp1(-q.acc / 9, .12, .5) : 0;
  if (q.lat !== undefined && Math.abs(q.lat - q.l0) > .02){ var k = (q.L - left) / q.L, on = clamp1((k - .58) / .22, 0, 1); S.signal = k > .50 && on < 1 ? Math.sign(q.lat - q.l0) : 0; S.lat = q.l0 + (q.lat - q.l0) * sm(on); } else S.signal = 0;
  ROADSIDE.nose(q, l0, dt); gears(q.acc > -.3); clearWay();
  if (left <= .03 || !q.stop && left < 1) return arrive(); if (!q.stop && q.t > .5 && hands()) arrive();
}
function arrive(){
  var q = st, stop = q.stop; T.riding = false; T.on = false; S.pull = null; S.speed = stop ? 0 : q.v; if (stop) S.distance = q.to; S.brake = 0; S.yaw = 0; S.steer = 0; S.latVel = 0; S.yawVel = 0; S.signal = 0; if (q.lat !== undefined && stop) S.lat = q.lat; S.prevSpeedExt = S.speed; S._accelSm = 0; S.startGrace = 1.2; T.there();
  body.classList.remove("out-on"); OUT.dom().skip.classList.remove("on"); OUT.dom().skip.textContent = "Tap to skip"; st = null; was = null;
  if (window.STARTS && STARTS.now){ STARTS.now.t = 0; STARTS.now.at = S.distance; } if (stop && !S.auto && !eng().electric){ S.gear = 0; S.pendingGear = null; refreshGearUI(); } if (S.auto && S.engineOn) requestGear(1);
  if (dead() && window.AWAY && AWAY.stand && RING.on()) AWAY.stand(); if (window.ORDER) ORDER.clear(); updateObjective(true); if (window.__saveGame) __saveGame(); var l = todo; todo = []; l.forEach(function(f){ f(); });
}
T.there = function(){ T.on = false; if (!S.career_run && RING.on()) S.d0 = S.distance; S.topSpeed = 0; S.runStart = null; if (window.PASS && PASS.on && PASS.st) PASS.st.t0 = -1; };
T.skip = function(stay){ turn = null; PWS.PW.prev = null; if (!st) return; if (!T.riding) T.ride(); var D = OUT.dom().dark, d = st.to - S.distance; D.className = "on"; S.distance = st.d = st.to; S.speed = st.v = st.stop || stay ? 0 : st.top; if (st.lat !== undefined) S.lat = st.lat; if (stay) st.stop = true; S.traffic = (S.traffic || []).filter(function(t){ return Math.abs(t.dist - S.distance) > 46; }); arrive(); requestAnimationFrame(function(){ requestAnimationFrame(function(){ D.className = "fade"; }); }); return d; };
T.after = function(f){ if (T.on || T.riding) todo.push(f); else f(); };
T.wrap = function(run){
  if (body.classList.contains("ui-home") || window.AWAY && AWAY.on || S.replayActive || S.uiPaused && !S.traffic) return run();
  var k0 = key(), ring0 = RING.on(), d0 = S.distance, b = null, e0 = S.career_run, away = /^(dyno|mechanic|tunnel|meet)$/.test(S.mode); if (!away && PWS.PW.cur) b = PWS.biome(PWS.PW.cur, d0 + 4); if (away || !b) b = home();
  var was0 = cover(), r = run(), k = key(); if (k === k0 && !(S.career_run && S.career_run !== e0) || NOT[k] || window.AWAY && AWAY.on || body.classList.contains("ui-home") || dead() || S.chase) return r;
  var stop = stops(), ring = RING.on() && !S.career_run && !(window.CREWS && CREWS.run), L = long(k, stop), to = S.distance, at = ring ? ring0 ? d0 : 2 * RING.B : trip() && !S.career_run ? to : to - L, by = at - to; T.clear(); veil = was0; last = k;
  T.k = k; T.stop = stop; lay(b, at, at + L * .52, at + L * .30); light(); S.distance = at; if (by) (S.traffic || []).forEach(function(t){ t.dist += by; }); if (ring) RING.sync();
  st = { to:at + L, L:L, lat:S.lat, stop:stop, fresh:1 }; keep(); if (!ring && !trip() || S.career_run) st.to = to; if (!stop && MODE_INFO[k]) todo.push(function(){ say(MODE_INFO[k], true); }); var lat = S.lat; S.lat = farLane(); S.speed = runs() ? 13 : 0; T.ride(); st.lat = stop ? lat : farLane(); if (runs() && !S.auto && !eng().electric) S.gear = 3; if (runs() && S.auto && !eng().electric){ S.autoSel = 1; S.gear = 3; } refreshGearUI(); var D = OUT.dom(); D.skip.classList.toggle("on", (T.seen = (T.seen || 0) + 1) < 5); return r; };
var phys0 = physics; physics = function(dt){
  if (veil && !veil.go){ if (!busy() || (veil.t += dt) > 1.2) veil.go = performance.now(); else return; }
  if (!T.on) return phys0.apply(this, arguments);
  if (fix){ if (st && S.lat !== fix.lat) st.lat = S.lat; S.distance = fix.d; S.lat = fix.lat; S.speed = 0; fix = null; }
  var r = phys0.apply(this, arguments); if (!T.on) return r; if (was) for (var k in was) if (was[k] !== true) S[k] = was[k];      /* nothing breaks on the way, but what has been put right stays right */ if (best) best[0].top = best[1];
  if (T.riding && st) go(dt); return r; };
var veil = null, menu = false, busy = function(){ return T.riding || OUT.busy; }, ground = function(E){ return !!E.job || E.q.some(function(j){ return j[0] > 0; }); };
T.from0 = function(){ if (!menu) return false; veil = cover(); if (veil) grass(veil.cv); return !!veil; };
function grass(o){ var E = PWS.PW.cur; if (!E) return; var g = o.getContext("2d"), k = o.height / E.VH, a = Math.ceil((E.bot + (E.by[6] - E.bot) * .4) * k), b = Math.floor((E.by[6] - 1) * k), h = b - a, y = b, n = 0; if (h < 4) return; for (; y < o.height; y += h, n++){ g.save(); if (n % 2 === 0){ g.translate(0, 2 * y); g.scale(1, -1); g.drawImage(o, 0, a, o.width, h, 0, y - h, o.width, h); } else g.drawImage(o, 0, a, o.width, h, 0, y, o.width, h); g.restore(); g.fillStyle = "rgba(10,14,20," + Math.min(.34, .10 + n * .10) + ")"; g.fillRect(0, y, o.width, h); } }
var turn = null, shown = "", sameSky = function(a, b){ return (a === "desert" ? "day" : a) === (b === "desert" ? "day" : b); };
function light(){ if (shown && !NOT[S.mode] && !/^(tunnel|meet)$/.test(S.mode)) turn = { from:shown, go:0, long:0, t0:performance.now(), ready:false, q:WEA.snap() }; }
T.sky = function(c){
  if (!turn) return shown = c; var q = turn, now = performance.now(), P = PWS.PW; if (body.classList.contains("ui-home")){ turn = null; return shown = c; }
  if (q.go){ if (now - q.go > q.long * 1000) turn = null; return shown = c; }
  if (sameSky(q.from, c)){ q.to = ""; if (!veil && !OUT.busy) turn = null; return shown = c; }
  q.to = c; if (S.mode === "desert" && q.from === "day") q.from = "desert"; else if (S.mode !== "desert" && q.from === "desert") q.from = "day";
  if (!OUT.busy && !T.veiled() && (q.ready || now - q.t0 > 9e3)){ q.go = now; q.long = st ? clamp1((st.to - S.distance) / 13, 3, 7) : 4; return shown = c; }
  return shown = q.from; };
T.tint = function(c){ return turn && turn.go && T.k01() < .5 ? turn.from : c; };
T.k01 = function(){ return !turn || !turn.to && (turn.to === "" || performance.now() - turn.t0 > 1500) ? 1 : turn.go ? sm((performance.now() - turn.go) / 1000 / turn.long) : 0; };
T.mix = function(a, b){ var k = T.k01(); return (a || 0) + ((b || 0) - (a || 0)) * k; }; T.was = function(){ return turn ? turn.from : ""; }; T.turning = function(){ return turn && turn.go ? turn.long : 0; }; T.sees = function(){ return turn && (turn.to || turn.to === undefined && performance.now() - turn.t0 < 1500) ? turn.q : null; };
T.dawn = function(E, V, d){ if (!turn || !turn.to || turn.go || T.veiled()) return; var E2 = PWS.env(turn.to, V, S.mode); if (E2 === E) return; if (!E2.dawn){ E2.dawn = 1; E2.qb = -1; PWS.ahead(E2, PWS.biome(E2, d)); } else T.paint(E2, d); PWS.drain(E2, OUT.busy ? 9 : 6); turn.ready = laid(E2, d); };      /* what stands on it is painted while it is still faint */
function legs(d){
  if (!T.cut || !PWS.PW.cur) return []; if (T.legs && T.legs.cut === T.cut) return T.legs.l.filter(function(m){ return m > d; }); var e = st ? Math.max(st.to, T.cut) : T.cut + 40, l = [], was = null, m, b;
  for (m = Math.round(T.cut) + 8; m < e + 45; m += 6){ b = PWS.biome(PWS.PW.cur, m); if (b !== was) l.push(m); was = b; } T.legs = { cut:T.cut, l:l }; return legs(d); }
var laid = function(E, d){ return !ground(E) && legs(d).every(function(m){ return E.tc && E.tc[m]; }); };
T.paint = function(E, d){
  var W = PWS, q = E.q; if (ground(E)) return; var todo = legs(d).filter(function(m){ return !E.tc || !E.tc[m]; }); if (todo.length){ (E.tc = E.tc || {})[todo[0]] = 1; var rest = q.slice(); W.ahead(E, W.biome(E, todo[0])); var add = q.slice(); q.length = 0; add.filter(function(j){ return j[0] > 0; }).concat(rest, add.filter(function(j){ return !j[0]; })).forEach(function(j){ q.push(j); }); return; }
  if (!q.length) W.ahead(E, W.biome(E, d + 190)); }; T.veiled = function(){ return !!veil && !veil.go; };
function cover(){ var c = $("roadCanvas"); if (!c || !c.width) return null; var o = document.createElement("canvas"); o.width = c.width; o.height = c.height; o.getContext("2d").drawImage(c, 0, 0); return { cv:o, t:0, n:0, go:0 }; }
var draw0 = drawRoad; drawRoad = function(){
  var r = draw0.apply(this, arguments); if (!veil){ menu = body.classList.contains("ui-home"); return r; } if (!busy() && !veil.go || body.classList.contains("ui-home")){ veil = null; return r; } var P = PWS.PW, c = $("roadCanvas"), g = c.getContext("2d"), now = performance.now(), k;
  if (!veil.go && ++veil.n > 1 && P.left > 0 && P.cur && (T.world ? laid(P.cur, S.distance) : !ground(P.cur))) veil.go = now;
  k = veil.go ? 1 - (now - veil.go) / 340 : 1; if (k <= 0){ veil = null; return r; }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = k; g.drawImage(veil.cv, 0, 0, c.width, c.height); g.restore(); return r; };
var reset0 = resetMode; resetMode = function(){ if (!OUT.busy || T.world) T.clear(); return reset0.apply(this, arguments); };
var pics = new Map();
function board(E){
  var q = SAY[T.k] || ["", 0]; if (!q[0]) return null; var lit = E.G.lit > .35, id = q[0] + "|" + Math.round(E.ppm) + "|" + E.cond + "|" + E.sn, o = pics.get(id); if (o) return o; if (pics.size > 6) pics.clear();
  var p = E.ppm * .92, C = E.T[4], col = function(c, d){ return lit && d === undefined ? C.e(c) : C.c(c, d || 0); }, g, w, h = 1.62 * p, up = .95 * p, f = Math.round(.80 * p), tx = q[0]; o = document.createElement("canvas"); g = o.getContext("2d"); g.font = "800 " + f + "px 'Barlow Game',sans-serif"; var tw = g.measureText(tx).width; w = tw + 1.95 * p + (q[1] ? .86 * p : 0); o.width = Math.ceil(w + 8); o.height = Math.ceil(h + up + 8); o.ax = o.width / 2; o.ay = o.height - 2; g = o.getContext("2d"); g.imageSmoothingEnabled = false;
  var R = function(x, y, W, H, c){ g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(W)), Math.max(1, Math.round(H))); }, pw = Math.max(2, .13 * p), base = o.height - 3;
  [.20, .80].forEach(function(u){ var x = 4 + w * u - pw / 2; R(x, 4 + h * .3, pw, base - h * .3 - 4, C.c("#8a949c")); R(x, 4 + h * .3, pw * .35, base - h * .3 - 4, C.c("#b6bfc6")); R(x + pw * .8, 4 + h * .3, pw * .2, base - h * .3 - 4, C.c("#59636b")); R(x - pw * .7, base - .10 * p, pw * 2.4, .12 * p, C.c("#7d7f7c")); });
  R(4 + .05 * p, 4 + h, w - .1 * p, Math.max(2, .05 * p), C.c("#4b555d")); var ink = q[1] ? "#6a4a2c" : "#1d6b43", rr = .12 * p, br = function(x, y, W, H, r, c){ g.fillStyle = c; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + W, y, x + W, y + H, r); g.arcTo(x + W, y + H, x, y + H, r); g.arcTo(x, y + H, x, y, r); g.arcTo(x, y, x + W, y, r); g.fill(); };
  br(4, 4, w, h, rr, col("#eef1ec")); br(4 + .055 * p, 4 + .055 * p, w - .11 * p, h - .11 * p, rr * .7, col(ink)); g.globalAlpha = .10; R(4 + .06 * p, 4 + .06 * p, w - .12 * p, h * .34, "#ffffff"); g.globalAlpha = 1;
  var x = 4 + .38 * p; if (q[1]){ var n = .15 * p; for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) R(x + i * n, 4 + h / 2 - 2 * n + j * n, Math.ceil(n), Math.ceil(n), (i + j) % 2 ? col("#f4f6f2") : col("#15171b")); x += .86 * p; }
  g.fillStyle = col("#f6f8f4"); g.textBaseline = "middle"; g.textAlign = "left"; g.font = "800 " + f + "px 'Barlow Game',sans-serif"; g.fillText(tx, x, 4 + h / 2 + f * .05); x += tw + .28 * p; var y = 4 + h / 2, s = .38 * p; g.beginPath(); g.moveTo(x, y - s * .24); g.lineTo(x + s * 1.1, y - s * .24); g.lineTo(x + s * 1.1, y - s * .8); g.lineTo(x + s * 2.1, y); g.lineTo(x + s * 1.1, y + s * .8); g.lineTo(x + s * 1.1, y + s * .24); g.lineTo(x, y + s * .24); g.fill();
  pics.set(id, o); return o; }
T.draw = function(c, E, V, off){ if (!T.world || !T.sign || body.classList.contains("ui-home")) return; var x = Math.round(T.sign * E.ppm) - off; if (x < -7 * E.ppm || x > E.VW + 7 * E.ppm) return; var o = board(E), y = E.top - Math.round(E.verge * .45) + (V.hilly ? Math.round(V.ground(T.sign) - E.Y0) : 0); if (!o) return; c.fillStyle = "rgba(8,10,14,.26)"; [-.30, .30].forEach(function(u){ c.beginPath(); c.ellipse(x + o.width * u, y, .34 * E.ppm, .06 * E.ppm, 0, 0, 7); c.fill(); }); c.drawImage(o, Math.round(x - o.ax), Math.round(y - o.ay)); };
Object.defineProperty(T, "state", { get:function(){ return st; } });
return T;
})();
