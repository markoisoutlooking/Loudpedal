/* ================================================================
   MOTORCYCLES in the list of cars. Saves keep the place in the list, so
   they stand after every car and new ones only ever go below them.
   base = metres between the axles (34), massKg is with the rider on.
   They leave the factory with sb4 and vtwin (30); sm1 is the supermoto's own; hf4, mt3, mv6 and dt2 are made for them too. How they look: 61j, how they move: 61i.
   like = the bike it shares its frame points, engine place and helmet with.
   ================================================================ */
BODIES.push(
  { name:"Kazeno RR", massF:.30, cdF:.58, w:.44, h:.62, style:"superbike", len:2.04, price:36000, tier:"Sport", massKg:275, drive:"rwd", grip:1.08, lane:.62, brake:1.18, roll:.62, nose:.52, cg:.60, base:1.41, brakeTier:2, gearbox:"manual", aids:true, year:2021, brand:"kazeno", kind:"Superbike", sig:"sb4", paint:"#e5281f", trait:"Tiny, screaming, lifts its front wheel", snd:{exh:1.30,intake:1.20,cabin:.50,lope:.1,label:"superbike scream"} },
  { name:"Brannock Drifter", massF:.40, cdF:.93, w:.52, h:.66, style:"cruiser", len:2.32, price:19500, tier:"Special", massKg:410, drive:"rwd", grip:.86, lane:.80, brake:.88, roll:.80, nose:.47, cg:.56, base:1.62, brakeTier:1, gearbox:"manual", aids:false, year:2004, brand:"brannock", kind:"Cruiser", sig:"vtwin", paint:"#3d55a8", trait:"Cut down to one saddle, every beat a punch", snd:{exh:1.32,intake:.75,cabin:.50,lope:1.0,label:"open V-twin beat"} },
  { like:"superbike", name:"Kazeno Endurance", massF:.31, cdF:.62, w:.44, h:.62, style:"endurance", len:2.04, price:42000, tier:"Special", massKg:288, drive:"rwd", grip:1.10, lane:.68, brake:1.16, roll:.64, nose:.51, cg:.59, base:1.41, brakeTier:3, gearbox:"manual", aids:false, year:1998, brand:"kazeno", kind:"Endurance racer", sig:"sb4", paint:"#1f4fa3", trait:"Two round lamps, built to race for 24 hours", snd:{exh:1.36,intake:1.16,cabin:.50,lope:.1,label:"open race four"} },
  { like:"superbike", name:"Velloro Nuda", massF:.30, cdF:.86, w:.44, h:.62, style:"fighter", len:2.04, price:24500, tier:"Sport", massKg:272, drive:"rwd", grip:1.04, lane:.60, brake:1.14, roll:.66, nose:.50, cg:.64, base:1.41, brakeTier:2, gearbox:"manual", aids:true, year:2019, brand:"velloro", kind:"Streetfighter", sig:"sb4", paint:"#e8a317", trait:"No fairing. At speed the wind tries to pull you off", snd:{exh:1.24,intake:1.28,cabin:.50,lope:.1,label:"bare four howl"} },
  { like:"cruiser", name:"Brannock Longhaul", massF:.45, cdF:1.34, w:.60, h:.70, style:"bagger", len:2.60, price:31000, tier:"Special", massKg:462, drive:"rwd", grip:.84, lane:1.00, brake:.94, roll:.92, nose:.46, cg:.55, base:1.70, brakeTier:2, gearbox:"manual", aids:true, year:2016, brand:"brannock", kind:"Bagger", sig:"vtwin", paint:"#7a1420", trait:"Heavy and calm, packed for a thousand miles", snd:{exh:1.10,intake:.72,cabin:.50,lope:.9,label:"deep touring V-twin"} },
  { like:"cruiser", name:"Brannock Highbar", massF:.37, cdF:1.24, w:.52, h:.70, style:"chopper", len:2.78, price:38000, tier:"Special", massKg:368, drive:"rwd", grip:.76, lane:1.24, brake:.72, roll:.90, nose:.40, cg:.50, base:1.98, brakeTier:0, gearbox:"manual", aids:false, year:1972, brand:"brannock", kind:"Chopper", sig:"vtwin", paint:"#2f7a44", trait:"Long fork, slow to turn, hands up high", snd:{exh:1.40,intake:.78,cabin:.50,lope:1.1,label:"fishtail V-twin"} },
  { like:"superbike", name:"Rennholt Fernweg", massF:.30, cdF:.80, w:.50, h:.76, style:"adventure", geared:.84, len:2.27, price:33500, tier:"Special", massKg:318, drive:"rwd", grip:.98, lane:.80, brake:1.08, roll:.86, nose:.50, cg:.68, base:1.56, brakeTier:2, gearbox:"manual", aids:true, year:2022, brand:"rennholt", kind:"Adventure bike", sig:"mv4", paint:"#c3baa2", trait:"Tall, with long springs. Goes on where the road stops", snd:{exh:1.12,intake:.96,cabin:.50,lope:.25,label:"hushed V4 growl"} },
  { like:"superbike", name:"Nordhem Kvick", massF:.29, cdF:.88, w:.40, h:.68, style:"supermoto", len:2.10, price:13500, tier:"Sport", massKg:229, drive:"rwd", grip:1.12, lane:.52, brake:1.16, roll:.70, nose:.49, cg:.70, base:1.47, brakeTier:2, gearbox:"manual", aids:false, year:2020, brand:"nordhem", kind:"Supermoto", sig:"sm1", paint:"#ee6a1c", trait:"Light and narrow. One big piston and sticky tires", snd:{exh:1.34,intake:1.05,cabin:.50,lope:.7,label:"hard single thump"} }
);
for (const b of BODIES.slice(64)){ b.bike = 1; b.snd = Object.assign({}, BRANDS[b.brand].snd, b.snd); }
/* on two wheels now */
const onBike = i => { const b = BODIES[i === undefined ? S.bodyIdx : i]; return !!b && !!b.bike; };
/* words about what you own, right for what you sit on: "Your car is dirty" says bike on a bike. Other people's cars stay cars */
const rideWord = t => onBike() ? String(t).replace(/\b(your|the|this|same) car\b(?! (?:dealer|auction|meet|wash|ahead|in front|behind))/gi, "$1 bike") : t;
const PARK_AT = () => onBike() ? 24 : -14;             /* the middle of the parking box, in metres from the start: a bike has no reverse, so its box is ahead */
/* a frame holds an engine made for a motorcycle and nothing else. engineOk (30) asks this, so every shop, menu and save does */
const BIKE_ENGINES = ["sb4", "vtwin", "mv4", "hf4", "mt3", "sm1", "mv6", "dt2"], BIKE_ONLY = ["mv4", "hf4", "mt3", "sm1", "mv6", "dt2"], engineFits = (id, i) => onBike(i) ? BIKE_ENGINES.includes(id) : !BIKE_ONLY.includes(id);
const whyNoFit = i => onBike(i) ? "That is a car engine. It doesn't fit a motorcycle." : "That is a motorcycle engine. It doesn't fit a car.";
/* tuning parts and settings of a car: no room for them on a bike, however they got there (rec in 92) */
const CAR_PARTS = /^(kit|turbo|meth|diff|mounts|drv|brace|aero|cage|cool)$/, CAR_SETTINGS = /^(wing|bal|lock|camber|toe)$/;
/* what a bike weighs on the road (effMass in 30 asks). massKg has a rider of 75 kg on it. Another engine makes it as much heavier as that engine
   weighs more than its own; lighter parts come off the bike, not off the rider; and a bike's exhaust saves about a third of what a car's does */
const RIDER_KG = 75, bikeMass = () => { const b = BODIES[S.bodyIdx], kg = id => (ENGINE_FACTS[id] || {}).kg || 0;
  return RIDER_KG + (b.massKg - RIDER_KG) * (1 - 0.045 * (S.weightStage || 0)) + kg(eng().id) - kg(b.sig) + (S.pipeFit ? S.pipeFit.kg : 0); };
/* a motorcycle's gearbox: a tall first gear, then steps that get closer. mph is the speed at the red line in top gear, set by the chain or belt the builder
   picks for that engine. Used in every bike, by 92b. The gears of a 1000 cc superbike and of a big V-twin with five.
   spin: how much of the weight that turns in the engine is left without a car's flywheel and clutch */
const BIKE_BOX = { sb4:{ gears:[2.65,2.09,1.73,1.50,1.36,1.26], mph:198, spin:.4 }, vtwin:{ gears:[3.21,2.21,1.57,1.23,1.00], mph:142, spin:.7 },
  mv4:{ gears:[2.78,2.14,1.75,1.52,1.36,1.25], mph:201, spin:.4 }, hf4:{ gears:[2.50,1.92,1.58,1.36,1.19,1.08], mph:200, spin:.42 }, mt3:{ gears:[2.40,1.72,1.36,1.13,.98], mph:210, spin:.5 },
  mv6:{ gears:[2.42,1.84,1.50,1.28,1.13,1.02], mph:222, spin:.46 }, dt2:{ gears:[2.20,1.62,1.30,1.10,.96], mph:236, spin:.5 },
  sm1:{ gears:[2.50,1.78,1.40,1.14,.96,.84], mph:124, spin:.6 } };
/* what is lost between the pistons and the road, in Nm. A chain and six small gears take about a tenth; a car's gearbox, shaft and axle a good deal more */
const engLoss = (() => { const most = new WeakMap(); return (E, rpm) => { if (!onBike()) return (10 + rpm * .0055 * (E.rub || 1)) * (window.stockPow ? stockPow(E, S.bodyIdx) : 1); let m = most.get(E); if (!m) most.set(E, m = Math.max(...E.curve.map(p => p[1]))); return m * (.04 + .07 * rpm / E.redline); }; })();
