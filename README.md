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

## Offline

Served over HTTP(S), a service worker (`sw.js`) caches the game shell and
scripts after the first load, so later launches work offline and refresh in
the background when a new version is deployed.

## Update catalog

In game: **Updates** button on the home screen (yellow dot = new version
since you last looked). Data lives in `js/29.js` and is mirrored in
`updates.json`. Every release bumps the version and adds an entry at the
top of both. Improvements land slowly through GitHub: branch, PR,
CodeRabbit review, merge, sync to the playable game, attach the file.

## Code layout

`index.html` holds the markup/styles and loads the game scripts from `js/`
(in order — `js/01.js` is core physics/audio). Engine audio and art are
embedded as data URIs, so no other assets are needed.

## Reviewing with CodeRabbit

`.coderabbit.yaml` is included. CodeRabbit reviews pull requests, so work on a
branch and open a PR against `main` to get a review. Reviews are most useful on small, focused diffs; `js/01.js` and `js/13.js`
are large because they embed audio/art data.

## Known quirks

- Some invisible legacy home controls remain in the markup because menus reuse
  those nodes; removing them risks breaking the menus.
- Sound quality is best judged on a real phone speaker/headphones.
