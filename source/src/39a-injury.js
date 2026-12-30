/* ================================================================
   HARM: what a crash does to the person at the wheel or on the bike.
   No pictures here (61o3, 98u1) and no falling (39b): only the rules.
     HARM.judge(crash)   works out injuries and the chance to live. Changes nothing
     HARM.take(crash)    the same, draws the lot once, and puts it on the driver
     HARM.me             the driver's health, saved in carsim.health.v1
     HARM.eff(k)         how much an injury slows "steer" "shift" "clutch" "foot" "blur", 0..1
     HARM.bill(...)      the hospital's bill, line by line
   A crash is a list of blows { u, d, w, at }: change of speed in m/s, the
   distance it is spread over in m, how much of it each area takes, and
   what was hit. Harm of a blow = u^4 / (2 g d)^1.5, so it rises with the
   fourth power of speed like real death risk does (Joksch), and falls with
   crush zones and belts.
   Chance to live: the published trauma formula (TRISS, blunt).
   ================================================================ */
var HARM = (() => {
  const G = 9.81, KEY = "carsim.health.v1", DAY = 90;                 /* seconds of driving that heal one day */
  const FLOOR = 0.001;                                                /* nobody gets less than 0.1%: the owner's number for 200 mph */
  const AREA = { head:"Head", neck:"Neck", chest:"Chest", belly:"Belly", back:"Back", hips:"Hips", armL:"Left arm", armR:"Right arm", handL:"Left hand", handR:"Right hand", legL:"Left thigh and knee", legR:"Right thigh and knee", footL:"Left shin and foot", footR:"Right shin and foot", skin:"Skin" };
  const GROUP = { head:"H", neck:"H", chest:"C", belly:"A", hips:"X", back:"A", skin:"E" }, groupOf = a => GROUP[a] || "X", kindOf = a => a.replace(/[LR]$/, "");
  /* how much harm an area takes before the injury is serious (level 3) */
  const TOL = { head:4.6, neck:9, chest:6, belly:7.5, back:9, hips:7, arm:3, hand:4.2, leg:5.5, foot:3 };
  /* level 1 to 6 of each area: [what it is, days to heal, blood lost in % a minute, what is done about it] */
  const HURT = {
    head: [["Bump on the head", 3, 0, ["exam"]], ["Concussion", 12, 0, ["exam","ctHead"]], ["Cracked skull", 42, .05, ["ctHead","watch"]], ["Bleeding on the brain", 90, .1, ["ctHead","brain"]], ["Severe brain injury", 180, .15, ["ctHead","brain"]], ["Crushed skull", 365, 1, ["ctHead","brain"]]],
    neck: [["Whiplash", 7, 0, ["exam"]], ["Badly strained neck", 21, 0, ["xray","collar"]], ["Broken neck bone", 84, 0, ["ctBody","collar"]], ["Broken neck, spinal cord bruised", 150, 0, ["ctBody","spine"]], ["Spinal cord injury in the neck", 300, 0, ["ctBody","spine"]], ["Neck broken high up", 365, 0, ["ctBody","spine"]]],
    chest:[["Bruised ribs", 10, 0, ["exam"]], ["Two broken ribs", 35, 0, ["xray"]], ["Broken ribs and a bruised lung", 49, .25, ["ctBody","watch"]], ["Collapsed lung", 60, .7, ["ctBody","drain"]], ["Crushed chest, both lungs hurt", 110, 1.6, ["ctBody","drain","chestOp"]], ["Torn main artery", 200, 25, ["ctBody","chestOp"]]],
    belly:[["Bruised belly", 6, 0, ["exam"]], ["Bruised kidney", 18, .05, ["echo"]], ["Torn spleen", 42, .8, ["echo","ctBody","bellyOp"]], ["Torn liver", 70, 1.8, ["echo","ctBody","bellyOp"]], ["Several organs torn", 120, 3.2, ["echo","ctBody","bellyOp"]], ["Belly crushed", 200, 12, ["echo","bellyOp"]]],
    back: [["Strained back", 8, 0, ["exam"]], ["Cracked back bone", 49, 0, ["xray","brace"]], ["Broken back bone", 90, .05, ["ctBody","brace"]], ["Broken back, spinal cord bruised", 160, .1, ["ctBody","spine"]], ["Spinal cord injury", 300, .1, ["ctBody","spine"]], ["Back broken through", 365, 1, ["ctBody","spine"]]],
    hips: [["Bruised hip", 7, 0, ["exam"]], ["Cracked pelvis", 45, .1, ["xray"]], ["Broken hip", 90, .4, ["xray","hipOp"]], ["Broken pelvis, bleeding inside", 110, 1.7, ["ctBody","hipOp"]], ["Crushed pelvis", 160, 3, ["ctBody","hipOp"]], ["Pelvis torn open", 220, 9, ["ctBody","hipOp"]]],
    arm:  [["Bruised shoulder", 6, 0, ["exam"]], ["Broken collarbone", 42, 0, ["xray","sling"]], ["Broken upper arm", 70, .15, ["xray","armOp"]], ["Arm crushed", 120, .5, ["xray","armOp"]]],
    hand: [["Sprained wrist", 9, 0, ["exam","splint"]], ["Broken wrist", 42, 0, ["xray","cast"]], ["Hand and wrist broken in several places", 70, .08, ["xray","handOp"]], ["Hand crushed", 110, .2, ["xray","handOp"]]],
    leg:  [["Bruised knee", 6, 0, ["exam"]], ["Torn knee ligament", 56, 0, ["xray","brace"]], ["Broken thigh bone", 100, .7, ["xray","legOp"]], ["Thigh crushed", 150, 1.4, ["xray","legOp"]]],
    foot: [["Sprained ankle", 9, 0, ["exam","splint"]], ["Broken ankle", 45, 0, ["xray","cast"]], ["Broken shin, both bones", 100, .3, ["xray","shinOp"]], ["Lower leg crushed", 150, .8, ["xray","shinOp"]]],
    skin: [["Road rash", 6, 0, ["dress"]], ["Deep road rash", 18, .03, ["dress","clean"]], ["Skin worn through", 40, .12, ["clean","graft"]], ["Skin gone over a large area", 70, .3, ["clean","graft"]]]
  };
  /* what they feel before a doctor has looked, level by level. @ is left or right */
  const FEEL = {
    head: ["Your head aches", "Your head spins, light hurts", "Your head pounds, you feel sick", "You can't think straight", "Everything is far away"],
    neck: ["Your neck is stiff", "Your neck burns when you turn", "Your neck hurts badly", "Your arms tingle", "You can't feel your arms"],
    chest:["Your ribs are sore", "It stabs when you breathe", "It's hard to breathe", "You can't get enough air", "You can't get enough air"],
    belly:["Your belly is sore", "Your side aches", "Your belly is hard and hurts", "You feel cold, your belly hurts", "You feel cold and faint"],
    back: ["Your back is sore", "Your back hurts when you bend", "Your back hurts badly", "Your legs tingle", "You can't feel your legs"],
    hips: ["Your hip is sore", "Your hips hurt when you stand", "Your hip won't hold you", "You feel cold, your hips hurt", "You feel cold and faint"],
    arm:  ["Your @ shoulder is sore", "You can't lift your @ arm", "Your @ arm won't move", "You can't feel your @ arm"],
    hand: ["Your @ wrist is sore", "Your @ wrist won't bend", "Your @ hand won't close", "You can't feel your @ hand"],
    leg:  ["Your @ knee is sore", "Your @ knee gives way", "Your @ leg won't hold you", "You can't feel your @ leg"],
    foot: ["Your @ ankle is sore", "You can't stand on your @ foot", "Your @ shin won't hold you", "You can't feel your @ foot"],
    skin: ["Your skin burns", "Your skin burns badly", "Your skin burns badly", "Your skin burns badly"] };
  const feelOf = i => { const l = FEEL[kindOf(i.a)]; return l[Math.min(i.lv, l.length) - 1].replace("@", i.a.slice(-1) === "L" ? "left" : "right"); };
  /* what the hospital does: [words on the bill, price, how sure it makes the doctors, minutes in the operating room] */
  const DO = { exam:["Doctor's exam", 310, .62], xray:["X-ray", 290, .93], echo:["Ultrasound of the belly", 640, .80], ctHead:["CT scan, head", 1650, .97], ctBody:["CT scan, body", 2850, .98], collar:["Neck collar", 420], sling:["Arm sling", 95], splint:["Splint", 160], cast:["Cast", 480], brace:["Brace", 890], dress:["Wounds cleaned and dressed", 260], watch:["Watched through the night", 1900],
    drain:["Chest tube", 3900], clean:["Wound cleaned under anesthesia", 2700, 0, 40], graft:["Skin graft", 13800, 0, 110], brain:["Operation on the skull", 52000, 0, 210], spine:["Operation on the spine", 61000, 0, 240], chestOp:["Operation on the chest", 44000, 0, 200], bellyOp:["Operation on the belly", 31500, 0, 150], hipOp:["Hip and pelvis plated", 36500, 0, 170], armOp:["Arm plated", 17200, 0, 100], handOp:["Hand pinned", 14600, 0, 95], legOp:["Rod in the thigh bone", 29800, 0, 130], shinOp:["Rod in the shin bone", 24300, 0, 120] };

  /* ---- the driver's health ---- */
  const TOTAL = { crashes:0, falls:{}, hurt:{}, worst:0, worstCar:"", visits:0, cost:0, paid:0, insured:0, nights:0, days:0, clean:0, best:0, km:0 };
  const fresh = () => ({ v:1, inj:[], t:JSON.parse(JSON.stringify(TOTAL)), debt:0, plan:null, open:null, last:null, gone:[], n:1, blur:0, name:"", bent:{}, raw:null, wait:null });
  /* a hospital bill that isn't paid at once: a fifth now, the rest in six weekly payments. Driving is what makes the weeks pass */
  const WEEK = 7, PARTS = 6, LATE = 45, planOf = d => ({ pay:Math.max(50, Math.ceil(d / PARTS)), due:WEEK, got:0, first:d, fees:0, miss:0, good:0, col:0 });
  let me = fresh(), dirty = 0, wiped = 0;
  const num = (v, d) => typeof v === "number" && isFinite(v) ? v : d;
  /* an old or half save: keep what makes sense */
  function fix(o){ const f = fresh(); if (!o || typeof o !== "object" || o.v !== 1) return f;
    f.inj = (Array.isArray(o.inj) ? o.inj : []).filter(i => i && AREA[i.a] && HURT[kindOf(i.a)][i.lv - 1] && num(i.left, -1) > 0).map(i => ({ a:i.a, lv:i.lv, left:i.left, all:num(i.all, i.left), sure:num(i.sure, .6), seen:i.seen ? 1 : 0 }));
    for (const k in f.t){ const v = o.t && o.t[k]; if (typeof f.t[k] === "object"){ if (v && typeof v === "object") for (const q in v) if (isFinite(v[q])) f.t[k][q] = +v[q]; } else if (typeof v === typeof f.t[k] && (typeof v !== "number" || isFinite(v))) f.t[k] = v; }
    f.debt = Math.max(0, num(o.debt, 0)); if (f.debt > 0){ const p = o.plan && typeof o.plan === "object" ? o.plan : {}, q = f.plan = planOf(f.debt); for (const k in q) q[k] = Math.max(0, num(p[k], q[k])); q.pay = Math.max(1, q.pay); q.due = Math.min(q.due, WEEK); }
    if (o.open && typeof o.open === "object" && num(o.open.owe, -1) >= 0) f.open = { owe:o.open.owe, full:num(o.open.full, 0), paid:num(o.open.paid, 0), icu:num(o.open.icu, 0), ward:num(o.open.ward, 0) };
    f.last = o.last && typeof o.last === "object" ? o.last : null; f.gone = Array.isArray(o.gone) ? o.gone.slice(-40) : []; f.n = num(o.n, 1); f.name = typeof o.name === "string" ? o.name.slice(0, 16) : ""; f.blur = clamp(num(o.blur, 0), 0, 1);
    if (o.bent && typeof o.bent === "object") for (const a in o.bent) if (AREA[a]) f.bent[a] = 1;
    const list = l => Array.isArray(l) && l.length && l.every(i => i && AREA[i.a] && HURT[kindOf(i.a)][i.lv - 1]), ok = q => q && typeof q === "object" && list(q.inj);
    if (ok(o.raw)) f.raw = Object.assign({}, o.raw, { min:Math.max(0, num(o.raw.min, 0)), lot:num(o.raw.lot, 0), told:num(o.raw.told, 0) }); if (ok(o.wait) && num(o.wait.sev, -1) > 0 && o.wait.help) f.wait = o.wait; return f; }
  try{ me = fix(JSON.parse(localStorage.getItem(KEY) || "null")); }catch(e){ me = fresh(); }
  function save(){ if (wiped) return; dirty = 0; try{ localStorage.setItem(KEY, JSON.stringify(me)); }catch(e){} }

  const CALM = ["dyno","mechanic","meet","parking","monster"];
  const off = () => DBG.god || CALM.includes(S.mode), soft = () => S.assist === "casual";
  const hash = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  /* a number round 1: nobody lands the same way twice. s: how wide */
  const vary = (seed, k, s) => { const u = Math.max(1e-6, hash(seed + k * 7.31)), v = hash(seed * 1.7 + k * 3.17); return Math.exp(clamp(Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v), -2.2, 2.2) * s); };
  const harm = b => Math.pow(b.u, 4) / Math.pow(2 * G * Math.max(.02, b.d), 1.5) / 1000;
  const level = q => 3 * Math.pow(q, .24);

  /* what the person wears and what the car has. o overrides, for tests */
  function gear(o){ const b = BODIES[S.bodyIdx] || {}, bike = onBike() && !(o && o.foot), y = b.year || 2005, wear = bike && (BIKES.of(b.style) || {}).dress;
    return Object.assign({ bike, year:y, style:b.style, helmet:bike ? (wear === "superbike" || window.DRIVER && DRIVER.lid && DRIVER.lid("cruiser") === "full" ? "full" : "open") : "", suit:bike ? (wear === "superbike" ? "leathers" : "jacket") : "", belt:!bike && y >= 1964, airbag:!bike && y >= 1994, open:!bike && /roadster|cabrio/.test(b.style || ""), cage:!bike && !!S.rollCage, harness:!bike && !!S.harness, kg:effMass() }, o); }
  /* how much of the harm still gets through to each area */
  function shield(g, front){
    const p = { head:1, neck:1, chest:1, belly:1, back:1, hips:1, arm:1, hand:1, leg:1, foot:1 };
    if (g.bike){ if (g.helmet === "full") Object.assign(p, { head:.20, neck:.8 }); else if (g.helmet === "open") p.head = .36;
      if (g.suit === "leathers") Object.assign(p, { back:.45, chest:.75, arm:.55, hand:.5, hips:.75, leg:.65, foot:.5 }); else if (g.suit === "jacket") Object.assign(p, { back:.8, arm:.8, hand:.7, foot:.75 }); }
    else { if (g.airbag && front) Object.assign(p, { head:.32, neck:.55, chest:.7 }); if (g.harness) Object.assign(p, { chest:p.chest * .6, belly:.6, head:p.head * .75, neck:p.neck * 1.1, hips:.7 }); if (g.cage) Object.assign(p, { leg:.65, foot:.6 }); }
    return p; }
  /* how far a car stops its driver over: crumple zone by year, then belt */
  const ride = g => (g.year < 1955 ? .32 : g.year < 1975 ? .36 : g.year < 1990 ? .42 : g.year < 2005 ? .54 : .64) * clamp(Math.pow(g.kg / 1500, .15), .85, 1.15) + (g.harness ? .16 : g.belt ? .22 : .10);

  /* ---- from the crash to the blows ----
     c: { kind, v, dv, what, side, wet, dirt, turns, seed, gear } speeds in m/s. what: "road" "car" "rail" "post" "wall" "truck" */
  const LOSS = { car:[.55, .24], truck:[.84, .20], rail:[.60, .22], post:[.69, .28], wall:[.95, .20], thing:[.4, .24] };
  const SAY = { road:"the road", car:"the car", truck:"the truck", rail:"the guard rail", post:"a post", wall:"the wall", thing:"what was on the road", kerb:"the edge of the road", traffic:"a car that couldn't stop", roof:"the roof", wheel:"the inside of the car", bike:"the bike" };
  function blows(c, g){
    let end = null; const L = [], v = Math.max(0, c.v), s = c.side < 0 ? "L" : "R", o = s === "L" ? "R" : "L", add = (at, u, d, w, x) => { if (u > .3) L.push(Object.assign({ at, u, d, w }, x)); }, up = h => Math.sqrt(2 * G * h);
    if (g.bike){
      const mu = c.wet ? .55 : c.dirt ? .62 : .68; let slide = v;
      if (c.kind === "tip"){ add("road", 2.3, .05, { ["hand" + s]:.5, ["arm" + s]:.3, hips:.3, ["foot" + s]:.4 }); add("bike", 1.5, .05, { ["foot" + s]:.8, ["leg" + s]:.4 }); slide = 0; }
      else if (c.kind === "low"){ add("road", 3.6 + v * .012, .055, { hips:.8, ["arm" + s]:.75, ["hand" + s]:.5, ["leg" + s]:.5, head:.35, chest:.25 }); add("bike", 2.4 + v * .05, .06, { ["foot" + s]:1, ["leg" + s]:.5 }); }
      else if (c.kind === "high"){ const h = clamp(.9 + v * .035, 1, 2.6); add("road", Math.hypot(up(h), v * .11), .055, { ["arm" + s]:1, head:.7, chest:.6, back:.6, hips:.5, ["hand" + o]:.7, neck:.5 }); add("road", 3 + v * .05, .05, { back:.6, hips:.7, ["leg" + o]:.5, ["foot" + o]:.6, handL:.4 }); }
      else if (c.kind === "land"){ add("bike", clamp(3 + v * .09, 3, 7), .10, { ["hand" + s]:.9, ["hand" + o]:.6, back:.6, footL:.7, footR:.7, hips:.5 }); add("road", 4.4 + v * .03, .055, { ["arm" + s]:.9, hips:.7, chest:.4, head:.45 }); }
      else { const what = c.what || "road", q = LOSS[what]; if (q){ const rel = c.rel === undefined ? v : Math.max(0, c.rel), u = rel * q[0]; add(what, u, q[1], { chest:.75, head:.85, belly:.6, legL:.8, legR:.8, hips:.6, footL:.6, footR:.6, handL:.7, handR:.7, armR:.5, armL:.5, neck:.7, back:.35 }); slide = Math.max(0, v - u); }
        add("road", Math.hypot(up(1.3), slide * .10), .055, { ["arm" + s]:.9, ["hand" + s]:1, ["hand" + o]:.8, head:.6, neck:.5, back:.5, chest:.4 }); }
      /* rolling down the road: a knock for every few turns, then the edge of the road for those who slide far */
      if (slide > 6){ add("road", slide * .105 + 1.2, .05, { back:.6, ["arm" + o]:.7, hips:.6, ["leg" + s]:.5, handL:.6, handR:.6, footL:.5, footR:.5, head:.4 });
        /* a long slide doesn't always stay on empty road: now and then a post, the edge of the road or a car stands in the way, at the speed that is left there */
        const sd = c.seed || 1, far = -Math.log(1 - .999 * hash(sd * 1.31 + 17)) * (c.dirt ? 2100 : 1500), rest = slide * slide - 2 * mu * G * far; if (!c.flat && rest > 16){ const p = hash(sd * 2.17 + 3), w = p < .42 ? "post" : p < .72 ? "traffic" : "kerb", vh = Math.sqrt(rest), first = hash(sd * .77 + 9) < .4;
          end = { what:w, v:vh, at:far }; const [q, d] = w === "post" ? [.80, .24] : w === "traffic" ? [.74, .22] : [.55, .22]; add(w, vh * q, d, first ? { head:.95, neck:.9, chest:.8, ["arm" + s]:.8, back:.5, ["hand" + s]:.5 } : { ["leg" + s]:1, ["foot" + s]:.8, hips:1, belly:.8, chest:.8, back:.6, head:.55 }, { t:far }); }
        const free = (c.dirt ? 190 : 140) * (.75 + .5 * hash((c.seed || 1) + 5)); let left = slide * slide - 2 * mu * G * free, n = 0;
        while (left > 9 && n < 3){ const u = Math.sqrt(left) * (n ? .33 : .36 + .05 * clamp((slide - 70) / 20, 0, 1)); add("kerb", u, .20, n % 2 ? { back:.9, head:.6, ["leg" + s]:.7, hips:.7, chest:.4 } : { ["foot" + s]:.8, ["leg" + s]:.9, hips:.8, chest:.8, head:.7, belly:.6, neck:.6, ["arm" + s]:.7 }, { t:free }); left = left * .5 - 2 * mu * G * 60; n++; } }
      const wear = slide * slide / 2 / G / 60 * (c.wet ? .55 : c.dirt ? .8 : 1) * (g.suit === "leathers" ? .16 : g.suit === "jacket" ? .55 : 1.4);      /* metres slid, against what the clothes stand */
      return { L, wear, end }; }
    /* on foot, hit by a car (99x): the bumper takes the legs, the hood the hips, the windshield the head, and then comes the road. How often that
       kills follows the counts of real accidents: one in ten at 23 mph, half at 42, three quarters at 50 */
    if (c.kind === "foot"){ const luck = hash(c.seed * 1.9 + 7) + hash(c.seed * 2.3 + 1) + hash(c.seed * 3.1 + 5) - 1.5, v = c.v * clamp(.78 + c.v * .030, .8, 1.50) * Math.exp(luck * .62);      /* how they stood, how old they are, where the head lands */ const big = c.what === "truck", far = clamp(v / 12, .3, 1.2); add(c.what || "car", v * .50, .16, { ["foot" + s]:.8, ["leg" + s]:1, ["leg" + o]:.5 }); add(c.what || "car", v * (big ? .82 : .66), big ? .13 : .17, { hips:.9, belly:.6, chest:big ? 1 : .55, ["arm" + s]:.6, back:.4 }); if (v > 6) add(c.what || "car", v * (big ? .80 : .70) , .16, { head:.8 * far, neck:.7, ["arm" + o]:.4, chest:.4 }); add("road", Math.hypot(up(clamp(.5 + v * .06, .5, 1.6)), v * .10), .055, { ["hand" + o]:.8, ["arm" + o]:.7, hips:.5, head:.5, back:.4 });
      const run = v * .8, wear = run * run / 2 / G / 60 * 1.1; return { L, wear, end:null }; }
    const D = ride(g), dv = Math.max(0, c.dv === undefined ? v : c.dv), unb = !g.belt && !g.harness;
    if (c.kind === "roll"){ const n = clamp(c.turns || 1, 1, 4); add("wheel", v * .20, D * .6, { chest:.5, neck:.7, head:.5, armL:.5 }); for (let i = 0; i < n; i++) add("roof", (1.8 + v * .105 + v * v * .0006) * (g.cage ? .7 : 1), g.cage ? .07 : .055, { head:unb ? 1.5 : g.open && !g.cage ? 1.35 : .8, neck:g.open && !g.cage ? 1.4 : 1, back:g.open && !g.cage ? .7 : .4, armL:g.open ? 1.1 : .8, handL:g.open ? 1 : .7, chest:unb ? 1 : .3, hips:unb ? .8 : .2 }, { roof:1 }); if (dv > 1) add("wheel", dv, D, { chest:1, head:.8, neck:.8, belly:.6, legL:.6, legR:.6, footR:.5 }, { front:1 }); }
    else if (c.kind === "side"){ const w = dv * (c.seat ? 1 : .75); add("wheel", w, D * .42, { chest:.9, hips:1, armL:1, head:.8, neck:.7, belly:.7, legL:.7 }); }
    else if (c.kind === "rear") add("wheel", dv, D * .9, { neck:1.5, back:.8, head:.4 });
    else if (c.kind === "spin") add("wheel", Math.min(dv, v * .12), D * .5, { neck:.8, armL:.6, chest:.3 });
    else { add("wheel", dv, unb ? D * .85 : D, unb ? { head:1.5, chest:1.4, neck:1, belly:.9, legL:.7, legR:.7, handL:.25, handR:.25, armR:.25, footR:.35 } : { chest:1, head:.8, neck:.8, belly:.6, legL:.35, legR:.4, footR:.30, footL:.2, handL:.12, handR:.12, armL:.12, hips:.35, back:.3 }, { front:1 }); }
    return { L, wear:0 }; }

  /* minutes until the ambulance is there, and on to the hospital */
  const HELP = { city:[7, 9], taxi:[7, 9], delivery:[7, 9], rushhour:[12, 12], highway:[10, 14], weave:[10, 14], topspeed:[9, 14], runway:[6, 15], tunnel:[11, 12], mountain:[21, 27], touge:[21, 27], hill:[19, 26], pass:[23, 30], desert:[24, 34], offroad:[26, 32], rally:[9, 26], coast:[13, 17], drag:[3, 15], pinkslip:[3, 15], airace:[3, 15], championship:[3, 15], autocross:[4, 14], stunt:[4, 14] };
  function help(sev, mode){ const h = HELP[mode || S.mode] || [12, 16], fly = sev >= 4 && h[0] + h[1] > 28; return { there:fly ? Math.round(h[0] * .7) : h[0], ride:fly ? Math.round(h[1] * .4) : h[1], fly }; }

  /* ---- the injuries, and what they come to ---- */
  function judge(c){
    const g = gear(c.kind === "foot" ? { foot:1, helmet:"", suit:"", belt:false, airbag:false, cage:false, harness:false } : c.gear), seed = c.seed === undefined ? Math.random() * 1e4 : c.seed, B = blows(Object.assign({ seed }, c), g), best = {}, wide = c.flat ? 0 : 1, ease = soft() && !c.flat ? .6 : 1; let hard = 0;
    B.L.forEach((b, i) => { const p = shield(g, b.front), q = harm(b); b.q = q; b.g = b.u * b.u / (2 * G * b.d); const day = vary(seed, 50 + i, .30 * wide); hard = Math.max(hard, q);
      for (const a in b.w){ const k = kindOf(a), weak = me.inj.reduce((m, j) => j.a === a && !c.flat ? Math.max(m, 1 + .12 * j.lv) : m, 1), x = level(q * day * b.w[a] * p[k] * vary(seed, i * 20 + a.length * 3 + a.charCodeAt(0) + a.charCodeAt(a.length - 1), .75 * wide) / TOL[k]) * ease * weak;
        if (!best[a] || x > best[a].x) best[a] = { a, x, at:b.at, t:b.t || 0 }; } });
    if (B.wear > .05){ const x = clamp(1.5 * Math.pow(B.wear, .55) * vary(seed, 91, .2 * wide), 0, 4) * ease; if (x > .5) best.skin = { a:"skin", x, at:"road", t:0 }; }
    let inj = Object.values(best).map(b => ({ a:b.a, lv:clamp(Math.floor(b.x + .42), 0, HURT[kindOf(b.a)].length), x:Math.min(6, b.x), at:SAY[b.at] })).filter(b => b.lv > 0).sort((p, q) => q.x - p.x);
    /* people don't list every bruise: with something broken the small ones are left out */
    const top = inj.length ? inj[0].lv : 0, all = inj, both = {}; inj = inj.filter((i, n) => { const k = kindOf(i.a), twin = both[k]; both[k] = 1; return i.lv >= (top >= 4 ? 2 : 1) && (i.lv > 1 || n < 3) && !(twin && i.lv < 3); }).slice(0, 2 + top);
    const C = chance(top >= 6 || c.v > 74 && (!g.bike || c.what && c.what !== "road") ? all : inj, c.mode);      /* what is on the list decides; past saving, or into something at over 165 mph, everything counts */
    return Object.assign({ inj, gear:g, blows:B.L, kind:c.kind, v:c.v, dv:c.dv, what:c.what || "road", seed, end:B.end || null }, C); }

  /* the trauma formula, with what comes before the hospital put into it */
  function chance(inj, mode, now, gone){
    const sev = inj.reduce((m, i) => Math.max(m, i.lv), 0), H = help(sev, mode), by = {}, lv = k => inj.reduce((m, i) => k.test(i.a) ? Math.max(m, i.lv) : m, 0);
    inj.forEach(i => { const k = groupOf(i.a); by[k] = Math.max(by[k] || 0, i.lv); });
    const three = Object.values(by).sort((a, b) => b - a).slice(0, 3), iss = sev >= 6 ? 75 : Math.min(75, three.reduce((a, v) => a + v * v, 0));
    /* blood: full flow until the medics press on it and give fluid, a third of it on the way */
    const flow = inj.reduce((a, i) => a + HURT[kindOf(i.a)][i.lv - 1][2], 0), lost = 60 * (1 - Math.exp(-(flow * (now ? 0 : H.there + H.ride * .35) + (gone || 0)) / 60)), head = lv(/^head/), neck = lv(/^neck/), chest = lv(/^chest/);
    let awake = [4, 4, 4, 3.4, 2.2, 1, 0][head], press = lost < 15 ? 4 : lost < 30 ? 4 - (lost - 15) / 15 : lost < 45 ? 3 - (lost - 30) / 15 * 2 : Math.max(0, 1 - (lost - 45) / 15), breath = Math.min([4, 4, 4, 3.6, 2.6, 1.2, 0][chest], [4, 4, 4, 4, 3, 1.2, 0][neck]);
    if (head >= 3 && lost > 20) awake = Math.max(0, awake - (lost - 20) / 20);      /* a hurt brain needs the blood it isn't getting */
    if (chest >= 3 && head >= 4) breath = Math.max(0, breath - .8); if (sev >= 6){ awake = Math.min(awake, .6); press = Math.min(press, .6); breath = Math.min(breath, .6); }
    const rts = .9368 * awake + .7326 * press + .2908 * breath, live = sev < 3 ? 1 : Math.max(FLOOR, 1 / (1 + Math.exp(.4499 - .8085 * rts + .0835 * iss)));
    return { sev, iss, rts, lost, help:H, awake:awake > 2.5, live }; }
  /* the chance of a crash like this one, over many drivers: what the debug menu and the tests show */
  function odds(c, n = 160){ let live = 0, serious = 0, iss = 0; for (let i = 0; i < n; i++){ const r = judge(Object.assign({}, c, { seed:i * 13.7 + 3 })); live += r.live; serious += r.sev >= 3 ? 1 : 0; iss += r.iss; } return { live:live / n, serious:serious / n, iss:iss / n }; }

  /* ---- onto the driver ---- */
  const nameOf = i => HURT[kindOf(i.a)][i.lv - 1][0], sided = i => { const m = /[LR]$/.test(i.a) && (i.a.slice(-1) === "L" ? "left" : "right"), n = nameOf(i); return m ? n.replace(/\b(shoulder|collarbone|upper arm|wrist|knee|thigh bone|ankle|shin|Arm|Hand|Thigh|Lower leg)\b/, w => (/^[A-Z]/.test(w) ? m[0].toUpperCase() + m.slice(1) + " " + w.toLowerCase() : m + " " + w)) : n; };
  function take(c){
    if (off() && !c.force) return null; const r = judge(c), bike = r.gear.bike, t = me.t; r.when = Date.now(); r.car = (BODIES[S.bodyIdx] || {}).name || ""; r.mode = c.mode || S.mode; if (c.kind === "foot"){ r.car = "the street"; r.ram = r.what; r.what = "thing"; }
    t.crashes++; if (bike) t.falls[c.kind] = (t.falls[c.kind] || 0) + 1; if (c.v > t.worst && c.kind !== "foot"){ t.worst = c.v; t.worstCar = r.car; }
    if (me.raw) worse(r);      /* they were already bleeding from the last one */
    r.lot = c.lot === undefined ? Math.random() : c.lot; r.died = r.sev >= 3 && !soft() && !DBG.god && r.lot >= r.live;
    r.inj.forEach(i => { const k = kindOf(i.a), d = HURT[k][i.lv - 1][1], had = me.inj.find(j => j.a === i.a), n = nameOf(i); t.hurt[n] = (t.hurt[n] || 0) + 1; if (k === "head" && i.lv === 2) me.blur = 1;
      if (had){ had.left = had.all = Math.max(had.left + d * .4, d); had.lv = Math.max(had.lv, i.lv); had.sure = .5; had.seen = 0; } else me.inj.push({ a:i.a, lv:i.lv, left:d, all:d, sure:.45 + .1 * hash(r.seed + i.x), seen:0 }); });
    if (r.inj.length) t.clean = 0; r.care = r.died || r.sev >= 3 ? 1 : 0; if (me.faint){ me.faint = 0; r.awake = false; r.care = 1; } save(); return r; }

  /* once the body lies still: which arm or leg it was, and what it hit, follow from the fall that was seen (by: area -> [speed squared, what]).
     Only the side changes. How bad it is, the chance to live and the bill stay as they were judged */
  function place(r, by){ if (!r || r.placed || !by) return; r.placed = 1; for (const k of ["arm", "hand", "leg", "foot"]){ const L = k + "L", R = k + "R", l = r.inj.find(i => i.a === L), q = r.inj.find(i => i.a === R), el = (by[L] || [0])[0], er = (by[R] || [0])[0], one = l && q ? (l.x > q.x) !== (el > er) && Math.max(el, er) > Math.min(el, er) * 1.3 && [l, q] : l && er > el * 1.3 ? [l] : q && el > er * 1.3 ? [q] : 0; if (!one) continue;
      const mine = i => me.inj.find(j => j.a === i.a && !j.seen), M = one.map(mine), free = one.length > 1 || !me.inj.some(j => j.a === (one[0] === l ? R : L)); if (!free || M.some(m => !m)) continue; one.forEach((i, n) => { i.a = M[n].a = i.a === L ? R : L; }); }
    for (const i of r.inj){ const b = by[i.a]; if (b && SAY[b[1]] && b[0] > 9) i.at = SAY[b[1]]; } save(); }

  /* driving heals: a day for every minute and a half on the road */
  let acc = 0;
  function step(dt){
    if (Math.abs(S.speed) < 1 || S.wreck || S.replayActive || S.mode === "dyno") return; acc += dt; if (acc < 1) return; const d = acc / DAY; acc = 0; pass(d, true); me.t.km += Math.abs(S.speed) / 1000; if (me.blur > 0) me.blur = Math.max(0, me.blur - 1 / 75); if ((dirty += .02) > .6) save(); week(d); }
  const BONE = /^(arm|hand|leg|foot)/;      /* what grows together crooked when nobody sets it */
  function pass(days, clean){ const t = me.t; t.days += days; if (clean){ t.clean += days; t.best = Math.max(t.best, t.clean); } me.inj = me.inj.filter(i => { if ((i.left -= days) > 0) return true; if (!i.seen && i.lv >= 2 && BONE.test(i.a)) me.bent[i.a] = 1; return false; }); }

  /* ---- what it does to driving. Small, and never a wall ---- */
  /* how much a part hurts now, 0 to 4: its level, less as it heals, about half once a doctor has set it. A bone that healed crooked stays a little stiff */
  const sore = re => { if (off()) return 0; const s = soft() ? .5 : 1; let m = 0; for (const i of me.inj) if (re.test(i.a)) m = Math.max(m, i.lv * clamp(.25 + i.left / i.all, 0, 1) * (i.seen ? .55 : 1)); for (const a in me.bent) if (re.test(a)) m = Math.max(m, .8); return m * s; };
  const RE = { handL:/^(hand|arm)L/, handR:/^(hand|arm)R/, footL:/^(foot|leg)L/, footR:/^(foot|leg)R/, head:/^head/, ribs:/^chest/, trunk:/^(neck|back|hips)/, any:/^/ };
  function eff(k){ if (off()) return 0; const s = soft() ? .5 : 1, bike = onBike(), q = (r, w) => clamp(sore(r) / 4 * (w || 1), 0, 1);
    return k === "steer" ? Math.max(q(RE.handL), q(RE.handR), q(RE.head, .6)) : k === "shift" ? q(bike ? RE.footL : RE.handR) : k === "clutch" ? q(bike ? RE.handL : RE.footL) : k === "foot" ? (bike ? Math.max(q(RE.handR), q(RE.footR, .7)) : q(RE.footR)) : k === "blur" ? me.blur * s : 0; }
  /* what it does to the wheel and the pedals is in 39d */

  /* ---- nobody came: what goes on inside ----
     me.raw = { inj, min:minutes since, lot, kind, what, v, car, mode, told }. A quarter of a minute goes by for every second on the road.
     Arms, hands, feet and skin stop bleeding by themselves. A belly, a chest, a hip or a thigh bone doesn't, and a cracked skull can start to press on the brain */
  const PER = .25, CLOT = 40, inside = i => /^(belly|chest|hips|leg|back|neck)/.test(i.a) && i.lv >= 3;
  const spilt = q => q.inj.reduce((a, i) => a + HURT[kindOf(i.a)][i.lv - 1][2] * (inside(i) ? q.min : Math.min(q.min, CLOT)), 0), lostOf = x => 60 * (1 - Math.exp(-x / 60));
  const skull = q => q.inj.some(i => i.a === "head" && i.lv === 3), threat = q => !!q && (skull(q) || q.inj.some(i => inside(i) && HURT[kindOf(i.a)][i.lv - 1][2] >= .1));
  /* 0 all right, 1 something is wrong, 2 going downhill, 3 out */
  function stage(){ const q = me.raw; if (!threat(q)) return 0; const l = lostOf(spilt(q)), h = skull(q) ? q.min : 0; return l >= 30 || h >= 60 ? 3 : l >= 21 || h >= 40 ? 2 : l >= 11 || h >= 20 ? 1 : 0; }
  function refuse(r){ me.wait = null; me.raw = { inj:r.inj.map(i => ({ a:i.a, lv:i.lv, x:i.x, at:i.at })), min:(me.raw ? me.raw.min : 0) + 3, lot:r.lot === undefined ? 0 : r.lot, kind:r.kind, what:r.what, ram:r.ram, v:r.v, dv:r.dv, car:r.car, mode:r.mode || S.mode, seed:r.seed, gear:r.gear, told:0 }; save(); }
  function worse(r){ const q = me.raw, all = r.inj.slice(); q.inj.forEach(i => { const had = all.find(j => j.a === i.a); if (!had) all.push(i); else if (had.lv < i.lv){ had.lv = i.lv; had.x = Math.max(had.x, i.x || 0); } }); r.inj = all.sort((a, b) => b.lv - a.lv || (b.x || 0) - (a.x || 0)); Object.assign(r, chance(r.inj, r.mode, 0, spilt(q))); me.raw = null; }
  /* the same crash, looked at now. how: "out" they passed out and somebody calls, "self" they get to the hospital by themselves */
  function later(how, mins){ const q = me.raw; if (!q) return null; q.min += mins || 0; if (skull(q) && q.min >= 60) q.inj.forEach(i => { if (i.a === "head" && i.lv === 3) i.lv = 4; });
    const r = Object.assign({ late:1, blows:[], end:null, when:Date.now() }, JSON.parse(JSON.stringify(q)), { mode:S.mode }), self = how === "self"; delete r.min; delete r.told; r.min = q.min; r.gear = q.gear || gear(); me.inj.forEach(i => { const j = r.inj.find(z => z.a === i.a); if (j && j.lv > i.lv) i.lv = j.lv; });
    Object.assign(r, chance(r.inj, S.mode, self, spilt(q))); if (self) r.self = 1; if (how === "out") r.awake = false; r.care = 1; r.died = r.sev >= 3 && !soft() && !DBG.god && r.lot >= r.live; return r; }
  function bleed(dt){ const q = me.raw; if (!q) return 0; if (!threat(q)){ me.raw = null; save(); return 0; } if (off()) return 0; q.min += dt * PER * (soft() ? .5 : 1); dirty += dt * .02; return stage(); }
  /* can they get up and drive off: awake, nothing worse than serious, and what they stand and hold on with still works */
  function able(r){ const bike = r.gear && r.gear.bike, no = re => r.inj.some(i => re.test(i.a) && i.lv >= 3); if (r.died || r.awake === false || r.sev > 3) return false; return !no(/^(back|neck)/) && !(bike ? no(/^(leg|foot|hips|handR|armR)/) : no(/^(leg|foot)L/) && no(/^(leg|foot)R/) || no(/^(arm|hand)L/) && no(/^(arm|hand)R/)); }
  const slim = r => { const o = {}; for (const k of ["inj", "sev", "iss", "rts", "lost", "help", "awake", "live", "gear", "kind", "v", "dv", "what", "ram", "seed", "when", "car", "mode", "died", "care", "lot", "self", "late", "end"]) if (r[k] !== undefined) o[k] = r[k]; return JSON.parse(JSON.stringify(o)); };
  function pend(r){ me.wait = r ? slim(r) : null; save(); }

  /* ---- the bill ----
     r: what take() gave. mend: what the repair of the car costs, prop: what was hit [[words, price]] */
  function bill(r, mend, prop){
    const list = [], H = r.help, add = (w, n, x) => list.push([w, Math.round(n), x || ""]), sum = l => l.reduce((a, q) => a + q[1], 0), sev = r.sev, todo = {}, seen = {};
    r.inj.forEach(i => HURT[kindOf(i.a)][i.lv - 1][3].forEach(d => { todo[d] = (todo[d] || 0) + (d === "xray" ? 1 : 0); }));
    const miles = Math.round(H.ride * (H.fly ? 2.1 : .62));
    if (sev >= 3 && !r.self){ if (H.fly){ add("Helicopter", 14800, "lift-off"); add("Flight, " + miles + " miles", miles * 118); } else { add("Ambulance with paramedics", 1380); add("Ride, " + miles + " miles", miles * 21); } }
    if (r.dead === "scene"){ add("Coroner", 0, "no charge"); }
    else { add("Emergency room", sev >= 4 ? 3950 : sev >= 3 ? 2650 : sev === 2 ? 1150 : 480); if (sev >= 3) add("Trauma team called in", sev >= 4 ? 10290 : 5900);
      Object.keys(DO).forEach(k => { if (k in todo && !(k === "exam" && sev >= 3)){ const n = k === "xray" ? Math.max(1, todo[k]) : 1; add(DO[k][0] + (n > 1 ? "s, " + n : ""), DO[k][1] * n); } });
      const cut = Object.keys(todo).filter(k => DO[k][3]), mins = cut.reduce((a, k) => a + DO[k][3], 0); if (mins){ add("Anesthesia, " + Math.round(mins / 6) / 10 + " h", 420 + mins * 14); }
      const pints = Math.round(clamp((r.lost - 12) / 6, 0, 12)); if (pints > 0) add("Blood, " + pints + (pints > 1 ? " bags" : " bag"), pints * 610);
      const icu = r.died ? (sev >= 4 ? 1 : 0) : sev >= 5 ? 9 + Math.round(r.iss / 12) : sev === 4 ? 4 : 0, ward = r.died ? 0 : sev >= 5 ? 16 : sev === 4 ? 9 : sev === 3 ? 4 : 0; r.icu = icu; r.ward = ward;
      if (icu) add("Intensive care, " + icu + (icu > 1 ? " nights" : " night"), icu * 7600); if (ward) add("Hospital bed, " + ward + " nights", ward * 2850); if (sev >= 2) add("Medicine", (icu + ward) * 145 + 60 * sev); const phys = r.died ? 0 : sev >= 3 ? (sev - 1) * 6 : 0; if (phys) add("Rehab, " + phys + " visits", phys * 165); }
    const full = sum(list), ins = !!S.insurance, cut = ins ? Math.round(full * .52) : Math.round(full * .35), fair = full - cut; let mine, paid = 0, aid = 0, ded = 0, share = 0;
    if (ins){ ded = Math.min(500, fair); share = Math.min(3500, Math.round((fair - ded) * .2)); mine = ded + share; paid = fair - mine; }
    else { const cap = Math.round(1500 + Math.max(0, S.money) * .25); mine = Math.min(fair, cap); aid = fair - mine; }
    const P = (prop || []).map(q => [q[0], Math.round(q[1])]), pw = sum(P), pm = ins ? Math.min(250, pw) : Math.min(pw, Math.round(400 + Math.max(0, S.money) * .10));
    return { list, full, ins, cut, fair, ded, share, paid, aid, mine, prop:P, propFull:pw, propMine:pm, mend:Math.round(mend || 0), owe:mine + pm }; }
  /* pay: what is in the pocket above the floor. all: everything that can be paid now. Otherwise a fifth now and the rest in parts */
  const KEEP = 500, can = () => Math.max(0, Math.round(S.money) - KEEP), down = b => Math.min(b.owe, can(), Math.max(100, Math.ceil(b.owe * .2)));
  const put = p => { me.debt = Math.max(0, me.debt - p); S.money -= p; me.t.paid += p; if (me.debt < 1){ me.debt = 0; me.plan = null; } };
  function pay(b, all){ const n = clamp(all ? b.owe : down(b), 0, can()), left = b.owe - n; S.money -= n; me.t.paid += n; S.bills += n; me.open = null; if (left >= 1) addDebt(left); refreshMoneyUI(); save(); return n; }
  function addDebt(n){ const w = me.plan; me.debt += n; me.plan = planOf(me.debt); if (w) Object.assign(me.plan, { fees:w.fees, miss:w.miss, col:w.col, first:w.first + n }); }
  /* a part of all real income goes to the bill, whatever it came from: a tenth, or a quarter once it is with the collectors. It counts toward the week's payment */
  const share = () => me.plan && me.plan.col ? .25 : .10;
  function owe(n){ if (!(me.debt > 0) || !(n > 0)) return 0; const p = Math.min(Math.ceil(me.debt), Math.round(n * share()), Math.max(0, Math.round(S.money))); if (me.plan) me.plan.got += p; put(p); save(); return p; }
  function payDebt(){ const p = Math.min(Math.ceil(me.debt), can()); if (p <= 0) return 0; put(p); if (me.plan) me.plan.got += p; refreshMoneyUI(); save(); return p; }
  /* the week's payment comes off by itself. Too little in the pocket is a late fee, twice in a row and the collectors take over. Fees stop at a fifth of the bill, and two good weeks get you out */
  const usd = n => "$" + Math.round(n).toLocaleString("en-US");
  function week(d){
    const p = me.plan; if (!p || !(me.debt > 0) || (p.due -= d) > 0) return; p.due = WEEK; const want = Math.max(0, Math.min(Math.ceil(me.debt), p.pay - p.got)), n = Math.min(want, can()); p.got = 0; put(n);
    if (!me.debt) say("The hospital bill is paid off", true);
    else if (n < want * .5){ const cap = Math.max(0, p.first * .2 - p.fees), first = !p.col && ++p.miss >= 2, fee = Math.round(Math.min(cap, LATE + (first ? me.debt * .1 : 0))); p.good = 0; p.fees += fee; me.debt += fee; if (first) p.col = 1;
      say(first ? "Collectors took over your hospital bill. They take a quarter of what you earn." : "Hospital payment missed" + (fee ? ", " + usd(fee) + " late fee" : "") + ". You owe " + usd(me.debt) + ".", true); }
    else { if (++p.good >= 2){ p.miss = 0; p.col = 0; } if (want) say("Hospital: paid " + usd(n) + ", " + usd(me.debt) + " left", true); }
    refreshMoneyUI(); save(); if (window.__saveGame) __saveGame(); }
  /* the bill stands from the moment help is called: closing the game in the hospital doesn't get you out of it */
  function hold(r, b){ me.open = { owe:b.owe, full:b.full, paid:b.paid, icu:r.icu || 0, ward:r.ward || 0 }; save(); }
  function unopened(){ const o = me.open; if (!o) return; me.open = null; if (o.owe >= 1) addDebt(o.owe); treat(o, o); }

  /* a stay in hospital, or one visit: the nights pass, everything is found, bones are set */
  function treat(r, b){ const n = (r.icu || 0) + (r.ward || 0), t = me.t; me.raw = null; me.wait = null; r.inj && r.inj.forEach && r.inj.forEach(i => delete me.bent[i.a]); t.visits++; t.nights += n; t.cost += b.full; t.insured += b.paid; me.last = { when:Date.now(), full:b.full, owe:b.owe, nights:n };
    pass(n); me.inj.forEach(i => { i.sure = .98; if (!i.seen){ i.seen = 1; i.left *= .34; } }); if (n) me.blur = 0; save(); return n; }
  /* a visit on foot for what is still untreated */
  function visit(){ const l = me.inj.filter(i => !i.seen).concat(Object.keys(me.bent).map(a => ({ a, lv:2 }))); if (!l.length) return null; const r = { inj:l.map(i => ({ a:i.a, lv:i.lv, x:i.lv })), kind:"visit" }; Object.assign(r, chance(r.inj)); r.sev = Math.min(2, r.sev); r.lost = 0; return r; }
  function bury(r, b){ const t = me.t, n = Math.max(0, Math.min((b ? b.owe : 0) + me.debt, Math.round(S.money) - 1000)); S.money -= n; refreshMoneyUI();
    const g = { name:me.name || "Driver " + me.n, dead:r.dead || "", when:Date.now(), v:r.v, kind:r.kind, what:r.what, bike:r.gear.bike ? 1 : 0, car:r.car, live:r.live, inj:r.inj.slice(0, 3).map(sided), days:Math.floor(t.days), km:Math.round(t.km), crashes:t.crashes, paid:n, look:r.look || null };
    me.gone.push(g); const keep = me.gone.slice(-40), no = me.n + 1; me = fresh(); me.gone = keep; me.n = no; save(); return g; }

  unopened();
  const api = { AREA, HURT, DO, LOSS, FLOOR, DAY, KEEP, SAY, judge, take, place, odds, chance, blows, gear, ride, harm, help, bill, pay, owe, payDebt, down, can, share, week, hold, WEEK, PARTS, treat, visit, bury, eff, sore, RE, step, bleed, stage, threat, refuse, later, able, pend, feelOf, pass, save, fix, off, soft, nameOf, sided, kindOf,
    get me(){ return me; }, set me(v){ me = v; }, heal(){ me.inj = []; me.blur = 0; me.bent = {}; me.raw = null; me.wait = null; save(); }, wipe(){ wiped = 1; try{ localStorage.removeItem(KEY); }catch(e){} }, fresh };
  return api;
})();
