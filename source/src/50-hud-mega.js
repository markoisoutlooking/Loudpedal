/* ================================================================
   HUD wrapper
   ================================================================ */
const ACHIEVEMENTS = [
  ["near1",   "Threaded it",      () => S.nearMiss >= 1,                 "First near miss"],
  ["near10",  "Weave master",     () => S.nearMiss >= 10,                "10 near misses"],
  ["mph100",  "Triple digits",    () => S.topSpeed >= 100,               "100 mph"],
  ["mph150",  "Serious speed",    () => S.topSpeed >= 150,               "150 mph"],
  ["drift1k", "Sideways",         () => S.driftBest >= 1000,             "1,000-pt drift chain"],
  ["quarter", "Quarter mile",     () => { const r = rec(); return !!r.quarter; }, "Finish a quarter mile"],
  ["zero60",  "Launch artist",    () => { const r = rec(); return r.zero60 && r.zero60 < 5; }, "0-60 under 5 s"],
  ["licB",    "Licensed B",       () => S.license && S.license.B,        "Pass License B"],
  ["licS",    "Licensed S",       () => S.license && S.license.S,        "Pass License S"],
  ["clean5k", "Clean hands",      () => S.distance - (S.d0 || 0) > 5000 && S.crashes === 0, "5 km without a crash"],
  ["signal",  "Polite driver",    () => (S._sigUsed || 0) >= 5,          "Use turn signals 5 times"],
  ["rich",    "Cash up",          () => S.money >= 8000,                 "Hold $8,000"]
];
function checkAchievements(){
  if (!S.achievements) S.achievements = {};
  let changed = false;
  for (const [id, name, test, desc] of ACHIEVEMENTS){
    if (S.achievements[id]) continue;
    let ok = false;
    try{ ok = !!test(); }catch(e){}
    if (ok){
      S.achievements[id] = true; changed = true;
      say("Achievement: " + name + " — " + desc + ".", true);
      if (typeof earnMoney === "function") earnMoney(150, "achievement");
      if (typeof chirp === "function") chirp(2);
    }
  }
  const el = document.getElementById("achieveList");
  if (el && (changed || !el._filled)){
    el._filled = true;
    const got = ACHIEVEMENTS.filter(a => S.achievements[a[0]]);
    el.innerHTML = ACHIEVEMENTS.map(a =>
      (S.achievements[a[0]] ? "★ " : "☆ ") + "<b>" + a[1] + "</b> — " + a[3]).join("<br>") +
      "<br>" + got.length + "/" + ACHIEVEMENTS.length + " earned.";
  }
}
function refreshHUD(light){
  refreshHUDCore();
  if (light) return;
  const E = eng();
  putText($("statFuelKey"), E.electric ? "Battery" : "Fuel");
  putText($("statFuel"), Math.round(S.fuel) + "%");
  $("statFuelMeter").style.width = S.fuel + "%";
  $("statFuelBox").classList.toggle("warn", S.fuel < 18);
  putText($("statDamage"), Math.round(S.damage) + "%");
  $("statDamageMeter").style.width = S.damage + "%";
  $("statDamageBox").classList.toggle("warn", S.damage > 40);
  putText($("statTires"), tempText(S.tireTemp) + " · " + Math.round((1-S.tireWear)*100) + "%");
  $("statTireMeter").style.width = clamp(S.tireTemp/1.4,0,100) + "%";
  putText($("statGearbox"), Math.round((1-S.gearboxDmg)*100) + "%");
  $("statGearboxMeter").style.width = ((1-S.gearboxDmg)*100) + "%";
  putText($("statScore"), String(Math.round(S.score)));
  $("statScoreMeter").style.width = clamp((S.score % 1000)/10, 0, 100) + "%";
  const r = rec();
  let bestKey = "Best", bestVal = "—", bestPct = 0;
  if (S.mode === "drift"){ bestKey = "Drift best"; bestVal = String(Math.round(S.driftBest)); bestPct = clamp(S.driftChain/8,0,100); }
  else if (S.mode === "topspeed"){ bestKey = "Top mph"; bestVal = String(r.top || 0); bestPct = clamp(S.topSpeed/2,0,100); }
  else if (S.mode === "drag"){ bestKey = "¼ mile best"; bestVal = r.quarter ? r.quarter.toFixed(2)+"s" : "—"; bestPct = clamp(S.distance/4.02,0,100); }
  else if (S.mode === "police"){ bestKey = "Police gap"; bestVal = Math.round(S.policeGap)+"m"; bestPct = clamp(S.policeGap/1.4,0,100); }
  else if (S.mode === "delivery"){ bestKey = "To go"; bestVal = Math.round(S.deliveryLeft)+"m"; bestPct = clamp((900-S.deliveryLeft)/9,0,100); }
  else if (S.mode === "hill"){ bestKey = "Hill best"; bestVal = Math.round(S.hillBest)+"m"; bestPct = clamp(S.distance/10,0,100); }
  else { bestKey = "0–60 best"; bestVal = r.zero60 ? r.zero60.toFixed(2)+"s" : "—"; bestPct = clamp(Math.abs(S.speed)*2.237/0.6,0,100); }
  putText($("statModeKey"), bestKey);
  putText($("statMode"), bestVal);
  $("statModeMeter").style.width = bestPct + "%";

  $("chipFuel") && ($("chipFuel").hidden = S.fuel >= 18);
  $("chipDrift") && ($("chipDrift").hidden = S.driftChain < 40);
  if ($("chipDrift")) putText($("chipDrift"), "DRIFT +" + Math.round(S.driftChain));
  $("chipHydro") && ($("chipHydro").hidden = S.hydro <= 0);
  $("chipOffroad") && ($("chipOffroad").hidden = !S.offroad);
  $("policeFlash").style.opacity =
    (S.chase && S.policeGap < 30 && Math.floor(S.time*5)%2===0) ? "0.85" : "0";

  /* achievements: session milestones, announced once each */
  if (typeof checkAchievements === "function") checkAchievements();
}

/* ================================================================
   UI wiring
   ================================================================ */
function openDrawer(tab){
  $("drawer").classList.add("open");
  $("drawerBackdrop").classList.add("open");
  switchTab(tab || "garage");
}
function closeDrawer(){
  $("drawer").classList.remove("open");
  $("drawerBackdrop").classList.remove("open");
}
function switchTab(tab){
  document.querySelectorAll("[data-tab]").forEach(b =>
    b.setAttribute("aria-pressed", String(b.dataset.tab === tab)));
  ["garage","sound","records"].forEach(t => $("tab-"+t).hidden = t !== tab);
  $("drawerTitle").textContent = tab === "garage" ? "Garage" : tab === "sound" ? "Sound" : "Records";
  if (tab === "records") renderRecords();
}
function renderRecords(){
  $("recordsBody").innerHTML = ENGINES.map(e=>{
    const r = RECORDS[e.id] || {};
    return "<tr><td>" + e.short + "</td><td>" + (r.zero60 ? r.zero60.toFixed(2)+"s" : "—") +
      "</td><td>" + (r.quarter ? r.quarter.toFixed(2)+"s" : "—") +
      "</td><td>" + (r.top || "—") + "</td><td>" + (r.drift || "—") + "</td></tr>";
  }).join("");
}
function bindHold(el, on, off){
  const pointers = new Set();
  el.addEventListener("pointerdown", e=>{
    e.preventDefault(); pointers.add(e.pointerId);
    try { el.setPointerCapture(e.pointerId); } catch(err){}
    el.classList.add("held"); initAudio(); on();
  });
  ["pointerup","pointercancel","lostpointercapture"].forEach(ev =>
    el.addEventListener(ev, e=>{
      pointers.delete(e.pointerId);
      if (pointers.size === 0){ el.classList.remove("held"); off(); }
    }));
  el.addEventListener("contextmenu", e=>e.preventDefault());
}
function initExpansionUI(){
  $("modeSelect").addEventListener("change", e=>{ initAudio(); setMode(e.target.value); });
  $("condSelect").addEventListener("change", e=>{
    S.cond = e.target.value; initAudio();
    say(e.target.value === "rain" ? "Rain: slippery, watch for puddles — hydroplaning is real."
      : e.target.value === "snow" ? "Snow: everything slides. Gentle inputs."
      : e.target.value === "night" ? "Night drive — headlights on."
      : "Conditions: " + e.target.value + ".");
  });
  const cams = ["chase","seat","chasefar","cockpit","hood","roof","bumper"];
  const camNames = { chase:"Side", seat:"Driver's seat", chasefar:"Side Far", cockpit:"Dash", hood:"Close", roof:"High", bumper:"Low" };
  $("cameraBtn").addEventListener("click", ()=>{
    S.camera = cams[(cams.indexOf(S.camera)+1)%cams.length];
    document.body.classList.toggle("cam-cockpit", S.camera === "cockpit");
    $("cameraBtn").textContent = "Camera: " + camNames[S.camera];
    say("View: " + camNames[S.camera]);
  });
  $("launchBtn").addEventListener("click", ()=>{
    S.launchArmed = !S.launchArmed;
    $("launchBtn").setAttribute("aria-pressed", String(S.launchArmed));
    $("launchBtn").textContent = "Launch: " + (S.launchArmed ? "Armed" : "Off");
    say(S.launchArmed ? "Launch control armed: 1st gear, hold brake + gas, release brake."
                      : "Launch control off. Brake + gas in 1st now does a burnout.");
  });
  $("resetBtn").addEventListener("click", ()=>{ resetMode(true); });
  $("garageBtn").addEventListener("click", ()=>openDrawer("garage"));
  $("soundPanelBtn").addEventListener("click", ()=>openDrawer("sound"));
  $("recordsBtn").addEventListener("click", ()=>openDrawer("records"));
  $("drawerClose").addEventListener("click", closeDrawer);
  $("drawerBackdrop").addEventListener("click", closeDrawer);
  document.querySelectorAll("[data-tab]").forEach(b =>
    b.addEventListener("click", ()=>switchTab(b.dataset.tab)));

  /* steering buttons + drag on road */
  bindHold($("steerLeft"), ()=>{ S.steerBtn = -1; }, ()=>{ if (S.steerBtn<0) S.steerBtn = 0; });
  bindHold($("steerRight"), ()=>{ S.steerBtn = 1; }, ()=>{ if (S.steerBtn>0) S.steerBtn = 0; });
  bindHold($("stageBrake"), ()=>{ hbStageHeld = true; refreshHandbrake(); }, ()=>{ hbStageHeld = false; refreshHandbrake(); });
  bindTap($("backfireBtn"), ()=>backfire(true));
  /* no road-drag steering: the center of the screen stays clean;
     steering is buttons / tilt only */
  S.steerDrag = 0;
  road.style.touchAction = "none";

  /* tilt steering */
  let tiltZero = null;
  $("tiltBtn") && $("tiltBtn").addEventListener("click", async ()=>{
    initAudio();
    if (S.tiltOn){
      S.tiltOn = false; S.tiltSteer = 0;
      $("tiltBtn").setAttribute("aria-pressed","false");
      say("Tilt steering off — drag the road or use ◀ ▶.");
      return;
    }
    try{
      if (typeof DeviceOrientationEvent !== "undefined" &&
          typeof DeviceOrientationEvent.requestPermission === "function"){
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== "granted"){ say("Tilt permission denied — drag steering still works."); return; }
      }
    }catch(e){ say("Tilt not available here — drag steering still works."); return; }
    tiltZero = null; S.tiltOn = true;
    $("tiltBtn").setAttribute("aria-pressed","true");
    say("Tilt steering on — hold the phone how you like, then tilt to steer.");
  });
  window.addEventListener("deviceorientation", e=>{
    if (!S.tiltOn) return;
    const landscape = window.innerWidth > window.innerHeight;
    const v = landscape ? (e.beta || 0) : (e.gamma || 0);
    if (tiltZero === null) tiltZero = v;
    S.tiltSteer = clamp((v - tiltZero) / 26, -1, 1) * (landscape ? -1 : 1);
  });

  /* garage */
  $("dynoModeBtn").addEventListener("click", ()=>{ driveNow("dyno"); });

  /* sound panel */
  const sndBind = (id, out, key) => {
    $(id).addEventListener("input", e=>{
      SND[key] = +e.target.value/100;
      $(out).textContent = e.target.value + "%";
    });
  };
  sndBind("sndExhaust","sndExhaustOut","exhaust");
  sndBind("sndTurbo","sndTurboOut","turbo");
  sndBind("sndIntake","sndIntakeOut","intake");
  sndBind("sndCrackle","sndCrackleOut","crackle");
  $("antilagBtn").addEventListener("click", ()=>{
    SND.antilag = !SND.antilag; initAudio();
    $("antilagBtn").setAttribute("aria-pressed", String(SND.antilag));
    $("antilagBtn").textContent = "Anti-lag: " + (SND.antilag ? "On" : "Off");
    say(SND.antilag ? (S.driveMode === "track"
          ? "Anti-lag on — lift off at high revs for bangs and instant boost. An open exhaust shows flames."
          : "Anti-lag armed — it only fires in Track drive mode (Settings).")
                    : "Anti-lag off.");
  });
  $("radioBtn").addEventListener("click", ()=>{
    initAudio();
    if (!S.radioOn){ S.radioOn = true; }
    else {
      S.radioStation++;
      if (S.radioStation > 3){ S.radioStation = 0; S.radioOn = false; }
    }
    $("radioBtn").setAttribute("aria-pressed", String(S.radioOn));
    $("radioBtn").textContent = S.radioOn
      ? "Radio: " + ["98.7 DRIVE FM","101.1 TURBO","87.9 CHILL","104.5 BASS"][S.radioStation]
      : "Radio: Off";
  });
  $("recordsClearBtn").addEventListener("click", ()=>{
    for (const k in RECORDS) delete RECORDS[k];
    for (const k in GHOST) delete GHOST[k];
    S.driftBest = 0; S.score = 0;
    renderRecords(); say("Records cleared.");
  });

  /* extra keys */
  window.addEventListener("keydown", e=>{
    if (e.code === "KeyB") backfire(true);
    if (e.code === "KeyV") $("cameraBtn").click();
    if (e.code === "KeyL") $("launchBtn").click();
  });
}
initExpansionUI();
updateObjective(true);


/* ================================================================
   MEGA PACK — money/shop/license/mechanic, H-pattern + sequential,
   photo/replay, gamepad, assists, damage systems, modes logic.
   Session-only state (honest label in Records). Multi-touch safe:
   every control captures its own pointer.
   ================================================================ */
Object.assign(S, {
  money:3000, loan:0, insurance:false, earned:0, bills:0,
  ownedEngines:{ i4t:true, dsl:true }, 
  license:{ B:false, A:false, S:false }, licenseTest:null,
  tireSet:"street", tirePressure:32, suspStiff:0.5, suspHeight:0.5, aeroAngle:0.4,
  absOn:true, tractionOn:true, launchRpmFrac:0.52, shiftBeep:true,
  exhaustType:"sport", limiterType:"hard", gearboxType:"h", heelToe:false,
  backfireMode:"realistic", unburntFuel:0, exhaustHeat:0,
  driveMode:"sport", drivetrain:(BODIES[S.bodyIdx] && BODIES[S.bodyIdx].drive) || "rwd", achievements:{},
  ownedBodies:{0:true}, carCustom:{}, testDriveUntil:0, testDriveBody:-1,
  spoilerType:"wing",
  clutchWear:0, clutchTemp:40, brakeTemp:40, oilLevel:1, oilPressure:0, voltage:12.6,
  battery:12.6, chargeTemp:32, plugFoul:0, valveFloat:0, vtecOn:false,
  turboSize:1, intercooler:false, methOn:false, methTank:100, e85:false,
  tuneTiming:0, tuneMix:100, dynoBoostF:1, weightStage:0,
  signal:0, hazard:false, cruiseOn:false, cruiseSpeed:0, laneAssist:true,
  gaugeStyle:"modern", hudSize:null, seatHeight:0.5, mirrorAdjust:0.5, wheelStyle:"sport",
  knobStyle:"ball", pedalStyle:"rubber", harness:false, rollCage:false,
  convertible:true, topDown:false, 
  hydraulicsOn:true, locked:false, alarmOn:false,
  dirtLevel:0, flatTire:false, spikeDamage:0, headlightOut:false, coolantLow:false,
  odometer:0, trip:0, boostPeak:0, gForce:0, sweepUntil:performance.now()+950,
  photoMode:false, photoAngle:"chase", replayActive:false, replayAngle:"chase",
  slowMo:false, slowMeter:100, padSteer:0, padGas:0, padBrake:0, padClutch:0,
  roll:0, yawVel:0, latAccel:0, understeer:false, flip:0, flipVel:0, airTime:0,
  season:"summer", visorDown:false, wipersOn:true, handsOn:true,
  shiftMsgUntil:0, shiftMsg:"", tcFlashUntil:0, absFlashUntil:0, laneBeepAt:-9,
  contextAction:null, contextLabel:"", heat:1, policeHeat:1,
  meetScore:0, meetRound:0, meetTarget:[3000,4500], meetTimer:0, hype:50,
  racePos:4, raceDone:false, champPoints:0, champRound:1,
  taxiState:"pickup", taxiDist:420, taxiFare:0, taxiTimer:0,
  incidentDist:700, sprayLeft:100, conesHit:0, autocrossTime:0,
  tandemScore:0, tougeGap:60, pinkBet:500, planeDist:0,
  trainTimer:14, trainPassing:0, bridgeGapAt:520,
  fuelStationAt:850, tollAt:1400, cameraAt:650, barnAt:620, barnFound:false,
  auction:{ active:false, bid:0, timer:0, rivals:0 },
  forecast:["Sunset","Day","Rain","Night"],
  skidMarks:[], peds:[], opponents:[], history:[], bests:{},
  lastHonkAt:-9, extinguisher:2, engineFire:false, jumpPack:false,
  rallyNote:"", rallyNoteAt:-9, wrongWay:false
});
const ENGINE_SHOP = {
  v8:{ price:1800, lic:"B" }, rotary:{ price:2200, lic:"B" },
  flat6:{ price:4500, lic:"A" }, scv8:{ price:6000, lic:"A" },
  ev:{ price:5500, lic:"A" }, v10:{ price:7500, lic:"S" },
  i3t:{ price:900, lic:"B" }, v6:{ price:1600, lic:"B" }, na4:{ price:2400, lic:"B" },
  i5t:{ price:4200, lic:"A" }, i6t:{ price:5800, lic:"A" }, bbv8:{ price:5200, lic:"A" },
  fpv8:{ price:8200, lic:"S" }, v12:{ price:9800, lic:"S" },
  vtwin:{ price:1400, lic:"B" }, i6:{ price:2000, lic:"B" }, flat4t:{ price:3600, lic:"B" },
  i8:{ price:3900, lic:"A" }, sb4:{ price:4400, lic:"A" }, dslv8:{ price:4800, lic:"A" }, v6t:{ price:6200, lic:"A" },
  ttv8:{ price:7800, lic:"S" }, rot4:{ price:9200, lic:"S" }, w16:{ price:16000, lic:"S" },
  mv4:{ price:6900, lic:"A" }, hf4:{ price:8600, lic:"S" }, mt3:{ price:12500, lic:"S" }, mv6:{ price:17500, lic:"S" }, dt2:{ price:26000, lic:"S" }, sm1:{ price:2900, lic:"C" }
};
function fmtMoney(n){ return "$" + Math.round(n).toLocaleString(); }
/* ONE MONEY SCALE, in real dollars, the same as repairs and used cars: a trick is pocket money ($15 to $60), a job is
   $100 to $500, a race win about $1,000. About $250 for a minute of good driving. Messages must show payOf(n),
   the amount that really lands in the wallet. */
const payOf = n => Math.round(n);
/* every dollar that is really earned or sold for comes in here, so a hospital bill gets its part. Refunds, loans and the debug menu go straight to S.money */
function cashIn(n){ S.money += n; HARM.owe(n); refreshMoneyUI(); }
function earnMoney(n, why){
  if (!n) return;
  n = payOf(n);
  cashIn(n); S.earned += n;
  if (S.loan > 0){ const pay = Math.min(S.loan, Math.round(n*0.25)); S.loan -= pay; S.money -= pay; }
  refreshMoneyUI();
}
function spendMoney(n, what){
  if (S.money < n){ say("Not enough cash for " + what + " — need " + fmtMoney(n) + ", you have " + fmtMoney(S.money) + ". Earn it: near misses, drift, taxi, races."); return false; }
  S.money -= n; refreshMoneyUI(); return true;
}
function refreshMoneyUI(){
  const m = fmtMoney(S.money);
  if ($("chipMoney")) putText($("chipMoney"), m);
  if ($("statMoney")) putText($("statMoney"), m);
  if ($("statMoneyMeter")) $("statMoneyMeter").style.width = clamp(S.money/120,0,100) + "%";
  if ($("shopMoney")) putText($("shopMoney"), m);
  if ($("loanBtn")) $("loanBtn").disabled = S.loan >= 12000;
  if ($("shopDebt")) putText($("shopDebt"), S.loan > 0 ? "Loan: " + fmtMoney(S.loan) + " (auto-repays 25% of earnings)" : "No loan");
  if ($("shopLicense")) putText($("shopLicense"), "License: " +
    (S.license.S ? "S" : S.license.A ? "A" : S.license.B ? "B" : "Learner"));
}
function onCrash(impact, sideSwipe, mechanical){
  if (DBG.god) return;   /* god mode: no bills, no damage */
  /* a crash only damages the car: the repair is paid once, in the garage (partHealth, "body") */
  if (!mechanical) CARS.knock(impact, sideSwipe);
  if (!mechanical) SMASH.hit(impact, sideSwipe);   /* debris, and the chance to lose the car */
  if (impact > 16 && !mechanical){
    S.hazard = true; S.alarmOn = true; S.alarmUntil = S.time + 6;
    if (Math.random() < 0.3) S.headlightOut = true;
    if (S.damage > 72 && Math.random() < 0.4){ if (window.BURN) BURN.start("crash"); else { S.engineFire = true; say("ENGINE FIRE! Tap the action button — extinguisher!"); } }
  }
}
/* ---- engine locking / shop ---- */
const _selectEngine = selectEngine;
selectEngine = function(i){
  const e = ENGINES[i];
  if (!engineFits(e.id)){ say(whyNoFit(), true); return; }
  if (!engineOk(e.id)){
    const info = ENGINE_SHOP[e.id];
    say(e.name + " is locked — " + fmtMoney(info.price) + ", or pass License " + info.lic + ".", true);
    if (window.openEngines) openEngines(); else openDrawer("shop"); return;
  }
  _selectEngine(i);
  S.boostPeak = 0; S.sweepUntil = performance.now() + 900;
};
const _buildEnginePicker = buildEnginePicker;
buildEnginePicker = function(){
  _buildEnginePicker();
  document.querySelectorAll("[data-eng]").forEach(b=>{
    const e = ENGINES[+b.dataset.eng];
    if (!engineOk(e.id)){
      b.classList.add("locked");
      const sp = b.querySelector("span");
      if (sp) sp.textContent = fmtMoney(ENGINE_SHOP[e.id].price) + " · License " + ENGINE_SHOP[e.id].lic;
    }
  });
};
const SHOP_ITEMS = [
  { id:"eng_v8", name:"V8 Naturally Aspirated", desc:"5.0L cross-plane burble. Or pass License B.", price:1800, can:()=>!S.ownedEngines.v8, buy:()=>{S.ownedEngines.v8=true;} },
  { id:"eng_rotary", name:"Twin-Rotor", desc:"9,000 rpm brap + flames. Or License B.", price:2200, can:()=>!S.ownedEngines.rotary, buy:()=>{S.ownedEngines.rotary=true;} },
  { id:"eng_flat6", name:"Flat-6", desc:"9,000 rpm metallic howl. Or License A.", price:4500, can:()=>!S.ownedEngines.flat6, buy:()=>{S.ownedEngines.flat6=true;} },
  { id:"eng_scv8", name:"Supercharged V8", desc:"Instant boost + whine. Or License A.", price:6000, can:()=>!S.ownedEngines.scv8, buy:()=>{S.ownedEngines.scv8=true;} },
  { id:"eng_ev", name:"Electric Motor", desc:"Silent instant torque. Or License A.", price:5500, can:()=>!S.ownedEngines.ev, buy:()=>{S.ownedEngines.ev=true;} },
  { id:"eng_v10", name:"V10 High-Revving", desc:"8,500 rpm scream. Or License S.", price:7500, can:()=>!S.ownedEngines.v10, buy:()=>{S.ownedEngines.v10=true;} },
  { id:"chains", name:"Snow chains", desc:"Snow grip, keep speed down.", price:220, can:()=>!S.chains, buy:()=>{S.chains=true;} },
  { id:"jump", name:"Jump pack", get desc(){ return rideWord("Starts the car when the battery is flat, for free, every time."); }, price:300, can:()=>!S.jumpPack, buy:()=>{S.jumpPack=true;} },
  { id:"ext", name:"Fire extinguisher refill", desc:"2 charges.", price:120, can:()=>S.extinguisher<2, buy:()=>{S.extinguisher=2;} }
];
["i3t","v6","na4","i5t","bbv8","i6t","fpv8","v12","vtwin","i6","flat4t","i8","sb4","dslv8","v6t","ttv8","rot4","w16","mv4","hf4","mt3","sm1","mv6","dt2"].forEach((id, n) => {
  const e = ENGINES.find(x => x.id === id), p = ENGINE_SHOP[id];
  SHOP_ITEMS.splice(6 + n, 0, { id:"eng_" + id, name:e.name, desc:e.desc.split("· ")[1].replace(/^./, c => c.toUpperCase()) + ". Or License " + p.lic + ".",
    price:p.price, can:()=>!S.ownedEngines[id], buy:()=>{ S.ownedEngines[id] = true; } });
});
/* cars are bought in the Garage showroom (preview / test / trade-in) */
function renderShop(){
  const grid = $("shopGrid"); if (!grid) return;
  grid.innerHTML = '<div class="shop-item"><b>Engines</b><span>All ' + ENGINES.length + ' engines, with a button to hear each one. Licenses unlock them too.</span><button id="shopEngines">See engines</button></div>' +
    SHOP_ITEMS.filter(it => !/^eng_/.test(it.id)).map(it=>{
    const owned = !it.can();
    return '<div class="shop-item"><b>' + it.name + '</b><span>' + it.desc + '</span>' +
      '<button data-shop="' + it.id + '"' + (owned?" disabled":"") + '>' +
      (owned ? (it.id === "ext" ? "Full" : "Owned / fitted") : "Buy · " + fmtMoney(it.price)) + '</button></div>';
  }).join("");
  $("shopEngines").addEventListener("click", ()=>{ closeDrawer(); openEngines(); });
  grid.querySelectorAll("[data-shop]").forEach(b=>b.addEventListener("click",()=>{
    const it = SHOP_ITEMS.find(x=>x.id===b.dataset.shop);
    if (!it || !spendMoney(it.price, it.name)) return;
    it.buy(); chirp(2); say(it.name + " fitted. Balance " + fmtMoney(S.money) + ".");
    renderShop(); buildEnginePicker(); refreshSpecs();
  }));
  refreshMoneyUI();
}
/* ---- license tests ---- */
const LICENSE_TESTS = [
  { id:"B", name:"License B — Launch & Stop", desc:"Reach 60 mph, then brake to a full stop.", mode:"topspeed" },
  { id:"A", name:"License A — Drift Control", desc:"Bank a 450-point drift chain.", mode:"drift" },
  { id:"S", name:"License S — Quarter Mile", desc:"Run the quarter in under 12.80 s.", mode:"drag" }
];
function renderLicense(){
  const el = $("licenseList"); if (!el) return;
  el.innerHTML = LICENSE_TESTS.map(t=>
    '<div class="part-row"><div><b>' + t.name + (S.license[t.id] ? " ✓ PASSED" : "") + '</b><span>' + t.desc + ' Unlocks ' + ENGINES.filter(e => (ENGINE_SHOP[e.id] || {}).lic === t.id).map(e => e.name).join(", ") + '.</span></div>' +
    '<button data-lic="' + t.id + '">' + (S.license[t.id] ? "Retake" : "Start test") + '</button></div>').join("");
  el.querySelectorAll("[data-lic]").forEach(b=>b.addEventListener("click",()=>{
    const t = LICENSE_TESTS.find(x=>x.id===b.dataset.lic);
    driveNow(t.mode); S.licenseTest = { id:t.id, mode:t.mode, phase:"go", t0:S.time, reached:false };
    say(t.name + " started. " + t.desc, true);
  }));
}
function checkLicense(dt){
  const lt = S.licenseTest; if (!lt) return;
  if (S.mode !== lt.mode){ S.licenseTest = null; say("License test cancelled."); return; }      /* you left for another place */
  const mph = Math.abs(S.speed)*2.237;
  if (lt.id === "B"){
    if (mph >= 60) lt.reached = true;
    if (lt.reached && mph < 1 && S.brake > 0.3) passLicense("B");
  } else if (lt.id === "A"){
    if (S.driftChain >= 450) passLicense("A");                    /* this run counts, an old record doesn't */
  } else if (lt.id === "S"){
    if (S.dragState !== "done") lt.judged = false;
    else if (!lt.judged){ lt.judged = true; const et = S.time - S.dragGreenAt - (S.dragReaction || 0);
      if (et < 12.8) passLicense("S"); else say(et.toFixed(2) + " s. You need less than 12.80. Restart run to try again.", true); }
  }
  if (S.time - lt.t0 > 150){ S.licenseTest = null; say("License test timed out — try again from Career, Licenses."); }
}
/* start a place from a menu, also when the menu was opened from Home */
function driveNow(mode){
  closeDrawer(); setMode(mode);
  if (window.__ui) __ui.start(false);
  if (S.auto && S.autoSel === 0 && Math.abs(S.speed) < 1) requestGear(1);
  S.wantD = performance.now() + 9000;
}
function passLicense(id){
  S.licenseTest = null;
  if (!S.license[id]){
    S.license[id] = true;
    for (const e in ENGINE_SHOP) if (ENGINE_SHOP[e].lic === id) S.ownedEngines[e] = true;
    earnMoney(id === "S" ? 1500 : id === "A" ? 1000 : 600, "license");
    say("LICENSE " + id + " PASSED! New engines unlocked + cash bonus.", true);
    chirp(3); buildEnginePicker(); renderShop(); renderLicense(); refreshMoneyUI();
  } else say("License " + id + " test passed again. Clean driving.");
}
/* ---- mechanic parts ---- */
/* a broke player with a nearly empty tank gets a free 30% */
function fuelCost(){ const n = Math.round((100-S.fuel)*1.9); return S.fuel < 15 && S.money < n ? 0 : n; }
function partHealth(){
  return [
    { id:"clutch", name:"Clutch", health:1-S.clutchWear, desc:"Wear " + Math.round(S.clutchWear*100) + "% · temp " + tempText(S.clutchTemp) + ". Slipping = smoke + lost drive.", cost:650,
      fix:()=>{ S.clutchWear=0; S.clutchTemp=40; } },
    { id:"gearbox", name:"Gearbox / synchros", health:1-S.gearboxDmg, desc:"Grinding wears synchros; shifts slow down.", cost:800,
      fix:()=>{ S.gearboxDmg=0; } },
    { id:"brakes", name:"Brakes", health:S.brakesOut ? 0.02 : clamp(Math.min(1-S.pads*0.9, 1-(S.brakeTemp-40)/(S.brakeFadeAt*1.6)),0.1,1), desc:(S.brakesOut ? "They failed. " : S.pads >= 1 ? "Metal on metal. " : S.pads > CHASSIS.THIN ? "Pads almost gone. " : "") + "Front " + tempText(S.brakeTemp) + " · rear " + tempText(S.brakeTempR) + ". They fade above " + tempText(S.brakeFadeAt) + " and cool by themselves." },
    { id:"tires", name:"Tires (" + S.tireSet + ")", health:1-S.tireWear, desc:tempText(S.tireTemp) + " · " + (S.tirePressure||32) + " psi" + (S.flatTire ? SMASH.needRim() ? " · bare rim, bent" : SMASH.bare() ? " · bare rim" : " · FLAT!" : ""), cost:380 + SMASH.rimCost(), act:SMASH.needRim() ? "New rim, new tires" : "New tires", need:S.flatTire || S.spikeDamage > 0,
      fix:()=>{ S.tireWear=0; S.flatTire=false; S.softFlat=S.rimWear=0; S.spikeDamage=0; } },
    { id:"oil", name:"Engine oil", health:S.oilLevel, desc:"Pressure " + barText(S.oilPressure||0) + ". Low oil kills bearings.", cost:140,
      fix:()=>{ S.oilLevel=1; } },
    { id:"cooling", name:"Radiator", health:S.coolantLow?0.35:1, desc:"Engine " + tempText(S.temp) + (S.coolantLow?" · LOW — steam risk":""), cost:300,
      fix:()=>{ S.coolantLow=false; S.temp=Math.min(S.temp,90); } },
    { id:"plugs", name:"Spark plugs", health:1-S.plugFoul, desc:S.plugFoul>0.6?"Fouled — misfiring. Rich idle does this.":"Clean spark.", cost:160,
      fix:()=>{ S.plugFoul=0; } },
    { id:"battery", name:"Battery", health:clamp((S.battery-10.4)/2.1,0.05,1), desc:(S.voltage||12.6).toFixed(1) + " V" + (S.battery<11.4?". Too weak to start the engine.":". Drains when the engine is off."), cost:S.jumpPack?0:80, act:"Jump start",
      fix:()=>{ S.battery=12.7; } },
    { id:"turbo", name:eng().electric?"Motor / inverter":eng().id==="scv8"?"Supercharger":"Turbo", health:clamp(1-(S.chargeTemp-45)/117,0.25,1),
      desc:"Charge temp " + tempText(S.chargeTemp) + " · boost " + barText(S.boost) + ". Cools by itself." },
    { id:"body", name:"Bodywork", health:1-S.damage/100, desc:"Damage " + Math.round(S.damage) + "%" + (S.headlightOut?" · headlight out":"") + (S.dirtLevel>0.3?" · dirty":""), cost:Math.max(1,Math.round(S.damage*20*(S.insurance?0.25:1)) + (S.headlightOut?40:0)), need:S.headlightOut || S.engineFire,
      fix:()=>{ S.damage=0; S.headlightOut=false; S.engineFire=false; S.burnt=0; } },
    { id:"fuel", name:eng().electric?"Charge":"Fuel", health:S.fuel/100, desc:eng().electric?"Charge here or at a charging stop.":"Fill up here or at a gas station.", cost:fuelCost(), act:fuelCost()?(eng().electric?"Charge":"Fill up"):"Free top-up",
      fix:()=>{ if (fuelCost() || S.fuel > 90) S.fuel=100; else S.fuel=Math.max(S.fuel,30); } }
  ];
}
/* the Mechanic tab itself is drawn in 55-mechanic.js */
/* ---- extras UI (generated, grouped) ---- */
function extraToggle(label, note, get, set, has){          /* has: does this car have it at all */
  return { label, note, type:"toggle", get, set, has };
}
function extraSelect(label, options, get, set){
  return { label, type:"select", options, get, set };
}
function renderExtrasInto(el, items){
  if (!el) return;
  el.innerHTML = "";
  items.forEach(it=>{
    if (it.type === "toggle"){
      const row = document.createElement("div"); row.className = "ui-setting";
      row.innerHTML = '<div class="lab"><b>' + it.label + '</b><span>' + (it.has && !it.has() ? rideWord("This car is too old to have it.") : it.note) + '</span></div>';
      const b = document.createElement("button"); b.className = "ui-btn";
      const paint = ()=>{ const none = b.disabled = !!it.has && !it.has(), on = !none && it.get(); b.textContent = none ? "None" : on ? "On" : "Off"; b.setAttribute("aria-pressed", String(!!on)); };
      b.setAttribute("aria-label", it.label);
      b.addEventListener("click",()=>{ it.set(!it.get()); paint(); });
      paint(); row.appendChild(b); el.appendChild(row);
    } else {
      const row = document.createElement("div"); row.className = "slider-row";
      row.innerHTML = "<span>" + it.label + "</span>";
      const sel = document.createElement("select");
      sel.style.gridColumn = "2 / 4";
      sel.innerHTML = it.options.map(o=>'<option value="' + o[0] + '">' + o[1] + '</option>').join("");
      sel.value = it.get();
      sel.addEventListener("change",()=>it.set(sel.value));
      row.appendChild(sel); el.appendChild(row);
    }
  });
}
function renderExtras(){
  renderExtrasInto($("extrasSystems"), [
    extraToggle("ABS", "Keeps the wheels turning under hard braking.", ()=>S.absOn, v=>S.absOn=v, carHasAids),
    extraToggle("Traction control", "Cuts power when the tires spin.", ()=>S.tractionOn, v=>S.tractionOn=v, carHasAids),
    extraToggle("Lane assist", "Beeps and nudges you back into your lane.", ()=>S.laneAssist, v=>S.laneAssist=v),
    extraToggle("Cruise control", "Holds the speed you are doing now. Brake to cancel.", ()=>S.cruiseOn, v=>{
      if (v && Math.abs(S.speed) < 5){ say("Get moving first, then set cruise."); return; }
      S.cruiseOn = v; if (v) S.cruiseSpeed = Math.abs(S.speed);
      say(v ? "Cruise set at " + roadPace(Math.abs(S.speed)*2.237) + ". Brake cancels." : "Cruise off.");
    }),
    extraToggle("Shift beep", "Beeps when you hit a perfect shift.", ()=>S.shiftBeep, v=>S.shiftBeep=v),
    extraToggle("Rally co-driver voice", "Reads the corners out loud in Rally.", ()=>S.voiceNotes, v=>S.voiceNotes=v)
  ]);
  const setup = [
    extraSelect("Rev limiter", [["soft","Soft (power taper)"],["hard","Hard (bounce + crackle)"],["twostep","Two-step (launch bangs)"]],
      ()=>S.limiterType, v=>S.limiterType=v),
    extraToggle("Meth injection", S.methKit ? "Cooler charge air and more power." : "Needs the meth kit from the parts store.", ()=>S.methOn, v=>{ if(v && !S.methKit){ say("Buy the meth kit in the parts store first."); return; } S.methOn=v; })
  ];
  if (BODIES[S.bodyIdx].style === "lowrider")
    setup.unshift(extraToggle("Hydraulics", rideWord("Bounces the car on its suspension."), ()=>S.hydraulicsOn, v=>S.hydraulicsOn=v));
  renderExtrasInto($("extrasSetup"), setup);
  buildSeasonChips($("seasonRow")); syncSeason();
}
/* ---- H-pattern shifter + sequential + shift skill ---- */
const H_GATES = { "1":[-1,-1], "2":[-1,1], "3":[0,-1], "4":[0,1], "5":[1,-1], "6":[1,1], "R":[2,-1], "N":[0,0] };
function hKnobPos(){
  const g = effGear();
  const key = g < 0 ? "R" : String(g);
  const [gx, gy] = H_GATES[key] || [0,0];
  return { x: 0.5 + gx*0.20, y: 0.5 + gy*0.345 };
}
function placeKnob(fx, fy, grind){
  const k = $("hKnob"), gate = $("hgate");
  if (!k || !gate) return;
  k.style.left = (fx*100) + "%"; k.style.top = (fy*100) + "%";
  const g = effGear();
  k.textContent = GEAR_LABEL(g);
  k.classList.toggle("grind", !!grind);
}
function initHShifter(){
  const gate = $("hgate"); if (!gate) return;
  let dragPointer = null, path = [];
  const posOf = e=>{
    const r = gate.getBoundingClientRect();
    if (document.body.classList.contains("rot"))
      return { x: clamp((e.clientY-r.top)/r.height, 0.04, 0.96),
               y: clamp(1-(e.clientX-r.left)/r.width, 0.06, 0.94) };
    return { x: clamp((e.clientX-r.left)/r.width, 0.04, 0.96),
             y: clamp((e.clientY-r.top)/r.height, 0.06, 0.94) };
  };
  gate.addEventListener("pointerdown", e=>{
    if (dragPointer !== null) return;
    e.preventDefault(); dragPointer = e.pointerId; path = [];
    try { gate.setPointerCapture(e.pointerId); } catch(err){}
    initAudio();
    const p = posOf(e); placeKnob(p.x, p.y, false);
  });
  gate.addEventListener("pointermove", e=>{
    if (e.pointerId !== dragPointer) return;
    e.preventDefault();
    const p = posOf(e); path.push(p);
    /* synchro resistance: knob lags when revs don't match the gear you're near */
    placeKnob(p.x, p.y, false);
  });
  const end = e=>{
    if (e.pointerId !== dragPointer) return;
    dragPointer = null;
    const p = posOf(e);
    /* nearest gate slot */
    let best = null, bestD = 1e9;
    for (const key in H_GATES){
      if (key === "N") continue;
      const [gx,gy] = H_GATES[key];
      const sx = 0.5+gx*0.20, sy = 0.5+gy*0.345;
      const d = Math.hypot(p.x-sx, (p.y-sy)*1.25);
      if (d < bestD){ bestD = d; best = key; }
    }
    const inNeutralBand = Math.abs(p.y-0.5) < 0.13;
    if (inNeutralBand && bestD > 0.11){
      requestGear(0); placeKnob(p.x, 0.5, false);
      setTimeout(()=>{ const hp=hKnobPos(); placeKnob(hp.x,hp.y,false); }, 350);
      return;
    }
    if (bestD > 0.16){
      /* missed the gate */
      audioGrind(); say("Missed the gate — grind! Follow the H: across in neutral, then up/down.");
      S.gearboxDmg = Math.min(1, S.gearboxDmg + 0.035);
      const hp = hKnobPos(); placeKnob(hp.x, hp.y, true);
      setTimeout(()=>placeKnob(hp.x,hp.y,false), 420);
      return;
    }
    const target = best === "R" ? -1 : +best;
    /* diagonal slam check: path jumped across without neutral */
    const crossed = path.some(q=>Math.abs(q.y-0.5)<0.16) || Math.abs(effGear())<=1 || target===0;
    if (!crossed && Math.abs(target - effGear()) > 1){
      audioGrind(); say("You slammed it diagonally — go through neutral or it grinds.");
      S.gearboxDmg = Math.min(1, S.gearboxDmg + 0.03);
    }
    requestGear(target);
    const hp = hKnobPos(); placeKnob(hp.x, hp.y, false);
  };
  gate.addEventListener("pointerup", end);
  gate.addEventListener("pointercancel", end);
  gate.addEventListener("contextmenu", e=>e.preventDefault());
  const hp = hKnobPos(); placeKnob(hp.x, hp.y, false);
}
/* shift skill + synchro + heel-toe wrap */
const _requestGear = requestGear;
requestGear = function(g){
  if (!S.auto && g !== effGear() && g > 0){
    const E = eng();
    /* synchro resistance: target-gear rpm mismatch slows the shift */
    const targetRpm = Math.abs(S.speed) / WHEEL_R * Math.abs(effRatio(g)) * 60/(2*Math.PI);
    const mismatch = Math.abs(S.rpm - targetRpm);
    if (S.heelToe && g < effGear() && S.brake > 0.15 && S.engineOn){
      S.blipUntil = S.time + 0.42;   // auto blip while braking
      say("Heel-toe blip — revs matched.");
    }
    if (g > effGear() && effGear() >= 1){
      const perfect = E.redline - 350, good = E.redline - 1100;
      let msg = null, pts = 0;
      if (S.rpm >= perfect - 220 && S.rpm <= perfect + 420){ msg = "PERFECT SHIFT"; pts = 120; }
      else if (S.rpm >= good){ msg = "Good shift"; pts = 40; }
      else if (S.rpm < E.redline*0.55){ msg = "Early shift — rev it out"; }
      else msg = "Late — limiter ate your power";
      if (msg){
        S.shiftMsg = msg; S.shiftMsgUntil = S.time + 1.5;
        if (pts){ S.score += pts; earnMoney(Math.round(pts/6), "shift"); }
        if (S.shiftBeep && msg === "PERFECT SHIFT") beep(1560, 0.09, 0.05);
        say(msg + (pts ? " +" + pts : ""));
      }
    }
    _requestGear(g);
    if (S.pendingGear === g){
      const synchro = clamp(mismatch/2600, 0, 1.15) * (S.gearboxType === "seq" ? 0.45 : 1);
      S.shiftTimer *= (1 + synchro*0.85) * (S.gearboxType === "seq" ? 0.62 : 1);
      if (mismatch > 2400 && g > 0 && g < effGear() && Math.abs(S.speed) > 6 && engagementFromPedal(S.clutchPedal) < 0.5)      /* going up at full revs is normal; going down is hard work for the brass */
        say("The synchros are working hard. Blip the gas before a lower gear.");
    }
    setTimeout(()=>{ const hp=hKnobPos(); placeKnob(hp.x,hp.y,false); }, 260);
    return;
  }
  _requestGear(g);
  setTimeout(()=>{ const hp=hKnobPos(); placeKnob(hp.x,hp.y,false); }, 260);
};
/* ---- gamepad (Bluetooth/USB) ---- */
let padPrev = [];
window.addEventListener("gamepadconnected", e=>{
  say("Controller connected: " + e.gamepad.id.slice(0,42) + " — RT gas, LT brake, LB clutch, RB/X shift, B handbrake, Y camera.", true);
  if ($("padBtn")){ $("padBtn").textContent = "Pad: On"; $("padBtn").setAttribute("aria-pressed","true"); }
});
window.addEventListener("gamepaddisconnected", ()=>{
  S.padSteer = S.padGas = S.padBrake = S.padClutch = 0;
  if ($("padBtn")){ $("padBtn").textContent = "Pad: —"; $("padBtn").setAttribute("aria-pressed","false"); }
  say("Controller disconnected.");
});
function pollGamepad(){
  if (!navigator.getGamepads) return;
  const pads = navigator.getGamepads();
  let gp = null;
  for (const p of pads) if (p && p.connected){ gp = p; break; }
  if (!gp){ if (hbPadHeld){ hbPadHeld = false; refreshHandbrake(); } return; }
  const dz = v => Math.abs(v) < 0.12 ? 0 : v;
  S.padSteer = dz(gp.axes[0] || 0);
  const btn = i => gp.buttons[i] ? gp.buttons[i].value : 0;
  S.padGas = Math.max(btn(7), btn(0)*0.9);
  S.padBrake = btn(6);
  S.padClutch = btn(4);
  const pressed = i => btn(i) > 0.5 && !(padPrev[i] > 0.5);
  if (pressed(5)) shiftBy(1);          // RB
  if (pressed(2)) shiftBy(-1);         // X
  if (pressed(3)) $("cameraBtn").click();  // Y
  if (pressed(9)) togglePhoto();       // Start
  hbPadHeld = btn(1) > 0.5; refreshHandbrake();   // B
  padPrev = gp.buttons.map(b=>b.value);
}
const _inputTargets = inputTargets;
inputTargets = function(){
  const t = _inputTargets();
  t.throttle = Math.max(t.throttle, S.padGas || 0);
  t.brake = Math.max(t.brake, S.padBrake || 0);
  t.clutch = Math.max(t.clutch, S.padClutch || 0);
  if (S.cruiseOn && !S.photoMode){
    if (t.brake > 0.12){ S.cruiseOn = false; say("Cruise cancelled."); }
    else if (t.throttle < 0.05){
      const err = S.cruiseSpeed - S.speed;
      t.throttle = clamp(0.22 + err*0.14, 0, 0.85);
      if (err < -2.5) t.brake = clamp(-err*0.08, 0, 0.5);
    }
  }
  if (S.blipUntil && S.time < S.blipUntil) t.throttle = Math.max(t.throttle, 0.62);
  return t;
};
/* ---- photo + replay ---- */
/* photo and replay use the same camera views as driving */
function syncViewBtns(){ const t = $("cameraBtn").textContent.replace("Camera", "View");
  $("photoAngleBtn").textContent = t; $("replayAngleBtn").textContent = t; }
function nextView(){ $("cameraBtn").click(); syncViewBtns(); }
function togglePhoto(){
  S.photoMode = !S.photoMode;
  $("photoBar").classList.toggle("show", S.photoMode); syncViewBtns();
  if (S.photoMode) say("Photo mode — paused. Pick an angle, save the shot.", true);
  else say("Back to driving.");
}
const replayBuffer = [];
let replayClock = 0, replayPlaying = true, savedLive = null;
/* full copies, so every car looks the same in the replay; ref ties one car to
   itself across frames for smooth in-between positions */
const snapCars = list => (list || []).map(c => Object.assign({}, c, { ref:c.ref || c }));
function recordReplayFrame(dt){
  replayClock += dt;
  if (replayClock < 0.1) return;
  replayClock = 0;
  replayBuffer.push({
    t:S.time, dist:S.distance, lat:S.lat, speed:S.speed, rpm:S.rpm, gear:effGear(),
    steer:S.steer, yaw:S.yaw, roll:S.roll||0, pitch:S.pitch, airY:S.airY, flip:S.flip||0,
    mode:S.mode, cond:S.cond, wea:WEA.snap(), bodyIdx:S.bodyIdx, look:S.look, burn:window.BURN && BURN.snap(),
    spoiler:S.spoiler, brake:S.brake, brakeTemp:S.brakeTemp, brakeTempR:S.brakeTempR, slip:S.slip, signal:S.signal, throttle:S.throttle, handbrake:S.handbrake, traffic:snapCars(S.traffic), cops:snapCars(S.cops), opponents:snapCars(S.opponents)
  });
  if (replayBuffer.length > 320) replayBuffer.shift();   // ~32 s
}
const REPLAY_KEEP = ["bodyIdx","look","spoiler","brake","brakeTemp","brakeTempR","roll","pitch","slip","signal","throttle","handbrake","cops","opponents","camera"];
function startReplay(){
  for (let i = replayBuffer.length - 1; i >= 0; i--) if (replayBuffer[i].mode !== S.mode || replayBuffer[i].bodyIdx !== S.bodyIdx){ replayBuffer.splice(0, i + 1); break; }
  if (replayBuffer.length < 12){ say("Drive a bit first — replay needs a few seconds of footage."); return; }
  savedLive = { dist:S.distance, lat:S.lat, speed:S.speed, rpm:S.rpm, gear:S.gear, mode:S.mode, cond:S.cond,
    traffic:S.traffic, yaw:S.yaw, steer:S.steer, airY:S.airY, flip:S.flip };
  for (const k of REPLAY_KEEP) savedLive[k] = S[k];
  S.replayActive = true; S.replayT = 0; replayPlaying = true;
  $("replayBar").classList.add("show"); syncViewBtns();
  $("replayPlayBtn").textContent = "Pause";
  say("Replay of your last 30 seconds. Drag the bar to jump.", true);
}
function exitReplay(){
  S.replayActive = false; WEA.show(null);
  $("replayBar").classList.remove("show");
  if (savedLive){
    S.distance = savedLive.dist; S.lat = savedLive.lat; S.speed = savedLive.speed;
    S.rpm = savedLive.rpm; S.gear = savedLive.gear; S.mode = savedLive.mode;
    S.cond = savedLive.cond; S.traffic = savedLive.traffic; S.yaw = savedLive.yaw;
    S.steer = savedLive.steer; S.airY = savedLive.airY; S.flip = savedLive.flip;
    for (const k of REPLAY_KEEP) S[k] = savedLive[k];
    $("modeSelect").value = S.mode;
    savedLive = null;
  }
  say("Back to live driving.");
}
function stepReplay(dt){
  if (replayPlaying) S.replayT = Math.min(replayBuffer.length-1, (S.replayT||0) + dt*10);
  const idx = clamp(Math.floor(S.replayT||0), 0, replayBuffer.length-1);
  const f = replayBuffer[idx];
  if (!f) return;
  if (window.BURN) BURN.rep = f;
  /* samples are 0.1 s apart: glide between them instead of jumping */
  const g = replayBuffer[Math.min(idx + 1, replayBuffer.length - 1)], t = (S.replayT || 0) - idx;
  const mixCars = (a, b) => a.map(c => { const n = b.find(o => o.ref === c.ref);
    return n ? Object.assign({}, c, { dist:lerp(c.dist, n.dist, t), lat:lerp(c.lat, n.lat, t), yaw:lerp(c.yaw || 0, n.yaw || 0, t) }) : c; });
  S.distance = lerp(f.dist, g.dist, t); S.lat = lerp(f.lat, g.lat, t); S.speed = f.speed; S.rpm = lerp(f.rpm, g.rpm, t);
  S.steer = f.steer; S.yaw = lerp(f.yaw, g.yaw, t); S.roll = f.roll; S.pitch = lerp(f.pitch, g.pitch, t);
  S.slip = f.slip; S.signal = f.signal; S.throttle = f.throttle; S.handbrake = f.handbrake; S.cops = mixCars(f.cops, g.cops); S.opponents = mixCars(f.opponents, g.opponents);
  S.airY = lerp(f.airY, g.airY, t); S.flip = f.flip; S.mode = f.mode; S.cond = f.cond; WEA.show(f.wea);
  S.bodyIdx = f.bodyIdx; S.look = f.look;
  S.spoiler = f.spoiler; S.brake = f.brake; S.brakeTemp = f.brakeTemp || 40; S.brakeTempR = f.brakeTempR || 40; S.traffic = mixCars(f.traffic, g.traffic);
  const scrub = $("replayScrub");
  if (scrub && document.activeElement !== scrub) scrub.value = Math.round(idx/(replayBuffer.length-1)*1000);
  if (idx >= replayBuffer.length-1 && replayPlaying){ replayPlaying = false; $("replayPlayBtn").textContent = "Play again"; }
}
function drawPhotoScene(ctx, W, H){
  const angle = S.photoMode ? S.photoAngle : S.replayAngle;
  const cond = S.cond, night = cond === "night" || cond === "storm";
  const sky = ctx.createLinearGradient(0,0,0,H);
  if (night){ sky.addColorStop(0,"#0a1428"); sky.addColorStop(1,"#1c2b4a"); }
  else if (cond === "day"){ sky.addColorStop(0,"#3a7bd5"); sky.addColorStop(1,"#cfe8fa"); }
  else if (cond === "fog"){ sky.addColorStop(0,"#9aa6b1"); sky.addColorStop(1,"#c9d2da"); }
  else { sky.addColorStop(0,"#2c2b47"); sky.addColorStop(0.6,"#8a4a3c"); sky.addColorStop(1,"#e88a4a"); }
  ctx.fillStyle = sky; ctx.fillRect(0,0,W,H);
  /* sun/moon + skyline + ground */
  ctx.beginPath(); ctx.arc(W*0.80,H*0.20,H*0.055,0,Math.PI*2);
  ctx.fillStyle = night ? "#e8eef7" : "#ffd9a0"; ctx.fill();
  ctx.fillStyle = night ? "#131c2e" : "rgba(44,43,71,.75)";
  for (let i=0;i<16;i++){
    const bw = W/16, bh = H*(0.10+hash01(i*3.7)*0.22);
    ctx.fillRect(i*bw, H*0.68-bh, bw*0.82, bh);
  }
  const ground = ctx.createLinearGradient(0,H*0.68,0,H);
  ground.addColorStop(0, night?"#1a1f28":"#4b5058"); ground.addColorStop(1, night?"#0d1118":"#2c3037");
  ctx.fillStyle = ground; ctx.fillRect(0,H*0.68,W,H*0.32);
  ctx.strokeStyle = "rgba(255,214,120,.7)"; ctx.lineWidth = 3; ctx.setLineDash([26,20]);
  ctx.beginPath(); ctx.moveTo(0,H*0.86); ctx.lineTo(W,H*0.86); ctx.stroke(); ctx.setLineDash([]);
  const paint = S.look.paint;
  const style = BODIES[S.bodyIdx].style;
  const groundY = H*0.88;
  const opts = { style, spoiler:S.spoiler, wheelIdx:0, brake:S.brake>0.15,
    steer:S.steer, spin:S.distance/0.33, damage:S.damage, dirt:S.dirtLevel,
    topDown:S.topDown, rollCage:S.rollCage, signal:S.signal, hazard:S.hazard, speed:S.speed,
    underglow:S.look.glow ? S.look.glowCol : null, night, plate:"MERK-1" };
  if (angle === "side"){
    const len = Math.min(W*0.86, H*2.15);
    drawCarSide(ctx, W/2, groundY, len, paint, opts);
  } else if (angle === "front"){
    drawCarFront(ctx, W/2, groundY, Math.min(W*0.52,H*0.95), paint, opts);
  } else if (angle === "top"){
    drawCarTop(ctx, W/2, H*0.52, Math.min(H*0.86,W*0.9), paint, { yaw:S.yaw*0.4 });
  } else {
    drawCarRear(ctx, W/2, groundY, Math.min(W*0.52,H*0.95), paint, opts);
  }
  ctx.fillStyle = "rgba(255,255,255,.85)";
  ctx.font = "700 " + Math.max(11,H*0.032) + "px 'IBM Plex Mono',monospace";
  ctx.textAlign = "left";
  ctx.fillText(BODIES[S.bodyIdx].name + " · " + eng().name + " · " + Math.round(Math.abs(S.speed)*2.237) + " mph", 14, H-14);
  if (typeof drawWeatherOverlay === "function") drawWeatherOverlay(ctx,W,H,H*0.68);
}

/* ---- skid marks (persistent, projected) ---- */
function addSkidMark(){
  if (Math.abs(S.speed) < 4) return;
  const last = S.skidMarks[S.skidMarks.length-1];
  if (last && Math.abs(last.dist - S.distance) < 2.2) return;
  S.skidMarks.push({ dist:S.distance, lat:S.lat, yaw:S.yaw });
  if (S.skidMarks.length > 260) S.skidMarks.shift();
}
function drawSkidMarks(ctx, project){
  ctx.strokeStyle = "rgba(10,10,12,.55)"; ctx.lineCap = "round";
  for (let i=1;i<S.skidMarks.length;i++){
    const a = S.skidMarks[i-1], b = S.skidMarks[i];
    const za = a.dist - S.distance, zb = b.dist - S.distance;
    if (zb < -6 || za > 150 || Math.abs(b.dist-a.dist) > 9) continue;
    const pa = project(Math.max(za,0.2)), pb = project(Math.max(zb,0.2));
    ctx.lineWidth = Math.max(1, 7*pb.p);
    for (const off of [-0.20,0.20]){
      ctx.beginPath();
      ctx.moveTo(pa.cx+(a.lat+off)*pa.half, pa.y);
      ctx.lineTo(pb.cx+(b.lat+off)*pb.half, pb.y);
      ctx.stroke();
    }
  }
}
/* ---- mode scenery ---- */
function propAt(ctx, project, z, lat, fn){
  if (z < 0.5 || z > 230) return;
  const pr = project(z);
  fn(pr.cx + lat*pr.half, pr.y, pr.p, pr);
}
function drawSign(ctx, x, y, p, lines, bg){
  const w = Math.max(34, 150*p), h = w*0.42;
  ctx.fillStyle = "#39424f";
  ctx.fillRect(x-2*p, y-h*1.7, Math.max(2,5*p), h*1.7);
  ctx.fillStyle = bg || "#14532d";
  ctx.beginPath(); ctx.roundRect(x-w/2, y-h*1.7-h, w, h, 4); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = Math.max(1,2*p); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.textAlign = "center";
  ctx.font = "800 " + Math.max(7,w*0.13) + "px 'Chakra Petch',sans-serif";
  lines.forEach((ln,i)=>ctx.fillText(ln, x, y-h*1.7-h*0.62+i*h*0.34));
}
function drawPalm(ctx, x, y, p, seed){
  const h = 120*p+4;
  ctx.strokeStyle = "#5d4630"; ctx.lineWidth = Math.max(2,7*p); ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(x,y);
  ctx.quadraticCurveTo(x+h*0.12, y-h*0.6, x+h*0.22, y-h); ctx.stroke();
  ctx.strokeStyle = "#2c6e3a"; ctx.lineWidth = Math.max(1.5,4.5*p);
  for (let i=0;i<7;i++){
    const a = -0.3 - i*0.42 + hash01(seed+i)*0.2;
    ctx.beginPath(); ctx.moveTo(x+h*0.22,y-h);
    ctx.quadraticCurveTo(x+h*0.22+Math.cos(a)*h*0.34, y-h+Math.sin(a)*h*0.22-h*0.10,
      x+h*0.22+Math.cos(a)*h*0.52, y-h+Math.sin(a)*h*0.34+h*0.08);
    ctx.stroke();
  }
}
function drawPine(ctx, x, y, p, snow){
  const h = 110*p+4;
  ctx.fillStyle = "#4a3520"; ctx.fillRect(x-3*p, y-h*0.25, Math.max(2,6*p), h*0.25);
  ctx.fillStyle = snow ? "#33503e" : "#1e4630";
  for (let i=0;i<3;i++){
    const w = h*(0.42-i*0.10), yy = y-h*0.22-i*h*0.26;
    ctx.beginPath(); ctx.moveTo(x-w/2,yy); ctx.lineTo(x+w/2,yy); ctx.lineTo(x,yy-h*0.38); ctx.closePath(); ctx.fill();
  }
  if (snow){ ctx.fillStyle = "rgba(240,246,252,.85)";
    ctx.beginPath(); ctx.moveTo(x-h*0.10,y-h*0.88); ctx.lineTo(x+h*0.10,y-h*0.88); ctx.lineTo(x,y-h*1.02); ctx.closePath(); ctx.fill(); }
}
function drawGuardrail(ctx, project, side, W, H){
  ctx.strokeStyle = "rgba(190,200,214,.85)"; ctx.lineCap="round";
  for (const lift of [0.16,0.30]){
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let z=2;z<=150;z+=6){
      const pr = project(z);
      const x = pr.cx + side*pr.half*1.16, y = pr.y - lift*120*pr.p;
      z===2 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = "#5d6d80";
  for (let i=0;i<12;i++){
    const z = i*13 - (S.distance % 13) + 3;
    if (z<1) continue;
    const pr = project(z);
    ctx.fillRect(pr.cx+side*pr.half*1.16-2*pr.p, pr.y-34*pr.p, Math.max(1.5,4*pr.p), 34*pr.p);
  }
}
function drawModeScenery(ctx, project, W, H, horizon){
  const m = S.mode, night = S.cond === "night" || S.cond === "storm";
  const spacing = 26, k0 = Math.floor(S.distance/spacing);
  if (m === "coast" || m === "drawbridge"){
    /* ocean on the right, sand + palms left */
    const pr0 = project(2), pr1 = project(190);
    const og = ctx.createLinearGradient(0,horizon,0,H);
    og.addColorStop(0, night?"#0d2c44":"#1d7fa8"); og.addColorStop(1, night?"#081c30":"#35a8cf");
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.moveTo(pr0.cx+pr0.half*1.25, pr0.y); ctx.lineTo(W+20,H+10);
    ctx.lineTo(W+20,horizon); ctx.lineTo(pr1.cx+pr1.half*1.25, pr1.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 2;
    for (let i=0;i<7;i++){
      const yy = horizon + (H-horizon)*(0.16+i*0.12);
      const off = Math.sin(S.time*1.4+i*2.1)*14;
      ctx.beginPath(); ctx.moveTo(W*0.68+off,yy); ctx.lineTo(W*0.97+off,yy); ctx.stroke();
    }
    for (let i=8;i>=0;i--){
      const k=k0+i, z=k*spacing-S.distance;
      propAt(ctx,project,z,-1.55,(x,y,p)=>drawPalm(ctx,x,y,p,k*3.1));
      if (i%3===0) propAt(ctx,project,z+9,1.38,(x,y,p)=>drawPalm(ctx,x,y,p,k*7.7));
    }
    const lz = Math.floor(S.distance/900)*900+620-S.distance;
    propAt(ctx,project,lz,1.9,(x,y,p)=>{
      const h=260*p+8;
      ctx.fillStyle="#e8ecf1"; ctx.fillRect(x-h*0.09,y-h,h*0.18,h);
      ctx.fillStyle="#c81e1e"; ctx.fillRect(x-h*0.09,y-h*0.72,h*0.18,h*0.16); ctx.fillRect(x-h*0.09,y-h*0.40,h*0.18,h*0.16);
      ctx.fillStyle="#ffd9a0"; ctx.beginPath(); ctx.arc(x,y-h*0.96,h*0.07,0,Math.PI*2); ctx.fill();
      if (night){ ctx.fillStyle="rgba(255,230,160,.20)";
        ctx.beginPath(); ctx.moveTo(x,y-h*0.96); ctx.lineTo(x-W*0.4,y-h*0.55); ctx.lineTo(x-W*0.4,y-h*0.30); ctx.closePath(); ctx.fill(); }
    });
    drawGuardrail(ctx,project,1,W,H);
  }
  if (m === "mountain" || m === "touge" || m === "rally"){
    drawGuardrail(ctx,project,-1,W,H); drawGuardrail(ctx,project,1,W,H);
    for (let i=9;i>=0;i--){
      const k=k0+i, z=k*spacing-S.distance;
      propAt(ctx,project,z,-1.7,(x,y,p)=>drawPine(ctx,x,y,p,S.cond==="snow"));
      propAt(ctx,project,z+11,1.75,(x,y,p)=>drawPine(ctx,x,y,p,S.cond==="snow"));
      if (i%4===0) propAt(ctx,project,z+5,1.35,(x,y,p)=>{
        ctx.fillStyle="#5a6068";
        ctx.beginPath(); ctx.moveTo(x-40*p,y); ctx.lineTo(x-12*p,y-70*p); ctx.lineTo(x+26*p,y-46*p); ctx.lineTo(x+42*p,y); ctx.closePath(); ctx.fill();
      });
    }
    const hz = Math.floor(S.distance/340)*340+250-S.distance;
    propAt(ctx,project,hz,1.28,(x,y,p)=>drawSign(ctx,x,y,p,["HAIRPIN","◀ 25 mph"],"#7c2d12"));
  }
  if (m === "highway"){
    drawGuardrail(ctx,project,-1.06,W,H); drawGuardrail(ctx,project,1.06,W,H);
    const gz = Math.floor(S.distance/700)*700+520-S.distance;
    propAt(ctx,project,gz,0,(x,y,p,pr)=>{
      const gw = pr.half*2.2, gh = Math.max(26,190*p);
      ctx.fillStyle="#39424f";
      ctx.fillRect(x-gw/2,y-gh,Math.max(3,8*p),gh); ctx.fillRect(x+gw/2-8*p,y-gh,Math.max(3,8*p),gh);
      ctx.fillRect(x-gw/2,y-gh,gw,Math.max(4,12*p));
      drawSign(ctx,x-gw*0.24,y-gh*0.62,p,["EXIT 12","Beach Blvd →"]);
      drawSign(ctx,x+gw*0.26,y-gh*0.62,p,["DOWNTOWN","2 mi"]);
    });
    const ez = Math.floor(S.distance/700)*700+640-S.distance;
    propAt(ctx,project,ez,1.45,(x,y,p)=>drawSign(ctx,x,y,p,["EXIT","↗ 35 mph"]));
  }
  if (m === "runway"){
    const tz = Math.floor(S.distance/500)*500+380-S.distance;
    propAt(ctx,project,tz,-2.3,(x,y,p)=>{
      const h=300*p+10;
      ctx.fillStyle="#8d97a5"; ctx.fillRect(x-h*0.05,y-h,h*0.10,h);
      ctx.fillStyle="#22364c"; ctx.fillRect(x-h*0.16,y-h,h*0.32,h*0.16);
      ctx.fillStyle="#c3d2e2"; ctx.fillRect(x-h*0.14,y-h*0.96,h*0.28,h*0.08);
    });
    propAt(ctx,project,tz+60,2.2,(x,y,p)=>{
      ctx.fillStyle="#aeb9c8"; ctx.fillRect(x-160*p,y-70*p,320*p,58*p);
      ctx.fillStyle="#22364c";
      for (let i=0;i<8;i++) ctx.fillRect(x-140*p+i*36*p,y-58*p,24*p,26*p);
    });
    for (let i=8;i>=0;i--){
      const z=(k0+i)*spacing-S.distance;
      propAt(ctx,project,z,-1.25,(x,y,p)=>{ ctx.fillStyle="#ffb02e"; ctx.beginPath(); ctx.arc(x,y-4*p,Math.max(2,5*p),0,Math.PI*2); ctx.fill(); });
      propAt(ctx,project,z,1.25,(x,y,p)=>{ ctx.fillStyle="#ffb02e"; ctx.beginPath(); ctx.arc(x,y-4*p,Math.max(2,5*p),0,Math.PI*2); ctx.fill(); });
    }
  }
  if (m === "stunt" || m === "freeroam"){
    for (let i=5;i>=0;i--){
      const rz = Math.floor(S.distance/170)*170 + i*170 + 110 - S.distance;
      const lat = [-0.7,0.15,0.8][Math.abs(Math.floor((S.distance+rz)/170))%3];
      propAt(ctx,project,rz,lat,(x,y,p,pr)=>{
        const rw=pr.half*0.66, rh=(m==="stunt"?95:52)*p+3;
        ctx.fillStyle="#8a5a2b";
        ctx.beginPath(); ctx.moveTo(x-rw/2,y); ctx.lineTo(x+rw/2,y); ctx.lineTo(x+rw/2,y-rh); ctx.closePath(); ctx.fill();
        ctx.fillStyle="#ffb02e"; ctx.fillRect(x-rw/2,y-rh*0.30,rw,Math.max(2,rh*0.15));
        ctx.fillStyle="#111"; ctx.font="800 "+Math.max(7,15*p)+"px sans-serif"; ctx.textAlign="center";
        ctx.fillText("▲ JUMP",x,y-rh*0.12);
      });
    }
  }
  if (m === "autocross"){
    for (let i=10;i>=0;i--){
      const cz = Math.floor(S.distance/34)*34 + i*34 + 24 - S.distance;
      const lat = (Math.floor((S.distance+cz)/34)%2===0) ? -0.55 : 0.55;
      for (const sgn of [-1,1]) propAt(ctx,project,cz,lat+sgn*0.34,(x,y,p)=>{
        const h=42*p+3;
        ctx.fillStyle="#e8641c";
        ctx.beginPath(); ctx.moveTo(x-h*0.32,y); ctx.lineTo(x+h*0.32,y); ctx.lineTo(x,y-h); ctx.closePath(); ctx.fill();
        ctx.fillStyle="#fff"; ctx.fillRect(x-h*0.17,y-h*0.55,h*0.34,h*0.16);
      });
    }
  }
  if (m === "offroad"){
    for (let i=9;i>=0;i--){
      const k=k0+i, z=k*spacing-S.distance;
      propAt(ctx,project,z,-1.6,(x,y,p)=>drawPine(ctx,x,y,p,false));
      if (i%3===0) propAt(ctx,project,z+8,0.3,(x,y,p,pr)=>{
        ctx.fillStyle="rgba(74,52,30,.85)";
        ctx.beginPath(); ctx.ellipse(x,y,pr.half*0.5,Math.max(2,16*p),0,0,Math.PI*2); ctx.fill();
      });
      if (i%4===0) propAt(ctx,project,z+14,1.5,(x,y,p)=>{
        ctx.fillStyle="#6b6259";
        ctx.beginPath(); ctx.ellipse(x,y-14*p,34*p,20*p,0,0,Math.PI*2); ctx.fill();
      });
    }
  }
  if (m === "meet" || m === "mechanic"){
    /* parked real cars both sides + crowd silhouettes */
    const cols=["#2563eb","#c81e1e","#eab308","#7c3aed","#0d9488","#e5e7eb"];
    const styles=["jdm","muscle","supercar","coupe","hatch","pickup"];
    for (let i=6;i>=0;i--){
      const z=18+i*26-(S.distance%26);
      for (const sgn of [-1,1]){
        propAt(ctx,project,z,sgn*1.55,(x,y,p,pr)=>{
          drawCarRear(ctx,x,y,pr.half*0.52,cols[(i+(sgn>0?3:0))%6],
            { style:styles[(i+(sgn>0?2:0))%6], spoiler:i%2===0, wheelIdx:i%4, plate:"MEET", spin:0, night });
        });
      }
    }
    ctx.fillStyle = night ? "rgba(10,14,22,.9)" : "rgba(20,26,36,.85)";
    for (let i=0;i<14;i++){
      const px = W*(0.06+hash01(i*7.1)*0.88), py = H*0.70+hash01(i*3.3)*H*0.05;
      const bob = Math.sin(S.time*3+i)*2*(0.4+S.hype/90);
      ctx.beginPath(); ctx.arc(px,py+bob,7,0,Math.PI*2); ctx.fill();
      ctx.fillRect(px-6,py+6+bob,12,20);
    }
    if (m === "meet"){
      /* rev target band */
      const bw=W*0.44,bx=W/2-bw/2,by=H*0.16;
      ctx.fillStyle="rgba(8,11,16,.72)";
      ctx.beginPath(); ctx.roundRect(bx,by,bw,30,10); ctx.fill();
      const E=eng(), lo=S.meetTarget[0]/E.redline, hi=S.meetTarget[1]/E.redline;
      ctx.fillStyle="rgba(53,208,127,.75)"; ctx.fillRect(bx+bw*lo,by+5,bw*(hi-lo),20);
      ctx.fillStyle="#fff"; ctx.fillRect(bx+bw*clamp(S.rpm/E.redline,0,1)-2,by+2,4,26);
      ctx.font="800 11px 'IBM Plex Mono',monospace"; ctx.textAlign="center";
      ctx.fillText("REV BATTLE · hold in the green · hype " + Math.round(S.hype) + "%", W/2, by-7);
    }
  }
  if (m === "monster"){
    for (let i=5;i>=0;i--){
      const cz=Math.floor(S.distance/85)*85+i*85+55-S.distance;
      const lat=[-0.5,0.25,0.75][Math.abs(Math.floor((S.distance+cz)/85))%3];
      propAt(ctx,project,cz,lat,(x,y,p,pr)=>{
        const crushed = S.crushed && S.crushed.has(Math.floor((S.distance+cz)/85));
        ctx.save(); ctx.translate(x,y); if (crushed) ctx.scale(1,0.42);
        drawCarRear(ctx,0,0,pr.half*0.5,["#94a3b8","#7f1d1d","#1e3a5f"][i%3],
          { style:"hatch", plate:"CRUSH", spin:0, damage:crushed?85:10, night });
        ctx.restore();
      });
    }
  }
  /* fuel station / toll / speed camera (world props) */
  if (["drive","highway","city","coast","taxi","rushhour"].includes(m)){
    propAt(ctx,project,S.fuelStationAt-S.distance,1.62,(x,y,p,pr)=>{
      const w=Math.max(50,240*p), h=w*0.52;
      ctx.fillStyle="#e8ecf1"; ctx.fillRect(x-w/2,y-h,w,h*0.16);
      ctx.fillStyle="#c81e1e"; ctx.fillRect(x-w/2,y-h,w,h*0.07);
      ctx.fillStyle="#39424f";
      ctx.fillRect(x-w*0.42,y-h*0.84,Math.max(3,8*p),h*0.84);
      ctx.fillRect(x+w*0.36,y-h*0.84,Math.max(3,8*p),h*0.84);
      for (let i=0;i<3;i++){ ctx.fillStyle="#22364c"; ctx.fillRect(x-w*0.30+i*w*0.24,y-h*0.42,w*0.13,h*0.42); }
      ctx.fillStyle="#111"; ctx.font="800 "+Math.max(8,w*0.09)+"px 'Chakra Petch',sans-serif"; ctx.textAlign="center";
      ctx.fillText("GAS · SHOP",x,y-h*0.90);
      drawSign(ctx,x-w*0.62,y,p,["GAS","$3.89"],"#7c2d12");
    });
  }
  if (m === "highway"){
    propAt(ctx,project,S.tollAt-S.distance,0,(x,y,p,pr)=>{
      const gw=pr.half*2.3, gh=Math.max(30,210*p);
      ctx.fillStyle="#2a3648"; ctx.fillRect(x-gw/2,y-gh,gw,gh*0.20);
      ctx.fillStyle="#fff"; ctx.font="800 "+Math.max(8,26*p)+"px 'Chakra Petch',sans-serif"; ctx.textAlign="center";
      ctx.fillText("TOLL · $4 · SLOW DOWN",x,y-gh*0.86);
      for (const sgn of [-1,0,1]){
        ctx.fillStyle="#39424f"; ctx.fillRect(x+sgn*gw*0.30-14*p,y-gh*0.42,28*p,gh*0.42);
        ctx.fillStyle= S.tollPaid ? "#35d07f" : "#ff453a";
        ctx.beginPath(); ctx.arc(x+sgn*gw*0.30,y-gh*0.50,Math.max(3,8*p),0,Math.PI*2); ctx.fill();
      }
    });
  }
  if (["city","highway","rushhour"].includes(m)){
    propAt(ctx,project,S.cameraAt-S.distance,1.22,(x,y,p)=>{
      const h=150*p+5;
      ctx.fillStyle="#39424f"; ctx.fillRect(x-2*p,y-h,Math.max(2,5*p),h);
      ctx.fillStyle="#e8ecf1"; ctx.fillRect(x-16*p,y-h-20*p,32*p,22*p);
      ctx.fillStyle="#111"; ctx.beginPath(); ctx.arc(x,y-h-9*p,Math.max(2,6*p),0,Math.PI*2); ctx.fill();
      drawSign(ctx,x,y-h*0.55,p,["SPEED","CAMERA"],"#334155");
    });
  }
  if (m === "police"){
    const rz = Math.floor(S.distance/950)*950+760-S.distance;
    propAt(ctx,project,rz,-0.45,(x,y,p,pr)=>{
      drawCarRear(ctx,x,y,pr.half*0.54,"#e8ecf1",{style:"police",plate:"COP",spin:0,night,brake:true});
    });
    propAt(ctx,project,rz,0.55,(x,y,p,pr)=>{
      drawCarRear(ctx,x,y,pr.half*0.54,"#e8ecf1",{style:"police",plate:"COP",spin:0,night,brake:true});
    });
    /* spike strip */
    propAt(ctx,project,rz-26,0.1,(x,y,p,pr)=>{
      ctx.fillStyle="#11151c"; ctx.fillRect(x-pr.half*0.55,y-3,pr.half*1.1,5);
      ctx.fillStyle="#c3d2e2";
      for (let i=0;i<12;i++){
        const sx=x-pr.half*0.52+i*pr.half*0.095;
        ctx.beginPath(); ctx.moveTo(sx,y-3); ctx.lineTo(sx+3,y-3-Math.max(3,10*p)); ctx.lineTo(sx+6,y-3); ctx.closePath(); ctx.fill();
      }
    });
    /* helicopter spotlight */
    if (S.policeGap < 110){
      const hx=W*0.72+Math.sin(S.time*0.7)*W*0.05, hy=H*0.10;
      ctx.fillStyle="#10151e";
      ctx.beginPath(); ctx.ellipse(hx,hy,34,13,0,0,Math.PI*2); ctx.fill();
      ctx.fillRect(hx+26,hy-3,44,6);
      ctx.strokeStyle="rgba(200,215,235,.8)"; ctx.lineWidth=3;
      const rot=Math.sin(S.time*40)*52;
      ctx.beginPath(); ctx.moveTo(hx-rot,hy-15); ctx.lineTo(hx+rot,hy-15); ctx.stroke();
      const sg=ctx.createLinearGradient(hx,hy,W/2,H*0.9);
      sg.addColorStop(0,"rgba(255,246,200,.34)"); sg.addColorStop(1,"rgba(255,246,200,.05)");
      ctx.fillStyle=sg;
      ctx.beginPath(); ctx.moveTo(hx,hy+8); ctx.lineTo(W*0.34,H*0.96); ctx.lineTo(W*0.66,H*0.96); ctx.closePath(); ctx.fill();
    }
  }
  if (m === "train"){
    const tz = 320 - (S.distance % 640);
    propAt(ctx,project,tz,0,(x,y,p,pr)=>{
      ctx.strokeStyle="#8b95a3"; ctx.lineWidth=Math.max(2,5*p);
      for (const off of [-0.06,0.06]){
        ctx.beginPath(); ctx.moveTo(x-pr.half*1.7,y+off*pr.half*0.4); ctx.lineTo(x+pr.half*1.7,y+off*pr.half*0.4); ctx.stroke();
      }
      ctx.fillStyle="#4a3520";
      for (let i=0;i<14;i++) ctx.fillRect(x-pr.half*1.6+i*pr.half*0.24,y-3,pr.half*0.13,6);
      for (const sgn of [-1,1]){
        const px=x+sgn*pr.half*1.18, ph=170*p+6;
        ctx.fillStyle="#39424f"; ctx.fillRect(px-2*p,y-ph,Math.max(2,5*p),ph);
        const blink=Math.floor(S.time*2.4)%2===0;
        for (const [dx,on] of [[-13,blink],[13,!blink]]){
          ctx.fillStyle=on&&S.trainPassing>0?"#ff2d20":"#4a1512";
          if (on&&S.trainPassing>0){ ctx.shadowColor="rgba(255,45,32,.9)"; ctx.shadowBlur=14*p; }
          ctx.beginPath(); ctx.arc(px+dx*p,y-ph,Math.max(3,9*p),0,Math.PI*2); ctx.fill(); ctx.shadowBlur=0;
        }
        if (S.trainPassing>0){
          ctx.save(); ctx.translate(px,y-ph*0.45); ctx.rotate(sgn*-0.06);
          ctx.fillStyle="#e8ecf1"; ctx.fillRect(sgn>0?-pr.half*1.05:0,-6*p,pr.half*1.05,12*p);
          ctx.fillStyle="#c81e1e";
          for (let i=0;i<6;i++) ctx.fillRect((sgn>0?-pr.half*1.0:pr.half*0.06)+i*pr.half*0.17,-6*p,pr.half*0.08,12*p);
          ctx.restore();
        }
      }
      if (S.trainPassing>0){
        const tx = x + (0.5 - (S.trainPassing%1)) * W*1.7;
        ctx.fillStyle="#7c2d12"; ctx.fillRect(tx-260*p,y-120*p,520*p,105*p);
        ctx.fillStyle="#22364c";
        for (let i=0;i<7;i++) ctx.fillRect(tx-230*p+i*68*p,y-104*p,48*p,42*p);
        ctx.fillStyle="#11151c"; ctx.fillRect(tx-260*p,y-22*p,520*p,22*p);
        ctx.fillStyle="#ffd9a0"; ctx.beginPath(); ctx.arc(tx+250*p,y-70*p,Math.max(3,10*p),0,Math.PI*2); ctx.fill();
      }
    });
  }
  if (m === "drawbridge"){
    const bz=S.bridgeGapAt-S.distance;
    propAt(ctx,project,bz,0,(x,y,p,pr)=>{
      ctx.fillStyle="#39424f";
      ctx.fillRect(x-pr.half*1.25,y-230*p,Math.max(4,14*p),230*p);
      ctx.fillRect(x+pr.half*1.18,y-230*p,Math.max(4,14*p),230*p);
      ctx.save(); ctx.translate(x-pr.half*1.18,y-8*p); ctx.rotate(-0.62);
      ctx.fillStyle="#2e333b"; ctx.fillRect(0,-10*p,pr.half*1.25,14*p);
      ctx.fillStyle="#ffb02e"; ctx.fillRect(0,-10*p,pr.half*1.25,4*p);
      ctx.restore();
      drawSign(ctx,x,y-40*p,p,["BRIDGE UP","FLY IT →"],"#7c2d12");
    });
  }
  /* taxi / incident markers */
  if (m === "taxi"){
    const tz=S.taxiDist-S.distance;
    propAt(ctx,project,tz,S.taxiState==="pickup"?0.95:-0.95,(x,y,p)=>{
      const bob=Math.sin(S.time*4)*4*p;
      ctx.fillStyle="#35d07f";
      ctx.beginPath(); ctx.moveTo(x,y-120*p+bob); ctx.lineTo(x-18*p,y-160*p+bob); ctx.lineTo(x+18*p,y-160*p+bob); ctx.closePath(); ctx.fill();
      ctx.fillStyle="#1c2735"; ctx.beginPath(); ctx.arc(x,y-52*p,13*p+3,0,Math.PI*2); ctx.fill();
      ctx.fillRect(x-11*p,y-40*p,22*p,42*p);
      ctx.fillStyle="#fff"; ctx.font="800 "+Math.max(8,17*p)+"px sans-serif"; ctx.textAlign="center";
      ctx.fillText(S.taxiState==="pickup"?"PICKUP":"DROP OFF",x,y-172*p+bob);
    });
  }
  if (m === "ambulance" || m === "fire"){
    propAt(ctx,project,S.incidentDist-S.distance,0.75,(x,y,p,pr)=>{
      if (m==="fire"){
        for (let i=0;i<9;i++){
          const fx=x+(hash01(i*3.3)-0.5)*130*p, fh=(70+hash01(i*7.1)*90+Math.sin(S.time*9+i)*14)*p;
          const fg=ctx.createRadialGradient(fx,y-fh*0.4,1,fx,y-fh*0.4,fh*0.55);
          fg.addColorStop(0,"rgba(255,230,160,.95)"); fg.addColorStop(0.5,"rgba(255,120,30,.75)"); fg.addColorStop(1,"rgba(200,40,20,0)");
          ctx.fillStyle=fg; ctx.beginPath(); ctx.ellipse(fx,y-fh*0.42,fh*0.30,fh*0.55,0,0,Math.PI*2); ctx.fill();
        }
        ctx.fillStyle="#2a2118"; ctx.fillRect(x-80*p,y-16*p,160*p,16*p);
      } else {
        drawCarRear(ctx,x,y,pr.half*0.5,"#94a3b8",{style:"hatch",plate:"HELP",spin:0,damage:60,hazard:true,night});
        ctx.fillStyle="#fff"; ctx.font="800 "+Math.max(8,18*p)+"px sans-serif"; ctx.textAlign="center";
        ctx.fillText("✚ INCIDENT",x,y-120*p);
      }
    });
  }
}
function drawModeActors(ctx, project, W, H, horizon){
  /* AI opponents */
  for (const o of S.opponents){
    const rel=o.dist-S.distance;
    if (rel<-10||rel>240) continue;
    const pr=project(Math.max(rel,0.5));
    drawCarRear(ctx,pr.cx+o.lat*pr.half,pr.y,pr.half*0.54,o.color,
      { style:o.style, spoiler:true, plate:o.name, wheelIdx:1, brake:o.braking,
        spin:o.dist/0.33, steer:o.steer||0, yaw:o.yaw||0, night:S.cond==="night" });
  }
  /* pedestrians */
  for (const pd of S.peds){
    const rel=pd.dist-S.distance;
    if (rel<0.5||rel>170) continue;
    const pr=project(rel);
    const x=pr.cx+pd.lat*pr.half, y=pr.y, h=95*pr.p+4;
    const step=Math.sin(S.time*7+pd.phase)*h*0.10;
    ctx.strokeStyle="#1c2735"; ctx.lineWidth=Math.max(2,h*0.09); ctx.lineCap="round";
    ctx.beginPath(); ctx.moveTo(x,y-h*0.48); ctx.lineTo(x+step,y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x,y-h*0.48); ctx.lineTo(x-step,y); ctx.stroke();
    ctx.fillStyle=pd.color; ctx.fillRect(x-h*0.13,y-h*0.82,h*0.26,h*0.38);
    ctx.fillStyle="#d9b48f"; ctx.beginPath(); ctx.arc(x,y-h*0.92,h*0.12,0,Math.PI*2); ctx.fill();
  }
  /* runway plane */
  if (S.mode==="runway"){
    const rel=S.planeDist-S.distance;
    if (rel>-40&&rel<320){
      const pr=project(Math.max(rel,1));
      const x=pr.cx+pr.half*1.85, y=pr.y-Math.max(0,S.planeAlt||0)*pr.p*3;
      const s=Math.max(0.25,pr.p*2.6);
      ctx.save(); ctx.translate(x,y); ctx.scale(s,s);
      ctx.fillStyle="#e8ecf1";
      ctx.beginPath(); ctx.ellipse(0,-26,86,17,0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle="#2563eb";
      ctx.beginPath(); ctx.moveTo(-72,-34); ctx.lineTo(-96,-72); ctx.lineTo(-72,-72); ctx.lineTo(-52,-36); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-6,-20); ctx.lineTo(26,16); ctx.lineTo(2,18); ctx.lineTo(-28,-16); ctx.closePath(); ctx.fill();
      ctx.fillStyle="#22364c";
      for (let i=0;i<9;i++) ctx.fillRect(-52+i*12,-34,7,7);
      ctx.fillStyle="#39424f"; ctx.beginPath(); ctx.arc(18,-8,10,0,Math.PI*2); ctx.fill();
      ctx.restore();
    }
  }
}
/* ---- weather / windshield FX ---- */
function drawWeatherOverlay(ctx,W,H,horizon){
  if (S.cond==="storm"){
    if (S.lightning>0){
      ctx.fillStyle="rgba(220,232,255,"+(S.lightning*0.55)+")";
      ctx.fillRect(-16,-16,W+32,H+32);
      if (S.boltX){
        ctx.strokeStyle="rgba(255,255,240,.95)"; ctx.lineWidth=3;
        ctx.beginPath();
        let bx=S.boltX, by=0; ctx.moveTo(bx,by);
        for (let i=0;i<6;i++){ bx+=(hash01(i*7.7+S.boltSeed)-0.5)*70; by+=horizon/6; ctx.lineTo(bx,by); }
        ctx.stroke();
      }
    }
  }
  if (S.cond==="fog"){
    const fg=ctx.createLinearGradient(0,0,0,H);
    fg.addColorStop(0,"rgba(190,200,210,.88)");
    fg.addColorStop(0.45,"rgba(190,200,210,.62)");
    fg.addColorStop(0.75,"rgba(190,200,210,.28)");
    fg.addColorStop(1,"rgba(190,200,210,.10)");
    ctx.fillStyle=fg; ctx.fillRect(-16,-16,W+32,H+32);
  }
  if ((S.cond==="sunset"||S.cond==="day") && !S.visorDown){
    const gl=ctx.createRadialGradient(W*0.72,H*0.34,4,W*0.72,H*0.34,W*0.42);
    gl.addColorStop(0,"rgba(255,240,200,.34)"); gl.addColorStop(1,"rgba(255,240,200,0)");
    ctx.fillStyle=gl; ctx.fillRect(0,0,W,H);
  }
  if (S.visorDown){
    ctx.fillStyle="rgba(18,22,30,.88)";
    ctx.fillRect(-8,-8,W+16,H*0.20);
    ctx.fillStyle="rgba(255,255,255,.25)"; ctx.fillRect(-8,H*0.20-3,W+16,3);
  }
}
function drawWindshieldFx(ctx,W,H){
  if (S.cond!=="rain"&&S.cond!=="storm") return;
  /* droplets */
  ctx.fillStyle="rgba(190,220,250,.55)";
  for (let i=0;i<46;i++){
    const dx=(hash01(i*13.7)*W + Math.sin(S.time*0.7+i)*6)%W;
    const dy=(hash01(i*7.3)*H*0.72 + S.time*(14+i%5*7))%(H*0.74);
    ctx.beginPath(); ctx.ellipse(dx,dy,2.2,3.4,0,0,Math.PI*2); ctx.fill();
  }
  if (S.wipersOn){
    const sweep=Math.sin(S.time*(S.cond==="storm"?3.4:2.2));
    for (const sgn of [-1,1]){
      const px=W/2+sgn*W*0.20, py=H*0.86;
      const a=-Math.PI/2 + sweep*0.85*sgn;
      ctx.strokeStyle="rgba(10,14,20,.92)"; ctx.lineWidth=5; ctx.lineCap="round";
      ctx.beginPath(); ctx.moveTo(px,py);
      ctx.lineTo(px+Math.cos(a)*H*0.46, py+Math.sin(a)*H*0.46); ctx.stroke();
      ctx.strokeStyle="rgba(60,72,90,.9)"; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(px,py);
      ctx.lineTo(px+Math.cos(a)*H*0.46, py+Math.sin(a)*H*0.46); ctx.stroke();
    }
  }
}
/* cockpit extras wrap: hands, cage, cracks, HUD, wheel styles */
const _drawCockpit = drawCockpit;
drawCockpit = function(ctx,W,H,paint,vib){
  _drawCockpit(ctx,W,H,paint,vib);
  const seatOff=(S.seatHeight-0.5)*H*0.06;
  if (S.rollCage){
    ctx.strokeStyle="rgba(200,210,224,.75)"; ctx.lineWidth=7; ctx.lineCap="round";
    ctx.beginPath(); ctx.moveTo(W*0.06,H); ctx.lineTo(W*0.10,H*0.08); ctx.lineTo(W*0.90,H*0.08); ctx.lineTo(W*0.94,H); ctx.stroke();
    ctx.lineWidth=4;
    ctx.beginPath(); ctx.moveTo(W*0.10,H*0.08); ctx.lineTo(W*0.94,H*0.72); ctx.stroke();
  }
  if (S.harness){
    ctx.strokeStyle="rgba(200,30,30,.85)"; ctx.lineWidth=13;
    ctx.beginPath(); ctx.moveTo(W*0.16,H); ctx.lineTo(W*0.30,H*0.80); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W*0.44,H); ctx.lineTo(W*0.30,H*0.80); ctx.stroke();
  }
  if (P3D.screen()){ /* cracked windshield: when the car in the picture has one */
    ctx.strokeStyle="rgba(230,242,255,.6)"; ctx.lineWidth=1.2;
    const cx0=W*0.68, cy0=H*0.34;
    for (let i=0;i<8;i++){
      const a=i/8*Math.PI*2+0.3;
      ctx.beginPath(); ctx.moveTo(cx0,cy0);
      ctx.lineTo(cx0+Math.cos(a)*W*0.09,cy0+Math.sin(a)*H*0.11); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(cx0,cy0,W*0.035,0,Math.PI*2); ctx.stroke();
  }
  if (S.handsOn){
    const wx=W*0.30, wy=H*0.94+seatOff, wr=Math.min(W,H)*0.30;
    for (const sgn of [-1,1]){
      const a=S.steer*2.1 + (sgn<0?Math.PI*0.92:Math.PI*0.08);
      const hx=wx+Math.cos(a)*wr, hy=wy+Math.sin(a)*wr;
      ctx.fillStyle="#c98d64";
      ctx.beginPath(); ctx.ellipse(hx,hy,wr*0.16,wr*0.20,a,0,Math.PI*2); ctx.fill();
      ctx.fillStyle="#b57a52";
      for (let f=0;f<4;f++){
        ctx.beginPath(); ctx.ellipse(hx+(f-1.5)*wr*0.055,hy-wr*0.13,wr*0.032,wr*0.075,0,0,Math.PI*2); ctx.fill();
      }
      ctx.strokeStyle=paint; ctx.lineWidth=wr*0.13;
      ctx.beginPath(); ctx.moveTo(hx,hy+wr*0.16); ctx.lineTo(hx+sgn*wr*0.35,H+10); ctx.stroke();
    }
  }
  if (S.wheelStyle==="wood"){
    ctx.strokeStyle="rgba(146,96,52,.9)"; ctx.lineWidth=5;
    ctx.beginPath(); ctx.arc(W*0.30,H*0.94+seatOff,Math.min(W,H)*0.30,0,Math.PI*2); ctx.stroke();
  }
  drawWindshieldFx(ctx,W,H);
  if (S.cond==="night"||S.cond==="storm"){ /* HUD speed on windshield */
    ctx.fillStyle="rgba(125,240,190,.92)";
    ctx.font="700 "+Math.max(20,W*0.042)+"px 'IBM Plex Mono',monospace";
    ctx.textAlign="center";
    ctx.fillText(Math.round(Math.abs(S.speed)*2.237)+" mph", W*0.62, H*0.30);
    ctx.font="700 "+Math.max(11,W*0.02)+"px 'IBM Plex Mono',monospace";
    ctx.fillText(GEAR_LABEL(effGear())+" · "+(S.rpm/1000).toFixed(1)+"k", W*0.62, H*0.36);
  }
};

/* ---- mode setup / opponents ---- */
const RIVAL_PACE = [1.14, 1.09, 1.04], RIVAL_LAG = 4;   /* finish times against a clean run in your car */
function resetMegaMode(){
  S.opponents = []; S.peds = []; S.crushed = new Set();
  S.raceDone = false; S.conesHit = 0; S.autocrossTime = 0; S.lastGate = 0; S.cleanGates = 0; S.bendHitAt = -9; S.tandemScore = 0;
  S.meetScore = 0; S.meetRound = 0; S.meetTimer = 0; S.hype = 50;
  if (window.RIDE) RIDE.reset(); if (window.RESCUE) RESCUE.reset();
  S.taxiState = "pickup"; S.taxiDist = (S.d0 || 0) + 420; S.taxiFare = 0; S.taxiTimer = 0;
  S.incidentDist = (S.d0 || 0) + 700; S.fireOut = 0; callOut(); S.sprayLeft = 100; S.planeDist = 30; S.planeAlt = 0;
  S.trainTimer = 12; S.trainPassing = 0; S.bridgeGapAt = 520; S.bridgeWas = null; S.bridgeDone = false;
  S.fuelStationAt = 850; S.tollAt = 1400; S.tollPaid = false; S.cameraAt = (S.d0 || 0) + 650; RING.sync();
  S.weaveScore = 0; S.weaveCombo = 1; S.weaveTimer = 0; S.weaveContacts = 0; S.weaveBest = S.weaveBest||0;
  const mkOpp = (name, dist, lat, speed, color, style)=>({ name, dist, lat, speed, cruise:speed, color, style, braking:false, steer:0, yaw:0, phase:Math.random()*9 });
  if (S.mode === "airace" || S.mode === "championship"){
    S.opponents = [ mkOpp("RIVAL-1",26,-0.66,0,"#2563eb","jdm"),
      mkOpp("RIVAL-2",40,0,0,"#c81e1e","muscle"),
      mkOpp("RIVAL-3",55,0.66,0,"#eab308","supercar") ];
    /* motorcycles race motorcycles, of the kind you ride */
    if (onBike()){ const b = BODIES[S.bodyIdx], kin = BODIES.filter(q => q.bike && (q.like || q.style) === (b.like || b.style)); S.opponents.forEach((o, i) => { const q = kin[(kin.indexOf(b) + 1 + i) % kin.length]; o.style = q.style; o.len = q.len; }); }
    S.raceFinish = 1200;
    /* rivals are matched to your engine and car weight, not to the parts you
       fitted: a clean run is close, and upgrades give you the edge */
    const kgPerHp = effMass() / Math.max(60, peakStats(eng()).pp), par = 13.1 * Math.cbrt(kgPerHp) + RIVAL_LAG;
    const round = S.mode === "championship" ? S.champRound || 1 : 2;
    S.opponents.forEach((o, i) => { const t = par * (RIVAL_PACE[i] - (round - 2) * 0.015), x = S.raceFinish - o.dist;
      o.pull = Math.pow(1.5 * x / Math.pow(t, 1.5), 2) / 2; });
  }
  if (S.mode === "tandem") S.opponents = [ mkOpp("LEAD",34,0,17,"#db2777","jdm") ];
  if (S.mode === "touge") S.opponents = [ mkOpp("TOUGE",58,0,21,"#e5e7eb","jdm") ];
  if (S.mode === "pinkslip"){ const o = mkOpp("PINK",0,-0.75,0,"#7c3aed","muscle"); S.opponents = [o];
    /* a fair match: it runs about what your car does without extra parts, so parts give you the edge. It leaves a blink after the light */
    let q = 8 * Math.cbrt(effMass() / Math.max(60, peakStats(eng()).pp)) + 1;
    try { const t = JSON.parse(JSON.stringify(__tune.now())); t.fit = {}; t.tire = "street"; q = __tune.stats(t).q; } catch(e){}
    const et = q * (0.97 + Math.random() * 0.06) - 0.35; o.pull = Math.pow(1.5 * 402.3 / Math.pow(et, 1.5), 2) / 2; o.react = 0.22 + Math.random() * 0.25; }
  if (S.mode === "meet") S.meetTarget = [2600,4200];
}
function megaObjective(){
  const mph = Math.round(Math.abs(S.speed)*2.237);
  switch (S.mode){
    case "rushhour": return "Rush hour · near misses " + S.nearMiss;
    case "highway": return "Highway" + (S.tollAt > S.distance ? " · toll in " + roadFar(S.tollAt-S.distance) : "") + (S.fuelStationAt > S.distance ? " · gas in " + roadFar(S.fuelStationAt-S.distance) : "");
    case "weave": return "Highway Weave · score " + Math.round(S.weaveScore||0) + " · combo ×" + (S.weaveCombo||1).toFixed(1) +
      " · best " + Math.round(S.weaveBest||0);
    case "mountain": return "Mountain · " + roadFar(S.distance - (S.d0 || 0))+ " driven";
    case "coast": return "Beach coast";
    case "runway": return "Runway · plane " + (S.planeDist>=S.distance?"ahead ":"behind ") + roadFar(Math.abs(S.planeDist-S.distance));
    case "stunt": return "Stunt park";
    case "meet": return "Car meet · rev battle round " + (S.meetRound+1) + " · score " + Math.round(S.meetScore) + " · hype " + Math.round(S.hype) + "%";
    case "mechanic": return "Mechanic bay · tap parts in the panel · rev it on the lift";
    case "offroad": return "Off-road · dirt " + Math.round((S.dirtLevel||0)*100) + "%";
    case "rally": return "Rally · " + (S.rallyNote || "listen for pace notes");
    case "autocross": return "Autocross · " + S.autocrossTime.toFixed(1) + " s · cones hit " + S.conesHit + " (+2 s each)";
    case "airace": return "Race · place " + S.racePos + " of 4 · " + roadFar((S.raceFinish||1200)-S.distance) + " to go";
    case "championship": return "Championship round " + S.champRound + "/3 · place " + S.racePos + " · points " + S.champPoints;
    case "tandem": return "Drift tandem · score " + Math.round(S.tandemScore) + "";
    case "touge": return "Rival " + roadFar((S.opponents[0]?.dist||0)-S.distance) + " ahead";
    case "pinkslip": if (S.dragState === "staging") return "Get ready. Lights in " + Math.max(0, 2 - S.dragTimer).toFixed(1) + " s"; if (S.dragState === "lights") return "Wait for the green light"; if (S.dragState === "foul") return "You left too early. Restart to try again";
      return "Pink slip · win " + fmtMoney(payOf(S.pinkBet)) + " or lose " + fmtMoney(S.pinkBet);
    case "taxi": return "Taxi · " + (S.taxiState==="pickup"?"pickup":"drop-off") + " in " +
      roadFar(S.taxiDist-S.distance) + (S.taxiFare > 0 ? " · fare " + fmtMoney(payOf(S.taxiFare)) : "");
    case "ambulance": return "Ambulance · " + (window.RESCUE && RESCUE.carry ? "hospital" : "accident") + " in " + roadFar(S.incidentDist-S.distance) + " · " + Math.round(callTime()) + " s";
    case "fire": return "Fire truck · fire in " + roadFar(S.incidentDist-S.distance) + " · water " + Math.round(S.sprayLeft) + "%";
    case "monster": return "Monster crush · cars crushed " + (S.crushed?S.crushed.size:0) + "";
    case "train": return S.trainPassing>0 ? "Train passing. Stop!" : "Train crossing ahead";
    case "drawbridge": return "Drawbridge in " + roadFar(S.bridgeGapAt-S.distance);
    default: return null;
  }
}
/* ambulance and fire: a clock runs from the call. par is a quick but sane drive there; the pay goes from 70% late to 130% early */
function callOut(){ S.callAt = S.time; S.callPar = 7 + Math.max(0, S.incidentDist - S.distance) / 21; S.callTook = 0; }
const callTime = () => S.callTook || Math.max(0, S.time - (S.callAt || 0));
const callPay = n => Math.round(n * clamp(1.3 - 0.6 * clamp(callTime() / Math.max(1, S.callPar || 1) - 0.8, 0, 1), 0.7, 1.3));
const MISS_STOP = 70;   /* metres past a stop before a new one is given; closer than that you can reverse */
/* ---- mega physics ---- */
function megaPhysics(dt){
  const mph = Math.abs(S.speed)*2.237;
  S.odometer += Math.abs(S.speed)*dt/1000; S.carKm += Math.abs(S.speed)*dt/1000; CARS.drive(dt);
  S.trip += Math.abs(S.speed)*dt/1000;
  S.boostPeak = Math.max(S.boostPeak||0, S.boost);
  S.gForce = clamp(Math.abs(S.latAccel||0)/9.81, 0, 1.6);
  S.slowMeter = clamp((S.slowMeter||0) + dt*2.4, 0, 100);
  /* signal auto-cancel lives in physics(): cancels after a real turn */
  /* battery / dirt / coolant / fire / alarm */
  if (!S.engineOn) S.battery = clamp(S.battery - dt*0.004*(WEA.night()?2:1), 10.2, 12.8);
  else S.battery = clamp(S.battery + dt*0.02, 10.2, 12.8);
  /* dirt: full in about 1.5 minutes off-road, 4 in snow, 9 on dry road (at 40 mph). Rain rinses it off, yours and
     everybody's: a filthy car is clean in about 50 s, 30 in a storm, sooner at speed, slower where the wheels still throw mud */
  if (wetFx.raining()){
    const v = Math.min(1, Math.abs(S.speed)/25), k = dt*0.0275*WEA.rain, was = S.dirtLevel;
    for (const c of S.traffic || []) if (c.dirt) c.dirt = Math.max(0, c.dirt - k*1.4);
    if (was > 0){ if (was > 0.35) S.rinsing = true;
      S.dirtLevel = Math.max(0, was - k*(1 + 0.5*v)*(S.mode === "offroad" || S.mode === "rally" ? 1 - 0.45*v : 1));
      if (!S.dirtLevel && S.rinsing){ S.rinsing = false; say(rideWord("The rain washed your car clean.")); } } }
  else { const was = S.dirtLevel, rate = S.mode === "offroad" || S.mode === "rally" ? 0.012 : S.mode === "dyno" ? 0 : S.cond === "snow" ? 0.0042 : 0.0019;
    S.dirtLevel = clamp(was + dt*rate*Math.min(2, Math.abs(S.speed)/18), 0, 1);
    if (was < 0.6 && S.dirtLevel >= 0.6) say(rideWord("Your car is filthy. The car wash is in the Garage.")); }
  if (S.temp > 122 && !S.coolantLow && Math.random() < dt*0.05){ S.coolantLow = true; say("Coolant low — steam from the hood! Fix it in the Garage."); }
  if (S.coolantLow && Math.random() < dt*8)
    smoke.push({ x:roadW/2+(Math.random()-0.5)*roadW*0.24, y:roadH*0.80, r:12+Math.random()*16, life:1, vx:(Math.random()-0.5)*20 });
  if (S.alarmOn && S.time > (S.alarmUntil || 0)) S.alarmOn = false;      /* it gives up after a few chirps */
  if (S.alarmOn && Math.random() < dt*1.4 && !sfx("car_alarm")) chirp(2);
  if (S.chains && mph > 45 && S.tireSet !== "winter" && !DBG.god){        /* made for 30 mph on snow; held fast they break */
    S.chainT = (S.chainT||0) + dt * clamp((mph - 40) / 20, 0.25, 2);
    if (S.chainT > 2 && !S.chainSaid){ S.chainSaid = 1; say("The snow chains are thrashing. Stay under " + roadPace(45) + " or they snap.", true); }
    if (S.chainT > 14){ S.chains = false; S.chainT = S.chainSaid = 0; S.shake = Math.max(S.shake, 0.5); CARS.hit("side"); S.damage = Math.min(100, S.damage + 2); audioClunk(1.1); say("The snow chains snapped. The parts store has new ones.", true); }
  } else if (S.chainT > 0){ S.chainT = Math.max(0, S.chainT - dt); if (!S.chainT) S.chainSaid = 0; }
  seasonTick(mph);
  checkLicense(dt);
  /* storm lightning */
  S.lightning = WEA.flash;                       /* strikes and their thunder: 36e */
  /* context action */
  let ctxLabel = "", ctxFn = null;
  const stopped = Math.abs(S.speed) < 1.2;
  if (S.engineFire){
    ctxLabel = "EXTINGUISH (" + S.extinguisher + ")";
    ctxFn = ()=>{
      if (window.BURN) return BURN.spray();      /* 99h2 */
      if (S.extinguisher > 0){ S.extinguisher--; S.engineFire = false; S.alarmOn = false;
        say("Fire out. That was close — repair it in the Garage."); }
      else say("Extinguisher empty! Buy a refill in Shop.");
    };
  } else if (S.pull || S.help){
    /* pulling in, or help is at work: nothing to press */
  } else if (S.mode === "taxi" && Math.abs(S.distance-S.taxiDist) < 16 && stopped && !(window.RIDE && RIDE.busy)){
    ctxLabel = S.taxiState === "pickup" ? "🚕 Pick up passenger" : "🚕 Drop off · collect fare";
    const ride = mood=>{
      if (S.taxiState === "pickup"){
        S.taxiState = "dropoff"; S.taxiDist = S.distance + 650 + Math.random()*500;
        S.taxiFare = 90 + Math.round(Math.random()*80); S.taxiTimer = 0;
        if (mood === undefined) say("Passenger in! Drop-off ahead — smooth + fast = tip.");
      } else {
        const tip = Math.max(0, Math.round(70 - S.taxiTimer*0.7 - S.damage*0.4) * (mood === undefined ? 1 : mood));
        earnMoney(S.taxiFare + tip, "taxi"); S.score += 200;
        if (mood === undefined) say("Fare " + fmtMoney(payOf(S.taxiFare)) + " + tip " + fmtMoney(payOf(tip)) + ". Next pickup ahead."); else RIDE.paid = [payOf(S.taxiFare), payOf(tip)];
        S.taxiState = "pickup"; S.taxiDist = S.distance + 380 + Math.random()*320; S.taxiFare = 0;
      }
    };
    ctxFn = ()=>{ if (window.RIDE && RIDE.scene()) RIDE.go(ride); else ride(); };      /* 98t5 shows it, then calls ride */
  } else if (S.mode === "fire" && Math.abs(S.distance-S.incidentDist) < 34 && stopped && S.sprayLeft > 0){
    ctxLabel = "HOLD TO SPRAY";
    ctxFn = ()=>{};
  } else if (S.mode === "ambulance" && Math.abs(S.distance-S.incidentDist-5) < 17 && stopped && !(window.RESCUE && RESCUE.busy)){
    ctxLabel = window.RESCUE && RESCUE.carry ? "✚ Hand over the patient" : "✚ Treat + load patient";
    ctxFn = ()=>{ if (window.RESCUE && RESCUE.scene()) RESCUE.go(treat, callPay, callTime); else treat(); };      /* 98t6 shows it, then calls treat */
    const treat = (pay0, took0)=>{
      const pay = pay0 || callPay(420), took = took0 === undefined ? Math.round(callTime()) : took0; earnMoney(pay,"ambulance"); S.score += 350;
      say((pay > 420 ? "There in " + took + " s, that saved them! +" : "Patient stable after " + took + " s. +") + fmtMoney(payOf(pay)) + ". Next call ahead.");
      S.incidentDist = S.distance + 800 + Math.random()*500; callOut();
    };
  } else if (!S.barnFound && (S.mode==="freeroam"||S.mode==="coast") && Math.abs(S.distance - S.barnAt) < 34 && stopped){
    ctxLabel = "Check the barn";
    ctxFn = ()=>{
      S.barnFound = true; $("barnText").textContent = "You found it. The barn is empty now.";
      const prize = [()=>{earnMoney(900,"barn");return fmtMoney(payOf(900)) + " in a toolbox";},
        ()=>{S.ownedLooks["finish:shift"]=true;return "a colour-shift paint finish, yours in the garage";},
        ()=>{S.turboSize=2;return "a big turbo, fitted free";}][Math.floor(Math.random()*(onBike() ? 2 : 3))]();
      say("Barn find: " + prize + "!", true); chirp(3);
    };
  }
  if ((!ctxLabel || /barn/.test(ctxLabel)) && GAS.near() && S.fuel < 99){ ctxLabel = eng().electric ? "Pull in to charge" : "Pull in for gas"; ctxFn = GAS.pullIn; }
  if (!ctxLabel && window.OUT){ const q = OUT.near(); if (q){ ctxLabel = "Pull in to " + q.say; ctxFn = () => OUT.enter(q.id); } }
  if (!ctxLabel && window.ONFOOT){ const q = ONFOOT.near(); if (q){ ctxLabel = q.say; ctxFn = ONFOOT.out; } }
  S.contextLabel = ctxLabel; S.contextAction = ctxFn;
  /* fire spraying (hold) */
  if (S.mode === "fire" && S.spraying && Math.abs(S.distance-S.incidentDist) < 40 && stopped && S.sprayLeft > 0){
    S.sprayLeft = Math.max(0, S.sprayLeft - dt*16);
    S.fireOut = (S.fireOut||0) + dt; if (!S.callTook) S.callTook = callTime();
    if (Math.random() < dt*24)
      smoke.push({ x:roadW/2+(Math.random()-0.5)*roadW*0.4, y:roadH*0.62, r:16+Math.random()*22, life:0.8, vx:(Math.random()-0.5)*60 });
    burst({type:"highpass",freq:3200,gain:0.05,dur:0.12});
    if (S.fireOut > 4.5){
      const pay = callPay(520), took = Math.round(callTime()); S.fireOut = 0; earnMoney(pay,"fire"); S.score += 400; S.sprayLeft = 100;
      say("Fire out! You were there in " + took + " s. +" + fmtMoney(payOf(pay)) + ". Next call ahead.");
      S.incidentDist = S.distance + 850 + Math.random()*500; callOut();
    }
  }
  if (S.mode === "taxi") S.taxiTimer += dt;
  /* drove well past the stop: hand out a new one instead of leaving it behind you */
  if (S.mode === "taxi" && S.distance > S.taxiDist + MISS_STOP){
    const pk = S.taxiState === "pickup"; S.taxiDist = S.distance + (pk ? 380 : 320) + Math.random()*200;
    say(pk ? "You drove past them. Next pickup in " + roadFar(S.taxiDist - S.distance) + "."
           : "You missed the drop-off. Turning round costs time: it is now " + roadFar(S.taxiDist - S.distance) + " ahead.", true);
  }
  if ((S.mode === "ambulance" || S.mode === "fire") && S.distance > S.incidentDist + MISS_STOP){
    S.incidentDist = S.distance + 500 + Math.random()*300; S.fireOut = 0;
    callOut(); say((window.RESCUE && RESCUE.carry ? "You drove past the hospital. The next one is in " : "You drove past it. Next call in ") + roadFar(S.incidentDist - S.distance) + ". Brake early.", true);
  }
  /* speed camera */
  if (["city","highway","rushhour"].includes(S.mode) && Math.abs(S.distance-S.cameraAt) < 3){
    const limit = Math.round(speedLimit() * 2.237);
    if (mph > limit + 9){
      const fine = Math.round(60 + (mph-limit)*4);
      S.money = Math.max(0,S.money-fine); S.bills += fine; refreshMoneyUI();
      say("📸 Speed camera! " + roadPace(mph) + " where the limit is " + limitText() + ". Fine " + fmtMoney(fine) + ".", true);
      beep(1320,0.12,0.06); crime(0.35, "Speed camera");
    }
    S.cameraAt = S.distance + 900 + Math.random()*800;
  }
  /* toll */
  if (S.mode === "highway" && Math.abs(S.distance-S.tollAt) < 4 && !S.tollPaid){
    if (mph < 22){
      if (S.money >= 4){ S.money -= 4; refreshMoneyUI(); say("Toll paid $4. Go."); }
      S.tollPaid = true;
    } else {
      const fine = 85; S.money = Math.max(0,S.money-fine); S.bills += fine; refreshMoneyUI();
      say("Ran the toll at " + roadPace(mph) + ". Fine " + fmtMoney(fine) + "!", true); crime(0.5, "Ran the toll");
      S.tollPaid = true;
    }
    if (!RING.on()) setTimeout(()=>{ S.tollAt = S.distance + 1600; S.tollPaid = false; }, 4000);
  }
  /* fuel station / camera markers recycle */
  if (RING.on()) RING.sync(); else if (S.distance > S.fuelStationAt + 220) S.fuelStationAt = S.distance + 1300 + Math.random()*900;
  /* pedestrians */
  if (window.PEOPLE) PEOPLE.step(dt);
  else if (["city","coast","rushhour","taxi"].includes(S.mode)){
    if (S.peds.length < 5 && Math.random() < dt*0.5)
      S.peds.push({ dist:S.distance+120+Math.random()*110, lat:(Math.random()<0.5?-1.25:1.25),
        dir:0, phase:Math.random()*9, color:["#c81e1e","#2563eb","#eab308","#0d9488"][Math.floor(Math.random()*4)], state:"wait" });
    for (let i=S.peds.length-1;i>=0;i--){
      const pd=S.peds[i], rel=pd.dist-S.distance;
      if (rel < -14){ S.peds.splice(i,1); continue; }
      if (pd.state==="wait" && rel < 85){ pd.state="cross"; pd.to = pd.lat > 0 ? -1.25 : 1.25; }   /* the side they started for, so nobody turns round halfway */
      if (pd.state==="cross"){
        const target = pd.to;
        const speed = rel < 26 && Math.abs(pd.lat-S.lat) < 0.6 ? 2.6 : 0.85;   // hurry if you're coming
        pd.lat += Math.sign(target-pd.lat) * speed * dt * 0.24;
        if (Math.abs(pd.lat-target) < 0.1) pd.state="done";
        if (Math.abs(rel) < 3.4 && Math.abs(pd.lat-S.lat) < 0.30 && Math.abs(S.speed) > 2){
          pd.state="done"; pd.lat += Math.sign(pd.lat-S.lat||1)*0.8;   // they jump clear
          const fine = 240; S.money=Math.max(0,S.money-fine); S.bills+=fine; refreshMoneyUI();
          say("Too close to a pedestrian! Fine " + fmtMoney(fine) + " — brake for crosswalks.", true);
          honk(0.6,false); S.score = Math.max(0,S.score-250); crime(0.5, "Nearly hit someone");
        }
      }
    }
  } else S.peds.length = 0;
  /* opponents */
  let ahead = 0;
  for (const o of S.opponents){
    const rel = o.dist - S.distance;
    if (rel > 0) ahead++;
    let target = o.cruise;
    if (S.mode === "airace" || S.mode === "championship" || o.career){
      target = o.cruise * (rel > 90 ? 0.90 : rel < -60 ? 1.06 : 1);   // rubber band
      o.lat += Math.sin(S.time*0.5+o.phase)*dt*0.10;
      o.lat = clamp(o.lat,-0.85,0.85);
    }
    if (S.mode === "tandem"){
      target = 16 + Math.sin(S.time*0.45)*3.5;
      o.lat = Math.sin(S.time*0.45)*0.62;
      o.yaw = Math.cos(S.time*0.45)*0.62;
      o.steer = -Math.cos(S.time*0.45)*0.7;
      const gap = rel;
      if (Math.abs(S.yaw) > 0.3 && gap > 7 && gap < 42){
        const pts = dt * 60 * (1 - Math.abs(gap-20)/26);
        S.tandemScore += Math.max(0,pts); S.score += Math.max(0,pts);
        if (Math.random() < dt*0.4) say("Tandem! Stay glued — " + Math.round(S.tandemScore) + " pts");
      }
    }
    if (S.mode === "touge" && !o.career){
      target = 20 - Math.abs(curveAt(o.dist))*2.4 + (rel > 90 ? -2 : rel < 18 ? 2.5 : 0);
      o.lat = clamp(Math.sin(o.dist*0.01)*0.55,-0.8,0.8);
      if (rel < -6 && !S.raceDone){
        S.raceDone = true; earnMoney(650,"touge"); S.score += 500;
        RACE_END({ name:"Mountain duel", place:1, text:"You passed your rival", cash:650 });
      }
    }
    if (S.mode === "pinkslip"){
      if (S.dragState === "green" && S.time - S.dragGreenAt > o.react || o.speed > 0 && o.dist < 440) o.speed += Math.min(8.5, o.pull / Math.max(4, o.speed)) * dt;
      else o.speed = Math.max(0, o.speed - 6*dt);
      o.dist += o.speed*dt;
      if (S.distance >= 402 && !S.raceDone){
        S.raceDone = true;
        if (S.distance >= o.dist){ earnMoney(S.pinkBet,"pink slip"); RACE_END({ name:"Pink slip drag", place:1, text:"Their cash is yours", cash:S.pinkBet }); }
        else { S.money = Math.max(0,S.money-S.pinkBet); refreshMoneyUI(); RACE_END({ name:"Pink slip drag", place:2, text:"They were faster", cash:-S.pinkBet }); }
      }
      continue;
    }
    if (BEND_MODES[S.mode]){ const b = nextBend(o.dist), sf = bendSafe(b) * (o.career ? 0.78 : 0.95);      /* they slow down for bends as you do */
      target = Math.min(target, b.start > o.dist ? Math.sqrt(sf * sf + 14 * (b.start - o.dist)) : sf); }
    o.braking = o.pull ? false : target < o.speed - 1.2;
    /* same power all the way, so they pull away hard and then gain slowly, like a real car */
    if (o.pull) o.speed += Math.min(7.5, o.pull * (rel > 90 ? 0.8 : rel < -60 ? 1.15 : 1) / Math.max(4, o.speed)) * dt;
    else o.speed += clamp(target-o.speed,-7*dt,(o.career ? 2.0 + 4.4*Math.max(0, 1 - o.speed/o.cruise) : 3.4)*dt);
    o.dist += o.speed*dt;
    /* fair bump */
    if (!(o.career && S.distance < 25) && Math.abs(rel) < 4.4 && Math.abs(o.lat-S.lat) < 0.42 && Math.abs(S.speed) > 3 && (o.bumpCd||0) <= 0){
      o.bumpCd = 2; S.speed *= 0.88; o.speed *= 0.94; S.shake = Math.max(S.shake,0.5);
      S.damage = Math.min(100,S.damage+4); audioClunk(1.1); say("Contact with " + o.name + "! Keep it clean.");
    }
    o.bumpCd = Math.max(0,(o.bumpCd||0)-dt);
  }
  if (S.mode === "airace" || S.mode === "championship"){
    S.racePos = ahead + 1;
    if (S.distance >= (S.raceFinish||1200) && !S.raceDone){
      S.raceDone = true;
      const pts = [500,320,200,120][S.racePos-1] || 100;
      const cash = [1000,550,350,200][S.racePos-1] || 150, name = S.mode === "championship" ? "Championship, round " + S.champRound + " of 3" : "Circuit race";
      S.score += pts; earnMoney(cash,"race");
      if (S.mode === "championship"){
        S.champPoints += [25,18,15,12][S.racePos-1] || 10;
        RACE_END({ name, place:S.racePos, of:4, text:S.champPoints + " points" + (S.champRound < 3 ? " so far" : ", season over"), cash, again:S.champRound < 3 ? "Round " + (S.champRound + 1) : "New season" });
        S.champRound = S.champRound >= 3 ? 1 : S.champRound+1;
        if (S.champRound === 1) S.champPoints = 0;
      } else RACE_END({ name, place:S.racePos, of:4, text:"", cash });
      }
  }
  /* meet rev battle */
  if (S.mode === "meet"){
    S.meetTimer += dt;
    /* parked in neutral: the pedal sets the revs, so a thumb can hold them in the band */
    if (S.gear !== 0 || S.autoSel !== 0 || S.pendingGear !== null){ S.gear = 0; S.autoSel = 0; S.pendingGear = null; refreshGearUI(); }
    if (S.engineOn){ const e = eng(), aim = e.idle + (e.redline - e.idle) * clamp(S.throttle, 0, 1) * 1.02, up = aim > (S.meetRpm || 0);
      S.meetRpm = (S.meetRpm || S.rpm) + (aim - (S.meetRpm || S.rpm)) * (1 - Math.exp(-dt / (up ? 0.16 : 0.26))); S.rpm = S.meetRpm; } else S.meetRpm = 0;
    const inBand = S.rpm >= S.meetTarget[0] && S.rpm <= S.meetTarget[1] && S.throttle > 0.08;
    if (inBand){
      S.meetScore += dt*42; S.hype = clamp(S.hype+dt*9,0,100); S.score += dt*20;
    } else S.hype = clamp(S.hype-dt*3.2,0,100);
    if (S.meetTimer > 14){
      S.meetTimer = 0; S.meetRound++;
      const base = eng().redline*(0.38+Math.random()*0.34);
      S.meetTarget = [base, base+eng().redline*0.20];
      if (S.meetRound === 1) S.meetPaid = 0;
      const won = S.meetScore - (S.meetPaid || 0); S.meetPaid = S.meetScore;      /* each round pays for itself only */
      const pay = Math.round(won*0.3) * (S.season==="spring"?2:1);
      if (pay > 25){ earnMoney(pay,"rev battle"); say("Round " + S.meetRound + " — crowd pays " + fmtMoney(payOf(pay)) + "! New target band."); }
      else say("Round " + (S.meetRound+1) + " — new rev target. Hold it in the green!");
      if (Math.random() < 0.6) honk(0.35,false);
    }
    S.speed *= Math.exp(-dt*2.5);
  }
  /* runway plane */
  if (S.mode === "runway"){
    S.planeDist += (S.planeDist < 500 ? 26 + S.planeDist*0.05 : 58) * dt;
    S.planeAlt = clamp((S.planeDist-520)*0.10, 0, 60);
    if (S.planeDist > 1600){ S.planeDist = S.distance - 60; S.planeAlt = 0; }
    if (S.distance > 900 && !S.raceDone){
      S.raceDone = true;
      const won = S.distance > S.planeDist;
      if (won) earnMoney(500,"runway");
      RACE_END({ name:"Runway", place:won ? 1 : 2, text:won ? "You outran the plane" : "The plane took off first", cash:won ? 500 : 0 });
    }
  }
  /* autocross */
  if (S.mode === "autocross" && Math.abs(S.speed) > 1){
    S.autocrossTime += dt;
    const gateIdx = Math.floor(S.distance/34);
    if (gateIdx !== S.lastGate){
      S.lastGate = gateIdx;
      const lat = (gateIdx%2===0) ? -0.55 : 0.55;
      if (gateIdx < 1) S.cleanGates = 0;
      else if (Math.abs(S.lat-lat) > 0.36){          /* the cones stand 0.34 either side of the gate */
        S.cleanGates = 0; S.speed *= 0.88; S.conesHit++; S.autocrossTime += 2; audioClunk(1, "cone"); say("Cone! +2 s. Slalom through the gates.");
      } else if (++S.cleanGates % 8 === 0){
        earnMoney(60,"autocross"); say("Clean section +" + fmtMoney(payOf(60)) + " · " + S.autocrossTime.toFixed(1) + " s");
      }
    }
  }
  /* drawbridge */
  if (S.mode === "drawbridge" && !S.bridgeDone && Math.abs(S.distance-S.bridgeGapAt) < 3){
    if (mph > 52){
      S.airborne = true; S.airVy = Math.abs(S.speed)*0.20; S.bridgeDone = true;
      S.bridgeJump = true;   /* paid on landing, see the airborne code in 35 */
      say("FLYING THE DRAWBRIDGE!");
      S.bridgeWas = S.bridgeGapAt; S.bridgeGapAt = S.distance + 1100; S.bridgeDone = false;
    } else {
      S.speed *= 0.35; S.damage = Math.min(100,S.damage+10); S.shake = 1;
      say("Too slow — you dropped into the gap edge! It takes " + roadPace(52) + " to fly it.", true);
      S.bridgeWas = S.bridgeGapAt; S.bridgeGapAt = S.distance + 700;
    }
  }
  /* train */
  if (S.mode === "train"){
    S.trainTimer -= dt;
    if (S.trainTimer <= 0 && S.trainPassing <= 0){ S.trainPassing = 7; S.trainTimer = 26; say("Train coming — barriers down!", true); }
    if (S.trainPassing > 0){
      S.trainPassing -= dt; const there = 7 - S.trainPassing > 1.7;          /* before that only the barriers are down (64: the train needs 1.8 s to the road) */
      const crossDist = Math.floor(S.distance/640)*640+320;
      const nose = S.distance + carLen()/2 - crossDist, tail = nose - carLen(), fits = nose > -1.6 && tail < 1.6 && !DBG.god;
      if (there && fits && !S.trainAt && !S.wreck) trainWreck(crossDist, nose);
      else if (!there && !S.trainHit && !S.trainAt && nose > -4.6 && nose < 3 && S.speed > 3){       /* through the barrier, just ahead of the train */
        S.trainHit = true; S.speed *= 0.9; S.shake = Math.max(S.shake, 0.5); CARS.hit("front"); S.damage = Math.min(100, S.damage + 5); if (window.sfx) sfx("crunch", { gain:.5 }); say("You broke the barrier! The train is coming.", true); }
      if (Math.random() < dt*0.8) honk(0.9,true);
    } else S.trainHit = false;
  }
  /* monster crush */
  if (S.mode === "monster"){
    const idx = Math.floor(S.distance/85);
    const cz = idx*85+55;
    const lat = [-0.5,0.25,0.75][Math.abs(idx)%3];
    if (Math.abs(S.distance-cz) < 4.5 && Math.abs(S.lat-lat) < 0.55 && !S.crushed.has(idx)){
      if (BODIES[S.bodyIdx].style === "monster"){
        S.crushed.add(idx); S.score += 300; earnMoney(40,"crush");
        S.shake = Math.max(S.shake,0.6); audioClunk(1.5); say("CRUSHED! +300 · +" + fmtMoney(payOf(40)) + " · total " + S.crushed.size);
        S.speed *= 0.82;
      } else if (Math.abs(S.speed) > 3){
        S.speed *= 0.4; S.damage = Math.min(100,S.damage+9); S.shake = 0.9;
        say("That's a parked car, not a ramp — you need the Monster body.");
        S.crushed.add(idx);
      }
    }
  }
  /* rally pace notes */
  if (S.mode === "rally"){
    const b = nextBend(S.distance), side = b.dir > 0 ? "right" : "left";
    const note = b.start - S.distance > 40 + S.speed * 2.6 ? "Flat out, keep it pinned"
      : b.name === "Hairpin" ? "Hairpin " + side + ", brake hard!" : b.name === "Tight" ? "Tight " + side + ", lift and turn in" : "Easy " + side + ", hold it";
    if (note !== S.rallyNote && S.time - S.rallyNoteAt > 1.5){
      S.rallyNote = note; S.rallyNoteAt = S.time;
      say((onBike() ? "Your notes: " : "Co-driver: ") + note); beep(660,0.07,0.04);
      try{
        if (S.voiceNotes && !onBike() && window.speechSynthesis){
          const u = new SpeechSynthesisUtterance(note); u.rate = 1.25; u.volume = 0.7;
          speechSynthesis.cancel(); speechSynthesis.speak(u);
        }
      }catch(e){}
    }
  }
  /* highway weave scoring */
  if (S.mode === "weave"){
    S.weaveTimer = Math.max(0,(S.weaveTimer||0)-dt);
    if (S.weaveTimer <= 0) S.weaveCombo = Math.max(1,(S.weaveCombo||1)-dt*0.35);
    if (mph >= 80) S.weaveScore += dt * (mph-70) * 0.9 * (S.weaveCombo||1);
    S.weaveBest = Math.max(S.weaveBest||0, S.weaveScore||0);
  }
  /* wrong way */
  S.revM = S.speed < 0 && !S.pull ? (S.revM || 0) - S.speed*dt : 0;        /* metres in reverse: backing up to a door is no wrong way */
  const wrong = S.revM > 40 && ["airace","championship","highway","weave"].includes(S.mode);
  if (wrong && !S.wrongWay) say("WRONG WAY!");
  S.wrongWay = wrong;
}
/* hundreds of tons don't stop for a car: it is thrown back off the track and nothing on it works any more. Only a tow truck moves it */
function trainWreck(at, nose){
  S.trainAt = S.bodyIdx + 1; S.airborne = false; S.wreck = null; S.engineFire = false; if (nose < 6) S.distance -= Math.max(0, nose + 1.6);
  SMASH.wreck(Math.abs(S.speed) > 12 ? "roll" : "spin", 16, 1, true); if (S.wreck){ S.wreck.turns = 1; S.wreck.v0 = nose < 6 ? -5 : 9; S.wreck.side = 1.6; }
  for (const w of ["front", "side", "front", "side", "rear"]) CARS.hit(w); S.damage = 100; S.shake = 1; S.engineOn = false; S.stalled = true; S.headlightOut = true; if (!S.flatTire) SMASH.blow("f", "crash", true); refreshStartUI();
  if (window.sfx){ sfx("crunch", { gain:1 }); sfx("metal_drop", { gain:1 }); } say("The train hit you. The car is finished.", true);
}
/* near-miss tiers for weave (called from traffic pass via score hook) */
const _earnMoney = earnMoney;
earnMoney = function(n, why){
  if (why === "near miss" && S.mode === "weave"){
    const mph = Math.abs(S.speed)*2.237;
    if (mph >= 80){
      S.weaveCombo = Math.min(12,(S.weaveCombo||1)+0.5);
      S.weaveTimer = 6;
      const pts = Math.round((mph>=140?500:mph>=110?300:180) * S.weaveCombo);
      S.weaveScore = (S.weaveScore||0) + pts;
      say("WEAVE near miss +" + pts + " · combo ×" + S.weaveCombo.toFixed(1) + " · +" + fmtMoney(payOf(n)));
    }
  }
  _earnMoney(n, why);
};

/* ---- gear graph / garage house / backup cam / leaderboard ---- */
function drawGearGraph(){                                      /* how fast each gear goes at the red line; the gear in use is lit */
  const A = chartArea($("gearGraphCanvas")); if (!A) return; const { x, w, h } = A, E = eng(), kmh = S.units === "kmh", n = Math.min(8, window.carGears ? carGears() : 6), v = Array.from({ length:n }, (_, i) => E.redline * 2 * Math.PI / 60 / Math.abs(effRatio(i + 1)) * WHEEL_R * (kmh ? 3.6 : 2.237)), top = Math.max(...v), bh = Math.min(20, (h - 8) / n - 3), step = (h - 6) / n;
  x.textBaseline = "middle"; v.forEach((q, i) => { const y = 3 + step * i + (step - bh) / 2, on = effGear() === i + 1, bw = q / top * (w - 100); x.fillStyle = "#171c23"; x.beginPath(); x.roundRect(28, y, w - 100, bh, 4); x.fill(); x.fillStyle = on ? A.accent : "#4b6f94"; x.beginPath(); x.roundRect(28, y, bw, bh, 4); x.fill();
    x.font = "800 14px " + A.font; x.textAlign = "center"; x.fillStyle = on ? A.accent : "#cfd6de"; x.fillText(i + 1, 14, y + bh / 2 + 1); x.textAlign = "left"; x.font = "700 13px " + A.font; x.fillStyle = "#eef3f8"; x.fillText(Math.round(q) + (kmh ? " km/h" : " mph"), 28 + bw + 7, y + bh / 2 + 1); }); x.textBaseline = "alphabetic";
}
/* both charts are painted when their page opens or changes shape */
if (window.ResizeObserver) new ResizeObserver(() => { const go = () => { drawTorqueCurve(); drawGearGraph(); }; go(); if (document.fonts) document.fonts.ready.then(go); }).observe($("torqueCanvas"));
function drawBackupCam(){
  const view = $("backupView"), cv = $("backupCanvas");
  if (!view || !cv) return;
  const show = effGear() < 0 || S.mode === "parking";
  view.classList.toggle("show", show);
  if (!show) return;
  if ($("backupLabel")) $("backupLabel").textContent = S.mode === "parking" ? "360° PARKING VIEW" : "REAR CAM";
  if (S.mode !== "parking" && window.SCENES && SCENES.rear()) return;
  const ctx = cv.getContext("2d"), W = cv.width, H = cv.height;
  ctx.fillStyle = "#141a24"; ctx.fillRect(0,0,W,H);
  if (S.mode === "parking"){
    ctx.fillStyle = "#2e333b"; ctx.fillRect(W*0.06,10,W*0.72,H-20);
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 3;
    for (let i=0;i<4;i++){ ctx.beginPath(); ctx.moveTo(W*(0.14+i*0.24),10); ctx.lineTo(W*(0.14+i*0.24),H-10); ctx.stroke(); }
    ctx.fillStyle = S.parkDone ? "rgba(53,208,127,.8)" : "rgba(53,208,127,.4)";
    ctx.fillRect(W*0.62,H*0.10,W*0.24,H*0.30);
    if (onBike()) BIKES.top(ctx, W/2 + S.lat*W*0.20, H*0.62 - clamp(S.distance,-10,40)*H*0.0154, H*0.26, -S.yaw*0.7);
    else drawCarTop(ctx, W/2 + S.lat*W*0.20, H*0.58 + clamp(S.distance,-20,10)*H*0.012, H*0.52, S.look.paint, { yaw:-S.yaw*0.7 });
  } else {
    const g = ctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,"#2c3e5c"); g.addColorStop(0.45,"#4b5058"); g.addColorStop(1,"#22262e");
    ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
    ctx.fillStyle = "#333942";
    ctx.beginPath(); ctx.moveTo(W*0.30,H*0.42); ctx.lineTo(W*0.70,H*0.42); ctx.lineTo(W*0.98,H); ctx.lineTo(W*0.02,H); ctx.closePath(); ctx.fill();
    /* guide lines */
    for (const [off,col] of [[-0.30,"#35d07f"],[0,"#ffb02e"],[0.30,"#ff453a"]]){
      ctx.strokeStyle = col; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(W/2+off*W*0.4,H*0.46); ctx.lineTo(W/2+off*W,H); ctx.stroke();
    }
    for (const c of S.traffic){
      const rel = S.distance - c.dist;
      if (rel > 1 && rel < 42){
        const sc = clamp(26/rel,0.35,2.4);
        drawCarFront(ctx, W/2+(c.lat-S.lat)*W*0.34, H*0.78, 92*sc, c.color, { style:c.style, plate:"" });
      }
    }
    /* parking sensor beeps */
    const nearest = S.traffic.reduce((a,c)=>{
      const rel=S.distance-c.dist;
      return rel>0&&rel<a&&Math.abs(c.lat-S.lat)<0.6?rel:a;
    },999);
    if (nearest < 14 && Math.random() < 0.3) beep(nearest<5?1560:1040,0.06,0.04);
    ctx.fillStyle = "#fff"; ctx.font = "800 17px 'IBM Plex Mono',monospace"; ctx.textAlign = "center";
    ctx.fillText(nearest<900 ? Math.round(nearest)+" m behind" : "clear behind", W/2, H-14);
  }
}
function renderLeaderboard(){
  const el = $("leaderboardBox"); if (!el) return;
  const rows = [
    ["Score", Math.round(S.score).toLocaleString()],
    ["Cash", fmtMoney(S.money) + (S.loan>0?" · loan "+fmtMoney(S.loan):"")],
    ["Earned this session", fmtMoney(S.earned)],
    ["Fines", fmtMoney(S.bills)],
    ["Near misses", S.nearMiss],
    ["Crashes", S.crashes],
    ["Best drift chain", Math.round(S.driftBest)],
    ["Highway Weave best", Math.round(S.weaveBest||0)],
    ["Total driven", S.odometer.toFixed(1) + " km"],
    ["License", S.license.S?"S":S.license.A?"A":S.license.B?"B":"Learner"]
  ];
  el.innerHTML = '<table class="records-table"><tbody>' +
    rows.map(r=>"<tr><td>"+r[0]+"</td><td>"+r[1]+"</td></tr>").join("") + "</tbody></table>";
}
/* ---- HUD wrap ---- */
const _refreshHUD = refreshHUD;
let megaHudTick = 0;
refreshHUD = function(){
  _refreshHUD();
  megaHudTick++;
  const E = eng();
  /* shift lights */
  const lights = $("shiftLights");
  if (lights){
    const frac = clamp(S.rpm/E.redline,0,1);
    const lit = Math.round(clamp((frac-0.55)/0.45,0,1)*8);
    [...lights.children].forEach((el,i)=>{
      el.className = i < lit ? (i<3?"on-g":i<6?"on-a":"on-r") : "";
    });
  }
  if ($("rdBoost")) putText($("rdBoost"), (E.turbo ? S.boost.toFixed(2)+" bar" : "NA") +
    " · pk " + (S.boostPeak||0).toFixed(2));
  if ($("rdOil")) putText($("rdOil"), barText(S.oilPressure||0) + " · " + tempText(S.temp));
  if ($("rdVolt")) putText($("rdVolt"), (S.voltage||12.6).toFixed(1) + " V · " + (S.gForce||0).toFixed(2) + "g");
  if ($("rdOdo")) putText($("rdOdo"), S.carKm.toFixed(1) + " km · " + S.trip.toFixed(1));
  const wl = $("warnLights");
  if (wl && megaHudTick % 6 === 0){
    const warns = [
      ["OIL", S.engineOn && S.oilPressure < 1.0 && S.rpm > 1600, "on"],
      ["TEMP", S.temp > 112, "on"],
      ["BATT", S.battery < 11.4, "on-amber"],
      ["CLUTCH", S.clutchWear > 0.6, "on-amber"],
      ["BRAKE", S.brakeTemp > S.brakeFadeAt, "on-amber"],
      ["ABS", S.time < (S.absFlashUntil||0), "on-amber"],
      ["TC", S.time < (S.tcFlashUntil||0), "on-amber"],
      ["HIGH CAM", !!S.vtecOn, "on-amber"],
      ["FIRE", !!S.engineFire, "on"],
      ["FLAT", !!S.flatTire, "on"]
    ];
    putText(wl, warns.map(w=>'<span class="' + (w[1]?w[2]:"") + '">' + w[0] + '</span>').join(""), true);
  }
  const dash = document.querySelector(".dash");
  if (dash) dash.classList.toggle("redline-flash", S.rpm > E.redline - 250 && S.engineOn && Math.floor(S.time*7)%2===0);
  const chipShift = $("chipShift");
  if (chipShift){
    chipShift.hidden = S.time > (S.shiftMsgUntil||0);
    chipShift.textContent = S.shiftMsg || "";
  }
  const chipWarn = $("chipWarn");
  if (chipWarn){
    const w = S.engineFire ? "ENGINE FIRE" : S.flatTire ? SMASH.bare() ? "BARE RIM" : "FLAT TIRE" : S.wrongWay ? "WRONG WAY"
      : S.understeer ? "UNDERSTEER" : "";
    chipWarn.hidden = !w; chipWarn.textContent = w;
  }
  refreshMoneyUI();
  /* context button */
  const cb = $("contextBtn");
  if (cb){
    cb.classList.toggle("show", !!S.contextLabel);
    if (S.contextLabel && !(window.SIGNS && SIGNS.ctx(cb, S.contextLabel))) cb.textContent = S.contextLabel;
  }
  drawBackupCam();
  /* drawer live canvases */
  const drawerOpen = $("drawer").classList.contains("open");
  if (drawerOpen && megaHudTick % 2 === 0){
    if (!$("tab-records").hidden && megaHudTick % 30 === 0) renderLeaderboard();
  }
  /* H knob follows gear when not dragging */
  if (megaHudTick % 24 === 0){
    const k = $("hKnob");
    if (k && k.textContent !== GEAR_LABEL(effGear())){
      const hp = hKnobPos(); placeKnob(hp.x,hp.y,false);
    }
  }
};
function megaFrame(dt){
  /* radio stations expanded */
  if (S.radioOn && S.sound && AC && AC.currentTime - S.lastRadioNote > 0.42){
    /* core radio already plays; nothing extra */
  }
}
/* ---- drawer tabs override ---- */
const _switchTab = switchTab;
switchTab = function(tab){
  document.querySelectorAll("[data-tab]").forEach(b =>
    b.setAttribute("aria-pressed", String(b.dataset.tab === tab)));
  ["garage","sound","records","shop","mechanic","license","extras"].forEach(t=>{
    const el = $("tab-"+t); if (el) el.hidden = t !== tab;
  });
  $("drawerTitle").textContent = { garage:"Garage", sound:"Sound", records:"Records",
    shop:"Shop", mechanic:"Mechanic", license:"Licenses", extras:"Extras" }[tab] || "Garage";
  if (tab === "records"){ renderRecords(); renderLeaderboard(); }
  if (tab === "shop") renderShop();
  if (tab === "mechanic") openMechanic();
  if (tab === "license") renderLicense();
  if (tab === "extras") renderExtras();
};
/* ---- init mega UI ---- */
function initMegaUI(){
  initHShifter(); renderShop(); renderLicense(); renderExtras(); refreshMoneyUI();
  $("extrasBtn").addEventListener("click",()=>openDrawer("extras"));
  $("photoBtn").addEventListener("click",togglePhoto);
  $("replayBtn") && $("replayBtn").addEventListener("click",()=>{ if (S.replayActive) exitReplay(); else startReplay(); });
  $("padBtn").addEventListener("click",()=>{
    say(navigator.getGamepads && [...navigator.getGamepads()].some(p=>p&&p.connected)
      ? "Controller connected — RT gas, LT brake, LB clutch, RB/X shift, B handbrake, Y camera, Start photo."
      : "No controller yet — pair a Bluetooth pad, press any button, it'll connect here.", true);
  });
  $("photoAngleBtn").addEventListener("click",()=>{
    nextView();
  });
  $("photoExitBtn").addEventListener("click",togglePhoto);
  $("photoSnapBtn").addEventListener("click",()=>{
    drawRoad();
    const a = document.createElement("a");
    a.download = "loud-pedal-" + S.camera + "-" + Date.now() + ".png";
    a.href = road.toDataURL("image/png");
    a.click();
    say("Photo saved — check your downloads.");
    chirp(1);
  });
  $("replayExitBtn").addEventListener("click",exitReplay);
  $("replayPlayBtn").addEventListener("click",()=>{
    replayPlaying = !replayPlaying;
    if (replayPlaying && S.replayT >= replayBuffer.length-2) S.replayT = 0;
    $("replayPlayBtn").textContent = replayPlaying ? "Pause" : "Play";
  });
  $("replayAngleBtn").addEventListener("click",()=>{
    nextView();
  });
  $("replayScrub") && $("replayScrub").addEventListener("input",e=>{
    S.replayT = (+e.target.value/1000) * Math.max(0,replayBuffer.length-1);
    replayPlaying = false; $("replayPlayBtn").textContent = "Play";
  });
  /* horn + signals + hazards + slow-mo (multi-touch safe) */
  bindHold($("hornBtn"),()=>{ initAudio(); honkOwn(0.9);
    if (S.mode==="meet"){ S.hype=clamp(S.hype+6,0,100); setTimeout(()=>honk(0.4,false),450); } },()=>{});
  /* the pause menu presses this button by click(), which sends no pointer events */
  $("hornBtn").addEventListener("click", e=>{ if (e.detail === 0){ initAudio(); honkOwn(0.9); } });
  const syncSigBtns = ()=>{
    const set = (id, on)=>{ const b = $(id);
      if (b) b.setAttribute("aria-pressed", String(!!on)); };
    set("sigLeftBtn", S.signal === -1); set("sigRightBtn", S.signal === 1);
    set("signalLeftBtn", S.signal === -1); set("signalRightBtn", S.signal === 1);
    set("hazardPadBtn", S.hazard); set("hazardBtn", S.hazard);
  };
  const setSignal = dir=>{
    initAudio();
    S.signal = S.signal === dir ? 0 : dir;   /* tap again = off, tap other side = switch */
    S.sigTurnAcc = 0; S._sigSettle = 0; S.sigLat0 = S.lat; S.sigSince = S.time;
    if (S.signal){ S.hazard = false; S._sigUsed = (S._sigUsed || 0) + 1; }
    if (S.signalClick !== false) relayClick(!!S.signal);
    BLINK.start();
    syncSigBtns();
  };
  const sigBtn = (id, dir)=>{ const b = $(id); if (b) b.addEventListener("click",()=>setSignal(dir)); };
  sigBtn("signalLeftBtn",-1); sigBtn("signalRightBtn",1);
  sigBtn("sigLeftBtn",-1); sigBtn("sigRightBtn",1);
  const setHazard = ()=>{
    initAudio();
    S.hazard = !S.hazard;
    if (S.hazard) S.signal = 0;
    if (!S.hazard) S.alarmOn = false;
    if (S.signalClick !== false) relayClick(!!S.hazard);
    BLINK.start();
    syncSigBtns();
  };
  $("hazardBtn").addEventListener("click", setHazard);
  if ($("hazardPadBtn")) $("hazardPadBtn").addEventListener("click", setHazard);
  window.addEventListener("keydown", e=>{
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.code === "Comma") setSignal(-1);
    else if (e.code === "Period") setSignal(1);
    else if (e.code === "Slash") setHazard();
  });
  $("slowBtn").addEventListener("click",()=>{
    S.slowMo = !S.slowMo;
    $("slowBtn").setAttribute("aria-pressed", String(S.slowMo));
    say(S.slowMo ? "Slow motion — meter refills over time." : "Normal speed.");
  });
  /* context action button (tap + hold for spray) */
  const cb = $("contextBtn");
  cb.addEventListener("pointerdown",e=>{
    e.preventDefault(); initAudio();
    S.spraying = true;
    if (S.contextAction) S.contextAction();
  });
  ["pointerup","pointercancel","lostpointercapture"].forEach(ev=>
    cb.addEventListener(ev,()=>{ S.spraying = false; }));
  /* gearbox type + heel-toe */
  const setGearbox = type=>{
    S.gearboxType = type;
    $("gearboxHBtn").setAttribute("aria-pressed", String(type==="h"));
    $("gearboxSeqBtn").setAttribute("aria-pressed", String(type==="seq"));
    $("hgateWrap").style.display = type==="h" ? "" : "none";
    say(type==="seq" ? "Sequential paddles — faster shifts, straight-cut whine. Use SHIFT UP/DOWN."
                     : "H-pattern — drag the knob through the gates.");
  };
  $("gearboxHBtn").addEventListener("click",()=>setGearbox("h"));
  $("gearboxSeqBtn").addEventListener("click",()=>setGearbox("seq"));
  $("heelToeBtn").addEventListener("click",()=>{
    S.heelToe = !S.heelToe;
    $("heelToeBtn").setAttribute("aria-pressed", String(S.heelToe));
    say(S.heelToe ? "Heel-toe assist on — braking downshifts auto-blip." : "Heel-toe assist off — blip it yourself.");
  });
  /* shop money actions */
  $("loanBtn").addEventListener("click",()=>{
    if (S.loan >= 12000){ say("The bank wants the first loan back before it lends more."); return; }
    S.loan += 12000; S.money += 12000; refreshMoneyUI();
    say("Loan taken: +$12,000 cash. 25% of earnings auto-repay it.");
  });
  $("repayBtn").addEventListener("click",()=>{
    const pay = Math.min(S.loan, S.money);
    if (pay <= 0){ say(S.loan>0 ? "No cash to repay with." : "No loan to repay."); return; }
    S.loan -= pay; S.money -= pay; refreshMoneyUI();
    say("Repaid " + fmtMoney(pay) + ". Loan left: " + fmtMoney(S.loan) + ".");
  });
  $("insuranceBtn").addEventListener("click",()=>{
    if (!S.insurance){
      if (!spendMoney(250,"insurance")) return;
      S.insurance = true;
    } else S.insurance = false;
    $("insuranceBtn").setAttribute("aria-pressed", String(S.insurance));
    $("insuranceBtn").textContent = "Insurance: " + (S.insurance ? "On (repairs -75%)" : "Off ($250)");
  });
  /* extra keys */
  window.addEventListener("keydown",e=>{
    if (e.code === "KeyH") honkOwn(0.5);
    if (e.code === "KeyP") togglePhoto();
    if (e.code === "BracketLeft") $("signalLeftBtn").click();
    if (e.code === "BracketRight") $("signalRightBtn").click();
  });
  drawGearGraph();
}
initMegaUI();



/* every car keeps its own dirt; S.dirtLevel is the dirt on the car being driven */
S.carDirt = S.carDirt || {};
Object.defineProperty(S, "dirtLevel", { enumerable:true, configurable:true, get:() => S.carDirt[S.bodyIdx] || 0, set:v => { S.carDirt[S.bodyIdx] = Math.round((+v || 0) * 1e5) / 1e5; } });
