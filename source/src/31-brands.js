/* ================================================================
   BRANDS and the variations of the hero cars.
   Every car has a brand. A variation is a normal car at the END of
   BODIES (saves store the place in the list, so only ever add at the
   end). Its own fields: like = the style it comes from, kind = what sort
   of version it is, paint = the colour it leaves the factory in.
   nose, cg and brakeTier are read by the driving model; bright, deep and
   rasp in snd by the sound. Shapes are in 61h-px-car-lines.js.
   ================================================================ */
const BRANDS = {
  brannock:  { name:"Brannock",  from:"USA",         tier:"Mid price",   line:"Loud V8 muscle. Heavy nose, slides on the gas.",          col:"#d8a02a", snd:{ bright:.92, deep:1.18, rasp:1.10 } },
  stonebuck: { name:"Stonebuck", from:"USA",         tier:"Mid price",   line:"Tall mountain trucks that never get stuck.",               col:"#b5613a", snd:{ bright:.85, deep:1.25, rasp:1.00 } },
  kazeno:    { name:"Kazeno",    from:"Japan",       tier:"Low to mid",  line:"Light street cars. High revs, easy to hold sideways.",     col:"#ff7a1a", snd:{ bright:1.15, deep:.90, rasp:1.18 } },
  velloro:   { name:"Velloro",   from:"Italy",       tier:"High",        line:"Low wedges with screaming engines and huge brakes.",       col:"#2f9e4f", snd:{ bright:1.24, deep:.90, rasp:1.05 } },
  rennholt:  { name:"Rennholt",  from:"Germany",     tier:"High",        line:"Smooth, tight and calm at very high speed.",               col:"#9fb4c8", snd:{ bright:1.08, deep:1.00, rasp:.95 } },
  tournelle: { name:"Tournelle", from:"France",      tier:"Low price",   line:"Small cars that dart into corners.",                       col:"#e2382c", snd:{ bright:1.10, deep:.84, rasp:1.00 } },
  nordhem:   { name:"Nordhem",   from:"Sweden",      tier:"Low to mid",  line:"Quiet family cars. Steady and hard to upset.",             col:"#5fa36a", snd:{ bright:.86, deep:1.02, rasp:.82 } },
  ashcombe:  { name:"Ashcombe",  from:"England",     tier:"Very high",   line:"Long, hushed and soft. Built for long roads.",             col:"#a98a5a", snd:{ bright:.82, deep:1.12, rasp:.80 } },
  ohmara:    { name:"Ohmara",    from:"South Korea", tier:"Mid to high", line:"Electric only. Instant pull, weight low in the floor.",    col:"#8a5cff", snd:{ bright:1.10, deep:.92, rasp:.80 } },
  haulworth: { name:"Haulworth", from:"USA",         tier:"Low price",   line:"Honest work vans, trucks and buses.",                      col:"#e0b020", snd:{ bright:.80, deep:1.20, rasp:1.12 } }
};
(function(){
  const MAKES = { brannock:"muscle classic lowrider driftpickup police", stonebuck:"pickup pickup2 suv armored monster", kazeno:"jdm drift kei", velloro:"supercar vanta hyperion trackhyper",
    rennholt:"gt coupe track perfwagon", tournelle:"hatch rally roadster buggy", nordhem:"sedan wagon crossover minivan taxi", ashcombe:"luxury limo vintage", ohmara:"evhatch evhyper", haulworth:"truck van van2 foodtruck bus" };
  for (const m in MAKES) for (const st of MAKES[m].split(" ")){ const b = BODIES.find(q => q.style === st); if (b) b.brand = m; }
  /* like, style, name, kind, then only what differs from the car it comes from */
  const V = (like, style, name, kind, d) => { const b = BODIES.find(q => q.style === like); BODIES.push(Object.assign({}, b, { like, style, name, kind }, d, { snd:Object.assign({}, b.snd, d.snd) })); };

  V("muscle","muscle_drop","Dustline Drop-Top","Convertible",{ len:4.95, price:66000, massKg:1810, cdF:1.16, h:.96, grip:.92, lane:.95, brake:.94, roll:1.22, nose:.54, cg:.46, brakeTier:1, paint:"#8f1420", trait:"Top down, V8 right in your ears", snd:{exh:1.34,intake:.92,cabin:.62,lope:1.0,label:"open-air V8"} });
  V("muscle","muscle_long","Dustline Longroof","Wagon",{ len:5.10, price:61000, tier:"Family", massKg:1890, cdF:1.10, h:1.0, grip:.95, lane:.98, brake:.90, roll:1.24, nose:.51, cg:.54, brakeTier:1, paint:"#1b3a8a", trait:"Muscle nose, room for everything", snd:{exh:1.12,intake:.85,cabin:.95,lope:.85,label:"wagon V8 rumble"} });
  V("muscle","muscle_quarter","Dustline Quarter Mile","Track special",{ len:4.95, price:98000, tier:"Special", massKg:1560, cdF:1.20, h:1.06, sig:"scv8", grip:1.08, lane:1.10, brake:.98, roll:1.30, nose:.47, cg:.52, brakeTier:2, paint:"#1f2430", trait:"Blower, giant back tires, one straight line", snd:{exh:1.48,intake:1.30,cabin:.62,lope:1.0,label:"blown drag V8"} });
  V("muscle","muscle_mk2","Dustline Mk II","Facelift",{ len:4.90, price:74000, massKg:1700, cdF:.98, h:.98, sig:"fpv8", grip:1.06, lane:.80, brake:1.14, roll:.92, nose:.53, cg:.49, brakeTier:2, gearbox:"auto", aids:true, paint:"#c74e12", trait:"New shape, revs high, finally corners", snd:{exh:1.22,intake:1.05,cabin:.95,lope:.55,label:"modern flat-plane V8"} });

  V("pickup","pickup_street","Iron Street","Sport",{ len:5.20, price:79000, tier:"Sport", massKg:2020, cdF:1.16, h:1.08, drive:"rwd", sig:"scv8", grip:1.02, lane:.86, brake:1.08, roll:.98, nose:.58, cg:.62, brakeTier:2, paint:"#c81e1e", trait:"Two doors, slammed, blower whine", snd:{exh:1.36,intake:1.10,cabin:.78,lope:.7,label:"street truck blower"} });
  V("pickup","pickup_crew","Iron Crew Reserve","Luxury",{ len:5.75, price:92000, tier:"Family", massKg:2480, cdF:1.24, h:1.28, sig:"v8", grip:.92, lane:1.08, brake:.94, roll:1.18, nose:.57, cg:.74, brakeTier:1, paint:"#3a414d", trait:"Four doors, chrome, quiet as a bank", snd:{exh:.84,intake:.70,cabin:1.24,lope:.25,label:"hushed truck V8"} });
  V("pickup","pickup_ridge","Iron Ridge","Off-road",{ len:5.35, price:88000, tier:"Special", massKg:2390, cdF:1.42, h:1.46, grip:.88, lane:1.12, brake:.86, roll:1.42, nose:.57, cg:.88, brakeTier:1, paint:"#166534", trait:"Lifted, snorkel, climbs anything", snd:{exh:1.28,intake:.95,cabin:.80,lope:.6,label:"lifted diesel"} });
  V("pickup","pickup_volt","Iron Volt","Electric",{ len:5.45, price:104000, tier:"Family", massKg:2750, cdF:1.02, h:1.20, sig:"ev", grip:1.00, lane:.96, brake:1.04, roll:.96, nose:.50, cg:.58, brakeTier:1, paint:"#a8652a", trait:"Silent, sloped bed, pulls like a train", snd:{exh:.34,intake:.55,cabin:1.20,lope:0,label:"electric truck hum"} });

  V("jdm","jdm_tour","Ronin Touring","Sedan",{ len:4.75, price:44000, tier:"Family", massKg:1420, cdF:.96, h:1.0, sig:"i6t", grip:1.00, lane:.80, brake:1.04, roll:.98, nose:.54, cg:.49, brakeTier:1, paint:"#1b3a8a", trait:"Four doors and a turbo six", snd:{exh:.98,intake:1.00,cabin:1.05,lope:.3,label:"turbo six sedan"} });
  V("jdm","jdm_sprint","Ronin Sprint","Hatch",{ len:4.20, price:49000, massKg:1160, cdF:.98, h:1.0, grip:1.05, lane:.66, brake:1.06, roll:.88, nose:.55, cg:.46, brakeTier:1, paint:"#eab308", trait:"Short, stubby, loves to rotate", snd:{exh:1.18,intake:1.24,cabin:.82,lope:.65,label:"hatch rotary buzz"} });
  V("jdm","jdm_attack","Ronin Time Attack","Track",{ len:4.60, price:124000, tier:"Exotic", massKg:1080, cdF:1.08, w:1.06, h:.92, grip:1.26, lane:.58, brake:1.34, roll:.60, nose:.52, cg:.38, brakeTier:3, paint:"#e5e7eb", trait:"All wing, all grip, no radio", snd:{exh:1.44,intake:1.36,cabin:.62,lope:.8,label:"race rotary"} });
  V("jdm","jdm_neo","Ronin Neo","Facelift",{ len:4.50, price:64000, massKg:1330, cdF:.88, h:.95, sig:"i6t", grip:1.12, lane:.70, brake:1.16, roll:.82, nose:.53, cg:.45, brakeTier:2, paint:"#0d9488", trait:"The new one: smooth, sharp, twin turbo", snd:{exh:1.06,intake:1.16,cabin:1.0,lope:.25,label:"modern turbo six"} });

  V("supercar","supercar_aperta","Apex Aperta","Convertible",{ len:4.55, price:58000, massKg:1450, cdF:.95, h:.80, grip:1.13, lane:.67, brake:1.20, roll:.76, nose:.42, cg:.40, brakeTier:2, paint:"#c81e1e", trait:"No roof, V10 behind your head", snd:{exh:1.26,intake:1.32,cabin:.60,lope:.25,label:"open V10 scream"} });
  V("supercar","supercar_gara","Apex Gara","Track",{ len:4.75, price:138000, tier:"Exotic", massKg:1210, cdF:.98, w:1.12, h:.86, grip:1.32, lane:.54, brake:1.46, roll:.54, nose:.42, cg:.35, brakeTier:3, paint:"#eab308", trait:"Fin, wing, race tires in spirit", snd:{exh:1.42,intake:1.38,cabin:.64,lope:.3,label:"race V10"} });
  V("supercar","supercar_terra","Apex Terra","Off-road",{ len:4.60, price:82000, massKg:1520, cdF:1.08, h:1.0, drive:"awd", grip:1.02, lane:.76, brake:1.10, roll:1.06, nose:.43, cg:.52, brakeTier:2, paint:"#c9a877", trait:"A supercar for dirt roads", snd:{exh:1.24,intake:1.24,cabin:.78,lope:.35,label:"dusty V10"} });
  V("supercar","supercar_elettra","Apex Elettra","Electric",{ len:4.95, price:118000, tier:"Exotic", massKg:1690, cdF:.70, h:.82, drive:"awd", sig:"ev", grip:1.18, lane:.66, brake:1.24, roll:.66, nose:.46, cg:.38, brakeTier:2, paint:"#0f7a5a", trait:"Long tail, no noise, no waiting", snd:{exh:.38,intake:.68,cabin:1.05,lope:0,label:"electric wedge whine"} });

  V("gt","gt_cabrio","GT Cabrio","Convertible",{ len:4.80, price:124000, massKg:1600, cdF:.99, h:.92, grip:1.07, lane:.71, brake:1.16, roll:.88, nose:.50, cg:.43, brakeTier:2, paint:"#1b3a8a", trait:"Coast road, top down, flat-six", snd:{exh:1.20,intake:1.30,cabin:.68,lope:.2,label:"open flat-six"} });
  V("gt","gt_brake","GT Shooting Brake","Wagon",{ len:4.88, price:119000, massKg:1600, cdF:.94, h:.98, drive:"awd", grip:1.09, lane:.72, brake:1.17, roll:.88, nose:.50, cg:.47, brakeTier:2, paint:"#166534", trait:"Two doors, long roof, room for skis", snd:{exh:1.08,intake:1.14,cabin:1.05,lope:.2,label:"flat-six estate"} });
  V("gt","gt_four","GT Four","Luxury sedan",{ len:5.10, price:145000, massKg:1820, cdF:.90, h:1.0, drive:"awd", sig:"v12", grip:1.06, lane:.80, brake:1.22, roll:.90, nose:.54, cg:.48, brakeTier:3, paint:"#3a414d", trait:"Four seats, twelve cylinders, one long pull", snd:{exh:.96,intake:.92,cabin:1.18,lope:.1,label:"velvet V12"} });
  V("gt","gt_ring","GT Ring Edition","Special edition",{ len:4.82, price:215000, massKg:1340, cdF:1.02, w:1.08, h:.94, grip:1.29, lane:.56, brake:1.44, roll:.58, nose:.47, cg:.38, brakeTier:3, paint:"#7ab62e", trait:"Numbered, winged, built for one lap", snd:{exh:1.40,intake:1.42,cabin:.68,lope:.25,label:"race flat-six howl"} });

  V("hatch","hatch_cabrio","Pico Cabrio","Convertible",{ len:4.20, price:5200, massKg:1150, cdF:1.12, h:1.0, grip:.90, lane:.83, brake:.94, roll:1.12, nose:.61, cg:.50, brakeTier:0, paint:"#7cc4f0", trait:"Sunny days for small money", snd:{exh:.96,intake:1.28,cabin:.62,lope:.2,label:"breezy little turbo"} });
  V("hatch","hatch_estate","Pico Estate","Wagon",{ len:4.60, price:4600, massKg:1210, cdF:1.02, h:1.08, grip:.91, lane:.88, brake:.92, roll:1.14, nose:.59, cg:.55, brakeTier:0, paint:"#c9a877", trait:"A Pico with a big back half", snd:{exh:.80,intake:1.05,cabin:1.0,lope:.15,label:"small wagon turbo"} });
  V("hatch","hatch_pick","Pico Pick","Pickup",{ len:4.25, price:4200, tier:"Work", massKg:1060, cdF:1.10, h:1.06, sig:"i3t", grip:.88, lane:.84, brake:.90, roll:1.16, nose:.64, cg:.54, brakeTier:0, paint:"#f4f2ec", trait:"Tiny truck, big heart", snd:{exh:.90,intake:1.10,cabin:.80,lope:.3,label:"three-cylinder thrum"} });
  V("hatch","hatch_cup","Pico Cup","Track",{ len:4.20, price:32000, tier:"Sport", massKg:940, cdF:1.10, w:1.0, h:1.02, sig:"i5t", grip:1.18, lane:.60, brake:1.24, roll:.70, nose:.61, cg:.43, brakeTier:2, paint:"#2563eb", trait:"Stripped, caged, bites corners", snd:{exh:1.36,intake:1.36,cabin:.62,lope:.45,label:"cup racer bark"} });

  for (const b of BODIES) b.snd = Object.assign({}, (BRANDS[b.brand] || {}).snd, b.snd);
  /* what each version adds to its brand's voice */
  for (const b of BODIES){ const k = { "Track":[.10,-.04,.12], "Track special":[.04,.05,.15], "Special edition":[.10,-.02,.10], "Convertible":[.06,-.02,.02], "Luxury":[-.08,.06,-.12], "Luxury sedan":[-.06,.06,-.12], "Off-road":[-.03,.05,.06] }[b.kind]; if (k) ["bright","deep","rasp"].forEach((q, i) => { b.snd[q] = Math.round(clamp(b.snd[q] + k[i], .8, 1.25) * 100) / 100; }); }
})();

/* ---- brand logos: small drawings on a 24 by 24 grid, made for this game ---- */
const BRAND_ART = {
  brannock:'<path d="M7 2h10l5 10-5 10H7L2 12z" fill="#c3ccd6"/><path d="M8 4h8l4 8-4 8H8l-4-8z" fill="#1f2430"/><g fill="#d8a02a"><path d="M7 6l4-1 1 3-2 1 6 8-2 2-6-9-2 1z"/><path d="M17 6l-4-1-1 3 2 1-6 8 2 2 6-9 2 1z"/></g>',
  stonebuck:'<path d="M2 21l6-8 3 3 3-5 8 10z" fill="#b5613a"/><path d="M12 14V9M12 10C8 10 6 8 5 3M7 7L3 7M12 10c4 0 6-2 7-7M17 7l4 0" fill="none" stroke="#efe6d2" stroke-width="2"/>',
  kazeno:'<circle cx="12" cy="12" r="10" fill="#14181f" stroke="#ff7a1a" stroke-width="2"/><path d="M4 9h10c3 0 3-4 0-3M5 12.500h13M6 16h8c3 0 3 3 0 2.500" fill="none" stroke="#fff" stroke-width="1.800"/>',
  velloro:'<path d="M2 3c5 1 8 6 10 19C10 14 6 10 2 9z" fill="#2f9e4f"/><path d="M22 3c-5 1-8 6-10 19 2-8 6-12 10-13z" fill="#f4f2ec"/><path d="M8 6l4 5 4-5-4-4z" fill="#e2382c"/>',
  rennholt:'<rect x="2" y="2" width="20" height="20" fill="#e8edf3"/><rect x="4" y="4" width="16" height="16" fill="#1b3a8a"/><path d="M4 15L15 4h5v5L9 20H4z" fill="#e8edf3"/>',
  tournelle:'<g transform="rotate(12 12 12)"><path d="M12 12V2l7 4z" fill="#e2382c"/><path d="M12 12h10l-4 7z" fill="#f4f2ec"/><path d="M12 12v10l-7-4z" fill="#e2382c"/><path d="M12 12H2l4-7z" fill="#f4f2ec"/></g><circle cx="12" cy="12" r="2.500" fill="#14181f"/>',
  nordhem:'<path d="M12 6l4 5h-2l4 5h-4v5h-4v-5H6l4-5H8z" fill="#5fa36a"/><path d="M12 1l1 2 2 .300-1.500 1.400.300 2L12 5.700l-1.800 1 .300-2L9 3.300l2-.300z" fill="#ffd75e"/>',
  ashcombe:'<ellipse cx="12" cy="12" rx="8.500" ry="10.500" fill="#1d3a2c" stroke="#c9a877" stroke-width="2"/><path d="M12 4c5 5 5 9 0 14-5-5-5-9 0-14z" fill="#c9a877"/><path d="M12 7v13M12 12l2.500-2M12 12L9.500 10M12 15l2.500-2M12 15l-2.500-2" stroke="#1d3a2c" fill="none"/>',
  ohmara:'<path d="M9 20.500A9 9 0 1 1 15 20.500" fill="none" stroke="#8a5cff" stroke-width="3.200"/><path d="M12 8v8" stroke="#7fe7ff" stroke-width="3"/>',
  haulworth:'<rect x="1" y="3" width="22" height="18" fill="#e0b020"/><path d="M4 5h5v5h6V5h5v14h-5v-5H9v5H4z" fill="#14181f"/><path d="M10 12h1.500M12.800 12h1.500" stroke="#e0b020" stroke-width="1.400"/>'
};
function brandLogo(id, px){ return BRAND_ART[id] ? '<svg class="brand-logo" viewBox="0 0 24 24" width="' + px + '" height="' + px + '" role="img" aria-label="' + BRANDS[id].name + '">' + BRAND_ART[id] + "</svg>" : ""; }
