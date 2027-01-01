/* ---- garage looks on solid cars: finishes, wraps, stripes, bolt-on parts ---- */
/* ---- finishes: how light leaves the paint --------------------------------
   coat(ramp, f, x, y, z, N, surf) gives the color of one point. f is the tone
   the body shader worked out (0 glint ... 7 deep shadow): on smooth panels it
   already holds the sky, the dark skyline and the road, so a shiny finish shows
   it sharp, satin shows it blurred and matte leaves it out and goes by the light
   on the panel (N) instead. surf is 1 on a panel, 0 on a panel gap or an edge.
   Wraps, stripes and roof colors go through the same coat as the body.       */
const P3_SKY = [[0,"#ffffff"],[.9,"#ffffff"],[1.6,"#dcebfa"],[2.3,"#a5c4e6"],[2.95,"#6f97c6"],[3.35,"#e6dccb"],[3.9,"#b09f8a"],[4.6,"#63574b"],[5.1,"#1d1c20"],[5.6,"#0c0e14"],[6.2,"#2a2a30"],[7,"#0b0c10"]];
const P3_FIN = { hsl:new Map(), sky:null };
function p3Finish(fin, s, px){
  const { tone, hex, mix, nz, hs, clampN } = P3, W = [255,252,244];
  const hslOf = c => { const k = c[0]*65536 + c[1]*256 + c[2]; let v = P3_FIN.hsl.get(k); if (!v){ if (P3_FIN.hsl.size > 200) P3_FIN.hsl.clear(); P3_FIN.hsl.set(k, v = pxToHsl(c)); } return v; };
  const sky = P3_FIN.sky || (P3_FIN.sky = P3_SKY.map(q => [q[0], hex(q[1])])), steps = (T, f) => { f = clampN(f, 0, 7); let i = 1; while (i < T.length - 1 && f > T[i][0]) i++; const a = T[i-1], b = T[i]; return mix(a[1], b[1], (f - a[0]) / (b[0] - a[0])); };
  /* light straight on the panel: from above, from the player's side, a little from the front */
  const lit = N => clampN(N[1]*.55 + N[2]*.40 + N[0]*.16, -.45, .95), soft = (N, y) => 3.25 - (lit(N) - .42)*4.6 + clampN((s.sill + 46 - y) / 90, 0, 1)*1.1;
  const fine = s.calm ? .16 : clampN((9 - px) / 5, .15, 1), bump = (v, at, w) => Math.exp(-Math.pow((v - at) / w, 2)), grain = (x, y, z) => hs(Math.floor(x/px)*3.37 + Math.floor((y + z*.7)/px)*91.7);
  const metal = (b, c) => { const m = Math.max(b[0], b[1], b[2], 1), hi = Math.max(c[0], c[1], c[2]) / 255; return c.map((v, i) => v*(1 - (1 - (b[i] + 40)/(m + 40))*(1 - Math.pow(hi, 5)*.75)) * (.62 + .38*Math.min(1, m/215))); };
  const FIN = {
    /* deep clear coat: the reflection as sharp as it comes */
    gloss:(R, f) => f < 1.15 ? mix(tone(R, f), W, .22) : tone(R, f > 3 ? 3 + (f - 3)*1.06 : f),
    /* fine metal in the paint: the reflection goes softer, light spreads wide and falls off fast, with a fine grain */
    metallic:(R, f, x, y, z, N, surf) => { if (!surf) return tone(R, f); const d = lit(N), g = grain(x, y, z), q = f*.62 + (3.3 - (d - .40)*7.5)*.38; let c = tone(R, q); c = mix(c, W, .26*bump(d, .66, .16) + fine*(g > .95 && q < 4.6 ? .20 : g > .82 && q < 5 ? .07 : 0)); return g < .16 ? mix(c, [12,14,26], .07*fine) : c; },
    satin:(R, f, x, y, z, N, surf) => { if (!surf) return tone(R, f); const d = lit(N); return mix(tone(R, f*.26 + soft(N, y)*.74), W, .20*bump(d, .60, .15)); },
    /* no reflection at all, a touch of grey, like a dry blackboard */
    matte:(R, f, x, y, z, N, surf) => mix(tone(R, surf ? 3.75 + (soft(N, y) - 3.3)*.85 : f > 5 ? 5.6 : 3.3), [104,108,116], .24),
    /* twenty summers outside: chalky on top, tired in patches */
    faded:(R, f, x, y, z, N, surf) => { let c = tone(R, surf ? f*.45 + soft(N, y)*.55 : f); const p = nz(x/70 + z/40, y/38) *.6 + nz(x/19, y/14 + z/15)*.4, up = surf ? clampN(N[1]*1.2, 0, 1) : 0; c = mix(c, [188,182,170], .16 + up*.26 + (p > .60 ? .20 : p > .50 ? .09 : 0)); return p < .24 ? mix(c, [92,80,72], .16) : c; },
    /* a second color that wakes up only where the light lands */
    pearl:(R, f, x, y, z, N, surf) => { let c = tone(R, f); if (f > 4.4) return c; const d = surf ? lit(N) : .3, H = hslOf(R[3])[0], w = clampN(d*1.5 - .28 + (x - 500)/2600, 0, 1); c = mix(c, pxHsl((hslOf(R[3])[1] < .12 ? 330 : H + 55) - w*150, .85, .74), (f < 1.6 ? .50 : f < 3 ? .42 : .22)); return f < 1.1 ? mix(c, W, .4) : c; },
    /* glitter the size of a grain of rice, every one its own color */
    flake:(R, f, x, y, z, N, surf) => { let c = tone(R, surf ? f*.7 + 1.25 : f); if (!surf) return c; const g = grain(x, y, z); if (g < .27){ const q = hs(g*991 + 3), H = hslOf(R[3]); c = q < .34 ? mix(c, W, .92) : q < .72 ? pxHsl(H[0] + (q - .53)*150, Math.max(.55, H[1]), .70) : mix(c, [255,214,120], .75); if (f > 4.4) c = mix(c, [10,12,20], .5); } return c; },
    /* clear color over bright metal: glows where the light lands, almost black at the edges */
    candy:(R, f, x, y, z, N, surf) => { const H = hslOf(R[3]), d = surf ? lit(N) : .35, q = clampN(surf ? f*.72 + (3.4 - (d - .42)*8)*.28 : f, 0, 7), L = steps1([.97,.80,.62,.47,.33,.20,.11,.06], q); if (q < 1.1) return mix(pxHsl(H[0] + 8, 1, .72), W, .75); return pxHsl(H[0] + (q < 3 ? 6 : q > 4.6 ? -10 : 0), H[1] < .08 ? H[1] : Math.min(1, H[1]*1.35 + .16), clampN(L*(.62 + H[2]*.78), .03, .95)); },
    /* the color itself turns with the panel */
    shift:(R, f, x, y, z, N, surf) => { const H = hslOf(R[3]), d = surf ? N[1]*1.15 : .2, a = H[0] + 105*d - 50*(x - 500)/1000 - 34*clampN((s.sill + 90 - y)/110, 0, 1), c = pxHsl(a, Math.max(.72, H[1]), clampN(.18 + H[2]*.62 + [.42,.26,.12,.02,-.07,-.15,-.22,-.28][Math.round(clampN(f, 0, 7))], .06, .93)); return f < 1.15 ? mix(c, W, .55) : c; },
    /* a mirror: blue sky, a bright skyline, black buildings, warm ground */
    chrome:(R, f, x, y, z, N, surf) => { let q = f; if (surf) q += .22*Math.sin(x/38 + y/21) * (f > 3 ? 1 : .6); return metal(R[3], steps(sky, q)); },
    /* the same mirror, breathed on */
    satinchrome:(R, f, x, y, z, N, surf) => { if (!surf) return metal(R[3], steps(sky, f)); const d = lit(N), v = clampN(.60 + (d - .42)*1.5 - (f - 3.3)*.075, .12, 1); return metal(R[3], [70 + 176*v, 74 + 177*v, 82 + 176*v]); },
    /* long scratches along the car, the light gathers in one upright streak */
    brushed:(R, f, x, y, z, N, surf) => { const row = Math.floor((y + z*.55)/px), n = hs(row*7.7)*.55 + nz(x/90 + row*3.1, row*.7)*.45, d = surf ? lit(N) : .1, v = clampN(.50 + (d - .42)*1.1 + (n - .5)*.42 + .26*bump(x + y*.5, 560, 120) - (f > 5 ? .28 : 0), .08, 1); return metal(R[3], [52 + 190*v, 55 + 191*v, 62 + 190*v]); },
    /* found in a barn: rust where water sits, bare metal round it, old paint between */
    patina:(R, f, x, y, z, N, surf) => { const low = clampN((s.sill + 70 - y)/90, 0, 1), p = nz(x/88 + z/60, y/46)*.5 + nz(x/31, y/22 + z/26)*.32 + nz(x/9, y/8 + z/9)*.18 + low*.20 + (surf && N[1] > .5 ? .07 : 0); let c = mix(tone(R, surf ? f*.3 + soft(N, y)*.7 : f), [170,160,146], .22); if (p > .66) c = mix(tone(P3.ramp("#8a4524"), surf ? 1.6 + soft(N, y)*.62 : f), [70,34,20], nz(x/7, y/6 + z/7) > .55 ? .45 : 0); else if (p > .60) c = tone(P3.ramp("#b9672c"), surf ? soft(N, y) : f); else if (p > .575) c = mix(c, [150,152,156], .55); return c; }
  };
  const steps1 = (T, f) => { const i = Math.min(6, Math.floor(f)); return T[i] + (T[i+1] - T[i])*(f - i); };
  const coat = FIN[fin] || FIN.gloss, up = [0,.35,.93]; return (R, f, x, y, z, N, surf) => coat(R, f, x, y, z, N || up, N && (surf || f < 5.2) ? 1 : 0);
}
function p3Paint(s, color, o, px){
  const { tone, ramp, hex, mix, nz, hs, BLK, clampN, T } = P3, kit = o.kit || {}, fin = o.finish || "gloss", P = ramp(color), kC = ["#8b95a5","#59616e","#3d434e","#343a44","#2c313a","#22262e","#1b1f26","#101318"].map(hex), kD = ["#717b8a","#474e5a","#2c313a","#252931","#1f232a","#181b21","#14171c","#0c0e12"].map(hex);
  const weave = (f, x, y, z) => ((Math.floor((x + z*.3)/px/2) + Math.floor((y + z*.8)/px/2)) & 1 ? kC : kD)[Math.round(clampN(f, 0, 7))];
  const coat = p3Finish(fin, s, px), base = (f, x, y, z, R, N, surf) => coat(R || P, f, x, y, z, N, surf);
  const A = kit.wrap ? ramp(kit.wrapCol || "#f4f2ec") : null, B = kit.wrap ? ramp(kit.wrapCol2 || "#14181f") : null, pick = kit.wrap && p3Wrap(kit, s, A, B, px);
  const st = kit.stripe, SC = st ? ramp(kit.stripeCol || "#f4f2ec") : s.stripe && o.factory !== false ? ramp(s.stripe(color)) : null, RC = kit.roofCol ? ramp(kit.roofCol) : null, LC = kit.lowCol ? ramp(kit.lowCol) : null, DC = s.decal && !st && !kit.wrap && ramp(s.decal(color)), num = kit.number ? String(kit.number).slice(0, 2) : "", numAt = num && p3Number(kit), stkAt = kit.stk && p3Stick(kit.stk, T(s,"sh",500) - s.sill);
  const nx = (s.ax[0]+s.ax[1])/2, roofed = s.cab ? s.cab.belt : 1e9;
  const look = (f, x, y, z, N, surf) => { const top = N[1] > .55, az = Math.abs(z), hw = T(s,"hw",x), sy = T(s,"sh",x), v = y > sy+4 && !top ? y : top ? sy+(hw-az)*.55 : y, h = (v-s.sill)/(sy-s.sill); let R = LC && !top && h < .46 ? LC : null;      /* two-tone: the lower half in its own color */
    if (DC && !top) for (const q of s.decals) if (!P3.far(q, x, y, 0) && P3.inPoly(q, x, y)) R = DC;
    if (pick){ if (kit.wrap === "carbon") return weave(f, x, y, z); R = pick(x, v, h, z < 0 && !top) || R; }
    if (st ? st === "centre" : SC) { const w = s.sw || [9, 44]; if (top && az > w[0] && az < w[1] && !(s.box && x < s.box)) R = SC; }
    if (st === "offset"){ const w = hw*.30, q = z - w*1.15; if (top && Math.abs(q) < w*.62 && Math.abs(q) > w*(.50) || top && Math.abs(q) < w*.36) R = SC; }
    if (st && st !== "centre" && !top || st === "bee" && top){ if (st === "rocker" ? v > s.sill+14 && v < s.sill+36 || v > s.sill+42 && v < s.sill+42+Math.max(6, px) : st === "pin" ? v < sy-20 && v > sy-20-Math.max(5, px) || v < sy-34 && v > sy-34-Math.max(5, px) : st === "side" ? h > .50 && h < .74 : st === "hockey" ? (x < 330 ? v < sy-10 && x-(sy-v)*.8 < 250 && v > sy-70+x*.12 : h > .62 && h < .62+.16*(1-(x-330)/700)) && v < sy : st === "bars" ? (x+v*.5 > 215 && x+v*.5 < 420 && (x+v*.5-215)%72 < 44) : st === "chevron" ? (q => q > 0 && q < 300 && q%62 < 34 && h > .10 && h < .90)(x - 330 + Math.abs(h - .5)*110) : st === "bee" ? x > 78 && x < 175 && !(x > 146 && x < 158) : false) R = SC; }
    if (RC && y > roofed+8 && !s.box && (top || y > sy+8)) R = RC;
    if (kit.hood && top && s.cowl && x > s.cowl+14 && x < 940 && az < hw*.70){ if (kit.hood === "carbon") return weave(f, x, y, z); if (kit.hood === "vents" && az > hw*.2 && az < hw*.55 && x < s.cowl+190 && x > s.cowl+60 && ((x-s.cowl)%26) < 13) return BLK[6]; }
    if (num && !top && z > -900){ const vc = (sy+s.sill)/2+3, r = Math.min(66, (sy-s.sill)/2-2)*(kit.plate === "big" ? 1.12 : 1), q = numAt((z < 0 ? nx-x : x-nx)/r*100+100, (y-vc)/r*100+100); if (q) R = q; }
    if (stkAt && !top && z > -900 && h > -.1 && h < 1.1){ const q = stkAt(x, h, z < 0); if (q) R = q; }
    let c = base(f, x, y, z, R, N, surf); return c; };
  const tr = kit.trim || "black", tc = tr === "accent" ? ramp(kit.trimCol || "#e2382c") : null; look.trim = (f, x, y, z) => tr === "body" ? base(f, x, y, z, null, null, 0) : tc ? tone(tc, f) : tr === "carbon" ? weave(f, x, y, z) : tone(BLK, f-1); return look;
}
/* ---- wraps drawn as artwork: a sheet laid over the car once, 1000 wide (tail to nose) and 200 for each body height (h).
   Drawn with ordinary canvas shapes in the player's colors, then every dot is snapped to the nearest of those colors, so
   edges stay crisp. draw(c, a, b, m, C) gets the two colors, the one between them, and more sticker colors.            */
const P3_ART = {
  flames:(c, a, b, m) => { const T = []; for (let i = 0; i < 9; i++){ const y = 8 + i*50 + (i&1 ? 6 : 0), len = [700,430,610,360,560,720,440,640,500][i]; T.push([y, 1000 - len, [18,-14,10,-20,16,-12,20,-10,12][i], i&1 ? 21 : 27]); }
    const path = (y, x, d, w) => { c.beginPath(); c.moveTo(1010, y - w - 9); c.bezierCurveTo(900, y - w - 6, 850, y - w + 5, 800 - (800-x)*.25, y - w*.55 + d*.5); c.bezierCurveTo(800 - (800-x)*.55, y - w*.35 + d*1.2, x + 60, y + d*.2, x, y + d); c.bezierCurveTo(x + 70, y + d + 9, 800 - (800-x)*.45, y + w*.9 + d*.8, 800 - (800-x)*.12, y + w*.8 + d*.2); c.bezierCurveTo(870, y + w, 920, y + w + 6, 1010, y + w + 9); c.closePath(); };
    for (const [col, grow] of [[b, 11], [m, 4], [a, -5]]){ c.fillStyle = c.strokeStyle = col; c.lineWidth = Math.max(.1, grow*2); c.lineJoin = "round"; for (const [y, x, d, w] of T){ path(y, grow < 0 ? x + 90 : x, d, grow < 0 ? w - 6 : w); c.fill(); if (grow > 0) c.stroke(); } c.fillRect(col === a ? 930 : col === m ? 900 : 880, -10, 200, 480); } },
  scallop:(c, a, b) => { for (const [col, g] of [[b, 9], [a, 0]]){ c.fillStyle = c.strokeStyle = col; c.lineWidth = g*2 || .1; c.lineJoin = "round"; [[26,330],[78,150],[130,300],[186,120],[240,380],[300,260],[360,420]].forEach(([y, x]) => { c.beginPath(); c.moveTo(1010, y - 25); c.quadraticCurveTo(x + 330, y - 20, x, y); c.quadraticCurveTo(x + 330, y + 20, 1010, y + 25); c.closePath(); c.fill(); if (g) c.stroke(); }); } },
  splash:(c, a, b) => { const hs = P3.hs, blob = (x, y, r, col, n) => { c.fillStyle = col; for (let i = 0; i < n; i++){ const t = hs(i*3.1 + x)*6.283, q = Math.pow(hs(i*7.7 + y), .6), d = r*(.55 + q*1.9), R = r*.36*(1.15 - q)*(.5 + hs(i*1.9 + r)) + 2, X = x + Math.cos(t)*d*1.25, Y = y + Math.sin(t)*d*.8; c.beginPath(); c.ellipse(X, Y, R*1.5, R*.8, Math.atan2(Y - y, X - x), 0, 6.3); c.fill(); if (q < .55){ c.beginPath(); c.moveTo(x - Math.sin(t)*R*.9, y + Math.cos(t)*R*.9); c.lineTo(X, Y); c.lineTo(x + Math.sin(t)*R*.9, y - Math.cos(t)*R*.9); c.fill(); } } c.beginPath(); c.ellipse(x, y, r*.95, r*.72, .2, 0, 6.3); c.fill(); };
    blob(150, 120, 108, a, 46); blob(430, 70, 60, a, 34); blob(300, 210, 62, b, 34); blob(70, 260, 66, b, 28); blob(610, 150, 34, b, 26); blob(560, 300, 52, a, 26); blob(800, 90, 20, a, 20); },
  drip:(c, a, b) => { const hs = P3.hs; for (const [col, g] of [[b, 7], [a, 0]]){ c.fillStyle = col; c.fillRect(-10, 172 - g, 1100, 400); for (let i = 0; i < 24; i++){ const x = i*43 + hs(i*2.3)*22 - 10, w = 9 + hs(i*5.9)*11 + g, y = 150 - Math.pow(hs(i*9.1 + 2), 1.3)*128; c.fillRect(x - w, y, w*2, 200); c.beginPath(); c.ellipse(x, y, w*1.12, w*1.5, 0, 0, 6.3); c.fill(); } } },
  retro:(c, a, b, m) => { [[a, 0], [m, 30], [b, 60]].forEach(([col, d]) => { c.strokeStyle = col; c.lineWidth = 25; c.lineJoin = "round"; c.beginPath(); c.moveTo(1040, 46 + d); c.lineTo(420 + d*.4, 46 + d); c.bezierCurveTo(300 + d*.4, 46 + d, 300 - d*.2, 160 + d, 236 - d*.9, 240 + d*.2); c.lineTo(60 - d*1.2, 470); c.stroke(); }); },
  team:(c, a, b) => { c.fillStyle = a; c.beginPath(); c.moveTo(-10, -10); c.lineTo(560, -10); c.bezierCurveTo(470, 60, 330, 120, 300, 215); c.lineTo(250, 460); c.lineTo(-10, 460); c.closePath(); c.fill(); c.strokeStyle = b; c.lineWidth = 17; c.beginPath(); c.moveTo(620, -20); c.bezierCurveTo(520, 60, 372, 120, 336, 215); c.lineTo(284, 460); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(662, -20); c.bezierCurveTo(560, 62, 404, 122, 362, 215); c.lineTo(310, 460); c.stroke(); c.fillStyle = b; c.fillRect(640, 0, 420, 24);
    p3Word(c, "LOUD", 634, 132, 40, b); },
  galaxy:(c, a, b, m) => { const hs = P3.hs; c.fillStyle = a; c.fillRect(-10, -10, 1100, 500); for (let i = 0; i < 260; i++){ const t = i / 260, x = 1000 * t + (hs(i * 3.1) - .5) * 150, y = 60 + 190 * t * .8 + (hs(i * 5.7) - .5) * (90 + 60 * Math.sin(t * 9)), r = 7 + hs(i * 7.3) * 24; c.globalAlpha = 1; c.fillStyle = hs(i * 1.7) < .55 ? m : b; c.beginPath(); c.ellipse(x, y, r * 1.6, r * .7, .2, 0, 6.3); c.fill(); } for (let i = 0; i < 230; i++){ const x = hs(i * 9.1) * 1000, y = hs(i * 4.9) * 430, r = hs(i * 2.3) < .12 ? 5 : 1.7; c.fillStyle = "#ffffff"; c.fillRect(x - r, y - 1.2, r * 2, 2.4); c.fillRect(x - 1.2, y - r, 2.4, r * 2); } },
  circuit:(c, a, b) => { const hs = P3.hs; c.lineCap = "round"; c.lineJoin = "round"; for (let i = 0; i < 46; i++){ let x = hs(i * 3.7) * 980, y = 12 + Math.floor(hs(i * 6.1) * 24) * 17; const col = i % 4 ? a : b, w = i % 4 ? 5 : 7; c.strokeStyle = c.fillStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, w * 1.5, 0, 6.3); c.fill(); c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 4; q++){ const l = 34 + hs(i * 11 + q) * 90, d = hs(i * 13 + q * 3) < .5 ? 1 : -1; x += l; c.lineTo(x, y); x += 17; y += 17 * d; c.lineTo(x, y); } c.stroke(); c.beginPath(); c.arc(x, y, w * 1.5, 0, 6.3); c.fill(); } },
  hex:(c, a, b) => { const hs = P3.hs, r = 24; for (let j = 0; j < 14; j++) for (let i = 0; i < 26; i++){ const x = i * r * 1.74 + (j & 1) * r * .87, y = j * r * 1.52, k = 1 - x / 1000, n = hs(i * 7.1 + j * 3.3); if (n > k * 1.35) continue; c.fillStyle = n < k * .36 ? b : a; const q = r * .90 * Math.min(1, .45 + k); c.beginPath(); for (let z = 0; z < 6; z++){ const t = z * 1.0472 + .5236; c.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q); } c.closePath(); c.fill(); } },
  scales:(c, a, b) => { for (let j = 15; j >= 0; j--) for (let i = 0; i < 34; i++){ const x = i * 31 + (j & 1) * 15.5, y = 12 + j * 27, k = 1 - x / 1040; if (j * 27 > 60 + 380 * k) continue; c.fillStyle = b; c.beginPath(); c.moveTo(x - 17, y + 19); c.quadraticCurveTo(x - 16, y - 14, x, y - 20); c.quadraticCurveTo(x + 16, y - 14, x + 17, y + 19); c.closePath(); c.fill(); c.fillStyle = a; c.beginPath(); c.moveTo(x - 12, y + 19); c.quadraticCurveTo(x - 11, y - 8, x, y - 13); c.quadraticCurveTo(x + 11, y - 8, x + 12, y + 19); c.closePath(); c.fill(); } },
  rays:(c, a, b) => { for (let i = 0; i < 22; i++){ const t = -.35 + i * .16, w = .042; c.fillStyle = i % 3 === 2 ? b : a; c.beginPath(); c.moveTo(760, 60); c.lineTo(760 + Math.cos(Math.PI - t - w) * 1300, 60 + Math.sin(Math.PI - t - w) * 1300); c.lineTo(760 + Math.cos(Math.PI - t + w) * 1300, 60 + Math.sin(Math.PI - t + w) * 1300); c.closePath(); c.fill(); } },
  brush:(c, a, b) => { const hs = P3.hs; [[60, 120, 560, a, 96], [180, 40, 520, b, 52], [20, 215, 430, a, 70], [120, 300, 400, b, 64]].forEach(([x, y, l, col, w], z) => { c.save(); c.translate(x, y); c.rotate(-.10 + z * .03); for (let i = 0; i < 34; i++){ const k = i / 34, e = l * (.72 + hs(i * 3.3 + z * 9) * .5); if (hs(i * 7.7 + z) < .10) continue; c.fillStyle = col; c.fillRect(-hs(i * 5.1 + z) * 36, (k - .5) * w, e, w / 34 + .8); } c.restore(); }); },
  speed:(c, a, b) => { const hs = P3.hs; for (let i = 0; i < 42; i++){ const y = 8 + i * 10.4, l = 170 + hs(i * 4.1) * 620, x = hs(i * 8.3) * 260 - 40, t = 2.5 + hs(i * 2.9) * 5; c.fillStyle = hs(i * 6.7) < .68 ? a : b; c.beginPath(); c.moveTo(x, y - t); c.lineTo(x + l, y); c.lineTo(x, y + t); c.closePath(); c.fill(); } },
  palm:(c, a, b) => { const hs = P3.hs, leaf = (x, y, r, s, col) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); c.fillStyle = col; for (let i = 0; i < 9; i++) for (const d of [-1, 1]){ const u = i / 9; c.beginPath(); c.moveTo(u * 96, 0); c.quadraticCurveTo(u * 96 + 26, d * (34 - u * 18), u * 96 + 30, d * (54 - u * 34)); c.quadraticCurveTo(u * 96 + 12, d * (24 - u * 12), u * 96 + 11, 0); c.fill(); } c.fillRect(-14, -2.4, 122, 4.8); c.restore(); }; for (let i = 0; i < 62; i++) leaf(hs(i * 3.9) * 1000, hs(i * 7.1) * 430, hs(i * 5.3) * 6.3, 1 + hs(i * 2.1) * .8, i % 3 ? a : b); },
  bomb:(c, a, b, m, C) => { const hs = P3.hs, all = [a, b].concat(C), W = ["LOUD","PEDAL","TURBO","LOW","86","SEND IT","V8","DRIFT","BOOST","RPM","GRIP","6 SPEED"]; c.fillStyle = C[1]; c.fillRect(-10, -10, 1100, 500);
    for (let i = 0; i < 150; i++){ const x = (i*137.5 % 1040) - 20, y = hs(i*3.3)*460 - 5, f = all[Math.floor(hs(i*5.1)*all.length)], g = all[(all.indexOf(f) + 1 + Math.floor(hs(i*8.9)*(all.length - 1))) % all.length], R = 24 + hs(i*2.7)*13, kind = Math.floor(hs(i*11.3)*7); c.save(); c.translate(x, y); c.scale(1, -1); c.rotate((hs(i*4.4) - .5)*.9); c.lineWidth = 7; c.strokeStyle = C[0]; c.lineJoin = "round"; const fill = () => { c.stroke(); c.fillStyle = f; c.fill(); };
      if (kind < 3){ const w = W[Math.floor(hs(i*6.1)*W.length)], n = w.length*11 + 14; c.beginPath(); c.rect(-n/2, -17, n, 34); fill(); c.scale(1, -1); p3Word(c, w, 0, 0, 30, g); }
      else if (kind === 3){ c.beginPath(); c.arc(0, 0, R, 0, 6.3); fill(); c.fillStyle = g; c.beginPath(); c.arc(-R*.34, -R*.2, R*.15, 0, 6.3); c.arc(R*.34, -R*.2, R*.15, 0, 6.3); c.fill(); c.strokeStyle = g; c.lineWidth = R*.16; c.beginPath(); c.arc(0, 0, R*.58, .35, 2.8); c.stroke(); }
      else if (kind === 4){ c.beginPath(); for (let z = 0; z < 10; z++){ const q = z/10*6.283 - 1.571, d = z&1 ? R*.48 : R*1.1; c.lineTo(Math.cos(q)*d, Math.sin(q)*d); } c.closePath(); fill(); }
      else if (kind === 5){ c.beginPath(); c.moveTo(R*.2, -R*1.1); c.lineTo(-R*.7, R*.2); c.lineTo(-R*.05, R*.2); c.lineTo(-R*.3, R*1.1); c.lineTo(R*.7, -R*.25); c.lineTo(R*.05, -R*.25); c.closePath(); fill(); }
      else { c.beginPath(); c.rect(-R, -R*.7, R*2, R*1.4); fill(); c.fillStyle = g; for (let z = 0; z < 15; z += 2) c.fillRect(-R + (z%5)*R*.4, -R*.7 + Math.floor(z/5)*R*.467, R*.4, R*.467); }
      c.restore(); } }
};
/* a word on a sheet, the right way up (the sheet has y going up) */
function p3Word(c, t, x, y, size, col){ c.save(); c.translate(x, y); c.scale(1, -1); c.font = "800 " + size + "px 'Barlow Race','Barlow Game',sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(t, 0, size*.05); c.restore(); }
const P3_SHEETS = new Map();
/* draws a sheet w by h once and returns at(x, y) = the ramp of the color there, or null where the paint shows */
function p3Sheet(key, w, h, cols, draw){
  let q = P3_SHEETS.get(key); if (!q){
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const c = cv.getContext("2d", { willReadFrequently:true }); c.setTransform(1, 0, 0, -1, 0, h); draw(c);
    const d = c.getImageData(0, 0, w, h).data, n = new Uint8Array(w*h), C = cols.map(P3.hex); for (let i = 0, j = 0; i < n.length; i++, j += 4) if (d[j+3] > 127){ let low = 1e9; for (let z = 0; z < C.length; z++){ const e = C[z], f = (d[j]-e[0])*(d[j]-e[0]) + (d[j+1]-e[1])*(d[j+1]-e[1]) + (d[j+2]-e[2])*(d[j+2]-e[2]); if (f < low){ low = f; n[i] = z + 1; } } }
    q = { n, w, h }; if (P3_SHEETS.size > 23) P3_SHEETS.delete(P3_SHEETS.keys().next().value); P3_SHEETS.set(key, q); }
  const R = [null].concat(cols.map(P3.ramp)); return (x, y) => { x |= 0; y = q.h - 1 - Math.floor(y); return x < 0 || y < 0 || x >= q.w || y >= q.h ? null : R[q.n[y*q.w + x]]; };
}
const p3Hex = a => "#" + a.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
function p3Art(W, kit){
  const a = kit.wrapCol || "#f4f2ec", b = kit.wrapCol2 || "#14181f", m = p3Hex(P3.mix(P3.hex(a), P3.hex(b), .5)), C = ["#f4f2ec","#14181f","#ffc82e","#38bdf8","#e2382c"], at = p3Sheet([W, a, b].join(), 1000, 460, W === "bomb" ? [a, b].concat(C) : W === "galaxy" ? [a, b, m, "#ffffff"] : /flames|retro/.test(W) ? [a, b, m] : [a, b], c => P3_ART[W](c, a, b, m, C));
  return (u, h, far) => { if (far && W === "bomb") u = 1000 - u; else if (far && W === "team" && u > 574 && u < 694 && h > .54 && h < .79) u = 1268 - u; return at(clampD(u/1000)*999, h*200); };   /* words read the right way round on the far side too */
}
const clampD = v => v < 0 ? 0 : v > 1 ? 1 : v;
/* the race number: a sheet 200 by 200 on the door. plate = the shape it stands on */
function p3Number(kit){
  const t = String(kit.number).slice(0, 2), ink = kit.numCol || "#14181f", P = kit.plate || "", lum = P3.hex(ink), dark = lum[0]*.3 + lum[1]*.59 + lum[2]*.11 < 128, pap = dark ? "#f4f2ec" : "#14181f";
  return p3Sheet(["no", t, ink, P].join(), 200, 200, [ink, pap], c => { const size = t.length > 1 ? 132 : 150;
    if (P === "" || P === "square" || P === "slant"){ c.fillStyle = pap; c.strokeStyle = ink; c.lineWidth = 9; c.beginPath(); if (P === "") c.arc(100, 100, 92, 0, 6.3); else if (P === "square") c.rect(9, 14, 182, 172); else { c.moveTo(34, 16); c.lineTo(196, 16); c.lineTo(166, 184); c.lineTo(4, 184); c.closePath(); } c.fill(); c.stroke(); p3Word(c, t, 100, 100, size, ink); }
    else { c.save(); c.translate(100, 100); c.scale(1, -1); if (P === "big") c.transform(1, 0, -.18, 1, 0, 0); c.font = "800 " + (P === "big" ? 226 : 196) + "px 'Barlow Race','Barlow Game',sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; if (P === "outline"){ c.lineWidth = 20; c.strokeStyle = pap; c.strokeText(t, 0, 10, 190); } c.fillStyle = ink; c.fillText(t, 0, 10, 190); c.restore(); } });
}
function p3Wrap(kit, s, A, B, px){
  const W = kit.wrap, sill = s.sill, nz = P3.nz, hs = P3.hs, blobs = [], EX = W === "bomb" ? ["#ffc82e","#f4f2ec","#14181f"].map(P3.ramp) : []; if (W === "splash") for (let z = 0; z < 26; z++) blobs.push([hs(z+3)*620-20, sill+hs(z*2.7+9)*220, 14+hs(z*5.1)*62*(1-z/40), z%4 === 0]);
  const art = P3_ART[W] && p3Art(W, kit); if (art) return (u, v, h, far) => art(u, h, far);
  return (u, v, h) => {
    if (W === "fade"){ const t = 1-h*.86+((Math.floor(u/px)+Math.floor(v/px)*2)%4-1.5)*.07; return t > .50 ? A : null; }
    if (W === "halftone"){ const c = 26, y = v + (Math.floor(u/c)&1)*c/2, dx = (u%c+c)%c-c/2, dy = (y%c+c)%c-c/2, k = clampD((760-u)/760); return u < 90 || P3.hyp(dx, dy) < c*.74*Math.pow(k, .8) ? A : null; }
    if (W === "topo"){ const n = (nz(u/120, v/74)*.72+nz(u/47+5, v/33)*.28)*15, f = Math.abs(n-Math.round(n)), w = Math.max(.10, px*.03); return f < w ? Math.round(n)%3 ? A : B : null; }
    if (W === "split") return u+v*.9 < 470 ? A : u+v*.9 < 500 ? B : null;
    if (W === "slash"){ const x = u-v*.9; return x > 120 && x < 300 ? A : x > 325 && x < 365 ? B : x > 390 && x < 410 ? A : null; }
    if (W === "flames"){ const q = h*2.6+.15, lick = Math.abs((q%1+1)%1-.5)*2, n = 440+340*Math.pow(1-lick, 1.4)*(.75+.25*Math.sin(Math.floor(h*2.6)*2.1))+26*Math.sin(u/34), x = 1000-u; return x < n*.8 ? A : x < n ? B : null; }
    if (W === "bolt"){ const z = ((u+60)%230)/230, y = z < .68 ? .28+z*.72 : .77-(z-.68)*1.53, d = Math.abs(h-y); return d < .11 ? A : d < .19 ? B : null; }
    if (W === "tiger") return Math.sin(u/21+Math.sin(v/26)*1.6+nz(u/90, v/60)*5) > .52+Math.abs(h-.75)*.5 ? A : null;
    if (W === "camo"){ const n = nz(u/62, v/42)*.65+nz(u/27+9, v/20)*.35; return n > .58 ? A : n < .40 ? B : null; }
    if (W === "digital"){ const c = 20, n = nz(Math.floor(u/c)*.42, Math.floor(v/c)*.52)*.7+hs(Math.floor(u/c)*3.1+Math.floor(v/c)*17.7)*.3; return n > .60 ? A : n < .37 ? B : null; }
    if (W === "checker"){ const c = 30, x = Math.floor(u/c), y = Math.floor((v-sill)/c); return u < 520-hs(x*3+y*11)*260 && (x+y&1) ? A : null; }
    if (W === "shards"){ const n = hs(Math.floor((u-v*1.1)/88)*5+Math.floor((u+v*1.6)/120)*23); return u < 640-n*160 ? n > .62 ? A : n > .34 ? B : null : null; }
    if (W === "splash"){ for (const q of blobs) if (P3.hyp(u-q[0], v-q[1]) < q[2]) return q[3] ? B : A; return null; }
    if (W === "waves"){ const y = h+.10*Math.sin(u/74); return y < .30 ? A : y < .40 ? B : y < .47 ? A : null; }
    if (W === "bomb"){ const X = Math.floor((u+(Math.floor(v/38)&1)*24)/52), n = hs(X*13.1+Math.floor(v/38)*5.7); return n < .24 ? A : n < .48 ? B : n < .62 ? EX[0] : n < .74 ? EX[1] : n < .86 ? EX[2] : null; }
    return null; };
}
/* the stickers of a side as one sheet; the far side gets its own, so words read the right way there too. tall = height of the body in car units */
function p3Stick(stk, tall){
  const L = STICKERS.parse(stk); if (!L.length) return null; const ky = Math.round(200 / Math.max(40, tall) * 50) / 50, cols = [...new Set(L.map(q => q.c).concat(STICKERS.INK, STICKERS.PAPER, L.some(q => q.id === "cherry") ? "#12a150" : []))], sheet = far => p3Sheet(["stk", stk, ky, far].join("|"), 1000, 260, cols, c => L.forEach(q => { c.save(); c.translate(q.x, 30 + q.y * 2); const d = far && !/^(arrows|teeth|eye)$/.test(q.id) ? -1 : 1; c.scale(d, -ky); c.rotate(d * q.r * Math.PI / 180); c.scale(q.s / 100, q.s / 100); STICKERS.draw(c, q.id, q.c); c.restore(); }));
  let near = null, back = null; return (x, h, far) => (far ? back = back || sheet(1) : near = near || sheet(0))(x, 30 + h * 200);
}
/* where the exhaust ends, one entry a pipe: the point, and the way it blows.
   The pipes below, the flames and the smoke all use this, so they always agree. */
function p3Tips(s, kit){
  if (s.ev) return []; const E = (kit || {}).exhaust || s.stockEx || "", hw = x => P3.T(s, "hw", x), y = s.sill + 4, zE = hw(20) * .6, g = s.cab;
  if (E === "none"){ const x = s.ax[1] - s.archF[0] - 26; return [0, 1].map(q => ({ p:[x - q * 24, s.sill - 9, hw(x) + 3], d:[-.62, -.35, .55] })); }
  if (s.hd && E === "side") return [0, 1].flatMap(q => [1, -1].map(d => ({ p:[s.ax[0] + s.archR[0] + 4, s.sill - 8 + q * 3, d * (hw(500) + 14 + q * 20)], d:[-.85, -.03, d * .5] })));
  if (s.hd && E === "big") return [{ p:[-34, y + 2, zE + 14], d:[-1, .04, 0] }];
  if (E === "side") return [1, -1].map(d => ({ p:[s.ax[0] + s.archR[0] + 14, s.sill - 4, d * (hw(500) + 16)], d:[-.8, -.05, d * .6] }));
  if (E === "sky") return [0, 22].map(q => ({ p:[-34, y + 170 + q, zE + q], d:[-.2, 1, 0] }));
  if (E === "stacks"){ const x = s.bed ? s.bed[1] - 14 : g ? g.roof[0][0] + 20 : 200, yt = g ? P3.surf(s, (g.rs + g.ws) / 2) : 260; return [1, -1].map(d => ({ p:[x, yt + 46, d * hw(x) * .72], d:[-.15, 1, 0] })); }
  if (E === "big") return [{ p:[-28, y + 1, zE + 12], d:[-1, .04, 0] }];
  if (E === "twin") return [0, 20].map(q => ({ p:[-18, y, zE + q + 6], d:[-1, .04, 0] }));
  return [{ p:[-12, y, zE + 6], d:[-1, .04, 0] }];
}
/* parts that are the same on every kind of body */
function p3KitMore(A, kit){
  const { s, box, prism, rod, tube, loft, surf, hw } = A, sill = s.sill, g = s.cab, both = fn => { fn(1); fn(-1); }, span = (a, b, d, part, p) => prism(p, d > 0 ? a : -b, d > 0 ? b : -a, part), hN = hw(960), c0 = s.cowl, W = kit.wing;
  if (kit.exhaust === "none" && !s.ev) both(d => { for (const q of [0, 24]){ const x = s.ax[1] - s.archF[0] - 26 - q; tube([[x + 70, sill + 8, d * (hw(x) - 60)], [x + 26, sill - 2, d * (hw(x) - 18)], [x, sill - 8, d * (hw(x) + 4)]], 7, "pipe"); } });
  if (kit.front === "canard") both(d => { for (const [y, x0, w] of [[.60, 868, 24], [.32, 856, 30]]){ const Y = sill + (P3.T(s, "sh", 930) - sill) * y; span(hw(890) - 10, hw(890) + w * .6, d, "trim", [[x0, Y + 17], [x0 + 4, Y + 22], [x0 + 74, Y - 2], [x0 + 72, Y - 8]]); } });
  if (kit.front === "vsplit"){ prism([[884, sill + 1], [1014, sill - 3], [1014, sill - 9], [884, sill - 9]], -hN - 5, hN + 5, "trim"); both(d => span(hN + 1, hN + 8, d, "trim", [[900, sill - 9], [1012, sill - 9], [1006, sill + 20], [990, sill + 30], [930, sill + 8]])); }
  const H = kit.hood; if (H && c0){ const l = 930 - c0, um = c0 + l * .45; 
    if (H === "louver") both(d => { for (let i = 0; i < 6; i++){ const x = c0 + l * (.20 + i * .10); span(18, 62, d, "panel", [[x, surf(x) - 2], [x, surf(x) + 9], [x + l * .075, surf(x + l * .075) - 1]]); } });
    if (H === "twin") both(d => span(22, 58, d, "scoop", [[um - 60, surf(um - 60) - 2], [um - 26, surf(um) + 20], [um + 22, surf(um + 22) + 21], [um + 26, surf(um + 26) - 2]]));
    if (H === "bulge"){ const S = []; for (const z of [-58, -44, -20, 0, 20, 44, 58]){ const t = 1 - Math.pow(Math.abs(z) / 58, 2.4); S.push([.04, .22, .5, .8, .98].map((u, i) => { const x = c0 + l * u; return [x, surf(x) + t * [6, 20, 24, 13, 0][i] - .5, z]; })); } loft(S, "panel", null, true); } }
  if (kit.roof && g){ const x1 = g.ws - 10, x0 = Math.max(g.rs, x1 - 330), rw = g.wh * .92; 
    if (kit.roof === "rearlip") prism([[x0 + 34, surf(x0 + 34) - 3], [x0 + 26, surf(x0 + 26) + 5], [x0 - 34, surf(x0) + 9], [x0 - 36, surf(x0) + 3]], -rw, rw, "trim");
    if (kit.roof === "bar"){ both(d => rod([x1 - 40, surf(x1 - 40) - 2, d * rw * .9], [x1 - 44, surf(x1 - 40) + 22, d * rw * .9], 6, "steel")); rod([x1 - 44, surf(x1 - 40) + 24, -rw * .95], [x1 - 44, surf(x1 - 40) + 24, rw * .95], 7, "steel"); for (const z of [-.62, -.21, .21, .62]) A.cyl ? tube([[x1 - 52, surf(x1 - 40) + 38, z * rw], [x1 - 34, surf(x1 - 40) + 38, z * rw]], [9, 12], "lampw") : 0; }
    if (kit.roof === "sirens") for (const z of [-.45, .45]) tube([[x1 - 90, surf(x1 - 70) + 14, z * rw], [x1 - 62, surf(x1 - 70) + 15, z * rw], [x1 - 40, surf(x1 - 70) + 16, z * rw]], [5, 7, 15], "pipe"); }
  if (/swan|whale|bow/.test(W || "") && !s.box){ const hatch = g && s.rear3 === "hatch", wu = hatch ? g.rs - 6 : s.bed ? 40 : 66, wv = surf(wu), wz = hatch ? g.wh + 4 : hw(70) * .95, blade = (x, y, c, t, z, cv) => { const S = []; for (let q = -10; q <= 10; q++){ const e = Math.abs(q / 10), Y = y - Math.pow(e, 2.4) * (cv || 0), Z = q / 10 * z; S.push([[x - c * .5, Y + t * 1.7, Z], [x - c * .1, Y + t * .9, Z], [x + c * .5, Y, Z], [x + c * .1, Y - t * .35, Z], [x - c * .5, Y + t * 1.1, Z]]); } loft(S, "trim", new Set([0, 2, 4]), true); };
    if (W === "swan"){ const h = wv + 84; both(d => tube([[wu + 62, surf(wu + 62) - 4, d * wz * .48], [wu + 60, h - 4, d * wz * .48], [wu + 34, h + 28, d * wz * .48], [wu - 2, h + 26, d * wz * .48], [wu - 10, h + 8, d * wz * .48]], 5, "steel")); blade(wu - 18, h, 100, 12, wz + 12, 0); both(d => span(wz + 12, wz + 18, d, "trim", [[wu - 78, h - 30], [wu - 82, h + 30], [wu - 10, h + 26], [wu + 40, h + 2], [wu + 30, h - 24]])); }
    if (W === "whale"){ const S = []; for (let q = -10; q <= 10; q++){ const e = 1 - Math.pow(Math.abs(q / 10), 4), z = q / 10 * wz; S.push([[wu + 86, surf(wu + 86) - 1, z], [wu + 10, wv + 18 * e, z], [wu - 60, wv + 44 * e, z], [wu - 112, wv + 60 * e, z], [wu - 116, wv + 50 * e, z], [wu - 62, wv + 14 * e, z], [wu - 60, wv - 14, z]]); } loft(S, "trim", new Set([3, 4]), false); }
    if (W === "bow"){ const h = wv + 58; both(d => span(wz * .5, wz * .5 + 8, d, "trim", [[wu - 22, wv - 6], [wu + 30, surf(wu + 30) - 6], [wu + 10, h - 6], [wu - 34, h - 4]])); blade(wu - 18, h + 14, 92, 12, wz + 4, 34); } }
}
/* bolt-on parts, placed from the car's own surfaces */
const P3_KIT = ["wing","front","skirt","rear","exhaust","fender","roof","hood","stock"];
function p3Kit(A, kit){
  const { s, box, prism, rod, arc, surf, hw } = A, sill = s.sill, aR = s.ax[0], aF = s.ax[1], Rr = s.archR[0], Rf = s.archF[0], g = s.cab, low = Math.max(12, sill-22), both = fn => { fn(1); fn(-1); }, slab = (p, z0, z1, part) => both(d => prism(p, d > 0 ? z0 : -z1, d > 0 ? z1 : -z0, part));
  const hN = hw(985), hM = hw(500), wing = kit.wing === "none" ? "" : kit.wing || (kit.stock && s.stockWing) || "";
  p3KitMore(A, kit); if (s.hd) return p3KitHD(A, kit);
  if (kit.fender) for (const [a, e] of [[aR, s.archR], [aF, s.archF]]){ if (kit.fender === "flaps"){ slab([[a-e[0]-20,14],[a-e[0]-8,14],[a-e[0]-2,sill+30],[a-e[0]-14,sill+30]], hw(a)-60, hw(a)+4, "#c0281e"); continue; } const w = kit.fender === "wide" ? 26 : kit.fender === "bolt" ? 22 : 12, out = kit.fender === "wide" ? 20 : kit.fender === "bolt" ? 16 : 8; both(d => arc(a, s.r, e[0], e[0]+w, d*(hw(a)-14), d*(hw(a)+out), d > 0 ? -.12 : 3.26, d > 0 ? 3.26 : -.12, "trim"));
    if (kit.fender === "bolt") for (let q = 0; q < 7; q++){ const t = .3+q*.42, r = e[0]+w*.62; box(a+Math.cos(t)*r-3, a+Math.cos(t)*r+3, s.r+Math.sin(t)*r-3, s.r+Math.sin(t)*r+3, hw(a)+out, hw(a)+out+3, "#dfe6ee"); } }
  const F = kit.front; if (F === "lip") prism([[900,sill+2],[1012,sill+8],[1016,sill-8],[900,sill-10]], -hN-4, hN+4, "trim");
  if (F === "race"){ prism([[890,sill-2],[1036,sill-6],[1036,sill-16],[890,sill-16]], -hN-12, hN+12, "trim"); both(d => { rod([1026,sill-6,d*hN*.6],[1000,sill+40,d*hN*.6],5,"steel"); prism([[930,sill+52],[985,sill+40],[985,sill+34],[930,sill+44]], d > 0 ? hN-2 : -hN-26, d > 0 ? hN+26 : -hN+2, "trim"); }); }
  if (F === "dam") prism([[905,sill+26],[1008,sill+34],[1014,low],[905,low]], -hN-3, hN+3, "trim");
  if (F === "bull"){ const y1 = P3.T(s,"sh",1000)-4, y0 = sill+14; for (const y of [y0+10, (y0+y1)/2+4, y1]) rod([1032,y,-hN*.72],[1032,y,hN*.72],11,"steel"); both(d => { rod([1032,y0,d*hN*.45],[1032,y1,d*hN*.45],11,"steel"); rod([1032,y0+10,d*hN*.72],[960,y0+10,d*hN*.95],10,"steel"); rod([1032,y1,d*hN*.72],[1032,y0+10,d*hN*.72],11,"steel"); }); }
  const s0 = aR+Rr+10, s1 = aF-Rf-10, K = kit.skirt; if (K === "side") slab([[s0,sill+22],[s1,sill+12],[s1+6,sill-12],[s0-6,sill-12]], hM-14, hM+9, "trim"); if (K === "blade"){ slab([[s0-6,sill],[s1+6,sill],[s1+6,sill-7],[s0-6,sill-7]], hM-14, hM+24, "trim"); slab([[s0-4,sill],[s0+40,sill],[s0+2,sill+44],[s0-6,sill+44]], hM-4, hM+8, "trim"); }
  if (K === "step"){ both(d => rod([s0+10,sill-8,d*(hM+14)],[s1-10,sill-8,d*(hM+14)],15,"steel")); for (const x of [s0+50,(s0+s1)/2,s1-50]) both(d => rod([x,sill-6,d*(hM+10)],[x,sill+10,d*(hM-16)],8,"steel")); }
  const H = kit.hood, c0 = s.cowl; if (H && c0){ const l = 930-c0, um = c0+l*.42, y = surf(um), w = Math.min(70, l*.32); if (H === "scoop") prism([[um-w,surf(um-w)-2],[um-w*.4,y+24],[um+w,y+26],[um+w,surf(um+w)-2]], -46, 46, "scoop"); if (H === "cowl") prism([[c0+4,surf(c0+4)-4],[c0+4,surf(c0+4)+24],[c0+60,surf(c0+60)+22],[c0+w*2.2,surf(c0+w*2.2)-3]], -62, 62, "panel");
    if (H === "engine") p3KitHD(Object.assign({}, A, { s:Object.assign({}, s, { ev:1, stockWing:"" }) }), { hood:"engine", trim:kit.trim, wing:"none" });
    if (H === "blower"){ box(um-46,um+46,y-6,y+30,-34,34,"steel"); for (let q = 0; q < 5; q++) box(um-42+q*18,um-36+q*18,y,y+27,34,36,"#5c6674"); prism([[um-34,y+30],[um-42,y+62],[um+48,y+70],[um+48,y+34]],-40,40,tr(kit)); box(um+46,um+51,y+37,y+66,-34,34,"#a81e18"); } }
  function tr(k){ return k.trim && k.trim !== "black" ? "trim" : "steel"; }
  if (kit.roof && g){ const x1 = g.ws-10, x0 = Math.max(g.rs, x1-330), xm = (x0+x1)/2, rw = g.wh*.92, R = kit.roof, v = surf;
    if (R === "scoop") prism([[x1-90,v(x1-90)-3],[x1-40,v(x1-40)+26],[x1-6,v(x1-6)+24],[x1-6,v(x1-6)-3]], -38, 38, "scoop"); if (R === "fin") prism([[x0+4,v(x0+4)-3],[x0,v(x0)+26],[x0+14,v(x0+14)+26],[x0+60,v(x0+60)-3]], -4, 4, "trim");
    if (R === "lights"){ box(x1-34,x1-10,v(x1-20),v(x1-20)+10,-rw,rw,"black"); for (let q = 0; q < 4; q++){ const z = (q-1.5)*rw*.52; box(x1-26,x1-8,v(x1-20)+8,v(x1-20)+34,z-rw*.18,z+rw*.18,"lampw"); } }
    if (/rack|box|board|tyre/.test(R)){ const y = Math.max(v(x0), v(x1), v(xm))+16; for (const x of [x0+24, x1-30]){ both(d => box(x,x+9,v(x)-3,y,d > 0 ? rw-10 : -rw,d > 0 ? rw : -rw+10,"black")); box(x,x+9,y-6,y+2,-rw,rw,"black"); }
      if (R === "rack"){ both(d => { rod([x0,y+20,d*rw],[x1,y+20,d*rw],7,"black"); rod([x0,y,d*rw],[x1,y,d*rw],7,"black"); }); rod([x1,y+20,-rw],[x1,y+20,rw],7,"black"); rod([x0,y+20,-rw],[x0,y+20,rw],7,"black"); box(x0+30,x0+130,y,y+42,-rw*.7,rw*.3,"#8d5f34"); box(x0+140,x0+215,y,y+32,-rw*.5,rw*.7,"#3c6339"); }
      if (R === "box") prism([[x0+6,y],[x0+10,y+42],[x1-60,y+46],[x1+6,y+10],[x1,y]], -rw*.8, rw*.35, "trim"); if (R === "board"){ prism([[x0-46,y+8],[x0-20,y+16],[x1+30,y+18],[x1+76,y+32],[x1+40,y+5],[x0-20,y+2]], -30, 40, "#e8b85a"); prism([[xm,y+17],[xm+34,y+17],[xm+34,y+21],[xm,y+21]], -30, 41, "#e2382c"); }
      if (R === "tyre") for (const q of [0, 1]) for (let i = 0; i < 1; i++){ const X = x0+70+q*130, S = []; for (let a = 0; a <= 16; a++){ const t = a/16*6.2832; S.push([[X+Math.cos(t)*62,y,Math.sin(t)*62],[X+Math.cos(t)*64,y+20,Math.sin(t)*64],[X+Math.cos(t)*56,y+34,Math.sin(t)*56],[X+Math.cos(t)*30,y+34,Math.sin(t)*30],[X+Math.cos(t)*28,y+12,Math.sin(t)*28]]); } A.loft(S, "black", null, true); } } }
  if (wing && !s.box){ const hatch = g && s.rear3 === "hatch", wu = hatch ? g.rs-10 : 74, wv = surf(wu), wz = hatch ? g.wh+6 : hw(70)*.94, part = wing === "stock" ? "black" : "trim", bl = (a, b, y, t) => prism([[wu+a,y+t*.9],[wu+b,y+t*.3],[wu+b,y-t*.4],[wu+a,y-t*.1]], -wz, wz, part), post = (d, y, t) => both(e => prism([[wu+d,surf(wu+d)-6],[wu+d+12,surf(wu+d+12)-6],[wu+d+8,y],[wu+d-6,y]], e > 0 ? wz*.62 : -wz*.62-7, e > 0 ? wz*.62+7 : -wz*.62, part)), plate = p => both(e => prism(p, e > 0 ? wz : -wz-5, e > 0 ? wz+5 : -wz, part));
    if (wing === "lip") prism([[wu-76,wv-4],[wu-80,wv+12],[wu+30,surf(wu+30)+3],[wu+30,surf(wu+30)-4]], -wz, wz, part); if (wing === "duck") prism([[wu-72,wv-14],[wu-88,wv+36],[wu-72,wv+36],[wu+56,surf(wu+56)+2],[wu+56,surf(wu+56)-6]], -wz, wz, part);
    if (wing === "street" || wing === "stock"){ post(-10, wv+34); post(30, wv+34); bl(-74, 46, wv+34, 13); }
    if (wing === "gt" || wing === "twin"){ const h = wing === "gt" ? 70 : 60; post(-10, wv+h); post(32, wv+h); bl(-86, 52, wv+h, 14); if (wing === "twin") bl(-94, -6, wv+h+24, 11); plate([[wu-98,wv+h-24],[wu-98,wv+h+32],[wu-64,wv+h+32],[wu-44,wv+h-16]]); }
    if (wing === "drag"){ plate([[wu-110,wv+88],[wu-30,wv+84],[wu+86,surf(wu+86)-2],[wu-70,wv-4]]); bl(-116, -20, wv+82, 13); } }
  const zE = hw(20)*.6; if (kit.rear === "diffuser"){ prism([[-6,sill+24],[90,sill+4],[90,sill-10],[-12,sill]], -hw(20)*.8, hw(20)*.8, "trim"); } if (kit.rear === "chute"){ box(-34,2,sill+50,sill+96,-24,24,"#c0281e"); } if (kit.rear === "wheelie") both(d => { rod([70,sill+10,d*60],[-46,24,d*60],8,"steel"); A.cyl(-46,20,d*60-6,d*60+6,16,"black"); }); if (kit.rear === "tow") box(-30,4,sill+18,sill+32,zE-8,zE+8,"#e2382c");
  const E = kit.exhaust; if (!s.ev){ const y = sill+4; if (!E) box(-12,30,y-5,y+5,zE,zE+12,"steel"); if (E === "twin") for (const q of [0, 20]) box(-16,30,y-5,y+6,zE+q,zE+q+12,"steel"); if (E === "big") box(-26,40,y-11,y+13,zE,zE+24,"steel"); if (E === "side") both(d => { rod([s0+16,sill-2,d*(hM+4)],[s1-4,sill-2,d*(hM+4)],16,"steel"); rod([s0+34,sill-2,d*(hM+4)],[s0+4,sill-4,d*(hM+16)],16,"steel"); }); if (E === "sky") for (const q of [0, 22]){ rod([20,y,zE+q],[-14,y+14,zE+q],8,"steel"); rod([-14,y+14,zE+q],[-34,y+170+q,zE+q],8,"steel"); } if (E === "stacks"){ const x = s.bed ? s.bed[1]-14 : g ? g.roof[0][0]+20 : 200, yt = g ? surf((g.rs+g.ws)/2) : 260; both(d => rod([x,s.bed ? s.bed[2] : surf(x)-6,d*hw(x)*.72],[x,yt+46,d*hw(x)*.72],18,"steel")); } }
}
