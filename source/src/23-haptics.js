/* ================================================================
   Which engines pop, and phone vibration.
   ================================================================ */
/* Backfire character per engine. An engine that is not listed never pops:
   a diesel runs without spare fuel in the exhaust and an electric motor has
   no exhaust at all. quiet: a tame road engine that only pops once its
   silencer is gone (straight pipe) or anti-lag feeds it fuel on track.
   lift: crackle when you come off the gas. shift: chance of a crack on a
   full-throttle upshift. limit: spitting on the rev limiter. bang: 0 dry
   crackle .. 1 deep boom. flame: how easily it shows fire. */
const BACKFIRE = {
  i3t:    { quiet:true, lift:0.45, shift:0.25, limit:0.40, bang:0.10, flame:0.4 },
  v6:     { quiet:true, lift:0.40, shift:0.25, limit:0.40, bang:0.30, flame:0.4 },
  na4:    { lift:0.35, shift:0.20, limit:0.70, bang:0.00, flame:0.4 },
  v12:    { lift:0.50, shift:0.35, limit:0.55, bang:0.10, flame:0.6 },
  flat6:  { lift:0.65, shift:0.45, limit:0.60, bang:0.15, flame:0.6 },
  i4t:    { lift:0.90, shift:0.70, limit:0.85, bang:0.35, flame:0.9 },
  i6t:    { lift:0.90, shift:0.75, limit:0.80, bang:0.40, flame:1.0 },
  v10:    { lift:0.85, shift:0.75, limit:0.70, bang:0.20, flame:0.9 },
  fpv8:   { lift:0.90, shift:0.75, limit:0.80, bang:0.25, flame:0.9 },
  v8:     { lift:0.80, shift:0.55, limit:0.70, bang:0.75, flame:0.8 },
  scv8:   { lift:0.90, shift:0.65, limit:0.75, bang:0.80, flame:0.9 },
  bbv8:   { lift:1.10, shift:0.65, limit:0.90, bang:1.00, flame:1.0 },
  i5t:    { lift:1.35, shift:0.90, limit:1.10, bang:0.55, flame:1.2 },
  i6:     { lift:0.45, shift:0.30, limit:0.60, bang:0.15, flame:0.5 },
  v6t:    { lift:0.85, shift:0.75, limit:0.80, bang:0.45, flame:0.9 },
  flat4t: { lift:1.20, shift:0.75, limit:1.00, bang:0.60, flame:1.1 },
  ttv8:   { lift:0.95, shift:0.80, limit:0.75, bang:0.85, flame:1.0 },
  i8:     { quiet:true, lift:0.35, shift:0.15, limit:0.35, bang:0.80, flame:0.4 },
  w16:    { lift:0.70, shift:0.80, limit:0.60, bang:0.65, flame:1.1 },
  vtwin:  { lift:1.15, shift:0.45, limit:0.90, bang:0.95, flame:0.7 },
  mv4:    { lift:0.90, shift:0.85, limit:0.95, bang:0.15, flame:0.8 },
  hf4:    { lift:0.80, shift:0.85, limit:0.90, bang:0.05, flame:0.7 },
  sm1:    { lift:1.10, shift:0.75, limit:0.95, bang:0.60, flame:0.7 },
  mt3:    { lift:1.05, shift:0.70, limit:0.90, bang:0.55, flame:0.9 },
  mv6:    { lift:0.90, shift:0.80, limit:0.90, bang:0.25, flame:0.8 },
  dt2:    { lift:1.35, shift:0.90, limit:1.20, bang:0.80, flame:1.2 },
  sb4:    { lift:0.80, shift:0.85, limit:0.95, bang:0.00, flame:0.7 },
  rot4:   { lift:1.55, shift:1.00, limit:1.40, bang:0.35, flame:1.5 },
  rotary: { lift:1.50, shift:0.90, limit:1.40, bang:0.45, flame:1.4 }
};
/* the row to use right now, or null when this engine must not pop */
function popsOf(E){
  const p = BACKFIRE[E.id];
  if (!p || (S.backfireMode || "realistic") === "off") return null;
  return p.quiet && !(SND.straight || S.exhaustType === "straight" || (SND.antilag && S.driveMode === "track")) ? null : p;
}
function popSound(p){
  return Math.random() < 0.15 + p.bang*0.65 ? ["pop1","pop2","pop3"][Math.floor(Math.random()*3)] : Math.random() < 0.5 ? "crk1" : "crk2";
}

/* ---- phone vibration ----
   A phone motor is only on or off, so strength is how long each kick lasts.
   Engine: kicks at the crank-cycle rate (what you feel through a seat), in
   short batches that follow revs and load. One-off hits take over for a
   moment. Gentle cruising stays still, to save battery and keep the hits
   special. Browsers keep only ten steps of a pattern, so batches stay short. */
const HAPTIC_LEVEL = { off:0, light:0.6, strong:1 };
S.vibration = "off";                /* the owner: no haptics. Off until someone turns it on in Settings */
const HAPTIC = { busy:0, power:0, frameAt:0, buzzing:false, n:0, blocked:false, shown:"" };
/* idle: kick at tickover. pull: kick at full load. rough: difference between
   one kick and the next (uneven firing). No row, no engine kick (electric). */
const ENGINE_FEEL = {
  i3t:{ idle:0.30, pull:0.55, rough:0.35 },  i4t:{ idle:0.16, pull:0.70, rough:0.15 },
  na4:{ idle:0.18, pull:0.62, rough:0.10 },  i5t:{ idle:0.28, pull:0.82, rough:0.35 },
  i6t:{ idle:0.08, pull:0.72, rough:0.08 },  v6:{ idle:0.08, pull:0.55, rough:0.15 },
  flat6:{ idle:0.22, pull:0.74, rough:0.12 }, rotary:{ idle:0.34, pull:0.70, rough:0.55 },
  v8:{ idle:0.62, pull:0.92, rough:0.45 },   scv8:{ idle:0.66, pull:1.00, rough:0.40 },
  bbv8:{ idle:0.95, pull:1.10, rough:0.65 }, fpv8:{ idle:0.24, pull:0.84, rough:0.10 },
  v10:{ idle:0.22, pull:0.86, rough:0.20 },  v12:{ idle:0.05, pull:0.78, rough:0.05 },
  i6:{ idle:0.06, pull:0.60, rough:0.08 },   flat4t:{ idle:0.36, pull:0.78, rough:0.40 },
  v6t:{ idle:0.16, pull:0.82, rough:0.15 },  ttv8:{ idle:0.50, pull:0.98, rough:0.35 },
  i8:{ idle:0.10, pull:0.66, rough:0.05 },   w16:{ idle:0.24, pull:1.10, rough:0.10 },
  vtwin:{ idle:1.05, pull:1.00, rough:0.60 }, sb4:{ idle:0.10, pull:0.62, rough:0.05 },
  mv4:{ idle:0.22, pull:0.70, rough:0.18 }, hf4:{ idle:0.10, pull:0.74, rough:0.05 }, mt3:{ idle:0.55, pull:0.98, rough:0.32 }, mv6:{ idle:0.24, pull:0.88, rough:0.20 }, dt2:{ idle:1.10, pull:1.15, rough:0.70 }, sm1:{ idle:0.85, pull:0.80, rough:0.50 },
  rot4:{ idle:0.40, pull:0.86, rough:0.40 }, dslv8:{ idle:0.90, pull:1.05, rough:0.35 },
  dsl:{ idle:0.75, pull:0.88, rough:0.25 }
};
const hapticLevel = () => HAPTIC_LEVEL[S.vibration] || 0;
function hapticBuzz(pattern){
  if (!navigator.vibrate || document.hidden) return false;
  let ok = false; try{ ok = navigator.vibrate(pattern); }catch(e){}
  HAPTIC.blocked = !ok; HAPTIC.buzzing = ok;
  return ok;
}
/* on/off times in ms at full strength; power lets a big hit cover a small one */
function hapticHit(pattern, power){
  const lv = hapticLevel(), now = performance.now(); if (!lv) return;
  if (now < HAPTIC.busy && power < HAPTIC.power) return;
  const p = pattern.slice(0, 9).map((v, i) => Math.round(i % 2 ? v : Math.max(7, v*(0.35 + 0.65*lv))));
  if (hapticBuzz(p)){ HAPTIC.busy = now + p.reduce((a, b) => a + b, 0) + 25; HAPTIC.power = power; HAPTIC.last = p; }
}
const HAPTIC_HITS = {
  shift: () => hapticHit([26, 22, 14], 0.4),
  pop:   s => hapticHit([Math.round(10 + 24*clamp(s, 0, 1))], 0.3 + 0.3*clamp(s, 0, 1)),
  crash: s => hapticHit(s >= 1.25 ? [150 + 90*s, 35, 70, 40, 40, 50, 22] : [30 + 45*s, 25, 18], s >= 1.25 ? 1 : 0.7),
  land:  s => hapticHit([50 + 50*s, 40, 26], 0.8),
  bump:  s => hapticHit([8 + 16*s], 0.15),
  start: () => hapticHit([34, 80, 34, 80, 34, 80, 34, 60, 70], 0.6),
  stall: () => hapticHit([46, 55, 38, 70, 30, 90, 20], 0.6),
  grind: () => hapticHit([14, 22, 14, 22, 14, 22, 14], 0.5),
  abs:   () => hapticHit([9, 24, 9, 24, 9], 0.2)
};
function haptic(name, s){ if (HAPTIC_HITS[name]) HAPTIC_HITS[name](s === undefined ? 1 : s); }

/* next batch of engine kicks: [on, off, on, ...] or null to stay still */
function engineKicks(E, rpm, thr, load, cut){
  const f = ENGINE_FEEL[E.id], lv = hapticLevel();
  if (!f || !lv || rpm < 200) return null;
  if (cut) return [30, 34, 22, 40, 34, 30].map((v, i) => Math.round(i % 2 ? v : v*lv));   /* on the limiter: stutter */
  const cyc = rpm/120, u = clamp(rpm/E.redline, 0, 1.05);
  const rate = cyc < 15 ? cyc : 15 + (cyc - 15)*0.24;       /* a motor cannot follow more than ~30 kicks a second */
  const idle = clamp(1 - (rpm - E.idle)/(E.idle*1.1), 0, 1);
  const s = Math.max(f.idle*idle, f.pull*Math.pow(clamp(thr*0.35 + load*0.65, 0, 1), 1.3)*(0.55 + 0.45*u));
  if (s < 0.09) return null;              /* smoother than a hand can feel */
  const T = 1000/rate, n = clamp(Math.round(260/T), 2, 5), out = [];
  for (let i=0;i<n;i++){
    const weak = (HAPTIC.n++ % 2) ? 1 - f.rough : 1;
    const on = clamp((7 + 21*s*weak)*(0.4 + 0.6*lv), 5, T*0.60);
    out.push(Math.round(on), Math.max(4, Math.round(T - on)));
  }
  return out;
}
function hapticStep(){
  const now = performance.now(), lv = hapticLevel(); let next = 60;
  hapticPaint();
  if (!lv || !navigator.vibrate || document.hidden) next = 300;
  else if (now < HAPTIC.busy) next = Math.max(8, HAPTIC.busy - now);
  else if (now - HAPTIC.frameAt < 150 && !S.replayActive){         /* driving, or a "Hear it" preview */
    const hear = S.hearRevAt > 0 && A && A.rpmA > 0;
    const E = (hear && ENGINES.find(e => e.id === S.hearEng || (!S.hearEng && S.hearBodyIdx != null && e.id === BODIES[S.hearBodyIdx].sig))) || eng();
    const k = hear ? (A.smp && A.smp.active ? engineKicks(E, A.rpmA, A.hT || 0, (A.hT || 0)*0.9, false) : null)
      : S.engineOn && !(S.cranking > 0) ? engineKicks(E, S.rpm, S.throttle, clamp(S.load || 0, 0, 1), S.fuelCut && S.throttle > 0.4) : null;
    if (k && hapticBuzz(k.slice(0, -1))) next = k.reduce((a, b) => a + b, 0);
    else HAPTIC.buzzing = false;
  } else if (HAPTIC.buzzing){ HAPTIC.buzzing = false; try{ navigator.vibrate(0); }catch(e){} }   /* paused: stop at once */
  setTimeout(hapticStep, next);
}
function hapticPaint(){
  if (HAPTIC.shown === S.vibration) return; HAPTIC.shown = S.vibration;
  document.querySelectorAll("[data-haptic]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.haptic === S.vibration)));
}
document.querySelectorAll("[data-haptic]").forEach(b => b.addEventListener("click", () => {
  S.vibration = b.dataset.haptic; hapticPaint();
  if (S.vibration === "off"){ try{ navigator.vibrate && navigator.vibrate(0); }catch(e){} say("Phone vibration: off."); return; }
  HAPTIC.busy = 0; hapticHit([60, 50, 30, 40, 30, 40, 30], 1);
  say(!navigator.vibrate ? "This browser can't vibrate the phone. Chrome on Android can."
    : HAPTIC.blocked ? "Vibration is blocked here. Open the game file in Chrome." : "Phone vibration: " + S.vibration + ".");
}));
setTimeout(hapticStep, 500);
