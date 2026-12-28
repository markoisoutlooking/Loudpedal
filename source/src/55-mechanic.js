/* ================================================================
   Mechanic tab, shop deals and the battery.
   The engine bay is a pixel cutaway drawn from whatever eng() is:
   inline, V, flat, rotary or electric, with the real cylinder count.
   Paid buttons only work when there is something to pay for.
   Repairs are done in the workshop, 96i-workshop.html.
   ================================================================ */

/* ---------- battery: a flat one will not start the car ---------- */
function batteryFlat(){ return S.battery < 11.4; }
function jumpCost(){ return S.jumpPack || S.money < 80 ? 0 : 80; }   /* never leaves you stranded */
function jumpStart(){
  const cost = jumpCost(), pack = S.jumpPack;
  if (cost && !spendMoney(cost, "jump start")) return;
  S.battery = 12.2;
  say(pack ? "Jump pack used. Start it up." : cost ? "Jump started for " + fmtMoney(cost) + ". Start it up." : "A stranger gave you a free jump. Start it up.", true);
}
const _batteryToggle = toggleEngine;
toggleEngine = function(){
  if (!S.engineOn && !(S.cranking > 0) && batteryFlat()){
    initAudio(); audioClunk(0.4);
    say(S.jumpPack ? "Click. The battery is flat. Use your jump pack." : "Click. The battery is flat. Get a jump start.", true);
    return;
  }
  _batteryToggle();
};

/* ---------- engine bay ---------- */
const BAY = { hot:[], pick:"", pickAt:-9 };
const BAY_FIRE = { 2:[0,1], i8:[0,5,1,6,3,7,2,4], flat4t:[0,2,1,3], v6t:[0,3,1,4,2,5], 16:[0,8,5,13,2,10,7,15,1,9,4,12,3,11,6,14], v6:[0,3,1,4,2,5], fpv8:[0,4,3,7,2,6,1,5], flat6:[0,3,1,4,2,5], 12:[0,6,4,10,2,8,5,11,1,7,3,9], 3:[0,2,1], 4:[0,2,3,1], 5:[0,1,3,4,2], 6:[0,4,2,5,1,3], 8:[0,4,3,6,1,5,2,7], 10:[0,5,2,7,4,9,1,6,3,8] };
function bayLayout(E){
  const n = E.name;
  if (E.electric) return "electric";
  if (/rotor|rotary/i.test(E.id + n)) return "rotary";
  if (/flat-?\d|boxer/i.test(E.id + " " + n)) return "flat";
  if (E.vee || E.cyl >= 8 && !E.inline) return "v";
  return "inline";
}
/* drawEngineBay is in 57-engine-view.js */

/* ---------- the garage outside, with your own car ---------- */
function drawGarageHouse(){
  const cv = $("garageHouseCanvas"); if (!cv || !cv.clientWidth) return;
  const box = cv.clientWidth, W = box * Math.ceil(480 / box), H = Math.round(W * .34), c = cv.getContext("2d"), u = 4;
  cv.width = W; cv.height = H; c.imageSmoothingEnabled = false;
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x / u) * u, Math.round(y / u) * u, Math.round(w / u) * u, Math.round(h / u) * u); };
  const g = Math.round(H * .74 / u) * u, sky = ["#2b3a5e", "#454d74", "#73607f", "#a8746f", "#d99663"];
  sky.forEach((s, i) => R(0, g * i / 5, W, g / 5 + u, s));
  for (let x = 0; x < W; x += u * 4){ const h = 20 + Math.abs(Math.sin(x * .021) * 26 + Math.sin(x * .05) * 10); R(x, g - h, u * 4, h, "#4b4356"); }
  /* garage with its door up and the light on */
  const gw = Math.round(W * .5), gx = Math.round(W * .05), gt = Math.round(H * .14);
  R(gx - 8, gt - 8, gw + 16, 12, "#1b1e25"); R(gx, gt, gw, g - gt, "#59463c"); for (let y = gt + 8; y < g; y += 12) R(gx, y, gw, u, "#4c3b33");
  R(gx + 24, gt + 24, gw - 48, g - gt - 24, "#14171c"); R(gx + 28, gt + 36, gw - 56, g - gt - 36, "#c98f4a"); R(gx + 28, gt + 36, gw - 56, 16, "#e8bd72");
  R(gx + 28, gt + 24, gw - 56, 12, "#7d8793"); R(gx + 28, gt + 32, gw - 56, u, "#4b5462");
  for (let i = 0; i < 5; i++){ R(gx + 52 + i * 28, gt + 60, 12, u, "#5c4326"); R(gx + 56 + i * 28, gt + 64, u, 16 + i % 3 * 8, "#6b4a2a"); }
  R(gx + gw - 104, gt + 56, 48, g - gt - 56, "#a33226"); for (let y = gt + 68; y < g; y += 16) R(gx + gw - 100, y, 40, u, "#dfe4ea");
  /* house */
  const hx = Math.round(W * .62), hw = Math.round(W * .32), ht = Math.round(H * .34);
  R(hx, ht, hw, g - ht, "#6e5a4c"); for (let y = ht + 8; y < g; y += 12) R(hx, y, hw, u, "#604d41");
  for (let i = 0; i < 12; i++) R(hx - 16 + i * hw / 28, ht - i * 6, hw + 32 - i * hw / 14, 8, i % 2 ? "#3a2f35" : "#443840");
  for (const f of [.12, .66]){ R(hx + hw * f, ht + 24, hw * .22, 40, "#2b211d"); R(hx + hw * f + 4, ht + 28, hw * .22 - 8, 32, "#ffd98a"); R(hx + hw * f + hw * .11 - 2, ht + 28, u, 32, "#2b211d"); }
  R(hx + hw * .42, g - 68, hw * .16, 68, "#33414f"); R(hx + hw * .54, g - 36, u, u, "#ffc82e");
  /* drive */
  R(0, g, W, H - g, "#3a4049"); R(0, g, W, u, "#5a626d"); for (let x = 0; x < W; x += 92) R(x, g + 8, u, H - g, "#30353d");
  const b = BODIES[S.bodyIdx];
  const fit = pxSolidFit(b.style, LOOKS.opts(S.look, S.bodyIdx), W * .8, H * .72, Math.max(360, W * .56 * b.len / 4.65)), L = Math.round(fit.L);
  pxCar(c, Math.round(W / 2 + fit.off), Math.round(H * .93), L, b.style, S.look.paint, Object.assign(LOOKS.opts(S.look, S.bodyIdx), {
    wheelRot:.6, time:performance.now() / 1000, bounce:0, seed:7, lights:false, dirt:S.dirtLevel || 0, damage:S.damage || 0, lenM:b.len }));
  $("garageInfo").textContent = b.name + " · " + eng().name + " · " + S.carKm.toFixed(1) + " km driven" + ((S.dirtLevel || 0) > .3 ? " · dirty" : "");
}

/* ---------- condition list: fuel and a jump start here, everything else is repaired in the workshop (96i) ---------- */
let partsHtml = "";
const bayNote = t => { $("rebuildNote").textContent = t; };
function renderParts(){
  const el = $("partsList"); if (!el) return;
  const all = partHealth(), due = p => p.fix && (p.health < .98 || p.need), bad = all.filter(p => p.job && due(p));
  const html = all.filter(p => p.job ? due(p) : p.fix && (due(p) || p.id === "fuel")).map(p => {
    const pct = Math.round(clamp(p.health, 0, 1) * 100), col = pct > 65 ? "var(--go)" : pct > 35 ? "var(--accent)" : "var(--danger)";
    return '<div class="part-row' + (BAY.pick === p.id ? " pick" : "") + '" data-row="' + p.id + '"><div><b>' + p.name + " · " + pct + '%</b><span>' + p.desc + '</span>' +
      '<div class="health"><i style="width:' + pct + "%;background:" + col + '"></i></div></div>' +
      (p.job ? '<button data-job="' + p.id + '">Repair</button>' : due(p) ? '<button data-part="' + p.id + '">' + (p.act || "Fix") + " · " + (p.cost ? fmtMoney(p.cost) : "free") + "</button>" : "<em>Good</em>") + "</div>";
  }).join("");
  if (html !== partsHtml || !el.firstChild){ partsHtml = html; el.innerHTML = html; }   /* only when it changed, so a tap is never lost */
  $("workshopBtn").textContent = bad.length ? "Put it on the lift · " + bad.length + (bad.length > 1 ? " things need" : " thing needs") + " work" : "Look it over on the lift";
  const flat = S.flatTire || S.spikeDamage > 0; $("spareBtn").hidden = !flat;
  $("carWashBtn").disabled = !((S.dirtLevel || 0) > .05); $("carWashBtn").textContent = $("carWashBtn").disabled ? "Car is clean" : "Car wash · $60";
}
$("workshopBtn").addEventListener("click", () => WORKSHOP.open());
$("partsList").addEventListener("click", e => {
  const j = e.target.closest("[data-job]"); if (j) return WORKSHOP.open(j.dataset.job);
  const b = e.target.closest("[data-part]"); if (!b) return;
  const p = partHealth().find(q => q.id === b.dataset.part);
  if (!p || !p.fix || (p.cost && !spendMoney(p.cost, p.name))) return;
  p.fix(); audioClunk(0.7); renderParts(); drawGarageHouse();
  say(p.name + (p.id === "fuel" ? " full." : " jump started.") + " Balance " + fmtMoney(S.money) + ".");
});

/* ---------- tapping the bay ---------- */
$("engineBayCanvas").addEventListener("pointerdown", e => {
  /* offsetX is measured on the canvas itself, so it is right when the screen is turned sideways too */
  const cv = e.currentTarget, x = e.offsetX / cv.clientWidth * cv.width, y = e.offsetY / cv.clientHeight * cv.height;
  const d = h => Math.hypot(Math.max(h.x - x, 0, x - h.x - h.w), Math.max(h.y - y, 0, y - h.y - h.h));
  const h = BAY.hot.reduce((a, b) => !a || d(b) < d(a) ? b : a, null);
  if (!h || d(h) > Math.max(8, cv.width * .03)) return;
  initAudio(); BAY.pick = h.part; BAY.pickAt = performance.now() / 1000;
  const p = partHealth().find(q => q.id === h.part); if (!p) return;
  beep(660, 0.04, 0.03); bayNote(p.name + " · " + Math.round(clamp(p.health, 0, 1) * 100) + "%. " + p.desc); renderParts();
});

/* ---------- wash and spare ---------- */
$("carWashBtn").addEventListener("click", () => {
  if (!((S.dirtLevel || 0) > .05)){ say(rideWord("The car is already clean.")); return; }
  if (!spendMoney(60, "car wash")) return;
  S.dirtLevel = 0; say("Washed. It shines again."); renderParts(); drawGarageHouse();
});
$("spareBtn").addEventListener("click", () => {
  if (Math.abs(S.speed) > 1.5){ say("Stop first to fit the spare."); return; }
  if (!trunkN("spare")){ say(onBike() ? "A bike has no room for a spare. Call the tire van." : "No spare in the trunk. Gas stations sell them."); return; }
  trunkAdd("spare", -1); S.flatTire = false; S.spikeDamage = 0; S.tireWear = Math.min(1, S.tireWear + 0.25);
  say("Spare fitted. It is worn, so get real tires soon."); renderParts();
});

/* ---------- shop deals ---------- */
const auctionSold = () => S.ownedLooks["finish:candy"] && (onBike() || S.turboSize >= 2);      /* no turbo goes on a bike */
function auctionUI(){
  const a = S.auction, b = $("auctionBtn");
  if (!a.active){ b.disabled = !!auctionSold(); b.textContent = b.disabled ? "Sold" : "Start auction · bid $300"; if (b.disabled) $("auctionText").textContent = onBike() ? "Candy paint. You already have it." : "Candy paint and a big turbo. You already have both."; return; }
  const t = Math.ceil(a.timer) + " s left"; b.disabled = !!a.winning; b.textContent = a.winning ? "You are winning" : "Bid " + fmtMoney(a.bid + 150);
  $("auctionText").textContent = (a.winning ? "Your bid: " : "Another buyer bid ") + fmtMoney(a.bid) + " · " + t;
}
$("auctionBtn").addEventListener("click", () => {
  const a = S.auction, bid = a.active ? a.bid + 150 : 300;
  if (S.money < bid){ say("You need " + fmtMoney(bid) + " for that bid."); return; }
  initAudio(); beep(880, 0.06, 0.04);
  if (!a.active) Object.assign(a, { active:true, timer:14, rivals:2, max:500 + Math.round(Math.random() * 26) * 50 });
  a.bid = bid; a.winning = true; a.timer = Math.max(a.timer, 6); a.next = a.timer - 1.2 - Math.random() * 2.5; auctionUI();
});
function auctionTick(dt){
  const a = S.auction; if (!a.active) return; a.timer -= dt;
  if (a.winning && a.timer <= a.next && a.bid + 50 <= a.max){ a.bid += 50 + Math.floor(Math.random() * 3) * 50; a.winning = false; a.timer = Math.max(a.timer, 6); beep(440, 0.08, 0.05); }
  if (a.timer <= 0){
    a.active = false; const won = a.winning && spendMoney(a.bid, "auction");
    if (won){ S.ownedLooks["finish:candy"] = true; if (!onBike()) S.turboSize = 2; chirp(3); say("You won the auction for " + fmtMoney(a.bid) + ". Candy paint " + (onBike() ? "is" : "and a big turbo are") + " yours.", true); }
    else say("Auction over. It sold for " + fmtMoney(a.bid) + ". You paid nothing.", true);
    if (!won) $("auctionText").textContent = "It sold for " + fmtMoney(a.bid) + ". You paid nothing. Another one is up now.";
  }
  auctionUI();
}
/* a used part goes to whatever is most worn */
function junkFix(){
  return [["clutch", S.clutchWear, () => S.clutchWear = Math.max(0, S.clutchWear - .5)], ["gearbox", S.gearboxDmg, () => S.gearboxDmg = Math.max(0, S.gearboxDmg - .5)],
    ["tires", S.tireWear, () => S.tireWear = Math.max(0, S.tireWear - .6)], ["spark plugs", S.plugFoul || 0, () => S.plugFoul = 0]].filter(p => p[1] > .05).sort((a, b) => b[1] - a[1])[0];
}
function buyJunk(){                                       /* the parts store sells these too */
  const p = junkFix(); if (!p){ say(rideWord("Nothing on your car is worn. Keep your money.")); return ""; }
  if (!spendMoney(180, "junkyard part")) return "";
  const good = Math.random() < .62, are = /s$/.test(p[0]) ? " are" : " is"; if (good) p[2]();
  const text = good ? "Good part. Your " + p[0] + are + " in better shape." : "That part was junk. " + fmtMoney(180) + " gone."; say(text); dealsUI(); return text;
}
$("junkBtn").addEventListener("click", buyJunk);
$("gasShopBtn").addEventListener("click", () => {
  if ((S.slowMeter || 0) >= 99 && S.extinguisher >= 2){ say("Slow-mo and extinguisher are both full."); return; }
  if (!spendMoney(120, "road kit")) return;
  S.slowMeter = 100; S.extinguisher = Math.min(2, S.extinguisher + 1); say("Slow-mo is full and the extinguisher has " + S.extinguisher + " of 2 charges."); dealsUI(); renderShop();
});
function dealsUI(){
  const j = $("junkBtn"), g = $("gasShopBtn"), p = junkFix(), full = (S.slowMeter || 0) >= 99 && S.extinguisher >= 2;
  j.disabled = !p; j.textContent = p ? "Buy used " + p[0] + " · $180" : "Nothing worn";
  g.disabled = full; g.textContent = full ? "Already full" : "Buy road kit · $120"; auctionUI();
}

/* ---------- open and run ---------- */
function openMechanic(){ BAY.pick = ""; $("bayTitle").textContent = "Engine bay · " + eng().name; bayNote("Tap a part to see its condition."); renderParts(); drawEngineBay(); drawGarageHouse(); }
(function(){
  let last = performance.now(), n = 0;
  const tick = now => {
    requestAnimationFrame(tick); const dt = Math.min(.2, (now - last) / 1000); last = now;
    if (!$("drawer").classList.contains("open")){ if (S.auction.active){ S.auction.active = false; auctionUI(); } return; }
    n++;
    if (!$("tab-mechanic").hidden){
      drawEngineBay(); if (n % 40 === 0) renderParts();
    }
    if (!$("tab-shop").hidden){ auctionTick(dt); if (n % 40 === 0) dealsUI(); } else if (S.auction.active) auctionTick(dt);
  };
  requestAnimationFrame(tick); dealsUI();
})();
