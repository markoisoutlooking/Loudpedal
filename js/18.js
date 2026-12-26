
/* ===== Settings are remembered on this device. Whatever the player touches
   is stored by control, and replayed through the same control on the next start. ===== */
(function(){
"use strict";
var KEY = "carsim.settings.v1", $ = function(id){ return document.getElementById(id); }, mem = {}, loading = true;
var PICK = ["orient","quality","gauge","hudsize","sndout"];
var RANGE = ["uiHudScale","uiHudOpacity","uiSteerSize","sliderCurve","sndExhaust","sndTurbo","sndIntake","sndCrackle","sndRadio"];
var TOGGLE = ["uiCleanBtn","sliderSpringBtn"];
var on = function(b){ return b.getAttribute("aria-pressed") === "true"; };
function put(k, v){ if (loading) return; mem[k] = v; try{ localStorage.setItem(KEY, JSON.stringify(mem)); }catch(e){} }
try{ mem = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; }catch(e){}
var speak = window.say; try{ say = function(){}; }catch(e){}      /* restoring is silent */
PICK.forEach(function(k){
  var all = document.querySelectorAll("[data-" + k + "]");
  if (typeof mem[k] === "string"){ if (k === "sndout"){ if (mem[k] === "headphones" || mem[k] === "speaker") applySpeakerMode(mem[k]); }
    else for (var i = 0; i < all.length; i++) if (all[i].dataset[k] === mem[k]){ all[i].click(); break; } }
  all.forEach(function(b){ b.addEventListener("click", function(){ put(k, b.dataset[k]); }); });
});
RANGE.forEach(function(id){
  var r = $(id); if (!r) return;
  if (isFinite(mem[id]) && mem[id] !== null && String(mem[id]) !== r.value){ r.value = mem[id]; r.dispatchEvent(new Event("input", { bubbles:true })); }
  r.addEventListener("input", function(){ put(id, +r.value); });
});
TOGGLE.forEach(function(id){
  var b = $(id); if (!b) return;
  if (typeof mem[id] === "boolean" && on(b) !== mem[id]) b.click();
  b.addEventListener("click", function(){ put(id, on(b)); });
});
try{ say = speak; }catch(e){}
/* these live in the main save, which loads after their buttons were first painted */
__ui.syncOptions();
[["drivemode", S.driveMode], ["drivetrain", S.drivetrain], ["backfire", S.backfireMode], ["exhaust", S.exhaustType]].forEach(function(p){
  document.querySelectorAll("[data-" + p[0] + "]").forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset[p[0]] === p[1])); }); });
loading = false;
})();
