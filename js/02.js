
/* ================= UI shell: home / modes / settings / pause / learn ================= */
(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
var overlays = ["uiAuction","uiHome","uiModes","uiLearn","uiSettings","uiPause","uiResults","uiDebug","uiCareer","uiCareerEnd","uiMyGarage","uiGarage","uiWorkshop","uiStore","uiYard","uiDealer","uiBank","uiGas","uiBiz","uiCrews","uiCheck"];
var driving = false, counting = false, coachOn = false;
document.body.classList.add("ui-home");
try{ S.uiPaused = true; }catch(e){}

function setPaused(v){ try{ S.uiPaused = !!v; }catch(e){} }
function anyOverlay(){ return overlays.some(function(id){ return $(id) && $(id).classList.contains("open"); }); }
function open(id){ $(id).classList.add("open"); setPaused(true); syncLabels(); }
function close(id){
  $(id).classList.remove("open");
  if (!anyOverlay() && driving && !counting) setPaused(false);
  if (id === "uiHome") document.body.classList.remove("ui-home");
}
function closeAll(){ overlays.forEach(function(id){ if ($(id)) $(id).classList.remove("open"); }); }
function goHome(){
  if (S.replayActive) exitReplay();
  if (S.photoMode) togglePhoto();
  closeAll(); driving = false; coachOn = false; $("uiCoach").classList.remove("open");
  document.body.classList.add("ui-home"); $("uiHome").classList.add("open");
  if (typeof applyOrient === "function") applyOrient(false);
  setPaused(true); syncHome();
}
function startDriving(withCountdown){
  closeAll(); document.body.classList.remove("ui-home"); driving = true;
  if (typeof applyOrient === "function") applyOrient(false);
  try{
    initAudio();
    if (!S.engineOn && !S.cranking && !eng().electric && !(window.__engine && __engine.byHand())) proxy("startBtn");
  }catch(e){}
  if (withCountdown) countdown(); else setPaused(false);
}
function countdown(){
  if (counting) return; counting = true; setPaused(true);
  var box = $("uiCountdown"), num = $("uiCountdownNum"), n = 3;
  box.classList.add("open"); num.textContent = n;
  var iv = setInterval(function(){
    n--;
    if (n > 0){ num.textContent = n; return; }
    if (n === 0){ num.textContent = "GO"; return; }
    clearInterval(iv); box.classList.remove("open"); counting = false;
    if (driving && !anyOverlay()) setPaused(false);
  }, 550);
}
function proxy(id){ var el = $(id); if (el) el.click(); }

/* move existing pickers/cards into the new shell (listeners ride along) */
var enginePicker = $("enginePicker");
if (enginePicker) $("uiEngineSlot").appendChild(enginePicker);
var specs = document.querySelector(".card.specs");
var garageTab = $("tab-garage");
if (specs && garageTab) garageTab.appendChild(specs);
var how = document.querySelector('section[aria-label="How to drive"]');
if (how){ how.style.display = "block"; how.classList.remove("card");
  $("uiHowSlot").appendChild(how); }
/* plain-language drawer tabs */
document.querySelectorAll(".drawer .tabs button").forEach(function(b){
  var t = b.textContent.trim();
  var map = { "Garage":"Car", "License":"Licenses" };
  if (map[t]) b.textContent = map[t];
});

window.__ui = { start:startDriving, home:goHome, open:open, close:close, sync:function(){ syncHome(); } };
/* ---------- modes ---------- */
var MODE_DESC = {
  drive:"Traffic to dodge, no rules", city:"Streets, lights, parked cars",
  weave:"Fast highway, tight gaps", drag:"Quarter mile, tree + ghost",
  topspeed:"How fast can it go?", drift:"Slide for points",
  hill:"Climb the grade", tunnel:"Echo in the tunnel",
  police:"Outrun the police", delivery:"Drop-offs against the clock",
  parking:"Fit it in the box", freeroam:"Jumps and open space",
  dyno:"Power run, live curve", rushhour:"Heavy traffic everywhere",
  highway:"4 lanes and exits", mountain:"Hairpins and views",
  coast:"Ocean road and palms", desert:"Mesas, cactus, heat",
  runway:"Airport drag strip",
  stunt:"Big ramps, big air", meet:"Rev battle at the meet",
  mechanic:"Work on the car", offroad:"Dirt, mud, sliding",
  rally:"Co-driver calls the corners", autocross:"Weave the cones",
  airace:"Race 3 rivals", championship:"3 rounds, one winner",
  tandem:"Drift with a partner", touge:"Mountain duel",
  pinkslip:"Drag for cash", taxi:"Pick up, drop off, get paid",
  ambulance:"Lights, siren, hurry", fire:"Get to the fire, spray it",
  monster:"Crush cars, huge tires", train:"Beat the crossing",
  drawbridge:"Jump the gap"
};
var MODE_GROUPS = [
  ["Start here", ["drive","city","weave"]],
  ["Places", ["rushhour","highway","mountain","coast","desert","freeroam","offroad","rally","tunnel","runway","stunt","meet"]],
  ["Races & jobs", ["drag","topspeed","drift","airace","championship","autocross","tandem","touge","pinkslip","police","taxi","delivery","ambulance","fire","parking","hill","monster","train","drawbridge","dyno"]]
];
function modeName(v){
  var sel = $("modeSelect"); if (!sel) return v;
  for (var i=0;i<sel.options.length;i++)
    if (sel.options[i].value === v) return sel.options[i].textContent.split("·")[0].trim();
  return v;
}
function setMode(v){
  var sel = $("modeSelect"); if (!sel) return;
  sel.value = v; sel.dispatchEvent(new Event("change", { bubbles:true }));
  syncHome();
}
function modeCard(v){
  var b = document.createElement("button");
  b.className = "ui-mode-card"; b.dataset.mode = v;
  b.setAttribute("aria-pressed", String($("modeSelect") && $("modeSelect").value === v));
  b.innerHTML = "<b></b><span></span>";
  b.querySelector("b").textContent = modeName(v);
  b.querySelector("span").textContent = MODE_DESC[v] || "";
  b.addEventListener("click", function(){ setMode(v); });
  return b;
}
["weave","drive","city"].forEach(function(v){ $("uiModeTop3").appendChild(modeCard(v)); });
MODE_GROUPS.forEach(function(g){
  var h = document.createElement("h3"); h.textContent = g[0];
  var grid = document.createElement("div"); grid.className = "ui-mode-grid";
  g[1].forEach(function(v){ grid.appendChild(modeCard(v)); });
  $("uiModeGroups").appendChild(h); $("uiModeGroups").appendChild(grid);
});
$("uiModeSearch").addEventListener("input", function(){
  var q = this.value.trim().toLowerCase(), any = false;
  document.querySelectorAll("#uiModeGroups .ui-mode-card").forEach(function(c){
    var hit = !q || c.textContent.toLowerCase().indexOf(q) >= 0;
    c.style.display = hit ? "" : "none"; if (hit) any = true;
  });
  document.querySelectorAll("#uiModeGroups h3").forEach(function(h){
    var grid = h.nextElementSibling, vis = false;
    grid.querySelectorAll(".ui-mode-card").forEach(function(c){
      if (c.style.display !== "none") vis = true; });
    h.style.display = vis ? "" : "none"; grid.style.display = vis ? "" : "none";
  });
  $("uiModeEmpty").hidden = any;
});

/* ---------- conditions chips ---------- */
function buildCondChips(slot){
  var sel = $("condSelect"); if (!sel || !slot) return;
  for (var i=0;i<sel.options.length;i++){
    (function(opt){
      var b = document.createElement("button");
      b.textContent = opt.textContent.split("·")[0].trim();
      b.dataset.cond = opt.value;
      b.setAttribute("aria-pressed", String(sel.value === opt.value));
      b.addEventListener("click", function(){
        sel.value = opt.value;
        sel.dispatchEvent(new Event("change", { bubbles:true }));
        syncHome();
      });
      slot.appendChild(b);
    })(sel.options[i]);
  }
}
buildCondChips($("uiCondChips")); buildCondChips($("uiCondChips2"));
buildSeasonChips($("uiSeasonChips2"));
/* the start screen has room for one season button: each tap goes to the next season */
(function(){
  var b = document.createElement("button"); b.id = "uiSeasonNext";
  b.addEventListener("click", function(){ setSeason(SEASONS[(SEASONS.indexOf(S.season) + 1) % 4]); });
  $("uiCondChips").insertBefore(b, $("uiCondChips").firstChild); syncSeason();
})();

/* ---------- car carousel + paint ---------- */
var BODY_TRAIT = { coupe:"Balanced and easy", hatch:"Small and nimble", muscle:"Big V8 energy",
  supercar:"Low, wide, fast", pickup:"Truck bed, tall ride", jdm:"Light and revvy",
  police:"Interceptor spec", truck:"Huge and heavy", lowrider:"Low and slow",
  monster:"Giant tires, crushes cars", suv:"Tall and roomy", van:"Big box, big space",
    sedan:"Long, low, smooth", wagon:"Long roof, rails", crossover:"Tall hatch stance",
    minivan:"Sliding door, big glass", taxi:"Checker band, roof sign" };
function stepBody(dir){
  var owned = [];
  BODIES.forEach(function(b, i){ if (bodyOwned(i)) owned.push(i); });
  if (!owned.length) return;
  var at = owned.indexOf(S.bodyIdx);
  var next = owned[((at + dir) % owned.length + owned.length) % owned.length];
  if (window.equipBody) equipBody(next);
  syncHome();
}
$("uiBodyPrev").addEventListener("click", function(){ stepBody(-1); });
$("uiBodyNext").addEventListener("click", function(){ stepBody(1); });
try{
  PAINTS.forEach(function(p, i){
    var b = document.createElement("button");
    b.style.background = p[1]; b.title = p[0];
    b.setAttribute("aria-label", "Paint " + p[0]);
    b.dataset.paintDot = i;
    b.addEventListener("click", function(){
      LOOKS.set({ paint:p[1] });
      setTimeout(syncHome, 60);
    });
    $("uiPaintDots").appendChild(b);
  });
}catch(e){}

/* ---------- home sync ---------- */
function fmtCash(){ try{ return "$" + Math.round(S.money).toLocaleString("en-US"); }
  catch(e){ return $("chipMoney") ? $("chipMoney").textContent : "$3,000"; } }
function syncHome(){
  var sel = $("modeSelect"), cond = $("condSelect");
  if (sel && cond)
    $("uiDriveSub").textContent = modeName(sel.value) + " · " +
      cond.options[cond.selectedIndex].textContent.split("·")[0].trim();
  document.querySelectorAll(".ui-mode-card").forEach(function(c){
    c.setAttribute("aria-pressed", String(sel && c.dataset.mode === sel.value)); });
  document.querySelectorAll("[data-cond]").forEach(function(c){
    c.setAttribute("aria-pressed", String(cond && c.dataset.cond === cond.value)); });
  syncSeason();
  try{
    var body = BODIES[S.bodyIdx];
    $("uiBodyName").textContent = body.name;
    $("uiBodyTrait").textContent = (BRANDS[body.brand] ? BRANDS[body.brand].name + ". " : "") + (body.trait || BODY_TRAIT[body.style] || "");
    document.querySelectorAll("[data-paint-dot]").forEach(function(d){
      d.setAttribute("aria-pressed", String(PAINTS[d.dataset.paintDot][1] === S.look.paint)); });
    $("uiManualBtn").setAttribute("aria-pressed", String(!S.auto));
    $("uiAutoBtn").setAttribute("aria-pressed", String(!!S.auto));
  }catch(e){}
  var sn = $("specName"), ss = $("specSub");
  if (sn && ss) $("uiEngineSummary").textContent =
    sn.textContent + (ss.textContent && ss.textContent !== "—" ? " — " + ss.textContent : "");
  $("uiHomeCash").textContent = fmtCash();
  $("uiMoney").textContent = fmtCash();
}
function syncLabels(){
  document.querySelectorAll("[data-proxy]").forEach(function(b){
    var t = $(b.dataset.proxy); if (!t) return;
    var txt = t.textContent.trim();
    if (b.closest("#uiSettings")){
      if (/^Launch:/.test(txt)) txt = txt.replace("Launch: ","");
      if (/^Camera:/.test(txt)) txt = txt.replace("Camera: ","");
      if (txt === "Tilt steer") txt = t.getAttribute("aria-pressed") === "true" ? "On" : "Off";
      if (/^Pad:/.test(txt)) txt = txt.replace("Pad: ","");
      if (txt === "Heel-toe assist") txt = t.getAttribute("aria-pressed") === "true" ? "On" : "Off";
      if (/^Sound (on|off)$/.test(txt)) txt = txt.replace("Sound ","");
      b.textContent = txt;
    }
    b.setAttribute("aria-pressed", t.getAttribute("aria-pressed") || "false");
  });
  try{
    $("uiSetGearbox").textContent = window.__box && __box.label ? __box.label() : S.auto ? "Automatic" : "Manual";
    $("uiSetUnits").textContent = $("speedUnit") ? $("speedUnit").textContent : "MPH";
    var cond = $("condSelect");
    if (cond) $("uiSetCond").textContent =
      cond.options[cond.selectedIndex].textContent.split("·")[0].trim();
    /* sound icon is drawn in 95-interface */;
  }catch(e){}
  syncHome();
}

/* Confirm before a pause-menu action takes the player away from the road. */
var leaveDialog = $("uiLeaveConfirm"), leaveAction = null, leaving = false;
var leaveChoices = {
  pGarage:["Head to the garage?", "You'll leave the driving screen to visit your garage.", "Go to garage"],
  pCheck:["Check your car?", "You'll leave the driving screen to look under the hood, scan for faults and check the book.", "Car check"],
  uiPauseGarage:["Head to the garage?", "You'll leave the driving screen to visit your garage.", "Go to garage"],
  uiPauseCustom:["Customize your car?", "You'll leave the driving screen to customize your car.", "Customize"],
  pPlaces:["Choose another place?", "You'll leave the driving screen to choose where to go next.", "Choose a place"],
  uiPauseModes:["Choose another place?", "You'll leave the driving screen to choose where to go next.", "Choose a place"],
  pSettings:["Open settings?", "Your drive is paused while you adjust your settings.", "Open settings"],
  uiPauseSettings:["Open settings?", "Your drive is paused while you adjust your settings.", "Open settings"],
  uiPauseLearn:["Open driving lessons?", "You'll leave the driving screen to view the lessons.", "Open lessons"],
  pHome:["Return home?", "You'll leave the current drive and return to the main menu.", "Go home"],
  uiPauseHome:["Return home?", "You'll leave the current drive and return to the main menu.", "Go home"],
  pRestart:["Restart this run?", "Your current run will start over.", "Restart"],
  uiPauseRestart:["Restart this run?", "Your current run will start over.", "Restart"],
  uiPauseResults:["End this run?", "You'll leave the driving screen and see your results.", "See results"],
  pPhoto:["Open photo mode?", "You'll leave the driving controls to take a photo.", "Open photo mode"],
  uiPausePhoto:["Open photo mode?", "You'll leave the driving controls to take a photo.", "Open photo mode"],
  pReplay:["Watch a replay?", "You'll switch from driving to a replay if one is available.", "Watch replay"],
  uiPauseReplay:["Watch a replay?", "You'll switch from driving to a replay if one is available.", "Watch replay"]
};
document.addEventListener("click", function(e){
  if (leaving || !$("uiPause").classList.contains("open")) return;
  var button = e.target.closest && e.target.closest("button"), choice = button && leaveChoices[button.id];
  if (!choice || !$("uiPause").contains(button)) return;
  /* Only ask when a run is actually on the road: driving, not at home,
     and the pause menu is the only screen open. In the shop, garage,
     Places or any other menu, go straight there — and don't leave the
     pause menu stacked open behind the destination. */
  var onRoad = driving && !document.body.classList.contains("ui-home") &&
    !leaveDialog.open &&
    !($("drawer") && $("drawer").classList.contains("open")) &&
    !overlays.some(function(id){ return id !== "uiPause" && $(id) && $(id).classList.contains("open"); });
  if (!onRoad){ $("uiPause").classList.remove("open"); return; }
  e.preventDefault(); e.stopImmediatePropagation();
  leaveAction = button;
  $("uiLeaveTitle").textContent = choice[0];
  $("uiLeaveMessage").textContent = choice[1];
  $("uiLeaveContinue").textContent = choice[2];
  leaveDialog.showModal();
}, true);
document.addEventListener("keydown", function(e){ if (leaveDialog.open) e.stopPropagation(); }, true);
leaveDialog.addEventListener("close", function(){ leaveAction = null; });
$("uiLeaveCancel").addEventListener("click", function(){ leaveDialog.close(); });
/* Destinations that take you off the road for good. "Go" must end the
   run first (the same leave as Home: parked, saved, driving off),
   then open the destination over the home screen. Opening it over a
   live run left the road running underneath, so closing the garage
   dumped you straight back into driving. Settings, Restart, Photo,
   Replay and Results stay with the run, and Home ends it itself. */
var leaveRoad = { pGarage:1, uiPauseGarage:1, pCheck:1, uiPauseCustom:1,
  pPlaces:1, uiPauseModes:1, uiPauseLearn:1 };
$("uiLeaveContinue").addEventListener("click", function(){
  var action = leaveAction;
  leaveDialog.close();
  if (!action || !action.isConnected) return;
  $("uiPause").classList.remove("open"); /* never linger behind garage/shop/etc. */
  leaving = true;
  try{
    if (leaveRoad[action.id]){
      if (window.__ui && __ui.home) __ui.home(); else goHome();
    }
    action.click();
  } finally{ leaving = false; }
});

/* ---------- wiring ---------- */
$("uiDrive").addEventListener("click", function(){ startDriving(false); });
$("uiModesDrive").addEventListener("click", function(){ startDriving(false); });
$("uiMoreModesBtn").addEventListener("click", function(){ open("uiModes"); });
$("uiLearnBtn").addEventListener("click", function(){ open("uiLearn"); });
$("uiGarageBtn").addEventListener("click", function(){ openDrawer("garage"); });
$("uiShopBtn").addEventListener("click", function(){ openDrawer("shop"); });
$("uiLicenseBtn").addEventListener("click", function(){ openDrawer("license"); });
$("uiSettingsBtn").addEventListener("click", function(){ open("uiSettings"); });
$("uiPistonsBtn").addEventListener("click", function(){ openDrawer("mechanic"); });
$("uiHearBtn").addEventListener("click", function(){
  try{ initAudio(); }catch(e){}
  if (S.engBlown) return say("The engine is blown. It needs a repair first.");
  S.hearRevAt = performance.now();
});
$("uiMenuBtn").addEventListener("click", function(){ open("uiPause"); });
$("uiCameraBtn").addEventListener("click", function(){ proxy("cameraBtn"); syncLabels(); });
$("uiSoundBtn").addEventListener("click", function(){ proxy("soundBtn"); syncLabels(); });
$("uiResumeBtn").addEventListener("click", function(){
  $("uiPause").classList.remove("open"); startDriving(true);
});
$("uiPauseModes").addEventListener("click", function(){
  $("uiPause").classList.remove("open"); open("uiModes"); });
$("uiPauseGarage").addEventListener("click", function(){ openDrawer("garage"); });
$("uiPauseSettings").addEventListener("click", function(){
  $("uiPause").classList.remove("open"); open("uiSettings"); });
$("uiPauseRestart").addEventListener("click", function(){
  proxy("resetBtn"); $("uiPause").classList.remove("open"); startDriving(true); });
$("uiPauseHome").addEventListener("click", goHome);
$("uiPauseLearn").addEventListener("click", function(){
  $("uiPause").classList.remove("open"); open("uiLearn"); });
$("uiPausePhoto").addEventListener("click", function(){
  closeAll(); driving = true; document.body.classList.remove("ui-home");
  setPaused(false); proxy("photoBtn"); });
$("uiPauseReplay").addEventListener("click", function(){
  if (S.replayActive) exitReplay(); else startReplay();
  if (!S.replayActive){ this.textContent = "Drive a bit first"; var b = this; setTimeout(function(){ b.textContent = "Replay"; }, 1800); return; }
  closeAll(); driving = true; document.body.classList.remove("ui-home"); setPaused(false); });
$("uiPauseResults").addEventListener("click", showResults);
$("uiResAgain").addEventListener("click", function(){
  $("uiResults").classList.remove("open"); startDriving(true); });
$("uiResHome").addEventListener("click", goHome);
function showResults(){
  try{
    var kmh = $("speedUnit") && $("speedUnit").textContent === "KM/H";
    var top = Math.abs(S.topSpeed || 0) * (kmh ? 1.60934 : 1);   /* S.topSpeed is kept in mph */
    $("uiResSpeed").textContent = Math.round(top) + (kmh ? " km/h" : " mph");
    var dist = Math.abs(S.distance || 0);
    $("uiResDist").textContent = dist >= 1000 ?
      (dist/1000).toFixed(2) + " km" : Math.round(dist) + " m";
    $("uiResCash").textContent = "$" + Math.round(Math.max(0, (S.earned || 0) - (S.runEarnedFrom || 0))).toLocaleString("en-US");
  }catch(e){}
  $("uiPause").classList.remove("open"); open("uiResults");
}
document.querySelectorAll("[data-close]").forEach(function(el){
  el.addEventListener("click", function(){ close(el.dataset.close); syncHome(); });
});
document.querySelectorAll("[data-proxy]").forEach(function(b){
  b.addEventListener("click", function(){
    proxy(b.dataset.proxy); setTimeout(syncLabels, 60);
  });
});
$("uiSetUnits").addEventListener("click", function(){
  var kmh = $("speedUnit") && $("speedUnit").textContent === "KM/H";
  proxy(kmh ? "unitMph" : "unitKmh"); setTimeout(syncLabels, 60);
});
$("uiSetCond").addEventListener("click", function(){
  var sel = $("condSelect"); if (!sel) return;
  sel.selectedIndex = (sel.selectedIndex + 1) % sel.options.length;
  sel.dispatchEvent(new Event("change", { bubbles:true })); syncLabels();
});
$("uiSetSoundPanel").addEventListener("click", function(){ openDrawer("sound"); });
window.addEventListener("keydown", function(e){
  if (e.code === "Escape"){
    if ($("uiPause").classList.contains("open")) $("uiResumeBtn").click();
    else if (driving && !anyOverlay()) open("uiPause");
  }
});

/* ---------- practice coach ---------- */
var coachStep = 0, coachCam = "";
var COACH = [
  { what:"Push the blue CLUTCH slider all the way up.",
    done:function(){ return S.clutchPedal > 0.75; } },
  { what:"Tap 1 in the gear box. That is 1st gear.",
    done:function(){ return S.gear >= 1; } },
  { what:"Push the green GAS slider up a little. Hear the revs rise.",
    done:function(){ return S.throttle > 0.22; } },
  { what:"Ease the clutch down slowly, through the blue BITE zone. The car will roll.",
    done:function(){ return Math.abs(S.speed) > 2.5; } },
  { what:"Steer: hold the ◀ or ▶ pad.",
    done:function(){ return Math.abs(S.steer) > 0.3; } },
  { what:"Shift up: clutch up, tap 2, clutch down.",
    done:function(){ return S.gear >= 2; } },
  { what:"Slow down: push the red BRAKE slider.",
    done:function(){ return S.brake > 0.35; } },
  { what:"Tap Camera (top right) to change your view.",
    done:function(){ return S.camera !== coachCam || !!(window.DASH && DASH.clear()); } }
];
function coachShow(){
  var dots = $("uiCoachDots"); dots.innerHTML = "";
  COACH.forEach(function(_, i){
    var d = document.createElement("i");
    if (i <= coachStep) d.className = "on";
    dots.appendChild(d);
  });
  if (coachStep >= COACH.length){
    $("uiCoachStep").textContent = "Done";
    $("uiCoachWhat").textContent = "You can drive. Hit Menu any time to change place, car or settings.";
    $("uiCoachSkip").textContent = "Finish";
    return;
  }
  $("uiCoachStep").textContent = "Practice · step " + (coachStep+1) + " of " + COACH.length;
  $("uiCoachWhat").textContent = COACH[coachStep].what;
  $("uiCoachSkip").textContent = "Skip this step";
  try{ coachCam = S.camera; }catch(e){}
}
var coachBack = null;
function coachEnd(){
  if (coachBack){ var was = coachBack; coachBack = null; proxy(was.auto ? "modeAuto" : "modeManual"); setMode(was.mode); if (was.auto) requestGear(1); }   /* practice gives back your place and gearbox */
  coachOn = false; $("uiCoach").classList.remove("open");
}
$("uiPracticeBtn") && $("uiPracticeBtn").addEventListener("click", function(){
  if (!coachBack) coachBack = { auto:!!S.auto, mode:S.mode };
  proxy("modeManual");
  setMode("parking"); proxy("resetBtn");
  coachStep = 0; coachOn = true;
  startDriving(false);
  $("uiCoach").classList.add("open"); coachShow();
});
$("uiCoachSkip").addEventListener("click", function(){
  if (coachStep >= COACH.length){ coachEnd(); return; }
  coachStep++; coachShow();
});
$("uiCoachEnd").addEventListener("click", coachEnd);

/* ---------- light polling: pause with drawer, cash, coach ---------- */
setInterval(function(){
  var drawerOpen = $("drawer") && $("drawer").classList.contains("open");
  if (drawerOpen) setPaused(true);
  else if (driving && !anyOverlay() && !counting && !document.body.classList.contains("layout-edit")) setPaused(false);
  try{
    if (coachOn && coachStep < COACH.length && COACH[coachStep].done()){
      coachStep++; coachShow();
    }
  }catch(e){}
  if (!driving || $("uiHome").classList.contains("open")) syncHome();
  else $("uiMoney").textContent = fmtCash();
}, 220);

/* ---------- orientation: Horizontal / Vertical / Auto ---------- */
var orientMode = "horizontal", orientForceHome = false; /* Home stays upright until Horizontal/DRIVE is tapped */
function applyOrient(tryLock){
  var portrait = window.innerHeight > window.innerWidth;
  var onHome = document.body.classList.contains("ui-home");
  document.body.classList.toggle("rot",
    orientMode === "horizontal" && portrait && (!onHome || orientForceHome));
  document.querySelectorAll("[data-orient]").forEach(function(b){
    b.setAttribute("aria-pressed", String(b.dataset.orient === orientMode));
  });
  var note = $("uiOrientNote");
  if (note) note.textContent = orientMode === "horizontal"
    ? (portrait ? "Tap DRIVE and turn your phone sideways — driving is horizontal. Best for driving."
                : "Horizontal: landscape layout, even if your phone is upright.")
    : orientMode === "vertical"
    ? "Vertical: upright layout. Handy for menus, tight for driving."
    : "Auto: follows your phone.";
  if (tryLock && screen.orientation){
    try{
      if (orientMode === "horizontal" && screen.orientation.lock)
        screen.orientation.lock("landscape").catch(function(){});
      else if (orientMode === "vertical" && screen.orientation.lock)
        screen.orientation.lock("portrait").catch(function(){});
      else if (orientMode === "auto" && screen.orientation.unlock)
        screen.orientation.unlock();
    }catch(e){}
  }
}
document.querySelectorAll("[data-orient]").forEach(function(b){
  b.addEventListener("click", function(){
    orientMode = b.dataset.orient;
    orientForceHome = orientMode === "horizontal";
    applyOrient(true);
  });
});
window.addEventListener("resize", function(){ applyOrient(false); });
if (window.visualViewport)
  window.visualViewport.addEventListener("resize", function(){ applyOrient(false); });
window.addEventListener("orientationchange", function(){
  setTimeout(function(){ applyOrient(false); }, 60);
});
applyOrient(false);

/* ---------- handling assist / signals / temp unit ---------- */
function syncAssist(){
  document.querySelectorAll("[data-assist]").forEach(function(b){
    b.setAttribute("aria-pressed", String(b.dataset.assist === S.assist)); });
}
document.querySelectorAll("[data-assist]").forEach(function(b){
  b.addEventListener("click", function(){
    S.assist = b.dataset.assist; syncAssist();
    try{ say("Handling: " + (S.assist === "real" ? "Real — heavy wheel, mild understeer, catch slides yourself."
      : S.assist === "casual" ? "Casual — extra grip and stability help."
      : "Sport — balanced wheel and grip.")); }catch(e){}
  });
});
syncAssist();
function syncSigOpts(){
  var c = $("uiSigClickBtn"), a = $("uiSigCancelBtn"), u = $("uiTempUnitBtn");
  if (c){ c.textContent = "Click sound: " + (S.signalClick !== false ? "On" : "Off");
          c.setAttribute("aria-pressed", String(S.signalClick !== false)); }
  if (a){ a.textContent = "Auto-cancel: " + (S.signalAutoCancel !== false ? "On" : "Off");
          a.setAttribute("aria-pressed", String(S.signalAutoCancel !== false)); }
  if (u){ u.textContent = "°" + (S.tempUnit || "C");
          u.setAttribute("aria-pressed", String(S.tempUnit === "F")); }
}
if ($("uiSigClickBtn")) $("uiSigClickBtn").addEventListener("click", function(){
  S.signalClick = S.signalClick === false; syncSigOpts(); });
if ($("uiSigCancelBtn")) $("uiSigCancelBtn").addEventListener("click", function(){
  S.signalAutoCancel = S.signalAutoCancel === false; syncSigOpts(); });
if ($("uiTempUnitBtn")) $("uiTempUnitBtn").addEventListener("click", function(){
  S.tempUnit = S.tempUnit === "F" ? "C" : "F"; syncSigOpts(); });
syncSigOpts();

/* ---------- graphics quality: Sharp / Balanced / Smooth ---------- */
var qualityMode = "sharp";
var QUALITY_NOTES = {
  sharp: "Sharp: the smallest pixels and the most detail.",
  balanced: "Balanced: slightly bigger pixels. Easier on battery and heat.",
  smooth: "Smooth: the biggest pixels, for the fastest and steadiest frame rate."
};
function applyQuality(mode){
  if (!QUALITY_NOTES[mode]) mode = "sharp";
  qualityMode = mode;
  document.querySelectorAll("[data-quality]").forEach(function(b){
    b.setAttribute("aria-pressed", String(b.dataset.quality === mode));
  });
  var note = $("uiQualityNote");
  if (note) note.textContent = QUALITY_NOTES[mode];
  if (typeof PX !== "undefined") PX.coarse = { sharp:0, balanced:1, smooth:2 }[mode];
}
document.querySelectorAll("[data-quality]").forEach(function(b){
  b.addEventListener("click", function(){ applyQuality(b.dataset.quality); });
});
applyQuality("sharp");
/* view distance: Close / Normal / Wide (default) / Ultra Wide */
function applyViewDist(v){
  if (["close","normal","wide","ultra"].indexOf(v) < 0) v = "wide";
  S.viewDist = v;
  document.querySelectorAll("[data-viewdist]").forEach(function(b){
    b.setAttribute("aria-pressed", String(b.dataset.viewdist === v));
  });
}
document.querySelectorAll("[data-viewdist]").forEach(function(b){
  b.addEventListener("click", function(){ applyViewDist(b.dataset.viewdist); });
});
applyViewDist(S.viewDist || "wide");
/* traffic warning beep toggle (sign itself always shows) */
var warnBeepBtn = $("uiWarnBeepBtn");
function syncWarnBeep(){
  if (!warnBeepBtn) return;
  warnBeepBtn.textContent = S.warnBeep === false ? "Beep: Off" : "Beep: On";
  warnBeepBtn.setAttribute("aria-pressed", String(S.warnBeep !== false));
}
if (warnBeepBtn) warnBeepBtn.addEventListener("click", function(){
  S.warnBeep = S.warnBeep === false; syncWarnBeep();
});
syncWarnBeep();
document.querySelectorAll("[data-gauge]").forEach(function(b){
  b.addEventListener("click", function(){ applyGaugeStyle(b.dataset.gauge); });
});
applyGaugeStyle(S.gaugeStyle || "modern");
document.querySelectorAll("[data-hudsize]").forEach(function(b){
  b.addEventListener("click", function(){ applyHudSize(b.dataset.hudsize); });
});
/* phones default to the compact cluster; bigger screens to Normal */
applyHudSize(S.hudSize ||
  (Math.min(window.innerWidth, window.innerHeight) <= 560 ? "small" : "normal"));
syncHome(); syncLabels();
window.__ui.syncOptions = function(){ syncAssist(); syncSigOpts(); syncWarnBeep(); applyViewDist(S.viewDist); };
})();

/* ================= taps while another finger is down =================
   Phones only send "click" for a one-finger tap. With a thumb on the gas,
   every button that listens for click (Menu, Camera, signals, anything in
   the pause menu) stayed dead. This turns a second-finger tap into a click.
   Buttons that already answer on pointerdown are left alone. */
(function(){
"use strict";
var taps = {}, down = null, SEL = "button,a[href],[role=button],[data-close]";
window.addEventListener("pointerdown", function(e){ down = { el:e.target, own:e.defaultPrevented }; });
document.addEventListener("touchstart", function(e){
  for (var i = 0; i < e.changedTouches.length; i++){
    var t = e.changedTouches[i], el = t.target.closest && t.target.closest(SEL);
    var own = down && down.el === t.target && down.own;
    taps[t.identifier] = { el:own ? null : el, x:t.clientX, y:t.clientY, at:e.timeStamp, multi:false };
  }
  if (e.touches.length > 1) for (var k in taps) taps[k].multi = true;
}, true);
document.addEventListener("touchend", function(e){
  for (var i = 0; i < e.changedTouches.length; i++){
    var t = e.changedTouches[i], p = taps[t.identifier]; delete taps[t.identifier];
    if (!p || !p.multi || !p.el || p.el.disabled || !p.el.isConnected) continue;
    if (e.timeStamp - p.at > 900 || Math.abs(t.clientX - p.x) + Math.abs(t.clientY - p.y) > 24) continue;
    if (e.cancelable) e.preventDefault();       /* no second, native click */
    p.el.click();
  }
}, { capture:true, passive:false });
document.addEventListener("touchcancel", function(e){
  for (var i = 0; i < e.changedTouches.length; i++) delete taps[e.changedTouches[i].identifier]; }, true);
})();
