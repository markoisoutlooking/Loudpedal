
/* window.HOMEFX: the frame code (62, 65, 61j) asks it where the car stands, and lets it draw behind and in front of the car */
(function(){
"use strict";
/* The look in use. To change it, change a word here: head plate, pedal or lights; look show, spec or line; motion drive, glide or flash */
var STYLE = { head:"plate", look:"spec", motion:"glide" }; for (var sk in STYLE) if (!document.body.dataset[sk]) document.body.dataset[sk] = STYLE[sk];
var $ = function(i){ return document.getElementById(i); }, body = document.body, H = $("uiHome"), still = matchMedia("(prefers-reduced-motion:reduce)").matches;
var mk = function(t, id, html){ var e = document.createElement(t); if (id) e.id = id; if (html) e.innerHTML = html; return e; };
var secs = function(){ return performance.now() / 1000; }, cl = function(v){ return v < 0 ? 0 : v > 1 ? 1 : v; }, out3 = function(u){ return 1 - Math.pow(1 - cl(u), 3); }, out5 = function(u){ return 1 - Math.pow(1 - cl(u), 5); }, snd = function(n, o){ if (window.uiSnd) uiSnd(n, o); };
var MO = function(){ return body.dataset.motion || "glide"; };

/* ---------- metal brand badges ---------- */
var arts = {}, badges = {}, art = function(id){ if (!arts[id]){ var im = arts[id] = new Image(); im.onload = function(){ badges = {}; stamp = ""; }; im.src = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 24 24">' + BRAND_ART[id] + "</svg>"); } return arts[id]; };
Object.keys(BRANDS).forEach(art);
function badge(id, px){
  px = Math.max(16, Math.round(px)); var k = id + px; if (badges[k]) return badges[k];
  var cv = document.createElement("canvas"), c = cv.getContext("2d"), r = px / 2, g, i; cv.width = cv.height = px; c.translate(r, r);
  g = c.createConicGradient(-2.2, 0, 0); [["#f7f9fb",0],["#8d97a3",.12],["#e6ebf0",.25],["#5a636e",.42],["#c6ced6",.55],["#737d88",.68],["#fbfdff",.82],["#98a2ad",.92],["#f7f9fb",1]].forEach(function(s){ g.addColorStop(s[1], s[0]); });
  c.fillStyle = "#0b0d11"; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * .965, 0, 7); c.fill();
  c.fillStyle = "#0b0d11"; c.beginPath(); c.arc(0, 0, r * .85, 0, 7); c.fill(); g = c.createRadialGradient(-r * .2, -r * .35, r * .05, 0, 0, r * .84); g.addColorStop(0, "#4a5260"); g.addColorStop(.6, "#232833"); g.addColorStop(1, "#12151b"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * .81, 0, 7); c.fill();
  c.strokeStyle = BRANDS[id].col; c.lineWidth = Math.max(1, r * .035); c.beginPath(); c.arc(0, 0, r * .78, 0, 7); c.stroke();
  var a = art(id), s = r * 1.06; if (a.complete && a.naturalWidth){ c.save(); c.shadowColor = "rgba(0,0,0,.85)"; c.shadowBlur = r * .08; c.shadowOffsetY = r * .05; c.drawImage(a, -s / 2, -s / 2, s, s); c.restore(); }
  c.save(); c.beginPath(); c.arc(0, 0, r * .81, 0, 7); c.clip(); g = c.createLinearGradient(0, -r * .8, 0, 0); g.addColorStop(0, "rgba(255,255,255,.30)"); g.addColorStop(1, "rgba(255,255,255,.02)"); c.fillStyle = g; c.beginPath(); c.ellipse(0, -r * .55, r * .85, r * .5, 0, 0, 7); c.fill(); c.restore();
  return badges[k] = cv;
}

/* ---------- which car, and how it gets there ---------- */
var A = null, drag = 0, hold = false, SPAN = .8;                         /* A: the change that is playing */
var mine = function(){ return BODIES.map(function(_, i){ return i; }).filter(function(i){ return bodyOwned(i); }); };
var next = function(d){ var o = mine(), at = o.indexOf(S.bodyIdx); return o[((at + d) % o.length + o.length) % o.length]; };
function change(to, dir, from){
  var old = S.bodyIdx; if (to === old) return; snd("flip", { dir:dir, motion:MO(), ms:MO() === "drive" ? 700 : 380 }); equipBody(to, true); __ui.sync();
  A = still ? null : { kind:MO(), dir:dir, t:secs(), old:old, x:from || 0 }; info(); line(); fitName(); names(dir);
}
var fx = { hero:{ dx:0, pitch:0 }, metres:19, fit:null, step:function(d){ change(next(d), d); },
  tick:function(now, up){
    var h = fx.hero; h.dx = 0; h.pitch = 0; fx.ghost = null; fx.clip = null; H.classList.add("lk"); H.classList.toggle("upr", !!up);
    var lk = body.dataset.look, st = road.parentElement, W = st.clientWidth, h2 = st.clientHeight; if (!W || !h2) return; if (!up) fx.metres = lk === "spec" ? 16.5 : lk === "line" ? 17 : 17.5;
    if (up){ var y0 = lk === "show" ? h2 * .345 : lk === "line" ? 246 : 232, y1 = h2 - 300; fx.fit = { x:.5, w:(W - 132) / W, y:Math.min(.6, y1 / h2), h:Math.max(60, y1 - y0) / h2 }; }      /* between the card and the buttons */
    else { var a0 = lk === "spec" ? 378 : 70, a1 = lk === "line" ? W - 14 : W - 70; if (lk === "line") a0 = Math.min(400, W * .5); fx.fit = { x:(a0 + a1) / 2 / W, w:(a1 - a0) / W, y:.655, h:lk === "spec" ? .36 : .27 }; }
    if (hold || drag){ h.dx = drag; if (Math.abs(drag) > .01) fx.ghost = { i:next(drag < 0 ? 1 : -1), dx:drag + (drag < 0 ? SPAN : -SPAN), pitch:0 }; return; }
    if (!A) return; var t = now - A.t, d = A.dir, u;
    if (A.kind === "back"){ u = out5(t / .38); h.dx = A.x * (1 - u); if (u < .97 && Math.abs(A.x) > .01) fx.ghost = { i:next(A.x < 0 ? 1 : -1), dx:h.dx + (A.x < 0 ? SPAN : -SPAN), pitch:0 }; if (t > .38) A = null; return; }
    if (A.kind === "drive"){
      u = cl(t / .30); if (A.old >= 0 && t < .42){ fx.ghost = { i:A.old, dx:d * u * u * 1.0, pitch:-.03 * d * Math.min(1, u * 3) }; }
      u = cl((t - .16) / .54); h.dx = -d * .95 * (1 - out5(u)); h.pitch = t < .16 ? 0 : u < 1 ? .034 * d * Math.sin(Math.min(1, u * 1.25) * Math.PI) : 0; if (t > .7) h.pitch = -.012 * Math.sin((t - .7) * 16) * Math.exp(-(t - .7) * 7); if (t > 1.6) A = null;
    } else if (A.kind === "glide"){ u = out5(t / .38); h.dx = A.old < 0 ? 0 : (A.x + d * SPAN) * (1 - u); if (A.old >= 0 && u < .99) fx.ghost = { i:A.old, dx:h.dx - d * SPAN, pitch:0 }; if (t > .4) A = null; }
    else { u = cl(t / .36); fx.clip = { u:d > 0 ? u : 1 - u, dir:d }; if (A.old >= 0) fx.ghost = { i:A.old, dx:0, pitch:0, cut:true }; if (u >= 1){ A = null; fx.clip = null; fx.ghost = null; } }
  },
  back:function(q){
    var c = q.c, lk = body.dataset.look, b = BODIES[S.bodyIdx], a = A ? secs() - A.t : 9; fx.q = q;
    if (lk === "show" && H.classList.contains("lk") && b.brand){
      var D = q.VH * .31, y = q.VH * .345, k = 1, x = q.playerX, one = function(id, cx, sc, al){ var w = D * sc, m = badge(id, D * q.fine); if (w < 1) return; c.save(); c.globalAlpha = al; c.drawImage(m, cx - w / 2, y - D / 2, w, D); c.restore(); };
      var g = c.createRadialGradient(x, y, D * .3, x, y, D * .95); g.addColorStop(0, "rgba(8,10,16,.62)"); g.addColorStop(1, "rgba(8,10,16,0)"); c.fillStyle = g; c.fillRect(x - D, y - D, D * 2, D * 2); c.imageSmoothingEnabled = true;
      var was = A && A.old >= 0 ? BODIES[A.old].brand : ""; if (!was || was === b.brand || a > .5) one(b.brand, x, 1, 1); else { k = a / .4; if (k < .5) one(was, x, Math.cos(k * Math.PI), 1); else one(b.brand, x, Math.sin(cl(k - .5) * Math.PI) || .01, 1); }      /* turns over like a coin when the brand changes */
      var sh = (q.now % 4) / .7; if (sh < 1 && a > .5){ c.save(); c.beginPath(); c.arc(x, y, D * .48, 0, 7); c.clip(); c.fillStyle = "rgba(255,255,255,.28)"; c.transform(1, 0, -.35, 1, x - D + sh * D * 2, y); c.fillRect(-D * .07, -D, D * .14, D * 2); c.restore(); } c.imageSmoothingEnabled = false;
    }
    if (fx.ghost) ghost(q, fx.ghost);
    if (A && A.kind === "drive" && A.old >= 0 && A.dir > 0) smoke(q, a, q.playerX - q.L * .30);
    if (fx.clip){ cut(q, fx.clip, true); }
  },
  front:function(c){
    var q = fx.q; if (!q) return;
    if (fx.clip){ c.restore(); var x = edge(q, fx.clip), s = fx.clip.dir, h = q.VH, bar = function(o, w, col){ c.fillStyle = col; c.beginPath(); c.moveTo(x + o + h * .14, 0); c.lineTo(x + o + w + h * .14, 0); c.lineTo(x + o + w, h); c.lineTo(x + o, h); c.fill(); }; bar(-16, 32, "#ffd21f"); bar(s > 0 ? 20 : -26, 6, "#fff"); bar(s > 0 ? -30 : 20, 10, "#e8342b"); }
    if (A && A.kind === "drive" && A.dir > 0) brakePuff(q, secs() - A.t - .42);
  }
};
window.HOMEFX = fx;
var edge = function(q, k){ return -.2 * q.VW + k.u * 1.4 * q.VW; };
function cut(q, k, fresh){ var c = q.c, x = edge(q, k), h = q.VH; c.save(); c.beginPath(); if (fresh === (k.dir > 0) || fresh && k.dir < 0 && false){ c.moveTo(-400, 0); c.lineTo(x + h * .14, 0); c.lineTo(x, h); c.lineTo(-400, h); } else { c.moveTo(q.VW + 400, 0); c.lineTo(x + h * .14, 0); c.lineTo(x, h); c.lineTo(q.VW + 400, h); } c.clip(); }
function ghost(q, g){
  var b = BODIES[g.i], L = LOOKS.lookOf(g.i), o = LOOKS.opts(L, g.i), bx = pxSolidBox(b.style, o), len = Math.min(b.len * q.ppm, q.fit.h * q.VH / bx.h, q.RW / q.fitScale * q.fit.w * .96 / Math.max(1, bx.r - bx.l)), c = q.c, x = q.playerX + g.dx * q.VW; if (x < -len || x > q.VW + len) return;
  if (g.cut) cut(q, fx.clip, false);
  c.fillStyle = "rgba(5,7,18,.42)"; c.beginPath(); c.ellipse(x, q.gy - 1, len * .5, 4, 0, 0, 7); c.fill();
  pxCarFine(c, Math.round(x - len * (bx.l + bx.r) / 2), Math.round(q.gy), Math.round(len), b.style, L.paint, Object.assign(o, { spin:g.i === (fx.gs || {}).i ? fx.gs : fx.gs = { i:g.i }, wheelRot:q.dist / .33, wheelspin:A && A.kind === "drive" ? 1 : 0, drive:"rwd", time:q.now, night:q.night, lights:headlightsOn(PX.dark), speed:q.spd, seed:7, lenM:b.len, pitch:g.pitch }));
  if (g.cut) c.restore();
}
/* tire smoke: every puff is worked out from the time alone, so nothing has to be kept */
function smoke(q, t, x0){ var c = q.c, i, u, r; if (t > 1.3) return; for (i = 0; i < 16; i++){ u = (t - i * .014) / (.7 + (i % 5) * .1); if (u <= 0 || u >= 1) continue; r = q.L * (.035 + .10 * out3(u)) * (1 + (i % 3) * .25); c.globalAlpha = .5 * (1 - u); c.fillStyle = i % 3 ? "#d9dbe0" : "#b4b8c0"; c.beginPath(); c.arc(x0 + i * 3.1 * q.L / 150 - t * q.VW * .22 - (i % 4) * 5 * u, q.gy - r * .75 - u * q.L * (.02 + .03 * (i % 4)), r, 0, 7); c.fill(); } c.globalAlpha = 1; }
function brakePuff(q, t){ var c = q.c, i, u, r; if (t < 0 || t > .8) return; for (i = 0; i < 8; i++){ u = (t - i * .02) / .6; if (u <= 0 || u >= 1) continue; r = q.L * (.02 + .045 * out3(u)); c.globalAlpha = .38 * (1 - u); c.fillStyle = "#d9dbe0"; c.beginPath(); c.arc(q.heroX + q.L * ((i % 2 ? .33 : -.31) - .05 * (i >> 1)) - u * q.L * .1, q.gy - r * .6, r, 0, 7); c.fill(); } c.globalAlpha = 1; }

/* ---------- name, badge, numbers, lineup ---------- */
var car = $("homeCar"), row = car.querySelector(".ui-carousel"), card = mk("div", "hcCard"), bd = mk("div", "hcBadge"), st = mk("div", "hcStats", "<div>Power<b></b><i><u></u></i></div><div>0 to 60<b></b><i><u></u></i></div><div>Grip<b></b><i><u></u></i></div>"), ln = mk("div", "hcLine"), ct = mk("div", "hcCount");
card.className = "tap"; card.tabIndex = 0; card.setAttribute("role", "button"); card.setAttribute("aria-label", "Engine info"); card.appendChild(bd); card.appendChild(car.querySelector(".carname")); card.appendChild(st); row.appendChild(card); row.appendChild(ln); row.appendChild(ct); var stamp = "";
function info(){
  var b = BODIES[S.bodyIdx], own = mine(), k = [S.bodyIdx, body.dataset.look, own.length].join(); if (k === stamp) return; stamp = k;
  var cv = document.createElement("canvas"), n = body.dataset.look === "line" ? 72 : 54, m = badge(b.brand, n * 3); cv.width = cv.height = n * 3; cv.style.width = cv.style.height = n + "px"; cv.getContext("2d").drawImage(m, 0, 0); bd.innerHTML = ""; bd.appendChild(cv); card.style.setProperty("--bcol", BRANDS[b.brand].col); ct.textContent = own.indexOf(S.bodyIdx) + 1 + " / " + own.length;
  if (body.dataset.look === "spec"){ var a = __tune.stats(), hp = peakStats(eng()).pp, v = st.querySelectorAll("b"), u = st.querySelectorAll("u"); v[0].textContent = Math.round(hp) + " hp"; v[1].textContent = a.t60.toFixed(1) + " s"; v[2].textContent = a.lat.toFixed(2) + " g"; [cl(hp / 900), cl(1.1 - a.t60 / 12), cl((a.lat - .5) / 1.1)].forEach(function(f, i){ f = Math.max(.05, f); u[i].style.transform = "scaleX(" + f + ")"; if (!still) u[i].animate([{ transform:"scaleX(0)" }, { transform:"scaleX(" + f + ")" }], { duration:480, delay:120 + i * 60, easing:"cubic-bezier(.22,1,.36,1)", fill:"backwards" }); }); }
}
/* a long name gets smaller letters instead of being cut */
var nm = $("uiBodyName"), nmWas = ""; function fitName(){ var k = [nm.textContent, card.offsetWidth, body.dataset.look].join(); if (k === nmWas || !card.offsetWidth) return; nmWas = k; nm.style.removeProperty("font-size"); var z = parseFloat(getComputedStyle(nm).fontSize), w = nm.parentNode.clientWidth, n; nm.style.setProperty("display", "inline-block"); nm.style.setProperty("white-space", "nowrap"); n = nm.offsetWidth; if (n > w) nm.style.setProperty("font-size", Math.max(17, Math.floor(z * w / n)) + "px", "important"); }
var plain = $("uiBodyTrait"); function brandLine(){ if (body.dataset.look !== "spec") return; var b = BRANDS[BODIES[S.bodyIdx].brand], t = BODIES[S.bodyIdx].year + " " + b.name + ", " + b.from; if (plain.textContent !== t) plain.textContent = t; }
new MutationObserver(brandLine).observe(plain, { childList:true });
function line(){
  if (body.dataset.look !== "line") return; var own = mine(), key = own.join();
  if (ln.dataset.k !== key){ ln.dataset.k = key; ln.innerHTML = ""; own.forEach(function(i){ var b = mk("button", "", '<canvas width="208" height="88"></canvas>' + brandLogo(BODIES[i].brand, 17)), L = LOOKS.lookOf(i), o = LOOKS.opts(L, i), f = pxSolidFit(BODIES[i].style, o, 176, 64), c = b.firstChild.getContext("2d"); b.dataset.car = i; b.setAttribute("aria-label", BODIES[i].name); pxCar(c, Math.round(110 + f.off), 80, Math.round(f.L), BODIES[i].style, L.paint, Object.assign(o, { wheelRot:.6, time:1, lenM:BODIES[i].len })); b.addEventListener("click", function(){ change(i, mine().indexOf(i) > mine().indexOf(S.bodyIdx) ? 1 : -1); }); ln.appendChild(b); }); }
  ln.querySelectorAll("button").forEach(function(b){ var on = +b.dataset.car === S.bodyIdx; b.setAttribute("aria-pressed", String(on)); if (on) ln.scrollTo({ left:b.offsetLeft - (ln.clientWidth - b.offsetWidth) / 2, behavior:still ? "auto" : "smooth" }); });
}
function names(d){
  if (still) return; var m = MO(), e = [bd, $("uiBodyName"), $("uiBodyTrait")], ease = "cubic-bezier(.16,1,.3,1)";
  e.forEach(function(x, i){ x.animate(m === "drive" ? [{ opacity:0, transform:"translateX(" + -d * 90 + "px) skewX(" + d * 14 + "deg)" }, { opacity:1, transform:"none" }] : m === "glide" ? [{ opacity:0, transform:"translateX(" + d * 26 + "px)" }, { opacity:1, transform:"none" }] : [{ clipPath:d > 0 ? "inset(-9px 100% -9px -9px)" : "inset(-9px -9px -9px 100%)" }, { clipPath:"inset(-9px -9px -9px -9px)" }], { duration:m === "drive" ? 460 : m === "glide" ? 380 : 220, delay:(m === "drive" ? 170 : m === "flash" ? 120 : 0) + i * 25, easing:ease, fill:"backwards" }); });
}
[["uiBodyPrev",-1],["uiBodyNext",1]].forEach(function(p){ $(p[0]).addEventListener("click", function(e){ e.stopImmediatePropagation(); fx.step(p[1]); }, true); });
/* swipe on the car. The page may be turned on its side, so the finger's own direction is worked out first */
var tap = $("carTap"), p0 = null, moved = false, at = function(e){ return body.classList.contains("rot") ? e.clientY : e.clientX; };
tap.addEventListener("pointerdown", function(e){ p0 = { x:at(e), t:secs(), id:e.pointerId }; moved = false; try{ tap.setPointerCapture(e.pointerId); }catch(x){} });
tap.addEventListener("pointermove", function(e){ if (!p0 || e.pointerId !== p0.id) return; var d = at(e) - p0.x; if (Math.abs(d) > 8) moved = true; if (moved && MO() === "glide" && !still && mine().length > 1){ A = null; hold = true; drag = d / H.offsetWidth; } });
function drop(e){ if (!p0 || e.pointerId !== p0.id) return; var d = (at(e) - p0.x) / H.offsetWidth, fast = Math.abs(d) / Math.max(.03, secs() - p0.t) > .5, was = drag; p0 = null; hold = false; drag = 0; if (!moved) return; if (e.type === "pointerup" && mine().length > 1 && (Math.abs(d) > .16 || fast && Math.abs(d) > .03)) change(next(d < 0 ? 1 : -1), d < 0 ? 1 : -1, was); else if (was) A = { kind:"back", x:was, t:secs(), dir:1, old:-1 }; }
tap.addEventListener("pointerup", drop); tap.addEventListener("pointercancel", drop); tap.addEventListener("click", function(e){ if (moved){ e.stopImmediatePropagation(); moved = false; } else kick = secs(); }, true);

/* ---------- moving headings ---------- */
var hd = mk("canvas", "hdLogo"), hc = hd.getContext("2d"), kick = -9, R = 3, HW = 190, HH = 76, parts = {}; hd.width = HW * R; hd.height = HH * R; H.appendChild(hd); hd.setAttribute("role", "img"); hd.setAttribute("aria-label", "Loud Pedal");
var F = function(s){ return "800 " + s + 'px "Barlow Race"'; };
/* thick metal letters: dark outline, a lower edge, a graded face and a light top rim */
function word(txt, size, face, side, rim){
  var k = txt + size + face; if (parts[k]) return parts[k]; var cv = document.createElement("canvas"), c = cv.getContext("2d"), i, g; c.font = F(size); var w = c.measureText(txt).width; cv.width = (w + 18) * R; cv.height = (size + 12) * R; c.scale(R, R); c.font = F(size); c.textBaseline = "alphabetic"; c.lineJoin = "round"; var x = 7, y = size * .80 + 4;
  c.strokeStyle = "#0a0b10"; c.lineWidth = 6; for (i = 0; i <= 3; i++) c.strokeText(txt, x, y + i); c.fillStyle = side; for (i = 3; i > 0; i--) c.fillText(txt, x, y + i);
  g = c.createLinearGradient(0, y - size * .72, 0, y); face.split(",").forEach(function(s){ s = s.split(" "); g.addColorStop(+s[1], s[0]); }); c.fillStyle = g; c.fillText(txt, x, y);
  c.save(); c.globalCompositeOperation = "source-atop"; c.strokeStyle = rim; c.lineWidth = .9; c.globalAlpha = .75; c.beginPath(); c.rect(0, 0, w + 18, y - size * .36); c.clip(); c.strokeText(txt, x + .3, y + .5); c.restore(); cv.w = w + 18; cv.h = size + 12; return parts[k] = cv;
}
var put = function(m, x, y){ hc.drawImage(m, x, y, m.w, m.h); }, STEEL = "#ffffff 0,#eef1f5 .45,#aeb7c2 .55,#dfe5ea 1", GOLD = "#fff3a0 0,#ffd21f .45,#f0a000 1";
var glint = function(t, y, h, every){ var u = (t % every) / .55; if (u > 1) return; hc.save(); hc.globalCompositeOperation = "source-atop"; hc.fillStyle = "rgba(255,255,255,.75)"; hc.transform(1, 0, -.3, 1, -20 + u * 240, 0); hc.fillRect(0, y, 13, h); hc.restore(); };
var HEADS = {
  plate:function(t, r){
    var i, p, y; for (i = 0; i < 7; i++){ p = (t * (1.1 + (i % 3) * .35) * (1 + r) + i * .37) % 1; y = 39 + (i * 13 % 29); hc.fillStyle = i % 3 ? "#e8342b" : "#ff7a3a"; hc.globalAlpha = 1 - p * .9; hc.fillRect(44 - p * 46, y, 8 + 20 * (1 - p) + r * 8, 3); } hc.globalAlpha = 1;
    hc.save(); hc.transform(1, 0, -.14, 1, 0, 0); hc.fillStyle = "#0a0b10"; hc.fillRect(47, 35, 116, 38); hc.fillStyle = "#8f6a00"; hc.fillRect(50, 38, 110, 32); var g = hc.createLinearGradient(0, 38, 0, 67); g.addColorStop(0, "#ffe678"); g.addColorStop(.2, "#ffd21f"); g.addColorStop(1, "#f5a800"); hc.fillStyle = g; hc.fillRect(50, 38, 110, 29); hc.fillStyle = "rgba(255,255,255,.6)"; hc.fillRect(50, 38, 110, 1.5); hc.restore();
    hc.font = F(35); hc.fillStyle = "#15130a"; hc.fillText("PEDAL", 53, 65); put(word("LOUD", 40, STEEL, "#59626e", "#ffffff"), 24 + (r ? Math.sin(t * 90) * r : 0), -1); glint(t, 0, 74, 4);
  },
  pedal:function(t, r){
    var beat = t % 2.6, push = r > .05 ? 1 : beat < .12 ? beat / .12 : beat < .75 ? 1 : beat < .95 ? 1 - (beat - .75) / .2 : 0, i, u, w; hc.save(); hc.translate(26, 72); hc.transform(1, 0, -.16 - push * .16, 1 - push * .10, 0, 0);
    hc.fillStyle = "#0a0b10"; hc.beginPath(); hc.roundRect(-16, -66, 36, 66, 6); hc.fill(); var g = hc.createLinearGradient(-13, -63, 17, 0); g.addColorStop(0, "#ffffff"); g.addColorStop(.5, "#b9c2cc"); g.addColorStop(1, "#717c88"); hc.fillStyle = g; hc.beginPath(); hc.roundRect(-13, -63, 30, 58, 4); hc.fill(); hc.fillStyle = "#1a1e26"; for (i = 0; i < 15; i++){ hc.beginPath(); hc.arc(-6 + (i % 3) * 8, -55 + (i / 3 | 0) * 10.5, 2.7, 0, 7); hc.fill(); } hc.restore();
    for (i = 0; i < 3; i++){ u = push > .5 ? cl((r > .05 ? (t * 5 + 3 - i) % 3 : (beat - .08 - i * .09) * 6)) : cl(1 - (beat - .85 - i * .06) * 5); if (beat < .08 && r <= .05) u = 0; w = ["#ffd21f","#ff9a1f","#e8342b"][i]; hc.lineCap = "round"; hc.strokeStyle = "#0a0b10"; hc.globalAlpha = .25 + .75 * u; hc.lineWidth = 8; hc.beginPath(); hc.arc(24, 40, 27 + i * 9, -.62, .62); hc.stroke(); hc.strokeStyle = w; hc.lineWidth = 4.6; hc.beginPath(); hc.arc(24, 40, 27 + i * 9, -.62, .62); hc.stroke(); } hc.globalAlpha = 1;
    var j = push > .9 ? Math.sin(t * 80) * .8 : 0; put(word("LOUD", 37, STEEL, "#59626e", "#ffffff"), 82 + j, 0); put(word("PEDAL", 37, GOLD, "#7a4a00", "#fffbe0"), 76 - j, 31);
  },
  lights:function(t, r){
    var cyc = t % 3.4, f = r > .02 ? cl(1.25 - Math.abs((secs() - kick) - .55) * 1.6) : cyc < 1.7 ? out3(cyc / 1.7) : cyc < 2.2 ? 1 : cl(1 - (cyc - 2.2) * 2), full = f > .97, on = !full || Math.floor(t * 14) % 2, i, x, c;
    hc.font = F(39); if (full && on){ hc.shadowColor = "#ff3b2a"; hc.shadowBlur = 26; } put(word("LOUD", 38, STEEL, "#59626e", "#ffffff"), 0, 4); put(word("PEDAL", 38, GOLD, "#7a4a00", "#fffbe0"), 78, 4); hc.shadowBlur = 0;
    hc.save(); hc.transform(1, 0, -.14, 1, 8, 0); hc.fillStyle = "rgba(10,11,16,.92)"; hc.fillRect(2, 54, 170, 15); for (i = 0; i < 12; i++){ x = 6 + i * 13.7; c = i < 5 ? "#35d86a" : i < 9 ? "#ffd21f" : "#ff3b2a"; var lit = i / 12 < f && on; hc.fillStyle = lit ? (full ? "#ff3b2a" : c) : "#2a2f39"; if (lit){ hc.shadowColor = hc.fillStyle; hc.shadowBlur = 14; } hc.fillRect(x, 57, 10.5, 9); hc.shadowBlur = 0; if (lit){ hc.fillStyle = "rgba(255,255,255,.55)"; hc.fillRect(x, 57, 10.5, 2.5); } } hc.restore();
  }
};
var drawnAt = 0; function paintHead(){ requestAnimationFrame(paintHead); var t = secs(); if (t - drawnAt < .03 || !body.classList.contains("ui-home") || document.querySelector(".ui-overlay.open:not(#uiHome)")) return; drawnAt = t; hc.setTransform(R, 0, 0, R, 0, 0); hc.clearRect(0, 0, HW, HH); var k = t - kick; (HEADS[body.dataset.head] || HEADS.plate)(still ? 1.2 : t, still ? 0 : k < 1.1 ? 1 - k / 1.1 : 0); }
document.fonts.load(F(40)).then(function(){ parts = {}; paintHead(); });

/* ---------- pages ---------- */
var wipe = mk("div", "moWipe", '<i class="c"></i><i class="a"></i><i class="b"></i>'); H.parentNode.appendChild(wipe);
var EASE = "cubic-bezier(.22,1,.36,1)", go = function(e, k, ms, delay, ease){ return e.animate(k, { duration:ms, delay:delay || 0, easing:ease || EASE, fill:"backwards" }); };
function sweep(d){ wipe.style.display = "block"; var W = H.parentNode.offsetWidth || innerWidth; go(wipe, [{ transform:"translateX(" + (d > 0 ? -12 : 104) + "%)" }, { transform:"translateX(" + (d > 0 ? 104 : -12) + "%)" }], 360, 0, "cubic-bezier(.45,0,.45,1)").onfinish = function(){ wipe.style.display = "none"; }; }
function items(o){
  var l = [].slice.call(o.querySelectorAll(".pgrid>*, .wgrid>*, .mrow, #carList .cev, #tab-license>*, #tab-records>*, #pauseG .big>*, #pauseG .sm>*, .g-tabs button, #gBody>*")).filter(function(e){ return e.offsetParent; }).slice(0, 14), m = MO();
  l.forEach(function(e, i){ go(e, m === "drive" ? [{ opacity:0, translate:"70px 0" }, { opacity:1, translate:"0 0" }] : m === "glide" ? [{ opacity:0, translate:"0 14px" }, { opacity:1, translate:"0 0" }] : [{ opacity:0, scale:".92" }, { opacity:1, scale:"1" }], m === "drive" ? 380 : m === "glide" ? 340 : 180, i * 25 + (m === "flash" ? 90 : 40)); });
}
function homeIn(){ if (still) return; var m = MO(), up = m === "flash" ? 18 : 60; [].slice.call($("mHome").children).forEach(function(e, i){ go(e, [{ opacity:0, translate:"0 " + (m === "glide" ? 24 : up) + "px" }, { opacity:1, translate:"0 0" }], m === "flash" ? 200 : 420, i * 35); }); go($("uiDrive"), [{ opacity:0, translate:(m === "glide" ? 30 : 160) + "px 0" }, { opacity:1, translate:"0 0" }], m === "flash" ? 220 : 480, 120); go(hd, [{ opacity:0, translate:m === "drive" ? "-160px 0" : "0 -40px" }, { opacity:1, translate:"0 0" }], 460, 60); [$("mSet"), $("uiHomeCash")].forEach(function(e, i){ go(e, [{ opacity:0, translate:"0 -40px" }, { opacity:1, translate:"0 0" }], 380, 80 + i * 40); }); if (m === "flash") sweep(1); if (!A) A = { kind:m, dir:1, t:secs(), old:-1, x:0 }; }
function pageIn(o){ if (still) return; var m = MO(); if (o === H){ homeIn(); return; } if (m === "drive") go(o, [{ translate:"100% 0" }, { translate:"0 0" }], 380); else if (m === "glide") go(o, [{ opacity:0, translate:"0 22px" }, { opacity:1, translate:"0 0" }], 320); else { go(o, [{ clipPath:"polygon(-12% 0,-12% 0,-17% 100%,-17% 100%)" }, { clipPath:"polygon(-12% 0,109% 0,104% 100%,-17% 100%)" }], 360, 0, "cubic-bezier(.45,0,.45,1)"); sweep(1); } items(o); }
function pageOut(o){
  if (still) return; var m = MO(), a; o.classList.add("mo-out"); if (o === H) a = go(o, [{ opacity:1, translate:"0 0" }, { opacity:0, translate:m === "drive" ? "-30% 0" : "0 30px" }], 200, 0, "ease-in");
  else if (m === "drive") a = go(o, [{ translate:"0 0" }, { translate:"100% 0" }], 230, 0, "cubic-bezier(.5,0,.9,.5)"); else if (m === "glide") a = go(o, [{ opacity:1, translate:"0 0" }, { opacity:0, translate:"0 16px" }], 180, 0, "ease-out"); else { a = go(o, [{ clipPath:"polygon(-12% 0,109% 0,104% 100%,-17% 100%)" }, { clipPath:"polygon(-12% 0,-12% 0,-17% 100%,-17% 100%)" }], 360, 0, "cubic-bezier(.45,0,.45,1)"); sweep(-1); }
  a.onfinish = a.oncancel = function(){ o.classList.remove("mo-out"); };
}
var SEEN = ["uiHome","uiModes","uiCareer","uiSettings","uiBank","uiPause","uiMyGarage","uiGarage","uiWorkshop","uiStore","uiDealer","uiGas"].map($).filter(Boolean), was = new Map();
/* one look at all pages after each change: opened pages come in, closed ones leave, and a page changing to another only brings the new one in */
function look(){
  var into = [], off = []; SEEN.forEach(function(o){ var on = o.classList.contains("open"); if (was.get(o) === on) return; was.set(o, on); (on ? into : off).push(o); });
  into.forEach(function(o){ o.classList.remove("mo-out"); o.getAnimations().forEach(function(a){ a.cancel(); }); pageIn(o); }); if (!into.length || into[0] === H) off.filter(function(o){ return o !== H || !into.length; }).slice(0, 1).forEach(pageOut);
}
SEEN.forEach(function(o){ was.set(o, o.classList.contains("open")); new MutationObserver(look).observe(o, { attributes:true, attributeFilter:["class"] }); });
document.addEventListener("click", function(e){ var b = e.target.closest("[data-mtab],.g-tabs button,[data-gs]"); if (b && !still) setTimeout(function(){ var o = b.closest(".ui-overlay"); if (o) items(o); }, 0); });
addEventListener("titleout", function(e){ if (body.classList.contains("ui-home") && !(e.detail && e.detail.ms > 400 && window.HOMESCENE && HOMESCENE.enter())) homeIn(); });      /* the title screen's flag starts to cross: move in with it */
fx.demo = function(){ homeIn(); }; fx.arrive = function(wait){ A = { kind:"drive", dir:1, t:secs() + wait, old:-1, x:0 }; };      /* the car storms in and brakes */
  fx.info = function(){ stamp = ""; if (body.dataset.look !== "spec") __ui.sync(); else brandLine(); info(); line(); };
setInterval(function(){ if (body.classList.contains("ui-home")){ H.classList.toggle("solo", mine().length < 2); info(); line2(); fitName(); } }, 400); var lastBody = -1; function line2(){ if (body.dataset.look === "line" && (lastBody !== S.bodyIdx || ln.dataset.k !== mine().join())){ lastBody = S.bodyIdx; line(); } }
})();
