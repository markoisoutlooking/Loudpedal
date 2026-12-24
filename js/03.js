
/* ================= Debug / Dev menu + speaker toggle =================
   Session only: nothing here persists across a reload. */
(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
S.level = S.level || 1; S.xp = S.xp || 0;
var prevPaused = true, resetArmed = false;

function status(){
  var owned = ENGINES.filter(function(e){ return S.ownedEngines[e.id]; }).length;
  $("dbgStatus").textContent =
    "Balance " + fmtMoney(S.money) + (S.loan > 0 ? " · loan " + fmtMoney(S.loan) : "") +
    " · License " + (S.license.S ? "S" : S.license.A ? "A" : S.license.B ? "B" : "Learner") +
    " · Level " + S.level + " (" + S.xp + " XP)" +
    " · Engines " + owned + "/" + ENGINES.length +
    " · Traffic " + S.traffic.length +
    " · " + S.mode + " / " + S.cond;
}
function openDebug(){
  prevPaused = !!S.uiPaused;
  $("uiDebug").classList.add("open");
  S.uiPaused = true;
  var cond = $("condSelect"); if (cond) $("dbgCond").value = cond.value;
  status();
}
function closeDebug(){
  $("uiDebug").classList.remove("open");
  S.uiPaused = prevPaused;
  resetArmed = false; $("dbgReset").textContent = "Reset session";
}
window.__openDebug = openDebug;
["uiDebugBtn"].forEach(function(id){
  var b = $(id); if (b) b.addEventListener("click", openDebug);
});
$("uiDebugClose").addEventListener("click", closeDebug);
$("dbgClose2").addEventListener("click", closeDebug);
$("uiDebugScrim").addEventListener("click", closeDebug);
$("dbgEdgeBtn").addEventListener("click", openDebug);
window.addEventListener("keydown", function(e){
  if (e.code === "Backquote" && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)){
    if ($("uiDebug").classList.contains("open")) closeDebug(); else openDebug();
  }
});

/* money: direct balance edits, no loan skim */
function addMoney(n){ S.money = Math.max(0, Math.round(S.money + n)); refreshMoneyUI(); status(); }
document.querySelectorAll("[data-dbg-money]").forEach(function(b){
  b.addEventListener("click", function(){ addMoney(+b.dataset.dbgMoney); chirp(1); });
});
$("dbgMoneyAdd").addEventListener("click", function(){
  var v = parseFloat($("dbgMoneyCustom").value); if (isFinite(v)) addMoney(v);
});
$("dbgMoneySet").addEventListener("click", function(){
  var v = parseFloat($("dbgMoneyCustom").value);
  if (isFinite(v)){ S.money = Math.max(0, Math.round(v)); refreshMoneyUI(); status(); }
});
$("dbgClearLoan").addEventListener("click", function(){ S.loan = 0; refreshMoneyUI(); status(); });

$("dbgUnlockAll").addEventListener("click", function(){
  ENGINES.forEach(function(e){ S.ownedEngines[e.id] = true; });
  Object.keys(LOOKS.PARTS).forEach(function(k){ LOOKS.PARTS[k].forEach(function(p){ S.ownedLooks[k + ":" + p[0]] = true; }); });
  S.license.B = S.license.A = S.license.S = true;
  S.insurance = true; S.chains = true; S.intercooler = true; S.e85 = true;
  S.methKit = true; S.methTank = 100; S.weightStage = 3;
  S.rollCage = true; S.harness = true;
  S.jumpPack = true; S.extinguisher = 2; S.turboSize = 2; S.tireSet = "slick"; S.tireWear = 0;
  buildEnginePicker(); renderShop(); renderLicense(); refreshMoneyUI(); refreshSpecs();
  chirp(3); status(); say("Debug: everything unlocked — all engines, paints, licenses and shop gear.", true);
});
$("dbgMaxTune").addEventListener("click", function(){
  __tune.max(); S.exhaustType = "titanium"; status();
  say("Debug: every performance part fitted to this car.", true);
});
$("dbgRepair").addEventListener("click", function(){
  S.damage = 0; S.engDmg = 0; S.pads = 0; S.discs = 0; S.brakesOut = false; S.align = 0; S.gearboxDmg = 0; S.clutchWear = 0; S.tireWear = 0; S.flatTire = false;
  S.spikeDamage = 0; S.fuel = 100; S.temp = Math.min(S.temp, 90); S.oilLevel = 1;
  S.coolantLow = false; S.plugFoul = 0; S.battery = 12.7; S.chargeTemp = 32;
  S.dirtLevel = 0; S.headlightOut = false; S.engineFire = false;
  S.slowMeter = 100; S.extinguisher = 2; status();
  say("Debug: repaired, tank full, slow-mo refilled.", true);
});
$("dbgGod").addEventListener("click", function(){
  DBG.god = !DBG.god;
  this.textContent = "God / no damage: " + (DBG.god ? "On" : "Off");
  this.setAttribute("aria-pressed", String(DBG.god)); status();
});
$("dbgLevelSet").addEventListener("click", function(){
  var lv = parseInt($("dbgLevel").value, 10), xp = parseInt($("dbgXp").value, 10);
  if (isFinite(lv)) S.level = Math.min(99, Math.max(1, lv));
  if (isFinite(xp)) S.xp = Math.max(0, xp);
  status(); say("Debug: level " + S.level + ", " + S.xp + " XP.", true);
});

/* world */
function slider(id, out, fmt, apply){
  var inp = $(id);
  inp.addEventListener("input", function(){
    var v = +inp.value; $(out).textContent = fmt(v); apply(v); status();
  });
}
slider("dbgTraffic","dbgTrafficOut",function(v){ return (v/100).toFixed(1) + "×"; },
  function(v){ DBG.traffic = v/100; });
slider("dbgTime","dbgTimeOut",function(v){ return (v/100).toFixed(2) + "×"; },
  function(v){ DBG.timeScale = v/100; });
slider("dbgFov","dbgFovOut",function(v){ return (v >= 0 ? "+" : "") + v + "°"; },
  function(v){ DBG.fov = v; });
slider("dbgGrip","dbgGripOut",function(v){ return (v/100).toFixed(2) + "×"; },
  function(v){ DBG.grip = v/100; });
slider("dbgPower","dbgPowerOut",function(v){ return (v/100).toFixed(2) + "×"; },
  function(v){ DBG.power = v/100; });
slider("dbgBrake","dbgBrakeOut",function(v){ return (v/100).toFixed(2) + "×"; },
  function(v){ DBG.brake = v/100; });
$("dbgSpawnTraffic").addEventListener("click", function(){
  for (var i = 0; i < 14; i++) spawnTraffic(55 + i * 19);
  status();
});
$("dbgClearTraffic").addEventListener("click", function(){ S.traffic.length = 0; status(); });
(function(){
  var src = $("condSelect"), dst = $("dbgCond");
  if (src && dst){
    for (var i = 0; i < src.options.length; i++){
      var o = document.createElement("option");
      o.value = src.options[i].value; o.textContent = src.options[i].textContent;
      dst.appendChild(o);
    }
    dst.value = src.value;
    dst.addEventListener("change", function(){
      src.value = dst.value;
      src.dispatchEvent(new Event("change", { bubbles:true }));
      status();
    });
  }
})();
$("dbgSlow").addEventListener("click", function(){
  S.slowMo = !S.slowMo; S.slowMeter = 100;
  this.textContent = "Slow-mo: " + (S.slowMo ? "On" : "Off");
  this.setAttribute("aria-pressed", String(S.slowMo));
  var b = $("slowBtn"); if (b) b.setAttribute("aria-pressed", String(S.slowMo));
});

/* display */
var fpsOn = false, fpsFrames = 0, fpsLast = performance.now();
window.__dbgFpsTick = function(now){
  if (!fpsOn) return;
  fpsFrames++;
  if (now - fpsLast >= 500){
    $("dbgFpsBox").textContent = Math.round(fpsFrames * 1000 / (now - fpsLast)) + " FPS";
    fpsFrames = 0; fpsLast = now;
  }
};
$("dbgFps").addEventListener("click", function(){
  fpsOn = !fpsOn; fpsFrames = 0; fpsLast = performance.now();
  $("dbgFpsBox").hidden = !fpsOn;
  this.textContent = "FPS counter: " + (fpsOn ? "On" : "Off");
  this.setAttribute("aria-pressed", String(fpsOn));
});
var clutchDbgOn = false;
function clutchDbgText(){
  var ptr = ["clutch","brake","gas"].map(function(n){
    return n + (sliderState[n].pointer !== null ? ":finger" :
      sliderState[n].value !== null ? ":held" : ":—"); }).join(" ");
  return "rpm " + Math.round(S.rpm) + " gear " + effGear() +
    (S.pendingGear !== null ? "→" + S.pendingGear : "") +
    " spd " + (S.speed*3.6).toFixed(1) + "km/h\n" +
    "clutch pedal " + Math.round(S.clutchPedal*100) + "% engage " +
    Math.round((S.engagement||0)*100) + "% slip " + Math.round(S.slipRpm||0) + "rpm\n" +
    "clutch torque " + Math.round(S.clutchTorque||0) + "Nm thr " +
    Math.round(S.throttle*100) + "% brk " + Math.round(S.brake*100) +
    "% hb " + (S.handbrake ? "ON" : "off") + "\n" +
    "engine " + (S.engineOn ? "on" : S.stalled ? "STALLED" : "off") +
    " fuel " + Math.round(S.fuel) + "% temp " + Math.round(S.temp) + "°C\n" +
    ptr + (S.launchBlocker ? "\nblocker: " + S.launchBlocker : "");
}
setInterval(function(){
  if (clutchDbgOn) $("clutchDbgBox").textContent = clutchDbgText();
}, 140);
$("dbgClutch").addEventListener("click", function(){
  clutchDbgOn = !clutchDbgOn;
  $("clutchDbgBox").hidden = !clutchDbgOn;
  this.textContent = "Clutch overlay: " + (clutchDbgOn ? "On" : "Off");
  this.setAttribute("aria-pressed", String(clutchDbgOn));
});
$("dbgEdge").addEventListener("click", function(){
  var btn = $("dbgEdgeBtn");
  btn.hidden = !btn.hidden;
  this.textContent = "DEV edge button: " + (btn.hidden ? "Off" : "On");
  this.setAttribute("aria-pressed", String(!btn.hidden));
});
$("dbgReset").addEventListener("click", function(){
  if (!resetArmed){
    resetArmed = true;
    this.textContent = "Tap again — resets money, unlocks, everything";
    return;
  }
  location.reload();
});

document.querySelectorAll("[data-sndout]").forEach(function(b){
  b.addEventListener("click", function(){ initAudio(); applySpeakerMode(b.dataset.sndout); });
});
applySpeakerMode(SND_OUT);
})();
