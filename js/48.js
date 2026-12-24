
/* Plays the sounds in PLACE_SOUNDS (97g0) through the game's own mixer. One-shots become normal sfx names;
   loops fade in and out: MY_SOUNDS.loop(name, 0..1), and road() picks the ones that belong to a place. */
window.MY_SOUNDS = (function(){
"use strict";
var P = window.PLACE_SOUNDS, B = {}, on = {}, asked = {}, want = {};
["gust:.55", "bell:.34", "press:.8", "magnet:.6", "counter:.45", "roll_in:.5"].forEach(function(q){ q = q.split(":"); SFX[q[0]] = [+q[1], 1]; });
function bytes(b){ var s = atob(b), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; }
function get(n){ if (B[n]) return B[n]; if (asked[n] || typeof AC === "undefined" || !AC || !A || !A.smp) return null; asked[n] = 1; try{ var r = AC.decodeAudioData(bytes(P[n][1]), function(b){ B[n] = b; if (!P[n][0] && A.smp.buffers) A.smp.buffers[n] = b; }, function(){}); if (r && r.catch) r.catch(function(){}); }catch(e){} return null; }
/* the one-shots are made ready as soon as there is sound at all */
var base = sfx, mine = function(n, o){ if (P[n] && !P[n][0]){ if (!B[n]){ get(n); if (o && o.again || typeof AC === "undefined" || !AC) return false; setTimeout(function(){ if (B[n]) base(n, o); }, 160); return true; } if (A.smp.buffers && !A.smp.buffers[n]) A.smp.buffers[n] = B[n]; } return base(n, o); }; sfx = mine; window.sfx = mine;
function loop(n, v){ want[n] = v; }
function tick(){ if (typeof AC === "undefined" || !AC || !A || !A.ambBus) return; for (var n in want){ var v = S.sound ? want[n] : 0, q = on[n]; if (!q){ if (v < .01) continue; var b = get(n); if (!b) continue; var s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.loop = true; s.loopStart = .15; s.loopEnd = .15 + P[n][0]; g.gain.value = 0; s.connect(g); g.connect(/shop|yard/.test(n) ? A.fxBus : A.ambBus); s.start(0, .15); q = on[n] = { s:s, g:g, v:0 }; } if (Math.abs(q.v - v) > .004){ q.v = v; try{ q.g.gain.setTargetAtTime(v, AC.currentTime, .5); }catch(e){} q.off = 0; } if (v < .01){ q.off = (q.off || 0) + 1; if (q.off > 12){ try{ q.s.stop(); q.g.disconnect(); }catch(e){} delete on[n]; } } } }
var PLACE = { windcoast:["sea_loop", .34, "wind_loop", .22], gorge:["falls_loop", .30, "wind_loop", .26], refinery:["plant_loop", .34], redwood:["forest_loop", .38], snowpass:["wind_loop", .22], scrap:["yard_loop", .30], shops:["shop_loop", .10] }, seen = 0, bell = 30;
function road(kind, part, gust){ seen = performance.now(); var l = PLACE[part] || PLACE[kind] || [], i; ["sea_loop", "wind_loop", "falls_loop", "plant_loop", "forest_loop", "yard_loop", "shop_loop"].forEach(function(n){ i = l.indexOf(n); want[n] = i < 0 ? 0 : l[i + 1] * (n === "wind_loop" ? 1 + gust * 1.6 : 1); }); if (kind === "oldtown"){ if (bell-- < 0){ bell = 120 * 22; sfx("bell", { gain:.8 }); } } }
setInterval(function(){ var ui = document.getElementById("uiBiz"), open = ui && ui.classList.contains("open"); if (performance.now() - seen > 700 || S.uiPaused) for (var n in want) want[n] = 0; if (open){ var y = MY_SHOP.view === "yard"; want.shop_loop = y ? 0 : .20; want.yard_loop = y ? .42 : 0; } tick(); }, 300);
return { loop:loop, road:road, get:get, on:on, want:want };
})();
