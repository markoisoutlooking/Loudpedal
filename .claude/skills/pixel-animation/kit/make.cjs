// node kit/make.cjs stills <film.cjs> out.png t1 t2 ...        rows of big stills
// node kit/make.cjs film <film.cjs> out.mp4 [sound.wav] [from to]   the whole film, every core draws a part of it
"use strict";
const path = require("path"), fs = require("fs"), os = require("os"), { spawn, spawnSync } = require("child_process"), [mode, file, out, ...rest] = process.argv.slice(2), F = require(path.resolve(file)), { W, H } = F, UP = 1920 / W, size = ["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${H}`];
const pipe = async (args, ts) => { const ff = spawn("ffmpeg", args, { stdio: ["pipe", "inherit", "inherit"] }), end = new Promise(r => ff.on("close", r)); for (const t of ts) { const b = Buffer.alloc(W * H * 3); F.frame(b, t); if (!ff.stdin.write(b)) await new Promise(r => ff.stdin.once("drain", r)); } ff.stdin.end(); if (await end) process.exit(1); };
(async () => {
  if (mode === "stills") { const ts = rest.map(Number), c = ts.length < 2 ? 1 : ts.length < 7 ? 2 : 4, z = c === 1 ? UP : c === 2 ? 2 : 1; return pipe(["-y", "-loglevel", "error", ...size, "-i", "-", "-vf", `scale=${W * z}:-1:flags=neighbor,tile=${c}x${Math.ceil(ts.length / c)}`, "-frames:v", "1", out], ts); }
  const fps = F.fps || 24;
  if (mode === "part") { const [a, b] = rest.map(Number), ts = []; for (let i = a; i < b; i++) ts.push(i / fps); return pipe(["-y", "-loglevel", "error", ...size, "-r", fps, "-i", "-", "-vf", `scale=1920:1080:flags=neighbor`, "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-pix_fmt", "yuv420p", out], ts); }
  const [wav, from = 0, to = F.dur] = rest, a = Math.round(from * fps), n = Math.round(to * fps) - a, cores = os.cpus().length, cuts = cores * 4, parts = [], todo = []; for (let i = 0; i < cuts; i++) { const f = `${out}.${String(i).padStart(2, "0")}.mp4`; parts.push(f); todo.push([f, a + Math.round(n * i / cuts), a + Math.round(n * (i + 1) / cuts)]); }
  await Promise.all(Array.from({ length: cores }, async () => { for (let q; q = todo.shift();) await new Promise(r => spawn(process.execPath, [__filename, "part", file, ...q.map(String)], { stdio: "inherit" }).on("close", c => c ? process.exit(1) : r())); }));
  fs.writeFileSync(out + ".txt", parts.map(p => `file '${path.resolve(p)}'`).join("\n")); const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", out + ".txt", ...(wav ? ["-i", wav, "-c:a", "aac", "-b:a", "256k", "-shortest"] : []), "-c:v", "copy", "-movflags", "+faststart", out], { stdio: "inherit" }); [...parts, out + ".txt"].forEach(p => fs.unlinkSync(p)); process.exit(r.status);
})();
