<script>
"use strict";
/* ================================================================
   Car Simulator — drivetrain physics + procedural Web Audio
   Engine -> clutch (slip / bite / capacity) -> gearbox -> wheels,
   with traction limit, drag, engine braking, boost spool, stall,
   rev limiter fuel cut, and a synthesized layered engine note.
   ================================================================ */

const clamp = (v,a,b)=> v<a?a : v>b?b : v;
const lerp  = (a,b,t)=> a+(b-a)*t;
const smooth= t => { t=clamp(t,0,1); return t*t*(3-2*t); };
const $ = id => document.getElementById(id);

/* ---------------- Engine archetypes ----------------
   curve: [rpm, Nm] at full boost (turbo) / full throttle (NA).
   ratios: [R,1,2,3,4,5,6] magnitudes. */
const ENGINES = [
  {
    id:"i4t", name:"Inline-4 Turbo", short:"2.0L Turbo I4",
    desc:"2.0L turbocharged inline-4 · 4 cylinders",
    cyl:4, idle:850, redline:7000, inertia:0.15, mass:1350,
    finalDrive:3.90, ratios:[3.20,3.60,2.10,1.45,1.10,0.87,0.68],
    curve:[[900,170],[1600,260],[2200,355],[3000,400],[4500,400],[5800,365],[7000,305]],
    turbo:{ maxBoost:1.25, spoolStart:1700, spoolFull:3200, share:0.46, bov:true },
    cdA:0.62, clutchMax:860, voice:{ bright:1.0, rumble:0.55, burble:0.25 }
  },
  {
    id:"v8", name:"V8 Naturally Aspirated", short:"5.0L NA V8",
    desc:"5.0L naturally aspirated V8 · 8 cylinders, cross-plane crank",
    cyl:8, idle:750, redline:7500, inertia:0.23, mass:1560,
    finalDrive:3.55, ratios:[3.10,3.30,2.05,1.45,1.12,0.90,0.72],
    curve:[[900,315],[1800,425],[3000,495],[4200,530],[5500,525],[6600,480],[7500,415]],
    turbo:null, cdA:0.66, clutchMax:1020, voice:{ bright:0.8, rumble:1.0, burble:0.85 }
  },
  {
    id:"v10", name:"V10 High-Revving", short:"5.2L NA V10",
    desc:"5.2L naturally aspirated V10 · 10 cylinders, 8,500 rpm redline",
    cyl:10, idle:950, redline:8500, inertia:0.18, mass:1460,
    finalDrive:3.70, ratios:[3.00,3.40,2.30,1.70,1.35,1.10,0.90],
    curve:[[1000,295],[2200,405],[3600,485],[5200,545],[6500,560],[7600,535],[8500,470]],
    turbo:null, cdA:0.64, clutchMax:1060, voice:{ bright:1.35, rumble:0.7, burble:0.35 }
  },
  {
    id:"dsl", diesel:true, name:"Diesel Inline-6", short:"3.0L Turbo Diesel I6",
    desc:"3.0L turbo-diesel inline-6 · 6 cylinders, huge low-end torque",
    cyl:6, idle:700, redline:4500, inertia:0.31, mass:1660,
    finalDrive:3.10, ratios:[3.00,3.20,1.90,1.30,1.00,0.80,0.65],
    curve:[[700,380],[1100,575],[1600,650],[2200,640],[3000,560],[3800,465],[4500,375]],
    turbo:{ maxBoost:1.60, spoolStart:1000, spoolFull:1750, share:0.52, bov:false },
    cdA:0.68, clutchMax:1220, voice:{ bright:0.45, rumble:1.15, burble:0.5 }
  }
];
const WHEEL_R = 0.33;           // m
const GEAR_LABEL = g => g<0 ? "R" : g===0 ? "N" : String(g);
const GEAR_SUB   = g => g<0 ? "REVERSE" : g===0 ? "NEUTRAL" : ["","FIRST","SECOND","THIRD","FOURTH","FIFTH","SIXTH"][g] + " GEAR";

function torqueAt(eng, rpm){
  const c = eng.curve;
  if (rpm <= c[0][0]) return c[0][1] * clamp(rpm/c[0][0], 0.25, 1);
  for (let i=1;i<c.length;i++){
    if (rpm <= c[i][0]){
      const t = (rpm - c[i-1][0]) / (c[i][0] - c[i-1][0]);
      return lerp(c[i-1][1], c[i][1], t);
    }
  }
  return c[c.length-1][1] * Math.max(0.35, 1 - (rpm-c[c.length-1][0])/2600);
}
function peakStats(eng){
  let pt=0, ptRpm=0, pp=0, ppRpm=0;
  for (let r=600;r<=eng.redline;r+=50){
    const t = torqueAt(eng,r), p = t*r/9549*1.341; // hp
    if (t>pt){pt=t;ptRpm=r;} if (p>pp){pp=p;ppRpm=r;}
  }
  return { pt:Math.round(pt), ptRpm, pp:Math.round(pp), ppRpm };
}

/* how hard an engine turns over with the throttle shut, in Nm: friction and the vacuum it pulls, by its size and its revs.
   About 2 bar at 2,000 rpm and 3 at 6,000 on every liter. A diesel has no throttle to pull against, a rotary has no valves */
function engDrag(E, rpm){
  if (E.electric) return 0;
  const liters = E._l || (E._l = parseFloat(E.short) * (E.rotors ? 1.3 : 1) || 2), bar = (E.diesel ? 1.2 : E.rotors ? 1.1 : 1.6) + rpm * (E.diesel ? 0.0004 : 0.00022);
  return 7.96 * liters * bar * (onBike() ? 1 : window.stockPow ? stockPow(E, S.bodyIdx) : 1) * clamp((rpm - E.idle - 200) / 600, 0, 1);      /* at idle the engine computer already feeds it */
}

/* ---------------- State ---------------- */
const S = {
  engIdx:0, auto:false, units:"mph", sound:true,
  engineOn:true, stalled:false, cranking:0,
  rpm:850, speed:0,            // m/s, signed
  gear:0, pendingGear:null, shiftTimer:0, shiftGrind:false,
  autoSel:0,                   // -1 R, 0 N, 1 = Drive
  throttle:0, brake:0, clutchPedal:0, handbrake:false,
  boost:0, temp:78, load:0, slip:0, distance:0,
  fuelCut:false, shake:0, lastShiftDir:0, lastShiftAt:-9, matchMsgUntil:0,
  prevThrottle:0, prevEngagement:1, time:0,
  /* what the fitted parts and the tune do to the car; worked out in 92-tuning.html, neutral here */
  mod:{ power:1, inertia:1, clutch:1, shift:1, brake:1, fade:0, discMass:1, brakeAir:1, feel:0, bias:0, racePads:false, cool:0, heat:0, trac:1, lat:1, turn:1, resp:1, roll:1,
        bal:0, trail:1, diff:1, aero:1, aeroDrag:1, drag:1, road:1, rough:1, vmax:92 },
  accelStart:null, accelBest:null, overrevWarned:false
};
/* engine parts change the engine itself: its curve, red line and turbo (S.engFit comes from 92-tuning.html) */
const engMade = new Map();
function engWith(E, f){
  if (!f || E.electric) return E;
  const k = E.id + f.key, had = engMade.get(k); if (had) return had;
  const kit = f.kit && !E.turbo, G = kit ? [1, 1.24, 1.42][f.kit] : 1, red = Math.round(E.redline * f.red / 10) * 10, pts = [];
  const pull = r => { const x = r / E.redline, late = clamp((x - f.camMid) * 2, -1, 1);
    return torqueAt(E, r) * G * (1 + f.air * (0.4 + x)) * (1 + f.exh * (1.1 - Math.abs(x - 0.6))) * (1 + f.cam * late) * (x > 1 ? 1 + f.cam * (x - 1) * 4 : 1); };
  const first = E.curve[0][0]; for (let i = 0; i <= 32; i++){ const r = first + (red - first) * i / 32; pts.push([r, pull(r)]); }
  const N = Object.assign({}, E, { redline:red, curve:pts, clutchMax:E.clutchMax * G * (1 + f.cam) });
  if (kit) N.turbo = { maxBoost:[0, 0.5, 0.85][f.kit], spoolStart:E.redline * 0.22, spoolFull:E.redline * 0.46, share:(1 - 0.97 / G) / 0.55, bov:true, kit:true };
  if (engMade.size > 300) engMade.clear(); engMade.set(k, N); return N;
}
/* the exhaust (EXHAUST in 52b): how freely it breathes changes the pull at low and at high revs. S.pipeFit = null for the one from the factory */
const engPiped = new WeakMap();
function engPipe(E, p){
  if (!p || E.electric || !p.lo && !p.hi) return E; let had = engPiped.get(E); if (!had) engPiped.set(E, had = {}); if (had[p.id]) return had[p.id];
  /* a turbo sits in the way of the pulses: it loses less down low without a pipe and gains more up high */
  const lo = p.lo * (E.turbo && p.lo < 0 ? .4 : 1), hi = p.hi * (E.turbo && p.hi > 0 ? 1.3 : 1), a = E.curve[0][0], b = E.curve[E.curve.length - 1][0], pts = [];
  for (let i = 0; i <= 32; i++){ const r = a + (b - a) * i / 32, x = clamp((r / E.redline - .22) / .52, 0, 1); pts.push([r, torqueAt(E, r) * (1 + lo + (hi - lo) * x * x * (3 - 2 * x))]); }
  return had[p.id] = Object.assign({}, E, { curve:pts });
}
const eng = () => { const E = engPipe(engWith(ENGINES[S.engIdx], S.engFit), S.pipeFit); return window.ENGINE_BUILD ? ENGINE_BUILD.engine(E) : E; };      /* and how it was put together, see 50b */
/* Debug/dev menu state (session only, never saved) */
var DBG = { god:false, traffic:1, grip:1, power:1, brake:1, fov:0, timeScale:1 };
const effGear = () => S.auto ? (S.autoSel<0 ? -1 : S.autoSel===0 ? 0 : S.gear) : S.gear;

/* Clutch: pedal 1 = fully pressed (disengaged), 0 = released.
   Canonical bite: engagement begins at 55% release (pedal 0.45),
   useful 60-80% release, fully clamped by 85% release (pedal
   0.15). The blue BITE zone marks exactly that band. */
const BITE_TOP = 0.45, BITE_BOT = 0.15;
function engagementFromPedal(p){ return smooth((BITE_TOP - p) / (BITE_TOP - BITE_BOT)); }

/* ---------------- Input ---------------- */
const keys = {};

/* ---- Adaptive pedal sliders ----
   Each pedal is a large vertical drag slider (multi-touch: one pointer
   captured per slider, so steering/shifting/other pedals keep working).
   Raw finger position -> pedal value through an adaptive curve:
   gas/brake use a power curve (fine at low input, fast ramp at the top),
   clutch uses a sine-warped curve whose slope is smallest mid-travel,
   stretching the bite zone over most of the drag. */
const SLIDER = { curve:0.60, spring:true };
const sliderState = {
  clutch:{ value:null, raw:0, pointer:null, lastTick:0 },
  brake: { value:null, raw:0, pointer:null, lastTick:0 },
  gas:   { value:null, raw:0, pointer:null, lastTick:0 }
};
function sliderCurve(name, raw){
  raw = clamp(raw, 0, 1);
  if (raw <= 0) return 0;
  if (raw >= 1) return 1;
  const c = SLIDER.curve;
  if (name === "gas")   return Math.pow(raw, 1 + 0.85*c);
  if (name === "brake") return Math.pow(raw, 1 + 1.05*c);
  const a = 0.78*c;   /* clutch: slow through the bite zone, quick to fully in/out */
  return clamp(raw - a*Math.sin(2*Math.PI*(raw - 0.5))/(2*Math.PI), 0, 1);
}
function sliderInverse(name, value){
  value = clamp(value, 0, 1);
  let lo = 0, hi = 1;
  for (let i=0;i<24;i++){
    const mid = (lo+hi)/2;
    if (sliderCurve(name, mid) < value) lo = mid; else hi = mid;
  }
  return (lo+hi)/2;
}
function layoutSliderMarks(){
  document.querySelectorAll(".pedal[data-slider]").forEach(el=>{
    const name = el.dataset.slider;
    el.querySelectorAll("[data-tick]").forEach(t=>{
      t.style.bottom = (sliderInverse(name, +t.dataset.tick/100)*100) + "%";
    });
  });
  const lo = sliderInverse("clutch", BITE_BOT), hi = sliderInverse("clutch", BITE_TOP);
  const zone = $("biteZone");
  if (zone){ zone.style.bottom = (lo*100)+"%"; zone.style.height = ((hi-lo)*100)+"%"; }
}
function setSliderRaw(name, raw, fromDrag){
  const st = sliderState[name];
  st.raw = clamp(raw, 0, 1);
  st.value = sliderCurve(name, st.raw);
  if (fromDrag){
    const tick = Math.floor(st.value*4);
    if (tick !== st.lastTick){ st.lastTick = tick; }
  }
}
function bindSlider(el, name){
  const st = sliderState[name];
  st.touch = null;
  const track = el.querySelector(".track-area");
  const thumbEl = el.querySelector(".thumb");
  const fillEl = el.querySelector(".fill");
  const valEl = el.querySelector(".pval");
  /* Paint thumb/fill/% straight from the finger, in the move handler
     itself — never wait for the next HUD frame, so the slider visibly
     follows the finger 1:1 even if physics is paused or fps drops. */
  const paint = ()=>{
    const v = st.value === null ? 0 : st.value;
    if (thumbEl) thumbEl.style.bottom = (clamp(st.raw,0,1)*100) + "%";
    if (fillEl) fillEl.style.height = (clamp(v,0,1)*100) + "%";
    if (valEl) valEl.textContent = Math.round(clamp(v,0,1)*100) + "%";
    el.setAttribute("aria-valuenow", String(Math.round(clamp(v,0,1)*100)));
  };
  st.paint = paint;
  const update = pt=>{
    const r = track.getBoundingClientRect();
    if (!r.width || !r.height) return;
    /* rotated-horizontal: game-up is screen-right, track rect is the
       axis-aligned box of the rotated track, so X maps 0..1 bottom..top */
    if (document.body.classList.contains("rot"))
      setSliderRaw(name, (pt.clientX - r.left)/r.width, true);
    else
      setSliderRaw(name, 1 - (pt.clientY - r.top)/r.height, true);
    paint();
  };
  /* Clutch spring return: lift the finger and the pedal comes down by
     itself, smoothly to released (0%). Ease-out keeps it gentle through
     the BITE zone instead of dumping the clutch. Grabbing it again at
     any point cancels the return and the finger takes over instantly. */
  const stopReturn = ()=>{
    if (st.returnAnim){ cancelAnimationFrame(st.returnAnim); st.returnAnim = null; }
    if (st.returnTimer){ clearTimeout(st.returnTimer); st.returnTimer = null; }
    st.returning = false;
  };
  st.stopReturn = stopReturn;
  const startReturn = delay=>{
    stopReturn();
    if (st.value === null || st.value <= 0.001){ st.value = null; st.raw = 0; paint(); return; }
    const begin = ()=>{
      st.returnTimer = null; st.returning = true;
      const from = st.raw, t0 = performance.now();
      const dur = Math.max(180, 650 * Math.sqrt(from));
      const step = now=>{
        if (st.pointer !== null || st.touch !== null){ stopReturn(); return; }
        const t = clamp((now - t0) / dur, 0, 1);
        setSliderRaw(name, from * Math.pow(1 - t, 3), false);   /* ease-out */
        paint();
        if (t < 1) st.returnAnim = requestAnimationFrame(step);
        else { st.returnAnim = null; st.returning = false; st.value = null; st.raw = 0; paint(); }
      };
      st.returnAnim = requestAnimationFrame(step);
    };
    if (delay) st.returnTimer = setTimeout(begin, delay); else begin();
  };
  const grab = pt=>{
    stopReturn();
    if (st.cancelTimer){ clearTimeout(st.cancelTimer); st.cancelTimer = null;
      el.classList.remove("cancel-grace"); }
    el.classList.add("active"); el.classList.remove("sticky");
    update(pt);            /* grabbable anywhere: thumb slides to finger */
    try { initAudio(); } catch(err){}
  };
  const release = ()=>{
    st.pointer = null; st.touch = null;
    el.classList.remove("active"); el.classList.remove("cancel-grace");
    el.classList.remove("sticky");
    /* clutch always springs back down by itself when the finger lifts.
       Gas/brake spring back too, unless that setting is off. */
    if (name === "clutch") startReturn(0);
    else if (!SLIDER.spring)
      el.classList.toggle("sticky", st.value > 0.005);
    else { st.value = null; st.raw = 0; paint(); }
  };
  st.releaseSlider = release;
  /* Latest finger wins: a stale owner (missed pointerup) can never
     lock the slider against a fresh grab. Other sliders/shift keep
     their own pointers, so gas+clutch+shift multi-touch is unaffected. */
  el.addEventListener("pointerdown", e=>{
    e.preventDefault();
    st.pointer = e.pointerId;
    try { el.setPointerCapture(e.pointerId); } catch(err){}
    grab(e);
  });
  /* Moves tracked on window too: if pointer capture is lost mid-slide
     (webview gesture, finger sliding off the track) the drag keeps
     following the finger until pointerup — it cannot freeze halfway. */
  const move = e=>{
    if (e.pointerId !== st.pointer) return;
    e.preventDefault(); update(e);
  };
  el.addEventListener("pointermove", move);
  window.addEventListener("pointermove", move, { passive:false });
  const end = e=>{
    if (e.pointerId !== st.pointer) return;
    if (st.touch !== null){ st.pointer = null; return; } /* touch carries on */
    release();
  };
  const cancel = e=>{
    if (e.pointerId !== st.pointer) return;
    st.pointer = null;
    if (st.touch !== null) return;   /* touch fallback takes over seamlessly */
    /* 350ms grace: freeze the value (amber ring), re-grab resumes
       with no jump; after grace the pedal springs back like a lift */
    el.classList.remove("active"); el.classList.add("cancel-grace");
    clearTimeout(st.cancelTimer);
    st.cancelTimer = setTimeout(()=>{ st.cancelTimer = null; release(); }, 350);
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", cancel);
  /* lostpointercapture deliberately does NOT end the drag (see above) */
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", cancel);
  /* Touch fallback for webviews that drop/cancel pointer events:
     the touch is recorded at touchstart and only drives the slider
     while no pointer owns it, so the two never fight. */
  el.addEventListener("touchstart", e=>{
    const t = e.changedTouches[0];
    if (!t) return;
    e.preventDefault();
    st.touch = t.identifier;
    if (st.pointer === null) grab(t);
  }, { passive:false });
  window.addEventListener("touchmove", e=>{
    if (st.touch === null || st.pointer !== null) return;
    for (const t of e.changedTouches){
      if (t.identifier === st.touch){ e.preventDefault(); update(t); }
    }
  }, { passive:false });
  const touchEnd = e=>{
    if (st.touch === null) return;
    for (const t of e.changedTouches){
      if (t.identifier !== st.touch) continue;
      st.touch = null;
      if (st.pointer === null) release();
    }
  };
  window.addEventListener("touchend", touchEnd);
  window.addEventListener("touchcancel", touchEnd);
  el.addEventListener("contextmenu", e=>e.preventDefault());
  el.addEventListener("click", e=>e.preventDefault());
  el.addEventListener("keydown", e=>{
    const cur = st.value === null ? 0 : st.value;
    let v = null;
    if (e.code === "ArrowUp" || e.code === "ArrowRight") v = cur + 0.05;
    else if (e.code === "ArrowDown" || e.code === "ArrowLeft") v = cur - 0.05;
    else if (e.code === "Home") v = 0;
    else if (e.code === "End") v = 1;
    if (v === null) return;
    e.preventDefault(); e.stopPropagation();
    try { initAudio(); } catch(err){}
    stopReturn();
    setSliderRaw(name, sliderInverse(name, clamp(v,0,1)), false);
    el.classList.toggle("sticky", name !== "clutch" && !SLIDER.spring && st.value > 0.005);
    paint();
    if (name === "clutch") startReturn(700);   /* no latch, even from the keyboard */
  });
  paint();
}
/* Tap controls (shifter, paddles, start, backfire) fire on pointerdown with
   their own captured pointer, so they respond instantly while other fingers
   hold the sliders — a click-only button can be swallowed by multi-touch
   gesture handling. Keyboard activation (click with detail 0) still works. */
function bindTap(el, fn){
  let lastPointerAt = -1e9;
  el.addEventListener("pointerdown", e=>{
    e.preventDefault();
    lastPointerAt = performance.now();
    try { el.setPointerCapture(e.pointerId); } catch(err){}
    initAudio(); fn();
  });
  el.addEventListener("click", e=>{
    if (e.detail !== 0 && performance.now() - lastPointerAt < 800){ e.preventDefault(); return; }
    fn();
  });
  el.addEventListener("contextmenu", e=>e.preventDefault());
}
document.addEventListener("gesturestart", e=>e.preventDefault());  /* iOS pinch-zoom steal */
function sliderLive(name){   /* slider currently commanding this pedal */
  const st = sliderState[name];
  return st.pointer !== null || st.touch != null || st.cancelTimer != null ||
    st.returning || (!SLIDER.spring && name !== "clutch" && st.value !== null);
}
let msgTimer = null;
function say(text, sticky){
  const el = $("stageMsg");
  el.textContent = text;
  el.classList.remove("msg-hide");
  clearTimeout(msgTimer);
  /* every message fades off the road on its own — nothing parks on screen */
  msgTimer = setTimeout(()=>{ el.classList.add("msg-hide"); }, sticky ? 4200 : 2600);
}
bindSlider($("pedalClutch"),"clutch"); bindSlider($("pedalBrake"),"brake"); bindSlider($("pedalGas"),"gas");
layoutSliderMarks();

/* slider settings (Garage drawer) */
function sliderCurveLabel(){
  const c = SLIDER.curve;
  return Math.round(c*100) + "% · " + (c < 0.12 ? "linear" : c < 0.42 ? "gentle" : c < 0.8 ? "adaptive" : "extra fine");
}
$("sliderCurveOut").textContent = sliderCurveLabel();
$("sliderCurve").addEventListener("input", e=>{
  SLIDER.curve = +e.target.value/100;
  $("sliderCurveOut").textContent = sliderCurveLabel();
  layoutSliderMarks();
  for (const name in sliderState)
    if (sliderState[name].value !== null) setSliderRaw(name, sliderState[name].raw, false);
});
$("sliderSpringBtn").addEventListener("click", ()=>{
  SLIDER.spring = !SLIDER.spring;
  $("sliderSpringBtn").setAttribute("aria-pressed", String(SLIDER.spring));
  $("sliderSpringBtn").textContent = "Gas/brake spring back: " + (SLIDER.spring ? "On" : "Off");
  if (SLIDER.spring){
    for (const name in sliderState){
      if (name === "clutch") continue; /* clutch always springs back on lift */
      if (sliderState[name].pointer === null){ sliderState[name].value = null; sliderState[name].raw = 0; }
    }
    document.querySelectorAll(".pedal.sticky:not(.clutch)").forEach(el=>el.classList.remove("sticky"));
  }
  say(SLIDER.spring ? "Gas/brake spring back."
                    : "Gas/brake hold their position — drag back down to release.");
});

const hbBtn = $("handbrakeBtn");
const stageBrakeBtn = $("stageBrake");
const hbPointers = new Set();
let hbStageHeld = false, hbPadHeld = false;
function refreshHandbrake(){
  S.handbrake = hbPointers.size > 0 || hbStageHeld || hbPadHeld || !!keys.Space;
}
hbBtn.addEventListener("pointerdown", e=>{
  e.preventDefault(); hbPointers.add(e.pointerId);
  try { hbBtn.setPointerCapture(e.pointerId); } catch(err){}
  refreshHandbrake(); initAudio();
});
["pointerup","pointercancel","lostpointercapture"].forEach(ev=>hbBtn.addEventListener(ev, e=>{
  hbPointers.delete(e.pointerId);
  refreshHandbrake();
}));
["pointerup","pointercancel"].forEach(ev=>window.addEventListener(ev, e=>{
  if (hbPointers.delete(e.pointerId))
    refreshHandbrake();
}));
hbBtn.addEventListener("contextmenu", e=>e.preventDefault());

window.addEventListener("keydown", e=>{
  if (["Space","ArrowUp","ArrowDown"].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true; initAudio();
  if (e.code==="KeyE" || e.code==="PageUp") shiftBy(1);
  if (e.code==="KeyQ" || e.code==="PageDown") shiftBy(-1);
  if (e.code==="Enter" && !(document.activeElement && document.activeElement.closest && document.activeElement.closest("#startBtn,#shiftUp,#shiftDown,[data-gear]"))) toggleEngine();
  if (e.code==="KeyF") selectEngine((S.engIdx+1)%ENGINES.length);
  if (e.code==="KeyM") say(rideWord("The gearbox belongs to the car. Swap it in Garage, Tune, Gearbox."));
  if (e.code==="Space") refreshHandbrake();
});
window.addEventListener("keyup", e=>{
  keys[e.code] = false;
  if (e.code==="Space") refreshHandbrake();
});
window.addEventListener("blur", ()=>{
  hbPointers.clear(); hbStageHeld = false; hbPadHeld = false;
  for (const k in keys) keys[k]=false;
  for (const name in sliderState){ const st = sliderState[name];
    st.pointer = null; st.touch = null;
    if (st.stopReturn) st.stopReturn();
    if (name === "clutch" || SLIDER.spring){ st.value = null; st.raw = 0; }
    if (st.paint) st.paint(); }
  document.querySelectorAll(".pedal.active").forEach(el=>el.classList.remove("active"));
  refreshHandbrake();
});

/* FINGERS: whatever a finger went down on also hears that it moved and lifted, wherever that happens, and that it is gone
   when the page is hidden. One place for the gear lever, the shift gate, hold buttons, the key and everything you drag */
{
  const down = new Map(), mine = new WeakSet();
  const tell = (el, type, id, e) => {
    if (!el.isConnected) return; const o = { bubbles:true, cancelable:true, pointerId:id, clientX:e ? e.clientX : 0, clientY:e ? e.clientY : 0, buttons:e ? e.buttons : 0, pointerType:e && e.pointerType || "touch", isPrimary:!e || e.isPrimary };
    let ev; try{ ev = new PointerEvent(type, o); }catch(x){ ev = new Event(type, o); for (const k in o) if (!(k in ev)) ev[k] = o[k]; }
    mine.add(ev); el.dispatchEvent(ev); };
  window.addEventListener("pointerdown", e => { if (mine.has(e)) return; const was = down.get(e.pointerId); if (was) tell(was, "pointercancel", e.pointerId, e); if (e.target && e.target.dispatchEvent) down.set(e.pointerId, e.target); }, true);
  for (const type of ["pointermove","pointerup","pointercancel"]) window.addEventListener(type, e => {
    if (mine.has(e)) return; const el = down.get(e.pointerId); if (!el) return; if (type !== "pointermove") down.delete(e.pointerId);
    if (el !== e.target && !(el.contains && el.contains(e.target)) && !(e.target.contains && e.target !== document && e.target !== document.body && e.target.contains(el))) tell(el, type, e.pointerId, e); }, true);
  const gone = () => { const l = [...down]; down.clear(); l.forEach(q => tell(q[1], "pointercancel", q[0], null)); };
  window.addEventListener("blur", gone); window.addEventListener("pagehide", gone); document.addEventListener("visibilitychange", () => { if (document.hidden) gone(); });
}
document.addEventListener("visibilitychange", ()=>{
  if (!document.hidden) return;
  hbPointers.clear(); hbStageHeld = false; hbPadHeld = false;
  for (const k in keys) keys[k] = false;
  refreshHandbrake();
  for (const name in sliderState){
    const st = sliderState[name];
    st.pointer = null; st.touch = null;
    if (st.stopReturn) st.stopReturn();
    if (name === "clutch" || SLIDER.spring){ st.value = null; st.raw = 0; }
    if (st.paint) st.paint();
  }
  document.querySelectorAll(".pedal.active").forEach(el=>el.classList.remove("active"));
});
function inputTargets(){
  /* keyboard is binary full-press; sliders are analog — whichever asks for more wins,
     so they work alongside each other */
  const sv = name => sliderState[name].value === null ? 0 : sliderState[name].value;
  return {
    throttle: Math.max((keys.KeyW||keys.ArrowUp) ? 1 : 0, sv("gas")),
    brake:    Math.max((keys.KeyS||keys.ArrowDown) ? 1 : 0, sv("brake")),
    clutch:   Math.max((keys.ShiftLeft||keys.ShiftRight||keys.KeyC) ? 1 : 0, sv("clutch"))
  };
}

/* TAKE: the game takes the car over (you leave the drive, the pump, the tow truck, "pull over").
     TAKE.letGo()  the pedals come up. A foot that is still down counts again only after it was lifted once
     TAKE.stop()   the same, and the car stands at the side of the road, ready to drive off again */
const TAKE = window.TAKE = (() => {
  let lock = false; const own = inputTargets;
  inputTargets = function(){
    const t = own();
    if (lock){ if (t.throttle < .05) lock = false; else t.throttle = 0; }
    if (S.pull || S.help || window.ROADSIDE && ROADSIDE.stopping()) t.throttle = S.pull && S.pull.gas || 0;      /* a ride that drives itself has its own foot on the gas: 99w */
    if (S.pull && S.pull.roll) t.clutch = 1;              /* it drives itself to a spot: the foot is on the clutch */
    return t;
  };
  function letGo(){
    lock = true; S.throttle = 0;
    for (const name of ["gas","brake"]){ const st = sliderState[name]; if (st.pointer === null && st.touch == null){ if (st.stopReturn) st.stopReturn(); st.value = null; st.raw = 0; if (st.paint) st.paint(); } }
  }
  function stop(){
    letGo(); if (S.chase || S.wreck || S.airborne || S.mode === "dyno") return;
    const from = Math.abs(S.speed); S.speed = 0; S.latVel = 0; S.yaw = 0; S.yawVel = 0; S.slideA = 0; S._attitude = 0; S.prevSpeedExt = 0; S._accelSm = 0; S.pitch = 0; S.pitchVel = 0; S.brake = 0; S.startGrace = 1.4;
    if (from < 1) return;
    if (S.auto){ if (S.autoSel > 0) S.gear = 1; } else { S.gear = 0; S.pendingGear = null; }
    refreshGearUI();
    if (GAS.MODES.includes(S.mode) && !S.career_run){ S.lat = Math.max(...lanesForMode()); S.traffic = (S.traffic || []).filter(c => { const r = c.dist - S.distance; return r > 30 || r < -90; }); }
  }
  return { letGo, stop };
})();

/* ---------------- Gearbox ---------------- */
function requestGear(g){
  initAudio();
  if (S.auto){
    if (g < 0){ if (S.speed > 2.5){ say("Too fast for Reverse — brake to a stop first."); return; } S.autoSel=-1; }
    else if (g === 0) S.autoSel = 0;
    else { S.autoSel = 1; if (S.gear < 1) S.gear = 1; }
    audioClunk(0.5); refreshGearUI();
    return;
  }
  if (g === S.gear || g === S.pendingGear) return;
  if (g < 0 && S.speed > 2.5){ say("Gear rejected: too fast for Reverse — brake to a stop first."); audioGrind(); return; }
  if (g > 0 && S.speed < -2.5){ say("Gear rejected: still rolling backwards — stop before selecting a forward gear."); audioClunk(0.6); return; }
  const e = engagementFromPedal(S.clutchPedal);
  S.shiftGrind = S.engineOn && e > 0.55 && Math.abs(S.speed) > 0.5;
  S.pendingGear = g;
  S.lastShiftDir = Math.sign(g - S.gear) || (g<0?-1:1);
  S.lastShiftAt = S.time;
  S.shiftTimer = (S.shiftGrind ? 0.42 : 0.20 * S.mod.shift) * (1 + S.gearboxDmg * 1.7 + HARM.eff("shift") * 1.6);   // torque cut; worn gearbox shifts slower
  if (S.shiftGrind){ audioGrind(); S.shake = Math.max(S.shake, 0.5); S.gearboxDmg = Math.min(1, S.gearboxDmg + 0.10); say("Grind! Gearbox damage " + Math.round(S.gearboxDmg*100) + "% — shifts get slower. Clutch first!"); }
  refreshGearUI();
}
function shiftBy(dir){
  if (S.auto){
    if (S.autoSel !== 1){ requestGear(dir>0 ? 1 : 0); return; }
    const g = clamp(S.gear + dir, 1, 6);
    if (g !== S.gear) autoShiftTo(g, dir<0);
    return;
  }
  const cur = S.pendingGear !== null ? S.pendingGear : S.gear;
  requestGear(clamp(cur + dir, -1, 8));
}
function autoShiftTo(g, isDown){
  S.pendingGear = g; S.shiftTimer = 0.30 * S.mod.shift * (1 + S.gearboxDmg * 1.2 + HARM.eff("shift") * 1.3); S.shiftGrind = false;
  S.lastShiftDir = isDown ? -1 : 1; S.lastShiftAt = S.time;
  if (isDown) S.blipUntil = S.time + 0.38;    // automatic rev-match blip
  refreshGearUI();
}

/* ---------------- Engine start / stop / swap ---------------- */
function toggleEngine(){
  initAudio();
  if (S.engineOn || S.cranking > 0){
    S.engineOn = false; S.cranking = 0; S.fuelCut = false; S.keyOff = true;      /* by the key. Out of gas, a stall, a crash or another place is not the player switching off */
    say("Engine off.", true); refreshStartUI(); return;
  }
  S.keyOff = false;
  const e = engagementFromPedal(S.clutchPedal);
  if (!S.auto && effGear() !== 0 && e > 0.3)
    say("Starting in gear — clutch in, or it will creep as it fires.", true);
  S.cranking = 0.72; S.stalled = false;
  audioStarter();
  say("Cranking…", true); refreshStartUI();
}
function selectEngine(i){
  S.engIdx = i;
  S.gear = 0; S.pendingGear = null; S.autoSel = 0;
  S.speed = 0; S.boost = 0; S.slip = 0; S.fuelCut = false; S.stalled = false;
  S.engineOn = true; S.cranking = 0;
  S.rpm = eng().electric ? 0 : eng().idle; S.temp = Math.max(S.temp, 74);
  S.accelStart = null;
  if (AC && A) preloadSamples(eng().id);
  buildEnginePicker(); buildTach(); refreshSpecs(); refreshGearUI(); refreshStartUI();
  if (!window.__inCar) say(eng().name + " fitted. It has never run, so it starts cold.", true);
  onEngineChanged();
}
bindTap($("startBtn"), ()=>toggleEngine());   /* later files wrap toggleEngine */

/* ---------------- Physics step ---------------- */
function physicsCore(dt){
  const E = eng();
  S.time += dt;
  const tgt = inputTargets();
  /* drive modes change the pedal map, not just a label:
     Eco caps and softens throttle (saves fuel, calmer), Sport is the
     normal map, Track is full attack and the only mode where
     anti-lag is allowed to bang. */
  if (S.driveMode === "eco" && S.mode !== "dyno") tgt.throttle = Math.min(tgt.throttle, 0.62) * 0.88;
  else if (S.driveMode === "track") tgt.throttle = clamp(tgt.throttle * 1.06, 0, 1);

  /* pedal travel rates — keyboard clutch release is slow so the bite point is usable;
     a dragged slider tracks the finger closely (the curve does the fine control) */
  const rate = (cur, target, up, down) => clamp(cur + clamp(target-cur, -down*dt, up*dt), 0, 1);
  S.throttle = rate(S.throttle, tgt.throttle, (sliderLive("gas") ? 11 : 5.5) * (S.mod.thr || 1), sliderLive("gas") ? 11 : 9);   /* the throttle map in Tune power */
  S.brake    = rate(S.brake,    tgt.brake,    sliderLive("brake") ? 12 : 7,   sliderLive("brake") ? 12 : 9);
  if (!S.auto) S.clutchPedal = rate(S.clutchPedal, tgt.clutch,
    sliderLive("clutch") ? 16 : 4.2, sliderLive("clutch") ? 14 : 1.2);
  PAIN.step(dt);      /* an injury makes the wheel and the pedals slower or weaker: 39d */
  refreshHandbrake();

  /* cranking */
  if (S.cranking > 0){
    S.cranking -= dt;
    S.rpm = 270 + Math.sin(S.time*55)*55;
    if (S.cranking <= 0){
      S.engineOn = true; S.rpm = E.electric ? 0 : E.idle + 420;   // start flare, settles to idle
      S.startGrace = 1.4;   // ECU holds idle while you sort pedals out
      refreshStartUI();
    }
  }

  const gear = effGear();
  const ratio = effRatio(gear);
  const wheelRpm = gear===0 ? 0 : (S.speed / WHEEL_R) * ratio * 60/(2*Math.PI);

  /* shift completion */
  if (S.shiftTimer > 0){
    S.shiftTimer -= dt;
    if (S.shiftTimer <= 0 && S.pendingGear !== null){
      if (S.gear) S.shiftFrom = S.gear;                        // the last gear that was in, also when it went through neutral
      S.gear = S.pendingGear; S.pendingGear = null;
      if (typeof audioShiftDuck === "function") audioShiftDuck();
      if (window.BOXES) BOXES.felt(); audioClunk(S.shiftGrind ? 0.9 : 0.55);
      EXF.event(S.lastShiftDir < 0 ? "down" : "up");
      refreshGearUI();
    }
  }

  /* automatic gearbox brain */
  let autoEngagement = null, autoThrottle = S.throttle;
  if (S.auto){
    if (S.shiftTimer > 0 && S.lastShiftDir > 0) autoThrottle *= window.BOXES ? BOXES.cut() : 0.08;   /* torque cut: revs drop into the next gear */
    if (S.blipUntil && S.time < S.blipUntil) autoThrottle = Math.max(autoThrottle, 0.55);
    if (S.autoSel === 1 && S.engineOn && S.shiftTimer <= 0){
      const upAt = lerp(E.idle + (E.redline-E.idle)*0.45, E.redline - 250, S.throttle);
      /* shift on road speed, not just revs: a slipping launch must not run up the box */
      const settled = S.time - S.lastShiftAt;
      if (S.rpm > upAt && wheelRpm > upAt * 0.74 && S.gear < 6 && settled > 0.75) autoShiftTo(S.gear+1, false);
      else if (S.gear > 1){
        const downRpm = (S.speed/WHEEL_R) * effRatio(S.gear-1) * 60/(2*Math.PI);
        const kick = S.throttle > 0.85 && downRpm < upAt * 0.80;   /* room to use the lower gear, no hunting */
        if (settled > 0.45 && ((S.rpm < E.idle + 950 && downRpm < E.redline - 400) || kick)) autoShiftTo(S.gear-1, true);
      }
    }
    /* torque-converter style launch + creep: lots of slip at a standstill,
       clamping up with speed and throttle — and it can never stall the engine */
    if (gear === 0) autoEngagement = 0;
    else if (Math.abs(S.speed) < 0.6 && S.brake > 0.25 && S.throttle < 0.05) autoEngagement = 0.07;
    else autoEngagement = clamp(0.15 + Math.min(Math.abs(S.speed)*0.18, 0.55) + S.throttle*0.45, 0, 1);
    S.clutchPedal = 1 - autoEngagement;
  }

  /* clutch engagement (torque cut mid-shift) */
  let engagement = S.auto ? autoEngagement : engagementFromPedal(S.clutchPedal);
  if (S.launchHold || S.burnout || S.mode === "dyno" || S.cranking > 0) engagement = 0;   /* burnout: the wheels spin freely, 39-smash.js runs the revs */
  else if (S.launchTimer > 0.9) engagement = 1;
  if (S.shiftTimer > 0) engagement = 0;

  const BF = window.ENGINE_BUILD && !E.electric ? ENGINE_BUILD.fx() : null, inertia = E.inertia * S.mod.inertia * (BF ? BF.inertia : 1);
  /* what is worn inside, 0 new to 1 finished. Each part goes wrong in its own way:
     rings lose pressure low down and burn oil, valves lose it at the top, a gasket leaks heat and coolant,
     bearings lose oil pressure and drag, a turbo wakes up late and never reaches full boost */
  const own = CARS.now(), part = k => E.electric ? 0 : clamp((own[k] || 0) / 60, 0, 1);
  const wRing = part("wPiston"), wGask = part("wGasket"), wValv = part("wValve"), wBear = part("wBearing"), wTurb = E.turbo ? part("wTurbo") : 0;

  /* boost spool */
  if (E.turbo && S.engineOn){
    const T = E.turbo;
    const spool = clamp((S.rpm - T.spoolStart)/(T.spoolFull - T.spoolStart), 0, 1);
    /* real lag: boost follows exhaust flow (rpm x throttle x load), and a
       bigger turbo spools slower but makes more top-end */
    const turboSize = S.turboSize ?? 1;                    // 0 small 1 stock 2 big
    const flow = clamp(S.rpm / E.redline, 0, 1.1) * clamp(autoThrottle, 0, 1) * (0.45 + S.load*0.75);
    let target = T.maxBoost * TUNE.boost * (S.dynoBoostF||1) * Math.pow(autoThrottle, 1.25) * spool *
      (turboSize === 2 ? 1.22 : turboSize === 0 ? 0.88 : 1) * clamp(0.35 + flow*1.15, 0.35, 1.12);
    if (E.id === "scv8") target = T.maxBoost * TUNE.boost * Math.pow(autoThrottle,0.7) * clamp(S.rpm/2600,0.25,1); // blower: instant
    target *= 1 - 0.55 * wTurb;
    if (SND.antilag && S.driveMode === "track" && S.rpm > E.redline*0.45) target = Math.max(target, T.maxBoost*TUNE.boost*0.62);
    const tau = target > S.boost
      ? (E.id === "scv8" ? 0.07 : lerp(1.5, 0.42, clamp(flow,0,1)) * (turboSize === 2 ? 1.75 : turboSize === 0 ? 0.62 : 1)) * (1 + 1.6 * wTurb)
      : 0.16;
    S.chargeTemp = clamp((S.chargeTemp||32) + (S.boost*46 - ((S.chargeTemp||32)-30)*(S.intercooler ? 0.5 + 0.13 * S.mod.cool : 0.16) - (S.methOn?26:0)) * dt * (S.mode === "dyno" ? 0.3 : 1), 24, 150);   /* big fans blow on the car on the dyno */
    if (S.methOn && S.methTank > 0) S.methTank = Math.max(0, S.methTank - dt*2.2);
    S.boost += (target - S.boost) * (1 - Math.exp(-dt/tau));
    /* blow-off valve: throttle snaps shut under boost */
    if (T.bov && S.prevThrottle > 0.62 && autoThrottle < 0.22 && S.boost > 0.38){
      audioBOV(S.boost / T.maxBoost);
      S.boost *= 0.32;
    }
  } else {
    S.boost += (0 - S.boost) * (1 - Math.exp(-dt/0.2));
  }

  /* engine torque */
  let engTorque = 0;
  const rpmNorm = clamp(S.rpm / E.redline, 0, 1.15);
  if (S.engineOn){
    const lim = S.limiterType || "hard";
    if (lim === "soft"){ if (S.rpm > E.redline - 120) S.fuelCut = S.rpm > E.redline + 320; }
    else { if (S.rpm > E.redline + 160) S.fuelCut = true; if (S.rpm < E.redline - 260) S.fuelCut = false; }
    
    let boostFactor = 1;
    if (E.turbo) boostFactor = 1 - E.turbo.share * 0.55 * (1 - clamp(S.boost/E.turbo.maxBoost, 0, 1.6));
    const cold = S.cold = E.electric ? 0 : clamp((66 - S.temp) / 46, 0, 1);
    const coldFactor = (1 - 0.16*cold) * (cold > 0.35 && autoThrottle > 0.55 && Math.random() < cold*0.10 ? 0.5 : 1);   // weak, and it stumbles on full gas
    /* power fades from 97 to 128 degrees; nothing stops you from cooking it (96c2) */
    const hot = S.hot = E.electric ? 0 : clamp((S.temp - 97) / 31, 0, 1);
    const hotFactor  = (1 - 0.5*Math.pow(hot, 1.15));   // fades as it heats; very hot it also misfires
    const limpFactor = (window.BURN ? BURN.power() : 1) * (S.limp && S.rpm > 4000 && !(window.BURN && S.engineFire) ? 0.25 : 1);
    let vtecF = 1;
    if (E.id === "i4t" && S.rpm > 5200){ vtecF = 1.085; if (!S.vtecOn && autoThrottle > 0.55){ S.vtecOn = true; if (S.time - (S.camSaidAt ?? -99) > 25){ S.camSaidAt = S.time; say(["High cam! Hold on!","On the cam now!","She's screaming!"][Math.floor(Math.random() * 3)]); } } }
    else if (S.rpm < 4900) S.vtecOn = false;
    if (E.id === "na4") S.vtecOn = S.rpm > 6000 && autoThrottle > 0.5;   // second cam: in its torque curve, heard in the sound
    if (E.id === "flat6" && S.rpm > 6200) vtecF = 1.05;         // Variocam lift
    const softLimF = (S.limiterType === "soft" && S.rpm > E.redline - 420) ? clamp(1 - (S.rpm-(E.redline-420))/560, 0.25, 1) : 1;
    /* a damaged engine stays damaged: it misfires, will not rev right out and shakes at idle until it is repaired */
    const hurt = S.hurt = E.electric ? 0 : clamp((S.engDmg - 12 - (S.pistonBroken ? Math.max(30, CARS.now().wPiston || 0) : 0)) / 70, 0, 1);      /* a dead piston costs its cylinder (deadF), not the revs */
    const hurtF = (S.time < (S.missUntil || 0) ? 0.2 : 1)      /* a misfire, see 96c2 */
      * clamp(1 - (S.rpm / E.redline - (1 - 0.3*hurt)) * 7 * Math.min(1, hurt*4), 0.30, 1);
    const deadF = hurtF * (S.pistonBroken ? 0.94 * (1 - 1/Math.max(2, E.cyl || 4)) : 1);
    const worn = (1 - 0.26 * wRing * (1 - 0.7 * clamp(rpmNorm, 0, 1))) * (1 - 0.34 * wValv * smooth(clamp((rpmNorm - 0.40) / 0.45, 0, 1))) * (1 - 0.08 * wGask);
    /* knock: under high pressure the mixture goes off before the flame gets there. Labouring at low revs, heat, boost and early
       ignition bring it on; revs, better fuel and cool air keep it away. A diesel is built for it. Newer cars hear it and pull
       the timing back, which costs power. An old one just rattles, and that eats the pistons */
    if (!E.electric && !E.diesel){
      const low = S.auto || gear < 2 ? 0 : smooth(clamp((0.32 - S.rpm / E.redline) / 0.17, 0, 1)),      /* an automatic slips instead of labouring */
        press = Math.pow(autoThrottle, 0.78) * (E.turbo ? 0.72 + 0.28 * clamp(S.boost / E.turbo.maxBoost, 0, 1.5) : 1) * (engagement > 0.4 && gear !== 0 || S.mode === "dyno" ? 1 : 0.35);
      const edge = press * (0.56 + 0.62 * low + (E.turbo ? clamp((S.chargeTemp || 32) - 70, 0, 80) / 230 : 0) + clamp(S.temp - 100, 0, 38) / 75 + (S.tuneTiming || 0) * 0.030 + Math.max(0, TUNE.boost - 1) * (E.turbo ? 0.45 : 0) + Math.max(0, 100 - (S.tuneMix || 100)) * 0.012
        - (S.e85 ? 0.24 : 0) - (S.methOn && S.methTank > 0 ? 0.14 : 0) - (E.rotors ? 0.08 : 0) + (BF ? BF.knock : 0)) - 0.94;
      S.knock = (S.knock || 0) + (clamp(edge / 0.34, 0, 1) - (S.knock || 0)) * (1 - Math.exp(-dt / 0.35));
    } else S.knock = 0;
    const senses = carHasAids(), knockF = 1 - (senses ? 0.20 : 0.07) * S.knock;
    /* below its working revs an engine judders with every firing instead of pulling */
    const lugAt = E.idle * (E.diesel ? 1.15 : 1.35) + 260 * clamp((6 - (E.cyl || 4)) / 3, 0, 1);
    S.lug = !E.electric && !S.auto && gear > 1 && engagement > 0.6 ? clamp((lugAt - S.rpm) / 420, 0, 1) * clamp((autoThrottle - 0.25) / 0.5, 0, 1) : 0;
    const lugF = S.lug > 0 ? 1 - S.lug * (0.22 + 0.30 * Math.max(0, Math.sin(S.time * S.rpm / 60 * 2 * Math.PI * (E.cyl || 4) / 8))) : 1;
    const misfireF = deadF * worn * knockF * lugF * (S.plugFoul > 0.6 && Math.random() < 0.16 ? 0.55 : 1);
    if (!S.fuelCut) engTorque = Math.pow(autoThrottle, 0.78) * torqueAt(E, Math.max(S.rpm, 500)) * boostFactor * coldFactor * hotFactor * limpFactor * powerFactor() * vtecF * softLimF * misfireF;
    if (E.diesel && autoThrottle > 0.72 && S.rpm > 1400 && Math.random() < dt*9)
      smoke.push({ x: roadW/2+(Math.random()-0.5)*roadW*0.3, y: roadH*0.95, r:12+Math.random()*16, life:1, vx:(Math.random()-0.5)*24, dark:true });
    /* idle governor (stronger in automatic, where the converter loads it at a stop) */
    const coldIdle = 420*cold;
    if (!E.electric && autoThrottle < 0.06 && S.rpm < E.idle + 340 + coldIdle){
                        // cold fast-idle
      const rough = (E.rotors ? 130 : ENGINE_FEEL[E.id] && ENGINE_FEEL[E.id].idle > 0.6 ? 55 : 22) *
        Math.sin(S.time*(E.rotors ? 13.5 : 8.2)) + (S.plugFoul > 0.6 ? Math.sin(S.time*23)*90 : 0) + cold*Math.sin(S.time*17)*70 + hot*Math.sin(S.time*13)*110 + hurt*Math.sin(S.time*16)*130 + (S.pistonBroken ? Math.sin(S.time*20)*120 : 0);
      engTorque += clamp((E.idle + coldIdle + rough - S.rpm) * (S.auto ? 0.55 : 0.32), -14, S.auto ? 160 : 72);
    }
    /* anti-stall / creep assist: easing the clutch through BITE in
       1st or Reverse at walking pace, the ECU feeds torque to hold
       revs near idle — the car creeps instead of dying. Dumping the
       clutch in a high gear, or against the brakes, can still stall. */
    if (!E.electric && !S.auto &&
        ((gear === 1 || gear === -1) || (S.startGrace || 0) > 0) &&
        Math.abs(S.speed) < 4.5 && engagement > 0.03 && S.rpm < E.idle + 460 &&
        ((S.startGrace || 0) > 0 || (!S.handbrake && S.brake < 0.35))){
      const assist = clamp((E.idle + 190 - S.rpm) * 1.15, 0, 270);
      engTorque += assist * (autoThrottle < 0.5 ? 1 : 0.35);
    }
  }
  /* friction + pumping loss = engine braking when you lift off */
  const friction = S.engineOn
    ? Math.max(engLoss(E, S.rpm), autoThrottle < 0.05 ? engDrag(E, S.rpm) : 0) + 14*wBear + S.rpm*0.0035*(S.cold || 0)
    : 26 + S.rpm*0.02;

  /* clutch torque transfer (slip across the plates) */
  let clutchTorque = 0;
  if (gear !== 0 && engagement > 0.001){
    /* capacity grows progressively through the bite zone, then clamps hard:
       the slip denominator shrinks as engagement rises so a fully-engaged
       clutch locks with only ~90 rpm of slip at peak torque */
    const capacity = Math.pow(engagement, 1.7) * E.clutchMax * (1 - (S.clutchWear||0)*0.55);
    const slipRpm = S.rpm - wheelRpm;
    const denom = 900 - 700*engagement*engagement;
    /* Implicit clutch solve. Explicit torque (capacity x tanh(slip))
       is stiff when clamped: at 120 Hz the revs bang-banged ±800 rpm
       step to step, drive torque averaged to ~nothing, and the car
       barely moved however much gas you gave it. Solving against
       next-step slip (engine + reflected wheel inertia) is stable
       at any engagement, so bite, creep and full clamp all pull. */
    const kSlip = dt * 9.5493 * (1 / inertia +
      (ratio * ratio) / (WHEEL_R * WHEEL_R * effMass()));
    const slipBase = slipRpm + dt * 9.5493 * (engTorque - friction) / inertia;
    /* solved by halving: Newton steps overshot on a strong clutch with light parts behind it, and the push
       flipped between full forward and full backward, so a tuned car stood shaking at 2 mph */
    let lo = -capacity, hi = capacity;
    for (let it = 0; it < 16; it++){
      clutchTorque = (lo + hi) / 2;
      if (clutchTorque > capacity * Math.tanh((slipBase - kSlip * clutchTorque) / denom)) hi = clutchTorque; else lo = clutchTorque;
    }

    /* jerk / rev-match judgement as the clutch clamps after a shift */
    if (!S.auto && S.prevEngagement < 0.72 && engagement >= 0.72 && S.time - S.lastShiftAt < 2.2 && Math.abs(S.speed) > 2){
      if (Math.abs(slipRpm) > (S.lastShiftDir < 0 ? 950 : 1400)){
        S.shake = Math.max(S.shake, clamp(Math.abs(slipRpm)/2600, 0.3, 1));
        audioClunk(1);
        say(S.lastShiftDir < 0 ? "No rev-match — the clutch dragged the revs up. Blip the gas next time."
                               : "Clutch dumped — big jerk through the driveline.");
      } else if (S.lastShiftDir < 0 && Math.abs(slipRpm) < 420){
        S.matchMsgUntil = S.time + 1.6;
        say("Rev-matched downshift. Smooth.");
      }
    }
  }
  /* clutch wear: slipping under torque cooks it; worn clutch slips more */
  if (gear !== 0 && engagement > 0.08 && engagement < 0.92 && S.engineOn){
    const slipHeat = Math.abs(S.rpm - wheelRpm) / 3200 * clamp(Math.abs(clutchTorque)/520,0,1.4);
    S.clutchWear = clamp((S.clutchWear||0) + slipHeat * dt * 0.010 * S.mod.clutch, 0, 1);
    S.clutchTemp = clamp((S.clutchTemp||40) + slipHeat*260*dt - ((S.clutchTemp||40)-40)*0.08*dt, 35, 520);
    if (S.clutchTemp > 300 && Math.random() < dt*7)
      smoke.push({ x: roadW/2+(Math.random()-0.5)*roadW*0.22, y: roadH*0.93, r:10+Math.random()*14, life:0.9, vx:(Math.random()-0.5)*26 });
    if (S.clutchWear > 0.65 && Math.random() < dt*0.4) say("Clutch is worn and slipping — replace it in the Garage.");
  } else S.clutchTemp = clamp((S.clutchTemp||40) - dt*7, 35, 520);
  S.prevEngagement = engagement;

  /* engine speed integration */
  if (S.cranking <= 0){
    const netTorque = engTorque - friction - clutchTorque;
    let dRpm = (netTorque / inertia) * dt * 60/(2*Math.PI);
    /* on the dyno the rollers hold the engine back: full gas climbs to the red line in about eight seconds,
       and the pull they feel is what gets measured (S.dynoTq, read in 96g-dyno.html) */
    if (S.mode === "dyno"){ S.dynoTq = engTorque; S.dynoDrag = friction; dRpm = clamp(dRpm, -E.redline * 0.30 * dt, (E.redline - E.idle) / 8 * dt); }
    S.rpm += dRpm;
    if (!S.engineOn) S.rpm = Math.max(0, S.rpm - dt*900*(S.rpm>50?1:0));
    S.rpm = clamp(S.rpm, 0, E.redline + 1400);
  }

  /* stall: revs dragged below the floor with the clutch engaged.
     Timed (0.22 s) so dipping the clutch back in saves it, and a
     clean 1st/Reverse creep with brakes off never stalls. */
  const creepSafe = (gear === 1 || gear === -1) && !S.handbrake && S.brake < 0.35;
  if ((S.startGrace || 0) > 0) S.startGrace -= dt;
  if (S.engineOn && !E.electric && !S.auto && S.cranking <= 0 && S.rpm < 340 &&
      engagement > 0.5 && !creepSafe && (S.startGrace || 0) <= 0)
    S.stallTimer = (S.stallTimer || 0) + dt;
  else S.stallTimer = 0;
  if ((S.stallTimer || 0) > 0.22){
    S.stallTimer = 0;
    S.engineOn = false; S.stalled = true; S.fuelCut = false;
    S.shake = Math.max(S.shake, 0.8);
    audioStall(); say("Stalled — clutch in, press START. It restarts in gear too.", true);
    refreshStartUI();
  }
  /* money shift: a gear too low for the speed, with the clutch out. What it breaks is in 96c2 */
  if (S.engineOn && gear > 0 && engagement > 0.4 && wheelRpm > E.redline + 900 && !S.overrevWarned){
    S.overrevWarned = true; moneyShift(wheelRpm / E.redline, (S.shiftFrom || 0) - gear >= 2);
  }
  if (S.valveFloat > 0) S.valveFloat -= dt;
  if (wheelRpm < E.redline) S.overrevWarned = false;

  /* vehicle forces */
  let driveForce = gear===0 ? 0 : clutchTorque * ratio / WHEEL_R;
  /* on the brakes an automatic's rev-matching blip stays in the converter instead of pushing the car on */
  if (S.auto && S.brake > 0.15 && S.throttle < 0.05 && driveForce * S.speed > 0) driveForce *= 0.12;
  /* a motorcycle has a slipper clutch: its engine slows it a little, it doesn't lock the wheel of something that light */
  if (onBike() && driveForce * S.speed < 0) driveForce = Math.sign(driveForce) * Math.min(Math.abs(driveForce), effMass() * 9.81 * (S.brake > 0.15 ? 0.04 : 0.16));
  /* what the driven wheels can hold follows from the weight on them (34-chassis.js):
     rear drive gains as the car squats, front drive loses, all four share it */
  const holds = CHASSIS.driveCap(S.shiftW || 0) * effMass() * 9.81 * gripFactor() * S.mod.trac * CHASSIS.rolling(S.speed), tractionCap = holds * (S.slip > 0.55 ? CHASSIS.spinPush(Math.abs(driveForce) / Math.max(1, holds) - 1, S.speed) : 1);
  const slideNow = Math.abs(S.slideA || 0);
  /* traction control also keeps some grip back for the corner, but lets a slide you started run */
  const tcRoom = (S.mod.tcs || 1) * (S.drivetrain !== "fwd" && (slideNow > 0.26 || S.time < S.looseUntil) ? 0.96 : 0.96 - 0.30 * clamp(Math.abs(S.steer) / (S._lock || 1), 0, 1) * clamp(Math.abs(S.speed) / 9, 0, 1));
  if (tcNow() && !(S.brake > 0.3 && S.throttle > 0.5 && Math.abs(S.speed) < 6) && Math.abs(driveForce) > tractionCap * tcRoom && Math.abs(S.speed) > 1.5){
    driveForce = Math.sign(driveForce) * tractionCap * tcRoom;   // TC trims torque before big spin
    if (Math.random() < dt*8) S.tcFlashUntil = S.time + 0.25;
  }
  let slipTarget = 0;
  if (Math.abs(driveForce) > tractionCap){
    slipTarget = clamp((Math.abs(driveForce) - tractionCap) / tractionCap * 1.6, 0.15, 1);
    driveForce = Math.sign(driveForce) * tractionCap;
  }
  /* clutch-dump burnout: high revs, low speed, clutch suddenly home */
  if (gear === 1 && engagement > 0.85 && S.rpm > E.idle + 2600 && Math.abs(S.speed) < 9 && autoThrottle > 0.55)
    slipTarget = Math.max(slipTarget, 0.75);
  S.slip += (slipTarget - S.slip) * (1 - Math.exp(-dt/0.09));
  S.spinW = clamp((S.spinW || 0) + (slipTarget - (S.spinW || 0)) * (1 - Math.exp(-dt/0.07)), 0, 1);
  S.pushUse = tractionCap > 0 ? clamp(Math.abs(driveForce) / tractionCap, 0, 1) : 0;   // share of the driven tires used up by power

  const drag = 0.5 * 1.225 * effCdA() * S.speed * Math.abs(S.speed);
  const rolling = Math.abs(S.speed) > 0.05 ? Math.sign(S.speed) * rollDrag() * effMass() * 9.81 : 0;
  /* brakes: heat, fade, lock-up and ABS are worked out per axle in 34-chassis.js */
  let brakeForce = CHASSIS.brakeStep(dt);
  if (S.handbrake) brakeForce += Math.max(0.10, 0.46 * Math.min(1, gripFactor())) * effMass() * 9.81;
  if (S.handbrake && Math.abs(S.speed) > 3) S.slip = Math.max(S.slip, 0.55);

  let accel = (driveForce - drag - rolling) / effMass() - gradeAccel();
  if (brakeForce > 0 && Math.abs(S.speed) > 0.02)
    accel -= Math.sign(S.speed) * brakeForce / effMass();
  const prevSpeed = S.speed;
  S.speed += accel * dt;
  /* brakes hold the car at a stop instead of rolling it backwards */
  if (brakeForce > Math.abs(driveForce) && Math.sign(S.speed) !== Math.sign(prevSpeed) && Math.abs(prevSpeed) < 1.2)
    S.speed = 0;
  /* true zero: no residual creep velocity. Stopped means stopped —
     neutral / clutch in / brakes on at walking pace snaps to 0.
     On a slope only something that really holds the car does that: the brakes, or an engine
     in gear (an automatic creeps against it). Otherwise it rolls back */
  const slope = Math.abs(gradeAccel()) * effMass(), hung = !S.engineOn && gear !== 0 && engagement > 0.5 ? 0.30 * effMass() * 9.81 : 0;
  const held = slope < 0.02 * effMass() * 9.81 || brakeForce > slope || hung > slope;
  const still = S.auto && S.brake < 0.05 && !S.handbrake ? 0.012 * effMass() * 9.81 : 900;      /* an automatic in D creeps as soon as the brakes are off, also with a small engine */
  if (held && Math.abs(S.speed) < 0.22 &&
      (gear === 0 || engagement < 0.05 || S.brake > 0.2 || S.handbrake ||
       (autoThrottle < 0.05 && Math.abs(driveForce) < still))) S.speed = 0;
  if (held && Math.abs(S.speed) < 0.05 && Math.abs(driveForce) < still) S.speed = 0;
  S.speed = clamp(S.speed, -16, S.mod.vmax);
  if (window.LIFE && LIFE.hold > performance.now()) S.speed = 0;      /* somebody is getting in or out */
  S.distance += S.speed * dt;

  /* temperature + load */
  const loadTarget = S.engineOn ? clamp(autoThrottle * (0.35 + 0.65*rpmNorm) * (E.turbo ? 0.7+0.45*S.boost/E.turbo.maxBoost : 1), 0, 1.15) : 0;
  S.load += (loadTarget - S.load) * (1 - Math.exp(-dt/0.25));
  /* backfire is earned, not random: unburnt fuel builds under high
     load / high rpm / rich tune / limiter cuts, and the exhaust has
     to be hot to ignite it. Gentle cruising builds almost none, a
     cold engine or stock muffler swallows nearly all of it, and the
     pops on lift-off/downshift spend what was earned. */
  {
    const richF = clamp(((S.tuneMix || 100) - 96) / 18, 0, 1.2);
    const build = S.engineOn && !E.electric && !E.diesel
      ? clamp(autoThrottle - 0.45, 0, 0.55) * clamp(S.rpm / E.redline - 0.35, 0, 0.75) * 2.6
        + (S.fuelCut ? 0.55 : 0) + richF * autoThrottle * 0.22
        + (SND.antilag && autoThrottle < 0.3 && S.rpm > E.redline * 0.45 ? 0.8 : 0)
      : 0;
    S.unburntFuel = clamp((S.unburntFuel || 0) + build * dt
                          - (S.unburntFuel || 0) * dt * 0.55, 0, 1.6);
    const heatTarget = S.engineOn
      ? clamp(0.25 + S.load * 0.85 + clamp(S.rpm / E.redline, 0, 1) * 0.35
              + (S.temp > 100 ? 0.18 : 0), 0, 1.35)
      : 0;
    S.exhaustHeat = (S.exhaustHeat || 0) +
      (heatTarget - (S.exhaustHeat || 0)) * (1 - Math.exp(-dt / (heatTarget > (S.exhaustHeat || 0) ? 4 : 9)));      /* a pipe heats quicker than it cools */
    EXF.step(dt, S.shiftTimer > 0 ? Math.max(autoThrottle, S.throttle) : autoThrottle);
  }
  /* oil warms after the coolant, and thick cold oil shows high pressure */
  S.oilTemp = clamp((S.oilTemp ?? 70) + (((S.engineOn ? Math.min(92, S.temp + 9) + S.load*26 + Math.max(0,S.temp-100)*0.7 : typeof engineAmbient === "function" ? engineAmbient() : 24)) - (S.oilTemp ?? 70)) * (1 - Math.exp(-dt/(S.engineOn ? 26 : 110))), -20, 150);
  S.oilPressure = S.engineOn ? clamp((0.85 + S.rpm/1900 + clamp((60 - S.oilTemp)/50, 0, 1.4)*1.5) * (1 - 0.42*wBear) * (window.ENGINE_BUILD && !E.electric ? ENGINE_BUILD.fx().oilP : 1) - Math.max(0,(S.oilTemp||90)-112)*0.028 - Math.max(0,S.temp-112)*0.02 - ((S.oilLevel??1)<0.45?1.25:(S.oilLevel??1)<0.7?0.45:0), 0, 5.8) : 0;
  S.voltage = clamp((S.battery||12.6) + (S.engineOn && (!S.beltBroken || onBike()) ? 1.7 : 0) - (WEA.night() || WEA.gloom > 1.3 ? 0.25 : 0), 9.5, 14.8);
  if (S.engineOn && S.oilPressure < 1.0 && S.rpm > 1600 && Math.random() < dt*0.8)
    say("Oil pressure low! Check the oil in the Garage before it eats a bearing.");
  if (S.engineOn && autoThrottle < 0.08 && S.rpm < E.idle + 500 && (S.tuneMix||100) > 106)
    S.plugFoul = clamp((S.plugFoul||0) + dt*0.006, 0, 1);      // rich idle fouls plugs
  /* coolant: heat from load/revs, cooling from airflow (speed) + fan at idle.
     EV runs cooler; rotary/diesel run a touch hotter under load. */
  const airflow = clamp(Math.abs(S.speed)/26, 0, 1);
  const engHeat = E.electric ? -16 : E.rotors ? 4 : E.diesel ? 2 : 0;
  const tempTarget = S.engineOn
    ? 84 + engHeat - S.mod.cool + S.mod.heat*S.load + (S.load*19 + Math.max(0, rpmNorm-0.80)*62)*(1 - 0.5*airflow) - airflow*7
      + (S.mode === "desert" ? 6 : 0)
      + (S.coolantLow ? 17 : 0) + wGask*(3 + 20*S.load) + S.engDmg*0.10 + (window.ENGINE_BUILD && !E.electric ? ENGINE_BUILD.fx().heat * (.4 + S.load) : 0) + (S.beltBroken && !onBike() ? 30 : 0) + (S.revHeat || 0)*46
    : typeof engineAmbient === "function" ? engineAmbient() : 24;
  S.temp += (tempTarget - S.temp) * (1 - Math.exp(-dt/(!S.engineOn ? 90 : S.temp >= tempTarget ? 11 : S.temp < 70 ? 24 : 16)));   // a cold engine takes most of a minute to warm up
  S.temp = clamp(S.temp, -20, 138);
  /* check-engine: real faults only. Flashing + limp = serious. */
  {
    const oilBad = S.engineOn && !E.electric && S.rpm > 1600 && S.oilPressure < 1.0;
    const serious = S.engineFire || S.engBlown || S.pistonBroken || S.boxBroken || S.temp > 118 || oilBad || (S.plugFoul > 0.75 && S.rpm > E.redline*0.55);
    const fault = serious || S.beltBroken && !onBike() || S.temp > 108 || S.coolantLow || (S.plugFoul > 0.6)
      || (S.gearboxDmg > .45) || (S.clutchWear > 0.72) || (S.battery < 11.2 && S.engineOn)
      || ((S.oilLevel ?? 1) < 0.35) || S.valveFloat > 0 || S.engDmg > 35;
    S.celFlash = !!serious;
    S.limp = !!(oilBad || S.engineFire);
    S.celReason = !fault ? "" : S.engineFire ? "ENGINE FIRE"
      : S.engBlown ? "ENGINE BLOWN"
      : S.boxBroken ? "GEARBOX BROKEN"
      : S.pistonBroken ? "BROKEN PISTON"
      : S.beltBroken && !onBike() ? "BELT SNAPPED"
      : S.temp > 115 ? "OVERHEATING — lift off, let it cool"
      : oilBad ? "LOW OIL PRESSURE — ease off"
      : S.temp > 108 ? "RUNNING HOT"
      : S.coolantLow ? "COOLANT LOW — Mechanic"
      : (S.oilLevel ?? 1) < 0.35 ? "OIL LOW — Mechanic"
      : S.plugFoul > 0.6 ? "MISFIRE — plugs fouled"
      : S.gearboxDmg > .45 ? "GEARBOX DAMAGE"
      : S.clutchWear > 0.72 ? "CLUTCH WORN"
      : S.engDmg > 35 ? "ENGINE DAMAGE — Mechanic"
      : S.battery < 11.2 ? "CHARGING FAULT" : "CHECK ENGINE";
    if (fault && !S._celWas && !(S.engBlown || S.boxBroken || S.pistonBroken || S.beltBroken)) say("Check engine: " + S.celReason + (S.celFlash ? " — stop and look after it." : "."), true);
    if (!fault && S._celWas) say("Check engine cleared.");
    S._celWas = !!fault;
  }

  /* 0–60 / 0–100 timer */
  const targetSpeed = S.units === "mph" ? 26.82 : 27.78;
  if (Math.abs(S.speed) < 0.3) { S.accelStart = null; }
  else if (S.accelStart === null && prevSpeed < 0.3 && S.speed >= 0.3) S.accelStart = S.time;
  else if (S.accelStart !== null && S.speed >= targetSpeed){
    const t = S.time - S.accelStart;
    if (S.accelBest === null || t < S.accelBest) S.accelBest = t;
    S.lastAccel = t; S.accelStart = null;
    recordZero60(t); say((S.units==="mph" ? "0–60 mph" : "0–100 km/h") + " in " + t.toFixed(2) + " s.");
  }


  S.prevThrottle = autoThrottle;
  S.shake = Math.max(0, S.shake - dt*2.4);
  S.engagement = engagement;
  S.wheelRpm = wheelRpm;
  S.clutchTorque = clutchTorque;
  S.slipRpm = S.rpm - wheelRpm;
  /* --- why won't it move? name the blocker, clearly, in the moment --- */
  {
    const trying = !S.auto && Math.abs(S.speed) < 0.45 &&
      (S.throttle > 0.22 || (gear !== 0 && S.clutchPedal < 0.9 && S.throttle > 0.06) ||
       (gear !== 0 && engagement > 0.08 && engagement < 0.9));
    let blocker = "";
    if (trying){
      if (S.stalled || !S.engineOn) blocker = "Engine off — press START (works in gear).";
      else if (S.fuel <= 0) blocker = "The tank is empty. Get help.";
      else if (gear === 0) blocker = "Neutral — clutch up, tap 1, then ease through BITE.";
      else if (S.shiftTimer > 0) blocker = "Shift still going in — give it a beat, then BITE.";
      else if (S.handbrake) blocker = "Handbrake is on — let go of HANDBRAKE.";
      else if (S.brake > 0.35) blocker = "Brake is held — release it and ease through BITE.";
      else if (S.launchHold) blocker = "Launch control holding — release the brake to launch.";
      else if (S.burnout) blocker = "Burnout — release the brake to roll.";
      else if (engagement < 0.05) blocker = "Clutch still in — ease it down into the blue BITE zone.";
      else if (engagement < 0.35 && S.throttle < 0.08) blocker = "In BITE — feed a little gas, keep easing the clutch down.";
    }
    S.launchBlocker = blocker;
  }
}

