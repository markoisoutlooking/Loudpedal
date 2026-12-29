/* ===================== Jumps (35b) =====================
   A car climbs the ramp with its front wheels first, stands nose up on it,
   leaves at the top end, follows its own path through the air and comes
   down on the front wheels. One shape of ramp, used by the picture (99g3)
   and by the wheels, so they can't disagree.
   JUMP.rot is the angle of the car in the picture, nose up is positive;
   JUMP.sink how far the springs give way after landing (m).              */
const JUMP = (() => {
  const LEN = 6.5, HIGH = [1.0, 1.47], VIEW = 0.7;      /* m. VIEW: 65 draws S.airY at this scale */
  const PARK = { stunt:{ step:170, at:110, lat:[-0.7, 0.15, 0.8], h:1, vy:0.34, say:"BIG AIR — steer to flip!" }, freeroam:{ step:190, at:120, lat:[-0.8, 0.2, 0.9], h:0, vy:0.24, say:"Airborne!" } };
  /* the height of the deck, 0 at the toe and 1 at the end: a short bend at the foot, then straight */
  const deck = t => t <= 0 ? 0 : t >= 1 ? 1 : t < 0.25 ? t * t * 2 / 0.875 : (t - 0.125) / 0.875, STEEP = 1 / 0.875;
  const A = { rot:0, sink:0 }; let on = null, wasAir = false, fall = 0, sinkV = 0;
  const base = () => heroLenNow() * (onBike() ? 0.33 : 0.30);      /* from the middle to a wheel */
  function near(P){ const k = Math.floor((S.distance + base() + LEN / 2 - P.at) / P.step); return { at:k * P.step + P.at, lat:P.lat[Math.abs(k) % 3] }; }
  function drop(){ on = null; }
  /* both wheels on the ramp, or the front already past its end and in the air */
  function climb(P, b){
    const h = HIGH[P.h], v = Math.max(3, Math.abs(S.speed)), x = S.distance - on.at + LEN / 2;
    const rear = h * deck((x - b) / LEN), over = x + b - LEN, front = over <= 0 ? h * deck((x + b) / LEN) : Math.max(0, h + over * h * STEEP / LEN - 0.5 * 9.81 * VIEW * (over / v) * (over / v));
    S.airY = (front + rear) / 2 / VIEW; A.rot = Math.atan2(front - rear, 2 * b); return x - b >= LEN;
  }
  function step(dt){
    const b = base(), P = PARK[S.mode];
    if (S.wreck || S.pull){ if (on || fall || A.rot) S.airY = 0; on = null; fall = A.rot = A.sink = sinkV = 0; wasAir = false; return; }
    if (P && !S.airborne && !on && S.speed > 10){ const r = near(P), x = S.distance + b - r.at + LEN / 2, d = r.lat - S.lat; if (x > 0 && x < 3 && Math.abs(d) < 0.55){ on = r; fall = 0; } else if (x <= 0 && x > -14 && Math.abs(d) < 0.5) S.lat += d * (1 - Math.exp(-dt * 5)); }      /* lined up with the ramp */
    if (on){
      if (!P || S.airborne || Math.abs(S.distance - on.at) > LEN / 2 + b + 6 || S.distance + b < on.at - LEN / 2){ if (!S.airborne) S.airY = 0; drop(); }
      else { S.lat += (on.lat - S.lat) * (1 - Math.exp(-dt * 6)); if (climb(P, b)){ S.airborne = true; { const v = Math.abs(S.speed), up = v * P.vy; S.airVy = Math.sqrt(Math.max(v * v * 0.0225, up * up - 2 * 9.81 * S.airY * 0.6)); }      /* it starts from the top of the ramp, so it needs less push for the same time in the air */ S.jumps++; say(P.say); drop(); } }
    }
    if (S.airborne){
      /* the nose follows the path: up, over the top, down. A rider holds it nearer to level */
      const way = Math.atan2(S.airVy * VIEW, Math.max(6, Math.abs(S.speed))); A.rot += (way * (onBike() ? 0.3 : 0.8) - A.rot) * (1 - Math.exp(-dt * 3.2)); wasAir = true;
    } else if (wasAir){ wasAir = false; fall = Math.max(0.6, Math.abs(S.landVy || 0) * 0.35); sinkV = clamp(Math.abs(S.landVy || 0) * 0.26, 0.5, 2.4); }
    else if (!on && (A.rot || fall)){
      /* one end is down and the other comes after it */
      fall += 9.81 * VIEW * dt; const was = Math.sign(A.rot); A.rot -= was * fall / (2 * b) * dt; if (!was || Math.sign(A.rot) !== was){ if (was) sinkV += 0.5; A.rot = 0; fall = 0; } S.airY = Math.abs(Math.sin(A.rot)) * b / VIEW;
    }
    if (A.sink || sinkV){ sinkV += (-A.sink * 190 - sinkV * 15) * dt; A.sink += sinkV * dt; if (Math.abs(A.sink) < 0.003 && Math.abs(sinkV) < 0.03) A.sink = sinkV = 0; }
  }
  /* how high the middle is when the lower wheel touches the ground */
  const touch = () => Math.abs(Math.sin(A.rot)) * base() / VIEW;
  window.JUMP = A; return Object.assign(A, { step, touch, deck, LEN, HIGH });
})();
