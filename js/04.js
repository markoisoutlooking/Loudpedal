
/* ===== Exhaust + mobile interface (thumb zones, clean
   screen, HUD fit, steering choice, layout editor). Session only. ===== */
(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
var root = document.documentElement;

/* ---- exhaust picker ---- */
function syncExhaust(){
  document.querySelectorAll("[data-exhaust]").forEach(function(b){
    b.setAttribute("aria-pressed", String(b.dataset.exhaust === S.exhaustType)); });
}
function setExhaust(v){
  S.exhaustType = v;
  SND.straight = v === "straight";
  syncExhaust();
  try{ say("Exhaust: " + (v === "straight" ? "straight-pipe — loud, rough, pops hard."
        : v === "sport" ? "sport — opens up under load." : v === "titanium" ? "titanium — bright and sharp." : "stock — quiet, few pops.")); }catch(e){}
}
document.querySelectorAll("[data-exhaust]").forEach(function(b){
  b.addEventListener("click", function(){ try{ initAudio(); }catch(e){} setExhaust(b.dataset.exhaust); });
});
/* keep picker honest if garage / sound drawer changed it */
setInterval(syncExhaust, 900);
syncExhaust();

/* ---- backfire mode picker ---- */
function syncBackfire(){
  document.querySelectorAll("[data-backfire]").forEach(function(b){
    b.setAttribute("aria-pressed", String(b.dataset.backfire === (S.backfireMode || "realistic"))); });
}
document.querySelectorAll("[data-backfire]").forEach(function(b){
  b.addEventListener("click", function(){
    try{ initAudio(); }catch(e){}
    S.backfireMode = b.dataset.backfire;
    syncBackfire();
    try{ say("Backfire: " + (S.backfireMode === "off" ? "off."
      : S.backfireMode === "aggressive" ? "aggressive — hot exhaust, big clusters."
      : "realistic — earned on lift-off and downshifts.")); }catch(e){}
  });
});
syncBackfire();

/* ---- drive mode + drivetrain pickers ---- */
function syncDrivePickers(){
  document.querySelectorAll("[data-drivemode]").forEach(function(b){
    b.setAttribute("aria-pressed", String(b.dataset.drivemode === (S.driveMode || "sport"))); });
  document.querySelectorAll("[data-drivetrain]").forEach(function(b){
    b.setAttribute("aria-pressed", String(b.dataset.drivetrain === (S.drivetrain || "rwd"))); });
}
document.querySelectorAll("[data-drivemode]").forEach(function(b){
  b.addEventListener("click", function(){
    S.driveMode = b.dataset.drivemode; syncDrivePickers();
    try{ say("Drive mode: " + (S.driveMode === "eco" ? "Eco — soft throttle, sips fuel."
      : S.driveMode === "track" ? "Track — full attack, anti-lag allowed."
      : "Sport — the normal map.")); }catch(e){}
  });
});
document.querySelectorAll("[data-drivetrain]").forEach(function(b){
  b.addEventListener("click", function(){
    S.drivetrain = b.dataset.drivetrain; syncDrivePickers();
    try{ say("Drivetrain: " + S.drivetrain.toUpperCase() + "."); }catch(e){}
  });
});
syncDrivePickers();

/* ---- clean drive screen ---- */
document.body.classList.add("clean-drive");
if ($("uiCleanBtn")) $("uiCleanBtn").addEventListener("click", function(){
  var on = document.body.classList.toggle("clean-drive");
  this.textContent = on ? "On" : "Off";
  this.setAttribute("aria-pressed", String(on));
});

/* top bar auto-hides while driving; tap the ··· pill to bring it back */
var hudTouchAt = Date.now();
function hudWake(){ hudTouchAt = Date.now(); document.body.classList.remove("hud-idle"); }
if ($("uiHudReveal")) $("uiHudReveal").addEventListener("click", hudWake);
["uiMenuBtn","uiCameraBtn","uiAbBtn","uiSoundBtn"].forEach(function(id){
  var b = $(id); if (b) b.addEventListener("click", hudWake);
});
if ($("uiDrive")) $("uiDrive").addEventListener("click", hudWake);
setInterval(function(){
  var drivingNow = !document.body.classList.contains("ui-home") &&
    !document.querySelector(".ui-overlay.open") &&
    !document.body.classList.contains("layout-edit");
  if (drivingNow && document.body.classList.contains("clean-drive") &&
      Date.now() - hudTouchAt > 4000)
    document.body.classList.add("hud-idle");
  else if (!drivingNow) hudTouchAt = Date.now();
}, 600);

/* ---- HUD size + opacity sliders ---- */
function bindSlider(id, out, apply){
  var inp = $(id); if (!inp) return;
  inp.addEventListener("input", function(){
    $(out).textContent = inp.value + "%";
    apply(+inp.value / 100);
  });
}
bindSlider("uiHudScale", "uiHudScaleOut", function(v){
  root.style.setProperty("--hud-scale", v); });
bindSlider("uiHudOpacity", "uiHudOpacityOut", function(v){
  root.style.setProperty("--hud-opacity", v); });
bindSlider("uiSteerSize", "uiSteerSizeOut", function(v){
  root.style.setProperty("--steer-scale", v); });

/* ---- steering choice: arrows (default) / tilt ---- */
var steerMode = "arrows";
function syncSteerMode(){
  document.querySelectorAll("[data-steermode]").forEach(function(b){
    b.setAttribute("aria-pressed", String(b.dataset.steermode === steerMode)); });
  document.body.classList.toggle("steer-tilt", steerMode === "tilt");
  document.body.classList.toggle("steer-arrows", steerMode === "arrows");
}
function setSteerMode(mode){
  if (mode !== "tilt") mode = "arrows";
  steerMode = mode;
  S.steerBtn = 0;
  if (mode === "tilt"){
    syncSteerMode();
    (async function(){
      try{
        if (typeof DeviceOrientationEvent !== "undefined" &&
            typeof DeviceOrientationEvent.requestPermission === "function"){
          var res = await DeviceOrientationEvent.requestPermission();
          if (res !== "granted") throw new Error("denied");
        }
        S.tiltSteer = 0; S.tiltOn = true;
        try{ say("Tilt steering on — hold the phone how you like, then tilt to steer."); }catch(e){}
      }catch(e){
        S.tiltOn = false; S.tiltSteer = 0;
        steerMode = "arrows"; syncSteerMode();
        try{ say("Tilt not available — arrows back on."); }catch(e2){}
      }
    })();
  } else {
    try{ S.tiltOn = false; S.tiltSteer = 0; }catch(e){}
    syncSteerMode();
    try{ say("Arrow steering — hold ◀ ▶."); }catch(e){}
  }
}
document.querySelectorAll("[data-steermode]").forEach(function(b){
  b.addEventListener("click", function(){ setSteerMode(b.dataset.steermode); });
});
syncSteerMode();

/* ---- button layout editor: drag groups, saved on this device ---- */
var layout = { steer:[0,0], pedals:[0,0], shifter:[0,0] }, LAYKEY = "carsim.layout.v1";
try{ var lay = JSON.parse(localStorage.getItem(LAYKEY) || "{}"); Object.keys(layout).forEach(function(k){ if (Array.isArray(lay[k]) && lay[k].every(isFinite)) layout[k] = lay[k].slice(0, 2); }); }catch(e){}
function groupEls(){
  return {
    steer: [$("steerLeft"), $("steerRight"), $("signalPad")],
    pedals: [document.querySelector(".pedals-card"), $("pedalClutch")],
    shifter: [document.querySelector(".shifter")]
  };
}
function applyLayout(){
  var g = groupEls();
  Object.keys(layout).forEach(function(k){
    g[k].forEach(function(el){
      if (el) el.style.translate = layout[k][0] + "px " + layout[k][1] + "px";
    });
  });
}
applyLayout();
function enterLayout(){
  ["uiSettings","uiPause"].forEach(function(id){
    var el = $(id); if (el) el.classList.remove("open"); });
  if (document.body.classList.contains("ui-home")){
    var d = $("uiDrive"); if (d) d.click();   /* edit on the real drive screen */
  }
  setTimeout(function(){
    document.body.classList.add("layout-edit");
    try{ S.uiPaused = true; }catch(e){}
  }, 60);
}
function exitLayout(){
  document.body.classList.remove("layout-edit");
  try{ S.uiPaused = false; }catch(e){}
  try{ localStorage.setItem(LAYKEY, JSON.stringify(layout)); }catch(e){}
  try{ say("Layout saved."); }catch(e){}
}
["uiLayoutBtn"].forEach(function(id){
  var b = $(id); if (b) b.addEventListener("click", enterLayout);
});
if ($("uiLayoutDone")) $("uiLayoutDone").addEventListener("click", exitLayout);
if ($("uiLayoutReset")) $("uiLayoutReset").addEventListener("click", function(){
  layout = { steer:[0,0], pedals:[0,0], shifter:[0,0] };
  applyLayout();
});
(function(){
  var drag = null;
  function groupOf(target){
    if (!target.closest) return null;
    if (target.closest(".pedals-card") || target.closest("#pedalClutch")) return "pedals";
    if (target.closest(".shifter")) return "shifter";
    if (target.closest(".steer-btn") || target.closest("#signalPad")) return "steer";
    return null;
  }
  document.addEventListener("pointerdown", function(e){
    if (!document.body.classList.contains("layout-edit")) return;
    var g = groupOf(e.target);
    if (!g) return;
    drag = { g:g, pid:e.pointerId, x:e.clientX, y:e.clientY,
             ox:layout[g][0], oy:layout[g][1] };
    e.preventDefault(); e.stopPropagation();
  }, true);
  document.addEventListener("pointermove", function(e){
    if (!drag || e.pointerId !== drag.pid) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (document.body.classList.contains("rot")){ var t = dx; dx = dy; dy = -t; }
    layout[drag.g][0] = Math.max(-180, Math.min(180, drag.ox + dx));
    layout[drag.g][1] = Math.max(-140, Math.min(140, drag.oy + dy));
    applyLayout();
    e.preventDefault();
  }, true);
  ["pointerup","pointercancel"].forEach(function(ev){
    document.addEventListener(ev, function(e){
      if (drag && e.pointerId === drag.pid){ drag = null; e.preventDefault(); e.stopPropagation(); }
    }, true);
  });
  document.addEventListener("click", function(e){
    if (document.body.classList.contains("layout-edit") && groupOf(e.target)){
      e.preventDefault(); e.stopPropagation();
    }
  }, true);
})();
applyLayout();

/* ---------- changing, buying, selling and test driving cars. The screen for it is 96h-dealer.html ---------- */
(function(){
  window.equipBody = function(i, quiet){
    if (S.testDriveBody >= 0 && i !== S.testDriveBody) S.testDriveBody = -1;   /* picked another car: test over */
    var changed = i !== S.bodyIdx, left = S.bodyIdx;
    S.bodyIdx = i;
    if (changed){ if (!bodyOwned(left)) CARS.fresh(left); CARS.settle(); }      /* each car keeps its own damage and wear */
    S.drivetrain = BODIES[i].drive || S.drivetrain;
    var dtBtns = document.querySelectorAll("[data-drivetrain]");
    dtBtns.forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset.drivetrain === S.drivetrain)); });
    LOOKS.wear(LOOKS.lookOf(i), i);
    var sel = $("bodySelect"); if (sel) sel.value = String(i);
    if (!quiet) say(BODIES[i].name + " — " + BODIES[i].trait + ". " + S.drivetrain.toUpperCase() +
      ", " + BODIES[i].massKg.toLocaleString() + " kg, sounds like " + BODIES[i].snd.label +
      " with the " + eng().name + ". Its own engine is the " +
      (ENGINES.find(function(e){ return e.id === BODIES[i].sig; }) || eng()).name + ".");
    try{ refreshSpecs(); }catch(e){}
    try{ syncHome(); }catch(e){}
    if (window.renderShowroom) renderShowroom();
  };
  var owned = function(){ return BODIES.map(function(_, i){ return i; }).filter(bodyOwned); };
  window.CARLOT = {
    /* 60% of the price and half of the parts. The free first car is worth nothing. */
    worth:function(i){ return BODIES[i].price > 0 ? Math.round(BODIES[i].price * 0.6) + (window.__tune ? __tune.partsBack(i) : 0) : 0; },
    canSell:function(i){ return bodyOwned(i) && CARLOT.worth(i) > 0 && owned().length > 1; },
    /* your own car, also while you sit in a test car */
    mine:function(){ return bodyOwned(S.bodyIdx) ? S.bodyIdx : bodyOwned(S.testDrivePrev) ? S.testDrivePrev : owned()[0] || 0; },
    /* buy car i in a look; trade = the car you hand in, or -1 */
    buy:function(i, look, trade){
      var back = trade >= 0 && trade !== i && bodyOwned(trade) ? CARLOT.worth(trade) : 0, price = BODIES[i].price;
      if (bodyOwned(i) || S.money + back < price) return false;
      if (back) drop(trade, back);
      if (price) spendMoney(price, BODIES[i].name);
      S.ownedBodies[i] = true; S.testDriveBody = -1; clearTimeout(S._testTimer); if (look) S.carCustom[i] = Object.assign({}, look);
      CARS.fresh(i); if (S.bodyIdx === i) CARS.settle();
      equipBody(i, true); if (back) CARS.fresh(trade); chirp(2);
      say(BODIES[i].name + " is yours. Balance " + fmtMoney(S.money) + "."); if (window.__saveGame) __saveGame(); return true;
    },
    sell:function(i){
      if (!CARLOT.canSell(i)) return 0; var val = CARLOT.worth(i); drop(i, val);
      if (S.bodyIdx === i) equipBody(owned()[0], true); CARS.fresh(i);
      say("Sold the " + BODIES[i].name + " for " + fmtMoney(val) + ". Cash " + fmtMoney(S.money) + "."); if (window.__saveGame) __saveGame(); return val;
    },
    /* 30 seconds in a car you don't own; done runs when the time is up */
    test:function(i, look, done){
      if (bodyOwned(i)) return false; S.testDrivePrev = CARLOT.mine();   /* a second test still goes back to your own car */
      S.testDriveBody = i; equipBody(i, true); CARS.fresh(i); CARS.settle(); if (look) LOOKS.wear(look, i);
      S.testDriveUntil = performance.now() + 30000; clearTimeout(S._testTimer);
      S._testTimer = setTimeout(function(){ if (S.testDriveBody !== i || bodyOwned(i)) return; CARLOT.endTest(); say("Test drive over. Back in your " + BODIES[S.bodyIdx].name + "."); if (done) done(i); }, 30500);
      return true;
    },
    endTest:function(){ clearTimeout(S._testTimer); if (S.testDriveBody >= 0){ var back = CARLOT.mine(); S.testDriveBody = -1; equipBody(back, true); } },
    hear:function(i){ try{ initAudio(); }catch(e){} S.hearEng = null; S.hearBodyIdx = i; S.hearRevAt = performance.now(); }
  };
  function drop(i, val){ [S.ownedBodies, S.carTune, S.carCustom].forEach(function(o){ if (o) delete o[i]; }); S.money += val; refreshMoneyUI(); }
})();
})();
