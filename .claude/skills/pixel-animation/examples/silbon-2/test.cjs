// Ten seconds to judge him, the car and the sound: he runs beside it, and then he is faster.
"use strict";
const K = require("../../kit/scene.cjs"), B = require("../../kit/creature.cjs"), E = require("../../kit/land.cjs"), { clamp, lerp, seg, es, noise, move, mm, turn } = K, SIN = Math.sin;
const C = K.loadCar(require.resolve("../../kit/car-classic.gz")), V = 23, Z = 1.8, CUT = [0, 3.1, 5.9, 7.3, 9.72], dur = 11;
const sh = (t, a, f = 5) => [(noise(t * f, 1) - .5) * a, (noise(t * f, 2) - .5) * a, (noise(t * f, 3) - .5) * a], plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const kick = (t, t0, a) => { const f = Math.floor((t - t0) * 24 + .5); return f < 0 || f > 6 ? [0, 0, 0] : [0, (f % 2 ? -a : a) * (1 - f / 7), 0]; }; // a hit: the sign flips every frame, gone in 7
// where he is: along the road from the middle of the car, and across it
const lead = t => t < 3.1 ? lerp(-7.5, -.3, es(t, .5, 2.7)) : t < 5.9 ? lerp(-1.5, -.75, es(t, 3.1, 4.2)) : t < 7.3 ? lerp(-1.1, .9, seg(t, 5.9, 7.3)) : lerp(.4, 6.3, K.ease(seg(t, 7.3, 9.6)) * .6 + .4 * seg(t, 7.3, 9.6)), across = t => t < 3.1 ? lerp(-1.9, -.75, es(t, .8, 2.8)) : t < 5.9 ? lerp(-.75, -.25, es(t, 4.3, 5.5)) : t < 7.3 ? -.45 : lerp(-.6, .55, es(t, 7.8, 9.5));
const gaze = t => t < 1.6 ? .15 : t < 3.1 ? lerp(.15, 1.35, es(t, 1.9, 2.15)) : t < 5.9 ? 1.5 : t < 7.3 ? 1.2 : t < 8.5 ? 1.0 : lerp(1.0, -.02, es(t, 8.5, 8.68)); // the head snaps, the body doesn't
function frame(out, t) {
  const X = V * t, list = [], bump = [(noise(t * 7, 9) - .5) * .05, (noise(t * 9, 4) - .5) * .018], S = { L: K.LOOKS.night, t, list, focus: [X + 1, 0, 0], dash: 1, wet: .55 }, b = mm(move(0, .0 + bump[0] * .6, 0), turn("z", bump[1] * .6));
  const shot = CUT.findIndex((c, i) => t < (CUT[i + 1] ?? 99)), car = { X: move(X, 0, Z), body: b, roll: X / .36, steer: (noise(t * 1.3, 7) - .5) * .05 }; const him = B.run(t, V, { stoop: shot === 1 ? .55 : shot === 3 ? .62 * es(t, 8.75, 9.35) : 0, reach: shot === 3 ? es(t, 8.9, 9.3) : 0, look: shot === 1 ? 0 : gaze(t), pitch: shot === 3 ? lerp(.1, .30, es(t, 8.5, 8.7)) : shot === 1 ? -.02 : lerp(.08, .42, es(t, 1.9, 2.15)), lit: shot === 1 ? 1.1 : undefined, roll: shot === 1 ? lerp(.1, .34, es(t, 4.45, 4.6)) : shot === 3 ? .5 * es(t, 8.5, 8.7) : .12 * SIN(t * 3) });
  if (shot === 4) { out.fill(0); return; }
  K.putCar(list, C, car); list.push({ o: E.driver(C, { yaw: t < 4.25 ? -.1 + .1 * SIN(t) : lerp(-.1, -1.45, es(t, 4.25, 4.5)) * (1 - .9 * es(t, 5.45, 5.6)), lean: .02 + .05 * es(t, 5.5, 5.7), steer: car.steer }), X: mm(car.X, b), inside: 1, car: 1 }); let body = B.build(him), at = move(X + lead(t), 0, across(t));
  if (shot === 1) { // he bends down to the window, turned to the car, and his head comes in first
    const A = -1.5, w = [lerp(-1.5, -.01, es(t, 3.5, 4.25)) + .01 * es(t, 4.5, 5.6), lerp(1.55, 1.10, es(t, 3.9, 4.4)) + .02 * SIN(t * 12), Z - lerp(1.75, 1.16, es(t, 4.0, 5.3))], h = body.at.head;
    const q = es(t, 5.05, 5.16), to = K.at(turn("y", -A), [-.13 - w[0], .97 - w[1], Z - .975 - w[2]]); him.hands[1] = { p: K.add(h, [lerp(.1, to[0], q), lerp(-.7, to[1], q), lerp(.5, to[2], q)]), f: K.norm([.1, 1, -.10]), n: [-1, .1, 0], curl: .12, open: 1.3 }; him.hands[0].p = K.add(h, [-.1, -.9, -.5]);
    body = B.build(him); at = mm(move(X + w[0], w[1], w[2]), mm(turn("y", A), move(-h[0], -h[1], -h[2]))); }
  B.put(list, body, at);
  S.head = { p: [X + 2.36, .67, Z], dir: [1, -.045, 0], k: 1 + .05 * noise(t * 20, 8) }; S.lights = [-.55, .55].map(z => ({ p: [X - 2.65, .72, Z + z], c: [1.15, .045, .015], r: .7, in: 0 }));
  S.puffs = []; for (let i = 0; i < 46; i++) { const q = K.hash(i, 800), x = X + ((q * 40 - t * (1 + q) * 2 + K.hash(i, 5) * 60) % 26 + 26) % 26 - 9; S.puffs.push({ p: [x, .15 + 1.6 * K.hash(i, 6), (K.hash(i, 7) - .5) * 9], r: .012, a: .5, c: [.5, .42, .28], add: 1 }); }
  const T = him.touch; T.forEach((q, i) => { if (q.down) S.puffs.push({ p: [X + lead(t) + q.x - .15, .07, across(t) + q.z], r: .26, a: .35, c: [.06, .055, .05], n: 9 + i }); }); // dust under his hands
  if (shot === 0) { const k = es(t, 0, 3.1); K.look(plus([X + lerp(8.2, 4.9, k), lerp(.55, 1.15, k), lerp(-4.6, -4.9, k)], sh(t, .10)), plus([X + lerp(-.6, .0, k), lerp(1.15, 1.45, k), lerp(1.0, .1, k)], sh(t + 9, .10)), 48); }
  else if (shot === 1) { const k = es(t, 3.1, 5.9); K.look(plus([X + lerp(-.06, -.04, k), lerp(1.02, 1.0, k), Z + lerp(.47, .42, k)], plus(sh(t, .018, 7), kick(t, 5.13, .022))), plus([X + lerp(-.10, -.08, k), lerp(1.07, 1.10, k), Z - .6], sh(t + 9, .03, 6)), lerp(54, 42, k)); S.lights.push({ p: [X + .35, .90, Z - .30], c: [.16, .22, .12], r: .34, in: 2 }, { p: [X + .25, 1.45, Z - 1.02], c: [.50, .55, .58], r: .9, in: 0 }); S.exposure = 1.3; S.lights[0].c = S.lights[1].c = [.25, .01, .004]; S.haze = .6; S.glass = .35; S.lights.push({ p: [X + .22, .80, Z - .95], c: [.62, .50, .34], r: .5, in: 0 }); }
  else if (shot === 2) { const k = seg(t, 5.9, 7.3); K.look(plus([X + lerp(3.3, 3.7, k), .30, -1.55], sh(t, .09, 9)), plus([X + .4, 1.22, .05], sh(t + 9, .09, 9)), 66, .10); S.exposure = 1.1; }
  else { const k = seg(t, 7.3, 9.72); K.look(plus([X + lerp(9.2, 8.3, k), lerp(.62, 1.25, k), lerp(-.9, .35, k)], plus(sh(t, .08, 8), kick(t, 8.9, .05))), plus([X + lerp(2, 5.5, k), lerp(1.15, 2.0, k), lerp(.5, .55, k)], sh(t + 9, .08, 8)), lerp(46, 58, k)); S.haze = .8; }
  for (const z of [-.66, -.46, .46, .66]) { const p = [X + 2.44, .66, Z + z], d = K.sub(K.cam.p, p), l = K.len(d), a = clamp(d[0] / l); if (a > .05 && shot !== 1) { S.puffs.push({ p: [p[0] + .05, p[1], p[2]], r: .17, a: 7 * a, c: [1, .84, .55], add: 1 }, { p: [p[0] + .06, p[1], p[2]], r: .9, a: .7 * a * a, c: [1, .8, .5], add: 1 }); } }
  for (const z of [-.55, .55]) if (K.cam.p[0] < X - 2.5) S.puffs.push({ p: [X - 2.5, .74, Z + z], r: .4, a: .5, c: [1, .05, .02], add: 1 });
  E.put(list, K.cam.p[0], t, { gust: (x, z) => z < 0 || z > 0 ? .35 * Math.exp(-((x - X + 2) ** 2) / 14) * Math.sign(z) * Math.exp(-(Math.abs(z) - 4) * .5) : 0 }); S.fade = es(t, 0, .35); K.render(out, S);
}
module.exports = { W: K.W, H: K.H, fps: 24, dur, frame, CUT, V, lead, across };
