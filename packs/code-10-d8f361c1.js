var TURNTABLE = (function(){
"use strict";
var N = 96, TILT = .13, sets = [];
function get(i, look, L){                                          /* all pictures of one car in one look at one size */
  var a = pxSolidAsk(BODIES[i].style, look.paint, L, Object.assign(LOOKS.opts(look, i), P3D.real(i))), key = a.key + JSON.stringify(look) + JSON.stringify(LOOKS.opts(look, i).brk || 0), s = sets.find(function(q){ return q.key === key; });
  if (s){ sets.splice(sets.indexOf(s), 1); sets.push(s); return s; }
  s = { key:key, brk:LOOKS.opts(look, i).brk, a:a, s:a.s, L:L, hero:a.s.turn || .56, look:look, i:i, pic:[], n:0, at:0 }; sets.push(s); if (sets.length > 9) sets.shift();
  sets.filter(function(q){ return q.n > 1; }).sort(function(a, b){ return b.at - a.at; }).slice(2).forEach(function(q){ q.pic = q.pic[0] ? [q.pic[0]] : []; q.n = q.pic.length; q.job = null; }); return s;
}
function ask(s, n){ return Object.assign({}, s.a.o, { turn:s.hero + n * Math.PI * 2 / N, tilt:TILT, level:0, near:0 }); }
function put(s, n, r){ if (!s.pic[n]){ s.pic[n] = r; s.n++; } return r; }
function now(s, n){ return s.pic[n] || put(s, n, P3.render(s.s, s.a.color, s.L, ask(s, n))); }
function work(s, from, dir, ms, max){                             /* max = how many pictures are enough */
  var end = performance.now() + ms, k, n; s.at = end;
  while (s.n < (max || N) && performance.now() < end){
    if (!s.job){ for (k = 0; k < N; k++){ n = ((from + dir * k) % N + N) % N; if (!s.pic[n]) break; } s.job = { n:n, g:P3.slices(s.s, s.a.color, s.L, ask(s, n)) }; }
    var r = s.job.g.next(); if (r.done){ put(s, s.job.n, r.value); s.job = null; }
  }
}
function draw(c, s, n, cx, gy, o){
  var r = now(s, n), t = s.hero + n * Math.PI * 2 / N, ca = Math.cos(t), sa = Math.sin(t), S3 = s.s, k = r.k, mid = r.at(500, 0, 0), px = Math.round(cx - mid[0]), py = Math.round(gy - mid[1]), bob = Math.round((o.bob || 0) + clamp(s.look.stance || 0, -1, 1) * -s.L * .012);
  var at = function(x, y, z){ var p = r.at(x, y, z); return [px + p[0], py + p[1] + bob]; }, hw = P3.T(S3, "hw", 500) + (S3.wz || 0), front = sa > -.12, back = sa < .12, side = ca >= 0 ? 1 : -1;
  pxPlant(c, s.s, function(X, Y, Z){ var p = at(X, Y, Z); return [p[0], p[1] - bob]; }, 1);
  var tips = p3Tips(S3, s.a.o.kit).map(function(q){ var p = at(q.p[0], q.p[1], q.p[2]), e = at(q.p[0] + q.d[0] * 100, q.p[1] + q.d[1] * 100, q.p[2] + q.d[2] * 100), dx = e[0] - p[0], dy = e[1] - p[1], h = Math.hypot(dx, dy) || 1; return { x:p[0], y:p[1], ux:dx / h, uy:dy / h, far:clamp(h / (100 * k), .45, 1), behind:q.d[2] * ca + q.d[0] * sa < 0 && q.d[1] < .5 }; });
  var fire = function(b){ if (o.flame) tips.forEach(function(q, i){ if (q.behind !== b) return; var f = Math.floor(o.time * 24), len = s.L * (.11 + pxHash(f + i * 7) * .08) * q.far, wd = s.L * .017;
    [["#c8330f", 1, 1.15], ["#ff7a1a", .84, .95], ["#ffc21a", .58, .7], ["#fff3b0", .32, .45]].forEach(function(l){ for (var v = 0; v < len * l[1]; v++){ var z = v / (len * l[1]), h = Math.max(1, Math.round(wd * l[2] * (.7 + 1.3 * z) * Math.sqrt(1 - z) * 2)); c.fillStyle = l[0]; c.fillRect(Math.round(q.x + q.ux * v - h / 2), Math.round(q.y + q.uy * v - h / 2), h, h); } }); }); };
  fire(true); c.drawImage(r.cv, px, py + bob); fire(false);
  if (Math.abs(ca) > .10) S3.ax.forEach(function(ax, i){
    var R = p3R(S3, ax), z = side * (P3.T(S3, "hw", ax) - 8 + (S3.wz || 0) + p3Poke(S3, s.a.o.kit)), m = at(ax, R, z), a = at(ax - R, R, z), b = at(ax + R, R, z), d = at(ax, 0, z), u = at(ax, R * 2, z), q = 2 * R * k, wr = Math.max(2, Math.round(R * k)), art = CAR_ART[BODIES[s.i].style] || {}, O = s.look, own = O.wheel && !art.lifted && !art.cage && !art.box, wk = own ? O.wheel : S3.wheel;
    c.save(); c.translate(m[0], m[1] - bob); c.transform((b[0] - a[0]) / q, (b[1] - a[1]) / q, (d[0] - u[0]) / q, (d[1] - u[1]) / q, 0, 0);
    var dead = s.a.o.flat && (s.a.o.flat.at === "f") === !!i && side > 0 ? s.a.o.flat : 0; PX_BARE = smDead(dead, 0); if (dead) c.translate(0, wr * smDrop(dead, Math.min(.88, (PX_RIMS[wk] || PX_RIMS.five).rr * (O.rimSize || 1)), 0));
    pxDrawWheel(c, 0, 0, wr, dead ? 0 : (o.rot || 0) * .33 / Math.max(.2, R * BODIES[s.i].len / 1000), wk, O.rim || !own && S3.rimCol || (wk === "chrome" ? "#ccd4de" : "#c3ccd6"), O.caliper || S3.caliper || "#b3231b", 0, 0, 1, i, O.rimSize, s.brk); if (S3.pro && wr > 7) pxWheelDepth(c, wr, (PX_RIMS[wk] || PX_RIMS.five).rr * (O.rimSize || 1)); PX_BARE = 0; if (s.a.o.dirt > .1 && !dead){ c.globalAlpha *= s.a.o.dirt * .55; pxDisc(c, 0, 0, Math.round(wr * .96), "#5f4a31"); } c.restore(); });
  var glow = function(p, col, rad){ [1, .62, .3].forEach(function(m){ pxDisc(c, Math.round(p[0]), Math.round(p[1]), Math.max(1, Math.round(rad * k * m)), col); }); }, B = S3.beam, tY = (S3.tail.y0 + S3.tail.y1) / 2, hT = P3.T(S3, "hw", 14);
  if (o.lights){ var lc = O2(s.look.lampCol); if (front) [1, -1].forEach(function(d){ var p = at(B[0], B[1], B[2] * d); glow(p, "rgba(" + lc + ",.26)", 58); glow(p, "rgba(" + lc + ",.95)", 13); }); if (back) [1, -1].forEach(function(d){ var p = at(4, tY, hT * .72 * d); glow(p, s.look.tailCol ? "rgba(" + pxRGB(s.look.tailCol).slice(0, 3).join() + ",.30)" : "rgba(255,48,36,.30)", 34); glow(p, s.look.tailCol || "#ff4a3a", 10); }); }
  var ga = c.globalAlpha; c.globalAlpha = ga * o.blink; if (o.blink) [1, -1].forEach(function(d){ var p = front ? at(1000, B[1] - 14, P3.T(S3, "hw", 996) * .9 * d) : at(0, tY, hT * .86 * d); glow(p, "rgba(255,160,30,.40)", 26); glow(p, "#ffb52e", 11); }); c.globalAlpha = ga;
  return { at:at, tips:tips, k:k, x:px, y:py + bob, pic:r.cv };
}
function O2(col){ return col ? pxRGB(col).slice(0, 3).join() : "255,243,205"; }
return { N:N, TILT:TILT, get:get, now:now, work:work, draw:draw };
})();

var SHOWROOM = (function(){ var H = 278, gy = 215, no = function(){}; return { set:function(w, h){ H = h; gy = Math.round(h * .775); }, back:function(c, t, dt, night){ var w = c.canvas.width; c.fillStyle = night ? "#14161d" : "#3a3f4a"; c.fillRect(0, 0, w, gy - 44); c.fillStyle = night ? "#0c0d12" : "#23262e"; c.fillRect(0, gy - 44, w, H); }, wall:no, strips:no, table:no, sign:no, beams:no, get hz(){ return gy - 44; }, get gy(){ return gy; }, get hd(){ return 92; } }; })();

var EMBLEM = (function(){
"use strict";
var arts = EMBLEMS.art, made = {}, ready = EMBLEMS.ready, badge = function(id, px){ return EMBLEMS.at(id, px); };
var dark = {}; function edge(id, b){ var k = id + b.width; if (dark[k]) return dark[k]; var q = document.createElement("canvas"), c; q.width = q.height = b.width; c = q.getContext("2d"); c.drawImage(b, 0, 0); c.globalCompositeOperation = "source-in"; c.fillStyle = "#59636f"; c.fillRect(0, 0, q.width, q.height); return dark[k] = q; }
function coin(c, id, x, y, D, a){
  var b = badge(id, D < 48 ? 64 : 176); if (!b) return; var w = Math.max(2, Math.abs(Math.cos(a)) * D), e = Math.round(Math.abs(Math.sin(a)) * D * .09), d = Math.sin(a) * Math.cos(a) < 0 ? -1 : 1, i, q = edge(id, b);
  c.save(); c.imageSmoothingEnabled = true; for (i = e; i > 0; i--) c.drawImage(q, x + d * i - w / 2, y - D / 2, w, D); c.drawImage(b, x - w / 2, y - D / 2, w, D);
  var gl = Math.sin(a * 2 + .6); if (gl > .9){ c.globalAlpha = (gl - .9) * 3; c.globalCompositeOperation = "lighter"; c.drawImage(b, x - w / 2, y - D / 2, w, D); } c.restore();
}
function strip(id, h){
  var k = id + "/" + h; if (made[k]) return made[k]; if (!ready(id)) return null; var col = pxRGB(BRANDS[id].col), D = Math.round(h * .74), cv = document.createElement("canvas"), c = cv.getContext("2d"), font = "italic 800 " + Math.round(h * .62) + "px " + (getComputedStyle(document.documentElement).getPropertyValue("--head") || "sans-serif"), words = BRANDS[id].name.toUpperCase(), x, y;
  c.font = font; c.letterSpacing = "2px"; var tw = Math.ceil(c.measureText(words).width), w = tw + D + 52; cv.width = w; cv.height = h; var mix = function(f, a){ return "rgba(" + [col[0] * f, col[1] * f, col[2] * f].map(Math.round).join() + "," + a + ")"; };
  c.fillStyle = "#0a0c12"; c.fillRect(0, 0, w, h); var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, mix(.24, 1)); g.addColorStop(1, mix(.78, 1)); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.drawImage(arts[id], 14, (h - D) / 2, D, D); c.font = font; c.letterSpacing = "2px"; c.textBaseline = "middle"; c.fillStyle = "rgba(255,255,255,.90)"; c.fillText(words, D + 30, h / 2 + 2);
  c.fillStyle = "rgba(4,6,10,.28)"; for (y = 2; y < h; y += 3) c.fillRect(0, y, w, 1); for (x = 2; x < w; x += 3) c.fillRect(x, 0, 1, h); if (document.fonts.check('800 25px "Barlow Race"')) made[k] = cv; return cv;
}
return { ready:ready, badge:badge, coin:coin, strip:strip };
})();

window.DEALER = (function(){
"use strict";
var $ = function(id){ return document.getElementById(id); }, U = window.__ui, mk = function(cls, html, fn){ var b = document.createElement("button"); b.className = cls; b.innerHTML = html; b.addEventListener("click", fn); return b; };
var sel = 0, kind = "all", brand = "", paint = "", trade = false, night = false, lights = false, list = [], thumbs = [], seen = null;
var set = null, pos = 0, dir = 1, hold = 0, wheel = 0, drag = null, signAt = 0, signOf = "", party = null, puffs = [], raf = 0, last = 0, slow = 0, frames = 0;
var mv = null, gone = [], X = 0, GAP = .80, beside = {}, swap = null, fade = null, turned = 0, tabR = 0, scr = null, nums = [];
var mark = -9, markWas = "", tint = [255, 210, 31], lit = 0, run = 1, glint = 9, say = 0, saidAt = -9e9, headSpin = 1, headAt = 0, sparks = [];
function snd(name, o){ return !!(window.uiSnd && uiSnd(name, o)); }
function announce(){ clearTimeout(say); say = setTimeout(function(){ if (isOpen() && performance.now() - saidAt > 1800){ saidAt = performance.now(); snd("brand", { ms:700 }); } }, 420); }
var calm = window.matchMedia ? matchMedia("(prefers-reduced-motion:reduce)") : { matches:false };
function out(p, k){ return 1 - Math.pow(1 - clamp(p, 0, 1), k); }
var KINDS = [["all","All"],["cash","I can buy"],["owned","Mine"],["Starter","Starter"],["Family","Family"],["Work","Work"],["Sport","Sport"],["Special","Special"],["Exotic","Exotic"]];
var isOpen = function(){ return $("uiDealer").classList.contains("open"); }, B = function(){ return BODIES[sel]; };
var engine = function(b){ return ENGINES.find(function(e){ return e.id === b.sig; }) || eng(); };
var tradeOf = function(){ var m = CARLOT.mine(); return m !== sel ? CARLOT.worth(m) : 0; };
function look(i){ if (i === undefined) i = sel; if (bodyOwned(i)) return i === S.bodyIdx ? S.look : LOOKS.lookOf(i); return Object.assign(LOOKS.stock(i), paint && i === sel ? { paint:paint } : {}); }

function match(i){ var b = BODIES[i]; return (!brand || b.brand === brand) && (kind === "all" || (kind === "owned" ? bodyOwned(i) : kind === "cash" ? !bodyOwned(i) && b.price <= S.money : b.tier === kind)); }
function filters(){
  if (!$("dKinds").firstChild){
    KINDS.forEach(function(k){ var b = mk("d-b", k[1], function(){ kind = k[0]; filters(); strip(true); }); b.dataset.kind = k[0]; $("dKinds").appendChild(b); });
    Object.keys(BRANDS).forEach(function(id){ var b = mk("d-b", brandLogo(id, 28), function(){ brand = brand === id ? "" : id; filters(); strip(true); }); b.dataset.brand = id; b.setAttribute("aria-label", BRANDS[id].name); $("dBrands").appendChild(b); });
  }
  [].forEach.call($("dKinds").children, function(b){ b.setAttribute("aria-pressed", String(kind === b.dataset.kind)); }); [].forEach.call($("dBrands").children, function(b){ b.setAttribute("aria-pressed", String(brand === b.dataset.brand)); });
}
function state(i){ return i === S.bodyIdx && bodyOwned(i) ? "Driving now" : bodyOwned(i) ? "Yours" : fmtMoney(BODIES[i].price); }
function strip(jump){
  list = BODIES.map(function(_, i){ return i; }).filter(match).sort(function(a, b){ return BODIES[a].price - BODIES[b].price || a - b; });
  var el = $("dStrip"), at = el.scrollLeft; el.innerHTML = ""; thumbs = []; if (seen) seen.disconnect(); seen = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting && !e.target.done && thumbs.indexOf(e.target) < 0) thumbs.push(e.target); }); }, { root:el, rootMargin:"0px 260px" });
  list.forEach(function(i){ var b = mk("d-car", '<canvas width="110" height="46"></canvas><b></b><span></span>' + brandLogo(BODIES[i].brand, 20), function(){ pick(i); }); b.dataset.car = i; b.setAttribute("role", "option"); b.children[1].textContent = BODIES[i].name; b.children[2].textContent = state(i); b.setAttribute("aria-selected", String(i === sel)); el.appendChild(b); seen.observe(b); });
  if (!list.length){ el.innerHTML = '<p id="dNone">' + (kind === "cash" ? "Nothing here fits your cash yet. Drive and win races to earn more." : "No cars like that here.") + "</p>"; return; }
  var m = document.createElement("i"); m.id = "dMark"; m.style.transition = "none"; el.appendChild(m);
  if (jump && list.indexOf(sel) < 0) pick(list[0]); else { el.scrollLeft = at; show(!jump); sides(); } if (jump) enter([].filter.call(el.querySelectorAll(".d-car"), function(b){ return b.offsetLeft + 112 > el.scrollLeft; }).slice(0, 8), 1); m.offsetWidth; m.style.transition = "";
}
function show(still){
  var el = $("dStrip"), on = el.querySelector('[data-car="' + sel + '"]'), m = $("dMark"); if (m) m.style.display = on ? "" : "none"; if (!on) return; if (m) m.style.transform = "translateX(" + on.offsetLeft + "px)";
  var to = clamp(on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, 0, el.scrollWidth - el.clientWidth); if (still || calm.matches){ scr = null; el.scrollLeft = to; } else scr = { a:el.scrollLeft, b:to, t:0 };
}
$("dStrip").addEventListener("pointerdown", function(){ scr = null; }); $("dStrip").addEventListener("wheel", function(){ scr = null; }, { passive:true });
function enter(els, d){
  if (calm.matches) return; [].forEach.call(els, function(e, i){ if (!e.animate) return; if (e._in) e._in.cancel();
    e._in = e.animate([{ opacity:0, transform:"translateX(" + 26 * d + "px)" }, { opacity:1, transform:"none" }], { duration:380, delay:Math.min(i, 8) * 25, easing:"cubic-bezier(.22,1,.36,1)", fill:"backwards" }); });
}
function count(e, a, b, f){ nums = nums.filter(function(q){ return q.e !== e; }); if (calm.matches || a === b || !raf){ e.textContent = f(b); return; } nums.push({ e:e, a:a, b:b, f:f, t:0 }); }
function thumb(b, rot, bob){
  var c = b.firstChild.getContext("2d"), i = +b.dataset.car, L = i === sel ? look() : bodyOwned(i) ? LOOKS.lookOf(i) : LOOKS.stock(i), o = LOOKS.opts(L, i), f = pxSolidFit(BODIES[i].style, o, 102, 36); c.clearRect(0, 0, 110, 46);
  pxCar(c, Math.round(55 + f.off), 41, Math.round(f.L), BODIES[i].style, L.paint, Object.assign(o, P3D.real(i), { wheelRot:rot || .6, time:1, lenM:BODIES[i].len, bounce:bob || 0 })); b.done = true;
}

function pick(i, still, d){
  if (i === sel && set && !still) return; var from = set, a = list.indexOf(sel), z = list.indexOf(i), glide = !still && set && !calm.matches; if (!d) d = z < a ? -1 : 1; var far = a < 0 || z < 0 || Math.abs(z - a) > 1 && Math.abs(z - a) < list.length - 1 ? 2 : 1, q = { set:from, p:pos, slot:0 };
  sel = i; paint = ""; trade = false; swap = null; shutAsk();
  if (BODIES[i].brand !== signOf){ signAt = mark = performance.now() / 1000; markWas = signOf; headSpin = 0; if (!still) announce(); } signOf = BODIES[i].brand; run = 0; glint = still ? .4 : -.3; party = null; $("dBig").className = ""; S.hearRevAt = 0; build(); mv = null;
  if (!glide){ gone = []; X = 0; }
  else { gone.push(q); gone.forEach(function(g){ g.slot -= d * far; }); gone = gone.filter(function(g){ return Math.abs(g.slot) < 4; }); X = clamp(X + d * far, -2.4, 2.4); mv = { t:0, a:X }; }
  pos = 0; dir = 1; hold = still ? .6 : 1;
  document.querySelectorAll(".d-car").forEach(function(b){ var was = b.getAttribute("aria-selected") === "true", on = +b.dataset.car === sel; b.setAttribute("aria-selected", String(on)); if (was && !on) b.done = false, thumbs.push(b); }); show(still); sides(); info(!still); if (still) return;
  enter([$("dLogo"), $("dHead").children[1], $("dPrice"), $("dTrait"), $("dFacts"), $("dVers")].filter(function(e){ return e.style.display !== "none"; }), d);
}
function size(i){ if (i === undefined) i = sel; var b = BODIES[i], o = LOOKS.opts(look(i), i), w = $("dCanvas").width, room = SHOWROOM.room || SHOWROOM.gy - SHOWROOM.hd + 6; var q = pxSolidBox(b.style, o); return Math.max(60, Math.floor(Math.min(w * .74, room / (q.h * 1.06)) / 2) * 2); }
function build(){ if (!isOpen() || !SHOWROOM.gy) return; var s = TURNTABLE.get(sel, look(), size()); if (s !== set) set = s; }
function sides(){ beside = {}; var n = list.length, at = list.indexOf(sel); if (!isOpen() || !set || n < 2 || at < 0) return; [1, -1].forEach(function(d){ var i = list[(at + d + n) % n]; beside[d] = TURNTABLE.get(i, look(i), size(i)); }); }
var bars = {}, shown = { price:0, cash:0 };
function bar(label, unit, val, was, top, low, txt){                         /* low = a smaller number is better */
  var f = function(v){ return clamp(low ? 1.06 - v / top : v / top, .04, 1) * 100; }, d = val - was, same = Math.abs(d) < (top > 50 ? .5 : .005) || sel === CARLOT.mine();
  var was0 = bars[label] || 0; bars[label] = f(val);
  return '<div class="d-st"><span>' + label + '</span><i><u style="width:' + was0 + '%" data-w="' + f(val) + '"></u><s style="left:' + f(was) + '%"></s></i><em>' + txt(val) + unit + (same ? "" : ' <small class="' + ((d > 0) !== !!low ? "up" : "dn") + '">' + (d > 0 ? "+" : "−") + txt(Math.abs(d)) + "</small>") + "</em></div>";
}
function info(run){
  var b = B(), mine = CARLOT.mine(), m = BODIES[mine], e = engine(b), own = bodyOwned(sel), n0 = function(v){ return Math.round(v).toLocaleString(); }, n100 = function(v){ return String(Math.round(v * 100)); }, k = BRANDS[b.brand];
  count($("dCash"), shown.cash, S.money, fmtMoney); shown.cash = S.money; $("dHead").style.setProperty("--bc", k ? k.col : "#ffd21f"); $("dMarkBig").innerHTML = brandLogo(b.brand, 120); $("dName").textContent = b.name; $("dBrand").textContent = k ? b.year + " " + k.name + ", " + k.from + (b.kind ? " · " + b.kind : "") : b.year + " · " + b.tier;
  if (own || !run) count($("dPrice"), 0, 0, function(){ return own ? state(sel) : fmtMoney(b.price); }); else count($("dPrice"), shown.price, b.price, fmtMoney); shown.price = own ? 0 : b.price; $("dTrait").textContent = b.trait + ". " + (k && !onBike(sel) ? k.line : "");
  var in1 = own && (sel === S.bodyIdx ? eng().id : (S.carTune && S.carTune[sel] || {}).eng); $("dEng").replaceChildren(own ? ENGINE_INFO.button(in1 || e.id, "", sel) : ENGINE_INFO.button(e.id)); $("dFacts").textContent = [onBike(sel) ? "" : b.drive.toUpperCase(), b.sig === "ev" ? "One speed" : window.__box ? (window.BOXES ? BOXES.name(sel, b.sig, __box.stock(sel)) : __box.stock(sel) === "auto" ? "Automatic" : "Manual") : "", carHasAids(sel) ? "" : "No ABS or traction control"].filter(Boolean).join(" · ");
  if ($("dClosely")) $("dClosely").classList.toggle("bike", onBike(sel));
  var fam = BODIES.map(function(_, i){ return i; }).filter(function(i){ return (BODIES[i].like || BODIES[i].style) === (b.like || b.style) && (!b.bike || BODIES[i].brand === b.brand); }), v = $("dVers"); v.innerHTML = ""; v.style.display = fam.length > 1 ? "" : "none"; fam.forEach(function(i){ var q = mk("d-b", BODIES[i].kind || "Original", function(){ if (list.indexOf(i) < 0){ kind = "all"; brand = ""; filters(); strip(); } pick(i); }); q.dataset.ver = i; q.setAttribute("aria-pressed", String(i === sel)); v.appendChild(q); });
  $("dPaintBox").style.display = own ? "none" : ""; var P = $("dPaint"), now = look().paint; P.innerHTML = ""; if (!own) (LOOKS.COLOURS.indexOf(LOOKS.stock(sel).paint) < 0 ? [LOOKS.stock(sel).paint] : []).concat(LOOKS.COLOURS).forEach(function(h){ var q = mk("", "", function(){ var old = set; paint = h; build(); if (old && old !== set && !mv && !calm.matches) { swap = { set:old, t:0, col:pxRGB(h).slice(0, 3).join() }; snd("spray", { ms:420 }); } P.querySelectorAll("button").forEach(function(z){ z.setAttribute("aria-pressed", String(z === q)); }); }); q.style.background = h; q.setAttribute("aria-label", "Color " + h); q.setAttribute("aria-pressed", String(h === now)); P.appendChild(q); });
  $("dVs").textContent = sel === mine ? "The one you drive" : "White line: your " + m.name;
  $("dStats").innerHTML = bar("Power", " hp", __tune.carHp(sel), __tune.carHp(mine), 1100, 0, n0) + bar("Weight", S.units === "kmh" ? " kg" : " lb", b.massKg - (b.bike ? RIDER_KG : 0), m.massKg - (m.bike ? RIDER_KG : 0), 3600, 1, function(v){ return kgText(Math.round(v), 1); }) + bar("Grip", "", b.grip, m.grip, 1.4, 0, n100) + bar("Brakes", "", b.brake, m.brake, 1.55, 0, n100) + bar("Steering", " s", b.lane, m.lane, 1.7, 1, function(v){ return v.toFixed(2); });
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ $("dStats").querySelectorAll("u").forEach(function(u){ u.style.width = u.dataset.w + "%"; }); }); });
  var s = $("dSell"); s.style.display = own && b.price > 0 ? "" : "none"; s.disabled = !CARLOT.canSell(sel); s.textContent = s.disabled ? "You can't sell your only car" : "Sell it for " + fmtMoney(CARLOT.worth(sel)); $("dTest").style.display = own ? "none" : ""; pay();
}
function pay(){
  var b = B(), y = $("dBuy"), own = bodyOwned(sel), short = b.price - S.money; y.classList.toggle("no", !own && short > tradeOf());
  y.innerHTML = own ? (sel === S.bodyIdx ? "Drive it" : "Get in and drive") : short <= 0 ? "Buy it" : short <= tradeOf() ? "Buy with trade-in" : "Not yet<small>" + fmtMoney(short) + " more</small>"; if (!own && short <= 0) y.insertAdjacentHTML("beforeend", "<small>" + fmtMoney(b.price) + "</small>");
}

function shutAsk(){ $("dAsk").className = ""; }
var paper = null; function signed(fn){ return function(){ if (window.DEAL_ROOM) DEAL_ROOM.sign(fn); else fn(); }; }
function comes(){ var b = B(), D = window.DEAL_ROOM; return !D ? null : trade ? ["Your trade-in", D.state(CARLOT.mine()), "We take it as it is.|" + fmtMoney(tradeOf()) + " off the price."] : ["Comes with it", [["Tank", "full", 2], ["Keys", "two", 2], ["Tires", "new", 2], ["Paint", "free", 2], ["Service book", "empty", 2]], "Drive carefully! Vera"]; }
function ask(title, rows, yes, fn, extra){
  var a = $("dAsk"); a.innerHTML = '<h3 id="dAskT"></h3>'; a.firstChild.textContent = title; rows.forEach(function(r){ var l = document.createElement("div"); l.className = "d-line"; l.innerHTML = "<span></span><b></b>"; l.firstChild.textContent = r[0]; l.lastChild.textContent = r[1]; a.appendChild(l); }); if (extra) a.appendChild(extra);
  var two = document.createElement("div"); two.className = "d-two"; var no = mk("d-b", "Not now", shutAsk), ok = mk("d-b", yes || "", fn); no.id = "dAskNo"; ok.id = "dAskYes"; ok.disabled = !yes; two.appendChild(no); two.appendChild(ok); a.appendChild(two); a.className = "on"; if (window.DEAL_ROOM && paper){ DEAL_ROOM.papers(Object.assign({ car:sel, rows:rows }, paper)); paper = null; }
}
function askBuy(){
  var b = B(), mine = CARLOT.mine(), t = tradeOf(), rows = [[b.name, fmtMoney(b.price)]], x = null; if (S.money < b.price) trade = true;
  if (trade) rows.push(["Your " + BODIES[mine].name, "−" + fmtMoney(t)]); rows.push(["Cash after", fmtMoney(S.money + (trade ? t : 0) - b.price)]);
  if (t){ x = mk("d-b", "Trade in my " + BODIES[mine].name + "<small>" + (trade ? "Yes, it goes to the dealer" : "No, I keep it") + "</small>", function(){ trade = !trade; askBuy(); }); x.id = "dTrade"; x.setAttribute("aria-pressed", String(trade)); x.disabled = S.money < b.price; }
  paper = { side:comes() }; ask(S.money < b.price ? "Buy it and trade in your car?" : "Buy this car?", rows, trade ? "Trade and sign" : "Sign and buy", signed(buy), x);
}
function buy(){
  var l = look(), m = trade ? CARLOT.mine() : -1; if (!CARLOT.buy(sel, l, m)) return; shutAsk(); if (!snd("sold", { ms:2500 }) && window.sfx) sfx("buy"); var t = performance.now() / 1000; trade = false; paint = "";
  party = { t:t, bits:[] }; for (var i = 0; i < 90; i++) party.bits.push([pxHash(i), pxHash(i + 200), pxHash(i + 400)]); signAt = t; hold = 2.5; pos = 0; $("dBig").innerHTML = brandLogo(B().brand, 52) + "It's yours!<small></small>"; $("dBig").lastChild.textContent = B().name; $("dBig").className = "on"; if (window.DEAL_ROOM) DEAL_ROOM.say(["Congratulations! Here are your keys.", "It suits you. Drive safely!", "A fine choice. See you at the first service!"][sel % 3], true); setTimeout(function(){ if (party && party.t === t) $("dBig").className = ""; }, 3200); strip(); info(); build();
}
function askSell(){ var v = CARLOT.worth(sel); paper = { sell:1, side:window.DEAL_ROOM ? ["What we found", DEAL_ROOM.state(sel), "The price stays the same|whatever we find."] : null }; ask("Sell your " + B().name + "?", [["You get", fmtMoney(v)], ["Cash after", fmtMoney(S.money + v)]], "Sign and sell", signed(function(){ if (!CARLOT.sell(sel)) return; shutAsk(); if (window.sfx) sfx("buy"); strip(true); build(); info(); if (window.DEAL_ROOM) DEAL_ROOM.say("Thank you. I will find it a good home.", true); })); }
function go(i){ equipBody(i, true); close(); U.start(true); }
function test(){ var i = sel, l = look(); if (!CARLOT.test(i, l, function(){ if (document.body.classList.contains("ui-home")) return; U.home(); open(i); if (window.DEAL_ROOM) DEAL_ROOM.say("So? Like it? It can be yours.", true); })) return; close(true); U.start(true); S.testDriveUntil = performance.now() + 30000; }
$("dBuy").addEventListener("click", function(){ if (bodyOwned(sel)) go(sel); else if (S.money + tradeOf() >= B().price) askBuy(); else paper = { quote:1, side:["Three ways there", [["Races", "win the prize", 2], ["Jobs", "paid each trip", 2], ["Your cars", "sell one", 2]], "It will be here.|Vera"] }, ask("Not enough cash yet", [[B().name, fmtMoney(B().price)], ["You have", fmtMoney(S.money)], ["With your car traded in", fmtMoney(S.money + tradeOf())]], "", null); });
$("dSell").addEventListener("click", askSell); $("dTest").addEventListener("click", test); $("dHear").addEventListener("click", function(){ CARLOT.hear(sel); });
$("dClose").addEventListener("click", function(){ close(); });
function step(d){ if (list.length) pick(list[(Math.max(0, list.indexOf(sel)) + d + list.length) % list.length], false, d); }
$("dPrev").addEventListener("click", function(){ step(-1); }); $("dNext").addEventListener("click", function(){ step(1); });
$("dLights").addEventListener("click", function(){ lights = !lights; this.setAttribute("aria-pressed", String(lights)); }); $("dNight").addEventListener("click", function(){ var c = $("dCanvas"); if (!calm.matches && c.width){ snd("neon"); fade = { cv:document.createElement("canvas"), t:0 }; fade.cv.width = c.width; fade.cv.height = c.height; fade.cv.getContext("2d").drawImage(c, 0, 0); } night = !night; this.setAttribute("aria-pressed", String(night)); });
var st = $("dStage"), hintAt = 0, hint = function(){ clearTimeout(hintAt); hintAt = setTimeout(function(){ $("dHint").style.opacity = 0; }, 4500); $("dHint").textContent = "Swipe for the next car. Drag the turntable to turn it."; $("dHint").style.opacity = 1; };
function spot(e){ var r = st.getBoundingClientRect(); return document.body.classList.contains("rot") ? [e.clientY - r.top, r.right - e.clientX] : [e.clientX - r.left, e.clientY - r.top]; }
st.addEventListener("pointerdown", function(e){ if (e.target.closest("button")) return; var q = spot(e), low = q[1] > (SHOWROOM.gy - 12) * st.clientWidth / $("dCanvas").width; drag = { id:e.pointerId, x:q[0], p:pos, X:X, row:!low, v:0, t:performance.now(), l:q[0] }; if (drag.row){ mv = null; if (list.length < 2) drag.X = 0; } try{ st.setPointerCapture(e.pointerId); }catch(x){} });
st.addEventListener("pointermove", function(e){
  if (!drag || e.pointerId !== drag.id) return; var x = spot(e)[0], d = x - drag.x, was = pos, t = performance.now(); if (Math.abs(d) > 8) $("dHint").style.opacity = 0;
  if (drag.row){ if (t > drag.t){ drag.v += ((x - drag.l) / (t - drag.t) - drag.v) * .5; drag.t = t; drag.l = x; } X = clamp(drag.X + d / st.clientWidth / GAP, -1.05, 1.05) * (list.length < 2 ? .2 : 1); return; }
  pos = drag.p + d / st.clientWidth * TURNTABLE.N * .75; if (pos !== was) dir = pos > was ? 1 : -1; });
["pointerup","pointercancel"].forEach(function(n){ st.addEventListener(n, function(e){
  if (!drag || e.pointerId !== drag.id) return; var g = drag; drag = null; hold = .5; if (!g.row) return; var v = performance.now() - g.t > 90 ? 0 : g.v, d = list.length < 2 || n === "pointercancel" ? 0 : Math.abs(v) > .35 ? -Math.sign(v) : Math.abs(X) > .3 ? -Math.sign(X) : 0;
  if (d){ step(d); if (window.uiSnd) uiSnd("flip", { dir:d, ms:380, motion:"glide" }); } else if (X) mv = { t:0, a:X };
}); });

var carCv = document.createElement("canvas");
function smoke(c, behind){ puffs.forEach(function(p){ if (p.b === behind) pxDisc(c, Math.round(p.x), Math.round(p.y), 2 + Math.round(p.t * 7), "rgba(" + (p.c || "190,196,206") + "," + (.26 * (1 - p.t / 1.1)).toFixed(2) + ")"); }); }
function frame(now){
  raf = isOpen() ? requestAnimationFrame(frame) : 0; if (!raf) return; var t = (now || performance.now()) / 1000, dt = clamp(t - last, 0, .05), N = TURNTABLE.N; last = t; if (document.getElementById("uiUpClose") && document.getElementById("uiUpClose").classList.contains("open")) return;      /* you walk round the car now, 99u5 */
  var cv = $("dCanvas"), cw = cv.clientWidth, ch = cv.clientHeight; if (!cw) return; var px = Math.max(1, cw / 440), w = Math.round(cw / px), h = Math.round(ch / px), c = cv.getContext("2d"); if (cv.width !== w || cv.height !== h){ cv.width = carCv.width = w; cv.height = carCv.height = h; set = null; } SHOWROOM.set(w, h, night); if (!set){ build(); sides(); }
  c.imageSmoothingEnabled = false; var b = B(), gy = SHOWROOM.gy, k = BRANDS[b.brand] || { name:"Loud Pedal", col:"#ffd21f" }, hear = S.hearRevAt && S.hearBodyIdx === sel ? (performance.now() - S.hearRevAt) / 1000 : 0;
  var pull = drag && drag.row, m2 = w / (set.L / b.len) / .33, X1 = X, free = false, wasPos = pos, home = function(q, f){ var d = q.p; d -= N * Math.round(d / N); var np = q.p - d * Math.min(1, dt * f), n = ((Math.round(np) % N) + N) % N; if (q.set.pic[n]) q.p = np; };
  if (mv){ mv.t += dt; X = mv.a * (1 - out(mv.t / .38, 5)); if (mv.t >= .38){ X = 0; mv = null; gone = []; } }
  wheel += (X - X1) * GAP * m2; gone.forEach(function(q){ home(q, 10); });
  if (pull){ var cur = { set:set, p:pos }; home(cur, 8); pos = cur.p; }
  free = !mv && !X && !pull;
  if (!free) ;
  else if (!drag){ if (hold > 0) hold -= dt; else { var nx = pos + dir * dt * N / 10, n = ((Math.round(nx) % N) + N) % N; if (set.pic[n]) pos = nx; } }
  turned += pos - wasPos; if (drag && !pull) turned = pos; var want = ((Math.round(pos) % N) + N) % N; if (drag && !set.pic[want]) TURNTABLE.now(set, want);
  slow += ((dt > .024 ? 1 : 0) - slow) * .1; var ms = mv || pull ? 3 : slow > .5 ? 5 : 8, near = [beside[1], beside[-1]].find(function(q){ return q && !q.pic[0]; }); if (near && set.pic[want]) TURNTABLE.work(near, 0, 1, ms, 1); else TURNTABLE.work(set, want, dir, ms);
  if (thumbs.length && !mv){ var q = thumbs.shift(); if (q.isConnected) thumb(q); }
  var sold = party && t - party.t < 6, aim = pxRGB(sold && Math.floor(t * 5) % 2 ? "#ffd21f" : k.col); tint = tint.map(function(v, i){ return v + (aim[i] - v) * Math.min(1, dt * 9); }); var col = "#" + tint.map(function(v){ return (256 + Math.round(clamp(v, 0, 255))).toString(16).slice(1); }).join(""); run = Math.min(1, run + dt * 1.7); if (sold && run >= 1) run = 0; if (!mv && !pull) glint += dt; lit += dt;
  SHOWROOM.back(c, t, dt, night); SHOWROOM.wall(c, b.brand, markWas, calm.matches ? 1 : out((t - mark) / .45, 4), t, night, col); SHOWROOM.strips(c, col, calm.matches ? 1 : run, t, night);
  var sx = SHOWROOM.sign(c, sold ? "SOLD!" : k.name.toUpperCase(), sold ? "#ff3b30" : k.col, t - signAt, sold), ma = t - mark, sy = SHOWROOM.hd - 16;
  if (BRANDS[b.brand]){ var gx = w / 2, gyy = (SHOWROOM.hd + SHOWROOM.hz) / 2 - 8, big = Math.max(8, Math.min(96, SHOWROOM.hz - SHOWROOM.hd)), f1 = out(ma / .45, 3), f2 = calm.matches ? 1 : 1 - Math.pow(1 - clamp((ma - .62) / .36, 0, 1), 3);
    if (ma >= .45 && ma - dt < .45 && !calm.matches) for (var si = 0; si < 22; si++) sparks.push({ x:gx, y:gyy, vx:Math.cos(si * .2856) * (60 + pxHash(si) * 90), vy:Math.sin(si * .2856) * (50 + pxHash(si + 40) * 70), t:0, g:60, c:si % 3 ? col : "#ffffff" });
    if (ma >= .45 && ma < .85 && !calm.matches){ var rr = (ma - .45) / .4; c.globalAlpha = 1 - rr; c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(gx, gyy, big * (.5 + rr * .8), 0, 7); c.stroke(); c.globalAlpha = 1; }
    if (!sold || f2 < 1) EMBLEM.coin(c, b.brand, gx + (sx - gx) * f2, gyy + (sy - gyy) * f2, f2 >= 1 ? 36 : (f1 * big) * (1 - f2) + 36 * f2, f2 >= 1 ? Math.sin(t * 1.1) * .75 : (1 - f1) * 7 + f2 * Math.PI * 2); }
  var tr = Math.min(w * .47, set.L * .62); tabR = tabR ? tabR + (tr - tabR) * Math.min(1, dt * 12) : tr; SHOWROOM.table(c, turned * Math.PI * 2 / N, tabR, col, t, night); if (window.uiLoop && Math.abs(pos - wasPos) > .001 && Math.abs(pos - wasPos) < 4) uiLoop("table", drag ? .7 : .4); SHOWROOM.beams(c, t, night);
  var full = hear && HEAR.share > .55, rev = full || hear && HEAR.thr > 0, pop = 0;
  var bob = rev ? Math.round(Math.sin(t * 60) * .8) : hear ? Math.round(Math.sin(t * 34) * .55) : 0, o = { time:t, bob:bob, rot:wheel, lights:lights || night || !!(party && t - party.t < 4), blink:party && t - party.t < 3 ? BLINK.lv(BODIES[sel].style, t - party.t) : 0, flame:pop > .3 && Math.floor(t * 9) % 3 === 0 };
  var fast = clamp(Math.abs(X - X1) / Math.max(dt, .008) * .22, 0, 1); if (fast > .08 && !calm.matches){ c.save(); c.globalCompositeOperation = "lighter"; for (var li = 0; li < 14; li++){ var ll = w * (.18 + pxHash(li + 5) * .3) * fast, lx = ((pxHash(li) * w * 1.6 + X * w * (1.2 + pxHash(li + 9))) % (w * 1.6) + w * 1.6) % (w * 1.6) - w * .3; c.fillStyle = li % 3 ? "rgba(" + tint.map(Math.round).join() + "," + (.5 * fast).toFixed(2) + ")" : "rgba(255,255,255," + (.4 * fast).toFixed(2) + ")"; c.fillRect(Math.round(lx), Math.round(SHOWROOM.hd + 14 + pxHash(li + 20) * (gy - SHOWROOM.hd)), Math.round(ll), li % 4 ? 1 : 2); } c.restore(); }
  var at = function(k){ return w / 2 + k * GAP * w; }, dim = function(r, s, k){ if (k < .02) return; if (!s.dark){ var q = document.createElement("canvas"); q.width = r.pic.width; q.height = r.pic.height; var g = q.getContext("2d"); g.drawImage(r.pic, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#0b0e15"; g.fillRect(0, 0, q.width, q.height); s.dark = q; } c.globalAlpha = Math.min(1, k) * .5; c.drawImage(s.dark, r.x, r.y); c.globalAlpha = 1; };
  [-1, 1].forEach(function(d){ var q = beside[d], k = d + X; if (!q || !q.pic[0] || Math.abs(k) > 1.3 || gone.some(function(g){ return g.slot === d; })) return; dim(TURNTABLE.draw(c, q, 0, at(k), gy - Math.round(7 * Math.min(1, Math.abs(k))), { time:t, rot:wheel, lights:night }), q, Math.abs(k)); });
  gone.forEach(function(q){ var k = q.slot + X; if (Math.abs(k) > 1.3) return; var r = TURNTABLE.draw(c, q.set, ((Math.round(q.p) % N) + N) % N, at(k), gy - Math.round(7 * Math.min(1, Math.abs(k))), { time:t, rot:wheel, lights:night }); if (Math.round(q.p) % N === 0) dim(r, q.set, Math.abs(k)); });
  var x = carCv.getContext("2d"); x.imageSmoothingEnabled = false; x.clearRect(0, 0, w, h); var r, part = function(edge, first, fn){ x.save(); x.beginPath(); var a = edge + h * .07, z = edge - h * .07, far = first ? -w : w * 2; x.moveTo(far, 0); x.lineTo(a, 0); x.lineTo(z, h); x.lineTo(far, h); x.closePath(); x.clip(); var q = fn(); x.restore(); return q; };
  var cx = at(X), cy = gy - Math.round(7 * Math.min(1, Math.abs(X))), me = function(){ return TURNTABLE.draw(x, set, want, cx, cy, o); }, edge = 0;
  if (swap){ swap.t += dt; edge = w / 2 - set.L * .62 + set.L * 1.24 * out(swap.t / .42, 2); TURNTABLE.now(swap.set, want); part(edge, false, function(){ return TURNTABLE.draw(x, swap.set, want, cx, cy, o); }); r = part(edge, true, me); x.save(); x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(255,255,255,.75)"; for (var yy = 0; yy < h; yy += 2) x.fillRect(Math.round(edge + h * .07 - yy * .14) - 3, yy, 5, 2); x.restore(); for (var mi = 0; mi < 3; mi++) puffs.push({ b:false, x:edge + (pxHash(t * 91 + mi) - .5) * 14, y:gy - pxHash(t * 57 + mi) * set.L * .32, vx:30, vy:-6, t:.25, c:swap.col }); if (swap.t > .42) swap = null; }
  else r = me();
  puffs = puffs.filter(function(p){ p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .97; p.vy -= 12 * dt; return p.t < 1.1; }); smoke(c, true);
  if (glint > 6) glint = 0; var gl = glint / .9; if (gl >= 0 && gl < 1 && free && !swap){ x.save(); x.globalCompositeOperation = "source-atop"; for (var i = 0; i < h; i += 2){ x.fillStyle = "rgba(255,255,255,.17)"; x.fillRect(Math.round(-60 + gl * (w + 160) - i * .45), i, 26, 2); x.fillRect(Math.round(-22 + gl * (w + 160) - i * .45), i, 7, 2); } x.restore(); }
  c.drawImage(carCv, 0, 0);
  var sp = (glint - .45) / .5; if (sp > 0 && sp < 1 && free && Math.sin(set.hero + want * Math.PI * 2 / N) > 0 && set.s.beam){ var hb = set.s.beam, hp = r.at(hb[0], hb[1], hb[2]), hr = Math.round(Math.sin(sp * Math.PI) * 11); c.fillStyle = "rgba(255,255,255,.95)"; for (var ri = 0; ri <= hr; ri++){ var rt = ri < hr * .35 ? 1 : 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function(d){ c.fillRect(Math.round(hp[0] + d[0] * ri) - rt * Math.abs(d[1]), Math.round(hp[1] + d[1] * ri) - rt * Math.abs(d[0]), 1 + 2 * rt * Math.abs(d[1]), 1 + 2 * rt * Math.abs(d[0])); }); } }
  smoke(c, false);
  if (party && t - party.t < 2.6 && !calm.matches) [-1, 1].forEach(function(d){ for (var fi = 0; fi < 3; fi++) sparks.push({ x:w / 2 + d * tabR * .97, y:gy + 2, vx:(Math.random() - .5) * 46, vy:-130 - Math.random() * 90, t:0, g:230, c:["#fff3b0", "#ffd21f", "#ff9a1a"][fi] }); });
  sparks = sparks.filter(function(p){ p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.t < 1.1; }); if (sparks.length){ c.save(); c.globalCompositeOperation = "lighter"; sparks.forEach(function(p){ c.globalAlpha = 1 - p.t / 1.1; c.fillStyle = p.c; c.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); c.globalAlpha *= .5; c.fillRect(Math.round(p.x - p.vx * .025), Math.round(p.y - p.vy * .025), 2, 2); }); c.restore(); }
  if (party && !calm.matches) [.75, 1.12, 1.31, 1.78].forEach(function(z, i){ var fl = (t - party.t - z) / .22; if (fl < 0 || fl > 1) return; var fx = w * [.16, .86, .30, .72][i], fy = SHOWROOM.hz - 26; c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = (1 - fl) * (1 - fl); c.fillStyle = "rgba(255,255,255,.16)"; c.fillRect(0, 0, w, h); [[34, .2], [18, .5], [8, 1]].forEach(function(q){ c.fillStyle = "rgba(240,248,255," + q[1] + ")"; c.beginPath(); c.arc(fx, fy, q[0], 0, 7); c.fill(); }); c.fillStyle = "#fff"; c.fillRect(fx - 44, fy - 1, 88, 2); c.fillRect(fx - 1, fy - 26, 2, 52); c.restore(); });
  if (party){ var a = t - party.t; if (a > 5) { if (a > 6.2) party = null; } else party.bits.forEach(function(p, i){ var y = -20 - p[1] * 90 + a * (70 + p[2] * 60), xx = p[0] * w + Math.sin(a * 3 + i) * 7; if (y > h) return; c.fillStyle = ["#ffd21f","#e8342b","#38bdf8","#4df07a","#ffffff"][i % 5]; c.fillRect(Math.round(xx), Math.round(y), 2 + Math.round(Math.abs(Math.sin(a * 6 + i)) * 3), 3); }); }
  if (lit < .8 && !calm.matches){ for (var lz = 0; lz < 4; lz++){ var la = lit - .10 - lz * .14, dk = la < 0 ? .86 : la < .05 ? .2 : la < .10 ? .6 : 0; if (dk){ c.fillStyle = "rgba(5,7,12," + dk + ")"; c.fillRect(Math.floor(w * lz / 4), 0, Math.ceil(w / 4), h); } } }
  if (headSpin < 1 || ++headAt % 6 === 0){ headSpin = Math.min(1, headSpin + dt * 1.5); var hc = $("dLogo").firstChild.getContext("2d"); hc.clearRect(0, 0, 108, 108); if (b.brand) EMBLEM.coin(hc, b.brand, 54, 54, 100, headSpin < 1 && !calm.matches ? (1 - out(headSpin, 3)) * -6.28 : calm.matches ? 0 : Math.sin(t * 1.1) * .4); }
  if (fade){ fade.t += dt; if (fade.t > .4 || fade.cv.width !== w) fade = null; else { c.globalAlpha = 1 - out(fade.t / .4, 2); c.drawImage(fade.cv, 0, 0); c.globalAlpha = 1; } }
  if (scr){ scr.t += dt; $("dStrip").scrollLeft = scr.a + (scr.b - scr.a) * out(scr.t / .42, 5); if (scr.t > .42) scr = null; }
  nums = nums.filter(function(q){ q.t += dt; var p = out(q.t / .45, 3); q.e.textContent = q.f(p >= 1 ? q.b : Math.round((q.a + (q.b - q.a) * p) / 100) * 100); return p < 1; });
  var on = document.querySelector('.d-car[aria-selected="true"]'); if (on && free && ++frames % 3 === 0) thumb(on, t * 9, Math.round(Math.sin(t * 8) * .6));
}

var road = drawRoad; drawRoad = function(){ if (!isOpen()) return road.apply(this, arguments); };

function open(i){if(window.LPK&&LPK.hold("uiDealer",open,arguments))return;
  CARLOT.endTest(); sel = i === undefined ? S.bodyIdx : i; kind = "all"; brand = ""; paint = ""; night = S.cond === "night"; $("dNight").setAttribute("aria-pressed", String(night)); set = null; mv = null; gone = []; X = 0; swap = fade = null; tabR = 0; lit = 0; sparks = []; signOf = ""; party = null; $("dBig").className = ""; puffs = [];
  U.open("uiDealer"); shutAsk(); filters(); strip(); pick(sel, true); if (!calm.matches && $("dPanel").animate){ $("dPanel").animate([{ transform:"translateX(8%)", opacity:0 }, { transform:"none", opacity:1 }], { duration:380, easing:"cubic-bezier(.22,1,.36,1)" }); } snd("neon"); announce(); hint(); if (!raf){ last = performance.now() / 1000; raf = requestAnimationFrame(frame); }
}
function close(keep){ S.hearRevAt = 0; clearTimeout(say); U.close("uiDealer"); if (!keep && window.__saveGame) __saveGame(); U.sync(); }
$("uiDealerBtn").addEventListener("click", function(){ open(); }); $("srDealer").addEventListener("click", function(){ closeDrawer(); open(); });
window.renderShowroom = function(){ if (isOpen() && !$("dAsk").classList.contains("on")) { info(); build(); } };
return { open:open, close:close, look:look, pick:function(i){ kind = "all"; brand = ""; filters(); strip(); pick(i); }, get car(){ return sel; }, get ready(){ return set ? set.n : 0; }, get pos(){ return pos; }, get settled(){ return !mv && !X; }, hint:hint };
})();
