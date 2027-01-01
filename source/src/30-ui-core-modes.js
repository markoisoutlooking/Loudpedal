/* ================================================================
   Gauges (SVG)
   ================================================================ */
function gaugeSVG(max, step, labelFn, redFrom, minorStep){
  const cx=100, cy=100, r=80;
  const GS = { modern:["#070c13","rgba(125,211,252,.35)","#22d3ee"],
    classic:["#14100a","rgba(232,201,138,.4)","#ffb02e"],
    minimal:["#070c13","rgba(125,211,252,.3)","#22d3ee"] }[S.gaugeStyle||"modern"]
    || ["#070c13","rgba(125,211,252,.35)","#22d3ee"];
  const pt = (frac, rad) => {
    const a = (135 + 270*frac) * Math.PI/180;
    return [cx + rad*Math.cos(a), cy + rad*Math.sin(a)];
  };
  const arcPath = (f0,f1,rad) => { const [x0,y0]=pt(f0,rad),[x1,y1]=pt(f1,rad);
    return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${rad} ${rad} 0 ${f1-f0>0.667?1:0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
  let s = `<svg viewBox="0 0 200 200" aria-hidden="true">
    <circle cx="100" cy="100" r="96" fill="${GS[0]}" stroke="${GS[1]}" stroke-width="2.2"/>
    <circle cx="100" cy="100" r="90" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="1"/>
    <path d="${arcPath(0,1,84)}" fill="none" stroke="#223149" stroke-width="8" stroke-linecap="round"/>
    <path class="arc-prog" d="${arcPath(0,1,84)}" fill="none" stroke="${GS[2]}" stroke-width="8"
      stroke-linecap="round" stroke-dasharray="396" stroke-dashoffset="396" opacity="0.92"/>`;
  if (redFrom !== null){
    const [x1,y1] = pt(redFrom, 84), [x2,y2] = pt(1, 84);
    s += `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A 84 84 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}"
            fill="none" stroke="#ff453a" stroke-width="6" stroke-linecap="round" opacity="0.95"/>`;
  }
  for (let v=0; v<=max+0.001; v+=minorStep){
    const frac = v/max, major = Math.abs(v/step - Math.round(v/step)) < 0.001;
    const [x1,y1] = pt(frac, major?68:74), [x2,y2] = pt(frac, 80);
    const hot = redFrom!==null && frac >= redFrom;
    s += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
            stroke="${hot?'#ff6b61':'#a9bacb'}" stroke-width="${major?3:1.6}" stroke-linecap="round"/>`;
    if (major){
      const [tx,ty] = pt(frac, 55);
      s += `<text x="${tx.toFixed(1)}" y="${(ty+4).toFixed(1)}" text-anchor="middle"
              font-family="IBM Plex Mono,monospace" font-size="13.5" font-weight="700"
              fill="${hot?'#ff8a80':'#c3d2e2'}">${labelFn(v)}</text>`;
    }
  }
  s += `<g class="needle"><polygon points="97.8,110 102.2,110 100.9,28 99.1,28" fill="#ffffff"/>
        <polygon points="99.1,44 100.9,44 100.9,28 99.1,28" fill="#ffb02e"/></g>
        <circle cx="100" cy="100" r="8" fill="#101826" stroke="${GS[1]}" stroke-width="2"/>
        <circle class="shift-dot" cx="100" cy="46" r="5" fill="#2a3648" stroke="#3d4d66"/>
      </svg>`;
  return s;
}
let tachNeedle=null, speedNeedle=null, shiftDot=null, tachArc=null, speedArc=null, tachMax=8000, speedMax=200;
function buildTach(){
  const E = eng();
  tachMax = Math.ceil((E.redline+600)/1000)*1000;
  const el = $("tachGauge");
  el.querySelector("svg")?.remove();
  el.insertAdjacentHTML("afterbegin",
    gaugeSVG(tachMax, 1000, v=>String(v/1000), E.redline/tachMax, 500));
  tachNeedle = el.querySelector(".needle");
  tachArc = el.querySelector(".arc-prog");
  shiftDot = el.querySelector(".shift-dot");
}
function buildSpeedo(){
  const mph = S.units === "mph";
  speedMax = mph ? 200 : 320;
  const el = $("speedGauge");
  el.querySelector("svg")?.remove();
  el.insertAdjacentHTML("afterbegin",
    gaugeSVG(speedMax, mph?20:40, v=>String(v), null, mph?10:20));
  speedNeedle = el.querySelector(".needle");
  speedArc = el.querySelector(".arc-prog");
  el.querySelector(".shift-dot").style.display = "none";
  $("speedUnit").textContent = mph ? "MPH" : "KM/H";
  $("accelKey").textContent = mph ? "0–60 mph" : "0–100 km/h";
}
const needleDeg = frac => -135 + 270*clamp(frac,0,1);
function applyGaugeStyle(v){
  if (!["modern","classic","minimal"].includes(v)) v = "modern";
  S.gaugeStyle = v;
  document.body.classList.remove("gauge-modern","gauge-classic","gauge-minimal",
    "gauge-jdm","gauge-supercar","gauge-truck","gauge-retro");
  document.body.classList.add("gauge-"+v);
  document.querySelectorAll("[data-gauge]").forEach(b=>
    b.setAttribute("aria-pressed", String(b.dataset.gauge === v)));
  buildTach(); buildSpeedo(); S.sweepUntil = performance.now()+900;
}
function applyHudSize(v){
  if (!["small","normal","large"].includes(v)) v = "small";
  S.hudSize = v;
  document.body.classList.remove("hud-small","hud-normal","hud-large");
  document.body.classList.add("hud-"+v);
  document.querySelectorAll("[data-hudsize]").forEach(b=>
    b.setAttribute("aria-pressed", String(b.dataset.hudsize === v)));
}

/* ================================================================
   UI build / refresh
   ================================================================ */
/* the one source of power figures (92-tuning). The first drawing of the page happens before that file is read */
function enginePower(E, mine){ return window.__tune ? __tune.power(mine || E.id === eng().id ? null : E) : peakStats(E); }
function buildEnginePicker(){
  $("enginePicker").innerHTML = ENGINES.map((e,i)=>{
    if (!engineFits(e.id)) return "";
    const p = enginePower(e);
    return `<button class="engine-btn" data-eng="${i}" aria-pressed="${i===S.engIdx}">
      <b>${e.name}</b><span>${e.short} · ${p.pp} hp · ${p.pt} Nm</span></button>`;
  }).join("");
  document.querySelectorAll("[data-eng]").forEach(b =>
    b.addEventListener("click", ()=>{ initAudio(); const i = +b.dataset.eng; if (i === S.engIdx) return; if (engineOk(ENGINES[i].id)) WORKSHOP.open("fit", "engine", ENGINES[i].id); else PARTS_STORE.open("engine", ENGINES[i].id); }));
}
function buildGearGrid(){
  const order = [-1,1,2,3,0,4,5,6];
  $("gearGrid").innerHTML = order.map(g =>
    `<button class="gear-btn" data-gear="${g}" aria-label="Select gear ${GEAR_LABEL(g)}">
       ${GEAR_LABEL(g)}<small>${g<0?"REV":g===0?"NEU":"GEAR"}</small></button>`).join("");
  document.querySelectorAll("[data-gear]").forEach(b =>
    bindTap(b, ()=>requestGear(+b.dataset.gear)));
}
var gearSeen = "", gearEls = [];
function refreshGearUI(){
  /* nothing changed since the last frame and it's still the same buttons: nothing to do */
  const g = effGear(), els = [$("gearGrid").firstChild, $("ratioChips").firstChild], now = [g, S.gear, S.auto, S.autoSel, S.pendingGear].join(); if (now === gearSeen && els[0] === gearEls[0] && els[1] === gearEls[1]) return; gearSeen = now; gearEls = els;
  document.querySelectorAll("[data-gear]").forEach(b=>{
    const bg = +b.dataset.gear;
    const active = S.auto ? (S.autoSel<0 ? bg===-1 : S.autoSel===0 ? bg===0 : bg===S.gear)
                          : bg === S.gear;
    b.classList.toggle("active", active);
    b.classList.toggle("target", S.pendingGear === bg);
  });
  const big = $("gearBig");
  big.textContent = GEAR_LABEL(g);   /* truth: gear actually engaged */
  big.className = "gear-big" + (g===0 ? " neutral" : g<0 ? " reverse" : "");
  $("gearSub").textContent = S.auto
    ? (S.autoSel<0 ? "REVERSE" : S.autoSel===0 ? "NEUTRAL" : "DRIVE · " + GEAR_SUB(g))
    : (S.pendingGear !== null ? "→ " + GEAR_LABEL(S.pendingGear) + " SHIFTING…" : GEAR_SUB(g));
  document.querySelectorAll("#ratioChips .ratio").forEach(ch=>{
    ch.classList.toggle("active", +ch.dataset.gear === g);
  });
}
function refreshStartUI(){
  const btn = $("startBtn");
  btn.classList.toggle("on", S.engineOn);
  btn.classList.toggle("stalled", S.stalled && !S.engineOn);
  $("startLabel").textContent = S.cranking>0 ? "···" : S.engineOn ? "STOP" : "START";
}
function refreshSpecs(){
  const E = eng(), p = enginePower(E, true);
  document.querySelectorAll("#enginePicker [data-eng]").forEach(b => { const s = b.querySelector("span"), q = enginePower(ENGINES[+b.dataset.eng]), w = s && s.textContent.replace(/\d+ hp · \d+ Nm/, q.pp + " hp · " + q.pt + " Nm"); if (s && w !== s.textContent) s.textContent = w; });
  $("specName").textContent = E.name;
  $("specSub").textContent = E.desc;
  const rows = [
    ["Peak power", p.pp + " hp @ " + p.ppRpm.toLocaleString()],
    ["Peak torque", p.pt + " Nm @ " + p.ptRpm.toLocaleString()],
    ["Redline", E.redline.toLocaleString() + " rpm"],
    ["Idle", E.idle + " rpm"],
    ["Final drive", E.finalDrive.toFixed(2) + " : 1"],
    ["Boost", E.turbo ? "Turbo · " + E.turbo.maxBoost.toFixed(2) + " bar" : "Naturally aspirated"],
    ["Mass", Math.round(effMass()).toLocaleString() + " kg"],
    ["Body", BODIES[S.bodyIdx].name],
    ["Cylinders", String(E.cyl)]
  ];
  $("specGrid").innerHTML = rows.map(r=>`<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join("");
  $("ratioChips").innerHTML =
    `<span class="ratio" data-gear="-1"><b>R</b> ${E.ratios[0].toFixed(2)}</span>` +
    [1,2,3,4,5,6,7,8].slice(0, window.carGears ? carGears() : 6).map(g=>`<span class="ratio" data-gear="${g}"><b>${g}</b> ${Math.abs(effRatio(g)/E.finalDrive/TUNE.final).toFixed(2)}</span>`).join("") +
    `<span class="ratio"><b>FD</b> ${E.finalDrive.toFixed(2)}</span>`;
  $("boostKey").textContent = E.turbo ? "Boost" : "Intake (NA)";
  drawTorqueCurve();
  refreshGearUI();
}
function drawTorqueCurveCore(){
  const cv = $("torqueCanvas"), ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height, E = eng();
  ctx.clearRect(0,0,W,H);
  const padL=14, padR=14, padT=16, padB=26;
  const maxT = Math.ceil(Math.max(...E.curve.map(c=>c[1]))/100)*100 + 60;
  const x = rpm => padL + (rpm/E.redline)*(W-padL-padR);
  const y = t => H-padB - (t/maxT)*(H-padT-padB);
  ctx.strokeStyle = "#223047"; ctx.lineWidth = 1;
  ctx.fillStyle = "#5d6d80"; ctx.font = "600 17px 'IBM Plex Mono',monospace";
  for (let t=0;t<=maxT;t+=200){
    ctx.beginPath(); ctx.moveTo(padL,y(t)); ctx.lineTo(W-padR,y(t)); ctx.stroke();
    ctx.fillText(String(t), padL+2, y(t)-4);
  }
  for (let r=0;r<=E.redline;r+=2000) ctx.fillText(String(r/1000)+"k", x(r)-8, H-6);
  /* redline */
  ctx.strokeStyle = "rgba(255,69,58,.55)";
  ctx.beginPath(); ctx.moveTo(x(E.redline),padT); ctx.lineTo(x(E.redline),H-padB); ctx.stroke();
  /* curve */
  ctx.beginPath();
  for (let r=500;r<=E.redline;r+=60){
    const px=x(r), py=y(torqueAt(E,r));
    r===500 ? ctx.moveTo(px,py) : ctx.lineTo(px,py);
  }
  ctx.strokeStyle = "#ffb02e"; ctx.lineWidth = 3.4; ctx.lineJoin="round"; ctx.stroke();
  ctx.lineTo(x(E.redline), H-padB); ctx.lineTo(x(500), H-padB); ctx.closePath();
  ctx.fillStyle = "rgba(255,176,46,.13)"; ctx.fill();
  /* live dot */
  const rpm = clamp(S.rpm, 0, E.redline);
  const boostF = E.turbo ? (1-E.turbo.share)+E.turbo.share*clamp(S.boost/E.turbo.maxBoost,0,1) : 1;
  ctx.beginPath();
  ctx.arc(x(rpm), y(torqueAt(E,Math.max(rpm,500))*boostF*clamp(S.throttle,0.06,1)), 7, 0, Math.PI*2);
  ctx.fillStyle = "#38bdf8"; ctx.fill();
  ctx.strokeStyle = "#e8f6ff"; ctx.lineWidth = 2; ctx.stroke();
}

function setAuto(on){
  S.auto = on;
  $("modeManual").setAttribute("aria-pressed", String(!on));
  $("modeAuto").setAttribute("aria-pressed", String(on));
  $("chipAuto").hidden = !on;
  $("pedalClutch").classList.toggle("disabled", on);
  if (on){ S.autoSel = S.gear<0 ? -1 : S.gear===0 ? 0 : 1; if (S.gear<1 && S.autoSel===1) S.gear=1; }
  else { S.gear = effGear(); S.clutchPedal = 0; }
  say(on ? "Automatic: the car works the clutch and shifts for you. Pick D and drive."
         : "Manual: clutch is yours. Shift in, gear, clutch out.", true);
  refreshGearUI();
}
$("modeManual").addEventListener("click", ()=>{ initAudio(); setAuto(false); });
$("modeAuto").addEventListener("click", ()=>{ initAudio(); setAuto(true); });
$("unitMph").addEventListener("click", ()=>setUnits("mph"));
$("unitKmh").addEventListener("click", ()=>setUnits("kmh"));
/* one system everywhere: °F, psi and lb go with mph, °C, bar and kg with km/h. The temperature button in Settings can still pick its own */
Object.defineProperty(S, "tempUnit", { configurable:true, enumerable:true, get:() => S.tempPick || (S.units === "kmh" ? "C" : "F"), set:v => { S.tempPick = v; } });
const tempText = c => S.tempUnit === "F" ? Math.round(c * 1.8 + 32) + "°F" : Math.round(c) + "°C";
const barText = b => S.units === "kmh" ? b.toFixed(1) + " bar" : Math.round(b * 14.5) + " psi";
const kgText = (kg, n) => (S.units === "kmh" ? kg : Math.round(kg * 2.20462)).toLocaleString("en-US") + (n ? "" : S.units === "kmh" ? " kg" : " lb");
function setUnits(u){
  S.units = u; S.accelBest = null; S.lastAccel = null;
  $("unitMph").setAttribute("aria-pressed", String(u==="mph"));
  $("unitKmh").setAttribute("aria-pressed", String(u==="kmh"));
  buildSpeedo(); if (window.__ui && __ui.syncOptions) __ui.syncOptions();
}
$("soundBtn").addEventListener("click", ()=>{
  initAudio();
  S.sound = !S.sound;
  $("soundBtn").textContent = S.sound ? "Sound on" : "Sound off";
  $("soundBtn").setAttribute("aria-pressed", String(S.sound));
  if (A) A.master.gain.setTargetAtTime(S.sound ? 0.90 : 0, AC.currentTime, 0.07);
});
$("soundPill").addEventListener("click", ()=>{ initAudio(); unlockAudio(); });
bindTap($("shiftUp"), ()=>shiftBy(1));
bindTap($("shiftDown"), ()=>shiftBy(-1));
document.addEventListener("pointerdown", initAudio, { once:false });
document.addEventListener("touchstart", initAudio, { passive:true });
document.addEventListener("keydown", initAudio);

/* ================================================================
   Road scene (canvas pseudo-3D)
   ================================================================ */
const road = $("roadCanvas"), rctx = road.getContext("2d", { alpha:false });
let roadW = 800, roadH = 410;
function resizeRoad(){
  /* clientWidth/Height are layout size; getBoundingClientRect would swap
     width/height when the game is rotated horizontal inside a portrait phone */
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  roadW = Math.max(320, road.clientWidth); roadH = Math.max(200, road.clientHeight);
  road.width = roadW * dpr; road.height = roadH * dpr;
  rctx.setTransform(dpr,0,0,dpr,0,0);
}
new ResizeObserver(resizeRoad).observe(road);

const smoke = [];
function drawRoadCore(){
  const W = roadW, H = roadH, ctx = rctx;
  const speedKmh = Math.abs(S.speed)*3.6;
  const vib = S.engineOn ? Math.sin(S.time*47) * (0.4 + clamp(S.rpm/eng().redline,0,1)*1.1) : 0;
  const shakeX = (Math.random()-0.5) * S.shake * 9;
  const shakeY = (Math.random()-0.5) * S.shake * 7 + vib*0.5;
  ctx.save();
  ctx.translate(shakeX, shakeY);

  /* sky */
  const sky = ctx.createLinearGradient(0,0,0,H*0.46);
  sky.addColorStop(0,"#16233c"); sky.addColorStop(0.55,"#3a3f63");
  sky.addColorStop(0.85,"#b45a3c"); sky.addColorStop(1,"#e88a4a");
  ctx.fillStyle = sky; ctx.fillRect(-14,-14,W+28,H*0.47+14);
  /* stars */
  ctx.fillStyle = "rgba(255,255,255,.55)";
  for (let i=0;i<46;i++){
    const sx = ((i*173.3) % W), sy = ((i*97.7) % (H*0.26));
    ctx.globalAlpha = 0.25 + ((i*37)%10)/16;
    ctx.fillRect(sx, sy, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
  /* sun */
  const horizon = H*0.455;
  const sunX = W*0.72, sunY = horizon - H*0.055;
  const glow = ctx.createRadialGradient(sunX,sunY,4,sunX,sunY,H*0.34);
  glow.addColorStop(0,"rgba(255,196,110,.85)"); glow.addColorStop(0.25,"rgba(255,150,80,.32)");
  glow.addColorStop(1,"rgba(255,150,80,0)");
  ctx.fillStyle = glow; ctx.fillRect(sunX-H*0.36, sunY-H*0.36, H*0.72, H*0.72);
  ctx.beginPath(); ctx.arc(sunX,sunY,H*0.038,0,Math.PI*2);
  ctx.fillStyle = "#ffd9a0"; ctx.fill();

  /* mesas / mountains (parallax with distance) */
  const par = (S.distance*0.6) % W;
  ctx.fillStyle = "#2c2b47";
  ctx.beginPath(); ctx.moveTo(-14,horizon);
  const peaks = [0.30,0.16,0.24,0.10,0.09,0.13,0.27,0.15,0.10,0.11,0.19,0.14];
  for (let i=0;i<=12;i++){
    const px = (i/12)*(W+28) - 14 - (par*0.12 % (W/12));
    ctx.lineTo(px, horizon - peaks[i%peaks.length]*H*0.62);
    ctx.lineTo(px + W/24, horizon - peaks[i%peaks.length]*H*0.30);
  }
  ctx.lineTo(W+14,horizon); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#232038";
  ctx.beginPath(); ctx.moveTo(-14,horizon);
  for (let i=0;i<=10;i++){
    const px = (i/10)*(W+28) - 14 - (par*0.3 % (W/10));
    ctx.lineTo(px, horizon - (0.05 + ((i*53)%7)/7*0.075)*H);
  }
  ctx.lineTo(W+14,horizon); ctx.closePath(); ctx.fill();

  /* desert floor */
  const floor = ctx.createLinearGradient(0,horizon,0,H);
  floor.addColorStop(0,"#7a4a34"); floor.addColorStop(0.4,"#5d3a2c"); floor.addColorStop(1,"#3a2822");
  ctx.fillStyle = floor; ctx.fillRect(-14,horizon,W+28,H-horizon+14);

  /* road: perspective strips. z in metres ahead of camera. */
  const curve = Math.sin(S.distance*0.0016) * W*0.10 + Math.sin(S.distance*0.00043)*W*0.06;
  const project = z => {
    const p = 1 / (1 + z*0.055);
    return {
      y: horizon + (H - horizon) * p,
      half: W*0.012 + W*0.47 * Math.pow(p, 1.12),
      cx: W/2 + curve * Math.pow(1-p, 2.2),
      p
    };
  };
  const SEG = 6;
  const baseSeg = Math.floor(S.distance / SEG);
  const frac = S.distance - baseSeg*SEG;
  const strips = [];
  for (let i=26;i>=0;i--){
    const z0 = i*SEG - frac, z1 = z0 + SEG;
    strips.push({ i: baseSeg+i, a: project(Math.max(z0,0.01)), b: project(z1), z:z0 });
  }
  for (const st of strips){
    const {a,b} = st, alt = ((st.i % 2)+2)%2 === 0;
    /* rumble strips */
    ctx.fillStyle = alt ? "#c8402f" : "#e8e2d6";
    ctx.beginPath();
    ctx.moveTo(a.cx-a.half*1.09,a.y); ctx.lineTo(a.cx+a.half*1.09,a.y);
    ctx.lineTo(b.cx+b.half*1.09,b.y); ctx.lineTo(b.cx-b.half*1.09,b.y);
    ctx.closePath(); ctx.fill();
    /* asphalt */
    ctx.fillStyle = alt ? "#2e333b" : "#333942";
    ctx.beginPath();
    ctx.moveTo(a.cx-a.half,a.y); ctx.lineTo(a.cx+a.half,a.y);
    ctx.lineTo(b.cx+b.half,b.y); ctx.lineTo(b.cx-b.half,b.y);
    ctx.closePath(); ctx.fill();
    /* edge lines */
    ctx.fillStyle = "rgba(240,244,248,.85)";
    for (const sgn of [-1,1]){
      ctx.beginPath();
      ctx.moveTo(a.cx+sgn*a.half*0.94, a.y); ctx.lineTo(a.cx+sgn*a.half*0.985, a.y);
      ctx.lineTo(b.cx+sgn*b.half*0.985, b.y); ctx.lineTo(b.cx+sgn*b.half*0.94, b.y);
      ctx.closePath(); ctx.fill();
    }
    /* lane dashes (two lanes each way feel: dashes at ±1/3) */
    if (alt){
      ctx.fillStyle = "rgba(255,214,120,.92)";
      for (const off of [-0.34, 0, 0.34]){
        const wdt = off===0 ? 0.016 : 0.013;
        ctx.beginPath();
        ctx.moveTo(a.cx+(off-wdt)*a.half, a.y); ctx.lineTo(a.cx+(off+wdt)*a.half, a.y);
        ctx.lineTo(b.cx+(off+wdt)*b.half, b.y); ctx.lineTo(b.cx+(off-wdt)*b.half, b.y);
        ctx.closePath(); ctx.fill();
      }
    }
  }
  /* roadside posts + cacti */
  for (let i=22;i>=0;i--){
    const segIdx = baseSeg + i;
    const z = i*SEG*2 - (S.distance - Math.floor(S.distance/(SEG*2))*SEG*2);
    if (z < 0.4) continue;
    const pr = project(z);
    const postH = 26 * pr.p + 1.5, postW = Math.max(1, 5*pr.p);
    for (const sgn of [-1,1]){
      const px = pr.cx + sgn*pr.half*1.22;
      ctx.fillStyle = "#1d1a24";
      ctx.fillRect(px-postW/2, pr.y-postH, postW, postH);
      ctx.fillStyle = sgn<0 ? "#ff5a4a" : "#ffd9a0";
      ctx.fillRect(px-postW/2, pr.y-postH, postW, Math.max(1.4, postH*0.2));
    }
    if (((segIdx*7)%5)===0){
      const pr2 = project(z+3), sgn = (segIdx%2===0)?-1:1;
      const px = pr2.cx + sgn*pr2.half*1.75, ch = 64*pr2.p+2, cw = Math.max(1.5, 9*pr2.p);
      ctx.fillStyle = "#1e3328";
      ctx.fillRect(px-cw/2, pr2.y-ch, cw, ch);
      ctx.fillRect(px-cw*1.5, pr2.y-ch*0.72, cw*0.8, ch*0.34);
      ctx.fillRect(px+cw*0.7, pr2.y-ch*0.82, cw*0.8, ch*0.42);
    }
  }

  /* tyre smoke */
  if (S.slip > 0.3 && Math.random() < S.slip){
    smoke.push({ x: W/2 + (Math.random()-0.5)*W*0.34, y: H*0.94,
                 r: 12+Math.random()*20, life: 1, vx:(Math.random()-0.5)*36 });
  }
  for (let i=smoke.length-1;i>=0;i--){
    const p = smoke[i];
    p.life -= 0.016; p.r += 1.5; p.x += p.vx*0.016; p.y -= 0.7;
    if (p.life<=0){ smoke.splice(i,1); continue; }
    ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
    ctx.fillStyle = `rgba(205,212,220,${0.20*p.life})`; ctx.fill();
  }

  /* hood + dash silhouette */
  const hoodY = H*0.845 + vib*0.6;
  const hood = ctx.createLinearGradient(0,hoodY,0,H);
  hood.addColorStop(0,"#232b38"); hood.addColorStop(0.25,"#161d28"); hood.addColorStop(1,"#0b0f16");
  ctx.fillStyle = hood;
  ctx.beginPath();
  ctx.moveTo(W*0.06,H+14); ctx.lineTo(W*0.20,hoodY); ctx.quadraticCurveTo(W/2,hoodY-H*0.035,W*0.80,hoodY);
  ctx.lineTo(W*0.94,H+14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,170,90,.35)"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W*0.20,hoodY); ctx.quadraticCurveTo(W/2,hoodY-H*0.035,W*0.80,hoodY); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.07)"; ctx.lineWidth = 3;
  for (const fx of [0.36,0.64]){
    ctx.beginPath(); ctx.moveTo(W*fx, hoodY+H*0.012); ctx.lineTo(W*(fx+(fx<0.5?-0.05:0.05)), H); ctx.stroke();
  }
  /* A-pillars / vignette */
  /* filmic grade: warm highlights up top, cool shadows down low */
  const grade = ctx.createLinearGradient(0,0,0,H);
  if (cond === "sunset"){
    grade.addColorStop(0,"rgba(70,50,110,.10)");
    grade.addColorStop(0.45,"rgba(255,150,80,.05)");
    grade.addColorStop(1,"rgba(20,26,48,.16)");
  } else if (night){
    grade.addColorStop(0,"rgba(30,50,90,.10)");
    grade.addColorStop(1,"rgba(4,8,18,.20)");
  } else if (rain || foggy){
    grade.addColorStop(0,"rgba(120,145,170,.08)");
    grade.addColorStop(1,"rgba(30,40,55,.14)");
  } else {
    grade.addColorStop(0,"rgba(255,246,200,.04)");
    grade.addColorStop(1,"rgba(30,45,70,.10)");
  }
  ctx.fillStyle = grade; ctx.fillRect(-16,-16,W+32,H+32);
  const vig = ctx.createRadialGradient(W/2,H*0.52,H*0.34,W/2,H*0.52,W*0.72);
  vig.addColorStop(0,"rgba(0,0,0,0)"); vig.addColorStop(1,"rgba(4,6,10,.5)");
  ctx.fillStyle = vig; ctx.fillRect(-14,-14,W+28,H+28);
  ctx.fillStyle = "rgba(8,11,16,.9)";
  ctx.beginPath(); ctx.moveTo(-14,-14); ctx.lineTo(W*0.075,-14); ctx.lineTo(W*0.015,H+14); ctx.lineTo(-14,H+14); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(W+14,-14); ctx.lineTo(W*0.925,-14); ctx.lineTo(W*0.985,H+14); ctx.lineTo(W+14,H+14); ctx.closePath(); ctx.fill();

  /* speed streaks */
  if (speedKmh > 115){
    ctx.strokeStyle = `rgba(255,255,255,${clamp((speedKmh-115)/260,0,0.32)})`;
    ctx.lineWidth = 2;
    for (let i=0;i<9;i++){
      const sy = ((i*89.3 + S.time*640*(1+i*0.13)) % H);
      const sx = i%2 ? W*0.045 : W*0.955;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (i%2?-1:1)*6, sy + 34 + speedKmh*0.22); ctx.stroke();
    }
  }
  ctx.restore();
}

/* ================================================================
   HUD refresh + main loop
   ================================================================ */
const fills = {
  clutch: document.querySelector("#pedalClutch .fill"),
  brake:  document.querySelector("#pedalBrake .fill"),
  gas:    document.querySelector("#pedalGas .fill")
};
const sliderUI = {
  clutch:{ el:$("pedalClutch"), thumb:document.querySelector("#pedalClutch .thumb"), val:document.querySelector("#pedalClutch .pval") },
  brake: { el:$("pedalBrake"),  thumb:document.querySelector("#pedalBrake .thumb"),  val:document.querySelector("#pedalBrake .pval") },
  gas:   { el:$("pedalGas"),    thumb:document.querySelector("#pedalGas .thumb"),    val:document.querySelector("#pedalGas .pval") }
};
/* a label is only written when its words change, and in the text it already has */
function putText(el, t, html){
  t = String(t);
  if (html){                                     /* "12 <small>bar</small>": mostly just the number changes */
    const was = el._html, k = t.indexOf("<"), n = el.firstChild; if (was === t) return; el._html = t;
    if (was && k > 0 && was.slice(was.indexOf("<")) === t.slice(k) && n && n.nodeType === 3) n.nodeValue = t.slice(0, k); else el.innerHTML = t;
  }
  else if (el.textContent !== t){ const n = el.firstChild; if (n && n.nodeType === 3 && !n.nextSibling) n.nodeValue = t; else el.textContent = t; }      /* a new text node costs a full style pass (the :has() rules), new words in the old one do not */
}
function refreshSliderUI(name, value){
  const ui = sliderUI[name], st = sliderState[name];
  const pct = Math.round(clamp(value,0,1)*100);
  putText(ui.val, pct + "%");
  ui.el.setAttribute("aria-valuenow", String(pct));
  /* thumb follows the finger while dragging; otherwise it sits where that
     pedal value lives on the adaptive curve */
  const rawPos = st.value !== null ? st.raw
               : sliderInverse(name, value);
  ui.thumb.style.bottom = (clamp(rawPos,0,1)*100) + "%";
}
$("biteMark").style.left = (BITE_TOP*100) + "%";
let frame = 0;
function refreshHUDCore(){
  const E = eng();
  const sweep = S.sweepUntil && performance.now() < S.sweepUntil
    ? Math.sin((1-(S.sweepUntil-performance.now())/900)*Math.PI) : 0;
  const idleVib = S.engineOn && Math.abs(S.speed) < 0.5 ? Math.sin(S.time*43)*13*(S.rpm<1400?1:0.3) : 0;
  const rpmFrac = sweep>0 ? sweep : clamp((S.rpm+idleVib)/tachMax,0,1);
  S._rpmDisp = S._rpmDisp===undefined ? rpmFrac : S._rpmDisp + (rpmFrac-S._rpmDisp)*0.55;
  if (tachNeedle) tachNeedle.style.transform = `rotate(${needleDeg(S._rpmDisp)}deg)`;
  if (tachArc) tachArc.style.strokeDashoffset = String(396*(1-S._rpmDisp));
  /* authoritative speed is S.speed in m/s; mph = x2.23694, km/h = x3.6.
     Deadband under 0.5 mph: stopped reads a true integer 0. */
  const rawDisp = S.units==="mph" ? Math.abs(S.speed)*2.23694 : Math.abs(S.speed)*3.6;
  const dispSpeed = rawDisp < 0.5 ? 0 : rawDisp;
  const spdFrac = sweep>0 ? sweep : clamp(dispSpeed/speedMax,0,1);
  S._spdDisp = S._spdDisp===undefined ? spdFrac : S._spdDisp + (spdFrac-S._spdDisp)*0.5;
  if (speedNeedle) speedNeedle.style.transform = `rotate(${needleDeg(S._spdDisp)}deg)`;
  if (speedArc) speedArc.style.strokeDashoffset = String(396*(1-S._spdDisp));
  /* shift LEDs + tach bar + secondary bars (visible cluster) */
  const ledFrac = clamp(S.rpm/E.redline,0,1);
  const lit = S.engineOn ? Math.round(clamp((ledFrac-0.55)/0.45,0,1)*8) : 0;
  const leds = $("shiftLeds");
  if (leds && leds._lit !== lit){ leds._lit = lit;
    [...leds.children].forEach((el,i)=>{ el.className = i<lit ? (i<3?"on-g":i<6?"on-a":"on-r") : ""; }); }
  const tb = $("tachBarFill"); if (tb) tb.style.width = (ledFrac*100).toFixed(1)+"%";
  const mb = $("miniBoost"); if (mb) mb.style.width =
    (E.turbo ? clamp(S.boost/E.turbo.maxBoost,0,1)*100 : clamp(S.throttle,0,1)*100)+"%";
  const mt = $("miniTemp"); if (mt) mt.style.width = clamp((S.temp-40)/90,0,1)*100+"%";
  const mf = $("miniFuel"); if (mf) mf.style.width = clamp(S.fuel,0,100)+"%";
  const mw = $("miniWarn");
  if (mw){ const w = S.celReason || (S.temp>105 ? "TEMP HIGH" : S.fuel<12 ? "LOW FUEL" : "");
    putText(mw, w); }
  /* temp pill: blue cold / normal / amber 105 / red 115 */
  {
    const pill = $("tempPill");
    if (pill){
      const cls = "temp-pill" + (S.temp > 115 ? " over" : S.temp > 105 ? " hot" : S.temp >= 70 ? " warm" : "");
      if (pill.className !== cls) pill.className = cls;
      const tv = tempText(S.temp);
      const el = $("tempPillVal"); if (el) putText(el, tv);
      const fill = $("tempPillFill"); if (fill) fill.style.width = clamp((S.temp-40)/90,0,1)*100 + "%";
    }
    const fp = $("fuelPill");
    if (fp){
      const cls = "fuel-pill" + (S.fuel < 6 ? " crit" : S.fuel < 16 ? " low" : "");
      if (fp.className !== cls) fp.className = cls;
      const fv = Math.round(S.fuel) + "%";
      const el = $("fuelPillVal"); if (el) putText(el, fv);
      const fill = $("fuelPillFill"); if (fill) fill.style.width = clamp(S.fuel,0,100) + "%";
    }
    /* telltales: only lit = needs attention; arrows blink with the lamps */
    const blinkOn = BLINK.on();
    const setTell = (id, on, extra) => {
      const el = $(id); if (!el) return;
      const cls = "tell" + (id === "tellLeft" || id === "tellRight" ? " arrow" : id === "tellCel" ? " cel" : "")
        + (on ? " on" : "") + (on && extra ? " " + extra : "");
      if (el.className !== cls) el.className = cls;
    };
    const bulb = sweep > 0.05;
    setTell("tellLeft",  bulb || ((S.hazard || S.signal === -1) && blinkOn));
    setTell("tellRight", bulb || ((S.hazard || S.signal ===  1) && blinkOn));
    setTell("tellCel", bulb || !!S.celReason, S.celFlash ? "flash" : "");
    const celEl = $("tellCel"); if (celEl) celEl.title = S.celReason ? "Check engine: " + S.celReason : "Check engine";
    setTell("tellOil", bulb || (S.engineOn && !E.electric && ((S.oilPressure < 1.0 && S.rpm > 1400) || (S.oilLevel ?? 1) < 0.35)), "red");
    setTell("tellTemp", bulb || S.temp > 105, S.temp > 115 ? "red" : "");
    setTell("tellBatt", bulb || ((S.battery ?? 12.6) < 11.4 || (S.engineOn && (S.voltage ?? 14) < 12.2)), "red");
    setTell("tellFuel", bulb || S.fuel < 16, S.fuel < 6 ? "red" : "");
    setTell("tellBrake", bulb || S.handbrake || (S.brakeTemp || 40) > S.brakeFadeAt || S.pads > CHASSIS.THIN, S.handbrake || S.pads >= 1 ? "red" : "");
    setTell("tellAbs", bulb && carHasAids() || S.time < (S.absFlashUntil || 0));
    setTell("tellTc", bulb && carHasAids() || S.time < (S.tcFlashUntil || 0));
    setTell("tellTire", bulb || !!S.flatTire || (S.tirePressure || 32) < 26 || S.tireWear > 0.75, S.flatTire ? "red" : "");
    setTell("tellLights", bulb || headlightsOn(PX.dark), "green");
    /* signal pad + legacy buttons stay in sync */
    const syncSig = (id, on) => { const b = $(id);
      if (b && b.getAttribute("aria-pressed") !== String(!!on)) b.setAttribute("aria-pressed", String(!!on)); };
    syncSig("sigLeftBtn", S.signal === -1); syncSig("sigRightBtn", S.signal === 1);
    syncSig("hazardPadBtn", S.hazard);
    syncSig("signalLeftBtn", S.signal === -1); syncSig("signalRightBtn", S.signal === 1);
    syncSig("hazardBtn", S.hazard);
  }
  putText($("rpmVal"), String(Math.round(S.rpm / 10) * 10));
  putText($("speedVal"), String(Math.round(dispSpeed)));

  const nearRed = S.engineOn && S.rpm > E.redline - 450;
  if (shiftDot){
    shiftDot.setAttribute("fill", S.fuelCut ? "#ff453a" : nearRed ? "#ffb02e" : "#2a3648");
    $("shiftFlash").style.opacity = S.fuelCut && Math.floor(S.time*9)%2===0 ? "1" : "0";
  }

  if (E.turbo){
    putText($("boostVal"), S.boost.toFixed(2) + " <small>bar</small>", true);
    $("boostMeter").style.width = clamp(S.boost/E.turbo.maxBoost*100,0,100) + "%";
  } else {
    const vac = S.engineOn ? (-0.65 + S.throttle*0.62) : 0;
    putText($("boostVal"), vac.toFixed(2) + " <small>bar</small>", true);
    $("boostMeter").style.width = (S.engineOn ? clamp((vac+0.7)/0.7*100,0,100) : 0) + "%";
  }
  putText($("tempVal"), tempText(S.temp).replace("°", " <small>°") + "</small>", true);
  $("tempMeter").style.width = clamp((S.temp-20)/110*100,0,100) + "%";
  putText($("loadVal"), Math.round(clamp(S.load,0,1)*100) + " <small>%</small>", true);
  $("loadMeter").style.width = clamp(S.load*100,0,100) + "%";
  putText($("accelVal"), S.lastAccel ? S.lastAccel.toFixed(2) + " <small>s</small>"
                            : S.accelBest ? S.accelBest.toFixed(2) + " <small>s best</small>" : "— <small>s</small>", true);
  $("tripMeter").style.width = clamp((Math.abs(S.distance)%1000)/10,0,100) + "%";

  $("barClutch").style.width = (S.clutchPedal*100)+"%";
  $("barBrake").style.width = (S.brake*100)+"%";
  $("barThrottle").style.width = (S.throttle*100)+"%";
  putText($("clutchOut"), Math.round(S.clutchPedal*100)+"%");
  putText($("brakeOut"), Math.round(S.brake*100)+"%");
  putText($("throttleOut"), Math.round(S.throttle*100)+"%");
  const dragVal = (name, phys) => {
    const st = sliderState[name];
    /* finger-held or springing back (clutch return): show the slider
       itself, so the %/fill visibly come down with it */
    return (st.pointer !== null || st.touch != null || st.returning) && st.value !== null
      ? st.value : phys;
  };
  fills.clutch.style.height = (dragVal("clutch", S.clutchPedal)*100)+"%";
  fills.brake.style.height = (dragVal("brake", S.brake)*100)+"%";
  fills.gas.style.height = (dragVal("gas", S.throttle)*100)+"%";
  refreshSliderUI("clutch", dragVal("clutch", S.clutchPedal));
  refreshSliderUI("brake", dragVal("brake", S.brake));
  refreshSliderUI("gas", dragVal("gas", S.throttle));
  hbBtn.classList.toggle("active", S.handbrake);
  hbBtn.setAttribute("aria-pressed", String(S.handbrake));
  stageBrakeBtn.classList.toggle("active", S.handbrake);
  stageBrakeBtn.setAttribute("aria-pressed", String(S.handbrake));

  $("chipStall").hidden = !S.stalled;
  $("chipLimiter").hidden = !S.fuelCut;
  $("chipSpin").hidden = S.slip < 0.32;
  $("chipBoost").hidden = !(E.turbo && S.boost > E.turbo.maxBoost*0.55);
  putText($("chipBoost"), "BOOST " + S.boost.toFixed(2) + " BAR");
  $("chipMatch").hidden = S.time > S.matchMsgUntil;
  $("chipHot").hidden = S.temp < 105;
  putText($("chipHot"), S.temp > 115 ? "OVERHEATING " + tempText(S.temp) : "ENGINE HOT " + tempText(S.temp));
  if (S.pendingGear !== null) refreshGearUI();
}

let lastT = performance.now();
/* Fixed 120 Hz simulation with render interpolation: physics always
   advances in identical 1/120 s steps whatever the display refresh
   (30/60/120/144 Hz), and the renderer draws the state interpolated
   between the last two steps, so motion is equally smooth at any
   frame rate and never judders when a frame lands between steps.
   Frame dt is clamped to 50 ms and at most 6 steps run per frame;
   any larger backlog is dropped instead of spiralling. */
const SIM_STEP = 1/120;
let simAcc = 0, simPrev = null, simCurr = null, simAlpha = 1, simStepsLast = 0;
/* everything on the road that drives: all of it glides between steps, or it shakes against the player's car */
const simMovers = () => [].concat(S.traffic || [], S.cops || [], S.movers || [], S.opponents || [], S.rival || [], S.leaver || [], S.help && S.help.veh || []);
function snapSim(){
  const tr = new Map();
  for (const c of simMovers()) tr.set(c, [c.dist, c.lat]);
  return { distance:S.distance, lat:S.lat || 0, speed:S.speed, rpm:S.rpm,
           pitch:S.pitch || 0, yaw:S.yaw || 0, roll:S.roll || 0,
           airY:S.airY || 0, traffic:tr };
}
function applyInterp(alpha){
  if (!simPrev || !simCurr || alpha >= 1) return null;
  if (Math.abs(simCurr.distance - simPrev.distance) > 25) return null; /* teleport/reset */
  const L = (a, b) => a + (b - a) * alpha;
  const saved = { distance:S.distance, lat:S.lat, speed:S.speed, rpm:S.rpm,
                  pitch:S.pitch, yaw:S.yaw, roll:S.roll, airY:S.airY, traffic:[] };
  S.distance = L(simPrev.distance, simCurr.distance);
  S.lat = L(simPrev.lat, simCurr.lat);
  S.speed = L(simPrev.speed, simCurr.speed);
  S.rpm = L(simPrev.rpm, simCurr.rpm);
  S.pitch = L(simPrev.pitch, simCurr.pitch);
  S.yaw = L(simPrev.yaw, simCurr.yaw);
  S.roll = L(simPrev.roll, simCurr.roll);
  S.airY = L(simPrev.airY, simCurr.airY);
  for (const c of simMovers()){
    const pv = simPrev.traffic.get(c);
    if (pv && Math.abs(c.dist - pv[0]) < 25){
      saved.traffic.push([c, c.dist, c.lat]);
      c.dist = L(pv[0], c.dist); c.lat = L(pv[1], c.lat);
    }
  }
  return saved;
}
function restoreInterp(saved){
  if (!saved) return;
  S.distance = saved.distance; S.lat = saved.lat; S.speed = saved.speed;
  S.rpm = saved.rpm; S.pitch = saved.pitch; S.yaw = saved.yaw;
  S.roll = saved.roll; S.airY = saved.airY;
  for (const [c, d, l] of saved.traffic){ c.dist = d; c.lat = l; }
}
window.__simTiming = { step: SIM_STEP,
  alpha: () => simAlpha, stepsLast: () => simStepsLast, acc: () => simAcc };
function loop(now){
  requestAnimationFrame(loop);
  const rawDt = Math.min(Math.max((now - lastT)/1000, 0), 0.10);
  lastT = now;
  frame++; SPARE.begin();
  if (typeof pollGamepad === "function") pollGamepad();
  if (S.uiPaused || S.photoMode) S.shake = 0;      /* the physics fades a shake out, and it stands still here: the start screen kept shaking after a crash */
  if (S.uiPaused){ simAcc = 0; simPrev = simCurr = null;
    drawRoad(); if ((frame % 4) === 0) refreshHUD(); return; }
  if (S.photoMode){ simAcc = 0; simPrev = simCurr = null;
    drawRoad(); refreshHUD(); return; }
  if (S.replayActive){
    simAcc = 0; simPrev = simCurr = null;
    if (typeof stepReplay === "function") stepReplay(rawDt);
    drawRoad(); refreshHUD(); updateAudio(); return;
  }
  let dt = rawDt;
  if (S.slowMo && (S.slowMeter||0) > 0){ dt *= 0.32; S.slowMeter = Math.max(0,(S.slowMeter||0)-dt*0.55); }
  dt *= DBG.timeScale * SMASH.slow();
  if (DBG.god){ S.damage = 0; S.align = 0; S.gearboxDmg = 0; S.clutchWear = 0; S.engineFire = false; S.flatTire = false; S.coolantLow = false; S.plugFoul = 0; if (S.temp > 96) S.temp = 96; }
  if (window.__dbgFpsTick) window.__dbgFpsTick(now);
  if (rawDt > 0) window.__fpsNow = Math.round(
    (window.__fpsNow || 60) * 0.92 + (1 / Math.max(rawDt, 0.001)) * 0.08);
  simAcc += dt;
  let steps = 0;
  /* dt applied once, in fixed 120 Hz steps; up to 12 steps keeps
     real time down to 10 fps instead of slow-motion (the old 6-step
     cap made gas feel dead on a struggling phone) */
  while (simAcc >= SIM_STEP && steps < 12){
    simPrev = snapSim();
    physics(SIM_STEP);
    simAcc -= SIM_STEP;
    steps++;
  }
  if (steps === 12 && simAcc >= SIM_STEP) simAcc = SIM_STEP * 0.999; /* drop backlog, keep phase */
  simStepsLast = steps;
  simCurr = snapSim();
  simAlpha = clamp(simAcc / SIM_STEP, 0, 1);
  if (typeof recordReplayFrame === "function") recordReplayFrame(dt);
  const saved = applyInterp(simAlpha);
  drawRoad();
  restoreInterp(saved);
  refreshHUD(frame % 3 !== 0);   /* gauges every frame, stat cards at 1/3 rate */
  updateAudio();
  if ((frame % 9) === 0 && $("drawer").classList.contains("open")){ drawTorqueCurve(); if ((frame % 18) === 0 && typeof drawGearGraph === "function") drawGearGraph(); }   /* only while the page they are on is open */
  if (typeof megaFrame === "function") megaFrame(dt);
  SPARE.end();
}


/* ================================================================
   Expansion pack — steering, modes, weather, traffic, garage,
   cameras, records. Wraps the core physics/audio/HUD.
   ================================================================ */

/* ---- extra engines ---- */
ENGINES.push(
  { id:"rotary", rotors:2, name:"Twin-Rotor", short:"1.3L Twin-Rotor",
    desc:"1.3L twin-rotor rotary · screams to 9,000 rpm, no pistons",
    cyl:6, idle:1100, redline:9000, inertia:0.11, mass:1240,
    finalDrive:4.10, ratios:[3.40,3.48,2.20,1.55,1.20,0.95,0.75],
    curve:[[1200,150],[2500,215],[4000,265],[5500,300],[7000,305],[8200,285],[9000,250]],
    turbo:{ maxBoost:0.85, spoolStart:2600, spoolFull:4600, share:0.38, bov:true },
    cdA:0.60, clutchMax:760, voice:{ bright:1.6, rumble:0.4, burble:0.55 } },
  { id:"flat6", name:"Flat-6", short:"4.0L NA Flat-6",
    desc:"4.0L naturally aspirated flat-6 · 9,000 rpm, razor throttle",
    cyl:6, idle:900, redline:9000, inertia:0.14, mass:1420,
    finalDrive:3.80, ratios:[3.10,3.40,2.25,1.65,1.30,1.05,0.86],
    curve:[[1000,260],[2200,360],[3600,440],[5200,495],[6800,510],[8000,485],[9000,430]],
    turbo:null, cdA:0.62, clutchMax:980, voice:{ bright:1.45, rumble:0.65, burble:0.3 } },
  { id:"scv8", name:"Supercharged V8", short:"6.2L Supercharged V8",
    desc:"6.2L supercharged V8 · instant boost, huge torque everywhere",
    cyl:8, idle:800, redline:6500, inertia:0.26, mass:1720,
    finalDrive:3.30, ratios:[3.00,3.10,1.95,1.40,1.08,0.87,0.70],
    curve:[[900,520],[1800,700],[3000,800],[4200,835],[5400,790],[6500,690]],
    turbo:{ maxBoost:0.95, spoolStart:700, spoolFull:1100, share:0.42, bov:false },
    cdA:0.68, clutchMax:1250, voice:{ bright:0.9, rumble:1.15, burble:0.9 } },
  { id:"ev", name:"Electric Motor", short:"Dual-Motor EV",
    desc:"Dual electric motors · instant torque, no stall, near silent",
    cyl:2, idle:0, redline:11000, inertia:0.10, mass:1850, electric:true,
    finalDrive:2.60, ratios:[2.60,2.60,2.05,1.65,1.35,1.12,0.95],
    curve:[[200,780],[1500,820],[3500,760],[6000,640],[8500,500],[11000,360]],
    turbo:null, cdA:0.58, clutchMax:1500, voice:{ bright:1.8, rumble:0.12, burble:0 } },
  /* new ones go at the end: saves remember an engine by its place in this list */
  { id:"i3t", name:"Turbo Three", short:"1.2L Turbo I3",
    desc:"1.2L turbo three-cylinder · small, thrummy, always working hard",
    cyl:3, idle:900, redline:6500, inertia:0.12, mass:1050,
    finalDrive:4.20, ratios:[3.40,3.70,2.15,1.45,1.08,0.86,0.70],
    curve:[[900,105],[1500,175],[2200,220],[4000,222],[5200,200],[6500,158]],
    turbo:{ maxBoost:1.10, spoolStart:1500, spoolFull:2800, share:0.42, bov:true },
    cdA:0.62, clutchMax:560, voice:{ bright:0.9, rumble:0.7, burble:0.35 } },
  { id:"na4", name:"High-Rev Four", short:"2.0L NA I4",
    desc:"2.0L naturally aspirated inline-4 · changes cams at 6,000 and screams to 8,800",
    cyl:4, idle:950, redline:8800, inertia:0.11, mass:1200,
    finalDrive:4.30, ratios:[3.30,3.45,2.15,1.58,1.24,1.00,0.82],
    curve:[[1000,135],[2500,185],[4500,212],[6000,222],[7500,230],[8800,208]],
    turbo:null, cdA:0.60, clutchMax:640, voice:{ bright:1.5, rumble:0.5, burble:0.3 } },
  { id:"i5t", name:"Turbo Five", short:"2.5L Turbo I5",
    desc:"2.5L turbo inline-5 · uneven rally warble, big mid-range shove",
    cyl:5, idle:850, redline:7200, inertia:0.17, mass:1420,
    finalDrive:3.85, ratios:[3.20,3.50,2.10,1.46,1.12,0.89,0.71],
    curve:[[900,215],[1700,360],[2400,495],[4500,505],[5800,475],[7200,395]],
    turbo:{ maxBoost:1.45, spoolStart:1900, spoolFull:3300, share:0.48, bov:true },
    cdA:0.63, clutchMax:1010, voice:{ bright:1.1, rumble:0.8, burble:0.55 } },
  { id:"i6t", name:"Twin-Turbo Six", short:"3.0L Twin-Turbo I6",
    desc:"3.0L twin-turbo straight-six · silky low down, tears at the top",
    cyl:6, idle:800, redline:7500, inertia:0.19, mass:1530,
    finalDrive:3.60, ratios:[3.10,3.35,2.05,1.45,1.12,0.90,0.72],
    curve:[[900,270],[1700,450],[2400,610],[4500,625],[6000,590],[7500,485]],
    turbo:{ maxBoost:1.35, spoolStart:1700, spoolFull:3000, share:0.45, bov:true },
    cdA:0.64, clutchMax:1230, voice:{ bright:1.15, rumble:0.75, burble:0.45 } },
  { id:"v6", name:"V6", short:"3.5L NA V6",
    desc:"3.5L naturally aspirated V6 · raspy, willing, everyday strong",
    cyl:6, vee:true, idle:750, redline:6800, inertia:0.18, mass:1480,
    finalDrive:3.65, ratios:[3.10,3.35,2.05,1.45,1.12,0.90,0.72],
    curve:[[800,225],[2000,315],[3500,358],[4800,368],[6000,345],[6800,300]],
    turbo:null, cdA:0.64, clutchMax:760, voice:{ bright:1.0, rumble:0.75, burble:0.45 } },
  { id:"fpv8", name:"Flat-Plane V8", short:"4.5L Flat-Plane V8",
    desc:"4.5L flat-plane V8 · no burble, just a hard race-car howl to 9,000 rpm",
    cyl:8, idle:1000, redline:9000, inertia:0.14, mass:1430,
    finalDrive:3.75, ratios:[3.05,3.40,2.28,1.68,1.33,1.08,0.88],
    curve:[[1000,285],[2500,425],[4500,520],[6000,542],[7800,512],[9000,442]],
    turbo:null, cdA:0.62, clutchMax:1050, voice:{ bright:1.4, rumble:0.7, burble:0.35 } },
  { id:"bbv8", name:"Big-Block V8", short:"7.0L Big-Block V8",
    desc:"7.0L big-block V8 · lumpy cam, open pipes, shakes the street",
    cyl:8, idle:700, redline:6200, inertia:0.29, mass:1700,
    finalDrive:3.30, ratios:[3.00,3.10,1.95,1.40,1.08,0.87,0.70],
    curve:[[800,520],[1800,630],[3000,705],[4200,695],[5300,620],[6200,510]],
    turbo:null, cdA:0.68, clutchMax:1300, voice:{ bright:0.75, rumble:1.25, burble:1.0 } },
  { id:"v12", name:"V12", short:"6.5L NA V12",
    desc:"6.5L naturally aspirated V12 · twelve cylinders, one long scream to 8,700",
    cyl:12, idle:900, redline:8700, inertia:0.18, mass:1580,
    finalDrive:3.60, ratios:[3.00,3.35,2.25,1.66,1.32,1.07,0.87],
    curve:[[1000,390],[2500,560],[4500,675],[6500,715],[7800,690],[8700,605]],
    turbo:null, cdA:0.64, clutchMax:1420, voice:{ bright:1.45, rumble:0.75, burble:0.35 } },
  { id:"flat4t", name:"Turbo Boxer Four", short:"2.5L Turbo Boxer-4",
    desc:"2.5L turbo boxer-4 · unequal headers, that off-beat rumble",
    cyl:4, idle:800, redline:7000, inertia:0.15, mass:1340,
    finalDrive:4.00, ratios:[3.30,3.55,2.10,1.46,1.10,0.88,0.70],
    curve:[[900,190],[1800,300],[2800,410],[4500,407],[5800,370],[7000,290]],
    turbo:{ maxBoost:1.30, spoolStart:2000, spoolFull:3300, share:0.46, bov:true },
    cdA:0.63, clutchMax:900, voice:{ bright:1.0, rumble:0.9, burble:0.6 } },
  { id:"i6", name:"Straight-Six", short:"2.8L NA I6",
    desc:"2.8L naturally aspirated straight-six · smooth as glass, sings when you push it",
    cyl:6, idle:750, redline:7000, inertia:0.17, mass:1380,
    finalDrive:3.75, ratios:[3.20,3.50,2.10,1.48,1.14,0.91,0.73],
    curve:[[800,185],[2000,245],[3500,280],[5000,275],[6200,250],[7000,215]],
    turbo:null, cdA:0.63, clutchMax:680, voice:{ bright:1.15, rumble:0.6, burble:0.35 } },
  { id:"v6t", name:"Twin-Turbo V6", short:"3.8L Twin-Turbo V6",
    desc:"3.8L twin-turbo V6 · hard, gravelly shove from low down",
    cyl:6, vee:true, idle:750, redline:7100, inertia:0.19, mass:1600,
    finalDrive:3.60, ratios:[3.10,3.45,2.10,1.48,1.14,0.90,0.72],
    curve:[[900,300],[1800,500],[2600,640],[4600,645],[6000,590],[7100,480]],
    turbo:{ maxBoost:1.30, spoolStart:1700, spoolFull:2900, share:0.45, bov:true },
    cdA:0.64, clutchMax:1260, voice:{ bright:1.0, rumble:0.85, burble:0.5 } },
  { id:"ttv8", name:"Twin-Turbo V8", short:"4.0L Twin-Turbo V8",
    desc:"4.0L twin-turbo V8 · deep and lazy at idle, thunder on boost",
    cyl:8, idle:700, redline:7000, inertia:0.22, mass:1700,
    finalDrive:3.35, ratios:[3.00,3.30,2.02,1.44,1.11,0.89,0.71],
    curve:[[900,430],[1600,680],[2300,805],[4600,810],[5800,745],[7000,600]],
    turbo:{ maxBoost:1.25, spoolStart:1500, spoolFull:2500, share:0.44, bov:true },
    cdA:0.65, clutchMax:1560, voice:{ bright:0.9, rumble:1.1, burble:0.8 } },
  { id:"i8", name:"Straight-Eight", short:"6.9L Straight-Eight", inline:true,
    desc:"6.9L straight-eight · 1930s grand tourer, slow, deep and velvet",
    cyl:8, idle:550, redline:4600, inertia:0.36, mass:1750,
    finalDrive:2.90, ratios:[3.00,2.90,1.80,1.28,0.98,0.80,0.66],
    curve:[[500,440],[1200,540],[2200,585],[3200,560],[4000,490],[4600,410]],
    turbo:null, cdA:0.70, clutchMax:1100, voice:{ bright:0.6, rumble:1.1, burble:0.5 } },
  { id:"w16", name:"Quad-Turbo W16", short:"8.0L Quad-Turbo W16",
    desc:"8.0L quad-turbo W16 · sixteen cylinders and four turbos, a jet on a leash",
    cyl:16, idle:750, redline:6900, inertia:0.30, mass:1950,
    finalDrive:3.05, ratios:[3.00,3.15,2.05,1.48,1.14,0.91,0.74],
    curve:[[900,430],[1700,660],[2500,980],[3200,1330],[5200,1340],[6200,1230],[6900,1060]],
    turbo:{ maxBoost:1.60, spoolStart:1900, spoolFull:3000, share:0.56, bov:true },
    cdA:0.66, clutchMax:2500, voice:{ bright:1.0, rumble:1.05, burble:0.4 } },
  { id:"vtwin", name:"V-Twin", short:"1.9L V-Twin", vee:true,
    desc:"1.9L motorcycle V-twin · potato-potato at idle, every beat a punch",
    cyl:2, idle:850, redline:5800, inertia:0.13, mass:980,
    finalDrive:3.90, ratios:[3.20,3.50,2.20,1.55,1.20,0.96,0.78],
    curve:[[700,115],[1600,155],[2800,172],[4000,165],[5000,140],[5800,108]],
    turbo:null, cdA:0.62, clutchMax:460, voice:{ bright:0.8, rumble:1.2, burble:0.9 } },
  { id:"sb4", name:"Superbike Four", short:"1.0L Superbike I4",
    desc:"1.0L superbike inline-4 · nothing down low, then a scream to 13,500",
    cyl:4, idle:1300, redline:13500, inertia:0.06, mass:940, rub:0.35,   /* friction against a car engine: small, light parts */
    finalDrive:6.30, ratios:[3.10,3.20,2.20,1.66,1.34,1.12,0.95],
    curve:[[1200,55],[3500,82],[6000,102],[9000,118],[11000,117],[12500,108],[13500,92]],
    turbo:null, cdA:0.60, clutchMax:360, voice:{ bright:1.8, rumble:0.35, burble:0.25 } },
  { id:"rot4", rotors:4, name:"Four-Rotor", short:"2.6L Four-Rotor",
    desc:"2.6L four-rotor rotary · race-only, the loudest scream in the garage",
    cyl:8, idle:1250, redline:9500, inertia:0.12, mass:1280,
    finalDrive:3.95, ratios:[3.20,3.40,2.24,1.64,1.28,1.03,0.84],
    curve:[[1200,190],[2500,300],[4500,430],[6500,520],[8200,530],[9500,470]],
    turbo:null, cdA:0.61, clutchMax:1020, voice:{ bright:1.75, rumble:0.45, burble:0.6 } },
  { id:"dslv8", diesel:true, name:"Diesel V8", short:"6.6L Turbo Diesel V8",
    desc:"6.6L turbo-diesel V8 · pulls houses, clatters like one falling",
    cyl:8, idle:650, redline:3900, inertia:0.44, mass:2100,
    finalDrive:3.10, ratios:[3.00,3.30,1.95,1.32,1.00,0.78,0.62],
    curve:[[600,560],[1000,860],[1600,1010],[2400,990],[3000,850],[3900,600]],
    turbo:{ maxBoost:1.80, spoolStart:900, spoolFull:1650, share:0.52, bov:false },
    cdA:0.72, clutchMax:1900, voice:{ bright:0.4, rumble:1.3, burble:0.6 } },
  /* three more for motorcycles only (BIKE_ONLY in 31b), each larger and faster than the one before it. New engines go at the end: a save keeps the place in this list */
  { id:"mv4", name:"Superbike V4", short:"1.2L Superbike V4", vee:true,
    desc:"1.2L superbike V4 · an uneven growl that turns into a howl at 13,000",
    cyl:4, idle:1300, redline:13000, inertia:0.065, mass:948, rub:0.38,
    finalDrive:6.05, ratios:[3.10,3.15,2.20,1.66,1.34,1.12,0.95],
    curve:[[1300,62],[3000,86],[5000,100],[7000,117],[9000,129],[10000,130],[11500,122],[12500,114],[13000,106]],
    turbo:null, cdA:0.60, clutchMax:390, voice:{ bright:1.6, rumble:0.6, burble:0.4 } },
  { id:"hf4", name:"Hyperbike Four", short:"1.4L Hyperbike I4",
    desc:"1.4L hyperbike inline-4 · pulls from any speed in any gear, and does not stop",
    cyl:4, idle:1100, redline:11000, inertia:0.078, mass:964, rub:0.44,
    finalDrive:5.40, ratios:[3.10,3.05,2.12,1.62,1.32,1.11,0.95],
    curve:[[1100,84],[2500,113],[4000,134],[6000,150],[7500,158],[9000,154],[10500,142],[11000,133]],
    turbo:null, cdA:0.60, clutchMax:450, voice:{ bright:1.5, rumble:0.55, burble:0.3 } },
  { id:"mt3", name:"Big Triple", short:"2.3L Big Triple",
    desc:"2.3L motorcycle triple · each piston is bigger than a V8's, tuned with race cams and ram air",
    cyl:3, idle:900, redline:8500, inertia:0.125, mass:1012, rub:0.62,
    finalDrive:4.30, ratios:[3.10,3.05,2.10,1.60,1.28,1.05,0.88],
    curve:[[900,158],[2000,206],[3500,238],[5500,264],[6800,252],[7800,228],[8500,198]],
    turbo:null, cdA:0.62, clutchMax:720, voice:{ bright:1.1, rumble:1.0, burble:0.6 } },
  { id:"sm1", name:"Big Single", short:"0.7L Big Single",
    desc:"0.7L motorcycle single · one piston as wide as a V8's, one hard thump every other turn",
    cyl:1, idle:1450, redline:8800, inertia:0.062, mass:928, rub:0.24,
    finalDrive:5.60, ratios:[3.10,3.05,2.10,1.60,1.30,1.10,0.93],
    curve:[[1450,40],[2500,55],[4000,66],[5500,72],[6500,74],[7500,69],[8200,63],[8800,54]],
    turbo:null, cdA:0.60, clutchMax:240, voice:{ bright:1.0, rumble:1.0, burble:0.8 } },
  { id:"mv6", name:"Roadster V6", short:"2.4L Motorcycle V6", vee:true,
    desc:"2.4L motorcycle V6 · six short pots in a wide V, a hoarse roar that climbs to 10,000",
    cyl:6, idle:1100, redline:10000, inertia:0.118, mass:1016, rub:0.60,
    finalDrive:4.55, ratios:[3.10,3.05,2.12,1.62,1.32,1.10,0.94],
    curve:[[1100,146],[2500,190],[4500,228],[6000,248],[7500,252],[8500,242],[9500,220],[10000,206]],
    turbo:null, cdA:0.62, clutchMax:760, voice:{ bright:1.4, rumble:0.8, burble:0.5 } },
  { id:"dt2", name:"Drag Twin", short:"2.6L Drag V-Twin", vee:true,
    desc:"2.6L drag bike V-twin · two pistons as wide as your hand, cut from solid metal, no manners at all",
    cyl:2, idle:1500, redline:10000, inertia:0.135, mass:1024, rub:0.66,
    finalDrive:4.10, ratios:[3.10,3.05,2.10,1.60,1.28,1.05,0.88],
    curve:[[1500,172],[3000,226],[4500,276],[6000,310],[7500,318],[8500,302],[9500,268],[10000,242]],
    turbo:null, cdA:0.62, clutchMax:900, voice:{ bright:1.2, rumble:1.2, burble:0.9 } }
);
/* a car always comes with its own engine; any other has to be owned */
/* cars that got a new engine of their own later on; an older save keeps the one it had */
const OLD_ENGINE = { "Luxury Sedan":"v8", Vintage:"v8", "Dune Buggy":"flat6", "Drift Special":"rotary", Hyperion:"scv8", "Courier Box":"dsl", "City Bus":"dsl", "Armored SUV":"dsl", "Trail SUV":"dsl", "Metro Sedan":"i4t" };
const factoryEngine = i => (BODIES[i] || BODIES[0]).sig;
const engineMine = id => !!S.ownedEngines[id] || factoryEngine(S.bodyIdx) === id;
const engineOk = id => engineFits(id) && engineMine(id);      /* yours, and it goes in what you drive (31b) */

/* Lineup: every model is buyable in the showroom (Garage), with its
   own silhouette, price tier, handling (mass / drivetrain / grip /
   lane-change pace / brakes / roll) and sound identity (exhaust,
   intake, cabin insulation, idle lope) layered over whichever engine
   is fitted. Pico + Velocity start owned; the rest are earned.
   Prices are session money; rewards are scaled so early cars are a
   few jobs away and the exotics are long-term goals. Trade-in is 60%. */
const BODIES = [
  { name:"Pico Hatch",    massF:0.92, cdF:1.02, w:0.94, h:1.08, style:"hatch",    len:4.25, price:0,      tier:"Starter", massKg:1100, drive:"fwd", grip:0.92, lane:0.80, brake:0.95, roll:1.05, sig:"i4t",    trait:"Small, nimble, turbo chirp",        snd:{exh:0.92,intake:1.25,cabin:0.85,lope:0.2,label:"hatch turbo"} },
  { name:"Velocity Coupe",massF:1.00, cdF:1.00, w:1.00, h:1.00, style:"coupe",    len:4.65, price:42000,  tier:"Sport",   massKg:1350, drive:"rwd", grip:1.02, lane:0.75, brake:1.05, roll:0.95, sig:"i4t",    trait:"Balanced, bark on lift",           snd:{exh:1.12,intake:1.05,cabin:0.95,lope:0.35,label:"coupe bark"} },
  { name:"Dustline Muscle",massF:1.10,cdF:1.08, w:1.07, h:0.98, style:"muscle",   len:4.95, price:58000,  tier:"Sport",   massKg:1750, drive:"rwd", grip:0.94, lane:0.92, brake:0.92, roll:1.15, sig:"v8",     trait:"Big V8 lope, tail-happy",          snd:{exh:1.30,intake:0.85,cabin:0.80,lope:1.0,label:"muscle V8 lope"} },
  { name:"Apex Supercar", massF:0.94, cdF:0.88, w:1.10, h:0.84, style:"supercar", len:4.55, price:38000,  tier:"Sport",   massKg:1400, drive:"rwd", grip:1.15, lane:0.65, brake:1.22, roll:0.72, sig:"v10",    trait:"Low, wide, 42:58 balance",         snd:{exh:1.18,intake:1.20,cabin:0.88,lope:0.25,label:"supercar V10"} },
  { name:"Iron Pickup",   massF:1.22, cdF:1.66, w:1.05, h:1.26, style:"pickup",   len:5.30, price:64000,  tier:"Work",    massKg:2200, drive:"awd", grip:0.90, lane:1.00, brake:0.88, roll:1.25, sig:"dsl",    trait:"Deep diesel, tall ride",           snd:{exh:1.22,intake:0.75,cabin:0.82,lope:0.55,label:"pickup deepest"} },
  { name:"Ronin JDM",     massF:0.90, cdF:0.95, w:0.97, h:0.96, style:"jdm",      len:4.45, price:46000,  tier:"Sport",   massKg:1250, drive:"rwd", grip:1.04, lane:0.72, brake:1.02, roll:0.90, sig:"rotary", trait:"Light, revvy, rotary brap",        snd:{exh:1.15,intake:1.15,cabin:0.90,lope:0.7,label:"JDM rotary"} },
  { name:"Police Interceptor",massF:1.08,cdF:1.02,w:1.03,h:1.04, style:"police",  len:4.90, price:95000,  tier:"Special", massKg:1800, drive:"awd", grip:1.00, lane:0.85, brake:1.10, roll:1.00, sig:"scv8",   trait:"Blower whine, pursuit spec",       snd:{exh:1.08,intake:1.0,cabin:0.92,lope:0.4,label:"police blower"} },
  { name:"Courier Box",   massF:1.85, cdF:5.00, w:1.16, h:1.62, style:"truck",    len:6.80, price:15000,  tier:"Work",    massKg:4500, drive:"rwd", grip:0.78, lane:1.35, brake:0.64, roll:1.45, sig:"dslv8",    trait:"Huge box, air-brake sigh",         snd:{exh:0.95,intake:0.65,cabin:0.75,lope:0.5,label:"box air"} },
  { name:"Lowrider",      massF:1.12, cdF:1.10, w:1.04, h:0.94, style:"lowrider", len:5.15, price:88000,  tier:"Special", massKg:1800, drive:"rwd", grip:0.88, lane:1.02, brake:0.90, roll:1.30, sig:"v8",     trait:"Glasspack crackle, hydraulics",    snd:{exh:1.28,intake:0.80,cabin:0.85,lope:0.85,label:"lowrider glasspack"} },
  { name:"Monster Truck", massF:1.65, cdF:3.20, w:1.22, h:1.55, style:"monster",  len:5.10, price:180000, tier:"Special", massKg:2800, drive:"awd", grip:0.96, lane:1.15, brake:0.80, roll:1.50, sig:"scv8",   trait:"Open headers, crushes cars",       snd:{exh:1.45,intake:0.90,cabin:0.70,lope:0.9,label:"monster headers"} },
  { name:"Metro Sedan",   massF:1.02, cdF:0.97, w:1.00, h:1.00, style:"sedan",    len:4.78, price:6500,   tier:"Starter", massKg:1450, drive:"fwd", grip:0.95, lane:0.88, brake:0.98, roll:1.08, sig:"i6",    trait:"Quiet, smooth, easy",              snd:{exh:0.72,intake:0.80,cabin:1.15,lope:0.1,label:"sedan quiet"} },
  { name:"Metro Wagon",   massF:1.05, cdF:1.00, w:1.00, h:1.03, style:"wagon",    len:4.72, price:11000,  tier:"Starter", massKg:1550, drive:"awd", grip:0.97, lane:0.90, brake:0.98, roll:1.10, sig:"dsl",    trait:"Long roof, diesel torque",         snd:{exh:0.85,intake:0.80,cabin:1.05,lope:0.3,label:"wagon diesel"} },
  { name:"Crossover",     massF:1.14, cdF:1.24, w:1.03, h:1.18, style:"crossover",len:4.62, price:14000,  tier:"Family",  massKg:1650, drive:"awd", grip:0.94, lane:0.95, brake:0.95, roll:1.22, sig:"v6",    trait:"Muted, tall hatch stance",         snd:{exh:0.78,intake:0.82,cabin:1.10,lope:0.12,label:"crossover muted"} },
  { name:"Trail SUV",     massF:1.28, cdF:1.58, w:1.06, h:1.34, style:"suv",      len:4.88, price:24000,  tier:"Family",  massKg:2100, drive:"awd", grip:0.92, lane:1.05, brake:0.90, roll:1.35, sig:"v6t",    trait:"Boxy, heavy, goes anywhere",       snd:{exh:0.98,intake:0.78,cabin:0.95,lope:0.4,label:"boxy truck"} },
  { name:"Minivan",       massF:1.18, cdF:1.34, w:1.04, h:1.28, style:"minivan",  len:5.05, price:16000,  tier:"Family",  massKg:1900, drive:"fwd", grip:0.90, lane:1.02, brake:0.92, roll:1.28, sig:"v6",    trait:"Soft, sliding door, big glass",    snd:{exh:0.70,intake:0.75,cabin:1.18,lope:0.08,label:"minivan soft"} },
  { name:"Courier Van",   massF:1.30, cdF:1.90, w:1.05, h:1.42, style:"van",      len:5.20, price:9000,   tier:"Work",    massKg:2400, drive:"fwd", grip:0.86, lane:1.10, brake:0.86, roll:1.32, sig:"dsl",    trait:"Cargo clatter, slab sides",        snd:{exh:0.90,intake:0.70,cabin:0.78,lope:0.45,label:"cargo clatter"} },
  { name:"Taxi",          massF:1.04, cdF:0.99, w:1.00, h:1.00, style:"taxi",     len:4.78, price:28000,  tier:"Special", massKg:1500, drive:"rwd", grip:0.95, lane:0.88, brake:1.00, roll:1.10, sig:"dsl",    trait:"Checker band, rattly idle",        snd:{exh:0.88,intake:0.85,cabin:0.88,lope:0.5,label:"taxi rattly"} },
  { name:"Pickup",        massF:1.18, cdF:1.66, w:1.04, h:1.22, style:"pickup2",  len:5.15, price:18000,  tier:"Work",    massKg:2050, drive:"rwd", grip:0.90, lane:1.00, brake:0.90, roll:1.24, sig:"v8",     trait:"Work bed, V8 rumble",              snd:{exh:1.15,intake:0.82,cabin:0.85,lope:0.6,label:"pickup V8"} },
  { name:"Cargo Van XL",  massF:1.34, cdF:2.15, w:1.06, h:1.46, style:"van2",     len:5.45, price:15000,  tier:"Work",    massKg:2550, drive:"rwd", grip:0.84, lane:1.14, brake:0.84, roll:1.36, sig:"dsl",    trait:"Bigger box, more clatter",         snd:{exh:0.92,intake:0.68,cabin:0.74,lope:0.5,label:"cargo clatter"} },
  { name:"Drift Special", massF:0.92, cdF:0.98, w:1.02, h:0.95, style:"drift",    len:4.55, price:72000,  tier:"Sport",   massKg:1280, drive:"rwd", grip:0.98, lane:0.70, brake:1.06, roll:0.88, sig:"rot4", trait:"Angle kit, slides on command",     snd:{exh:1.22,intake:1.18,cabin:0.82,lope:0.75,label:"drift rotary"} },
  { name:"GT Coupe",      massF:1.02, cdF:0.92, w:1.04, h:0.96, style:"gt",       len:4.80, price:110000, tier:"Exotic",  massKg:1520, drive:"rwd", grip:1.10, lane:0.68, brake:1.18, roll:0.82, sig:"flat6",  trait:"Flat-6 howl, grand tourer",        snd:{exh:1.16,intake:1.22,cabin:0.98,lope:0.2,label:"GT flat-6"} },
  { name:"Track Special", massF:0.88, cdF:0.90, w:1.08, h:0.88, style:"track",    len:4.60, price:165000, tier:"Exotic",  massKg:1180, drive:"rwd", grip:1.20, lane:0.60, brake:1.30, roll:0.65, sig:"fpv8",  trait:"Wing, slicks, no compromise",      snd:{exh:1.28,intake:1.30,cabin:0.72,lope:0.3,label:"track flat-6"} },
  { name:"Vanta",         massF:0.90, cdF:0.84, w:1.11, h:0.82, style:"vanta",    len:4.70, price:320000, tier:"Exotic",  massKg:1320, drive:"awd", grip:1.22, lane:0.58, brake:1.34, roll:0.62, sig:"v12",    trait:"Blacked-out V12 weapon",           snd:{exh:1.30,intake:1.28,cabin:0.80,lope:0.3,label:"Vanta V10"} },
  { name:"Hyperion",      massF:0.86, cdF:0.80, w:1.13, h:0.80, style:"hyperion", len:4.85, price:650000, tier:"Exotic",  massKg:1240, drive:"awd", grip:1.28, lane:0.54, brake:1.42, roll:0.58, sig:"w16",   trait:"The endgame. Sixteen cylinders",       snd:{exh:1.38,intake:1.34,cabin:0.76,lope:0.45,label:"Hyperion W16"} },
  { name:"Kei City",      massF:0.62, cdF:0.92, w:0.82, h:1.22, style:"kei",      len:3.40, price:3800,   tier:"Starter", massKg:720,  drive:"fwd", grip:0.88, lane:0.66, brake:0.92, roll:1.18, sig:"i3t",    trait:"Tiny, tall, sips fuel, parks anywhere", snd:{exh:0.66,intake:0.95,cabin:0.80,lope:0.15,label:"kei buzz"} },
  { name:"Classic",       massF:1.02, cdF:1.20, w:1.00, h:0.96, style:"classic",  len:4.85, price:18500,  tier:"Special", massKg:1480, drive:"rwd", grip:0.86, lane:0.96, brake:0.82, roll:1.22, sig:"bbv8",     trait:"Chrome, fins, whitewalls, soft ride", snd:{exh:1.18,intake:0.72,cabin:0.78,lope:0.8,label:"classic V8 burble"} },
  { name:"Roadster",      massF:0.86, cdF:0.96, w:1.00, h:0.86, style:"roadster", len:4.20, price:34000,  tier:"Sport",   massKg:1120, drive:"rwd", grip:1.06, lane:0.68, brake:1.10, roll:0.84, sig:"na4",    trait:"Open top, light, wind in your ears", snd:{exh:1.10,intake:1.30,cabin:0.62,lope:0.25,label:"roadster open intake"} },
  { name:"Rally Hatch",   massF:0.94, cdF:1.04, w:1.04, h:1.02, style:"rally",    len:4.35, price:52000,  tier:"Sport",   massKg:1300, drive:"awd", grip:1.08, lane:0.66, brake:1.12, roll:0.92, sig:"i5t",    trait:"Mudflaps, roof vent, gravel spec",   snd:{exh:1.24,intake:1.28,cabin:0.74,lope:0.45,label:"rally anti-lag bark"} },
  { name:"Luxury Sedan",  massF:1.16, cdF:0.94, w:1.04, h:0.98, style:"luxury",   len:5.15, price:58000,  tier:"Family",  massKg:1850, drive:"awd", grip:0.98, lane:0.90, brake:1.06, roll:1.02, sig:"ttv8",     trait:"Long, quiet, chrome everywhere",     snd:{exh:0.68,intake:0.70,cabin:1.30,lope:0.12,label:"luxury hush"} },
  { name:"Perf Wagon",    massF:1.06, cdF:0.96, w:1.03, h:0.98, style:"perfwagon",len:4.90, price:74000,  tier:"Sport",   massKg:1680, drive:"awd", grip:1.12, lane:0.70, brake:1.20, roll:0.86, sig:"i6t",   trait:"Family hauler, supercar pace",       snd:{exh:1.20,intake:1.12,cabin:0.92,lope:0.35,label:"wagon blower growl"} },
  { name:"EV Hatch",      massF:1.08, cdF:0.86, w:1.00, h:1.04, style:"evhatch",  len:4.45, price:69000,  tier:"Family",  massKg:1620, drive:"awd", grip:1.00, lane:0.78, brake:1.08, roll:1.00, sig:"ev",     trait:"Silent, instant, light-bar nose",    snd:{exh:0.30,intake:0.55,cabin:1.25,lope:0,label:"EV whisper"} },
  { name:"Drift Pickup",  massF:1.04, cdF:1.16, w:1.06, h:1.02, style:"driftpickup",len:5.05,price:82000, tier:"Sport",   massKg:1650, drive:"rwd", grip:0.94, lane:0.72, brake:1.00, roll:1.06, sig:"bbv8",     trait:"Bed, wing, angle for days",          snd:{exh:1.34,intake:1.00,cabin:0.76,lope:0.85,label:"drift truck headers"} },
  { name:"Dune Buggy",    massF:0.70, cdF:1.30, w:1.08, h:1.10, style:"buggy",    len:3.85, price:96000,  tier:"Special", massKg:950,  drive:"rwd", grip:0.92, lane:0.64, brake:0.94, roll:1.20, sig:"flat4t",  trait:"Cage, knobbies, exposed engine",     snd:{exh:1.30,intake:1.35,cabin:0.58,lope:0.4,label:"buggy open exhaust"} },
  { name:"Armored SUV",   massF:1.72, cdF:2.00, w:1.10, h:1.30, style:"armored",  len:5.05, price:145000, tier:"Special", massKg:3400, drive:"awd", grip:0.90, lane:1.18, brake:0.84, roll:1.38, sig:"dslv8",    trait:"Slab sides, tiny glass, unstoppable",snd:{exh:0.92,intake:0.62,cabin:1.05,lope:0.35,label:"armored diesel thrum"} },
  { name:"Limo",          massF:1.42, cdF:1.06, w:1.04, h:0.96, style:"limo",     len:6.40, price:128000, tier:"Special", massKg:2400, drive:"rwd", grip:0.92, lane:1.30, brake:0.92, roll:1.16, sig:"v8",     trait:"Stretch it. Three doors a side",     snd:{exh:0.74,intake:0.68,cabin:1.28,lope:0.18,label:"limo velvet V8"} },
  { name:"Food Truck",    massF:1.78, cdF:5.20, w:1.12, h:1.52, style:"foodtruck",len:6.10, price:88000,  tier:"Work",    massKg:3800, drive:"rwd", grip:0.80, lane:1.38, brake:0.67, roll:1.44, sig:"dsl",    trait:"Serving hatch, awning, smells great",snd:{exh:0.96,intake:0.66,cabin:0.72,lope:0.5,label:"food truck clatter"} },
  { name:"City Bus",      massF:3.40, cdF:6.20, w:1.18, h:1.85, style:"bus",      len:10.20,price:112000, tier:"Work",    massKg:9000, drive:"rwd", grip:0.74, lane:1.65, brake:0.54, roll:1.55, sig:"dslv8",    trait:"Forty seats, air brakes, huge",      snd:{exh:1.05,intake:0.60,cabin:0.80,lope:0.55,label:"bus air-brake sigh"} },
  { name:"Track Hyper",   massF:0.84, cdF:0.86, w:1.14, h:0.78, style:"trackhyper",len:4.95,price:520000, tier:"Exotic",  massKg:1150, drive:"rwd", grip:1.34, lane:0.50, brake:1.50, roll:0.52, sig:"v10",    trait:"Fin, diffuser, slicks, no mercy",    snd:{exh:1.42,intake:1.40,cabin:0.68,lope:0.3,label:"track hyper V10 scream"} },
  { name:"Electric Hyper",massF:0.98, cdF:0.78, w:1.13, h:0.80, style:"evhyper",  len:4.90, price:780000, tier:"Exotic",  massKg:1480, drive:"awd", grip:1.36, lane:0.48, brake:1.52, roll:0.50, sig:"ev",     trait:"Silent missile. Instant everything", snd:{exh:0.36,intake:0.70,cabin:1.10,lope:0,label:"electric hyper whine"} },
  { name:"Vintage",       massF:0.98, cdF:1.45, w:0.98, h:1.00, style:"vintage",  len:4.70, price:390000, tier:"Exotic",  massKg:1320, drive:"rwd", grip:0.82, lane:1.02, brake:0.74, roll:1.30, sig:"i8",     trait:"Running boards, spare wheel, history",snd:{exh:1.08,intake:0.66,cabin:0.70,lope:0.95,label:"vintage straight-eight"} }
];
function bodyDef(){ return BODIES[S.bodyIdx] || BODIES[1]; }
function bodyOwned(i){ return !!(S.ownedBodies && S.ownedBodies[i]); }
const PAINTS = [
  ["Sunset orange","#c74e12"],["Racing red","#c81e1e"],["Electric blue","#2563eb"],
  ["British green","#166534"],["Solar yellow","#eab308"],["Violet","#7c3aed"],
  ["Pearl white","#e5e7eb"],["Stealth black","#1f2430"],["Hot pink","#db2777"],["Teal","#0d9488"]
];
const WHEEL_STYLES = [
  { rim:"#c7d0dc", spoke:5, kind:"five",     name:"Stock 5-spoke" },
  { rim:"#d4a017", spoke:9, kind:"multi",    name:"Gold mesh" },
  { rim:"#3a4049", spoke:6, kind:"deepdish", name:"Black deep-dish" },
  { rim:"#e8ecf1", spoke:7, kind:"rally",    name:"White rally" },
  { rim:"#b3231b", spoke:5, kind:"five",     name:"Redline 5-spoke" },
  { rim:"#8a5cff", spoke:7, kind:"turbine",  name:"Violet turbine" }
];
const TUNE = { final:1, spacing:1, boost:1, grip:1, gears:[1,1,1,1,1,1,1] };
const SND  = { exhaust:1, turbo:1, intake:1, crackle:1, straight:false, antilag:false };
const RECORDS = {};   // per engine id: {zero60, quarter, top, drift}
const GHOST = {};     // per engine id: {samples:[[t,dist]], et}
const ghostSpin = {};  // its turning wheels, for the drawing

Object.assign(S, {
  mode:"drive", cond:"day", camera:"chase", viewDist:"wide", warnBeep:true,
  lat:0, latVel:0, steer:0, steerDrag:0, steerBtn:0, tiltSteer:0, tiltOn:false,
  yaw:0, driftScore:0, driftChain:0, driftBest:0, score:0, comboUntil:0,
  fuel:100, damage:0, gearboxDmg:0, tireTemp:28, tireWear:0,
  launchArmed:false, launchHold:false, launchTimer:0, launchWasHolding:false,
  burnout:false, backfireAt:-9,
  bodyIdx:0, paintIdx:0, wheelIdx:0, spoiler:true,
  traffic:[], trafficTimer:1, nearMiss:0, crashes:0,
  runStart:null, runStartDist:0, quarterDone:false, topSpeed:0,
  dragState:"idle", dragTimer:0, dragGreenAt:0, dragReaction:null, dragSamples:[], ghostDist:0,
  policeGap:55, policeTime:0, deliveryLeft:0, deliveryTime:0, deliveryDamage0:0,
  parkHold:0, parkDone:false, airY:0, airVy:0, airborne:false, jumps:0,
  hydro:0, inTunnel:false, radioOn:false, radioStation:0, lastRadioNote:0,
  pitch:0, pitchVel:0, _accelSm:0, prevSpeedExt:0, clutchKickAt:-9, prevClutchPedal:0, clutchPressAt:-9,
  objective:"", lastObjectiveAt:0, redLightAt:-9, hillBest:0, dynoTq:0, dynoDrag:0, dynoDist:0, dynoV:0,
  flameUntil:0, offroad:false, headlights:"auto",
  assist:"sport", signalClick:true, signalAutoCancel:true,
  oilTemp:70, celReason:"", celFlash:false, limp:false, sigTurnAcc:0, sigLat0:0, sigSince:0
});

/* the engine it left the factory with: another one makes the car heavier or lighter by the difference, and doesn't change its shape in the wind */
const stockEng = () => { const id = BODIES[S.bodyIdx].sig; return stockEng[id] || (stockEng[id] = ENGINES.find(e => e.id === id) || ENGINES[0]); };
const effMass = () => onBike() ? bikeMass() : (BODIES[S.bodyIdx].massKg + (eng().mass - stockEng().mass) * 0.35) *
  (1 - 0.045*(S.weightStage||0)) * (S.rollCage ? 1.025 : 1) * (S.convertible && !S.topDown ? 1.015 : 1) + (S.pipeFit ? S.pipeFit.kg : 0);
const effCdA  = () => stockEng().cdA * BODIES[S.bodyIdx].cdF * (window.BENT ? BENT.drag() : 1 + 0.0030 * (S.damage || 0)) *      /* bent panels catch the air */
  (1 + 0.05*(S.aeroAngle||0)*S.mod.aeroDrag) * S.mod.drag * (S.topDown ? 1.13 : 1) * (S.dirtLevel > 0.6 ? 1.02 : 1);
function effRatio(g){
  const E = eng();
  if (g === 0) return 0;
  const mag = E.ratios[g<0?0:g] * Math.pow(TUNE.spacing, Math.max(0, Math.abs(g)-1));
  return mag * E.finalDrive * TUNE.final * (g > 0 ? TUNE.gears[g] : 1) * (g<0 ? -1 : 1);
}
/* ---- what wear and water leave of the tires' grip, 1 = new tires on a dry road ----
   Half-worn tires still hold in the dry; the last third goes quickly.
   In the wet the tread has to push the water away: the less of it there is
   and the faster you go, the more the car floats on a film of water. */
const wetRoad = () => WEA.wetHere() > .12;      /* the water that is really there: 36e */
const TREAD = { rain:1.35, winter:1.10, offroad:1.05, sport:0.90, slick:0.15 };      /* how well new ones clear water */
function wearGrip(){ const w = clamp(S.tireWear || 0, 0, 1); return 1 - 0.10 * w - 0.32 * smooth(clamp((w - 0.45) / 0.55, 0, 1)); }
function treadLeft(){ return (TREAD[S.tireSet] || 1) * (1 - 0.95 * clamp(S.tireWear || 0, 0, 1)); }
function wetGrip(){
  if (!wetRoad()) return 1;
  const deep = (1 + .35 * WEA.deep()) * WEA.wetHere(), gone = clamp(1 - treadLeft(), 0, 1), film = clamp((Math.abs(S.speed) - 13) / 32, 0, 1);
  return 1 - Math.min(0.55, deep * (0.15 * gone + film * (0.08 + 0.25 * gone)));
}
/* 0 = the tires bite, 1 = ice: used by the steering and the rear end (35) */
function slippery(){ const f = WEA.wetHere(), w = lerp(1, 0.71 - 0.08 * WEA.deep(), f) * lerp(1, S.tireSet === "winter" || S.chains ? 0.66 : 0.50, WEA.cover()); return clamp((0.93 - w * (S.tireSet === "rain" ? lerp(1, 1.12, Math.max(f, WEA.cover())) : 1) * wearGrip() * wetGrip()) / 0.58, 0, 1); }
/* Rubber grips best warm. A street tire is nearly there when it's cold, a slick is hard plastic until it has heat in it,
   and winter rubber works cold but goes soft early. [grip stone cold, warm at, too hot from] */
const TIRE_HEAT = { street:[0.86, 52, 112], sport:[0.80, 62, 118], slick:[0.64, 78, 128], rain:[0.90, 42, 88], winter:[0.95, 28, 80], offroad:[0.88, 45, 104] };
function tireHeatGrip(){
  const k = TIRE_HEAT[S.tireSet] || TIRE_HEAT.street, t = S.tireTemp;
  return t < k[1] ? lerp(k[0], 1, smooth(clamp(t / k[1], 0, 1))) : t > k[2] ? lerp(1, 0.80, clamp((t - k[2]) / 28, 0, 1)) : 1;
}
/* gravel and dirt: 1 loose, 0 tarmac, or packed snow on top of it */
const looseRoad = () => S.mode === "offroad" || S.mode === "rally" ? 1 - WEA.cover() : 0;
/* what rolling costs, as a share of the weight: stones and snow give way under the wheel */
const rollDrag = () => (BODIES[S.bodyIdx].massKg > 3500 ? 0.008 : 0.011) + 0.014 * looseRoad() + 0.018 * WEA.cover();
/* packed snow, as measured with one car on three sets: stopping at about .30 g on street tires, .35 on winter tires, .17 on summer tires */
const SNOW = { winter:0.31, sport:0.15, slick:0.11, rain:0.20, offroad:0.27 };
function gripFactor(){
  let g = TUNE.grip * DBG.grip * ((BODIES[S.bodyIdx] && BODIES[S.bodyIdx].grip) || 1);
  const film = WEA.wetHere(), snowy = WEA.cover();      /* 0 to 1: grip goes as the road gets wet and comes back as it dries. Rain is 0.65 of dry, a storm 0.54, and the first drops on a dusty road are greasy */
  if (film > 0) g *= lerp(1, 0.65 - 0.11 * WEA.deep(), film) * wetGrip() * (1 - 0.09 * WEA.oil * film);
  g *= 1 - 0.14 * WEA.fog; if (WEA.dust > 0) g *= 1 - 0.12 * WEA.dust;      /* sand on the road */
  if (snowy > 0) g *= lerp(1, S.chains ? 0.34 : SNOW[S.tireSet] || 0.26, snowy);
  g *= seasonGrip();
  if (S.mode === "offroad" || S.mode === "rally") g *= lerp(S.tireSet === "offroad" ? 0.80 : 0.64, 1, snowy) * S.mod.rough;
  else g *= S.mod.road;
  if (S.tireSet === "rain") g *= lerp(0.97, 1.24, film * (1 - snowy));
  if (S.tireSet === "offroad" && S.mode !== "offroad" && S.mode !== "rally") g *= 0.95;
  if (S.tireSet === "sport") g *= lerp(1.10, 0.94, film);
  if (S.tireSet === "slick") g *= lerp(1.16, 0.55, film);
  if (S.tireSet === "winter") g *= lerp(0.94, 1, snowy);
  const psi = S.tirePressure || 32;
  g *= 1 - Math.abs(psi - 32) * 0.006;                    // tire pressure sweet spot
  g *= 1 + clamp(Math.abs(S.speed) - 18, 0, 55) * 0.0035 * (0.4 + (S.aeroAngle||0)*S.mod.aero) *
    (S.spoiler && S.spoilerType === "wing" ? 1.25 : S.spoiler && S.spoilerType === "lip" ? 0.85 : 0.45); // downforce
  if (S.flatTire) g *= S.blownWheel ? 0.94 : 0.62;     // a burst tire weakens its own axle: SMASH.axle in 39
  if (S.spikeDamage > 0) g *= 0.45;
  g *= tireHeatGrip();                                 // cold / overheated tires
  g *= wearGrip();                                     // worn tires slide
  if (S.hydro > 0) g *= 0.42;                          // hydroplaning
  if (S.launchTimer > 0) g *= 1.30;                    // launch control traction
  if (S.airborne) g *= 0.05;
  return g;
}
const powerFactor = () => (S.fuel <= 0 ? 0 : S.fuel < 1.6 && !eng().electric && Math.sin(S.time*7) + Math.sin(S.time*17.3) > 0.7 ? 0.15 : 1) * (1 - S.engDmg * 0.0030) *      /* tired all over; what each worn part takes away is in 10 */
  (1 + 0.035*(S.tuneTiming||0)/4 + ((S.tuneMix||100)-100)*0.0006) *
  S.mod.power * (S.e85 ? 1.055 : 1) * (S.methOn && S.methTank > 0 ? 1.045 : 1) *
  (1 - clamp((S.chargeTemp||30)-55,0,70)*0.0016) * (S.plugFoul > 0.6 ? 0.82 : 1) *
  (S.valveFloat > 0 ? 0.72 : 1) * DBG.power * (window.HAND ? HAND.power() : 1);   /* a carefully built engine, 96h6 */
function gradeAccel(){
  if (S.airborne) return 0;
  if (S.mode === "hill") return 9.81 * Math.sin(Math.atan(0.15 + 0.05 * Math.sin(S.distance * 0.004)));
  if (S.mode === "mountain" || S.mode === "touge") return 9.81 * Math.sin(Math.atan(0.07 + 0.055 * Math.sin(S.distance * 0.0035)));
  if (S.mode === "offroad" || S.mode === "rally") return 9.81 * Math.sin(Math.atan(0.045 * Math.sin(S.distance * 0.011)));
  return 0;
}
function rec(){ const id = eng().id; return RECORDS[id] || (RECORDS[id] = {}); }
function recordZero60(t){
  const r = rec();
  if (!r.zero60 || t < r.zero60) r.zero60 = t;
}
function onEngineChanged(){
  if (window.LEAVE && LEAVE.visit) return updateObjective(true);   /* the drive waits while you are at a place */
  S.lat = 0; S.steer = 0; S.yaw = 0; S.topSpeed = 0;
  S.runStart = null; S.quarterDone = false;
  if (eng().electric){ S.rpm = 0; }
  resetMode(false);
  updateObjective(true);
}

/* ---- particles: flames ---- */
const flames = [];
function spawnFlames(n, big){
  const p = BACKFIRE[eng().id]; if (!p) return;  /* EV/diesel: zero flame, every caller */
  S.flameUntil = S.time + 0.22;
  for (let i=0;i<(n||8);i++)
    flames.push({ x:(Math.random()-0.5)*0.5, y:Math.random()*0.3, life:1,
                  r:(big?16:10)+Math.random()*(big?22:13), side:Math.random()<0.5?-1:1,
                  hue: Math.random() });   // hue: orange -> blue variation per pop
  if (flames.length > 90) flames.splice(0, flames.length-90);
}
/* Backfire rules per engine are in BACKFIRE (23-haptics.js); diesel puffs
   smoke instead, electric never. Intensity scales with rpm, load, exhaust, tune, temp. */
function backfireStrength(){
  const E = eng();
  const p = popsOf(E); if (!p) return 0;
  let k = 0.45 + 0.60*p.lift;
  if (SND.antilag && S.driveMode === "track") k *= 1.7;
  if (S.exhaustType === "open") k *= 1.9; else if (SND.straight || S.exhaustType === "straight") k *= 1.55;
  else if (S.exhaustType === "sport" || S.exhaustType === "cat" || S.exhaustType === "titanium") k *= 1.2;
  else if (!S.exhaustType || S.exhaustType === "stock") k *= 0.22;   // stock muffler eats pops
  if (S.e85) k *= 1.25;
  if ((S.tuneMix||100) > 108) k *= 1.3;                              // rich tune pops more
  k *= clamp(S.rpm / E.redline, 0.15, 1.1);
  /* earned: needs unburnt fuel in the exhaust and heat to light it.
     Cold engine = almost none, whatever the exhaust. */
  const fuelF = clamp(0.18 + (S.unburntFuel || 0) * 0.95, 0.18, 1.55);
  const heatF = clamp((S.exhaustHeat || 0) - 0.18, 0.04, 1.15);
  const coldF = S.temp < 55 ? 0.16 : S.temp < 72 ? 0.55 : S.temp > 105 ? 1.18 : 1;
  k *= fuelF * heatF * coldF;
  if (S.backfireMode === "aggressive") k *= 1.55;
  return k;
}
function backfirePropensity(){
  const p = popsOf(eng()); if (!p) return 0;     /* diesel, electric, tame exhaust: never */
  if (S.temp < 55 && !(SND.antilag && S.driveMode === "track")) return 0.04;   /* cold: almost none */
  if ((!S.exhaustType || S.exhaustType === "stock") && !(SND.antilag && S.driveMode === "track") &&
      S.backfireMode !== "aggressive") return 0.07; /* stock: almost none */
  if (SND.antilag && S.driveMode === "track") return 0.85;
  let base = 0.62*p.lift*(SND.straight || S.exhaustType === "straight" ? 1.4 : 1);
  /* earned fuel makes pops likely; an empty exhaust rarely pops */
  base *= clamp(0.35 + (S.unburntFuel || 0) * 0.85, 0.35, 1.5);
  if (S.backfireMode === "aggressive") base = Math.min(0.97, base * 1.45 + 0.12);
  return clamp(base, 0, 0.97);
}
function backfirePop(scale){
  const E = eng(), k = backfireStrength() * (scale || 1);
  /* propensity gate: lift/downshift/limiter pops only where the engine
     allows it; the explicit button (scale>=1.4) always answers.
     No cruise backfire: callers only fire on lift/shift/limiter/2-step. */
  if ((scale||1) < 1.4 && Math.random() > backfirePropensity()) return;
  if (E.electric) return;
  if (E.diesel){
    if (Math.random() < 0.7) smoke.push({ x: roadW/2 + (Math.random()-0.5)*roadW*0.3, y: roadH*0.95,
      r: 14+Math.random()*18, life: 1.1, vx:(Math.random()-0.5)*30, dark:true });
    return;
  }
  const p = popsOf(E);
  if (!p || k < 0.08) return;
  S.unburntFuel = Math.max(0, (S.unburntFuel || 0) - 0.38 * k);  /* pops spend the fuel */
  /* variation: single pop / burst / burble string / rare big bang */
  const roll = Math.random();
  const bigBang = roll > 0.96 - 0.08*p.bang && k > 0.55;
  const n = bigBang ? 1 : roll < 0.45 ? 1 : roll < 0.8 ? 2+Math.floor(Math.random()*3) : 4+Math.floor(Math.random()*5);
  for (let i=0;i<n;i++){
    const delay = 0.04 + Math.random()*0.14 + i * (0.045 + Math.random()*0.11) * (roll >= 0.8 ? 1.6 : 1);
    setTimeout(()=>{
      haptic("pop", bigBang ? 1 : clamp(k, 0.25, 1)*(0.45 + 0.55*p.bang));
      if (!AC) return;
      const popName = bigBang ? "pop3" : popSound(p);
      const realPop = playSampleOneShot(popName,
        (bigBang ? 0.95 : 0.42 + Math.random()*0.3) * clamp(k,0.25,1.4) * SND.crackle,
        (0.85 + Math.random()*0.30)*(1.08 - 0.25*p.bang));
      const pitch = 620 + Math.random()*780 + clamp(S.rpm/eng().redline,0,1)*420;
      burst({type:"bandpass", freq:pitch, freqEnd:pitch*0.42, q:1.05,
             gain:(bigBang?0.26:0.10+Math.random()*0.10)*clamp(k,0.2,1.5)*SND.crackle*(realPop?0.16:1), dur:bigBang?0.22:0.05+Math.random()*0.06});
      if (bigBang || Math.random() < 0.4) thump(52+Math.random()*30, 0.16*k, 0.2);
    }, delay*1000);
  }
  if (k*p.flame > 0.34 || bigBang) spawnFlames(bigBang ? 20 : Math.round(3 + k*9*Math.random()), bigBang || k > 0.8);
  if (bigBang) S.shake = Math.max(S.shake, 0.32);
}
function backfire(big){
  if (!S.engineOn) { say("Engine is off — start it first."); return; }
  if ((S.backfireMode || "realistic") === "off" && !eng().electric && !eng().diesel){
    say("Backfire is off in Settings — Realistic or Aggressive brings it back."); return;
  }
  if (eng().electric){ say("Electric motors don't backfire."); return; }
  if (eng().diesel){ backfirePop(1); say("Diesel just puffs smoke — no backfire."); return; }
  if (!popsOf(eng())){ if (big) say("This engine is too well behaved to backfire. A straight pipe wakes it up."); return; }
  if (S.time - S.backfireAt < 0.28) return;
  S.backfireAt = S.time;
  initAudio();
  backfirePop(big ? 1.5 : 1);
  S.shake = Math.max(S.shake, 0.2 * clamp(S.rpm/eng().redline,0.2,1));
  }

/* ---- mode setup ---- */
/* the hint shown once when you arrive. The bar at the top (updateObjective) keeps the goal and the numbers, never the same words */
const MODE_INFO = {
  drive:    "Just drive. Close passes and clean driving pay cash.",
  drag:     "Quarter mile. Wait for the green light, then go.",
  topspeed: "A long, empty road. See how fast you can go.",
  drift:    "Pull the handbrake, steer, and hold the slide.",
  hill:     "It is steep. Stop on the way up and you roll back.",
  city:     "Watch the lights and the people crossing.",
  tunnel:   "Rev it inside and listen to the echo.",
  police:   "Get away from them without crashing.",
  delivery: "Be quick, and don't damage the package.",
  get parking(){ return (PARK_AT() < 0 ? "Reverse" : "Ride") + " into the green box on the map."; },
  freeroam: "Go anywhere. Hit the ramps to jump.",
  dyno:     "Tap Run to measure the power.",
  rushhour: "Heavy traffic. Find the gaps and watch the brake lights.",
  highway:  "Keep right, pass on the left.",
  weave:    "Busy traffic. Close passes above 80 mph build your combo.",
  mountain: "Brake before each bend, then steer to stay on the road.",
  coast:    "People walk near the road. Go easy around them.",
  desert:   "Long and hot. Keep an eye on the engine temperature.",
  runway:   "Beat the plane to the end of the runway.",
  stunt:    "Hit a ramp fast. Steer in the air to flip, and land flat.",
  meet:     "Rev battle. Hold the revs in the glowing band.",
  mechanic: "Tap a part to look at it or fix it.",
  offroad:  "Mud slows you down. Soft suspension helps.",
  rally:    "The pace notes call the bends.",
  autocross:"Drive around the cones without touching them.",
  airace:   "Three rivals. First over the line wins.",
  championship:"Three races. A better place earns more points.",
  tandem:   "Slide along with the car in front and stay close.",
  touge:    "Catch the car in front before the road ends.",
  pinkslip: "Winner takes the cash. Wait for the green light.",
  taxi:     "Pick people up and drop them off. A smooth ride earns tips.",
  ambulance:"Lights and siren are on. Get there fast.",
  fire:     "Stop beside the fire, then hold Spray.",
  monster:  "Drive over the parked cars.",
  train:    "Red lights mean stop. Trains don't.",
  drawbridge:"The bridge is up. Hit the ramp fast and fly."
};
function resetMode(announce){
  S.speed = 0; S.distance = S.d0 = RING.begin(); S.lat = S.mode === "drag" || S.mode === "pinkslip" ? 0.42 : 0;
  S.latVel = 0; S.steer = 0; S.yaw = 0; S.slip = 0;
  S.gear = 0; S.pendingGear = null; if (S.auto) S.autoSel = 0;
  S.traffic = []; S.trafficTimer = 0.6; S.runStart = null; S.quarterDone = false;
  try{ const w0 = Math.min(trafficWanted(), window.ROADS_SET && ROADS_SET.get.much === "heavy" ? 12 : 7);
    for (let i = 0; i < w0; i++) spawnTraffic(78 + i * 30 + Math.random() * 22);
  }catch(e){}
  S.runEarnedFrom = S.earned || 0; S.bridgeJump = false;
  if (typeof replayBuffer !== "undefined" && !S.replayActive) replayBuffer.length = 0;
  S.topSpeed = 0; S.driftChain = 0; S.airY = 0; S.airVy = 0; S.airborne = false;
  S.parkHold = 0; S.parkDone = false; S.hydro = 0;
  S.brakeTemp = S.brakeTempR = 40; S.looseUntil = -9; S._attitude = 0; S.slideA = 0; S.shiftW = 0; S.rollVel = 0; S.lockF = S.lockR = S.slideF = S.slideR = S.spinW = 0;
  S.yawVel = 0; S.roll = 0; S.latAccel = 0; S.flip = 0; S.flipVel = 0; S.airTime = 0;
  if (typeof resetMegaMode === "function") resetMegaMode();
  if (typeof resetRoadLife === "function") resetRoadLife();
  SMASH.reset();
  S.policeGap = 55; S.policeTime = 0;
  S.deliveryLeft = 900; S.deliveryTime = 0; S.deliveryDamage0 = S.damage;
  S.dragState = S.mode === "drag" || S.mode === "pinkslip" ? "staging" : "idle";
  S.dragTimer = 0; S.dragReaction = null; S.dragSamples = []; S.ghostDist = 0;
  S.dynoV = 0; S.dynoTq = 0;
  if (S.mode === "mechanic" && typeof openDrawer === "function") setTimeout(()=>openDrawer("mechanic"), 60);
  refreshGearUI();
  if (announce) say(MODE_INFO[S.mode], true);
  updateObjective(true);
}
function setMode(m){
  S.mode = m;
  $("modeSelect").value = m;
  resetMode(true);
  if (m === "drag") say(S.auto ? "Quarter mile. Wait for the green light, then full gas." : "Quarter mile. Clutch in, first gear, rev it, and wait for the green light.", true);
}

/* ---- traffic ---- */
/* realistic traffic palette: mostly grey/white/black/blue, some colour */
const TRAFFIC_COLORS = ["#c8ccd2","#e8eaed","#2b2f36","#111827","#5b6470","#8a939e",
  "#1e3a5f","#274b73","#7f1d1d","#991b1b","#365314","#14532d","#713f12","#92400e",
  "#134e4a","#581c87","#9d174d","#b45309","#334155","#f1f5f9","#0f766e","#7c2d12"];
const TRAFFIC_PERS = {
  cautious:  { w:25, speed:0.86, gap:1.45, accel:0.65, brake:0.80, change:0.45, signal:1.9 },
  normal:    { w:45, speed:1.00, gap:1.00, accel:1.00, brake:1.00, change:1.00, signal:1.6 },
  aggressive:{ w:15, speed:1.14, gap:0.68, accel:1.45, brake:1.25, change:1.90, signal:1.25 },
  truck:     { w:8,  speed:0.82, gap:1.55, accel:0.50, brake:0.72, change:0.35, signal:2.0 },
  taxi:      { w:5,  speed:1.04, gap:0.85, accel:1.20, brake:1.10, change:1.50, signal:1.4 },
  police:    { w:2,  speed:1.02, gap:1.05, accel:1.15, brake:1.10, change:0.80, signal:1.6 }
};
function pickPers(style, variant){
  if (variant === "taxi") return "taxi";
  if (variant === "police") return "police";
  if (style === "truck" || style === "van") return Math.random() < 0.75 ? "truck" : "normal";
  let r = Math.random() * 100;
  for (const k of ["cautious","normal","aggressive","truck","taxi","police"]){
    r -= TRAFFIC_PERS[k].w; if (r <= 0) return k;
  }
  return "normal";
}
function pickWeighted(pairs){
  let tot = 0; for (const q of pairs) tot += q[1];
  let r = Math.random() * tot;
  for (const q of pairs){ r -= q[1]; if (r <= 0) return q[0]; }
  return pairs[0][0];
}
function trafficWanted(){
  let base = 0;
  if (S.mode === "rushhour") base = S.fullSend?22:S.chill?12:18;
  else if (S.mode === "highway") base = 12;
  else if (S.mode === "weave") base = 16;
  else if (S.mode === "city") base = 8;
  else if (S.mode === "drive" || S.mode === "delivery" || S.mode === "police" || S.mode === "taxi" ||
      S.mode === "ambulance" || S.mode === "fire") base = 6;
  else if (S.mode === "coast" || S.mode === "mountain" || S.mode === "touge" || S.mode === "desert") base = 4;
  else if (S.mode === "tunnel" || S.mode === "train") base = 3;
  if (S.mode === "police") base = 4;          /* room to dodge while they hunt you */
  return Math.round(base * DBG.traffic);   /* debug density multiplier */
}
function lanesForMode(){
  return S.mode === "highway" || S.mode === "weave" ? [-1.08,-0.36,0.36,1.08] : [-0.66,0,0.66];
}
/* Structured road network, one source of truth for physics + renderer:
   stable lane indices (above), solid edge lines with shoulders outside
   them, dashed lane dividers, and in the city a regular grid of
   intersections every 180 m. Each intersection has a stop line and
   crosswalk before it, a cross street through it, and a traffic light
   on a 12 s cycle (green 0-6.8, amber 6.8-7.6, red 7.6-12) offset per
   block so consecutive lights are not all red at once. The light the
   traffic AI stops for is the exact light drawn on screen. */
const CITY_BLOCK = 180, CITY_LIGHT_OFF = 150;
function cityLightIdx(dist){ return Math.floor((dist - CITY_LIGHT_OFF) / CITY_BLOCK) + 1; }
function cityLightDist(idx){ return idx * CITY_BLOCK + CITY_LIGHT_OFF; }
function cityLightPhase(idx){
  const ph = ((S.time + idx * 3) % 12 + 12) % 12;
  return { ph, state: ph < 6.8 ? 2 : ph < 7.6 ? 1 : 0 };   /* 2 green 1 amber 0 red */
}
function nextCityLight(dist){
  const idx = cityLightIdx(dist);
  return { idx, dist: cityLightDist(idx), ...cityLightPhase(idx) };
}
/* parked cars on the far city shoulder: deterministic slots shared by
   renderer (draws them) and physics (they are solid, slightly forgiving
   hitbox). Props elsewhere never collide. */
function parkedSlot(idx){
  const h = Math.sin(idx * 127.1 + 311.7) * 43758.5453;
  const frac = h - Math.floor(h);
  if (frac < 0.45 || Math.abs(idx * 41 + 24 - (S.fuelStationAt || -99)) < 17 || RING.near(idx * 41 + 24, 13)) return null;      /* nobody parks across a gas station or the drive of a place */
  const at = idx * 41 + 20 + frac * 9, light = nextCityLight(at - 17).dist;
  if (Math.abs(light - at) < 17) return null;      /* nor on a crossroads: half the side street, the corner and the bay */
  return { dist: at, bay: at, lat: -1.14,
           style: frac > 0.8 ? "hatch" : frac > 0.62 ? "crossover" : "sedan",
           color: ["#8a939e","#7f1d1d","#1e3a5f","#c8ccd2","#365314","#5b6470"][idx % 6 < 0 ? (idx % 6) + 6 : idx % 6] };
}
function roadHalfScaleForMode(){
  return S.mode === "highway" || S.mode === "weave" ? 1.42 : S.mode === "runway" ? 1.9 :
    S.mode === "freeroam" || S.mode === "stunt" || S.mode === "monster" ? 1.7 :
    S.mode === "mountain" || S.mode === "touge" || S.mode === "rally" ? 0.92 : 1.0;
}
function latBoundForMode(){
  return S.mode === "highway" || S.mode === "weave" ? 1.62 : S.mode === "runway" ? 2.2 :
    ["freeroam","stunt","monster","offroad"].includes(S.mode) ? 3.4 :
    S.mode === "mountain" || S.mode === "touge" ? 1.35 : 1.75;
}
/* ---- bends that push the car wide: Mountain, Touge and Rally ----
   The road is cut into equal pieces with one bend in each, always the same
   for the same place. dir 1 = right bend: the car runs wide to the left, so
   you hold right. safe = speed (m/s) a dry, grippy car takes it at easily. */
const BEND_MODES = { mountain:{ step:235, seed:3 }, touge:{ step:235, seed:11 }, rally:{ step:215, seed:23 } };
const BEND_KINDS = [ { name:"Easy", safe:42, len:110 }, { name:"Tight", safe:32, len:95 }, { name:"Hairpin", safe:23, len:75 } ];
function bendIn(i){
  const B = BEND_MODES[S.mode]; if (!B || i < 0) return null;
  const h = pxHash(i * 5.3 + B.seed), K = BEND_KINDS[i === 0 ? 0 : h < 0.38 ? 0 : h < 0.76 ? 1 : 2];
  const start = i * B.step + 90 + pxHash(i * 2.9 + B.seed) * 30;
  return { start, end:start + K.len, dir:pxHash(i * 7.7 + B.seed) < 0.5 ? -1 : 1, safe:K.safe, name:K.name };
}
/* the bend you are in, or the next one */
function nextBend(dist){
  const B = BEND_MODES[S.mode]; if (!B) return null;
  const i = Math.max(0, Math.floor(dist / B.step)), b = bendIn(i);
  return dist < b.end ? b : bendIn(i + 1);
}
/* 0 on the straight, up to 1 in the middle of a bend, signed by direction */
function bendAt(dist){
  const b = nextBend(dist); if (!b || dist <= b.start) return 0;
  return b.dir * smooth(clamp(Math.min(dist - b.start, b.end - dist) / 22, 0, 1));
}
/* wet, icy or loose roads bring the safe speed down */
/* K.safe is the speed at which a bend asks for BEND_G sideways, so it has a radius, and the pull grows with the square of the speed.
   The sign says what this car holds there on this road with a fifth of its grip to spare */
const BEND_G = 0.62, bendPull = (b, v) => BEND_G * v * v / b.safe / b.safe;
function bendSafe(b){ return b.safe * clamp(Math.sqrt(CHASSIS.skid(1.04 * gripFactor() * S.mod.lat) * 0.8 / BEND_G), 0.4, 1.25); }
function curveAt(dist){
  const m = S.mode;
  if (["topspeed","drag","dyno","parking","runway","meet","mechanic","pinkslip"].includes(m)) return 0;
  if (m === "mountain" || m === "touge") return Math.sin(dist*0.0042)*2.6 + Math.sin(dist*0.0011)*1.4;
  if (m === "rally" || m === "offroad") return Math.sin(dist*0.003)*1.7 + Math.sin(dist*0.0009)*1.0;
  if (m === "coast") return Math.sin(dist*0.0013)*1.1;
  if (m === "highway" || m === "weave") return Math.sin(dist*0.0007)*0.55;
  if (m === "freeroam" || m === "stunt" || m === "monster") return 0;
  return Math.sin(dist*0.0016)*1.55 + Math.sin(dist*0.00043)*0.9;
}
function spawnTraffic(distOverride){
  const lanes = lanesForMode();
  let laneIdx = Math.floor(Math.random()*lanes.length);
  let lane = lanes[laneIdx];
  /* spawn far ahead, never as a wall: keep a real gap in the lane */
  const dist = distOverride !== undefined ? S.distance + distOverride : S.distance + 190 + Math.random()*85;
  /* fairness: never drop a car close ahead in the player's own lane —
     the warning sign needs time to be useful */
  if (dist - S.distance < 120 && Math.abs(lane - (S.lat || 0)) < 0.45){
    const alt = lanes.map((l, i) => i).filter(i => Math.abs(lanes[i] - (S.lat || 0)) >= 0.45);
    if (!alt.length) return;
    laneIdx = alt[Math.floor(Math.random() * alt.length)];
    lane = lanes[laneIdx];
  }
  for (const c of S.traffic)
    if (Math.abs(c.lat - lane) < 0.34 && Math.abs(c.dist - dist) < (window.ROADS_SET && ROADS_SET.get.much === "heavy" ? 30 : 50)) return;
  /* no three-abreast wall at the same distance */
  let abreast = 0;
  for (const c of S.traffic) if (Math.abs(c.dist - dist) < 16) abreast++;
  if (abreast >= lanes.length - 1) return;
  const hwy = S.mode === "highway" || S.mode === "weave";
  const city = ["city","rushhour","taxi","drive","delivery","police","ambulance","fire"].includes(S.mode);
  /* [renderStyle, weight, variant, len, widthScale, heightScale] */
  const table = hwy ? [
    ["hatch",16,"compact",4.15,0.94,0.98],["hatch",12,"hatch",4.35,0.97,1.0],
    ["sedan",16,"sedan",4.72,1.0,1.0],["coupe",7,"coupe",4.62,1.0,0.96],
    ["crossover",15,"crossover",4.62,1.0,0.94],["suv",9,"suv",4.85,1.03,1.04],
    ["pickup",10,"pickup",5.30,1.05,1.0],["minivan",5,"minivan",5.0,1.0,0.96],
    ["van",4,"cargo van",5.15,1.02,1.05],["truck",7,"box truck",7.4,1.14,1.0],
    ["jdm",4,"jdm",4.45,0.97,0.96],["muscle",3,"muscle",4.95,1.04,0.98],
    ["supercar",1.5,"supercar",4.55,1.06,0.92],["police",1.2,"police",4.85,1.02,1.0],
    ["wagon",2,"wagon",4.62,0.98,0.99],["kei",3,"kei",3.40,0.82,1.0],
    ["classic",2,"classic",4.85,1.0,0.98],["roadster",2,"roadster",4.20,0.97,0.94],
    ["rally",2,"rally",4.35,1.0,1.0],["luxury",3,"luxury",5.15,1.02,0.98],
    ["perfwagon",2,"perf wagon",4.90,1.01,0.97],["evhatch",4,"EV hatch",4.45,0.99,1.0],
    ["driftpickup",1.5,"drift pickup",5.05,1.03,1.0],["limo",1,"limo",6.40,1.04,0.97],
    ["foodtruck",1,"food truck",6.10,1.10,1.05],["bus",1.2,"bus",10.20,1.16,1.15],
    ["vintage",0.7,"vintage",4.70,0.98,1.0],["armored",0.8,"armored",5.05,1.08,1.08]
  ] : city ? [
    ["hatch",18,"compact",4.15,0.94,0.98],["hatch",14,"hatch",4.35,0.97,1.0],
    ["sedan",17,"sedan",4.72,1.0,1.0],["taxi",6,"taxi",4.72,1.0,1.0],
    ["crossover",13,"crossover",4.62,1.0,0.94],["suv",7,"suv",4.85,1.03,1.04],
    ["pickup",6,"pickup",5.30,1.05,1.0],["minivan",6,"minivan",5.0,1.0,0.96],
    ["van",5,"cargo van",5.15,1.02,1.05],["truck",3,"box truck",7.4,1.14,1.0],
    ["jdm",3,"jdm",4.45,0.97,0.96],["muscle",2,"muscle",4.95,1.04,0.98],
    ["police",1.5,"police",4.85,1.02,1.0],["wagon",3,"wagon",4.62,0.98,0.99],
    ["lowrider",1,"lowrider",5.15,1.02,0.94],["kei",6,"kei",3.40,0.82,1.0],
    ["evhatch",5,"EV hatch",4.45,0.99,1.0],["luxury",3,"luxury",5.15,1.02,0.98],
    ["foodtruck",2,"food truck",6.10,1.10,1.05],["bus",2.5,"bus",10.20,1.16,1.15],
    ["classic",2,"classic",4.85,1.0,0.98],["vintage",1,"vintage",4.70,0.98,1.0],
    ["roadster",2,"roadster",4.20,0.97,0.94],["limo",1,"limo",6.40,1.04,0.97]
  ] : [
    ["hatch",15,"compact",4.15,0.94,0.98],["sedan",16,"sedan",4.72,1.0,1.0],
    ["crossover",14,"crossover",4.62,1.0,0.94],["pickup",9,"pickup",5.30,1.05,1.0],
    ["hatch",10,"hatch",4.35,0.97,1.0],["jdm",6,"jdm",4.45,0.97,0.96],
    ["muscle",5,"muscle",4.95,1.04,0.98],["minivan",6,"minivan",5.0,1.0,0.96],
    ["supercar",2,"supercar",4.55,1.06,0.92],["truck",4,"box truck",7.4,1.14,1.0],
    ["rally",3,"rally",4.35,1.0,1.0],["buggy",2,"buggy",3.85,1.05,1.05],
    ["roadster",2,"roadster",4.20,0.97,0.94],["classic",2,"classic",4.85,1.0,0.98],
    ["kei",3,"kei",3.40,0.82,1.0],["evhatch",3,"EV hatch",4.45,0.99,1.0]
  ];
  let pick = table[0];
  { let tot = 0; for (const q of table) tot += q[1];
    let r = Math.random() * tot;
    for (const q of table){ r -= q[1]; if (r <= 0){ pick = q; break; } } }
  let style = pick[0], variant = pick[2];
  let color = variant === "taxi" ? "#f5b301"
            : variant === "police" ? "#161a21"
            : TRAFFIC_COLORS[Math.floor(Math.random()*TRAFFIC_COLORS.length)];
  /* anti-clone: no twin (same variant OR same colour) near a neighbour;
     reroll is guaranteed different, not just re-randomised */
  if (variant !== "taxi" && variant !== "police"){
    const nearCols = new Set(), nearVars = new Set();
    for (const c of S.traffic) if (Math.abs(c.dist - dist) < 95){
      nearCols.add(c.color); nearVars.add(c.variant); }
    if (nearVars.has(variant)){ /* no identical body neighbour: pick a different model */
      const alt = table.filter(q => !nearVars.has(q[2]) && q[2] !== "taxi" && q[2] !== "police");
      if (alt.length){ pick = alt[Math.floor(Math.random() * alt.length)];
        style = pick[0]; variant = pick[2]; }
    }
    if (nearCols.has(color)){
      const pool = TRAFFIC_COLORS.filter(q => !nearCols.has(q));
      if (pool.length) color = pool[Math.floor(Math.random() * pool.length)];
    }
  }
  const persName = pickPers(style, variant);
  const P = TRAFFIC_PERS[persName];
  const laneSpeed = hwy ? [30,26,21,16][laneIdx] : 15.5 - laneIdx*2.2;
  const rush = S.mode === "rushhour";
  const cruise = (rush ? 6.5 + Math.random()*4.5 : laneSpeed * (0.92 + Math.random()*0.20)) * P.speed;
  const plate = "ABCDEFGHJKLMNPRSTUVWXYZ"[Math.floor(Math.random()*23)]
    + "ABCDEFGHJKLMNPRSTUVWXYZ"[Math.floor(Math.random()*23)]
    + "-" + (100 + Math.floor(Math.random()*900));
  S.traffic.push({
    dist, lat: lane, laneIdx, targetLat: lane, pendingLat: undefined,
    speed: Math.min(cruise, rush ? 4 + Math.random()*5 : cruise * (0.88 + Math.random()*0.18)),
    cruise, accel: 0, brakeLight: false, signal: 0, signalTimer: 0,
    changeTimer: (5 + Math.random()*9) / P.change, changeCooldown: 0,
    color, style, variant, pers: persName, plate,
    len: pick[3], w: pick[4] * (0.98 + Math.random()*0.04), hScale: pick[5],
    finish: pickWeighted([["gloss",62],["satin",20],["matte",8],["faded",10]]),
    dirt: Math.random() * (variant === "cargo van" || style === "truck" ? 0.55 : 0.3) * (wetFx.raining() ? 0.2 : 1),
    roofCargo: (style === "suv" || style === "crossover" || variant === "wagon") && Math.random() < 0.12,
    spoiler: (style === "jdm" || style === "supercar" || variant === "coupe") && Math.random() < 0.55,
    passed:false, hit:false, hitCooldown:0, honkCooldown: Math.random()*4,
    aggression: persName === "aggressive" ? 0.85 : persName === "cautious" ? 0.15 : Math.random()*0.6,
    wheelSpin: Math.random()*6, phase: Math.random()*10, yaw: 0, reactT: 0, lastLeaderSpeed: 99,
    wheelIdx: Math.floor(Math.random()*6)
  });
}

