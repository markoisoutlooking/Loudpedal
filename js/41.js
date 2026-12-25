
/* The gas station as the road sees it: the same station as 96j3, seen from the side. Takes the place of the scenery piece
   "gas" (61c); the old drawing stays as the stand-in until the picture is unpacked. Pictures: 96j0, 36 dots a metre */
(function(){
"use strict";
var D = window.PWS && PWS.P && PWS.P.gas || typeof PWS !== "undefined" && PWS.P.gas; if (!D) return;
var old = D.b, pic = {}, key = "", X0 = -11.6, TOP = 8.0, PM = 36, NAME = { night:"rnight", sunset:"rdusk", rain:"rgrey", storm:"rgrey", fog:"rgrey", snow:"rgrey" };
function cond(){ var c = S.cond; if (c === "cycle"){ var p = ((S.time || 0) % 240) / 240; c = p < .38 ? "day" : p < .52 ? "sunset" : p < .86 ? "night" : "sunset"; } return c; }
function img(n){ var i = pic[n], P = window.GAS_PICS; if (!i && P && P[n]){ i = pic[n] = new Image(); i.src = P[n]; } return i && i.complete && i.naturalWidth ? i : null; }
D.b = function(E, L, v, seed){
  var c = cond(), im = img(NAME[c] || "rday"), s = E.s[L]; if (!im || L < 4) return old(E, L, v, seed);
  var K = PWS.kit, o = K.S(27 * s, 8.3 * s, 11.9 * s, 8.1 * s), g = o.g, k = s / PM, ax = o.ax, ay = o.ay, at = function(x, y){ return [ax + x * s, ay - y * s]; }, lit = E.G.lit > .35, word = function(t, x, y, px, col, al){ var p = at(x, y); g.font = "italic 800 " + px * s + "px 'Barlow Race','Barlow Game',sans-serif"; g.textAlign = al || "center"; g.textBaseline = "middle"; g.fillStyle = col; g.fillText(t, p[0], p[1]); };
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(im, ax + X0 * s, ay - TOP * s, im.naturalWidth * k, im.naturalHeight * k); if (c === "storm"){ g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(10,18,38,.30)"; g.fillRect(0, 0, o.w, o.h); g.globalCompositeOperation = "source-over"; }
  if (c === "snow"){ g.fillStyle = "#f2f6fa"; [[-11.05, -.3, 5.62], [.75, 11.1, 3.90], [11.55, 13.95, 7.12]].forEach(function(q){ for (var x = q[0]; x < q[1]; x += .22){ var p = at(x, q[2] + .10 + .10 * Math.sin(x * 3.1) + .05 * Math.sin(x * 9)); g.fillRect(p[0], p[1], .24 * s, .22 * s); } }); }
  word("LOUD PEDAL", -5.4, 5.30, .52, "#d8281e"); word("PIT STOP", 5.9, 3.36, .66, "#fffaf0"); word("LOUD PEDAL", 12.76, 6.52, .40, "#ffffff"); var pr = GAS.price(), ev = !!eng().electric; [0, .40, .80, .55].forEach(function(a, i){ if (ev && i > 2) return; word((pr + (ev ? -[0, .09, .12][i] : a)).toFixed(2), 13.72, 5.56 - i * .66, .50, i ? "#ff9a2e" : "#ffd23a", "right"); });
  if (lit){ o.glow = [-8.4, -5.4, -2.4].map(function(x){ return { k:"sign", x:x * s, y:-3.2 * s, r:3.0 * s, col:"#fff0c8" }; }).concat({ k:"sign", x:6 * s, y:-1.7 * s, r:4.2 * s, col:"#ffd890" }, { k:"sign", x:12.8 * s, y:-5 * s, r:2.4 * s, col:"#ffb060" }); }
  return o;
};
/* a new light, a new station or a picture that has just arrived: paint the piece again */
setInterval(function(){ if (!GAS.on() || GAS.gap() > 1500 || GAS.gap() < -260) return; var n = NAME[cond()] || "rday", k = [n, cond(), Math.round(S.fuelStationAt), !!eng().electric, img(n) ? 1 : 0].join(); if (k === key) return; key = k; D.id = PWS.PW.defs++; }, 700);
})();
