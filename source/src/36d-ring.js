/* ================================================================
   THE RING ROAD. The open roads are one road that goes round the town,
   six miles, and every place on it has its own spot: your garage, the
   gas stations, the parts store, the workshop, the dealer and so on.
   What you see beside the road, the signs, the strip, the map and the
   distances all ask here, so they always agree. What you have passed is
   behind you and comes round again after a lap.
     RING.on()          true on the roads that have it
     RING.pos(d)        where on the ring the road metre d is
     RING.at(id, d)     the next road metre (from d on) where a place stands
     RING.ahead(m)      what comes in the next m metres, nearest first
     RING.from(id)      the next drive begins at this place. S.d0 is the road metre it began at
   ================================================================ */
const RING = window.RING = (() => {
  /* spots are whole blocks of 180 m, so no place ever stands on a junction */
  const B = 180, L = B * 54, P = [
    { id:"garage", name:"My garage", say:"your garage", at:0, art:0 },
    { id:"gas1", get name(){ return eng().electric ? "Charger" : "Gas"; }, gas:1, at:B * 5 },
    { id:"store", name:"Parts store", say:"the parts store", at:B * 9, art:2 },
    { id:"shop", name:"Workshop", say:"the workshop", at:B * 14, art:1 },
    { id:"gas2", get name(){ return eng().electric ? "Charger" : "Gas"; }, gas:1, at:B * 19 },
    { id:"toll", name:"Toll", toll:1, at:B * 23 },
    { id:"dealer", name:"Car dealer", say:"the car dealer", at:B * 27, art:3 },
    { id:"gas3", get name(){ return eng().electric ? "Charger" : "Gas"; }, gas:1, at:B * 32 },
    { id:"mine", name:"My repair shop", say:"your repair shop", at:B * 36, art:6, has:() => !!window.MY_SHOP },
    { id:"auction", name:"Car auction", say:"the car auction", at:B * 40, art:4 },
    { id:"gas4", get name(){ return eng().electric ? "Charger" : "Gas"; }, gas:1, at:B * 45 },
    { id:"crews", name:"Crews", say:"the crews", at:B * 49, art:5, has:() => !!window.CREWS } ];
  const mod = x => ((x % L) + L) % L, by = {}; for (const p of P) by[p.id] = p;
  const api = { L, B, P, by, start:0, go:false,
    on:() => GAS.MODES.includes(S.mode) && !(window.LP_ROADS && LP_ROADS.on),
    pos:d => mod(d),
    here:p => !p.has || p.has(), shown:p => api.here(p) && !(p.toll && S.mode !== "highway"),
    at(id, d){ const p = typeof id === "string" ? by[id] : id; return d + mod(p.at - d); },
    gas(d){ let b = Infinity; for (const p of P) if (p.gas) b = Math.min(b, api.at(p, d)); return b; },
    ahead(m, back){ const d = S.distance - (back || 0), o = []; for (const p of P){ if (!api.shown(p)) continue; const a = api.at(p, d); if (a - S.distance <= m) o.push({ p, at:a, gap:a - S.distance }); } return o.sort((a, b) => a.gap - b.gap); },
    near(d, r){ if (!api.on()) return null; for (const p of P){ if (!api.shown(p)) continue; const g = mod(api.pos(d) - p.at + L / 2) - L / 2; if (Math.abs(g) < (r || 18)) return p; } return null; },
    /* the next drive begins at this place */
    from(id){ const p = by[id] || by.garage; api.start = p.at; api.go = true; },
    begin(){ const d = api.go && api.on() ? api.start : 0; api.go = false; return d; },
    sync(){ if (!api.on()) return; const g = api.gas(S.distance - 60); if (Math.abs(g - (S.fuelStationAt || 0)) > 1) S.fuelStationAt = g; const t = api.at("toll", S.distance - 60); if (Math.abs(t - (S.tollAt || 0)) > 1){ S.tollAt = t; S.tollPaid = false; } }
  };
  return api;
})();
