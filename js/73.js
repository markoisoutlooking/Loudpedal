
/* =====================================================================
   COOLING, HEATER AND GLASS.
   Engine side: a thermostat keeps the water in the block until it is
   warm, an electric fan cuts in and out when you stand still, the mix of
   antifreeze sets when it boils and when it freezes, and a fan in a new
   car runs on after you switch off.
   Cabin side: the heater takes its warmth from that same water, so a
   cold engine blows cold air. The A/C takes power and dries the air.
   Glass: rime grows on a car that stands in the frost, fog on the inside
   when warm wet air meets cold glass. The heater clears it from the
   edges in, or you scrape it. The middle of your view always stays open.
   ===================================================================== */
(function(){
"use strict";
var X = REAL, tell = X.tell, put = X.put, chip = X.chip, cab = X.D.cabin;

/* ================= 1. the engine's water ================= */
var freezeAt = function(r){ var m = r.mix; return m < .6 ? -37 * Math.pow(m / .5, 1.55) : -48; }, boilAt = function(r){ return 100 + 8 * r.mix / .5 * .8 + (r.level > .5 ? 17 : 4); };      /* the cap holds pressure, that lifts the boiling point */
var cool = X.sys("cooling", {
  fanOn:0, open:0, freezeAt:freezeAt, boilAt:boilAt,
  slow:function(d, r){
    var E = eng(), on = S.engineOn && !(S.cranking > 0), v = Math.abs(S.speed), o = X.air(), EL = X.byName.electrics, el = !X.old(); if (E.electric){ this.fanOn = 0; return; }
    var stuck = Math.round(r.thermo), open = this.open = stuck === 1 ? 1 : stuck === 2 ? .12 : smooth(clamp((S.temp - 83) / 11, 0, 1));
    /* the fan: in at 99, out at 93. An old car's fan hangs on the belt and turns all the time */
    var canFan = el ? !EL.dead("fan") && r.fan < .9 : true; if (el){ if (!canFan) this.fanOn = 0; else if (S.temp > 105) this.fanOn = 2; else if (S.temp > 99) this.fanOn = Math.max(1, this.fanOn); else if (S.temp < 93) this.fanOn = 0; } else this.fanOn = on ? 1 : 0;
    if (on){
      if (el && this.fanOn && v < 14) S.temp -= d * .35 * this.fanOn * open * clamp((S.temp - o) / 80, 0, 1.2);
      if (!canFan && v < 9){ S.temp += d * 2.1 * clamp((S.temp - 70) / 25, 0, 1) * (S.temp < 124 ? 1 : 0); if (S.temp > 104) tell("nofan", 60, "The cooling fan isn't running. Keep moving, the air has to do its work.", true); }
      /* stuck open: it never gets warm at speed. Stuck closed: the radiator sees no water */
      if (stuck === 1 && S.temp > 66 && v > 12) S.temp -= d * .9 * clamp((S.temp - 64) / 14, 0, 1); if (stuck === 2 && S.temp > 80) S.temp += d * .55;
      if (r.thermo > 0 && r.thermo < 1 && S.temp > 90) r.thermo = 0;
      /* hot air outside, and a radiator full of mud or snow */
      var heat = clamp((o - 27) / 14, 0, 1.4) * .10 + clamp((S.dirtLevel || 0) - .7, 0, .3) * .5; if (heat && S.temp > 88 && S.temp < 116 && S.load > .4) S.temp += d * heat;
      if (r.level < .75 && S.temp > 84) S.temp += d * .5 * (1 - r.level);
      if (S.temp > boilAt(r) - 6){ r.level = Math.max(0, r.level - d * .012); tell("boil", 45, "The coolant is boiling out. Stop and let it cool.", true); if (r.level < .35 && !S.coolantLow) S.coolantLow = true; }
      r.coolAge = Math.min(3, r.coolAge + d * 1.1e-5 * (1 + (S.temp > 100 ? 3 : 0))); r.belt = Math.min(3, r.belt + d * 1.4e-5 * (1 + 1.5 * clamp(S.rpm / E.redline - .7, 0, .3) / .3)); if (r.coolAge > 1) r.level = Math.max(.3, r.level - d * 4e-6);
      if (r.belt > 1.35 && !S.beltBroken && Math.random() < d * .0012 * (r.belt - 1) * (S.rpm > E.redline * .7 ? 3 : 1)) __engine.snapBelt();
      if (r.belt > .85 && S.temp < 40 && X.start.just() && X.start.just().t < 4 && Math.random() < d * .7 && window.sfx) sfx("belt_chirp", { gain:.6 });
      /* a tired thermostat gives up one day */
      if (!r.thermo && r.coolAge > 1.6 && Math.random() < d * .00004) { r.thermo = Math.random() < .6 ? 1 : 2; }
    }
    X.lamp("coolant", r.level < .55 || S.coolantLow, "#ff5a4a");
  },
  /* newer cars let the fan run on when they are parked hot */
  park:function(r){ r.runOn = !X.old() && !eng().electric && S.temp > 98 ? 1 : 0; if (r.runOn){ r.at -= 0; S.temp = Math.max(88, S.temp - 9); S.battery = Math.max(11.8, S.battery - .02); } },
  back:function(r, m){
    if (eng().electric) return; var o = X.air(), f = freezeAt(r); if (m > 90 && o < f - 1 && r.tBlock < 0 && !(r.heater && X.home())){ var bad = clamp((f - o) / 12, .1, 1); S.coolantLow = true; r.level = .3; CARS.now().wGasket = Math.min(100, (CARS.now().wGasket || 0) + 9 * bad); S.engDmg = Math.min(100, S.engDmg + .01); r.mix = Math.max(r.mix, .3); setTimeout(function(){ tell("froze", 5, "The coolant froze and pushed a seal out. Too little antifreeze for this cold.", true); }, 1200); }
  }
});

/* ================= 2. the cabin ================= */
var N = { fan:0, heat:0, comp:false, glass:false, ptc:false, wet:.5, auto:true }, comp = 0, compT = 0;
var isAC = function(){ return !X.old() && cab.ac; };
X.sys("climate", {
  now:N,
  slow:function(d, r){
    var E = eng(), on = S.engineOn && !(S.cranking > 0), o = X.air(), t = r.tCabin, v = Math.abs(S.speed), EL = X.byName.electrics, want = cab.want, off = cab.mode === "off", top = S.topDown ? 1 : 0, water = E.electric ? 58 : S.temp;
    N.heat = clamp((water - 32) / 40, 0, 1); var err = want - t, need = clamp(Math.abs(err) / 9, .12, 1), icy = r.frost > .03 || r.fog > .12;
    N.glass = on && icy && !X.old() && !off; N.ptc = on && !X.old() && (E.diesel || E.electric) && err > 5 && water < 60 && !off; var glassWish = cab.mode === "glass" || cab.mode === "auto" && icy;
    N.fan = !on || off || EL.dead("blower") || top && cab.mode === "auto" ? 0 : cab.mode === "glass" ? 1 : glassWish ? Math.max(.7, need) : err > 0 ? need * clamp(.15 + N.heat + (N.ptc ? .4 : 0), .15, 1) : need;
    /* the compressor clicks in and out, stays off below 2 degrees and lets go when you want all the power */
    var dry = glassWish && o > 2, cold = isAC() && err < -1; compT += d; cold = isAC() && err < (N.comp ? -.6 : -2.6); var run = on && isAC() && o > 2 && (cold || dry) && N.fan > 0 && !(S.throttle > .93) && S.temp < 114; if (run !== N.comp && compT > (N.comp ? 4 : 2.2)){ N.comp = run; compT = 0; if (run && window.sfx && !S.uiPaused) sfx("relay_click", { gain:.25 }); }
    comp += ((N.comp ? 1 : 0) - comp) * (1 - Math.exp(-d / .15)); if (!E.electric) put("load", "ac", comp * (5.5 + 5.5 * clamp((Math.max(t, o) - 18) / 16, 0, 1))); else if (on) S.fuel = Math.max(0, S.fuel - d * (comp * .0035 + (N.ptc ? .009 : 0)));
    /* heat in and out: walls, sun, people, heater, A/C. A cabin takes minutes, played four times as fast */
    var q = (o - t) * (.012 + .0016 * v / 10 + (top ? .25 : 0)) + 1.0 * X.sun() * .11 + .03; if (N.fan){ if (err > 0) q += N.fan * ((N.ptc ? .22 : 0) + .85 * N.heat) * clamp(err / 4, 0, 1); if (comp && err < 0) q -= .75 * comp * N.fan * clamp(-err / 3, 0, 1); }
    r.tCabin = clamp(t + q * d * 1.35, -45, 75);
    r.cabinFilter = Math.min(3, r.cabinFilter + d * 1.3e-5 * (S.mode === "desert" || S.offroad ? 5 : 1));

    /* ================= 3. the glass ================= */
    var wetRoad = S.cond === "rain" || S.cond === "storm" || S.cond === "snow", glassT = lerp(o, t, .38) + (N.glass ? 9 : 0) + (N.fan * (glassWish ? 16 : 5) * (N.heat + (N.ptc ? .3 : 0))) - clamp(v / 30, 0, 1) * 2;
    /* breath and wet shoes make the cabin damp; fresh air and the A/C take it away */
    N.wet = clamp(N.wet + d * ((wetRoad ? .012 : .006) - N.fan * .018 * (o < t ? 1 : .4) - comp * .05 - (top ? .5 : 0)), .22, .96);
    var gap = X.dewOf(Math.max(t, 1), N.wet) - glassT; r.fog = clamp((r.fog || 0) + d * clamp(gap * .013, -.16, .06) - d * (cab.mode === "glass" ? .05 : 0) * N.fan, 0, 1); if (glassT < 0 && r.fog > .5) r.frost = Math.min(1, r.frost + d * .003);
    if (r.frost > 0){ r.frost = Math.max(0, r.frost - d * clamp((glassT - 1) * .0035, 0, .09) * (r.frost > .5 ? 1 : 1.5)); if (S.wipe && r.frost > .2 && r.frost < .55) r.frost -= d * .01, r.wiper = Math.min(2, r.wiper + d * .0015); }
    var ice = X.street() && r.frost > .04; if (ice) chip("frost", 6, r.frost > .55 ? N.heat < .3 && !N.glass ? "Frozen glass, the heater is still cold" : "Frozen glass, it's melting" : "Clearing the glass", 1 - r.frost, "#bfe6ff"); else if (r.fog > .3 && X.street()) chip("frost", 5, "The windows are fogging up", 1 - r.fog, "#cdd6e0"); else chip("frost");
    X.lamp("glass", ice && (N.glass || N.fan > .5), "#ffb52e"); draw(X.street() && (cam() || r.frost > .3) ? r.frost : 0, X.street() && cam() ? r.fog || 0 : 0);
  },
  back:function(r, m){
    r.fog = 0; N.wet = clamp(.3 + .5 * X.hum(), .3, .9); r.tCabin = clamp(r.tCabin, X.air(), X.air() + 25);
    if (X.air() <= .5 && m > 40 && X.street() && r.tBlock < 25) r.frost = clamp(r.frost + m / 420 * X.hum() * (S.cond === "snow" ? 1.6 : 1.1), 0, S.cond === "snow" ? 1 : .85); else if (X.air() > 3) r.frost = 0;
  }
});
/* only the cameras behind a windshield show fog on it */
function cam(){ return document.body.classList.contains("cd-on") || !!(window.DASH && DASH.on && DASH.on()) || S.cockpit; }
/* scraping: a button beside the road while you stand still */
var bt = document.createElement("button"); bt.id = "scrapeBtn"; bt.type = "button"; bt.textContent = "Scrape the ice"; bt.style.cssText = "position:fixed;z-index:30;left:50%;top:calc(104px + env(safe-area-inset-top,0px));transform:translateX(-50%);min-height:48px;padding:0 20px;border:0;border-bottom:4px solid #4d86a8;border-radius:4px;background:#bfe6ff;color:#0d1a24;font:800 18px var(--head,sans-serif);display:none"; document.body.appendChild(bt); var scr = 0;
bt.addEventListener("click", function(){ var r = X.R; if (!r) return; scr = Math.min(1, scr + 1); r.frost = Math.max(0, r.frost - .17 - .05 * Math.random()); rub(); if (window.sfx) sfx("scrape_metal", { gain:.35, rate:1.7 }); if (r.frost < .05){ r.frost = 0; tell("scraped", 1, "Clear view. Off you go.", false, true); } });
X.sys("scraper", { slow:function(d, r){ var show = r.frost > .12 && Math.abs(S.speed) < .6 && X.street() && !S.uiPaused; if ((bt.style.display !== "none") !== show) bt.style.display = show ? "block" : "none"; } });
setInterval(function(){ if (bt.style.display !== "none" && (S.uiPaused || X.home() || !X.R)) bt.style.display = "none"; if (!X.R) draw(0, 0); }, 300);

/* ---------- the picture: ferns of ice grown once, thinned out as they melt ---------- */
var cv = document.createElement("canvas"); cv.id = "frostX"; cv.setAttribute("aria-hidden", "true"); (function(){ var g = document.getElementById("glassX") || document.getElementById("roadCanvas"); g.parentElement.insertBefore(cv, g.nextSibling); })();
var W = 232, H = 106, grown = null, key = "", wipes = [];
function grow(){
  var g = new Float32Array(W * H), rn = function(n){ return pxHash(n * 1.713 + 5.1); }, n = 0, i;
  var dot = function(x, y, a){ x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) g[y * W + x] = Math.max(g[y * W + x], a); };
  /* ferns: a stem from the edge with side branches that get shorter */
  var fern = function(x, y, a, len, s, lv){ for (var q = 0; q < len; q++){ x += Math.cos(a); y += Math.sin(a); a += (rn(n++) - .5) * .16; dot(x, y, s * (1 - .55 * q / len)); if (lv && q % 3 === 1){ var l = (len - q) * .42 * (.7 + .6 * rn(n++)); fern(x, y, a + 1.02, l, s * .82, lv - 1); fern(x, y, a - 1.02, l, s * .82, lv - 1); } } };
  for (i = 0; i < 46; i++){ var side = i % 4, t = rn(n++), x = side === 0 ? t * W : side === 1 ? W : side === 2 ? t * W : 0, y = side === 0 ? 0 : side === 1 ? t * H : side === 2 ? H : t * H, a = Math.atan2(H * .5 - y, W * .5 - x) + (rn(n++) - .5) * .9; fern(x, y, a, 17 + 22 * rn(n++), 1, 2); }
  /* a haze of rime behind them, thick at the edges, open in the middle */
  for (var yy = 0; yy < H; yy++) for (var xx = 0; xx < W; xx++){ var ex = Math.abs(xx / W * 2 - 1), ey = Math.abs(yy / H * 2 - 1), e = clamp(Math.max(Math.pow(ex, 3), Math.pow(ey, 2.2)) * 1.25 - .10, 0, 1), k = yy * W + xx; g[k] = Math.max(g[k] * (.35 + .65 * e), e * (.42 + .32 * rn(k * .37))); }
  return g;
}
function rub(){ wipes.push([.15 + .7 * Math.random(), .15 + .6 * Math.random(), Math.random() < .5 ? 1 : -1]); if (wipes.length > 9) wipes.shift(); key = ""; }
function draw(frost, fog){
  var f = Math.round(frost * 24), m = Math.round(fog * 14), k = f + "," + m + "," + wipes.length; if (k === key) return; key = k; var show = f > 0 || m > 1; if (document.body.classList.contains("frost-on") !== show) document.body.classList.toggle("frost-on", show); if (!show){ wipes = []; return; }
  if (cv.width !== W){ cv.width = W; cv.height = H; } if (!grown) grown = grow(); var c = cv.getContext("2d"), im = c.createImageData(W, H), p = im.data, a = f / 24, fg = m / 14;
  for (var y = 0, i = 0; y < H; y++) for (var x = 0; x < W; x++, i++){
    var ex = Math.abs(x / W * 2 - 1), ey = y / H, mid = clamp(1 - Math.max(Math.pow(ex, 2), Math.pow(Math.abs(ey * 2 - 1), 2)) * 1.1, 0, 1), ic = clamp((grown[i] - (1 - a) * (1.02 - .15 * ey)) * 3.2, 0, 1) * (1 - .55 * mid) * Math.min(1, a * 2.4), q = 0;
    for (var w = 0; w < wipes.length && ic; w++){ var u = wipes[w], dx = x / W - u[0], dy = y / H - u[1] - dx * .35 * u[2]; if (Math.abs(dy) < .055 && Math.abs(dx) < .24) ic *= .12; }
    /* fog stays off the lower middle, where the warm air comes out */
    if (fg){ q = clamp(fg * 1.25 - mid * .55 - clamp(ey - .55, 0, .4) * .9, 0, 1) * .5; }
    var al = Math.max(ic * .86, q); if (al < .02) continue; var j = i * 4, hi = ic > .55 && (x + y) % 3 === 0 ? 18 : 0; p[j] = ic >= q ? 214 + hi : 205; p[j + 1] = ic >= q ? 233 + hi : 212; p[j + 2] = 246; p[j + 3] = Math.round(al * 6) / 6 * 255;
  }
  c.putImageData(im, 0, 0);
}
X.glass = { draw:draw, rub:rub };
})();
