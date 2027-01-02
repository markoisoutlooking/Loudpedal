// node kit/get-car.cjs <folder of the built game> classic out.car.gz ['{"dirt":.6,"hurt":[4,3,2,2,1]}' ['{"paint":"#5b6a5c"}']]
// Takes a solid car out of the built game (99u1 to 99u4): all triangles with the painted spots on them.
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const [dir, style, out, more = "{}", look = "{}"] = process.argv.slice(2);
const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": /html$/.test(f) ? "text/html" : /js$/.test(f) ? "text/javascript" : "application/octet-stream" }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 870, height: 400 } });
  await p.goto(`http://localhost:${srv.address().port}/index.html`); await p.waitForFunction(() => typeof BODIES !== "undefined" && window.UPSCENE && window.UPIN, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  const R = await p.evaluate(([style, more, look]) => {
    const i = BODIES.findIndex(q => q.style === style), m = UPSCENE.ready(i, { stock: 1, more, look: Object.assign({}, LOOKS.lookOf(i), look) }), st = { hood: 0, trunk: 0, d2: 0, d3: 0, d4: 0, d5: 0 }, L = UPSCENE.list(m, st), parts = [], buf = [];
    const b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ""; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode.apply(null, u.subarray(k, k + 32768)); return btoa(s); };
    for (const I of L) { const o = I.o, body = o === m.C.body, mask = new Uint8Array(o.off[o.n]);
      for (let t = 0; t < o.n; t++) for (let v = 0; v < o.nv[t]; v++) for (let u = 0; u < o.nu[t]; u++) { const a = o.off[t] + v * o.nu[t] + u; if (body && o.may[t]) mask[a] = o.piece(o, t, u, v, a); if (!o.tex[a * 4 + 3]) UPC.lay(o, t, u, v, a); }
      const names = [...new Set(o.M.map(t => String(t[6])))], X = I.x ? Array.from(I.x) : null, kind = I.wheel !== undefined ? "wheel" + I.wheel : I.door ? "door" + I.door : body ? "body" : o === m.R.steer.o ? "steer" : I.kind || "part";
      parts.push({ kind, n: o.n, X, two: !!o.two, glow: o.glow || 0, names, P: b64(new Float32Array(o.P)), N: b64(o.N), nu: b64(o.nu), nv: b64(o.nv), tex: b64(o.tex), mask: body ? b64(mask) : null, part: b64(Uint8Array.from(o.M.map(t => names.indexOf(String(t[6]))))) }); }
    const t = m.R.steer; return { style, len: m.len, H: m.H, cab: m.R.cab, steer: { p: t.p, tilt: t.tilt }, ax: m.C.s.ax, wheels: m.C.wheels.map(w => ({ ax: w.ax, r: w.r, z: w.z, f: w.f, d: w.d })), lamps: m.C.s.lamps, parts, size: parts.length };
  }, [style, JSON.parse(more), JSON.parse(look)]);
  await b.close(); srv.close(); fs.writeFileSync(out, zlib.gzipSync(JSON.stringify(R), { level: 9 }));
  console.log(out, (fs.statSync(out).size / 1e6).toFixed(2) + " MB", R.parts.map(q => q.kind + ":" + q.n).join(" ")); console.log(JSON.stringify({ H: R.H, cab: R.cab, steer: R.steer, wheels: R.wheels, lamps: R.lamps, names: R.parts[0].names }));
});
