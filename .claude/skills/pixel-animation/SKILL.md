---
name: pixel-animation
description: Our own animation style and kit - pixel films and creatures, drawn, lit and scored in code. Use when asked for an animation, a clip with sound, a scary story, a walk cycle, a ghost or creature on the road, a cutscene, or a preview of something before it goes in the game.
---

# Our animation style

Every clip we make looks and sounds like it came from the same hand. Use the kit; when a clip needs something new (a creature, a place, a sound), add it **to the kit**, so the next one has it too. All pictures and sounds are made here, in code. No Figma, no AI pictures, no borrowed recordings.

## The kit
A small 3D world in plain Node, drawn as pixel art. So the camera can move, lamps throw real shadows, and the car is the game's own car.
- `kit/scene.cjs`: the renderer. `look(eye, at, fov)` sets the camera, `render(out, S)` draws `S.list` with the lamps in `S.lights` and smoke, glare and dust in `S.puffs`. Meters, y up, the road along x. `loadCar`, `putCar` (doors, wheels, steering), `text`. `mm` multiplies two matrices, not three.
- `kit/creature.cjs`: El Silbón as a skeleton with skin. `stand` and `run` give a pose, `build` the body, `put` sets it in the world. `boneMesh` makes one bone.
- `kit/land.cjs`: grass, palms, fence, cattle.
- `kit/person.cjs`: the driver, with a face that blinks, whistles, laughs and screams (`face`) and hands that grip the wheel.
- `examples/silbon-2/test.cjs`: a short cut of the film, picture and sound, to show before the whole film is rendered.
- `kit/engine.cjs`: the game's own engine simulation and its recorded-in-code sounds (`sfx`). `kit/sound.cjs`: `Mix`, his voice (`beast`), whistle, bones, dog, breath, heart, insects, wind, strings.
- `kit/get-car.cjs` takes any car out of the built game. `car-classic.gz` is the old Classic, `car-wreck.gz` the same car crashed.
- `kit/make.cjs`: stills on one sheet, or the whole film with sound on all cores. Needs node and ffmpeg.
- A film is two files in `examples/<name>/`. `film.cjs` exports `W, H, fps, dur, frame(out, t)` and its moments (`CUT`, `T`). `sound.cjs` reads those, so picture and sound can't drift apart. Copy `examples/silbon-2`.

```sh
node kit/make.cjs stills examples/silbon-2/film.cjs /tmp/a.png 11 28.6 41 62.9
node examples/silbon-2/sound.cjs /tmp/s.wav
node kit/make.cjs film examples/silbon-2/film.cjs /tmp/film.mp4 /tmp/s.wav    # 74 s take about 4 minutes on 4 cores
```
Don't commit films, they are about 100 MB and the code makes them again. Don't shrink them for the owner.

## The look: keep all of these
1. **Size:** 480 x 270 art pixels, shown 4 times as big with hard edges (1920 x 1080), 24 frames a second.
2. **Real light:** a thing only has a color and a surface. Lamps do the rest. Moonlight is blue and weak, headlights are warm, red comes only from a tail or brake lamp. If something can't be read, move a lamp near it, don't paint it brighter.
3. **One thing lit:** most of the frame is dark and quiet, and the eye has one place to go.
4. **Few levels of color**, mixed with a fixed dot pattern. No blur, no noise that crawls.
5. **Muted, real colors:** straw, rust, burlap, bone, faded green paint. Dawn is the only warm sky.
6. **Something always moves, for a reason:** wind, dust, mist, a flicker.
7. **Letters:** the one pixel alphabet, pale bone color, short lines, no exclamation marks. Never over him.

## How it moves
- **The camera is never fully still:** a slow push of 0.15 to 0.35 % a frame, soft starts and stops (`ease`), a little hand shake that grows with speed.
- **A hit** kicks the camera up and down, the sign flips every frame, gone in 7 frames. Big jumps are hard cuts.
- **Feet stay where they land.** The body bobs 3 to 7 % of its height and leans 1 to 7 degrees. What hangs swings a little late.
- **He runs upright**, tall, long strides, the sack held on his back. Never on all fours: the owner said it looks like a dog.
- He stands still too long, then moves in one fast jerk. The head turns last.
- The driver reacts before or after the sound, never on it.

## How we scare
- Hide him. A shape, then a part, then the hat. The face stays black under the brim, with no eyes and no blood. One time in a film, at the very end, there may be a mouth (`mouth:1, lit:1`, hat off).
- Sound comes before the picture, and silence before both. Insects stop when he is there.
- Set a rule early, then use it against the viewer.
- Give relief, then take it away.
- Cut on the worst moment and let the viewer finish it. The last picture proves what happened.
- At most one or two sudden loud moments in a clip. Flashes are single, never a strobe.

## The sound
- Cars sound like the game: its engine, its skid, its starter. Muffled inside, open outside.
- Everything that is seen moving is heard, on the same frame.
- Quiet parts are really quiet. Check with ffmpeg `ebur128`: about -16 to -17 LUFS, peak under -1 dB. Look at `showspectrumpic`: wind and engine must not cover bones, whistle or breath.
- Left and right follow the picture. Near is dry, far has room.

## Before you hand over
Read the key frames large, then a row of neighboring frames from every run, spin and scare, and one sheet of the whole film. Look for: letters over him, a hat that turns into a black blob, something in front of a face (that is why the mirror and visors are cut out in `film.cjs`), feet that slide, a thing that pops in. Count brightness jumps. Say what you could not check: nobody has *heard* it but ffmpeg.

## El Silbón, as told
Very tall and thin, 3 to 6 m, as high as the palms. Worn llanero clothes, a palm straw hat (sombrero de cogollo), a tattered sack with his father's bones. His whistle climbs do re mi fa sol la si: loud means far, faint means beside you. He counts the bones at night; if nobody hears it, someone is dead by morning. Dogs, a whip and chili drive him off. No telling describes his face. The father's killing stays off screen. Don't copy the 2018 film, Universal's haunted house or Dámaso Delgado's recording. Sources are in `examples/silbon-2/notes/`.

## Moving something into the game
- Preview first. Only after the owner says yes, and in the files of the right area (`AGENTS.md`, a creature on the road is area 4).
- Read `LOOK.md`, `MISTAKES.md` and "Don't break". Paint heavy pictures once and keep them (`SPARE.run()`), what builds up goes by `PX.air`, a sound you cut needs `LPK.real(buffer)`.
- On the road he stands on the far side and takes the weather's tint (`PXL.air`). Words are for touch. New content is at least 1 MB.
