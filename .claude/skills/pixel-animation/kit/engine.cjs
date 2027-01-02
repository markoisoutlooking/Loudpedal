// The game's own sounds, outside the game: its engine simulation (21c) and its sound effects (22, 24), run in Node at 48 kHz.
"use strict";
const fs = require("fs"), path = require("path"), SRC = path.resolve(__dirname, "../../../../source/src");
const grab = (file, name) => { const s = fs.readFileSync(path.join(SRC, file), "utf8"), a = s.indexOf("function " + name + "("), e = s.indexOf("\n}\n", a); return new Function("return " + s.slice(a, e + 2))(); };
const core = grab("21-engine-synth.js", "engSynthCore")(grab("22-sound-bank.js", "soundBankCore"), grab("24-sfx.js", "sfxBankCore"), null), live = grab("21c-live-voice.js", "engineLiveCore")({ TAU: core.TAU, DEF: core.DEF, rngOf: core.rngOf, hash: core.hash }), SR = 48000;
// ctl(t) -> { rpm, thr, map, cut, open, mode, room, cold }; events: [{ t, crank | cough | miss | pop }]
function engine(id, dur, ctl, events = [], seed = 5) { const v = live.make(id, SR, seed), n = Math.round(dur * SR), out = new Float32Array(n), ev = events.slice().sort((a, b) => a.t - b.t), rpm = []; let k = 0; Object.assign(v.p, { rpm: 800, thr: 0, map: .3, cut: 0, open: 1, mode: 2, room: .25, cold: 0 });
  for (let i = 0; i < n; i += 64) { const t = i / SR; for (; k < ev.length && ev[k].t <= t; k++) { const e = ev[k]; if (e.crank) v.crank(e.crank); if (e.cough) v.cough(e.cough); if (e.miss) v.miss(e.miss); if (e.pop) v.pop(e.pop, e.bank || 0, e.ms, e.deep); } Object.assign(v.p, ctl(t)); v.run(out, i, Math.min(n, i + 64)); rpm.push(v.rpm()); } return { data: out, rpm }; }
const sfx = name => { const r = core.make(name, SR); let x = r.next ? r.next() : { value: r }; while (!x.done && r.next) x = r.next(); return (x.value || x).data; };
module.exports = { engine, sfx, core, live, SR };
