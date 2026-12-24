
/* Garage page for the brakes: a brake test that uses the same rules as the road (34-chassis.js), ABS and balance.
   The picture is drawBrakeView in 56-moving-parts.js. */
(function(){
"use strict";
if (!window.GARAGE || !window.__tune || !__tune.view) return;
var K = __tune, kind = 0, ticking = false;
var TESTS = [["60 to 0", 26.82, 1], ["100 to 0", 44.7, 1], ["5 stops in a row", 40, 5]];
var kmh = function(){ return S.units === "kmh"; }, dist = function(m){ return kmh() ? m.toFixed(1) + " m" : Math.round(m * 3.28084) + " ft"; }, temp = function(t){ return S.tempUnit === "F" ? Math.round(t * 1.8 + 32) + "°F" : Math.round(t) + "°C"; };
function mk(tag, cls, html){ var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
/* before a test: what these brakes can do */
function rest(){ var r = K.inside(K.now(), function(){ return [CHASSIS.sim(26.82).m, CHASSIS.sim(44.7).m, CHASSIS.kit().at]; }), s = K.stats(); return cells([kmh() ? "97 to 0" : "60 to 0", dist(r[0])], [kmh() ? "161 to 0" : "100 to 0", dist(r[1])], ["Fade starts", temp(r[2])], ["Rating", s.cls + " " + s.pts]); }
function cells(){ return Array.prototype.map.call(arguments, function(q){ return "<div>" + q[0] + "<b>" + q[1] + "</b></div>"; }).join(""); }
function verdict(R){ return (S.brakesOut ? "<i>Your brakes have failed.</i> This is how they stop once they are repaired. " : "") + result(R); }
function result(R){
  var a = R.a.stops, b = R.b.stops, i = a.length - 1, d = b[i] - a[i], fresh = Math.abs(d) < .15;
  if (R.n === 1) return "Stopped in " + dist(a[0]) + ". " + (fresh ? "These are the standard brakes. The gray car stops in the same place until you fit something better." : "Standard brakes need " + dist(b[0]) + ", so you stop <em>" + dist(d) + " shorter</em>.");
  var worse = a[i] / a[0] > 1.06;
  return "First stop " + dist(a[0]) + ", fifth stop " + dist(a[i]) + ". " + (worse ? "<i>They got too hot and faded.</i> Better pads, bigger discs or air ducts fix that." : "<em>No fade.</em>") + (fresh ? "" : " Standard brakes: " + dist(b[0]) + ", then " + dist(b[i]) + ".");
}
function tick(){
  var box = document.getElementById("bkNow"); if (!box || !BRK_ART.run){ ticking = false; return; }
  var q = brakeFrame(), f = q.a, at = BRK_ART.run.a.at, b = box.querySelectorAll("b");
  b[0].textContent = Math.round(f[0] * (kmh() ? 3.6 : 2.23694)) + (kmh() ? " km/h" : " mph"); b[1].textContent = dist(f[1]); b[2].textContent = temp(f[2]); b[2].className = f[2] > at ? "bad" : f[2] > 430 ? "hot" : ""; b[3].textContent = f[4].toFixed(2) + " g";
  if (q.done){ document.getElementById("bkOut").innerHTML = verdict(BRK_ART.run); ticking = false; return; }
  if (BRK_ART.run.n > 1) document.getElementById("bkOut").textContent = "Stop " + (f[6] + 1) + " of " + BRK_ART.run.n;
  requestAnimationFrame(tick);
}
function start(i){ kind = i; var nw = document.getElementById("bkNow"); if (nw) nw.innerHTML = cells(["Speed", ""], ["Distance", ""], ["Front disc", ""], ["Pull", ""]); brakeTest(TESTS[i][1], TESTS[i][2]); document.querySelectorAll(".bk-go button").forEach(function(b, n){ b.classList.toggle("on", n === i); }); var o = document.getElementById("bkOut"); if (o) o.textContent = "Braking. Yours is the front car, the gray one has standard brakes."; if (!ticking){ ticking = true; requestAnimationFrame(tick); } }
GARAGE.addTab({ id:"pf-brakes", group:"tune", after:"pf-grip", name:"Tune brakes", render:function(el, g){
  BRK_ART.run = null; el.innerHTML = ""; K.top(el); K.view(el, "cal"); var cv = el.querySelector(".pf-view"), t = K.now(), box = mk("div");
  var row = mk("div", "bk-go"); TESTS.forEach(function(q, i){ var b = mk("button", "", kmh() && i < 2 ? ["97 to 0", "161 to 0"][i] : q[0]); b.dataset.bk = i; b.addEventListener("click", function(){ start(i); cv.scrollIntoView({ block:"nearest" }); }); row.appendChild(b); });
  var now = mk("div", "bk-now", rest()); now.id = "bkNow";
  var out = mk("p", "bk-out", "Run a brake test to see your car against the same car with standard brakes. Yellow lines mark where your pads start to fade."); out.id = "bkOut"; out.setAttribute("role", "status");
  [row, out].forEach(function(e){ box.appendChild(e); }); el.insertBefore(box, cv.nextSibling); el.insertBefore(now, el.firstChild);
  var has = carHasAids(), abs = mk("div", "bk-abs", "<div><b>ABS</b>" + (has ? "On: stamp on the pedal and you can still steer. Off: press too hard and the wheels lock and slide." : "This car is too old to have it. Press too hard and the wheels lock and slide, so ease off until they roll. The test above brakes right at that edge.") + "</div>"), sw = mk("button", "");
  var paint = function(){ sw.textContent = !has ? "None" : S.absOn ? "On" : "Off"; sw.setAttribute("aria-pressed", String(has && !!S.absOn)); };
  sw.id = "bkAbs"; sw.disabled = !has; sw.addEventListener("click", function(){ S.absOn = !S.absOn; paint(); }); paint(); abs.appendChild(sw); el.appendChild(abs);
  K.sliders(el, g, ["bias"]);
  var lk = mk("button", "ui-btn", "Caliper color and finish"); lk.id = "bkLook"; lk.style.cssText = "width:100%;margin-top:10px"; lk.addEventListener("click", function(){ GARAGE.open("look", "wheels"); }); el.appendChild(lk);
} });
})();
