/* ================================================================
   YEARS and ENGINE FACTS.
   Every car gets the year it came out: BODIES[i].year. The years follow
   the rules the game already has: cars with a key, a manual and no ABS are
   the old ones, cars with a start button are the newest.
   ENGINE_FACTS holds what is written on an engine's plate. Power, torque
   and the red line are not in here: they are worked out from the curve
   the car really drives with, so the two can never disagree.
   ================================================================ */
(function(){
  const YEARS = {
    vintage:1934, classic:1959, lowrider:1964, muscle:1969, muscle_drop:1970, muscle_long:1971, muscle_quarter:1969, driftpickup:1972, buggy:1986,
    kei:2001, sedan:2001, jdm:2002, jdm_sprint:2003, hatch:2003, pickup2:2003, hatch_pick:2004, hatch_estate:2005, hatch_cabrio:2006, wagon:2006, van:2007, roadster:2008, taxi:2008,
    truck:2009, supercar:2009, hatch_cup:2009, jdm_attack:2010, minivan:2010, crossover:2011, foodtruck:2011, supercar_aperta:2011, limo:2012, rally:2012, van2:2012, supercar_gara:2012, monster:2013,
    suv:2014, bus:2014, supercar_terra:2014, armored:2015, coupe:2015, drift:2016, police:2017, pickup:2018, vanta:2018, gt:2019, pickup_street:2019, pickup_ridge:2020, luxury:2020, jdm_tour:2020, gt_cabrio:2020,
    track:2021, perfwagon:2021, pickup_crew:2021, gt_brake:2021, hyperion:2022, evhatch:2022, muscle_mk2:2022, gt_four:2022, trackhyper:2023, gt_ring:2023, jdm_neo:2024, pickup_volt:2024, supercar_elettra:2024, evhyper:2025
  };
  for (const b of BODIES) b.year = YEARS[b.style] || (YEARS[b.like] || 2015);
})();

/* ================================================================
   BLINK: how a car's turn signals flash. One answer for the lamps, the dash,
   the click, the mirror and the map. It follows from the car's year:
     to 1985    a metal strip that heats up and bends: slow, 61 to 76 a minute
     to 2007    a relay: 80 to 94
     since 2008 a computer with LED lamps: 97 to 119, hard on and off
   Bulbs glow up and fade out. The law allows 60 to 120 a minute.
   A lamp out: the old strip gets less current and slows down, the rest double up.
   ================================================================ */
const BLINK = (() => {
  const memo = new Map(), BY = [[1985, 1934, 61, 6, 9], [2007, 1986, 80, 5, 9], [9999, 2008, 97, 8, 14]], SPAN = [51, 21, 17];
  /* { hz, kind: 0 strip, 1 relay, 2 computer, tone: 0 to 1, how high its click is }. Newer is quicker, and every model has its own (.2925 keeps all 64 apart) */
  function of(style){
    let f = memo.get(style); if (f) return f;
    const i = BODIES.findIndex(b => b.style === style), y = i < 0 ? 2012 : BODIES[i].year, kind = BY.findIndex(q => y <= q[0]), q = BY[kind];
    memo.set(style, f = { hz:(q[2] + clamp((y - q[1]) / SPAN[kind], 0, 1) * q[3] + i * .2925 % 1 * q[4]) / 60, kind, tone:i * .618 % 1 }); return f;
  }
  /* seconds into this flash and how long the lamp stays on. seed: another car of the same model, a hair off and out of step */
  function at(f, t, seed, hurt){ const hz = f.hz * (1 + (seed * .37 % 1) * .05) * (hurt ? f.kind ? 2 : .55 : 1), n = t * hz + seed; return [(n - Math.floor(n)) / hz, .52 / hz]; }
  /* brightness 0 to 1 */
  function lv(style, t, seed, hurt){
    const f = of(style), [s, on] = at(f, t || 0, seed || 0, hurt); if (f.kind === 2) return s < on ? 1 : 0;
    return s < on ? Math.min(1, .25 + s / .08) : Math.max(0, 1 - (s - on) / .14);
  }
  const mine = () => BODIES[S.bodyIdx].style, since = () => S.time - (S._sigT0 || 0), hurt = () => S.headlightOut || S.damage > 55;
  return { of, lv, mine,
    car:o => lv(o.kind === "ambulance" ? "van" : o.style || o.kind, S.time, o.phase, false),
    me:() => lv(mine(), since(), 0, hurt()),
    on(){ const q = at(of(mine()), since(), 0, hurt()); return q[0] < q[1]; },
    start(){ S._sigT0 = S.time; S._sigPhase = 0; } };          /* the first flash comes with the press */
})();

/* from, to = the years it was made (to 0 = still is); bore and stroke in mm; cc only where bore and stroke don't give it;
   cr = compression; valves per cylinder; kg = weight of the bare engine; breath = how the air gets in; story = one or two lines */
const ENGINE_FACTS = {
  i3t:   { from:1999, to:0,    type:"Inline-3",       bore:75,    stroke:90.5, cr:"10.0", valves:4, head:"Double overhead cam", block:"Aluminum", kg:96,  breath:"One small turbo", story:"Three cylinders are cheap, light and thirsty for boost. The turbo does half the work." },
  i4t:   { from:2002, to:0,    type:"Inline-4",       bore:86,    stroke:86,   cr:"9.5",  valves:4, head:"Double overhead cam", block:"Aluminum", kg:138, breath:"One turbo", story:"As wide as it is tall inside, so it pulls low down and still likes to rev. Tuners love it." },
  vtwin: { from:1999, to:0,    type:"V-twin, 45°",    bore:98,    stroke:124,  cr:"9.7",  valves:2, head:"Pushrods", block:"Aluminum", kg:78,  breath:"No turbo", story:"A motorcycle engine. Both pistons share one crank pin, which is where the uneven beat comes from." },
  na4:   { from:1999, to:2011, type:"Inline-4",       bore:87,    stroke:84,   cr:"11.7", valves:4, head:"Double overhead cam, two cam profiles", block:"Aluminum", kg:132, breath:"No turbo", story:"Quiet until 6,000 rpm. Then a second set of cam lobes takes over and it wakes up." },
  i6:    { from:1998, to:2008, type:"Inline-6",       bore:84,    stroke:84,   cr:"10.2", valves:4, head:"Double overhead cam", block:"Aluminum", kg:160, breath:"No turbo", story:"Six in a row cancel out each other's shake. That is why it feels so smooth." },
  flat4t:{ from:1984, to:0,    type:"Flat-4 boxer",   bore:99.5,  stroke:79,   cr:"8.5",  valves:4, head:"Double overhead cam", block:"Aluminum", kg:148, breath:"One turbo", story:"The pistons punch outward, away from each other. Uneven exhaust pipes make the rumble." },
  v6:    { from:2005, to:0,    type:"V6, 60°",        bore:94,    stroke:83,   cr:"10.8", valves:4, head:"Double overhead cam", block:"Aluminum", kg:166, breath:"No turbo", story:"Short enough to sit sideways under a family car's hood. It just works." },
  i5t:   { from:2007, to:0,    type:"Inline-5",       bore:82.5,  stroke:92.8, cr:"9.0",  valves:4, head:"Double overhead cam", block:"Iron", kg:183, breath:"One big turbo", story:"Five cylinders never fire evenly in pairs. That warble won rallies." },
  sb4:   { from:2009, to:0,    type:"Inline-4",       bore:79,    stroke:51,   cr:"13.0", valves:4, head:"Double overhead cam", block:"Aluminum", kg:64,  breath:"No turbo", story:"From a superbike. The stroke is so short that the pistons survive 13,500 rpm." },
  mv4:   { from:2017, to:0,    type:"V4, 72°",        bore:82,    stroke:56.8, cr:"13.6", valves:4, head:"Double overhead cam", block:"Aluminum", kg:73,  breath:"No turbo", story:"From a hand-built superbike. The pistons fire in uneven steps, so the back tire gets a moment to breathe between them." },
  hf4:   { from:2012, to:0,    type:"Inline-4",       bore:84,    stroke:65,   cr:"12.3", valves:4, head:"Double overhead cam", block:"Aluminum", kg:86,  breath:"No turbo", story:"From the fastest kind of road bike. A long stroke for a motorcycle, so it pulls hard long before it screams." },
  mt3:   { from:2013, to:0,    type:"Inline-3",       bore:101.6, stroke:94.3, cr:"11.4", valves:4, head:"Double overhead cam", block:"Aluminum", kg:122, breath:"No turbo, ram air", story:"The largest motorcycle engine you could buy, then ported, with race cams and new pistons. Each cylinder holds three quarters of a liter." },
  mv6:   { from:2011, to:0,    type:"V6, 90°",        bore:90,    stroke:64,   cr:"12.4", valves:4, head:"Double overhead cam", block:"Aluminum", kg:127, breath:"No turbo", story:"Made for one hand-built road bike and nothing else. Three pots lean forward and three lean back, so it is barely wider than a four. This one has race cams and a higher red line." },
  dt2:   { from:2005, to:0,    type:"V-twin, 60°",    bore:130.2, stroke:98.4, cr:"14.8", valves:2, head:"Pushrods, cams turned by gears", block:"Solid aluminum", kg:138, breath:"No turbo", story:"From motorcycle drag racing, where a run is over in seven seconds. Each cylinder holds 1.3 liters. The case, the barrels and the heads are all cut from solid metal." },
  sm1:   { from:2016, to:0,    type:"Single",         bore:105,   stroke:80,   cr:"12.7", valves:4, head:"Single overhead cam", block:"Aluminum", kg:43,  breath:"No turbo", story:"One cylinder, nothing to share the work with. Two balance shafts take out the shaking, or you would lose your fillings." },
  i6t:   { from:2018, to:0,    type:"Inline-6",       bore:86,    stroke:86,   cr:"9.3",  valves:4, head:"Double overhead cam", block:"Aluminum", kg:205, breath:"Two turbos", story:"Smooth like every straight-six, with a turbo for each group of three." },
  v6t:   { from:2011, to:0,    type:"V6, 60°",        bore:95.5,  stroke:88.4, cr:"9.0",  valves:4, head:"Double overhead cam", block:"Aluminum", kg:276, breath:"Two turbos", story:"One turbo on each side. It shoves like a V8 and sounds like gravel." },
  flat6: { from:2017, to:0,    type:"Flat-6 boxer",   bore:102,   stroke:81.5, cr:"13.3", valves:4, head:"Double overhead cam", block:"Aluminum", kg:200, breath:"No turbo", story:"It lies flat and low, so the car leans less. Race parts inside let it spin to 9,000 rpm." },
  rotary:{ from:1991, to:2012, type:"Rotary, 2 rotors", cc:1308,                cr:"9.0",  valves:0, head:"No valves, ports in the walls", block:"Aluminum and iron", kg:133, breath:"Two turbos, one after the other", story:"No pistons. Two spinning triangles do it all. Tiny, light, and it burns a little oil on purpose." },
  rot4:  { from:1991, to:0,    type:"Rotary, 4 rotors", cc:2616,                cr:"10.0", valves:0, head:"No valves, ports in the walls", block:"Aluminum and iron", kg:180, breath:"No turbo", story:"Never sold in a normal car. Built for racing, and you hear it before you see it." },
  v8:    { from:1964, to:0,    type:"V8, 90°",        bore:93,    stroke:92,   cr:"10.5", valves:2, head:"Pushrods", block:"Iron, later aluminum", kg:210, breath:"No turbo", story:"The classic small-block. Its crank makes it burble, and the same basic design has lived for decades." },
  ttv8:  { from:2014, to:0,    type:"V8, 90°",        bore:86,    stroke:86,   cr:"9.5",  valves:4, head:"Double overhead cam", block:"Aluminum", kg:209, breath:"Two turbos inside the V", story:"The turbos sit between the cylinder banks, close to the heat, so they wake up fast." },
  scv8:  { from:1967, to:0,    type:"V8, 90°",        bore:103.25,stroke:92,   cr:"9.1",  valves:2, head:"Pushrods", block:"Iron, later aluminum", kg:265, breath:"Supercharger, driven by a belt", story:"The belt turns the blower with the engine, so there is no waiting for boost. That is the whine." },
  bbv8:  { from:1958, to:1976, type:"V8, 90°",        bore:108,   stroke:95.5, cr:"10.5", valves:2, head:"Pushrods", block:"Iron", kg:310, breath:"No turbo, big carburetor", story:"No replacement for displacement. Heavy, thirsty, and it moves the whole car at idle." },
  i8:    { from:1929, to:1938, type:"Inline-8",       bore:95,    stroke:121,  cr:"6.5",  valves:2, head:"Double overhead cam", block:"Aluminum", kg:360, breath:"No turbo, carburetors", story:"Eight in a row under a hood as long as a small car. The rich drove these before the war." },
  fpv8:  { from:2010, to:0,    type:"V8, 90°, flat crank", bore:94, stroke:81, cr:"12.5", valves:4, head:"Double overhead cam", block:"Aluminum", kg:190, breath:"No turbo", story:"A flat crank makes the two sides take turns. The burble goes, the howl comes." },
  v10:   { from:2008, to:0,    type:"V10, 90°",       bore:84.5,  stroke:92.8, cr:"12.7", valves:4, head:"Double overhead cam", block:"Aluminum", kg:240, breath:"No turbo", story:"Race cars used ten cylinders for years. This is how that sounds on the street." },
  v12:   { from:2011, to:0,    type:"V12, 60°",       bore:95,    stroke:76.4, cr:"11.8", valves:4, head:"Double overhead cam", block:"Aluminum", kg:235, breath:"No turbo", story:"Two straight-sixes on one crank. Nothing is smoother, and nothing sounds as expensive." },
  w16:   { from:2016, to:0,    type:"W16",            bore:86,    stroke:86,   cr:"8.3",  valves:4, head:"Double overhead cam", block:"Aluminum", kg:400, breath:"Four turbos", story:"Two narrow V8s joined at the bottom. It needs ten radiators just to stay alive." },
  dsl:   { from:2005, to:0,    type:"Inline-6 diesel", bore:84,   stroke:90,   cr:"16.5", valves:4, head:"Double overhead cam", block:"Aluminum", kg:218, breath:"One turbo", story:"No spark plugs. It squeezes the air until the fuel lights by itself. Pulls hard from nothing." },
  dslv8: { from:2001, to:0,    type:"V8 diesel, 90°", bore:103,   stroke:99,   cr:"16.8", valves:4, head:"Pushrods", block:"Iron", kg:380, breath:"One big turbo", story:"Made for towing. It is slow to rev and hard to stop." },
  ev:    { from:2019, to:0,    type:"Two electric motors", kg:170, volts:400, kwh:82, story:"One motor for each axle and one moving part in each. All the pull is there from the first turn." }
};
const ENGINE_USA = () => S.units === "mph";
/* litres worked out from the cylinders, so the size on the plate is the size of the drawing */
function engineCC(E){ const f = ENGINE_FACTS[E.id] || {}; return f.cc || (f.bore ? Math.PI / 4 * f.bore * f.bore * f.stroke * E.cyl / 1000 : 0); }
function engineTorque(nm){ return ENGINE_USA() ? Math.round(nm * .73756).toLocaleString("en-US") + " lb-ft" : Math.round(nm).toLocaleString("en-US") + " Nm"; }
function engineYears(f){ return f.to ? f.from + " to " + f.to : "since " + f.from; }
/* the plate: [name, value] for everything there is to say. E may carry the car's own parts */
function engineRows(E, fig){
  const f = ENGINE_FACTS[E.id] || {}, p = fig || __tune.power(E), n = v => v.toLocaleString("en-US"), cc = engineCC(E), w = ENGINE_USA() ? n(Math.round(f.kg * 2.20462)) + " lb" : f.kg + " kg";
  const top = [["Power", n(p.pp) + " hp" + (E.electric ? "" : " at " + n(p.ppRpm) + " rpm")], ["Torque", engineTorque(p.pt) + (E.electric ? " from a stop" : " at " + n(p.ptRpm) + " rpm")]];
  if (E.electric) return top.concat([["Type", f.type], ["Made", engineYears(f).replace("since", "Since")], ["Battery", f.kwh + " kWh, " + f.volts + " volts"], ["Top motor speed", n(E.redline) + " rpm"], ["Weight", w + " for both motors"], ["Gears", "One"]]);
  return top.concat([["Red line", n(E.redline) + " rpm"], ["Type", f.type], ["Size", (cc / 1000).toFixed(1) + " liters (" + n(Math.round(cc)) + " cc)"], ["Made", engineYears(f).replace("since", "Since")], ["Air", E.turbo && E.turbo.kit ? "Turbo kit, added later" : f.breath],
    f.bore ? ["Bore and stroke", f.bore + " × " + f.stroke + " mm"] : ["Rotors", E.rotors + ", 654 cc each"], ["Compression", f.cr + " to 1"], ["Valves", f.valves ? E.cyl * f.valves + ", " + f.head.charAt(0).toLowerCase() + f.head.slice(1) : f.head], ["Fuel", E.diesel ? "Diesel" : +f.cr > 11 || E.turbo || E.redline > 8000 ? "Premium gas" : "Regular gas"], ["Block", f.block], ["Weight", w]]);
}
