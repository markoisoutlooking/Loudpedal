/* ---- colour: sky + UI palettes per condition ------------------------
   PX_PAL is what the frame/actor code reads (sky, ground, road, line).
   `ground` is live: the scenery engine sets PW_GROUND to the colour of
   the place you are in, so the foreground strip always matches.      */
let PW_GROUND = "#55704d";
const PX_PAL = {
  day:    { sky:["#3f7fb8","#6aa5d0","#a0cbe2","#dcecee"], road:"#3d4047", line:"#e6e8e6", edge:"#c9a23c" },
  sunset: { sky:["#2f2a55","#7a4169","#d06a55","#ffbe78"], road:"#35313c", line:"#ecd2ae", edge:"#d98a3c" },
  night:  { sky:["#060a18","#0b1430","#152448","#2a3b62"], road:"#1e222c", line:"#b9c3d2", edge:"#8a6d2f" },
  rain:   { sky:["#48545f","#66737d","#8a979e","#adb8ba"], road:"#2d3239", line:"#ccd4da", edge:"#c9a13c" },
  snow:   { sky:["#8299b4","#a9bfd3","#cddbe8","#eef3f7"], road:"#6a737e", line:"#ffffff", edge:"#c9a23c" },
  nrain:  { sky:["#070a12","#0c111d","#141b2a","#1e2738"], road:"#171b24", line:"#a4afbf", edge:"#7f6530" },      /* rain at night */
  storm:  { sky:["#1b212d","#2d3541","#48535d","#6d7a7e"], road:"#262b32", line:"#c2ccd4", edge:"#b98f33" },
  fog:    { sky:["#a2b2b8","#b6c4c8","#cad5d6","#d9e1e0"], road:"#4d545a", line:"#e6ebea", edge:"#c9a13c" },
  desert: { sky:["#3b7fb6","#76afd2","#bcd8dc","#f3deb0"], road:"#4b4845", line:"#ece8da", edge:"#c9a23c" }
};
for (const k in PX_PAL) Object.defineProperty(PX_PAL[k], "ground", { get(){ return PW_GROUND; } });
/* Every sprite is authored in plain daylight colours and passed through
   one grade per condition: m = light colour, sat = saturation, haze =
   what distance fades to, hz = how fast, lit = share of windows lit,
   lo / hi = what is added to the darks and to the lights: shade takes the
   color of the sky, lit sides the color of the sun. */
const PW_GRADE = {
  day:    { m:[1,1,1],          sat:1.04, haze:[190,214,226], hz:1,    lit:0,   lo:[-9,-3,15],   hi:[12,6,-9] },
  desert: { m:[1,.98,.94],      sat:1,    haze:[232,212,176], hz:.9,   lit:0,   lo:[-8,-5,16],   hi:[10,5,-6] },
  sunset: { m:[.88,.68,.66],    sat:1,    haze:[206,122,108], hz:1.0, lit:.42, lo:[-14,-6,26],  hi:[54,20,-22] },
  night:  { m:[.30,.36,.54],    sat:.75,  haze:[34,50,86],    hz:.95,  lit:.50, lo:[0,6,17],     hi:[2,6,14] },
  rain:   { m:[.60,.67,.72],    sat:.62,  haze:[150,163,170], hz:1.3,  lit:.40, lo:[-5,1,9],     hi:[2,6,10] },
  nrain:  { m:[.24,.29,.40],    sat:.60,  haze:[26,35,54],    hz:1.25, lit:.50, lo:[0,4,12],     hi:[2,5,10] },
  storm:  { m:[.40,.47,.55],    sat:.55,  haze:[92,105,113],  hz:1.2,  lit:.48, lo:[-4,2,11],    hi:[0,6,12] },
  snow:   { m:[.84,.89,.97],    sat:.75,  haze:[214,226,237], hz:1.15, lit:.22, lo:[-9,-2,16],   hi:[6,4,2] },
  fog:    { m:[.82,.86,.86],    sat:.55,  haze:[205,215,216], hz:2.3,  lit:.40, lo:[-2,1,5],     hi:[4,4,1] }
};
/* seasons: what turns with the year. pwGndHex tints grass-coloured
   ground, pwLeafHex picks a crown colour per tree variant. */
const PW_LITTER = ["#8d7a48","#a3713e","#93704e"];
const PW_AUTUMN = ["#c9812f","#b4552f","#d2a23c","#a4452f","#c2692c","#9a8a42"];
function pwGndHex(h, sn){
  if (sn !== "spring" && sn !== "autumn") return h;
  if (sn === "spring" && PW_LITTER.includes(h)) return pwHexMix(h, "#74984a", 0.72);   /* old leaves have gone */
  const [r, g, b] = pwHexRgb(h), k = g < r * 0.88 ? 0 : Math.max(0, Math.min(1, (g - b) / 55));
  return k ? pwHexMix(h, sn === "spring" ? "#6fb04a" : "#a9803f", k * (sn === "spring" ? 0.42 : 0.55)) : h;
}
function pwLeafHex(h, sn, i){
  if (sn === "autumn") return PW_AUTUMN[i % PW_AUTUMN.length];
  if (sn === "spring") return i % 3 === 0 ? (i % 2 ? "#e2a5b8" : "#ecd0dc") : pwHexMix(h, "#86c04c", 0.5);
  return h;
}
function pwHexMix(a, b, t){
  const x = pwHexRgb(a), y = pwHexRgb(b);
  return "#" + [0,1,2].map(i => Math.round(x[i] + (y[i] - x[i]) * t).toString(16).padStart(2, "0")).join("");
}
function pwHexRgb(h){ const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function pxElev(d){  /* hill / mountain elevation in metres */
  if (S.mode === "hill") return Math.sin(d * 0.018) * 6 + Math.sin(d * 0.005) * 9;
  if (S.mode === "mountain" || S.mode === "touge") return Math.sin(d * 0.012) * 8 + Math.sin(d * 0.0035) * 12;
  if (S.mode === "offroad" || S.mode === "rally") return Math.sin(d * 0.05) * 0.8;
  return 0;
}
