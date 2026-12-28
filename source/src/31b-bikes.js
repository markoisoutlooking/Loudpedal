/* ================================================================
   MOTORCYCLES in the list of cars. Saves keep the place in the list, so
   they stand after every car and new ones only ever go below them.
   base = metres between the axles (34), massKg is with the rider on.
   Their engines are sb4 and vtwin (30). How they look and move: 61i.
   ================================================================ */
BODIES.push(
  { name:"Kazeno RR", massF:.30, cdF:.58, w:.44, h:.62, style:"superbike", len:2.04, price:36000, tier:"Sport", massKg:275, drive:"rwd", grip:1.08, lane:.62, brake:1.18, roll:.62, nose:.52, cg:.60, base:1.41, brakeTier:2, gearbox:"manual", aids:true, year:2021, brand:"kazeno", kind:"Superbike", sig:"sb4", paint:"#e5281f", trait:"Tiny, screaming, lifts its front wheel", snd:{exh:1.30,intake:1.20,cabin:.50,lope:.1,label:"superbike scream"} },
  { name:"Brannock Drifter", massF:.40, cdF:.80, w:.52, h:.66, style:"cruiser", len:2.32, price:19500, tier:"Special", massKg:410, drive:"rwd", grip:.86, lane:.80, brake:.88, roll:.80, nose:.47, cg:.56, base:1.62, brakeTier:1, gearbox:"manual", aids:false, year:2004, brand:"brannock", kind:"Cruiser", sig:"vtwin", paint:"#3d55a8", trait:"Cut down to one saddle, every beat a punch", snd:{exh:1.32,intake:.75,cabin:.50,lope:1.0,label:"open V-twin beat"} }
);
for (const b of BODIES.slice(-2)) b.snd = Object.assign({}, BRANDS[b.brand].snd, b.snd);
/* on two wheels now */
const onBike = i => { const b = BODIES[i === undefined ? S.bodyIdx : i]; return !!b && /^(superbike|cruiser)$/.test(b.style); };
/* a frame holds an engine made for a motorcycle and nothing else. engineOk (30) asks this, so every shop, menu and save does */
const BIKE_ENGINES = ["sb4", "vtwin"], engineFits = (id, i) => !onBike(i) || BIKE_ENGINES.includes(id);
/* tuning parts and settings of a car: no room for them on a bike, however they got there (rec in 92) */
const CAR_PARTS = /^(kit|turbo|meth|diff|mounts|drv|brace|aero|cage|cool)$/, CAR_SETTINGS = /^(wing|bal|lock|camber|toe)$/;
