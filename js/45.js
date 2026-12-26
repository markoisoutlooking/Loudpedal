
(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); }, view = null, E = null, raf = 0, born = 0, calm = window.matchMedia ? matchMedia("(prefers-reduced-motion:reduce)") : { matches:false };
var find = function(id){ return ENGINES.find(function(e){ return e.id === id; }); }, isOpen = function(){ return $("uiEngInfo").classList.contains("open"); };
/* how high the running engine revs right now, 0 to 1: the same rhythm drawEngineBay gives a demo engine */
function revs(){ var b = performance.now() / 1000 % 5.4, u = Math.min(1, b / 2.1); return b < 2.1 ? u * u * (3 - 2 * u) : b < 2.75 ? 1 : Math.exp(-(b - 2.75) * 2.3); }
function curve(){
  var cv = $("eiCurve"), w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, window.devicePixelRatio || 1); if (!w || h < 40) return; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)){ cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  var c = cv.getContext("2d"), p = peakStats(E), r0 = E.electric ? 0 : E.curve[0][0], r1 = E.redline, L = 4, R = w - 6, T = 26, B = h - 18, X = function(r){ return L + (r - r0) / (r1 - r0) * (R - L); }, grow = calm.matches ? 1 : 1 - Math.pow(1 - Math.min(1, (performance.now() - born) / 900), 3), i, r;
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.font = "600 13px " + getComputedStyle(document.body).fontFamily; c.lineJoin = "round";
  c.strokeStyle = "rgba(255,255,255,.10)"; c.lineWidth = 1; c.fillStyle = "#8d99a8"; c.textAlign = "center";
  var step = r1 > 9500 ? 3000 : r1 > 5000 ? 2000 : 1000; for (r = Math.ceil(r0 / step) * step; r <= r1; r += step){ c.beginPath(); c.moveTo(X(r), T); c.lineTo(X(r), B); c.stroke(); if (X(r) > 16 && X(r) < w - 34) c.fillText((r / 1000) + "k", X(r), h - 4); } c.textAlign = "right"; c.fillText("rpm", R, h - 4);
  var hp = function(r){ return torqueAt(E, r) * r / 9549 * 1.341 / p.pp; }, nm = function(r){ return torqueAt(E, r) / p.pt; }, now = E.electric ? r1 * (.06 + .925 * revs()) : E.idle + (r1 * .985 - E.idle) * revs(); now = Math.max(r0, now);
  [[nm, "#6fc3ff"], [hp, "#ffd21f"]].forEach(function(q){
    var Y = function(r){ return B - q[0](r) * (B - T); }; c.beginPath(); for (i = 0; i <= 60 * grow; i++){ r = r0 + (r1 - r0) * i / 60; c.lineTo(X(r), Y(r)); } c.strokeStyle = q[1]; c.lineWidth = 2.6; c.stroke();
    if (grow > .98 && !calm.matches){ c.fillStyle = q[1]; c.strokeStyle = "#12161d"; c.lineWidth = 2; c.beginPath(); c.arc(X(now), Y(now), 5, 0, 7); c.fill(); c.stroke(); } });
  c.textAlign = "left"; c.font = "700 14px " + getComputedStyle(document.body).fontFamily; c.fillStyle = "#ffd21f"; c.fillText("Power " + p.pp.toLocaleString("en-US") + " hp", L, 14); c.fillStyle = "#6fc3ff"; c.textAlign = "right"; c.fillText("Torque " + engineTorque(p.pt), R, 14);
}
function loop(){ raf = isOpen() ? requestAnimationFrame(loop) : 0; if (!raf) return; drawEngineBay(view); curve(); }
/* id: which engine. mine true shows the one in the car, with the parts the player fitted */
function open(id, mine){
  var base = find(id), f = ENGINE_FACTS[id]; if (!base || !f) return; E = mine && eng().id === id ? eng() : base; view = { cv:$("eiEng"), E:E, demo:true, fill:true };
  $("eiName").textContent = base.name; $("eiSub").textContent = base.short + " · " + (f.to ? "made " : "") + engineYears(f); $("eiStory").textContent = f.story; $("eiHear").dataset.hear = id;
  var a = peakStats(E).pp, b = peakStats(base).pp; $("eiParts").textContent = E !== base && a !== b ? "With the parts you fitted: " + (a > b ? "+" : "") + (a - b).toLocaleString("en-US") + " hp over stock" : "";
  var R = $("eiRows"); R.innerHTML = ""; engineRows(E).forEach(function(q, i){ var l = document.createElement("div"), s = document.createElement("span"), v = document.createElement("b"); l.className = "ei-r" + (i < 2 ? " big" : ""); s.textContent = q[0]; v.textContent = q[1]; l.appendChild(s); l.appendChild(v); R.appendChild(l); });
  var cars = BODIES.filter(function(q){ return q.sig === id; }).sort(function(x, y){ return x.year - y.year; }); $("eiCars").textContent = cars.length ? cars.map(function(q){ return q.year + " " + q.name; }).join(", ") + "." : "No car on sale came with it. You can swap it into yours.";
  $("eiCurve").setAttribute("aria-label", "Power peaks at " + peakStats(E).ppRpm + " rpm, torque at " + peakStats(E).ptRpm + " rpm"); $("eiBody").scrollTop = 0; born = performance.now();
  /* it lies on top of another screen, so the game is paused or not exactly as that screen left it */
  $("uiEngInfo").classList.add("open"); if (!raf) raf = requestAnimationFrame(loop);
}
function close(){ if (!isOpen()) return; S.hearRevAt = 0; $("uiEngInfo").classList.remove("open"); }
$("eiClose").addEventListener("click", close); $("eiHear").addEventListener("click", function(){ if (E) ENGINE_LIST.hear(E.id); });
addEventListener("keydown", function(e){ if (e.code === "Escape" && isOpen()){ e.stopImmediatePropagation(); close(); } }, true);
/* a button that names an engine and opens its sheet */
function button(id, words){ var e = find(id), b = document.createElement("button"); b.type = "button"; b.className = "d-b ei-go"; b.dataset.engInfo = id; b.innerHTML = "<i>›</i><span></span><small></small>"; b.children[1].textContent = words || e.name; b.lastChild.textContent = words ? "" : line(id).split(" · ").slice(1).join(" · "); b.addEventListener("click", function(){ open(id); }); return b; }
function line(id){ var e = find(id), p = peakStats(e); return [e.electric ? "Electric" : (engineCC(e) / 1000).toFixed(1) + "L " + ENGINE_FACTS[id].type.split(",")[0], p.pp.toLocaleString("en-US") + " hp", engineTorque(p.pt)].join(" · "); }
window.ENGINE_INFO = { open:open, close:close, button:button, line:line, rows:function(id){ return engineRows(find(id)); }, of:function(id){ return ENGINE_FACTS[id]; } };
/* home: a tap on the car's card shows the engine that is in it */
document.addEventListener("click", function(e){ var c = e.target.closest && e.target.closest("#hcCard"); if (c && document.body.classList.contains("ui-home")) open(eng().id, true); });
})();
