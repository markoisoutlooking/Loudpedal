/* ================================================================
   Browsing sounds. Three styles, one set of names:
     tab   another tab          flip  the next car or picture
     open  a page opens         back  a page closes
     pick  a choice is made     set   a switch
     tick  a slider or a drag   go    start driving
     The same in every style:
     start the title screen leaves          brand a brand's logo swings into place
     neon  a sign lights up                 spray new paint sweeps over the car
     sold  a car is bought (instead of the plain "buy")
   A name that is not here does nothing.
   Buttons need nothing: the listener below reads which kind they are.
   Moves that are not a button (a swipe) call uiSnd("flip", { dir, ms }):
   dir -1 or 1, ms = how long until the car stands still.
   ================================================================ */
const UI_STYLES = { smooth:"s_", garage:"g_", race:"r_" };
const UISND = { at:-9e9, name:"", tick:-9e9, x:null, strip:{}, loops:{} };
/* name: [sound, how long it is made for in ms; { ms } stretches it to fit the picture] */
const UI_SCENES = { start:["title_start", 1200], brand:["logo_in", 700], neon:["neon_on", 400], spray:["paint_sweep", 420], sold:["car_sold", 2500] };
const UI_LOOPS = { table:["turntable", 0.10] };      /* name for uiLoop: [sound, level at 1] */
S.uiSound = "garage";            /* the owner picked garage. Others: smooth, race; plain is one quiet click for everything. Not a setting and not saved, so change it here */
function uiSnd(name, o){
  o = o || {}; const now = performance.now(), dir = o.dir < 0 ? -1 : o.dir > 0 ? 1 : 0;
  if (!S.sound) return false;
  const v = Object.prototype.hasOwnProperty.call(UI_SCENES, name) ? UI_SCENES[name] : null;
  if (v){                                     /* these may play on top of the click that started them */
    initAudio(); if (name === "sold"){ sfxStop("buy", 0.03); SFXQ.at.buy = now; }
    return sfx(v[0], { rate:clamp(v[1]/(o.ms || v[1]), 0.75, 1.35), gain:o.gain });
  }
  if (!SFX[UI_STYLES[S.uiSound] + name]) return false;
  if (name === "tick"){ if (now - UISND.tick < 42) return true; UISND.tick = now; }
  else { if (now - UISND.at < 90) return true; UISND.at = now; UISND.name = name; }     /* one move, one sound */
  initAudio();
  const ok = sfx(UI_STYLES[S.uiSound] + name, { rate:o.rate || (dir ? 1 + dir*0.045 : 1), pan:dir*0.28, gain:o.gain });
  if (name === "flip" && o.motion === "drive"){                                   /* the car drives in and brakes; a glide has only the click */
    const ms = clamp(o.ms || 1000, 450, 1400); sfx("car_in", { rate:clamp(980/ms, 0.8, 1.9), pan:-dir*0.2 });
  }
  return ok;
}
window.uiSnd = uiSnd;
addEventListener("titleout", e => { if (e.detail && e.detail.ms < 400) sfxStop("title_start", 0.25); });      /* a second tap skipped the rest */

/* what kind of button is this? [name, options], or null when it makes its own sound */
function uiKind(b){
  const id = b.id || "", c = b.classList, is = q => b.matches(q), at = q => b.closest(q);
  if (/Hear/.test(id) || is("[data-hear],[data-quiet]")) return null;
  if (is("#uiBodyPrev,#dPrev,#gPrev")) return ["flip", { dir:-1 }];
  if (is("#uiBodyNext,#dNext,#gNext")) return ["flip", { dir:1 }];
  if (c.contains("d-car") || is("[data-ver]")) return ["flip", {}];
  if (is("#uiDrive,#mPlaceGo,#uiResume,#dTest,#carGo")) return ["go", {}];
  if (is("#dLights,#dNight,#gNight")) return ["lights"];
  if (at("#dPaint") || at("#uiGarage") && b.style.background && !b.textContent.trim()) return ["paint"];
  if (/Back$|Close$|^dAskNo$/.test(id) || is(".ui-close,[aria-label=Close],[aria-label=Back]")) return ["back", {}];
  if (is("[data-mtab],[data-gt],[data-slot],.gstrip button,.mtabs button,#sTabs button")){
    const i = Array.prototype.indexOf.call(b.parentNode.children, b); return ["tab", { rate:0.94 + Math.min(i, 8)*0.035 }]; }   /* tabs climb a little from left to right */
  if (at(".mrow") || is("[aria-pressed]") && at("#uiSettings,#drawer")) return ["set", {}];
  if (is(".pc,.wc,[role=option]") || is("[aria-pressed]")) return ["pick", {}];
  if (c.contains("mt") || at("#pauseG") || is("#uiHomeCash,#mSet,#uiMenuBtn,#uiCustomBtn")) return ["open", {}];
  return ["tab", {}];
}
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("button,[role=button],[role=option],select,summary"); if (!b || !S.sound || !e.isTrusted) return;
  if (performance.now() - HAPTIC.frameAt < 150 && !S.hearRevAt && b.id !== "uiMenuBtn") return;         /* driving: the pedals and levers have their own sounds */
  const k = UI_STYLES[S.uiSound] ? uiKind(b) : ["tap"]; if (!k) return;
  initAudio(); const t = performance.now(), name = k[1] ? UI_STYLES[S.uiSound] + k[0] : k[0]; loadSample(name);
  /* wait a moment: if the tap bought something, or was refused, that is the sound to hear */
  setTimeout(() => { if (SFXQ.ui >= t - 5) return; if (k[1]) uiSnd(k[0], k[1]); else sfx(name); }, 20);
}, true);

/* sliders, the row of cars under a finger, and turning a car by hand all tick softly */
document.addEventListener("input", e => { if (e.isTrusted && e.target.type === "range"){ const r = e.target, q = (r.value - r.min)/((r.max - r.min) || 1); uiSnd("tick", { rate:0.85 + q*0.4 }); } });
document.addEventListener("scroll", e => {
  const el = e.target; if (el.id !== "dStrip" || performance.now() - (UISND.finger || -9e9) > 1600) return;
  const w = (el.firstElementChild || {}).offsetWidth || 110, n = Math.round(el.scrollLeft/w); if (n !== UISND.strip.n){ UISND.strip.n = n; uiSnd("tick", { gain:0.7 }); }
}, { capture:true, passive:true });
document.addEventListener("pointerdown", e => { UISND.x = e.target.closest && e.target.closest("#dStage,#gStage") && !e.target.closest("button") ? [e.clientX, e.clientY] : null; }, true);
document.addEventListener("pointermove", e => {
  UISND.finger = performance.now(); if (!UISND.x) return;
  if (Math.hypot(e.clientX - UISND.x[0], e.clientY - UISND.x[1]) > 30){ UISND.x = [e.clientX, e.clientY]; uiSnd("tick", { gain:0.6, rate:0.8 }); }
}, { capture:true, passive:true });
document.addEventListener("touchmove", () => { UISND.finger = performance.now(); }, { capture:true, passive:true });
["pointerup","pointercancel"].forEach(n => document.addEventListener(n, () => { UISND.x = null; }, true));

/* a running sound for a screen, such as the gas pump: call it every frame with its level; it fades when you stop calling */
function uiLoop(name, gain){
  const m = UI_LOOPS[name]; if (m){ name = m[0]; gain *= m[1]; }
  let v = UISND.loops[name];
  if (!v){ if (gain < 0.004 || !S.sound || !AC || !A) return; const l = bankLoop(name, A.fxBus); if (!l) return; v = UISND.loops[name] = { l }; }
  setP(v.l.g.gain, S.sound ? gain : 0, 0.05); clearTimeout(v.t);
  v.t = setTimeout(() => { bankStop(v.l, 0.2); delete UISND.loops[name]; }, 200);
}
window.uiLoop = uiLoop;

/* the wipers call this at the start of each half stroke; the sound is as long as the stroke at normal speed */
addEventListener("wiper", e => { const d = e.detail || {}; sfx(d.dry ? "wiper_dry" : d.back ? "wiper2" : "wiper1", { rate:(d.fast ? 1.45 : 1)*(d.dry && d.back ? 0.92 : 1)*(0.98 + Math.random()*0.04), gain:d.fast ? 1.15 : 1 }); });

/* One misfire: the engine drops a beat and coughs, or pops in the exhaust. s 0 to 1.
   Whoever makes the revs dip calls engineCough, so sound and rev dip land together;
   until someone does, sfxCar times them by itself. */
function cough(s){
  const E = eng(); if (!AC || !A || !S.sound || E.electric) return;
  const now = AC.currentTime, d = A.sceneDuck.gain, pop = !E.diesel && Math.random() < 0.25 + 0.6*s;
  d.cancelScheduledValues(now); d.setTargetAtTime(0.62 - 0.44*s, now, 0.005); d.setTargetAtTime(1, now + 0.06 + 0.07*s, 0.03);
  sfx((pop ? "misfire" : "cough") + (Math.random() < 0.5 ? 1 : 2), { gain:0.6 + 0.8*s, rate:0.84 + Math.random()*0.32 });
}
window.engineCough = s => { SFXQ.coughs = true; cough(clamp(s === undefined ? 0.6 : s, 0, 1)); };

/* things wrong with the car that you can hear; called every frame while driving */
function sfxCar(amb, now){
  const E = eng(), on = S.engineOn && !(S.cranking > 0) && !E.electric;
  sfxLoop("knockL", "knock", on && S.pistonBroken ? amb*(0.7 + 0.8*(S.throttle || 0)) : 0, clamp(0.62 + S.rpm/4200, 0.7, 2.1), 0.05);
  /* the worse the damage, the more of it is loose: valves tick, then parts rattle, then metal scrapes */
  const d = on ? clamp((S.engDmg || 0)/100, 0, 1) : 0, up = (a, b) => clamp((d - a)/(b - a), 0, 1), n = S.rpm/E.redline, beat = clamp(0.55 + S.rpm/3600, 0.6, 2.3), push = amb*(1 + 1.4*(S.throttle || 0));   /* on the gas the engine is loud, so these are too */
  sfxLoop("valveL", "valve_tick", push*0.46*up(0.12, 0.6), beat, 0.08);
  sfxLoop("rattleL", "rattle", push*0.66*up(0.38, 0.95)*(0.6 + 0.4*n), 0.85 + n*0.5, 0.08);
  sfxLoop("scrapeL", "scrape_metal", push*0.60*up(0.76, 0.97)*(0.45 + 0.55*n), 0.75 + n*0.55, 0.08);
  if (on && !SFXQ.coughs && amb && now > (SFXQ.coughAt || 0)){
    const bad = Math.max(up(0.28, 1), S.pistonBroken ? 0.45 : 0);
    if (bad > 0 && SFXQ.coughAt) cough(0.3 + 0.7*bad);
    SFXQ.coughAt = now + (bad > 0 ? (0.25 + Math.random()*1.5)*(2.6 - 2.0*bad)*(1.25 - 0.5*(S.throttle || 0)) : 1);
  }
  if (on && amb && S.temp > 112 && !S.beltBroken && now > (SFXQ.chirpAt || 0)){ if (SFXQ.chirpAt) sfx("belt_chirp", { rate:0.9 + n*0.35, gain:0.6 + 0.4*n }); SFXQ.chirpAt = now + 1.2 + Math.random()*2.6; }
  if (S.engBlown && !SFXQ.blown) SFXQ.blowAt = now;
  if (SFXQ.blownCar !== S.bodyIdx){ SFXQ.blownCar = S.bodyIdx; SFXQ.blowAt = -99; } SFXQ.blown = S.engBlown;
  const hot = E.electric ? 0 : clamp((S.temp - 112)/10, 0, 1)*0.8, after = clamp(1 - (now - (SFXQ.blowAt || -99) - 1.5)/7, 0, 1);
  sfxLoop("steamL", "steam", amb*0.30*Math.max(hot, E.electric ? 0 : after), 0.9 + hot*0.15, 0.25);
}
