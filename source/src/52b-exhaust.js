/* ================================================================
   EXHAUST — what the gas goes through between the engine and the air.
   One choice per car (look.pipe), next to the pipe ends you see
   (look.exhaust). Each has its own sound (EXH_PROFILES in 20-audio),
   pull at low and high revs (engPipe in 10), weight (effMass in 30),
   and noise. Loud ones can cost a noise ticket near a patrol car.
     lo, hi = change of pull at low and at high revs, kg = weight,
     db = loudness at full throttle, one car length behind the car
   ================================================================ */
const EXHAUST = window.EXHAUST = (function(){
  const LIST = {
    "":{ name:"Factory", lo:0, hi:0, kg:0, db:93, text:"Two mufflers and a stock catalytic converter. It swallows every pop." },
    quiet:{ name:"Quiet", lo:.005, hi:-.03, kg:5, db:82, text:"A third muffler. Calm at any speed, a little weaker at the top." },
    sport:{ name:"Sport", lo:0, hi:.018, kg:-7, db:98, text:"Wider pipe, one free muffler, high-flow converter. Deeper, and some pops get through." },
    titan:{ name:"Titanium", lo:-.005, hi:.035, kg:-15, db:101, text:"Thin titanium with a high-flow converter. Light, with a ringing metal edge. Some pops get through." },
    straight:{ name:"Straight pipe", lo:-.03, hi:.045, kg:-13, db:109, text:"One open pipe, no muffler, no converter. Rough. With a sport map it cracks and spits when you lift." },
    none:{ name:"No exhaust", lo:-.08, hi:.05, kg:-26, db:119, text:"The pipe ends right behind the engine. It screams. Weak at low revs, strong at the top." }
  };
  /* the same choices on a motorcycle: one short pipe with a silencer at its end, so far less weight, and nobody rides without one */
  const BIKE = {
    "":{ name:"Factory", lo:0, hi:0, kg:0, db:91, text:"One big silencer with a catalytic converter in front of it. It swallows every pop." },
    quiet:{ name:"Quiet", lo:.005, hi:-.03, kg:1, db:82, text:"A baffle in the end of the silencer. Calm at any speed, a little weaker at the top." },
    sport:{ name:"Slip-on", lo:0, hi:.012, kg:-2, db:97, text:"A lighter, freer silencer on the factory pipes. Deeper, and some pops get through." },
    titan:{ name:"Titanium", lo:-.005, hi:.03, kg:-4, db:101, text:"A whole titanium system with a high-flow converter. Light, with a ringing metal edge. Some pops get through." },
    straight:{ name:"Open pipe", lo:-.03, hi:.035, kg:-3, db:109, text:"A short open cone. No baffles, no converter. It cracks when you shift and lift, and spits fire when it's hot." }
  }, list = i => onBike(i) ? BIKE : LIST, ids = i => Object.keys(list(i));
  const SOUND = { "":"sport", quiet:"stock", sport:"cat", titan:"titanium", straight:"straight", none:"open" };
  /* cars dressed before there was a choice sound the way their pipe ends did */
  const BY_TIPS = { twin:"sport", big:"titan", side:"straight", sky:"straight", stacks:"straight" };
  const has = i => { const M = CAR_ART[BODIES[i].style] || {}; return !M.ev; };
  const of = (L, i) => !L || !has(i === undefined ? S.bodyIdx : i) ? "" : list(i)[L.pipe] ? L.pipe : "";
  const fit = id => id && list()[id] ? Object.assign({ id }, list()[id]) : null;
  /* loudness in dB: r = share of the red line, load 0..1 */
  const noise = (id, r, load, i) => { const b = BODIES[i === undefined ? S.bodyIdx : i], q = list(i)[id] || list(i)[""], loud = ((b.snd || {}).exh || 1) - 1; return q.db + loud * 9 - (1 - clamp(r, 0, 1)) * 19 - (1 - clamp(load, 0, 1)) * (id === "none" ? 6 : 9); };
  let heard = 0, rest = 0, told = 0;
  /* a patrol car close by can hear a loud car. First it only looks; keep your foot in and you get a ticket. Lifting off is enough */
  function law(dt){
    rest = Math.max(0, rest - dt); const id = S.pipeFit && S.pipeFit.id; if (id !== "none" && id !== "straight" || rest || S.chase || !S.engineOn || S.starsOn === false){ heard = 0; return; }
    const E = eng(), loud = noise(id, S.rpm / E.redline, S.throttle || 0), near = S.traffic.some(c => c.style === "police" && Math.abs(c.dist - S.distance) < (id === "none" ? 75 : 50));
    if (!near || loud < 104){ heard = Math.max(0, heard - dt * .6); return; }
    S.lawEye = 1; heard += dt; if (heard > .7 && (S.time || 0) - told > 40){ told = S.time || 0; say("That patrol car can hear you. Ease off."); }
    if (heard > 2.6){ heard = 0; rest = 90; const cost = Math.min(S.money, id === "none" ? 180 : 90); S.money -= cost; refreshMoneyUI(); if (window.sfx) try{ sfx("no"); }catch(e){} say("Noise ticket: " + fmtMoney(cost) + ". " + (id === "none" ? "No exhaust is not road legal." : "That pipe is too loud for the road."), true); }
  }
  return { LIST, list, ids, SOUND, BY_TIPS, of, fit, noise, law, has, quiet(){ heard = 0; rest = 0; told = -99; } };
})();
