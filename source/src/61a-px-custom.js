/* ---- custom looks: finishes, wraps, stripes, bolt-on parts --
   Called by the car renderer in 61. `a.kit` is the flat list of what is
   fitted (see 52-looks.js for the catalogue); anything unset is stock.
   Units are car units: 1000 = car length, y up from the road, nose right.
   Everything hangs on the anchors in a.at, never on fixed heights.      */
Object.assign(PX_RIMS, {
  steel:{ n:8, duty:.62, rr:.68, holes:1 }, star:{ n:6, duty:.34, rr:.80 }, mesh:{ n:9, duty:.56, rr:.80, twin:1 },
  ten:{ n:10, duty:.44, rr:.80 }, blade:{ n:5, duty:.60, rr:.82, bend:.95 }, tri:{ n:3, duty:.56, rr:.80 },
  aero:{ n:4, duty:.84, rr:.84 }, moon:{ n:3, duty:1.4, rr:.74 }, wire:{ n:14, duty:.36, rr:.76 }, bead:{ n:8, duty:.58, rr:.60, knob:1 },
  fan:{ n:11, duty:.52, rr:.82, bend:.62 }, spider:{ n:10, duty:.66, rr:.83, twin:1 }, cup:{ n:5, duty:.74, rr:.81, bend:.28 }, dish4:{ n:4, duty:.66, rr:.74, dish:1 },
  swirl:{ n:7, duty:.50, rr:.83, bend:1.5 }, razor:{ n:5, duty:.30, rr:.85, bend:.42 }, split6:{ n:6, duty:.78, rr:.82, twin:1 }, turbofan:{ n:18, duty:.80, rr:.86, bend:.34 }, crown:{ n:8, duty:.40, rr:.80, dish:1 }, bigfour:{ n:4, duty:.46, rr:.84, bend:-.35 }
});
const PX_KIT_KEYS = ["stripe","stripeCol","wrap","wrapCol","wrapCol2","number","plate","numCol","roofCol","trim","trimCol","hood","roof","wing","front","skirt","rear","exhaust","fender","lowCol","stk"];
function pxKitKey(kit){ let s = ""; for (const k of PX_KIT_KEYS) s += (kit[k] || "") + ","; return s; }

/* the 8 paint tones for any colour, shaded the way the body is */
function pxKitTones(hex, soft){
  const n0 = pxRGB(hex), lum = (n0[0] * .3 + n0[1] * .59 + n0[2] * .11) / 255;
  return (lum > .75 ? [.7, .45, .2, 0, -.10, -.22, -.36, -.6] : [.55, .30, .12, 0, -.16, -.34, -.52, -.68]).map(f => {
    f *= soft; const n = pxRGB(pxShade(hex, f)), t = f < 0 ? -f * .22 : f * .16, to = f < 0 ? [22, 26, 74] : [255, 246, 222];
    return n.map((c, z) => Math.round(c + (to[z] - c) * t)); });
}
function pxHsl(h, s, l){
  h = ((h % 360) + 360) % 360 / 360; const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return [h + 1/3, h, h - 1/3].map(t => { t = (t + 1) % 1; return Math.round(255 * (t < 1/6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2/3 ? p + (q - p) * (2/3 - t) * 6 : p)); });
}
function pxToHsl(c){
  const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 2;
  if (!d) return [0, 0, l];
  const h = hi === r ? (g - b) / d + (g < b ? 6 : 0) : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
}
const PX_NUM = ["111101101101111","010110010010111","111001111100111","111001111001111","101101111001001","111100111001111","111100111101111","111001010010010","111101111101111","111101111001111"];

function pxKitPaint(a){
  const { M, o, kit, k, P, sh, each, put, body, at } = a, fin = o.finish || "gloss";
  const soft = fin === "matte" ? .5 : fin === "satin" || fin === "faded" ? .75 : fin === "pearl" ? 1.12 : 1;
  const sill = at.sill, toneOf = (i, u, v) => { if (a.tone) return a.tone[i];
    const s = sh(u), t = (s - v) / (s - sill), px = 1 / ((s - sill) * k); if (t < 0) return v > s + 60 ? 2 : 1; if (t < px) return 0;
    return t < .13 ? 2 : t < .40 ? 3 : t < .50 ? 4 : t < .66 ? 6 : t < .84 ? 5 : 6; };
  const noise = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, h = (p, q) => pxHash(p * 7.13 + q * 31.7), sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (h(X, Y) * (1 - sx) + h(X + 1, Y) * sx) * (1 - sy) + (h(X, Y + 1) * (1 - sx) + h(X + 1, Y + 1) * sx) * sy; };

  /* finishes the plain painter does not know */
  if (fin === "chrome"){ const R = [[255,255,255],[232,240,248],[176,198,220],[206,218,230],[96,112,132],[44,52,66],[150,160,172],[34,40,50]];
    each(body, (i, u, v) => { const t = toneOf(i, u, v), b = P[3]; put(i, R[t].map((c, z) => Math.round(c * (.62 + .38 * b[z] / 255 * 1.25)))); }); }
  else if (fin === "candy"){ const [h, s, l] = pxToHsl(P[3]), R = [.86, .66, .52, .42, .32, .20, .13, .08];
    each(body, (i, u, v) => { const t = toneOf(i, u, v); put(i, pxHsl(h + (t > 4 ? -8 : 0), Math.min(1, s * 1.15 + .06), clamp(R[t] * (.55 + l), .04, .95))); }); }
  else if (fin === "shift"){ const [h, s, l] = pxToHsl(P[3]), R = [.34, .20, .09, 0, -.07, -.16, -.24, -.32];
    each(body, (i, u, v) => { const t = toneOf(i, u, v), w = Math.sin(u / 260 + (sh(u) - v) / 120); put(i, pxHsl(h + 62 * w, Math.max(.55, s), clamp(l + R[t], .05, .94))); }); }
  else if (fin === "pearl") each(body, (i, u, v) => { const t = toneOf(i, u, v); if (t < 4){ const w = .5 + .5 * Math.sin(u / 120 + v / 60); put(i, pxHsl(200 + 130 * w, .75, .80), t < 2 ? .30 : .15); } });
  if (fin === "flake" || fin === "metallic") each(body, (i, u, v) => { const h = pxHash(i * 3.37); if (h < (fin === "flake" ? .15 : .035) && toneOf(i, u, v) < 6) put(i, [255, 252, 238], fin === "flake" ? .30 + h * 2.4 : k > .2 ? .09 : .22); });

  /* wraps: a second (and third) colour laid over the same shading */
  const A = kit.wrap ? pxKitTones(kit.wrapCol || "#f4f2ec", soft) : null, B = kit.wrap ? pxKitTones(kit.wrapCol2 || "#14181f", soft) : null;
  if (A){
    const W = kit.wrap, blobs = [], EXTRA = W === "bomb" ? ["#ffc82e","#f4f2ec","#14181f"].map(c => pxKitTones(c, soft)) : [];
    if (W === "splash") for (let z = 0; z < 26; z++) blobs.push([pxHash(z + 3) * 620 - 20, sill + pxHash(z * 2.7 + 9) * 220, 14 + pxHash(z * 5.1) * 62 * (1 - z / 40), z % 4 === 0]);
    const pick = (u, v) => { const s = sh(u), h = (v - sill) / (s - sill);
      if (W === "fade"){ const t = 1 - h + (((u * k | 0) + (v * k | 0) * 2) % 4 - 1.5) * .07; return t > .62 ? A : null; }
      if (W === "split") return u + v * .9 < 470 ? A : u + v * .9 < 500 ? B : null;
      if (W === "slash"){ const x = u - v * .9; return x > 120 && x < 300 ? A : x > 325 && x < 365 ? B : x > 390 && x < 410 ? A : null; }
      if (W === "flames"){ const lick = Math.abs(((h * 2.6 + .15) % 1) - .5) * 2, n = 440 + 340 * Math.pow(1 - lick, 1.4) * (.75 + .25 * Math.sin(Math.floor(h * 2.6) * 2.1)) + 26 * Math.sin(u / 34), x = 1000 - u; return x < n * .80 ? A : x < n ? B : null; }
      if (W === "bolt"){ const z = ((u + 60) % 230) / 230, y = z < .68 ? .28 + z * .72 : .77 - (z - .68) * 1.53, d = Math.abs(h - y); return d < .11 ? A : d < .19 ? B : null; }
      if (W === "tiger"){ const w = Math.sin(u / 21 + Math.sin(v / 26) * 1.6 + noise(u / 90, v / 60) * 5); return w > .52 + Math.abs(h - .75) * .5 ? A : null; }
      if (W === "camo"){ const n = noise(u / 62, v / 42) * .65 + noise(u / 27 + 9, v / 20) * .35; return n > .58 ? A : n < .40 ? B : null; }
      if (W === "digital"){ const c = 20, n = noise(Math.floor(u / c) * .42, Math.floor(v / c) * .52) * .7 + pxHash(Math.floor(u / c) * 3.1 + Math.floor(v / c) * 17.7) * .3; return n > .60 ? A : n < .37 ? B : null; }
      if (W === "checker"){ const c = 34, x = Math.floor(u / c), y = Math.floor((v - sill) / c); return u < 520 - pxHash(x * 3 + y * 11) * 260 && (x + y & 1) ? A : null; }
      if (W === "shards"){ const x = u - v * 1.1, y = u + v * 1.6, n = pxHash(Math.floor(x / 88) * 5 + Math.floor(y / 120) * 23); return u < 640 - n * 160 ? (n > .62 ? A : n > .34 ? B : null) : null; }
      if (W === "splash"){ for (const q of blobs) if (Math.hypot(u - q[0], v - q[1]) < q[2]) return q[3] ? B : A; return null; }
      if (W === "waves"){ const y = h + .10 * Math.sin(u / 74); return y < .30 ? A : y < .40 ? B : y < .47 ? A : null; }
      if (W === "bomb"){ const X = Math.floor((u + (Math.floor(v / 38) & 1) * 24) / 52), Y = Math.floor(v / 38), n = pxHash(X * 13.1 + Y * 5.7); return n < .24 ? A : n < .48 ? B : n < .62 ? EXTRA[0] : n < .74 ? EXTRA[1] : n < .86 ? EXTRA[2] : null; }
      return null; };
    if (W === "carbon") each(body, (i, u, v) => { const x = u * k | 0, y = v * k | 0, t = toneOf(i, u, v); put(i, pxRGB(((x >> 1) + (y >> 1)) & 1 ? ["#8b95a5","#59616e","#3d434e","#343a44","#2c313a","#22262e","#1b1f26","#101318"][t] : ["#717b8a","#474e5a","#2c313a","#252931","#1f232a","#181b21","#14171c","#0c0e12"][t])); });
    else each(body, (i, u, v) => { const C = pick(u, v); if (C) put(i, C[toneOf(i, u, v)]); });
  }

  /* stripes */
  if (kit.stripe){ const C = pxKitTones(kit.stripeCol || "#f4f2ec", soft), T = kit.stripe, one = 1.02 / k;
    each(body, (i, u, v) => { const s = sh(u), top = at.hood.v(u), h = (v - sill) / (s - sill); let on = false;
      if (T === "centre") on = top - v < Math.max(15, one * 2);
      else if (T === "rocker") on = v > sill + 22 && v < sill + 52 || v > sill + 60 && v < sill + 60 + Math.max(7, one);
      else if (T === "pin") on = v < s - 26 && v > s - 26 - Math.max(8, one) || v < s - 46 && v > s - 46 - Math.max(8, one);
      else if (T === "side") on = h > .52 && h < .74;
      else if (T === "hockey") on = u < 330 ? v < s - 10 && u - (s - v) * .8 < 250 && v > s - 95 + u * .12 : h > .62 && h < .62 + .16 * (1 - (u - 330) / 700);
      else if (T === "bars"){ const x = u + v * .5; on = x > 215 && x < 420 && (x - 215) % 72 < 44; }
      else if (T === "bee") on = u < 175 && u > 78 && !(u > 146 && u < 158);
      if (on) put(i, C[toneOf(i, u, v)]); }); }

  /* contrast roof: everything above the shoulder */
  if (kit.roofCol && !M.box) { const C = pxKitTones(kit.roofCol, soft); each(body, (i, u, v) => { const s = sh(u); if (v > s + 26) put(i, C[toneOf(i, u, v)]); }); }

  /* race number on the door */
  if (kit.number){ const u0 = (at.axles[0] + at.axles[1]) / 2 - 10, s = sh(u0), vc = (s + sill) / 2 + 6, r = Math.min(74, (s - sill) / 2 - 6);
    each(body, (i, u, v) => { const d = Math.hypot(u - u0, v - vc); if (d < r) put(i, d > r - Math.max(7, one0(k)) ? [22, 25, 31] : v > vc ? [250, 250, 246] : [226, 229, 232]); });
    const tx = String(kit.number).slice(0, 2), cell = Math.max(1, Math.round(r * k / 5.2)), w = tx.length * 4 - 1, W = Math.round((u0 * k) - w * cell / 2), H = Math.round(vc * k + 2.5 * cell);
    each(body, (i, u, v) => { const x = Math.floor((Math.floor(u * k) - W) / cell), y = Math.floor((H - Math.floor(v * k) - 1) / cell); if (x < 0 || x >= w || y < 0 || y > 4 || x % 4 === 3) return;
      const g = PX_NUM[+tx[x >> 2]]; if (g && g[y * 3 + x % 4] === "1") put(i, [22, 25, 31]); }); }
}
function one0(k){ return 1.02 / k; }

function pxKitParts(a){
  const { M, kit, k, P, sh, each, mask, line, at, o } = a, sill = at.sill, top = u => at.hood.v(u), rgb = pxRGB;
  let thin = 0; const put = (i, c) => { a.put(i, c); if (thin && a.thin) a.thin[i] = 1; };
  /* part colours: as the body, black, carbon weave, or a chosen accent */
  const trim = kit.trim || "black", Q = trim === "body" ? P : trim === "accent" ? pxKitTones(kit.trimCol || "#e2382c", 1) : null;
  const K = ["#8b95a5","#59616e","#3d434e","#2f343e","#262b33","#1c2027","#15181e","#0c0e12"].map(rgb);
  const T = (n, u, v) => Q ? Q[n] : trim === "carbon" ? K[clamp(n + (((u * k | 0) >> 1) + ((v * k | 0) >> 1) & 1 ? 0 : 2), 0, 7)] : K[Math.min(7, n + 1)];
  const shape = (p, fn) => each(mask(p), (i, u, v) => put(i, fn(u, v)));
  const box = (u0, v0, u1, v1, fn) => { const m = 1 / k; if (u1 - u0 < m) u1 = u0 + m; if (v1 - v0 < m) v1 = v0 + m; shape("M" + u0 + " " + v0 + " L" + u1 + " " + v0 + " L" + u1 + " " + v1 + " L" + u0 + " " + v1 + " Z", typeof fn === "function" ? fn : () => rgb(fn)); };
  /* a solid trim-coloured panel: lit along its top edge, dark along the bottom */
  const panel = (p, v0, v1) => shape(p, (u, v) => { const f = (v1 - v) / Math.max(1, v1 - v0); return T(f < .22 ? 1 : f < .60 ? 3 : f < .85 ? 5 : 6, u, v); });
  const metal = f => rgb(f < .25 ? "#f1f5f9" : f < .5 ? "#c3ccd6" : f < .8 ? "#7f8a98" : "#4b5563");
  const tube = (u0, u1, v, t) => { t = Math.max(t, 2 / k); shape("M" + u0 + " " + (v - t / 2) + " L" + u1 + " " + (v - t / 2) + " L" + u1 + " " + (v + t / 2) + " L" + u0 + " " + (v + t / 2) + " Z", (u, y) => metal((v + t / 2 - y) / t)); };
  const post = (u, v0, v1, t) => box(u, v0, u + t, v1, x => metal((x - u) / t));
  const aF = at.arch(true), aR = at.arch(false), F = aF.u + aF.r, FR = aF.u - aF.r, RF = aR.u + aR.r, R = aR.u - aR.r, nose = at.nose.u, tail = at.tail.u;
  const low = Math.max(12, sill - 22);

  /* ---- flares ---- */
  if (kit.fender) for (const q of [aF, aR]){ const w = kit.fender === "wide" ? 30 : kit.fender === "bolt" ? 26 : 16, r0 = q.r, yc = at.r;
    if (kit.fender === "flaps"){ box(q.u - q.r - 24, 16, q.u - q.r - 8, sill + 34, (u, v) => Q ? Q[v < 40 ? 5 : 3] : rgb(v < 40 ? "#8f1c14" : "#c0281e")); continue; }
    each(mask("M" + (q.u - r0 - w - 4) + " " + Math.max(sill - 8, 20) + " L" + (q.u + r0 + w + 4) + " " + Math.max(sill - 8, 20) + " L" + (q.u + r0 + w + 4) + " " + (yc + r0 + w + 4) + " L" + (q.u - r0 - w - 4) + " " + (yc + r0 + w + 4) + " Z"), (i, u, v) => {
      const d = Math.hypot(u - q.u, v - yc) - r0; if (d < 0 || d > w) return;
      const an = Math.atan2(v - yc, u - q.u), f = d / w; let c = T(f > .74 ? (an > .4 ? 0 : 3) : f > .4 ? (an > .7 ? 2 : 4) : 5, u, v);
      if (kit.fender === "bolt" && Math.abs(f - .62) < .24 && an > 0 && ((an * 5.1) % 1) < .20) c = rgb("#dfe6ee");
      put(i, c); }); }

  /* ---- front ---- */
  const f0 = F + 16, fs = Math.min(f0, nose - 40);
  if (kit.front === "lip") panel("M" + fs + " " + (sill + 4) + " L" + (nose + 6) + " " + (sill + 10) + " L" + (nose + 10) + " " + (sill - 6) + " L" + fs + " " + (sill - 12) + " Z", sill - 12, sill + 10);
  if (kit.front === "race"){ panel("M" + fs + " " + (sill + 4) + " L" + nose + " " + (sill + 8) + " L" + (nose + 34) + " " + (sill - 2) + " L" + (nose + 34) + " " + low + " L" + fs + " " + low + " Z", low, sill + 8);
    line([[nose + 24, sill], [nose - 6, sill + 52]], rgb("#aab4c0")); const cu = nose - 46;
    for (const d of [0, 34]) panel("M" + (cu - 40) + " " + (sill + 66 + d) + " L" + (cu + 30) + " " + (sill + 54 + d) + " L" + (cu + 30) + " " + (sill + 42 + d) + " L" + (cu - 40) + " " + (sill + 52 + d) + " Z", sill + 42 + d, sill + 66 + d); }
  if (kit.front === "dam") panel("M" + (fs - 2) + " " + (sill + 30) + " L" + (nose + 2) + " " + (sill + 44) + " L" + (nose + 10) + " " + low + " L" + (fs - 2) + " " + low + " Z", low, sill + 44);
  if (kit.front === "bull"){ const h = Math.min(at.nose.v - 6, sill + 150); tube(nose - 34, nose + 30, sill + 16, 14); shape("M" + (nose + 14) + " " + (sill + 10) + " L" + (nose + 32) + " " + (sill + 10) + " L" + (nose + 28) + " " + h + " L" + (nose - 6) + " " + (h + 14) + " L" + (nose - 8) + " " + (h - 2) + " L" + (nose + 12) + " " + (h - 12) + " Z", u => metal((nose + 32 - u) / 34)); tube(nose - 4, nose + 28, (sill + h) / 2 + 10, 12); }

  /* ---- skirts ---- */
  const s0 = RF + 14, s1 = FR - 14;
  if (kit.skirt === "side") panel("M" + s0 + " " + (sill + 26) + " L" + s1 + " " + (sill + 14) + " L" + (s1 + 6) + " " + (sill - 12) + " L" + (s0 - 6) + " " + (sill - 12) + " Z", sill - 12, sill + 26);
  if (kit.skirt === "blade"){ panel("M" + (s0 - 6) + " " + (sill + 4) + " L" + (s1 + 6) + " " + (sill + 4) + " L" + (s1 + 6) + " " + low + " L" + (s0 - 6) + " " + low + " Z", low, sill + 4); panel("M" + (s0 - 4) + " " + sill + " L" + (s0 + 40) + " " + sill + " L" + (s0 + 2) + " " + (sill + 52) + " L" + (s0 - 8) + " " + (sill + 52) + " Z", sill, sill + 52); }
  if (kit.skirt === "step"){ const v = Math.max(20, sill - 14); tube(s0 + 14, s1 - 14, v, 16); for (const u of [s0 + 60, (s0 + s1) / 2, s1 - 70]) post(u, v, sill + 4, 9); }

  /* ---- hood ---- */
  const h0 = at.hood.u0, h1 = at.hood.u1, hl = h1 - h0, um = h0 + hl * .42;
  if (kit.hood && hl > 60 && !M.box && !M.bus && !M.food){
    const cap = (d, fn) => each(a.body, (i, u, v) => { if (u > h0 && u < h1 && top(u) - v < d) put(i, fn(u, v)); });
    if (kit.hood === "carbon") cap(Math.max(24, 3 / k), (u, v) => K[clamp((((u * k | 0) >> 1) + ((v * k | 0) >> 1) & 1 ? 2 : 4) - (top(u) - v < 1.2 / k ? 2 : 0), 0, 7)]);
    if (kit.hood === "scoop"){ const v = top(um), w = Math.min(78, hl * .36), h = 34; panel("M" + (um - w) + " " + (top(um - w) - 4) + " L" + (um + w * .4) + " " + (v + h) + " L" + (um + w) + " " + (v + h * .8) + " L" + (um + w) + " " + (top(um + w) - 4) + " Z", v - 6, v + h); box(um + w - 12, top(um + w) + 2, um + w + 2, v + h * .62, "#07090c"); }
    if (kit.hood === "cowl"){ const v = top(h0 + 6), w = Math.min(150, hl * .7); panel("M" + (h0 - 4) + " " + (v - 6) + " L" + (h0 - 4) + " " + (v + 24) + " L" + (h0 + w * .35) + " " + (top(h0 + w * .35) + 22) + " L" + (h0 + w) + " " + (top(h0 + w) - 2) + " Z", v - 10, v + 26); box(h0 - 6, v, h0 + 2, v + 18, "#07090c"); }
    if (kit.hood === "vents"){ cap(Math.max(9, 1.1 / k), u => { const f = (u - h0) / hl; return f > .22 && f < .72 && ((f - .22) * hl) % 24 < 13 ? rgb("#090b0f") : P[1]; }); }
    if (kit.hood === "blower"){ const v = top(um), w = Math.min(56, hl * .30); box(um - w, v - 6, um + w, v + 34, (u, y) => metal((v + 34 - y) / 40)); for (let u = um - w + 8; u < um + w - 4; u += 14) box(u, v + 2, u + 5, v + 26, "#5c6674");
      shape("M" + (um - w * .7) + " " + (v + 34) + " L" + (um - w * .9) + " " + (v + 74) + " L" + (um + w) + " " + (v + 82) + " L" + (um + w) + " " + (v + 40) + " Z", (u, y) => Q ? Q[y > v + 68 ? 1 : 3] : metal((v + 80 - y) / 50)); box(um + w - 9, v + 44, um + w + 2, v + 74, "#a81e18"); }
  }

  /* ---- roof ---- */
  const r = at.roof;
  if (kit.roof && r && !M.box && !M.cage){ const c = (r.u0 + r.u1) / 2, len = r.u1 - r.u0, v = u => r.v(u);
    const x0 = r.u0 + Math.min(24, len * .1) + (r.u0 < 230 && kit.wing && kit.wing !== "none" ? 80 : 0), x1 = Math.min(r.u1 - 12, x0 + 330);
    if (kit.roof === "scoop"){ const u = r.u1 - Math.min(46, len * .3); panel("M" + (u - 60) + " " + (v(u - 60) - 3) + " L" + (u - 10) + " " + (v(u) + 28) + " L" + (u + 26) + " " + (v(u) + 24) + " L" + (u + 30) + " " + (v(Math.min(r.u1, u + 26)) - 4) + " Z", v(u) - 4, v(u) + 28); box(u + 18, v(u) + 2, u + 30, v(u) + 17, "#07090c"); }
    if (kit.roof === "fin") panel("M" + (r.u0 + 14) + " " + (v(r.u0 + 14) - 3) + " L" + (r.u0 + 12) + " " + (v(r.u0 + 14) + 30) + " L" + (r.u0 + 26) + " " + (v(r.u0 + 14) + 30) + " L" + (r.u0 + 66) + " " + (v(r.u0 + 60) - 3) + " Z", v(r.u0 + 14) - 3, v(r.u0 + 14) + 30);
    if (kit.roof === "lights"){ const u = r.u1 - Math.min(40, len * .25), y = v(u); box(u - 46, y, u + 34, y + 12, "#14181f"); for (let z = 0; z < 4; z++) box(u - 44 + z * 20, y + 9, u - 28 + z * 20, y + 34, (p, q) => rgb(o.night || q > y + 26 ? "#fff6d2" : "#d9e2ea")); }
    if (/rack|box|board|tyre/.test(kit.roof)){ const y = Math.max(v(x0), v(x1), v(c)) + 20, dk = "#1b1f26"; for (const u of [x0 + 24, x1 - 34]) box(u, v(u) - 2, u + 10, y, dk); box(x0, y - 4, x1, y + 6, dk);
      if (kit.roof === "rack"){ box(x0, y + 22, x1, y + 30, dk); for (let u = x0; u < x1; u += 44) box(u, y, u + 8, y + 28, dk); box(x0 + 40, y + 6, x0 + 120, y + 44, (u, q) => rgb(q > y + 36 ? "#c9925a" : "#8d5f34")); box(x0 + 126, y + 6, x0 + 180, y + 34, (u, q) => rgb(q > y + 27 ? "#5f8f5a" : "#3c6339")); }
      if (kit.roof === "box") panel("M" + (x0 + 6) + " " + (y + 6) + " L" + (x0 + 12) + " " + (y + 48) + " L" + (x1 - 60) + " " + (y + 52) + " L" + (x1 + 6) + " " + (y + 14) + " L" + x1 + " " + (y + 6) + " Z", y + 6, y + 52);
      if (kit.roof === "board") shape("M" + (x0 - 46) + " " + (y + 12) + " L" + (x0 - 20) + " " + (y + 22) + " L" + (x1 + 30) + " " + (y + 24) + " L" + (x1 + 76) + " " + (y + 40) + " L" + (x1 + 40) + " " + (y + 10) + " L" + (x0 - 20) + " " + (y + 6) + " Z", (u, q) => u > c && u < c + 34 ? rgb("#e2382c") : rgb(q > y + 16 ? "#fff0c2" : "#e8b85a"));
      if (kit.roof === "tyre") shape("M" + (x0 + 8) + " " + (y + 6) + " L" + (x0 + 4) + " " + (y + 46) + " L" + (x0 + 146) + " " + (y + 46) + " L" + (x0 + 142) + " " + (y + 6) + " Z", (u, q) => rgb(q > y + 38 ? "#4a515d" : (u / 12 | 0) & 1 ? "#20242c" : "#2f343e")); } }

  /* ---- wing: `thin` marks posts, plates and pipes, which stay slim when the car is seen at an angle */
  /* on the roof edge of hatches and vans, on the boot of the rest ---- */
  const hatch = r && r.u0 < 230 && !M.bed, wu = hatch ? r.u0 + 26 : tail + 74, wv = top(wu);
  if (kit.wing && kit.wing !== "none" && !M.box && !M.cage && !M.bus && !M.food){ const w = kit.wing;
    const blade = (u0, u1, v, t) => { panel("M" + u0 + " " + (v + t * .9) + " L" + u1 + " " + (v + t * .3) + " L" + u1 + " " + (v - t * .4) + " L" + u0 + " " + (v - t * .1) + " Z", v - t * .4, v + t); };
    if (w === "lip") panel("M" + (wu - 78) + " " + (wv - 4) + " L" + (wu - 82) + " " + (wv + 14) + " L" + (wu + 40) + " " + (top(wu + 40) + 4) + " L" + (wu + 40) + " " + (top(wu + 40) - 4) + " Z", wv - 4, wv + 14);
    if (w === "duck") panel("M" + (wu - 72) + " " + (wv - 14) + " L" + (wu - 90) + " " + (wv + 40) + " L" + (wu - 72) + " " + (wv + 40) + " L" + (wu + 60) + " " + (top(wu + 60) + 2) + " L" + (wu + 60) + " " + (top(wu + 60) - 6) + " Z", wv - 14, wv + 40);
    if (w === "street"){ thin = 1; box(wu - 34, wv - 6, wu - 22, wv + 42, "#14181f"); box(wu + 26, top(wu + 26) - 6, wu + 38, wv + 42, "#14181f"); thin = 0; blade(wu - 84, wu + 58, wv + 42, 18); }
    if (w === "gt" || w === "twin"){ const h = w === "gt" ? 78 : 66; thin = 1; for (const d of [-20, 30]){ box(wu + d, top(wu + d) - 6, wu + d + 12, wv + h, "#2b313b"); } thin = 0;
      blade(wu - 96, wu + 62, wv + h, 18); if (w === "twin") blade(wu - 104, wu - 6, wv + h + 26, 14); thin = 1; panel("M" + (wu - 108) + " " + (wv + h - 26) + " L" + (wu - 108) + " " + (wv + h + 34) + " L" + (wu - 74) + " " + (wv + h + 34) + " L" + (wu - 62) + " " + (wv + h - 20) + " Z", wv + h - 26, wv + h + 34); thin = 0; }
    if (w === "drag"){ thin = 1; panel("M" + (wu - 116) + " " + (wv + 96) + " L" + (wu - 30) + " " + (wv + 92) + " L" + (wu + 90) + " " + (top(wu + 90) - 2) + " L" + (wu - 76) + " " + (wv - 4) + " Z", wv - 8, wv + 96); thin = 0; blade(wu - 124, wu - 20, wv + 92, 16); line([[wu - 70, wv + 20], [wu - 70, wv + 84]], T(6, 0, 0)); } }

  /* ---- rear ---- */
  if (kit.rear === "diffuser"){ panel("M" + (tail - 4) + " " + (sill + 34) + " L" + (R - 12) + " " + (sill + 10) + " L" + (R - 12) + " " + (sill - 10) + " L" + (tail - 10) + " " + (sill + 2) + " Z", sill - 10, sill + 34); for (let u = tail + 14; u < R - 20; u += 26) line([[u, sill + 24], [u + 4, sill - 6]], rgb("#07090c")); }
  if (kit.rear === "chute"){ const v = at.tail.v * .74 + sill * .26; box(tail - 34, v - 22, tail + 4, v + 26, (u, y) => rgb(y > v + 16 ? "#ff8a78" : Math.abs(y - v) < 6 ? "#f4f2ec" : "#c0281e")); line([[tail - 34, v - 18], [tail - 40, v - 46]], rgb("#ffc82e")); }
  if (kit.rear === "wheelie"){ line([[R + 6, sill + 22], [tail - 34, sill - 2]], rgb("#c3ccd6")); line([[R + 6, sill + 8], [tail - 34, sill - 8]], rgb("#7f8a98")); each(mask("M" + (tail - 50) + " 4 L" + (tail - 14) + " 4 L" + (tail - 14) + " 42 L" + (tail - 50) + " 42 Z"), (i, u, v) => { const d = Math.hypot(u - tail + 32, v - 22); if (d < 18) put(i, rgb(d < 8 ? "#c3ccd6" : "#1b1f26")); }); }
  if (kit.rear === "tow"){ box(tail - 30, sill + 24, tail + 6, sill + 38, "#e2382c"); box(tail - 34, sill + 16, tail - 24, sill + 38, "#e2382c"); }

  /* ---- exhaust ---- */
  thin = 1;
  const ex = at.exhaust;
  if (kit.exhaust && !M.ev){ const e = kit.exhaust, v = ex.v;
    if (e === "twin"){ tube(tail - 14, tail + 34, v + 9, 11); tube(tail - 14, tail + 34, v - 7, 11); }
    if (e === "big"){ tube(tail - 26, tail + 40, v + 2, 28); box(tail - 28, v - 10, tail - 18, v + 14, "#0b0d11"); }
    if (e === "side"){ const y = Math.max(20, sill - 4); tube(s0 + 26, s1 - 6, y, 18); for (let u = s0 + 70; u < s1 - 60; u += 26) box(u, y - 4, u + 12, y + 4, "#3b4350"); box(s0 + 16, y - 9, s0 + 28, y + 9, "#0b0d11"); }
    if (e === "sky") for (const d of [0, 26]){ line([[tail + 30, v + d * .3], [tail - 16 - d * .3, v + 30]], rgb("#c3ccd6")); for (const z of [0, 1.2 / k, 2.4 / k]) line([[tail - 14 - d * .5 + z, v + 24], [tail - 40 - d * .3 + z, v + 170 + d]], rgb(z > 2 / k ? "#7f8a98" : z ? "#f1f5f9" : "#c3ccd6")); }
    if (e === "stacks"){ const u = M.bed ? M.bed[1] - 26 : r ? r.u0 - 6 : 300, y = r ? r.v((r.u0 + r.u1) / 2) : top(u); for (const d of [0, 34]){ post(u - d, M.box ? sill : M.bed ? M.bed[2] : top(u - d) - 6, y + 46, 18); box(u - d - 4, y + 40, u - d + 10, y + 52, "#4b5563"); } } }
}

