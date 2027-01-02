// node examples/silbon-2/test-sound.cjs out.wav
"use strict";
const A = require("../../kit/sound.cjs"), E = require("../../kit/engine.cjs"), T = require("./test.cjs"), { curve, lerp, clamp, beast, rnd } = A, [c0, c1, c2, c3, END] = T.CUT, m = new A.Mix(T.dur);
const shot = t => t < c1 ? 0 : t < c2 ? 1 : t < c3 ? 2 : 3, per = (...v) => t => t >= END ? 0 : v[shot(t)], near = curve([[0, .05], [2.6, .6], [c1, 1]]), heard = t => t >= END ? 0 : shot(t) ? 1 : near(t);
// ---- the Classic's own V8: third gear, then the driver's foot goes down ----
const rpm = curve([[0, 2380], [5.45, 2460], [5.62, 3350], [7.3, 4150], [9.72, 4750], [12, 4800]]), thr = curve([[0, .28], [5.42, .30], [5.5, 1], [12, 1]]), eng = E.engine("bbv8", END + .02, t => ({ rpm: rpm(t) * (1 + .004 * Math.sin(t * 9)), thr: thr(t), map: .25 + .75 * thr(t), open: .95, mode: 2, room: .2 })).data;
m.put(eng, 0, { gain: t => per(.42, .0, .88, .66)(t) * (shot(t) === 3 ? lerp(1, .8, (t - c3) / 2.4) : 1), pan: per(-.25, 0, -.3, -.05), cut: per(6500, 1000, 9000, 5200), wet: .10 });
m.put(eng, 0, { gain: per(0, .42, 0, 0), pan: .05, cut: 520, wet: .02 }); m.put(eng, 0, { gain: per(0, .16, 0, 0), pan: .1, cut: 2600, low: 700, wet: .02 });
// tires and air
const r0 = A.band(), road = A.make(END, (s) => { const x = rnd(); return r0(x, 310, .8).b * (.8 + .2 * Math.sin(s * 31) * Math.sin(s * 7.3)); }), r1 = A.band(), air = A.make(END, s => r1(rnd(), 900 + 260 * Math.sin(s * 1.7), .5).b * (.7 + .3 * Math.sin(s * 2.9)));
m.put(road, 0, { gain: per(.13, .10, .34, .10), pan: per(-.2, 0, -.4, 0), wet: .03 }); m.put(air, 0, { gain: per(.05, .018, .07, .05), pan: per(.2, -.5, .3, 0), wet: .03 });
// ---- him. Hands and feet land when they land in the picture ----
const TT = .44, pan = t => per(lerp(.75, .1, near(t)), -.35, .25, lerp(.3, 0, clamp((t - c3) * .5)))(t); for (let i = -1; i < 24; i++) [[.02, 1], [.15, 1], [.52, 0], [.64, 0]].forEach(([ph, hand], j) => { const t = (i - ph) * TT; if (t < .1 || t > END) return; const k = heard(t) * [1, .5, 1.75, 1.5][shot(t)]; m.put(beast.slap(hand), t, { gain: k * (hand ? .62 : .46) * (.85 + .15 * rnd()), pan: pan(t) + .08 * rnd(), rate: .92 + .12 * rnd(), cut: shot(t) === 1 ? 900 : 0, wet: .12 }); });
for (let t = .6; t < END; t += TT) { const k = heard(t) * [.5, .22, .6, .5][shot(t)]; A.rattle(m, t + .05, .20 * k, 4, { pan: pan(t), wet: .2 }); // the sack
  const b = beast.growl(.34, { f0: s => 62 + 26 * Math.sin(Math.PI * s / .34), force: s => Math.sin(Math.PI * clamp(s / .33)) ** 1.3, air: 1.5, size: .8, open: s => s * 2 }); m.put(b, t + .10, { gain: heard(t) * [.30, .40, .62, .70][shot(t)], pan: pan(t), cut: shot(t) === 1 ? 1300 : 0, wet: .14 }); A.breath(m, t + .29, .17, .5 * heard(t) * per(.5, .35, .6, .5)(t), { f0: 1500, f1: 2300, pan: pan(t) }); }
// his tune, far and loud. Then, outside the window, quiet
const tune = (t0, f, step, n0, n1, g, o) => A.DO.slice(n0, n1).forEach((n, i) => { const q = f * Math.pow(2, n / 12), d = step * .96; m.put(beast.lips(d + .1, { f: s => q * (1 - .07 * Math.exp(-s * 22) - .012 * s) * (1 + .009 * Math.sin(s * 32) * clamp(s * 5)), force: s => clamp(s / .035) * clamp((d + .08 - s) / .10), air: o.air }), t0 + i * step, { gain: g, ...o }); });
tune(.25, 980, .30, 0, 7, .30, { pan: .5, wet: .75, air: .25 }); tune(3.55, 980, .27, 0, 4, .15, { pan: -.4, wet: .06, air: .9, cut: 2600 });
// the head snaps, the joints with it
m.put(beast.cracks(5), 1.9, { gain: .55, pan: .4, wet: .3 }); m.put(beast.cracks(7, 1.2), 8.5, { gain: 1.0, pan: .1, wet: .25 });
// his hand on the glass
m.add(5.13, .6, s => 1.25 * (Math.sin(6.2832 * (118 - 60 * s) * s) * Math.exp(-s * 20) + .5 * Math.sin(6.2832 * 640 * s) * Math.exp(-s * 34) + .28 * Math.sin(6.2832 * 1530 * s) * Math.exp(-s * 52) + .7 * rnd() * Math.exp(-s * 230)), { pan: -.35, wet: .12 }); { const sq = A.band(); let p = 0; m.add(5.32, .5, s => { p += (1900 + 500 * s + 190 * Math.sin(s * 60)) / A.SR; return .10 * Math.sin(Math.PI * clamp(s / .5)) * sq((p % 1) * 2 - 1, 2500, .25).b; }, { pan: -.35, wet: .05 }); }
m.put(beast.growl(1.15, { f0: s => 46 + 30 * s, force: s => clamp(s / .15) * clamp((1.15 - s) / .2), air: .7, size: .7 }), 4.75, { gain: .52, pan: -.4, cut: 1500, wet: .08 }); A.breath(m, 5.28, .42, 1.1, { f0: 1300, f1: 2600, pan: .05 }); A.heart(m, 4.35, .5); A.heart(m, 4.95, .6); A.heart(m, 5.42, .7);
// strings that close in, a hole, then all of him
A.dread(m, 1.9, 4, k => .34 * k, [110, 116.5, 123.5, 131, 233, 247], { slide: .10 }); A.dread(m, 6.0, 2.55, k => .62 * k * k, [220, 233, 311, 329.6, 466, 494, 622], { slide: .30 });
const sc = 8.58, sd = END - sc; m.put(beast.shriek(sd, { f: curve([[0, 1050], [.16, 1500], [.42, 2150], [.8, 2450], [sd, 1750]]), tear: curve([[0, 0], [.14, .08], [.34, .8], [.55, 1]]), force: curve([[0, 0], [.03, .5], [.3, .8], [.5, 1], [sd, 1]]) }), sc, { gain: .66, pan: .05, wet: .5 }); m.put(beast.growl(sd - .25, { f0: s => 92 + 120 * s, force: s => clamp(s / .12), air: 1.1, size: 1.05, open: 1.4 }), sc + .25, { gain: .75, wet: .35 });
A.hit(m, sc + .30, .8, 41); A.hit(m, END - .03, 1.1, 34);
m.room(3.0); for (let i = Math.round(END * A.SR); i < m.n; i++) { const k = Math.exp(-(i / A.SR - END) * 1.6); m.L[i] *= k; m.R[i] *= k; }
m.wav(process.argv[2], .87, .62);
