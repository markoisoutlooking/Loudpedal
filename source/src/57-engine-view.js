/* ================================================================
   The engine, cut open and running. It is worked out in three
   dimensions: x along the crankshaft, y down, z away from you, so the
   crank throws swing round and the pistons follow them. Everything
   speeds up with the revs. Parts, tune, wear and colours all show.
   view (optional) draws it somewhere else: { cv, t: parts record,
   E: engine, demo: rev it by itself, mark: part to point at,
   fill: use the whole canvas box, bare: nothing behind the engine,
   cond: how worn each part is, 0 new to 1 broken, by the ids of ENGINE_ART
   (57a), and blown: true for a rod through the block. Without it the
   engine in the car shows its own wear, any other engine is new.
   only: part id to light up while the rest goes dark.
   The metal itself (block, pistons, rods, crank, valves, flywheel) comes
   from ENGP in 57b; this file places it, moves it and adds air, fuel, fire,
   wear and everything bolted on.
   Afterwards view.areas[id] = [x, y, w, h] in CSS pixels }
   ================================================================ */
const EV = { KX:.36, KY:.30, up:36, H:142 };
function engShade(h, k){                                      /* k < 1 darker, k > 1 towards white */
  const v = parseInt(h.slice(1), 16), f = i => { const c = v >> i & 255; return Math.round(k <= 1 ? c * k : c + (255 - c) * Math.min(1, k - 1)); };
  return "rgb(" + f(16) + "," + f(8) + "," + f(0) + ")";
}
/* drawing tools on one canvas, in engine units */
function engKit(c, soft){
  const { KX, KY } = EV, INK = soft ? "rgba(5,7,10,.62)" : "#07090c", LW = soft ? .55 : 1;
  const lin = (x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach((s, i) => Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (st.length - 1), s)); return g; };
  const rad = (x, y, r, st) => { const g = c.createRadialGradient(x, y, 0, x, y, Math.max(.1, r)); st.forEach((s, i) => g.addColorStop(Array.isArray(s) ? s[0] : i / (st.length - 1), Array.isArray(s) ? s[1] : s)); return g; };
  const path = (p, open) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); if (!open) c.closePath(); };
  const fill = (f, ink) => { c.fillStyle = f; c.fill(); if (ink){ c.strokeStyle = INK; c.lineWidth = (ink === true ? .7 : ink) * LW; c.stroke(); } };
  const poly = (p, f, ink) => { path(p); fill(f, ink); };
  const rr = (x, y, w, h, r, f, ink) => { c.beginPath(); c.roundRect(x, y, Math.max(.1, w), Math.max(.1, h), r); fill(f, ink); };
  /* round bar lying down or standing up */
  const barH = (x, y, w, h, col, ink) => rr(x, y, w, h, Math.min(1, h / 3), lin(0, y, 0, y + h, [engShade(col, .55), engShade(col, 1.1), engShade(col, 1.65), engShade(col, .95), engShade(col, .35)]), ink);
  const barV = (x, y, w, h, col, ink) => rr(x, y, w, h, Math.min(1, w / 3), lin(x, 0, x + w, 0, [engShade(col, .45), engShade(col, 1.1), engShade(col, 1.65), engShade(col, .85), engShade(col, .35)]), ink);
  const box = (x, y, w, h, d, col, r) => {                    /* a solid box: front, top and right side */
    const dx = d * KX * 1.3, dy = d * KY * 1.3; poly([[x, y], [x + dx, y - dy], [x + w + dx, y - dy], [x + w, y]], lin(x, y - dy, x, y, [engShade(col, 1.35), engShade(col, 1.6)]), true); poly([[x + w, y], [x + w + dx, y - dy], [x + w + dx, y + h - dy], [x + w, y + h]], lin(x + w, 0, x + w + dx, 0, [engShade(col, .55), engShade(col, .35)]), true);
    rr(x, y, w, h, r || .6, lin(x, y, x + w * .3, y + h, [engShade(col, 1.25), col, engShade(col, .6)]), true); };
  const tube = (p, w, col, hot) => { c.lineJoin = c.lineCap = "round"; const st = (o, lw, s) => { c.beginPath(); p.forEach((q, i) => { const a = p[i - 1], b = p[i + 1]; if (!i) c.moveTo(q[0] + o, q[1] + o); else if (b) c.arcTo(q[0] + o, q[1] + o, b[0] + o, b[1] + o, Math.min(w * 1.8, Math.hypot(q[0] - a[0], q[1] - a[1]) / 2, Math.hypot(b[0] - q[0], b[1] - q[1]) / 2)); else c.lineTo(q[0] + o, q[1] + o); }); c.lineWidth = lw; c.strokeStyle = s; c.stroke(); };
    st(0, w + (soft ? .7 : 1.3), INK); if (soft){ st(0, w, engShade(col, .30)); st(-w * .05, w * .86, engShade(col, .62)); st(-w * .10, w * .64, col); st(-w * .15, w * .40, engShade(col, 1.22)); st(-w * .18, w * .20, engShade(col, 1.55)); st(-w * .19, w * .08, engShade(col, 1.88)); st(w * .27, w * .10, engShade(col, .95)); } else { st(0, w, engShade(col, .5)); st(-w * .08, w * .72, col); st(-w * .17, w * .3, engShade(col, 1.45)); st(-w * .2, w * .1, engShade(col, 1.8)); } if (hot > .02){ c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.min(1, hot); st(0, w, "#c23a08"); c.globalAlpha = Math.max(0, hot - .5); st(0, w * .5, "#ffb040"); c.restore(); } c.lineCap = "butt"; };
  /* draw in the plane across the crank (u = away from you, v = down), at x */
  const across = (x, y, fn) => { c.save(); c.transform(KX, -KY, 0, 1, x, y); fn(); c.restore(); };
  /* draw in the flat plane looking down the cylinder, at height y */
  const level = (x, y, fn) => { c.save(); c.transform(1, 0, KX, -KY, x, y); fn(); c.restore(); };
  /* a wheel on the crank line: rim with thickness, then its face */
  const wheel = (x, y, r, t, col, face) => { for (let q = 0; q <= 1; q++) across(x + (q ? t : 0), y, () => { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = q ? col : engShade(col, .35); c.fill(); if (!q){ c.lineWidth = .9; c.strokeStyle = INK; c.stroke(); } });
    const m = r * Math.sqrt(KX * KX + 0) || r; poly([[x, y - r], [x + t, y - r], [x + t, y + r], [x, y + r]], lin(0, y - r, 0, y + r, [engShade(col, 1.2), engShade(col, 1.6), engShade(col, .7), engShade(col, .25)])); void m;
    across(x + t, y, () => { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = lin(-r, -r, r, r, [engShade(col, 1.5), col, engShade(col, .5)]); c.fill(); c.lineWidth = .7; c.strokeStyle = INK; c.stroke(); if (face) face(); }); };
  return { c, INK, lin, rad, path, fill, poly, rr, barH, barV, box, tube, across, level, wheel };
}
const engCanvas = (w, h) => { const q = document.createElement("canvas"); q.width = Math.max(1, Math.ceil(w)); q.height = Math.max(1, Math.ceil(h)); return q; };

function drawEngineBay(view){
  view = view || BAY.view || (BAY.view = {}); const main = !view.cv, cv = view.cv || $("engineBayCanvas"); if (!cv || !cv.clientWidth) return;
  const E = view.E || eng(), lay = bayLayout(E), now = performance.now() / 1000, T = view.t || (window.__tune ? __tune.now() : {}), F = T.fit || {}, dress = T.dress || (window.__tune && __tune.now().dress) || {};
  const n = E.cyl || 4, per = lay === "rotary" ? E.rotors || 2 : lay === "electric" ? 1 : lay === "v" || lay === "flat" ? Math.max(1, Math.ceil(n / 2)) : n;
  /* the frame closes in on the engine: small engines are shown bigger */
  const pitch = lay === "rotary" ? 60 : lay === "electric" ? 120 : lay === "flat" ? per < 3 ? 40 : 36 : per > 5 ? 32 : per > 4 ? 34 : 38, need = per * pitch + 100, H = EV.H, up = EV.up, aspect = view.fill ? cv.clientWidth / Math.max(60, cv.clientHeight) : 0, W = Math.max(need, aspect ? H * aspect : 236), D = Math.min(2, window.devicePixelRatio || 1) * (view.fine || 1);
  const k = Math.min(4.2, (view.fill ? Math.min(cv.clientWidth / W, cv.clientHeight / H) : cv.clientWidth / W) * D), cw = Math.round(W * k), chh = Math.round(H * k); if (cv.width !== cw || cv.height !== chh){ cv.width = cw; cv.height = chh; cv.style.imageRendering = "auto"; }
  const c = cv.getContext("2d"), K = engKit(c, true), { INK, lin, rad, path, poly, rr, barH, barV, box, tube, across, level, wheel } = K, TAU = Math.PI * 2;

  /* ---------- how fast it is going ---------- */
  const dt = clamp(now - (view.last || now), 0, .1); view.last = now;
  /* on a slow phone, paint it with fewer dots so it stays smooth */
  if (dt > 0){ view.pace = lerp(view.pace || .016, dt, .06); if (view.pace > .030 && (view.fine || 1) > .55 && now - (view.eased || 0) > 1.5){ view.fine = (view.fine || 1) * .82; view.eased = now; } }
  /* in a menu it idles, then someone leans on the gas every few seconds */
  const beat = now % 5.4, up1 = clamp(beat / 2.1, 0, 1), rise = view.demo ? (beat < 2.1 ? up1 * up1 * (3 - 2 * up1) : beat < 2.75 ? 1 - Math.abs(Math.sin((beat - 2.1) * 24)) * .03 : Math.exp(-(beat - 2.75) * 2.3)) : 0;
  const bad = view.cond || (view.E ? {} : ENGINE_ART.state()), hurt = (id, from) => clamp(((bad[id] || 0) - from) / (1 - from), 0, 1), blownUp = !!bad.blown;
  const on = (view.demo || S.engineOn) && !blownUp, idle = E.electric ? 0 : E.idle, rpm = blownUp ? 0 : view.demo ? lerp(E.electric ? E.redline * .06 : idle, E.redline * .985, rise) : S.rpm, rk = clamp(rpm / E.redline, 0, 1.05), gas = view.demo ? (beat < 2.75 ? 1 : .05) : S.throttle, boost = view.demo ? (E.turbo ? E.turbo.maxBoost * clamp(rise * 1.3 - .25, 0, 1) : 0) : S.boost, spray = view.demo ? beat > .9 && beat < 2.75 : S.nosOn;
  /* turns per second you can still follow by eye. Each firing pushes the crank on, so at idle it lopes, and a sick engine stumbles */
  const spin = on ? E.electric ? rk * 7 + (rpm > 20 ? .3 : 0) : .35 + 8 * Math.pow(rk, .92) : blownUp ? 0 : rpm > 60 ? rpm / 500 : .12, old = view.crank || 0, rough = Math.max(hurt("pistons", .5), hurt("plugs", .3) * .7, hurt("valves", .5) * .7), lope = E.electric ? 0 : clamp(1 - rk * 2.2, 0, 1), da = Math.min(1.15, spin * TAU * dt * (1 + lope * (.34 * Math.sin(old * n / 2 + .8) + rough * .4 * Math.sin(old / 2)))), cr = view.crank = old + da, fast = clamp((spin - 3) / 6, 0, 1), rush = view.rush = (view.rush || 0) + dt * (.4 + rk * 3.2);
  view.warm = lerp(view.warm === undefined ? .1 : view.warm, on ? clamp(rk * (.35 + gas * .8), 0, 1) : 0, 1 - Math.exp(-dt * (gas > .4 ? 1.1 : .45))); const warm = view.warm;
  view.fan = (view.fan || 0) + dt * (on ? 5 + rk * 22 : .6); view.turbo = (view.turbo || 0) + dt * (on ? 3 + rk * 9 + Math.max(0, boost) * 26 : 0);
  if (!view.fire) view.fire = []; const fire = view.fire;
  const order = BAY_FIRE[E.id] || BAY_FIRE[n], phase = i => (order ? order.indexOf(i) : (i * 2) % n + (i * 2 >= n && n % 2 === 0 ? 1 : 0)) / n * TAU * 2;
  /* a cylinder lights once every two turns. The flash is kept a moment, so none is missed between frames */
  /* the cylinder that suffers first, whether it is dead, and how often a spark fails */
  const sick = Math.min(n - 1, lay === "flat" ? 2 : 1), dead = !E.electric && ((bad.pistons || 0) >= .92 || (bad.valves || 0) >= .92), miss = Math.max(hurt("plugs", .3) * .6, hurt("gasket", .5) * .3);
  let blaze = 0; const lights = (i, ph, every) => { const a = Math.floor((old + ph - .12) / every), b = Math.floor((cr + ph - .12) / every); fire[i] = Math.max(0, (fire[i] || 0) - dt * (7 + spin * 1.6)); if (on && b > a && !(S.fuelCut && !view.demo)) fire[i] = i === sick && dead ? 0 : pxHash(b * 7.3 + i * 3.1) < miss ? .22 : 1; blaze += fire[i]; return fire[i]; };
  const glowCol = spray ? ["#ffffff", "#9fe0ff", "#2f7dff"] : E.diesel ? ["#fff0c0", "#ffa030", "#c04808"] : ["#fffbe8", "#ffc24a", "#ff5a10"];
  const add = fn => { c.save(); c.globalCompositeOperation = "lighter"; fn(); c.restore(); };

  const cover = S.vtecOn && !view.demo ? "#c9501c" : dress.cover || "#59636f", hose = dress.hose || "#2a2f37", hot = [], area = {}, spot = (part, x, y, w, h) => hot.push({ part, x, y, w, h });
  const mid = W / 2 - 2, x0 = mid - per * pitch / 2 - 3, x1 = mid + per * pitch / 2 + 3, xs = pitch / 38, R = lay === "rotary" ? pitch / 2 - 3.6 : 15.4 * xs, X = i => mid + (i + .5 - per / 2) * pitch, yc = 70, SQ = .52, thr = 9.2, rod = 30, deck = 19, blown = /supercharg/i.test(E.name) || E.id === "scv8", metal = "#8f99a5", iron = "#5a636f";

  /* ---------- things that never move are painted once ---------- */
  const key = [cw, chh, E.id, lay, per, JSON.stringify(F), cover, hose, S.coolantLow ? 1 : 0, ENGP.ready].join("|");
  if (view.key !== key){ view.key = key; view.wall = engCanvas(cw, chh); view.still = engCanvas(cw, chh);
    { const g = view.wall.getContext("2d"), q = engKit(g); g.setTransform(k, 0, 0, k, 0, up * k);      /* workshop: tiles under a lamp, and a steel bench */
      /* a workshop: shelf, tools, cabinet, a steel bench. Kept dim, so the engine stands out */
      g.fillStyle = "#1b2027"; g.fillRect(0, -up, W, H); ENGP.put(g, "room", 0, mid, 0, Math.max(1, W / 356), 1);
      g.fillStyle = q.lin(0, -up, 0, 84, ["rgba(9,12,18,.30)", "rgba(9,12,18,.52)", "rgba(9,12,18,.66)"]); g.fillRect(0, -up, W, up + 84); g.fillStyle = q.rad(mid, 26, W * .60, ["rgba(150,185,225,.13)", [.55, "rgba(60,80,110,.02)"], [1, "rgba(0,0,0,.50)"]]); g.fillRect(0, -up, W, H);
      /* the two tube lamps */
      g.save(); g.globalCompositeOperation = "lighter"; const lz = Math.max(1, W / 356); for (const lx of [-53, 89]){ const x = mid + lx * lz; g.fillStyle = "rgba(255,250,232,.5)"; g.beginPath(); g.roundRect(x - 34 * lz, -21.9, 68 * lz, 2.4, 1.2); g.fill(); g.translate(x, -20.6); g.scale(1, .42); g.fillStyle = q.rad(0, 0, 74 * lz, ["rgba(255,246,222,.32)", [.35, "rgba(210,225,245,.15)"], [1, "rgba(160,190,230,0)"]]); g.fillRect(-80 * lz, -80, 160 * lz, 190); g.scale(1, 1 / .42); g.translate(-x, 20.6); } g.restore();
      g.fillStyle = q.rad(mid, 94, W * .46, ["rgba(0,0,0,.55)", "rgba(0,0,0,0)"]); g.save(); g.translate(0, 76); g.scale(1, .19); g.fillRect(0, 0, W, 200); g.restore(); }
    engStill(engKit(view.still.getContext("2d"), true), { k, xs, SQ, up, W, H, lay, per, X, R, x0, x1, mid, yc, deck, pitch, cover, hose, F, metal, iron, E, blown }); }

  c.setTransform(1, 0, 0, 1, 0, 0); if (view.bare) c.clearRect(0, 0, cw, chh); else { c.drawImage(view.wall, 0, 0);
    /* dust drifting through the lamp light */
    c.setTransform(k, 0, 0, k, 0, up * k); for (let j = 0; j < 14; j++){ const q = (now * (.010 + pxHash(j) * .012) + pxHash(j * 3.1)) % 1, x = pxHash(j * 7.7) * W + Math.sin(now * .35 + j) * 6, y = 78 - q * 108, a = Math.sin(q * Math.PI) * (.14 + .16 * Math.sin(now * .9 + j * 2)); if (a > .02){ c.fillStyle = "rgba(225,235,250," + a.toFixed(3) + ")"; c.fillRect(x, y, .7, .7); } } }
  /* the whole engine shakes on its mounts and leans back when you hit the gas */
  view.lean = lerp(view.lean || 0, on ? gas * .010 * (1 - rk * .4) : 0, 1 - Math.exp(-dt * 9)); const shake = blownUp ? view.blewAt ? 3.4 * Math.exp(-(now - view.blewAt) * 5) : 0 : on ? .10 + rk * .42 + (rk > .96 ? .25 : 0) + rough * .55 + (E.electric ? -.1 : 0) : 0, sq = blownUp ? now * 47 : cr, sx = Math.sin(sq * 1.0 + 1) * shake * .55, sy = Math.sin(sq * 2.0) * shake;
  c.setTransform(k, 0, 0, k, 0, up * k); c.translate(mid + sx, 88 + sy); c.rotate(-view.lean); c.translate(-mid, -88);

  /* ---------- exhaust: behind the engine, glowing as it gets hot ---------- */
  if (!E.electric){
    const st = F.exh || 0, nt = [1, 2, 3][st], px = Math.min(W - 9, x1 + 50), col = ["#7a675b", "#b4bdc8", "#b9966a"][st], ends = [];
    for (let j = nt - 1; j >= 0; j--){ const y = 14 + j * 6, x = px - j * 6, f = 95 - j * 4.6, p = [[x1 - 6, y], [x, y], [x, f], [W + 6, f]]; tube(p, st ? 4 : 5, col, (warm * .95 - .12) * [1, .55, .5][st]); if (st > 1) add(() => { c.globalAlpha = .5; c.lineWidth = 2; c.strokeStyle = lin(0, 14, 0, 95, ["#a06a18", "#8a2f66", "#2a4fc0", "#123a7a"]); c.beginPath(); c.moveTo(x, y + 4); c.lineTo(x, f - 4); c.stroke(); }); if (!E.turbo || blown) for (const [cx1, cy1, up2] of [[x - 9, y, 0], [x, 40 + j * 5, 1], [x, f - 9, 1]]) up2 ? barH(cx1 - (st ? 3.1 : 3.7), cy1 - 1.1, st ? 6.2 : 7.4, 2.2, st > 1 ? "#d8c0a0" : "#aeb6bf", .3) : barV(cx1 - 1.1, cy1 - (st ? 3.1 : 3.7), 2.2, st ? 6.2 : 7.4, st > 1 ? "#d8c0a0" : "#aeb6bf", .3); ends.push([x1 - 6, y, x, f]); }
    if (on) add(() => ends.forEach((q, j) => { const a = q[2] - q[0], b = q[3] - q[1], all = a + b + W - q[2], gap = 24; for (let s = (cr / TAU * 26 + j * 9) % gap; s < all; s += gap){ const px1 = s < a ? q[0] + s : s < a + b ? q[2] : q[2] + s - a - b, py = s < a ? q[1] : s < a + b ? q[1] + s - a : q[3], z = 2.6 + rk * 2.4; c.fillStyle = rad(px1, py, z, ["rgba(255,190,90," + (.35 + rk * .5) * (1 - s / all * .6) + ")", "rgba(255,90,10,0)"]); c.fillRect(px1 - z, py - z, z * 2, z * 2); } }));
    area.exh = [px - 16, 8, 22, 90];
  }
  c.drawImage(view.still, 0, -up, W, H);

  /* ---------- the moving parts ---------- */
  const grade = F.forged || 0, wearP = hurt("pistons", .12), wearB = hurt("bearings", .1);
  const pisCol = ["", "#ffe2b8", "#bfccff"][grade], rodCol = ["", "#f3ead8", "#ccd6f5"][grade], rodDirt = Math.max(wearP * .5, wearB * .8);
  /* real motion blur: while the shutter is open the parts are painted a few times on the way, and the pictures are averaged */
  const shots = clamp(Math.round(da * .46 / .12), 1, (view.fine || 1) < .6 ? 2 : (view.fine || 1) < .85 ? 3 : 4), bw = x1 - x0 + 34, bh = 92;
  const expose = paint => {
    if (shots < 2) return paint(K, 0);
    if (!view.film || view.film.w !== Math.round(bw * k)){ const mk = () => { const q = engCanvas(bw * k, bh * k), g = q.getContext("2d"); return { q, g, K:engKit(g, true) }; }; view.film = { w:Math.round(bw * k), one:mk(), all:mk() }; }
    const { one, all } = view.film, wipe = o => { o.g.setTransform(1, 0, 0, 1, 0, 0); o.g.globalCompositeOperation = "source-over"; o.g.globalAlpha = 1; o.g.clearRect(0, 0, o.q.width, o.q.height); }; wipe(all); all.g.globalCompositeOperation = "lighter"; all.g.globalAlpha = 1 / shots;
    for (let j = 0; j < shots; j++){ wipe(one); one.g.setTransform(k, 0, 0, k, (8 - x0) * k, 0); paint(one.K, -da * .46 * (shots - 1 - j) / (shots - 1)); all.g.drawImage(one.q, 0, 0); }
    c.drawImage(all.q, x0 - 8, 0, bw, bh);
  };
  const fuelOff = S.fuelCut && !view.demo, fuelCol = F.e85 ? "150,255,190" : E.diesel ? "255,190,90" : "255,226,140";
  /* a cone of droplets from a nozzle. way: lean to the right, wide: opening angle */
  const mist = (nx, ny, way, len, wide, al) => { c.save(); c.translate(nx, ny); c.rotate(-way); add(() => { c.globalAlpha = Math.min(1, al); c.fillStyle = rad(0, 0, len, ["rgba(" + fuelCol + ",.95)", [.4, "rgba(" + fuelCol + ",.55)"], [1, "rgba(" + fuelCol + ",0)"]]); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, len, Math.PI / 2 - wide, Math.PI / 2 + wide); c.closePath(); c.fill(); c.fillStyle = "rgba(" + fuelCol + ",.95)"; for (let j = 0; j < 12; j++){ const q = (rush * 2.6 + j * .381) % 1, a = Math.PI / 2 + ((j * .618) % 1 - .5) * 2 * wide; c.beginPath(); c.arc(Math.cos(a) * q * len, Math.sin(a) * q * len, .45 + q * .55, 0, 7); c.fill(); } }); c.restore(); };
  /* an injector: plug on top, coil body, nozzle at the bottom. It clicks open while it sprays */
  const railCol = F.e85 ? "#2f9a55" : F.ecu > 1 ? "#c0392b" : "#8b95a1";
  const injector = (x, y, way, open) => { c.save(); c.translate(x, y); c.rotate(-way); ENGP.put(c, F.ecu > 1 ? "injb" : "injg", 0, 0, open * .4, 1.06); if (open > .1) add(() => { c.globalAlpha = open; c.fillStyle = rad(0, -8, 4.5, ["#d8ffe4", "rgba(80,255,150,0)"]); c.fillRect(-5, -13, 10, 10); }); c.restore(); };
  const sprayNow = a => { const st = ((a % (TAU * 2)) + TAU * 2) % (TAU * 2); return on && !fuelOff && st > TAU && st < TAU + 2.5 ? 1 : 0; };
  /* everything in one cylinder. a: crank angle, 0 is the top */
  const wrist = a => yc - Math.cos(a) * thr - Math.sqrt(rod * rod - Math.pow(Math.sin(a) * thr, 2));
  const i0 = x => (x * 1.7) % 6.28;
  const chamber = (x, a, f) => {
    const st = ((a % (TAU * 2)) + TAU * 2) % (TAU * 2), top = wrist(a) - 6, hgt = Math.max(1, top - deck + 2), stroke = Math.floor(st / Math.PI);
    c.save(); c.beginPath(); c.rect(x - R + .4, deck - 1.5, R * 2 - .8, hgt + 2.5); c.clip();
    if (on && stroke === 2){ c.fillStyle = lin(0, deck, 0, top, ["rgba(120,205,255,.50)", "rgba(90,160,230,.10)"]); c.fillRect(x - R, deck - 2, R * 2, hgt + 3); for (let j = 0; j < 5; j++){ const q = (rush * 1.7 + j * .21) % 1; c.fillStyle = "rgba(210,240,255," + (.8 - q * .7) + ")"; c.beginPath(); c.arc(x - R * .5 + (j - 2) * R * .22 * (1 + q), deck + q * hgt, .7, 0, 7); c.fill(); } }
    else if (on && stroke === 3){ c.fillStyle = lin(0, deck, 0, top, ["rgba(110,185,240,.42)", "rgba(110,185,240,.42)"]); c.fillRect(x - R, deck - 2, R * 2, hgt + 3); }
    else if (on && stroke === 1){ c.fillStyle = lin(0, deck, 0, top, ["rgba(190,120,80,.55)", "rgba(110,90,85,.30)"]); c.fillRect(x - R, deck - 2, R * 2, hgt + 3); }
    /* burnt gas is pushed out past the open valve on the right */
    if (on && stroke === 1) for (let j = 0; j < 5; j++){ const q = (rush * 2.1 + j * .2) % 1, px = lerp(x + ((j * .37) % 1 - .5) * R * 1.4, x + R * .5, q * q), py = lerp(top, deck, q), z = 2.2 + q * 1.4; c.fillStyle = rad(px, py, z, ["rgba(255,190,130," + .5 * (1 - q * .4) + ")", "rgba(150,90,70,0)"]); c.fillRect(px - z, py - z, z * 2, z * 2); }
    /* fuel goes in as a fine mist: with the air on petrol, straight into the squeezed hot air on a diesel */
    const wet = !on || fuelOff ? 0 : E.diesel ? Math.max(0, 1 - Math.abs(((st + 1.2) % (TAU * 2)) - 1.0) / 1.0) : stroke === 2 ? Math.sin(clamp((st - TAU) / 2.5, 0, 1) * Math.PI) : 0; if (wet > .02) mist(x + (E.diesel ? 0 : -R + 1.4), deck - (E.diesel ? 0 : 1), E.diesel ? 0 : .52, Math.min(R * 2.1, hgt + 6), E.diesel ? .95 : .40, wet * (.75 + gas * .4));
    /* the flame starts as a white ball at the plug, races down after the piston and breaks into curls */
    if (f > .01){ const q = clamp(st / 2.2, 0, 1), r = R * (.55 + q * 1.5), front = deck + 1 + hgt * Math.min(1, .35 + q); add(() => { c.globalAlpha = Math.min(1, f * 1.1); c.fillStyle = lin(0, deck - 2, 0, top + 1, [glowCol[1], glowCol[2]]); c.fillRect(x - R, deck - 2, R * 2, hgt + 4);
      for (let j = 0; j < 6; j++){ const w = j * 2.4 + rush * 3 + i0(x), px = x + Math.sin(w) * R * .62 * (.4 + q), py = lerp(deck + 2, front, (j % 3 + .6) / 3) + Math.cos(w * 1.3) * 1.6, z = R * (.34 + .16 * Math.sin(j * 1.7 + w)); c.fillStyle = rad(px, py, z, [glowCol[1], [.5, glowCol[2]], [1, "rgba(255,40,0,0)"]]); c.fillRect(px - z, py - z, z * 2, z * 2); }
      c.fillStyle = rad(x, deck + 1 + hgt * .22, r, [glowCol[0], [.28, glowCol[0]], [.5, glowCol[1]], [1, "rgba(255,60,0,0)"]]); c.fillRect(x - R, deck - 2, R * 2, hgt + 4); }); }
    c.restore();
  };
  /* one throw of the crank with its rod, one picture every 5 degrees. The light stays where it is while it turns */
  const crank = (Q, x, a, bare) => { const knock = wearB > .4 ? Math.sin(a * 2 + 1) * wearB * .7 : 0; if (bare) ENGP.put(Q.c, "crankbare", ENGP.turn(a, 10, 36), x, 0, xs, 1, rodCol, rodDirt); else ENGP.put(Q.c, "crank", ENGP.turn(a, 5, 72), x, knock, xs, 1, rodCol, rodDirt); };
  /* a piston rocks a little on its pin as it turns over. A worn one slaps */
  const piston = (Q, x, a, hurtOne) => { const g = Q.c, broke = hurtOne && ((bad.pistons || 0) >= .92 || blownUp); g.save(); g.translate(x, wrist(a)); g.rotate(-Math.sin(a) * (.006 + (hurtOne ? .04 : .016) * wearP) + (hurtOne && blownUp ? .13 : 0)); engPut(g, engSprite(["side", xs.toFixed(2), grade, broke, engWearStep(hurtOne ? Math.max(wearP, .4 * (wearP > .3)) : wearP * .8)].join(), k * 1.05, -18 * xs, -15.5, 36 * xs, 31, (K2, c2) => ENGP.put(c2, broke ? "pistonbad" : "piston", 0, 0, 0, xs, 1, pisCol, hurtOne ? wearP : wearP * .8))); g.restore(); };
  const lobeCol = ["", "#ffcf70", "#ff8a78"][F.cams || 0], lobeSize = 1.24 + (F.cams || 0) * .08;
  const valves = (x, a, bent) => {
    for (const g of [-1, 1]){
      const vx = x + g * R * .5, open = ((a / 2 - (g < 0 ? Math.PI : Math.PI / 2) - Math.PI / 4) % TAU + TAU * 1.5) % TAU - Math.PI, lift = on || da ? Math.max(0, Math.cos(clamp(open * 1.7, -Math.PI / 2, Math.PI / 2))) * (2.9 + (F.cams || 0) * .5) : 0, burnt = Math.max(bent, clamp(((bad.valves || 0) - .3) * 1.3, 0, 1));
      c.save(); if (bent && g < 0){ c.translate(vx, 8); c.rotate(.20 * bent); c.translate(-vx, -8 + 1.6 * bent); } ENGP.put(c, "valve", 0, vx, 19.1 + lift, xs * .92, 1, g > 0 ? "#f0d2bc" : "", burnt); c.restore();
      ENGP.put(c, "spring", 0, vx, 6.6 + lift, .98 * Math.min(1, xs * 1.06), Math.max(.3, (11.4 - 6.6 - lift) / 6.6), "", burnt * .4);
      ENGP.put(c, "lobe", ENGP.turn(open, 10, 36), vx, .1, lobeSize * Math.min(1, xs * 1.05), lobeSize, lobeCol);
    }
  };
  const row = (first, flat) => {                              /* one bank of cylinders, back to front */
    const an = [], fl = []; for (let i = 0; i < per; i++){ const q = flat ? i * 2 + first : i; an[i] = cr + phase(q); fl[i] = lights(q, phase(q), TAU * 2); }
        const isSick = i => (flat ? i * 2 + first : i) === sick;
    for (let i = 0; i < per; i++) chamber(X(i), an[i], fl[i]);
    /* each piston throws a shadow down its bore */
    for (let i = 0; i < per; i++){ const x = X(i), y = wrist(an[i]); c.fillStyle = lin(0, y + 2, 0, y + 24, ["rgba(0,0,0,.62)", "rgba(0,0,0,0)"]); c.fillRect(x - R, y + 2, R * 2, 22); }
    const inBore = g => { g.beginPath(); for (let i = 0; i < per; i++) g.rect(X(i) - R - 1.6 * xs, deck - .55, R * 2 + 1.75 * xs, 90); g.clip(); };
    expose((Q, off) => {
      for (let i = 0; i < per; i++) crank(Q, X(i), an[i] + off, blownUp && isSick(i));
      for (let i = 0; i <= per; i++) ENGP.shaft(Q.c, i ? i < per ? X(i) - pitch / 2 - .9 : X(i - 1) + pitch / 2 - .9 : x0 - 4, i && i < per ? 1.8 : 6 + (i ? 3 : 0), rodCol, rodDirt);
      if (blownUp) for (let i = 0; i < per; i++) if (isSick(i)) ENGP.put(Q.c, "rodtop", 0, X(i) - 2, wrist(an[i]) + 3, xs, 1, rodCol, .6);
      Q.c.save(); inBore(Q.c); for (let i = 0; i < per; i++) piston(Q, X(i), an[i] + off, isSick(i)); Q.c.restore();
    });
    /* a burnt gasket lets the fire through to the next cylinder */
    { const g = hurt("gasket", .35), i = flat ? 0 : Math.min(1, per - 1), x = X(i) + (i < per - 1 ? pitch / 2 : -pitch / 2); if (g > 0 && per > 1){ c.fillStyle = rad(x, deck - 1, 11, ["rgba(8,5,3," + (.5 + g * .5) + ")", "rgba(40,20,8,0)"]); c.fillRect(x - 11, deck - 9, 22, 17); const f = Math.max(fl[i] || 0, fl[i + 1] || 0) * g; if (f > .03) add(() => { c.globalAlpha = f; c.fillStyle = lin(x - 11, 0, x + 11, 0, ["rgba(255,120,20,0)", "#ffd27a", "#ffffff", "#ffd27a", "rgba(255,120,20,0)"]); c.fillRect(x - 11, deck - 3, 22, 2.6 + Math.sin(now * 60) * .6); c.fillStyle = rad(x, deck - 2, 13, ["#ffb040", "rgba(255,60,0,0)"]); c.fillRect(x - 13, deck - 14, 26, 26); }); if (on) ENGINE_ART.smoke(K, x, deck - 6, now, 3, "225,232,240", .5 * g + .2); } }
    for (let i = 0; i < per; i++) if (fl[i] > .05){ const x = X(i), y = deck + 6; add(() => { c.globalAlpha = fl[i] * .55; c.fillStyle = rad(x, y, R * 2.3, [glowCol[1], "rgba(255,70,0,.25)", "rgba(255,50,0,0)"]); c.fillRect(x - R * 2.4, y - R * 2.4, R * 4.8, R * 4.8); }); }
    if (!flat || flat) barH(x0 + 2.4, -1.5, x1 - x0 - 4.8, 3.3, "#aeb7c1", .3);
    const fuelRail = () => { const y = flat ? 3.6 : E.diesel ? -17 : -.5 - 12.2; barH(x0 - 1, y, x1 - x0 + 1, 3, railCol, .5); if (on && !fuelOff) for (let q = (rush * (6 + gas * 16)) % 8; q < x1 - x0 - 3; q += 8){ c.fillStyle = "rgba(" + fuelCol + ",.95)"; c.fillRect(x0 + q, y + .9, 2.4, .9); } };
    for (let i = 0; i < per; i++){ if (!flat) valves(X(i), an[i], isSick(i) ? hurt("valves", .5) : 0);
      if (!E.diesel) injector(X(i) - R - .6, flat ? 19.5 : deck - 1.5, .30, sprayNow(an[i]));
      const x = X(i); if (E.diesel){ injector(x, flat ? 20 : deck - 1, 0, fl[i] > .4 ? 1 : 0); continue; } flat ? ENGP.put(c, "coil", 0, x, 8.6, .95, .55) : ENGP.put(c, "coil", 0, x, -.6, Math.min(1, xs * 1.05), 1); if ((bad.plugs || 0) > .25){ c.fillStyle = rad(x, deck, 5, ["rgba(10,7,5," + Math.min(1, bad.plugs * 1.2) + ")", "rgba(10,7,5,0)"]); c.fillRect(x - 5, deck - 5, 10, 10); } if (fl[i] > .7) add(() => { c.fillStyle = rad(x, deck + 1, 5, ["#ffffff", "#8fc8ff", "rgba(60,120,255,0)"]); c.fillRect(x - 5, deck - 4, 10, 10); }); }
    fuelRail();
  };

  if (lay === "electric") engMotor(K, { W, mid, cr, on, rk, now, rush, add, spot, bad });
  else if (lay === "rotary"){
    const ry = 44, RR = 24.5, e = RR / 6.6; barH(x0 - 5, ry - 3, 6, 6, "#aeb7c1", .3); barH(x1 - 1, ry - 3, 9, 6, "#aeb7c1", .3);
    for (let i = 0; i < per; i++){
      const x = X(i), a = cr + i * TAU / per, phi = a / 3, ex = Math.cos(a) * e, ey = Math.sin(a) * e, house = []; for (let q = 0; q <= 72; q++){ const t = q / 72 * TAU; house.push([x + RR * Math.cos(t) + e * Math.cos(3 * t), ry + RR * Math.sin(t) + e * Math.sin(3 * t)]); }
      const f = lights(i, i * TAU / per, TAU); c.save(); path(house); c.clip();
      /* fresh air on the left, burning on the right */
      if (on){ c.fillStyle = rad(x - RR * .8, ry - RR * .5, RR, ["rgba(120,205,255,.5)", "rgba(90,160,230,0)"]); c.fillRect(x - 30, ry - 30, 60, 60); c.fillStyle = rad(x - RR * .6, ry + RR * .8, RR * .9, ["rgba(190,110,70,.5)", "rgba(190,110,70,0)"]); c.fillRect(x - 30, ry - 30, 60, 60); }
      if (f > .01) add(() => { c.globalAlpha = f; c.fillStyle = rad(x + RR * .92, ry, RR * 1.25, [glowCol[0], [.3, glowCol[1]], [.7, glowCol[2]], [1, "rgba(255,50,0,0)"]]); c.fillRect(x - 32, ry - 32, 64, 64); });
      /* the rotor: a picture every 5 degrees, turned the last bit by hand, so it never steps. The shaft in it turns three times as fast */
      const rcx = x + ex, rcy = ry + ey, bent = blownUp && i === 0, turn = (p2, al) => { const n = Math.round(p2 / (Math.PI / 36)), rest = p2 - n * Math.PI / 36; c.save(); c.globalAlpha = al; c.translate(rcx, rcy); c.rotate(rest); ENGP.put(c, "rotor", (n % 24 + 24) % 24, 0, 0, 1, 1, ["", "#ffdca8", "#c6d2ff"][grade], Math.max(wearP * (i ? .7 : 1), bent ? .8 : 0)); c.restore(); };
      const m = clamp(Math.round(da / 3 / .035), 1, 4); turn(phi, 1); for (let q = 1; q < m; q++) turn(phi - da / 3 * .5 * q / m, .5 / (q + 1));
      for (const [rr1, f1] of [[3.7, "#15181c"], [3.2, lin(x - 3, ry - 3, x + 3, ry + 3, ["#f6f8fa", "#99a2ac", "#4c545d"])], [1, "#0c0e11"]]){ c.beginPath(); c.arc(x, ry, rr1, 0, 7); c.fillStyle = f1; c.fill(); }
      c.fillStyle = "#0c0e11"; c.beginPath(); c.arc(x + Math.cos(a) * 2.1, ry + Math.sin(a) * 2.1, .5, 0, 7); c.fill();
      if (f > .02) add(() => { c.globalAlpha = f * .55; c.fillStyle = rad(x + RR * .92, ry, RR * 1.1, [glowCol[1], "rgba(255,70,0,.25)", "rgba(255,50,0,0)"]); c.fillRect(x - 32, ry - 32, 70, 64); });
      c.restore();
      { const st = ((phi % (TAU / 3)) + TAU / 3) % (TAU / 3) / (TAU / 3), open = on && !fuelOff ? Math.max(0, Math.sin(st * TAU)) : 0; if (open > .05) mist(x - RR * .86, ry - RR * .62, .9, 17, .42, open * (.7 + gas * .4)); injector(x - RR * .9, ry - RR * .68, .9, open > .1 ? 1 : 0); }
      for (const g1 of [-6, 6]){ barH(x + RR - 1, ry + g1 - 1.2, 8, 2.4, "#eef1f4", .4); if (f > .5) add(() => { c.fillStyle = rad(x + RR - 2, ry + g1, 4, ["#fff", "#8fc8ff", "rgba(60,120,255,0)"]); c.fillRect(x + RR - 6, ry + g1 - 4, 8, 8); }); }
    }
    spot("plugs", x0, 14, x1 - x0, 60);
  } else if (lay === "flat"){
    /* a boxer from above: one bank up, one bank down, the crank between them */
    const s = SQ; for (const g of [1, -1]){ c.save(); c.translate(0, 44); c.scale(1, g * s); c.translate(0, -yc); row(g > 0 ? 0 : 1, true); c.restore(); }
    spot("plugs", x0, 0, x1 - x0, 30);
  } else {
    row(0, false);
    if (lay === "v") for (let i = 0; i < per; i++){ const f = lights(i + per, phase(i + per), TAU * 2), x = X(i) + 12, y = -9; if (f > .05) add(() => { c.globalAlpha = f * .6; c.fillStyle = rad(x, y, 13, [glowCol[1], "rgba(255,70,0,0)"]); c.fillRect(x - 13, y - 13, 26, 26); }); }
    spot("plugs", x0, -8, x1 - x0, 24);
  }

  /* ---------- oil in the sump, splashing ---------- */
  if (lay !== "electric"){
    const lvl = clamp(1 - (bad.oil || 0), 0, 1), fl = lay === "flat", rot = lay === "rotary", bot = fl ? 93 : rot ? 91 : 90.7, y = bot - lvl * (fl ? 3.6 : 5.6), low = lvl < .35, a = x0 + (rot ? 9 : fl ? 6 : 8.2 * xs), b = x1 - (rot ? 9 : fl ? 6 : 8.2 * xs); c.beginPath(); c.moveTo(a + (rot ? 0 : 1.3), bot); for (let x = a; x <= b; x += 4) c.lineTo(x, y + Math.sin(x * .3 + cr * 2) * (.25 + rk * .8)); c.lineTo(b - (rot ? 0 : 1.3), bot); c.closePath(); c.fillStyle = lin(0, y, 0, bot, low ? ["#ff6a4a", "#7a160c"] : (bad.oil || 0) > .4 ? ["#8a5a1c", "#2a1606"] : ["rgba(240,170,48,.95)", "rgba(120,66,8,.96)"]); c.fill(); c.lineWidth = .5; c.strokeStyle = low ? "rgba(255,190,170,.6)" : "rgba(255,240,190,.75)"; c.beginPath(); for (let x = a; x <= b; x += 4) c.lineTo(x, y + Math.sin(x * .3 + cr * 2) * (.25 + rk * .8)); c.stroke();
    if (on && lay !== "rotary" && lay !== "flat"){ c.fillStyle = "rgba(255,200,90,.75)"; for (let j = 0; j < 4 + rk * 9; j++){ const q = (rush * .9 + j * .37) % 1, x = a + (j * 37.7 + Math.floor(rush * .9 + j * .37) * 23) % (b - a); c.beginPath(); c.arc(x + q * 4, 84 - Math.sin(q * Math.PI) * (4 + rk * 9), .55, 0, 7); c.fill(); } }
    spot("oil", x0 + 6, 80, x1 - x0 - 12, 13);
    engExtras(K, { bad, hurt, blownUp, W, x0, x1, X, per, R, cr, on, rk, rpm, gas, boost, spray, warm, rush, now, view, E, F, hose, cover, blown, lay, area, spot, add, spin, da, fast, mid });
    const sx1 = lay === "rotary" ? X(0) : X(lay === "flat" ? sick >> 1 : Math.min(sick, per - 1));
    if (dead && !blownUp && on) ENGINE_ART.smoke(K, sx1, lay === "rotary" ? 24 : lay === "flat" ? 14 : deck - 4, now, 8, "155,172,208", 1.6);
    if (blownUp){                                             /* the rod broke and went through the side */
      const y = lay === "rotary" || lay === "flat" ? 50 : 60, Z = lay === "rotary" ? 1 : .8, hole = z => { c.beginPath(); [[-15, -5], [-10, -10], [-7, -7], [-2, -13], [3, -9], [8, -12], [11, -5], [16, -3], [12, 3], [15, 9], [7, 8], [2, 13], [-3, 8], [-9, 11], [-10, 4], [-16, 2]].forEach((p, i) => i ? c.lineTo(sx1 + 5 + p[0] * z * Z, y + 1 + p[1] * z * Z) : c.moveTo(sx1 + 5 + p[0] * z * Z, y + 1 + p[1] * z * Z)); c.closePath(); };
      c.fillStyle = rad(sx1, y - 2, 40, ["rgba(5,3,2,.92)", [.45, "rgba(12,8,6,.66)"], [1, "rgba(20,12,8,0)"]]); c.fillRect(sx1 - 40, y - 42, 80, 80);
      /* torn metal round the hole, bright where it broke, and cracks running off */
      hole(1.13); c.fillStyle = lin(sx1 - 14, y - 14, sx1 + 18, y + 16, ["#f1f3f5", "#8c949d", "#3b4149", "#a9b0b8", "#2a2f36"]); c.fill(); hole(1); c.fillStyle = "#1a1512"; c.fill(); hole(.93); c.fillStyle = rad(sx1 + 5, y + 2, 15, ["#000000", "#070504", "#140d09"]); c.fill();
      for (const p of [[-13, -4, -27, -13], [19, -3, 31, -12], [19, 8, 30, 17], [-10, 8, -23, 13], [2, -11, 7, -25], [11, -9, 19, -21]]){ const px = (p[0] + p[2]) / 2 + 2, py = (p[1] + p[3]) / 2 - 2.4; for (const [o, w, s] of [[.35, .5, "rgba(255,255,255,.45)"], [0, .75, "#060505"]]){ c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.moveTo(sx1 + p[0], y + p[1] + o); c.lineTo(sx1 + px - 1, y + py + o); c.lineTo(sx1 + px + 1, y + py + 2 + o); c.lineTo(sx1 + p[2], y + p[3] + o); c.stroke(); } }
      if (lay !== "rotary"){ c.save(); c.translate(sx1 + 1, y - 14); c.rotate(-.86); ENGP.put(c, "rodend", 0, 0, 0, 1.02, 1.02, rodCol, .5); c.restore(); }
      /* bits of piston and bearing */
      for (let j = 0; j < 9; j++){ const h1 = pxHash(j * 5.1), h2 = pxHash(j * 2.7 + 4), x = sx1 - 30 + h1 * 74, yy = 93.6 + h2 * 5, z = .9 + pxHash(j + 9) * 1.7; poly([[x - z, yy], [x - z * .3, yy - z * .9], [x + z, yy - z * .3], [x + z * .5, yy + z * .5]], j % 4 ? lin(x - z, yy - z, x + z, yy, ["#e6eaee", "#5d666f"]) : "#b98a3c", .4); }
      for (let j = 0; j < 7; j++){ const h = 14 + pxHash(j * 3) * 16, x = sx1 - 9 + j * 4.2; rr(x, y + 8, .5 + pxHash(j) * .9, h, .6, lin(0, y + 8, 0, y + 8 + h, ["rgba(8,5,3,.95)", "rgba(66,38,10,.9)"])); } c.fillStyle = rad(sx1 + 4, 97, 40, ["rgba(14,8,4,.96)", [.7, "rgba(18,11,5,.92)"], [1, "rgba(18,11,5,0)"]]); c.save(); c.translate(0, 97); c.scale(1, .11); c.translate(0, -97); c.beginPath(); c.arc(sx1 + 4, 97, 40, 0, 7); c.fill(); c.restore(); c.fillStyle = "rgba(255,205,130,.20)"; c.beginPath(); c.ellipse(sx1 - 6, 96, 17, .7, 0, 0, 7); c.fill();
      ENGINE_ART.smoke(K, sx1, y - 6, now, 6, "58,60,66", 1.5); if (!view.blewAt || now - view.blewAt > 1.2) ENGP.smoulder(c, sx1, y, now, view.blewAt ? clamp(1 - (now - view.blewAt - 7) / 5, .0, 1) : 0); }
    area.forged = [x0 + 3, 20, x1 - x0 - 6, 40]; area.cams = [x0 + 1, -7, x1 - x0 - 2, 16];
  }
  /* the bang: when it lets go in front of you, or the first time you look at it afterwards */
  if (blownUp && !E.electric){ if (view.wasUp || (!view.cond && !view.E && S.blowAt !== undefined && ENGP.seen !== S.blowAt)) view.blewAt = now; if (!view.cond && !view.E) ENGP.seen = S.blowAt; } else if (!blownUp) view.blewAt = 0; view.wasUp = on;
  if (view.blewAt){ const t = now - view.blewAt, x = lay === "rotary" ? X(0) : X(lay === "flat" ? sick >> 1 : Math.min(sick, per - 1)), y = lay === "rotary" || lay === "flat" ? 50 : 60; if (t < .7) add(() => { c.globalAlpha = Math.pow(1 - t / .7, 2) * .38; c.fillStyle = rad(x, y, W * .7, ["#ffd090", "rgba(255,110,20,.5)", "rgba(120,20,0,0)"]); c.fillRect(0, -up, W, H); }); ENGP.burst(c, x, y, t); }
  /* the flashes light the room, and sparks fly at the limiter */
  if (blaze > .05) add(() => { c.globalAlpha = Math.min(.26, blaze * .055 * (.6 + rk)); c.fillStyle = rad(mid, 34, W * .55, [glowCol[2], "rgba(90,20,0,0)"]); c.fillRect(0, -up, W, H); });
  if (on && !E.electric && rk > .93) add(() => { for (let j = 0; j < 9; j++){ const q = (rush * 1.3 + j * .173) % 1, s = j * 2.4 + Math.floor(rush * 1.3 + j * .173) * 1.7, x = x1 + 40 + Math.cos(s) * 4 - q * 26 * Math.sin(s * .7), y = 90 - q * 34 + q * q * 40; c.strokeStyle = "rgba(255,190,80," + (1 - q) + ")"; c.lineWidth = .7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 1.6, y + 1.8); c.stroke(); } });

  c.setTransform(k, 0, 0, k, 0, up * k);
  if (view.demo && !E.electric && !view.bare && !view.big){                              /* how hard it is revving */
    const tw = 74, tx = mid - tw / 2, ty = 101.5; rr(tx - 2, ty - 5.5, tw + 4, 8.6, 1.4, "rgba(8,10,14,.82)"); for (let j = 0; j < 16; j++){ const q = j / 16; c.fillStyle = q < rk ? q > .84 ? "#ff4b3e" : "#ffd21f" : "#2b313a"; c.fillRect(tx + j * tw / 16, ty - 3.6 + (1 - q) * 2.4, tw / 16 - .7, 5 - (1 - q) * 2.4); }
  }
  /* where every part is, for tapping, and the one being worked on lit up */
  { const at = p => { const h = hot.find(q => q.part === p); return h && [h.x, h.y, h.w, h.h]; }, w = x1 - x0, crk = lay === "rotary" || lay === "flat" ? 44 : yc, css = cv.clientWidth / cw, css2 = cv.clientHeight / chh;
    const spots = E.electric ? { motor:at("turbo"), battery:at("battery") } : { pistons:lay === "rotary" ? [x0, 18, w, 54] : lay === "flat" ? [x0, 2, w, 84] : [x0 + 2, deck, w - 4, 34], gasket:lay === "rotary" ? [x0, 12, w, 12] : lay === "flat" ? [x0, 14, w, 9] : [x0 - 1, deck - 5, w + 2, 8], valves:lay === "rotary" ? null : lay === "flat" ? [x0, 0, w, 16] : [x0 + 1, -8, w - 2, 26], bearings:[x0 - 1, crk - 12, w + 2, 25], crank:[x0 - 1, crk - 14, w + 2, 28], turbo:area.turbo, belt:[x0 - 17, 13, 16, 68], plugs:at("plugs"), oil:at("oil"), cooling:at("cooling"), injector:[x0 - 3, -15, w, 30], battery:at("battery") };
    view.areas = {}; for (const id in spots){ const q = spots[id]; if (q) view.areas[id] = [q[0] * k * css, (q[1] + up) * k * css2, q[2] * k * css, q[3] * k * css2]; }
    const q = view.only && spots[view.only]; if (q){ c.beginPath(); c.rect(0, -up, W, H); c.roundRect(q[0] - 3, q[1] - 3, q[2] + 6, q[3] + 6, 5); c.fillStyle = "rgba(6,8,12,.66)"; c.fill("evenodd"); c.beginPath(); c.roundRect(q[0] - 3, q[1] - 3, q[2] + 6, q[3] + 6, 5); c.lineWidth = 1; c.strokeStyle = "rgba(255,210,31," + (.65 + .35 * Math.sin(now * 5)) + ")"; c.stroke(); } }
  /* what you tapped, and anything that needs work */
  const seen = {}, frame = (h, col) => { c.strokeStyle = col; c.lineWidth = 1.3; const l = 5; for (const [x, y, a, b] of [[h.x, h.y, 1, 1], [h.x + h.w, h.y, -1, 1], [h.x, h.y + h.h, 1, -1], [h.x + h.w, h.y + h.h, -1, -1]]){ c.beginPath(); c.moveTo(x + a * l, y); c.lineTo(x, y); c.lineTo(x, y + b * l); c.stroke(); } };
  if (view.mark && area[view.mark] && now % 1.1 < .7){ const q = area[view.mark]; frame({ x:q[0], y:q[1], w:q[2], h:q[3] }, "#ffd21f"); }
  if (main){ const poor = {}; for (const p of partHealth()) poor[p.id] = p.health < .4;
    for (const h of hot){ if (poor[h.part] && !seen[h.part] && now % 1 < .6) frame(h, "#ff4b3e"); seen[h.part] = 1; if (h.part === BAY.pick && now - BAY.pickAt < 2.5) frame(h, "#ffd21f"); }
    BAY.hot = hot.map(h => ({ part:h.part, x:h.x * k, y:(h.y + up) * k, w:h.w * k, h:h.h * k })); }
}

/* block, head, bores and sump: painted once per engine and set of parts */
function engStill(K, o){
  const { c, INK, lin, rad, poly, rr, barH, barV, box, level } = K, { k, up, lay, per, X, R, x0, x1, mid, deck, cover, F, iron } = o, w = x1 - x0; c.setTransform(k, 0, 0, k, 0, up * k); if (lay === "electric") return;
  const cast = "#6d7783", grain = (x, y, a, b) => { for (let i = 0; i < a * b / 9; i++){ c.fillStyle = pxHash(i * 1.7 + x) > .5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.07)"; c.fillRect(x + pxHash(i * 3.3 + y) * a, y + pxHash(i * 7.1 + x) * b, .8, .8); } };
  const bolt = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = lin(x - r, y - r, x + r, y + r, ["#f0f3f6", "#59626e"]); c.fill(); c.lineWidth = .35; c.strokeStyle = INK; c.stroke(); };
  if (lay !== "rotary"){                                       /* block, head and cover: pictures of one cylinder set side by side */
    const { xs, SQ } = o, BLK = "#c3c8cf", strip = (id, tint, a, b) => ENGP.strip(c, id, xs, X(0), per, tint, a, b);
    if (lay === "flat"){                                      /* a boxer from above: the same half twice, back to back */
      box(x0 + 6, 86.5, w - 12, 7.5, 12, "#59626c"); rr(x0 + 5, 87.4, w - 10, 6.4, 1, lin(0, 87, 0, 94, ["#0b0d10", "#1c2127"]), true);
      for (const g of [-1, 1]){ c.save(); c.translate(0, 44); c.scale(1, g * SQ); c.translate(0, -70); strip("block", BLK, -20, 70.1); strip("cover", cover, -20, 70); c.restore(); }
      const g = lin(0, 40, 0, 48, ["rgba(0,0,0,0)", "rgba(0,0,0,.5)", "rgba(0,0,0,0)"]); c.fillStyle = g; c.fillRect(x0 + 1, 40, w - 2, 8); return; }
    if (lay === "v"){ c.save(); c.translate(4 * xs, 0); strip("bank", "#c9ced4"); strip("bankcover", cover); c.restore(); }
    /* it stands on the bench */
    c.fillStyle = rad(o.mid + 6, 94, w * .62, ["rgba(0,0,0,.75)", "rgba(0,0,0,0)"]); c.save(); c.translate(0, 94); c.scale(1, .12); c.translate(0, -94); c.fillRect(x0 - w, 94 - w, w * 3, w * 2); c.restore();
    strip("block", BLK); strip("cover", cover); return;
  }
  c.fillStyle = rad(o.mid + 6, 94, w * .62, ["rgba(0,0,0,.75)", "rgba(0,0,0,0)"]); c.save(); c.translate(0, 94); c.scale(1, .12); c.translate(0, -94); c.fillRect(x0 - w, 94 - w, w * 3, w * 2); c.restore();
  ENGP.strip(c, "housing", 1, X(0), per, "#c3c8cf"); barH(x0 + 4, 5, w - 8, 6, cover, true);
}
function engShadeHex(h, k){ const v = parseInt(h.slice(1), 16), f = i => Math.round((v >> i & 255) * k); return "#" + ((1 << 24) + (f(16) << 16) + (f(8) << 8) + f(0)).toString(16).slice(1); }

/* everything bolted round the engine */
function engExtras(K, o){
  const { c, INK, lin, rad, poly, rr, barH, barV, box, tube, across, level, wheel } = K, { bad, hurt, blownUp, W, x0, x1, X, per, R, cr, on, rk, rpm, gas, boost, spray, warm, rush, now, view, E, F, hose, cover, blown, lay, area, spot, add, fast, mid } = o, pitchOf = lay === "rotary" ? 60 : 38, TAU = Math.PI * 2, yc = lay === "rotary" || lay === "flat" ? 44 : 70, head = lay === "flat" ? 4 : lay === "rotary" ? 4 : -10;
  /* front pulleys with a running belt */
  { const snapped = (bad.belt || 0) >= .92, px = x0 - 9, wheels = [[yc, 9], [yc > 60 ? 45 : 68, 5.5], [yc > 60 ? 22 : 20, 6.5]]; wheels.forEach(q => ENGP.put(c, "pulley", ENGP.turn(snapped && q[1] !== 9 ? .4 : cr * 9 / q[1], 5, 12), px, q[0], q[1] / 10));
    const a = Math.min(...wheels.map(q => q[0] - q[1])), b = Math.max(...wheels.map(q => q[0] + q[1])); if (snapped){ const sway = Math.sin(now * 2.2) * 1.4 * (on ? 1 : .2); c.lineCap = "round"; for (const [l, s] of [[4.6, INK], [3.2, "#2b323b"], [.7, "rgba(255,255,255,.35)"]]){ c.lineWidth = l; c.strokeStyle = s; c.beginPath(); c.moveTo(px + 1, a + 4); c.bezierCurveTo(px - 9, a + 14, px + 7 + sway, a + 26, px - 3 + sway * 2, a + 40); c.stroke(); c.beginPath(); c.moveTo(px + 1, b - 3); c.quadraticCurveTo(px - 12, b + 5, px - 19, b + 8); c.stroke(); } c.lineCap = "butt"; }
    else { const flap = hurt("belt", .4) * Math.sin(now * 40) * .7 * (on ? 1 : 0); ENGP.put(c, yc > 60 ? "belt" : "belt2", (Math.round(-cr * 18) % 4 + 4) % 4, px + flap, 0); if ((bad.belt || 0) > .4){ c.strokeStyle = "#c8b090"; c.lineWidth = .5; for (let y = 6; y < b - a - 4; y += 9){ c.beginPath(); c.moveTo(px + 3, a + y); c.lineTo(px + 5.5, a + y + 2); c.stroke(); } } } }
  /* flywheel and clutch, facing you */
  { const wr = clamp(S.clutchWear, 0, 1), light = F.clutch || 0, x = x1 + 7, rf = 19 - light; ENGP.put(c, "fly", ENGP.turn(cr, 5, 12), x - 2, yc, rf / 19, rf / 19, light ? "" : "#d9dde2"); if (fast > .1) across(x + 2.4, yc, () => { c.globalAlpha = fast * .22; c.lineWidth = 3.4; c.strokeStyle = "#eef3f8"; c.beginPath(); c.arc(0, 0, rf * .83, cr, cr + 2.2); c.stroke(); c.globalAlpha = 1; });
    /* a coloured band says which clutch it is, and turns dark red when it is worn out */
    const cc = wr > .65 ? "#8c2f22" : ["#a8763a", "#d03a2a", "#5b82d6"][light]; across(x - 2 + 8.8 * rf / 19, yc, () => { c.lineWidth = 1.5; c.strokeStyle = cc; c.globalAlpha = .85; c.beginPath(); c.arc(0, 0, 12.4 * rf / 19, 0, 7); c.stroke(); c.globalAlpha = 1; });
    spot("clutch", x - 5, yc - 20, 21, 40); }
  /* intake: filter, throttle, plenum and pipes, or a trumpet for every cylinder */
  { const st = F.air || 0, l = x0 + 4, w = x1 - x0 - 4, back = 9, open = .1 + gas * .9, y = -24;
    if (blown){ ENGP.put(c, "blower", 0, mid, 0, Math.min(1, w / 70), 1); ENGP.put(c, "pulley", ENGP.turn(cr * 1.6, 5, 12), mid - 45 * Math.min(1, w / 70), -17.6, .66); hotTurbo(mid - 40, -34, 84, 28); }
    else if (st < 2){ const col = st ? "" : "#79828c", xs = lay === "rotary" ? pitchOf / 38 : R / 15.4, px0 = X(0) + 6, end = px0 - 14 * xs, T = lay === "flat" ? 1.6 : lay === "rotary" ? 5.4 : -8, dy = T + 8, part = (a, b, y0, f) => { c.save(); c.translate(0, y0); c.scale(1, f); c.translate(0, -a); ENGP.strip(c, "plenum", xs, px0, per, col, a, b); c.restore(); };
      if (dy > 1){ part(-16.6, -12, -16.6, (4.6 + dy) / 4.6); part(-12.1, -6, -12.1 + dy, 1); part(-33, -16.4, -33, 1); } else ENGP.strip(c, "plenum", xs, px0, per, col);
      const tx = end - 1.5; if (st) ENGP.put(c, "cone", 0, tx - 12, -24.3, 1); else ENGP.put(c, "airbox", 0, tx - 15.6, -23.2, .94); ENGP.put(c, "throttle", 0, tx, -24.3, 1.08, 1.08, st ? "" : "#b9c0c8");
      /* the arm on the throttle turns as you press the gas */
      c.save(); c.translate(tx - 1.7, -22.8); c.rotate(-.5 + gas * 1.4); barV(-.55, -4.4, 1.1, 5, "#e0a81c", .3); c.restore();
      if (on) for (let j = 0; j < 7; j++){ const q = (rush * .9 + j / 7) % 1; c.strokeStyle = "rgba(150,215,255," + Math.sin(q * Math.PI) * .9 + ")"; c.lineWidth = .7; c.beginPath(); const yy = -24 + Math.sin(j * 2.6) * 6 * (1 - q); c.moveTo(tx - 48 + q * 30, yy); c.lineTo(tx - 48 + q * 30 + 3 + rk * 5, yy); c.stroke(); }
      area.air = [tx - 28, -34, w + 30, 26]; }
    else { for (let i = 0; i < per; i++){ const x = X(i) + 6, z = Math.min(1, R / 14.6); if (head > 0) tube([[x - 1, -8], [x - 1, head + 2]], 5, "#99a2ac"); ENGP.put(c, "trumpet", 0, x, 0, z, 1);
        c.beginPath(); c.ellipse(x, -28.7, 3.9 * z, 1.25 * (1 - open * .85), 0, 0, 7); c.fillStyle = "#e0a81c"; c.fill();
        if (on) for (let j = 0; j < 3; j++){ const q = (rush * 1.1 + j / 3 + i * .27) % 1; c.fillStyle = "rgba(160,220,255," + (1 - q) + ")"; c.fillRect(x + Math.sin(j * 2 + i) * 5 * (1 - q), -31 + q * 3.5 - (1 - q) * 1.5, .8, 1.5 + rk * 2); } } area.air = [l + 2, -31, w + 6, 24]; } }
  function hotTurbo(x, y, w, h){ spot("turbo", x, y, w, h); area.turbo = [x, y, w, h]; }
  /* turbo: a cast snail with its wheel spinning up */
  if (E.turbo && !blown){ const r = [12.5, 10, 15.5][F.turbo || 0], x = x1 + 25, y = 20, z = clamp(boost / E.turbo.maxBoost, 0, 1.2);
    const zs = r / 12.5, ox = x - 8.4 * zs; tube([[x + 13.4 * zs, y + 6 * zs], [x + 13.4 * zs, 80]], 6, "#7a675b", warm); tube([[ox, y - 11 * zs], [ox, -22.5]].concat((F.air || 0) > 1 ? [[x1 + 3, -22.5], [x1 + 3, head + 6]] : [[X(per - 1) + 6 + (lay === "rotary" ? 21 : 13 * R / 15.4), -24.3]]), 5.8, hose); if (z > .1) add(() => { for (let j = 0; j < 4; j++){ const q = (rush * 1.5 + j / 4) % 1; c.fillStyle = "rgba(120,200,255," + z * .6 * (1 - q * .5) + ")"; c.beginPath(); c.arc(ox - Math.max(0, q - .6) * 45, Math.max(-22.5, y - r - q * 45), 1.2, 0, 7); c.fill(); } });
    /* the wheel sits deep in its cast house and blurs as it spools. The iron side behind it glows */
    ENGP.put(c, "turbo", 0, x, y, zs); if (warm > .12) add(() => { c.globalAlpha = Math.min(1, (warm - .12) * 1.25); ENGP.put(c, "turbohot", 0, x, y, zs); });
    { const ang = view.turbo, st5 = Math.PI / 36, sick = (bad.turbo || 0) > .5, wob = sick ? Math.sin(now * 40) * .35 : 0, blade = (a, al) => { const n = Math.round(a / st5); c.save(); c.globalAlpha *= al; c.translate(x + .3 * zs + wob, y - .2 * zs); c.rotate(a - n * st5); ENGP.put(c, "turbow", (n % 12 + 12) % 12, 0, 0, zs, zs, "", sick ? .7 : 0); c.restore(); };
      blade(ang, 1); for (let j = 1; j < 4 && rk > .2; j++) blade(ang + j * .13, .5 / j * clamp(rk * 1.4, 0, 1)); if (z > .2) add(() => { c.globalAlpha = Math.min(.5, z * .4); c.fillStyle = rad(x, y, 7 * zs, ["rgba(120,190,255,.0)", [.6, "rgba(120,190,255,.55)"], [1, "rgba(120,190,255,0)"]]); c.fillRect(x - 8 * zs, y - 8 * zs, 16 * zs, 16 * zs); }); }
    if (view.demo && now % 5.4 > 2.75 && now % 5.4 < 3.3){ const q = (now % 5.4 - 2.75) / .55; for (let j = 0; j < 7; j++){ c.fillStyle = "rgba(225,238,250," + (1 - q) * .55 + ")"; c.beginPath(); c.arc(x + 6 + q * (8 + j * 2), -16 - q * j * 2.4 + Math.sin(j * 9) * 4 * q, 1.5 + q * 4, 0, 7); c.fill(); } }
    if ((bad.turbo || 0) > .5 && on) ENGINE_ART.smoke(K, x + 14, y - 4, now, 6, "120,130,158", .9 * hurt("turbo", .3) + .3);
    spot("turbo", x - r, y - r - 2, r * 2 + 3, r * 2 + 3); area.turbo = area.kit = [x - r - 1, y - r - 3, r * 2 + 6, r * 2 + 6]; }
  /* radiator with its fan, hoses, and what the cooling parts add */
  { const x = Math.max(4, x0 - 42), leak = hurt("cooling", .35), col = leak ? "#7a3026" : "#4a6b88"; tube([[x + 12, 24], [x0 - 14, 14], [x0 + 3, 14]], 4, hose); tube([[x + 12, 82], [x0 - 12, 86], [x0 + 5, 78]], 4, hose);
    if (F.cool > 1){ rr(x + 1, 6, 17, 9, 2.6, lin(0, 6, 0, 15, ["#8f1f18", "#ff8a78", "#c8362a", "#5a100c"]), .5); barV(x + 7, 3.6, 4, 3, "#c3ccd6", .3); }
    ENGP.put(c, "radiator", 0, x, 0, 1, 1, leak ? "#d08a78" : "", leak * .5);
    const spinFan = (fy, off) => { const a = view.fan + off, st5 = Math.PI / 36, blade = (b, al) => { const n = Math.round(b / st5); c.save(); c.globalAlpha *= al; c.translate(x + 6.9, fy + .5); c.rotate(b - n * st5); ENGP.put(c, "fan", (n % 12 + 12) % 12, 0, 0, 1); c.restore(); }; blade(a, rk > .5 ? .8 : 1); for (let j = 1; j < 4 && rk > .15; j++) blade(a - j * .16, .55 / j * clamp(rk * 1.6, 0, 1)); };
    spinFan(40, 0); if (F.cool){ ENGP.put(c, "cooler", 0, x + 6.6, 72.5, 1); if (on && boost > .05) add(() => { for (let j = 0; j < 4; j++){ const q = (rush + j / 4) % 1; c.fillStyle = "rgba(90,180,255," + .75 * Math.sin(q * Math.PI) + ")"; c.fillRect(x + q * 14, 63 + j * 5.4, 2.8, .9); } }); } else spinFan(66, .5);
    if (leak){ for (let j = 0; j < 4; j++){ const q = (now * 1.2 + j / 4) % 1; c.fillStyle = "rgba(90,235,150," + (1 - q) + ")"; c.beginPath(); c.arc(x + 4, 84 + q * q * 12, 1.1, 0, 7); c.fill(); } if (on) ENGINE_ART.smoke(K, x + 9, 16, now, 6, "228,236,244", .5 + leak * .6); }
    spot("cooling", x - 2, 18, 20, 70); area.cool = [x - 4, F.cool > 1 ? 5 : 18, 26, F.cool > 1 ? 82 : 70]; }
  /* battery */
  { const x = Math.min(W - 25, x1 + 34), low = S.battery < 11.4; ENGP.put(c, "battery", 0, x, 0, 1); rr(x + 3, 80, 14, 4.5, 1, "#07090c"); rr(x + 3.5, 80.5, 13 * clamp((S.battery - 10.4) / 2.1, .1, 1), 3.5, .8, low ? "#e0352a" : "#3fd17a"); spot("battery", x - 1, 66, 25, 27); }
  /* race fuel rail, nitrous, meth and the computer */
  if (F.e85) area.e85 = [x0 - 3, -15, x1 - x0 + 4, 7];
  if (F.nos){ const h = 20 + F.nos * 3; tube([[8, -24], [8, -28], [x0 + 14, -28], [x0 + 14, -20]], 1.3, "#7fd0ff"); ENGP.put(c, "nosb", 0, 8, -23 + 20 * h / 26, 1, h / 26); c.fillStyle = "#1d6fb8"; c.font = "900 4px sans-serif"; c.textAlign = "center"; c.fillText("N2O", 8, -23 + 13.6 * h / 26);
    if (spray && on) add(() => { for (let j = 0; j < 9; j++){ const q = (rush * 1.4 + j / 9) % 1; c.fillStyle = rad(x0 + 14 + q * 34, -19 + Math.sin(j * 4) * 5 * q, 3 + q * 5, ["rgba(170,225,255," + (.75 - q * .7) + ")", "rgba(120,190,255,0)"]); c.fillRect(x0, -32, 70, 30); } }); area.nos = [1, -28, 14, h + 8]; }
  if (F.meth){ const x = F.nos ? 15 : 3; tube([[x + 9, 3], [x0 - 4, 0], [x0 + 8, -14]], 1.2, "#59b6ff"); rr(x, -4, 10, 17, 2, lin(x, 0, x + 10, 0, ["#8b95a1", "#ffffff", "#c3ccd6"]), true); const q = view.demo ? .8 : clamp(S.methTank / 100, 0, 1); rr(x + 1.2, 12 - 14 * q, 7.6, 14 * q, 1, "rgba(60,150,235,.75)"); area.meth = [x - 2, -6, 14, 21]; }
  { const x = W - 27; ENGP.put(c, "ecu", 0, x, -25, .98); for (let j = 0; j <= (F.ecu || 0); j++){ const lit = Math.sin(now * (5 + rk * 26) + j * 2.1) > 0, q = ["#3fd17a", "#ffd21f", "#59b6ff", "#ff5a3c"][j]; if (lit) add(() => { c.fillStyle = rad(x + 3.6 + j * 4.3, -21.2, 4, [q, "rgba(0,0,0,0)"]); c.fillRect(x - 1 + j * 4.3, -25.2, 9, 9); }); c.beginPath(); c.arc(x + 3.6 + j * 4.3, -21.2, 1, 0, 7); c.fillStyle = lit ? "#ffffff" : "#14181d"; c.fill(); } area.ecu = [x - 3, -30, 30, 20]; }
}

/* an electric motor: copper coils lighting up in turn round a spinning rotor */
function engMotor(K, o){
  const { c, rad, rr, tube } = K, { W, mid, cr, on, rk, rush, add, spot, bad } = o, dud = (bad.motor || 0) > .4, y = 32, r = 42, TAU = Math.PI * 2, bw = Math.min(W - 26, 230), bx = mid - bw / 2, z = bw / 216;
  ENGP.put(c, "pack", 0, mid - 3, 0, z, 1); { const n = Math.floor((bw - 18) / 10), x0 = mid - 3 - n * 5; for (let i = 0; i < n; i++){ const lit = i / n < S.fuel / 100, q = on ? .75 + Math.sin(rush * 9 - i * .7) * .25 * rk : .7; rr(x0 + i * 10 + 1, 80.8, 8, 5.8, .8, lit ? S.fuel < 18 ? "#e0352a" : "rgba(70,225,135," + q + ")" : "#12171e"); } }
  [["#ff8a1f", 0], ["#ffb02e", 5], ["#e0601c", 10]].forEach(q => tube([[mid - 58 - q[1], 78], [mid - 58 - q[1], -3 + q[1] * .8], [mid - 34, -3 + q[1] * .8]], 3.4, q[0]));
  ENGP.put(c, "stator", 0, mid, y, 1, 1, "", dud ? .35 : 0);
  for (let i = 0; i < 12; i++){ const a = i * TAU / 12, burnt = dud && i % 5 === 2, lit = on && !burnt ? Math.pow(Math.max(0, Math.cos((a - cr) * 2)), 3) * (.25 + rk) : 0, x1 = mid + Math.cos(a) * 32.6, y1 = y + Math.sin(a) * 32.6; if (burnt){ c.fillStyle = rad(x1, y1, 8, ["rgba(8,5,3,.95)", "rgba(12,8,5,.8)", "rgba(12,8,5,0)"]); c.fillRect(x1 - 8, y1 - 8, 16, 16); } if (lit > .03) add(() => { c.globalAlpha = Math.min(.9, lit); c.fillStyle = rad(x1, y1, 14, ["#a8dcff", "rgba(47,134,255,.75)", "rgba(20,80,255,0)"]); c.fillRect(x1 - 14, y1 - 14, 28, 28); }); }
  const st5 = Math.PI / 36, core = (a, al) => { const n = Math.round(a / st5); c.save(); c.globalAlpha = al; c.translate(mid, y); c.rotate(a - n * st5); ENGP.put(c, "evrotor", (n % 18 + 18) % 18, 0, 0, 1, 1, "", dud ? .4 : 0); c.restore(); };
  core(cr, 1); if (rk > .25) for (let j = 1; j < 4; j++) core(cr - j * .1 * rk, .30 * rk / j * 1.5); if (dud) ENGINE_ART.smoke(K, mid + 16, y - 30, o.now, 6, "110,116,130", .5 + bad.motor * .5); spot("turbo", mid - r, y - r, r * 2, r * 2); spot("battery", bx, 74, bw, 19);
}
