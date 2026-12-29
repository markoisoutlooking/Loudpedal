/* ---- driving hurt ------------------------------------------------------
   What an injury does to the wheel and the pedals (39a says how much each part hurts, 0 to 4).
   The same injury always does the same thing, and nothing ever presses a pedal or turns the wheel for them:
   it makes what they do weaker, slower or later. Casual handling halves it, the calm places have none.
     arm or hand   one hand on the wheel: quick turns come slowly, and never quite all the way. Toward the
                   hurt side it is worse, and worst of all while the good hand is busy with the gear lever.
                   On a bike the left one works the clutch, the right one the gas and the front brake, and a
                   broken wrist can't hold the bars against the wind
     head          everything comes late, and the car wanders in its lane, side to side with the road
     ribs          a bend taken hard hurts: they let the wheel and the gas go a little, again and again
     right leg     the brake isn't pushed as hard and not as fast, so it takes longer to stop
     left leg      the clutch is slow
     PAIN.step(dt) from 10, right after the pedals have moved   PAIN.free() from 35, at the start of the next step
     PAIN.of(i)    what one injury does to their driving, in words
     PAIN.list()   [[part, words, how bad 0..1]] for the dash and the health page      PAIN.now  what was done last */
const PAIN = (() => {
  const H = HARM, RE = H.RE, now = { late:0, wander:0, grip:0, rate:0, brake:1, twinge:0, vmax:0, on:false }; let q = [], t = 0, was = null, raw = null, load = 0, rest = 0, twinge = 0, st = null, at = -9, said = 0;
  const read = () => ({ L:H.sore(RE.handL), R:H.sore(RE.handR), head:Math.max(H.sore(RE.head), H.eff("blur") * 1.6, H.stage() * (H.soft() ? .55 : 1.1)), ribs:Math.max(H.sore(RE.ribs), H.sore(RE.trunk) * .7), FL:H.sore(RE.footL), FR:H.sore(RE.footR), hips:H.sore(/^hips/) });
  const drop = () => { q.length = 0; was = raw = null; load = rest = twinge = 0; now.on = false; now.twinge = 0; now.late = 0; now.vmax = 0; };
  let out = 0;      /* passed out at the wheel: the feet come off, the hands drop, and the car goes where it goes (98u1b) */
  function step(dt){
    if (dt <= 0) return; if (out && !S.wreck){ out += dt; S.throttle = 0; S.brake = 0; S.clutchPedal = 0; S.steer += ((S.lat >= 0 ? .16 : -.16) * clamp(out / 1.5, 0, 1) - S.steer) * Math.min(1, dt * 3); drop(); return; } if (S.time - at > .25 || S.time < at){ at = S.time; st = read(); } const s = st; if (S.wreck || S.pull || !(s.L || s.R || s.head || s.ribs || s.FL || s.FR || s.hips)) return drop();
    t += dt; now.on = true; const mine = { steer:S.steer, throttle:S.throttle, brake:S.brake, clutchPedal:S.clutchPedal }; const bike = onBike(), v = Math.abs(S.speed), K = ["steer", "throttle", "brake", "clutchPedal"], w = was || (was = { steer:S.steer, throttle:S.throttle, brake:S.brake, clutchPedal:S.clutchPedal });
    /* the head: what they do now is what they meant a moment ago */
    const late = now.late = s.head > .5 ? clamp(.06 + s.head * .10, 0, .42) : 0, me = {}; for (const k of K) me[k] = S[k];
    if (late){ q.push([t, me.steer, me.throttle, me.brake, me.clutchPedal]); while (q.length > 1 && q[1][0] <= t - late) q.shift(); K.forEach((k, i) => { me[k] = q[0][i + 1]; }); } else q.length = 0;
    now.wander = s.head > .5 && v > 6 ? s.head * .036 * Math.sin(S.distance / Math.max(9, v * .62)) * clamp((v - 6) / 10, 0, 1) : 0; me.steer = clamp(me.steer + now.wander, -1, 1);
    /* a hard bend, or the belt in a hard stop, on broken ribs */
    const g = Math.hypot(S.latAccel || 0, S._accelSm < 0 ? S._accelSm : 0) / 9.81; twinge = Math.max(0, twinge - dt); rest = Math.max(0, rest - dt); if (s.ribs > .8 && g > .42) load += dt; else load = Math.max(0, load - dt * 2);
    if (load > .4 && !rest){ twinge = .55; rest = 1.7; load = 0; } now.twinge = twinge > 0 ? Math.sin(Math.min(1, (.55 - twinge) / .12, twinge / .25) * 1.5708) * clamp(s.ribs / 3.4, 0, 1) : 0;
    if (now.twinge){ me.steer *= 1 - .38 * now.twinge; me.throttle *= 1 - .6 * now.twinge; }
    /* hands */
    const go = (k, to, r) => { const m = dt * r; return w[k] += clamp(to - w[k], -m, m); }, arms = Math.max(s.L, s.R), both = Math.min(s.L, s.R);
    if (arms > .4){ const good = both < .4, busy = !bike && !S.auto && S.shiftTimer > 0 && s.L > s.R ? .35 : 1, dir = Math.sign(me.steer - w.steer), weak = s.L > s.R ? -1 : 1, side = good && dir === weak ? .72 : 1; now.rate = busy * side / (.05 + arms * .20 + both * .12); const top = 1 - .065 * arms - .05 * both; now.grip = top; me.steer = clamp(me.steer, -top, top); go("steer", me.steer, now.rate); S.steer = w.steer; } else { now.rate = 0; now.grip = 1; S.steer = w.steer = me.steer; }
    /* feet, and on a bike the hands that do their work */
    const gas = bike ? s.R : Math.max(s.FR, s.hips * .6), stop = bike ? Math.max(s.R, s.FR * .35) : Math.max(s.FR, s.hips * .6), cl = bike ? s.L : Math.max(s.FL, s.hips * .5);
    now.brake = 1 - .115 * stop; const pedal = (k, to, e, r) => { S[k] = e > .3 ? go(k, to, r / (.10 + e * .22)) : (w[k] = to); };
    pedal("brake", Math.min(me.brake, now.brake), stop, me.brake < w.brake ? 2.5 : 1); pedal("clutchPedal", me.clutchPedal, cl, 1);
    /* the wind pulls at the arms: a bad wrist lets go of the gas before it lets go of the bar */
    const wrist = bike ? arms : 0; now.vmax = wrist > 1.4 ? 41 - 6.6 * wrist : 0; if (now.vmax){ const k = clamp(1 - (v - now.vmax) / 2.5, 0, 1); if (k < .5 && !said && me.throttle > .3){ said = 1; say("Your " + (s.L > s.R ? "left" : "right") + " wrist won't hold on any faster.", true); } if (v < now.vmax * .6) said = 0; me.throttle = Math.min(me.throttle, k); }
    pedal("throttle", me.throttle, gas, me.throttle < w.throttle ? 3 : 1); raw = { mine, gave:{ steer:S.steer, throttle:S.throttle, brake:S.brake, clutchPedal:S.clutchPedal } }; }
  /* at the start of a step the wheel and the pedals go back to what they were really doing, so what hurts isn't taken off twice */
  function free(){ if (!raw) return; for (const k in raw.mine) if (S[k] === raw.gave[k]) S[k] = raw.mine[k]; raw = null; }
  /* in plain words: which part, and what it does to them here and now */
  const lot = v => v > 2.2 ? "very " : v > 1.1 ? "" : "a little ", WORDS = {
    head:v => "You react " + lot(v) + "late and drift in your lane",
    handL:(v, bike) => bike ? "Slow clutch hand" + (v > 1.4 ? ", weak grip on the bars" : "") : "One good hand: " + lot(v) + "slow steering",
    handR:(v, bike) => bike ? "Weak front brake, slow gas" + (v > 1.4 ? ", weak grip on the bars" : "") : "One good hand: " + lot(v) + "slow steering" + (S.auto ? "" : " and gear changes"),
    ribs:() => "Hard corners hurt, you ease off",
    footL:(v, bike) => bike ? "Slow gear changes" : S.auto ? "" : "Slow clutch",
    footR:(v, bike) => bike ? "Weak back brake" : "You can't brake as hard, stopping takes longer" };
  function list(){
    const s = read(), bike = onBike(), l = [], add = (k, v) => { const w = v > .4 && WORDS[k](v, bike); if (w) l.push([k, w, clamp(v / 4, 0, 1)]); };
    add("head", s.head); add("handL", s.L); add("handR", s.R); add("ribs", s.ribs); add("footR", bike ? s.FR : Math.max(s.FR, s.hips * .6)); add("footL", bike ? s.FL : Math.max(s.FL, s.hips * .5));
    return l.sort((a, b) => b[2] - a[2]); }
  /* the same for one injury alone, as it is once a doctor has seen to it. "" when it does nothing */
  function of(i){ if (H.off()) return ""; const k = H.kindOf(i.a), v = i.lv * .55 * (H.soft() ? .5 : 1), s = /L$/.test(i.a), key = k === "head" ? k : k === "arm" || k === "hand" ? s ? "handL" : "handR" : k === "leg" || k === "foot" ? s ? "footL" : "footR" : k === "skin" || k === "belly" ? "" : "ribs"; return key && v * (key === "ribs" && k !== "chest" ? .7 : 1) > .4 ? WORDS[key](v, onBike()) : ""; }
  return { step, free, list, of, now, read, drop, get out(){ return out; }, set out(v){ out = v; } };
})();
