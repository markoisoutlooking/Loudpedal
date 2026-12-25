/* ================= SEASONS =================
   S.season is spring, summer, autumn or winter. It sits beside the
   weather: any weather works in any season. The scenery engine (61c)
   recolours trees and ground from it; this file holds what it does to
   the driving. Hot and indoor places have no seasons.              */
const SEASONS = ["spring", "summer", "autumn", "winter"];
const NO_SEASON = ["desert", "topspeed", "dyno", "mechanic"];
const NO_LEAVES = ["drag", "pinkslip", "runway", "tunnel", "meet", "parking", "stunt", "monster", "autocross"];
function seasonNow(){ return NO_SEASON.includes(S.mode) || !SEASONS.includes(S.season) ? "summer" : S.season; }

/* wet leaves lie in patches at fixed spots, about one every 380 m */
const LEAF_CELL = 260;
function leafPatch(cell){
  const h = n => { const x = Math.sin(cell * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
  if (cell < 0 || h(1) > 0.68) return null;
  const at = cell * LEAF_CELL + 70 + h(2) * 150;
  return { cell, at, len:13 + h(3) * 13 };
}
function leavesHere(){ return seasonNow() === "autumn" && S.cond !== "snow" && !NO_LEAVES.includes(S.mode); }
function onLeaves(){
  if (!leavesHere() || S.airborne) return false;
  const p = leafPatch(Math.floor((S.distance || 0) / LEAF_CELL));
  return !!p && S.distance >= p.at && S.distance <= p.at + p.len;
}
/* cold winter roads grip less until winter tires go on; falling snow has its own rule */
function seasonGrip(){
  const sn = seasonNow();
  if (sn === "autumn") return onLeaves() ? (S.tireSet === "rain" || S.tireSet === "winter" ? 0.86 : 0.72) : 1;
  if (sn === "winter" && S.cond !== "snow")
    return S.tireSet === "winter" ? 1.05 : S.chains ? 0.94 : S.tireSet === "slick" ? 0.66 : 0.82;
  return 1;
}
function seasonTick(mph){
  if (onLeaves() && mph > 30 && S.time > (S.leafSaid || 0)){ S.leafSaid = S.time + 25; say("Wet leaves. Less grip here."); }
}
function seasonNote(){
  return { spring:"Spring: blossom on the trees. Rev battles at the car meet pay double.",
    summer:"Summer: warm roads with full grip.",
    autumn:"Autumn: orange trees. Patches of wet leaves on the road are slippery.",
    winter:"Winter: snow on the ground and cold roads with less grip. Winter tires fix that." }[SEASONS.includes(S.season) ? S.season : "summer"] +
    (NO_SEASON.includes(S.mode) ? " This place looks the same all year." : "");
}
function setSeason(sn){
  if (!SEASONS.includes(sn)) return;
  S.season = sn; say(seasonNote()); syncSeason();
}
function syncSeason(){
  document.querySelectorAll("[data-season]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.season === S.season)));
  const nx = $("uiSeasonNext");
  if (nx){ nx.textContent = S.season[0].toUpperCase() + S.season.slice(1) + " ›"; nx.setAttribute("aria-label", "Season: " + S.season + ". Tap for the next one."); }
  if ($("eventNote")) $("eventNote").textContent = seasonNote();
}
function buildSeasonChips(slot){
  if (!slot || slot.firstChild) return;
  for (const sn of SEASONS){
    const b = document.createElement("button");
    b.dataset.season = sn; b.textContent = sn[0].toUpperCase() + sn.slice(1);
    b.addEventListener("click", () => setSeason(sn));
    slot.appendChild(b);
  }
  syncSeason();
}
