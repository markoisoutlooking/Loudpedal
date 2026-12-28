/* ================================================================
   LOOKS — how each car is dressed. One plain object per car, kept in
   S.carCustom[bodyIdx] and saved with the game. S.look is the look of
   the car being driven. Parts are bought once and then fit every car.
   Drawing is in 61a-px-custom.js, the garage screen in 96-garage.html.
   ================================================================ */
const LOOKS = (function(){
  const hexes = s => s.split(" ").map(h => "#" + h);
  const COLOURS = hexes("e5e7eb a9b2be 6b7482 3a414d 1f2430 c81e1e 8f1420 c74e12 f07a1e eab308 f5dc7a 7ab62e 166534 0f7a5a 0d9488 3fc1d0 7cc4f0 2563eb 1b3a8a 4338ca 7c3aed b56bf0 db2777 f59ac0 7a4a2a c9a877");
  const BRIGHT = hexes("f4f2ec 14181f 6b7482 e2382c ff7a1a ffc82e 7ed957 12a150 19d3c5 38bdf8 2563eb 7c3aed ff4fa3 d4a017");
  const CABC = [""].concat(hexes("ffffff ffd9a0 ff8a1f ff3030 ff3fb4 8b3dff 2b5bff 38bdf8 19ffd8 3fff6e"));      /* light in the cabin */
  const TAILC = [""].concat(hexes("ff2a1a ff5a1f ff9d2e ff3f8e c04bff 4f7bff 2fd6e8 f2f6fa"));
  const RIMC = hexes("c7d0dc f1f5f9 8b939e 3a4049 191d24 d4a017 a8652a b3231b 2563eb 8a5cff 12a150 ff4fa3");
  const TINTC = [""].concat(hexes("3a6ea5 7a4ab8 b0508a c06a2a a8342a 3c8a5a c9a23c"));
  const LAMPC = [""].concat(hexes("ffffff cfe4ff 8fd0ff 5b8cff 9a6bff e06bff ff6fae ff5a4a ff9a3c ffd23a c6ff4a 6dff9a 4af0dc"));
  /* id, name, price; "" is what the car leaves the factory with */
  const PARTS = {
    finish:[["gloss","Gloss",0],["metallic","Metallic",0],["satin","Satin",0],["matte","Matte",0],["faded","Faded",0],["pearl","Pearl",900],["flake","Big flake",1200],["candy","Candy",1800],["shift","Color shift",4500],["chrome","Chrome",6000],["satinchrome","Satin chrome",3800],["brushed","Brushed metal",2600],["patina","Barn find",700]],
    stripe:[["","None",0],["centre","Over the top",200],["pin","Pinstripes",150],["rocker","Rocker",200],["side","Wide side",250],["hockey","Hockey stick",300],["bars","Slant bars",300],["bee","Tail band",250],["offset","Offset stripe",250],["chevron","Chevrons",300]],
    wrap:[["","None",0],["fade","Fade",600],["split","Split",500],["slash","Slash",500],["shards","Shards",900],["waves","Waves",700],["flames","Flames",1200],["bolt","Lightning",900],["splash","Splash",900],["checker","Checkers",700],["tiger","Tiger",1100],["camo","Camo",800],["digital","Pixel camo",1000],["bomb","Sticker bomb",1400],["carbon","Full carbon",5000],["retro","Retro stripes",800],["team","Works team",1500],["scallop","Scallops",1000],["drip","Dripping paint",900],["halftone","Dot fade",700],["topo","Contour lines",800],["galaxy","Galaxy",1800],["circuit","Circuit",1100],["hex","Honeycomb",1000],["scales","Dragon scales",1300],["rays","Sun rays",900],["brush","Brush strokes",800],["speed","Speed lines",700],["palm","Palm leaves",1000]],
    plate:[["","Roundel",0],["square","Square plate",0],["slant","Slant plate",0],["outline","Outlined",0],["big","Big digits",0]],
    wheel:[["","Factory",0],["five","Five spoke",300],["steel","Steel",150],["star","Six star",500],["rally","Rally",500],["ten","Ten spoke",700],["multi","Split five",700],["mesh","Mesh",900],["turbine","Turbine",900],["blade","Blade",1200],["tri","Three spoke",1000],["deepdish","Deep dish",1300],["wire","Wire",1100],["aero","Aero disc",1400],["moon","Moon cap",600],["whitewall","White wall",600],["bead","Off-road",900],["cup","Cup five",850],["fan","Fan blade",950],["spider","Spider",1000],["dish4","Four spoke dish",650],["swirl","Swirl",1000],["razor","Razor five",1100],["split6","Split six",950],["turbofan","Turbofan",1500],["crown","Eight spoke dish",900],["bigfour","Big four",850]],
    rimFin:[["","Painted",0],["lip","Polished lip",250],["two","Machined face",400],["chrome","Chrome",700],["black","Black chrome",800],["neo","Neo chrome",1600]],
    tyre:[["","Plain",0],["letters","White letters",120],["white","White line",90],["red","Red line",90],["yellow","Yellow line",90]],
    calStyle:[["","Plain",0],["stripe","White stripe",80],["two","Two-tone",120],["chrome","Polished",250],["carbon","Carbon",400]],
    front:[["","Stock",0],["lip","Lip",400],["dam","Air dam",700],["race","Race splitter",1500],["bull","Bull bar",800],["canard","Canards",350],["vsplit","Winged splitter",1100]],
    hood:[["","Stock",0],["vents","Vents",500],["scoop","Scoop",700],["cowl","Cowl",800],["carbon","Carbon",1500],["engine","Open engine",2600],["blower","Blower",3500],["louver","Louvers",650],["twin","Twin scoops",800],["bulge","Power bulge",450]],
    roof:[["","Stock",0],["fin","Shark fin",150],["scoop","Air scoop",600],["lights","Light bar",700],["rack","Rack",400],["box","Roof box",450],["tyre","Spare tires",500],["board","Surfboard",350],["rearlip","Rear lip",400],["bar","Light tube bar",600],["sirens","Twin horns",250]],
    wing:[["","Factory",0],["none","Removed",0],["lip","Lip",300],["duck","Ducktail",600],["street","Street",800],["gt","GT wing",1800],["twin","Twin deck",2400],["drag","Drag wing",3000],["swan","Swan neck",2200],["whale","Whale tail",1400],["bow","Curved wing",1200]],
    skirt:[["","Stock",0],["side","Skirts",500],["blade","Race blades",1200],["step","Step bars",450]],
    fender:[["","Stock",0],["lipped","Lipped",500],["bolt","Bolt-on",1200],["wide","Wide body",2500],["flaps","Mud flaps",150]],
    rear:[["","Stock",0],["diffuser","Diffuser",900],["tow","Tow strap",80],["wheelie","Wheelie bar",900],["chute","Parachute",1200]],
    exhaust:[["","Stock",0],["twin","Twin tips",300],["big","Big bore",450],["side","Side pipes",900],["sky","Sky pipes",1300],["stacks","Stacks",1100]],
    pipe:[["","Factory",0],["quiet","Quiet",350],["sport","Sport",700],["titan","Titanium",2600],["straight","Straight pipe",450],["none","No exhaust",0]],
    lampFx:[["","Stock",0],["ring","Halo rings",600],["strip","Light strips",700],["fog","Fog lamps",300],["far","Long beam",900]],
    tailFx:[["","Stock",0],["smoke","Smoked",250],["bar","Light bar",900],["dark","Smoked bar",1100]],
    trim:[["black","Black",0],["body","Body color",0],["accent","Own color",0],["carbon","Carbon",1000]]
  };
  const FACTORY = { paint:"#c74e12", finish:"metallic", tint:.35, tintCol:"", stance:0, wheel:"", rim:"", rimFin:"", rimSize:1, tyre:"", caliper:"", calStyle:"", lampCol:"", lampFx:"", tailCol:"", tailFx:"", cabCol:"",
    stripe:"", stripeCol:"#f4f2ec", wrap:"", wrapCol:"#14181f", wrapCol2:"#e2382c", number:"", plate:"", numCol:"", roofCol:"", trim:"black", trimCol:"#e2382c",
    hood:"", roof:"", wing:"", front:"", skirt:"", rear:"", exhaust:"", pipe:"", fender:"", lowCol:"", stk:"" };
  const KIT = ["stripe","stripeCol","wrap","wrapCol","wrapCol2","number","plate","numCol","roofCol","trim","trimCol","hood","roof","wing","front","skirt","rear","exhaust","fender","lowCol","stk"];
  /* colours a wrap starts with; the second set is for cars painted close to the first */
  const WRAP_START = { flames:["#ffc82e","#e2382c","#14181f","#e2382c"], camo:["#4b5a35","#23291d","#8d7a56","#4a3c2a"], digital:["#8b95a2","#2c333f","#3a414d","#c7d0dc"], bolt:["#ffc82e","#14181f","#38bdf8","#14181f"], tiger:["#14181f","","#f4f2ec",""], bomb:["#ff4fa3","#38bdf8","#ffc82e","#12a150"], splash:["#19d3c5","#ff4fa3","#f4f2ec","#ff7a1a"], waves:["#2563eb","#f4f2ec","#f4f2ec","#14181f"], shards:["#14181f","#6b7482","#f4f2ec","#6b7482"], checker:["#14181f","","#f4f2ec",""] };
  const far = (a, b) => { const p = pxRGB(a), q = pxRGB(b); return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 170; };
  function wrapStart(id, paint){ const w = WRAP_START[id] || ["#14181f","#e2382c","#f4f2ec","#e2382c"], n = far(w[0], paint) ? 0 : 2; return { wrapCol:w[n], wrapCol2:w[n + 1] || "#e2382c" }; }
  const FACTORY_PAINT = [0,2,1,1,3,4,7,6,5,9,2,3,9,3,6,6,4,1,6,8,2,6,7,9,9,1,1,2,7,1,6,0,4,3,7,1,4,2,6,3];
  const stock = i => Object.assign({}, FACTORY, { paint:(BODIES[i] && BODIES[i].paint) || PAINTS[FACTORY_PAINT[i % 40] || 0][1] });
  const isHex = v => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
  /* anything loaded from an old or damaged save is checked field by field */
  function clean(raw, i){
    const L = stock(i); if (!raw || typeof raw !== "object") return L;
    for (const k in L){ const v = raw[k];
      if (PARTS[k]){ if (PARTS[k].some(p => p[0] === v)) L[k] = v; }
      else if (k === "tint") { if (isFinite(v) && v !== null) L[k] = clamp(+v, 0, 1); }
      else if (k === "stance") { if (isFinite(v) && v !== null) L[k] = clamp(+v, -1, 1); }
      else if (k === "rimSize") { if (isFinite(v) && v) L[k] = clamp(+v, .9, 1.1); }
      else if (k === "stk") L[k] = STICKERS.clean(v);
      else if (k === "number") { if (/^\d{1,2}$/.test(v)) L[k] = String(v); }
      else if (isHex(v) || v === "" && FACTORY[k] === "") L[k] = v; }
    /* until the exhaust was a choice of its own, the pipe ends made the sound: such a car keeps what it had */
    if (raw.pipe === undefined && EXHAUST.BY_TIPS[raw.exhaust]) L.pipe = EXHAUST.BY_TIPS[raw.exhaust];
    return L;
  }
  /* looks saved before the garage was rebuilt */
  function fromOld(c, i){
    const L = stock(i), w = WHEEL_STYLES[c.wheel | 0];
    if (PAINTS[c.paint]) L.paint = PAINTS[c.paint][1];
    if (PARTS.finish.some(p => p[0] === c.finish)) L.finish = c.finish;
    if (w && (c.wheel | 0) > 0){ L.wheel = w.kind; L.rim = w.rim; S.ownedLooks["wheel:" + w.kind] = true; }
    if (c.finish === "pearl") S.ownedLooks["finish:pearl"] = true;
    if (c.twoTone) L.roofCol = "#1c2028";
    if (isFinite(c.tint)) L.tint = c.tint; if (isFinite(c.stance)) L.stance = c.stance;
    if (c.spoiler === false || c.spoilerType === "none") L.wing = "none"; else if (c.spoilerType === "lip"){ L.wing = "lip"; S.ownedLooks["wing:lip"] = true; }
    return L;
  }
  const isOld = c => c && typeof c === "object" && typeof c.paint === "number";
  const lookOf = i => { const c = S.carCustom[i]; return isOld(c) ? fromOld(c, i) : clean(c, i); };
  const price = (slot, id) => { const p = (PARTS[slot] || []).find(q => q[0] === id); return p ? p[2] : 0; };
  const owns = (slot, id) => !price(slot, id) || !!S.ownedLooks[slot + ":" + id];
  /* fitted parts that are not paid for yet */
  const unpaid = L => Object.keys(PARTS).filter(k => !owns(k, L[k])).map(k => { const p = PARTS[k].find(q => q[0] === L[k]); return { slot:k, id:p[0], name:p[1], price:p[2] }; });
  /* what each body can take */
  function fits(i, slot){
    const M = CAR_ART[BODIES[i].style] || {}, slab = M.box || M.bus || M.food;
    if (slot === "hood") return !slab && !M.cage && !/van|kei/.test(BODIES[i].style);
    if (slot === "roof") return !M.box && !M.cage && !M.open && !M.police && !M.taxi;
    if (slot === "wing") return !slab && !M.cage && !M.lifted;
    if (slot === "pipe" && M.bike) return true;      /* the silencer. Its end is where the bike has it */
    if (slot === "exhaust" || slot === "pipe") return !M.ev && !M.cage && !M.lifted;
    if (slot === "wheel" || slot === "rimFin" || slot === "tyre") return !M.lifted && !M.cage && !M.box;
    if (["front","skirt","fender","rear"].indexOf(slot) >= 0) return !M.cage && !M.lifted && !(M.box && slot !== "front");
    return true;
  }
  /* what shows behind the wheels: the car's own brakes plus the calipers and discs fitted in the garage.
     try_ = another set of parts to look at, before buying */
  function brakeKit(i, style, try_){
    const f = try_ || (S.carTune && S.carTune[i] && S.carTune[i].fit) || {}, t = CHASSIS.spec(i).tier;
    return { c:clamp(Math.max(0, t - 1) + (f.cal || 0), 0, 5), d:clamp([0, 1, 2, 2][t] + (f.disc || 0), 0, 5), t:["", "drill", "slot", "carbon"][f.disc || 0] || (t > 1 ? "drill" : ""), s:style || "" };
  }
  /* whole looks to try on, put together from the parts above. Colors not named here keep the car's own */
  const IDEAS = [
    { id:"clean", name:"Clean daily", look:{ paint:"#6b7482", finish:"satin", wheel:"ten", rim:"#191d24", caliper:"#e2382c", tint:.6, stance:-.35 } },
    { id:"track", name:"Track day", look:{ paint:"#e5e7eb", finish:"gloss", stripe:"offset", stripeCol:"#e2382c", number:"27", wheel:"five", rim:"#d4a017", tyre:"red", caliper:"#ffc82e", front:"race", wing:"gt", skirt:"blade", stance:-.5 } },
    { id:"stealth", name:"Stealth", look:{ paint:"#1f2430", finish:"matte", wheel:"blade", rim:"#191d24", rimFin:"black", caliper:"#14181f", tint:1, stance:-.6, wing:"duck", front:"lip", trim:"carbon" } },
    { id:"show", name:"Show car", look:{ paint:"#7c3aed", finish:"candy", wheel:"spider", rim:"#c7d0dc", rimFin:"chrome", tyre:"white", stance:-1, lampCol:"#e06bff", lampFx:"ring", cabCol:"#ff3fb4", skirt:"side" } },
    { id:"rally", name:"Rally", look:{ paint:"#2563eb", finish:"gloss", wrap:"team", wrapCol:"#f4f2ec", wrapCol2:"#ffc82e", number:"8", plate:"square", wheel:"rally", rim:"#f1f5f9", roof:"scoop", fender:"flaps", front:"dam", stance:.35 } },
    { id:"seventies", name:"Seventies", look:{ paint:"#f5dc7a", finish:"gloss", wrap:"retro", wrapCol:"#e2382c", wrapCol2:"#ff7a1a", wheel:"deepdish", rim:"#c7d0dc", tyre:"letters", stance:-.25, wing:"duck" } },
    { id:"hotrod", name:"Hot rod", look:{ paint:"#1f2430", finish:"gloss", wrap:"flames", wrapCol:"#ffc82e", wrapCol2:"#e2382c", wheel:"dish4", rim:"#f1f5f9", rimFin:"chrome", tyre:"letters", hood:"blower", exhaust:"side", stance:-.4 } },
    { id:"neon", name:"Night neon", look:{ paint:"#0d9488", finish:"shift", wheel:"turbine", rim:"#191d24", rimFin:"neo", tint:.5, lampCol:"#4af0dc", lampFx:"strip", tailCol:"#ff3f8e", tailFx:"bar", cabCol:"#19ffd8", stance:-.7, wing:"street", trim:"carbon" } },
    { id:"barn", name:"Barn find", look:{ paint:"#7cc4f0", finish:"patina", wheel:"steel", rim:"#a8652a", tyre:"white", tint:.15, stance:-.8, roof:"rack" } },
    { id:"mirror", name:"Mirror", look:{ paint:"#e5e7eb", finish:"chrome", wheel:"aero", rim:"#f1f5f9", rimFin:"chrome", caliper:"#2563eb", tint:.8, stance:-.5, exhaust:"twin" } },
    { id:"duo", name:"Two tone", look:{ paint:"#f5dc7a", finish:"gloss", lowCol:"#7a4a2a", wheel:"spider", rim:"#f1f5f9", tyre:"white", lampCol:"#ffd23a", lampFx:"fog", cabCol:"#ffd9a0", stance:-.4 } },
    { id:"drag", name:"Drag strip", look:{ paint:"#e2382c", finish:"candy", wrap:"speed", wrapCol:"#ffc82e", wrapCol2:"#f4f2ec", number:"9", plate:"slant", wheel:"razor", rim:"#c7d0dc", rimFin:"chrome", tyre:"letters", hood:"bulge", wing:"drag", pipe:"none", stance:-.35, stk:"flame,640,58,66,0,#ffc82e;bolt,350,58,62,12,#ffc82e" } },
    { id:"tuner", name:"Street tuner", look:{ paint:"#e5e7eb", finish:"pearl", wrap:"brush", wrapCol:"#ff4fa3", wrapCol2:"#19d3c5", wheel:"split6", rim:"#ff4fa3", wing:"swan", front:"canard", skirt:"side", pipe:"titan", exhaust:"twin", tint:.6, stance:-.7, stk:"w2:TOUGE,520,58,56,-4,#f4f2ec;paw,350,48,50,-14,#ffc82e" } },
    { id:"space", name:"Deep space", look:{ paint:"#1f2430", finish:"satin", wrap:"galaxy", wrapCol:"#141a3a", wrapCol2:"#b56bf0", wheel:"swirl", rim:"#191d24", rimFin:"neo", tint:.8, lampCol:"#9a6bff", lampFx:"strip", cabCol:"#8b3dff", wing:"whale", stance:-.6, stk:"bolt,520,56,70,14,#ffd21f" } },
    { id:"beach", name:"Beach day", look:{ paint:"#3fc1d0", finish:"gloss", wrap:"palm", wrapCol:"#0f7a5a", wrapCol2:"#f4f2ec", wheel:"bigfour", rim:"#f1f5f9", tyre:"white", roof:"board", stance:.2, stk:"sun,430,54,84,0,#ffc82e;wave,600,54,66,0,#2563eb" } },
    { id:"pro", name:"Factory racer", look:{ paint:"#f4f2ec", finish:"gloss", wrap:"rays", wrapCol:"#2563eb", wrapCol2:"#e2382c", number:"44", wheel:"turbofan", rim:"#f1f5f9", caliper:"#e2382c", front:"vsplit", hood:"louver", wing:"swan", skirt:"blade", pipe:"straight", stance:-.6, stk:"flag,650,56,54,0,#e2382c;w3:LOUD,350,40,34,0,#ffc82e" } }
  ];
  function idea(q, i){ const d = Object.assign(stock(i), { wing:"" }, q.look); for (const k in PARTS) if (!fits(i, k)) d[k] = stock(i)[k]; if (d.hood && !fits(i, "hood")) d.hood = ""; return clean(d, i); }
  /* options for pxCar */
  function opts(L, i){
    const kit = {}, M = CAR_ART[BODIES[i].style] || {}; for (const k of KIT) kit[k] = PARTS[k] && !fits(i, k) ? "" : L[k]; if (L.pipe === "none" && fits(i, "pipe")) kit.exhaust = "none";
    return { kit, spoiler:true, spoilerType:"wing", finish:L.finish, tint:L.tint, tintCol:L.tintCol, stance:L.stance, sillU:M.sill,
      wheelKind:L.wheel || undefined, rim:L.rim || undefined, rimSize:L.rimSize, caliper:L.caliper || undefined, brk:Object.assign(brakeKit(i, L.calStyle), fits(i, "tyre") ? { y:L.tyre, f:L.rimFin } : null), lampCol:L.lampCol || undefined, lampFx:L.lampFx || undefined, tailCol:L.tailCol || undefined, tailFx:L.tailFx || undefined, cabCol:L.cabCol || undefined };
  }
  /* wear a look on the car being driven */
  function wear(L, i){
    S.look = Object.freeze(Object.assign({}, L)); if (i === undefined) i = S.bodyIdx;
    const w = L.wing; S.spoilerType = w === "none" ? "none" : w === "lip" || w === "duck" ? "lip" : "wing"; S.spoiler = w !== "none";
    if (i === S.bodyIdx && (bodyOwned(i) || S.testDriveBody !== i)) S.carCustom[i] = S.look;
  }
  function set(patch){ wear(Object.assign({}, S.look, patch)); if (window.renderShowroom) renderShowroom(); }
  const GLOW = { steady:350, pulse:600, chase:800, rainbow:1500 }, GLOW_BACK = "refund:glow";
  /* called once after a save is read, with the raw saved values */
  function restore(old, body){
    if (!S.ownedLooks || typeof S.ownedLooks !== "object") S.ownedLooks = {};
    /* the light under the car is gone from the game: what was paid for it comes back once. The garage tells the player (GLOW_BACK) */
    if (old && old.underglowKit) S.ownedLooks["glow:steady"] = true;
    let back = 0; for (const k in GLOW) if (S.ownedLooks["glow:" + k]){ back += GLOW[k]; delete S.ownedLooks["glow:" + k]; } if (old) delete old.underglowKit;
    if (back){ S.money += back; S.ownedLooks[GLOW_BACK] = (+S.ownedLooks[GLOW_BACK] || 0) + back; }
    if (old && old.ownedPaints && Object.keys(old.ownedPaints).length > 9) S.ownedLooks["finish:pearl"] = true;
    if (old && typeof old.paintIdx === "number" && !S.carCustom[body]) S.carCustom[body] = { paint:old.paintIdx, wheel:old.wheelIdx, finish:old.finish, twoTone:old.twoTone, tint:old.tint, stance:old.stance, spoiler:old.spoiler, spoilerType:old.spoilerType };
    for (const l of Object.values(S.carCustom || {}).concat(S.lookSlots || [])) if (l && l.pipe === undefined && EXHAUST.BY_TIPS[l.exhaust] && S.ownedLooks["exhaust:" + l.exhaust]) S.ownedLooks["pipe:" + EXHAUST.BY_TIPS[l.exhaust]] = true;
    for (const i in S.carCustom) if (BODIES[i]) S.carCustom[i] = lookOf(+i); else delete S.carCustom[i];
    S.lookSlots = Array.isArray(S.lookSlots) ? S.lookSlots.slice(0, 8).map(l => l ? clean(l, 0) : null) : [];
  }
  Object.assign(S, { ownedLooks:{}, lookSlots:[], look:Object.freeze(stock(S.bodyIdx)) });
  return { GLOW_BACK, IDEAS, idea, PARTS, COLOURS, BRIGHT, CABC, TAILC, RIMC, TINTC, LAMPC, KIT, stock, clean, brakeKit, lookOf, price, owns, unpaid, fits, opts, wear, set, restore, wrapStart };
})();
