
/* ===== Interface wiring: new dash, home layout, automatic-gearbox view ===== */
(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
var mk = function(tag, id, html){ var e = document.createElement(tag); if (id) e.id = id; if (html) e.innerHTML = html; return e; };
/* icons */
var ic = function(d){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; };
$("uiMenuBtn").innerHTML = ic('<path d="M4 7h16M4 12h16M4 17h16"/>') + "Menu";
$("uiCameraBtn").innerHTML = ic('<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.4"/>');
function soundIcon(){ var on = S.sound !== false, b = $("uiSoundBtn"); if (b._on === on) return; b._on = on;
  b.innerHTML = ic('<path d="M4 9.5v5h4l5 4v-13l-5 4z"/>' + (on ? '<path d="M16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>' : '<path d="M17 9.5l5 5M22 9.5l-5 5"/>')); }
/* ---- dash ---- */
var N = 26, segs = ""; for (var i = 0; i < N; i++) segs += "<i></i>";
var dash = mk("div", "dashX", '<div class="plate"></div><div class="tach">' + segs + '</div><div class="side L"><b id="dxR">0.0</b><span>k rpm</span></div><div class="side R"><b id="dxS">0</b><span id="dxU">mph</span></div><div class="mini t" id="dxT"><i></i></div><div class="mini f" id="dxF"><i></i></div><div class="gear n" id="dxG"><b>N</b></div>');
dash.setAttribute("aria-hidden", "true"); document.body.appendChild(dash);
var tells = mk("div", "dashTells"); tells.appendChild($("telltaleRow")); document.body.appendChild(tells);
document.body.appendChild($("startBtn"));
var seg = [].slice.call(dash.querySelectorAll(".tach i")), gB = $("dxG").firstChild, last = {};
var put = function(k, el, v){ if (last[k] !== v){ last[k] = v; el.textContent = v; } };
function tick(){
  requestAnimationFrame(tick);
  if (document.body.classList.contains("ui-home")) return;
  var E = eng(), f = clamp(S.rpm / (E.redline * 1.06), 0, 1), n = Math.round(f * N), red = Math.round(N / 1.06);
  if (last.n !== n || last.e !== E.id){ last.n = n; last.e = E.id;
    for (var i = 0; i < N; i++) seg[i].className = (i < n ? "on " : "") + (i >= red - 1 ? "r" : i >= red - 6 ? "a" : ""); }
  put("r", $("dxR"), (S.rpm / 1000).toFixed(1)); put("s", $("dxS"), String(Math.round(Math.abs(S.speed) * (S.units === "mph" ? 2.237 : 3.6)))); put("u", $("dxU"), S.units === "mph" ? "mph" : "km/h");
  var g = effGear(), t = S.auto && S.autoSel === 1 ? "D" + S.gear : g < 0 ? "R" : g === 0 ? "N" : String(g); put("g", gB, t);
  var cl = "gear" + (g === 0 ? " n" : "") + (S.rpm > E.redline * .955 && g > 0 && g < 6 && !S.auto ? " shift" : ""); if (last.gc !== cl){ last.gc = cl; $("dxG").className = cl; gB.style.fontSize = t.length > 1 ? "25px" : ""; }
  var tp = Math.round(clamp((S.temp - 40) / 80, 0, 1) * 50) * 2, fu = Math.round((S.fuel === undefined ? 100 : S.fuel) / 2) * 2;
  if (last.tp !== tp){ last.tp = tp; $("dxT").firstChild.style.width = tp + "%"; $("dxT").classList.toggle("hot", S.temp > 108); }
  if (last.fu !== fu){ last.fu = fu; $("dxF").firstChild.style.width = fu + "%"; $("dxF").classList.toggle("low", fu < 18); }
  if (last.au !== S.auto){ last.au = S.auto; document.body.classList.toggle("auto-box", !!S.auto); var d = document.querySelector('.gear-btn[data-gear="1"]'); if (d) d.firstChild.textContent = S.auto ? " D " : " 1 "; }
  soundIcon();
}
requestAnimationFrame(tick); soundIcon();
$("startBtn").insertAdjacentHTML("afterbegin", ic('<path d="M12 3v8M6.3 6.8a8 8 0 1 0 11.4 0"/>')); $("startBtn").title = "Engine on or off";
$("shiftDown").textContent = "− Down"; $("shiftUp").textContent = "Up +"; 
[["pedalBrake","Brake"],["pedalGas","Gas"],["pedalClutch","Clutch"]].forEach(function(p){ var l = $(p[0]).querySelector(".plabel"); if (l) l.textContent = p[1]; });
var hb = $("stageBrake").querySelector("small"); if (hb) hb.textContent = "Handbrake";
/* HUD size setting now scales the dash */
var hs = function(){ var b = document.body.classList; document.documentElement.style.setProperty("--dash-scale", b.contains("hud-large") ? 1.22 : b.contains("hud-normal") ? 1.1 : 1); };
document.querySelectorAll("[data-hudsize]").forEach(function(b){ b.addEventListener("click", function(){ setTimeout(hs, 0); }); }); hs();
/* ---- home: car controls live with the car, choices sit in labelled rows ---- */
var P = $("uiHomePanel"), H = $("uiHome");
var car = mk("div", "homeCar"); car.appendChild(P.querySelector(".ui-carousel")); H.appendChild(car);
var pt = mk("div", "homePaint"); pt.appendChild($("uiPaintDots")); H.appendChild(pt);
var row = function(label, nodes, scroll){ var r = mk("div"); r.className = "hrow"; var l = mk("label"); l.textContent = label; r.appendChild(l);
  var b = mk("div"); if (scroll) b.className = "scr"; nodes.forEach(function(n){ b.appendChild(n); }); r.appendChild(b); return r; };
$("uiModeTop3").appendChild($("uiMoreModesBtn")); $("uiMoreModesBtn").textContent = "All places…";
var eng3 = $("uiEngineSlot"), hear = $("uiHearBtn").parentNode, man = $("uiManualBtn").parentNode;
$("uiManualBtn").textContent = "Manual"; $("uiAutoBtn").textContent = "Automatic"; $("uiHearBtn").textContent = "Hear engine"; $("uiPistonsBtn").textContent = "Look inside";
man.appendChild($("uiHearBtn")); man.appendChild($("uiPistonsBtn")); hear.remove();
var rows = [row("Place", [$("uiModeTop3")]), row("Weather", [$("uiCondChips")], true), row("Engine", [eng3], true), row("Gearbox", [man])];
rows.forEach(function(r){ P.appendChild(r); });
/* bring the chosen weather/engine into view in its row */
function reveal(){ document.querySelectorAll("#uiHomePanel .scr").forEach(function(s){ var a = s.querySelector('[aria-pressed="true"]'); if (!a) return; var x = a.getBoundingClientRect(), b = s.getBoundingClientRect(); var hid = document.body.classList.contains("rot") ? false : x.right > b.right - 30; if (hid) s.scrollLeft += x.right - b.right + 60; }); }
/* ---- progress is saved on this device ---- */
var KEY = "carsim.save.v1", KEEP = ["playerName","keyTurn","season","money","loan","insurance","earned","bills","ownedEngines","engFactory","engSecond","license","ownedBodies","carCustom","carDirt","ownedLooks","lookSlots","paintMix","carTune","achievements","tireSet","tirePressure","suspStiff","suspHeight","aeroAngle","absOn","tractionOn","exhaustType","limiterType","gearboxType","heelToe","backfireMode","driveMode","drivetrain","turboSize","intercooler","methKit","e85","weightStage","rollCage","harness","chains","jumpPack","extinguisher","trunk","odometer","assist","viewDist","laneAssist","signalClick","signalAutoCancel","headlights","warnBeep","tempUnit","launchRpmFrac","hillBest","driftBest","career","eventsOn","carCond","engYard","engUsed"];
var wiped = false, lastSave = "";
function save(){
  if (wiped) return;
  try{
    if (window.__tune) __tune.sync();
    var bk = window.__career && __career.RUN.back;
    var d = { v:1, eng:S.engIdx, body:S.testDriveBody >= 0 ? S.testDrivePrev : S.bodyIdx, auto:S.auto, units:S.units, sound:S.sound !== false, mode:(bk ? bk.mode : S.mode), cond:(bk ? bk.cond : S.evt && S.evt.was || S.cond), records:RECORDS, snd:{ antilag:SND.antilag }, s:{} };
    KEEP.forEach(function(k){ if (S[k] !== undefined && S[k] !== null) d.s[k] = S[k]; });
    var j = JSON.stringify(d); if (j !== lastSave){ localStorage.setItem(KEY, j); lastSave = j; }
  }catch(e){}
}
function load(){
  var d; try{ d = JSON.parse(localStorage.getItem(KEY) || "null"); }catch(e){ return; }
  if (!d || d.v !== 1 || !d.s) return;
  try{
    __tune.forget();
    KEEP.forEach(function(k){ var v = d.s[k]; if (v === undefined || v === null) return; if (S[k] !== undefined && S[k] !== null && typeof S[k] !== typeof v) return; if (typeof v === "number" && !isFinite(v)) return; S[k] = v; });
    S.runEarnedFrom = S.earned || 0;
    if (d.snd && d.snd.antilag === true){ SND.antilag = true; $("antilagBtn").setAttribute("aria-pressed", "true"); $("antilagBtn").textContent = "Anti-lag: On"; }
    SND.straight = S.exhaustType === "straight" || S.exhaustType === "open";
    Object.assign(RECORDS, d.records || {});
    S.ownedBodies = S.ownedBodies || {}; if (!Object.keys(S.ownedBodies).length) S.ownedBodies[0] = true;
    LOOKS.restore(d.s, d.body);
    var drv = S.drivetrain, b = BODIES[d.body] && S.ownedBodies[d.body] ? d.body : +Object.keys(S.ownedBodies)[0];
    S.bodyIdx = b; if (window.equipBody) equipBody(b, true); var own = (S.carTune || {})[b] || {}; if (drv && !own.drv) S.drivetrain = drv;
    if (!own.eng && ENGINES[d.eng] && S.ownedEngines[ENGINES[d.eng].id] && d.eng !== S.engIdx) selectEngine(d.eng);
    if (typeof buildEnginePicker === "function") buildEnginePicker();
    if (d.units) setUnits(d.units); __box.fit(); if (d.sound === false && S.sound !== false) $("soundBtn").click();
    [["condSelect", d.cond], ["modeSelect", d.mode]].forEach(function(p){ var el = $(p[0]); if (el && p[1] && [].some.call(el.options, function(o){ return o.value === p[1]; }) && el.value !== p[1]){ el.value = p[1]; el.dispatchEvent(new Event("change", { bubbles:true })); } });
    if (typeof refreshMoneyUI === "function") refreshMoneyUI(); if (typeof refreshGearUI === "function") refreshGearUI();
  }catch(e){ console.warn("save not fully restored", e); }
}
var fresh = false; try{ fresh = !localStorage.getItem(KEY); }catch(e){ fresh = true; }
window.__saveGame = save; load(); if (fresh) __box.fit();          /* the first car is an automatic, so the gas moves it */
window.__freshStart = fresh; setTimeout(reveal, 400);
/* the place shown on Home is the place you get */
(function(){ var ms = $("modeSelect"); if (ms && ms.value !== S.mode) ms.dispatchEvent(new Event("change", { bubbles:true })); })();
/* an automatic is ready to go: DRIVE puts it in D */
$("uiDrive").addEventListener("click", function(){ if (S.auto && S.autoSel === 0 && Math.abs(S.speed) < 1) requestGear(1); });
setInterval(save, 4000); document.addEventListener("visibilitychange", function(){ if (document.hidden) save(); }); window.addEventListener("pagehide", save);
/* reset, with a second tap to confirm */
var sheet = document.querySelector("#uiSettings .ui-sheet"), rs = mk("div", null, '<div class="lab"><b>Progress</b><span>Money, cars, upgrades and records save on this device by themselves.</span></div><button class="ui-btn ui-danger" id="uiResetSave">Erase progress</button>');
rs.className = "ui-setting"; sheet.appendChild(rs); var armed = 0;
$("uiResetSave").addEventListener("click", function(){ var b = this; if (!armed){ armed = 1; b.textContent = "Tap again to erase"; setTimeout(function(){ armed = 0; b.textContent = "Erase progress"; }, 3500); return; } wiped = true; try{ localStorage.removeItem(KEY); }catch(e){} location.reload(); });
})();
