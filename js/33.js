
/* =====================================================================
   PEOPLE. Everybody gets a look of their own: skin, face, hair, build,
   age and clothes.
     FOLK.cast[n]      the 20 customers of the repair shop, always the same person for the same name
     FOLK.random(seed) somebody new for the street
     FOLK.piece()      96h4 asks it for the parts of the big puppet (head, torso, arms, legs)
     FOLK.mini()       the small figure for the road and the scenery, seen from the front or the back
   The big ones start from the painted man in the picture sheet; hair, hats, beards and
   garments are painted over his parts here, at twice his size. No new pictures.
   ===================================================================== */
window.FOLK = (function(){
"use strict";
var Z = 2, M = 36, store = {}, lit = {}, TAU = Math.PI * 2;
var SKIN = { pale:"#f0c3a2", rose:"#e6aa84", tan:"#d4925f", olive:"#c08a58", brown:"#9a6238", deep:"#744628", dark:"#54321f" };
var HAIR = { black:"#17130f", brown:"#4a2c1a", chest:"#6e3b1e", blond:"#c99a4a", light:"#e0c078", red:"#a8441c", grey:"#8d8a86", white:"#d9d6d0", blue:"#2f6fc0", pink:"#d0528e", green:"#3f9a62" };
var rgb = function(h){ return [1, 3, 5].map(function(i){ return parseInt(h.substr(i, 2), 16); }); }, hex = function(a, k){ return "rgb(" + a.map(function(v){ return Math.max(0, Math.min(255, Math.round(v * k))); }).join() + ")"; }, sh = function(h, k){ return hex(rgb(h), k); }, cl = function(v, a, b){ return Math.max(a, Math.min(b, v)); }, hash = function(i){ var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function rng(s){ s = (s * 7919 + 13) % 2147483647 || 7; return function(){ s = (s * 16807 + 11) % 2147483647; return s / 2147483647; }; }

/* ---------- the customers. Same order as the names in 97g2 ----------
   h, w: height and width of the body. belly, waist: in dots. nose, chin: longer or shorter. f: a woman's face
   hair: style, hc: its color. hat, beard, eyes (glasses), ear. top: garment, c1, c2, c3: its colors. legs: pants, jeans, shorts, skirt */
var CAST = [
  { n:"Marta", f:1, skin:"rose", h:.95, w:.96, waist:4, hair:"bob", hc:"chest", eyes:"round", top:"cardigan", c1:"#7a8f5a", c2:"#f0e6d2", legs:"jeans", c3:"#3d5274", shoe:"#8a3b32", lips:1 },
  { n:"Dev", skin:"brown", h:1, w:.92, nose:1, hair:"quiff", hc:"black", beard:"short", top:"hoodie", c1:"#3a4f8c", c2:"#e8e8ea", legs:"pants", c3:"#2b2e36", shoe:"#eceef1", sole:1 },
  { n:"Old Pete", old:1, skin:"pale", h:.94, w:1.02, belly:5, nose:4, chin:-1, hair:"fringe", hc:"white", beard:"tache", eyes:"square", top:"plaid", c1:"#9c3327", c2:"#22252c", legs:"braces", c3:"#5c4a36", shoe:"#4a3424" },
  { n:"Yuki", f:1, skin:"pale", h:.93, w:.88, waist:4, nose:-3, hair:"long", hc:"black", bangs:1, top:"bomber", c1:"#d0528e", c2:"#f4f2ec", legs:"skirt", c3:"#22252c", tights:"#2b2e36", shoe:"#f4f2ec", sole:1, lips:1 },
  { n:"Rosa", f:1, skin:"olive", h:.97, w:1.06, waist:2, hair:"pony", hc:"brown", hoop:1, top:"leather", c1:"#26272c", c2:"#c8372c", legs:"jeans", c3:"#2c3a55", shoe:"#26272c", lips:1 },
  { n:"Sam", skin:"tan", h:.96, w:.94, nose:-1, hair:"curls", hc:"red", top:"tee", c1:"#e8b62c", c2:"#2b2e36", print:"bolt", legs:"shorts", c3:"#5a6a4a", shoe:"#c8372c", sole:1, freck:1 },
  { n:"Big Lou", skin:"rose", h:1.06, w:1.24, belly:15, chin:2, nose:2, hair:"buzz", hc:"brown", beard:"full", top:"tank", c1:"#eceadf", c2:"#c9c4b4", legs:"pants", c3:"#39404c", shoe:"#3b3026", tattoo:1 },
  { n:"Ines", f:1, skin:"tan", h:.99, w:.90, waist:5, hair:"bun", hc:"black", top:"suit", c1:"#2f5f63", c2:"#f4f2ec", legs:"pants", c3:"#2f5f63", shoe:"#17181c", lips:1, stud:1 },
  { n:"Karl", skin:"pale", h:1.07, w:.98, nose:3, chin:2, hair:"slick", hc:"light", top:"polo", c1:"#eceef1", c2:"#2f5f9c", legs:"pants", c3:"#b9a27c", shoe:"#6d4527", watch:1 },
  { n:"Nadia", f:1, skin:"olive", h:.96, w:.95, hair:"scarf", hc:"#7a3f6a", top:"coat", c1:"#c9b08a", c2:"#7a3f6a", legs:"pants", c3:"#2b2e36", shoe:"#5a3a2a", lips:1 },
  { n:"Tomás", skin:"olive", h:.98, w:1.02, nose:1, hair:"slick", hc:"black", beard:"tache", top:"floral", c1:"#1f7a78", c2:"#f0b43c", legs:"pants", c3:"#d8cdb4", shoe:"#8a5a34", chain:1 },
  { n:"Grace", f:1, skin:"dark", h:1, w:1, waist:3, hair:"afro", hc:"black", hoop:1, top:"dress", c1:"#e0a020", c2:"#7a2c2c", legs:"skirt", c3:"#e0a020", shoe:"#7a2c2c", lips:1 },
  { n:"Omar", skin:"deep", h:1.05, w:1.05, hair:"bald", hc:"black", beard:"full", eyes:"square", top:"puffer", c1:"#c8541c", c2:"#3a3f4a", legs:"jeans", c3:"#2c3a55", shoe:"#c9a05a", sole:1 },
  { n:"Lena", f:1, skin:"rose", h:1.03, w:.90, waist:4, nose:1, hair:"wavy", hc:"blond", eyes:"shade", top:"denim", c1:"#5b86b4", c2:"#f4f2ec", legs:"pants", c3:"#f0ece0", shoe:"#a86a3c", lips:1 },
  { n:"Joe", skin:"tan", h:.99, w:1.12, belly:9, hair:"cap", hc:"brown", hatc:"#2f6e4e", brim:"#e0b030", beard:"stub", top:"plaid", c1:"#2f6e4e", c2:"#1c2a26", legs:"jeans", c3:"#46608a", shoe:"#8a5a34" },
  { n:"Priya", f:1, skin:"brown", h:.92, w:.92, waist:3, hair:"braid", hc:"black", stud:1, top:"tee", c1:"#6a3f8c", c2:"#f0b43c", print:"stripe", legs:"skirt", c3:"#c05a7a", shoe:"#e0b050", lips:1 },
  { n:"Walt", old:1, skin:"rose", h:.97, w:.94, nose:3, hair:"fringe", hc:"grey", hat:"flat", hatc:"#6a6250", beard:"white", top:"vest", c1:"#5a5040", c2:"#d8d2c2", legs:"pants", c3:"#4a463e", shoe:"#4a3424" },
  { n:"Zoe", f:1, skin:"pale", h:.97, w:.90, waist:4, nose:-2, hair:"mohawk", hc:"green", hoop:1, top:"leather", c1:"#1c1d22", c2:"#e8e4da", studs:1, legs:"pants", c3:"#7a2430", shoe:"#17181c", lips:2, tattoo:1 },
  { n:"Hank", skin:"tan", h:1.08, w:1.02, nose:2, chin:3, hair:"slick", hc:"blond", hat:"cowboy", hatc:"#b8895a", beard:"horse", top:"shirt", c1:"#5f86a8", c2:"#d8e0e8", legs:"jeans", c3:"#33496c", shoe:"#7a4a2a", buckle:1 },
  { n:"Mina", f:1, skin:"deep", h:.95, w:.93, waist:3, hair:"locs", hc:"brown", hat:"beanie", hatc:"#c8372c", eyes:"round", top:"hivis", c1:"#e6f03c", c2:"#5a636e", legs:"pants", c3:"#34445e", shoe:"#c08a3c" }
];
/* somebody new. The same seed is always the same person */
function random(seed){
  var r = rng(seed + 3), p = function(l){ return l[Math.floor(r() * l.length) % l.length]; }, f = r() < .5, old = r() < .16, big = r() < .18, warm = ["#b8463a", "#2f6db3", "#e0b030", "#3f8a5a", "#7a4a8c", "#d8d4c8", "#2b2e36", "#c8541c", "#5f86a8", "#c05a7a", "#1f7a78", "#8a6a4a", "#eceef1", "#5a636e"];
  return { f:f ? 1 : 0, old:old ? 1 : 0, skin:p(Object.keys(SKIN)), h:(f ? .90 : .97) + r() * .13 - (old ? .03 : 0), w:(big ? 1.12 : .88) + r() * .14, hair:f ? p(["long", "bob", "pony", "bun", "wavy", "afro", "braid", "scarf", "curls", "locs", "long", "crop"]) : p(["crop", "quiff", "buzz", "bald", "slick", "curls", "afro", "cap", "locs", "crop", "crop", "beanie"]), hc:old ? p(["grey", "white"]) : p(["black", "black", "brown", "brown", "chest", "blond", "light", "red", r() < .3 ? "pink" : "black", r() < .3 ? "blue" : "brown"]), hatc:p(warm), beard:!f && r() < .35 ? "full" : "", eyes:r() < .16 ? "round" : r() < .12 ? "shade" : "",
    top:p(["tee", "shirt", "hoodie", "stripe", "coat", "suit", "vest", f ? "dress" : "tank", "tee", "plaid"]), c1:p(warm), c2:p(warm), legs:f && r() < .42 ? "skirt" : r() < .2 ? "shorts" : "pants", c3:p(["#27313f", "#3d5274", "#2b2e36", "#5c4a36", "#b9a27c", "#46608a", "#4a463e", "#7a2430"]), shoe:p(["#eceef1", "#17181c", "#6d4527", "#c8372c", "#e0b030"]), bag:p(["", "", "", "tote", "pack", "case", "phone"]), bagc:p(warm) };
}

/* ---------- painting ---------- */
function canvas(w, h){ var cv = document.createElement("canvas"); cv.width = Math.ceil(w); cv.height = Math.ceil(h); return cv; }
function path(c, p, close){ c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++){ var q = p[i]; if (q.length === 2) c.lineTo(q[0], q[1]); else if (q.length === 4) c.quadraticCurveTo(q[0], q[1], q[2], q[3]); else c.bezierCurveTo(q[0], q[1], q[2], q[3], q[4], q[5]); } if (close !== false) c.closePath(); }
/* a shape with a dark edge, shading from the front light, and whatever detail(c) draws inside it */
function shape(c, p, col, detail, edge){ var b = rgb(col); c.save(); path(c, p); c.lineJoin = "round"; c.lineWidth = edge === undefined ? 2.6 : edge; c.strokeStyle = "#0e0b0a"; if (edge !== 0) c.stroke(); c.fillStyle = col; c.fill(); c.clip(); if (detail) detail(c, b); c.restore(); }
/* strands: from - to with a bend, lighter and darker than the hair */
function strands(c, b, n, f, wide){ c.lineCap = "round"; for (var i = 0; i < n; i++){ var q = f(i / n, hash(i * 3.3 + n), hash(i * 7.1 + n)), k = .45 + hash(i * 5.7) * 1.0; c.strokeStyle = b[0] + b[1] + b[2] < 90 ? hex([b[0] + 26 * k, b[1] + 26 * k, b[2] + 30 * k], .9) : hex(b, .55 + k * .62); c.globalAlpha = .6; c.lineWidth = (wide || 1) * (.7 + hash(i * 9.1) * .9); c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[2], q[3], q[4], q[5]); c.stroke(); } c.globalAlpha = 1; }
function sheen(c, x0, y0, x1, y1, a){ var g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, "rgba(255,240,215," + a + ")"); g.addColorStop(.5, "rgba(255,240,215,0)"); g.addColorStop(1, "rgba(0,0,0," + a * 1.3 + ")"); c.fillStyle = g; c.fillRect(-60, -60, 260, 320); }

/* the part as it is in the sheet, with every dot sorted and recolored: tone(kind of dot, how bright, x, y) gives the new color or null to leave out */
function base(n, dark, tone, warp){
  var K = SHOP_ROOM.parts, q = K.P.at["p_" + n + (dark ? "2" : "")], im = K.img("atlas"); if (!im || !q) return null; var w = q[2], h = q[3], a = canvas(w, h), c = a.getContext("2d", { willReadFrequently:true }); c.drawImage(im, q[0], q[1], w, h, 0, 0, w, h); var S = c.getImageData(0, 0, w, h), D = c.createImageData(w, h), s = S.data, d = D.data, x, y;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++){
    var sx = warp ? warp(x, y) : x, j = (y * w + cl(Math.round(sx), 0, w - 1)) * 4, i = (y * w + x) * 4; if (sx < 0 || sx > w - 1 || s[j + 3] < 8) continue; var r = s[j], g = s[j + 1], b = s[j + 2], v = Math.max(r, g, b), kind = r > 52 && r > g * 1.95 && r > b * 1.7 ? "red" : v > 105 && r < g * 1.25 && r >= b ? "cream" : r > 60 && r > g * 1.18 && g > b * 1.05 ? "skin" : v < 40 ? "edge" : "cloth", o = tone(kind, v, x, y, [r, g, b]); if (!o) continue; d[i] = cl(o[0], 0, 255); d[i + 1] = cl(o[1], 0, 255); d[i + 2] = cl(o[2], 0, 255); d[i + 3] = s[j + 3] * (o[3] === undefined ? 1 : o[3]); }
  c.putImageData(D, 0, 0); return { cv:a, w:w, h:h };
}
var mul = function(col, k){ return [col[0] * k, col[1] * k, col[2] * k]; }, mixc = function(a, b, t){ return [0, 1, 2].map(function(i){ return a[i] + (b[i] - a[i]) * t; }); };
function sheet(b){ var cv = canvas((b.w + M * 2) * Z, (b.h + M * 2) * Z), c = cv.getContext("2d"); c.scale(Z, Z); c.translate(M, M); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; return { cv:cv, c:c, w:b.w, h:b.h, b:b }; }
var skinOf = function(o){ return rgb(SKIN[o.skin] || o.skin); };
function skinTone(o, v){ return skinAll(o, v); }
function skinAll(o, v){ var t = skinOf(o), k = v / 214; return [t[0] * Math.pow(k, 1.0), t[1] * Math.pow(k, 1.12), t[2] * Math.pow(k, 1.18)]; }

/* ---------- the head ---------- */
var UNDER = { cap:1, beanie:1 };
function head(o){
  var hc = HAIR[o.hc] || o.hc, H = rgb(hc), hat = o.hat || (o.hair === "cap" ? "cap" : o.hair === "beanie" ? "beanie" : ""), cap = hat === "cap", none = o.hair === "scarf" || o.hair === "bald", clean = o.f || !o.beard, T = skinOf(o), nose = o.nose || 0, chin = (o.chin || 0) - (o.f ? 1.5 : 0);
  var bell = function(y, m, s){ var q = (y - m) / s; return Math.exp(-q * q); }, line = function(x){ return x < 8 ? 40 : x < 40 ? 39 - (x - 8) * .33 : x < 61 ? 30.5 : 37; };
  var b = base("head", false, function(kind, v, x, y, c){
    if (cap){ if (kind === "red") return mul(rgb(x > 57 && y > 21 ? o.brim || o.hatc : o.hatc), v / 178); if (y < 30 && kind === "cream") return mul([236, 232, 220], v / 228); } else if (y < line(x)) return null;
    if (x < 21 && y < 62 && v < 82 || x < 41 && x > 20 && y < 48 && v < 70 && !(x > 21 && x < 34 && y > 34 && v > 48)) return cap && !none ? mul(H, .35 + v / 62) : null;              /* his own hair goes */
    if (kind === "edge" && v < 34 && !(x > 46 && y > 32 && y < 44)) return c;
    if (x > 44 && y > 31 && y < 37 && v < 96) return o.f ? skinTone(o, 172) : mul(H, .5 + v / 120);                                                /* eyebrow */
    if (x > 45 && x < 57 && y > 36 && y < 43 && (v < 90 || c[2] > 120)) return c[2] > 120 ? [238, 236, 230] : mul(c, .9);                                              /* eye */
    if (x > 50 && y > 54 && y < 60.5 && v < 196 && o.lips && kind === "skin") return mixc(skinTone(o, Math.max(v, 110)), o.lips === 2 ? [60, 24, 40] : [176, 52, 58], .42);
    if (clean && y > 50 && x > 33 && !(x > 51 && y > 53 && y < 60)) v = v < 60 ? v : v + (198 - (y - 50) * 2.4 - v) * .72; if (o.f && y > 36) v = v < 60 ? v : v + (204 - v) * .25;
    return skinTone(o, v);
  }, function(x, y){ if (x < 46) return x; var g = nose * bell(y, 47, 6) + chin * bell(y, 67, 7); return 46 + (x - 46) / (1 + g / 17); });
  if (!b) return null; var q = sheet(b), c = q.c, skull = [[58, 38], [60, 33, 59.5, 25], [57, 8, 38, 3], [16, 1, 8, 18], [3, 34, 10, 50], [14, 62], [40, 62], [44, 44]];
  /* what hangs behind the neck */
  var back = { long:[[4, 18], [-6, 50, -4, 92], [6, 104, 24, 98], [30, 80, 24, 40]], wavy:[[3, 16], [-12, 34, -5, 50], [-14, 66, -4, 82], [-6, 100, 14, 98], [30, 96, 26, 74], [30, 60, 24, 36]], bob:[[3, 18], [-6, 40, -1, 64], [10, 71, 26, 66], [30, 50, 26, 36]] }[o.hair];
  var fall = function(c2, B){ strands(c2, B, 70, function(u, a, e){ var x = -8 + u * 40; return [16 + (x - 12) * .5, 4 + a * 20, x - 4 + e * 6, 50, x + (e - .5) * 8, 106]; }, 1.2); sheen(c2, 24, 0, -8, 70, .22); };
  if (back) shape(c, back, hc, fall);
  if (!cap) shape(c, skull, sk(1), function(c2){ var g = c2.createLinearGradient(10, 40, 60, 10); g.addColorStop(0, "rgba(40,16,6,.34)"); g.addColorStop(.6, "rgba(40,16,6,0)"); g.addColorStop(1, "rgba(255,236,210,.20)"); c2.fillStyle = g; c2.fillRect(-10, -10, 90, 90); });
  function sk(k){ return "#" + T.map(function(v){ return ("0" + Math.round(cl(v * k, 0, 255)).toString(16)).slice(-2); }).join(""); }
  c.drawImage(b.cv, 0, 0);
  if (!cap){ c.fillStyle = sk(.98); c.globalAlpha = .9; c.beginPath(); c.moveTo(42, 28); c.lineTo(59, 27); c.lineTo(59.2, 33); c.quadraticCurveTo(50, 31, 42, 35); c.fill(); c.globalAlpha = 1; }
  if (o.f){ c.strokeStyle = "#120c0a"; c.lineWidth = 1.5; c.lineCap = "round"; c.beginPath(); c.moveTo(46.5, 38.6); c.quadraticCurveTo(51, 35.8, 56, 38.4); c.lineTo(57.8, 37.2); c.stroke(); c.strokeStyle = hc; c.lineWidth = 1.3; c.beginPath(); c.moveTo(45.6, 34); c.quadraticCurveTo(50, 29.8, 58, 32); c.stroke(); }
  if (o.old){ c.strokeStyle = "rgba(60,26,12,.42)"; c.lineWidth = .9; [[[44, 40], [42, 43, 43, 46]], [[47, 50], [45, 55, 47, 60]], [[47, 27], [52, 25.6, 57, 27]], [[46, 30], [51, 28.4, 57, 30]], [[36, 66], [42, 70, 48, 70]]].forEach(function(p){ path(c, p, false); c.stroke(); }); }
  if (o.freck){ c.fillStyle = "rgba(150,70,30,.55)"; for (var i = 0; i < 12; i++) c.fillRect(44 + hash(i) * 14, 44 + hash(i * 3) * 6, .9, .9); }
  /* beards */
  var bc = o.beard === "white" ? "#e6e2da" : o.hc === "white" ? "#e2ded6" : hc, down = function(len){ return function(c2, B){ strands(c2, B, 80, function(u, a, e){ var x = 33 + u * 28; return [x, 46 + a * 18, x + 2, 62, x + 2 + (e - .5) * 7, 66 + len + a * 6]; }, .9); sheen(c2, 60, 44, 34, 78, .20); }; }, jaw = function(y){ return [[35, 40], [37, 52, 45, 56], [48, 60, 51, 61], [57, 63, 60, 60], [63, 66, 59, y - 4], [54, y + 3, 45, y], [35, y - 5, 33, 54]]; }, lip = [[46, 58], [49, 51, 59, 51], [62, 53, 60.5, 56], [54, 55, 46, 58]];
  if (o.beard === "full"){ shape(c, jaw(77), bc, down(10), 1.8); shape(c, lip, bc, down(-8), 1.2); } if (o.beard === "white"){ shape(c, jaw(84), bc, down(18), 1.8); shape(c, lip, bc, down(-8), 1.2); }
  if (o.beard === "short"){ c.save(); c.globalAlpha = .80; shape(c, jaw(71.5), bc, down(2), 0); shape(c, lip, bc, down(-8), 0); c.restore(); } if (o.beard === "stub"){ c.fillStyle = hc; for (i = 0; i < 260; i++){ var bx = 34 + hash(i * 1.7) * 26, by = 50 + hash(i * 2.9) * 22; if (by < 52 + (60 - bx) * .1 || bx > 51 && by > 53 && by < 60) continue; c.globalAlpha = .45; c.fillRect(bx, by, .8, .8); } c.globalAlpha = 1; }
  if (o.beard === "tache") shape(c, [[44, 60], [47, 50, 60, 50], [63, 53, 61, 56.5], [54, 55, 44, 60]], bc, down(-6), 1.4); if (o.beard === "horse"){ shape(c, [[45, 72], [43, 56, 50, 51], [58, 49, 62, 54], [60, 57, 53, 56], [49, 60, 50, 72]], bc, down(4), 1.4); }
  /* the ear, cut out of the painted head, goes back on top of the hair */
  var ear = function(){ c.save(); c.beginPath(); c.ellipse(27, 44.5, 6.9, 10.4, -.12, 0, TAU); c.clip(); c.drawImage(b.cv, 0, 0); c.restore(); }, slick = [[57.5, 15], [52, 1, 32, -1], [12, -2, 4, 16], [0, 34, 9, 57], [15, 60, 19, 55], [18, 40, 24, 33], [31, 31, 35, 36], [36, 44, 38.5, 45], [42, 40, 41, 32], [46, 22, 57.5, 15]], flow = function(c2, B){ strands(c2, B, 90, function(u, a, e){ return [56 - a * 6, 6 + u * 20, 26 + e * 8, -4 + u * 26, 4 + a * 6, 14 + u * 48]; }); sheen(c2, 46, -4, 6, 44, .30); };
  var st = o.hair, S1 = function(p, fn){ shape(c, p, hc, fn || flow); }, curls = function(n, r, box){ return function(c2, B){ for (var i = 0; i < n; i++){ var x = box[0] + hash(i * 1.3) * box[2], y = box[1] + hash(i * 2.7) * box[3], R = r * (.6 + hash(i * 4.1) * .7); c2.strokeStyle = B[0] + B[1] + B[2] < 90 ? hex([B[0] + 20, B[1] + 18, B[2] + 18], .7 + hash(i) * .6) : hex(B, .6 + hash(i) * .85); c2.globalAlpha = .75; c2.lineWidth = 1.3; c2.beginPath(); c2.arc(x, y, R, hash(i * 9) * 6, hash(i * 9) * 6 + 4.2); c2.stroke(); } c2.globalAlpha = 1; sheen(c2, box[0] + box[2], box[1], box[0], box[1] + box[3], .28); }; };
  var bumpy = function(cx, cy, rx, ry, a0, a1, n, amp){ var p = [], i; for (i = 0; i <= n; i++){ var a = a0 + (a1 - a0) * i / n, m = a - (a1 - a0) / n / 2; if (!i) p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); else p.push([cx + Math.cos(m) * (rx + amp), cy + Math.sin(m) * (ry + amp), cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; };
  if (hat && !cap && !none && st !== "locs") st = st === "fringe" ? "fringe" : "slick";
  if (st === "crop" || st === "slick" || st === "bun" || st === "pony" || st === "braid" || st === "bob" || st === "long" || st === "wavy"){
    if (st === "pony") shape(c, [[7, 12], [-14, 8, -20, 34], [-26, 62, -14, 84], [-6, 80, -7, 60], [-8, 34, 8, 30]], hc, function(c2, B){ strands(c2, B, 50, function(u, a){ return [6, 14 + u * 14, -18 + u * 8, 30, -18 + u * 10 + a * 3, 84]; }, 1.2); sheen(c2, 6, 8, -22, 70, .25); });
    if (st === "bun") shape(c, bumpy(-1, 9, 10, 10, 0, TAU, 9, 1.6), hc, curls(40, 6, [-14, -4, 26, 26]));
    S1(slick); if (st === "pony" || st === "bun"){ c.fillStyle = st === "pony" ? "#c8372c" : "#e0b050"; c.fillRect(3, 13, 4, 12); }
    if (st === "braid"){ for (i = 0; i < 9; i++) shape(c, [[2 - i * .4, 40 + i * 9], [-9 - i * .3, 45 + i * 9, 1 - i * .3, 53 + i * 9], [11 - i * .3, 45 + i * 9, 2 - i * .4, 40 + i * 9]], hc, function(c2, B){ sheen(c2, 8, 36, -8, 130, .2); strands(c2, B, 14, function(u){ return [2, 40 + u * 80, 6, 46 + u * 80, 0, 52 + u * 80]; }); }, 1.6); c.fillStyle = "#e0b050"; c.fillRect(-4, 119, 6, 5); }
    if (st === "bob" || st === "long" || st === "wavy"){ var L = st === "bob" ? 64 : 58; S1([[57.5, 15], [52, 0, 32, -2], [10, -2, 3, 18], [-3, 40, 1, L], [14, L + 5, 30, L - 2], [37, 50, 38, 38], [41, 26, 57.5, 15]], function(c2, B){ strands(c2, B, 90, function(u, a, e){ var x = -2 + u * 42; return [44 - a * 8, -2 + a * 8, x + 6, 14, x + (st === "wavy" ? Math.sin(u * 30) * 4 : 0), 70]; }, 1.1); sheen(c2, 44, -4, -2, 56, .30); }); }
    else if (st !== "crop" || !o.f) ear(); else ear();
    if (o.bangs) S1([[57, 12], [61, 24, 59.5, 31.5], [50, 29, 42, 32], [40, 18, 46, 6]], function(c2, B){ strands(c2, B, 34, function(u, a){ var x = 40 + u * 22; return [46 + a * 6, 2, x + 2, 14, x, 34]; }); });
  }
  if (st === "quiff"){ S1([[58, 17], [66, 6, 56, -6], [38, -14, 20, -6], [4, 2, 5, 24], [6, 40, 11, 52], [16, 54, 20, 50], [19, 40, 24, 33], [31, 31, 35, 36], [36, 43, 38.5, 44], [42, 38, 41, 31], [47, 22, 58, 17]], function(c2, B){ strands(c2, B, 90, function(u, a){ return [60 - u * 10, 14 - u * 4, 48 - u * 20, -14 + u * 16, 8 + a * 8, 0 + u * 52]; }); sheen(c2, 50, -12, 10, 40, .32); }); ear(); }
  if (st === "buzz" || st === "mohawk"){ c.save(); path(c, slick); c.clip(); path(c, skull); c.clip(); c.globalAlpha = st === "buzz" ? .62 : .34; c.fillStyle = hc; c.fillRect(-10, -10, 90, 90); c.globalAlpha = .5; for (i = 0; i < 700; i++){ c.fillStyle = hash(i) < .5 ? "#0e0b0a" : sk(.9); c.fillRect(-2 + hash(i * 1.1) * 62, -4 + hash(i * 2.3) * 64, .8, .8); } c.restore(); ear(); }
  if (st === "mohawk") S1([[57, 12], [66, -4, 62, -18], [50, -26, 34, -27], [10, -26, -6, -8], [-14, 10, -8, 30], [0, 26, 5, 26], [6, 12, 20, 5], [40, 0, 57, 12]], function(c2, B){ strands(c2, B, 80, function(u, a){ var g = u * 2.5; return [30 + Math.cos(g) * 26, 20 - Math.sin(g) * 18, 30 + Math.cos(g) * 40, 18 - Math.sin(g) * 34, 28 + Math.cos(g) * 46 + a * 4, 18 - Math.sin(g) * 50]; }, 1.4); sheen(c2, 40, -26, 20, 20, .32); });
  if (st === "afro"){ shape(c, bumpy(26, 20, 33, 31, -.35, 3.3 + 1.7, 17, 3).concat([[40, 42], [36, 34]]), hc, curls(330, 3.4, [-14, -18, 78, 74])); shape(c, [[57, 15], [44, 2, 26, 4], [14, 34, 34, 46], [41, 38, 41, 31], [48, 21, 57, 15]], hc, curls(110, 3.4, [14, 0, 46, 48]), 0); }
  if (st === "curls"){ shape(c, [[57, 16]].concat(bumpy(30, 20, 28, 24, -.2, -3.5, 11, 3.4)).concat([[6, 48], [12, 58, 18, 54], [18, 40, 24, 33], [31, 31, 35, 36], [40, 40, 42, 31], [50, 24, 57, 16]]), hc, curls(170, 4.6, [-4, -10, 68, 70])); ear(); }
  if (st === "locs"){ S1(slick); for (i = 0; i < 9; i++){ var lx = 22 - i * 3.2, ll = 70 + hash(i * 3) * 18; shape(c, [[lx, 26], [lx - 6 - i * .4, 50, lx - 4 - i * .5, ll], [lx + 1 - i * .5, ll + 5, lx + 3 - i * .4, ll - 1], [lx + 3, 50, lx + 5, 26]], hc, function(c2, B){ for (var y = 26; y < 96; y += 4){ c2.strokeStyle = hex([B[0] + 30, B[1] + 24, B[2] + 20], 1.1); c2.globalAlpha = .55; c2.lineWidth = 1.1; c2.beginPath(); c2.moveTo(lx - 12, y + 3); c2.lineTo(lx + 8, y); c2.stroke(); } }, 1.5); } }
  if (st === "fringe"){ S1([[3, 30], [0, 46, 9, 59], [16, 60, 19, 54], [18, 40, 23, 34], [30, 30, 35, 36], [30, 24, 18, 26], [10, 24, 3, 30]], function(c2, B){ strands(c2, B, 60, function(u, a){ return [30 - u * 24, 26 + a * 8, 14, 36, 4 + u * 14, 60]; }); }); ear(); }
  if (st === "bald" || st === "fringe" && !hat){ c.fillStyle = "rgba(255,246,228,.42)"; c.beginPath(); c.ellipse(40, 10, 9, 3.2, -.25 + .4, 0, TAU); c.fill(); if (st === "bald") ear(); }
  if (st === "scarf"){ shape(c, [[57, 19], [54, 2, 32, -3], [8, -4, 1, 20], [-5, 50, 2, 74], [6, 100, 40, 100], [54, 94, 50, 76], [44, 73, 41, 64], [37, 46, 42, 32], [48, 24, 57, 19]], hc, function(c2, B){ sheen(c2, 46, -2, 2, 86, .30); [[[56, 20], [36, 20, 34, 50], [36, 72, 50, 80]], [[50, 12], [22, 14, 24, 52], [26, 80, 46, 90]], [[40, 4], [10, 12, 12, 54], [14, 84, 34, 96]], [[44, 74], [24, 76, 4, 66]], [[48, 82], [26, 86, 4, 78]]].forEach(function(p, n){ c2.strokeStyle = n % 2 ? hex(B, .62) : hex(B, 1.35); c2.lineWidth = 1.7; c2.globalAlpha = .75; path(c2, p, false); c2.stroke(); }); c2.globalAlpha = 1; }); }
  /* hats */
  var band = function(y0, y1, col){ c.fillStyle = col; c.beginPath(); c.moveTo(4, y0 + 3); c.quadraticCurveTo(32, y0 - 3, 60, y0 - 4); c.lineTo(60.5, y1 - 4); c.quadraticCurveTo(32, y1 - 3, 3, y1 + 3); c.fill(); };
  if (hat === "beanie") shape(c, [[61, 25], [58, 0, 32, -7], [8, -8, 2, 20], [0, 30, 2, 38], [30, 32, 61, 25]], o.hatc, function(c2, B){ sheen(c2, 46, -6, 2, 40, .30); c2.strokeStyle = hex(B, .66); c2.lineWidth = 1.2; for (var i = 0; i < 17; i++){ c2.beginPath(); c2.moveTo(30, -8); c2.quadraticCurveTo(4 + i * 3.6, 6, 1 + i * 3.8, 27); c2.stroke(); } c2.fillStyle = hex(B, .82); c2.beginPath(); c2.moveTo(0, 27); c2.quadraticCurveTo(30, 20, 62, 15); c2.lineTo(62, 27); c2.quadraticCurveTo(30, 33, 0, 39); c2.fill(); c2.strokeStyle = hex(B, 1.2); for (i = 0; i < 22; i++){ c2.beginPath(); c2.moveTo(i * 2.9, 28 - i * .5); c2.lineTo(i * 2.9, 38 - i * .5); c2.stroke(); } });
  if (hat === "flat"){ shape(c, [[66, 22], [58, 4, 34, 1], [10, 0, 1, 18], [-2, 26, 2, 33], [30, 30, 54, 25], [62, 27, 70, 27], [71, 24, 66, 22]], o.hatc, function(c2, B){ sheen(c2, 50, 0, 6, 34, .26); c2.globalAlpha = .4; for (var i = 0; i < 30; i++){ c2.strokeStyle = i % 2 ? hex(B, .7) : hex(B, 1.3); c2.lineWidth = .9; c2.beginPath(); c2.moveTo(-6 + i * 2.8, -2); c2.lineTo(-14 + i * 2.8, 36); c2.stroke(); } c2.globalAlpha = 1; c2.strokeStyle = hex(B, .5); c2.beginPath(); c2.moveTo(44, 22); c2.quadraticCurveTo(58, 18, 67, 22); c2.stroke(); }); }
  if (hat === "cowboy"){ shape(c, [[8, 28], [4, -10, 16, -17], [28, -11, 36, -17], [50, -20, 55, -6], [58, 10, 57, 24], [30, 30, 8, 28]], o.hatc, function(c2, B){ sheen(c2, 52, -18, 6, 30, .30); c2.strokeStyle = hex(B, .6); c2.lineWidth = 2.4; c2.beginPath(); c2.moveTo(17, -14); c2.quadraticCurveTo(28, -4, 44, -14); c2.stroke(); }); band(18, 26, "#4a2c1a"); c.fillStyle = "#d8dde4"; c.fillRect(44, 18, 5, 6); shape(c, [[-24, 14], [-8, 33, 32, 29], [66, 26, 92, 12], [80, 32, 34, 37], [-12, 40, -24, 14]], o.hatc, function(c2, B){ sheen(c2, 40, 14, 30, 42, .34); }); }
  /* glasses and jewelry */
  if (o.eyes){ c.strokeStyle = "#101114"; c.lineWidth = 1.7; c.beginPath(); c.moveTo(27, 40); c.lineTo(48, 38.6); c.stroke(); c.beginPath(); if (o.eyes === "round") c.ellipse(53, 40.6, 5.2, 6.4, 0, 0, TAU); else c.rect(47.5, 35.6, 11, 9); c.fillStyle = o.eyes === "shade" ? "#1a2430" : "rgba(190,225,245,.28)"; c.fill(); c.stroke(); c.fillStyle = "rgba(255,255,255,.65)"; c.fillRect(50, 37.4, 1.2, 4.4); }
  if (o.hoop){ c.strokeStyle = "#e0b050"; c.lineWidth = 1.6; c.beginPath(); c.arc(25.5, 60, 5.2, 0, TAU); c.stroke(); } if (o.stud){ c.fillStyle = "#f4f0dc"; c.beginPath(); c.arc(26, 54.6, 1.8, 0, TAU); c.fill(); }
  return q;
}

/* ---------- clothes ---------- */
var LONG = { cardigan:1, hoodie:1, plaid:1, bomber:1, leather:1, suit:1, coat:1, puffer:0, denim:1, shirt:1, vest:1, hivis:1 }, OPEN = { cardigan:1, bomber:1, leather:1, suit:1, denim:1 };
var flatTop = { tee:1, tank:1, hoodie:1, dress:1, puffer:1, coat:1, cardigan:1, bomber:1, leather:1, suit:1, vest:1, hivis:1, denim:1 };
function weave(c, o, w, h){                                         /* the pattern of the cloth */
  var a = rgb(o.c1), i; if (o.top === "plaid"){ for (i = 0; i < 12; i++){ c.globalAlpha = .55; c.fillStyle = o.c2; c.fillRect(i * 15 - 3, 0, 6, h); c.fillRect(0, i * 17 - 3, w, 6); c.globalAlpha = .5; c.fillStyle = sh(o.c1, 1.7); c.fillRect(i * 15 + 6, 0, 1.4, h); c.fillRect(0, i * 17 + 8, w, 1.4); } }
  if (o.top === "floral") for (i = 0; i < 46; i++){ var x = hash(i * 1.9) * w, y = hash(i * 3.1) * h, k; c.globalAlpha = .9; c.fillStyle = i % 3 ? o.c2 : "#f4f2ec"; for (k = 0; k < 5; k++){ c.beginPath(); c.arc(x + Math.cos(k * 1.257) * 2.6, y + Math.sin(k * 1.257) * 2.6, 1.9, 0, TAU); c.fill(); } c.fillStyle = "#b8361f"; c.fillRect(x - 1, y - 1, 2, 2); }
  if (o.print === "stripe") for (i = 0; i < 12; i++){ c.globalAlpha = .85; c.fillStyle = o.c2; c.fillRect(0, i * 13 + 4, w, 4.4); }
  c.globalAlpha = 1;
}
function warpBody(o){ var bell = function(y, m, s){ var q = (y - m) / s; return Math.exp(-q * q); }; return function(x, y){ var f = 1 + ((o.belly || 0) * bell(y, 100, 34) + (o.f ? 4 * bell(y, 56, 15) : 0) - (o.waist || 0) * 1.6 * bell(y, 104, 26)) / 42; return x < 36 ? (o.waist ? 36 - (36 - x) / (1 - o.waist * .010 * bell(y, 104, 28)) : x) : 36 + (x - 36) / f; }; }
function torso(o){
  var A = rgb(o.c1), B = rgb(o.c2), open = OPEN[o.top], flat = flatTop[o.top], belly = o.belly || 0, wide = canvas(1, 1), b = base("torso", false, function(kind, v, x, y, c){
    var fr = 78 + belly * .7, inner = open && x > 62 + y * .06 && y < 134; if (y > 134 && kind !== "red"){ if (o.legs === "skirt" && o.top === "dress") return mul(A, .55 + v / 300); if (o.buckle && x > 66 && v > 100) return [226, 196, 110]; return c; }
    if (kind === "edge") return c; var k = v / 176; if (kind === "cream"){ if (!flat) return mul(o.top === "polo" ? B : o.top === "shirt" ? A : o.top === "floral" ? A : B, v / 228 * 1.05); k = .92; } if (flat && x > 46 && x < 72 && y > 38 && y < 96 && (kind === "cream" || k < .9)) k = .93 - Math.abs(x - 60) * .004;
    if (kind === "skin" || kind === "cloth" && y < 32) return c; return mul(inner ? B : A, Math.max(.2, k)); }, null); if (!b) return null;
  /* stretch the body sideways: a belly, a waist. Done on a wider strip, so nothing is cut off */
  var q = sheet(b), c = q.c, wf = warpBody(o), src = b.cv, out = canvas(b.w + 40, b.h), oc = out.getContext("2d"), y; for (y = 0; y < b.h; y++){ var inv = function(sx){ if (sx < 36) return sx; var lo = 36, hi = b.w + 38, n; for (n = 0; n < 12; n++){ var m = (lo + hi) / 2; if (wf(m, y) < sx) lo = m; else hi = m; } return lo; }, back = o.waist ? 36 - 36 * (1 - o.waist * .010 * Math.exp(-Math.pow((y - 104) / 28, 2))) : 0, e = inv(b.w); oc.drawImage(src, 0, y, 36, 1, back, y, 36 - back, 1); oc.drawImage(src, 36, y, b.w - 36, 1, 36, y, e - 36, 1); }
  c.drawImage(out, 0, 0); var W = b.w + 40, ins = function(f){ var t = canvas(out.width * Z, out.height * Z), d = t.getContext("2d"); d.scale(Z, Z); f(d); d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = "destination-in"; d.drawImage(out, 0, 0, t.width, t.height); c.drawImage(t, 0, 0, out.width, out.height); };
  var edge = function(y){ var x; for (x = 0; x < W; x++) if (wf(x, y) > 80) return x; return 80; };
  ins(function(d){ d.save(); d.beginPath(); d.rect(0, 0, W, 134); d.clip(); d.globalCompositeOperation = "source-over"; d.globalAlpha = 1; weave(d, o, W, 134); d.restore();
    if (o.top === "plaid" || o.top === "floral" || o.print){ var g = d.createLinearGradient(0, 0, W - 30, 0); g.addColorStop(0, "rgba(0,0,0,.42)"); g.addColorStop(.4, "rgba(0,0,0,.05)"); g.addColorStop(.8, "rgba(255,255,255,.08)"); g.addColorStop(1, "rgba(0,0,0,.18)"); d.fillStyle = g; d.fillRect(0, 0, W, 134); }
    var L = function(p, col, w){ d.strokeStyle = col; d.lineWidth = w || 1.4; path(d, p, false); d.stroke(); }, dk = "rgba(8,8,12,.72)", lt = sh(o.c1, 1.45);
    if (open){ L([[60, 4], [66, 30, 67, 60], [70, 100, 69 + belly * .5, 134]], dk, 2.2); if (o.top !== "cardigan") L([[58, 4], [64, 30, 65, 60], [68, 100, 67, 134]], lt, 1); }
    if (o.top === "leather" || o.top === "bomber" || o.top === "denim"){ d.fillStyle = sh(o.c1, .72); d.fillRect(0, 124, 69, 10); for (var i = 0; i < 24; i++) L([[i * 3, 125], [i * 3, 134]], "rgba(255,255,255,.10)", 1); }
    if (o.top === "leather"){ shape(d, [[44, 10], [66, 14, 66, 34], [56, 42], [40, 20]], sh(o.c1, 1.25), null, 1.6); L([[46, 74], [60, 66]], "#aeb4bc", 1.8); L([[62, 34], [66, 80, 66, 122]], "#aeb4bc", 1.2); if (o.studs) for (i = 0; i < 14; i++){ d.fillStyle = "#cfd4da"; d.fillRect(6 + i * 4, 116, 1.8, 1.8); if (i < 6) d.fillRect(46 + i * 2.6, 20 + i * 3, 1.8, 1.8); } d.globalCompositeOperation = "lighter"; d.fillStyle = "rgba(190,200,220,.13)"; d.fillRect(50, 40, 7, 78); d.globalCompositeOperation = "source-over"; }
    if (o.top === "denim"){ L([[8, 46], [40, 52, 64, 48]], "#d9a35a", 1); shape(d, [[44, 54], [60, 54], [59, 74], [52, 79], [45, 74]], sh(o.c1, 1.12), null, 1.2); L([[45, 58], [59, 58]], "#d9a35a", 1); shape(d, [[42, 8], [62, 14], [60, 32], [48, 26]], sh(o.c1, 1.2), null, 1.4); }
    if (o.top === "suit"){ shape(d, [[50, 6], [66, 20, 70, 74], [60, 58], [62, 48], [52, 44]], sh(o.c1, 1.28), null, 1.5); d.fillStyle = "#17181c"; d.fillRect(63, 84, 3, 3); d.fillStyle = B2("#f4f2ec"); d.fillRect(47, 56, 9, 3); }
    if (o.top === "cardigan"){ for (i = 0; i < 5; i++){ d.fillStyle = "#5a4030"; d.beginPath(); d.arc(66 + i * .6, 44 + i * 19, 2, 0, TAU); d.fill(); } d.globalAlpha = .25; for (i = 0; i < 17; i++) L([[i * 4.2, 0], [i * 4.2 + 2, 134]], i % 2 ? "#000" : "#fff", 1); d.globalAlpha = 1; }
    if (o.top === "puffer" || o.top === "coat" && 0) for (i = 0; i < 8; i++){ L([[0, 14 + i * 16], [40, 20 + i * 16, W, 14 + i * 16]], dk, 2); L([[0, 17 + i * 16], [40, 23 + i * 16, W, 17 + i * 16]], "rgba(255,255,255,.28)", 2.4); }
    if (o.top === "coat"){ L([[56, 10], [62, 60, 60, 134]], dk, 1.8); for (i = 0; i < 4; i++){ d.fillStyle = "#4a3624"; d.beginPath(); d.arc(67, 40 + i * 24, 2.4, 0, TAU); d.fill(); } d.fillStyle = sh(o.c1, .74); d.fillRect(0, 98, W, 9); d.fillStyle = "#c9ced4"; d.fillRect(64, 97, 8, 11); }
    if (o.top === "vest"){ d.save(); d.beginPath(); d.rect(0, 0, 62, 134); d.clip(); d.globalAlpha = .26; for (i = 0; i < 34; i++) L([[i * 3, 0], [i * 3, 134]], i % 2 ? "#000" : "#fff", .9); d.restore(); L([[58, 24], [70, 60, 68, 134]], dk, 1.8); for (i = 0; i < 4; i++){ d.fillStyle = "#c9a24a"; d.fillRect(70, 70 + i * 16, 2.6, 2.6); } }
    if (o.top === "hivis"){ [[84], [110]].forEach(function(r){ d.fillStyle = "#e8541c"; d.fillRect(0, r[0] - 2, W, 15); d.fillStyle = "#eef0f2"; d.fillRect(0, r[0] + 1.5, W, 8); }); d.fillStyle = "#eef0f2"; d.fillRect(48, 0, 7, 84); L([[70, 10], [74, 60, 74, 134]], dk, 1.6); }
    if (o.top === "hoodie"){ L([[20, 104], [46, 92], [76, 94]], dk, 1.8); L([[20, 104], [22, 130]], dk, 1.6); L([[64, 20], [66, 34, 64, 48]], "#eceef1", 1.8); L([[69, 22], [71, 34, 70, 44]], "#eceef1", 1.8); }
    if (o.top === "polo"){ d.fillStyle = o.c2; d.fillRect(0, 60, W, 12); d.fillRect(0, 76, W, 3); }
    if (o.print === "bolt") shape(d, [[56, 44], [68, 44], [62, 58], [70, 58], [52, 82], [57, 64], [50, 64]], o.c2, null, 1);
    if (o.top === "tank"){ d.globalAlpha = .28; for (i = 0; i < 30; i++) L([[i * 4, 0], [i * 4, 134]], "#8a8674", 1); d.globalAlpha = 1; d.fillStyle = "rgba(120,100,60,.22)"; d.beginPath(); d.ellipse(66, 88, 9, 14, .3, 0, TAU); d.fill(); }
    if (o.top === "dress"){ for (i = 0; i < 40; i++){ var X = hash(i * 1.7) * 90, Y = hash(i * 2.9) * 134; d.fillStyle = i % 2 ? o.c2 : "#f4ead0"; d.beginPath(); d.moveTo(X, Y - 4); d.lineTo(X + 3.4, Y); d.lineTo(X, Y + 4); d.lineTo(X - 3.4, Y); d.fill(); } }
    if (o.legs === "braces"){ L([[34, 4], [26, 70, 30, 134]], "#3a2c1c", 5); L([[62, 12], [70, 70, 66, 134]], "#3a2c1c", 5); } if (o.chain) L([[58, 14], [70, 34, 74, 24]], "#e8c050", 2); });
  function B2(h){ return h; }
  if (o.top === "hoodie") shape(c, [[14, 24], [-8, 26, -4, 4], [4, -8, 30, -6], [40, 0, 40, 10], [30, 22, 14, 24]], o.c1, function(c2, B3){ sheen(c2, 34, -6, -6, 26, .28); c2.strokeStyle = hex(B3, .55); c2.lineWidth = 2; c2.beginPath(); c2.moveTo(4, 6); c2.quadraticCurveTo(20, 16, 38, 8); c2.stroke(); });
  /* a skirt goes over the legs */
  var tail = o.top === "coat"; if (o.legs === "skirt" || tail){ var len = tail ? 84 : o.top === "dress" ? 118 : o.tights ? 66 : 104, x0 = 10, x1 = edge(130) - 2, y0 = tail || o.top === "dress" ? 126 : 132, sc = canvas((x1 + 80) * Z, 300 * Z), s2 = sc.getContext("2d"); s2.scale(Z, Z); s2.translate(30, 10); shape(s2, [[x0, 0], [x0 - 10, len * .5, x0 - 18, len], [30, len + 9, x1 + 14, len], [x1 + 8, len * .5, x1, 0]], tail ? o.c1 : o.c3, function(c2, B3){ var i; if (o.top === "dress") for (i = 0; i < 60; i++){ var X = -12 + hash(i * 2.1) * 110, Y = hash(i * 1.3) * len; c2.fillStyle = i % 2 ? o.c2 : "#f4ead0"; c2.beginPath(); c2.moveTo(X, Y - 4); c2.lineTo(X + 3.4, Y); c2.lineTo(X, Y + 4); c2.lineTo(X - 3.4, Y); c2.fill(); } for (i = 0; i < 9; i++){ c2.strokeStyle = i % 2 ? hex(B3, .55) : hex(B3, 1.4); c2.globalAlpha = .6; c2.lineWidth = 2.4; c2.beginPath(); c2.moveTo(x0 + i * (x1 - x0) / 8, 0); c2.lineTo(x0 - 18 + i * (x1 - x0 + 32) / 8, len + 6); c2.stroke(); } c2.globalAlpha = 1; sheen(c2, 80, 0, 0, 40, .22); if (tail){ c2.strokeStyle = "rgba(8,8,12,.7)"; c2.lineWidth = 2; c2.beginPath(); c2.moveTo(x1 - 16, 0); c2.lineTo(x1 - 8, len + 6); c2.stroke(); } else if (o.top !== "dress"){ c2.fillStyle = "rgba(255,255,255,.35)"; c2.fillRect(-20, len - 9, 140, 3); } }); q.skirt = { cv:sc, x:-30, y:y0 - 10 }; }
  return q;
}
function limb(o, n, dark){
  var far = dark ? .72 : 1, C = rgb(o.c1), skinTone = function(o, v){ return dark ? skinAll(o, 214 - (214 - Math.min(214, v / .64)) * .55).map(function(q, i){ return q * [.80, .77, .78][i]; }) : skinAll(o, v); }, P3 = rgb(o.legs === "skirt" ? o.tights || SKIN[o.skin] : o.c3), sleeve = LONG[o.top], S0 = rgb(o.top === "vest" || o.top === "hivis" ? o.c2 : o.top === "puffer" ? o.c2 : o.c1), bare = o.legs === "skirt" && !o.tights, sho = rgb(o.shoe), thin = o.f ? .90 : 1, this_h = { fore:116, fist:107 }[n] || 100, b = base(n, dark, function(kind, v, x, y, c){
    if (n === "boot"){ if (o.sole && y > 36) return mul([236, 236, 230], v < 20 ? .5 : .8 + v / 400); return kind === "edge" && v < 26 ? c : mul(sho, Math.pow(v / 88, .8) * far); }
    if (n === "upper"){ if (o.top === "tank" || o.top === "puffer" && 0) return kind === "edge" ? c : skinTone(o, kind === "skin" ? v : 196 * (dark ? .64 : 1)); if (kind === "red") return mul(S0, v / 176); if (kind === "cream") return mul(sleeve || flatTop[o.top] ? S0 : rgb(o.top === "polo" ? o.c2 : o.c1), v / 228 * .92); if (kind === "skin") return sleeve || o.top === "puffer" ? mul(S0, v / 236) : skinTone(o, v); return c; }
    if (n === "fore" || n === "fist"){ if (kind === "skin") return (sleeve || o.top === "puffer") && y < this_h * .60 ? mul(S0, v / 236 * (y > this_h * .54 ? .72 : 1)) : skinTone(o, v); return c; }
    if (n === "hip" && y < 15) return c; if (v < 26) return c; if (o.legs === "shorts" && (n === "shin" || n === "thigh" && y > 112)) return skinTone(o, Math.min(214, 120 + v * 1.25) * (dark ? .64 : 1)); if (bare && n !== "hip") return skinTone(o, Math.min(214, 110 + v * 1.5) * (dark ? .64 : 1)); return mul(P3, v / 60 * far);
  }, function(x, y){ var w = { thigh:66, shin:43, upper:46, fore:44, fist:47 }[n]; return w ? w / 2 + (x - w / 2) / thin : x; }); if (!b) return null;
  var q = sheet(b), c = q.c; c.drawImage(b.cv, 0, 0); c.save(); c.globalCompositeOperation = "source-atop"; c.globalAlpha = dark ? .7 : 1;
  if (o.legs === "jeans" && !dark && (n === "thigh" || n === "shin")){ var fx = b.w * .56, fy = b.h * (n === "thigh" ? .55 : .08), fg = c.createRadialGradient(0, 0, 1, 0, 0, 10); fg.addColorStop(0, "rgba(223,233,246,.34)"); fg.addColorStop(1, "rgba(223,233,246,0)"); c.save(); c.translate(fx, fy); c.scale(b.w * .032, b.h * .045); c.fillStyle = fg; c.fillRect(-10, -10, 20, 20); c.restore(); c.globalAlpha = .8; c.fillStyle = "#c98f4a"; if (n === "shin") c.fillRect(0, b.h - 17, b.w, 1.2); }
  if (n === "upper" && (o.top === "plaid" || o.top === "floral" || o.print === "stripe")){ c.save(); if (!LONG[o.top]){ c.beginPath(); c.rect(0, 0, b.w, 38); c.clip(); } weave(c, o, b.w, b.h); c.restore(); } if ((n === "fore" || n === "fist") && o.top === "plaid"){ c.save(); c.beginPath(); c.rect(0, 0, b.w, b.h * .58); c.clip(); weave(c, o, b.w, b.h * .58); c.restore(); }
  if (n === "upper" && o.top === "polo"){ c.fillStyle = o.c2; c.fillRect(0, 36, b.w, 7); } if (n === "upper" && o.top === "hivis"){ c.fillStyle = "#eef0f2"; } if (n === "upper" && (o.top === "leather" || o.top === "denim")){ c.fillStyle = "rgba(255,255,255,.16)"; c.fillRect(26, 6, 6, 80); }
  if (n === "upper" && o.top === "puffer") for (var i = 0; i < 5; i++){ c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(0, 12 + i * 18, b.w, 2); }
  if (o.tattoo && (n === "fore" || n === "fist" || n === "upper" && o.top === "tank") && !(LONG[o.top] && n !== "x" && o.top !== "tank")){ c.strokeStyle = "rgba(28,44,62,.72)"; c.lineWidth = 2; for (i = 0; i < 5; i++){ c.beginPath(); c.arc(b.w * .48 + Math.sin(i * 2) * 5, 22 + i * 12, 5, i, i + 4.2); c.stroke(); } }
  if (o.watch && !dark && (n === "fore" || n === "fist")){ c.fillStyle = "#22252c"; c.fillRect(8, b.h * .57, 26, 6); c.fillStyle = "#e0b050"; c.fillRect(22, b.h * .56, 8, 8); }
  c.restore(); return q;
}

/* ---------- the big puppet asks for its parts here ---------- */
var who = {};
CAST.forEach(function(o, i){ who["folk" + i] = o; });
function has(id){ return !!who[id]; }
function part(id, n, dark){ var k = id + n + (dark ? 2 : 1), v = store[k]; if (v === undefined){ var o = who[id]; v = n === "head" ? head(o) : n === "torso" ? torso(o) : /^(upper|fore|fist|hip|thigh|shin|boot)$/.test(n) ? limb(o, n, dark) : null; if (!v && !SHOP_ROOM.parts.img("atlas")) return null; store[k] = v; if (v) delete v.c; } return v; }
/* in the light of the room */
function inLight(k, cv, bright){ var L = bright ? "#ffffff" : SHOP_ROOM.light().thing; if (L === "#ffffff") return cv; var q = lit[k]; if (q && q.L === L) return q.cv; q = lit[k] = { L:L, cv:canvas(cv.width, cv.height) }; var c = q.cv.getContext("2d"); c.drawImage(cv, 0, 0); c.globalCompositeOperation = "multiply"; c.fillStyle = L; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = "destination-in"; c.drawImage(cv, 0, 0); return q.cv; }
function piece(c, id, n, p, a, dark, bright){
  var v = part(id, n, dark), K = SHOP_ROOM.parts, j = K.JOINT[n], E = K.PER; if (!v) return false; var k = id + n + (dark ? 2 : 1), cv = inLight(k, v.cv, bright);
  c.save(); c.translate(p[0], -p[1]); c.rotate(a); c.drawImage(cv, -j[0] - M / E, -j[1] - M / E, cv.width / Z / E, cv.height / Z / E); if (v.skirt){ var s = inLight(k + "s", v.skirt.cv, bright); c.drawImage(s, -j[0] + v.skirt.x / E, -j[1] + v.skirt.y / E, s.width / Z / E, s.height / Z / E); } c.restore(); return true; }
/* a small picture budget: only the people you met lately stay painted */
function tidy(keep){ var ids = {}; Object.keys(store).forEach(function(k){ var m = /^folk\d+/.exec(k)[0]; ids[m] = 1; }); var l = Object.keys(ids).filter(function(i){ return i !== keep; }); if (l.length > 5) l.slice(0, l.length - 5).forEach(function(i){ [store, lit].forEach(function(S1){ Object.keys(S1).forEach(function(k){ if (k.indexOf(i) === 0 && !/\d/.test(k.charAt(i.length))) delete S1[k]; }); }); }); }

/* ---------- the small ones ----------
   R(dx, up, w, h, color): a block, dx from the middle of the body, up from the ground, both in units of 1/26 of a man's height.
   k: the step, -1 to 1. back: seen from behind. e: { wet, cold } */
function mini(R, o, k, back, e){
  e = e || {}; var w = o.w, s = SKIN[o.skin], hc = o.hair === "scarf" ? o.c2 : HAIR[o.hc] || o.hc, coat = e.cold && o.top !== "suit" ? o.c1 : 0, B = 3.8 * w, sk = o.legs === "skirt", lg = sk ? e.cold ? "#2b2e36" : s : o.c3, dk = "rgba(0,0,0,.26)", H = o.h, up = function(v){ return v * H; };
  var long = coat || /shirt|hoodie|coat|suit|plaid|leather|denim|bomber|cardigan|hivis/.test(o.top), arm = long ? o.c1 : s, a1 = 18 + k, a2 = 18 - k;
  R(-B - .8, up(19.4), B * 2 + 1.6, up(10.6), "#10131a"); R(-3.1, up(26.6), 6.2, up(7.4), "#10131a");
  if (/long|wavy|locs/.test(o.hair)) R(-3.2, up(25.6), 6.4, up(back ? 11 : 9), hc); if (o.hair === "afro") R(-4.1, up(28.4), 8.2, up(7), hc);
  /* legs and shoes */
  R(-3.3 * w + k * 1.4, up(10), 2.9 * w, up(10) - Math.max(0, k) * 2, lg); R(.4 * w - k * 1.4, up(10), 2.9 * w, up(10) - Math.max(0, -k) * 2, lg); if (o.legs === "shorts" && !e.cold){ R(-3.3 * w + k * 1.4, up(5.6), 2.9 * w, up(4), s); R(.4 * w - k * 1.4, up(5.6), 2.9 * w, up(4), s); }
  R(-3.5 * w + k * 1.4, 1.5 + Math.max(0, k) * 2, 3.2 * w, 1.5, o.shoe); R(.3 * w - k * 1.4, 1.5 + Math.max(0, -k) * 2, 3.2 * w, 1.5, o.shoe);
  /* body */
  R(-B, up(19), B * 2, up(9.6), o.c1); R(-B, up(19), B * 2, 1.2, "rgba(255,255,255,.26)"); R(B - 1.6, up(18), 1.6, up(8.6), dk);
  if (/stripe/.test(o.top) || o.print === "stripe"){ R(-B, up(17), B * 2, 1, o.c2); R(-B, up(14.6), B * 2, 1, o.c2); R(-B, up(12.2), B * 2, 1, o.c2); } if (o.top === "plaid"){ R(-B + 1.4, up(19), 1, up(9), o.c2); R(B - 2.4, up(19), 1, up(9), o.c2); R(-B, up(15.4), B * 2, 1, o.c2); }
  if (!back && /suit|cardigan|leather|denim|bomber|vest/.test(o.top)){ R(-1.1, up(19), 2.2, up(8), /suit|vest/.test(o.top) ? "#eceef1" : o.c2); if (o.top === "suit") R(-.4, up(18), .9, up(6), "#8a2c2c"); } if (o.top === "hivis" || o.top === "vest" && 0){ R(-B, up(14.4), B * 2, 1.4, "#eef0f2"); } if (o.top === "hoodie" && back) R(-2.6, up(19.6), 5.2, 3, "rgba(0,0,0,.30)");
  if (o.top === "coat" || coat){ R(-B - .3, up(12), B * 2 + .6, up(6), o.c1); R(-B, up(12.2), B * 2, .9, dk); } else if (sk){ R(-B, up(11), B * 2, up(2.6), o.top === "dress" ? o.c1 : o.c3); R(-B - .9, up(8.6), B * 2 + 1.8, up(3.8), o.top === "dress" ? o.c1 : o.c3); R(-B - .9, up(5.6), B * 2 + 1.8, .8, dk); } else { R(-B, up(10.6), B * 2, 1.2, "rgba(0,0,0,.34)"); }
  /* arms and hands */
  var phone = o.bag === "phone" && !back; R(-B - 1.7, up(a1), 1.9, up(7), arm); R(-B - 1.7, up(a1 - 6.6), 1.9, 1.7, s); if (!phone){ R(B - .2, up(a2), 1.9, up(7), arm); R(B - .2, up(a2 - 6.6), 1.9, 1.7, s); } else { R(B - 1.4, up(17), 2.4, 3, arm); R(B - 2.4, up(19), 1.8, 2.2, s); R(B - 2.2, up(20.6), 1.3, 2, "#cfe6ff"); } if (!long && o.top !== "tank"){ R(-B - 1.7, up(a1), 1.9, up(2.4), o.c1); if (!phone) R(B - .2, up(a2), 1.9, up(2.4), o.c1); }
  /* head */
  var hy = up(25.4); R(-2.4, hy, 4.8, 5.8, back ? hc : s); if (!back){ R(-1.6, hy - 2.1, .9, .9, "#14100e"); R(.8, hy - 2.1, .9, .9, "#14100e"); if (o.eyes === "shade" || o.eyes === "round") R(-2.1, hy - 1.9, 4.2, 1.3, o.eyes === "shade" ? "#14161c" : "rgba(30,34,42,.8)"); if (o.beard) R(-2.2, hy - 3.7, 4.4, 2.1, o.old ? "#e2ded6" : hc); else if (o.f) R(-.6, hy - 3.9, 1.3, .7, "#a83a3a"); }
  if (o.hair === "bald"){ if (back) R(-2.4, hy, 4.8, 5.8, s); R(-2, hy + .6, 4, .9, s); } else if (o.hair === "scarf"){ R(-2.9, hy + 1, 5.8, 2.6, hc); R(-2.9, hy, 1.1, 6.4, hc); R(1.8, hy, 1.1, 6.4, hc); R(-2.9, hy - 4.7, 5.8, 1.9, hc); } else if (o.hair === "cap" || o.hair === "beanie" || e.cold && o.h < .98){ R(-2.8, hy + 1.3, 5.6, 2.9, o.hatc || o.c2); if (o.hair === "cap" && !back) R(-3, hy - .9, 6, .8, "rgba(0,0,0,.4)"); if (o.hair !== "cap") R(-.9, hy + 2.4, 1.8, 1.3, "#eceef1"); }
  else if (o.hair === "afro"){ R(-3.7, hy + 2.6, 7.4, 3.4, hc); } else if (o.hair === "curls"){ R(-3, hy + 1.8, 6, 3, hc); R(-3.3, hy + .6, 1, 2, hc); R(2.3, hy + .6, 1, 2, hc); } else { R(-2.8, hy + 1, 5.6, o.hair === "buzz" ? 1.5 : 2.5, hc); if (/bob|long|wavy|locs/.test(o.hair)){ R(-3.2, hy + .4, 1.3, o.hair === "bob" ? 5.6 : 9, hc); R(1.9, hy + .4, 1.3, o.hair === "bob" ? 5.6 : 9, hc); } if (o.hair === "pony" || o.hair === "braid") R(back ? -.8 : 2.4, hy + .2, 1.6, o.hair === "braid" ? 9 : 6, hc); if (o.hair === "bun") R(-1.4, hy + 2.8, 2.8, 2, hc); if (o.hair === "quiff") R(-1.6, hy + 2, 4.2, 1.4, hc); }
  R(-2.8, hy + 1.2, 5.6, .7, "rgba(255,255,255,.14)");
  /* what they carry */
  if (o.bag === "pack"){ if (back){ R(-2.9, up(18.6), 5.8, 7, o.bagc); R(-2, up(15), 4, 2.6, dk); } else { R(-2.8, up(19), 1, 6, o.bagc); R(1.8, up(19), 1, 6, o.bagc); } } if (o.bag === "tote"){ R(-B - 2.9, up(a1 - 8), 3.8, 5, o.bagc); R(-B - 2.9, up(a1 - 8), 3.8, .7, dk); } if (o.bag === "case"){ R(B - .8, up(a2 - 8.2), 5, 3.8, "#5a3a24"); R(B + 1, up(a2 - 7.4), 1.6, .8, "#d8b060"); }
  if (o.old && !back) R(B + 1.4, up(11.6), .9, up(11.6), "#6a4a2c");
  if (e.wet && o.bag !== "case"){ var uc = o.bagc || o.c2; R(B + .2, up(33), .7, up(17), "#aab2ba"); for (var q = 0; q < 5; q++) R(-1.4 - q * 1.35 + 1.2, up(36.6) - q * 1.1, 2.8 + q * 2.7, 1.4, uc); R(-6.8 + 1.2, up(36.6) - 5.2, 13.6, .8, "rgba(0,0,0,.35)"); R(1, up(36.6), .7, 5.4, "rgba(255,255,255,.22)"); }
}
var seen = {}; function of(seed){ var k = seed | 0; if (!seen[k]){ if (Object.keys(seen).length > 80) seen = {}; seen[k] = random(k); } return seen[k]; }
return { cast:CAST, has:has, piece:piece, part:part, random:random, of:of, mini:mini, tidy:tidy, size:function(id){ var o = who[id]; return [o.w, o.h]; }, add:function(id, o){ who[id] = o; }, get painted(){ return Object.keys(store).length; } };
})();
