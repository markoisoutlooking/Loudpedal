/* ================================================================
   SMASH, drawn: tire smoke, black marks, a tire bursting, sparks from
   a bare rim, wreckage, and the car itself spinning or rolling over.
   Rules are in 39-smash.js. Everything lives at a place on the road
   (metres along, metres up, lane), so it stays behind when you leave.
   ================================================================ */
let PX_BARE = 0;                                          /* 1 while a wheel without its tire is drawn (61, 61g) */
/* a wheel picture with everything outside the rim removed */
const SM_BARE = new WeakMap();
function pxBareOf(p, R, rad){
  let v = SM_BARE.get(p); if (v) return v;
  const W = p.width, q = (v = pxCanvas(W, p.height)).getContext("2d"); v.R = p.R; q.drawImage(p, 0, 0); const im = q.getImageData(0, 0, W, p.height), D = im.data;
  for (let y = 0; y < p.height; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - R, y - R) > rad + .4) D[(y * W + x) * 4 + 3] = 0;
  q.putImageData(im, 0, 0); SM_BARE.set(p, v); return v;
}
/* how far a corner drops without its tire, as a lean about the other axle */
function smSag(r, px, wr, wk, o){
  const i = o.flat.at === "f" ? 1 : 0, a = r.wheels[i], b = r.wheels[1 - i], K = PX_RIMS[wk] || PX_RIMS.five, rr = Math.min(.88, K.rr * (o.rimSize || 1)), w = wr * (a[2] || 1);
  const xa = px + a[0], xb = px + b[0], left = 1 - clamp(o.flat.wear / SMASH.RIM, 0, 1);
  return { i, rr, x:xb, m:w * (1 - rr) * (1 - left * .22) / (xa - xb) };
}
/* what is left of a burst tire: a torn, folded band on the rim that sheds pieces until the rim is bare, and loose strips that flail while it turns */
function smRags(c, wr, rr, rot, wear, speed, U){
  const left = 1 - wear / SMASH.RIM; if (left <= 0) return; const fast = Math.abs(speed || 0) > 7, t = fast ? Math.floor(performance.now() / 45) * 2.4 : rot, gap = 1 - rr, n = Math.max(24, Math.round(wr * 6.3 / U)), dot = (ca, sa, q, col, m) => { c.fillStyle = col; c.fillRect(Math.round(ca * q - m / 2), Math.round(sa * q - m / 2), m, m); };
  for (let i = 0; i < n; i++){ const a = i / n * 6.2832, l = a - rot, h = .5 + .5 * Math.sin(l * 3 + 1.1) * Math.cos(l * 5 + .4), torn = pxHash(Math.floor(((l % 6.2832) + 6.2832) % 6.2832 * 4.2) * 3.7); if (torn > .30 + left * .52) continue;
    const ca = Math.cos(a), sa = Math.sin(a), th = gap * (.16 + .34 * h) * (.35 + .65 * left) * (sa > .75 ? .55 : 1); for (let q = wr * (rr - .01); q <= wr * (rr + th); q += U) if (sa * q <= wr * (rr + .02)) dot(ca, sa, q, q > wr * (rr + th) - U * 1.5 ? "#3b4049" : (i + Math.round(q)) % 5 ? "#15171c" : "#23262d", U + (U > 1 ? 1 : 0)); }
  for (let k = 0, m = Math.ceil(left * 4); k < m; k++){ const a0 = t + k * 1.57 + pxHash(k * 3.1), span = .30 + pxHash(k * 5.7) * .45;
    for (let a = 0; a < span; a += 1.1 / wr){ const e = a / span, r1 = wr * (rr + gap * (fast ? .5 + .75 * e : .55 - .2 * e)), ca = Math.cos(a0 + a), sa = Math.sin(a0 + a); if (sa * r1 > wr * (rr + .04)) continue; dot(ca, sa, r1, e > .8 ? "#3a404a" : "#17191f", Math.max(U, Math.round(wr * (.09 - .04 * e)))); } }
  /* the wire of the bead, bent out of it */
  if (left > .3){ c.strokeStyle = "#8b929c"; c.lineWidth = Math.max(1, U * .8); c.beginPath(); c.arc(0, 0, wr * (rr + gap * .30), rot + 3.6, rot + 4.5); c.stroke(); }
}

/* ---- smoke: a few billows painted once per size, then only copied. Lit from above, hard pixel edge ---- */
const SM_PUFF = new Map(), SM_STEPS = 9;
function smPuff(kind, step, D, night){
  const key = kind + "|" + step + "|" + D + (night ? "n" : ""); let v = SM_PUFF.get(key); if (v) return v;
  const dust = kind >= 3, sd = kind * 17.3, r = Math.round((3 + step * step * .42 + step * 1.6) * D), W = r * 2 + 3, q = (v = pxCanvas(W, W)).getContext("2d"), im = q.createImageData(W, W), Q = im.data, B = [];
  for (let i = 0; i < 9; i++){ const a = i * 2.4 + pxHash(sd + i) * 1.4, d = i ? .30 + pxHash(sd + i * 3) * .26 : 0; B.push([Math.cos(a) * d, Math.sin(a) * d * .85, i ? .30 + pxHash(sd + i * 7) * .20 : .52]); }
  const tone = dust ? [[202, 188, 162], [176, 160, 132], [146, 130, 105], [118, 104, 84]] : [[246, 248, 251], [219, 224, 231], [184, 191, 201], [146, 154, 167]]; if (night) for (const q of tone){ q[0] = q[0] * .50 + 4; q[1] = q[1] * .52 + 6; q[2] = q[2] * .60 + 12; }      /* only the street lights reach it */
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++){ const X = (x - r - 1) / r, Y = (y - r - 1) / r; let h = -1, li = 0;
    for (const b of B){ const dx = X - b[0], dy = Y - b[1], z = b[2] * b[2] - dx * dx - dy * dy; if (z > 0){ const s = Math.sqrt(z); if (s > h){ h = s; li = (-dy * .85 - dx * .35 + s * .55) / b[2]; } } }
    if (h < 0) continue; const e = Math.min(1, h / .24), dith = ((x & 1) * 2 + (y & 1) * 3 & 3) / 4; if (e < .55 && e < dith * .8) continue;                /* ragged, dotted rim */
    const n = clamp(Math.floor((1.02 - li) * 2.3 + (dith - .4) * .55), 0, 3), t = tone[n], j = (y * W + x) * 4; Q[j] = t[0]; Q[j+1] = t[1]; Q[j+2] = t[2]; Q[j+3] = 110 + 120 * e; }
  q.putImageData(im, 0, 0); if (SM_PUFF.size > 200) SM_PUFF.clear(); SM_PUFF.set(key, v); return v;
}

const smFx = window.smFx = (() => {
  let smoke = [], bits = [], marks = [], due = 0, kick = [], last = 0, lastMark = null, rimDue = 0;
  const R = Math.random, rnd = (a, b) => a + R() * (b - a), most = () => PX.low || PX.coarse > 1 || (window.__fpsNow || 60) < 42 ? 46 : 92;
  /* at: metres along the road, h: metres up, lat: lane; the wind of the car carries it on for a moment */
  function puff(at, h, lat, vx, vh, r0, r1, life, a, dust, front){ if (smoke.length >= most()) smoke.shift(); smoke.push({ at, h, lat, vx, vh, r0, r1, t:0, life, a, k:(dust ? 3 : 0) + Math.floor(R() * 3), front }); }
  /* solid pieces: they fly, bounce and lie on the road */
  function bit(at, h, lat, vx, vh, w, l, col, o){ if (bits.length > 150) bits.shift(); bits.push(Object.assign({ at, h, lat, vx, vh, vl:rnd(-.5, .5), w, l, col, rot:R() * 6, vr:rnd(-16, 16), t:0, life:9, rest:0 }, o)); }
  /* a part you can recognize (61o0) */
  const part = (at, h, lat, vx, vh, col, shape, life) => bit(at, h, lat, vx, vh, .1, .4, col, { shape, life:life || 20, tw:R() * 6, tr:rnd(3, 13) * (R() < .5 ? -1 : 1) / (1 + smPieces.LONG[shape] * 2), vr:rnd(-9, 9) / (1 + smPieces.LONG[shape] * 2), size:rnd(.9, 1.1) });
  const spark = (at, h, lat, vx, vh) => bit(at, h, lat, vx, vh, .05, .05, "", { spark:1, life:rnd(.18, .55), t0:R() });
  const paint = () => (S.look && S.look.paint) || "#8a939e", half = () => heroLenNow() / 2;

  function blow(end, v){ kick.push({ kind:"blow", end, v }); }
  function hit(impact, side, rear){ kick.push({ kind:"hit", n:clamp(impact / 22, .1, 1.3), side, rear }); }
  function slam(q, f){ kick.push({ kind:"slam", q, n:f }); }
  function fire(k, hero, e, heroGY){
    const v = Math.abs(S.speed), lat = S.lat + .04, X = x => S.distance + (x - e.playerX) / e.ppm;
    if (k.kind === "blow"){
      /* a bang, not a cloud: the air blows a little road dust away low and behind, the tread comes off in strips, and the rim meets the road. No smoke (the owner): the car stays in sight */
      const at = X(k.end === "f" ? hero.wxF : hero.wxR);
      if (S.cond !== "rain" && S.cond !== "storm" && S.cond !== "snow") for (let i = 0; i < 8; i++) puff(at + rnd(-.35, .15), rnd(.03, .12), lat, v * rnd(.35, .7) + rnd(-3, 2), rnd(.1, .6), .10, rnd(.28, .48), rnd(.30, .55), .42, 1, 0);
      if (v > 4) for (let i = 0; i < 16; i++) spark(at + rnd(-.2, .1), .05, lat, v * rnd(.2, .7), rnd(.4, 3));
      for (let i = 0; i < 26; i++){ const a = rnd(.1, 3.0), s = rnd(2, 9), big = i < 9; bit(at, .32, lat, v * rnd(.55, .95) + Math.cos(a) * s, Math.sin(a) * s * .8 + 1, big ? rnd(.10, .16) : rnd(.04, .08), big ? rnd(.28, .62) : rnd(.06, .15), big ? "#1b1e24" : "#2a2e36", { edge:"#454c58", life:big ? 14 : 6, bow:big ? rnd(.25, .6) : 0 }); }
      for (let i = 0; i < 6; i++) bit(at, .3, lat, v * .7 + rnd(-6, 6), rnd(1, 6), .02, .16, "#9aa4b1", { life:4 });
    } else if (k.kind === "hit"){
      const at = S.distance + (k.side ? rnd(-.3, .6) : half() * (k.rear ? -.92 : .92)), n = k.n;      /* glass, chips and bumpers: scrap, when they really come off */
      for (let i = 0; i < 10 * n; i++) spark(at, rnd(.2, .7), lat, v * rnd(.4, 1), rnd(0, 4.5));
      for (let i = 0; i < 9 * n; i++) puff(at + rnd(-.3, .3), rnd(.1, .7), lat, v * .5 + rnd(-1, 1), rnd(.2, 1.2), .15, rnd(.35, .7), rnd(.4, .9), .42, 1, R() < .3);
    } else {
      const roof = k.q === 2; for (let i = 0; i < 14 * k.n; i++) puff(S.distance + rnd(-1, 1) * half(), .1, lat, v * .45, rnd(.3, 1.4), .2, rnd(.5, 1), rnd(.6, 1.2), .5, 1, R() < .25);
      for (let i = 0; i < (roof ? 26 : 14) * k.n; i++) spark(S.distance + rnd(-.8, .8) * half(), .06, lat, v * rnd(.3, .9), rnd(.5, 4));
      const q = P3D.car(CARS.now()); if (q[0] > 2 || q[1] > 2 || q[2] > 2 || q[3]) for (let i = 0; i < 12 * k.n; i++) bit(S.distance + rnd(-.6, .4) * half(), rnd(.3, 1), lat, v * rnd(.4, 1) + rnd(-2, 2), rnd(1, 5), .035, .035, R() < .5 ? "#dcecf4" : "#8fb2c4", { life:7, glass:1 });
      if (R() < .8) part(S.distance + rnd(-.8, .8) * half(), .6, lat, v * .8 + rnd(-2, 2), rnd(2.5, 6), paint(), smPieces.pick(half() < 1.5 ? "bike" : "car", roof ? 3 : 1));
    }
  }
  /* what came off a car just now: was and h are its hurt before and after (61d2). Lamps and windows throw glass when the picture shows them broken, paint chips where a panel bends,
     and a bumper is on the road only once it is gone from the car. For your car and for anybody else's (99a1) */
  function scrap(at, lat, v, col, was, h, len){
    let g = 0; [[0, .46], [1, 0], [2, -.46], [3, 0]].forEach(([e, x]) => { if (!(h[e] > was[e])) return; const X = at + x * len, m = e === 3 ? 22 : h[e] > 2 ? 8 + 5 * h[e] : e === 0 && h[0] === 2 ? 6 : 0; g = Math.max(g, m / 28);
      for (let i = 0; i < m; i++) bit(X + (e === 1 || e === 3 ? rnd(-.9, .9) : rnd(-.2, .2)), e === 3 ? rnd(.8, 1.3) : rnd(.5, 1.0), lat, v * rnd(.5, 1.1) + rnd(-3, 3), rnd(.5, 5), .035, .035, R() < .5 ? "#dcecf4" : "#8fb2c4", { life:7, glass:1 });
      const kind = len < 3 ? "bike" : "car"; let had = ""; if (h[e] > 1 && e < 3) for (let i = 0; i < 1 + h[e]; i++) part(X + rnd(-.35, .35), rnd(.25, .95), lat, v * rnd(.5, 1.0) + rnd(-3, 3), rnd(1.5, 5), col, had = smPieces.pick(kind, e, 0, had), 16);
      if (h[e] > 3) for (let i = 0; i < (kind === "bike" ? 2 : 1); i++) part(X, kind === "bike" ? rnd(.4, .8) : .35, lat, v * rnd(.6, .9), rnd(1.6, 4), col, had = smPieces.pick(kind, e, 1, had), 22); });
    if (h[4] & 1 && !(was[4] & 1) && !(h[0] > was[0])){ g = Math.max(g, .4); for (let i = 0; i < 8; i++) bit(at + len * .46, rnd(.5, .8), lat, v * rnd(.5, 1.1) + rnd(-2, 2), rnd(.5, 4), .035, .035, "#dcecf4", { life:7, glass:1 }); }
    if (g && window.sfx) sfx("glass", { gain:clamp(g, .3, 1) * clamp(1.15 - Math.abs(at - S.distance) / 70, 0, 1), delay:.03 }); }
  let seen = null, steam = 0, cost = 14, paid = 0;      /* cost: milliseconds a quick picture of the car takes on this phone */

  /* what the car gives off right now. Called once per drawn frame with where its wheels are on screen */
  function car(hero, e, heroGY, dt){
    if (S.pull && S.pull.next && !onBike()) smTurn.ahead(heroLenNow() * e.ppm * (1 + (S.lat || 0) * .10));      /* on its way to a door: get the turn ready */
    if (S.uiPaused || S.replayActive) { kick.length = 0; return; }
    for (const k of kick) fire(k, hero, e, heroGY); kick.length = 0;
    { const c = CARS.now(), h = P3D.car(c), d = S.damage; if (seen && seen.c === c && d >= seen.d && !DBG.god) scrap(S.distance, S.lat + .04, Math.abs(S.speed), paint(), seen.h, h, heroLenNow()); seen = { c, h, d };
      /* a holed radiator in a bent nose: it steams there while the engine is warm */
      if (S.coolantLow && h[0] > 1 && !eng().electric && (S.temp || 0) > 70 && (steam += dt * (S.engineOn ? 7 : 3)) >= 1){ steam = 0; puff((hero.noseX - e.playerX) / e.ppm + S.distance - .35, .75, S.lat + .04, Math.abs(S.speed) * .55, rnd(.7, 1.2), .10, rnd(.35, .6), rnd(.7, 1.2), .5, 0, 1); } }
    const v = Math.abs(S.speed), X = x => S.distance + (x - e.playerX) / e.ppm, lat = S.lat + .03, wet = WEA.wet > .3, snow = S.cond === "snow", dirt = S.offroad || (S.mode === "offroad" || S.mode === "rally") && !(window.TRAVEL && TRAVEL.paved(S.distance));
    const w = S.wreck, fwd = S.drivetrain === "fwd", awd = S.drivetrain === "awd", peel = S.time < S.peelUntil && S.throttle > .4;
    let rate = 0, size = 1, life = 1, ends = [fwd ? hero.wxF : hero.wxR]; if (awd) ends = [hero.wxR, hero.wxF];
    if (w){ if (w.kind === "spin" && !w.fall){ ends = [hero.wxR, hero.wxF]; if (dirt) rate = 40 * Math.sqrt(1 - w.t / w.dur); } }      /* no tire smoke in a crash (the owner, Dec 26): only black marks on the road, and dust off it */
    else if (S.burnout){ const k = clamp(S.burnT / 1.4, .25, 1); rate = (30 + 14 * S.throttle) * k; size = 1 + 1.0 * k + S.burnHeat * .6; life = 1.6 + 1.5 * k; }
    else if (peel){ rate = 34; size = 1.3; life = 1.5; }
    else if (S.lockF > .5 || S.lockR > .5){ rate = 20; size = .8; ends = S.lockF > .5 ? S.lockR > .5 ? [hero.wxF, hero.wxR] : [hero.wxF] : [hero.wxR]; }
    else if (Math.abs(S.slideA || 0) > .30 && v > 8 || S.slip > .6 && v > 1){ rate = 24 * clamp(S.slip + Math.abs(S.slideA || 0), .5, 1.3); size = 1.05; life = 1.15; if (Math.abs(S.slideA || 0) > .3) ends = [hero.wxR]; }
    if (wet){ rate *= .35; life *= .6; } if (snow){ rate *= .3; }
    due = Math.min(6, due + rate * dt);
    while (due >= 1){ due--; const x = ends[Math.floor(R() * ends.length)], still = v < 3;
      /* thrown off the back of the tread, then it billows up round the arch and drifts */
      puff(X(x) - rnd(.05, .3), rnd(.03, .22), lat, still ? rnd(-6.5, -.6) : v * rnd(.10, .35) - rnd(0, 1.5), rnd(.15, .75) + (still ? .25 : 0), .14, rnd(.55, 1.05) * size, rnd(.9, 1.5) * life, dirt ? .6 : .70, dirt, R() < .42); }
    /* rubber left behind */
    const lay = S.burnout || peel || w && w.kind === "spin" && !w.fall || S.lockF > .5 || S.lockR > .5 || Math.abs(S.slideA || 0) > .3 && v > 8 || S.slip > .7 && v > 1;
    if (lay && !snow && !dirt && !S.airborne){
      if (S.burnout) ends.forEach(x => { const at = X(x), m = marks.find(q => q.burn && Math.abs(q.a - at) < .5 && Math.abs(q.la - S.lat) < .06); if (m){ m.k = Math.min(1, m.k + dt * .5); m.b = Math.max(m.b, at + .16); m.a = Math.min(m.a, at - .20); } else put({ a:at - .20, b:at + .16, la:S.lat, lb:S.lat, k:.2, burn:1 }); });
      else { const at = X(ends[0]); if (lastMark && Math.abs(at - lastMark.at) < 6){ if (at - lastMark.at > .35){ put({ a:lastMark.at, b:at, la:lastMark.lat, lb:S.lat, k:peel ? .9 : .62 }); lastMark = { at, lat:S.lat }; } } else lastMark = { at, lat:S.lat }; }
    } else lastMark = null;
    /* a bare rim: a stream of sparks and a scratched line */
    if (S.flatTire && S.blownWheel && !w && v > 2.5){
      const x = S.blownWheel === "f" ? hero.wxF : hero.wxR, m = clamp(S.rimWear / SMASH.RIM, 0, 1), at = X(x);
      rimDue = Math.min(14, rimDue + dt * (dirt || wet ? .35 : 1) * m * m * clamp(v, 5, 34) * 5); while (rimDue >= 1){ rimDue--; spark(at - rnd(0, .12), .03, lat, v * rnd(.35, .8), rnd(.2, 2.6)); }
      if (m < 1 && R() < dt * 5) bit(at, .4, lat, v * rnd(.4, .8), rnd(1, 4.5), rnd(.03, .07), rnd(.14, .36), "#1b1e24", { edge:"#454c58", life:7, bow:.4 });
      if (R() < dt * 9 * (1 - m * .6)) puff(at - .1, .1, lat, v * .3, .4, .12, .45, .8, .4, m > .8, 1);
      if (!dirt && !snow && m > .55){ if (scr && at - scr.at < 6 && at > scr.at){ if (at - scr.at > .5){ put({ a:scr.at, b:at, la:scr.lat, lb:S.lat, k:.8, rim:1 }); scr = { at, lat:S.lat }; } } else scr = { at, lat:S.lat }; }
    } else scr = null;
    if (w && w.kind === "roll" && Math.abs(((w.ang / Math.PI) % 2 + 2) % 2 - 1) < .3 && v > 3) for (let i = 0; i < 2; i++) spark(S.distance + rnd(-.7, .7) * half(), .05, lat, v * rnd(.4, .9), rnd(.2, 2.4));
  }
  let scr = null;
  function put(m){ marks.push(m); if (marks.length > 220) marks.shift(); }

  function move(dt){
    for (let i = smoke.length - 1; i >= 0; i--){ const p = smoke[i]; p.t += dt; if (p.t > p.life || p.at < S.distance - 45){ smoke.splice(i, 1); continue; } p.at += p.vx * dt; p.h += p.vh * dt; p.vx += (-.35 - p.vx) * (1 - Math.exp(-dt * 1.7)); p.vh += (.42 - p.vh) * (1 - Math.exp(-dt * 1.2)); }
    for (let i = bits.length - 1; i >= 0; i--){ const p = bits[i]; p.t += dt; if (p.t > p.life || p.at < S.distance - 45){ bits.splice(i, 1); continue; } if (p.rest) continue;
      p.at += p.vx * dt; p.h += p.vh * dt; p.lat += p.vl * dt * .24; p.rot += p.vr * dt; if (p.tr) p.tw += p.tr * dt; p.vh -= (p.spark ? 7 : G) * dt;
      if (p.h <= 0 && p.vh < 0){ p.h = 0; if (p.spark){ p.vh *= -.35; p.vx *= .7; } else { p.vh *= -.38; p.vx *= .62; p.vr *= .5; p.vl *= .5; if (p.tr) p.tr *= .55; if (Math.abs(p.vh) < .5 && Math.abs(p.vx) < 1.2){ p.rest = 1; p.vh = 0; p.flat = 1; } } } }
  }
  const G = 9.81;
  /* near = false: behind the car, true: in front of it */
  function draw(c, e, near){
    const now = performance.now() / 1000; if (!near){ const dt = S.uiPaused ? 0 : Math.min(.05, last ? now - last : .016) * SMASH.slow(); last = now; if (dt) move(dt); while (marks.length && marks[0].b < S.distance - 60) marks.shift(); }
    if (!smoke.length && !bits.length) return;
    const D = PX.fine || 1, sc = e.ppm / 24, Y = p => e.ground(p.at) + p.lat * e.lanePx - p.h * e.ppm; c.save(); c.scale(1 / D, 1 / D);
    for (const p of bits){ if ((p.lat > S.lat + .02) !== near) continue; const x = e.onX(p.at), y = Y(p); if (x < -30 || x > e.VW + 30) continue;
      /* the first instant: air tearing out of the tire, a white jagged core for a few frames */
      if (p.spark){ const k = p.t / p.life; c.fillStyle = k < .35 ? "#fff6cf" : k < .7 ? "#ffbe3a" : "#e2641e"; const l = Math.max(1, Math.round(Math.hypot(p.vx - S.speed, p.vh) * .022 * e.ppm * D / 3)), a = Math.atan2(-p.vh, p.vx - S.speed); for (let i = 0; i < l; i++) c.fillRect(Math.round(x * D - Math.cos(a) * i), Math.round(y * D - Math.sin(a) * i), k < .5 ? 2 : 1, k < .5 ? 2 : 1); continue; }
      if (p.glass){ if (!p.rest && (Math.floor(p.t * 22 + p.rot) & 1)) continue; c.fillStyle = p.col; const m = Math.max(1, Math.round(p.w * e.ppm * D)); c.fillRect(Math.round(x * D), Math.round(y * D) - m, m, m); continue; }
      if (p.shape){ smPieces.draw(c, p, Math.round(x * D), Math.round(y * D), e.ppm * D, D); continue; }
      const L = p.l * e.ppm * D, H = Math.max(D, p.w * e.ppm * D), a = p.flat ? 0 : Math.round(p.rot * 2.546) / 2.546, ca = Math.cos(a), sa = Math.sin(a), n = Math.max(1, Math.ceil(L / D)), m = Math.max(D, Math.round(p.flat ? H * .5 : H));
      for (const [col, dy] of p.edge ? [[p.edge, -D], [p.col, 0]] : [[p.col, 0]]){ c.fillStyle = col; for (let i = 0; i <= n; i++){ const u = i / n - .5, z = u * L, b = (p.bow || 0) * L * (u * u * 4 - .5) * (p.flat ? .3 : 1), mm = p.bow ? Math.max(D, Math.round(m * (1 - Math.abs(u) * .8))) : m; c.fillRect(Math.round(x * D + ca * z - sa * b - mm / 2), Math.round(y * D + sa * z + ca * b - mm) + dy, mm, mm); } } }
    for (const p of smoke){ if (!!p.front !== near) continue; const k = p.t / p.life, rad = lerp(p.r0, p.r1, 1 - Math.pow(1 - k, 2.2)) * e.ppm, x = e.onX(p.at); if (x + rad < 0 || x - rad > e.VW) continue;
      let st = 0; while (st < SM_STEPS && 3 + st * st * .42 + st * 1.6 < rad) st++; const v = smPuff(p.k, st, D, e.night), a = p.a * Math.min(1, k * 9) * Math.pow(1 - k, .85);
      if (a < .03) continue; c.globalAlpha = a; c.drawImage(v, Math.round(x * D - v.width / 2), Math.round((Y(p) - rad * .35) * D - v.height / 2)); }
    c.globalAlpha = 1; c.restore();
  }
  function drawMarks(c, e){
    if (!marks.length) return; const D = PX.fine || 1, w = Math.max(2, Math.round(.10 * e.lanePx * D)), gap = Math.round(.40 * e.lanePx * D); c.save(); c.scale(1 / D, 1 / D);
    for (const m of marks){ const x0 = e.onX(m.a), x1 = e.onX(m.b); if (x1 < 0 || x0 > e.VW) continue; const y0 = (e.ground(m.a) + m.la * e.lanePx) * D, y1 = (e.ground(m.b) + m.lb * e.lanePx) * D, n = Math.max(1, Math.min(8, Math.ceil(Math.abs(y1 - y0)))), W = (x1 - x0) * D / n;
      if (m.rim){ c.fillStyle = "rgba(214,220,228,.40)"; for (let i = 0; i < n; i++) c.fillRect(Math.round(x0 * D + W * i), Math.round(lerp(y0, y1, (i + .5) / n)) - D, Math.ceil(W), D); continue; }
      c.fillStyle = "rgba(10,10,13," + (m.k * .72).toFixed(2) + ")"; for (const off of [0, -gap]) for (let i = 0; i < n; i++) c.fillRect(Math.round(x0 * D + W * i), Math.round(lerp(y0, y1, (i + .5) / n)) + off - w, Math.ceil(W), w); }
    c.restore();
  }
  return { puff, blow, hit, slam, car, draw, marks:drawMarks, scrap, clear(){ seen = null; smoke = []; bits = []; marks = []; kick = []; lastMark = scr = null; }, count:() => [smoke.length, bits.length, marks.length], ahead:work, pic, paid:() => paid };

  /* ---- the car out of control: real pictures of it from every side, painted a little at a time while you drive ---- */
  var set, job;
  /* the car as it is right now: its mud, dents and burst tire too. A picture painted before the last hit is out of date and never stands in: a quick one (draft) is painted on the spot,
     and the good ones follow, the last angles first, because the car is slow there and you look longest */
  function own(i){ return Object.assign({ px:PX.fine, driver:!onBike(i) }, LOOKS.opts(S.look, i), { dirt:S.dirtLevel || 0, damage:S.damage || 0, flat:S.flatTire && S.blownWheel ? { at:S.blownWheel, wear:1 } : null }); }
  function want(){ const i = S.bodyIdx, a = pxSolidAsk(BODIES[i].style, S.look.paint, set && set.L || 200, own(i)); return { a, i }; }
  function ver(s, key){ return s.a.o.dirt + "|" + s.a.o.damage; }
  function old(s, key){ return !s.pic[key] || s.pic[key].draft || s.pic[key].ver !== ver(s, key); }
  function fresh(s, key){ return s.pic[key] && s.pic[key].dmg === s.a.o.damage; }
  function sized(L){ const LF = pxFineL(L), w = want(), id = w.a.id + "|" + LF; if (!set || set.id !== id){ set = { id, car:w.a.id, L:LF, a:pxSolidAsk(BODIES[w.i].style, S.look.paint, LF, own(w.i)), pic:{}, need:"" }; job = null; } else if (set.a.o.dirt !== w.a.o.dirt || set.a.o.damage !== w.a.o.damage){ set.a.o = Object.assign({}, set.a.o, { dirt:w.a.o.dirt, damage:w.a.o.damage, hurt:w.a.o.hurt }); job = null; set.full = 0; } return set; }
  function opt(s, key){ const [k, n] = [key[0], +key.slice(1)], t = s.a.s.turn || P3_VIEW.turn, o = Object.assign({}, s.a.o, { level:0, near:0, pers:0, tilt:.13 }); return k === "r" ? Object.assign(o, { turn:t, roll:n * Math.PI / 8 || 1e-4 }) : Object.assign(o, { turn:t + n * Math.PI / 12 }); }
  var ORDER = null;
  function order(){ if (ORDER) return ORDER; const o = [0, 12, 6, 18, 3, 9, 15, 21].map(n => "s" + n).concat([4, 8, 12, 2, 6, 10, 14, 0].map(n => "r" + n)); for (let n = 0; n < 24; n++) if (!o.includes("s" + n)) o.push("s" + n); for (let n = 0; n < 16; n++) if (!o.includes("r" + n)) o.push("r" + n); return ORDER = o; }
  function work(L, ms){
    const s = sized(L); if (s.full) return; const end = performance.now() + ms;
    while (performance.now() < end){ if (!job){ const n = S.wreck && next(s), key = n ? n[0] : order().find(k => old(s, k)); if (!key){ s.full = 1; return; } const o = opt(s, key); if (n && n[1]) o.draft = 1; job = { key, v:ver(s, key), d:s.a.o.damage, q:o.draft, g:P3.slices(s.a.s, s.a.color, s.L, o) }; } const r = job.g.next(); if (r.done){ keep(s, job.key, r.value, job.v, job.d, job.q); job = null; } }
  }
  function keep(s, key, r, v, d, q){ r.ver = v; r.dmg = d; r.draft = q || 0; return s.pic[key] = r; }
  /* out of control: quick pictures of the next few angles, then good ones from the angle it ends at backwards. [key, quick] */
  function next(s){ const w = S.wreck, N = w.kind === "roll" ? 16 : 24, k = w.kind === "roll" ? "r" : "s", at = +(s.need || "s0").slice(1), dir = w.dir < 0 ? -1 : 1, m = i => k + ((i % N) + N) % N;
    for (let i = 0; i < 4; i++) if (!fresh(s, m(at + i * dir))) return [m(at + i * dir), 1];
    for (let i = 0; i < N; i++) if (old(s, m(-i * dir))) return [m(-i * dir), 0]; return null; }
  /* the picture nearest to an angle, with the damage the car has now; paints it if there is none. A slow phone may be an angle or two off */
  function pic(L, kind, ang){
    const s = sized(L), N = kind === "r" ? 16 : 24, n = ((Math.round(ang / (Math.PI * 2) * N) % N) + N) % N;
    s.need = kind + n;
    const most = cost < 9 ? 0 : cost < 18 ? 1 : 2; paid = 0;
    for (let d = 0; d <= most; d++) for (const q of [n - d, n + d]){ const m = (q + N) % N, r = s.pic[kind + m]; if (r && fresh(s, kind + m)) return { r, n:m, s, o:opt(s, kind + m) }; }
    const key = kind + n, t = performance.now(), r = keep(s, key, P3.render(s.a.s, s.a.color, s.L, Object.assign(opt(s, key), { draft:1 })), ver(s, key), s.a.o.damage, 1); paid = performance.now() - t; cost += (paid - cost) * .35; job = null; return { r, n, s, o:opt(s, key) };
  }
})();
const smMarks = smFx.marks;

/* ---- a car on its way out of a place, or into one (S.pull.big, 99v1): it turns while you watch ----
   A picture for every .05 of turn, painted a few milliseconds a frame, the ones that help most first. The nearest one is shown, stretched to the exact turn.
   The wheels are not in it: they are drawn live, roll as far as the car really goes and steer into the turn. The body leans out of it, squats and hops over the curb.
   w: yaw what the picture turns by (smTurn.face of dir), dir the true heading (1.5 nose to you, 0 along the road, -1.5 tail to you), rot how far the wheels have rolled, rotF the front ones,
      which go round a wider curve, v metres a second, kerb 1 once it is over the curb
   smTurn.way: the curve itself. Nothing may slide, so the car is not moved and turned by feel: the front wheels steer, the back ones follow, and where it is and points comes out of that */
const smTurn = (() => {
  const STEP = .05, TOP = 1.54, TILT = .19, ez = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); }, B = { t:0 };      /* TILT: how far from above. A metre away from you is this much of a metre up the picture, for the road and for the car on it */
  let set = null, job = null, sh = null;
  /* what turns: its wheelbase, how far its middle is ahead of the back wheels, how it stands on the road (base) and how far the front wheels go over. A long one steers further, like a real bus */
  function shape(){ const b = BODIES[S.bodyIdx], C = C3[b.style] || {}; if (sh && sh.b === b) return sh; const L = b.len, ax = C.ax || [200, 800], wb = L * (ax[1] - ax[0]) / 1000, lock = C.bike ? .42 : clamp(.56 + (L - 4.6) * .06, .5, .86); return sh = { b, L, wb, mid:L * (500 - ax[0]) / 1000, base:C.bike ? 0 : C.turn || P3_VIEW.turn, lock, R:wb / Math.tan(lock) }; }
  /* the front wheels, by how much of the turn is done: straight, over, held there, and back again */
  const over = p => Math.min(1, Math.sqrt(clamp(p, 0, 1) / .12), Math.sqrt(clamp(1 - p, 0, 1) / .20));
  /* heading to picture and back. On the road the picture shows a little of the nose, so on the way in it has that much further to go. It does it early: the car points where it goes */
  const face = d => { const h = shape().base; return d >= 0 ? d * (TOP - h) / TOP : d - h * ez(-d / 1.1); }, END = () => -TOP - shape().base;
  const head = y => { if (y >= 0) return y * TOP / (TOP - shape().base); let a = -TOP, b = 0; for (let i = 0; i < 16; i++){ const m = (a + b) / 2; if (face(m) < y) a = m; else b = m; } return (a + b) / 2; };
  const steer = yaw => { const d = head(yaw); return -shape().lock * over(d >= 0 ? 1 - d / TOP : -d / TOP); };
  /* the way from heading a to heading b, all in metres of its middle: x along the road, z away from the road. deep: how far it has to go that way. The straight part is before the turn on the way out, after it on the way in */
  function way(a, b, deep){
    const h = shape(), d = .04, out = a > b && a > 0, sg = a > 0 ? -1 : 1, T = Math.abs(b - a), P = []; let x = 0, z = 0, q = Math.abs(a), s = 0, f = 0, arc = 0; const put = () => P.push([x + h.mid * (Math.cos(q) - Math.cos(a)), z + h.mid * (Math.sin(q) - Math.sin(Math.abs(a))) * sg, q, s, f]), roll = (n, st) => { for (let i = 0; i < n; i++){ x += Math.cos(q) * d; z += Math.sin(q) * d * sg; s += d; f += d / Math.cos(st); put(); } };
    const turn = () => { for (let i = 0; i < 1200 && Math.abs(q - Math.abs(a)) < T; i++){ const st = h.lock * Math.max(.16, over(Math.abs(q - Math.abs(a)) / T)); q += (a > 0 ? -1 : 1) * Math.tan(st) / h.wb * d; if (a > 0 ? q < Math.abs(b) : q > Math.abs(b)) q = Math.abs(b); roll(1, st); } };
    put(); turn(); arc = Math.abs(P[P.length - 1][1]); const rest = Math.max(out ? .2 : .5, (deep - arc) / Math.sin(Math.max(Math.abs(a), Math.abs(b)))), n = Math.round(rest / d);
    if (out){ P.length = 0; x = z = s = f = 0; q = Math.abs(a); put(); roll(n, 0); turn(); } else roll(n, 0);
    const E = P[P.length - 1], w = { S:E[3], X:E[0], Z:Math.abs(E[1]), from:out ? n * d : 0, to:out ? E[3] : E[3] - n * d, corner:clamp(Math.sqrt(2.1 * h.R), 1.6, 3.2) * (h.L > 7 ? .8 : 1) };
    w.at = s => { const k = clamp(s, 0, E[3]) / d, i = Math.min(P.length - 2, Math.floor(k)), t = k - i, A = P[i], C = P[i + 1], m = j => A[j] + (C[j] - A[j]) * t; return { x:m(0), z:Math.abs(m(1)), dir:m(2) * (a > 0 ? 1 : -1), front:m(4) }; };
    /* how fast it may go there: slowly round the corner, and with stop down to nothing at the end */
    w.fast = (s, top, stop) => { let v = top; if (s < w.to) v = Math.min(v, s < w.from ? Math.sqrt(w.corner * w.corner + 3 * (w.from - s)) : w.corner + (stop ? 0 : 5 * ez((s - w.from) / (w.to - w.from) * 1.5 - .5))); return stop ? Math.min(v, Math.max(.05, Math.sqrt(2.6 * Math.max(0, E[3] - s)))) : v; };
    return w; }
  function sized(L){ const i = S.bodyIdx, a = pxSolidAsk(BODIES[i].style, S.look.paint, L, Object.assign({ px:PX.fine, driver:!onBike(i) }, LOOKS.opts(S.look, i), { dirt:S.dirtLevel || 0, damage:S.damage || 0, flat:S.flatTire && S.blownWheel ? { at:S.blownWheel, wear:1 } : null })), id = [a.id, a.o.dirt, a.o.damage].join("|"); if (!set || set.id !== id || Math.abs(set.L / L - 1) > .02){ set = { id, L, a, pic:{} }; job = null; } return set; }
  /* on the road the picture is the one pxCarSolid uses; from there it changes little by little into the one with the car in the open */
  function opt(a, yaw){ const u = ez(Math.abs(yaw) / .5), o = a.o; return Object.assign({}, o, { turn:o.turn + yaw, tilt:lerp(o.tilt, TILT, u), level:1 - u, pers:(o.pers || 0) * (1 - u), open:{ steer:steer(yaw) } }); }
  const paint = (s, n) => { const r = P3.render(s.a.s, s.a.color, s.L, opt(s.a, n * STEP)); r.n = n; r.L = s.L; return s.pic[n] = r; };
  const near = (s, n) => { let b = null; for (const k in s.pic) if (!b || Math.abs(k - n) < Math.abs(b.n - n)) b = s.pic[k]; return b; };
  /* paint what is missing between here and the end of the turn: the largest hole first, sooner rather than later */
  function work(s, n, end, ms){ const till = performance.now() + ms; do { if (!job){ let best = null, top = 0; for (let k = n; ; k += Math.sign(end - n) || 1){ if (!s.pic[k]){ const b = near(s, k), v = Math.min(12, b ? Math.abs(b.n - k) : 12) - Math.abs(k - n) * .12 + 6; if (v > top){ top = v; best = k; } } if (k === end || end === n) break; } if (best === null) return; job = { s, n:best, g:P3.slices(s.a.s, s.a.color, s.L, opt(s.a, best * STEP)) }; }
    const r = job.g.next(); if (r.done){ r.value.n = job.n; r.value.L = job.s.L; job.s.pic[job.n] = r.value; job = null; } } while (performance.now() < till); }
  const full = (L, D) => pxFineL(L * (1 + farLane() * .10) / (1 + (S.lat || 0) * .10));
  /* on the way to a door: the first pictures of the turn */
  function ahead(L){ const s = sized(full(L)); if (!s.pic[0]) { if (!job) job = { s, n:0, g:P3.slices(s.a.s, s.a.color, s.L, opt(s.a, 0)) }; } work(s, 0, Math.round(END() / STEP), 3); }
  /* the body on its springs, in radians and metres. lean: towards the player, pit: nose up */
  function body(w){ const now = performance.now() / 1000, v = w.v || 0, dir = w.dir || 0; if (now - B.t > .4 || !(B.v >= 0)) Object.assign(B, { t:now - .016, dir, v, lean:0, leanV:0, pit:0, pitV:0, hop:0, hopV:0, kerb:w.kerb }); const dt = Math.min(.05, now - B.t); if (dt < .001 || S.uiPaused) return B; B.t = now;
    const rate = clamp((dir - B.dir) / dt, -3, 3), acc = clamp((v - B.v) / dt, -8, 8); B.dir = dir; B.v = v; if (w.kerb && !B.kerb) B.hopV += .42; B.kerb = w.kerb; const n = Math.ceil(dt * 120), h = dt / n, go = (k, to, f, z) => { B[k + "V"] += ((to - B[k]) * f * f - 2 * z * f * B[k + "V"]) * h; B[k] += B[k + "V"] * h; };
    for (let i = 0; i < n; i++){ go("lean", clamp(-rate * v * .018, -.075, .075), 8, .35); go("pit", clamp(acc * .006, -.035, .03), 8, .35); go("hop", 0, 13, .22); } return B; }
  function draw(c, cx, gy, L, w, e){
    const D = PX.fine || 1, yaw = w.yaw || 0, n = Math.round(yaw / STEP), idx = S.bodyIdx, art = CAR_ART[BODIES[idx].style] || {}, s = sized(full(L)), still = !(w.v > .02); let P = null;
    /* standing in the door: one sharp picture at just this size, while the others are made */
    if (still && yaw > .8){ const l = pxFineL(L); if (l !== s.L){ if (!(s.door && s.door.L === l)){ s.door = P3.render(s.a.s, s.a.color, l, opt(s.a, n * STEP)); s.door.n = n; s.door.L = l; } P = s.door; } }
    if (!P) P = near(s, n) || paint(s, n); if (Math.abs(P.n - n) > 6) P = paint(s, n); work(s, n, yaw < -.001 ? Math.round(END() / STEP) : 0, still ? 5 : 4);
    const r = P, C = s.a.s, o = opt(s.a, yaw), turn = o.turn, was = s.a.o.turn + r.n * STEP, hw = P3.T(C, "hw", 500) + (C.wz || 0), wide = t => Math.abs(Math.cos(t)) * 1000 + Math.abs(Math.sin(t)) * hw * 2, u = ez(Math.abs(yaw) / .5), b = body(w), k = L * D / r.L, sa = Math.sin(turn), ca = Math.cos(turn);
    /* it stands on the same spot as on the road when it is along it, and turns about its middle */
    const m = r.at(500, 0, 0), W0 = r.wheels, mid = (W0[0][0] + W0[1][0]) / 2 - r.L * ((C.ax[0] + C.ax[1]) / 2000 - .5), foot = (W0[0][1] + W0[1][1] + C.r * r.k * ((W0[0][2] || 1) + (W0[1][2] || 1))) / 2, ox = lerp(mid, m[0], u), oy = lerp(foot, m[1], u);
    const X = Math.round(cx * D), Y = Math.round(gy * D), M = [k * clamp(wide(turn) / wide(was), .88, 1.12), -b.pit * ca * k, b.lean * sa * k, k * (1 + b.hop / 1.2)], calm = Math.abs(M[0] - 1) + Math.abs(M[1]) + Math.abs(M[2]) + Math.abs(M[3] - 1) < .004;
    c.save(); c.scale(1 / D, 1 / D); c.translate(X, Y); if (!calm) c.transform(M[0], 0, 0, k, 0, 0); pxPlant(c, C, (x, y, z) => { const p = r.at(x, y, z); return [p[0] - ox, p[1] - oy]; }, D, 1); c.restore();
    c.save(); c.scale(1 / D, 1 / D); c.translate(X, Y); if (!calm){ c.transform(M[0], M[1], M[2], M[3], 0, 0); c.imageSmoothingEnabled = true; } c.translate(calm ? -Math.round(ox) : -ox, calm ? -Math.round(oy) : -oy);
    c.drawImage(r.cv, 0, 0); if (DRV.inside()) DRV.draw(c, r, C, 0, 0, true); smWheels(c, r, C, w, art, s.a.o.dirt); c.restore();
    const f = p => { const x = p[0] - ox, y = p[1] - oy; return [cx + (M[0] * x + M[2] * y) / D, gy + (M[1] * x + M[3] * y) / D]; }, at = (x, y, z) => f(r.at(x, y, z)), nose = at(1000, C.beam[1], 0), tail = at(0, C.sill, 0), wF = at(C.ax[1], 0, hw), wR = at(C.ax[0], 0, hw);
    return { noseX:nose[0], tailX:tail[0], roofY:gy - L * .28, beltY:gy - L * .17, exY:tail[1], wxF:wF[0], wxR:wR[0], wy:gy - 4, lamps:[], ex:[], ind:{ right:[], left:[] }, rev:tail, tail, bar:[], front:sa * Math.cos(o.tilt), heads:[.70, -.70].map(q => at(990, C.beam[1], hw * q)), tails:[.74, -.74].map(q => at(8, C.beam[1], hw * q)) };
  }
  return { draw, ahead, steer, face, way, shape, TOP, STEP, now:() => ({ body:B, pics:set ? Object.keys(set.pic).length : 0 }) };
})();
/* the four live wheels of a picture made with "open" (61d): the tread that rolls by, the side with its rim, then what stands in front of it */
function smWheels(c, r, s, w, art, dirt){
  const O = LOOKS.opts(S.look, S.bodyIdx), own = O.wheelKind && !art.lifted && !art.cage && !art.box, wk = own ? O.wheelKind : s.wheel, K = PX_RIMS[wk] || PX_RIMS.five, rim = O.rim || !own && s.rimCol || (wk === "chrome" ? "#ccd4de" : "#c3ccd6"), roll = .33 / Math.max(.2, s.r * (BODIES[S.bodyIdx].len || s.len) / 1000), q = { spin:w.own || S, speed:w.v || 0, drive:S.drivetrain };      /* own: a picture beside the road (97t2) counts for itself, or the car that stands on the road behind it holds its wheels still */
  const sp = [pxSpin(q, K, w.rot || 0, roll * s.r / p3R(s, 0), "r"), pxSpin(q, K, (w.rotF === undefined ? w.rot : w.rotF) || 0, roll, "f")], gone = S.flatTire && S.blownWheel ? S.blownWheel === "f" ? 1 : 0 : -1;
  for (const o of r.open || []){ const p = sp[o.i]; smTread(c, o.tread, p.rot); if (!o.face) continue; const R = Math.max(2, o.R), bare = o.flat || o.sd > 0 && gone === o.i;
    c.save(); c.translate(o.x, o.y); c.transform(o.b[0], o.b[1], o.b[2], o.b[3], 0, 0); if (bare) PX_BARE = 1; pxDrawWheel(c, 0, 0, R, p.rot, wk, rim, O.caliper || s.caliper || "#b3231b", p.smear, 0, 1, o.i, O.rimSize, O.brk); if (s.pro && R > 7) pxWheelDepth(c, Math.round(R), K.rr * (O.rimSize || 1)); PX_BARE = 0;
    if (dirt > .1){ const g = c.globalAlpha; c.globalAlpha = g * dirt * .55; pxDisc(c, 0, 0, Math.round(R * (bare ? K.rr : .96)), "#5f4a31"); c.globalAlpha = g; } c.restore(); if (o.front) c.drawImage(o.front.cv, o.front.x, o.front.y); }
}
/* twelve blocks round the tire. list: for 48 places round it, the dots that show */
function smTread(c, list, rot, dot = 1){ c.fillStyle = "#6b7482"; for (let g = 0; g < 12; g++){ const l = list[(((Math.round((g / 12 - rot / 6.2832) * 48)) % 48) + 48) % 48]; if (l) for (let i = 0; i < l.length; i += 2) c.fillRect(l[i], l[i+1], 1, dot); } }
/* how far the wheels have rolled since a car went out of control: only what it moves along its own length turns them */
const SM_ROLL = { w:null, a:0, t:0 };
function smRolled(w){ const t = performance.now() / 1000; if (SM_ROLL.w !== w) Object.assign(SM_ROLL, { w, a:0, t }); const dt = clamp(t - SM_ROLL.t, 0, .05); SM_ROLL.t = t; if (!S.uiPaused) SM_ROLL.a += Math.tanh(S.speed * Math.cos(w.yaw || 0) / .33 * dt / .4) * .4 * SMASH.slow(); return SM_ROLL.a; }

/* the car while S.wreck runs. Gives back the same places as pxCarFine */
function smWreck(c, cx, gy, L, w, e){ return pxlWreck(smWreckRaw, c, cx, gy, L, w, e); }      /* in the dark: 61j */
function smWreckRaw(c, cx, gy, L, w, e){
  if (w.kind === "out") return smTurn.draw(c, cx, gy, L, w, e);
  const roll = w.kind === "roll", D = PX.fine || 1, P = smFx.pic(L, roll ? "r" : "s", roll ? w.ang : w.yaw || 0), rolled = roll ? 0 : smRolled(w); if (!smFx.paid()) smFx.ahead(L, 9); const r = P.r, s = P.s.a.s, o = P.o, k = r.k, mid = r.at(500, 0, 0);
  c.save(); c.scale(1 / D, 1 / D); const X = cx * D, Yg = gy * D, hop = (w.hop || 0) * e.ppm * D, px = Math.round(X - mid[0]), py = roll ? Math.round(Yg - r.cv.height + 4 * D - hop) : Math.round(Yg - mid[1]);
  const at = (x, y, z) => { const p = r.at(x, y, z); return [px + p[0], py + p[1]]; }, hw = P3.T(s, "hw", 500) + (s.wz || 0), ca = Math.cos(o.turn), sa = Math.sin(o.turn), ct = Math.cos(o.tilt), st = Math.sin(o.tilt), cr = Math.cos(o.roll || 0), sr = Math.sin(o.roll || 0);
  if (roll){ const W = Math.round(P.s.L * .47), h = Math.max(3, Math.round(P.s.L * .055)); for (let y = -h; y <= h; y++){ const q = Math.round(W * Math.sqrt(1 - y * y / (h * h + 1))); c.fillStyle = "rgba(6,8,12," + (.42 - Math.min(.2, hop / (P.s.L * 2))).toFixed(2) + ")"; c.fillRect(Math.round(X) - q, Math.round(Yg) - Math.round(h * .5) + y, q * 2, 1); } }
  else pxPlant(c, s, at, D, clamp(1 - hop / (P.s.L * .25), .15, 1));
  c.drawImage(r.cv, px, py); if (DRV.inside()) DRV.draw(c, r, s, px, py, true);
  const side = cr * ca * ct - sr * st;                                            /* how squarely a side of the car faces us */
  /* underneath: sills, floor, exhaust, drive shaft, tank and engine sump */
  if (-(cr * st + sr * ca * ct) > .16){ const y = Math.min(s.sill || 60, 90) - 26, h = hw * .70, F = (x0, x1, z0, z1, col) => pxPoly(c, [at(x0, y, z0), at(x1, y, z0), at(x1, y, z1), at(x0, y, z1)], () => col), a0 = s.ax[0], a1 = s.ax[1];
    F(a0 + 90, a1 - 100, -h, h, "#23272f"); F(a0 + 90, a1 - 100, -h, -h * .88, "#343a45"); F(a0 + 90, a1 - 100, h * .88, h, "#343a45"); F(a0 - 14, a0 + 14, -hw * .86, hw * .86, "#4a515d"); F(a1 - 12, a1 + 12, -hw * .86, hw * .86, "#4a515d");
    F(a1 - 95, Math.min(960, a1 + 85), -h * .5, h * .5, "#3b424e"); F(a1 - 80, a1 - 6, -h * .3, h * .3, "#59626f"); F(a0 - 4, a1 - 90, -9, 9, "#7b8593"); F(a0 - 26, a0 + 26, -26, 26, "#59626f"); F(30, a1 - 70, h * .42, h * .42 + 17, "#8f7a66"); F(Math.max(20, a0 - 110), a0 - 40, h * .16, h * .8, "#8b95a2"); F(a0 + 105, a0 + 190, -h * .8, -h * .1, "#171a20"); }
  /* wheels on the side we see */
  if (Math.abs(side) > .10) s.ax.forEach((ax, i) => { const R = p3R(s, ax), d0 = side > 0 ? 1 : -1, z = d0 * (P3.T(s, "hw", ax) - 8 + (s.wz || 0) + p3Poke(s, P.s.a.o.kit)), m = at(ax, R, z), a = at(ax - R, R, z), b = at(ax + R, R, z), d = at(ax, 0, z), u = at(ax, R * 2, z), q = 2 * R * k, wr = Math.max(2, Math.round(R * k)), art = CAR_ART[BODIES[S.bodyIdx].style] || {}, O = LOOKS.opts(S.look, S.bodyIdx), own = O.wheelKind && !art.lifted && !art.cage && !art.box, wk = own ? O.wheelKind : s.wheel, gone = S.flatTire && S.blownWheel && (S.blownWheel === "f") === (i === 1) && side > 0;
    c.save(); c.translate(m[0], m[1]); c.transform((b[0] - a[0]) / q, (b[1] - a[1]) / q, (d[0] - u[0]) / q, (d[1] - u[1]) / q, 0, 0); if (gone) PX_BARE = 1;
    pxDrawWheel(c, 0, 0, wr, roll ? S.time * 9 : rolled, wk, O.rim || !own && s.rimCol || (wk === "chrome" ? "#ccd4de" : "#c3ccd6"), O.caliper || s.caliper || "#b3231b", 0, 0, 1, i, O.rimSize, O.brk); if (s.pro && wr > 7) pxWheelDepth(c, wr, (PX_RIMS[wk] || PX_RIMS.five).rr * (O.rimSize || 1)); PX_BARE = 0; if (P.s.a.o.dirt > .1){ c.globalAlpha = P.s.a.o.dirt * .55; pxDisc(c, 0, 0, Math.round(wr * (gone ? (PX_RIMS[wk] || PX_RIMS.five).rr : .96)), "#5f4a31"); c.globalAlpha = 1; } c.restore(); });
  c.restore(); const f = p => [p[0] / D, p[1] / D], nose = f(at(1000, s.beam[1], 0)), tail = f(at(0, s.sill, 0)), wF = f(at(s.ax[1], 0, hw)), wR = f(at(s.ax[0], 0, hw));
  return { noseX:nose[0], tailX:tail[0], roofY:gy - L * .28, beltY:gy - L * .17, exY:tail[1], wxF:wF[0], wxR:wR[0], wy:gy - 4, lamps:[], ex:[], ind:{ right:[], left:[] }, rev:tail, tail, bar:[], front:sa * ct, heads:[.70, -.70].map(q => f(at(990, s.beam[1], hw * q))), tails:[.74, -.74].map(q => f(at(8, s.beam[1], hw * q))) };
}
