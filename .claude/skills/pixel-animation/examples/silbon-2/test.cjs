// A short look at the film: a few pieces of it in a row. node kit/make.cjs film examples/silbon-2/test.cjs out.mp4 sound.wav
// node examples/silbon-2/test.cjs film.wav out.wav   cuts the film's sound the same way
"use strict";
const F = require("./film.cjs"), P = [[10.6, 12.2], [22.9, 24.7], [25.3, 33.9], [60.1, 65.1]], dur = P.reduce((a, [x, y]) => a + y - x, 0), map = t => { for (const [a, b] of P) { if (t < b - a - 1e-6) return a + t; t -= b - a; } return P[P.length - 1][1] - .01; };
module.exports = { W: F.W, H: F.H, fps: F.fps, dur, frame: (out, t) => F.frame(out, map(t)) };
if (require.main === module) { const [i, o] = process.argv.slice(2); require("child_process").spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", i, "-filter_complex", P.map(([a, b], k) => `[0]atrim=${a}:${b},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st=${(b - a - .012).toFixed(3)}:d=0.012[s${k}]`).join(";") + ";" + P.map((_, k) => `[s${k}]`).join("") + `concat=n=${P.length}:v=0:a=1`, o], { stdio: "inherit" }); }
