
/* Garage tabs for tuning. Parts are bought in the store (96j) and fitted in the workshop (96i). The rules live in 92-tuning.html. */
(function(){
"use strict";
if (!window.GARAGE || !window.__tune) return;
var K = __tune;
var STAT = [["t60","0–60",function(v){ return v.toFixed(1) + "s"; },-1,0.05],["q","1/4 mile",function(v){ return v.toFixed(1) + "s"; },-1,0.05],["top","Top",function(v){ return S.units === "kmh" ? Math.round(v * 1.609) + "" : Math.round(v) + ""; },1,0.5],["lat","Grip",function(v){ return v.toFixed(2) + "g"; },1,0.005],["stop","60–0",function(v){ return Math.round(v) + "ft"; },-1,0.5],["hp","Power",function(v){ return Math.round(v) + " hp"; },1,0.5],["kg","Weight",function(v){ return Math.round(v) + " kg"; },-1,0.5]];
function mk(tag, cls, html){ var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
function top(el, a){
  var t = el.querySelector(".pf-top"); if (!t){ t = mk("div", "pf-top"); el.insertBefore(t, el.firstChild); }
  a = a || K.stats();
  t.innerHTML = '<div class="cls">' + a.cls + "<small>" + a.pts + '</small></div><div class="pf-st">' + STAT.slice(0, 4).map(function(s){ return "<div>" + s[1] + "<b>" + s[2](a[s[0]]) + "</b></div>"; }).join("") + "</div>"; }
/* what changes between two setups, in words */
function diff(a, b){
  var o = STAT.filter(function(s){ return Math.abs(b[s[0]] - a[s[0]]) >= s[4]; }).map(function(s){ var good = (b[s[0]] - a[s[0]]) * s[3] > 0; return s[1] + ' <span class="' + (good ? "up" : "dn") + '">' + s[2](a[s[0]]) + " → " + s[2](b[s[0]]) + "</span>"; });
  if (b.pts !== a.pts) o.unshift('Rating <span class="' + (b.pts > a.pts ? "up" : "dn") + '">' + a.cls + a.pts + " → " + b.cls + b.pts + "</span>");
  return o.join(", ");
}
/* moving pictures of the parts: engine, gearbox and brakes, or suspension, whichever this part belongs to */
var VIEWS = [], looping = false;
function view(el, p, t, mark){
  var cv = mk("canvas", "pf-view"), kind = ["cal","disc","pads","duct"].indexOf(p) >= 0 ? "brake" : K.PARTS[p] && ["box","clutch","diff"].indexOf(p) >= 0 || p === "pf-gears" ? "drive" : ["susp","weight","aero","cage","pf-grip"].indexOf(p) >= 0 ? "chassis" : "engine";
  cv.dataset.view = kind; cv.setAttribute("aria-label", { engine:"Your engine, running", brake:"Your brakes, working", drive:"Your gearbox and brakes, working", chassis:"Your suspension, working" }[kind]); el.appendChild(cv);
  VIEWS.push({ cv:cv, kind:kind, t:t, E:t ? K.engine(t) : null, mark:mark, demo:true }); if (!looping){ looping = true; requestAnimationFrame(loop); }
}
var odd = 0;
function loop(){
  VIEWS = VIEWS.filter(function(v){ return v.cv.isConnected; }); if (!VIEWS.length){ looping = false; return; } requestAnimationFrame(loop); odd ^= 1;
  var box = $("gBody").getBoundingClientRect(); VIEWS.forEach(function(v){ var r = v.cv.getBoundingClientRect(); if (!r.width || r.bottom < box.top || r.top > box.bottom || r.right < box.left || r.left > box.right) return;
    v.kind === "engine" ? drawEngineBay(v) : odd ? 0 : v.kind === "brake" ? drawBrakeView(v) : v.kind === "drive" ? drawDriveView(v) : drawChassisView(v); });
}
var COVER = [["","Standard"],["#b3261e","Red"],["#1f5fb8","Blue"],["#d8a02c","Gold"],["#2f9a55","Green"],["#7a3fb0","Purple"],["#d8dde3","White"],["#e0641c","Orange"]];
function colours(el, g){
  if (eng().electric) return; var t = K.now(), box = mk("div", "pf-part", "<b>Engine colors</b><p>Free. Shows on your engine everywhere.</p>");
  [["cover","Cover"],["hose","Hoses"]].forEach(function(k){ var row = mk("div", "pf-sw", "<span>" + k[1] + "</span>"); COVER.forEach(function(c){ var b = mk("button"), on = ((t.dress || {})[k[0]] || "") === c[0]; b.style.background = c[0] || (k[0] === "hose" ? "#14171c" : "#4b5462"); b.dataset.dress = k[0] + c[0]; b.setAttribute("aria-label", k[1] + " " + c[1]); b.setAttribute("aria-pressed", String(on)); b.addEventListener("click", function(){ (t.dress = t.dress || {})[k[0]] = c[0]; g.refresh(); }); row.appendChild(b); }); box.appendChild(row); });
  el.appendChild(box);
}
var ENDS = { boost:["Cooler, less power","More power and heat"], timing:["Safe and cool","More power, runs hot"], cam:["Pulls early, low revs","Pulls late, high revs"], rev:["Kinder to the engine","All the way up"], mix:["Lean, runs hot","Rich, pops more"], shot:["Mild and long","Strong and short"], launch:["Gentle start","Hard start"], final:["Longer, more top speed","Shorter, quicker"], spacing:["Close top gears lower","Top gears shorter"],
  psi:["Launches better","Steers quicker"], stiff:["Soft, better on dirt","Stiff, quicker steering"], height:["Low, corners better","High, better on dirt"], bal:["Safe, runs wide","Tail comes round"], wing:["Less drag","More grip at speed"], bias:["Rear, turns in on the brakes","Front, stays straight"], lock:["Easy to turn","Holds slides, grips on launch"] };
function show(k, v){ return k === "mix" ? (14.7 * 100 / v).toFixed(1) + " AFR" : (v > 0 && (k === "timing" || k === "bal") ? "+" : "") + v + K.SET[k].unit; }
function sliders(el, g, keys, live){
  var t = K.now(), locked = [];
  keys.forEach(function(k){
    if (!K.usefulSet(k, t)){ if (K.SET[k].need) locked.push(K.SET[k].name); return; }
    var r = K.range(t, k); if (r[0] === r[1]){ locked.push(K.SET[k].name); return; }
    var E = ENDS[k] || ["Longer","Shorter"], row = mk("div", "pf-set", '<div class="l"><span>' + K.SET[k].name + "</span><output>" + show(k, K.val(t, k)) + '</output></div><input type="range" step="1" min="' + r[0] + '" max="' + r[1] + '" value="' + K.val(t, k) + '" aria-label="' + K.SET[k].name + '" data-set="' + k + '"><div class="e"><span>' + E[0] + "</span><span>" + E[1] + "</span></div>");
    var due = 0; row.querySelector("input").addEventListener("input", function(){ K.set(k, +this.value); row.querySelector("output").textContent = show(k, +this.value); if (!due) due = setTimeout(function(){ due = 0; if (!el.isConnected) return; top(el); if (live) live(); }, 90); });
    el.appendChild(row);
  });
  if (locked.length) el.appendChild(mk("p", "pf-lock", "Better parts unlock: " + locked.join(", ") + "."));
}
function canvas(el, h){ var c = mk("canvas", "pf-cv"), w = Math.max(280, Math.min(700, el.clientWidth || 380)), d = 2; c.width = w * d; c.height = h * d; c.style.height = h + "px"; el.appendChild(c); var x = c.getContext("2d"); x.scale(d, d); x.w = w; x.h = h; x.font = '13px "Roboto Condensed","Arial Narrow",sans-serif'; return x; }
function stock(){ var t = JSON.parse(JSON.stringify(K.now())); t.fit = {}; t.set = {}; t.tire = "street"; return t; }

K.sliders = sliders; K.show = show; K.view = view; K.top = top; K.diff = diff;      /* the dyno, the brakes page and the parts store (96j) use these too */
GARAGE.addTab({ id:"pf-power", group:"tune", name:"Tune power", render:function(el, g){
  el.innerHTML = ""; top(el); var x = canvas(el, 120), base = K.curve(stock());
  el.appendChild(mk("div", "pf-key", '<span><i style="background:#ffc82e"></i>Power now</span><span><i style="background:#59b6ff"></i>Pull (torque) now</span><span><i style="background:#6b7280"></i>Power when standard</span>'));
  function draw(){
    var c = K.curve(), mp = 0, mt = 0, pk = c[0]; c.concat(base).forEach(function(q){ mp = Math.max(mp, q[2]); mt = Math.max(mt, q[1]); }); c.forEach(function(q){ if (q[2] > pk[2]) pk = q; });
    var X = function(r){ return 8 + r / eng().redline * (x.w - 16); }, line = function(d, i, m, col, w){ x.strokeStyle = col; x.lineWidth = w; x.beginPath(); d.forEach(function(q, n){ var y = x.h - 18 - q[i] / m * (x.h - 42); n ? x.lineTo(X(q[0]), y) : x.moveTo(X(q[0]), y); }); x.stroke(); };
    x.clearRect(0, 0, x.w, x.h); x.fillStyle = "#868d99"; x.strokeStyle = "#232933"; x.lineWidth = 1; x.textAlign = "center";
    for (var r = 2000; r < eng().redline; r += 2000){ x.beginPath(); x.moveTo(X(r), 22); x.lineTo(X(r), x.h - 18); x.stroke(); x.fillText(r / 1000 + "k", X(r), x.h - 4); }
    line(base, 2, mp, "#6b7280", 1.5); line(c, 1, mt, "#59b6ff", 1.8); line(c, 2, mp, "#ffc82e", 2.6);
    x.textAlign = "left"; x.fillStyle = "#f4f2ec"; x.fillText(Math.round(pk[2]) + " hp at " + Math.round(pk[0] / 100) * 100 + " rpm", 9, 15);
  }
  var go = mk("button", "pf-go", "Run it on the dyno"); go.id = "pfDyno"; go.style.width = "100%"; go.addEventListener("click", function(){ GARAGE.close(); driveNow("dyno"); }); el.appendChild(go);
  draw(); sliders(el, g, ["boost","timing","mix","cam","rev","shot","launch"], draw); colours(el, g);
} });
GARAGE.addTab({ id:"pf-gears", group:"tune", name:"Tune gears", render:function(el, g){
  el.innerHTML = ""; top(el); view(el, "pf-gears"); var x = canvas(el, 118);
  function draw(){
    var v = K.gearSpeeds(), kmh = S.units === "kmh", m = kmh ? 3.6 : 2.23694, mx = Math.max.apply(null, v), n = v.length - 1, H = (x.h - 10) / 6; x.clearRect(0, 0, x.w, x.h);
    for (var i = 1; i <= n; i++){ var y = 5 + (i - 1) * H, w = v[i] / mx * (x.w - 104), from = i > 1 ? Math.min(1, v[i - 1] / v[i]) : 0; x.fillStyle = "#3a3213"; x.fillRect(24, y + 2, w, H - 4); x.fillStyle = "#ffc82e"; x.fillRect(24 + w * from, y + 2, w * (1 - from), H - 4); x.fillStyle = "#f4f2ec"; x.textAlign = "left"; x.fillText(i, 9, y + H - 5); x.fillText(Math.round(v[i] * m) + (kmh ? " km/h" : " mph"), 30 + w, y + H - 5); }
  }
  draw(); el.appendChild(mk("p", "pf-lock", "Speed in each gear at the red line. Yellow is where you use it.")); var n = window.carGears ? carGears() : 6; sliders(el, g, ["final"].concat(n > 1 ? ["spacing"] : [], ["g1","g2","g3","g4","g5","g6"].slice(0, n)), draw);
} });
GARAGE.addTab({ id:"pf-grip", group:"tune", name:"Tune handling", render:function(el, g){ el.innerHTML = ""; top(el); view(el, "pf-grip"); sliders(el, g, ["psi","stiff","height","bal","wing","bias","lock"]); } });
GARAGE.addTab({ id:"pf-setups", group:"tune", name:"Quick setups", render:function(el, g){
  el.innerHTML = ""; top(el); var t = K.now(), same = function(p){ var a = p.set, b = t.set; return Object.keys(K.SET).every(function(k){ return (a[k] === undefined ? K.SET[k].def : a[k]) === (b[k] === undefined ? K.SET[k].def : b[k]); }); };
  el.appendChild(mk("p", "pf-lock", "One tap sets every slider for the job, as far as your parts allow.")); var grid = mk("div", "pf-pre"); grid.style.marginTop = "8px"; el.appendChild(grid);
  K.PRESETS.forEach(function(p){ var b = mk("button", same(p) ? "on" : "", "<b>" + p.name + "</b><span>" + p.note + "</span>"); b.dataset.preset = p.id; b.setAttribute("aria-pressed", String(same(p))); b.addEventListener("click", function(){ var a = K.stats(); K.preset(p.id); g.refresh(); var d = K.stats(); g.say(p.name + " set. Rating " + a.cls + a.pts + " to " + d.cls + d.pts + "."); }); grid.appendChild(b); });
} });
})();
