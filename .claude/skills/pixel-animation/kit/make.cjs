// node kit/make.cjs stills examples/whistler/film.cjs out.png 3 12 24 ...   key frames on one sheet
// node kit/make.cjs film examples/whistler/film.cjs out.mp4 [sound.wav]     the whole film, 1920 x 1080
"use strict";
const { spawn, spawnSync } = require("child_process"), FPS = 24;
const [mode, film, out, ...rest] = process.argv.slice(2), { frame, W, H, LEN } = require(require("path").resolve(film)), buf = Buffer.alloc(W * H * 3);
const raw = r => ["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${H}`, "-r", r, "-i", "-"];
if (mode === "stills") {
  const all = rest.map(t => { frame(buf, +t); return Buffer.from(buf); }), r = spawnSync("ffmpeg", [...raw(1), "-vf", `scale=640:360:flags=neighbor,tile=3x${Math.ceil(all.length / 3)}:padding=4`, "-frames:v", "1", out], { input: Buffer.concat(all) }); process.stderr.write(r.stderr);
} else (async () => {
  const ff = spawn("ffmpeg", [...raw(FPS), ...(rest[0] ? ["-i", rest[0], "-c:a", "aac", "-b:a", "256k"] : []), "-vf", "scale=1920:1080:flags=neighbor", "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-shortest", out], { stdio: ["pipe", "inherit", "inherit"] });
  for (let i = 0; i < LEN * FPS; i++) { frame(buf, i / FPS); if (!ff.stdin.write(Buffer.from(buf))) await new Promise(r => ff.stdin.once("drain", r)); }
  ff.stdin.end();
})();
