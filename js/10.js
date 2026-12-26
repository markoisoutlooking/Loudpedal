
window.GARAGE = (function(){
"use strict";
var $ = function(id){ return document.getElementById(id); }, U = window.__ui, L = LOOKS, ST = GARAGE_STAGE;
var mk = function(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
var tabs = [], cur = { look:"paint", tune:"" }, group = "look", draft = null, sub = {}, mixOpen = "", thumbs = [], first = null, undo = [], redo = [];
var isOpen = function(){ return $("uiGarage").classList.contains("open"); };
/* names people use for the paints on the card */
var NAMES = { "#e5e7eb":"Chalk white","#a9b2be":"Silver","#6b7482":"Gunmetal","#3a414d":"Slate","#1f2430":"Midnight","#c81e1e":"Signal red","#8f1420":"Wine","#c74e12":"Burnt orange","#f07a1e":"Tangerine","#eab308":"Taxi yellow","#f5dc7a":"Cream","#7ab62e":"Lime","#166534":"Racing green","#0f7a5a":"Jade","#0d9488":"Teal","#3fc1d0":"Lagoon","#7cc4f0":"Sky","#2563eb":"Bright blue","#1b3a8a":"Navy","#4338ca":"Indigo","#7c3aed":"Violet","#b56bf0":"Lilac","#db2777":"Magenta","#f59ac0":"Bubblegum","#7a4a2a":"Bronze brown","#c9a877":"Sand" };

/* ---------- the look being tried on ---------- */
function paidPart(d){   /* the draft with every unpaid part swapped for what is really fitted */
  var o = Object.assign({}, d); L.unpaid(d).forEach(function(p){ o[p.slot] = S.look[p.slot]; }); return o; }
/* which effect shows a change best */
var FX = { paint:"spray", finish:"spray", roofCol:"down", wrap:"film", wrapCol:"quick", wrapCol2:"quick", stripe:"spray", stripeCol:"quick", number:"stick", plate:"stick", numCol:"stick", wheel:"wheels", rim:"wheels", rimFin:"wheels", rimSize:"", tyre:"wheels", caliper:"quick", calStyle:"quick", stance:"drop", trim:"quick", trimCol:"quick", lampCol:"lamp", lampFx:"lamp", tailCol:"tail", tailFx:"tail", cabCol:"cab", lowCol:"spray", stk:"quick", pipe:"", tint:"", tintCol:"down" };
function effect(a, b, keys){ var k = keys.find(function(q){ return a[q] !== b[q]; }); if (!k) return null; if (keys.filter(function(q){ return a[q] !== b[q]; }).length > 4) return { type:"quick" };
  if (k in FX){ if (!FX[k]) return null; var tc = { stripe:b.stripeCol, wrapCol:b.wrapCol, lowCol:b.lowCol || b.paint }[k]; return { type:k === "wrap" && !b.wrap || k === "stripe" && !b.stripe ? "quick" : FX[k], slot:k, col:tc }; } return { type:"part", slot:k, fresh:!!b[k] && b[k] !== "none" }; }
function change(patch, o){
  o = o || {}; var was = Object.assign({}, draft), k = Object.keys(patch); Object.assign(draft, patch); if (!k.some(function(q){ return was[q] !== draft[q]; })){ if (!o.quiet) render(true); return; }
  if (!o.live || !undo.length || undo.live !== k[0]){ if (!o.back){ undo.push(was); if (undo.length > 40) undo.shift(); redo = []; } } undo.live = o.live ? k[0] : "";
  if (k.indexOf("stk") < 0) ST.over(null); window.__lookTry = draft; L.wear(paidPart(draft)); pay(); ST.show(draft, S.bodyIdx, o.live ? null : o.fx || effect(was, draft, k)); if (!o.quiet) render(true); steps(); if (window.__ui) __ui.sync();
}
function startDraft(){ draft = Object.assign({}, S.look); window.__lookTry = draft; pick = -1; ST.run(null); first = draft && Object.assign({}, draft); undo = []; redo = []; pay(); steps(); }
function steps(){ $("gUndoStep").disabled = !undo.length; $("gRedoStep").disabled = !redo.length; }
function back(from, to){ if (!from.length) return; to.push(Object.assign({}, draft)); var d = from.pop(); undo.live = ""; change(d, { back:true }); steps(); }
$("gUndoStep").addEventListener("click", function(){ back(undo, redo); }); $("gRedoStep").addEventListener("click", function(){ back(redo, undo); });
/* hold Before to see how the car looked when you came in; a quick tap shows it for a moment */
(function(){ var b = $("gCompare"), on = false, t = 0, off = function(){ if (!on) return; on = false; b.setAttribute("aria-pressed", "false"); ST.show(draft, S.bodyIdx, { type:"quick" }); }; b.setAttribute("aria-pressed", "false");
  var go = function(){ if (on || !first) return; on = true; t = performance.now(); b.setAttribute("aria-pressed", "true"); ST.show(first, S.bodyIdx, { type:"quick" }); }, up = function(){ setTimeout(off, Math.max(0, 1100 - performance.now() + t)); };
  b.addEventListener("pointerdown", go); ["pointerup","pointercancel","pointerleave"].forEach(function(n){ b.addEventListener(n, up); }); b.addEventListener("click", function(){ if (!on && performance.now() - t > 1300){ go(); up(); } }); })();
function pay(){
  var u = group === "look" ? L.unpaid(draft) : [], sum = u.reduce(function(a, p){ return a + p.price; }, 0), b = $("gBuy");
  $("gPay").classList.toggle("on", !!u.length); cash = null; $("gCash").classList.remove("pay"); $("gCash").textContent = fmtMoney(S.money); if (!u.length) return;
  b.textContent = S.money >= sum ? "Buy for " + fmtMoney(sum) : "You need " + fmtMoney(sum - S.money) + " more"; b.classList.toggle("no", S.money < sum);
  b.appendChild(mk("small", "", (u.length > 1 ? u.length + " parts" : u[0].name) + (S.money >= sum ? ", leaves you " + fmtMoney(S.money - sum) : ", " + fmtMoney(sum))));
}
$("gBuy").addEventListener("click", function(){
  var u = L.unpaid(draft), sum = u.reduce(function(a, p){ return a + p.price; }, 0); if (!u.length) return;
  if (S.money < sum){ tell("Not enough cash yet. Put it back, or earn more by driving."); return; }
  var had = S.money; if (!spendMoney(sum, "parts")) return; hit = u[0].slot + ":" + u[0].id;
  u.forEach(function(p){ S.ownedLooks[p.slot + ":" + p.id] = true; }); try{ chirp(2); }catch(e){} L.wear(paidPart(draft)); pay(); render(true); countCash(had, S.money); ST.party(); if (window.__ui) __ui.sync();
  tell(u.length > 1 ? "Fitted. These parts are yours for every car." : "Fitted. " + u[0].name + " is yours for every car."); if (window.__saveGame) __saveGame();
});
$("gUndo").addEventListener("click", function(){ change(paidPart(draft)); });
var sayT = 0; function tell(t){ $("gSay").innerHTML = ""; $("gSay").appendChild(mk("b", "", t)); clearTimeout(sayT); sayT = setTimeout(function(){ $("gSay").innerHTML = ""; }, 3200); }

/* ---------- small pictures of the choices, 96 by 60, painted between frames and kept ---------- */
var TW = 192, TH = 120, done = new Map(), FOCUS = { front:[.80, 330], hood:[.70, 280], roof:[.44, 250], wing:[.14, 290], skirt:[.50, 260], fender:[.30, 330], rear:[.12, 340], exhaust:[.18, 320], lampFx:[.86, 520], tailFx:[.12, 430], wrap:[.5, 184], stripe:[.5, 184], trim:[.5, 184], plate:[.48, 330], idea:[.5, 184] };
var TURN = { front:.48, hood:.40, wing:-.72, rear:-.88, exhaust:-.72, lampFx:.48, tailFx:-.88 };
function wheelPic(c, look, slot){ var o = L.opts(look, S.bodyIdx), M = C3[BODIES[S.bodyIdx].style] || {}, kind = o.wheelKind || M.wheel || "five", near = slot === "calStyle" || slot === "tyre", r = near ? 96 : 54, x = slot === "calStyle" ? 60 : slot === "tyre" ? 130 : 96, y = slot === "tyre" ? 34 : slot === "calStyle" ? 66 : 60, g = c.createRadialGradient(96, 40, 4, 96, 60, 130); g.addColorStop(0, "#5b6674"); g.addColorStop(1, "#272d36"); c.fillStyle = g; c.fillRect(0, 0, TW, TH);
  pxDrawWheel(c, x, y, r, .3, slot === "calStyle" ? "ten" : kind, o.rim || M.rimCol && !o.wheelKind && M.rimCol || (kind === "chrome" ? "#ccd4de" : "#c3ccd6"), o.caliper || M.caliper || "#b3231b", 0, 0, 1, 0, slot === "calStyle" ? 1 : o.rimSize, slot === "calStyle" ? Object.assign({}, o.brk, { c:3, d:4 }) : o.brk); pxWheelDepth(c, r, (PX_RIMS[slot === "calStyle" ? "ten" : kind] || PX_RIMS.five).rr * (slot === "calStyle" ? 1 : o.rimSize)); }
function keep(cv, key){ cv.classList.remove("wait"); var q = document.createElement("canvas"); q.width = TW; q.height = TH; q.getContext("2d").drawImage(cv, 0, 0); done.set(key, q); if (done.size > 110) done.delete(done.keys().next().value); }
function thumb(cv, look, slot, key){
  var c = cv.getContext("2d"), i = S.bodyIdx, b = BODIES[i], f = FOCUS[slot] || [.5, 170], dark = slot === "lampFx" || slot === "tailFx", o = L.opts(look, i); c.imageSmoothingEnabled = false;
  if (slot === "finish"){ var g = c.createLinearGradient(0, 0, 0, TH); g.addColorStop(0, "#69727e"); g.addColorStop(1, "#30363f"); c.fillStyle = g; c.fillRect(0, 0, TW, TH); ST.sample(c, TW, TH, look.paint, look.finish); keep(cv, key); return; }
  if (/^(wheel|rimFin|tyre|calStyle)$/.test(slot)){ wheelPic(c, look, slot); keep(cv, key); return; }
  var yaw = TURN[slot] || 0, q0 = pxSolidBox(b.style, L.opts(L.stock(i), i), yaw), bx = { l:q0.l - ({ wing:.12, rear:.07, exhaust:.07, tailFx:.07 }[slot] || 0), r:q0.r + (slot === "front" || slot === "lampFx" ? .06 : 0), h:q0.h, w:ST.geom(i).w }, tall = bx.h + ({ wing:.09, roof:.06, hood:.02, idea:.05 }[slot] || 0), w = f[1] > 200 ? f[1] * .84 : Math.min(f[1], 178 / bx.w, 96 / tall), gy = Math.round(/wing|roof|hood|lampFx/.test(slot) ? Math.max(104, 10 + w * tall) : 106); o = Object.assign(o, { night:dark, lights:dark, time:1, wheelRot:.6, yaw:yaw });
  ST.small(b.style, look.paint, w, o, function(){ if (!cv.isConnected || S.bodyIdx !== i) return;
    var g = c.createLinearGradient(0, 0, 0, TH); (dark ? [[0, "#0d0f16"], [.74, "#1a1e29"], [.75, "#0a0c11"], [1, "#12151c"]] : [[0, "#4b5460"], [.60, "#7b8693"], [.74, "#646e7a"], [.75, "#30363f"], [1, "#20242b"]]).forEach(function(q){ g.addColorStop(q[0], q[1]); }); c.fillStyle = g; c.fillRect(0, 0, TW, TH); if (!dark){ c.fillStyle = "rgba(233,244,255,.55)"; c.fillRect(22, 5, 62, 3); c.fillRect(110, 5, 62, 3); }
    pxCar(c, Math.round(clamp(96 - w * (bx.l + (bx.r - bx.l) * f[0]), 184 - w * bx.r, 8 - w * bx.l)), gy, w, b.style, look.paint, o); keep(cv, key); });
}
function queue(cv, look, slot){ cv.width = TW; cv.height = TH; var key = [slot, S.bodyIdx, JSON.stringify(look), JSON.stringify(L.brakeKit(S.bodyIdx, look.calStyle))].join("|"), had = done.get(key); if (had){ cv.getContext("2d").drawImage(had, 0, 0); return; } cv.classList.add("wait"); thumbs.push([cv, look, slot, key]); }
/* the icons (96-garage-icons.html). The chosen group and page, and the buttons that are on, move */
var IC = GARAGE_ICONS, alive = [], icT = 0, icN = 0;
function icon(cv, id, on){ IC.draw(cv, id, 0); if (on) alive.push([cv, id]); return cv; }
function icons(dt){ if (calm.matches || ++icN % 2) return; icT += dt * 2; alive = alive.filter(function(q){ return q[0].isConnected; }); alive.forEach(function(q){ if (!q[2] || q[2].getAttribute("aria-pressed") === "true") IC.draw(q[0], q[1], icT + .01); else if (q[3]){ IC.draw(q[0], q[1], 0); } if (q[2]) q[3] = q[2].getAttribute("aria-pressed") === "true"; }); }

/* ---------- the player's name on the neon sign ---------- */
var tidy = function(v){ return String(v || "").normalize("NFD").toUpperCase().replace(/[^A-Z0-9 -]/g, "").replace(/ +/g, " ").trim().slice(0, 10).trim(); };
var askText = null;      /* set while the same box asks for the words of a sticker */
function askWords(had, fn){ askText = fn; $("gNameBox").querySelector("label").textContent = "Words on the car"; $("gNameIn").maxLength = 12; $("gNameIn").placeholder = "Your words"; $("gNameIn").value = had || ""; $("gNameNote").textContent = "Up to 12 letters or numbers."; $("gNameBox").classList.add("on"); $("gNameIn").focus(); }
function askName(){ askText = null; $("gNameBox").querySelector("label").textContent = "Name on the sign"; $("gNameIn").maxLength = 10; $("gNameIn").placeholder = "Your name"; $("gNameIn").value = S.playerName || ""; $("gNameNote").textContent = "Up to 10 letters or numbers. Leave it empty for MY GARAGE."; $("gNameBox").classList.add("on"); $("gNameIn").focus(); }
function shutName(){ $("gNameBox").classList.remove("on"); $("gNameIn").blur(); }
$("gSign").addEventListener("click", askName); $("gNameNo").addEventListener("click", shutName);
function signBox(){ var b = ST.signBox(), el = $("gSign"); if (!b){ el.style.display = "none"; return; } el.style.display = ""; var z = el.style; z.left = b.x + "px"; z.top = b.y + "px"; z.width = b.w + "px"; z.height = b.h + "px"; }
$("gNameBox").addEventListener("submit", function(e){
  e.preventDefault(); if (askText){ var t = STICKERS.words($("gNameIn").value), fn = askText; if (!t){ $("gNameNote").textContent = "Type a word first. Letters A to Z and numbers work."; return; } askText = null; shutName(); fn(t); return; } var v = $("gNameIn").value, n = tidy(v); if (v.trim() && !n){ $("gNameNote").textContent = "The sign can only light up letters A to Z and numbers. Try another name."; return; }
  S.playerName = n; if (window.__saveGame) __saveGame(); shutName(); render(true); tell(n ? "The sign now says " + n + "'S GARAGE." : "The sign now says MY GARAGE."); });
["keydown","keyup"].forEach(function(k){ $("gNameBox").addEventListener(k, function(e){ e.stopPropagation(); }); });      /* typing must not press the game's keys */

/* ---------- the choice you tap leaves its card and lands on the car ---------- */
var hit = "", calm = matchMedia("(prefers-reduced-motion:reduce)");
function fly(cv, b, col){
  if (calm.matches || !b.animate || document.body.classList.contains("rot")) return; var box = $("uiGarage").getBoundingClientRect(), r = (cv || b).getBoundingClientRect(), s = $("gStage").getBoundingClientRect(), to = ST.spot, e = document.createElement(cv ? "canvas" : "div"); if (!r.width || !to) return;
  if (cv){ e.width = cv.width; e.height = cv.height; e.getContext("2d").drawImage(cv, 0, 0); } else e.style.background = col; e.className = "g-fly" + (cv ? "" : " dot"); e.style.cssText += ";left:" + (r.left - box.left) + "px;top:" + (r.top - box.top) + "px;width:" + r.width + "px;height:" + r.height + "px"; $("uiGarage").appendChild(e);
  var dx = s.left + to[0] - r.left - r.width / 2, dy = s.top + to[1] - r.top - r.height / 2, a = e.animate([{ transform:"none", opacity:1 }, { transform:"translate(" + dx * .5 + "px," + (dy * .5 - 46) + "px) scale(.8) rotate(-6deg)", opacity:.95, offset:.5 }, { transform:"translate(" + dx + "px," + dy + "px) scale(.25) rotate(4deg)", opacity:0 }], { duration:340, easing:"cubic-bezier(.4,.1,.6,1)" }), end = function(){ e.remove(); }; a.onfinish = end; a.oncancel = end; setTimeout(end, 700);
}
/* the money counts down when you buy */
var cash = null; function countCash(from, to){ if (calm.matches) return; cash = { a:from, b:to, t:0 }; $("gCash").classList.add("pay"); $("gCash").textContent = fmtMoney(from); }
function cashStep(dt){ if (!cash) return; cash.t += dt / .7; var u = clamp(cash.t, 0, 1); $("gCash").textContent = fmtMoney(u < 1 ? Math.round(lerp(cash.a, cash.b, 1 - Math.pow(1 - u, 3))) : S.money); if (u === 1){ cash = null; $("gCash").classList.remove("pay"); } }

/* ---------- pieces of a page ---------- */
function head(el, t, r){ var h = mk("div", "g-h" + (el.childElementCount ? "" : " g-first"), t); if (r) h.appendChild(mk("span", "", r)); el.appendChild(h); }
function cards(el, slot, big){
  var g = mk("div", "g-grid" + (big ? " big" : "")); L.PARTS[slot].forEach(function(p){
    var b = mk("button", "g-card"), cv = document.createElement("canvas"), patch = slot === "wrap" && p[0] !== draft.wrap ? L.wrapStart(p[0], draft.paint) : {}; patch[slot] = p[0]; queue(cv, Object.assign({}, draft, patch), slot);
    b.appendChild(cv); b.appendChild(document.createTextNode(p[1])); var on = draft[slot] === p[0], own = L.owns(slot, p[0]);
    b.appendChild(mk("small", own ? "" : "buy", !own ? (on ? "Trying, " : "") + fmtMoney(p[2]) : on ? "Fitted" : p[2] ? "Owned" : "Free")); b.setAttribute("aria-pressed", String(on)); b.dataset.part = slot + ":" + p[0]; if (on && hit === b.dataset.part) b.classList.add("hit");
    b.addEventListener("click", function(){ if (ST.busy) ST.skip(); if (!on){ hit = b.dataset.part; fly(cv, b); } change(patch); }); g.appendChild(b); });
  el.appendChild(g);
}
var hexOf = function(h){ return "#" + pxHsl(h[0], h[1], h[2]).map(function(n){ return clamp(n, 0, 255).toString(16).padStart(2, "0"); }).join(""); };
function colours(el, key, list, noneText){
  var g = mk("div", "g-dots"), v = draft[key], hit = false, mine = key === "paint" ? (S.paintMix || []).filter(function(h){ return /^#[0-9a-f]{6}$/.test(h) && list.indexOf(h) < 0; }).slice(0, 6) : [];
  list.concat(mine).forEach(function(h){ var b = mk("button", h ? "" : "none", h ? "" : noneText || "Stock"); if (h) b.style.background = h; if (v === h) hit = true; b.setAttribute("aria-pressed", String(v === h)); b.setAttribute("aria-label", h ? NAMES[h] || "Color " + h : noneText || "Stock"); if (v === h && hit === key + h) b.classList.add("hit"); b.addEventListener("click", function(){ var p = {}; p[key] = h; mixOpen = ""; if (v !== h){ hit = key + h; fly(null, b, h || "#8b95a5"); } if (ST.busy) ST.skip(); change(p); }); g.appendChild(b); });
  var m = mk("button", "mix", "Mix"); m.setAttribute("aria-pressed", String(mixOpen === key || !hit)); m.addEventListener("click", function(){ mixOpen = mixOpen === key ? "" : key; render(true); if (mixOpen){ var rows = $("gBody").querySelectorAll(".g-row"); [].slice.call(rows).filter(function(r){ return r.querySelector(".hue,.sat,.lum"); }).slice(-1).forEach(function(r){ r.scrollIntoView({ block:"end", behavior:"smooth" }); }); } }); g.appendChild(m); el.appendChild(g);
  if (mixOpen !== key) return;
  var hsl = pxToHsl(pxRGB(v || "#38bdf8")), A, B, C, tint = function(){ var full = hexOf([hsl[0], 1, .5]), th = hexOf(hsl); A.input.style.setProperty("--th", full); B.input.style.setProperty("--tr", "linear-gradient(90deg," + hexOf([hsl[0], 0, hsl[2]]) + "," + hexOf([hsl[0], 1, hsl[2]]) + ")"); C.input.style.setProperty("--tr", "linear-gradient(90deg,#111," + hexOf([hsl[0], hsl[1], .5]) + ",#fff)"); B.input.style.setProperty("--th", th); C.input.style.setProperty("--th", th); }, put = function(){ var p = {}; p[key] = hexOf(hsl); tint(); change(p, { live:true, quiet:true }); };
  A = slider(el, "Color", 0, 359, hsl[0], function(x){ hsl[0] = x; put(); return Math.round(x) + "°"; }, "hue");
  B = slider(el, "Strength", 0, 100, hsl[1] * 100, function(x){ hsl[1] = x / 100; put(); return Math.round(x) + "%"; }, "sat");
  C = slider(el, "Light", 4, 96, hsl[2] * 100, function(x){ hsl[2] = x / 100; put(); return Math.round(x) + "%"; }, "lum"); tint();
  if (key === "paint") [A, B, C].forEach(function(q){ q.input.addEventListener("change", function(){ var c = draft.paint, m = (S.paintMix || []).filter(function(h){ return h !== c; }); if (list.indexOf(c) < 0) m.unshift(c); S.paintMix = m.slice(0, 6); }); });
}
function slider(el, label, a, b, v, fn, cls){
  var r = mk("div", "g-row"), i = document.createElement("input"), o = document.createElement("output"); i.type = "range"; i.min = a; i.max = b; i.value = Math.round(v); if (cls) i.className = cls; i.setAttribute("aria-label", label);
  r.appendChild(mk("span", "", label)); r.appendChild(i); r.appendChild(o); i.addEventListener("input", function(){ o.textContent = fn(+i.value); }); el.appendChild(r); return { input:i, out:o };
}
function button(el, text, fn, id){ var b = mk("button", "ui-btn", text); if (id) b.id = id; b.style.cssText = "width:100%;margin-top:8px"; b.addEventListener("click", fn); el.appendChild(b); return b; }
function note(el, t){ el.appendChild(mk("p", "g-note", t)); }

/* ---------- the pages of Looks. aim = where the camera goes (AIM in the stage) ---------- */
var carName = function(){ return BODIES[S.bodyIdx].name; };
var PAGES = {
  paint:[
    { id:"color", name:"Color", render:function(el){ var n = mk("div", "g-now"), fin = L.PARTS.finish.find(function(p){ return p[0] === draft.finish; }); n.appendChild(mk("b", "", NAMES[draft.paint] || "Your own mix")); n.appendChild(document.createTextNode(", " + (fin ? fin[1] : "Gloss").toLowerCase())); el.appendChild(n); colours(el, "paint", L.COLOURS); } },
    { id:"finish", name:"Finish", slot:"finish", render:function(el){ cards(el, "finish"); } },
    { id:"low", name:"Two-tone", aim:"stripe", on:"lowCol", render:function(el){ head(el, "Lower half", draft.lowCol ? "Two-tone" : "One color"); colours(el, "lowCol", [""].concat(L.BRIGHT), "Same"); } },
    { id:"roofcol", name:"Roof", aim:"roofCol", render:function(el){ head(el, "Roof color"); colours(el, "roofCol", [""].concat(L.BRIGHT), "Body"); } }],
  wrap:[
    { id:"wrap", name:"Wraps", aim:"wrap", slot:"wrap", render:function(el){ cards(el, "wrap"); } },
    { id:"colors", name:"Colors", aim:"wrap", show:function(d){ return d.wrap && d.wrap !== "carbon" || d.stripe; }, render:function(el){ var one = /^(fade|checker|tiger|halftone)$/.test(draft.wrap); if (draft.wrap && draft.wrap !== "carbon"){ head(el, one ? "Wrap color" : "First wrap color"); colours(el, "wrapCol", L.BRIGHT); if (!one){ head(el, "Second wrap color"); colours(el, "wrapCol2", L.BRIGHT); } } if (draft.stripe){ head(el, "Stripe color"); colours(el, "stripeCol", L.BRIGHT); } } },
    { id:"stripe", name:"Stripes", aim:"stripe", slot:"stripe", render:function(el){ cards(el, "stripe"); } },
    { id:"stk", name:"Stickers", aim:"stk", on:"stk", render:stickPage },
    { id:"number", name:"Number", aim:"number", on:"number", render:function(el){
      head(el, "Race number", draft.number || "Off"); var g = mk("div", "g-num"); "1234567890".split("").forEach(function(d){ var b = mk("button", "", d); b.dataset.digit = d; b.addEventListener("click", function(){ var n = draft.number; n = n.length > 1 ? d : n + d; change({ number:n }); }); g.appendChild(b); });
      var off = mk("button", "wide", "Take off"); off.dataset.digit = "off"; off.addEventListener("click", function(){ change({ number:"" }); }); g.appendChild(off); el.appendChild(g);
      if (!draft.number){ note(el, "Tap one or two digits. The number goes on the door."); return; } head(el, "Color of the digits"); colours(el, "numCol", [""].concat(L.BRIGHT), "Black"); head(el, "Plate"); cards(el, "plate"); } }],
  wheels:[
    { id:"wheel", name:"Style", aim:"wheel", slot:"wheel", render:function(el){ if (L.fits(S.bodyIdx, "wheel")) cards(el, "wheel"); else note(el, "The " + carName() + " keeps its own heavy wheels. Brakes and ride height still change."); } },
    { id:"rim", name:"Rims", aim:"rim", slot:"rimFin", render:function(el){ if (!L.fits(S.bodyIdx, "wheel")){ note(el, "The " + carName() + " keeps its own heavy wheels."); return; } head(el, "Rim color"); colours(el, "rim", [""].concat(L.RIMC)); var z = slider(el, "Rim size", 90, 110, draft.rimSize * 100, function(x){ change({ rimSize:x / 100 }, { live:true, quiet:true }); return x + "%"; }); z.out.textContent = Math.round(draft.rimSize * 100) + "%"; head(el, "Rim finish"); cards(el, "rimFin"); } },
    { id:"tyre", name:"Tires", aim:"tyre", slot:"tyre", render:function(el){ if (!L.fits(S.bodyIdx, "tyre")){ note(el, "The " + carName() + " keeps its own tires."); return; } cards(el, "tyre"); note(el, "Off-road and white wall wheels keep their own tires."); } },
    { id:"cal", name:"Brakes", aim:"cal", slot:"calStyle", render:function(el){ head(el, "Brake calipers"); colours(el, "caliper", [""].concat(L.BRIGHT.slice(3))); head(el, "Caliper finish"); cards(el, "calStyle"); button(el, "Bigger calipers and discs", function(){ close(); PARTS_STORE.open("brakes"); }, "gToBrakes"); } },
    { id:"stance", name:"Height", aim:"stance", render:function(el){ var word = function(v){ return v < -.05 ? "Low" : v > .05 ? "High" : "Stock"; }; head(el, "Ride height", word(draft.stance)); var s = slider(el, "Height", -100, 100, draft.stance * 100, function(x){ change({ stance:x / 100 }, { live:true, quiet:true }); return word(x / 100); }); s.out.textContent = word(draft.stance);
      var g = mk("div", "g-num"); [["Slammed", -1], ["Low", -.5], ["Stock", 0], ["High", .5], ["Lifted", 1]].forEach(function(p){ var b = mk("button", "wide", p[0]); b.addEventListener("click", function(){ change({ stance:p[1] }); }); g.appendChild(b); }); el.appendChild(g); note(el, "Looks only. How it drives is under Tune."); } }],
  body:[["front","Front"],["hood","Hood"],["roof","Roof"],["wing","Wing"],["skirt","Skirts"],["fender","Fenders"],["rear","Rear"],["exhaust","Exhaust"]].map(function(q){ return { id:q[0], name:q[1], aim:q[0], slot:q[0], render:q[0] === "exhaust" ? pipePage : function(el){ cards(el, q[0]); } }; })
    .concat([{ id:"trim", name:"Color", aim:"trim", slot:"trim", render:function(el){ head(el, "Color of added parts"); cards(el, "trim"); if (draft.trim === "accent"){ head(el, "Your color"); colours(el, "trimCol", L.BRIGHT); } } }]),
  lights:[
    { id:"lamp", name:"Headlights", aim:"lamp", on:"lampCol", slot:"lampFx", render:function(el){ showBtn(el); head(el, "Color of the light"); colours(el, "lampCol", L.LAMPC); head(el, "Lamps"); cards(el, "lampFx"); } },
    { id:"tail", name:"Tail lights", aim:"tail", on:"tailCol", slot:"tailFx", render:function(el){ showBtn(el); head(el, "Color of the light"); colours(el, "tailCol", L.TAILC, "Red"); head(el, "Lamps"); cards(el, "tailFx"); } },
    { id:"cab", name:"Cabin", aim:"cab", on:"cabCol", render:function(el){ showBtn(el); head(el, "Light in the cabin", draft.cabCol ? "On" : "Off"); colours(el, "cabCol", L.CABC, "Off"); note(el, "Shows through the windows, best at night. Dark tint hides most of it."); } },
    { id:"tint", name:"Windows", aim:"tint", on:"tintCol", render:function(el){ head(el, "Window tint", Math.round(draft.tint * 100) + "%"); var g = mk("div", "g-num"); [["Clear", 0], ["Factory", .35], ["Dark", .7], ["Limo", 1]].forEach(function(p){ var b = mk("button", "wide", p[0]); b.style.gridColumn = "span 3"; b.addEventListener("click", function(){ change({ tint:p[1] }, { fx:{ type:"down" } }); }); g.appendChild(b); }); el.appendChild(g);
      var t = slider(el, "Tint", 0, 100, draft.tint * 100, function(x){ change({ tint:x / 100 }, { live:true, quiet:true }); return x + "%"; }); t.out.textContent = Math.round(draft.tint * 100) + "%"; head(el, "Tint color"); colours(el, "tintCol", L.TINTC, "Clear"); } }],
  saved:[
    { id:"ideas", name:"Ready made", render:function(el){
      var two = mk("div", "g-two"), a = mk("button", "ui-btn", "Surprise me"), n = mk("button", "ui-btn", "New colors"), f = mk("button", "ui-btn", "Factory look"); n.id = "gRecolor"; n.addEventListener("click", recolor); f.style.gridColumn = "1/3"; two.appendChild(a); two.appendChild(n); two.appendChild(f); two.style.marginTop = "4px"; el.appendChild(two); a.addEventListener("click", surprise); f.addEventListener("click", function(){ change(L.stock(S.bodyIdx)); tell("Back to how it left the factory. You still own your parts."); });
      head(el, "Whole looks", "Try one on"); var g = mk("div", "g-grid big"); L.IDEAS.forEach(function(q){ var d = L.idea(q, S.bodyIdx), b = mk("button", "g-card"), cv = document.createElement("canvas"), sum = L.unpaid(d).reduce(function(n, p){ return n + p.price; }, 0), on = Object.keys(d).every(function(k){ return draft[k] === d[k]; }); queue(cv, d, "idea"); b.appendChild(cv); b.appendChild(document.createTextNode(q.name)); b.appendChild(mk("small", sum ? "buy" : "", sum ? fmtMoney(sum) : on ? "On the car" : "All yours")); b.dataset.idea = q.id; b.setAttribute("aria-pressed", String(on)); if (on && hit === "idea" + q.id) b.classList.add("hit"); b.addEventListener("click", function(){ if (ST.busy) ST.skip(); if (!on){ hit = "idea" + q.id; fly(cv, b); } change(d); }); g.appendChild(b); }); el.appendChild(g); } },
    { id:"mine", name:"My looks", render:function(el){
      head(el, "Saved looks", "Work on any car");
      for (var n = 0; n < 8; n++) (function(n){ if (n > 3 && !S.lookSlots[n] && !S.lookSlots[n - 1]) return; var r = mk("div", "g-slot"), cv = document.createElement("canvas"), s = S.lookSlots[n], b1 = mk("button", "ui-btn", "Wear it"), b2 = mk("button", "ui-btn", s ? "Replace" : "Save here"); cv.width = TW; cv.height = TH; if (s) queue(cv, s, "idea"); r.appendChild(cv); b1.disabled = !s; r.appendChild(b1); r.appendChild(b2); el.appendChild(r); var sure = 0;
        b1.addEventListener("click", function(){ change(Object.assign({}, S.lookSlots[n])); }); b2.addEventListener("click", function(){ if (s && !sure){ sure = 1; b2.textContent = "Sure?"; setTimeout(function(){ sure = 0; b2.textContent = "Replace"; }, 2600); return; } while (S.lookSlots.length < n) S.lookSlots.push(null); S.lookSlots[n] = Object.assign({}, S.look); if (window.__saveGame) __saveGame(); render(true); tell("Look saved."); }); })(n); } },
    { id:"sign", name:"Sign", render:function(el){ head(el, "Garage sign", (S.playerName ? S.playerName + "'S" : "MY") + " GARAGE"); button(el, S.playerName ? "Change the name" : "Put your name on the sign", askName, "gNameOpen"); } }]
};
/* ---------- stickers: tap one, then drag it on the car. pick = the one being worked on ---------- */
var pick = -1, INKS = ["#f4f2ec","#14181f"].concat(L.BRIGHT.filter(function(h){ return !/^#(f4f2ec|14181f)$/i.test(h); })).slice(0, 17), SPOTS = [[560,58],[380,58],[470,30],[300,40],[640,32],[930,52],[90,56],[470,80]];
function stk(){ return STICKERS.parse(draft.stk); }
function setStk(l, o){ var p = { stk:STICKERS.pack(l) }; change(p, Object.assign({ live:true, quiet:true }, o)); mark(); }
function mark(on, held){ var q = stk()[pick]; ST.over(q ? { q:q, on:!!on, held:!!held, key:held ? "" : draft.stk } : null); }
function stickPic(id, col){ var cv = document.createElement("canvas"), c, k; cv.width = cv.height = 128; c = cv.getContext("2d"); c.fillStyle = /^#(14181f|1f2430)$/.test(col) ? "#aeb6c0" : "#444d59"; c.fillRect(0, 0, 128, 128); c.translate(64, 64); k = Math.min(1.12, 116 / STICKERS.wide(id)); c.scale(k, k); STICKERS.draw(c, id, col); return cv; }
function addStk(id, from){ var l = stk(); if (l.length >= STICKERS.MAX){ tell("The car is full. Take one off first."); return; } var q = l[pick], p = SPOTS.find(function(e){ return !l.some(function(z){ return Math.abs(z.x - e[0]) < 40 && Math.abs(z.y - e[1]) < 16; }); }) || SPOTS[0]; undo.live = "";
  l.push(from ? Object.assign({}, from, { x:clamp(from.x - 120, 40, 960) }) : { id:id, x:p[0], y:p[1], s:/^w/.test(id) ? 56 : 92, r:0, c:q ? q.c : /^w/.test(id) ? "#f4f2ec" : "#ffc82e" }); pick = l.length - 1; change({ stk:STICKERS.pack(l) }, { fx:{ type:"stick" } }); mark(); }
function stickPage(el){
  var l = stk(), q; if (pick >= l.length) pick = l.length - 1; q = l[pick]; mark();
  if (l.length){ head(el, "On the car", l.length + " of " + STICKERS.MAX); var g = mk("div", "g-stk"); l.forEach(function(z, i){ var b = mk("button", "g-card"); b.dataset.stk = i; b.setAttribute("aria-label", STICKERS.name(z.id)); b.setAttribute("aria-pressed", String(i === pick)); b.appendChild(stickPic(z.id, z.c)); b.addEventListener("click", function(){ pick = i === pick ? -1 : i; render(true); }); g.appendChild(b); }); el.appendChild(g); }
  if (q){
    var put = function(k, v){ var m = stk(); m[pick][k] = v; setStk(m); mark(true); }, one = function(k, v){ undo.live = ""; put(k, v); undo.live = ""; render(true); }, w = /^(w[123]):(.*)$/.exec(q.id);
    if (w){ var ch = mk("div", "g-chips"); [["w1","Plain"],["w2","Outlined"],["w3","Plate"]].forEach(function(e){ var b = mk("button", "", e[1]); b.dataset.letters = e[0]; b.setAttribute("aria-pressed", String(w[1] === e[0])); b.addEventListener("click", function(){ one("id", e[0] + ":" + w[2]); }); ch.appendChild(b); }); el.appendChild(ch); }
    var a = slider(el, "Size", 20, 220, q.s, function(x){ put("s", x); return x + "%"; }), b = slider(el, "Turn", -180, 180, q.r, function(x){ put("r", x); return x + "°"; }); a.out.textContent = q.s + "%"; b.out.textContent = q.r + "°"; a.input.id = "gStkSize"; b.input.id = "gStkTurn"; [a, b].forEach(function(z){ z.input.addEventListener("change", function(){ undo.live = ""; }); });
    var d = mk("div", "g-dots"); INKS.forEach(function(h){ var e = mk("button"); e.style.background = h; e.setAttribute("aria-label", NAMES[h] || "Color " + h); e.setAttribute("aria-pressed", String(q.c === h)); e.addEventListener("click", function(){ one("c", h); }); d.appendChild(e); }); el.appendChild(d);
    var t = mk("div", "g-three"), btn = function(n, id, fn){ var e = mk("button", "ui-btn", n); e.id = id; e.addEventListener("click", fn); t.appendChild(e); }; btn("Copy", "gStkCopy", function(){ addStk("", q); }); btn("To front", "gStkFront", function(){ var m = stk(); m.push(m.splice(pick, 1)[0]); pick = m.length - 1; undo.live = ""; setStk(m); render(true); }); btn("Take off", "gStkOff", function(){ var m = stk(); m.splice(pick, 1); pick = -1; undo.live = ""; change({ stk:STICKERS.pack(m) }, { fx:{ type:"quick" } }); mark(); }); el.appendChild(t);
  }
  note(el, q ? "Drag it on the car. The yellow dot makes it bigger and turns it." : l.length ? "Tap a sticker on the car to move it." : "Tap one. It goes on both sides of the car, and it's free.");
  button(el, w ? "Change the words" : "Write your own words", function(){ if (w) askWords(w[2], function(t){ var m = stk(); m[pick].id = w[1] + ":" + t; undo.live = ""; setStk(m); undo.live = ""; render(true); }); else askWords("", function(t){ addStk("w2:" + t); }); }, "gWords");
  head(el, "Stickers", "Free"); var k = mk("div", "g-stk"); STICKERS.ids.forEach(function(id){ var b = mk("button", "g-card"), cv = stickPic(id, q ? q.c : "#ffc82e"); b.dataset.sticker = id; b.setAttribute("aria-label", STICKERS.name(id)); b.setAttribute("aria-pressed", "false"); b.appendChild(cv); b.addEventListener("click", function(){ if (ST.busy) ST.skip(); fly(cv, b); addStk(id); }); k.appendChild(b); }); el.appendChild(k);
}
/* a finger on the car: on the yellow dot, on a sticker, or nothing. Gives back what to call while it moves and when it lets go */
function stickHold(px, py){
  if (!isOpen() || group !== "look" || cur.look !== "wrap" || sub.wrap !== "stk" || ST.busy || !ST.straight) return null; var l = stk(), q = l[pick], g = q && ST.gripAt(q), p, i;
  if (g && Math.hypot(px - g[0], py - g[1]) < 26){ var d0 = Math.hypot(px - g[2], py - g[3]), a0 = Math.atan2(py - g[3], px - g[2]), s0 = q.s, r0 = q.r; undo.live = "";
    return { move:function(x, y){ var r = r0 + (Math.atan2(y - g[3], x - g[2]) - a0) * 180 / Math.PI; r = ((r + 540) % 360) - 180; [-180, -90, 0, 90, 180].forEach(function(t){ if (Math.abs(r - t) < 5) r = t; }); q.s = clamp(s0 * Math.hypot(x - g[2], y - g[3]) / Math.max(12, d0), 20, 220); q.r = r; ST.over({ q:q, on:true, held:true }); }, end:function(){ dropStk(l); } }; }
  p = ST.carAt(px, py); if (!p) return null; var hitOf = function(z){ var c0 = ST.gripAt(z), r = -z.r * Math.PI / 180, x = (px - c0[2]) / p.k, y = (py - c0[3]) / p.k, b = ST.boxOf(z), e = 10 / p.k; return Math.abs(x * Math.cos(r) - y * Math.sin(r)) < Math.max(b[0], 22 / p.k) + e && Math.abs(x * Math.sin(r) + y * Math.cos(r)) < Math.max(b[1], 22 / p.k) + e; };
  i = q && hitOf(q) ? pick : -1; if (i < 0) for (var n = l.length - 1; n >= 0 && i < 0; n--) if (hitOf(l[n])) i = n; if (i < 0) return null; var fresh = i !== pick, moved = false; pick = i; q = l[i]; var x0 = q.x, y0 = q.y; undo.live = ""; if (fresh) mark();
  return { move:function(x, y){ var c = ST.carAt(x, y); if (!c) return; if (!moved){ moved = true; ST.show(Object.assign({}, draft, { stk:STICKERS.pack(l.filter(function(z){ return z !== q; })) }), S.bodyIdx); } q.x = clamp(x0 + c.x - p.x, 30, 970); q.y = clamp(y0 + (c.h - p.h) * 100, 0, 100); ST.over({ q:q, on:true, held:true }); }, end:function(){ if (moved) dropStk(l); else render(true); } };
}
function dropStk(l){ setStk(l); mark(true); undo.live = ""; if (draft.stk !== S.look.stk) ST.show(draft, S.bodyIdx); ST.slap(); render(true); mark(true); }
/* ---------- the exhaust: what it goes through, and the ends you see ---------- */
function pipePic(id){
  var cv = document.createElement("canvas"), c, R; cv.width = 600; cv.height = 108; c = cv.getContext("2d"); R = function(x, y, w, h, f, r){ c.fillStyle = "#0a0c10"; c.beginPath(); c.roundRect(x - 3, y - 3, w + 6, h + 6, r || 3); c.fill(); var g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, pxShade(f, .45)); g.addColorStop(.35, f); g.addColorStop(1, pxShade(f, -.5)); c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, r || 2); c.fill(); };
  var g = c.createLinearGradient(0, 0, 0, 108); g.addColorStop(0, "#39424e"); g.addColorStop(1, "#1d222a"); c.fillStyle = g; c.fillRect(0, 0, 600, 108); var t = { titan:"#8f86b8", straight:"#8a7460", sport:"#a8b2be" }[id] || "#77818e", w = { titan:15, sport:15, straight:17 }[id] || 11, y = 66, end = id === "none" ? 424 : 26;
  /* engine and the four pipes out of it, nose to the right */ [0, 1, 2, 3].forEach(function(i){ c.strokeStyle = "#0a0c10"; c.lineWidth = 13; for (var z = 0; z < 2; z++){ c.beginPath(); c.moveTo(510 + i * 19, 40); c.bezierCurveTo(510 + i * 19, 72, 490 + i * 6, y, 452, y); c.stroke(); c.strokeStyle = "#b07a4a"; c.lineWidth = 8; } }); R(498, 14, 84, 30, "#7d8794", 4); R(506, 6, 68, 9, "#c8342a", 3); [0, 1, 2, 3].forEach(function(i){ c.fillStyle = "#0a0c10"; c.fillRect(512 + i * 17, 24, 8, 12); });
  R(end, y - w / 2, 455 - end, w, t); if (id === "titan"){ g = c.createLinearGradient(26, 0, 130, 0); ["#c79a4a","#8a4aa8","#3a6fd0","#8f86b8"].forEach(function(h, i){ g.addColorStop(i / 3, h); }); c.fillStyle = g; c.globalAlpha = .7; c.fillRect(26, y - w / 2, 110, w); c.globalAlpha = 1; }
  if (id !== "none" && id !== "straight" && id !== "titan"){ R(372, y - 14, 46, 28, "#a88f6a", 10); } if (id === "" || id === "quiet") R(236, y - 17, 74, 34, "#87919d", 14); if (id === "quiet") R(166, y - 15, 52, 30, "#87919d", 12);
  if (id !== "none" && id !== "straight") R(id === "titan" ? 52 : 44, y - (id === "titan" ? 15 : 21), id === "titan" ? 92 : 96, id === "titan" ? 30 : 42, id === "titan" ? "#a79cc9" : "#96a0ac", 15);
  var L0 = EXHAUST.LIST[id].db; c.lineCap = "round"; for (var i = 0; i < 4; i++){ var a = clamp((L0 - 80 - i * 8) / 10, 0, 1); if (a <= 0) continue; c.globalAlpha = a; c.strokeStyle = L0 > 110 ? "#ff5a4a" : L0 > 100 ? "#ffd21f" : "#dfe6ee"; c.lineWidth = 5; c.beginPath(); if (id === "none") c.arc(end + 4, y, 22 + i * 17, 2.6, 3.7); else c.arc(end + 26, y, 34 + i * 12, 2.7 + i * .02, 3.6 - i * .02); c.stroke(); } c.globalAlpha = 1; return cv;
}
var peak = function(id){ var E = engPipe(ENGINES[S.engIdx], EXHAUST.fit(id)), m = 0; for (var i = 0; i <= 40; i++){ var r = E.idle + (E.redline - E.idle) * i / 40; m = Math.max(m, torqueAt(E, r) * r); } return m; };
function pipePage(el){
  var at = EXHAUST.of(draft, S.bodyIdx), base = peak(""), hp = ENGINES[S.engIdx].hp; button(el, "Start it up", startUp, "gRev").style.marginTop = "4px"; var m = mk("div", "g-meter"); m.id = "gDb"; m.appendChild(mk("i")); m.appendChild(mk("b", "", Math.round(EXHAUST.noise(at, 1, 1)) + " dB")); el.appendChild(m); head(el, "Exhaust system");
  L.PARTS.pipe.forEach(function(p){ var q = EXHAUST.LIST[p[0]], b = mk("button", "g-card g-pipe"), on = at === p[0], own = L.owns("pipe", p[0]), pw = Math.round((peak(p[0]) / base - 1) * 100), u = mk("u"), i = mk("i"), n = clamp((EXHAUST.noise(p[0], 1, 1) - 74) / 52, .04, 1) * 100;
    b.appendChild(pipePic(p[0])); b.appendChild(document.createTextNode(p[1])); b.appendChild(mk("small", own ? "" : "buy", !own ? (on ? "Trying, " : "") + fmtMoney(p[2]) : on ? "Fitted" : p[2] ? "Owned" : "Free")); i.style.width = n + "%"; i.style.setProperty("--w", 10000 / n + "%"); u.appendChild(i); b.appendChild(u); b.appendChild(mk("em", "", (pw ? (pw > 0 ? "+" : "") + pw + "% power, " : "Factory power, ") + (q.kg ? Math.abs(q.kg) + " kg " + (q.kg < 0 ? "lighter" : "heavier") : "factory weight") + ". " + q.text)); b.dataset.part = "pipe:" + p[0]; b.setAttribute("aria-pressed", String(on)); if (on && hit === b.dataset.part) b.classList.add("hit");
    b.addEventListener("click", function(){ if (ST.busy) ST.skip(); var d = { pipe:p[0] }; if (!on) hit = b.dataset.part; change(d, { fx:{ type:"part", slot:"exhaust", fresh:p[0] !== "none" } }); ST.aim(p[0] === "none" ? "open" : "pipe"); startUp(); }); el.appendChild(b); });
  if (at === "none"){ note(el, "No pipe ends without an exhaust. A patrol car that hears you will write a noise ticket."); return; } if (at === "straight") note(el, "A patrol car close by can write you a noise ticket for this one."); head(el, "Pipe ends", "Looks"); 
  /* the ends no longer change the sound once a system is chosen */ cards(el, "exhaust");
}
/* the engine runs up on the spot through the exhaust that is on the car, with the rings and the meter */
function startUp(){
  if (window.__carSets) __carSets(); if (window.ENGINE_LIST) ENGINE_LIST.hear(ENGINES[S.engIdx].id); var id = EXHAUST.of(draft, S.bodyIdx), up = function(a, b, t){ var u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  ST.run(function(t){ if (t > HEAR_LEN - .3) return null; var e = .45 * up(.55, .78, t) * (1 - up(.82, 1.30, t)) + .99 * up(1.45, 2.75, t) * (1 - up(3.15, 4.25, t)), on = t > .53 && t < .80 || t > 1.42 && t < 3.12 ? 1 : 0, E = ENGINES[S.engIdx]; return { r:e, load:on, db:EXHAUST.noise(id, lerp(E.idle / E.redline, 1, e), on) }; });
}
var needle = 0; function meter(){ var m = $("gDb"), q = ST.running; if (!m || !q && !needle) return; needle = q ? lerp(needle || 60, q.db, .35) : 0; m.firstChild.style.transform = "scaleX(" + (q ? clamp((needle - 60) / 66, 0, 1).toFixed(3) : 0) + ")"; m.lastChild.textContent = Math.round(q ? needle : EXHAUST.noise(EXHAUST.of(draft, S.bodyIdx), 1, 1)) + " dB"; }
/* the button that plays the light show */
function showBtn(el){ var b = button(el, "Play a light show", function(){ if (ST.showing){ ST.skip(); return; } ST.lightShow(); }, "gShow"); b.style.marginTop = "4px"; b.insertBefore(mk("i", "g-eq"), b.firstChild); }
/* the same parts in new colors that go together: one hue, and either its neighbor or its opposite */
function recolor(){
  var h = Math.random() * 360, o = h + (Math.random() < .5 ? 180 : 32), dark = Math.random() < .3, near = function(a, t){ var p = pxRGB(hexOf([((t % 360) + 360) % 360, .8, .5])); return a.filter(Boolean).slice().sort(function(x, y){ var d = function(q){ q = pxRGB(q); return Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) + Math.abs(q[2] - p[2]); }; return d(x) - d(y); })[0]; }, neutral = dark ? "#f4f2ec" : "#14181f", d = { paint:hexOf([h % 360, .45 + Math.random() * .5, dark ? .16 : .34 + Math.random() * .26]), wrapCol:hexOf([o % 360, .8, .52]), wrapCol2:neutral, stripeCol:Math.random() < .5 ? neutral : near(L.BRIGHT, o), caliper:near(L.BRIGHT.slice(3), o), trimCol:near(L.BRIGHT, o), lampCol:draft.lampCol ? near(L.LAMPC, o) : "", cabCol:draft.cabCol ? near(L.CABC, o) : "" };
  if (draft.lowCol) d.lowCol = Math.random() < .5 ? neutral : hexOf([h % 360, .4, .2]); if (draft.roofCol) d.roofCol = neutral; change(d, { fx:{ type:"spray" } });
}
/* a random look from what is free or already owned, so it never costs money */
function surprise(){
  var pick = function(a){ return a[Math.floor(Math.random() * a.length)]; }, d = L.stock(S.bodyIdx); d.paint = pick(L.COLOURS);
  Object.keys(L.PARTS).forEach(function(k){ var o = L.PARTS[k].filter(function(p){ return L.owns(k, p[0]); }); d[k] = Math.random() < .75 ? pick(o)[0] : d[k]; });
  ["wrapCol","wrapCol2","stripeCol","trimCol"].forEach(function(k){ d[k] = pick(L.BRIGHT); }); d.lampCol = pick(L.LAMPC); d.tailCol = Math.random() < .4 ? pick(L.TAILC) : ""; d.cabCol = Math.random() < .5 ? pick(L.CABC) : ""; d.lowCol = Math.random() < .25 ? pick(L.BRIGHT) : ""; d.rim = pick(L.RIMC); d.caliper = pick(L.BRIGHT); d.tintCol = pick(L.TINTC); d.tint = Math.random(); d.stance = -Math.random() * .9; d.roofCol = Math.random() < .35 ? pick(L.BRIGHT) : ""; d.number = Math.random() < .3 ? String(Math.floor(Math.random() * 100)) : "";
  change(d);
}

/* ---------- my tabs: the groups on the left ---------- */
var homeOf = function(g, id){ var t = tabs.find(function(x){ return x.id === id; }); return t ? t.group : g || "look"; };
function add(t){ var n = t.after ? tabs.findIndex(function(x){ return x.id === t.after; }) : -1; if (n >= 0) tabs.splice(n + 1, 0, t); else tabs.push(t); if (isOpen()) render(); }
[["paint","Paint"],["wrap","Wraps"],["wheels","Wheels"],["body","Body"],["lights","Lights"],["saved","Styles"]].forEach(function(q){ add({ id:q[0], group:"look", name:q[1], pages:PAGES[q[0]] }); });
$("gRail").innerHTML = ""; var rail = {};
function railDraw(mine, t){ alive = alive.filter(function(q){ return q[2]; }); mine.forEach(function(x){ var b = rail[x.id]; if (!b){ b = rail[x.id] = mk("button"); b.dataset.gt = x.id; if (x.pages){ var cv = b.ic = document.createElement("canvas"); b.appendChild(cv); } b.appendChild(mk("span", "", x.name)); b.addEventListener("click", function(){ goTo(x.id); }); $("gRail").appendChild(b); } if (b.ic) icon(b.ic, x.id, x === t); b.setAttribute("aria-pressed", String(x === t)); }); }
function goTo(id){ cur[group] = id; mixOpen = ""; render(); }
/* the pages of a group that this car can take */
function pagesOf(t){ var ok = t.pages.filter(function(p){ return p.show ? p.show(draft) : !p.slot || t.id !== "body" || p.id === "trim" || L.fits(S.bodyIdx, p.slot); }); return t.id === "body" && ok.length < 2 ? [] : ok; }
function pageOf(t){ var ok = pagesOf(t); return ok.find(function(p){ return p.id === sub[t.id]; }) || ok[0]; }

var PIC_OF = { wrap:"wraps" };      /* a page with another icon than its own name */

/* ---------- panel ---------- */
var api = { get car(){ return S.bodyIdx; }, refresh:function(){ render(true); }, say:tell }, seenPage = "";
function tabBtn(name, on, fn, data, mark, ic){ var b = mk("button", ic ? "ic" : "", ic ? undefined : name); if (ic){ b.appendChild(icon(document.createElement("canvas"), ic, on)); b.appendChild(mk("span", "", name)); } for (var k in data) b.dataset[k] = data[k]; b.setAttribute("aria-pressed", String(on)); if (mark) b.appendChild(mk("i")); b.addEventListener("click", fn); return b; }
function render(keep){
  if (!isOpen()) return; var looks = group === "look", mine = tabs.filter(function(t){ return t.group === group; }), t = mine.find(function(x){ return x.id === cur[group]; }) || mine[0], bar = $("gTabs"), body = $("gBody"), at = keep ? body.scrollTop : 0, bx = bar.scrollLeft, pg = null; $("uiGarage").classList.toggle("tune", !looks);
  document.querySelectorAll("[data-gg]").forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset.gg === group)); b.hidden = !tabs.some(function(x){ return x.group === b.dataset.gg; }); });
  bar.innerHTML = ""; if (looks){ railDraw(mine, t); var stock = L.stock(S.bodyIdx); pg = t.pages && pageOf(t); if (t.pages) pagesOf(t).forEach(function(p){ var k = p.slot || p.on; bar.appendChild(tabBtn(p.name, p === pg, function(){ sub[t.id] = p.id; mixOpen = ""; render(); }, { slot:p.id }, k && draft[k] !== stock[k], PIC_OF[p.id] || p.id)); }); } else mine.forEach(function(x){ bar.appendChild(tabBtn(x.name, x === t, function(){ goTo(x.id); }, { gt:x.id })); });
  bar.style.display = looks && t.pages && bar.childElementCount < 2 ? "none" : ""; bar.scrollLeft = bx; var on = bar.querySelector('[aria-pressed="true"]'); if (on){ var l = on.offsetLeft - bar.offsetLeft; if (l < bx + 20) bar.scrollLeft = l - 50; else if (l + on.offsetWidth > bx + bar.clientWidth - 20) bar.scrollLeft = l + on.offsetWidth - bar.clientWidth + 50; }
  var name = group + (t ? t.id : "") + (pg ? pg.id : "") + S.bodyIdx; if (name !== seenPage){ seenPage = name; ST.aim(looks ? pg ? pg.id === "exhaust" ? EXHAUST.of(draft, S.bodyIdx) === "none" ? "open" : "pipe" : pg.aim || "" : "" : ""); } if (!pg || pg.id !== "stk") ST.over(null); if (!pg || pg.id !== "exhaust"){ if (ST.running) S.hearRevAt = 0; ST.run(null); }
  body.classList.toggle("in", !keep && !calm.matches); if (!keep){ void body.offsetWidth; hit = ""; } thumbs = []; ST.quiet(); body.innerHTML = ""; if (t){ cur[group] = t.id; try{ if (pg) pg.render(body, api); else if (t.render) t.render(body, api); else note(body, "Body parts don't fit the " + carName() + ". Paint, wraps and lights do."); }catch(e){ console.error("garage tab " + t.id, e); body.appendChild(mk("p", "g-note", "This page could not open.")); } }
  body.scrollTop = at; $("gName").innerHTML = brandLogo(BODIES[S.bodyIdx].brand, 20) + BODIES[S.bodyIdx].name; pay(); steps(); hit = "";
}
function pickGroup(g){ group = g; render(); if (window.MENUS) document.querySelectorAll("#gHead .gstrip button").forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset.gs === g)); }); }
function step(d){
  var own = BODIES.map(function(_, i){ return i; }).filter(bodyOwned); if (own.length < 2){ tell("This is your only car. Buy more at the dealership."); return; }
  drop(); equipBody(own[(own.indexOf(S.bodyIdx) + d + own.length) % own.length], true); startDraft(); render(true); ST.show(draft, S.bodyIdx); if (window.__saveGame) __saveGame();
}
$("gPrev").addEventListener("click", function(){ step(-1); }); $("gNext").addEventListener("click", function(){ step(1); });
function drop(){ if (!draft) return; var u = L.unpaid(draft); if (u.length) try{ say("Not bought, so not fitted: " + u.map(function(p){ return p.name; }).join(", ") + "."); }catch(e){} }
function open(g, id){ group = homeOf(g, id); if (id) cur[group] = id; seenPage = ""; startDraft(); U.open("uiGarage"); shutName(); ST.reset(); ["gRoll","gNight"].forEach(function(k){ $(k).setAttribute("aria-pressed", "false"); }); $("gZoom").setAttribute("aria-pressed", "true"); ST.show(draft, S.bodyIdx); pickGroup(group); if (!raf) loop(); var back = +S.ownedLooks[L.GLOW_BACK] || 0; if (back){ delete S.ownedLooks[L.GLOW_BACK]; tell("Underglow is gone. You got your " + fmtMoney(back) + " back."); } }
function close(){ drop(); window.__lookTry = null; S.hearRevAt = 0; askText = null; U.close("uiGarage"); $("gSay").innerHTML = ""; thumbs = []; ST.reset(); done.clear(); if (window.__saveGame) __saveGame(); if (window.renderShowroom) renderShowroom(); U.sync(); }
$("gClose").addEventListener("click", close);
[["gNight","night"],["gRoll","roll"],["gZoom","zoom"]].forEach(function(p){ $(p[0]).addEventListener("click", function(){ this.setAttribute("aria-pressed", String(ST.toggle(p[1]))); }); });
/* drag the car to turn it; a tap skips the effect that is running */
function onStage(e){ var r = $("gCanvas").getBoundingClientRect(); return document.body.classList.contains("rot") ? [e.clientY - r.top, r.right - e.clientX] : [e.clientX - r.left, e.clientY - r.top]; }
var drag = null, st = $("gStage"); st.addEventListener("pointerdown", function(e){ if (drag) return; var p = onStage(e); drag = { id:e.pointerId, x:e.clientX, y:e.clientY, on:false, hold:stickHold(p[0], p[1]) }; try{ st.setPointerCapture(e.pointerId); }catch(x){} });
st.addEventListener("pointermove", function(e){ if (!drag || e.pointerId !== drag.id) return; var d = document.body.classList.contains("rot") ? e.clientY - drag.y : e.clientX - drag.x; if (!drag.on){ if (Math.abs(d) < 7 && !(drag.hold && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5)) return; drag.on = true; if (!drag.hold) ST.held("start"); } if (drag.hold){ var p = onStage(e); drag.hold.move(p[0], p[1]); return; } ST.held("move", d / 150); });
["pointerup","pointercancel"].forEach(function(n){ st.addEventListener(n, function(e){ if (!drag || e.pointerId !== drag.id) return; if (drag.hold) drag.hold.end(); else if (drag.on) ST.held("end"); else if (n === "pointerup") ST.skip(); drag = null; }); });

document.querySelectorAll("#gTools canvas").forEach(function(q){ icon(q, q.dataset.ic); var b = q.parentNode; if (/gCompare|gRoll|gNight/.test(b.id)) alive.push([q, q.dataset.ic, b, false]); });

/* ---------- every frame: the stage, then a few small pictures ---------- */
var raf = 0, wasT = 0;
function loop(t){
  raf = isOpen() ? requestAnimationFrame(loop) : 0; if (!raf) return; t = (t || performance.now()) / 1000; cashStep(clamp(t - wasT, 0, .05)); meter(); icons(clamp(t - wasT, 0, .05)); wasT = t; var cv = $("gCanvas"), w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
  if (thumbs.length && ST.pending < 3){ var end = performance.now() + 5; do { var q = thumbs.shift(); if (q[0].isConnected) thumb(q[0], q[1], q[2], q[3]); } while (thumbs.length && performance.now() < end && ST.pending < 3); }
  /* the free part of the picture: between the groups and the panel sideways, above the tools; upright the panel is below */
  var top = $("gHead").offsetHeight, up = $("gPanel").offsetTop > h * .5 || $("gPanel").offsetWidth > w * .8, L0 = up || group !== "look" ? 0 : $("gRail").offsetWidth, R0 = up ? 0 : $("gPanel").offsetWidth, more = up ? 50 : 0;
  ST.frame(cv, t, { x:L0, y:top + more, w:w - L0 - R0, h:h - top - more }, up ? 74 : 82, { look:draft, i:S.bodyIdx, up:up }); signBox();
}

/* ---------- ways in ---------- */
var hb = mk("button", "", "Customize"); hb.id = "uiCustomBtn"; $("homeCar").appendChild(hb); hb.addEventListener("click", function(){ open(); });
var pb = mk("button", "ui-btn", "Customize"); pb.id = "uiPauseCustom"; $("uiPauseGarage").insertAdjacentElement("afterend", pb); pb.addEventListener("click", function(){ open(); });
return { addTab:add, name:askName, group:pickGroup, open:open, close:close, page:function(id, p){ sub[id] = p; cur.look = id; if (group !== "look") pickGroup("look"); else render(); }, wear:change, refresh:function(){ render(true); }, get draft(){ return draft; }, pages:PAGES };
})();
