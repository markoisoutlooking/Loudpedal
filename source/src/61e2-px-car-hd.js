/* ---- redrawn cars: finer shapes, faces and bolt-on parts ----------------
   hd:1 turns on ink lines, richer paint and glass (61d) and these parts.
   faceHD(x, y, z, A, N) paints the nose; anything it leaves is plain body. */
const p3Poke = (s, kit) => s.hd && kit ? kit.fender === "wide" ? 17 : kit.fender === "bolt" ? 11 : 0 : 0;
/* a round lamp: chrome ring, dark bowl, lens with a glint */
const lampRound = (A, dx, dy, r, o) => { const d = Math.hypot(dx, dy); if (d > r) return null; if (d > r*.86) return (o && o.ring) || (dy > 0 ? A.CH[0] : A.CH[3]); if (d > r*.72) return A.BLK[5];
  if (Math.hypot(dx + r*.24, dy - r*.26) < r*.20) return A.LAMP.on; return d < r*.30 ? A.CH[1] : dy > r*.12 ? A.hex("#c4d5e0") : dy > -r*.25 ? A.hex("#93a9b8") : A.hex("#6c8292"); };
const slats = (A, v, step, a, b) => A.BLK[((v % step) + step) % step < step*.42 ? a : b];

carDef("muscle", { hd:1, turn:.64, len:4.9, W:1.90, r:71, ax:[205,798], lean:12, leanR:8, sill:58, wheel:"slot", cowl:640, deck:-9, seat:470, flare:.045, chromeTrim:1, rockerTrim:1,
  sh:[[0,176],[40,190],[120,203],[215,210],[330,198],[460,191],[640,193],[800,200],[900,197],[970,190],[1000,184]], crease:[[0,132],[120,152],[215,164],[330,150],[480,141],[640,143],[800,160],[900,150],[1000,136]],
  top:[[0,184],[40,198],[120,212],[330,212],[640,209],[800,213],[930,207],[985,197],[1000,189]], roof:[[52,200],[120,222],[210,250],[300,272],[380,283],[470,284],[520,275],[580,243],[644,206]], ws:512, rs:300, tumble:.60, inset:.88, panes:[[382,612,7]], doors:[384,612], grab:[398], archR:[83,86], archF:[86,87],
  bumpers:[{front:1,y0:104,y1:122,out:15,wrap:70},{front:0,y0:110,y1:128,out:13,wrap:60}], marks:[[934,960,142,152,AMB],[16,34,142,152,RED]], tail:[138,172], stripe:c => darkCol(c) ? "#f0f0ea" : "#15181e", sw:[8,50],
  skin:(x, y, z, N, A) => { if (N[1] < .6 && z > 90){ const p = [[298,168],[338,176],[328,128],[312,112]]; if (A.inPoly(p, x, y)) return A.distPoly(p, x, y) < A.ln*1.4 && x > 316 ? undefined : A.BLK[6]; } },
  cabSkin:(x, y, z, N, A) => { if (N[1] < .72 && z > 60 && A.inPoly([[262,222],[340,262],[372,268],[372,222]], x, y)) return (x + y*.35) % 19 < 8 ? A.BLK[5] : undefined; },
  faceHD:(x, v, z, A, N) => { const az = Math.abs(z), H = 158; for (const c of [.83, .585]){ const q = lampRound(A, az - c*H, v - 151, 20); if (q) return q; }
    if (v > 128 && v < 177 && az < H*.97){ if (v > 173 || v < 131) return A.BLK[3]; if (az < H*.45 && Math.hypot(z, (v-152)*1.4) < 13) return A.CH[Math.abs(z) < 5 ? 1 : 4]; return slats(A, v, 8, 4, 6); }
    if (v < 100){ for (const c of [.70]){ const q = lampRound(A, az - c*H, v - 84, 11); if (q) return q; } if (v < 70 && az < H*.55) return A.BLK[6]; if (az > 8 && az < 50) return A.tone(P3.ramp(darkCol(A.colour) ? "#f0f0ea" : "#15181e"), 3.4); } },
  add:mirror(592,210,164,"steel") });

carDef("jdm", { hd:1, turn:.64, len:4.52, W:1.86, r:75, ax:[182,790], sill:44, wheel:"star", caliper:"#d9a520", flare:.065, plan:"round", lean:14, leanR:6, cr:.60,
  sh:[[0,176],[36,196],[110,208],[190,213],[330,203],[500,194],[640,193],[790,204],[880,192],[945,168],[1000,132]], crease:[[0,126],[182,150],[340,130],[500,122],[660,124],[790,146],[900,128],[1000,104]], top:[[0,184],[110,216],[330,212],[640,204],[790,214],[880,204],[945,180],[1000,140]],
  cowl:650, deck:96, roof:[[92,206],[170,240],[250,270],[330,289],[410,296],[480,293],[540,274],[600,240],[664,200]], ws:498, rs:290, tumble:.60, round:16, panes:[[196,318,6,70],[332,636,6]], doors:[326,634], grab:[344], seat:450, rear3:"boot", stockWing:"street", archR:[87,90], archF:[87,90],
  lampS:[{p:[[868,186],[900,196],[950,180],[980,152],[966,141],[908,148],[872,164]],eyes:[[892,170,10],[921,163,11],[950,153,9]]}], lampP:[{p:[[884,.70],[878,.86],[905,.96],[955,.90],[968,.74],[930,.66]],eyes:[]}], tailS:[[[2,160],[2,188],[70,196],[70,170]]], tail:[160,190],
  marks:[[922,952,112,122,AMB],[20,44,120,130,RED],[684,716,118,140,"vent"]], bumpers:[{front:1,y0:34,y1:46,out:12,wrap:120,part:"black"}],
  skin:(x, y, z, N, A) => N[1] < .5 && z > 90 && A.inPoly([[272,128],[300,138],[296,92],[278,86]], x, y) ? A.BLK[6] : undefined,
  faceHD:(x, v, z, A, N) => { const az = Math.abs(z); if (v > 58 && v < 94 && az < 88){ if (v > 91 || v < 61 || az > 85) return A.BLK[3]; return Math.abs(v - 77) < 3 ? A.look(3.4, x, v, z, N) : slats(A, v, 7, 4, 6); } if (v > 60 && v < 92 && az > 98 && az < 134) return az > 130 || v > 88 ? A.BLK[3] : A.BLK[6]; if (v > 98 && v < 108 && az > 96 && az < 132) return A.hex(AMB); if (v < 52) return A.BLK[5]; if (v > 108 && v < 116) return A.look(4.4, x, v, z, N); },
  add:mirror(612,212,172) });

carDef("supercar", { hd:1, turn:.64, len:4.6, W:2.03, r:77, ax:[178,790], sill:36, wheel:"blade", rimCol:"#4a515d", caliper:"#d9a520", flare:.06, plan:"sharp", lean:26, leanR:-10, edge:1.3, cowl:0, deck:-9, rear3:"boot",
  sh:[[0,184],[50,198],[178,205],[330,188],[470,172],[640,166],[790,182],[870,164],[940,136],[1000,104]], crease:[[0,120],[178,140],[330,116],[470,104],[640,108],[790,132],[900,112],[1000,84]], top:[[0,190],[178,211],[330,196],[640,176],[790,186],[880,170],[950,142],[1000,108]],
  roof:[[64,192],[170,218],[270,238],[360,250],[440,253],[510,244],[590,218],[670,188],[740,164]], ws:490, rs:290, tumble:.70, inset:.84, panes:[[330,676,8,60]], doors:[336,676], grab:[], seat:490, archR:[88,91], archF:[88,91],
  lampS:[{p:[[846,162],[872,164],[936,134],[968,112],[930,116],[866,144]],eyes:[[884,151,8],[914,137,8]]}], lampP:[{p:[[866,.70],[858,.90],[900,.94],[958,.84],[930,.76]],eyes:[]}], tailS:[[[-6,158],[-4,172],[96,188],[70,172]]], tail:[158,172],
  skin:(x, y, z, N, A, part) => { if (part !== "body") return; if (N[1] < .6 && z > 90){ const p = [[256,166],[334,176],[368,120],[318,72],[284,84],[316,124]]; if (A.inPoly(p, x, y)) return A.distPoly(p, x, y) < A.ln*1.3 ? A.BLK[2] : A.BLK[6]; const q = [[330,62],[660,58],[690,50],[690,42],[330,42]]; if (A.inPoly(q, x, y)) return A.BLK[5]; if (Math.abs((y - 118) - (x - 380)*-.02) < A.ln && x > 380 && x < 690) return A.look(1.2, x, y, z, N); }
    if (N[1] > .5 && x > 80 && x < 280 && Math.abs(z) < 96) return Math.floor(x/18)%2 ? A.BLK[4] : A.BLK[6]; if (N[1] > .5 && x > 800 && Math.abs(Math.abs(z) - 40 - (1000-x)*.22) < A.ln*1.1) return A.look(4.8, x, y, z, N); },
  cabSkin:(x, y, z, N, A) => x < 284 && x > 96 && Math.abs(z) < 86 && N[1] > .6 ? Math.floor(x/20)%2 ? A.BLK[3] : A.BLK[6] : undefined,
  faceHD:(x, v, z, A, N) => { const az = Math.abs(z), p = [[44,42],[58,82],[118,86],[122,58],[104,42]]; if (A.inPoly(p, az, v)) return A.distPoly(p, az, v) < A.ln*1.4 ? A.BLK[2] : slats(A, v, 7, 4, 6); if (v < 50) return A.BLK[5]; if (Math.abs(v - 88) < A.ln*1.2) return A.look(1.4, x, v, z, N); return A.look(v > 88 ? 2.2 : 3.6, x, v, z, N); },
  bumpers:[{front:1,y0:28,y1:38,out:20,wrap:120,part:"black"}], add:mirror(640,186,184) });

carDef("pickup", { hd:1, turn:.64, len:5.4, W:2.03, r:80, ax:[196,802], lean:3, sill:92, wheel:"suv", plan:"flat", clad:9, bed:[24,336,252], tw:58,
  sh:[[0,250],[336,250],[640,246],[830,246],[960,242],[1000,236]], crease:[[0,196],[196,204],[400,190],[640,190],[802,206],[1000,196]], top:[[0,254],[340,254],[640,254],[740,262],[900,260],[970,252],[1000,240]], cowl:716, deck:-9, roof:[[342,250],[346,326],[358,352],[392,361],[520,363],[584,354],[646,304],[722,248]], ws:578, rs:356, tumble:.28, inset:.92, round:13, panes:[[364,478,6],[492,704,6]], doors:[342,484,698], grab:[376,508], grabY:26, seat:552, rear3:"boot", under:18, archR:[98,100], archF:[98,100],
  bumpers:[{front:1,y0:112,y1:146,out:18,wrap:64},{front:0,y0:114,y1:140,out:14,wrap:40}], marks:[[4,24,180,244,RED],[952,968,172,186,AMB],[668,712,214,226,"vent"]], tail:[180,244],
  faceHD:(x, v, z, A, N) => { const az = Math.abs(z), H = 172; if (v > 172 && v < 236 && az > 120 && az < 168){ const e = Math.min(v-172, 236-v, az-120, 168-az); if (e < 3) return A.BLK[4]; if (az > 156) return A.hex(AMB); if (Math.hypot(az-138, (v-219)) < 11 || Math.hypot(az-138, v-190) < 11) return A.LAMP.on; return A.hex("#8fa3b2"); }
    if (v > 154 && v < 240 && az < 116){ const e = Math.min(v-154, 240-v, 116-az); if (e < 7) return A.CH[v > 200 ? 0 : 2]; if (Math.hypot(z, (v-198)*1.7) < 24) return Math.hypot(z, (v-198)*1.7) < 19 ? A.CH[4] : A.CH[0]; const b = (v-160) % 25; return b > 14 ? A.CH[b > 21 ? 0 : 2] : A.BLK[6]; }
    if (v < 112) return A.BLK[v > 100 ? 4 : 6]; },
  skin:BED(22,336,166), add:adds(A => { A.box(654,676,256,294,188,216,"black"); A.box(654,676,256,294,-216,-188,"black"); for (const d of [1,-1]){ A.prism([[18,248],[338,248],[338,257],[18,257]], d>0?166:-187, d>0?187:-166, "black"); A.tube([[296,84,d*198],[694,84,d*198]], 9, "pipe"); A.box(1016,1020,120,134,d*118-(d>0?0:26),d*118+(d>0?26:0),"lampw"); } A.box(1019,1021,118,134,-60,60,"black"); }) });

carDef("suv", { hd:1, turn:.64, len:4.6, W:1.92, r:86, ax:[196,800], lean:0, leanR:0, sill:102, wheel:"steelie", rimCol:"#39404b", plan:"flat", clad:24, tw:62, cowl:646, deck:-9,
  sh:[[0,268],[100,270],[640,268],[800,264],[960,262],[1000,258]], crease:[[0,206],[400,206],[640,204],[1000,200]], top:[[0,272],[640,272],[700,282],[930,278],[985,270],[1000,262]], roof:[[6,268],[8,342],[14,392],[34,404],[300,407],[540,404],[566,396],[600,342],[640,270]], ws:562, rs:18, tumble:.13, inset:.95, round:12, pillar:12, panes:[[40,176,10],[206,356,10],[376,612,10]], doors:[192,366,620], grab:[212,386], grabY:36, seat:520, rear3:"hatch", under:22, archR:[104,104], archF:[104,104],
  bumpers:[{front:1,y0:112,y1:144,out:26,wrap:26,part:"black"},{front:0,y0:112,y1:140,out:16,wrap:30,part:"black"}], marks:[[956,972,176,188,AMB],[4,20,180,196,RED],[4,20,200,214,AMB]], tail:[178,214], cabSkin:(x, y, z, N, A) => N[1] < .6 && z > 60 && y > 384 && y < 389 ? A.look(5.6, x, y, z, N) : undefined,
  faceHD:(x, v, z, A, N) => { const az = Math.abs(z), q = lampRound(A, az - 142, v - 214, 24, { ring:A.BLK[4] }); if (q) return q; const m = Math.hypot(az - 142, v - 172); if (m < 9) return A.hex(AMB); if (v > 154 && v < 250 && az < 108) return Math.min(v-154, 250-v, 108-az) < 4 ? A.BLK[3] : slats(A, v, 12, 3, 6); if (Math.abs(az - 114) < A.ln) return A.look(6, x, v, z, N); if (v < 150) return A.BLK[5]; },
  add:adds(mirror(604,286,190,"black"), RAILS(70,520,410,140), A => { for (const d of [1,-1]) A.tube([[306,88,d*196],[690,88,d*196]], 9, "black"); A.tube([[720,262,184],[660,290,190],[622,330,184],[588,398,166],[586,436,164]], 8, "black"); A.box(574,600,430,452,150,178,"black"); for (const z of [-46,46]) A.box(1024,1034,96,112,z-7,z+7,"#e2382c"); A.box(1024,1040,118,138,-34,34,"steel"); }) });

/* ---------- bolt-on parts for the redrawn cars ---------- */
function p3KitHD(A, kit){
  const { s, box, prism, rod, tube, loft, surf, hw } = A, sill = s.sill, aR = s.ax[0], aF = s.ax[1], g = s.cab, both = fn => { fn(1); fn(-1); }, slab = (p, z0, z1, part) => both(d => prism(p, d > 0 ? z0 : -z1, d > 0 ? z1 : -z0, part));
  const hN = hw(985), hM = hw(500), F = kit.fender, W = kit.front, K = kit.skirt, H = kit.hood, E = kit.exhaust || s.stockEx || "", c0 = s.cowl, poke = p3Poke(s, kit), wing = kit.wing === "none" ? "" : kit.wing || (kit.stock && s.stockWing) || "";
  /* wheel arches: a rounded blister that grows out of the body */
  if (F) for (const [a, e] of [[aR, s.archR], [aF, s.archF]]){
    if (F === "flaps"){ slab([[a-e[0]-18,16],[a-e[0]-8,16],[a-e[0]+2,sill+34],[a-e[0]-12,sill+34]], hw(a)-62, hw(a)+6, "black"); continue; }
    const wd = F === "wide" ? s.pro ? 40 : 54 : F === "bolt" ? s.pro ? 27 : 32 : 13, out = F === "wide" ? 25 : F === "bolt" ? 17 : 6, part = F === "bolt" && !(s.pro && (!kit.trim || kit.trim === "black")) ? "trim" : "panel", n = 22, a0 = Math.asin(Math.max(-.6, (sill-p3R(s, a)) / e[1])), a1 = Math.PI - a0;
    both(d => { const S = []; for (let i = 0; i <= n; i++){ const t = a0 + (a1-a0)*i/n, C = Math.cos(t), D = Math.sin(t), P = (r, o) => { const x = a + C*(e[0]+r); const X = Math.max(0, Math.min(1000, x)), y = p3R(s, a) + D*(e[1]+r), top = P3.T(s,"sh",X)-1, over = Math.max(0, y-top); return [x, y-over, d*(hw(X) + o - over*1.1)]; }; S.push([P(-5,-24), P(-2,out-4), P(4,out), P(wd*.45,out*.86), P(wd*.8,out*.42), P(wd,-6)]); } loft(S, s.pro && part === "panel" ? "flare" : part, null, d > 0);
      if (F === "bolt") for (let i = 1; i < 9; i++){ const t = a0 + (a1-a0)*i/9, r = wd*.62, x = a + Math.cos(t)*(e[0]+r), y = p3R(s, a) + Math.sin(t)*(e[1]+r), z = d*(hw(x) + out*.66); box(x-3, x+3, y-3, y+3, Math.min(z, z+d*5), Math.max(z, z+d*5), "steel"); } }); }
  /* nose */
  if (W === "lip") prism([[880,sill+4],[1016,sill+8],[1024,sill-4],[880,sill-6]], -hN-5, hN+5, "trim");
  if (W === "dam"){ const S = []; for (let q = -8; q <= 8; q++){ const z = q/8*(hN+4), b = 1 - Math.pow(Math.abs(q/8), 3)*.30; S.push([[926+76*b,sill+16,z],[936+80*b,sill+2,z],[944+82*b,Math.max(20,sill-16),z],[900+70*b,Math.max(20,sill-16),z]]); } loft(S, "trim", new Set([1,2]), true); }
  if (W === "race"){ const y = Math.max(16, sill-16); prism([[870,y+8],[1044,y+5],[1048,y],[870,y]], -hN-20, hN+20, "trim"); both(d => { rod([1036,y+5,d*hN*.52],[1006,y+58,d*hN*.46],5,"brace"); prism([[930,y+8],[1040,y+8],[1024,y+34],[930,y+30]], d > 0 ? hN+14 : -hN-20, d > 0 ? hN+20 : -hN-14, "trim"); });
    slab([[905,sill+66],[968,sill+44],[968,sill+38],[905,sill+56]], hw(950)-6, hw(950)+22, "trim"); slab([[900,sill+40],[966,sill+20],[966,sill+14],[900,sill+30]], hw(950)-6, hw(950)+24, "trim"); }
  if (W === "bull"){ const y1 = P3.T(s,"sh",1000)+2, y0 = sill+12, X = 1044; for (const y of [y0+16, (y0+y1)/2+8]) tube([[X,y,-hN*.6],[X,y,hN*.6]], 7, "pipe"); tube([[968,y0+12,-hN-6],[1010,y0+22,-hN-2],[X,y0+30,-hN*.74],[X,y1-14,-hN*.62],[X-2,y1+6,-hN*.45],[X-2,y1+6,hN*.45],[X,y1-14,hN*.62],[X,y0+30,hN*.74],[1010,y0+22,hN+2],[968,y0+12,hN+6]], 9, "pipe"); both(d => { tube([[X,y0-4,d*hN*.30],[X,y1+4,d*hN*.30]], 7, "pipe"); box(X+4,X+16,(y0+y1)/2+18,(y0+y1)/2+42,d*hN*.30-15,d*hN*.30+15,"lampw"); }); }
  /* sills */
  const s0 = aR+s.archR[0]+10, s1 = aF-s.archF[0]-10, o = poke;
  if (K === "side"){ slab([[s0-4,sill+30],[s0+40,sill+20],[s1,sill+16],[s1+8,sill-12],[s0-8,sill-12]], hM-16, hM+11+o, "trim"); }
  if (K === "blade"){ slab([[s0-10,sill-2],[s1+10,sill-2],[s1+10,sill-10],[s0-10,sill-10]], hM-14, hM+30+o, "trim"); slab([[s0-6,sill-2],[s0+46,sill-2],[s0,sill+52],[s0-10,sill+52]], hM-2, hM+10+o, "trim"); slab([[s1-4,sill-2],[s1+10,sill-2],[s1+10,sill+24],[s1+2,sill+24]], hM+22+o, hM+30+o, "trim"); }
  if (K === "step"){ both(d => tube([[s0,sill-6,d*(hM-4)],[s0+22,sill-14,d*(hM+20)],[s1-22,sill-14,d*(hM+20)],[s1,sill-6,d*(hM-4)]], 9, "pipe")); for (const x of [s0+(s1-s0)*.3, s0+(s1-s0)*.72]) slab([[x-34,sill-8],[x+34,sill-8],[x+34,sill-3],[x-34,sill-3]], hM+8, hM+30, "black"); }
  /* engine bay */
  if (H && c0){ const l = 960-c0, um = c0+l*.40, y = surf(um), w = Math.min(74, l*.24);
    if (H === "scoop") loft([-52,-44,44,52].map((z, i) => { const t = i === 0 || i === 3 ? 0 : 1; return [[um-w*1.5,surf(um-w*1.5)-2,z],[um-w*.3,y+4+t*22,z],[um+w,y+4+t*26,z],[um+w+4,y+2,z]]; }), "scoop", new Set([1,2]), true);
    if (H === "cowl"){ const S = []; for (const z of [-76,-60,60,76]){ const t = Math.abs(z) > 70 ? 0 : 1; S.push([c0+6, c0+30, c0+l*.35, c0+l*.72].map((x, i) => [x, surf(x) + t*[30,29,19,0][i] - (t ? 0 : 1), z])); } loft(S, "panel", null, true); box(c0+2,c0+8,surf(c0+6),surf(c0+6)+26,-58,58,"black"); }
    if (H === "blower" || H === "engine"){ box(um-66,um+62,y-10,y+5,-58,58,"black"); both(d => { box(um-58,um+54,y,y+17,d > 0 ? 30 : -54,d > 0 ? 54 : -30,"#c0281e"); for (let q = 0; q < 4; q++) tube([[um-46+q*28,y+4,d*54],[um-46+q*28,y+2,d*66]], 5, "pipe"); }); }
    if (H === "engine"){ box(um-40,um+36,y+8,y+24,-26,26,"steel"); tube([[um-2,y+20,0],[um-2,y+28,0]], 20, "pipe"); tube([[um-2,y+27,0],[um-2,y+48,0]], 44, "pipe"); tube([[um-2,y+48,0],[um-2,y+53,0]], 46, "#c0281e"); tube([[um-2,y+53,0],[um-2,y+59,0]], 7, "pipe"); }
    if (H === "blower"){ box(um-48,um+44,y+5,y+42,-32,32,"steel"); for (let q = 0; q < 7; q++) both(d => box(um-46+q*13,um-40+q*13,y+8,y+40,d > 0 ? 32 : -36,d > 0 ? 36 : -32,"brace")); tube([[um+44,y+24,0],[um+56,y+24,0]], 20, "black"); tube([[um+56,y+24,0],[um+60,y+24,0]], 12, "pipe");
      prism([[um-46,y+42],[um-54,y+58],[um-46,y+84],[um+44,y+86],[um+54,y+64],[um+46,y+42]], -42, 42, kit.trim && kit.trim !== "black" ? "trim" : "steel"); for (const z of [-26,0,26]){ tube([[um+44,y+66,z],[um+56,y+66,z]], 12.5, "pipe"); tube([[um+56,y+66,z],[um+57,y+66,z]], 9.5, "#a81e18"); } } }
  /* roof parts keep the shapes the other cars use */
  if (kit.roof && g) p3Kit(Object.assign({}, A, { s:Object.assign({}, s, { hd:0, ev:1, stockWing:"" }) }), { roof:kit.roof, trim:kit.trim, wing:"none" });
  /* wings */
  if (wing && !s.box){ const hatch = g && s.rear3 === "hatch", wu = hatch ? g.rs-6 : s.bed ? 40 : 66, wv = surf(wu), wz = hatch ? g.wh+4 : hw(70)*.95, own = wing === "stock" || !kit.wing, part = own ? "panel" : "trim";
    const blade = (x, y, c, t, z, cv) => { const S = []; for (let q = -10; q <= 10; q++){ const e = Math.abs(q/10), Y = y - Math.pow(e, 4)*(cv || 0); S.push([[x-c*.5,Y+t*1.5,q/10*z],[x-c*.1,Y+t*.9,q/10*z],[x+c*.5,Y,q/10*z],[x+c*.1,Y-t*.35,q/10*z],[x-c*.5,Y+t*1.05,q/10*z]]); } loft(S, part, new Set([0,2,4]), true); }, post = (x, y, z, p) => both(d => prism([[x-6,surf(x)-6],[x+20,surf(x+20)-6],[x+6,y+4],[x-14,y+4]], d > 0 ? z : -z-7, d > 0 ? z+7 : -z, p || "black")), plate = (p, z) => both(d => prism(p, d > 0 ? z : -z-6, d > 0 ? z+6 : -z, part));
    if (wing === "lip") prism([[wu-74,wv-6],[wu-76,wv+12],[wu+34,surf(wu+34)+2],[wu+34,surf(wu+34)-4]], -wz, wz, part);
    if (wing === "duck"){ const S = []; for (let q = -10; q <= 10; q++){ const e = 1 - Math.pow(Math.abs(q/10), 6); S.push([[wu+64,surf(wu+64)-1,q/10*wz],[wu-10,wv+6*e,q/10*wz],[wu-72,wv-4+38*e,q/10*wz],[wu-78,wv-8+36*e,q/10*wz],[wu-66,wv-16,q/10*wz]]); } loft(S, part, new Set([2,3]), false); }
    if (wing === "street" || wing === "stock"){ const h = wv+40; both(d => prism([[wu-50,wv-6],[wu+42,surf(wu+42)-6],[wu+8,h+6],[wu-52,h+8]], d > 0 ? wz-12 : -wz, d > 0 ? wz : -wz+12, part)); blade(wu-22, h+4, 72, 11, wz, 8); }
    if (wing === "gt" || wing === "twin"){ const h = wv + (wing === "gt" ? 74 : 62); post(wu-6, h, wz*.55); blade(wu-22, h+4, 104, 12, wz+10, 0); if (wing === "twin") blade(wu-52, h+30, 64, 9, wz+10, 0); plate([[wu-82,h-26],[wu-84,h+(wing === "twin" ? 48 : 32)],[wu-20,h+(wing === "twin" ? 48 : 30)],[wu+38,h+8],[wu+34,h-16]], wz+10); }
    if (wing === "drag"){ plate([[wu-108,wv+92],[wu-24,wv+90],[wu+90,surf(wu+90)-2],[wu-66,wv-6]], wz-2); blade(wu-70, wv+84, 92, 12, wz, 0); post(wu-6, wv+80, wz*.3); } }
  /* tail */
  const zE = hw(20)*.6, y = sill+4;
  if (kit.rear === "diffuser"){ prism([[-8,sill+30],[110,sill+4],[110,sill-12],[-14,sill-2]], -hw(20)*.86, hw(20)*.86, "trim"); for (let q = -2; q <= 2; q++) box(-22,60,sill-16,sill+14,q*44-3,q*44+3,"trim"); }
  if (kit.rear === "chute"){ box(-40,2,sill+48,sill+98,-28,28,"#c0281e"); box(-44,-40,sill+56,sill+90,-20,20,"steel"); }
  if (kit.rear === "wheelie") both(d => { tube([[80,sill+8,d*58],[-60,24,d*58]], 6, "pipe"); A.cyl(-60,18,d*58-7,d*58+7,17,"black"); });
  if (kit.rear === "tow") box(-34,4,sill+18,sill+34,zE-9,zE+9,"#e2382c");
  if (s.ev) return;
  if (E === "none") return;
  if (!E) tube([[60,y,zE+6],[-12,y,zE+6]], 7, "pipe"); if (E === "twin") for (const q of [0, 20]) tube([[60,y,zE+q+6],[-18,y,zE+q+6]], 8, "pipe"); if (E === "big"){ tube([[70,y+2,zE+14],[-8,y+2,zE+14],[-12,y+2,zE+14],[-34,y+2,zE+14]], [13,13,18,18], "pipe"); }
  if (E === "side") both(d => { const z = d*(hM+16), b = sill-8; for (let q = 0; q < 3; q++) tube([[s1-8-q*24,sill+22,d*(hM-6)],[s1-16-q*24,sill+8,d*(hM+14)],[s1-54-q*20,b+3,z]], 7, "pipe"); tube([[s1-60,b,z],[s1-90,b,z],[s1-100,b,z],[s0+110,b,z],[s0+100,b,z],[s0+80,b,z]], [9,10,15,15,10,9], "pipe"); for (const q of [0, 1]) tube([[s0+84,b+q*3,z+d*q*2],[s0+44,b+q*3,z+d*(q*18-4)],[s0-6,b+q*3,z+d*(q*20-2)]], 8, "pipe"); });
  if (E === "sky") for (const q of [0, 22]) tube([[40,y,zE+q],[-14,y+2,zE+q],[-30,y+20,zE+q],[-34,y+170+q,zE+q]], 7.5, "pipe");
  if (E === "stacks"){ const x = s.bed ? s.bed[1]-14 : g ? g.roof[0][0]+20 : 200, yt = g ? surf((g.rs+g.ws)/2) : 260; both(d => tube([[x,s.bed ? s.bed[2] : surf(x)-6,d*hw(x)*.72],[x,yt+20,d*hw(x)*.72],[x-6,yt+46,d*hw(x)*.72]], 11, "pipe")); }
}
