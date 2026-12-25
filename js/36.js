
window.PARTS_STORE = (function(){
"use strict";
var $ = function(id){ return document.getElementById(id); }, U = window.__ui, W = WORKSHOP, T = window.__tune, BOX = window.__box, snd = W.snd;
var mk = function(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
var isOpen = function(){ return $("uiStore").classList.contains("open"); };
var CATS = [
  { id:"engine", name:"Engines", pic:["engine", "v8"] }, { id:"gearbox", name:"Gearboxes", pic:["gearbox", "manual"] }, { id:"power", name:"Engine parts", pic:["forged", 1], list:["ecu","air","exh","cams","forged","cool","e85"] },
  { id:"boost", name:"Turbo and nitrous", pic:["turbo", 2], list:["kit","turbo","nos","meth"] }, { id:"drive", name:"Gears and clutch", pic:["box", 3], list:["box","clutch","diff"] }, { id:"brakes", name:"Brakes", pic:["disc", 2], list:["cal","disc","pads","duct"] },
  { id:"tire", name:"Tires", pic:["tire", "sport"] }, { id:"body", name:"Body and springs", pic:["susp", 3], list:["susp","weight","aero","cage"] }, { id:"used", name:"Used and extras", pic:["air", 0] } ];
var cat = null, part = null, sel = null, note = "", sold = 0, hits = [], shelfKey = "", shelfCv = document.createElement("canvas"), tv = null, clerk = { x:0, to:0 };
function catOf(k){ return CATS.find(function(c){ return c.id === k || c.list && c.list.indexOf(k) >= 0; }); }
function sells(c){ return c.id === "engine" ? ENGINE_LIST.order() : c.id === "gearbox" ? eng().electric ? [] : ["manual","auto"] : c.id === "tire" ? Object.keys(T.TIRES) : (c.list || []).filter(T.useful); }
/* engines, gearboxes and tires are things of one kind; the other pages hold parts that come in stages */
function flat(c){ return c && !c.list; }
function has(k, n){ return W.yours(k).indexOf(n) >= 0; }
function tired(k, n){                                      /* yours, but worn enough that a brand new one makes sense */
  if (k === "engine"){ if (n === eng().id) return S.engBlown || S.engDmg > 30 || S.pistonBroken; var e = CARS.shelf("eng", n); return !!e && (e.engBlown || e.engDmg > 30 || e.pistonBroken); }
  if (k === "gearbox") return n === BOX.fitted() && (S.boxBroken || S.gearboxDmg > .3); return false; }
function waitsNew(k, n){ return T.waiting()["new_" + k] === n; }
function price(k, n){
  if (k === "engine") return has(k, n) ? tired(k, n) && !waitsNew(k, n) ? engPrice(n) : 0 : engPrice(n);
  if (k === "gearbox") return has(k, n) ? tired(k, n) && !waitsNew(k, n) ? BOX.price(n) : 0 : BOX.cost(n);
  return T.costTo(k, n); }
function engPrice(id){ return (ENGINE_SHOP[id] || { price:900 }).price; }
function state(k, n){ return waitsNew(k, n) ? "On your shelf, new" : n === W.inCar(k) ? tired(k, n) ? "In the car, worn" : "In the car" : has(k, n) ? "On your shelf" : fmtMoney(price(k, n)); }
function buy(k, n){
  if (!bodyOwned(S.bodyIdx)){ tell("This is a test drive. Buy the car first."); return false; }
  var c = price(k, n); if (!c) return true; if (S.money < c){ snd("no"); tell("You need " + fmtMoney(c - S.money) + " more."); return false; }
  if (k === "engine"){ if (!spendMoney(c, W.choiceName(k, n))) return false; if (has(k, n)) T.waiting().new_engine = n; S.ownedEngines[n] = true; T.waiting().engine = n; buildEnginePicker(); renderShop(); }
  else if (k === "gearbox"){ if (has(k, n)){ if (!spendMoney(c, "a new gearbox")) return false; T.waiting().new_gearbox = n; T.waiting().gearbox = n; } else if (!BOX.stockUp(n)) return false; }
  else if (!T.stock(k, n)) return false;
  sold = 1; snd("buy"); if (window.__saveGame) __saveGame(); return true;
}

/* ---------- the panel ---------- */
function tell(t){ note = t; render(); }
function go(cls, name, small, cost, fn){ var b = mk("button", "w-go " + cls), l = mk("div", "", name); l.appendChild(mk("small", "", small)); b.appendChild(l); if (cost) b.appendChild(mk("b", "", fmtMoney(cost))); if (cost && S.money < cost) b.classList.add("no"); b.addEventListener("click", fn); $("sFoot").appendChild(b); return b; }
function render(){
  if (!isOpen()) return; var B = $("sBody"), F = $("sFoot"), at = B.scrollTop, same = B.dataset.at === [cat && cat.id, part].join(); B.dataset.at = [cat && cat.id, part].join(); B.innerHTML = F.innerHTML = ""; $("sCash").textContent = fmtMoney(S.money); $("sClose").textContent = cat ? "Back" : "Done"; tvFor();
  $("sTitle").textContent = part ? flat(cat) ? W.choiceName(cat.id, sel) : W.kindName(part) : cat ? cat.name : "For your " + BODIES[S.bodyIdx].name; $("sTitle").style.fontSize = $("sTitle").textContent.length > 18 ? "21px" : "";
  if (note){ var q = mk("p", "w-text", note); q.id = "sNote"; q.setAttribute("role", "status"); q.style.color = "var(--accent)"; B.appendChild(q); note = ""; }
  if (part) detail(B); else if (cat) list(B); else { var g = mk("div", "s-cats"); CATS.forEach(function(c){ var b = mk("button", "s-cat"); b.dataset.cat = c.id; b.appendChild(W.pic(c.pic[0], c.pic[1], 92, 58)); b.appendChild(document.createTextNode(c.name)); b.addEventListener("click", function(){ enter(c); }); g.appendChild(b); }); B.appendChild(g);
    var n = W.waits().length; if (n) go("hot", "Fit what you bought", n + (n > 1 ? " parts are" : " part is") + " on your shelf", 0, function(){ close(); W.open("fit"); }); }
  B.scrollTop = same ? at : 0;
}
function enter(c){ cat = c; part = sel = null; snd("ok", { gain:.4 }); render(); }
function row(B, k, n, name, small, right, fn){ var b = mk("button", "w-row pic"); b.dataset.item = k + ":" + n; b.appendChild(W.pic(k, n, 70, 44)); b.appendChild(mk("b", "", name)); b.appendChild(mk("span", "", small)); b.appendChild(mk("em", "", right)); b.addEventListener("click", fn); B.appendChild(b); }
function list(B){
  var c = cat, l = sells(c);
  if (c.id === "used"){ var xs = SHOP_ITEMS.filter(function(x){ return !/^eng_/.test(x.id); }); xs.forEach(function(x){ row(B, x.id, 1, x.name, x.desc, x.can() ? fmtMoney(x.price) : x.id === "ext" ? "Full" : "Yours", function(){ if (!x.can()) return tell(x.id === "ext" ? "Your extinguisher is full." : "You have this already."); if (S.money < x.price){ snd("no"); return tell("You need " + fmtMoney(x.price - S.money) + " more."); } if (!spendMoney(x.price, x.name)) return; x.buy(); snd("buy"); renderShop(); if (window.__saveGame) __saveGame(); tell(x.name + ": it's in your car."); }); }); B.appendChild(mk("div", "w-sub", "Used parts")); var j = junkFix(); B.appendChild(mk("p", "w-text", j ? "Someone took a used part off a wreck. It fits your car: " + j[0] + "." : "Nothing on your car is worn, so there is nothing to buy here.")); B.appendChild(mk("p", "w-text dim", "About 6 in 10 are good. A good one goes straight in and takes away most of the wear. A bad one is money gone.")); if (j) go("hot", "Buy the used part", "No returns", 180, function(){ if (S.money < 180){ snd("no"); return tell("You need " + fmtMoney(180 - S.money) + " more."); } var t = buyJunk(); if (t){ snd(/^Good/.test(t) ? "buy" : "metal_drop"); tell(t); } }); return; }
  if (!l.length) B.appendChild(mk("p", "w-text", "Electric cars have one speed, so there is no gearbox to swap."));
  if (flat(c)) l.forEach(function(n){ var e = c.id === "engine" && ENGINES.find(function(x){ return x.id === n; }); row(B, c.id, n, W.choiceName(c.id, n), e ? peakStats(e).pp + " hp" + (n === factoryEngine(S.bodyIdx) ? ", this car's own" : "") : c.id === "tire" ? T.TIRES[n].note : n === "auto" ? "Shifts by itself" : "You shift", has(c.id, n) ? n === W.inCar(c.id) ? "In car" : "Yours" : fmtMoney(price(c.id, n)), function(){ show(c.id, n); }); });
  else l.forEach(function(k){ var n = W.inCar(k), max = T.PARTS[k].pick ? 0 : T.PARTS[k].stages.length, next = T.PARTS[k].pick ? [1, 2].find(function(x){ return !T.owns(T.now(), k, x); }) : (T.now().own[k] || 0) < max ? (T.now().own[k] || 0) + 1 : 0; row(B, k, n || 1, W.kindName(k), "In the car: " + W.choiceName(k, n).toLowerCase(), next ? fmtMoney(T.costTo(k, next)) : "Yours", function(){ show(k, next || n); }); });
}
function show(k, n){ cat = catOf(k); part = k; sel = n; snd("jack", { gain:.4 }); render(); }
function detail(B){
  var k = part, one = flat(cat), l = one ? [] : [0].concat(T.PARTS[k].stages.map(function(_, i){ return i + 1; })), cur = W.inCar(k), t = T.now();
  if (!one){ B.appendChild(mk("p", "w-text dim s-note", T.PARTS[k].note)); var g = mk("div", "w-pics"); l.forEach(function(n){ if (!n && !cur) return; var b = mk("button"); b.dataset.stage = n; b.setAttribute("aria-pressed", String(n === sel)); b.appendChild(W.pic(k, n, 76, 44)); b.appendChild(document.createTextNode(W.choiceName(k, n))); b.appendChild(mk("small", "", state(k, n))); b.addEventListener("click", function(){ sel = n; snd("ok", { gain:.4 }); render(); }); g.appendChild(b); }); B.appendChild(g); }
  var p = mk("p", "w-text");
  if (k === "engine"){ var e = ENGINES.find(function(x){ return x.id === sel; }), d = e.desc.split("· ")[1] || e.desc, h = mk("button", "s-hear", "Hear it rev"); h.dataset.hear = sel; h.addEventListener("click", function(){ ENGINE_LIST.hear(sel); }); B.appendChild(h); B.appendChild(ENGINE_INFO.button(sel, "Engine info")); p.textContent = peakStats(e).pp + " hp, " + (e.electric ? "no gears" : "red line " + e.redline.toLocaleString("en-US") + " rpm") + ". " + d.replace(/^./, function(x){ return x.toUpperCase(); }) + "."; B.appendChild(p); B.appendChild(mk("p", "w-text dim", BOX.brings(sel))); }
  else if (k === "gearbox"){ p.textContent = sel === "auto" ? "It shifts by itself: pick D and drive." : "You shift: clutch in, pick a gear, ease it out."; B.appendChild(p); B.appendChild(mk("p", "w-text dim", BOX.story() + " One you buy stays with this car.")); }
  else { p.innerHTML = sel === cur ? "This is what is in the car now." : T.diff(T.stats(), T.stats(T.withPart(k, sel))) || (k === "tire" ? T.TIRES[sel].note : k === "nos" ? "Extra power while you hold the button." : "Helps on the road more than in these numbers."); B.appendChild(p); if (k === "tire") B.appendChild(mk("p", "w-text dim", "Buy a set once, then swap whenever you like.")); }
  var c = price(k, sel), lab = W.labour(k);
  if (c){
    if (has(k, sel)) B.appendChild(mk("p", "w-text dim", "Yours is worn out. This is a brand new one."));
    go("hot", "Buy it", "It goes on your shelf", c, function(){ if (buy(k, sel)) tell("Bought. It is on your shelf, ready to go in."); });
    go("", "Buy it and have it fitted", fmtMoney(lab) + " of that is labour", c + lab, function(){ if (S.money < c + lab){ snd("no"); return tell("You need " + fmtMoney(c + lab - S.money) + " more."); } var key = k, n = sel; if (buy(key, n)){ shut(); W.fitNow(key, n); } });
  } else if (sel !== cur || waitsNew(k, sel)) go("hot", "Fit it in the garage", "It is on your shelf", 0, function(){ var n = sel; close(); W.open("fit", k, n); });
}

/* ---------- the screen on the wall: the part at work in your own car ---------- */
function tvFor(){
  var b = $("sTv"), key = part ? part + sel + W.inCar(part) : ""; b.classList.toggle("on", !!part); if (tv && tv.key === key && tv.cv.isConnected) return; b.innerHTML = ""; tv = null; if (!part) return;
  var k = part, kind = k === "gearbox" ? "gate" : k === "engine" || cat.id === "power" || cat.id === "boost" ? "engine" : cat.id === "brakes" ? "brake" : cat.id === "drive" ? "drive" : "chassis", cv = mk("canvas"); if (kind === "gate"){ cv.width = 98; cv.height = 60; cv.style.imageRendering = "pixelated"; }
  var t = k === "engine" || k === "gearbox" ? T.now() : T.withPart(k, sel); b.appendChild(cv); tv = { key:key, cv:cv, kind:kind, t:t, E:k === "engine" ? ENGINES.find(function(e){ return e.id === sel; }) : kind === "engine" ? T.engine(t) : null, mark:typeof sel === "number" ? k : "", demo:true, fill:true };
}
var odd = 0;
function drawTv(){ if (!tv || !tv.cv.clientWidth) return; odd ^= 1; if (tv.kind === "gate") BOX.gate(tv.cv, sel); else if (tv.kind === "engine") drawEngineBay(tv); else if (odd) (tv.kind === "brake" ? drawBrakeView : tv.kind === "drive" ? drawDriveView : drawChassisView)(tv); }

/* ---------- the shop itself ---------- */
var K = null, kc = null, SK = null, dots = 1, fine = 1, slow = .016, eased = 0;
function at(K, k, n, x, y, s, t){ var c = K.c; c.save(); c.translate(x, y); c.scale(s, s); PART_ART.item(K, k, n, t); c.restore(); }
function goods(){ if (!cat) return CATS.filter(function(c){ return c.id !== "used"; }).reduce(function(a, c){ return a.concat(c.list ? c.list.filter(T.useful).map(function(k){ return [k, 1 + a.length % 3 > T.PARTS[k].stages.length ? 1 : 1 + a.length % 3]; }) : sells(c).slice(0, 4).map(function(n){ return [c.id, n]; })); }, []);
  if (cat.id === "used") return [["chains", 1], ["jump", 1], ["ext", 1], ["air", 0], ["tire", "street"], ["susp", 0], ["weight", 0], ["disc", 1], ["clutch", 0]];
  if (flat(cat)) return sells(cat).map(function(n){ return [cat.id, n]; }); return sells(cat).reduce(function(a, k){ return a.concat(T.PARTS[k].stages.map(function(_, i){ return [k, i + 1]; })); }, []); }
/* the store is one detailed picture, 1536 x 1024. ROWS: its four shelves, SHOWN: what stands on them. A department clears the shelves and puts its own parts there; the result is kept until something changes */
var RM = SHOP_ROOM, ROWS = [[26, 186], [204, 346], [366, 494], [512, 628]], CY = 652, shot = null;
var SHOWN = [["engine", 0, 376, 106], ["engine", 1, 670, 106], ["engine", 2, 970, 106], ["engine", 3, 1270, 106], ["gearbox", "manual", 326, 278], ["gearbox", "auto", 532, 278], ["turbo", 1, 742, 278], ["cool", 2, 988, 278], ["exh", 1, 1204, 278], ["exh", 2, 1364, 278], ["forged", 1, 332, 432], ["cams", 1, 588, 432], ["nos", 1, 776, 432], ["clutch", 1, 954, 432], ["box", 1, 1170, 432], ["box", 2, 1330, 432], ["disc", 2, 280, 578], ["cal", 1, 400, 578], ["susp", 3, 676, 578], ["tire", "sport", 900, 578], ["tire", "street", 1240, 578]];
function shop(w, h, cy){
  var im = RM.img("store"), at0 = RM.atlas(), key = [w, h, cat && cat.id, eng().id, S.bodyIdx, !!part, dots.toFixed(2), RM.sky(), !!im, !!at0].join(); if (key === shelfKey) return shelfCv; shelfKey = key; shelfCv.width = Math.round(w * dots); shelfCv.height = Math.round(h * dots); var c = shelfCv.getContext("2d"), s = Math.max(w / 1536, h / 1024), i; hits = []; c.setTransform(dots, 0, 0, dots, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
  shot = { s:s, x:function(v){ return v * s + (w - 1536 * s) * .15; }, y:function(v){ return v * s + Math.min(0, (h - 1024 * s) * .4); } }; if (!im) return shelfCv; var X = shot.x, Y = shot.y, L = RM.light(); SK = engKit(c); c.drawImage(im, X(0), Y(0), 1536 * s, 1024 * s);
  if (cat || part){ ROWS.forEach(function(r){ c.fillStyle = SK.lin(0, Y(r[0]), 0, Y(r[1]), ["#6b5136", "#2c231b", "#1a1613"]); c.fillRect(X(224), Y(r[0]), 1222 * s, (r[1] - r[0]) * s); c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = SK.lin(0, Y(r[0]), 0, Y(r[0] + 70), ["rgba(255,196,120,.55)", "rgba(255,170,90,0)"]); c.fillRect(X(224), Y(r[0]), 1222 * s, 70 * s); c.restore(); }); }
  if (cat && !part){ var l = goods(), rows = Math.min(4, Math.max(1, Math.ceil(l.length / 5))), per = Math.ceil(l.length / rows); if (l.length > 32){ rows = 4; per = 8; } l.slice(0, per * rows).forEach(function(q, i){ var R = ROWS[Math.floor(i / per)], n = Math.min(per, l.length - Math.floor(i / per) * per), cw = 1200 / n, x = 236 + (i % per + .5) * cw, z = Math.min(cw / 142, (R[1] - R[0] - 14) / 104); c.fillStyle = "rgba(0,0,0,.5)"; c.beginPath(); c.ellipse(X(x), Y(R[1] - 4), cw * .36 * s, 5 * s, 0, 0, 7); c.fill(); at(SK, q[0], q[1], X(x), Y((R[0] + R[1]) / 2 + 8), z * s, .6); if (cat.id !== "used") hits.push({ x:X(x), y:Y((R[0] + R[1]) / 2), r:Math.max(14, Math.min(cw, 150) * s / 2), q:q }); }); }
  else if (!part){ var own = ENGINE_LIST.order(); SHOWN.forEach(function(q){ var x = X(q[2]), r = 72 * s; if (x < 10 || x > w - 10 || q[0] !== "engine" && q[0] !== "gearbox" && q[0] !== "tire" && !T.useful(q[0]) || q[0] === "gearbox" && eng().electric) return; hits.push({ x:x, y:Y(q[3]), r:r, q:[q[0], q[0] === "engine" ? own[q[1]] : q[1]] }); }); }
  /* the light of the day or night outside; the shelf lamps win at night */
  if (L.thing !== "#ffffff"){ c.save(); c.globalCompositeOperation = "multiply"; c.fillStyle = L.thing; c.fillRect(0, 0, w, h); c.restore(); } c.save(); c.globalCompositeOperation = "destination-in"; c.drawImage(im, X(0), Y(0), 1536 * s, 1024 * s); c.restore();
  c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = SK.lin(X(0), 0, X(620), 0, ["rgba(" + L.sun[0] + "," + L.sun[1] * .8 + ")", "rgba(" + L.sun[0] + ",0)"]); c.beginPath(); c.moveTo(X(100), Y(60)); c.lineTo(X(100), Y(380)); c.lineTo(X(620), Y(1024)); c.lineTo(X(900), Y(1024)); c.fill(); c.restore();
  return shelfCv;
}
function frame(t, dt){
  var cv = $("sCanvas"), cw = cv.clientWidth, chh = cv.clientHeight; if (!cw) return; var px = Math.max(1, cw / GARAGE_ROOM.W), w = Math.round(cw / px), h = Math.round(chh / px); if (dt > 0){ slow = lerp(slow, dt, .05); eased += dt; if (slow > .034 && fine > .7 && eased > 1.5){ eased = 0; fine *= .82; } } var d = Math.min(2, window.devicePixelRatio || 1) * fine, DW = Math.round(cw * d), DH = Math.round(chh * d); if (cv.width !== DW || cv.height !== DH){ cv.width = DW; cv.height = DH; } dots = DW / w; var c = cv.getContext("2d"), cy = Math.round(h * .64), R = function(x, y, w, h, f){ c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)); }; if (kc !== c){ kc = c; K = engKit(c); }
  c.setTransform(dots, 0, 0, DH / h, 0, 0); c.imageSmoothingEnabled = true; c.fillStyle = "#101216"; c.fillRect(0, 0, w, h); var pic = shop(w, h, cy), o = RM.outside(); if (!shot || !o) return; var s0 = shot.s, wx = shot.x(0), ww = 100 * s0; if (wx + ww > 0){ c.save(); c.beginPath(); c.rect(wx, 0, ww, shot.y(560)); c.clip(); c.drawImage(o, 940, 90, 132, 400, wx, shot.y(0), ww, 560 * s0 * .74); RM.weather(c, wx, shot.y(0), ww, 412 * s0, RM.sky(), t, 1); c.restore(); } c.drawImage(pic, 0, 0, w, h); cy = shot.y(CY);
  /* one thing on the shelves at a time catches the light */
  if (!part && hits.length){ var hi = hits[Math.floor(t / 1.9) % hits.length], hk = Math.sin((t / 1.9 % 1) * Math.PI), hg = c.createRadialGradient(hi.x, hi.y, 2, hi.x, hi.y, hi.r * 1.1); c.save(); c.globalCompositeOperation = "lighter"; hg.addColorStop(0, "rgba(255,240,190," + .42 * hk + ")"); hg.addColorStop(1, "rgba(255,240,190,0)"); c.fillStyle = hg; c.fillRect(hi.x - hi.r * 1.2, hi.y - hi.r * 1.2, hi.r * 2.4, hi.r * 2.4); c.fillStyle = "rgba(255,255,255," + hk + ")"; [[-.4, -.3, 5], [.42, -.42, 7], [.3, .34, 4]].forEach(function(q){ var a = hi.x + q[0] * hi.r, b = hi.y + q[1] * hi.r, z = q[2] * hk; c.beginPath(); c.moveTo(a, b - z); c.lineTo(a + z * .2, b); c.lineTo(a, b + z); c.lineTo(a - z * .2, b); c.moveTo(a - z, b); c.lineTo(a, b + z * .2); c.lineTo(a + z, b); c.lineTo(a, b - z * .2); c.fill(); }); c.restore(); }
  /* the shelf lamps breathe, one of them is tired */
  c.save(); c.globalCompositeOperation = "lighter"; ROWS.forEach(function(r, i){ var on = i === 2 && Math.sin(t * 2.1) > .985 ? 0 : .10 + .04 * Math.sin(t * 1.3 + i); c.fillStyle = K.lin(0, shot.y(r[0]), 0, shot.y(r[1]), ["rgba(255,200,120," + on + ")", "rgba(255,170,90,0)"]); c.fillRect(shot.x(210), shot.y(r[0]), 1250 * s0, (r[1] - r[0]) * s0); }); c.restore();
  /* the one behind the counter goes to what you look at */
  var s = 600 * s0 / 93, top = shot.y(634); clerk.to = part ? w * .15 : w * (.52 + Math.sin(Math.floor(t / 7) * 2.7) * .26); if (!clerk.x) clerk.x = clerk.to; var d = clerk.to - clerk.x, walk = Math.abs(d) > 2; clerk.x += clamp(d, -dt * 58, dt * 58); c.save(); c.beginPath(); c.rect(0, 0, w, top); c.clip(); W.mechanic(c, clerk.x, top + 236 * s0, s, t, walk ? Math.sign(d) : 1, walk, "counter"); c.restore();
  /* the till stands in front of them */
  var tx = shot.x(1344), ty = shot.y(474); c.save(); c.beginPath(); c.rect(tx, ty, w - tx, shot.y(660) - ty); c.clip(); if (clerk.x > tx - 60 * s0) c.drawImage(pic, 0, 0, w, h); c.restore();
  if (part){ var size = 340 * s0 / 130, y = cy - 50 * size - 2, bx = w * .56; sold = Math.max(0, sold - dt / 1.5); var k = sold ? 1 - sold : 0, down = clamp(k * 2.4, 0, 1);
    c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(bx, cy - 3, 62 * size, 4, 0, 0, 7); c.fill();
    if (sold){ R(bx - 64 * size, cy - 52 * size, 128 * size, 50 * size, "#6b4a26"); }
    c.save(); if (sold){ c.beginPath(); c.rect(0, 0, w, cy - 30 * size); c.clip(); } at(K, part, sel, bx, y - (sold ? 40 * (1 - down) - 50 * down : 3 + Math.sin(t * 2) * 3), size, t); c.restore();
    if (sold){ R(bx - 66 * size, cy - 34 * size, 132 * size, 32 * size, "#b88a52"); R(bx - 66 * size, cy - 34 * size, 132 * size, 2, "#e0b67c"); R(bx - 9 * size, cy - 34 * size, 18 * size, 32 * size, "#d9c08f"); if (k > .45){ R(bx - 66 * size, cy - 46 * size, 132 * size, 13 * size, "#c99a60"); R(bx - 66 * size, cy - 46 * size, 132 * size, 2, "#e0b67c"); } } }
}
var raf = 0, last = 0;
function loop(now){ raf = isOpen() ? requestAnimationFrame(loop) : 0; if (!raf) return; now = (now || performance.now()) / 1000; var dt = Math.min(.06, Math.max(0, now - last)); last = now; frame(now, dt); drawTv(); W.drawPics(now); }
$("sStage").addEventListener("pointerdown", function(e){ if (part) return; var cv = $("sCanvas"), x = e.offsetX / cv.clientWidth * cv.width / dots, y = e.offsetY / cv.clientHeight * cv.height / dots, h = hits.find(function(q){ return Math.abs(q.x - x) < q.r && Math.abs(q.y - y) < q.r; }); try{ initAudio(); }catch(x2){} if (h) show(h.q[0], h.q[1]); });

/* ---------- open and leave: open(), open("engine"), open("brakes"), open("pads", 2), open("engine", "v8") ---------- */
function open(k, n){ if (WORKSHOP.run) return; closeDrawer(); cat = k ? catOf(k) || null : null; part = sel = null; sold = 0; note = "";
  if (cat && (cat.id !== k || n !== undefined) && sells(cat).indexOf(flat(cat) ? n : k) >= 0){ part = k; sel = n !== undefined ? n : Math.min(T.PARTS[k].stages.length, (T.now().own[k] || 0) + 1); }
  U.open("uiStore"); render(); snd("door", { gain:.6 }); if (!raf){ last = performance.now() / 1000; loop(); } }
function shut(){ cat = part = null; tv = null; $("sTv").innerHTML = ""; U.close("uiStore"); }
function close(quiet){ if (!isOpen()) return; shut(); if (quiet === true) return; if (window.__saveGame) __saveGame(); U.sync(); }
$("sClose").addEventListener("click", function(){ if (part){ part = sel = null; render(); } else if (cat){ cat = null; render(); } else close(); });
return { open:open, close:close, show:show, buy:buy, price:price, cats:CATS, frame:frame, get at(){ return [cat && cat.id, part, sel]; } };
})();
