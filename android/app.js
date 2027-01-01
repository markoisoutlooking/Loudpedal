/* Only in the Android app: added to index.html when the app is built. The game's own files don't know about it. */
(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); }, seen = function(b){ return b && !b.disabled && b.offsetWidth > 0 && b.offsetHeight > 0; };
var open = function(){ return [].filter.call(document.querySelectorAll(".ui-overlay.open"), function(o){ return o.id !== "uiHome"; }); };
var state = function(){ return open().map(function(o){ return o.id; }).join() + "|" + S.uiPaused + "|" + ($("uiHome").className); };
/* the phone's back button: true when the game used it */
window.LP_BACK = function(){
  if (window.__title) return false;
  if (S.photoMode){ $("photoExitBtn").click(); return true; }
  if (S.replayActive){ $("replayExitBtn").click(); return true; }
  var d = document.querySelector(".drawer.open"); if (d && seen($("drawerClose"))){ $("drawerClose").click(); return true; }
  if ($("uiMap") && $("uiMap").classList.contains("open")){ NAV.close(); return true; }
  var was = state(); document.body.dispatchEvent(new KeyboardEvent("keydown", { key:"Escape", code:"Escape", bubbles:true, cancelable:true })); if (state() !== was) return true;
  var at = document.elementFromPoint(innerWidth / 2, innerHeight / 2), all = open(), o = at && at.closest(".ui-overlay.open"); if (!o || o.id === "uiHome") o = all[all.length - 1];
  if (!o) return !document.body.classList.contains("ui-home");
  var out = [].filter.call(o.querySelectorAll("button"), seen).filter(function(b){ return /(Close|Back|Done|Stay)$/.test(b.id) || b.dataset.close || /(^|\s)(ui-close|back)(\s|$)/.test(b.className) || /^(close|back|done|leave|home|career|drive off|not now)$/i.test((b.getAttribute("aria-label") || b.textContent).trim()); })[0];
  if (out) out.click(); return true;
};
/* a call or another app comes up in the middle of a drive: come back to the pause menu, not to a moving car */
document.addEventListener("visibilitychange", function(){ if (document.hidden && !S.uiPaused && !S.photoMode && !S.replayActive && !document.body.classList.contains("ui-home") && !open().length) $("uiMenuBtn").click(); });
/* a WebView has no downloads: hand the photo to the phone */
var click = HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click = function(){ if (window.LPPhone && this.download && /^data:image\/png;base64,/.test(this.href)){ LPPhone.savePhoto(this.download, this.href.split(",")[1]); return; } return click.apply(this, arguments); };
})();
