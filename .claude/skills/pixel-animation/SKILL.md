---
name: pixel-animation
description: Our own animation style and kit - 2D pixel films and creatures, drawn, lit and scored in code. Use when asked for an animation, a clip with sound, a scary story, a walk cycle, a ghost or creature on the road, a cutscene, or a preview of something before it goes in the game.
---

# Our animation style

Every clip we make looks and sounds like it came from the same hand. Use the kit; when a clip needs something new (a creature, a place, a sound), add it **to the kit**, so the next one has it too. All pictures and sounds are made here, in code. No Figma, no AI pictures, no borrowed recordings.

## The kit
- `kit/paint.cjs`: shapes, light, letters, and the sets and bodies we have: `side` (the road from the side), `cabin` (from the back seat), `mirror`, `lid`, `palm`, `sky`, `bone`, `silbon`.
- `kit/sound.cjs`: `Mix` and the sounds we have: whistle, engine, starter, insects, wind, bones, dog, breath, heart, steps, strings (`dread`), low hits.
- `kit/make.cjs`: key frames on one sheet, or the whole film with sound. Needs node and ffmpeg, nothing else.
- A film is two files in `examples/<name>/`: `film.cjs` (`frame(out, t)`, `LEN`) and `sound.cjs`, on the same times. Copy `examples/whistler`.

```sh
node kit/make.cjs stills examples/whistler/film.cjs /tmp/a.png 11 45 64 96
node examples/whistler/sound.cjs /tmp/w.wav
node kit/make.cjs film examples/whistler/film.cjs /tmp/film.mp4 /tmp/w.wav
```
Don't commit films, they are tens of MB and the code makes them again. Don't shrink them for the owner.

## The look: keep all of these
1. **Size:** 320 x 180 art pixels, shown 6 times as big with hard edges (1920 x 1080), 24 frames a second. In the game's own screens: a third of the screen.
2. **Real light:** a shape only says its color and which way it faces. Lamps do the rest (`shade`). Nothing is painted bright or dark by hand. Moonlight is blue and weak, from the top left; headlights are warm (`WARM`); red (`RED`) comes only from a tail or brake lamp.
3. **One thing lit:** most of the frame is dark and quiet, and the eye has one place to go.
4. **Few levels of color**, mixed with a fixed dot pattern (`develop`). It is part of our look, so never leave it out. No blur, no noise that crawls.
5. **Muted, real colors:** straw, rust, burlap, bone, faded green paint. Dawn is the only warm sky.
6. **Bodies are limbs, not pictures:** round limbs that get thinner, moved by joints. Feet stand on the ground because the hip is set from the lowest foot. What hangs swings a little late.
7. **Something always moves, for a reason:** wind, insects going quiet, mist, a flicker.
8. **Letters:** the one pixel alphabet (`text`), pale bone color, short lines, no exclamation marks.

## How we scare
- Hide him. A shape, then a part, then the hat. Never a face: only the dark under the brim. No glowing eyes, no skull, no blood.
- Sound comes before the picture, and silence before both. Insects stop when he listens.
- Set a rule early, then use it against the viewer.
- Give relief, then take it away. Show the same camera angle three times before something is in it.
- Cut on the worst moment and let the viewer finish it. The last picture proves what happened.
- At most one or two sudden loud moments in a clip. Flashes are single and short, never a strobe.

## The sound
- Everything that is seen moving is heard, on the same frame.
- Quiet parts are really quiet. Check with ffmpeg `ebur128`: about -18 LUFS, peak under -0.5 dB. Look at `showspectrumpic`: wind and engine must not cover bones, whistle or breath.
- Left and right follow the picture. Near is dry, far has room.

## Before you hand over
Read the key frames large, then a row of neighboring frames from every walk or gesture, and one sheet of the whole film. Look for: letters over the moon or a palm, a hand that seems to wave, a thing that pops in, light with a hard edge. Say what you could not check: nobody has *heard* it but ffmpeg.

## El Silbón, as told
Very tall and thin, 3 to 6 m, as high as the palms. Worn llanero clothes, a palm straw hat (sombrero de cogollo), a tattered sack with his father's bones. His whistle climbs do re mi fa sol la si: loud means far, faint means beside you. He counts the bones at night; if nobody hears it, someone is dead by morning. Dogs, a whip and chili drive him off. No telling describes his face. The father's killing stays off screen. Don't copy the 2018 film, Universal's haunted house or Dámaso Delgado's recording.

## Moving something into the game
- Preview first. Only after the owner says yes, and in the files of the right area (`AGENTS.md`, a creature on the road is area 4).
- Read `LOOK.md`, `MISTAKES.md` and "Don't break". Paint heavy pictures once and keep them (`SPARE.run()`), what builds up goes by `PX.air`, a sound you cut needs `LPK.real(buffer)`.
- On the road he stands on the far side and takes the weather's tint (`PXL.air`). Words are for touch. New content is at least 1 MB.

`examples/silbon.html` and `render.cjs` are the first sketch, from before this style. Don't copy their look.
