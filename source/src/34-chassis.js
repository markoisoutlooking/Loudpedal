/* ================================================================
   CHASSIS: weight, tires and brakes.
   The car stands on two axles. Braking moves weight onto the front one,
   power moves it onto the rear one, and each axle can only hold as much
   as the weight on it allows. Braking, power and cornering share that
   hold. Under- and oversteer, wheelspin, lock-up and trail braking all
   come out of this; nothing here is scripted per car.
   10-core-physics.js calls driveCap() and brakes(), 35-handling.js calls
   loads() and corner(). Forces are in g, as a share of the car's weight.
   ================================================================ */
/* ---- which cars have ABS and traction control ----
   Old cars left the factory without either, and there is nothing to switch
   on. S.absOn and S.tractionOn are only the player's switches for cars that
   do have them; everything that drives asks absNow() and tcNow().
   A car in BODIES can say aids:true or aids:false to go against its style. */
const OLD_CARS = ["classic", "vintage", "lowrider", "muscle", "buggy", "driftpickup"];      /* also the ones that came with a manual (92a) */
function carHasAids(i){ const b = BODIES[i === undefined ? S.bodyIdx : i] || {}; return b.aids !== undefined ? !!b.aids : !OLD_CARS.includes(b.like || b.style); }
const absNow = () => !!S.absOn && carHasAids(), tcNow = () => !!S.tractionOn && carHasAids();

const CHASSIS = (function(){
  const G = 9.81, MU = 1.30;                          /* best a warm street tire does in line, times gripFactor() */
  /* styles whose engine is not in the front */
  const MID = { supercar:.43, vanta:.43, hyperion:.42, trackhyper:.43, evhyper:.47, buggy:.41, track:.46, evhatch:.50, bus:.42, van2:.52, truck:.47, foodtruck:.46, monster:.50, limo:.51 };
  const cache = new Map();
  /* what follows from the car's size and layout */
  function spec(i){
    let c = cache.get(i); if (c) return c; const b = BODIES[i] || BODIES[0], st = b.like || b.style;
    const nose = b.nose || MID[st] || (b.sig === "flat6" ? .43 : b.drive === "fwd" ? .61 : b.drive === "awd" ? .55 : .53);
    const base = b.base || b.len * .58, cg = b.cg || clamp(.50 * Math.pow(b.h, 1.35), .33, 1.25), soft = clamp(b.roll || 1, .5, 1.6);
    /* ssf: half the track against the height of the weight. Real cars have about 1.4, SUVs and pickups 1.2, vans 1.1 (NHTSA). A bike leans instead */
    c = { nose, base, cg, lift:cg / base, ssf:onBike(i) ? 0 : .72 * (b.w || 1) / cg, soft, tier:b.brakeTier !== undefined ? clamp(b.brakeTier | 0, 0, 3) : { Exotic:3, Sport:/muscle|driftpickup/.test(st) ? 1 : 2 }[b.tier] || (/luxury|police|evhatch/.test(st) ? 1 : 0),
      tail:(b.drive === "rwd" ? 1.05 : 1.09) + (b.tier === "Exotic" ? .06 : 0) - (/muscle|drift|classic|vintage|lowrider/.test(st) ? .05 : 0) };
    cache.set(i, c); return c;
  }
  const worn = () => { const c = typeof window.carCond === "function" ? window.carCond() || {} : {}; return { pads:clamp(+c.pads || 0, 0, 1), discs:clamp(+c.discs || 0, 0, 1) }; };

  /* ---- where the weight is: the springs take a moment to pass it on ---- */
  function loads(dt, acc){
    const c = spec(S.bodyIdx), stiff = S.suspStiff || .5, want = clamp(acc / G * c.lift, -.34, .30);
    S.shiftW = (S.shiftW || 0) + (want - (S.shiftW || 0)) * (1 - Math.exp(-dt / lerp(.17, .06, stiff)));
    S.loadF = clamp(c.nose - S.shiftW, .12, .92); S.loadR = 1 - S.loadF;
  }
  /* more weight gives more hold, but a little less for every extra kilo */
  const hold = (load, usual) => load * (1 - .11 * (load / usual - 1));
  /* in a corner the weight goes to the outside tires, and they don't win all the grip the inside ones lose: the taller and narrower, the more is lost */
  const SHIFT = .40, leaned = (c, lat) => c.ssf ? SHIFT * Math.min(1, lat * lat / c.ssf / c.ssf) : clamp(lat, 0, 1.6) * .07;
  /* the most sideways pull it can hold, in g, as on a skidpad. mu: what the tires would hold without that */
  function skid(mu, i){ const c = spec(i === undefined ? S.bodyIdx : i), q = c.ssf ? SHIFT * mu / c.ssf / c.ssf : 0; return q ? (Math.sqrt(1 + 4 * q * mu) - 1) / 2 / q : mu * .94; }
  const tyre = f => typeof SMASH === "object" ? SMASH.axle(f) : 1;          /* what a burst tire leaves of an axle: 39-smash.js */
  function front(){ const c = spec(S.bodyIdx); return hold(S.loadF || c.nose, c.nose); }
  function rear(){ const c = spec(S.bodyIdx); return hold(S.loadR || 1 - c.nose, 1 - c.nose); }

  /* ---- how hard the driven wheels can push, in g ---- */
  function driveCap(shift, i, layout){                 /* shift: share of the weight that has moved back */
    const c = spec(i === undefined ? S.bodyIdx : i), d = layout || S.drivetrain, f = clamp(c.nose - shift, .12, .92), r = 1 - f;
    return MU * .90 * (d === "awd" ? .84 * (hold(f, c.nose) * tyre(true) + hold(r, 1 - c.nose) * tyre(false)) : d === "fwd" ? hold(f, c.nose) * 1.02 * tyre(true) : 1.15 * hold(r, 1 - c.nose) * tyre(false));          /* a rear-drive car squats on its driven tires and they bite wider */
  }
  /* tires that spin still push. A little spin costs grip; a lot of power behind it wins most of that back. over: how far the engine is past what they hold */
  const spinPush = (over, v) => lerp(lerp(.86, 1.05, clamp(over / 3, 0, 1)), 1, clamp((Math.abs(v || 0) - 7) / 8, 0, 1));
  /* once it rolls the rubber is warm and hooks up better than from a standstill */
  const rolling = v => lerp(1, 1.16, clamp((Math.abs(v) - 7) / 14, 0, 1));

  /* ---- brakes ---- */
  const FACT = [{ fade:430 }, { fade:450 }, { fade:490 }, { fade:560 }];        /* by tier: quick cars leave the factory with better ones */
  /* bite of the pads at a disc temperature: race pads want some heat, every pad gives up above its limit */
  function bite(T, at, race){ return (race ? lerp(.88, 1, clamp((T - 60) / 120, 0, 1)) : 1) * (T > at ? clamp(1 - (T - at) / 420, .36, 1) : 1); }
  const METAL = .62;                                    /* no lining left: the steel back of the pad rubs on the disc */
  function kit(){ const c = spec(S.bodyIdx), w = worn(), M = S.mod; return { at:(FACT[c.tier].fade + (M.fade || 0)) * (1 - .22 * w.pads), pow:(M.brake || 1) * (1 - .20 * w.pads * w.pads) * (w.pads >= 1 ? METAL : 1), mass:(M.discMass || 1) * (1 - .22 * w.discs), air:M.brakeAir || 1, feel:M.feel || 0, race:!!M.racePads, bias:M.bias || 0 }; }
  /* heat into and out of one disc. e: braking work per second and kilo; discs are small here, so a few hard stops show */
  function heat(T, e, v, k, dt){
    const over = T - 24;
    return clamp(T + (e * .92 / k.mass - over * (.020 + .0022 * v) * k.air - Math.pow(Math.max(0, over) / 1000, 4) * 70) * dt, 20, 1150);
  }
  /* the best road tires stop at about 1.4 g; past that, stickier rubber helps less and less */
  function stopGrip(){ const g = clamp(gripFactor(), .2, 1.9); return g > 1.05 ? 1.05 + (g - 1.05) * .45 : g; }
  /* pedal -> force. Returns the pull in g and what each axle did with it */
  function brakes(p, v, k, tf, tr, mu, f, abs){
    const c = spec(S.bodyIdx), body = (BODIES[S.bodyIdx] && BODIES[S.bodyIdx].brake) || 1, bike = !c.ssf, most = (bike || body < .72 ? 1.06 : 1.34) * body * k.pow * DBG.brake, dirt = looseRoad();      /* a car's pedal is stronger than its tires, a loaded truck's is not */
    if (!bike && !carHasAids()) mu *= .84;                                                        /* the tires of its day */
    const r = 1 - f, cf = hold(f, c.nose) * MU * mu * tyre(true), cr = hold(r, 1 - c.nose) * MU * mu * tyre(false);
    const share = clamp(cf / (cf + cr) + k.bias, .30, .95), want = p * most;                       /* bias: 0 is ideal, + is more front */
    let bf = want * share * bite(tf, k.at, k.race), br = want * (1 - share) * bite(tr, k.at + 20, k.race), lf = 0, lr = 0, on = false;
    if (abs){
      /* it keeps each wheel just short of locking; better calipers let it work closer to the edge */
      const near = (.885 + k.feel) * (1 - .22 * dirt);
      if (bf > cf * near){ bf = cf * near; on = true; } if (br > cr * near){ br = cr * near; on = true; }
    } else { const slide = lerp(lerp(.72, .79, clamp((mu - .55) / .30, 0, 1)), .94, dirt);      /* on gravel a locked wheel digs in and stops sooner than ABS: NHTSA measured 27% */
      if (bf > cf){ bf = cf * slide; lf = 1; } if (br > cr){ br = cr * slide; lr = 1; } }      /* a sliding tire holds less, least of all in the wet */
    if (bike){ const lifts = .93 * (1 - c.nose) / c.lift; if (bf + br > lifts) bf = Math.max(0, lifts - br); }      /* any harder and the back wheel comes up */
    return { g:bf + br, f:bf, r:br, useF:clamp(bf / cf, 0, 1), useR:clamp(br / cr, 0, 1), lockF:lf, lockR:lr, abs:on };
  }
  /* pads run down to the steel, the steel eats the disc, and then a piston pops out and the fluid is gone.
     w: wear in this step, 1 is a whole set of pads. About a quarter of an hour of normal driving after the last of the lining,
     sooner when they are run hot, and never without the squeal and the grinding first */
  const THIN = .72, warned = {};
  const SLOW = () => S.auto || eng().electric ? "Hold the handbrake to stop." : "Hold the handbrake and shift down.";
  function warnWorn(k, every, msg){ if (S.time >= (warned[k] ?? -1e9) && S.time - (warned[k] ?? -1e9) < every) return; warned[k] = S.time; say(msg, true); }
  function wearOut(w, hot, v, dt){
    if (S.pads < 1){ if (S.pads > THIN && S.brake > .15) warnWorn("thin", 240, "Your brakes are squealing. The pads are almost worn out: get new ones."); return; }
    if (S.brake > .15) warnWorn("metal", 90, "Your brakes are grinding metal on metal. Fix them now, before they fail.");
    if (v > 5 && typeof railSpark === "function" && Math.random() < dt * 22 * S.brake) railSpark(1);
    if (S.discs >= 1 || Math.random() < w * (2 + 18 * S.discs * S.discs) * (hot ? 3 : 1)) fail();
  }
  function fail(){
    if (S.brakesOut || DBG.god) return; S.brakesOut = true; S.pads = 1; S.shake = Math.max(S.shake, .6); warned.out = S.time;
    if (typeof audioClunk === "function") audioClunk(1.2); say("Your brakes failed! " + SLOW(), true);
    if (window.__saveGame) __saveGame();
  }
  /* one step on the road, called from physicsCore; returns the force in newtons */
  function brakeStep(dt){
    const v = Math.abs(S.speed), k = kit(), mu = stopGrip(); S.brakeFadeAt = k.at;
    if (S.brakesOut && (S.pads < 1 || DBG.god)) S.brakesOut = false;                /* someone fitted new ones */
    const o = S._brk = brakes(S.brakesOut ? 0 : S.brake, v, k, S.brakeTemp || 40, S.brakeTempR || 40, mu, S.loadF || spec(S.bodyIdx).nose, absNow());
    const rolling = v > 1.2, lk = 1 - Math.exp(-dt / .06);
    S.lockF = (S.lockF || 0) + ((rolling && v > 4 ? o.lockF : 0) - (S.lockF || 0)) * lk; S.lockR = (S.lockR || 0) + ((rolling && v > 4 && (o.lockR || S.handbrake) ? 1 : 0) - (S.lockR || 0)) * lk;
    /* a locked wheel does not turn, so its disc stays as it is: the tire takes the heat */
    S.brakeTemp = heat(S.brakeTemp || 40, rolling ? o.f * G * v * (o.lockF ? .15 : 1) * .74 : 0, v, k, dt);
    S.brakeTempR = heat(S.brakeTempR || 40, rolling ? o.r * G * v * (o.lockR ? .15 : 1) : 0, v, k, dt);
    S.brakeHeat = clamp((S.brakeTemp - 40) / 960, 0, 1); S.absPulse = !!(o.abs && v > 5 && S.brake > .3);
    if (S.absPulse) S.absFlashUntil = S.time + .2;
    if (!carHasAids() && !looseRoad() && S.lockF > .8 && S.brake > .3 && v > 6 && S.time - (S._lockSaid ?? -99) > 25){ S._lockSaid = S.time; say(rideWord("Wheels locked. No ABS in this car: ease off the brake until they roll.")); }
    if (S.lockF > .5 || S.lockR > .5){ S.slip = Math.max(S.slip, .62); S.tireTemp = Math.min(150, S.tireTemp + dt * 9); S.tireWear = Math.min(1, S.tireWear + dt * .004); if (typeof addSkidMark === "function") addSkidMark(); }
    if (typeof window.carWear === "function" && rolling && S.brake > .02){ const w = o.g * G * v * dt * 1.6e-5; window.carWear("pads", w * (S.brakeTemp > k.at ? 4 : 1)); window.carWear("discs", w * .4 * (S.brakeTemp > k.at + 120 ? 4 : 1)); if (!DBG.god && !S.brakesOut) wearOut(w, S.brakeTemp > k.at, v, dt); }
    if (S.brakesOut && S.brake > .3 && v > 3) warnWorn("out", 14, "No brakes! " + SLOW());
    const fade = bite(S.brakeTemp, k.at, false);
    if (fade < .86 && S.brake > .4 && !S.brakesOut && S.time - (S._fadeSaid || -99) > 9){ S._fadeSaid = S.time; say("Brakes are fading at " + Math.round(S.tempUnit === "F" ? S.brakeTemp * 1.8 + 32 : S.brakeTemp) + (S.tempUnit === "F" ? "°F" : "°C") + ". Ease off and let air cool them."); }
    S.brakeFade = 1 - fade;
    return o.g * effMass() * G;
  }

  /* a stop worked out ahead of time, with the same rules: used by the garage numbers and the brake test */
  function sim(v0, tf, tr){
    const k = kit(), c = spec(S.bodyIdx), cd = .5 * 1.225 * effCdA() / effMass(), dt = 1 / 60, keep = S.speed; let v = v0, x = 0, t = 0, sh = 0; tf = tf || 60; tr = tr || 60;
    const log = [];
    while (v > .3 && t < 30){
      S.speed = v; const o = brakes(clamp(t / .14, 0, 1), v, k, tf, tr, stopGrip(), clamp(c.nose - sh, .12, .92), true), a = o.g * G + cd * v * v + .11;
      sh += (-a / G * c.lift - sh) * (1 - Math.exp(-dt / .11)); tf = heat(tf, o.f * G * v * .74, v, k, dt); tr = heat(tr, o.r * G * v, v, k, dt);
      v -= a * dt; x += Math.max(0, v) * dt; t += dt; log.push([t, Math.max(0, v), x, tf, tr, o.g, sh]);
    }
    S.speed = keep; return { m:x, t, tf, tr, log, at:k.at };
  }

  /* ---- cornering: need is the sideways pull asked for, in g ----
     Returns what the tires really give, and how far each end is past its limit. */
  function corner(need, mu, latMod, bal, fxF, fxR, lat){
    const c = spec(S.bodyIdx), a = Math.abs(need), roll = leaned(c, lat);
    const room = u => Math.sqrt(Math.max(.05, 1 - u * u * .96));
    const F = tyre(true) * hold(S.loadF, c.nose) / c.nose * mu * latMod * room(fxF) * (1 - roll * (1 - bal * .8)), R = tyre(false) * hold(S.loadR, 1 - c.nose) / (1 - c.nose) * mu * latMod * room(fxR) * c.tail * (1 - roll * (1 + bal * .8)) * (1 - bal * .07);
    const got = Math.min(a, F);
    return { got:Math.sign(need) * Math.min(got, R * 1.25), F, R, overF:F > 0 ? a / F : 9, overR:R > 0 ? got / R : 9 };
  }
  return { G, MU, spec, loads, front, rear, driveCap, spinPush, rolling, brakes, brakeStep, sim, corner, skid, kit, bite, heat, fail, THIN };
})();
Object.assign(S, { brakeTempR:40, brakeFadeAt:430, brakeHeat:0, brakeFade:0, shiftW:0, loadF:0, loadR:0, slideF:0, slideR:0, lockF:0, lockR:0, spinW:0, absPulse:false, looseUntil:-9 });
