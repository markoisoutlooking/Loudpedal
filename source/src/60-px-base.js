/* ================================================================
   2D PIXEL RENDERER — side-view pixel car, replaces the 3D scene.
   Physics / clutch / shifting / sound / traffic / modes unchanged;
   steering now moves the car between lanes (up/down on screen).
   Virtual 240px-tall frame, integer upscale, smoothing off: crisp
   chunky pixels at any phone size, no blur, locked 60fps budget.
   Original pixel art drawn in code — no borrowed sprites.
   ================================================================ */
const PX = { cv: document.createElement("canvas"), parts: [], lastT: 0, shakeX: 0, shakeY: 0,
             zoomSm: 1, viewKey: "", scrollPx: 0, lastDist: null };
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
