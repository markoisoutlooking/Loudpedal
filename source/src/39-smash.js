/* ================================================================
   SMASH: burnouts, tires that burst, driving on the rim, crashes.
   The rules are here, the drawing is 61o-px-smash.js, the pop-up style
   and sounds are 97b-smash.html and 24-sfx.js.

   Burnout   brake + gas in 1st at a standstill (35 sets S.burnout).
             S.burnHeat 0..1 is how close the tread is to letting go.
   Blowout   SMASH.blow("f" | "r", why): the tire on the player's side.
             S.flatTire stays the one flag for "needs a tire", so the
             trunk spare, the tire van and the workshop work unchanged.
             S.blownWheel says which axle. The rubber is off at once, and
             S.rimWear 0..1 is how far the bare rim has been ground and
             bent on the road since (STEPS: straight, scraped, flat spots,
             bent, ruined). From the third step on it needs a new rim too.
             S.softFlat: a slow leak. That tire stays whole and goes flat;
             ridden too far it comes apart, and then it is a bare rim.
             SMASH.tire() says how the wheel looks: every picture of the
             car asks it, so it is the same wheel in every place.
             window.tireHit(force 0..1, why) is for potholes and the like.
   Rim       SMASH.axle(front) is the grip that is left there; 34 uses it
             for cornering, power and braking, so a front one washes wide
             and a rear one lets the tail go.
   Crash     S.wreck = { kind:"spin" | "roll", ... } while the car is out
             of control. SMASH.core() then moves it instead of
             physicsCore(). It always ends standing on its wheels.
   ================================================================ */
Object.assign(S, { burnHeat:0, burnT:0, burnSwing:0, peelUntil:-9, blowAtTime:-99, wreck:null });
var SMASH = (() => {
  const STEPS = [0, .08, .30, .55, .80];                  /* rimWear where a bare rim looks and drives a step worse. At 30 mph about 100, 400, 800 and 1200 m */
  const CALM = ["dyno","mechanic","meet","parking","monster"], G = 9.81;
  const busy = () => S.wreck || DBG.god || S.replayActive || S.airborne || S.pull || S.help || CALM.includes(S.mode);
  const play = (n, o) => { if (window.sfx) sfx(n, o); };
  const heavy = () => clamp(effMass() / 1500, 0.6, 2.2);
  const care = () => S.assist === "casual" ? 0.6 : S.assist === "real" ? 1.2 : 1;
  const stepOf = w => { let n = 0; while (n < 4 && w >= STEPS[n + 1]) n++; return n; };
  /* the dead wheel of a car: { at "f" or "r", soft a whole tire without air, wear, step 0..4 of the bare rim }, or null. c: S, or the kept record of another car of yours */
  const tire = (c = S) => c.flatTire ? { at:c.blownWheel || "f", soft:c.softFlat || !c.blownWheel ? 1 : 0, wear:+c.rimWear || 0, step:c.softFlat || !c.blownWheel ? 0 : stepOf(+c.rimWear || 0) } : null;
  const bare = () => !!(S.flatTire && S.blownWheel && !S.softFlat), needRim = (c = S) => { const t = tire(c); return !!t && !t.soft && t.step > 1; };
  /* a new rim for this car, on top of the tire: pressed steel is cheap, a forged one is not */
  const RIMS = { steelie:140, dually:210, whitewall:160, whitewire:260, knobby:240, suv:260, rally:290, slot:220 };
  function rimPrice(){ const st = (BODIES[S.bodyIdx] || {}).style || ""; if (onBike()) return /wire|bobber|chopper/.test(BIKES.KIND[st].look || "") ? 280 : BIKES.KIND[st].sport ? 520 : 390;
    const k = LOOKS.opts(S.look, S.bodyIdx).wheelKind || (C3[st] || C3.sedan).wheel; return RIMS[k] || (/^(supercar|vanta|hyperion|trackhyper|evhyper)/.test(st) ? 1150 : /^(gt|track|luxury|limo)/.test(st) ? 620 : 340); }
  const rimCost = () => needRim() ? rimPrice() : 0;

  /* ---- grip of one axle with a burst tire on one side of it: the good tire still holds its half ---- */
  function axle(front){
    if (!S.flatTire || !S.blownWheel || (S.blownWheel === "f") !== front) return 1;
    return S.softFlat ? 0.72 : lerp(0.58, 0.48, S.rimWear);
  }

  /* ---- a tire lets go ---- */
  const WHY = { burnout:"You cooked it. ", worn:"It was worn through. ", hot:"It got too hot. ", pothole:"That hole killed it. ", crash:"" };
  function blow(at, why, quiet){
    if (bare() || DBG.god) return false;
    const v = Math.abs(S.speed);
    S.flatTire = true; S.blownWheel = at === "f" ? "f" : "r"; S.softFlat = 0; S.rimWear = 0; S.rimSeed = 1 + Math.floor(Math.random() * 7); S.blowAtTime = S.time; S.blowV = v; S.blowJudged = false; S.burnHeat = 0;
    S.shake = Math.max(S.shake, clamp(0.45 + v / 60, 0.45, 1)); play("tire_pop");
    if (window.smFx) smFx.blow(S.blownWheel, v);
    if (v > 6){ if (at === "f") S.latVel += 0.6 * clamp(v / 25, 0, 1.4); else { S.yawVel = (S.yawVel || 0) + 1.3 * clamp(v / 25, 0, 1.4); S.looseUntil = S.time + 0.35; } }
    if (!quiet) say("BLOWOUT! " + (v > 12 ? "Hold it straight, don't brake hard." : WHY[why] || (at === "f" ? "Front" : "Rear") + " tire is gone."), true);
    return true;
  }
  /* the air is gone but the tire is whole */
  function leak(at){ if (S.flatTire || DBG.god) return false; S.flatTire = true; S.blownWheel = at === "f" ? "f" : "r"; S.softFlat = 1; S.rimWear = 0; return true; }
  const drivenEnd = () => S.drivetrain === "fwd" ? "f" : "r";
  /* a hard knock on a tire. Worn and hot ones burst much sooner */
  function tireHit(force, why){
    if (S.flatTire || busy()) return false;
    const weak = clamp(S.tireWear * 0.45 + clamp((S.tireTemp - 95) / 55, 0, 1) * 0.25 + clamp((30 - (S.tirePressure || 32)) / 12, 0, 1) * 0.15, 0, 0.7);
    return Math.random() < clamp((force - 0.72 + weak) * 1.5, 0, 0.92) ? blow(Math.random() < 0.6 ? "f" : "r", why || "crash") : false;
  }

  /* ---- burnout ---- */
  function burn(dt, E){
    const on = S.burnout;
    if (on){
      const wet = WEA.wetHere() > .3 || WEA.cover() > .3;
      /* the wheels turn freely under power: revs follow the gas, not the road */
      const want = E.idle + (E.redline - E.idle) * clamp(0.30 + 0.56 * S.throttle, 0.3, 0.86) + Math.sin(S.time * 23) * 90;
      if (!S.fuelCut) S.rpm += (want - S.rpm) * (1 - Math.exp(-dt / 0.16));
      S.speed *= Math.exp(-dt * 6); S.slip = 1; S.spinW = 1; S.burnT += dt;
      S.tireTemp = Math.min(150, S.tireTemp + dt * (wet ? 7 : 20)); S.tireWear = Math.min(1, S.tireWear + dt * (wet ? 0.004 : 0.012));
      if (!wet && !DBG.god) S.burnHeat = Math.min(1, S.burnHeat + dt / 17 * (0.55 + 0.45 * S.throttle) * (1 + S.tireWear * 0.9));
      /* the driven end hunts from side to side, and the wheel steers it */
      const t = S.time, aim = S.steer * 0.42 + (S.drivetrain === "fwd" ? 0.02 : 0.05) * (Math.sin(t * 2.3) + Math.sin(t * 5.1) * 0.5) * clamp(S.burnT, 0, 1);
      S.burnSwing += (aim - S.burnSwing) * (1 - Math.exp(-dt / 0.35)); S.shake = Math.max(S.shake, 0.10);
      S.score += dt * 40;
      if (S.burnT > 0.8 && !S.burnTold){ S.burnTold = 1; say("Burnout! Let off the brake to launch."); }
      if (S.burnHeat > 0.72 && S.burnTold < 2){ S.burnTold = 2; say("Tires are cooking! Let off or one will burst."); }
      if (S.burnHeat >= 1) blow(drivenEnd(), "burnout");
    } else {
      if (S.burnT > 0.5 && S.throttle > 0.4 && S.brake < 0.3){ S.peelUntil = S.time + 0.9; S.looseUntil = S.time + 0.4; }   /* off the brake and still on it: it leaves in smoke */
      S.burnT = 0; S.burnTold = 0; S.burnSwing *= Math.exp(-dt * 5); S.burnHeat = Math.max(0, S.burnHeat - dt / 28);
      if (S.time < S.peelUntil && S.throttle > 0.4 && Math.abs(S.speed) < 16){ S.slip = Math.max(S.slip, 0.75); S.spinW = Math.max(S.spinW, 0.6); if (S.engineOn) S.rpm = Math.max(S.rpm, E.idle + (E.redline - E.idle) * 0.5 * clamp((S.peelUntil - S.time) / 0.9 + 0.25, 0, 1)); }
    }
  }

  /* ---- once per step, after the car has moved ---- */
  function step(dt){
    const v = Math.abs(S.speed), E = eng();
    burn(dt, E);
    if ((S.blownWheel || S.softFlat) && !S.flatTire){ S.blownWheel = ""; S.softFlat = 0; S.rimWear = 0; }      /* somebody fitted a tire */
    if (S.flatTire && !S.blownWheel && !(S.flatFix > 0) && !(S.spikeDamage > 0)){ S.blownWheel = "f"; S.softFlat = 1; S.rimWear = 0; }   /* a flat from an older save */
    if (S.wreck) return;
    const f = FALLS.watch(dt, busy()); if (f){ FALLS.start(f); down(f.v); return; }
    if (S.hurtNow){ S.throttle = 0; S.brake = Math.max(S.brake, .5); S.speed *= Math.exp(-dt * 2); if (v < 1.8) S.speed = 0; if (v < 1.8 && window.HOSPITAL && !S.hurtNow.told){ S.hurtNow.told = 1; HOSPITAL.scene(null, S.hurtNow); } }
    if (S.flatTire && S.blownWheel) rim(dt, v);
    else if (!busy() && v > 21){
      /* a tire worn to the cords or run too hot can go at speed. A good one never does */
      const worn = clamp((S.tireWear - 0.80) / 0.20, 0, 1), hot = clamp((S.tireTemp - 124) / 26, 0, 1), odds = (worn * 0.010 + hot * 0.030) * clamp(v / 32, 0.6, 2);
      if (odds > 0 && Math.random() < odds * dt) blow(worn > hot ? "f" : drivenEnd(), worn > hot ? "worn" : "hot");
    }
    if (S.flatTire && !S.blowJudged && S.time - S.blowAtTime < 1.5 && v > 19 && !busy()){        /* braking hard or yanking the wheel after a blowout is what puts cars in the ditch */
      if ((S.brake > 0.55 || Math.abs(S.steer) > 0.30 && S.time - S.blowAtTime > 0.35) && Math.random() < dt * 3.2 * care() * clamp(v / 32, 0.5, 1.5)){ S.blowJudged = true; wreck(rollOdds(v) * 1.4 > Math.random() ? "roll" : "spin", v, S.blownWheel === "f" ? 1 : -1); }
    }
    /* turned past the point of no return */
    S.pastT = Math.abs(S.slideA || 0) > 1.08 && v > 14 ? (S.pastT || 0) + dt : 0;
    if (S.pastT > 0.25 && !busy()){ S.pastT = 0; wreck("spin", v, Math.sign(S.slideA)); }
    /* sideways off the tarmac at speed: the soft ground catches the wheels and trips the car */
    if (S.offroad && !busy() && v > 23 && Math.abs(S.slideA || 0) > 0.55 && Math.random() < dt * 0.9 * care()) wreck(tall() * 0.45 > Math.random() ? "roll" : "spin", v, Math.sign(S.slideA));
  }

  /* sideways speed the dead tire asks for, toward the near side of the road */
  function pull(){
    if (!S.flatTire || !S.blownWheel || S.wreck) return 0;
    return (S.blownWheel === "f" ? 1.15 : 0.45) * clamp(Math.abs(S.speed) / 16, 0, 1.25) * (S.softFlat ? .6 : lerp(.9, 1.1, S.rimWear)) * (0.85 + 0.3 * Math.sin(S.time * 3.1)) * care();
  }
  const WORSE = [0, "The rim scrapes along the road. Stop and fit a tire.", "The rim is getting flat spots. It needs a new rim now, not just a tire.", "The rim is bending. Every turn of the wheel thumps.", "That rim is finished. It hardly rolls any more."];
  function rim(dt, v){
    const soft = !!S.softFlat, f = S.blownWheel === "f", was = stepOf(S.rimWear), old = S.rimWear;
    /* metal grinds away with every metre, and hits harder the faster it goes */
    S.rimWear = Math.min(1, S.rimWear + v * dt / (soft ? 900 : 1500) * clamp(.5 + v / 25, .5, 2));
    if (soft){ if (old < .5 && S.rimWear >= .5) say("The flat tire is coming apart. Stop and have it fixed.", true); if (S.rimWear >= 1){ blow(S.blownWheel, "", true); say("The flat tire tore off. You're on the bare rim.", true); return; } }
    else { const n = stepOf(S.rimWear); if (n > was && !S.uiPaused) say(WORSE[n], true); }
    if (v < 0.5) return;
    const bend = soft ? 0 : was / 4, p = clamp(v / 18, 0, 1.3);
    /* the dead corner drags the car back and toward its own side. A front one pulls on the wheel, a rear one steps out */
    S.speed -= Math.sign(S.speed) * Math.min(v, dt * (0.45 + v * (soft ? .035 : lerp(.070, .115, bend))) * (1 - 0.95 * S.brake));      /* on the brakes that corner has nothing left to add */
    if (!f && v > 8) S.yawVel = (S.yawVel || 0) + Math.sin(S.time * 2.4) * dt * 1.5 * p;
    S.steer += Math.sin(S.time * 31) * 0.0028 * p * (1 + bend);
    /* a flat spot is a knock once a turn: one by one when it rolls slowly, a hard buzz at speed */
    const turn = S.distance / 1.45 % 1; if (bend > .3 && turn < (S._rimTurn || 0) && v < 16){ S.hopV = (S.hopV || 0) + .10 + .22 * bend; audioClunk(.18 + .34 * bend); } S._rimTurn = turn;
    S.shake = Math.max(S.shake, (soft ? .10 : lerp(.13, .26, bend)) * clamp(v / 9, 0, 1));
  }

  /* ---- crashes ---- */
  const tall = () => clamp((CHASSIS.spec(S.bodyIdx).cg - 0.34) / 0.38, 0.25, 1.5);               /* a tall truck tips, a low sports car slides */
  const rollOdds = v => clamp((v - 22) / 45, 0, 0.5) * tall();
  /* what a knock does beyond the dent. impact is the speed lost, in m/s, as onCrash gets it */
  function hit(impact, side){
    const car = S.hitCar; S.hitCar = null; if (busy()) return;
    const v = Math.max(Math.abs(S.speed), Math.abs(S.prevSpeedExt || 0)), lost = Math.max(v - Math.abs(S.speed), impact / 1.6); if (onBike()) return knocked(impact, side, car, v, lost); const odds = side ? clamp((impact - 5) / 14, 0, 1) * clamp((v - 14) / 26, 0, 1) * 0.42 : clamp((impact - 9) / 20, 0, 0.85);
    const rear = !side && CARS.last() === "rear";
    if (window.smFx) smFx.hit(impact, side, rear);
    if (impact > 7) play("crunch", { gain:clamp(impact / 22, 0.35, 1) });      /* glass is heard when glass breaks: smFx.scrap in 61o */
    if (impact > 20 && !side && !S.flatTire && Math.random() < 0.3) blow(rear ? "r" : "f", "crash");
    const goes = v >= 9 && Math.random() <= odds * care(), lean = S.latVel || (car ? S.lat - car.lat : 0) || (Math.random() - 0.5);
    if (goes) wreck(Math.random() < (side ? 0.6 : 1) * rollOdds(v) * clamp(impact / 16, 0.4, 1.5) ? "roll" : "spin", side ? v * 0.92 : lerp(Math.abs(S.speed), v, 0.62), Math.sign(lean) || 1, true);
    hurt({ kind:S.wreck && S.wreck.kind === "roll" ? "roll" : side ? "side" : rear ? "rear" : "front", v, dv:lost, turns:S.wreck ? S.wreck.turns : 0, side:lean, what:FALLS.what(car) || barrier() });
  }
  const barrier = () => S.time - (S.railHitAt === undefined ? -9 : S.railHitAt) < .05 ? "rail" : "thing";
  /* a bike is knocked over by much less than a car */
  function knocked(impact, side, car, v, lost){
    const what = FALLS.what(car) || barrier(), rel = car && isFinite(car.speed) ? Math.abs(v - (car.speed || 0)) : v, dir = Math.sign(S.lat - (car ? car.lat || 0 : 0)) || 1;
    if (window.smFx) smFx.hit(impact, side, false); if (Math.random() > clamp((impact - (v < 5 ? 1.2 : 3)) / (v < 5 ? 3 : 6), 0, 1) * care()) return;
    if (v < 5){ FALLS.start({ kind:"tip", v:Math.max(.4, Math.abs(S.speed)), dir }); return down(v, 1); }
    const front = !side && lost > 3 && (rel > 7 || lost > v * .3); FALLS.start({ kind:front ? "over" : FALLS.kind({ v, caught:side && v > 16 && Math.random() < .4 }), v, after:Math.abs(S.speed), what:front ? what : "", rel:front ? rel : undefined, dir }); down(front ? Math.max(rel, lost) : v, 1, impact * .86 * (window.SOLID ? SOLID.crush(impact) : 1), car); }
  /* a crash in a car, worked out for whoever sits in it (39a). Bad ones wait until the car stands still */
  function hurt(c){ SEATED.hit(c); if (c.dv < 3 && c.kind !== "roll") return; const r = HARM.take(c); if (!r) return; SEATED.harm(r); if (r.care) S.hurtNow = r; else if (r.inj.length && window.HOSPITAL) HOSPITAL.note(r); }
  /* what every fall does to the bike and the drive */
  const bent = v => clamp((v - 3) * 2.3, 6, 90);      /* a bike that runs into something: at 35 mph the fork bends, at 60 it folds back */
  const struck = car => car && isFinite(car.dist) ? car : S.traffic.concat(S.things).filter(o => !o.gone && isFinite(o.dist) && (o.speed !== undefined || o.kind === "broken") && o.dist > S.distance && o.dist - S.distance < 9 && Math.abs((o.lat || 0) - S.lat) < .45).sort((a, b) => a.dist - b.dist)[0];
  /* had: what the knock itself already did to the bike, car: what it ran into */
  function down(v, counted, had, car){
    const w = S.wreck, tip = w.fall === "tip"; if (!DBG.god){ CARS.hit(w.fall === "over" ? "front" : "side"); S.damage = Math.min(100, S.damage + (tip ? 2 : w.fall === "over" && w.what ? Math.max(6, bent(v - (w.what === "rail" ? v * .35 : 0)) - (had || 0)) : 6 + clamp(v / 4, 0, 14))); }
    if (w.fall === "over" && /^(car|truck)$/.test(w.what) && window.DENT){ const o = struck(car); if (o) DENT.by(o, (o._was || 0) + clamp((v - 4) * 1.55, 2, 60) * (w.what === "truck" ? .5 : 1)); }
    S.crashes += counted ? 0 : 1; S.burnout = S.launchHold = false; S.hazard = true; S.signal = 0; S.driftChain = 0; if (!tip) S.shake = 1;
    say({ low:"The tire let go!", high:"High side!", over:"Over the bars!", land:"Bad landing!", tip:"It's going over!" }[w.fall], true); if (!tip) play("tyre_chirp", { gain:1.2 }); return true; }
  function wreck(kind, v, dir, counted){
    if (S.wreck || v < 5) return false;
    if (onBike()){ FALLS.start({ kind:"low", v, dir }); return down(v); }      /* it falls over and slides: 39b */
    /* tires dragged sideways hold about .7 g, a car on its roof and sides .5 (measured rollovers: .44 to .55), so the speed decides how far it goes */
    const mu = kind === "roll" ? 0.50 : clamp(0.70 * gripFactor(), 0.16, 0.80), dur = clamp(v / (mu * G), 1.1, 5.5);
    const turns = kind === "roll" ? clamp(Math.round(v / 11), 1, 4) : clamp(Math.round(v / 24 + 0.2), 1, 2);
    S.wreck = { kind, t:0, dur, v0:v, dir:dir < 0 ? -1 : 1, turns, side:clamp(S.latVel || 0, -3, 3) + (dir < 0 ? -1 : 1) * 0.7, yaw0:clamp(S.yaw || 0, -1.2, 1.2), from:S.damage, beat:0, ang:0, hop:0, up:0 };
    S.crashes += counted ? 0 : 1; S.burnout = S.launchHold = false; S.nosHeld = false; S.hazard = true; S.signal = 0;
    S.driftChain = 0; S.shake = 1;
    say(kind === "roll" ? "ROLLOVER! Hang on." : "Spinning out!", true); if (kind === "spin") play("tyre_chirp", { gain:1.2 });
    if (kind === "roll" && !counted) hurt({ kind, v, dv:0, turns, what:"road" });
    return true;
  }
  /* how far round it is: it starts with the angle the car had and slows with the car */
  function pose(w){ const u = clamp(w.t / w.dur, 0, 1), k = 1 - Math.pow(1 - u, 1.9), full = w.dir * w.turns * Math.PI * 2;
    return w.kind === "roll" ? { roll:full * k, yaw:w.yaw0 * (1 - k) } : { roll:0, yaw:w.yaw0 + (full - w.yaw0) * k }; }
  function core(dt){
    const w = S.wreck; if (w.fall){ FALLS.core(dt, w); if (w.done) settle(w); return; } S.time += dt; w.t += dt; const u = clamp(w.t / w.dur, 0, 1), E = eng();
    S.throttle = 0; S.brake = 0; S.steer *= Math.exp(-dt * 6); S.slip = w.kind === "spin" ? 0.9 * (1 - u) : 0.3; S.spinW = 0; S.pushUse = 0; S.nosOn = false; S.fuelCut = false; S.latVel = 0; S.yawVel = 0; S.slideA = 0; S._attitude = 0;
    S.speed = w.v0 * Math.pow(1 - u, 1.05); S.distance += S.speed * dt; S.lat += w.side * (1 - u) * dt * 0.24;
    if (S.engineOn) S.rpm += (E.idle - S.rpm) * (1 - Math.exp(-dt / 0.4)); S.lockF = S.lockR = 0; S.load *= Math.exp(-dt * 4);
    const p = pose(w); w.ang = p.roll; w.yaw = p.yaw;
    if (w.kind === "roll"){
      /* it lands on its side, roof, side and wheels: every quarter turn is a blow */
      const q = Math.abs(p.roll) / (Math.PI / 2), n = Math.floor(q + 0.5); w.hop = Math.abs(Math.sin(q * Math.PI / 2)) * 0.30 * (1 - u) * clamp(w.v0 / 30, 0.4, 1.2);
      if (n > w.beat){ w.beat = n; const f = 1 - u * 0.7, hard = clamp(w.v0 / 20, .7, 1.9); S.shake = Math.max(S.shake, f); audioClunk(0.9 + f * 0.7, "crash"); play("crunch", { gain:f });
        if (!DBG.god){ if (!S.headlightOut && Math.random() < 1 - Math.pow(0.4, 1 / (w.turns * 4))) S.headlightOut = true;      /* 6 in 10 rollovers cost a lamp, at the blow that does it */
          if (n % 4 === 2 && S.engineOn && !E.electric){ S.engineOn = false; S.stalled = true; refreshStartUI(); }      /* on its roof the engine dies */
          CARS.hit(n % 2 ? "side" : "front"); S.damage = Math.min(100, S.damage + 4.4 * f * hard * clamp(Math.round(w.v0 / 14), 1, 3) / w.turns * (S.rollCage ? 0.55 : 1)); if (n % 4 === 2) S.hurtRoof = Math.min(100, (S.hurtRoof || 0) + 34 * (/roadster|cabrio/.test((BODIES[S.bodyIdx] || {}).style || "") ? 1.8 : 1) * f * hard * (S.rollCage ? 0.4 : 1)); } if (window.smFx) smFx.slam(n % 4, f);
        if (n % 4 === 0 && !S.flatTire && Math.random() < 0.3){ blow(Math.random() < 0.5 ? "f" : "r", "crash", true); S.latVel = 0; S.yawVel = 0; } }
    } else if (typeof addSkidMark === "function") addSkidMark();
    if (w.t >= w.dur + w.up) settle(w);
  }
  function settle(w){
    S.wreck = null; S.speed = 0; S.latVel = 0; S.yaw = 0; S.slideA = 0; S.yawVel = 0; S._attitude = 0; S.prevSpeedExt = 0; S._accelSm = 0; S.pitch = 0; S.pitchVel = 0; S.startGrace = 1.4;
    if (w.kind === "roll" && !DBG.god){ if (S.engineOn && !eng().electric){ S.engineOn = false; S.stalled = true; } refreshStartUI(); }
    if (!S.auto){ S.gear = 0; S.pendingGear = null; } else if (S.autoSel === 1) S.gear = 1;
    refreshGearUI(); if (window.__saveGame) __saveGame();
    if (w.fall){ if (w.r && w.r.care) return; S.hazard = false; if (w.r && w.r.inj.length && window.HOSPITAL) return HOSPITAL.note(w.r); }
    say(w.fall ? "Back on the bike. Damage " + Math.round(S.damage) + "%." : S.damage >= 60 ? "You're OK. The car isn't. Damage " + Math.round(S.damage) + "%." : w.kind === "roll" ? "Back on its wheels. Damage " + Math.round(S.damage) + "%." : "It came to a stop. Damage " + Math.round(S.damage) + "%.");
  }
  function reset(){ S.wreck = null; S.burnHeat = 0; S.burnT = 0; S.burnSwing = 0; S.peelUntil = -9; S.pastT = 0; S.hurtNow = null; SEATED.clear(); if (window.smFx) smFx.clear(); }
  /* the first moment of a blowout or rollover plays slower, so it can be seen */
  const slow = () => S.wreck && S.wreck.kind === "roll" && S.wreck.t < 0.22 ? 0.40 : S.wreck && /high|over/.test(S.wreck.fall) && S.wreck.t > .15 && S.wreck.t < .55 ? 0.55 : S.time - S.blowAtTime < 0.13 && S.blowV > 6 ? 0.40 : 1;
  window.tireHit = tireHit;
  return { tire, stepOf, needRim, rimPrice, rimCost, leak, axle, pull, blow, tireHit, step, hit, wreck, pose, core, reset, slow, bare, down, hurt };
})();
