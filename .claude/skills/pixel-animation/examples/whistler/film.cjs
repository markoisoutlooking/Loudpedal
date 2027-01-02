// The Whistler (El Silbón). The shots and their times; everything it draws with is in ../../kit/paint.cjs
"use strict";
const { W, H, N, A, E, NX, NY, REC, seg, es, lerp, mixc, hash, noise, clamp, put, glow, develop, text, silbon, palm, sky, side, cabin, mirror, lid, NIGHT, DAWN, GY, SLOT, pen, black } = require("../../kit/paint.cjs");

// ---------- the film ----------
const flick = (t, list) => { let on = 0; for (const [a, b, k] of list) if (t >= a && t < b) on = k ?? 1; return on; };
function frame(out, t) {
  black(); let fade = 1, vig = .5;
  const V = 15; // metres a second
  if (t < 7.2) { text("They say, when his whistle sounds near,", 160, 76, 1, [1, .95, .8], .8 * es(t, .8, 1.8) * (1 - es(t, 6.2, 7))); text("he is far away.", 160, 92, 1, [1, .95, .8], .8 * es(t, 3, 4) * (1 - es(t, 6.2, 7))); vig = 0; }
  else if (t < 18) { const s = (t - 7.2) * V; fade = es(t, 7.2, 9);
    side({ t, scroll: s, carX: 84 + 20 * es(t, 7, 18), x0: 84, beam: 1, tail: .25, driver: 1, bob: Math.round(noise(t * 5) * 1.4) });
    const k = es(t, 9.6, 11) * (1 - es(t, 14.6, 15.8)); if (k > 0) { E.fill(0); text("EL SILBÓN", 124, 44, 4, [1, .95, .78], k * .9); for (let i = 0; i < N * 3; i++) A[i] += E[i]; } }
  else if (t < 28) cabin({ t, beam: 1, dist: t * V, moving: 1, dash: 1, needle: .62, turn: 0, lean: -2 * es(t, 21.5, 22.6) + 2 * es(t, 23.4, 24), breath: t > 24 && t < 27.5 ? Math.sin(t * 7.5) * .7 : 0, rise: 0, hand: 0 });
  else if (t < 37) { // far off, as tall as the palms. He stops when he is answered
    sky({ ...NIGHT, moon: [176, 74, 38], low: [.05, .085, .13], halo: [.3, .36, .42] }, 142, t); pen.set(0);
    for (const [x, h, s] of [[34, 78, 1], [64, 56, 2], [262, 84, 3], [296, 60, 4], [232, 46, 5]]) palm(x, 145, h, t, [.004, .007, .012], s);
    pen.set(3); const w = 1 - es(t, 30.2, 30.9), u = Math.min(t, 30.6) - 28, x = 206 - u * 11;
    silbon({ x, gy: 146, h: 82, dir: -1, t, p: u / 1.9, walk: w, dark: .03, neck: lerp(.28, -.16, es(t, 32.2, 33.4)), tilt: lerp(-.12, .16, es(t, 32.2, 33.4)), lean: lerp(.16, .05, es(t, 32.2, 33.6)) });
    for (let i = 0; i < N; i++) if (REC[i] === 3) for (let q = 0; q < 3; q++) E[i * 3 + q] = [.003, .004, .006][q]; // against the moon he is only a shape
    pen.set(0); for (let x = 0; x < W; x++) { const g = 142 - 5 * noise(x / 15, 4) * hash(x, 2); for (let y = Math.round(g); y < H; y++) put(x, y, mixc([.006, .011, .014], [.012, .02, .022], hash(x, y)), 0, 0, 1); }
    for (let y = 118; y < 160; y++) for (let x = 0; x < W; x++) glow(x, y, [.1, .15, .2], Math.max(0, noise((x + t * 5) / 44, y / 8) - .42) * .5 * (1 - Math.abs(y - 139) / 21));
    for (let i = 0; i < N * 3; i++) A[i] = E[i]; }
  else if (t < 48) { const a = Math.min(t, 38.5) - 37, d = clamp(t - 38.5, 0, 3.4), s = V * a + V * (d - d * d / 6.8);
    const b = t < 38.3 ? 1 : flick(t, [[38.3, 38.4, .3], [38.4, 39.2, .9], [39.2, 39.35, .1], [39.35, 41, .7], [41, 41.1, .1], [41.1, 42.6, .55], [42.6, 42.8, .05], [42.8, 43.4, .45], [44.5, 44.62, .7], [44.75, 45.5, 1], [46.1, 46.2, .5], [46.3, 47.1, .8]]);
    const him = t > 44 && t < 45.9;
    side({ t, scroll: s, carX: 104, beam: b, tail: b * .25, driver: 1, bob: t < 41.5 ? Math.round(noise(t * 5) * 1.4) : 0, mist: .5, behind: him ? () => silbon({ x: 262, gy: GY - 5, h: 104, dir: -1, t, walk: 0, lean: .1, curve: .35, neck: .45, tilt: -.25, arms: [[.05, .12], [.3, 2.95]] }) : null }); }
  else if (t < 57) { const cr = (t > 49.2 && t < 50.6) || (t > 52 && t < 53.2);
    cabin({ t, beam: 0, dist: 800, moving: cr ? .7 : 0, dash: cr ? .25 : .5 * flick(t, [[48, 49.2], [50.6, 52, .8], [53.2, 54, .5]]), needle: 0, breath: Math.sin(t * 4.6) * .9, lean: cr ? 2 : 0, turn: es(t, 55.2, 56.2) * .7, rise: 0, hand: 0, red: 0 }); }
  else if (t < 66) { const red = t > 60 ? es(t, 60, 60.12) * (.9 + .1 * noise(t * 20)) : 0;
    mirror({ t, red, show: t > 60 ? 1 : .05, hat: es(t, 61.2, 64.6), wide: lerp(.45, 1, es(t, 60.05, 60.3)), look: lerp(.2, .9, es(t, 58.4, 58.8)), blink: (t > 57.9 && t < 58.05) || (t > 59.3 && t < 59.42) ? 1 : 0 }); }
  else if (t < 77) { const k = [67.6, 70, 72.4, 74.8]; let n = 0, i = 0; while (i < 3 && t > k[i] + 1) i++; n = k.slice(0, 3).filter(q => t >= q).length;
    const c = k[i], x = SLOT[i] + 4, dn = es(t, c - .9, c), up = i < 3 ? es(t, c + .25, c + 1) : es(t, 76.1, 76.5), stop = t > 74.6 && i === 3, y = lerp(-30, 80, dn - (i < 3 ? up : 0)) - (i === 3 ? 14 * dn + 110 * up : 0);
    lid({ t, n, red: .9 + .1 * noise(t * 20), hx: x, hy: y, grip: t > c && i < 3 ? 1 - seg(t, c, c + .25) : i === 3 ? .15 : 1, hold: t < c && i < 3, tremble: i === 3 ? 1.2 * (1 - es(t, 74.9, 75)) : 0 }); }
  else if (t < 85) { // he stands over the car; the dog; gone
    const up = es(t, 78, 79.6), go = clamp(t - 82.2, 0, 9), cx = 168 + 20 * 2.4 * go * go, gone = t > 80.9;
    const b = t < 80.9 ? 0 : flick(t, [[80.9, 81, .5], [81.2, 81.3, .6], [81.5, 99, 1]]), tail = t < 80.5 ? .9 : t < 80.9 ? 0 : b * .35;
    side({ t, scroll: 400, carX: cx, x0: 168, beam: b, tail, driver: 1, bob: t > 81.1 ? Math.round(noise(t * 9)) : 0, mist: .5,
      behind: gone ? null : () => silbon({ x: 62 - 10 * up, gy: GY - 3, h: 134, dir: 1, t, legs: [[lerp(.75, .1, up), lerp(1.15, .12, up)], [lerp(.35, -.12, up), lerp(1.1, .1, up)]], lean: lerp(.75, .06, up), curve: lerp(.55, .2, up), neck: lerp(.35, t > 79.4 ? -.1 : .2, up), tilt: lerp(.5, .1, up), arms: [[lerp(.7, 0, up), .25], [lerp(.9, .35, up), lerp(.5, 2.95, up)]] }) }); }
  else if (t < 98.6) { const q = t > 97.4 ? flick(t, [[97.4, 97.5, .4], [97.5, 97.62, 0], [97.62, 97.8, .8], [98.3, 98.48, .8]]) : 1;
    cabin({ t, beam: q, dist: t * V, moving: q ? 1 : .5, dash: q, needle: .68, breath: Math.sin(t * lerp(4, 2, seg(t, 85, 90))) * .8, turn: es(t, 96.6, 97.2), empty: t > 98, rise: es(t, 91.6, 95.6), hand: seg(t, 94.9, 96.6), inMirror: es(t, 91.2, 92.6) }); }
  else if (t < 99.8) { }
  else if (t < 106) { fade = es(t, 99.8, 101.2); const u = t - 99.8, x = 128 - u * 5.5;
    side({ t, scroll: 634, carX: 222, beam: 0, tail: 0, pal: DAWN, door: 1, mist: .6, far: () => { pen.set(3); silbon({ x, gy: 126, h: 62 - u * 1.3, dir: -1, t, p: u / 1.9, walk: 1, dark: .05, sack: 1.45 }); for (let i = 0; i < N; i++) if (REC[i] === 3) { REC[i] = 0; E[i * 3] = .035; E[i * 3 + 1] = .02; E[i * 3 + 2] = .024; A[i * 3] = A[i * 3 + 1] = A[i * 3 + 2] = 0; NX[i] = NY[i] = 0; } } }); }
  else if (t < 109.0) { const c = 107.2, dn = es(t, 106, c), up = es(t, c + .35, c + 1.2); lid({ t, dawn: 1, n: t >= c ? 4 : 3, key: 1, hx: SLOT[3] + 4, hy: lerp(-30, 80, dn - up), grip: t > c ? 1 - seg(t, c, c + .3) : 1, hold: t < c }); }
  else { text("When it sounds far away,", 160, 76, 1, [1, .95, .8], .8 * es(t, 113.2, 114)); text("he is beside you.", 160, 92, 1, [1, .95, .8], .8 * es(t, 115.4, 115.7)); vig = 0; fade = 1 - es(t, 118, 119); }
  if (t < 7.2 || t >= 109) A.set(E);
  develop(out, fade, vig);
}
module.exports = { frame, W, H, LEN: 119.5 };
