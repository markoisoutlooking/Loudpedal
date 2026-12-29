/* ---- damage you can see -------------------------------------------------
   A car is a solid shape (61d), so a hit really bends it: the points of the
   shape are pushed in where it was hit, and its paint, glass and lamps break.
   hurt = [front, side, rear, roof, lamp]: 0 whole, 1 scraped, 2 dented,
   3 badly bent, 4 wrecked (roof up to 3; lamp adds up 1 = the near headlight
   is smashed, 2 = the far bulb is dead, 4 = the near bulb is dead).
   P3D.of(o, style, colour) works out hurt for a car about to be drawn,
   P3D.bend moves one point, P3D.warp moves a whole shape, P3D.dress paints it. */
const P3D = (() => {
const { T, mix, CH, BLK } = P3, TB = new Float32Array(4096).map((_, i) => P3.hs(i + .5)), hs = n => TB[(n*57.31 + 8192) & 4095], h2 = (i, j) => TB[(i*157 + j*1031 + 81920) & 4095], nz = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x-X, b = y-Y; return (h2(X,Y)*(1-a) + h2(X+1,Y)*a)*(1-b) + (h2(X,Y+1)*(1-a) + h2(X+1,Y+1)*a)*b; },
  sm = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t*t*(3 - 2*t); }, bell = q => Math.exp(-q*q), fold = q => { q = 1 - Math.abs(q) / 1.5; return q > 0 ? q*q*.35 + q*.65 : 0; };
const lv = v => v < 4 ? 0 : v < 14 ? 1 : v < 30 ? 2 : v < 52 ? 3 : 4;
const some = d => [lv(d*.72), lv(d*.36), lv(d*.18), 0, 0];
const zones = (f, s, r, top, lamp) => [lv(f), lv(s), lv(r), top < 5 ? 0 : top < 30 ? 1 : top < 60 ? 2 : 3, +lamp || 0];
/* the hurt of an owned car, by its record in S.carCond */
const bulb = k => { const e = window.REAL && REAL.byName && REAL.byName.electrics; try{ return !!(e && e.dead(k)); }catch(q){ return false; } };
function car(c){ if (!c) return null; const own = c === CARS.now(); const d = +c.damage || 0, s = +c.hurtSide || 0, r = +c.hurtRear || 0; return zones(Math.max(0, d - s - r), s, r, +c.hurtRoof || 0, (c.headlightOut ? 1 : 0) + (own && bulb("lampL") ? 2 : 0) + (own && bulb("lampR") ? 4 : 0)).concat(window.BURN && own ? BURN.level(c.burnt) : (+c.burnt || 0) > 74 ? 3 : (+c.burnt || 0) > 33 ? 2 : (+c.burnt || 0) > 7 ? 1 : 0); }
/* which headlights of the player's car give no light: [near, far] */
function dark(h){ return h ? [h[0] > 2 || !!(h[4] & 5), h[0] > 3 || !!(h[4] & 2)] : [false, false]; }
function of(o, style, color){
  let h = o.hurt; const d = o.damage;
  if (!h){ if (d === undefined) return null; const b = typeof BODIES !== "undefined" && typeof CARS !== "undefined" && BODIES[S.bodyIdx];
    h = b && b.style === style && S.look && S.look.paint === color && Math.abs(d - S.damage) < .01 ? car(CARS.now()) : d > 3 ? some(d) : null; }
  return h && (h[0] || h[1] || h[2] || h[3] || h[4] || h[5]) ? h : null;
}
const code = h => h ? (h[5] || 0)*1e5 + h[0]*1e4 + h[1]*1e3 + h[2]*100 + h[3]*10 + h[4] : 0;
const CRUSH = [0, 7, 30, 66, 112], REACH = [0, 60, 135, 215, 290], TENT = [0, 0, 12, 40, 62], DROP = [0, 1, 7, 18, 34], DEEP = [0, 5, 17, 36, 60], RX = [0, 46, 84, 128, 176], CAVE = [0, 16, 38, 62], FOLD = [0, .16, .52, .86], SOLID = { body:1, front:1, rear:1, cab:1, tyre:1, under:1, pipe:1, pipeEnd:1 };
const mid = s => (s.ax[0] + s.ax[1]) / 2;
/* the two places a side gets hit: the doors, and the panel behind them */
const spots = (s, n) => [[mid(s) - 30, .52, RX[n], 1], [s.ax[0] + 130, .66, RX[n]*.7, n > 2 ? .8 : 0], [s.ax[1] - 120, .60, RX[n]*.6, n > 3 ? .7 : 0]];
function dent(s, n, x, y){ let q = 0; const h = T(s,"sh",x) - s.sill; for (const [cx, cy, r, a] of spots(s, n)) if (a) q = Math.max(q, a * bell(Math.hypot((x - cx) / r, (y - s.sill - h*cy) / (h*.62)))); return q; }
const hang = (n, z, hw, y) => n < 3 ? (n === 2 ? 7 * sm((z + hw) / (2*hw)) : 0) : Math.max(0, y - 16) * .86 * Math.pow(sm((z + hw) / (2*hw)), 1.3);
function bend(s, h, x, y, z, part){
  if (part === "tyre") return [x, y, z]; let X = x, Y = y, Q = z; const hw = T(s,"hw",x) || 1, near = .76 + .24 * Math.tanh(z / 50), sh = T(s,"sh",x), up = y > sh - 5, own = SOLID[part];
  for (const e of [1, 0]){ const n = h[e ? 0 : 2]; if (!n) continue; const u0 = e ? x : 1000 - x, a = 1000 - REACH[n], u = sm((u0 - a) / (1000 - a)); if (u0 < a) continue; const d = e ? 1 : -1;
    X -= d * CRUSH[n] * u * near * (1 + .5 * (nz(y/38 + 7*e, z/44) - .5)); Y -= DROP[n] * u * near;
    if (up || y > s.sill + 70) Q += (nz(x/60, 3 + e) - .5) * 10 * n * u;
    if (!own && u0 > 918 && y < s.sill + 84){ Y -= hang(n, z, hw, y); if (n > 2) X += d * 10 * sm((z + hw) / (2*hw)); }
    /* the hood or the trunk lid folds up like a tent */
    if (up && part !== "cab" && y < sh + 60){ const c = e ? s.cowl : s.deck > 0 ? 1000 - s.deck : 0, m = c ? (c + 1000) / 2 : 960, w = c ? Math.max(38, (1000 - c) * .34) : 24, k = c ? 1 : .35; Y += TENT[n] * k * fold((u0 - m) / w) * (1 - .4 * Math.min(1, z*z/(hw*hw))) * (.86 + .28*nz(z/40, 5)); } }
  if (h[1] && Math.abs(z) > hw*.5 && part !== "under"){ const n = h[1], far = z < 0, q = part === "cab" ? .45 * bell((x - mid(s) + 30) / RX[n]) * (n > 2 ? 1 : 0) : dent(s, n, x, Math.min(y, sh)); Q -= Math.sign(z) * DEEP[n] * q * (far ? .55 : 1); }
  /* an open car has no roof to press in: the windshield frame takes it. It folds back over the dash, more on the side it came down on */
  if (h[3] && s.open && s.cab && part === "cab"){ const g = s.cab.roof, bx = g[g.length-1][0] - 24, by = s.cab.belt, k = sm((y - by) / 26), a = FOLD[h[3]] * k * (z > 0 ? 1 : .72) * (.92 + .22*nz(z/34, 4)), dx = x - bx, dy = Math.max(0, y - by); X = X - x + bx + dx * Math.cos(a) - dy * Math.sin(a); Y += Math.max(6, dy * Math.cos(a) * (1 - .05*h[3]) + dx * Math.sin(a) * .5) - dy; Q -= 5 * h[3] * k * (nz(y/20, 6) - .3); }
  else if (h[3] && s.cab && y > s.cab.belt && part !== "body"){ const top = P3.surf(s, mid(s) - 60), t = Math.min(1.1, (y - s.cab.belt) / Math.max(30, top - s.cab.belt)), side = z > 0 ? 1 : .55; Y -= CAVE[h[3]] * t * side * (.78 + .44*nz(x/70, 9)); Q -= CAVE[h[3]] * .30 * t; }
  if (!own && x < 230 && y > P3.surf(s, x) + 14 && (h[2] > 2 || h[3] > 1)){ Y -= 10 + 24 * z / hw; X -= 8 * z / hw; }      /* the wing hangs on one leg */
  return [X, Math.max(3, Y), Q];
}
const gone = (s, h, kit, t) => { if (SOLID[t[6]]) return false; const a = t[0], b = t[1], c = t[2], x = (a[0]+b[0]+c[0])/3, y = (a[1]+b[1]+c[1])/3; return h[0] > 3 && x > 915 && y < s.sill + 78 || h[2] > 3 && x < 85 && y < s.sill + 78 || h[3] > 1 && kit && kit.roof && y > P3.surf(s, x) + 1 && x > 180 && x < 660; };
const KEEP = new Map();
function warp(M, s, h, key, kit){
  const k = key + "|" + h.join(""); let r = KEEP.get(k); if (r) return r; const n = M.length, P = new Float32Array(n*9), G = new Float32Array(n*3), memo = new Map();
  const nor = (a, b, c) => { const e = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], f = [c[0]-a[0], c[1]-a[1], c[2]-a[2]], v = [e[1]*f[2]-e[2]*f[1], e[2]*f[0]-e[0]*f[2], e[0]*f[1]-e[1]*f[0]], l = Math.hypot(...v) || 1; return [v[0]/l, v[1]/l, v[2]/l]; };
  for (let i = 0; i < n; i++){ const t = M[i], out = gone(s, h, kit, t), v = [0,1,2].map(j => { const p = t[j]; if (out) return [0, 0, 0]; let q = memo.get(p); if (!q || q[3] !== t[6]){ q = bend(s, h, p[0], p[1], p[2], t[6]); q[3] = t[6]; memo.set(p, q); } return q; });
    for (let j = 0; j < 3; j++) for (let q = 0; q < 3; q++) P[i*9 + j*3 + q] = v[j][q]; if (out) continue;
    const a = nor(t[0], t[1], t[2]), b = nor(v[0], v[1], v[2]), sg = a[0]*t[3][0] + a[1]*t[3][1] + a[2]*t[3][2] < 0 ? -1 : 1; for (let q = 0; q < 3; q++) G[i*3+q] = (b[q] - a[q]) * sg; }
  r = { P, G }; if (KEEP.size > 10) KEEP.delete(KEEP.keys().next().value); KEEP.set(k, r); return r;
}
/* sharp folds in the metal: every little plate has its own tilt, with a crease between two of them */
function folds(u, v, w){ const i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, id = 0; for (let p = i-1; p <= i+1; p++) for (let q = j-1; q <= j+1; q++){ const e = p + .12 + .76*h2(p + w, q) - u, f = q + .12 + .76*h2(p + w, q + 71) - v, d = Math.sqrt(e*e + f*f); if (d < a){ b = a; a = d; id = h2(p + w, q + 143); } else if (d < b) b = d; } return [id*2 - 1, b - a]; }
/* cracks round the spot that was hit: 0 none, 1 a crack, 2 a loose piece */
function crack(a, b, R, ln, seed){ const r = Math.hypot(a, b); if (r > R) return 0; const n = 11, g = (Math.atan2(b, a) / 6.2832 + 1) * n + seed, i = Math.floor(g), f = Math.abs(g - i - .5 - (hs(i + seed)-.5)*.6) * 6.2832 / n * r; if (f < ln*.62) return 1; const ring = R * (.16 + .20*Math.floor(r / (R*.22))) + (hs(i*3 + seed)-.5)*R*.09; return Math.abs(r - ring) < ln*.6 && hs(i*7 + Math.floor(r / (R*.22)) + seed) > .3 ? 1 : 0; }
/* where the fire was: f = [1 sooty, 2 blistered, 3 burnt out, 4 to 6 the same at the back, 7 to 9 along the floor (battery)]. Paint goes black from the top of the engine down, bubbles and turns to ash and rust */
function burnt(s, f, c, part, p, N, pane){
  const floor = f > 6, back = f > 3 && !floor, n = (f - 1) % 3 + 1, x = p[0], y = p[1], z = p[2], edge = back ? (s.deck > 0 ? Math.max(s.deck, 190) : 260) : s.cowl || 700, hw = T(s, "hw", x) || 1, top = N[1] > .5, sh = T(s, "sh", x), h0 = (y - s.sill) / Math.max(40, sh - s.sill), h = floor ? -h0 * .4 : h0, u = floor ? 1.25 - h0 * .95 : back ? (edge + 70 - x) / 190 : (x - edge + 70) / 190;
  if (part === "tyre" || part === "under") return n > 2 && u > .2 ? mix(c, BLK[7], .5) : c;
  const wild = nz(x/46 + 3, y/34 + z/60) * .55 + nz(x/13, y/9 + z/15) * .25, a = sm(u * .9 + (n - 1) * .16 + h * .30 - wild * .95 + (top ? .22 : 0) - .12) * [0, .62, .90, 1][n]; if (a < .03) return c;
  if (n > 2 && !floor && top && part !== "cab" && Math.abs(z) < hw * .86 && (back ? x < edge - 14 : x > edge + 16)){ const q = nz(z/11, x/8); return q > .78 ? CH[3] : q > .62 ? [92, 58, 40] : q > .34 ? BLK[5] : BLK[7]; }      /* the hood is gone: a black engine */
  c = mix(c, pane ? [16, 14, 14] : [21, 18, 17], a * (pane ? .72 : .94));
  if (n > 1 && a > .45 && !pane){ const q = nz(x/9 + 7, y/6 + z/8); if (q > .80) c = mix(c, [118, 108, 98], .55); else if (q > .70) c = mix(c, [104, 58, 34], .60); else if (q < .16) c = mix(c, [6, 6, 8], .7); }
  return c;
}
const DARK = BLK[6], METAL = [CH[2], CH[3], CH[4]], tail = c => c && c[0] > 110 && c[1] < 90 && c[2] < 90;
/* skin = the painter of the whole car, isPane = did it just paint glass */
function dress(s, h, px, skin, isPane, kit){
  const ln = px*.55, g = s.cab, B = s.beam, tY = (s.tail.y0 + s.tail.y1) / 2, F = h[0], D = h[1], R = h[2], C = h[3], cell = 40, M = mid(s), sy0 = T(s,"sh",M);
  const roofTop = g ? P3.surf(s, M - 60) : 0;
  if (h[5]){ const s0 = skin; skin = (part, p, N) => { const c = s0(part, p, N); return c && burnt(s, h[5], c, part, p, N, isPane()); }; }
  return (part, p, N, G) => {
    let c = skin(part, p, N); if (!c || part === "tyre" || part === "under") return c; const pane = isPane(), x = p[0], y = p[1], z = p[2], az = Math.abs(z), hw = T(s,"hw",x), near = z > 0;
    if (pane && g){
      const ws = x > g.ws - 2 && (N[1] > .66 && N[0] > .1 || N[0] > .5), rs = !ws && x < g.rs + 2 && N[0] < -.35, n = ws ? Math.max(F - 1, C) : rs ? Math.max(R - 1, C - 1) : near ? Math.max(D - 1, C) : 0; if (n < 2 && !(ws && C)) return c;
      const hh = roofTop - g.belt, y0 = g.belt + hh*(ws ? .55 : .5), a = ws || rs ? z - (ws ? 40 : -20) : x - (x < M - 60 ? s.ax[0] + 70 : M + 40), b = (y - y0) * (ws ? 1.9 : 1), big = hh * (n > 2 ? 2.4 : 1.5), r = Math.hypot(a, b);
      if (s.open && ws && C > 1){ const q = nz(z/13 + 4, y/11), low = (y - g.belt) / hh; return q > .70 - (low < .22 || low > .86 ? .22 : 0) - (3 - C) * .10 ? mix(c, [206,220,228], q > .8 ? .55 : .22) : crack(a, b, big, px, 3) ? mix(c, [226,238,244], .6) : BLK[7]; }      /* its glass is out, with a few teeth left in the frame */
      if (n > 2 && !ws && r < hh * (.62 + .5*nz(Math.atan2(b, a)*2.2 + 9, 3))) return y < g.belt + hh*.34 && nz(x/16, z/16) > .5 ? BLK[4] : BLK[7];      /* no glass left: the dark cabin */
      const k = crack(a, b, big, px, ws ? 3 : 8); return k ? mix(c, [226,238,244], .78) : r < hh*.16 ? mix(c, [214,228,236], .62) : mix(c, [190,206,214], .10 + .10*nz(x/9 + z/9, y/9)); }
    /* how badly this spot was hit */
    const u1 = F ? sm((x - 1000 + REACH[F]) / REACH[F]) * (near ? 1 : .72) * F/4 : 0, u2 = R ? sm((REACH[R] - x) / REACH[R]) * (near ? 1 : .72) * R/4 : 0, top = N[1] > .55, sd = D && az > hw*.5 && !top ? dent(s, D, x, Math.min(y, T(s,"sh",x))) * (near ? 1 : .6) * D/4 : 0, rf = C && part === "cab" && y > g.belt + 20 ? C/3 * (near ? 1 : .6) : 0, own = part === "body" || part === "cab" || part === "front" || part === "rear" || (u1 > u2 ? x > 940 : x < 60) && y < s.sill + 90, w = own ? Math.max(u1, u2, sd, rf*.6) : 0;
    /* lamps */
    if (B && x > B[0] - 74 && Math.abs(y - B[1]) < 30 && Math.abs(az - Math.abs(B[2])) < 62 && (part === "front" || x > 900 || part === "body") && c[0] + c[1] + c[2] > 330 && Math.abs(c[0] - c[2]) < 60){
      const out = near ? F > 2 || h[4] & 1 : F > 3; if (out){ const q = nz(z/9 + x/9, y/8); return q > .74 ? CH[1] : q > .60 ? CH[4] : q < .22 ? BLK[4] : DARK; } if (F === 2 && near && crack(az - Math.abs(B[2]) + (x - B[0]), y - B[1], 60, px, 5)) return BLK[4]; }
    if (R > 2 && x < 90 && tail(c) && (near || R > 3)){ const q = nz(z/8 + x/8, y/8); return q > .66 ? c : q > .5 ? CH[3] : DARK; }
    if (part === "front" || part === "body"){
      if (F > 2 && top && x > 1000 - 22 - F*6 && az < hw*.84) return nz(z/12, x/9) > .66 ? CH[4] : BLK[7];      /* the hood is pushed back: you look in at the engine */
      if (F > 1 && top && s.cowl && x > s.cowl + 6 && Math.abs(az - hw*.72) < ln*(F > 2 ? 2.6 : 1.5)) return BLK[7];
      if (F > 3 && part === "front" && y < s.sill + 74) return y > s.sill + 44 && y < s.sill + 56 ? CH[4] : nz(z/16, y/12) > .70 ? BLK[3] : BLK[7]; }
    if (R > 3 && part === "rear" && y < s.sill + 74) return y > s.sill + 44 && y < s.sill + 56 ? CH[4] : nz(z/16, y/12) > .70 ? BLK[3] : BLK[7];
    if (G){ const l = G[0]*.22 + G[1]*.74 + G[2]*.52; if (l > .03) c = mix(c, [255,252,244], Math.min(.42, l*.62)); else if (l < -.03) c = mix(c, [8,9,16], Math.min(.62, -l*.95)); }
    if (w > .10){ const a = top ? z : part === "front" || part === "rear" ? z : x, b = top ? x : y, size = part === "cab" ? 74 : cell + 16 - 16*w, [t, e] = folds(a/size, b/(size*(top ? 1.25 : .8)), top ? 40 : part === "cab" ? 80 : 0), k = Math.min(1.25, w*(sd === w ? 2 : 1.25));
      c = t > 0 ? mix(c, [255,250,240], t*.26*k) : mix(c, [7,8,15], -t*.46*k); if (w > .24 && e*size < px*.95) c = t > .1 ? mix(c, [6,7,13], .62) : mix(c, [240,242,246], .30);
      const m = nz(a/27 + 5, b/13) + (nz(a/7, b/5) - .5)*.30; if (m > 1.14 - w*.40 && part !== "cab") c = mix(c, METAL[m*31 & 1 ? 1 : t > 0 ? 0 : 2], .82); }
    /* upside down on the road without a roof: the top edges, the trunk lid and the hood are ground down to metal */
    if (C && s.open && (part === "body" || part === "cab" && !pane || part === "rear") && y > T(s,"sh",x) - 16 - 8*C){ const q = nz(x/46, z/9) * .7 + nz(x/11, z/4 + y/5) * .45, edge = az > hw*.62 ? .16 : 0; if (q + edge > .92 - C*.13) return mix(c, q > .62 ? METAL[(x + z) & 1 ? 0 : 1] : [24,26,32], .74); }
    /* long scrapes along the side, and rubbed corners */
    if (D && !top && az > hw*.5 && part !== "cab"){ for (let i = 0; i < 2 + D*2; i++){ const yy = s.sill + (T(s,"sh",x) - s.sill) * (.24 + .56*hs(i*4.7 + 1)) + 5*Math.sin(x/90 + i*2), a0 = M - 60 - RX[D]*(.7 + hs(i*9)*.9), a1 = M + RX[D]*(.5 + hs(i*5 + 2)*1.1); if (x > a0 && x < a1 && Math.abs(y - yy) < px*.56 && nz(x/20, i*8.3) > .30) return mix(c, i & 1 ? [222,226,230] : [26,28,34], .72); } }
    if (F && x > 975 - F*8 || R && x < 25 + R*8){ const m = nz(z/13 + x/7, y/6); if (m > .82 - (x > 500 ? F : R)*.03) c = mix(c, m > .90 ? CH[2] : CH[4], .6); }
    return c; };
}
/* how a car of the player's really is right now, to add to what pxCar is given; nothing for a car that is not theirs */
function real(i){ const me = i === S.bodyIdx, c = me ? CARS.now() : S.ownedBodies && S.ownedBodies[i] && (S.carCond && S.carCond[i] || {}); if (!c || me && !(S.ownedBodies && S.ownedBodies[i])) return {}; return { dirt:S.carDirt && +S.carDirt[i] || 0, damage:+c.damage || 0, hurt:car(c), flat:c.flatTire ? { at:c.blownWheel || "f", wear:+c.rimWear || 0 } : null }; }
return { of, code, car, real, dark, mine:() => dark(car(CARS.now())), screen:() => { const h = car(CARS.now()); return !!h && (h[0] > 2 || h[3] > 0); },      /* is the windshield of your car cracked */
   some, zones, bend, warp, dress, clear:() => KEEP.clear() };
})();
