# Loud Pedal

A mobile-first 2D pixel car simulator that runs in the browser.

## Play

Serve the folder and open it (landscape on a phone works best):

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

The game loads its pictures and sounds in parts (`packs/`, `img/`) when a place needs them, so it has to be served over http; opening `index.html` straight from disk may not load every part.

## Work on it

Read [AGENTS.md](AGENTS.md) first, whether you're a person or an AI agent. It splits the game into seven areas, with the rules and one to-do list. [PROMPT.md](PROMPT.md) holds the text to paste to a new agent.

## What's in it

- **Driving**: manual clutch with bite point and stall, H-pattern and sequential shifting, rev-matching, launch control, drift, burnouts, handbrake
- **Engines and gearboxes**: own sound for each engine, made in the game itself, with a start that differs by engine, pops and exhaust flames; engine fire that can blow up if not put out; mufflers and tuning parts that change power, sound and flames
- **Traffic**: cars that brake, give way and can't be driven through, crossroads with cross traffic, people who react, and settings for how much traffic there is and how it drives
- **Finding your way**: one ring road with a fixed spot for every place, a guide sign and a full map; your car drives in and out of the places
- **Up close**: walk around your car and look at it from near
- **Places**: garage, dealer, used engines, car check, repair shop with a dyno, workshop, gas station with shop and car wash, auction, drag strip, rival crews, mountain pass, road trip
- **Modes**: free drive, career, police chase, taxi, delivery, car meet and more
- **Controls**: touch pedals and shifter, arrow steering, tilt, gamepad

## Layout

- `index.html`, `voice.js`, `packs/`, `img/`, `files.json`: the built game, ready to play.
- `source/src/`: the game source as numbered files, joined in order.
- `source/tools/`: scripts that made the maps and some of the sounds. Not needed to build.
- `source/split/`: the build step that splits the game into `index.html` plus loadable packs (see `source/split/README.md`).
- `legacy/`: the earlier one-file version (Dec 24), kept as it was.

## Build from source

```sh
cd source
python3 split/split.py src out/
node split/build-voice.mjs src out/
```

`out/` then holds the same files as the top of this repo. `mkdir -p dist && ./build.sh` joins everything into one big HTML file for quick tests.
