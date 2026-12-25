/* ---- how cars come into view and leave it (61n) ----
   1. Edge of the screen: a car ahead starts small and faint, like something far down the road,
      and grows to full size over PXA.zone metres. Behind you it fades and shrinks a little on its way out.
   2. A car added or taken away in plain sight fades in or out over half a second.
   PXA.of(o, len) answers { fade, grow } for a car. 65, 61k and the light code (61j) all use it,
   so the car, its shadow and its lights always agree. Test: test/appear.py */
const PXA = { on:true, zone:8, right:22, left:12, dist:0, mode:"", known:new Map(), gone:{ traffic:[], cops:[] }, T:0.5 };
const pxEase = k => { k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); };
PXA.of = function(o, len){
  if (!PXA.on) return { fade:1, grow:1 };
  const rel = o.dist - PXA.dist, h = (len || 4.6) / 2, inR = PXA.right + h - rel, inL = rel + PXA.left + h, v = PXA.known.get(o.ref || o);
  const own = o.pxGone !== undefined ? o.pxGone : v ? v.a : 1;
  return { fade:pxEase(inR / (PXA.zone * .55)) * pxEase(inL / 3.5) * pxEase(own), grow:(.74 + .26 * pxEase(inR / PXA.zone)) * (.90 + .10 * pxEase(inL / 4)) };
};
/* once a frame, before anything asks: q = { dist, playerX, ppm, VW, dt } */
PXA.tick = function(q){
  q.dt = Math.max(0, q.dt || 0);      /* a clock set back must not upset the easing */
  const home = document.body.classList.contains("ui-home"); PXA.on = !home && S.mode !== "dyno" && S.mode !== "mechanic";
  const cut = !PXA.on || S.replayActive || PXA.mode !== S.mode || Math.abs(q.dist - PXA.dist) > 40;      /* a new scene, not a drive */
  PXA.dist = q.dist; PXA.mode = PXA.on ? S.mode : ""; PXA.right = (q.VW - q.playerX) / q.ppm; PXA.left = q.playerX / q.ppm;
  const want = PXA.right * (.30 + .28 * clamp(Math.abs(S.speed || 0) / 45, 0, 1)); PXA.zone += (want - PXA.zone) * (cut ? 1 : 1 - Math.exp(-q.dt / .8));
  const now = new Map(), dt = q.dt, seen = (o, h) => { const r = o.dist - PXA.dist; return r > -PXA.left - h && r < PXA.right + h; };
  for (const list of ["traffic", "cops"]) for (const o of S[list] || []){ const k = o.ref || o, v = PXA.known.get(k), on = seen(o, (o.len || 4.9) / 2);
    now.set(k, { list, o, on, a:cut ? 1 : v ? Math.min(1, v.a + dt / PXA.T) : on ? 0 : 1 }); }
  if (cut) PXA.gone = { traffic:[], cops:[] };
  else {
    for (const [k, v] of PXA.known) if (!now.has(k) && v.on) PXA.gone[v.list].push(Object.assign({}, v.o, { ref:k, pxGone:v.a }));      /* a picture only: physics never sees it */
    for (const list in PXA.gone) PXA.gone[list] = PXA.gone[list].filter(o => { o.dist += S.uiPaused ? 0 : (o.speed || 0) * dt; o.pxGone -= dt / PXA.T; return o.pxGone > 0; });
  }
  PXA.known = now;
};
PXA.all = list => PXA.gone[list].length ? (S[list] || []).concat(PXA.gone[list]) : S[list] || [];
