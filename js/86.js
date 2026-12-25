
/* Loud Pedal update catalog: version history + what's coming.
   Data mirrored in updates.json at repo root. Bump VERSION and add an
   entry at the top of UPDATES for every release. */
(function () {
  var VERSION = "1.6.1";
  var UPDATES = [
    { v: "1.6.1", date: "2026-12-24", title: "Exit menu fix", items: [
      "Leave confirm only while driving: Garage, Shop, Home and Places open straight away when you are not on the road" ] },
    { v: "1.6.0", date: "2026-12-24", title: "Auction, crews + car check", items: [
      "Car Auction: five cars an evening, three looks, name the hidden fault, then bid against the room",
      "Car Check: scanner fault codes, 24-point inspection, oil, fluids, tires and battery, cold starts that matter",
      "Rival Crews and Drag Strip Night: burnout, staging, time slips, race for money, parts or the boss's car",
      "Kestrel Pass: 1.6 miles up, a summit, 1.5 miles down, brakes and radiator working hard",
      "Stickers, exhaust pipes, lamp and cabin colors and a light show; underglow retired, what you paid comes back",
      "Five crew cars to face: Dustline Drop-Top, Dustline Quarter Mile, Iron Volt, Ronin Time Attack and GT Shooting Brake",
      "Gas station, dyno room and people in detail; more hand-work repair games" ] },
    { v: "1.5.0", date: "2026-12-24", title: "Repair shop + road trip", items: [
      "Your Repair Shop: customers, diagnose faults from symptoms, lift, junkyard salvage, test drives, reputation",
      "Road Trip: coast, desert, snow pass, gorge bridge, mountain, old town, dirt, country and windy roads in one drive",
      "Cylinder cutaway: tap the worn part inside the engine",
      "Potholes, speed bumps and bent rims; crosswind on the gorge and windy coast" ] },
    { v: "1.4.0", date: "2026-12-24", title: "Controls + navigation fixes", items: [
      "Pause menu asks Stay / Continue before leaving the road",
      "Held keys clear when the tab hides, no stuck gas",
      "Gear lever survives finger release outside it",
      "Small turbo spools like a small turbo, not stock" ] },
    { v: "1.3.0", date: "2026-12-24", title: "Dirty crash fix", items: [
      "Crash spin/roll keeps your dirt and damage",
      "Muddy wheels, dead headlights and dents stay in the crash" ] },
    { v: "1.2.0", date: "2026-12-24", title: "Dyno room + garage tabs", items: [
      "Dyno room echo and roller-loaded engine sound",
      "Garage Looks / Performance / Close up tabs",
      "Tap the neon sign to rename your garage" ] },
    { v: "1.1.0", date: "2026-12-24", title: "The forge", items: [
      "Best parts of every version merged into one game",
      "Tire-heat grip, knock and worn engine parts",
      "Pink slip lights, chains, workshop games" ] },
    { v: "1.0.0", date: "2026-12-22", title: "2D pixel Loud Pedal", items: [
      "Full 2D pixel rebuild, Highway Weave main mode",
      "Manual clutch, H-pattern, raw engine sounds" ] }
  ];
  var COMING = [
    "Offline cache so the game loads with no internet",
    "Hazard warnings that name the vehicle: Bus ahead, Truck ahead",
    "More cars and engines, added slowly through GitHub"
  ];
  window.LOUD_PEDAL_VERSION = VERSION;
  window.LOUD_PEDAL_UPDATES = UPDATES;

  var css = document.createElement("style");
  css.textContent =
    "#lpUpdatesBtn{position:fixed;left:calc(12px + var(--sl,0px));bottom:calc(92px + var(--bo,0px));z-index:60;" +
    "min-height:44px;padding:10px 14px;border-radius:12px;border:2px solid rgba(255,255,255,.55);" +
    "background:rgba(10,10,14,.72);color:#fff;font:800 14px system-ui,sans-serif;cursor:pointer}" +
    "@media (orientation:portrait){#lpUpdatesBtn{bottom:calc(269px + var(--bo,0px));min-height:38px;padding:8px 12px;font-size:13px}}" +
    "body:not(.ui-home) #lpUpdatesBtn{display:none}" +
    "body:has(.ui-overlay.open:not(#uiHome)) #lpUpdatesBtn{display:none}" +
    "#lpUpdatesBtn .dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:#ffd400;margin-left:7px;vertical-align:2px}" +
    "#lpUpdates{position:fixed;inset:0;z-index:70;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.55)}" +
    "#lpUpdates.open{display:flex}" +
    "#lpUpdates .card{width:min(560px,92vw);max-height:86vh;overflow:auto;border-radius:18px;padding:20px;" +
    "background:#14141c;color:#fff;font-family:system-ui,sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.5)}" +
    "#lpUpdates h2{margin:0 0 4px;font-size:24px}#lpUpdates .sub{opacity:.75;margin:0 0 14px}" +
    "#lpUpdates h3{margin:16px 0 6px;font-size:17px}#lpUpdates h3 span{opacity:.6;font-weight:600;font-size:13px}" +
    "#lpUpdates ul{margin:0;padding-left:20px;line-height:1.45}" +
    "#lpUpdates .close{margin-top:18px;width:100%;min-height:48px;border:0;border-radius:12px;" +
    "background:#ffd400;color:#111;font:900 16px system-ui,sans-serif;cursor:pointer}";
  document.head.appendChild(css);

  var seen = null;
  try { seen = localStorage.getItem("lpSeenVersion"); } catch (e) {}
  var btn = document.createElement("button");
  btn.id = "lpUpdatesBtn";
  btn.type = "button";
  btn.setAttribute("aria-label", "Updates, version " + VERSION);
  btn.innerHTML = "Updates v" + VERSION + (seen === VERSION ? "" : '<span class="dot" aria-hidden="true"></span>');
  document.body.appendChild(btn);

  var panel = document.createElement("div");
  panel.id = "lpUpdates";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Update catalog");
  var html = '<div class="card"><h2>Update catalog</h2><p class="sub">Loud Pedal v' + VERSION +
    " — improved slowly, release by release.</p>";
  UPDATES.forEach(function (u) {
    html += "<h3>v" + u.v + " — " + u.title + ' <span>' + u.date + "</span></h3><ul>" +
      u.items.map(function (i) { return "<li>" + i + "</li>"; }).join("") + "</ul>";
  });
  html += "<h3>Coming next</h3><ul>" +
    COMING.map(function (i) { return "<li>" + i + "</li>"; }).join("") + "</ul>" +
    '<button class="close" type="button">Close</button></div>';
  panel.innerHTML = html;
  document.body.appendChild(panel);

  function open() {
    panel.classList.add("open");
    try { localStorage.setItem("lpSeenVersion", VERSION); } catch (e) {}
    var dot = btn.querySelector(".dot");
    if (dot) dot.remove();
  }
  function close() { panel.classList.remove("open"); }
  btn.addEventListener("click", open);
  panel.querySelector(".close").addEventListener("click", close);
  panel.addEventListener("click", function (e) { if (e.target === panel) close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
})();
