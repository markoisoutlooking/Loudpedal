/* ---- pieces that come off in a crash (61o throws them) -----------------
   Real parts with an outline: a torn fairing, a mirror on its stalk, a bent lever, half a bumper with the hole of
   the fog lamp in it. Each is a few flat shapes in metres, x along the part, y up, filled dot by dot like the rest
   of the picture. No end of a long one goes into the road: near the ground it comes down flat.
   They tumble two ways: round in the picture (rot) and over their long side (tw), so you see them
   face on, edge on and from behind. On the road they lie flat, seen at a slant.
     smPieces.pick(kind, end)   a name: kind "bike" or "car", end 0 nose 1 side 2 tail 3 roof, big or not
     smPieces.draw(c, p, x, y, ppm, D, light)   p: { shape, rot, tw, flat, col } */
const smPieces = (() => {
  /* c the paint, C lit, d in shadow, k black plastic, K lit, g gray, s steel, S lit steel, l lamp glass, r red glass, a amber, m mirror glass, w tinted screen */
  const arc = (r, a0, a1, w, n) => { const o = []; for (let i = 0; i <= n; i++){ const a = a0 + (a1 - a0) * i / n; o.push(Math.cos(a) * r, Math.sin(a) * r - r * .6); } for (let i = n; i >= 0; i--){ const a = a0 + (a1 - a0) * i / n, q = r - w * (i % 2 ? 1 : .72); o.push(Math.cos(a) * q, Math.sin(a) * q - r * .6); } return o; };
  const T = {
    fairing:[["c", [-.27,.03,-.20,.13,-.04,.18,.13,.15,.27,.03,.22,-.03,.12,-.05,.09,-.13,.01,-.08,-.06,-.15,-.12,-.07,-.20,-.09]], ["C", [-.20,.13,-.04,.18,.13,.15,.27,.03,.22,.04,.11,.11,-.04,.14,-.19,.09]], ["d", [-.20,-.09,-.12,-.07,-.06,-.15,.01,-.08,.09,-.13,.12,-.05,.02,-.03,-.10,-.02,-.20,-.04]], ["k", [-.02,.05,.10,.04,.08,.075,-.01,.085]]],
    cowl:   [["c", [-.17,-.09,-.15,.06,-.04,.13,.10,.10,.18,-.02,.10,-.03,.06,-.10,-.03,-.05]], ["C", [-.15,.06,-.04,.13,.10,.10,.18,-.02,.13,.03,.07,.07,-.04,.09,-.13,.04]], ["l", [-.06,.00,.06,.03,.04,-.03,-.03,-.035]]],
    screen: [["w", [-.18,-.07,-.12,.07,.02,.12,.16,.06,.08,.02,.10,-.06,-.02,-.02,-.07,-.09]], ["S", [-.12,.07,.02,.12,.03,.10,-.10,.045]]],
    fender: [["k", arc(.24, .35, 2.5, .07, 8)], ["c", arc(.24, .55, 2.3, .035, 7)]],
    lever:  [["s", [-.10,.012,-.04,.02,.03,.012,.08,-.012,.11,-.045,.095,-.055,.065,-.03,.02,-.008,-.04,-.002,-.10,-.012]], ["k", [-.13,.03,-.08,.03,-.08,-.025,-.13,-.02]]],
    stalk:  [["k", [-.10,.04,-.05,.065,.05,.06,.09,.03,.08,-.02,.02,-.04,-.07,-.035,-.11,.00]], ["K", [-.05,.065,.05,.06,.06,.045,-.05,.048]], ["k", [.00,-.03,.03,-.03,.02,-.14,-.01,-.14]], ["m", [-.08,.035,-.04,.045,.04,.04,.065,.02,.05,-.01,-.05,-.015]]],
    fork:   [["s", [-.27,.022,.10,.022,.10,-.022,-.27,-.022]], ["S", [-.27,.022,.10,.022,.10,.008,-.27,.008]], ["k", [.08,.034,.27,.034,.29,.00,.27,-.034,.08,-.034]], ["K", [.08,.034,.27,.034,.27,.020,.08,.020]]],
    lamp:   [["k", [-.11,-.05,-.12,.03,-.05,.07,.06,.06,.12,.00,.07,-.06]], ["l", [-.09,-.03,-.09,.03,-.04,.05,.00,.01,.03,.045,.09,.00,.05,-.04]], ["S", [-.09,.03,-.04,.05,-.03,.035,-.08,.015]]],
    tail:   [["k", [-.12,-.05,-.12,.05,.10,.06,.13,-.02,.05,-.05]], ["r", [-.10,-.03,-.10,.035,.02,.045,-.01,.00,.03,-.03]], ["a", [.03,.045,.09,.045,.11,-.01,.05,-.03,.02,.00]]],
    pipe:   [["s", [-.24,.045,.16,.05,.22,.03,.22,-.03,.16,-.05,-.24,-.045]], ["S", [-.24,.045,.16,.05,.16,.02,-.24,.02]], ["k", [.17,.04,.23,.028,.23,-.028,.17,-.04]], ["g", [-.06,.05,-.02,.05,-.02,-.05,-.06,-.05]]],
    mirror: [["c", [-.12,-.03,-.11,.06,-.04,.095,.07,.085,.12,.03,.11,-.05,.02,-.065]], ["C", [-.11,.06,-.04,.095,.07,.085,.10,.055,-.03,.065,-.10,.04]], ["k", [-.12,-.03,.02,-.065,.11,-.05,.17,-.10,.12,-.11,.03,-.09,-.09,-.055]], ["m", [-.09,-.015,-.08,.03,.05,.035,.08,-.03]]],
    corner: [["c", [-.33,.10,-.10,.13,.12,.10,.25,.02,.30,-.10,.23,-.13,.14,-.08,.02,-.14,-.12,-.13,-.20,-.05,-.27,-.09,-.35,-.02]], ["C", [-.33,.10,-.10,.13,.12,.10,.25,.02,.21,.01,.10,.065,-.10,.09,-.33,.065]], ["k", [-.14,.00,.04,.01,.06,-.09,-.10,-.10]], ["l", [-.05,-.02,.02,-.02,.02,-.07,-.05,-.07]], ["d", [-.12,-.13,.02,-.14,.14,-.08,.23,-.13,.22,-.10,.13,-.06,.02,-.115,-.12,-.105]]],
    bumper: [["c", [-.72,-.06,-.70,.05,-.52,.11,-.20,.12,.22,.10,.50,.13,.68,.04,.72,-.08,.60,-.09,.50,-.03,.30,-.12,.02,-.08,-.24,-.13,-.48,-.06,-.62,-.12]], ["C", [-.70,.05,-.52,.11,-.20,.12,.22,.10,.50,.13,.68,.04,.64,.02,.49,.09,.22,.065,-.20,.085,-.52,.075,-.68,.02]], ["k", [-.36,.03,.02,.02,.30,.04,.28,-.06,.02,-.045,-.30,-.06]], ["g", [-.32,.00,.27,.005,.27,-.012,-.32,-.015]], ["k", [.47,.03,.58,.02,.57,-.05,.48,-.04]], ["k", [-.60,.01,-.49,.02,-.48,-.05,-.58,-.06]]],
    trim:   [["k", [-.36,.03,-.12,.035,.10,.01,.34,-.05,.35,-.075,.10,-.02,-.12,.005,-.36,.00]], ["S", [-.36,.03,-.12,.035,.10,.01,.10,.000,-.12,.022,-.36,.018]]],
    grille: [["k", [-.26,-.06,-.27,.05,-.12,.08,.16,.07,.25,.00,.20,-.05,.08,-.03,-.04,-.08]], ["g", [-.24,.045,-.12,.06,.16,.05,.20,.035,-.12,.040,-.24,.025]], ["g", [-.24,.01,.21,.005,.20,-.012,-.24,-.008]], ["g", [-.23,-.03,-.06,-.045,-.05,-.06,-.23,-.048]]],
    liner:  [["k", arc(.34, .5, 2.3, .11, 9)], ["K", arc(.34, .5, 2.3, .03, 9)]],
    shard:  [["c", [-.11,-.03,-.05,.06,.06,.05,.12,-.02,.03,-.02,.00,-.07]], ["C", [-.05,.06,.06,.05,.12,-.02,.05,.02,-.05,.035]]],
    glass:  [["m", [-.13,-.05,-.08,.06,.05,.08,.13,-.01,.04,-.03,.00,-.08]], ["S", [-.08,.06,.05,.08,.06,.06,-.07,.04]]] };
  const SETS = { bike:[["cowl","screen","lamp","stalk","lever","shard"], ["fairing","lever","shard","stalk"], ["tail","shard","cowl"], ["screen","stalk","shard"]], car:[["lamp","grille","shard","liner","shard","glass"], ["mirror","trim","shard","glass"], ["tail","shard","shard","liner"], ["glass","mirror","shard"]] };
  const BIG = { bike:[["fairing","fork","fender"], ["fairing","pipe"], ["pipe","tail"], ["fairing"]], car:[["bumper","corner"], ["mirror","trim"], ["bumper","corner"], ["trim","glass"]] };
  const LONG = {}; for (const k in T) LONG[k] = Math.max(...T[k].map(q => Math.max(...q[1].filter((v, i) => !(i & 1)).map(Math.abs))));
  const pick = (kind, end, big, last) => { const l = (big ? BIG : SETS)[kind][end]; let n = l[Math.floor(Math.random() * l.length)]; if (n === last) n = l[(l.indexOf(n) + 1) % l.length]; return n; };
  const RGB = c => { const m = /^#(..)(..)(..)/.exec(c); return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [138, 147, 158]; }, HUE = new Map();
  function tone(k, col, dark){ const id = k + col + dark; let v = HUE.get(id); if (v) return v; const f = { k:"#1c1f26", K:"#3d434e", g:"#59616d", s:"#8f98a4", S:"#dfe6ee", l:"#cfe4ee", r:"#b3231c", a:"#e08a1e", m:"#6f8797", w:"#33424f" }[k], q = RGB(f || col), g = (k === "C" ? 1.28 : k === "d" ? .62 : 1) * (dark ? .55 : 1), b = k === "C" ? 14 : 0; v = "rgb(" + q.map(n => Math.max(0, Math.min(255, Math.round(n * g + b)))).join() + ")"; if (HUE.size > 400) HUE.clear(); HUE.set(id, v); return v; }
  /* fill an outline row by row, in whole dots */
  function fill(c, P, col, D){ let y0 = 1e9, y1 = -1e9; for (let i = 1; i < P.length; i += 2){ y0 = Math.min(y0, P[i]); y1 = Math.max(y1, P[i]); } c.fillStyle = col; let any = 0; for (let y = Math.floor(y0 / D) * D; y <= y1; y += D){ const m = y + D / 2, X = []; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2){ const a = P[i + 1], b = P[j + 1]; if (a > m !== b > m) X.push(P[i] + (m - a) / (b - a) * (P[j] - P[i])); } X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2){ const a = Math.round(X[i] / D) * D, b = Math.max(a + D, Math.round(X[i + 1] / D) * D); c.fillRect(a, y, b - a, D); any = 1; } } return any; }
  function draw(c, p, x, y, ppm, D){
    const t = T[p.shape], s = ppm * (p.size || 1), lim = Math.min(1, ((p.h || 0) + .04) / (LONG[p.shape] * (p.size || 1))), sa = p.flat ? Math.sin(p.rot) : clamp(Math.sin(p.rot), -lim, lim), ca = Math.sqrt(1 - sa * sa) * (Math.cos(p.rot) < 0 ? -1 : 1), f = p.flat ? 1 : Math.cos(p.tw || 0), fy = Math.abs(f) < .16 ? .16 : f, sq = p.flat ? .42 : 1, back = !p.flat && f < 0, at = o => { const P = []; for (let i = 0; i < o.length; i += 2){ const u = o[i] * s, v = -o[i + 1] * s * fy; P.push(x + u * ca - v * sa, y + (u * sa + v * ca) * sq); } return P; };
    const base = at(t[0][1]), low = p.flat ? 1 : 0; if (low) fill(c, base.map((v, i) => i & 1 ? v + D : v + D), "rgba(8,9,13,.45)", D);
    for (const [ox, oy] of [[-D, 0], [D, 0], [0, -D], [0, D]]) fill(c, base.map((v, i) => v + (i & 1 ? oy : ox)), "#0d0f14", D);      /* the dark line round it, like the cars have */
    for (const [k, o] of back ? t.slice(0, 1) : t) fill(c, at(o), back ? tone(t[0][0] === "c" ? "K" : "k", p.col, 0) : tone(k, p.col, Math.abs(f) < .35 && !p.flat), D); }
  return { T, LONG, pick, draw };
})();
