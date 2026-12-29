/* ================================================================
   How each engine was put together, and how it can fail.
   A car's record (50a) carries four more things, and they move with the
   engine like its wear does:
     build  the choices of whoever built it, as short text ("gap2 oil0 q80").
            Text, so copying a record never ties two engines together
     ran    kilometres on this build (timing belt and oil age with it)
     fail   what went wrong last ("spun", "melt", ...), "" when nothing did
     failCyl  which cylinder it happened in
   ENGINE_BUILD.fx() turns the choices into numbers. Read by:
     10-core-physics  engine(E): the torque curve; knock, heat, oil pressure, how fast it revs
     50a              life(part): how fast each part wears
     96c2             step(dt): what lets go, and when
     97f2 / 98e1      compression, clearances, what you measure
   Every choice gives something and takes something. "1" is as the
   factory built it and changes nothing.
   ================================================================ */
const ENGINE_BUILD = window.ENGINE_BUILD = (() => {
  /* low, high: torque at the bottom and at the top of the revs. knock, heat, life per part (more is worse), top: how far past red it is safe */
  const O = {
    pist:{ name:"Piston crown", opts:[
      ["Dished", 420, "Less squeeze. Safe with a lot of boost.", { cr:-.8, low:-.022, high:-.012, knock:-.10 }],
      ["Flat", 0, "As the factory built it.", {}],
      ["Domed", 520, "More squeeze, more power. Knocks sooner.", { cr:.9, low:.030, high:.022, knock:.12, heat:1.5 }]] },
    gap:{ name:"Ring gap", opts:[
      ["Tight", 0, "Seals best. If it gets hot the ends touch.", { low:.016, high:.006, butt:1, oil:-.2 }],
      ["Normal", 0, "Room for the heat of the road.", {}],
      ["Wide", 0, "Made for boost. Burns some oil.", { low:-.014, high:-.004, butt:-1, oil:.6, wPiston:.85 }]] },
    bore:{ name:"Cylinders", opts:[
      ["Fresh hone", 180, "New cross pattern, so the rings seat again.", {}],
      ["Leave them", 0, "Worn walls stay worn.", { keep:1 }],
      ["Bore out", 640, "Bigger and dead round. Thinner walls run hotter.", { low:.018, high:.018, heat:2.2 }]] },
    gasket:{ name:"Head gasket", opts:[
      ["Thin", 160, "More squeeze, livelier. Closer to knock.", { cr:.5, low:.018, high:.012, knock:.07, wGasket:1.25 }],
      ["Normal", 0, "Three steel layers.", {}],
      ["Thick copper", 260, "Takes any boost. A little less power.", { cr:-.5, low:-.016, high:-.010, knock:-.08, wGasket:.55 }]] },
    skim:{ name:"Head face", opts:[
      ["Straight", 0, "Bolt it on as it is.", {}],
      ["Skim it flat", 220, "Takes the warp out, so the gasket seals.", { cr:.2, low:.004, flat:1, knock:.02 }]], std:0 },
    cam:{ name:"Cam timing", opts:[
      ["4° early", 0, "Pulls harder low down, runs out of breath on top.", { low:.050, high:-.045 }],
      ["Straight", 0, "On the marks.", {}],
      ["4° late", 0, "Wakes up at the top. Lazy in town.", { low:-.040, high:.045, rough:.4 }]] },
    spring:{ name:"Valve springs", opts:[
      ["Soft", 0, "Easy on the cam. The valves float early.", { low:.008, wValve:1.35, top:-.03 }],
      ["Normal", 0, "Good to the red line.", {}],
      ["Double", 380, "Holds the valves far past red. Costs some power.", { low:-.010, high:-.004, wValve:.45, top:.06 }]] },
    clear:{ name:"Bearing play", opts:[
      ["Tight", 0, "High oil pressure. Too tight for long runs at red.", { oilP:1.14, high:-.012, tight:1 }],
      ["Normal", 0, "0.05 mm, a hair's breadth.", {}],
      ["Loose", 0, "Spins freely at the top. Needs thick oil.", { oilP:.84, high:.014, loose:1 }]] },
    bolt:{ name:"Rod bolts", opts:[
      ["Use again", 0, "Stretched once already.", { rod:2.6 }],
      ["New", 60, "Fresh bolts, right torque.", {}],
      ["Race", 340, "Hold the rods far past red.", { rod:.12, top:.03 }]] },
    bal:{ name:"Crankshaft", opts:[
      ["As it is", 0, "Factory balance.", {}],
      ["Balanced", 300, "Smoother, kinder to the bearings.", { wBearing:.75, high:.006 }],
      ["Light, balanced", 780, "Revs up fast. A rougher idle.", { wBearing:.85, high:.012, inertia:.88, rough:.5 }]], std:0 },
    oil:{ name:"Oil", opts:[
      ["Thin 0W-20", 45, "Quick to the bearings when cold. Weak when hot.", { oilP:.88, low:.008, high:.008, cold:.5, hotOil:1.5 }],
      ["Normal 5W-40", 40, "Good for everything.", {}],
      ["Thick 20W-50", 45, "Strong when hot. Drags and wears when cold.", { oilP:1.12, low:-.010, high:-.010, cold:1.7, hotOil:.6 }]] },
    seal:{ name:"Apex seals", opts:[
      ["Iron", 180, "Quiet and tough. Holds up to normal boost.", { wPiston:.9 }],
      ["Normal", 0, "As the factory built it.", {}],
      ["Ceramic", 900, "Light and hard. Loves revs, hates knock.", { high:.02, top:.05, wPiston:.7, brittle:1 }]] },
    port:{ name:"Port timing", opts:[
      ["Small", 0, "Pulls low down.", { low:.05, high:-.04 }],
      ["Normal", 0, "As the factory cut it.", {}],
      ["Bridge port", 420, "Screams at the top. Idles like a drum.", { low:-.06, high:.07, rough:1, wPiston:1.2 }]] }
  };
  const std = k => O[k].std === undefined ? 1 : O[k].std;
  /* the text and back */
  const parse = t => { const o = {}; String(t || "").split(" ").forEach(w => { const m = /^([a-z]+)(\d+)$/i.exec(w); if (m) o[m[1]] = +m[2]; }); return o; };
  const text = o => Object.keys(o).filter(k => k === "q" ? true : O[k] && o[k] !== std(k)).map(k => k + o[k]).join(" ");
  const rec = () => CARS.now(), get = () => parse(rec().build);
  const at = k => { const v = get()[k]; return v === undefined || !O[k].opts[v] ? std(k) : v; };
  function set(k, n){ const o = get(); o[k] = n; rec().build = text(o); }
  /* how well the bolts were done up, 0..1 */
  const care = () => { const q = get().q; return q === undefined ? .8 : q / 100; };
  function setCare(v){ const o = get(); o.q = Math.round(clamp(v, 0, 1) * 100); rec().build = text(o); }

  let key = null, F = null;
  const BASE = { cr:0, low:0, high:0, knock:0, heat:0, oilP:1, inertia:1, top:0, butt:0, oil:0, tight:0, loose:0, rod:1, cold:1, hotOil:1, rough:0, brittle:0, wPiston:1, wGasket:1, wValve:1, wBearing:1, wTurbo:1 };
  const TIMES = { oilP:1, inertia:1, rod:1, cold:1, hotOil:1, wPiston:1, wGasket:1, wValve:1, wBearing:1, wTurbo:1 };
  function work(str){ const f = Object.assign({}, BASE), o = parse(str); Object.keys(o).forEach(k => { const q = O[k] && O[k].opts[o[k]]; if (!q) return; const d = q[3]; for (const p in d) if (p in f) f[p] = TIMES[p] ? f[p] * d[p] : f[p] + d[p]; });
    if (o.q !== undefined){ f.wGasket *= 1.45 - .55 * o.q / 100; f.rod *= 1.6 - .7 * o.q / 100; } return f; }
  function fx(){ const s = rec().build || ""; if (s !== key){ key = s; F = work(s); } return F; }
  /* torque at n = revs over red line */
  const curve = (f, n) => 1 + (n < .5 ? f.low : f.low + (f.high - f.low) * clamp((n - .5) / .4, 0, 1));
  const torque = n => curve(fx(), n);
  /* the engine with this build's torque curve: eng() in 10 goes through here, so the dyno, the ratings and the road all agree */
  const made = new WeakMap();
  function engine(E){ const s = rec().build; if (!s || E.electric) return E; let h = made.get(E); if (!h) made.set(E, h = {}); if (h[s]) return h[s]; const f = work(s); if (!f.low && !f.high) return h[s] = E;
    const a = E.curve[0][0], b = E.curve[E.curve.length - 1][0], pts = []; for (let i = 0; i <= 32; i++){ const r = a + (b - a) * i / 32; pts.push([r, torqueAt(E, r) * curve(f, r / E.redline)]); } return h[s] = Object.assign({}, E, { curve:pts, unbuilt:E }); }
  const life = k => fx()[k] || 1;
  /* what the choices come to, for the build room: change in % of power, pull low down, heat, life and safe revs */
  function sums(str, E){ if (E && E.unbuilt) E = E.unbuilt; const f = work(str), peak = E ? topPower(E, f) / topPower(E, BASE) : curve(f, .85), lf = (1 / f.wPiston + 1 / f.wGasket + 1 / f.wValve + 1 / f.wBearing) / 4 - Math.max(0, f.knock) * .9 - Math.max(0, f.butt) * .12 - f.tight * .05 - f.loose * .05 - (f.rod > 1.8 ? .12 : 0) + (f.rod < .5 ? .05 : 0) - Math.max(0, f.heat) * .03;
    return { power:(peak - 1) * 100, low:f.low * 100, knock:f.knock, heat:f.heat, life:(lf - 1) * 100, top:f.top * 100, f }; }
  function topPower(E, f){ let b = 0; for (let r = E.redline * .4; r <= E.redline; r += 100) b = Math.max(b, torqueAt(E, r) * curve(f, r / E.redline) * r); return b; }
  /* compression ratio of this build */
  const ratio = (E, f) => (E.diesel ? 17 : E.turbo ? 9.6 : 11.2) + (f || fx()).cr;

  /* ---------- what lets go. Each has its own cause, and its own look when the engine is opened ---------- */
  const FAILS = {
    spun:   { t:"A rod bearing spun", why:"The oil film broke. The shell welded itself to the crank and turned with it.", cause:"High revs with too little oil pressure.", find:"Blue crank pin, copper flakes in the oil, a shell worn right through.", fix:"New bearings and fresh oil. Keep the pressure up.", at:"rods" },
    rod:    { t:"A rod went through the block", why:"A rod bolt let go at full revs. The rod swung free and broke the block.", cause:"Old rod bolts, or revs far past red.", find:"A snapped rod and pieces in the oil pan.", fix:"Use new bolts, or race bolts if you rev it hard.", at:"rods" },
    melt:   { t:"A piston melted", why:"Knock blew the cool gas layer away. The bare crown got the full heat and burned through.", cause:"Long pulls at full throttle while it knocked.", find:"A hole in the piston and specks of metal on the spark plug.", fix:"Less boost or timing, better fuel, or dished pistons.", at:"pistons" },
    land:   { t:"A piston cracked", why:"Knock at low revs hit like a hammer. The edge between the rings broke off.", cause:"Full throttle at low revs in a high gear.", find:"A piece missing between the rings, and scored walls.", fix:"Shift down before you floor it.", at:"pistons" },
    butt:   { t:"The rings seized", why:"The rings grew with the heat until their ends met. They had nowhere to go and tore the wall.", cause:"A tight ring gap and an engine that ran too hot.", find:"Snapped rings and deep scores in the cylinder.", fix:"Give boosted engines a wider gap.", at:"pistons" },
    valve:  { t:"A valve dropped", why:"The spring could not keep up. The valve hung open, the piston hit it, and the head broke off.", cause:"Revs far past red.", find:"A bent stem and a piston with a crater in it.", fix:"Stronger valve springs, and mind the red line.", at:"head" },
    timing: { t:"The timing belt snapped", why:"The cams stopped while the crank kept turning. The pistons ran into the open valves.", cause:"An old belt.", find:"Missing teeth, bent valves, marks on the pistons.", fix:"Put a new belt on whenever the engine is open.", at:"timing" },
    gasket: { t:"The head gasket blew", why:"The hot head lifted a hair. Fire burned a path between two cylinders and into the coolant.", cause:"Driving on after it overheated.", find:"A burnt bridge in the gasket, and oil like coffee with milk.", fix:"Skim the head flat and fit a new gasket.", at:"gasket" },
    water:  { t:"Water locked a cylinder", why:"Coolant leaked in overnight. Water does not squeeze, so the rod bent instead.", cause:"Starting it with a blown head gasket.", find:"A bent rod and one piston that sits too low.", fix:"New gasket, new rod. Don't start it when it loses coolant.", at:"pistons" },
    turbo:  { t:"The turbo came apart", why:"The shaft lost its oil film, the wheel touched the housing and the blades let go.", cause:"Boost on a worn turbo, or low oil.", find:"A wheel without blades, and metal in the intake.", fix:"New turbo, clean oil, and let it idle before you switch off.", at:"exhaust" }
  };
  /* a rotary has no rods, pistons or valves, and an engine cooled by air has no coolant: the same faults, told as they are there */
  const SEAL = { t:"A rotor seal snapped", why:"Knock hit the seal from the side. It was hard and brittle, and it broke.", cause:"Knock at full throttle, or revs far past red.", find:"A broken seal, a scratched housing and no pressure in one rotor.", fix:"Less boost or timing, better fuel, and mind the red line." };
  const SHAFT = { t:"A rotor bearing melted", why:"The oil film broke. The bearing melted onto the shaft, and the rotor dropped and scraped the housing.", cause:"High revs with too little oil pressure.", find:"A blue shaft and copper flakes in the oil.", fix:"New bearings and fresh oil. Keep the pressure up." };
  const WET = { t:"A coolant seal failed", why:"The heat turned the rubber seal hard. Now burnt gas gets out and coolant gets in.", cause:"Driving on after it overheated.", find:"A hard, broken seal and rust in the chamber.", fix:"Fit new seals, and stop when it runs hot." };
  const ROTARY = { spun:SHAFT, rod:SHAFT, melt:SEAL, land:SEAL, butt:SEAL, valve:SEAL, timing:SEAL, gasket:WET, water:WET };
  const plain = E => E && E.unbuilt || E, air = E => !!plain(E) && plain(E).id === "vtwin";
  const story = (id, E) => { E = E || eng(); const q = FAILS[id]; return !q ? q : Object.assign({}, q, E.rotors ? ROTARY[id] : id === "gasket" && air(E) ? { why:"The hot head lifted a hair. Fire burned a path through the gasket and out between the fins.", find:"A burnt bridge in the gasket, and soot on the fins next to it." } : null); };
  /* the words on the road, for a rotary */
  const TOLD = { spun:"A rotor bearing is melting! Hear the knocking? Stop before it seizes.", rod:"The rotor bearing seized at full revs. The engine is gone.", melt:"A rotor seal broke from the knock. One rotor is dead.", land:"A rotor seal cracked from knocking at low revs. One rotor is dead.", butt:"A rotor seal seized from the heat and tore the housing.", gasket:"A coolant seal blew. White smoke, and it's losing coolant. Don't leave it standing like this.", water:"It stopped dead with a clunk. There is coolant in a rotor chamber." };
  const nCyl = () => { const E = eng(); return E.rotors || E.cyl || 4; };
  let acc = {}, last = -1, hotOff = 0, wasOn = false, sayT = {};
  const seenT = {}, tell = (k, s, t, loud) => { const on = S.time - (seenT[k] ?? -99) < 20 && S.time >= seenT[k]; seenT[k] = S.time; if (on && !loud || S.time >= (sayT[k] ?? -99) && S.time - (sayT[k] ?? -99) < s) return; sayT[k] = S.time; say(t, loud); };      /* a state is told once */
  const hit = (p, dt) => Math.random() < p * dt;
  /* nothing breaks without a word first: the first time a limit is reached the driver is told what is wrong and what to do.
     and which part. Only when it goes on for 10 s after that does the part give way */
  let told = {};
  const fair = (k, t) => { const at = told[k]; if (at === undefined || S.time - at > 40){ told[k] = S.time; sayT[k] = S.time; say(t, true); return false; } return S.time - at > 10; };
  const ofRed = () => "Shift up or lift off.";
  function mark(id, cyl){ const c = rec(); c.fail = id; c.failCyl = cyl === undefined ? Math.floor(Math.random() * nCyl()) : cyl; S.failAt = S.time; acc = {}; if (window.ENGINE_FAIL) ENGINE_FAIL.show(id, c.failCyl); }
  /* 96c2 broke something by its own rules: give it the story that fits */
  const note = id => { const c = rec(); if (!eng().electric) mark(id === "spun" && c.engBlown ? "rod" : id); };
  const put = (k, v) => { const c = rec(), d = Math.max(0, v - (c[k] || 0)); if (d <= 0) return; c[k] = (c[k] || 0) + d; c.engDmg = Math.min(100, (c.engDmg || 0) + d); };
  /* breaks it. how: "piston" runs on one cylinder less, "stop" ends it on the spot, "blow" ends it with a bang, "ill" keeps running badly */
  function fail(id, how, parts, line, cyl){
    if (DBG.god || eng().electric || S.engBlown) return false; const c = rec(); for (const k in parts) put(k, parts[k]); if (c.engDmg >= 100) c.engDmg = 99; if (eng().rotors && TOLD[id]) line = TOLD[id];
    if (how === "blow"){ if (window.engineBreak) engineBreak.blow(line); } else if (how === "stop"){ if (window.engineBreak) engineBreak.stop(line); } else if (how === "piston"){ if (window.engineBreak) engineBreak.piston(line); } else { S.shake = Math.max(S.shake, .5); say(line, true); }
    mark(id, cyl); return true;
  }
  /* 96c2 calls this every step while the engine is on or off */
  function step(dt){
    const E = eng(), c = rec(); if (last !== S.bodyIdx * 100 + S.engIdx){ last = S.bodyIdx * 100 + S.engIdx; acc = {}; wasOn = S.engineOn; } if (E.electric || DBG.god) return;
    const f = fx(), n = S.rpm / E.redline, on = S.engineOn && S.cranking <= 0, w = k => clamp((c[k] || 0) / 60, 0, 1), up = (k, rate, cool) => { acc[k] = Math.max(0, (acc[k] || 0) + (rate > 0 ? rate : -(cool || .6)) * dt); return acc[k]; };
    /* switched off by the key (S.keyOff, toggleEngine), hot, with boost still in it: the oil cooks in the turbo */
    if (S.engineOn && S.keyOff) S.keyOff = false; if (wasOn && !S.engineOn && S.keyOff && !S.engBlown){ if (E.turbo && hotOff > 1.5 && S.oilTemp > 96){ put("wTurbo", Math.min(60, (c.wTurbo || 0) + 1.6)); tell("cook", 120, "You switched it off hot. Let a turbo idle for a moment, or the oil cooks in it."); } }
    wasOn = S.engineOn; hotOff = on && S.boost > .5 ? Math.min(6, hotOff + dt) : Math.max(0, hotOff - dt * .7);
    /* a cylinder full of coolant */
    if (S.cranking > 0 && c.fail === "gasket" && !acc.tried){ acc.tried = 1; if (!air(E) && S.temp < 62 && Math.random() < .45){ S.cranking = 0; S.stalled = true; fail("water", "piston", { wPiston:46 }, "It stopped dead with a clunk. There is water in a cylinder, and the rod bent.", c.failCyl); return; } }
    if (!on) return; acc.tried = 0;
    const km = Math.abs(S.speed) * dt / 1000 + dt * n * .004; c.ran = (typeof c.ran === "number" ? c.ran : 0) + km;
    /* honest wear: slow, and in the hands of whoever built it. An engine reused with worn bolts and thick cold oil ages faster */
    acc.km = (acc.km || 0) + km; if (acc.km > 1){ const k = acc.km * .010 * (.5 + S.load); acc.km = 0; [["wPiston", 1], ["wBearing", .9], ["wValve", E.rotors ? 0 : .6], ["wTurbo", E.turbo ? .5 : 0]].forEach(q => { if (q[1] && (c[q[0]] || 0) < 30){ const d = k * q[1] * life(q[0]); c[q[0]] = (c[q[0]] || 0) + d; c.engDmg = Math.min(99, (c.engDmg || 0) + d); } }); }
    if (S.oilTemp < 45 && f.cold > 1 && n > .55) put("wBearing", (c.wBearing || 0) + dt * .12 * (f.cold - 1));
    if (f.oil > 0) S.oilLevel = clamp(S.oilLevel - dt * .00010 * f.oil * n, .1, 1);
    if (S.engBlown) return;
    /* bearing: too little pressure for the revs. Thin oil fades when hot, tight play burns up on a long run at red */
    const oilNeed = .55 + 1.3 * n * n, short = clamp((oilNeed - S.oilPressure * (S.oilTemp > 118 ? 1 / f.hotOil : 1)) / oilNeed, 0, 1), dry = Math.max(short > .25 && n > .45 ? short * 1.5 : 0, w("wBearing") > .8 && n > .75 ? .5 : 0, f.tight && n > .93 && S.oilTemp > 108 ? .28 : 0);
    if (c.fail === "spun"){ if (n > .5 && up("rod", n) > 9) fail("rod", "blow", { wPiston:50, wBearing:50 }, "The loose rod broke free and went through the block. The engine is gone.", c.failCyl); else if (hit(3.5, dt)) S.shake = Math.max(S.shake, .10 + .12 * n); tell("spun", 25, E.rotors ? "Loud knocking: a rotor bearing is going. Stop now and it can be saved." : "Loud knocking from below: a rod bearing has spun. Stop now and it can be saved."); }
    else if (up("dry", dry, .4) > 3 && fair("dryW", S.oilTemp > 105 ? "The oil is too hot and thin. Lift off for a bit, or a bearing goes." : "Oil pressure is low for these revs. Lift off, or a bearing goes.") && acc.dry > 5 && hit(.35, dt)) fail("spun", "ill", { wBearing:55 }, "A rod bearing spun! Hear the knocking? Stop before the rod lets go.");
    /* rod bolts */
    /* the rev limiter bounces up to 1.08 times red and is safe for a while; a wrong downshift goes past it */
    const lim = up("lim", n > .985 && S.throttle > .5 ? 1 : 0, .7); if (lim > 6) fair("limW", "You're holding it at the red line. " + ofRed()); if (n > 1.09 + f.top && hit(.05 * f.rod * (1 + 14 * (n - 1.09)), dt) || lim > 14 && n > .985 && !(S.valveFloat > 0) && fair("rodW", "The rod bolts are stretching at these revs. Lift off, or one lets go.") && hit(.012 * f.rod, dt)) return void fail("rod", "blow", { wPiston:50, wBearing:50 }, "A rod bolt let go at full revs. The rod is through the block.");
    /* valves that can't keep up */
    if (!E.rotors && (n > 1.09 + f.top || lim > 14 && S.valveFloat > 0 && fair("valveW", "The valves can't keep up. Lift off, or one hits a piston and bends.")) && hit(.035 * f.wValve * (1 + 3 * w("wValve")), dt)) return void fail("valve", "piston", { wValve:50, wPiston:38 }, "A valve dropped into the cylinder! It runs on one cylinder less.");
    /* knock: long and hot burns a hole, at low revs it cracks the edge */
    if (!E.diesel){ const k = S.knock || 0, tough = (window.__tune && __tune.now().fit.forged ? 1.8 : 1) * (E.rotors && f.brittle ? .5 : 1);
      if (up("melt", k > .45 && S.throttle > .6 && n > .42 ? (k - .3) / tough : 0, .5) > 3 && !S.pistonBroken && fair("meltW", "It's knocking hard. Lift off now, or a " + (E.rotors ? "rotor seal breaks." : "piston melts.")) && acc.melt > 6) return void fail("melt", "piston", { wPiston:55 }, E.rotors ? "An apex seal broke from the knock. One rotor is dead." : "A piston melted through! That was the knocking.");
      if (up("land", k > .45 && n <= .42 ? (k - .3) / tough : 0, .5) > 3 && !S.pistonBroken && fair("landW", "It's knocking at low revs. Shift down, or a " + (E.rotors ? "rotor seal cracks." : "piston cracks.")) && acc.land > 7) return void fail("land", "piston", { wPiston:45 }, "A piston cracked from knocking at low revs. Shift down next time."); }
    /* rings with no room to grow */
    if (!E.rotors && f.butt > 0 && S.temp > 108 && S.load > .5 && up("butt", 1, .3) > 3 && !S.pistonBroken && fair("buttW", "The piston rings are too tight for this heat. Lift off, or they seize.") && acc.butt > 7) return void fail("butt", "piston", { wPiston:48 }, "The piston rings seized from the heat and tore the cylinder.");
    /* gasket: heat lifts the head */
    if (c.fail !== "gasket" && w("wGasket") > .62 && S.temp > 109 && fair("gasW", "Too hot: " + (E.rotors ? "a coolant seal" : "the head gasket") + " is about to go. Ease off and let it cool.") && hit(.09 * f.wGasket, dt)){ const dry = air(E); if (!dry) S.coolantLow = true; fail("gasket", "ill", { wGasket:58 }, dry ? "The head gasket blew. It ticks on every stroke and has lost pull." : "The head gasket blew. White smoke, and it's losing coolant. Don't leave it standing like this."); }
    /* timing belt: only engines that have one */
    if (belted(E) && c.ran > 380 && hit(.00035 * Math.pow(c.ran / 380, 4) * (.4 + n) * (S.temp > 112 ? 6 : 1), dt)) return void fail("timing", "stop", { wValve:58, wPiston:30 }, "The timing belt snapped. The engine died on the spot.");
    if (E.turbo && E.id !== "scv8" && c.fail !== "turbo" && S.boost > E.turbo.maxBoost * .8 && w("wTurbo") > .55 && fair("turboW", "The turbo is whining: its bearing is worn. Lift off, or it comes apart.") && hit(.05 * (w("wTurbo") - .4) * (S.oilLevel < .4 ? 4 : 1), dt)){ S.boost = 0; fail("turbo", "ill", { wTurbo:60, wPiston:12 }, "The turbo came apart! No more boost, and the engine swallowed some of it."); }
  }
  const belted = E => ["i3t","i4t","na4","i5t","v6","ttv8","flat4t"].indexOf(E.id) >= 0;
  /* a repair of the part clears the story that goes with it */
  function mended(part){ const c = rec(), q = { spun:["wBearing"], rod:["wBearing","wPiston"], melt:["wPiston"], land:["wPiston"], butt:["wPiston"], valve:["wPiston","wValve"], timing:["wValve"], gasket:["wGasket"], water:["wPiston"], turbo:["wTurbo"] }[c.fail]; if (q && q.every(k => (c[k] || 0) < 1)){ if (c.fail === "timing") c.ran = 0; c.fail = ""; c.failCyl = 0; acc = {}; } if (part === "belt") c.ran = 0; }
  return { fair, O, FAILS, story, air, std, get, at, set, care, setCare, fx, work, torque, curve, engine, life, sums, ratio, step, fail, note, mended, belted, text, parse, topPower, get acc(){ return acc; } };
})();
