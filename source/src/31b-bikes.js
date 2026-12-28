/* ================================================================
   MOTORCYCLES in the list of cars. Saves keep the place in the list, so
   they stand after every car and new ones only ever go below them.
   base = metres between the axles (34), massKg is with the rider on.
   They leave the factory with sb4 and vtwin (30); mv4, hf4 and mt3 are made for them too. How they look and move: 61i.
   ================================================================ */
BODIES.push(
  { name:"Kazeno RR", massF:.30, cdF:.58, w:.44, h:.62, style:"superbike", len:2.04, price:36000, tier:"Sport", massKg:275, drive:"rwd", grip:1.08, lane:.62, brake:1.18, roll:.62, nose:.52, cg:.60, base:1.41, brakeTier:2, gearbox:"manual", aids:true, year:2021, brand:"kazeno", kind:"Superbike", sig:"sb4", paint:"#e5281f", trait:"Tiny, screaming, lifts its front wheel", snd:{exh:1.30,intake:1.20,cabin:.50,lope:.1,label:"superbike scream"} },
  { name:"Brannock Drifter", massF:.40, cdF:.93, w:.52, h:.66, style:"cruiser", len:2.32, price:19500, tier:"Special", massKg:410, drive:"rwd", grip:.86, lane:.80, brake:.88, roll:.80, nose:.47, cg:.56, base:1.62, brakeTier:1, gearbox:"manual", aids:false, year:2004, brand:"brannock", kind:"Cruiser", sig:"vtwin", paint:"#3d55a8", trait:"Cut down to one saddle, every beat a punch", snd:{exh:1.32,intake:.75,cabin:.50,lope:1.0,label:"open V-twin beat"} }
);
for (const b of BODIES.slice(-2)) b.snd = Object.assign({}, BRANDS[b.brand].snd, b.snd);
/* on two wheels now */
const onBike = i => { const b = BODIES[i === undefined ? S.bodyIdx : i]; return !!b && /^(superbike|cruiser)$/.test(b.style); };
const PARK_AT = () => onBike() ? 24 : -14;             /* the middle of the parking box, in metres from the start: a bike has no reverse, so its box is ahead */
/* a frame holds an engine made for a motorcycle and nothing else. engineOk (30) asks this, so every shop, menu and save does */
const BIKE_ENGINES = ["sb4", "vtwin", "mv4", "hf4", "mt3"], BIKE_ONLY = ["mv4", "hf4", "mt3"], engineFits = (id, i) => onBike(i) ? BIKE_ENGINES.includes(id) : !BIKE_ONLY.includes(id);
const whyNoFit = i => onBike(i) ? "That is a car engine. It doesn't fit a motorcycle." : "That is a motorcycle engine. It doesn't fit a car.";
/* tuning parts and settings of a car: no room for them on a bike, however they got there (rec in 92) */
const CAR_PARTS = /^(kit|turbo|meth|diff|mounts|drv|brace|aero|cage|cool)$/, CAR_SETTINGS = /^(wing|bal|lock|camber|toe)$/;
/* what a bike weighs on the road (effMass in 30 asks). massKg has a rider of 75 kg on it. Another engine makes it as much heavier as that engine
   weighs more than its own; lighter parts come off the bike, not off the rider; and a bike's exhaust saves about a third of what a car's does */
const RIDER_KG = 75, bikeMass = () => { const b = BODIES[S.bodyIdx], kg = id => (ENGINE_FACTS[id] || {}).kg || 0;
  return RIDER_KG + (b.massKg - RIDER_KG) * (1 - 0.045 * (S.weightStage || 0)) + kg(eng().id) - kg(b.sig) + (S.pipeFit ? S.pipeFit.kg * .3 : 0); };
/* a motorcycle's gearbox: a tall first gear, then steps that get closer. mph is the speed at the red line in top gear, set by the chain or belt the builder
   picks for that engine. Used in both bikes, by 92b. The gears of a 1000 cc superbike and of a big V-twin with five.
   spin: how much of the weight that turns in the engine is left without a car's flywheel and clutch */
const BIKE_BOX = { sb4:{ gears:[2.65,2.09,1.73,1.50,1.36,1.26], mph:198, spin:.4 }, vtwin:{ gears:[3.21,2.21,1.57,1.23,1.00], mph:142, spin:.7 },
  mv4:{ gears:[2.78,2.14,1.75,1.52,1.36,1.25], mph:201, spin:.4 }, hf4:{ gears:[2.50,1.92,1.58,1.36,1.19,1.08], mph:200, spin:.42 }, mt3:{ gears:[2.40,1.72,1.36,1.13,.98], mph:210, spin:.5 } };
/* what is lost between the pistons and the road, in Nm. A chain and six small gears take about a tenth; a car's gearbox, shaft and axle a good deal more */
const engLoss = (() => { const most = new WeakMap(); return (E, rpm) => { if (!onBike()) return 10 + rpm * .0055 * (E.rub || 1); let m = most.get(E); if (!m) most.set(E, m = Math.max(...E.curve.map(p => p[1]))); return m * (.04 + .07 * rpm / E.redline); }; })();
