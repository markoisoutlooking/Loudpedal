/* ================================================================
   What the engine does to the car it sits in. A big old V8 rocks the
   body with every uneven beat, lifts the nose when you put your foot
   down, twists it on a blip and makes the dash tremble. A straight six
   does next to nothing, and an electric car nothing at all.
     FEEL.body()  { y, pitch }  dots up or down and lean of the body, for 65
     FEEL.cam()   a hint of shake for the picture, for 62
     FEEL.dash()  how far the dashboard trembles, for 96l
   Phones that ask for less motion get none of it. Vibration stays off
   until it is switched on in Settings (23).
   ================================================================ */
const FEEL = window.FEEL = (function(){
  /* idle: how hard an uneven beat rocks the car. push: how much the torque moves it */
  const W = { v8:[1.0,1.0], bbv8:[1.45,1.3], scv8:[1.1,1.3], ttv8:[0.35,0.95], fpv8:[0.25,0.55], vtwin:[1.35,0.7], i8:[0.45,0.5], dsl:[0.75,0.75], dslv8:[1.1,0.95], rotary:[0.45,0.40], rot4:[0.55,0.55], flat4t:[0.45,0.5], i5t:[0.35,0.5], i3t:[0.35,0.25], i4t:[0.18,0.40], na4:[0.15,0.25], sb4:[0.10,0.20], mv4:[0.25,0.24], hf4:[0.10,0.28], mt3:[0.70,0.60], mv6:[0.28,0.40], dt2:[1.45,1.00], sm1:[1.05,0.55], v6:[0.12,0.30], v6t:[0.15,0.5], i6:[0.05,0.30], i6t:[0.08,0.5], flat6:[0.20,0.45], v10:[0.15,0.5], v12:[0.05,0.5], w16:[0.15,0.7] };
  const SOFT = /^(muscle|classic|lowrider|vintage|monster|buggy|pickup|driftpickup)/, CALM = /^(luxury|limo|gt|sedan|wagon|crossover|minivan|taxi|kei)/;
  let still = false; try{ still = matchMedia("(prefers-reduced-motion:reduce)").matches; }catch(e){}
  const s = { t:0, y:0, v:0, p:0, pv:0, next:0, cam:0, dash:0, thr:0, gear:0, cars:1 };
  const carOf = () => { const b = BODIES[S.bodyIdx] || {}, k = b.style || "", l = b.like || ""; return SOFT.test(k) || SOFT.test(l) ? 1.25 : CALM.test(k) || CALM.test(l) ? 0.55 : 0.85; };
  function run(){
    const now = performance.now()/1000, dt = Math.min(0.05, now - s.t); if (dt < 0.002) return s; s.t = now;
    const E = eng(), w = W[E.id], on = S.engineOn && !(S.cranking > 0) && w && !still && !S.uiPaused && !S.wreck; if (!on){ s.y *= 0.8; s.p *= 0.8; s.cam = s.dash = 0; s.v = s.pv = 0; s.thr = S.throttle || 0; return s; }
    const k = carOf(), thr = S.throttle || 0, idle = clamp(1.7 - S.rpm/E.idle*0.7, 0, 1)*(1 - Math.min(1, thr*3)), hurt = 1 + 1.2*(S.hurt || 0) + (S.pistonBroken ? 1.5 : 0), g = Math.abs(effGear());
    /* one weak burn, one strong one: the engine kicks in its mounts, never in step */
    if (now > s.next){ const cyc = 120/Math.max(400, S.rpm); s.next = now + cyc*(0.8 + 2.4*Math.random()); s.v += (Math.random() < 0.5 ? -1 : 1)*(0.5 + Math.random())*26*w[0]*k*hurt*(0.12 + 0.88*idle)*(1 - 0.6*clamp(Math.abs(S.speed)/20, 0, 1)); s.pv += (Math.random() - 0.5)*0.16*w[0]*k*idle; }
    /* foot down or off: the whole engine twists before the car moves */
    const d = thr - s.thr; s.thr += d*(1 - Math.exp(-dt/0.03)); if (Math.abs(d) > 0.02) s.pv += d*0.55*w[1]*k*(g === 0 ? 1 : 0.7);
    if (S.gear !== s.gear){ if (S.gear > s.gear && thr > 0.6 && s.gear > 0){ s.pv += 0.12*w[1]*k; s.v -= 10*w[1]*k; } s.gear = S.gear; }
    const push = thr*clamp(S.load || 0, 0, 1)*w[1]*k*(g === 1 ? 1 : g === 2 ? 0.65 : g === 3 ? 0.35 : g ? 0.18 : 0), aim = 0.016*push;
    s.v += (-s.y*900 - s.v*13)*dt; s.y = clamp(s.y + s.v*dt, -1.8, 1.8); s.pv += ((aim - s.p)*520 - s.pv*15)*dt; s.p = clamp(s.p + s.pv*dt, -0.014, 0.030);
    s.cam = 2.3*(0.10*push + 0.05*w[1]*k*thr*clamp(S.rpm/E.redline - 0.5, 0, 0.5))*(0.6 + 0.8*Math.random()); s.dash = clamp(0.42*w[0]*k*idle*(0.5 + Math.random()) + 0.30*w[1]*k*thr*clamp(S.load || 0, 0, 1), 0, 0.9)*(w[0]*k > 0.18 ? 1 : 0.4); return s;
  }
  return { body:() => { run(); return { y:Math.round(s.y*2)/2, pitch:s.p }; }, cam:() => { run(); return s.cam; }, dash:() => { run(); return s.dash; }, W, s };
})();
