/* ---- the player at the wheel -------------------------------------------
   The person of 96h7b sits in every car the player drives: seen through the
   glass, or in the open. A car picture asked for with cabin:1 (61g) also keeps
   which of its dots you can look through (cabinMask); the person is painted once
   for that picture and pose, cut out by that mask, and then only copied.
   Units as in 61d. Sits on the near side, where the cars have their wheel (61d see). */
const DRV = (() => {
const MAN = .0178, PER = 4.4, KEEP = new Map(), SEAT = new WeakMap(), H = { t:0, nod:0, nodV:0, side:0, sideV:0, turn:0 };
/* where they sit. head: middle of the head, top: the highest it may reach, z: how far to our side, U: units in a metre */
const OWN = { roadster:{ x:376, top:304, z:78 }, buggy:{ x:360, top:352, z:59 } }, TALL = { bus:236, foodtruck:348 }, DROP = { supercar_elettra:.045, evhyper:.045, lowrider:.05 };      /* DROP: a dark or thick roof comes further down over their glass */
function seat(s){ let q = SEAT.get(s); if (q) return q; const U = 1000 / s.len, k = U / 250, W = OWN[s.id] || s.open && { x:s.seat + 36 * k, top:P3.lerpT(s.sh, s.seat) + 102 * k, z:75 * k };      /* the open cars of 61h have their seats at s.seat */ if (W) q = Object.assign({ U, open:1 }, W, { y:0 }); else {
    const g = s.cab, z = g.w0 * .50, big = s.panes.length ? s.panes.reduce((a, b) => b[1] > a[1] ? b : a) : [s.seat - 90, s.seat + 120], w = big[1] - big[0], shift = (g.w0 * .92 - z) * .60;      /* fit: the lowest cars are drawn lower than real ones, so whoever sits in them is a little smaller, or only hair would show. shift: how much further forward someone inside looks than the glass they are behind */
    let x = s.seat > big[0] && s.seat < big[1] ? s.seat - 4 : big[0] + w * .45; x = clamp(x, big[0] + Math.min(.17 * U, w * .4), big[1] - Math.min(.30 * U, w * .45)) - shift; const roof = P3.lerpT(g.roof, clamp(x + shift * .5, g.roof[0][0], g.ws)), room = (roof - g.belt) / U, fit = TALL[s.id] ? 1 : clamp(.74 + (room - .25) * 1.53, .74, 1), low = TALL[s.id] ? 0 : Math.max(0, .32 - room) * U; q = { U:U * fit, x:x - low * .6, z, top:TALL[s.id] || Math.min(roof - (.015 + .03 * clamp((room - .30) / .15, 0, 1) + (DROP[s.id] || 0)) * U, g.belt + .60 * U) }; }
  q.rec = .20; q.wheel = [q.x + .47 * q.U, q.top - .47 * q.U]; SEAT.set(s, q); return q; }
/* which dots of the picture the person shows through: 0 to 255 in the alpha of a small canvas. q: the buffers of slices() */
function* cabinMask(s, V, o, q){
  const { ID, Z, W, H:HH, SS, w, h, at, shade } = q, p = seat(s), U = p.U, open = !!p.open; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const X of [p.x - .55 * U, p.x + .85 * U]) for (const Y of [p.top - .98 * U, p.top + .10 * U]) for (const z of [p.z - .34 * U, p.z + .34 * U]){ const a = at(X, Y, z); x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); y0 = Math.min(y0, a[1]); y1 = Math.max(y1, a[1]); }
  x0 = Math.floor(x0); y0 = Math.floor(y0); x1 = Math.ceil(x1); y1 = Math.ceil(y1); if (!open){ x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w, x1); y1 = Math.min(h, y1); } const mw = x1 - x0, mh = y1 - y0; if (mw < 2 || mh < 2) return null;
  const cv = pxCanvas(mw, mh), c = cv.getContext("2d"), im = c.createImageData(mw, mh), D = im.data, d0 = V.p(p.x, p.top - .3 * U, p.z)[2], clear = clamp(1.06 - (o.tint === undefined ? .35 : o.tint) * .62, .30, .95); let n = 0;
  for (let y = 0; y < mh; y++){ if (y % 10 === 9) yield; for (let x = 0; x < mw; x++){ const X = x + x0, Y = y + y0, j = (y * mw + x) * 4 + 3; if (X < 0 || Y < 0 || X >= w || Y >= h){ D[j] = 255; continue; } let i = Y * SS * W + X * SS; if (ID[i] < 0) i++; if (ID[i] < 0) i += W; if (!(ID[i] >= 0)){ D[j] = open ? 255 : 0; continue; }
    if (open && Z[i] < d0 - 4){ D[j] = 255; n++; continue; } o.zero(); const col = shade(i); if (!col || !o.isPane()) continue; n++; const l = (col[0] + col[1] + col[2]) / 3; D[j] = 255 * clear * (1 - clamp((l - 78) / 190, 0, .5)); } }      /* what the glass mirrors stays in front of them */
  if (!n) return null; c.putImageData(im, 0, 0); return { cv, x:x0, y:y0, w:mw, h:mh }; }

/* the pieces, back to front, hung on two bones each. lean and nod in radians, hands on the wheel turned by a */
const joint = (a, b, l1, l2, side) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + .4, (l1 + l2) * .999), u = Math.atan2(dy, dx), q = Math.acos(clamp((l1*l1 + d*d - l2*l2) / (2 * l1 * d), -1, 1)); return [a[0] + Math.cos(u + side * q) * l1, a[1] + Math.sin(u + side * q) * l1]; };
const down = (p, q) => Math.atan2(-(q[0] - p[0]), -(q[1] - p[1]));
function sit(c, id, s, at, sa, ca, pose, glass){
  const q = seat(s), U = q.U, k = MAN * U, sz = FOLK.size(id), side = pose.side * .055 * U, R = .185, tl = .42, W = q.wheel;
  const rim = (a, r) => [W[0] + Math.sin(a) * Math.sin(tl) * (r || R) * U, W[1] + Math.sin(a) * Math.cos(tl) * (r || R) * U, q.z + Math.cos(a) * (r || R) * U];
  const wheel = part => { const lw = Math.max(1, .030 * U * Math.hypot(at(100, 0, 0)[0] - at(0, 0, 0)[0], at(100, 0, 0)[1] - at(0, 0, 0)[1], at(0, 0, 100)[0] - at(0, 0, 0)[0]) / 100); c.lineCap = "round"; for (const [col, t] of [["#07080a", 1.7], ["#2b3038", .8]]){ c.strokeStyle = col; c.lineWidth = lw * t; c.beginPath(); for (let i = 0; i <= 28; i++){ const p = at(...rim(i / 28 * 6.2832)); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke(); } const h = at(...rim(0, .001)); for (const a of [pose.turn, pose.turn + 3.14, pose.turn - 1.57]){ const p = at(...rim(a)); c.strokeStyle = "#14171c"; c.lineWidth = lw * 1.3; c.beginPath(); c.moveTo(h[0], h[1]); c.lineTo(p[0], p[1]); c.stroke(); } };
  /* nose or tail towards us: the front or the back of them */
  const flat = Math.abs(sa) > .80; if (flat && DRIVER.bust){ const b = DRIVER.bust(pose.as, sa < 0); if (b){ const n = [q.x - .02 * U, q.top - (q.open ? 0 : .025 * U) - (b.head * sz[1] / PER) * k], z = q.z + side; if (sa < 0) wheel(); const p = at(n[0], n[1], z), e = at(n[0], n[1] + 100, z), g = at(n[0], n[1], z + 100), d = at(n[0] + 100, n[1], z), f = k / PER / b.Z, hy = Math.hypot(e[0] - p[0], e[1] - p[1]) / 100, ux = (e[0] - p[0]) / 100 / hy, uy = (e[1] - p[1]) / 100 / hy, wide = Math.hypot(g[0] - p[0], d[0] - p[0]) / 100;
      c.save(); c.transform(-uy * wide * f * sz[0], ux * wide * f * sz[0], -ux * hy * f * sz[1], -uy * hy * f * sz[1], p[0], p[1]); c.rotate(pose.side * .10); c.drawImage(b.cv, -b.ox, -b.oy); c.restore(); if (sa > 0) wheel(); return; } }
  const lean = -q.rec + pose.nod * .45, room = 47.5 * sz[1] * Math.cos(lean), hip = [q.x + Math.sin(-lean) * 38 * k * sz[1] , q.top - room * k];
  const piece = (n, p, a, dark, z) => { const O = at(hip[0], hip[1], z), X = at(hip[0] + 100, hip[1], z), Y = at(hip[0], hip[1] + 100, z), f = k / 100; c.save(); c.transform((X[0] - O[0]) * f * sz[0], (X[1] - O[1]) * f * sz[0], -(Y[0] - O[0]) * f * sz[1], -(Y[1] - O[1]) * f * sz[1], O[0], O[1]); FOLK.piece(c, id, n, p, a, dark, true); c.restore(); };
  const G = SHOP_ROOM.rig([0, 0], lean, pose.breath || 0), hand = a => { const p = rim(a); return [[(p[0] - hip[0]) / k / sz[0], (p[1] - hip[1]) / k / sz[1]], p[2]]; }, near = hand(.25 + pose.turn), far = hand(Math.PI - .25 + pose.turn);
  const arm = (sh, h, dark, z0, z1) => { const w = [h[0] - 3.2, h[1] - 1.2], e = joint(sh, w, 15.2, 13, -1); piece("upper", sh, down(sh, e), dark, z0); piece("fist", e, down(e, w), dark, (z0 + z1) / 2); };
  const sw = .19 * U * sz[0], hd = pose.side * .035 * U;
  arm(G.shF, far[0], true, q.z - sw + side, far[1]); const nk = G.T([1, 29.6]);
  piece("hip", [.4, -1], lean * .5, false, q.z); piece("head", nk, lean * .25 + pose.nod, false, q.z + side + hd); wheel(); piece("torso", G.T([0, .4]), lean, false, q.z + side * .7); arm(G.shN, near[0], false, q.z + sw + side, near[1]);
  if (glass){ c.save(); c.globalCompositeOperation = "source-atop"; c.fillStyle = "rgba(150,176,196,.13)"; c.fillRect(-9999, -9999, 19998, 19998); c.restore(); } }

/* how the drive moves them: the head goes on when the car brakes, back when it pulls away, and out of the bend */
function feel(calm){ const t = performance.now() / 1000, dt = Math.min(.05, t - H.t); if (calm || t - H.t > .5 || dt < 0) Object.assign(H, { nod:0, nodV:0, side:0, sideV:0, turn:0 }); H.t = t; if (S.uiPaused || calm) return H;
  const go = (k, to, f, z) => { H[k + "V"] += ((to - H[k]) * f * f - 2 * z * f * H[k + "V"]) * dt; H[k] += H[k + "V"] * dt; }; go("nod", clamp(-(S._accelSm || 0) / 9.81 * .26, -.13, .20), 9, .5); go("side", clamp((S.latAccel || 0) / 9, -1, 1), 7, .55); H.turn += (clamp(S.steer || 0, -1, 1) * .9 - H.turn) * Math.min(1, dt * 9); return H; }
let nid = 0;
/* c: with the car's picture r drawn at px, py. calm: a spin, a roll, a way out, where only the picture itself moves */
function draw(c, r, s, px, py, calm, a){
  if (!r.cabin || !window.DRIVER) return; const as = DRIVER.now(), id = DRIVER.id(as === "race" ? "race" : "car"); if (!id) return; const f = feel(calm), nod = Math.round(f.nod / .035), side = Math.round(f.side * 3), turn = Math.round(f.turn / .15), m = r.cabin;
  const key = (r.nid || (r.nid = ++nid)) + "|" + id + "|" + nod + "|" + side + "|" + turn; let v = KEEP.get(key); if (v) KEEP.delete(key); else {
    v = pxCanvas(m.w, m.h); const x = v.getContext("2d"); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.save(); x.translate(-m.x, -m.y); sit(x, id, s, r.at, r.sa || 0, r.sq, { nod:nod * .035, side:side / 3, turn:turn * .15, as:as === "race" ? "race" : "car" }, !seat(s).open); x.restore(); x.globalCompositeOperation = "destination-in"; x.drawImage(m.cv, 0, 0); }
  KEEP.set(key, v); if (KEEP.size > 48) KEEP.delete(KEEP.keys().next().value); const ga = c.globalAlpha; if (a) c.globalAlpha = ga * a; c.drawImage(v, px + m.x, py + m.y); c.globalAlpha = ga; }
/* is the player in the car just now? */
const inside = () => !!window.DRIVER && !(S.help && S.help.ph === "haul") && !(window.BURN && BURN.outside);
return { mask:cabinMask, draw, sit, seat, inside, OWN, kept:() => KEEP.size };
})();
