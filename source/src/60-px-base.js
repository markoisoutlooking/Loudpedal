/* ================================================================
   2D PIXEL RENDERER — side-view pixel car, replaces the 3D scene.
   Physics / clutch / shifting / sound / traffic / modes unchanged;
   steering now moves the car between lanes (up/down on screen).
   Virtual 240px-tall frame, integer upscale, smoothing off: crisp
   chunky pixels at any phone size, no blur, locked 60fps budget.
   Original pixel art drawn in code — no borrowed sprites.
   ================================================================ */
const PX = { cv: document.createElement("canvas"), parts: [], lastT: 0, shakeX: 0, shakeY: 0,
             scrollPx: 0 };
/* ---- time for work that can wait: pictures of cars, places and people that will be needed soon. All of it shares what a frame has left, so a phone
   that is behind drives first and paints a little at a time. begin() and end() are called by loop() in 30.
   run(want, least, fn): fn gets its milliseconds, want when there is room and never under least ---- */
const SPARE = { pool:6, base:8, used:0, t:0,
  begin(){ this.t = performance.now(); this.used = 0; this.pool = (window.__fpsNow || 60) < 50 ? 0 : 12.5 - this.base; },
  end(){ const d = Math.min(40, performance.now() - this.t - this.used); this.base += (d - this.base) * 0.08; },
  run(want, least, fn){ const t = performance.now(); fn(Math.max(least, Math.min(want, this.pool))); const d = performance.now() - t; this.used += d; this.pool -= d; } };
PX.cv.getContext("2d", { alpha:false });      /* the world has no holes: laid on the screen as it is, without mixing */
function pxHash(n){ let x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
const PX_SHADE_CACHE = new Map();
function pxShade(hex, f){
  const key = hex + "|" + f;
  const hit = PX_SHADE_CACHE.get(key);
  if (hit) return hit;
  const n = parseInt(String(hex).replace("#",""), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (f >= 0){ r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
  const out = "rgb(" + (r|0) + "," + (g|0) + "," + (b|0) + ")";
  if (PX_SHADE_CACHE.size > 600) PX_SHADE_CACHE.clear();
  PX_SHADE_CACHE.set(key, out);
  return out;
}
function pxMix(a, b, t){
  const na = parseInt(String(a).replace("#",""), 16), nb = parseInt(String(b).replace("#",""), 16);
  const r = ((na >> 16) & 255) + (((nb >> 16) & 255) - ((na >> 16) & 255)) * t;
  const g = ((na >> 8) & 255) + (((nb >> 8) & 255) - ((na >> 8) & 255)) * t;
  const bl = (na & 255) + ((nb & 255) - (na & 255)) * t;
  return "rgb(" + (r|0) + "," + (g|0) + "," + (bl|0) + ")";
}
/* a repeating picture of rain far away. lean: pixels sideways for every 8 down */
const PX_RAIN = new Map();
function pxRain(lean, hard){
  const id = lean + "|" + hard; let cv = PX_RAIN.get(id); if (cv) return cv;
  cv = document.createElement("canvas"); const W = cv.width = 256, H = cv.height = 192, g = cv.getContext("2d");
  for (let i = 0, n = hard ? 130 : 86; i < n; i++){ const x = pxHash(i * 7) * W, y = pxHash(i * 13) * H, l = 5 + 4 * pxHash(i * 3), a = 0.20 * (0.65 + 0.35 * pxHash(i * 5));
    for (let q = 0; q < l; q++){ g.fillStyle = "rgba(208,224,236," + (a * (0.35 + 0.65 * q / l)).toFixed(2) + ")"; g.fillRect(((Math.round(x - q * lean / 8) % W) + W) % W, Math.round(y + q) % H, 1, 1); } }
  PX_RAIN.set(id, cv); return cv;
}
