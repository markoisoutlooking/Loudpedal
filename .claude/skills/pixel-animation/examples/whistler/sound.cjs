// node examples/whistler/sound.cjs out.wav    the sound of The Whistler, on the times of film.cjs
"use strict";
const K = require("../../kit/sound.cjs"), { Mix, curve } = K, m = new Mix(119.5);
const inside = t => (t > 18 && t < 28) || (t > 48 && t < 77) || (t > 85 && t < 99) ? 1 : 0;
// the night. It goes quiet when he listens
K.insects(m, 6, 86, curve([[6, 0], [8, 1], [17.9, 1], [18, .4], [27.9, .4], [28, 1.1], [30.5, 1.1], [30.56, 0], [85.6, 0], [87, .45], [91.3, .45], [91.36, 0]]));
K.wind(m, 0, 119.5, curve([[0, 0], [2, .25], [28, .3], [31, .9], [37, .5], [48, .28], [60, .5], [77, .8], [85, .2], [91, .2], [97, .6], [98.5, .5], [98.65, 0], [99.8, 0], [102, .6], [108.9, .6], [109, .12], [118, .1], [119, 0]]));
// the car
const rough = t => t > 38.3 && t < 41.6 ? (Math.sin(t * 31) + Math.sin(t * 47) > -.3 ? 1 : .12) : 1;
K.engine(m, 7, 35, curve([[7, 1950], [38.3, 1950], [39.5, 1300], [41.6, 420]]), t => curve([[7, 0], [9, .55], [17.95, .55], [18, .75], [27.95, .75], [28, .05], [36.9, .05], [37, .6], [40.8, .5], [41.7, 0]])(t) * rough(t), inside);
K.hit(m, 41.6, .3, 60);
for (const [t, d] of [[49.2, 1.4], [52, 1.2], [80.15, .75]]) K.crank(m, t, d, .42);
K.engine(m, 80.9, 17.5, curve([[80.9, 700], [81.3, 2600], [82.1, 1500], [85, 4100], [85.05, 2300], [88, 2050], [97.3, 2050], [97.9, 900], [98.3, 300]]), t => curve([[80.9, .3], [81.1, .9], [84, .9], [85, .3], [85.05, .8], [97.4, .7], [98.2, 0]])(t) * (t > 97.3 && Math.sin(t * 40) < -.2 ? .1 : 1), inside);
// his whistle: loud, he is far
K.whistle(m, 18.6, 587.3, .46, .34, { wet: .5, pan: .25, breath: .05 });
// the driver whistles it back, bored and a bit off
[0, 2, 4, 5, 7, 9, 11].forEach((n, i) => K.note(m, 24.3 + i * .36, 880 * Math.pow(2, (n + [0, .1, -.15, .1, -.1, .2, -.35][i]) / 12), i === 6 ? .6 : .26, .1, { wet: .04, pan: -.3, breath: .16, trem: .004, from: .97 }));
K.hit(m, 30.55, .8); K.dread(m, 31.5, 6, k => .5 * Math.sin(Math.PI * k), [55, 58.3, 82.4, 87.3, 110]);
// the answer: faint, so he is close
K.whistle(m, 42.4, 587.3, .34, .06, { wet: .09, dry: .3, pan: .6, breath: .12 });
K.hit(m, 44.5, 1, 41); K.dread(m, 44.5, 1.5, k => .9 * (1 - k) ** .5, [233, 247, 349, 370, 523, 554], { slide: .09 }); K.hit(m, 46.3, .35, 70);
// alone in the dark car
for (let t = 48.3; t < 66; t += 1.5) { K.breath(m, t, .62, .2, { f0: 1100, f1: 1500, pan: -.25 }); K.breath(m, t + .68, .7, .24, { f0: 800, f1: 450, pan: -.25 }); }
for (let t = 50.8, g = .95; t < 66.4; t += g, g = Math.max(.56, g - .022)) K.heart(m, t, .55);
for (const t of [53.9, 55.2, 56.5]) { K.step(m, t, .5, { wet: .3, pan: .5 }); K.rattle(m, t + .25, .07, 4, { wet: .3, pan: .5 }); }
K.clack(m, 60, .16, { lid: .7 }); K.hit(m, 60.05, .9, 43); K.dread(m, 60.05, 6.6, k => .25 + .9 * k * k, [110, 116.5, 155.6, 164.8, 220, 233], { slide: .07 }); K.creak(m, 61.1, 3.6, .5, 46, { wet: .35 });
// he counts
K.dread(m, 66.6, 8.3, k => .3 + .25 * k, [41.2, 43.6, 61.7]);
for (const [i, t] of [67.6, 70, 72.4].entries()) { K.rattle(m, t - 1.15, .1, 5); K.clack(m, t, .85, { pitch: 1 - i * .07, wet: .35 }); K.heart(m, t + 1, .4); }
K.rattle(m, 73.9, .09, 6);
// the dog
for (const [t, v] of [[74.9, .22], [75.25, .2], [76.2, .25], [76.5, .24], [77.4, .34], [77.7, .36], [78.5, .45], [78.8, .42], [79.05, .45], [79.9, .5], [80.15, .5], [80.45, .45]]) K.bark(m, t, v * 1.5, { wet: .35, pan: -.65 });
K.creak(m, 78, 1.7, .3, 40, { wet: .4, pan: -.4 }); K.rattle(m, 79.3, .14, 7, { pan: -.5 }); K.breath(m, 80.3, 1, .5, { f0: 300, f1: 1600, wet: .6, pan: -.5 });
// away. Loud again: he must be far
for (let t = 85.6; t < 91; t += 2.3) { K.breath(m, t, .9, .17, { f0: 1000, f1: 1400, pan: -.25 }); K.breath(m, t + 1, 1.1, .22, { f0: 800, f1: 420, pan: -.25 }); }
K.whistle(m, 86.3, 587.3, .44, .34, { wet: .5, pan: .25 });
// and then it gets quieter, note by note, and the last one is a breath behind the seat
[0, 2, 4, 5, 7, 9, 11].forEach((n, i) => K.note(m, 91.5 + i * .8, 587.3 * Math.pow(2, n / 12), i === 6 ? 1 : .62, .3 * Math.pow(.58, i), { wet: .45 * Math.pow(.55, i), pan: .25 + .02 * i, breath: .05 + .11 * i, trem: .012 }));
K.breath(m, 96.3, 1.5, .5, { f0: 1200, f1: 380, wet: 0, pan: .35 }); K.creak(m, 92.6, 2.6, .16, 52, { pan: .4 });
K.dread(m, 91.3, 7.25, k => .1 + 1.1 * k * k * k, [55, 58.3, 110, 116.5, 233, 247, 466, 494], { slide: .05 }); for (let t = 93; t < 98.3; t += .62) K.heart(m, t, .5); K.hit(m, 97.5, .6, 50); K.hit(m, 98.3, 1, 36);
K.clack(m, 99.25, .3, { wet: .5, lid: 0 });
// morning
for (let i = 0; i < 9; i++) K.bird(m, 100.6 + i * .93 + .3 * K.rnd(), .045, 2500 + 500 * K.rnd(), K.rnd() * .8);
for (let t = 100.3, v = .2; t < 106; t += .95, v *= .84) { K.step(m, t, v * .6, { wet: .2, pan: -.3 }); K.rattle(m, t + .2, v * .6, 5, { wet: .3, pan: -.3 }); }
K.clack(m, 107.2, .9, { pitch: .8, wet: .4 }); K.hit(m, 107.25, .45, 40);
// for whoever is listening
K.whistle(m, 109.8, 587.3, .42, .05, { wet: .03, pan: .75, breath: .14 }); K.breath(m, 116.3, 1.6, .42, { f0: 1100, f1: 360, wet: 0, pan: .8 });
m.room(); m.wav(process.argv[2]);
