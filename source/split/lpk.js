/* =====================================================================
   PACKS. The big pictures and sounds live in files beside the page (packs/)
   and come in when a place needs them. split.py takes them out of the source
   and leaves a short ticket (~lpk~pack~number~) where each one was. The game
   code does not know: a picture with a ticket stays "not loaded yet", a sound
   with a ticket "not decoded yet", until its pack is here.

     LPK.hold(place, fn, args)   true: something is missing. Shows the loading
                                 picture, then calls fn(...args) again
     LPK.need(place)             promise: everything this place uses is ready
     LPK.fetch(pack)             bring one pack in quietly
     LPK.onDrop(pack, fn)        fn runs about 20 s after a pack was last needed: empty your own canvases there
     LPK.onLeave([places], fn)   fn runs once, 20 s after the last of these places was left
     LPK.report()                what is in memory now
   Place names: the id of a full screen ("uiBiz") or "mode:drag".
   A pack marked soft (background sounds) is not waited for.
   About 20 s after a place was left its unpacked sounds are let go (they
   are the big part: a minute of sound is 10 MB). Pictures stay until the
   packs in memory pass CAP, then the ones not used for the longest time go,
   except packs marked keep. A copy stays in the browser's own storage (IndexedDB), so
   coming back needs no connection.
   ===================================================================== */
(function(){
"use strict";
var M = /*MANIFEST*/{ packs:{}, places:{}, next:{} }, T = "~lpk~", P = {}, IDLE = 20000, CAP = (navigator.deviceMemory || 4) <= 4 ? 12e6 : 24e6, STALL = 15000, now = function(){ return performance.now(); };
Object.keys(M.packs).forEach(function(n){ var q = M.packs[n]; P[n] = { n:n, file:q.file, size:q.size, count:q.count, keep:!!q.keep, soft:!!q.soft, st:0, data:null, imgs:new Set(), snd:new Map(), asked:new Set(), used:-1e9, drops:[], disk:false, job:null }; });
function ticket(s){ var i = typeof s === "string" && s.length < 300 ? s.indexOf(T) : -1; if (i < 0) return null; var q = s.slice(i + 5).split("~"); return P[q[0]] ? { p:P[q[0]], i:+q[1], head:s.slice(0, i) } : null; }
var why = {}, held = 0, stats = { net:0, disk:0, fail:0 };

/* ---------- a copy in the browser, so a pack is downloaded once ---------- */
var db = null, dbGone = false;
function store(){ return db || (db = new Promise(function(ok){ var t = setTimeout(function(){ dbGone = true; ok(null); }, 2500); try{ var r = indexedDB.open("loudpedal.packs", 1); r.onupgradeneeded = function(){ r.result.createObjectStore("p"); };
  r.onsuccess = function(){ clearTimeout(t); var d = r.result; d.onversionchange = function(){ d.close(); }; ok(dbGone ? null : d); }; r.onerror = r.onblocked = function(){ clearTimeout(t); dbGone = true; ok(null); }; }catch(e){ clearTimeout(t); dbGone = true; ok(null); } })); }
function tx(mode, f){ return store().then(function(d){ return d ? new Promise(function(ok){ try{ var t = d.transaction("p", mode), q = f(t.objectStore("p")); t.oncomplete = function(){ ok(q && q.result); }; t.onerror = t.onabort = function(){ ok(null); }; }catch(e){ ok(null); } }) : null; }).catch(function(){ return null; }); }
/* copies of packs that an older version of the game used go away */
function tidy(){ return tx("readonly", function(s){ return s.getAllKeys(); }).then(function(k){ if (!k) return; var live = {}; Object.keys(P).forEach(function(n){ live[P[n].file] = P[n]; }); var old = k.filter(function(f){ if (live[f]) live[f].disk = true; return !live[f]; }); if (old.length) return tx("readwrite", function(s){ old.forEach(function(f){ s.delete(f); }); }); }); }

/* ---------- one download: stops itself when nothing arrives for a while ---------- */
function download(p, tick, low){
  var ab = new AbortController(), t = 0, live = function(){ clearTimeout(t); t = setTimeout(function(){ ab.abort(); }, STALL); }; live();
  var o = { signal:ab.signal }; if (low) o.priority = "low";
  return fetch(p.file, o).then(function(r){ if (!r.ok) throw new Error("HTTP " + r.status); if (!r.body || !r.body.getReader) return r.blob();
    var rd = r.body.getReader(), all = [], got = 0; return (function more(){ return rd.read().then(function(q){ if (q.done) return new Blob(all); live(); all.push(q.value); got += q.value.length; if (tick) tick(Math.min(1, got / p.size)); return more(); }); })(); })
    .then(function(b){ clearTimeout(t); if (b.size !== p.size) throw new Error("size " + b.size); stats.net += b.size; return b; }, function(e){ clearTimeout(t); throw e; });
}
function parse(p, b){ return b.text().then(function(s){ var d = JSON.parse(s); if (!Array.isArray(d) || d.length !== p.count) throw new Error("pack " + p.n); return d; }); }
/* the file of a pack, from the copy or from the server. One attempt; whoever asks decides about the next one */
function blob(p, tick, low){ return tx("readonly", function(s){ return s.get(p.file); }).then(function(b){ if (b && b.size === p.size){ p.disk = true; stats.disk += b.size; return b; }
  return download(p, tick, low).then(function(b){ tx("readwrite", function(s){ return s.put(b, p.file); }).then(function(k){ if (k) p.disk = true; }); return b; }); }); }

/* ---------- a pack comes in ---------- */
var tell = null;                                            /* the loading picture listens here */
function load(p, low){
  if (p.st === 2) return Promise.resolve(p); p.used = now(); if (p.job){ if (!low) p.low = false; return p.job; } p.st = 1; p.got = 0; p.low = low;
  var n = 0; p.job = (function go(){ return blob(p, function(k){ p.got = k; if (tell) tell(); }, p.low).then(function(b){ return parse(p, b); }).then(function(d){ p.data = d; p.st = 2; p.fail = 0; p.got = 1; p.used = now(); return fill(p); }).then(function(){ p.job = null; if (tell) tell(); return p; })
    .catch(function(e){ p.fail = ++n; stats.fail++; stats.last = String(e && e.message || e); if (tell) tell(); return new Promise(function(ok, no){ if (p.low && n > 2){ p.job = null; p.st = 0; return no(e); } var t = setTimeout(ok, Math.min(8000, 700 * Math.pow(2, n - 1))); p.kick = function(){ clearTimeout(t); ok(); }; }).then(go); }); })();
  p.job.catch(function(){}); return p.job;
}
if (window.addEventListener) window.addEventListener("online", function(){ Object.keys(P).forEach(function(n){ if (P[n].st === 1 && P[n].fail && P[n].kick) P[n].kick(); }); });

/* ---------- pictures ---------- */
var IMG = window.HTMLImageElement && HTMLImageElement.prototype, SRC = IMG && Object.getOwnPropertyDescriptor(IMG, "src"), setSrc = SRC && function(im, v){ SRC.set.call(im, v); };
/* a picture that waits. Code that looks at it again and again really wants it, even when nobody wrote the place down */
function wait(im, p){ var n = 0, t = 0; Object.defineProperty(im, "complete", { configurable:true, get:function(){ var q = now(); if (!n || q - t > 1500){ n = 0; t = q; } if (++n > 3 && q - t > 300 && p.st !== 2){ n = 0; why[p.n] = 1; load(p); } return false; } }); }
function put(im, q){ var again = im.__lpkOn; delete im.complete; if (!again){ setSrc(im, q.head + q.p.data[q.i]); im.__lpkOn = 1; return im.decode ? im.decode().catch(function(){}) : null; }
  var f = im.onload; im.onload = null; setSrc(im, q.head + q.p.data[q.i]); return (im.decode ? im.decode().catch(function(){}) : Promise.resolve()).then(function(){ if (!im.onload) im.onload = f; }); }
if (SRC) Object.defineProperty(IMG, "src", { configurable:true, enumerable:SRC.enumerable, get:SRC.get, set:function(v){
  var q = ticket(v); if (!q){ if (this.__lpk){ this.__lpk.p.imgs.delete(this); this.__lpk = null; delete this.complete; } setSrc(this, v); return; }
  if (this.__lpk) this.__lpk.p.imgs.delete(this); this.__lpk = q; this.__lpkOn = 0; q.p.imgs.add(this); if (q.p.st === 2) put(this, q); else { wait(this, q.p); if (began && now() - began > 6000 && q.p.st === 0){ why[q.p.n] = 1; load(q.p); } } } });      /* asked for in the middle of the game: somebody wants it now. Right after the start it is only the old warming up */
/* everything that waits for this pack: pictures get unpacked, sounds that were asked for before get decoded */
function fill(p){ var l = []; p.imgs.forEach(function(im){ l.push(put(im, im.__lpk)); }); p.asked.forEach(function(i){ if (!p.snd.has(i) && ctx) l.push(sound(p, i).catch(function(){})); }); return Promise.race([Promise.all(l), new Promise(function(ok){ setTimeout(ok, 6000); })]); }

/* ---------- sounds. The game gets a stand-in that looks like the sound; the real one is put in when it is played, so it can be let go ---------- */
var ctx = null, AP = (window.BaseAudioContext || window.AudioContext || window.webkitAudioContext || {}).prototype, dec = AP && AP.decodeAudioData, SP = window.AudioBufferSourceNode && AudioBufferSourceNode.prototype, BUF = SP && Object.getOwnPropertyDescriptor(SP, "buffer");
var atob0 = window.atob.bind(window), can = !!(dec && BUF && BUF.set);
function bytes(b){ var s = atob0(b), a = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; }
window.atob = function(s){ return ticket(s) ? s : atob0(s); };
function sound(p, i){ var b = p.snd.get(i); if (b) return b.then ? b : Promise.resolve(b); p.asked.add(i);
  b = load(p).then(function(){ p.used = Math.max(p.used, now()); return new Promise(function(ok, no){ var r = dec.call(ctx, bytes(p.data[i]), ok, no); if (r && r.catch) r.catch(no); }); }).then(function(r){ if (p.st === 2) p.snd.set(i, r); else p.snd.delete(i); return r; }, function(e){ p.snd.delete(i); throw e; }); p.snd.set(i, b); return b; }
if (can){
  var START = SP.start, NP = Object.getPrototypeOf(SP), STOP = SP.stop || NP.stop;
  SP.start = function(){ var w = this.__lpkW; if (w){ w.a = arguments; w.t = now(); return; } return START.apply(this, arguments); };
  SP.stop = function(){ var w = this.__lpkW; if (w){ w.end = true; return; } try{ return STOP.apply(this, arguments); }catch(e){ if (!this.__lpkB) throw e; } };
  AP.decodeAudioData = function(a, ok, no){ var c = this, q = null; if (a && a.byteLength < 200) q = ticket(String.fromCharCode.apply(null, new Uint8Array(a))); if (!q) return dec.apply(c, arguments); ctx = c;
    var r = sound(q.p, q.i).then(function(b){ var s = c.createBuffer(1, 32, b.sampleRate); s.__lpk = q; ["duration", "length", "numberOfChannels"].forEach(function(k){ var v = b[k]; Object.defineProperty(s, k, { configurable:true, value:v }); }); if (ok) ok(s); return s; }); if (no || ok) r.catch(function(e){ if (no) no(e); }); return r; };
  Object.defineProperty(SP, "buffer", { configurable:true, enumerable:BUF.enumerable, get:function(){ return this.__lpkB || BUF.get.call(this); }, set:function(v){ var q = v && v.__lpk, n = this; if (!q){ BUF.set.call(n, v); return; } n.__lpkB = v; q.p.used = now(); var b = q.p.snd.get(q.i); if (b && !b.then){ BUF.set.call(n, b); return; }
    /* not here yet: start and stop wait with it. A loop begins when it comes, a short sound only if it is not too late */
    var t = now(), w = n.__lpkW = { a:null, end:false }; why[q.p.n] = 1; sound(q.p, q.i).then(function(r){ n.__lpkW = null; BUF.set.call(n, r); if (w.a && !w.end && (n.loop || now() - w.t < 450)) START.call(n, 0, w.a[1] || 0); }).catch(function(){}); } });
}

/* ---------- a pack goes out again ---------- */
function drop(p){ if (p.st !== 2) return; p.st = 0; p.data = null; p.snd.clear();
  p.imgs.forEach(function(im){ var w = im.naturalWidth || 1, h = im.naturalHeight || 1, f = im.onload; wait(im, p); im.onload = null;       /* an empty picture of the same size, so nothing that still measures it goes wrong */
    setSrc(im, "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"/>')); (im.decode ? im.decode() : Promise.resolve()).catch(function(){}).then(function(){ if (!im.onload) im.onload = f; }); });
}

/* ---------- places ---------- */
var last = {}, seen = {}, KEY = "carsim.packs.v1"; try{ seen = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; }catch(e){}
function uses(place){ return (M.places[place] || []).map(function(n){ return P[n]; }).filter(Boolean); }
function need(place){ last[place] = now(); return Promise.all(uses(place).map(function(p){ p.used = now(); var j = load(p); return p.soft ? null : j; })); }
function here(){ var o = [].map.call(document.querySelectorAll(".open[id^=ui]"), function(e){ return e.id; }), b = document.body; if (b && !b.classList.contains("ui-home")){ var s = document.getElementById("modeSelect"); if (s) o.push("mode:" + s.value); if (typeof S !== "undefined" && S.mode) o.push("mode:" + S.mode); o.push("drive"); } else o.push("home"); return o; }
var box = null, cur = null, name = { };
/* the sounds this place asked for last time are unpacked again as the door opens */
function warm(p){ p.quiet = false; if (p.st === 2 && ctx) p.asked.forEach(function(i){ if (!p.snd.has(i)) sound(p, i).catch(function(){}); }); }
function hold(place, fn, args){
  if (cur && cur.fn !== fn) cancel(); var all = uses(place), miss = all.filter(function(p){ return !p.soft && (p.st !== 2 || p.job); }); last[place] = now(); all.forEach(function(p){ p.used = now(); if (p.soft && p.st !== 2) load(p); else warm(p); }); if (!miss.length){ if (place !== "mode:drive"){ seen[place] = (seen[place] || 0) + 1; try{ localStorage.setItem(KEY, JSON.stringify(seen)); }catch(e){} } return false; }
  if (cur) return true; held++; var c = cur = { fn:fn, place:place, miss:miss, t:now(), was:typeof S !== "undefined" && S.uiPaused, ok:!!(window.LEAVE && LEAVE.passing) };      /* ok: the player has already said yes to leaving the drive */
  c.iv = setInterval(function(){ if (typeof S !== "undefined") S.uiPaused = true; if (now() - c.t > 140) show(c); }, 70); if (typeof S !== "undefined") S.uiPaused = true;
  need(place).then(function(){ var late = c.shown ? Math.max(0, 420 - (now() - c.shown)) : 0; setTimeout(function(){ if (cur !== c) return; end(c); var go = function(){ return fn.apply(null, args || []); }; if (c.ok) LEAVE.free(go); else go(); }, late); }); return true;
}
function end(c){ clearInterval(c.iv); cur = null; tell = null; if (typeof S !== "undefined") S.uiPaused = c.was; if (box) box.classList.remove("on"); }
function cancel(){ if (cur) end(cur); }
/* the player gave up waiting: say so, and the drive is theirs again (70-ui-shell lets it go on) */
function giveUp(){ var c = cur; if (!c) return; end(c); if (document.body.classList.contains("ui-home") || typeof say !== "function") return; say(/^mode:/.test(c.place) ? "That place didn't load. You're still on the road." : (M.names && M.names[c.place] || "That place") + " didn't open. You're still on the road.", true); }

/* ---------- the loading picture: a pixel car drives up the road as the pack comes in ---------- */
var draw0 = 0;
function make(){
  if (!box){ box = document.createElement("div"); box.id = "lpkBox"; box.setAttribute("role", "alertdialog"); box.innerHTML = '<style>#lpkBox{position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;flex-direction:column;gap:10px;background:#0a0d12 linear-gradient(#10151d,#0a0d12 60%);color:#eef3f8;font-family:var(--head,system-ui,sans-serif);touch-action:none;text-align:center}#lpkBox.on{display:flex}#lpkBox b{font-size:26px;font-weight:800;line-height:1.1}#lpkBox p{margin:0;font-size:15px;color:#c4cad3;min-height:1.3em}#lpkBox canvas{width:min(78vw,520px);height:auto;aspect-ratio:260/44;image-rendering:pixelated;display:block}#lpkBox div{display:flex;gap:12px;visibility:hidden}#lpkBox.bad div{visibility:visible}#lpkBox button{min-height:46px;padding:0 20px;border:0;border-bottom:3px solid #b98f00;border-radius:4px;background:#ffc814;color:#14110a;font:800 17px var(--head,system-ui,sans-serif)}#lpkBox button+button{background:#222a35;border-color:#39434f;color:#eef3f8}</style><b></b><canvas width="260" height="44"></canvas><p></p><div><button>Try again</button><button>Go back</button></div>';
    var bs = box.querySelectorAll("button"); bs[0].onclick = function(){ if (cur) cur.miss.forEach(function(p){ if (p.kick) p.kick(); }); }; bs[1].onclick = giveUp; ["pointerdown","touchstart","click","keydown"].forEach(function(k){ box.addEventListener(k, function(e){ e.stopPropagation(); }); }); }
}
function show(c){
  make();
  var host = document.getElementById("uiHome"); host = document.body.classList.contains("rot") && host ? host.parentNode : document.body; if (box.parentNode !== host) host.appendChild(box);
  if (!c.shown){ c.shown = now(); draw0 = 0; box.classList.add("on"); box.classList.remove("bad"); box.querySelector("b").textContent = M.names && M.names[c.place] || "Getting there"; c.k = 0; }
  var all = 0, got = 0, bad = 0; c.miss.forEach(function(p){ all += p.size; got += p.size * (p.st === 2 ? 1 : p.got || 0); if (p.st === 1 && p.fail) bad = Math.max(bad, p.fail); }); c.k += Math.max(0, got / all - c.k) * .35; box.classList.toggle("bad", bad > 0);
  box.querySelector("p").textContent = bad ? (navigator.onLine === false ? "No connection. " : "The connection dropped. ") + "Trying again by itself." : Math.round(c.k * 100) + "%"; paint(box.querySelector("canvas").getContext("2d"), c.k, (now() - c.t) / 1000, bad);
}
function paint(g, k, t, bad){
  var W = 260, x = 6 + Math.round((W - 58) * k), i, r = function(a, b, w, h, f){ g.fillStyle = f; g.fillRect(a, b, w, h); }, bob = bad ? 0 : Math.floor(t * 9) % 2, go = bad ? 0 : Math.floor(t * 60); g.clearRect(0, 0, W, 44);
  for (i = 0; i < 12; i++){ var h = 6 + i * 37 % 13; r(((i * 24 - (go >> 2)) % 288 + 288) % 288 - 24, 26 - h, 17, h, "#161d28"); r(((i * 24 - (go >> 2)) % 288 + 288) % 288 - 20, 29 - h, 2, 2, i % 3 ? "#28313e" : "#ffd977"); }
  r(0, 26, W, 18, "#1b212b"); r(0, 26, W, 1, "#39434f"); r(0, 41, W, 3, "#28303b"); r(0, 41, Math.round(W * k), 3, "#ffc814"); for (i = 0; i < 9; i++) r(((i * 32 - go) % 288 + 288) % 288 - 20, 37, 14, 1, "#8d97a3");
  var y = 14 + bob, C = "#ffc814", D = "#c78f00"; r(x + 9, y, 20, 2, D); r(x + 7, y + 2, 25, 6, C); r(x + 10, y + 2, 8, 5, "#17202b"); r(x + 20, y + 2, 8, 5, "#17202b"); r(x + 11, y + 2, 3, 2, "#7fa3bd"); r(x + 21, y + 2, 3, 2, "#7fa3bd"); r(x, y + 7, 45, 8, C); r(x, y + 12, 45, 3, D); r(x + 2, y + 9, 40, 1, "#ffe27a"); r(x + 42, y + 8, 3, 3, bad ? "#6d747d" : "#fffbe0"); r(x, y + 8, 2, 3, bad && Math.floor(t * 2) % 2 ? "#ff8a2a" : "#e2382c");
  if (!bad){ g.fillStyle = "rgba(255,248,200,.16)"; g.beginPath(); g.moveTo(x + 45, y + 8); g.lineTo(x + 78, y + 3); g.lineTo(x + 78, y + 19); g.lineTo(x + 45, y + 11); g.fill(); }
  [8, 33].forEach(function(a){ r(x + a - 1, 26, 9, 9, "#0a0c10"); r(x + a, 25, 7, 11, "#0a0c10"); r(x + a + 1, 28, 5, 5, "#8d97a3"); if (Math.floor(t * 12) % 2 && !bad) r(x + a + 3, 27, 1, 7, "#39434f"); else r(x + a, 30, 7, 1, "#39434f"); });
}

/* ---------- the page itself is still coming in: the same picture, and no game frames before every part of the game is there ---------- */
if (document.readyState === "loading"){ var RAF = window.requestAnimationFrame, CAF = window.cancelAnimationFrame, line0 = [], id0 = 0, t0 = now();
  /* the screens behind the loading picture are not laid out and painted again for every part that comes in */
  var calm = document.createElement("style"); calm.textContent = "#uiHome,#drawer,#uiDrive{content-visibility:hidden}"; document.head.appendChild(calm);
  /* a part of the code that didn't arrive: the game can't run without it, so the page comes in once more (what did arrive is kept). After three times it waits for a tap.
     Nothing is saved from then on: what runs without that part knows nothing of your money and cars, and would write an empty garage over them */
  var bad = 0, tries = function(v){ try{ if (v === undefined) return +sessionStorage.getItem("lpk.again") || 0; sessionStorage.setItem("lpk.again", v); }catch(e){} return 9; };
  var lock = function(){ try{ window.Storage.prototype.setItem = window.Storage.prototype.removeItem = function(){}; }catch(e){} }, lost = function(){ if (bad) return; var n = tries(); if (n < 3){ bad = 1; tries(n + 1); setTimeout(function(){ location.reload(); }, 800 + n * 1500); } else { bad = 2; tries(0); document.addEventListener("click", function(){ location.reload(); }, true); } lock(); };
  document.addEventListener("error", function(e){ var t = e.target; if (line0 && t && t.tagName === "SCRIPT" && t.src) lost(); }, true);
  window.addEventListener("error", function(e){ if (line0 && /SyntaxError/.test(e.message) && /\/code-\d/.test(e.filename)) lost(); });      /* something else came in its place, like a sign-in page */
  window.requestAnimationFrame = function(f){ if (!line0) return RAF.call(window, f); line0.push([--id0, f]); return id0; };
  window.cancelAnimationFrame = function(i){ if (i < 0){ if (line0) line0 = line0.filter(function(q){ return q[0] !== i; }); } else CAF.call(window, i); };
  var boot = setInterval(function(){ if (now() - t0 < 250) return; make(); if (!box.parentNode){ document.documentElement.appendChild(box); box.classList.add("on"); box.querySelector("b").textContent = "Loud Pedal"; } var k = Math.min(1, document.getElementsByTagName("script").length / (M.scripts || 90)); box.querySelector("p").textContent = bad ? "The connection dropped. " + (bad > 1 ? "Tap to try again." : "Trying again by itself.") : Math.round(k * 100) + "%"; paint(box.querySelector("canvas").getContext("2d"), k, (now() - t0) / 1000, bad); }, 70);
  document.addEventListener("DOMContentLoaded", function(){ if (bad) return; tries(0); calm.remove(); var l = line0; line0 = null; l.forEach(function(q){ RAF.call(window, q[1]); }); clearInterval(boot); if (box) RAF.call(window, function(){ if (!cur) box.classList.remove("on"); }); }); }

/* ---------- quietly, while nothing else goes on: what is likely next, first to the browser's storage; into memory only when it is needed ---------- */
var beat = 0, going = false, began = 0, fresh = 0;
function budget(){ var n = navigator.connection || {}; return n.saveData ? 0 : n.type === "cellular" || /2g|3g/.test(n.effectiveType || "") ? 5e6 : 6e7; }
function line(){ var h = here(), o = [], add = function(pl){ uses(pl).forEach(function(p){ if (o.indexOf(p) < 0) o.push(p); }); }; h.forEach(function(a){ add(a); (M.next[a] || []).forEach(add); }); Object.keys(seen).filter(function(k){ return M.places[k]; }).sort(function(a, b){ return seen[b] - seen[a]; }).slice(0, 2).forEach(add); return o; }      /* only the doors you can open from here and the two places you use most. The rest comes when you go there, behind the loading picture */
function ahead(){
  if (going || cur || document.hidden || navigator.onLine === false || Object.keys(P).some(function(n){ return P[n].st === 1; })) return;
  var h = here(), k; for (k in P) if (P[k].keep && P[k].st === 0 && now() > (P[k].again || 0)){ P[k].again = now() + 30000; load(P[k], true).catch(function(){}); return; }
  var l = line().filter(function(p){ return p.st === 0 && !p.disk && now() > (p.again || 0); }), p = l[0]; if (!p || fresh + p.size > budget()) return;
  store().then(function(d){ if (!d){ if (h.some(function(a){ return (M.next[a] || []).some(function(b){ return uses(b).indexOf(p) >= 0; }); })){ fresh += p.size; p.again = now() + 6e5; load(p, true).catch(function(){}); } return; }       /* no storage: only the very next ones, in memory */
    if (going) return; going = true; p.again = now() + 60000; blob(p, null, true).then(function(b){ fresh += b.size; }).catch(function(){}).then(function(){ going = false; }); });
}
var leave = [];
function sweep(){ var h = here(), live = {}, t = now(); leave.forEach(function(q){ if (h.some(function(a){ return q.pl.indexOf(a) >= 0; }) || cur && q.pl.indexOf(cur.place) >= 0){ q.t = t; q.on = true; } else if (q.on && t - q.t > IDLE){ q.on = false; try{ q.f(); }catch(e){} } }); h.forEach(function(a){ uses(a).forEach(function(p){ live[p.n] = 1; p.used = t; if (p.st === 0) load(p); }); });      /* you are here and it is not: bring it, whichever way you came in */
  if (cur) cur.miss.forEach(function(p){ p.used = t; }); var all = 0, old = []; for (var k in P){ var p = P[k]; if (p.st !== 2) continue; all += p.size; if (p.job || p.keep || live[k] || t - p.used <= IDLE) continue; old.push(p); if (p.snd.size || !p.quiet){ p.quiet = true; p.snd.clear(); p.drops.forEach(function(f){ try{ f(); }catch(e){} }); } }
  old.sort(function(a, b){ return a.used - b.used; }); while (all > CAP && old.length){ all -= old[0].size; drop(old.shift()); } }
function start(){ tidy().then(function(){ setInterval(function(){ sweep(); if (now() - began > 3000 && (++beat % 4 === 0 || document.body.classList.contains("ui-home"))) ahead();      /* in the menus one after the other, on the road with a pause between them */ }, 1000); }); began = now(); }
if (document.readyState === "complete") start(); else window.addEventListener("load", function(){ setTimeout(start, 0); });

/* the sound behind a stand-in, for code that reads or changes the samples themselves (45d) */
function real(b){ var q = b && b.__lpk, r = q && q.p.snd.get(q.i); return !q ? b : r && !r.then ? r : null; }
window.LPK = { hold:hold, need:need, real:real, cancel:cancel, fetch:function(n){ return load(P[n]); }, onDrop:function(n, f){ if (P[n]) P[n].drops.push(f); }, onLeave:function(l, f){ leave.push({ pl:[].concat(l), f:f, on:false, t:0 }); }, packs:P, manifest:M, here:here, set idle(v){ IDLE = v; }, set cap(v){ CAP = v; }, set stall(v){ STALL = v; }, stats:stats, why:why, get held(){ return held; }, get waiting(){ return !!cur; }, paint:paint,
  report:function(){ var o = {}; for (var k in P){ var p = P[k], s = 0; p.snd.forEach(function(b){ if (!b.then) s += b.length * b.numberOfChannels * 4; }); o[k] = { state:["out", "coming", "in"][p.st], disk:p.disk, file:p.size, pictures:p.imgs.size, sounds:Math.round(s / 1024) + " KB" }; } return o; } };
})();
