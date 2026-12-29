/* ================================================================
   A BIKE BY THE ROADSIDE: what goes wrong on two wheels, and what can be
   done about it there. 58 asks BIKE_TROUBLE.LIST instead of its own list
   when you sit on a bike. The scene is 97t2-bike-roadside.html.
     Kazeno RR          water cooled, chain, cast wheels with no tube
     Brannock Drifter   air cooled, toothed belt, wire wheels with tubes
   Kept with the bike, next to its other faults (CARS.now()):
     drv    "off"   the chain jumped off      "snap"  chain or belt broke
            both go with S.beltBroken: nothing turns the wheel any more
     links  0..1    how worn and loose the chain or belt is
     nail   1       a nail in the tire, so a sport bike's tire can be plugged
     hot    1       the air cooled engine ran too hot
     fall   0..3    after a fall: 1 bent, 2 broken, 3 the fork is bent
     lie    1       it still lies on the road
   The falls themselves are 39b, and who is badly hurt goes to 98u1. This
   takes over when the rider is on their feet again and has walked back to
   a bike that needs work (S.wreck.phase "lift"): fell() says how much.
   ================================================================ */
const BIKE_TROUBLE = window.BIKE_TROUBLE = (() => {
  const sport = () => !!BIKES.KIND[bodyDef().style].sport, tubes = () => /bobber|chopper/.test(BIKES.KIND[bodyDef().style].look), rec = () => CARS.now(), play = (n, o) => { if (window.sfx) sfx(n, o); };
  const save = () => { if (window.__saveGame) __saveGame(); };
  const plugs = () => (S.flatTire && S.softFlat && rec().nail || S.spikeDamage > 0) && S.rimWear < .12;      /* a clean hole in a tire that wasn't ridden flat */
  const LIST = [
    { id:"fall", get dead(){ return rec().fall > 1; }, test:() => rec().fall > 0 && S.damage < 99.5,
      title:() => rec().fall > 2 ? "The fork is bent" : rec().lie ? "The bike is down" : rec().fall > 1 ? "The lever is broken" : "The lever is bent",
      text:() => rec().fall === 1 ? "You're on your feet. A lever is bent and one side is scraped." : rec().fall === 2 ? "You're on your feet. A lever snapped and the bar is bent." : "You're on your feet. This bike can't be ridden.",
      own:{ has:() => rec().fall === 1, name:"Bend it back yourself", does:"Free, with the tools under the seat" },
      call:{ on:() => rec().fall < 3, name:"Call a mechanic", does:() => rec().fall === 1 ? "New lever, and all bolts tight" : "New lever and a straight bar", get cost(){ return rec().fall === 1 ? 110 : 240; } },
      fix:() => { rec().fall = rec().lie = 0; }, done:how => "It rides straight again. The scratches are for the workshop.", job:"align",
      talk:["I dropped the bike. I'm okay.", "You first, then the bike. I've got levers and a bar with me."] },
    { id:"frame", dead:1, test:() => S.damage >= 99.5, title:"The bike is finished", text:"The frame is bent. Nobody can fix that by the road.", job:"front" },
    { id:"engine", dead:1, test:() => S.engDmg >= 100, title:"The engine is finished", text:"It has to come out of the frame, and that takes a workshop.", job:"engine" },
    { id:"box", dead:1, test:() => S.boxBroken, title:"The gearbox is broken", text:"No gear goes in. The engine has to come out for that.", job:"gearbox" },
    { id:"chain", dead:1, test:() => S.beltBroken, title:() => !sport() ? "The rear belt tore" : rec().drv === "off" ? "The chain came off" : "The chain snapped",
      text:() => "The engine runs, but nothing turns the back wheel.",
      own:{ has:() => sport() && rec().drv === "off", name:"Put the chain back on", does:"Free, and dirty hands" },
      call:{ name:"Call a mechanic", does:() => !sport() ? "Emergency belt, good for 25 miles" : rec().drv === "off" ? "Puts it on and sets it right" : "New chain, riveted here", get cost(){ return !sport() ? 150 : rec().drv === "off" ? 60 : 190; } },
      fix:how => { const c = rec(); c.links = sport() ? how === "own" ? .45 : 0 : .5; c.beltAt = sport() ? 0 : S.carKm + 40; c.drv = ""; S.beltBroken = false; },
      done:() => sport() ? "The chain sits tight again." : "The emergency belt holds for about 25 miles. Get a real one in the workshop.", job:"belt",
      get talk(){ return !sport() ? ["The back belt tore.", "A real one means taking the arm off. I've got one with pins."] : ["The chain's gone.", "Don't roll it any further. I'll bring one."]; } },
    { id:"battery", dead:1, test:() => batteryFlat() && !S.engineOn && !(S.cranking > 0), title:"The battery is flat", text:"It only clicks when you press the starter.",
      own:{ has:() => S.jumpPack, name:"Use your jump pack", does:"Free, every time" }, call:{ name:"Call for a jump start", does:"A van comes to you", cost:80 },
      fix:() => { S.battery = 12.2; }, done:"It has power again. Start it up.", job:"battery", talk:["It only clicks.", "Get the seat off, I'll bring the leads."] },
    { id:"fuel", dead:1, test:() => S.fuel <= 0, title:"Out of gas", text:"The tank is dry.",
      own:{ item:"can", name:"Pour in your gas can", does:"One gallon from your bag" }, call:{ name:"Call the gas van", does:"Brings you two gallons", cost:45 },
      fix:how => { S.fuel = Math.min(100, S.fuel + (how === "own" ? 22 : 44)); S.stalled = false; }, done:"That gets you going. Find a gas station soon.", talk:["I ran dry.", "Small tank, happens to every rider. I'll bring some."] },
    { id:"piston", test:() => S.pistonBroken && !S.engBlown, title:"Broken piston", text:"One cylinder is dead. Keep pushing and the engine blows.", job:"pistons" },
    { id:"flat", test:() => S.flatTire || S.spikeDamage > 0, title:() => plugs() ? "A nail in the tire" : SMASH.needRim() ? "Tire gone, rim bent" : SMASH.bare() ? "Blown tire" : "Flat tire", text:() => SMASH.needRim() ? "The bare rim is beaten out of shape. It needs a rim and a tire." : SMASH.bare() ? "Only the rim is left. It needs a new tire." : tubes() ? "Wire wheels have a tube inside, so the wheel has to come off." : plugs() ? "It can be plugged with the wheel on." : "It's torn. It needs a new one.",
      own:{ has:() => !tubes() && plugs(), name:"Plug the hole yourself", does:"Free, the kit is under the seat" }, call:{ name:"Call the tire van", does:() => plugs() && tubes() ? "New tube, fitted here" : SMASH.needRim() ? "New rim and tire, fitted here" : "New tire, fitted here", get cost(){ return plugs() && tubes() ? 90 : 170 + SMASH.rimCost(); } },
      fix:how => { S.flatTire = false; S.softFlat = S.rimWear = 0; S.spikeDamage = 0; S.flatFix = 0; rec().nail = 0; if (how === "own") S.tireWear = Math.max(S.tireWear, .55); }, done:how => how === "own" ? "The plug holds. Get a new tire soon." : "Full of air again.", job:"tires",
      get talk(){ return SMASH.needRim() ? ["The tire blew. I kept riding on the rim.", "Then the rim is scrap too. I'll bring a whole wheel."] : SMASH.bare() ? ["The tire blew. Only the rim is left.", "Don't ride on it. I've got a tire in your size."] : !tubes() ? ["I've got a flat.", "Stay off it. I've got one in your size."] : ["I've got a flat.", "Wire wheel? Then I'll bring a tube too."]; } },
    { id:"brakes", test:() => S.brakesOut, title:"The front brake failed", text:"The lever comes back to the bar and nothing happens.",
      call:{ name:"Call a mechanic", does:"New pads and fluid, fitted here", cost:210 }, fix:() => { S.pads = 0; S.brakesOut = false; }, done:"The lever is firm again. Have the discs looked at in the workshop.", job:"pads", talk:["The front brake is gone.", "Then walk it off the road. I'm coming with pads."] },
    { id:"leak", test:() => sport() && S.coolantLow, title:"The radiator is leaking", text:"Steam behind the front wheel. It gets hotter the longer you ride.",
      own:{ item:"coolant", name:"Pour in coolant", does:"Holds for about 4 miles" }, call:{ name:"Call a mechanic", does:"Clamps the hose and fills it up", cost:85 },
      fix:how => { S.coolantLow = false; S.temp = Math.min(S.temp, 88); rec().leakAt = S.carKm + (how === "own" ? 6.4 : 60); }, done:how => how === "own" ? "Topped up. It still leaks a little." : "The hose is tight. Have the radiator checked in the workshop.", job:"cooling", talk:["There's steam behind the wheel.", "Switch it off and keep your hands off the cap."] },
    { id:"hot", notow:1, test:() => !sport() && rec().hot, title:"The engine is too hot", text:"Only wind cools it, so it has to stand for a while.",
      own:{ has:() => true, name:"Let it cool down", does:"Free, about half an hour" }, fix:() => { rec().hot = 0; S.temp = 84; S.oilTemp = Math.min(S.oilTemp || 90, 90); }, done:"Cool enough to touch. Keep it moving, it needs the wind." },
    { id:"plugs", test:() => S.plugFoul > .6 && !eng().electric, title:"The spark plugs are fouled", text:"It coughs and misses a beat.",
      own:{ has:() => true, name:"Clean them yourself", does:"Free, with a wire brush" }, call:{ name:"Call a mechanic", does:() => sport() ? "Four new plugs" : "Two new plugs", get cost(){ return sport() ? 120 : 70; } },
      fix:how => { S.plugFoul = how === "own" ? .30 : 0; }, done:how => how === "own" ? "They're clean enough. New ones run better." : "It runs clean again.", job:"plugs", talk:["It coughs and won't pull.", "Sounds like plugs. Ten minutes."] },
    { id:"oil", test:() => !eng().electric && S.oilLevel < .3, title:"The oil is very low", text:() => sport() ? "The little window shows no oil at all." : "The dipstick comes out dry.",
      own:{ item:"oil", name:"Pour in motor oil", does:"One jug from your bag" }, call:{ name:"Call a mechanic", does:"Fills the oil back up", cost:70 },
      fix:how => { S.oilLevel = how === "own" ? Math.min(1, S.oilLevel + .5) : 1; }, done:"The oil is back up.", job:"oil", talk:["The oil light is on.", "Engine off, now. I'll bring oil."] }
  ];

  /* ---------- how it gets that way ---------- */
  /* chain or belt gone. It can come off when it hangs loose, or break when it is worn out */
  function drive(kind){
    if (S.beltBroken || DBG.god || !onBike()) return false; const c = rec(); c.drv = sport() && kind === "off" ? "off" : "snap"; c.beltAt = 0; S.beltBroken = true;
    S.shake = Math.max(S.shake, .5); audioClunk(.7); play(c.drv === "off" ? "metal_drop" : "belt_snap"); say(!sport() ? "The rear belt tore! Roll to the side of the road." : c.drv === "off" ? "The chain jumped off! Roll to the side of the road." : "The chain snapped! Roll to the side of the road.", true); return true;
  }
  function nail(){ if (S.flatTire || DBG.god || !onBike()) return false; SMASH.leak("r"); rec().nail = 1; play("tire_pop", { gain:.3, rate:1.4 }); say("The back goes soft. There's a nail in the tire.", true); return true; }
  /* a fall that is over: how bad is the bike. The drawing (61j) shows a front that was hit hard with a bent fork, so that one goes on the trailer. v is how fast it was, in m/s, kind as in 39b */
  function fell(v, kind){
    if (DBG.god || !onBike() || S.damage >= 99.5) return 0; const c = rec(), h = BIKES.state({ damage:S.damage }, bodyDef().style, S.look.paint), front = h & 3, side = h >> 2 & 3;
    const l = kind === "tip" ? Math.random() < .4 ? 1 : 0 : front > 1 ? 3 : v > 24 || side > 1 || kind === "over" ? 2 : v > 4 ? 1 : 0;
    c.fall = Math.max(c.fall || 0, l); c.lie = c.fall ? 1 : 0; if (l > 2) S.align = clamp((S.align || 0) + .35, -1, 1); if (c.fall && S.engineOn){ S.engineOn = false; S.stalled = true; refreshStartUI(); } save(); return c.fall;
  }
  /* before anybody has picked it up: can it be ridden away at all. For the phone after a crash (98u1b) */
  const wrecked = () => !DBG.god && (S.damage >= 99.5 || rec().fall > 1 || S.engDmg >= 100 || S.boxBroken || S.beltBroken || (BIKES.state({ damage:S.damage }, bodyDef().style, S.look.paint) & 3) > 1);
  let down = null;
  const STILL = ["dyno", "mechanic", "meet", "parking"], RACE = /^(airace|autocross|championship|drag|drift|hill|pinkslip|rally|runway|stunt|tandem|topspeed)$/;
  function step(dt){
    if (!onBike()){ down = null; return; } const c = rec(), v = Math.abs(S.speed);
    /* the rider has walked back to it (39b), or tapped to go on: if it needs work, the scene picks it up from the road. Whoever waits for an ambulance has other worries */
    if (S.wreck){ const w = S.wreck; if (!w.fall) return; if (!down || down.w !== w) down = { w, l:-1 }; if (w.r && w.r.care){ down.l = 0; return; } if (down.l < 0 && (w.phase === "lift" || w.skip)){ down.l = fell(w.v0, w.fall); if (down.l) w.done = w.skip = 1; } return; }
    if (down){ const w = down.w, l = down.l < 0 && !(w.r && w.r.care) ? fell(w.v0, w.fall) : down.l; down = null; if (l > 0 && !S.uiPaused && ROADSIDE.needed()){ if (l < 2 && RACE.test(S.mode)) c.lie = 0; else { S.speed = 0; ROADSIDE.open(); } } }
    if (S.coolantLow && !sport()){ S.coolantLow = false; c.leakAt = 0; c.hot = 1; S.temp = Math.max(S.temp, 118); }      /* no water in it to leak */
    if (!sport() && S.temp > 121 && !c.hot && !DBG.god){ c.hot = 1; say("The engine is too hot. Stop and let it cool down.", true); } if (c.hot && S.temp < 92) c.hot = 0;
    if (DBG.god || STILL.includes(S.mode) || S.help || S.pull || v < 1) return;
    /* the chain wears with the miles, and faster when you hammer it */
    const hard = S.throttle > .8 && S.gear === 1 && v < 14 ? 1 : 0; c.links = Math.min(1, (c.links || 0) + v * dt / 1000 / (sport() ? 420 : 900) + hard * dt / (sport() ? 240 : 700));
    if (c.links > .72 && !S.beltBroken && S.throttle > .6 && Math.random() < dt * (c.links - .72) * (hard ? .20 : .03)) drive(c.links > .92 || Math.random() < .35 ? "snap" : "off");
    if (c.beltAt && S.carKm > c.beltAt) drive("snap");
    if (v > 5 && Math.random() < v * dt / 260000) nail();
  }
  /* a new drive starts at home: whatever lay by the road was picked up, and the workshop still has to straighten it */
  const reset = resetRoadLife; resetRoadLife = function(){ reset(); down = null; const c = rec(); if (c.fall){ if (c.fall > 1) S.align = clamp((S.align || 0) + .25, -1, 1); c.fall = 0; } c.lie = 0; };
  const phys = megaPhysics; megaPhysics = function(dt){ step(dt); phys(dt); };
  const start = toggleEngine; toggleEngine = function(){ if (onBike() && !S.engineOn && rec().fall > 1){ say(rec().fall > 2 ? "The fork is bent. It can't be ridden." : "It has to be fixed first.", true); if (Math.abs(S.speed) < 1 && ROADSIDE.needed()) ROADSIDE.open(); return; } return start.apply(this, arguments); };
  return { LIST, sport, plugs, drive, nail, fell, wrecked, step, belt:() => S.beltBroken && onBike(), hauled(){ rec().fall = rec().lie = 0; } };
})();
