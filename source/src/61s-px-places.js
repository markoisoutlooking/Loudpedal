/* ================================================================
   THE PLACES BY THE ROAD: your garage, the workshop, the parts store,
   the dealer, the auction hall, the crews' yard and your own shop, as
   real buildings with a roller door you drive through. One scenery
   piece, PWS.P.place, with one variant per place. It takes the light,
   the season and the haze of the road like every other building.
   Units: metres, x from the middle of the door, y up from the ground.
   Where they stand: 36d. The door, the car and the people: 99v1.
   ================================================================ */
const PLACE_ART = { DW:4.3, DH:3.05, KIND:["garage","shop","store","dealer","auction","crews","mine"] };
PWS.P.place = PWS.kit.D((E, L, v) => {
  const K = PWS.kit, s = E.ppm, T = E.T[4], lit = E.G.lit > .35, o = K.S(23 * s, 9.6 * s, 14.6 * s, 8.9 * s), g = o.g, c = (h, d) => T.c(h, d || 0), e = (h, a) => lit ? T.e(h, a) : T.c(h);
  const r = (x, y, w, h, col) => { const x0 = Math.round(o.ax + x * s), x1 = Math.round(o.ax + (x + w) * s), y0 = Math.round(o.ay - (y + h) * s), y1 = Math.round(o.ay - y * s); g.fillStyle = col; g.fillRect(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)); };
  const px = 1 / s, H = (a, b) => PWS.H(a, b + v * 31), DW = PLACE_ART.DW, DH = PLACE_ART.DH, W0 = -13.4, W1 = 6.4;
  const P = [
    { wall:"#a8563c", base:"#6b3426", trim:"#39414d", sign:"MY GARAGE", sc:"#ffd21f", si:"#15171c", brick:1 },
    { wall:"#c3c9ce", base:"#2f5f9e", trim:"#2b3a52", sign:"WORKSHOP", sc:"#c9302a", si:"#ffffff", ribs:1 },
    { wall:"#5f6a78", base:"#2b3038", trim:"#15171c", sign:"PARTS STORE", sc:"#15171c", si:"#ffd21f", panels:1 },
    { wall:"#dfe4e8", base:"#8fa0b2", trim:"#2f5f9e", sign:"CAR DEALER", sc:"#2f5f9e", si:"#ffffff", panels:1 },
    { wall:"#5b4a68", base:"#352b3e", trim:"#241d2b", sign:"CAR AUCTION", sc:"#ffd21f", si:"#15171c", ribs:1 },
    { wall:"#737b86", base:"#4b525c", trim:"#2a2f37", sign:"CREWS", sc:"#1c1f26", si:"#ff5a3c", brick:1 },
    { wall:"#8a5a3c", base:"#4b3324", trim:"#262b33", sign:"MY REPAIR SHOP", sc:"#ffd21f", si:"#15171c", brick:1 }
  ][v] || {};
  const top = 4.9, INK = c("#101217");
  /* ---- walls ---- */
  r(W0, 0, W1 - W0, top, c(P.wall));
  if (P.brick) for (let y = 0, j = 0; y < top; y += .21, j++){ r(W0, y, W1 - W0, px, c(P.wall, -.16)); for (let x = W0 + (j % 2) * .24; x < W1; x += .48){ r(x, y, px, .21, c(P.wall, -.13)); const q = H(j * 61 + Math.round(x * 9), 3); if (q > .74) r(x + px, y + px, .48 - px * 2, .21 - px * 2, c(P.wall, q > .88 ? .10 : -.10)); } }
  if (P.ribs) for (let x = W0; x < W1; x += .30){ r(x, 0, px, top, c(P.wall, -.14)); r(x + px, 0, px, top, c(P.wall, .10)); }
  if (P.panels) for (let x = W0; x < W1; x += 1.65){ r(x, 0, px, top, c(P.wall, -.18)); r(x + px, 0, px, top, c(P.wall, .10)); r(x, 2.45, 1.65, px, c(P.wall, -.14)); }
  for (let i = 0; i < 10; i++){ const x = W0 + H(i, 11) * (W1 - W0); r(x, top - .2 - H(i, 12) * 1.8, px * 2, .5 + H(i, 13) * 1.4, c(P.wall, -.12)); }             /* rain has run down the wall */
  r(W0, 0, W1 - W0, .62, c(P.base)); r(W0, .62, W1 - W0, px * 2, c(P.base, .22)); for (let i = 0; i < 26; i++) r(W0 + H(i, 21) * (W1 - W0), H(i, 22) * .5, .16, px, c(P.base, H(i, 23) > .5 ? .14 : -.16));
  /* ---- the roof edge, and what stands on the roof ---- */
  r(W0 - .22, top, W1 - W0 + .44, .42, c(P.trim)); r(W0 - .22, top + .42 - px * 2, W1 - W0 + .44, px * 2, c(P.trim, .28)); r(W0 - .22, top - px * 2, W1 - W0 + .44, px * 2, INK); r(W0, top - .22, W1 - W0, .20, "rgba(6,8,14,.26)");
  { const X = 3.4, Y = top + .42; r(X, Y, 1.5, .85, c("#a9b1b8")); r(X, Y + .85 - px, 1.5, px, c("#d3d9de")); for (let i = 1; i < 8; i++) r(X + .1, Y + i * .1, .7, px, c("#6d767f")); r(X + .92, Y + .16, .46, .5, c("#59626b")); r(X + .98, Y + .38, .34, px, c("#8d969e")); r(5.35, Y, .22, 1.15, c("#7c858d")); r(5.22, Y + 1.1, .48, .14, c("#9aa3ab")); }
  if (v === 2 || v === 3 || v === 4) { r(-12.4, top + .42, .12, 1.9, c("#7c858d")); for (let i = 0; i < 4; i++) r(-12.8, top + 1.2 + i * .26, .9, px, c("#9aa3ab")); }
  /* ---- the door bay: a lit room, seen through the open door ---- */
  const dx = -DW / 2; r(dx - .30, 0, DW + .60, DH + .30, c(P.trim)); r(dx - .30, DH + .30 - px, DW + .60, px, c(P.trim, .3)); r(dx - px * 2, 0, DW + px * 4, DH + px * 2, INK);
  { const wallIn = v === 3 ? "#cfd6da" : v === 4 ? "#7c6a58" : "#b99a6b", hi = e("#ffe2a4", .96); r(dx, 0, DW, DH, e(wallIn, .82)); r(dx, DH - .30, DW, .30, e("#6d5a3e", .85));
    for (const x of [-1.35, 0, 1.35]){ r(x - .5, DH - .30, 1, .10, hi); r(x - .5, DH - .20, 1, px, e("#fff6da", 1)); }
    r(dx, 0, DW, .46, e("#8a7f70", .85)); for (let x = dx; x < dx + DW; x += .72) r(x, 0, px, .46, e("#6f6557", .85)); r(dx, .46, DW, px, e("#584a38", .9));                  /* floor */
    r(-1.9, 1.20, 1.22, .95, e("#5d4626", .9)); for (let i = 0; i < 7; i++) r(-1.84 + i * .17, 1.42 + H(i, 31) * .16, .05, .38 + H(i, 32) * .22, e(["#d6dbe0","#c9302a","#d6dbe0","#e8a21d","#2f7de0","#d6dbe0","#3a3f48"][i], .95));      /* tools on the board */
    r(-1.95, .46, .95, .72, e("#b3231b", .95)); for (let i = 1; i < 5; i++) r(-1.95, .46 + i * .145, .95, px, e("#6f120d", .95)); r(-1.62, .54, .3, px, e("#f2f4f6", .9)); r(-1.62, .69, .3, px, e("#f2f4f6", .9));                         /* red tool chest */
    for (let i = 0; i < 3; i++){ const y = 1.5 + i * .40; r(.95, y - .03, 1.08, .05, e("#4a3b26", .9)); for (let j = 0; j < 4; j++) r(1.0 + j * .26, y + .02, .17, .16 + H(i * 5 + j, 33) * .12, e(["#2f7de0","#c9302a","#e8a21d","#3f8a57","#dfe3e7"][(i * 3 + j * 2 + v) % 5], .95)); }
    for (let i = 0; i < 3; i++){ r(1.32, .46 + i * .24, .66, .22, e("#22262d", .95)); r(1.36, .46 + i * .24 + .15, .58, px, e("#4d545f", .95)); }                       /* tires on the floor */
    if (v === 1 || v === 6) for (const x of [-.92, .80]){ r(x, .46, .14, 2.1, e("#e2b43a", .95)); r(x + .10, .46, px, 2.1, e("#9c7618", .95)); }                       /* the lift's posts */
    r(dx, 0, .12, DH, "rgba(8,8,12,.45)"); r(dx + DW - .12, 0, .12, DH, "rgba(8,8,12,.45)"); r(dx, DH - .12, DW, .12, "rgba(8,8,12,.35)"); }
  for (const x of [dx - .26, dx + DW + .06]) for (let i = 0; i < 6; i++) r(x, i * .24, .20, .24, c(i % 2 ? "#15171c" : "#f0bf34"));                                     /* striped door posts */
  for (const x of [dx - .62, dx + DW + .44]){ r(x, 0, .20, .92, c("#e0a92c")); r(x, .60, .20, .12, c("#f4f2ec")); r(x, .86, .20, px * 2, c("#ffd97a")); r(x + .15, 0, px, .92, c("#8d6712")); }     /* bollards */
  /* ---- lamps over the door ---- */
  const gl = o.glow = []; for (const x of [dx - .78, dx + DW + .60]){ r(x, 3.22, .20, .10, c("#22262d")); r(x - .06, 3.02, .32, .20, c("#2f353e")); r(x - .02, 2.96, .24, .07, lit ? T.e("#fff3cf", 1) : c("#c9ccc4")); gl.push({ k:"sign", x:(x + .1) * s, y:-2.6 * s, r:1.7 * s, col:"#ffe2a0" }); }
  gl.push({ k:"sign", x:0, y:-1.4 * s, r:3.1 * s, col:"#ffd590" });
  /* ---- signs ---- */
  const word = (t, x, y, h, col, w) => { g.textAlign = "center"; g.textBaseline = "middle"; let f = h * s; do { g.font = "italic 800 " + f + "px 'Barlow Race','Barlow Game',sans-serif"; f *= .95; } while (g.measureText(t).width > w * s && f > 4); g.fillStyle = col; g.fillText(t, o.ax + x * s, o.ay - y * s + 1); };
  const board = (x, y, w, h, t) => { r(x - .07, y - .07, w + .14, h + .14, INK); r(x, y, w, h, e(P.sc, .95)); r(x, y + h - px * 2, w, px * 2, "rgba(255,255,255,.30)"); r(x, y, w, px * 2, "rgba(0,0,0,.28)"); word(t, x + w / 2, y + h / 2, h * .86, e(P.si, 1), w - .3); gl.push({ k:"sign", x:(x + w / 2) * s, y:-(y + h / 2) * s, r:w * .55 * s, col:v === 5 ? "#ff8a68" : "#ffe6a8" }); };
  board(-1.75, 3.66, 3.5, .78, v === 6 ? "BAY 1" : ["DRIVE IN","SERVICE","LOADING","DELIVERY","ENTRY","PIT","BAY 1"][v]);
  board(-11.9, 3.72, 7.2, 1.0, P.sign);
  /* ---- the front of each place, left of the door ---- */
  const win = (x, y, w, h, inside) => { r(x - .10, y - .10, w + .20, h + .20, INK); r(x, y, w, h, e("#ffdf9c", .92)); if (!lit) r(x, y, w, h, c("#5f7f92")); g.save(); g.beginPath(); g.rect(o.ax + x * s, o.ay - (y + h) * s, w * s, h * s); g.clip(); if (inside) inside(x, y, w, h); g.fillStyle = lit ? "rgba(255,255,255,.07)" : "rgba(235,246,255,.20)"; for (let i = 0; i < h * s; i++){ g.fillRect(o.ax + (x + w * .16) * s + i * .55, o.ay - y * s - i, w * s * .13, 1); g.fillRect(o.ax + (x + w * .36) * s + i * .55, o.ay - y * s - i, w * s * .05, 1); } g.restore(); r(x, y - .10, w, px * 2, c("#aeb6bd")); };
  const door = (x, w, col) => { r(x - .09, 0, w + .18, 2.3, INK); r(x, 0, w, 2.2, c(col)); r(x + .10, .95, w - .20, 1.1, lit ? T.e("#ffdf9c", .9) : c("#6d8a9a")); r(x + w - .16, .95, px * 2, .30, c("#e6e9ec")); r(x + .10, .18, w - .2, .55, c(col, -.12)); };
  const tyres = (x, n, wide) => { for (let j = 0; j < (wide || 1); j++) for (let i = 0; i < n - (j % 2); i++){ r(x + j * .74, i * .25, .70, .24, c("#1d2025")); r(x + j * .74 + .05, i * .25 + .17, .60, px, c("#4a515b")); r(x + j * .74, i * .25, .70, px, c("#0c0e12")); } };
  const barrel = (x, col) => { r(x, 0, .58, .88, c(col)); r(x, 0, .10, .88, c(col, .22)); r(x + .46, 0, .12, .88, c(col, -.25)); for (const y of [.28, .58, .84]) r(x, y, .58, px, c(col, -.35)); };
  const pot = (x, h) => { r(x, 0, .62, .40, c("#8a5238")); r(x, .34, .62, .07, c("#a5674a")); for (let i = 0; i < 26; i++){ const q = H(i, 51), y = .4 + H(i, 52) * h; r(x - .12 + q * .8 * (1 - (y - .4) / h * .5), y, .15, .11, c(["#3f7d43","#57964d","#2f6637"][i % 3])); } };
  if (v === 0){ door(-4.6, 1.02, "#2f5f4a"); win(-9.9, 1.05, 2.2, 1.55, (x, y, w, h) => { r(x + .15, y, .7, 1.0, c("#8a3b30")); r(x + 1.0, y, .85, .55, c("#3a3f48")); r(x + 1.15, y + .55, .5, .4, c("#2f7de0")); }); win(-7.3, 1.05, 1.9, 1.55, (x, y, w, h) => { r(x, y + h - .5, w, .5, c("#c9b48a")); r(x + .3, y, .5, .7, c("#3f8a57")); });
    r(-12.75, 2.75, 1.25, .92, c("#f2f4f6")); r(-12.75, 2.75, 1.25, px, INK); r(-12.44, 2.92, .62, .44, c("#c9302a")); r(-12.38, 2.97, .50, .34, c("#f2f4f6")); r(-12.42, 2.62, .58, .07, c("#ff7a1a")); for (let i = 0; i < 5; i++) r(-12.38 + i * .12, 2.24, px, .38, c("#f2f4f6"));     /* basketball hoop */
    pot(-5.6, 1.0); pot(-12.9, .8); tyres(3.0, 4, 1); r(4.2, 0, .8, 1.05, c("#3f6b4f")); r(4.15, 1.02, .9, .12, c("#2c4d39")); r(4.3, .08, .12, .12, INK); r(4.75, .08, .12, .12, INK); }
  else if (v === 1 || v === 6){ door(-4.7, 1.05, v ? "#8d2a22" : "#333"); win(-11.6, .95, 3.0, 1.7, (x, y) => { r(x, y, 3, .5, c("#7a5a34")); r(x + .3, y + .5, .5, .38, c("#d8dde2")); r(x + 1.1, y + .5, .4, .7, c("#c9302a")); r(x + 1.8, y + .5, .8, .3, c("#3a3f48")); }); win(-8.1, .95, 2.6, 1.7, (x, y) => { for (let i = 0; i < 3; i++){ r(x, y + .5 * i + .42, 2.6, .05, c("#5a4630")); for (let j = 0; j < 7; j++) r(x + .1 + j * .36, y + .5 * i + .47, .24, .22 + H(i * 9 + j, 61) * .14, c(["#e8a21d","#2f7de0","#c9302a","#dfe3e7","#3f8a57"][(i + j * 3) % 5])); } });
    tyres(2.95, 5, 2); barrel(4.65, "#2f6f9e"); barrel(5.25, "#b0392c"); r(-12.9, 0, .9, .62, c("#7a848e")); r(-12.9, .62, .9, .06, c("#a9b1b8")); r(-13.0, .18, 1.1, .08, c("#59626b")); }
  else if (v === 2){ win(-12.7, .85, 7.2, 1.95, (x, y) => { for (let i = 0; i < 9; i++){ const q = x + .2 + i * .78; if (i % 3 === 0){ for (let k = 0; k < 4; k++){ r(q, y + .1 + k * .28, .62, .26, c("#22262d")); r(q + .2, y + .18 + k * .28, .22, .1, c("#c9d1db")); } } else for (let k = 0; k < 3; k++){ r(q, y + .5 + k * .5, .66, .05, c("#4a515b")); r(q + .06, y + .55 + k * .5, .24, .30, c(["#c9302a","#2f9e55","#e8a21d","#2f7de0"][(i + k) % 4])); r(q + .36, y + .55 + k * .5, .24, .22, c(["#2f7de0","#e8a21d","#dfe3e7","#c9302a"][(i * 2 + k) % 4])); } } });
    for (let i = 0; i < 18; i++) r(-12.85 + i * .42, 2.84, .42, .56, c(i % 2 ? "#f4f2ec" : "#c9302a")); r(-12.85, 2.80, 7.56, px * 2, c("#7c1c17")); r(-12.85, 3.38, 7.56, px * 2, c("#e6e9ec")); door(-4.7, 1.05, "#2b3038"); r(3.0, 0, 1.6, .16, c("#9c7a4a")); r(3.1, .16, 1.4, .8, c("#b08d58")); r(3.1, .54, 1.4, px, c("#7d6238")); r(3.75, .16, px * 2, .8, c("#d9c08a")); r(4.9, 0, .1, 1.1, c("#8b95a2")); r(4.9, .2, .95, .5, "rgba(170,180,192,.45)"); r(5.0, .05, .14, .14, INK); r(5.7, .05, .14, .14, INK); }
  else if (v === 3){ win(-12.9, .30, 8.9, 2.95, (x, y, w, h) => { r(x, y, w, .4, c("#c8cdd1")); }); for (let i = 1; i < 4; i++) r(-12.9 + i * 2.22, .30, .09, 2.95, INK);
    /* the car in the showroom */ { const X = -10.9, Y = .52, k = c("#1e6fc4"), d = c("#1e6fc4", -.3), l = c("#1e6fc4", .35); r(X, Y + .28, 4.3, .52, k); r(X + .1, Y + .72, 4.0, .12, l); r(X + 1.05, Y + .80, 1.95, .46, d); r(X + 1.2, Y + .84, .8, .36, c("#a8d4ea")); r(X + 2.08, Y + .84, .75, .36, c("#a8d4ea")); for (const q of [.55, 3.05]){ r(X + q, Y, .74, .62, INK); r(X + q + .17, Y + .14, .40, .34, c("#c9d1db")); } r(X + 4.1, Y + .5, .22, .16, e("#fff3cf", 1)); r(X, Y + .5, .12, .18, c("#e2382c")); }
    pot(-3.7, 1.2); pot(5.4, 1.2); r(3.1, 0, 1.9, .10, c("#c9ced2")); r(3.6, .1, .08, 1.5, c("#8b95a2")); r(3.15, 1.1, 1.0, .75, c("#ffd21f")); word("SALE", 3.65, 1.48, .5, c("#15171c"), .9); }
  else if (v === 4){ for (let i = 0; i < 3; i++){ const x = -12.6 + i * 2.7; r(x - .08, .85, 2.26, 1.86, INK); r(x, .93, 2.1, 1.7, c(["#c9302a","#e8a21d","#2f7de0"][i])); word(["TODAY","LOT 44","BID"][i], x + 1.05, 2.15, .62, c("#fff"), 1.8); r(x + .3, 1.12, 1.5, .34, c("#15171c")); r(x + .6, 1.42, .8, .26, c("#15171c")); r(x + .45, 1.03, .26, .22, c("#dfe3e7")); r(x + 1.35, 1.03, .26, .22, c("#dfe3e7")); } door(-4.6, 1.05, "#2b2432"); for (let i = 0; i < 5; i++){ r(2.9 + i * .72, 0, .07, .9, c("#d4a017")); if (i < 4) r(2.95 + i * .72, .66, .70, .08, c("#a3222a")); } r(-13.3, 0, .3, 3.2, c("#d4a017", -.2)); }
  else if (v === 5){ g.save(); g.translate(o.ax - 8.6 * s, o.ay - 1.7 * s); g.rotate(-.05); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "italic 800 " + 1.7 * s + "px 'Barlow Race',sans-serif"; g.fillStyle = c("#15171c"); g.fillText("SEND IT", 3, 3); g.fillStyle = c("#ff5a3c"); g.fillText("SEND IT", 0, 0); g.fillStyle = c("#ffd21f"); g.fillRect(-3.0 * s, .85 * s, 5.6 * s, 2); g.restore(); door(-4.6, 1.05, "#3a4049"); barrel(3.0, "#59442f"); barrel(3.7, "#59442f"); if (lit) for (let i = 0; i < 9; i++) r(3.06 + H(i, 71) * 1.1, .86 + H(i, 72) * .5, .1, .16, T.e(["#ffd23a","#ff8a2a","#ff5a1a"][i % 3], .9)); tyres(4.7, 4, 2); r(-13.2, 0, 1.6, .5, c("#6a4f34")); r(-13.2, .5, 1.6, .07, c("#8a6a48")); }
  if (E.snow){ for (let x = W0 - .2; x < W1 + .2; x += .18) r(x, top + .42, .20, .12 + .08 * Math.sin(x * 2.3) + .04 * Math.sin(x * 7), c("#f2f6fa")); for (let x = -11.9; x < -4.7; x += .18) r(x, 4.72, .20, .08 + .05 * Math.sin(x * 4), c("#f2f6fa")); }
  g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(Math.round(o.ax + W0 * s) + .5, Math.round(o.ay - top * s) + .5, Math.round((W1 - W0) * s), Math.round(top * s) - 1);
  return o;
}, 7);
