/* ================================================================
   STICKERS on the sides of a car. A look keeps them as one short text,
   so undo, saved looks and saves treat them like any other choice:
     id,x,y,size,turn,color ; next one ...     (bottom one first)
   x 0..1000 tail to nose, y 0..100 sill to window line, size and turn
   in whole numbers. Your own words are an id too: w1:TEXT plain,
   w2:TEXT with an outline, w3:TEXT on a plate.
   ================================================================ */
const STICKERS = (function(){
  const MAX = 8, INK = "#14181f", PAPER = "#f4f2ec", TAU = Math.PI * 2;
  const poly = (c, p) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); };
  const star = (c, n, r0, r1, a0) => poly(c, Array.from({ length:n * 2 }, (_, i) => { const a = (a0 === undefined ? -Math.PI / 2 : a0) + i * Math.PI / n, r = i & 1 ? r1 : r0; return [Math.cos(a) * r, Math.sin(a) * r]; }));
  /* outline first in the dark color, then the shape: every sticker stays readable on every paint */
  const cut = (c, col, w) => { c.lineJoin = "round"; c.lineWidth = w || 9; c.strokeStyle = INK; c.stroke(); c.fillStyle = col; c.fill(); };
  const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  /* every one is drawn in a box from -50 to 50, y down */
  const ART = {
    star:["Star", (c, k) => { star(c, 5, 48, 20); cut(c, k); }],
    bolt:["Lightning", (c, k) => { poly(c, [[12,-50],[-30,8],[-4,8],[-16,50],[32,-12],[4,-12],[24,-50]]); cut(c, k); }],
    flame:["Flame", (c, k) => { c.beginPath(); c.moveTo(0, 48); c.bezierCurveTo(-46, 44, -40, 2, -18, -14); c.bezierCurveTo(-20, 4, -8, 6, -6, -6); c.bezierCurveTo(-4, -26, 2, -34, 14, -50); c.bezierCurveTo(12, -24, 42, -10, 36, 20); c.bezierCurveTo(34, 38, 22, 47, 0, 48); c.closePath(); cut(c, k); c.beginPath(); c.moveTo(0, 44); c.bezierCurveTo(-22, 40, -14, 18, 2, 4); c.bezierCurveTo(4, 18, 20, 20, 16, 34); c.bezierCurveTo(14, 42, 8, 44, 0, 44); c.fillStyle = PAPER; c.fill(); }],
    skull:["Skull", (c, k) => { c.beginPath(); c.moveTo(-20, 44); c.lineTo(-20, 24); c.bezierCurveTo(-54, 18, -50, -48, 0, -48); c.bezierCurveTo(50, -48, 54, 18, 20, 24); c.lineTo(20, 44); c.closePath(); cut(c, k); [[-18, -8], [18, -8]].forEach(p => { c.save(); c.translate(p[0], p[1]); c.rotate(p[0] < 0 ? .3 : -.3); c.fillStyle = INK; c.beginPath(); c.ellipse(0, 0, 13, 10, 0, 0, TAU); c.fill(); c.restore(); }); poly(c, [[0,6],[-7,18],[7,18]]); c.fillStyle = INK; c.fill(); [-9, 0, 9].forEach(x => { c.fillStyle = INK; c.fillRect(x - 2, 28, 4, 16); }); }],
    crown:["Crown", (c, k) => { poly(c, [[-44,34],[-48,-26],[-22,2],[0,-40],[22,2],[48,-26],[44,34]]); cut(c, k); c.fillStyle = INK; c.fillRect(-42, 18, 84, 5); [[-48,-30],[0,-44],[48,-30]].forEach(p => { dot(c, p[0], p[1], 9, INK); dot(c, p[0], p[1], 5.5, k); }); }],
    heart:["Heart", (c, k) => { c.beginPath(); c.moveTo(0, 44); c.bezierCurveTo(-74, -6, -40, -58, 0, -22); c.bezierCurveTo(40, -58, 74, -6, 0, 44); c.closePath(); cut(c, k); c.strokeStyle = PAPER; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.arc(-20, -14, 14, 3.3, 4.5); c.stroke(); }],
    paw:["Paw", (c, k) => { const P = [[0,20,24,19],[-34,-8,11,15],[-13,-30,11,16],[13,-30,11,16],[34,-8,11,15]]; [INK, k].forEach((f, z) => P.forEach(p => { c.fillStyle = f; c.beginPath(); c.ellipse(p[0], p[1], p[2] + (z ? 0 : 5), p[3] + (z ? 0 : 5), 0, 0, TAU); c.fill(); })); }],
    flag:["Checkered flag", (c, k) => { c.fillStyle = INK; c.fillRect(-46, -46, 8, 96); c.beginPath(); c.rect(-36, -44, 84, 58); cut(c, PAPER, 8); for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) if (x + y & 1){ c.fillStyle = INK; c.fillRect(-36 + x * 14, -44 + y * 14.5, 14, 14.5); } c.fillStyle = k; c.fillRect(-38, -46, 6, 62); }],
    wings:["Wings", (c, k) => { [-1, 1].forEach(d => { [[INK, 5], [k, 0]].forEach(([f, g]) => { c.fillStyle = f; [[50,-18,8],[44,-4,8],[36,9,8]].forEach(q => { c.beginPath(); c.moveTo(0, q[1] + 14 + g); c.quadraticCurveTo(d * q[0] * .6, q[1] + 14 + g, d * (q[0] + g), q[1] - 14 - g); c.quadraticCurveTo(d * q[0] * .5, q[1] - 6 - g, 0, q[1] - g); c.fill(); }); }); }); dot(c, 0, 6, 17, INK); dot(c, 0, 6, 12, PAPER); }],
    ace:["Ace", (c, k) => { c.beginPath(); c.moveTo(0, -48); c.bezierCurveTo(14, -22, 48, -8, 44, 16); c.bezierCurveTo(40, 36, 14, 34, 6, 20); c.lineTo(16, 46); c.lineTo(-16, 46); c.lineTo(-6, 20); c.bezierCurveTo(-14, 34, -40, 36, -44, 16); c.bezierCurveTo(-48, -8, -14, -22, 0, -48); c.closePath(); cut(c, k); }],
    dice:["Dice", (c, k) => { c.save(); c.rotate(-.18); c.beginPath(); c.roundRect(-38, -38, 76, 76, 14); cut(c, k); [[-19,-19],[19,-19],[0,0],[-19,19],[19,19]].forEach(p => dot(c, p[0], p[1], 7.5, PAPER)); c.restore(); }],
    eight:["Eight ball", (c, k) => { c.beginPath(); c.arc(0, 0, 45, 0, TAU); cut(c, k); dot(c, 6, -8, 22, PAPER); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(6, -15, 6.5, 0, TAU); c.stroke(); c.beginPath(); c.arc(6, -1, 8, 0, TAU); c.stroke(); }],
    teeth:["Shark teeth", (c, k) => { c.beginPath(); c.moveTo(-50, -8); c.quadraticCurveTo(0, -36, 50, -26); c.lineTo(50, 24); c.quadraticCurveTo(0, 34, -50, -8); c.closePath(); cut(c, k); for (let i = 0; i < 6; i++){ const x = -30 + i * 14, a = -19 - i * 1.6; c.fillStyle = PAPER; poly(c, [[x - 7, a], [x + 7, a - 2], [x, a + 15]]); c.fill(); poly(c, [[x - 5, 9 + i * 2.6], [x + 9, 13 + i * 1.8], [x + 3, 0 + i * 1.6]]); c.fill(); } }],
    eye:["Mean eye", (c, k) => { c.beginPath(); c.moveTo(-48, -22); c.lineTo(46, 4); c.quadraticCurveTo(20, 34, -14, 28); c.quadraticCurveTo(-42, 20, -48, -22); c.closePath(); cut(c, PAPER); c.save(); c.clip(); dot(c, 4, 10, 17, k); dot(c, 6, 11, 8, INK); c.restore(); }],
    snow:["Snowflake", (c, k) => { [[INK, 15], [k, 7]].forEach(([f, w]) => { c.strokeStyle = f; c.lineWidth = w; c.lineCap = "round"; for (let i = 0; i < 6; i++){ c.save(); c.rotate(i * TAU / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -43); c.moveTo(-13, -38); c.lineTo(0, -25); c.lineTo(13, -38); c.stroke(); c.restore(); } }); }],
    sun:["Sun", (c, k) => { star(c, 12, 48, 32); cut(c, k); dot(c, 0, 0, 24, INK); dot(c, 0, 0, 20, PAPER); }],
    peaks:["Mountains", (c, k) => { c.beginPath(); c.arc(0, 0, 45, 0, TAU); cut(c, k); c.save(); c.clip(); poly(c, [[-60,50],[-18,-14],[4,16],[20,-4],[60,50]]); c.fillStyle = INK; c.fill(); poly(c, [[-18,-14],[-30,4],[-20,0],[-12,8],[-6,2]]); c.fillStyle = PAPER; c.fill(); poly(c, [[20,-4],[11,8],[20,6],[29,8]]); c.fill(); dot(c, 22, -24, 8, PAPER); c.restore(); }],
    gear:["Gear", (c, k) => { c.beginPath(); for (let i = 0; i < 10; i++){ const a = i * TAU / 10; [[-.2, 36], [-.13, 48], [.13, 48], [.2, 36]].forEach(q => c.lineTo(Math.cos(a + q[0]) * q[1], Math.sin(a + q[0]) * q[1])); } c.closePath(); cut(c, k); dot(c, 0, 0, 17, INK); dot(c, 0, 0, 9, k); }],
    piston:["Piston", (c, k) => { c.beginPath(); c.roundRect(-30, -46, 60, 42, 5); cut(c, k); c.fillStyle = INK; c.fillRect(-30, -36, 60, 4); c.fillRect(-30, -27, 60, 4); poly(c, [[-9,-8],[9,-8],[14,28],[-14,28]]); cut(c, k, 7); dot(c, 0, 34, 17, INK); dot(c, 0, 34, 12, k); dot(c, 0, 34, 6, INK); dot(c, 0, -14, 6, INK); }],
    wrench:["Wrenches", (c, k) => { [-1, 1].forEach(d => { c.save(); c.rotate(d * .78); c.beginPath(); c.moveTo(-6, 30); c.lineTo(-6, -22); c.arc(0, -34, 14, 2.2, -.9 - Math.PI, false); c.lineTo(-5, -34); c.lineTo(5, -34); c.arc(0, -34, 14, -.95, .95); c.lineTo(6, 30); c.arc(0, 36, 11, -1, 4.14); c.closePath(); cut(c, k, 7); dot(c, 0, 37, 4.5, INK); c.restore(); }); }],
    web:["Spider web", (c, k) => { [[INK, 9], [k, 4]].forEach(([f, w]) => { c.strokeStyle = f; c.lineWidth = w; c.lineCap = "round"; for (let i = 0; i < 8; i++){ const a = i * TAU / 8 + .2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 47, Math.sin(a) * 47); c.stroke(); } [16, 30, 43].forEach(r => { c.beginPath(); for (let i = 0; i <= 8; i++){ const a = i * TAU / 8 + .2, b = a - TAU / 16; if (!i) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); else c.quadraticCurveTo(Math.cos(b) * r * .76, Math.sin(b) * r * .76, Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); }); }); }],
    arrows:["Arrows", (c, k) => { [-36, -6, 24].forEach(x => { poly(c, [[x - 12,-34],[x + 6,-34],[x + 26,0],[x + 6,34],[x - 12,34],[x + 8,0]]); cut(c, k, 7); }); }],
    splat:["Paint splat", (c, k) => { const h = n => { const v = Math.sin(n * 91.7) * 437.5; return v - Math.floor(v); }, T = Array.from({ length:11 }, (_, i) => [i * TAU / 11 + h(i) * .3, 27 + h(i + 20) * 20, 5 + h(i + 40) * 5]); [[INK, 5], [k, 0]].forEach(([f, g]) => { dot(c, 0, 0, 27 + g, f); T.forEach(q => { c.strokeStyle = f; c.lineWidth = q[2] * 1.1 + g * 2; c.lineCap = "round"; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(q[0]) * q[1], Math.sin(q[0]) * q[1]); c.stroke(); dot(c, Math.cos(q[0]) * q[1], Math.sin(q[0]) * q[1], q[2] + g, f); }); }); dot(c, -9, -10, 6, PAPER); }],
    cherry:["Cherries", (c, k) => { c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(-20, 18); c.quadraticCurveTo(-14, -20, 14, -44); c.moveTo(22, 14); c.quadraticCurveTo(22, -18, 14, -44); c.stroke(); [[-20, 24], [23, 20]].forEach(p => { c.beginPath(); c.arc(p[0], p[1], 20, 0, TAU); cut(c, k, 8); dot(c, p[0] - 7, p[1] - 7, 5, PAPER); }); c.beginPath(); c.ellipse(-6, -36, 19, 9, .4, 0, TAU); cut(c, "#12a150", 7); }],
    cactus:["Cactus", (c, k) => { [[INK, 28], [k, 19]].forEach(([f, w]) => { c.strokeStyle = f; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(0, 38); c.lineTo(0, -34); c.stroke(); c.lineWidth = w * .72; c.beginPath(); c.moveTo(-1, 14); c.lineTo(-32, 14); c.lineTo(-32, -10); c.moveTo(1, 2); c.lineTo(32, 2); c.lineTo(32, -22); c.stroke(); }); [[0,-20],[0,0],[0,20]].forEach(p => dot(c, p[0], p[1], 2.6, PAPER)); }],
    wave:["Wave", (c, k) => { c.beginPath(); c.arc(0, 0, 45, 0, TAU); cut(c, PAPER); c.save(); c.clip(); c.fillStyle = k; c.beginPath(); c.moveTo(-60, 26); c.bezierCurveTo(-36, 24, -26, -34, 16, -30); c.bezierCurveTo(38, -26, 36, -2, 20, -4); c.bezierCurveTo(24, -16, 6, -18, 2, 0); c.bezierCurveTo(-2, 20, 24, 28, 60, 20); c.lineTo(60, 60); c.lineTo(-60, 60); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.restore(); }],
    ring:["Target", (c, k) => { dot(c, 0, 0, 49, INK); dot(c, 0, 0, 45, k); dot(c, 0, 0, 31, PAPER); dot(c, 0, 0, 16, k); }],
    slash:["Claw marks", (c, k) => { [-26, 0, 26].forEach((x, i) => { poly(c, [[x + 22,-46 + i * 3],[x + 4,2],[x - 22,46 - i * 3],[x - 6,-2]]); cut(c, k, 8); }); }]
  };
  const isHex = h => /^#[0-9a-f]{6}$/i.test(h), num = (v, a, b, d) => { v = Math.round(+v); return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
  const words = t => String(t || "").normalize("NFD").toUpperCase().replace(/[^A-Z0-9 !?&.+-]/g, "").replace(/ +/g, " ").trim().slice(0, 12);
  /* anything read from a save is checked piece by piece; what makes no sense is left out */
  function parse(s){
    const out = []; if (typeof s !== "string") return out;
    for (const q of s.slice(0, 900).split(";")){ const p = q.split(","); if (p.length !== 6 || out.length >= MAX) continue; let id = p[0]; const w = /^(w[123]):(.*)$/.exec(id); if (w){ const t = words(w[2]); if (!t) continue; id = w[1] + ":" + t; } else if (!Object.prototype.hasOwnProperty.call(ART, id)) continue; if (!isHex(p[5])) continue;
      out.push({ id, x:num(p[1], 30, 970, 500), y:num(p[2], 0, 100, 50), s:num(p[3], 20, 220, 80), r:num(p[4], -180, 180, 0), c:p[5].toLowerCase() }); }
    return out;
  }
  const pack = l => l.slice(0, MAX).map(q => [q.id, Math.round(q.x), Math.round(q.y), Math.round(q.s), Math.round(q.r), q.c].join()).join(";");
  /* one sticker, 100 units high, middle at 0,0 */
  function draw(c, id, col){
    c.save(); const w = /^(w[123]):(.*)$/.exec(id); if (!w){ if (ART[id]) ART[id][1](c, col); c.restore(); return; }
    c.font = "800 86px 'Barlow Race','Barlow Game',sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; const t = w[2], W = c.measureText(t).width;
    if (w[1] === "w3"){ c.beginPath(); c.moveTo(-W / 2 - 10, -46); c.lineTo(W / 2 + 26, -46); c.lineTo(W / 2 + 10, 46); c.lineTo(-W / 2 - 26, 46); c.closePath(); cut(c, col, 8); const n = parseInt(col.slice(1), 16), l = ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11); c.fillStyle = l > 120 ? INK : PAPER; c.fillText(t, 0, 5); }
    else { if (w[1] === "w2"){ c.strokeStyle = INK; c.lineWidth = 17; c.strokeText(t, 0, 5); } c.fillStyle = col; c.fillText(t, 0, 5); } c.restore();
  }
  let ruler = null; const wide = id => { const w = /^w[123]:(.*)$/.exec(id); if (!w) return 100; ruler = ruler || document.createElement("canvas").getContext("2d"); ruler.font = "800 86px 'Barlow Race','Barlow Game',sans-serif"; return Math.max(60, ruler.measureText(w[1]).width + 30); };
  return { MAX, ART, INK, PAPER, ids:Object.keys(ART), parse, pack, clean:s => pack(parse(s)), draw, wide, words, name:id => ART[id] ? ART[id][0] : id.slice(3) };
})();
