
/* Where the gearbox shows and can be swapped: the parts store, the Gearbox list on the main screen, and Settings. */
(function(){
"use strict";
var B = window.__box, $ = function(i){ return document.getElementById(i); }; if (!B || !window.GARAGE) return;
function mk(tag, cls, html){ var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
var NAME = { manual:"Manual", auto:"Automatic" };
function count(){ return window.carGears ? carGears() : 6; }
function story(){
  var n = BODIES[S.bodyIdx].name, id = eng().id;
  if (eng().electric) return "Electric motors have one speed, so there is no gearbox to swap.";
  return id === factoryEngine(S.bodyIdx) ? "The " + n + " came with " + (B.stock(S.bodyIdx) === "auto" ? "an automatic" : "a manual") + ". It has " + count() + " gears."
    : "The " + eng().name + " brought " + (B.comes(id) === "auto" ? "an automatic" : "a manual") + " into the " + n + ". It has " + count() + " gears.";
}
function line(k){
  if (eng().electric) return k === "auto" ? "One speed" : "Not for electric cars";
  if (B.fitted() === k) return "Fitted"; var c = B.cost(k);
  return !c ? "On your shelf" : "Buy one for " + fmtMoney(c);
}
function off(k){ return eng().electric; }
/* one you own goes in at the workshop, one you don't is in the store */
function tap(k){ if (off(k) || B.fitted() === k) return; if (B.cost(k)) PARTS_STORE.open("gearbox", k); else WORKSHOP.open("fit", "gearbox", k); }

/* the lever, moving: a manual goes through its gears, an automatic changes them by itself */
function gate(cv, k){
  var c = cv.getContext("2d"), t = performance.now() / 1000, n = Math.max(4, count()), q = function(col, x, y, w, h){ c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  q("#14171c", 0, 0, 98, 60); q("#23262b", 1, 1, 96, 58); q("#3b4048", 2, 1, 94, 1); c.font = "700 9px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
  var txt = function(s, x, y, col){ c.fillStyle = col; c.fillText(s, x, y); }, step = t / 1.1, at = Math.floor(step) % n, go = Math.min(1, (step % 1) / .34);
  if (k === "auto"){
    ["P","R","N","D"].forEach(function(s, i){ txt(s, 18, 11 + i * 13, i === 3 ? "#ffc82e" : "#8a93a0"); }); q("#07080b", 30, 7, 5, 46); q("#8a919b", 25, 45, 15, 9); q("#c9ced6", 25, 45, 15, 3);
    q("#07080b", 52, 9, 34, 42); c.font = "800 26px sans-serif"; txt(String(at + 1), 69, 32, "#8df0a0"); for (var i = 0; i < n; i++) q(i <= at ? "#ffc82e" : "#3b4048", 54 + i * 5, 46, 3, 2); return;
  }
  var cols = Math.ceil(n / 2), x = function(g){ return 49 + (Math.floor(g / 2) - (cols - 1) / 2) * 24; }, y = function(g){ return g % 2 ? 44 : 16; };
  q("#07080b", x(0) - 3, 27, (cols - 1) * 24 + 6, 6); for (var g = 0; g < n; g++) q("#07080b", x(g) - 3, Math.min(30, y(g)), 6, Math.abs(y(g) - 30));
  for (g = 0; g < n; g++) txt(String(g + 1), x(g), g % 2 ? 54 : 7, g === at ? "#ffc82e" : "#e9ecf1");
  /* out of the old gear, across neutral, into the next */
  var p = (at + n - 1) % n, X, Y; if (go < .35){ X = x(p); Y = y(p) + (30 - y(p)) * go / .35; } else if (go < .65){ X = x(p) + (x(at) - x(p)) * (go - .35) / .3; Y = 30; } else { X = x(at); Y = 30 + (y(at) - 30) * (go - .65) / .35; }
  c.fillStyle = "#07080b"; c.beginPath(); c.arc(Math.round(X), Math.round(Y), 7.5, 0, 7); c.fill(); c.fillStyle = "#c9ced6"; c.beginPath(); c.arc(Math.round(X), Math.round(Y), 6, 0, 7); c.fill(); q("#ffffff", X - 3, Y - 4, 3, 2);
}
/* main screen: the two buttons say what is fitted and what a swap costs */
var note = mk("p"); note.id = "boxNote"; $("uiManualBtn").parentNode.insertAdjacentElement("beforebegin", note); var was = "";
function home(){
  var now = [story(), line("manual"), line("auto"), off("manual"), off("auto"), S.auto].join("|"); if (now === was) return; was = now; note.textContent = story();
  [["uiManualBtn","manual"],["uiAutoBtn","auto"]].forEach(function(p){ var b = $(p[0]); b.innerHTML = NAME[p[1]] + "<small></small>"; b.lastChild.textContent = line(p[1]); b.disabled = off(p[1]); b.setAttribute("aria-pressed", String(B.fitted() === p[1])); });
}
function label(){ return eng().electric ? "One speed" : S.auto ? "Automatic" : "Manual"; }
function paint(){
  home(); $("uiSetGearbox").textContent = label();
}
setInterval(function(){ if (document.body.classList.contains("ui-home")) home(); }, 300);
$("uiManualBtn").addEventListener("click", function(){ tap("manual"); }); $("uiAutoBtn").addEventListener("click", function(){ tap("auto"); });
$("uiSetGearbox").addEventListener("click", function(){ PARTS_STORE.open("gearbox"); });

/* engine lists say which gearbox comes along, before you buy */
function brings(id, i){
  if (id === "ev") return "One speed, no gearbox."; if (id === factoryEngine(i === undefined ? S.bodyIdx : i)) return "Uses this car's own " + B.word(B.comes(id, i)) + ".";
  var k = B.comes(id, i), turns = k !== (S.auto ? "auto" : "manual") && id !== eng().id; return "Brings a " + B.gears(id, i) + "-speed " + B.word(k) + (turns ? ", so this car becomes " + B.word(k) : "") + ".";
}
var build = buildEnginePicker;
buildEnginePicker = function(){ build(); document.querySelectorAll("#enginePicker [data-eng] span").forEach(function(s){ var id = ENGINES[+s.parentNode.dataset.eng].id; if (id !== "ev") s.textContent += " · " + B.word(B.comes(id)); }); };
buildEnginePicker();
Object.assign(B, { label:label, brings:brings, paint:paint, gate:gate, story:story }); paint();
})();
