/* ================================================================
   WET AND MUD: puddles, spray behind the wheels, splashes, mud.
     wetFx.pools(c,E,q)   puddles, drawn on the road (called in 64)
     wetFx.step(...)      what every car throws up (called in 65)
     wetFx.draw(c,e,near) the drops in the air, behind or in front
   The big puddles are the ones the physics slows and floats the car
   in (35-handling: every 137 m). The small ones only splash.
   Water that comes at the camera goes to WIPERS.splash (96j2).
   Everything has a place on the road (metres along, metres up, lane).
   Test: test/wet.py
   ================================================================ */
const wetFx = window.wetFx = (() => {
  const R = Math.random, rnd = (a, b) => a + R() * (b - a), G = 9.81;
  let air = [], mist = [], level = 0, film = 0, last = 0,      /* level: how full the puddles are, film: how wet the road is (36e) */
      seenMode = "", owed = new WeakMap(), heroPool = null, mudAt = -9;
  const raining = () => WEA.rain > .05;
  const busy = () => PX.low || PX.coarse > 1 || (window.__fpsNow || 60) < 42;
  const paved = m => !!(window.TRAVEL && TRAVEL.paved(m));      /* the town road on the way to a dirt road: 99w */
  const dirtMode = () => (S.mode === "offroad" || S.mode === "rally") && !paved(S.distance);
  /* what the ground beside the road is made of */
  const PAVED = new Set(["pave", "lot"]), soft = m => { const b = PWS.at(S.mode, m); return !PAVED.has(b.near.k); };

  /* ---------- where the puddles are ---------- */
  const memo = new Map();
  function cell(k){                                            /* one small puddle at most every 26 m */
    const key = S.mode + k; if (memo.has(key)) return memo.get(key); if (memo.size > 300) memo.clear();
    const h = pxHash(k * 7.7 + 3), at = k * 26 + pxHash(k * 3.3) * 20, edge = tarmacEdge(), mud = dirtMode(); let p = null;
    if (k > 0 && Math.abs((at - 60) % 137) > 11){
      if (h < .34) p = { at, lat:-(edge - .13), len:2 + h * 6, w:.30, mud };                    /* in the gutter */
      else if (h < .50) p = { at, lat:edge - .13, len:2 + pxHash(k) * 2.4, w:.30, mud };
      else if (h < .62) p = { at, lat:(pxHash(k * 5) - .5) * 1.3, len:1.4 + pxHash(k * 9) * 1.4, w:.24, mud };
      else if (h < .90 && soft(at) && !nearWallAt(at)) p = { at, lat:edge + .34 + pxHash(k * 5) * .3, len:2 + pxHash(k * 9) * 3, w:.30, mud:true };      /* soaked verge */
    }
    if (p) p.id = k; memo.set(key, p); return p;
  }
  function poolsIn(a, b){
    const out = []; if (level < .04) return out;
    for (let k = Math.floor(a / 26) - 1; k * 26 <= b; k++){ const p = cell(k); if (p && p.at + p.len > a && p.at - p.len < b) out.push(p); }
    for (let k = Math.max(0, Math.floor((a - 66) / 137)); k * 137 + 55 <= b; k++) out.push({ at:k * 137 + 60, lat:[-.66, 0, .66][k % 3], len:9.4, w:.62, id:1e5 + k, big:1, mud:dirtMode() });
    return out;
  }
  const hex = (c, k) => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(v => v * k); }, mix = (a, b, t) => "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * t)) + ")";
  const pics = new Map();
  function poolPic(v, w, h, mud, sky, night){                       /* ragged outline, sky in it, dark wet ground around it */
    const key = [v, w, h, +mud, sky, +night].join("|"); let cv = pics.get(key); if (cv) return cv; if (pics.size > 60) pics.clear();
    cv = pxCanvas(w + 6, h + 4); const g = cv.getContext("2d"), s = hex(sky, night ? 1.15 : 1), d = mud ? night ? [30, 23, 18] : [84, 60, 38] : night ? [14, 18, 28] : [52, 62, 72], B = [];
    for (let i = 0; i < 6; i++) B.push([.23 + .54 * i / 5 + (pxHash(v * 9 + i) - .5) * .06, .5 + (pxHash(v * 5 + i * 3) - .5) * .20, .15 + pxHash(v * 3 + i * 7) * .06, .26 + pxHash(v + i * 11) * .13]);
    const f = (x, y) => { let m = 0; for (const b of B){ const X = (x / w - b[0]) / b[2], Y = (y / h - b[1]) / b[3]; m = Math.max(m, 1 - X * X - Y * Y); } return m; };
    for (let y = -1; y <= h; y++) for (let x = -2; x < w + 2; x++){ const m = f(x, y) + (pxHash(x * .37 + y * 5.1 + v) - .5) * .05; let col = null;
      if (m > .10){ const band = .5 + .5 * Math.sin(y * 1.3 + Math.sin(x / 13 + v * 2) * 1.6 + Math.sin(x / 31 + y * .4) * 1.3), t = clamp((mud ? .30 : .58) + (y / h - .5) * -.35 + (band > .80 ? .14 : band < .22 ? -.12 : 0), 0, 1); col = mix(d, s, t); if (f(x, y - 1) < .10) col = mix(d, [0, 0, 0], .45); else if (f(x, y + 1) < .10) col = mix(s, [255, 255, 255], night ? .10 : .16); }
      else if (m > -.10 && (x + y & 1)) col = mud ? "rgba(38,26,16,.42)" : "rgba(8,11,16,.30)";
      if (col){ g.fillStyle = col; g.fillRect(x + 3, y + 2, 1, 1); } }
    pics.set(key, cv); return cv;
  }
  /* q: { atX, latY, dyAt, a, b, now, sky, night } from 64, lengths in world pixels */
  const hits = new Map();                                          /* puddle -> where and when a tire last went through it */
  let mirCv = null;
  /* 3: wet tar shines. The sky lies on it, most on the far side where you look along it, broken by the grain of the road into
     streaks that stay on the tar. One strip per weather, kept, then laid along the road: no work per pixel while you drive */
  const sheens = new Map();
  function sheen(c, E, q){
    const H = Math.round(E.bot - E.top), W = 256, key = H + "|" + q.sky + "|" + !!q.night; if (H < 6) return; let cv = sheens.get(key);
    if (!cv){ if (sheens.size > 8) sheens.clear(); cv = pxCanvas(W, H); const g = cv.getContext("2d"), C = hex(q.sky, q.night ? .7 : 1.04).map(v => Math.min(255, Math.round(v))).join();
      for (let y = 0; y < H; y++){ const f = Math.pow(1 - y / H, 1.7) * .26 + .03; for (let x = 0; x < W;){ const r = pxHash(y * 7.31 + x * .113 + 5), len = 3 + Math.round(r * 30); if (r > .40){ g.fillStyle = "rgba(" + C + "," + (f * (.45 + .55 * pxHash(x * .7 + y * 3.7))).toFixed(3) + ")"; g.fillRect(x, y, Math.min(len, W - x), 1); } x += len + 1 + (r * 5 | 0); } }
      sheens.set(key, cv); }
    const x0 = ((q.atX(0) % W) + W) % W - W; c.globalAlpha = Math.min(1, level * 1.1);
    for (let x = x0; x < q.VW; x += W) c.drawImage(cv, x, E.top + q.dyAt((x + W / 2 - q.atX(0)) / E.ppm));
    c.globalAlpha = 1;
  }
  function pools(c, E, q){
    if (level > .08 && !busy() && !E.snow && !dirtMode()) sheen(c, E, q);
    for (const p of poolsIn(q.a - 6, q.b + 6)){
      const full = Math.round((.34 + .66 * Math.sqrt(Math.min(1, level * (.75 + .5 * pxHash(p.id * 2.3))))) * 10) / 10, w = Math.round(p.len * E.ppm * full), h = Math.max(4, Math.round(p.w * E.lanePx * (.45 + .55 * full))), x = q.atX(p.at) - (w >> 1), y = q.latY(p.lat) - (h >> 1) + q.dyAt(p.at); if (x > q.VW || x + w < 0) continue;
      const cv = poolPic(p.id % 4, w, h, !!p.mud, q.sky, q.night); const hit = hits.get(p.id), age = hit ? q.now - hit.t : 9;
      c.globalAlpha = Math.min(1, level * 3.2) * (p.mud ? .92 : .86) * (1 - .5 * (hit ? hit.k : 0) * Math.exp(-age / .9)); c.drawImage(cv, x - 3, y - 2); c.globalAlpha = 1;      /* the tire empties it, then the water runs back */
      const cx = x + w / 2, cy = y + h / 2, wide = Y => w * .40 * Math.sqrt(Math.max(0, 1 - Math.pow((Y - cy) / (h * .42), 2)));
      if (!busy() && road.width > 9){                             /* a mirror: what stood above the far edge in the last picture, upside down, squashed 3 to 1, each row pushed aside by the ripples */
        const k = road.width / q.VW, base = E.top + q.dyAt(p.at), stir = 1 + WEA.rain + 5 * (hit ? hit.k * Math.exp(-age / .7) : 0); c.save(); c.imageSmoothingEnabled = false;
        /* the band of the last picture it mirrors is copied once, small, then two rows to a ripple come from that copy: far fewer reads of the big screen picture (8: costs less on a phone) */
        const y1 = Math.ceil(cy + h * .40), Y0 = Math.ceil(cy - h * .40), top = Math.floor(base - 6 - (y1 - Y0 + 2) * 3.2) - 1, bh = Math.round(base - 6) - top + 5, bx = Math.floor(cx - w * .40 - stir - 2), bw = Math.ceil(w * .80 + stir * 2 + 4);
        if (bh > 2 && bw > 2 && top * k >= 0 && bx * k >= 0 && (bx + bw) * k <= road.width){ const M = mirCv || (mirCv = pxCanvas(8, 8)); if (M.width < bw || M.height < bh){ M.width = Math.max(M.width, bw + 16); M.height = Math.max(M.height, bh + 8); } const g = M.getContext("2d"); g.imageSmoothingEnabled = false; g.clearRect(0, 0, bw, bh); g.drawImage(road, bx * k, top * k, bw * k, bh * k, 0, 0, bw, bh);
          for (let Y = Y0; Y <= cy + h * .40; Y += 2){ const m = Math.floor(wide(Y + .5)), i = Y - cy + h * .4, sy = base - 6 - (i + 1) * 3.2 - top, n = Y + 1 <= cy + h * .40 ? 2 : 1; if (m < 3 || sy < 0) continue; const X = Math.round(cx) - m, sx = Math.round(X + Math.sin(q.now * 4 + Y * 1.7 + p.id) * stir) - bx; if (sx < 0 || sx + 2 * m > bw) continue; c.globalAlpha = Math.min(1, level * 3.2) * (p.mud ? .20 : .52) * (1 - .35 * i / h); c.drawImage(M, sx, sy, 2 * m, n * 3.2, X, Y, 2 * m, n); } }
        c.restore(); }
      c.fillStyle = q.night ? "rgba(132,156,196,.34)" : "rgba(244,250,254,.42)";
      for (let i = 0; i < 3; i++){ const Y = Math.round(y + h * (.34 + i * .16)), m = wide(Y), l = m * (.25 + .15 * Math.sin(q.now * 1.3 + i * 2 + p.id)); if (m > 6) c.fillRect(Math.round(cx + Math.sin(q.now * .5 + i * 2.4 + p.id) * (m - l) - l / 2), Y, Math.round(l), 1); }      /* sky moving on the water */
      if (age > 3) hits.delete(p.id);
      else for (let j = 0; j < 3; j++){ const r = (age - j * .16) * E.ppm * 1.7; if (r < 1) continue; const X = q.atX(hit.at); c.fillStyle = (q.night ? "rgba(150,174,214," : "rgba(246,251,255,") + (.8 * hit.k * (1 - age / 3)).toFixed(2) + ")";      /* waves run to the edge */
        for (let Y = Math.round(cy - h * .4); Y <= cy + h * .4; Y++){ const u = (Y - cy) / (r * .34); if (Math.abs(u) >= 1) continue; const d = r * Math.sqrt(1 - u * u); for (const X1 of [X - d, X + d]) if (Math.abs(X1 - cx) < wide(Y)) c.fillRect(Math.round(X1), Y, 2, 1); } }
      if (!raining()) continue;                                   /* rings where drops fall in */
      c.fillStyle = q.night ? "rgba(150,172,205,.40)" : "rgba(238,246,252,.46)";
      for (let i = 0, n = Math.round(Math.min(9, 2 + Math.round(p.len)) * Math.min(1.4, .3 + WEA.rain)); i < n; i++){ const t = q.now * 1.9 + i * .618, s = Math.floor(t), f = t - s, r = 1 + Math.round(f * 5), X = Math.round(x + w * (.16 + pxHash(s * 3.1 + i * 7 + p.id % 97) * .68)), Y = Math.round(y + h * (.3 + pxHash(s * 1.7 + i * 3) * .4)); if (f > .75) continue;
        if (f < .15){ c.fillRect(X, Y - 2, 1, 3); continue; } c.fillRect(X - r + 1, Y - 1, r * 2 - 1, 1); c.fillRect(X - r + 1, Y + 1, r * 2 - 1, 1); c.fillRect(X - r - 1, Y, 1, 1); c.fillRect(X + r + 1, Y, 1, 1); }
    }
  }

  /* ---------- drops, clods and mist ---------- */
  /* kind 0 water, 1 mud, 2 sand, 3 slush */
  function drop(at, h, lat, vx, vh, vl, w, kind, life){ if (air.length >= (busy() ? 150 : 420)) air.shift(); air.push({ at, h, lat, vx, vh, vl, w, kind, tone:R() * 3 | 0, t:0, life:life || 1.6, rest:0 }); }
  function haze(at, h, lat, vx, vh, r0, r1, life, a, near, tint){ if (mist.length >= (busy() ? 16 : 44)) mist.shift(); mist.push({ at, h, lat, vx, vh, r0, r1, life, a, near, tint:tint || 0, t:0, k:R() * 3 | 0 }); }

  /* one car. o: { ref, at, lat, v, axles:[rear, front] in metres from the middle, size, me } */
  function throwUp(o, dt, wet, near){
    const v = Math.abs(o.v), run = v * dt; let d = owed.get(o.ref); if (!d) owed.set(o.ref, d = { s:0, p:0, m:0, h:0, w:0 });
    /* rain on a dirty car: brown water runs off the sills (50-hud takes the dirt off) */
    if (o.dirt > .08 && raining()){ d.w = Math.min(4, d.w + dt * 26 * Math.min(1, .3 + o.dirt)); while (d.w >= 1){ d.w--; drop(o.at + rnd(o.axles[0] - .6, o.axles[1] + .5), rnd(.22, .34), o.lat + .06, v * rnd(.93, 1), 0, .04, rnd(.03, .06), 1); } }
    if (v < 2 && !(o.me && S.slip > .4)) return;
    const edge = tarmacEdge(), out = Math.abs(o.lat) > edge - .14, dirt = dirtMode() || S.mode !== "monster" && out && soft(o.at), few = busy() ? .5 : 1, cut = o.me ? 1 : .55;
    let pool = null, ax = 0; if (level > .25) for (const p of near) for (const a of o.axles) if (Math.abs(o.at + a - p.at) < p.len * .44 && Math.abs(o.lat - p.lat) < p.w / 2 + .16){ pool = p; ax = a; }
    /* a puddle: the tire pushes the water out in a sheet to both sides */
    if (pool){
      const k = clamp(v / 21, .12, 1.45), kind = pool.mud ? 1 : 0, was = hits.get(pool.id), t = performance.now() / 1000; if (!was || t - was.t > .15) hits.set(pool.id, { t, at:o.at + ax, k:Math.min(1, .35 + k * .6) }); d.p = Math.min(34, d.p + run * (pool.big ? 30 : 38) * few * cut);
      while (d.p >= 1){ d.p--; const side = R() < .62 ? 1 : -1, up = Math.sqrt(R());
        drop(o.at + ax + rnd(-.25, .15), .06, o.lat + side * .07, v * rnd(.30, .92), (1.0 + 5.2 * up) * k, side * rnd(.05, .55) * k, rnd(.04, .13), kind);
        if (R() < .13 * k) haze(o.at + ax - .2, .25, o.lat + side * .1, v * rnd(.35, .6), rnd(.8, 2.4) * k, .16, rnd(.6, 1.2) * (.5 + k * .5), rnd(.35, .7), .55, side > 0, pool.mud ? 1 : 0); }
      if (o.me && heroPool !== pool.id){ heroPool = pool.id;
        const g = clamp(k, .2, 1.2); if (typeof burst === "function"){ burst({ type:"bandpass", freq:1500, freqEnd:420, q:.5, gain:.05 + .10 * g, dur:.24 + .24 * g }); burst({ type:"lowpass", freq:420, freqEnd:120, q:.6, gain:.05 + .09 * g, dur:.18 }); }
        if (window.WIPERS && WIPERS.splash && v > 9) WIPERS.splash(Math.round((pool.big ? 13 : 5) * g), pool.mud ? "mud" : "water"); }
      else if (!o.me && v > 9 && pool.big && o.lat > S.lat + .3 && Math.abs(o.at - S.distance) < 8 && window.WIPERS && WIPERS.splash && !d.h){ d.h = 1; WIPERS.splash(7, "water"); }      /* the car beside you soaks you */
    } else { if (o.me) heroPool = null; d.h = 0; }
    /* loose ground: clods off the driven wheels, heavier and higher when it is soaked or they spin */
    if (dirt){
      const sand = S.mode === "desert" && !paved(o.at) || PWS.at(S.mode, o.at).near.k === "sand", snow = WEA.cover() > .4, mud = !sand && !snow && (level > .2 || S.mode === "offroad" && !paved(o.at)), spin = o.me ? clamp((S.slip || 0) + Math.abs(S.slideA || 0), 0, 1.4) : 0, gas = o.me ? .35 + .65 * (S.throttle || 0) : .5;
      d.m = Math.min(24, d.m + dt * (mud ? 190 : 45) * (clamp(v / 13, 0, 1.3) * (.4 + .6 * gas) + spin * .9) * few * cut);
      while (d.m >= 1){ d.m--; const a = o.axles[R() < .72 ? 0 : 1], big = R() < .22;
        drop(o.at + a - rnd(.1, .34), rnd(.05, .3), o.lat + rnd(-.03, .10), v * rnd(.05, .62) - spin * rnd(1, 6), (R() < .4 ? rnd(2.6, 5.2) : rnd(.8, 3)) + spin * 1.8 + v * .07, rnd(-.12, .34), big ? rnd(.14, .25) : rnd(.06, .13), snow ? 3 : sand ? 2 : 1, 3);
        if (R() < .10) haze(o.at + a - .3, .2, o.lat, v * .4, rnd(.4, 1.2), .2, rnd(.8, 1.5), rnd(.5, .9), snow ? .5 : mud ? .85 : .6, R() < .6, snow ? 0 : sand ? 2 : 1); }
      if (o.me && mud && !DBG.god && !raining()){ S.dirtLevel = Math.min(1, (S.dirtLevel || 0) + dt * .008 * clamp(v / 10, 0, 1.5)); }
      if (o.me && mud && v > 8 && S.time - mudAt > 1.1 && R() < dt * (.35 + spin)){ mudAt = S.time; if (window.WIPERS && WIPERS.splash) WIPERS.splash(1 + (R() * 3 | 0), "mud"); }
      return;
    }
    if (WEA.cover() > .3 && v > 5 && !["tunnel", "dyno", "mechanic", "meet"].includes(S.mode)){ d.m = Math.min(4, d.m + dt * 20 * clamp(v / 18, 0, 1.2) * few * cut); while (d.m >= 1){ d.m--; drop(o.at + o.axles[0] - .2, .1, o.lat + rnd(-.02, .08), v * rnd(.2, .7), rnd(.5, 1.8), rnd(-.05, .12), rnd(.03, .06), 3); } }
    /* wet road: a fine tail off each tread, and mist that thickens with speed */
    if (!wet) return;
    const k = clamp((v - 4) / 24, 0, 1.3); if (!k) return; d.s = Math.min(8, d.s + dt * 90 * k * few * cut * film * (.55 + .45 * Math.min(1, WEA.rain * 1.6)));
    while (d.s >= 1){ d.s--; const a = o.axles[R() < .68 ? 0 : 1];
      drop(o.at + a - rnd(.12, .36), rnd(.03, .30), o.lat + rnd(-.03, .07), v * rnd(.25, .78), rnd(.4, 1.6) + k * rnd(.2, 1.9), rnd(-.06, .10), rnd(.025, .05), 0);
      if (R() < .16 + .12 * k) haze(o.at + a - .35, rnd(.12, .35), o.lat, v * rnd(.42, .66), rnd(.25, .8), .14, rnd(.45, .95) * (.6 + k * .6) * (o.size || 1), rnd(.45, .95), .16 + .26 * k, a === o.axles[0]); }
  }
  /* once per drawn frame, with where the player's wheels are on screen */
  function step(hero, e, dt){
    if (seenMode !== S.mode){ seenMode = S.mode; hits.clear(); air = []; mist = []; }
    if (S.uiPaused || S.replayActive) return;
    level = S.inTunnel ? 0 : WEA.pool; film = WEA.wetHere(); const wet = film > .15;
    if (!S.wreck && !S.airborne && !S.help){
      const X = x => (x - e.playerX) / e.ppm, near = poolsIn(S.distance - 14, S.distance + (e.VW - e.playerX) / e.ppm + 8);
      throwUp({ ref:S, me:1, dirt:S.dirtLevel || 0, at:S.distance, lat:S.lat, v:S.speed, axles:[X(hero.wxR), X(hero.wxF)] }, dt, wet, near);
      for (const t of S.opponents && S.opponents.length ? S.traffic.concat(S.opponents) : S.traffic){ const rel = (t.dist - S.distance) * e.ppm + e.playerX; if (rel < -60 || rel > e.VW + 90) continue; const l = t.len || 4.6; throwUp({ ref:t.ref || t, dirt:t.dirt || 0, at:t.dist, lat:t.lat || 0, v:t.speed || 0, axles:[-l * .31, l * .31], size:l > 7 ? 1.7 : 1 }, dt, wet, near); }
    }
  }
  function move(dt){
    for (let i = air.length; i--;){ const p = air[i]; p.t += dt; if (p.t > p.life || p.at < S.distance - 40){ air.splice(i, 1); continue; } if (p.rest) continue;
      p.at += p.vx * dt; p.h += p.vh * dt; p.lat += p.vl * dt; p.vh -= G * dt; p.vx *= Math.exp(-dt * (p.kind ? .5 : 1.5));
      if (p.h <= 0 && p.vh < 0){ p.h = 0; p.rest = 1; p.t = 0; p.life = p.kind ? p.kind === 3 ? .5 : 1.6 : .13; } }
    for (let i = mist.length; i--;){ const p = mist[i]; p.t += dt; if (p.t > p.life){ mist.splice(i, 1); continue; } p.at += p.vx * dt; p.h += p.vh * dt; p.vx *= Math.exp(-dt * 2.2); p.vh -= dt * 1.1; }
  }
  /* spray hanging in the air: a flat, torn veil of dots, thin at the rim, longer than it is high */
  const veils = new Map(), DARK_TINT = (t, lv, n) => (n ? DARK : TONE)[t][1 - lv];
  function veil(k, step, D, night, tint, sun){      /* sun: the low sun shines through it from the left */
    const key = k + "|" + step + "|" + D + night + tint + !!sun; let cv = veils.get(key); if (cv) return cv; const h = Math.round((4 + step * 3) * D), w = Math.round(h * 2.3), g = (cv = pxCanvas(w, h)).getContext("2d"), px = Math.max(1, D - 1);
    for (const lv of [0, 1]){ g.fillStyle = tint ? DARK_TINT(tint, lv, night) : night ? ["rgba(92,112,146,.5)", "rgba(128,148,182,.6)"][lv] : ["rgba(196,212,222,.5)", "rgba(234,242,247,.62)"][lv];
      for (let y = 0; y < h; y += px) for (let x = 0; x < w; x += px){ const X = x / w * 2 - 1, Y = y / h * 2 - 1, wav = Math.sin(X * 5 + k * 2 + Y * 3) * .16 + Math.sin(X * 11 - k + Y * 5) * .10, m = 1 - X * X * (X > 0 ? 1.25 : .95) - Math.pow(Math.abs(Y + wav), 1.7), n = pxHash(x * 1.7 + y * 31.3 + k * 7 + lv * 91); if (m > 0 && n < m * (lv ? .34 : .95)) g.fillRect(x, y, px, px); } }
    if (sun){ const q = g.createLinearGradient(0, 0, w * .8, h); q.addColorStop(0, "rgba(255,196,120,.75)"); q.addColorStop(1, "rgba(214,120,84,.22)"); g.globalCompositeOperation = "source-atop"; g.fillStyle = q; g.fillRect(0, 0, w, h); }
    veils.set(key, cv); return cv;
  }
  const TONE = [["#f2f8fc", "#c8d9e4", "#9ab2c2"], ["#8c6a45", "#5f4327", "#34230f"], ["#d9b382", "#b98e5c", "#8f6a42"], ["#ffffff", "#dfe8f0", "#b3c2d0"]], DARK = TONE.map((t, i) => t.map(c => { const n = hex(c, i ? .42 : .52); return "rgb(" + n.map((v, j) => Math.round(v + j * 7)) + ")"; }));
  function draw(c, e, near){
    if (!near){ const now = performance.now() / 1000, dt = S.uiPaused ? 0 : Math.min(.05, last ? now - last : .016) * SMASH.slow(); last = now; if (dt) move(dt); }
    if (!air.length && !mist.length) return;
    const D = PX.fine || 1, tones = e.night ? DARK : TONE; c.save(); c.scale(1 / D, 1 / D);
    for (const p of mist){ if (p.near !== near) continue; const k = p.t / p.life, rad = lerp(p.r0, p.r1, 1 - (1 - k) * (1 - k)) * e.ppm, x = e.onX(p.at); if (x + rad < 0 || x - rad > e.VW) continue;
      const st = clamp(Math.round((rad * 1.1 - 4) / 3), 0, 14), v = veil(p.k, st, D, e.night, p.tint, PXL.dusk && !e.night), a = p.a * 1.5 * Math.min(1, k * 8) * (1 - k); if (a < .02) continue;
      c.globalAlpha = Math.min(1, a); c.drawImage(v, Math.round(x * D - v.width / 2), Math.round((e.ground(p.at) + p.lat * e.lanePx - p.h * e.ppm) * D - v.height * .72)); }
    /* all drops of one color in one go */
    for (let q = 0; q < 12; q++){ const kind = q / 3 | 0, tone = q % 3; let any = false;
      for (const p of air){ if (p.kind !== kind || p.tone !== tone || (p.lat > S.lat + .02) !== near) continue; const x = e.onX(p.at); if (x < -12 || x > e.VW + 12) continue;
        if (!any){ any = true; c.fillStyle = tones[kind][tone]; c.globalAlpha = kind ? 1 : .82; c.beginPath(); }
        const X = x * D, Y = (e.ground(p.at) + p.lat * e.lanePx - p.h * e.ppm) * D, m = Math.max(2, Math.round(p.w * e.ppm * D * (kind ? 1 : 1 - .45 * Math.min(1, p.t / .9))));
        if (p.rest){ c.rect(Math.round(X - m), Math.round(Y) - (m >> 2) - 1, m * 2, Math.max(1, m >> 1)); continue; }
        const T = kind ? .007 : .017, dx = (p.vx - S.speed) * T * e.ppm * D, dy = (p.vl * e.lanePx - p.vh * e.ppm) * T * D, n = Math.min(7, 1 + Math.floor(Math.hypot(dx, dy) / m)); 
        for (let i = 0; i < n; i++){ const f = i / n, s = Math.max(1, Math.round(m * (1 - f * .6))); c.rect(Math.round(X - dx * f - s / 2), Math.round(Y - dy * f - s / 2), s, s); } }
      if (any) c.fill(); }
    c.restore();
  }
  return { raining, pools, poolsIn, step, draw, level:() => level, film:() => film, count:() => [air.length, mist.length], kinds:() => air.reduce((n, p) => (n[p.kind]++, n), [0, 0, 0, 0]), clear(){ air = []; mist = []; } };
})();
