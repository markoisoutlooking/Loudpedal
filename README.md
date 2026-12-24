# Loud Pedal

A mobile-first 2D pixel car simulator that runs in the browser. One file, no build step.

Open `index.html` in a browser (landscape on phone works best), or serve the folder:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## What's in it

- **Driving** — manual clutch with bite point and stall, H-pattern and sequential shifting, rev-matching, heel-toe assist, launch control, drift, burnouts, handbrake
- **Modes** — Highway Weave, Free Drive, Career, Police Chase, Top Speed Run, Hill Climb, City Streets, Delivery, Parking Challenge, Airport Drag, Taxi, Monster Truck Crush, Train Crossing, Drawbridge Jump, Pink Slip, Dyno
- **Cars & engines** — garage, dealer and used lot, engine swaps (turbo, supercharger, rotary, diesel, electric), tuning, paint, wheels, repair workshop, licenses, money and records
- **Realism** — cold starts and warm-up, knock and lugging, worn rings/valves/gasket/bearings/turbo, oil temperature and pressure, tire temperature and blowouts, brake heat and ABS, fuel use and gas stations, weather and day/night, traffic, police roadblocks/spike strips/helicopter, speed cameras
- **Sound** — per-engine raw samples with load-based response, dyno room echo, radio
- **Controls** — touch pedals and shifter, arrow steering, tilt, gamepad

## Code layout

Everything lives in `index.html` (HTML/CSS/JS, with embedded assets). It is large
(~6 MB) because engine audio and art are embedded so the game works offline from
a single file.

## Reviewing with CodeRabbit

`.coderabbit.yaml` is included. CodeRabbit reviews pull requests, so work on a
branch and open a PR against `main` to get a review. Because `index.html` is a
single huge file, reviews are most useful on small, focused diffs.

## Known quirks

- Some invisible legacy home controls remain in the markup because menus reuse
  those nodes; removing them risks breaking the menus.
- Sound quality is best judged on a real phone speaker/headphones.
