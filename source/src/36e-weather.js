/* ================================================================
   LIVING WEATHER. One state, WEA, that everything else reads: the sky
   (61t), the road and its puddles (61t, 61p), grip (30, 35), traffic,
   people, sounds (98t7) and the temperature (97r0).
   Day, sunset, night and the day cycle are a light: under them the
   weather lives. A front comes up from ahead, rains out and leaves, and
   the road dries. Rain, storm, snow and fog are a weather the player
   picked: it stays, it only breathes. Short timed runs hold still.
   S.cond follows: "rain" or "storm" while it falls, then back.
   ================================================================ */
const WEA = window.WEA = (() => {
  const LIGHT = ["day", "sunset", "night", "cycle"], ROOF = ["dyno", "mechanic", "meet"], SHORT = ["drag", "pinkslip", "runway", "topspeed", "autocross", "tandem"];
  const KEY = "carsim.weather.v1", R = Math.random, rnd = (a, b) => a + R() * (b - a), sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, to = (v, t, up, down) => v < t ? Math.min(t, v + up) : Math.max(t, v - down);
  /* g how black, r how hard, th thunder, w wind; seconds: builds, stays, eases off, clears */
  const KIND = {
    storm:  { g:1.6, r:1,   th:1, w:1,   t:[50, 80, 30, 34] },
    shower: { g:1.0, r:.60, th:0, w:.45, t:[38, 45, 22, 26] },
    drizzle:{ g:.95, r:.28, th:0, w:.20, t:[48, 95, 30, 36] },
    fog:    { g:.30, f:1,   th:0, w:0,   t:[26, 95, 34, 20] },
    snow:   { g:.60, s:.85, th:0, w:.35, t:[36, 95, 30, 30] },
    dust:   { g:.25, d:1,   th:0, w:1,   t:[34, 60, 26, 20] }
  };
  /* what a picked weather looks like */
  const STILL = { rain:{ gloom:1, rain:.62, wet:1, pool:.7, wind:.3 }, storm:{ gloom:1.6, rain:1, wet:1, pool:1, wind:1 }, fog:{ gloom:.3, fog:1 }, snow:{ gloom:.4, snow:.75, cover:1, wind:.2 } };
  const Q = { gloom:0, rain:0, snow:0, fog:0, dust:0, wet:0, pool:0, cover:0, oil:0, wind:0, lead:0, trail:0, art:0, front:"", swap:false, steam:0, light:"" };
  let F = null, wait = 42, count = 0, wetSaid = false, on = true, base = "day", look = "day", rep = null, was = "", bolts = [], due = 6, fadeTill = 0;
  try{ on = localStorage.getItem(KEY) !== "off"; }catch(e){}
  const V = () => rep || Q, pick = () => { const s = document.getElementById("condSelect"); return s && s.value || S.cond; };
  const phase = () => ((S.time || 0) % 240) / 240, isNight = c => c === "night" || c === "cycle" && phase() > .50 && phase() < .87;
  const holds = () => !!S.career_run || SHORT.includes(S.mode) || ROOF.includes(S.mode), lives = () => on && LIGHT.includes(pick()) && !holds();
  const heat = () => (S.mode === "desert" || S.mode === "topspeed" ? 2.6 : { summer:1.3, winter:.5 }[seasonNow()] || 1) * (isNight(pick()) ? .6 : 1);

  /* the weather a place gets. The first front of a drive is a real storm, or snow in winter */
  function choose(){
    const m = S.mode, sn = seasonNow(), nt = isNight(pick()), hot = m === "desert", high = ["mountain", "touge", "hill", "pass", "rally"].includes(m);
    if (!count++) return sn === "winter" ? "snow" : "storm";
    const w = hot ? { dust:5, storm:3, shower:1 } : sn === "winter" ? { snow:6, drizzle:1, fog:nt ? 0 : 1 }
      : { storm:3 + (sn === "summer" ? 2 : 0) + (high ? 1 : 0), shower:4 + (sn === "spring" ? 3 : 0) + (m === "coast" ? 2 : 0), drizzle:2 + (sn === "autumn" ? 3 : 0) - (sn === "summer" ? 1 : 0), fog:nt ? 0 : (high || m === "coast" ? 2 : .5) + (sn === "autumn" ? 1.5 : 0) };
    let t = 0; for (const k in w) t += w[k]; let r = R() * t; for (const k in w){ r -= w[k]; if (r <= 0) return k; } return "shower";
  }
  function start(kind){ const k = KIND[kind] || KIND.storm, s = rnd(.9, 1.15); F = { kind:KIND[kind] ? kind : "storm", k, t:0, a:k.t[0], h:k.t[0] + k.t[1] * s }; F.z = F.h + k.t[2]; F.end = F.h + k.t[2] * .4 + k.t[3]; Q.front = F.kind; Q.art = R() * 3 | 0; Q.lead = Q.trail = 0; due = 14; }
  function drop(){ F = null; Q.front = ""; Q.lead = Q.trail = 0; Q.swap = false; }

  function tick(dt){                                             /* from the driving step, so it stands still in menus */
    const p = pick(), t = S.time || 0, breath = .5 + .5 * Math.sin(t * .23) * Math.sin(t * .071 + 1), W = {};
    if (S.mode !== was){ was = S.mode; if (holds()){ drop(); Object.assign(Q, { wet:0, pool:0, cover:0, oil:0 }); } }
    Q.light = LIGHT.includes(p) ? p : "";
    if (!lives()){
      if (F) drop(); Object.assign(W, STILL[LIGHT.includes(p) ? "" : p]);
      if (W.rain) W.rain *= .86 + .28 * breath; if (W.snow) W.snow *= .8 + .4 * breath;
      if (W.wet) Q.wet = Math.max(Q.wet, W.wet), Q.pool = Math.max(Q.pool, W.pool); if (W.cover) Q.cover = 1; Q.oil = 0; if (holds() && !W.wet) Q.wet = Q.pool = Q.cover = 0;
    } else {
      if (!F && (wait -= dt) <= 0) start(choose());
      if (F){
        const k = F.k, u = F.t += dt, up = sm(u / F.a), full = sm((u - F.a) / 15), ease = 1 - sm((u - F.h) / k.t[2]), gone = 1 - sm((u - F.h - k.t[2] * .4) / k.t[3]), fall = ease * (.10 * sm((u - F.a + 8) / 10) + .90 * full) * (.88 + .16 * breath);
        W.gloom = k.g * (.62 * up + .38 * full) * gone; W.rain = (k.r || 0) * fall; W.snow = (k.s || 0) * fall; W.fog = (k.f || 0) * full * ease; W.dust = (k.d || 0) * sm((u - F.a * .6) / 16) * ease;
        W.wind = k.w * (.15 + .85 * sm((u - F.a * .45) / (F.a * .5))) * (.25 + .75 * ease) * gone;
        Q.lead = u / (F.a + 8); Q.trail = Math.max(0, (u - F.h - k.t[2] * .15) / (F.end - F.h - k.t[2] * .15));
        Q.swap = !k.d && !k.s && u > F.a - 5 && u < F.h + k.t[2] * .75;
        if (u > F.end){ drop(); wait = rnd(110, 230) * (heat() > 2 ? 1.6 : 1); }
      }
    }
    /* on a ride the weather of the place comes with its light: 99w */
    const turn = window.TRAVEL && TRAVEL.sees(Q); if (turn){ for (const n of ["gloom", "rain", "snow", "fog", "dust", "wind"]) Q[n] = TRAVEL.mix(turn[n], W[n] || 0); for (const n of ["wet", "pool", "cover"]) Q[n] = TRAVEL.mix(turn[n], W[n] || 0); if (S.cond !== p && !lives()) S.cond = p; return; }
    const q = dt * (F ? .5 : .9); for (const n of ["gloom", "rain", "snow", "fog", "dust", "wind"]) Q[n] = to(Q[n], W[n] || 0, q, q);
    /* the road: the first drops spot it, half a minute of real rain floods it. It dries by heat, wind and sun, and the puddles last longest */
    const dry = heat() * (1 + Q.wind * .5) * (Q.gloom > .5 ? .35 : 1), melt = Q.cover > 0 && Q.snow < .05 ? dt * dry / 45 : 0;
    if (Q.wet < .05 && Q.rain < .05) Q.oil = Math.min(1, Q.oil + dt / 240); else if (Q.rain > .1) Q.oil = Math.max(0, Q.oil - dt * Q.rain / 40);      /* what cars left on a dry road floats up first */
    if (Q.rain > .02) Q.wet = to(Q.wet, Math.min(1, .30 + Q.rain * 1.2), dt * (.012 + Q.rain * .085), dt / 90); else if (Q.dust < .1) Q.wet = Math.max(0, Q.wet - dt * dry / 165);
    if (Q.rain > .15) Q.pool = to(Q.pool, Math.min(1, Q.rain * 1.15), dt * Q.rain / 42, dt / 200); else Q.pool = Math.max(0, Q.pool - dt * dry / (Q.pool > .5 ? 130 : 260));
    if (Q.snow > .1) Q.cover = Math.min(1, Q.cover + dt * Q.snow / 24); else if (melt){ Q.cover = Math.max(0, Q.cover - melt); Q.wet = Math.max(Q.wet, Math.min(.6, Q.cover + .1)); }
    Q.steam = to(Q.steam, Q.wet > .25 && Q.gloom < .45 && Q.rain < .05 && heat() > .9 && !isNight(p) ? Math.min(1, Q.wet * 1.3) : 0, dt / 14, dt / 10);
    if (lives()){ const c = S.cond, now = Q.rain > (c === "rain" || c === "storm" ? .05 : .09) ? Q.rain > (c === "storm" ? .76 : .84) ? "storm" : "rain" : Q.snow > .12 ? "snow" : Q.fog > .4 ? "fog" : p; if (c !== now) S.cond = now; } else if (S.cond !== p) S.cond = p;
    if (Q.wet >= .5) wetSaid = true; else if (wetSaid && Q.wet < .06 && Q.rain < .02){ wetSaid = false; if (Math.abs(S.speed) > 3) say("The road is dry again. Full grip."); }
    strike(dt);
  }
  /* one strike is one thing: the bolt, the light on everything, and the thunder after as many seconds as it is far away */
  function strike(dt){
    const th = F ? F.k.th * (F.t < F.a * .35 ? 0 : 1) * (Q.trail > .8 ? 0 : 1) : pick() === "storm" && !holds() || S.cond === "storm" && !F ? 1 : 0, t = S.time || 0; bolts = bolts.filter(b => t - b.at < 1.2 && t >= b.at);
    if (!th || (due -= dt) > 0) return; const peak = F ? clamp(1 - Math.abs(F.t - (F.a + F.h) / 2) / ((F.h - F.a) / 2 + 26), 0, 1) : .7;
    due = rnd(3.5, 9) * (1.9 - peak); const far = Math.max(.35, rnd(.5, 3.2) + (1 - peak) * rnd(2.5, 6.5)), b = { at:t, far, x:rnd(.10, .92), v:R() * 8 | 0, inside:R() < .25 + (far > 4 ? .4 : 0) }; bolts.push(b);
    if (window.WEA_SND) WEA_SND.thunder(far); else if (typeof thunderSound === "function") setTimeout(thunderSound, far * 2900);
  }
  const flashOf = b => { const f = (S.time || 0) - b.at; return f < 0 || f > .5 ? 0 : (f < .07 ? 1 : f < .12 ? .25 : f < .20 ? .9 : Math.max(0, .5 - f) * 1.4) / (1 + b.far * .45); };

  addEventListener("load", () => { const s = document.getElementById("condSelect"); if (s) s.addEventListener("change", () => { drop(); if (s.value !== "snow") Q.cover = 0; wait = 42; count = 0; fadeTill = 0; }); });
  const roof = () => S.inTunnel || ROOF.includes(S.mode), g = (n, f) => ({ enumerable:true, get:f || (() => V()[n]) });
  return Object.defineProperties({ KIND, tick, start, drop, pick, isNight:() => isNight(V().light || pick()), night:() => isNight(V().light || S.cond), bolts:() => rep ? [] : bolts, lives, roof,
    on:v => { if (v === undefined) return on; on = v; if (!v) drop(); try{ localStorage.setItem(KEY, v ? "on" : "off"); }catch(e){} return on; },
    /* the frame (62) asks: which light, and which painted world */
    light:() => V().light || S.cond,
    scene(c){ base = c; const f = V(); let l = c; if (f.light && f.cover > (look === "snow" ? .25 : .32)) l = c === "night" ? c : "snow"; else if (f.light && f.swap) l = f.front === "fog" ? c === "night" ? c : "fog" : c === "night" ? "nrain" : "rain"; if (l !== look){ if (f.light && (f.front || f.cover)) fadeTill = performance.now() + 12e3; look = l; } return l; },
    fade:() => performance.now() < fadeTill ? 9 : 1.4,
    soon(c){ if (rep) return null; const f = Q; if (look === "snow" && f.light) return f.cover < .55 && f.snow < .1 ? base : null; if (!F) return null; if (!f.swap && F.t > F.a - 30 && F.t < F.a) return F.k.d ? null : F.kind === "snow" ? c === "night" ? null : "snow" : F.kind === "fog" ? c === "night" ? null : "fog" : c === "night" ? "nrain" : "rain"; return f.swap && F.t > F.h - 20 ? base : null; },
    /* water under the tires, 0 dry to 1 wet: the wheel tracks dry first */
    wetHere(lat){ if (roof()) return 0; const w = V().wet * (1 - V().cover);      /* snow on top of it counts instead */
      if (w >= .9 || w <= 0) return w; const y = lat === undefined ? S.lat : lat, L = lanesForMode(); let d = 9; for (const l of L) d = Math.min(d, Math.abs(y - l)); return clamp(w - (V().rain < .05 ? .16 * (1 - clamp(d / .22, 0, 1)) : 0), 0, 1); },
    /* how much deeper than plain rain it stands */
    deep:() => roof() ? 0 : clamp((V().rain - .74) / .22, 0, 1),
    cover:() => roof() ? 0 : V().cover, snap:() => Object.assign({}, Q), age:() => F ? F.t : 1e9, show:f => { rep = f || null; }
  }, { rain:g("rain", () => roof() ? 0 : V().rain), snow:g("snow", () => roof() ? 0 : V().snow), wet:g("wet"), pool:g("pool"), wind:g("wind", () => V().wind * (.68 + .32 * Math.sin((S.time || 0) * .9) * Math.sin((S.time || 0) * .37 + 2))), gloom:g("gloom"), fog:g("fog"), dust:g("dust"), oil:g("oil"), steam:g("steam"), lead:g("lead"), trail:g("trail"), art:g("art"), front:g("front"), look:g("look", () => look),
    flash:g("flash", () => S.inTunnel || rep ? 0 : bolts.reduce((m, b) => Math.max(m, flashOf(b)), 0)), next:g("next", () => F ? F.t < F.a ? { kind:F.kind, in:F.a - F.t } : null : lives() ? { kind:"", in:wait + KIND.storm.t[0] } : null) });
})();
