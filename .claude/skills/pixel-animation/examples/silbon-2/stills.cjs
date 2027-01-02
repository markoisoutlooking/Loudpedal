// node kit/make.cjs stills examples/silbon-2/stills.cjs out.png 0|1|2     him, standing still
"use strict";
const K = require("../../kit/scene.cjs"), B = require("../../kit/creature.cjs"), E = require("../../kit/land.cjs"), C = K.loadCar(require.resolve("../../kit/car-classic.gz"));
function frame(out, n) { const list = [], S = { L: K.LOOKS.night, t: 2, list, focus: [0, 0, 0], wet: .7, puffs: [] };
  if (n === 0) { K.putCar(list, C, { X: K.mm(K.move(-7.2, 0, 1.9), K.turn("y", -.10)) }); B.put(list, B.build(B.stand(1.4, { head: { yaw: -.35, roll: .34, pitch: .30 }, hunch: .30, brim: .02 })), K.mm(K.move(1.4, 0, .5), K.turn("y", -1.95)), { rim: [.10, .14, .22] }); S.head = { p: [-4.85, .67, 2.1], dir: [1, .10, -.22], k: .62 }; S.puffs.push({ p: [-4.7, .67, 1.5], r: .9, a: .7, c: [1, .8, .5], add: 1 }, { p: [-4.7, .67, 2.5], r: .9, a: .7, c: [1, .8, .5], add: 1 }); K.look([-.6, .42, 4.6], [1.25, 1.66, .3], 50); }
  else if (n === 1) { B.put(list, B.build(B.stand(1, { mouth: 1, lit: 1, head: { pitch: -.08, yaw: .05, roll: .12 }, hunch: .5, brim: -.12 })), K.ID); S.lights = [{ p: [1.5, 1.95, .55], c: [1.35, 1.0, .62], r: .95 }, { p: [-.6, 3.0, -1.2], c: [.25, .35, .6], r: .9 }]; K.look([1.46, 2.42, .26], [.30, 2.66, .03], 40); }
  E.put(list, K.cam.p[0], 2, {}); K.render(out, S); }
module.exports = { W: K.W, H: K.H, frame, dur: 2 };
