window.RIDE = (function(){
"use strict";
var WHO = [
  [0,"Nora","librarian","the library","Hi! The library, please.",["This is my favorite street.","I read about cars like this one.","It's so quiet back here. Lovely."]],
  [7,"Elena","lawyer","the courthouse","Courthouse, please. I have a case at noon.",["I'll just check my notes.","You know this city well.","My coffee is still in the cup. Nice."]],
  [8,"Chase","golf coach","the golf club","The golf club. No hurry at all.",["Nice day to hit a few balls.","You have a steady hand.","My own car is in the shop again."]],
  [3,"Mika","DJ","the radio station","Radio station! I'm on air tonight.",["What a sound this engine has.","Mind if I hum?","I could sample that turn signal."]],
  [12,"Andre","photographer","the old bridge","The old bridge. The light is perfect.",["Hold it steady, I'm taking a picture.","Look at that sky!","One more shot. Got it."]],
  [16,"Walter","retired bus driver","the bus museum","The bus museum. I drove one for 40 years.",["You check your mirrors. Good.","Smooth on the gas. I like that.","We had no radio back then."]],
  [18,"Hank","rancher","the hardware store","Hardware store. Need a new gate.",["Not much room for a horse here.","My truck rides rougher than this.","City folks sure build tall."]],
  [20,"Victor","banker","the bank","The bank. I'm a little late.",["Time is money, as they say.","I'll finish this report.","Good. We might just make it."]],
  [1,"Dev","student","the college","College, please. Big test today.",["I studied all night.","Is this what a real job is like?","Do you like driving all day?"]],
  [2,"Gus","carpenter","the lumber yard","Lumber yard. Mind the potholes.",["My back likes this seat.","I built a house on this street.","Slow is smooth, smooth is fast."]],
  [9,"Amina","doctor","the clinic","The clinic, please. My shift is starting.",["Long week. This is nice.","You drive like you mean it to last.","I might close my eyes a minute."]],
  [17,"Roxy","drummer","the rehearsal room","Rehearsal room! We play on Friday.",["Tap tap. Good dashboard for drums.","Can you turn it up?","You should come to the show."]],
  [14,"Luis","gardener","the greenhouse","The greenhouse. My tomatoes need me.",["Those trees need a trim.","I like how you take the turns.","Rain would be good for the roses."]],
  [5,"Finn","skater","the skate park","Skate park! My board is in the trunk.",["Can this thing jump?","My friends won't believe this ride.","I learned a new trick yesterday."]],
  [13,"Sienna","actor","the theater","The theater. I go on in an hour.",["To be or not to be... sorry, lines.","Do I look nervous?","This feels like a movie."]],
  [21,"Claire","florist","the flower market","Flower market, please.",["I hope the tulips are in.","You keep a clean car. Mostly.","I love the city in the morning."]],
  [4,"Dana","biker","the bike shop","Bike shop. Mine broke down.",["Four wheels feel strange.","Good engine. I can hear it.","You leave space. Smart."]],
  [6,"Boris","weightlifter","the gym","The gym. Today is leg day.",["I barely fit. It's fine.","I had nine eggs for breakfast.","Strong brakes on this car."]],
  [10,"Rico","dance teacher","the dance hall","Dance hall! One, two, three.",["You drive with rhythm.","Feel the beat of the road.","Turn, step, and turn."]],
  [11,"Zora","singer","the concert hall","The concert hall. Sound check time.",["La la la. Warming up.","This seat has good acoustics.","I'll put you on the guest list."]],
  [15,"Priya","waiter","the diner","The diner. Lunch rush starts soon.",["Try the pie if you stop by.","I've been on my feet since six.","You're faster than the bus."]],
  [19,"Joy","builder","the building site","The building site, please.",["We're putting up 12 floors.","I'll fix that pothole one day.","Seat belt on. Always."]],
  [23,"Edith","grandmother","the train station","The station. My grandson is coming!",["He is seven now, can you believe it?","You're very kind to drive me.","I baked him a cake."]],
  [27,"Mr. Lane","judge","the town hall","Town hall. Keep to the limit, please.",["Very orderly driving.","I've seen many speeding tickets.","Good. Both hands on the wheel."]]
];
var SAY = {
  brake:["Whoa! Easy on the brakes!","My bag just flew off the seat!","Hey! That was sudden!","Ouch, my nose!"],
  crash:["What was that?!","You hit something!","Are we OK?!","I want to get out!"],
  fast:["Is it always this fast?","The sign said {l}, you know.","Slow down a little, please!","Everything is a blur!"],
  turn:["Hold on, hold on!","I'm sliding across the seat!","Pick a lane!"],
  air:["We're flying!","My stomach stayed back there!"], bump:["Oof. Mind the holes.","That one went through my back."],
  late:["I'm going to be late...","Can we get there today?","Is there a faster way?"], wreck:["Is this car safe?","Does that door even close?","Has this car been in a war?"], dirt:["Did you drive through a swamp?","I can't see out of the window."],
  rain:["Glad I'm not walking in this.","Careful, it's slippery."], night:["The city lights look great.","Quiet at this hour."], near:["Nearly there!","That's it, just up ahead."],
  top:["Best ride I've had all year!","Perfect. Keep the change!","I'll ask for you next time!"], ok:["Thanks. Here you go.","Thank you, bye!"], low:["Well, we made it. Just.","Here. I need to sit down."], bad:["Never again!","I'm walking home!","I want my nerves back!"], left:["Hey! I was waiting!","Taxi! Taxi! Oh, come on!"]
};
var $ = function(i){ return document.getElementById(i); }, L = window.LIFE, R = null, ghosts = [], recent = [], box = $("rideBox"), cv = box.firstElementChild, say = $("rideSay"), H = null;
var api = { busy:false, paid:null, stars:0, trips:0 };
var clamp01 = function(v){ return v < 0 ? 0 : v > 1 ? 1 : v; }, ez = function(v){ v = clamp01(v); return v * v * (3 - 2 * v); }, pick = function(a){ return a[Math.floor(Math.random() * a.length)]; };
var key = function(a, r){ return "p" + (r || R).p[0] + "_" + a; };
function ready(p){ var k = "p" + p[0] + "_"; if (!L.has(k + "hail")) return false; return true; }
function choose(){
  var a = WHO.filter(function(p){ return ready(p) && recent.indexOf(p[0]) < 0; }); if (!a.length) a = WHO.filter(ready); if (!a.length) return null;
  var p = pick(a); recent.push(p[0]); if (recent.length > 12) recent.shift(); return p; }
function fresh(){
  var p = choose(); if (!p) return; R = { p:p, st:"wait", t:0, at:S.taxiDist, mood:72, talk:0, chat:0, flip:Math.random() < .5, dv:0, v:Math.abs(S.speed || 0), dmg:S.damage || 0, face:0, faceT:0, off:Math.random() * 9 };
  L.want(key("hail"), key("walk"), key("getin"), key("face")); }
function speak(txt, tone, secs){
  if (!R) return; say.innerHTML = ""; var b = document.createElement("b"); b.textContent = R.p[1]; say.appendChild(b); say.appendChild(document.createTextNode(txt)); say.className = "on" + (tone ? " " + tone : ""); R.talk = secs || 3.2; R.quiet = 0; R.lip = Math.min(2.4, .5 + txt.length * .045); }
function face(f, s){ R.face = f; R.faceT = s; }
function react(kind, cost, f){
  if (R.cool && R.cool[kind] > L.t) return; (R.cool = R.cool || {})[kind] = L.t + (kind === "fast" ? 9 : 3.5); R.mood = Math.max(0, Math.min(100, R.mood - cost)); face(f, cost > 9 ? 2.4 : 1.7);
  speak(pick(SAY[kind]).replace("{l}", Math.round((typeof speedLimit === "function" ? speedLimit() : 18) * 2.237)), cost > 0 ? "bad" : ""); if (cost > 5) gasp(); }
function thump(){ burst({ type:"lowpass", freq:420, freqEnd:90, gain:.34, dur:.14 }); burst({ type:"bandpass", freq:1900, gain:.07, dur:.04, delay:.012 }); }
function latch(){ burst({ type:"bandpass", freq:2600, q:3, gain:.10, dur:.03 }); burst({ type:"bandpass", freq:900, q:2, gain:.09, dur:.07, delay:.05 }); }
function step(){ burst({ type:"lowpass", freq:700, freqEnd:200, gain:.05, dur:.05 }); }
function gasp(){ burst({ type:"bandpass", freq:1300, freqEnd:2300, q:4, gain:.08, dur:.26 }); }
function feel(dt){
  var v = Math.abs(S.speed || 0), a = (v - R.v) / Math.max(dt, .001); R.v = v; R.dv += (a - R.dv) * Math.min(1, dt * 8);
  var lim = typeof speedLimit === "function" ? speedLimit() : 18, dm = (S.damage || 0) - R.dmg; R.dmg = S.damage || 0;
  if (dm > 1.2) react("crash", 10 + Math.min(16, dm), 7 + (Math.random() < .5 ? 1 : 0));
  else if (S.airborne && !R.air){ react("air", R.p[1] === "Finn" ? -12 : 7, R.p[1] === "Finn" ? 6 : 8); }
  else if (R.dv < -6.6 && v > 1) react("brake", 6, 8);
  else if (Math.abs(S.latAccel || 0) > 6.2 && v > 8) react("turn", 4, 7);
  else if (v > lim + 6.5) { R.mood -= dt * (R.p[1] === "Finn" || R.p[1] === "Roxy" ? -.6 : 1.1); if (v > lim + 9) react("fast", 2, 3); }
  else if (v > 5) R.mood = Math.min(100, R.mood + dt * .55);
  R.air = S.airborne; if (S.taxiTimer > 62) R.mood -= dt * .5; R.mood = Math.max(0, R.mood);
  R.quiet = (R.quiet || 0) + dt; var left = S.taxiDist - S.distance;
  if (R.quiet > 6.5 && R.talk <= 0){
    if (left < 150 && left > 0 && !R.near){ R.near = 1; speak(pick(SAY.near)); }
    else if (S.taxiTimer > 60 && !R.late){ R.late = 1; speak(pick(SAY.late), "bad"); face(9, 2); }
    else if ((S.damage || 0) > 55 && !R.wr){ R.wr = 1; speak(pick(SAY.wreck), "bad"); face(3, 2); }
    else if ((S.dirtLevel || 0) > .7 && !R.dr){ R.dr = 1; speak(pick(SAY.dirt)); face(3, 2); }
    else if (/rain|storm/.test(S.cond) && !R.ra){ R.ra = 1; speak(pick(SAY.rain)); }
    else if (S.cond === "night" && !R.ni){ R.ni = 1; speak(pick(SAY.night)); face(2, 2.5); }
    else if (R.chat < R.p[5].length && R.mood > 38){ speak(R.p[5][R.chat++], R.mood > 80 ? "good" : ""); if (R.mood > 70) face(6, 2.6); }
    else R.quiet = 0; }
}
function mirror(v){
  var c = cv.getContext("2d"), t = L.t, W = 256, h = 156, sp = Math.abs(S.speed || 0), nt = v.night; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, h);
  c.fillStyle = "#17181c"; c.beginPath(); c.roundRect(118, 0, 20, 22, 4); c.fill(); c.fillStyle = "#0e0f13"; c.beginPath(); c.roundRect(2, 14, 252, 132, 34); c.fill(); c.fillStyle = "#4a505c"; c.beginPath(); c.roundRect(5, 17, 246, 126, 31); c.fill();
  c.save(); c.beginPath(); c.roundRect(11, 23, 234, 114, 26); c.clip();
  c.fillStyle = nt ? "#141a2e" : /rain|storm|fog/.test(S.cond) ? "#8d99a5" : "#a9cfe4"; c.fillRect(0, 0, W, h); R.run = (R.run || 0) + sp * L.dt * .11;
  for (var s = -1; s < 2; s += 2) for (var i = 0; i < 7; i++){ var z = 1 - ((i / 7 + R.run) % 1), q = z * z, x = 128 + s * (12 + q * 170), w = 10 + q * 60, y = 74 - 12 - q * 96; c.fillStyle = (nt ? ["#232c48","#2c2f45","#1f2a3d","#33304a"] : ["#8a7a6e","#7391a6","#a08a72","#6f7f8c"])[(i + (s > 0 ? 2 : 0)) % 4]; c.fillRect(s > 0 ? x : x - w, y, w, 84 - y); if (z > .3){ c.fillStyle = nt ? "#ffd98a" : "rgba(255,255,255,.35)"; for (var k = 0; k < 3; k++) c.fillRect((s > 0 ? x + w * .3 : x - w * .7), y + 8 + k * 17 * q + k * 5, w * .26, 5 * q + 2); } }
  c.fillStyle = nt ? "#1b1e27" : "#565b63"; c.beginPath(); c.moveTo(116, 72); c.lineTo(140, 72); c.lineTo(256, 137); c.lineTo(0, 137); c.fill();
  c.fillStyle = "#1d2026"; c.fillRect(0, 100, W, 50); c.fillStyle = "#2c3038"; c.beginPath(); c.roundRect(20, 84, 96, 70, 14); c.roundRect(140, 84, 96, 70, 14); c.fill(); c.fillStyle = "#383d47"; c.fillRect(30, 88, 76, 3); c.fillRect(150, 88, 76, 3); c.strokeStyle = "#1d2026"; c.lineWidth = 9; c.strokeRect(8, 20, 240, 86);
  var sh = Math.max(-1, Math.min(1, (S.latAccel || 0) / 7)), nod = Math.max(-1, Math.min(1, R.dv / 9)); R.sx = (R.sx || 0) + (sh * 16 - (R.sx || 0)) * Math.min(1, L.dt * 6); R.sy = (R.sy || 0) + (nod * -7 - (R.sy || 0)) * Math.min(1, L.dt * 7);
  var f = R.faceT > 0 ? R.face : R.lip > 0 ? (Math.floor(t * 7) % 2 ? 4 : 5) : R.mood < 30 ? 9 : (t + R.off) % 4.1 < .14 ? 1 : (t + R.off) % 11 > 8.4 ? 2 : (t + R.off) % 17 < 1.7 ? 3 : R.mood > 82 ? 6 : 0;
  if (R.faceT > 0 && f > 6 && f < 9) f = 7 + Math.floor(t * 6) % 2; if (R.faceT > 0 && R.lip > 0 && f === 6 && Math.floor(t * 7) % 2) f = 4;
  L.face(c, key("face"), f, 74 + R.sx, 22 + Math.sin(t * 9) * Math.min(1.4, sp * .05) - R.sy, 126, 126, false);
  if (nt){ c.fillStyle = "rgba(10,14,40," + (.30 - .16 * Math.max(0, Math.sin(R.run * 9))).toFixed(2) + ")"; c.fillRect(0, 0, W, h); }
  var g = c.createLinearGradient(0, 20, 130, 137); g.addColorStop(0, "rgba(255,255,255,.26)"); g.addColorStop(.42, "rgba(255,255,255,.05)"); g.addColorStop(.43, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, W, h); c.restore();
  var n = R.mood / 20; c.fillStyle = "#0e0f13"; c.beginPath(); c.roundRect(58, 128, 140, 27, 12); c.fill();
  for (var j = 0; j < 5; j++){ var cx = 78 + j * 25, on = clamp01(n - j + .35); star(c, cx, 141, 10, "#3b4049"); if (on > .3) star(c, cx, 141, 10 * (.6 + .4 * on), R.mood < 35 ? "#ff6a4a" : "#ffc82e"); }
}
function star(c, x, y, r, col){ c.fillStyle = col; c.beginPath(); for (var i = 0; i < 10; i++){ var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }
function doorAt(h){ var W = h.noseX - h.tailX, T = h.wy - h.roofY; return { x0:h.tailX + W * .2415, x1:h.tailX + W * .3535, y0:h.roofY + T * .075, y1:h.roofY + T * .80, sill:h.beltY, W:W }; }
var grab = document.createElement("canvas");
function door(c, h, open, inside){
  var d = doorAt(h), M = c.getTransform(), w = d.x1 - d.x0, H0 = d.y1 - d.y0, s = M.a, gx = Math.round(d.x0 * s + M.e), gy = Math.round(d.y0 * s + M.f), gw = Math.round(w * s), gh = Math.round(H0 * s); if (gw < 4 || gx < 0 || gx + gw > c.canvas.width) return;
  if (grab.width !== gw || grab.height !== gh){ grab.width = gw; grab.height = gh; } var g = grab.getContext("2d"); g.clearRect(0, 0, gw, gh); g.drawImage(c.canvas, gx, gy, gw, gh, 0, 0, gw, gh);
  c.fillStyle = "#0c0d11"; c.beginPath(); c.moveTo(d.x0 + w * .14, d.y0 + H0 * .03); c.lineTo(d.x1 - w * .02, d.y0); c.lineTo(d.x1, d.y1); c.lineTo(d.x0 + w * .06, d.y1); c.lineTo(d.x0 + w * .02, d.y0 + H0 * .42); c.fill();
  c.fillStyle = "#3a2f2a"; c.fillRect(d.x0 + w * .10, d.y0 + H0 * .34, w * .28, H0 * .40); c.fillStyle = "#4b3d36"; c.fillRect(d.x0 + w * .10, d.y0 + H0 * .62, w * .74, H0 * .15); c.fillStyle = "rgba(255,226,160," + (.22 * open).toFixed(2) + ")"; c.fillRect(d.x0 + w * .12, d.y0 + H0 * .05, w * .84, H0 * .88);
  if (inside) inside(d);
  var a = open * 1.18, k = Math.cos(a), o = Math.sin(a) * w; c.save(); c.imageSmoothingEnabled = false; c.transform(k, -Math.sin(a) * .26, 0, 1, d.x1 - w * k, d.y0 + o * .26);
  c.drawImage(grab, 0, 0, w, H0); c.fillStyle = "rgba(8,10,14," + (.30 * open).toFixed(2) + ")"; c.fillRect(0, H0 * .33, w, H0 * .67); c.fillStyle = "rgba(10,12,16,.85)"; c.fillRect(0, H0 * .36, Math.max(.5, w * .05), H0 * .64); c.restore(); }
function curbY(v, d){ return v.yOf(d, 0) + v.bot + v.ppm * .20; }
function next(st){ R.st = st; R.t = 0; }
api.scene = function(){ if (S.mode !== "taxi" || S.replayActive) return false; if (!R) fresh(); return !!(R && L.ready(key("hail")) && L.ready(key("walk")) && L.ready(key("getin"))); };
api.go = function(apply){
  if (api.busy || !R || !H) return; api.apply = apply; api.busy = true; api.fast = 1; S.contextAction = null;
  if (S.taxiState === "pickup"){ next("walk"); R.d0 = S.taxiDist; }
  else { next("out"); L.want(key("pay"), key(R.mood < 30 ? "angry" : "wave")); latch(); } };
function done(){ api.busy = false; api.apply = null; }
api.reset = function(){ done(); R = null; ghosts = []; bubble = null; H = null; box.classList.remove("on"); say.className = ""; };
function tick(v){
  var dt = L.dt * (api.busy ? api.fast : 1), car = H; R.t += dt; if (R.talk > 0 && (R.talk -= L.dt) <= 0) say.className = ""; if (R.lip > 0) R.lip -= L.dt; if (R.faceT > 0) R.faceT -= L.dt;
  if (api.busy){ L.hold = performance.now() + 260; if ((S.throttle || 0) > .5) api.fast = 2.6; if (!car || S.wreck){ var ap = api.apply; done(); if (ap) ap(.7); return; } }
  var dm = S.distance + ((car ? (doorAt(car).x0 + doorAt(car).x1) / 2 : v.playerX) - v.playerX) / v.ppm;
  if (R.st === "wait"){
    if (S.taxiState !== "pickup"){ R = null; return; }
    if (Math.abs(S.taxiDist - R.at) > 1){ if (S.distance > R.at){ ghosts.push({ k:"p" + R.p[0] + "_angry", d:R.at, t:0, life:7, flip:false }); } R = null; return; } }
  else if (R.st === "walk"){ var len = Math.max(.7, Math.min(2.8, Math.abs(dm - R.d0) / 2.7)); R.k = clamp01(R.t / len); R.len = len; var q = Math.floor(R.t * 3.4); if (q !== R.sq){ R.sq = q; step(); } if (R.k >= 1){ next("open"); latch(); } }
  else if (R.st === "open"){ if (R.t > .34) next("in"); }
  else if (R.st === "in"){ if (R.t > .62 && !R.dipped){ R.dipped = 1; L.dip = 2.2; } if (R.t > 1.02) next("shut"); }
  else if (R.st === "shut"){ if (R.t > .24){ thump(); L.dip = Math.max(L.dip, 1.1); next("ride"); R.dmg = S.damage || 0; R.v = 0; var a = api.apply; done(); if (a) a(1); speak(R.p[4], "", 4.2); face(6, 1.4); box.classList.add("on"); } }
  else if (R.st === "ride"){ if (S.taxiState !== "dropoff"){ R = null; box.classList.remove("on"); return; } feel(L.dt); }
  else if (R.st === "out"){ if (R.t > 1.36){ thump(); next("pay"); box.classList.remove("on"); } }
  else if (R.st === "pay"){ if (R.t > 1.28 && !R.got){ R.got = 1; var m = R.mood >= 85 ? 1.3 : R.mood >= 60 ? 1 : R.mood >= 35 ? .7 : .35, ap2 = api.apply; done(); if (ap2) ap2(m); bill(); }
    if (R.t > 1.5){ ghosts.push({ k:key(R.mood < 35 ? "angry" : "wave"), d:R.pd, lat:R.py, t:0, life:9, flip:false, p:R.p, walk:1 }); R = null; } }
}
var bubble = null;
function bill(){ var st = Math.max(1, Math.min(5, Math.ceil(R.mood / 20))); api.stars += st; api.trips++; bubble = { t:0, d:R.pd, stars:st, txt:pick(SAY[st > 4 ? "top" : st > 2 ? "ok" : st > 1 ? "low" : "bad"]), pay:api.paid, bad:st < 3 }; }
function sign(c, x, y, v, t, txt, col){   /* a round sign over the stop */
  var u = v.ppm / 28, b = Math.sin(t * 4) * 2 * u; c.save(); c.translate(x, y + b); c.font = "800 " + (8.5 * u).toFixed(1) + "px sans-serif"; var w = c.measureText(txt).width + 12 * u; c.fillStyle = "#14161c"; c.beginPath(); c.roundRect(-w / 2 - u, -13 * u, w + 2 * u, 14 * u, 4 * u); c.moveTo(-5 * u, 0); c.lineTo(5 * u, 0); c.lineTo(0, 7 * u); c.fill();
  c.fillStyle = col; c.beginPath(); c.roundRect(-w / 2, -12 * u, w, 12 * u, 3 * u); c.moveTo(-3.6 * u, -.5 * u); c.lineTo(3.6 * u, -.5 * u); c.lineTo(0, 5 * u); c.fill(); c.fillStyle = "#14161c"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, 0, -5.6 * u); c.restore(); }
L.on(function(layer, c, v, hero){
  if (S.mode === "taxi" && S.replayActive){ box.classList.remove("on"); return; }
  if (R && R.st === "ride" && layer === "back" && S.taxiState === "dropoff") box.classList.add("on");
  if (S.mode !== "taxi"){ if (R || ghosts.length || bubble){ R = null; ghosts = []; bubble = null; done(); } box.classList.remove("on"); return; }
  var o = { night:v.night }, y;
  if (layer === "back"){ if (!R) fresh(); if (R) tick(v); return; }
  if (layer === "car"){ H = hero; if (!R || !hero) return;
    if (R.st === "ride" || R.st === "shut" || (R.st === "out" && R.t < .3)){                /* seen in the back window */
      var d = doorAt(hero), w = d.x1 - d.x0, k = "p" + R.p[0] + "_face", p = LIFE_PICS[k], s = v.ppm / 236 * 1.0, hh = p[1] * s; c.save(); c.beginPath(); c.moveTo(d.x0 + w * .30, d.y0 + 1); c.lineTo(d.x1 - w * .06, d.y0 + 1); c.lineTo(d.x1 - w * .09, d.sill - .5); c.lineTo(d.x0 + w * .17, d.sill - .5); c.clip(); c.globalAlpha = v.night ? .5 : .74;
      L.face(c, k, R.faceT > 0 && R.face > 6 && R.face < 9 ? R.face : 2, d.x0 + w * .55 - p[0] * s / 2 - (R.sy || 0) * .12, d.sill - hh * .80, p[0] * s, hh, false); c.globalAlpha = .20; c.fillStyle = "#bfe0f0"; c.beginPath(); c.moveTo(d.x0 + w * .55, d.y0); c.lineTo(d.x0 + w * .72, d.y0); c.lineTo(d.x0 + w * .5, d.sill); c.lineTo(d.x0 + w * .33, d.sill); c.fill(); c.restore(); }
    var op = R.st === "open" ? ez(R.t / .34) : R.st === "in" ? 1 : R.st === "shut" ? 1 - ez(R.t / .24) : R.st === "out" ? (R.t < .3 ? ez(R.t / .3) : R.t < 1.14 ? 1 : 1 - ez((R.t - 1.14) / .22)) : 0; if (op > .01) door(c, hero, op, function(d){
      var u = R.st === "in" ? R.t / 1.0 : R.st === "out" ? 1 - (R.t - .22) / .85 : -1; if (u < .56 || u > 1.02) return; body(c, v, hero, u, d, true); }); return; }
  if (R && hero){
    if (R.st === "wait"){ var x = v.onX(R.at); if (x > -40 && x < v.VW + 40){ y = curbY(v, R.at); var near = Math.abs(S.distance - R.at) < 90, hk = key("hail"), T = (L.t + R.off) % 3.2; L.draw(c, hk, near || T < 1.6 ? L.at(hk, L.t) : 0, x, y, v.ppm, { night:v.night, flip:R.flip && S.distance < R.at }); sign(c, x, y - 2.12 * v.ppm, v, L.t, "TAXI!", "#ffc82e"); } }
    else if (R.st === "walk"){ var dd = doorAt(hero), x1 = (dd.x0 + dd.x1) / 2, x0 = v.onX(R.d0), y0 = curbY(v, R.d0), y1 = hero.wy + v.ppm * .10, e = R.k; x = x0 + (x1 - x0) * e; y = y0 + (y1 - y0) * ez((e - .1) / .9); L.draw(c, key("walk"), L.at(key("walk"), R.t * Math.max(.9, Math.min(1.5, Math.abs(x1 - x0) / v.ppm / R.len / 1.5))), x, y, v.ppm, { night:v.night, flip:x1 < x0 }); }
    else if (R.st === "open") body(c, v, hero, 0, null);
    else if (R.st === "in"){ if (R.t < .56) body(c, v, hero, R.t, null); }
    else if (R.st === "out" && R.t > .55){ var u2 = 1 - (R.t - .22) / .85; body(c, v, hero, Math.max(0, u2), null); }
    else if (R.st === "pay"){ var d2 = doorAt(hero), xa = (d2.x0 + d2.x1) / 2, xb = hero.tailX + (hero.noseX - hero.tailX) * .45, g = ez(R.t / .42); x = xa + (xb - xa) * g; y = hero.wy + v.ppm * .10; R.pd = S.distance + (x - v.playerX) / v.ppm; R.py = 0; if (R.t < .42) L.draw(c, key("walk"), L.at(key("walk"), R.t * 1.1), x, y, v.ppm, o); else L.draw(c, key("pay"), L.at(key("pay"), (R.t - .42) * 1.1, true), x, y, v.ppm, o); }
    if (S.taxiState === "dropoff" && R.st === "ride"){ x = v.onX(S.taxiDist); if (x > -60 && x < v.VW + 60) sign(c, x, curbY(v, S.taxiDist) - 1.5 * v.ppm, v, L.t, R.p[3].replace(/^the /, "").toUpperCase(), "#58e08a"); }
  }
  for (var i = ghosts.length - 1; i >= 0; i--){ var q = ghosts[i]; q.t += L.dt; x = v.onX(q.d); if (q.t > q.life || x < -80){ ghosts.splice(i, 1); continue; }
    var yc = curbY(v, q.d); if (q.walk){ if (q.t < 1.1){ var up = ez(q.t / 1.1); L.draw(c, q.k.replace(/_\w+$/, "_walk"), L.at(q.k.replace(/_\w+$/, "_walk"), q.t), x + up * .5 * v.ppm, hero ? hero.wy + v.ppm * .1 + (yc - hero.wy - v.ppm * .1) * up : yc, v.ppm, o); continue; } x += .5 * v.ppm; if (q.t > 4.4){ x += (q.t - 4.4) * 1.45 * v.ppm; var kw = q.k.replace(/_\w+$/, "_walk"); L.draw(c, kw, L.at(kw, q.t), x, yc, v.ppm, { night:v.night, a:clamp01(q.life - q.t) }); continue; } }
    L.draw(c, q.k, L.at(q.k, q.t), x, yc, v.ppm, { night:v.night, a:clamp01(q.life - q.t) }); }
  if (bubble){ bubble.t += L.dt; if (bubble.t > 3.6){ bubble = null; } else card(c, v, bubble); }
  if (R && (R.st === "ride" || R.st === "shut") && layer === "front" && R.st === "ride") mirror(v);
});
function body(c, v, h, u, d, inside){                                  /* u 0 beside the door, 1 sitting in it */
  var k = key("getin"), D = d || doorAt(h), x = (D.x0 + D.x1) / 2, q = clamp01(u), y = h.wy + v.ppm * .10 - ez((q - .45) / .5) * v.ppm * .16; c.save(); if (inside && u > .8){ c.beginPath(); c.rect(D.x0, D.y0, D.x1 - D.x0 + v.ppm * .22 * (1 - ez((u - .8) / .2)), D.y1 - D.y0 + v.ppm * .5 * (1 - ez((u - .8) / .2))); c.clip(); } L.draw(c, k, L.at(k, q * L.len(k), true), x - ez((q - .5) / .5) * v.ppm * .10, y, v.ppm, { night:v.night, noShade:u > .7 }); c.restore(); }
function card(c, v, b){                                              /* what you got, over their head */
  var u = v.ppm / 28, x = Math.max(80 * u, Math.min(v.VW - 80 * u, v.onX(b.d))), y = (H ? H.roofY : v.roadY0 - 50 * u) - 8 * u, k = b.t < .2 ? ez(b.t / .2) : b.t > 3.3 ? clamp01((3.6 - b.t) / .3) : 1; c.save(); c.translate(x, y); c.scale(k, k); c.font = "700 " + (9 * u).toFixed(1) + "px sans-serif"; c.textBaseline = "middle"; var w = Math.max(76 * u, c.measureText(b.txt).width + 14 * u), hh = 27 * u;
  c.fillStyle = "#17181c"; c.beginPath(); c.roundRect(-w / 2 - 1.2 * u, -hh - 1.2 * u, w + 2.4 * u, hh + 2.4 * u, 5 * u); c.moveTo(-5 * u, 0); c.lineTo(5 * u, 0); c.lineTo(0, 7.5 * u); c.fill(); c.fillStyle = b.bad ? "#ffd9d2" : "#f7f4ea"; c.beginPath(); c.roundRect(-w / 2, -hh, w, hh, 4 * u); c.moveTo(-3.5 * u, -u); c.lineTo(3.5 * u, -u); c.lineTo(0, 5 * u); c.fill();
  c.fillStyle = "#17181c"; c.textAlign = "center"; c.fillText(b.txt, 0, -hh + 8 * u); for (var i = 0; i < 5; i++){ var on = i < b.stars && b.t > .3 + i * .12; star(c, -w / 2 + (10 + i * 8.6) * u, -8.5 * u, 4 * u, on ? "#e8a200" : "#c9c4b6"); }
  if (b.pay){ c.textAlign = "right"; c.fillStyle = "#1f7a42"; c.font = "800 " + (9.5 * u).toFixed(1) + "px sans-serif"; c.fillText("+" + fmtMoney(b.pay[0] + b.pay[1]), w / 2 - 6 * u, -8.2 * u); } c.restore(); }
if (window.LPK && LPK.onLeave) LPK.onLeave(["mode:taxi"], function(){ L.drop(/^p\d+_/); });
api.dbg = function(){ return R && [R.st, R.p[1], Math.round(R.mood), +R.t.toFixed(2)]; }; api.set = function(i){ var p = WHO.find(function(q){ return q[0] === i; }); recent = []; R = null; var b = WHO; WHO = [p]; fresh(); WHO = b; return p[1]; };
return api; })();
