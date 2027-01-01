/* ================================================================
   LIGHT: everything that shines after dark, worked out every frame.
   1. Scenery sprites say where they shine (o.glow in 61c); pwPut
      collects them in V.glow while the world is drawn.
   2. pxLightWorld (called by 64a) paints all lights into one small
      picture and lays it over the world once with colour dodge, which
      brings back the real colours of whatever is lit. It works on the
      chunky world canvas, before the cars, so it costs very little.
   3. pxCarFine is wrapped: a car is shaded in steps along its length by
      the lamps, beams, signals and sirens around it, then its own lamps
      are drawn on top at full strength.
   PXL.n is how dark it is: 0 = day (all of this is skipped), 1 = night.
   ================================================================ */
const PXL = { n:0, last:0, key:"", cars:[], pts:[], beams:[], spr:new Map(), pool:[], used:0, flash:0, cv:null, off:false };
/* a phone that had to step down in two starts one after the other begins at that step the next time, instead of with five slow seconds. After a week it gets to try the full picture again, and two easy minutes at the full picture wipe the count */
function pxPace(slow){ const K = "carsim.pace.v1"; try{ let q = JSON.parse(localStorage.getItem(K) || "{}") || {}; if (slow === undefined){ if (q.n > 1) PX.low = Date.now() - q.t < 6048e5; return; } localStorage.setItem(K, JSON.stringify(slow ? { n:Math.min(2, (+q.n || 0) + 1), t:Date.now() } : { n:0, t:0 })); }catch(e){} }
pxPace();
const PXL_DARK = { night:1, nrain:1, storm:.62, sunset:.42, rain:.40, fog:.36, snow:.14 };
const PXL_AIR = { sunset:["255,132,74", .09], rain:["104,122,138", .20], nrain:["40,52,74", .16], storm:["66,82,102", .26], fog:["186,198,200", .16], snow:["190,208,234", .10] };      /* the color of the daylight on a car */
/* one light for everything drawn after the world: the sun's color on paint, and the sky's color in shade (pxLightWorld sets PXL.sun) */
const PXL_SUN = { day:"255,248,230", desert:"255,238,206", snow:"250,252,255", sunset:"255,184,118" };
const PXL_SKY = { day:"10,22,54", desert:"30,20,44", snow:"16,34,74", sunset:"40,14,44", rain:"14,20,30", nrain:"4,6,12", storm:"8,12,22", fog:"30,38,44", night:"5,7,18" };
const PXL_NATURE = new Set(["farm","pasture","lake","hamlet","woods","woodsDirt","moor","vine","trail","valley","alpine","parkway","heathdirt"]);
const pxlRGB = h => pwHexRgb(h);

/* a light shape in six flat steps with ordered dither between them */
function pxlSpr(key, w, h, col, f){
  const id = key + "|" + w + "|" + h + "|" + col; let v = PXL.spr.get(id); if (v) return v;
  w = Math.max(2, w); h = Math.max(2, h); v = document.createElement("canvas"); v.width = w; v.height = h;
  const g = v.getContext("2d"), im = g.createImageData(w, h), D = im.data, C = pxlRGB(col), B = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5], N = 7;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){
    const a = Math.min(1, f((x + .5) / w, (y + .5) / h)); if (a <= 0) continue;
    const q = Math.min(1, Math.floor(a * N + (B[(y & 3) * 4 + (x & 3)] + .5) / 16) / N); if (q <= 0) continue;
    const j = (y * w + x) * 4; D[j] = C[0] * q; D[j + 1] = C[1] * q; D[j + 2] = C[2] * q; D[j + 3] = 255; }
  g.putImageData(im, 0, 0); if (PXL.spr.size > 160) PXL.spr.delete(PXL.spr.keys().next().value); PXL.spr.set(id, v); return v;
}
const pxlRound = (u, v) => { const d = Math.hypot(u * 2 - 1, v * 2 - 1); return d >= 1 ? 0 : (1 - d * d) * .85; };
const pxlBeam = (u, v) => { const mid = .44 + u * .06, half = .10 + Math.sqrt(u) * .40, d = Math.abs(v - mid) / half; return d >= 1 ? 0 : Math.pow(1 - u, .9) * (1 - d * d) * (u < .04 ? u / .04 : 1) * .95; };
const pxlCone = (u, v) => { const half = .06 + v * .44, d = Math.abs(u - .5) / half; return d >= 1 ? 0 : (1 - d * d) * (1 - v * .72) * .34; };
function pxlPut(g, s, x, y, a){ g.globalAlpha = Math.max(0, Math.min(1, a)); g.drawImage(s, Math.round(x), Math.round(y)); }
const pxlStep = (n, q) => Math.max(q, Math.round(n / q) * q);           /* sizes in steps, so few pictures are kept */

/* how dark it is now; eases, so lamps come up at dusk instead of snapping on */
function pxlTick(cond, now){
  const m = S.mode, hall = m === "dyno" || m === "mechanic";
  let want = hall ? 0 : PXL_DARK[cond] || 0;
  if (WEA.light() === "cycle" && cond !== "rain" && cond !== "nrain" && !hall){ const p = PX.sunT || 0; want = p < .34 ? 0 : p < .52 ? (p - .34) / .18 * .8 : p < .56 ? .8 + (p - .52) * 5 : p < .82 ? 1 : p < .97 ? 1 - (p - .82) / .15 : 0; }
  if (window.TRAVEL && !hall) want = TRAVEL.mix(PXL_DARK[TRAVEL.was()] || 0, want);
  if (!hall) want = Math.max(want, Math.min(.62, WEA.gloom * .40), WEA.dust * .34);      /* a black cloud brings the lamps on before the first drop */
  const key = m + S.cond, dt = Math.min(.1, Math.max(0, now - PXL.last)); PXL.last = now;
  if (PXL.key !== key && PXL.key.slice(0, m.length) !== m) PXL.n = want; PXL.key = key;
  PXL.n += (want - PXL.n) * (1 - Math.exp(-dt / .7)); if (Math.abs(want - PXL.n) < .004) PXL.n = want;
  PXL.air = hall || m === "tunnel" && S.inTunnel ? null : PXL_AIR[cond]; PXL.wet = hall || m === "tunnel" && S.inTunnel ? 0 : document.body.classList.contains("ui-home") ? +/rain|storm/.test(cond) : WEA.wet; PXL.now = now;
  PXL.flash = WEA.flash;                                        /* the strikes: 36e */
  /* a phone that cannot keep up gets the bigger map pixels back for the rest of the drive */
  if (!PX.low && PX.wq > 1 && !S.uiPaused && !document.body.classList.contains("ui-home")){ PXL.lag = (window.__fpsNow || 60) < 38 ? (PXL.lag || 0) + dt : 0; PXL.fine = (PXL.fine || 0) + dt; if (PXL.lag > 5){ PX.low = true; pxPace(1); } else if (PXL.fine > 120 && PXL.fine < 1e8){ PXL.fine = 1e9; pxPace(0); } }
  PXL.off = PXL.n < .03 && m !== "tunnel"; PXL.used = 0; PXL.pts.length = PXL.beams.length = 0;
}
/* the one answer to "are the player's headlights on": S.headlights is "auto", "on" or "off" */
/* a colored lamp still throws mostly light: half white, so the road stays easy to read */
const PXL_WARM = {}, pxlWarm = h => PXL_WARM[h] || (PXL_WARM[h] = "#" + pxRGB(h).map(v => Math.round(v + (255 - v) * .55).toString(16).padStart(2, "0")).join(""));
const pxlInTunnel = d => S.mode === "tunnel" && d > 60 && ((d % 700) + 700) % 700 < 430;

/* every car on the road this frame, where 65 is about to draw it */
function pxlCars(q){
  const out = PXL.cars; out.length = 0;
  const add = (o, len, k) => { const A = PXA.of(o, len), L = len * q.ppm * (1 + (o.lat || 0) * .10) * A.grow, x = q.playerX + (o.dist - q.dist) * q.ppm; if (x + L < -260 || x - L > q.VW + 40) return; out.push(Object.assign({ x, L, gy:q.ground(o.dist) + (o.lat || 0) * q.lanePx, lat:o.lat || 0, yaw:0, fade:A.fade }, k)); };
  for (const t of PXA.all("traffic")) add(t, t.len || 4.6, { brake:!!t.brakeLight, amber:!!t.hazard, sig:t.signal || 0, blink:BLINK.car(t), yaw:t.yaw || 0 });
  for (const o of S.rival ? [...(S.opponents || []), S.rival] : S.opponents || []) add(o, o.len || 4.6, {});
  for (const o of S.movers || []) add(o, o.len, { cop:!!o.siren, blink:BLINK.car(o), ph:o.phase, yaw:o.yaw || 0 });
  for (const o of PXA.all("cops")) add(o, COP_LEN, { cop:!o.wreck, dead:o.wreck, brake:o.brake, ph:o.phase });
  for (const o of S.things) if (!o.gone && (o.kind === "block" || o.kind === "copside")) add(o, 4.9, { cop:o.kind === "block" || !!S.chase, ph:o.dist }); else if (!o.gone && o.kind === "broken") add(o, 4.8, { dead:true, amber:true, blink:BLINK.car(o) });
  const b = BODIES[S.bodyIdx], P = window.ONFOOT && ONFOOT.car /* you got out: it stands over there */, at = P ? P.lat : S.lat || 0; const hdx = window.HOMEFX && document.body.classList.contains("ui-home") ? HOMEFX.hero.dx * q.VW : P ? (P.dist - q.dist) * q.ppm : 0; out.push({ hero:1, x:q.playerX + hdx, L:b.len * q.ppm * (1 + at * .10), gy:(P ? q.ground(P.dist) : q.roadY0) + at * q.lanePx, air:(S.airY || 0) * q.ppm * .7, lat:at, yaw:S.wreck ? S.wreck.yaw || 0 : S.pull && S.pull.big ? S.pull.big.dir : S.airborne ? 0 : S.yaw || 0, rolls:!!(S.wreck && S.wreck.kind === "roll"), brake:(S.brake || 0) > .08, amber:!!S.hazard, sig:S.signal || 0, rev:effGear() < 0, blink:BLINK.me(), off:!headlightsOn(true) || !!(S.wreck && S.wreck.kind === "roll") || !!(S.pull && S.pull.dark), one:P3D.mine(), lamp:S.look.lampCol, tailC:S.look.tailCol, far:S.look.lampFx === "far" });
  return out;
}

/* shadows on the road, thrown away from the sun or from the nearest lamp */
function pxlShadows(c, cond, q){
  const sun = PWS.sun(q.E, q.V), night = PXL.n > .3;
  /* in the air the car takes no dark along (o.ground in 65): what is left on the road is wide, thin and gone at about two metres */
  { const h = PXL.cars[PXL.cars.length - 1], up = h && h.hero ? h.air / (q.ppm * .7) : 0; if (up > .05 && up < 2.2) for (let i = 0; i < 4; i++){ const w = h.L * (.92 + up * .12 - i * .11); c.fillStyle = "rgba(5,7,14," + (.17 * (1 - up / 2.2)).toFixed(3) + ")"; c.fillRect(Math.round(h.x - w / 2), Math.round(h.gy - 4 + i), Math.round(w), 8 - i * 2); } }
  if (!sun && !night) return;
  const lay = (o, lean, len, a) => { a = Math.round(a * (o.fade === undefined ? 1 : o.fade) * 20) / 20; if (a < .04) return; const h = Math.max(4, Math.round(o.L * len)), w = o.L * .94; c.fillStyle = "rgba(" + PXL.shc + "," + a + ")";
    const st = 1, home = document.body.classList.contains('ui-home');
    for (let i = 0; i < h; i += st){ const t = (i + .5) / h, e = 1 - t, q = a * (e * e * (3 - 2 * e)); if (q < .02) break; const ww = w * (.74 + .05 * Math.min(1, t * 5) - t * t * (.16 + Math.min(.3, len))), s = lean * o.L * len * t * 1.6 - o.L * (o.hero && home ? .09 : 0); c.fillStyle = "rgba(5,7,18," + q.toFixed(3) + ")"; c.fillRect(Math.round(o.x - ww / 2 + s), Math.round(o.gy - 2 + i + (o.air || 0) * .3), Math.round(ww), 1); } };
  for (const o of PXL.cars){ if (o.x + o.L < 0 || o.x - o.L > q.VW || pxlInTunnel(q.dist + (o.x - q.playerX) / q.ppm)) continue;
    if (sun) lay(o, sun[0], .045 + sun[1] * .34, sun[2] * 1.7);
    if (night) for (const p of PXL.pts) if (p.lamp){ const d = (o.x - p.x) / (p.r * 1.25); if (Math.abs(d) < 1) lay(o, d * 5, .10 + Math.abs(d) * .10, (1 - d * d) * .52 * PXL.n); }
  }
}

const tunnel0 = () => S.mode === "tunnel" && pxlInTunnel(S.distance || 0);
function pxLightWorld(c, q){
  const { E, V, VW, VH, now, cond, horizon, roadY0, lanePx, ppm, top, bot } = q, n = PXL.n, z = E.z, roadH = bot - top, cars = pxlCars(q), wet = WEA.wet > .15 ? Math.min(1, WEA.wet * 1.2) : 0;
  /* the sun the scenery uses (pwSunDir), handed on: where it stands across the screen (u, 0 = left), how strong, its color. Car paint and every shadow read it */
  { const sd = !tunnel0() && PXL_SUN[cond] ? PWS.sun(E, V) : null; PXL.sun = sd ? { u:.5 - sd[0] / 3.6, k:sd[2], low:sd[1] > .34, col:PXL_SUN[cond] } : null; PXL.shc = PXL_SKY[cond] || "5,7,18"; PXL.gloss = S.mode === "dyno" || S.mode === "mechanic" ? 0 : PXL.sun ? 1 : wet || cond === "fog" ? .55 : 0; }
  if (S.mode === "dyno" || S.mode === "mechanic") return;
  const lite = (PX.coarse || 0) > 1, glow = V.glow || [], tunnel = S.mode === "tunnel";
  if (tunnel){ const P = 5 * ppm; for (let i = Math.floor(V.off / P) - 1; i * P < V.off + VW + P; i++){ const w = (i + .46) * P; if (pxlInTunnel(w / ppm)) PXL.pts.push({ x:w - V.off, r:P * .56, k:.62, c:[255,222,158] }); } }
  if (PXL.off){ pxlShadows(c, cond, q); return; }

  /* --- gather what shines --- */
  const lamps = [];
  for (const o of glow){ const wx = Math.round((o.x + V.off) / 8), bad = pxHash(wx * 3.7) > .93, on = bad ? (pxHash(Math.floor(now * 11) + wx) > .28 ? 1 : .15) : 1;   /* a few tired lamps flicker */
    if (o.x < -160 || o.x > VW + 160) continue; const a = on * Math.min(1, n * 1.25), C = pxlRGB(o.col);
    if (o.k === "lamp" || o.k === "flood") lamps.push(Object.assign(o, { a })), PXL.pts.push({ lamp:1, x:o.x, r:(o.k === "flood" ? 120 : 84) * z, k:.62 * a, c:C });
    else if (o.k === "shop"){ o.a = Math.min(1, n * 1.25); if (o.x + o.w / 2 > 0) PXL.pts.push({ x:o.x + o.w / 2, r:o.w * .8, k:.20 * o.a, c:C }); }
    else { o.a = a; PXL.pts.push({ x:o.x, r:50 * z, k:.24 * a, c:C }); } }
  for (const o of cars){ const inT = pxlInTunnel(q.dist + (o.x - q.playerX) / ppm), a = (inT ? .6 : n) * (o.fade === undefined ? 1 : o.fade);
    { const n0 = o.one && o.one[0], f0 = o.one && o.one[1]; if (!o.dead && !o.off && !(n0 && f0)) PXL.beams.push({ x:o.x + o.L * .42 * Math.cos(o.yaw || 0), len:(o.hero ? o.far ? 19 : 13 : 8.5) * (n0 || f0 ? .8 : 1) * ppm, lat:o.lat, k:(o.hero ? .62 : .46) * (n0 || f0 ? .5 : 1) * a, o, a, half:n0 ? -1 : f0 ? 1 : 0 }); }   /* one headlight left: half the light, on its own side */
    if (o.hero && a > .1) [[S.brakeTempR, .2], [S.brakeTemp, .8]].forEach(q => { const h = pxHeatOf(q[0] || 0); if (h > .08) PXL.pts.push({ x:o.x + (q[1] - .5) * o.L, r:26 * z, k:Math.min(.42, h * .8) * a, c:[255, 96, 30] }); });      /* hot discs light the road beside them */
    if (o.cop){ const f = Math.floor(now * 5 + (o.ph || 0)) % 2; o.fl = f; PXL.pts.push({ x:o.x, r:120 * z, k:.42 * Math.max(.4 * (o.fade === undefined ? 1 : o.fade), a), c:f ? [255,58,48] : [60,120,255], strobe:1 }); } }
  const flame = (S.flameUntil || 0) > (S.time || 0) && !!BACKFIRE[eng().id], hero = cars[cars.length - 1];
  if (window.BURN) BURN.points(PXL.pts, q, n, z); else if (S.engineFire && !S.wreck) PXL.pts.push({ x:q.playerX + hero.L * .3, r:95 * z, k:.5 * n, c:[255,130,44] });
  const fire = S.mode === "fire" && S.incidentDist ? q.playerX + (S.incidentDist - q.dist) * ppm : null;
  if (fire !== null && fire > -200 && fire < VW + 200) PXL.pts.push({ x:fire, r:170 * z, k:.5 * n, c:[255,140,50] });

  /* --- unlit ground sinks a little, so the lit parts carry the picture --- */
  { const y0 = Math.round(horizon), b = Math.max(3, Math.round(7 * z)); for (let i = 0; i < 10; i++){ c.fillStyle = "rgba(3,5,16," + (.019 * (i + 1) * n).toFixed(3) + ")"; c.fillRect(-6, y0 + i * b, VW + 12, i < 9 ? b : VH - y0 - i * b + 6); } }   /* in steps, or tall buildings show a line */
  pxlShadows(c, cond, q);

  /* --- the light picture --- */
  const M = PXL.cv || (PXL.cv = document.createElement("canvas")); if (M.width !== VW || M.height !== VH){ M.width = VW; M.height = VH; }
  const g = M.getContext("2d"), f0 = PXL.flash; g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.fillStyle = f0 ? "rgb(" + [84, 94, 112].map(v => Math.round(v * f0)).join() + ")" : "#000"; g.fillRect(0, 0, VW, VH);
  g.globalCompositeOperation = "screen"; g.imageSmoothingEnabled = false;
  /* rows that hold any light: only these are laid over the world, the dark rest costs nothing */
  let ly0 = f0 ? 0 : VH, ly1 = f0 ? VH : 0;
  const rows = (a, b) => { if (a < ly0) ly0 = a; if (b > ly1) ly1 = b; };
  const lay = () => { const y0 = Math.max(0, Math.floor(ly0)), h = Math.min(VH, Math.ceil(ly1)) - y0; if (h > 0) c.drawImage(M, 0, y0, VW, h, 0, y0, VW, h); };
  const put = (key, w, h, col, f, x, y, a) => { w = Math.round(w); h = Math.round(h); if (a < .03 || x > VW || x + w < 0) return; rows(y - 1, y + h + 1); pxlPut(g, pxlSpr(key, w, h, col, f), x, y, a); };
  const disc = (x, y, r, col, a, sq) => { const w = pxlStep(r * 2, 8), h = pxlStep(r * 2 * (sq || 1), 4); put("o", w, h, col, pxlRound, x - w / 2, y - h / 2, a); };
  for (const o of lamps){ const fl = o.k === "flood", w = (fl ? 250 : o.low ? 150 : 200) * z, ry = Math.round(roadH * (fl ? 1.35 : 1.12)), gy = o.gy;
    put("p", w, ry, o.col, pxlRound, o.x - w / 2, gy - ry * .16, .95 * o.a);                    /* pool over verge and road */
    const ch = gy - o.y + 6 * z; put("c", w * .74, ch, o.col, pxlCone, o.x - w * .37, o.y, o.a);   /* light falling through the air */
    if (cond === "fog"){ disc(o.x, o.y, (fl ? 66 : 46) * z, o.col, .16 * o.a); disc(o.x, o.y, (fl ? 34 : 18) * z, o.col, .42 * o.a); }      /* fog glows around a lamp */
    else disc(o.x, o.y, (fl ? 40 : 24) * z, o.col, .55 * o.a); }
  for (const o of glow){ if (o.k === "shop"){ const w = pxlStep(o.w * 1.25, 8); put("s", w, pxlStep(roadH * .8, 4), o.col, (u, v) => { const d = Math.abs(u - .5) * 2 / (.72 + v * .28); return d >= 1 ? 0 : (1 - d * d * d) * (1 - v) * .62; }, o.x + o.w / 2 - w / 2, o.gy - 2, o.a * .9); }
    else if (o.k === "neon"){ const p = .82 + .18 * Math.sin(now * 2.2 + o.x * .01) , fz = pxHash(Math.floor(now * 9) + Math.round((o.x + V.off) / 9)) > .96 ? .3 : 1; disc(o.x, o.y, 58 * z, o.col, .62 * o.a * p * fz); disc(o.x, o.gy + roadH * .28, 62 * z, o.col, .42 * o.a * p * fz, .38); }
    else if (o.k === "sign"){ disc(o.x, o.y, o.r || 46 * z, o.col, .40 * o.a, .7); disc(o.x, o.gy + 6 * z, 56 * z, o.col, .28 * o.a, .3); }
    else if (o.k === "signal"){ disc(o.x, o.y, 30 * z, o.col, .55 * o.a); disc(o.x - 6 * z, o.gy + roadH * .3, 70 * z, o.col, .46 * o.a, .46); } }
  for (const b of PXL.beams){ const o = b.o, h = pxlStep(lanePx * (o.hero ? b.half ? 1.35 : 2.5 : 1.9), 4), w = pxlStep(b.len, 8); if (o.x - 20 > VW) continue;
    const s = pxlSpr("b", w, h, o.lamp ? pxlWarm(o.lamp) : "#ffeecb", pxlBeam), ya = Math.abs(o.yaw || 0) > .05 ? o.yaw : 0, cy = Math.cos(ya), sy = Math.sin(ya), pr = Math.min(.42, lanePx / (3.4 * ppm)), bx = o.x + o.L * .44 * cy, by = o.gy - o.L * .035 - (o.air || 0) * .4 + (b.half || 0) * lanePx * .42 * cy + o.L * .44 * sy * pr;
    if (ya){ /* turned round in a spin: the light lies on the road where the nose points */
      const A = [cy, sy * pr, -sy / pr, cy], Y = [0, w].flatMap(u => [-h * .46, h * .54].map(v => by + A[1] * u + A[3] * v)); rows(Math.min(...Y) - 2, Math.max(...Y) + 2);
      g.save(); g.translate(Math.round(bx), Math.round(by)); g.transform(A[0], A[1], A[2], A[3], 0, 0); g.globalAlpha = Math.min(1, b.a * (b.half ? .72 : o.hero ? .92 : .66)); g.drawImage(s, 0, -Math.round(h * .46)); g.restore(); }
    else { rows(by - h * .46 - 2, by + h * .54 + 2); pxlPut(g, s, bx, by - h * .46, b.a * (b.half ? .72 : o.hero ? .92 : .66)); } }
  for (const o of cars){ const a = pxlInTunnel(q.dist + (o.x - q.playerX) / ppm) ? .7 : n, big = Math.abs(o.yaw || 0) > .5, cw = big ? Math.cos(o.yaw) : 1, sw = big ? Math.sin(o.yaw) * .3 : 0; if (o.rolls) continue;
    if (!o.dead && (!o.off || o.brake)) disc(o.x - o.L * .56 * cw, o.gy - 1 - o.L * .56 * sw, o.L * (o.brake ? .42 : .26), o.tailC || "#ff3a28", (o.brake ? .80 : .42) * a, .42);
    if (o.rev) disc(o.x - o.L * .62, o.gy + 1, o.L * .44, "#f0f4ff", .62 * a, .42);
    if ((o.amber || o.sig) && o.blink) for (const side of o.amber ? [-1, 1] : [o.sig]) for (const e of [-.50, .50])   /* right = the side nearest you */
      disc(o.x + o.L * e * cw, o.gy + o.L * e * sw + (side > 0 ? lanePx * .22 : -lanePx * .34), o.L * .26, "#ff9a28", (side > 0 ? .85 : .55) * a * o.blink, .46);
    if (o.cop){ const col = o.fl ? "#ff3428" : "#3a70ff", s = o.fl ? -1 : 1; disc(o.x + s * 34 * z, o.gy - 34 * z, 150 * z, col, .62 * Math.max(.45, a), .8); disc(o.x - s * 40 * z, o.gy + 4, 90 * z, o.fl ? "#3a70ff" : "#ff3428", .30 * a, .4); } }
  /* chasing police still out of view light the edge of the picture they come from */
  if (S.chase) for (const o of S.cops){ if (o.wreck) continue; const x = q.playerX + (o.dist - q.dist) * ppm; if (x > -10 || x < -900) continue; const f = Math.floor(now * 5 + o.phase) % 2; disc(-20, roadY0 - 26 * z, 150 * z, f ? "#ff3428" : "#3a70ff", .6 * n * (1 + x / 900), .9); }
  const part = onBike() ? .6 / Math.max(1, (PXL.ex || []).length) : 1;      /* a bike's pipes end side by side: one small fire, not one for each */
  if (flame) for (const [x, y, dx, dy] of PXL.ex || [[-.5, -.08, -1, 0]]){ const px = hero.x + (x + dx * .22) * hero.L;   /* backfire: at each pipe, and on the road below it */
    disc(px, hero.gy + (y + dy * .14) * hero.L, hero.L * .62, "#ffa04a", .95 * part * EXF.glow(), .8); disc(px, hero.gy + 2, hero.L * .95, "#ff9a40", .95 * part * EXF.glow() * Math.max(.3, 1 + y * 1.6), .45); }
  if (window.BURN) BURN.pools(disc, q, n, z);
  if (fire !== null) disc(fire, top - 30 * z, (170 + 14 * Math.sin(now * 13) + 10 * Math.sin(now * 7.7)) * z, "#ff8c32", .8 * n, .8);
  if (S.chase && S.wanted > 3) disc(q.playerX, hero.gy, hero.L * 1.1, "#f4f0dc", .75 * n, .34);           /* the helicopter's searchlight */
  g.globalAlpha = 1; RUSH.streak(g, M, ly0, ly1);
  c.globalCompositeOperation = "color-dodge"; lay();
  if (!lite && !PX.low){ c.globalCompositeOperation = "lighter"; c.globalAlpha = cond === "fog" ? .34 : .11 + .06 * Math.max(WEA.rain, WEA.steam); lay(); }   /* light hanging in the air; a slow phone goes without */
  c.globalAlpha = 1; c.globalCompositeOperation = "source-over";

  /* --- wet road: every light drips a broken streak towards you --- */
  if (wet && !lite){ const t = Math.floor(now * 9), streak = (x, y0, len, w, col, a) => { if (x < -8 || x > VW + 8 || a < .04) return; const C = pxlRGB(col).join();
      for (let i = 0; i < len; i += 2){ const u = i / len, r = pxHash(i * 3.1 + t * .7 + Math.round(x)); if (r < .16 + u * .3) continue; const ww = Math.max(1, Math.round(w * (.55 + r * .6))); c.fillStyle = "rgba(" + C + "," + (a * wet * (1 - u) * (.6 + r * .4)).toFixed(2) + ")"; c.fillRect(Math.round(x - ww / 2 + (r - .5) * 2), Math.round(y0 + i), ww, r > .7 ? 2 : 1); } };
    for (const o of glow) if (o.k === "shop"){ for (let i = 1; i < 4; i++) streak(o.x + o.w * i / 4, top + 1, roadH * .5, 5 * z, o.col, .24 * o.a); } else streak(o.x, top + 1, roadH * (o.k === "signal" || o.k === "neon" ? .95 : .8), 7 * z, o.col, .50 * o.a);
    for (const o of cars) if (!o.dead && !o.off){ streak(o.x - o.L * .46, o.gy + 1, lanePx * .8, 5, "#ff3a28", (o.brake ? .7 : .36)); streak(o.x + o.L * .46, o.gy + 1, lanePx * .9, 5, "#fff0c8", .5); }
  }
  pxlNature(c, q, E, V, n);
}

/* small living lights: fireflies, a falling star (moonlight on water is pwMoonPath in 61c) */
function pxlNature(c, q, E, V, n){
  const { VW, now, cond, horizon, dist } = q; if (cond !== "night") return; const b = PWS.biome(E, dist);
  const sn = E.sn; if ((sn === "summer" || sn === "spring") && PXL_NATURE.has(b.name)) for (let i = 0; i < 22; i++){ const near = i % 3 === 0, f = near ? 1.35 : .58, w = VW + 60, a = Math.sin(now * (1.1 + pxHash(i) * .9) + i * 2.4); if (a < .15) continue;
    const x = ((pxHash(i * 7.7) * w + Math.sin(now * .6 + i) * 10 - V.scroll * f) % w + w) % w - 30, y = (near ? q.bot + 10 + pxHash(i * 3.3) * 34 : q.top - 6 - pxHash(i * 3.3) * 34) + Math.sin(now * .9 + i * 1.7) * 5;
    c.fillStyle = "rgba(196,240,110," + (a * .22).toFixed(2) + ")"; c.fillRect(Math.round(x) - 2, Math.round(y) - 1, 5, 3); c.fillRect(Math.round(x) - 1, Math.round(y) - 2, 3, 5); c.fillStyle = "rgba(236,255,170," + a.toFixed(2) + ")"; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
  const cell = Math.floor(now / 9), t = (now / 9 - cell) * 9; if (pxHash(cell * 1.9) > .55 && t < .55){ const x = VW * (.15 + pxHash(cell * 2.3) * .45) + t * 190, y = horizon * (.08 + pxHash(cell * 4.1) * .18) + t * 62; for (let i = 0; i < 16; i++){ c.fillStyle = "rgba(226,236,255," + ((1 - i / 16) * (1 - t / .55)).toFixed(2) + ")"; c.fillRect(Math.round(x - i * 3), Math.round(y - i), 3, 1); } }
}

/* the world may use smaller pixels than the frame the cars are drawn in: bring the lights over */
function pxlToFrame(k){
  for (const p of PXL.pts){ p.x /= k; p.r /= k; } for (const b of PXL.beams){ b.x /= k; b.len /= k; } for (const o of PXL.cars){ o.x /= k; o.gy /= k; o.L /= k; if (o.air) o.air /= k; }
}
/* the same when the camera steps closer (65): k times larger, seen from the corner x0, y0 */
function pxlCloser(k, x0, y0){ for (const p of PXL.pts){ p.x = (p.x - x0) * k; p.r *= k; } for (const b of PXL.beams){ b.x = (b.x - x0) * k; b.len *= k; } for (const o of PXL.cars){ o.x = (o.x - x0) * k; o.gy = (o.gy - y0) * k; o.L *= k; if (o.air) o.air *= k; } }
/* light on a car at screen x: [brightness 0..1, tint r, g, b, tint strength] */
function pxlAt(x, lat, hero, base, self){
  let k = base, r = 0, g = 0, b = 0, w = 0;
  for (const p of PXL.pts){ const d = (x - p.x) / p.r; if (d <= -1 || d >= 1) continue; const a = p.k * (1 - d * d); k += a * (p.strobe ? .5 : p.lamp ? .56 : 1); r += p.c[0] * a; g += p.c[1] * a; b += p.c[2] * a; w += a; }
  for (const q of PXL.beams){ if (q.o === self || Math.abs(q.o.yaw || 0) > .5 || x < q.x + 6 || x > q.x + q.len || Math.abs(q.lat - lat) > .36) continue; k += q.k * (1 - (x - q.x) / q.len); }
  return [Math.min(1, k + PXL.flash * .6), w ? r / w : 0, w ? g / w : 0, w ? b / w : 0, w];
}
/* the dark of the night laid over a car, thinner in every strip a light reaches */
function pxlShade(g, D, ox, w, h, L, n, lat, hero, me){
  g.setTransform(D, 0, 0, D, 0, 0); g.globalCompositeOperation = "source-atop"; const base = 1 - n * (hero ? .50 : .56), st = Math.max(4, Math.round(L / 16)), warm = PXL.n > .2 && PXL.n < .6 && PXL.dusk;
  for (let i = 0, from = 0, was = null; i <= w; i += st){ const q = i + st > w ? null : pxlAt(ox + i + st / 2, lat, hero, base, me), a = q ? Math.round((1 - q[0]) * 14) / 14 : 0, t = q ? Math.round(Math.min(.30, q[4] * .34) * 20) / 20 : 0, now = q ? a + "|" + t + "|" + (t ? (q[1] >> 4) + "," + (q[2] >> 4) + "," + (q[3] >> 4) : "") : "end";
    if (was && was.id !== now){ if (was.a){ g.fillStyle = warm ? "rgba(46,18,34," + was.a.toFixed(3) + ")" : "rgba(7,11,30," + was.a.toFixed(3) + ")"; g.fillRect(from, 0, i - from, h); }
      if (was.t){ g.fillStyle = "rgba(" + was.c + "," + (was.t * .38).toFixed(3) + ")"; g.fillRect(from, 0, i - from, h); } }
    if (!was || was.id !== now){ from = i; was = { id:now, a, t, c:q ? [q[1] | 0, q[2] | 0, q[3] | 0].join() : "" }; } }
  if (PXL.air){ g.fillStyle = "rgba(" + PXL.air + ")"; g.fillRect(0, 0, w, h); }
  if (PXL.dusk && n < .9 && S.mode !== "tunnel"){ const v = g.createLinearGradient(w * .10, h * .30, w * .62, h * .86); v.addColorStop(0, "rgba(255,176,96,.34)"); v.addColorStop(.55, "rgba(255,150,84,.10)"); v.addColorStop(1, "rgba(255,150,84,0)"); g.fillStyle = v; g.fillRect(0, 0, w, h); }      /* the low sun stands on the left (pwSunX): roof and tail take its color */
  /* light from above lands on the roof and the hood: the flanks and sills keep more of the dark */
  { const v = g.createLinearGradient(0, h * .48, 0, h * .92); v.addColorStop(0, "rgba(7,11,30,0)"); v.addColorStop(1, "rgba(7,11,30," + (.30 * n).toFixed(3) + ")"); g.fillStyle = v; g.fillRect(0, Math.floor(h * .48), w, h); }
  g.globalCompositeOperation = "source-over";
}
/* 3, 5, 12: paint has a clear coat, rubber has none. The sky lies on the roof and the upper flanks as a soft band, brightest towards the sun
   (PXL.sun, the same one the shadows follow); in grey weather it is a dim, even sheen. Below the belt line the sky's color sinks in:
   sills, tires and plastic stay dull and cool, so a car takes the same warm-light, cool-shade grade as the world around it */
function pxlPaint(g, D, w, h, r, k){
  const top = r.roofY, belt = r.beltY, wy = r.wy > belt + 4 ? r.wy : h - (h - belt) * .3; if (!(belt > top + 3) || !(h > belt)) return;
  const s = PXL.sun, col = s ? s.col : "214,226,236", A = (s ? (PXL.dusk ? .12 : .22) * (.55 + s.k) : .10 * (1 + (PXL.wet || 0) * .6)) * k;
  g.setTransform(D, 0, 0, D, 0, 0); g.globalCompositeOperation = "source-atop";
  const near = s ? (s.u < .5 ? 0 : w) : 0, v = g.createLinearGradient(near, 0, w - near, 0);
  v.addColorStop(0, "rgba(" + col + "," + A.toFixed(3) + ")"); v.addColorStop(1, "rgba(" + col + "," + (A * (s ? .30 : .8)).toFixed(3) + ")"); g.fillStyle = v;
  /* glass and roof a little, the shoulder just under the belt line most: that panel faces the open sky */
  const band = (y0, y1, a) => { y0 = Math.floor(y0); y1 = Math.floor(y1); if (y1 <= y0) return; g.globalAlpha = a; g.fillRect(0, y0, w, y1 - y0); }, H = belt - top, F = wy - belt;
  band(top, top + H * .5, .26); band(top + H * .5, belt, .40); band(belt, belt + F * .14, 1); band(belt + F * .14, belt + F * .30, .62); band(belt + F * .30, belt + F * .44, .26);
  g.globalAlpha = 1; const y0 = Math.floor(belt + F * .5), u = g.createLinearGradient(0, y0, 0, h); u.addColorStop(0, "rgba(" + PXL.shc + ",0)"); u.addColorStop(1, "rgba(" + PXL.shc + "," + (.26 * k).toFixed(3) + ")"); g.fillStyle = u; g.fillRect(0, y0, w, Math.ceil(h - y0));
  g.globalCompositeOperation = "source-over";
}
/* the car while it spins or rolls (61o) stands in the same dark as every other car. Only its own lamps, a street lamp or another car's light brighten it, and only where they reach */
function pxlWreck(raw, c, cx, gy, L, w0, e){
  const inT = S.mode === "tunnel" && pxlInTunnel((S.distance || 0) + (cx - PXL.px) / PXL.ppm), n = inT ? .62 : PXL.n; if (n < .03 || S.mode === "dyno" || S.mode === "mechanic") return raw(c, cx, gy, L, w0, e);
  const D = PX.fine || 1, ox = Math.floor(cx - L * .80) - 2, oy = Math.floor(gy - L * 1.12) - 4, w = Math.ceil(L * 1.6) + 4, h = Math.ceil(L * 1.5) + 6, P = PXL.wr || (PXL.wr = document.createElement("canvas"));
  if (P.width < w * D || P.height < h * D){ P.width = pxlStep(w * D + 31, 32); P.height = pxlStep(h * D + 31, 32); }
  const g = P.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w * D, h * D); g.imageSmoothingEnabled = false; g.setTransform(D, 0, 0, D, 0, 0);
  const r = raw(g, cx - ox, gy - oy, L, w0, e), me = PXL.cars[PXL.cars.length - 1]; pxlShade(g, D, ox, w, h, L, n, S.lat || 0, true, me && me.hero ? me : null);
  c.globalAlpha = 1; c.drawImage(P, 0, 0, w * D, h * D, ox, oy, w, h);
  for (const k in r) if (Array.isArray(r[k])) r[k] = typeof r[k][0] === "number" ? [r[k][0] + ox, r[k][1] + oy] : r[k].map(p => [p[0] + ox, p[1] + oy]); else if (typeof r[k] === "number" && !/^(front|on)$/.test(k)) r[k] += k.slice(-1) === "Y" || k === "wy" ? oy : ox;
  const u = Math.max(1, Math.round(L / 46)), shine = (p, R, col, a) => { const s = pxlSpr("o", pxlStep(R * 2, 4), pxlStep(R * 2, 4), col, pxlRound); c.globalAlpha = Math.max(0, Math.min(1, a)); c.drawImage(s, Math.round(p[0] - s.width / 2), Math.round(p[1] - s.height / 2)); }, core = (p, cw, ch, col) => { c.fillStyle = col; c.fillRect(Math.round(p[0] - cw / 2), Math.round(p[1] - ch / 2), cw, ch); };
  const on = headlightsOn(true), gone = P3D.mine(), hu = P3D.car(CARS.now()), goneT = [hu[2] > 2, hu[2] > 3], f = r.front || 0;
  if (on && f > .05) (r.heads || []).forEach((p, i) => { if (gone[i]) return; core(p, u + 1, u + (f > .6 ? 1 : 0), "#fffbe6"); });
  if (on && f < -.05) (r.tails || []).forEach((p, i) => { if (!goneT[i]) core(p, u + 1, u, S.look.tailCol || "#ff3a2c"); });
  c.globalCompositeOperation = "lighter";
  if (on && f > .05) (r.heads || []).forEach((p, i) => { if (!gone[i]) shine(p, Math.min(13, L * (.07 + .04 * f)), S.look.lampCol || "#fff0c0", .28 + .26 * f); });
  if (on && f < -.05) (r.tails || []).forEach((p, i) => { if (!goneT[i]) shine(p, Math.min(7, L * .06), S.look.tailCol || "#ff3024", .42); });
  if (S.hazard) (f > 0 ? r.heads : r.tails || []).forEach(p => shine(p, Math.min(9, L * .07), "#ff9a28", .6 * BLINK.me()));
  c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; return r;
}
const PXL_BOX0 = { l:-.32, r:1.12, h:.82 }, pxlBox = (style, o) => { try { return pxSolidBox(style, { kit:o.kit, spoiler:o.spoiler, roofCargo:o.roofCargo, flat:o.flat }) || PXL_BOX0; } catch (e){ return PXL_BOX0; } };
const pxCarFineRaw = pxCarFine;
pxCarFine = function(c, x, gy, L, style, color, o){
  const mid = x + L / 2, inT = S.mode === "tunnel" && pxlInTunnel((S.distance || 0) + (mid - PXL.px) / PXL.ppm), n = inT ? .62 : PXL.n;
  const fade = o.fade === undefined ? 1 : o.fade, dark = n >= .03, gloss = PX.low || L < 18 || inT || dark && !PXL.dusk && !PXL.wet || !dark && o.flame || !o.plume && (window.__fpsNow || 60) < 48 ? 0 : PXL.gloss || 0;      /* a flame in daylight reaches out of the car's own picture: that car goes without */      /* a phone that is behind keeps it for your own car only */
  if (!dark && !gloss && fade > .99 || !(L > 0) || S.mode === "dyno" || S.mode === "mechanic") return pxCarFineRaw(c, x, gy, L, style, color, o);
  /* the car's own picture has to hold all of it: the box the drawing really fills (pxSolidBox in 61g, kept per body) with a margin for pitch and bounce, never less than before */
  const bx = o.own ? { l:-.75, r:1.45, h:1.1 } : pxlBox(style, o), D = PX.fine || 1, ox = Math.min(Math.floor(x - L * .32) - 2, Math.floor(x + bx.l * L) - 4), oy = Math.min(Math.floor(gy - L * .82) - 4, Math.floor(gy - bx.h * L) - 6), w = Math.max(Math.floor(x - L * .32) + Math.ceil(L * 1.44) + 2, Math.ceil(x + bx.r * L) + 4) - ox, h = Math.floor(gy - L * .82) + Math.ceil(L * .96) + 2 - oy;
  let P = PXL.pool[PXL.used]; if (!P) P = PXL.pool[PXL.used] = document.createElement("canvas"); PXL.used = Math.min(PXL.used + 1, 23);
  if (P.width < w * D || P.height < h * D){ P.width = pxlStep(w * D + 31, 32); P.height = pxlStep(h * D + 31, 32); }
  const g = P.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w * D, h * D); g.imageSmoothingEnabled = false; g.setTransform(D, 0, 0, D, 0, 0);
  const lit = o.lights, r = pxCarFineRaw(g, x - ox, gy - oy, L, style, color, dark && o.flame ? Object.assign({}, o, { flame:false }) : o), me = PXL.cars.find(q => Math.abs(q.x - mid) < 3 && Math.abs(q.gy - (q.air || 0) - gy) < 4) || null, hero = !!(me && me.hero), lat = me ? me.lat : 0;
  if (dark) pxlShade(g, D, ox, w, h, L, n, lat, hero, me);
  if (gloss) pxlPaint(g, D, w, h, r, gloss);
  g.globalCompositeOperation = "source-over";
  /* its reflection in the wet road, in strips that shiver */
  if (PXL.wet > .1 && !(PX.low || PX.coarse > 1) && !(me && me.air > 1)){ const n = 6, sh = L * .30 / n, m = Math.floor(w * .13), t = Math.floor(PXL.now * 8); c.save(); c.translate(0, gy); c.scale(1, -.62);
    /* rough water: each strip its own strength and its own sway, more of both the further it is from the tires */
    for (let i = 0; i < n; i++){ const u = i / n, rough = pxHash(i * 3.7 + t * .31 + mid * .013); c.globalAlpha = .46 * PXL.wet * fade * (1 - u) * (1 - u * .4) * (.62 + .38 * rough); c.drawImage(P, m * D, (gy - oy - (i + 1) * sh) * D, (w - m * 2) * D, sh * D, ox + m + Math.round(Math.sin(PXL.now * 5 + i * 1.9 + mid * .02) * (1 + i * .55) + (rough - .5) * u * 3) / D * 1.5, -(i + 1) * sh, w - m * 2, sh); } c.restore(); }
  c.globalAlpha = fade; c.drawImage(P, 0, 0, w * D, h * D, ox, oy, w, h); c.globalAlpha = 1;
  const mv = p => [p[0] + ox, p[1] + oy, ...p.slice(2)]; for (const k in r) if (k === "ind") for (const e in r.ind) r.ind[e] = r.ind[e].map(mv); else if (Array.isArray(r[k])) r[k] = typeof r[k][0] === "number" ? mv(r[k]) : r[k].map(mv); else r[k] += k.slice(-1) === "Y" || k === "wy" ? oy : ox;
  if (!dark) return r;
  /* the car's own lamps, back at full strength */
  const lamps = r.lamps || [[r.noseX - L * .04, gy - L * .20]], tail = r.tail || [r.tailX + 2, gy - L * .20], u = Math.max(1, Math.round(L / 46)), shine = (p, R, col, a) => { const s = pxlSpr("o", pxlStep(R * 2, 4), pxlStep(R * 2, 4), col, pxlRound); c.globalAlpha = Math.min(1, a) * fade; c.drawImage(s, Math.round(p[0] - s.width / 2), Math.round(p[1] - s.height / 2)); }, core = (p, cw, ch, col) => { c.globalAlpha = fade; c.fillStyle = col; c.fillRect(Math.round(p[0] - cw / 2), Math.round(p[1] - ch / 2), cw, ch); };
  const lc = o.lampCol || "#fff0c0", dead = (o.damage || 0) > 55, on = lit || inT, noTail = o.hazard && !o.speed && !lit;
  if (on) lamps.forEach((p, i) => { core(p, u + 1, u, "#fffbe6"); });
  if (on || o.brake) if (!noTail) core(tail, u, u + 1, o.tailCol ? pxShade(o.tailCol, o.brake ? .3 : 0) : o.brake ? "#ff6a50" : "#ff3a2c");
  if (o.cabCol && r.cab && n > .1) { c.globalCompositeOperation = "lighter"; shine(r.cab, L * .13, o.cabCol, .34 * n * (1 - (o.tint || 0) * .6)); c.globalCompositeOperation = "source-over"; }
  c.globalCompositeOperation = "lighter";
  if (on) lamps.forEach((p, i) => { shine(p, Math.min(i ? 9 : 13, L * (i ? .10 : .14)), lc, .50 * Math.max(.45, n)); });
  if ((on || o.brake) && !noTail) shine(tail, Math.min(o.brake ? 16 : 9, L * (o.brake ? .17 : .09)), o.tailCol || "#ff3024", o.brake ? .85 : .55);
  const sig = o.hazard || o.signal ? o.blink !== undefined ? o.blink : BLINK.lv(style, o.time) : 0;
  if (sig) for (const sd of o.hazard ? [-1, 1] : [o.signal]) for (const p of r.ind ? sd > 0 ? r.ind.right : r.ind.left.slice(0, 1) : [lamps[sd > 0 ? 0 : lamps.length - 1], tail]) if (p) shine(p, Math.min(10, L * .085), "#ff9a28", (sd > 0 ? .80 : .50) * sig);
  if (hero && r.ex) PXL.ex = r.ex.map(p => { const q = Math.hypot(p[2], p[3]) || 1; return [(p[0] - mid) / L, (p[1] - gy) / L, p[2] / q, p[3] / q]; });
  if (o.flame && r.ex) r.ex.forEach((p, i) => { shine(p, Math.min(18, L * .15), "#ffa04a", .8 * EXF.glow()); if (o.plume) return; const q = Math.hypot(p[2], p[3]) || 1; c.globalCompositeOperation = "source-over"; c.globalAlpha = fade; EXF.tongue(c, p[0], p[1], p[2] / q, p[3] / q, L, 1, { i, night:true }); c.globalCompositeOperation = "lighter"; });      /* the night must not dull a flame: it goes on after the dark */
  if (o.reverse) shine(r.rev || tail, Math.min(11, L * .10), "#eef4ff", .80);
  if (r.bar && r.bar.length && o.police !== 0){ const f = Math.floor((o.time || 0) * 4) % 2; r.bar.forEach((p, i) => { if ((f === 1) === (i === (r.barOn1 || 0))) shine(p, L * .34, r.bar.length > 1 && (r.barRed === i) ? "#ff3428" : "#3a70ff", .8); }); }
  c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; return r;
};
