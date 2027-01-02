---
name: pixel-animation
description: Animate characters, creatures and effects for Loud Pedal in its 2D pixel style, drawn in code. Use when asked for an animation, a walk cycle, a ghost or creature on the road, a cutscene, or an animated preview of something before it goes in the game.
---

# Pixel animation for Loud Pedal

Everything is drawn by us, in code, on a small canvas that is scaled up with hard edges. No Figma, no AI pictures, no sprite sheets from elsewhere. Read `LOOK.md` and the "Don't break" list in `AGENTS.md` first.

## 1. Before you draw: a preview first
The owner sees how it will come out before it goes in the game.
1. Build a standalone page in `.claude/skills/pixel-animation/examples/<name>.html` that draws the whole thing from one function `render(t)`, where `t` is seconds. Nothing in it may depend on the frame before (no `Math.random()` per frame, no state that piles up), so any moment can be drawn again, exactly.
2. Render it with `render.cjs` in this folder: a key-frame sheet (PNG), a cycle strip (PNG) and the clip (MP4 and GIF) at game size, 870 x 300. Don't shrink the files.
3. Send the pictures and the clip. Only after the owner says yes, move it into the game in the right area's files.

## 2. Canvas and pixels
- Draw at a third of the screen: 290 x 100, and scale 3x with `image-rendering: pixelated`. One art pixel is 3 screen pixels, as on the road.
- Round every coordinate (`x|0`) before `fillRect`. Never use `arc`, `stroke` or rotated images: they blur. Lines are Bresenham, 1 or 2 art pixels thick.
- Road scale: 10 art pixels to a metre. A car is about 14 high, a person 17 to 18. Real proportions, unless the thing itself is supposed to be wrong (a ghost that is 3.2 m tall).
- Light from the top left. An object has 3 to 5 colors: dark, mid, light, and one accent if it needs one. Color from `LOOK.md`; green, red and yellow only when they mean something.

## 3. Bodies move by joints, not by frames
- Build a figure as a skeleton: hip, knees, feet, spine, shoulders, elbows, hands, head. Angles come from the walk phase `p` (0 to 1).
- Keep the feet on the ground: work out the feet from the hip, then set the hip height so the lowest foot touches `y = ground`. It then bobs by itself.
- A walk: thighs swing `±0.4 rad` in opposite phase, the knee bends while the leg swings forward (`cos(2πp) > 0`), arms swing against the legs.
- Follow-through: what hangs (a sack, a coat, hair, a tail) swings behind the body, a quarter cycle late, twice per step. Work it out from `p` with a phase lag instead of a spring, so `render(t)` stays repeatable.
- Cloth and tatters blow with the wind of the scene, the same wind as the dust and the grass.
- Timing: a normal walk is about 1 s a cycle; slow, heavy or scary is 1.4 to 2 s. Hold a key pose for 0.3 to 0.6 s before something big happens. Anticipate: lean back before a lunge, stop before turning the head.

## 4. Light and the scene
- Mix each color between its dark and its lit version by how much light falls on that spot (`mix(dark, lit, k)`). In headlights a figure goes from silhouette to color; keep a 1 px rim on the moon side.
- Nothing is still: grass, dust, stars, a palm, the road lines. Everything that moves has a reason (wind, the car, the creature).
- Things go away the way real things do: dust blown by the wind, a light going out, a door closing. No hard cuts, no pops.
- Breaking up a figure: draw it to a second small canvas, read its pixels, and let each one drift with the wind, starting at one side, by a hash of its position (not random).

## 5. Sound
Made by us with Web Audio (oscillators, noise, filters), started by a tap. Measure it against a running engine: heard, never sharp.

## 6. Moving it into the game
- Pick the area from the table in `AGENTS.md` (a roadside creature or event is area 4, world) and a new file number from that area.
- Whatever builds up over time goes by `PX.air` (added up per frame), never time x speed.
- Paint heavy pictures once and keep them; slow painting goes through `SPARE.run()` or `later()` jobs, never in one frame. A canvas is never painted onto itself.
- A figure on the road stands on the far side unless it is under 0.9 m (`SET`, `nearAt` in `99c-stuff.html`), and it takes the weather tint (`PXL.air`).
- A sound you cut or loop needs `LPK.real(buffer)` first.
- An addition to the game brings at least 1 MB of new content.
- Words on screen are for touch, short, no exclamation marks.

## Example
`examples/silbon.html`: El Silbón, the tall whistler of the Llanos, with his sack of bones, on a night road. It shows a far walk, the headlights finding him, a stop and a head turn, and him blowing away as dust. Tap "Sound" for his whistle: loud when he is far, faint when he is close, as the legend says.
