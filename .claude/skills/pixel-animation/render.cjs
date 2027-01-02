// node render.cjs examples/silbon.html out/   -> key frames sheet, cycle strip, MP4 and GIF at 870 x 300
const { chromium } = require("playwright");
const { mkdirSync, writeFileSync } = require("fs");
const { execFileSync } = require("child_process");
const { resolve } = require("path");
(async () => {
const [page_, out = "out"] = process.argv.slice(2);
mkdirSync(out + "/frames", { recursive: true });
const b = await chromium.launch(), p = await b.newPage();
p.on("pageerror", e => { console.error(e); process.exit(1); });
await p.goto("file://" + resolve(page_) + "?still");
const FPS = 30;
const shots = await p.evaluate(FPS => {
  const c = document.createElement("canvas"); c.width = SIL.W; c.height = SIL.H; const g = c.getContext("2d");
  const frames = [];
  for (let i = 0; i < SIL.LOOP * FPS; i++) { SIL.render(g, i / FPS); frames.push(c.toDataURL()); }
  const keys = [1, 4.5, 5.6, 7.5, 9.6, 10.6, 11.3, 11.8].map(t => { SIL.render(g, t); return [t, c.toDataURL()]; });
  const s = document.createElement("canvas"); s.width = 60; s.height = 60; const sg = s.getContext("2d");
  const cyc = []; for (let i = 0; i < 8; i++) { SIL.pose(sg, i / 8); cyc.push(s.toDataURL()); }
  return { frames, keys, cyc };
}, FPS);
await b.close();
const png = (d, f) => writeFileSync(f, Buffer.from(d.split(",")[1], "base64"));
shots.frames.forEach((d, i) => png(d, `${out}/frames/f${String(i).padStart(4, "0")}.png`));
shots.keys.forEach(([t, d], i) => png(d, `${out}/frames/k${i}.png`));
shots.cyc.forEach((d, i) => png(d, `${out}/frames/c${i}.png`));
const ff = a => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...a]);
ff(["-framerate", FPS, "-i", `${out}/frames/f%04d.png`, "-vf", "scale=870:300:flags=neighbor", "-c:v", "libx264", "-crf", "12", "-pix_fmt", "yuv420p", `${out}/clip.mp4`]);
ff(["-framerate", FPS, "-i", `${out}/frames/f%04d.png`, "-vf", "scale=870:300:flags=neighbor,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=none", `${out}/clip.gif`]);
ff(["-i", `${out}/frames/k%d.png`, "-vf", "scale=580:200:flags=neighbor,tile=2x4:padding=6:color=0x0a0d12", "-frames:v", "1", `${out}/keyframes.png`]);
ff(["-i", `${out}/frames/c%d.png`, "-vf", "scale=240:240:flags=neighbor,tile=8x1:padding=4:color=0x0a0d12", "-frames:v", "1", `${out}/walk-cycle.png`]);
console.log("done", shots.frames.length, "frames");
})();
