
/* ===== Two on-screen helpers: "why am I not moving?" and the Car Meet rev band ===== */
(function(){
"use strict";
var bar = document.createElement("div"); bar.id = "meetBar"; bar.innerHTML = "<div><span></span><b></b></div><p><i></i><u></u></p>"; document.body.appendChild(bar);
var txt = bar.querySelector("span"), hype = bar.querySelector("b"), band = bar.querySelector("i"), pin = bar.querySelector("u");
var held = 0, said = -99, last = performance.now(), shown = null, text = "";
function hint(dt){
  /* gas held in neutral on the road: the engine only revs, so say what to do */
  var stuck = !S.uiPaused && S.engineOn && effGear() === 0 && S.pendingGear === null && Math.abs(S.speed) < 1.5 && S.throttle > 0.3
    && ["meet","dyno","mechanic"].indexOf(S.mode) < 0 && !$("uiCoach").classList.contains("open") && !((S.mode === "drag" || S.mode === "pinkslip") && S.dragState !== "green");
  held = stuck ? held + dt : 0;
  if (held < 0.9 || S.time - said < 7) return;
  said = S.time;
  say(S.auto ? "You are in neutral. Move the lever to D." : "You are in neutral. Push the clutch up, pick 1st gear, then ease the clutch down.", true);
}
function meet(){
  var on = S.mode === "meet" && !S.uiPaused; if (on !== shown){ shown = on; bar.classList.toggle("on", on); } if (!on) return;
  var max = eng().redline * 1.06, lo = S.meetTarget[0], hi = S.meetTarget[1], inside = S.rpm >= lo && S.rpm <= hi && S.throttle > 0.08;
  band.style.left = lo / max * 100 + "%"; band.style.width = (hi - lo) / max * 100 + "%"; pin.style.left = clamp(S.rpm / max, 0, 1) * 100 + "%";
  bar.classList.toggle("in", inside); var t = inside ? "Hold it there!" : S.rpm < lo ? "More gas" : "Less gas"; if (t !== text){ text = t; txt.textContent = t; }
  hype.textContent = "Round " + (S.meetRound + 1) + " · " + Math.ceil(14 - S.meetTimer) + " s · hype " + Math.round(S.hype) + "%";
}
(function tick(){ requestAnimationFrame(tick); var n = performance.now(), dt = Math.min(0.1, (n - last) / 1000); last = n; hint(dt); meet(); })();
})();
