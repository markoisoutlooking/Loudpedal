
/* =====================================================================
   TIRES, WHEELS AND BRAKES, corner by corner.
   Tires: air shrinks in the cold and swells with heat (about a pound per
   square inch for every 6 degrees). Soft tires roll heavily, run hot and
   wear their edges; hard ones wear the middle and grip less. Nails let
   the air out slowly, locked wheels leave a flat spot that thumps.
   Brakes: a night in the rain leaves rust that the first stops scrape
   off, puddles leave a film that costs the first moment, new pads want
   some easy stops, water in the fluid boils on a long descent and the
   pedal goes soft, and stopping on glowing discs makes them uneven.
   Shocks: worn ones let the tires leave the road on bumps.
   Pressures are kept cold, at 20 degrees, in REAL.R.psi [FL, FR, RL, RR].
   ===================================================================== */
(function(){
"use strict";
var X = REAL, tell = X.tell, put = X.put, NAMES = ["Front left","Front right","Rear left","Rear right"], CR = Math.random;
/* what the gauge shows now: cold pressure plus what heat adds (the gas law, with the air around it) */
function hot(r, i, t){ t = t === undefined ? r.tTire : t; return Math.max(0, (r.psi[i] + 14.7) * (273 + t) / 293 - 14.7); }
/* the pressure this car wants when cold. The tuning page moves it (S.tirePressure, 32 = standard) */
var want = function(){ return 33 + ((S.tirePressure || 32) - 32); };
var low = function(r){ var m = 99; for (var i = 0; i < 4; i++) m = Math.min(m, r.psi[i]); return m; };
var aids = function(){ return carHasAids(); };
var phase = 0, bump = 0, thump = 0, lastV = 0;
X.sys("tires", {
  NAMES:NAMES, hot:hot, want:want, low:low,
  slow:function(d, r){
    var v = Math.abs(S.speed), km = v > .5 && S.mode !== "dyno" ? v * d / 1000 : 0, W = want(), sum = 0, worst = 0, side = 0, i;
    for (i = 0; i < 4; i++){
      if (r.nail[i]) r.psi[i] = Math.max(6, r.psi[i] - d * .010 * r.nail[i] * (v > 2 ? 1 : .3)); r.psi[i] = Math.max(6, r.psi[i] - d * 2e-6);
      var off = (r.psi[i] - W) / W, q = off < 0 ? -off : off * .8; sum += q; worst = Math.max(worst, -off); side += (i % 2 ? 1 : -1) * -off;
      /* driven and steered wheels wear faster, wrong pressure and bad alignment faster still */
      var fr = i < 2, dr = S.drivetrain === "awd" || S.drivetrain === "fwd" === fr; r.tread[i] = Math.min(1, r.tread[i] + km / 900 * (fr ? 1.15 : .8) * (dr ? 1.3 : 1) * (1 + 2.5 * q) * (1 + Math.abs(r.toe) * (fr ? 2 : 0)) + d * .0012 * (S.slip > .5 && dr && v > 2 ? 1 : 0));
    }
    sum /= 4; var soft = clamp(worst - .10, 0, .7); put("grip", "psi", 1 - clamp(sum - .06, 0, .6) * .42 - soft * .12); put("drag", "psi", v > 1 ? effMass() * 9.81 * .011 * clamp(-avgOff(r, W) - .05, 0, .8) * 1.5 : 0);
    if (soft > .12 && v > 22) S.tireTemp = Math.min(150, S.tireTemp + d * soft * 6); if (soft > .45 && v > 30 && S.tireTemp > 105 && CR() < d * .02) flat();
    if (low(r) < 9 && !S.flatTire) flat(); put("grip", "tread", 1 - .05 * clamp(Math.max.apply(0, r.tread) - .6, 0, .4) / .4);
    /* one soft side pulls the car over a little */
    if (Math.abs(side) > .12 && v > 6 && !S.flatTire) S.latVel += clamp(side, -.6, .6) * d * .16;
    if (aids() && worst > .20 && X.street()) { tell("tpms", 260, "Tire pressure is low: " + NAMES[r.psi.indexOf(low(r))].toLowerCase() + ", " + Math.round(hot(r, r.psi.indexOf(low(r)))) + " psi.", false); }
    /* nails lie on building sites, in the junkyard and on the shoulder */
    if (v > 4 && X.street() && !S.flatTire && CR() < km * .010 * (Math.abs(S.lat) > 1.05 ? 6 : 1)){ i = Math.floor(CR() * 4); if (!r.nail[i]) r.nail[i] = .3 + .7 * CR(); }
    if (S.lockF > .8 && v > 8 && !(S.cond === "rain" || S.cond === "snow" || S.cond === "storm")) r.flatSpot[CR() < .5 ? 0 : 1] = Math.min(1, r.flatSpot[0] + d * .16);
    /* shocks: every hard landing takes something */
    if (S.airborne) r.air0 = 1; else if (r.air0){ r.air0 = 0; r.shocks = Math.min(1, r.shocks + .02); r.mounts = Math.min(1, r.mounts + .01); } if (S.offroad || /^(offroad|rally)$/.test(S.mode)) r.shocks = Math.min(1, r.shocks + km * .0025); r.shocks = Math.min(1, r.shocks + km * .00035);
    put("grip", "shocks", 1 - .10 * clamp((r.shocks - .35) / .6, 0, 1) * clamp(v / 22, 0, 1)); if (r.shocks > .7) tell("shock", 500, "It keeps bouncing after every bump. The shocks are worn out.", false);
  },
  step:function(dt, r){
    var v = Math.abs(S.speed); if (v < 2 || S.airborne) return; phase += v / .33 * dt; var f = Math.max(r.flatSpot[0], r.flatSpot[1], r.flatSpot[2], r.flatSpot[3]);
    if (f > .2){ var n = Math.floor(phase / 6.283); if (n !== thump){ thump = n; S.shake = Math.max(S.shake, .05 * f * clamp(1.4 - v / 30, .2, 1)); } }
    if (r.shocks > .4 && v > 12){ bump += dt * (3.2 + v * .03); var k = (r.shocks - .4) * .0035 * Math.sin(bump * 2.1) * clamp(v / 30, 0, 1); S.pitch = (S.pitch || 0) + k * dt * 14; }
  },
  back:function(r, m){ var h = m / 60, i; for (i = 0; i < 4; i++) if (r.nail[i]) r.psi[i] = Math.max(8, r.psi[i] - h * .28 * r.nail[i]); else r.psi[i] = Math.max(20, r.psi[i] - h * .0022); r.tTire = Math.min(r.tTire, 60); }
});
function avgOff(r, W){ return ((r.psi[0] + r.psi[1] + r.psi[2] + r.psi[3]) / 4 - W) / W; }
function flat(){ if (S.flatTire) return; S.flatTire = true; S.shake = Math.max(S.shake, .5); if (window.sfx) sfx("tire_pop", { gain:.6 }); tell("flat", 5, "A tire has run out of air.", true); var r = X.R; if (r){ r.nail = [0, 0, 0, 0]; r.psi = r.psi.map(function(p){ return Math.max(p, 30); }); } }

/* ================= brakes ================= */
/* fresh fluid boils at 230 degrees, with 3% water at 140 */
var boil = function(r){ return 230 - 90 * clamp(r.fluidWater / 3.4, 0, 1.6) * .95; };
var film = 0, squeal = 0, judder = 0;
X.sys("brakes", {
  boil:boil, film:function(){ return film; },
  slow:function(d, r){
    var v = Math.abs(S.speed), b = S.brake, t = S.brakeTemp || 40, wetR = S.cond === "rain" || S.cond === "storm";
    /* the discs carry water when it rains; braking and heat wipe it off */
    film = clamp(film + d * ((wetR && v > 6 ? .10 : -.05) - (b > .08 && v > 2 ? 1.6 : 0) - clamp((t - 90) / 120, 0, 1)), 0, 1);
    if (r.rust > 0 && b > .1 && v > 2){ r.rust = Math.max(0, r.rust - d * .16 * b * clamp(v / 12, .3, 1.5)); if (r.rust > .25 && S.time - squeal > 6){ squeal = S.time; if (window.sfx) sfx("scrape_metal", { gain:.16, rate:.8 }); tell("rust", 900, "Rust on the discs from standing. A few stops scrape it off.", false); } }
    /* new pads: gentle stops lay them in. Standing on them before that glazes them */
    if (r.bed < 1 && b > .15 && v > 6){ if (t > 420 && r.bed < .8) r.glaze = Math.min(1, r.glaze + d * .05); else r.bed = Math.min(1, r.bed + d * .035 * b); }
    if (t > 640 && b > .5) r.glaze = Math.min(1, r.glaze + d * .012); if (r.glaze && t > 160 && t < 420 && b > .2) r.glaze = Math.max(0, r.glaze - d * .008);
    if (t > 520 && v < 1 && b > .3) r.warp = Math.min(1, r.warp + d * .02);
    /* heat creeps into the calipers and the fluid */
    r.tCal = (r.tCal === undefined ? 30 : r.tCal) + ((t * .34 + 14) - (r.tCal === undefined ? 30 : r.tCal)) * (1 - Math.exp(-d / 26)); var over = clamp((r.tCal - boil(r) + 6) / 26, 0, 1); r.vapor = (r.vapor || 0) + (over - (r.vapor || 0)) * (1 - Math.exp(-d / (over > (r.vapor || 0) ? 2.5 : 9)));
    if (r.vapor > .25 && b > .2) tell("vapor", 40, "The brake pedal goes soft. The fluid is boiling: use a lower gear and let the brakes cool.", true);
    r.fluidWater = Math.min(6, r.fluidWater + d * 6e-5 * (.5 + X.hum()));
    var k = (1 - .16 * film) * (1 - .12 * r.rust) * (1 - .12 * clamp((.85 - r.bed) / .6, 0, 1)) * (1 - .16 * r.glaze) * (1 - .55 * r.vapor); put("brake", "disc", k);
    /* parking brake left on: it drags and cooks the rear */
    if (S.handbrake && v > 3 && S.throttle > .3){ S.brakeTempR = Math.min(800, (S.brakeTempR || 40) + d * v * .9); r.hbStretch = Math.min(1, r.hbStretch + d * .004); tell("hb", 25, "The handbrake is still on.", false); }
    if (r.frozen){ if (S.handbrake || v > 1.5) r.frozen = v > 1.5 ? 0 : r.frozen; if (r.frozen && S.throttle > .25) { r.frozen = Math.max(0, r.frozen - d * .5 * S.throttle); if (!r.frozen){ S.shake = Math.max(S.shake, .35); if (window.sfx) sfx("crunch", { gain:.35 }); tell("unfroze", 1, "Crack. The frozen handbrake let go.", false, true); } } }
    put("drag", "frozen", r.frozen ? effMass() * 9.81 * .5 : 0);
  },
  step:function(dt, r){ var v = Math.abs(S.speed); if (r.warp > .12 && S.brake > .15 && v > 5){ judder += v / .33 * dt; S.shake = Math.max(S.shake, r.warp * .10 * Math.max(0, Math.sin(judder)) * S.brake); S.speed -= Math.sign(S.speed) * Math.sin(judder) * r.warp * S.brake * .5 * dt; } },
  back:function(r, m){
    var h = m / 60, o = X.air(), wetA = X.hum(); if (r.tBrake < 60 && h > 2) r.rust = clamp(r.rust + h * .012 * Math.pow(wetA, 3) * (r.salt > .2 ? 1.8 : 1), 0, 1); film = wetA > .9 ? .5 : 0; r.vapor = 0; r.tCal = o;
    /* a wet handbrake cable freezes overnight */
    if (S.handbrake && o < -2 && wetA > .7 && h > 3 && X.street()){ r.frozen = 1; setTimeout(function(){ tell("frozenhb", 5, "The handbrake froze on. Give it some gas to break it loose.", true); }, 1500); }
  }
});
/* patches of rubber grow uneven when a wheel stands on a glowing disc: also after a hard stop at the lights */
X.wheels = { flat:flat, avg:avgOff };
})();
