/* ================================================================
   Renderer — cameras, weather, city, tunnel, traffic, ghost
   ================================================================ */
function hash01(n){ const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
/* ================================================================
   Car renderer v2 — sculpted 2.5D bodies, not flat shapes.
   Real proportions per body (low/wide stance, visible length to a
   narrower nose), 4-5 paint value steps (sky-lit top / mid flank /
   shadowed lower / deep valance), clearcoat specular streaks tinted
   by sky or streetlights, glass with reflection bands + interior,
   detailed wheels (tapered spokes, lip, drilled discs, calipers,
   speed blur), arches, LED lens internals, mirrors, panel gaps,
   contact AO, staged damage, day/sunset/night/rain/fog/snow.
   Same API as before: drawCarRear/Side/Front/Top(ctx,...,color,opts).
   LOD: cars under ~70px skip fine detail so traffic stays cheap.
   ================================================================ */
function shade(hex, f){ /* f<0 darken, f>0 lighten */
  if (!hex || hex[0] !== "#") return hex;
  const n = parseInt(hex.slice(1), 16);
  let r = (n>>16)&255, g = (n>>8)&255, b = n&255;
  if (f < 0){ r*=1+f; g*=1+f; b*=1+f; }
  else { r+=(255-r)*f; g+=(255-g)*f; b+=(255-b)*f; }
  return "rgb(" + Math.round(r) + "," + Math.round(g) + "," + Math.round(b) + ")";
}
function rgbOf(hex){
  if (!hex || hex[0] !== "#") return [150,160,175];
  const n = parseInt(hex.slice(1), 16);
  return [(n>>16)&255, (n>>8)&255, n&255];
}
/* paint tone: shade f, then mix toward an environment tint (sky/sun) */
function tone(hex, f, tintHex, tintAmt){
  let [r,g,b] = rgbOf(hex);
  if (f < 0){ r*=1+f; g*=1+f; b*=1+f; }
  else { r+=(255-r)*f; g+=(255-g)*f; b+=(255-b)*f; }
  if (tintHex && tintAmt){
    const t = rgbOf(tintHex);
    r += (t[0]-r)*tintAmt; g += (t[1]-g)*tintAmt; b += (t[2]-b)*tintAmt;
  }
  return "rgb(" + Math.round(clamp(r,0,255)) + "," + Math.round(clamp(g,0,255)) + "," + Math.round(clamp(b,0,255)) + ")";
}
function rgbaOf(hex, a){
  const c = rgbOf(hex);
  return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")";
}
/* environment light rig shared by every view + traffic */
function carEnv(opts){
  opts = opts || {};
  const cond = opts.cond || (typeof S !== "undefined" ? S.cond : "day");
  const tunnel = typeof S !== "undefined" && S.inTunnel;
  const night = opts.night || cond === "night" || cond === "storm" || tunnel;
  const rain = cond === "rain" || cond === "storm";
  if (tunnel) return { cond, night:true, rain, wet:rain, amb:-0.38, sky:"#5a6c84", sun:"#ffd9a0", spec:0.85, glassTop:"#3d526e", glassMid:"#101c2c" };
  if (cond === "night" || cond === "storm")
    return { cond, night:true, rain, wet:rain, amb:-0.44, sky:"#2e4258", sun:"#ffd9a0", spec:0.9, glassTop:"#2c405a", glassMid:"#0a1424" };
  if (rain) return { cond, night:false, rain:true, wet:true, amb:-0.20, sky:"#a8bfd0", sun:"#e8f2f8", spec:0.95, glassTop:"#7d99ae", glassMid:"#1c2c3c" };
  if (cond === "fog") return { cond, night:false, rain:false, wet:false, amb:-0.06, sky:"#c9d2da", sun:"#eef2f5", spec:0.3, glassTop:"#93a5b2", glassMid:"#33424e" };
  if (cond === "snow") return { cond, night:false, rain:false, wet:false, amb:-0.02, sky:"#e2eef8", sun:"#fff6e0", spec:0.55, glassTop:"#a9c6dc", glassMid:"#24384c" };
  if (cond === "day") return { cond, night:false, rain:false, wet:false, amb:0, sky:"#cfe6f7", sun:"#fff3d0", spec:0.55, glassTop:"#9fc6e4", glassMid:"#22384e" };
  /* sunset (default) */
  return { cond, night:false, rain:false, wet:false, amb:-0.10, sky:"#e8a878", sun:"#ffb37a", spec:0.7, glassTop:"#8a7a80", glassMid:"#232838" };
}
/* 5-step paint value scale for one body colour under one light rig */
function paintSet(paint, env){
  return {
    hi:   tone(paint, env.amb + 0.46, env.sky, 0.42),  /* sky-lit crown */
    top:  tone(paint, env.amb + 0.22, env.sky, 0.26),  /* horizontal panels */
    mid:  tone(paint, env.amb - 0.07, env.sky, 0.05),  /* vertical fascia */
    low:  tone(paint, env.amb - 0.36, null, 0),        /* lower body */
    deep: tone(paint, env.amb - 0.60, null, 0),        /* valance / shadow side */
    rim:  tone(paint, env.amb + 0.55, env.sun, 0.45)   /* rim / edge light */
  };
}
const CAR_STYLES = {
  /* roof/deck/nose = screen heights (x width); real height:width, compressed
     a little by the raised chase camera so the car reads long, not tall */
  hatch:   { roof:.700, roofW:.285, deck:0.68, nose:.565, noseW:.295, cabW:.345, wheel:.165, ride:0,     haunch:.50 },
  coupe:   { roof:.625, roofW:.242, deck:.405, nose:.555, noseW:.285, cabW:.322, wheel:.172, ride:0,     haunch:.505 },
  muscle:  { roof:.615, roofW:.275, deck:.415, nose:.575, noseW:.305, cabW:.345, wheel:.180, ride:.004,  haunch:.515 },
  supercar:{ roof:.545, roofW:.270, deck:.360, nose:.505, noseW:.305, cabW:.355, wheel:.178, ride:-.012, haunch:.52 },
  pickup:  { roof:.720, roofW:.300, deck:.465, nose:.565, noseW:.310, cabW:.355, wheel:.190, ride:.035,  haunch:.505 },
  jdm:     { roof:.605, roofW:.250, deck:.395, nose:.540, noseW:.275, cabW:.325, wheel:.168, ride:-.006, haunch:.50 },
  police:  { roof:.650, roofW:.285, deck:.425, nose:.560, noseW:.295, cabW:.350, wheel:.172, ride:.004,  haunch:.505 },
  truck:   { roof:.940, roofW:.435, deck:.880, nose:.600, noseW:.320, cabW:.380, wheel:.185, ride:.040,  haunch:.48 },
  lowrider:{ roof:.600, roofW:.270, deck:.400, nose:.555, noseW:.290, cabW:.335, wheel:.152, ride:-.026, haunch:.505 },
  monster: { roof:.820, roofW:.315, deck:.520, nose:.640, noseW:.330, cabW:.370, wheel:.260, ride:.260,  haunch:.50 }
};
function carPoly(ctx, pts, fill){
  ctx.beginPath();
  pts.forEach((pt,i)=> i===0 ? ctx.moveTo(pt[0],pt[1]) : ctx.lineTo(pt[0],pt[1]));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function rr(ctx, x, y, w, h, r){
  ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.min(r, Math.abs(w)/2, Math.abs(h)/2));
}
/* glass panel: dark base, sky reflection band, diagonal clearcoat streak,
   faint interior. pathFn builds the clip path. */
function glassPanel(ctx, pathFn, env, u, detail, interior){
  pathFn();
  const bb = { x0:-u*0.55, x1:u*0.55 };
  const g = ctx.createLinearGradient(bb.x0, -u*0.78, bb.x1*0.4, -u*0.30);
  g.addColorStop(0, env.glassTop);
  g.addColorStop(0.34, env.glassMid);
  g.addColorStop(0.62, "#0a121e");
  g.addColorStop(1, env.night ? "#0d1828" : "#16283c");
  ctx.fillStyle = g; ctx.fill();
  if (!detail) return;
  ctx.save(); pathFn(); ctx.clip();
  if (interior){ /* headrest / seat silhouettes behind the glass */
    ctx.fillStyle = "rgba(6,10,16,.55)";
    for (const sgn of [-1,1]){
      rr(ctx, sgn*u*0.165-u*0.075, -u*0.545, u*0.15, u*0.15, u*0.04); ctx.fill();
      rr(ctx, sgn*u*0.165-u*0.05, -u*0.60, u*0.10, u*0.07, u*0.03); ctx.fill();
    }
    ctx.fillStyle = "rgba(6,10,16,.4)";
    ctx.fillRect(-u*0.02, -u*0.66, u*0.04, u*0.10); /* mirror stalk shadow */
  }
  /* sky band across the top of the glass */
  const band = ctx.createLinearGradient(0,-u*0.78,0,-u*0.42);
  band.addColorStop(0, rgbaOf(env.sky, env.night ? 0.34 : 0.55));
  band.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = band; ctx.fillRect(-u*0.6,-u*0.8,u*1.2,u*0.42);
  /* diagonal reflection streaks (buildings / streetlights sliding past) */
  const slide = (typeof S !== "undefined" ? (S.distance*0.05) % 1 : 0.3);
  ctx.fillStyle = "rgba(255,255,255," + (env.night ? 0.10 : 0.16) + ")";
  for (let i=0;i<2;i++){
    const ox = -u*0.55 + ((slide + i*0.55) % 1) * u*1.05;
    carPoly(ctx, [[ox,-u*0.80],[ox+u*0.10,-u*0.80],[ox-u*0.10,-u*0.28],[ox-u*0.20,-u*0.28]], ctx.fillStyle);
  }
  if (env.wet){ /* rain beads on glass */
    ctx.fillStyle = "rgba(220,238,252,.5)";
    for (let i=0;i<26;i++){
      const px = (hash01(i*3.17)-0.5)*u*0.72, py = -u*(0.38+hash01(i*7.91)*0.30);
      ctx.beginPath(); ctx.arc(px, py, Math.max(0.7,u*0.0045), 0, Math.PI*2); ctx.fill();
    }
  }
  ctx.restore();
}
/* clearcoat specular sweep clipped to a body path: one soft sky band +
   one tight sun/streetlight streak that travels with distance */
function clearcoat(ctx, pathFn, env, u, strength){
  ctx.save(); pathFn(); ctx.clip();
  const slide = (typeof S !== "undefined" ? (S.distance*0.035) % 1 : 0.4);
  const cx = -u*0.75 + slide*u*1.5;
  const g = ctx.createLinearGradient(cx-u*0.34, -u*0.75, cx+u*0.34, -u*0.05);
  const a = env.spec * (strength || 1);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.42, rgbaOf(env.sky, 0.20*a));
  g.addColorStop(0.52, rgbaOf(env.sun, 0.30*a));
  g.addColorStop(0.60, "rgba(255,255,255," + (0.13*a) + ")");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g; ctx.fillRect(-u*0.65,-u*0.85,u*1.3,u*0.9);
  ctx.restore();
}
function wetDroplets(ctx, u, yTop, yBot, halfW, n){
  for (let i=0;i<n;i++){
    const px = (hash01(i*5.31+1.7)-0.5)*2*halfW;
    const py = yTop + hash01(i*9.13+0.4)*(yBot-yTop);
    ctx.fillStyle = "rgba(10,16,24,.35)";
    ctx.beginPath(); ctx.arc(px, py+1, Math.max(0.8,u*0.005), 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "rgba(235,246,255,.75)";
    ctx.beginPath(); ctx.arc(px-u*0.002, py, Math.max(0.6,u*0.0035), 0, Math.PI*2); ctx.fill();
  }
}
/* ---- wheel: tire, sidewall, lip, tapered spokes, drilled disc, caliper,
        speed blur. rx/ry = half width / radius on screen. ---- */
function drawWheelRear(ctx, x, y, rx, ry, spin, steer, wheelStyle, detail, speed){
  const blur = clamp((Math.abs(speed||0)-8)/24, 0, 1);
  ctx.save(); ctx.translate(x,y);
  if (steer) ctx.transform(1, 0, steer*0.38, 1, steer*rx*0.5, 0);
  /* tire carcass with rounded shoulder shading */
  const tg = ctx.createLinearGradient(-rx,0,rx,0);
  tg.addColorStop(0,"#04060a"); tg.addColorStop(0.30,"#20262f");
  tg.addColorStop(0.55,"#11161d"); tg.addColorStop(0.82,"#1a2029"); tg.addColorStop(1,"#04060a");
  ctx.fillStyle = tg;
  ctx.beginPath(); ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2); ctx.fill();
  /* contact flattening + ground kiss */
  ctx.fillStyle = "rgba(0,0,0,.55)";
  ctx.beginPath(); ctx.ellipse(0,ry*0.94,rx*0.92,ry*0.10,0,0,Math.PI*2); ctx.fill();
  if (detail){
    /* shoulder highlight + sidewall rings + tread blocks */
    ctx.strokeStyle = "rgba(200,218,238,.20)"; ctx.lineWidth = Math.max(1,rx*0.09);
    ctx.beginPath(); ctx.ellipse(0,0,rx*0.90,ry*0.93,0,Math.PI*1.12,Math.PI*1.88); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.07)"; ctx.lineWidth = Math.max(1,rx*0.06);
    ctx.beginPath(); ctx.ellipse(0,0,rx*0.76,ry*0.80,0,0,Math.PI*2); ctx.stroke();
    if (blur < 0.55){
      ctx.strokeStyle = "rgba(0,0,0,.7)"; ctx.lineWidth = Math.max(1,rx*0.14); ctx.lineCap="round";
      const n = 9;
      for (let i=0;i<n;i++){
        const a = spin + i/n*Math.PI*2;
        ctx.globalAlpha = 1-blur*1.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a)*rx*0.84, Math.sin(a)*ry*0.90);
        ctx.lineTo(Math.cos(a+0.10)*rx*0.98, Math.sin(a+0.10)*ry*0.99); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  const rimRx = rx*0.66, rimRy = ry*0.64;
  /* rim barrel (dark well behind spokes) */
  const bg2 = ctx.createRadialGradient(0,-rimRy*0.3,1,0,0,rimRy*1.15);
  bg2.addColorStop(0,"#232b36"); bg2.addColorStop(1,"#070a0f");
  ctx.fillStyle = bg2;
  ctx.beginPath(); ctx.ellipse(0,0,rimRx*1.10,rimRy*1.10,0,0,Math.PI*2); ctx.fill();
  if (detail){ /* drilled brake disc + caliper */
    const dg = ctx.createLinearGradient(-rimRx,0,rimRx,0);
    dg.addColorStop(0,"#565f6b"); dg.addColorStop(0.45,"#a7b1bd"); dg.addColorStop(1,"#454e59");
    ctx.fillStyle = dg;
    ctx.beginPath(); ctx.ellipse(0,0,rimRx*0.82,rimRy*0.82,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = "rgba(20,26,34,.8)";
    for (let i=0;i<10;i++){
      const a = i/10*Math.PI*2 + 0.3;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a)*rimRx*0.62, Math.sin(a)*rimRy*0.62, Math.max(0.7,rx*0.045), Math.max(0.7,ry*0.035), 0, 0, Math.PI*2);
      ctx.fill();
    }
    ctx.fillStyle = "#2c333d";
    ctx.beginPath(); ctx.ellipse(0,0,rimRx*0.34,rimRy*0.34,0,0,Math.PI*2); ctx.fill();
    /* caliper at the trailing edge */
    ctx.fillStyle = "#c81e1e";
    rr(ctx, rimRx*0.30, -rimRy*0.46, rimRx*0.36, rimRy*0.72, rimRx*0.10); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.28)";
    ctx.fillRect(rimRx*0.36, -rimRy*0.40, rimRx*0.08, rimRy*0.58);
  }
  /* spokes: tapered, metallic, fade into a blurred annulus at speed */
  const rimHex = wheelStyle.rim && wheelStyle.rim[0] === "#" ? wheelStyle.rim : "#c7d0dc";
  const spokeFill = tone(rimHex, -0.08, "#dfe9f4", 0.18);
  const spokeDark = tone(rimHex, -0.45, null, 0);
  const nSpoke = wheelStyle.spoke || 5;
  if (blur > 0.04){
    ctx.strokeStyle = rgbaOf(rimHex, 0.30*blur);
    ctx.lineWidth = Math.max(1.5, rx*0.34);
    ctx.beginPath(); ctx.ellipse(0,0,rimRx*0.66,rimRy*0.66,0,0,Math.PI*2); ctx.stroke();
    ctx.strokeStyle = "rgba(220,232,246," + (0.20*blur) + ")";
    ctx.lineWidth = Math.max(1, rx*0.10);
    for (let i=0;i<3;i++){
      const a0 = spin*1.7 + i*2.1;
      ctx.beginPath(); ctx.ellipse(0,0,rimRx*0.88,rimRy*0.88,0,a0,a0+1.5); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1 - blur*0.78;
  for (let i=0;i<nSpoke;i++){
    const a = spin + i/nSpoke*Math.PI*2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const px = -sa, py = ca; /* perpendicular */
    const wRoot = rx*0.13, wTip = rx*0.085;
    const x0 = ca*rimRx*0.16, y0 = sa*rimRy*0.16;
    const x1 = ca*rimRx*0.96, y1 = sa*rimRy*0.96;
    carPoly(ctx, [
      [x0+px*wRoot, y0+py*wRoot*0.8], [x1+px*wTip, y1+py*wTip*0.8],
      [x1-px*wTip, y1-py*wTip*0.8], [x0-px*wRoot, y0-py*wRoot*0.8]
    ], spokeFill);
    /* spoke edge shadow for machined depth */
    ctx.strokeStyle = spokeDark; ctx.lineWidth = Math.max(0.8, rx*0.035);
    ctx.beginPath(); ctx.moveTo(x0-px*wRoot, y0-py*wRoot*0.8); ctx.lineTo(x1-px*wTip, y1-py*wTip*0.8); ctx.stroke();
    if (nSpoke >= 7){ /* twin-spoke split line */
      ctx.strokeStyle = "rgba(8,11,16,.55)"; ctx.lineWidth = Math.max(0.8, rx*0.045);
      ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  /* polished lip ring: bright top arc, dark bottom arc */
  ctx.strokeStyle = tone(rimHex, 0.35, "#ffffff", 0.25);
  ctx.lineWidth = Math.max(1.2, rx*0.11);
  ctx.beginPath(); ctx.ellipse(0,0,rimRx*1.02,rimRy*1.02,0,Math.PI*1.05,Math.PI*1.95); ctx.stroke();
  ctx.strokeStyle = tone(rimHex, -0.5, null, 0);
  ctx.beginPath(); ctx.ellipse(0,0,rimRx*1.02,rimRy*1.02,0,Math.PI*0.08,Math.PI*0.92); ctx.stroke();
  /* hub + lug nuts + centre cap */
  ctx.fillStyle = spokeDark;
  ctx.beginPath(); ctx.ellipse(0,0,rimRx*0.30,rimRy*0.30,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = tone(rimHex, 0.12, null, 0);
  ctx.beginPath(); ctx.ellipse(0,-rimRy*0.03,rimRx*0.20,rimRy*0.20,0,0,Math.PI*2); ctx.fill();
  if (detail && blur < 0.6){
    ctx.fillStyle = "#39424e";
    for (let i=0;i<5;i++){
      const a = spin + i/5*Math.PI*2;
      ctx.beginPath();
      ctx.arc(Math.cos(a)*rimRx*0.24, Math.sin(a)*rimRy*0.24, Math.max(0.7,rx*0.05), 0, Math.PI*2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/* staged damage shared by rear/side/front: scratches -> dents/scuffs ->
   cracked glass + bent trim -> crumple -> torn panel, dead lamp */
function damageStage(dmg){ return dmg > 72 ? 4 : dmg > 52 ? 3 : dmg > 34 ? 2 : dmg > 14 ? 1 : dmg > 4 ? 0.5 : 0; }
function drawDamageMarks(ctx, u, Y, dmg, detail){
  if (!detail || dmg <= 4) return;
  const st = damageStage(dmg);
  /* scratches / scuffs (primer + bare metal flecks) */
  const n = Math.min(9, 2 + Math.floor(dmg/11));
  for (let i=0;i<n;i++){
    const dx = (hash01(i*7.3+2.1)-0.5)*u*0.82;
    const dy = Y(0.14 + hash01(i*3.1+0.7)*0.30);
    const len = u*(0.05+hash01(i*4.7)*0.10);
    ctx.strokeStyle = "rgba(16,20,27," + clamp(0.25+dmg/160,0.3,0.75) + ")";
    ctx.lineWidth = Math.max(1,u*0.008); ctx.lineCap="round";
    ctx.beginPath(); ctx.moveTo(dx,dy);
    ctx.quadraticCurveTo(dx+len*0.5, dy+u*0.022, dx+len, dy-u*0.012); ctx.stroke();
    ctx.strokeStyle = "rgba(215,224,235,.5)"; ctx.lineWidth = Math.max(0.7,u*0.004);
    ctx.beginPath(); ctx.moveTo(dx,dy-u*0.006);
    ctx.quadraticCurveTo(dx+len*0.5, dy+u*0.014, dx+len*0.9, dy-u*0.016); ctx.stroke();
  }
  if (st >= 1){ /* dent shading: dark hollow + bright crease lip */
    for (const [fx,fy,fr] of [[0.31,0.30,0.105],[-0.36,0.22,0.08]]){
      if (st < 2 && fx < 0) continue;
      const dg = ctx.createRadialGradient(u*fx,Y(fy),1,u*fx,Y(fy),u*fr);
      dg.addColorStop(0,"rgba(5,8,12,.5)"); dg.addColorStop(0.7,"rgba(5,8,12,.22)"); dg.addColorStop(1,"rgba(5,8,12,0)");
      ctx.fillStyle = dg;
      ctx.beginPath(); ctx.ellipse(u*fx,Y(fy),u*fr,u*fr*0.62,0.35,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.30)"; ctx.lineWidth = Math.max(1,u*0.007);
      ctx.beginPath(); ctx.ellipse(u*fx,Y(fy),u*fr*0.92,u*fr*0.56,0.35,Math.PI*1.15,Math.PI*1.8); ctx.stroke();
    }
  }
  if (st >= 3){ /* crumpled quarter: jagged folded-metal facets */
    ctx.fillStyle = "rgba(10,14,20,.42)";
    carPoly(ctx, [[u*0.20,Y(0.40)],[u*0.44,Y(0.36)],[u*0.50,Y(0.20)],[u*0.34,Y(0.13)],[u*0.18,Y(0.24)]], ctx.fillStyle);
    ctx.strokeStyle = "rgba(230,238,248,.35)"; ctx.lineWidth = Math.max(1,u*0.006);
    for (let i=0;i<4;i++){
      ctx.beginPath();
      ctx.moveTo(u*(0.22+i*0.06), Y(0.38-i*0.02));
      ctx.lineTo(u*(0.34+i*0.04), Y(0.16+i*0.03)); ctx.stroke();
    }
  }
  if (st >= 4){ /* torn lower panel + hanging trim */
    ctx.fillStyle = "rgba(4,6,9,.85)";
    carPoly(ctx, [[-u*0.46,Y(0.16)],[-u*0.18,Y(0.13)],[-u*0.24,Y(0.045)],[-u*0.44,Y(0.03)]], ctx.fillStyle);
    ctx.strokeStyle = "rgba(140,150,162,.8)"; ctx.lineWidth = Math.max(1.2,u*0.010);
    ctx.beginPath(); ctx.moveTo(-u*0.40,Y(0.05)); ctx.quadraticCurveTo(-u*0.34,Y(-0.015),-u*0.26,Y(0.02)); ctx.stroke();
  }
}
/* LED taillight cluster with lens internals */
function drawTaillight(ctx, cx, cy, tw, th, sgn, opts, env, u, detail){
  const braking = opts.brake;
  const dead = (opts.damage||0) > 72 && sgn > 0; /* one lamp dies when wrecked */
  /* smoked housing + inner reflector facets */
  ctx.fillStyle = "#120608";
  rr(ctx, cx-tw/2-u*0.010, cy-th/2-u*0.010, tw+u*0.020, th+u*0.020, u*0.022); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = Math.max(0.8,u*0.005);
  rr(ctx, cx-tw/2-u*0.010, cy-th/2-u*0.010, tw+u*0.020, th+u*0.020, u*0.022); ctx.stroke();
  if (braking && !dead){ ctx.shadowColor = "rgba(255,42,28,.95)"; ctx.shadowBlur = u*(env.night||env.wet?0.13:0.085); }
  const lg = ctx.createLinearGradient(cx,cy-th/2,cx,cy+th/2);
  if (dead){ lg.addColorStop(0,"#3a1512"); lg.addColorStop(1,"#1c0a08"); }
  else if (braking){ lg.addColorStop(0,"#ff7a5c"); lg.addColorStop(0.45,"#ff2d20"); lg.addColorStop(1,"#c40f08"); }
  else { lg.addColorStop(0, env.night ? "#e02318" : "#b01a12"); lg.addColorStop(1,"#6d0d09"); }
  ctx.fillStyle = lg;
  rr(ctx, cx-tw/2, cy-th/2, tw, th, u*0.018); ctx.fill();
  ctx.shadowBlur = 0;
  if (detail && !dead){
    /* segmented LED elements + light-guide strip */
    const segs = Math.max(3, Math.round(tw/(u*0.045)));
    ctx.fillStyle = braking ? "rgba(255,226,214,.95)" : "rgba(255,150,138,.6)";
    for (let i=0;i<segs;i++)
      ctx.fillRect(cx-tw/2+tw*(i+0.22)/segs, cy-th*0.16, tw*0.52/segs, th*0.32);
    ctx.fillStyle = "rgba(255,255,255,.35)";
    ctx.fillRect(cx-tw/2+u*0.008, cy-th/2+u*0.006, tw-u*0.016, Math.max(1,th*0.14));
    /* facet dividers */
    ctx.fillStyle = "rgba(40,4,4,.45)";
    for (let i=1;i<segs;i++) ctx.fillRect(cx-tw/2+tw*i/segs-0.6, cy-th/2, 1.2, th);
  }
  const blinkOn = Math.floor((typeof S!=="undefined"?S.time:0)*3)%2===0;
  const signaling = opts.hazard || (opts.signal && Math.sign(opts.signal) === sgn);
  if (signaling && blinkOn && !dead){
    ctx.fillStyle = "#ffb02e"; ctx.shadowColor = "rgba(255,176,46,.95)"; ctx.shadowBlur = u*0.08;
    rr(ctx, cx+sgn*tw*0.31-tw*0.115, cy-th/2, tw*0.23, th, u*0.012); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255,240,200,.9)";
    ctx.fillRect(cx+sgn*tw*0.31-tw*0.08, cy-th*0.14, tw*0.16, th*0.28);
  }
  if (opts.reverse && !dead){
    ctx.fillStyle = "#eef6ff"; ctx.shadowColor = "rgba(220,238,255,.8)"; ctx.shadowBlur = u*0.04;
    rr(ctx, cx-tw*0.10, cy+th*0.58, tw*0.20, th*0.40, u*0.010); ctx.fill();
    ctx.shadowBlur = 0;
  }
}
/* headlight cluster (nose, seen from chase + front view) */
function drawHeadlight(ctx, cx, cy, tw, th, sgn, opts, env, u, detail){
  const out = opts.headlightOut && sgn > 0;
  const on = (env.night || env.wet) && !out;
  if (on){
    const hg = ctx.createRadialGradient(cx,cy,1,cx,cy,u*0.16);
    hg.addColorStop(0,"rgba(255,244,200,.8)"); hg.addColorStop(0.4,"rgba(255,230,170,.28)"); hg.addColorStop(1,"rgba(255,230,170,0)");
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cx,cy,u*0.16,0,Math.PI*2); ctx.fill();
  }
  ctx.fillStyle = "#0b1018";
  rr(ctx, cx-tw/2-u*0.008, cy-th/2-u*0.008, tw+u*0.016, th+u*0.016, th*0.42); ctx.fill();
  const lg = ctx.createLinearGradient(cx,cy-th/2,cx,cy+th/2);
  if (out){ lg.addColorStop(0,"#2a313b"); lg.addColorStop(1,"#141a22"); }
  else { lg.addColorStop(0, on ? "#fff6d8" : "#d9ecff"); lg.addColorStop(0.55, on ? "#ffe9b0" : "#9fc6e8"); lg.addColorStop(1,"#4a6a8a"); }
  ctx.fillStyle = lg;
  rr(ctx, cx-tw/2, cy-th/2, tw, th, th*0.38); ctx.fill();
  if (detail && !out){
    /* twin projector barrels + DRL blade */
    for (const off of [-0.24,0.16]){
      const px = cx + sgn*tw*off;
      ctx.fillStyle = "#16222f";
      ctx.beginPath(); ctx.ellipse(px,cy,tw*0.15,th*0.34,0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = on ? "#fffbe8" : "#bcd9f2";
      ctx.beginPath(); ctx.ellipse(px,cy,tw*0.085,th*0.20,0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.9)";
      ctx.beginPath(); ctx.arc(px-tw*0.03,cy-th*0.10,Math.max(0.8,tw*0.028),0,Math.PI*2); ctx.fill();
    }
    ctx.fillStyle = on ? "rgba(255,250,230,.98)" : "rgba(235,246,255,.85)";
    if (on){ ctx.shadowColor = "rgba(255,240,190,.9)"; ctx.shadowBlur = u*0.035; }
    rr(ctx, cx-tw*0.44, cy-th*0.44, tw*0.88, Math.max(1.4,th*0.16), th*0.08); ctx.fill();
    ctx.shadowBlur = 0;
  }
  const signaling = opts.hazard || (opts.signal && Math.sign(opts.signal) === sgn);
  if (signaling && Math.floor((typeof S!=="undefined"?S.time:0)*3)%2===0 && !out){
    ctx.fillStyle = "#ffb02e"; ctx.shadowColor = "rgba(255,176,46,.95)"; ctx.shadowBlur = u*0.06;
    rr(ctx, cx+sgn*tw*0.36-tw*0.09, cy-th/2, tw*0.18, th, th*0.3); ctx.fill();
    ctx.shadowBlur = 0;
  }
}
function drawMirror(ctx, mx, my, u, sgn, paint, env, detail, signalOn){
  /* stalk */
  ctx.strokeStyle = "rgba(10,14,20,.9)"; ctx.lineWidth = Math.max(1.5,u*0.016); ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(mx-sgn*u*0.055, my+u*0.030); ctx.lineTo(mx-sgn*u*0.012, my+u*0.006); ctx.stroke();
  /* housing: paint top, shadow underside */
  const hg = ctx.createLinearGradient(0,my-u*0.038,0,my+u*0.038);
  hg.addColorStop(0, tone(paint, env.amb+0.30, env.sky, 0.25));
  hg.addColorStop(0.55, tone(paint, env.amb, null, 0));
  hg.addColorStop(1, tone(paint, env.amb-0.45, null, 0));
  ctx.fillStyle = hg;
  rr(ctx, mx-u*0.052, my-u*0.038, u*0.104, u*0.076, u*0.026); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.4)"; ctx.lineWidth = Math.max(0.8,u*0.005);
  rr(ctx, mx-u*0.052, my-u*0.038, u*0.104, u*0.076, u*0.026); ctx.stroke();
  /* glass face with sky/road reflection split */
  const mg = ctx.createLinearGradient(0,my-u*0.028,0,my+u*0.028);
  mg.addColorStop(0, env.glassTop); mg.addColorStop(0.52, env.glassMid); mg.addColorStop(0.56,"#2c3138"); mg.addColorStop(1,"#14181f");
  ctx.fillStyle = mg;
  rr(ctx, mx-u*0.042, my-u*0.028, u*0.084, u*0.056, u*0.018); ctx.fill();
  if (detail){
    ctx.fillStyle = "rgba(255,255,255,.28)";
    carPoly(ctx, [[mx-u*0.03,my-u*0.026],[mx-u*0.005,my-u*0.026],[mx-u*0.025,my+u*0.026],[mx-u*0.04,my+u*0.026]], ctx.fillStyle);
    if (signalOn && Math.floor((typeof S!=="undefined"?S.time:0)*3)%2===0){
      ctx.fillStyle = "#ffb02e"; ctx.shadowColor="rgba(255,176,46,.9)"; ctx.shadowBlur=u*0.04;
      ctx.fillRect(mx-u*0.045, my+u*0.028, u*0.09, Math.max(1.4,u*0.010));
      ctx.shadowBlur = 0;
    }
  }
}
function drawExhausts(ctx, u, Y, styleName, detail, env){
  const quad = ["supercar","muscle","jdm","coupe"].includes(styleName);
  const single = styleName === "hatch" || styleName === "pickup" || styleName === "truck";
  const spots = single ? [[1,0.33]] : quad ? [[-1,0.255],[-1,0.345],[1,0.255],[1,0.345]] : [[-1,0.315],[1,0.315]];
  for (const [sgn,off] of spots){
    const ex = sgn*u*off, ey = Y(0.088);
    /* dark cutout in valance */
    ctx.fillStyle = "#04060a";
    ctx.beginPath(); ctx.ellipse(ex,ey,u*0.052,u*0.042,0,0,Math.PI*2); ctx.fill();
    const cg = ctx.createLinearGradient(ex-u*0.042,ey-u*0.03,ex+u*0.042,ey+u*0.03);
    cg.addColorStop(0,"#4c5866"); cg.addColorStop(0.32,"#e8eef7");
    cg.addColorStop(0.55,"#98a4b4"); cg.addColorStop(0.8,"#39465c"); cg.addColorStop(1,"#161d28");
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.ellipse(ex,ey,u*0.043,u*0.034,0,0,Math.PI*2); ctx.fill();
    /* bore with soot + heat tint */
    const bore = ctx.createRadialGradient(ex,ey,1,ex,ey,u*0.03);
    bore.addColorStop(0,"#000000"); bore.addColorStop(0.75,"#0a0c10"); bore.addColorStop(1,"rgba(90,120,200,.55)");
    ctx.fillStyle = bore;
    ctx.beginPath(); ctx.ellipse(ex,ey,u*0.031,u*0.024,0,0,Math.PI*2); ctx.fill();
    if (detail){
      ctx.strokeStyle = "rgba(255,255,255,.65)"; ctx.lineWidth = Math.max(0.8,u*0.006);
      ctx.beginPath(); ctx.ellipse(ex,ey,u*0.040,u*0.031,0,Math.PI*1.15,Math.PI*1.75); ctx.stroke();
    }
  }
}

/* ================================================================
   Rear chase view — layered: reflection/shadow/spray, front wheels +
   hood, side flanks, cabin/glass/roof, rear fascia, lights, plate,
   diffuser/exhaust, rear wheels+arches, spoiler, clearcoat, damage.
   ================================================================ */
function drawCarRear(ctx, x, y, w, color, opts){
  opts = opts || {};
  const styleName = opts.style || (BODIES[opts.bodyIdx||0]||{}).style || "coupe";
  const P = CAR_STYLES[styleName] || CAR_STYLES.coupe;
  const detail = w > 68;
  const env = carEnv(opts);
  const spin = opts.spin !== undefined ? opts.spin : (typeof S!=="undefined" ? S.distance/0.33 : 0);
  const speed = opts.speed !== undefined ? opts.speed : (opts.player && typeof S!=="undefined" ? S.speed : 0);
  const steer = opts.steer || 0;
  const dmg = opts.damage || 0;
  const bounce = styleName === "lowrider" && opts.hydraulics && typeof S!=="undefined"
    ? Math.abs(Math.sin(S.time*7)) * w*0.045 : 0;
  ctx.save();
  ctx.translate(x, y);
  if (opts.flip) ctx.rotate(opts.flip);
  if (opts.yaw) ctx.rotate(opts.yaw * 0.28);
  if (opts.roll) ctx.rotate(opts.roll);
  if (opts.pitch) ctx.translate(0, opts.pitch * w * 0.32);
  ctx.globalAlpha = opts.alpha !== undefined ? opts.alpha : 1;
  const u = w;
  const lift = P.ride*u + bounce;
  const Y = f => -f*u - lift;
  const paint = styleName === "police" ? "#e8ecf1" : color;
  const PS = paintSet(paint, env);
  const wheelStyle = WHEEL_STYLES[opts.wheelIdx || 0];
  const blinkOn = Math.floor((typeof S!=="undefined"?S.time:0)*3)%2===0;

  /* ---- ground: wet reflection, contact AO, spray, underglow ---- */
  if (env.wet || env.night){
    /* smeared paint + taillight reflection on wet/dark asphalt */
    const refl = ctx.createLinearGradient(0,0,0,u*0.30);
    refl.addColorStop(0, rgbaOf(paint, env.wet ? 0.30 : 0.14));
    refl.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = refl;
    ctx.beginPath(); ctx.ellipse(0,u*0.10,u*0.46,u*0.16,0,0,Math.PI); ctx.fill();
    for (const sgn of [-1,1]){
      const tg = ctx.createLinearGradient(0,0,0,u*0.34);
      tg.addColorStop(0, "rgba(255,45,32," + (opts.brake ? 0.55 : 0.30) + ")");
      tg.addColorStop(1, "rgba(255,45,32,0)");
      ctx.fillStyle = tg;
      const rw = u*(styleName==="truck"||styleName==="pickup" ? 0.05 : 0.11);
      ctx.fillRect(sgn*u*0.335-rw/2, u*0.01, rw, u*0.30);
    }
  }
  if (opts.underglow){
    const ug = ctx.createRadialGradient(0,0,2,0,0,u*0.62);
    ug.addColorStop(0, opts.underglow); ug.addColorStop(1,"rgba(0,0,0,0)");
    ctx.save(); ctx.globalAlpha *= 0.5; ctx.fillStyle = ug;
    ctx.beginPath(); ctx.ellipse(0,2,u*0.62,u*0.14,0,0,Math.PI*2); ctx.fill(); ctx.restore();
  }
  /* layered contact shadow: soft ambient + dark core + tire patches */
  const sh = ctx.createRadialGradient(0,u*0.01,2,0,u*0.01,u*0.58);
  sh.addColorStop(0,"rgba(0,0,0,.62)"); sh.addColorStop(0.72,"rgba(0,0,0,.38)"); sh.addColorStop(1,"rgba(0,0,0,0)");
  ctx.fillStyle = sh;
  ctx.beginPath(); ctx.ellipse(0,u*0.012,u*0.58,u*0.115,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,.5)";
  for (const sgn of [-1,1]){
    ctx.beginPath(); ctx.ellipse(sgn*u*0.435, u*0.008, u*0.105, u*0.030, 0, 0, Math.PI*2); ctx.fill();
  }
  if (env.wet && Math.abs(speed) > 7 && detail){ /* rooster-tail spray */
    ctx.strokeStyle = "rgba(205,226,242,.34)"; ctx.lineCap="round";
    for (const sgn of [-1,1]) for (let i=0;i<9;i++){
      const h1 = hash01(i*3.7+sgn*9.1), h2 = hash01(i*6.3+sgn*2.2);
      ctx.lineWidth = Math.max(1,u*0.008*(0.5+h2));
      ctx.beginPath();
      ctx.moveTo(sgn*u*0.435+(h1-0.5)*u*0.07, -u*0.01);
      ctx.quadraticCurveTo(sgn*u*(0.47+h1*0.05), u*(0.03+h2*0.05), sgn*u*(0.50+h1*0.09), u*(0.08+h2*0.10));
      ctx.stroke();
    }
  }

  const isTruck = styleName === "truck";
  /* ---- front wheels (farther = higher, smaller, steered) ---- */
  if (!isTruck){
    for (const sgn of [-1,1]){
      const fwx = sgn*u*(P.noseW+0.012), fwy = Y(0.235);
      ctx.fillStyle = "rgba(4,6,9,.92)";
      ctx.beginPath(); ctx.ellipse(fwx,fwy,u*0.062,u*(P.wheel*0.80),0,Math.PI,Math.PI*2); ctx.fill();
      drawWheelRear(ctx, fwx, fwy, u*0.050, u*P.wheel*0.76, spin, sgn*steer*0.9, wheelStyle, detail, speed);
    }
  }
  /* ---- hood / front clip converging to the nose ---- */
  if (!isTruck){
    const hoodPath = () => {
      ctx.beginPath();
      ctx.moveTo(-u*0.395, Y(P.deck+0.085));
      ctx.quadraticCurveTo(-u*0.40, Y(P.nose-0.055), -u*(P.noseW+0.02), Y(P.nose-0.012));
      ctx.quadraticCurveTo(0, Y(P.nose+0.018), u*(P.noseW+0.02), Y(P.nose-0.012));
      ctx.quadraticCurveTo(u*0.40, Y(P.nose-0.055), u*0.395, Y(P.deck+0.085));
      ctx.quadraticCurveTo(0, Y(P.deck+0.045), -u*0.395, Y(P.deck+0.085));
      ctx.closePath();
    };
    const hg = ctx.createLinearGradient(0,Y(P.nose),0,Y(P.deck+0.04));
    hg.addColorStop(0, PS.hi); hg.addColorStop(0.45, PS.top); hg.addColorStop(1, PS.mid);
    hoodPath(); ctx.fillStyle = styleName==="police" ? tone("#141a24",env.amb+0.1,env.sky,0.1) : hg; ctx.fill();
    if (detail){
      /* fender crowns: bright ridge + shadow valley each side */
      for (const sgn of [-1,1]){
        ctx.strokeStyle = "rgba(255,255,255," + (0.34*env.spec+0.10) + ")";
        ctx.lineWidth = Math.max(1.2,u*0.011); ctx.lineCap="round";
        ctx.beginPath();
        ctx.moveTo(sgn*u*0.385, Y(P.deck+0.075));
        ctx.quadraticCurveTo(sgn*u*(P.noseW+0.075), Y(P.nose-0.045), sgn*u*(P.noseW-0.01), Y(P.nose+0.002));
        ctx.stroke();
        ctx.strokeStyle = "rgba(0,0,0,.30)"; ctx.lineWidth = Math.max(1,u*0.008);
        ctx.beginPath();
        ctx.moveTo(sgn*u*0.30, Y(P.deck+0.07));
        ctx.quadraticCurveTo(sgn*u*(P.noseW-0.02), Y(P.nose-0.05), sgn*u*(P.noseW-0.075), Y(P.nose-0.008));
        ctx.stroke();
        /* hood shut-line */
        ctx.strokeStyle = "rgba(8,10,14,.5)"; ctx.lineWidth = Math.max(0.9,u*0.006);
        ctx.beginPath();
        ctx.moveTo(sgn*u*0.365, Y(P.deck+0.08));
        ctx.quadraticCurveTo(sgn*u*(P.noseW+0.045), Y(P.nose-0.04), sgn*u*(P.noseW+0.005), Y(P.nose-0.014));
        ctx.stroke();
      }
      /* power dome / scoop / vents per body */
      if (styleName === "muscle" || styleName === "supercar"){
        const sg = ctx.createLinearGradient(0,Y(P.nose-0.01),0,Y(P.nose-0.075));
        sg.addColorStop(0,"#232b36"); sg.addColorStop(1,"#05080d");
        ctx.fillStyle = sg;
        rr(ctx, -u*0.105, Y(P.nose-0.018), u*0.21, u*0.052, u*0.02); ctx.fill();
        ctx.fillStyle = "rgba(0,0,0,.85)";
        rr(ctx, -u*0.09, Y(P.nose-0.030), u*0.18, u*0.030, u*0.014); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.lineWidth = Math.max(0.8,u*0.005);
        rr(ctx, -u*0.105, Y(P.nose-0.018), u*0.21, u*0.052, u*0.02); ctx.stroke();
      } else if (styleName === "jdm" || styleName === "coupe" || styleName === "hatch"){
        ctx.fillStyle = "rgba(8,11,16,.78)";
        for (const sgn of [-1,1]){
          rr(ctx, sgn*u*0.185-u*0.042, Y(P.nose-0.045), u*0.084, u*0.026, u*0.012); ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,.16)";
          ctx.fillRect(sgn*u*0.185-u*0.042, Y(P.nose-0.045), u*0.084, Math.max(1,u*0.006));
          ctx.fillStyle = "rgba(8,11,16,.78)";
        }
      }
      clearcoat(ctx, hoodPath, env, u, 1.15);
      if (env.wet) wetDroplets(ctx, u, Y(P.nose-0.01), Y(P.deck+0.06), u*0.30, 22);
      if (env.night && opts.player){ /* streetlight sweep */
        const ph = (typeof S!=="undefined" ? (S.distance*0.14)%1 : 0.5);
        ctx.fillStyle = "rgba(255,214,150," + (0.22*Math.sin(ph*Math.PI)) + ")";
        const sy = Y(P.deck+0.06+ph*0.10);
        ctx.fillRect(-u*0.30, sy, u*0.60, u*0.030);
      }
    }
    /* headlights wrapping the nose corners */
    for (const sgn of [-1,1])
      drawHeadlight(ctx, sgn*u*(P.noseW-0.052), Y(P.nose-0.030), u*0.150, u*0.040, sgn, opts, env, u, detail);
    /* nose grille hint between lamps */
    if (detail){
      ctx.fillStyle = "rgba(8,11,16,.72)";
      rr(ctx, -u*0.115, Y(P.nose-0.022), u*0.23, u*0.026, u*0.012); ctx.fill();
      ctx.fillStyle = "rgba(200,214,230,.35)";
      ctx.fillRect(-u*0.115, Y(P.nose-0.022), u*0.23, Math.max(1,u*0.005));
    }
  }
  /* ---- side flanks: rear haunch tapering to front fender ---- */
  for (const sgn of [-1,1]){
    const flankPath = () => {
      ctx.beginPath();
      ctx.moveTo(sgn*u*P.haunch, Y(0.085));
      ctx.quadraticCurveTo(sgn*u*(P.haunch+0.018), Y(P.deck-0.05), sgn*u*(P.haunch-0.035), Y(P.deck+0.008));
      ctx.quadraticCurveTo(sgn*u*0.42, Y(P.deck+0.055), sgn*u*(P.noseW+0.045), Y(P.nose-0.065));
      ctx.quadraticCurveTo(sgn*u*(P.noseW+0.015), Y(0.30), sgn*u*0.395, Y(0.175));
      ctx.quadraticCurveTo(sgn*u*0.455, Y(0.075), sgn*u*P.haunch, Y(0.085));
      ctx.closePath();
    };
    const fg = ctx.createLinearGradient(sgn*u*0.52, Y(P.deck), sgn*u*0.30, Y(0.05));
    if (styleName === "police"){ fg.addColorStop(0,"#1a222f"); fg.addColorStop(1,"#0a0f16"); }
    else { fg.addColorStop(0, PS.low); fg.addColorStop(0.42, PS.mid); fg.addColorStop(0.72, PS.top); fg.addColorStop(1, PS.deep); }
    flankPath(); ctx.fillStyle = fg; ctx.fill();
    if (detail && !isTruck){
      ctx.save(); flankPath(); ctx.clip();
      /* haunch specular: the bright muscle over the rear wheel */
      const hgrad = ctx.createRadialGradient(sgn*u*0.46,Y(P.deck-0.03),1,sgn*u*0.46,Y(P.deck-0.03),u*0.20);
      hgrad.addColorStop(0, rgbaOf(env.sun, 0.30*env.spec));
      hgrad.addColorStop(0.55, rgbaOf(env.sky, 0.14*env.spec));
      hgrad.addColorStop(1,"rgba(255,255,255,0)");
      ctx.fillStyle = hgrad; ctx.fillRect(sgn*u*0.24, Y(P.deck+0.10), sgn*u*0.30, u*0.34);
      /* concave door sculpt shadow */
      const sculpt = ctx.createLinearGradient(0,Y(P.deck-0.02),0,Y(0.10));
      sculpt.addColorStop(0,"rgba(0,0,0,0)"); sculpt.addColorStop(0.55,"rgba(0,0,0,.20)"); sculpt.addColorStop(1,"rgba(0,0,0,.42)");
      ctx.fillStyle = sculpt; ctx.fillRect(sgn*u*0.28, Y(P.deck+0.02), sgn*u*0.26, u*(P.deck-0.06));
      ctx.restore();
      /* character line converging to the nose */
      ctx.strokeStyle = "rgba(255,255,255," + (0.30*env.spec+0.12) + ")";
      ctx.lineWidth = Math.max(1.1,u*0.009); ctx.lineCap="round";
      ctx.beginPath();
      ctx.moveTo(sgn*u*(P.haunch-0.015), Y(P.deck-0.055));
      ctx.quadraticCurveTo(sgn*u*0.43, Y(P.deck-0.01), sgn*u*(P.noseW+0.055), Y(P.nose-0.105));
      ctx.stroke();
      /* door shut-line + handle + fuel flap + skirt */
      ctx.strokeStyle = "rgba(8,10,14,.5)"; ctx.lineWidth = Math.max(0.9,u*0.006);
      ctx.beginPath();
      ctx.moveTo(sgn*u*0.452, Y(P.deck-0.005));
      ctx.quadraticCurveTo(sgn*u*0.442, Y(0.26), sgn*u*0.448, Y(0.13));
      ctx.stroke();
      ctx.fillStyle = "rgba(10,14,20,.55)";
      rr(ctx, sgn*u*0.455-(sgn<0?u*0.038:0), Y(P.deck-0.045), u*0.038, Math.max(1.6,u*0.012), u*0.006); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.18)";
      ctx.beginPath(); ctx.ellipse(sgn*u*0.478, Y(P.deck-0.10), u*0.016, u*0.024, 0, 0, Math.PI*2); ctx.stroke();
      carPoly(ctx, [[sgn*u*0.50,Y(0.125)],[sgn*u*0.41,Y(0.16)],[sgn*u*0.40,Y(0.095)],[sgn*u*0.50,Y(0.06)]], "rgba(7,10,15,.88)");
      ctx.strokeStyle = "rgba(255,255,255,.16)"; ctx.lineWidth = Math.max(0.8,u*0.005);
      ctx.beginPath(); ctx.moveTo(sgn*u*0.50,Y(0.125)); ctx.lineTo(sgn*u*0.41,Y(0.16)); ctx.stroke();
      if (styleName === "supercar"){ /* side intake with blade */
        ctx.fillStyle = "rgba(4,7,11,.94)";
        carPoly(ctx, [[sgn*u*0.478,Y(0.335)],[sgn*u*0.425,Y(0.325)],[sgn*u*0.432,Y(0.19)],[sgn*u*0.492,Y(0.175)]], ctx.fillStyle);
        ctx.strokeStyle = PS.rim; ctx.lineWidth = Math.max(1,u*0.007);
        ctx.beginPath(); ctx.moveTo(sgn*u*0.478,Y(0.335)); ctx.lineTo(sgn*u*0.425,Y(0.325)); ctx.stroke();
      }
      if (styleName === "police"){
        ctx.fillStyle = "#e8ecf1";
        ctx.font = "800 " + Math.max(6,u*0.042) + "px 'Chakra Petch',sans-serif";
        ctx.textAlign = "center";
        ctx.save(); ctx.translate(sgn*u*0.462, Y(0.27)); ctx.rotate(sgn*0.08);
        ctx.fillText("POLICE", 0, 0); ctx.restore();
      }
      clearcoat(ctx, flankPath, env, u, 0.8);
    }
  }

  /* ---- cabin ---- */
  const topDown = opts.topDown && ["coupe","jdm","muscle"].includes(styleName);
  if (isTruck){
    /* cargo box: corrugated sides, rear doors, hinges, lights rail */
    const boxPath = () => { rr(ctx, -u*0.465, Y(P.roof), u*0.93, u*(P.roof-0.14), u*0.028); };
    const bg3 = ctx.createLinearGradient(-u*0.47,0,u*0.47,0);
    bg3.addColorStop(0, tone(paint,env.amb-0.30,null,0));
    bg3.addColorStop(0.30, tone(paint,env.amb+0.06,env.sky,0.10));
    bg3.addColorStop(0.62, tone(paint,env.amb-0.08,null,0));
    bg3.addColorStop(1, tone(paint,env.amb-0.38,null,0));
    boxPath(); ctx.fillStyle = bg3; ctx.fill();
    if (detail){
      ctx.save(); boxPath(); ctx.clip();
      for (let i=0;i<9;i++){ /* corrugation shading */
        const px = -u*0.44 + i*u*0.11;
        ctx.fillStyle = "rgba(255,255,255,.10)"; ctx.fillRect(px, Y(P.roof), u*0.018, u*(P.roof-0.14));
        ctx.fillStyle = "rgba(0,0,0,.16)"; ctx.fillRect(px+u*0.045, Y(P.roof), u*0.020, u*(P.roof-0.14));
      }
      const topBand = ctx.createLinearGradient(0,Y(P.roof),0,Y(P.roof-0.16));
      topBand.addColorStop(0, rgbaOf(env.sky,0.4)); topBand.addColorStop(1,"rgba(255,255,255,0)");
      ctx.fillStyle = topBand; ctx.fillRect(-u*0.47,Y(P.roof),u*0.94,u*0.16);
      ctx.restore();
      ctx.strokeStyle = "rgba(8,10,14,.55)"; ctx.lineWidth = Math.max(1,u*0.008);
      ctx.beginPath(); ctx.moveTo(0,Y(P.roof-0.01)); ctx.lineTo(0,Y(0.16)); ctx.stroke();
      for (const sgn of [-1,1]) for (const fy of [0.78,0.52,0.26]){
        ctx.fillStyle = "#39424e";
        ctx.fillRect(sgn*u*0.455-u*0.014, Y(fy), u*0.028, u*0.045);
        ctx.fillRect(sgn*u*0.055-u*0.011, Y(fy), u*0.022, u*0.04);
      }
      ctx.fillStyle = env.night ? "rgba(220,232,245,.85)" : "rgba(20,28,40,.75)";
      ctx.font = "800 " + Math.max(7,u*0.066) + "px 'Chakra Petch',sans-serif";
      ctx.textAlign = "center"; ctx.fillText("MERK FREIGHT", 0, Y(0.66));
      /* marker lights */
      for (let i=-2;i<=2;i++){
        ctx.fillStyle = env.night ? "#ffb02e" : "#a86a14";
        if (env.night){ ctx.shadowColor="rgba(255,176,46,.9)"; ctx.shadowBlur=u*0.03; }
        ctx.beginPath(); ctx.arc(i*u*0.17, Y(P.roof-0.035), Math.max(1.4,u*0.011), 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;
      }
      clearcoat(ctx, boxPath, env, u, 0.55);
    }
  } else if (topDown){
    /* open top: windshield, cockpit tub, seats, tonneau */
    glassPanel(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(-u*0.295,Y(P.roof-0.06)); ctx.lineTo(u*0.295,Y(P.roof-0.06));
      ctx.lineTo(u*0.345,Y(P.deck+0.055)); ctx.lineTo(-u*0.345,Y(P.deck+0.055));
      ctx.closePath();
    }, env, u, detail, false);
    ctx.strokeStyle = PS.deep; ctx.lineWidth = Math.max(2,u*0.016);
    ctx.beginPath(); ctx.moveTo(-u*0.30,Y(P.roof-0.055)); ctx.quadraticCurveTo(0,Y(P.roof-0.02),u*0.30,Y(P.roof-0.055)); ctx.stroke();
    const tub = ctx.createLinearGradient(0,Y(P.deck+0.06),0,Y(P.deck-0.04));
    tub.addColorStop(0,"#232c3a"); tub.addColorStop(1,"#0d1219");
    carPoly(ctx, [[-u*0.36,Y(P.deck+0.05)],[u*0.36,Y(P.deck+0.05)],[u*0.40,Y(P.deck-0.035) ],[-u*0.40,Y(P.deck-0.035)]], tub);
    for (const sgn of [-1,1]){
      const seat = ctx.createLinearGradient(0,Y(P.deck+0.14),0,Y(P.deck));
      seat.addColorStop(0,"#3a4658"); seat.addColorStop(1,"#171e29");
      ctx.fillStyle = seat;
      rr(ctx, sgn*u*0.17-u*0.085, Y(P.deck+0.135), u*0.17, u*0.135, u*0.04); ctx.fill();
      ctx.fillStyle = "#46536a";
      rr(ctx, sgn*u*0.17-u*0.055, Y(P.deck+0.19), u*0.11, u*0.06, u*0.025); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sgn*u*0.17-u*0.06,Y(P.deck+0.07)); ctx.lineTo(sgn*u*0.17+u*0.06,Y(P.deck+0.07)); ctx.stroke();
    }
  } else {
    /* side glass (tapered, pillar-framed) */
    for (const sgn of [-1,1]){
      glassPanel(ctx, () => {
        ctx.beginPath();
        ctx.moveTo(sgn*u*P.cabW, Y(P.deck+0.018));
        ctx.quadraticCurveTo(sgn*u*(P.roofW+0.055), Y(P.roof-0.055), sgn*u*(P.roofW+0.018), Y(P.roof-0.028));
        ctx.lineTo(sgn*u*(P.noseW+0.015), Y(P.nose-0.018));
        ctx.quadraticCurveTo(sgn*u*0.415, Y(P.deck+0.03), sgn*u*P.cabW, Y(P.deck+0.018));
        ctx.closePath();
      }, env, u, detail, false);
      if (detail){ /* B-pillar + chrome window surround */
        ctx.strokeStyle = "rgba(8,11,16,.85)"; ctx.lineWidth = Math.max(1.6,u*0.014);
        ctx.beginPath();
        ctx.moveTo(sgn*u*(P.cabW-0.035), Y(P.deck+0.02));
        ctx.lineTo(sgn*u*(P.roofW+0.035), Y(P.roof-0.035));
        ctx.stroke();
        ctx.strokeStyle = "rgba(215,228,242,.4)"; ctx.lineWidth = Math.max(0.8,u*0.005);
        ctx.beginPath();
        ctx.moveTo(sgn*u*P.cabW, Y(P.deck+0.022));
        ctx.quadraticCurveTo(sgn*u*0.415, Y(P.deck+0.035), sgn*u*(P.noseW+0.02), Y(P.nose-0.02));
        ctx.stroke();
      }
    }
    /* rear glass */
    const rearGlassPath = () => {
      ctx.beginPath();
      ctx.moveTo(-u*P.cabW, Y(P.deck+0.012));
      ctx.quadraticCurveTo(-u*(P.roofW+0.06), Y(P.roof-0.045), -u*P.roofW, Y(P.roof-0.012));
      ctx.quadraticCurveTo(0, Y(P.roof+0.012), u*P.roofW, Y(P.roof-0.012));
      ctx.quadraticCurveTo(u*(P.roofW+0.06), Y(P.roof-0.045), u*P.cabW, Y(P.deck+0.012));
      ctx.quadraticCurveTo(0, Y(P.deck-0.012), -u*P.cabW, Y(P.deck+0.012));
      ctx.closePath();
    };
    glassPanel(ctx, rearGlassPath, env, u, detail, true);
    ctx.strokeStyle = "rgba(5,8,12,.8)"; ctx.lineWidth = Math.max(1.2,u*0.009);
    rearGlassPath(); ctx.stroke();
    if (detail){
      /* defroster lines */
      ctx.strokeStyle = "rgba(255,170,110,.16)"; ctx.lineWidth = 1;
      for (let i=1;i<5;i++){
        const t = i/5;
        const gy = lerp(Y(P.deck+0.03), Y(P.roof-0.03), t);
        const gw = lerp(P.cabW, P.roofW+0.02, t)*u*0.92;
        ctx.beginPath(); ctx.moveTo(-gw,gy); ctx.lineTo(gw,gy); ctx.stroke();
      }
      if (opts.rollCage){
        ctx.strokeStyle = "rgba(200,210,224,.6)"; ctx.lineWidth = Math.max(1.6,u*0.013); ctx.lineCap="round";
        ctx.beginPath();
        ctx.moveTo(-u*0.235,Y(P.deck+0.02)); ctx.lineTo(-u*0.20,Y(P.roof-0.04));
        ctx.lineTo(u*0.20,Y(P.roof-0.04)); ctx.lineTo(u*0.235,Y(P.deck+0.02)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-u*0.20,Y(P.roof-0.04)); ctx.lineTo(u*0.235,Y(P.deck+0.02)); ctx.stroke();
      }
      if (dmg > 34){ /* cracked rear glass, denser with damage */
        ctx.strokeStyle = "rgba(230,242,255,.7)"; ctx.lineWidth = 1;
        const cx0 = u*0.125, cy0 = Y(P.deck+0.115);
        const rays = dmg > 60 ? 10 : 7;
        for (let i=0;i<rays;i++){
          const a = i/rays*Math.PI*2 + 0.4;
          ctx.beginPath(); ctx.moveTo(cx0,cy0);
          ctx.lineTo(cx0+Math.cos(a)*u*0.105, cy0+Math.sin(a)*u*0.065); ctx.stroke();
        }
        for (const rr2 of [0.04,0.075]){
          ctx.beginPath(); ctx.ellipse(cx0,cy0,u*rr2,u*rr2*0.62,0,0,Math.PI*2); ctx.stroke();
        }
      }
      /* high-mount brake light in glass top edge */
      if (opts.brake){
        ctx.fillStyle = "#ff2d20"; ctx.shadowColor="rgba(255,45,32,.9)"; ctx.shadowBlur=u*0.05;
        rr(ctx, -u*0.085, Y(P.roof-0.028), u*0.17, u*0.018, u*0.008); ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
    /* roof panel: crown highlight, drip rails, shark fin / sunroof */
    const roofPath = () => {
      ctx.beginPath();
      ctx.moveTo(-u*(P.roofW+0.042), Y(P.roof-0.042));
      ctx.quadraticCurveTo(-u*P.roofW, Y(P.roof+0.018), 0, Y(P.roof+0.026));
      ctx.quadraticCurveTo(u*P.roofW, Y(P.roof+0.018), u*(P.roofW+0.042), Y(P.roof-0.042));
      ctx.quadraticCurveTo(0, Y(P.roof-0.082), -u*(P.roofW+0.042), Y(P.roof-0.042));
      ctx.closePath();
    };
    const rg = ctx.createLinearGradient(-u*(P.roofW+0.04),0,u*(P.roofW+0.04),0);
    if (styleName === "police"){ rg.addColorStop(0,"#0d1219"); rg.addColorStop(0.45,"#2a3442"); rg.addColorStop(1,"#0a0f16"); }
    else { rg.addColorStop(0, PS.low); rg.addColorStop(0.34, PS.hi); rg.addColorStop(0.58, PS.top); rg.addColorStop(1, PS.deep); }
    roofPath(); ctx.fillStyle = rg; ctx.fill();
    if (detail){
      clearcoat(ctx, roofPath, env, u, 1.25);
      if (["coupe","jdm","police"].includes(styleName)){ /* sunroof glass */
        ctx.globalAlpha = 0.62;
        ctx.fillStyle = env.glassMid;
        rr(ctx, -u*0.110, Y(P.roof+0.008), u*0.22, u*0.028, u*0.012); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = rgbaOf(env.sky,0.35);
        ctx.fillRect(-u*0.110, Y(P.roof+0.008), u*0.22, Math.max(1,u*0.006));
      }
      if (styleName !== "pickup"){ /* shark fin */
        ctx.fillStyle = PS.deep;
        carPoly(ctx, [[-u*0.016,Y(P.roof+0.012)],[u*0.016,Y(P.roof+0.012)],[u*0.002,Y(P.roof+0.058)]], PS.deep);
        ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.lineWidth = Math.max(0.8,u*0.005);
        ctx.beginPath(); ctx.moveTo(-u*0.016,Y(P.roof+0.012)); ctx.lineTo(u*0.002,Y(P.roof+0.058)); ctx.stroke();
      }
      if (env.wet) wetDroplets(ctx, u, Y(P.roof+0.02), Y(P.roof-0.05), u*P.roofW*0.9, 16);
    }
    if (styleName === "hatch"){ /* roof-edge spoiler with brake light */
      const sg2 = ctx.createLinearGradient(0,Y(P.roof+0.03),0,Y(P.roof-0.02));
      sg2.addColorStop(0, PS.top); sg2.addColorStop(1, PS.deep);
      ctx.fillStyle = sg2;
      rr(ctx, -u*0.325, Y(P.roof+0.022), u*0.65, u*0.040, u*0.016); ctx.fill();
      if (opts.brake){
        ctx.fillStyle = "#ff2d20"; ctx.shadowColor="rgba(255,45,32,.9)"; ctx.shadowBlur=u*0.05;
        ctx.fillRect(-u*0.14, Y(P.roof-0.002), u*0.28, u*0.014);
        ctx.shadowBlur = 0;
      }
    }
  }
  /* mirrors */
  if (!isTruck){
    for (const sgn of [-1,1]){
      const sig = opts.hazard || (opts.signal && Math.sign(opts.signal) === sgn);
      drawMirror(ctx, sgn*u*(P.cabW+0.085), Y(P.deck+0.115), u, sgn, paint, env, detail, sig);
    }
  }
  /* police / emergency light bar */
  if (styleName === "police" || opts.beacons){
    const flash = Math.floor((typeof S!=="undefined"?S.time:0)*7)%2===0;
    ctx.fillStyle = "#0d1219";
    rr(ctx, -u*0.29, Y(P.roof+0.082), u*0.58, u*0.052, u*0.02); ctx.fill();
    for (const sgn of [-1,1]){
      const on = sgn<0 ? flash : !flash;
      ctx.fillStyle = sgn<0 ? (on?"#ff2d20":"#5c1610") : (on?"#2d9bff":"#123a5c");
      if (on){ ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = u*0.10; }
      rr(ctx, sgn*u*0.145-u*0.125, Y(P.roof+0.076), u*0.25, u*0.040, u*0.014); ctx.fill();
      ctx.shadowBlur = 0;
      if (detail){
        ctx.fillStyle = "rgba(255,255,255,.35)";
        ctx.fillRect(sgn*u*0.145-u*0.125, Y(P.roof+0.076), u*0.25, Math.max(1,u*0.007));
      }
    }
  }

  /* ---- rear fascia: decklid surface, vertical face, valance ---- */
  if (!isTruck){
    const fasciaPath = () => {
      ctx.beginPath();
      ctx.moveTo(-u*P.haunch, Y(0.085));
      ctx.quadraticCurveTo(-u*(P.haunch+0.02), Y(P.deck-0.07), -u*(P.haunch-0.045), Y(P.deck-0.005));
      ctx.quadraticCurveTo(0, Y(P.deck+0.028), u*(P.haunch-0.045), Y(P.deck-0.005));
      ctx.quadraticCurveTo(u*(P.haunch+0.02), Y(P.deck-0.07), u*P.haunch, Y(0.085));
      ctx.quadraticCurveTo(0, Y(0.038), -u*P.haunch, Y(0.085));
      ctx.closePath();
    };
    const fgrad = ctx.createLinearGradient(0,Y(P.deck+0.02),0,Y(0.04));
    fgrad.addColorStop(0, PS.top);
    fgrad.addColorStop(0.30, PS.mid);
    fgrad.addColorStop(0.68, PS.low);
    fgrad.addColorStop(1, PS.deep);
    fasciaPath(); ctx.fillStyle = fgrad; ctx.fill();
    if (detail){
      ctx.save(); fasciaPath(); ctx.clip();
      /* horizontal decklid catching sky, then a crisp shoulder crease */
      const deckBand = ctx.createLinearGradient(0,Y(P.deck+0.025),0,Y(P.deck-0.075));
      deckBand.addColorStop(0, rgbaOf(env.sky, env.night?0.22:0.42));
      deckBand.addColorStop(0.75, rgbaOf(env.sky,0.06));
      deckBand.addColorStop(1,"rgba(0,0,0,.18)");
      ctx.fillStyle = deckBand; ctx.fillRect(-u*0.54,Y(P.deck+0.03),u*1.08,u*0.11);
      /* concave lower fascia shadow + bumper crown highlight */
      const lowBand = ctx.createLinearGradient(0,Y(0.24),0,Y(0.03));
      lowBand.addColorStop(0,"rgba(0,0,0,0)"); lowBand.addColorStop(0.55,"rgba(0,0,0,.16)"); lowBand.addColorStop(1,"rgba(0,0,0,.45)");
      ctx.fillStyle = lowBand; ctx.fillRect(-u*0.54,Y(0.03),u*1.08,Y(0.24)-Y(0.03));
      ctx.restore();
      ctx.strokeStyle = "rgba(255,255,255," + (0.38*env.spec+0.14) + ")";
      ctx.lineWidth = Math.max(1.2,u*0.010); ctx.lineCap="round";
      ctx.beginPath();
      ctx.moveTo(-u*(P.haunch-0.03), Y(P.deck-0.055));
      ctx.quadraticCurveTo(0, Y(P.deck-0.018), u*(P.haunch-0.03), Y(P.deck-0.055));
      ctx.stroke();
      /* panel gaps: decklid shut-line, bumper split, plate recess */
      ctx.strokeStyle = "rgba(8,10,14,.55)"; ctx.lineWidth = Math.max(0.9,u*0.0065);
      ctx.beginPath();
      ctx.moveTo(-u*0.425,Y(P.deck-0.012));
      ctx.quadraticCurveTo(0,Y(P.deck+0.020),u*0.425,Y(P.deck-0.012)); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-u*(P.haunch-0.012),Y(0.175));
      ctx.quadraticCurveTo(0,Y(0.148),u*(P.haunch-0.012),Y(0.175)); ctx.stroke();
      if (styleName === "pickup"){ /* tailgate outline + handle + bed rail caps */
        ctx.strokeStyle = "rgba(8,10,14,.5)";
        rr(ctx, -u*0.415, Y(P.deck-0.025), u*0.83, u*(P.deck-0.185), u*0.02); ctx.stroke();
        ctx.fillStyle = "rgba(8,11,16,.75)";
        rr(ctx, -u*0.07, Y(P.deck-0.062), u*0.14, u*0.030, u*0.012); ctx.fill();
        ctx.fillStyle = "rgba(10,14,20,.85)";
        ctx.fillRect(-u*0.46, Y(P.deck+0.012), u*0.92, u*0.022);
      }
      clearcoat(ctx, fasciaPath, env, u, 0.95);
      if (env.wet) wetDroplets(ctx, u, Y(P.deck), Y(P.deck-0.07), u*0.40, 18);
    }
    /* spoiler: thin airfoil on swan-neck uprights, or ducktail */
    const spoilerBent = dmg > 52;
    if (opts.spoiler && styleName !== "pickup"){
      const wy = Y(P.deck+0.088);
      ctx.fillStyle = "#0b0f16";
      for (const sgn of [-1,1]){
        carPoly(ctx, [[sgn*u*0.285,wy+u*0.018],[sgn*u*0.33,wy+u*0.018],
                      [sgn*u*0.315,Y(P.deck-0.012)],[sgn*u*0.275,Y(P.deck-0.012)]], "#0b0f16");
        ctx.strokeStyle = "rgba(255,255,255,.20)"; ctx.lineWidth = Math.max(0.8,u*0.005);
        ctx.beginPath(); ctx.moveTo(sgn*u*0.285,wy+u*0.018); ctx.lineTo(sgn*u*0.275,Y(P.deck-0.012)); ctx.stroke();
      }
      ctx.save();
      if (spoilerBent){ ctx.translate(u*0.18,wy); ctx.rotate(0.045); ctx.translate(-u*0.18,-wy); }
      const wing = ctx.createLinearGradient(0,wy-u*0.028,0,wy+u*0.030);
      wing.addColorStop(0,"#39465c"); wing.addColorStop(0.38,"#141b26"); wing.addColorStop(1,"#05080d");
      ctx.fillStyle = wing;
      ctx.beginPath();
      ctx.moveTo(-u*0.455, wy+u*0.004);
      ctx.quadraticCurveTo(0, wy-u*0.026, u*0.455, wy+u*0.004);
      ctx.lineTo(u*0.455, wy+u*0.022);
      ctx.quadraticCurveTo(0, wy-u*0.004, -u*0.455, wy+u*0.022);
      ctx.closePath(); ctx.fill();
      /* carbon weave hint + leading-edge highlight */
      if (detail){
        ctx.strokeStyle = "rgba(255,255,255,.30)"; ctx.lineWidth = Math.max(1,u*0.007);
        ctx.beginPath();
        ctx.moveTo(-u*0.475,wy+u*0.004);
        ctx.quadraticCurveTo(0,wy-u*0.032,u*0.475,wy+u*0.004); ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,.07)"; ctx.lineWidth = 1;
        for (let i=0;i<12;i++){
          const px = -u*0.44 + i*u*0.08;
          ctx.beginPath(); ctx.moveTo(px,wy-u*0.012); ctx.lineTo(px+u*0.03,wy+u*0.020); ctx.stroke();
        }
      }
      for (const sgn of [-1,1]){ /* endplates */
        const eg2 = ctx.createLinearGradient(0,wy-u*0.04,0,wy+u*0.05);
        eg2.addColorStop(0,"#232d3d"); eg2.addColorStop(1,"#070b11");
        ctx.fillStyle = eg2;
        rr(ctx, sgn*u*0.475-u*0.011, wy-u*0.038, u*0.022, u*0.092, u*0.008); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.lineWidth = Math.max(0.8,u*0.004);
        rr(ctx, sgn*u*0.475-u*0.011, wy-u*0.038, u*0.022, u*0.092, u*0.008); ctx.stroke();
      }
      ctx.restore();
    } else if (detail && styleName !== "pickup"){
      /* integrated ducktail lip */
      const dg2 = ctx.createLinearGradient(0,Y(P.deck+0.03),0,Y(P.deck-0.03));
      dg2.addColorStop(0, PS.hi); dg2.addColorStop(1, PS.low);
      ctx.fillStyle = dg2;
      ctx.beginPath();
      ctx.moveTo(-u*0.395,Y(P.deck+0.002));
      ctx.quadraticCurveTo(0,Y(P.deck+0.040),u*0.395,Y(P.deck+0.002));
      ctx.lineTo(u*0.395,Y(P.deck-0.024));
      ctx.quadraticCurveTo(0,Y(P.deck+0.010),-u*0.395,Y(P.deck-0.024));
      ctx.closePath(); ctx.fill();
    }
    /* taillights + full-width light bar on modern bodies */
    const tall = styleName === "pickup";
    for (const sgn of [-1,1]){
      const tw = tall ? u*0.082 : u*0.265;
      const th = tall ? u*0.185 : u*0.054;
      const tx = tall ? sgn*u*0.435 : sgn*u*0.332;
      const ty = tall ? Y(P.deck-0.135) : Y(P.deck-0.082);
      drawTaillight(ctx, tx, ty, tw, th, sgn, opts, env, u, detail);
    }
    if (["jdm","supercar","coupe","hatch"].includes(styleName) && !(dmg>72)){
      const by = Y(P.deck-0.082);
      ctx.fillStyle = opts.brake ? "#ff3524" : (env.night ? "#c41a10" : "#7d100b");
      if (opts.brake || env.night){ ctx.shadowColor="rgba(255,45,32,.85)"; ctx.shadowBlur=u*(opts.brake?0.06:0.035); }
      rr(ctx, -u*0.205, by-u*0.009, u*0.41, u*0.018, u*0.008); ctx.fill();
      ctx.shadowBlur = 0;
      if (detail){
        ctx.fillStyle = "rgba(255,220,210,.75)";
        ctx.fillRect(-u*0.205, by-u*0.009, u*0.41, Math.max(1,u*0.005));
      }
    }
    /* badge + model script */
    if (detail){
      const bg4 = ctx.createRadialGradient(-u*0.008,Y(P.deck-0.045)-u*0.006,1,0,Y(P.deck-0.045),u*0.035);
      bg4.addColorStop(0,"#f2f6fb"); bg4.addColorStop(0.6,"#9aa7b8"); bg4.addColorStop(1,"#39465c");
      ctx.fillStyle = bg4;
      ctx.beginPath(); ctx.ellipse(0,Y(P.deck-0.042),u*0.031,u*0.018,0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = "rgba(20,28,40,.8)";
      ctx.font = "800 " + Math.max(5,u*0.020) + "px 'Chakra Petch',sans-serif";
      ctx.textAlign = "center"; ctx.fillText("M", 0, Y(P.deck-0.042)+u*0.008);
    }
    /* plate in a recessed, lit housing */
    if (w > 44){
      const py = Y(0.265), pw = u*0.215, ph = u*0.108;
      ctx.fillStyle = "rgba(6,9,13,.72)";
      rr(ctx, -pw/2-u*0.014, py-u*0.016, pw+u*0.028, ph+u*0.030, u*0.018); ctx.fill();
      const pg = ctx.createLinearGradient(0,py,0,py+ph);
      pg.addColorStop(0, env.night ? "#cfd8e2" : "#f4f7fa");
      pg.addColorStop(1, env.night ? "#8d99a8" : "#c9d2dc");
      ctx.fillStyle = pg;
      rr(ctx, -pw/2, py, pw, ph, u*0.013); ctx.fill();
      ctx.strokeStyle = "rgba(20,30,45,.55)"; ctx.lineWidth = 1;
      rr(ctx, -pw/2, py, pw, ph, u*0.013); ctx.stroke();
      ctx.fillStyle = "#2563eb"; ctx.fillRect(-pw/2, py, pw*0.11, ph);
      ctx.fillStyle = "#1c2735";
      ctx.font = "700 " + Math.max(6,u*0.054) + "px 'IBM Plex Mono',monospace";
      ctx.textAlign = "center";
      ctx.fillText(opts.plate || "MERK-1", pw*0.05, py+ph*0.70);
      if (env.night && detail){ /* plate lamps */
        ctx.fillStyle = "rgba(255,244,200,.9)";
        ctx.shadowColor="rgba(255,240,190,.9)"; ctx.shadowBlur=u*0.03;
        ctx.fillRect(-u*0.05, py-u*0.012, u*0.10, Math.max(1.4,u*0.008));
        ctx.shadowBlur = 0;
      }
    }
    /* lower valance + diffuser + reflectors */
    const valPath = () => {
      ctx.beginPath();
      ctx.moveTo(-u*0.475,Y(0.165)); ctx.lineTo(u*0.475,Y(0.165));
      ctx.quadraticCurveTo(u*0.505,Y(0.07),u*0.425,Y(0.042));
      ctx.lineTo(-u*0.425,Y(0.042));
      ctx.quadraticCurveTo(-u*0.505,Y(0.07),-u*0.475,Y(0.165));
      ctx.closePath();
    };
    const vg = ctx.createLinearGradient(0,Y(0.165),0,Y(0.04));
    vg.addColorStop(0,"#1c232e"); vg.addColorStop(0.4,"#0b0f16"); vg.addColorStop(1,"#04060a");
    valPath(); ctx.fillStyle = vg; ctx.fill();
    if (detail){
      ctx.strokeStyle = "rgba(255,255,255,.20)"; ctx.lineWidth = Math.max(1,u*0.007);
      ctx.beginPath(); ctx.moveTo(-u*0.475,Y(0.165)); ctx.lineTo(u*0.475,Y(0.165)); ctx.stroke();
      /* diffuser fins */
      for (let i=-3;i<=3;i++){
        if (Math.abs(i) === 3 && styleName !== "supercar") continue;
        const fx = i*u*0.082;
        const fg2 = ctx.createLinearGradient(fx,Y(0.15),fx,Y(0.05));
        fg2.addColorStop(0,"#2c3644"); fg2.addColorStop(1,"#05080d");
        ctx.fillStyle = fg2;
        carPoly(ctx, [[fx-u*0.011,Y(0.148)],[fx+u*0.011,Y(0.148)],[fx+u*0.017,Y(0.052)],[fx-u*0.017,Y(0.052)]], fg2);
        ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = Math.max(0.7,u*0.004);
        ctx.beginPath(); ctx.moveTo(fx-u*0.011,Y(0.148)); ctx.lineTo(fx-u*0.017,Y(0.052)); ctx.stroke();
      }
      for (const sgn of [-1,1]){ /* reflectors */
        ctx.fillStyle = env.night ? "#c41a10" : "#7d100b";
        rr(ctx, sgn*u*0.43-u*0.038, Y(0.192), u*0.076, u*0.020, u*0.008); ctx.fill();
      }
      /* parking sensors */
      ctx.fillStyle = "rgba(0,0,0,.5)";
      for (const fx of [-0.36,-0.14,0.14,0.36]){
        ctx.beginPath(); ctx.arc(u*fx, Y(0.205), Math.max(1,u*0.007), 0, Math.PI*2); ctx.fill();
      }
    }
    drawExhausts(ctx, u, Y, styleName, detail, env);
  } else {
    /* truck rear: underrun bar, mudflaps, lamp clusters, plate */
    ctx.fillStyle = "#11161e";
    ctx.fillRect(-u*0.47, Y(0.16), u*0.94, u*0.075);
    ctx.fillStyle = "#eab308";
    for (let i=0;i<6;i++) if (i%2===0) ctx.fillRect(-u*0.47+i*u*0.157, Y(0.16), u*0.078, u*0.075);
    for (const sgn of [-1,1])
      drawTaillight(ctx, sgn*u*0.40, Y(0.235), u*0.10, u*0.075, sgn, opts, env, u, detail);
    if (w > 44){
      ctx.fillStyle = "#eef2f6";
      rr(ctx, -u*0.10, Y(0.30), u*0.20, u*0.095, u*0.012); ctx.fill();
      ctx.fillStyle = "#1c2735";
      ctx.font = "700 " + Math.max(6,u*0.05) + "px 'IBM Plex Mono',monospace";
      ctx.textAlign = "center"; ctx.fillText(opts.plate || "MERK-1", 0, Y(0.30)+u*0.066);
    }
    drawExhausts(ctx, u, Y, styleName, detail, env);
  }
  /* ---- rear wheels + arches over the fascia edges ---- */
  for (const sgn of [-1,1]){
    const wx = sgn*u*0.435;
    const wy = -u*P.wheel - lift + (styleName==="monster" ? u*0.03 : 0);
    const archRx = u*(styleName==="monster" ? 0.135 : 0.104);
    const archRy = u*(P.wheel+0.038);
    /* arch cavity with inner shadow gradient */
    const ag = ctx.createRadialGradient(wx,wy-archRy*0.4,1,wx,wy,archRy*1.15);
    ag.addColorStop(0,"#05070a"); ag.addColorStop(0.8,"#030406"); ag.addColorStop(1,"rgba(3,4,6,0)");
    ctx.fillStyle = ag;
    ctx.beginPath(); ctx.ellipse(wx,wy,archRx,archRy,0,Math.PI,Math.PI*2); ctx.fill();
    ctx.fillRect(wx-archRx, wy-1, archRx*2, u*0.03);
    const camber = dmg > 62 && sgn > 0 ? 0.10 : 0; /* bent suspension when wrecked */
    drawWheelRear(ctx, wx, wy, u*(styleName==="monster"?0.118:0.082), u*P.wheel, spin, camber, wheelStyle, detail, speed);
    if (detail){
      /* arch lip: paint highlight on top, shadow at the ends */
      ctx.strokeStyle = "rgba(255,255,255," + (0.34*env.spec+0.10) + ")";
      ctx.lineWidth = Math.max(1.2,u*0.011); ctx.lineCap="round";
      ctx.beginPath(); ctx.ellipse(wx,wy,archRx,archRy,0,Math.PI*1.08,Math.PI*1.92); ctx.stroke();
      ctx.strokeStyle = "rgba(0,0,0,.45)"; ctx.lineWidth = Math.max(1,u*0.008);
      ctx.beginPath(); ctx.ellipse(wx,wy,archRx*1.01,archRy*1.01,0,Math.PI*0.96,Math.PI*1.10); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(wx,wy,archRx*1.01,archRy*1.01,0,Math.PI*1.90,Math.PI*2.04); ctx.stroke();
    }
    if (styleName === "truck" || styleName === "pickup"){
      ctx.fillStyle = "#0a0d12";
      rr(ctx, wx-u*0.058, wy+u*P.wheel*0.42, u*0.116, u*0.13, u*0.012); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.14)";
      ctx.font = "800 " + Math.max(5,u*0.026) + "px 'Chakra Petch',sans-serif";
      ctx.textAlign = "center"; ctx.fillText("MERK", wx, wy+u*P.wheel*0.42+u*0.055);
    }
  }
  /* dirt low on the body + damage on top of everything */
  if ((opts.dirt||0) > 0.12){
    const dirtG = ctx.createLinearGradient(0,Y(0.26),0,Y(0.02));
    dirtG.addColorStop(0,"rgba(92,70,48,0)");
    dirtG.addColorStop(1,"rgba(92,70,48," + clamp(opts.dirt*0.5,0,0.5) + ")");
    ctx.fillStyle = dirtG; ctx.fillRect(-u*0.52,Y(0.02),u*1.04,Y(0.26)-Y(0.02));
  }
  drawDamageMarks(ctx, u, Y, dmg, detail);
  /* final rim light down both outer edges (separates car from bg) */
  if (detail){
    ctx.strokeStyle = rgbaOf(env.sun, env.night ? 0.5 : 0.34);
    ctx.lineWidth = Math.max(1.1,u*0.008); ctx.lineCap="round";
    for (const sgn of [-1,1]){
      ctx.beginPath();
      ctx.moveTo(sgn*u*(P.haunch+0.012), Y(0.14));
      ctx.quadraticCurveTo(sgn*u*(P.haunch+0.02), Y(P.deck-0.06), sgn*u*(P.haunch-0.04), Y(P.deck+0.004));
      ctx.stroke();
    }
  }
  ctx.restore();
}

/* ================================================================
   Side profile — photo / garage / meet. Real length:height, wheelbase
   58% of length, haunch over rear wheel, sculpted door, glasshouse.
   ================================================================ */
function drawCarSide(ctx, x, y, len, color, opts){
  opts = opts || {};
  const styleName = opts.style || "coupe";
  const env = carEnv(opts);
  const detail = len > 170;
  const L = len;
  const hFrac = { truck:0.42, monster:0.40, pickup:0.345, hatch:0.345, police:0.315,
                  muscle:0.305, lowrider:0.29, coupe:0.30, jdm:0.295, supercar:0.265 }[styleName] || 0.30;
  const H = L * hFrac;
  const paint = styleName === "police" ? "#e8ecf1" : color;
  const PS = paintSet(paint, env);
  const wheelR = L * (styleName === "monster" ? 0.132 : styleName === "truck" ? 0.082 : 0.0735);
  const ride = L * (styleName === "monster" ? 0.105 : styleName === "lowrider" ? 0.016 : styleName === "truck" ? 0.05 : 0.038);
  const fx = x + L*0.305, rx = x - L*0.305, wy = y - wheelR;
  const speed = opts.speed || 0;
  ctx.save();
  if (opts.flip){ ctx.translate(x*2,0); ctx.scale(-1,1); }
  /* ground shadow + wet reflection */
  if (env.wet || env.night){
    const rg = ctx.createLinearGradient(0,y,0,y+L*0.09);
    rg.addColorStop(0, rgbaOf(paint, env.wet?0.26:0.12)); rg.addColorStop(1,"rgba(0,0,0,0)");
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.ellipse(x,y+L*0.028,L*0.50,L*0.045,0,0,Math.PI); ctx.fill();
    ctx.fillStyle = "rgba(255,45,32," + (opts.brake?0.4:0.2) + ")";
    ctx.fillRect(x-L*0.515, y+2, L*0.03, L*0.07);
  }
  const sh = ctx.createRadialGradient(x,y+2,2,x,y+2,L*0.54);
  sh.addColorStop(0,"rgba(0,0,0,.58)"); sh.addColorStop(0.75,"rgba(0,0,0,.32)"); sh.addColorStop(1,"rgba(0,0,0,0)");
  ctx.fillStyle = sh;
  ctx.beginPath(); ctx.ellipse(x,y+3,L*0.535,L*0.034,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,.5)";
  for (const wx of [rx,fx]){ ctx.beginPath(); ctx.ellipse(wx,y+1,wheelR*1.05,L*0.012,0,0,Math.PI*2); ctx.fill(); }
  if (opts.underglow){
    ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = opts.underglow;
    ctx.beginPath(); ctx.ellipse(x,y+2,L*0.47,L*0.04,0,0,Math.PI*2); ctx.fill(); ctx.restore();
  }
  const by = f => y - ride - f*H; /* body height fraction */
  /* silhouette per body */
  const bodyPath = () => {
    ctx.beginPath();
    if (styleName === "truck"){
      ctx.moveTo(x-L*0.50, by(0.05)); ctx.lineTo(x-L*0.50, by(0.985));
      ctx.quadraticCurveTo(x-L*0.50, by(1.0), x-L*0.47, by(1.0));
      ctx.lineTo(x+L*0.14, by(1.0));
      ctx.quadraticCurveTo(x+L*0.19, by(1.0), x+L*0.205, by(0.80));
      ctx.lineTo(x+L*0.30, by(0.66));           /* cab windshield slope */
      ctx.quadraticCurveTo(x+L*0.44, by(0.60), x+L*0.495, by(0.46));
      ctx.quadraticCurveTo(x+L*0.515, by(0.30), x+L*0.505, by(0.12));
      ctx.lineTo(x+L*0.50, by(0.05));
    } else if (styleName === "pickup"){
      ctx.moveTo(x-L*0.50, by(0.10));
      ctx.quadraticCurveTo(x-L*0.515, by(0.42), x-L*0.50, by(0.60));
      ctx.lineTo(x-L*0.11, by(0.60));           /* bed rail */
      ctx.quadraticCurveTo(x-L*0.075, by(0.60), x-L*0.065, by(0.97));
      ctx.quadraticCurveTo(x+L*0.05, by(1.03), x+L*0.155, by(0.97));
      ctx.quadraticCurveTo(x+L*0.27, by(0.72), x+L*0.40, by(0.62)); /* windshield + hood */
      ctx.quadraticCurveTo(x+L*0.505, by(0.56), x+L*0.515, by(0.36));
      ctx.quadraticCurveTo(x+L*0.51, by(0.12), x+L*0.46, by(0.08));
      ctx.lineTo(x-L*0.45, by(0.08));
      ctx.quadraticCurveTo(x-L*0.50, by(0.08), x-L*0.50, by(0.10));
    } else {
      const cabBack = styleName === "hatch" ? -0.345 : styleName === "supercar" ? -0.115 : styleName === "muscle" ? -0.225 : -0.20;
      const cabFront = styleName === "muscle" ? 0.085 : styleName === "supercar" ? 0.14 : 0.125;
      const deckF = styleName === "hatch" ? 0.66 : 0.60;
      const noseF = styleName === "supercar" ? 0.50 : styleName === "muscle" ? 0.60 : 0.565;
      ctx.moveTo(x-L*0.50, by(0.20));
      ctx.quadraticCurveTo(x-L*0.52, by(0.46), x-L*0.465, by(deckF-0.02));   /* rear bumper to deck */
      ctx.quadraticCurveTo(x+L*(cabBack-0.06), by(deckF+0.03), x+L*cabBack, by(0.90)); /* rear glass slope */
      ctx.quadraticCurveTo(x+L*(cabBack+0.09), by(1.015), x+L*0.0, by(1.02));        /* roof crown */
      ctx.quadraticCurveTo(x+L*cabFront, by(1.0), x+L*(cabFront+0.075), by(0.80));   /* windshield */
      ctx.quadraticCurveTo(x+L*0.31, by(noseF+0.05), x+L*0.445, by(noseF));          /* long hood */
      ctx.quadraticCurveTo(x+L*0.52, by(noseF-0.06), x+L*0.515, by(0.32));           /* nose */
      ctx.quadraticCurveTo(x+L*0.51, by(0.12), x+L*0.45, by(0.075));
      ctx.lineTo(x-L*0.44, by(0.075));
      ctx.quadraticCurveTo(x-L*0.505, by(0.09), x-L*0.50, by(0.20));
    }
    ctx.closePath();
  };
  const bg = ctx.createLinearGradient(0,by(1.02),0,y);
  bg.addColorStop(0, PS.hi); bg.addColorStop(0.30, PS.top);
  bg.addColorStop(0.55, PS.mid); bg.addColorStop(0.82, PS.low); bg.addColorStop(1, PS.deep);
  bodyPath(); ctx.fillStyle = bg; ctx.fill();
  if (detail){
    ctx.save(); bodyPath(); ctx.clip();
    /* haunch specular over rear wheel + front fender crown */
    for (const [hx2,hf,hr] of [[rx,0.60,0.20],[fx,0.56,0.15]]){
      const hg2 = ctx.createRadialGradient(hx2,by(hf),1,hx2,by(hf),L*hr);
      hg2.addColorStop(0, rgbaOf(env.sun,0.34*env.spec));
      hg2.addColorStop(0.55, rgbaOf(env.sky,0.15*env.spec));
      hg2.addColorStop(1,"rgba(255,255,255,0)");
      ctx.fillStyle = hg2; ctx.fillRect(hx2-L*hr,by(hf)-L*hr,L*hr*2,L*hr*2);
    }
    /* concave door sculpt + rocker shadow */
    const sculpt = ctx.createLinearGradient(0,by(0.58),0,by(0.05));
    sculpt.addColorStop(0,"rgba(0,0,0,0)"); sculpt.addColorStop(0.5,"rgba(0,0,0,.17)"); sculpt.addColorStop(1,"rgba(0,0,0,.44)");
    ctx.fillStyle = sculpt; ctx.fillRect(x-L*0.22,by(0.58),L*0.48,H*0.55);
    /* sky reflection band along the shoulder */
    const band = ctx.createLinearGradient(0,by(0.72),0,by(0.48));
    band.addColorStop(0,"rgba(255,255,255,0)");
    band.addColorStop(0.5, rgbaOf(env.sky,0.20*env.spec));
    band.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle = band; ctx.fillRect(x-L*0.52,by(0.72),L*1.04,H*0.26);
    ctx.restore();
    clearcoat(ctx, bodyPath, env, L*0.62, 0.9);
  }
  /* glasshouse */
  if (styleName !== "truck"){
    const glassPath = () => {
      ctx.beginPath();
      if (styleName === "pickup"){
        ctx.moveTo(x-L*0.035,by(0.64)); ctx.lineTo(x-L*0.025,by(0.93));
        ctx.quadraticCurveTo(x+L*0.06,by(0.97),x+L*0.14,by(0.93));
        ctx.quadraticCurveTo(x+L*0.225,by(0.74),x+L*0.26,by(0.64));
      } else if (opts.topDown){
        ctx.moveTo(x+L*0.10,by(0.64)); ctx.lineTo(x+L*0.20,by(0.93)); ctx.lineTo(x+L*0.27,by(0.64));
      } else {
        const cb = styleName === "hatch" ? -0.305 : styleName === "supercar" ? -0.075 : -0.165;
        const cf = styleName === "muscle" ? 0.20 : 0.235;
        ctx.moveTo(x+L*cb,by(0.63));
        ctx.quadraticCurveTo(x+L*(cb+0.075),by(0.93),x+L*0.0,by(0.955));
        ctx.quadraticCurveTo(x+L*0.13,by(0.93),x+L*cf,by(0.63));
      }
      ctx.closePath();
    };
    /* glassPanel expects rear-view coords; do side glass inline */
    glassPath();
    const gg = ctx.createLinearGradient(x-L*0.2,by(0.98),x+L*0.25,by(0.60));
    gg.addColorStop(0, env.glassTop); gg.addColorStop(0.38, env.glassMid);
    gg.addColorStop(0.72,"#0a121e"); gg.addColorStop(1, env.night?"#0d1828":"#182c42");
    ctx.fillStyle = gg; ctx.fill();
    if (detail){
      ctx.save(); glassPath(); ctx.clip();
      const band = ctx.createLinearGradient(0,by(0.98),0,by(0.72));
      band.addColorStop(0, rgbaOf(env.sky, env.night?0.32:0.52)); band.addColorStop(1,"rgba(255,255,255,0)");
      ctx.fillStyle = band; ctx.fillRect(x-L*0.4,by(1.0),L*0.8,H*0.3);
      ctx.fillStyle = "rgba(6,10,16,.5)"; /* seat + headrest */
      rr(ctx, x-L*0.075, by(0.86), L*0.085, H*0.24, L*0.02); ctx.fill();
      rr(ctx, x-L*0.058, by(0.93), L*0.055, H*0.10, L*0.015); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255," + (env.night?0.10:0.17) + ")";
      carPoly(ctx, [[x-L*0.16,by(0.98)],[x-L*0.05,by(0.98)],[x-L*0.20,by(0.60)],[x-L*0.28,by(0.60)]], ctx.fillStyle);
      if (env.wet) wetDroplets(ctx, L*0.5, by(0.95), by(0.66), L*0.16, 14);
      ctx.restore();
      /* pillars + chrome surround */
      ctx.strokeStyle = "rgba(8,11,16,.88)"; ctx.lineWidth = Math.max(1.5,L*0.0055); ctx.lineCap="round";
      ctx.beginPath(); ctx.moveTo(x+L*0.035,by(0.63)); ctx.lineTo(x+L*0.035,by(0.95)); ctx.stroke();
      ctx.strokeStyle = "rgba(215,228,242,.45)"; ctx.lineWidth = Math.max(1,L*0.0035);
      glassPath(); ctx.stroke();
    }
  } else {
    /* truck cab glass + box lettering + corrugation */
    const cg = ctx.createLinearGradient(0,by(0.92),0,by(0.64));
    cg.addColorStop(0, env.glassTop); cg.addColorStop(1, env.glassMid);
    ctx.fillStyle = cg;
    carPoly(ctx, [[x+L*0.215,by(0.88)],[x+L*0.285,by(0.66)],[x+L*0.375,by(0.64)],[x+L*0.30,by(0.88)]], cg);
    if (detail){
      ctx.strokeStyle = "rgba(0,0,0,.18)"; ctx.lineWidth = Math.max(1,L*0.004);
      for (let i=0;i<6;i++){
        const px = x-L*0.45+i*L*0.105;
        ctx.beginPath(); ctx.moveTo(px,by(0.97)); ctx.lineTo(px,by(0.10)); ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,.10)";
        ctx.beginPath(); ctx.moveTo(px+L*0.02,by(0.97)); ctx.lineTo(px+L*0.02,by(0.10)); ctx.stroke();
        ctx.strokeStyle = "rgba(0,0,0,.18)";
      }
      ctx.fillStyle = env.night ? "rgba(220,232,245,.85)" : "rgba(20,28,40,.72)";
      ctx.font = "800 " + Math.max(8,L*0.042) + "px 'Chakra Petch',sans-serif";
      ctx.textAlign = "center"; ctx.fillText("MERK FREIGHT", x-L*0.17, by(0.60));
    }
  }
  if (detail){
    /* character line, door shut-lines, handles, skirt, intake, flap */
    ctx.strokeStyle = "rgba(255,255,255," + (0.32*env.spec+0.12) + ")";
    ctx.lineWidth = Math.max(1.1,L*0.0045); ctx.lineCap="round";
    ctx.beginPath();
    ctx.moveTo(x-L*0.485,by(0.52));
    ctx.quadraticCurveTo(x-L*0.05,by(0.455),x+L*0.485,by(0.42));
    ctx.stroke();
    ctx.strokeStyle = "rgba(8,10,14,.48)"; ctx.lineWidth = Math.max(0.9,L*0.0032);
    for (const dx of [-0.145,0.175]){
      ctx.beginPath();
      ctx.moveTo(x+L*dx,by(0.62));
      ctx.quadraticCurveTo(x+L*(dx+0.008),by(0.36),x+L*dx,by(0.13));
      ctx.stroke();
    }
    /* hood + fender shut-lines */
    ctx.beginPath();
    ctx.moveTo(x+L*0.20,by(0.62));
    ctx.quadraticCurveTo(x+L*0.33,by(0.585),x+L*0.46,by(0.545));
    ctx.stroke();
    ctx.fillStyle = "rgba(10,14,20,.55)";
    rr(ctx, x+L*0.105, by(0.565), L*0.042, Math.max(2,L*0.009), L*0.004); ctx.fill();
    rr(ctx, x-L*0.205, by(0.565), L*0.042, Math.max(2,L*0.009), L*0.004); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.16)";
    ctx.beginPath(); ctx.arc(x-L*0.40,by(0.50),L*0.016,0,Math.PI*2); ctx.stroke();
    /* carbon side skirt with highlight edge */
    const skg = ctx.createLinearGradient(0,by(0.13),0,by(0.04));
    skg.addColorStop(0,"#232c38"); skg.addColorStop(1,"#05080d");
    ctx.fillStyle = skg;
    rr(ctx, x-L*0.205, by(0.105), L*0.41, H*0.058, L*0.010); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.lineWidth = Math.max(0.8,L*0.003);
    ctx.beginPath(); ctx.moveTo(x-L*0.20,by(0.125)); ctx.lineTo(x+L*0.20,by(0.125)); ctx.stroke();
    if (styleName === "supercar"){
      ctx.fillStyle = "rgba(4,7,11,.94)";
      carPoly(ctx, [[x-L*0.20,by(0.52)],[x-L*0.115,by(0.50)],[x-L*0.125,by(0.24)],[x-L*0.215,by(0.22)]], ctx.fillStyle);
      ctx.strokeStyle = PS.rim; ctx.lineWidth = Math.max(1,L*0.004);
      ctx.beginPath(); ctx.moveTo(x-L*0.20,by(0.52)); ctx.lineTo(x-L*0.115,by(0.50)); ctx.stroke();
    }
    if (styleName === "pickup"){ /* bed side panel + rail cap */
      ctx.strokeStyle = "rgba(8,10,14,.4)";
      rr(ctx, x-L*0.475, by(0.575), L*0.345, H*0.40, L*0.012); ctx.stroke();
      ctx.fillStyle = "rgba(10,14,20,.85)";
      ctx.fillRect(x-L*0.50, by(0.625), L*0.40, H*0.035);
    }
    if (styleName === "police"){
      ctx.fillStyle = "#141a24"; ctx.fillRect(x-L*0.20, by(0.63), L*0.40, H*0.50);
      ctx.fillStyle = "#e8ecf1";
      ctx.font = "800 " + Math.max(8,L*0.046) + "px 'Chakra Petch',sans-serif";
      ctx.textAlign = "center"; ctx.fillText("POLICE", x, by(0.32));
      const flash = Math.floor((typeof S!=="undefined"?S.time:0)*7)%2===0;
      ctx.fillStyle = flash ? "#ff2d20" : "#2d9bff";
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = L*0.045;
      rr(ctx, x-L*0.09, by(1.09), L*0.18, H*0.075, 4); ctx.fill(); ctx.shadowBlur = 0;
    }
    /* mirror on the A-pillar */
    drawMirror(ctx, x+L*0.245, by(0.70), L*0.52, 1, paint, env, true,
      opts.hazard || (opts.signal && opts.signal > 0));
    if (env.wet) wetDroplets(ctx, L*0.55, by(0.99), by(0.60), L*0.34, 20);
  }
  /* lights wrapping the corners */
  const tailY = by(styleName==="pickup"||styleName==="truck" ? 0.44 : 0.50);
  drawTaillight(ctx, x-L*0.490, tailY, L*0.038, H*0.088, -1, opts, env, L*0.55, detail);
  drawHeadlight(ctx, x+L*0.478, by(0.485), L*0.078, H*0.072, 1, opts, env, L*0.55, detail);
  if (detail){ /* front intake + splitter */
    ctx.fillStyle = "rgba(6,9,13,.9)";
    rr(ctx, x+L*0.445, by(0.30), L*0.065, H*0.17, L*0.012); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 1;
    for (let i=0;i<3;i++){ ctx.beginPath(); ctx.moveTo(x+L*0.45,by(0.26-i*0.05)); ctx.lineTo(x+L*0.505,by(0.26-i*0.05)); ctx.stroke(); }
    ctx.fillStyle = "#0a0e15";
    rr(ctx, x+L*0.42, by(0.10), L*0.10, H*0.045, L*0.008); ctx.fill();
  }
  /* spoiler */
  if (opts.spoiler && !["truck","pickup"].includes(styleName)){
    const bent = (opts.damage||0) > 52;
    ctx.save();
    if (bent){ ctx.translate(x-L*0.46,by(0.80)); ctx.rotate(0.05); ctx.translate(-(x-L*0.46),-by(0.80)); }
    ctx.fillStyle = "#0b0f16";
    carPoly(ctx, [[x-L*0.442,by(0.84)],[x-L*0.428,by(0.84)],[x-L*0.424,by(0.60)],[x-L*0.438,by(0.60)]], "#0b0f16");
    const wg = ctx.createLinearGradient(0,by(0.90),0,by(0.80));
    wg.addColorStop(0,"#39465c"); wg.addColorStop(1,"#05080d");
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(x-L*0.525, by(0.845));
    ctx.quadraticCurveTo(x-L*0.46, by(0.895), x-L*0.395, by(0.855));
    ctx.lineTo(x-L*0.395, by(0.815));
    ctx.quadraticCurveTo(x-L*0.46, by(0.845), x-L*0.525, by(0.805));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.32)"; ctx.lineWidth = Math.max(1,L*0.0035);
    ctx.beginPath();
    ctx.moveTo(x-L*0.525,by(0.845));
    ctx.quadraticCurveTo(x-L*0.46,by(0.895),x-L*0.375,by(0.855)); ctx.stroke();
    ctx.restore();
  }
  /* wheel arches + wheels (arch cut into body, lip highlight) */
  const wheelStyle = WHEEL_STYLES[opts.wheelIdx || 0];
  for (const wx of [rx, fx]){
    const archR = wheelR*1.24;
    const ag = ctx.createRadialGradient(wx,wy-archR*0.35,1,wx,wy,archR*1.1);
    ag.addColorStop(0,"#11161e"); ag.addColorStop(0.75,"#04060a"); ag.addColorStop(1,"#020304");
    ctx.fillStyle = ag;
    ctx.beginPath(); ctx.arc(wx,wy,archR,Math.PI,Math.PI*2); ctx.fill();
    ctx.fillRect(wx-archR,wy-1,archR*2,wheelR*0.28);
    drawWheelRear(ctx, wx, wy, wheelR, wheelR, opts.spin||0,
      wx===fx ? (opts.steer||0)*0.35 : 0, wheelStyle, detail, speed);
    if (detail){
      ctx.strokeStyle = "rgba(255,255,255," + (0.36*env.spec+0.12) + ")";
      ctx.lineWidth = Math.max(1.4,L*0.005); ctx.lineCap="round";
      ctx.beginPath(); ctx.arc(wx,wy,archR,Math.PI*1.08,Math.PI*1.92); ctx.stroke();
      ctx.strokeStyle = "rgba(0,0,0,.5)"; ctx.lineWidth = Math.max(1,L*0.0035);
      ctx.beginPath(); ctx.arc(wx,wy,archR*1.005,Math.PI*0.95,Math.PI*1.09); ctx.stroke();
      ctx.beginPath(); ctx.arc(wx,wy,archR*1.005,Math.PI*1.91,Math.PI*2.05); ctx.stroke();
      /* arch flare shading */
      ctx.strokeStyle = PS.low; ctx.lineWidth = Math.max(2,L*0.009);
      ctx.beginPath(); ctx.arc(wx,wy,archR*1.06,Math.PI*1.15,Math.PI*1.85); ctx.stroke();
    }
  }
  /* exhaust tip peeking at rear valance */
  if (detail){
    const ex = x-L*0.505, ey = by(0.13);
    const cg = ctx.createLinearGradient(ex,ey-H*0.03,ex,ey+H*0.03);
    cg.addColorStop(0,"#e8eef7"); cg.addColorStop(0.5,"#8b95a3"); cg.addColorStop(1,"#232a35");
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.ellipse(ex,ey,L*0.020,H*0.032,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = "#05070a";
    ctx.beginPath(); ctx.ellipse(ex,ey,L*0.013,H*0.021,0,0,Math.PI*2); ctx.fill();
  }
  /* damage + dirt */
  if (detail && (opts.damage||0) > 4){
    const Ys = f => by(f*1.55);
    drawDamageMarks(ctx, L*0.55, Ys, opts.damage, true);
  }
  if ((opts.dirt||0) > 0.12){
    const dg3 = ctx.createLinearGradient(0,by(0.30),0,y);
    dg3.addColorStop(0,"rgba(92,70,48,0)");
    dg3.addColorStop(1,"rgba(92,70,48," + clamp(opts.dirt*0.45,0,0.45) + ")");
    ctx.fillStyle = dg3; ctx.fillRect(x-L*0.52,by(0.30),L*1.04,y-by(0.30));
  }
  ctx.restore();
}

/* ================================================================
   Front view — photo front angle + oncoming traffic.
   ================================================================ */
function drawCarFront(ctx, x, y, w, color, opts){
  opts = opts || {};
  const styleName = opts.style || "coupe";
  const P = CAR_STYLES[styleName] || CAR_STYLES.coupe;
  const env = carEnv(opts);
  const detail = w > 80;
  const u = w;
  const paint = styleName === "police" ? "#e8ecf1" : color;
  const PS = paintSet(paint, env);
  const Y = f => -f*u - P.ride*u;
  ctx.save(); ctx.translate(x,y);
  ctx.globalAlpha = opts.alpha !== undefined ? opts.alpha : 1;
  const sh = ctx.createRadialGradient(0,u*0.01,2,0,u*0.01,u*0.58);
  sh.addColorStop(0,"rgba(0,0,0,.6)"); sh.addColorStop(0.75,"rgba(0,0,0,.34)"); sh.addColorStop(1,"rgba(0,0,0,0)");
  ctx.fillStyle = sh;
  ctx.beginPath(); ctx.ellipse(0,u*0.012,u*0.58,u*0.11,0,0,Math.PI*2); ctx.fill();
  if ((env.night||env.wet) && !opts.headlightOut){ /* headlight spill on road */
    for (const sgn of [-1,1]){
      const bg2 = ctx.createLinearGradient(0,0,0,u*0.30);
      bg2.addColorStop(0,"rgba(255,240,190,.34)"); bg2.addColorStop(1,"rgba(255,240,190,0)");
      ctx.fillStyle = bg2;
      ctx.beginPath();
      ctx.moveTo(sgn*u*0.30,0); ctx.lineTo(sgn*u*0.44,0);
      ctx.lineTo(sgn*u*0.52,u*0.28); ctx.lineTo(sgn*u*0.20,u*0.28);
      ctx.closePath(); ctx.fill();
    }
  }
  const wheelStyle = WHEEL_STYLES[opts.wheelIdx||0];
  for (const sgn of [-1,1]){
    const wx = sgn*u*0.435, wy = Y(P.wheel);
    ctx.fillStyle = "rgba(4,6,9,.94)";
    ctx.beginPath(); ctx.ellipse(wx,wy,u*0.104,u*(P.wheel+0.035),0,Math.PI,Math.PI*2); ctx.fill();
    drawWheelRear(ctx, wx, wy, u*0.082, u*P.wheel, opts.spin||0, sgn*(opts.steer||0), wheelStyle, detail, opts.speed||0);
  }
  /* body shell */
  const shellPath = () => {
    ctx.beginPath();
    ctx.moveTo(-u*P.haunch, Y(0.085));
    ctx.quadraticCurveTo(-u*(P.haunch+0.018), Y(P.deck-0.04), -u*0.43, Y(P.deck+0.02));
    ctx.quadraticCurveTo(-u*(P.roofW+0.055), Y(P.roof-0.045), -u*P.roofW, Y(P.roof-0.008));
    ctx.quadraticCurveTo(0, Y(P.roof+0.022), u*P.roofW, Y(P.roof-0.008));
    ctx.quadraticCurveTo(u*(P.roofW+0.055), Y(P.roof-0.045), u*0.43, Y(P.deck+0.02));
    ctx.quadraticCurveTo(u*(P.haunch+0.018), Y(P.deck-0.04), u*P.haunch, Y(0.085));
    ctx.quadraticCurveTo(0, Y(0.038), -u*P.haunch, Y(0.085));
    ctx.closePath();
  };
  const sg = ctx.createLinearGradient(0,Y(P.roof),0,Y(0.03));
  sg.addColorStop(0, PS.top); sg.addColorStop(0.42, PS.mid);
  sg.addColorStop(0.78, PS.low); sg.addColorStop(1, PS.deep);
  shellPath(); ctx.fillStyle = sg; ctx.fill();
  if (detail){
    ctx.save(); shellPath(); ctx.clip();
    for (const sgn of [-1,1]){ /* fender crown specular */
      const fg = ctx.createRadialGradient(sgn*u*0.42,Y(P.deck-0.02),1,sgn*u*0.42,Y(P.deck-0.02),u*0.20);
      fg.addColorStop(0, rgbaOf(env.sun,0.32*env.spec));
      fg.addColorStop(1,"rgba(255,255,255,0)");
      ctx.fillStyle = fg; ctx.fillRect(sgn*u*0.20,Y(P.deck+0.10),sgn*u*0.34,u*0.30);
    }
    ctx.restore();
    clearcoat(ctx, shellPath, env, u, 0.9);
  }
  /* windshield */
  glassPanel(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(-u*(P.cabW+0.015), Y(P.deck+0.035));
    ctx.quadraticCurveTo(-u*(P.roofW+0.045), Y(P.roof-0.05), -u*P.roofW, Y(P.roof-0.018));
    ctx.quadraticCurveTo(0, Y(P.roof+0.008), u*P.roofW, Y(P.roof-0.018));
    ctx.quadraticCurveTo(u*(P.roofW+0.045), Y(P.roof-0.05), u*(P.cabW+0.015), Y(P.deck+0.035));
    ctx.quadraticCurveTo(0, Y(P.deck+0.005), -u*(P.cabW+0.015), Y(P.deck+0.035));
    ctx.closePath();
  }, env, u, detail, true);
  if (detail){ /* wipers parked + rear-view mirror */
    ctx.strokeStyle = "rgba(8,11,16,.85)"; ctx.lineWidth = Math.max(1.4,u*0.008); ctx.lineCap="round";
    for (const sgn of [-1,1]){
      ctx.beginPath();
      ctx.moveTo(sgn*u*0.05, Y(P.deck+0.045));
      ctx.lineTo(sgn*u*0.27, Y(P.deck+0.075));
      ctx.stroke();
    }
    ctx.fillStyle = "#10151e";
    rr(ctx, -u*0.055, Y(P.roof-0.035), u*0.11, u*0.038, u*0.012); ctx.fill();
    ctx.fillStyle = env.glassTop;
    rr(ctx, -u*0.048, Y(P.roof-0.030), u*0.096, u*0.028, u*0.009); ctx.fill();
  }
  /* hood surface + creases */
  if (detail){
    const hoodBand = ctx.createLinearGradient(0,Y(P.deck+0.03),0,Y(P.deck-0.09));
    hoodBand.addColorStop(0, rgbaOf(env.sky, env.night?0.20:0.38));
    hoodBand.addColorStop(1,"rgba(0,0,0,.14)");
    ctx.fillStyle = hoodBand;
    ctx.fillRect(-u*0.44,Y(P.deck+0.03),u*0.88,u*0.12);
    ctx.strokeStyle = "rgba(8,10,14,.45)"; ctx.lineWidth = Math.max(0.9,u*0.006);
    for (const sgn of [-1,1]){
      ctx.beginPath();
      ctx.moveTo(sgn*u*0.155,Y(P.deck+0.025));
      ctx.quadraticCurveTo(sgn*u*0.20,Y(P.deck-0.05),sgn*u*0.225,Y(P.deck-0.105));
      ctx.stroke();
    }
    if (env.wet) wetDroplets(ctx, u, Y(P.deck+0.02), Y(P.deck-0.08), u*0.36, 16);
  }
  /* headlights */
  for (const sgn of [-1,1])
    drawHeadlight(ctx, sgn*u*0.355, Y(P.deck-0.135), u*0.235, u*0.062, sgn, opts, env, u, detail);
  /* grille: mesh + surround + badge */
  const gy = Y(P.deck-0.115);
  ctx.fillStyle = "#070b11";
  rr(ctx, -u*0.205, gy, u*0.41, u*0.105, u*0.038); ctx.fill();
  ctx.strokeStyle = "rgba(210,224,240,.4)"; ctx.lineWidth = Math.max(1,u*0.007);
  rr(ctx, -u*0.205, gy, u*0.41, u*0.105, u*0.038); ctx.stroke();
  if (detail){
    ctx.save();
    rr(ctx, -u*0.205, gy, u*0.41, u*0.105, u*0.038); ctx.clip();
    ctx.strokeStyle = "rgba(150,168,188,.35)"; ctx.lineWidth = 1;
    for (let i=0;i<14;i++){
      const px = -u*0.20 + i*u*0.031;
      ctx.beginPath(); ctx.moveTo(px,gy); ctx.lineTo(px+u*0.03,gy+u*0.105); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px+u*0.03,gy); ctx.lineTo(px,gy+u*0.105); ctx.stroke();
    }
    ctx.restore();
    const bg5 = ctx.createRadialGradient(-u*0.008,gy+u*0.04,1,0,gy+u*0.052,u*0.04);
    bg5.addColorStop(0,"#f2f6fb"); bg5.addColorStop(0.6,"#9aa7b8"); bg5.addColorStop(1,"#39465c");
    ctx.fillStyle = bg5;
    ctx.beginPath(); ctx.ellipse(0,gy+u*0.052,u*0.034,u*0.034,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = "rgba(20,28,40,.85)";
    ctx.font = "800 " + Math.max(6,u*0.030) + "px 'Chakra Petch',sans-serif";
    ctx.textAlign = "center"; ctx.fillText("M", 0, gy+u*0.063);
  }
  /* lower intake + splitter + fog lamps + plate */
  const ig = ctx.createLinearGradient(0,Y(0.20),0,Y(0.06));
  ig.addColorStop(0,"#161e29"); ig.addColorStop(1,"#04060a");
  ctx.fillStyle = ig;
  rr(ctx, -u*0.45, Y(0.205), u*0.90, u*0.135, u*0.045); ctx.fill();
  if (detail){
    ctx.strokeStyle = "rgba(255,255,255,.16)"; ctx.lineWidth = Math.max(1,u*0.006);
    for (let i=0;i<3;i++){
      ctx.beginPath(); ctx.moveTo(-u*0.40,Y(0.175-i*0.035)); ctx.lineTo(u*0.40,Y(0.175-i*0.035)); ctx.stroke();
    }
    for (const sgn of [-1,1]){
      ctx.fillStyle = env.night||env.wet ? "#fff3cf" : "#9fc6e8";
      if (env.night){ ctx.shadowColor="rgba(255,240,190,.85)"; ctx.shadowBlur=u*0.04; }
      ctx.beginPath(); ctx.ellipse(sgn*u*0.395,Y(0.145),u*0.032,u*0.024,0,0,Math.PI*2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.fillStyle = "#0a0e15";
    rr(ctx, -u*0.47, Y(0.075), u*0.94, u*0.032, u*0.012); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.2)";
    ctx.beginPath(); ctx.moveTo(-u*0.47,Y(0.075)); ctx.lineTo(u*0.47,Y(0.075)); ctx.stroke();
  }
  if (w > 44){
    const py = Y(0.185);
    ctx.fillStyle = env.night ? "#cfd8e2" : "#f0f4f8";
    rr(ctx, -u*0.105, py, u*0.21, u*0.098, u*0.012); ctx.fill();
    ctx.strokeStyle = "rgba(20,30,45,.5)"; ctx.lineWidth = 1;
    rr(ctx, -u*0.105, py, u*0.21, u*0.098, u*0.012); ctx.stroke();
    ctx.fillStyle = "#1c2735";
    ctx.font = "700 " + Math.max(6,u*0.05) + "px 'IBM Plex Mono',monospace";
    ctx.textAlign = "center"; ctx.fillText(opts.plate||"MERK-1", 0, py+u*0.066);
  }
  for (const sgn of [-1,1]){
    const sig = opts.hazard || (opts.signal && Math.sign(opts.signal) === sgn);
    drawMirror(ctx, sgn*u*(P.cabW+0.10), Y(P.deck+0.10), u, sgn, paint, env, detail, sig);
  }
  drawDamageMarks(ctx, u, Y, opts.damage||0, detail);
  ctx.restore();
}
/* ================================================================
   Top view — roof cam / photo top. Tapered plan: narrow nose, wide
   rear haunches, glasshouse, roof, spoiler, wheels peeking out.
   ================================================================ */
function drawCarTop(ctx, x, y, len, color, opts){
  opts = opts || {};
  const styleName = opts.style || (typeof BODIES!=="undefined" && typeof S!=="undefined" ? BODIES[S.bodyIdx].style : "coupe");
  const env = carEnv(opts);
  const detail = len > 170;
  const w = len*0.42;
  const paint = styleName === "police" ? "#e8ecf1" : color;
  const PS = paintSet(paint, env);
  ctx.save(); ctx.translate(x,y);
  if (opts.yaw) ctx.rotate(opts.yaw);
  const sh = ctx.createRadialGradient(len*0.02,len*0.03,2,len*0.02,len*0.03,len*0.55);
  sh.addColorStop(0,"rgba(0,0,0,.55)"); sh.addColorStop(1,"rgba(0,0,0,0)");
  ctx.fillStyle = sh;
  ctx.beginPath(); ctx.ellipse(len*0.02,len*0.03,w*0.60,len*0.54,0,0,Math.PI*2); ctx.fill();
  /* wheels peeking from arches */
  ctx.fillStyle = "#070a0f";
  for (const sx of [-1,1]) for (const sy of [-1,1]){
    rr(ctx, sx*w*0.485-w*0.05, sy*len*0.315-len*0.062, w*0.10, len*0.124, len*0.02); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.10)";
    ctx.fillRect(sx*w*0.485-w*0.05, sy*len*0.315-len*0.062, w*0.10, len*0.014);
    ctx.fillStyle = "#070a0f";
  }
  /* plan silhouette */
  const planPath = () => {
    ctx.beginPath();
    ctx.moveTo(-w*0.36,-len*0.50);
    ctx.quadraticCurveTo(0,-len*0.535,w*0.36,-len*0.50);          /* nose */
    ctx.quadraticCurveTo(w*0.475,-len*0.40,w*0.46,-len*0.20);    /* front fender */
    ctx.quadraticCurveTo(w*0.435,len*0.02,w*0.50,len*0.24);      /* waist to haunch */
    ctx.quadraticCurveTo(w*0.515,len*0.40,w*0.44,len*0.485);     /* rear corner */
    ctx.quadraticCurveTo(0,len*0.515,-w*0.44,len*0.485);
    ctx.quadraticCurveTo(-w*0.515,len*0.40,-w*0.50,len*0.24);
    ctx.quadraticCurveTo(-w*0.435,len*0.02,-w*0.46,-len*0.20);
    ctx.quadraticCurveTo(-w*0.475,-len*0.40,-w*0.36,-len*0.50);
    ctx.closePath();
  };
  const pg = ctx.createLinearGradient(-w/2,0,w/2,0);
  pg.addColorStop(0, PS.deep); pg.addColorStop(0.28, PS.mid);
  pg.addColorStop(0.48, PS.hi); pg.addColorStop(0.68, PS.top); pg.addColorStop(1, PS.deep);
  planPath(); ctx.fillStyle = pg; ctx.fill();
  if (detail){
    ctx.save(); planPath(); ctx.clip();
    /* hood power dome shading + fender crowns */
    for (const sgn of [-1,1]){
      const fg = ctx.createLinearGradient(sgn*w*0.18,0,sgn*w*0.47,0);
      fg.addColorStop(0,"rgba(0,0,0,.16)"); fg.addColorStop(0.55,rgbaOf(env.sky,0.22*env.spec)); fg.addColorStop(1,"rgba(0,0,0,.30)");
      ctx.fillStyle = fg; ctx.fillRect(sgn*w*0.16,-len*0.52,sgn*w*0.34,len*0.34);
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(8,10,14,.45)"; ctx.lineWidth = Math.max(1,len*0.004);
    for (const sgn of [-1,1]){ /* hood shut-lines */
      ctx.beginPath();
      ctx.moveTo(sgn*w*0.34,-len*0.485);
      ctx.quadraticCurveTo(sgn*w*0.40,-len*0.32,sgn*w*0.385,-len*0.175);
      ctx.stroke();
    }
    if (["muscle","supercar"].includes(styleName)){
      ctx.fillStyle = "rgba(8,11,16,.85)";
      rr(ctx, -w*0.16,-len*0.40,w*0.32,len*0.10,len*0.02); ctx.fill();
    }
    clearcoat(ctx, planPath, env, len*0.55, 1.0);
  }
  /* windshield + roof + rear glass */
  const glassTop2 = (y0,y1,hw0,hw1) => {
    ctx.beginPath();
    ctx.moveTo(-hw0,y0); ctx.quadraticCurveTo(0,y0-len*0.018,hw0,y0);
    ctx.lineTo(hw1,y1); ctx.quadraticCurveTo(0,y1+len*0.018,-hw1,y1);
    ctx.closePath();
    const gg = ctx.createLinearGradient(0,y0,0,y1);
    gg.addColorStop(0, env.glassTop); gg.addColorStop(0.5, env.glassMid); gg.addColorStop(1,"#0a121e");
    ctx.fillStyle = gg; ctx.fill();
    if (detail){
      ctx.fillStyle = "rgba(255,255,255,.16)";
      carPoly(ctx, [[-hw0*0.5,y0],[-hw0*0.1,y0],[-hw1*0.55,y1],[-hw1*0.85,y1]], ctx.fillStyle);
    }
  };
  glassTop2(-len*0.175,-len*0.045,w*0.385,w*0.345);   /* windshield */
  const roofG = ctx.createLinearGradient(-w*0.35,0,w*0.35,0);
  roofG.addColorStop(0, PS.low); roofG.addColorStop(0.42, PS.hi);
  roofG.addColorStop(0.62, PS.top); roofG.addColorStop(1, PS.deep);
  ctx.fillStyle = styleName==="police" ? "#141a24" : roofG;
  rr(ctx, -w*0.345,-len*0.05,w*0.69,len*0.20,len*0.035); ctx.fill();
  if (detail){
    if (["coupe","jdm","police"].includes(styleName)){
      ctx.fillStyle = env.glassMid;
      rr(ctx, -w*0.24,-len*0.035,w*0.48,len*0.11,len*0.02); ctx.fill();
      ctx.fillStyle = rgbaOf(env.sky,0.35);
      ctx.fillRect(-w*0.24,-len*0.035,w*0.48,len*0.014);
    }
    ctx.fillStyle = PS.deep; /* shark fin */
    carPoly(ctx, [[-w*0.025,len*0.115],[w*0.025,len*0.115],[0,len*0.165]], PS.deep);
    if (env.wet) wetDroplets(ctx, len*0.5, -len*0.04, len*0.14, w*0.30, 16);
  }
  glassTop2(len*0.15,len*0.30,w*0.345,w*0.40);       /* rear glass */
  /* deck + spoiler */
  if (detail){
    ctx.strokeStyle = "rgba(8,10,14,.45)"; ctx.lineWidth = Math.max(1,len*0.004);
    ctx.beginPath();
    ctx.moveTo(-w*0.42,len*0.335); ctx.quadraticCurveTo(0,len*0.36,w*0.42,len*0.335); ctx.stroke();
  }
  if (opts.spoiler !== false && !["truck","pickup"].includes(styleName)){
    const wg = ctx.createLinearGradient(0,len*0.42,0,len*0.50);
    wg.addColorStop(0,"#2c3644"); wg.addColorStop(1,"#05080d");
    ctx.fillStyle = wg;
    rr(ctx, -w*0.50,len*0.425,w*1.0,len*0.055,len*0.016); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = Math.max(1,len*0.004);
    ctx.beginPath(); ctx.moveTo(-w*0.50,len*0.43); ctx.lineTo(w*0.50,len*0.43); ctx.stroke();
  }
  /* mirrors */
  for (const sgn of [-1,1]){
    ctx.fillStyle = PS.mid;
    rr(ctx, sgn*w*0.50-w*0.055,-len*0.155,w*0.11,len*0.045,len*0.014); ctx.fill();
    ctx.fillStyle = env.glassMid;
    rr(ctx, sgn*w*0.50-w*0.045,-len*0.148,w*0.09,len*0.032,len*0.010); ctx.fill();
  }
  /* lamps */
  for (const sgn of [-1,1]){
    drawHeadlight(ctx, sgn*w*0.30,-len*0.487,w*0.30,len*0.026,sgn,opts,env,len*0.55,detail);
    drawTaillight(ctx, sgn*w*0.315,len*0.487,w*0.33,len*0.028,sgn,opts,env,len*0.55,detail);
  }
  ctx.restore();
}


/* ---------------- Buildings ----------------
   Roadside buildings are real projected boxes (inner side wall + end
   wall + roof), placed on a fixed world grid so they grow, sweep past
   and shrink with true parallax as distance changes. Everything is
   deterministic per building (hash01), window counts are LOD-capped,
   and windows are batched into a few paths per building, so a phone
   GPU/CPU only ever draws ~20 boxes and a few hundred small quads. */
const BLDG_PALETTES = [
  { day:"#8a6250", night:"#2e231d", roof:"#4a382e", awn:"#8f3a30" },
  { day:"#b39a72", night:"#372e20", roof:"#5f5040", awn:"#3a5f5a" },
  { day:"#7e8794", night:"#232a34", roof:"#3f4854", awn:"#3a4a63" },
  { day:"#5a6d78", night:"#1a2630", roof:"#2e3d47", awn:"#9a5f2c" },
  { day:"#4d6f72", night:"#152a30", roof:"#274044", awn:"#b8892e" },
  { day:"#9c6f58", night:"#33261f", roof:"#5a4030", awn:"#4f6636" },
  { day:"#bfb298", night:"#383126", roof:"#6b604c", awn:"#6e3a4e" },
  { day:"#565b70", night:"#1c2030", roof:"#31364a", awn:"#2e6a94" }
];
const BLDG_CFG = {
  city:     { density:1.00, hMin:15, hMax:44, setback:1.48, shop:0.80 },
  delivery: { density:0.88, hMin:9,  hMax:30, setback:1.48, shop:0.65 },
  police:   { density:0.88, hMin:9,  hMax:30, setback:1.48, shop:0.50 },
  drive:    { density:0.85, hMin:7,  hMax:24, setback:1.64, shop:0.55 },
  parking:  { density:0.80, hMin:6,  hMax:15, setback:1.50, shop:0.60 },
  drift:    { density:0.40, hMin:5,  hMax:11, setback:1.85, shop:0 },
  topspeed: { density:0.32, hMin:5,  hMax:12, setback:1.95, shop:0 },
  drag:     { density:0.32, hMin:5,  hMax:12, setback:1.95, shop:0 },
  hill:     { density:0.24, hMin:4,  hMax:7.5,setback:1.80, shop:0 },
  freeroam: { density:0.30, hMin:4.5,hMax:9,  setback:1.85, shop:0.15 },
  dyno:     { density:0.92, hMin:7,  hMax:13, setback:1.58, shop:0 },
  tunnel:   null,
  rushhour: { density:1.00, hMin:14, hMax:42, setback:1.42, shop:0.80 },
  highway:  { density:0.30, hMin:6,  hMax:16, setback:2.15, shop:0.10 },
  coast:    { density:0.42, hMin:5,  hMax:12, setback:1.85, shop:0.35 },
  taxi:     { density:0.95, hMin:12, hMax:38, setback:1.44, shop:0.75 },
  ambulance:{ density:0.90, hMin:10, hMax:32, setback:1.46, shop:0.60 },
  fire:     { density:0.90, hMin:10, hMax:32, setback:1.46, shop:0.60 },
  meet:     { density:0.55, hMin:5,  hMax:10, setback:1.80, shop:0.40 },
  mechanic: { density:0.70, hMin:6,  hMax:11, setback:1.60, shop:0.30 },
  airace:   { density:0.35, hMin:5,  hMax:13, setback:1.95, shop:0 },
  championship:{ density:0.35, hMin:5, hMax:13, setback:1.95, shop:0 },
  train:    { density:0.45, hMin:5,  hMax:12, setback:1.80, shop:0.20 },
  drawbridge:{ density:0.40, hMin:5, hMax:14, setback:1.85, shop:0.20 }
};
const _mixCache = new Map();
function mixColor(a, b, t){
  t = Math.round(clamp(t,0,1)*20)/20;
  const key = a+"|"+b+"|"+t;
  let out = _mixCache.get(key);
  if (out) return out;
  const pa = [1,3,5].map(i=>parseInt(a.substr(i,2),16));
  const pb = [1,3,5].map(i=>parseInt(b.substr(i,2),16));
  out = "rgb(" + pa.map((v,i)=>Math.round(lerp(v,pb[i],t))).join(",") + ")";
  if (_mixCache.size > 600) _mixCache.clear();
  _mixCache.set(key, out);
  return out;
}
function bldgFog(cond){
  return cond==="night" ? "#101a2e" : cond==="day" ? "#cfe4f5"
       : cond==="rain" ? "#5a6675" : cond==="snow" ? "#d7e3ee" : "#8a5040";
}
/* distant skyline silhouette — slowest parallax layer, behind the hills' foot */
function drawSkyline(ctx, W, H, horizon){
  const mode = S.mode;
  if (S.inTunnel || !["city","delivery","police","drive","parking","rushhour","taxi","ambulance","fire"].includes(mode)) return;
  const cond = S.cond, night = cond === "night" || cond === "storm", city = mode === "city" || mode === "rushhour";
  const n = 26, tileW = W*1.6, bw = tileW/n;
  const off = -(((S.distance*0.22 - S.lat*W*0.03) % tileW) + tileW) % tileW;
  ctx.fillStyle = night ? "#131c2e" : cond==="day" ? "#7d9cbd"
    : cond==="rain" ? "#46525f" : cond==="snow" ? "#a9bfd2" : "#4a3350";
  ctx.globalAlpha = city ? 0.95 : 0.85;
  const litDots = [];
  for (let i=-1;i<=Math.ceil(W/bw)+1;i++){
    const seed = ((i % n) + n) % n;
    const x = off + i*bw;
    const hgt = (city ? 0.10 + 0.26*Math.pow(hash01(seed*3.7+1),1.6)
                      : 0.05 + 0.13*hash01(seed*3.7+1)) * H;
    const wdt = bw * (0.62 + hash01(seed*5.3+2)*0.30);
    ctx.fillRect(x, horizon-hgt, wdt, hgt+2);
    if (hash01(seed*7.9+3) > 0.78)   /* rooftop antenna / spire */
      ctx.fillRect(x+wdt*0.46, horizon-hgt-H*0.035, Math.max(1.5,W*0.002), H*0.035);
    if (night || cond === "sunset" || cond === "rain"){
      for (let d=0;d<5;d++){
        if (hash01(seed*31+d*7.1) > 0.45) continue;
        litDots.push([x + hash01(seed*13+d*3.3)*wdt*0.85 + wdt*0.07,
                      horizon - hash01(seed*17+d*5.7)*hgt*0.88 - 3]);
      }
    }
  }
  ctx.globalAlpha = 1;
  if (litDots.length){
    ctx.fillStyle = night ? "rgba(255,205,120,.9)" : "rgba(255,214,150,.65)";
    ctx.beginPath();
    for (const d of litDots) ctx.rect(d[0], d[1], 2.2, 2.8);
    ctx.fill();
  }
}
/* point on a wall face: A near-base, B far/outer-base, C far/outer-top, D near-top */
function facePt(f, u, v){
  return { x: lerp(lerp(f.A.x,f.B.x,u), lerp(f.D.x,f.C.x,u), v),
           y: lerp(lerp(f.A.y,f.B.y,u), lerp(f.D.y,f.C.y,u), v) };
}
function faceQuad(ctx, f, u0, u1, v0, v1){
  const p1 = facePt(f,u0,v0), p2 = facePt(f,u1,v0), p3 = facePt(f,u1,v1), p4 = facePt(f,u0,v1);
  ctx.moveTo(p1.x,p1.y); ctx.lineTo(p2.x,p2.y); ctx.lineTo(p3.x,p3.y); ctx.lineTo(p4.x,p4.y);
  ctx.closePath();
}
function drawBuildingWindows(ctx, face, cols, rows, seed, vBase, litP, cond){
  const night = cond === "night";
  const dark = [], warm = [], cool = [], glass = [];
  for (let r=0;r<rows;r++){
    const v0 = vBase + (0.94-vBase) * (r/rows), v1 = vBase + (0.94-vBase) * ((r+1)/rows);
    const vi0 = lerp(v0,v1,0.28), vi1 = lerp(v0,v1,0.72);
    for (let c=0;c<cols;c++){
      const u0 = c/cols, u1 = (c+1)/cols;
      const ui0 = lerp(u0,u1,0.30), ui1 = lerp(u0,u1,0.70);
      const h = hash01(seed + r*7.31 + c*13.77);
      const bucket = h < litP ? (hash01(seed+r*3.1+c*5.9) < 0.78 ? warm : cool)
                   : (!night && hash01(seed+r*11.3+c*2.7) < 0.30 ? glass : dark);
      bucket.push([ui0,ui1,vi0,vi1]);
    }
  }
  const paint = (list, style)=>{
    if (!list.length) return;
    ctx.fillStyle = style; ctx.beginPath();
    for (const q of list) faceQuad(ctx, face, q[0], q[1], q[2], q[3]);
    ctx.fill();
  };
  const all = dark.concat(warm, cool, glass);
  ctx.fillStyle = "rgba(8,12,18,.72)"; ctx.beginPath();
  for (const q of all){
    const du = (q[1]-q[0])*0.14, dv = (q[3]-q[2])*0.14;
    faceQuad(ctx, face, q[0]-du, q[1]+du, q[2]-dv, q[3]+dv);
  }
  ctx.fill();
  paint(dark,  night ? "rgba(14,22,34,.92)" : "rgba(34,50,68,.72)");
  paint(glass, "rgba(150,186,214,.52)");
  paint(cool,  "rgba(185,220,250,.90)");
  paint(warm,  "rgba(240,190,118,.88)");
  ctx.fillStyle = "rgba(30,20,10,.38)"; ctx.beginPath();
  for (const q of warm.concat(cool)){
    const mu = (q[0]+q[1])/2, du = (q[1]-q[0])*0.05;
    faceQuad(ctx, face, mu-du, mu+du, q[2], q[3]);
    faceQuad(ctx, face, q[0], q[1], q[3]-(q[3]-q[2])*0.16, q[3]);
  }
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.20)"; ctx.beginPath();
  for (const q of glass) faceQuad(ctx, face, q[0], q[1], q[3]-(q[3]-q[2])*0.30, q[3]);
  ctx.fill();
}
function drawBuildings(ctx, project, W, H, horizon, halfScale){
  const cfg = BLDG_CFG[S.mode];
  if (!cfg || S.inTunnel) return;
  const cond = S.cond, night = cond === "night" || cond === "storm", snow = cond === "snow";
  const fog = cond === "fog" ? "#aeb9c4" : bldgFog(cond);
  const litP = night ? 0.52 : cond==="sunset" ? 0.30 : cond==="rain" ? 0.42
             : snow ? 0.30 : 0.06;
  const SPACING = 18;
  const k0 = Math.floor(S.distance / SPACING);
  for (let i=11;i>=-1;i--){
    const k = k0 + i;
    const pos = k * SPACING;                    /* world position of near end */
    const zNear = pos - S.distance;
    if (zNear > 185) continue;
    if (S.mode === "drive"){
      /* highway towns: a built-up stretch every ~720 m, countryside between.
         Offset so the start line is already in town. */
      const phase = ((pos + 140) % 720 + 720) % 720;
      if (phase > 320) continue;
    }
    for (const sgn of [-1,1]){
      const seed = k*17.31 + (sgn > 0 ? 101.7 : 57.3);
      if (hash01(seed+0.11) > cfg.density) continue;
      const len = SPACING - 2 - hash01(seed+0.23)*3;      /* alley gap */
      const zFar = zNear + len;
      if (zFar < 0.6) continue;
      let hM = cfg.hMin + (cfg.hMax-cfg.hMin) * Math.pow(hash01(seed+0.37), 1.35);
      if (hash01(seed+0.41) > 0.90) hM *= 1.3;            /* occasional tower */
      const L = (cfg.setback + hash01(seed+0.53)*0.14) / halfScale;
      const D = (1.0 + hash01(seed+0.67)*0.6) / halfScale;
      const prN = project(Math.max(zNear, 0)), prF = project(zFar);
      const nI = { x: prN.cx + sgn*L*prN.half,     y: prN.y };
      const fI = { x: prF.cx + sgn*L*prF.half,     y: prF.y };
      if (sgn > 0 ? fI.x > W+40 : fI.x < -40) continue;   /* fully off-screen */
      const nO = { x: prN.cx + sgn*(L+D)*prN.half, y: prN.y };
      const fO = { x: prF.cx + sgn*(L+D)*prF.half, y: prF.y };
      const hN = H * prN.p * hM * 0.045, hF = H * prF.p * hM * 0.045;
      if (hF < 3) continue;
      const nIT = { x:nI.x, y:nI.y-hN }, fIT = { x:fI.x, y:fI.y-hF };
      const nOT = { x:nO.x, y:nO.y-hN }, fOT = { x:fO.x, y:fO.y-hF };
      const side = { A:nI, B:fI, C:fIT, D:nIT };
      const end  = { A:nI, B:nO, C:nOT, D:nIT };

      const pal = BLDG_PALETTES[Math.floor(hash01(seed+0.71)*BLDG_PALETTES.length) % BLDG_PALETTES.length];
      let base = night ? pal.night : pal.day;
      if (cond === "sunset") base = mixColor(base, "#4a322a", 0.40);
      else if (cond === "rain") base = mixColor(base, "#4a525c", 0.35);
      else if (snow) base = mixColor(base, "#c8d4e0", 0.30);
      const fogT = clamp(zNear/230, 0, 0.62);
      const sideCol = mixColor(base, fog, fogT);
      const endCol  = mixColor(mixColor(base, "#000000", 0.22), fog, fogT);
      let roofCol = night ? mixColor(pal.roof, "#000000", 0.45) : pal.roof;
      if (snow) roofCol = mixColor(roofCol, "#eef4fa", 0.82);
      roofCol = mixColor(roofCol, fog, fogT);

      /* ground contact shadow, reaching a little toward the road */
      ctx.fillStyle = snow ? "rgba(40,55,75,.14)" : "rgba(0,0,0,.22)";
      ctx.beginPath();
      ctx.moveTo(nI.x - sgn*0.10*prN.half/halfScale, nI.y);
      ctx.lineTo(fI.x - sgn*0.10*prF.half/halfScale, fI.y);
      ctx.lineTo(fO.x, fO.y); ctx.lineTo(nO.x, nO.y);
      ctx.closePath(); ctx.fill();

      /* end wall, then inner side wall */
      ctx.fillStyle = endCol;
      ctx.beginPath();
      ctx.moveTo(nI.x,nI.y); ctx.lineTo(nO.x,nO.y); ctx.lineTo(nOT.x,nOT.y); ctx.lineTo(nIT.x,nIT.y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = sideCol;
      ctx.beginPath();
      ctx.moveTo(nI.x,nI.y); ctx.lineTo(fI.x,fI.y); ctx.lineTo(fIT.x,fIT.y); ctx.lineTo(nIT.x,nIT.y);
      ctx.closePath(); ctx.fill();

      const house = hM <= 9.5 && hash01(seed+0.83) < 0.6 &&
        ["hill","freeroam","drive","parking"].includes(S.mode);
      if (house){
        /* pitched roof: inner slope + near gable */
        const peakN = Math.min(hN*0.34, Math.abs(nO.x-nI.x)*0.42);
        const peakF = Math.min(hF*0.34, Math.abs(fO.x-fI.x)*0.42);
        const nR = { x:(nIT.x+nOT.x)/2, y:nIT.y-peakN };
        const fR = { x:(fIT.x+fOT.x)/2, y:fIT.y-peakF };
        ctx.fillStyle = endCol;
        ctx.beginPath();
        ctx.moveTo(nIT.x,nIT.y); ctx.lineTo(nOT.x,nOT.y); ctx.lineTo(nR.x,nR.y);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = roofCol;
        ctx.beginPath();
        ctx.moveTo(nIT.x,nIT.y); ctx.lineTo(fIT.x,fIT.y); ctx.lineTo(fR.x,fR.y); ctx.lineTo(nR.x,nR.y);
        ctx.closePath(); ctx.fill();
      } else if (nIT.y > horizon + 2){
        /* flat roof plane, only when the roof is below eye level */
        ctx.fillStyle = roofCol;
        ctx.beginPath();
        ctx.moveTo(nIT.x,nIT.y); ctx.lineTo(fIT.x,fIT.y); ctx.lineTo(fOT.x,fOT.y); ctx.lineTo(nOT.x,nOT.y);
        ctx.closePath(); ctx.fill();
      } else {
        /* parapet line along the top edges */
        ctx.strokeStyle = snow ? "rgba(238,244,250,.9)" : "rgba(0,0,0,.35)";
        ctx.lineWidth = Math.max(1, 2.4*prF.p);
        ctx.beginPath();
        ctx.moveTo(nIT.x,nIT.y); ctx.lineTo(fIT.x,fIT.y);
        ctx.moveTo(nIT.x,nIT.y); ctx.lineTo(nOT.x,nOT.y);
        ctx.stroke();
      }

      for (const face of [side, end]){
        if (hN < 22) continue;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(face.A.x,face.A.y); ctx.lineTo(face.B.x,face.B.y);
        ctx.lineTo(face.C.x,face.C.y); ctx.lineTo(face.D.x,face.D.y);
        ctx.closePath(); ctx.clip();
        const topY = Math.min(face.C.y, face.D.y), botY = Math.max(face.A.y, face.B.y);
        const vg = ctx.createLinearGradient(0,topY,0,botY);
        vg.addColorStop(0, night ? "rgba(120,150,190,.10)" : "rgba(255,240,214,.16)");
        vg.addColorStop(0.55,"rgba(0,0,0,0)");
        vg.addColorStop(1,"rgba(0,0,0,.34)");
        ctx.fillStyle = vg;
        ctx.fillRect(Math.min(face.A.x,face.B.x,face.C.x,face.D.x)-2, topY-2,
                     Math.abs(face.B.x-face.A.x)+Math.abs(face.C.x-face.D.x)+4, botY-topY+4);
        ctx.restore();
        if (hN > 55){
          ctx.strokeStyle = "rgba(0,0,0,.16)";
          ctx.lineWidth = Math.max(1, 1.6*prN.p);
          const floors = clamp(Math.round(hM/3.4),2,10);
          ctx.beginPath();
          for (let fl=1;fl<floors;fl++){
            const v = 0.07 + 0.87*fl/floors;
            const p1 = facePt(face,0,v), p2 = facePt(face,1,v);
            ctx.moveTo(p1.x,p1.y); ctx.lineTo(p2.x,p2.y);
          }
          ctx.stroke();
        }
      }
      ctx.strokeStyle = snow ? "rgba(240,246,252,.95)" : night ? "rgba(160,185,220,.35)" : "rgba(255,244,220,.42)";
      ctx.lineWidth = Math.max(1, 2.6*prN.p); ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(nIT.x,nIT.y); ctx.lineTo(fIT.x,fIT.y);
      ctx.moveTo(nIT.x,nIT.y); ctx.lineTo(nOT.x,nOT.y);
      ctx.stroke();

      const shop = cfg.shop > 0 && hash01(seed+0.97) < cfg.shop && hN > 34;
      const vBase = shop ? 0.20 : 0.07;
      if (shop){
        /* ground-floor storefront + awning on both visible walls */
        for (const face of [side, end]){
          ctx.fillStyle = mixColor(pal.awn, fog, fogT);
          ctx.beginPath(); faceQuad(ctx, face, 0.0, 1.0, 0.165, 0.205); ctx.fill();
          ctx.fillStyle = night ? "rgba(242,198,128,.88)" : "rgba(30,46,64,.80)";
          ctx.beginPath(); faceQuad(ctx, face, 0.04, 0.96, 0.015, 0.135); ctx.fill();
          ctx.fillStyle = night ? "rgba(120,70,20,.45)" : "rgba(180,214,240,.35)";
          ctx.beginPath();
          for (let m=0;m<5;m++) faceQuad(ctx, face, 0.04+m*0.184, 0.04+m*0.184+0.012, 0.015, 0.135);
          faceQuad(ctx, face, 0.04, 0.96, 0.115, 0.135);
          ctx.fill();
          ctx.fillStyle = mixColor(pal.awn, "#000000", 0.18);
          ctx.beginPath(); faceQuad(ctx, face, 0.0, 1.0, 0.135, 0.165); ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,.20)";
          ctx.beginPath();
          for (let m=0;m<6;m++) if (m%2===0) faceQuad(ctx, face, m/6, m/6+0.5/6, 0.135, 0.165);
          ctx.fill();
          if (night){
            ctx.fillStyle = "rgba(255,196,110,.16)";
            ctx.beginPath(); faceQuad(ctx, face, -0.02, 1.02, -0.055, 0.015); ctx.fill();
          }
        }
      }

      /* windows, LOD-capped by distance */
      if (zNear < 115 && hN > 26){
        const lod = clamp(prN.p*2.4, 0.35, 1);
        const rows = clamp(Math.round(clamp(Math.round(hM/2.9),2,12) * lod), 2, 12);
        const colsSide = clamp(Math.round(clamp(Math.round(len/2.3),3,8) * lod), 2, 8);
        const colsEnd = clamp(Math.round(clamp(Math.round(D*halfScale*2.6),2,4) * lod), 1, 4);
        if (Math.abs(fI.x-nI.x) > 12)
          drawBuildingWindows(ctx, side, colsSide, rows, seed+3.1, vBase, litP, cond);
        if (Math.abs(nO.x-nI.x) > 12)
          drawBuildingWindows(ctx, end, colsEnd, rows, seed+9.7, vBase, litP, cond);
      } else if ((night || cond === "sunset") && hF > 14){
        /* far towers: a few lit dots only */
        ctx.fillStyle = "rgba(255,205,120,.8)";
        ctx.beginPath();
        for (let d=0;d<6;d++){
          if (hash01(seed+d*4.3) > 0.55) continue;
          const p = facePt(side, hash01(seed+d*6.1), 0.15+hash01(seed+d*8.9)*0.75);
          ctx.rect(p.x, p.y, 2, 2.6);
        }
        ctx.fill();
      }

      /* neon corner sign (city modes) */
      if (["city","delivery","police"].includes(S.mode) && hash01(seed+1.13) < 0.32 && hN > 60){
        const neon = ["#ff4d8d","#38e1ff","#ffb02e","#7CFC9a"][Math.floor(hash01(seed+1.29)*4)%4];
        const a = night ? 0.95 : cond==="sunset" || cond==="rain" ? 0.75 : 0.28;
        const x = nI.x + sgn*Math.max(2, 5*prN.p);
        const y0 = nI.y - hN*0.82, y1 = nI.y - hN*0.30;
        ctx.globalAlpha = a*0.30; ctx.fillStyle = neon;
        ctx.fillRect(x-Math.max(3,7*prN.p), y0, Math.max(6,14*prN.p), y1-y0);
        ctx.globalAlpha = a;
        ctx.fillRect(x-Math.max(1.2,2.2*prN.p), y0, Math.max(2.4,4.4*prN.p), y1-y0);
        ctx.globalAlpha = 1;
      }
      /* rooftop water tower */
      if (hM > 20 && hash01(seed+1.47) < 0.22 && hN > 70){
        const tx = lerp(nIT.x, fIT.x, 0.35), ty = lerp(nIT.y, fIT.y, 0.35);
        const tw = Math.max(7, 30*prN.p), th = tw*1.15;
        ctx.fillStyle = mixColor("#5a4632", fog, fogT);
        ctx.fillRect(tx-tw*0.32, ty-th*0.34, Math.max(1.5,tw*0.09), th*0.34);
        ctx.fillRect(tx+tw*0.23, ty-th*0.34, Math.max(1.5,tw*0.09), th*0.34);
        ctx.fillRect(tx-tw/2, ty-th, tw, th*0.68);
        ctx.beginPath();
        ctx.moveTo(tx-tw*0.58, ty-th); ctx.lineTo(tx+tw*0.58, ty-th); ctx.lineTo(tx, ty-th*1.32);
        ctx.closePath(); ctx.fill();
      }
      /* antenna + blinking beacon on tall blocks */
      if (hM > 26 && hash01(seed+1.61) < 0.4 && hN > 60){
        const ax = lerp(nIT.x, fIT.x, 0.6), ay = lerp(nIT.y, fIT.y, 0.6);
        const ah = Math.min(hN*0.22, 46*prN.p+8);
        ctx.strokeStyle = "rgba(15,20,28,.8)";
        ctx.lineWidth = Math.max(1, 2*prN.p);
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ay-ah); ctx.stroke();
        if (night || cond === "sunset"){
          ctx.globalAlpha = Math.sin(S.time*2.4 + seed) > 0 ? 0.95 : 0.18;
          ctx.fillStyle = "#ff453a";
          ctx.beginPath(); ctx.arc(ax, ay-ah, Math.max(1.6, 3*prN.p), 0, Math.PI*2); ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }
  }
}

function drawRoad(){
  const W = roadW, H = roadH, ctx = rctx;
  const E = eng();
  if ((S.photoMode && S.photoAngle !== "chase") || (S.replayActive && S.replayAngle !== "chase")){
    if (typeof drawPhotoScene === "function"){ drawPhotoScene(ctx, W, H); return; }
  }
  const cond = S.cond, night = cond === "night" || cond === "storm",
        rain = cond === "rain" || cond === "storm", snow = cond === "snow", foggy = cond === "fog";
  const speedKmh = Math.abs(S.speed) * 3.6;
  const vib = S.engineOn ? Math.sin(S.time*47) * (0.4 + clamp(S.rpm/E.redline,0,1)*1.1) : 0;
  const shakeX = (Math.random()-0.5) * S.shake * 9;
  const shakeY = (Math.random()-0.5) * S.shake * 7 + vib*0.5 - S.airY * H * 0.045;
  ctx.save();
  ctx.translate(shakeX, shakeY);

  const horizonBase = H * (S.mode === "hill" ? 0.40 : 0.455);
  const horizon = horizonBase + S.pitch * H * 0.5 + (S.airborne ? H*0.03 : 0);

  /* sky */
  const sky = ctx.createLinearGradient(0,0,0,horizon);
  if (cond === "day"){ sky.addColorStop(0,"#3a7bd5"); sky.addColorStop(0.7,"#9fd0f2"); sky.addColorStop(1,"#dff2fd"); }
  else if (night){ sky.addColorStop(0,"#050914"); sky.addColorStop(0.75,"#0d1830"); sky.addColorStop(1,"#1c2b4a"); }
  else if (cond === "storm"){ sky.addColorStop(0,"#141a26"); sky.addColorStop(0.7,"#232d3e"); sky.addColorStop(1,"#3a4658"); }
  else if (foggy){ sky.addColorStop(0,"#8d99a6"); sky.addColorStop(1,"#c3ccd4"); }
  else if (rain){ sky.addColorStop(0,"#2c3542"); sky.addColorStop(1,"#5a6675"); }
  else if (snow){ sky.addColorStop(0,"#8fa5ba"); sky.addColorStop(1,"#d7e3ee"); }
  else { sky.addColorStop(0,"#16233c"); sky.addColorStop(0.55,"#3a3f63"); sky.addColorStop(0.85,"#b45a3c"); sky.addColorStop(1,"#e88a4a"); }
  ctx.fillStyle = sky; ctx.fillRect(-16,-16,W+32,horizon+16);
  if (night || cond === "sunset"){
    ctx.fillStyle = "rgba(255,255,255,.7)";
    for (let i=0;i<60;i++){
      ctx.globalAlpha = (night ? 0.5 : 0.28) + ((i*37)%10)/22;
      ctx.fillRect((i*173.3)%W, (i*97.7)%(H*0.26), 1.6, 1.6);
    }
    ctx.globalAlpha = 1;
  }
  if (!night && cond !== "fog"){
    for (let i=0;i<11;i++){
      const cw = W*(0.10+hash01(i*3.3)*0.15), ch = H*(0.010+hash01(i*5.1)*0.014);
      const cx = ((hash01(i*7.7)*1.3 - (S.distance*0.0016*(1+i*0.12))%1.3 + 1.3)%1.3 - 0.15)*W;
      const cy = H*(0.03+hash01(i*9.4)*0.17);
      const cg = ctx.createRadialGradient(cx,cy,1,cx,cy,cw*0.55);
      const cloudCol = cond==="day" ? "255,255,255" : cond==="rain"||cond==="storm" ? "70,80,95" : "255,190,150";
      cg.addColorStop(0,"rgba("+cloudCol+","+(cond==="day"?0.34:0.20)+")");
      cg.addColorStop(0.7,"rgba("+cloudCol+",0.08)");
      cg.addColorStop(1,"rgba("+cloudCol+",0)");
      ctx.fillStyle = cg;
      ctx.save();
      ctx.translate(cx,cy); ctx.scale(1, ch*3.4/(cw*0.55));
      ctx.fillStyle = cg;
      ctx.fillRect(-cw*0.55,-cw*0.55,cw*1.1,cw*1.1);
      ctx.restore();
    }
  }
  if (night){ /* moon */
    ctx.beginPath(); ctx.arc(W*0.82, H*0.11, H*0.032, 0, Math.PI*2);
    ctx.fillStyle = "#e8eef7"; ctx.fill();
    ctx.beginPath(); ctx.arc(W*0.835, H*0.10, H*0.028, 0, Math.PI*2);
    ctx.fillStyle = "#0a1428"; ctx.fill();
  } else if (cond === "sunset" || cond === "day"){
    const sunX = W*0.72, sunY = cond === "day" ? H*0.12 : horizon - H*0.055;
    const glow = ctx.createRadialGradient(sunX,sunY,4,sunX,sunY,H*0.36);
    glow.addColorStop(0, cond==="day" ? "rgba(255,246,200,.95)" : "rgba(255,196,110,.85)");
    glow.addColorStop(0.25,"rgba(255,170,90,.28)"); glow.addColorStop(1,"rgba(255,150,80,0)");
    ctx.fillStyle = glow; ctx.fillRect(sunX-H*0.38, sunY-H*0.38, H*0.76, H*0.76);
    ctx.beginPath(); ctx.arc(sunX,sunY,H*0.038,0,Math.PI*2);
    ctx.fillStyle = cond==="day" ? "#fff7d6" : "#ffd9a0"; ctx.fill();
  }

  /* distant hills / skyline */
  const par = (S.distance*0.6) % W;
  if (S.mode !== "city"){
    const ridge = (amp, base, parF, col, seedOff)=>{
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(-16,horizon+2);
      const n = 14, off = (par*parF) % (W/n);
      let prev = null;
      for (let i=0;i<=n;i++){
        const idx = i + Math.floor(par*parF/(W/n)) + seedOff;
        const px = (i/n)*(W+32) - 16 - off;
        const py = horizon - base*H - amp*H*(0.35+0.65*hash01(idx*3.71+seedOff));
        if (prev) ctx.quadraticCurveTo(prev.x, prev.y, (prev.x+px)/2, (prev.y+py)/2);
        else ctx.lineTo(px,py);
        prev = {x:px,y:py};
      }
      ctx.lineTo(W+16,horizon+2); ctx.closePath(); ctx.fill();
    };
    ridge(0.20, 0.015, 0.05, night ? "#141e33" : snow ? "#c2d2e2" : rain ? "#4c5866" : cond==="day" ? "#8fb0d0" : "#54405e", 40);
    ridge(0.13, 0.0, 0.12, night ? "#0d1322" : snow ? "#aebfd2" : rain ? "#3d4756" : cond==="day" ? "#5b7fa6" : "#322a44", 7);
    if (cond === "sunset" || cond === "day"){
      ctx.fillStyle = cond==="day" ? "rgba(255,246,200,.10)" : "rgba(255,170,100,.14)";
      ctx.fillRect(-16, horizon-H*0.16, W+32, H*0.16);
    }
  }

  /* distant skyline, slowest parallax layer */
  drawSkyline(ctx, W, H, horizon);

  /* ground */
  const floor = ctx.createLinearGradient(0,horizon,0,H);
  if (snow){ floor.addColorStop(0,"#dbe6f0"); floor.addColorStop(1,"#b9c9da"); }
  else if (S.mode === "city"){ floor.addColorStop(0, night?"#1a1f28":"#4b5058"); floor.addColorStop(1, night?"#11151c":"#33373e"); }
  else if (S.mode === "freeroam"){ floor.addColorStop(0, night?"#14231a":"#3f6b35"); floor.addColorStop(1, night?"#0d1811":"#2a4a24"); }
  else if (night){ floor.addColorStop(0,"#241c20"); floor.addColorStop(1,"#120e12"); }
  else if (rain){ floor.addColorStop(0,"#4c4238"); floor.addColorStop(1,"#2e2822"); }
  else if (S.mode === "coast" || S.mode === "drawbridge"){ floor.addColorStop(0,"#d9bd8a"); floor.addColorStop(1,"#a8895c"); }
  else if (S.mode === "mountain" || S.mode === "touge" || S.mode === "rally"){ floor.addColorStop(0, night?"#1c2420":"#4c5a4a"); floor.addColorStop(1, night?"#10160f":"#33402f"); }
  else if (S.mode === "offroad"){ floor.addColorStop(0,"#8a6a44"); floor.addColorStop(1,"#5d452a"); }
  else if (S.mode === "runway"){ floor.addColorStop(0,"#6d7a68"); floor.addColorStop(1,"#4c584a"); }
  else if (S.mode === "meet" || S.mode === "mechanic" || S.mode === "monster" || S.mode === "stunt"){ floor.addColorStop(0, night?"#1a1f28":"#555b63"); floor.addColorStop(1, night?"#11151c":"#3a3f46"); }
  else if (foggy){ floor.addColorStop(0,"#9aa6b1"); floor.addColorStop(1,"#78848f"); }
  else if (cond === "day"){ floor.addColorStop(0,"#b07a4e"); floor.addColorStop(1,"#7d5433"); }
  else { floor.addColorStop(0,"#7a4a34"); floor.addColorStop(0.4,"#5d3a2c"); floor.addColorStop(1,"#3a2822"); }
  ctx.fillStyle = floor; ctx.fillRect(-16,horizon,W+32,H-horizon+16);
  const haze = ctx.createLinearGradient(0,horizon-H*0.05,0,horizon+H*0.10);
  const hazeCol = night ? "16,26,46" : cond==="day" ? "207,232,250" : rain||foggy ? "150,165,180" : "232,150,95";
  haze.addColorStop(0,"rgba("+hazeCol+",0)");
  haze.addColorStop(0.45,"rgba("+hazeCol+","+(foggy?0.55:0.30)+")");
  haze.addColorStop(1,"rgba("+hazeCol+",0)");
  ctx.fillStyle = haze; ctx.fillRect(-16,horizon-H*0.05,W+32,H*0.15);

  /* road projection */
  const latShift = S.camera === "chase" ? 0.62 : 1.0;
  const roadHalfScale = roadHalfScaleForMode();
  const curveNow = curveAt(S.distance);
  const project = z => {
    const p = 1 / (1 + Math.max(z,0) * 0.055);
    const half = (W*0.012 + W*0.47 * Math.pow(p,1.12)) * roadHalfScale;
    const bend = (curveAt(S.distance + Math.max(z,0)) - curveNow) * W * 0.055;
    return { y: horizon + (H-horizon)*p, half,
             cx: W/2 + bend*Math.pow(1-p,1.4) - S.lat*half*latShift, p };
  };
  const SEG = 6, baseSeg = Math.floor(S.distance/SEG), frac = S.distance - baseSeg*SEG;
  const strips = [];
  for (let i=26;i>=0;i--){
    const z0 = i*SEG - frac;
    strips.push({ i: baseSeg+i, a: project(Math.max(z0,0.01)), b: project(z0+SEG), z: z0 });
  }
  const quad = (a,b,offA,offB) => {
    ctx.beginPath();
    ctx.moveTo(a.cx+offA*a.half, a.y); ctx.lineTo(a.cx+offB*a.half, a.y);
    ctx.lineTo(b.cx+offB*b.half, b.y); ctx.lineTo(b.cx+offA*b.half, b.y);
    ctx.closePath(); ctx.fill();
  };
  for (const st of strips){
    const {a,b} = st, alt = ((st.i%2)+2)%2 === 0;
    if (["city","rushhour","taxi","ambulance","fire"].includes(S.mode)){
      ctx.fillStyle = alt ? "#565d68" : "#4d545f";       // sidewalk
      quad(a,b,-1.28,1.28);
    } else if (S.mode === "offroad" || S.mode === "rally"){
      ctx.fillStyle = alt ? "#7d5f3a" : "#86663f"; quad(a,b,-1.14,1.14);
    } else {
      ctx.fillStyle = snow ? (alt?"#e8eff6":"#dfe9f2") : night ? (alt?"#5e2a24":"#6b6f66") : alt ? "#9c463a" : "#b8b2a4";
      quad(a,b,-1.055,1.055);
    }
    ctx.fillStyle = S.mode === "offroad" || S.mode === "rally" ? (alt?"#6e5334":"#755a38")
      : S.mode === "runway" ? (alt?"#3c4148":"#424852")
      : snow ? (alt?"#9fb2c4":"#a9bccf")
      : rain ? (alt?"#232830":"#272d36")
      : night ? (alt?"#1d2129":"#21262f")
      : alt ? "#2e333b" : "#333942";
    const roadFill = ctx.fillStyle;
    if (["city","rushhour","taxi","drive","delivery","police","parking"].includes(S.mode)){
      ctx.fillStyle = night ? (alt?"#2b2f36":"#262b32") : rain ? (alt?"#3d434b":"#373e46") : (alt?"#6a6258":"#625a50");
      quad(a,b,-1.42,-1.055); quad(a,b,1.055,1.42);
      ctx.fillStyle = "rgba(0,0,0,.18)";
      quad(a,b,-1.24,-1.225); quad(a,b,1.225,1.24);
    }
    ctx.fillStyle = roadFill;
    quad(a,b,-1,1);
    if (S.mode !== "offroad" && S.mode !== "rally"){
      ctx.fillStyle = rain ? "rgba(6,9,13,.34)" : "rgba(8,10,13,.20)";
      for (const off of [-0.55,-0.13,0.13,0.55]) quad(a,b,off-0.085,off+0.085);
      ctx.fillStyle = "rgba(255,255,255,.045)";
      quad(a,b,-0.34,-0.30); quad(a,b,0.30,0.34);
      if (rain){
        ctx.fillStyle = "rgba(170,205,240,.13)";
        quad(a,b,-0.20,0.20);
      }
      if (night && ["city","rushhour","taxi","drive","highway","weave"].includes(S.mode)){
        const pool = Math.max(0, Math.sin((st.i%6)/6*Math.PI));
        if (pool > 0.25){
          ctx.fillStyle = "rgba(255,214,150," + (0.10*pool) + ")";
          quad(a,b,-0.92,0.92);
        }
      }
    }
    if (S.mode === "runway" && st.i % 4 === 0){ ctx.fillStyle = "rgba(255,255,255,.92)"; quad(a,b,-0.045,0.045); }
    if (S.mode === "highway"){ ctx.fillStyle = "rgba(240,244,248,.55)"; quad(a,b,-1.02,-0.99); quad(a,b,0.99,1.02); }
    if (rain){ ctx.fillStyle = "rgba(160,190,230,.10)"; quad(a,b,-0.7,0.7); }  // wet sheen
    ctx.fillStyle = snow ? "rgba(255,255,255,.5)" : "rgba(240,244,248,.85)";
    quad(a,b,-0.985,-0.94); quad(a,b,0.94,0.985);
    if (alt && S.mode !== "runway" && S.mode !== "offroad"){
      const worn = 0.62 + hash01(st.i*7.13)*0.34;
      ctx.fillStyle = snow ? "rgba(255,214,120,.5)" : "rgba(255,222,150," + (0.88*worn) + ")";
      const dashOffs = S.mode === "highway" ? [-0.72,0,0.72] : [-0.34,0,0.34];
      for (const off of dashOffs) quad(a,b,off-0.014,off+0.014);
    }
    /* drag / delivery finish line + top-speed markers */
    const segDist = st.i * SEG;
    if ((S.mode === "drag" && Math.abs(segDist-402) < 3) ||
        (S.mode === "delivery" && Math.abs(segDist-900) < 3) ||
        (S.mode === "topspeed" && segDist > 0 && segDist % 500 < SEG)){
      ctx.fillStyle = "rgba(255,255,255,.9)";
      for (let k=0;k<8;k++) if (k%2===0) quad(a,b,-1+k*0.25,-0.75+k*0.25);
    }
    /* rain puddles */
    if (rain && segDist % 137 < SEG && segDist > 40){
      const pLat = [-0.66,0,0.66][Math.abs(Math.round(segDist/137))%3];
      const pr = project(st.z + 3);
      ctx.fillStyle = "rgba(140,180,235,.5)";
      ctx.beginPath();
      ctx.ellipse(pr.cx + pLat*pr.half, pr.y, pr.half*0.42, Math.max(2, 14*pr.p), 0, 0, Math.PI*2);
      ctx.fill();
    }
    /* parking box (behind start, drawn when reversing toward it) */
    if (S.mode === "parking" && segDist < -6 && segDist > -24){
      ctx.fillStyle = S.parkDone ? "rgba(53,208,127,.55)" : "rgba(53,208,127,.30)";
      quad(a,b,0.42,1.28);
    }
  }

  /* buildings along both sides of the road (projected boxes, far to near) */
  drawBuildings(ctx, project, W, H, horizon, roadHalfScale);
  if (typeof drawModeScenery === "function") drawModeScenery(ctx, project, W, H, horizon);
  if (typeof drawSkidMarks === "function") drawSkidMarks(ctx, project);

  /* roadside: posts, cacti, lights, signs, ramps */
  for (let i=22;i>=0;i--){
    const segIdx = baseSeg + i;
    const z = i*SEG*2 - (S.distance - Math.floor(S.distance/(SEG*2))*SEG*2);
    if (z < 0.4) continue;
    const pr = project(z);
    if (["city","rushhour","taxi","drive","highway","weave","delivery","police"].includes(S.mode) && segIdx % 2 === 0){
      const postH = 64*pr.p+2;
      const lampOn = night || rain || cond === "sunset";
      for (const sgn of [-1,1]){
        const px = pr.cx + sgn*pr.half*1.16;
        const armX = px - sgn*pr.half*0.20;
        ctx.strokeStyle = night ? "#161c26" : "#2c333e";
        ctx.lineWidth = Math.max(1.4, 3.4*pr.p); ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(px, pr.y);
        ctx.lineTo(px, pr.y-postH);
        ctx.quadraticCurveTo(px, pr.y-postH-Math.max(2,7*pr.p), armX, pr.y-postH-Math.max(2,6*pr.p));
        ctx.stroke();
        ctx.fillStyle = "#11161e";
        ctx.beginPath();
        ctx.ellipse(armX, pr.y-postH-Math.max(2,6*pr.p), Math.max(2.5,8*pr.p), Math.max(1.4,3.4*pr.p), 0, 0, Math.PI*2);
        ctx.fill();
        if (lampOn){
          const ly = pr.y-postH-Math.max(2,5*pr.p);
          const lg = ctx.createRadialGradient(armX,ly,1,armX,ly,38*pr.p+5);
          lg.addColorStop(0,"rgba(255,224,160,.70)");
          lg.addColorStop(0.25,"rgba(255,214,150,.22)");
          lg.addColorStop(1,"rgba(255,214,150,0)");
          ctx.fillStyle = lg;
          ctx.fillRect(armX-42*pr.p-5, ly-42*pr.p-5, 84*pr.p+10, 84*pr.p+10);
          ctx.fillStyle = "#fff3cf";
          ctx.beginPath(); ctx.ellipse(armX,ly,Math.max(1.8,5*pr.p),Math.max(1,2.2*pr.p),0,0,Math.PI*2); ctx.fill();
          const poolG = ctx.createRadialGradient(armX,pr.y,1,armX,pr.y,pr.half*0.42);
          poolG.addColorStop(0,"rgba(255,220,160,"+(night?0.20:0.10)+")");
          poolG.addColorStop(1,"rgba(255,220,160,0)");
          ctx.fillStyle = poolG;
          ctx.beginPath(); ctx.ellipse(armX,pr.y,pr.half*0.42,Math.max(2,16*pr.p),0,0,Math.PI*2); ctx.fill();
          if (rain){
            ctx.fillStyle = "rgba(255,220,160,.16)";
            ctx.fillRect(armX-Math.max(1.5,4*pr.p), pr.y, Math.max(3,8*pr.p), Math.max(6,44*pr.p));
          }
        }
      }
      if (S.mode !== "city" && S.mode !== "rushhour"){
        const postH2 = 22*pr.p+1.5, postW = Math.max(1,4.4*pr.p);
        for (const sgn of [-1,1]){
          const px = pr.cx + sgn*pr.half*1.10;
          ctx.fillStyle = "#22262e";
          ctx.fillRect(px-postW/2, pr.y-postH2, postW, postH2);
          ctx.fillStyle = sgn<0 ? "#ff5a4a" : "#ffd9a0";
          ctx.fillRect(px-postW/2, pr.y-postH2, postW, Math.max(1.4,postH2*0.22));
        }
      }
    } else {
      const postH = 26*pr.p+1.5, postW = Math.max(1,5*pr.p);
      for (const sgn of [-1,1]){
        const px = pr.cx + sgn*pr.half*1.22;
        ctx.fillStyle = "#1d1a24";
        ctx.fillRect(px-postW/2, pr.y-postH, postW, postH);
        ctx.fillStyle = sgn<0 ? "#ff5a4a" : "#ffd9a0";
        ctx.fillRect(px-postW/2, pr.y-postH, postW, Math.max(1.4,postH*0.2));
      }
      if (((segIdx*7)%5)===0 && S.mode !== "freeroam"){
        const pr2 = project(z+3), sgn = (segIdx%2===0)?-1:1;
        const px = pr2.cx + sgn*pr2.half*1.75, ch = 64*pr2.p+2, cw = Math.max(1.5,9*pr2.p);
        ctx.fillStyle = snow ? "#33503e" : "#1e3328";
        ctx.fillRect(px-cw/2, pr2.y-ch, cw, ch);
        ctx.fillRect(px-cw*1.5, pr2.y-ch*0.72, cw*0.8, ch*0.34);
        ctx.fillRect(px+cw*0.7, pr2.y-ch*0.82, cw*0.8, ch*0.42);
      }
      if (S.mode === "freeroam" && ((segIdx*11)%4)===0){
        const pr2 = project(z+4), sgn = (segIdx%2===0)?-1:1;
        const px = pr2.cx + sgn*pr2.half*1.9, th = 90*pr2.p+3;
        ctx.fillStyle = "#4a3520"; ctx.fillRect(px-3*pr2.p, pr2.y-th*0.4, Math.max(2,6*pr2.p), th*0.4);
        ctx.fillStyle = night ? "#16301e" : "#2c5a33";
        ctx.beginPath(); ctx.arc(px, pr2.y-th*0.62, th*0.34, 0, Math.PI*2); ctx.fill();
      }
    }
  }
  /* city traffic light + stop sign ahead */
  if (S.mode === "city"){
    const lightIdx = Math.floor(S.distance/220);
    const lz = lightIdx*220 + 180 - S.distance;
    if (lz > 2 && lz < 170){
      const pr = project(lz), ph = 120*pr.p+4;
      const px = pr.cx + pr.half*1.14;
      ctx.fillStyle = "#1c2129"; ctx.fillRect(px-2*pr.p, pr.y-ph, Math.max(2,4*pr.p), ph);
      const phase = (S.time + lightIdx*3) % 12;
      const lamp = phase < 6 ? 2 : phase < 8 ? 1 : 0;   // 0 red 1 amber 2 green
      const boxW = Math.max(7, 17*pr.p), boxH = boxW*2.7;
      ctx.fillStyle = "#11151c"; ctx.fillRect(px-boxW/2, pr.y-ph-boxH, boxW, boxH);
      ["#ff453a","#ffb02e","#35d07f"].forEach((col,idx)=>{
        ctx.beginPath();
        ctx.arc(px, pr.y-ph-boxH + boxH*(0.2+idx*0.3), boxW*0.30, 0, Math.PI*2);
        ctx.fillStyle = idx === lamp ? col : "rgba(255,255,255,.14)";
        ctx.fill();
      });
    }
    const sz = Math.floor(S.distance/330)*330 + 260 - S.distance;
    if (sz > 2 && sz < 150){
      const pr = project(sz), ph = 74*pr.p+3, px = pr.cx - pr.half*1.14;
      ctx.fillStyle = "#39424f"; ctx.fillRect(px-1.5*pr.p, pr.y-ph, Math.max(1.5,3*pr.p), ph);
      ctx.fillStyle = "#c81e1e";
      ctx.beginPath();
      for (let k=0;k<8;k++){
        const a = k/8*Math.PI*2 + Math.PI/8, rr = Math.max(5,17*pr.p);
        const vx = px + Math.cos(a)*rr, vy = pr.y-ph + Math.sin(a)*rr;
        k===0 ? ctx.moveTo(vx,vy) : ctx.lineTo(vx,vy);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "700 " + Math.max(5,11*pr.p) + "px sans-serif";
      ctx.textAlign = "center"; ctx.fillText("STOP", px, pr.y-ph+4*pr.p);
    }
  }
  /* free roam ramp ahead */
  if (S.mode === "freeroam"){
    const rampIdx = Math.floor(S.distance/190);
    const rz = rampIdx*190 + 120 - S.distance;
    if (rz > 1 && rz < 170){
      const rampLat = [-0.8,0.2,0.9][Math.abs(rampIdx)%3];
      const pr = project(rz), rw = pr.half*0.62, rh = 46*pr.p+2;
      const rx = pr.cx + rampLat*pr.half;
      ctx.fillStyle = "#8a5a2b";
      ctx.beginPath();
      ctx.moveTo(rx-rw/2, pr.y); ctx.lineTo(rx+rw/2, pr.y);
      ctx.lineTo(rx+rw/2, pr.y-rh); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffb02e";
      ctx.fillRect(rx-rw/2, pr.y-rh*0.32, rw, Math.max(2,rh*0.14));
    }
  }
  /* hill grade sign */
  if (S.mode === "hill"){
    const sz = Math.floor(S.distance/260)*260 + 200 - S.distance;
    if (sz > 2 && sz < 150){
      const pr = project(sz), ph = 80*pr.p+3, px = pr.cx + pr.half*1.2;
      ctx.fillStyle = "#39424f"; ctx.fillRect(px-1.5*pr.p, pr.y-ph, Math.max(1.5,3*pr.p), ph);
      ctx.fillStyle = "#eab308";
      ctx.save(); ctx.translate(px, pr.y-ph); ctx.rotate(Math.PI/4);
      const ss = Math.max(9, 26*pr.p); ctx.fillRect(-ss/2,-ss/2,ss,ss); ctx.restore();
      ctx.fillStyle = "#111"; ctx.font = "700 " + Math.max(6,12*pr.p) + "px sans-serif";
      ctx.textAlign = "center"; ctx.fillText("17%", px, pr.y-ph+4*pr.p);
    }
  }

  if (typeof drawModeActors === "function") drawModeActors(ctx, project, W, H, horizon);
  /* ghost car (drag) */
  if (S.mode === "drag" && (S.dragState === "green" || S.dragState === "staging" || S.dragState === "lights")){
    const rel = S.ghostDist - S.distance;
    if (rel > -6 && rel < 220){
      const pr = project(Math.max(rel, 0.5));
      const gw = pr.half * 0.52;
      drawCarRear(ctx, pr.cx + (-0.55)*pr.half, pr.y, gw, "#7dd3fc",
        { alpha:0.45, spoiler:true, plate:"GHOST", wheelIdx:0, style:"jdm", spin:S.ghostDist/0.33 });
    }
  }
  /* traffic cars, far to near */
  const sorted = S.traffic.slice().sort((a,b)=>b.dist-a.dist);
  for (const c of sorted){
    const rel = c.dist - S.distance;
    if (rel < -8 || rel > 240) continue;
    const pr = project(Math.max(rel,0.5));
    drawCarRear(ctx, pr.cx + c.lat*pr.half, pr.y, pr.half*0.54*c.w, c.color,
      { spoiler:c.style==="supercar"||c.style==="jdm", plate:"", wheelIdx:c.wheelIdx||0, style:c.style,
        brake:c.brakeLight, signal:c.signal, spin:c.wheelSpin, night, speed:c.speed,
        damage:c.hit ? 42 : 0, dirt:0.12 });
  }

  /* headlight beam */
  if (night || rain || foggy || S.inTunnel){
    const beam = ctx.createLinearGradient(0,H,0,horizon);
    beam.addColorStop(0,"rgba(255,240,190,.20)"); beam.addColorStop(1,"rgba(255,240,190,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(W*0.30,H); ctx.lineTo(W*0.44,horizon+H*0.06);
    ctx.lineTo(W*0.56,horizon+H*0.06); ctx.lineTo(W*0.70,H);
    ctx.closePath(); ctx.fill();
  }

  /* tunnel interior */
  if (S.inTunnel){
    ctx.fillStyle = "rgba(5,7,11,.55)"; ctx.fillRect(-16,-16,W+32,horizon+16);
    for (let i=9;i>=0;i--){
      const z = i*16 - (S.distance % 16);
      if (z < 1) continue;
      const pr = project(z);
      ctx.strokeStyle = "rgba(120,135,160," + clamp(pr.p*1.4,0.12,0.9) + ")";
      ctx.lineWidth = Math.max(2, 26*pr.p);
      ctx.beginPath();
      ctx.ellipse(pr.cx, pr.y, pr.half*1.35, (pr.y-horizon)*1.55 + H*0.10, 0, Math.PI, Math.PI*2);
      ctx.stroke();
      /* ceiling light */
      ctx.fillStyle = "rgba(255,226,160,.95)";
      ctx.beginPath();
      ctx.ellipse(pr.cx, horizon - H*0.02 - (1-pr.p)*H*0.05, Math.max(2,26*pr.p), Math.max(1.5,6*pr.p), 0, 0, Math.PI*2);
      ctx.fill();
    }
  }

  /* smoke */
  if (S.slip > 0.3 && Math.random() < S.slip){
    smoke.push({ x: W/2 + (Math.random()-0.5)*W*0.36, y: H*0.94,
                 r: 12+Math.random()*20, life: 1, vx:(Math.random()-0.5)*36 });
  }
  for (let i=smoke.length-1;i>=0;i--){
    const p = smoke[i];
    p.life -= 0.016; p.r += 1.5; p.x += p.vx*0.016; p.y -= 0.7;
    if (p.life<=0){ smoke.splice(i,1); continue; }
    ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
    ctx.fillStyle = p.dark ? "rgba(28,30,34," + (0.42*p.life) + ")" : "rgba(205,212,220," + (0.20*p.life) + ")"; ctx.fill();
  }

  /* player car / cockpit / hood */
  const paint = S.look.paint;
  if (S.camera === "roof"){
    const carLen = Math.min(H*0.62, W*0.52);
    drawCarTop(ctx, W/2 + S.lat*W*0.14, H*0.80, carLen, paint, { yaw:S.yaw*0.55 });
    drawFlames(ctx, W/2-carLen*0.16, H*0.80+carLen*0.52, carLen);
    drawFlames(ctx, W/2+carLen*0.16, H*0.80+carLen*0.52, carLen);
  } else if (S.camera === "bumper"){
    if (typeof drawWindshieldFx === "function") drawWindshieldFx(ctx,W,H);
  } else if (S.camera === "chase" || S.camera === "chasefar"){
    const carW = Math.min(W*(S.camera==="chasefar"?0.30:0.42), S.camera==="chasefar"?220:308) * BODIES[S.bodyIdx].w;
    const carX = W/2 + S.lat * W * 0.16 + S.steer * 7;
    const carY = H*0.99 - S.airY * H*0.05;
    drawFlames(ctx, carX - carW*0.30, carY - carW*0.105, carW);
    drawFlames(ctx, carX + carW*0.30, carY - carW*0.105, carW);
    drawCarRear(ctx, carX, carY, carW, paint,
      { spoiler:S.spoiler, wheelIdx:0, brake:S.brake>0.15, yaw:S.yaw, pitch:S.pitch,
        roll:S.roll, steer:S.steer, style:BODIES[S.bodyIdx].style, plate:"MERK-1", player:true, night,
        signal:S.signal, hazard:S.hazard, reverse:effGear()<0, damage:S.damage, dirt:S.dirtLevel||0,
        topDown:S.topDown, rollCage:S.rollCage, underglow:S.look.glow ? S.look.glowCol : null,
        beacons:S.mode==="ambulance"||S.mode==="fire", headlightOut:S.headlightOut, hydraulics:S.hydraulicsOn,
        flip:S.airborne ? S.flip : 0 });
  } else if (S.camera === "hood"){
    const hoodY = H*0.80 + vib*0.6 - S.pitch*H*0.30;
    const envH = carEnv({night});
    const PSH = paintSet(paint, envH);
    const hoodPath = () => {
      ctx.beginPath();
      ctx.moveTo(W*0.02,H+16); ctx.lineTo(W*0.17,hoodY+H*0.015);
      ctx.quadraticCurveTo(W*0.30,hoodY-H*0.045,W*0.50,hoodY-H*0.045);
      ctx.quadraticCurveTo(W*0.70,hoodY-H*0.045,W*0.83,hoodY+H*0.015);
      ctx.lineTo(W*0.98,H+16); ctx.closePath();
    };
    const hoodGrad = ctx.createLinearGradient(0,hoodY-H*0.05,0,H);
    hoodGrad.addColorStop(0, PSH.hi); hoodGrad.addColorStop(0.30, PSH.top);
    hoodGrad.addColorStop(0.68, PSH.mid); hoodGrad.addColorStop(1, PSH.deep);
    hoodPath(); ctx.fillStyle = hoodGrad; ctx.fill();
    ctx.save(); hoodPath(); ctx.clip();
    for (const sgn of [-1,1]){ /* fender crown specular + valley shadow */
      const fg = ctx.createLinearGradient(W/2+sgn*W*0.10,0,W/2+sgn*W*0.48,0);
      fg.addColorStop(0,"rgba(0,0,0,.20)");
      fg.addColorStop(0.55, rgbaOf(envH.sun,0.26*envH.spec));
      fg.addColorStop(0.82, rgbaOf(envH.sky,0.14*envH.spec));
      fg.addColorStop(1,"rgba(0,0,0,.34)");
      ctx.fillStyle = fg;
      ctx.fillRect(sgn<0?0:W/2, hoodY-H*0.06, W/2, H-hoodY+H*0.08);
    }
    /* sky reflection band across the bonnet */
    const skyBand = ctx.createLinearGradient(0,hoodY-H*0.05,0,hoodY+H*0.10);
    skyBand.addColorStop(0, rgbaOf(envH.sky, night?0.20:0.36));
    skyBand.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle = skyBand; ctx.fillRect(0,hoodY-H*0.05,W,H*0.15);
    ctx.restore();
    clearcoat(ctx, hoodPath, envH, W*0.62, 1.2);
    if (envH.wet) wetDroplets(ctx, W*0.55, hoodY, H*0.97, W*0.36, 34);
    /* fender peaks, centre creases, scoop/vents */
    ctx.strokeStyle = "rgba(255,255,255,.38)"; ctx.lineWidth = 2;
    for (const fx of [0.20,0.80]){
      ctx.beginPath(); ctx.moveTo(W*fx,hoodY+H*0.01);
      ctx.quadraticCurveTo(W*(fx+(fx<0.5?0.035:-0.035)),hoodY+H*0.10,W*(fx+(fx<0.5?-0.07:0.07)),H);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(0,0,0,.30)";
    for (const fx of [0.40,0.60]){
      ctx.beginPath(); ctx.moveTo(W*fx,hoodY-H*0.038); ctx.lineTo(W*(fx+(fx<0.5?-0.045:0.045)),H); ctx.stroke();
    }
    if (["muscle","supercar"].includes(BODIES[S.bodyIdx].style)){
      ctx.fillStyle = "rgba(8,11,16,.88)";
      ctx.beginPath(); ctx.roundRect(W*0.43,hoodY+H*0.015,W*0.14,H*0.045,8); ctx.fill();
    }
    /* headlight tops + DRL */
    for (const sgn of [-1,1]){
      const hx = W/2 + sgn*W*0.315;
      ctx.fillStyle = "#10151e";
      ctx.beginPath(); ctx.roundRect(hx-W*0.058,hoodY-H*0.010,W*0.116,H*0.024,7); ctx.fill();
      ctx.fillStyle = night ? "#fff3cf" : "#a9c8e2";
      ctx.beginPath(); ctx.roundRect(hx-W*0.050,hoodY-H*0.005,W*0.10,H*0.012,5); ctx.fill();
    }
    /* mirrors at the edges (same housing/glass as chase view) */
    for (const sgn of [-1,1]){
      const sig = S.hazard || (S.signal && Math.sign(S.signal) === sgn);
      drawMirror(ctx, W/2 + sgn*W*0.468, H*0.66, W*0.44, sgn, paint, envH, true, sig);
    }
    if (night){ /* streetlight streaks on the paint */
      const ph = (S.distance*0.14)%1;
      ctx.fillStyle = "rgba(255,214,150,"+(0.16*Math.sin(ph*Math.PI))+")";
      ctx.fillRect(W*0.18, hoodY+H*0.02+ph*H*0.12, W*0.64, H*0.022);
    }
    if (typeof drawWindshieldFx === "function") drawWindshieldFx(ctx,W,H);
    drawFlames(ctx, W*0.16, H*0.97, W*0.5);
    drawFlames(ctx, W*0.84, H*0.97, W*0.5);
  } else {
    drawCockpit(ctx, W, H, paint, vib);
  }

  /* weather particles */
  if (typeof drawWeatherOverlay === "function") drawWeatherOverlay(ctx,W,H,horizon);
  if (rain){
    ctx.strokeStyle = "rgba(180,205,240,.5)"; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i=0;i<(cond==="storm"?130:70);i++){
      const rx = (i*137.5 + S.time*260) % (W+60) - 30;
      const ry = (i*211.3 + S.time*720) % (H+40) - 20;
      ctx.moveTo(rx, ry); ctx.lineTo(rx-5, ry+17);
    }
    ctx.stroke();
  }
  if (snow){
    ctx.fillStyle = "rgba(255,255,255,.9)";
    for (let i=0;i<80;i++){
      const sx = (i*149.7 + Math.sin(S.time*1.3+i)*22 + S.time*36) % (W+20) - 10;
      const sy = (i*197.9 + S.time*95) % (H+20) - 10;
      ctx.beginPath(); ctx.arc(sx, sy, 1.6 + (i%3), 0, Math.PI*2); ctx.fill();
    }
  }

  /* parking mini-map */
  if (S.mode === "parking"){
    const mw = Math.min(150, W*0.34), mh = mw*0.78, mx = W-mw-12, my = 46;
    ctx.fillStyle = "rgba(8,11,16,.78)";
    ctx.beginPath(); ctx.roundRect(mx,my,mw,mh,10); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 1; ctx.stroke();
    const mapX = lat => mx + mw/2 + lat*mw*0.30;
    const mapY = dist => my + mh*0.30 - dist*mh*0.020;
    ctx.fillStyle = "#2e333b"; ctx.fillRect(mx+mw*0.16, my+6, mw*0.68, mh-12);
    ctx.fillStyle = S.parkDone ? "rgba(53,208,127,.85)" : "rgba(53,208,127,.45)";
    ctx.fillRect(mapX(0.42), mapY(-9), mw*0.26, mh*0.20);
    ctx.fillStyle = "#fff"; ctx.font = "700 9px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("PARK HERE", mapX(0.85), mapY(-14)+3);
    ctx.save();
    ctx.translate(mapX(S.lat), mapY(S.distance));
    ctx.rotate(-S.yaw*0.6);
    ctx.fillStyle = paint;
    ctx.beginPath(); ctx.roundRect(-6,-10,12,20,3); ctx.fill();
    ctx.fillStyle = "#0d1420"; ctx.fillRect(-4,-5,8,7);
    ctx.restore();
  }

  /* vignette + speed streaks */
  const vig = ctx.createRadialGradient(W/2,H*0.52,H*0.34,W/2,H*0.52,W*0.72);
  vig.addColorStop(0,"rgba(0,0,0,0)"); vig.addColorStop(1,"rgba(4,6,10,.45)");
  ctx.fillStyle = vig; ctx.fillRect(-16,-16,W+32,H+32);
  if (speedKmh > 115){
    ctx.strokeStyle = "rgba(255,255,255," + clamp((speedKmh-115)/260,0,0.32) + ")";
    ctx.lineWidth = 2;
    for (let i=0;i<9;i++){
      const sy = ((i*89.3 + S.time*640*(1+i*0.13)) % H);
      const sx = i%2 ? W*0.045 : W*0.955;
      ctx.beginPath(); ctx.moveTo(sx,sy);
      ctx.lineTo(sx + (i%2?-1:1)*6, sy + 34 + speedKmh*0.22); ctx.stroke();
    }
  }
  ctx.restore();
}
function drawFlames(ctx, x, y, scale){
  for (let i=flames.length-1;i>=0;i--){
    const f = flames[i];
    if (f.side !== (x < roadW/2 ? -1 : 1) && flames.length > 4) continue;
    f.life -= 0.045;
    if (f.life <= 0){ flames.splice(i,1); continue; }
    const r = f.r * clamp(scale/300, 0.5, 1.4) * (1.6 - f.life);
    const g = ctx.createRadialGradient(x + f.x*40, y + f.y*20, 1, x + f.x*40, y + f.y*20, r);
    const blue = (f.hue||0) > 0.72;
    g.addColorStop(0, blue ? "rgba(210,235,255,"+(0.95*f.life)+")" : "rgba(255,240,190," + (0.95*f.life) + ")");
    g.addColorStop(0.4, blue ? "rgba(70,140,255,"+(0.8*f.life)+")" : "rgba(255,140,40," + (0.8*f.life) + ")");
    g.addColorStop(1, blue ? "rgba(40,60,220,0)" : "rgba(220,40,20,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x + f.x*40, y + f.y*20, r, 0, Math.PI*2); ctx.fill();
  }
}
function drawCockpit(ctx, W, H, paint, vib){
  const envC = carEnv({});
  /* hood visible through the windshield base, in body colour */
  const hoodBaseY = H*0.735 + vib*0.4;
  const PS = paintSet(paint, envC);
  const hoodG = ctx.createLinearGradient(0,hoodBaseY-H*0.05,0,hoodBaseY+H*0.05);
  hoodG.addColorStop(0, PS.hi); hoodG.addColorStop(0.6, PS.top); hoodG.addColorStop(1, PS.low);
  ctx.fillStyle = hoodG;
  ctx.beginPath();
  ctx.moveTo(W*0.10,hoodBaseY+H*0.05);
  ctx.quadraticCurveTo(W*0.24,hoodBaseY-H*0.045,W*0.50,hoodBaseY-H*0.045);
  ctx.quadraticCurveTo(W*0.76,hoodBaseY-H*0.045,W*0.90,hoodBaseY+H*0.05);
  ctx.closePath(); ctx.fill();
  for (const sgn of [-1,1]){
    ctx.strokeStyle = "rgba(255,255,255,"+(0.30*envC.spec+0.08)+")"; ctx.lineWidth = 2; ctx.lineCap="round";
    ctx.beginPath();
    ctx.moveTo(W/2+sgn*W*0.30,hoodBaseY-H*0.028);
    ctx.quadraticCurveTo(W/2+sgn*W*0.36,hoodBaseY+H*0.01,W/2+sgn*W*0.40,hoodBaseY+H*0.045);
    ctx.stroke();
  }
  if (envC.wet) wetDroplets(ctx, W*0.5, hoodBaseY-H*0.03, hoodBaseY+H*0.04, W*0.30, 18);
  /* dash: soft-touch top pad, stitched seam, carbon/paint trim strip */
  const dashY = H*0.76 + vib*0.5;
  const dash = ctx.createLinearGradient(0,dashY-H*0.05,0,H);
  dash.addColorStop(0,"#2e3847"); dash.addColorStop(0.25,"#1d2531");
  dash.addColorStop(0.62,"#121922"); dash.addColorStop(1,"#080c12");
  ctx.fillStyle = dash;
  ctx.beginPath();
  ctx.moveTo(-16,H+16); ctx.lineTo(-16,dashY+H*0.06);
  ctx.quadraticCurveTo(W/2,dashY-H*0.05,W+16,dashY+H*0.06);
  ctx.lineTo(W+16,H+16); ctx.closePath(); ctx.fill();
  /* light sweep across the dash top (streetlights / sky) */
  const sweepPh = (S.distance*0.14)%1;
  const sweep = ctx.createLinearGradient(W*(sweepPh-0.25),0,W*(sweepPh+0.25),0);
  sweep.addColorStop(0,"rgba(255,255,255,0)");
  sweep.addColorStop(0.5, rgbaOf(envC.sun, envC.night?0.16:0.09));
  sweep.addColorStop(1,"rgba(255,255,255,0)");
  ctx.fillStyle = sweep;
  ctx.fillRect(0,dashY-H*0.05,W,H*0.10);
  ctx.strokeStyle = paint; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0,dashY+H*0.055);
  ctx.quadraticCurveTo(W/2,dashY-H*0.045,W,dashY+H*0.055); ctx.stroke();
  ctx.strokeStyle = "rgba(220,228,238,.4)"; ctx.lineWidth = 1.4;
  ctx.setLineDash([7,5]);
  ctx.beginPath(); ctx.moveTo(0,dashY+H*0.075);
  ctx.quadraticCurveTo(W/2,dashY-H*0.028,W,dashY+H*0.075); ctx.stroke();
  ctx.setLineDash([]);
  /* air vents with slats */
  for (const vx of [0.075,0.455,0.545,0.925]){
    const vw = W*0.062, vh = H*0.038, vy = dashY+H*0.028;
    ctx.fillStyle = "#0a0f16";
    ctx.beginPath(); ctx.roundRect(W*vx-vw/2,vy,vw,vh,6); ctx.fill();
    ctx.strokeStyle = "rgba(190,205,224,.35)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(W*vx-vw/2,vy,vw,vh,6); ctx.stroke();
    ctx.strokeStyle = "rgba(160,178,198,.5)";
    for (let i=1;i<4;i++){
      ctx.beginPath(); ctx.moveTo(W*vx-vw/2+4,vy+vh*i/4); ctx.lineTo(W*vx+vw/2-4,vy+vh*i/4); ctx.stroke();
    }
  }
  /* instrument cluster binnacle behind the wheel */
  const clX = W*0.30, clY = dashY+H*0.015, clW = W*0.30, clH = H*0.115;
  ctx.fillStyle = "#0b1018";
  ctx.beginPath(); ctx.roundRect(clX-clW/2,clY,clW,clH,14); ctx.fill();
  ctx.strokeStyle = "rgba(190,205,224,.28)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(clX-clW/2,clY,clW,clH,14); ctx.stroke();
  for (const [dx,frac,col] of [[-0.085,clamp(S.rpm/Math.max(eng().redline,1),0,1),"#ffb02e"],
                               [0.085,clamp(Math.abs(S.speed)/75,0,1),"#38bdf8"]]){
    const cx2 = clX+W*dx, cy2 = clY+clH*0.56, cr = Math.min(clH*0.40,W*0.042);
    ctx.fillStyle = "#111927";
    ctx.beginPath(); ctx.arc(cx2,cy2,cr,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = "rgba(200,214,230,.5)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx2,cy2,cr,0,Math.PI*2); ctx.stroke();
    for (let i=0;i<=8;i++){
      const a = Math.PI*0.75 + i/8*Math.PI*1.5;
      ctx.strokeStyle = i>=7 ? "#ff453a" : "rgba(220,232,245,.75)";
      ctx.lineWidth = i%2?1:2;
      ctx.beginPath();
      ctx.moveTo(cx2+Math.cos(a)*cr*0.80,cy2+Math.sin(a)*cr*0.80);
      ctx.lineTo(cx2+Math.cos(a)*cr*0.94,cy2+Math.sin(a)*cr*0.94);
      ctx.stroke();
    }
    const na = Math.PI*0.75 + frac*Math.PI*1.5;
    ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.lineCap="round";
    ctx.beginPath(); ctx.moveTo(cx2,cy2);
    ctx.lineTo(cx2+Math.cos(na)*cr*0.78,cy2+Math.sin(na)*cr*0.78); ctx.stroke();
    ctx.fillStyle = "#e8eef7";
    ctx.beginPath(); ctx.arc(cx2,cy2,2.6,0,Math.PI*2); ctx.fill();
  }
  ctx.fillStyle = "#eef3f8";
  ctx.font = "800 " + Math.max(13,W*0.026) + "px 'IBM Plex Mono',monospace";
  ctx.textAlign = "center";
  ctx.fillText(GEAR_LABEL(effGear()), clX, clY+clH*0.66);
  /* centre stack screen */
  const stX = W*0.665, stY = dashY+H*0.005, stW = W*0.17, stH = H*0.125;
  ctx.fillStyle = "#0a0f16";
  ctx.beginPath(); ctx.roundRect(stX-stW/2,stY,stW,stH,10); ctx.fill();
  ctx.strokeStyle = "rgba(190,205,224,.3)"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(stX-stW/2,stY,stW,stH,10); ctx.stroke();
  const scr = ctx.createLinearGradient(0,stY,0,stY+stH);
  scr.addColorStop(0,"#16283e"); scr.addColorStop(1,"#0b1626");
  ctx.fillStyle = scr;
  ctx.beginPath(); ctx.roundRect(stX-stW/2+4,stY+4,stW-8,stH-8,7); ctx.fill();
  ctx.strokeStyle = "rgba(56,189,248,.55)"; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i=0;i<=16;i++){
    const px = stX-stW/2+10 + i/16*(stW-20);
    const py = stY+stH*0.68 - Math.sin(i*0.7+S.distance*0.02)*stH*0.16 - i*stH*0.008;
    i===0?ctx.moveTo(px,py):ctx.lineTo(px,py);
  }
  ctx.stroke();
  ctx.fillStyle = "rgba(220,238,252,.92)";
  ctx.font = "700 " + Math.max(9,W*0.015) + "px 'IBM Plex Mono',monospace";
  ctx.fillText(Math.round(Math.abs(S.speed)*2.237)+" mph · "+(S.rpm/1000).toFixed(1)+"k", stX, stY+stH*0.30);
  /* A-pillars */
  for (const sgn of [-1,1]){
    const px0 = sgn<0 ? -16 : W+16, px1 = sgn<0 ? W*0.075 : W*0.925, px2 = sgn<0 ? W*0.015 : W*0.985;
    const pg = ctx.createLinearGradient(px0,0,px1,0);
    pg.addColorStop(0,"#05080d"); pg.addColorStop(0.75,"#141c28"); pg.addColorStop(1,"#232f42");
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.moveTo(px0,-16); ctx.lineTo(px1,-16); ctx.lineTo(px2,H+16); ctx.lineTo(px0,H+16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(200,218,240,.28)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(px1,-16); ctx.lineTo(px2,H+16); ctx.stroke();
  }
  /* header rail + sun visors */
  ctx.fillStyle = "#10161f"; ctx.fillRect(-16,-16,W+32,H*0.045+16);
  ctx.fillStyle = "#141b26";
  ctx.beginPath(); ctx.roundRect(W*0.16,-6,W*0.20,H*0.042,8); ctx.fill();
  ctx.beginPath(); ctx.roundRect(W*0.64,-6,W*0.20,H*0.042,8); ctx.fill();
  ctx.strokeStyle = "rgba(200,218,240,.18)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(W*0.16,-6,W*0.20,H*0.042,8); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(W*0.64,-6,W*0.20,H*0.042,8); ctx.stroke();
  /* mirrors */
  for (const sgn of [-1,1]){
    const mx = sgn<0 ? W*0.082 : W*0.918, my = H*0.155, mw = W*0.105, mh = H*0.072;
    const housing = ctx.createLinearGradient(0,my-mh/2,0,my+mh/2);
    housing.addColorStop(0, tone(paint,0.18,envC.sky,0.2));
    housing.addColorStop(0.6, tone(paint,-0.15,null,0));
    housing.addColorStop(1, tone(paint,-0.5,null,0));
    ctx.fillStyle = housing;
    ctx.beginPath(); ctx.roundRect(mx-mw/2, my-mh/2, mw, mh, 9); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.5)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(mx-mw/2, my-mh/2, mw, mh, 9); ctx.stroke();
    const mg = ctx.createLinearGradient(0,my-mh/2,0,my+mh/2);
    mg.addColorStop(0, envC.glassTop);
    mg.addColorStop(0.52, envC.glassMid);
    mg.addColorStop(0.56,"#2c3138");
    mg.addColorStop(1,"#12161d");
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.roundRect(mx-mw/2+3, my-mh/2+3, mw-6, mh-6, 6); ctx.fill();
    /* traffic / police in mirror */
    const behind = S.mode === "police" ? S.policeGap : 999;
    if (behind < 90){
      const flash = Math.floor(S.time*6)%2===0;
      ctx.fillStyle = flash ? "#ff453a" : "#38bdf8";
      ctx.beginPath(); ctx.arc(mx, my, Math.max(3, mh*0.22*(1-behind/110)), 0, Math.PI*2); ctx.fill();
    } else if (S.traffic.some(c => c.dist - S.distance < 0 && c.dist - S.distance > -40)){
      ctx.fillStyle = "rgba(255,240,190,.95)";
      ctx.beginPath(); ctx.arc(mx + sgn*mw*0.18, my+mh*0.1, 3.5, 0, Math.PI*2); ctx.fill();
    }
  }
  /* rear-view mirror */
  const rw = W*0.24, rh = H*0.075;
  ctx.fillStyle = "#10151e";
  ctx.beginPath(); ctx.roundRect(W/2-rw/2, H*0.045, rw, rh, 9); ctx.fill();
  const rvg = ctx.createLinearGradient(0,H*0.045,0,H*0.045+rh);
  rvg.addColorStop(0, envC.glassTop); rvg.addColorStop(0.52, envC.glassMid);
  rvg.addColorStop(0.56,"#2c3138"); rvg.addColorStop(1,"#12161d");
  ctx.fillStyle = rvg;
  ctx.beginPath(); ctx.roundRect(W/2-rw/2+3, H*0.045+3, rw-6, rh-6, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.16)";
  ctx.beginPath(); ctx.roundRect(W/2-rw/2+3, H*0.045+3, rw-6, rh*0.30, 7); ctx.fill();
  if (S.mode === "police" && S.policeGap < 90){
    ctx.fillStyle = Math.floor(S.time*6)%2===0 ? "#ff453a" : "#38bdf8";
    ctx.beginPath(); ctx.arc(W/2, H*0.045+rh/2, rh*0.3, 0, Math.PI*2); ctx.fill();
  }
  /* steering wheel */
  const wx = W*0.30, wy = H*0.94, wr = Math.min(W,H)*0.30;
  /* paddles behind the rim */
  ctx.fillStyle = "#2a3442";
  for (const sgn of [-1,1]){
    ctx.save(); ctx.translate(wx,wy); ctx.rotate(S.steer*2.1 + sgn*0.5);
    ctx.beginPath(); ctx.roundRect(sgn*wr*0.72-wr*0.10,-wr*1.04,wr*0.20,wr*0.34,wr*0.05); ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(wx, wy); ctx.rotate(S.steer * 2.1);
  /* leather rim with top light + grip bulges at 9 and 3 */
  ctx.strokeStyle = "#0d1219"; ctx.lineWidth = wr*0.155;
  ctx.beginPath(); ctx.arc(0,0,wr,0,Math.PI*2); ctx.stroke();
  ctx.strokeStyle = "#1e2836"; ctx.lineWidth = wr*0.125;
  ctx.beginPath(); ctx.arc(0,0,wr,0,Math.PI*2); ctx.stroke();
  ctx.strokeStyle = "rgba(210,228,248,.34)"; ctx.lineWidth = Math.max(1.6,wr*0.028); ctx.lineCap="round";
  ctx.beginPath(); ctx.arc(0,0,wr+wr*0.045,Math.PI*1.12,Math.PI*1.88); ctx.stroke();
  ctx.strokeStyle = "rgba(255,176,46,.85)"; ctx.lineWidth = Math.max(2,wr*0.045);
  ctx.beginPath(); ctx.arc(0,0,wr,-Math.PI/2-0.09,-Math.PI/2+0.09); ctx.stroke();
  ctx.strokeStyle = "rgba(220,228,238,.30)"; ctx.lineWidth = 1.3;
  ctx.setLineDash([6,5]);
  ctx.beginPath(); ctx.arc(0,0,wr-wr*0.075,0,Math.PI*2); ctx.stroke();
  ctx.setLineDash([]);
  /* shaped spokes with trim inserts */
  for (const a of [Math.PI*0.5, Math.PI*1.08, Math.PI*1.92]){
    ctx.save(); ctx.rotate(a);
    const spg = ctx.createLinearGradient(0,0,0,wr);
    spg.addColorStop(0,"#2a3648"); spg.addColorStop(1,"#141c28");
    ctx.fillStyle = spg;
    ctx.beginPath();
    ctx.moveTo(-wr*0.10,wr*0.10); ctx.lineTo(wr*0.10,wr*0.10);
    ctx.lineTo(wr*0.065,wr*0.94); ctx.quadraticCurveTo(0,wr*1.0,-wr*0.065,wr*0.94);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(190,205,224,.28)";
    ctx.fillRect(-wr*0.018,wr*0.30,wr*0.036,wr*0.52);
    ctx.restore();
  }
  const hubG = ctx.createRadialGradient(-wr*0.08,-wr*0.10,2,0,0,wr*0.34);
  hubG.addColorStop(0,"#35445a"); hubG.addColorStop(0.6,"#1d2736"); hubG.addColorStop(1,"#0e141f");
  ctx.beginPath(); ctx.arc(0,0,wr*0.315,0,Math.PI*2);
  ctx.fillStyle = hubG; ctx.fill();
  ctx.strokeStyle = "rgba(200,218,240,.30)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0,0,wr*0.315,0,Math.PI*2); ctx.stroke();
  ctx.fillStyle = paint;
  ctx.beginPath(); ctx.arc(0,0,wr*0.125,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.9)";
  ctx.font = "800 " + Math.max(9,wr*0.15) + "px 'Chakra Petch',sans-serif";
  ctx.textAlign = "center"; ctx.fillText("M",0,wr*0.055);
  ctx.restore();
  /* dash lights */
  const lights = [
    ["CHECK", S.damage > 35, "#ffb02e"],
    ["FUEL", S.fuel < 18, "#ff453a"],
    ["TEMP", S.temp > 112, "#ff453a"],
    ["BRAKE", S.handbrake, "#ff453a"],
    ["TIRE", S.tireWear > 0.7 || S.tireTemp > 120, "#ffb02e"],
    ["BOOST", !!(eng().turbo && S.boost > eng().turbo.maxBoost*0.6), "#38bdf8"]
  ];
  ctx.font = "700 " + Math.max(8, W*0.013) + "px 'IBM Plex Mono',monospace";
  ctx.textAlign = "center";
  lights.forEach((L,i)=>{
    const lx = W*0.565 + i*W*0.068, ly = dashY + H*0.155;
    ctx.fillStyle = L[1] ? L[2] : "rgba(255,255,255,.16)";
    ctx.beginPath(); ctx.arc(lx, ly, Math.max(3,W*0.007), 0, Math.PI*2); ctx.fill();
    ctx.fillText(L[0], lx, ly + H*0.045);
  });
  /* radio */
  const rx = W*0.815, ry = dashY + H*0.175, rw2 = W*0.20, rh2 = H*0.075;
  ctx.fillStyle = "#0d1219";
  ctx.beginPath(); ctx.roundRect(rx-rw2/2, ry-rh2/2, rw2, rh2, 8); ctx.fill();
  ctx.strokeStyle = "#2a3648"; ctx.stroke();
  ctx.fillStyle = S.radioOn ? "#35d07f" : "#5d6d80";
  ctx.font = "700 " + Math.max(10, W*0.02) + "px 'IBM Plex Mono',monospace";
  const stations = ["98.7 DRIVE FM","101.1 TURBO","87.9 CHILL","104.5 BASS"];
  ctx.fillText(S.radioOn ? stations[S.radioStation] : "RADIO OFF", rx, ry + 4);
  /* gear + speed digital */
  ctx.fillStyle = "#eef3f8";
  ctx.font = "700 " + Math.max(16, W*0.038) + "px 'IBM Plex Mono',monospace";
  ctx.fillText(GEAR_LABEL(effGear()) + "  " + Math.round(Math.abs(S.speed)*2.237) + " mph", W*0.52, dashY + H*0.215);
  drawFlames(ctx, W*0.14, H*0.97, W*0.5);
  drawFlames(ctx, W*0.86, H*0.97, W*0.5);
}

/* a chart canvas with as many dots as the screen shows, so its text is never stretched. null while it is hidden */
function chartArea(cv){
  const w = cv && cv.clientWidth, h = cv && cv.clientHeight, D = Math.min(3, window.devicePixelRatio || 1); if (!w || !h) return null;
  if (cv.width !== Math.round(w * D) || cv.height !== Math.round(h * D)){ cv.width = Math.round(w * D); cv.height = Math.round(h * D); }
  const x = cv.getContext("2d"), css = getComputedStyle(document.body); x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, w, h); return { x, w, h, font:css.getPropertyValue("--sign") || "sans-serif", accent:css.getPropertyValue("--accent").trim() || "#ffd21f" };
}
/* torque + power curve on the specs card, with a dot where the engine is now */
function drawTorqueCurve(){
  const A = chartArea($("torqueCanvas")); if (!A) return; const { x, w, h } = A, E = eng(), kmh = S.units === "kmh", tk = kmh ? 1 : .7376, l = 38, b = h - 22, t0 = 24, P = window.__tune ? __tune.power() : { at:r => torqueAt(E, r) }, hpAt = r => Math.max(0, P.at(r) * r / 9549 * 1.341), tqAt = r => P.at(r) * tk;
  let top = 60; for (let r = 500; r <= E.redline; r += 100) top = Math.max(top, hpAt(r), tqAt(r)); const st = [50, 100, 200, 250, 500, 1000].find(q => top / q <= 4) || 2000; top *= 1.06;
  const X = r => l + r / E.redline * (w - l - 10), Y = v => b - v / top * (b - t0); x.font = "600 13px " + A.font; x.lineWidth = 1; x.strokeStyle = "#232a34"; x.fillStyle = "#97a0ac"; x.textAlign = "right";
  for (let v = 0; v <= top; v += st){ x.beginPath(); x.moveTo(l, Y(v)); x.lineTo(w - 8, Y(v)); x.stroke(); x.fillText(v, l - 5, Y(v) + 4); } x.textAlign = "center"; for (let r = 2000; r <= E.redline; r += E.redline > 12000 ? 4000 : 2000) x.fillText(r / 1000 + "k", X(r), h - 6);
  const line = (f, col, wd) => { x.beginPath(); for (let r = 500; r <= E.redline; r += 60) r === 500 ? x.moveTo(X(r), Y(f(r))) : x.lineTo(X(r), Y(f(r))); x.strokeStyle = col; x.lineWidth = wd; x.lineJoin = "round"; x.stroke(); }; line(tqAt, "#59b6ff", 2.2); line(hpAt, A.accent, 3);
  x.fillStyle = "#ff4b3e"; x.fillRect(X(E.redline) - 1, t0, 2, b - t0); x.textAlign = "left"; x.fillStyle = A.accent; x.fillText("Power, hp", l + 2, 15); x.fillStyle = "#59b6ff"; x.fillText("Torque, " + (kmh ? "Nm" : "lb-ft"), l + 74, 15);
  const rpm = clamp(S.rpm, 0, E.redline); if (rpm > 400){ x.beginPath(); x.arc(X(rpm), Y(hpAt(Math.max(rpm, 500)) * clamp(S.throttle, 0.06, 1)), 5, 0, 7); x.fillStyle = "#fff"; x.fill(); }
}
