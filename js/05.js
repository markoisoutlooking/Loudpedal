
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
var FX = { paint:"spray", finish:"spray", roofCol:"down", wrap:"film", wrapCol:"quick", wrapCol2:"quick", stripe:"spray", stripeCol:"quick", number:"stick", plate:"stick", numCol:"stick", wheel:"wheels", rim:"wheels", rimFin:"wheels", rimSize:"", tyre:"wheels", caliper:"quick", calStyle:"quick", stance:"drop", trim:"quick", trimCol:"quick", glow:"glow", glowCol:"glow", lampCol:"lamp", tint:"", tintCol:"down" };
function effect(a, b, keys){ var k = keys.find(function(q){ return a[q] !== b[q]; }); if (!k) return null; if (keys.filter(function(q){ return a[q] !== b[q]; }).length > 4) return { type:"quick" };
  if (k in FX){ if (!FX[k]) return null; var tc = { stripe:b.stripeCol, wrapCol:b.wrapCol }[k]; return { type:k === "wrap" && !b.wrap || k === "stripe" && !b.stripe ? "quick" : FX[k], slot:k, col:tc }; } return { type:"part", slot:k, fresh:!!b[k] && b[k] !== "none" }; }
function change(patch, o){
  o = o || {}; var was = Object.assign({}, draft), k = Object.keys(patch); Object.assign(draft, patch); if (!k.some(function(q){ return was[q] !== draft[q]; })){ if (!o.quiet) render(true); return; }
  if (!o.live || !undo.length || undo.live !== k[0]){ if (!o.back){ undo.push(was); if (undo.length > 40) undo.shift(); redo = []; } } undo.live = o.live ? k[0] : "";
  L.wear(paidPart(draft)); pay(); ST.show(draft, S.bodyIdx, o.live ? null : o.fx || effect(was, draft, k)); if (!o.quiet) render(true); steps(); if (window.__ui) __ui.sync();
}
function startDraft(){ draft = Object.assign({}, S.look); first = draft && Object.assign({}, draft); undo = []; redo = []; pay(); steps(); }
function steps(){ $("gUndoStep").disabled = !undo.length; $("gRedoStep").disabled = !redo.length; }
function back(from, to){ if (!from.length) return; to.push(Object.assign({}, draft)); var d = from.pop(); undo.live = ""; change(d, { back:true }); steps(); }
$("gUndoStep").addEventListener("click", function(){ back(undo, redo); }); $("gRedoStep").addEventListener("click", function(){ back(redo, undo); });
/* hold Before to see how the car looked when you came in; a quick tap shows it for a moment */
(function(){ var b = $("gCompare"), on = false, t = 0, off = function(){ if (!on) return; on = false; b.setAttribute("aria-pressed", "false"); ST.show(draft, S.bodyIdx, { type:"quick" }); }; b.setAttribute("aria-pressed", "false");
  var go = function(){ if (on || !first) return; on = true; t = performance.now(); b.setAttribute("aria-pressed", "true"); ST.show(first, S.bodyIdx, { type:"quick" }); }, up = function(){ setTimeout(off, Math.max(0, 1100 - performance.now() + t)); };
  b.addEventListener("pointerdown", go); ["pointerup","pointercancel","pointerleave"].forEach(function(n){ b.addEventListener(n, up); }); b.addEventListener("click", function(){ if (!on && performance.now() - t > 1300){ go(); up(); } }); })();
function pay(){
  var u = group === "look" ? L.unpaid(draft) : [], sum = u.reduce(function(a, p){ return a + p.price; }, 0), b = $("gBuy");
  $("gPay").classList.toggle("on", !!u.length); $("gCash").textContent = fmtMoney(S.money); if (!u.length) return;
  b.textContent = S.money >= sum ? "Buy for " + fmtMoney(sum) : "You need " + fmtMoney(sum - S.money) + " more"; b.classList.toggle("no", S.money < sum);
  b.appendChild(mk("small", "", (u.length > 1 ? u.length + " parts" : u[0].name) + (S.money >= sum ? ", leaves you " + fmtMoney(S.money - sum) : ", " + fmtMoney(sum))));
}
$("gBuy").addEventListener("click", function(){
  var u = L.unpaid(draft), sum = u.reduce(function(a, p){ return a + p.price; }, 0); if (!u.length) return;
  if (S.money < sum){ tell("Not enough cash yet. Put it back, or earn more by driving."); return; }
  if (!spendMoney(sum, "parts")) return;
  u.forEach(function(p){ S.ownedLooks[p.slot + ":" + p.id] = true; }); try{ chirp(2); }catch(e){} L.wear(paidPart(draft)); pay(); render(true); ST.glint(); if (window.__ui) __ui.sync();
  tell(u.length > 1 ? "Fitted. These parts are yours for every car." : "Fitted. " + u[0].name + " is yours for every car."); if (window.__saveGame) __saveGame();
});
$("gUndo").addEventListener("click", function(){ change(paidPart(draft)); });
var sayT = 0; function tell(t){ $("gSay").innerHTML = ""; $("gSay").appendChild(mk("b", "", t)); clearTimeout(sayT); sayT = setTimeout(function(){ $("gSay").innerHTML = ""; }, 3200); }

/* ---------- small pictures of the choices, 96 by 60, painted between frames and kept ---------- */
var TW = 192, TH = 120, done = new Map(), FOCUS = { front:[.80, 330], hood:[.70, 280], roof:[.44, 250], wing:[.14, 290], skirt:[.50, 260], fender:[.30, 330], rear:[.12, 340], exhaust:[.18, 320], glow:[.5, 184], wrap:[.5, 184], stripe:[.5, 184], trim:[.5, 184], plate:[.48, 330], idea:[.5, 184] };
var TURN = { front:.48, hood:.40, wing:-.72, rear:-.88, exhaust:-.72 };
function wheelPic(c, look, slot){ var o = L.opts(look, S.bodyIdx), M = C3[BODIES[S.bodyIdx].style] || {}, kind = o.wheelKind || M.wheel || "five", near = slot === "calStyle" || slot === "tyre", r = near ? 96 : 54, x = slot === "calStyle" ? 60 : slot === "tyre" ? 130 : 96, y = slot === "tyre" ? 34 : slot === "calStyle" ? 66 : 60, g = c.createRadialGradient(96, 40, 4, 96, 60, 130); g.addColorStop(0, "#5b6674"); g.addColorStop(1, "#272d36"); c.fillStyle = g; c.fillRect(0, 0, TW, TH);
  pxDrawWheel(c, x, y, r, .3, slot === "calStyle" ? "ten" : kind, o.rim || M.rimCol && !o.wheelKind && M.rimCol || (kind === "chrome" ? "#ccd4de" : "#c3ccd6"), o.caliper || M.caliper || "#b3231b", 0, 0, 1, 0, slot === "calStyle" ? 1 : o.rimSize, slot === "calStyle" ? Object.assign({}, o.brk, { c:3, d:4 }) : o.brk); pxWheelDepth(c, r, (PX_RIMS[slot === "calStyle" ? "ten" : kind] || PX_RIMS.five).rr * (slot === "calStyle" ? 1 : o.rimSize)); }
function keep(cv, key){ var q = document.createElement("canvas"); q.width = TW; q.height = TH; q.getContext("2d").drawImage(cv, 0, 0); done.set(key, q); if (done.size > 110) done.delete(done.keys().next().value); }
function thumb(cv, look, slot, key){
  var c = cv.getContext("2d"), i = S.bodyIdx, b = BODIES[i], f = FOCUS[slot] || [.5, 170], dark = slot === "glow", o = L.opts(look, i); c.imageSmoothingEnabled = false;
  if (slot === "finish"){ var g = c.createLinearGradient(0, 0, 0, TH); g.addColorStop(0, "#69727e"); g.addColorStop(1, "#30363f"); c.fillStyle = g; c.fillRect(0, 0, TW, TH); ST.sample(c, TW, TH, look.paint, look.finish); keep(cv, key); return; }
  if (/^(wheel|rimFin|tyre|calStyle)$/.test(slot)){ wheelPic(c, look, slot); keep(cv, key); return; }
  var yaw = TURN[slot] || 0, q0 = pxSolidBox(b.style, L.opts(L.stock(i), i), yaw), bx = { l:q0.l - ({ wing:.12, rear:.07, exhaust:.07 }[slot] || 0), r:q0.r + (slot === "front" ? .06 : 0), h:q0.h, w:ST.geom(i).w }, tall = bx.h + ({ wing:.09, roof:.06, hood:.02, idea:.05 }[slot] || 0), w = f[1] > 200 ? f[1] * .84 : Math.min(f[1], 178 / bx.w, 96 / tall), gy = Math.round(/wing|roof|hood/.test(slot) ? Math.max(104, 10 + w * tall) : 106); o = Object.assign(o, { night:dark, lights:dark, time:1, wheelRot:.6, yaw:yaw });
  ST.small(b.style, look.paint, w, o, function(){ if (!cv.isConnected || S.bodyIdx !== i) return;
    var g = c.createLinearGradient(0, 0, 0, TH); (dark ? [[0, "#0d0f16"], [.74, "#1a1e29"], [.75, "#0a0c11"], [1, "#12151c"]] : [[0, "#4b5460"], [.60, "#7b8693"], [.74, "#646e7a"], [.75, "#30363f"], [1, "#20242b"]]).forEach(function(q){ g.addColorStop(q[0], q[1]); }); c.fillStyle = g; c.fillRect(0, 0, TW, TH); if (!dark){ c.fillStyle = "rgba(233,244,255,.55)"; c.fillRect(22, 5, 62, 3); c.fillRect(110, 5, 62, 3); }
    pxCar(c, Math.round(clamp(96 - w * (bx.l + (bx.r - bx.l) * f[0]), 184 - w * bx.r, 8 - w * bx.l)), gy, w, b.style, look.paint, o); keep(cv, key); });
}
function queue(cv, look, slot){ cv.width = TW; cv.height = TH; var key = [slot, S.bodyIdx, JSON.stringify(look), JSON.stringify(L.brakeKit(S.bodyIdx, look.calStyle))].join("|"), had = done.get(key); if (had){ cv.getContext("2d").drawImage(had, 0, 0); return; } thumbs.push([cv, look, slot, key]); }
/* the group icons, drawn the way the cars are: small and in dots */
var ICON = {
  paint:function(R){ R(8,3,8,3,"#c3ccd6"); R(10,1,4,2,"#f1f5f9"); R(6,6,12,3,"#8b95a5"); R(5,9,14,17,"#e2382c"); R(5,9,3,17,"#ff7a6a"); R(16,9,3,17,"#9c1f16"); R(5,14,14,5,"#f4f2ec"); [[22,1],[25,4],[29,2],[23,7],[28,8],[32,5],[26,11],[31,11]].forEach(function(p, i){ R(p[0],p[1],i % 3 ? 2 : 3,i % 3 ? 2 : 3,i % 2 ? "#ff7a6a" : "#e2382c"); }); },
  wrap:function(R){ R(3,3,22,22,"#7c3aed"); R(3,3,22,3,"#b56bf0"); [0,1,2].forEach(function(i){ for (var q = 0; q < 12; q++) R(4 + i * 8 + (q >> 1), 23 - q * 1.6, 4, 2, "#19d3c5"); }); R(25,2,8,25,"#4a2591"); R(27,2,2,25,"#c9a2ff"); R(26,0,6,3,"#8a7a62"); },
  body:function(R){ R(3,5,24,4,"#ffd21f"); R(3,5,24,1,"#fff2a8"); R(2,2,3,11,"#d9a800"); R(26,2,3,11,"#d9a800"); R(9,9,3,7,"#8b95a5"); R(19,9,3,7,"#8b95a5"); R(4,16,29,7,"#59616e"); R(4,16,29,2,"#98a3b0"); R(1,23,34,3,"#23272f"); R(5,19,5,3,"#ff3b30"); R(26,19,5,3,"#ff3b30"); },
  lights:function(R){ R(2,8,10,12,"#59616e"); R(2,8,10,2,"#98a3b0"); R(12,6,4,16,"#f4f9ff"); R(16,7,3,14,"#cfe4ff"); [[21,5,-3],[21,13,0],[21,21,3]].forEach(function(p){ for (var q = 0; q < 6; q++) R(p[0] + q * 2, p[1] + p[2] * q / 3, 2, 3, q < 4 ? "#ffd23a" : "#8f7620"); }); },
  saved:function(R){ R(4,4,28,21,"#2b313b"); R(6,6,24,17,"#38bdf8"); R(6,16,24,7,"#3c7a3a"); R(9,14,18,5,"#e2382c"); R(13,11,10,4,"#e2382c"); R(14,12,4,3,"#bfe4ff"); R(19,12,3,3,"#bfe4ff"); R(11,18,4,4,"#14171d"); R(21,18,4,4,"#14171d"); R(24,0,8,12,"#ffd21f"); R(24,10,3,4,"#ffd21f"); R(29,10,3,4,"#ffd21f"); }
};
function icon(cv, id){ cv.width = 72; cv.height = 56; var c = cv.getContext("2d"); c.clearRect(0, 0, 72, 56); if (id === "wheels"){ pxDrawWheel(c, 36, 28, 26, .3, "five", "#f1f5f9", "#e2382c", 0, 0, 1, 0, 1, { c:2, d:3, t:"drill", s:"" }); return; } if (ICON[id]) ICON[id](function(x, y, w, h, f){ c.fillStyle = f; c.fillRect(Math.round(x * 2), Math.round(y * 2), w * 2, h * 2); }); }

/* ---------- the player's name on the neon sign ---------- */
var tidy = function(v){ return String(v || "").normalize("NFD").toUpperCase().replace(/[^A-Z0-9 -]/g, "").replace(/ +/g, " ").trim().slice(0, 10).trim(); };
function askName(){ $("gNameIn").value = S.playerName || ""; $("gNameNote").textContent = "Up to 10 letters or numbers. Leave it empty for MY GARAGE."; $("gNameBox").classList.add("on"); $("gNameIn").focus(); }
function shutName(){ $("gNameBox").classList.remove("on"); $("gNameIn").blur(); }
$("gSign").addEventListener("click", askName); $("gNameNo").addEventListener("click", shutName);
function signBox(){ var b = ST.signBox(), el = $("gSign"); if (!b){ el.style.display = "none"; return; } el.style.display = ""; var z = el.style; z.left = b.x + "px"; z.top = b.y + "px"; z.width = b.w + "px"; z.height = b.h + "px"; }
$("gNameBox").addEventListener("submit", function(e){
  e.preventDefault(); var v = $("gNameIn").value, n = tidy(v); if (v.trim() && !n){ $("gNameNote").textContent = "The sign can only light up letters A to Z and numbers. Try another name."; return; }
  S.playerName = n; if (window.__saveGame) __saveGame(); shutName(); render(true); tell(n ? "The sign now says " + n + "'S GARAGE." : "The sign now says MY GARAGE."); });
["keydown","keyup"].forEach(function(k){ $("gNameBox").addEventListener(k, function(e){ e.stopPropagation(); }); });      /* typing must not press the game's keys */

/* ---------- pieces of a page ---------- */
function head(el, t, r){ var h = mk("div", "g-h" + (el.childElementCount ? "" : " g-first"), t); if (r) h.appendChild(mk("span", "", r)); el.appendChild(h); }
function cards(el, slot, big){
  var g = mk("div", "g-grid" + (big ? " big" : "")); L.PARTS[slot].forEach(function(p){
    var b = mk("button", "g-card"), cv = document.createElement("canvas"), patch = slot === "wrap" && p[0] !== draft.wrap ? L.wrapStart(p[0], draft.paint) : {}; patch[slot] = p[0]; queue(cv, Object.assign({}, draft, patch), slot);
    b.appendChild(cv); b.appendChild(document.createTextNode(p[1])); var on = draft[slot] === p[0], own = L.owns(slot, p[0]);
    b.appendChild(mk("small", own ? "" : "buy", !own ? (on ? "Trying, " : "") + fmtMoney(p[2]) : on ? "Fitted" : p[2] ? "Owned" : "Free")); b.setAttribute("aria-pressed", String(on)); b.dataset.part = slot + ":" + p[0];
    b.addEventListener("click", function(){ if (ST.busy) ST.skip(); change(patch); }); g.appendChild(b); });
  el.appendChild(g);
}
var hexOf = function(h){ return "#" + pxHsl(h[0], h[1], h[2]).map(function(n){ return clamp(n, 0, 255).toString(16).padStart(2, "0"); }).join(""); };
function colours(el, key, list, noneText){
  var g = mk("div", "g-dots"), v = draft[key], hit = false, mine = key === "paint" ? (S.paintMix || []).filter(function(h){ return /^#[0-9a-f]{6}$/.test(h) && list.indexOf(h) < 0; }).slice(0, 6) : [];
  list.concat(mine).forEach(function(h){ var b = mk("button", h ? "" : "none", h ? "" : noneText || "Stock"); if (h) b.style.background = h; if (v === h) hit = true; b.setAttribute("aria-pressed", String(v === h)); b.setAttribute("aria-label", h ? NAMES[h] || "Color " + h : noneText || "Stock"); b.addEventListener("click", function(){ var p = {}; p[key] = h; mixOpen = ""; if (ST.busy) ST.skip(); change(p); }); g.appendChild(b); });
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
    { id:"roofcol", name:"Roof", aim:"roofCol", render:function(el){ head(el, "Roof color"); colours(el, "roofCol", [""].concat(L.BRIGHT), "Body"); } }],
  wrap:[
    { id:"wrap", name:"Wraps", aim:"wrap", slot:"wrap", render:function(el){ cards(el, "wrap"); } },
    { id:"colors", name:"Colors", aim:"wrap", show:function(d){ return d.wrap && d.wrap !== "carbon" || d.stripe; }, render:function(el){ var one = /^(fade|checker|tiger|halftone)$/.test(draft.wrap); if (draft.wrap && draft.wrap !== "carbon"){ head(el, one ? "Wrap color" : "First wrap color"); colours(el, "wrapCol", L.BRIGHT); if (!one){ head(el, "Second wrap color"); colours(el, "wrapCol2", L.BRIGHT); } } if (draft.stripe){ head(el, "Stripe color"); colours(el, "stripeCol", L.BRIGHT); } } },
    { id:"stripe", name:"Stripes", aim:"stripe", slot:"stripe", render:function(el){ cards(el, "stripe"); } },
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
  body:[["front","Front"],["hood","Hood"],["roof","Roof"],["wing","Wing"],["skirt","Skirts"],["fender","Fenders"],["rear","Rear"],["exhaust","Exhaust"]].map(function(q){ return { id:q[0], name:q[1], aim:q[0], slot:q[0], render:function(el){ cards(el, q[0]); } }; })
    .concat([{ id:"trim", name:"Color", aim:"trim", slot:"trim", render:function(el){ head(el, "Color of added parts"); cards(el, "trim"); if (draft.trim === "accent"){ head(el, "Your color"); colours(el, "trimCol", L.BRIGHT); } } }]),
  lights:[
    { id:"glow", name:"Underglow", aim:"glow", slot:"glow", render:function(el){ cards(el, "glow"); if (draft.glow && draft.glow !== "rainbow"){ head(el, "Color of the light"); colours(el, "glowCol", L.NEON); } } },
    { id:"lamp", name:"Headlights", aim:"lamp", on:"lampCol", render:function(el){ head(el, "Headlight color"); colours(el, "lampCol", L.LAMPC); } },
    { id:"tint", name:"Windows", aim:"tint", on:"tintCol", render:function(el){ head(el, "Window tint", Math.round(draft.tint * 100) + "%"); var g = mk("div", "g-num"); [["Clear", 0], ["Factory", .35], ["Dark", .7], ["Limo", 1]].forEach(function(p){ var b = mk("button", "wide", p[0]); b.style.gridColumn = "span 3"; b.addEventListener("click", function(){ change({ tint:p[1] }, { fx:{ type:"down" } }); }); g.appendChild(b); }); el.appendChild(g);
      var t = slider(el, "Tint", 0, 100, draft.tint * 100, function(x){ change({ tint:x / 100 }, { live:true, quiet:true }); return x + "%"; }); t.out.textContent = Math.round(draft.tint * 100) + "%"; head(el, "Tint color"); colours(el, "tintCol", L.TINTC, "Clear"); } }],
  saved:[
    { id:"ideas", name:"Ready made", render:function(el){
      var two = mk("div", "g-two"), a = mk("button", "ui-btn", "Surprise me"), f = mk("button", "ui-btn", "Factory look"); two.appendChild(a); two.appendChild(f); two.style.marginTop = "4px"; el.appendChild(two); a.addEventListener("click", surprise); f.addEventListener("click", function(){ change(L.stock(S.bodyIdx)); tell("Back to how it left the factory. You still own your parts."); });
      head(el, "Whole looks", "Try one on"); var g = mk("div", "g-grid big"); L.IDEAS.forEach(function(q){ var d = L.idea(q, S.bodyIdx), b = mk("button", "g-card"), cv = document.createElement("canvas"), sum = L.unpaid(d).reduce(function(n, p){ return n + p.price; }, 0), on = Object.keys(d).every(function(k){ return draft[k] === d[k]; }); queue(cv, d, "idea"); b.appendChild(cv); b.appendChild(document.createTextNode(q.name)); b.appendChild(mk("small", sum ? "buy" : "", sum ? fmtMoney(sum) : on ? "On the car" : "All yours")); b.dataset.idea = q.id; b.setAttribute("aria-pressed", String(on)); b.addEventListener("click", function(){ if (ST.busy) ST.skip(); change(d); }); g.appendChild(b); }); el.appendChild(g); } },
    { id:"mine", name:"My looks", render:function(el){
      head(el, "Saved looks", "Work on any car");
      for (var n = 0; n < 8; n++) (function(n){ if (n > 3 && !S.lookSlots[n] && !S.lookSlots[n - 1]) return; var r = mk("div", "g-slot"), cv = document.createElement("canvas"), s = S.lookSlots[n], b1 = mk("button", "ui-btn", "Wear it"), b2 = mk("button", "ui-btn", s ? "Replace" : "Save here"); cv.width = TW; cv.height = TH; if (s) queue(cv, s, "idea"); r.appendChild(cv); b1.disabled = !s; r.appendChild(b1); r.appendChild(b2); el.appendChild(r); var sure = 0;
        b1.addEventListener("click", function(){ change(Object.assign({}, S.lookSlots[n])); }); b2.addEventListener("click", function(){ if (s && !sure){ sure = 1; b2.textContent = "Sure?"; setTimeout(function(){ sure = 0; b2.textContent = "Replace"; }, 2600); return; } while (S.lookSlots.length < n) S.lookSlots.push(null); S.lookSlots[n] = Object.assign({}, S.look); if (window.__saveGame) __saveGame(); render(true); tell("Look saved."); }); })(n); } },
    { id:"sign", name:"Sign", render:function(el){ head(el, "Garage sign", (S.playerName ? S.playerName + "'S" : "MY") + " GARAGE"); button(el, S.playerName ? "Change the name" : "Put your name on the sign", askName, "gNameOpen"); } }]
};
/* a random look from what is free or already owned, so it never costs money */
function surprise(){
  var pick = function(a){ return a[Math.floor(Math.random() * a.length)]; }, d = L.stock(S.bodyIdx); d.paint = pick(L.COLOURS);
  Object.keys(L.PARTS).forEach(function(k){ var o = L.PARTS[k].filter(function(p){ return L.owns(k, p[0]); }); d[k] = Math.random() < .75 ? pick(o)[0] : d[k]; });
  ["wrapCol","wrapCol2","stripeCol","trimCol"].forEach(function(k){ d[k] = pick(L.BRIGHT); }); d.glowCol = pick(L.NEON); d.rim = pick(L.RIMC); d.caliper = pick(L.BRIGHT); d.lampCol = pick(L.LAMPC); d.tintCol = pick(L.TINTC); d.tint = Math.random(); d.stance = -Math.random() * .9; d.roofCol = Math.random() < .35 ? pick(L.BRIGHT) : ""; d.number = Math.random() < .3 ? String(Math.floor(Math.random() * 100)) : "";
  change(d);
}

/* ---------- my tabs: the groups on the left ---------- */
var homeOf = function(g, id){ var t = tabs.find(function(x){ return x.id === id; }); return t ? t.group : g || "look"; };
function add(t){ var n = t.after ? tabs.findIndex(function(x){ return x.id === t.after; }) : -1; if (n >= 0) tabs.splice(n + 1, 0, t); else tabs.push(t); if (isOpen()) render(); }
[["paint","Paint"],["wrap","Wraps"],["wheels","Wheels"],["body","Body"],["lights","Lights"],["saved","Styles"]].forEach(function(q){ add({ id:q[0], group:"look", name:q[1], pages:PAGES[q[0]] }); });
$("gRail").innerHTML = ""; var rail = {};
function railDraw(mine, t){ mine.forEach(function(x){ var b = rail[x.id]; if (!b){ b = rail[x.id] = mk("button"); b.dataset.gt = x.id; if (x.pages){ var cv = document.createElement("canvas"); icon(cv, x.id); b.appendChild(cv); } b.appendChild(mk("span", "", x.name)); b.addEventListener("click", function(){ goTo(x.id); }); $("gRail").appendChild(b); } b.setAttribute("aria-pressed", String(x === t)); }); }
function goTo(id){ cur[group] = id; mixOpen = ""; render(); }
/* the pages of a group that this car can take */
function pagesOf(t){ var ok = t.pages.filter(function(p){ return p.show ? p.show(draft) : !p.slot || t.id !== "body" || p.id === "trim" || L.fits(S.bodyIdx, p.slot); }); return t.id === "body" && ok.length < 2 ? [] : ok; }
function pageOf(t){ var ok = pagesOf(t); return ok.find(function(p){ return p.id === sub[t.id]; }) || ok[0]; }

/* ---------- panel ---------- */
var api = { get car(){ return S.bodyIdx; }, refresh:function(){ render(true); }, say:tell }, seenPage = "";
function tabBtn(name, on, fn, data, mark){ var b = mk("button", "", name); for (var k in data) b.dataset[k] = data[k]; b.setAttribute("aria-pressed", String(on)); if (mark) b.appendChild(mk("i")); b.addEventListener("click", fn); return b; }
function render(keep){
  if (!isOpen()) return; var looks = group === "look", mine = tabs.filter(function(t){ return t.group === group; }), t = mine.find(function(x){ return x.id === cur[group]; }) || mine[0], bar = $("gTabs"), body = $("gBody"), at = keep ? body.scrollTop : 0, bx = bar.scrollLeft, pg = null; $("uiGarage").classList.toggle("tune", !looks);
  document.querySelectorAll("[data-gg]").forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset.gg === group)); b.hidden = !tabs.some(function(x){ return x.group === b.dataset.gg; }); });
  bar.innerHTML = ""; if (looks){ railDraw(mine, t); var stock = L.stock(S.bodyIdx); pg = t.pages && pageOf(t); if (t.pages) pagesOf(t).forEach(function(p){ var k = p.slot || p.on; bar.appendChild(tabBtn(p.name, p === pg, function(){ sub[t.id] = p.id; mixOpen = ""; render(); }, { slot:p.id }, k && draft[k] !== stock[k])); }); } else mine.forEach(function(x){ bar.appendChild(tabBtn(x.name, x === t, function(){ goTo(x.id); }, { gt:x.id })); });
  bar.style.display = looks && t.pages && bar.childElementCount < 2 ? "none" : ""; bar.scrollLeft = bx; var on = bar.querySelector('[aria-pressed="true"]'); if (on){ var l = on.offsetLeft - bar.offsetLeft; if (l < bx + 20) bar.scrollLeft = l - 50; else if (l + on.offsetWidth > bx + bar.clientWidth - 20) bar.scrollLeft = l + on.offsetWidth - bar.clientWidth + 50; }
  var name = group + (t ? t.id : "") + (pg ? pg.id : "") + S.bodyIdx; if (name !== seenPage){ seenPage = name; ST.aim(looks ? pg ? pg.aim || "" : "" : ""); }
  thumbs = []; ST.quiet(); body.innerHTML = ""; if (t){ cur[group] = t.id; try{ if (pg) pg.render(body, api); else if (t.render) t.render(body, api); else note(body, "Body parts don't fit the " + carName() + ". Paint, wraps, lights and underglow do."); }catch(e){ console.error("garage tab " + t.id, e); body.appendChild(mk("p", "g-note", "This page could not open.")); } }
  body.scrollTop = at; $("gName").innerHTML = brandLogo(BODIES[S.bodyIdx].brand, 20) + BODIES[S.bodyIdx].name; pay(); steps();
}
function pickGroup(g){ group = g; render(); if (window.MENUS) document.querySelectorAll("#gHead .gstrip button").forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset.gs === g)); }); }
function step(d){
  var own = BODIES.map(function(_, i){ return i; }).filter(bodyOwned); if (own.length < 2){ tell("This is your only car. Buy more at the dealership."); return; }
  drop(); equipBody(own[(own.indexOf(S.bodyIdx) + d + own.length) % own.length], true); startDraft(); render(true); ST.show(draft, S.bodyIdx); if (window.__saveGame) __saveGame();
}
$("gPrev").addEventListener("click", function(){ step(-1); }); $("gNext").addEventListener("click", function(){ step(1); });
function drop(){ if (!draft) return; var u = L.unpaid(draft); if (u.length) try{ say("Not bought, so not fitted: " + u.map(function(p){ return p.name; }).join(", ") + "."); }catch(e){} }
function open(g, id){ group = homeOf(g, id); if (id) cur[group] = id; seenPage = ""; startDraft(); U.open("uiGarage"); shutName(); ST.reset(); ["gRoll","gNight"].forEach(function(k){ $(k).setAttribute("aria-pressed", "false"); }); $("gZoom").setAttribute("aria-pressed", "true"); ST.show(draft, S.bodyIdx); pickGroup(group); if (!S.playerName) tell("Tap the neon sign to put your name on it."); if (!raf) loop(); }
function close(){ drop(); U.close("uiGarage"); $("gSay").innerHTML = ""; thumbs = []; ST.reset(); done.clear(); if (window.__saveGame) __saveGame(); if (window.renderShowroom) renderShowroom(); U.sync(); }
$("gClose").addEventListener("click", close);
[["gNight","night"],["gRoll","roll"],["gZoom","zoom"]].forEach(function(p){ $(p[0]).addEventListener("click", function(){ this.setAttribute("aria-pressed", String(ST.toggle(p[1]))); }); });
/* drag the car to turn it; a tap skips the effect that is running */
var drag = null, st = $("gStage"); st.addEventListener("pointerdown", function(e){ if (drag || e.target.closest("button")) return; drag = { id:e.pointerId, x:e.clientX, y:e.clientY, on:false }; try{ st.setPointerCapture(e.pointerId); }catch(x){} });
st.addEventListener("pointermove", function(e){ if (!drag || e.pointerId !== drag.id) return; var d = document.body.classList.contains("rot") ? e.clientY - drag.y : e.clientX - drag.x; if (!drag.on){ if (Math.abs(d) < 7) return; drag.on = true; ST.held("start"); } ST.held("move", d / 150); });
["pointerup","pointercancel"].forEach(function(n){ st.addEventListener(n, function(e){ if (!drag || e.pointerId !== drag.id) return; if (drag.on) ST.held("end"); else if (n === "pointerup") ST.skip(); drag = null; }); });

/* ---------- every frame: the stage, then a few small pictures ---------- */
var raf = 0;
function loop(t){
  raf = isOpen() ? requestAnimationFrame(loop) : 0; if (!raf) return; t = (t || performance.now()) / 1000; var cv = $("gCanvas"), w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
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
