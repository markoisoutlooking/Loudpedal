/* ================================================================
   Physics wrapper
   ================================================================ */
function physics(dt){
  const E = eng();

  /* --- steering input --- */
  let steerTarget = 0;
  if (keys.KeyA || keys.ArrowLeft) steerTarget -= 1;
  if (keys.KeyD || keys.ArrowRight) steerTarget += 1;
  steerTarget += S.steerBtn;
  if (Math.abs(S.steerDrag) > 0.02) steerTarget += S.steerDrag;
  if (S.tiltOn) steerTarget += S.tiltSteer;
  if (S.padSteer) steerTarget += S.padSteer;
  steerTarget = clamp(steerTarget, -1, 1);
  const AS = S.assist === "real"   ? { curve:1.18, dead:0.025, lockHi:0.34, tauIn:0.110, tauOut:0.075, grip:1.00, lane:0 }
           : S.assist === "casual" ? { curve:1.50, dead:0.040, lockHi:0.50, tauIn:0.070, tauOut:0.050, grip:1.14, lane:1 }
           :                         { curve:1.35, dead:0.030, lockHi:0.42, tauIn:0.085, tauOut:0.058, grip:1.05, lane:0.55 };
  S._assist = AS;
  if (Math.abs(steerTarget) < AS.dead) steerTarget = 0;            // deadzone: no twitch
  /* the car drives itself out of a place or into one (S.pull). What the wheel gets in that time must not
     carry on into the drive: after a short moment it counts again once it is let go, moved, or held for 2.5 s more */
  if (S.pull){ S._hands = { v:steerTarget, t:0 }; steerTarget = 0; S.steer = 0; S.steerDrag = 0; }
  else if (S._hands){ S._hands.t += dt; if (S._hands.t < 0.4){ S._hands.v = steerTarget; steerTarget = 0; S.steerDrag = 0; } else if (steerTarget === 0 || Math.abs(steerTarget - S._hands.v) > 0.25 || S._hands.t > 2.5) S._hands = null; else steerTarget = 0; }
  /* fine centre, full lock at the edges */
  steerTarget = Math.sign(steerTarget) * Math.pow(Math.abs(steerTarget), AS.curve);
  /* speed-sensitive lock: ~32deg parking, ~9deg at highway speed */
  const spd0 = Math.abs(S.speed);
  const bodySteer = clamp(0.82 / ((BODIES[S.bodyIdx] && BODIES[S.bodyIdx].lane) || 0.85), 0.72, 1.18);
  const maxSteer = lerp(1, AS.lockHi, smooth(clamp((spd0 - 5) / 40, 0, 1))) * bodySteer;
  steerTarget *= maxSteer;
  if (S.laneAssist && Math.abs(S.lat) < tarmacEdge() && AS.lane > 0 && spd0 > 8 && Math.abs(steerTarget) < 0.08 && !S.airborne && !S.signal){
    const lanes = lanesForMode();
    const nearest = lanes.reduce((a,b)=> Math.abs(b-S.lat) < Math.abs(a-S.lat) ? b : a, lanes[0]);
    const err = nearest - S.lat;
    if (Math.abs(err) > 0.30 && S.time - (S.laneBeepAt||-9) > 2.4){ S.laneBeepAt = S.time; if (typeof beep === "function") beep(880, 0.07, 0.05); }
    steerTarget += clamp(err * 0.35, -0.16, 0.16) * AS.lane;      // gentle nudge back
  }
  /* weighted wheel: heavy in, self-centres a touch faster; heavier bodies slower */
  const massTau = clamp(effMass() / 1500, 0.88, 1.28);
  const tau = (S.hydro > 0 ? 0.42 : steerTarget === 0 ? AS.tauOut : lerp(AS.tauIn, AS.tauIn*1.45, clamp(spd0/45,0,1))) * massTau;
  S._lock = Math.max(0.2, maxSteer);
  S.steer += (steerTarget - S.steer) * (1 - Math.exp(-dt/tau));
  if (Math.abs(S.steer) < 0.002 && steerTarget === 0) S.steer = 0;
  S.steerDrag *= Math.exp(-dt*2.2);
  if (S.flatTire && !S.blownWheel && spd0 > 3) S.steer += Math.sin(S.time*9) * 0.0016; // flat pulls + wobbles
  /* turn signals: every car flashes at its own speed (BLINK, 31a), a click on each edge.
     Auto-cancel 0.5 s after the wheel settles following a completed
     lane move/turn; a signal held while the target lane is blocked
     stays on (that is the point of signalling), and hazards are
     manual-only, never auto-cancelled. */
  {
    if ((S.signal || S.hazard) && !S._sigWas) BLINK.start();
    S._sigWas = !!(S.signal || S.hazard);
    const phase = BLINK.on() ? 0 : 1;
    if ((S.signal || S.hazard) && S.signalClick !== false && phase !== S._sigPhase
        && typeof relayClick === "function") relayClick(phase === 0);
    S._sigPhase = phase;
    if (S.signal && S.signalAutoCancel !== false){
      if (Math.sign(S.steer) === S.signal && spd0 > 2.5)
        S.sigTurnAcc = (S.sigTurnAcc || 0) + Math.abs(S.steer) * dt * clamp(spd0/9, 0.35, 1.6);
      const laneDone = Math.abs(S.lat - (S.sigLat0 || 0)) > 0.52
        && Math.sign(S.lat - (S.sigLat0 || 0)) === S.signal;
      const turned = (S.sigTurnAcc || 0) > 0.42 || laneDone;
      const settled = Math.abs(S.steer) < 0.09 && Math.abs(S.latVel || 0) < 0.55;
      S._sigSettle = turned && settled ? (S._sigSettle || 0) + dt : 0;
      /* blocked hold: a car in the signalled lane alongside/ahead */
      let blocked = false;
      if (S.traffic) for (const c of S.traffic){
        const relC = c.dist - S.distance;
        if (relC > -16 && relC < 30 &&
            Math.sign((c.lat || 0) - S.lat) === S.signal &&
            Math.abs((c.lat || 0) - S.lat) > 0.30 &&
            Math.abs((c.lat || 0) - S.lat) < 1.05){ blocked = true; break; }
      }
      const timedOut = S.time - (S.sigSince || 0) > 14 && spd0 > 4 && !blocked && !turned;
      if ((S._sigSettle || 0) > 0.5 || timedOut){
        S.signal = 0; S.sigTurnAcc = 0; S._sigSettle = 0;
      }
    } else S._sigSettle = 0;
  }

  /* --- launch control / burnout detection --- */
  const inFirst = effGear() === 1;
  const brakeGas = S.brake > 0.45 && S.throttle > 0.45 && Math.abs(S.speed) < 1.6 && inFirst && S.engineOn;
  /* brake + gas at a standstill is a burnout. Launch control takes it in Track mode, on the drag strip, and in electric cars */
  S.launchHold = brakeGas && !S.burnBox && (S.launchArmed || S.auto && (E.electric || ["drag","pinkslip","runway"].includes(S.mode))) && S.mode !== "dyno";
  S.burnout = brakeGas && !S.launchHold && !E.electric && S.mode !== "dyno" && !S.wreck && (S.auto || S.clutchPedal < 0.5);
  if (S.launchHold && !S.launchWasHolding) say("Launch control holding revs — release the brake to launch!");
  if (!S.launchHold && S.launchWasHolding && S.throttle > 0.45 && inFirst){
    S.launchTimer = 1.4;
    S.shake = Math.max(S.shake, 0.35); say("Launched!");
    EXF.event("launch");
  }
  S.launchWasHolding = S.launchHold;
  if (S.launchTimer > 0) S.launchTimer -= dt;

  /* --- clutch-kick drift detection --- */
  if (S.prevClutchPedal < 0.8 && S.clutchPedal >= 0.8) S.clutchPressAt = S.time;
  if (S.prevClutchPedal > 0.3 && S.clutchPedal <= 0.3 &&
      S.time - S.clutchPressAt < 0.5 && Math.abs(S.steer) > 0.35 &&
      Math.abs(S.speed) > 8 && S.throttle > 0.4 && effGear() > 0){
    S.clutchKickAt = S.time;
    S.looseUntil = S.time + 0.55; S.yawVel = (S.yawVel || 0) + Math.sign(S.steer) * 1.7;   /* the jolt breaks the rear tires loose */
    S.slip = Math.max(S.slip, 0.8);
    say("Clutch kick! Drift started.");
    }
  S.prevClutchPedal = S.clutchPedal;

  /* --- drag tree state machine --- */
  if (S.mode === "drag" || S.mode === "pinkslip"){
    const alone = S.mode === "drag";                               /* pink slip: the same lights, a rival instead of a ghost, and 50 decides who won */
    if (S.dragState === "staging"){
      S.dragTimer += dt;
      if (S.dragTimer > 2.0){ S.dragState = "lights"; S.dragTimer = 0; }
    } else if (S.dragState === "lights"){
      S.dragTimer += dt;
      if (Math.abs(S.speed) > 0.8 && S.dragTimer < 1.65){
        S.dragState = "foul"; if (!alone) S.raceDone = true; say(alone ? "Red light! You left early. Restart run to try again." : "Red light! You left early, so the race is off. Restart run for another try.", true);
        } else if (S.dragTimer >= 1.65){
        S.dragState = "green"; S.dragGreenAt = S.time; S.dragTimer = 0;
        say("GREEN! Go go go!");
      }
    } else if (S.dragState === "green"){
      if (S.dragReaction === null && Math.abs(S.speed) > 0.8){
        S.dragReaction = S.time - S.dragGreenAt;
        say("Reaction time " + S.dragReaction.toFixed(3) + " s");
      }
      if (alone) S.dragSamples.push([S.time - S.dragGreenAt, S.distance]);
      if (S.distance >= 402.3 && S.dragState === "green"){
        S.dragState = "done";
        const et = S.time - S.dragGreenAt - (S.dragReaction || 0);
        const r = rec();
        if (!r.quarter || et < r.quarter){
          r.quarter = et;
          if (alone) GHOST[eng().id] = { samples: S.dragSamples.slice(), et };
          if (alone) say("Quarter mile " + et.toFixed(2) + " s — new best! That run is now your ghost.", true);
        } else if (alone) say("Quarter mile " + et.toFixed(2) + " s. Best " + r.quarter.toFixed(2) + " s.", true);
        }
    }
    /* ghost position */
    const g = GHOST[eng().id];
    if (alone && (S.dragState === "green" || S.dragState === "done")){
      const t = S.time - S.dragGreenAt;
      if (g && g.samples.length){
        let d = 0;
        for (const [st, sd] of g.samples){ if (st <= t) d = sd; else break; }
        S.ghostDist = d;
      } else {
        const a = 5.2 + (peakStats(E).pp / 140);   // synthetic ghost pace
        S.ghostDist = Math.min(402, 0.5 * a * t * t * Math.exp(-t*0.055) + 26*t*Math.max(0,1-Math.exp(-t*0.5)));
      }
    } else S.ghostDist = 0;
  }

  HARM.feel(dt); HARM.step(dt);                                  /* what still hurts: 39a */
  if (S.wreck) SMASH.core(dt); else physicsCore(dt);
  /* staged: an automatic is held on the line until you press the gas */
  if (S.auto && S.throttle < 0.10 && Math.abs(S.distance - (S.d0 || 0)) < 3 &&
      ((S.mode === "drag" || S.mode === "pinkslip") && (S.dragState === "staging" || S.dragState === "lights" || S.dragState === "green") ||
       S.mode === "runway")){ S.speed = 0; }

  /* --- post-core effects --- */
  const speedAbs = Math.abs(S.speed);

  if (S.launchHold){
    const holdRpm = E.idle + (E.redline - E.idle) * clamp(S.launchRpmFrac || 0.52, 0.25, 0.85);
    if (S.limiterType === "twostep" && S.throttle > 0.5 && Math.random() < dt*14) EXF.event("launch");
    S.rpm += (holdRpm - S.rpm) * (1 - Math.exp(-dt/0.08));
    S.speed = 0;
    if (E.turbo) S.boost += (E.turbo.maxBoost * TUNE.boost * 0.92 - S.boost) * (1 - Math.exp(-dt/0.5));
  }
  if (S.mode === "dyno"){
    S.speed = 0;
    if (window.DYNO) DYNO.step(dt);
  }

  /* lateral movement: bicycle-ish model with a real grip limit.
     Desired lateral accel from steering, capped by mu*g; excess = understeer
     (car ploughs wide) unless handbrake/clutch-kick breaks the rear loose. */
  const curveSlope = (curveAt(S.distance + 30) - curveAt(S.distance)) / 30;
  const gripMu = gripFactor() * ((S._assist && S._assist.grip) || 1);
  /* ---- tires and weight -----------------------------------------------
     The wheel asks for a sideways speed, the tires decide what you get.
     CHASSIS.corner() gives the front and rear axle their own limit from the
     weight on them and from what braking and power already use up. Front out
     of grip: the car washes wide. Rear out of grip: the tail comes round. */
  const B0 = BODIES[S.bodyIdx] || {}, massK = effMass(), CH = CHASSIS.spec(S.bodyIdx);
  const layout = S.drivetrain || B0.drive || "rwd";
  CHASSIS.loads(dt, S.launchHold || S.burnout ? 0 : S._accelSm || 0);
  const push = effGear() !== 0 ? S.pushUse || 0 : 0, bk = S._brk || {}, stopUse = S.brake > 0.02 ? 1 : 0;
  const loose = S.time < S.looseUntil ? 0.96 : 0;
  let fxF = Math.max((bk.useF || 0) * stopUse, layout === "fwd" ? push : layout === "awd" ? push * 0.72 : 0);
  let fxR = Math.max((bk.useR || 0) * stopUse, layout === "rwd" ? push : layout === "awd" ? push * 0.80 : 0, S.handbrake && speedAbs > 3 ? 0.985 : 0, loose);
  if (S.spinW > 0.3){ if (layout !== "rwd") fxF = Math.max(fxF, 0.93); if (layout !== "fwd") fxR = Math.max(fxR, 0.95); }
  const GAME_G = 1.9;                                            /* sideways feel is scaled up from real g */
  let latAccel = 0, overR = 0; const steerN = clamp(S.steer / (S._lock || 1), -1.15, 1.15);     /* wheel, -1..1 of what this speed allows */
  const canTurn = !S.airborne && !S.wreck && S.mode !== "dyno" && S.mode !== "meet" && S.mode !== "mechanic";
  if (canTurn){
    const dirSign = Math.sign(S.speed || 1);
    const agility = clamp(Math.pow(0.80 / (B0.lane || 0.85), 0.85) * Math.pow(1350 / clamp(massK, 600, 9000), 0.14), 0.42, 1.34);
    /* sideways speed the car can carry: builds quickly, peaks in town, tapers at speed */
    let rate = 5.9 * smooth(clamp(speedAbs / 10, 0, 1)) * lerp(1, 0.70, smooth(clamp((speedAbs - 20) / 42, 0, 1)));
    rate *= agility * S.mod.turn;
    const slick = S.airborne ? 0 : slippery(), slickV = slick * clamp((speedAbs - 7) / 16, 0, 1);      /* worn or wet tires (30) */
    rate *= 1 - 0.22 * slickV;
    /* weight on the nose bites, a light nose floats; spinning front wheels pull straight */
    rate *= clamp(1 + ((S.loadF - CH.nose) * 1.15), 0.80, 1.20);
    if (layout === "fwd") rate *= 1 - 0.22 * push * push;
    if (S.lockF > 0.3) rate *= lerp(1, 0.25, S.lockF);            /* locked fronts do not steer */
    if (Math.abs(S.slideA || 0) > 0.5) rate *= 0.84;              /* sliding: less bite, more angle */
    let wantLatVel = steerN * rate * dirSign;
    if (!BEND_MODES[S.mode]) wantLatVel -= curveSlope * speedAbs * speedAbs * 0.016 * dirSign;
    if (WEA.wind > .3 && !S.inTunnel) wantLatVel += Math.sin(S.time*0.7) * clamp(speedAbs/30,0,1) * 0.45 * clamp((WEA.wind - .3) / .4, 0, 1); /* gusts */
    wantLatVel += SMASH.pull();                                   /* a burst tire drags to its own side: hold the wheel against it */
    if (S.hydro > 0) wantLatVel *= 0.22;
    /* a bend pushes the car wide faster and faster with speed: hold the wheel
       into it. Well above the safe speed even full lock is not enough. */
    const bend = S.speed > 1 ? bendAt(S.distance) : 0;
    const over0 = bend ? speedAbs / bendSafe(nextBend(S.distance)) : 0;
    if (bend) wantLatVel -= bend * 2.9 * Math.min(7, Math.pow(over0, over0 > 1 ? 3 : 2)) * (S.assist === "casual" ? 0.7 : 1);
    /* how fast it gets there; letting go straightens the car up promptly */
    const easing = Math.abs(wantLatVel) < Math.abs(S.latVel) || Math.sign(wantLatVel) !== Math.sign(S.latVel);
    const heavy = clamp(Math.pow(massK / 1400, 0.42), 0.76, 2.1);
    const react = lerp(0.100, 0.180, smooth(clamp((speedAbs - 8) / 45, 0, 1))) * heavy * (easing ? 0.62 : 1) / S.mod.resp / Math.sqrt(clamp(gripMu, 0.3, 1.2)) * (1 + 1.5 * slickV);      /* slippery: late to turn in, and it keeps sliding when you let go */
    const raw = (wantLatVel - S.latVel) / react / GAME_G / 9.81;                                /* in g */
    const T = CHASSIS.corner(raw, 1.04 * gripMu, S.mod.lat, clamp(S.mod.bal || 0, -1, 1), fxF, fxR, Math.abs(S.latAccel || 0) / 9.81);
    latAccel = T.got * 9.81 * GAME_G;
    /* a held wheel keeps the car cornering, so the rear has to hold that as well. ABS leaves it some room while braking */
    const hold = Math.abs(steerN) * 0.80 * clamp(gripMu, 0.62, 1.3) * (1 + slickV * (tcNow() ? 0.42 : 0.80)) * (S.assist === "casual" ? 0.8 : 1) * clamp((speedAbs - 4) / 8, 0, 1);
    const fxHold = Math.max(absNow() && stopUse && !S.handbrake ? (bk.useR || 0) * 0.68 : fxR * (stopUse && !S.handbrake ? 1 : 0), layout === "rwd" ? push : layout === "awd" ? push * 0.72 : 0, S.handbrake ? 0.985 : 0, loose, S.spinW > 0.3 && layout !== "fwd" ? 0.95 : 0);
    const H = CHASSIS.corner(hold, 1.04 * gripMu, S.mod.lat, clamp(S.mod.bal || 0, -1, 1), 0, fxHold, 0.5);
    overR = Math.max(0, T.overR - 1, hold / H.R - 1);
    /* washing wide: the front has been past its limit for a moment while you hold the wheel over */
    const wide = clamp(Math.abs(steerN) * 1.6 - 0.5, 0, 1) * Math.max(S.lockF || 0, clamp((T.overF - 1.7) * 0.7, 0, 1), layout === "fwd" ? clamp(S.spinW * 1.2, 0, 1) : 0) * clamp(speedAbs / 12, 0, 1);
    S.slideF = (S.slideF || 0) + (wide - (S.slideF || 0)) * (1 - Math.exp(-dt / 0.12));
    S.understeer = S.slideF > 0.5 && speedAbs > 12;
    if (S.slideF > 0.35) S.slip = Math.max(S.slip, 0.34);
    S.latVel += latAccel * dt;
    if (speedAbs < 2) S.latVel *= Math.exp(-dt * 6);
    if (Math.abs(S.latVel) < 0.02 && steerN === 0) S.latVel = 0;
    S.lat += S.latVel * dt * 0.24;
  } else S.slideF = 0;
  S._rearUse = absNow() && S.brake > 0.02 && !S.handbrake ? Math.max(fxR * 0.68, layout === "rwd" ? push : 0) : fxR; S._overR = overR;
  latAccel /= GAME_G;                                             /* report believable g to body roll, sound and HUD */
  S.latAccel = latAccel;
  /* the body leans on its springs: tall, soft cars lean far and rock back, low stiff ones barely move */
  const lean = (B0.roll || 1) * S.mod.roll, stiffN = clamp(S.suspStiff || 0.5, 0.05, 1);
  const rollTarget = clamp(-latAccel * 0.0150 * lean * (1.30 - stiffN * 0.75) * clamp(CH.cg / 0.5, 0.75, 1.4), -0.150, 0.150);
  const rollW = lerp(7.5, 14, stiffN) / Math.sqrt(clamp(lean, 0.5, 1.6)), rollZ = lerp(0.55, 0.95, stiffN);
  S.rollVel = clamp((S.rollVel || 0) + ((rollTarget - (S.roll || 0)) * rollW * rollW - (S.rollVel || 0) * 2 * rollZ * rollW) * dt, -2, 2);
  S.roll = clamp((S.roll || 0) + S.rollVel * dt, -0.17, 0.17);
  /* pitch is owned by ONE spring at the end of physics(). Do not add another here. */
  const latBound = latBoundForMode();
  S.offroad = Math.abs(S.lat) > tarmacEdge() + 0.02 &&
    !["freeroam","stunt","monster","offroad","runway","rally"].includes(S.mode);
  /* ran wide in a bend: the verge slows you hard and the barrier hurts */
  if (BEND_MODES[S.mode] && speedAbs > 7 && Math.abs(S.lat) > 1.18 && bendAt(S.distance) * S.lat < 0){
    S.speed -= Math.sign(S.speed) * dt * 15; S.shake = Math.max(S.shake, 0.3);
    if (Math.abs(S.lat) > latBound + 0.04 && S.time - (S.bendHitAt || -9) > 1.6){
      S.bendHitAt = S.time; S.speed *= 0.62; CARS.hit("side"); S.damage = Math.min(100, S.damage + clamp(speedAbs * 0.16, 2, 8)); S.shake = 0.8;
      audioClunk(1.2); say("You ran wide! Brake before the bend and steer " + (S.lat < 0 ? "right" : "left") + ".", true);
    }
  }
  if (S.offroad && speedAbs > 4){                  /* loose ground drags, more the faster and further out you go */
    S.speed -= Math.sign(S.speed) * dt * (2.4 + (Math.abs(S.lat) > tarmacEdge() + 0.4 ? speedAbs * 0.07 : 0));
    S.shake = Math.max(S.shake, 0.22);
  }
  holdRoadEdges(dt);

  /* ---- heading and slides ----
     S.yaw = the small angle a turning car takes + S.slideA, the angle of a real slide.
     The rear tires pull the car straight again with whatever grip they have left:
     wheelspin, a locked handbrake or a hard stop leave little, so the slide stays.
     Steering against it, or lifting off, brings it back. */
  const casual = S.assist === "casual", real = S.assist === "real";
  const steerRate = dt > 0 ? (S.steer - (S._prevSteer || 0)) / dt : 0;
  S._prevSteer = S.steer;
  if (Math.abs(S.steer) > 0.30) { if (Math.sign(S.steer) !== S._flickSide){ S._flickWas = S._flickSide; S._flickFrom = S._flickLast || -9; S._flickSide = Math.sign(S.steer); } S._flickLast = S.time; }
  /* only a real left-right (or right-left) flick counts, not every tap */
  const reversed = S._flickWas && S._flickWas !== S._flickSide && S.time - S._flickFrom < 0.32;
  if (reversed && Math.abs(steerRate) > 2.6 && speedAbs > 13 && layout !== "fwd" && S.throttle > 0.3 && Math.abs(S.yaw) < 0.3
      && S.time - (S._flickAt || -9) > 1.2){
    S._flickAt = S.time; S.looseUntil = S.time + 0.40;            /* the weight swings across and the rear lets go */
    S.slip = Math.max(S.slip, 0.62);
  }
  {
    const fast = clamp(speedAbs / 22, 0, 1), before = S._attitude || 0, calm = canTurn ? 1 : 0;
    S._attitude = before + (steerN * (S._lock || 1) * fast * 0.34 * (1 + (S.mod.bal || 0) * 0.2) * calm * clamp(1.2 - Math.abs(S.slideA || 0) * 1.5, 0.25, 1) - before) * (1 - Math.exp(-dt / 0.13));
    /* anything that turned the car from outside (a police shunt) becomes part of the slide */
    let A = clamp(S.yaw - before, -1.25, 1.25), W = S.yawVel || 0;
    const use = S._rearUse || 0, rolling = clamp((speedAbs - 5) / 7, 0, 1), side = Math.sign(A) || Math.sign(steerN);
    const straight = Math.sqrt(Math.max(0.04, 1 - use * use * 0.96));                             /* rear grip left to straighten the car */
    const grab = clamp(gripMu, 0.35, 1.25);
    const cap = layout === "rwd" ? 0.98 : layout === "awd" ? 0.80 : 0.72;
    /* the tail is pushed out by the cornering force it cannot hold */
    const lost = clamp((S._overR || 0) * 1.2, 0, 1) * Math.abs(steerN) * rolling;
    const quick = clamp(Math.pow(1400 / massK, 0.25), 0.62, 1.15) * clamp(2.65 / CH.base, 0.6, 1.2);
    let kick = lost * Math.sign(steerN) * 9.5 * quick * (S.mod.trail || 1) * clamp(1.15 - Math.abs(A) / (cap * 0.8), 0, 1);
    if (S.lockR > 0.5 && !S.handbrake) kick += side * 2.2 * rolling;                                /* locked rears swap ends */
    /* holding a slide: power keeps it wide, and the wheel sets how wide */
    const into = Math.sign(steerN) === side ? Math.abs(steerN) : -Math.abs(steerN), sliding = Math.abs(A) > 0.12;
    let pull = -A * lerp(3.4, 21, straight) * grab;
    const feeding = sliding && layout !== "fwd" && !casual && S.throttle > 0.40 && speedAbs > 8 && !(S.brake > 0.3);
    let hold = 0;
    if (feeding){
      hold = (layout === "rwd" ? 0.52 : 0.36) * clamp((S.throttle - 0.40) / 0.35, 0, 1) * clamp(1.45 - gripMu * 0.45, 0.8, 1.25) * (0.62 + 0.38 * (S.mod.diff || 1)) * (1 + (S.mod.bal || 0) * 0.18) * clamp(1 + into * 0.42, 0.35, 1.42);
      if (Math.abs(A) > 0.16) pull = (side * Math.min(hold, cap) - A) * 15 * grab;
      S.slip = Math.max(S.slip, 0.50);
    }
    if (into < 0 && sliding) pull += -side * 9 * -into * grab * (casual ? 1.5 : real ? 0.8 : 1.1); /* steering against it */
    const soft = Math.max(0, Math.abs(A) - cap);                                                      /* near a spin the front tires drag it back */
    pull -= side * soft * 40;
    const damp = lerp(4.6, 8.4, straight) * (casual ? 1.35 : real ? 0.92 : 1.08);
    W += (kick + pull - W * damp) * dt; if (!canTurn || speedAbs < 3) W -= W * Math.min(1, dt * 12);
    A += W * dt; if (speedAbs < 3 || !canTurn) A *= Math.exp(-dt * 5);
    if (Math.abs(A) < 0.004 && Math.abs(W) < 0.02){ A = 0; W = 0; }
    S.yawVel = clamp(W, -5, 5); S.slideA = A; S.yaw = clamp(S._attitude + A, -1.25, 1.25);
    const out = clamp((Math.abs(A) - 0.09) / 0.40, 0, 1) * rolling;
    S.slideR = (S.slideR || 0) + (out - (S.slideR || 0)) * (1 - Math.exp(-dt / 0.06));
    if (out > 0.15) S.slip = Math.max(S.slip, 0.35 + out * 0.35);
    if (Math.abs(A) > 0.28 && speedAbs > 8) S.speed -= Math.sign(S.speed) * dt * Math.sin(Math.abs(A)) * 2.0 * grab;   /* sideways tires scrub speed off */
  }
  if (S.handbrake && speedAbs > 6) S.slip = Math.max(S.slip, 0.65);
  const drifting = Math.abs(S.yaw) > 0.30 && speedAbs > 9;
  if (drifting){
    const pts = Math.abs(S.yaw) * speedAbs * dt * 11.5;
    S.driftChain += pts; S.driftScore += pts; S.score += pts;
    S.comboUntil = S.time + 2.2;
    S.tireTemp = Math.min(150, S.tireTemp + dt*14);
    S.tireWear = Math.min(1, S.tireWear + dt*0.004*(S.mod.wear || 1));
    if (typeof addSkidMark === "function") addSkidMark();
    if (Math.random() < 0.6) smoke.push({ x: roadW/2 + (Math.random()-0.5)*roadW*0.42,
      y: roadH*0.94, r: 13+Math.random()*22, life: 1, vx:(Math.random()-0.5)*44 });
  } else if (S.time > S.comboUntil && S.driftChain > 0){
    if (S.driftChain > S.driftBest) S.driftBest = S.driftChain;
    const r = rec();
    if (!r.drift || S.driftChain > r.drift) r.drift = Math.round(S.driftChain);
    if (S.driftChain > 250){ say("Drift chain " + Math.round(S.driftChain) + " pts banked.");
      if (typeof earnMoney === "function") earnMoney(Math.round(S.driftChain/12), "drift"); }
    S.driftChain = 0;
  }

  /* fuel / battery, damage from heat, tires */
  if (S.engineOn){
    /* a big engine drinks more than a small one, and lifting off in gear cuts the fuel */
    const size = E._size || (E._size = peakStats(E).pp / 330), thirst = clamp(Math.pow(size, 0.5), 0.6, 1.7), idle = clamp(Math.pow(size, 0.9), 0.5, 2.6), coast = !E.electric && S.throttle < 0.04 && effGear() !== 0 && S.rpm > E.idle + 700 ? 0 : 1;
    const drain = (E.electric ? 0.055 : 0.16) * (0.25 * coast * idle + S.load * 1.5 * thirst) *
      (S.driveMode === "eco" ? 0.72 : S.driveMode === "track" ? 1.18 : 1) * dt;
    S.fuel = Math.max(0, S.fuel - drain);
    if (S.fuel <= 0 && S.engineOn){
      S.engineOn = false; S.stalled = !E.electric;
      say(E.electric ? "Battery empty! Roll to the side of the road." : "Out of gas! Roll to the side of the road.", true);
      refreshStartUI(); }
  }
  const strain = 0.12 + 0.88*clamp((S.rpm / E.redline - 0.2) / 0.6, 0, 1);      /* idling to cool down does little harm */
  if (S.temp > 110 && S.temp <= 118 && S.engineOn && !E.electric) S.engDmg = Math.min(100, S.engDmg + dt*(S.temp - 110)*0.09*strain);      /* running hot wears it for good */
  if (S.temp > 118 && S.engineOn){
    S.engDmg = Math.min(100, S.engDmg + dt*(0.8 + (S.temp - 118)*0.30)*strain);      /* "Check engine: OVERHEATING" has told it once */
  }
  /* rubber warms from rolling, from every bit of cornering and braking it has to hold, and most of all from sliding; wet roads cool it */
  const airNow = typeof engineAmbient === "function" ? engineAmbient() : 20, work = clamp(Math.hypot(S._accelSm || 0, S.latAccel || 0) / 9.81, 0, 1.3) * clamp(speedAbs / 12, 0, 1);
  const tireTarget = airNow + 6 + (speedAbs*0.55 + work*42) * (wetRoad() || S.cond === "snow" ? 0.55 : 1) + S.slip*55;
  S.tireTemp += (clamp(tireTarget, -5, 132) - S.tireTemp) * (1 - Math.exp(-dt/(tireTarget > S.tireTemp ? 9 : 16)));
  if (S.slip > 0.5 && speedAbs > 3) S.tireWear = Math.min(1, S.tireWear + dt*0.0035*(S.mod.wear || 1));

  /* anti-lag: keep boost, bang + flame on lift-off */
  if (SND.antilag && S.driveMode === "track" && E.turbo && S.engineOn && S.rpm > E.redline*0.45){
    if (S.throttle < 0.25){
      S.boost = Math.max(S.boost, E.turbo.maxBoost * TUNE.boost * 0.62);
    }
  }

  /* run tracking: quarter mile + top speed from any standing start */
  if (speedAbs < 0.3 && S.mode !== "drag" && S.mode !== "pinkslip"){ S.runStart = null; S.quarterDone = false; }
  if (S.runStart === null && S.speed > 0.8 && S.prevSpeedExt <= 0.8){
    S.runStart = S.time; S.runStartDist = S.distance; S.quarterDone = false;
  }
  /* only a real run counts: from a standstill and flat out. The strips and career events have a clock of their own */
  S.runLift = S.throttle < 0.5 || S.brake > 0.15 ? (S.runLift || 0) + dt : 0;
  if (S.runLift > 1 || S.mode === "drag" || S.career_run) S.runStart = null;
  if (S.runStart !== null && !S.quarterDone && S.mode !== "pinkslip" && S.distance - S.runStartDist >= 402.3){
    S.quarterDone = true;
    const et = S.time - S.runStart, r = rec();
    if (et > 5){
    if (!r.quarter || et < r.quarter) r.quarter = et;
    say("Quarter mile " + et.toFixed(2) + " s at " + roadPace(S.speed*2.237) + "."); }
  }
  const mphNow = speedAbs * 2.23694;
  if (mphNow > S.topSpeed) S.topSpeed = mphNow;
  const rTop = rec();
  if (!rTop.top || mphNow > rTop.top) rTop.top = Math.round(mphNow);
  if (S.mode === "hill" && S.distance > S.hillBest) S.hillBest = S.distance;

  /* traffic AI: IDM-style following, smooth lane changes with signals,
     yielding, honking, fair collisions */
  const smart = window.TRAFFIC && !SOLID.off; if (smart) TRAFFIC.step(dt, speedAbs);
  const want = smart ? 0 : trafficWanted();
  S.trafficTimer -= dt;
  if (S.traffic.length < want && S.trafficTimer <= 0){ spawnTraffic(); S.trafficTimer = S.mode === "rushhour" ? 0.55 : 1.15; }
  const lanes = lanesForMode();
  if (!smart) for (let i = S.traffic.length-1; i >= 0; i--){
    const c = S.traffic[i];
    c.wheelSpin += c.speed * dt / 0.33;
    c.honkCooldown -= dt; c.hitCooldown -= dt;
    /* find leader: nearest car (or player) ahead in my lane band */
    let leaderGap = 1e9, leaderSpeed = 99;
    for (const o of S.traffic){
      if (o === c) continue;
      const gap = o.dist - c.dist - (o.len + c.len)/2;
      if (Math.abs(o.lat - c.lat) < 0.42 && gap > -2 && gap < leaderGap){ leaderGap = gap; leaderSpeed = o.speed; }
    }
    for (const o of S.things){
      if (!o.solid || o.hit || o.kind === "cone") continue;
      const gap = o.dist - c.dist - (o.len + c.len)/2;
      if (Math.abs(o.lat - c.lat) < 0.18 + o.w * 0.5 && gap > -2 && gap < leaderGap){ leaderGap = gap; leaderSpeed = 0; }
    }
    const pGap = S.distance - c.dist - (4.6 + c.len)/2;
    if (Math.abs(S.lat - c.lat) < 0.44 && pGap > -2 && pGap < leaderGap){ leaderGap = pGap; leaderSpeed = Math.max(0, S.speed); }
    /* desired speed: cruise by personality, congestion wave, curves, weather */
    const P = TRAFFIC_PERS[c.pers] || TRAFFIC_PERS.normal;
    let desired = c.hurt ? Math.min(c.cruise, 5.5) : c.cruise;      /* somebody you hit limps on with the hazards going */
    if (S.mode === "rushhour") desired *= 0.55 + 0.45*Math.sin(S.time*0.35 + c.phase + c.dist*0.012);
    if (S.mode === "mountain" || S.mode === "touge") desired = Math.min(desired, 13 - Math.abs(curveAt(c.dist))*2.2);
    desired *= 1 - 0.12 * Math.max(WEA.wetHere(c.lat), WEA.dust) - 0.05 * WEA.deep();      /* they slow down as the road gets wet, and speed up as it dries */
    if (WEA.cover() > .3) desired *= lerp(1, 0.72, WEA.cover()); else if (seasonNow() === "winter") desired *= 0.92;
    desired *= 1 - 0.10 * WEA.fog;
    /* city intersection: stop for red, zipper at merges (rush hour) */
    let stopGap = 1e9;
    if (S.mode === "city" || S.mode === "taxi" || S.mode === "delivery"){
      const nl = nextCityLight(c.dist);
      /* stop at the stop line (12 m before the cross street) on red,
         or on amber if there is still room to stop comfortably */
      if (nl.dist > c.dist && (nl.state === 0 || (nl.state === 1 && nl.dist - c.dist > 22)))
        stopGap = nl.dist - 12 - c.dist - c.len / 2;
    }
    if (stopGap < leaderGap && stopGap > -2){ leaderGap = stopGap; leaderSpeed = 0; }
    /* IDM following: gap = 8m + 0.6s headway, scaled by personality.
       Reaction lag: leader speed is perceived ~0.4s late. */
    c.reactT = (c.reactT || 0) + dt;
    if (c.reactT > 0.4){ c.lastLeaderSpeed = leaderSpeed; c.reactT = 0; }
    const seenLeader = leaderGap > 90 ? leaderSpeed : (c.lastLeaderSpeed ?? leaderSpeed);
    const safeGap = (8 + c.speed * 0.62) * P.gap;
    const maxAccel = (c.style === "truck" ? 1.15 : 2.5) * P.accel;
    const maxBrake = (c.style === "truck" ? 4.6 : 6.8) * P.brake;
    let targetAccel;
    if (leaderGap < safeGap * 1.9){
      const closing = c.speed - seenLeader;
      const idm = maxAccel * (1 - Math.pow(c.speed / Math.max(desired,1), 4)
        - Math.pow(safeGap / Math.max(leaderGap, 1.2), 2)) - closing * 0.55;
      targetAccel = clamp(idm, -maxBrake, maxAccel);
      /* hard safety: never plan to arrive inside the protection bubble */
      if (leaderGap < safeGap * 0.55) targetAccel = Math.min(targetAccel, -maxBrake * 0.85);
    } else targetAccel = clamp((desired - c.speed) * 0.55, -3.2 * P.brake, maxAccel);
    /* player protection bubble: ease off / open a gap, never dive at the player */
    const pRel = c.dist - S.distance;
    if (Math.abs(pRel) < 26 && Math.abs(c.lat - S.lat) < 0.55){
      if (pRel > 0 && pRel < 15) targetAccel = Math.max(targetAccel, 0.4);       // pull away ahead
      if (pRel < 0 && pRel > -15) targetAccel = Math.min(targetAccel, -1.2);     // drop back behind
    }
    /* player signalling into my lane: open a gap instead of closing it */
    if (S.signal && Math.sign(c.lat - S.lat) === S.signal &&
        Math.abs(c.lat - S.lat) > 0.30 && Math.abs(c.lat - S.lat) < 1.05){
      if (pRel > 2 && pRel < 34) targetAccel = Math.max(targetAccel, 0.55);
      if (pRel < -2 && pRel > -30) targetAccel = Math.min(targetAccel, -1.1);
    }
    /* damaged / hazard player: give room, flash hazards back if close behind */
    c.hazard = c.hurt || !!(S.hazard && pRel < -6 && pRel > -34 && Math.abs(c.lat - S.lat) < 0.6);
    /* ambulance/fire: traffic signals and pulls over */
    if ((S.mode === "ambulance" || S.mode === "fire") && pRel > -4 && pRel < 55){
      const edgeIdx = c.lat >= 0 ? lanes.length-1 : 0;
      if (c.laneIdx !== edgeIdx && c.signalTimer <= 0){
        c.signal = Math.sign(lanes[edgeIdx] - c.lat) || 1;
        c.signalTimer = Math.max(c.signalTimer, 0.9);
        c.pendingLat = lanes[edgeIdx]; c.laneIdx = edgeIdx;
      }
      targetAccel = Math.min(targetAccel, 0.4);
    }
    /* taxi: occasionally signals toward the curb in the city, pauses, rejoins */
    if (c.pers === "taxi" && (S.mode === "city" || S.mode === "taxi" || S.mode === "rushhour")){
      c.taxiTimer = (c.taxiTimer ?? (14 + Math.random()*20)) - dt;
      if (c.taxiTimer <= 0 && c.signalTimer <= 0 && Math.abs(c.targetLat - c.lat) < 0.02){
        c.taxiTimer = 22 + Math.random()*26;
        const curbIdx = lanes.length - 1;
        if (c.laneIdx !== curbIdx){
          c.signal = 1; c.signalTimer = 1.5; c.pendingLat = lanes[curbIdx]; c.laneIdx = curbIdx;
          c.curbPause = 3.5;
        }
      }
      if (c.curbPause > 0 && Math.abs(c.lat - lanes[lanes.length-1]) < 0.05){
        c.curbPause -= dt; targetAccel = Math.min(targetAccel, -2.2);
        if (c.curbPause <= 0) c.cruise = Math.max(c.cruise, 11);
      }
    }
    /* police personality: warns (light flash via hazard) — never rams */
    if (c.pers === "police" && Math.abs(pRel) < 30 && speedAbs > 31)
      c.hazard = true;
    /* lane-change decisions: signal >=1.2s first, check gap, cooldown after */
    c.changeTimer -= dt; c.changeCooldown = Math.max(0, (c.changeCooldown || 0) - dt);
    const changing = Math.abs(c.targetLat - c.lat) > 0.02;
    if (!changing && c.signalTimer <= 0 && c.changeTimer <= 0 && c.changeCooldown <= 0
        && S.mode !== "rushhour" && Math.abs(pRel) > 14){
      c.changeTimer = (7 + Math.random()*9) / P.change;
      const stuck = leaderGap < safeGap * 1.15 && leaderSpeed < c.cruise - 2.2;
      const wander = Math.random() < 0.16 * P.change;
      if (stuck || wander){
        /* overtake on the left when stuck; keep-right drift otherwise */
        const dir = stuck ? (c.laneIdx > 0 ? -1 : 1)
                  : (c.laneIdx < lanes.length-1 && Math.random() < 0.62 ? 1 : -1);
        const nl = clamp(c.laneIdx + dir, 0, lanes.length-1);
        if (nl !== c.laneIdx){
          const nlLat = lanes[nl];
          let clear = true;
          for (const o of S.traffic){
            if (o === c) continue;
            /* need a real gap: nobody alongside, nobody closing fast behind */
            if (Math.abs(o.lat - nlLat) < 0.45){
              const g = o.dist - c.dist;
              if (Math.abs(g) < 24) clear = false;
              if (g < 0 && g > -46 && o.speed > c.speed + 4) clear = false;
            }
          }
          if (Math.abs(S.lat - nlLat) < 0.52 && Math.abs(S.distance - c.dist) < 34) clear = false;
          if (clear){
            c.laneIdx = nl; c.signal = dir;
            c.signalTimer = Math.max(1.25, P.signal);   // signal first, then move
            c.pendingLat = nlLat; c.fromLat = c.lat;
          }
        }
      }
    }
    if (c.signalTimer > 0){
      c.signalTimer -= dt;
      if (c.signalTimer <= 0 && c.pendingLat !== undefined){
        /* re-check before moving: abort cleanly if the gap closed */
        let blocked = Math.abs(S.lat - c.pendingLat) < 0.5 && Math.abs(S.distance - c.dist) < 20;
        for (const o of S.traffic){
          if (o !== c && Math.abs(o.lat - c.pendingLat) < 0.45 && Math.abs(o.dist - c.dist) < 15) blocked = true;
        }
        if (blocked){
          c.laneIdx = lanes.reduce((bi,b,idx)=> Math.abs(b-c.lat) < Math.abs(lanes[bi]-c.lat) ? idx : bi, 0);
          c.signal = 0; c.pendingLat = undefined; c.changeCooldown = 6;
        } else { c.targetLat = c.pendingLat; c.pendingLat = undefined; }
      }
    }
    /* smooth lateral move over ~2.8-3.6s; abort/hold if player dives alongside */
    const latBefore = c.lat;
    if (Math.abs(c.targetLat - c.lat) > 0.005){
      if (Math.abs(S.lat - c.targetLat) < 0.44 && Math.abs(S.distance - c.dist) < 10 && Math.abs(S.speed - c.speed) < 10){
        /* hold position, keep signalling, honk once */
        if (c.honkCooldown <= 0){ c.honkCooldown = 6; if (typeof honk === "function") honk(0.35, c.style === "truck"); }
      } else {
        const total = Math.max(Math.abs(c.targetLat - (c.fromLat ?? c.lat)), 0.3);
        const done = clamp(1 - Math.abs(c.targetLat - c.lat) / total, 0, 1);
        const ease = 0.35 + Math.sin(done * Math.PI) * 0.95;   // slow-fast-slow
        const rate = total / (c.style === "truck" ? 3.8 : 3.1) * ease;
        c.lat += clamp(c.targetLat - c.lat, -rate*dt, rate*dt);
      }
      if (Math.abs(c.targetLat - c.lat) <= 0.012){
        c.lat = c.targetLat; c.signal = 0; c.changeCooldown = 6; c.fromLat = undefined;
      }
    } else if (c.signalTimer <= 0) c.signal = 0;
    c.yaw = clamp((c.lat - latBefore) / Math.max(dt, 0.001) * 0.16, -0.22, 0.22);
    /* jerk-limited accel; brake lights tell the truth */
    c.accel += clamp(targetAccel - c.accel, -11*dt, 6*dt);
    c.speed = Math.max(0, c.speed + c.accel * dt);
    c.brakeLight = c.accel < -0.45 || (stopGap < 14 && c.speed < 1.5);
    c.dist += c.speed * dt;
    const rel = c.dist - S.distance;
    if (rel < -30 || rel > 340 || (S.chase && S.lastBlockAt && Math.abs(c.dist - S.lastBlockAt) < 30 && rel > 60)){ S.traffic.splice(i,1); continue; }
    /* honk if player blocks / cuts in close ahead */
    if (c.honkCooldown <= 0 && pGap > 1 && pGap < 11 && Math.abs(S.lat - c.lat) < 0.5 && S.speed < c.speed - 2){
      c.honkCooldown = 6 + Math.random()*5;
      if (typeof honk === "function") honk(0.5, c.style === "truck");
      say("Honk! You're blocking traffic.");
    }
    if (!c.passed && rel < -(c.len/2 + 2)){
      c.passed = true;
      const latGap = Math.abs(c.lat - S.lat);
      if (!c.hit && latGap > 0.47 && latGap < 0.98 && speedAbs > c.speed + 5){
        S.nearMiss++; S.score += 150;
        if (typeof earnMoney === "function") earnMoney(15, "near miss");
        if (S.mode !== "weave" || speedAbs*2.237 < 80) say("Near miss! +150 · +" + fmtMoney(payOf(15))); }
    }
    /* fair collision: real overlap of two car rectangles, using the
       hero car's actual length; the lateral box is a touch forgiving
       so a clean pass in the next lane never registers as a scrape */
    const heroLen = (BODIES[S.bodyIdx] && BODIES[S.bodyIdx].len) || 4.6;
    const latOverlap = Math.abs(c.lat - S.lat) < (c.w + BODIES[S.bodyIdx].w) * 0.21;
    const lonOverlap = Math.abs(rel) < (c.len + heroLen) / 2 - 0.40;
    if (latOverlap && lonOverlap && c.hitCooldown <= 0 && speedAbs > 1.2){
      const relSpeed = Math.abs(S.speed - c.speed);
      const sideSwipe = Math.abs(c.lat - S.lat) > 0.30;
      if (relSpeed > 1.1 || sideSwipe){
        c.hit = true; c.hitCooldown = 2.5; S.crashes++;
        const impact = clamp(relSpeed + (sideSwipe ? 2 : 0), 1.5, 38);
        const dmg = impact * (sideSwipe ? 0.38 : 0.85) * (S.rollCage ? 0.72 : 1) * (S.harness ? 0.9 : 1);
        CARS.hit(sideSwipe ? "side" : rel < 0 ? "rear" : "front"); S.damage = Math.min(100, S.damage + dmg);
        S.hitCar = c; if (typeof onCrash === "function") onCrash(impact, sideSwipe); if (impact > 9) c.hurt = true;
        if (S.wreck){ c.speed = Math.max(c.speed, S.wreck.v0 * (rel > 0 ? 0.8 : 0.4)); c.lat += Math.sign(c.lat - S.lat || 1) * 0.10; }
        else if (!sideSwipe && rel > 0) S.speed = Math.min(S.speed, Math.max(c.speed * 0.82, c.speed - 2));
        else { S.latVel += Math.sign(S.lat - c.lat || 1) * 1.4; S.speed *= 0.94; }
        /* rear-quarter contact fishtails the car; a pure side scrape
           mostly shoves it sideways (handled above) */
        if (rel < -1.2 && Math.abs(c.lat - S.lat) > 0.16)
          S.yaw += Math.sign(S.lat - c.lat || 1) * clamp(impact / 60, 0.05, 0.30);
        c.speed = Math.max(0, c.speed - impact * 0.16); c.accel = -4;
        S.shake = clamp(0.35 + impact/26, 0.4, 1); audioClunk(clamp(0.85 + impact/22, 0.9, 1.7), sideSwipe ? "scrape" : "crash");
        if (c.honkCooldown <= 0){ c.honkCooldown = 6; if (typeof honk === "function") honk(0.8, c.style === "truck"); }
        say(S.mode === "delivery" ? "Crash! The package took damage."
          : sideSwipe ? "Side scrape! Damage " + Math.round(S.damage) + "%."
          : "Crash! Damage " + Math.round(S.damage) + "%. Repair in the Garage.");
      }
    }
  }

  /* parked cars on the far city shoulder are solid (85% length box) */
  if ((!window.SOLID || SOLID.off) && (S.mode === "city" || S.mode === "taxi" || S.mode === "delivery") &&
      speedAbs > 1.2 && S.time - (S._parkHitAt || -9) > 2){
    const pIdx = Math.round((S.distance - 20) / 41);
    for (const ii of [pIdx - 1, pIdx, pIdx + 1]){
      const pk = parkedSlot(ii);
      if (!pk) continue;
      const heroLen2 = (BODIES[S.bodyIdx] && BODIES[S.bodyIdx].len) || 4.6;
      if (Math.abs(S.lat - pk.lat) < 0.36 &&
          Math.abs(S.distance - pk.dist) < (heroLen2 + 4.6) / 2 * 0.85){
        S._parkHitAt = S.time; S.crashes++;
        const impact = clamp(speedAbs * 0.55, 2, 24);
        CARS.hit("side"); S.damage = Math.min(100, S.damage + impact * 0.7 * (S.rollCage ? 0.72 : 1));
        if (typeof onCrash === "function") onCrash(impact, true);
        S.latVel += Math.sign(S.lat - pk.lat || 1) * 1.6;
        S.speed *= 0.72;
        S.shake = clamp(0.35 + impact / 26, 0.4, 1); audioClunk(clamp(0.85 + impact/22, 0.9, 1.7), "scrape");
        say("You clipped a parked car! Damage " + Math.round(S.damage) + "%.");
        break;
      }
    }
  }

  /* puddles: good tread cuts through them up to about 60 mph, bald tires float from about 35 */
  const water = S.inTunnel ? 0 : WEA.pool;      /* puddles outlast the wet road */
  if (water > .3 && speedAbs > 9){
    const puddleDist = Math.floor(S.distance / 137) * 137 + 60;
    const puddleLat = [-0.66, 0, 0.66][Math.abs(Math.floor(S.distance/137)) % 3], floats = (15 + 12 * clamp(treadLeft(), 0, 1.3)) * (water > .7 ? 1 - (water - .7) / 3 : 1 + (.7 - water) * .6);
    if (Math.abs(S.distance - puddleDist) < 5 && Math.abs(S.lat - puddleLat) < 0.5 && S.hydro <= 0){
      if (speedAbs > floats){
        S.hydro = clamp(0.45 + (speedAbs - floats) * 0.05, 0.45, 1.3);
        say(S.tireWear > 0.6 ? "Hydroplaning! Worn tires can't clear the water." : "Hydroplaning! Steering's gone light…");
      } else S.speed -= Math.sign(S.speed) * dt * 3;          /* just a splash */
    }
  }
  if (S.hydro > 0) S.hydro -= dt;

  /* a car that is bent right through still moves, but the wheels rub and it only crawls: repair it, or get help on the spot (58) */
  if (S.damage >= 99.5 && !S.career_run && !DBG.god && speedAbs > 1 && !S.wreck && S.trainAt !== S.bodyIdx + 1){
    if (speedAbs > 9) S.speed -= Math.sign(S.speed) * dt * clamp((speedAbs - 9) * 1.5, 0, 9);
    if (Math.random() < dt * 14 && typeof railSpark === "function") railSpark(1);
    if (!(S.time - (S._bentAt ?? -99) < 45 && S.time >= S._bentAt)){ S._bentAt = S.time; say("The bodywork is rubbing on the wheels. Stop and call for help, or go to the garage.", true); }
  }

  /* tunnel detection */
  S.inTunnel = S.mode === "tunnel" && (S.distance % 700) < 430 && S.distance > 60;

  /* city intersections: announce the light 80-100 m out so there is
     time to plan, warn once on red, fine only for actually running it */
  if ((S.mode === "city" || S.mode === "taxi" || S.mode === "delivery") && speedAbs > 3){
    const nl = nextCityLight(S.distance);
    const gap = nl.dist - 12 - S.distance;
    if (gap > 78 && gap < 102 && S._cityAnnIdx !== nl.idx){
      S._cityAnnIdx = nl.idx; if (nl.state === 0) S._cityRedIdx = nl.idx;      /* said once; again only when the light changes */
      say("Intersection ahead — light is " +
        (nl.state === 2 ? "green." : nl.state === 1 ? "amber." : "red, get ready to brake."));
    }
    if (nl.state === 0 && gap > 24 && gap < 58 && S._cityRedIdx !== nl.idx && speedAbs > 9){
      S._cityRedIdx = nl.idx;
      say("Red light ahead — brake for the crosswalk.");
    }
    if (Math.abs(S.distance - (nl.dist - 12)) < 3 && nl.state === 0 &&
        S.time - S.redLightAt > 6 && S._cityFineIdx !== nl.idx){
      S._cityFineIdx = nl.idx;
      S.redLightAt = S.time; S.score = Math.max(0, S.score - 100);
      say("Ran a red light! −100"); crime(0.4, "Ran a red light");
    }
  }

  /* police cars, roadblocks and road events live in 36 */
  policeStep(dt); eventsStep(dt);

  /* delivery */
  if (S.mode === "delivery" && S.deliveryLeft > 0){
    S.deliveryTime += dt;
    S.deliveryLeft = Math.max(0, 900 - (S.distance - (S.d0 || 0)));
    if (S.deliveryLeft <= 0){
      const pkg = Math.max(0, 100 - (S.damage - S.deliveryDamage0) * 2);
      const pts = Math.round(pkg * 6 + Math.max(0, 240 - S.deliveryTime * 2));
      S.score += pts;
      /* career events pay through their stars, so no second payment there */
      const pay = S.career_run ? 0 : Math.round(pkg * 2 + Math.max(0, 100 - S.deliveryTime));
      if (pay) earnMoney(pay, "delivery");
      say("Delivered in " + S.deliveryTime.toFixed(1) + " s · package " + Math.round(pkg) + "% · +" + pts + " pts" +
        (pay ? " · +" + fmtMoney(payOf(pay)) : "") + ". Reset for another run.", true);
      }
  }

  /* parking: a car reverses into the box behind it on the right, a bike rides into one ahead */
  if (S.mode === "parking" && !S.parkDone){
    const inBox = Math.abs(S.distance - PARK_AT()) < 5 && S.lat > 0.45 && S.lat < 1.25;
    if (inBox && speedAbs < 0.25){
      S.parkHold += dt;
      if (S.parkHold > 1.6){
        S.parkDone = true; S.score += 400;
        say("Parked! Clean clutch control. +400 pts", true);
        }
    } else S.parkHold = 0;
  }

  /* free roam ramps + airborne */
  if (S.mode === "freeroam" && !S.airborne && speedAbs > 11){
    const rampDist = Math.floor(S.distance / 190) * 190 + 120;
    const rampLat = [-0.8, 0.2, 0.9][Math.abs(Math.floor(S.distance/190)) % 3];
    if (Math.abs(S.distance - rampDist) < 2.4 && Math.abs(S.lat - rampLat) < 0.55 && S.speed > 0){
      S.airborne = true; S.airVy = speedAbs * 0.24; S.jumps++;
      say("Airborne!"); }
  }
  if (S.airborne){
    S.airTime = (S.airTime||0) + dt;
    S.flipVel = (S.flipVel||0) + (S.steer * 2.6 + (S.handbrake ? 1.8 : 0) - (S.flipVel||0)*0.6) * dt;
    S.flip = (S.flip||0) + S.flipVel * dt;
    S.airY += S.airVy * dt; S.airVy -= 9.81 * dt;
    if (S.airY <= 0){
      S.airY = 0; S.airborne = false;
      const flips = Math.abs(S.flip||0) / (Math.PI*2);
      const clean = Math.abs(((S.flip||0) % (Math.PI*2) + Math.PI*3) % (Math.PI*2) - Math.PI) < 0.65;
      S.shake = Math.max(S.shake, clean ? 0.45 : 0.95); audioClunk(clean ? 1.1 : 1.7, "land");
      const pts = 120 + Math.round((S.airTime||0)*90) + (flips >= 0.85 && clean ? 350 : 0);
      S.score += pts;
      if (!clean && flips > 0.18){ S.damage = Math.min(100, S.damage + 14); say("Bad landing! Damage " + Math.round(S.damage) + "%."); }
      else { say((flips >= 0.85 ? "FLIP landed! " : "Landed! ") + "+" + pts + " · air " + (S.airTime||0).toFixed(1) + " s");
        if (typeof earnMoney === "function") earnMoney(Math.round(pts/4), "stunt"); }
      if (S.bridgeJump){ S.bridgeJump = false; earnMoney(200, "drawbridge");
        say("Drawbridge cleared! +" + fmtMoney(payOf(200) + (clean || flips <= 0.18 ? payOf(Math.round(pts / 4)) : 0)), true); }
      { const f = onBike() && !S.wreck && !DBG.god && FALLS.landed(speedAbs, flips, clean); if (f){ FALLS.start(f); SMASH.down(f.v); } }      /* two wheels forgive less: 39b */
      S.flip = 0; S.flipVel = 0; S.airTime = 0;
    }
  }

  /* Squat / dive: ONE spring on smoothed push and braking. How far and how
     springy follows from the car: a tall soft truck bows and rocks once, a
     low stiff racer stays flat. Rigid body, small angles only; nothing
     scales or squashes. The push is low-passed and clamped first, so clutch
     dumps, shifts and collisions can't jerk the body. */
  const accelRaw = dt > 0 ? clamp((S.speed - S.prevSpeedExt) / dt, -14, 11) : 0;
  S._accelSm = (S._accelSm || 0) + (accelRaw - (S._accelSm || 0)) *
    (1 - Math.exp(-dt / 0.11));
  const accelSm = Math.abs(S._accelSm) < 0.35 ? 0 : S._accelSm;
  const give = clamp(lean * (1.28 - stiffN * 0.62) * CH.lift / 0.19, 0.35, 1.7);
  const pitchTgt = S.airborne ? 0 : clamp(accelSm * 0.0029 * give, -0.031, 0.031);
  const pitchW = lerp(5.6, 10.5, stiffN), pitchZ = lerp(0.62, 1, stiffN);
  S.pitchVel = clamp((S.pitchVel || 0) +
    ((pitchTgt - (S.pitch || 0)) * pitchW * pitchW - (S.pitchVel || 0) * 2 * pitchZ * pitchW) * dt, -0.35, 0.35);
  S.pitch = clamp((S.pitch || 0) + S.pitchVel * dt, -0.034, 0.034);
  S.prevSpeedExt = S.speed;

  SMASH.step(dt);
  WEA.tick(dt); if (typeof megaPhysics === "function") megaPhysics(dt);
  if (S.time - S.lastObjectiveAt > 0.25) updateObjective(false);
}

/* a distance ahead in the units of the speedometer: feet or miles, meters or kilometers. Short ones move in steps, so the text stays readable */
function roadFar(m){
  m = Math.max(0, m || 0);
  if (S.units === "kmh") return m < 995 ? Math.round(m / 10) * 10 + " m" : (m / 1000).toFixed(1) + " km";
  return m < 300 ? Math.round(m * 3.28084 / 50) * 50 + " ft" : (m / 1609.34).toFixed(1) + " mi";
}
const roadPace = mph => S.units === "kmh" ? Math.round(mph * 1.60934) + " km/h" : Math.round(mph) + " mph";
/* what the bar says in places without numbers of their own */
const MODE_NAME = { drive:"Free drive", desert:"Desert highway", mechanic:"Mechanic bay" };
function updateObjective(force){
  S.lastObjectiveAt = S.time;
  const mph = Math.round(Math.abs(S.speed) * 2.237);
  let text = MODE_NAME[S.mode] || MODE_INFO[S.mode];
  if (S.mode === "drag"){
    text = S.dragState === "staging" ? (S.auto ? "Get ready. Lights in " : "Clutch in, first gear, rev it. Lights in ") + Math.max(0, 2 - S.dragTimer).toFixed(1) + " s"
      : S.dragState === "lights" ? "Wait for the green light"
      : S.dragState === "green" ? "Go! " + roadFar(402 - S.distance) + " to the finish · your best run is " + (S.distance >= S.ghostDist ? "behind you" : "ahead")
      : S.dragState === "foul" ? "You left too early. Restart to try again"
      : "Finished. Restart to race your best run";
  }
  else if (S.mode === "topspeed") text = "Top speed · this run " + roadPace(S.topSpeed) + " · best " + roadPace(rec().top || 0);
  else if (S.mode === "drift") text = "Drift chain " + Math.round(S.driftChain) + " · best " + Math.round(S.driftBest);
  else if (S.mode === "hill") text = "Hill climb · " + roadFar(S.distance) + " up · best " + roadFar(S.hillBest);
  else if (S.mode === "police") text = S.chase ? "Get far enough ahead to lose them" : "Catch your breath. They will be back.";
  else if (S.mode === "delivery") text = S.deliveryLeft > 0
    ? "Delivery · " + roadFar(S.deliveryLeft) + " to go · " + S.deliveryTime.toFixed(0) + " s · package " + Math.max(0, Math.round(100 - (S.damage - S.deliveryDamage0)*2)) + "%"
    : "Delivered! Restart for another package";
  else if (S.mode === "parking") text = S.parkDone ? "Parked! Restart to go again"
    : (S.parkHold > 0 ? "Hold still" : (PARK_AT() < 0 ? "Reverse" : "Ride") + " into the green box") + (S.parkHold > 0 ? " · " + S.parkHold.toFixed(1) + " s" : "");
  else if (S.mode === "freeroam") text = "Free roam · jumps " + S.jumps + "";
  else if (S.mode === "dyno") text = "Dyno";
  else if (S.mode === "city") text = "City · near misses " + S.nearMiss;
  else if (S.mode === "tunnel") text = S.inTunnel ? "In the tunnel" : "Tunnel ahead";
  else if (typeof megaObjective === "function" && megaObjective()) text = megaObjective();
  else if (S.burnout) text = "Burnout! Tires " + (S.tempUnit === "C" ? Math.round(S.tireTemp) + "°C" : Math.round(S.tireTemp * 1.8 + 32) + "°F") + " · let go of the brake to launch";
  else if (S.launchHold) text = "Launch control is ready. Let go of the brake!";
  if (text !== S.objective || force){
    S.objective = text;
    const ob = $("objectiveBar");
    ob.textContent = text;
    ob.classList.remove("msg-hide");
    clearTimeout(S._objTimer);
    const urgent = (S.mode === "drag" || S.mode === "pinkslip") && (S.dragState === "staging" || S.dragState === "lights" || S.dragState === "green");
    if (!urgent) S._objTimer = setTimeout(()=>ob.classList.add("msg-hide"), 3400);
  }
}

