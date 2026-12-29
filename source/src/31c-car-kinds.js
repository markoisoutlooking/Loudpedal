/* ================================================================
   CARKIND: what kind of car it is, so what its inside is made of.
   One answer for the dash, the gauges and the driver's seat.
   merk, Dec 28: "A simple car looks like a sports car".

     CARKIND.of(style) -> { kind, race, worn, year, trim, cabin, thread }
     kind    simple  hard molded plastic, plain urethane wheel, no thread, no bright metal, blank plugs
             work    thick rubber wheel, chunky switches, bolts, dust. No thread
             sport   leather, thread, metal or carbon. race:1 = bare: suede, carbon, no soft parts
             luxury  soft leather, wood, chrome
     worn    0 like new .. 1 used hard: shine on the rim, scuffs, dust
     trim    the car's own trim from CAR in 96c (rubber, metal, chrome, gated, wood, carbon)
     cabin   color of the lower dash and the seats.  thread  color of the stitching, "" = none

   Loads after 30-ui-core-modes, 31-brands and 31a-years. A new car needs one row in ROWS;
   without one it takes its `like`, then a guess from its tier and price.
   ================================================================ */
const CARKIND = (() => {
  const ROWS = {
    /* style: "kind worn cabin thread" */
    hatch:"simple .5 #8b8880", hatch_cabrio:"simple .3 #b9ad98", hatch_estate:"simple .6 #6f7884", hatch_pick:"simple .8 #77776f", kei:"simple .5 #9aa5a4",
    sedan:"simple .5 #a3957f", wagon:"simple .4 #7d838a", crossover:"simple .3 #6d6a66", minivan:"simple .6 #a89c8a", taxi:"simple 1 #55555a", evhatch:"simple .1 #c4c8cb", police:"simple .7 #3c3f45",
    jdm_tour:"simple .2 #4a4c52",
    pickup:"work .5 #5a5750", pickup2:"work .8 #7b7468", pickup_ridge:"work .7 #4f5348", pickup_volt:"work .1 #8b8f92", suv:"work .5 #6b6353", armored:"work .4 #45493e", monster:"work .8 #2c2e31",
    truck:"work .9 #6a6d70", van:"work .8 #74777a", van2:"work .7 #60656b", foodtruck:"work .7 #8a7f70", bus:"work .9 #5f6a74", buggy:"work 1 #3a3b3d",
    coupe:"sport .2 #26272b #c23a34", muscle:"sport .6 #1f1f22 #8d8a84", muscle_drop:"sport .4 #6e1d1c #d8d2c4", muscle_mk2:"sport .1 #232428 #f08a2c", driftpickup:"sport .7 #2b2723 #d9a441",
    pickup_street:"sport .2 #232327 #d8362f", jdm:"sport .5 #25262a #c9ccd2", jdm_sprint:"sport .4 #25262a #f0c02c", jdm_neo:"sport 0 #22252a #56d6ea", roadster:"sport .3 #7a3b24 #e8d9bd",
    drift:"sport .6 #26262b #ff5fa0", perfwagon:"sport .1 #2a2a2e #d6453a", supercar:"sport .2 #2a2522 #e5b92e", supercar_aperta:"sport .1 #7d1f1b #efe3cf", supercar_terra:"sport .4 #5c4a36 #d08a3c",
    supercar_elettra:"sport 0 #23303a #7fe3ff", gt:"sport .1 #2b2c30 #aeb6bf", gt_brake:"sport .1 #4c3426 #9fd0ae", vanta:"sport 0 #1b1b1e #e0342c", hyperion:"sport 0 #2a231c #e3b95a", evhyper:"sport 0 #20212a #a68cff",
    hatch_cup:"race .6 #242529 #3d7df0", rally:"race .8 #242529 #ff8a2a", jdm_attack:"race .5 #222327 #e8d23a", supercar_gara:"race .3 #222226 #ea3d33", gt_ring:"race .2 #232326 #8fd03a", track:"race .4 #222327 #ffd23a",
    trackhyper:"race .2 #212329 #49dcff", muscle_quarter:"race .7 #232326 #d8362f",
    luxury:"luxury .1 #cdbfa6 #8d6a48", limo:"luxury .2 #2a2a2d #a58c66", gt_four:"luxury 0 #cbb99e #7a4f35", gt_cabrio:"luxury .1 #a9683c #f0e2c8", pickup_crew:"luxury .1 #8a5a3a #d9c19a",
    muscle_long:"luxury .5 #8c6a45 #cdb48a", classic:"luxury .4 #3f9c96 #efe4c8", lowrider:"luxury .3 #6b1f3a #e6dccb", vintage:"luxury .5 #5a3322 #c9a877"
  };
  const memo = new Map();
  function guess(b){ const p = b.price || 0, t = b.tier; return t === "Work" ? "work .6 #66686a" : t === "Exotic" || t === "Sport" ? "sport .2 #26272b #aeb6bf" : t === "Starter" || p < 50000 ? "simple .4 #85827b" : "luxury .1 #b8a88e #8d6a48"; }
  function of(style){
    let c = memo.get(style); if (c) return c;
    const b = BODIES.find(q => q.style === style) || {}, [k, worn, cabin, thread] = (ROWS[style] || ROWS[b.like] || guess(b)).split(" "), R = window.__realism, sp = R && R.CAR && (R.CAR[style] || R.CAR[b.like]);
    c = { kind:k === "race" ? "sport" : k, race:k === "race" ? 1 : 0, worn:+worn, year:b.year || 2012, trim:sp ? sp[2] : "", cabin, thread:thread || "" };
    memo.set(style, c); return c;
  }
  return { of, ROWS };
})();
