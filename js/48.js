
/* The car a job gives you: a taxi to drive a taxi, a fire truck to fight a fire. It works like a test
   drive (S.testDriveBody): nothing about it is saved, and your own car comes back with the wear it had.
   S.workCar is the job it belongs to, or "". 65-px-actors.js paints the stripes and the lights on it. */
(function(){
"use strict";
var JOB = {
  taxi:{ like:"taxi" }, delivery:{ like:"van" }, monster:{ like:"monster" },
  ambulance:{ like:"van", paint:"#f4f6f8" }, fire:{ like:"truck", paint:"#c9211b" }
};
var AWAY = ["uiMyGarage","uiGarage","uiDealer","uiStore","uiWorkshop","uiYard"];
var body = document.body, kind = function(i){ return BODIES[i].like || BODIES[i].style; };
S.workCar = "";
function wanted(m){
  var j = JOB[m]; if (!j || S.career_run || S.replayActive || body.classList.contains("ui-home")) return "";
  for (var i = 0; i < AWAY.length; i++){ var o = document.getElementById(AWAY[i]); if (o && o.classList.contains("open")) return ""; }
  return !S.workCar && kind(S.bodyIdx) === j.like && !j.paint ? "" : m;      /* you own a fitting one and came in it */
}
function sync(to){
  if (S.workCar && S.testDriveBody < 0) S.workCar = "";                            /* another car was picked meanwhile */
  var w = wanted(typeof to === "string" ? to : S.mode); if (w === S.workCar) return;
  if (S.workCar){ S.workCar = ""; CARLOT.endTest(); }
  if (!w || S.testDriveBody >= 0) return;                                          /* a real test drive keeps its car */
  var j = JOB[w], i = BODIES.findIndex(function(b){ return b.style === j.like; }), hurt = S.damage; if (i < 0) return;
  S.testDrivePrev = CARLOT.mine(); S.testDriveBody = i; equipBody(i, true); CARS.fresh(i); CARS.settle(); S.workCar = w;
  if (j.paint) LOOKS.wear(Object.assign({}, LOOKS.lookOf(i), { paint:j.paint }), i);
  if (hurt) S.deliveryDamage0 = 0;
}
var base = setMode;
setMode = function(m){ sync(m); return base.apply(this, arguments); };
/* the garage reads the car as it opens, so your own is back before that */
document.addEventListener("click", function(e){ if (S.workCar && e.target.closest && e.target.closest("#pGarage,#uiPauseGarage")){ S.workCar = ""; CARLOT.endTest(); } }, true);
addEventListener("DOMContentLoaded", function(){ new MutationObserver(sync).observe(body, { attributes:true, attributeFilter:["class"] }); setInterval(function(){ sync(); }, 400); });
})();
